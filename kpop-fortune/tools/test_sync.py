#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""서버 동기화 병합 규칙 테스트 (core/sync.js)

  python3 tools/test_sync.py

로그인 시 로컬(localStorage)과 서버 상태를 합치는 mergeState 가
별·출석·도감·권한·기록을 잃지 않고, 계정·세션 같은 기기 전용 값은 건드리지 않는지 확인합니다.
"""
import io
import json
import os
import sys

import quickjs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

STUB = """
var __ls = {};
var KPF = {};          /* sync.js 는 window.KPF 를 쓰지만 같은 객체라 KPF.sync 로도 보입니다 */
var window = {
  localStorage: {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(__ls, k) ? __ls[k] : null; },
    setItem: function (k, v) { __ls[k] = String(v); },
    removeItem: function (k) { delete __ls[k]; }
  },
  KPF: KPF,
  document: null
};
var document = {
  readyState: 'complete',
  addEventListener: function () {},
  dispatchEvent: function () {}
};
var CustomEvent = function (name, opts) { this.type = name; this.detail = opts && opts.detail; };
"""

FIX = r"""
function merge(a, b) { return KPF.sync.merge(a, b); }
var out = {};

/* 1) 별 잔액은 큰 쪽을 남깁니다(한쪽에서 모은 별을 잃지 않음). */
out.stars = merge({ stars: { 'u@x': 10 } }, { stars: { 'u@x': 25 } }).stars['u@x'];

/* 2) 출석: 날짜 합집합 · 스트릭·누적은 큰 값 */
var at = merge({
  attendance: { 'u@x': { days: ['2026-12-01', '2026-12-02'], streak: 2, last: '2026-12-02', total: 2 } }
}, {
  attendance: { 'u@x': { days: ['2026-12-02', '2026-12-03'], streak: 3, last: '2026-12-03', total: 3 } }
}).attendance['u@x'];
out.attDays = at.days.join(',');
out.atStreak = at.streak;
out.atLast = at.last;
out.atTotal = at.total;

/* 3) 타로 도감: 정/역 횟수는 큰 값, 첫 수집일은 이른 날짜 */
var dex = merge({
  settings: { dex: { '3': { up: 1, rev: 0, first: '2026-12-01', last: '2026-12-01' } } }
}, {
  settings: { dex: { '3': { up: 0, rev: 2, first: '2026-12-05', last: '2026-12-05' }, '9': { up: 1, rev: 0, first: '2026-12-04' } } }
}).settings.dex;
out.dex3 = [dex['3'].up, dex['3'].rev, dex['3'].first, dex['3'].last].join('|');
out.dex9 = !!dex['9'];

/* 4) 보유 권한: 서로 다른 건 모두 남기고 같은 건은 한 번만 */
var ent = merge({
  entitlements: { 'u@x': [{ plan: 'saju', at: '2026-12-01T00:00:00Z', until: '2026-12-31T00:00:00Z' }] }
}, {
  entitlements: {
    'u@x': [
      { plan: 'saju', at: '2026-12-01T00:00:00Z', until: '2026-12-31T00:00:00Z' },
      { plan: 'monthly', at: '2026-12-05T00:00:00Z', until: '2027-01-04T00:00:00Z' }
    ]
  }
}).entitlements['u@x'];
out.entCount = ent.length;
out.entPlans = ent.map(function (e) { return e.plan; }).sort().join(',');

/* 5) 즐겨찾기·점수 기록은 합집합 */
var fav = merge({ favorites: { 'u@x': ['a'] } }, { favorites: { 'u@x': ['a', 'b'] } }).favorites['u@x'];
out.favs = fav.sort().join(',');
var hist = merge({ history: { 'u@x': { a: { '2026-12-01': 70 } } } },
  { history: { 'u@x': { a: { '2026-12-02': 80 } } } }).history['u@x'].a;
out.histDays = Object.keys(hist).sort().join(',');

/* 6) 언어 같은 기기 설정은 로컬 우선 */
out.lang = merge({ settings: { lang: 'en' } }, { settings: { lang: 'ko' } }).settings.lang;

/* 7) 계정(users)·세션은 로컬 기기 값 그대로 — 서버 스냅샷에 없어도 사라지지 않음 */
var mm = merge({ stars: { 'u@x': 1 } }, { session: 'u@x', users: { 'u@x': { name: '테스트' } } });
out.session = mm.session;
out.userName = mm.users['u@x'].name;

/* 8) 게스트 키는 계정으로 옮긴 뒤에는 남지 않아야 함(입력에 없으면 출력에도 없음) */
out.noGuest = merge({ stars: { 'u@x': 3 } }, { stars: { 'u@x': 4 } }).stars['_guest'] === undefined;

/* 9) 서버 업로드분에는 로그인한 계정 버킷만 들어가야 함(다른 계정·게스트 기록 미전송) */
var up = KPF.sync.clean({
  session: 'u@x',
  users: { 'u@x': { name: 'x' }, 'other@x': { name: 'y' } },
  stars: { 'u@x': 5, 'other@x': 9, '_guest': 2 },
  favorites: { 'u@x': ['a'], 'other@x': ['b'] },
  settings: { lang: 'ko' }
}, 'u@x');
out.upStars = Object.keys(up.stars).join(',');
out.upFavs = Object.keys(up.favorites).join(',');
out.upNoUsers = up.users === undefined && up.session === undefined;
out.upHasSettings = !!up.settings;

JSON.stringify(out);
"""


def main():
    ctx = quickjs.Context()
    src = io.open(os.path.join(ROOT, 'assets/js/core/sync.js'), encoding='utf-8').read()
    ctx.eval(STUB)
    ctx.eval(src)
    got = json.loads(ctx.eval(FIX))

    cases = [
        ('별은 큰 값 유지', got['stars'], 25),
        ('출석 날짜 합집합', got['attDays'], '2026-12-01,2026-12-02,2026-12-03'),
        ('출석 스트릭 최대', got['atStreak'], 3),
        ('출석 마지막 날 최신', got['atLast'], '2026-12-03'),
        ('출석 누적 최대', got['atTotal'], 3),
        ('도감 정/역/첫날/마지막', got['dex3'], '1|2|2026-12-01|2026-12-05'),
        ('도감 새 카드 유지', got['dex9'], True),
        ('권한 중복 제거', got['entCount'], 2),
        ('권한 종류 유지', got['entPlans'], 'monthly,saju'),
        ('즐겨찾기 합집합', got['favs'], 'a,b'),
        ('점수 기록 합집합', got['histDays'], '2026-12-01,2026-12-02'),
        ('언어는 이 기기 우선', got['lang'], 'ko'),
        ('세션 유지', got['session'], 'u@x'),
        ('계정 정보 유지', got['userName'], '테스트'),
        ('게스트 키 미생성', got['noGuest'], True),
        ('업로드: 계정 버킷만', got['upStars'], 'u@x'),
        ('업로드: 즐겨찾기 버킷만', got['upFavs'], 'u@x'),
        ('업로드: 계정·세션 미포함', got['upNoUsers'], True),
        ('업로드: 설정 포함', got['upHasSettings'], True),
    ]
    failed = 0
    for name, actual, expected in cases:
        ok = actual == expected
        if not ok:
            failed += 1
        print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ' → %r (기대 %r)' % (actual, expected)))
    print('\n%d passed, %d failed' % (len(cases) - failed, failed))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
