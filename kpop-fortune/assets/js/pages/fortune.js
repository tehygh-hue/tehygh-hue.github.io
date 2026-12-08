/* 오늘의 운세 — 일진 × 일간, 게이지, 행운, 오늘의 아이돌 궁합 TOP3 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, A = KPF.astro;
  ui.boot('home');

  var root = document.getElementById('fortune-root');
  var today = SJ.todayParts();
  var weekday = ['일', '월', '화', '수', '목', '금', '토'][today.date.getDay()];

  function render() {
    var saju = U.saju();
    if (!saju) {
      root.innerHTML = '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">오늘의 운세</h1>' +
        '<p class="small muted" style="margin:0 0 16px">내 사주를 알아야 오늘의 기운을 계산할 수 있어요.</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: '오늘 운세 보기' });
      return;
    }

    var f = SJ.fortune(saju, today);
    var ym = f.yearMonth;
    var pillars = pillarTable(saju);

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">오늘의 운세</h1>' +
      '<span class="tiny muted">' + today.m + '월 ' + today.d + '일 (' + weekday + ')</span>' +
      '</div>' +

      '<div class="card">' +
      '<div class="row between">' +
      '<div>' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + ym.year.name + '년 · ' + ym.month.name + '월 · ' + f.ganji.name + '일</div>' +
      '<h2 style="margin:4px 0 0;font-size:17px">' + ui.escapeHtml(f.headline) + '</h2>' +
      '</div>' +
      '<div style="text-align:center;flex:none">' +
      '<div style="font-size:40px;font-weight:800;line-height:1;letter-spacing:-.04em">' + f.total + '</div>' +
      '<div class="tiny muted">총운</div>' +
      '</div></div>' +
      '<p class="small" style="margin:12px 0 0;color:#E9E3FF;line-height:1.75">' + ui.escapeHtml(f.message) + '</p>' +
      '<div class="mt16" style="display:grid;gap:9px">' +
      gauge('애정', f.love) + gauge('일·커리어', f.work) + gauge('금전', f.money) + gauge('건강', f.health) +
      '</div>' +
      '</div>' +

      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:10px"><h2 style="font-size:14.5px">행운 포인트</h2></div>' +
      '<div class="row wrap" style="gap:8px">' +
      '<span class="tag" style="padding:6px 12px;font-size:11.5px">숫자 <b style="color:#fff">' + f.luck.number + '</b></span>' +
      '<span class="tag" style="padding:6px 12px;font-size:11.5px">' + f.luck.color + ' <b style="color:' + f.luck.colorHex + '">■</b></span>' +
      '<span class="tag" style="padding:6px 12px;font-size:11.5px">' + f.luck.timeBranch + ' ' + f.luck.timeRange + '</span>' +
      '</div>' +
      '<p class="tiny muted" style="margin:10px 0 0">오늘 천간 ' + f.ganji.stemElem + '·지지 ' + f.ganji.branchElem +
      ' · 당신의 일간과 ' + ({ 상생: '상생', 피생: '피생', 비화: '비화', 상극: '상극', 피극: '피극' }[f.relation]) +
      ' 관계(' + f.tenGod + ')</p>' +
      '</div>' +

      '<section class="section"><div class="section-head"><h2>내 사주팔자</h2><a href="saju.html">정통 리포트 →</a></div>' +
      '<div class="card">' + pillars +
      '<div class="row between mt12 tiny muted"><span>일간 ' + saju.dayMaster.name + '(' + saju.dayMaster.hanja + ') ' + saju.dayMaster.element + '</span><span>' + saju.strength + '</span></div>' +
      '</div></section>' +

      '<section class="section"><div class="section-head"><h2>오늘 궁합 좋은 아이돌 TOP 3</h2><a href="idols.html">전체 →</a></div>' +
      '<div id="top3" class="list"></div></section>' +

      '<section class="section" id="year-section"></section>' +

      '<a class="btn primary block mt24" href="premium.html">정통 사주 리포트 열기 →</a>';

    renderTop3(saju);
    renderYear(saju);
  }

  function gauge(label, v) {
    return '<div class="gauge"><span class="muted">' + label + '</span><div class="bar"><i style="width:' + v + '%"></i></div><b>' + v + '</b></div>';
  }

  function pillarTable(saju) {
    var labels = { year: '년주', month: '월주', day: '일주', hour: '시주' };
    return '<div class="pillar-table">' + ['year', 'month', 'day', 'hour'].map(function (k) {
      var c = saju.chars.filter(function (x) { return x.pillar === k; })[0];
      if (!c) return '<div class="pillar-col empty"><h5>' + labels[k] + '</h5><span class="pillar-char">—</span><span class="pillar-hanja">시간 모름</span></div>';
      var color = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.stemElem)];
      return '<div class="pillar-col"><h5>' + labels[k] + '</h5>' +
        '<span class="pillar-char" style="color:' + color + '">' + c.stemName + c.branchName + '</span>' +
        '<span class="pillar-hanja">' + c.stemHanja + c.branchHanja + '</span>' +
        '<span class="el">' + c.stemElem + '·' + c.branchElem + '</span></div>';
    }).join('') + '</div>' +
      '<div class="ohaeng mt16">' + SJ.ELEMENTS.map(function (e, i) {
        var max = Math.max.apply(null, saju.counts) || 1;
        return '<div class="ohaeng-row"><span>' + e + '</span><div class="ohaeng-bar"><i style="width:' + (saju.counts[i] / max * 100) + '%;background:' + SJ.ELEM_HEX[i] + '"></i></div><b class="tiny">' + saju.counts[i] + '</b></div>';
      }).join('') + '</div>';
  }

  function renderTop3(saju) {
    var host = document.getElementById('top3');
    KPF.data.load().then(function (D) {
      var scored = D.members.map(function (m) {
        var isj = U.idolSaju(m);
        if (!isj) return null;
        return { m: m, c: SJ.compatibility(saju, isj, today) };
      }).filter(Boolean).sort(function (a, b) { return b.c.total - a.c.total; }).slice(0, 3);

      host.innerHTML = scored.map(function (x) {
        var g = D.groupMap[x.m.group] || {};
        return '<a class="list-row" href="match.html?id=' + x.m.id + '">' +
          ui.avatar({ name: x.m.name, groupId: g.name || x.m.group }, 40) +
          '<div class="grow"><div class="t">' + ui.escapeHtml(x.m.name) + '</div>' +
          '<div class="d">' + ui.escapeHtml(g.name || '') + ' · ' + x.c.relation + '</div></div>' +
          '<div class="r" style="color:var(--pink-2);font-weight:800;font-size:16px">' + x.c.total + '점</div>' +
          '</a>';
      }).join('');
    });
  }

  function renderYear(saju) {
    var host = document.getElementById('year-section');
    var yf = SJ.yearFortune(saju, today);
    var mf = SJ.monthFortune(saju, today);
    var unlocked = S.hasEntitlement('saju');
    host.innerHTML = '<div class="section-head"><h2>' + today.y + '년 운세</h2><span class="tiny muted">' + (unlocked ? '열람 가능' : '프리미엄') + '</span></div>' +
      '<div class="card">' +
      '<div class="row between"><b style="font-size:14px">' + yf.ganji.name + '년 · ' + yf.tenGod + '</b>' +
      '<span style="font-size:20px;font-weight:800;color:var(--pink-2)">' + yf.score + '</span></div>' +
      (unlocked
        ? '<p class="small mt8" style="margin:8px 0 0;line-height:1.75;color:#E9E3FF">' + ui.escapeHtml(yf.summary) + '</p>' +
        '<p class="small mt8" style="margin:8px 0 0;line-height:1.75">' + ui.escapeHtml(mf.summary) + '</p>'
        : '<p class="small muted mt8" style="margin:8px 0 12px">올해·이번 달 기운과 월별 흐름은 정통 사주 리포트에서 확인할 수 있습니다.</p>' + ui.lockBox('올해운세 · 월간 리포트', '세운·월운과 십신 분석을 함께 봅니다.', 'saju', '리포트 열기')) +
      '</div>';
  }

  render();
})();
