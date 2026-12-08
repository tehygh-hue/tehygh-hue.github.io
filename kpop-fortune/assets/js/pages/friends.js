/* 친구 초대 3인 궁합 — 나 · 친구 · 최애 삼각 궁합 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user;
  ui.boot('my');

  var root = document.getElementById('friends-root');
  var params = new URLSearchParams(location.search);
  var state = { idolId: params.get('id') || '', friend: null };
  var today = SJ.todayParts();

  KPF.data.load().then(function (D) {
    if (!state.idolId) state.idolId = S.favorites()[0] || D.members[0].id;
    render();
  });

  function render() {
    var D = KPF.data.get();
    var me = U.saju();
    var m = KPF.data.member(state.idolId);

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">3인 궁합</h1>' +
      '<p class="small muted" style="margin:0 0 14px">나 · 친구 · 최애의 삼각 궁합을 봅니다. 친구 생년월일은 이 브라우저에만 저장됩니다.</p>' +

      '<div class="card">' +
      '<div class="tiny muted" style="margin-bottom:6px">최애 선택</div>' +
      '<div class="row" style="gap:10px">' +
      (m ? '<span style="width:48px;flex:none">' + ui.avatar({ name: m.name, groupId: (KPF.data.group(m.group) || {}).name || '', imageUrl: m.imageUrl }, 48) + '</span>' : '') +
      '<select id="idol-sel" class="input grow">' + D.members.filter(function (x) { return x.active !== false; }).slice(0, 300).map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === state.idolId ? ' selected' : '') + '>' + ui.escapeHtml(x.name) + ' · ' + ui.escapeHtml((KPF.data.group(x.group) || {}).name || '') + '</option>';
      }).join('') + '</select></div>' +
      '</div>' +

      '<div class="card mt12"><div class="tiny muted" style="margin-bottom:8px">친구 생년월일</div>' +
      (state.friend ? '<div class="row between"><div><b>' + ui.escapeHtml(state.friend.name || '친구') + '</b>' +
        '<div class="tiny muted">' + ui.escapeHtml(U.birthLabel(state.friend)) + '</div></div>' +
        '<button class="btn sm ghost" id="friend-edit">수정</button></div>'
        : '<div id="friend-form"></div>') +
      '</div>' +

      '<div id="result"></div>';

    document.getElementById('idol-sel').addEventListener('change', function () {
      state.idolId = this.value; render();
    });

    if (!state.friend) {
      var host = document.getElementById('friend-form');
      if (host) {
        U.birthForm(host, {
          blank: true,
          cta: '친구 사주로 3인 궁합 보기',
          note: '친구의 동의를 받은 생년월일만 입력하세요. 이 브라우저에만 저장됩니다.',
          onDone: function (b) {
            state.friend = Object.assign({ name: '친구' }, b);
            render();
          }
        });
      }
    } else {
      var fe = document.getElementById('friend-edit');
      if (fe) fe.addEventListener('click', function () {
        state.friend = null; render();
      });
    }

    if (!me) {
      document.getElementById('result').innerHTML =
        '<div class="card mt12"><h3 style="margin:0 0 6px;font-size:15px">내 생년월일 먼저</h3>' +
        '<p class="small muted" style="margin:0 0 10px">3인 궁합은 내 사주가 필요합니다.</p><div id="me-form"></div></div>';
      U.birthForm(document.getElementById('me-form'), { onDone: function () { render(); }, cta: '내 사주 입력' });
      return;
    }
    if (!state.friend) return;

    var friendSaju = SJ.analyze({
      year: state.friend.y, month: state.friend.m, day: state.friend.d,
      lunar: !!state.friend.lunar, leap: !!state.friend.leap,
      hour: state.friend.hour === '' ? null : state.friend.hour,
      minute: state.friend.minute || 0,
      trueSolar: !!state.friend.trueSolar, jasi: state.friend.jasi || 'ya'
    });
    var isj = U.idolSaju(m);
    if (!isj) { document.getElementById('result').innerHTML = '<p class="small muted mt16">아이돌 사주를 계산할 수 없습니다.</p>'; return; }

    var t = SJ.threeWay(me, friendSaju, isj, today, m);
    var trio = Math.round((t.ab.total + t.ac.total + t.bc.total) / 3);

    document.getElementById('result').innerHTML =
      '<div class="card mt12">' +
      '<div class="row between"><b style="font-size:15px">삼각 궁합</b><span class="score-pill">' + total3(me, friendSaju, isj, t) + '점</span></div>' +
      '<p class="small muted" style="margin:8px 0 0;line-height:1.75">' + ui.escapeHtml(summary(t, m)) + '</p>' +
      '</div>' +
      '<div class="list mt12">' +
      pairRow('나 ♥ ' + m.name, t.ac.total, t.ac.relation) +
      pairRow('나 ♥ 친구', t.ab.total, t.ab.relation) +
      pairRow('친구 ♥ ' + m.name, t.bc.total, t.bc.relation) +
      '</div>' +
      '<div class="card tight mt12"><div class="tiny muted">기운 궁합도</div>' +
      '<div class="gauge mt8"><span class="muted">세 사람 오행 조화</span><div class="bar"><i style="width:' + t.harmony + '%"></i></div><b>' + t.harmony + '</b></div>' +
      '</div>' +
      '<div class="card tight mt12"><div class="tiny muted">친구 초대</div>' +
      '<p class="small muted" style="margin:6px 0 10px">아래 문구를 복사해 친구에게 보내면, 친구도 자신의 생년월일로 같은 궁합을 볼 수 있습니다. 초대 1건당 양쪽에 <b>상세 궁합 무료 열람권 1장</b>이 지급됩니다(데모).</p>' +
      '<button class="btn block primary" id="invite">초대 문구 복사 + 무료 열람권 받기</button></div>';

    document.getElementById('invite').addEventListener('click', function () {
      var link = location.origin + location.pathname + '?id=' + encodeURIComponent(m.id);
      var text = '[' + m.name + ' 3인 궁합] 나·너·' + m.name + '의 삼각 궁합 같이 보자!\n' + link + '\n— K-STAR 사주';
      ui.copyText(text).then(function (ok) {
        S.useDetailCoupon ? null : null;
        grantInviteCoupons();
        ui.toast(ok ? '초대 문구를 복사했어요 · 무료 열람권 1장 지급' : '복사를 지원하지 않는 브라우저입니다');
      });
    });
  }

  function grantInviteCoupons() {
    var s = S.load();
    var k = s.session || '_guest';
    if (!s.coupons[k]) s.coupons[k] = {};
    s.coupons[k].detail = (s.coupons[k].detail || 0) + 1;
    s.coupons[k].invite = (s.coupons[k].invite || 0) + 1;
    S.save();
  }

  function total3(a, b, c, t) {
    var els = [a.dayMaster.element, b.dayMaster.element, c.dayMaster.element];
    var base = Math.round((t.ab.total + t.ac.total + t.bc.total) / 3);
    return Math.round(Math.min(98, base * 0.8 + t.harmony * 0.2));
  }

  function summary(t, m) {
    var parts = [];
    if (t.harmony >= 80) parts.push('세 사람의 오행이 서로를 살리는 조합입니다. 모이면 기운이 커집니다.');
    else if (t.harmony >= 60) parts.push('세 사람의 오행이 무난하게 섞입니다. 역할을 나누면 편합니다.');
    else parts.push('세 사람의 오행이 부딪히는 부분이 있습니다. 한 명이 중간에서 조율하면 좋습니다.');
    parts.push('나와 ' + m.name + '의 오늘 궁합은 ' + t.ac.total + '점, 친구와 ' + m.name + '은 ' + t.bc.total + '점입니다.');
    if (t.ac.special.is || t.bc.special.is) parts.push('오늘은 두 사람 중 한쪽에 특별한 날이 겹칩니다.');
    return parts.join(' ');
  }

  function pairRow(label, score, rel) {
    return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(label) + '</div>' +
      '<div class="d">' + rel + ' 관계</div></div>' +
      '<b style="color:var(--pink-2);font-size:16px">' + score + '</b></div>';
  }
})();
