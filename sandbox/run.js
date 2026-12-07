/* KitGully code sandbox. Loaded only inside a sandboxed iframe (no access to the main site, no network).
   The playground sends the page to run; this writes it into the frame. Separate from the main site so the
   main site's security policy can block inline scripts and eval. */
(function () {
  if (window.parent === window) { document.body.textContent = 'This page only runs inside the KitGully code playgrounds.'; return; }
  addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || !e.data.__kgRun) return;
    document.open(); document.write(String(e.data.html)); document.close();
  });
  window.parent.postMessage({ __kgReady: 1 }, '*');
})();
