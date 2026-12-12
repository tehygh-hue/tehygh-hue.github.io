/*!
 * KPF i18n v3 — Tier 1 10개 언어 + ar(RTL, Tier 2 베타)
 *
 * 사용법
 *   KPF.i18n.t('fortune.title')                 → 현재 언어 문장
 *   KPF.i18n.t('common.count', {n: 3})          → {n} 치환 + Intl.PluralRules
 *   KPF.i18n.josa('RM', '은/는')                → 받침 판별 (한국어 조사 보정)
 *   KPF.i18n.fmtDate({y,m,d})                   → Intl 날짜 (Asia/Seoul)
 *   <span data-i18n="nav.home"></span>          → apply()/set() 시 자동 채움
 *   KPF.i18n.set('ja')                          → 새로고침 없이 전환 + dir/font 반영
 *
 * 사전: /i18n/{lang}.json = { meta, keys:{key:text}, aliases:{한국어:번역} }
 * 결정 순서: ?lang= > 저장값 > navigator.languages > 기본(ko)
 * 폴백 체인: meta.fallbackChain[lang] (예: ja → en → ko). 문장 단위 폴백.
 */
(function (global) {
  'use strict';

  var SUPPORTED = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'id', 'th', 'vi', 'pt-BR', 'ar'];
  var META = {
    default: 'ko',
    langs: [
      { code: 'ko', name: '한국어', nativeName: '한국어', tier: 1, dir: 'ltr', fallback: ['en'] },
      { code: 'en', name: 'English', nativeName: 'English', tier: 1, dir: 'ltr', fallback: ['ko'] }
    ],
    fallbackChain: { ko: ['en'], en: ['ko'] }
  };

  var dicts = {};      /* lang -> {keys, aliases, meta} */
  var meta = META;
  var lang = 'ko';
  var loadPromise = null;
  var warned = {};
  var _observer = null;
  var _fonts = {};

  /* ---------- 언어 코드 정규화 ---------- */
  function norm(code) {
    var c = String(code || '').trim();
    if (!c) return '';
    var low = c.toLowerCase().replace('_', '-');
    if (low.indexOf('ko') === 0) return 'ko';
    if (low.indexOf('en') === 0) return 'en';
    if (low.indexOf('ja') === 0) return 'ja';
    if (low === 'zh' || low.indexOf('zh-hans') === 0 || low.indexOf('zh-cn') === 0 || low.indexOf('zh-sg') === 0) return 'zh-Hans';
    if (low.indexOf('zh-hant') === 0 || low.indexOf('zh-tw') === 0 || low.indexOf('zh-hk') === 0 || low.indexOf('zh-mo') === 0) return 'zh-Hant';
    if (low.indexOf('es') === 0) return 'es';
    if (low === 'in' || low.indexOf('id') === 0) return 'id';
    if (low.indexOf('th') === 0) return 'th';
    if (low.indexOf('vi') === 0) return 'vi';
    if (low.indexOf('pt') === 0) return 'pt-BR';
    if (low.indexOf('ar') === 0) return 'ar';
    return '';
  }
  function entryOf(code) {
    return ((meta && meta.langs) || []).filter(function (l) { return l.code === code; })[0] || null;
  }
  function fromQuery() {
    try {
      var p = new URLSearchParams(global.location.search);
      var q = norm(p.get('lang'));
      if (q) return q;
    } catch (e) { }
    return '';
  }
  function fromStored() {
    try { return norm(global.localStorage.getItem('kpf.lang')); } catch (e) { return ''; }
  }
  function fromNavigator() {
    var list = (global.navigator && (global.navigator.languages || [global.navigator.language])) || [];
    for (var i = 0; i < list.length; i++) {
      var n = norm(list[i]);
      if (n) return n;
    }
    return '';
  }
  function detect() {
    return fromQuery() || fromStored() || fromNavigator() || norm(meta.default) || 'ko';
  }
  var savedLang = fromQuery();
  lang = detect();

  /* ---------- 로드 ---------- */
  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function ensureDict(code) {
    if (dicts[code]) return Promise.resolve(dicts[code]);
    if (SUPPORTED.indexOf(code) < 0) return Promise.resolve(null);
    return fetchJSON('i18n/' + code + '.json').then(function (d) {
      dicts[code] = {
        keys: (d && d.keys) || {},
        aliases: (d && d.aliases) || {},
        meta: (d && d.meta) || {}
      };
      return dicts[code];
    }).catch(function () {
      dicts[code] = { keys: {}, aliases: {}, meta: {} };
      return dicts[code];
    });
  }

  /* 웹폰트는 그 언어를 실제로 쓸 때만 지연 로드합니다. */
  function loadFont(code) {
    var e = entryOf(code);
    if (!e || !e.font || _fonts[code] || !global.document) return;
    _fonts[code] = true;
    var link = global.document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(e.font).replace(/%20/g, '+') + ':wght@400;700&display=swap';
    link.crossOrigin = 'anonymous';
    global.document.head.appendChild(link);
  }

  /* ---------- 페이지 제목 ---------- */
  var PAGE_TITLES = {
    'index.html': 'title.home', '': 'title.home',
    'fortune.html': 'title.fortune', 'saju.html': 'title.saju', 'match.html': 'title.match',
    'idols.html': 'title.idols', 'friends.html': 'title.friends', 'premium.html': 'title.premium',
    'calendar.html': 'title.calendar', 'favorites.html': 'title.favorites', 'ranking.html': 'title.ranking',
    'auth.html': 'title.auth', 'admin.html': 'title.admin', 'tarot.html': 'title.tarot',
    'newyear.html': 'title.newyear', 'dex.html': 'title.dex', 'terms.html': 'title.terms',
    'privacy.html': 'title.privacy'
  };
  function applyTitle() {
    if (lang === 'ko' || !global.document) return;
    try {
      var file = String(global.location.pathname).split('/').pop() || 'index.html';
      var key = PAGE_TITLES[file];
      if (!key) return;
      var v = t(key);
      if (v && v !== key) global.document.title = v;
    } catch (e) { }
  }

  function applyDir(code) {
    var d = global.document;
    if (!d) return;
    var e = entryOf(code);
    var dir = (e && e.dir) || 'ltr';
    d.documentElement.setAttribute('lang', code);
    d.documentElement.setAttribute('data-lang', code);
    d.documentElement.setAttribute('dir', dir);
    loadFont(code);
  }

  function load() {
    if (loadPromise) return loadPromise;
    var metaP = fetchJSON('data/i18n-meta.json').catch(function () { return META; });
    loadPromise = metaP.then(function (m) {
      if (m && m.langs) meta = m;
      /* 지원 목록 밖의 코드(예: ru)면 영어로 표시 */
      if (SUPPORTED.indexOf(lang) < 0) lang = 'en';
      if (savedLang) writeStored(savedLang);
      return ensureDict(lang);
    }).then(function () {
      applyDir(lang);
      return lang;
    }).then(function (l) {
      try {
        apply(global.document);
        applyTitle();
        if (l !== 'ko') translateDom(global.document.body);
        watch(l !== 'ko');
      } catch (e) { }
      dispatch();
      return l;
    });
    return loadPromise;
  }

  function writeStored(l) {
    try { global.localStorage.setItem('kpf.lang', l); } catch (e) { }
    var S = global.KPF && global.KPF.store;
    if (S && S.setSetting) { try { S.setSetting('lang', l); } catch (e) { } }
  }

  function dispatch() {
    try {
      global.document.dispatchEvent(new CustomEvent('kpf:lang', { detail: { lang: lang, dir: entryOf(lang) ? entryOf(lang).dir : 'ltr' } }));
    } catch (e) { }
  }

  /* ---------- 문장 조회 ---------- */
  function pick(dict, key) {
    if (!dict) return undefined;
    if (Object.prototype.hasOwnProperty.call(dict.keys, key)) return dict.keys[key];
    if (Object.prototype.hasOwnProperty.call(dict.aliases, key)) return dict.aliases[key];
    return undefined;
  }

  function plural(sentence, vars) {
    if (!sentence || typeof sentence !== 'object') return sentence;
    var n = vars && (vars.n !== undefined ? vars.n : vars.count);
    if (n === undefined) return sentence.other || sentence.one || '';
    var rule = 'other';
    try {
      rule = new Intl.PluralRules(lang).select(Number(n));
    } catch (e) { rule = Number(n) === 1 ? 'one' : 'other'; }
    return sentence[rule] !== undefined ? sentence[rule] : (sentence.other || sentence.one || '');
  }

  function interpolate(text, vars) {
    if (text === undefined || text === null) return '';
    if (!vars) return text;
    return String(text).replace(/\{(\w+)\}/g, function (m, k) {
      var v = vars[k];
      /* null/undefined 값이 'null'/'undefined' 로 화면에 새지 않게 빈 문자열로 */
      if (v === undefined || v === null) return m;
      return String(v);
    });
  }

  function fallbackChain() {
    var chain = [];
    if (meta && meta.fallbackChain && meta.fallbackChain[lang]) chain = meta.fallbackChain[lang].slice();
    else {
      var entry = entryOf(lang);
      if (entry && entry.fallback) chain = Array.isArray(entry.fallback) ? entry.fallback.slice() : [entry.fallback];
    }
    if (chain.indexOf('en') < 0) chain.push('en');
    if (chain.indexOf('ko') < 0) chain.push('ko');
    return chain;
  }

  function t(key, vars) {
    if (key === undefined || key === null) return '';
    var dict = dicts[lang];
    var found = pick(dict, key);
    if (found === undefined) {
      var chain = fallbackChain();
      for (var i = 0; i < chain.length && found === undefined; i++) {
        if (chain[i] === lang) continue;
        found = pick(dicts[chain[i]], key);
      }
    }
    if (found === undefined) {
      if (dicts[lang] && lang !== 'ko' && String(key).indexOf('.') >= 0 && !warned[key]) {
        warned[key] = 1;
        try { console.info('[i18n] missing key:', key, '(' + lang + ')'); } catch (e) { }
      }
      return interpolate(key, vars);
    }
    return interpolate(plural(found, vars), vars);
  }

  /* 키가 사전에 없으면 코드에 있는 한국어 원문(fallback)을 그대로 씁니다.
     → 코드가 기본 문장을 갖고, 사전이 있으면 그 언어 문장으로 바뀝니다. */
  function tr(key, vars, fallback) {
    if (lang === 'ko') return fillKo(fallback, vars);
    var found = t(key, vars);
    if (found === key || found === undefined || found === null || found === '') return fillKo(fallback, vars);
    return found;
  }
  /* 한국어 HTML 조각은 ko 로케일에서 그대로, 다른 로케일에서는 번역문(플레인 텍스트)으로. */
  function html(key, vars, koHtml) {
    if (lang === 'ko') return fillKo(koHtml === undefined ? key : koHtml, vars);
    var s = t(key, vars);
    if (s === key || s === undefined || s === null || s === '') {
      /* 사전이 아직 도착하지 않았거나 없을 때: 한국어 fallback 은 <b> 같은 태그를 포함하므로
         태그를 벗겨 텍스트로만 보여줍니다(태그가 글자로 노출되는 문제 방지). */
      s = fillKo(koHtml === undefined ? key : koHtml, vars);
      s = String(s).replace(/<[^>]*>/g, '');
    }
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fillKo(text, vars) {
    /* fallback 이 null/undefined 인 호출(예: Tr(key, vars, null))이 'null' 문자열을
       화면에 찍던 문제 방지 — 빈 문자열로 돌려줍니다. */
    if (text === undefined || text === null) return '';
    if (!vars) return String(text);
    return String(text).replace(/\{(\w+)\}/g, function (m, k) {
      var v = vars[k];
      if (v === undefined || v === null) return m;
      return String(v);
    });
  }

  function set(l, opts) {
    var next = norm(l) || 'ko';
    if (SUPPORTED.indexOf(next) < 0) return Promise.resolve(lang);
    var prev = lang;
    lang = next;
    writeStored(next);
    applyDir(next);
    return ensureDict(next).then(function () {
      /* 폴백 언어(en)도 함께 준비해 두면 문장 단위 폴백이 즉시 동작합니다. */
      return Promise.all(fallbackChain().map(ensureDict));
    }).then(function () {
      var S = global.KPF && global.KPF.store;
      if (S) { try { S.setSetting('lang', next); } catch (e) { } }
      if (global.KPF && global.KPF.ui && global.KPF.ui.track) global.KPF.ui.track('lang_change', { from: prev, to: next });
      var d = global.document;
      apply(d);
      if (prev !== next) translateDom(d && d.body);
      watch(next !== 'ko');
      dispatch();
      return next;
    });
  }

  function current() { return lang; }
  function dir() { var e = entryOf(lang); return (e && e.dir) || 'ltr'; }
  function isEN() { return lang === 'en'; }
  function is(l) { return lang === (norm(l) || 'ko'); }

  /* 헤더 언어 드롭다운용 목록 (자국어 이름 · 티어 · 베타) */
  function languages() {
    return ((meta && meta.langs) || []).map(function (l) {
      return {
        code: l.code, name: l.name, nativeName: l.nativeName || l.name,
        dir: l.dir || 'ltr', tier: l.tier || 1, beta: !!l.beta || l.tier === 2
      };
    });
  }
  function entryInfo(code) { return entryOf(norm(code) || code); }

  /* ---------- 한국어 조사 보정 (받침 판별) ---------- */
  function hasBatchim(word) {
    var s = String(word || '').replace(/\s+$/, '');
    if (!s) return false;
    var ch = s.charAt(s.length - 1);
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return (code - 0xAC00) % 28 !== 0;
    /* 숫자·영문 약어는 읽는 소리 기준(0,1,3,6,7,8 → 받침) */
    var last = s.charAt(s.length - 1);
    if (/[013678]/i.test(last) && /[0-9]/.test(last)) return true;
    if (/[lmLMnN]/.test(last)) return true;
    return false;
  }

  /**
   * josa('RM', '은/는') → 'RM은'
   * pair: '은/는' '이/가' '을/를' '과/와' '으로/로' '이에요/예요'
   */
  function josa(word, pair) {
    var w = String(word === undefined || word === null ? '' : word);
    var p = String(pair || '');
    if (p.indexOf('/') < 0) return w + p;
    var parts = p.split('/');
    if (lang !== 'ko') return w; /* 한국어가 아니면 조사 없이 단어만 */
    var b = hasBatchim(w);
    var last = w.charAt(w.length - 1);
    var code = last.charCodeAt(0);
    var isRieul = code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 === 8;
    if (p === '으로/로') return w + (b && !isRieul ? '으로' : '로');
    if (p === '이에요/예요') return w + (b ? '이에요' : '예요');
    return w + (b ? parts[0] : parts[1]);
  }

  /* ---------- Intl 날짜·숫자 ---------- */
  function intlLocale() {
    var map = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', es: 'es-ES', id: 'id-ID', th: 'th-TH', vi: 'vi-VN', 'pt-BR': 'pt-BR', ar: 'ar' };
    return map[lang] || 'en-US';
  }
  function fmtNumber(n, opts) {
    try { return new Intl.NumberFormat(intlLocale(), opts || {}).format(Number(n) || 0); }
    catch (e) { return String(n); }
  }
  function fmtDate(value, opts) {
    var d;
    if (value && typeof value === 'object' && value.y) d = new Date(Date.UTC(value.y, value.m - 1, value.d, 3, 0, 0));
    else if (value instanceof Date) d = value;
    else d = new Date(value);
    if (!d || isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(intlLocale(), Object.assign({ timeZone: 'Asia/Seoul' }, opts || { month: 'short', day: 'numeric' })).format(d);
    } catch (e) { return d.toISOString().slice(0, 10); }
  }

  /* ---------- DOM 적용 ---------- */
  function apply(root) {
    var doc = root || global.document;
    if (!doc || !doc.querySelectorAll) return;
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n]'), function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key) return;
      var html = el.getAttribute('data-i18n-html') === 'true';
      var text = t(key);
      /* 사전에 없는 키를 그대로 쓰면 화면에 'footer.biz' 같은 키 이름이 노출된다.
         (배포 직후 캐시된 옛 사전을 쓰는 동안 자주 발생)
         이때는 HTML에 적힌 기본 문장을 그대로 둔다. */
      if (text === key) return;
      if (html) el.innerHTML = text; else el.textContent = text;
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n-placeholder]'), function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n-aria]'), function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    doc.documentElement.setAttribute('lang', lang);
    var titleKey = doc.documentElement && doc.documentElement.getAttribute('data-title-key');
    if (titleKey) doc.title = t(titleKey);
    else if (doc === global.document && lang !== 'ko' && /[가-힣]/.test(doc.title || '')) {
      var tt = textFor(doc.title.trim());
      if (tt) doc.title = tt;
    }
  }

  /* ---------- 텍스트 노드 번역 (동적 렌더 + 언어 전환 대응) ---------- */
  function reverseMap() {
    var out = {};
    var en = dicts.en;
    if (!en) return out;
    Object.keys(en.aliases).forEach(function (k) { out[en.aliases[k]] = k; });
    Object.keys(en.keys).forEach(function (k) {
      var ko = dicts.ko && dicts.ko.keys[k];
      if (ko) out[en.keys[k]] = ko;
    });
    return out;
  }

  /* 합성 문장 패턴 — 숫자·날짜가 섞여 사전에 그대로 없는 문장을 언어별 틀에 맞춰 바꿉니다. */
  var PATTERNS = [
    { id: 'ymdToday', re: /^(\d+)월 (\d+)일 \(([일월화수목금토])\) 오늘의 기운$/ },
    { id: 'birthAge', re: /^(\d+)월 (\d+)일 생일 · 만 (\d+)세$/ },
    { id: 'birthOnly', re: /^(\d+)월 (\d+)일 생일$/ },
    { id: 'debutAnniv', re: /^(\d+)월 (\d+)일 데뷔 기념일$/ },
    { id: 'yearsSince', re: /^데뷔 (\d+)주년$/ },
    { id: 'luckNumber', re: /^행운 숫자 (.+)$/ },
    { id: 'luckColor', re: /^행운 색 (.+)$/ },
    { id: 'luckTime', re: /^행운 시간 (.+)$/ },
    { id: 'nDays', re: /^(\d+)일$/ },
    { id: 'nDaysOption', re: /^(\d+)일$/ },
    { id: 'nPoint', re: /^(\d+)점$/ },
    { id: 'starN', re: /^★ (\d+)$/ },
    { id: 'starNItems', re: /^별 (\d+)개$/ },
    { id: 'starsOpenN', re: /^별 (\d+)개로 (?:오늘 )?열기$/ },
    { id: 'nPeopleGroup', re: /^(\d[\d,]*)명 · (\d[\d,]*)개 그룹에서 찾기$/ },
    { id: 'nIdolsGroups', re: /^(\d[\d,]*)명의 아이돌 · (\d[\d,]*)개 그룹$/ },
    { id: 'moreCount', re: /^더 보기 \((\d[\d,]*) \/ (\d[\d,]*)\)$/ },
    { id: 'todayGanji', re: /^(\d{4}-\d{2}-\d{2}) 기준 · 오늘의 기운 (.+?)일$/ },
    { id: 'weekBestDay', re: /^(\d{2}\.\d{2}) \(([일월화수목금토])\) · (\d+)점$/ },
    { id: 'streakN', re: /^· 누적 (\d+)일$/ },
    { id: 'streakSinceN', re: /^(\d+)일 연속 시$/ },
    { id: 'birthDateTime', re: /^(\d{4})년 (\d+)월 (\d+)일 (\d{2}:\d{2})$/ },
    { id: 'effectiveDate', re: /^시행일: (\d{4})년 (\d+)월 (\d+)일 · 버전 (.+)$/ },
    { id: 'wonPlan', re: /^([\d,]+)원 (기념일 리포트 열기|열기)$/ },
    { id: 'nWon', re: /^([\d,]+)원$/ },
    { id: 'ageN', re: /^만 (\d+)세$/ },
    { id: 'nMonthLabel', re: /^(\d+)월$/ },
    { id: 'nMonthLine', re: /^(\d+)월은 (.+)$/ }
  ];
  var KO_WEEKDAY = { '일': 0, '월': 1, '화': 2, '수': 3, '목': 4, '금': 5, '토': 6 };
  /* 패턴이 잡아낸 한국어 요일 문자를 현재 언어의 요일 표기로 바꿉니다. */
  function localizeWeekday(v) {
    if (typeof v !== 'string' || v.length !== 1 || KO_WEEKDAY[v] === undefined) return v;
    if (lang === 'ko') return v;
    try {
      var d = new Date(Date.UTC(2024, 0, 7 + KO_WEEKDAY[v])); /* 2024-01-07 = 일요일 */
      return new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' }).format(d);
    } catch (e) { return v; }
  }
  function patternText(key) {
    if (lang === 'ko') return undefined;
    for (var i = 0; i < PATTERNS.length; i++) {
      var p = PATTERNS[i];
      var m = key.match(p.re);
      if (!m) continue;
      var tpl = t('pat.' + p.id);
      if (tpl === 'pat.' + p.id) continue;
      return String(tpl).replace(/\{(\d+)\}/g, function (_, n) {
        var v = m[Number(n)];
        return v !== undefined ? localizeWeekday(v) : '';
      });
    }
    return undefined;
  }

  /* 데이터 값(포지션·태그) 번역 — 사전에 없으면 원문 */
  function term(kind, value) {
    if (lang === 'ko') return value;
    var k = kind + '.' + value;
    var hit = t(k);
    return hit === k ? value : hit;
  }

  function textFor(key) {
    /* key(한국어 원문 또는 키) → 현재 언어. 자국어 사전 → en → ko 순. */
    var d = dicts[lang];
    var hit = d ? pick(d, key) : undefined;
    if (hit === undefined && lang !== 'en') hit = pick(dicts.en, key);
    if (hit === undefined && lang !== 'ko') hit = dicts.ko ? pick(dicts.ko, key) : undefined;
    return typeof hit === 'object' && hit ? (hit.other || hit.one) : hit;
  }

  function translateTextNode(node) {
    var raw = node && node.nodeValue;
    if (!raw) return;
    var key = raw.trim();
    if (!key) return;
    if (lang === 'ko') {
      var rmap = reverseMap();
      var mapped = rmap[key];
      if (mapped !== undefined && mapped !== key) node.nodeValue = raw.replace(key, mapped);
      return;
    }
    var hit = textFor(key);
    if (hit !== undefined && hit !== key) {
      node.nodeValue = raw.replace(key, hit);
      return;
    }
    var pat = patternText(key);
    if (pat !== undefined) { node.nodeValue = raw.replace(key, pat); return; }
    var m = key.match(/^(\d[\d,]*)\s*(명|점|일|원|개|장|건)$/);
    if (m) {
      var unit = { '명': ' people', '점': ' pts', '일': ' days', '원': ' KRW', '개': '', '장': '', '건': '' }[m[2]];
      node.nodeValue = raw.replace(key, fmtNumber(m[1].replace(/,/g, '')) + unit);
    }
  }

  function translateDom(root) {
    var host = root || (global.document && global.document.body);
    if (!host || !global.document) return;
    var NodeFilterRef = global.NodeFilter;
    var walker = global.document.createTreeWalker(host, NodeFilterRef.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') return NodeFilterRef.FILTER_REJECT;
        if (n.parentNode && n.parentNode.closest && n.parentNode.closest('[data-no-i18n]')) return NodeFilterRef.FILTER_REJECT;
        return NodeFilterRef.FILTER_ACCEPT;
      }
    });
    var list = [];
    while (walker.nextNode()) list.push(walker.currentNode);
    list.forEach(translateTextNode);
    var attrs = host.querySelectorAll ? host.querySelectorAll('[placeholder],[aria-label]') : [];
    Array.prototype.forEach.call(attrs, function (el) {
      ['placeholder', 'aria-label'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v && lang !== 'ko') {
          var hit = textFor(v.trim());
          if (typeof hit === 'string') el.setAttribute(a, hit);
        }
      });
    });
  }

  function watch(on) {
    if (!on) {
      if (_observer) { _observer.disconnect(); _observer = null; }
      return;
    }
    if (_observer || !global.MutationObserver || !global.document) return;
    _observer = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) translateDom(n);
          else if (n.nodeType === 3) translateTextNode(n);
        });
      });
    });
    _observer.observe(global.document.body, { childList: true, subtree: true });
  }

  global.KPF = global.KPF || {};
  global.KPF.i18n = {
    t: t, tr: tr, set: set, current: current, dir: dir, isEN: isEN, is: is, languages: languages, entry: entryInfo,
    apply: apply, translateDom: translateDom, watch: watch,
    ready: load, load: load, meta: function () { return meta; },
    josa: josa, hasBatchim: hasBatchim,
    fmtDate: fmtDate, fmtNumber: fmtNumber, locale: intlLocale,
    textFor: textFor, html: html, term: term, patternText: patternText,
    listSep: function () { var s = t('common.listSep'); return s === 'common.listSep' ? ', ' : s; },
    has: function (key) { return pick(dicts[lang], key) !== undefined; }
  };

  load();
})(typeof window !== 'undefined' ? window : globalThis);
