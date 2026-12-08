/*!
 * KPF Astro — 한국식 만세력 계산 엔진 (순수 함수, 외부 의존 없음)
 * 근거: Jean Meeus, Astronomical Algorithms (태양 겉보기 황경 Ch.25, 삭/망 Ch.49)
 * 기준: 한국 표준시(KST, UTC+9), 일진은 자정(0시)에 바뀜
 */
(function (global) {
  'use strict';

  var RAD = Math.PI / 180;
  function sind(x) { return Math.sin(x * RAD); }
  function cosd(x) { return Math.cos(x * RAD); }
  function mod360(x) { return ((x % 360) + 360) % 360; }
  function mod(x, n) { return ((x % n) + n) % n; }

  /* ---------- 율리우스일 ---------- */
  function jdFromYMD(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
      Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function ymdFromJD(jd) {
    var a = jd + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor(1461 * d / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }

  function jdJ2000(y, m, d, h) {
    if (h === undefined) h = 12;
    return jdFromYMD(y, m, d) - 0.5 + h / 24;
  }

  /* 기기 시간대와 무관하게 한국 시간(Asia/Seoul, UTC+9)의 오늘 날짜를 구합니다. */
  function todayKST(now) {
    var t = now === undefined ? Date.now() : (now instanceof Date ? now.getTime() : now);
    var d = new Date(t + 9 * 3600 * 1000);
    return {
      y: d.getUTCFullYear(),
      m: d.getUTCMonth() + 1,
      d: d.getUTCDate(),
      h: d.getUTCHours(),
      min: d.getUTCMinutes(),
      weekday: d.getUTCDay()
    };
  }

  var TERM_NAMES = {
    315: '입춘', 330: '우수', 345: '경칩', 0: '춘분', 15: '청명', 30: '곡우',
    45: '입하', 60: '소만', 75: '망종', 90: '하지', 105: '소서', 120: '대서',
    135: '입추', 150: '처서', 165: '백로', 180: '추분', 195: '한로', 210: '상강',
    225: '입동', 240: '소설', 255: '대설', 270: '동지', 285: '소한', 300: '대한'
  };

  /* 해당 날짜가 절입일(절기 변경일)이면 절기 이름을 돌려줍니다. */
  function termNameOn(y, m, d) {
    var jdn = jdFromYMD(y, m, d);
    var lons = Object.keys(TERM_NAMES).map(Number);
    for (var i = 0; i < lons.length; i++) {
      if (termDay(y, lons[i]) === jdn) return TERM_NAMES[lons[i]];
    }
    return null;
  }

  function jdToKST(jde) { return jde + 9 / 24; }

  /* KST 기준 '일' 번호(정오 기준 정수 JDN) */
  function kstDayNumber(jde) { return Math.floor(jde + 9 / 24 + 0.5); }

  /* ---------- 태양 겉보기 황경 (도) ---------- */
  function sunLon(jde) {
    var T = (jde - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sind(M) +
      (0.019993 - 0.000101 * T) * sind(2 * M) + 0.000289 * sind(3 * M);
    var trueLon = L0 + C;
    var om = 125.04 - 1934.136 * T;
    return mod360(trueLon - 0.00569 - 0.00478 * sind(om));
  }

  var TERM_LON_GUESS = {
    0: 79, 15: 94, 30: 109, 45: 125, 60: 140, 75: 155, 90: 171, 105: 187,
    120: 202, 135: 218, 150: 233, 165: 248, 180: 264, 195: 279, 210: 294,
    225: 309, 240: 324, 255: 339, 270: 355, 285: 5, 300: 20, 315: 35,
    330: 50, 345: 65
  };

  /* 해당 양력 연도에 태양 황경이 lon(도)이 되는 시각(JD, KST) */
  function termJD(year, lon) {
    var jde = jdJ2000(year, 1, 1) + (TERM_LON_GUESS[lon] - 1);
    for (var i = 0; i < 40; i++) {
      var diff = ((lon - sunLon(jde) + 180) % 360 + 360) % 360 - 180;
      if (Math.abs(diff) < 1e-8) break;
      jde += diff / 360 * 365.2422;
    }
    return jde + 9 / 24;
  }

  var termDayCache = {};
  /* 절기 날짜(KST 일 번호) */
  function termDay(year, lon) {
    var key = year + ':' + lon;
    if (termDayCache[key] === undefined) {
      termDayCache[key] = Math.floor(termJD(year, lon) + 0.5);
    }
    return termDayCache[key];
  }

  /* ---------- 삭(신월) ---------- */
  function newMoonJDE(k) {
    var T = k / 1236.85;
    var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T -
      0.000000150 * T * T * T + 0.00000000073 * T * T * T * T;
    var E = 1 - 0.002516 * T - 0.0000074 * T * T;
    var M = 2.5534 + 29.10535670 * k - 0.0000014 * T * T - 0.00000011 * T * T * T;
    var Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T +
      0.00001238 * T * T * T - 0.000000058 * T * T * T * T;
    var F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T -
      0.00000227 * T * T * T + 0.000000011 * T * T * T * T;
    var Om = 124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T * T * T;

    var c = -0.40720 * sind(Mp)
      + 0.17241 * E * sind(M)
      + 0.01608 * sind(2 * Mp)
      + 0.01039 * sind(2 * F)
      + 0.00739 * E * sind(Mp - M)
      - 0.00514 * E * sind(Mp + M)
      + 0.00208 * E * E * sind(2 * M)
      - 0.00111 * sind(Mp - 2 * F)
      - 0.00057 * sind(Mp + 2 * F)
      + 0.00056 * E * sind(2 * Mp + M)
      - 0.00042 * sind(3 * Mp)
      + 0.00042 * E * sind(M + 2 * F)
      + 0.00038 * E * sind(M - 2 * F)
      - 0.00024 * E * sind(2 * Mp - M)
      - 0.00017 * sind(Om)
      - 0.00007 * sind(Mp + 2 * M)
      + 0.00004 * sind(2 * Mp - 2 * F)
      + 0.00004 * sind(3 * M)
      + 0.00003 * sind(Mp + M - 2 * F)
      + 0.00003 * sind(2 * Mp + 2 * F)
      - 0.00003 * sind(Mp + M + 2 * F)
      + 0.00003 * sind(Mp - M + 2 * F)
      - 0.00002 * sind(Mp - M - 2 * F)
      - 0.00002 * sind(3 * Mp + M)
      + 0.00002 * sind(4 * Mp);

    var A = [
      [299.77 + 0.107408 * k - 0.009173 * T * T, 0.000325],
      [251.88 + 0.016321 * k, 0.000165],
      [251.83 + 26.651886 * k, 0.000164],
      [349.42 + 36.412478 * k, 0.000126],
      [84.66 + 18.206239 * k, 0.000110],
      [141.74 + 53.303771 * k, 0.000062],
      [207.14 + 2.453732 * k, 0.000060],
      [154.84 + 7.306860 * k, 0.000056],
      [34.52 + 27.261239 * k, 0.000047],
      [207.19 + 0.121824 * k, 0.000042],
      [291.34 + 1.844379 * k, 0.000040],
      [161.72 + 24.198154 * k, 0.000037],
      [239.56 + 25.513099 * k, 0.000035],
      [331.55 + 3.592518 * k, 0.000023]
    ];
    for (var i = 0; i < A.length; i++) c += A[i][1] * sind(A[i][0]);
    return jde + c;
  }

  function kFromJD(jd) { return Math.round((jd - 2451550.09766) / 29.530588861); }

  /* 삭이 일어나는 KST 날짜(JDN) */
  function newMoonDay(k) { return kstDayNumber(newMoonJDE(k)); }

  /* ---------- 음력 달력 ---------- */
  var _months = null;

  function buildMonths(yStart, yEnd) {
    var k0 = kFromJD(jdFromYMD(yStart, 1, 1)) - 1;
    var k1 = kFromJD(jdFromYMD(yEnd, 12, 31)) + 1;
    var moons = [];
    for (var k = k0; k <= k1; k++) moons.push(newMoonDay(k));

    var major = [];
    for (var y = yStart - 1; y <= yEnd + 1; y++) {
      for (var lon = 0; lon < 360; lon += 30) major.push(termDay(y, lon));
    }
    major.sort(function (a, b) { return a - b; });

    var months = [];
    for (var i = 0; i < moons.length - 1; i++) {
      var m = { start: moons[i], end: moons[i + 1], hasMajor: false };
      for (var j = 0; j < major.length; j++) {
        if (major[j] >= m.start && major[j] < m.end) { m.hasMajor = true; break; }
      }
      months.push(m);
    }

    /* 동지가 든 달 = 11월 */
    var anchors = [];
    for (var yy = yStart - 1; yy <= yEnd + 1; yy++) {
      var dj = termDay(yy, 270);
      for (var idx = 0; idx < months.length; idx++) {
        if (months[idx].start <= dj && dj < months[idx].end) { anchors.push([yy, idx]); break; }
      }
    }

    for (var ai = 0; ai < anchors.length - 1; ai++) {
      var ay = anchors[ai][0], a = anchors[ai][1], b = anchors[ai + 1][1];
      var leapIdx = -1;
      if (b - a === 13) {
        for (var q = a + 1; q < b; q++) {
          if (!months[q].hasMajor) { leapIdx = q; break; }
        }
      }
      var num = 11, prevNum = 11, cur = ay;
      for (var p = a; p < b; p++) {
        if (p === leapIdx) {
          months[p].month = prevNum;
          months[p].leap = true;
        } else {
          if (p > a) num = num % 12 + 1;
          months[p].month = num;
          months[p].leap = false;
          prevNum = num;
        }
        var mm2 = months[p].month;
        months[p].year = (mm2 === 11 || mm2 === 12) ? ay : ay + 1;
      }
    }

    /* 앞뒤 빈 달 채우기 */
    var assigned = [];
    for (var t = 0; t < months.length; t++) if (months[t].year !== undefined) assigned.push(t);
    if (assigned.length) {
      var i0 = assigned[0], i1 = assigned[assigned.length - 1];
      for (var x = i0 - 1; x >= 0; x--) {
        var nxt = months[x + 1];
        var n2 = nxt.month - 1, yr2 = nxt.year;
        if (n2 === 0) { n2 = 12; yr2 -= 1; }
        months[x].month = n2; months[x].year = yr2; months[x].leap = false;
      }
      for (var z = i1 + 1; z < months.length; z++) {
        var prv = months[z - 1];
        var n3 = prv.month + 1, yr3 = prv.year;
        if (n3 === 13) { n3 = 1; yr3 += 1; }
        months[z].month = n3; months[z].year = yr3; months[z].leap = false;
      }
    }
    return months;
  }

  function months() {
    if (!_months) _months = buildMonths(1895, 2105);
    return _months;
  }

  /* 양력 -> 음력 */
  function solarToLunar(y, m, d) {
    var jdn = jdFromYMD(y, m, d);
    var list = months();
    for (var i = 0; i < list.length; i++) {
      if (list[i].start <= jdn && jdn < list[i].end) {
        return { year: list[i].year, month: list[i].month, day: jdn - list[i].start + 1, leap: !!list[i].leap };
      }
    }
    return null;
  }

  /* 음력 -> 양력 */
  function lunarToSolar(ly, lm, ld, leap) {
    var list = months();
    for (var i = 0; i < list.length; i++) {
      var mo = list[i];
      if (mo.year === ly && mo.month === lm && !!mo.leap === !!leap) {
        if (ld < 1 || ld > mo.end - mo.start) return null;
        return ymdFromJD(mo.start + ld - 1);
      }
    }
    return null;
  }

  /* ---------- 간지 ---------- */
  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  /* 일진: JDN + 49 ≡ 0 이 갑자. (2026-12-08 병진, 1993-09-17 신축 검증) */
  function dayGanjiIndex(y, m, d) { return mod(jdFromYMD(y, m, d) + 49, 60); }

  function ganzhiName(i) {
    i = mod(i, 60);
    return STEMS[i % 10] + BRANCHES[i % 12];
  }
  function ganzhiHanja(i) {
    i = mod(i, 60);
    return STEMS_HANJA[i % 10] + BRANCHES_HANJA[i % 12];
  }

  global.KPF = global.KPF || {};
  global.KPF.astro = {
    RAD: RAD, mod: mod, mod360: mod360,
    jdFromYMD: jdFromYMD, ymdFromJD: ymdFromJD, jdJ2000: jdJ2000, jdToKST: jdToKST,
    todayKST: todayKST, termNameOn: termNameOn, TERM_NAMES: TERM_NAMES,
    sunLon: sunLon, termJD: termJD, termDay: termDay,
    newMoonJDE: newMoonJDE, newMoonDay: newMoonDay,
    solarToLunar: solarToLunar, lunarToSolar: lunarToSolar,
    dayGanjiIndex: dayGanjiIndex, ganzhiName: ganzhiName, ganzhiHanja: ganzhiHanja,
    STEMS: STEMS, STEMS_HANJA: STEMS_HANJA,
    BRANCHES: BRANCHES, BRANCHES_HANJA: BRANCHES_HANJA, BRANCH_ANIMALS: BRANCH_ANIMALS
  };
})(typeof window !== 'undefined' ? window : globalThis);
