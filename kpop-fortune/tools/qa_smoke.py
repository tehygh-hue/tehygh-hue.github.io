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
STRICT_LEAK = False
OUT = os.path.join(ROOT, "tools", "out", "qa")

PAGES = ["index.html", "fortune.html", "tarot.html", "saju.html", "match.html?id=day6-youngk",
         "premium.html", "admin.html", "idols.html", "friends.html", "calendar.html",
         "favorites.html", "ranking.html", "auth.html", "terms.html", "privacy.html",
         "dex.html", "newyear.html?previewDate=2026-12-28"]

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
    ap.add_argument("--strict-leak", action="store_true", default=False,
                    help="동적 사주 문구까지 포함해 한국어 잔존을 실패로 처리")
    args = ap.parse_args()
    global STRICT_LEAK
    STRICT_LEAK = args.strict_leak
    os.makedirs(OUT, exist_ok=True)
    results = []
    broken = []

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])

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
        if fan_cards != 78 or slot_filled < 1 or not summary:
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


        # ---------- 6) 다국어: ja / ar(RTL) ----------
        for lang in ("ja", "ar"):
            errors = []
            ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
            page.goto(args.base + "/index.html?lang=" + lang, wait_until="networkidle")
            page.wait_for_timeout(900)
            info = {
                "check": "i18n-" + lang,
                "nav": page.eval_on_selector_all(".bottomnav .nav-label", "els => els.map(e => e.textContent)"),
                "dir": page.evaluate("document.documentElement.dir"),
                "kst": bool(page.query_selector(".kst-note")),
                "overflow": page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2"),
                "langOptions": page.eval_on_selector_all("#kpf-lang-sel option", "els => els.length"),
                "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors),
            }
            page.screenshot(path=os.path.join(OUT, "index-%s.png" % lang))
            results.append(info)
            if not info["nav"] or info["overflow"] or info["kpfErr"] or info["errors"] or info["langOptions"] < 11:
                broken.append(info)
            if lang == "ar" and info["dir"] != "rtl":
                broken.append({"check": "rtl-dir", "dir": info["dir"]})
            ctx.close()

        # ---------- 7) 이미지 로테이션 (같은 날 동일 · 어제 회피 · 핀) ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/index.html", wait_until="networkidle")
        page.wait_for_timeout(600)
        rot = page.evaluate("""(() => {
          const m = {id:'qa-1', name:'QA', images:[{url:'a.jpg'},{url:'b.jpg'},{url:'c.jpg'}]};
          const today = KPF.seed.todayKey();
          const pick = (k) => KPF.images.forMember(m, k).url;
          const pinned = Object.assign({}, m, {imagePin:{date: today, index: 2}});
          return { same: pick(today) === pick(today), yesterday: pick(KPF.images.shiftKey(today,-1)),
                   pin: KPF.images.forMember(pinned, today).url,
                   member: (KPF.data.member('bts-rm')||{}).imagePick || null };
        })()""")
        results.append({"check": "image-rotation", **rot})
        if not rot.get("same") or rot.get("pin") != "c.jpg":
            broken.append({"check": "image-rotation", **rot})
        ctx.close()

        # ---------- 8) 초대 링크(사주 키) 3인 궁합 ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/friends.html", wait_until="networkidle")
        page.wait_for_timeout(700)
        code = page.evaluate("""(() => {
          const b = {v:1, e:2, s:4, b:6, g:'M', n:'QA'};
          return btoa(JSON.stringify(b)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
        })()""")
        page.goto(args.base + "/friends.html?id=day6-youngk&sk=" + code, wait_until="networkidle")
        page.wait_for_timeout(700)
        try:
            page.fill("input[name=bd]", "1996-03-11")
            page.dispatch_event("input[name=bd]", "change")
            cns = page.query_selector("input[name=cns]")
            if cns:
                cns.check()
            page.click("[data-save]")
            page.wait_for_timeout(900)
            trio = page.inner_text("#result")
        except Exception as e:
            trio = "ERR " + str(e)[:120]
        results.append({"check": "invite", "text": trio[:160], "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)})
        if "3인" not in trio and "초대자" not in trio:
            broken.append({"check": "invite", "text": trio[:160]})
        page.screenshot(path=os.path.join(OUT, "friends-invite.png"))
        ctx.close()

        # ---------- 9) 도감 · 미션 ----------
        errors = []
        ctx, page = new_page(browser, {"width": 360, "height": 800}, errors)
        page.goto(args.base + "/dex.html", wait_until="networkidle")
        page.wait_for_timeout(700)
        info = {"check": "dex", "cards": page.eval_on_selector_all(".dex-card", "e => e.length"),
                "missions": page.eval_on_selector_all(".mission-row", "e => e.length"),
                "kpfErr": page.evaluate("window.__kpfErr||[]"), "errors": list(errors)}
        results.append(info)
        if info["cards"] != 22 or info["missions"] != 3 or info["kpfErr"]:
            broken.append(info)
        page.screenshot(path=os.path.join(OUT, "dex.png"))
        ctx.close()

        # ---------- 10) 한국어 잔존(미번역) 스캔: en / ja / ar ----------
        import re
        import urllib.request as _u
        LEAK_PAGES = ["index.html", "fortune.html", "tarot.html?spread=love", "dex.html", "idols.html",
                      "match.html?id=day6-youngk", "favorites.html", "ranking.html", "calendar.html",
                      "newyear.html?previewDate=2026-12-28", "premium.html", "friends.html", "saju.html"]
        HANGUL = re.compile(r"[\uac00-\ud7a3]")
        for lang in ("en", "ja", "ar"):
            leaks = {}
            for path in LEAK_PAGES:
                errors = []
                ctx, page = new_page(browser, {"width": 390, "height": 844}, errors)
                try:
                    page.goto(args.base + "/" + path + ("&" if "?" in path else "?") + "lang=" + lang,
                              wait_until="domcontentloaded", timeout=15000)
                    page.wait_for_timeout(1200)
                    texts = page.evaluate("""() => {
                      const out = [];
                      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
                      let n;
                      while ((n = walk.nextNode())) {
                        const t = (n.textContent || '').trim();
                        if (t) out.push(t);
                      }
                      return out;
                    }""")
                    NATIVE = {"한국어", "일본어", "简体中文", "繁體中文", "Español", "Bahasa Indonesia", "ไทย", "Tiếng Việt", "Português (BR)", "العربية", "English"}
                    bad = [t for t in texts if HANGUL.search(t) and t not in NATIVE]
                    if bad:
                        leaks[path] = bad[:6]
                except Exception as e:
                    leaks[path] = ["ERR " + str(e)[:80]]
                finally:
                    ctx.close()
            info = {"check": "leak-" + lang, "leaks": leaks, "pages": len(leaks)}
            results.append(info)
            if leaks and STRICT_LEAK:
                broken.append(info)

        # ---------- 11) 타로 이미지 23장 HTTP 200 + 실제 렌더 ----------
        tarot_assets = ["assets/tarot/neon-v1/back.webp"] + [
            "assets/tarot/neon-v1/major-%02d.webp" % i for i in range(22)] + [
            "assets/tarot/neon-v1/minor-%s-%02d.webp" % (s, n) for s in ("wands", "cups", "swords", "pentacles") for n in range(1, 15)]
        bad_http = []
        for a in tarot_assets:
            try:
                with _u.urlopen(args.base + "/" + a, timeout=10000) as r:
                    if r.status != 200:
                        bad_http.append((a, r.status))
            except Exception as e:
                bad_http.append((a, str(e)[:60]))
        errors = []
        ctx, page = new_page(browser, {"width": 390, "height": 844}, errors)
        page.goto(args.base + "/dex.html?lang=ko", wait_until="networkidle")
        page.wait_for_timeout(500)
        rendered = page.evaluate("""() => {
          const ids = Array.from({length: 22}, (_, i) => 'major-' + String(i).padStart(2, '0'))
            .concat(['wands','cups','swords','pentacles'].flatMap(s => Array.from({length: 14}, (_, i) => 'minor-' + s + '-' + String(i + 1).padStart(2, '0'))));
          return Promise.all(ids.map(id => new Promise(res => {
            const im = new Image();
            im.onload = () => res([id, im.naturalWidth > 0]);
            im.onerror = () => res([id, false]);
            im.src = 'assets/tarot/neon-v1/' + id + '.webp';
          })));
        }""")
        bad_render = [r for r in rendered if not r[1]]
        back_ok = page.evaluate("""() => new Promise(res => { const im = new Image();
          im.onload = () => res(im.naturalWidth > 0); im.onerror = () => res(false);
          im.src = 'assets/tarot/neon-v1/back.webp'; })""")
        info = {"check": "tarot-assets", "http": len(tarot_assets) - len(bad_http), "bad": bad_http,
                "rendered": len(rendered) - len(bad_render), "back": back_ok}
        results.append(info)
        if bad_http or bad_render or not back_ok:
            broken.append(info)
        ctx.close()

        # ---------- 10) PIN 평문 0건 ----------
        import re
        hits = []
        PIN_LITERAL = re.compile(r"(ADMIN_PIN\s*[:=]\s*['\"]?\d{3,8}|ADMIN_PIN\s*=\s*['\"][^'\"]+['\"]|pin\s*===\s*['\"]\d{4}['\"])")
        for root_dir, _, files in os.walk(ROOT):
            if "/tools/out" in root_dir or "/.git" in root_dir:
                continue
            for fn in files:
                if not fn.endswith((".js", ".html", ".json")):
                    continue
                fp = os.path.join(root_dir, fn)
                try:
                    txt = open(fp, encoding="utf-8", errors="ignore").read()
                except Exception:
                    continue
                for m in PIN_LITERAL.finditer(txt):
                    if "example" in txt[max(0, m.start() - 60):m.start()].lower():
                        continue
                    hits.append(os.path.relpath(fp, ROOT) + " :: " + m.group(0)[:40])
        results.append({"check": "pin-plain", "hits": hits})
        if hits:
            broken.append({"check": "pin-plain", "hits": hits})

        browser.close()

    summary = {
        "ok": len(broken) == 0,
        "pagesChecked": len(results),
        "broken": broken,
        "results": results,
    }
    with open(os.path.join(OUT, "report.json"), "w", encoding="utf-8", errors="replace") as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)
    print(json.dumps(summary, ensure_ascii=False, indent=1)[:6000])
    print("\nSHOTS:", OUT)
    return 0 if not broken else 1


if __name__ == "__main__":
    sys.exit(main())
