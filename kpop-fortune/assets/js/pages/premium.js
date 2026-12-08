/* 프리미엄 (베타) — 베타 기간 무료 + 별로 열람 + 후원으로 응원하기
 * 가격표·환불·구독 UI는 '정식 오픈 예정' 접기 영역으로 옮겼고, KPF.api.checkout 호출은
 * 그 안의 비활성 버튼에만 남겨 둡니다(코드 유지, 정식 오픈 때 활성화).
 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, C = KPF.config;
  ui.boot('my');

  var root = document.getElementById('premium-root');
  var params = new URLSearchParams(location.search);
  var requestedIdol = params.get('idol') || '';

  var PLANS = {
    detail: {
      icon: '💜', name: '오늘의 상세 궁합',
      features: ['선택한 아이돌 1명', '오늘 하루 상세 궁합 5개 항목', '다섯 기운의 균형'],
      href: function (idolId) { return idolId ? 'match.html?id=' + encodeURIComponent(idolId) : 'idols.html'; }
    },
    anniv: {
      icon: '🎂', name: '최애 기념일 리포트',
      features: ['최애 생일·데뷔일 기준 궁합', '기념일 D-Day 캘린더', '다음 기념일 안내'],
      href: function () { return 'calendar.html'; }
    },
    saju: {
      icon: '📜', name: '정통 사주 리포트',
      features: ['사주팔자 4주 전체', '십신·용신·신살', '연애·재물·직장·결혼·인연운 · 대운'],
      href: function () { return 'saju.html'; }
    },
    monthly: {
      icon: '✨', name: '프리미엄 30일 패스',
      features: ['모든 상세 궁합 열람', '모든 사주 리포트 열람', '광고 없이 이용'],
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

  function render() {
    var stars = S.stars();
    var cfg = C.get();
    var beta = C.val('beta.freePremium', true) !== false;
    var supportUrl = String(cfg.supportUrl || '');
    var rules = cfg.starRules || {};
    var ent = S.entitlements();

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">프리미엄</h1>' +
      '<span class="tag" style="color:var(--gold)">' + ui.escapeHtml(C.val('beta.label', '베타 기간')) + '</span>' +
      '</div>' +

      '<div class="card" style="border-color:rgba(251,191,36,.42);background:linear-gradient(150deg,rgba(251,191,36,.15),rgba(236,72,153,.08))">' +
      '<h2 style="margin:0 0 6px;font-size:17px;letter-spacing:-.02em">지금은 베타 · 별로 열어 보세요</h2>' +
      '<p class="small" style="margin:0;line-height:1.75;color:#F4EDFF">' +
      '정식 결제 전까지 프리미엄 콘텐츠를 <b>별(★)</b>로 열 수 있어요. 별은 출석·공유·초대로 모으고, 결제는 하지 않습니다.' +
      '</p>' +
      '<div class="row between mt12" style="gap:8px">' +
      '<div class="tiny muted">보유 별</div><b style="color:var(--gold);font-size:16px">★ ' + stars + '</b>' +
      '</div>' +
      '</div>' +

      '<div class="section-head mt16"><h2>별로 열람</h2><span class="tiny muted">' + (beta ? '베타 기간' : '') + '</span></div>' +
      '<div class="plans">' + ORDER.map(function (id) {
        var p = PLANS[id];
        var cost = costOf(id);
        var mine = owned(id, requestedIdol);
        return '<div class="plan ' + (id === 'monthly' ? 'hot' : '') + '">' +
          (id === 'monthly' ? '<span class="tag">30일</span>' : '') +
          '<div style="font-size:20px">' + p.icon + '</div>' +
          '<h4>' + ui.escapeHtml(p.name) + '</h4>' +
          '<div class="price">★ ' + cost + '<small>/ 열람</small></div>' +
          '<ul>' + p.features.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
          '<button class="btn ' + (id === 'monthly' ? 'primary' : '') + ' block" data-open="' + id + '">' +
          (mine ? '이미 열람 가능 · 열어 보기' : (stars >= cost ? '별 ' + cost + '개로 열기' : '별이 부족해요')) +
          '</button>' +
          '</div>';
      }).join('') + '</div>' +

      '<div class="card tight mt12">' +
      '<div class="tiny muted" style="margin-bottom:6px">오늘의 상세 궁합은 아이돌을 먼저 고릅니다</div>' +
      '<button class="btn block ghost" id="pick-idol">아이돌 선택하고 상세 궁합 보기</button>' +
      '</div>' +

      '<section class="section" id="earn">' +
      '<div class="section-head"><h2>별 모으는 법</h2><span class="tiny muted">하루마다</span></div>' +
      '<div class="card tight"><div class="list">' +
      earnRow('📅', '출석 체크', '별 ' + (rules.attendance || 1) + '개') +
      earnRow('🔥', '7일 연속 출석 보너스', '별 ' + (rules.streak7Bonus || 5) + '개') +
      earnRow('📸', '결과 공유', '별 ' + (rules.share || 1) + '개 · 하루 ' + (rules.shareDailyLimit || 3) + '회까지') +
      earnRow('👥', '친구 초대 링크로 들어온 친구', '별 ' + (rules.invite || 5) + '개') +
      '</div></div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>후원으로 응원하기</h2></div>' +
      '<div class="card tight">' +
      '<p class="small muted" style="margin:0 0 10px;line-height:1.7">서비스가 계속 돌아가도록 후원해 주세요. 후원은 열람 권한과 무관하게 순수한 응원입니다.</p>' +
      (supportUrl
        ? '<a class="btn block primary" href="' + ui.escapeHtml(supportUrl) + '" target="_blank" rel="noopener">후원 페이지 열기</a>'
        : '<button class="btn block" id="support-soon">후원 링크 준비 중</button>') +
      '</div></section>' +

      '<section class="section" id="redeem">' +
      '<div class="section-head"><h2>후원 코드 등록</h2><span class="tiny muted">서버 연결 시</span></div>' +
      '<div class="card tight">' +
      '<p class="small muted" style="margin:0 0 8px;line-height:1.7">후원·결제로 받은 코드를 넣으면 열람 권한 토큰이 발급됩니다. 토큰은 이 브라우저에만 저장됩니다.</p>' +
      '<div class="row" style="gap:8px"><input id="redeem-code" class="input grow" placeholder="KPF-XXXXXX" autocomplete="off">' +
      '<button class="btn sm primary" id="redeem-go">등록</button></div>' +
      '<p class="tiny muted" id="redeem-msg" style="margin:8px 0 0">' + (apiMode() === 'remote' ? '서버 연결됨 · 코드 등록 가능' : '서버(Worker) 미연결 · 코드 등록은 apiBase 설정 후 사용할 수 있습니다.') + '</p>' +
      (KPF.api && KPF.api.licenseToken && KPF.api.licenseToken()
        ? '<button class="btn sm block mt8" id="report-fetch">서버 리포트 열기</button>'
        : '') +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + (paymentsOn() ? '별 구매 · 시즌 패스' : '별 구매 · 시즌 패스 (준비 중)') + '</h2></div>' +
      '<div class="card tight">' +
      (paymentsOn()
        ? (C.val('payments.products', []) || []).map(function (pr) {
            return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(pr.name || pr.code) + '</div>' +
              '<div class="d">' + ui.fmtWon(pr.amount || 0) + (pr.stars ? ' · 별 ' + pr.stars + '개' : '') + '</div></div>' +
              (pr.paymentUrl
                ? '<a class="btn sm primary" href="' + ui.escapeHtml(pr.paymentUrl) + '" target="_blank" rel="noopener">구매</a>'
                : '<span class="tag">링크 준비 중</span>') + '</div>';
          }).join('')
        : '<p class="small muted" style="margin:0;line-height:1.7">정식 결제 전까지는 별을 출석·공유·초대로 모아 씁니다. 상품 구성과 결제 링크는 <code>data/config.json</code> 의 <code>payments</code> 에서 켜고 끕니다.</p>') +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>내 권한</h2><span class="tiny muted">' + ui.escapeHtml((S.currentUser() && S.currentUser().email) || '비회원') + '</span></div>' +
      (ent.length ? '<div class="list">' + ent.slice(-8).reverse().map(function (e) {
        var nm = (PLANS[e.plan] || {}).name || ((S.PLANS[e.plan] || {}).name) || e.plan;
        return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(nm) + '</div>' +
          '<div class="d">' + new Date(e.at).toLocaleDateString('ko-KR') + ' 열람' +
          (e.idolId ? ' · ' + ui.escapeHtml((KPF.data.member(e.idolId) || {}).name || e.idolId) : '') +
          (e.until ? ' · ' + new Date(e.until).toLocaleDateString('ko-KR') + '까지' : '') + '</div></div>' +
          '<span class="tag">사용 가능</span></div>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0">아직 열람 권한이 없습니다. 별로 열면 여기에 표시됩니다.</p></div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>내 별 내역</h2><span class="tiny muted">최근 5건</span></div>' +
      '<div class="card tight" id="star-log"></div>' +
      '</section>' +

      '<details class="adv mt16">' +
      '<summary>정식 오픈 예정 · 가격과 환불 안내</summary>' +
      '<div class="card tight" style="margin-top:10px">' +
      '<p class="small muted" style="margin:0 0 10px;line-height:1.75">정식 오픈 시 아래 상품으로 결제를 받을 예정입니다. 지금은 결제 기능이 꺼져 있고 카드 정보도 받지 않습니다.</p>' +
      '<table class="data"><thead><tr><th>상품</th><th>가격</th><th>기간</th></tr></thead><tbody>' +
      [['detail', '상세 궁합', '1회 · 당일'], ['anniv', '기념일 리포트', '30일'], ['saju', '정통 사주 리포트', '30일'], ['monthly', '프리미엄 구독', '월']].map(function (r) {
        var pl = S.PLANS[r[0]] || {};
        return '<tr><td>' + ui.escapeHtml(r[1]) + '</td><td class="num">' + ui.fmtWon(pl.price || 0) + '</td><td class="muted">' + r[2] + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="tiny muted" style="margin:10px 0;line-height:1.7">결제 후 7일 이내·미열람 시 전액 환불, 구독은 1클릭 해지.<br>정식 오픈 전 문의: ' +
      (C.val('feedbackUrl', '') ? '<a href="' + ui.escapeHtml(C.val('feedbackUrl', '')) + '">문의하기</a>' : '사이트 문의 채널') + '</p>' +
      '<button class="btn block" id="checkout-soon" disabled>정식 오픈 시 결제 활성화</button>' +
      '</div></details>' +

      '<p class="tiny muted center mt16">재미로 보는 콘텐츠입니다. 투자·의료·법률 판단의 근거로 쓰지 마세요.</p>';

    root.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () { openWithStars(b.getAttribute('data-open')); });
    });
    var pick = document.getElementById('pick-idol');
    if (pick) pick.addEventListener('click', function () { location.href = 'idols.html'; });
    var soon = document.getElementById('support-soon');
    if (soon) soon.addEventListener('click', function () { ui.toast('후원 링크를 준비 중이에요'); });
    var cs = document.getElementById('checkout-soon');
    if (cs) cs.addEventListener('click', function () { startCheckout('saju'); });
    var rf = document.getElementById('report-fetch');
    if (rf) rf.addEventListener('click', function () {
      rf.disabled = true;
      KPF.api.premiumReport().then(function (r) {
        rf.disabled = false;
        var text = r && r.report ? String(r.report).replace(/\n/g, '<br>') : (r.note || '리포트가 비어 있습니다.');
        ui.modal({ title: '정통 사주 리포트 (서버)', body: '<div class="small" style="line-height:1.8">' + text + '</div>' });
      }).catch(function (e) {
        rf.disabled = false;
        ui.toast('리포트를 불러오지 못했습니다: ' + (e && e.message ? e.message : ''));
      });
    });
    var rg = document.getElementById('redeem-go');
    if (rg) rg.addEventListener('click', function () {
      var code = (document.getElementById('redeem-code').value || '').trim();
      var msg = document.getElementById('redeem-msg');
      if (!code) { ui.toast('코드를 입력해 주세요'); return; }
      rg.disabled = true;
      KPF.api.redeem(code).then(function (r) {
        rg.disabled = false;
        if (msg) msg.textContent = '등록 완료 · ' + (r.plan || 'premium') + ' · ' + new Date((r.exp || 0) * 1000).toLocaleDateString('ko-KR') + '까지';
        ui.toast('후원 코드를 등록했어요');
        ui.track('redeem', { plan: r.plan });
      }).catch(function (e) {
        rg.disabled = false;
        if (msg) msg.textContent = '등록 실패: ' + (e && e.message ? e.message : '알 수 없는 오류');
      });
    });
    renderStarLog();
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
    if (!log.length) { host.innerHTML = '<p class="small muted" style="margin:0">아직 별 내역이 없습니다. 출석부터 해 보세요.</p>'; return; }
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
      ui.toast('이미 열람할 수 있어요');
      location.href = PLANS[plan].href(idolId);
      return;
    }
    var stars = S.stars();
    ui.modal({
      title: '별 ' + cost + '개로 열기',
      body: '<p class="small muted" style="margin:0 0 6px">' + ui.escapeHtml(PLANS[plan].name) + '을(를) 별 ' + cost + '개로 엽니다.</p>' +
        '<p class="tiny muted">보유 별 ' + stars + '개' + (stars < cost ? ' · ' + (cost - stars) + '개 부족' : '') + '</p>' +
        (stars < cost ? '<a class="btn block ghost mt8" href="index.html">출석하고 별 모으기</a>'
          : '<button class="btn primary block mt8" id="do-open">별 ' + cost + '개 사용</button>'),
      onMount: function (w) {
        var b = w.querySelector('#do-open');
        if (!b) return;
        b.addEventListener('click', function () {
          if (!S.spendStars(cost, PLANS[plan].name + ' 열람')) { ui.toast('별이 부족합니다'); return; }
          var ent = S.grant(plan, { idolId: idolId || null, by: 'stars' });
          ui.closeModal();
          ui.track('premium_unlock', { plan: plan, cost: cost });
          ui.toast('열렸어요 · ' + PLANS[plan].name);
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
      title: '아이돌을 먼저 선택하세요',
      body: '<p class="small muted" style="margin:0 0 10px">상세 궁합은 <b>아이돌 1명</b> 단위로 열립니다.</p>' +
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
    if (!C.val('features.checkout', false)) { ui.toast('정식 오픈 때 열립니다'); return; }
    var plan = S.PLANS[planId];
    if (!plan) return;
    KPF.api.checkout(planId, { idolId: requestedIdol || null }).then(function () {
      ui.toast('결제 완료 · ' + plan.name);
      render();
    }).catch(function (e) { ui.toast(e.message); });
  }

  Promise.all([KPF.data.load(), (KPF.i18n && KPF.i18n.ready ? KPF.i18n.ready() : Promise.resolve())])
    .then(render).catch(render);
  document.addEventListener('kpf:lang', render);
})();
