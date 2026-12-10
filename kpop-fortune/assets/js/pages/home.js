/* 홈 — 오늘의 일진, 출석 스트릭, 진입 카드, 추천 아이돌, 운세 미리보기 (v2) */
(function () {
  'use strict';
  var S = KPF.store, U = KPF.user, SJ = KPF.saju, ui = KPF.ui, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  var H = function (k, v, ko) { return I18N.html(k, v, ko); };

  ui.boot('home');

  var today = SJ.todayParts();
  var dg = SJ.dayGanji(today);
  var ym = SJ.yearMonthGanji(today);
  var weekday = ['일', '월', '화', '수', '목', '금', '토'][today.date.getDay()];
  /* 요일 이름은 화면 언어로 — 한국어가 아니면 Intl 약어(Thu 등) */
  function weekdayLabel() {
    if (I18N.current() === 'ko') return weekday;
    try {
      var d = new Date(Date.UTC(2024, 0, 7 + today.date.getDay())); /* 2024-01-07 = 일요일 */
      return new Intl.DateTimeFormat(I18N.locale(), { weekday: 'short', timeZone: 'UTC' }).format(d);
    } catch (e) { return weekday; }
  }

  /* ---------- 오늘의 일진 ---------- */
  function renderStrip() {
    var host = document.getElementById('today-strip');
    if (!host) return;
    var saju = U.saju();
    var ganji = I18N.current() === 'ko' ? dg.name : (dg.hanja || dg.name);
    var extra = '';
    if (saju) {
      var rel = SJ.elemRelation(saju.dayMaster.elementIndex, SJ.STEM_ELEM[dg.stem]);
      var relTxt = T('home.rel.' + rel, null, { 상생: '기운이 잘 통하는 날', 피생: '도움을 받는 날', 비화: '내 페이스가 통하는 날', 상극: '부딪히기 쉬운 날', 피극: '압박이 있는 날' }[rel]);
      extra = T('home.iljin.extra', { elem: SJ.elName(saju.dayMaster.element), rel: relTxt },
        saju.dayMaster.element + ' 기운 · 오늘은 ' + relTxt);
    } else {
      extra = T('home.iljin.noSaju', null, '오늘의 기운을 나의 생년월일로 확인해 보세요');
    }
    host.innerHTML =
      '<div class="iljin">' +
      '<div class="iljin-ganji">' + ui.escapeHtml(ganji) + '</div>' +
      '<div class="iljin-body">' +
      '<b>' + ui.escapeHtml(T('home.iljin.today', { m: today.m, d: today.d, w: weekdayLabel() }, today.m + '월 ' + today.d + '일 (' + weekday + ') 오늘의 기운')) + '</b>' +
      '<span>' + ui.escapeHtml(extra) + '</span>' +
      '</div>' +
      '<a class="iljin-go" href="fortune.html">' + ui.escapeHtml(T('home.iljin.go', null, '운세 →')) + '</a>' +
      '</div>';
  }
  renderStrip();

  /* ---------- 연속 출석 스트릭 ---------- */
  function renderStreak() {
    var host = document.getElementById('streak-host');
    if (!host) return;
    var a = S.attendance();
    var todayStr = SJ.isoDate(today);
    var done = a.last === todayStr;
    var coupon = S.coupons().detail || 0;
    var nextGift = 7 - (a.streak % 7 || 7);
    host.innerHTML =
      '<div class="card tight streak-card">' +
      '<div class="row between">' +
      '<div><div class="tiny muted">' + ui.escapeHtml(T('home.streak.title', null, '연속 출석')) + '</div>' +
      '<b style="font-size:18px">' + ui.escapeHtml(T('home.streak.days', { n: a.streak }, a.streak + '일')) + '</b>' +
      '<span class="tiny muted"> · ' + ui.escapeHtml(T('home.streak.total', { n: (a.total || 0) }, '누적 ' + (a.total || 0) + '일')) + '</span></div>' +
      '<button class="btn sm ' + (done ? 'ghost' : 'primary') + '" id="checkin"' + (done ? ' disabled' : '') + '>' +
      (done ? ui.escapeHtml(T('home.streak.done', null, '오늘 출석 완료')) : ui.escapeHtml(T('home.streak.checkinPlus', null, '출석 체크 +별 1'))) + '</button>' +
      '</div>' +
      '<div class="streak-dots mt8">' + Array.from({ length: 7 }).map(function (_, i) {
        var filled = (a.streak % 7 === 0 && a.streak > 0 && done) ? true : (i < (a.streak % 7));
        return '<span class="' + (filled ? 'on' : '') + '"></span>';
      }).join('') + '</div>' +
      '<p class="tiny muted" style="margin:8px 0 0">' +
      H('home.streak.note', {
        coupon: coupon ? T('home.streak.couponHeld', { n: coupon }, ' (보유 ' + coupon + '장)') : '',
        next: (done ? T('home.streak.nextIn', { n: (nextGift === 0 ? 7 : nextGift) }, '다음 보상까지 ' + (nextGift === 0 ? 7 : nextGift) + '일')
          : T('home.streak.todayThen', { n: (a.streak + 1) }, '오늘 체크하면 ' + (a.streak + 1) + '일째'))
      },
        '7일 연속 시 <b>상세 궁합 무료 열람권 1장</b>' + (coupon ? ' (보유 ' + coupon + '장)' : '') +
        ', 30일 연속 시 별 500개. ' + (done ? '다음 보상까지 ' + (nextGift === 0 ? 7 : nextGift) + '일' : '오늘 체크하면 ' + (a.streak + 1) + '일째')) +
      '</p>' +
      '</div>';
    var b = document.getElementById('checkin');
    if (b) b.addEventListener('click', function () {
      var r = S.checkIn();
      if (r.reward) ui.toast(r.reward.text, 4200);
      else if (r.isNew) ui.toast(T('home.streak.doneToast', { n: r.streak }, '출석 완료 · ' + r.streak + '일째'));
      renderStreak();
      ui.refreshHeader('home');
    });
  }
  renderStreak();

  /* ---------- 알림 배너 ---------- */
  function renderNotice() {
    var host = document.getElementById('notice-host');
    if (!host) return;
    var closed = S.setting('bannerClosed');
    var key = SJ.isoDate(today);
    if (closed === key) return;

    /* 운영자가 data/overrides.json에 넣은 공지 (0-2) */
    var adminNotices = (KPF.data.get() && KPF.data.get().notices) || [];
    if (adminNotices.length) {
      host.innerHTML = '<div class="notice"><span>📢</span><div>' + ui.escapeHtml(adminNotices[0].text) + '</div>' +
        '<button class="notice-close" aria-label="' + ui.escapeHtml(T('common.close', null, '닫기')) + '">✕</button></div>';
      host.querySelector('.notice-close').addEventListener('click', function () {
        S.setSetting('bannerClosed', key);
        host.innerHTML = '';
      });
      return;
    }

    var saju = U.saju();
    var favs = S.favorites();
    var name = null, score = null, href = 'match.html', badge = false;

    if (saju && favs.length) {
      var best = null;
      favs.forEach(function (id) {
        var m = KPF.data.member(id);
        if (!m || m.active === false) return;
        var isj = U.idolSaju(m);
        if (!isj) return;
        var c = SJ.compatibility(saju, isj, today, m);
        if (!best || c.total > best.total) best = { total: c.total, m: m, special: c.special.is };
      });
      if (best) {
        name = best.m.name.replace(/\s*\(.*?\)\s*/, '');
        score = best.total;
        href = 'match.html?id=' + best.m.id;
        badge = best.special;
      }
    }
    var body;
    if (name) {
      body = (badge
        ? '<b>' + ui.escapeHtml(T('home.notice.destiny', { name: name, score: score }, '오늘은 ' + name + '와 운명의 날! ' + score + '점')) + '</b> '
        : '<b>' + ui.escapeHtml(T('home.notice.score', { name: name, score: score }, '오늘 ' + name + '와의 궁합은 ' + score + '점!')) + '</b> ') +
        '<a href="' + href + '" style="text-decoration:underline;text-underline-offset:2px">' + ui.escapeHtml(T('home.notice.seeResult', null, '결과 보기')) + '</a>';
    } else if (saju) {
      body = H('home.notice.addFav', null,
        '최애를 즐겨찾기에 추가하면 <b>매일 아침 궁합 점수</b>를 알려드려요. ') +
        '<a href="idols.html" style="text-decoration:underline;text-underline-offset:2px">' + ui.escapeHtml(T('home.notice.findBias', null, '최애 찾기')) + '</a>';
    } else {
      var m0 = KPF.data.member('day6-youngk') || KPF.data.filterMembers({ sort: 'popular' })[0];
      body = '<b>' + ui.escapeHtml(T('home.notice.tryMatch', { name: m0 ? m0.name : T('dyn.biasFallback', null, '최애') }, '오늘 ' + (m0 ? m0.name : '최애') + '와의 궁합을 확인해 보세요!')) + '</b> ' +
        '<a href="match.html' + (m0 ? '?id=' + m0.id : '') + '" style="text-decoration:underline;text-underline-offset:2px">' + ui.escapeHtml(T('home.notice.goNow', null, '바로 보기')) + '</a>';
    }

    host.innerHTML =
      '<div class="notice">' +
      '<span>' + (name ? '🔔' : '✨') + '</span>' +
      '<div>' + body + '</div>' +
      '<button class="notice-close" aria-label="' + ui.escapeHtml(T('common.close', null, '닫기')) + '">✕</button>' +
      '</div>';
    host.querySelector('.notice-close').addEventListener('click', function () {
      S.setSetting('bannerClosed', key);
      host.innerHTML = '';
    });
  }

  /* ---------- 오늘 나와 케미 TOP3 (Phase 5-4) ---------- */
  function renderTop3() {
    var host = document.getElementById('top3-host');
    if (!host) return;
    var saju = U.saju();
    var favs = S.favorites();
    var pool = favs.length
      ? favs.map(function (id) { return KPF.data.member(id); }).filter(function (m) { return m && m.active !== false; })
      : KPF.data.filterMembers({ sort: 'popular' }).slice(0, 24);
    if (!saju || !pool.length) { host.innerHTML = ''; return; }
    var ranked = [];
    pool.forEach(function (m) {
      var isj = U.idolSaju(m);
      if (!isj) return;
      var c = SJ.compatibility(saju, isj, today, m);
      ranked.push({ m: m, score: c.total, special: c.special.is });
    });
    ranked.sort(function (a, b) { return b.score - a.score; });
    var top = ranked.slice(0, 3);
    if (!top.length) { host.innerHTML = ''; return; }
    host.innerHTML =
      '<div class="card tight mt12">' +
      '<div class="row between" style="margin-bottom:2px"><b style="font-size:14.5px">' + ui.escapeHtml(I18N.t('home.top3.title')) + '</b>' +
      '<a class="tiny muted" href="idols.html">' + ui.escapeHtml(I18N.t('common.viewAll')) + ' →</a></div>' +
      '<div class="tiny muted" style="margin-bottom:4px">' + ui.escapeHtml(I18N.t('home.top3.desc')) + '</div>' +
      top.map(function (r, i) {
        var g = KPF.data.group(r.m.group) || {};
        return '<a class="top3-row" href="match.html?id=' + encodeURIComponent(r.m.id) + '">' +
          '<span class="top3-rank">' + (i + 1) + '</span>' +
          '<span class="top3-ava">' + ui.avatar({ name: r.m.name, group: r.m.group, imageUrl: r.m.imageUrl }, 52) + '</span>' +
          '<div class="grow"><div class="top3-name">' + ui.escapeHtml(r.m.name) + (r.special ? ' <span class="top3-fire">HOT</span>' : '') + '</div>' +
          '<div class="tiny muted">' + ui.escapeHtml(g.name || '') + '</div></div>' +
          '<span class="top3-score">' + ui.escapeHtml(T('common.score', { n: r.score }, r.score + '점')) + '</span></a>';
      }).join('') + '</div>';
  }

  /* ---------- 2027 신년 진입 카드 (기간 한정) ---------- */
  function renderNewyear() {
    var host = document.getElementById('newyear-host');
    if (!host) return;
    if (!KPF.config.val('features.newyear', true)) { host.innerHTML = ''; return; }
    var ny = KPF.config.val('newyear', { from: '2026-12-26', to: '2027-01-31' });
    var key = SJ.isoDate(today);
    var inPeriod = key >= ny.from && key <= ny.to;
    if (!inPeriod) { host.innerHTML = ''; return; }
    host.innerHTML =
      '<a class="card ny-hero mt12" href="newyear.html" style="display:block">' +
      '<div class="row between"><div class="grow">' +
      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">✨ 2027</div>' +
      '<h3 style="margin:4px 0;font-size:15.5px">' + ui.escapeHtml(I18N.t('home.entry.newyear')) + '</h3>' +
      '<p class="small muted" style="margin:0">' + ui.escapeHtml(I18N.t('home.entry.newyearDesc')) + '</p></div>' +
      '<span style="font-size:20px;color:var(--gold)">→</span></div></a>';
  }

  /* ---------- 내일의 한 줄 운세 (밤 10시 이후) + 오프라인 오늘 카드 ---------- */
  function renderTomorrow() {
    var host = document.getElementById('tomorrow-host');
    if (!host) return;
    var saju = U.saju();
    var params = new URLSearchParams(location.search);
    var preview = params.get('previewDate');
    var hour = 0;
    try { hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', hour12: false }).format(new Date())); } catch (e) { hour = new Date().getHours(); }
    if (!saju) { host.innerHTML = ''; return; }
    if (!preview && hour < 22) {
      host.innerHTML = '<p class="tiny muted" style="margin:10px 0 0">' + ui.escapeHtml(I18N.t('home.tomorrow.hint')) + '</p>';
      return;
    }
    var tomorrow = SJ.addDays(today, 1);
    var f = SJ.fortune(saju, tomorrow);
    host.innerHTML =
      '<div class="card tight tomorrow-card mt12">' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + ui.escapeHtml(I18N.t('home.tomorrow.title')) + '</div>' +
      '<div class="masked" id="tm-line" style="margin:6px 0"><b style="font-size:15px">' + ui.escapeHtml(f.headline) + '</b>' +
      '<p class="small muted" style="margin:4px 0 0">' + ui.escapeHtml(f.message) + '</p></div>' +
      '<button class="btn sm block" id="tm-show">' + ui.escapeHtml(I18N.t('newyear.preview')) + '</button>' +
      '</div>';
    var btn = document.getElementById('tm-show');
    if (btn) btn.addEventListener('click', function () {
      var line = document.getElementById('tm-line');
      if (line) line.classList.remove('masked');
      btn.remove();
    });
  }

  /* 오프라인: 마지막으로 본 오늘의 카드 */
  function renderOfflineCard() {
    var host = document.getElementById('fortune-teaser');
    if (!host || navigator.onLine !== false) return false;
    var last = S.setting('lastFortune');
    if (!last) return false;
    host.innerHTML = '<div class="tiny muted">OFFLINE · ' + ui.escapeHtml(last.date || '') + '</div>' +
      '<h3 style="margin:4px 0 2px;font-size:15.5px">' + ui.escapeHtml(last.headline || '') + '</h3>' +
      '<p class="small muted" style="margin:0">' + ui.escapeHtml(last.message || '') + '</p>';
    return true;
  }

  /* ---------- 추천 아이돌 ---------- */
  function renderRecommend() {
    var host = document.getElementById('recommend');
    if (!host) return;
    var seed = SJ.hash(SJ.isoDate(today) + 'rec');
    var rnd = SJ.seeded(seed);
    var pool = KPF.data.filterMembers({ sort: 'popular' }).slice(0, 30);
    var picked = [];
    var feat = KPF.data.get() && KPF.data.get().featured;
    if (feat && feat.date === SJ.isoDate(today) && feat.memberId) {
      var fm = KPF.data.member(feat.memberId);
      if (fm && fm.active !== false) {
        picked.push(fm);
        pool = pool.filter(function (x) { return x.id !== fm.id; });
      }
    }
    var used = {};
    while (picked.length < 4 && pool.length) {
      var i = Math.floor(rnd() * pool.length);
      var m = pool.splice(i, 1)[0];
      if (used[m.id]) continue;
      used[m.id] = 1;
      picked.push(m);
    }
    var saju = U.saju();
    host.innerHTML = picked.map(function (m) {
      var g = KPF.data.group(m.group) || {};
      var isj = U.idolSaju(m);
      var score = saju && isj ? SJ.compatibility(saju, isj, today, m).total : null;
      return '<article class="idol-card" data-id="' + m.id + '">' +
        '<button class="fav-btn ' + (S.isFavorite(m.id) ? 'on' : '') + '" data-fav="' + m.id + '" aria-label="' + ui.escapeHtml(T('home.fav.aria', null, '즐겨찾기')) + '">♥</button>' +
        ui.avatar({ name: m.name, groupId: g.name || m.group, imageUrl: m.imageUrl }, 'full') +
        '<div class="idol-name">' + ui.escapeHtml(m.name) + '</div>' +
        '<div class="idol-sub">' + ui.escapeHtml(g.name || '') + (score !== null ? ' · <b style="color:var(--pink-2)">' + ui.escapeHtml(T('common.score', { n: score }, score + '점')) + '</b>' : '') + '</div>' +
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
        ui.toast(on ? T('home.fav.added', null, '즐겨찾기에 추가했어요') : T('home.fav.removed', null, '즐겨찾기에서 뺐어요'));
      });
    });
  }

  /* ---------- 운세 미리보기 ---------- */
  function renderTeaser() {
    var host = document.getElementById('fortune-teaser');
    if (!host) return;
    var saju = U.saju();
    if (!saju) {
      host.innerHTML = '<h3 style="margin:0 0 6px;font-size:15px">' + ui.escapeHtml(T('home.teaser.askBirthTitle', null, '내 사주부터 확인해 볼까요?')) + '</h3>' +
        '<p class="small muted" style="margin:0 0 12px">' + ui.escapeHtml(T('home.teaser.askBirthDesc', null, '생년월일만 넣으면 오늘의 운세와 궁합 점수가 바로 계산됩니다. 가입 없이도 볼 수 있어요.')) + '</p>' +
        '<div id="home-birth"></div>';
      U.birthForm(document.getElementById('home-birth'), {
        onDone: function () { renderTeaser(); renderStrip(); renderNotice(); renderRecommend(); },
        cta: T('home.teaser.cta', null, '내 운세 보기')
      });
      return;
    }
    var f = SJ.fortune(saju, today);
    S.setSetting('lastFortune', { date: SJ.isoDate(today), headline: f.headline, message: f.message, total: f.total });
    host.innerHTML =
      '<div class="row between" style="align-items:flex-start">' +
      '<div class="grow">' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:700;letter-spacing:.06em">' + ui.escapeHtml(T('home.teaser.typeLine', { elem: SJ.elName(saju.dayMaster.element) }, '나의 기본 타입 · ' + saju.dayMaster.element + ' 기운')) + '</div>' +
      '<h3 style="margin:4px 0 2px;font-size:15.5px">' + ui.escapeHtml(f.headline) + '</h3>' +
      '<p class="small muted" style="margin:0">' + ui.escapeHtml(f.message) + '</p>' +
      '</div>' +
      '<div style="text-align:center;flex:none">' +
      '<div style="font-size:34px;font-weight:800;line-height:1;letter-spacing:-.04em">' + f.total + '</div>' +
      '<div class="tiny muted">' + ui.escapeHtml(T('home.teaser.total', null, '총운')) + '</div>' +
      '</div></div>' +
      '<div class="mt12" style="display:grid;gap:8px">' +
      gauge(T('home.teaser.love', null, '애정'), f.love) + gauge(T('home.teaser.work', null, '일·커리어'), f.work) + gauge(T('home.teaser.money', null, '금전'), f.money) +
      '</div>' +
      '<div class="row wrap mt12" style="gap:8px">' +
      '<span class="tag">' + ui.escapeHtml(T('home.teaser.luckyNumber', { n: f.luck.number }, '행운 숫자 ' + f.luck.number)) + '</span>' +
      '<span class="tag">' + ui.escapeHtml(T('home.teaser.luckyColor', { c: SJ.elName(f.luck.colorName) }, '행운 색 ' + f.luck.colorName)) + '</span>' +
      '<span class="tag">' + ui.escapeHtml(T('home.teaser.luckyTime', { t: f.luck.timeRange }, '행운 시간 ' + f.luck.timeRange)) + '</span>' +
      '</div>' +
      '<a class="btn block" href="fortune.html">' + ui.escapeHtml(T('home.teaser.all', null, '오늘의 운세 전체 보기 →')) + '</a>';
  }

  function gauge(label, v) {
    return '<div class="gauge"><span class="muted">' + label + '</span><div class="bar"><i style="width:' + v + '%"></i></div><b>' + v + '</b></div>';
  }

  /* 언어 전환·사전 도착 후 다시 그리기 */
  function renderAll() {
    if (!KPF.data.get()) return;
    fillCounts(); renderRecommend(); renderNotice(); renderTeaser(); renderStrip(); renderStreak();
    renderTop3(); renderNewyear(); renderTomorrow();
  }
  document.addEventListener('kpf:rerender', renderAll);
  document.addEventListener('kpf:lang', renderAll);

  /* ---------- 인원 표기(동적) ---------- */
  function fillCounts() {
    var st = KPF.data.stats();
    document.querySelectorAll('[data-count-members]').forEach(function (el) { el.textContent = st.active; });
    document.querySelectorAll('[data-count-groups]').forEach(function (el) { el.textContent = st.groups; });
    var h = document.getElementById('home-sub');
    if (h) h.textContent = T('home.hero.leadCount', { n: st.active }, '생년월일로 읽은 나의 기본 타입과 오늘의 기운으로, ' + st.active + '명 아이돌과의 인연을 숫자로 확인하세요.');
    var ec = document.getElementById('entry-idols-count');
    if (ec) ec.textContent = T('home.entry.idolsCount', { n: st.active, g: st.groups }, st.active + '명 · ' + st.groups + '개 그룹에서 찾기');
  }

  /* ---------- 실행 ---------- */
  Promise.all([KPF.data.load(), (I18N && I18N.ready ? I18N.ready() : Promise.resolve())]).then(function () {
    fillCounts();
    renderStrip();
    renderStreak();
    renderRecommend();
    renderNotice();
    renderTeaser();
    renderTop3();
    renderNewyear();
    renderTomorrow();
    if (!renderOfflineCard()) { /* 오프라인이 아니면 그대로 */ }
  }).catch(function (e) {
    console.error(e);
    var r = document.getElementById('recommend');
    if (r) r.innerHTML = '<p class="muted small">' + ui.escapeHtml(T('home.loadFail', null, '데이터를 불러오지 못했습니다.')) + '</p>';
  });
})();
