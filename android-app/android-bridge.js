/* KitGully Android app only (added to the app's copy of the site by copy-site.js).
   Android's WebView can't save blob: downloads, so files the tools create are saved to Documents/KitGully instead. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || !C.Plugins || !C.Plugins.Filesystem) return;
  var FS = C.Plugins.Filesystem, DIR = 'DOCUMENTS';
  var say = function (m) { try { (window.toast || alert)(m); } catch (e) { alert(m); } };

  // Some tools free the file's memory right after starting the download; wait a minute so it can still be read.
  var revoke = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = function (u) { setTimeout(function () { revoke(u); }, 60000); };

  function toBase64(blob) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = rej; r.readAsDataURL(blob); });
  }
  async function exists(path) { try { await FS.stat({ path: path, directory: DIR }); return true; } catch (e) { return false; } }
  async function save(href, name) {
    try {
      var blob = await (await fetch(href)).blob();
      name = String(name || 'download').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 120) || 'download';
      var m = name.match(/^(.*?)(\.[^.]*)?$/), path = 'KitGully/' + name, n = 1;
      while (await exists(path)) path = 'KitGully/' + m[1] + ' (' + (n++) + ')' + (m[2] || '');
      await FS.writeFile({ path: path, data: await toBase64(blob), directory: DIR, recursive: true });
      say('Saved to Documents/' + path);
    } catch (e) { say('Could not save the file: ' + (e && e.message || e)); }
  }
  function handle(a) {
    if (!a || !a.hasAttribute('download') || !/^(blob:|data:)/.test(a.href)) return false;
    save(a.href, a.getAttribute('download')); return true;
  }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[download]'); if (handle(a)) e.preventDefault(); }, true);
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (handle(this)) return; return click.call(this); };
})();
