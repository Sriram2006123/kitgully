/* KitGully HEIC decoder. heic2any needs eval, so it runs here, inside a sandboxed iframe, instead of on the
   main site. The photo is passed in by postMessage and the converted image is passed back; nothing is uploaded. */
(function () {
  if (window.parent === window) { document.body.textContent = 'This page only runs inside the KitGully HEIC converter.'; return; }
  addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== window.parent || !d || !d.__kgHeic) return;
    var reply = function (m) { m.__kgHeicDone = 1; m.id = d.id; window.parent.postMessage(m, '*'); };
    if (!window.heic2any) return reply({ error: 'Could not load HEIC decoder library. Check your internet connection.' });
    window.heic2any({ blob: d.blob, toType: d.toType, quality: d.quality })
      .then(function (r) { reply({ blob: Array.isArray(r) ? r[0] : r }); })
      .catch(function (err) { reply({ error: (err && err.message) || String(err) }); });
  });
  window.parent.postMessage({ __kgReady: 1, heic: !!window.heic2any }, '*');
})();
