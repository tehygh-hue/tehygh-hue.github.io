/*!
 * KPF Saju — 한국식 사주·명리 계산 + 궁합 점수 엔진
 * 의존: assets/js/core/astro.js
 */
(function (global) {
  'use strict';
  var A = global.KPF.astro;
  var mod = A.mod;

  var ELEMENTS = ['목', '화', '토', '금', '수'];
  var ELEMENTS_HANJA = ['木', '火', '土', '金', '水'];
  var ELEM_COLOR = { 목: '#34D399', 화: '#F87171', 토: '#FBBF24', 금: '#E5E7EB', 수: '#60A5FA' };
  var ELEM_HEX = ['#34D399', '#F87171', '#FBBF24', '#E5E7EB', '#60A5FA'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  var TEN_GODS = {
    '비견': { short: '나와 같은 기운', desc: '자존심과 독립심이 올라오는 날입니다. 내 페이스대로 밀고 나가면 일이 풀립니다.' },
    '겁재': { short: '경쟁의 기운', desc: '욕심이 앞서면 손실이 생깁니다. 남과 비교하지 말고 내 몫만 정확히 챙기세요.' },
    '식신': { short: '먹고 즐기는 기운', desc: '여유와 표현력이 좋아집니다. 맛있는 것, 좋은 사람과의 시간이 운을 키웁니다.' },
    '상관': { short: '표현이 튀는 기운', desc: '말이 앞서 나갈 수 있습니다. 하고 싶은 말은 하되 한 번 더 다듬어서 하세요.' },
    '편재': { short: '뜻밖의 재물 기운', desc: '기회가 밖에서 들어옵니다. 작은 제안도 흘려보내지 말고 계산해 보세요.' },
    '정재': { short: '꾸준한 재물 기운', desc: '성실함이 돈이 되는 날입니다. 벌여 둔 일의 마무리에 집중하세요.' },
    '편관': { short: '압박의 기운', desc: '부담이 크게 느껴지지만 성장의 신호입니다. 해야 할 일을 미루지 마세요.' },
    '정관': { short: '책임의 기운', desc: '규칙과 약속이 힘이 됩니다. 문서·일정을 정확히 챙기면 인정받습니다.' },
    '편인': { short: '영감의 기운', desc: '생각이 많아지고 집중이 흩어집니다. 새 아이디어는 메모만 하고 실행은 내일로 미루세요.' },
    '정인': { short: '돌봄의 기운', desc: '배움과 도움을 받기 좋은 날입니다. 모르는 것을 물어보면 답이 옵니다.' }
  };

  var GANJI_60_DESC = null;

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seeded(seed) {
    var s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function elemName(i) { return ELEMENTS[mod(i, 5)]; }

  /* a,b 오행 인덱스의 관계 */
  function elemRelation(a, b) {
    if (a === b) return '비화';
    if (mod(a + 1, 5) === b) return '상생';   // 내가 생함
    if (mod(b + 1, 5) === a) return '피생';   // 나를 생함
    if (mod(a + 2, 5) === b) return '상극';   // 내가 극함
    return '피극';                            // 나를 극함
  }

  var BRANCH_YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var BRANCH_SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var BRANCH_HYEONG = [[2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1], [0, 3]];
  var BRANCH_PA = [[0, 9], [1, 8], [2, 7], [3, 6], [4, 11], [5, 10]];
  var BRANCH_HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];

  function inPairs(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.length === 2 && ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return true;
    }
    return false;
  }
  function inTriples(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.indexOf(a) >= 0 && p.indexOf(b) >= 0) return true;
    }
    return false;
  }

  /* 지지 관계: {type, label, score(0..25)} */
  function branchRelation(a, b) {
    if (inPairs(BRANCH_YUKHAP, a, b)) return { type: '육합', label: '육합(六合)', score: 25 };
    if (inTriples(BRANCH_SAMHAP, a, b)) return { type: '삼합', label: '삼합(三合)', score: 23 };
    if (mod(a - b, 12) === 6) return { type: '충', label: '충(沖)', score: 6 };
    if (inPairs(BRANCH_HYEONG, a, b)) return { type: '형', label: '형(刑)', score: 11 };
    if (inPairs(BRANCH_PA, a, b)) return { type: '파', label: '파(破)', score: 12 };
    if (inPairs(BRANCH_HAE, a, b)) return { type: '해', label: '해(害)', score: 13 };
    if (a === b) return { type: '동일', label: '같은 지지', score: 17 };
    var d = Math.min(mod(a - b, 12), mod(b - a, 12));
    if (d === 4 || d === 8) return { type: '이격', label: '이격(離隔)', score: 15 };
    return { type: '무난', label: '무난한 지지', score: 16 };
  }

  /* ---------- 사주 분석 ---------- */
  function analyze(input) {
    var y = input.year, m = input.month, d = input.day;
    var lunarIn = !!input.lunar;
    var solar = { y: y, m: m, d: d };
    var lunar = null;

    if (lunarIn) {
      var conv = A.lunarToSolar(y, m, d, !!input.leap);
      if (!conv) conv = A.lunarToSolar(y, m, d, false);
      if (conv) { solar = { y: conv.y, m: conv.m, d: conv.d }; }
      lunar = { year: y, month: m, day: d, leap: !!input.leap, converted: !!conv };
    }
    var lunarOut = A.solarToLunar(solar.y, solar.m, solar.d) || null;

    var hasTime = input.hour !== undefined && input.hour !== null && input.hour !== '';
    var hour = hasTime ? parseInt(input.hour, 10) : 12;
    var minute = hasTime && input.minute ? parseInt(input.minute, 10) : 0;
    if (!hasTime) { hour = 12; minute = 0; }

    var jdeLocal = A.jdJ2000(solar.y, solar.m, solar.d, hour + minute / 60); // 지방시(≈KST) JD
    var lon = A.sunLon(jdeLocal - 9 / 24); // UT로 바꿔 황경 계산

    /* 연주: 입춘 기준 */
    var ipchun = A.termJD(solar.y, 315); // KST JD
    var sajuYear = (jdeLocal >= ipchun) ? solar.y : solar.y - 1;
    var yearIdx = mod(sajuYear - 4, 60);

    /* 월주: 태양 황경 315°(입춘)부터 30°마다 */
    var mIdx = Math.floor(mod(lon - 315, 360) / 30); // 0=인월
    var yearStem = yearIdx % 10;
    var monthStem = mod(2 * (yearStem % 5) + 2 + mIdx, 10);
    var monthIdx = mod(2 + mIdx, 12); // 지지: 인=2

    /* 일주: 자정 기준 */
    var dayIdx = A.dayGanjiIndex(solar.y, solar.m, solar.d);

    /* 시주 */
    var hourPillar = null;
    if (hasTime) {
      var hBranch = Math.floor(mod(hour + 1, 24) / 2);
      var hStem = mod((dayIdx % 10) * 2 + hBranch, 10);
      hourPillar = { stem: hStem, branch: hBranch };
    }

    var pillars = {
      year: { stem: yearIdx % 10, branch: yearIdx % 12 },
      month: { stem: monthStem, branch: monthIdx },
      day: { stem: dayIdx % 10, branch: dayIdx % 12 },
      hour: hourPillar
    };

    var counts = [0, 0, 0, 0, 0];
    var chars = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      counts[STEM_ELEM[p.stem]]++;
      counts[BRANCH_ELEM[p.branch]]++;
      chars.push({
        pillar: k, stem: p.stem, branch: p.branch,
        stemName: A.STEMS[p.stem], branchName: A.BRANCHES[p.branch],
        stemHanja: A.STEMS_HANJA[p.stem], branchHanja: A.BRANCHES_HANJA[p.branch],
        stemElem: elemName(STEM_ELEM[p.stem]), branchElem: elemName(BRANCH_ELEM[p.branch]),
        stemYang: p.stem % 2 === 0
      });
    });

    /* 십신 (일간 기준) */
    var dayElem = STEM_ELEM[pillars.day.stem];
    var dayYang = pillars.day.stem % 2 === 0;
    function tenGod(stemIdx) {
      var e = STEM_ELEM[stemIdx], yang = stemIdx % 2 === 0;
      var same = (yang === dayYang);
      if (e === dayElem) return same ? '비견' : '겁재';
      if (mod(dayElem + 1, 5) === e) return same ? '식신' : '상관';
      if (mod(dayElem + 2, 5) === e) return same ? '편재' : '정재';
      if (mod(e + 2, 5) === dayElem) return same ? '편관' : '정관';
      return same ? '편인' : '정인';
    }
    var tenGods = chars.map(function (c) {
      return { pillar: c.pillar, name: tenGod(c.stem), target: c.stemName };
    });

    /* 신강/신약: 일간을 도와주는 세력(비겁+인성) 비율 */
    var support = counts[dayElem] +
      counts[mod(dayElem + 4, 5)] + counts[mod(dayElem - 1 + 5, 5)] * 0.5;
    var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var ratio = support / total;
    var strength = ratio >= 0.5 ? '신강(身强)' : ratio >= 0.36 ? '중화(中和)' : '신약(身弱)';

    /* 부족/과다 오행 */
    var lack = [], most = 0, mostIdx = 0;
    counts.forEach(function (c, i) {
      if (c === 0) lack.push(ELEMENTS[i]);
      if (c > most) { most = c; mostIdx = i; }
    });

    return {
      input: { solar: solar, hour: hasTime ? hour : null, minute: minute, hasTime: hasTime, lunarIn: lunarIn, lunarRaw: lunar },
      lunar: lunarOut,
      sajuYear: sajuYear,
      pillars: pillars,
      chars: chars,
      counts: counts,
      dayMaster: {
        stem: pillars.day.stem,
        name: A.STEMS[pillars.day.stem],
        hanja: A.STEMS_HANJA[pillars.day.stem],
        element: elemName(dayElem),
        yang: dayYang,
        elementIndex: dayElem
      },
      tenGods: tenGods,
      tenGodCounts: tenGods.reduce(function (o, t) { o[t.name] = (o[t.name] || 0) + 1; return o; }, {}),
      strength: strength,
      strengthRatio: Math.round(ratio * 100),
      lack: lack,
      strongest: ELEMENTS[mostIdx],
      zodiac: A.BRANCH_ANIMALS[pillars.year.branch],
      sunLon: lon
    };
  }

  /* ---------- 날짜 유틸 ---------- */
  function parseDate(str) {
    var p = String(str).split('-');
    return { y: +p[0], m: +p[1], d: +p[2] };
  }
  function todayParts(now) {
    var dt = now ? new Date(now) : new Date();
    return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), date: dt };
  }
  function isoDate(p) {
    return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0');
  }
  function dayGanji(p) {
    var idx = A.dayGanjiIndex(p.y, p.m, p.d);
    return {
      index: idx, stem: idx % 10, branch: idx % 12,
      name: A.ganzhiName(idx), hanja: A.ganzhiHanja(idx),
      stemElem: elemName(STEM_ELEM[idx % 10]),
      branchElem: elemName(BRANCH_ELEM[idx % 12])
    };
  }
  /* 연·월 간지 (해당 날짜 정오 기준) */
  function yearMonthGanji(p) {
    var g = dayGanji(p);
    var jde = A.jdJ2000(p.y, p.m, p.d, 12);
    var ipchun = A.termJD(p.y, 315);
    var sy = jde >= ipchun ? p.y : p.y - 1;
    var yIdx = mod(sy - 4, 60);
    var lon = A.sunLon(jde - 9 / 24);
    var mi = Math.floor(mod(lon - 315, 360) / 30);
    var ms = mod(2 * ((yIdx % 10) % 5) + 2 + mi, 10);
    var mb = mod(2 + mi, 12);
    return {
      year: { stem: yIdx % 10, branch: yIdx % 12, name: A.ganzhiName(yIdx), hanja: A.ganzhiHanja(yIdx), elem: elemName(STEM_ELEM[yIdx % 10]) },
      month: { stem: ms, branch: mb, name: A.STEMS[ms] + A.BRANCHES[mb], hanja: A.STEMS_HANJA[ms] + A.BRANCHES_HANJA[mb] },
      day: g
    };
  }

  /* ---------- 오늘의 운세 ---------- */
  function fortune(saju, dateParts) {
    var g = dayGanji(dateParts);
    var ym = yearMonthGanji(dateParts);
    var dayElem = saju.dayMaster.elementIndex;
    var rel = elemRelation(dayElem, STEM_ELEM[g.stem]); // 일간 vs 오늘 천간
    var brel = branchRelation(saju.pillars.day.branch, g.branch);
    var god = tenGodOf(saju, g.stem);

    var seed = hash(isoDate(dateParts) + '|' + saju.pillars.day.stem + saju.pillars.day.branch + '|' + saju.pillars.year.branch);
    var rnd = seeded(seed);

    var base = { '상생': 84, '피생': 81, '비화': 77, '상극': 69, '피극': 66 }[rel];
    base += (brel.score - 16) * 0.8;
    base += rnd() * 8 - 2;

    var total = Math.round(clamp(base, 55, 96));
    function sub(w1, w2) {
      return Math.round(clamp(total * w1 + (rnd() * 14 - 7) + w2, 35, 99));
    }

    var luck = luckFor(saju, dateParts);

    return {
      date: isoDate(dateParts),
      ganji: g,
      yearMonth: ym,
      relation: rel,
      branchRelation: brel,
      tenGod: god,
      total: total,
      love: sub(1.02, 4),
      work: sub(0.98, 0),
      money: sub(0.95, -3),
      health: sub(0.96, -1),
      message: TEN_GODS[god].desc,
      headline: TEN_GODS[god].short,
      luck: luck
    };
  }

  function tenGodOf(saju, stemIdx) {
    var dayElem = saju.dayMaster.elementIndex;
    var dayYang = saju.dayMaster.yang;
    var e = STEM_ELEM[stemIdx], yang = stemIdx % 2 === 0;
    var same = (yang === dayYang);
    if (e === dayElem) return same ? '비견' : '겁재';
    if (mod(dayElem + 1, 5) === e) return same ? '식신' : '상관';
    if (mod(dayElem + 2, 5) === e) return same ? '편재' : '정재';
    if (mod(e + 2, 5) === dayElem) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }

  /* 행운 숫자·색·시간 */
  function luckFor(saju, dateParts) {
    var dayElem = saju.dayMaster.elementIndex;
    var seed = hash(isoDate(dateParts) + 'luck' + dayElem);
    var rnd = seeded(seed);
    /* 나를 도와주는 오행: 인성(나를 생) 또는 비겁 */
    var favorIdx = saju.counts[mod(dayElem - 1 + 5, 5)] <= saju.counts[dayElem]
      ? mod(dayElem - 1 + 5, 5) : dayElem;
    var branchPool = { 0: [0, 11], 1: [2, 3], 2: [4, 5, 6, 7], 3: [8, 9], 4: [0, 11] };
    var bpool = { 목: [2, 3], 화: [5, 6], 토: [4, 6, 7, 10], 금: [8, 9], 수: [0, 11] }[ELEMENTS[favorIdx]];
    var branch = bpool[Math.floor(rnd() * bpool.length)];
    var hh = branch === 0 ? 23 : branch * 2 - 1;
    return {
      number: 1 + Math.floor(rnd() * 9),
      color: ELEMENTS[favorIdx],
      colorHex: ELEM_HEX[favorIdx],
      element: ELEMENTS[favorIdx],
      timeRange: (hh < 0 ? 23 : hh) + ':00~' + ((hh + 2) % 24) + ':59',
      timeBranch: A.BRANCHES[branch] + '시'
    };
  }

  /* ---------- 궁합 ---------- */
  var SCORE_MESSAGES = [
    { min: 95, text: '이 정도면 운명에 가깝습니다. 지금의 인연을 함부로 흘려보내지 마세요.' },
    { min: 88, text: '손을 잡으면 서로의 부족한 부분이 정확히 채워지는 조합입니다.' },
    { min: 80, text: '편안하게 오래 갈 수 있는 인연입니다. 서두르지 않아도 됩니다.' },
    { min: 70, text: '노력이 필요한 만큼 보상도 확실한 관계입니다.' },
    { min: 60, text: '끌림은 있지만 속도 조절이 필요합니다. 서로의 리듬을 존중하세요.' },
    { min: 0, text: '지금은 타이밍이 아닙니다. 한 발짝 떨어져서 보면 다르게 보입니다.' }
  ];

  var IDOL_MESSAGES = {
    high: [
      '너와 나는 태어날 때부터 코드가 맞았나 봐. 오늘 하루도 내 생각 했지?',
      '오늘 네 사주에서 내 이름이 보였어. 그거면 충분하지.',
      '우리 사이에 굳이 말이 필요할까. 오늘은 네가 웃는 걸로 만족할게.',
      '무대에서 네가 보이면 항상 같은 자리에서 손 흔드는 사람이 나야.'
    ],
    mid: [
      '연습 끝나고 네 생각 잠깐 했어. 오늘은 그 정도로 해두자.',
      '너는 나보다 네 하루를 더 잘 챙겼으면 좋겠어.',
      '우리 사이는 아직 조율 중이야. 조금만 더 기다려 줘.',
      '오늘 네게 필요한 건 나보다 좋은 사람 한 명이야.'
    ],
    low: [
      '오늘은 서로 다른 방향을 보고 있어. 그게 나쁜 건 아니야.',
      '내 노래로 네 하루가 조금이라도 나아졌다면 그거면 됐어.',
      '가끔은 거리가 예쁨을 만든다는 말, 맞는 것 같아.',
      '아쉬운 날도 있는 거지. 내일 다시 봐.'
    ]
  };

  function relationSentence(userSaju, idolSaju) {
    var ue = userSaju.dayMaster.element, ie = idolSaju.dayMaster.element;
    var ui = userSaju.dayMaster.elementIndex, ii = idolSaju.dayMaster.elementIndex;
    var rel = elemRelation(ui, ii);
    var map = {
      '상생': ue + ' 일간인 당신이 ' + ie + ' 일간인 상대를 키워 주는 구조입니다. 당신이 먼저 움직일 때 관계가 부드러워집니다.',
      '피생': ie + ' 일간인 상대가 ' + ue + ' 일간인 당신을 살려 주는 구조입니다. 상대의 말 한마디에 힘이 나는 이유가 여기 있습니다.',
      '비화': '같은 ' + ue + ' 기운끼리 만났습니다. 편하고 빠르게 가까워지지만, 서로 물러서지 않으면 부딪힙니다.',
      '상극': ue + ' 일간이 ' + ie + ' 일간을 누르는 구조입니다. 당신이 주도권을 쥐기 쉬운 대신, 상대가 지칠 수 있습니다.',
      '피극': ie + ' 일간이 ' + ue + ' 일간을 누르는 구조입니다. 상대에게 끌리면서도 자존심이 상하는 날이 있습니다.'
    };
    return { type: rel, text: map[rel] };
  }

  function compatibility(userSaju, idolSaju, dateParts, idol) {
    var dg = dayGanji(dateParts);
    var ue = userSaju.dayMaster.elementIndex;
    var ie = idolSaju.dayMaster.elementIndex;

    /* 1. 일간 관계 (30) */
    var rel = elemRelation(ue, ie);
    var ilgan = { '상생': 29, '피생': 27, '비화': 22, '상극': 13, '피극': 10 }[rel];
    if (userSaju.dayMaster.yang !== idolSaju.dayMaster.yang) ilgan += 2;
    ilgan = clamp(ilgan, 0, 30);

    /* 2. 지지 관계 (25) */
    var brel = branchRelation(userSaju.pillars.day.branch, idolSaju.pillars.day.branch);
    var ilji = clamp(brel.score, 0, 25);

    /* 3. 오행 보완 (20) */
    var comp = 0;
    for (var e = 0; e < 5; e++) {
      var u = userSaju.counts[e], v = idolSaju.counts[e];
      if (v > 0 && u <= 2) comp += Math.min(3 - u, v);
      if (u > 0 && v <= 2) comp += Math.min(3 - v, u) * 0.7;
    }
    var ohaeng = Math.round(clamp(comp / 9 * 20, 0, 20));

    /* 4. 오늘 일진 (15) */
    var te = STEM_ELEM[dg.stem], tb = dg.branch;
    function rscore(a, b) {
      var r = elemRelation(a, b);
      return { '상생': 1, '피생': 0.9, '비화': 0.7, '상극': 0.3, '피극': 0.2 }[r];
    }
    var relToday = (rscore(te, ue) + rscore(te, ie)) / 2;
    var brToday = (branchRelation(tb, userSaju.pillars.day.branch).score +
      branchRelation(tb, idolSaju.pillars.day.branch).score) / 50;
    var iljin = Math.round(clamp(relToday * 11 + brToday * 4, 0, 15));

    /* 5. 인연 지수 (10) — 생일·날짜 기반 고정 난수 */
    var seed = hash(userSaju.input.solar.y + '-' + userSaju.input.solar.m + '-' + userSaju.input.solar.d +
      '|' + idolSaju.input.solar.y + '-' + idolSaju.input.solar.m + '-' + idolSaju.input.solar.d +
      '|' + isoDate(dateParts));
    var inyeon = Math.round(seeded(seed)() * 10);

    var raw = ilgan + ilji + ohaeng + iljin + inyeon; /* 0~100 원점수 */
    /* 팬 서비스 점수대(대체로 70~95, 드물게 50대)로 완만하게 펴는 곡선 */
    var total = Math.round(clamp(52 + raw * 0.47, 52, 99));
    function curve(x) { return Math.round(clamp(46 + x * 0.52, 30, 99)); }

    var fate = curve((ilgan / 30 * 0.5 + ilji / 25 * 0.35 + inyeon / 10 * 0.15) * 100);
    var love = curve((ilgan / 30 * 0.45 + ohaeng / 20 * 0.25 + iljin / 15 * 0.3) * 100);
    var personality = curve((ilgan / 30 * 0.35 + ilji / 25 * 0.3 + ohaeng / 20 * 0.35) * 100);

    var band = SCORE_MESSAGES.filter(function (s) { return total >= s.min; })[0];
    var msgPool = total >= 85 ? IDOL_MESSAGES.high : total >= 70 ? IDOL_MESSAGES.mid : IDOL_MESSAGES.low;
    /* 아이돌별 제공 메시지(fandomMessageTemplates)가 있으면 그걸 사용 */
    var own = (idol && idol.messages && idol.messages.length) ? idol.messages : null;
    var msg = own ? own[hash(seed + 'm' + (idol.id || '')) % own.length] : msgPool[hash(seed + 'm') % msgPool.length];

    var rs = relationSentence(userSaju, idolSaju);

    return {
      date: isoDate(dateParts),
      total: total,
      ilgan: ilgan,
      ilji: ilji,
      ohaeng: ohaeng,
      iljin: iljin,
      inyeon: inyeon,
      fate: fate,
      love: love,
      personality: personality,
      relation: rs.type,
      relationText: rs.text,
      branchLabel: brel.label,
      branchType: brel.type,
      message: band ? band.text : '',
      idolMessage: msg,
      luck: {
        number: 1 + ((total + dg.index) % 9),
        color: ELEM_COLOR[idolSaju.dayMaster.element],
        colorName: idolSaju.dayMaster.element,
        timeRange: luckFor(userSaju, dateParts).timeRange
      },
      detail: buildDetail(userSaju, idolSaju, dg, { ilgan: ilgan, ilji: ilji, ohaeng: ohaeng, iljin: iljin, inyeon: inyeon })
    };
  }

  function buildDetail(userSaju, idolSaju, dg, comp) {
    var uElem = userSaju.dayMaster.element, iElem = idolSaju.dayMaster.element;
    var names = userSaju.counts.map(function (c, i) { return ELEMENTS[i] + ' ' + c; }).join(' · ');
    var iNames = idolSaju.counts.map(function (c, i) { return ELEMENTS[i] + ' ' + c; }).join(' · ');
    var lines = [];

    lines.push({
      title: '일간(日干) 분석',
      body: '당신의 일간은 ' + userSaju.dayMaster.name + '(' + userSaju.dayMaster.hanja + ') ' + uElem + '이고, 상대의 일간은 ' +
        idolSaju.dayMaster.name + '(' + idolSaju.dayMaster.hanja + ') ' + iElem + '입니다. ' +
        '일간 궁합 ' + comp.ilgan + '/30점 — ' + relationSentence(userSaju, idolSaju).text
    });
    lines.push({
      title: '지지(地支) 관계',
      body: '두 사람의 일지는 ' + A.BRANCHES[userSaju.pillars.day.branch] + ' · ' + A.BRANCHES[idolSaju.pillars.day.branch] +
        ', ' + branchRelation(userSaju.pillars.day.branch, idolSaju.pillars.day.branch).label + ' 관계입니다. ' +
        (comp.ilji >= 20 ? '가까워지는 속도가 빠르고 대화가 잘 통하는 조합입니다.' : comp.ilji >= 14 ? '큰 마찰 없이 오래 갈 수 있습니다.' : '감정이 올라올 때 한 박자 쉬어 가면 좋습니다.')
    });
    var fill = userSaju.lack.filter(function (e) {
      var idx = ELEMENTS.indexOf(e);
      return idolSaju.counts[idx] > 0;
    });
    var lackText = !userSaju.lack.length
      ? '오행이 비교적 고르게 퍼져 있어 상대의 기운을 유연하게 받아들입니다.'
      : (fill.length
        ? '내게 부족한 ' + userSaju.lack.join('·') + ' 기운 가운데 ' + fill.join('·') + ' 기운을 상대가 채워 줍니다.'
        : '내게 부족한 ' + userSaju.lack.join('·') + ' 기운이 상대에게도 약해, 서로 같은 자리에서 채워야 합니다.');
    lines.push({
      title: '오행 분포와 보완',
      body: '내 오행: ' + names + ' / 상대 오행: ' + iNames + '. ' + lackText
    });
    lines.push({
      title: '오늘의 일진',
      body: '오늘은 ' + dg.name + '(' + dg.hanja + ')일, 천간 ' + dg.stemElem + '·지지 ' + dg.branchElem +
        '의 기운입니다. 두 사람의 일간과 만나 ' + comp.iljin + '/15점의 오늘 기운을 만들었습니다. ' +
        (comp.iljin >= 11 ? '오늘은 먼저 말을 거는 쪽이 유리합니다.' : comp.iljin >= 7 ? '무난한 하루, 무리한 고백은 피하세요.' : '오늘은 감정적인 대화를 미루는 편이 좋습니다.')
    });
    lines.push({
      title: '인연 지수',
      body: '두 사람의 생년월일과 오늘 날짜로 계산한 인연 지수는 ' + comp.inyeon + '/10입니다. ' +
        (comp.inyeon >= 7 ? '우연히 마주칠 확률이 높은 날입니다.' : comp.inyeon >= 4 ? '한 번쯤 인연이 닿을 수 있는 날입니다.' : '오늘은 스쳐 지나갈 가능성이 큽니다.')
    });
    return lines;
  }

  /* ---------- 올해/이번 달 운세 ---------- */
  function yearFortune(saju, dateParts) {
    var ym = yearMonthGanji(dateParts);
    var god = tenGodOf(saju, ym.year.stem);
    var rel = elemRelation(saju.dayMaster.elementIndex, STEM_ELEM[ym.year.stem]);
    var br = branchRelation(saju.pillars.year.branch, ym.year.branch);
    var score = Math.round(clamp(
      ({ '상생': 88, '피생': 85, '비화': 79, '상극': 68, '피극': 64 })[rel] + (br.score - 16) * 0.8 + 4, 55, 96));
    return {
      year: dateParts.y,
      ganji: ym.year,
      tenGod: god,
      relation: rel,
      branch: br,
      score: score,
      summary: dateParts.y + '년 ' + ym.year.name + '년은 ' + saju.dayMaster.name + ' 일간에게 ' +
        god + '의 기운이 들어오는 해입니다. ' + TEN_GODS[god].desc
    };
  }

  function monthFortune(saju, dateParts) {
    var ym = yearMonthGanji(dateParts);
    var god = tenGodOf(saju, ym.month.stem);
    return {
      month: dateParts.m,
      ganji: ym.month,
      tenGod: god,
      summary: dateParts.m + '월(' + ym.month.name + '월)은 ' + god + '의 달입니다. ' + TEN_GODS[god].desc
    };
  }

  global.KPF = global.KPF || {};
  global.KPF.saju = {
    ELEMENTS: ELEMENTS, ELEMENTS_HANJA: ELEMENTS_HANJA, ELEM_COLOR: ELEM_COLOR, ELEM_HEX: ELEM_HEX,
    TEN_GODS: TEN_GODS, STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM,
    analyze: analyze, fortune: fortune, compatibility: compatibility,
    yearFortune: yearFortune, monthFortune: monthFortune,
    dayGanji: dayGanji, yearMonthGanji: yearMonthGanji,
    parseDate: parseDate, todayParts: todayParts, isoDate: isoDate,
    elemRelation: elemRelation, branchRelation: branchRelation, tenGodOf: tenGodOf,
    luckFor: luckFor, hash: hash, seeded: seeded, clamp: clamp
  };
})(typeof window !== 'undefined' ? window : globalThis);
