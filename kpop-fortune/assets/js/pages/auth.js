/* 로그인 · 회원가입 · 내 정보 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, U = KPF.user, SJ = KPF.saju;
  ui.boot('my');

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
      '<p class="small muted" style="margin:0 0 16px">계정을 만들면 즐겨찾기·점수 기록·결제 권한이 안전하게 이어집니다.</p>' +
      '<div class="seg" style="margin-bottom:16px">' +
      '<button data-tab="login" class="' + (tab === 'login' ? 'on' : '') + '">로그인</button>' +
      '<button data-tab="signup" class="' + (tab === 'signup' ? 'on' : '') + '">회원가입</button>' +
      '</div>' +
      '<div class="card">' +
      (tab === 'login' ? loginForm() : signupForm()) +
      '</div>';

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
      var bf = U.birthForm(birthHost, { button: false });
      root.querySelector('#do-signup').addEventListener('click', function () {
        var err = root.querySelector('.form-err');
        err.textContent = '';
        var name = root.querySelector('#name').value.trim() || '이용자';
        var email = root.querySelector('#email').value;
        var pw = root.querySelector('#pw').value;
        var bd = birthHost.querySelector('[name=bd]').value;
        var bt = birthHost.querySelector('[name=bt]').value;
        if (!bd) { err.textContent = '생년월일을 입력해 주세요.'; return; }
        var p = bd.split('-');
        var lunar = birthHost.querySelector('[data-cal].on').getAttribute('data-cal') === 'lunar';
        var g = birthHost.querySelector('[data-g].on').getAttribute('data-g');
        var birth = {
          y: +p[0], m: +p[1], d: +p[2], lunar: lunar, leap: false,
          hour: bt ? +bt.split(':')[0] : '', minute: bt ? +bt.split(':')[1] : 0, gender: g
        };
        if (lunar && !KPF.astro.lunarToSolar(birth.y, birth.m, birth.d, false)) {
          err.textContent = '음력 날짜를 확인해 주세요 (1900~2100 지원).';
          return;
        }
        S.signup({ name: name, email: email, password: pw, birth: birth }).then(function () {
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
      '<p class="tiny muted center" style="margin:10px 0 0">계정은 이 브라우저에만 저장됩니다.</p>';
  }

  function signupForm() {
    return '<div class="field"><label>이름 (닉네임)</label><input id="name" placeholder="예: 이용균" autocomplete="nickname"></div>' +
      '<div class="field"><label>이메일</label><input id="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></div>' +
      '<div class="field"><label>비밀번호 (4자 이상)</label><input id="pw" type="password" autocomplete="new-password" placeholder="••••"></div>' +
      '<div id="signup-birth"></div>' +
      '<div class="form-err"></div>' +
      '<button class="btn primary block" id="do-signup">가입하고 시작하기</button>';
  }

  function renderProfile(u) {
    var saju = U.saju();
    var ent = S.entitlements();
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
        '<div class="row between tiny mt8"><span class="muted">띠 / 강약</span><b>' + saju.zodiac + '띠 · ' + saju.strength + '</b></div>' : '') +
      '</div>' +

      '<div class="list mt16">' +
      '<button class="list-row" id="edit-name"><div class="grow" style="text-align:left"><div class="t">이름 바꾸기</div><div class="d">' + ui.escapeHtml(u.name || '') + '</div></div><span>→</span></button>' +
      '<button class="list-row" id="edit-birth"><div class="grow" style="text-align:left"><div class="t">생년월일 수정</div><div class="d">사주 계산에 사용됩니다</div></div><span>→</span></button>' +
      '<a class="list-row" href="premium.html"><div class="grow"><div class="t">결제 내역 · 권한</div><div class="d">' + ent.length + '건 사용 가능</div></div><span>→</span></a>' +
      '</div>' +

      '<div class="row mt16" style="gap:10px">' +
      '<button class="btn grow ghost" id="export">데이터 내보내기</button>' +
      '<button class="btn grow ghost" id="logout">로그아웃</button>' +
      '</div>' +
      '<button class="btn block ghost mt12" id="reset" style="color:#FCA5A5;border-color:rgba(248,113,113,.3)">이 브라우저 데이터 전체 삭제</button>';

    root.querySelector('#logout').addEventListener('click', function () {
      S.logout(); ui.refreshHeader('my'); ui.toast('로그아웃했어요'); render();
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
      ui.modal({
        title: '전체 데이터 삭제',
        body: '<p class="small muted">계정·즐겨찾기·결제 기록이 모두 사라집니다. 되돌릴 수 없습니다.</p>' +
          '<button class="btn block" id="del" style="color:#FCA5A5;border-color:rgba(248,113,113,.4)">삭제</button>',
        onMount: function (w) {
          w.querySelector('#del').addEventListener('click', function () {
            S.reset(); ui.closeModal(); ui.toast('삭제했어요'); render();
          });
        }
      });
    });
  }

  render();
})();
