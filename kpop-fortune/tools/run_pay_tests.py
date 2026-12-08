#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""결제·권한 테스트: python3 tools/run_pay_tests.py (quickjs + localStorage shim)"""
import io, os, sys, json, quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ctx = quickjs.Context()
ctx.add_callable('print', lambda *a: print(*a))
ctx.eval('''
globalThis.localStorage = { _d:{}, getItem:function(k){ return this._d[k]===undefined?null:this._d[k]; },
  setItem:function(k,v){ this._d[k]=String(v); }, removeItem:function(k){ delete this._d[k]; } };
globalThis.window = globalThis;
''')

def load(rel):
    with io.open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()

try:
    for f in ['assets/js/core/astro.js', 'assets/js/core/saju.js', 'assets/js/core/store.js']:
        ctx.eval(load(f))
    ctx.eval(load('tools/test_payments.js'))
    # Promise 콜백 실행
    ctx.eval('0')
    import time
    for _ in range(50):
        if ctx.eval('typeof globalThis.__PAY_RESULT !== "undefined"'):
            break
        ctx.eval('(function(){})()')
        time.sleep(0.05)
except Exception as e:
    print('ERROR', e)
    sys.exit(2)

res = json.loads(ctx.eval('JSON.stringify(globalThis.__PAY_RESULT || {pass:0,fail:1,lines:["no result"]})'))
sys.exit(1 if res['fail'] else 0)
