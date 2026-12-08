#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""아이돌 이미지 후보 수집 — Wikimedia Commons API

멤버 영문명으로 Commons를 검색해 후보 사진(URL·작성자·라이선스·촬영일)을 CSV로 저장합니다.
저장된 CSV는 관리자 > 이미지 탭에서 '후보 CSV 가져오기'로 불러와 채택할 수 있습니다.

사용:
  python3 tools/collect_images.py                    # 전 멤버
  python3 tools/collect_images.py --limit 20         # 인기 상위 20명만
  python3 tools/collect_images.py --ids bts-rm,ive-wonyoung
  python3 tools/collect_images.py --out tools/out/image-candidates.csv

주의
  - Commons API는 사용자 에이전트를 요구합니다. 아래 UA에 연락처(사이트 주소)를 넣습니다.
  - 사진의 상업적 이용 가능 여부는 개별 라이선스를 확인해야 합니다(도구는 license 열만 기록).
  - 네트워크가 없으면 실패 목록만 남기고 종료합니다(사이트 배포와 무관).
"""
import argparse
import csv
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://commons.wikimedia.org/w/api.php"
UA = "KStarSaju-ImageBot/1.0 (https://tehygh-hue.github.io/kpop-fortune/; contact: site admin)"
OUT_DEFAULT = os.path.join(ROOT, "tools", "out", "image-candidates.csv")
BAD_EXT = (".svg", ".pdf", ".ogg", ".webm", ".ogv", ".gif", ".tif", ".tiff")
FIELDS = ["memberId", "memberName", "query", "title", "url", "thumb", "width", "height",
          "artist", "license", "taken", "pageUrl"]


def api(params):
    params = dict(params)
    params["format"] = "json"
    params["formatversion"] = "2"
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))


def strip_html(s):
    return re.sub(r"<[^>]+>", "", str(s or "")).strip()


def search_member(query, limit=8):
    """Commons 파일 이름공간에서 사진 후보를 찾습니다."""
    if not query:
        return []
    data = api({
        "action": "query", "generator": "search", "gsrsearch": query,
        "gsrnamespace": 6, "gsrlimit": limit,
        "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 640,
    })
    pages = (data.get("query") or {}).get("pages") or []
    out = []
    for p in pages:
        title = p.get("title", "")
        if title.lower().endswith(BAD_EXT):
            continue
        info = (p.get("imageinfo") or [{}])[0]
        meta = info.get("extmetadata") or {}
        url = info.get("url") or ""
        if not url:
            continue
        art = meta.get("Artist", {}).get("value", "")
        lic = meta.get("LicenseShortName", {}).get("value", "")
        taken = meta.get("DateTimeOriginal", {}).get("value", "") or meta.get("DateTime", {}).get("value", "")
        taken = strip_html(taken)[:10]
        out.append({
            "title": title,
            "url": url,
            "thumb": info.get("thumburl") or "",
            "width": info.get("width") or "",
            "height": info.get("height") or "",
            "artist": strip_html(art)[:120],
            "license": strip_html(lic)[:60],
            "taken": taken,
            "pageUrl": info.get("descriptionurl") or "",
        })
    return out


def load_members(ids=None, limit=None):
    with open(os.path.join(ROOT, "data", "idols.json"), encoding="utf-8") as f:
        raw = json.load(f)
    members = raw.get("members") or raw if isinstance(raw, list) else raw.get("members") or []
    if not isinstance(members, list):
        members = []
    if ids:
        want = set(ids)
        members = [m for m in members if m.get("id") in want]
    members = sorted(members, key=lambda m: -(m.get("popularity") or 0))
    if limit:
        members = members[:limit]
    return members


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=None)
    ap.add_argument("--ids", default="")
    ap.add_argument("--out", default=OUT_DEFAULT)
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    ids = [x.strip() for x in args.ids.split(",") if x.strip()]
    members = load_members(ids or None, args.limit)
    groups = {g.get("id"): g for g in (json.load(open(os.path.join(ROOT, "data", "idols.json"), encoding="utf-8")).get("groups") or [])}
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    rows, failed = [], []
    for i, m in enumerate(members, 1):
        name = m.get("nameEn") or m.get("name") or ""
        name = re.sub(r"\s*\(.*?\)\s*", "", name).strip()
        if not name:
            continue
        gname = (groups.get(m.get("group")) or {}).get("name") or ""
        query = ("%s %s filetype:bitmap" % (name, gname)).strip()
        try:
            hits = search_member(query)
        except Exception as e:  # 네트워크/레이트리밋
            failed.append({"memberId": m.get("id"), "query": query, "error": str(e)})
            if not args.quiet:
                print("[warn] %s: %s" % (name, e), file=sys.stderr)
            time.sleep(1.5)
            continue
        # 이름이 파일명에 있는 사진을 우선, 그룹 단체 사진은 뒤로(최대 3장)
        toks = [t.lower() for t in re.split(r"\s+", name) if len(t) >= 2]
        mine, group_only = [], []
        for h in hits:
            title = h["title"].lower()
            if any(t in title for t in toks):
                mine.append(h)
            elif gname and gname.lower() in title:
                group_only.append(h)
        hits = mine + group_only[:3]
        for h in hits:
            h.update({"memberId": m.get("id"), "memberName": name, "query": query})
            rows.append(h)
        if not args.quiet:
            print("[%d/%d] %-22s %d candidates" % (i, len(members), name, len(hits)))
        time.sleep(0.6)  # Commons 예절: 초당 1회 이하

    with open(args.out, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)

    meta = {"members": len(members), "candidates": len(rows), "failed": failed,
            "out": os.path.relpath(args.out, ROOT)}
    with open(args.out + ".json", "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print(json.dumps({k: meta[k] for k in ("members", "candidates", "out")}, ensure_ascii=False))
    if failed:
        print("failed members: %d (see %s.json)" % (len(failed), args.out), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
