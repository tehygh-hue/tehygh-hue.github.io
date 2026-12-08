/*!
 * KPF i18n v2 — 키 기반 (page.section.item) · 언어 파일 분리 · 새로고침 없는 전환
 *
 * 사용법
 *   KPF.i18n.t('fortune.title')                 → 현재 언어 문장
 *   KPF.i18n.t('common.count', {n: 3})          → {n} 치환 + Intl.PluralRules
 *   <span data-i18n="nav.home"></span>          → apply()/set() 시 자동 채움
 *   KPF.i18n.set('en')                          → 새로고침 없이 해당 요소만 다시 그림
 *
 * 사전: /i18n/{lang}.json = { meta, keys:{key:text}, aliases:{한국어:번역} }
 *   aliases 는 기존 코드의 t('한국어 문장') 호출을 그대로 살리기 위한 호환 사전입니다.
 * 결정 순서: ?lang= > 저장값 > navigator.languages > 기본(ko)  (data/i18n-meta.json)
 * 폴백 체인: meta.fallback → 다른 언어 → 원문
 */
(function (global) {
  'use strict';

  var SUPPORTED = ['ko', 'en'];
  var META = {
    default: 'ko',
    langs: [
      { code: 'ko', name: '한국어', dir: 'ltr', fallback: ['en'] },
      { code: 'en', name: 'English', dir: 'ltr', fallback: ['ko'] }
    ],
    fallbackChain: { ko: ['en'], en: ['ko'] }
  };

  var dicts = {};      /* lang -> {keys, aliases, meta} */
  var meta = META;
  var lang = 'ko';
  var loadPromise = null;
  var warned = {};
  var _observer = null;

  /* ---------- 언어 결정 (?lang= > 저장값 > navigator > 기본) ---------- */
  function norm(code) {
    var c = String(code || '').toLowerCase();
    if (!c) return '';
    if (c.indexOf('ko') === 0) return 'ko';
    if (c.indexOf('en') === 0) return 'en';
    return '';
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

  function load() {
    if (loadPromise) return loadPromise;
    var metaP = fetchJSON('data/i18n-meta.json').catch(function () { return META; });
    loadPromise = metaP.then(function (m) {
      if (m && m.langs) meta = m;
      if (savedLang) writeStored(savedLang);
      return ensureDict(lang);
    }).then(function () {
      if (global.document) {
        global.document.documentElement.setAttribute('data-lang', lang);
        global.document.documentElement.setAttribute('lang', lang);
      }
      return lang;
    }).then(function (l) {
      /* 로드가 끝나면 이미 그려진 [data-i18n] 요소와 텍스트를 현재 언어로 맞춥니다. */
      try {
        apply(global.document);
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
      global.document.dispatchEvent(new CustomEvent('kpf:lang', { detail: { lang: lang } }));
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
    if (!vars) return text;
    return String(text).replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] !== undefined ? String(vars[k]) : m;
    });
  }

  function fallbackChain() {
    var chain = [];
    if (meta && meta.fallbackChain && meta.fallbackChain[lang]) chain = meta.fallbackChain[lang].slice();
    else {
      var entry = ((meta && meta.langs) || []).filter(function (l) { return l.code === lang; })[0];
      if (entry && entry.fallback) chain = Array.isArray(entry.fallback) ? entry.fallback.slice() : [entry.fallback];
    }
    chain.push('ko');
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
      /* 사전이 아직 로드되지 않은 시점에는 경고하지 않습니다. */
      if (dicts[lang] && lang !== 'ko' && String(key).indexOf('.') >= 0 && !warned[key]) {
        warned[key] = 1;
        try { console.info('[i18n] missing key:', key, '(' + lang + ')'); } catch (e) { }
      }
      return interpolate(key, vars);
    }
    return interpolate(plural(found, vars), vars);
  }

  function set(l) {
    var next = norm(l) || 'ko';
    if (SUPPORTED.indexOf(next) < 0) return Promise.resolve(lang);
    var prev = lang;
    lang = next;
    writeStored(next);
    var d = global.document;
    if (d) {
      d.documentElement.setAttribute('lang', next);
      d.documentElement.setAttribute('data-lang', next);
      var entry = (meta.langs || []).filter(function (x) { return x.code === next; })[0];
      d.documentElement.setAttribute('dir', (entry && entry.dir) || 'ltr');
    }
    return ensureDict(next).then(function () {
      var S = global.KPF && global.KPF.store;
      if (S) { try { S.setSetting('lang', next); } catch (e) { } }
      if (global.KPF && global.KPF.ui && global.KPF.ui.track) global.KPF.ui.track('lang_change', { from: prev, to: next });
      apply(d);
      if (prev !== next) translateDom(d && d.body);
      watch(next !== 'ko');
      dispatch();
      return next;
    });
  }

  function current() { return lang; }
  function isEN() { return lang === 'en'; }
  function is(l) { return lang === (norm(l) || 'ko'); }
  function languages() { return ((meta && meta.langs) || []).map(function (l) { return { code: l.code, name: l.name, dir: l.dir }; }); }

  /* ---------- DOM 적용 ---------- */
  function apply(root) {
    var doc = root || global.document;
    if (!doc || !doc.querySelectorAll) return;
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n]'), function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key) return;
      var html = el.getAttribute('data-i18n-html') === 'true';
      var text = t(key);
      if (html) el.innerHTML = text; else el.textContent = text;
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n-placeholder]'), function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-i18n-aria]'), function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    doc.documentElement.setAttribute('lang', lang);
  }

  /* ---------- 텍스트 노드 번역 (동적 렌더 + 언어 전환 대응) ---------- */
  function reverseMap() {
    /* ko로 되돌릴 때: en 사전의 값 → 한국어 키 */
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

  function translateTextNode(node) {
    var raw = node.nodeValue;
    if (!raw) return;
    var key = raw.trim();
    if (!key) return;
    var dict = dicts[lang];
    var mapped;
    if (lang === 'ko') {
      var rmap = reverseMap();
      mapped = rmap[key];
    } else {
      mapped = pick(dict, key);
      if (mapped !== undefined && typeof mapped === 'object') mapped = mapped.other || mapped.one;
    }
    if (mapped !== undefined && mapped !== key) {
      node.nodeValue = raw.replace(key, mapped);
      return;
    }
    if (lang === 'en') {
      var comp = key.match(/^(\d[\d,]*)\s*명\s*·\s*(\d[\d,]*)\s*개 그룹에서 찾기$/);
      if (comp) { node.nodeValue = raw.replace(key, comp[1] + ' idols · ' + comp[2] + ' groups'); return; }
      var m = key.match(/^(\d[\d,]*)\s*(명|점|일|원|개|장|건)$/);
      if (m) {
        var unit = { '명': '', '점': ' pts', '일': ' days', '원': ' KRW', '개': '', '장': '', '건': '' }[m[2]];
        node.nodeValue = raw.replace(key, m[1] + unit);
      }
    }
  }

  function translateDom(root) {
    var host = root || (global.document && global.document.body);
    if (!host) return;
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
        if (v && lang === 'en') {
          var hit = pick(dicts.en, v.trim());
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
    t: t, set: set, current: current, isEN: isEN, is: is, languages: languages,
    apply: apply, translateDom: translateDom, watch: watch,
    ready: load, load: load, meta: function () { return meta; },
    has: function (key) { return pick(dicts[lang], key) !== undefined; }
  };

  load();
})(typeof window !== 'undefined' ? window : globalThis);
