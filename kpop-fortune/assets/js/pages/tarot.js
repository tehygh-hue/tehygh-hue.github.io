/* 무료 타로 — 5단계 연출(질문 → 셔플 → 부채꼴 → 슬롯 → 한 장씩 뒤집기) + 사운드·럭키리딩
 * 1일 1회 무료 / 별 차감 로직은 기존 그대로 연결합니다.
 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I = KPF.i18n;
  var SFX = KPF.sfx;
  ui.boot('tarot');

  var root = document.getElementById('tarot-root');
  var D = null;
  var members = [];
  var params = new URLSearchParams(location.search);
  var reduceMotion = false;
  try { reduceMotion = !!(global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }

  var state = {
    spreadId: params.get('spread') || 'today',
    count: null,
    phase: 'setup',
    deck: [],
    picked: [],
    reversed: {},
    idolId: params.get('id') || '',
    question: '',
    rare: false,
    lucky: false,
    drawnAt: null,
    flipped: 0
  };
  var FX = { rareRate: 0.03 };
  (function loadFx() {
    try {
      fetch('data/tarot-fx.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d) FX = Object.assign(FX, d);
      }).catch(function () { });
    } catch (e) { }
  })();

  /* 78장 조합 엔진 (assets/js/engine/tarot-compose.js) — 카드별 해석 · 종합운세 · 오늘 할 일 */
  var ENGINE = { promise: null, ready: false, minorNames: {}, error: null };
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }
  function loadEngine() {
    if (ENGINE.promise) return ENGINE.promise;
    if (!window.KStarTarot) {
      ENGINE.error = 'no-engine';
      ENGINE.promise = Promise.resolve(false);
      return ENGINE.promise;
    }
    ENGINE.promise = Promise.all([
      getJSON('data/major.json'), getJSON('data/minor.json'),
      getJSON('data/i18n/keywords.json'), getJSON('data/tarot-frames.json')
    ]).then(function (res) {
      KStarTarot.init({
        major: res[0].cards, minor: res[1].cards, keywords: res[2],
        frames: res[3].langs || res[3]
      });
      (res[1].cards || []).forEach(function (c) { ENGINE.minorNames[c.id] = c.name || {}; });
      ENGINE.ready = true;
      return true;
    }).catch(function (e) {
      /* 엔진이 없거나 데이터를 못 받으면 기존 문장으로 폴백합니다. */
      ENGINE.error = String((e && e.message) || e);
      ENGINE.ready = false;
      return false;
    });
    return ENGINE.promise;
  }

  var el = {};           /* 단계별 DOM 참조 (한 번만 생성) */
  var fanOffset = 0;
  var drag = null;
  var holdTimer = null;
  var holdStart = 0;

  function t(k, vars) { return I ? I.t(k, vars) : k; }
  function esc(s) { return ui.escapeHtml(s); }
  /* 타로 번역 팩 헬퍼 (data/messages/{lang}/tarot.json) */
  function TU(k, vars) {
    try { return KPF.messages.ui(k, vars || {}); } catch (e) { return k; }
  }
  function SP(sp) {
    try { return KPF.messages.spreadText(sp); } catch (e) { return sp; }
  }
  function KW(w) {
    try { return KPF.messages.kw(w); } catch (e) { return w; }
  }
  function EL(x) {
    try { return KPF.messages.elem(x); } catch (e) { return x; }
  }
  function deck() {
    var d = KPF.data.deck('neon-v1') || { back: 'assets/tarot/neon-v1/back.webp', path: 'assets/tarot/neon-v1/{id}.webp' };
    return d;
  }
  function cardImage(card, thumb) { return KPF.data.cardImagePath(card, 'neon-v1', thumb); }

  /* i18n 사전이 도착한 뒤에 첫 화면을 그립니다(키 문자열 노출 방지). */
  Promise.all([KPF.data.load(), (I && I.ready ? I.ready() : Promise.resolve()),
    (KPF.messages && KPF.messages.ready ? KPF.messages.ready() : Promise.resolve())]).then(function (res) {
    var data = res[0];
    D = data.tarot;
    members = data.members.filter(function (m) { return m.active !== false; });
    if (!state.idolId && members.length) state.idolId = S.favorites()[0] || members[0].id;
    if (!D.spreads.some(function (s) { return s.id === state.spreadId; })) state.spreadId = D.spreads[0].id;
    state.count = Math.min(spread().cards, 3);
    preloadBack();
    render();
    registerSW();
    loadEngine();
  });
  document.addEventListener('kpf:lang', function () {
    if (KPF.messages && KPF.messages.loadTarot) KPF.messages.loadTarot(I ? I.current() : 'ko');
    if (D && state.phase === 'setup') render();
  });

  function spread() {
    return D.spreads.filter(function (s) { return s.id === state.spreadId; })[0] || D.spreads[0];
  }
  function idol() { return KPF.data.member(state.idolId); }
  function cardById(id) { return KPF.data.card(id) || D.cards[0]; }

  function preloadBack() {
    var b = deck().back;
    if (!b) return;
    var img = new Image();
    img.src = b;
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!KPF.config.val('features.serviceWorker', true)) return;
    try {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { });
    } catch (e) { }
  }

  function render() {
    if (!D) return;
    if (state.phase === 'setup') return renderSetup();
    if (state.phase === 'question') return renderQuestion();
    if (state.phase === 'shuffle') return renderShuffle();
    if (state.phase === 'pick' || state.phase === 'flip') return renderStage();
    return renderResult();
  }

  function quotaLine() {
    var q = S.tarotQuota();
    if (q.freeLeft > 0) return '<span style="color:var(--gold);font-weight:600">' + t('tarot.freeLeft') + '</span>';
    return '<span class="muted">' + TU('quotaEmpty', { cost: q.cost, ad: q.adLeft }) + '</span>';
  }

  /* ---------- 1단계: 주제 선택 ---------- */
  function renderSetup() {
    var sp = spread();
    var spT = SP(sp);
    var q = S.tarotQuota();
    var isIdol = sp.id === 'idol';
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 8px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + t('tarot.title') + '</h1>' +
      '<button class="btn sm ghost" id="sfx-toggle" aria-label="sound">' + (ui.icon ? ui.icon(SFX.isMuted() ? 'i-mute' : 'i-sound') : '') + '</button>' +
      '</div>' +
      '<p class="small muted" style="margin:0 0 6px">' + t('tarot.subtitle') + '</p>' +
      '<p class="tiny" style="margin:0 0 14px">' + quotaLine() + ' · ' + TU('starsOwned', { n: q.stars }) + '</p>' +
      '<div class="spread-list" id="spreads">' + D.spreads.map(function (s) {
        return '<button class="spread-item ' + (s.id === state.spreadId ? 'on' : '') + '" data-sp="' + s.id + '">' +
          '<div class="e">' + (ui.spreadIcon ? ui.spreadIcon(s.emoji) : '') + '</div><b>' + esc(SP(s).name) + '</b>' +
          '<span class="d">' + esc(SP(s).desc) + '</span></button>';
      }).join('') + '</div>' +
      (isIdol ? idolPicker() : '') +
      '<div class="card mt16">' +
      '<div class="tiny muted" style="margin-bottom:8px">' + TU('cardCount') + '</div>' +
      '<div class="seg" id="counts">' +
      '<button data-c="1" class="' + (state.count === 1 ? 'on' : '') + '">' + TU('count1') + '</button>' +
      '<button data-c="3" class="' + (state.count === 3 ? 'on' : '') + '">' + TU('count3') + '</button>' +
      '</div>' +
      '<p class="small mt12" style="margin:12px 0 0;line-height:1.7">' + esc(spT.intro) + '</p>' +
      '<div class="row wrap mt12" style="gap:6px">' + spT.positions.slice(0, state.count).map(function (p) {
        return '<span class="tag">' + esc(p) + '</span>';
      }).join('') + '</div>' +
      '<button class="btn primary block" id="begin">🔮 ' + t('tarot.step.question') + '</button>' +
      '</div>' +
      '<p class="tiny muted center mt12">' + TU('shuffleNote') + '</p>';

    root.querySelector('#spreads').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sp]');
      if (!b) return;
      state.spreadId = b.getAttribute('data-sp');
      state.count = Math.min(spread().cards, 3);
      render();
    });
    root.querySelector('#counts').addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]');
      if (!b) return;
      state.count = +b.getAttribute('data-c');
      render();
    });
    var sel = document.getElementById('idol-select');
    if (sel) sel.addEventListener('change', function () { state.idolId = this.value; render(); });
    root.querySelector('#begin').addEventListener('click', gateDraw);
    document.getElementById('sfx-toggle').addEventListener('click', function () {
      SFX.setMuted(!SFX.isMuted());
      this.textContent = SFX.isMuted() ? '🔇' : '🔊';
    });
  }

  function idolPicker() {
    var m = idol();
    return '<div class="card mt12">' +
      '<div class="tiny muted" style="margin-bottom:8px">' + TU('idolPick') + '</div>' +
      '<div class="row" style="gap:10px">' +
      (m ? '<span style="width:52px;flex:none">' + ui.avatar({ name: m.name, groupId: (KPF.data.group(m.group) || {}).name || '', imageUrl: m.imageUrl }, 52) + '</span>' : '') +
      '<select id="idol-select" class="input grow">' + members.map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === state.idolId ? ' selected' : '') + '>' + esc(x.name) + ' · ' + esc((KPF.data.group(x.group) || {}).name || '') + '</option>';
      }).join('') + '</select></div>' +
      (m ? '<p class="tiny muted" style="margin:8px 0 0">' + esc(idolLine(m)) + '</p>' : '') +
      '</div>';
  }

  function idolLine(m) {
    var saju = U.saju();
    var isj = U.idolSaju(m);
    if (!isj) return '';
    var el = EL(isj.dayMaster.element);
    if (!saju) return TU('baseType', { name: m.name, el: el });
    var rel = SJ.elemRelation(saju.dayMaster.elementIndex, isj.dayMaster.elementIndex);
    var relKey = { '상생': 'relUp', '피생': 'relGives', '비화': 'relSame', '상극': 'relClash', '피극': 'relPress' }[rel] || 'relSame';
    return TU('pairLine', { name: m.name, a: el, b: EL(saju.dayMaster.element), rel: TU(relKey) });
  }

  /* ---------- 뽑기 게이트 (1일 1회 무료 / 별) ---------- */
  function gateDraw() {
    var q = S.tarotQuota();
    if (q.freeLeft > 0) { S.useTarotFree(); state.phase = 'question'; render(); return; }
    if (q.stars >= q.cost) {
      ui.modal({
        title: TU('extraTitle'),
        body: '<p class="small muted">' + TU('extraBody', { cost: q.cost }) + '</p>' +
          '<p class="tiny muted">' + TU('starsOwned', { n: q.stars }) + '</p>' +
          '<button class="btn primary block" id="pay-stars">' + TU('extraUseStars', { cost: q.cost }) + '</button>' +
          '<button class="btn ghost block" id="pay-ad">' + TU('extraWatchAd', { n: q.adLeft }) + '</button>',
        onMount: function (w) {
          w.querySelector('#pay-stars').addEventListener('click', function () {
            if (S.useTarotStars()) { ui.closeModal(); ui.toast(TU('usedStars', { n: q.cost })); state.phase = 'question'; render(); }
            else ui.toast(TU('noStars'));
          });
          w.querySelector('#pay-ad').addEventListener('click', function () { ui.closeModal(); playRewardAd(beginDraw); });
        }
      });
      return;
    }
    if (q.adLeft > 0) { playRewardAd(beginDraw); return; }
    ui.modal({
      title: TU('doneTitle'),
      body: '<p class="small muted">' + TU('doneBody') + '</p>' +
        '<a class="btn primary block" href="premium.html#earn">' + TU('goEarn') + '</a>'
    });
  }

  function beginDraw() { state.phase = 'question'; render(); }

  function playRewardAd(done) {
    ui.modal({
      title: TU('adTitle'),
      body: '<div class="ad-box" id="ad-box"><div class="ad-ico">🎬</div><p class="small muted">' + TU('adWatching') + ' <b id="ad-t">3</b></p></div>',
      onMount: function (w) {
        var n = 3;
        var timer = setInterval(function () {
          n -= 1;
          var node = w.querySelector('#ad-t');
          if (node) node.textContent = n;
          if (n <= 0) {
            clearInterval(timer);
            if (S.useTarotAd()) { ui.closeModal(); ui.toast(TU('adDone')); done(); }
            else { ui.closeModal(); ui.toast(TU('adLimit')); }
          }
        }, 1000);
        if (!w || !w.isConnected) clearInterval(timer);
      }
    });
  }

  /* ---------- 2단계: 질문 떠올리기 (3초 숨쉬기) ---------- */
  function renderQuestion() {
    var sp = spread();
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 2px">' +
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + (ui.spreadIcon ? ui.spreadIcon(sp.emoji, 'ico-lg') : '') + ' ' + esc(sp.name) + '</h1>' +
      '<span class="tiny muted">1 / 5</span>' +
      '</div>' +
      '<div class="card mt12 breathe-card">' +
      '<div class="breathe-orb" id="orb"><span>3</span></div>' +
      '<h3 style="margin:14px 0 4px;font-size:16px">' + t('tarot.step.question') + '</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' + t('tarot.question.hint') + '</p>' +
      '<div class="field"><label>' + TU('questionLabel') + '</label>' +
      '<input id="q" class="input" maxlength="60" placeholder="' + esc(t('tarot.question.placeholder')) + '" value="' + esc(state.question) + '"></div>' +
      '<button class="btn primary block" id="next">' + t('tarot.step.shuffle') + ' →</button>' +
      '<button class="btn ghost block mt8" id="skip">' + t('tarot.question.skip') + '</button>' +
      '</div>';

    var num = 3;
    var orb = document.getElementById('orb');
    var timer = setInterval(function () {
      num -= 1;
      if (num <= 0) { clearInterval(timer); orb.classList.add('done'); orb.querySelector('span').textContent = '✓'; }
      else { orb.querySelector('span').textContent = num; }
    }, 1000);

    function go() {
      clearInterval(timer);
      state.question = (document.getElementById('q') && document.getElementById('q').value || '').trim();
      state.phase = 'shuffle';
      render();
    }
    document.getElementById('next').addEventListener('click', go);
    document.getElementById('skip').addEventListener('click', go);
    document.getElementById('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  /* ---------- 3단계: 셔플 (길게 눌러) ---------- */
  function renderShuffle() {
    var sp = spread();
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 2px">' +
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + (ui.spreadIcon ? ui.spreadIcon(sp.emoji, 'ico-lg') : '') + ' ' + esc(sp.name) + '</h1>' +
      '<span class="tiny muted">2 / 5</span>' +
      '</div>' +
      '<div class="card mt12 center shuffle-card">' +
      '<div class="shuffle-deck" id="deckstack" aria-hidden="true">' +
      '<span class="sd-glow"></span>' +
      '<div class="sh-fan" id="shfan">' + shuffleStackHtml() + '</div>' +
      '<span class="sd-ripple r1"></span><span class="sd-ripple r2"></span><span class="sd-ripple r3"></span>' +
      '</div>' +
      '<h3 style="margin:16px 0 4px;font-size:16px">' + t('tarot.step.shuffle') + '</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' + t('tarot.shuffleHint') + '</p>' +
      '<button class="btn primary block hold-btn" id="hold">' +
      '<span class="hold-fill" id="holdfill"></span><span class="hold-label">' + TU('holdLabel') + '</span></button>' +
      '<p class="tiny muted" style="margin:10px 0 0" id="shhint">' + TU('holdHint') + '</p>' +
      '</div>';

    var stack = document.getElementById('deckstack');
    var hold = document.getElementById('hold');
    var fill = document.getElementById('holdfill');
    var hint = document.getElementById('shhint');
    var done = false;
    var active = false;

    function startHold(e) {
      if (done || active) return;
      active = true;
      e.preventDefault && e.preventDefault();
      holdStart = Date.now();
      stack.classList.add('run');
      SFX.play('shuffle');
      hint.textContent = TU('shuffling');
      holdTimer = setInterval(function () {
        var pct = Math.min(100, (Date.now() - holdStart) / 1600 * 100);
        fill.style.width = pct + '%';
        if (pct >= 100 && !done) finish();
      }, 60);
    }
    function endHold() {
      if (done || !active) return;
      active = false;
      var held = Date.now() - holdStart;
      if (held < 1200) {
        clearInterval(holdTimer);
        stack.classList.remove('run');
        fill.style.width = '0%';
        hint.textContent = TU('holdMore');
        return;
      }
      finish();
    }
    function finish() {
      if (done) return;
      done = true;
      active = false;
      clearInterval(holdTimer);
      fill.style.width = '100%';
      /* 3D 교차 셔플 → 스택 합치기 → 3단 리플 → 금빛 글로우 */
      stack.classList.remove('run');
      stack.classList.add('done');
      SFX.play('pick');
      setTimeout(function () { startPick(); }, reduceMotion ? 120 : 1060);
    }

    ['pointerdown', 'touchstart'].forEach(function (ev) { hold.addEventListener(ev, startHold, { passive: false }); });
    ['pointerup', 'pointerleave', 'pointercancel', 'touchend'].forEach(function (ev) { hold.addEventListener(ev, endHold); });
    hold.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') startHold(e); });
    hold.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') endHold(); });
  }

  /* 셔플 스택: 카드 16장. 반으로 갈라 리플 → 교차 → 컷 → 부채꼴로 펼침 */
  var SH_COUNT = 16;
  function shuffleStackHtml() {
    var out = '';
    for (var i = 0; i < SH_COUNT; i++) {
      var mid = (SH_COUNT - 1) / 2;
      var t = (i - mid) / mid;                 /* -1 ~ 1 */
      var sx = (i % 2 === 0 ? -1 : 1) * (22 + (i % 4) * 5);   /* 리플용 좌우 시작점 */
      var sr = (i % 2 === 0 ? -1 : 1) * (8 + (i % 3) * 1.6);  /* 리플 기울기 */
      var mx = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 4);   /* 교차 이동 */
      var fa = t * 34;                                        /* 부채꼴 각도 */
      var fx = Math.sin(fa * Math.PI / 180) * 150;            /* 호(arc) x */
      var fy = (1 - Math.cos(fa * Math.PI / 180)) * 150 * 0.62 - 6;
      var dz = i * 0.5;
      out += '<span class="sh-card" style="' +
        '--i:' + i + ';--sx:' + sx.toFixed(1) + 'px;--sr:' + sr.toFixed(1) + 'deg;--mx:' + mx.toFixed(1) + 'px;' +
        '--fa:' + fa.toFixed(1) + 'deg;--fx:' + fx.toFixed(1) + 'px;--fy:' + fy.toFixed(1) + 'px;--dz:' + dz.toFixed(1) + 'px;' +
        '--d:' + (i * 34) + 'ms;--fd:' + (Math.abs(t) * 90).toFixed(0) + 'ms"></span>';
    }
    return out;
  }

  function startPick() {
    state.deck = shuffledDeck();
    state.picked = [];
    state.reversed = {};
    state.deck.forEach(function (id) {
      var r = new Uint32Array(1);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(r);
      else r[0] = Math.random() * 4294967295;
      state.reversed[id] = (r[0] % 2) === 1;
    });
    state.phase = 'pick';
    renderStage();
  }

  function shuffledDeck() {
    var ids = D.cards.map(function (c) { return c.id; });
    var rnd = new Uint32Array(ids.length);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(rnd);
    else for (var i = 0; i < rnd.length; i++) rnd[i] = Math.random() * 4294967295;
    for (var j = ids.length - 1; j > 0; j--) {
      var k = rnd[j] % (j + 1);
      var t = ids[j]; ids[j] = ids[k]; ids[k] = t;
    }
    return ids;
  }

  /* ---------- 4~5단계: 부채꼴 → 슬롯 → 한 장씩 뒤집기 ---------- */
  function renderStage() {
    var sp = spread();
    var spT = SP(sp);
    var need = state.count;
    var back = deck().back;
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 2px">' +
      '<h1 style="margin:0;font-size:19px;letter-spacing:-.03em">' + (ui.spreadIcon ? ui.spreadIcon(sp.emoji, 'ico-lg') : '') + ' ' + esc(spT.name) + '</h1>' +
      '<span class="tiny muted" id="stage-count">' + state.picked.length + ' / ' + need + '</span>' +
      '</div>' +
      '<div class="tarot-stage" id="stage">' +
      '<div class="slot-row" id="slots">' + Array.from({ length: need }).map(function (_, i) {
        var posT = spT.positions[i] || TU('cardN', { n: i + 1 });
        return '<button class="slot" data-slot="' + i + '" aria-label="' + esc(posT) + '">' +
          '<span class="slot-cap"><span class="slot-n">' + (i + 1) + '</span><span class="slot-pos">' + esc(posT) + '</span></span>' +
          '<span class="slot-plate">' +
          '<span class="slot-well">' +
          '<span class="slot-card"><span class="slot-inner">' +
          '<span class="slot-face slot-back" style="background-image:url(\'' + back + '\')">✦</span>' +
          '<span class="slot-face slot-front"></span>' +
          '</span></span>' +
          '<span class="slot-empty"><i>✦</i><em>' + TU('slotEmpty') + '</em></span>' +
          '</span></span></button>';
      }).join('') + '</div>' +
      '<p class="tiny muted center" id="stage-hint" style="margin:8px 0 0">' + t('tarot.pickHint') + '</p>' +
      '<div class="fan-wrap" id="fanwrap">' +
      '<div class="fan-hub" id="fanhub">' + state.deck.map(function (id, i) { return fanCard(id, i, back); }).join('') + '</div>' +
      '<div class="fan-pivot"></div>' +
      '</div>' +
      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow ghost" id="back">' + TU('backToTopics') + '</button>' +
      '<button class="btn grow primary" id="reveal" disabled>' + t('tarot.step.flip') + '</button>' +
      '</div></div>';

    state.flipped = 0;
    flippedCount = 0;

    el.stage = document.getElementById('stage');
    el.slots = document.getElementById('slots');
    el.hub = document.getElementById('fanhub');
    el.wrap = document.getElementById('fanwrap');
    el.hint = document.getElementById('stage-hint');
    el.count = document.getElementById('stage-count');
    el.reveal = document.getElementById('reveal');

    bindFan();
    bindSlots();
    document.getElementById('back').addEventListener('click', function () {
      state.phase = 'setup'; render();
    });
    el.reveal.addEventListener('click', function () {
      var first = el.slots.querySelector('.slot:not(.filled)');
      if (first) { ui.toast(TU('pickAll')); return; }
      el.stage.classList.add('flipping');
      ui.toast(t('tarot.flipHint'));
    });
  }

  /* 부채꼴에 펼쳐 보이는 카드 수. 나머지 카드는 아래 덱 더미로 쌓이며 같은 78장 덱에 속합니다. */
  var FAN_MAX = 24;
  function fanCard(id, i, back) {
    var fan = i < FAN_MAX;
    var a = fan ? (-55 + (110 / (FAN_MAX - 1)) * i) : (((i - FAN_MAX) % 9) - 4) * 0.5;
    var style = '--a:' + a.toFixed(2) + 'deg;--i:' + i + ';';
    if (fan) {
      style += 'z-index:' + (10 + i) + ';';
    } else {
      var k = i - FAN_MAX;
      style += 'left:' + (-32 + k * 0.6).toFixed(1) + 'px;bottom:' + ((k % 3) * 0.4).toFixed(1) + 'px;z-index:' + (1 + Math.floor(k / 9)) + ';';
    }
    return '<button class="fan-card' + (fan ? '' : ' deck-pile') + '" data-id="' + id + '" data-i="' + i + '" style="' + style + '" aria-label="' + esc(TU('cardN', { n: i + 1 })) + '">' +
      '<span class="fc-face" style="background-image:url(\'' + back + '\')"></span></button>';
  }

  function bindFan() {
    var hub = el.hub;
    var startX = 0, startOffset = 0, moved = false, downAt = 0;

    hub.addEventListener('click', function (e) {
      var b = e.target.closest('.fan-card');
      if (!b || moved) return;
      pickCard(b);
    });

    hub.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); fanOffset = Math.max(-30, fanOffset - 6); applyFan(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); fanOffset = Math.min(30, fanOffset + 6); applyFan(); }
      if (e.key === 'Enter' || e.key === ' ') {
        var b = e.target.closest('.fan-card');
        if (b) { e.preventDefault(); pickCard(b); }
      }
    });

    el.wrap.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.fan-card') && e.pointerType === 'mouse') return;
      drag = { x: e.clientX, offset: fanOffset };
      moved = false; downAt = Date.now();
      startX = e.clientX; startOffset = fanOffset;
    });
    el.wrap.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 8) moved = true;
      fanOffset = Math.max(-32, Math.min(32, drag.offset + dx * 0.16));
      applyFan();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      el.wrap.addEventListener(ev, function () {
        drag = null;
        setTimeout(function () { moved = false; }, 30);
      });
    });
  }

  function applyFan() {
    if (!el.hub) return;
    el.hub.style.setProperty('--off', fanOffset.toFixed(2) + 'deg');
  }

  function pickCard(btn) {
    if (state.picked.length >= state.count || state.phase !== 'pick') return;
    var id = btn.getAttribute('data-id');
    if (state.picked.indexOf(id) >= 0) return;
    state.picked.push(id);
    btn.classList.add('picked', 'gone');
    SFX.play('pick');
    SFX.vibrate(12);
    preloadFront(cardById(id));
    var slotIndex = state.picked.length - 1;
    var slot = el.slots.querySelector('[data-slot="' + slotIndex + '"]');
    flyToSlot(btn, slot, id, slotIndex);
    el.count.textContent = state.picked.length + ' / ' + state.count;
    if (state.picked.length >= state.count) {
      el.hint.textContent = TU('pickDone');
      el.stage.classList.add('all-picked');
      el.reveal.disabled = false;
      el.reveal.textContent = TU('revealBtn');
      SFX.vibrate(18);
    }
  }

  function preloadFront(card) {
    var url = cardImage(card, false);
    if (!url) return;
    var img = new Image();
    img.src = url;
    if (img.decode) img.decode().catch(function () { });
  }

  /* FLIP: 카드의 현재 위치(First) → 슬롯 위치(Last) → 역변환 → 재생 */
  function flyToSlot(fromEl, slot, cardId, index) {
    if (!slot) return;
    slot.classList.add('filled', 'flying-in');
    slot.setAttribute('data-card', cardId);
    var first = fromEl.getBoundingClientRect();
    var last = slot.querySelector('.slot-card').getBoundingClientRect();
    if (reduceMotion || !first.width) { setTimeout(function () { slot.classList.remove('flying-in'); }, 30); return; }
    var ghost = document.createElement('span');
    ghost.className = 'fly-ghost';
    ghost.style.cssText = 'position:fixed;left:' + first.left + 'px;top:' + first.top + 'px;width:' + first.width + 'px;height:' + first.height + 'px;' +
      'background-image:url(\'' + deck().back + '\');background-size:cover;border-radius:10px;z-index:9999;pointer-events:none;' +
      'transition:transform .42s cubic-bezier(.2,.8,.2,1),opacity .42s ease;';
    document.body.appendChild(ghost);
    var dx = last.left - first.left + (last.width - first.width) / 2;
    var dy = last.top - first.top + (last.height - first.height) / 2;
    var sx = last.width / first.width;
    requestAnimationFrame(function () {
      ghost.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ')';
    });
    setTimeout(function () {
      ghost.style.opacity = '0';
      slot.classList.remove('flying-in');
      setTimeout(function () { ghost.remove(); }, 240);
    }, 420);
  }

  function bindSlots() {
    el.slots.addEventListener('click', function (e) {
      var slot = e.target.closest('.slot');
      if (!slot) return;
      if (!slot.classList.contains('filled')) {
        ui.toast(TU('pickFirst'));
        return;
      }
      if (!el.stage.classList.contains('all-picked')) return;
      flipSlot(slot);
    });
    el.slots.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var slot = e.target.closest('.slot');
      if (!slot || !slot.classList.contains('filled')) return;
      e.preventDefault();
      flipSlot(slot);
    });
  }

  var flippedCount = 0;
  function flipSlot(slot) {
    if (slot.classList.contains('flipped')) return;
    if (flippedCount >= state.count) return;
    var id = slot.getAttribute('data-card');
    var card = cardById(id);
    var rev = !!state.reversed[id];
    buildFront(slot, card, rev);
    slot.classList.add('flipped');
    SFX.play('flip');
    SFX.vibrate(12);
    flippedCount += 1;
    state.flipped = flippedCount;
    if (flippedCount >= state.count) {
      setTimeout(showSummary, reduceMotion ? 60 : 600);
    }
  }

  function buildFront(slot, card, rev) {
    var front = slot.querySelector('.slot-front');
    if (!front) return;
    var url = cardImage(card, true) || cardImage(card, false);
    var nm = cardName(card);
    front.classList.toggle('reverse', rev);
    front.classList.toggle('has-image', !!url);
    front.innerHTML =
      (url ? '<span class="sf-img" style="background-image:url(\'' + url + '\')"></span>' : '') +
      '<span class="sf-text">' +
      '<b>' + esc(nm) + '</b>' +
      '<small>' + card.num + ' · ' + esc(card.en) + '</small>' +
      '<em class="' + (rev ? 'dn' : 'up') + '">' + (rev ? t('dex.reversed') : t('dex.upright')) + '</em>' +
      '</span>' +
      '<span class="sf-badge ' + (rev ? 'dn' : 'up') + '">' + (rev ? t('dex.reversed').slice(0, 1) : t('dex.upright').slice(0, 1)) + '</span>';
    var img = new Image();
    img.onerror = function () { front.classList.add('image-failed'); front.classList.remove('has-image'); };
    if (url) img.src = url;
  }

  function showSummary() {
    var stage = el.stage;
    if (!stage || document.getElementById('tarot-summary')) return;
    var sp = spread();
    var spT = SP(sp);
    var picked = state.picked.map(function (id) { return { card: cardById(id), reversed: !!state.reversed[id] }; });

    /* 럭키 리딩 판정 (data/tarot-fx.json rareRate, 없으면 config) */
    var rareRate = FX && typeof FX.rareRate === 'number' ? FX.rareRate : KPF.config.val('tarot.rareRate', 0.03);
    state.rare = Math.random() < Number(rareRate);
    if (state.rare) {
      state.lucky = true;
      var badges = S.setting('luckyBadges') || [];
      badges.unshift({ date: SJ.isoDate(todayParts()), spread: sp.id });
      S.setSetting('luckyBadges', badges.slice(0, 50));
      SFX.play('lucky');
      ui.toast('✨ ' + t('tarot.lucky') + ' · ' + t('tarot.luckyBadge'), 3800);
    }

    /* 78장 엔진 데이터가 아직이면 기다렸다가(보통 이미 도착) 결과를 그립니다. */
    var waiter = ENGINE.promise || Promise.resolve(false);
    waiter.then(function () { renderSummary(picked, sp, spT); });
  }

  /* 엔진 호출 — 실패하면 null(기존 문장 폴백) */
  function composeOut(picked, sp) {
    if (!ENGINE.ready || !window.KStarTarot) return null;
    try {
      var out = KStarTarot.compose({
        cards: picked.map(function (p) { return { id: p.card.id, reversed: !!p.reversed }; }),
        theme: sp.themeKey || sp.id,
        lang: I ? I.current() : 'ko',
        positions: SP(sp).positions.slice(0, picked.length)
      });
      if (!out || !out.synthesis || !out.perCard) return null;
      return out;
    } catch (e) { return null; }
  }

  function renderSummary(picked, sp, spT) {
    var stage = el.stage;
    if (!stage || document.getElementById('tarot-summary')) return;
    var out = composeOut(picked, sp);
    var summary = out ? out.synthesis.text : buildSummary(picked, sp);
    var action = out ? out.action : '';

    var box = document.createElement('div');
    box.id = 'tarot-summary';
    box.className = 'card tight mt12 ' + (state.rare ? 'lucky-reading' : '');
    box.innerHTML =
      (state.rare ? '<div class="lucky-ribbon">✨ ' + t('tarot.lucky') + '</div>' : '') +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + esc(out ? out.synthesis.title : t('tarot.summary')) + '</div>' +
      '<p class="small" style="margin:6px 0 0;line-height:1.75">' + esc(summary) + '</p>' +
      (action ? '<p class="small" style="margin:10px 0 0;font-weight:700;color:var(--gold)">' + esc(action) + '</p>' : '') +
      '<p class="tiny muted" style="margin:8px 0 0">' + esc(spT.closing) + '</p>' +
      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow" id="again">🔄 ' + t('tarot.again') + '</button>' +
      '<button class="btn grow ghost" id="copy">' + t('tarot.copy') + '</button>' +
      '</div>' +
      '<div class="row mt8" style="gap:8px">' +
      '<button class="btn grow" id="photocard">📸 ' + t('tarot.saveCard') + '</button>' +
      '<button class="btn grow ghost" id="sharecard">' + t('tarot.shareCard') + '</button>' +
      '</div>';

    /* 카드별 해석 → 종합운세 → 오늘 할 일 순서 */
    stage.appendChild(interpretations(picked, sp, out));
    stage.appendChild(box);
    /* 도감 기록 + 오늘의 미션(타로 1장) — Phase 5-2 */
    try {
      picked.forEach(function (p) { S.recordDex(p.card.id, p.reversed); });
      S.completeMission('tarot');
    } catch (e) { }
    var adHost = document.createElement('div');
    adHost.innerHTML = ui.adSlot('result');
    if (adHost.firstChild) stage.appendChild(adHost.firstChild);
    var rev = document.getElementById('reveal');
    if (rev) rev.style.display = 'none';
    setTimeout(function () { ui.reveal(); }, 60);
    box.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });

    document.getElementById('again').addEventListener('click', function () { state.phase = 'setup'; render(); });
    document.getElementById('copy').addEventListener('click', function () { copyResult(picked, sp, out); });
    document.getElementById('photocard').addEventListener('click', function () { shareCard(picked, sp, out, false); });
    document.getElementById('sharecard').addEventListener('click', function () { shareCard(picked, sp, out, true); });

    ui.track('tarot_complete', { spread: sp.id, cards: state.count, lucky: state.rare });
  }

  function todayParts() { return SJ.todayParts(); }

  /* 카드별 해석 (접지 않고 바로 보이되, 결과 아래에 둡니다) */
  function interpretations(picked, sp, out) {
    var m = sp.id === 'idol' ? idol() : null;
    var spT = SP(sp);
    var wrap = document.createElement('section');
    wrap.className = 'section tarot-result';
    wrap.innerHTML = picked.map(function (p, i) {
      var pos = spT.positions[i] || TU('cardN', { n: i + 1 });
      var c = p.card;
      var kw = (p.reversed ? c.keywords.rev : c.keywords.up) || [];
      var engineText = out && out.perCard[i] ? out.perCard[i].text : '';
      var ct = engineText ? null : cardTextOf(c, sp.themeKey, p.reversed);
      var nm = cardName(c);
      return '<div class="tarot-block in">' +
        '<div class="pos">' + esc(pos) + '</div>' +
        '<h4>' + esc(nm) + (p.reversed ? ' <span class="tiny muted">' + esc(t('dex.reversed')) + '</span>' : '') +
        (c.en && nm !== c.en ? ' <span class="tiny muted">' + esc(c.en) + '</span>' : '') + '</h4>' +
        '<div class="kw">' + kw.map(function (k) { return '<span>' + esc(KW(k)) + '</span>'; }).join('') + '</div>' +
        '<p>' + esc(engineText || ct.text) + '</p>' +
        (m ? '<p class="tiny" style="margin-top:8px;color:var(--violet-2)">' + esc(m.name) + ' · ' + TU('biasBasis') + ': ' + esc(idolCardLine(m, c, p.reversed)) + '</p>' : '') +
        (engineText ? '' : '<p class="tiny muted" style="margin-top:8px">' + esc(ct.advice) + '</p>') +
        '</div>';
    }).join('') +
      (m ? '<p class="tiny muted" style="margin:6px 0 0">' + esc(idolLine(m)) + '</p>' : '');
    return wrap;
  }

  /* 카드 이름·해석을 현재 언어로 (data/messages/{lang}/tarot.json → en → ko) */
  function cardTextOf(card, themeKey, reversed) {
    if (KPF.messages && KPF.messages.cardText) {
      try { return KPF.messages.cardText(card, themeKey, reversed); } catch (e) { }
    }
    var theme = card.themes && card.themes[themeKey];
    return {
      name: card.name,
      text: (theme && (reversed ? theme.reversed : theme.upright)) || (reversed ? card.reversed : card.upright),
      advice: card.advice
    };
  }
  function cardName(card) {
    var lang = I ? I.current() : 'ko';
    var mn = card && ENGINE.minorNames[card.id];
    if (mn) return mn[lang] || mn.en || mn.ko || card.en || card.name;
    try { return cardTextOf(card, null, false).name || card.name; } catch (e) { return card.name; }
  }

  /* 아이돌 궁합 타로: 카드 해석에 선택 아이돌의 기운을 실제로 반영 */
  function idolCardLine(m, card, reversed) {
    var isj = U.idolSaju(m);
    if (!isj) return '';
    var elName = isj.dayMaster.element;
    var cardEl = card.element || '';
    var same = cardEl.indexOf(elName) >= 0;
    var rel = same ? TU('relSame') : TU('relGives');
    return TU('cardFlow', { name: m.name, el: EL(elName), cel: EL(cardEl), rel: rel }) + ' ' +
      (reversed ? TU('toneIn') : TU('toneOut'));
  }

  function copyResult(picked, sp, out) {
    var spT = SP(sp);
    var summary = out ? out.synthesis.text : buildSummary(picked, sp);
    var text = '[' + spT.name + '] ' + SJ.isoDate(SJ.todayParts()) + '\n' +
      (state.question ? 'Q. ' + state.question + '\n' : '') +
      picked.map(function (p, i) {
        return (spT.positions[i] || TU('cardN', { n: i + 1 })) + ': ' + cardName(p.card) + ' (' + (p.reversed ? t('dex.reversed') : t('dex.upright')) + ')';
      }).join('\n') + '\n' + summary + '\n' + (out ? out.action + '\n' : '') + '— K-STAR';
    ui.copyText(text).then(function (ok) { ui.toast(ok ? TU('copyOk') : TU('copyFail')); });
  }

  function shareCard(picked, sp, out, shareNow) {
    var spT = SP(sp);
    var summary = out ? out.synthesis.text : buildSummary(picked, sp);
    ui.track('share_click', { template: 'tarot', spread: sp.id });
    try { S.completeMission('share'); } catch (e) { }
    var data = {
      template: 'tarot',
      cards: picked.map(function (p, i) {
        return {
          name: cardName(p.card), en: p.card.en, num: p.card.num, reversed: p.reversed,
          position: spT.positions[i] || TU('cardN', { n: i + 1 }),
          image: cardImage(p.card, true) || cardImage(p.card, false)
        };
      }),
      title: spT.name,
      message: summary + (out ? '\n' + out.action : ''),
      question: state.question || '',
      revTag: TU('revTag'),
      date: SJ.isoDate(SJ.todayParts()),
      site: 'kpop-fortune',
      lucky: state.rare,
      filename: 'kpop-tarot-' + SJ.isoDate(SJ.todayParts())
    };
    if (KPF.shareCard && KPF.shareCard.open) {
      KPF.shareCard.open(data, { autoShare: shareNow });
      grantShareReward();
      return;
    }
    ui.modal({ title: TU('photoTitle'), body: '<p class="small muted">' + TU('photoFail') + '</p>' });
  }

  function grantShareReward() {
    var key = SJ.isoDate(SJ.todayParts());
    var map = S.setting('shareRewards') || {};
    var count = map[key] || 0;
    var limit = Number(KPF.config.val('starRules.shareDailyLimit', 3));
    if (count >= limit) return;
    map[key] = count + 1;
    S.setSetting('shareRewards', map);
    S.addStars(Number(KPF.config.val('starRules.share', 1)), 'share');
    ui.toast(TU('shareReward', { n: Number(KPF.config.val('starRules.share', 1)) }));
  }

  function buildSummary(picked, sp) {
    var ups = picked.filter(function (p) { return !p.reversed; }).length;
    var revs = picked.length - ups;
    var tone = ups === picked.length ? TU('sumAllUp') :
      revs === picked.length ? TU('sumAllRev') :
        TU('sumMixed');
    var counts = {};
    picked.forEach(function (p) { counts[p.card.element] = (counts[p.card.element] || 0) + 1; });
    var mainEl = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var elText = mainEl ? TU('elStrong', { el: EL(mainEl) }) : '';
    var first = picked[0];
    return TU('sumStart', {
      name: cardName(first.card),
      rev: first.reversed ? TU('revTag') : '',
      tone: tone, el: elText
    });
  }

  /* ---------- 결과 해석 블록 ---------- */
  function renderResult() {
    renderStage();
  }
})();
