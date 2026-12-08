#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""quickjs 로 사주 엔진 회귀 테스트를 실행합니다: python3 tools/run_tests.py"""
import io, os, sys, json
import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ctx = quickjs.Context()
ctx.add_callable('print', lambda *a: print(*a))

def load(rel):
    with io.open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()

try:
    ctx.eval(load('assets/js/core/astro.js'))
    ctx.eval(load('assets/js/core/saju.js'))
    ctx.eval(load('tools/test_engine.js'))
except Exception as e:
    print('ERROR', e)
    sys.exit(2)

res = json.loads(ctx.eval('JSON.stringify(globalThis.__TEST_RESULT)'))
sys.exit(1 if res['fail'] else 0)
