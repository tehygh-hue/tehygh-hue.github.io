/*!
 * KPF User — 생년월일 해석 (회원 또는 게스트)
 * 게스트도 생년월일만 넣으면 무료 결과를 볼 수 있고, 저장·기록은 회원 전용입니다.
 */
(function (global) {
  'use strict';
  var S = global.KPF.store;
  var SJ = global.KPF.saju;
  var GUEST_KEY = 'kpf.guest.birth';

  var _cacheKey = null, _cacheSaju = null;

  function guestBirth() {
    try {
      var raw = global.localStorage.getItem(GUEST_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setGuestBirth(birth) {
    try { global.localStorage.setItem(GUEST_KEY, JSON.stringify(birth)); } catch (e) { }
    _cacheKey = null;
  }

  function current() { return S.currentUser(); }

  function birth() {
    var u = current();
    if (u && u.birth) return u.birth;
    return guestBirth();
  }

  function setBirth(b) {
    var u = current();
    if (u) { S.updateBirth(b); _cacheKey = null; return b; }
    setGuestBirth(b);
    return b;
  }

  function birthKey(b) {
    if (!b) return null;
    return [b.y, b.m, b.d, b.lunar ? 1 : 0, b.leap ? 1 : 0, b.hour === '' || b.hour === undefined || b.hour === null ? 'x' : b.hour, b.minute || 0].join('|');
  }

  function saju() {
    var b = birth();
    if (!b || !b.y) return null;
    var k = birthKey(b);
    if (k !== _cacheKey) {
      _cacheKey = k;
      try {
        _cacheSaju = SJ.analyze({
          year: +b.y, month: +b.m, day: +b.d,
          lunar: !!b.lunar, leap: !!b.leap,
          hour: (b.hour === '' || b.hour === undefined || b.hour === null) ? null : +b.hour,
          minute: b.minute ? +b.minute : 0
        });
      } catch (e) {
        console.error('사주 계산 실패', e);
        _cacheSaju = null;
      }
    }
    return _cacheSaju;
  }

  function idolSaju(member) {
    if (!member || !member.birth) return null;
    var p = SJ.parseDate(member.birth);
    return SJ.analyze({ year: p.y, month: p.m, day: p.d, hour: null });
  }

  function birthLabel(b) {
    if (!b) return '';
    var base = b.y + '년 ' + b.m + '월 ' + b.d + '일';
    if (b.lunar) base = '음력 ' + base + (b.leap ? ' (윤달)' : '');
    if (b.hour !== '' && b.hour !== undefined && b.hour !== null) {
      base += ' ' + String(b.hour).padStart(2, '0') + ':' + String(b.minute || 0).padStart(2, '0');
    } else base += ' (시간 모름)';
    return base;
  }

  /* 생년월일 입력 폼 (간단형). onDone(birth) */
  function birthForm(host, opts) {
    opts = opts || {};
    var b = birth() || {};
    var html =
      '<div class="field">' +
      '<label>생년월일</label>' +
      '<div class="seg" data-seg="cal" style="margin-bottom:8px">' +
      '<button type="button" data-cal="solar" class="' + (b.lunar ? '' : 'on') + '">양력</button>' +
      '<button type="button" data-cal="lunar" class="' + (b.lunar ? 'on' : '') + '">음력</button>' +
      '</div>' +
      '<div class="field-row">' +
      '<input type="date" name="bd" value="' + (b.y ? (b.y + '-' + String(b.m).padStart(2, '0') + '-' + String(b.d).padStart(2, '0')) : '') + '" max="2026-12-31" min="1900-01-01">' +
      '<input type="time" name="bt" value="' + (b.hour !== undefined && b.hour !== null && b.hour !== '' ? (String(b.hour).padStart(2, '0') + ':' + String(b.minute || 0).padStart(2, '0')) : '') + '">' +
      '</div>' +
      '<div class="hint">태어난 시간을 모르면 비워두세요 (시주 제외하고 계산합니다).</div>' +
      '</div>' +
      '<div class="field" style="margin-bottom:6px"><label>성별 (선택)</label>' +
      '<div class="seg" data-seg="gender">' +
      '<button type="button" data-g="F" class="' + (b.gender === 'F' ? 'on' : '') + '">여성</button>' +
      '<button type="button" data-g="M" class="' + (b.gender === 'M' ? 'on' : '') + '">남성</button>' +
      '<button type="button" data-g="" class="' + (!b.gender ? 'on' : '') + '">선택 안 함</button>' +
      '</div></div>' +
      (opts.button === false ? '' : '<button class="btn primary block" data-save>' + (opts.cta || '이 생년월일로 보기') + '</button>') +
      (opts.note ? '<p class="tiny muted" style="margin:10px 0 0">' + opts.note + '</p>' : '');

    host.innerHTML = html;
    var cal = b.lunar ? 'lunar' : 'solar';
    var gender = b.gender || '';

    host.querySelectorAll('[data-cal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        cal = btn.getAttribute('data-cal');
        host.querySelectorAll('[data-cal]').forEach(function (x) { x.classList.toggle('on', x === btn); });
      });
    });
    host.querySelectorAll('[data-g]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        gender = btn.getAttribute('data-g');
        host.querySelectorAll('[data-g]').forEach(function (x) { x.classList.toggle('on', x === btn); });
      });
    });
    var saveBtn = host.querySelector('[data-save]');
    if (saveBtn) saveBtn.addEventListener('click', submit);
    function submit() {
      var bd = host.querySelector('[name=bd]').value;
      var bt = host.querySelector('[name=bt]').value;
      if (!bd) { global.KPF.ui.toast('생년월일을 입력해 주세요'); return; }
      var p = bd.split('-');
      var birth = {
        y: +p[0], m: +p[1], d: +p[2],
        lunar: cal === 'lunar', leap: false,
        hour: bt ? +bt.split(':')[0] : '',
        minute: bt ? +bt.split(':')[1] : 0,
        gender: gender
      };
      /* 음력 변환 검증 */
      if (birth.lunar) {
        var conv = global.KPF.astro.lunarToSolar(birth.y, birth.m, birth.d, false);
        if (!conv) { global.KPF.ui.toast('음력 날짜를 확인해 주세요 (1900~2100 지원)'); return; }
        birth.leap = false;
      }
      setBirth(birth);
      if (opts.onDone) opts.onDone(birth);
    }
    return { submit: submit };
  }

  global.KPF = global.KPF || {};
  global.KPF.user = {
    current: current, birth: birth, setBirth: setBirth, saju: saju, idolSaju: idolSaju,
    birthLabel: birthLabel, birthForm: birthForm, guestBirth: guestBirth
  };
})(typeof window !== 'undefined' ? window : globalThis);
