/*!
 * KPF Message Engine — 오늘의 운세 문장 조합 엔진
 *
 * 입력: { dateKey, sajuKey, god, level, cat, biasName, groupName, lucky:{time,color,number}, recentIds }
 * 출력: { headline, good, caution, action, why, ids, level, cat }
 *
 * 규칙
 *  - 같은 날 · 같은 사용자 → 항상 같은 문장 (seed = sajuKey|dateKey|cat)
 *  - 최근 14일 안에 본 문장 id/text는 회피 (store.settings.fortuneSeen)
 *  - 조건에 맞는 문장이 없으면 같은 조건의 다른 강도 → 기본 문장 → 원문 키 순으로 폴백
 *  - 문장 다중 언어: data/messages/{lang}/fortune.json 이 있으면 우선, 없으면 ko
 */
(function (global) {
  'use strict';

  var DATA = null;
  var LOADING = null;
  var LANG = 'ko';
  var RECENT_DAYS = 14;
  var CATS = ['total', 'love', 'study', 'work', 'money', 'social', 'health', 'fandom'];

  function seed() { return global.KPF.seed; }
  function store() { return global.KPF.store; }
  function hash(s) { var S = seed(); return S ? S.hash(s) : 0; }

  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function load(lang) {
    var target = lang || LANG;
    if (DATA && DATA.lang === target) return Promise.resolve(DATA);
    if (LOADING) return LOADING;
    LOADING = fetchJSON('data/messages/' + target + '/fortune.json')
      .catch(function () {
        /* 번역 데이터가 없으면 한국어 → 기본 문장 폴백 */
        if (target !== 'ko') return fetchJSON('data/messages/ko/fortune.json');
        return { version: 1, lang: 'ko', fragments: { headline: [], category: [], tip: [], fandom: [] }, events: [] };
      })
      .then(function (d) {
        DATA = d;
        DATA.lang = d.lang || target;
        LANG = DATA.lang;
        LOADING = null;
        return DATA;
      });
    return LOADING;
  }

  function todayKey(offset) {
    var S = seed();
    if (S && S.todayKey) return S.todayKey(undefined, offset);
    return new Date().toISOString().slice(0, 10);
  }

  /* ---------- 최근 본 문장 (14일) ---------- */
  function seenMap() {
    var S = store();
    if (!S) return {};
    var m = S.setting('fortuneSeen') || {};
    return m && typeof m === 'object' ? m : {};
  }

  function recent(dateKey) {
    var key = dateKey || todayKey();
    var S = seed();
    var map = seenMap();
    var ids = [];
    var texts = [];
    Object.keys(map).forEach(function (d) {
      if (d >= key) return;
      var diff = S && S.dayParts ? (new Date(key) - new Date(d)) / 86400000 : 99;
      if (diff > RECENT_DAYS) return;
      (map[d] || []).forEach(function (x) { if (x) ids.push(String(x)); });
    });
    return { ids: ids, texts: texts };
  }

  function remember(items, dateKey) {
    var S = store();
    if (!S) return;
    var key = dateKey || todayKey();
    var map = S.setting('fortuneSeen') || {};
    if (!map || typeof map !== 'object') map = {};
    map[key] = Array.isArray(items) ? items.slice(0, 160) : [];
    /* 30일 이전 기록은 정리 */
    Object.keys(map).forEach(function (d) {
      if (d < todayKey(-30)) delete map[d];
    });
    S.setSetting('fortuneSeen', map);
  }

  /* ---------- 조각 선택 ---------- */
  function fragmentList(kind) {
    return (DATA && DATA.fragments && DATA.fragments[kind]) || [];
  }

  function filter(kind, pred) {
    return fragmentList(kind).filter(pred);
  }

  function choose(list, seedStr, avoidIds) {
    var S = seed();
    if (!list.length) return null;
    if (S && S.pick) return S.pick(list, seedStr, { avoidIds: avoidIds || [] });
    return list[hash(seedStr) % list.length];
  }

  function fill(text, vars) {
    return String(text || '').replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined ? String(vars[k]) : m;
    });
  }

  function levelOf(score) {
    if (score >= 80) return 'good';
    if (score >= 70) return 'neutral';
    return 'caution';
  }

  function weatherOf(score) {
    if (score >= 86) return { icon: '☀️', key: 'fortune.weather.best', word: '최고', grade: 5 };
    if (score >= 79) return { icon: '🌤️', key: 'fortune.weather.good', word: '좋음', grade: 4 };
    if (score >= 71) return { icon: '⛅', key: 'fortune.weather.ok', word: '무난', grade: 3 };
    if (score >= 63) return { icon: '🌧️', key: 'fortune.weather.caution', word: '주의', grade: 2 };
    return { icon: '🌩️', key: 'fortune.weather.rest', word: '휴식', grade: 1 };
  }

  /* 쉬운 말 '왜 그럴까?' 설명 — 원래 용어는 여기서만 */
  var EASY_REL = {
    '상생': '오늘 기운이 내 편에서 힘을 보태는 흐름이에요',
    '피생': '오늘 기운이 나를 도와주는 쪽으로 들어와요',
    '비화': '오늘 기운이 나와 같은 결이라 편하게 갈 수 있어요',
    '상극': '오늘 기운과 내 결이 달라 부딪히기 쉬워요',
    '피극': '오늘 기운이 나를 누르는 느낌이 들어요'
  };

  function whyText(opts) {
    var god = opts.god || '';
    var rel = opts.relation || '';
    var dayElem = opts.dayElement || '';
    var todayElem = opts.todayElement || '';
    var tg = (global.KPF.saju && global.KPF.saju.TEN_GODS && global.KPF.saju.TEN_GODS[god]) || null;
    var parts = [];
    if (tg) parts.push(tg.desc);
    if (EASY_REL[rel]) parts.push(EASY_REL[rel] + '.');
    if (dayElem && todayElem) {
      parts.push('나의 기본 타입은 ' + dayElem + ' 기운, 오늘의 기운은 ' + todayElem + ' 기운이에요.');
    }
    parts.push('사주에서는 오늘의 기운(일진)과 나의 기본 타입(일간)이 만드는 관계를 ‘십신(十神)’으로 읽어요. 지금은 ' + (god || '기운') + ' 자리에 해당해요.');
    return parts.join(' ');
  }

  /**
   * @param {{dateKey?:string, sajuKey?:string, god?:string, level?:string, score?:number, cat:string,
   *          biasName?:string, groupName?:string, lucky?:object, relation?:string, dayElement?:string,
   *          todayElement?:string, recentIds?:string[]}} opts
   */
  function generate(opts) {
    opts = opts || {};
    var cat = opts.cat || 'total';
    var dateKey = opts.dateKey || todayKey();
    var god = opts.god || '*';
    var level = opts.level || levelOf(opts.score === undefined ? 75 : opts.score);
    var sajuKey = opts.sajuKey || 'guest';
    var avoid = (opts.recentIds || []).slice();
    var vars = {
      biasName: opts.biasName || '최애',
      groupName: opts.groupName || '최애 그룹',
      luckyTime: (opts.lucky && opts.lucky.timeRange) || '오후 3시',
      luckyColor: (opts.lucky && opts.lucky.color) || '하늘색',
      luckyNumber: (opts.lucky && opts.lucky.number) || 7
    };
    var ids = [];
    var baseSeed = dateKey + '|' + sajuKey + '|' + cat + '|';

    function pickFrag(kind, pred, seedStr) {
      var pool = filter(kind, pred);
      if (!pool.length) return null;
      var hit = choose(pool, seedStr, avoid);
      if (!hit) return null;
      avoid.push(String(hit.id));
      ids.push(String(hit.id));
      return hit;
    }

    /* 헤드라인: 하루에 하나를 모든 탭이 함께 씁니다(중복 회피를 지키기 위해). */
    var head = null;
    if (!opts.headline) {
      head = pickFrag('headline', function (f) { return f.god === god && f.level === level; }, baseSeed + 'h')
        || pickFrag('headline', function (f) { return f.god === god; }, baseSeed + 'h2')
        || pickFrag('headline', function () { return true; }, baseSeed + 'h3');
    }

    /* 좋은 것: 같은 카테고리의 good 문장 */
    var good = pickFrag('category', function (f) { return f.cat === cat && f.level === 'good'; }, baseSeed + 'good')
      || pickFrag('category', function (f) { return f.level === 'good'; }, baseSeed + 'good2');

    /* 조심할 것: 같은 카테고리의 caution 문장 */
    var caution = pickFrag('category', function (f) { return f.cat === cat && f.level === 'caution'; }, baseSeed + 'caution')
      || pickFrag('category', function (f) { return f.level === 'caution'; }, baseSeed + 'caution2');

    /* 추천 행동: 같은 카테고리 팁 */
    var action = pickFrag('tip', function (f) { return f.cat === cat; }, baseSeed + 'tip')
      || pickFrag('tip', function () { return true; }, baseSeed + 'tip2');

    var fandom = cat === 'fandom'
      ? pickFrag('fandom', function () { return true; }, baseSeed + 'f')
      : null;

    return {
      cat: cat,
      level: level,
      headline: opts.headline || fill(head ? head.text : '오늘도 나의 속도로 가 보세요.', vars),
      good: fill(good ? good.text : '작은 시작이 잘 풀려요.', vars),
      caution: fill(caution ? caution.text : '한 번 더 확인하면 좋아요.', vars),
      action: fill(action ? action.text : '{luckyTime}에 물 한 잔 마셔요.', vars),
      fandom: fandom ? fill(fandom.text, vars) : '',
      why: whyText(opts),
      ids: ids
    };
  }

  /* 8개 카테고리 한 번에 (탭용) */
  function generateAll(common) {
    common = common || {};
    var recentIds = common.recentIds || recent(common.dateKey).ids;
    var head = null;
    return CATS.map(function (cat) {
      var o = Object.assign({}, common, { cat: cat, recentIds: recentIds.slice() });
      if (head) o.headline = head;
      var out = generate(o);
      if (!head) head = out.headline;
      return out;
    });
  }

  function activeEvents(dateKey) {
    var k = dateKey || todayKey();
    return (DATA && DATA.events ? DATA.events : []).filter(function (e) {
      return (!e.from || k >= e.from) && (!e.to || k <= e.to);
    }).sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
  }

  global.KPF = global.KPF || {};
  global.KPF.messages = {
    CATS: CATS,
    load: load, ready: function () { return load(); },
    data: function () { return DATA; },
    generate: generate, generateAll: generateAll,
    recent: recent, remember: remember,
    levelOf: levelOf, weatherOf: weatherOf, todayKey: todayKey,
    activeEvents: activeEvents, whyText: whyText
  };
})(typeof window !== 'undefined' ? window : globalThis);
