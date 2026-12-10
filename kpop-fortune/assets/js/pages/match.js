/* 오늘의 궁합 — 아이돌 선택 → 사주 계산 → 점수/상세/공유 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  var H = function (k, v, ko) { return I18N.html(k, v, ko); };
  ui.boot('match');

  var params = new URLSearchParams(location.search);
  var idolId = params.get('id');
  var today = SJ.todayParts();
  var root = document.getElementById('match-root');
  var current = { member: null, group: null, compat: null, saju: null };

  KPF.data.load().then(function (D) {
    if (!idolId || !D.memberMap[idolId]) return renderPicker(D);
    var m = D.memberMap[idolId];
    current.member = m;
    current.group = D.groupMap[m.group] || {};
    m.groupName = current.group.name || '';
    render();
  });

  function renderPicker(D) {
    var list = D.members.filter(function (m) { return m.active !== false; })
      .slice().sort(function (a, b) { return b.popularity - a.popularity; }).slice(0, 12);
    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + ui.escapeHtml(T('match.title', null, '오늘의 궁합')) + '</h1>' +
      '<p class="small muted" style="margin:0 0 16px">' + ui.escapeHtml(T('match.pickDesc', null, '궁합을 볼 아이돌을 선택하세요.')) + '</p>' +
      '<div class="idol-grid" id="pick-grid">' + list.map(function (m) {
        var g = D.groupMap[m.group] || {};
        return '<article class="idol-card" data-id="' + m.id + '">' +
          ui.avatar({ name: m.name, groupId: g.name || m.group, imageUrl: m.imageUrl }, 'full') +
          '<div class="idol-name">' + ui.escapeHtml(m.name) + '</div>' +
          '<div class="idol-sub">' + ui.escapeHtml(g.name || '') + '</div></article>';
      }).join('') + '</div>' +
      '<a class="btn block mt16" href="idols.html">' + ui.escapeHtml(T('match.allIdols', null, '전체 아이돌 검색 →')) + '</a>';
    root.querySelectorAll('.idol-card').forEach(function (c) {
      c.addEventListener('click', function () { location.href = 'match.html?id=' + c.getAttribute('data-id'); });
    });
  }

  document.addEventListener('kpf:lang', function () { if (current.member) render(); });
  document.addEventListener('kpf:rerender', function () { if (current.member) render(); });

  /* ---------- 메인 결과 ---------- */
  function render() {
    var m = current.member, g = current.group;
    var saju = U.saju();
    var header =
      '<div class="card tight row" style="gap:12px">' +
      ui.avatar({ name: m.name, groupId: g.name || m.group, imageUrl: m.imageUrl }, 62) +
      '<div class="grow">' +
      '<div style="font-size:16px;font-weight:800;letter-spacing:-.02em">' + ui.escapeHtml(m.name) + '</div>' +
      '<div class="tiny muted">' + ui.escapeHtml(g.name || '') + ' · ' + ui.escapeHtml(KPF.data.dispName(m)) + (m.position ? ' · ' + ui.escapeHtml(m.position) : '') + '</div>' +
      '<div class="tiny muted">' + m.birth + (m.mbti ? ' · ' + ui.escapeHtml(m.mbti) + (m.mbtiEstimated ? T('match.estimated', null, '(추정)') : '') : '') + '</div>' +
      '</div>' +
      '<button class="fav-btn ' + (S.isFavorite(m.id) ? 'on' : '') + '" data-fav style="position:static" aria-label="' + ui.escapeHtml(T('home.fav.aria', null, '즐겨찾기')) + '">♥</button>' +
      '</div>';

    if (!saju) {
      root.innerHTML = header +
        '<div class="card mt12">' +
        '<h3 style="margin:0 0 4px;font-size:15.5px">' + ui.escapeHtml(T('match.needBirthTitle', null, '내 생년월일을 알려주세요')) + '</h3>' +
        '<p class="small muted" style="margin:0 0 12px">' + ui.escapeHtml(T('match.needBirthDesc', null, '생년월일로 읽은 기운으로 궁합을 계산해요. 가입 없이도 볼 수 있습니다.')) + '</p>' +
        '<div id="birth-host"></div>' +
        '</div>';
      bindFav();
      U.birthForm(document.getElementById('birth-host'), {
        onDone: function () { render(); },
        cta: T('match.cta', null, '궁합 보기')
      });
      return;
    }

    var isj = U.idolSaju(m);
    var c = SJ.compatibility(saju, isj, today, m);
    current.compat = c;
    current.saju = saju;
    S.recordScore(m.id, c.date, c.total);

    var unlocked = S.hasEntitlement('detail', m.id);
    var coupons = S.coupons();
    var subs = [
      { label: T('match.sub.fate', null, '인연'), value: c.fate },
      { label: T('match.sub.love', null, '연애'), value: c.love },
      { label: T('match.sub.personality', null, '성격'), value: c.personality }
    ];
    var best = SJ.weekBest(saju, isj, today, m);
    var isWeekBest = best && best.offset === 0;

    root.innerHTML = header +
      (saju.warnings && saju.warnings.length ? '<div class="notice warn mt12"><span>⚠️</span><div>' + ui.escapeHtml(saju.warnings[0]) + '</div></div>' : '') +
      '<div class="card mt12">' +
      (c.special.is ? '<div class="badge-special">⚡ ' + ui.escapeHtml(T('match.badgeDestiny', null, '운명의 날!')) + '</div>' : isWeekBest ? '<div class="badge-week">🔥 ' + ui.escapeHtml(T('match.badgeWeek', null, '이번 주 최고의 날!')) + '</div>' : '') +
      scoreRing(c.total) +
      '<p class="center small" style="margin:12px 0 0;color:var(--ink-2)">' + ui.escapeHtml(c.message) + '</p>' +
      (c.special.is && c.special.reasons.length ? '<p class="tiny center muted" style="margin:6px 0 0">' + ui.escapeHtml(c.special.reasons.join(' · ')) + '</p>' : '') +
      '<div class="subs">' + subs.map(function (s) {
        return '<div class="sub-item"><span>' + s.label + '</span><b>' + s.value + '</b></div>';
      }).join('') + '</div>' +
      '<div class="row between mt12 tiny muted"><span>' + ui.escapeHtml(T('match.todayGanji', { date: c.date, ganji: I18N.current() === 'ko' ? SJ.dayGanji(today).name : (SJ.dayGanji(today).hanja || SJ.dayGanji(today).name) }, c.date + ' 기준 · 오늘의 기운 ' + SJ.dayGanji(today).name + '일')) + '</span><span>' + ui.escapeHtml(c.branchLabel) + '</span></div>' +
      (best ? '<div class="divider"></div><div class="row between tiny"><span class="muted">' + ui.escapeHtml(T('match.weekBest', null, '이번 주 최고의 날')) + '</span><b>' +
        (best.offset === 0 ? ui.escapeHtml(T('match.todayBang', null, '오늘!')) : ui.fmtDate(SJ.parseDate(best.date))) + ' · ' + ui.escapeHtml(T('common.score', { n: best.total }, best.total + '점')) + '</b></div>' : '') +
      '</div>' +

      '<div class="card mt12">' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + ui.term('일간', T('fortune.typeLabel', null, '나의 기본 타입')) + ' · ' + ui.escapeHtml(T('common.free', null, '무료')) + '</div>' +
      '<p class="small" style="margin:6px 0 0;line-height:1.7">' + ui.escapeHtml(c.relationText) + '</p>' +
      '<div class="divider"></div>' +
      '<div class="row wrap" style="gap:8px">' +
      '<span class="tag">' + ui.escapeHtml(T('home.teaser.luckyNumber', { n: c.luck.number }, '행운 숫자 ' + c.luck.number)) + '</span>' +
      '<span class="tag">' + ui.escapeHtml(T('home.teaser.luckyColor', { c: SJ.elName(c.luck.colorName) }, '행운 색 ' + c.luck.colorName)) + ' <b style="color:' + c.luck.color + '">■</b></span>' +
      '<span class="tag">' + ui.escapeHtml(T('home.teaser.luckyTime', { t: c.luck.timeRange }, '행운 시간 ' + c.luck.timeRange)) + '</span>' +
      '</div>' +
      '</div>' +

      '<div class="card mt12" style="background:linear-gradient(150deg,rgba(185,132,104,.16),rgba(201,162,74,.10));border-color:rgba(185,132,104,.30)">' +
      '<div class="row" style="align-items:flex-start;gap:10px">' +
      '<div style="font-size:18px">💬</div>' +
      '<div class="grow"><div class="tiny muted">' + ui.escapeHtml(T('match.idolMsgNote', null, 'AI가 상상한 응원 메시지 · 본인과 무관')) + '</div>' +
      '<p class="small" style="margin:4px 0 0;line-height:1.7">“' + ui.escapeHtml(c.idolMessage) + '”</p></div>' +
      '</div></div>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.escapeHtml(T('match.detailTitle', null, '상세 궁합 분석')) + '</h2><span class="tiny muted">' + ui.escapeHtml(unlocked ? T('match.unlocked', null, '열람 권한 있음') : T('common.paidBadge', null, '유료')) + '</span></div>' +
      (unlocked ? detailHtml(c) : lockedDetailHtml(c, coupons)) +
      '</section>' +

      '<section class="section">' +
      '<div class="row" style="gap:10px">' +
      '<button class="btn grow" id="story-btn">📱 ' + ui.escapeHtml(T('match.storyCard', null, '9:16 스토리 카드')) + '</button>' +
      '<button class="btn grow ghost" id="share-btn">📸 ' + ui.escapeHtml(T('match.saveCard', null, '카드 저장')) + '</button>' +
      '</div>' +
      '<div class="row mt8" style="gap:10px">' +
      '<button class="btn grow ghost" id="copy-btn">' + ui.escapeHtml(T('match.copyText', null, '공유 문구 복사')) + '</button>' +
      '<button class="btn grow ghost" id="again-btn">🔄 ' + ui.escapeHtml(T('match.again', null, '다시 계산')) + '</button>' +
      '</div>' +
      '<a class="btn block ghost" href="tarot.html?spread=idol&id=' + encodeURIComponent(m.id) + '">☾ ' + ui.escapeHtml(T('match.tarotLink', null, '아이돌 궁합 타로 보기')) + '</a>' +
      '<a class="btn block ghost" href="friends.html?id=' + encodeURIComponent(m.id) + '">👥 ' + ui.escapeHtml(T('match.friendsLink', null, '친구 초대 3인 궁합')) + '</a>' +
      '<a class="btn block ghost" href="idols.html">' + ui.escapeHtml(T('match.otherIdol', null, '다른 아이돌 선택')) + '</a>' +
      '</section>' +

      '<section class="section" id="history-section"></section>';

    bindFav();

    var shareData = function (format) {
      return {
        format: format,
        score: c.total,
        userName: (U.current() && U.current().name) || T('match.me', null, '나'),
        idolName: m.name.replace(/\s*\(.*?\)\s*/, ''),
        groupName: g.name || '',
        date: c.date,
        subs: subs,
        line: c.message,
        badge: c.special.is ? T('match.badgeDestiny', null, '운명의 날!') : (isWeekBest ? T('match.badgeWeek', null, '이번 주 최고의 날!') : '')
      };
    };

    function openShare(ratio) {
      var d = shareData(ratio);
      d.template = 'match';
      d.filename = 'kpop-compat-' + m.id + '-' + c.date;
      ui.track('share_click', { template: 'match', ratio: ratio });
      grantShareReward();
      if (KPF.shareCard && KPF.shareCard.open) { KPF.shareCard.open(d, { ratio: ratio }); return; }
      ui.cardModal(ui.drawShareCard(d), 'kpop-compat-' + m.id + '-' + c.date + '.png', T('common.resultCard', null, '결과 카드'));
    }
    document.getElementById('story-btn').addEventListener('click', function () { openShare('story'); });
    document.getElementById('share-btn').addEventListener('click', function () { openShare('square'); });
    document.getElementById('copy-btn').addEventListener('click', function () {
      ui.copyText(ui.shareText(shareData('square'))).then(function (ok) {
        ui.toast(ok ? T('match.copied', null, '공유 문구를 복사했어요') : T('match.copyUnsupported', null, '복사를 지원하지 않는 브라우저입니다'));
      });
    });
    document.getElementById('again-btn').addEventListener('click', function () {
      S.recordScore(m.id, c.date, c.total);
      ui.toast(T('match.recalced', null, '오늘 날짜 기준으로 다시 계산했어요'));
      render();
    });
    var couponBtn = document.getElementById('use-coupon');
    if (couponBtn) couponBtn.addEventListener('click', function () {
      if (S.useDetailCoupon(m.id)) { ui.toast(T('match.couponUsed', null, '무료 열람권을 사용했어요')); render(); }
    });

    renderHistory(m);
  }

  function detailHtml(c) {
    var saju = U.saju();
    return c.detail.map(function (d) {
      return '<div class="tarot-block"><div class="pos">' + ui.escapeHtml(d.title) + '</div>' +
        '<p>' + ui.escapeHtml(d.body) + '</p></div>';
    }).join('') +
      (saju && saju.sinsal && saju.sinsal.length ? '<div class="card mt12"><div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + ui.escapeHtml(T('match.sinsalTitle', null, '내 신살이 궁합에 미치는 영향')) + '</div>' +
        '<div class="tagrow mt8">' + saju.sinsal.map(function (s) { return '<span class="tag">' + s.name + '</span>'; }).join('') + '</div>' +
        '<p class="small muted" style="margin:8px 0 0;line-height:1.7">' + ui.escapeHtml(saju.sinsal.map(function (s) { return s.meaning; }).join(' ')) + '</p></div>' : '') +
      '<div class="card mt12"><div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + ui.escapeHtml(T('match.fiveTitle', null, '다섯 기운 비교')) + '</div>' +
      elementCompare() + '</div>' +
      '<p class="tiny muted mt12">' + ui.escapeHtml(T('match.scoreBreakdown', { a: c.ilgan, b: c.ilji, c: c.ohaeng, d: c.iljin, e: c.inyeon }, '점수 구성: 기본 타입 ' + c.ilgan + '/30 · 바닥 기운 ' + c.ilji + '/25 · 기운 보완 ' + c.ohaeng + '/20 · 오늘의 기운 ' + c.iljin + '/15 · 인연 지수 ' + c.inyeon + '/10')) + '</p>';
  }

  function lockedDetailHtml(c, coupons) {
    var titles = [
      [T('match.lock.t1', null, '나의 기본 타입 분석'), T('match.lock.d1', null, '두 사람의 기본 타입이 만드는 기운의 방향')],
      [T('match.lock.t2', null, '바닥 기운의 관계'), T('match.lock.d2', null, '서로 맞물리고 부딪히는 지점으로 보는 속도와 마찰')],
      [T('match.lock.t3', null, '다섯 기운의 균형'), T('match.lock.d3', null, '서로 부족한 기운을 누가 채워 주는지')],
      [T('match.lock.t4', null, '오늘의 기운'), T('match.lock.d4', null, '오늘 하루의 기운이 두 사람에게 어떻게 작용하는지')],
      [T('match.lock.t5', null, '인연 지수'), T('match.lock.d5', null, '생년월일로 계산한 오늘의 인연 확률')]
    ];
    return '<div class="card" style="position:relative">' +
      titles.map(function (t) {
        return '<div class="tarot-block" style="opacity:.85"><div class="pos">🔒 ' + t[0] + '</div>' +
          '<p class="muted small" style="margin-top:4px">' + t[1] + '</p></div>';
      }).join('') +
      '<div class="mt12">' +
      '<div class="lockbox">' +
      '<div class="lock-ico">🔒</div>' +
      '<h4>' + ui.escapeHtml(T('match.lock.title', { n: starCost('detail') }, '오늘의 상세 궁합 · 별 ' + starCost('detail') + '개')) + '</h4>' +
      '<p class="muted small">' + ui.escapeHtml(T('match.lock.desc', null, '선택한 아이돌 1명의 오늘 상세 궁합만 열립니다. 베타 기간에는 별로 열어요.')) + '</p>' +
      (coupons && coupons.detail ? '<button class="btn primary block" id="use-coupon">' + ui.escapeHtml(T('match.lock.useCoupon', { n: coupons.detail }, '무료 열람권 사용 (' + coupons.detail + '장)')) + '</button>' : '') +
      '<a class="btn ' + (coupons && coupons.detail ? 'ghost' : 'primary') + ' block" href="premium.html?plan=detail&idol=' + encodeURIComponent(current.member.id) + '">' +
      ui.escapeHtml(T('match.lock.openNow', { n: starCost('detail') }, '별 ' + starCost('detail') + '개로 오늘 열람하기')) + '</a>' +
      '<a class="btn ghost block" href="premium.html">' + ui.escapeHtml(T('match.lock.earn', null, '별 모으러 가기')) + '</a>' +
      '</div>' +
      '</div></div>';
  }

  function elementCompare() {
    var u = current.saju.counts, i = U.idolSaju(current.member).counts;
    var max = Math.max.apply(null, u.concat(i)) || 1;
    return '<div class="mt12" style="display:grid;gap:10px">' + SJ.ELEMENTS.map(function (e, idx) {
      return '<div>' +
        '<div class="row between tiny" style="margin-bottom:3px"><span>' + e + '</span>' +
        '<span class="muted">' + ui.escapeHtml(T('match.compare', { me: u[idx], name: current.member.name, them: i[idx] }, '나 ' + u[idx] + ' · ' + current.member.name + ' ' + i[idx])) + '</span></div>' +
        '<div class="ohaeng-bar"><i style="width:' + (u[idx] / max * 100) + '%;background:' + SJ.ELEM_HEX[idx] + '"></i></div>' +
        '<div class="ohaeng-bar" style="margin-top:3px"><i style="width:' + (i[idx] / max * 100) + '%;background:' + SJ.ELEM_HEX[idx] + ';opacity:.45"></i></div>' +
        '</div>';
    }).join('') + '</div>';
  }

  function scoreRing(score) {
    var R = 84, C = 2 * Math.PI * R;
    var off = C * (1 - score / 100);
    return '<div class="score-wrap"><div class="score-ring">' +
      '<svg width="190" height="190" viewBox="0 0 190 190">' +
      '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#D9C08A"/><stop offset="55%" stop-color="#C9A24A"/><stop offset="100%" stop-color="#C98F6E"/>' +
      '</linearGradient></defs>' +
      '<circle cx="95" cy="95" r="' + R + '" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="13"/>' +
      '<circle cx="95" cy="95" r="' + R + '" fill="none" stroke="url(#ringGrad)" stroke-width="13" stroke-linecap="round" ' +
      'stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '</svg>' +
      '<div class="score-num"><b>' + score + '</b><span>COMPATIBILITY</span></div>' +
      '</div></div>';
  }

  function bindFav() {
    var b = root.querySelector('[data-fav]');
    if (!b) return;
    b.addEventListener('click', function () {
      var on = S.toggleFavorite(current.member.id);
      b.classList.toggle('on', on);
      ui.toast(on ? T('idols.favOn', null, '즐겨찾기 ♥') : T('idols.favOff', null, '즐겨찾기 해제'));
    });
  }

  function starCost(plan) {
    var c = KPF.config && KPF.config.val('starRules.planCost.' + plan, null);
    return typeof c === 'number' ? c : ({ detail: 3, anniv: 8, saju: 15, monthly: 30 })[plan] || 3;
  }
  function grantShareReward() {
    var key = SJ.isoDate(today);
    var map = S.setting('shareRewards') || {};
    var count = map[key] || 0;
    var limit = Number(KPF.config.val('starRules.shareDailyLimit', 3));
    if (count >= limit) return;
    map[key] = count + 1;
    S.setSetting('shareRewards', map);
    var add = Number(KPF.config.val('starRules.share', 1));
    S.addStars(add, T('store.share', null, '결과 공유'));
    ui.toast(T('match.shareReward', { n: add }, '공유 보상 · 별 +' + add));
  }

  function renderHistory(m) {
    var host = document.getElementById('history-section');
    if (!host) return;
    var series = S.historySeries(m.id, 14).filter(function (d) { return d.score !== null; });
    if (series.length < 2) {
      host.innerHTML = '<div class="section-head"><h2>' + ui.escapeHtml(T('match.historyTitle', null, '궁합 점수 변화')) + '</h2></div>' +
        '<div class="card tight"><p class="small muted" style="margin:0">' + ui.escapeHtml(T('match.historyDesc', null, '내일 다시 보면 오늘 점수와 비교한 변화가 여기에 쌓입니다.')) + '</p></div>';
      return;
    }
    var vals = series.map(function (d) { return d.score; });
    var min = Math.min.apply(null, vals) - 3, max = Math.max.apply(null, vals) + 3;
    var W = 300, H = 80;
    var pts = series.map(function (d, i) {
      var x = series.length === 1 ? W / 2 : i / (series.length - 1) * W;
      var y = H - ((d.score - min) / (max - min)) * H;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    var last = vals[vals.length - 1], prev = vals[vals.length - 2];
    var diff = last - prev;
    host.innerHTML = '<div class="section-head"><h2>' + ui.escapeHtml(T('match.historyTitle', null, '궁합 점수 변화')) + '</h2>' +
      '<span class="tiny" style="color:' + (diff >= 0 ? '#9FBFAE' : '#D9B4A8') + '">' +
      (diff >= 0 ? '▲ +' : '▼ ') + ui.escapeHtml(T('common.score', { n: diff }, diff + '점')) + '</span></div>' +
      '<div class="card tight">' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="80" preserveAspectRatio="none">' +
      '<polyline points="' + pts + '" fill="none" stroke="#C98F6E" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      '</svg>' +
      '<div class="row between tiny muted mt8"><span>' + series[0].date.slice(5) + ' ' + ui.escapeHtml(T('common.score', { n: series[0].score }, series[0].score + '점')) + '</span>' +
      '<span>' + series[series.length - 1].date.slice(5) + ' ' + ui.escapeHtml(T('common.score', { n: last }, last + '점')) + '</span></div>' +
      '</div>';
  }
})();
