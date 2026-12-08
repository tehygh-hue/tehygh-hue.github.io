#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""한국어 잔존 스캔 — 로케일별로 화면에 보이는 한글 텍스트를 모읍니다.

사용:
  python3 -m http.server 8811 --bind 127.0.0.1 &
  python3 tools/leak_scan.py --langs ja,es --json tools/out/leak.json --shots tools/out/leak

검사 대상: text node, placeholder, aria-label, title, option 라벨, img alt
예외: 언어 선택지의 "한국어" 라벨 1건
"""
import argparse
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HANGUL = re.compile(r"[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]")

PAGES = [
    ("home", "index.html"),
    ("fortune", "fortune.html"),
    ("saju", "saju.html"),
    ("match", "match.html?id=day6-youngk"),
    ("idols", "idols.html"),
    ("friends", "friends.html"),
    ("premium", "premium.html"),
    ("calendar", "calendar.html"),
    ("favorites", "favorites.html"),
    ("ranking", "ranking.html"),
    ("auth", "auth.html"),
    ("admin", "admin.html"),
    ("tarot", "tarot.html"),
    ("newyear", "newyear.html?previewDate=2026-12-28"),
    ("dex", "dex.html"),
    ("terms", "terms.html"),
    ("privacy", "privacy.html"),
]

BIRTH_FN = """
(() => {
  const b = { y: 1993, m: 9, d: 17, lunar: false, hour: 10, minute: 0, gender: 'M', trueSolar: false, jasi: 'ya' };
  localStorage.setItem('kpf.guest.birth', JSON.stringify(b));
  localStorage.setItem('kpf.lang', '%s');
  localStorage.setItem('kpf.favorites', JSON.stringify(['day6-youngk','bts-jungkook','ive-wonyoung']));
})();
"""

COLLECT_JS = r"""
() => {
  const isHangul = (s) => /[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]/.test(s);
  const out = [];
  const skip = (n) => {
    const p = n.parentElement;
    if (!p) return true;
    const tag = p.nodeName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'NOSCRIPT') return true;
    if (p.closest('[data-no-i18n]')) return true;
    return false;
  };
  const pathOf = (el) => {
    if (!el) return '';
    const bits = [];
    let n = el;
    for (let i = 0; i < 4 && n && n.nodeType === 1; i++) {
      let s = n.nodeName.toLowerCase();
      if (n.id) { s += '#' + n.id; bits.unshift(s); break; }
      if (n.className && typeof n.className === 'string') s += '.' + n.className.trim().split(/\s+/)[0];
      bits.unshift(s);
      n = n.parentElement;
    }
    return bits.join('>');
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  const seen = new Set();
  while (walker.nextNode()) {
    const n = walker.currentNode;
    const t = (n.nodeValue || '').trim();
    if (!t || !isHangul(t)) continue;
    if (skip(n)) continue;
    const el = n.parentElement;
    if (el && el.offsetParent === null && getComputedStyle(el).position !== 'fixed') {
      // 숨김 요소도 기록하되 hidden 표시
    }
    const key = pathOf(el) + '|' + t;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ type: 'text', text: t, el: pathOf(el), html: (el ? el.innerHTML : '').slice(0, 200) });
  }
  document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach((el) => {
    ['placeholder', 'aria-label', 'title', 'alt'].forEach((a) => {
      const v = el.getAttribute(a);
      if (v && isHangul(v)) out.push({ type: 'attr:' + a, text: v, el: pathOf(el) });
    });
  });
  return out;
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8811")
    ap.add_argument("--langs", default="ja,es,en,ar,zh-Hans,zh-Hant,id,th,vi,pt-BR")
    ap.add_argument("--json", default=os.path.join(ROOT, "tools", "out", "leak.json"))
    ap.add_argument("--shots", default=os.path.join(ROOT, "tools", "out", "leak"))
    ap.add_argument("--pages", default="")
    args = ap.parse_args()

    langs = [x.strip() for x in args.langs.split(",") if x.strip()]
    pages = PAGES
    if args.pages:
        want = set(x.strip() for x in args.pages.split(","))
        pages = [p for p in PAGES if p[0] in want]
    os.makedirs(os.path.dirname(args.json), exist_ok=True)
    if args.shots:
        os.makedirs(args.shots, exist_ok=True)

    report = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])
        for lang in langs:
            report[lang] = {}
            for name, path in pages:
                errors = []
                ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
                page = ctx.new_page()
                page.set_default_timeout(12000)
                page.add_init_script(BIRTH_FN % lang)
                page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: errors.append(str(e)))
                url = args.base + "/" + path + ("&" if "?" in path else "?") + "lang=" + lang
                try:
                    page.goto(url, wait_until="networkidle", timeout=30000)
                    page.wait_for_timeout(900)
                    leaks = page.evaluate(COLLECT_JS)
                    title = page.title()
                    if HANGUL.search(title or ""):
                        leaks.append({"type": "title", "text": title, "el": "document.title"})
                    report[lang][name] = {"leaks": leaks, "errors": errors, "url": url}
                    if args.shots and leaks:
                        page.screenshot(path=os.path.join(args.shots, "%s-%s.png" % (lang, name)), full_page=True)
                except Exception as e:
                    report[lang][name] = {"error": str(e)}
                finally:
                    ctx.close()
        browser.close()

    with open(args.json, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)

    total = 0
    for lang, pages_ in report.items():
        counts = []
        for name, info in pages_.items():
            n = len(info.get("leaks") or [])
            total += n
            counts.append("%s:%d" % (name, n))
        print(lang, " ".join(counts))
    print("TOTAL leaks:", total)


if __name__ == "__main__":
    main()
