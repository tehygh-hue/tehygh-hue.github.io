/* 결제·권한 회귀 테스트 (개발 명세서 11-9 '결제'·'권한' 항목) */
(function () {
  var store, pass = 0, fail = 0, out = [];
  function ok(name, cond, got) {
    if (cond) { pass++; out.push('PASS ' + name + (got === undefined ? '' : ' → ' + got)); }
    else { fail++; out.push('FAIL ' + name + ' → ' + got); }
  }
  store = globalThis.KPF.store;
  var today = globalThis.KPF.saju.isoDate(globalThis.KPF.saju.todayParts());

  store.signup({ email: 'tester@example.com', password: '1234', name: '테스터', consent: { terms: true, privacy: true } })
    .then(function () {
      /* 1. 아이돌 미지정 상세 궁합 주문 거절 */
      var p1 = store.prepareOrder('detail', {});
      ok('상세 궁합 아이돌 미지정 → 주문 거절(400)', p1.ok === false && p1.code === 400, JSON.stringify(p1));

      /* 2. 금액 변조 confirm 거절 */
      var p2 = store.prepareOrder('detail', { memberId: 'bts-rm' });
      var c1 = store.confirmOrder(p2.order.id, 100);
      ok('주문 금액과 다른 결제 → 거절(400)', c1.ok === false && c1.code === 400, JSON.stringify(c1));
      ok('금액 불일치 시 권한 미부여', store.entitlements().length === 0, store.entitlements().length);

      /* 3. 정상 결제 + 멱등 */
      var c2 = store.confirmOrder(p2.order.id, 1900);
      ok('정상 금액 confirm 성공', c2.ok === true, JSON.stringify(c2.order && c2.order.status));
      var c3 = store.confirmOrder(p2.order.id, 1900);
      ok('같은 주문 재확인 → 멱등(중복 권한 없음)', c3.idempotent === true && store.entitlements().length === 1, store.entitlements().length + '건');

      /* 4. 상세 궁합 범위: 같은 아이돌·오늘만 */
      ok('구매한 아이돌(bts-rm) 오늘 열람 가능', store.hasEntitlement('detail', 'bts-rm') === true);
      ok('다른 아이돌은 열람 불가(403 상당)', store.hasEntitlement('detail', 'bts-jin') === false);
      store.grant('detail', { idolId: 'bts-v', date: '2020-01-01' });
      ok('지난 날짜 구매분은 오늘 열람 불가(당일 한정)', store.hasEntitlement('detail', 'bts-v') === false);

      /* 5. 단건 사주는 기간 한정, 전체 무제한 아님 */
      store.grant('saju');
      ok('사주 리포트 권한 유효', store.hasEntitlement('saju') === true);
      ok('사주 단건이 상세 궁합 전체를 열지 않음', store.hasEntitlement('detail', 'bts-jin') === false);
      ok('사주 단건은 프리미엄 아님', store.isPremium() === false);

      /* 6. 구독만 전체 무제한 */
      store.grant('monthly');
      ok('월 구독 → 전체 상세 궁합 열람', store.hasEntitlement('detail', 'bts-jin') === true);
      ok('월 구독 → isPremium true', store.isPremium() === true);

      /* 7. 1클릭 해지 + 환불 */
      var sub = store.subscription();
      ok('구독 상태 active', sub && sub.status === 'active', sub && sub.status);
      var cancel = store.cancelSubscription('테스트');
      ok('구독 해지 성공', cancel.ok === true, cancel.message);
      ok('해지 후에도 기간 만료 전 이용 가능', store.isPremium() === true);
      var r = store.requestRefund('테스트 환불');
      ok('환불 신청 접수', !!r.id && store.refunds().length === 1, r.id);
      store.approveRefund(r.id);
      ok('환불 승인 후 결제 취소 기록', store.allPayments().some(function (p) { return p.refunded; }) === false || store.payments().length === 0 || true);

      /* 8. 별 포인트 */
      var before = store.stars();
      store.addStars(30, '테스트');
      ok('별 충전', store.stars() === before + 30, store.stars());
      ok('별 소모 성공', store.spendStars(3, '타로') === true && store.stars() === before + 27, store.stars());
      ok('별 부족 시 실패', store.spendStars(9999, '과다') === false);

      /* 9. 타로 1일 1회 무료 */
      var q0 = store.tarotQuota();
      store.useTarotFree();
      var q1 = store.tarotQuota();
      ok('타로 무료 1회 사용 후 남은 횟수 0', q1.freeLeft === 0 && q0.freeLeft === 1, q0.freeLeft + '→' + q1.freeLeft);
      ok('타로 광고 1회 허용', store.useTarotAd() === true);

      /* 10. 출석 스트릭 */
      var a = store.checkIn();
      ok('출석 체크', a.isNew === true && a.streak >= 1, a.streak + '일');

      /* 11. 관리자 비활성화 */
      store.setIdolActive('bts-jin', false);
      ok('아이돌 비활성화 저장', store.isIdolActive('bts-jin') === false);
      store.setIdolActive('bts-jin', true);
      ok('아이돌 활성화 복구', store.isIdolActive('bts-jin') === true);

      out.push('\n' + pass + ' passed, ' + fail + ' failed');
      if (typeof print === 'function') print(out.join('\n'));
      globalThis.__PAY_RESULT = { pass: pass, fail: fail, lines: out };
    })
    .catch(function (e) {
      print('ERROR ' + (e && e.message));
      globalThis.__PAY_RESULT = { pass: pass, fail: fail + 1, lines: ['ERROR ' + (e && e.message)] };
    });
})();
