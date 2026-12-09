#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""이미지 링크 점검 · 사진 없음/오래됨 리포트

모든 아이돌 이미지 URL의 응답을 확인해
  - 깨진 링크 목록 (HTTP 오류·연결 실패·이미지 아님)
  - 사진 없는 멤버
  - 2년 이상 오래된 사진 (images[].taken 기준)
을 JSON + 사람이 읽는 요약으로 만듭니다. GitHub Actions 주간 점검에서 실행합니다.

사용:
  python3 tools/check_images.py
  python3 tools/check_images.py --limit 50 --workers 3 --timeout 12
  python3 tools/check_images.py --json tools/out/image-report.json
  python3 tools/check_images.py --offline         # 네트워크 없이 구조만 점검
  python3 tools/check_images.py --strict          # 오래된 사진도 실패로 처리

429(요청 제한)·5xx는 깨진 링크가 아니므로 --retries 만큼 지수 백오프로 재시도하고,
끝까지 막힌 항목은 status=429(일시 제한)로 따로 집계해 실패 판정에서 빼둡니다.
"""
import argparse
import json
import os
import sys
import random
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_OUT = os.path.join(ROOT, "tools", "out", "image-report.json")
UA = "Mozilla/5.0 (compatible; KStarSaju-ImageCheck/1.0; +https://tehygh-hue.github.io/kpop-fortune/)"
NOW_YEAR = 2026


def load_json(path, fallback):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return fallback


def images_of(m):
    out = []
    for raw in (m.get("images") or []):
        if isinstance(raw, str):
            out.append({"url": raw})
        elif isinstance(raw, dict) and raw.get("url"):
            out.append(raw)
    if not out and (m.get("imageUrl") or m.get("photo")):
        out.append({"url": m.get("imageUrl") or m.get("photo"), "taken": m.get("imageTaken", "")})
    return [i for i in out if i.get("active") is not False]


RETRY_STATUS = (429, 500, 502, 503, 504)


def probe(url, timeout, retries=3):
    """HEAD → 실패 시 Range GET 으로 응답 확인.

    위키미디어 썸네일은 동시 요청이 많으면 429(Too Many Requests)를 돌려줍니다.
    일시적 차단은 깨진 링크가 아니므로, Retry-After·지수 백오프로 몇 번 다시 시도하고
    끝까지 막히면 status=429로 남겨 '일시 제한'으로 따로 집계합니다.
    """
    res = _probe_once(url, timeout)
    delay = 1.5
    for _ in range(max(0, retries)):
        if res.get("ok") or res.get("status") not in RETRY_STATUS:
            return res
        time.sleep(delay + random.uniform(0, 0.5))
        delay = min(delay * 2, 8.0)
        res = _probe_once(url, timeout)
    return res


def _probe_once(url, timeout):
    def one(method, headers):
        req = urllib.request.Request(url, method=method, headers=dict(headers, **{"User-Agent": UA}))
        with urllib.request.urlopen(req, timeout=timeout) as r:
            ctype = (r.headers.get("Content-Type") or "").lower()
            size = r.headers.get("Content-Length")
            if r.status not in (200, 206):
                return {"ok": False, "status": r.status, "reason": "HTTP %s" % r.status}
            if ctype and not (ctype.startswith("image/") or "octet-stream" in ctype):
                return {"ok": False, "status": r.status, "reason": "not an image (%s)" % ctype}
            return {"ok": True, "status": r.status, "type": ctype, "bytes": size}

    try:
        return one("HEAD", {})
    except urllib.error.HTTPError as e:
        if e.code in (403, 405, 400, 501):
            try:
                return one("GET", {"Range": "bytes=0-0"})
            except Exception as e2:
                return {"ok": False, "status": getattr(e2, "code", 0), "reason": str(e2)}
        return {"ok": False, "status": e.code, "reason": "HTTP %s" % e.code}
    except Exception as e:
        return {"ok": False, "status": 0, "reason": str(e)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", default=DEFAULT_OUT)
    ap.add_argument("--limit", type=int, default=None)
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--retries", type=int, default=3, help="429·5xx 응답 시 재시도 횟수")
    ap.add_argument("--timeout", type=int, default=12)
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--now-year", type=int, default=NOW_YEAR)
    args = ap.parse_args()

    idols = load_json(os.path.join(ROOT, "data", "idols.json"), {})
    members = idols.get("members") or []
    overrides = load_json(os.path.join(ROOT, "data", "overrides.json"), {})
    ov = (overrides.get("idols") or {})

    targets = []
    for m in members:
        if m.get("active") is False:
            continue
        patch = ov.get(m.get("id")) or {}
        if patch.get("active") is False:
            continue
        merged = dict(m)
        merged.update({k: v for k, v in patch.items() if k != "active"})
        for i, img in enumerate(images_of(merged)):
            targets.append({"memberId": m.get("id"), "name": m.get("name") or m.get("nameEn"),
                            "index": i, "url": img.get("url"), "taken": str(img.get("taken") or "")})
    if args.limit:
        keep = {t["memberId"] for t in targets[: args.limit * 3]}
        targets = [t for t in targets if t["memberId"] in keep]

    checked = []
    if args.offline:
        checked = [dict(t, ok=True, status=0, reason="offline") for t in targets]
    else:
        with ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
            results = list(ex.map(lambda t: probe(t["url"], args.timeout, args.retries), targets))
        for t, r in zip(targets, results):
            checked.append(dict(t, **r))

    broken, ok, limited = [], [], []
    for c in checked:
        if c.get("ok"):
            ok.append(c)
        elif c.get("status") == 429:
            limited.append(c)      # 일시적 요청 제한 — 깨진 링크가 아님
        else:
            broken.append(c)

    by_member = {}
    for m in members:
        if m.get("active") is False:
            continue
        by_member[m.get("id")] = {"id": m.get("id"), "name": m.get("name"), "photos": 0, "oldest": None, "broken": 0}
    for c in checked:
        b = by_member.get(c["memberId"])
        if not b:
            continue
        b["photos"] += 1
        y = c.get("taken", "")[:4]
        if y.isdigit():
            b["oldest"] = min(b["oldest"] or 9999, int(y))
        if not c.get("ok") and c.get("status") != 429:
            b["broken"] += 1

    missing = [b for b in by_member.values() if b["photos"] == 0]
    old = [b for b in by_member.values() if b["oldest"] and args.now_year - b["oldest"] >= 2]
    fully_broken = [b for b in by_member.values() if b["photos"] > 0 and b["broken"] == b["photos"]]

    report = {
        "checkedAt": __import__("datetime").datetime.utcnow().isoformat() + "Z",
        "members": len(by_member),
        "images": len(checked),
        "broken": broken,
        "missing": missing,
        "old": sorted(old, key=lambda b: b["oldest"]),
        "fullyBroken": fully_broken,
        "okCount": len(ok),
        "limited": limited,
    }
    os.makedirs(os.path.dirname(args.json), exist_ok=True)
    with open(args.json, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)

    print("이미지 점검: %d장 / %d명" % (len(checked), len(by_member)))
    print("  정상 %d · 깨짐 %d · 사진없음 %d · 오래됨(2년+) %d" % (len(ok), len(broken), len(missing), len(old)))
    if limited:
        print("  ※ 일시 제한(429) %d장 — 재시도 후에도 막혀 판정을 보류했습니다. 다음 주기에 다시 확인합니다." % len(limited))
    if broken:
        print("\n[깨진 링크]")
        for b in broken[:20]:
            print("  - %s #%d %s → %s" % (b["name"], b["index"], b["url"][:90], b.get("reason")))
        if len(broken) > 20:
            print("  ... 외 %d건" % (len(broken) - 20))
    if missing:
        print("\n[사진 없음] %d명: %s" % (len(missing), ", ".join(b["name"] or b["id"] for b in missing[:20])))
    if old:
        print("\n[2년 이상 오래됨] %d명: %s" % (len(old), ", ".join("%s(%s)" % (b["name"], b["oldest"]) for b in old[:15])))
    print("\n리포트: %s" % os.path.relpath(args.json, ROOT))

    fail = bool(broken)
    if args.strict and (old or fully_broken):
        fail = True
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main())
