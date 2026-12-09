/* K-STAR × Gumroad — 프리미엄 30일 이용권 라이선스 검증
 * 상품: https://tehygh.gumroad.com/l/kstar-premium-30d (₩4,900 / 30일)
 * 검증 API는 인증 토큰 없이 product_id + license_key로 호출한다(CORS 허용 확인됨).
 */
(function (global) {
  'use strict';
  var KPF = global.KPF = global.KPF || {};

  var PRODUCT_ID = 'PIFnsN7FPu8Hzyx4-2gy1qw==';
  var API = 'https://api.gumroad.com/v2/licenses/verify';
  var STORE_KEY = 'kpf_gumroad_license';
  var BUY_URL = 'https://tehygh.gumroad.com/l/kstar-premium-30d';
  var PASS_DAYS = 30;

  function readSaved() {
    try { return JSON.parse(global.localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeSaved(v) {
    try { global.localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) { /* private mode */ }
  }
  function clearSaved() {
    try { global.localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
  }

  function untilFromNow() {
    return new Date(Date.now() + PASS_DAYS * 86400000).toISOString();
  }

  /* 이용 기간은 '결제한 날'부터 30일 — 다시 검증해도 기간이 늘어나지 않는다. */
  function untilFromPurchase(p) {
    var stamp = p && (p.sale_timestamp || p.created_at);
    var base = stamp ? new Date(stamp).getTime() : NaN;
    if (!base || isNaN(base)) return untilFromNow();
    return new Date(base + PASS_DAYS * 86400000).toISOString();
  }

  /* 저장된 이용권이 아직 유효한지 (서버 호출 없이) */
  function status() {
    var s = readSaved();
    if (!s || !s.until) return { active: false };
    var active = new Date(s.until).getTime() > Date.now();
    return { active: active, until: s.until, key: s.key, email: s.email || '' };
  }

  /* 키 검증 — 성공하면 { until, purchase } 반환, 실패하면 Error */
  function verify(key) {
    key = String(key || '').trim().toUpperCase();
    if (key.length < 8) return Promise.reject(new Error('키를 정확히 입력해 주세요.'));
    if (!global.fetch) return Promise.reject(new Error('이 브라우저에서는 확인할 수 없습니다.'));

    var body = new URLSearchParams();
    body.set('product_id', PRODUCT_ID);
    body.set('license_key', key);
    body.set('increment_uses_count', 'false');

    return global.fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    }).then(function (res) {
      return res.json().catch(function () { return { success: false }; }).then(function (json) {
        if (!res.ok || !json || !json.success) throw new Error('유효하지 않은 키입니다.');
        return json;
      });
    }).then(function (json) {
      var p = json.purchase || {};
      if (p.refunded || p.disputed || p.chargebacked) throw new Error('환불된 결제의 키입니다.');
      var prev = readSaved();
      var until = untilFromPurchase(p);
      /* 같은 키의 저장 기간이 더 길면 그대로 둡니다(기기 시계 오차로 기간이 줄지 않게). */
      if (prev && prev.key === key && prev.until && new Date(prev.until).getTime() > new Date(until).getTime()) until = prev.until;
      if (new Date(until).getTime() <= Date.now()) throw new Error('이용권 기간이 만료되었습니다.');
      var saved = { key: key, until: until, checkedAt: new Date().toISOString(), email: p.email || '' };
      writeSaved(saved);
      return { until: until, purchase: p };
    });
  }

  /* 이용권을 계정/기기 권한으로 반영 — 같은 키로 중복 지급하지 않는다 */
  function activate(S, key) {
    var st = status();
    if (!st.active) return null;
    var marker = 'kpf_gumroad_activated_' + (st.key || '').slice(-12);
    var already = false;
    try { already = !!global.localStorage.getItem(marker); } catch (e) { /* ignore */ }
    if (!already && S && typeof S.grant === 'function') {
      S.grant('monthly', { paymentId: 'gumroad:' + (st.key || ''), by: 'gumroad' });
      try { global.localStorage.setItem(marker, st.until); } catch (e) { /* ignore */ }
    }
    return st;
  }

  /* 만료된 저장 키를 조용히 재검증 */
  function refresh(S) {
    var s = readSaved();
    if (!s || !s.key) return Promise.resolve(status());
    if (s.until && new Date(s.until).getTime() > Date.now()) return Promise.resolve(activate(S, s.key));
    return verify(s.key).then(function () { return activate(S, s.key); }).catch(function () { return status(); });
  }

  KPF.gumroad = {
    PRODUCT_ID: PRODUCT_ID,
    BUY_URL: BUY_URL,
    PASS_DAYS: PASS_DAYS,
    status: status,
    verify: verify,
    activate: activate,
    refresh: refresh,
    clear: clearSaved,
    buyUrl: function () { return BUY_URL + '?wanted=true'; }
  };
})(window);
