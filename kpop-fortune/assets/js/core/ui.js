/*!
 * KPF UI — 공통 화면 틀, 토스트, 모달, 아바타(사진/이니셜), 결과 이미지(Canvas)
 * v2: 언어 전환 · 실제 사진(imageUrl) · 9:16 스토리 카드 · 공유 문구 복사
 */
(function (global) {
  'use strict';
  var S = global.KPF.store;
  var I = global.KPF.i18n;

  function t(s) { return I ? I.t(s) : s; }

  var NAV = [
    { href: 'index.html', label: 'nav.home', icon: 'i-home', key: 'home' },
    { href: 'idols.html', label: 'nav.idols', icon: 'i-star', key: 'idols' },
    { href: 'match.html', label: 'nav.match', icon: 'i-heart', key: 'match' },
    { href: 'tarot.html', label: 'nav.tarot', icon: 'i-moon', key: 'tarot' },
    { href: 'dex.html', label: 'nav.dex', icon: 'i-book', key: 'dex' },
    { href: 'favorites.html', label: 'nav.my', icon: 'i-menu', key: 'my' }
  ];

  /* ---------- 라인 아이콘 세트 (인라인 SVG 스프라이트, 요청 추가 없음) ---------- */
  var ICON_PATHS = {
    'i-home': '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/>',
    'i-star': '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z"/>',
    'i-heart': '<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20Z"/>',
    'i-moon': '<path d="M19.5 14.5A7.7 7.7 0 0 1 9.5 4.5a7.9 7.9 0 1 0 10 10Z"/>',
    'i-book': '<path d="M4 5.5A2 2 0 0 1 6 3.5h6.5a2 2 0 0 1 2 2V20a1.5 1.5 0 0 0-1.4-1.4H6A2 2 0 0 1 4 16.5Z"/><path d="M20 5.5a2 2 0 0 0-2-2h-3.5V20a1.5 1.5 0 0 1 1.4-1.4H20Z"/>',
    'i-menu': '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/>',
    'i-sun': '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
    'i-scroll': '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2Z"/><path d="M9.5 8h6M9.5 12h6M9.5 16h4"/>',
    'i-users': '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M16 6.2a3 3 0 0 1 0 5.6"/><path d="M17.5 14.3a5.5 5.5 0 0 1 3 5.2"/>',
    'i-trophy': '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5.5H5.5A2.5 2.5 0 0 0 8 10"/><path d="M16 5.5h2.5A2.5 2.5 0 0 1 16 10"/><path d="M12 13v4"/><path d="M8.5 20h7"/>',
    'i-cake': '<path d="M4 20h16v-5.5H4Z"/><path d="M4 14.5c1.4 0 1.4-1.5 2.8-1.5s1.4 1.5 2.8 1.5 1.4-1.5 2.8-1.5 1.4 1.5 2.8 1.5 1.4-1.5 2.8-1.5"/><path d="M12 9V6.5"/><path d="M12 3.5v1.2"/>',
    'i-spark': '<path d="M12 3.5 13.6 9l5.4 1.6-5.4 1.6L12 17.7l-1.6-5.5L5 10.6 10.4 9Z"/>',
    'i-arrow': '<path d="M4.5 12h14"/><path d="m13.5 7 5 5-5 5"/>',
    'i-lock': '<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    'i-flame': '<path d="M12 3.5c2.6 3 1 4.6 2.4 6.2 1.1 1.3 2.6 1.2 2.6 4A5 5 0 0 1 12 20.5a5 5 0 0 1-5-6.3c0-2.4 1.6-3.3 2.4-4.7.9-1.6.4-3.4 2.6-6Z"/>',
    'i-flower': '<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6c0-2 .8-3.6 2.4-3.6 1.6 0 2.2 1.7 1 3.2M14.4 12c2 0 3.6.8 3.6 2.4 0 1.6-1.7 2.2-3.2 1M12 14.4c0 2-.8 3.6-2.4 3.6-1.6 0-2.2-1.7-1-3.2M9.6 12c-2 0-3.6-.8-3.6-2.4C6 8 7.7 7.4 9.2 8.4"/>',
    'i-coin': '<ellipse cx="12" cy="8" rx="6" ry="3"/><path d="M6 8v8c0 1.7 2.7 3 6 3s6-1.3 6-3V8"/><path d="M6 12c0 1.7 2.7 3 6 3s6-1.3 6-3"/>',
    'i-mic': '<rect x="9.5" y="3.5" width="5" height="10" rx="2.5"/><path d="M6.5 11.5a5.5 5.5 0 0 0 11 0"/><path d="M12 17v3.5"/>',
    'i-crystal': '<path d="M12 3.5 17 9l-5 11.5L7 9Z"/><path d="M7 9h10"/>',
    'i-clover': '<path d="M12 12c-3-3-6-2.2-6 .6 0 2.4 3.4 2.6 6-.6Zm0 0c3-3 6-2.2 6 .6 0 2.4-3.4 2.6-6-.6Zm0 0c-3 3-2.2 6 .6 6 2.4 0 2.6-3.4-.6-6Zm0 0c3 3 2.2 6-.6 6-2.4 0-2.6-3.4.6-6Z"/>',
    'i-books': '<path d="M5 5.5h4.5V20H5Z"/><path d="M10.5 5.5H15V20h-4.5Z"/><path d="M16 6.2 19.5 7l-2.6 12.4L13.4 19Z"/>',
    'i-sound': '<path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    'i-mute': '<path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3Z"/><path d="m16 9.5 5 5"/><path d="m21 9.5-5 5"/>'
  };
  function icon(id, cls) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<use href="#' + id + '"></use></svg>';
  }
  function injectSprite() {
    if (document.getElementById('kpf-icons')) return;
    var svg = document.createElement('div');
    svg.id = 'kpf-icons';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    var body = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden">';
    Object.keys(ICON_PATHS).forEach(function (k) {
      body += '<symbol id="' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + ICON_PATHS[k] + '</symbol>';
    });
    body += '</svg>';
    svg.innerHTML = body;
    document.body.insertBefore(svg, document.body.firstChild);
  }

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

  /* ---------- 색 유틸 (응원봉 테마) ---------- */
  function hexToRgb(h) {
    var s = String(h || '').replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var n = parseInt(s, 16);
    if (!isFinite(n)) return [124, 58, 237];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var A = hexToRgb(a), B = hexToRgb(b);
    var c = A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); });
    return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  /* 최애 그룹 색으로 사이트 강조색 바꾸기 (Phase 5-4) */
  function applyTheme() {
    try {
      var favs = S.favorites();
      if (!favs || !favs.length) return;
      var m = global.KPF.data && global.KPF.data.member(favs[0]);
      if (!m) return;
      var g = global.KPF.data.group(m.group);
      if (!g || !g.color) return;
      var root = document.documentElement.style;
      root.setProperty('--violet', g.color);
      root.setProperty('--violet-2', mix(g.color, '#ffffff', 0.38));
      root.setProperty('--pink', mix(g.color, '#EC4899', 0.4));
      root.setProperty('--pink-2', mix(g.color, '#ffffff', 0.62));
      root.setProperty('--accent', g.color);
      root.setProperty('--accent-rgb', hexToRgb(g.color).join(', '));
      document.documentElement.setAttribute('data-theme', 'bias');
    } catch (e) { }
  }

  /* ---------- 헤더/하단 내비 ---------- */
  function langPicker() {
    var list = I ? I.languages() : [{ code: 'ko', nativeName: '한국어' }, { code: 'en', nativeName: 'English' }];
    var cur = I ? I.current() : 'ko';
    var entry = I && I.entry ? I.entry(cur) : null;
    var feedback = global.KPF.config ? (global.KPF.config.val('feedbackUrl', '') || '') : '';
    var html = '<div class="lang-wrap">' +
      '<select class="chip-lang-sel" id="kpf-lang-sel" aria-label="' + escapeHtml(t('lang.picker')) + '">' +
      list.map(function (l) {
        return '<option value="' + escapeHtml(l.code) + '"' + (l.code === cur ? ' selected' : '') + '>' +
          escapeHtml(l.nativeName) + (l.beta ? ' · ' + t('common.beta') : '') + '</option>';
      }).join('') + '</select>' +
      (entry && (entry.beta || entry.tier === 2)
        ? '<span class="lang-beta">' + t('lang.beta') + '</span>' +
          (feedback ? '<a class="lang-fb" href="' + escapeHtml(feedback) + '" target="_blank" rel="noopener">' + t('lang.feedback') + '</a>' : '')
        : '') +
      '</div>';
    return html;
  }

  function header(page) {
    var host = document.getElementById('kpf-header');
    if (!host) return;
    var u = S.currentUser();
    var authLabel = u ? escapeHtml(u.name || u.email.split('@')[0]) + ((I && I.current() === 'ko') ? '님' : '') : t('nav.login');
    var stars = S.stars();
    var cur = I ? I.current() : 'ko';
    var entry = I && I.entry ? I.entry(cur) : null;
    var kstNote = ''; /* 기준 시간 안내는 푸터로 이동 */
    host.innerHTML =
      '<div class="topbar">' +
      '<a class="brand" href="index.html"><span class="brand-mark">✦</span><span class="brand-text">K-STAR<em>' + t('brand.sub') + '</em></span></a>' +
      '<div class="top-actions">' +
      langPicker() +
      '<a class="chip-stars" href="premium.html#earn" aria-label="star points">★ ' + stars + '</a>' +
      '<a class="chip-auth' + (u ? ' on' : '') + '" href="auth.html">' + authLabel + '</a>' +
      (S.isAdmin() ? '<a class="chip-admin" href="admin.html">' + t('nav.admin') + '</a>' : '') +
      '</div></div>' + kstNote;
    var sel = document.getElementById('kpf-lang-sel');
    if (sel) sel.addEventListener('change', function () {
      var next = this.value;
      sel.disabled = true;
      (I ? I.set(next) : Promise.resolve()).then(function () {
        header(page); bottomNav(page); applyTheme();
        try { document.dispatchEvent(new CustomEvent('kpf:rerender')); } catch (e) { }
      });
    });
  }

  function bottomNav(page) {
    var host = document.getElementById('kpf-nav');
    if (!host) return;
    host.innerHTML = '<nav class="bottomnav">' + NAV.map(function (n) {
      var isOn = n.key === page || (n.key === 'my' && (page === 'favorites' || page === 'auth' || page === 'premium'));
      return '<a href="' + n.href + '" class="' + (isOn ? 'on' : '') + '">' +
        '<span class="nav-ico">' + icon(n.icon) + '</span><span class="nav-label">' + t(n.label) + '</span></a>';
    }).join('') + '</nav>';
  }

  /* ---------- 아바타 (실제 사진 → 실패 시 SVG 이니셜) ---------- */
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

  function svgAvatar(m, size, color, full) {
    var id = 'av' + Math.random().toString(36).slice(2, 8);
    var dims = full ? '' : ' width="' + size + '" height="' + size + '"';
    return '<svg viewBox="0 0 100 100"' + dims + ' class="avatar-svg" role="img" aria-label="' + escapeHtml(m.name) + '">' +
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
      '<text x="50" y="' + (nameFontSize(initials(m.name)) > 24 ? 58 : 60) + '" text-anchor="middle" font-size="' + nameFontSize(initials(m.name)) + '"font-weight="700" fill="#ffffff" opacity="0.97" font-family="system-ui,-apple-system,\'Apple SD Gothic Neo\',sans-serif">' + escapeHtml(initials(m.name)) + '</text>' +
      '<text x="50" y="76" text-anchor="middle" font-size="8" font-weight="600" letter-spacing="1.6" fill="#ffffff" opacity="0.62" font-family="system-ui,sans-serif">' + escapeHtml((m.groupId || '').toUpperCase()) + '</text>' +
      '</svg>';
  }

  function avatar(member, size, groupColor) {
    var full = size === 'full';
    size = full ? 100 : (size || 72);
    var m = member || {};
    var color = groupColor || '#7C3AED';
    /* 그룹 강조색(응원봉 테마·이니셜 아바타) — Phase 3-1 / 5-4 */
    if (!groupColor && m.group && global.KPF.data && global.KPF.data.group) {
      try {
        var g = global.KPF.data.group(m.group);
        if (g && g.color) color = g.color;
      } catch (e) { }
    }
    var spanStyle = full ? 'width:100%;height:auto;display:block' : 'width:' + size + 'px;height:' + size + 'px';
    var inner = svgAvatar(m, size, color, full);
    var url = m.imageUrl || m.photo || '';
    if (url) {
      /* data-src: 화면에 들어올 때 순차 로딩(요청 폭주·429 방지). 실패 시 SVG 아바타 유지 */
      inner = '<img class="avatar-photo" data-src="' + escapeHtml(url) + '" alt="' + escapeHtml(m.name) + '" ' +
        'loading="lazy" decoding="async" referrerpolicy="no-referrer">' + inner;
    }
    return '<span class="avatar' + (url ? ' has-photo' : '') + '" style="' + spanStyle + '">' + inner + '</span>';
  }


  /* ---------- 사진 지연 로딩 (동시 4장, 실패 시 SVG 아바타 유지) ---------- */
  var _imgQueue = [], _imgTimer = null, _inFlight = 0, _MAX = 6;
  function enqueueImage(img) { _imgQueue.push(img); pumpImages(); }
  function pumpImages() {
    if (_imgTimer) return;
    _imgTimer = setInterval(function () {
      if (!_imgQueue.length && _inFlight === 0) { clearInterval(_imgTimer); _imgTimer = null; return; }
      if (_inFlight >= _MAX || !_imgQueue.length) return;
      startImage(_imgQueue.shift());
    }, 120);
  }
  function startImage(img) {
    var url = img.getAttribute('data-src');
    if (!url) return;
    _inFlight += 1;
    var done = false;
    function finish() { if (!done) { done = true; _inFlight -= 1; } }
    var timer = setTimeout(function () {
      if (!img.complete || !img.naturalWidth) {
        img.style.display = 'none';
        img.classList.add('failed');
      }
      finish();
    }, 8000);
    img.onload = function () { clearTimeout(timer); img.classList.add('loaded'); finish(); };
    img.onerror = function () {
      clearTimeout(timer);
      if (!img.getAttribute('data-retried')) {
        img.setAttribute('data-retried', '1');
        setTimeout(function () { img.src = url; }, 1200);
        finish();
        return;
      }
      img.style.display = 'none';
      img.classList.add('failed');
      finish();
    };
    img.src = url;
  }
  function lazyImages() {
    var io = null;
    function scan() {
      var imgs = document.querySelectorAll('img[data-src]:not([data-queued])');
      Array.prototype.forEach.call(imgs, function (img) {
        img.setAttribute('data-queued', '1');
        if (io) io.observe(img); else enqueueImage(img);
      });
    }
    if ('IntersectionObserver' in global) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { io.unobserve(en.target); enqueueImage(en.target); }
        });
      }, { rootMargin: '400px' });
    }
    scan();
    if ('MutationObserver' in global) {
      new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- 토스트 ---------- */
  function toast(msg, ms) {
    var tEl = document.getElementById('kpf-toast');
    if (!tEl) {
      tEl = el('div', 'toast'); tEl.id = 'kpf-toast';
      document.body.appendChild(tEl);
    }
    tEl.textContent = msg;
    tEl.classList.add('show');
    clearTimeout(tEl._timer);
    tEl._timer = setTimeout(function () { tEl.classList.remove('show'); }, ms || 2400);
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
  function lockBox(title, desc, planId, cta, extraQuery) {
    return '<div class="lockbox">' +
      '<div class="lock-ico">🔒</div>' +
      '<h4>' + escapeHtml(title) + '</h4>' +
      '<p class="muted small">' + escapeHtml(desc) + '</p>' +
      '<a class="btn primary" href="premium.html?plan=' + encodeURIComponent(planId || 'detail') + (extraQuery || '') + '">' + escapeHtml(cta || '잠금 해제') + '</a>' +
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

  /* ---------- 측정(track) — 분석 주소는 data/config.json ---------- */
  function track(name, props) {
    try {
      var ev = { name: name, props: props || {}, at: new Date().toISOString(), path: (global.location && global.location.pathname) || '' };
      global.__kpfEvents = global.__kpfEvents || [];
      global.__kpfEvents.push(ev);
      if (global.__kpfEvents.length > 200) global.__kpfEvents.shift();
      var url = (global.KPF.config && global.KPF.config.val('analyticsUrl', '')) || '';
      if (!url) return; /* 미설정이면 noop */
      var qs = 'event=' + encodeURIComponent(name);
      Object.keys(ev.props).forEach(function (k) {
        qs += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(ev.props[k]);
      });
      if (global.navigator && navigator.sendBeacon) {
        var payload = new Blob([JSON.stringify(ev)], { type: 'application/json' });
        if (navigator.sendBeacon(url + (url.indexOf('?') < 0 ? '?' : '&') + qs, payload)) return;
      }
      var img = new Image();
      img.src = url + (url.indexOf('?') < 0 ? '?' : '&') + qs;
    } catch (e) { /* 측정 실패는 화면에 영향 없음 */ }
  }

  /* ---------- 쉬운 말 용어 툴팁 (data/glossary.json) ---------- */
  var _glossary = null, _glossaryP = null;
  function glossary() {
    if (_glossaryP) return _glossaryP;
    _glossaryP = fetch('data/glossary.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) { _glossary = d; return d; }).catch(function () { _glossary = { terms: [] }; return _glossary; });
    return _glossaryP;
  }
  /* 용어를 '쉬운 표기 + 툴팁'으로 감싼 HTML */
  function term(termName, display) {
    var easy = display || termName;
    if (_glossary && (_glossary.terms || []).some(function (x) { return x.term === termName; })) {
      var hit = _glossary.terms.filter(function (x) { return x.term === termName; })[0];
      easy = display || hit.easy;
    }
    return '<span class="term" role="button" tabindex="0" data-term="' + escapeHtml(termName) + '">' + escapeHtml(easy) + '</span>';
  }
  function bindTerms(root) {
    var host = root || document;
    if (host.__kpfTermBound) return;
    host.__kpfTermBound = true;
    function open(e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-term]') : null;
      if (!el) return;
      e.preventDefault();
      var key = el.getAttribute('data-term');
      glossary().then(function (g) {
        var hit = (g.terms || []).filter(function (x) { return x.term === key || x.easy === key; })[0];
        modal({
          title: hit ? hit.easy : key,
          body: '<p class="small" style="margin:0 0 6px;line-height:1.7">' + escapeHtml(hit ? hit.desc : '') + '</p>' +
            (hit ? '<p class="tiny muted" style="margin:0">원래 말: ' + escapeHtml(hit.term) + '</p>' : '')
        });
      });
    }
    host.addEventListener('click', open);
    host.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') open(e); });
  }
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

  var FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';

  /**
   * 결과 카드. opts.format: 'square'(1080×1350) | 'story'(1080×1920, 인스타 스토리 규격)
   */
  function drawShareCard(data) {
    var story = data.format === 'story';
    var W = 1080, H = story ? 1920 : 1350;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#140B26');
    bg.addColorStop(0.55, '#0B0816');
    bg.addColorStop(1, '#240D2B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < 190; i++) {
      ctx.globalAlpha = Math.random() * 0.5 + 0.15;
      ctx.fillStyle = '#fff';
      var r = Math.random() * 1.6 + 0.4;
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    var cy = story ? 640 : 470;
    var aura = ctx.createRadialGradient(W / 2, cy, 60, W / 2, cy, 560);
    aura.addColorStop(0, 'rgba(124,58,237,0.55)');
    aura.addColorStop(0.55, 'rgba(236,72,153,0.16)');
    aura.addColorStop(1, 'rgba(11,8,22,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 30px ' + FONT;
    ctx.fillText('K-STAR 사주 · 오늘의 궁합', W / 2, story ? 150 : 120);

    ctx.fillStyle = '#fff';
    ctx.font = '700 46px ' + FONT;
    ctx.fillText(data.date + ' 기준', W / 2, story ? 214 : 180);

    if (data.badge) {
      ctx.fillStyle = 'rgba(236,72,153,0.9)';
      ctx.font = '800 34px ' + FONT;
      ctx.fillText(data.badge, W / 2, story ? 274 : 236);
    }

    var cx = W / 2, R = story ? 240 : 210;
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    var grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, '#7C3AED');
    grad.addColorStop(1, '#EC4899');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (Math.min(100, data.score) / 100));
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '800 142px ' + FONT;
    ctx.fillText(String(data.score), cx, cy + 34);
    ctx.font = '600 34px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('점', cx, cy + 92);

    var ny = story ? 1010 : 790;
    ctx.fillStyle = '#fff';
    ctx.font = '700 46px ' + FONT;
    ctx.fillText(data.userName + '  ♥  ' + data.idolName, W / 2, ny);
    ctx.font = '500 30px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(data.groupName || '', W / 2, ny + 50);

    var subs = data.subs || [];
    var bw = 240, gap = 40, sx = (W - (bw * Math.max(1, subs.length) + gap * (subs.length - 1))) / 2;
    var sy = story ? 1170 : 900;
    subs.forEach(function (s, idx) {
      var x = sx + idx * (bw + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, x, sy, bw, 150, 24); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '600 26px ' + FONT;
      ctx.fillText(s.label, x + bw / 2, sy + 46);
      ctx.fillStyle = '#F9A8D4';
      ctx.font = '800 52px ' + FONT;
      ctx.fillText(String(s.value), x + bw / 2, sy + 112);
    });

    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = '500 32px ' + FONT;
    wrapText(ctx, data.line || '', W / 2, story ? 1420 : 1140, W - 180, 48, 3);

    if (story) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '600 28px ' + FONT;
      ctx.fillText('kpop-fortune · 오늘의 궁합 확인하기', W / 2, 1700);
      ctx.font = '500 24px ' + FONT;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      wrapText(ctx, '재미로 보는 가상 궁합 · 실제 인물·소속사와 무관', W / 2, 1750, W - 160, 34, 2);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.font = '500 24px ' + FONT;
      ctx.fillText('재미로 보는 가상 궁합 · kpop-fortune', W / 2, H - 70);
    }
    return c;
  }


  /* 결과 카드 미리보기 + 저장 (모바일 공유 시트 지원) */
  function cardModal(canvas, filename, title) {
    var url = canvas.toDataURL('image/png');
    modal({
      title: title || '결과 카드',
      body: '<div class="card-preview"><img src="' + url + '" alt="결과 카드"></div>' +
        '<div class="row mt12" style="gap:8px">' +
        '<button class="btn grow primary" id="card-save">이미지 저장</button>' +
        '<button class="btn grow ghost" id="card-share">공유하기</button></div>' +
        '<p class="tiny muted" style="margin:10px 0 0">' + (canvas.width + '×' + canvas.height) + ' PNG · 인스타그램 스토리 규격</p>',
      onMount: function (w) {
        w.querySelector('#card-save').addEventListener('click', function () {
          canvas.toBlob(function (blob) {
            if (blob) { download(blob, filename); toast('이미지를 저장했어요'); }
          }, 'image/png');
        });
        w.querySelector('#card-share').addEventListener('click', function () {
          shareImage(canvas, filename).then(function () { toast('공유했어요'); });
        });
      }
    });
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

  /* 공유 문구 (인스타 스토리·카톡 공유용 텍스트) */
  function shareText(data) {
    var lines = [
      'K-STAR 사주 · ' + data.date,
      data.userName + ' ♥ ' + data.idolName + (data.groupName ? ' (' + data.groupName + ')' : '') + ' — 오늘의 궁합 ' + data.score + '점',
      data.badge ? '🔥 ' + data.badge : '',
      data.line || '',
      (data.subs || []).map(function (s) { return s.label + ' ' + s.value; }).join(' · '),
      siteBase(),
      '재미로 보는 가상 궁합 · 실제 인물·소속사와 무관'
    ].filter(Boolean);
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function fmtWon(n) { return Number(n).toLocaleString('ko-KR') + '원'; }

  /* 공유 링크·문구에 쓰는 사이트 주소 — config.json 의 siteUrl 을 우선합니다(커스텀 도메인 대비). */
  function siteBase() {
    try {
      var u = (global.KPF.config && global.KPF.config.val('siteUrl', '')) || '';
      if (u) return u.charAt(u.length - 1) === '/' ? u : u + '/';
    } catch (e) { }
    return (global.location && location.origin ? location.origin : '') + '/';
  }

  /* 날짜 표기: 12.08 (화) */
  function fmtDate(p) {
    var dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
    var mmdd = String(p.m).padStart(2, '0') + '.' + String(p.d).padStart(2, '0');
    if (!I || I.current() === 'ko') {
      var w = ['일', '월', '화', '수', '목', '금', '토'];
      return mmdd + ' (' + w[dt.getUTCDay()] + ')';
    }
    try {
      var wd = new Intl.DateTimeFormat(I.locale(), { weekday: 'short', timeZone: 'UTC' }).format(dt);
      return mmdd + ' (' + wd + ')';
    } catch (e) { return mmdd; }
  }

  var _page = 'home';
  function refreshHeader(page) { header(page || _page); }

  /* 다국어 안내 배너 — 사전이 준비된 뒤 번역된 문장으로 다시 그립니다. */
  function langNote() {
    var app = document.querySelector('.app');
    var existing = document.getElementById('kpf-en-note');
    if (existing) existing.remove();
    return;
    /* 번역 완료 — 'AI 초안' 배너는 표시하지 않습니다. */
  }
  function langNoteLegacy() {
    var app = document.querySelector('.app');
    if (!app || !I) return;
    var existing = document.getElementById('kpf-en-note');
    if (I.is('ko')) { if (existing) existing.remove(); return; }
    var entry = I.entry ? I.entry(I.current()) : null;
    var feedback = (global.KPF.config && global.KPF.config.val('feedbackUrl', '')) || '';
    var html = '<span>🌐</span><div>' + escapeHtml(t('lang.aiDraft')) + ' · ' + escapeHtml(t('beta.feedbackHint')) +
      (feedback ? ' <a href="' + escapeHtml(feedback) + '" target="_blank" rel="noopener" style="text-decoration:underline">' + escapeHtml(t('lang.feedback')) + '</a>' : '') +
      (entry && (entry.beta || entry.tier === 2) ? ' <span class="lang-beta">' + escapeHtml(t('lang.beta')) + '</span>' : '') +
      '</div>';
    if (existing) { existing.innerHTML = html; return; }
    var nb = document.createElement('div');
    nb.id = 'kpf-en-note';
    nb.className = 'notice';
    nb.style.margin = '8px 0 0';
    nb.innerHTML = html;
    var hd = document.getElementById('kpf-header');
    if (hd && hd.parentNode === app) app.insertBefore(nb, hd.nextSibling);
    else app.insertBefore(nb, app.firstChild);
  }

  /* 제목·버튼에 남은 이모지 제거 — 라인 아이콘 세트와 섞이지 않게 */
  var EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu;
  var EMOJI_TEST = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  function sweepEmoji() {
    var targets = document.querySelectorAll('h1, h2, h3, .btn, .section-head, .tab, .slot-pos');
    Array.prototype.forEach.call(targets, function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) {
        if (!EMOJI_TEST.test(n.nodeValue)) return;
        var next = n.nodeValue.replace(EMOJI_RE, '').replace(/^\s+|\s+$/g, ' ');
        if (next.trim() === '') { n.nodeValue = ''; } else { n.nodeValue = next; }
      });
    });
  }

  function footerNote() {
    if (!I || !document.querySelector('.app')) return;
    var cur = I.current ? I.current() : 'ko';
    var old = document.getElementById('kpf-kst-foot');
    if (cur === 'ko') { if (old) old.remove(); return; }
    var html = '<span class="foot-time">' + escapeHtml(t('lang.kstNote')) + '</span>';
    if (old) { old.innerHTML = html; return; }
    var p = document.createElement('p');
    p.id = 'kpf-kst-foot';
    p.className = 'footnote kst-foot';
    p.innerHTML = html;
    document.querySelector('.app').appendChild(p);
  }

  function boot(page, opts) {
    opts = opts || {};
    _page = page;
    if (I) I.apply(document);
    try {
      /* 베타 웰컴 별 — 처음 온 사람도 프리미엄을 한 번 열어 볼 수 있게 */
      if (!S.setting('welcomeGranted')) {
        S.setSetting('welcomeGranted', new Date().toISOString());
        var wl = global.KPF.config ? Number(global.KPF.config.val('starRules.welcome', 0)) : 0;
        if (wl > 0) S.addStars(wl, '베타 웰컴');
      }
      if (S.setting('scoreCoef') && global.KPF.saju) global.KPF.saju.setScoreConfig(S.setting('scoreCoef'));
      if (S.load().session === undefined) { /* noop */ }
      if (S.checkIn) {
        var ci = S.checkIn();
        if (ci && ci.isNew) {
          var cfg = global.KPF.config;
          var att = cfg ? Number(cfg.val('starRules.attendance', 1)) : 1;
          if (att > 0) S.addStars(att, '출석');
          if (ci.streak % 7 === 0) {
            var bonus = cfg ? Number(cfg.val('starRules.streak7Bonus', 5)) : 5;
            if (bonus > 0) S.addStars(bonus, ci.streak + '일 연속 출석 보너스');
          }
          track('attendance', { streak: ci.streak });
        }
      }
    } catch (e) { }
    injectSprite();
    header(page);
    bottomNav(page);
    footerNote();
    var SPREAD_ICON = { '🌙': 'i-moon', '💜': 'i-heart', '💫': 'i-spark', '🕯️': 'i-flame', '🕯': 'i-flame', '🌸': 'i-flower', '🪙': 'i-coin', '🎤': 'i-mic', '🔮': 'i-crystal', '🍀': 'i-clover', '📚': 'i-books', '📖': 'i-book', '✦': 'i-spark', '★': 'i-star', '♥': 'i-heart', '☾': 'i-moon' };
    global.KPF.ui.spreadIcon = function (emoji, cls) { return icon(SPREAD_ICON[emoji] || 'i-spark', cls); };
    setTimeout(sweepEmoji, 300);
    document.addEventListener('kpf:lang', function () { setTimeout(sweepEmoji, 200); });
    applyTheme();
    registerSW();
    reveal();
    if (opts.stars !== false) stars('kpf-stars', opts.starCount || 70);
    if (I) {
      I.translateDom(document.body);
      I.watch();
      langNote();
      /* 사전이 늦게 도착해도 헤더·내비·본문이 키 문자열로 남지 않도록 한 번 더 그립니다. */
      if (I.ready) I.ready().then(function () {
        I.apply(document);
        header(page); bottomNav(page); langNote();
        try { document.dispatchEvent(new CustomEvent('kpf:rerender')); } catch (e) { }
      }).catch(function () { });
    }
    lazyImages();
    bindTerms(document);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  }

  /* ---------- PWA ---------- */
  function registerSW() {
    if (!global.navigator || !('serviceWorker' in global.navigator)) return;
    var cfg = global.KPF.config;
    if (cfg && !cfg.val('features.serviceWorker', true)) return;
    try {
      global.navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { });
    } catch (e) { }
  }

  /* ---------- 광고 슬롯 (Phase 6-4) ----------
   * 노출 위치: 결과 화면 하단(result) + 리워드형 추가 뽑기(reward). config.json 으로 켜고 끕니다.
   */
  function adSlot(placement) {
    var cfg = global.KPF.config;
    if (!cfg) return '';
    if (!cfg.val('ads.enabled', false)) return '';
    var key = placement === 'reward' ? 'ads.rewardDraw.enabled' : 'ads.resultSlot.enabled';
    if (!cfg.val(key, true)) return '';
    var slotId = cfg.val('ads.resultSlot.slotId', '') || cfg.val('ads.slotId', '');
    /* 광고 슬롯 ID가 아직 없으면 빈 상자를 만들지 않습니다(애드센스 심사 후 ID 입력 시 자동 표시). */
    if (!slotId) return '';
    var url = cfg.val('ads.scriptUrl', '');
    if (url && !global.__kpfAdLoaded) {
      global.__kpfAdLoaded = 1;
      var sc = document.createElement('script');
      sc.src = url; sc.async = true;
      document.head.appendChild(sc);
    }
    return '<div class="ad-slot" data-ad="' + escapeHtml(placement) + '">' +
      '<div class="ad-tag">' + t('ad.label') + '</div>' +
      '<div id="' + escapeHtml(slotId || ('kpf-ad-' + placement)) + '" style="min-height:44px">·</div></div>';
  }

  global.KPF = global.KPF || {};
  global.KPF.ui = {
    icon: icon, sprite: injectSprite, sweepEmoji: sweepEmoji,
    el: el, escapeHtml: escapeHtml, avatar: avatar, initials: initials,
    toast: toast, modal: modal, closeModal: closeModal, needLogin: needLogin, lockBox: lockBox,
    reveal: reveal, stars: stars, boot: boot, refreshHeader: refreshHeader,
    applyTheme: applyTheme, mix: mix, registerSW: registerSW, adSlot: adSlot,
    drawShareCard: drawShareCard, shareImage: shareImage, cardModal: cardModal, download: download, fmtWon: fmtWon,
    shareText: shareText, copyText: copyText, fmtDate: fmtDate, siteBase: siteBase,
    track: track, glossary: glossary, term: term, bindTerms: bindTerms
  };
})(typeof window !== 'undefined' ? window : globalThis);
