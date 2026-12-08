/* MY — 즐겨찾기, 출석·별, 권한, 성장 기능 진입 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  ui.boot('my');

  var root = document.getElementById('fav-root');
  var today = SJ.todayParts();

  KPF.data.load().then(render);
  document.addEventListener('kpf:lang', function () { if (KPF.data.get()) render(); });
  document.addEventListener('kpf:rerender', function () { if (KPF.data.get()) render(); });

  function render() {
    var saju = U.saju();
    var favs = S.favorites();
    var u = S.currentUser();
    var alertOn = S.setting('alertDemo') !== false;
    var sub = S.subscription();
    var a = S.attendance();
    var q = S.tarotQuota();

    var rows = favs.map(function (id) { return KPF.data.member(id); }).filter(Boolean).map(function (m) {
      var isj = U.idolSaju(m);
      var c = saju && isj ? SJ.compatibility(saju, isj, today, m) : null;
      return { m: m, g: KPF.data.group(m.group) || {}, c: c };
    }).sort(function (x, y) { return (y.c ? y.c.total : 0) - (x.c ? x.c.total : 0); });

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">MY</h1>' +
      (u ? '<a class="tiny muted" href="auth.html">' + ui.escapeHtml(u.email) + ' →</a>' : '<a class="tiny muted" href="auth.html">' + ui.escapeHtml(T('favorites.login', null, '로그인 →')) + '</a>') +
      '</div>' +

      '<div class="card tight">' +
      '<div class="row between"><div><div class="tiny muted">' + ui.escapeHtml(T('favorites.myBirth', null, '내 생년월일')) + '</div>' +
      '<b style="font-size:13.5px">' + (U.birth() ? ui.escapeHtml(U.birthLabel(U.birth())) : ui.escapeHtml(T('favorites.noBirth', null, '아직 입력하지 않음'))) + '</b></div>' +
      '<button class="btn sm ghost" id="edit-birth">' + ui.escapeHtml(U.birth() ? T('common.edit', null, '수정') : T('favorites.enterBirth', null, '입력')) + '</button></div>' +
      '</div>' +

      '<div class="dash-grid mt12">' +
      '<a class="dash" href="#streak"><b>' + ui.escapeHtml(T('common.daysN', { n: a.streak }, a.streak + '일')) + '</b><span>' + ui.escapeHtml(T('home.streak.title', null, '연속 출석')) + '</span></a>' +
      '<a class="dash" href="premium.html#stars"><b>★ ' + S.stars() + '</b><span>' + ui.escapeHtml(T('nav.stars', null, '별 포인트')) + '</span></a>' +
      '<a class="dash" href="tarot.html"><b>' + ui.escapeHtml(T('favorites.tickets', { n: q.freeLeft }, q.freeLeft + '장')) + '</b><span>' + ui.escapeHtml(T('favorites.freeTarot', null, '오늘 무료 타로')) + '</span></a>' +
      '<a class="dash" href="premium.html"><b>' + ui.escapeHtml(sub && sub.status === 'active' ? T('favorites.subscribed', null, '구독') : (S.entitlements().length ? T('favorites.entCount', { n: S.entitlements().length }, S.entitlements().length + '건') : T('common.free', null, '무료'))) + '</b><span>' + ui.escapeHtml(T('favorites.access', null, '권한')) + '</span></a>' +
      '</div>' +

      '<section class="section" id="streak">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('home.streak.title', null, '연속 출석')) + '</h2><span class="tiny muted">' + ui.escapeHtml(T('favorites.streakNote', null, '7일마다 무료 열람권')) + '</span></div>' +
      '<div class="card tight">' +
      '<div class="row between"><b>' + ui.escapeHtml(T('favorites.streakN', { n: a.streak }, a.streak + '일 연속')) + '</b>' +
      '<button class="btn sm primary" id="checkin">' + ui.escapeHtml(T('home.streak.checkin', null, '출석 체크')) + '</button></div>' +
      '<div class="streak-dots mt8">' + Array.from({ length: 7 }).map(function (_, i) {
        return '<span class="' + (i < (a.streak % 7 || (a.last === SJ.isoDate(today) ? 7 : 0)) ? 'on' : '') + '"></span>';
      }).join('') + '</div>' +
      '<p class="tiny muted" style="margin:8px 0 0">' + ui.escapeHtml(T('favorites.coupons', { n: (S.coupons().detail || 0) }, '보유 무료 열람권 ' + (S.coupons().detail || 0) + '장')) + '</p>' +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('favorites.favIdols', null, '즐겨찾기 아이돌')) + '</h2><span class="tiny muted">' + ui.escapeHtml(T('common.peopleN', { n: rows.length }, rows.length + '명')) + '</span></div>' +
      (rows.length ? '<div class="list">' + rows.map(function (r) {
        return '<a class="list-row" href="match.html?id=' + r.m.id + '">' +
          ui.avatar({ name: r.m.name, groupId: r.g.name || r.m.group, imageUrl: r.m.imageUrl }, 44) +
          '<div class="grow"><div class="t">' + ui.escapeHtml(r.m.name) + '</div>' +
          '<div class="d">' + ui.escapeHtml(r.g.name || '') + (r.c ? ' · ' + r.c.relation : '') + '</div></div>' +
          (r.c ? '<div class="r"><b style="font-size:16px;color:var(--pink-2)">' + r.c.total + '</b><div class="tiny muted">' + ui.escapeHtml(T('common.today', null, '오늘')) + '</div></div>' : '<div class="r tiny muted">' + ui.escapeHtml(T('favorites.needBirth', null, '생년월일 필요')) + '</div>') +
          '</a>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0 0 10px">' + ui.escapeHtml(T('favorites.noFav', null, '아직 찜한 아이돌이 없습니다. 아이돌 카드의 ♥를 눌러 추가하세요.')) + '</p><a class="btn block" href="idols.html">' + ui.escapeHtml(T('favorites.goIdols', null, '아이돌 보러 가기')) + '</a></div>') +
      '</section>' +

      (rows.length && rows[0].c ? historySection(rows[0]) : '') +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('favorites.growth', null, '성장 기능')) + '</h2></div>' +
      '<div class="list">' +
      '<a class="list-row" href="friends.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('home.entry.friends', null, '3인 궁합')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.g1', null, '나 · 친구 · 최애 삼각 궁합')) + '</div></div><span>→</span></a>' +
      '<a class="list-row" href="ranking.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('ranking.title', null, '팬덤 랭킹')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.g2', null, '그룹별 오늘 평균 궁합 · 출석 팬 랭킹')) + '</div></div><span>→</span></a>' +
      '<a class="list-row" href="calendar.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('calendar.title', null, '최애 기념일')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.g3', null, '생일·데뷔일 D-Day')) + '</div></div><span>→</span></a>' +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('favorites.notiTitle', null, '알림 (미리보기)')) + '</h2><span class="tiny muted">' + ui.escapeHtml(sub && sub.status === 'active' ? T('favorites.notiMax', null, '최대 3명') : T('favorites.notiSub', null, '구독 시 3명')) + '</span></div>' +
      '<div class="card tight">' +
      '<div class="row between"><div><b style="font-size:13.5px">' + ui.escapeHtml(T('favorites.notiOn', null, '오늘의 궁합 알림')) + '</b>' +
      '<div class="tiny muted">' + ui.escapeHtml(T('favorites.notiDesc', null, '매일 아침 최애와의 점수를 알려드립니다 (데모)')) + '</div></div>' +
      '<button class="btn sm ' + (alertOn ? 'primary' : 'ghost') + '" id="alert-toggle">' + (alertOn ? 'ON' : 'OFF') + '</button></div>' +
      (alertOn && rows.length && rows[0].c ? '<div class="notice mt12"><span>🔔</span><div><b>' + ui.escapeHtml(T('home.notice.score', { name: rows[0].m.name.replace(/\s*\(.*?\)\s*/, ''), score: rows[0].c.total }, '오늘 ' + rows[0].m.name + '와의 궁합은 ' + rows[0].c.total + '점!')) + '</b> ' + ui.escapeHtml(T('favorites.notiCta', null, '지금 확인해 보세요.')) + '</div></div>' : '') +
      '<p class="tiny muted" style="margin:10px 0 0">' + ui.escapeHtml(T('favorites.notiNote', null, '실제 푸시 알림은 서비스워커·서버 푸시 연동이 필요합니다. 이 사이트는 앱 내 배너로만 동작합니다.')) + '</p>' +
      '</div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('favorites.quick', null, '빠른 메뉴')) + '</h2></div>' +
      '<div class="list">' +
      '<a class="list-row" href="fortune.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('fortune.title', null, '오늘의 운세')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.q1', null, '오늘 일진과 내 사주')) + '</div></div><span>→</span></a>' +
      '<a class="list-row" href="saju.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('premium.plan.saju', null, '정통 사주 리포트')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.q2', null, '사주팔자·용신·신살·대운')) + '</div></div><span>→</span></a>' +
      '<a class="list-row" href="premium.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('favorites.q3', null, '프리미엄 · 결제 내역')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.q4', null, '권한·영수증·해지/환불')) + '</div></div><span>→</span></a>' +
      '<a class="list-row" href="auth.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('favorites.q5', null, '계정 · 동의 이력')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.q6', null, '약관·개인정보 처리 동의 확인')) + '</div></div><span>→</span></a>' +
      '<a class="list-row" href="admin.html"><div class="grow"><div class="t">' + ui.escapeHtml(T('nav.admin', null, '관리자')) + '</div><div class="d">' + ui.escapeHtml(T('favorites.q7', null, '아이돌·타로·문구·결제 관리')) + '</div></div><span>→</span></a>' +
      '</div></section>';

    var eb = document.getElementById('edit-birth');
    if (eb) eb.addEventListener('click', function () {
      ui.modal({
        title: T('favorites.birthTitle', null, '생년월일'), body: '<div id="mb"></div>',
        onMount: function (w) { U.birthForm(w.querySelector('#mb'), { onDone: function () { ui.closeModal(); render(); } }); }
      });
    });

    var at = document.getElementById('alert-toggle');
    if (at) at.addEventListener('click', function () {
      var on = S.setting('alertDemo') !== false;
      S.setSetting('alertDemo', !on);
      render();
    });

    var ck = document.getElementById('checkin');
    if (ck) ck.addEventListener('click', function () {
      var r = S.checkIn();
      if (r.isNew) { S.addStars(1, T('store.attendance', null, '출석')); ui.toast(r.reward ? r.reward.text : T('favorites.checkinDone', { n: r.streak }, '출석 완료 · ' + r.streak + '일째 (별 +1)'), 4000); }
      else ui.toast(T('favorites.alreadyChecked', null, '오늘은 이미 출석했어요'));
      render();
      ui.refreshHeader('my');
    });
  }

  function historySection(r) {
    var series = S.historySeries(r.m.id, 14).filter(function (d) { return d.score !== null; });
    if (series.length < 2) {
      return '<section class="section"><div class="section-head"><h2>' + ui.escapeHtml(T('favorites.historyTitle', null, '점수 변화 기록')) + '</h2></div>' +
        '<div class="card tight"><p class="small muted" style="margin:0">' + ui.escapeHtml(T('favorites.historyDesc', { name: r.m.name }, '내일 다시 열면 ' + r.m.name + '와의 점수 변화가 여기에 쌓입니다.')) + '</p></div></section>';
    }
    var vals = series.map(function (d) { return d.score; });
    var min = Math.min.apply(null, vals) - 3, max = Math.max.apply(null, vals) + 3;
    var W = 320, H = 90;
    var pts = series.map(function (d, i) {
      var x = i / (series.length - 1) * W;
      var y = H - ((d.score - min) / (max - min)) * H;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<section class="section"><div class="section-head"><h2>' + ui.escapeHtml(T('favorites.historyTitle', null, '점수 변화 기록')) + '</h2>' +
      '<span class="tiny muted">' + ui.escapeHtml(r.m.name) + '</span></div>' +
      '<div class="card tight"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="90" preserveAspectRatio="none">' +
      '<polyline points="' + pts + '" fill="none" stroke="#EC4899" stroke-width="2.5" stroke-linejoin="round"/></svg>' +
      '<div class="row between tiny muted mt8"><span>' + series[0].date.slice(5) + ' · ' + ui.escapeHtml(T('common.score', { n: series[0].score }, series[0].score + '점')) + '</span>' +
      '<span>' + series[series.length - 1].date.slice(5) + ' · ' + ui.escapeHtml(T('common.score', { n: series[vals.length - 1] }, series[vals.length - 1] + '점')) + '</span></div>' +
      '</div></section>';
  }
})();
