/* K-STAR × Gumroad — 프리미엄 30일 이용권 라이선스 검증
 * 상품: https://tehygh2.gumroad.com/l/kstar-premium-30d (₩4,900 / 30일)
 * 검증 API는 인증 토큰 없이 product_id + license_key로 호출한다(CORS 허용 확인됨).
 *
 * v2 (중복 사용 방지)
 *  - 검로드는 라이선스 키를 사람마다 다른 임의 문자열로 발급합니다.
 *  - 이 기기에 처음 등록하는 키는 increment_uses_count=true 로 검증해 서버의 사용 횟수를 올리고,
 *    응답 uses > 1 이면 이미 다른 기기에서 쓴 키로 보고 차단합니다.
 *  - 이미 저장된 키를 다시 확인할 때(refresh)는 increment_uses_count=false 로 상태만 확인합니다.
 *  - (선택) apiBase 가 설정돼 있으면 Worker KV 에 deviceId 를 묶는 /license/bind 를 먼저 시도합니다.
 */
(function (global) {
  'use strict';
  var KPF = global.KPF = global.KPF || {};

  /* 검로드 상품 편집 화면의 'API로 라이선스 검증' 값과 공개 상품 JSON의 product.id에서 확인한 값 (2026-12-10). */
  var PRODUCT_ID = 'dToZietWphiapwW1N_dlkQ==';
  var API = 'https://api.gumroad.com/v2/licenses/verify';
  var STORE_KEY = 'kpf_gumroad_license';
  var DEVICE_KEY = 'kpf_device_id';
  var BUY_URL = 'https://tehygh2.gumroad.com/l/kstar-premium-30d';
  var PASS_DAYS = 30;

  function err(code, msg) {
    var e = new Error(msg);
    e.code = code;
    return e;
  }

  function readSaved() {
    try { return JSON.parse(global.localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeSaved(v) {
    try { global.localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) { /* private mode */ }
  }
  function clearSaved() {
    try { global.localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
  }

  /* 기기 ID — 라이선스 키와 별개로 이 브라우저를 구분하는 임의 값(개인정보 아님) */
  function deviceId() {
    var id = '';
    try { id = global.localStorage.getItem(DEVICE_KEY) || ''; } catch (e) { /* ignore */ }
    if (id) return id;
    var r = new Uint8Array(16);
    try {
      if (global.crypto && global.crypto.getRandomValues) global.crypto.getRandomValues(r);
      else for (var i = 0; i < r.length; i++) r[i] = Math.floor(Math.random() * 256);
    } catch (e) {
      for (var j = 0; j < r.length; j++) r[j] = Math.floor(Math.random() * 256);
    }
    id = Array.prototype.map.call(r, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    try { global.localStorage.setItem(DEVICE_KEY, id); } catch (e) { /* ignore */ }
    return id;
  }

  function apiBase() {
    try {
      if (KPF.config && KPF.config.val) return String(KPF.config.val('apiBase', '') || '').replace(/\/+$/, '');
    } catch (e) { /* ignore */ }
    return '';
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

  /* Worker KV 기기 바인딩 (배포돼 있으면 우선 사용, 없으면 조용히 건너뜀) */
  function bindDevice(key) {
    var base = apiBase();
    if (!base || !global.fetch) return Promise.resolve(null);
    return global.fetch(base + '/license/bind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: key, deviceId: deviceId() })
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (json) {
        if (json && json.ok === false && json.error === 'used') throw err('used', '다른 기기에서 사용된 키입니다.');
        return json;
      });
    }).catch(function (e) {
      if (e && e.code === 'used') throw e;
      return null; /* Worker 미배포/네트워크 오류 → 검로드 사용 횟수 검사로 대체 */
    });
  }

  /* 키 검증 — 성공하면 { until, purchase, uses } 반환, 실패하면 code 가 붙은 Error */
  function verify(key) {
    key = String(key || '').trim().toUpperCase();
    if (key.length < 8) return Promise.reject(err('invalid', '키를 정확히 입력해 주세요.'));
    if (!global.fetch) return Promise.reject(err('browser', '이 브라우저에서는 확인할 수 없습니다.'));

    var prev = readSaved();
    var firstOnDevice = !(prev && prev.key === key);

    var body = new URLSearchParams();
    body.set('product_id', PRODUCT_ID);
    body.set('license_key', key);
    /* 이 기기 첫 등록만 사용 횟수를 올려, 한 키를 여러 기기에서 쓰지 못하게 합니다. */
    body.set('increment_uses_count', firstOnDevice ? 'true' : 'false');

    return global.fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    }).catch(function () {
      /* 네트워크 단절·차단 → 사용자 문구로 바꿉니다(원문 오류 노출 금지). */
      throw err('network', '키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }).then(function (res) {
      return res.json().catch(function () { return { success: false }; }).then(function (json) {
        if (!res.ok || !json || !json.success) throw err('invalid', '유효하지 않은 키입니다.');
        return json;
      });
    }).then(function (json) {
      var p = json.purchase || {};
      if (p.refunded) throw err('refunded', '환불된 결제의 키입니다.');
      if (p.disputed || p.chargebacked) throw err('refunded', '환불된 결제의 키입니다.');
      /* 다른 기기에서 이미 사용된 키 차단 */
      var uses = Number(json.uses || 0);
      if (firstOnDevice && uses > 1) throw err('used', '이미 다른 기기에서 사용된 키입니다.');
      return bindDevice(key).then(function (bind) {
        if (bind && bind.ok === false && bind.error === 'used') throw err('used', '이미 다른 기기에서 사용된 키입니다.');
        return json;
      });
    }).then(function (json) {
      var p = json.purchase || {};
      var until = untilFromPurchase(p);
      /* 같은 키의 저장 기간이 더 길면 그대로 둡니다(기기 시계 오차로 기간이 줄지 않게). */
      if (prev && prev.key === key && prev.until && new Date(prev.until).getTime() > new Date(until).getTime()) until = prev.until;
      if (new Date(until).getTime() <= Date.now()) throw err('expired', '이용권 기간이 만료되었습니다.');
      var saved = {
        key: key, until: until, checkedAt: new Date().toISOString(),
        email: p.email || '', deviceId: deviceId(), uses: Number(json.uses || 0)
      };
      writeSaved(saved);
      return { until: until, purchase: p, uses: Number(json.uses || 0) };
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
    deviceId: deviceId,
    buyUrl: function () { return BUY_URL + '?wanted=true'; }
  };
})(window);
