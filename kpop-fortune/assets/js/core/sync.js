/*!
 * KPF Sync — 서버 계정 · 상태 동기화 (Phase 7)
 *
 *  - 계정: core/api.js remote 어댑터의 /auth/register · /auth/login · /auth/me · /auth/logout
 *  - 데이터: /user/state (별·출석·도감·권한·기록·즐겨찾기 … localStorage 스냅샷)
 *  - 로그인하면 게스트로 쌓은 진행분을 계정으로 옮기고, 서버 상태와 병합한 뒤 올립니다.
 *  - 이후 store.save() 때마다 디바운스로 자동 저장(PUT). 다른 기기에서 먼저 저장했으면
 *    409 응답의 서버 상태를 병합해 다시 올립니다(작업이 사라지지 않음).
 *  - 비로그인 방문자는 지금까지처럼 localStorage만 사용합니다(서버 호출 없음).
 *
 * 세션 토큰은 localStorage('kpf.auth')에만 두고 Authorization 헤더로 보냅니다(쿠키 미사용).
 */
(function (global) {
  'use strict';
  var AUTH_KEY = 'kpf.auth';     /* {token, exp, email} */
  var SYNC_KEY = 'kpf.sync';     /* {email, rev, at} */
  var DEBOUNCE = 2500;           /* 마지막 변경 후 서버 저장까지 */
  var RETRY_MAX = 2;

  function S() { return global.KPF.store; }
  function remote() {
    try { return global.KPF.api.remote ? global.KPF.api.remote() : null; } catch (e) { return null; }
  }
  function enabled() { return !!remote(); }

  function readJson(key) {
    try { var raw = global.localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function writeJson(key, v) {
    try { if (v) global.localStorage.setItem(key, JSON.stringify(v)); else global.localStorage.removeItem(key); } catch (e) { }
  }

  var applying = false;       /* 서버 상태를 로컬에 쓰는 중 — 재전송 금지 */
  var timer = null;
  var pushing = false;
  var status = { state: 'idle', at: null, error: null };  /* idle|pending|saving|saved|offline */

  /* ---------- 오류 문구 ---------- */
  var MESSAGES = {
    bad_credentials: '이메일 또는 비밀번호가 맞지 않습니다.',
    already_registered: '이미 가입된 이메일입니다. 로그인해 주세요.',
    bad_email: '이메일 형식이 올바르지 않습니다.',
    weak_password: '비밀번호는 6자 이상으로 정해 주세요.',
    consent_required: '이용약관과 개인정보 처리방침에 동의해야 가입할 수 있습니다.',
    locked: '로그인 시도가 너무 많습니다. 15분 뒤 다시 시도해 주세요.',
    rate_limited: '요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.',
    no_kv: '서버 저장소가 준비되지 않았습니다. 잠시 뒤 다시 시도해 주세요.',
    not_found: '서버가 응답하지 않습니다. 잠시 뒤 다시 시도해 주세요.',
    network: '서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    offline: '오프라인 상태입니다. 연결되면 자동으로 저장됩니다.'
  };
  function friendly(e) {
    if (!e) return MESSAGES.network;
    var code = e.code || e.message;
    if (MESSAGES[code]) return MESSAGES[code];
    return e.message || MESSAGES.network;
  }

  /* ---------- 토큰 ---------- */
  function session() {
    var a = readJson(AUTH_KEY);
    if (!a || !a.token || !a.email) return null;
    if (a.exp && a.exp * 1000 < Date.now() + 60000) return null;
    return a;
  }
  function syncMeta() { return readJson(SYNC_KEY) || {}; }
  function setSyncMeta(m) { writeJson(SYNC_KEY, m); }

  /* ---------- 상태 병합 (서버 a ← 로컬 b) ---------- */
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  function maxNum(a, b) { return Math.max(num(a), num(b)); }
  function minStr(a, b) { if (!a) return b || null; if (!b) return a; return a < b ? a : b; }
  function maxStr(a, b) { if (!a) return b || null; if (!b) return a; return a > b ? a : b; }
  function unionArr(a, b) {
    var out = (a || []).slice();
    (b || []).forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    return out;
  }
  function unionById(a, b, keyFn) {
    var out = [], seen = {};
    (a || []).concat(b || []).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      var k = keyFn(x);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(x);
    });
    return out;
  }
  function mapMerge(a, b, fn) {
    var out = {};
    var keys = [];
    [a, b].forEach(function (m) {
      if (!isObj(m)) return;
      Object.keys(m).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    });
    keys.forEach(function (k) { out[k] = fn(isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined); });
    return out;
  }

  function mergeDex(a, b) {
    return mapMerge(a, b, function (x, y) {
      if (!x) return y;
      if (!y) return x;
      return {
        up: maxNum(x.up, y.up), rev: maxNum(x.rev, y.rev),
        first: minStr(x.first, y.first), last: maxStr(x.last, y.last)
      };
    });
  }
  function mergeAttendance(a, b) {
    return mapMerge(a, b, function (x, y) {
      x = x || {}; y = y || {};
      return {
        days: unionArr(x.days, y.days).sort().slice(-120),
        streak: maxNum(x.streak, y.streak),
        last: maxStr(x.last, y.last),
        total: maxNum(x.total, y.total)
      };
    });
  }
  function mergeSub(a, b) {
    if (!a) return b;
    if (!b) return a;
    var ua = a.until ? new Date(a.until).getTime() : 0;
    var ub = b.until ? new Date(b.until).getTime() : 0;
    return ub >= ua ? b : a;
  }
  function mergeConsent(a, b) {
    if (!a) return b;
    if (!b) return a;
    return {
      terms: minStr(a.terms, b.terms), privacy: minStr(a.privacy, b.privacy),
      age14: !!(a.age14 || b.age14), marketing: !!(a.marketing || b.marketing)
    };
  }
  function mergeSettings(a, b) {
    a = isObj(a) ? a : {}; b = isObj(b) ? b : {};
    var out = {};
    var keys = [];
    [a, b].forEach(function (m) {
      Object.keys(m).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    });
    keys.forEach(function (k) {
      /* 로컬(기기) 값을 기본으로 — 언어·최근 설정은 이 기기 화면이 기준 */
      if (b[k] !== undefined) out[k] = b[k];
      else if (a[k] !== undefined) out[k] = a[k];
    });
    out.lang = b.lang || a.lang || 'ko';
    out.tarotDraws = mapMerge(a.tarotDraws, b.tarotDraws, function (x, y) {
      if (x === undefined) return y;
      if (y === undefined) return x;
      return maxNum(x, y);
    });
    out.adDraws = mapMerge(a.adDraws, b.adDraws, function (x, y) {
      if (x === undefined) return y;
      if (y === undefined) return x;
      return maxNum(x, y);
    });
    out.dex = mergeDex(a.dex, b.dex);
    out.streakShields = maxNum(a.streakShields, b.streakShields);
    out.luckyBadges = unionArr(a.luckyBadges, b.luckyBadges);
    out.streak100Badge = maxStr(a.streak100Badge, b.streak100Badge);
    var ma = a.missions, mb = b.missions;
    out.missions = (!ma) ? mb : (!mb ? ma : ((mb.date || '') >= (ma.date || '') ? mb : ma));
    return out;
  }
  function mergeStarLog(a, b) {
    return unionById(a, b, function (x) { return (x.at || '') + '|' + x.n; })
      .sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); })
      .slice(0, 60);
  }

  function mergeState(a, b) {
    a = isObj(a) ? a : {};
    b = isObj(b) ? b : {};
    var out = {};
    var keys = Object.keys(a).concat(Object.keys(b));
    keys.forEach(function (k) {
      if (out[k] !== undefined) return;
      switch (k) {
        case 'stars':
          out.stars = mapMerge(a.stars, b.stars, function (x, y) {
            if (x === undefined && y === undefined) return undefined;
            return maxNum(x, y);
          });
          break;
        case 'coupons':
          out.coupons = mapMerge(a.coupons, b.coupons, function (x, y) {
            return mapMerge(x, y, function (p, q) {
              if (p === undefined) return q;
              if (q === undefined) return p;
              return maxNum(p, q);
            });
          });
          break;
        case 'favorites':
          out.favorites = mapMerge(a.favorites, b.favorites, function (x, y) { return unionArr(x, y); });
          break;
        case 'history':
          /* 아이돌 id → 날짜 → 점수 두 단계라 안쪽까지 합칩니다(같은 날짜는 계산값이 같으므로 어느 쪽이든 무방). */
          out.history = mapMerge(a.history, b.history, function (x, y) {
            return mapMerge(x, y, function (p, q) { return Object.assign({}, p || {}, q || {}); });
          });
          break;
        case 'attendance': out.attendance = mergeAttendance(a.attendance, b.attendance); break;
        case 'entitlements':
          out.entitlements = mapMerge(a.entitlements, b.entitlements, function (x, y) {
            return unionById(x, y, function (e) { return [e.plan, e.idolId || '', e.at, e.until || ''].join('|'); });
          });
          break;
        case 'payments':
          out.payments = mapMerge(a.payments, b.payments, function (x, y) {
            return unionById(x, y, function (p) { return p.id; })
              .sort(function (p, q) { return String(q.at).localeCompare(String(p.at)); });
          });
          break;
        case 'orders':
          out.orders = mapMerge(a.orders, b.orders, function (x, y) {
            return mapMerge(x, y, function (p, q) { return q || p; });
          });
          break;
        case 'subscriptions':
          out.subscriptions = mapMerge(a.subscriptions, b.subscriptions, mergeSub);
          break;
        case 'consents':
          out.consents = mapMerge(a.consents, b.consents, mergeConsent);
          break;
        case 'refunds':
          out.refunds = unionById(a.refunds, b.refunds, function (r) { return r.id; });
          break;
        case 'settings': out.settings = mergeSettings(a.settings, b.settings); break;
        case 'starLog': out.starLog = mergeStarLog(a.starLog, b.starLog); break;
        case 'meta':
          out.meta = {
            createdAt: minStr((a.meta || {}).createdAt, (b.meta || {}).createdAt),
            version: maxNum((a.meta || {}).version, (b.meta || {}).version) || 2
          };
          break;
        case 'users': case 'session': case 'admin':
          /* 계정·세션·관리자는 기기 것을 그대로 둡니다(서버로도 보내지 않음). */
          out[k] = b[k] !== undefined ? b[k] : a[k];
          break;
        default:
          out[k] = b[k] !== undefined ? b[k] : a[k];
      }
    });
    return out;
  }

  /* 안정적인 문자열 비교(키 정렬) — 서버와 같으면 굳이 다시 올리지 않습니다. */
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (isObj(v)) {
      return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; })
        .map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    }
    return JSON.stringify(v === undefined ? null : v);
  }

  /* 계정별 버킷(별·즐겨찾기·기록·권한 …)은 지금 로그인한 계정 것만 서버로 보냅니다.
   * 한 브라우저에서 여러 계정을 쓰면 다른 계정의 기록이 이 계정 서버 저장분에 섞이지 않게 합니다. */
  var PER_ACCOUNT = ['stars', 'favorites', 'history', 'payments', 'orders', 'entitlements', 'coupons', 'attendance', 'subscriptions', 'consents'];

  function cleanForServer(s, email) {
    var out = {};
    Object.keys(s || {}).forEach(function (k) {
      if (k === 'users' || k === 'session' || k === 'admin') return;
      var v = s[k];
      if (PER_ACCOUNT.indexOf(k) >= 0 && isObj(v)) {
        var one = {};
        if (email && v[email] !== undefined) one[email] = v[email];
        out[k] = one;
      } else {
        out[k] = v;
      }
    });
    return out;
  }
  function profileOf(s) {
    var u = s && s.session && s.users ? s.users[s.session] : null;
    if (!u) return null;
    return { name: u.name || '이용자', birth: u.birth || null };
  }

  function applyMerged(merged) {
    var s = S().load();
    applying = true;
    try {
      Object.keys(merged).forEach(function (k) {
        if (k === 'users' || k === 'session' || k === 'admin') return;
        s[k] = merged[k];
      });
      S().save();
    } finally {
      applying = false;
    }
  }

  function notify() {
    try { global.KPF.ui.refreshHeader(); } catch (e) { }
    try { document.dispatchEvent(new CustomEvent('kpf:sync', { detail: status })); } catch (e) { }
  }
  /* 세션이 바뀐 경우에만 화면을 다시 그립니다(저장할 때마다 재렌더하면 입력 중인 화면이 날아갑니다). */
  function notifySession() {
    notify();
    try { document.dispatchEvent(new CustomEvent('kpf:rerender')); } catch (e) { }
  }

  /* ---------- 로그인 · 가입 ---------- */
  function finishLogin(res, emailExpected) {
    if (!res || !res.token) throw new Error(MESSAGES.network);
    var email = (res.user && res.user.email) || emailExpected || '';
    writeJson(AUTH_KEY, { token: res.token, exp: res.exp || 0, email: email });
    applying = true;
    try {
      S().setSession(email, res.user);      /* 여기서 migrateGuest 까지 수행 */
      S().adoptGuest();                     /* 게스트 진행분 → 계정 */
      var local = S().load();
      applyMerged(mergeState(res.state, local));
    } finally {
      applying = false;
    }
    var serverRev = res.rev || 0;
    setSyncMeta({ email: email, rev: serverRev, at: Date.now() });
    status.state = 'saving';
    notifySession();
    /* 첫 동기화는 반드시 올립니다(서버가 비었거나, 병합으로 새 데이터가 생겼을 수 있음). */
    return push(true).then(function () { return email; }, function () { return email; });
  }

  function register(payload) {
    var r = remote();
    if (!r) return Promise.reject(new Error(MESSAGES.network));
    return r.register({
      email: payload.email, password: payload.password, name: payload.name,
      birth: payload.birth || null, consent: payload.consent || null
    }).then(function (res) {
      return finishLogin(res, payload.email);
    }).catch(function (e) {
      throw new Error(friendly(e));
    });
  }

  function login(email, password) {
    var r = remote();
    if (!r) return Promise.reject(new Error(MESSAGES.network));
    return r.login(email, password).then(function (res) {
      return finishLogin(res, email);
    }).catch(function (e) {
      /* 서버에 아직 없는 예전(브라우저 전용) 계정: 로컬 비밀번호가 맞으면 1회 서버 계정으로 옮깁니다. */
      if (e && e.code === 'bad_credentials') return upgradeLocal(r, email, password);
      throw new Error(friendly(e));
    });
  }

  function upgradeLocal(r, email, password) {
    return S().checkLocalPassword(email, password).then(function (ok) {
      if (!ok) throw new Error(MESSAGES.bad_credentials);
      var u = S().localAccount(email) || {};
      var c = S().consentOf(String(email || '').trim().toLowerCase()) || {};
      return r.register({
        email: email, password: password, name: u.name || '이용자', birth: u.birth || null,
        consent: { terms: true, privacy: true, age14: true, marketing: !!c.marketing }
      }).then(function (res) {
        return finishLogin(res, email);
      }).catch(function (e2) {
        if (e2 && e2.code === 'already_registered') throw new Error(MESSAGES.bad_credentials);
        throw new Error(friendly(e2));
      });
    });
  }

  function logout() {
    var a = session();
    var r = remote();
    var done = (a && r) ? r.logoutUser(a.token).catch(function () { }) : Promise.resolve();
    if (timer) { clearTimeout(timer); timer = null; }
    return done.then(function () {
      writeJson(AUTH_KEY, null);
      writeJson(SYNC_KEY, null);
      S().logoutLocal();
      status.state = 'idle';
      notifySession();
    });
  }

  /* 계정 삭제 — 서버에 저장된 계정·상태까지 지웁니다. */
  function deleteAccount() {
    var a = session();
    var r = remote();
    var done = (a && r) ? r.deleteAccount(a.token).catch(function () { }) : Promise.resolve();
    return done.then(function () {
      writeJson(AUTH_KEY, null);
      writeJson(SYNC_KEY, null);
    });
  }

  /* ---------- 복원(새 세션·새로고침) ---------- */
  function restore() {
    var a = session();
    if (!a || !enabled()) { return Promise.resolve(null); }
    var r = remote();
    return r.me(a.token).then(function (res) {
      if (!res || !res.user) throw Object.assign(new Error('unauthorized'), { code: 'unauthorized' });
      applying = true;
      var local, merged, differs;
      try {
        S().setSession(res.user.email, res.user);
        local = S().load();
        merged = mergeState(res.state, local);
        differs = stable(cleanForServer(merged, res.user.email)) !== stable(res.state || {});
        applyMerged(merged);
      } finally {
        applying = false;
      }
      setSyncMeta({ email: res.user.email, rev: res.rev || 0, at: Date.now() });
      status.state = 'saved';
      status.at = Date.now();
      notifySession();
      if (differs) return push(true);
      return null;
    }).catch(function (e) {
      if (e && e.code === 'unauthorized') {
        writeJson(AUTH_KEY, null);
        writeJson(SYNC_KEY, null);
        S().logoutLocal();
        status.state = 'idle';
        notifySession();
      } else {
        status.state = 'offline';
        status.error = friendly(e);
        notify();
      }
      return null;
    });
  }

  /* ---------- 저장 ---------- */
  function onLocalChange() {
    if (applying) return;
    if (!session() || !enabled()) return;
    status.state = 'pending';
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; push(false); }, DEBOUNCE);
  }

  function push(force) {
    var a = session();
    var r = remote();
    if (!a || !r) return Promise.resolve(false);
    if (pushing) return Promise.resolve(false);
    pushing = true;
    function done() { pushing = false; }

    function attempt(depth) {
      var local = S().load();
      var payload = cleanForServer(local, a.email);
      var baseRev = num((syncMeta().rev));
      status.state = 'saving';
      return r.putState(a.token, payload, baseRev, profileOf(local)).then(function (res) {
        setSyncMeta({ email: a.email, rev: res.rev || baseRev, at: Date.now() });
        status.state = 'saved'; status.at = Date.now(); status.error = null;
        notify();
        return true;
      }).catch(function (e) {
        if (e && e.code === 'conflict' && depth < RETRY_MAX) {
          var srv = (e.data && e.data.state) || null;
          var rev = (e.data && e.data.rev) || 0;
          applyMerged(mergeState(srv, S().load()));
          setSyncMeta({ email: a.email, rev: rev, at: Date.now() });
          return attempt(depth + 1);
        }
        if (e && e.code === 'unauthorized') {
          writeJson(AUTH_KEY, null);
          writeJson(SYNC_KEY, null);
          S().logoutLocal();
          status.state = 'idle';
          notifySession();
          return false;
        }
        status.state = 'offline';
        status.error = friendly(e);
        notify();
        return false;
      });
    }

    return attempt(0).then(function (ok) { done(); return ok; }, function (e) { done(); return false; });
  }

  function tr(key, ko) {
    var I = global.KPF && global.KPF.i18n;
    if (!I || !I.tr) return ko;
    try { return I.tr(key, null, ko); } catch (e) { return ko; }
  }
  function statusText() {
    if (!session()) return '';
    if (status.state === 'saving' || status.state === 'pending') return tr('auth.syncSaving', '동기화 중…');
    if (status.state === 'offline') return tr('auth.syncOffline', '오프라인 · 연결되면 자동 저장');
    if (status.state === 'saved') return tr('auth.syncSaved', '서버에 저장됨');
    return tr('auth.syncOn', '서버 계정 연결됨');
  }

  global.KPF = global.KPF || {};
  global.KPF.sync = {
    enabled: enabled, session: session,
    register: register, login: login, logout: logout, deleteAccount: deleteAccount,
    restore: restore, push: function () { return push(true); },
    onLocalChange: onLocalChange,
    status: function () { return Object.assign({}, status); },
    statusText: statusText,
    merge: mergeState,               /* 검증·디버그용 */
    clean: function (state, email) { return cleanForServer(state, email); },
    MESSAGES: MESSAGES
  };

  /* 페이지 로드 시 세션 복원(설정 로드 후). */
  function boot() {
    var start = function () {
      if (!session() && readJson(AUTH_KEY)) writeJson(AUTH_KEY, null); /* 만료 토큰 정리 */
      restore();
    };
    try {
      if (global.KPF.config && global.KPF.config.ready) global.KPF.config.ready().then(start, start);
      else start();
    } catch (e) { start(); }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
