/* Adsterra publisher loader (2026-12-29) — per-host ad keys.
 * Usage in <body>: <script src="https://tehygh-hue.dynv6.net/adsterra.js?v=1" data-pos="top"></script>
 *                  <script src="https://tehygh-hue.dynv6.net/adsterra.js?v=1" data-pos="bottom"></script>
 * top:    728x90 on >=768px, else 320x50
 * bottom: Native Banner + 300x250
 * Popunder is not used.
 */
(function () {
  var MAP = {
    "pawcalorie.dynv6.net": {n:"0aa1710647c55ed67c7e3c91b0a0b4eb", b300:"dd78a2ed4866224d4913833fd1e41853", b320:"637a7926825aaf7b9eec00007d031d42", b728:"69fa81e43d0c3bb695617575805d46d1"},
    "tehygh-hue.dynv6.net": {n:"83368be0e2a428a4e1a08d2be98400d6", b300:"07b48feb48c7fe153cca40b5d7536995", b320:"34dc99567a7cd4569b3dde798eec92d1", b728:"50625e63acc44311ca006358a5f08b8d"},
    "us-tax-calc.dynv6.net": {n:"ee86b6c64f756ee9e445ffa1a1013c5c", b300:"b85f38d516f1fdf74401c4f5b3fe69cd", b320:"81e9eadb9deeee266e601209e9912cdc", b728:"6313b088a12d47d20feaa8c5265c746a"},
    "paycheck-lab.dynv6.net": {n:"a3d22553a048fd42ea18dd499884deb3", b300:"694d3322ef3316657464bfd29b3fefde", b320:"3d5018e3b429d937f241cc599527d5d4", b728:"33275906dabfae1cb7593806ddb664bf"},
    "fitmacro-calc.dynv6.net": {n:"d279cb4965c9ba42d7795ce96536ac1a", b300:"12787c885115929dd11965a23bdb80a9", b320:"4fd18941127d349cc4931526c6b799a9", b728:"2be51a58db16effecf4c8f5d6cc8ec46"},
    "tiny-web-tools.dynv6.net": {n:"e39973c71b813de02db0237993d412f2", b300:"564e60e107dd6d18c3eed1119d0ba63d", b320:"ed2080572b8c57e5bcb3725a88adcba9", b728:"4f00b9a2ece16d4a897eda872a8aeb06"},
    "sprout-printables.dynv6.net": {n:"f3b9bdeb5624b3fa076fe001f71853fc", b300:"005910715e7fdebf42775e46ab39fa33", b320:"a8bb226effc02a27a21942485c5fa987", b728:"6021bd32b377e7ba89d1ba5da442760b"},
    "us-policy-ledger.dynv6.net": {n:"676e25d96650c6088c25b737125cc468", b300:"87ebea4bd082d88a8626a30e2ce9031e", b320:"76453e115eb454c660c8427bd05d35d8", b728:"f49523ff8fa719ad1a725912b7a218b7"},
    "kr-fiscal-check.dynv6.net": {n:"98bf8516fc4815ea84e99c3732ce07ea", b300:"a8c3c20994e866526eb63bfd1b99942f", b320:"523a33b795c6e7ac377ef9264e6027eb", b728:"90cac0572a94965f66055d29bef8f3dd"},
    "coreia-achados.dynv6.net": {n:"d65abc2b0d8192c324f3a3d6c73b91ea", b300:"13ea1bda67ba196e360fec9e1ed9fc6d", b320:"2ee1a7b191b940a1644b427c3947c440", b728:"cf5cc51b706e476dbe2747b939a5649b"},
    "smartspark-tools.dynv6.net": {n:"600874b5c5f647308bf9a8b78f122b11", b300:"a92c01001d547c91298af5a787479656", b320:"62609973926856b9a2c237fd57d90ac4", b728:"e335dcb245b79cef8a92ececdbd51daa"},
    "wondersprout-quiz.dynv6.net": {n:"0247e1f887b603a1cb1b004c62cb588a", b300:"7017111b7efa5d00824daf4d80c14f90", b320:"de8d3c4150fc470916917afd4d320d59", b728:"911ea060f8d77a9ede5fe83e9375bf17"},
    "kstar-saju.dynv6.net": {n:"1aace7e4fda113e1f1705e6b7fdc5cf1", b300:"94dbe680a0004065ac1b1bf9a8e1357e", b320:"e4eb23fafccb2af4c3095a1f566a81bf", b728:"ec7648b572a9bc3fed4c8e20c729870c"},
    "tehygh-hue.github.io": {n:"3645713e7a8c805db1c565a04201b0b3", b300:"b99ea0d00a2f3d7c37a12b36ad087f63", b320:"8d25a5aa9f447290480e502977c6b511", b728:"6e104a6684c651e23f10899bab3779cb"}
  };
  var sc = document.currentScript;
  var pos = sc && sc.getAttribute("data-pos");
  var host = (location.hostname || "").toLowerCase().replace(/^www\./, "");
  var c = MAP[host];
  if (!c || !pos) return;

  var W = '<div style="display:flex;justify-content:center;align-items:center;margin:10px auto;max-width:100%;overflow:hidden">';
  function rewrite(html) { document.write(html); }
  function header() { return W; }
  function banner(key, w, h) {
    return W
      + '<scr' + 'ipt>atOptions={"key":"' + key + '","format":"iframe","height":' + h + ',"width":' + w + ',"params":{}};</scr' + 'ipt>'
      + '<scr' + 'ipt data-cfasync="false" src="https://bauval.org/22/' + key + '"></scr' + 'ipt>'
      + '</div>';
  }
  if (pos === "top") {
    var vw = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 1024;
    if (vw >= 768) rewrite(banner(c.b728, 728, 90));
    else rewrite(banner(c.b320, 320, 50));
  } else if (pos === "bottom") {
    rewrite(W
      + '<scr' + 'ipt async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/' + c.n + '"></scr' + 'ipt>'
      + '<div id="container-' + c.n + '"></div>'
      + '</div>');
    rewrite(banner(c.b300, 300, 250));
  }
})();
