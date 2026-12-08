/*!
 * KPF Store — 클라이언트 저장소(정적 호스팅 MVP). 서버 DB 없이 localStorage에 저장합니다.
 * 실제 서비스 전환 시 이 파일의 함수 시그니처만 유지하면 서버 API로 교체할 수 있습니다.
 */
(function (global) {
  'use strict';
  var KEY = 'kpf.state.v1';

  var defaults = {
    users: {},
    session: null,
    favorites: {},
    history: {},
    payments: {},
    entitlements: {},
    admin: { unlocked: false, overrides: emptyOverrides() },
    settings: { bannerClosed: '' },
    meta: { createdAt: new Date().toISOString(), version: 1 }
  };

  function emptyOverrides() {
    return { groups: [], members: [], membersEdited: {}, removed: [], tarotCards: {}, groupsEdited: {}, spreads: [] };
  }

  var state = null;

  function load() {
    if (state) return state;
    try {
      var raw = global.localStorage.getItem(KEY);
      state = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(defaults));
    } catch (e) {
      state = JSON.parse(JSON.stringify(defaults));
    }
    if (!state.admin) state.admin = { unlocked: false, overrides: emptyOverrides() };
    if (!state.admin.overrides) state.admin.overrides = emptyOverrides();
    ['users', 'favorites', 'history', 'payments', 'entitlements'].forEach(function (k) {
      if (!state[k]) state[k] = {};
    });
    return state;
  }

  function save() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('저장 실패', e);
    }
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

  /* 게스트 상태에서 쌓은 즐겨찾기·기록을 로그인 계정으로 옮김 */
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
    var s = load();
    var email = String(payload.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Promise.reject(new Error('이메일 형식이 올바르지 않습니다.'));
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
      s.session = email;
      migrateGuest(email);
      save();
      return email;
    });
  }

  function login(email, password) {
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
    var s = load();
    s.session = null;
    save();
  }

  function currentUser() {
    var s = load();
    if (!s.session) return null;
    var u = s.users[s.session];
    if (!u) return null;
    return Object.assign({ email: s.session }, u);
  }

  function requireUser() { return currentUser(); }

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
    /* 최근 60일만 유지 */
    var keys = Object.keys(s.history[k][idolId]).sort();
    while (keys.length > 60) { delete s.history[k][idolId][keys.shift()]; }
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
    var today = new Date();
    for (var i = days - 1; i >= 0; i--) {
      var d = new Date(today.getTime() - i * 86400000);
      var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      out.push({ date: key, score: h[key] === undefined ? null : h[key] });
    }
    return out;
  }

  /* ---------- 결제·구독 ---------- */
  var PLANS = {
    detail: { id: 'detail', name: '상세 궁합 리포트', price: 2900, period: '1회', desc: '아이돌 1명과의 오행·지지·일진 상세 분석' },
    saju: { id: 'saju', name: '정통 사주 리포트', price: 4900, period: '1회', desc: '사주팔자·십신·오행·올해운세 전체 열람' },
    premium: { id: 'premium', name: '프리미엄 종합 궁합', price: 7900, period: '1회', desc: '상세 궁합 + 사주 리포트 + 월간 리포트' },
    monthly: { id: 'monthly', name: '월간 구독', price: 9900, period: '월', desc: '모든 프리미엄 콘텐츠 무제한 + 월간 리포트' }
  };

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

  function grant(plan, opts) {
    opts = opts || {};
    var s = load();
    var k = listKey();
    if (!s.entitlements[k]) s.entitlements[k] = [];
    var until = null;
    if (plan === 'monthly') until = new Date(Date.now() + 30 * 86400000).toISOString();
    s.entitlements[k].push({ plan: plan, idolId: opts.idolId || null, at: new Date().toISOString(), until: until });
    save();
  }

  function entitlements() {
    var s = load();
    var list = (s.entitlements[listKey()] || []).filter(function (e) {
      return !e.until || new Date(e.until).getTime() > Date.now();
    });
    return list;
  }

  function hasEntitlement(plan, idolId) {
    var list = entitlements();
    return list.some(function (e) {
      if (e.plan === 'monthly' || e.plan === 'premium') return true;
      if (e.plan !== plan) return false;
      return !e.idolId || !idolId || e.idolId === idolId;
    });
  }
  function isPremium() {
    return entitlements().some(function (e) { return e.plan === 'monthly' || e.plan === 'premium'; });
  }

  /* ---------- 관리자 ---------- */
  function adminUnlock(pin) {
    var s = load();
    if (String(pin) !== '2026' && String(pin).toLowerCase() !== 'admin') return false;
    s.admin.unlocked = true;
    save();
    return true;
  }
  function adminLock() {
    var s = load();
    s.admin.unlocked = false;
    save();
  }
  function isAdmin() { return !!load().admin.unlocked; }
  function overrides() { return load().admin.overrides; }
  function setOverrides(mutator) {
    var s = load();
    mutator(s.admin.overrides);
    save();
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
    members = members.filter(function (m) { return removed.indexOf(m.id) < 0; });
    return { groups: groups, members: members, version: base.version, updated: base.updated };
  }

  function applyTarotOverrides(base) {
    var ov = overrides();
    var cards = base.cards.map(function (c) {
      var ed = ov.tarotCards && ov.tarotCards[c.id];
      return ed ? Object.assign({}, c, ed) : Object.assign({}, c);
    });
    var spreads = base.spreads.map(function (s) { return Object.assign({}, s); });
    (ov.spreads || []).forEach(function (s) {
      var i = spreads.findIndex(function (x) { return x.id === s.id; });
      if (i >= 0) spreads[i] = Object.assign(spreads[i], s);
    });
    return { cards: cards, spreads: spreads, version: base.version };
  }

  function exportState() {
    return JSON.stringify(load(), null, 2);
  }

  global.KPF = global.KPF || {};
  global.KPF.store = {
    PLANS: PLANS,
    load: load, save: save, reset: reset,
    signup: signup, login: login, logout: logout, currentUser: currentUser,
    findUserByEmail: findUserByEmail, updateBirth: updateBirth, updateProfile: updateProfile,
    favorites: favorites, isFavorite: isFavorite, toggleFavorite: toggleFavorite,
    recordScore: recordScore, historyFor: historyFor, historySeries: historySeries,
    addPayment: addPayment, payments: payments, grant: grant,
    entitlements: entitlements, hasEntitlement: hasEntitlement, isPremium: isPremium,
    adminUnlock: adminUnlock, adminLock: adminLock, isAdmin: isAdmin,
    overrides: overrides, setOverrides: setOverrides,
    setSetting: setSetting, setting: setting,
    applyIdolOverrides: applyIdolOverrides, applyTarotOverrides: applyTarotOverrides,
    exportState: exportState
  };
})(typeof window !== 'undefined' ? window : globalThis);
