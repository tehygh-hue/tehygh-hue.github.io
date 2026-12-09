#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gumroad 30일 이용권 배선 검증 — 내장 http.server + headless chromium(playwright).

실행: python3 tools/test_premium_pass.py
결과: tools/out/qa/pass/test-results.json (스크린샷 포함, 저장소에는 커밋하지 않음)
"""
import functools
import json
import os
import re
import sys
import threading
import traceback
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

PORT = 8822
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "http://127.0.0.1:%d" % PORT
EVID = os.path.join(ROOT, "tools", "out", "qa", "pass")
HANGUL = re.compile(r"[가-힣]")
results = []
fails = []


def serve():
    handler = functools.partial(SimpleHTTPRequestHandler, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def attach(page, errs):
    def on_console(m):
        if m.type != "error":
            return
        if m.text.startswith("Failed to load resource"):
            return  # 상태 코드는 response 훅에서 따로 본다
        errs.append(("console", m.text))
    page.on("console", on_console)
    page.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
    page.on("response", lambda r: errs.append(("http" + str(r.status), r.url)) if r.status >= 400 else None)


def real_errors(errs):
    """검로드 verify API의 404는 '유효하지 않은 키' 응답이라 기대값 — 제외."""
    return [e for e in errs if not (e[0].startswith("http") and "api.gumroad.com" in e[1])]


def checker(page):
    return page.evaluate("window.__kpfErr || []")


def new_ctx(browser, lang="ko", width=390, license=None, scheme="light"):
    ctx = browser.new_context(viewport={"width": width, "height": 844}, device_scale_factor=2,
                              color_scheme=scheme,
                              locale="ko-KR" if lang == "ko" else lang.replace("zh-Hans", "zh-CN").replace("zh-Hant", "zh-TW"))
    errs = []
    ctx.on("page", lambda p: attach(p, errs))
    init = "try{if(location.protocol==='http:'||location.protocol==='https:'){"
    init += "localStorage.setItem('kpf.lang','%s');" % lang
    if license:
        init += "localStorage.setItem('kpf_gumroad_license', %s);" % json.dumps(json.dumps(license, ensure_ascii=False))
    init += "}}catch(e){}"
    ctx.add_init_script(init)
    return ctx, errs


def run(name, fn):
    try:
        fn()
    except Exception:
        fails.append("%s: %s" % (name, traceback.format_exc().splitlines()[-1]))
        results.append({"check": name, "exception": traceback.format_exc()[-800:]})


def main():
    os.makedirs(EVID, exist_ok=True)
    srv = serve()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])

            def t_invalid():
                ctx, errs = new_ctx(b)
                page = ctx.new_page()
                page.goto(BASE + "/premium.html", wait_until="networkidle")
                page.wait_for_selector("#pass-key")
                buy = page.eval_on_selector("#pass-buy", "el => ({href: el.href, target: el.target, rel: el.rel})")
                page.fill("#pass-key", "TEST-INVALID-1234")
                page.click("#pass-go")
                page.wait_for_timeout(3500)
                msg = page.inner_text("#pass-msg").strip()
                disabled = page.eval_on_selector("#pass-go", "el => el.disabled")
                label = page.inner_text("#pass-go")
                page.screenshot(path=os.path.join(EVID, "ko-invalid-key.png"))
                results.append({"check": "invalid-key", "msg": msg, "buttonDisabled": disabled, "button": label,
                                "buy": buy, "kpfErr": checker(page), "errors": real_errors(errs),
                                "apiStatus": sorted(set(e[0] + " " + e[1] for e in errs if e[0].startswith("http")))})
                if "유효하지" not in msg or disabled:
                    fails.append("invalid-key msg/button: %s / %s" % (msg, disabled))
                if buy["href"] != "https://tehygh.gumroad.com/l/kstar-premium-30d?wanted=true" or buy["target"] != "_blank":
                    fails.append("buy link: " + json.dumps(buy))
                if real_errors(errs) or checker(page):
                    fails.append("invalid-key console: " + json.dumps((real_errors(errs) + checker(page))[:3], ensure_ascii=False))
                ctx.close()

            def t_empty():
                ctx, errs = new_ctx(b)
                page = ctx.new_page()
                page.goto(BASE + "/premium.html", wait_until="networkidle")
                page.click("#pass-go")
                page.wait_for_timeout(400)
                msg = page.inner_text("#pass-msg").strip()
                results.append({"check": "empty-key", "msg": msg, "errors": real_errors(errs)})
                if "입력" not in msg:
                    fails.append("empty-key: " + msg)
                ctx.close()

            def t_mock():
                until = "2027-01-08T00:00:00.000Z"
                ctx, errs = new_ctx(b, license={"key": "MOCK-TEST-KEY-0001", "until": until, "email": "mock@example.com"})
                page = ctx.new_page()
                page.goto(BASE + "/premium.html", wait_until="networkidle")
                page.wait_for_timeout(1200)
                body = page.inner_text("#pass")
                st = page.evaluate("({prem: KPF.store.isPremium(), g: KPF.gumroad.status(), ents: KPF.store.entitlements().length})")
                opened = page.eval_on_selector_all("[data-open]", "els => els.map(e => e.textContent.trim())")
                page.screenshot(path=os.path.join(EVID, "ko-active-pass.png"))
                results.append({"check": "mock-active", "pass": body[:220], "state": st, "planButtons": opened,
                                "kpfErr": checker(page), "errors": real_errors(errs)})
                if "사용 중" not in body or "2027.01.08" not in body:
                    fails.append("mock-active badge: " + body[:120])
                if not st["prem"] or not st["g"]["active"]:
                    fails.append("mock-active state: " + json.dumps(st))
                if not all("이미 열람" in t for t in opened):
                    fails.append("mock-active plans: " + json.dumps(opened, ensure_ascii=False))
                if real_errors(errs) or checker(page):
                    fails.append("mock-active console: " + json.dumps((real_errors(errs) + checker(page))[:3], ensure_ascii=False))
                page.reload(wait_until="networkidle")
                page.wait_for_timeout(800)
                ents = page.evaluate("KPF.store.entitlements().filter(e=>e.plan==='monthly').length")
                results.append({"check": "no-double-grant", "monthlyEntitlements": ents})
                if ents != 1:
                    fails.append("double grant: %s" % ents)
                # 테스트용 localStorage 비우기
                page.evaluate("localStorage.removeItem('kpf_gumroad_license'); Object.keys(localStorage).filter(k=>k.indexOf('kpf_gumroad_activated_')===0).forEach(k=>localStorage.removeItem(k));")
                cleared = page.evaluate("({lic: localStorage.getItem('kpf_gumroad_license'), act: KPF.gumroad.status().active})")
                results.append({"check": "cleared", "state": cleared})
                if cleared["lic"] or cleared["act"]:
                    fails.append("clear-test-storage: " + json.dumps(cleared))
                ctx.close()

                ctx, errs = new_ctx(b)
                page = ctx.new_page()
                page.goto(BASE + "/premium.html", wait_until="networkidle")
                page.wait_for_timeout(700)
                fresh = page.inner_text("#pass")
                fresh_state = page.evaluate("({prem: KPF.store.isPremium(), act: KPF.gumroad.status().active})")
                results.append({"check": "fresh-after-clear", "pass": fresh[:60], "state": fresh_state, "errors": real_errors(errs)})
                if "이미 구매했다면" not in fresh or fresh_state["prem"] or fresh_state["act"]:
                    fails.append("fresh-after-clear: " + json.dumps(fresh_state))
                ctx.close()

            def t_expired():
                past = "2026-11-01T00:00:00.000Z"
                ctx, errs = new_ctx(b, license={"key": "MOCK-EXPIRED-KEY", "until": past})
                page = ctx.new_page()
                page.goto(BASE + "/premium.html", wait_until="networkidle")
                page.wait_for_timeout(2500)
                txt = page.inner_text("#pass")
                st = page.evaluate("({prem: KPF.store.isPremium(), g: KPF.gumroad.status()})")
                results.append({"check": "expired", "pass": txt[:200], "state": st, "errors": real_errors(errs)})
                if "만료된 이용권" not in txt or st["prem"] or st["g"]["active"]:
                    fails.append("expired card: " + json.dumps(st))
                ctx.close()

            def t_langs():
                for lang in ("en", "ja", "ar", "es", "zh-Hans", "zh-Hant", "id", "th", "vi", "pt-BR"):
                    ctx, errs = new_ctx(b, lang=lang)
                    page = ctx.new_page()
                    page.goto(BASE + "/premium.html", wait_until="networkidle")
                    page.wait_for_timeout(1100)
                    root_txt = page.inner_text("#premium-root")
                    pass_txt = page.inner_text("#pass")
                    hangul = HANGUL.findall(root_txt)
                    overflow = page.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, dir: document.documentElement.dir})")
                    results.append({"check": "lang-" + lang, "pass": pass_txt[:110], "hangul": len(hangul),
                                    "hangulSample": "".join(hangul[:20]), "overflow": overflow,
                                    "kpfErr": checker(page), "errors": real_errors(errs)})
                    if hangul:
                        fails.append("hangul in %s: %s" % (lang, "".join(hangul[:20])))
                    if overflow["sw"] > overflow["cw"] + 1:
                        fails.append("overflow %s: %s" % (lang, json.dumps(overflow)))
                    if real_errors(errs) or checker(page):
                        fails.append("console %s: %s" % (lang, json.dumps((real_errors(errs) + checker(page))[:3], ensure_ascii=False)))
                    if lang in ("en", "ja", "ar"):
                        page.screenshot(path=os.path.join(EVID, "pass-%s-390.png" % lang))
                    if lang == "ar":
                        page.screenshot(path=os.path.join(EVID, "pass-ar-full.png"), full_page=True)
                    ctx.close()

            def t_desktop_dark():
                ctx, errs = new_ctx(b, width=1280, scheme="dark")
                page = ctx.new_page()
                page.goto(BASE + "/premium.html", wait_until="networkidle")
                page.wait_for_timeout(900)
                page.screenshot(path=os.path.join(EVID, "pass-ko-dark-desktop.png"))
                results.append({"check": "desktop-dark", "errors": real_errors(errs), "kpfErr": checker(page)})
                if real_errors(errs) or checker(page):
                    fails.append("desktop-dark console: " + json.dumps(real_errors(errs)[:3], ensure_ascii=False))
                ctx.close()

            def t_terms():
                ctx, errs = new_ctx(b)
                page = ctx.new_page()
                page.goto(BASE + "/terms.html?lang=en", wait_until="networkidle")
                page.wait_for_timeout(800)
                row = page.evaluate("Array.from(document.querySelectorAll('table.data tr')).map(r=>r.innerText.replace(/\\s+/g,' ')).slice(0,9)")
                page.screenshot(path=os.path.join(EVID, "terms-en.png"), full_page=True)
                results.append({"check": "terms", "rows": row, "errors": real_errors(errs)})
                if not any("30-day pass" in r for r in row):
                    fails.append("terms row: " + json.dumps(row, ensure_ascii=False))
                ctx.close()

            for name, fn in (("invalid-key", t_invalid), ("empty-key", t_empty), ("mock-active", t_mock),
                             ("expired", t_expired), ("langs", t_langs), ("desktop-dark", t_desktop_dark),
                             ("terms", t_terms)):
                run(name, fn)
            b.close()
    finally:
        srv.shutdown()

    out = {"fails": fails, "results": results}
    with open(os.path.join(EVID, "test-results.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(json.dumps({"fails": fails}, ensure_ascii=False, indent=1))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
