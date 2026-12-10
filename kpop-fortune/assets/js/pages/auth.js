/* 로그인 · 회원가입 · 내 정보 (v2: 약관·개인정보 동의 이력) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, U = KPF.user;
  document.addEventListener('kpf:lang', function () { if (typeof render === 'function') render(); });
  document.addEventListener('kpf:rerender', function () { if (typeof render === 'function') render(); });
  document.addEventListener('kpf:sync', function () { paintSync(); });
  ui.boot('my');

  function serverMode() { return !!(KPF.sync && KPF.sync.enabled()); }

  /* 새 문구는 i18n 사전을 우선 사용하고, 사전이 없으면 한국어 원문을 씁니다. */
  function Tr(key, ko) {
    var I = KPF.i18n;
    if (!I || !I.tr) return ko;
    try { return I.tr(key, null, ko); } catch (e) { return ko; }
  }

  /* 동기화 상태 줄 — 저장할 때마다 전체를 다시 그리지 않고 이 줄만 갱신합니다. */
  function paintSync() {
    var el = document.getElementById('sync-line');
    if (!el) return;
    var on = KPF.sync && KPF.sync.session();
    el.textContent = on ? ('☁ ' + KPF.sync.statusText()) : '';
    el.style.opacity = on ? '1' : '0';
    var st = document.getElementById('sync-state');
    if (st && on) st.textContent = KPF.sync.statusText();
  }

  var root = document.getElementById('auth-root');
  var next = new URLSearchParams(location.search).get('next') || '';
  var tab = 'login';

  function goNext() {
    if (next) location.href = next;
    else render();
  }

  function render() {
    var u = S.currentUser();
    if (u) return renderProfile(u);

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">로그인</h1>' +
      '<p class="small muted" style="margin:0 0 16px">' +
        (serverMode()
          ? Tr('auth.desc', '계정을 만들면 별·출석·타로 도감·권한이 서버에 저장되어 다른 기기에서도 이어집니다.')
          : '계정을 만들면 즐겨찾기·점수 기록·결제 권한이 이어집니다.') + '</p>' +
      '<div id="sync-line" class="tiny muted" style="opacity:0;margin:-8px 0 10px"></div>' +
      '<div class="seg" style="margin-bottom:16px">' +
      '<button data-tab="login" class="' + (tab === 'login' ? 'on' : '') + '">로그인</button>' +
      '<button data-tab="signup" class="' + (tab === 'signup' ? 'on' : '') + '">회원가입</button>' +
      '</div>' +
      '<div class="card">' +
      (tab === 'login' ? loginForm() : signupForm()) +
      '</div>' +
      '<p class="tiny muted center mt12"><a href="terms.html">이용약관</a> · <a href="privacy.html">개인정보처리방침</a></p>';

    root.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); render(); });
    });

    if (tab === 'login') {
      root.querySelector('#do-login').addEventListener('click', function () {
        var email = root.querySelector('#email').value;
        var pw = root.querySelector('#pw').value;
        var err = root.querySelector('.form-err');
        err.textContent = '';
        S.login(email, pw).then(function () {
          ui.toast('로그인했어요');
          ui.refreshHeader('my');
          goNext();
        }).catch(function (e) { err.textContent = e.message; });
      });
      root.querySelector('#pw').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') root.querySelector('#do-login').click();
      });
    } else {
      var birthHost = root.querySelector('#signup-birth');
      U.birthForm(birthHost, { button: false, note: '태어난 시간을 모르면 비워두세요. 음력·윤달도 선택할 수 있습니다.' });
      root.querySelector('#do-signup').addEventListener('click', function () {
        var err = root.querySelector('.form-err');
        err.textContent = '';
        var name = root.querySelector('#name').value.trim() || '이용자';
        var email = root.querySelector('#email').value;
        var pw = root.querySelector('#pw').value;
        var c1 = root.querySelector('#c-terms').checked;
        var c2 = root.querySelector('#c-privacy').checked;
        var c3 = root.querySelector('#c-age').checked;
        var c4 = root.querySelector('#c-mkt').checked;
        if (!c1 || !c2) { err.textContent = '이용약관과 개인정보 처리방침에 동의해야 가입할 수 있습니다.'; return; }
        if (!c3) { err.textContent = '만 14세 이상 확인이 필요합니다.'; return; }

        /* birthForm 은 화면 값만 읽고 저장하지 않으므로, 여기서 같은 규칙으로 읽습니다. */
        var bd = birthHost.querySelector('[name=bd]');
        var ly = birthHost.querySelector('[name=ly]'), lm = birthHost.querySelector('[name=lm]'), ld = birthHost.querySelector('[name=ld]');
        var leap = birthHost.querySelector('[name=leap]');
        var isLunar = birthHost.querySelector('[data-cal].on').getAttribute('data-cal') === 'lunar';
        var bt = birthHost.querySelector('[name=bt]');
        var g = birthHost.querySelector('[data-g].on').getAttribute('data-g');
        var ts = birthHost.querySelector('[name=ts]');
        var jasi = birthHost.querySelector('[data-jasi].on').getAttribute('data-jasi');
        var birth;
        if (isLunar) {
          birth = { y: +ly.value, m: +lm.value, d: +ld.value, lunar: true, leap: !!(leap && leap.checked) };
        } else {
          if (!bd || !bd.value) { err.textContent = '생년월일을 입력해 주세요.'; return; }
          var p = bd.value.split('-');
          birth = { y: +p[0], m: +p[1], d: +p[2], lunar: false, leap: false };
        }
        birth.hour = bt && bt.value ? +bt.value.split(':')[0] : '';
        birth.minute = bt && bt.value ? +bt.value.split(':')[1] : 0;
        birth.gender = g;
        birth.trueSolar = !!(ts && ts.checked);
        birth.jasi = jasi || 'ya';
        if (birth.lunar && !KPF.astro.lunarToSolar(birth.y, birth.m, birth.d, birth.leap)) {
          err.textContent = '음력 날짜를 확인해 주세요 (해당 연도에 그 음력 날짜나 윤달이 없습니다).';
          return;
        }
        S.signup({
          name: name, email: email, password: pw, birth: birth,
          consent: { terms: c1, privacy: c2, age14: c3, marketing: c4 }
        }).then(function () {
          ui.toast('가입 완료 · ' + name + '님');
          ui.refreshHeader('my');
          goNext();
        }).catch(function (e) { err.textContent = e.message; });
      });
    }
  }

  function loginForm() {
    return '<div class="field"><label>이메일</label><input id="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></div>' +
      '<div class="field"><label>비밀번호</label><input id="pw" type="password" autocomplete="current-password" placeholder="••••"></div>' +
      '<div class="form-err"></div>' +
      '<button class="btn primary block" id="do-login">로그인</button>' +
      '<p class="tiny muted center" style="margin:10px 0 0">' +
        (serverMode() ? Tr('auth.localOnly', '로그인하면 서버에 저장된 별·기록을 이 기기로 가져옵니다.') : Tr('auth.localOnly', '계정은 이 브라우저에만 저장됩니다.')) + '</p>';
  }

  function signupForm() {
    return '<div class="field"><label>이름 (닉네임)</label><input id="name" placeholder="예: 이용균" autocomplete="nickname"></div>' +
      '<div class="field"><label>이메일</label><input id="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></div>' +
      '<div class="field"><label>비밀번호 (6자 이상)</label><input id="pw" type="password" autocomplete="new-password" placeholder="••••"></div>' +
      '<div id="signup-birth"></div>' +
      '<div class="consent-box">' +
      '<label class="checkline"><input type="checkbox" id="c-terms"> <span>[필수] <a href="terms.html" target="_blank">이용약관</a>에 동의합니다.</span></label>' +
      '<label class="checkline"><input type="checkbox" id="c-privacy"> <span>[필수] <a href="privacy.html" target="_blank">개인정보 수집·이용 및 처리방침</a>에 동의합니다. (생년월일·출생시간은 사주 계산에만 사용)</span></label>' +
      '<label class="checkline"><input type="checkbox" id="c-age"> <span>[필수] 만 14세 이상입니다.</span></label>' +
      '<label class="checkline"><input type="checkbox" id="c-mkt"> <span>[선택] 이벤트·혜택 알림 수신에 동의합니다.</span></label>' +
      '</div>' +
      '<div class="form-err"></div>' +
      '<button class="btn primary block" id="do-signup">가입하고 시작하기</button>';
  }

  function renderProfile(u) {
    var saju = U.saju();
    var ent = S.entitlements();
    var sub = S.subscription();
    var cons = S.consentOf();
    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">내 정보</h1>' +
      '<span class="tiny muted">' + ui.escapeHtml(u.email) + '</span>' +
      '</div>' +
      '<div class="card">' +
      '<div class="row" style="gap:12px">' +
      '<div style="width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(135deg,var(--violet),var(--pink));font-size:20px;font-weight:800">' +
      ui.escapeHtml((u.name || 'U').slice(0, 1)) + '</div>' +
      '<div class="grow"><div style="font-size:16px;font-weight:800">' + ui.escapeHtml(u.name || '이용자') + '</div>' +
      '<div class="tiny muted">' + ui.escapeHtml(u.birth ? U.birthLabel(u.birth) : '생년월일 미입력') + '</div></div>' +
      '</div>' +
      (saju ? '<div class="divider"></div><div class="row between tiny"><span class="muted">일간</span><b>' + saju.dayMaster.name + '(' + saju.dayMaster.hanja + ') ' + saju.dayMaster.element + '</b></div>' +
        '<div class="row between tiny mt8"><span class="muted">용신 / 강약</span><b>' + saju.yongsin.element + ' · ' + saju.strength + '</b></div>' : '') +
      (sub ? '<div class="divider"></div><div class="row between tiny"><span class="muted">구독</span><b>' + (sub.status === 'active' ? '이용 중 · ' + new Date(sub.until).toLocaleDateString('ko-KR') + '까지' : '해지됨') + '</b></div>' : '') +
      '</div>' +

      '<div class="card tight mt12">' +
      '<div class="row between tiny"><span class="muted">' + ui.escapeHtml(Tr('auth.syncLabel', '서버 동기화')) + '</span><b id="sync-state">' +
        (serverMode() && KPF.sync.session() ? ui.escapeHtml(KPF.sync.statusText()) : '이 브라우저에만 저장') + '</b></div>' +
      (serverMode() && !KPF.sync.session()
        ? '<p class="tiny muted" style="margin:8px 0 0">' + ui.escapeHtml(Tr('auth.serverUpgrade', '서버 계정으로 저장하려면 로그아웃한 뒤 같은 이메일·비밀번호로 다시 로그인해 주세요.')) + '</p>'
        : '') +
      '<div class="row between tiny mt8"><span class="muted">별 잔액</span><b>★ ' + S.stars() + '</b></div>' +
      (serverMode() ? '<button class="btn ghost block mt12" id="sync-now">' + ui.escapeHtml(Tr('auth.syncNow', '지금 동기화')) + '</button>' : '') +
      '</div>' +

      '<div class="list mt16">' +
      '<button class="list-row" id="edit-name"><div class="grow" style="text-align:left"><div class="t">이름 바꾸기</div><div class="d">' + ui.escapeHtml(u.name || '') + '</div></div><span>→</span></button>' +
      '<button class="list-row" id="edit-birth"><div class="grow" style="text-align:left"><div class="t">생년월일 수정</div><div class="d">사주 계산에 사용됩니다</div></div><span>→</span></button>' +
      '<a class="list-row" href="premium.html"><div class="grow"><div class="t">결제 내역 · 권한</div><div class="d">' + ent.length + '건 사용 가능 · 해지/환불</div></div><span>→</span></a>' +
      '<a class="list-row" href="terms.html"><div class="grow"><div class="t">이용약관</div><div class="d">서비스 조건·환불 규정</div></div><span>→</span></a>' +
      '<a class="list-row" href="privacy.html"><div class="grow"><div class="t">개인정보처리방침</div><div class="d">수집 항목·이용 목적·보관 기간</div></div><span>→</span></a>' +
      '</div>' +

      '<div class="card tight mt12"><div class="tiny muted" style="margin-bottom:6px">동의 이력</div>' +
      '<div class="kv"><span>이용약관</span><b class="tiny">' + (cons && cons.terms ? new Date(cons.terms).toLocaleDateString('ko-KR') : '-') + '</b></div>' +
      '<div class="kv"><span>개인정보처리방침</span><b class="tiny">' + (cons && cons.privacy ? new Date(cons.privacy).toLocaleDateString('ko-KR') : '-') + '</b></div>' +
      '<div class="kv"><span>마케팅 수신</span><b class="tiny">' + (cons && cons.marketing ? '동의' : '미동의') + '</b></div>' +
      '</div>' +

      '<div class="row mt16" style="gap:10px">' +
      '<button class="btn grow ghost" id="export">데이터 내보내기</button>' +
      '<button class="btn grow ghost" id="logout">로그아웃</button>' +
      '</div>' +
      '<button class="btn block ghost mt12" id="reset" style="color:var(--rose);border-color:rgba(248,113,113,.3)">이 브라우저 데이터 전체 삭제</button>';

    var syncBtn = root.querySelector('#sync-now');
    if (syncBtn) syncBtn.addEventListener('click', function () {
      syncBtn.disabled = true;
      KPF.sync.push().then(function (ok) {
        syncBtn.disabled = false;
        var st = root.querySelector('#sync-state');
        if (st) st.textContent = KPF.sync.statusText();
        ui.toast(ok ? Tr('auth.syncDone', '서버에 저장했어요') : '서버에 연결하지 못했습니다. 연결되면 자동으로 다시 저장합니다.');
      });
    });

    root.querySelector('#logout').addEventListener('click', function () {
      Promise.resolve(S.logout()).then(function () {
        ui.refreshHeader('my'); ui.toast('로그아웃했어요'); render();
      });
    });
    root.querySelector('#edit-name').addEventListener('click', function () {
      ui.modal({
        title: '이름 바꾸기',
        body: '<div class="field"><label>이름</label><input id="nm" value="' + ui.escapeHtml(u.name || '') + '"></div>' +
          '<button class="btn primary block" id="sv">저장</button>',
        onMount: function (w) {
          w.querySelector('#sv').addEventListener('click', function () {
            S.updateProfile({ name: w.querySelector('#nm').value.trim() || '이용자' });
            ui.closeModal(); render();
          });
        }
      });
    });
    root.querySelector('#edit-birth').addEventListener('click', function () {
      ui.modal({
        title: '생년월일 수정', body: '<div id="mb"></div>',
        onMount: function (w) {
          U.birthForm(w.querySelector('#mb'), { onDone: function () { ui.closeModal(); render(); } });
        }
      });
    });
    root.querySelector('#export').addEventListener('click', function () {
      ui.download(new Blob([S.exportState()], { type: 'application/json' }), 'kpop-fortune-data.json');
      ui.toast('데이터를 내려받았어요');
    });
    root.querySelector('#reset').addEventListener('click', function () {
      var server = serverMode() && KPF.sync.session();
      ui.modal({
        title: '전체 데이터 삭제',
        body: '<p class="small muted">' + (server ? ui.escapeHtml(Tr('auth.resetDesc', '계정·즐겨찾기·결제 기록이 모두 사라집니다. 서버에 저장된 계정도 함께 삭제됩니다. 되돌릴 수 없습니다.')) : '계정·즐겨찾기·결제 기록이 모두 사라집니다. 되돌릴 수 없습니다.') +
          '</p>' +
          '<button class="btn block" id="del" style="color:var(--rose);border-color:rgba(248,113,113,.4)">삭제</button>',
        onMount: function (w) {
          w.querySelector('#del').addEventListener('click', function () {
            var done = server ? KPF.sync.deleteAccount() : Promise.resolve();
            done.then(function () {
              S.reset(); ui.closeModal(); ui.toast('삭제했어요'); render();
            });
          });
        }
      });
    });
  }

  render();
})();
