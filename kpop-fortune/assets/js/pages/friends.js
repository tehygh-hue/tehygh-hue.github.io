/* 친구 초대 3인 궁합 — 나 · 친구 · 최애 삼각 궁합 (v3)
 * Phase 5-3: 생일 원본 대신 '사주 키(일간 기운 등 최소 정보)'만 담은 초대 링크 + 이모지 결과 복사
 */
(function () {
  'use strict';
  var S = KPF.store, ui = KPF.ui, SJ = KPF.saju, U = KPF.user, I18N = KPF.i18n;
  var T = function (k, v, ko) { return I18N.tr(k, v, ko); };
  var H = function (k, v, ko) { return I18N.html(k, v, ko); };
  ui.boot('my');

  var root = document.getElementById('friends-root');
  var params = new URLSearchParams(location.search);
  var invited = decodeKey(params.get('sk') || '');
  var state = { idolId: params.get('id') || '', friend: null };
  var today = SJ.todayParts();
  var REL_SCORE = { '상생': 88, '피생': 84, '비화': 79, '상극': 68, '피극': 64 };

  /* ---------- 사주 키 인코딩/디코딩 (생일 원본 제외) ---------- */
  function encodeKey(saju, extra) {
    if (!saju) return '';
    var key = {
      v: 1,
      e: saju.dayMaster.elementIndex,
      s: saju.pillars && saju.pillars.day ? saju.pillars.day.stem : null,
      b: (saju.pillars && saju.pillars.day ? saju.pillars.day.branch : null),
      g: (U.birth() && U.birth().gender) || '',
      n: (extra && extra.n) || ''
    };
    var json = JSON.stringify(key);
    var bytes = new TextEncoder().encode(json);
    var bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeKey(str) {
    if (!str) return null;
    try {
      var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var obj = JSON.parse(new TextDecoder().decode(bytes));
      if (!obj || typeof obj.e !== 'number') return null;
      return obj;
    } catch (e) { return null; }
  }

  document.addEventListener('kpf:lang', function () { if (KPF.data.get()) render(); });
  document.addEventListener('kpf:rerender', function () { if (KPF.data.get()) render(); });
  KPF.data.load().then(function (D) {
    if (!state.idolId) state.idolId = S.favorites()[0] || D.members[0].id;
    render();
  });

  function elementName(i) { return (SJ.ELEMENTS && SJ.ELEMENTS[i]) || '기운'; }

  function liteScore(elA, elB) {
    var rel = SJ.elemRelation(elA, elB);
    return { score: REL_SCORE[rel] || 74, relation: rel };
  }

  function render() {
    var me = U.saju();
    var m = KPF.data.member(state.idolId);
    var viewerIsFriend = !!invited;

    root.innerHTML =
      '<h1 style="margin:6px 0 4px;font-size:22px;letter-spacing:-.03em">' + ui.escapeHtml(T('friends.title', null, '3인 궁합')) + '</h1>' +
      '<p class="small muted" style="margin:0 0 14px">' + ui.escapeHtml(T('friends.desc', null, '나 · 친구 · 최애의 삼각 궁합을 봅니다. 친구 생년월일은 이 브라우저에만 저장됩니다.')) + '</p>' +

      (viewerIsFriend
        ? '<div class="notice" style="margin-bottom:12px"><span>💌</span><div>' + H('friends.inviteBody', { name: (invited.n ? ui.escapeHtml(invited.n) : T('friends.aFriend', null, '친구')) }, '<b>친구가 보낸 초대</b> · 초대 링크에는 생일 원본 없이 <b>사주 키(일간 기운)</b>만 담겨 있어요. ' + (invited.n ? ui.escapeHtml(invited.n) + '님이' : '친구가') + ' 기다리고 있어요.') + '</div></div>'
        : '') +

      '<div class="card">' +
      '<div class="tiny muted" style="margin-bottom:6px">' + ui.escapeHtml(T('friends.pickBias', null, '최애 선택')) + '</div>' +
      '<div class="row" style="gap:10px">' +
      (m ? '<span style="width:48px;flex:none">' + ui.avatar({ name: m.name, group: m.group, imageUrl: m.imageUrl }, 48) + '</span>' : '') +
      '<select id="idol-sel" class="input grow">' + KPF.data.filterMembers({ sort: 'popular' }).slice(0, 300).map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === state.idolId ? ' selected' : '') + '>' + ui.escapeHtml(x.name) + ' · ' + ui.escapeHtml((KPF.data.group(x.group) || {}).name || '') + '</option>';
      }).join('') + '</select></div>' +
      '</div>' +

      '<div class="card mt12"><div class="tiny muted" style="margin-bottom:8px">' +
      ui.escapeHtml(viewerIsFriend ? T('friends.myBirthFriend', null, '내 생년월일 (친구 쪽)') : T('friends.friendBirth', null, '친구 생년월일')) + '</div>' +
      (state.friend ? '<div class="row between"><div><b>' + ui.escapeHtml(state.friend.name || '친구') + '</b>' +
        '<div class="tiny muted">' + ui.escapeHtml(U.birthLabel(state.friend)) + '</div></div>' +
        '<button class="btn sm ghost" id="friend-edit">' + ui.escapeHtml(T('friends.edit', null, '수정')) + '</button></div>'
        : '<div id="friend-form"></div>') +
      '</div>' +

      '<div id="result"></div>';

    document.getElementById('idol-sel').addEventListener('change', function () {
      state.idolId = this.value; render();
    });

    if (!state.friend) {
      var host = document.getElementById('friend-form');
      if (host) {
        U.birthForm(host, {
          blank: true,
          cta: viewerIsFriend ? T('friends.ctaMe', null, '내 사주로 3인 궁합 보기') : T('friends.ctaFriend', null, '친구 사주로 3인 궁합 보기'),
          note: viewerIsFriend
            ? T('friends.noteMe', null, '입력한 생년월일은 이 브라우저에만 저장되고 서버로 보내지 않습니다.')
            : T('friends.noteFriend', null, '친구의 동의를 받은 생년월일만 입력하세요. 이 브라우저에만 저장됩니다.'),
          onDone: function (b) {
            state.friend = Object.assign({ name: viewerIsFriend ? '나' : '친구' }, b);
            render();
          }
        });
      }
    } else {
      var fe = document.getElementById('friend-edit');
      if (fe) fe.addEventListener('click', function () { state.friend = null; render(); });
    }

    if (!me && !viewerIsFriend) {
      document.getElementById('result').innerHTML =
        '<div class="card mt12"><h3 style="margin:0 0 6px;font-size:15px">' + ui.escapeHtml(T('friends.meFirst', null, '내 생년월일 먼저')) + '</h3>' +
        '<p class="small muted" style="margin:0 0 10px">' + ui.escapeHtml(T('friends.meFirstDesc', null, '3인 궁합은 내 사주가 필요합니다.')) + '</p><div id="me-form"></div></div>';
      U.birthForm(document.getElementById('me-form'), { onDone: function () { render(); }, cta: T('friends.enterMine', null, '내 사주 입력') });
      return;
    }
    if (!state.friend) return;

    var friendSaju = SJ.analyze({
      year: state.friend.y, month: state.friend.m, day: state.friend.d,
      lunar: !!state.friend.lunar, leap: !!state.friend.leap,
      hour: state.friend.hour === '' ? null : state.friend.hour,
      minute: state.friend.minute || 0,
      trueSolar: !!state.friend.trueSolar, jasi: state.friend.jasi || 'ya'
    });
    var isj = U.idolSaju(m);
    if (!isj) { document.getElementById('result').innerHTML = '<p class="small muted mt16">' + ui.escapeHtml(T('friends.cantCalc', null, '아이돌 사주를 계산할 수 없습니다.')) + '</p>'; return; }

    var out;
    if (viewerIsFriend && invited) {
      /* 초대자(사주 키만) · 나(친구) · 최애 */
      var invEl = invited.e;
      var pAF = liteScore(invEl, friendSaju.dayMaster.elementIndex);   /* 초대자 ↔ 나 */
      var pAI = liteScore(invEl, isj.dayMaster.elementIndex);          /* 초대자 ↔ 최애 */
      var pFI = SJ.compatibility(friendSaju, isj, today, m);           /* 나 ↔ 최애 */
      var trio = Math.round(((pAF.score + pAI.score + pFI.total) / 3) * 0.8 + harmonyOf([invEl, friendSaju.dayMaster.elementIndex, isj.dayMaster.elementIndex]) * 0.2);
      out = view3({
        title: '초대자 · 나 · ' + m.name,
        total: trio,
        rows: [
          ['초대자 ♥ 나', pAF.score, pAF.relation],
          ['나 ♥ ' + m.name, pFI.total, pFI.relation],
          ['초대자 ♥ ' + m.name, pAI.score, pAI.relation]
        ],
        harmony: harmonyOf([invEl, friendSaju.dayMaster.elementIndex, isj.dayMaster.elementIndex]),
        note: '초대자 정보는 사주 키(일간 ' + elementName(invEl) + ' 기운)만 담겨 있어 두 사람의 점수는 기운 궁합으로 계산합니다.',
        m: m
      });
    } else {
      var t = SJ.threeWay(me, friendSaju, isj, today, m);
      var trio2 = Math.round((t.ab.total + t.ac.total + t.bc.total) / 3);
      out = view3({
        title: '삼각 궁합',
        total: total3(me, friendSaju, isj, t),
        rows: [
          ['나 ♥ ' + m.name, t.ac.total, t.ac.relation],
          ['나 ♥ 친구', t.ab.total, t.ab.relation],
          ['친구 ♥ ' + m.name, t.bc.total, t.bc.relation]
        ],
        harmony: t.harmony,
        note: summary(t, m),
        m: m,
        trio: trio2,
        special: t.ac.special.is || t.bc.special.is
      });
    }
    document.getElementById('result').innerHTML = out;
    bindResult(m, out);
  }

  function view3(o) {
    var score = o.total;
    return '<div class="card mt12">' +
      '<div class="row between"><b style="font-size:15px">' + ui.escapeHtml(o.title) + '</b><span class="score-pill">' + score + '점</span></div>' +
      '<p class="small muted" style="margin:8px 0 0;line-height:1.75">' + ui.escapeHtml(o.note) + '</p>' +
      '</div>' +
      '<div class="list mt12">' + o.rows.map(function (r) {
        return '<div class="list-row"><div class="grow"><div class="t">' + ui.escapeHtml(r[0]) + '</div>' +
          '<div class="d">' + r[2] + ' 관계</div></div>' +
          '<b style="color:var(--pink-2);font-size:16px">' + r[1] + '</b></div>';
      }).join('') + '</div>' +
      '<div class="card tight mt12"><div class="tiny muted">기운 궁합도</div>' +
      '<div class="gauge mt8"><span class="muted">세 사람 오행 조화</span><div class="bar"><i style="width:' + o.harmony + '%"></i></div><b>' + o.harmony + '</b></div>' +
      '</div>' +
      '<div class="card tight mt12"><div class="tiny muted">공유</div>' +
      '<p class="small muted" style="margin:6px 0 10px">이모지 결과를 복사해 카톡·인스타에 붙여 넣으세요. 초대 링크에는 생일 대신 사주 키만 담깁니다.</p>' +
      '<div class="row" style="gap:8px">' +
      '<button class="btn grow primary" id="copy-emoji">' + ui.escapeHtml((KPF.i18n && KPF.i18n.t) ? KPF.i18n.t('friends.copyEmoji') : '이모지 결과 복사') + '</button>' +
      '<button class="btn grow ghost" id="invite">' + ui.escapeHtml((KPF.i18n && KPF.i18n.t) ? KPF.i18n.t('friends.inviteLink') : '친구 초대 링크 만들기') + '</button>' +
      '</div></div>' +
      '<div class="card tight mt12"><div class="tiny muted">' + ui.escapeHtml((KPF.i18n && KPF.i18n.t) ? KPF.i18n.t('friends.keyOnly') : '') + '</div></div>';
  }

  function bindResult(m, out) {
    var copyBtn = document.getElementById('copy-emoji');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var scoreMatch = out.match(/score-pill">(\d+)/);
      var score = scoreMatch ? Number(scoreMatch[1]) : 0;
      var hearts = Math.max(1, Math.min(5, Math.round(score / 20)));
      var weather = score >= 86 ? '☀️' : score >= 79 ? '🌤️' : score >= 71 ? '⛅' : score >= 63 ? '🌧️' : '🌩️';
      var base = (ui.siteBase ? ui.siteBase() : 'https://tehygh-hue.github.io/kpop-fortune/');
      var link = base + 'friends.html?id=' + encodeURIComponent(m.id);
      var text = '💜 ' + m.name + ' 3인 궁합\n' +
        '❤️'.repeat(hearts) + '🤍'.repeat(5 - hearts) + ' ' + score + '점 ' + weather + '\n' +
        (state.friend && state.friend.name ? state.friend.name + ' · ' : '') + '나 · 최애 삼각 케미\n' +
        '#KSTAR사주 #3인궁합 #' + String(m.name).replace(/\s+/g, '') + '\n' + link;
      ui.copyText(text).then(function (ok) {
        ui.toast(ok ? T('friends.copyEmojiOk', null, '이모지 결과를 복사했어요') : T('match.copyUnsupported', null, '복사를 지원하지 않는 브라우저입니다'));
        try { S.completeMission('share'); } catch (e) { }
        grantInviteCoupons();
      });
    });
    var inv = document.getElementById('invite');
    if (inv) inv.addEventListener('click', function () {
      var me = U.saju();
      var code = me ? encodeKey(me) : '';
      var link = location.origin + location.pathname + '?id=' + encodeURIComponent(m.id) + (code ? '&sk=' + code : '');
      var text = '[' + m.name + ' 3인 궁합] 나·너·' + m.name + '의 삼각 궁합 같이 보자!\n' + link + '\n— K-STAR 사주';
      ui.copyText(text).then(function (ok) {
        grantInviteCoupons();
        ui.toast(ok ? T('friends.inviteCopied', null, '초대 링크를 복사했어요 · 무료 열람권 1장 지급') : T('match.copyUnsupported', null, '복사를 지원하지 않는 브라우저입니다'));
      });
    });
  }

  function harmonyOf(els) {
    var pairs = [[els[0], els[1]], [els[0], els[2]], [els[1], els[2]]];
    var sum = 0;
    pairs.forEach(function (p) { sum += REL_SCORE[SJ.elemRelation(p[0], p[1])] || 74; });
    return Math.round(sum / pairs.length);
  }

  function grantInviteCoupons() {
    var s = S.load();
    var k = s.session || '_guest';
    if (!s.coupons[k]) s.coupons[k] = {};
    s.coupons[k].detail = (s.coupons[k].detail || 0) + 1;
    s.coupons[k].invite = (s.coupons[k].invite || 0) + 1;
    S.save();
  }

  function total3(a, b, c, t) {
    var base = Math.round((t.ab.total + t.ac.total + t.bc.total) / 3);
    return Math.round(Math.min(98, base * 0.8 + t.harmony * 0.2));
  }

  function summary(t, m) {
    var parts = [];
    if (t.harmony >= 80) parts.push('세 사람의 오행이 서로를 살리는 조합입니다. 모이면 기운이 커집니다.');
    else if (t.harmony >= 60) parts.push('세 사람의 오행이 무난하게 섞입니다. 역할을 나누면 편합니다.');
    else parts.push('세 사람의 오행이 부딪히는 부분이 있습니다. 한 명이 중간에서 조율하면 좋습니다.');
    parts.push('나와 ' + m.name + '의 오늘 궁합은 ' + t.ac.total + '점, 친구와 ' + m.name + '은 ' + t.bc.total + '점입니다.');
    if (t.ac.special.is || t.bc.special.is) parts.push('오늘은 두 사람 중 한쪽에 특별한 날이 겹칩니다.');
    return parts.join(' ');
  }
})();
