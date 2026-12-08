/*!
 * KPF SFX — Web Audio API 합성 효과음 (파일 없이 가볍게)
 *
 *  KPF.sfx.play('shuffle' | 'pick' | 'flip' | 'lucky')
 *  KPF.sfx.setMuted(bool) / KPF.sfx.isMuted()   — 설정은 localStorage(sfxMuted)에 저장
 *  KPF.sfx.vibrate(ms)                          — navigator.vibrate 지원 시 10~20ms
 *
 * 브라우저 정책상 첫 사용자 터치 이후에만 소리가 납니다(unlock).
 */
(function (global) {
  'use strict';

  var ctx = null;
  var muted = null;
  var STORE_KEY = 'sfxMuted';

  function readMuted() {
    if (muted !== null) return muted;
    try { muted = global.localStorage.getItem(STORE_KEY) === '1'; } catch (e) { muted = false; }
    if (!muted && global.KPF && global.KPF.config && global.KPF.config.val('features.sfx', true) === false) muted = true;
    return muted;
  }

  function setMuted(v) {
    muted = !!v;
    try { global.localStorage.setItem(STORE_KEY, muted ? '1' : '0'); } catch (e) { }
    return muted;
  }

  function audio() {
    if (readMuted()) return null;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
    return ctx;
  }

  function tone(freq, dur, type, gain, when, sweepTo) {
    var c = audio();
    if (!c) return;
    var t0 = c.currentTime + (when || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (sweepTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain, filterFreq) {
    var c = audio();
    if (!c) return;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buf;
    var bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = filterFreq || 2400;
    bp.Q.value = 0.9;
    var g = c.createGain();
    g.gain.value = gain || 0.06;
    src.connect(bp); bp.connect(g); g.connect(c.destination);
    src.start();
  }

  var players = {
    /* 카드 섞기: 짧은 노이즈 여러 번 */
    shuffle: function () {
      for (var i = 0; i < 6; i++) noise(0.055, 0.035, 1800 + Math.random() * 1600);
    },
    /* 카드 고르기: 살짝 올라가는 짧은 톤 */
    pick: function () {
      tone(660, 0.1, 'triangle', 0.07, 0, 990);
    },
    /* 뒤집기: 낮은 톤 + 노이즈 */
    flip: function () {
      tone(320, 0.12, 'sine', 0.06, 0, 180);
      noise(0.08, 0.03, 3200);
    },
    /* 럭키 리딩: 반짝이는 화음 */
    lucky: function () {
      [880, 1108, 1320, 1760].forEach(function (f, i) { tone(f, 0.35, 'sine', 0.05, i * 0.07); });
      tone(220, 0.5, 'triangle', 0.03, 0);
    }
  };

  function play(name) {
    try {
      var fn = players[name];
      if (fn) fn();
    } catch (e) { /* 소리 실패는 무시 */ }
  }

  function vibrate(ms) {
    try {
      var n = Math.max(10, Math.min(20, ms || 14));
      if (global.navigator && navigator.vibrate) navigator.vibrate(n);
    } catch (e) { }
  }

  global.KPF = global.KPF || {};
  global.KPF.sfx = { play: play, setMuted: setMuted, isMuted: readMuted, vibrate: vibrate };
})(typeof window !== 'undefined' ? window : globalThis);
