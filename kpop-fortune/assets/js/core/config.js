/*!
 * KPF Config — data/config.json 로더.
 * 비밀값(PIN 해시·분석 주소·후원 링크)은 코드가 아니라 이 파일에서 읽습니다.
 * 파일이 없거나 실패하면 아래 기본값으로 동작합니다(사이트는 항상 뜨게).
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    version: 1,
    siteUrl: 'https://tehygh-hue.github.io/kpop-fortune/',
    adminPinHash: '',
    supportUrl: '',
    analyticsUrl: '',
    feedbackUrl: '',
    beta: { freePremium: true, label: '베타 기간' },
    starRules: {
      attendance: 1, streak7Bonus: 5, share: 1, shareDailyLimit: 3, invite: 5, welcome: 5,
      planCost: { detail: 3, anniv: 8, saju: 15, monthly: 30 }
    },
    tarot: { freePerDay: 1, extraCost: 3, rareRate: 0.03 },
    features: { checkout: false, sfx: true, serviceWorker: true, ads: false },
    notice: { enabled: false, text: '' }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function merge(base, extra) {
    if (!extra || typeof extra !== 'object') return base;
    Object.keys(extra).forEach(function (k) {
      var v = extra[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') {
        merge(base[k], v);
      } else if (v !== undefined && v !== null) {
        base[k] = v;
      }
    });
    return base;
  }

  var cfg = clone(DEFAULTS);
  var pending = null;

  function load() {
    if (pending) return pending;
    var p;
    try {
      p = fetch('data/config.json', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    } catch (e) {
      p = Promise.reject(e);
    }
    pending = p.then(function (json) {
      cfg = merge(clone(DEFAULTS), json);
      return cfg;
    }).catch(function () {
      cfg = clone(DEFAULTS);
      return cfg;
    });
    return pending;
  }

  function get() { return cfg; }

  /* 'starRules.shareDailyLimit' 같은 경로 조회 */
  function val(path, fallback) {
    var cur = cfg;
    var parts = String(path || '').split('.');
    for (var i = 0; i < parts.length; i++) {
      if (cur === undefined || cur === null) return fallback;
      cur = cur[parts[i]];
    }
    return cur === undefined || cur === null ? fallback : cur;
  }

  global.KPF = global.KPF || {};
  global.KPF.config = {
    load: load, ready: load, get: get, val: val,
    defaults: function () { return clone(DEFAULTS); }
  };
  /* 스크립트가 로드되는 즉시 요청을 시작합니다. */
  load();
})(typeof window !== 'undefined' ? window : globalThis);
