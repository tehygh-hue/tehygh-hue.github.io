#!/usr/bin/env python3
"""약관·개인정보처리방침 본문(article)을 docs/patches/ 의 개정안으로 교체한다.

  python3 tools/apply_legal_pages.py --dry-run
  python3 tools/apply_legal_pages.py

교체 후 반드시 문구 키를 함께 반영해야 화면에 새 문장이 보인다(HTML 기본값보다 i18n keys 가 우선):
  python3 tools/merge_i18n_keys.py docs/patches/legal-keys-2026-12-10.json --langs=ko,en
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAIRS = [
    ('terms.html', 'docs/patches/terms.article.2026-12-10.html'),
    ('privacy.html', 'docs/patches/privacy.article.2026-12-10.html'),
]
PAT = re.compile(r'\n?  <article class="doc">.*?</article>\n', re.S)


def main():
    dry = '--dry-run' in sys.argv
    for page, patch in PAIRS:
        ppath = os.path.join(ROOT, page)
        html = open(ppath, encoding='utf-8').read()
        block = open(os.path.join(ROOT, patch), encoding='utf-8').read()
        if not PAT.search(html):
            print('skip (article 블록을 찾지 못함):', page)
            continue
        out = PAT.sub('\n' + block.rstrip('\n') + '\n', html, count=1)
        print(('dry-run ' if dry else '') + '%s ← %s (본문 %d자)' % (page, patch, len(block)))
        if not dry:
            open(ppath, 'w', encoding='utf-8').write(out)
    print('--- 다음 단계: python3 tools/merge_i18n_keys.py docs/patches/legal-keys-2026-12-10.json --langs=ko,en')
    return 0


if __name__ == '__main__':
    sys.exit(main())
