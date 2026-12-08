#!/usr/bin/env python3
"""30일 중복·길이 검증 러너.

tools/test-30days.html(브라우저에서 메시지 엔진을 직접 돌리는 페이지)을 실제 Chromium으로 열어
결과(window.__test30)를 읽어 리포트합니다. 사용자 5명 × 30일 × 카테고리 8개.

사용:
  python3 -m http.server 8811 --bind 127.0.0.1 &     # kpop-fortune 루트에서
  python3 tools/test-30days.py --base http://127.0.0.1:8811
종료 코드: 실패(중복/길이 초과/오류) 시 1
"""
import argparse
import json
import sys

from playwright.sync_api import sync_playwright


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8811")
    args = ap.parse_args()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 900, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append("console:" + m.text) if m.type == "error" else None)
        page.goto(args.base + "/tools/test-30days.html", wait_until="networkidle", timeout=40000)
        page.wait_for_function("() => !!window.__test30", timeout=40000)
        result = page.evaluate("window.__test30")
        text = page.inner_text("#summary")
        browser.close()

    print(text)
    if errors:
        print("JS errors:", errors[:5])
    print(json.dumps({k: result[k] for k in ("pass", "duplicates", "overflow", "maxLen")}, ensure_ascii=False))
    failed = (not result.get("pass")) or errors
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
