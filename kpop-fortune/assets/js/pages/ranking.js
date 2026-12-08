/* 팬덤 랭킹 대항전 — 그룹별 오늘 평균 궁합 · 출석 팬 랭킹 (v2, 데모 집계) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  var H = function (k, v, ko) { return I18N.html(k, v, ko); };
  ui.boot('my');

  var root = document.getElementById('ranking-root');
  var today = SJ.todayParts();

  KPF.data.load().then(render);
  document.addEventListener('kpf:lang', function () { if (KPF.data.get()) render(); });
  document.addEventListener('kpf:rerender', function () { if (KPF.data.get()) render(); });

  function render() {
    var saju = U.saju();
    var groups = KPF.data.groupsWithCounts().slice(0, 14);

    var rows = groups.map(function (g) {
      var list = KPF.data.filterMembers({ group: g.id });
      var vals = [];
      if (saju) {
        list.forEach(function (m) {
          var isj = U.idolSaju(m);
          if (isj) vals.push(SJ.compatibility(saju, isj, today, m).total);
        });
      }
      var avg = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : 0;
      var fans = fanCount(g.id);
      return { g: g, avg: avg, fans: fans };
    }).sort(function (a, b) { return b.avg - a.avg; });

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + ui.escapeHtml(T('ranking.title', null, '팬덤 랭킹')) + '</h1>' +
      '<p class="small muted" style="margin:0 0 4px">' + H('ranking.desc', null, '그룹별 <b>오늘 평균 궁합</b>과 출석 팬 수로 겨루는 대항전입니다.') + '</p>' +
      '<p class="tiny muted" style="margin:0 0 14px">' + ui.escapeHtml(T('ranking.note', null, '팬 수·출석은 데모 집계(그룹·날짜 시드)이며, 내 점수는 실제 사주 계산값입니다.')) + '</p>' +

      (saju ? '' : '<div class="notice warn"><span>⚠️</span><div>' + H('ranking.needBirth', null, '생년월일을 입력하면 그룹별 <b>내 궁합 평균</b>이 계산됩니다. ') + '<a href="favorites.html">' + ui.escapeHtml(T('ranking.enter', null, '입력하기')) + '</a></div></div>') +

      '<div class="card tight">' +
      '<div class="row between tiny muted" style="margin-bottom:8px"><span>' + ui.escapeHtml(T('ranking.col.rank', null, '순위 · 그룹')) + '</span><span>' + ui.escapeHtml(T('ranking.col.score', null, '오늘 평균 / 출석 팬')) + '</span></div>' +
      rows.map(function (r, i) {
        return '<div class="rank-row ' + (i < 3 ? 'top' : '') + '">' +
          '<div class="rank-no">' + (i + 1) + '</div>' +
          '<div class="grow"><div class="row between"><b style="font-size:13.5px">' + ui.escapeHtml(r.g.name) + '</b>' +
          '<span class="tiny muted">' + ui.escapeHtml(r.g.fandom || '') + '</span></div>' +
          '<div class="rank-bar mt8"><i style="width:' + (r.avg || 0) + '%;background:linear-gradient(90deg,' + (r.g.color || '#7C3AED') + ', #EC4899)"></i></div></div>' +
          '<div class="rank-score"><b>' + (r.avg || '-') + '</b><span class="tiny muted">' + ui.escapeHtml(T('common.peopleN', { n: r.fans }, r.fans + '명')) + '</span></div>' +
          '</div>';
      }).join('') +
      '</div>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('ranking.sameTitle', null, '같은 최애 팬 궁합')) + '</h2><span class="tiny muted">' + ui.escapeHtml(T('ranking.demo', null, '데모')) + '</span></div>' +
      '<div class="card tight"><p class="small muted" style="margin:0;line-height:1.75">' +
      ui.escapeHtml(T('ranking.sameBody', { n: sameBias() }, '같은 아이돌을 좋아하는 팬들끼리의 궁합 평균은 ' + sameBias() + '점입니다. 팬덤 안에서도 사주가 잘 맞는 사람을 찾아보세요. (팬 데이터는 데모 시뮬레이션)')) +
      '</p></div></section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('ranking.mineTitle', null, '내 출석 기여')) + '</h2></div>' +
      '<div class="card tight"><div class="row between"><b>' + ui.escapeHtml(T('ranking.streak', { n: S.attendance().streak }, S.attendance().streak + '일 연속')) + '</b>' +
      '<span class="tiny muted">' + ui.escapeHtml(T('home.streak.total', { n: (S.attendance().total || 0) }, '누적 ' + (S.attendance().total || 0) + '일')) + '</span></div>' +
      '<p class="tiny muted" style="margin:8px 0 0">' + ui.escapeHtml(T('ranking.mineNote', null, '출석할수록 내 그룹의 팬 랭킹이 올라갑니다(데모).')) + '</p></div>' +
      '</section>' +

      '<a class="btn primary block mt16" href="favorites.html">' + ui.escapeHtml(T('ranking.goMine', null, '내 즐겨찾기 · 출석하기 →')) + '</a>';
  }

  function fanCount(groupId) {
    var seed = SJ.hash(SJ.isoDate(today) + '|fan|' + groupId);
    var rnd = SJ.seeded(seed);
    var base = 300 + Math.floor(rnd() * 4200);
    return base;
  }

  function sameBias() {
    return 62 + (SJ.hash(SJ.isoDate(today) + 'bias') % 30);
  }
})();
