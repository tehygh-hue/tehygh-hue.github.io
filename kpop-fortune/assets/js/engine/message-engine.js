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
  var FALLBACKS = [];        /* 문장 단위 폴백용 (en → ko) */
  var TAROT = {};            /* lang -> {cards:{id:{name,up,rev,advice}}} */
  var TAROT_LOADING = {};

  function seed() { return global.KPF.seed; }
  function store() { return global.KPF.store; }
  function hash(s) { var S = seed(); return S ? S.hash(s) : 0; }

  /* 사전(i18n)에 있으면 그 언어 문장, 없으면 코드의 한국어 원문 */
  function T(key, vars, ko) {
    var I = global.KPF && global.KPF.i18n;
    if (!I) return ko;
    try { return I.tr(key, vars, ko); } catch (e) { return ko; }
  }

  function i18nLang() {
    return (global.KPF && global.KPF.i18n && global.KPF.i18n.current) ? global.KPF.i18n.current() : 'ko';
  }

  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  /* 실제로 존재하는 번역 폴더 목록 (없는 언어를 fetch 해 404를 내지 않기 위함) */
  var INDEX = null;
  function loadIndex() {
    if (INDEX) return Promise.resolve(INDEX);
    return fetchJSON('data/messages/index.json').then(function (d) {
      INDEX = { fortune: (d && d.fortune) || ['ko'], tarot: (d && d.tarot) || [] };
      return INDEX;
    }).catch(function () {
      INDEX = { fortune: ['ko'], tarot: [] };
      return INDEX;
    });
  }

  /* 체인: 대상 언어 → en → ko (index.json 에 있는 언어만) */
  function chainFor(lang, kind) {
    var avail = INDEX ? (INDEX[kind || 'fortune'] || []) : null;
    var out = [lang];
    if (lang !== 'en') out.push('en');
    if (lang !== 'ko') out.push('ko');
    if (avail) out = out.filter(function (l) { return avail.indexOf(l) >= 0; });
    return out;
  }

  function load(lang) {
    var target = lang || i18nLang() || 'ko';
    if (DATA && DATA.lang === target) return Promise.resolve(DATA);
    if (LOADING) return LOADING;
    LOADING = loadIndex().then(function () {
      var chain = chainFor(target, 'fortune');
      if (!chain.length) chain = ['ko'];
      return Promise.all(chain.map(function (l) {
        return fetchJSON('data/messages/' + l + '/fortune.json').catch(function () { return null; });
      })).then(function (list) {
      var byLang = {};
      chain.forEach(function (l, i) { if (list[i]) { list[i].lang = list[i].lang || l; byLang[l] = list[i]; } });
      var primary = byLang[target] || byLang.en || byLang.ko || {
        version: 1, lang: target, fragments: { headline: [], category: [], tip: [], fandom: [] }, events: []
      };
      FALLBACKS = chain.filter(function (l) { return l !== target && byLang[l]; }).map(function (l) { return byLang[l]; });
      DATA = primary;
      DATA.lang = target;
      LANG = target;
      LOADING = null;
      return DATA;
      });
    });
    return LOADING;
  }

  /* 타로 해석 번역 팩 (data/messages/{lang}/tarot.json) */
  function loadTarot(lang) {
    var target = lang || i18nLang() || 'ko';
    if (TAROT[target]) return Promise.resolve(TAROT[target]);
    if (TAROT_LOADING[target]) return TAROT_LOADING[target];
    TAROT_LOADING[target] = loadIndex().then(function () {
      var chain = chainFor(target, 'tarot');
      if (!chain.length) chain = ['en'];
      return Promise.all(chain.map(function (l) {
        return fetchJSON('data/messages/' + l + '/tarot.json').catch(function () { return null; });
      })).then(function (list) {
      var cards = {};
      /* 우선순위: 뒤에서부터(ko) 깔고 앞(대상 언어)으로 덮어쓰기 */
      for (var i = list.length - 1; i >= 0; i--) {
        var pack = list[i];
        if (!pack || !pack.cards) continue;
        Object.keys(pack.cards).forEach(function (id) {
          var prev = cards[id] || {};
          cards[id] = {
            name: pack.cards[id].name || prev.name || '',
            up: pack.cards[id].up || pack.cards[id].upright || prev.up || '',
            rev: pack.cards[id].rev || pack.cards[id].reversed || prev.rev || '',
            advice: pack.cards[id].advice || prev.advice || ''
          };
        });
      }
      var spreads = {}, kw = {}, ui = {};
      for (var j = list.length - 1; j >= 0; j--) {
        var pk = list[j];
        if (!pk) continue;
        if (pk.spreads) Object.keys(pk.spreads).forEach(function (k) { spreads[k] = pk.spreads[k]; });
        if (pk.kw) Object.keys(pk.kw).forEach(function (k) { kw[k] = pk.kw[k]; });
        if (pk.ui) Object.keys(pk.ui).forEach(function (k) { ui[k] = pk.ui[k]; });
      }
      TAROT[target] = { lang: target, cards: cards, spreads: spreads, kw: kw, ui: ui };
      return TAROT[target];
      });
    });
    return TAROT_LOADING[target];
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
    var own = fragmentList(kind).filter(pred);
    if (own.length) return own;
    /* 문장 단위 폴백: en → ko */
    for (var i = 0; i < FALLBACKS.length; i++) {
      var list = (FALLBACKS[i].fragments && FALLBACKS[i].fragments[kind]) || [];
      var hit = list.filter(pred);
      if (hit.length) return hit;
    }
    return [];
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
    if (score >= 86) return { icon: '☀️', key: 'fortune.weather.best', grade: 5 };
    if (score >= 79) return { icon: '🌤️', key: 'fortune.weather.good', grade: 4 };
    if (score >= 71) return { icon: '⛅', key: 'fortune.weather.ok', grade: 3 };
    if (score >= 63) return { icon: '🌧️', key: 'fortune.weather.caution', grade: 2 };
    return { icon: '🌩️', key: 'fortune.weather.rest', grade: 1 };
  }

  /* 쉬운 말 '왜 그럴까?' 설명 — 원래 용어는 여기서만 */
  var EASY_REL = {
    '상생': { ko: '오늘 기운이 내 편에서 힘을 보태는 흐름이에요', key: 'dyn.rel.sangsaeng' },
    '피생': { ko: '오늘 기운이 나를 도와주는 쪽으로 들어와요', key: 'dyn.rel.pisaeng' },
    '비화': { ko: '오늘 기운이 나와 같은 결이라 편하게 갈 수 있어요', key: 'dyn.rel.bihwa' },
    '상극': { ko: '오늘 기운과 내 결이 달라 부딪히기 쉬워요', key: 'dyn.rel.sanggeuk' },
    '피극': { ko: '오늘 기운이 나를 누르는 느낌이 들어요', key: 'dyn.rel.pigeuk' }
  };

  /* 십신 이름 — 다른 언어 표기 */
  function godName(god) {
    return T('dyn.god.' + god + '.name', null, god);
  }

  function whyText(opts) {
    var god = opts.god || '';
    var rel = opts.relation || '';
    var dayElem = opts.dayElement || '';
    var todayElem = opts.todayElement || '';
    var tg = (global.KPF.saju && global.KPF.saju.TEN_GODS && global.KPF.saju.TEN_GODS[god]) || null;
    var parts = [];
    if (tg) parts.push(T('dyn.god.' + god + '.desc', null, tg.desc));
    if (EASY_REL[rel]) parts.push(T(EASY_REL[rel].key, null, EASY_REL[rel].ko) + '.');
    if (dayElem && todayElem) {
      parts.push(T('dyn.why.dayType', { day: elem(dayElem), today: elem(todayElem) },
        '나의 기본 타입은 ' + dayElem + ' 기운, 오늘의 기운은 ' + todayElem + ' 기운이에요.'));
    }
    parts.push(T('dyn.why.explain', { god: godName(god) },
      '사주에서는 오늘의 기운(일진)과 나의 기본 타입(일간)이 만드는 관계를 ‘십신(十神)’으로 읽어요. 지금은 ' + (god || '기운') + ' 자리에 해당해요.'));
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
      headline: opts.headline || fill(head ? head.text : T('dyn.gen.headline', null, '오늘도 나의 속도로 가 보세요.'), vars),
      good: fill(good ? good.text : T('dyn.gen.good', null, '작은 시작이 잘 풀려요.'), vars),
      caution: fill(caution ? caution.text : T('dyn.gen.caution', null, '한 번 더 확인하면 좋아요.'), vars),
      action: fill(action ? action.text : T('dyn.gen.action', null, '{luckyTime}에 물 한 잔 마셔요.'), vars),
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
    var all = (DATA && DATA.events ? DATA.events : []).slice();
    FALLBACKS.forEach(function (d) { (d.events || []).forEach(function (e) { all.push(e); }); });
    return all.filter(function (e) {
      return (!e.from || k >= e.from) && (!e.to || k <= e.to);
    }).sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
  }

  /* 타로 카드 해석 (테마별 → 카드 기본 → 번역 팩 순) */
  function cardText(card, themeKey, reversed) {
    if (!card) return { name: '', text: '', advice: '' };
    var langNow = i18nLang();
    var pack = langNow === 'ko' ? null : (TAROT[langNow] || TAROT.en || null);
    var tr = pack && pack.cards ? pack.cards[card.id] : null;
    var name = (tr && tr.name) || (langNow === 'ko' ? card.name : (card.en || card.name));
    var theme = card.themes && themeKey ? card.themes[themeKey] : null;
    var text = tr ? (reversed ? tr.rev : tr.up) : '';
    /* 마이너 카드는 조합 엔진이 문장을 만듭니다. 번역이 없을 때 한국어로 떨어지지 않게 막습니다. */
    if (!text && !(langNow !== 'ko' && card.arcana === 'minor')) {
      text = theme ? (reversed ? theme.reversed : theme.upright) : (reversed ? card.reversed : card.upright);
    }
    var advice = (tr && tr.advice) || card.advice;
    return { name: name, text: text, advice: advice };
  }

  /* 스프레드 이름·설명·포지션 번역 (없으면 한국어 원문) */
  function spreadText(sp) {
    if (!sp) return { name: '', desc: '', positions: [], intro: '', closing: '' };
    var langNow = i18nLang();
    var pack = langNow === 'ko' ? null : (TAROT[langNow] || TAROT.en || null);
    var tr = pack && pack.spreads ? pack.spreads[sp.id] : null;
    return {
      name: (tr && tr.name) || sp.name,
      desc: (tr && tr.desc) || sp.desc,
      positions: (tr && tr.positions && tr.positions.length ? tr.positions : sp.positions) || [],
      intro: (tr && tr.intro) || sp.intro,
      closing: (tr && tr.closing) || sp.closing
    };
  }

  /* 타로 화면 UI 문구 — {n} 등 치환 */
  var UI_KO = {
    starsOwned: '보유 별 {n}개',
    quotaEmpty: '오늘 무료 사용 완료 · 추가 뽑기 별 {cost}개 또는 리워드 광고(오늘 {ad}회 남음)',
    cardCount: '카드 장수', count1: '1장 (간단)', count3: '3장 (상세)',
    shuffleNote: '카드는 무작위로 섞이며, 정·역방향도 함께 뽑힙니다.',
    idolPick: '궁합을 볼 아이돌 (해석에 이름·오행·일간이 반영됩니다)',
    extraTitle: '추가 뽑기',
    extraBody: '오늘의 무료 뽑기를 사용했어요. 별 {cost}개로 한 번 더 뽑을까요?',
    extraUseStars: '별 {cost}개 사용하고 뽑기', extraWatchAd: '광고 보고 뽑기 (오늘 {n}회)',
    usedStars: '별 {n}개를 사용했어요', noStars: '별이 부족합니다',
    doneTitle: '오늘의 타로는 여기까지', doneBody: '무료 뽑기는 하루 1장입니다. 내일 다시 만나요.',
    goEarn: '별 모으러 가기', adTitle: '리워드 광고 (데모)', adWatching: '광고 시청 중…',
    adDone: '리워드 광고 완료 · 1회 추가', adLimit: '오늘 광고 시청 한도를 넘었어요',
    questionLabel: '질문 (선택)', holdLabel: '길게 눌러 섞기',
    holdHint: '1.2초 이상 누르면 카드가 섞여요.', shuffling: '섞는 중…',
    holdMore: '조금 더 길게(1.2초 이상) 눌러 주세요.', cardN: '카드 {n}',
    slotEmpty: '카드를 놓아 주세요', slotReady: '카드가 자리에 놓였어요',
    copyOk: '결과를 복사했어요', copyFail: '복사를 지원하지 않는 브라우저입니다',
    shareReward: '공유 보상 · 별 +{n}', photoTitle: '포토카드',
    photoFail: '공유 카드 엔진을 불러오지 못했어요. 결과 복사를 이용해 주세요.',
    sumAllUp: '모두 정방향으로 흐름이 열려 있어요.',
    sumAllRev: '모두 역방향이라 지금은 안으로 정리할 시간이에요.',
    sumMixed: '정·역이 섞여 있어 방향을 정하는 게 중요해요.',
    sumStart: '{name}{rev}으로 시작하는 흐름이에요. {tone} {el}',
    elStrong: '{el} 기운이 강하게 드러나요.', biasBasis: '기준',
    relUp: '서로 돕는', relGives: '도움을 주는', relSame: '같은 결',
    relClash: '부딪히는', relPress: '누르는',
    baseType: '{name}의 기본 타입은 {el} 기운입니다.',
    pairLine: '{name}은 {a} 기운, 나는 {b} 기운 — 두 기운은 {rel} 사이입니다.',
    cardFlow: '{name}의 {el} 기운과 이 카드의 {cel} 기운은 {rel} 사이입니다.',
    toneIn: '지금은 그 기운을 안으로 모으는 시기예요.',
    toneOut: '지금 그 기운이 밖으로 잘 나오는 시기예요.',
    backToTopics: '← 주제 다시 고르기',
    pickAll: '카드를 모두 골라 주세요',
    revTag: ' (역)',
    pickDone: '카드를 모두 골랐어요. 슬롯의 카드를 눌러 뒤집어 보세요.',
    revealBtn: '카드 뒤집기 →',
    pickFirst: '카드를 먼저 골라 주세요'
  };

  /* 오행 이름 — 언어별 표기 */
  var ELEM = {
    ko: { 목: '목', 화: '화', 토: '토', 금: '금', 수: '수', 공기: '공기', 불: '불', 물: '물', 땅: '땅', 정신: '정신' },
    en: { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water', 공기: 'air', 불: 'fire', 물: 'water', 땅: 'earth', 정신: 'spirit' },
    ja: { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水', 공기: '風', 불: '火', 물: '水', 땅: '土', 정신: '精神' },
    'zh-Hans': { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水', 공기: '风', 불: '火', 물: '水', 땅: '土', 정신: '精神' },
    'zh-Hant': { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水', 공기: '風', 불: '火', 물: '水', 땅: '土', 정신: '精神' },
    es: { 목: 'madera', 화: 'fuego', 토: 'tierra', 금: 'metal', 수: 'agua', 공기: 'aire', 불: 'fuego', 물: 'agua', 땅: 'tierra', 정신: 'espíritu' },
    id: { 목: 'kayu', 화: 'api', 토: 'tanah', 금: 'logam', 수: 'air', 공기: 'udara', 불: 'api', 물: 'air', 땅: 'tanah', 정신: 'jiwa' },
    th: { 목: 'ไม้', 화: 'ไฟ', 토: 'ดิน', 금: 'ทอง', 수: 'น้ำ', 공기: 'ลม', 불: 'ไฟ', 물: 'น้ำ', 땅: 'ดิน', 정신: 'จิต' },
    vi: { 목: 'mộc', 화: 'hỏa', 토: 'thổ', 금: 'kim', 수: 'thủy', 공기: 'khí', 불: 'hỏa', 물: 'thủy', 땅: 'thổ', 정신: 'tinh thần' },
    'pt-BR': { 목: 'madeira', 화: 'fogo', 토: 'terra', 금: 'metal', 수: 'água', 공기: 'ar', 불: 'fogo', 물: 'água', 땅: 'terra', 정신: 'espírito' },
    ar: { 목: 'الخشب', 화: 'النار', 토: 'التراب', 금: 'المعدن', 수: 'الماء', 공기: 'الهواء', 불: 'النار', 물: 'الماء', 땅: 'التراب', 정신: 'الروح' }
  };

  function elem(name) {
    var l = i18nLang();
    return (ELEM[l] && ELEM[l][name]) || name || '';
  }

  function ui(key, vars) {
    var langNow = i18nLang();
    var pack = langNow === 'ko' ? null : (TAROT[langNow] || TAROT.en || null);
    var raw = (pack && pack.ui && pack.ui[key]) || UI_KO[key] || key;
    return fill(raw, vars || {});
  }

  /* 타로 키워드(한국어) → 현재 언어 (사전에 없으면 원문) */
  function kw(word) {
    if (!word) return '';
    var langNow = i18nLang();
    if (langNow === 'ko') return word;
    var pack = TAROT[langNow] || TAROT.en || null;
    return (pack && pack.kw && pack.kw[word]) || word;
  }

  function ready(lang) {
    var l = lang || i18nLang();
    return Promise.all([load(l), loadTarot(l)]).then(function () { return DATA; });
  }

  global.KPF = global.KPF || {};
  global.KPF.messages = {
    CATS: CATS,
    load: load, loadTarot: loadTarot, ready: ready,
    data: function () { return DATA; },
    generate: generate, generateAll: generateAll,
    cardText: cardText, spreadText: spreadText, ui: ui, kw: kw, elem: elem,
    recent: recent, remember: remember,
    levelOf: levelOf, weatherOf: weatherOf, todayKey: todayKey,
    activeEvents: activeEvents, whyText: whyText
  };
})(typeof window !== 'undefined' ? window : globalThis);
