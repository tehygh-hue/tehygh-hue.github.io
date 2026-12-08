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

  var el = {};           /* 단계별 DOM 참조 (한 번만 생성) */
  var fanOffset = 0;
  var drag = null;
  var holdTimer = null;
  var holdStart = 0;

  function t(k, vars) { return I ? I.t(k, vars) : k; }
  function esc(s) { return ui.escapeHtml(s); }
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
    if (q.freeLeft > 0) return '<span style="color:#6EE7B7;font-weight:700">' + t('tarot.freeLeft') + '</span>';
    return '<span class="muted">오늘 무료 사용 완료 · 추가 뽑기 별 ' + q.cost + '개 또는 리워드 광고(오늘 ' + q.adLeft + '회 남음)</span>';
  }

  /* ---------- 1단계: 주제 선택 ---------- */
  function renderSetup() {
    var sp = spread();
    var q = S.tarotQuota();
    var isIdol = sp.id === 'idol';
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 8px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">' + t('tarot.title') + '</h1>' +
      '<button class="btn sm ghost" id="sfx-toggle">' + (SFX.isMuted() ? '🔇' : '🔊') + '</button>' +
      '</div>' +
      '<p class="small muted" style="margin:0 0 6px">' + t('tarot.subtitle') + '</p>' +
      '<p class="tiny" style="margin:0 0 14px">' + quotaLine() + ' · 보유 별 ' + q.stars + '개</p>' +
      '<div class="spread-list" id="spreads">' + D.spreads.map(function (s) {
        return '<button class="spread-item ' + (s.id === state.spreadId ? 'on' : '') + '" data-sp="' + s.id + '">' +
          '<div class="e">' + s.emoji + '</div><b>' + esc(s.name) + '</b>' +
          '<span class="d">' + esc(s.desc) + '</span></button>';
      }).join('') + '</div>' +
      (isIdol ? idolPicker() : '') +
      '<div class="card mt16">' +
      '<div class="tiny muted" style="margin-bottom:8px">카드 장수</div>' +
      '<div class="seg" id="counts">' +
      '<button data-c="1" class="' + (state.count === 1 ? 'on' : '') + '">1장 (간단)</button>' +
      '<button data-c="3" class="' + (state.count === 3 ? 'on' : '') + '">3장 (상세)</button>' +
      '</div>' +
      '<p class="small mt12" style="margin:12px 0 0;line-height:1.7">' + esc(sp.intro) + '</p>' +
      '<div class="row wrap mt12" style="gap:6px">' + sp.positions.slice(0, state.count).map(function (p) {
        return '<span class="tag">' + esc(p) + '</span>';
      }).join('') + '</div>' +
      '<button class="btn primary block" id="begin">🔮 ' + t('tarot.step.question') + '</button>' +
      '</div>' +
      '<p class="tiny muted center mt12">카드는 무작위로 섞이며, 정·역방향도 함께 뽑힙니다.</p>';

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
      '<div class="tiny muted" style="margin-bottom:8px">궁합을 볼 아이돌 (해석에 이름·오행·일간이 반영됩니다)</div>' +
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
    if (!saju) return m.name + '의 기본 타입은 ' + isj.dayMaster.name + ' ' + isj.dayMaster.element + ' 기운입니다.';
    var rel = SJ.elemRelation(saju.dayMaster.elementIndex, isj.dayMaster.elementIndex);
    var relKo = { 상생: '서로 돕는', 피생: '도움을 주는', 비화: '같은 결', 상극: '부딪히는', 피극: '누르는' }[rel];
    return m.name + '은 ' + isj.dayMaster.element + ' 기운, 나는 ' + saju.dayMaster.element + ' 기운 — 두 기운은 ' + relKo + ' 사이입니다.';
  }

  /* ---------- 뽑기 게이트 (1일 1회 무료 / 별) ---------- */
  function gateDraw() {
    var q = S.tarotQuota();
    if (q.freeLeft > 0) { S.useTarotFree(); state.phase = 'question'; render(); return; }
    if (q.stars >= q.cost) {
      ui.modal({
        title: '추가 뽑기',
        body: '<p class="small muted">오늘의 무료 뽑기를 사용했어요. 별 ' + q.cost + '개로 한 번 더 뽑을까요?</p>' +
          '<p class="tiny muted">보유 별 ' + q.stars + '개</p>' +
          '<button class="btn primary block" id="pay-stars">별 ' + q.cost + '개 사용하고 뽑기</button>' +
          '<button class="btn ghost block" id="pay-ad">광고 보고 뽑기 (오늘 ' + q.adLeft + '회)</button>',
        onMount: function (w) {
          w.querySelector('#pay-stars').addEventListener('click', function () {
            if (S.useTarotStars()) { ui.closeModal(); ui.toast('별 ' + q.cost + '개를 사용했어요'); state.phase = 'question'; render(); }
            else ui.toast('별이 부족합니다');
          });
          w.querySelector('#pay-ad').addEventListener('click', function () { ui.closeModal(); playRewardAd(beginDraw); });
        }
      });
      return;
    }
    if (q.adLeft > 0) { playRewardAd(beginDraw); return; }
    ui.modal({
      title: '오늘의 타로는 여기까지',
      body: '<p class="small muted">무료 뽑기는 하루 1장입니다. 내일 다시 만나요.</p>' +
        '<a class="btn primary block" href="premium.html#earn">별 모으러 가기</a>'
    });
  }

  function beginDraw() { state.phase = 'question'; render(); }

  function playRewardAd(done) {
    var wrap = ui.modal({
      title: '리워드 광고 (데모)',
      body: '<div class="ad-box" id="ad-box"><div class="ad-ico">🎬</div><p class="small muted">광고 시청 중… <b id="ad-t">3</b>초</p></div>',
      onMount: function (w) {
        var n = 3;
        var timer = setInterval(function () {
          n -= 1;
          var node = w.querySelector('#ad-t');
          if (node) node.textContent = n;
          if (n <= 0) {
            clearInterval(timer);
            if (S.useTarotAd()) { ui.closeModal(); ui.toast('리워드 광고 완료 · 1회 추가'); done(); }
            else { ui.closeModal(); ui.toast('오늘 광고 시청 한도를 넘었어요'); }
          }
        }, 1000);
        wrap._timer = timer;
      }
    });
  }

  /* ---------- 2단계: 질문 떠올리기 (3초 숨쉬기) ---------- */
  function renderQuestion() {
    var sp = spread();
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 2px">' +
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + sp.emoji + ' ' + esc(sp.name) + '</h1>' +
      '<span class="tiny muted">1 / 5</span>' +
      '</div>' +
      '<div class="card mt12 breathe-card">' +
      '<div class="breathe-orb" id="orb"><span>3</span></div>' +
      '<h3 style="margin:14px 0 4px;font-size:16px">' + t('tarot.step.question') + '</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' + t('tarot.question.hint') + '</p>' +
      '<div class="field"><label>질문 (선택)</label>' +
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
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + sp.emoji + ' ' + esc(sp.name) + '</h1>' +
      '<span class="tiny muted">2 / 5</span>' +
      '</div>' +
      '<div class="card mt12 center shuffle-card">' +
      '<div class="deck-stack" id="deckstack">' + Array.from({ length: 5 }).map(function (_, i) {
        return '<span class="deck-back" style="--i:' + i + '"></span>';
      }).join('') + '</div>' +
      '<h3 style="margin:16px 0 4px;font-size:16px">' + t('tarot.step.shuffle') + '</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' + t('tarot.shuffleHint') + '</p>' +
      '<button class="btn primary block hold-btn" id="hold">' +
      '<span class="hold-fill" id="holdfill"></span><span class="hold-label">길게 눌러 섞기</span></button>' +
      '<p class="tiny muted" style="margin:10px 0 0" id="shhint">1.2초 이상 누르면 카드가 섞여요.</p>' +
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
      stack.classList.add('shuffling');
      SFX.play('shuffle');
      hint.textContent = '섞는 중…';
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
        stack.classList.remove('shuffling');
        fill.style.width = '0%';
        hint.textContent = '조금 더 길게(1.2초 이상) 눌러 주세요.';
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
      stack.classList.add('done');
      setTimeout(function () { startPick(); }, reduceMotion ? 120 : 520);
    }

    ['pointerdown', 'touchstart'].forEach(function (ev) { hold.addEventListener(ev, startHold, { passive: false }); });
    ['pointerup', 'pointerleave', 'pointercancel', 'touchend'].forEach(function (ev) { hold.addEventListener(ev, endHold); });
    hold.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') startHold(e); });
    hold.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') endHold(); });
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
    var need = state.count;
    var back = deck().back;
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 2px">' +
      '<h1 style="margin:0;font-size:19px;letter-spacing:-.03em">' + sp.emoji + ' ' + esc(sp.name) + '</h1>' +
      '<span class="tiny muted" id="stage-count">' + state.picked.length + ' / ' + need + '</span>' +
      '</div>' +
      '<div class="tarot-stage" id="stage">' +
      '<div class="slot-row" id="slots">' + Array.from({ length: need }).map(function (_, i) {
        return '<button class="slot" data-slot="' + i + '" aria-label="' + esc(sp.positions[i] || ('카드 ' + (i + 1))) + '">' +
          '<span class="slot-pos">' + esc(sp.positions[i] || ('카드 ' + (i + 1))) + '</span>' +
          '<span class="slot-card"><span class="slot-inner">' +
          '<span class="slot-face slot-back" style="background-image:url(\'' + back + '\')">✦</span>' +
          '<span class="slot-face slot-front"></span>' +
          '</span></span></button>';
      }).join('') + '</div>' +
      '<p class="tiny muted center" id="stage-hint" style="margin:8px 0 0">' + t('tarot.pickHint') + '</p>' +
      '<div class="fan-wrap" id="fanwrap">' +
      '<div class="fan-hub" id="fanhub">' + state.deck.map(function (id, i) {
        var angle = -55 + (110 / Math.max(1, state.deck.length - 1)) * i;
        return '<button class="fan-card" data-id="' + id + '" data-i="' + i + '" style="--a:' + angle.toFixed(2) + 'deg" aria-label="카드 ' + (i + 1) + '">' +
          '<span class="fc-face" style="background-image:url(\'' + back + '\')"></span></button>';
      }).join('') + '</div>' +
      '<div class="fan-pivot"></div>' +
      '</div>' +
      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow ghost" id="back">← 주제 다시 고르기</button>' +
      '<button class="btn grow primary" id="reveal" disabled>' + t('tarot.step.flip') + '</button>' +
      '</div></div>';

    state.flipped = 0;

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
      if (first) { ui.toast('카드를 모두 골라 주세요'); return; }
      el.stage.classList.add('flipping');
      ui.toast(t('tarot.flipHint'));
    });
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
      el.hint.textContent = '카드를 모두 골랐어요. 슬롯의 카드를 눌러 뒤집어 보세요.';
      el.stage.classList.add('all-picked');
      el.reveal.disabled = false;
      el.reveal.textContent = '카드 뒤집기 →';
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
        ui.toast('카드를 먼저 골라 주세요');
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
      '<em class="' + (rev ? 'dn' : 'up') + '">' + (rev ? '역방향' : '정방향') + '</em>' +
      '</span>' +
      '<span class="sf-badge ' + (rev ? 'dn' : 'up') + '">' + (rev ? '역' : '정') + '</span>';
    var img = new Image();
    img.onerror = function () { front.classList.add('image-failed'); front.classList.remove('has-image'); };
    if (url) img.src = url;
  }

  function showSummary() {
    var stage = el.stage;
    if (!stage || document.getElementById('tarot-summary')) return;
    var sp = spread();
    var picked = state.picked.map(function (id) { return { card: cardById(id), reversed: state.reversed[id] }; });
    var summary = buildSummary(picked, sp);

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

    var box = document.createElement('div');
    box.id = 'tarot-summary';
    box.className = 'card tight mt12 ' + (state.rare ? 'lucky-reading' : '');
    box.innerHTML =
      (state.rare ? '<div class="lucky-ribbon">✨ ' + t('tarot.lucky') + '</div>' : '') +
      '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">' + t('tarot.summary') + '</div>' +
      '<p class="small" style="margin:6px 0 0;line-height:1.75">' + esc(summary) + '</p>' +
      '<p class="tiny muted" style="margin:8px 0 0">' + esc(sp.closing) + '</p>' +
      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow" id="again">🔄 ' + t('tarot.again') + '</button>' +
      '<button class="btn grow ghost" id="copy">' + t('tarot.copy') + '</button>' +
      '</div>' +
      '<div class="row mt8" style="gap:8px">' +
      '<button class="btn grow" id="photocard">📸 ' + t('tarot.saveCard') + '</button>' +
      '<button class="btn grow ghost" id="sharecard">' + t('tarot.shareCard') + '</button>' +
      '</div>';

    stage.appendChild(box);
    stage.appendChild(interpretations(picked, sp));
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
    document.getElementById('copy').addEventListener('click', function () { copyResult(picked, sp, summary); });
    document.getElementById('photocard').addEventListener('click', function () { shareCard(picked, sp, summary, false); });
    document.getElementById('sharecard').addEventListener('click', function () { shareCard(picked, sp, summary, true); });

    ui.track('tarot_complete', { spread: sp.id, cards: state.count, lucky: state.rare });
  }

  function todayParts() { return SJ.todayParts(); }

  /* 카드별 해석 (접지 않고 바로 보이되, 결과 아래에 둡니다) */
  function interpretations(picked, sp) {
    var m = sp.id === 'idol' ? idol() : null;
    var wrap = document.createElement('section');
    wrap.className = 'section tarot-result';
    wrap.innerHTML = picked.map(function (p, i) {
      var pos = sp.positions[i] || ('카드 ' + (i + 1));
      var c = p.card;
      var ct = cardTextOf(c, sp.themeKey, p.reversed);
      var kw = (p.reversed ? c.keywords.rev : c.keywords.up) || [];
      return '<div class="tarot-block in">' +
        '<div class="pos">' + esc(pos) + '</div>' +
        '<h4>' + esc(ct.name) + ' <span class="tiny muted">' + esc(c.en) + '</span></h4>' +
        '<div class="kw">' + kw.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div>' +
        '<p>' + esc(ct.text) + '</p>' +
        (m ? '<p class="tiny" style="margin-top:8px;color:var(--violet-2)">' + esc(m.name) + ' 기준: ' + esc(idolCardLine(m, c, p.reversed)) + '</p>' : '') +
        '<p class="tiny muted" style="margin-top:8px">Tip · ' + esc(ct.advice) + '</p>' +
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
    try { return cardTextOf(card, null, false).name || card.name; } catch (e) { return card.name; }
  }

  /* 아이돌 궁합 타로: 카드 해석에 선택 아이돌의 기운을 실제로 반영 */
  function idolCardLine(m, card, reversed) {
    var isj = U.idolSaju(m);
    if (!isj) return '';
    var elName = isj.dayMaster.element;
    var cardEl = card.element || '';
    var map = { 목: '성장과 시작', 화: '열정과 표현', 토: '안정과 신뢰', 금: '정리와 기준', 수: '흐름과 감정' };
    var same = cardEl.indexOf(elName) >= 0;
    var tone = reversed ? '지금은 그 기운을 안으로 모으는 시기' : '지금 그 기운이 밖으로 잘 나오는 시기';
    return m.name + '의 ' + elName + ' 기운은 ' + (map[elName] || '균형') + '의 결이에요. ' +
      (same ? '이 카드의 ' + cardEl + ' 기운과 같은 결이라 해석이 더 직접적으로 닿아요. ' : '') + tone + '예요.';
  }

  function copyResult(picked, sp, summary) {
    var text = '[' + sp.name + '] ' + SJ.isoDate(SJ.todayParts()) + '\n' +
      (state.question ? 'Q. ' + state.question + '\n' : '') +
      picked.map(function (p, i) {
        return (sp.positions[i] || ('카드' + (i + 1))) + ': ' + p.card.name + ' (' + (p.reversed ? '역방향' : '정방향') + ')';
      }).join('\n') + '\n' + summary + '\n— K-STAR 사주 무료 타로';
    ui.copyText(text).then(function (ok) { ui.toast(ok ? '결과를 복사했어요' : '복사를 지원하지 않는 브라우저입니다'); });
  }

  function shareCard(picked, sp, summary, shareNow) {
    ui.track('share_click', { template: 'tarot', spread: sp.id });
    try { S.completeMission('share'); } catch (e) { }
    var data = {
      template: 'tarot',
      cards: picked.map(function (p, i) {
        return {
          name: p.card.name, en: p.card.en, num: p.card.num, reversed: p.reversed,
          position: sp.positions[i] || ('카드 ' + (i + 1)),
          image: cardImage(p.card, true) || cardImage(p.card, false)
        };
      }),
      title: sp.name,
      message: summary,
      question: state.question || '',
      date: SJ.isoDate(SJ.todayParts()),
      site: 'kpop-fortune · 무료 타로',
      lucky: state.rare,
      filename: 'kpop-tarot-' + SJ.isoDate(SJ.todayParts())
    };
    if (KPF.shareCard && KPF.shareCard.open) {
      KPF.shareCard.open(data, { autoShare: shareNow });
      grantShareReward();
      return;
    }
    ui.modal({ title: '포토카드', body: '<p class="small muted">공유 카드 엔진을 불러오지 못했어요. 결과 복사를 이용해 주세요.</p>' });
  }

  function grantShareReward() {
    var key = SJ.isoDate(SJ.todayParts());
    var map = S.setting('shareRewards') || {};
    var count = map[key] || 0;
    var limit = Number(KPF.config.val('starRules.shareDailyLimit', 3));
    if (count >= limit) return;
    map[key] = count + 1;
    S.setSetting('shareRewards', map);
    S.addStars(Number(KPF.config.val('starRules.share', 1)), '결과 공유');
    ui.toast('공유 보상 · 별 +' + Number(KPF.config.val('starRules.share', 1)));
  }

  function buildSummary(picked, sp) {
    var ups = picked.filter(function (p) { return !p.reversed; }).length;
    var revs = picked.length - ups;
    var tone = ups === picked.length ? '모두 정방향으로 흐름이 열려 있어요.' :
      revs === picked.length ? '모두 역방향이라 지금은 안으로 정리할 시간이에요.' :
        '정·역이 섞여 있어 방향을 정하는 게 중요해요.';
    var counts = {};
    picked.forEach(function (p) { counts[p.card.element] = (counts[p.card.element] || 0) + 1; });
    var mainEl = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var elText = mainEl ? mainEl + ' 기운이 강하게 드러나요.' : '';
    var first = picked[0];
    return first.card.name + (first.reversed ? '(역)' : '') + '으로 시작하는 흐름이에요. ' + tone + ' ' + elText;
  }

  /* ---------- 결과 해석 블록 ---------- */
  function renderResult() {
    renderStage();
  }
})();
