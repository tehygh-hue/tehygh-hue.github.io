/*!
 * KPF Ads — 애드센스 페이지 광고 자리 연결 (v1)
 * - 모든 페이지에 같은 방식으로 들어갑니다: <div class="ad-zone" id="kpf-ad-zone">…</div>
 * - data/config.json 의 ads.client / ads.slotId 값이 있으면 그 자리에 광고를 요청합니다.
 *   (애드센스 심사가 '준비 중'이어도 스크립트·자리 자체는 항상 들어가 있어야 게재가 바로 시작됩니다.)
 * - 광고 슬롯 ID가 아직 없으면 자리만 두고 요청하지 않습니다(콘솔 오류 없음).
 */
(function (global) {
  'use strict';

  var PUB = 'ca-pub-4142537581424114';
  var CLIENT = 'ca-pub-4142537581424114';

  function cfgVal(key, def) {
    try {
      if (global.KPF && global.KPF.config && global.KPF.config.val) {
        var v = global.KPF.config.val(key, undefined);
        if (v !== undefined && v !== null && v !== '') return v;
      }
    } catch (e) { /* ignore */ }
    return def;
  }

  function mount() {
    var zone = document.getElementById('kpf-ad-zone');
    if (!zone) return;
    var ins = zone.querySelector('ins.adsbygoogle');
    var slot = String(cfgVal('ads.slotId', '') || '').trim();
    var enabled = cfgVal('ads.enabled', true) !== false;
    if (!ins || !enabled || !slot) {
      /* 자리만 유지 — 슬롯 ID가 들어오면 자동으로 켜집니다. */
      zone.setAttribute('data-ad-state', slot ? 'off' : 'waiting');
      return;
    }
    ins.setAttribute('data-ad-client', CLIENT);
    ins.setAttribute('data-ad-slot', slot);
    ins.style.display = 'block';
    zone.setAttribute('data-ad-state', 'on');
    try {
      (global.adsbygoogle = global.adsbygoogle || []).push({});
    } catch (e) { /* 광고 차단기 등 — 화면에는 영향 없음 */ }
  }

  function init() {
    mount();
    global.addEventListener('load', mount);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.KPF = global.KPF || {};
  global.KPF.ads = { client: CLIENT, mount: mount, PUB: PUB };
})(typeof window !== 'undefined' ? window : globalThis);
