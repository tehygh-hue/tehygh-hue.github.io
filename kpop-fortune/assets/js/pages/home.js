/* 홈 — 오늘의 일진, 진입 카드, 추천 아이돌, 운세 미리보기 */
(function () {
  'use strict';
  var S = KPF.store, U = KPF.user, SJ = KPF.saju, A = KPF.astro, ui = KPF.ui;

  ui.boot('home');

  var today = SJ.todayParts();
  var dg = SJ.dayGanji(today);
  var ym = SJ.yearMonthGanji(today);
  var weekday = ['일', '월', '화', '수', '목', '금', '토'][today.date.getDay()];

  /* ---------- 오늘의 일진 ---------- */
  function renderStrip() {
    var host = document.getElementById('today-strip');
    var saju = U.saju();
    var extra = '';
    if (saju) {
      var rel = SJ.elemRelation(saju.dayMaster.elementIndex, SJ.STEM_ELEM ? SJ.STEM_ELEM[dg.stem] : 0);
      var relTxt = { 상생: '기운이 잘 통하는 날', 피생: '도움을 받는 날', 비화: '내 페이스가 통하는 날', 상극: '부딪히기 쉬운 날', 피극: '압박이 있는 날' }[rel];
      extra = saju.dayMaster.name + ' ' + saju.dayMaster.element + ' 일간 · 오늘은 ' + relTxt;
    } else {
      extra = ym.year.name + '년 ' + ym.month.name + '월 · 오늘의 기운을 내 사주로 확인해 보세요';
    }
    host.innerHTML =
      '<div class="iljin">' +
      '<div class="iljin-ganji">' + dg.name + '<small>' + dg.hanja + '</small></div>' +
      '<div class="iljin-body">' +
      '<b>' + today.m + '월 ' + today.d + '일 (' + weekday + ') 오늘의 일진</b>' +
      '<span>' + extra + '</span>' +
      '</div>' +
      '<a class="iljin-go" href="fortune.html">운세 →</a>' +
      '</div>';
  }
  renderStrip();

  /* ---------- 알림 배너 ---------- */
  function renderNotice() {
    var host = document.getElementById('notice-host');
    var closed = S.setting('bannerClosed');
    var key = SJ.isoDate(today);
    if (closed === key) return;

    var saju = U.saju();
    var favs = S.favorites();
    var name = null, score = null, href = 'match.html';

    if (saju && favs.length) {
      var best = null;
      favs.forEach(function (id) {
        var m = KPF.data.member(id);
        if (!m) return;
        var isj = U.idolSaju(m);
        if (!isj) return;
        var c = SJ.compatibility(saju, isj, today);
        if (!best || c.total > best.total) best = { total: c.total, m: m };
      });
      if (best) { name = best.m.name.replace(/\s*\(.*?\)\s*/, ''); score = best.total; href = 'match.html?id=' + best.m.id; }
    }
    var body;
    if (name) {
      body = '<b>오늘 ' + ui.escapeHtml(name) + '와의 궁합은 ' + score + '점!</b> ' +
        '<a href="' + href + '" style="text-decoration:underline;text-underline-offset:2px">결과 보기</a>';
    } else if (saju) {
      body = '⭐ 최애를 즐겨찾기에 추가하면 <b>매일 아침 궁합 점수</b>를 알려드려요. ' +
        '<a href="idols.html" style="text-decoration:underline;text-underline-offset:2px">최애 찾기</a>';
    } else {
      body = '<b>오늘 영케이와의 궁합은 94점!</b> <span class="tiny muted">(예시)</span> ' +
        '<a href="match.html?id=day6-youngk" style="text-decoration:underline;text-underline-offset:2px">직접 확인</a>';
    }

    host.innerHTML =
      '<div class="notice">' +
      '<span>' + (name ? '🔔' : '✨') + '</span>' +
      '<div>' + body + '</div>' +
      '<button class="notice-close" aria-label="닫기">✕</button>' +
      '</div>';
    host.querySelector('.notice-close').addEventListener('click', function () {
      S.setSetting('bannerClosed', key);
      host.innerHTML = '';
    });
  }

  /* ---------- 추천 아이돌 ---------- */
  function renderRecommend() {
    var host = document.getElementById('recommend');
    if (!host) return;
    var seed = SJ.hash(SJ.isoDate(today) + 'rec');
    var rnd = SJ.seeded(seed);
    var pool = KPF.data.filterMembers({ sort: 'popular' }).slice(0, 24);
    var picked = [];
    var used = {};
    while (picked.length < 3 && pool.length) {
      var i = Math.floor(rnd() * pool.length);
      var m = pool.splice(i, 1)[0];
      if (used[m.id]) continue;
      used[m.id] = 1;
      picked.push(m);
    }
    host.innerHTML = picked.map(function (m) {
      var g = KPF.data.group(m.group) || {};
      var isj = U.idolSaju(m);
      var saju = U.saju();
      var score = saju && isj ? SJ.compatibility(saju, isj, today).total : null;
      return '<article class="idol-card" data-id="' + m.id + '">' +
        '<button class="fav-btn ' + (S.isFavorite(m.id) ? 'on' : '') + '" data-fav="' + m.id + '" aria-label="즐겨찾기">♥</button>' +
        ui.avatar({ name: m.name, groupId: g.name || m.group }, 'full') +
        '<div class="idol-name">' + ui.escapeHtml(m.name) + '</div>' +
        '<div class="idol-sub">' + ui.escapeHtml(g.name || '') + (score !== null ? ' · <b style="color:var(--pink-2)">' + score + '점</b>' : '') + '</div>' +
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
        if (on && !S.currentUser()) ui.toast('즐겨찾기는 이 브라우저에 저장됩니다');
        else ui.toast(on ? '즐겨찾기에 추가했어요' : '즐겨찾기에서 뺐어요');
      });
    });

  }

  /* ---------- 운세 미리보기 ---------- */
  function renderTeaser() {
    var host = document.getElementById('fortune-teaser');
    if (!host) return;
    var saju = U.saju();
    if (!saju) {
      host.innerHTML = '<h3 style="margin:0 0 6px;font-size:15px">내 사주부터 확인해 볼까요?</h3>' +
        '<p class="small muted" style="margin:0 0 12px">생년월일만 넣으면 오늘의 운세와 궁합 점수가 바로 계산됩니다. 가입 없이도 볼 수 있어요.</p>' +
        '<div id="home-birth"></div>';
      U.birthForm(document.getElementById('home-birth'), {
        onDone: function () { renderTeaser(); renderStrip(); renderNotice(); renderRecommend(); },
        cta: '내 운세 보기'
      });
      return;
    }
    var f = SJ.fortune(saju, today);
    host.innerHTML =
      '<div class="row between" style="align-items:flex-start">' +
      '<div class="grow">' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:700;letter-spacing:.06em">' + saju.dayMaster.name + '(' + saju.dayMaster.hanja + ') ' + saju.dayMaster.element + ' 일간</div>' +
      '<h3 style="margin:4px 0 2px;font-size:15.5px">' + ui.escapeHtml(f.headline) + '</h3>' +
      '<p class="small muted" style="margin:0">' + ui.escapeHtml(f.message) + '</p>' +
      '</div>' +
      '<div style="text-align:center;flex:none">' +
      '<div style="font-size:34px;font-weight:800;line-height:1;letter-spacing:-.04em">' + f.total + '</div>' +
      '<div class="tiny muted">총운</div>' +
      '</div></div>' +
      '<div class="mt12" style="display:grid;gap:8px">' +
      gauge('애정', f.love) + gauge('일·커리어', f.work) + gauge('금전', f.money) +
      '</div>' +
      '<div class="row wrap mt12" style="gap:8px">' +
      '<span class="tag">행운 숫자 ' + f.luck.number + '</span>' +
      '<span class="tag">행운 색 ' + f.luck.color + '</span>' +
      '<span class="tag">행운 시간 ' + f.luck.timeRange + '</span>' +
      '</div>' +
      '<a class="btn block" href="fortune.html">오늘의 운세 전체 보기 →</a>';
  }

  function gauge(label, v) {
    return '<div class="gauge"><span class="muted">' + label + '</span><div class="bar"><i style="width:' + v + '%"></i></div><b>' + v + '</b></div>';
  }

  /* ---------- 실행 ---------- */
  KPF.data.load().then(function () {
    renderRecommend();
    renderNotice();
    renderTeaser();
  }).catch(function (e) {
    console.error(e);
    document.getElementById('recommend').innerHTML = '<p class="muted small">데이터를 불러오지 못했습니다.</p>';
  });
})();
