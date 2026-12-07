// Copies the built website (../toolbin-site, made by `node build.js`) into ./www and adds the Android download helper.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'toolbin-site'), OUT = path.join(__dirname, 'www');
if (!fs.existsSync(path.join(SRC, 'index.html'))) { console.error('Run `node build.js` in the main KitGully folder first.'); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
// Skip downloads/ (the app installers themselves) so the apps don't contain copies of each other.
fs.cpSync(SRC, OUT, { recursive: true, filter: s => !s.startsWith(path.join(SRC, 'downloads')) });
fs.copyFileSync(path.join(__dirname, 'android-bridge.js'), path.join(OUT, 'js', 'android-bridge.js'));
let n = 0;
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (f.name !== 'sandbox') walk(p); }
    else if (f.name === 'index.html') {
      const h = fs.readFileSync(p, 'utf8');
      if (h.includes('js/app.js')) { fs.writeFileSync(p, h.replace('</body>', '<script src="/js/android-bridge.js"></script>\n</body>')); n++; }
    }
  }
})(OUT);
console.log(`Copied site into android-app/www (download helper added to ${n} pages)`);
