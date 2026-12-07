// Copies the built website (../toolbin-site, made by `node build.js` in the main folder) into ./site for the app.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'toolbin-site'), OUT = path.join(__dirname, 'site');
if (!fs.existsSync(path.join(SRC, 'index.html'))) { console.error('Run `node build.js` in the main KitGully folder first.'); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
// Skip downloads/ (the app installers themselves) so the apps don't contain copies of each other.
fs.cpSync(SRC, OUT, { recursive: true, filter: s => !s.startsWith(path.join(SRC, 'downloads')) });
console.log('Copied site into desktop/site');
