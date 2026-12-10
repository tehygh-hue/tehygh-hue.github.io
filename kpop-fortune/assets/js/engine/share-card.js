/*!
 * KPF Share Card — 타로/운세/궁합/한마디 공용 포토카드 (9:16 · 1:1)
 *
 *  KPF.shareCard.open(data, {autoShare:true|false})
 *
 * data: {
 *   template: 'tarot'|'fortune'|'match'|'oneline',
 *   title, message, lines[], score, badge, date, site, question, lucky,
 *   cards:[{name,num,en,reversed,position,image}],
 *   userName, idolName, groupName, subs:[{label,value}], filename
 * }
 *
 * - Web Share API(파일) 지원 시 바로 공유, 아니면 이미지 저장 + 텍스트 복사
 * - 외부 이미지가 CORS로 캔버스를 오염시키면 이니셜 아바타로 대체
 */
(function (global) {
  'use strict';

  var W = 1080;
  var FONT = 'system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  var SITE = 'kpop-fortune';

  function ratioSize(ratio) {
    return ratio === 'square' ? { w: 1080, h: 1080 } : { w: 1080, h: 1920 };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrap(ctx, text, x, y, maxWidth, lh, maxLines) {
    var words = String(text || '').split(' ');
    var line = '';
    var lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
        if (maxLines && lines.length >= maxLines) break;
      } else line = test;
    }
    if (line && (!maxLines || lines.length < maxLines)) lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return lines.length;
  }

  function loadImage(url) {
    return new Promise(function (resolve) {
      if (!url) return resolve(null);
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = 2; c.height = 2;
          var x = c.getContext('2d');
          x.drawImage(img, 0, 0, 2, 2);
          resolve(img);
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = url;
    });
  }

  function initialsOf(name) {
    var n = String(name || '★').replace(/\s*\(.*?\)\s*/g, '').trim();
    if (!n) return '★';
    if (/[가-힣]/.test(n)) return n.length > 3 ? n.slice(0, 3) : n;
    return n.slice(0, 2).toUpperCase();
  }

  function bg(ctx, w, h) {
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#140B26');
    g.addColorStop(0.55, '#0B0816');
    g.addColorStop(1, '#240D2B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 170; i++) {
      ctx.globalAlpha = Math.random() * 0.45 + 0.12;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.5 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    var aura = ctx.createRadialGradient(w / 2, h * 0.36, 60, w / 2, h * 0.36, w * 0.85);
    aura.addColorStop(0, 'rgba(124,58,237,0.42)');
    aura.addColorStop(0.6, 'rgba(236,72,153,0.12)');
    aura.addColorStop(1, 'rgba(11,8,22,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
  }

  function header(ctx, d, w, y) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.66)';
    ctx.font = '600 28px ' + FONT;
    ctx.fillText('K-STAR 사주', w / 2, y);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.font = '500 22px ' + FONT;
    if (d.date) ctx.fillText(d.date, w / 2, y + 34);
    if (d.badge) {
      ctx.fillStyle = 'rgba(251,191,36,0.92)';
      ctx.font = '800 26px ' + FONT;
      ctx.fillText(d.badge, w / 2, y + 68);
    }
  }

  function footer(ctx, d, w, h, lucky) {
    ctx.textAlign = 'center';
    ctx.fillStyle = lucky ? 'rgba(251,191,36,0.9)' : 'rgba(255,255,255,0.6)';
    ctx.font = '700 26px ' + FONT;
    ctx.fillText(d.site || SITE, w / 2, h - 96);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.font = '500 20px ' + FONT;
    ctx.fillText('재미로 보는 콘텐츠 · 실제 인물·소속사와 무관', w / 2, h - 58);
  }

  function frame(ctx, w, h, lucky) {
    if (!lucky) return;
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 8;
    roundRect(ctx, 20, 20, w - 40, h - 40, 36);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,120,0.45)';
    ctx.lineWidth = 2;
    roundRect(ctx, 36, 36, w - 72, h - 72, 28);
    ctx.stroke();
  }

  function drawTarot(ctx, d, w, h) {
    var cards = d.cards || [];
    var n = cards.length;
    var cw = n > 2 ? 250 : (n === 2 ? 300 : 400);
    if (n === 1) { cw = Math.min(400, w - 300); }
    var ch = Math.round(cw * 5 / 3);
    var gap = 34;
    var totalW = cw * n + gap * (n - 1);
    var x0 = (w - totalW) / 2;
    var y0 = 320;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '700 42px ' + FONT;
    ctx.fillText(String(d.title || '오늘의 타로'), w / 2, 236);
    if (d.question) {
      ctx.fillStyle = 'rgba(233,227,255,0.7)';
      ctx.font = '500 26px ' + FONT;
      ctx.fillText('Q. ' + String(d.question).slice(0, 34), w / 2, 278);
    }
    /* 워터마크 */
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 220px ' + FONT;
    ctx.fillText('K', w / 2, h - 420);
    ctx.restore();
    cards.forEach(function (c, i) {
      var x = x0 + i * (cw + gap);
      var img = c._img;
      ctx.save();
      roundRect(ctx, x, y0, cw, ch, 22);
      ctx.clip();
      if (img) {
        var s = Math.max(cw / img.width, ch / img.height);
        ctx.drawImage(img, x + (cw - img.width * s) / 2, y0 + (ch - img.height * s) / 2, img.width * s, img.height * s);
      } else {
        var g = ctx.createLinearGradient(x, y0, x + cw, y0 + ch);
        g.addColorStop(0, '#241338');
        g.addColorStop(1, '#3A1240');
        ctx.fillStyle = g;
        ctx.fillRect(x, y0, cw, ch);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.textAlign = 'center';
        ctx.font = '800 54px ' + FONT;
        ctx.fillText(initialsOf(c.name), x + cw / 2, y0 + ch / 2);
        ctx.font = '600 22px ' + FONT;
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillText(String(c.num || ''), x + cw / 2, y0 + ch / 2 + 40);
      }
      if (c.reversed) {
        ctx.fillStyle = 'rgba(11,8,22,0.55)';
        ctx.fillRect(x, y0 + ch - 46, cw, 46);
        ctx.fillStyle = '#FCA5A5';
        ctx.font = '700 20px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('역방향', x + cw / 2, y0 + ch - 15);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y0, cw, ch, 22);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.66)';
      ctx.font = '600 21px ' + FONT;
      ctx.fillText(String(c.position || '').slice(0, 14), x + cw / 2, y0 - 16);
      ctx.fillStyle = '#fff';
      ctx.font = '800 26px ' + FONT;
      ctx.fillText(String(c.name || ''), x + cw / 2, y0 + ch + 34);
    });

    var ty = y0 + ch + (n > 1 ? 74 : 92);
    if (d.question) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(233,227,255,0.86)';
      ctx.font = '600 28px ' + FONT;
      ctx.fillText('Q. ' + String(d.question).slice(0, 30), w / 2, ty - 30);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.textAlign = 'center';
    ctx.font = '500 34px ' + FONT;
    wrap(ctx, d.message || d.title || '', w / 2, ty + 30, w - 170, 50, 5);

    /* 하단 장식: 해시태그 */
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.font = '600 22px ' + FONT;
    ctx.fillText('#KSTAR사주  #무료타로  #오늘의카드', w / 2, h - 260);
  }

  function drawFortune(ctx, d, w, h) {
    var cx = w / 2, cy = 520, R = 170;
    ctx.lineWidth = 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    var grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, '#7C3AED');
    grad.addColorStop(1, '#EC4899');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (Math.min(100, d.score || 0) / 100));
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '800 110px ' + FONT;
    ctx.fillText(String(d.score || ''), cx, cy + 26);
    ctx.font = '600 26px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('오늘의 흐름', cx, cy + 70);

    ctx.fillStyle = '#fff';
    ctx.font = '700 40px ' + FONT;
    wrap(ctx, d.title || '', w / 2, 800, w - 160, 52, 2);

    var y = 930;
    (d.lines || []).slice(0, 3).forEach(function (line, i) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, 90, y - 40, w - 180, 92, 20);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = i === 0 ? '#A7F3D0' : i === 1 ? '#FDE68A' : '#A5B4FC';
      ctx.font = '700 24px ' + FONT;
      ctx.fillText(['좋은 것', '조심할 것', '추천 행동'][i] || '', 120, y - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '500 24px ' + FONT;
      wrap(ctx, line, 120, y + 28, w - 240, 30, 1);
      y += 108;
    });
  }

  function drawMatch(ctx, d, w, h) {
    var cx = w / 2, cy = 560, R = 190;
    ctx.lineWidth = 24;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    var grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, '#A78BFA');
    grad.addColorStop(1, '#EC4899');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (Math.min(100, d.score || 0) / 100));
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '800 120px ' + FONT;
    ctx.fillText(String(d.score || ''), cx, cy + 30);
    ctx.font = '600 26px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.66)';
    ctx.fillText('오늘의 궁합', cx, cy + 76);

    ctx.fillStyle = '#fff';
    ctx.font = '800 44px ' + FONT;
    ctx.fillText((d.userName || '나') + ' ♥ ' + (d.idolName || ''), w / 2, 860);
    ctx.font = '500 28px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(d.groupName || '', w / 2, 906);

    var subs = d.subs || [];
    var bw = 220, gap = 30;
    var total = bw * subs.length + gap * Math.max(0, subs.length - 1);
    var sx = (w - total) / 2;
    subs.slice(0, 3).forEach(function (s, i) {
      var x = sx + i * (bw + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, x, 960, bw, 140, 22); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '600 24px ' + FONT;
      ctx.fillText(s.label, x + bw / 2, 1004);
      ctx.fillStyle = '#F9A8D4';
      ctx.font = '800 46px ' + FONT;
      ctx.fillText(String(s.value), x + bw / 2, 1066);
    });

    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = '500 30px ' + FONT;
    wrap(ctx, d.line || d.message || '', w / 2, 1180, w - 170, 44, 3);
  }

  function drawOneline(ctx, d, w, h) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 30px ' + FONT;
    ctx.fillText(d.title || '오늘의 한마디', w / 2, 620);
    ctx.fillStyle = '#fff';
    ctx.font = '800 64px ' + FONT;
    wrap(ctx, d.message || '', w / 2, 760, w - 180, 82, 4);
  }

  function render(data, ratio) {
    var size = ratioSize(ratio || data.ratio || 'story');
    var w = size.w, h = size.h;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    bg(ctx, w, h);
    header(ctx, data, w, 120);

    var tpl = data.template || 'fortune';
    if (tpl === 'tarot') drawTarot(ctx, data, w, h);
    else if (tpl === 'match') drawMatch(ctx, data, w, h);
    else if (tpl === 'oneline') drawOneline(ctx, data, w, h);
    else drawFortune(ctx, data, w, h);

    frame(ctx, w, h, !!data.lucky);
    footer(ctx, data, w, h, !!data.lucky);
    return canvas;
  }

  function renderAsync(data, ratio) {
    var cards = (data.cards || []).slice();
    return Promise.all(cards.map(function (c) { return loadImage(c.image); })).then(function (imgs) {
      cards.forEach(function (c, i) { c._img = imgs[i]; });
      var d = Object.assign({}, data, { cards: cards });
      return render(d, ratio);
    });
  }

  function T(k) {
    try { return KPF.i18n && KPF.i18n.t ? KPF.i18n.t(k) : k; } catch (e) { return k; }
  }

  function textOf(d) {
    var lines = [];
    if (d.template === 'tarot') {
      lines.push('🔮 ' + (d.title || 'Tarot') + ' · ' + (d.date || ''));
      if (d.question) lines.push('Q. ' + d.question);
      (d.cards || []).forEach(function (c) { lines.push('• ' + (c.position || '') + ': ' + c.name + (c.reversed ? (d.revTag || ' (rev)') : '')); });
      lines.push(d.message || '');
    } else if (d.template === 'match') {
      lines.push('💜 ' + (d.userName || '나') + ' ♥ ' + (d.idolName || '') + ' — ' + (d.score || '') + '점 · ' + (d.date || ''));
      lines.push(d.line || '');
      (d.subs || []).forEach(function (s) { lines.push(s.label + ' ' + s.value); });
    } else if (d.template === 'oneline') {
      lines.push((d.title || '오늘의 한마디') + ': ' + (d.message || ''));
    } else {
      lines.push('☀️ ' + (d.title || '오늘의 운세') + ' · ' + (d.date || '') + (d.score ? ' · ' + d.score + '점' : ''));
      (d.lines || []).forEach(function (l, i) { lines.push(['✔ ', '⚠ ', '👉 '][i] + l); });
    }
    lines.push((global.KPF.ui && global.KPF.ui.siteBase) ? global.KPF.ui.siteBase() : 'https://tehygh-hue.github.io/kpop-fortune/');
    lines.push('#KSTAR사주 #오늘의운세 #최애궁합');
    return lines.filter(Boolean).join('\n');
  }

  function save(canvas, filename) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) return resolve(false);
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = filename || 'kpop-fortune.png';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
        resolve(true);
      }, 'image/png');
    });
  }

  function shareFiles(canvas, filename, text) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) return resolve('failed');
        var file = new File([blob], filename || 'kpop-fortune.png', { type: 'image/png' });
        if (global.navigator && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'K-STAR 사주', text: text })
            .then(function () { resolve('shared'); })
            .catch(function () { save(canvas, filename).then(function () { resolve('saved'); }); });
        } else {
          save(canvas, filename).then(function () { resolve('saved'); });
        }
      }, 'image/png');
    });
  }

  function open(data, opts) {
    opts = opts || {};
    var ui = global.KPF.ui;
    var ratio = opts.ratio || data.ratio || 'story';
    var modal = ui.modal({
      title: data.template === 'tarot' ? '타로 포토카드' : data.template === 'match' ? '궁합 카드' : '운세 카드',
      wide: true,
      body: '<div class="card-preview" id="sc-preview"><p class="small muted center" style="padding:40px 0">카드를 만드는 중…</p></div>' +
        '<div class="seg mt12" id="sc-ratio">' +
        '<button data-r="story" class="' + (ratio === 'story' ? 'on' : '') + '">9:16</button>' +
        '<button data-r="square" class="' + (ratio === 'square' ? 'on' : '') + '">1:1</button>' +
        '</div>' +
        '<div class="row mt12" style="gap:8px">' +
        '<button class="btn grow primary" id="sc-share">공유하기</button>' +
        '<button class="btn grow ghost" id="sc-save">이미지 저장</button>' +
        '</div>' +
        '<button class="btn block ghost mt8" id="sc-copy">결과 텍스트 복사</button>' +
        '<p class="tiny muted" style="margin:10px 0 0">사진 저장이 막히면 이니셜 카드로 대체됩니다.</p>',
      onMount: function (w) {
        var canvas = null;
        var current = ratio;

        function paint() {
          var host = w.querySelector('#sc-preview');
          host.innerHTML = '<p class="small muted center" style="padding:40px 0">카드를 만드는 중…</p>';
          renderAsync(data, current).then(function (c) {
            canvas = c;
            host.innerHTML = '<img src="' + c.toDataURL('image/png') + '" alt="공유 카드" style="max-height:52vh;width:auto;border-radius:14px">';
          });
        }
        paint();

        w.querySelectorAll('#sc-ratio [data-r]').forEach(function (b) {
          b.addEventListener('click', function () {
            current = b.getAttribute('data-r');
            w.querySelectorAll('#sc-ratio [data-r]').forEach(function (x) { x.classList.toggle('on', x === b); });
            paint();
          });
        });
        w.querySelector('#sc-save').addEventListener('click', function () {
          if (!canvas) return;
          save(canvas, data.filename || 'kpop-fortune.png').then(function () { ui.toast(T('common.saveImage')); });
        });
        w.querySelector('#sc-share').addEventListener('click', function () {
          if (!canvas) return;
          shareFiles(canvas, data.filename || 'kpop-fortune.png', textOf(data)).then(function (r) {
            ui.toast(r === 'shared' ? (T('common.share')) : (T('common.saveImage')));
          });
        });
        w.querySelector('#sc-copy').addEventListener('click', function () {
          ui.copyText(textOf(data)).then(function (ok) {
            var no = T('match.copyUnsupported');
            if (no === 'match.copyUnsupported') no = '복사를 지원하지 않는 브라우저입니다';
            ui.toast(ok ? T('common.copy') : no);
          });
        });

        if (opts.autoShare) {
          renderAsync(data, current).then(function (c) {
            canvas = c;
            return shareFiles(c, data.filename || 'kpop-fortune.png', textOf(data));
          });
        }
      }
    });
    return modal;
  }

  global.KPF = global.KPF || {};
  global.KPF.shareCard = { open: open, render: render, renderAsync: renderAsync, textOf: textOf, save: save, shareFiles: shareFiles };
})(typeof window !== 'undefined' ? window : globalThis);
