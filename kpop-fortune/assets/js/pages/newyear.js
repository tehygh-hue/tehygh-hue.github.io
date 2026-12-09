/* 2027 신년 운세 — 월별 한 줄 12개 + 나의 키워드 카드 + 히든 카드/포토카드 (Phase 5-5)
 * 기간: 2026-12-26 ~ 2027-01-31 (config.newyear). ?previewDate=2026-12-28 로 기간 밖에서도 검증 가능.
 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I = KPF.i18n, M = KPF.messages;
  ui.boot('home');

  var root = document.getElementById('newyear-root');
  var params = new URLSearchParams(location.search);
  var cfg = KPF.config.val('newyear', { from: '2026-12-26', to: '2027-01-31', year: 2027 });
  var YEAR = cfg.year || 2027;
  var preview = params.get('previewDate') || '';
  var today = SJ.todayParts();
  var todayKey = preview || SJ.isoDate(today);
  var inPeriod = todayKey >= (cfg.from || '2026-12-26') && todayKey <= (cfg.to || '2027-01-31');

  var KEYWORDS = {
    'major-00': '새로운 시작', 'major-01': '손끝의 재능', 'major-02': '직감', 'major-03': '풍요',
    'major-04': '단단한 질서', 'major-05': '배움', 'major-06': '선택', 'major-07': '전진',
    'major-08': '부드러운 인내', 'major-09': '고요', 'major-10': '전환점', 'major-11': '균형',
    'major-12': '관점 바꾸기', 'major-13': '정리', 'major-14': '조율', 'major-15': '해방',
    'major-16': '재건', 'major-17': '희망', 'major-18': '상상', 'major-19': '환희',
    'major-20': '성찰', 'major-21': '완성'
  };
  var MONTH_HINT = {
    '비견': '내 페이스로 밀어붙이기 좋은 달', '겁재': '경쟁보다 협업이 이득인 달',
    '식신': '즐기는 일이 성과로 이어지는 달', '상관': '표현이 빛을 보는 달',
    '편재': '기회가 크게 들어오는 달', '정재': '차곡차곡 쌓이는 달',
    '편관': '압박을 성장으로 바꾸는 달', '정관': '책임이 신뢰가 되는 달',
    '편인': '영감이 떠오르는 달', '정인': '도움과 배움이 많은 달'
  };

  function t(k, v) { return I ? I.t(k, v) : k; }
  function esc(s) { return ui.escapeHtml(s); }

  var D = null;
  Promise.all([KPF.data.load(), (I && I.ready ? I.ready() : Promise.resolve()),
    (M && M.ready ? M.ready() : Promise.resolve())]).then(function (res) { D = res[0]; render(); });
  document.addEventListener('kpf:lang', function () { if (D) render(); });
  document.addEventListener('kpf:rerender', function () { if (D) render(); });

  function render() {
    if (!KPF.config.val('features.newyear', true) || !inPeriod) return closed();
    var saju = U.saju();
    if (!saju) {
      root.innerHTML =
        '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + esc(t('newyear.title')) + '</h1>' +
        '<p class="small muted" style="margin:0 0 14px">' + esc(t('newyear.subtitle')) + '</p>' +
        '<div class="card"><div id="birth-host"></div></div>';
      U.birthForm(document.getElementById('birth-host'), { onDone: render, cta: t('fortune.birthCta') });
      return;
    }
    var key = sajuKey(saju);
    var months = [];
    for (var m = 1; m <= 12; m++) {
      var mf = SJ.monthFortune(saju, { y: YEAR, m: m, d: 15 });
      var hint = MONTH_HINT[mf.tenGod] || (mf.summary || '').replace(/^[^.]*\.\s*/, '');
      months.push({ m: m, god: mf.tenGod, line: (I ? I.tr('newyear.m' + m, null, m + '월은 ' + (MONTH_HINT[mf.tenGod] || '흐름을 정리하기 좋은 달') + '.') : m + '월은 ' + (MONTH_HINT[mf.tenGod] || '흐름을 정리하기 좋은 달') + '.') });
    }
    var draw = drawOf(key);
    var card = KPF.data.card(draw.cardId) || KPF.data.card('major-00');
    var ct = cardText(card);
    var lucky = draw.hidden;

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 8px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + esc(t('newyear.title')) + '</h1>' +
      (preview ? '<span class="tag">PREVIEW ' + esc(preview) + '</span>' : '') + '</div>' +
      '<p class="small muted" style="margin:0 0 12px">' + esc(t('newyear.subtitle')) + '</p>' +

      '<div class="card ny-hero">' +
      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">' + YEAR + ' KEYWORD</div>' +
      '<div class="ny-keyword mt8">' +
      '<div class="tiny muted">' + esc(t('newyear.keyword')) + '</div>' +
      '<div class="kw">' + esc(I ? I.tr('newyear.' + (KEYWORDS[card.id] || '균형'), null, KEYWORDS[card.id] || '균형') : (KEYWORDS[card.id] || '균형')) + '</div>' +
      '<div class="tiny muted">' + esc(I && I.current() !== 'ko' ? (ct.name === card.name ? card.en : ct.name) : card.name) + '</div>' +
      '</div>' +
      '<p class="small" style="margin:10px 0 0;line-height:1.75">' + esc(ct.text) + '</p>' +
      (lucky ? '<p class="small" style="margin:8px 0 0;color:var(--gold)">✨ ' + esc(t('newyear.hidden')) + ' — ' + esc(t('tarot.lucky')) + '</p>' : '') +
      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow" id="redraw">🔄 ' + esc(t('newyear.draw')) + '</button>' +
      '<button class="btn grow primary" id="share">📸 ' + esc(t('newyear.share')) + '</button>' +
      '</div></div>' +

      '<div class="section-head mt16"><h2>' + esc(t('newyear.monthly')) + '</h2></div>' +
      '<div class="card ny-months">' + months.map(function (x) {
        return '<div class="ny-month"><b>' + esc(I ? I.tr('pat.nMonthLabel', { 1: x.m }, x.m + '월') : x.m + '월') + '</b><div class="small">' + esc(x.line) + '</div></div>';
      }).join('') + '</div>' +

      '<div class="card tight mt12"><div class="tiny muted">' + esc(t('footer.disclaimer')) + '</div></div>';

    var redraw = document.getElementById('redraw');
    if (redraw) redraw.addEventListener('click', function () {
      S.setSetting('newyearDraw', { date: todayKey, seed: String(Date.now()) });
      render();
      ui.toast(I ? I.tr('newyear.drewCard', null, '새 카드를 뽑았어요') : '새 카드를 뽑았어요');
    });
    var sh = document.getElementById('share');
    if (sh) sh.addEventListener('click', function () {
      share(saju, card, months);
    });
  }

  function sajuKey(saju) {
    return [saju.pillars.day.stem, saju.pillars.day.branch, saju.dayMaster.elementIndex].join('');
  }

  function drawOf(key) {
    var saved = S.setting('newyearDraw');
    var seedStr = (saved && saved.date === todayKey && saved.seed) ? saved.seed : key + '|' + YEAR + 'kw';
    var cards = (D && D.tarot ? D.tarot.cards : (KPF.data.get() ? KPF.data.get().tarot.cards : [])).filter(function (c) { return c.arcana !== 'minor'; });
    var pick = KPF.seed.pick(cards, seedStr, {});
    var rnd = KPF.seed.seeded(KPF.seed.hash(seedStr + 'hidden'));
    return { cardId: pick ? pick.id : 'major-00', hidden: rnd() < 0.07, seed: seedStr };
  }

  function cardText(card) {
    if (M && M.cardText) {
      try {
        var ct = M.cardText(card, 'today', false);
        return { name: ct.name || card.name, text: (ct.text || card.upright || '').slice(0, 160), advice: ct.advice || card.advice };
      } catch (e) { }
    }
    return { name: card.name, text: card.upright || '', advice: card.advice || '' };
  }

  function share(saju, card, months) {
    ui.track('share_click', { template: 'newyear' });
    try { S.completeMission('share'); } catch (e) { }
    var kw = KEYWORDS[card.id] || '균형';
    var highlights = [months[2], months[6], months[10]].map(function (x) { return x.line; }).join('\n');
    var data = {
      template: 'fortune',
      title: I ? I.tr('newyear.shareTitle', { y: YEAR }, YEAR + ' 신년 운세') : YEAR + ' 신년 운세',
      message: (I ? I.tr('newyear.shareMsg', { y: YEAR, kw: I.tr('newyear.' + kw, null, kw) }, YEAR + ' 나의 키워드 · ' + kw) : YEAR + ' 나의 키워드 · ' + kw) + '\n' + highlights,
      lines: highlights.split('\n'),
      date: todayKey,
      site: 'kpop-fortune · 신년 운세',
      filename: 'kstar-newyear-' + YEAR
    };
    if (KPF.shareCard && KPF.shareCard.open) KPF.shareCard.open(data, {});
    else ui.modal({ title: I ? I.tr('newyear.shareCard', null, '신년 카드') : '신년 카드', body: '<p class="small muted">' + (I ? I.tr('newyear.shareFail', null, '공유 카드 엔진을 불러오지 못했어요.') : '공유 카드 엔진을 불러오지 못했어요.') + '</p>' });
  }

  function closed() {
    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + esc(t('newyear.title')) + '</h1>' +
      '<div class="card"><p class="small muted" style="margin:0 0 10px">' + esc(t('newyear.closed')) + '</p>' +
      '<a class="btn block" href="index.html">' + esc(t('nav.home')) + ' →</a></div>';
  }
})();
