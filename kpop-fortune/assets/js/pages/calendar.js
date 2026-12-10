/* 최애 기념일 캘린더 — 생일·데뷔일 D-Day (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  ui.boot('my');

  var root = document.getElementById('calendar-root');
  var today = SJ.todayParts();
  var state = { group: 'all', favOnly: true, days: 60 };

  Promise.all([KPF.data.load(), (I18N && I18N.ready ? I18N.ready() : Promise.resolve())]).then(render);
  /* 언어 전환 이벤트는 데이터 로드보다 먼저 올 수 있어, 데이터가 없으면 건너뜁니다. */
  document.addEventListener('kpf:lang', function () { if (KPF.data.get()) render(); });
  document.addEventListener('kpf:rerender', function () { if (KPF.data.get()) render(); });

  function events() {
    var list = [];
    var members = state.favOnly && S.favorites().length
      ? KPF.data.filterMembers({}).filter(function (m) { return S.favorites().indexOf(m.id) >= 0; })
      : KPF.data.filterMembers({ group: state.group });
    if (state.favOnly && !S.favorites().length) members = KPF.data.filterMembers({ group: state.group });

    members.forEach(function (m) {
      var p = SJ.parseDate(m.birth);
      var d = nextOccurrence(p.m, p.d);
      if (d.days <= state.days) list.push({ type: 'birth', m: m, label: '생일', month: p.m, day: p.d, d: d });
    });
    var groups = (KPF.data.get() || {}).groups || [];
    groups.forEach(function (g) {
      if (state.group !== 'all' && g.id !== state.group) return;
      if (state.favOnly && !S.favorites().some(function (id) { var m = KPF.data.member(id); return m && m.group === g.id; })) return;
      if (!g.debut) return;
      var p = SJ.parseDate(g.debut);
      var d = nextOccurrence(p.m, p.d);
      if (d.days <= state.days) list.push({ type: 'debut', g: g, label: '데뷔 기념일', month: p.m, day: p.d, d: d, years: today.y - p.y });
    });
    list.sort(function (a, b) { return a.d.days - b.d.days; });
    return list;
  }

  function nextOccurrence(m, d) {
    var y = today.y;
    var target = { y: y, m: m, d: d };
    var diff = dayDiff(today, target);
    if (diff < 0) { target = { y: y + 1, m: m, d: d }; diff = dayDiff(today, target); }
    return { days: diff, date: target };
  }

  function dayDiff(a, b) {
    var A = KPF.astro;
    return A.jdFromYMD(b.y, b.m, b.d) - A.jdFromYMD(a.y, a.m, a.d);
  }

  function render() {
    if (!KPF.data.get()) return;
    var list = events();
    var groups = KPF.data.groupsWithCounts();
    var favs = S.favorites();

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + ui.escapeHtml(T('calendar.title', null, '최애 기념일')) + '</h1>' +
      '<p class="small muted" style="margin:0 0 12px">' + ui.escapeHtml(T('calendar.desc', null, '생일과 데뷔 기념일 D-Day를 모았습니다. 디데이에 맞춰 기념일 리포트를 열 수 있어요.')) + '</p>' +

      '<div class="row" style="gap:8px;margin-bottom:10px">' +
      '<button class="chip ' + (state.favOnly ? 'on' : '') + '" data-fav="1">' + ui.escapeHtml(T('calendar.favOnly', null, '즐겨찾기만')) + '</button>' +
      '<button class="chip ' + (!state.favOnly ? 'on' : '') + '" data-fav="0">' + ui.escapeHtml(T('common.all', null, '전체')) + '</button>' +
      '<select id="cal-group" class="input" style="max-width:160px">' +
      '<option value="all">' + ui.escapeHtml(T('idols.allGroups', null, '모든 그룹')) + '</option>' + groups.map(function (g) {
        return '<option value="' + g.id + '"' + (state.group === g.id ? ' selected' : '') + '>' + ui.escapeHtml(g.name) + '</option>';
      }).join('') + '</select>' +
      '<select id="cal-days" class="input" style="max-width:120px">' +
      [30, 60, 120].map(function (n) { return '<option value="' + n + '"' + (state.days === n ? ' selected' : '') + '>' + ui.escapeHtml(T('common.daysN', { n: n }, n + '일')) + '</option>'; }).join('') +
      '</select></div>' +

      (list.length ? '<div class="list">' + list.map(function (e) {
        if (e.type === 'birth') {
          var m = e.m, g = KPF.data.group(m.group) || {};
          return '<a class="list-row" href="match.html?id=' + m.id + '">' +
            '<span style="width:44px;flex:none">' + ui.avatar({ name: m.name, groupId: g.name || '', imageUrl: m.imageUrl }, 44) + '</span>' +
            '<div class="grow"><div class="t">' + ui.escapeHtml(m.name) + ' <span class="tiny muted">' + ui.escapeHtml(g.name || '') + '</span></div>' +
            '<div class="d">' + ui.escapeHtml(T('calendar.birthLine', { m: e.month, d: e.day, age: (m.age !== null ? m.age : '') }, e.month + '월 ' + e.day + '일 생일 · ' + (m.age !== null ? '만 ' + m.age + '세' : ''))) + '</div></div>' +
            '<div class="dday ' + (e.d.days === 0 ? 'today' : '') + '">' + (e.d.days === 0 ? 'D-DAY' : 'D-' + e.d.days) + '</div></a>';
        }
        return '<div class="list-row"><div class="grow" style="margin-left:0">' +
          '<div class="t">' + ui.escapeHtml(e.g.name) + ' <span class="tiny muted">' + ui.escapeHtml(T('calendar.years', { n: e.years }, '데뷔 ' + e.years + '주년')) + '</span></div>' +
          '<div class="d">' + ui.escapeHtml(T('calendar.debutLine', { m: e.month, d: e.day }, e.month + '월 ' + e.day + '일 데뷔 기념일')) + '</div></div>' +
          '<div class="dday ' + (e.d.days === 0 ? 'today' : '') + '">' + (e.d.days === 0 ? 'D-DAY' : 'D-' + e.d.days) + '</div></div>';
      }).join('') + '</div>'
        : '<div class="card tight"><p class="small muted" style="margin:0">' + ui.escapeHtml(T('calendar.empty', null, '해당 기간에 기념일이 없습니다. 즐겨찾기를 추가하거나 기간을 늘려 보세요.')) + '</p></div>') +

      '<div class="card mt16" style="border-color:rgba(251,191,36,.35)">' +
      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">' + ui.escapeHtml(T('calendar.reportKicker', null, '기념일 리포트')) + '</div>' +
      '<p class="small muted" style="margin:6px 0 10px">' + ui.escapeHtml(T('calendar.reportDesc', null, '생일·데뷔일 기준으로 궁합을 다시 계산하고, 다음 기념일까지의 흐름을 정리합니다.')) + '</p>' +
      '<a class="btn primary block" href="premium.html?plan=anniv">' + ui.escapeHtml(T('calendar.reportCta', null, '3,900원 기념일 리포트 열기')) + '</a>' +
      '</div>';

    root.querySelectorAll('[data-fav]').forEach(function (b) {
      b.addEventListener('click', function () { state.favOnly = b.getAttribute('data-fav') === '1'; render(); });
    });
    var gs = document.getElementById('cal-group');
    if (gs) gs.addEventListener('change', function () { state.group = this.value; render(); });
    var ds = document.getElementById('cal-days');
    if (ds) ds.addEventListener('change', function () { state.days = +this.value; render(); });
  }
})();
