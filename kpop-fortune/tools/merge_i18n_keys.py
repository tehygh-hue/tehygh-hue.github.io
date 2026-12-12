#!/usr/bin/env python3
"""i18n 키 묶음을 여러 언어 파일에 한 번에 반영한다.

i18n/{lang}.json 은 {"meta":…, "keys":{…}, "aliases":{…}} 구조이고, 화면 문구는
HTML 의 기본 텍스트보다 **이 keys 값이 우선**한다. 그래서 약관·방침 문구를 바꿀 때
HTML 만 고치면 다른 언어(그리고 ko)에서 옛 문구가 그대로 보인다. 이 스크립트로 keys 를 갱신한다.

사용:
  python3 tools/merge_i18n_keys.py docs/patches/legal-keys-2026-12-10.json --langs ko,en --dry-run
  python3 tools/merge_i18n_keys.py docs/patches/legal-keys-2026-12-10.json --langs ko,en

패치 파일 형식(둘 다 지원):
  {"ko": {"terms.a2c": "…", …}, "en": {…}}          # 언어별 묶음
  {"terms.a2c": {"ko": "…", "en": "…"}, …}           # 키별 묶음
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def normalize(patch):
    """→ {lang: {key: value}}"""
    out = {}
    if not isinstance(patch, dict) or not patch:
        return out
    first = next(iter(patch.values()))
    if isinstance(first, dict) and not isinstance(first, str):
        # 키별 묶음인지 언어별 묶음인지 판별: 값이 {lang: text}
        if all(isinstance(v, dict) for v in patch.values()):
            if all('/' not in k and '.' in k for k in first.keys()) and len(first) <= 5 and \
                    all(isinstance(v, str) for v in first.values()):
                for key, langs in patch.items():
                    for lang, text in langs.items():
                        out.setdefault(lang, {})[key] = text
                return out
            for lang, keys in patch.items():
                out.setdefault(lang, {}).update(keys)
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    langs = ['ko', 'en']
    for a in sys.argv[1:]:
        if a.startswith('--langs='):
            langs = [x.strip() for x in a.split('=', 1)[1].split(',') if x.strip()]
    if not args:
        print(__doc__)
        return 2
    patch = json.load(open(os.path.join(ROOT, args[0]), encoding='utf-8'))
    data = normalize(patch)
    if not data:
        print('패치 파일에서 언어별 묶음을 찾지 못했습니다.', file=sys.stderr)
        return 2

    total = 0
    for lang in langs:
        if lang not in data:
            print('skip (패치에 없음):', lang)
            continue
        path = os.path.join(ROOT, 'i18n', lang + '.json')
        doc = json.load(open(path, encoding='utf-8'))
        keys = doc.setdefault('keys', {})
        added = changed = 0
        for k, v in data[lang].items():
            if k in keys and keys[k] != v:
                changed += 1
            elif k not in keys:
                added += 1
            keys[k] = v
        total += added + changed
        print(('dry-run ' if dry else '') + '%s: +%d new, ~%d changed (총 keys %d)' % (lang, added, changed, len(keys)))
        if not dry:
            json.dump(doc, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('---', 'dry-run' if dry else 'applied', '| 반영', total, '건')
    return 0


if __name__ == '__main__':
    sys.exit(main())
