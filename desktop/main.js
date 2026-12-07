// KitGully for Windows. Serves the bundled website from kitgully://app/ (works offline) with the same
// security rules as the live site, opens outside links in the normal browser, and saves downloads with a dialog.
const { app, BrowserWindow, protocol, shell, session, desktopCapturer, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const SCHEME = 'kitgully';
const ORIGIN = `${SCHEME}://app`;
const SITE = path.join(__dirname, 'site');

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

// Same policy as _headers on the website.
const MAIN_CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' data: blob:; connect-src 'self' data: blob: https:; worker-src 'self' blob: https://cdn.jsdelivr.net; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
const SANDBOX_CSP = "sandbox allow-scripts allow-modals; default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; worker-src blob:; frame-ancestors 'self'";

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.ttf': 'font/ttf', '.icc': 'application/vnd.iccprofile', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.md': 'text/markdown; charset=utf-8' };

async function serve(req) {
  const url = new URL(req.url);
  let rel = decodeURIComponent(url.pathname);
  let file = path.normalize(path.join(SITE, rel));
  if (file !== SITE && !file.startsWith(SITE + path.sep)) return new Response('Forbidden', { status: 403 });
  try { if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, 'index.html'); }
  catch { return new Response('Not found', { status: 404 }); }
  try {
    const data = await fs.promises.readFile(file);
    const headers = { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'x-content-type-options': 'nosniff' };
    if (/\.html$/i.test(file)) headers['content-security-policy'] = rel.startsWith('/sandbox/') ? SANDBOX_CSP : MAIN_CSP;
    return new Response(data, { headers });
  } catch { return new Response('Not found', { status: 404 }); }
}

const isInternal = u => u.startsWith(ORIGIN + '/') || u === ORIGIN;
const openOutside = u => { if (/^(https?:|mailto:)/i.test(u)) shell.openExternal(u); };

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 860, minWidth: 380, minHeight: 500,
    title: 'KitGully', backgroundColor: '#05060f', show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true, backgroundThrottling: false }
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (!isInternal(url) && !url.startsWith('blob:')) openOutside(url); return { action: isInternal(url) || url.startsWith('blob:') ? 'allow' : 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!isInternal(url)) { e.preventDefault(); openOutside(url); } });
  win.loadURL(ORIGIN + '/');
  return win;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle(SCHEME, serve);
    const ses = session.defaultSession;
    // Camera, microphone, clipboard and fullscreen for tools like Webcam, Voice Recorder and Copy buttons.
    const ALLOWED = new Set(['media', 'clipboard-sanitized-write', 'clipboard-read', 'fullscreen', 'notifications', 'display-capture']);
    ses.setPermissionRequestHandler((wc, perm, cb, details) => cb(ALLOWED.has(perm) && isInternal(details.requestingUrl || wc.getURL())));
    ses.setPermissionCheckHandler((wc, perm, origin) => ALLOWED.has(perm) && (origin || '').startsWith(ORIGIN));
    // Screen recorder tools: share the whole screen (Windows shows its own picker where available).
    ses.setDisplayMediaRequestHandler((req, cb) => { desktopCapturer.getSources({ types: ['screen'] }).then(s => cb(s[0] ? { video: s[0] } : {})).catch(() => cb({})); }, { useSystemPicker: true });
    createWindow();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
}
