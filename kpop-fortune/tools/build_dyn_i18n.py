#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""동적 문장 사전 빌드 — tools/texts/{lang}.json 을 i18n/{lang}.json 의 keys 에 합칩니다.

사용: python3 tools/build_dyn_i18n.py [--check]
  --check  파일을 쓰지 않고 키 누락만 검사
"""
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXTS = os.path.join(ROOT, 'tools', 'texts')
I18N = os.path.join(ROOT, 'i18n')
LANGS = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'id', 'th', 'vi', 'pt-BR', 'ar']


def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def main(argv):
    check = '--check' in argv
    data = {}
    for lang in LANGS:
        p = os.path.join(TEXTS, lang + '.json')
        data[lang] = load(p)
    base = set(data['en'].keys())
    problems = []
    for lang in LANGS:
        miss = base - set(data[lang].keys())
        extra = set(data[lang].keys()) - base
        if miss:
            problems.append((lang, 'missing', sorted(miss)[:8]))
        if extra:
            problems.append((lang, 'extra', sorted(extra)[:8]))
    for p in problems:
        print('PROBLEM', p[0], p[1], len(p[2]), p[2])
    # 값 안의 {var} 집합이 언어마다 같은지
    import re
    VAR = re.compile(r'\{(\w+)\}')
    for k in sorted(base):
        vs = VAR.findall(data['en'][k])
        for lang in LANGS:
            v2 = VAR.findall(data[lang].get(k, ''))
            if set(vs) - set(v2):
                problems.append((lang, 'var-missing', k, sorted(set(vs) - set(v2))))
    if problems:
        for p in problems[:40]:
            print('  ', p)
    print('keys', len(base), 'problems', len(problems))
    if check:
        return 1 if problems else 0
    for lang in LANGS:
        path = os.path.join(I18N, lang + '.json')
        doc = load(path)
        keys = doc.setdefault('keys', {})
        keys.update(data[lang])
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print('written')
    return 1 if problems else 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
