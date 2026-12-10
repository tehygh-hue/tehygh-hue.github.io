/* 오늘의 운세 — ① 한 줄 요약 ② 오늘의 3가지 ③ 왜 그럴까? + 8개 카테고리 탭 (Phase 1) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I = KPF.i18n;
  var M = KPF.messages;
  ui.boot('home');

  var root = document.getElementById('fortune-root');
  var today = SJ.todayParts();
  var dateKey = SJ.isoDate(today);
  var weekday = ['일', '월', '화', '수', '목', '금', '토'][today.date.getDay()];
  var activeCat = 'total';
  var model = null;

  function t(k, vars) { return I ? I.t(k, vars) : k; }
  /* 사전에 없으면 코드의 한국어 원문 */
  function T(k, vars, ko) { return I ? I.tr(k, vars, ko) : ko; }
  function esc(s) { return ui.escapeHtml(s); }
  function isKo() { try { return !I || !I.current || I.current() === 'ko'; } catch (e) { return true; } }
  /* 오행·원소 이름을 현재 언어로 (타로 언어팩의 elem 사전 재사용) */
  function EL(x) {
    try { return KPF.messages && KPF.messages.elem ? KPF.messages.elem(x) : x; } catch (e) { return x; }
  }
  function fmtDay(parts) {
    if (isKo()) return parts.m + '월 ' + parts.d + '일 (' + weekday + ')';
    try { return I.fmtDate({ y: 2026, m: parts.m, d: parts.d }, { month: 'short', day: 'numeric', weekday: 'short' }); }
    catch (e) { return parts.m + '/' + parts.d; }
  }
  function flowLine(energyTerm, model) {
    var lv = M.levelOf(model.scores[activeCat]);
    var key = lv === 'good' ? 'fortune.flow.good' : lv === 'neutral' ? 'fortune.flow.ok' : 'fortune.flow.rest';
    var sentence = t(key, { energy: energyTerm });
    return sentence === key ? (energyTerm + ' meets your grain in a flow.') : sentence;
  }

  /* 신강/중화/신약 → 현재 언어 (내부 값은 한국어 그대로) */
  function strengthText(saju) {
    var v = String(saju.strength || '');
    var k = v.indexOf('신약') === 0 ? 'weak' : v.indexOf('신강') === 0 ? 'strong' : 'mid';
    return T('dyn.strength.' + k, null, saju.strength);
  }

  function sajuKey(saju) {
    return saju.pillars.day.stem + '|' + saju.pillars.day.branch + '|' + saju.pillars.year.branch + '|' + saju.dayMaster.elementIndex;
  }

  function scoreFor(f, cat, key) {
    var jitter = (SJ.hash(key + '|' + cat) % 13) - 6;
    var v;
    if (cat === 'total') v = f.total;
    else if (cat === 'love') v = f.love;
    else if (cat === 'work') v = f.work;
    else if (cat === 'money') v = f.money;
    else if (cat === 'health') v = f.health;
    else if (cat === 'study') v = Math.round((f.total + f.work) / 2 + jitter);
    else if (cat === 'social') v = Math.round((f.total + f.love) / 2 + jitter);
    else v = Math.round((f.total + f.love) / 2 + jitter + 3);
    return Math.max(38, Math.min(98, v));
  }

  function build(saju) {
    var f = SJ.fortune(saju, today);
    var key = sajuKey(saju);
    var recentIds = M.recent(dateKey).ids;
    var bias = KPF.data.member(S.favorites()[0] || '');
    var group = bias ? (KPF.data.group(bias.group) || {}) : {};
    var common = {
      dateKey: dateKey, sajuKey: key, god: f.tenGod,
      relation: f.relation, dayElement: saju.dayMaster.element,
      todayElement: f.ganji.stemElem, lucky: f.luck,
      biasName: bias ? KPF.data.dispName(bias) : T('dyn.biasFallback', null, '최애'), groupName: group.name || T('dyn.groupFallback', null, '최애 그룹'),
      recentIds: recentIds
    };
    var scores = {};
    M.CATS.forEach(function (cat) { scores[cat] = scoreFor(f, cat, key); });
    var items = {};
    var sharedHeadline = null;
    M.CATS.forEach(function (cat) {
      var opt = Object.assign({}, common, {
        cat: cat, score: scores[cat], level: M.levelOf(scores[cat])
      });
      if (sharedHeadline) opt.headline = sharedHeadline;
      items[cat] = M.generate(opt);
      if (!sharedHeadline) sharedHeadline = items[cat].headline;
    });
    /* 오늘 본 문장 id를 기록 → 14일 중복 회피 */
    var ids = [];
    M.CATS.forEach(function (c) { ids = ids.concat(items[c].ids); });
    M.remember(ids, dateKey);
    return { f: f, scores: scores, items: items, saju: saju, key: key };
  }

  function render() {
    var saju = U.saju();
    if (!saju) {
      root.innerHTML = '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + t('fortune.title') + '</h1>' +
        '<p class="small muted" style="margin:0 0 16px">' + t('fortune.needBirth') + '</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: t('fortune.birthCta') });
      return;
    }
    model = build(saju);
    paint();
    ui.track('fortune_view', { cat: activeCat, total: model.f.total });
    try { S.completeMission('fortune'); } catch (e) { }
  }

  function paint() {
    var m = model, f = m.f, saju = m.saju, item = m.items[activeCat];
    var weather = M.weatherOf(m.scores[activeCat]);
    var typeTerm = isKo() ? ui.term('일간', '나의 기본 타입') : esc(t('fortune.typeLabel'));
    var energyTerm = t('fortune.energyLabel');
    var godTerm = ui.term('십신', T('dyn.fortune.godTerm', null, '기운의 이름'));

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + t('fortune.title') + '</h1>' +
      '<span class="tiny muted">' + esc(fmtDay(today)) + '</span>' +
      '</div>' +

      /* ① 한 줄 요약 */
      '<div class="card fortune-hero">' +
      '<div class="row between" style="align-items:flex-start">' +
      '<div class="grow">' +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.05em">' +
      typeTerm + ' · ' + esc(EL(saju.dayMaster.element)) + (isKo() ? ' 기운' : '') +
      '</div>' +
      '<h2 class="fortune-headline">' + esc(item.headline) + '</h2>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(flowLine(energyTerm, m)) + '</p>' +
      '</div>' +
      '<div class="weather-badge" aria-label="' + esc(t(weather.key)) + '">' +
      '<div class="wb-icon">' + weather.icon + '</div>' +
      '<div class="wb-score">' + m.scores[activeCat] + '</div>' +
      '<div class="wb-word">' + t(weather.key) + '</div>' +
      '</div></div>' +
      '<div class="weather-scale mt12">' + [5, 4, 3, 2, 1].map(function (g) {
        return '<span class="' + (g <= weather.grade ? 'on' : '') + '" data-g="' + g + '"></span>';
      }).join('') + '</div>' +
      '</div>' +

      /* 카테고리 탭 */
      '<div class="chips chips-scroll mt12" id="ftabs">' + M.CATS.map(function (cat) {
        var s = m.scores[cat];
        var w = M.weatherOf(s);
        return '<button class="chip ' + (cat === activeCat ? 'on' : '') + '" data-cat="' + cat + '">' +
          w.icon + ' ' + t('fortune.tab.' + cat) + '</button>';
      }).join('') + '</div>' +

      /* ② 오늘의 3가지 */
      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:10px"><h2 style="font-size:14.5px">' + t('fortune.section.three') + '</h2>' +
      '<span class="tiny muted">' + t('fortune.tab.' + activeCat) + ' · ' + m.scores[activeCat] + t('common.points') + '</span></div>' +
      threeRow('good', '🌿', t('fortune.good'), item.good) +
      threeRow('caution', '🪶', t('fortune.caution'), item.caution) +
      threeRow('action', '👉', t('fortune.action'), item.action) +
      (item.fandom ? '<p class="tiny" style="margin:10px 0 0;color:var(--violet-2)">' + esc(item.fandom) + '</p>' : '') +
      '</div>' +

      /* 행운 포인트 */
      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:10px"><h2 style="font-size:14.5px">' + t('fortune.lucky') + '</h2></div>' +
      '<div class="row wrap" style="gap:8px">' +
      '<span class="tag" style="padding:6px 12px;font-size:11.5px">' + t('fortune.luckyNumber') + ' <b style="color:var(--ink)">' + f.luck.number + '</b></span>' +
      '<span class="tag" style="padding:6px 12px;font-size:11.5px">' + t('fortune.luckyColor') + ' <b style="color:' + f.luck.colorHex + '">' + esc(EL(f.luck.color)) + ' ■</b></span>' +
      '<span class="tag" style="padding:6px 12px;font-size:11.5px">' + t('fortune.luckyTime') + ' <b style="color:var(--ink)">' + esc(f.luck.timeRange) + '</b></span>' +
      '</div></div>' +

      /* ③ 왜 그럴까? */
      '<details class="adv mt12 fortune-why">' +
      '<summary>' + t('fortune.why') + '</summary>' +
      '<div class="card tight" style="margin-top:8px">' +
      '<p class="small" style="margin:0 0 8px;line-height:1.8">' + esc(item.why) + '</p>' +
      '<div class="kv"><span>' + typeTerm + '</span><b class="tiny">' + esc(isKo() ? saju.dayMaster.name : saju.dayMaster.hanja) + '(' + saju.dayMaster.hanja + ') · ' + esc(EL(saju.dayMaster.element)) + '</b></div>' +
      '<div class="kv"><span>' + energyTerm + '</span><b class="tiny">' + esc(isKo() ? f.ganji.name : f.ganji.hanja) + '(' + esc(f.ganji.hanja) + ') · ' + esc(EL(f.ganji.stemElem)) + '·' + esc(EL(f.ganji.branchElem)) + '</b></div>' +
      '<div class="kv"><span>' + godTerm + '</span><b class="tiny">' + esc(T('dyn.god.' + f.tenGod + '.name', null, f.tenGod)) + '</b></div>' +
      '<div class="kv"><span>' + ui.term('일지', isKo() ? '오늘의 바닥 기운' : T('dyn.fortune.dayBranch', null, "today's base")) + '</span><b class="tiny">' + esc(T('dyn.branch.' + f.branchRelation.type, null, f.branchRelation.label)) + '</b></div>' +
      '<p class="tiny muted" style="margin:10px 0 0">' + esc(T('dyn.fortune.origNote', null, '원래 쓰는 말은 접기 안에서만 보여 드려요. 화면의 쉬운 말을 눌러도 설명이 나옵니다.')) + '</p>' +
      '</div></details>' +

      /* 내 사주 네 기둥 (접기) */
      '<details class="adv mt12">' +
      '<summary>' + esc(t('fortune.pillars.open')) + '</summary>' +
      '<div class="card tight" style="margin-top:8px">' + pillarTable(saju) +
      '<div class="row between mt12 tiny muted"><span>' + esc(strengthText(saju)) + ' (' + saju.strengthRatio + '%)</span>' +
      '<span>' + (saju.lack.length ? esc(T('dyn.lackPre', { list: saju.lack.map(EL).join('·') }, '부족한 기운: ' + saju.lack.join('·'))) : esc(T('dyn.lackBalanced', null, '다섯 기운이 고른 편'))) + '</span></div>' +
      '</div></details>' +

      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow" id="share-fortune">📸 ' + t('fortune.share') + '</button>' +
      '<a class="btn grow ghost" href="saju.html">' + esc(T('dyn.fortune.sajuLink', null, '사주 리포트 →')) + '</a>' +
      '</div>' +

      '<section class="section"><div class="section-head"><h2>' + esc(T('dyn.fortune.top3', null, '오늘 궁합 좋은 아이돌 TOP 3')) + '</h2><a href="idols.html">' + esc(T('dyn.fortune.seeAll', null, '전체 →')) + '</a></div>' +
      '<div id="top3" class="list"></div></section>' +

      '<section class="section" id="year-section"></section>';

    var tabs = document.getElementById('ftabs');
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (!b) return;
      activeCat = b.getAttribute('data-cat');
      paint();
      ui.track('fortune_tab', { cat: activeCat });
    });
    document.getElementById('share-fortune').addEventListener('click', shareFortune);
    renderTop3(saju);
    renderYear(saju);
  }

  function threeRow(kind, icon, label, text) {
    return '<div class="three-row ' + kind + '">' +
      '<span class="tr-ico">' + icon + '</span>' +
      '<div class="grow"><div class="tr-label">' + esc(label) + '</div>' +
      '<p class="tr-text">' + esc(text) + '</p></div></div>';
  }

  function pillarTable(saju) {
    var labels = { year: T('dyn.pillar.year', null, '해'), month: T('dyn.pillar.month', null, '달'), day: T('dyn.pillar.day', null, '나'), hour: T('dyn.pillar.hour', null, '시간') };
    return '<div class="pillar-table">' + ['year', 'month', 'day', 'hour'].map(function (k) {
      var c = saju.chars.filter(function (x) { return x.pillar === k; })[0];
      if (!c) return '<div class="pillar-col empty"><h5>' + labels[k] + '</h5><span class="pillar-char">—</span><span class="pillar-hanja">' + esc(T('dyn.pillar.unknown', null, '시간 모름')) + '</span></div>';
      var color = SJ.ELEM_HEX[SJ.ELEMENTS.indexOf(c.stemElem)];
      return '<div class="pillar-col"><h5>' + labels[k] + '</h5>' +
        '<span class="pillar-char" style="color:' + color + '">' + esc(isKo() ? c.stemName + c.branchName : c.stemHanja + c.branchHanja) + '</span>' +
        '<span class="pillar-hanja">' + (isKo() ? c.stemHanja + c.branchHanja : '') + '</span>' +
        '<span class="el">' + esc(EL(c.stemElem)) + '·' + esc(EL(c.branchElem)) + '</span></div>';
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
          ui.avatar({ name: KPF.data.dispName(x.m), groupId: g.name || x.m.group }, 40) +
          '<div class="grow"><div class="t">' + esc(KPF.data.dispName(x.m)) + '</div>' +
          '<div class="d">' + esc(g.name || '') + ' · ' + esc(T('dyn.relname.' + ({ '상생': 'sangsaeng', '피생': 'pisaeng', '비화': 'bihwa', '상극': 'sanggeuk', '피극': 'pigeuk' }[x.c.relation] || 'sangsaeng'), null, x.c.relation)) + '</div></div>' +
          '<div class="r" style="color:var(--pink-2);font-weight:800;font-size:16px">' + esc(T('dyn.score', { n: x.c.total }, x.c.total + '점')) + '</div>' +
          '</a>';
      }).join('');
    });
  }

  function renderYear(saju) {
    var host = document.getElementById('year-section');
    var yf = SJ.yearFortune(saju, today);
    var mf = SJ.monthFortune(saju, today);
    var unlocked = S.hasEntitlement('saju') || S.isPremium();
    host.innerHTML = '<div class="section-head"><h2>' + esc(T('dyn.yearFlow', { y: today.y }, today.y + '년 흐름')) + '</h2><span class="tiny muted">' + (unlocked ? esc(T('dyn.openable', null, '열람 가능')) : t('common.premium')) + '</span></div>' +
      '<div class="card">' +
      '<div class="row between"><b style="font-size:14px">' + esc(T('dyn.yearTheme', { god: T('dyn.god.' + yf.tenGod + '.name', null, yf.tenGod) }, '올해의 결 · ' + yf.tenGod)) + '</b>' +
      '<span style="font-size:20px;font-weight:800;color:var(--pink-2)">' + yf.score + '</span></div>' +
      (unlocked
        ? '<p class="small mt8" style="margin:8px 0 0;line-height:1.75;color:var(--ink-2)">' + esc(yf.summary) + '</p>' +
        '<p class="small mt8" style="margin:8px 0 0;line-height:1.75">' + esc(mf.summary) + '</p>'
        : '<p class="small muted mt8" style="margin:8px 0 12px">' + esc(T('dyn.yearLockedNote', null, '올해와 이번 달의 큰 흐름은 사주 리포트에서 이어서 볼 수 있어요.')) + '</p>' +
        ui.lockBox(T('dyn.lockYearTitle', null, '올해·이번 달 흐름'), T('dyn.lockYearBody', null, '나에게 필요한 기운과 10년 단위 큰 흐름까지 함께 봅니다.'), 'saju', T('dyn.lockYearCta', null, '리포트 열기'))) +
      '</div>';
  }

  function shareFortune() {
    if (!model) return;
    var m = model.items[activeCat];
    var data = {
      template: 'fortune', format: 'story',
      date: dateKey,
      title: m.headline,
      lines: [m.good, m.caution, m.action],
      words: [[T('dyn.share.energyWord', null, '기운'), m.level === 'good' ? t('fortune.weather.good') : m.level === 'neutral' ? t('fortune.weather.ok') : t('fortune.weather.rest')]],
      score: model.scores[activeCat],
      badge: M.weatherOf(model.scores[activeCat]).icon + ' ' + t(M.weatherOf(model.scores[activeCat]).key),
      site: T('dyn.site.fortune', null, 'kpop-fortune · 오늘의 운세')
    };
    ui.track('share_click', { template: 'fortune', cat: activeCat });
    if (global_shareCard()) return;
    /* 공유 엔진이 없으면 기존 카드로 폴백 */
    ui.modal({ title: T('dyn.share.title', null, '공유'), body: '<p class="small muted">' + esc(T('dyn.share.preparing', null, '공유 카드를 준비 중이에요.')) + '</p>' });
  }

  function global_shareCard() {
    if (!KPF.shareCard || !KPF.shareCard.open) return false;
    var m = model.items[activeCat];
    var w = M.weatherOf(model.scores[activeCat]);
    KPF.shareCard.open({
      template: 'fortune',
      title: m.headline,
      lines: [m.good, m.caution, m.action],
      score: model.scores[activeCat],
      badge: w.icon + ' ' + t(w.key),
      date: dateKey,
      site: T('dyn.site.fortune', null, 'kpop-fortune · 오늘의 운세'),
      filename: 'kpop-fortune-' + dateKey
    });
    return true;
  }

  function boot() {
    Promise.all([
      KPF.data.load(),
      M.load(I && I.current ? I.current() : 'ko'),
      (I && I.ready ? I.ready() : Promise.resolve())
    ]).then(render).catch(function (e) {
      console.error(e);
      render();
    });
  }

  document.addEventListener('kpf:lang', function () {
    M.load(I && I.current ? I.current() : 'ko').then(function () {
      var s = U.saju();
      if (s) { model = build(s); paint(); }
    });
  });
  boot();
})();
