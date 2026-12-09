#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""타로 덱 79장(메이저 22 · 마이너 56 · 뒷면 1) 전수 확인.

- data/major.json · data/minor.json 의 카드 id 와 실제 파일이 1:1 인지
- HTTP 200 · image/webp · 0바이트 아님 · (Pillow 있으면) 실제 이미지 디코딩까지
- thumb/ 썸네일도 같은 기준으로 확인

사용:
  python3 -m http.server 8811 --bind 127.0.0.1 &
  python3 tools/qa_cards.py --base http://127.0.0.1:8811
"""
import argparse
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DECK = "assets/tarot/neon-v1"


def ids():
    major = json.load(open(os.path.join(ROOT, "data", "major.json"), encoding="utf-8"))["cards"]
    minor = json.load(open(os.path.join(ROOT, "data", "minor.json"), encoding="utf-8"))["cards"]
    return [c["id"] for c in major], [c["id"] for c in minor]


def check(base, rel):
    url = base.rstrip("/") + "/" + rel
    try:
        with urllib.request.urlopen(url, timeout=20) as r:
            data = r.read()
            ctype = r.headers.get("Content-Type", "")
            if r.status != 200:
                return {"ok": False, "why": "status %s" % r.status, "url": rel}
            # 로컬 파이썬 서버는 .webp 를 octet-stream 으로 줄 수 있어 매직바이트로 확인합니다.
            if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
                return {"ok": False, "why": "not webp (%s)" % ctype, "url": rel}
            if len(data) < 500:
                return {"ok": False, "why": "size %d" % len(data), "url": rel}
    except Exception as exc:
        return {"ok": False, "why": str(exc), "url": rel}
    try:
        from PIL import Image
        import io
        im = Image.open(io.BytesIO(data))
        im.verify()
    except ImportError:
        pass
    except Exception as exc:
        return {"ok": False, "why": "decode %s" % exc, "url": rel}
    return {"ok": True, "url": rel, "bytes": len(data)}


BROWSER_JS = """
async () => {
  const cards = KPF.data.get().tarot.cards;
  const one = (u) => new Promise((res) => {
    const im = new Image();
    im.onload = () => res({ ok: im.naturalWidth > 0, url: u, w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => res({ ok: false, url: u, why: 'load error' });
    im.src = u;
    setTimeout(() => res({ ok: false, url: u, why: 'timeout' }), 15000);
  });
  const out = [];
  for (const c of cards) {
    out.push(await one(KPF.data.cardImagePath(c, 'neon-v1', false)));
    out.push(await one(KPF.data.cardImagePath(c, 'neon-v1', true)));
  }
  return out;
}
"""


def browser_check(base):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
        pg = b.new_page(viewport={"width": 390, "height": 844})
        pg.goto(base.rstrip("/") + "/tarot.html", wait_until="networkidle", timeout=40000)
        pg.wait_for_timeout(1500)
        res = pg.evaluate(BROWSER_JS)
        b.close()
    bad = [r for r in res if not r.get("ok")]
    print("browser: cards rendered %d images, fail %d" % (len(res), len(bad)))
    for r in bad[:10]:
        print("  FAIL", r.get("url"), r.get("why"))
    return bad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8811")
    ap.add_argument("--browser", action="store_true", help="tarot.html 에서 78장 정·역 이미지를 실제로 로드")
    args = ap.parse_args()
    major, minor = ids()
    targets = [DECK + "/back.webp"]
    for cid in major + minor:
        targets.append("%s/%s.webp" % (DECK, cid))
        targets.append("%s/thumb/%s.webp" % (DECK, cid))
    bad = [r for r in (check(args.base, t) for t in targets) if not r["ok"]]
    print("major %d · minor %d · files %d · fail %d" % (len(major), len(minor), len(targets), len(bad)))
    for b in bad:
        print("  FAIL", b["url"], b["why"])
    if args.browser:
        bad += browser_check(args.base)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
