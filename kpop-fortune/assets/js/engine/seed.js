/*!
 * KPF Seed — 결정적 시드 유틸 (모든 일일 로직의 단일 기준)
 *
 *  hash(str)        FNV-1a 32bit — saju.js와 동일한 해시
 *  seeded(seed)     xorshift32 난수 생성기 (같은 seed → 같은 수열)
 *  pick(list, seed, {weights, avoidIds})  가중치·회피를 지원하는 결정적 선택
 *  todayKey()       Asia/Seoul 기준 'YYYY-MM-DD' (offsetDays 지원)
 *
 * 같은 seedStr이면 언제, 어떤 기기에서든 같은 결과가 나옵니다.
 */
(function (global) {
  'use strict';

  function hash(str) {
    var s = String(str === undefined || str === null ? '' : str);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seeded(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  function idOf(item) {
    if (item === undefined || item === null) return '';
    if (typeof item !== 'object') return String(item);
    return String(item.id !== undefined ? item.id : (item.key !== undefined ? item.key : item));
  }

  function weightOf(item, weights) {
    if (typeof item === 'object' && item && typeof item.weight === 'number') return Math.max(0, item.weight);
    if (typeof weights === 'function') return Math.max(0, Number(weights(item)) || 0);
    if (Array.isArray(weights)) {
      var idx = typeof item === 'object' && item ? (item._i !== undefined ? item._i : -1) : -1;
      if (idx >= 0 && weights[idx] !== undefined) return Math.max(0, Number(weights[idx]) || 0);
    }
    if (weights && typeof weights === 'object') {
      var k = idOf(item);
      if (weights[k] !== undefined) return Math.max(0, Number(weights[k]) || 0);
    }
    return 1;
  }

  /**
   * @param {Array} list
   * @param {string} seedStr
   * @param {{weights?: number[]|Object|Function, avoidIds?: Array<string|number>, fallbackToFullList?: boolean}} opts
   */
  function pick(list, seedStr, opts) {
    opts = opts || {};
    if (!Array.isArray(list) || !list.length) return null;
    var avoid = opts.avoidIds || [];
    var pool = list.map(function (x, i) { return { item: x, i: i }; });
    if (avoid.length) {
      var filtered = pool.filter(function (p) { return avoid.indexOf(idOf(p.item)) < 0; });
      if (filtered.length) pool = filtered;
      else if (!opts.fallbackToFullList) pool = pool; /* 전부 회피 대상이면 전체에서 선택 */
    }
    var rnd = seeded(hash(String(seedStr)));
    var total = 0;
    var ws = pool.map(function (p) {
      var w = weightOf(p.item, opts.weights);
      /* 배열 가중치는 원본 인덱스로 */
      if (Array.isArray(opts.weights) && opts.weights[p.i] !== undefined) w = Math.max(0, Number(opts.weights[p.i]) || 0);
      total += w;
      return w;
    });
    if (total <= 0) return pool[Math.floor(rnd() * pool.length)].item;
    var r = rnd() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= ws[i];
      if (r <= 0) return pool[i].item;
    }
    return pool[pool.length - 1].item;
  }

  /* 오늘 날짜 키 (Asia/Seoul). offsetDays: -1 = 어제 */
  function todayKey(now, offsetDays) {
    var d = now === undefined || now === null ? new Date() : (now instanceof Date ? now : new Date(now));
    if (offsetDays) d = new Date(d.getTime() + offsetDays * 86400000);
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(d);
    } catch (e) {
      var t = new Date(d.getTime() + 9 * 3600 * 1000);
      return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
    }
  }

  function dayParts(dateKey) {
    var p = String(dateKey).split('-').map(Number);
    return { y: p[0], m: p[1], d: p[2] };
  }

  global.KPF = global.KPF || {};
  global.KPF.seed = { hash: hash, seeded: seeded, pick: pick, todayKey: todayKey, dayParts: dayParts, idOf: idOf };
})(typeof window !== 'undefined' ? window : globalThis);
