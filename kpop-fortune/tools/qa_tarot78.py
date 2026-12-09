#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""타로 78장 덱 실전 검증 — 3장 뽑기를 ko/en/ja/ar 로 실제 수행합니다.

확인 항목
  - 부채꼴 카드 78장 · 3장 선택 · 슬롯 뒤집기 · 결과 렌더
  - 카드별 해석 → 종합운세 → 오늘 할 일 순서
  - 카드 앞면 이미지(마이너 포함) 200 로드, 4xx/5xx 응답 0
  - 비한국어 화면 한글 잔존 0, 가로 스크롤 0, 콘솔/__kpfErr 0
  - 390px(모바일) · 1280px(데스크톱) 스크린샷

사용:
  python3 -m http.server 8811 --bind 127.0.0.1 &
  python3 tools/qa_tarot78.py --base http://127.0.0.1:8811
"""
import argparse
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "tools", "out", "qa78")
HANGUL = re.compile(r"[\uac00-\ud7a3]")
NATIVE = {"한국어", "일본어", "简体中文", "繁體中文", "Español", "Bahasa Indonesia", "ไทย", "Tiếng Việt", "Português (BR)", "العربية", "English"}

BIRTH_FN = """
(() => {
  const b = { y: 1993, m: 9, d: 17, lunar: false, hour: 10, minute: 0, gender: 'M', trueSolar: false, jasi: 'ya' };
  localStorage.setItem('kpf.guest.birth', JSON.stringify(b));
})();
"""

READ = """() => {
  const slots = [...document.querySelectorAll('.slot')].map(s => {
    const img = s.querySelector('.sf-img');
    const front = s.querySelector('.slot-front');
    return {
      card: s.getAttribute('data-card'),
      reversed: front ? front.classList.contains('reverse') : null,
      img: img ? (getComputedStyle(img).backgroundImage.match(/url\\(["']?(.*?)["']?\\)/) || [])[1] || '' : '',
      text: s.innerText.replace(/\\s+/g, ' ').trim().slice(0, 80)
    };
  });
  const blocks = [...document.querySelectorAll('.tarot-result .tarot-block')].map(b => b.innerText.replace(/\\s+/g, ' ').trim());
  const sum = document.getElementById('tarot-summary');
  const order = [...document.querySelectorAll('#stage .tarot-result, #stage #tarot-summary')].map(e => e.id || 'per-card');
  const nodes = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) { const t = (n.textContent || '').trim(); if (t) nodes.push(t); }
  const native = ['한국어','일본어','简体中文','繁體中文','Español','Bahasa Indonesia','ไทย','Tiếng Việt','Português (BR)','العربية','English'];
  return {
    slots: slots,
    blocks: blocks,
    summary: sum ? sum.innerText.replace(/\\s+/g, ' ').trim() : null,
    action: sum ? (([...sum.querySelectorAll('p')].map(p => p.innerText.trim()).find(t => /할 일|small step|やること|خطوة اليوم|Paso pequeño/i.test(t))) || '') : '',
    order: order,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
    hangul: nodes.filter(t => /[\\uac00-\\ud7a3]/.test(t) && !native.includes(t)).slice(0, 8),
    kpfErr: window.__kpfErr || []
  };
}"""


def draw(page, need=3):
    page.click("#begin")
    page.wait_for_timeout(350)
    page.click("#skip")
    page.wait_for_timeout(350)
    box = page.query_selector("#hold").bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(1800)
    page.mouse.up()
    page.wait_for_timeout(1900)
    fan = page.eval_on_selector_all(".fan-card", "els => els.length")
    # 부채꼴은 겹쳐 있어 DOM 클릭으로 3장을 고릅니다(실제 뽑기 로직은 그대로).
    for i in range(need):
        page.evaluate("i => { const els = document.querySelectorAll('.fan-card'); if (els[i]) els[i].click(); }", i)
        page.wait_for_timeout(250)
    page.wait_for_timeout(500)
    picked = page.eval_on_selector_all(".slot.filled", "els => els.length")
    for i in range(need):
        page.evaluate("i => { const s = document.querySelectorAll('.slot')[i]; if (s) s.click(); }", i)
        page.wait_for_timeout(450)
    page.wait_for_timeout(1500)
    return fan, picked


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8811")
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    report = {"runs": [], "problems": []}

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])
        cases = [("ko", "love", 390, 844, 3), ("en", "love", 390, 844, 3), ("ja", "study", 390, 844, 3),
                 ("ar", "money", 390, 844, 3), ("ko", "love", 1280, 900, 3),
                 ("ko", "today", 390, 844, 1), ("en", "food", 390, 844, 1)]
        for idx, (lang, spread, w, h, need) in enumerate(cases):
            errors, bad_http = [], []
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
            page = ctx.new_page()
            page.set_default_timeout(15000)
            page.add_init_script(BIRTH_FN)
            page.on("console", lambda m: errors.append(("console:" + m.type, m.text)) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(("pageerror", str(e))))
            page.on("response", lambda r: bad_http.append((r.url, r.status)) if r.status >= 400 else None)
            run = {"lang": lang, "spread": spread, "viewport": "%dx%d" % (w, h), "need": need}
            try:
                page.goto("%s/tarot.html?spread=%s&lang=%s" % (args.base, spread, lang), wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(1200)
                fan, picked = draw(page, need)
                info = page.evaluate(READ)
                info.update({"fan": fan, "picked": picked, "errors": list(errors), "badHttp": bad_http})
                # 슬롯 앞면 이미지 실제 로드 확인
                info["images"] = page.evaluate("""urls => Promise.all(urls.map(u => new Promise(res => {
                    if (!u) return res([u, false]);
                    const im = new Image(); im.onload = () => res([u, im.naturalWidth > 0]);
                    im.onerror = () => res([u, false]); im.src = u;
                })))""", [s["img"] for s in info["slots"]])
                page.screenshot(path=os.path.join(OUT, "%02d-%s-%s.png" % (idx, lang, spread)))
                run.update(info)
                ids = [s["card"] for s in info["slots"]]
                minor = [i for i in ids if i and i.startswith("minor-")]
                run["minorCards"] = minor
                if fan != 78:
                    report["problems"].append([run["lang"], "fan %s" % fan])
                if picked != need:
                    report["problems"].append([run["lang"], "picked %s/%s" % (picked, need)])
                if not info["summary"]:
                    report["problems"].append([run["lang"], "no summary"])
                if info["order"] != ["per-card", "tarot-summary"]:
                    report["problems"].append([run["lang"], "order %s" % info["order"]])
                if len(info["blocks"]) != need:
                    report["problems"].append([run["lang"], "blocks %s/%s" % (len(info["blocks"]), need)])
                if not all(ok for _, ok in info["images"]):
                    report["problems"].append([run["lang"], "images %s" % info["images"]])
                if info["overflow"]:
                    report["problems"].append([run["lang"], "overflow"])
                if info["kpfErr"] or errors:
                    report["problems"].append([run["lang"], "errors %s %s" % (info["kpfErr"], errors[:2])])
                if bad_http:
                    report["problems"].append([run["lang"], "http %s" % bad_http[:3]])
                if lang != "ko" and info["hangul"]:
                    report["problems"].append([run["lang"], "hangul %s" % info["hangul"]])
                if lang != "ko" and not info["action"]:
                    report["problems"].append([run["lang"], "no action line"])
            except Exception as e:
                run["exception"] = str(e)[:300]
                report["problems"].append([run["lang"], "exception %s" % str(e)[:200]])
                try:
                    page.screenshot(path=os.path.join(OUT, "%02d-%s-error.png" % (idx, lang)))
                except Exception:
                    pass
            finally:
                ctx.close()
            report["runs"].append(run)
        browser.close()

    with open(os.path.join(OUT, "report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    for r in report["runs"]:
        print("== %s/%s %s fan=%s picked=%s minor=%s" % (r["lang"], r["spread"], r["viewport"], r.get("fan"), r.get("picked"), r.get("minorCards")))
        if r.get("summary"):
            print("   cards:", [s["card"] for s in r["slots"]])
            print("   blocks:", len(r.get("blocks") or []), "| order:", r.get("order"))
            print("   action:", (r.get("action") or "")[:110])
        if r.get("exception"):
            print("   EXC:", r["exception"])
    print("\nPROBLEMS:", json.dumps(report["problems"], ensure_ascii=False)[:3000])
    print("SHOTS:", OUT)
    return 0 if not report["problems"] else 1


if __name__ == "__main__":
    sys.exit(main())
