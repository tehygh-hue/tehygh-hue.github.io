/* 프리미엄 (베타) — 프리미엄 30일 ₩4,900 + 별로 열람 + 후원으로 응원하기
 * 가격표·환불·구독 UI는 '정식 오픈 예정' 접기 영역으로 옮겼고, KPF.api.checkout 호출은
 * 그 안의 비활성 버튼에만 남겨 둡니다(코드 유지, 정식 오픈 때 활성화).
 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, C = KPF.config, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  var H = function (k, v, ko) { return I18N.html(k, v, ko); };
  ui.boot('my');

  var root = document.getElementById('premium-root');
  var params = new URLSearchParams(location.search);
  var requestedIdol = params.get('idol') || '';

  var PLANS = {
    detail: {
      icon: '💜', name: T('premium.plan.detail', null, '오늘의 상세 궁합'),
      features: [T('premium.plan.detail.f1', null, '선택한 아이돌 1명'), T('premium.plan.detail.f2', null, '오늘 하루 상세 궁합 5개 항목'), T('premium.plan.detail.f3', null, '다섯 기운의 균형')],
      href: function (idolId) { return idolId ? 'match.html?id=' + encodeURIComponent(idolId) : 'idols.html'; }
    },
    anniv: {
      icon: '🎂', name: T('premium.plan.anniv', null, '최애 기념일 리포트'),
      features: [T('premium.plan.anniv.f1', null, '최애 생일·데뷔일 기준 궁합'), T('premium.plan.anniv.f2', null, '기념일 D-Day 캘린더'), T('premium.plan.anniv.f3', null, '다음 기념일 안내')],
      href: function () { return 'calendar.html'; }
    },
    saju: {
      icon: '📜', name: T('premium.plan.saju', null, '정통 사주 리포트'),
      features: [T('premium.plan.saju.f1', null, '사주팔자 4주 전체'), T('premium.plan.saju.f2', null, '십신·용신·신살'), T('premium.plan.saju.f3', null, '연애·재물·직장·결혼·인연운 · 대운')],
      href: function () { return 'saju.html'; }
    },
    monthly: {
      icon: '✨', name: T('premium.plan.monthly', null, '프리미엄 30일 패스'),
      features: [T('premium.plan.monthly.f1', null, '모든 상세 궁합 열람'), T('premium.plan.monthly.f2', null, '모든 사주 리포트 열람'), T('premium.plan.monthly.f3', null, '광고 없이 이용')],
      href: function () { return 'saju.html'; }
    }
  };
  var ORDER = ['detail', 'anniv', 'saju', 'monthly'];

  function costOf(plan) {
    var c = C.val('starRules.planCost.' + plan, null);
    return typeof c === 'number' ? c : ({ detail: 3, anniv: 8, saju: 15, monthly: 30 })[plan] || 5;
  }
  function owned(plan, idolId) {
    if (S.isPremium()) return true;
    return plan === 'monthly' ? S.isPremium() : S.hasEntitlement(plan, idolId);
  }

  /* ---------- 검로드 30일 이용권 ---------- */
  var PASS_MSG = null; /* { key, vars, ko, err } — 등록 실패 문구를 다시 그려도 유지 */

  function passApi() { return KPF.gumroad || null; }

  function passState() {
    var g = passApi();
    return (g && typeof g.status === 'function') ? g.status() : { active: false };
  }

  function fmtDay(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (!d || isNaN(d.getTime())) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
  }

  function passMsgHtml() {
    if (!PASS_MSG) return '';
    return ui.escapeHtml(T(PASS_MSG.key, PASS_MSG.vars, PASS_MSG.ko));
  }

  function passMsgSet(key, vars, ko, isErr) {
    PASS_MSG = key ? { key: key, vars: vars || null, ko: ko, err: !!isErr } : null;
    var el = document.getElementById('pass-msg');
    if (!el) return;
    el.textContent = key ? T(key, vars, ko) : '';
    el.style.color = isErr ? 'var(--rose)' : '';
  }

  function passCard() {
    var g = passApi();
    if (!g || typeof g.buyUrl !== 'function') return '';
    var st = passState();
    var shell = 'style="border-color:rgba(201,160,99,.42);background:linear-gradient(150deg,rgba(201,160,99,.13),rgba(175,103,115,.06))"';
    var head = '<div class="section-head mt16"><h2>' + ui.escapeHtml(T('premium.pass.title', null, '30일 이용권')) + '</h2>' +
      '<span class="tiny muted">' + ui.escapeHtml(T('premium.pass.price', null, '₩4,900 · 30일')) + '</span></div>';

    if (st && st.active) {
      var day = fmtDay(st.until);
      return '<section class="section" id="pass">' + head +
        '<div class="card" ' + shell + '>' +
        '<div class="row between" style="gap:10px">' +
        '<div class="grow">' +
        '<div style="font-size:15.5px;font-weight:500;letter-spacing:-.01em">' + ui.escapeHtml(T('premium.pass.active', null, '30일 이용권 사용 중')) + '</div>' +
        '<div class="tiny muted" style="margin-top:4px;line-height:1.6">' + ui.escapeHtml(T('premium.pass.activeUntil', { date: day }, day + '까지 · 모든 잠금 열람 가능')) + '</div>' +
        '</div>' +
        '<span class="tag" style="color:var(--gold);border-color:var(--gold-2)">' + ui.escapeHtml(T('premium.pass.badge', null, '이용권')) + '</span>' +
        '</div>' +
        '<p class="tiny muted" style="margin:10px 0 0;line-height:1.7">' + ui.escapeHtml(T('premium.pass.note', null, '키는 이 브라우저에만 저장됩니다. 결제·영수증은 검로드에서 처리되고, 같은 키는 다시 등록하지 않아도 됩니다.')) + '</p>' +
        '</div></section>';
    }

    var expired = (st && st.until) ? fmtDay(st.until) : '';
    return '<section class="section" id="pass">' + head +
      '<div class="card" ' + shell + '>' +
      '<p class="small muted" style="margin:0 0 10px;line-height:1.75">' + ui.escapeHtml(T('premium.pass.desc', null, '검로드에서 구매하면 라이선스 키가 발급됩니다. 키를 한 번 등록하면 30일 동안 모든 프리미엄 콘텐츠가 열립니다.')) + '</p>' +
      (expired ? '<p class="tiny" style="margin:0 0 10px;color:var(--rose);line-height:1.6">' + ui.escapeHtml(T('premium.pass.expired', { date: expired }, expired + '에 만료된 이용권이에요. 다시 구매하면 바로 열립니다.')) + '</p>' : '') +
      '<a class="btn primary block" id="pass-buy" href="' + ui.escapeHtml(g.buyUrl()) + '" target="_blank" rel="noopener">' + ui.escapeHtml(T('premium.pass.buy', null, '이용권 구매 · ₩4,900')) + '</a>' +
      '<div class="tiny" style="margin:10px 0 0;line-height:1.8;color:var(--muted,#8b8b8b)">' +
      ui.escapeHtml(T('premium.pass.legalPrice', null, '₩4,900 · 30일 · 1회 결제(자동 갱신 없음)')) + '<br>' +
      ui.escapeHtml(T('premium.pass.legalRefund', null, '결제·영수증·세금은 검로드(Gumroad)가 판매자로서 처리합니다. 콘텐츠를 열람하면 청약철회가 제한됩니다(전자상거래법 제17조 제2항). 열람 전 7일 이내에는 전액 환불됩니다.')) + '<br>' +
      ui.escapeHtml(T('premium.pass.legalMinor', null, '미성년자가 법정대리인의 동의 없이 결제한 경우, 미성년자 본인 또는 법정대리인이 결제를 취소할 수 있습니다.')) + '<br>' +
      '<a href="terms.html#refund">' + ui.escapeHtml(T('footer.refund', null, '결제·환불')) + '</a> · ' +
      ui.escapeHtml(T('premium.pass.legalContact', null, '환불·문의: tehygh@gmail.com (영업일 3일 이내 처리)')) + '<br>' +
      ui.escapeHtml(T('premium.pass.legalConsent', null, '구매 버튼을 누르면 위 내용을 확인하고 동의한 것으로 봅니다.')) +
      '</div>' +
      '<div class="tiny muted" style="margin:14px 0 6px">' + ui.escapeHtml(T('premium.pass.have', null, '이미 구매했다면')) + '</div>' +
      '<div class="row" style="gap:8px">' +
      '<input id="pass-key" class="input grow" type="text" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' + ui.escapeHtml(T('premium.pass.keyPlaceholder', null, '라이선스 키 붙여넣기')) + '">' +
      '<button class="btn sm primary" id="pass-go" type="button">' + ui.escapeHtml(T('premium.pass.register', null, '등록')) + '</button>' +
      '</div>' +
      '<p class="tiny" id="pass-msg" style="margin:8px 0 0;line-height:1.6;min-height:15px' + (PASS_MSG && PASS_MSG.err ? ';color:var(--rose)' : '') + '">' + passMsgHtml() + '</p>' +
      '</div></section>';
  }

  function registerPass() {
    var g = passApi();
    var input = document.getElementById('pass-key');
    var btn = document.getElementById('pass-go');
    if (!g || !g.verify || !input || !btn) return;
    var key = String(input.value || '').trim();
    if (!key) {
      passMsgSet('premium.pass.needKey', null, '라이선스 키를 입력해 주세요.', true);
      input.focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = T('premium.pass.checking', null, '확인 중…');
    passMsgSet(null);
    g.verify(key).then(function () {
      var st = g.activate(S, key) || passState();
      passMsgSet(null);
      ui.track('premium_pass_activate', {});
      ui.toast(T('premium.pass.done', { date: fmtDay(st && st.until) }, '이용권 등록 완료 · ' + fmtDay(st && st.until) + '까지'));
      render();
      ui.refreshHeader('my');
    }).catch(function (e) {
      var m = (e && e.message) ? String(e.message) : '';
      var code = e && e.code;
      var byCode = {
        used: ['premium.pass.errUsed', '이미 다른 기기에서 사용된 키입니다.'],
        refunded: ['premium.pass.errRefund', '환불된 결제의 키입니다.'],
        expired: ['premium.pass.errExpired', '이용 기간이 끝난 이용권이에요. 다시 구매해 주세요.'],
        invalid: ['premium.pass.errInvalid', '유효하지 않은 키입니다.'],
        network: ['premium.pass.errNetwork', '키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'],
        browser: ['premium.pass.errBrowser', '이 브라우저에서는 확인할 수 없습니다.']
      }[code] || null;
      var hit = byCode;
      if (!hit) {
        [['다른 기기', 'premium.pass.errUsed', '이미 다른 기기에서 사용된 키입니다.'],
          ['환불', 'premium.pass.errRefund', '환불된 결제의 키입니다.'],
          ['만료', 'premium.pass.errExpired', '이용 기간이 끝난 이용권이에요. 다시 구매해 주세요.'],
          ['유효하지', 'premium.pass.errInvalid', '유효하지 않은 키입니다.'],
          ['키를 정확히', 'premium.pass.errInvalid', '유효하지 않은 키입니다.'],
          ['브라우저', 'premium.pass.errBrowser', '이 브라우저에서는 확인할 수 없습니다.']].some(function (row) {
          if (m.indexOf(row[0]) >= 0) { hit = [row[1], row[2]]; return true; }
          return false;
        });
      }
      passMsgSet(hit ? hit[0] : 'premium.pass.errNetwork', null, hit ? hit[1] : '키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.', true);
      btn.disabled = false;
      btn.textContent = T('premium.pass.register', null, '등록');
    });
  }

  function render() {
    var stars = S.stars();
    var cfg = C.get();
    var beta = C.val('beta.freePremium', true) !== false;
    var supportUrl = String(cfg.supportUrl || '');
    var rules = cfg.starRules || {};
    var ent = S.entitlements();

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + ui.escapeHtml(T('premium.title', null, '프리미엄')) + '</h1>' +
      '<span class="tag" style="color:var(--gold)">' + ui.escapeHtml(T('premium.betaLabel', null, C.val('beta.label', '베타 기간'))) + '</span>' +
      '</div>' +

      '<div class="card" style="border-color:rgba(251,191,36,.42);background:linear-gradient(150deg,rgba(251,191,36,.15),rgba(185,132,104,.10))">' +
      '<h2 style="margin:0 0 6px;font-size:17px;letter-spacing:-.02em">' + ui.escapeHtml(T('premium.betaTitle', null, '프리미엄 30일 ₩4,900')) + '</h2>' +
      '<p class="small" style="margin:0;line-height:1.75">' +
      H('premium.betaDesc', null, '프리미엄 콘텐츠를 별(★)로 열 수 있어요. 별은 출석·공유·초대로 모입니다. 30일 이용권을 사면 30일 동안 모두 열립니다.') +
      '</p>' +
      '<div class="row between mt12" style="gap:8px">' +
      '<div class="tiny muted">' + ui.escapeHtml(T('premium.myStars', null, '보유 별')) + '</div><b style="color:var(--gold);font-size:16px">★ ' + stars + '</b>' +
      '</div>' +
      '</div>' +

      passCard() +

      '<div class="section-head mt16"><h2>' + ui.escapeHtml(T('premium.unlockWithStars', null, '별로 열람')) + '</h2><span class="tiny muted">' + (beta ? ui.escapeHtml(T('premium.betaLabel', null, '베타 기간')) : '') + '</span></div>' +
      '<div class="plans">' + ORDER.map(function (id) {
        var p = PLANS[id];
        var cost = costOf(id);
        var mine = owned(id, requestedIdol);
        return '<div class="plan ' + (id === 'monthly' ? 'hot' : '') + '">' +
          (id === 'monthly' ? '<span class="tag">30일</span>' : '') +
          '<div style="font-size:20px">' + p.icon + '</div>' +
          '<h4>' + ui.escapeHtml(p.name) + '</h4>' +
          '<div class="price">★ ' + cost + '<small>' + ui.escapeHtml(T('premium.perView', null, '/ 열람')) + '</small></div>' +
          '<ul>' + p.features.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
          '<button class="btn ' + (id === 'monthly' ? 'primary' : '') + ' block" data-open="' + id + '">' +
          ui.escapeHtml(mine ? T('premium.already', null, '이미 열람 가능 · 열어 보기') : (stars >= cost ? T('pat.starsOpenN', { 1: cost }, '별 ' + cost + '개로 열기') : T('premium.notEnough', null, '별이 부족해요'))) +
          '</button>' +
          '</div>';
      }).join('') + '</div>' +

      '<div class="card tight mt12">' +
      '<div class="tiny muted" style="margin-bottom:6px">' + ui.escapeHtml(T('premium.pickFirst', null, '오늘의 상세 궁합은 아이돌을 먼저 고릅니다')) + '</div>' +
      '<button class="btn block ghost" id="pick-idol">' + ui.escapeHtml(T('premium.pickIdol', null, '아이돌 선택하고 상세 궁합 보기')) + '</button>' +
      '</div>' +

      '<section class="section" id="earn">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('premium.earn', null, '별 모으는 법')) + '</h2><span class="tiny muted">' + ui.escapeHtml(T('premium.daily', null, '하루마다')) + '</span></div>' +
      '<div class="card tight"><div class="list">' +
      earnRow('📅', T('premium.earn.attend', null, '출석 체크'), T('pat.starNItems', { 1: (rules.attendance || 1) }, '별 ' + (rules.attendance || 1) + '개')) +
      earnRow('🔥', T('premium.earn.streak7', null, '7일 연속 출석 보너스'), T('pat.starNItems', { 1: (rules.streak7Bonus || 5) }, '별 ' + (rules.streak7Bonus || 5) + '개')) +
      earnRow('📸', T('premium.earn.share', null, '결과 공유'), T('premium.earn.shareVal', { n: (rules.share || 1), d: (rules.shareDailyLimit || 3) }, '별 ' + (rules.share || 1) + '개 · 하루 ' + (rules.shareDailyLimit || 3) + '회까지')) +
      earnRow('👥', T('premium.earn.invite', null, '친구 초대 링크로 들어온 친구'), T('pat.starNItems', { 1: (rules.invite || 5) }, '별 ' + (rules.invite || 5) + '개')) +
      '</div></div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('premium.support', null, '후원으로 응원하기')) + '</h2></div>' +
      '<div class="card tight">' +
      '<p class="small muted" style="margin:0 0 10px;line-height:1.7">' + ui.escapeHtml(T('premium.supportDesc', null, '서비스가 계속 돌아가도록 후원해 주세요. 후원은 열람 권한과 무관하게 순수한 응원입니다.')) + '</p>' +
      (supportUrl
        ? '<a class="btn block primary" href="' + ui.escapeHtml(supportUrl) + '" target="_blank" rel="noopener">' + ui.escapeHtml(T('premium.supportOpen', null, '후원 페이지 열기')) + '</a>'
        : '<button class="btn block" id="support-soon">' + ui.escapeHtml(T('premium.supportSoon', null, '후원 링크 준비 중')) + '</button>') +
      '</div></section>' +

      '<section class="section" id="redeem">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('premium.redeemTitle', null, '후원 코드 등록')) + '</h2><span class="tiny muted">' + ui.escapeHtml(T('premium.redeemWhen', null, '서버 연결 시')) + '</span></div>' +
      '<div class="card tight">' +
      '<p class="small muted" style="margin:0 0 8px;line-height:1.7">' + ui.escapeHtml(T('premium.redeemDesc', null, '후원·결제로 받은 코드를 넣으면 열람 권한 토큰이 발급됩니다. 토큰은 이 브라우저에만 저장됩니다.')) + '</p>' +
      '<div class="row" style="gap:8px"><input id="redeem-code" class="input grow" placeholder="KPF-XXXXXX" autocomplete="off">' +
      '<button class="btn sm primary" id="redeem-go">' + ui.escapeHtml(T('premium.redeemGo', null, '등록')) + '</button></div>' +
      '<p class="tiny muted" id="redeem-msg" style="margin:8px 0 0">' + ui.escapeHtml(apiMode() === 'remote' ? T('premium.redeemReady', null, '서버 연결됨 · 코드 등록 가능') : T('premium.redeemOffline', null, '서버(Worker) 미연결 · 코드 등록은 apiBase 설정 후 사용할 수 있습니다.')) + '</p>' +
      (KPF.api && KPF.api.licenseToken && KPF.api.licenseToken()
        ? '<button class="btn sm block mt8" id="report-fetch">' + ui.escapeHtml(T('premium.reportFetch', null, '서버 리포트 열기')) + '</button>'
        : '') +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(paymentsOn() ? T('premium.buyTitle', null, '별 구매 · 시즌 패스') : T('premium.buyTitleSoon', null, '별 구매 · 시즌 패스 (준비 중)')) + '</h2></div>' +
      '<div class="card tight">' +
      (paymentsOn()
        ? (C.val('payments.products', []) || []).map(function (pr) {
            return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(pr.name || pr.code) + '</div>' +
              '<div class="d">' + ui.fmtWon(pr.amount || 0) + (pr.stars ? ' · ' + ui.escapeHtml(T('pat.starNItems', { 1: pr.stars }, '별 ' + pr.stars + '개')) : '') + '</div></div>' +
              (pr.paymentUrl
                ? '<a class="btn sm primary" href="' + ui.escapeHtml(pr.paymentUrl) + '" target="_blank" rel="noopener">' + ui.escapeHtml(T('premium.buy', null, '구매')) + '</a>'
                : '<span class="tag">' + ui.escapeHtml(T('premium.linkSoon', null, '링크 준비 중')) + '</span>') + '</div>';
          }).join('')
        : '<p class="small muted" style="margin:0;line-height:1.7">' + H('premium.buyOffDesc', null, '정식 결제 전까지는 별을 출석·공유·초대로 모아 씁니다. 상품 구성과 결제 링크는 <code>data/config.json</code> 의 <code>payments</code> 에서 켜고 끕니다.') + '</p>') +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('premium.access', null, '내 권한')) + '</h2><span class="tiny muted">' + ui.escapeHtml((S.currentUser() && S.currentUser().email) || T('premium.guest', null, '비회원')) + '</span></div>' +
      (ent.length ? '<div class="list">' + ent.slice(-8).reverse().map(function (e) {
        var nm = (PLANS[e.plan] || {}).name || ((S.PLANS[e.plan] || {}).name) || e.plan;
        return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(nm) + '</div>' +
          '<div class="d">' + new Date(e.at).toLocaleDateString('ko-KR') + ' 열람' +
          (e.idolId ? ' · ' + ui.escapeHtml((KPF.data.member(e.idolId) || {}).name || e.idolId) : '') +
          (e.until ? ' · ' + new Date(e.until).toLocaleDateString('ko-KR') + '까지' : '') + '</div></div>' +
          '<span class="tag">사용 가능</span></div>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0">' + ui.escapeHtml(T('premium.noAccess', null, '아직 열람 권한이 없습니다. 별로 열면 여기에 표시됩니다.')) + '</p></div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('premium.starLog', null, '내 별 내역')) + '</h2><span class="tiny muted">' + ui.escapeHtml(T('premium.recent5', null, '최근 5건')) + '</span></div>' +
      '<div class="card tight" id="star-log"></div>' +
      '</section>' +

      '<details class="adv mt16">' +
      '<summary>' + ui.escapeHtml(T('premium.soonTitle', null, '정식 오픈 예정 · 가격과 환불 안내')) + '</summary>' +
      '<div class="card tight" style="margin-top:10px">' +
      '<p class="small muted" style="margin:0 0 10px;line-height:1.75">' + ui.escapeHtml(T('premium.soonDesc', null, '정식 오픈 시 아래 상품으로 결제를 받을 예정입니다. 사이트는 카드 정보를 받지 않고, 30일 이용권 결제는 검로드에서 이뤄집니다.')) + '</p>' +
      '<table class="data"><thead><tr><th>' + ui.escapeHtml(T('premium.col.product', null, '상품')) + '</th><th>' + ui.escapeHtml(T('premium.col.price', null, '가격')) + '</th><th>' + ui.escapeHtml(T('premium.col.term', null, '기간')) + '</th></tr></thead><tbody>' +
      [['detail', T('premium.row.detail', null, '상세 궁합'), T('premium.row.detailTerm', null, '1회 · 당일')], ['anniv', T('premium.row.anniv', null, '기념일 리포트'), T('common.daysN', { n: 30 }, '30일')], ['saju', T('premium.row.saju', null, '정통 사주 리포트'), T('common.daysN', { n: 30 }, '30일')], ['monthly', T('premium.row.monthly', null, '프리미엄 구독'), T('premium.row.monthlyTerm', null, '월')]].map(function (r) {
        var pl = S.PLANS[r[0]] || {};
        return '<tr><td>' + ui.escapeHtml(r[1]) + '</td><td class="num">' + ui.fmtWon(pl.price || 0) + '</td><td class="muted">' + r[2] + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="tiny muted" style="margin:10px 0;line-height:1.7">' + ui.escapeHtml(T('premium.refundNote', null, '결제 후 7일 이내·미열람 시 전액 환불, 이용권은 1회 결제(자동 갱신 없음).')) + '<br>' + ui.escapeHtml(T('premium.contactLabel', null, '정식 오픈 전 문의:')) + ' ' +
      (C.val('feedbackUrl', '') ? '<a href="' + ui.escapeHtml(C.val('feedbackUrl', '')) + '">' + ui.escapeHtml(T('premium.contactLink', null, '문의하기')) + '</a>' : ui.escapeHtml(T('premium.contactChannel', null, '사이트 문의 채널'))) + '</p>' +
      '<button class="btn block" id="checkout-soon" disabled>' + ui.escapeHtml(T('premium.checkoutSoon', null, '정식 오픈 시 결제 활성화')) + '</button>' +
      '</div></details>' +

      '<p class="tiny muted center mt16">' + ui.escapeHtml(T('premium.disclaimer', null, '재미로 보는 콘텐츠입니다. 투자·의료·법률 판단의 근거로 쓰지 마세요.')) + '</p>';

    root.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () { openWithStars(b.getAttribute('data-open')); });
    });
    var pick = document.getElementById('pick-idol');
    if (pick) pick.addEventListener('click', function () { location.href = 'idols.html'; });
    var soon = document.getElementById('support-soon');
    if (soon) soon.addEventListener('click', function () { ui.toast(T('premium.supportSoonToast', null, '후원 링크를 준비 중이에요')); });
    var cs = document.getElementById('checkout-soon');
    if (cs) cs.addEventListener('click', function () { startCheckout('saju'); });
    var rf = document.getElementById('report-fetch');
    if (rf) rf.addEventListener('click', function () {
      rf.disabled = true;
      KPF.api.premiumReport().then(function (r) {
        rf.disabled = false;
        var text = r && r.report ? String(r.report).replace(/\n/g, '<br>') : (r.note || T('premium.reportEmpty', null, '리포트가 비어 있습니다.'));
        ui.modal({ title: T('premium.reportTitle', null, '정통 사주 리포트 (서버)'), body: '<div class="small" style="line-height:1.8">' + text + '</div>' });
      }).catch(function (e) {
        rf.disabled = false;
        ui.toast(T('premium.reportFail', { e: (e && e.message ? e.message : '') }, '리포트를 불러오지 못했습니다: ' + (e && e.message ? e.message : '')));
      });
    });
    var rg = document.getElementById('redeem-go');
    if (rg) rg.addEventListener('click', function () {
      var code = (document.getElementById('redeem-code').value || '').trim();
      var msg = document.getElementById('redeem-msg');
      if (!code) { ui.toast(T('premium.needCode', null, '코드를 입력해 주세요')); return; }
      rg.disabled = true;
      KPF.api.redeem(code).then(function (r) {
        rg.disabled = false;
        if (msg) msg.textContent = T('premium.redeemDone', { plan: (r.plan || 'premium'), date: new Date((r.exp || 0) * 1000).toLocaleDateString(I18N.locale ? I18N.locale() : 'ko-KR') }, '등록 완료 · ' + (r.plan || 'premium') + ' · ' + new Date((r.exp || 0) * 1000).toLocaleDateString('ko-KR') + '까지');
        ui.toast(T('premium.redeemDoneToast', null, '후원 코드를 등록했어요'));
        ui.track('redeem', { plan: r.plan });
      }).catch(function (e) {
        rg.disabled = false;
        if (msg) msg.textContent = T('premium.redeemFail', { e: (e && e.message ? e.message : T('premium.unknownError', null, '알 수 없는 오류')) }, '등록 실패: ' + (e && e.message ? e.message : '알 수 없는 오류'));
      });
    });
    renderStarLog();
    var passBuy = document.getElementById('pass-buy');
    if (passBuy) passBuy.addEventListener('click', function () { ui.track('premium_pass_buy', {}); });
    var passGo = document.getElementById('pass-go');
    if (passGo) passGo.addEventListener('click', registerPass);
    var passKey = document.getElementById('pass-key');
    if (passKey) passKey.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); registerPass(); }
    });
    ui.track('premium_view', { stars: stars });
  }

  function apiMode() { return (KPF.api && KPF.api.mode) || 'static'; }
  function paymentsOn() {
    return !!(C.val('payments.enabled', false) && (C.val('payments.products', []) || []).some(function (p) { return p.paymentUrl; }));
  }

  function earnRow(icon, label, value) {
    return '<div class="list-row"><span style="width:26px;text-align:center">' + icon + '</span>' +
      '<div class="grow"><div class="t">' + ui.escapeHtml(label) + '</div></div>' +
      '<b class="tiny" style="color:var(--gold)">' + ui.escapeHtml(value) + '</b></div>';
  }

  function renderStarLog() {
    var host = document.getElementById('star-log');
    if (!host) return;
    var log = (S.load().starLog || []).slice(0, 5);
    if (!log.length) { host.innerHTML = '<p class="small muted" style="margin:0">' + ui.escapeHtml(T('premium.noStarLog', null, '아직 별 내역이 없습니다. 출석부터 해 보세요.')) + '</p>'; return; }
    host.innerHTML = '<div class="list">' + log.map(function (l) {
      return '<div class="list-row"><div class="grow"><div class="t">' + (l.n > 0 ? '+' : '') + l.n + ' ★</div>' +
        '<div class="d">' + ui.escapeHtml(l.reason || '') + '</div></div>' +
        '<span class="tiny muted">' + new Date(l.at).toLocaleDateString('ko-KR') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- 별로 열람 ---------- */
  function openWithStars(plan) {
    var cost = costOf(plan);
    var idolId = requestedIdol;
    if (plan === 'detail' && !KPF.data.member(idolId)) return pickIdolFor(plan);
    if (owned(plan, idolId) && plan === 'monthly') { location.href = PLANS[plan].href(idolId); return; }
    if (owned(plan, idolId)) {
      ui.toast(T('premium.alreadyToast', null, '이미 열람할 수 있어요'));
      location.href = PLANS[plan].href(idolId);
      return;
    }
    var stars = S.stars();
    ui.modal({
      title: T('premium.openTitle', { n: cost }, '별 ' + cost + '개로 열기'),
      body: '<p class="small muted" style="margin:0 0 6px">' + ui.escapeHtml(T('premium.openBody', { plan: PLANS[plan].name, n: cost }, PLANS[plan].name + '을(를) 별 ' + cost + '개로 엽니다.')) + '</p>' +
        '<p class="tiny muted">' + ui.escapeHtml(T('premium.holdStars', { n: stars }, '보유 별 ' + stars + '개') + (stars < cost ? ' · ' + T('premium.shortBy', { n: (cost - stars) }, (cost - stars) + '개 부족') : '')) + '</p>' +
        (stars < cost ? '<a class="btn block ghost mt8" href="index.html">' + ui.escapeHtml(T('premium.goEarn', null, '출석하고 별 모으기')) + '</a>'
          : '<button class="btn primary block mt8" id="do-open">' + ui.escapeHtml(T('premium.useStars', { n: cost }, '별 ' + cost + '개 사용')) + '</button>'),
      onMount: function (w) {
        var b = w.querySelector('#do-open');
        if (!b) return;
        b.addEventListener('click', function () {
          if (!S.spendStars(cost, PLANS[plan].name + ' ' + T('premium.viewWord', null, '열람'))) { ui.toast(T('premium.notEnough2', null, '별이 부족합니다')); return; }
          var ent = S.grant(plan, { idolId: idolId || null, by: 'stars' });
          ui.closeModal();
          ui.track('premium_unlock', { plan: plan, cost: cost });
          ui.toast(T('premium.opened', { plan: PLANS[plan].name }, '열렸어요 · ' + PLANS[plan].name));
          render();
          ui.refreshHeader('my');
          setTimeout(function () { location.href = PLANS[plan].href(idolId); }, 600);
        });
      }
    });
  }

  function pickIdolFor(plan) {
    var list = KPF.data.filterMembers({ sort: 'popular' }).slice(0, 60);
    var favs = S.favorites();
    list.sort(function (a, b) {
      var fa = favs.indexOf(a.id) >= 0 ? 1 : 0, fb = favs.indexOf(b.id) >= 0 ? 1 : 0;
      return fb - fa || b.popularity - a.popularity;
    });
    ui.modal({
      title: T('premium.pickIdolTitle', null, '아이돌을 먼저 선택하세요'),
      body: '<p class="small muted" style="margin:0 0 10px">' + H('premium.pickIdolBody', null, '상세 궁합은 <b>아이돌 1명</b> 단위로 열립니다.') + '</p>' +
        '<div class="idol-grid compact" id="pick-grid">' + list.map(function (m) {
          var g = KPF.data.group(m.group) || {};
          return '<article class="idol-card" data-id="' + m.id + '">' +
            ui.avatar({ name: m.name, groupId: g.name || m.group, imageUrl: m.imageUrl }, 'full') +
            '<div class="idol-name">' + ui.escapeHtml(m.name) + '</div>' +
            '<div class="idol-sub">' + ui.escapeHtml(g.name || '') + '</div></article>';
        }).join('') + '</div>',
      wide: true,
      onMount: function (w) {
        w.querySelectorAll('.idol-card').forEach(function (c) {
          c.addEventListener('click', function () {
            requestedIdol = c.getAttribute('data-id');
            ui.closeModal();
            openWithStars(plan);
          });
        });
      }
    });
  }

  /* 정식 오픈 때 다시 쓰는 결제 흐름 (지금은 접기 영역에서만 호출, 기능 플래그로 차단) */
  function startCheckout(planId) {
    if (!C.val('features.checkout', false)) { ui.toast(T('premium.checkoutLater', null, '정식 오픈 때 열립니다')); return; }
    var plan = S.PLANS[planId];
    if (!plan) return;
    KPF.api.checkout(planId, { idolId: requestedIdol || null }).then(function () {
      ui.toast(T('premium.paidDone', { plan: plan.name }, '결제 완료 · ' + plan.name));
      render();
    }).catch(function (e) { ui.toast(e.message); });
  }

  /* 저장된 이용권은 네트워크 없이 먼저 반영하고, 만료된 키만 조용히 재검증합니다. */
  var savedPass = passState();
  if (savedPass && savedPass.active && passApi().activate) { try { passApi().activate(S, savedPass.key); } catch (e) { /* 저장값 무시 */ } }

  function syncPass() {
    var g = passApi();
    if (!g || typeof g.refresh !== 'function') return;
    var had = S.isPremium();
    g.refresh(S).then(function (st) {
      if (st && st.active && !had && S.isPremium()) { render(); ui.refreshHeader('my'); }
    }).catch(function () { /* 오프라인이면 저장값 그대로 */ });
  }

  Promise.all([KPF.data.load(), (KPF.i18n && KPF.i18n.ready ? KPF.i18n.ready() : Promise.resolve())])
    .then(function () { render(); syncPass(); })
    .catch(function () { render(); syncPass(); });
  document.addEventListener('kpf:lang', render);
})();
