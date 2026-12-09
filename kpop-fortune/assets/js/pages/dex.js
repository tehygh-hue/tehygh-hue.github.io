/* 타로 도감 · 오늘의 미션 · 출석 스트릭 보호권 (Phase 5-2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, I = KPF.i18n;
  ui.boot('dex');

  var root = document.getElementById('dex-root');
  var FILTER = 'all';
  var D = null;

  function t(k, v) { return I ? I.t(k, v) : k; }
  function esc(s) { return ui.escapeHtml(s); }

  Promise.all([KPF.data.load(), (I && I.ready ? I.ready() : Promise.resolve()),
    (KPF.messages && KPF.messages.ready ? KPF.messages.ready() : Promise.resolve())]).then(function (r) {
    D = r[0];
    render();
  });
  document.addEventListener('kpf:lang', function () { if (D) render(); });
  document.addEventListener('kpf:rerender', function () { if (D) render(); });

  function cardTitle(c) {
    try {
      var ct = KPF.messages.cardText(c, null, false);
      return ct.name || c.name;
    } catch (e) { return c.name; }
  }
  function imgOf(c) {
    return KPF.data.cardImagePath(c, 'neon-v1', true) || KPF.data.cardImagePath(c, 'neon-v1', false) || '';
  }

  function render() {
    /* 도감은 메이저 22장 기준을 유지합니다(마이너 56장은 조합 엔진이 해석). */
    var cards = D.tarot.cards.filter(function (c) { return c.arcana !== 'minor'; });
    var st = S.dexStats(cards.length);
    var badges = S.luckyBadges();
    var a = S.attendance();
    var shields = S.streakShields();
    var m = S.missions();
    var rules = S.missionRules();
    var shieldCost = Number(KPF.config.val('streak.shieldCost', 10));
    var today = SJ.isoDate(SJ.todayParts());
    var done = a.last === today;

    var list = cards.filter(function (c) {
      var rec = S.dexOf(c.id);
      if (FILTER === 'mine') return !!rec;
      if (FILTER === 'missing') return !rec;
      return true;
    });

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 8px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em" data-i18n="dex.title">' + t('dex.title') + '</h1>' +
      '<span class="tiny muted">★ ' + S.stars() + '</span></div>' +
      '<p class="small muted" style="margin:0 0 12px">' + t('dex.subtitle') + '</p>' +

      '<div class="card tight dex-head">' +
      '<div class="dex-ring" style="--p:' + st.full + '"><b>' + st.full + '%</b></div>' +
      '<div class="grow">' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + t('dex.completion', { p: st.full }) + '</div>' +
      '<div class="small">' + t('dex.collected', { n: st.cards, total: cards.length }) + '</div>' +
      '<div class="tiny muted">' + t('dex.upright') + ' ' + st.upright + ' · ' + t('dex.reversed') + ' ' + st.reversed + '</div>' +
      '</div></div>' +

      '<div class="chips chips-scroll mt12" id="dfilter">' +
      chip('all', t('dex.filter.all') + ' ' + cards.length) +
      chip('mine', t('dex.filter.mine') + ' ' + st.cards) +
      chip('missing', t('dex.filter.missing') + ' ' + (cards.length - st.cards)) +
      '</div>' +

      '<div class="dex-grid mt8">' + list.map(function (c) {
        var rec = S.dexOf(c.id);
        var url = imgOf(c);
        return '<div class="dex-card' + (rec ? '' : ' missing') + '">' +
          (url && rec ? '<img src="' + esc(url) + '" alt="' + esc(cardTitle(c)) + '" loading="lazy">' : '') +
          (rec && rec.up ? '<span class="badge-up">' + t('dex.upright').charAt(0) + '</span>' : '') +
          (rec && rec.rev ? '<span class="badge-rev" style="' + (rec.up ? 'top:18px;' : '') + '">' + t('dex.reversed').charAt(0) + '</span>' : '') +
          '<span class="dex-name"><span>' + (rec ? esc(cardTitle(c)) : '?') + '</span>' +
          (rec && rec.up && rec.rev ? '<span style="color:var(--gold)">★</span>' : '') + '</span></div>';
      }).join('') + '</div>' +
      (list.length ? '' : '<p class="small muted">' + t('dex.empty') + '</p>') +

      /* ---------- 오늘의 미션 ---------- */
      '<div class="card mt16"><div class="section-head" style="margin-bottom:6px"><h2 style="font-size:14.5px">' + t('home.mission.title') + '</h2>' +
      '<span class="tiny muted">' + t('home.mission.desc') + '</span></div>' +
      missionRow('fortune', '🔮', t('mission.fortune'), m.fortune, rules.fortune) +
      missionRow('tarot', '☾', t('mission.tarot'), m.tarot, rules.tarot) +
      missionRow('share', '📤', t('mission.share'), m.share, rules.share) +
      '<button class="btn primary block mt8" id="claim">' +
      (m.claimed && m.claimed.all ? t('mission.allDone') : t('mission.reward', { n: rules.fortune + rules.tarot + rules.share + rules.all })) +
      '</button></div>' +

      /* ---------- 출석 스트릭 · 보호권 ---------- */
      '<div class="card mt12 shield-card">' +
      '<div style="font-size:22px">🛡️</div>' +
      '<div class="grow"><div class="tiny muted">' + (I ? I.josa(String(a.streak), '은/는') : '') + '</div>' +
      '<b style="font-size:16px">' + a.streak + ' ' + t('common.days') + '</b> <span class="tiny muted">· ' + t('streak.shieldOwned', { n: shields }) + '</span>' +
      '<div class="tiny muted" style="margin-top:2px">' + t('streak.reward30') + ' · ' + t('streak.reward100') + '</div></div>' +
      '<button class="btn sm" id="shield">' + t('streak.shieldBuy', { n: shieldCost }) + '</button></div>' +
      (done ? '' : '<p class="tiny muted center mt8">' + t('home.streak.checkin') + ' →</p>') +

      /* ---------- 럭키 배지 ---------- */
      (badges.length ? '<div class="card mt12"><div class="tiny muted" style="margin-bottom:6px">' + t('dex.lucky') + ' (' + badges.length + ')</div>' +
        '<div class="row wrap" style="gap:6px">' + badges.slice(0, 12).map(function (b) {
          return '<span class="tag">✨ ' + esc(b.date || '') + ' · ' + esc(b.spread || '') + '</span>';
        }).join('') + '</div></div>' : '') +

      '<div class="card mt12"><div class="tiny muted">' + t('home.tomorrow.title') + '</div>' +
      '<p class="small muted mt8" style="margin:8px 0 0">' + t('home.tomorrow.hint') + '</p>' +
      '<a class="btn block mt8" href="fortune.html">' + t('fortune.title') + ' →</a></div>';

    document.getElementById('dfilter').addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]');
      if (!b) return;
      FILTER = b.getAttribute('data-f');
      render();
    });
    var claim = document.getElementById('claim');
    if (claim) claim.addEventListener('click', function () {
      var r = S.claimMissions();
      if (r.ok) { ui.toast(t('mission.reward', { n: r.gained }), 3000); ui.refreshHeader('dex'); }
      else ui.toast(r.allDone ? t('mission.allDone') : t('mission.done'));
      render();
    });
    var shieldBtn = document.getElementById('shield');
    if (shieldBtn) shieldBtn.addEventListener('click', function () {
      var r = S.buyStreakShield(shieldCost);
      ui.toast(r.ok ? '🛡️ ' + t('streak.shieldOwned', { n: r.shields }) : r.message);
      ui.refreshHeader('dex');
      render();
    });

    if (!a.last) return;
  }

  function chip(k, label) {
    return '<button class="chip ' + (FILTER === k ? 'on' : '') + '" data-f="' + k + '">' + label + '</button>';
  }

  function missionRow(key, icon, label, done, reward) {
    return '<div class="mission-row' + (done ? ' done' : '') + '">' +
      '<span class="mission-ico">' + icon + '</span>' +
      '<div class="grow"><div class="small">' + esc(label) + '</div>' +
      '<div class="mission-reward">' + t('mission.reward', { n: reward }) + '</div></div>' +
      '<span class="tiny ' + (done ? '' : 'muted') + '">' + (done ? '✓ ' + t('mission.done') : '') + '</span></div>';
  }
})();
