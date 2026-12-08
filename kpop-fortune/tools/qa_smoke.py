#!/usr/bin/env python3
"""QA 스모크 테스트 — 실제 Chromium으로 주요 페이지를 열고 콘솔 에러 0건을 확인합니다.

사용:
  python3 -m http.server 8811 --bind 127.0.0.1 &   # 저장소 루트(kpop-fortune)에서
  python3 tools/qa_smoke.py --base http://127.0.0.1:8811
  (스크린샷: tools/out/qa/*.png)

검사 항목
  - window.__kpfErr 비어 있음 (guard.js 수집)
  - console error / pageerror 0건
  - 주요 화면 렌더(요소 개수) 및 상호작용(운세 탭, 타로 5단계, 프리미엄, 관리자 잠금)
  - 모바일 360×800 · 데스크톱 1280×900
"""
import argparse
import json
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "tools", "out", "qa")

PAGES = ["index.html", "fortune.html", "tarot.html", "saju.html", "match.html?id=day6-youngk",
         "premium.html", "admin.html", "idols.html", "friends.html", "calendar.html",
         "favorites.html", "ranking.html", "auth.html", "terms.html", "privacy.html"]

BIRTH_FN = """
(() => {
  const b = { y: 1993, m: 9, d: 17, lunar: false, hour: 10, minute: 0, gender: 'M', trueSolar: false, jasi: 'ya' };
  localStorage.setItem('kpf.guest.birth', JSON.stringify(b));
  localStorage.setItem('kpf.lang', 'ko');
})();
"""


def new_page(browser, viewport, errors):
    ctx = browser.new_context(viewport=viewport, device_scale_factor=1)
    page = ctx.new_page()
    page.set_default_timeout(9000)
    page.add_init_script(BIRTH_FN)
    page.on("console", lambda m: errors.append(("console:" + m.type, m.text)) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(("pageerror", str(e))))
    return ctx, page


def check(page, errors, name):
    kpf = page.evaluate("window.__kpfErr || []")
    return {"page": name, "kpfErr": kpf, "errors": list(errors)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8811")
    ap.add_argument("--shots", action="store_true", default=True)
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    results = []
    broken = []

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------- 1) 페이지 순회 (모바일 / 데스크톱) ----------
        for label, vp in (("mobile", {"width": 360, "height": 800}), ("desktop", {"width": 1280, "height": 900})):
            for path in PAGES:
                errors = []
                ctx, page = new_page(browser, vp, errors)
                try:
                    page.goto(args.base + "/" + path, wait_until="networkidle", timeout=25000)
                    page.wait_for_timeout(600)
                    info = check(page, errors, path)
                    info["viewport"] = label
                    results.append(info)
                    if info["kpfErr"] or info["errors"]:
                        broken.append(info)
                    if label == "mobile" and args.shots and path in ("index.html", "fortune.html", "tarot.html", "premium.html", "saju.html"):
                        page.screenshot(path=os.path.join(OUT, "mobile-" + path.split("?")[0].replace(".html", "") + ".png"), full_page=False)
                except Exception as e:
                    broken.append({"page": path, "viewport": label, "exception": str(e)})
                finally:
                    ctx.close()

        # ---------- 2) 운세: 8탭 + 카테고리 전환 ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/fortune.html", wait_until="networkidle")
        page.wait_for_timeout(800)
        tabs = page.eval_on_selector_all("#ftabs [data-cat]", "els => els.map(e => e.getAttribute('data-cat'))")
        page.click("#ftabs [data-cat='love']")
        page.wait_for_timeout(300)
        love_text = page.inner_text(".three-row.good .tr-text")
        terms = page.eval_on_selector_all(".term", "els => els.slice(0,3).map(e => e.textContent)")
        page.click(".term")
        page.wait_for_timeout(400)
        tooltip = page.eval_on_selector_all(".modal .modal-title", "els => els.map(e => e.textContent)")
        fortune_shot = os.path.join(OUT, "fortune-love.png")
        page.screenshot(path=fortune_shot)
        results.append({"check": "fortune", "tabs": tabs, "love": love_text, "terms": terms,
                        "tooltip": tooltip, "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)})
        if len(tabs) != 8 or not love_text:
            broken.append({"check": "fortune", "tabs": tabs, "love": love_text})
        ctx.close()

        # ---------- 3) 타로 5단계 ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/tarot.html?spread=today", wait_until="networkidle")
        page.wait_for_timeout(900)
        page.screenshot(path=os.path.join(OUT, "tarot-1-setup.png"))
        page.click("#begin")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "tarot-2-question.png"))
        page.fill("#q", "이번 주 최애와의 궁합?")
        page.click("#next")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "tarot-3-shuffle.png"))
        # 길게 눌러 셔플 (1.7s)
        box = page.query_selector("#hold").bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.wait_for_timeout(1800)
        page.mouse.up()
        page.wait_for_timeout(900)
        page.screenshot(path=os.path.join(OUT, "tarot-4-fan.png"))
        fan_cards = page.eval_on_selector_all(".fan-card", "els => els.length")
        # 부채꼴은 카드가 겹쳐 있어 좌표 클릭이 가려질 수 있어 DOM 클릭으로 선택 동작을 확인합니다.
        page.eval_on_selector(".fan-card", "el => el.click()")
        page.wait_for_timeout(700)
        page.screenshot(path=os.path.join(OUT, "tarot-5-slot.png"))
        slot_filled = page.eval_on_selector_all(".slot.filled", "els => els.length")
        page.click(".slot.filled")
        page.wait_for_timeout(1400)
        page.screenshot(path=os.path.join(OUT, "tarot-6-summary.png"))
        summary = page.eval_on_selector("#tarot-summary", "el => el ? el.innerText.slice(0,120) : null")
        results.append({"check": "tarot", "fanCards": fan_cards, "slotFilled": slot_filled, "summary": summary,
                        "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)})
        if fan_cards != 22 or slot_filled < 1 or not summary:
            broken.append({"check": "tarot", "fanCards": fan_cards, "slotFilled": slot_filled, "summary": summary})
        ctx.close()

        # ---------- 4) 프리미엄(베타) ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/premium.html", wait_until="networkidle")
        page.wait_for_timeout(700)
        premium_text = page.inner_text("#premium-root")
        has_price_visible = "6,900원" in premium_text.split("정식 오픈 예정")[0]
        page.screenshot(path=os.path.join(OUT, "premium-beta.png"))
        results.append({"check": "premium", "beta": "베타" in premium_text, "priceAboveFold": has_price_visible,
                        "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)})
        if has_price_visible:
            broken.append({"check": "premium", "reason": "가격표가 접기 밖에 노출"})
        ctx.close()

        # ---------- 5) 관리자 잠금 (PIN 해시 미설정) ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/admin.html", wait_until="networkidle")
        page.wait_for_timeout(500)
        page.fill("#pin", "0000")
        page.click("#go")
        page.wait_for_timeout(700)
        msg = page.inner_text("#pinerr")
        results.append({"check": "admin", "gate": msg, "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)})
        if "해시" not in msg:
            broken.append({"check": "admin", "gate": msg})
        ctx.close()

        # ---------- 6) 영어 전환 (키 기반) ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/index.html?lang=en", wait_until="networkidle")
        page.wait_for_timeout(800)
        nav = page.eval_on_selector_all(".bottomnav .nav-label", "els => els.map(e => e.textContent)")
        hero = page.inner_text("h1")
        page.screenshot(path=os.path.join(OUT, "index-en.png"))
        results.append({"check": "i18n-en", "nav": nav, "hero": hero, "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)})
        if "Home" not in nav:
            broken.append({"check": "i18n-en", "nav": nav})
        ctx.close()

        browser.close()

    summary = {
        "ok": len(broken) == 0,
        "pagesChecked": len(results),
        "broken": broken,
        "results": results,
    }
    with open(os.path.join(OUT, "report.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)
    print(json.dumps(summary, ensure_ascii=False, indent=1)[:6000])
    print("\nSHOTS:", OUT)
    return 0 if not broken else 1


if __name__ == "__main__":
    sys.exit(main())
