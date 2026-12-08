/* 즐겨찾기 & 내 기록 — 오늘 점수, 점수 변화, 알림 미리보기 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user;
  ui.boot('my');

  var root = document.getElementById('fav-root');
  var today = SJ.todayParts();

  KPF.data.load().then(render);

  function render() {
    var saju = U.saju();
    var favs = S.favorites();
    var u = S.currentUser();
    var alertOn = S.setting('alertDemo') !== false;

    var rows = favs.map(function (id) { return KPF.data.member(id); }).filter(Boolean).map(function (m) {
      var isj = U.idolSaju(m);
      var c = saju && isj ? SJ.compatibility(saju, isj, today) : null;
      return { m: m, g: KPF.data.group(m.group) || {}, c: c };
    }).sort(function (a, b) { return (b.c ? b.c.total : 0) - (a.c ? a.c.total : 0); });

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">MY</h1>' +
      (u ? '<a class="tiny muted" href="auth.html">' + ui.escapeHtml(u.email) + ' →</a>' : '<a class="tiny muted" href="auth.html">로그인 →</a>') +
      '</div>' +

      '<div class="card tight">' +
      '<div class="row between"><div><div class="tiny muted">내 생년월일</div>' +
      '<b style="font-size:13.5px">' + (U.birth() ? ui.escapeHtml(U.birthLabel(U.birth())) : '아직 입력하지 않음') + '</b></div>' +
      '<button class="btn sm ghost" id="edit-birth">' + (U.birth() ? '수정' : '입력') + '</button></div>' +
      '</div>' +

      '<section class="section">' +
      '<div class="section-head"><h2>즐겨찾기 아이돌</h2><span class="tiny muted">' + rows.length + '명</span></div>' +
      (rows.length ? '<div class="list">' + rows.map(function (r) {
        return '<a class="list-row" href="match.html?id=' + r.m.id + '">' +
          ui.avatar({ name: r.m.name, groupId: r.g.name || r.m.group }, 44) +
          '<div class="grow"><div class="t">' + ui.escapeHtml(r.m.name) + '</div>' +
          '<div class="d">' + ui.escapeHtml(r.g.name || '') + (r.c ? ' · ' + r.c.relation : '') + '</div></div>' +
          (r.c ? '<div class="r"><b style="font-size:16px;color:var(--pink-2)">' + r.c.total + '</b><div class="tiny muted">오늘</div></div>' : '<div class="r tiny muted">생년월일 필요</div>') +
          '</a>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0 0 10px">아직 찜한 아이돌이 없습니다. 아이돌 카드의 ♥를 눌러 추가하세요.</p><a class="btn block" href="idols.html">아이돌 보러 가기</a></div>') +
      '</section>' +

      (rows.length && rows[0].c ? historySection(rows[0]) : '') +

      '<section class="section">' +
      '<div class="section-head"><h2>알림 (미리보기)</h2></div>' +
      '<div class="card tight">' +
      '<div class="row between"><div><b style="font-size:13.5px">오늘의 궁합 알림</b>' +
      '<div class="tiny muted">매일 아침 최애와의 점수를 알려줍니다 (데모)</div></div>' +
      '<button class="btn sm ' + (alertOn ? 'primary' : 'ghost') + '" id="alert-toggle">' + (alertOn ? 'ON' : 'OFF') + '</button></div>' +
      (alertOn && rows.length && rows[0].c ? '<div class="notice mt12"><span>🔔</span><div><b>오늘 ' + ui.escapeHtml(rows[0].m.name.replace(/\s*\(.*?\)\s*/, '')) + '와의 궁합은 ' + rows[0].c.total + '점!</b> 지금 확인해 보세요.</div></div>' : '') +
      '<p class="tiny muted" style="margin:10px 0 0">실제 푸시 알림은 서비스워커·서버 푸시 연동이 필요합니다. 이 사이트는 앱 내 배너로만 동작합니다.</p>' +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>빠른 메뉴</h2></div>' +
      '<div class="list">' +
      '<a class="list-row" href="fortune.html"><div class="grow"><div class="t">오늘의 운세</div><div class="d">오늘 일진과 내 사주</div></div><span>→</span></a>' +
      '<a class="list-row" href="saju.html"><div class="grow"><div class="t">정통 사주 리포트</div><div class="d">사주팔자·십신·올해운세</div></div><span>→</span></a>' +
      '<a class="list-row" href="premium.html"><div class="grow"><div class="t">프리미엄 · 결제 내역</div><div class="d">열람 권한과 영수증</div></div><span>→</span></a>' +
      '<a class="list-row" href="admin.html"><div class="grow"><div class="t">관리자</div><div class="d">아이돌·타로·결제 관리</div></div><span>→</span></a>' +
      '</div></section>';

    var eb = document.getElementById('edit-birth');
    if (eb) eb.addEventListener('click', function () {
      ui.modal({
        title: '생년월일', body: '<div id="mb"></div>',
        onMount: function (w) { U.birthForm(w.querySelector('#mb'), { onDone: function () { ui.closeModal(); render(); } }); }
      });
    });

    var at = document.getElementById('alert-toggle');
    if (at) at.addEventListener('click', function () {
      var on = S.setting('alertDemo') !== false;
      S.setSetting('alertDemo', !on);
      render();
    });
  }

  function historySection(r) {
    var series = S.historySeries(r.m.id, 14).filter(function (d) { return d.score !== null; });
    if (series.length < 2) {
      return '<section class="section"><div class="section-head"><h2>점수 변화 기록</h2></div>' +
        '<div class="card tight"><p class="small muted" style="margin:0">내일 다시 열면 ' + ui.escapeHtml(r.m.name) + '와의 점수 변화가 여기에 쌓입니다.</p></div></section>';
    }
    var vals = series.map(function (d) { return d.score; });
    var min = Math.min.apply(null, vals) - 3, max = Math.max.apply(null, vals) + 3;
    var W = 320, H = 90;
    var pts = series.map(function (d, i) {
      var x = i / (series.length - 1) * W;
      var y = H - ((d.score - min) / (max - min)) * H;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<section class="section"><div class="section-head"><h2>점수 변화 기록</h2>' +
      '<span class="tiny muted">' + ui.escapeHtml(r.m.name) + '</span></div>' +
      '<div class="card tight"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="90" preserveAspectRatio="none">' +
      '<polyline points="' + pts + '" fill="none" stroke="#EC4899" stroke-width="2.5" stroke-linejoin="round"/></svg>' +
      '<div class="row between tiny muted mt8"><span>' + series[0].date.slice(5) + ' · ' + series[0].score + '점</span>' +
      '<span>' + series[series.length - 1].date.slice(5) + ' · ' + series[vals.length - 1] + '점</span></div>' +
      '</div></section>';
  }
})();
