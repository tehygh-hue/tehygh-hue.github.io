#!/usr/bin/env python3
"""모든 페이지의 하단에 '사진 출처'(credits.html) 링크와 운영자·판매자 고지 줄을 넣는다.

아이돌 프로필 사진 307장이 전부 CC BY / CC BY-SA(저작자 표시 조건)라서,
사진을 표시하는 페이지에서 출처 페이지로 갈 수 있어야 라이선스 조건을 지킨 것이 된다.
같은 이유로 유료 상품(검로드 30일 이용권)을 파는 사이트에는 운영자·판매자 고지가
모든 화면에서 보여야 한다(전자상거래법 제10조·제13조 취지).

사용:
  python3 tools/add_credits_link.py --dry-run   # 무엇이 바뀔지 출력만
  python3 tools/add_credits_link.py             # 실제 반영(이미 있으면 건너뜀)

동작:
  1) <p class="footnote legal"> ... </p> 안의 첫 링크 앞에 ' · 사진 출처' 링크를 넣는다.
  2) 그 줄 바로 앞에 <p class="footnote" data-i18n="footer.biz"> 고지 줄을 넣는다.
  두 가지 모두 이미 있으면 아무것도 하지 않는다(여러 번 실행해도 안전).
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINK = '<a href="credits.html" data-i18n="footer.credits">사진 출처</a>'
BIZ_TEXT = '상호 K-STAR 사주 · 운영 이용균 · 문의 tehygh@gmail.com · 유료 상품 판매자 Gumroad, Inc. · 호스팅 GitHub Pages / Cloudflare'
BIZ = '<p class="footnote" data-i18n="footer.biz">' + BIZ_TEXT + '</p>'
PAT = re.compile(r'(<p class="footnote legal">)(.*?)(</p>)', re.S)


def patch(html):
    notes = []
    if 'credits.html' not in html:
        m = PAT.search(html)
        if not m:
            notes.append('skip (no footnote legal block)')
        else:
            body = m.group(2)
            new_body = re.sub(r'(\s*)(<a )', r'\1' + LINK + ' · \\2', body, count=1)
            if new_body == body:                       # 링크가 하나도 없는 페이지
                new_body = ' ' + LINK + ' ·' + body
            html = html[:m.start(2)] + new_body + html[m.end(2):]
            notes.append('credits linked')
    else:
        notes.append('credits already linked')

    if 'footer.biz' not in html:
        m = PAT.search(html)
        if not m:
            notes.append('skip biz (no footnote legal block)')
        else:
            html = html[:m.start(1)] + BIZ + '\n  ' + html[m.start(1):]
            notes.append('biz notice added')
    else:
        notes.append('biz already present')
    return html, ', '.join(notes)


def main():
    dry = '--dry-run' in sys.argv
    changed = 0
    for path in sorted(glob.glob(os.path.join(ROOT, '*.html'))):
        html = open(path, encoding='utf-8').read()
        new, state = patch(html)
        if new != html:
            changed += 1
            print('patched', os.path.basename(path), '-', state)
            if not dry:
                open(path, 'w', encoding='utf-8').write(new)
        else:
            print('unchanged', os.path.basename(path), '-', state)
    print('---', 'dry-run' if dry else 'applied', '| patched:', changed)
    return 0


if __name__ == '__main__':
    sys.exit(main())
