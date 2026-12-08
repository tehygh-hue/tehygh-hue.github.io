/*!
 * KPF API — 서버 연동 어댑터 계층 (보고서 10장 '기술 구성 제안' 반영)
 *
 * 지금은 정적 호스팅(GitHub Pages)이라 모든 처리가 브라우저에서 끝납니다.
 * 이 파일이 '서버가 생겼을 때 갈아끼우는 자리'입니다. 화면 코드는 KPF.api.* 만 호출하고,
 * 아래 static 어댑터를 remote 어댑터로 바꾸면 됩니다.
 *
 * 서버 계약(권장)
 *   POST /auth/signup           {email, password, birth, consent} -> {token, user}
 *   POST /auth/login            {email, password}                 -> {token, user}
 *   GET  /me                    -> {user, entitlements, stars}
 *   POST /checkout              {plan, idolId, receipt}           -> {ok, entitlement}   (PG 승인 검증은 서버에서)
 *   POST /subscriptions/cancel   {reason}                         -> {ok, until, refundable}
 *   POST /refunds               {reason}                          -> {ok, refund}
 *   POST /interpret             {kind, saju, idol, date}          -> {text, model}
 *   POST /scores                {idolId, date, score}             -> {ok}                (팬덤 랭킹 집계)
 *   GET  /ranking?date=YYYY-MM-DD                                  -> [{groupId, avg, fans}]
 *
 * 보안 원칙
 *   - 카드 정보는 서버로 보내지 않습니다(PG SDK가 직접 처리). 서버는 승인 결과만 검증합니다.
 *   - 유료 콘텐츠 텍스트는 서버가 권한 확인 후 내려줍니다. 브라우저에는 잠금 상태로만 둡니다.
 */
(function (global) {
  'use strict';

  function store() { return global.KPF.store; }

  /* ---------- static 어댑터(현재 동작) ---------- */
  var staticAdapter = {
    mode: 'static',
    signup: function (payload) { return store().signup(payload); },
    login: function (email, pw) { return store().login(email, pw); },
    logout: function () { return store().logout(); },
    me: function () {
      var S = store();
      return Promise.resolve({
        user: S.currentUser(),
        entitlements: S.entitlements(),
        stars: S.stars(),
        subscription: S.subscription()
      });
    },
    saveBirth: function (birth) { return Promise.resolve(store().updateBirth(birth)); },
    checkout: function (plan, opts) {
      opts = opts || {};
      var S = store();
      var def = S.PLANS[plan];
      if (!def) return Promise.reject(new Error('알 수 없는 상품입니다.'));
      if (plan === 'detail' && !opts.idolId) return Promise.reject(new Error('상세 궁합은 아이돌을 먼저 선택해야 합니다.'));
      /* 서버 흐름 모사: 주문 생성(prepare) → 금액 검증 후 승인(confirm). 재확인은 멱등. */
      var prep = S.prepareOrder(plan, { memberId: opts.idolId || null });
      if (!prep.ok) return Promise.reject(new Error(prep.message));
      var conf = S.confirmOrder(prep.order.id, def.price);
      if (!conf.ok) return Promise.reject(new Error(conf.message));
      return Promise.resolve({
        ok: true, order: conf.order, receipt: conf.receipt,
        entitlement: conf.entitlement, stars: conf.stars || 0, idempotent: !!conf.idempotent
      });
    },
    cancel: function (reason) { return Promise.resolve(store().cancelSubscription(reason)); },
    refund: function (reason) { return Promise.resolve(store().requestRefund(reason)); },
    /* AI 해석: 서버가 없으므로 규칙 기반 문장을 그대로 사용합니다. */
    interpret: function (payload) {
      return Promise.resolve({
        mode: 'rules',
        text: (payload && payload.fallback) || '',
        note: 'AI 해석 API 미연결 — 규칙 기반 해석으로 표시 중입니다.'
      });
    },
    scores: function () { return Promise.resolve({ ok: true }); },
    ranking: function () { return Promise.resolve(null); }
  };

  var adapter = staticAdapter;

  function setAdapter(next) {
    adapter = next || staticAdapter;
  }

  global.KPF = global.KPF || {};
  global.KPF.api = {
    get mode() { return adapter.mode; },
    setAdapter: setAdapter,
    staticAdapter: staticAdapter,
    signup: function (p) { return adapter.signup(p); },
    login: function (e, p) { return adapter.login(e, p); },
    logout: function () { return adapter.logout(); },
    me: function () { return adapter.me(); },
    saveBirth: function (b) { return adapter.saveBirth(b); },
    checkout: function (plan, opts) { return adapter.checkout(plan, opts); },
    cancel: function (r) { return adapter.cancel(r); },
    refund: function (r) { return adapter.refund(r); },
    interpret: function (p) { return adapter.interpret(p); },
    scores: function (p) { return adapter.scores(p); },
    ranking: function (d) { return adapter.ranking(d); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
