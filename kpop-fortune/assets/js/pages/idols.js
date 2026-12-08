/* 아이돌 목록 — 검색·필터·정렬·즐겨찾기 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user;
  ui.boot('idols');

  var state = { q: '', gender: 'all', group: 'all', sort: 'popular' };
  var today = SJ.todayParts();

  KPF.data.load().then(function (D) {
    document.getElementById('idol-count').textContent = D.members.length;
    document.getElementById('group-count').textContent = D.groups.length;

    var gchips = document.getElementById('group-chips');
    gchips.innerHTML = '<button class="chip on" data-grp="all">모든 그룹</button>' +
      D.groups.map(function (g) {
        return '<button class="chip" data-grp="' + g.id + '">' + ui.escapeHtml(g.name) + '</button>';
      }).join('');

    gchips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-grp]');
      if (!b) return;
      state.group = b.getAttribute('data-grp');
      Array.prototype.forEach.call(gchips.children, function (c) { c.classList.toggle('on', c === b); });
      render();
    });

    document.getElementById('gender-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-g]');
      if (!b) return;
      state.gender = b.getAttribute('data-g');
      Array.prototype.forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); });
      render();
    });

    var qEl = document.getElementById('q');
    var t;
    qEl.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { state.q = qEl.value; render(); }, 140);
    });

    document.getElementById('sort').addEventListener('change', function () {
      state.sort = this.value;
      render();
    });

    render();
  });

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

    document.getElementById('result-count').textContent = list.length + '명';
    document.getElementById('empty').style.display = list.length ? 'none' : 'block';

    host.innerHTML = list.map(function (m) {
      var g = KPF.data.group(m.group) || {};
      var score = null;
      if (saju) {
        var isj = U.idolSaju(m);
        if (isj) score = SJ.compatibility(saju, isj, today).total;
      }
      var isFav = favs.indexOf(m.id) >= 0;
      return '<article class="idol-card" data-id="' + m.id + '">' +
        '<button class="fav-btn ' + (isFav ? 'on' : '') + '" data-fav="' + m.id + '" aria-label="즐겨찾기">♥</button>' +
        ui.avatar({ name: m.name, groupId: g.name || m.group }, 'full') +
        '<div class="idol-name">' + ui.escapeHtml(m.name) + '</div>' +
        '<div class="idol-sub">' + ui.escapeHtml(g.name || '') + ' · ' + ui.escapeHtml(m.nameKo || '') + '</div>' +
        '<div class="row between" style="margin-top:6px">' +
        '<span class="gtag">' + ui.escapeHtml(m.gender === 'F' ? '여성' : '남성') + '</span>' +
        (score !== null ? '<span class="tiny" style="color:var(--pink-2);font-weight:800">' + score + '점</span>' : '<span class="tiny muted">궁합 →</span>') +
        '</div>' +
        '</article>';
    }).join('');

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
        ui.toast(on ? '즐겨찾기 ♥' : '즐겨찾기 해제');
        if (state.gender === 'fav') render();
      });
    });
  }
})();
