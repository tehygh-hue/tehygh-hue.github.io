/* 정통 사주 리포트 — 사주팔자·십신·용신·신살·대운·연애/재물/직장/결혼/인연운 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I = KPF.i18n;
  ui.boot('my');
  function T(k, v, ko) { return I ? I.tr(k, v, ko) : ko; }
  function esc(x) { return ui.escapeHtml(x); }
  function isKo() { try { return !I || !I.current || I.current() === 'ko'; } catch (e) { return true; } }

  var root = document.getElementById('saju-root');
  var today = SJ.todayParts();
  function LABELS(k) {
    var ko = { year: '년주', month: '월주', day: '일주', hour: '시주' };
    return T('dyn.pillarLong.' + k, null, ko[k] || k);
  }

  var TEN_GOD_GROUP = {
    '비견': '자기', '겁재': '자기', '식신': '표현', '상관': '표현', '편재': '재물',
    '정재': '재물', '편관': '사회', '정관': '사회', '편인': '학습', '정인': '학습'
  };

  function render() {
    SJ.setTextOverride(S.sajuTexts ? S.sajuTexts() : null);
    var saju = U.saju();
    if (!saju) {
      root.innerHTML = '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + esc(T('dyn.saju.title', null, '정통 사주 리포트')) + '</h1>' +
        '<p class="small muted" style="margin:0 0 16px">' + esc(T('dyn.saju.needBirth', null, '생년월일과 태어난 시간으로 사주 네 기둥을 세웁니다. 어려운 용어는 접어 두고 쉬운 말로 먼저 보여 드려요.')) + '</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: T('dyn.saju.cta', null, '사주 보기') });
      return;
    }

    var unlocked = S.isPremium() || S.hasEntitlement('saju');
    var b = U.birth();
    var lunarLine = saju.lunar ? T('dyn.saju.lunarLine', {
      lunar: saju.lunar.year + '.' + saju.lunar.month + '.' + saju.lunar.day,
      leap: saju.lunar.leap ? ' ' + T('dyn.saju.leap', null, '윤달') : '',
      solar: saju.input.solar.y + '.' + saju.input.solar.m + '.' + saju.input.solar.d
    }, '음력 ' + saju.lunar.year + '.' + saju.lunar.month + '.' + saju.lunar.day + (saju.lunar.leap ? ' (윤달)' : '') + ' → 양력 ' + saju.input.solar.y + '.' + saju.input.solar.m + '.' + saju.input.solar.d) : null;
    var y = saju.yongsin;

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + esc(T('dyn.saju.title', null, '정통 사주 리포트')) + '</h1>' +
      '<span class="tiny muted">' + esc(unlocked ? T('dyn.saju.premiumOpen', null, 'PREMIUM 열람') : T('dyn.saju.freePreview', null, '무료 미리보기')) + '</span>' +
      '</div>' +

      (saju.warnings && saju.warnings.length ? '<div class="notice warn">⚠️<div>' +
        saju.warnings.map(function (w) { return ui.escapeHtml(w); }).join('<br>') + '</div></div>' : '') +

      '<div class="card mt12">' +
      '<div class="row between" style="margin-bottom:12px">' +
      '<div><div class="tiny muted">' + ui.escapeHtml(U.birthLabel(b)) + '</div>' +
      '<h2 style="margin:3px 0 0;font-size:16px">' + esc(T('dyn.saju.cardTitle', {
        el: SJ.elT(saju.dayMaster.element),
        zodiac: isKo() ? saju.zodiac + '띠' : ''
      }, saju.dayMaster.element + ' 기운 · ' + saju.zodiac + '띠')) + ' <span class="tiny muted">(' + ui.term('일간', isKo() ? '나의 기본 타입' : T('fortune.typeLabel', null, 'Base type')) + ')</span></h2></div>' +
      '<button class="btn sm ghost" id="edit-birth">' + esc(T('dyn.edit', null, '수정')) + '</button>' +
      '</div>' +
      pillarTable(saju) +
      (lunarLine ? '<p class="tiny muted mt8">' + esc(lunarLine) + ' · ' + esc(T('dyn.saju.trueSolar', { v: saju.input.trueSolar ? T('dyn.saju.adjusted', null, '보정') : T('dyn.saju.notAdjusted', null, '미보정') }, '진태양시 ' + (saju.input.trueSolar ? '보정' : '미보정'))) + ' · ' + esc(T(saju.input.jasi === 'jo' ? 'dyn.saju.jasiJo' : 'dyn.saju.jasiYa', null, saju.input.jasi === 'jo' ? '조자시' : '야자시')) + '</p>' : '') +
      '<div class="row between mt12 tiny muted"><span>' + esc(SJ.strengthText(saju.strength)) + ' (' + saju.strengthRatio + '%)</span>' +
      '<span>' + esc(saju.lack.length ? T('dyn.lackPre', { list: saju.lack.map(SJ.elT).join('·') }, '부족한 기운: ' + saju.lack.join('·')) : T('dyn.lackBalanced', null, '다섯 기운이 고른 편')) + '</span></div>' +
      '</div>' +

      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">' + esc(T('dyn.saju.elementChart', null, '다섯 기운의 분포')) + '</h2><span class="tiny muted">' + esc(T('dyn.saju.elementList', null, '나무·불·흙·쇠·물')) + '</span></div>' +
      elementChart(saju) + '</div>' +

      '<div class="card mt12" style="border-color:rgba(251,191,36,.35)">' +
      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">' + esc(T('dyn.saju.yongsinKicker', null, '나에게 필요한 기운')) + ' · ' + esc(T('dyn.saju.freeTag', null, '무료')) + '</div>' +
      '<div class="row between mt8"><b style="font-size:16px">' + esc(SJ.elT(y.element)) + ' <span style="color:' + y.hex + '">■</span></b>' +
      '<span class="tiny muted">' + esc(T('dyn.saju.helpEnergy', { h: SJ.elT(y.heeshin), g: SJ.elT(y.gishin) }, '도움 기운 ' + y.heeshin + ' · 피하면 좋은 기운 ' + y.gishin)) + '</span></div>' +
      '<p class="small" style="margin:8px 0 0;line-height:1.75">' + ui.escapeHtml(y.reason) + '</p>' +
      '<p class="tiny muted" style="margin:8px 0 0">' + esc(T('dyn.saju.origNote', null, '원래 쓰는 말(용신·인성·식상)은 리포트의 ‘왜 그럴까?’와 툴팁에서 볼 수 있어요.')) + '</p>' +
      '</div>' +

      '<div class="card mt12"><div class="card-head"><h2 style="font-size:14.5px">' + esc(T('dyn.saju.sinsalTitle', null, '특별한 별 · 기운의 합')) + '</h2></div>' +
      (saju.sinsal.length ? saju.sinsal.map(function (s) {
        return '<div class="kv"><span>' + esc(SJ.sinsalName(s.key)) + ' <span class="tiny muted">' + esc(isKo() ? s.where.join(', ') : (s.whereHanja || s.where).map(function (w, i) { return whereT(w).replace(/^(YP|MP|DP|HP)/, function (m) { return T('dyn.pillarLong.' + ({ YP: 'year', MP: 'month', DP: 'day', HP: 'hour' }[m]), null, m); }); }).join(', ')) + '</span></span><b class="tiny">' + ui.escapeHtml(s.hanja) + '</b></div>';
      }).join('') : '<p class="small muted" style="margin:0">' + esc(T('dyn.saju.noSinsal', null, '두드러진 신살이 없습니다. 담백한 인연형입니다.')) + '</p>') +
      (saju.cheonganHaps.length ? '<div class="divider"></div>' + saju.cheonganHaps.map(function (h) {
        return '<div class="kv"><span>' + esc(isKo() ? h.name : String(h.name).replace(/^[^(]*\(/, '').replace(/\)$/, '')) + '</span><b class="tiny muted">' + esc(isKo() ? h.between : String(h.name).replace(/^[^(]*\(/, '').replace(/\)$/, '')) + '</b></div>';
      }).join('') : '') +
      '</div>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + esc(T('dyn.saju.tenGodTitle', null, '기운의 이름 분석')) + '</h2><span class="tiny muted">' + esc(unlocked ? T('dyn.openable', null, '열람 가능') : T('dyn.saju.betaStars', null, '베타 · 별로 열람')) + '</span></div>' +
      (unlocked ? tenGodSection(saju) : '<div class="card">' +
        '<div class="tagrow">' + Object.keys(saju.tenGodCounts).map(function (k) {
          return '<span class="tag">' + esc(SJ.godName(k)) + ' ' + saju.tenGodCounts[k] + '</span>';
        }).join('') + '</div>' +
        '<p class="small muted" style="margin:12px 0">' + esc(T('dyn.saju.tenGodLockedNote', null, '내 사주에 들어온 기운의 분포입니다. 각 기운의 작용과 보완점은 리포트에서 풀어 드립니다.')) + '</p>' +
        ui.lockBox(T('dyn.lockTenGodTitle', null, '기운의 이름 · 올해 흐름 전체'), T('dyn.lockTenGodBody', null, '기운 해석, 나의 강약, 올해 운세, 12개월 흐름을 한 번에 열람합니다.'), 'saju', T('dyn.lockTenGodCta', null, '별로 열람하기')) +
        '</div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + esc(T('dyn.saju.fiveTitle', null, '운세 5종')) + '</h2><span class="tiny muted">' + esc(unlocked ? T('dyn.openable', null, '열람 가능') : T('common.premium', null, '프리미엄')) + '</span></div>' +
      (unlocked ? sectionList(saju) : '<div class="card tight"><p class="small muted" style="margin:0 0 10px">' + esc(T('dyn.saju.fiveLockNote', null, '연애운·재물운·직장운·결혼운·인연운과 10년 단위 큰 흐름은 리포트에 포함됩니다.')) + '</p>' +
        ui.lockBox(T('dyn.lockFiveTitle', null, '운세 5종 + 큰 흐름'), T('dyn.lockFiveBody', null, '나에게 필요한 기운과 특별한 별을 근거로 계산한 5개 운세와 10년 단위 흐름 8개.'), 'saju', T('dyn.lockFiveCta', null, '리포트 열람하기')) + '</div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + esc(T('dyn.saju.daeunTitle', null, '10년 단위 큰 흐름')) + '</h2><span class="tiny muted">' + esc(T('dyn.saju.daeunCount', null, '10년 단위 8개')) + '</span></div>' +
      (unlocked ? daeunTable(saju) : '<div class="card tight"><p class="small muted" style="margin:0">' + esc(T('dyn.saju.daeunLocked', null, '10년 단위 큰 흐름은 리포트 열람 시 확인할 수 있습니다.')) + '</p></div>') +
      '</section>' +

      '<section class="section">' +
      '<div class="section-head"><h2>' + esc(T('dyn.yearFlow', { y: today.y }, today.y + '년 흐름')) + '</h2></div>' +
      (unlocked ? yearSection(saju) : '<div class="card tight"><p class="small muted" style="margin:0">' + esc(T('dyn.saju.yearLocked', null, '올해 세운과 월별 흐름은 리포트 열람 시 확인할 수 있습니다.')) + '</p></div>') +
      '</section>' +

      '<div class="row mt24" style="gap:10px">' +
      '<a class="btn primary grow" href="premium.html?plan=saju">' + esc(unlocked ? T('dyn.saju.myPerm', null, '내 권한 보기') : T('dyn.saju.openReport', null, '별로 리포트 열람')) + '</a>' +
      '<a class="btn grow ghost" href="fortune.html">' + esc(T('dyn.saju.goFortune', null, '오늘 운세 →')) + '</a>' +
      '</div>';

    document.getElementById('edit-birth').addEventListener('click', function () {
      ui.modal({
        title: T('dyn.saju.editBirth', null, '생년월일 수정'),
        body: '<div id="mb"></div>',
        onMount: function (w) {
          U.birthForm(w.querySelector('#mb'), { onDone: function () { ui.closeModal(); render(); } });
        }
      });
    });
  }

  /* 신살 위치 문구('년주 갑') — 다른 언어에서는 기둥 이름만 바꿉니다 */
  var PILLAR_KO = { '년주': 'year', '월주': 'month', '일주': 'day', '시주': 'hour' };
  function whereT(w) {
    if (isKo()) return w;
    return String(w).replace(/^(년주|월주|일주|시주)/, function (m) { return T('dyn.pillarLong.' + PILLAR_KO[m], null, m); });
  }

  function pillarTable(saju) {
    return '<div class="pillar-table">' + ['hour', 'day', 'month', 'year'].map(function (k) {
      var c = saju.chars.filter(function (x) { return x.pillar === k; })[0];
      if (!c) return '<div class="pillar-col empty"><h5>' + LABELS(k) + '</h5><span class="pillar-char">—</span><span class="pillar-hanja">' + esc(T('dyn.pillar.unknown', null, '시간 모름')) + '</span></div>';
      var color = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.stemElem)];
      var bcolor = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.branchElem)];
      var ko = isKo();
      return '<div class="pillar-col"><h5>' + LABELS(k) + '</h5>' +
        '<span class="pillar-char" style="color:' + color + '">' + esc(ko ? c.stemName : c.stemHanja) + '</span>' +
        '<span class="pillar-char" style="color:' + bcolor + ';margin-top:-2px">' + esc(ko ? c.branchName : c.branchHanja) + '</span>' +
        '<span class="pillar-hanja">' + (ko ? c.stemElem + '·' + c.branchElem : '') + '</span></div>';
    }).join('') + '</div>';
  }

  function elementChart(saju) {
    var max = Math.max.apply(null, saju.counts) || 1;
    return '<div class="ohaeng">' + SJ.ELEMENTS.map(function (e, i) {
      return '<div class="ohaeng-row"><span>' + esc(SJ.elT(e)) + '</span>' +
        '<div class="ohaeng-bar"><i style="width:' + (saju.counts[i] / max * 100) + '%;background:' + SJ.ELEM_HEX[i] + '"></i></div>' +
        '<b class="tiny">' + saju.counts[i] + '</b></div>';
    }).join('') + '</div>' +
      '<p class="tiny muted mt8">' + esc(elementAdvice(saju)) + '</p>';
  }

  function elementAdvice(saju) {
    var dayElem = saju.dayMaster.element;
    var lacking = saju.lack.length ? saju.lack : [SJ.ELEMENTS[(saju.counts.indexOf(Math.min.apply(null, saju.counts)))]];
    var el = SJ.elT(dayElem);
    return (lacking.length
      ? T('dyn.saju.elemLack', { el: el, list: lacking.map(SJ.elT).join('·') }, '나의 기본 타입은 ' + dayElem + ' 기운이에요. 부족한 ' + lacking.join('·') + ' 기운을 채우는 색과 공간이 도움이 됩니다.')
      : T('dyn.saju.elemEven', { el: el }, '나의 기본 타입은 ' + dayElem + ' 기운이에요. 다섯 기운이 고르게 퍼져 있어 균형이 좋습니다.'));
  }

  function tenGodSection(saju) {
    var counts = saju.tenGodCounts;
    var keys = Object.keys(counts);
    var max = Math.max.apply(null, keys.map(function (k) { return counts[k]; })) || 1;
    var strongest = keys.slice().sort(function (a, b) { return counts[b] - counts[a]; })[0] || '비견';
    return '<div class="card tight">' +
      saju.tenGods.map(function (t) {
        return '<div class="kv"><span>' + esc(LABELS(t.pillar)) + ' ' + esc(isKo() ? t.target : t.targetHanja || t.target) + '</span><b>' + esc(SJ.godName(t.name)) + '</b></div>';
      }).join('') +
      '<div class="divider"></div>' +
      '<div style="display:grid;gap:8px">' + keys.map(function (k) {
        return '<div class="gauge"><span class="muted">' + esc(SJ.godName(k)) + '</span><div class="bar"><i style="width:' + (counts[k] / max * 100) + '%"></i></div><b>' + counts[k] + '</b></div>';
      }).join('') + '</div>' +
      '<p class="small mt12" style="line-height:1.75;margin:12px 0 0">' + T('dyn.saju.strongest', {
        god: SJ.godName(strongest), group: T('dyn.group.' + (TEN_GOD_GROUP[strongest] || 'self'), null, TEN_GOD_GROUP[strongest] || ''), desc: SJ.godDesc(strongest)
      }, '가장 강한 십신은 ' + strongest + '(' + (TEN_GOD_GROUP[strongest] || '') + ' 기운)입니다. ' + SJ.TEN_GODS[strongest].desc) + '</p>' +
      '<p class="small muted mt8" style="line-height:1.7">' + reactionAdvice(saju) + '</p>' +
      '</div>';
  }

  var REACTION = {
    목: { key: 'wood', ko: '목(木)은 뻗어 나가는 기운입니다. 계획을 세우고 시작하는 일에서 강점이 나옵니다.' },
    화: { key: 'fire', ko: '화(火)는 드러내는 기운입니다. 표현하고 알리는 일에서 성과가 나옵니다.' },
    토: { key: 'earth', ko: '토(土)는 담아 두는 기운입니다. 중간에서 조율하고 기반을 다지는 일이 맞습니다.' },
    금: { key: 'metal', ko: '금(金)은 끊고 정리하는 기운입니다. 규칙과 정확성이 필요한 일에서 인정받습니다.' },
    수: { key: 'water', ko: '수(水)는 흐르고 스며드는 기운입니다. 흐름을 읽고 연결하는 일에서 빛납니다.' }
  };
  function reactionAdvice(saju) {
    var d = REACTION[saju.dayMaster.element] || REACTION['토'];
    return T('dyn.saju.reaction.' + d.key, { strength: SJ.strengthText(saju.strength) },
      d.ko + ' 지금은 ' + saju.strength + '이라, 이 기운을 밀어붙일지 눌러 줄지가 운의 방향을 바꿉니다.');
  }

  function sectionList(saju) {
    return saju.sections.filter(function (s) { return s.key !== 'daeun'; }).map(function (s) {
      return '<div class="card tight mt12">' +
        '<div class="row between"><b style="font-size:14px">' + ui.escapeHtml(s.title) + '</b>' +
        (s.score !== null && s.score !== undefined ? '<span class="score-pill">' + esc(T('dyn.score', { n: s.score }, s.score + '점')) + '</span>' : '') + '</div>' +
        '<p class="small" style="margin:8px 0 0;line-height:1.8">' + ui.escapeHtml(s.body) + '</p>' +
        '</div>';
    }).join('');
  }

  function daeunTable(saju) {
    var narr = (saju.sections.filter(function (x) { return x.key === 'daeun'; })[0] || {}).body || '';
    /* 언어 전환·사전 로드 시점과 무관하게 대운 문장을 그 자리에서 다시 만듭니다. */
    try {
      if (saju.daeun && saju.daeun.list && saju.daeun.list.length) {
        var _best = saju.daeun.list.slice().sort(function (a, b) { return b.score - a.score; })[0];
        var _isKo = (I && I.current ? I.current() : 'ko') === 'ko';
        narr = T('saju.sec.daeun.body', {
          dir: saju.daeun.forward ? T('saju.sec.daeun.forward', null, '순행(順行)') : T('saju.sec.daeun.backward', null, '역행(逆行)'),
          start: saju.daeun.startAge, a: _best.age, b: _best.ageEnd,
          ganji: _isKo ? _best.ganji : (_best.ganjiHanja || _best.hanja || _best.ganji),
          god: SJ.godName(_best.tenGod)
        }, narr);
      }
    } catch (e) { }
    return '<div class="card tight"><p class="small" style="margin:0 0 10px;line-height:1.75">' + ui.escapeHtml(narr) + '</p>' +
      '<p class="tiny muted" style="margin:0 0 8px">' +
      esc(T('dyn.saju.daeunLine', {
        dir: saju.daeun.forward ? T('dyn.saju.forward', null, '순행') : T('dyn.saju.backward', null, '역행'),
        age: saju.daeun.startAge, b: (saju.daeun.boundary ? T('term.' + saju.daeun.boundary, null, saju.daeun.boundary) : '-')
      }, (saju.daeun.forward ? '순행' : '역행') + ' · 만 ' + saju.daeun.startAge + '세 시작 · 기준 절기 ' + (saju.daeun.boundary || '-'))) + '</p>' +
      '<div class="daeun-grid">' + saju.daeun.list.map(function (d) {
        return '<div class="daeun-item"><span class="tiny muted">' + esc(T('dyn.saju.ageRange', { a: d.age, b: d.ageEnd }, d.age + '~' + d.ageEnd + '세')) + '</span>' +
          '<b>' + esc(isKo() ? d.ganji : d.ganjiHanja || d.ganji) + '</b><span class="tiny">' + esc(SJ.godName(d.tenGod)) + ' · ' + esc(T('dyn.score', { n: d.score }, d.score + '점')) + '</span></div>';
      }).join('') + '</div></div>';
  }

  function yearSection(saju) {
    var yf = SJ.yearFortune(saju, today);
    var rows = [];
    for (var m = 1; m <= 12; m++) {
      var p = { y: today.y, m: m, d: 15, date: new Date(Date.UTC(today.y, m - 1, 15)) };
      var mf = SJ.monthFortune(saju, p);
      rows.push({ m: m, god: mf.tenGod, ganji: mf.ganji.name, ganjiHanja: mf.ganji.hanja, text: SJ.godName(mf.tenGod) });
    }
    return '<div class="card tight">' +
      '<div class="row between"><b>' + esc(T('dyn.saju.yearGanji', { ganji: isKo() ? yf.ganji.name : (yf.ganji.hanja || yf.ganji.name), god: SJ.godName(yf.tenGod) }, yf.ganji.name + '년 · ' + yf.tenGod)) + '</b>' +
      '<span style="font-size:20px;font-weight:800;color:var(--pink-2)">' + yf.score + '</span></div>' +
      '<p class="small mt8" style="line-height:1.75;margin:8px 0 0">' + ui.escapeHtml(yf.summary) + '</p>' +
      '<div class="divider"></div>' +
      '<table class="data"><thead><tr><th>' + esc(T('dyn.saju.colMonth', null, '월')) + '</th><th>' + esc(T('dyn.saju.colGanji', null, '간지')) + '</th><th>' + esc(T('dyn.saju.colGod', null, '십신')) + '</th><th>' + esc(T('dyn.saju.colFlow', null, '흐름')) + '</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + esc(T('dyn.saju.monthFmt', { m: r.m }, r.m + '월')) + '</td><td>' + esc(isKo() ? r.ganji : (r.ganjiHanja || r.ganji)) + '</td><td>' + esc(SJ.godName(r.god)) + '</td><td class="muted">' + esc(SJ.godName(r.god)) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  function boot() {
    if (I && I.ready) I.ready().then(render).catch(render);
    else render();
  }
  document.addEventListener('kpf:lang', function () { render(); });
  boot();
})();
