/*!
 * KPF User — 생년월일 해석 (회원 또는 게스트)
 * v2 (보고서 4장·5장 반영)
 *  - 음력 전용 선택 상자(1~30일) + 윤달 체크박스
 *  - 진태양시(-30분) 보정 옵션, 야자시/조자시 선택
 *  - 생년월일 입력 시 개인정보 수집·이용 동의(필수) 및 약관 안내
 */
(function (global) {
  'use strict';
  var GUEST_KEY = 'kpf.guest.birth';
  var _cacheKey = null, _cacheSaju = null;

  function S() { return global.KPF.store; }
  function SJ() { return global.KPF.saju; }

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

  function current() { return S().currentUser(); }

  function birth() {
    var u = current();
    if (u && u.birth) return u.birth;
    return guestBirth();
  }

  function setBirth(b) {
    var u = current();
    if (u) { S().updateBirth(b); _cacheKey = null; return b; }
    setGuestBirth(b);
    return b;
  }

  function birthKey(b) {
    if (!b) return null;
    return [b.y, b.m, b.d, b.lunar ? 1 : 0, b.leap ? 1 : 0,
      b.hour === '' || b.hour === undefined || b.hour === null ? 'x' : b.hour,
      b.minute || 0, b.trueSolar ? 1 : 0, b.jasi || 'ya', b.gender || ''].join('|');
  }

  function saju() {
    var b = birth();
    if (!b || !b.y) return null;
    var k = birthKey(b);
    if (k !== _cacheKey) {
      _cacheKey = k;
      try {
        _cacheSaju = SJ().analyze({
          year: +b.y, month: +b.m, day: +b.d,
          lunar: !!b.lunar, leap: !!b.leap,
          hour: (b.hour === '' || b.hour === undefined || b.hour === null) ? null : +b.hour,
          minute: b.minute ? +b.minute : 0,
          trueSolar: !!b.trueSolar,
          jasi: b.jasi || 'ya',
          gender: b.gender || ''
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
    var p = SJ().parseDate(member.birth);
    return SJ().analyze({ year: p.y, month: p.m, day: p.d, hour: null });
  }

  function birthLabel(b) {
    if (!b) return '';
    var L = function (k, vars, ko) { return Tr('dyn.birthLabel.' + k, vars, ko); };
    var base = L('date', { y: b.y, m: b.m, d: b.d }, b.y + '년 ' + b.m + '월 ' + b.d + '일');
    if (b.lunar) base = L('lunar', { date: base, leap: b.leap ? L('leap', null, ' (윤달)') : '' }, '음력 ' + base + (b.leap ? ' (윤달)' : ''));
    if (b.hour !== '' && b.hour !== undefined && b.hour !== null) {
      base += ' ' + String(b.hour).padStart(2, '0') + ':' + String(b.minute || 0).padStart(2, '0');
      if (b.trueSolar) base += L('trueSolar', null, ' (진태양시 보정)');
    } else base += L('noTime', null, ' (시간 모름)');
    return base;
  }

  /* ---------- 음력 달력 유틸 ---------- */
  function lunarMonthLen(y, m, leap) {
    var A = global.KPF.astro;
    var first = A.lunarToSolar(y, m, 1, leap);
    if (!first) return 0;
    var next = A.lunarToSolar(y, m, 30, leap);
    if (next) return 30;
    var d29 = A.lunarToSolar(y, m, 29, leap);
    return d29 ? 29 : 0;
  }
  function hasLeapMonth(y, m) {
    var A = global.KPF.astro;
    return !!A.lunarToSolar(y, m, 1, true);
  }

  /* ---------- 생년월일 입력 폼 ---------- */
  /* i18n 사전이 있으면 그 언어 문장, 없으면 코드의 한국어 원문 */
  function Tr(key, vars, ko) {
    var I = global.KPF && global.KPF.i18n;
    if (!I || !I.tr) return ko;
    try { return I.tr(key, vars, ko); } catch (e) { return ko; }
  }
  function escT(x) {
    return String(x === undefined || x === null ? '' : x)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function birthForm(host, opts) {
    opts = opts || {};
    var blank = !!opts.blank;
    var b = blank ? {} : (birth() || {});
    var st = {
      cal: b.lunar ? 'lunar' : 'solar',
      y: b.y || (blank ? '' : 1995), m: b.m || (blank ? '' : 1), d: b.d || (blank ? '' : 1), leap: !!b.leap,
      hour: (b.hour === '' || b.hour === undefined || b.hour === null) ? '' : String(b.hour),
      minute: b.minute || 0,
      gender: b.gender || '',
      trueSolar: !!b.trueSolar,
      jasi: b.jasi || 'ya'
    };

    var thisYear = SJ().todayParts().y;

    function paint() {
      var consent = S().hasConsent('birth') || S().hasConsent('terms');
      var solarVal = st.y ? (st.y + '-' + String(st.m).padStart(2, '0') + '-' + String(st.d).padStart(2, '0')) : '';
      var timeVal = st.hour === '' ? '' : (String(st.hour).padStart(2, '0') + ':' + String(st.minute || 0).padStart(2, '0'));
      var maxDay = st.cal === 'lunar' ? (st.y && st.m ? (lunarMonthLen(st.y, st.m, st.leap) || 30) : 30) : 31;
      if (st.d > maxDay) st.d = maxDay;

      var html =
        '<div class="field">' +
        '<label>' + escT(Tr('dyn.birth.label', null, '생년월일')) + '</label>' +
        '<div class="seg" data-seg="cal" style="margin-bottom:8px">' +
        '<button type="button" data-cal="solar" class="' + (st.cal === 'solar' ? 'on' : '') + '">' + escT(Tr('dyn.birth.solar', null, '양력')) + '</button>' +
        '<button type="button" data-cal="lunar" class="' + (st.cal === 'lunar' ? 'on' : '') + '">' + escT(Tr('dyn.birth.lunar', null, '음력')) + '</button>' +
        '</div>' +
        (st.cal === 'solar'
          ? '<input type="date" name="bd" value="' + solarVal + '" max="' + thisYear + '-12-31" min="1900-01-01">'
          : '<div class="birth-selects">' +
          '<select name="ly" class="input">' + yearOptions(st.y) + '</select>' +
          '<select name="lm" class="input">' + monthOptions(st.m) + '</select>' +
          '<select name="ld" class="input">' + dayOptions(st.d, maxDay) + '</select>' +
          '</div>' +
          '<label class="checkline" style="margin-top:8px">' +
          '<input type="checkbox" name="leap"' + (st.leap ? ' checked' : '') + (hasLeapMonth(st.y, st.m) ? '' : ' disabled') + '> ' +
          '<span>' + escT(Tr('dyn.birth.leapCheck', { m: st.m }, '윤' + st.m + '월 (이 해에 윤달이 있는 경우만 선택)')) + (hasLeapMonth(st.y, st.m) ? '' : escT(Tr('dyn.birth.leapNa', null, ' — 선택 불가'))) + '</span></label>') +
        '<div class="field-row" style="margin-top:8px">' +
        '<input type="time" name="bt" value="' + timeVal + '">' +
        '</div>' +
        '<div class="hint">' + escT(Tr('dyn.birth.timeHint', null, '태어난 시간을 모르면 비워두세요 (시주 제외 + 절입일 경고 표시).')) + '</div>' +
        '</div>' +

        '<details class="adv">' +
        '<summary>' + escT(Tr('dyn.birth.advTitle', null, '고급 설정 · 시간 보정')) + '</summary>' +
        '<label class="checkline"><input type="checkbox" name="ts"' + (st.trueSolar ? ' checked' : '') + '> <span>' + escT(Tr('dyn.birth.trueSolar', null, '진태양시 보정 (−30분, 서울 기준)')) + '</span></label>' +
        '<div class="seg" data-seg="jasi" style="margin-top:8px">' +
        '<button type="button" data-jasi="ya" class="' + (st.jasi === 'ya' ? 'on' : '') + '">' + escT(Tr('dyn.birth.jasiYa', null, '야자시 (23시=당일)')) + '</button>' +
        '<button type="button" data-jasi="jo" class="' + (st.jasi === 'jo' ? 'on' : '') + '">' + escT(Tr('dyn.birth.jasiJo', null, '조자시 (23시=다음날)')) + '</button>' +
        '</div>' +
        '<p class="tiny muted" style="margin:8px 0 0">' + escT(Tr('dyn.birth.jasiNote', null, '23:00~23:59 출생자의 일주 처리 방식입니다. 모르면 기본값(야자시)을 쓰세요.')) + '</p>' +
        '</details>' +

        '<div class="field" style="margin-bottom:6px"><label>' + escT(Tr('dyn.birth.gender', null, '성별 (선택)')) + '</label>' +
        '<div class="seg" data-seg="gender">' +
        '<button type="button" data-g="F" class="' + (st.gender === 'F' ? 'on' : '') + '">' + escT(Tr('dyn.birth.female', null, '여성')) + '</button>' +
        '<button type="button" data-g="M" class="' + (st.gender === 'M' ? 'on' : '') + '">' + escT(Tr('dyn.birth.male', null, '남성')) + '</button>' +
        '<button type="button" data-g="" class="' + (!st.gender ? 'on' : '') + '">' + escT(Tr('dyn.birth.none', null, '선택 안 함')) + '</button>' +
        '</div></div>' +

        (consent ? '' :
          '<label class="checkline" style="margin:12px 0"><input type="checkbox" name="cns"> ' +
          '<span>' + Tr('dyn.birth.consentPre', null, '만 14세 이상이며, 생년월일·출생시간의 ') + '<b>' + escT(Tr('dyn.birth.consentBold', null, '사주 계산 이용')) + '</b>' + escT(Tr('dyn.birth.consentPost', null, '에 동의합니다. (필수) ')) +
          '<a href="privacy.html" target="_blank">' + escT(Tr('dyn.birth.privacy', null, '개인정보처리방침')) + '</a> · <a href="terms.html" target="_blank">' + escT(Tr('dyn.birth.terms', null, '이용약관')) + '</a></span></label>') +

        (opts.button === false ? '' : '<button class="btn primary block" data-save>' + escT(opts.cta || Tr('dyn.birth.cta', null, '이 생년월일로 보기')) + '</button>') +
        (opts.note ? '<p class="tiny muted" style="margin:10px 0 0">' + opts.note + '</p>' : '');

      host.innerHTML = html;

      host.querySelectorAll('[data-cal]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          st.cal = btn.getAttribute('data-cal');
          if (st.cal === 'lunar' && !hasLeapMonth(st.y, st.m)) st.leap = false;
          paint();
        });
      });
      host.querySelectorAll('[data-g]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          st.gender = btn.getAttribute('data-g');
          paint();
        });
      });
      host.querySelectorAll('[data-jasi]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          st.jasi = btn.getAttribute('data-jasi');
          paint();
        });
      });

      if (st.cal === 'solar') {
        var bd = host.querySelector('[name=bd]');
        if (bd) bd.addEventListener('change', function () {
          var p = this.value.split('-');
          if (p.length === 3) { st.y = +p[0]; st.m = +p[1]; st.d = +p[2]; }
        });
      } else {
        var ly = host.querySelector('[name=ly]'), lm = host.querySelector('[name=lm]'), ld = host.querySelector('[name=ld]');
        if (ly) ly.addEventListener('change', function () {
          st.y = +this.value;
          if (!st.m) st.m = 1;
          if (!hasLeapMonth(st.y, st.m)) st.leap = false;
          paint();
        });
        if (lm) lm.addEventListener('change', function () {
          st.m = +this.value;
          if (!hasLeapMonth(st.y, st.m)) st.leap = false;
          paint();
        });
        if (ld) ld.addEventListener('change', function () { st.d = +this.value; });
        var lp = host.querySelector('[name=leap]');
        if (lp) lp.addEventListener('change', function () { st.leap = this.checked; paint(); });
      }
      var bt = host.querySelector('[name=bt]');
      if (bt) bt.addEventListener('change', function () {
        if (!this.value) { st.hour = ''; st.minute = 0; }
        else { st.hour = this.value.split(':')[0]; st.minute = +this.value.split(':')[1]; }
      });
      var ts = host.querySelector('[name=ts]');
      if (ts) ts.addEventListener('change', function () { st.trueSolar = this.checked; });

      var saveBtn = host.querySelector('[data-save]');
      if (saveBtn) saveBtn.addEventListener('click', submit);
    }

    paint();

    function submit() {
      var consent = S().hasConsent('birth') || S().hasConsent('terms');
      var cns = host.querySelector('[name=cns]');
      if (!consent && cns && !cns.checked) {
        global.KPF.ui.toast('개인정보 수집·이용 동의에 체크해 주세요');
        return;
      }
      var birth = {
        y: st.y, m: st.m, d: st.d,
        lunar: st.cal === 'lunar', leap: st.cal === 'lunar' ? st.leap : false,
        hour: st.hour === '' ? '' : +st.hour,
        minute: st.hour === '' ? 0 : (+st.minute || 0),
        gender: st.gender, trueSolar: !!st.trueSolar, jasi: st.jasi
      };
      if (!birth.y || !birth.m || !birth.d) { global.KPF.ui.toast('생년월일을 입력해 주세요'); return; }
      if (!birth.lunar && (birth.y < 1900 || birth.y > thisYear)) { global.KPF.ui.toast('연도를 확인해 주세요 (1900~' + thisYear + ')'); return; }
      if (birth.lunar) {
        var conv = global.KPF.astro.lunarToSolar(birth.y, birth.m, birth.d, birth.leap);
        if (!conv) { global.KPF.ui.toast('음력 날짜를 확인해 주세요 (1900~2100 지원)'); return; }
      }
      if (birth.hour !== '' && (birth.hour < 0 || birth.hour > 23)) { global.KPF.ui.toast('태어난 시간을 확인해 주세요'); return; }
      if (!consent) S().recordConsent('birth', { terms: true, privacy: true });
      setBirth(birth);
      if (opts.onDone) opts.onDone(birth);
    }

    return { submit: submit, state: st };
  }

  function yearOptions(sel) {
    var out = '';
    for (var y = 2026; y >= 1900; y--) out += '<option value="' + y + '"' + (y === sel ? ' selected' : '') + '>' + escT(Tr('dyn.unit.year', { n: y }, y + '년')) + '</option>';
    return out;
  }
  function monthOptions(sel) {
    var out = '';
    for (var m = 1; m <= 12; m++) out += '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + escT(Tr('dyn.unit.month', { n: m }, m + '월')) + '</option>';
    return out;
  }
  function dayOptions(sel, max) {
    var out = '';
    for (var d = 1; d <= max; d++) out += '<option value="' + d + '"' + (d === sel ? ' selected' : '') + '>' + escT(Tr('dyn.unit.day', { n: d }, d + '일')) + '</option>';
    return out;
  }

  global.KPF = global.KPF || {};
  global.KPF.user = {
    current: current, birth: birth, setBirth: setBirth, saju: saju, idolSaju: idolSaju,
    birthLabel: birthLabel, birthForm: birthForm, guestBirth: guestBirth,
    lunarMonthLen: lunarMonthLen, hasLeapMonth: hasLeapMonth
  };
})(typeof window !== 'undefined' ? window : globalThis);
