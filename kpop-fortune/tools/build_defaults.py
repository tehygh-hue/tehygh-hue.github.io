#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""data/*.json 을 assets/js/data/*-default.js 폴백으로 다시 생성합니다."""
import io, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HEAD = ('/*! 자동 생성 기본 데이터 (data/*.json 을 불러오지 못할 때 사용). '
        '원본 JSON을 고치고 tools/build_defaults.py 를 다시 실행하세요. */\n')


def write(src, dst, var):
    with io.open(os.path.join(ROOT, src), encoding='utf-8') as f:
        data = json.load(f)
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    with io.open(os.path.join(ROOT, dst), 'w', encoding='utf-8') as f:
        f.write(HEAD + 'window.%s = ' % var + body + ';\n')
    print('wrote', dst, len(body), 'bytes')


if __name__ == '__main__':
    write('data/idols.json', 'assets/js/data/idols-default.js', 'KPF_DEFAULT_IDOLS')
    write('data/tarot.json', 'assets/js/data/tarot-default.js', 'KPF_DEFAULT_TAROT')
