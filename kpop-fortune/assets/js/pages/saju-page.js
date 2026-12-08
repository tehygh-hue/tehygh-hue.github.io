/* 정통 사주 리포트 — 사주팔자·십신·용신·신살·대운·연애/재물/직장/결혼/인연운 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user;
  ui.boot('my');

  var root = document.getElementById('saju-root');
  var today = SJ.todayParts();
  var LABELS = { year: '년주', month: '월주', day: '일주', hour: '시주' };

  var TEN_GOD_GROUP = {
    '비견': '자기', '겁재': '자기', '식신': '표현', '상관': '표현', '편재': '재물',
    '정재': '재물', '편관': '사회', '정관': '사회', '편인': '학습', '정인': '학습'
  };

  function render() {
    SJ.setTextOverride(S.sajuTexts ? S.sajuTexts() : null);
    var saju = U.saju();
    if (!saju) {
      root.innerHTML = '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">정통 사주 리포트</h1>' +
        '<p class="small muted" style="margin:0 0 16px">생년월일과 태어난 시간으로 사주 네 기둥을 세웁니다. 어려운 용어는 접어 두고 쉬운 말로 먼저 보여 드려요.</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: '사주 보기' });
      return;
    }

    var unlocked = S.isPremium() || S.hasEntitlement('saju');
    var b = U.birth();
    var lunarLine = saju.lunar ? ('음력 ' + saju.lunar.year + '.' + saju.lunar.month + '.' + saju.lunar.day + (saju.lunar.leap ? ' (윤달)' : '') + ' → 양력 ' + saju.input.solar.y + '.' + saju.input.solar.m + '.' + saju.input.solar.d) : null;
    var y = saju.yongsin;

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">정통 사주 리포트</h1>' +
      '<span class="tiny muted">' + (unlocked ? 'PREMIUM 열람' : '무료 미리보기') + '</span>' +
      '</div>' +

      (saju.warnings && saju.warnings.length ? '<div class="notice warn">⚠️<div>' +
        saju.warnings.map(function (w) { return ui.escapeHtml(w); }).join('<br>') + '</div></div>' : '') +

      '<div class="card mt12">' +
      '<div class="row between" style="margin-bottom:12px">' +
      '<div><div class="tiny muted">' + ui.escapeHtml(U.birthLabel(b)) + '</div>' +
      '<h2 style="margin:3px 0 0;font-size:16px">' + saju.dayMaster.element + ' 기운 · ' + saju.zodiac + '띠 <span class="tiny muted">(' + ui.term('일간', '나의 기본 타입') + ')</span></h2></div>' +
      '<button class="btn sm ghost" id="edit-birth">수정</button>' +
      '</div>' +
      pillarTable(saju) +
      (lunarLine ? '<p class="tiny muted mt8">' + lunarLine + ' · 진태양시 ' + (saju.input.trueSolar ? '보정' : '미보정') + ' · ' + (saju.input.jasi === 'jo' ? '조자시' : '야자시') + '</p>' : '') +
      '<div class="row between mt12 tiny muted"><span>' + saju.strength + ' (' + saju.strengthRatio + '%)</span>' +
      '<span>' + (saju.lack.length ? '부족한 기운: ' + saju.lack.join('·') : '다섯 기운이 고른 편') + '</span></div>' +
      '</div>' +

      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">다섯 기운의 분포</h2><span class="tiny muted">나무·불·흙·쇠·물</span></div>' +
      elementChart(saju) + '</div>' +

      '<div class="card mt12" style="border-color:rgba(251,191,36,.35)">' +
      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">' + ui.term('용신', '나에게 필요한 기운') + ' · 무료</div>' +
      '<div class="row between mt8"><b style="font-size:16px">' + y.element + ' <span style="color:' + y.hex + '">■</span></b>' +
      '<span class="tiny muted">도움 기운 ' + y.heeshin + ' · 피하면 좋은 기운 ' + y.gishin + '</span></div>' +
      '<p class="small" style="margin:8px 0 0;line-height:1.75">' + ui.escapeHtml(y.reason) + '</p>' +
      '<p class="tiny muted" style="margin:8px 0 0">원래 쓰는 말(용신·인성·식상)은 리포트의 ‘왜 그럴까?’와 툴팁에서 볼 수 있어요.</p>' +
      '</div>' +

      '<div class="card mt12"><div class="card-head"><h2 style="font-size:14.5px">' + ui.term('신살', '특별한 별') + ' · 기운의 합</h2></div>' +
      (saju.sinsal.length ? saju.sinsal.map(function (s) {
        return '<div class="kv"><span>' + s.name + ' <span class="tiny muted">' + s.where.join(', ') + '</span></span><b class="tiny">' + ui.escapeHtml(s.hanja) + '</b></div>';
      }).join('') : '<p class="small muted" style="margin:0">두드러진 신살이 없습니다. 담백한 인연형입니다.</p>') +
      (saju.cheonganHaps.length ? '<div class="divider"></div>' + saju.cheonganHaps.map(function (h) {
        return '<div class="kv"><span>' + h.name + '</span><b class="tiny muted">' + h.between + '</b></div>';
      }).join('') : '') +
      '</div>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.term('십신', '기운의 이름') + ' 분석</h2><span class="tiny muted">' + (unlocked ? '열람 가능' : '베타 · 별로 열람') + '</span></div>' +
      (unlocked ? tenGodSection(saju) : '<div class="card">' +
        '<div class="tagrow">' + Object.keys(saju.tenGodCounts).map(function (k) {
          return '<span class="tag">' + k + ' ' + saju.tenGodCounts[k] + '</span>';
        }).join('') + '</div>' +
        '<p class="small muted" style="margin:12px 0">내 사주에 들어온 기운의 분포입니다. 각 기운의 작용과 보완점은 리포트에서 풀어 드립니다.</p>' +
        ui.lockBox('기운의 이름 · 올해 흐름 전체', '기운 해석, 나의 강약, 올해 운세, 12개월 흐름을 한 번에 열람합니다.', 'saju', '별로 열람하기') +
        '</div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>운세 5종</h2><span class="tiny muted">' + (unlocked ? '열람 가능' : '프리미엄') + '</span></div>' +
      (unlocked ? sectionList(saju) : '<div class="card tight"><p class="small muted" style="margin:0 0 10px">연애운·재물운·직장운·결혼운·인연운과 10년 단위 큰 흐름은 리포트에 포함됩니다.</p>' +
        ui.lockBox('운세 5종 + 큰 흐름', '나에게 필요한 기운과 특별한 별을 근거로 계산한 5개 운세와 10년 단위 흐름 8개.', 'saju', '리포트 열람하기') + '</div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + ui.term('대운', '10년 단위 큰 흐름') + '</h2><span class="tiny muted">10년 단위 8개</span></div>' +
      (unlocked ? daeunTable(saju) : '<div class="card tight"><p class="small muted" style="margin:0">10년 단위 큰 흐름은 리포트 열람 시 확인할 수 있습니다.</p></div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + today.y + '년 흐름</h2></div>' +
      (unlocked ? yearSection(saju) : '<div class="card tight"><p class="small muted" style="margin:0">올해 세운과 월별 흐름은 리포트 열람 시 확인할 수 있습니다.</p></div>') +
      '</section>' +

      '<div class="row mt24" style="gap:10px">' +
      '<a class="btn primary grow" href="premium.html?plan=saju">' + (unlocked ? '내 권한 보기' : '별로 리포트 열람') + '</a>' +
      '<a class="btn grow ghost" href="fortune.html">오늘 운세 →</a>' +
      '</div>';

    document.getElementById('edit-birth').addEventListener('click', function () {
      ui.modal({
        title: '생년월일 수정',
        body: '<div id="mb"></div>',
        onMount: function (w) {
          U.birthForm(w.querySelector('#mb'), { onDone: function () { ui.closeModal(); render(); } });
        }
      });
    });
  }

  function pillarTable(saju) {
    return '<div class="pillar-table">' + ['hour', 'day', 'month', 'year'].map(function (k) {
      var c = saju.chars.filter(function (x) { return x.pillar === k; })[0];
      if (!c) return '<div class="pillar-col empty"><h5>' + LABELS[k] + '</h5><span class="pillar-char">—</span><span class="pillar-hanja">시간 모름</span></div>';
      var color = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.stemElem)];
      var bcolor = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.branchElem)];
      return '<div class="pillar-col"><h5>' + LABELS[k] + '</h5>' +
        '<span class="pillar-char" style="color:' + color + '">' + c.stemName + '</span>' +
        '<span class="pillar-char" style="color:' + bcolor + ';margin-top:-2px">' + c.branchName + '</span>' +
        '<span class="pillar-hanja">' + c.stemHanja + c.branchHanja + '</span></div>';
    }).join('') + '</div>';
  }

  function elementChart(saju) {
    var max = Math.max.apply(null, saju.counts) || 1;
    return '<div class="ohaeng">' + SJ.ELEMENTS.map(function (e, i) {
      return '<div class="ohaeng-row"><span>' + e + '</span>' +
        '<div class="ohaeng-bar"><i style="width:' + (saju.counts[i] / max * 100) + '%;background:' + SJ.ELEM_HEX[i] + '"></i></div>' +
        '<b class="tiny">' + saju.counts[i] + '</b></div>';
    }).join('') + '</div>' +
      '<p class="tiny muted mt8">' + elementAdvice(saju) + '</p>';
  }

  function elementAdvice(saju) {
    var dayElem = saju.dayMaster.element;
    var lacking = saju.lack.length ? saju.lack : [SJ.ELEMENTS[(saju.counts.indexOf(Math.min.apply(null, saju.counts)))]];
    return '나의 기본 타입은 ' + dayElem + ' 기운이에요. ' +
      (lacking.length ? '부족한 ' + lacking.join('·') + ' 기운을 채우는 색과 공간이 도움이 됩니다.' : '다섯 기운이 고르게 퍼져 있어 균형이 좋습니다.');
  }

  function tenGodSection(saju) {
    var counts = saju.tenGodCounts;
    var keys = Object.keys(counts);
    var max = Math.max.apply(null, keys.map(function (k) { return counts[k]; })) || 1;
    var strongest = keys.slice().sort(function (a, b) { return counts[b] - counts[a]; })[0] || '비견';
    return '<div class="card tight">' +
      saju.tenGods.map(function (t) {
        return '<div class="kv"><span>' + LABELS[t.pillar] + ' ' + t.target + '</span><b>' + t.name + '</b></div>';
      }).join('') +
      '<div class="divider"></div>' +
      '<div style="display:grid;gap:8px">' + keys.map(function (k) {
        return '<div class="gauge"><span class="muted">' + k + '</span><div class="bar"><i style="width:' + (counts[k] / max * 100) + '%"></i></div><b>' + counts[k] + '</b></div>';
      }).join('') + '</div>' +
      '<p class="small mt12" style="line-height:1.75;margin:12px 0 0">가장 강한 십신은 <b>' + strongest + '</b>(' + (TEN_GOD_GROUP[strongest] || '') + ' 기운)입니다. ' +
      SJ.TEN_GODS[strongest].desc + '</p>' +
      '<p class="small muted mt8" style="line-height:1.7">' + reactionAdvice(saju) + '</p>' +
      '</div>';
  }

  function reactionAdvice(saju) {
    var d = saju.dayMaster.element;
    var map = {
      목: '목(木)은 뻗어 나가는 기운입니다. 계획을 세우고 시작하는 일에서 강점이 나옵니다.',
      화: '화(火)는 드러내는 기운입니다. 표현하고 알리는 일에서 성과가 나옵니다.',
      토: '토(土)는 담아 두는 기운입니다. 중간에서 조율하고 기반을 다지는 일이 맞습니다.',
      금: '금(金)은 끊고 정리하는 기운입니다. 규칙과 정확성이 필요한 일에서 인정받습니다.',
      수: '수(水)는 흐르고 스며드는 기운입니다. 흐름을 읽고 연결하는 일에서 빛납니다.'
    };
    return map[d] + ' 지금은 ' + saju.strength + '이라, 이 기운을 밀어붙일지 눌러 줄지가 운의 방향을 바꿉니다.';
  }

  function sectionList(saju) {
    return saju.sections.filter(function (s) { return s.key !== 'daeun'; }).map(function (s) {
      return '<div class="card tight mt12">' +
        '<div class="row between"><b style="font-size:14px">' + ui.escapeHtml(s.title) + '</b>' +
        (s.score !== null && s.score !== undefined ? '<span class="score-pill">' + s.score + '점</span>' : '') + '</div>' +
        '<p class="small" style="margin:8px 0 0;line-height:1.8">' + ui.escapeHtml(s.body) + '</p>' +
        '</div>';
    }).join('');
  }

  function daeunTable(saju) {
    var narr = (saju.sections.filter(function (x) { return x.key === 'daeun'; })[0] || {}).body || '';
    return '<div class="card tight"><p class="small" style="margin:0 0 10px;line-height:1.75">' + ui.escapeHtml(narr) + '</p>' +
      '<p class="tiny muted" style="margin:0 0 8px">' +
      (saju.daeun.forward ? '순행' : '역행') + ' · 만 ' + saju.daeun.startAge + '세 시작 · 기준 절기 ' + (saju.daeun.boundary || '-') + '</p>' +
      '<div class="daeun-grid">' + saju.daeun.list.map(function (d) {
        return '<div class="daeun-item"><span class="tiny muted">' + d.age + '~' + d.ageEnd + '세</span>' +
          '<b>' + d.ganji + '</b><span class="tiny">' + d.tenGod + ' · ' + d.score + '점</span></div>';
      }).join('') + '</div></div>';
  }

  function yearSection(saju) {
    var yf = SJ.yearFortune(saju, today);
    var rows = [];
    for (var m = 1; m <= 12; m++) {
      var p = { y: today.y, m: m, d: 15, date: new Date(Date.UTC(today.y, m - 1, 15)) };
      var mf = SJ.monthFortune(saju, p);
      rows.push({ m: m, god: mf.tenGod, ganji: mf.ganji.name, text: SJ.TEN_GODS[mf.tenGod].short });
    }
    return '<div class="card tight">' +
      '<div class="row between"><b>' + yf.ganji.name + '년 · ' + yf.tenGod + '</b>' +
      '<span style="font-size:20px;font-weight:800;color:var(--pink-2)">' + yf.score + '</span></div>' +
      '<p class="small mt8" style="line-height:1.75;margin:8px 0 0">' + ui.escapeHtml(yf.summary) + '</p>' +
      '<div class="divider"></div>' +
      '<table class="data"><thead><tr><th>월</th><th>간지</th><th>십신</th><th>흐름</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + r.m + '월</td><td>' + r.ganji + '</td><td>' + r.god + '</td><td class="muted">' + r.text + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  render();
})();
