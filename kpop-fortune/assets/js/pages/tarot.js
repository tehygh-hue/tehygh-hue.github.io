/* 무료 타로 — 7종 스프레드, 1일 1회 무료, 추가 뽑기는 별/리워드 광고 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user;
  ui.boot('tarot');

  var root = document.getElementById('tarot-root');
  var D = null;
  var members = [];
  var params = new URLSearchParams(location.search);
  var state = {
    spreadId: params.get('spread') || 'today',
    count: null,
    phase: 'setup',
    deck: [],
    picked: [],
    reversed: {},
    idolId: params.get('id') || ''
  };

  KPF.data.load().then(function (data) {
    D = data.tarot;
    members = data.members.filter(function (m) { return m.active !== false; });
    if (!state.idolId && members.length) state.idolId = S.favorites()[0] || members[0].id;
    if (!D.spreads.some(function (s) { return s.id === state.spreadId; })) state.spreadId = D.spreads[0].id;
    state.count = spread().cards;
    render();
  });

  function spread() {
    return D.spreads.filter(function (s) { return s.id === state.spreadId; })[0] || D.spreads[0];
  }
  function idol() { return KPF.data.member(state.idolId); }

  function render() {
    if (state.phase === 'setup') return renderSetup();
    if (state.phase === 'fan') return renderFan();
    return renderResult();
  }

  function quotaLine() {
    var q = S.tarotQuota();
    if (q.freeLeft > 0) return '<span style="color:#6EE7B7;font-weight:700">오늘 무료 1장 남음</span>';
    return '<span class="muted">오늘 무료 사용 완료 · 추가 뽑기 별 ' + q.cost + '개 또는 리워드 광고(오늘 ' + q.adLeft + '회 남음)</span>';
  }

  /* ---------- 1단계: 주제 선택 ---------- */
  function renderSetup() {
    var sp = spread();
    var q = S.tarotQuota();
    var isIdol = sp.id === 'idol';
    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">무료 타로</h1>' +
      '<p class="small muted" style="margin:0 0 6px">주제를 고르고 카드를 뽑아 보세요. 메이저 아르카나 22장.</p>' +
      '<p class="tiny" style="margin:0 0 14px">' + quotaLine() + ' · 보유 별 ' + q.stars + '개</p>' +
      '<div class="spread-list" id="spreads">' + D.spreads.map(function (s) {
        return '<button class="spread-item ' + (s.id === state.spreadId ? 'on' : '') + '" data-sp="' + s.id + '">' +
          '<div class="e">' + s.emoji + '</div><b>' + ui.escapeHtml(s.name) + '</b>' +
          '<span class="d">' + ui.escapeHtml(s.desc) + '</span></button>';
      }).join('') + '</div>' +
      (isIdol ? idolPicker() : '') +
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
    var sel = document.getElementById('idol-select');
    if (sel) sel.addEventListener('change', function () { state.idolId = this.value; state.phase = 'setup'; render(); });
    root.querySelector('#shuffle').addEventListener('click', gateDraw);
  }

  function idolPicker() {
    var m = idol();
    return '<div class="card mt12">' +
      '<div class="tiny muted" style="margin-bottom:8px">궁합을 볼 아이돌 (해석에 이름·오행·일간이 반영됩니다)</div>' +
      '<div class="row" style="gap:10px">' +
      (m ? '<span style="width:52px;flex:none">' + ui.avatar({ name: m.name, groupId: (KPF.data.group(m.group) || {}).name || '', imageUrl: m.imageUrl }, 52) + '</span>' : '') +
      '<select id="idol-select" class="input grow">' + members.map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === state.idolId ? ' selected' : '') + '>' + ui.escapeHtml(x.name) + ' · ' + ui.escapeHtml((KPF.data.group(x.group) || {}).name || '') + '</option>';
      }).join('') + '</select></div>' +
      (m ? '<p class="tiny muted" style="margin:8px 0 0">' + ui.escapeHtml(idolLine(m)) + '</p>' : '') +
      '</div>';
  }

  function idolLine(m) {
    var saju = U.saju();
    var isj = U.idolSaju(m);
    if (!isj) return '';
    if (!saju) return m.name + '의 일간은 ' + isj.dayMaster.name + '(' + isj.dayMaster.hanja + ') ' + isj.dayMaster.element + '입니다.';
    var rel = SJ.elemRelation(saju.dayMaster.elementIndex, isj.dayMaster.elementIndex);
    return m.name + '의 일간은 ' + isj.dayMaster.name + '(' + isj.dayMaster.hanja + ') ' + isj.dayMaster.element +
      ', 내 일간은 ' + saju.dayMaster.name + ' ' + saju.dayMaster.element + ' — 두 기운은 ' + rel + ' 관계입니다.';
  }

  /* ---------- 뽑기 게이트 (1일 1회 무료) ---------- */
  function gateDraw() {
    var q = S.tarotQuota();
    if (q.freeLeft > 0) { S.useTarotFree(); startFan(); return; }
    if (q.stars >= q.cost) {
      ui.modal({
        title: '추가 뽑기',
        body: '<p class="small muted">오늘의 무료 뽑기를 사용했어요. 별 ' + q.cost + '개로 한 번 더 뽑을까요?</p>' +
          '<p class="tiny muted">보유 별 ' + q.stars + '개</p>' +
          '<button class="btn primary block" id="pay-stars">별 ' + q.cost + '개 사용하고 뽑기</button>' +
          '<button class="btn ghost block" id="pay-ad">광고 보고 뽑기 (오늘 ' + q.adLeft + '회)</button>',
        onMount: function (w) {
          w.querySelector('#pay-stars').addEventListener('click', function () {
            if (S.useTarotStars()) { ui.closeModal(); ui.toast('별 ' + q.cost + '개를 사용했어요'); startFan(); }
            else ui.toast('별이 부족합니다');
          });
          w.querySelector('#pay-ad').addEventListener('click', function () {
            ui.closeModal();
            playRewardAd(function () { startFan(); });
          });
        }
      });
      return;
    }
    if (q.adLeft > 0) { playRewardAd(function () { startFan(); }); return; }
    ui.modal({
      title: '오늘의 타로는 여기까지',
      body: '<p class="small muted">무료 뽑기는 하루 1장입니다. 내일 다시 만나요.</p>' +
        '<a class="btn primary block" href="premium.html#stars">별 포인트 충전하기</a>'
    });
  }

  function playRewardAd(done) {
    var wrap = ui.modal({
      title: '리워드 광고 (데모)',
      body: '<div class="ad-box" id="ad-box"><div class="ad-ico">🎬</div><p class="small muted">광고 시청 중… <b id="ad-t">3</b>초</p></div>',
      onMount: function (w) {
        var n = 3;
        var t = setInterval(function () {
          n -= 1;
          var el = w.querySelector('#ad-t');
          if (el) el.textContent = n;
          if (n <= 0) {
            clearInterval(t);
            if (S.useTarotAd()) { ui.closeModal(); ui.toast('리워드 광고 완료 · 1회 추가'); done(); }
            else { ui.closeModal(); ui.toast('오늘 광고 시청 한도를 넘었어요'); }
          }
        }, 1000);
        wrap._timer = t;
      }
    });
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

    var idolText = '';
    var m = sp.id === 'idol' ? idol() : null;
    if (m) idolText = idolLine(m);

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
        (m ? '<p class="tiny" style="margin-top:8px;color:var(--violet-2)">' + ui.escapeHtml(m.name) + ' 기준: ' + ui.escapeHtml(idolCardLine(m, c, p.reversed)) + '</p>' : '') +
        '<p class="tiny muted" style="margin-top:8px">Tip · ' + ui.escapeHtml(c.advice) + '</p>' +
        '</div>';
    }).join('');

    var summary = buildSummary(picked, sp);

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:20px;letter-spacing:-.03em">' + sp.emoji + ' ' + ui.escapeHtml(sp.name) + ' 결과</h1>' +
      '<span class="tiny muted">' + state.count + '장</span>' +
      '</div>' +
      (m ? '<div class="card tight row" style="gap:10px;margin-bottom:10px">' +
        '<span style="width:46px;flex:none">' + ui.avatar({ name: m.name, groupId: (KPF.data.group(m.group) || {}).name || '', imageUrl: m.imageUrl }, 46) + '</span>' +
        '<div class="grow"><b style="font-size:14px">' + ui.escapeHtml(m.name) + '</b>' +
        '<div class="tiny muted">' + ui.escapeHtml(idolText) + '</div></div></div>' : '') +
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
      '<a class="btn block primary mt12" href="match.html' + (m ? '?id=' + m.id : '') + '">아이돌 사주 궁합 보기 →</a>';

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
      var text = '[' + sp.name + '] ' + SJ.isoDate(SJ.todayParts()) + '\n' +
        (m ? m.name + ' 기준\n' : '') +
        picked.map(function (p, i) {
          return (sp.positions[i] || ('카드' + (i + 1))) + ': ' + p.card.name + ' (' + (p.reversed ? '역방향' : '정방향') + ')';
        }).join('\n') + '\n' + summary + '\n— K-STAR 사주 무료 타로';
      ui.copyText(text).then(function (ok) { ui.toast(ok ? '결과를 복사했어요' : '복사를 지원하지 않는 브라우저입니다'); });
    });
  }

  /* 아이돌 궁합 타로: 카드 해석에 선택 아이돌의 오행·일간을 실제로 반영 */
  function idolCardLine(m, card, reversed) {
    var isj = U.idolSaju(m);
    if (!isj) return '';
    var el = isj.dayMaster.element;
    var cardEl = card.element || '';
    var map = {
      목: '성장과 시작', 화: '열정과 표현', 토: '안정과 신뢰', 금: '정리와 기준', 수: '흐름과 감정'
    };
    var same = cardEl.indexOf(el) >= 0;
    var tone = reversed ? '지금은 그 기운을 안으로 모으는 시기' : '지금 그 기운이 밖으로 잘 나오는 시기';
    return m.name + '의 ' + el + ' 일간은 ' + (map[el] || '균형') + '의 결을 가집니다. ' +
      (same ? '이 카드의 ' + cardEl + ' 기운과 같은 결이라 해석이 더 직접적으로 닿습니다. ' : '') + tone + '예요.';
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
