/*!
 * KPF Saju — 한국식 사주·명리 계산 + 궁합 점수 엔진 (v2)
 * 의존: assets/js/core/astro.js
 *
 * v2 수정 내역 (2026-12-08 진단 보고서 4장 반영)
 *  - 신강/신약: 인성 1.5배 중복 합산 제거, 월지 가중치(3) 반영
 *  - 행운 시간: 2시간 단위(끝 = 시작 + 1:59) 정확 표기
 *  - 토(土) 행운 시진: 오(午) 제거, 진·술·축·미로 수정
 *  - 진태양시(-30분) 보정 / 야자시·조자시 선택
 *  - 시간 미상 + 절입일 월주 경고
 *  - '오늘' 기준 한국 시간(KST) 통일
 *  - 용신 산출 + 연애운·재물운·직장운·결혼운·인연운·대운 섹션
 *  - 도화살·홍염살 등 신살 + 천간합
 *  - 궁합 점수 드라마: 평소 70~88, 주 1~2회 특별한 날 95+
 */
(function (global) {
  'use strict';
  var A = global.KPF.astro;

  /* i18n 사전이 있으면 그 언어 문장, 없으면 코드의 한국어 원문.
     (내부 계산값은 한국어 그대로 두고 화면에 낼 때만 바꿉니다.) */
  function Tr(key, vars, ko) {
    var I = global.KPF && global.KPF.i18n;
    if (!I || !I.tr) return ko;
    try { return I.tr(key, vars, ko); } catch (e) { return ko; }
  }
  /* 오행 이름 — 언어별 표기 (메시지 엔진이 없어도 동작하도록 표를 함께 둡니다) */
  var ELEM_LANG = {
    ko: { '목': '목', '화': '화', '토': '토', '금': '금', '수': '수' },
    en: { '목': 'wood', '화': 'fire', '토': 'earth', '금': 'metal', '수': 'water' },
    ja: { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' },
    'zh-Hans': { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' },
    'zh-Hant': { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' },
    es: { '목': 'madera', '화': 'fuego', '토': 'tierra', '금': 'metal', '수': 'agua' },
    id: { '목': 'kayu', '화': 'api', '토': 'tanah', '금': 'logam', '수': 'air' },
    th: { '목': 'ไม้', '화': 'ไฟ', '토': 'ดิน', '금': 'ทอง', '수': 'น้ำ' },
    vi: { '목': 'mộc', '화': 'hỏa', '토': 'thổ', '금': 'kim', '수': 'thủy' },
    'pt-BR': { '목': 'madeira', '화': 'fogo', '토': 'terra', '금': 'metal', '수': 'água' },
    ar: { '목': 'الخشب', '화': 'النار', '토': 'التراب', '금': 'المعدن', '수': 'الماء' }
  };
  function elT(e) {
    var I = global.KPF && global.KPF.i18n;
    var l = (I && I.current && I.current()) || 'ko';
    var t = ELEM_LANG[l] || ELEM_LANG.ko;
    return t[e] || e;
  }
  function godDesc(god) {
    var d = TEN_GODS[god];
    return d ? Tr('dyn.god.' + god + '.desc', null, d.desc) : '';
  }
  function godShort(god) {
    var d = TEN_GODS[god];
    return d ? Tr('dyn.god.' + god + '.short', null, d.short) : '';
  }
  function godName(god) {
    return Tr('dyn.god.' + god + '.name', null, god);
  }
  function sinsalName(key) {
    var d = SINSAL_DEF[key];
    return d ? Tr('dyn.sinsal.' + key + '.name', null, d.name) : '';
  }
  function strengthText(strength) {
    var v = String(strength || '');
    var k = v.indexOf('신약') === 0 ? 'weak' : v.indexOf('신강') === 0 ? 'strong' : 'mid';
    return Tr('dyn.strength.' + k, null, strength);
  }
  var mod = A.mod;

  var ELEMENTS = ['목', '화', '토', '금', '수'];
  var ELEMENTS_HANJA = ['木', '火', '土', '金', '水'];
  var ELEM_COLOR = { 목: '#34D399', 화: '#F87171', 토: '#FBBF24', 금: '#E5E7EB', 수: '#60A5FA' };
  var ELEM_HEX = ['#34D399', '#F87171', '#FBBF24', '#E5E7EB', '#60A5FA'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  /* 오행 상생: i → (i+1). 인성 = 나를 생하는 오행 = dayElem-1, 식상 = dayElem+1, 재성 = +2, 관성 = +3 */
  function resourceOf(e) { return mod(e + 4, 5); }   // 인성
  function outputOf(e) { return mod(e + 1, 5); }     // 식상
  function wealthOf(e) { return mod(e + 2, 5); }     // 재성
  function officerOf(e) { return mod(e + 3, 5); }    // 관성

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

  /* 해시·시드는 assets/js/engine/seed.js로 분리했습니다. 기존 호출부 호환을 위해 별칭을 유지합니다. */
  function hash(strFn) {
    var sd = global.KPF && global.KPF.seed;
    if (sd && sd.hash) return sd.hash(strFn);
    var h = 2166136261;
    var str = String(strFn === undefined || strFn === null ? '' : strFn);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seeded(seed) {
    var sd = global.KPF && global.KPF.seed;
    if (sd && sd.seeded) return sd.seeded(seed);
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

  /* 천간합: 갑기 · 을경 · 병신 · 정임 · 무계 */
  var STEM_HAP = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
  var STEM_HAP_NAME = { '0-5': '갑기합(甲己合)', '1-6': '을경합(乙庚合)', '2-7': '병신합(丙辛合)', '3-8': '정임합(丁壬合)', '4-9': '무계합(戊癸合)' };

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
  function isYukhap(a, b) { return inPairs(BRANCH_YUKHAP, a, b); }
  function isSamhap(a, b) { return inTriples(BRANCH_SAMHAP, a, b); }
  function isCheonganHap(a, b) {
    if (a === b) return false;
    return inPairs(STEM_HAP, a, b);
  }

  /* 지지 관계: {type, label, score(0..25)} */
  function branchLabel(type, ko) {
    return Tr('saju.branch.' + type, null, ko);
  }
  function branchRelation(a, b) {
    if (inPairs(BRANCH_YUKHAP, a, b)) return { type: '육합', label: branchLabel('yukhap', '육합(六合)'), score: 25 };
    if (inTriples(BRANCH_SAMHAP, a, b)) return { type: '삼합', label: branchLabel('samhap', '삼합(三合)'), score: 23 };
    if (mod(a - b, 12) === 6) return { type: '충', label: branchLabel('chung', '충(沖)'), score: 6 };
    if (inPairs(BRANCH_HYEONG, a, b)) return { type: '형', label: branchLabel('hyeong', '형(刑)'), score: 11 };
    if (inPairs(BRANCH_PA, a, b)) return { type: '파', label: branchLabel('pa', '파(破)'), score: 12 };
    if (inPairs(BRANCH_HAE, a, b)) return { type: '해', label: branchLabel('hae', '해(害)'), score: 13 };
    if (a === b) return { type: '동일', label: branchLabel('same', '같은 지지'), score: 17 };
    var d = Math.min(mod(a - b, 12), mod(b - a, 12));
    if (d === 4 || d === 8) return { type: '이격', label: branchLabel('far', '이격(離隔)'), score: 15 };
    return { type: '무난', label: branchLabel('plain', '무난한 지지'), score: 16 };
  }

  /* ---------- 신살(神煞) ---------- */
  var SINSAL_DEF = {
    dohwa: { name: '도화살', hanja: '桃花煞', meaning: '사람을 끄는 매력과 인기. 이성·팬덤의 시선을 모으는 기운으로 연애운에서 크게 작용합니다.' },
    hongyeom: { name: '홍염살', hanja: '紅艶煞', meaning: '은근한 색기와 친화력. 첫인상에서 호감을 남기는 힘으로 작용합니다.' },
    yeokma: { name: '역마살', hanja: '驛馬煞', meaning: '이동·여행·해외의 기운. 한곳에 머무르기보다 움직일 때 운이 트입니다.' },
    hwagae: { name: '화개살', hanja: '華蓋煞', meaning: '예술·학문·몰입의 기운. 혼자 깊이 파고들 때 성과가 나옵니다.' },
    cheoneul: { name: '천을귀인', hanja: '天乙貴人', meaning: '위기에서 도움을 받는 귀인의 기운. 어려울 때 사람이 나타납니다.' },
    munchang: { name: '문창성', hanja: '文昌星', meaning: '글·말·시험의 기운. 문서와 콘텐츠로 이름을 남깁니다.' }
  };
  /* 일지 삼합국 기준 */
  var DOHWA_OF = { 2: 3, 6: 3, 10: 3, 8: 9, 0: 9, 4: 9, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0 };
  var YEOKMA_OF = { 2: 8, 6: 8, 10: 8, 8: 2, 0: 2, 4: 2, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 };
  var HWAGAE_OF = { 2: 10, 6: 10, 10: 10, 8: 4, 0: 4, 4: 4, 5: 1, 9: 1, 1: 1, 11: 7, 3: 7, 7: 7 };
  var HONGYEOM_OF_STEM = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];
  var CHEONEUL_OF_STEM = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]];
  var MUNCHANG_OF_STEM = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  var PILLAR_KO = { year: '년주', month: '월주', day: '일주', hour: '시주' };
  var BRANCH_LABEL = { year: 'YP', month: 'MP', day: 'DP', hour: 'HP' };

  function sinsalOf(pillars) {
    var out = [];
    var list = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (pillars[k]) list.push({ key: k, branch: pillars[k].branch, stem: pillars[k].stem });
    });
    var db = pillars.day.branch, ds = pillars.day.stem;

    function hit(key, targetBranches) {
      var hits = list.filter(function (p) { return targetBranches.indexOf(p.branch) >= 0; });
      var where = hits.map(function (p) { return PILLAR_KO[p.key] + ' ' + A.BRANCHES[p.branch]; });
      var whereHanja = hits.map(function (p) { return BRANCH_LABEL[p.key] + ' ' + A.BRANCHES_HANJA[p.branch]; });
      if (!where.length) return;
      var d = SINSAL_DEF[key];
      out.push({ key: key, name: d.name, hanja: d.hanja, where: where, whereHanja: whereHanja, meaning: d.meaning });
    }
    hit('dohwa', [DOHWA_OF[db]]);
    hit('hongyeom', [HONGYEOM_OF_STEM[ds]]);
    hit('yeokma', [YEOKMA_OF[db]]);
    hit('hwagae', [HWAGAE_OF[db]]);
    hit('cheoneul', CHEONEUL_OF_STEM[ds]);
    hit('munchang', [MUNCHANG_OF_STEM[ds]]);
    return out;
  }

  /* 천간합 (원국 안에서) */
  function cheonganHapsOf(pillars) {
    var out = [];
    var keys = ['year', 'month', 'day', 'hour'].filter(function (k) { return !!pillars[k]; });
    for (var i = 0; i < keys.length; i++) {
      for (var j = i + 1; j < keys.length; j++) {
        var a = pillars[keys[i]].stem, b = pillars[keys[j]].stem;
        if (isCheonganHap(a, b)) {
          var k1 = Math.min(a, b) + '-' + Math.max(a, b);
          out.push({
            name: STEM_HAP_NAME[k1] || '천간합',
            between: PILLAR_KO[keys[i]] + ' ' + A.STEMS[a] + ' · ' + PILLAR_KO[keys[j]] + ' ' + A.STEMS[b],
            meaning: '두 기운이 하나로 묶여 서로를 붙잡아 주는 관계입니다. 관계·계약·인연이 쉽게 끊기지 않는 대신, 얽히면 정리가 늦습니다.'
          });
        }
      }
    }
    return out;
  }

  /* ---------- 사주 분석 ---------- */
  var POS_WEIGHT = { yearStem: 1, yearBranch: 1, monthStem: 1.5, monthBranch: 3, dayBranch: 2, hourStem: 1, hourBranch: 1 };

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

    var warnings = [];
    var hasTime = input.hour !== undefined && input.hour !== null && input.hour !== '';
    var hour = hasTime ? parseInt(input.hour, 10) : 12;
    var minute = hasTime && input.minute ? parseInt(input.minute, 10) : 0;
    if (!hasTime) { hour = 12; minute = 0; }

    /* 진태양시 보정: 한국 표준시(동경 135°) → 서울 기준 태양시는 약 -30분 */
    var solarCorrected = false;
    if (hasTime && input.trueSolar) {
      var tot = hour * 60 + minute - 30;
      var shift = 0;
      while (tot < 0) { tot += 1440; shift -= 1; }
      while (tot >= 1440) { tot -= 1440; shift += 1; }
      hour = Math.floor(tot / 60);
      minute = tot % 60;
      if (shift) {
        var np = A.ymdFromJD(A.jdFromYMD(solar.y, solar.m, solar.d) + shift);
        solar = { y: np.y, m: np.m, d: np.d };
      }
      solarCorrected = true;
    }

    /* 절입일 경고: 시간을 모르면 월주가 하루 차이로 달라질 수 있음 */
    var termName = A.termNameOn(solar.y, solar.m, solar.d);
    if (!hasTime && termName) {
      warnings.push(Tr('dyn.warn.solarTerm', { term: termName },
        '태어난 날이 절입일(' + termName + ')입니다. 태어난 시간을 모르면 월주가 하루 차이로 달라질 수 있어, 시간 입력을 권합니다.'));
    }
    if (lunarIn && input.leap && !A.lunarToSolar(y, m, d, true)) {
      warnings.push(Tr('dyn.warn.leapMonth', { m: m }, '입력한 음력 ' + m + '월은 윤달이 없어 평달로 계산했습니다.'));
    }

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

    /* 일주: 자정 기준. 야자시/조자시 선택 반영 */
    var dayIdx = A.dayGanjiIndex(solar.y, solar.m, solar.d);
    var jasi = input.jasi || 'ya';
    if (hasTime && hour === 23 && jasi === 'jo') dayIdx = mod(dayIdx + 1, 60);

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
    var weighted = [0, 0, 0, 0, 0];
    var chars = [];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      counts[STEM_ELEM[p.stem]]++;
      counts[BRANCH_ELEM[p.branch]]++;
      var ws = POS_WEIGHT[k + 'Stem'], wb = POS_WEIGHT[k + 'Branch'];
      if (k === 'day') { weighted[BRANCH_ELEM[p.branch]] += wb; } /* 일간은 '나'이므로 강약 계산에서 제외 */
      else { weighted[STEM_ELEM[p.stem]] += ws; weighted[BRANCH_ELEM[p.branch]] += wb; }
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
      return { pillar: c.pillar, name: tenGod(c.stem), target: c.stemName, targetHanja: A.STEMS_HANJA[c.stem] };
    });

    /* 신강/신약 — 개발 명세서 11-6(1) 정확한 수식
     * 기존 코드는 인성을 두 번 더했습니다(mod(dayElem+4,5) 와 mod(dayElem-1+5,5) 는 같은 값).
     * 인성 1회 + 월지 가중(1.5)만 반영합니다. */
    var inseong = mod(dayElem + 4, 5);
    var support = counts[dayElem] + counts[inseong];
    var monthEl = BRANCH_ELEM[pillars.month.branch];
    var monthBonus = (monthEl === dayElem || monthEl === inseong) ? 1.5 : 0;
    var totalCnt = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var ratio = (support + monthBonus) / (totalCnt + 1.5);
    var strength = ratio >= 0.5 ? '신강(身强)' : ratio <= 0.36 ? '신약(身弱)' : '중화(中和)';

    /* 부족/과다 오행 */
    var lack = [], most = 0, mostIdx = 0;
    counts.forEach(function (c, i) {
      if (c === 0) lack.push(ELEMENTS[i]);
      if (c > most) { most = c; mostIdx = i; }
    });

    var yongsin = pickYongsin(dayElem, counts, weighted, strength);

    var sinsal = sinsalOf(pillars);
    var haps = cheonganHapsOf(pillars);
    var daeun = daeunOf(solar, yearIdx, pillars, dayElem, input.gender, hasTime ? hour : null);

    var result = {
      input: {
        solar: solar, hour: hasTime ? hour : null, minute: minute, hasTime: hasTime,
        lunarIn: lunarIn, lunarRaw: lunar, trueSolar: !!input.trueSolar && solarCorrected,
        jasi: jasi, gender: input.gender || ''
      },
      lunar: lunarOut,
      sajuYear: sajuYear,
      pillars: pillars,
      chars: chars,
      counts: counts,
      weighted: weighted,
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
      sunLon: lon,
      yongsin: yongsin,
      sinsal: sinsal,
      cheonganHaps: haps,
      daeun: daeun,
      warnings: warnings
    };
    result.sections = buildSections(result);
    return result;
  }

  /* ---------- 용신 ---------- */
  function pickYongsin(dayElem, counts, weighted, strength) {
    var idxOf = function (arr, i) { return arr[i] || 0; };
    var cand, hee, gi;
    if (strength.indexOf('신약') === 0) {
      var inseong = resourceOf(dayElem), bigyeop = dayElem;
      cand = idxOf(weighted, inseong) <= idxOf(weighted, bigyeop) ? inseong : bigyeop;
      hee = cand === inseong ? bigyeop : inseong;
      gi = officerOf(dayElem);
    } else if (strength.indexOf('신강') === 0) {
      var outs = outputOf(dayElem), wl = wealthOf(dayElem), off = officerOf(dayElem);
      var arr = [outs, wl, off].sort(function (a, b) { return idxOf(weighted, a) - idxOf(weighted, b); });
      cand = arr[0]; hee = arr[1]; gi = resourceOf(dayElem);
    } else {
      var order = [0, 1, 2, 3, 4].slice().sort(function (a, b) { return counts[a] - counts[b]; });
      cand = order[0]; hee = order[1];
      gi = ELEMENTS.indexOf(ELEMENTS[order[order.length - 1]]);
    }
    var reason = strength.indexOf('신약') === 0
      ? Tr('dyn.yongsin.weak', { el: elT(ELEMENTS[cand]) },
        '나의 기운이 약한 편이라, 나를 살려 주는 ' + ELEMENTS[cand] + ' 기운이 필요해요. 배움·사람·휴식으로 기운을 채우면 좋습니다.')
      : strength.indexOf('신강') === 0
        ? Tr('dyn.yongsin.strong', { el: elT(ELEMENTS[cand]) },
          '나의 기운이 강한 편이라, 밖으로 쓰는 ' + ELEMENTS[cand] + ' 기운이 필요해요. 표현하고 움직이며 기운을 빼는 쪽이 좋습니다.')
        : Tr('dyn.yongsin.even', { el: elT(ELEMENTS[cand]) },
          '다섯 기운이 비교적 고르지만 ' + ELEMENTS[cand] + ' 기운이 가장 얇아, 이를 채우는 게 좋습니다.');
    return {
      element: ELEMENTS[cand], hanja: ELEMENTS_HANJA[cand], hex: ELEM_HEX[cand],
      heeshin: ELEMENTS[hee], heeshinHex: ELEM_HEX[hee],
      gishin: ELEMENTS[gi],
      color: ELEMENTS[cand], reason: reason
    };
  }

  /* ---------- 대운 ---------- */
  function daeunOf(solar, yearIdx, pillars, dayElem, gender, hour) {
    var yangYear = (yearIdx % 10) % 2 === 0;
    var male = gender === 'M';
    var forward = gender ? (yangYear === male) : yangYear;
    var birthJDN = A.jdFromYMD(solar.y, solar.m, solar.d);
    /* 절(節) 경계: 황경 % 30 === 15 인 12개 절기 */
    var bestDiff = 999, bestName = '';
    for (var k = -40; k <= 40; k++) {
      var jdn = birthJDN + k;
      var ymd = A.ymdFromJD(jdn);
      if (A.termNameOn(ymd.y, ymd.m, ymd.d)) {
        var diffDays = Math.abs(k);
        if (diffDays > 0 && diffDays < bestDiff) {
          var isForwardSide = k > 0;
          if ((forward && isForwardSide) || (!forward && !isForwardSide)) {
            bestDiff = diffDays; bestName = A.termNameOn(ymd.y, ymd.m, ymd.d);
          }
        }
      }
    }
    if (bestDiff === 999) bestDiff = 15;
    var startAge = Math.max(1, Math.round(bestDiff / 3));
    var monthIdx60 = mod(2 * (pillars.month.stem) + 0, 60); /* placeholder, replaced below */
    /* 월주 60갑자 인덱스 계산 */
    var mi = 0;
    for (var i = 0; i < 60; i++) {
      if (i % 10 === pillars.month.stem && i % 12 === pillars.month.branch) { mi = i; break; }
    }
    var list = [];
    for (var n = 0; n < 8; n++) {
      var idx = mod(mi + (forward ? n + 1 : -(n + 1)), 60);
      var stem = idx % 10;
      var god = tenGodFrom(dayElem, stem);
      var elemScore = elemRelation(dayElem, STEM_ELEM[stem]);
      var score = Math.round(clamp({ '상생': 84, '피생': 82, '비화': 72, '상극': 64, '피극': 60 }[elemScore] + (branchRelation(pillars.day.branch, idx % 12).score - 16) * 0.7, 45, 95));
      list.push({
        age: startAge + n * 10, ageEnd: startAge + n * 10 + 9,
        ganji: A.ganzhiName(idx), hanja: A.ganzhiHanja(idx), ganjiHanja: A.ganzhiHanja(idx),
        tenGod: god, score: score,
        summary: Tr('saju.daeun.decade', { god: godName(god), short: godShort(god) }, god + '의 10년 — ' + TEN_GODS[god].short)
      });
    }
    return { forward: forward, startAge: startAge, boundary: bestName, list: list };
  }

  function tenGodFrom(dayElem, stemIdx) {
    var e = STEM_ELEM[stemIdx];
    if (e === dayElem) return '비견';
    if (mod(dayElem + 1, 5) === e) return '식신';
    if (mod(dayElem + 2, 5) === e) return '편재';
    if (mod(e + 2, 5) === dayElem) return '편관';
    return '편인';
  }

  /* ---------- 오늘 날짜 유틸 (KST 고정) ---------- */
  function parseDate(str) {
    var p = String(str).split('-');
    return { y: +p[0], m: +p[1], d: +p[2] };
  }
  function todayParts(now) {
    var k = todayKST(now);
    return { y: k.y, m: k.m, d: k.d, iso: k.iso, date: new Date(Date.UTC(k.y, k.m - 1, k.d, 12)) };
  }
  /* 개발 명세서 11-6(3): Intl.DateTimeFormat(Asia/Seoul) 사용, toISOString().slice 금지 */
  function todayKST(now) {
    var d = now === undefined ? new Date() : (now instanceof Date ? now : new Date(now));
    try {
      var s = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(d);
      var p = s.split('-').map(Number);
      return { y: p[0], m: p[1], d: p[2], iso: s };
    } catch (e) {
      /* Intl 미지원 환경 폴백: UTC+9 */
      var t = new Date(d.getTime() + 9 * 3600 * 1000);
      var iso = t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
      return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), iso: iso };
    }
  }

  /* 만 나이 / 미성년 판정 (참고용 — 노출 제한에는 사용하지 않습니다) */
  function ageOf(birth, today) {
    if (!birth) return null;
    var p = String(birth).split('-').map(Number);
    var t = today || todayParts();
    var age = t.y - p[0];
    if (t.m < p[1] || (t.m === p[1] && t.d < p[2])) age -= 1;
    return age;
  }
  function isMinor(birth, today) {
    var a = ageOf(birth, today);
    return a !== null && a < 19;
  }
  function isoDate(p) {
    return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0');
  }
  function addDays(p, n) {
    var jd = A.jdFromYMD(p.y, p.m, p.d) + n;
    return A.ymdFromJD(jd);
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
    var rel = elemRelation(dayElem, STEM_ELEM[g.stem]);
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

    var luck = luckFor(saju, dateParts, g);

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
      message: godDesc(god),
      headline: godShort(god),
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

  /* 행운 숫자·색·시간 — 개발 명세서 11-6(2): 2시간 단위, 토는 축·진·미·술 */
  var BRANCH_HOURS = ['23:00~00:59', '01:00~02:59', '03:00~04:59', '05:00~06:59', '07:00~08:59', '09:00~10:59',
    '11:00~12:59', '13:00~14:59', '15:00~16:59', '17:00~18:59', '19:00~20:59', '21:00~22:59'];
  /* 오행별 지지: 목=인·묘, 화=사·오, 토=축·진·미·술, 금=신·유, 수=자·해 */
  var ELEM_BRANCHES = { 목: [2, 3], 화: [5, 6], 토: [1, 4, 7, 10], 금: [8, 9], 수: [0, 11] };

  function hourRangeOf(branch) {
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var start = (branch * 2 - 1 + 24) % 24;
    return pad(start) + ':00~' + pad((start + 1) % 24) + ':59';
  }

  function luckFor(saju, dateParts, ganji) {
    var dayElem = saju.dayMaster.elementIndex;
    var seed = hash(isoDate(dateParts) + 'luck' + dayElem);
    var rnd = seeded(seed);
    /* 나를 도와주는 오행: 용신이 있으면 용신, 없으면 인성 */
    var favorIdx = saju.yongsin ? ELEMENTS.indexOf(saju.yongsin.element) : resourceOf(dayElem);
    var bpool = ELEM_BRANCHES[ELEMENTS[favorIdx]] || ELEM_BRANCHES['목'];
    var branch = bpool[Math.floor(rnd() * bpool.length)];
    var g = ganji || dayGanji(dateParts);
    var range = hourRangeOf(branch);
    return {
      number: 1 + Math.floor(rnd() * 9),
      color: ELEMENTS[favorIdx],
      colorName: ELEMENTS[favorIdx],
      colorHex: ELEM_HEX[favorIdx],
      element: ELEMENTS[favorIdx],
      timeRange: range,
      timeBranch: A.BRANCHES[branch] + '시',
      timeStart: range.slice(0, 5),
      timeEnd: range.slice(6),
      branch: branch,
      todayBranch: g.branch,
      todayBranchName: A.BRANCHES[g.branch] + '시'
    };
  }

  /* ---------- 궁합 점수 v2 (개발 명세서 11-7) ---------- */
  var YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];

  function isGood(a, b) {
    if (a === b) return false;
    for (var i = 0; i < YUKHAP.length; i++) {
      var p = YUKHAP[i];
      if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) return true;
    }
    for (var j = 0; j < SAMHAP.length; j++) {
      var tr = SAMHAP[j];
      if (a !== b && tr.indexOf(a) >= 0 && tr.indexOf(b) >= 0) return true;
    }
    return false;
  }

  /* 계수는 관리자 설정(settings.scoreCoef)에서 조절할 수 있습니다. */
  var SCORE_CFG = { base: 48, stat: 0.28, iljin: 1.1, inyeon: 0.9, both: 14, one: 5, chung: -6, min: 40, max: 99 };

  function setScoreConfig(cfg) {
    if (!cfg) return SCORE_CFG;
    Object.keys(SCORE_CFG).forEach(function (k) {
      if (typeof cfg[k] === 'number' && isFinite(cfg[k])) SCORE_CFG[k] = cfg[k];
    });
    return SCORE_CFG;
  }

  function scoreV2(c, userDayBranch, idolDayBranch, todayBranch) {
    var cfg = SCORE_CFG;
    var stat = c.ilgan + c.ilji + c.ohaeng; /* 0~75 */
    var special = 0;
    var gu = isGood(todayBranch, userDayBranch);
    var gi = isGood(todayBranch, idolDayBranch);
    if (gu && gi) special = cfg.both; else if (gu || gi) special = cfg.one;
    if ((todayBranch - userDayBranch + 12) % 12 === 6) special += cfg.chung;
    var total = cfg.base + stat * cfg.stat + c.iljin * cfg.iljin + c.inyeon * cfg.inyeon + special;
    return {
      total: Math.round(Math.min(cfg.max, Math.max(cfg.min, total))),
      specialDay: gu && gi,
      specialOne: gu || gi
    };
  }

  /* ---------- 궁합 ---------- */
  var SCORE_MESSAGES = [
    { min: 95, key: 'saju.band.95', text: '이번 주 최고의 날입니다. 지금의 인연을 함부로 흘려보내지 마세요.' },
    { min: 88, key: 'saju.band.88', text: '손을 잡으면 서로의 부족한 부분이 정확히 채워지는 조합입니다.' },
    { min: 80, key: 'saju.band.80', text: '편안하게 오래 갈 수 있는 인연입니다. 서두르지 않아도 됩니다.' },
    { min: 70, key: 'saju.band.70', text: '노력이 필요한 만큼 보상도 확실한 관계입니다.' },
    { min: 60, key: 'saju.band.60', text: '끌림은 있지만 속도 조절이 필요합니다. 서로의 리듬을 존중하세요.' },
    { min: 0, key: 'saju.band.0', text: '지금은 타이밍이 아닙니다. 한 발짝 떨어져서 보면 다르게 보입니다.' }
  ];

  /* AI가 상상한 응원 메시지 — 팬 응원형. 아이돌 본인의 발언이 아닙니다. */
  var IDOL_MESSAGES = {
    high: [
      { key: 'saju.idolMsg.high1', t: '{idol}의 무대가 오늘 당신의 하루에 작은 힘이 되면 좋겠어요. 응원은 가볍게, 오래!' },
      { key: 'saju.idolMsg.high2', t: '오늘은 {idol}의 {elem} 기운과 당신의 기운이 잘 맞물려요. 좋아하는 곡 하나로 하루를 시작해 보세요.' },
      { key: 'saju.idolMsg.high3', t: '{group} 팬으로서 오늘 하루도 응원할게요. 무리하지 말고 챙겨 먹어요!' },
      { key: 'saju.idolMsg.high4', t: '당신의 사주에 {elem} 기운이 필요한 날이에요. {idol}의 무대를 보며 충전해 보세요.' }
    ],
    mid: [
      { key: 'saju.idolMsg.mid1', t: '{idol}의 노래로 기분을 정리해 보는 건 어때요. 오늘은 그 정도면 충분해요.' },
      { key: 'saju.idolMsg.mid2', t: '응원은 한 걸음 떨어져서도 충분히 따뜻해요. 오늘은 당신 하루를 먼저 챙겨요.' },
      { key: 'saju.idolMsg.mid3', t: '{group} 무대 소식 하나만 챙기고, 나머지는 당신의 하루에 써 보세요.' },
      { key: 'saju.idolMsg.mid4', t: '조금 어긋나는 날도 있어요. {elem} 기운을 채우는 음식이나 산책이 도움이 돼요.' }
    ],
    low: [
      { key: 'saju.idolMsg.low1', t: '오늘은 서로 다른 방향을 보고 있어요. 그게 나쁜 건 아니에요.' },
      { key: 'saju.idolMsg.low2', t: '당신의 하루가 먼저예요. {idol}은 응원해 줄 때 가장 빛나니까요.' },
      { key: 'saju.idolMsg.low3', t: '잠깐 쉬어 가는 날도 필요해요. 내일 다시 봐요.' },
      { key: 'saju.idolMsg.low4', t: '아쉬운 날도 있는 거지요. {elem} 기운이 필요한 날엔 따뜻한 차 한 잔 어때요?' }
    ]
  };

  function relationSentence(userSaju, idolSaju) {
    var ue = userSaju.dayMaster.element, ie = idolSaju.dayMaster.element;
    var ui = userSaju.dayMaster.elementIndex, ii = idolSaju.dayMaster.elementIndex;
    var rel = elemRelation(ui, ii);
    var U = elT(ue), I = elT(ie);
    var map = {
      '상생': Tr('saju.rel.sangsaeng', { ue: U, ie: I }, '당신의 ' + ue + ' 기운이 상대의 ' + ie + ' 기운을 키워 주는 사이예요. 당신이 먼저 움직일 때 관계가 부드러워집니다.'),
      '피생': Tr('saju.rel.pisaeng', { ue: U, ie: I }, '상대의 ' + ie + ' 기운이 당신의 ' + ue + ' 기운을 살려 주는 사이예요. 상대의 말 한마디에 힘이 나는 이유가 여기 있습니다.'),
      '비화': Tr('saju.rel.bihwa', { ue: U, ie: I }, '같은 ' + ue + ' 기운끼리 만났어요. 편하고 빠르게 가까워지지만, 서로 물러서지 않으면 부딪힙니다.'),
      '상극': Tr('saju.rel.sanggeuk', { ue: U, ie: I }, '당신의 ' + ue + ' 기운이 상대의 ' + ie + ' 기운을 누르는 사이예요. 주도권을 쥐기 쉬운 대신 상대가 지칠 수 있어요.'),
      '피극': Tr('saju.rel.pigeuk', { ue: U, ie: I }, '상대의 ' + ie + ' 기운이 당신의 ' + ue + ' 기운을 누르는 사이예요. 끌리면서도 자존심이 상하는 날이 있습니다.')
    };
    return { type: rel, text: map[rel] };
  }

  /* 특별한 날 판정: 육합(오늘↔상대 일지, 오늘↔내 일지) 또는 천간합(오늘 천간↔상대 일간) */
  function specialReasons(todayParts, userSaju, idolSaju) {
    var g = dayGanji(todayParts);
    var out = [];
    var ganji = (global.KPF && global.KPF.i18n && global.KPF.i18n.current && global.KPF.i18n.current() !== 'ko') ? (g.hanja || g.name) : g.name;
    if (isYukhap(g.branch, idolSaju.pillars.day.branch)) out.push(Tr('saju.special.1', { ganji: ganji }, '오늘 기운 ' + g.name + '일이 최애의 바닥 기운과 잘 맞물림'));
    if (isYukhap(g.branch, userSaju.pillars.day.branch)) out.push(Tr('saju.special.2', null, '오늘 기운이 당신의 바닥 기운과 잘 맞물림'));
    if (isCheonganHap(g.stem, idolSaju.pillars.day.stem)) out.push(Tr('saju.special.3', null, '오늘 천간이 최애의 일간과 천간합'));
    return out;
  }

  function compatibility(userSaju, idolSaju, dateParts, idol, opts) {
    opts = opts || {};
    var dg = dayGanji(dateParts);
    var ue = userSaju.dayMaster.elementIndex;
    var ie = idolSaju.dayMaster.elementIndex;

    /* 1. 일간 관계 (30) */
    var rel = elemRelation(ue, ie);
    var ilgan = { '상생': 29, '피생': 27, '비화': 22, '상극': 13, '피극': 10 }[rel];
    if (userSaju.dayMaster.yang !== idolSaju.dayMaster.yang) ilgan += 2;
    if (isCheonganHap(userSaju.dayMaster.stem, idolSaju.dayMaster.stem)) ilgan += 1;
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

    var structural = ilgan + ilji + ohaeng + inyeon; /* 0~85 */

    /* 궁합 점수 v2 — 개발 명세서 11-7 정확한 수식 (계수는 관리자 설정에서 조정) */
    var v2 = scoreV2({ ilgan: ilgan, ilji: ilji, ohaeng: ohaeng, iljin: iljin, inyeon: inyeon },
      userSaju.pillars.day.branch, idolSaju.pillars.day.branch, dg.branch);
    var total = v2.total;
    var isSpecial = v2.specialDay;
    var reasons = specialReasons(dateParts, userSaju, idolSaju);
    if (isSpecial && !reasons.length) reasons.push(Tr('saju.special.4', null, '오늘 일진이 두 사람의 일지와 모두 좋은 관계(육합·삼합)'));

    function curve(x) { return Math.round(clamp(66 + x * 30, 60, 99)); }
    var fate = curve(ilgan / 30 * 0.5 + ilji / 25 * 0.35 + inyeon / 10 * 0.15);
    var love = curve(ilgan / 30 * 0.45 + ohaeng / 20 * 0.25 + iljin / 15 * 0.3);
    var personality = curve(ilgan / 30 * 0.35 + ilji / 25 * 0.3 + ohaeng / 20 * 0.35);
    if (isSpecial) { fate = Math.max(fate, 93); love = Math.max(love, 92); }

    var band = SCORE_MESSAGES.filter(function (s) { return total >= s.min; })[0];
    var msgPool = total >= 85 ? IDOL_MESSAGES.high : total >= 70 ? IDOL_MESSAGES.mid : IDOL_MESSAGES.low;
    /* 아이돌별 제공 메시지(안전 문구로 정제된 것)가 있으면 사용 */
    var own = (idol && idol.messages && idol.messages.length) ? idol.messages : null;
    var rawMsg, msgKey = null;
    if (own) {
      var ownIdx = hash(seed + 'm' + (idol.id || '')) % own.length;
      rawMsg = own[ownIdx];
      msgKey = null; /* 아이돌별 문장은 사전 alias(원문)로 번역 */
    } else {
      var pick = msgPool[hash(seed + 'm') % msgPool.length];
      rawMsg = pick.t;
      msgKey = pick.key;
    }
    var msg = fillMsg(rawMsg, idol, idolSaju, msgKey);

    var rs = relationSentence(userSaju, idolSaju);
    var luck = luckFor(userSaju, dateParts, dg);

    return {
      date: isoDate(dateParts),
      total: total,
      ilgan: ilgan, ilji: ilji, ohaeng: ohaeng, iljin: iljin, inyeon: inyeon,
      structural: Math.round(structural / 85 * 100),
      fate: fate, love: love, personality: personality,
      relation: rs.type,
      relationText: rs.text,
      branchLabel: brel.label,
      branchType: brel.type,
      message: band ? Tr(band.key, null, band.text) : '',
      idolMessage: msg,
      special: { is: isSpecial, one: v2.specialOne, reasons: reasons, label: isSpecial ? Tr('match.badgeDestiny', null, '운명의 날!') : Tr('match.badgeGoodWeek', null, '이번 주 좋은 날') },
      luck: {
        number: 1 + ((total + dg.index) % 9),
        color: ELEM_COLOR[idolSaju.dayMaster.element],
        colorName: idolSaju.dayMaster.element,
        timeRange: luck.timeRange,
        timeBranch: luck.timeBranch
      },
      detail: buildDetail(userSaju, idolSaju, dg, { ilgan: ilgan, ilji: ilji, ohaeng: ohaeng, iljin: iljin, inyeon: inyeon, special: isSpecial })
    };
  }

  function fillMsg(tpl, idol, idolSaju, key) {
    var vars = {
      idol: (idol && idol.name) || Tr('dyn.biasFallback', null, '최애'),
      group: (idol && (idol.groupName || idol.group)) || Tr('dyn.groupFallback', null, '그룹'),
      elem: elT((idolSaju && idolSaju.dayMaster.element) || '토')
    };
    var out = String(tpl)
      .replace(/\{idol\}/g, vars.idol)
      .replace(/\{group\}/g, vars.group)
      .replace(/\{elem\}/g, vars.elem);
    /* 아이돌별 문장은 한국어 원문 자체를 사전 키로 씁니다. */
    var tr = Tr(key || String(tpl), vars, null);
    return tr || out;
  }

  /* 이번 주(오늘 포함 7일) 최고의 날 */
  function weekBest(userSaju, idolSaju, todayParts, idol) {
    var best = null;
    for (var i = 0; i < 7; i++) {
      var p = addDays(todayParts, i);
      var c = compatibility(userSaju, idolSaju, p, idol);
      if (!best || c.total > best.total) best = { date: isoDate(p), total: c.total, offset: i, special: c.special.is };
    }
    return best;
  }

  function buildDetail(userSaju, idolSaju, dg, comp) {
    var uElem = userSaju.dayMaster.element, iElem = idolSaju.dayMaster.element;
    var names = userSaju.counts.map(function (c, i) { return ELEMENTS[i] + ' ' + c; }).join(' · ');
    var iNames = idolSaju.counts.map(function (c, i) { return ELEMENTS[i] + ' ' + c; }).join(' · ');
    var lines = [];

    lines.push({
      title: Tr('saju.detail.t1', null, '일간(日干) 분석'),
      body: Tr('saju.detail.b1', {
        un: userSaju.dayMaster.name, uh: userSaju.dayMaster.hanja, ue: elT(uElem),
        in_: idolSaju.dayMaster.name, ih: idolSaju.dayMaster.hanja, ie: elT(iElem),
        score: comp.ilgan, rel: relationSentence(userSaju, idolSaju).text
      }, '당신의 일간은 ' + userSaju.dayMaster.name + '(' + userSaju.dayMaster.hanja + ') ' + uElem + '이고, 상대의 일간은 ' +
        idolSaju.dayMaster.name + '(' + idolSaju.dayMaster.hanja + ') ' + iElem + '입니다. ' +
        '일간 궁합 ' + comp.ilgan + '/30점 — ' + relationSentence(userSaju, idolSaju).text)
    });
    lines.push({
      title: Tr('saju.detail.t2', null, '지지(地支) 관계'),
      body: Tr('saju.detail.b2', {
        a: A.BRANCHES[userSaju.pillars.day.branch], b: A.BRANCHES[idolSaju.pillars.day.branch],
        label: branchRelation(userSaju.pillars.day.branch, idolSaju.pillars.day.branch).label,
        note: comp.ilji >= 20 ? Tr('saju.detail.b2.fast', null, '가까워지는 속도가 빠르고 대화가 잘 통하는 조합입니다.')
          : comp.ilji >= 14 ? Tr('saju.detail.b2.ok', null, '큰 마찰 없이 오래 갈 수 있습니다.')
            : Tr('saju.detail.b2.slow', null, '감정이 올라올 때 한 박자 쉬어 가면 좋습니다.')
      }, '두 사람의 일지는 ' + A.BRANCHES[userSaju.pillars.day.branch] + ' · ' + A.BRANCHES[idolSaju.pillars.day.branch] +
        ', ' + branchRelation(userSaju.pillars.day.branch, idolSaju.pillars.day.branch).label + ' 관계입니다. ' +
        (comp.ilji >= 20 ? '가까워지는 속도가 빠르고 대화가 잘 통하는 조합입니다.' : comp.ilji >= 14 ? '큰 마찰 없이 오래 갈 수 있습니다.' : '감정이 올라올 때 한 박자 쉬어 가면 좋습니다.'))
    });
    var fill = userSaju.lack.filter(function (e) {
      var idx = ELEMENTS.indexOf(e);
      return idolSaju.counts[idx] > 0;
    });
    var uLack = userSaju.lack.map(function (e) { return elT(e); }).join(' · ');
    var uFill = fill.map(function (e) { return elT(e); }).join(' · ');
    var lackText = !userSaju.lack.length
      ? Tr('saju.detail.b3.balanced', null, '오행이 비교적 고르게 퍼져 있어 상대의 기운을 유연하게 받아들입니다.')
      : (fill.length
        ? Tr('saju.detail.b3.fill', { lack: uLack, fill: uFill }, '내게 부족한 ' + userSaju.lack.join('·') + ' 기운 가운데 ' + fill.join('·') + ' 기운을 상대가 채워 줍니다.')
        : Tr('saju.detail.b3.same', { lack: uLack }, '내게 부족한 ' + userSaju.lack.join('·') + ' 기운이 상대에게도 약해, 서로 같은 자리에서 채워야 합니다.'));
    var namesT = userSaju.counts.map(function (c, i) { return elT(ELEMENTS[i]) + ' ' + c; }).join(' · ');
    var iNamesT = idolSaju.counts.map(function (c, i) { return elT(ELEMENTS[i]) + ' ' + c; }).join(' · ');
    lines.push({
      title: Tr('saju.detail.t3', null, '오행 분포와 보완'),
      body: Tr('saju.detail.b3', { mine: namesT, theirs: iNamesT, lack: lackText }, '내 오행: ' + names + ' / 상대 오행: ' + iNames + '. ' + lackText)
    });
    lines.push({
      title: Tr('saju.detail.t4', null, '오늘의 일진'),
      body: Tr('saju.detail.b4', {
        ganji: (global.KPF && global.KPF.i18n && global.KPF.i18n.current && global.KPF.i18n.current() !== 'ko') ? dg.hanja : dg.name,
        stem: elT(dg.stemElem), branch: elT(dg.branchElem), score: comp.iljin,
        note: comp.special
          ? Tr('saju.detail.b4.special', null, '오늘은 육합·천간합이 겹치는 특별한 날 — 먼저 말을 거는 쪽이 훨씬 유리합니다.')
          : comp.iljin >= 11 ? Tr('saju.detail.b4.good', null, '오늘은 먼저 대화를 시작하는 쪽이 유리합니다.')
            : comp.iljin >= 7 ? Tr('saju.detail.b4.ok', null, '무난한 하루, 무리한 고백은 피하세요.')
              : Tr('saju.detail.b4.low', null, '오늘은 감정적인 대화를 미루는 편이 좋습니다.')
      }, '오늘은 ' + dg.name + '(' + dg.hanja + ')일, 천간 ' + dg.stemElem + '·지지 ' + dg.branchElem +
        '의 기운입니다. 두 사람의 일간과 만나 ' + comp.iljin + '/15점의 오늘 기운을 만들었습니다. ' +
        (comp.special
          ? '오늘은 육합·천간합이 겹치는 특별한 날 — 먼저 말을 거는 쪽이 훨씬 유리합니다.'
          : comp.iljin >= 11 ? '오늘은 먼저 대화를 시작하는 쪽이 유리합니다.' : comp.iljin >= 7 ? '무난한 하루, 무리한 고백은 피하세요.' : '오늘은 감정적인 대화를 미루는 편이 좋습니다.'))
    });
    lines.push({
      title: Tr('saju.detail.t5', null, '인연 지수'),
      body: Tr('saju.detail.b5', {
        score: comp.inyeon,
        note: comp.inyeon >= 7 ? Tr('saju.detail.b5.high', null, '우연히 마주칠 확률이 높은 날입니다.')
          : comp.inyeon >= 4 ? Tr('saju.detail.b5.mid', null, '한 번쯤 인연이 닿을 수 있는 날입니다.')
            : Tr('saju.detail.b5.low', null, '오늘은 스쳐 지나갈 가능성이 큽니다.')
      }, '두 사람의 생년월일과 오늘 날짜로 계산한 인연 지수는 ' + comp.inyeon + '/10입니다. ' +
        (comp.inyeon >= 7 ? '우연히 마주칠 확률이 높은 날입니다.' : comp.inyeon >= 4 ? '한 번쯤 인연이 닿을 수 있는 날입니다.' : '오늘은 스쳐 지나갈 가능성이 큽니다.'))
    });
    if (userSaju.sinsal && userSaju.sinsal.length) {
      lines.push({
        title: Tr('saju.detail.t6', null, '내 신살(神煞)'),
        body: userSaju.sinsal.map(function (s) { return s.name + '(' + s.where.join(', ') + ')'; }).join(' · ') + ' — ' +
          Tr('dyn.sinsal.' + userSaju.sinsal[0].key + '.meaning', null, userSaju.sinsal[0].meaning)
      });
    }
    return lines;
  }

  /* ---------- 3인 궁합 ---------- */
  function threeWay(a, b, c, dateParts, idol) {
    var ab = compatibility(a, b, dateParts);
    var ac = idol ? compatibility(a, c, dateParts, idol) : compatibility(a, c, dateParts);
    var bc = compatibility(b, c, dateParts);
    var avg = (ab.total + ac.total + bc.total) / 3;
    var elements = [a, b, c].map(function (s) { return s.dayMaster.elementIndex; });
    var harmony = 0;
    var pairs = [[0, 1], [0, 2], [1, 2]];
    pairs.forEach(function (p) {
      var rel = elemRelation(elements[p[0]], elements[p[1]]);
      harmony += { '상생': 1, '피생': 0.9, '비화': 0.7, '상극': 0.3, '피극': 0.2 }[rel];
    });
    var total = Math.round(clamp(avg * 0.75 + (harmony / 3) * 100 * 0.25, 55, 98));
    return { total: total, ab: ab, ac: ac, bc: bc, harmony: Math.round(harmony / 3 * 100) };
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
      summary: Tr('dyn.yearSummary', { y: dateParts.y, ganji: ym.year.hanja || ym.year.name, name: (global.KPF.i18n && global.KPF.i18n.current && global.KPF.i18n.current() !== 'ko') ? saju.dayMaster.hanja : saju.dayMaster.name, god: godName(god), desc: godDesc(god) },
        dateParts.y + '년 ' + ym.year.name + '년은 ' + saju.dayMaster.name + ' 일간에게 ' +
        god + '의 기운이 들어오는 해입니다. ' + godDesc(god))
    };
  }

  function monthFortune(saju, dateParts) {
    var ym = yearMonthGanji(dateParts);
    var god = tenGodOf(saju, ym.month.stem);
    return {
      month: dateParts.m,
      ganji: ym.month,
      tenGod: god,
      summary: Tr('dyn.monthSummary', { m: dateParts.m, ganji: ym.month.name, god: god },
        dateParts.m + '월(' + ym.month.name + '월)은 ' + god + '의 달입니다. ' + godDesc(god))
    };
  }

  /* ---------- 섹션(연애운·재물운·직장운·결혼운·인연운) ---------- */
  var SAJU_TEXTS = {
    love: {
      title: Tr('saju.sec.love.title', null, '연애운'),
      key: 'love',
      body: function (s) {
        var dohwa = hasSal(s, 'dohwa'), hong = hasSal(s, 'hongyeom');
        var style = s.dayMaster.element === '목' ? Tr('saju.loveStyle.mok', null, '먼저 다가가 관계를 키우는 쪽')
          : s.dayMaster.element === '화' ? Tr('saju.loveStyle.hwa', null, '감정을 숨기지 못해 빠르게 달아오르는 쪽')
            : s.dayMaster.element === '토' ? Tr('saju.loveStyle.to', null, '천천히 믿음을 쌓는 쪽')
              : s.dayMaster.element === '금' ? Tr('saju.loveStyle.geum', null, '선을 긋고 확실할 때만 움직이는 쪽')
                : Tr('saju.loveStyle.su', null, '분위기를 읽고 흐름에 몸을 맡기는 쪽');
        var out = Tr('saju.sec.love.intro', { name: s.dayMaster.name, elem: elT(s.dayMaster.element), style: style },
          '일간 ' + s.dayMaster.name + ' ' + s.dayMaster.element + ' 기운의 연애 스타일은 ' + style + '입니다. ');
        if (dohwa) out += Tr('saju.sec.love.dohwa', null, '도화살이 있어 사람을 끄는 힘이 강하고, 팬덤·무대 같은 많은 사람 앞에서 매력이 배가됩니다. ');
        if (hong) out += Tr('saju.sec.love.hongyeom', null, '홍염살이 더해져 첫인상의 호감도가 높습니다. 다만 호감과 진심을 혼동하지 않는 것이 관건입니다. ');
        out += Tr('saju.sec.love.score', { n: salScore(s, 'love'), elem: elT(s.yongsin.element) },
          '연애운 점수 ' + salScore(s, 'love') + '점. 용신인 ' + s.yongsin.element + ' 기운을 채우는 자리(색·공간·사람)에서 인연이 잘 붙습니다.');
        return out;
      }
    },
    money: {
      title: Tr('saju.sec.money.title', null, '재물운'),
      key: 'money',
      body: function (s) {
        var jae = (s.tenGodCounts['정재'] || 0) + (s.tenGodCounts['편재'] || 0);
        var size = jae >= 3 ? Tr('saju.money.size.big', null, '재물의 그릇이 넓은 편')
          : jae === 0 ? Tr('saju.money.size.none', null, '재물이 사주에 직접 드러나지 않는 편')
            : Tr('saju.money.size.avg', null, '평균적인 편');
        var out = Tr('saju.sec.money.intro', { n: jae, size: size },
          '재성(財星)이 ' + jae + '개로 ' + size + '입니다. ');
        if (jae === 0) {
          out += Tr('saju.sec.money.none', null, '재성이 없으면 돈은 재능·표현(식상)을 통해 들어옵니다. 내 이름으로 만든 결과물이 수입이 되는 구조가 맞습니다. ');
        } else if ((s.tenGodCounts['편재'] || 0) > (s.tenGodCounts['정재'] || 0)) {
          out += Tr('saju.sec.money.pyeonjae', null, '편재가 강해 한 번에 크게 버는 흐름(사업·투자·플랫폼)에 유리하고, 대신 새는 돈을 막는 습관이 필요합니다. ');
        } else {
          out += Tr('saju.sec.money.jeongjae', null, '정재가 강해 꾸준한 월급·계약형 수입에 유리합니다. 급한 투자보다 쌓는 방식이 맞습니다. ');
        }
        out += Tr('saju.sec.money.score', { n: salScore(s, 'money'), elem: elT(s.yongsin.element) },
          ' 재물운 점수 ' + salScore(s, 'money') + '점. 용신 ' + s.yongsin.element + ' 기운이 있는 방향·업종에서 돈이 따라옵니다.');
        return out;
      }
    },
    work: {
      title: Tr('saju.sec.work.title', null, '직장운'),
      key: 'work',
      body: function (s) {
        var gwan = (s.tenGodCounts['정관'] || 0) + (s.tenGodCounts['편관'] || 0);
        var shape = gwan >= 3 ? Tr('saju.work.shape.org', null, '조직·규칙 안에서 인정받는 구조')
          : gwan === 0 ? Tr('saju.work.shape.free', null, '정해진 틀보다 자율성이 큰 일이 맞는 구조')
            : Tr('saju.work.shape.balance', null, '조직과 자유 사이에서 균형을 잡는 구조');
        var out = Tr('saju.sec.work.intro', { n: gwan, shape: shape }, '관성(官星)이 ' + gwan + '개로 ' + shape + '입니다. ');
        if ((s.tenGodCounts['정인'] || 0) + (s.tenGodCounts['편인'] || 0) >= 2) out += Tr('saju.sec.work.insung', null, '인성이 강해 배움·자격·문서로 커리어를 쌓는 길이 열려 있습니다. ');
        if (hasSal(s, 'yeokma')) out += Tr('saju.sec.work.yeokma', null, '역마살이 있어 이동·해외·출장이 많은 자리에서 운이 트입니다. ');
        out += Tr('saju.sec.work.score', { n: salScore(s, 'work') }, '직장운 점수 ' + salScore(s, 'work') + '점.');
        return out;
      }
    },
    marriage: {
      title: Tr('saju.sec.marriage.title', null, '결혼운'),
      key: 'marriage',
      body: function (s) {
        var db = s.pillars.day.branch;
        var spouse = branchRelation(db, db);
        var chung = [0, 6].indexOf(mod(db - 3, 12)) >= 0; /* 일지와 충 관계 지지가 원국에 있는지 간단 판정 */
        var out = Tr('saju.sec.marriage.intro', { branch: A.BRANCHES[db], hanja: A.BRANCHES_HANJA[db] },
          '배우자궁인 일지가 ' + A.BRANCHES[db] + '(' + A.BRANCHES_HANJA[db] + ')입니다. ');
        out += (s.dayMaster.yang ? Tr('saju.sec.marriage.yang', null, '양(陽)의 일간이라 관계에서 주도적으로 방향을 정하는 편입니다. ')
          : Tr('saju.sec.marriage.um', null, '음(陰)의 일간이라 상대의 감정을 먼저 읽는 편입니다. '));
        if (chung) out += Tr('saju.sec.marriage.chung', null, '일지에 충의 기운이 닿아 있어, 결혼 시기를 서두르기보다 서로의 생활 리듬을 맞춰 보는 것이 좋습니다. ');
        out += Tr('saju.sec.marriage.score', { n: salScore(s, 'marriage'), elem: elT(s.yongsin.element) },
          '결혼운 점수 ' + salScore(s, 'marriage') + '점. ' + s.yongsin.element + ' 기운이 강한 해에 인연이 구체화됩니다.');
        return out;
      }
    },
    destiny: {
      title: Tr('saju.sec.destiny.title', null, '인연운'),
      key: 'destiny',
      body: function (s) {
        var sal = s.sinsal.map(function (x) { return x.name; });
        var out = Tr('saju.sec.destiny.intro', { list: (sal.length ? sal.join(' · ') : Tr('saju.sec.destiny.noSal', null, '두드러진 신살 없음(담백한 인연형)')) },
          '인연을 부르는 신살: ' + (sal.length ? sal.join(' · ') : '두드러진 신살 없음(담백한 인연형)') + '. ');
        out += s.cheonganHaps.length
          ? Tr('saju.sec.destiny.hap', { n: s.cheonganHaps.length }, '천간합이 ' + s.cheonganHaps.length + '개 있어 한번 맺은 인연이 쉽게 끊기지 않습니다. ')
          : Tr('saju.sec.destiny.noHap', null, '천간합이 없어 인연이 가볍게 스쳐 가는 대신, 새 인연이 자주 들어옵니다. ');
        out += Tr('saju.sec.destiny.score', { n: salScore(s, 'destiny') }, '인연운 점수 ' + salScore(s, 'destiny') + '점.');
        return out;
      }
    },
    daeun: {
      title: Tr('saju.sec.daeun.title', null, '대운 흐름'),
      key: 'daeun',
      body: function (s) {
        var d = s.daeun;
        var best = d.list.slice().sort(function (a, b) { return b.score - a.score; })[0];
        var dir = d.forward ? Tr('saju.sec.daeun.forward', null, '순행(順行)') : Tr('saju.sec.daeun.backward', null, '역행(逆行)');
        return Tr('saju.sec.daeun.body', {
          dir: dir, start: d.startAge, a: best.age, b: best.ageEnd, ganji: best.ganjiHanja || best.ganji, god: godName(best.tenGod)
        }, dir + ' 대운, 만 ' + d.startAge + '세부터 10년 단위로 흐릅니다. ' +
          '가장 힘이 실리는 구간은 만 ' + best.age + '~' + best.ageEnd + '세(' + best.ganji + ' · ' + best.tenGod + '). ' +
          '지금 나이와 겹치는 대운의 십신을 보면 그 10년의 주제가 보입니다.');
      }
    }
  };

  function hasSal(s, key) {
    return s.sinsal.some(function (x) { return x.key === key; });
  }
  function salScore(s, key) {
    var seed = hash(key + '|' + s.pillars.day.stem + s.pillars.day.branch + s.pillars.month.branch + (s.dayMaster.element));
    var base = { love: 62, money: 60, work: 61, marriage: 58, destiny: 63 }[key];
    var bonus = s.sinsal.length * 4 + s.cheonganHaps.length * 3;
    return Math.round(clamp(base + seeded(seed)() * 24 + bonus, 45, 96));
  }

  var textOverride = null;
  function setTextOverride(o) { textOverride = o || null; }
  function buildSections(s) {
    return Object.keys(SAJU_TEXTS).map(function (key) {
      var def = SAJU_TEXTS[key];
      var ov = textOverride && textOverride[key];
      var score = key === 'daeun' ? null : salScore(s, key);
      var koBody = def.body(s);
      var vars = {
        score: score, el: elT(s.dayMaster.element), style: loveStyle(s),
        sal: (s.sinsal || []).map(function (x) { return sinsalName(x.key); }).join(' · '),
        best: bestDaeun(s), dir: s.daeun.forward ? Tr('dyn.saju.forward', null, '순행') : Tr('dyn.saju.backward', null, '역행'),
        startAge: s.daeun.startAge
      };
      return {
        key: key,
        title: (ov && ov.title) || Tr('dyn.section.' + key + '.title', null, def.title),
        body: (ov && ov.body) || Tr('dyn.section.' + key + '.body', vars, koBody),
        score: score
      };
    });
  }
  function loveStyle(s) {
    var map = { '목': 'wood', '화': 'fire', '토': 'earth', '금': 'metal', '수': 'water' };
    return Tr('dyn.section.love.style.' + (map[s.dayMaster.element] || 'earth'), null, '');
  }
  function bestDaeun(s) {
    var d = s.daeun;
    var best = d.list.slice().sort(function (a, b) { return b.score - a.score; })[0] || {};
    return (best.age !== undefined ? best.age + '~' + best.ageEnd + '(' + best.ganji + ' · ' + best.tenGod + ')' : '');
  }

  global.KPF = global.KPF || {};
  global.KPF.saju = {
    ELEMENTS: ELEMENTS, ELEMENTS_HANJA: ELEMENTS_HANJA, ELEM_COLOR: ELEM_COLOR, ELEM_HEX: ELEM_HEX,
    TEN_GODS: TEN_GODS, STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM,
    SINSAL_DEF: SINSAL_DEF, BRANCH_HOURS: BRANCH_HOURS, ELEM_BRANCHES: ELEM_BRANCHES, SAJU_TEXTS: SAJU_TEXTS,
    scoreV2: scoreV2, isGood: isGood, setScoreConfig: setScoreConfig, SCORE_CFG: SCORE_CFG,
    todayKST: todayKST, ageOf: ageOf, isMinor: isMinor, hourRangeOf: hourRangeOf,
    analyze: analyze, fortune: fortune, compatibility: compatibility, threeWay: threeWay, weekBest: weekBest,
    yearFortune: yearFortune, monthFortune: monthFortune,
    dayGanji: dayGanji, yearMonthGanji: yearMonthGanji,
    parseDate: parseDate, todayParts: todayParts, isoDate: isoDate, addDays: addDays,
    elemRelation: elemRelation, branchRelation: branchRelation, tenGodOf: tenGodOf,
    isCheonganHap: isCheonganHap, isYukhap: isYukhap, specialReasons: specialReasons, elName: elT, godName: godName, godDesc: godDesc, godShort: godShort, sinsalName: sinsalName,
    luckFor: luckFor, hash: hash, seeded: seeded, clamp: clamp,
    setTextOverride: setTextOverride, resourceOf: resourceOf, outputOf: outputOf, wealthOf: wealthOf, officerOf: officerOf,
    godDesc: godDesc, godShort: godShort, godName: godName, sinsalName: sinsalName, strengthText: strengthText, elT: elT,
    loveStyle: loveStyle, Tr: Tr
  };
})(typeof window !== 'undefined' ? window : globalThis);
