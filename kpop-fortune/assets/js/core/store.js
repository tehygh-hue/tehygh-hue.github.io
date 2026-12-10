/*!
 * KPF Store — 클라이언트 저장소(정적 호스팅 MVP). 서버 DB 없이 localStorage에 저장합니다.
 * 실제 서비스 전환 시 이 파일의 함수 시그니처만 유지하면 서버 API(core/api.js)로 교체할 수 있습니다.
 *
 * v2 (2026-12-08 보고서 6장 반영)
 *  - 단건 결제는 1회/기간 한정: 상세 궁합 = 선택 아이돌 1명 × 당일, 사주/기념일 = 30일 열람
 *  - 월 구독(₩6,900)만 전체 무제한 + 광고 제거 + 최애 3명 알림
 *  - 1클릭 해지 + 환불 신청/처리, 다크패턴 없음
 *  - 별 포인트, 연속 출석, 동의 이력, 관리자 비활성화/문구 편집/환불
 */
(function (global) {
  'use strict';
  var KEY = 'kpf.state.v2';

  var defaults = {
    users: {},
    session: null,
    favorites: {},
    history: {},
    payments: {},
    entitlements: {},
    coupons: {},
    stars: {},
    orders: {},
    attendance: {},
    consents: {},
    subscriptions: {},
    refunds: [],
    admin: { unlocked: false, overrides: emptyOverrides() },
    settings: { bannerClosed: '', lang: 'ko', tarotDraws: {}, adDraws: {}, alertDemo: true, alertsMax: 3, scoreCoef: null },
    meta: { createdAt: new Date().toISOString(), version: 2 }
  };

  function emptyOverrides() {
    return {
      groups: [], members: [], membersEdited: {}, removed: [], inactive: [],
      tarotCards: {}, groupsEdited: {}, spreads: [], sajuTexts: {}
    };
  }

  var state = null;

  function load() {
    if (state) return state;
    try {
      var raw = global.localStorage.getItem(KEY) || global.localStorage.getItem('kpf.state.v1');
      state = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(defaults));
    } catch (e) {
      state = JSON.parse(JSON.stringify(defaults));
    }
    if (!state.admin) state.admin = { unlocked: false, overrides: emptyOverrides() };
    if (!state.admin.overrides) state.admin.overrides = emptyOverrides();
    var ov = state.admin.overrides;
    Object.keys(emptyOverrides()).forEach(function (k) { if (ov[k] === undefined) ov[k] = emptyOverrides()[k]; });
    ['users', 'favorites', 'history', 'payments', 'entitlements', 'coupons', 'stars', 'orders', 'attendance', 'consents', 'subscriptions'].forEach(function (k) {
      if (!state[k]) state[k] = {};
    });
    if (!Array.isArray(state.refunds)) state.refunds = [];
    if (!state.settings) state.settings = {};
    ['tarotDraws', 'adDraws'].forEach(function (k) { if (!state.settings[k]) state.settings[k] = {}; });
    if (state.settings.lang === undefined) state.settings.lang = 'ko';
    return state;
  }

  function save() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('저장 실패', e);
    }
    /* 서버 계정으로 로그인한 경우 변경분을 자동 저장합니다(core/sync.js, 디바운스). */
    try {
      if (global.KPF && global.KPF.sync && global.KPF.sync.onLocalChange) global.KPF.sync.onLocalChange();
    } catch (e) { }
  }

  function reset() {
    state = JSON.parse(JSON.stringify(defaults));
    save();
  }

  /* ---------- 인증 ---------- */
  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('00' + b.toString(16)).slice(-2);
    }).join('');
  }
  function hashPass(pass, salt) {
    var msg = salt + '|' + pass + '|kpf';
    if (global.crypto && global.crypto.subtle) {
      return global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg)).then(toHex);
    }
    return Promise.resolve('f' + global.KPF.saju.hash(msg).toString(16));
  }
  function salt() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function migrateGuest(email) {
    var s = load();
    var g = '_guest';
    if (!s.favorites[g] && !s.history[g]) return;
    if (s.favorites[g] && s.favorites[g].length) {
      s.favorites[email] = (s.favorites[email] || []).concat(s.favorites[g].filter(function (id) {
        return (s.favorites[email] || []).indexOf(id) < 0;
      }));
      s.favorites[g] = [];
    }
    if (s.history[g]) {
      s.history[email] = s.history[email] || {};
      Object.keys(s.history[g]).forEach(function (id) {
        s.history[email][id] = Object.assign({}, s.history[g][id], s.history[email][id] || {});
      });
      delete s.history[g];
    }
    save();
  }

  function findUserByEmail(email) {
    var s = load();
    var key = String(email || '').trim().toLowerCase();
    return s.users[key] ? Object.assign({ email: key }, s.users[key]) : null;
  }

  function signup(payload) {
    var sy = global.KPF && global.KPF.sync;
    if (sy && sy.enabled && sy.enabled()) return sy.register(payload);
    var s = load();
    var email = String(payload.email || '').trim().toLowerCase();
    if (!payload.consent || !payload.consent.terms || !payload.consent.privacy) {
      return Promise.reject(new Error('이용약관과 개인정보 처리방침에 동의해야 가입할 수 있습니다.'));
    }
    if (!/^[^@\s]+@[^@\s]+$/.test(email) || email.indexOf('.') < 0) return Promise.reject(new Error('이메일 형식이 올바르지 않습니다.'));
    if (!payload.password || payload.password.length < 4) return Promise.reject(new Error('비밀번호는 4자 이상으로 정해 주세요.'));
    if (s.users[email]) return Promise.reject(new Error('이미 가입된 이메일입니다. 로그인해 주세요.'));
    var sl = salt();
    return hashPass(payload.password, sl).then(function (h) {
      s.users[email] = {
        name: payload.name || '이용자',
        pass: h,
        salt: sl,
        birth: payload.birth || null,
        createdAt: new Date().toISOString()
      };
      s.consents[email] = {
        terms: payload.consent.termsAt || new Date().toISOString(),
        privacy: payload.consent.privacyAt || new Date().toISOString(),
        age14: !!payload.consent.age14,
        marketing: !!payload.consent.marketing
      };
      s.session = email;
      migrateGuest(email);
      save();
      return email;
    });
  }

  function login(email, password) {
    var sy = global.KPF && global.KPF.sync;
    if (sy && sy.enabled && sy.enabled()) return sy.login(email, password);
    var s = load();
    var key = String(email || '').trim().toLowerCase();
    var u = s.users[key];
    if (!u) return Promise.reject(new Error('가입된 이메일이 없습니다.'));
    return hashPass(password, u.salt).then(function (h) {
      if (h !== u.pass) throw new Error('비밀번호가 맞지 않습니다.');
      s.session = key;
      migrateGuest(key);
      save();
      return key;
    });
  }

  function logout() {
    var sy = global.KPF && global.KPF.sync;
    if (sy && sy.enabled && sy.enabled() && sy.session && sy.session()) return sy.logout();
    logoutLocal();
  }

  /* 서버 세션 정리 후 로컬 세션만 닫습니다(sync.js용 — 다시 위임하지 않음). */
  function logoutLocal() {
    var s = load();
    s.session = null;
    save();
  }

  /* 서버에서 인증된 계정을 로컬 세션으로 엽니다. 비밀번호는 서버에만 있습니다. */
  function setSession(email, profile) {
    var s = load();
    var key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    if (!s.users[key]) s.users[key] = { server: true, name: '이용자' };
    var u = s.users[key];
    u.server = true;
    u.email = key;
    if (profile) {
      if (profile.name) u.name = String(profile.name).slice(0, 40);
      if (profile.birth) u.birth = profile.birth;
      if (profile.createdAt && !u.createdAt) u.createdAt = profile.createdAt;
      /* 서버에 남은 동의 이력을 이 기기에도 옮겨 '동의 이력' 화면이 비지 않게 합니다. */
      if (profile.consent && (profile.consent.terms || profile.consent.privacy)) {
        var c = s.consents[key] || {};
        s.consents[key] = {
          terms: c.terms || profile.consent.terms || null,
          privacy: c.privacy || profile.consent.privacy || null,
          age14: !!(c.age14 || profile.consent.age14),
          marketing: !!(c.marketing || profile.consent.marketing)
        };
      }
    }
    if (!u.birth && s.users[key].birth === undefined) u.birth = null;
    s.session = key;
    migrateGuest(key);
    save();
    return currentUser();
  }

  /* 게스트(비로그인)로 쌓은 별·출석·권한을 로그인한 계정으로 옮깁니다(1회). */
  function adoptGuest() {
    var s = load();
    var g = '_guest';
    var key = s.session;
    if (!key || key === g) return false;
    var moved = false;

    if (s.stars[g] !== undefined) {
      s.stars[key] = (s.stars[key] || 0) + Number(s.stars[g] || 0);
      delete s.stars[g]; moved = true;
    }
    if (s.coupons[g]) {
      s.coupons[key] = s.coupons[key] || {};
      Object.keys(s.coupons[g]).forEach(function (k) {
        s.coupons[key][k] = (s.coupons[key][k] || 0) + Number(s.coupons[g][k] || 0);
      });
      delete s.coupons[g]; moved = true;
    }
    if (s.attendance[g]) {
      var ag = s.attendance[g];
      var ak = attendanceFor(key);
      ak.days = ak.days.concat((ag.days || []).filter(function (d) { return ak.days.indexOf(d) < 0; })).sort().slice(-120);
      ak.streak = Math.max(ak.streak || 0, ag.streak || 0);
      ak.total = Math.max(ak.total || 0, ag.total || 0);
      if (!ak.last || (ag.last && ag.last > ak.last)) ak.last = ag.last;
      delete s.attendance[g]; moved = true;
    }
    ['entitlements', 'payments'].forEach(function (k) {
      if (Array.isArray(s[k][g])) {
        s[k][key] = (s[k][key] || []).concat(s[k][g]);
        delete s[k][g]; moved = true;
      }
    });
    if (s.orders[g]) {
      s.orders[key] = Object.assign({}, s.orders[g], s.orders[key] || {});
      delete s.orders[g]; moved = true;
    }
    if (s.subscriptions[g]) {
      if (!s.subscriptions[key]) s.subscriptions[key] = s.subscriptions[g];
      delete s.subscriptions[g]; moved = true;
    }
    if (s.consents[g]) {
      if (!s.consents[key]) s.consents[key] = s.consents[g];
      delete s.consents[g]; moved = true;
    }
    if (moved) save();
    return moved;
  }

  function attendanceFor(k) {
    var s = load();
    if (!s.attendance[k]) s.attendance[k] = { days: [], streak: 0, last: null, total: 0 };
    return s.attendance[k];
  }

  /* 이 기기에만 있는(서버로 아직 옮기지 않은) 계정 — 서버 로그인 실패 시 1회 이전에 씁니다. */
  function localAccount(email) {
    var s = load();
    var key = String(email || '').trim().toLowerCase();
    var u = s.users[key];
    if (!u || !u.pass || !u.salt) return null;
    return Object.assign({ email: key }, u);
  }

  function checkLocalPassword(email, password) {
    var u = localAccount(email);
    if (!u) return Promise.resolve(false);
    return hashPass(password, u.salt).then(function (h) { return h === u.pass; });
  }

  /* sync.js 가 서버 로그인 대신 쓸 수 있는 로컬 검증 로그인(위임 없음). */
  function loginLocal(email, password) {
    var s = load();
    var key = String(email || '').trim().toLowerCase();
    var u = s.users[key];
    if (!u || !u.pass) return Promise.reject(new Error('가입된 이메일이 없습니다.'));
    return hashPass(password, u.salt).then(function (h) {
      if (h !== u.pass) throw new Error('비밀번호가 맞지 않습니다.');
      s.session = key;
      migrateGuest(key);
      save();
      return key;
    });
  }

  function currentUser() {
    var s = load();
    if (!s.session) return null;
    var u = s.users[s.session];
    if (!u) return null;
    return Object.assign({ email: s.session }, u);
  }

  function updateBirth(birth) {
    var s = load();
    if (!s.session) return null;
    s.users[s.session].birth = birth;
    save();
    return currentUser();
  }

  function updateProfile(patch) {
    var s = load();
    if (!s.session) return null;
    Object.assign(s.users[s.session], patch || {});
    save();
    return currentUser();
  }

  /* 동의 기록 — 회원가입 전 게스트가 생년월일을 넣을 때도 남깁니다. */
  function recordConsent(scope, extra) {
    var s = load();
    var k = s.session || '_guest';
    s.consents[k] = Object.assign({}, s.consents[k] || {}, {
      [scope]: new Date().toISOString()
    }, extra || {});
    save();
    return s.consents[k];
  }
  function consentOf(k) {
    var s = load();
    return s.consents[k || s.session || '_guest'] || null;
  }
  function hasConsent(scope) {
    var c = consentOf();
    return !!(c && c[scope]);
  }

  /* ---------- 즐겨찾기 ---------- */
  function listKey() { return load().session || '_guest'; }

  function favorites() {
    var s = load();
    var k = listKey();
    if (!s.favorites[k]) s.favorites[k] = [];
    return s.favorites[k];
  }
  function isFavorite(id) { return favorites().indexOf(id) >= 0; }
  function toggleFavorite(id) {
    var s = load();
    var k = listKey();
    if (!s.favorites[k]) s.favorites[k] = [];
    var i = s.favorites[k].indexOf(id);
    if (i >= 0) s.favorites[k].splice(i, 1); else s.favorites[k].push(id);
    save();
    return i < 0;
  }

  /* ---------- 궁합 점수 기록 ---------- */
  function recordScore(idolId, dateStr, score) {
    var s = load();
    var k = listKey();
    if (!s.history[k]) s.history[k] = {};
    if (!s.history[k][idolId]) s.history[k][idolId] = {};
    s.history[k][idolId][dateStr] = score;
    var keys = Object.keys(s.history[k][idolId]).sort();
    while (keys.length > 400) { delete s.history[k][idolId][keys.shift()]; }
    save();
  }

  function historyFor(idolId) {
    var s = load();
    var k = listKey();
    return (s.history[k] && s.history[k][idolId]) || {};
  }

  function historySeries(idolId, days) {
    days = days || 14;
    var h = historyFor(idolId);
    var out = [];
    var SJ = global.KPF.saju;
    var today = SJ ? SJ.todayParts() : { y: 2000, m: 1, d: 1 };
    for (var i = days - 1; i >= 0; i--) {
      var p = SJ ? SJ.addDays(today, -i) : today;
      var key = p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0');
      out.push({ date: key, score: h[key] === undefined ? null : h[key] });
    }
    return out;
  }

  /* ---------- 상품 ---------- */
  var PLANS = {
    detail: { id: 'detail', name: '오늘의 상세 궁합', price: 1900, period: '1회 · 아이돌 1명 · 당일', kind: 'single', scopeDays: 1, desc: '선택한 아이돌 1명의 오늘 상세 궁합 5개 항목' },
    saju: { id: 'saju', name: '정통 사주 리포트', price: 4900, period: '1회 · 30일 열람', kind: 'single', scopeDays: 30, desc: '사주팔자·십신·용신·신살·대운·연애·재물·직장·결혼·인연운' },
    anniv: { id: 'anniv', name: '최애 기념일 리포트', price: 3900, period: '1회 · 30일 열람', kind: 'single', scopeDays: 30, desc: '최애의 생일·데뷔일 맞춤 궁합과 다음 기념일 D-Day 캘린더' },
    stars_1100: { id: 'stars_1100', name: '별 30개', price: 1100, period: '1회', kind: 'stars', stars: 30, desc: '타로 추가 뽑기·카드 아트' },
    stars_3300: { id: 'stars_3300', name: '별 100개', price: 3300, period: '1회', kind: 'stars', stars: 100, desc: '타로 추가 뽑기·카드 아트 (10% 보너스)' },
    stars_5500: { id: 'stars_5500', name: '별 180개', price: 5500, period: '1회', kind: 'stars', stars: 180, desc: '타로 추가 뽑기·카드 아트 (20% 보너스)' },
    monthly: { id: 'monthly', name: '프리미엄 구독', price: 6900, period: '월', kind: 'subscription', scopeDays: 30, desc: '모든 상세 궁합·사주 리포트 무제한 · 광고 제거 · 최애 3명 아침 알림' }
  };

  var TAROT_EXTRA_COST = 3;

  /* ---------- 주문·결제 (서버 흐름 모사: prepare → confirm) ----------
   * 금액 변경 거절 · 같은 주문 재확인 시 권한 1건(멱등)을 지킵니다. */
  function prepareOrder(productCode, opts) {
    opts = opts || {};
    var s = load();
    var k = listKey();
    var def = PLANS[productCode];
    if (!def) return { ok: false, code: 400, message: '알 수 없는 상품입니다.' };
    if (productCode === 'detail' && !opts.memberId) return { ok: false, code: 400, message: '상세 궁합은 아이돌을 먼저 선택해야 합니다.' };
    if (!s.orders[k]) s.orders[k] = {};
    var id = 'ORD-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 9000 + 1000);
    var order = {
      id: id, product: productCode, amount: def.price,
      memberId: opts.memberId || null,
      targetDate: productCode === 'detail' ? todayISO() : null,
      status: 'ready', at: new Date().toISOString(), entitlementId: null
    };
    s.orders[k][id] = order;
    save();
    return { ok: true, order: order };
  }

  function confirmOrder(orderId, paidAmount) {
    var s = load();
    var k = listKey();
    var order = (s.orders[k] || {})[orderId];
    if (!order) return { ok: false, code: 404, message: '주문을 찾을 수 없습니다.' };
    /* 멱등: 이미 승인된 주문은 같은 결과를 그대로 돌려줍니다. */
    if (order.status === 'paid') {
      return { ok: true, idempotent: true, order: order, message: '이미 승인된 주문입니다.' };
    }
    if (Number(paidAmount) !== Number(order.amount)) {
      return { ok: false, code: 400, message: '결제 금액이 주문 금액과 다릅니다.' };
    }
    var def = PLANS[order.product];
    var receipt = addPayment({
      plan: order.product, amount: order.amount, idolId: order.memberId,
      method: '데모 카드', status: 'paid'
    });
    if (def.kind === 'stars') {
      addStars(def.stars, def.name + ' 구매');
      order.status = 'paid';
      order.paymentId = receipt.id;
      save();
      return { ok: true, order: order, receipt: receipt, stars: def.stars };
    }
    var ent = grant(order.product, { idolId: order.memberId, paymentId: receipt.id, by: 'purchase' });
    order.status = 'paid';
    order.paymentId = receipt.id;
    order.entitlementId = (ent.at || '') + '|' + order.product;
    save();
    return { ok: true, order: order, receipt: receipt, entitlement: ent };
  }

  function orderById(id) {
    var s = load();
    return (s.orders[listKey()] || {})[id] || null;
  }

  function addPayment(p) {
    var s = load();
    var k = listKey();
    if (!s.payments[k]) s.payments[k] = [];
    var receipt = {
      id: 'KPF-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 9000 + 1000),
      at: new Date().toISOString(),
      plan: p.plan,
      planName: (PLANS[p.plan] || {}).name || p.plan,
      amount: p.amount,
      idolId: p.idolId || null,
      method: p.method || '데모 카드',
      status: p.status || 'paid',
      refunded: false,
      demo: p.demo !== false
    };
    s.payments[k].unshift(receipt);
    save();
    return receipt;
  }

  function payments() {
    var s = load();
    return (s.payments[listKey()] || []);
  }

  function endOfDayISO(dateParts) {
    var SJ = global.KPF.saju;
    var p = dateParts || SJ.todayParts();
    var n = SJ.addDays(p, 1);
    return new Date(Date.UTC(n.y, n.m - 1, n.d, -9, 0, 0)).toISOString(); /* KST 자정 */
  }

  /* 권한 부여: 단건은 기간 한정, 구독만 전체 무제한 */
  function grant(plan, opts) {
    opts = opts || {};
    var s = load();
    var k = listKey();
    if (!s.entitlements[k]) s.entitlements[k] = [];
    var def = PLANS[plan] || {};
    var until = null;
    var dateScope = null;
    if (plan === 'detail') {
      dateScope = opts.date || global.KPF.saju.isoDate(global.KPF.saju.todayParts());
      until = endOfDayISO(global.KPF.saju.todayParts());
    } else if (def.scopeDays) {
      until = new Date(Date.now() + def.scopeDays * 86400000).toISOString();
    }
    s.entitlements[k].push({
      plan: plan, idolId: opts.idolId || null, at: new Date().toISOString(),
      until: until, date: dateScope, by: opts.by || 'purchase'
    });
    if (plan === 'monthly') {
      s.subscriptions[k] = {
        plan: 'monthly', startedAt: new Date().toISOString(), until: until,
        status: 'active', canceledAt: null, lastPaymentId: opts.paymentId || null, autoRenew: true
      };
    }
    save();
    return s.entitlements[k][s.entitlements[k].length - 1];
  }

  function entitlements() {
    var s = load();
    var list = (s.entitlements[listKey()] || []).filter(function (e) {
      return !e.until || new Date(e.until).getTime() > Date.now();
    });
    return list;
  }

  function todayISO() { return global.KPF.saju.isoDate(global.KPF.saju.todayParts()); }

  function hasEntitlement(plan, idolId) {
    if (!load().session && !favorites()) { /* guest still has its own key */ }
    var list = entitlements();
    var today = todayISO();
    var monthly = list.some(function (e) { return e.plan === 'monthly'; });
    if (monthly) return true;
    if (plan === 'detail') {
      return list.some(function (e) {
        return e.plan === 'detail' && (!idolId || e.idolId === idolId) && e.date === today;
      });
    }
    return list.some(function (e) {
      if (e.plan !== plan) return false;
      if (idolId && e.idolId && e.idolId !== idolId) return false;
      return true;
    });
  }

  function isPremium() {
    return entitlements().some(function (e) { return e.plan === 'monthly'; });
  }

  function subscription() {
    var s = load();
    var k = listKey();
    var sub = s.subscriptions[k];
    if (!sub) return null;
    sub.active = sub.status === 'active' && new Date(sub.until).getTime() > Date.now();
    return sub;
  }

  /* 1클릭 해지 — 유지 장치(재확인·할인 제안) 없이 즉시 처리. 남은 기간은 그대로 사용. */
  function cancelSubscription(reason) {
    var s = load();
    var k = listKey();
    var sub = s.subscriptions[k];
    if (!sub || sub.status !== 'active') return { ok: false, message: '진행 중인 구독이 없습니다.' };
    sub.status = 'canceled';
    sub.canceledAt = new Date().toISOString();
    sub.cancelReason = reason || '';
    sub.autoRenew = false;
    save();
    return {
      ok: true,
      until: sub.until,
      refundable: refundEligible(sub),
      message: '구독을 해지했습니다. ' + new Date(sub.until).toLocaleDateString('ko-KR') + '까지는 그대로 이용할 수 있고, 다음 결제는 없습니다.'
    };
  }

  function refundEligible(sub) {
    if (!sub) return false;
    var started = new Date(sub.startedAt).getTime();
    return (Date.now() - started) <= 7 * 86400000;
  }

  /* 환불 신청 — 7일 이내 결제 건. 관리자 처리(승인) 시 권한 회수 + 결제 취소 기록 */
  function requestRefund(reason) {
    var s = load();
    var k = listKey();
    var sub = s.subscriptions[k];
    var lastPay = payments().filter(function (p) { return p.plan === 'monthly' && !p.refunded; })[0];
    var req = {
      id: 'RFD-' + Date.now().toString(36).toUpperCase(),
      owner: k, at: new Date().toISOString(),
      paymentId: lastPay ? lastPay.id : null,
      amount: lastPay ? lastPay.amount : (PLANS.monthly.price),
      reason: reason || '단순 변심',
      status: 'requested'
    };
    s.refunds.unshift(req);
    save();
    return req;
  }

  function refunds(owner) {
    var s = load();
    return s.refunds.filter(function (r) { return !owner || r.owner === owner; });
  }

  /* ---------- 별 포인트 / 출석 ---------- */
  function stars() { var s = load(); return s.stars[listKey()] || 0; }
  function addStars(n, reason) {
    var s = load();
    var k = listKey();
    s.stars[k] = Math.max(0, (s.stars[k] || 0) + n);
    if (!s.starLog) s.starLog = [];
    s.starLog.unshift({ at: new Date().toISOString(), n: n, reason: reason || '' });
    s.starLog = s.starLog.slice(0, 60);
    save();
    return s.stars[k];
  }
  function spendStars(n, reason) {
    var s = load();
    var k = listKey();
    if ((s.stars[k] || 0) < n) return false;
    s.stars[k] -= n;
    if (!s.starLog) s.starLog = [];
    s.starLog.unshift({ at: new Date().toISOString(), n: -n, reason: reason || '' });
    save();
    return true;
  }

  function attendance() {
    var s = load();
    var k = listKey();
    if (!s.attendance[k]) s.attendance[k] = { days: [], streak: 0, last: null, total: 0 };
    return s.attendance[k];
  }

  function checkIn() {
    var s = load();
    var k = listKey();
    if (!s.attendance[k]) s.attendance[k] = { days: [], streak: 0, last: null, total: 0 };
    var a = s.attendance[k];
    var today = todayISO();
    if (a.last === today) return { isNew: false, streak: a.streak, reward: null };
    var yesterday = global.KPF.saju.isoDate(global.KPF.saju.addDays(global.KPF.saju.todayParts(), -1));
    var usedShield = false;
    if (a.last === yesterday) {
      a.streak = a.streak + 1;
    } else if (a.last && (s.settings.streakShields || 0) > 0) {
      /* 하루를 건너뛰었지만 보호권이 있으면 연속 출석을 지켜 줍니다 (Phase 5-2). */
      s.settings.streakShields = (s.settings.streakShields || 0) - 1;
      usedShield = true;
      a.streak = a.streak + 1;
    } else {
      a.streak = 1;
    }
    a.last = today;
    a.total = (a.total || 0) + 1;
    if (a.days.indexOf(today) < 0) a.days.push(today);
    a.days = a.days.slice(-120);
    var reward = null;
    if (usedShield) {
      reward = { type: 'shield', text: '보호권으로 연속 출석을 지켰어요 (' + a.streak + '일째)' };
    }
    if (a.streak % 7 === 0) {
      if (!s.coupons[k]) s.coupons[k] = {};
      s.coupons[k].detail = (s.coupons[k].detail || 0) + 1;
      reward = { type: 'coupon', text: a.streak + '일 연속 출석! 상세 궁합 무료 열람권 1장을 받았어요.' };
    }
    if (a.streak % 30 === 0) {
      var cfg30 = global.KPF.config ? Number(global.KPF.config.val('streak.day30Stars', 500)) : 500;
      s.stars[k] = (s.stars[k] || 0) + cfg30;
      reward = { type: 'stars', text: a.streak + '일 연속 출석! 별 ' + cfg30 + '개를 받았어요.' };
    }
    if (a.streak % 100 === 0) {
      var cfg100 = global.KPF.config ? Number(global.KPF.config.val('streak.day100Stars', 1000)) : 1000;
      s.stars[k] = (s.stars[k] || 0) + cfg100;
      s.settings.streak100Badge = today;
      reward = { type: 'badge', text: a.streak + '일 연속 출석! 배지와 별 ' + cfg100 + '개를 받았어요.' };
    }
    save();
    return { isNew: true, streak: a.streak, reward: reward, shieldUsed: usedShield };
  }

  /* ---------- Phase 5-2: 타로 도감 · 오늘의 미션 · 스트릭 보호권 ---------- */
  function dexMap() {
    var s = load();
    if (!s.settings.dex || typeof s.settings.dex !== 'object') s.settings.dex = {};
    return s.settings.dex;
  }
  function recordDex(cardId, reversed) {
    var s = load();
    var d = dexMap();
    var key = String(cardId);
    var rec = d[key] || { up: 0, rev: 0, first: todayISO() };
    if (reversed) rec.rev = (rec.rev || 0) + 1; else rec.up = (rec.up || 0) + 1;
    rec.last = todayISO();
    d[key] = rec;
    s.settings.dex = d;
    save();
    return rec;
  }
  function dexOf(cardId) { return dexMap()[String(cardId)] || null; }
  function dexStats(totalIds) {
    var d = dexMap();
    var ids = Object.keys(d);
    var up = 0, rev = 0, both = 0;
    ids.forEach(function (id) {
      if (d[id].up) up += 1;
      if (d[id].rev) rev += 1;
      if (d[id].up && d[id].rev) both += 1;
    });
    var total = totalIds || 22;
    return {
      cards: ids.length, upright: up, reversed: rev, both: both, total: total,
      rate: Math.round((up + rev) / (total * 2) * 100), full: Math.round(both / total * 100)
    };
  }
  function luckyBadges() { var s = load(); return s.settings.luckyBadges || []; }
  function streakShields() { return load().settings.streakShields || 0; }
  function buyStreakShield(cost) {
    var cfg = global.KPF.config;
    var c = cost !== undefined ? cost : (cfg ? Number(cfg.val('streak.shieldCost', 10)) : 10);
    var max = cfg ? Number(cfg.val('streak.shieldMax', 3)) : 3;
    if (streakShields() >= max) return { ok: false, message: '보호권은 최대 ' + max + '장까지 보유할 수 있어요.' };
    if (!spendStars(c, '스트릭 보호권')) return { ok: false, message: '별이 부족합니다 (필요 ' + c + '개)' };
    var s = load();
    s.settings.streakShields = (s.settings.streakShields || 0) + 1;
    save();
    return { ok: true, shields: s.settings.streakShields, cost: c };
  }

  function missions() {
    var s = load();
    var today = todayISO();
    if (!s.settings.missions || s.settings.missions.date !== today) {
      s.settings.missions = { date: today, fortune: false, tarot: false, share: false, claimed: {}, allClaimed: false };
      save();
    }
    var m = s.settings.missions;
    if (!m.claimed) m.claimed = {};
    return m;
  }
  function missionRules() {
    var cfg = global.KPF.config;
    function n(k, d) { return cfg ? Number(cfg.val('missions.' + k, d)) : d; }
    return { fortune: n('fortune', 1), tarot: n('tarot', 1), share: n('share', 1), all: n('allDone', 3) };
  }
  function completeMission(key) {
    var m = missions();
    if (m[key]) return false;
    m[key] = true;
    save();
    return true;
  }
  /* 완료한 미션 보상을 한 번에 수령 (항목별 1회 + 모두 완료 보너스) */
  function claimMissions() {
    var m = missions();
    var r = missionRules();
    var gained = 0;
    ['fortune', 'tarot', 'share'].forEach(function (k) {
      if (m[k] && !m.claimed[k]) { gained += r[k]; m.claimed[k] = true; }
    });
    var allDone = !!(m.fortune && m.tarot && m.share);
    if (allDone && !m.claimed.all) { gained += r.all; m.claimed.all = true; m.allClaimed = true; }
    if (gained > 0) { addStars(gained, '오늘의 미션'); save(); }
    return { ok: gained > 0, gained: gained, allDone: allDone, missions: m };
  }


  function coupons() {
    var s = load();
    var k = listKey();
    if (!s.coupons[k]) s.coupons[k] = {};
    return s.coupons[k];
  }
  function useDetailCoupon(idolId) {
    var s = load();
    var k = listKey();
    if (!s.coupons[k] || !s.coupons[k].detail) return false;
    s.coupons[k].detail -= 1;
    save();
    grant('detail', { idolId: idolId, by: 'coupon' });
    return true;
  }

  /* 타로: 하루 1회 무료, 추가 뽑기는 별 3개 또는 데모 리워드 광고 */
  function tarotQuota() {
    var s = load();
    var today = todayISO();
    var used = s.settings.tarotDraws[today] || 0;
    var ads = s.settings.adDraws[today] || 0;
    return { freeUsed: used, freeLeft: Math.max(0, 1 - used), adLeft: Math.max(0, 3 - ads), stars: stars(), cost: TAROT_EXTRA_COST };
  }
  function useTarotFree() {
    var s = load();
    var today = todayISO();
    s.settings.tarotDraws[today] = (s.settings.tarotDraws[today] || 0) + 1;
    save();
  }
  function useTarotAd() {
    var s = load();
    var today = todayISO();
    if ((s.settings.adDraws[today] || 0) >= 3) return false;
    s.settings.adDraws[today] = (s.settings.adDraws[today] || 0) + 1;
    save();
    return true;
  }
  function useTarotStars() {
    return spendStars(TAROT_EXTRA_COST, '타로 추가 뽑기');
  }

  /* ---------- 관리자 ----------
   * PIN 평문은 코드에 두지 않습니다. data/config.json 의 adminPinHash(SHA-256 hex)와
   * crypto.subtle.digest('SHA-256', ...) 결과를 비교합니다. 해시가 비어 있으면 잠금 해제 불가.
   * 관리자 화면은 '편집 후 overrides.json 내보내기' 도구로만 씁니다(실제 반영은 파일 커밋).
   * TODO(Phase 6): Cloudflare Worker /admin/login(환경변수 ADMIN_PIN_HASH + 토큰)으로 교체 예정.
   */
  var ADMIN_LOCK_ATTEMPTS = 8;
  var ADMIN_LOCK_MS = 10 * 60 * 1000; /* 8회 연속 실패 시 10분 잠금 */

  function sha256Hex(str) {
    var subtle = global.crypto && global.crypto.subtle;
    if (!subtle || typeof TextEncoder === 'undefined') return Promise.reject(new Error('이 브라우저에서는 보안 해시를 사용할 수 없습니다.'));
    return subtle.digest('SHA-256', new TextEncoder().encode(String(str))).then(toHex);
  }

  /* 반환: Promise<{ok:boolean, code?:string, lockedFor?:number}> */
  function adminUnlock(pin) {
    var s = load();
    var now = Date.now();
    s.admin.attempts = s.admin.attempts || 0;
    if (s.admin.lockedUntil && s.admin.lockedUntil > now) {
      return Promise.resolve({ ok: false, code: 'locked', lockedFor: Math.ceil((s.admin.lockedUntil - now) / 60000) });
    }
    if (s.admin.lockedUntil && s.admin.lockedUntil <= now) { s.admin.lockedUntil = 0; s.admin.attempts = 0; }
    if (s.admin.attempts >= ADMIN_LOCK_ATTEMPTS) {
      s.admin.lockedUntil = now + ADMIN_LOCK_MS;
      s.admin.attempts = 0;
      save();
      return Promise.resolve({ ok: false, code: 'locked', lockedFor: Math.ceil(ADMIN_LOCK_MS / 60000) });
    }
    var cfg = (global.KPF && global.KPF.config) ? global.KPF.config : null;
    return (cfg ? cfg.ready() : Promise.resolve({})).then(function (c) {
      var hash = String((c && c.adminPinHash) || '').trim().toLowerCase();
      if (!hash) return { ok: false, code: 'no-hash' };
      return sha256Hex(pin).then(function (h) {
        if (h !== hash) {
          s.admin.attempts = (s.admin.attempts || 0) + 1;
          if (s.admin.attempts >= ADMIN_LOCK_ATTEMPTS) {
            s.admin.lockedUntil = Date.now() + ADMIN_LOCK_MS;
            s.admin.attempts = 0;
            save();
            return { ok: false, code: 'locked', lockedFor: Math.ceil(ADMIN_LOCK_MS / 60000) };
          }
          save();
          return { ok: false, code: 'mismatch', attemptsLeft: ADMIN_LOCK_ATTEMPTS - s.admin.attempts };
        }
        s.admin.unlocked = true;
        s.admin.attempts = 0;
        s.admin.lockedUntil = 0;
        s.admin.unlockedAt = new Date().toISOString();
        save();
        return { ok: true };
      });
    }).catch(function (e) {
      return { ok: false, code: 'crypto-error', message: e && e.message };
    });
  }
  function adminLock() {
    var s = load();
    s.admin.unlocked = false;
    save();
  }
  function isAdmin() {
    var a = load().admin;
    if (!a.unlocked) return false;
    /* 2시간이 지나면 다시 잠급니다(공용 기기 대비). */
    if (a.unlockedAt && Date.now() - new Date(a.unlockedAt).getTime() > 2 * 3600 * 1000) {
      a.unlocked = false; save(); return false;
    }
    return true;
  }
  function adminAttempts() { var a = load().admin; return { attempts: a.attempts || 0, lockedUntil: a.lockedUntil || 0 }; }
  function overrides() { return load().admin.overrides; }
  function setOverrides(mutator) {
    var s = load();
    mutator(s.admin.overrides);
    save();
  }
  function setIdolActive(id, active) {
    setOverrides(function (ov) {
      var i = ov.inactive.indexOf(id);
      if (active && i >= 0) ov.inactive.splice(i, 1);
      if (!active && i < 0) ov.inactive.push(id);
    });
  }
  function isIdolActive(id) {
    return overrides().inactive.indexOf(id) < 0;
  }
  function setSajuText(key, title, body) {
    setOverrides(function (ov) {
      ov.sajuTexts[key] = { title: title, body: body };
    });
  }
  function sajuTexts() { return overrides().sajuTexts || {}; }

  /* 관리자: 구독 해지/환불 처리 */
  function adminCancelSubscription(email, opts) {
    opts = opts || {};
    var s = load();
    var sub = s.subscriptions[email];
    if (!sub) return { ok: false, message: '구독 기록이 없습니다.' };
    sub.status = 'canceled';
    sub.canceledAt = new Date().toISOString();
    sub.autoRenew = false;
    if (opts.refund) {
      (s.entitlements[email] || []).forEach(function (e) { if (e.plan === 'monthly') e.until = new Date().toISOString(); });
      var pays = (s.payments[email] || []).filter(function (p) { return p.plan === 'monthly' && !p.refunded; });
      pays.forEach(function (p) { p.refunded = true; p.status = 'refunded'; });
      s.refunds.unshift({
        id: 'RFD-' + Date.now().toString(36).toUpperCase(),
        owner: email, at: new Date().toISOString(),
        paymentId: pays[0] ? pays[0].id : null,
        amount: pays.reduce(function (a, p) { return a + p.amount; }, 0),
        reason: opts.reason || '관리자 처리', status: 'refunded', processedAt: new Date().toISOString()
      });
    }
    save();
    return { ok: true };
  }

  function approveRefund(refundId) {
    var s = load();
    var r = s.refunds.filter(function (x) { return x.id === refundId; })[0];
    if (!r) return false;
    r.status = 'refunded';
    r.processedAt = new Date().toISOString();
    (s.payments[r.owner] || []).forEach(function (p) {
      if (p.id === r.paymentId) { p.refunded = true; p.status = 'refunded'; }
    });
    (s.entitlements[r.owner] || []).forEach(function (e) {
      if (e.plan === 'monthly') e.until = new Date().toISOString();
    });
    if (s.subscriptions[r.owner]) { s.subscriptions[r.owner].status = 'canceled'; s.subscriptions[r.owner].autoRenew = false; }
    save();
    return true;
  }

  function setSetting(k, v) {
    var s = load();
    s.settings[k] = v;
    save();
  }
  function setting(k) { return load().settings[k]; }

  /* ---------- 데이터 덮어쓰기(관리자 편집 반영) ---------- */
  function applyIdolOverrides(base) {
    var ov = overrides();
    var groups = base.groups.map(function (g) { return Object.assign({}, g); });
    var members = base.members.map(function (m) { return Object.assign({}, m); });

    groups.forEach(function (g) {
      if (ov.groupsEdited && ov.groupsEdited[g.id]) Object.assign(g, ov.groupsEdited[g.id]);
    });
    members.forEach(function (m) {
      if (ov.membersEdited && ov.membersEdited[m.id]) Object.assign(m, ov.membersEdited[m.id]);
    });
    (ov.groups || []).forEach(function (g) {
      if (!groups.some(function (x) { return x.id === g.id; })) groups.push(Object.assign({}, g));
    });
    (ov.members || []).forEach(function (m) {
      if (!members.some(function (x) { return x.id === m.id; })) members.push(Object.assign({}, m));
    });
    var removed = ov.removed || [];
    var inactive = ov.inactive || [];
    members = members.filter(function (m) { return removed.indexOf(m.id) < 0; });
    members.forEach(function (m) {
      if (inactive.indexOf(m.id) >= 0) m.active = false;
    });
    return { groups: groups, members: members, version: base.version, updated: base.updated };
  }

  function applyTarotOverrides(base) {
    var ov = overrides();
    var cards = base.cards.map(function (c) {
      var ed = ov.tarotCards && (ov.tarotCards[c.id] || ov.tarotCards[String(c.num)]);
      return ed ? Object.assign({}, c, ed) : Object.assign({}, c);
    });
    var spreads = base.spreads.map(function (s) { return Object.assign({}, s); });
    (ov.spreads || []).forEach(function (s) {
      var i = spreads.findIndex(function (x) { return x.id === s.id; });
      if (i >= 0) spreads[i] = Object.assign(spreads[i], s);
    });
    return { cards: cards, spreads: spreads, version: base.version, decks: base.decks };
  }

  function exportState() {
    return JSON.stringify(load(), null, 2);
  }

  function allPayments() {
    var s = load();
    var all = [];
    Object.keys(s.payments || {}).forEach(function (k) {
      (s.payments[k] || []).forEach(function (p) { all.push(Object.assign({ _owner: k }, p)); });
    });
    return all.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }

  global.KPF = global.KPF || {};
  global.KPF.store = {
    PLANS: PLANS, TAROT_EXTRA_COST: TAROT_EXTRA_COST,
    load: load, save: save, reset: reset,
    signup: signup, login: login, logout: logout, logoutLocal: logoutLocal, currentUser: currentUser,
    setSession: setSession, adoptGuest: adoptGuest,
    localAccount: localAccount, checkLocalPassword: checkLocalPassword, loginLocal: loginLocal,
    findUserByEmail: findUserByEmail, updateBirth: updateBirth, updateProfile: updateProfile,
    recordConsent: recordConsent, consentOf: consentOf, hasConsent: hasConsent,
    favorites: favorites, isFavorite: isFavorite, toggleFavorite: toggleFavorite,
    recordScore: recordScore, historyFor: historyFor, historySeries: historySeries,
    prepareOrder: prepareOrder, confirmOrder: confirmOrder, orderById: orderById,
    addPayment: addPayment, payments: payments, allPayments: allPayments, grant: grant,
    entitlements: entitlements, hasEntitlement: hasEntitlement, isPremium: isPremium,
    subscription: subscription, cancelSubscription: cancelSubscription, refundEligible: refundEligible,
    requestRefund: requestRefund, refunds: refunds, approveRefund: approveRefund,
    stars: stars, addStars: addStars, spendStars: spendStars,
    attendance: attendance, checkIn: checkIn, coupons: coupons, useDetailCoupon: useDetailCoupon,
    dexMap: dexMap, recordDex: recordDex, dexOf: dexOf, dexStats: dexStats, luckyBadges: luckyBadges,
    streakShields: streakShields, buyStreakShield: buyStreakShield,
    missions: missions, missionRules: missionRules, completeMission: completeMission, claimMissions: claimMissions,
    tarotQuota: tarotQuota, useTarotFree: useTarotFree, useTarotAd: useTarotAd, useTarotStars: useTarotStars,
    adminUnlock: adminUnlock, adminLock: adminLock, isAdmin: isAdmin, adminAttempts: adminAttempts,
    overrides: overrides, setOverrides: setOverrides,
    setIdolActive: setIdolActive, isIdolActive: isIdolActive, setSajuText: setSajuText, sajuTexts: sajuTexts,
    adminCancelSubscription: adminCancelSubscription,
    setSetting: setSetting, setting: setting,
    applyIdolOverrides: applyIdolOverrides, applyTarotOverrides: applyTarotOverrides,
    exportState: exportState, todayISO: todayISO, endOfDayISO: endOfDayISO
  };
})(typeof window !== 'undefined' ? window : globalThis);
