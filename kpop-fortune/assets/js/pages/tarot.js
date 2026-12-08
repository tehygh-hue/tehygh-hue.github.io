/* 무료 타로 — 7종 스프레드, 1/3장 선택, 3D 뒤집기 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju;
  ui.boot('tarot');

  var root = document.getElementById('tarot-root');
  var D = null;
  var state = {
    spreadId: new URLSearchParams(location.search).get('spread') || 'today',
    count: null,
    phase: 'setup',
    deck: [],
    picked: [],
    reversed: {}
  };

  KPF.data.load().then(function (data) {
    D = data.tarot;
    if (!D.spreads.some(function (s) { return s.id === state.spreadId; })) state.spreadId = D.spreads[0].id;
    state.count = spread().cards;
    render();
  });

  function spread() {
    return D.spreads.filter(function (s) { return s.id === state.spreadId; })[0] || D.spreads[0];
  }

  function render() {
    if (state.phase === 'setup') return renderSetup();
    if (state.phase === 'fan') return renderFan();
    return renderResult();
  }

  /* ---------- 1단계: 주제 선택 ---------- */
  function renderSetup() {
    var sp = spread();
    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">무료 타로</h1>' +
      '<p class="small muted" style="margin:0 0 14px">주제를 고르고 카드를 뽑아 보세요. 메이저 아르카나 22장.</p>' +
      '<div class="spread-list" id="spreads">' + D.spreads.map(function (s) {
        return '<button class="spread-item ' + (s.id === state.spreadId ? 'on' : '') + '" data-sp="' + s.id + '">' +
          '<div class="e">' + s.emoji + '</div><b>' + ui.escapeHtml(s.name) + '</b>' +
          '<span class="d">' + ui.escapeHtml(s.desc) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="card mt16">' +
      '<div class="tiny muted" style="margin-bottom:8px">카드 장수</div>' +
      '<div class="seg" id="counts">' +
      '<button data-c="1" class="' + (state.count === 1 ? 'on' : '') + '">1장 (간단)</button>' +
      '<button data-c="3" class="' + (state.count === 3 ? 'on' : '') + '">3장 (상세)</button>' +
      '</div>' +
      '<p class="small mt12" style="margin:12px 0 0;line-height:1.7">' + ui.escapeHtml(sp.intro) + '</p>' +
      '<div class="row wrap mt12" style="gap:6px">' + sp.positions.slice(0, state.count).map(function (p) {
        return '<span class="tag">' + ui.escapeHtml(p) + '</span>';
      }).join('') + '</div>' +
      '<button class="btn primary block" id="shuffle">🔮 카드 섞고 뽑기</button>' +
      '</div>' +
      '<p class="tiny muted center mt12">카드는 무작위로 섞이며, 정·역방향도 함께 뽑힙니다.</p>';

    root.querySelector('#spreads').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sp]');
      if (!b) return;
      state.spreadId = b.getAttribute('data-sp');
      state.count = spread().cards;
      render();
    });
    root.querySelector('#counts').addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]');
      if (!b) return;
      state.count = +b.getAttribute('data-c');
      render();
    });
    root.querySelector('#shuffle').addEventListener('click', startFan);
  }

  /* ---------- 2단계: 카드 뽑기 ---------- */
  function shuffledDeck() {
    var deck = D.cards.map(function (c) { return c.id; });
    var rnd = new Uint32Array(deck.length);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(rnd);
    else for (var i = 0; i < rnd.length; i++) rnd[i] = Math.random() * 4294967295;
    for (var j = deck.length - 1; j > 0; j--) {
      var k = rnd[j] % (j + 1);
      var t = deck[j]; deck[j] = deck[k]; deck[k] = t;
    }
    return deck;
  }

  function startFan() {
    state.deck = shuffledDeck();
    state.picked = [];
    state.reversed = {};
    state.deck.forEach(function (id) {
      var r = new Uint32Array(1);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(r);
      else r[0] = Math.random() * 4294967295;
      state.reversed[id] = (r[0] % 2) === 1;
    });
    state.phase = 'fan';
    renderFan();
  }

  function renderFan() {
    var sp = spread();
    var need = state.count;
    var done = state.picked.length;
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 2px">' +
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + sp.emoji + ' ' + ui.escapeHtml(sp.name) + '</h1>' +
      '<span class="tiny muted">' + done + ' / ' + need + ' 선택</span>' +
      '</div>' +
      '<p class="small muted" style="margin:0">마음이 가는 카드를 ' + need + '장 골라 주세요.</p>' +
      '<div class="fan" id="fan">' + state.deck.map(function (id, i) {
        var pickedIdx = state.picked.indexOf(id);
        return '<button class="fan-card ' + (pickedIdx >= 0 ? 'picked' : '') + (pickedIdx < 0 && state.picked.length >= need ? ' dim' : '') +
          '" data-card="' + id + '" aria-label="카드 ' + (i + 1) + '">' +
          (pickedIdx >= 0 ? (pickedIdx + 1) : '✦') + '</button>';
      }).join('') + '</div>' +
      '<div class="row mt12" style="gap:8px">' +
      '<button class="btn grow ghost" id="back">← 주제 다시 고르기</button>' +
      '<button class="btn grow primary" id="reveal" ' + (done < need ? 'disabled' : '') + '>카드 뒤집기</button>' +
      '</div>' +
      (done >= need ? '<p class="tiny muted center mt12">' + ui.escapeHtml(sp.positions.slice(0, need).map(function (p, i) {
        var m = cardById(state.picked[i]);
        return p + ': ' + m.name;
      }).join(' · ')) + '</p>' : '');

    root.querySelector('#fan').addEventListener('click', function (e) {
      var b = e.target.closest('[data-card]');
      if (!b) return;
      var id = +b.getAttribute('data-card');
      var idx = state.picked.indexOf(id);
      if (idx >= 0) state.picked.splice(idx, 1);
      else if (state.picked.length < need) state.picked.push(id);
      if (state.picked.length >= need) ui.toast('카드를 모두 뽑았어요. 뒤집어 보세요!');
      renderFan();
    });
    root.querySelector('#back').addEventListener('click', function () {
      state.phase = 'setup'; render();
    });
    root.querySelector('#reveal').addEventListener('click', function () {
      if (state.picked.length < need) return;
      state.phase = 'result';
      renderResult(true);
    });
  }

  function cardById(id) {
    return D.cards.filter(function (c) { return c.id === id; })[0] || D.cards[0];
  }

  /* ---------- 3단계: 결과 ---------- */
  function renderResult(justRevealed) {
    var sp = spread();
    var picked = state.picked.map(function (id) {
      var c = cardById(id);
      return { card: c, reversed: state.reversed[id] };
    });

    var blocks = picked.map(function (p, i) {
      var pos = sp.positions[i] || ('카드 ' + (i + 1));
      var c = p.card;
      var theme = c.themes && c.themes[sp.themeKey];
      var text = (theme && (p.reversed ? theme.reversed : theme.upright)) || (p.reversed ? c.reversed : c.upright);
      return '<div class="tarot-block" data-reveal>' +
        '<div class="pos">' + ui.escapeHtml(pos) + '</div>' +
        '<h4>' + ui.escapeHtml(c.name) + ' <span class="tiny muted">' + c.en + '</span></h4>' +
        '<div class="kw">' + (p.reversed ? c.keywords.rev : c.keywords.up).map(function (k) {
          return '<span>' + ui.escapeHtml(k) + '</span>';
        }).join('') + '</div>' +
        '<p>' + ui.escapeHtml(text) + '</p>' +
        '<p class="tiny muted" style="margin-top:8px">Tip · ' + ui.escapeHtml(c.advice) + '</p>' +
        '</div>';
    }).join('');

    var summary = buildSummary(picked, sp);

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + sp.emoji + ' ' + ui.escapeHtml(sp.name) + ' 결과</h1>' +
      '<span class="tiny muted">' + state.count + '장</span>' +
      '</div>' +
      '<div class="flip-row" id="fliprow">' + picked.map(function (p, i) {
        var c = p.card;
        return '<div class="flip-card" data-i="' + i + '">' +
          '<div class="flip-inner">' +
          '<div class="flip-face flip-back">✦</div>' +
          '<div class="flip-face flip-front">' +
          '<div class="sym">' + (p.reversed ? '⤵' : '⤴') + '</div>' +
          '<div class="num">' + c.num + '</div>' +
          '<div class="nm">' + ui.escapeHtml(c.name) + '</div>' +
          '<div class="han">' + c.en + '</div>' +
          '<span class="rev ' + (p.reversed ? 'dn' : 'up') + '">' + (p.reversed ? '역방향' : '정방향') + '</span>' +
          '</div></div></div>';
      }).join('') + '</div>' +
      '<div class="card tight">' + '<div class="tiny" style="color:var(--violet-2);font-weight:800;letter-spacing:.06em">종합 리딩</div>' +
      '<p class="small" style="margin:6px 0 0;line-height:1.75">' + ui.escapeHtml(summary) + '</p>' +
      '<p class="tiny muted" style="margin:8px 0 0">' + ui.escapeHtml(sp.closing) + '</p>' +
      '</div>' +
      '<section class="section tarot-result" id="blocks">' + blocks + '</section>' +
      '<div class="row mt16" style="gap:10px">' +
      '<button class="btn grow" id="again">🔄 다시 뽑기</button>' +
      '<button class="btn grow ghost" id="copy">결과 복사</button>' +
      '</div>' +
      '<a class="btn block primary mt12" href="premium.html">상세 리딩 · 궁합 리포트 보기 →</a>' +
      '<a class="btn block ghost" href="match.html">아이돌 사주 궁합 보기 →</a>';

    /* 3D 뒤집기 (stagger) */
    var cards = root.querySelectorAll('.flip-card');
    Array.prototype.forEach.call(cards, function (el, i) {
      if (justRevealed) {
        setTimeout(function () { el.classList.add('flipped'); }, 220 + i * 320);
      } else {
        el.classList.add('flipped');
      }
      el.addEventListener('click', function () { el.classList.toggle('flipped'); });
    });
    setTimeout(function () { ui.reveal(); }, 300);

    root.querySelector('#again').addEventListener('click', function () { state.phase = 'setup'; render(); });
    root.querySelector('#copy').addEventListener('click', function () {
      var text = '[' + sp.name + '] ' + new Date().toISOString().slice(0, 10) + '\n' + picked.map(function (p, i) {
        return (sp.positions[i] || ('카드' + (i + 1))) + ': ' + p.card.name + ' (' + (p.reversed ? '역방향' : '정방향') + ')';
      }).join('\n') + '\n' + summary + '\n— K-STAR 사주 무료 타로';
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { ui.toast('결과를 복사했어요'); });
      else ui.toast('복사를 지원하지 않는 브라우저입니다');
    });
  }

  function buildSummary(picked, sp) {
    var ups = picked.filter(function (p) { return !p.reversed; }).length;
    var revs = picked.length - ups;
    var tone = ups === picked.length ? '모두 정방향으로 흐름이 열려 있습니다.' :
      revs === picked.length ? '모두 역방향이라 지금은 안으로 정리할 시간입니다.' :
        '정·역이 섞여 있어 방향을 정하는 것이 중요합니다.';
    var elements = {};
    picked.forEach(function (p) { elements[p.card.element] = (elements[p.card.element] || 0) + 1; });
    var mainEl = Object.keys(elements).sort(function (a, b) { return elements[b] - elements[a]; })[0];
    var elText = mainEl ? (mainEl + ' 기운이 강하게 드러납니다.') : '';
    var first = picked[0];
    return first.card.name + (first.reversed ? '(역)' : '') + '으로 시작하는 흐름입니다. ' + tone + ' ' + elText;
  }
})();
