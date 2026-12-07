// Build the deployable site into ./toolbin-site:
//   node build.js
// Copies the app, then writes one real page per tool (/t/<slug>/) and per category (/c/<id>/)
// with its own <title>, description and canonical URL, plus sitemap.xml and robots.txt,
// so search engines can index every tool (hash URLs like #/t/x are all one page to Google).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = __dirname, OUT = path.join(ROOT, 'toolbin-site');
const SITE = 'https://kitgully.pages.dev';

/* ---------- load the tool registry in a minimal fake browser ---------- */
const stub = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'style' || k === 'dataset' || k === 'classList' ? stub() : stub(), apply: () => stub(), construct: () => stub(), set: () => true });
const fakeDoc = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => stub(), addEventListener() {}, documentElement: stub(), head: stub(), body: stub(), currentScript: { src: SITE + '/js/x.js' } };
const sandbox = { document: fakeDoc, navigator: { userAgent: 'node', clipboard: {} }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, setTimeout, clearTimeout, setInterval, clearInterval, console, URL, TextEncoder, TextDecoder,
  location: { hash: '', href: SITE + '/', origin: SITE, pathname: '/' }, Image: function () { return stub(); }, requestAnimationFrame() {}, performance: { now: () => 0 }, crypto: require('crypto').webcrypto };
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]).filter(s => !/app\.js|coffee\.js/.test(s));
for (const s of scripts) {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, s), 'utf8'), sandbox, { filename: s }); }
  catch (e) { console.warn(`  ! ${s}: ${e.message} (tools registered before the error are kept)`); }
}
const tools = vm.runInContext('typeof TB !== "undefined" ? TB.tools : []', sandbox).filter(t => t.slug && t.name);
const appSrc = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const cats = [...appSrc.matchAll(/\{ id: '([\w-]+)', name: '([^']+)'[^}]*?blurb: '([^']*)'/g)].map(m => ({ id: m[1], name: m[2], blurb: m[3].replace(/\\'/g, "'") }));
if (tools.length < 100) { console.error(`Only ${tools.length} tools loaded; refusing to build.`); process.exit(1); }

/* ---------- copy the app ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of ['index.html', 'favicon.svg', '_headers']) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of ['css', 'js', 'vendor', 'sandbox', 'downloads']) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });

/* ---------- per-page HTML ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function page(urlPath, title, desc) {
  const url = SITE + urlPath;
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`)
    .replace('</head>', `<link rel="canonical" href="${url}">\n</head>`)
    .replace(/(href|src)="(css|js|vendor)\//g, '$1="/$2/')
    .replace(/href="favicon\.svg"/g, 'href="/favicon.svg"');
}
const write = (rel, content) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
const total = tools.length;
for (const t of tools) write(`t/${t.slug}/index.html`, page(`/t/${t.slug}/`, `${t.name} | Free, No Upload | KitGully`, `${t.desc}. Runs 100% in your browser: free, no sign-up, and your files never leave your device.`.replace(/\.\./g, '.')));
for (const c of cats) write(`c/${c.id}/index.html`, page(`/c/${c.id}/`, `${c.name} Tools | Free, No Upload | KitGully`, `${c.name} tools on KitGully: ${c.blurb} Free, no sign-up, runs 100% in your browser.`));
write('index.html', page('/', `KitGully | ${total} Free Online Tools, No Upload`, `${total} free online tools for PDF, images, text, data, developers, students and more. Everything runs in your browser: no sign-up, and your files never leave your device.`));

/* ---------- sitemap + robots ---------- */
const today = new Date().toISOString().slice(0, 10);
const urls = ['/', ...cats.map(c => `/c/${c.id}/`), ...tools.map(t => `/t/${t.slug}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${OUT}: ${tools.length} tool pages, ${cats.length} category pages, sitemap with ${urls.length} URLs.`);
