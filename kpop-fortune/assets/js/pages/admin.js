/* 관리자 — 대시보드 · 멤버(비활성화/사진) · 그룹 · 타로 · 사주 문구 · 회원/결제/환불 · 설정 (v2) */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju;
  document.addEventListener('kpf:lang', function () { if (typeof render === 'function') render(); });
  document.addEventListener('kpf:rerender', function () { if (typeof render === 'function') render(); });
  ui.boot('my');

  var root = document.getElementById('admin-root');
  var tab = 'dash';
  var D = null;

  function render() {
    if (!S.isAdmin()) return gate();
    /* 데이터가 아직 없으면 화면만 비워 둡니다(언어 전환 이벤트가 먼저 올 수 있음). */
    if (!D) {
      root.innerHTML = '<div class="card mt12"><p class="small muted" style="margin:0">불러오는 중…</p></div>';
      return;
    }

    root.innerHTML =
      '<div class="row between" style="margin:6px 0 10px">' +
      '<h1 style="margin:0;font-size:22px;letter-spacing:-.03em">관리자</h1>' +
      '<button class="btn sm ghost" id="lock">잠그기</button>' +
      '</div>' +
      '<div class="chips chips-scroll" id="tabs">' +
      tabBtn('dash', '대시보드') + tabBtn('idols', '멤버') + tabBtn('images', '이미지') + tabBtn('groups', '그룹') +
      tabBtn('tarot', '타로') + tabBtn('texts', '사주 문구') + tabBtn('users', '회원·결제') +
      tabBtn('data', '데이터') + tabBtn('config', '설정') +
      '</div>' +
      '<div id="panel" class="mt12"></div>';

    document.getElementById('lock').addEventListener('click', function () { S.adminLock(); render(); });
    document.getElementById('tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (!b) return;
      tab = b.getAttribute('data-tab');
      render();
    });

    var panel = document.getElementById('panel');
    if (tab === 'dash') dash(panel);
    if (tab === 'idols') idols(panel);
    if (tab === 'images') imagesTab(panel);
    if (tab === 'groups') groups(panel);
    if (tab === 'tarot') tarot(panel);
    if (tab === 'texts') texts(panel);
    if (tab === 'users') users(panel);
    if (tab === 'data') dataTab(panel);
    if (tab === 'config') config(panel);
  }

  function tabBtn(k, label) {
    return '<button class="chip ' + (tab === k ? 'on' : '') + '" data-tab="' + k + '">' + label + '</button>';
  }

  /* ---------- 잠금 ---------- */
  function gate() {
    var I18N = KPF.i18n, T = function (k, v, ko) { return I18N.tr(k, v, ko); };
    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + ui.escapeHtml(T('admin.title', null, '관리자')) + '</h1>' +
      '<p class="small muted" style="margin:0 0 16px">' + ui.escapeHtml(T('admin.pinPrompt', null, '관리자 PIN을 입력하세요.')) + '</p>' +
      '<div class="card">' +
      '<div class="field"><label>PIN</label><input id="pin" type="password" inputmode="numeric" placeholder="••••" autocomplete="current-password"></div>' +
      '<div class="form-err" id="pinerr"></div>' +
      '<button class="btn primary block" id="go">' + ui.escapeHtml(T('admin.enter', null, '들어가기')) + '</button>' +
      '<p class="tiny muted" style="margin:10px 0 0">' + ui.escapeHtml(T('admin.pinNote', null, 'PIN은 운영 담당자만 알고 있어야 합니다. 비교용 해시만 data/config.json 의 admin.pinHash 에 넣습니다.')) + '</p>' +
      '<p class="tiny muted" style="margin:6px 0 0">' + ui.escapeHtml(T('admin.editorNote', null, '이 화면은 편집 도구입니다. 수정 내용은 이 브라우저에만 저장되고, overrides.json 내보내기 → 저장소 커밋으로 모든 방문자에게 반영됩니다. (정식 인증은 Phase 6 Worker로 교체 예정)')) + '</p>' +
      '</div>';
    var btn = document.getElementById('go');
    document.getElementById('pin').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    btn.addEventListener('click', submit);
    function submit() {
      var pin = document.getElementById('pin').value;
      var err = document.getElementById('pinerr');
      err.textContent = '';
      btn.disabled = true;
      S.adminUnlock(pin).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { ui.toast('관리자 모드'); render(); return; }
        var code = r && r.code;
        if (code === 'no-hash') err.textContent = '관리자 PIN 해시가 설정되지 않았습니다. data/config.json의 adminPinHash를 먼저 채워 주세요.';
        else if (code === 'locked') err.textContent = '연속 실패로 잠겼습니다. ' + (r.lockedFor || 10) + '분 뒤 다시 시도해 주세요.';
        else if (code === 'crypto-error') err.textContent = '이 브라우저에서는 보안 해시를 쓸 수 없습니다. 최신 브라우저에서 https로 접속해 주세요.';
        else err.textContent = 'PIN이 맞지 않습니다.' + (r && r.attemptsLeft !== undefined ? ' (' + r.attemptsLeft + '회 남음)' : '');
      });
    }
  }

  /* ---------- 대시보드 ---------- */
  function dash(panel) {
    var st = S.load();
    var users = Object.keys(st.users || {});
    var payAll = S.allPayments();
    var revenue = payAll.filter(function (p) { return !p.refunded; }).reduce(function (a, p) { return a + (p.amount || 0); }, 0);
    var refunds = S.refunds();
    var favCount = 0, histCount = 0;
    Object.keys(st.favorites || {}).forEach(function (k) { favCount += st.favorites[k].length; });
    Object.keys(st.history || {}).forEach(function (k) {
      Object.keys(st.history[k]).forEach(function (id) { histCount += Object.keys(st.history[k][id]).length; });
    });

    var topFav = {};
    Object.keys(st.favorites || {}).forEach(function (k) {
      st.favorites[k].forEach(function (id) { topFav[id] = (topFav[id] || 0) + 1; });
    });
    var topList = Object.keys(topFav).sort(function (a, b) { return topFav[b] - topFav[a]; }).slice(0, 5);

    panel.innerHTML =
      '<div class="card">' +
      '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">' +
      stat('회원', users.length + '명') + stat('즐겨찾기', favCount + '건') +
      stat('궁합 기록', histCount + '건') + stat('결제(데모)', payAll.length + '건 · ' + ui.fmtWon(revenue)) +
      '</div></div>' +
      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">데이터 현황</h2></div>' +
      '<div class="kv"><span>아이돌</span><b>' + D.stats.active + '명 노출 / 전체 ' + D.stats.members + '명 · ' + D.stats.groups + '그룹</b></div>' +
      '<div class="kv"><span>비활성(숨김)</span><b>' + S.overrides().inactive.length + '명</b></div>' +
      '<div class="kv"><span>타로 카드</span><b>' + D.tarot.cards.length + '장 · 테마 ' + D.tarot.spreads.length + '종</b></div>' +
      '<div class="kv"><span>데이터 버전</span><b>v' + (D.idols.version || 1) + '</b></div>' +
      '</div>' +
      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">환불 신청 ' + refunds.filter(function (r2) { return r2.status === 'requested'; }).length + '건</h2></div>' +
      (refunds.length ? '<div class="list">' + refunds.slice(0, 5).map(function (r2) {
        return '<div class="list-row"><div class="grow"><div class="t">' + r2.id + ' · ' + r2.status + '</div>' +
          '<div class="d">' + ui.escapeHtml(r2.owner) + ' · ' + ui.fmtWon(r2.amount) + ' · ' + new Date(r2.at).toLocaleDateString('ko-KR') + '</div></div>' +
          (r2.status === 'requested' ? '<button class="btn sm" data-refund="' + r2.id + '">승인</button>' : '') + '</div>';
      }).join('') + '</div>' : '<p class="small muted" style="margin:0">환불 신청이 없습니다.</p>') +
      '</div>' +
      '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">인기 아이돌 (즐겨찾기 기준)</h2></div>' +
      (topList.length ? '<div class="list">' + topList.map(function (id) {
        var m = D.memberMap[id] || {};
        return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(m.name || id) + '</div>' +
          '<div class="d">' + ui.escapeHtml((D.groupMap[m.group] || {}).name || '') + '</div></div><b>' + topFav[id] + '</b></div>';
      }).join('') + '</div>' : '<p class="small muted" style="margin:0">아직 데이터가 없습니다.</p>') +
      '</div>';

    panel.querySelectorAll('[data-refund]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.approveRefund(b.getAttribute('data-refund'));
        ui.toast('환불 처리했습니다');
        render();
      });
    });
  }

  function stat(label, value) {
    return '<div style="padding:12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid var(--line)">' +
      '<div class="tiny muted">' + label + '</div><b style="font-size:15px">' + value + '</b></div>';
  }

  /* ---------- 멤버 관리 ---------- */
  function idols(panel) {
    var q = '';
    paint();

    function paint() {
      var list = D.members.filter(function (m) {
        if (!q) return true;
        var g = D.groupMap[m.group] || {};
        return (m.name + m.nameKo + (m.nameEn || '') + (g.name || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0;
      });
      panel.innerHTML =
        '<div class="row between" style="gap:8px;margin-bottom:10px">' +
        '<div class="search grow"><span>🔍</span><input id="aq" placeholder="이름·그룹 검색" value="' + ui.escapeHtml(q) + '"></div>' +
        '<button class="btn sm primary" id="addm">+ 추가</button></div>' +
        '<p class="tiny muted">' + list.length + '명 표시 중 (전체 ' + D.members.length + '명 · 숨김 ' + S.overrides().inactive.length + '명)</p>' +
        '<div class="card tight" style="padding:8px 6px"><table class="data"><thead><tr><th>이름</th><th>그룹</th><th>생일</th><th>노출</th><th></th></tr></thead><tbody>' +
        list.slice(0, 200).map(function (m) {
          var g = D.groupMap[m.group] || {};
          var active = m.active !== false && !S.overrides().inactive.length ? true : S.isIdolActive(m.id);
          return '<tr><td><b>' + ui.escapeHtml(m.name) + '</b><br><span class="muted tiny">' + ui.escapeHtml(m.nameKo || '') + (m.imageUrl ? ' · 📷' : '') + '</span></td>' +
            '<td class="muted">' + ui.escapeHtml(g.name || m.group) + '</td>' +
            '<td class="muted">' + m.birth + '</td>' +
            '<td><button class="btn sm ' + (active ? '' : 'ghost') + '" data-active="' + m.id + '" data-on="' + (active ? '1' : '0') + '">' + (active ? 'ON' : 'OFF') + '</button></td>' +
            '<td style="white-space:nowrap"><button class="btn sm ghost" data-edit="' + m.id + '">수정</button>' +
            '<button class="btn sm ghost" data-del="' + m.id + '" style="color:var(--rose)">삭제</button></td></tr>';
        }).join('') + '</tbody></table></div>';

      document.getElementById('aq').addEventListener('input', function () {
        q = this.value;
        var pos = this.selectionStart;
        paint();
        var el = document.getElementById('aq');
        el.focus(); el.setSelectionRange(pos, pos);
      });
      document.getElementById('addm').addEventListener('click', function () { editMember(null); });
      panel.querySelectorAll('[data-active]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-active');
          var on = b.getAttribute('data-on') === '1';
          S.setIdolActive(id, !on);
          KPF.data.reload().then(function (d) { D = d; paint(); });
        });
      });
      panel.querySelectorAll('[data-edit]').forEach(function (b) {
        b.addEventListener('click', function () { editMember(D.memberMap[b.getAttribute('data-edit')]); });
      });
      panel.querySelectorAll('[data-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del');
          var m = D.memberMap[id] || {};
          ui.modal({
            title: '멤버 삭제',
            body: '<p class="small muted">' + ui.escapeHtml(m.name || id) + '을(를) 목록에서 삭제합니다. 되돌리려면 데이터 탭에서 초기화하세요.</p>' +
              '<button class="btn block" id="ok" style="color:var(--rose)">삭제</button>',
            onMount: function (w) {
              w.querySelector('#ok').addEventListener('click', function () {
                S.setOverrides(function (ov) { ov.removed.push(id); });
                ui.closeModal(); refresh(); ui.toast('삭제했습니다');
              });
            }
          });
        });
      });
    }
  }

  function editMember(m) {
    var isNew = !m;
    var body =
      '<div class="field"><label>활동명 (name)</label><input id="f-name" value="' + ui.escapeHtml(m ? m.name : '') + '"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label>영문명</label><input id="f-nameEn" value="' + ui.escapeHtml(m ? (m.nameEn || '') : '') + '"></div>' +
      '<div class="field"><label>본명 (nameKo)</label><input id="f-nameKo" value="' + ui.escapeHtml(m ? (m.nameKo || '') : '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>그룹</label><select id="f-group" class="input">' +
      D.groups.map(function (g) {
        return '<option value="' + g.id + '"' + (m && m.group === g.id ? ' selected' : '') + '>' + ui.escapeHtml(g.name) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>생년월일 (사주 계산용)</label><input id="f-birth" type="date" value="' + (m ? m.birth : '') + '"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label>성별</label><select id="f-gender" class="input"><option value="F"' + (m && m.gender === 'F' ? ' selected' : '') + '>여성</option><option value="M"' + (m && m.gender === 'M' ? ' selected' : '') + '>남성</option></select></div>' +
      '<div class="field"><label>인기 점수</label><input id="f-pop" type="number" min="0" max="100" value="' + (m ? m.popularity : 80) + '"></div>' +
      '</div>' +
      '<div class="field"><label>프로필 사진 URL (imageUrl)</label><input id="f-img" value="' + ui.escapeHtml(m ? (m.imageUrl || '') : '') + '" placeholder="https://..."></div>' +
      '<div class="field"><label>사진 출처 (imageCredit)</label><input id="f-credit" value="' + ui.escapeHtml(m ? (m.imageCredit || '') : '') + '"></div>' +
      '<div class="field"><label>포지션</label><input id="f-pos" value="' + ui.escapeHtml(m ? (m.position || '') : '') + '"></div>' +
      '<div class="field"><label>MBTI</label><input id="f-mbti" value="' + ui.escapeHtml(m ? (m.mbti || '') : '') + '"></div>' +
      '<div class="field"><label>응원 메시지 (줄바꿈으로 구분 · {idol} {group} {elem} 치환)</label><textarea id="f-msg" rows="4">' + ui.escapeHtml(m && m.messages ? m.messages.join('\n') : '') + '</textarea></div>' +
      '<button class="btn primary block" id="save">저장</button>';

    ui.modal({
      title: isNew ? '멤버 추가' : '멤버 수정',
      body: body,
      onMount: function (w) {
        w.querySelector('#save').addEventListener('click', function () {
          var name = w.querySelector('#f-name').value.trim();
          var birth = w.querySelector('#f-birth').value;
          if (!name || !birth) { ui.toast('이름과 생년월일은 필수입니다'); return; }
          var groupIdVal = w.querySelector('#f-group').value;
          var payload = {
            id: m ? m.id : (groupIdVal + '-' + name.toLowerCase().replace(/[^a-z0-9가-힣]/g, '') + '-' + Date.now().toString(36).slice(-3)),
            group: groupIdVal,
            name: name,
            nameEn: w.querySelector('#f-nameEn').value.trim(),
            nameKo: w.querySelector('#f-nameKo').value.trim() || name,
            birth: birth,
            gender: w.querySelector('#f-gender').value,
            position: w.querySelector('#f-pos').value.trim(),
            mbti: w.querySelector('#f-mbti').value.trim(),
            popularity: +w.querySelector('#f-pop').value || 80,
            imageUrl: w.querySelector('#f-img').value.trim(),
            imageCredit: w.querySelector('#f-credit').value.trim(),
            photo: m ? (m.photo || '') : '',
            tags: m ? m.tags : [],
            active: m ? m.active !== false : true,
            messages: w.querySelector('#f-msg').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean)
          };
          S.setOverrides(function (ov) {
            if (m) ov.membersEdited[m.id] = payload;
            else ov.members.push(payload);
          });
          ui.closeModal();
          refresh();
          ui.toast(m ? '수정했습니다' : '추가했습니다');
        });
      }
    });
  }

  /* ---------- 그룹 관리 ---------- */
  function groups(panel) {
    panel.innerHTML =
      '<button class="btn sm primary" id="addg" style="margin-bottom:10px">+ 그룹 추가</button>' +
      '<div class="list">' + D.groups.map(function (g) {
        var count = D.members.filter(function (m) { return (m.groups || [m.group]).indexOf(g.id) >= 0; }).length;
        return '<div class="list-row">' +
          '<span style="width:14px;height:34px;border-radius:6px;background:' + g.color + '"></span>' +
          '<div class="grow"><div class="t">' + ui.escapeHtml(g.name) + ' <span class="tiny muted">' + ui.escapeHtml(g.nameKo) + '</span></div>' +
          '<div class="d">' + count + '명 · ' + ui.escapeHtml(g.agency || '') + ' · 데뷔 ' + (g.debut || '-') + '</div></div>' +
          '<button class="btn sm ghost" data-eg="' + g.id + '">수정</button></div>';
      }).join('') + '</div>';

    document.getElementById('addg').addEventListener('click', function () { editGroup(null); });
    panel.querySelectorAll('[data-eg]').forEach(function (b) {
      b.addEventListener('click', function () {
        editGroup(D.groupMap[b.getAttribute('data-eg')]);
      });
    });
  }

  function editGroup(g) {
    var isNew = !g;
    ui.modal({
      title: isNew ? '그룹 추가' : '그룹 수정',
      body:
        '<div class="field"><label>그룹 ID (영문)</label><input id="g-id" value="' + ui.escapeHtml(g ? g.id : '') + '"' + (isNew ? '' : ' disabled') + '></div>' +
        '<div class="field"><label>그룹명</label><input id="g-name" value="' + ui.escapeHtml(g ? g.name : '') + '"></div>' +
        '<div class="field"><label>한글명</label><input id="g-nameKo" value="' + ui.escapeHtml(g ? g.nameKo : '') + '"></div>' +
        '<div class="field-row">' +
        '<div class="field"><label>데뷔일</label><input id="g-debut" type="date" value="' + (g ? g.debut : '') + '"></div>' +
        '<div class="field"><label>색상</label><input id="g-color" type="color" value="' + (g ? g.color : '#7C3AED') + '" style="height:44px"></div>' +
        '</div>' +
        '<div class="field"><label>소속사</label><input id="g-agency" value="' + ui.escapeHtml(g ? g.agency : '') + '"></div>' +
        '<div class="field"><label>팬덤</label><input id="g-fandom" value="' + ui.escapeHtml(g ? g.fandom : '') + '"></div>' +
        '<button class="btn primary block" id="save">저장</button>',
      onMount: function (w) {
        w.querySelector('#save').addEventListener('click', function () {
          var id = w.querySelector('#g-id').value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
          var name = w.querySelector('#g-name').value.trim();
          if (!id || !name) { ui.toast('ID와 그룹명은 필수입니다'); return; }
          var payload = {
            id: id, name: name, nameKo: w.querySelector('#g-nameKo').value.trim() || name,
            debut: w.querySelector('#g-debut').value, agency: w.querySelector('#g-agency').value.trim(),
            color: w.querySelector('#g-color').value, fandom: w.querySelector('#g-fandom').value.trim(), tags: g ? g.tags : []
          };
          S.setOverrides(function (ov) {
            if (isNew) ov.groups.push(payload);
            else { ov.groupsEdited = ov.groupsEdited || {}; ov.groupsEdited[id] = payload; }
          });
          ui.closeModal(); refresh(); ui.toast('저장했습니다');
        });
      }
    });
  }

  /* ---------- 타로 관리 ---------- */
  function tarot(panel) {
    panel.innerHTML =
      '<p class="tiny muted" style="margin:0 0 10px">카드를 누르면 해석 문구를 수정할 수 있습니다. 테마별 해석이 있으면 결과 화면에서 우선 사용됩니다.</p>' +
      '<div class="list">' + D.tarot.cards.map(function (c) {
        var themes = Object.keys(c.themes || {}).length;
        return '<div class="list-row"><div class="grow"><div class="t">' + c.num + '. ' + ui.escapeHtml(c.name) + '</div>' +
          '<div class="d">' + ui.escapeHtml(c.en) + ' · 테마 해석 ' + themes + '개</div></div>' +
          '<button class="btn sm ghost" data-card="' + c.id + '">수정</button></div>';
      }).join('') + '</div>' +
      '<div class="section-head mt16"><h2>스프레드 문구</h2></div>' +
      '<div class="list">' + D.tarot.spreads.map(function (s) {
        return '<div class="list-row"><div class="grow"><div class="t">' + s.emoji + ' ' + ui.escapeHtml(s.name) + '</div>' +
          '<div class="d">' + ui.escapeHtml(s.intro) + '</div></div>' +
          '<button class="btn sm ghost" data-spread="' + s.id + '">수정</button></div>';
      }).join('') + '</div>';

    panel.querySelectorAll('[data-card]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-card');
        var c = D.tarot.byId[id] || D.tarot.cards.filter(function (x) { return String(x.id) === id; })[0];
        if (!c) return;
        ui.modal({
          title: c.name + ' 수정',
          body: '<div class="field"><label>정방향 해석</label><textarea id="t-up" rows="4">' + ui.escapeHtml(c.upright) + '</textarea></div>' +
            '<div class="field"><label>역방향 해석</label><textarea id="t-rev" rows="4">' + ui.escapeHtml(c.reversed) + '</textarea></div>' +
            '<div class="field"><label>한 줄 조언</label><input id="t-adv" value="' + ui.escapeHtml(c.advice) + '"></div>' +
            '<button class="btn primary block" id="sv">저장</button>',
          onMount: function (w) {
            w.querySelector('#sv').addEventListener('click', function () {
              S.setOverrides(function (ov) {
                ov.tarotCards[id] = {
                  upright: w.querySelector('#t-up').value,
                  reversed: w.querySelector('#t-rev').value,
                  advice: w.querySelector('#t-adv').value
                };
              });
              ui.closeModal(); refresh(); ui.toast('저장했습니다');
            });
          }
        });
      });
    });
    panel.querySelectorAll('[data-spread]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-spread');
        var s = D.tarot.spreads.filter(function (x) { return x.id === id; })[0];
        ui.modal({
          title: s.name + ' 문구 수정',
          body: '<div class="field"><label>소개</label><textarea id="s-intro" rows="3">' + ui.escapeHtml(s.intro) + '</textarea></div>' +
            '<div class="field"><label>마무리</label><textarea id="s-close" rows="3">' + ui.escapeHtml(s.closing) + '</textarea></div>' +
            '<button class="btn primary block" id="sv">저장</button>',
          onMount: function (w) {
            w.querySelector('#sv').addEventListener('click', function () {
              S.setOverrides(function (ov) {
                ov.spreads = (ov.spreads || []).filter(function (x) { return x.id !== id; });
                ov.spreads.push({ id: id, intro: w.querySelector('#s-intro').value, closing: w.querySelector('#s-close').value });
              });
              ui.closeModal(); refresh(); ui.toast('저장했습니다');
            });
          }
        });
      });
    });
  }

  /* ---------- 사주 문구 편집 ---------- */
  function texts(panel) {
    var cur = S.sajuTexts();
    panel.innerHTML =
      '<p class="tiny muted" style="margin:0 0 10px">연애운·재물운·직장운·결혼운·인연운·대운 문구를 직접 고칠 수 있습니다. 저장하면 리포트에 바로 반영됩니다.</p>' +
      Object.keys(SJ.SAJU_TEXTS).map(function (k) {
        var def = SJ.SAJU_TEXTS[k];
        var ov = cur[k] || {};
        return '<div class="card tight mt12"><div class="row between"><b>' + (ov.title || def.title) + '</b>' +
          '<button class="btn sm ghost" data-text="' + k + '">편집</button></div>' +
          '<p class="tiny muted" style="margin:6px 0 0">' + ui.escapeHtml(ov.body ? String(ov.body).slice(0, 90) + '…' : '기본 자동 생성 문구 사용 중') + '</p></div>';
      }).join('') +
      '<div class="card tight mt12"><p class="tiny muted" style="margin:0 0 8px">기본값으로 되돌리려면 문구를 비우고 저장하세요.</p>' +
      '<button class="btn block ghost" id="reset-texts" style="color:var(--rose)">사주 문구 초기화</button></div>';

    panel.querySelectorAll('[data-text]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-text');
        var def = SJ.SAJU_TEXTS[k];
        var ov = (S.sajuTexts()[k] || {});
        ui.modal({
          title: '문구 편집 · ' + (ov.title || def.title),
          body: '<div class="field"><label>제목</label><input id="tx-title" value="' + ui.escapeHtml(ov.title || def.title) + '"></div>' +
            '<div class="field"><label>본문 (비우면 자동 생성)</label><textarea id="tx-body" rows="6">' + ui.escapeHtml(ov.body || '') + '</textarea></div>' +
            '<button class="btn primary block" id="sv">저장</button>',
          onMount: function (w) {
            w.querySelector('#sv').addEventListener('click', function () {
              var title = w.querySelector('#tx-title').value.trim();
              var body = w.querySelector('#tx-body').value.trim();
              S.setSajuText(k, title || def.title, body);
              ui.closeModal(); render(); ui.toast('저장했습니다');
            });
          }
        });
      });
    });
    var rt = document.getElementById('reset-texts');
    if (rt) rt.addEventListener('click', function () {
      S.setOverrides(function (ov) { ov.sajuTexts = {}; });
      render(); ui.toast('초기화했습니다');
    });
  }

  /* ---------- 회원·결제·환불 ---------- */
  function users(panel) {
    var st = S.load();
    var keys = Object.keys(st.users || {});
    panel.innerHTML =
      '<div class="section-head"><h2>회원 ' + keys.length + '명</h2></div>' +
      (keys.length ? '<div class="list">' + keys.map(function (k) {
        var u = st.users[k];
        var pays = (st.payments[k] || []).length;
        var sub = st.subscriptions[k];
        return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(u.name || '이용자') + '</div>' +
          '<div class="d">' + ui.escapeHtml(k) + ' · 결제 ' + pays + '건' + (sub ? ' · 구독 ' + sub.status : '') + '</div></div>' +
          (sub && sub.status === 'active' ? '<button class="btn sm ghost" data-cancel="' + k + '">해지</button>' +
            '<button class="btn sm ghost" data-refund-u="' + k + '">환불</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="card tight"><p class="small muted" style="margin:0">가입한 회원이 없습니다.</p></div>') +

      '<div class="section-head mt16"><h2>전체 결제 내역</h2></div>' +
      (function () {
        var all = S.allPayments();
        if (!all.length) return '<div class="card tight"><p class="small muted" style="margin:0">결제 내역이 없습니다.</p></div>';
        return '<div class="card tight" style="padding:8px 6px"><table class="data"><thead><tr><th>영수증</th><th>상품</th><th>금액</th><th>상태</th></tr></thead><tbody>' +
          all.slice(0, 40).map(function (p) {
            return '<tr><td class="muted tiny">' + p.id + '<br>' + ui.escapeHtml(p._owner) + '</td><td>' + ui.escapeHtml(p.planName) + '</td>' +
              '<td class="num">' + ui.fmtWon(p.amount) + '</td><td class="muted tiny">' + (p.refunded ? '환불됨' : p.status) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      })() +
      '<div class="section-head mt16"><h2>환불 처리</h2></div>' +
      (S.refunds().length ? '<div class="list">' + S.refunds().map(function (r) {
        return '<div class="list-row"><div class="grow"><div class="t">' + r.id + ' · ' + r.status + '</div>' +
          '<div class="d">' + ui.escapeHtml(r.owner) + ' · ' + ui.fmtWon(r.amount) + ' · ' + (r.reason || '') + '</div></div>' +
          (r.status === 'requested' ? '<button class="btn sm" data-refund="' + r.id + '">승인</button>' : '') + '</div>';
      }).join('') + '</div>' : '<p class="small muted">환불 신청이 없습니다.</p>');

    panel.querySelectorAll('[data-cancel]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.adminCancelSubscription(b.getAttribute('data-cancel'), {});
        ui.toast('구독을 해지했습니다'); render();
      });
    });
    panel.querySelectorAll('[data-refund-u]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.adminCancelSubscription(b.getAttribute('data-refund-u'), { refund: true, reason: '관리자 환불' });
        ui.toast('해지·환불 처리했습니다'); render();
      });
    });
    panel.querySelectorAll('[data-refund]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.approveRefund(b.getAttribute('data-refund'));
        ui.toast('환불 승인'); render();
      });
    });
  }

  /* ---------- 데이터 ---------- */
  function dataTab(panel) {
    var ov = S.overrides();
    var notices = (ov.notices || []).filter(function (n) { return n && n.text; });
    var featured = ov.featured || { date: '', memberId: '' };
    panel.innerHTML =
      '<div class="card tight" style="border-color:rgba(251,191,36,.4)">' +
      '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">사이트 반영 방법</div>' +
      '<p class="small" style="margin:6px 0 10px;line-height:1.7">여기서 편집한 내용은 <b>이 브라우저에만</b> 저장됩니다. 아래 <b>overrides.json 내보내기</b>로 파일을 받아 저장소 <code>data/overrides.json</code>에 커밋하면 모든 방문자에게 적용됩니다.</p>' +
      '<button class="btn block primary" id="ex-overrides">overrides.json 내보내기</button>' +
      '<button class="btn block ghost" id="ex-idols">idols.json 내려받기 (' + D.members.length + '명)</button>' +
      '<button class="btn block ghost" id="ex-tarot">tarot.json 내려받기 (' + D.tarot.cards.length + '장)</button>' +
      '<button class="btn block ghost" id="ex-state">전체 상태 백업 (JSON)</button>' +
      '</div>' +
      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">overrides.json 가져오기</h2></div>' +
      '<textarea id="imp-ov" rows="5" class="ta" placeholder="저장소에 커밋된 data/overrides.json 내용을 붙여넣으세요."></textarea>' +
      '<button class="btn block primary" id="do-imp-ov">이 브라우저에 불러오기</button>' +
      '<p class="tiny muted" style="margin:10px 0 0">가져온 내용은 편집 상태로 복원되어 화면에서 이어서 고칠 수 있습니다.</p>' +
      '</div>' +
      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">공지 · 오늘의 메인</h2></div>' +
      (notices.length ? notices.map(function (n, i) {
        return '<div class="kv"><span>' + ui.escapeHtml(String(n.text).slice(0, 60)) + '</span><button class="btn sm ghost" data-del-notice="' + i + '">삭제</button></div>';
      }).join('') : '<p class="tiny muted" style="margin:0 0 8px">등록된 공지가 없습니다.</p>') +
      '<div class="field" style="margin-top:8px"><label>공지 추가 (홈 상단에 표시)</label><input id="notice-text" placeholder="예: 12월 26일 신년 운세 오픈!"></div>' +
      '<button class="btn sm" id="add-notice">공지 추가</button>' +
      '<div class="field" style="margin-top:12px"><label>오늘의 메인 아이돌 (memberId)</label><input id="featured-id" value="' + ui.escapeHtml(featured.memberId || '') + '" placeholder="예: bts-rm"></div>' +
      '<div class="row" style="gap:8px"><input id="featured-date" type="date" class="input grow" value="' + ui.escapeHtml(featured.date || '') + '">' +
      '<button class="btn sm" id="save-featured">저장</button></div>' +
      '</div>' +
      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">JSON 가져오기 (idols)</h2></div>' +
      '<textarea id="imp" rows="6" class="ta" placeholder="idols.json 형식(배열 또는 {members:[...]})을 붙여넣으세요. imageUrl 포함 가능."></textarea>' +
      '<button class="btn block primary" id="do-imp">병합 적용</button>' +
      '<p class="tiny muted" style="margin:10px 0 0">같은 id는 수정, 새 id는 추가됩니다. 적용 후 페이지를 새로고침합니다.</p>' +
      '</div>' +
      '<div class="card mt12">' +
      '<div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">편집 초기화</h2></div>' +
      '<p class="small muted" style="margin:0 0 10px">수정·추가·삭제·숨김을 모두 되돌리고 원본 JSON 상태로 돌립니다.</p>' +
      '<button class="btn block ghost" id="reset-ov" style="color:var(--rose)">편집 내용 초기화 (' +
      (ov.members.length + (ov.removed || []).length + Object.keys(ov.membersEdited || {}).length + (ov.groups || []).length + (ov.inactive || []).length) + '건)</button>' +
      '</div>';

    document.getElementById('ex-overrides').addEventListener('click', function () {
      var payload = buildOverridesFile();
      ui.download(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'overrides.json');
      ui.toast('overrides.json 내려받음 · data/overrides.json 에 커밋하세요');
    });
    document.getElementById('do-imp-ov').addEventListener('click', function () {
      var txt = document.getElementById('imp-ov').value.trim();
      if (!txt) { ui.toast('JSON을 붙여넣어 주세요'); return; }
      try {
        var raw = JSON.parse(txt);
        applyOverridesFile(raw);
        ui.toast('가져왔습니다 · 새로고침합니다');
        setTimeout(function () { location.reload(); }, 700);
      } catch (e) { ui.toast('JSON 오류: ' + e.message); }
    });
    document.getElementById('add-notice').addEventListener('click', function () {
      var el = document.getElementById('notice-text');
      var text = el.value.trim();
      if (!text) { ui.toast('공지 내용을 입력해 주세요'); return; }
      S.setOverrides(function (o) {
        o.notices = (o.notices || []).concat([{ id: 'n' + Date.now().toString(36), text: text, at: SJ.isoDate(SJ.todayParts()) }]);
      });
      render(); ui.toast('공지를 추가했습니다');
    });
    panel.querySelectorAll('[data-del-notice]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-del-notice');
        S.setOverrides(function (o) { o.notices = (o.notices || []).filter(function (x, idx) { return idx !== i; }); });
        render();
      });
    });
    document.getElementById('save-featured').addEventListener('click', function () {
      var id = document.getElementById('featured-id').value.trim();
      var date = document.getElementById('featured-date').value;
      S.setOverrides(function (o) { o.featured = { date: date, memberId: id }; });
      ui.toast('저장했습니다'); render();
    });
    document.getElementById('ex-idols').addEventListener('click', function () {
      var payload = {
        version: (D.idols.version || 1) + 1, updated: SJ.isoDate(SJ.todayParts()),
        groups: D.groups, members: D.members
      };
      ui.download(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'idols.json');
      ui.toast('idols.json 내려받음');
    });
    document.getElementById('ex-tarot').addEventListener('click', function () {
      ui.download(new Blob([JSON.stringify(D.tarot, null, 2)], { type: 'application/json' }), 'tarot.json');
      ui.toast('tarot.json 내려받음');
    });
    document.getElementById('ex-state').addEventListener('click', function () {
      ui.download(new Blob([S.exportState()], { type: 'application/json' }), 'kpop-fortune-state.json');
      ui.toast('백업 내려받음');
    });
    document.getElementById('do-imp').addEventListener('click', function () {
      var txt = document.getElementById('imp').value.trim();
      if (!txt) { ui.toast('JSON을 붙여넣어 주세요'); return; }
      try {
        var raw = JSON.parse(txt);
        var norm = KPF.data.normalizeIdols(raw);
        if (!norm.members.length) throw new Error('members가 없습니다');
        S.setOverrides(function (o) {
          norm.groups.forEach(function (g) {
            if (!D.groupMap[g.id]) o.groups.push(g);
            else { o.groupsEdited = o.groupsEdited || {}; o.groupsEdited[g.id] = g; }
          });
          norm.members.forEach(function (m) {
            if (D.memberMap[m.id]) o.membersEdited[m.id] = m;
            else o.members.push(m);
          });
        });
        ui.toast(norm.members.length + '명 병합 · 새로고침합니다');
        setTimeout(function () { location.reload(); }, 700);
      } catch (e) {
        ui.toast('JSON 오류: ' + e.message);
      }
    });
    document.getElementById('reset-ov').addEventListener('click', function () {
      ui.modal({
        title: '편집 초기화',
        body: '<p class="small muted">관리자 편집 내용을 모두 지웁니다. 계속할까요?</p><button class="btn block" id="ok" style="color:var(--rose)">초기화</button>',
        onMount: function (w) {
          w.querySelector('#ok').addEventListener('click', function () {
            S.setOverrides(function (o) {
              o.groups = []; o.members = []; o.membersEdited = {}; o.removed = []; o.inactive = [];
              o.tarotCards = {}; o.groupsEdited = {}; o.spreads = []; o.sajuTexts = {};
              o.notices = []; o.featured = { date: '', memberId: '' };
            });
            ui.closeModal(); location.reload();
          });
        }
      });
    });
  }

  /* ---------- 이미지 관리 (Phase 3-3) ----------
   * 멤버 검색 → 썸네일 목록 → 활성/비활성 · 대표 지정 · 특정 날짜 고정(imagePin)
   * 후보 CSV 가져오기 → 채택, 사진 없음/깨짐/오래됨 필터, 홈 featured 지정.
   * 편집 결과는 overrides.json 의 idols[id].images / idols[id].imagePin 으로 내보내집니다.
   */
  var IM = { q: '', filter: 'all', broken: {}, probed: false, csv: '', csvRows: [] };

  function imagesTab(panel) {
    paint();

    function poolOf(m) {
      return (KPF.images && KPF.images.imagesOf) ? KPF.images.imagesOf(m) : (m.images || []);
    }
    function statusOf(m) {
      if (IM.broken[m.id]) return 'broken';
      return KPF.images && KPF.images.statusOf ? KPF.images.statusOf(m) : 'ok';
    }

    function paint() {
      var list = D.members.filter(function (m) {
        if (!IM.q) return true;
        var g = D.groupMap[m.group] || {};
        return (m.name + (m.nameKo || '') + (m.nameEn || '') + (g.name || '')).toLowerCase().indexOf(IM.q.toLowerCase()) >= 0;
      });
      var counts = { all: list.length, missing: 0, broken: 0, old: 0, pinned: 0 };
      list.forEach(function (m) {
        var st = statusOf(m);
        if (st === 'missing') counts.missing++;
        if (st === 'broken') counts.broken++;
        if (st === 'old') counts.old++;
        if (m.imagePin) counts.pinned++;
      });
      if (IM.filter !== 'all') {
        list = list.filter(function (m) {
          if (IM.filter === 'pinned') return !!m.imagePin;
          return statusOf(m) === IM.filter;
        });
      }
      var feat = (S.overrides().featured) || {};
      panel.innerHTML =
        '<div class="card tight" style="border-color:rgba(251,191,36,.35)">' +
        '<div class="tiny" style="color:var(--gold);font-weight:800;letter-spacing:.06em">이미지 풀 · 오늘의 사진</div>' +
        '<p class="tiny muted" style="margin:6px 0 0;line-height:1.7">오늘의 사진은 <b>핀 &gt; 생일·데뷔 기념일 태그 &gt; 시드 로테이션(어제 사진 회피)</b> 순서로 모든 기기에서 같게 정해집니다. 편집은 브라우저에 저장되고, <b>데이터 탭 &gt; overrides.json 내보내기</b>로 반영합니다.</p>' +
        '</div>' +
        '<div class="search mt12"><span>🔍</span><input id="iq" placeholder="멤버·그룹 이름 검색" value="' + ui.escapeHtml(IM.q) + '"></div>' +
        '<div class="chips chips-scroll mt8" id="ifilter">' +
        chip('all', '전체 ' + counts.all) + chip('missing', '사진 없음 ' + counts.missing) +
        chip('broken', '깨짐 ' + counts.broken) + chip('old', '오래됨 ' + counts.old) +
        chip('pinned', '고정됨 ' + counts.pinned) + '</div>' +
        '<p class="tiny muted">' + list.length + '명 표시 · 깨짐 판정은 이 브라우저에서 썸네일을 불러와 확인합니다 ' +
        (IM.probed ? '· 확인 완료' : '· 확인 중…') + '</p>' +
        '<div class="list" id="ilist">' + list.slice(0, 120).map(function (m) {
          var g = D.groupMap[m.group] || {};
          var imgs = poolOf(m);
          var st = statusOf(m);
          var badge = st === 'missing' ? '<span class="tag" style="border-color:rgba(251,191,36,.5)">사진 없음</span>' :
            st === 'broken' ? '<span class="tag" style="border-color:rgba(239,68,68,.6);color:var(--rose)">깨짐</span>' :
              st === 'old' ? '<span class="tag">오래됨</span>' : '';
          return '<div class="list-row">' +
            '<span style="width:44px;flex:none">' + ui.avatar({ name: m.name, group: m.group, imageUrl: (imgs[0] || {}).url || '' }, 44) + '</span>' +
            '<div class="grow"><div class="t">' + ui.escapeHtml(m.name) + ' ' + badge + (m.imagePin ? ' 📌' : '') + '</div>' +
            '<div class="d">' + ui.escapeHtml(g.name || m.group) + ' · 사진 ' + imgs.filter(function (i) { return i.active !== false; }).length + '/' + imgs.length + '장' +
            (m.imagePick ? ' · 오늘 #' + (m.imagePick.index + 1) + '(' + ({ pin: '핀', event: '기념일', seed: '로테이션', none: '-' }[m.imagePick.source] || '-') + ')' : '') + '</div></div>' +
            '<button class="btn sm ghost" data-img="' + m.id + '">관리</button></div>';
        }).join('') + '</div>' +
        '<div class="card mt12"><div class="section-head" style="margin-bottom:8px"><h2 style="font-size:14.5px">홈 오늘의 메인 아이돌</h2></div>' +
        '<div class="row" style="gap:8px"><input id="ft-id" class="input grow" placeholder="memberId (예: bts-rm)" value="' + ui.escapeHtml(feat.memberId || '') + '">' +
        '<input id="ft-date" type="date" class="input" value="' + ui.escapeHtml(feat.date || '') + '"></div>' +
        '<button class="btn sm block mt8" id="ft-save">저장</button></div>';

      var iq = document.getElementById('iq');
      iq.addEventListener('input', function () {
        IM.q = this.value;
        var pos = this.selectionStart;
        paint();
        var el2 = document.getElementById('iq'); el2.focus(); el2.setSelectionRange(pos, pos);
      });
      document.getElementById('ifilter').addEventListener('click', function (e) {
        var b = e.target.closest('[data-f]'); if (!b) return;
        IM.filter = b.getAttribute('data-f'); paint();
      });
      panel.querySelectorAll('[data-img]').forEach(function (b) {
        b.addEventListener('click', function () { editImages(D.memberMap[b.getAttribute('data-img')]); });
      });
      document.getElementById('ft-save').addEventListener('click', function () {
        var id = document.getElementById('ft-id').value.trim();
        var date = document.getElementById('ft-date').value;
        S.setOverrides(function (o) { o.featured = { date: date, memberId: id }; });
        ui.toast('저장했습니다');
      });
      probe();
    }

    function chip(k, label) {
      return '<button class="chip ' + (IM.filter === k ? 'on' : '') + '" data-f="' + k + '">' + label + '</button>';
    }

    /* 깨진 썸네일 표시 (한 번만) */
    function probe() {
      if (IM.probed) return;
      IM.probed = true;
      var pending = 0;
      D.members.forEach(function (m) {
        var imgs = poolOf(m).filter(function (i) { return i.active !== false; });
        imgs.forEach(function (img) {
          pending++;
          var el = new Image();
          el.referrerPolicy = 'no-referrer';
          el.onerror = function () { IM.broken[m.id] = true; if (IM.filter === 'broken') paint(); };
          el.src = img.thumb || img.url;
        });
      });
      if (!pending) return;
      setTimeout(function () { if (IM.filter === 'all') paint(); }, 4000);
    }

    /* 멤버 1명 상세 */
    function editImages(m) {
      if (!m) return;
      var live = m; /* 최신 데이터 참조 */
      function imgs() { return (KPF.images ? KPF.images.imagesOf(live) : (live.images || [])).slice(); }
      function save(list, pin) {
        S.setOverrides(function (o) {
          o.membersEdited[m.id] = Object.assign({}, o.membersEdited[m.id] || {}, { images: list });
          if (pin !== undefined) o.membersEdited[m.id].imagePin = pin;
        });
        KPF.data.reload().then(function (d) {
          D = d; IM.probed = false;
          var next = D.memberMap[m.id];
          if (next) live = next;
          ui.closeModal();
          editImages(live);
          paint();
        });
      }
      var pin = live.imagePin || null;
      var g = D.groupMap[live.group] || {};
      var body =
        '<div class="tiny muted">' + ui.escapeHtml(g.name || live.group) + ' · 사진 ' + imgs().length + '장 · 오늘 #' +
        ((live.imagePick && live.imagePick.index >= 0) ? live.imagePick.index + 1 : '-') + '</div>' +
        '<div class="img-grid mt8" id="igrid">' + imgs().map(function (it, i) {
          return '<div class="img-item' + (it.active === false ? ' off' : '') + '">' +
            '<div class="img-thumb"><img src="' + ui.escapeHtml(it.thumb || it.url) + '" alt="" referrerpolicy="no-referrer" loading="lazy"></div>' +
            '<div class="tiny" style="margin:4px 0 2px">#' + (i + 1) + ' ' + ui.escapeHtml(it.taken || '') + '</div>' +
            '<div class="tiny muted" style="margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + ui.escapeHtml(it.license || it.credit || '') + '</div>' +
            '<div class="row" style="gap:4px;flex-wrap:wrap">' +
            '<button class="btn sm ghost" data-tog="' + i + '">' + (it.active === false ? '켜기' : '끄기') + '</button>' +
            '<button class="btn sm ghost" data-rep="' + i + '">대표</button>' +
            '<button class="btn sm ghost" data-pin="' + i + '" style="color:var(--gold)">핀</button>' +
            '<button class="btn sm ghost" data-rm="' + i + '" style="color:var(--rose)">삭제</button>' +
            '</div></div>';
        }).join('') + '</div>' +
        (imgs().length ? '' : '<p class="small muted">등록된 사진이 없습니다. 그룹 컬러 그라데이션 + 이니셜 아바타로 표시됩니다.</p>') +
        '<div class="card tight mt12"><div class="tiny muted" style="margin-bottom:6px">사진 추가 (직접 URL)</div>' +
        '<input id="iu" class="input" placeholder="https://upload.wikimedia.org/...jpg">' +
        '<div class="field-row mt8"><input id="ic" class="input" placeholder="credit (작성자)"><input id="il" class="input" placeholder="license"></div>' +
        '<div class="field-row mt8"><input id="it" class="input" placeholder="taken (2024-05)"><input id="itg" class="input" placeholder="tags (생일,무대)"></div>' +
        '<button class="btn sm block mt8" id="iadd">사진 추가</button></div>' +
        '<div class="card tight mt12"><div class="tiny muted" style="margin-bottom:6px">특정 날짜 고정 (imagePin)</div>' +
        '<p class="tiny muted" style="margin:0 0 6px">지정한 날짜에는 그 사진이 항상 나옵니다. ' + (pin && pin.index !== undefined ? '현재 핀: ' + ui.escapeHtml(pin.date || '항상') + ' → #' + (Number(pin.index) + 1) : '핀 없음') + '</p>' +
        '<div class="field-row"><input id="ipd" type="date" class="input" value="' + ui.escapeHtml((pin && pin.date) || '') + '">' +
        '<input id="ipi" type="number" min="1" class="input" placeholder="사진 번호" value="' + (pin && pin.index !== undefined ? Number(pin.index) + 1 : '') + '"></div>' +
        '<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm grow" id="ipin">핀 저장</button>' +
        '<button class="btn sm grow ghost" id="iunpin">핀 해제</button></div></div>' +
        '<div class="card tight mt12"><div class="tiny muted" style="margin-bottom:6px">후보 CSV 가져오기 (tools/collect_images.py 결과)</div>' +
        '<textarea id="icsv" rows="4" class="ta" placeholder="memberId,memberName,title,url,thumb,artist,license,taken... 첫 줄 헤더 포함">' + ui.escapeHtml(IM.csv) + '</textarea>' +
        '<button class="btn sm block mt8" id="icsv-go">후보 불러오기</button><div id="icsv-list" class="mt8"></div></div>';

      ui.modal({
        title: '이미지 관리 · ' + m.name,
        wide: true,
        body: body,
        onMount: function (w) {
          function cur() { return imgs(); }
          w.querySelectorAll('[data-tog]').forEach(function (b) {
            b.addEventListener('click', function () {
              var list = cur(); var i = +b.getAttribute('data-tog');
              list[i] = Object.assign({}, list[i], { active: list[i].active === false });
              save(list);
            });
          });
          w.querySelectorAll('[data-rep]').forEach(function (b) {
            b.addEventListener('click', function () {
              var list = cur(); var i = +b.getAttribute('data-rep');
              var img = list.splice(i, 1)[0];
              list.unshift(img);
              save(list);
              ui.toast('대표 사진으로 지정했습니다');
            });
          });
          w.querySelectorAll('[data-rm]').forEach(function (b) {
            b.addEventListener('click', function () {
              var list = cur(); var i = +b.getAttribute('data-rm');
              list.splice(i, 1);
              save(list);
            });
          });
          w.querySelectorAll('[data-pin]').forEach(function (b) {
            b.addEventListener('click', function () {
              var i = +b.getAttribute('data-pin');
              var d = w.querySelector('#ipd').value;
              save(cur(), { date: d || 'always', index: i });
              ui.toast(d ? d + ' 에 #' + (i + 1) + ' 고정' : '항상 #' + (i + 1) + ' 고정');
            });
          });
          w.querySelector('#iadd').addEventListener('click', function () {
            var url = w.querySelector('#iu').value.trim();
            if (!url) { ui.toast('이미지 URL을 입력해 주세요'); return; }
            var list = cur();
            list.push({
              url: url, thumb: url,
              credit: w.querySelector('#ic').value.trim(),
              license: w.querySelector('#il').value.trim(),
              taken: w.querySelector('#it').value.trim(),
              tags: w.querySelector('#itg').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
              weight: 1, active: true
            });
            save(list);
            ui.toast('사진을 추가했습니다');
          });
          w.querySelector('#ipin').addEventListener('click', function () {
            var d = w.querySelector('#ipd').value;
            var n = +w.querySelector('#ipi').value;
            if (!n) { ui.toast('사진 번호를 입력해 주세요'); return; }
            save(cur(), { date: d || 'always', index: n - 1 });
            ui.toast('핀을 저장했습니다');
          });
          w.querySelector('#iunpin').addEventListener('click', function () {
            save(cur(), null);
            ui.toast('핀을 해제했습니다');
          });
          w.querySelector('#icsv-go').addEventListener('click', function () {
            var txt = w.querySelector('#icsv').value.trim();
            if (!txt) { ui.toast('CSV를 붙여넣어 주세요'); return; }
            IM.csv = txt;
            var rows = parseCsv(txt).filter(function (r) {
              return (r.memberId && r.memberId === m.id) ||
                (!r.memberId && r.memberName && String(r.memberName).toLowerCase() === String(m.nameEn || m.name).toLowerCase());
            });
            var host = w.querySelector('#icsv-list');
            if (!rows.length) { host.innerHTML = '<p class="tiny muted">이 멤버의 후보가 없습니다.</p>'; return; }
            host.innerHTML = '<div class="tiny muted" style="margin-bottom:4px">후보 ' + rows.length + '장 — 채택하면 이 멤버의 사진 풀에 추가됩니다.</div>' +
              rows.slice(0, 12).map(function (r, i) {
                return '<div class="list-row">' +
                  '<span style="width:48px;flex:none"><img src="' + ui.escapeHtml(r.thumb || r.url) + '" alt="" referrerpolicy="no-referrer" style="width:48px;height:48px;object-fit:cover;border-radius:8px"></span>' +
                  '<div class="grow"><div class="t" style="font-size:12.5px">' + ui.escapeHtml((r.title || '').replace(/^File:/, '').slice(0, 42)) + '</div>' +
                  '<div class="d">' + ui.escapeHtml(r.taken || '') + ' · ' + ui.escapeHtml(r.license || '') + '</div></div>' +
                  '<button class="btn sm" data-adopt="' + i + '">채택</button></div>';
              }).join('');
            host.querySelectorAll('[data-adopt]').forEach(function (b) {
              b.addEventListener('click', function () {
                var r = rows[+b.getAttribute('data-adopt')];
                var list = cur();
                if (list.some(function (x) { return x.url === r.url; })) { ui.toast('이미 추가된 사진입니다'); return; }
                list.push({
                  url: r.url, thumb: r.thumb || r.url,
                  credit: ((r.artist || '') + ' / ' + (r.license || '')).trim(),
                  license: r.license || '', taken: r.taken || '',
                  tags: [], weight: 1, active: true
                });
                save(list);
                ui.toast('채택했습니다');
              });
            });
          });
        }
      });
    }
  }

  /* 간단 CSV 파서 (따옴표·줄바꿈 허용) */
  function parseCsv(text) {
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c !== '\r') cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    if (!rows.length) return [];
    var head = rows.shift().map(function (h) { return String(h).trim(); });
    return rows.filter(function (r) { return r.length > 1; }).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { if (h) o[h] = r[i]; });
      return o;
    });
  }

  /* 로컬 편집 → 저장소에 커밋할 overrides.json 형식 */
  function buildOverridesFile() {
    var ov = S.overrides();
    var idols = {};
    (ov.inactive || []).forEach(function (id) { idols[id] = Object.assign(idols[id] || {}, { active: false }); });
    Object.keys(ov.membersEdited || {}).forEach(function (id) { idols[id] = Object.assign(idols[id] || {}, ov.membersEdited[id]); });
    (ov.members || []).forEach(function (m) { idols[m.id] = Object.assign(idols[m.id] || {}, m); });
    return {
      version: 1,
      updated: SJ.isoDate(SJ.todayParts()),
      idols: idols,
      groups: ov.groupsEdited || {},
      tarot: { cards: ov.tarotCards || {}, spreads: ov.spreads || [] },
      notices: ov.notices || [],
      featured: ov.featured || { date: '', memberId: '' }
    };
  }

  /* 저장소 overrides.json → 로컬 편집 상태 */
  function applyOverridesFile(raw) {
    var idols = (raw && raw.idols) || {};
    var tarot = (raw && raw.tarot) || {};
    S.setOverrides(function (o) {
      Object.keys(idols).forEach(function (id) {
        var patch = idols[id] || {};
        if (patch.active === false && o.inactive.indexOf(id) < 0) o.inactive.push(id);
        if (patch.active === true) o.inactive = o.inactive.filter(function (x) { return x !== id; });
        var rest = Object.assign({}, patch); delete rest.active;
        if (Object.keys(rest).length) {
          if (D && D.memberMap[id]) o.membersEdited[id] = Object.assign({}, o.membersEdited[id] || {}, rest);
          else o.members.push(Object.assign({ id: id, group: rest.group || 'etc' }, rest));
        }
      });
      if (raw && raw.groups) { o.groupsEdited = Object.assign({}, o.groupsEdited || {}, raw.groups); }
      o.tarotCards = Object.assign({}, o.tarotCards || {}, tarot.cards || {});
      if (tarot.spreads) o.spreads = tarot.spreads;
      if (raw && raw.notices) o.notices = raw.notices;
      if (raw && raw.featured) o.featured = raw.featured;
    });
  }

  /* ---------- 설정(궁합 계수) ---------- */
  function config(panel) {
    var cfg = S.setting('scoreCoef') || SJ.SCORE_CFG;
    var fields = [
      ['base', '기본값', '48'], ['stat', '고정 궁합 계수', '0.28'], ['iljin', '오늘 일진 계수', '1.1'],
      ['inyeon', '인연 지수 계수', '0.9'], ['both', '양쪽 좋은 날 가산', '14'], ['one', '한쪽 좋은 날 가산', '5'],
      ['chung', '일지 충 감점', '-6'], ['min', '최소 점수', '40'], ['max', '최대 점수', '99']
    ];
    panel.innerHTML =
      '<p class="tiny muted" style="margin:0 0 10px">궁합 점수 v2 계수입니다. 바꾸면 전체 사용자 점수에 바로 반영됩니다.</p>' +
      '<div class="card">' + fields.map(function (f) {
        return '<div class="field-row"><div class="field"><label>' + f[1] + '</label>' +
          '<input type="number" step="0.01" class="coef" data-k="' + f[0] + '" value="' + (cfg[f[0]] !== undefined ? cfg[f[0]] : f[2]) + '"></div></div>';
      }).join('') +
      '<button class="btn primary block" id="save-coef">저장</button>' +
      '<button class="btn block ghost mt8" id="reset-coef">기본값(48 · 0.28 · 1.1 · 0.9 · 14 · 5 · −6)</button>' +
      '</div>' +
      '<div class="card mt12"><div class="tiny muted">미리보기</div><div id="coef-preview" class="small" style="margin-top:6px"></div></div>';

    function preview() {
      var o = {};
      panel.querySelectorAll('.coef').forEach(function (i) { o[i.getAttribute('data-k')] = +i.value; });
      var sample = SJ.scoreV2({ ilgan: 22, ilji: 16, ohaeng: 14, iljin: 9, inyeon: 5 }, 1, 7, 2);
      document.getElementById('coef-preview').textContent =
        '예시(일간22·지지16·오행14·일진9·인연5) → ' + sample.total + '점 · 특별한 날 ' + (sample.specialDay ? '예' : '아니오');
    }
    panel.querySelectorAll('.coef').forEach(function (i) { i.addEventListener('input', preview); });
    preview();
    document.getElementById('save-coef').addEventListener('click', function () {
      var o = {};
      panel.querySelectorAll('.coef').forEach(function (i) { o[i.getAttribute('data-k')] = +i.value; });
      S.setSetting('scoreCoef', o);
      SJ.setScoreConfig(o);
      ui.toast('계수를 저장했습니다');
      render();
    });
    document.getElementById('reset-coef').addEventListener('click', function () {
      S.setSetting('scoreCoef', null);
      SJ.setScoreConfig({ base: 48, stat: 0.28, iljin: 1.1, inyeon: 0.9, both: 14, one: 5, chung: -6, min: 40, max: 99 });
      ui.toast('기본값으로 되돌렸습니다'); render();
    });
  }

  function refresh() {
    KPF.data.reload().then(function (d) { D = d; render(); });
  }

  KPF.data.load().then(function (d) {
    D = d;
    var coef = S.setting('scoreCoef');
    if (coef) SJ.setScoreConfig(coef);
    render();
  });
})();
