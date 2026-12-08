/* 프리미엄 · 결제(데모) — 상품, 권한 범위, 1클릭 해지·환불, 별 포인트 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui;
  ui.boot('my');

  var root = document.getElementById('premium-root');
  var params = new URLSearchParams(location.search);
  var requestedPlan = params.get('plan') || '';
  var requestedIdol = params.get('idol') || '';

  var PLAN_LIST = ['detail', 'saju', 'anniv', 'monthly'];
  var FEATURES = {
    detail: ['선택한 아이돌 1명', '일간·지지·오행·일진 5개 항목', '오행 분포 비교', '당일 한정 열람'],
    saju: ['사주팔자 4주 전체', '십신·용신·신살', '연애·재물·직장·결혼·인연운', '대운 8개 · 30일 열람'],
    anniv: ['최애 생일·데뷔일 기준 궁합', '기념일 D-Day 캘린더', '다음 기념일 리포트', '30일 열람'],
    monthly: ['모든 상세 궁합 무제한', '모든 사주 리포트 무제한', '광고 제거', '최애 3명 아침 알림']
  };

  function planName(id) { return (S.PLANS[id] || {}).name || id; }
  function owned(planId, idolId) {
    if (S.isPremium()) return true;
    return S.hasEntitlement(planId, idolId);
  }

  function render() {
    var u = S.currentUser();
    var ent = S.entitlements();
    var sub = S.subscription();
    var stars = S.stars();

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">프리미엄</h1>' +
      '<p class="small muted" style="margin:0 0 10px">무료로 보는 것과, 사주를 끝까지 읽는 것.</p>' +

      (sub && sub.status === 'active' ? subscriptionCard(sub) : '') +

      '<div class="section-head mt16"><h2>이용권</h2><span class="tiny muted">3,900~6,900원</span></div>' +
      '<div class="plans">' + PLAN_LIST.map(function (id) {
        var p = S.PLANS[id];
        return '<div class="plan ' + (id === 'monthly' ? 'hot' : '') + '">' +
          (id === 'monthly' ? '<span class="tag">구독</span>' : id === 'detail' ? '<span class="tag">1회</span>' : '') +
          '<h4>' + p.name + '</h4>' +
          '<div class="price">' + ui.fmtWon(p.price) + '<small>/ ' + p.period + '</small></div>' +
          '<ul>' + FEATURES[id].map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
          '<button class="btn ' + (id === 'monthly' ? 'primary' : '') + ' block" data-buy="' + id + '">' +
          (owned(id) ? '이용 중 · 추가 구매' : '결제하고 열람하기') + '</button>' +
          '</div>';
      }).join('') + '</div>' +

      '<div class="card tight mt12">' +
      '<div class="row between"><div><b style="font-size:13.5px">오늘의 상세 궁합은 아이돌을 먼저 선택합니다</b>' +
      '<div class="tiny muted">아이돌 미선택 결제를 막아, 엉뚱한 결제가 생기지 않게 했습니다.</div></div></div>' +
      '<button class="btn block ghost mt8" id="pick-idol">아이돌 선택하고 상세 궁합 보기</button>' +
      '</div>' +

      '<section class="section" id="stars">' +
      '<div class="section-head"><h2>별 포인트</h2><span class="tiny muted">보유 ★ ' + stars + '개</span></div>' +
      '<div class="card tight">' +
      '<p class="small muted" style="margin:0 0 10px">타로 추가 뽑기(별 ' + S.TAROT_EXTRA_COST + '개)와 카드 아트에 씁니다. 출석·이벤트로도 쌓입니다.</p>' +
      '<div class="row" style="gap:8px">' + ['stars_1100', 'stars_3300', 'stars_5500'].map(function (id) {
        var p = S.PLANS[id];
        return '<button class="btn grow" data-buy="' + id + '">' + p.name + '<br><span class="tiny">' + ui.fmtWon(p.price) + '</span></button>';
      }).join('') + '</div>' +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>무료 / 유료 구분</h2></div>' +
      '<div class="card tight"><table class="data"><thead><tr><th>기능</th><th>무료</th><th>유료</th></tr></thead><tbody>' +
      [
        ['아이돌 검색·프로필', 'O', 'O'],
        ['오늘의 운세', 'O', 'O'],
        ['오늘의 타로', '1일 1장', '추가 뽑기'],
        ['궁합 점수 + 일간 관계 1항목', 'O', 'O'],
        ['상세 궁합 5항목', '-', S.PLANS.detail.name],
        ['정통 사주 리포트', '일부', S.PLANS.saju.name],
        ['기념일 리포트', '-', S.PLANS.anniv.name],
        ['전체 무제한 + 광고 제거', '-', '월 구독']
      ].map(function (r) {
        return '<tr><td>' + r[0] + '</td><td class="muted">' + r[1] + '</td><td style="color:var(--pink-2);font-weight:700">' + r[2] + '</td></tr>';
      }).join('') + '</tbody></table></div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>내 권한</h2><span class="tiny muted">' + (u ? ui.escapeHtml(u.email) : '비회원') + '</span></div>' +
      (ent.length ? '<div class="list">' + ent.map(function (e) {
        var pl = S.PLANS[e.plan] || { name: e.plan };
        return '<div class="list-row"><div class="grow"><div class="t">' + pl.name + '</div>' +
          '<div class="d">' + new Date(e.at).toLocaleDateString('ko-KR') + ' 부여' +
          (e.idolId ? ' · ' + ui.escapeHtml((KPF.data.member(e.idolId) || {}).name || e.idolId) : '') +
          (e.date ? ' · ' + e.date + ' 하루' : '') +
          (e.until ? ' · ' + new Date(e.until).toLocaleDateString('ko-KR') + '까지' : '') + '</div></div>' +
          '<span class="tag">사용 가능</span></div>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0">아직 열람 권한이 없습니다. 무료 콘텐츠는 계속 이용할 수 있어요.</p></div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>결제 내역</h2><a href="terms.html#refund" class="tiny muted">환불 규정 →</a></div>' +
      '<div id="payments"></div>' +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>해지 · 환불</h2></div>' +
      '<div class="card tight"><p class="small muted" style="margin:0 0 10px;line-height:1.75">' +
      '구독은 <b>버튼 한 번으로 즉시 해지</b>되며, 해지 후에도 결제한 기간까지는 그대로 이용할 수 있습니다. ' +
      '결제 후 7일 이내이고 리포트를 열람하지 않았다면 전액 환불을 신청할 수 있습니다(전자상거래법 제17조). ' +
      '환불은 신청 후 영업일 3일 이내에 처리됩니다.' +
      '</p>' +
      '<a class="btn block ghost" href="terms.html#refund">환불 규정 자세히 보기</a>' +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>결제 연동 안내</h2></div>' +
      '<div class="card tight"><p class="small muted" style="margin:0;line-height:1.75">' +
      '이 MVP는 정적 호스팅(GitHub Pages)이라 서버가 없습니다. 결제는 <b>데모 모드</b>로 브라우저에만 기록되고 실제 청구는 없습니다. ' +
      '카드 번호는 이 화면에서 수집하지 않습니다. 실서비스에서는 ① PG 결제창 호출 ② 서버에서 승인 금액·상품 검증 ③ 권한 부여(서버 DB) 순서로 교체하며, ' +
      '<code>KPF.api.prepareOrder → confirmOrder → grant</code> 가 그 자리에 대응합니다.' +
      '</p></div></section>';

    root.querySelectorAll('[data-buy]').forEach(function (b) {
      b.addEventListener('click', function () { startCheckout(b.getAttribute('data-buy')); });
    });
    var pick = document.getElementById('pick-idol');
    if (pick) pick.addEventListener('click', function () { location.href = 'idols.html'; });
    var cancelBtn = document.getElementById('cancel-sub');
    if (cancelBtn) cancelBtn.addEventListener('click', cancelFlow);
    var refundBtn = document.getElementById('refund-req');
    if (refundBtn) refundBtn.addEventListener('click', function () {
      var r = S.requestRefund('구독 환불 신청');
      ui.toast('환불 신청 접수 · ' + r.id);
      render();
    });

    renderPayments();

    var autoPlan = requestedPlan;
    requestedPlan = '';
    if (autoPlan && root.querySelector('[data-buy="' + autoPlan + '"]')) {
      setTimeout(function () { startCheckout(autoPlan); }, 380);
    }
  }

  function subscriptionCard(sub) {
    return '<div class="card mt12" style="border-color:rgba(251,191,36,.4);background:linear-gradient(150deg,rgba(251,191,36,.14),rgba(236,72,153,.08))">' +
      '<div class="row between"><b>프리미엄 구독 이용 중</b><span class="tag" style="color:var(--gold)">' + new Date(sub.until).toLocaleDateString('ko-KR') + '까지</span></div>' +
      '<p class="small muted" style="margin:8px 0 0">모든 상세 궁합·사주 리포트 무제한, 광고 제거, 최애 3명 아침 알림.</p>' +
      '<button class="btn sm ghost mt8" id="cancel-sub">구독 해지 (1클릭)</button>' +
      (S.refundEligible(sub) ? '<button class="btn sm ghost mt8" id="refund-req">환불 신청 (7일 이내)</button>' : '') +
      '</div>';
  }

  function renderPayments() {
    var host = document.getElementById('payments');
    var list = S.payments();
    if (!list.length) {
      host.innerHTML = '<div class="card tight"><p class="small muted" style="margin:0">결제 내역이 없습니다.</p></div>';
      return;
    }
    host.innerHTML = '<div class="list">' + list.map(function (p) {
      return '<div class="list-row"><div class="grow">' +
        '<div class="t">' + ui.escapeHtml(p.planName) + ' <span class="tag" style="margin-left:4px">' + (p.refunded ? '환불' : '데모') + '</span></div>' +
        '<div class="d">' + p.id + ' · ' + new Date(p.at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</div>' +
        '</div><div class="r"><b>' + ui.fmtWon(p.amount) + '</b><div class="tiny muted">' + ui.escapeHtml(p.status) + '</div></div></div>';
    }).join('') + '</div>';
  }

  /* ---------- 1클릭 해지 ---------- */
  function cancelFlow() {
    var r = S.cancelSubscription('사용자 직접 해지');
    if (!r.ok) { ui.toast(r.message); return; }
    ui.modal({
      title: '구독을 해지했습니다',
      body: '<p class="small" style="line-height:1.75">' + ui.escapeHtml(r.message) + '</p>' +
        (r.refundable
          ? '<p class="tiny muted">결제 후 7일 이내라 환불 신청이 가능합니다. 아래 버튼으로 신청할 수 있어요.</p>' +
          '<button class="btn primary block" id="rf">환불 신청하기</button>'
          : '<p class="tiny muted">환불 가능 기간(결제 후 7일)이 지나 환불 대상이 아닙니다.</p>') +
        '<button class="btn ghost block" id="ok">확인</button>',
      onMount: function (w) {
        w.querySelector('#ok').addEventListener('click', function () { ui.closeModal(); render(); });
        var rf = w.querySelector('#rf');
        if (rf) rf.addEventListener('click', function () {
          var rr = S.requestRefund('구독 해지 후 환불');
          ui.closeModal();
          ui.toast('환불 신청 접수 · ' + rr.id);
          render();
        });
      }
    });
    render();
  }

  /* ---------- 체크아웃 ---------- */
  function startCheckout(planId) {
    var plan = S.PLANS[planId];
    if (!plan) return;
    if (!S.currentUser()) {
      ui.modal({
        title: '로그인이 필요해요',
        body: '<p class="small muted">결제 후 열람 권한을 계정에 저장합니다. 로그인하거나 새로 가입해 주세요.</p>' +
          '<a class="btn primary block" href="auth.html?next=' + encodeURIComponent('premium.html?plan=' + planId + (requestedIdol ? '&idol=' + requestedIdol : '')) + '">로그인 / 가입</a>'
      });
      return;
    }

    var needsIdol = planId === 'detail' || planId === 'anniv';
    var idolId = requestedIdol;
    if (needsIdol && !KPF.data.member(idolId)) {
      return pickIdolFor(planId);
    }

    var idolName = idolId && KPF.data.member(idolId) ? KPF.data.member(idolId).name : '';

    ui.modal({
      title: '결제 확인',
      body:
        '<div class="card tight" style="margin-bottom:12px">' +
        '<div class="row between"><b>' + plan.name + '</b><b>' + ui.fmtWon(plan.price) + '</b></div>' +
        '<div class="tiny muted" style="margin-top:4px">' + plan.period + ' · ' + plan.desc + (idolName ? ' · 대상: ' + ui.escapeHtml(idolName) : '') + '</div>' +
        (planId === 'detail' ? '<div class="tiny muted" style="margin-top:4px;color:var(--gold)">당일 한정 · 내일은 다시 열람이 필요합니다.</div>' : '') +
        (planId === 'monthly' ? '<div class="tiny muted" style="margin-top:4px;color:var(--gold)">월 ' + ui.fmtWon(plan.price) + ' 자동결제 · 언제든 1클릭 해지</div>' : '') +
        '</div>' +
        '<div class="notice" style="margin-bottom:14px"><span>ℹ️</span><div>데모 결제입니다. 카드 정보를 받지 않고 실제 금액도 청구되지 않습니다.</div></div>' +
        '<label class="checkline"><input type="checkbox" id="agree"> <span>[필수] 상품·가격·이용 기간과 <a href="terms.html#refund" target="_blank">환불 규정</a>을 확인했으며 결제에 동의합니다.</span></label>' +
        '<label class="checkline" style="margin-top:8px"><input type="checkbox" id="agree2"> <span>[필수] 구독인 경우 다음 결제일 자동결제 및 1클릭 해지 조건에 동의합니다.</span></label>' +
        '<button class="btn primary block mt12" id="pay">' + ui.fmtWon(plan.price) + ' 데모 결제하기</button>',
      onMount: function (w) {
        w.querySelector('#pay').addEventListener('click', function () {
          if (!w.querySelector('#agree').checked) { ui.toast('결제 동의에 체크해 주세요'); return; }
          if (planId === 'monthly' && !w.querySelector('#agree2').checked) { ui.toast('자동결제·해지 조건에 동의해 주세요'); return; }
          var btn = this;
          btn.disabled = true;
          btn.textContent = '승인 중…';
          KPF.api.checkout(planId, { idolId: idolId || null }).then(function (res) {
            ui.closeModal();
            ui.toast('결제 완료 · ' + plan.name);
            render();
            ui.refreshHeader('my');
            setTimeout(function () {
              ui.modal({
                title: '결제가 완료되었습니다',
                body: '<div class="card tight"><div class="kv"><span>상품</span><b>' + plan.name + '</b></div>' +
                  '<div class="kv"><span>금액</span><b>' + ui.fmtWon(plan.price) + '</b></div>' +
                  '<div class="kv"><span>영수증</span><b>' + res.receipt.id + '</b></div>' +
                  '<div class="kv"><span>결제수단</span><b>데모 카드</b></div></div>' +
                  '<p class="tiny muted" style="margin:10px 0 0">실서비스에서는 이 영수증이 서버에 저장되고 PG 대시보드에서 확인됩니다.</p>' +
                  '<a class="btn primary block" href="' + (planId === 'saju' ? 'saju.html' : planId === 'anniv' ? 'calendar.html' : idolId ? 'match.html?id=' + idolId : 'premium.html#stars') + '">열람하러 가기</a>'
              });
            }, 240);
          }).catch(function (e) {
            btn.disabled = false;
            btn.textContent = ui.fmtWon(plan.price) + ' 데모 결제하기';
            ui.toast(e.message);
          });
        });
      }
    });
  }

  function pickIdolFor(planId) {
    var list = KPF.data.filterMembers({ sort: 'popular' }).slice(0, 80);
    var favs = S.favorites();
    var sorted = list.slice().sort(function (a, b) {
      var fa = favs.indexOf(a.id) >= 0 ? 1 : 0, fb = favs.indexOf(b.id) >= 0 ? 1 : 0;
      return fb - fa || b.popularity - a.popularity;
    });
    ui.modal({
      title: '아이돌을 먼저 선택하세요',
      body: '<p class="small muted" style="margin:0 0 10px">상세 궁합·기념일 리포트는 <b>아이돌 1명</b> 단위로 열립니다.</p>' +
        '<div class="idol-grid compact" id="pick-grid">' + sorted.map(function (m) {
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
            var id = c.getAttribute('data-id');
            requestedIdol = id;
            ui.closeModal();
            startCheckout(planId);
          });
        });
      }
    });
  }

  /* 아이돌 데이터가 준비된 뒤 렌더(자동 결제 흐름이 아이돌을 못 찾는 문제 방지) */
  KPF.data.load().then(render).catch(render);
})();
