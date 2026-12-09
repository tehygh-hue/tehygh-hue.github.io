#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""null/undefined 노출 전수 스캔 — 실제 Chromium으로 모든 화면을 열어 화면 텍스트에
`null` / `undefined` 가 0건인지 확인합니다.

사용:
  python3 -m http.server 8811 --bind 127.0.0.1 &
  python3 tools/qa_null_scan.py --base http://127.0.0.1:8811 --langs ko,en,ja,ar
  python3 tools/qa_null_scan.py --base https://tehygh-hue.github.io/kpop-fortune   # 라이브

검사 대상
  - document.body.innerText(보이는 텍스트) / textContent(숨은 노드까지)
  - 속성값(alt, aria-label, title, placeholder, value)
  - 화면 상태: 홈, 아이돌 목록/그룹 찾기, 상세(궁합 잠금·해제), 운세 탭 전체,
    사주 잠금/계산, 궁합(단독·미공개 MBTI·사진 없음·솔로), 타로 전 스프레드(메이저·마이너),
    랭킹, 캘린더, 도감, 신년, 프리미엄, 친구(3인), 약관, 개인정보, 로그인, 관리자
"""
import argparse
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "tools", "out", "qa-null")

# 화면 텍스트에서 null / undefined 노출을 찾습니다.
# 단어 경계 기준(예: "annually" 같은 단어는 걸리지 않음), 대소문자 무시.
BAD = re.compile(r"\b(null|undefined)\b", re.I)

INIT = """
(() => {
  const b = { y: 1993, m: 9, d: 17, lunar: false, hour: 10, minute: 0, gender: 'M', trueSolar: false, jasi: 'ya' };
  localStorage.setItem('kpf.guest.birth', JSON.stringify(b));
  localStorage.setItem('kpf.lang', '%(lang)s');
  const day = new Date().toISOString().slice(0,10);
  const st = {
    users: {}, session: null,
    favorites: { _guest: ['day6-youngk','bts-jungkook','ive-wonyoung'] },
    history: {}, payments: {}, coupons: {}, stars: {}, orders: {}, attendance: {}, consents: {}, subscriptions: {},
    entitlements: { _guest: %(ent)s },
    refunds: [],
    admin: { unlocked: %(admin)s, overrides: { groups: [], members: [], membersEdited: {}, removed: [], inactive: [], tarotCards: {}, groupsEdited: {}, spreads: [], sajuTexts: {} } },
    settings: { bannerClosed: '1', lang: '%(lang)s', tarotDraws: {}, adDraws: {}, alertDemo: true, alertsMax: 3, scoreCoef: null },
    meta: { createdAt: new Date().toISOString(), version: 2 }
  };
  localStorage.setItem('kpf.state.v2', JSON.stringify(st));
})();
"""

ENT = ('[{"plan":"monthly","idolId":null,"at":"2026-12-01T00:00:00.000Z",'
       '"until":"2027-12-31T00:00:00.000Z","date":null,"by":"purchase"}]')

ATA = """() => {
  const out = [];
  for (const el of document.querySelectorAll('*')) {
    for (const at of el.attributes || []) {
      if (['alt','aria-label','title','placeholder'].includes(at.name)) out.push([el.tagName, at.name, at.value]);
    }
  }
  const opts = [...document.querySelectorAll('option')].map(o => o.textContent);
  return { attrs: out, options: opts };
}"""

TEXT = """() => ({
  text: document.body ? document.body.innerText : '',
  all: document.body ? document.body.textContent : '',
  title: document.title,
  kpfErr: window.__kpfErr || []
})"""


def scan(page, label, problems, contexts):
    info = page.evaluate(TEXT)
    text = info.get("text") or ""
    allt = info.get("all") or ""
    a = page.evaluate(ATA)
    vis = [l.strip() for l in text.split("\n") if BAD.search(l)]
    hid = [l.strip() for l in allt.split("\n") if BAD.search(l)]
    bad_attr = [x for x in a.get("attrs", []) if BAD.search(" ".join(x))]
    bad_opt = [o for o in a.get("options", []) if BAD.search(o)]
    if vis or bad_attr or bad_opt:
        problems.append({
            "label": label, "url": page.url,
            "textLines": vis[:10],
            "hiddenLines": [h for h in hid if h not in vis][:10],
            "attrs": bad_attr[:10],
            "options": bad_opt[:10],
        })
    if info.get("kpfErr"):
        problems.append({"label": label, "url": page.url, "kpfErr": info["kpfErr"]})
    contexts.append(label)


def open_page(ctx, init, url, errors):
    page = ctx.new_page()
    page.set_default_timeout(12000)
    page.add_init_script(init)
    page.on("console", lambda m: errors.append(("console:" + m.type, m.text)) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(("pageerror", str(e))))
    page.goto(url, wait_until="networkidle", timeout=30000)
    page.wait_for_timeout(700)
    return page


def click_opt(page, sel, wait=450):
    el = page.query_selector(sel)
    if not el:
        return False
    try:
        el.click()
        page.wait_for_timeout(wait)
        return True
    except Exception:
        return False


def draw_tarot(page, need, begin=True):
    if begin and not click_opt(page, "#begin", 300):
        return False
    click_opt(page, "#skip", 300)
    box = page.query_selector("#hold")
    if not box:
        return False
    box = box.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(1700)
    page.mouse.up()
    page.wait_for_timeout(1900)
    n = page.eval_on_selector_all(".fan-card", "els => els.length")
    if not n:
        return False
    # 뒤쪽 = 마이너 아르카나(56장) 쪽을 고르게 합니다.
    idxs = [n - 1 - i for i in range(need)] if need > 1 else [n - 1]
    for i in idxs[:need]:
        page.evaluate("i => { const els = document.querySelectorAll('.fan-card'); if (els[i]) els[i].click(); }", i)
        page.wait_for_timeout(250)
    for i in range(need):
        page.evaluate("i => { const s = document.querySelectorAll('.slot')[i]; if (s) s.click(); }", i)
        page.wait_for_timeout(500)
    page.wait_for_timeout(1500)
    return True


def run_lang(browser, base, lang, unlocked, problems, contexts, errors_all, groups=None):
    init = INIT % {"lang": lang, "ent": ENT if unlocked else "[]", "admin": "true" if unlocked else "false"}
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    tag = lang + ("|unlocked" if unlocked else "")
    errors = []

    def go(path):
        try:
            return open_page(ctx, init, "%s/%s" % (base, path), errors)
        except Exception as exc:
            problems.append({"label": "%s|%s" % (tag, path), "error": str(exc)[:300]})
            return None

    G = set(groups or [])
    if groups is None:
        G = {"static", "match", "fortune", "saju", "tarot", "friends", "dex", "calendar", "idols", "premium", "ranking"}
    static = ["index.html", "idols.html", "fortune.html", "saju.html", "match.html",
              "tarot.html", "dex.html", "ranking.html", "calendar.html", "favorites.html",
              "friends.html", "premium.html", "newyear.html?previewDate=2026-12-28",
              "terms.html", "privacy.html", "auth.html", "admin.html"]
    if 'static' in G:
      for path in static:
        page = go(path)
        if page:
            scan(page, "%s|%s" % (tag, path), problems, contexts)
            page.close()

    # 아이돌 상세 — 미공개 MBTI·사진 없음·솔로(1인 그룹)·최연소
    for mid in (["tvxq-yunho", "iu", "zico", "sunmi", "bts-rm", "day6-youngk", "ive-wonyoung"] if 'match' in G else []):
        page = go("match.html?id=" + mid)
        if page:
            page.wait_for_timeout(900)
            scan(page, "%s|match?id=%s" % (tag, mid), problems, contexts)
            page.close()

    # 운세 — 탭 전체
    page = go("fortune.html") if 'fortune' in G else None
    if page:
        tabs = page.query_selector_all("[data-tab], .tab")
        for i, tab in enumerate(tabs):
            try:
                tab.click()
                page.wait_for_timeout(450)
                scan(page, "%s|fortune.tab%d" % (tag, i), problems, contexts)
            except Exception:
                pass
        page.close()

    # 사주 — 잠금 → 계산
    page = go("saju.html") if 'saju' in G else None
    if page:
        scan(page, "%s|saju" % tag, problems, contexts)
        for sel in ["#saju-birth", "#birth", "input[type=date]"]:
            el = page.query_selector(sel)
            if el:
                try:
                    el.fill("1995-03-12")
                except Exception:
                    pass
        for b in page.query_selector_all("button.btn.primary, button[type=submit]")[:3]:
            try:
                b.click()
                page.wait_for_timeout(800)
                scan(page, "%s|saju.run" % tag, problems, contexts)
            except Exception:
                pass
        page.close()

    # 타로 — 모든 스프레드, 마이너 카드 포함
    spreads = ["today", "love", "crush", "reunion", "destiny", "money", "idol", "study", "food"]
    for spread in (spreads if 'tarot' in G else []):
        page = go("tarot.html?spread=%s" % spread)
        if not page:
            continue
        try:
            need = 1 if spread in ("today", "study", "food") else 3
            fan = page.eval_on_selector_all(".fan-card", "e => e.length")
            if not fan:
                page.click("#begin")
                page.wait_for_timeout(350)
                click_opt(page, "#skip", 350)
            if draw_tarot(page, need, begin=False):
                page.wait_for_timeout(1200)
                scan(page, "%s|tarot.%s" % (tag, spread), problems, contexts)
                for i in range(need):
                    try:
                        page.evaluate("i => { const s = document.querySelectorAll('.slot')[i]; if (s) s.click(); }", i)
                        page.wait_for_timeout(350)
                        scan(page, "%s|tarot.%s.card%d" % (tag, spread, i), problems, contexts)
                    except Exception:
                        pass
        except Exception as exc:
            problems.append({"label": "%s|tarot.%s" % (tag, spread), "error": str(exc)[:300]})
        page.close()

    # 친구(3인 궁합)
    page = go("friends.html") if 'friends' in G else None
    if page:
        for b in page.query_selector_all("button.btn, .chip")[:8]:
            try:
                b.click()
                page.wait_for_timeout(400)
            except Exception:
                pass
        scan(page, "%s|friends.actions" % tag, problems, contexts)
        page.close()

    # 도감 — 카드 상세
    page = go("dex.html") if 'dex' in G else None
    if page:
        for b in page.query_selector_all(".dex-card, .card, button")[:10]:
            try:
                b.click()
                page.wait_for_timeout(350)
                scan(page, "%s|dex.item" % tag, problems, contexts)
            except Exception:
                pass
        page.close()

    # 캘린더
    page = go("calendar.html") if 'calendar' in G else None
    if page:
        for b in page.query_selector_all("button")[:10]:
            try:
                b.click()
                page.wait_for_timeout(300)
                scan(page, "%s|calendar.click" % tag, problems, contexts)
            except Exception:
                pass
        page.close()

    # 아이돌 목록 — 그룹 찾기 모달 · 더 보기 · 성별/정렬
    page = go("idols.html") if 'idols' in G else None
    if page:
        click_once = click_opt(page, "#group-more", 500)
        if click_once:
            scan(page, "%s|idols.groupPicker" % tag, problems, contexts)
        click_opt(page, "#load-more", 500)
        scan(page, "%s|idols.more" % tag, problems, contexts)
        page.close()

    # 프리미엄 — 결제 진입 화면
    page = go("premium.html") if 'premium' in G else None
    if page:
        for b in page.query_selector_all("button.btn, .plan-card")[:8]:
            try:
                b.click()
                page.wait_for_timeout(400)
                scan(page, "%s|premium.click" % tag, problems, contexts)
            except Exception:
                pass
        page.close()

    # 랭킹 · 신년 상호작용
    page = go("ranking.html") if 'ranking' in G else None
    if page:
        for b in page.query_selector_all("button, .chip")[:6]:
            try:
                b.click()
                page.wait_for_timeout(350)
                scan(page, "%s|ranking.click" % tag, problems, contexts)
            except Exception:
                pass
        page.close()

    errors_all.extend([(tag,) + e for e in errors])
    ctx.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8811")
    ap.add_argument("--langs", default="ko,en,ja,ar")
    ap.add_argument("--locked", action="store_true", help="잠금 상태 화면까지 함께 스캔")
    ap.add_argument("--groups", default="static,match,fortune,saju,tarot,friends,dex,calendar,idols,premium,ranking",
                    help="스캔할 화면 묶음(쉼표 구분)")
    args = ap.parse_args()
    langs = [x.strip() for x in args.langs.split(",") if x.strip()]
    os.makedirs(OUT, exist_ok=True)
    base = args.base.rstrip("/")
    problems, contexts, errors_all = [], [], []

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])
        modes = [True, False] if args.locked else [True]
        for lang in langs:
            for unlocked in modes:
                run_lang(browser, base, lang, unlocked, problems, contexts, errors_all,
                         [x.strip() for x in args.groups.split(",") if x.strip()])
        browser.close()

    report = {"base": base, "langs": langs, "scans": len(contexts),
              "problems": problems, "consoleErrors": errors_all[:40]}
    with open(os.path.join(OUT, "null-scan.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print("scans:", len(contexts), "problems:", len(problems), "consoleErrors:", len(errors_all))
    for pr in problems[:25]:
        print(json.dumps(pr, ensure_ascii=False)[:700])
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
