/* 프리미엄 · 결제(데모) — 플랜, 체크아웃, 권한, 결제 내역 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju;
  ui.boot('my');

  var root = document.getElementById('premium-root');
  var params = new URLSearchParams(location.search);
  var requestedPlan = params.get('plan') || '';
  var requestedIdol = params.get('idol') || '';

  var PLAN_LIST = [
    {
      id: 'detail', hot: false, tag: '',
      features: ['아이돌 1명 상세 궁합', '일간·지지·오행 보완 분석', '오늘 일진 해석 5개 항목', '오행 분포 비교표']
    },
    {
      id: 'saju', hot: false, tag: '',
      features: ['사주팔자 4주 전체', '십신·용신 분석', '올해운세 + 12개월 흐름', '신강·신약 해설']
    },
    {
      id: 'premium', hot: true, tag: 'BEST',
      features: ['상세 궁합 + 정통 사주 리포트', '모든 아이돌 궁합 상세 열람', '월간 리포트 포함', '결제 1회로 전부 열람']
    },
    {
      id: 'monthly', hot: false, tag: '구독',
      features: ['모든 프리미엄 콘텐츠 무제한', '매월 새 리포트 갱신', '언제든 해지 가능', '월 9,900원']
    }
  ];

  function render() {
    var u = S.currentUser();
    var ent = S.entitlements();
    var hasMonthly = ent.some(function (e) { return e.plan === 'monthly'; });

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">프리미엄</h1>' +
      '<p class="small muted" style="margin:0 0 4px">무료로 보는 것과, 사주를 끝까지 읽는 것.</p>' +

      (hasMonthly ? subscriptionCard(ent) : '') +

      '<div class="plans mt16">' + PLAN_LIST.map(function (p) {
        var plan = S.PLANS[p.id];
        return '<div class="plan ' + (p.hot ? 'hot' : '') + '">' +
          (p.tag ? '<span class="tag">' + p.tag + '</span>' : '') +
          '<h4>' + plan.name + '</h4>' +
          '<div class="price">' + ui.fmtWon(plan.price) + '<small>/ ' + plan.period + '</small></div>' +
          '<ul>' + p.features.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
          '<button class="btn ' + (p.hot ? 'primary' : '') + ' block" data-buy="' + p.id + '">' +
          (owned(p.id) ? '이미 열람 권한 있음' : '결제하고 열람하기') + '</button>' +
          '</div>';
      }).join('') + '</div>' +

      '<section class="section">' +
      '<div class="section-head"><h2>무료 / 유료 구분</h2></div>' +
      '<div class="card tight"><table class="data"><thead><tr><th>기능</th><th>무료</th><th>프리미엄</th></tr></thead><tbody>' +
      [
        ['아이돌 검색·프로필', 'O', 'O'],
        ['오늘의 운세', 'O', 'O'],
        ['무료 타로 7종', 'O', 'O'],
        ['기본 궁합 점수·미리보기', 'O', 'O'],
        ['상세 궁합 5개 항목', '-', 'O'],
        ['정통 사주·올해운세', '일부', 'O'],
        ['프리미엄 종합 궁합', '-', 'O'],
        ['월간 리포트', '-', 'O']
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
          (e.until ? ' · ' + new Date(e.until).toLocaleDateString('ko-KR') + '까지' : '') + '</div></div>' +
          '<span class="tag">사용 가능</span></div>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0">아직 열람 권한이 없습니다. 무료 콘텐츠는 계속 이용할 수 있어요.</p></div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>결제 내역</h2></div>' +
      '<div id="payments"></div>' +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>결제 연동 안내</h2></div>' +
      '<div class="card tight"><p class="small muted" style="margin:0;line-height:1.75">' +
      '이 MVP는 정적 호스팅(GitHub Pages)이라 서버가 없습니다. 결제는 <b>데모 모드</b>로 브라우저에만 기록되고 실제 청구는 없습니다. ' +
      '실서비스에서는 ① PG 결제창 호출 ② 서버에서 승인 금액·상품 검증 ③ 권한 부여(서버 DB) 순서로 교체합니다. ' +
      '이 사이트의 <code>KPF.store.addPayment / grant</code> 함수가 그 자리에 그대로 대응합니다.' +
      '</p></div></section>';

    root.querySelectorAll('[data-buy]').forEach(function (b) {
      b.addEventListener('click', function () { startCheckout(b.getAttribute('data-buy')); });
    });

    renderPayments();

    var autoPlan = requestedPlan;
    requestedPlan = '';
    if (autoPlan && root.querySelector('[data-buy="' + autoPlan + '"]')) {
      setTimeout(function () { startCheckout(autoPlan); }, 420);
    }
  }

  function owned(planId) {
    if (planId === 'detail') return S.hasEntitlement('detail');
    return S.entitlements().some(function (e) {
      return e.plan === planId || e.plan === 'monthly' || e.plan === 'premium';
    });
  }

  function subscriptionCard(ent) {
    var m = ent.filter(function (e) { return e.plan === 'monthly'; })[0];
    if (!m) return '';
    return '<div class="card mt12" style="border-color:rgba(251,191,36,.4);background:linear-gradient(150deg,rgba(251,191,36,.14),rgba(236,72,153,.08))">' +
      '<div class="row between"><b>월간 구독 이용 중</b><span class="tag" style="color:var(--gold)">' + new Date(m.until).toLocaleDateString('ko-KR') + '까지</span></div>' +
      '<p class="small muted" style="margin:8px 0 0">모든 프리미엄 콘텐츠를 무제한으로 열람할 수 있습니다.</p>' +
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
        '<div class="t">' + ui.escapeHtml(p.planName) + ' <span class="tag" style="margin-left:4px">데모</span></div>' +
        '<div class="d">' + p.id + ' · ' + new Date(p.at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</div>' +
        '</div><div class="r"><b>' + ui.fmtWon(p.amount) + '</b><div class="tiny muted">' + ui.escapeHtml(p.status) + '</div></div></div>';
    }).join('') + '</div>';
  }

  /* ---------- 체크아웃 모달 ---------- */
  function startCheckout(planId) {
    var plan = S.PLANS[planId];
    if (!plan) return;
    if (!S.currentUser()) {
      ui.modal({
        title: '로그인이 필요해요',
        body: '<p class="small muted">결제 후 열람 권한을 계정에 저장합니다. 로그인하거나 새로 가입해 주세요.</p>' +
          '<a class="btn primary block" href="auth.html?next=' + encodeURIComponent('premium.html?plan=' + planId + (requestedIdol ? '&idol=' + requestedIdol : '')) + '">로그인 / 가입</a>',
        onMount: function () { }
      });
      return;
    }

    var idolName = requestedIdol && KPF.data.member(requestedIdol) ? KPF.data.member(requestedIdol).name : '';

    ui.modal({
      title: '결제 확인',
      body:
        '<div class="card tight" style="margin-bottom:12px">' +
        '<div class="row between"><b>' + plan.name + '</b><b>' + ui.fmtWon(plan.price) + '</b></div>' +
        '<div class="tiny muted" style="margin-top:4px">' + plan.desc + (idolName ? ' · 대상: ' + ui.escapeHtml(idolName) : '') + '</div>' +
        '</div>' +
        '<div class="notice" style="margin-bottom:14px"><span>ℹ️</span><div>데모 결제입니다. 실제 금액이 청구되지 않습니다.</div></div>' +
        '<div class="field"><label>카드 번호</label><input id="cc-num" value="4242 4242 4242 4242" inputmode="numeric"></div>' +
        '<div class="field-row"><div class="field"><label>유효기간</label><input id="cc-exp" value="12/29"></div>' +
        '<div class="field"><label>CVC</label><input id="cc-cvc" value="123"></div></div>' +
        '<div class="field"><label>카드 소유자</label><input id="cc-name" value="' + ui.escapeHtml(S.currentUser().name || '이용자') + '"></div>' +
        '<label class="checkline"><input type="checkbox" id="agree"> <span>정기결제(구독) 조건 및 환불 규정을 확인했으며 결제에 동의합니다. (데모)</span></label>' +
        '<button class="btn primary block" id="pay">' + ui.fmtWon(plan.price) + ' 결제하기</button>' +
        '<p class="tiny muted center" style="margin:10px 0 0">토스페이먼츠·포트원 연동 지점이 이 버튼입니다.</p>',
      onMount: function (w) {
        w.querySelector('#pay').addEventListener('click', function () {
          if (!w.querySelector('#agree').checked) { ui.toast('결제 동의에 체크해 주세요'); return; }
          var btn = this;
          btn.disabled = true;
          btn.textContent = '결제 승인 중…';
          setTimeout(function () {
            var receipt = S.addPayment({ plan: planId, amount: plan.price, idolId: requestedIdol || null, method: '데모 카드 **** 4242' });
            S.grant(planId, { idolId: requestedIdol || null });
            ui.closeModal();
            ui.toast('결제 완료 · ' + plan.name + ' 열람 가능');
            render();
            setTimeout(function () {
              ui.modal({
                title: '결제가 완료되었습니다',
                body: '<div class="card tight"><div class="kv"><span>상품</span><b>' + plan.name + '</b></div>' +
                  '<div class="kv"><span>금액</span><b>' + ui.fmtWon(plan.price) + '</b></div>' +
                  '<div class="kv"><span>영수증</span><b>' + receipt.id + '</b></div>' +
                  '<div class="kv"><span>결제수단</span><b>데모 카드</b></div></div>' +
                  '<p class="tiny muted" style="margin:10px 0 0">실제 서비스에서는 이 영수증이 서버에 저장되고 PG 대시보드에서 확인됩니다.</p>' +
                  '<a class="btn primary block" href="' + (requestedIdol ? 'match.html?id=' + requestedIdol : 'saju.html') + '">열람하러 가기</a>'
              });
            }, 260);
          }, 900);
        });
      }
    });
  }

  render();
})();
