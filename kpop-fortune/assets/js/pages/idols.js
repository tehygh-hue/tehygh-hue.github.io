/* 아이돌 목록 — 검색·필터·정렬·즐겨찾기 (v2: 25개 이상 그룹 대응)
 * - 그룹 칩은 가로 스크롤, 칩이 많으면 '그룹 찾기' 모달(검색 + 전체 목록)
 * - 한 번에 60명씩 더 보기 (대량 데이터 대응)
 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  ui.boot('idols');

  var state = { q: '', gender: 'all', group: 'all', sort: 'popular', page: 1, perPage: 60 };
  var today = SJ.todayParts();
  var D = null;

  Promise.all([KPF.data.load(), (I18N && I18N.ready ? I18N.ready() : Promise.resolve())]).then(function (res) {
    var data = res[0];
    D = data;
    var st = KPF.data.stats();
    setText('idol-count', st.active);
    setText('group-count', st.groups);
    refreshHeaderLine();
    renderGroupChips();
    render();
    bindSearch();
  });

  function setText(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
  function refreshHeaderLine() {
    var st = KPF.data.stats ? KPF.data.stats() : { active: 0, groups: 0 };
    var cnt = document.getElementById('idol-count-line');
    if (cnt) cnt.textContent = T('idols.count', { n: st.active, g: st.groups }, st.active + '명의 아이돌 · 그룹 ' + st.groups + '개');
  }
  document.addEventListener('kpf:lang', function () { if (!D) return; refreshHeaderLine(); renderGroupChips(); render(); });
  document.addEventListener('kpf:rerender', function () { if (!D) return; refreshHeaderLine(); renderGroupChips(); render(); });

  function groupsWithCount() {
    return KPF.data.groupsWithCounts();
  }

  /* ---------- 그룹 필터 ---------- */
  function renderGroupChips() {
    var host = document.getElementById('group-chips');
    if (!host) return;
    var list = groupsWithCount();
    var top = list.slice(0, 8);
    var activeInTop = top.some(function (g) { return g.id === state.group; });
    var active = state.group !== 'all' && !activeInTop ? list.filter(function (g) { return g.id === state.group; })[0] : null;
    host.innerHTML =
      '<button class="chip ' + (state.group === 'all' ? 'on' : '') + '" data-grp="all">' + ui.escapeHtml(T('idols.allGroups', null, '모든 그룹')) + ' <span class="chip-n">' + KPF.data.stats().active + '</span></button>' +
      top.map(function (g) {
        return '<button class="chip ' + (state.group === g.id ? 'on' : '') + '" data-grp="' + g.id + '">' + ui.escapeHtml(g.name) + ' <span class="chip-n">' + g.count + '</span></button>';
      }).join('') +
      (active ? '<button class="chip on" data-grp="' + active.id + '">' + ui.escapeHtml(active.name) + ' <span class="chip-n">' + active.count + '</span></button>' : '') +
      '<button class="chip chip-more" id="group-more">' + ui.escapeHtml(T('idols.groupFind', { n: list.length }, '🔍 그룹 찾기 (' + list.length + ')')) + '</button>';
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-grp]');
      if (!b) return;
      state.group = b.getAttribute('data-grp');
      state.page = 1;
      renderGroupChips();
      render();
    });
    var more = document.getElementById('group-more');
    if (more) more.addEventListener('click', openGroupPicker);
  }

  function openGroupPicker() {
    var list = groupsWithCount();
    var html = '<div class="search" style="margin-bottom:10px"><span>🔍</span><input id="gp-q" placeholder="' + ui.escapeHtml(T('idols.groupSearchPlaceholder', null, '그룹 이름 검색 (영문·한글)')) + '"></div>' +
      '<div class="group-picker" id="gp-list"></div>';
    ui.modal({
      title: T('idols.groupModalTitle', { n: list.length }, '그룹 찾기 · ' + list.length + '개'),
      body: html,
      wide: true,
      onMount: function (w) {
        function paint(q) {
          var filtered = list.filter(function (g) {
            if (!q) return true;
            return (g.name + ' ' + (g.nameKo || '') + ' ' + (g.fandom || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0;
          });
          w.querySelector('#gp-list').innerHTML =
            '<button class="gp-item ' + (state.group === 'all' ? 'on' : '') + '" data-g="all"><b>' + ui.escapeHtml(T('idols.allGroups', null, '모든 그룹')) + '</b><span>' + ui.escapeHtml(T('common.peopleN', { n: KPF.data.stats().active }, KPF.data.stats().active + '명')) + '</span></button>' +
            filtered.map(function (g) {
              return '<button class="gp-item ' + (state.group === g.id ? 'on' : '') + '" data-g="' + g.id + '">' +
                '<b>' + ui.escapeHtml(g.name) + '</b>' +
                '<span class="tiny muted">' + ui.escapeHtml(g.nameKo || '') + '</span>' +
                '<span class="gp-n">' + ui.escapeHtml(T('common.peopleN', { n: g.count }, g.count + '명')) + '</span></button>';
            }).join('') || '<p class="small muted">' + ui.escapeHtml(T('idols.noSearchResult', null, '검색 결과가 없습니다.')) + '</p>';
          w.querySelectorAll('[data-g]').forEach(function (b) {
            b.addEventListener('click', function () {
              state.group = b.getAttribute('data-g');
              state.page = 1;
              ui.closeModal();
              renderGroupChips();
              render();
            });
          });
        }
        paint('');
        var q = w.querySelector('#gp-q');
        q.addEventListener('input', function () { paint(this.value); });
      }
    });
  }

  /* ---------- 검색·정렬 ---------- */
  function bindSearch() {
    document.getElementById('gender-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-g]');
      if (!b) return;
      state.gender = b.getAttribute('data-g');
      state.page = 1;
      Array.prototype.forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); });
      render();
    });
    var qEl = document.getElementById('q');
    var timer;
    qEl.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = qEl.value; state.page = 1; render(); }, 160);
    });
    document.getElementById('sort').addEventListener('change', function () {
      state.sort = this.value;
      state.page = 1;
      render();
    });
  }

  /* ---------- 목록 ---------- */
  function render() {
    var host = document.getElementById('idol-grid');
    var saju = U.saju();
    var favs = S.favorites();

    var list = KPF.data.filterMembers({
      q: state.q,
      gender: state.gender === 'fav' ? 'all' : state.gender,
      group: state.group,
      sort: state.sort,
      favoritesOnly: state.gender === 'fav'
    });

    setText('result-count', T('common.peopleN', { n: list.length }, list.length + '명'));
    var empty = document.getElementById('empty');
    if (empty) empty.style.display = list.length ? 'none' : 'block';

    var shown = list.slice(0, state.page * state.perPage);
    host.innerHTML = shown.map(function (m) {
      var g = KPF.data.group(m.group) || {};
      var score = null;
      if (saju) {
        var isj = U.idolSaju(m);
        if (isj) score = SJ.compatibility(saju, isj, today, m).total;
      }
      var isFav = favs.indexOf(m.id) >= 0;
      return '<article class="idol-card" data-id="' + m.id + '">' +
        '<button class="fav-btn ' + (isFav ? 'on' : '') + '" data-fav="' + m.id + '" aria-label="' + ui.escapeHtml(T('home.fav.aria', null, '즐겨찾기')) + '">♥</button>' +
        ui.avatar({ name: m.name, groupId: g.name || m.group, imageUrl: m.imageUrl }, 'full') +
        '<div class="idol-name">' + ui.escapeHtml(m.name) + '</div>' +
        '<div class="idol-sub">' + ui.escapeHtml(g.name || '') + ' · ' + ui.escapeHtml(KPF.data.dispName(m)) + '</div>' +
        '<div class="row between" style="margin-top:6px">' +
        '<span class="gtag">' + ui.escapeHtml(m.gender === 'F' ? T('common.female', null, '여성') : T('common.male', null, '남성')) + '</span>' +
        (score !== null ? '<span class="tiny" style="color:var(--pink-2);font-weight:800">' + ui.escapeHtml(T('common.score', { n: score }, score + '점')) + '</span>' : '<span class="tiny muted">' + ui.escapeHtml(T('idols.matchArrow', null, '궁합 →')) + '</span>') +
        '</div>' +
        '</article>';
    }).join('');

    var moreBtn = document.getElementById('more-wrap');
    if (moreBtn) {
      moreBtn.innerHTML = shown.length < list.length
        ? '<button class="btn block ghost" id="load-more">' + ui.escapeHtml(T('idols.more', { n: shown.length, t: list.length }, '더 보기 (' + shown.length + ' / ' + list.length + ')')) + '</button>'
        : '';
      var lm = document.getElementById('load-more');
      if (lm) lm.addEventListener('click', function () { state.page += 1; render(); });
    }

    host.querySelectorAll('.idol-card').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-fav]')) return;
        location.href = 'match.html?id=' + card.getAttribute('data-id');
      });
    });
    host.querySelectorAll('[data-fav]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var on = S.toggleFavorite(b.getAttribute('data-fav'));
        b.classList.toggle('on', on);
        ui.toast(on ? T('idols.favOn', null, '즐겨찾기 ♥') : T('idols.favOff', null, '즐겨찾기 해제'));
        if (state.gender === 'fav') render();
      });
    });
  }
})();
