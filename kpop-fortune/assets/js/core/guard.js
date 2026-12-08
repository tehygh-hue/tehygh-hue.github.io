/*! 실행 오류 수집기 — 콘솔 에러를 window.__kpfErr 에 남겨 점검에 사용합니다. (사용자 화면에는 영향 없음) */
(function (g) {
  'use strict';
  g.__kpfErr = g.__kpfErr || [];
  g.addEventListener('error', function (e) {
    try { g.__kpfErr.push('error: ' + (e.message || '') + ' @ ' + (e.filename || '').split('/').pop() + ':' + (e.lineno || 0)); } catch (_) { }
  });
  g.addEventListener('unhandledrejection', function (e) {
    try {
      var r = e.reason;
      g.__kpfErr.push('promise: ' + ((r && r.message) || String(r)));
    } catch (_) { }
  });
})(window);
