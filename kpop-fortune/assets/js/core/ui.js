/*!
 * KPF UI — 공통 화면 틀, 토스트, 모달, 아바타, 결과 이미지(Canvas)
 */
(function (global) {
  'use strict';
  var S = global.KPF.store;

  var NAV = [
    { href: 'index.html', label: '홈', icon: '✦', key: 'home' },
    { href: 'idols.html', label: '아이돌', icon: '★', key: 'idols' },
    { href: 'match.html', label: '궁합', icon: '♥', key: 'match' },
    { href: 'tarot.html', label: '타로', icon: '☾', key: 'tarot' },
    { href: 'favorites.html', label: 'MY', icon: '☰', key: 'my' }
  ];

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function escapeHtml(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 헤더/하단 내비 ---------- */
  function header(page) {
    var host = document.getElementById('kpf-header');
    if (!host) return;
    var u = S.currentUser();
    var authLabel = u ? escapeHtml(u.name || u.email.split('@')[0]) + '님' : '로그인';
    var authHref = u ? 'auth.html' : 'auth.html';
    host.innerHTML =
      '<div class="topbar">' +
      '<a class="brand" href="index.html"><span class="brand-mark">✦</span><span class="brand-text">K-STAR<em>사주</em></span></a>' +
      '<div class="top-actions">' +
      '<a class="chip-auth' + (u ? ' on' : '') + '" href="' + authHref + '">' + authLabel + '</a>' +
      (S.isAdmin() ? '<a class="chip-admin" href="admin.html">관리</a>' : '') +
      '</div></div>';
  }

  function bottomNav(page) {
    var host = document.getElementById('kpf-nav');
    if (!host) return;
    host.innerHTML = '<nav class="bottomnav">' + NAV.map(function (n) {
      var isOn = n.key === page || (n.key === 'my' && (page === 'favorites' || page === 'auth' || page === 'premium'));
      return '<a href="' + n.href + '" class="' + (isOn ? 'on' : '') + '">' +
        '<span class="nav-ico">' + n.icon + '</span><span class="nav-label">' + n.label + '</span></a>';
    }).join('') + '</nav>';
  }

  /* ---------- 아바타 (외부 이미지 실패 시에도 깨지지 않음) ---------- */
  function initials(name) {
    var n = String(name || '☆').replace(/\s*\(.*?\)\s*/g, '').trim();
    if (!n) return '☆';
    if (/[가-힣]/.test(n)) return n.length > 5 ? n.slice(0, 5) : n;
    var parts = n.split(/\s+/);
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
    return n.slice(0, 4).toUpperCase();
  }

  function nameFontSize(label) {
    var n = String(label || '').length;
    if (n <= 2) return 34;
    if (n === 3) return 27;
    if (n === 4) return 22;
    return 18;
  }

  function avatar(member, size, groupColor) {
    var full = size === 'full';
    size = full ? 100 : (size || 72);
    var color = groupColor || '#7C3AED';
    var m = member || {};
    var id = 'av' + Math.random().toString(36).slice(2, 8);
    var photo = m.photo ? String(m.photo) : '';
    var dims = full ? '' : ' width="' + size + '" height="' + size + '"';
    var svg =
      '<svg viewBox="0 0 100 100"' + dims + ' class="avatar-svg" role="img" aria-label="' + escapeHtml(m.name) + '">' +
      '<defs>' +
      '<linearGradient id="g' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.95"/>' +
      '<stop offset="55%" stop-color="#EC4899" stop-opacity="0.55"/>' +
      '<stop offset="100%" stop-color="#0B0816" stop-opacity="0.95"/>' +
      '</linearGradient>' +
      '<radialGradient id="r' + id + '" cx="50%" cy="18%" r="72%">' +
      '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>' +
      '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<rect width="100" height="100" rx="26" fill="url(#g' + id + ')"/>' +
      '<rect width="100" height="100" rx="26" fill="url(#r' + id + ')"/>' +
      '<circle cx="18" cy="22" r="1.6" fill="#fff" opacity="0.8"/>' +
      '<circle cx="82" cy="30" r="1.1" fill="#fff" opacity="0.6"/>' +
      '<circle cx="70" cy="14" r="0.9" fill="#fff" opacity="0.55"/>' +
      '<circle cx="30" cy="78" r="1" fill="#fff" opacity="0.45"/>' +
      '<text x="50" y="' + (nameFontSize(initials(m.name)) > 24 ? 58 : 60) + '" text-anchor="middle" font-size="' + nameFontSize(initials(m.name)) + '" font-weight="700" fill="#ffffff" opacity="0.97" font-family="system-ui,-apple-system,\"Apple SD Gothic Neo\",sans-serif">' + escapeHtml(initials(m.name)) + '</text>' +
      '<text x="50" y="76" text-anchor="middle" font-size="8" font-weight="600" letter-spacing="1.6" fill="#ffffff" opacity="0.62" font-family="system-ui,sans-serif">' + escapeHtml((m.groupId || '').toUpperCase()) + '</text>' +
      '</svg>';
    var spanStyle = full
      ? 'width:100%;height:auto;display:block'
      : 'width:' + size + 'px;height:' + size + 'px';
    if (!photo) return '<span class="avatar" style="' + spanStyle + '">' + svg + '</span>';
    return '<span class="avatar" style="' + spanStyle + '">' + svg + '</span>';
  }

  /* ---------- 토스트 ---------- */
  function toast(msg, ms) {
    var t = document.getElementById('kpf-toast');
    if (!t) {
      t = el('div', 'toast'); t.id = 'kpf-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, ms || 2400);
  }

  /* ---------- 모달 ---------- */
  function modal(opts) {
    closeModal();
    var wrap = el('div', 'modal-wrap');
    wrap.id = 'kpf-modal';
    wrap.innerHTML = '<div class="modal-backdrop"></div><div class="modal ' + (opts.wide ? 'wide' : '') + '">' +
      '<button class="modal-close" aria-label="닫기">✕</button>' +
      (opts.title ? '<h3 class="modal-title">' + opts.title + '</h3>' : '') +
      '<div class="modal-body">' + opts.body + '</div></div>';
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('on'); });
    wrap.querySelector('.modal-backdrop').addEventListener('click', closeModal);
    wrap.querySelector('.modal-close').addEventListener('click', closeModal);
    if (opts.onMount) opts.onMount(wrap);
    return wrap;
  }
  function closeModal() {
    var w = document.getElementById('kpf-modal');
    if (w) { w.classList.remove('on'); setTimeout(function () { w.remove(); }, 180); }
  }

  /* ---------- 로그인 장벽 ---------- */
  function needLogin(nextUrl, reason) {
    if (S.currentUser()) return false;
    modal({
      title: '로그인이 필요해요',
      body: '<p class="muted">' + escapeHtml(reason || '생년월일을 저장하고 궁합·사주를 보려면 계정이 필요합니다.') + '</p>' +
        '<p class="muted small">가입은 이메일과 비밀번호만 있으면 되고, 30초면 끝납니다.</p>',
      onMount: function (w) {
        w.querySelector('.modal-body').insertAdjacentHTML('beforeend',
          '<a class="btn primary block" href="auth.html?next=' + encodeURIComponent(nextUrl || location.pathname + location.search) + '">가입 / 로그인</a>' +
          '<button class="btn ghost block" data-close>나중에</button>');
        w.querySelector('[data-close]').addEventListener('click', closeModal);
      }
    });
    return true;
  }

  /* ---------- 잠금 카드 ---------- */
  function lockBox(title, desc, planId, cta) {
    return '<div class="lockbox">' +
      '<div class="lock-ico">🔒</div>' +
      '<h4>' + escapeHtml(title) + '</h4>' +
      '<p class="muted small">' + escapeHtml(desc) + '</p>' +
      '<a class="btn primary" href="premium.html?plan=' + encodeURIComponent(planId || 'detail') + '">' + escapeHtml(cta || '잠금 해제') + '</a>' +
      '</div>';
  }

  /* ---------- 동작: 스크롤 등장 ---------- */
  function reveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in global)) {
      Array.prototype.forEach.call(items, function (i) { i.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(items, function (i) { io.observe(i); });
  }

  /* ---------- 별 배경 ---------- */
  function stars(hostId, count) {
    var host = document.getElementById(hostId);
    if (!host) return;
    var html = '';
    for (var i = 0; i < (count || 60); i++) {
      var x = (Math.random() * 100).toFixed(2);
      var y = (Math.random() * 100).toFixed(2);
      var s = (Math.random() * 1.8 + 0.6).toFixed(2);
      var d = (Math.random() * 6 + 3).toFixed(1);
      var o = (Math.random() * 0.5 + 0.25).toFixed(2);
      html += '<span style="left:' + x + '%;top:' + y + '%;width:' + s + 'px;height:' + s + 'px;opacity:' + o + ';animation-delay:' + d + 's"></span>';
    }
    host.innerHTML = html;
  }

  /* ---------- Canvas 결과 이미지 ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var words = String(text).split(' ');
    var line = '', lines = [];
    for (var n = 0; n < words.length; n++) {
      var test = line ? line + ' ' + words[n] : words[n];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line); line = words[n];
        if (maxLines && lines.length >= maxLines) break;
      } else line = test;
    }
    if (line && (!maxLines || lines.length < maxLines)) lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lineHeight); });
    return lines.length;
  }

  function drawShareCard(data) {
    var W = 1080, H = 1350;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#140B26');
    bg.addColorStop(0.55, '#0B0816');
    bg.addColorStop(1, '#240D2B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* 별 */
    for (var i = 0; i < 160; i++) {
      ctx.globalAlpha = Math.random() * 0.5 + 0.15;
      ctx.fillStyle = '#fff';
      var r = Math.random() * 1.6 + 0.4;
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* 오라 */
    var aura = ctx.createRadialGradient(W / 2, 470, 60, W / 2, 470, 520);
    aura.addColorStop(0, 'rgba(124,58,237,0.55)');
    aura.addColorStop(0.55, 'rgba(236,72,153,0.16)');
    aura.addColorStop(1, 'rgba(11,8,22,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 30px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    ctx.fillText('K-STAR 사주 · 오늘의 궁합', W / 2, 120);

    ctx.fillStyle = '#fff';
    ctx.font = '700 46px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    ctx.fillText(data.date + ' 기준', W / 2, 180);

    /* 점수 링 */
    var cx = W / 2, cy = 470, R = 210;
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    var grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, '#7C3AED');
    grad.addColorStop(1, '#EC4899');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (data.score / 100));
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '800 132px system-ui,-apple-system,sans-serif';
    ctx.fillText(String(data.score), cx, cy + 30);
    ctx.font = '600 34px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('점', cx, cy + 84);

    /* 이름 */
    ctx.fillStyle = '#fff';
    ctx.font = '700 44px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    ctx.fillText(data.userName + '  ♥  ' + data.idolName, W / 2, 790);
    ctx.font = '500 30px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(data.groupName || '', W / 2, 836);

    /* 서브 점수 3개 */
    var subs = data.subs || [];
    var bw = 240, gap = 40, sx = (W - (bw * subs.length + gap * (subs.length - 1))) / 2;
    subs.forEach(function (s, idx) {
      var x = sx + idx * (bw + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, x, 900, bw, 150, 24); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '600 26px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
      ctx.fillText(s.label, x + bw / 2, 946);
      ctx.fillStyle = '#F9A8D4';
      ctx.font = '800 52px system-ui,-apple-system,sans-serif';
      ctx.fillText(String(s.value), x + bw / 2, 1012);
    });

    /* 문구 */
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = '500 32px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    wrapText(ctx, data.line || '', W / 2, 1140, W - 180, 46, 3);

    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.font = '500 24px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    ctx.fillText('재미로 보는 가상 궁합 · kpop-fortune', W / 2, H - 70);

    return c;
  }

  function shareImage(canvas, filename) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) return resolve(null);
        var file = new File([blob], filename || 'kpop-fortune.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'K-STAR 사주 궁합', text: '오늘의 궁합 결과' })
            .then(function () { resolve('shared'); })
            .catch(function () { resolve(download(blob, filename)); });
        } else {
          resolve(download(blob, filename));
        }
      }, 'image/png');
    });
  }

  function download(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename || 'kpop-fortune.png';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    return 'downloaded';
  }

  function fmtWon(n) { return Number(n).toLocaleString('ko-KR') + '원'; }

  var _page = 'home';
  function refreshHeader(page) { header(page || _page); }

  function boot(page, opts) {
    opts = opts || {};
    _page = page;
    header(page);
    bottomNav(page);
    reveal();
    if (opts.stars !== false) stars('kpf-stars', opts.starCount || 70);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  }

  global.KPF = global.KPF || {};
  global.KPF.ui = {
    el: el, escapeHtml: escapeHtml, avatar: avatar, initials: initials,
    toast: toast, modal: modal, closeModal: closeModal, needLogin: needLogin, lockBox: lockBox,
    reveal: reveal, stars: stars, boot: boot, refreshHeader: refreshHeader,
    drawShareCard: drawShareCard, shareImage: shareImage, download: download, fmtWon: fmtWon
  };
})(typeof window !== 'undefined' ? window : globalThis);
