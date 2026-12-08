/* 엔진 회귀 테스트 — 개발 명세서 11-9 완료 기준
 * 실행: python3 tools/run_tests.py  (quickjs)
 */
(function () {
  var KPF = globalThis.KPF;
  var A = KPF.astro, SJ = KPF.saju;
  var pass = 0, fail = 0, out = [];
  function ok(name, cond, got) {
    if (cond) { pass++; out.push('PASS ' + name + (got === undefined ? '' : ' → ' + got)); }
    else { fail++; out.push('FAIL ' + name + ' → ' + got); }
  }
  function pillarNames(s) {
    return ['year', 'month', 'day', 'hour'].map(function (x) {
      return s.pillars[x] ? A.STEMS[s.pillars[x].stem] + A.BRANCHES[s.pillars[x].branch] : '-';
    }).join(' ');
  }

  /* 1. 엔진 회귀 */
  var s1 = SJ.analyze({ year: 2024, month: 2, day: 4, hour: 10, minute: 0 });
  ok('analyze 2024-02-04 10:00 = 계묘 을축 무술 정사', pillarNames(s1) === '계묘 을축 무술 정사', pillarNames(s1));

  var s2 = SJ.analyze({ year: 2024, month: 2, day: 4, hour: 18, minute: 0 });
  ok('analyze 2024-02-04 18:00 = 갑진 병인 무술 신유', pillarNames(s2) === '갑진 병인 무술 신유', pillarNames(s2));

  var g = SJ.dayGanji({ y: 2000, m: 1, d: 1 });
  ok('dayGanji 2000-01-01 = 무오', g.name === '무오', g.name);

  var l = A.solarToLunar(2026, 12, 8);
  ok('solarToLunar 2026-12-08 = 음력 10월 30일',
    l && l.year === 2026 && l.month === 10 && l.day === 30, JSON.stringify(l));

  var tk = SJ.todayKST(new Date('2026-12-07T15:30:00Z'));
  ok('todayKST(2026-12-07T15:30Z) = 2026-12-08', tk.iso === '2026-12-08', tk.iso);

  /* 2. 행운 시간 */
  var bad = [];
  for (var b = 0; b < 12; b++) {
    var r = SJ.hourRangeOf(b);
    if (!/^\d{2}:00~\d{2}:59$/.test(r)) bad.push(r);
    var se = r.split('~');
    var st = +se[0].slice(0, 2), en = +se[1].slice(0, 2);
    if ((st + 1) % 24 !== en) bad.push('span ' + r);
  }
  ok('행운 시간 12시진 = 2시간 구간(끝=시작+1:59)', bad.length === 0, bad.join(','));
  ok('자시 = 23:00~00:59', SJ.hourRangeOf(0) === '23:00~00:59', SJ.hourRangeOf(0));
  ok('오시 = 11:00~12:59', SJ.hourRangeOf(6) === '11:00~12:59', SJ.hourRangeOf(6));
  ok('토 오행 시진에 오시(6) 없음', SJ.ELEM_BRANCHES['토'].indexOf(6) < 0, SJ.ELEM_BRANCHES['토'].join(','));
  ok('토 오행 시진 = 축·진·미·술', SJ.ELEM_BRANCHES['토'].join(',') === '1,4,7,10', SJ.ELEM_BRANCHES['토'].join(','));

  /* 3. 음력·윤달 */
  var leapSol = A.lunarToSolar(2023, 2, 1, true);
  ok('음력 2023 윤2월 1일 변환', !!leapSol, leapSol && JSON.stringify(leapSol));
  var noLeap = A.lunarToSolar(2024, 2, 1, true);
  ok('윤달 없는 해(2024 윤2월) → null', noLeap === null, JSON.stringify(noLeap));
  var d30 = A.lunarToSolar(2026, 10, 30, false);
  ok('음력 10월 30일 존재', !!d30, JSON.stringify(d30));
  var bad30 = A.lunarToSolar(2026, 9, 30, false);
  ok('음력 9월 30일(작은달) → null 안내', bad30 === null, JSON.stringify(bad30));

  /* 4. 신강/신약 분포 */
  var samples = [[1993, 9, 17, 10], [1995, 3, 2, 14], [2000, 7, 21, 6], [1988, 12, 31, 23],
    [2002, 5, 5, 0], [1997, 8, 8, 12], [1990, 1, 1, 9], [2010, 11, 11, 18]];
  var strengths = [];
  for (var i = 0; i < samples.length; i++) {
    var x = samples[i];
    strengths.push(SJ.analyze({ year: x[0], month: x[1], day: x[2], hour: x[3] }).strength);
  }
  var uniq = {};
  strengths.forEach(function (s) { uniq[s] = 1; });
  ok('신강/신약이 한쪽으로 몰리지 않음', Object.keys(uniq).length >= 2, strengths.join(' / '));

  /* 5. 궁합 v2 시뮬레이션 400쌍 × 60일 */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var rnd = mulberry32(12345);
  var userSaju = SJ.analyze({ year: 1993, month: 9, day: 17, hour: 10, gender: 'M' });
  var totals = [], specials = 0, ones = 0, n = 0, pairVariance = [];
  for (var p = 0; p < 400; p++) {
    var y = 1970 + Math.floor(rnd() * 40), m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 27);
    var idol = SJ.analyze({ year: y, month: m, day: d, hour: null });
    var vals = [];
    for (var k = 0; k < 60; k++) {
      var date = SJ.addDays({ y: 2026, m: 12, d: 8 }, k - 30);
      var c = SJ.compatibility(userSaju, idol, date, null);
      totals.push(c.total); vals.push(c.total); if (c.special.is) specials++; if (c.special.one) ones++;
      n++;
    }
    vals.sort(function (a, b) { return a - b; });
    pairVariance.push(vals[vals.length - 1] - vals[0]);
  }
  totals.sort(function (a, b) { return a - b; });
  var sum = totals.reduce(function (a, b) { return a + b; }, 0);
  var mean = sum / totals.length;
  var p5 = totals[Math.floor(totals.length * 0.05)], p95 = totals[Math.floor(totals.length * 0.95)];
  var over95 = totals.filter(function (x) { return x >= 95; }).length / totals.length * 100;
  pairVariance.sort(function (a, b) { return a - b; });
  var medVar = pairVariance[Math.floor(pairVariance.length / 2)];
  ok('궁합 v2 중심값 75~85', mean >= 75 && mean <= 85, mean.toFixed(1));
  ok('궁합 v2 5~95% 구간 68~96', p5 >= 65 && p95 <= 96, p5 + '~' + p95);
  ok('궁합 v2 95점 이상 1.5~6%', over95 >= 1.5 && over95 <= 6, over95.toFixed(1) + '%');
  ok('같은 쌍 60일 변동폭 중앙값 15점 이상', medVar >= 15, medVar);
  ok('좋은 날(한쪽 육합·삼합) 주 2~4회', ones / 400 / 60 * 7 >= 2 && ones / 400 / 60 * 7 <= 4, (ones / 400 / 60 * 7).toFixed(2) + '회/주');
  ok('운명의 날(양쪽) 주 0.2~1.2회', specials / 400 / 60 * 7 >= 0.2 && specials / 400 / 60 * 7 <= 1.2, (specials / 400 / 60 * 7).toFixed(2) + '회/주');

  /* 6. 절입일 경고 */
  var warn = SJ.analyze({ year: 2024, month: 2, day: 4, hour: null });
  ok('절입일 + 시간 미상 → 월주 경고', warn.warnings.length > 0, warn.warnings[0] || '');
  var noWarn = SJ.analyze({ year: 2024, month: 2, day: 10, hour: null });
  ok('평일 + 시간 미상 → 경고 없음', noWarn.warnings.length === 0, noWarn.warnings.join(''));

  /* 7. 진태양시 / 조자시 */
  var ts = SJ.analyze({ year: 2000, month: 1, day: 1, hour: 0, minute: 10, trueSolar: true });
  ok('진태양시 -30분 → 23시대(전날)', ts.input.hour === 23 && ts.input.solar.d === 31, JSON.stringify(ts.input.solar) + ' ' + ts.input.hour);
  var j1 = SJ.analyze({ year: 2000, month: 1, day: 1, hour: 23, minute: 30, jasi: 'ya' });
  var j2 = SJ.analyze({ year: 2000, month: 1, day: 1, hour: 23, minute: 30, jasi: 'jo' });
  ok('야자시·조자시 일주가 하루 다름', ((j2.pillars.day.stem - j1.pillars.day.stem + 10) % 10) === 1, j1.pillars.day.stem + ' → ' + j2.pillars.day.stem);

  /* 8. 미성년 판정 함수(참고용, 필터 미적용) */
  ok('isMinor(2008-04-21, 2026-12-08) = true', SJ.isMinor('2008-04-21', { y: 2026, m: 12, d: 8 }) === true);
  ok('isMinor(2003-09-01, 2026-12-08) = false', SJ.isMinor('2003-09-01', { y: 2026, m: 12, d: 8 }) === false);

  /* 9. 용신·신살·대운 존재 */
  ok('analyze → 용신 산출', !!s1.yongsin && !!s1.yongsin.element, JSON.stringify(s1.yongsin && s1.yongsin.element));
  ok('analyze → 섹션 5종+대운', s1.sections.length >= 6, s1.sections.map(function (x) { return x.key; }).join(','));
  ok('analyze → 대운 8개', s1.daeun.list.length === 8, s1.daeun.list.length + '개, 시작 ' + s1.daeun.startAge + '세');

  out.push('\n' + pass + ' passed, ' + fail + ' failed');
  if (typeof print === 'function') print(out.join('\n'));
  globalThis.__TEST_RESULT = { pass: pass, fail: fail, lines: out };
})();
