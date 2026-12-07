/* KitGully core: registry, icons and shared helpers. */
'use strict';

const TB = {
  tools: [],
  handoff: null,
  add(t) {
    t.slug = t.slug || TB.slugify(t.name);
    t.tags = t.tags || [];
    t.pop = t.pop ?? 100;
    t.cat = t.cat || 'developer';
    t.kind = t.kind || (t.render ? 'custom' : t.ref ? 'reference' : 'transform');
    t.order = TB.tools.length;
    if (TB.tools.some(x => x.slug === t.slug)) console.warn('Duplicate tool slug', t.slug);
    TB.tools.push(t);
    return t;
  },
  slugify: s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  get: slug => TB.tools.find(t => t.slug === slug),
};

/* ---------- icons ---------- */
const ICONS = {
  grad:'<path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5"/><path d="M22 9v6"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>',
  braces:'<path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1"/>',
  regex:'<path d="M17 3v10M12.7 5.5l8.6 5M12.7 10.5l8.6-5"/><circle cx="6" cy="18" r="2.5"/>',
  diff:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 7v6M9 10h6M9 17h6"/>',
  key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3M18 5l2 2"/>',
  binary:'<path d="M6 4v6M10 4h3v6h-3zM6 14h3v6H6zM14 14v6M5 4h1M13 14h1"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  code:'<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',
  hash:'<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>',
  finger:'<path d="M12 11v4a6 6 0 0 1-1 3M8 21a10 10 0 0 0 2-6v-4a2 2 0 0 1 4 0v1M17 20c.3-1.3.5-2.6.5-4v-5a5.5 5.5 0 0 0-11 0v3M4 16v-5a8 8 0 0 1 14-5.3"/>',
  clock:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/><circle cx="12" cy="15.5" r="3"/>',
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  doc:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  git:'<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7M18 10.5c0 4-6 3-10.5 6"/>',
  palette:'<path d="M19 3l2 2-9.5 9.5-3 1 1-3z"/><path d="M8.5 15.5L4 20"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  network:'<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/>',
  case:'<path d="M3 18l4-12 4 12M4.5 14h5M15 11a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM18 11v7"/>',
  ruler:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  eraser:'<path d="M20 20H8l-5-5 10-10 8 8-6 6M6 12l7 7"/>',
  contrast:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  cube:'<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>',
  text:'<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  pdf:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  grid:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  play:'<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
  file:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3z"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  heart:'<path d="M12 20s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.5-8 11-8 11z"/>',
  arrow:'<path d="M7 17L17 7M8 7h9v9"/>',
  keyboard:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
};
const ico = (n, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ICONS.wrench}</svg>`;

/* ---------- helpers ---------- */
const U = {
  enc: s => new TextEncoder().encode(s),
  dec: b => new TextDecoder().decode(b),
  decStrict: b => new TextDecoder('utf-8', { fatal: true }).decode(b),
  hex: (b, sep = '') => Array.from(b, x => x.toString(16).padStart(2, '0')).join(sep),
  unhex(s) {
    s = s.replace(/0x/gi, '').replace(/[^0-9a-f]/gi, '');
    if (s.length % 2) throw new Error('Odd number of hex digits');
    return Uint8Array.from(s.match(/../g) || [], h => parseInt(h, 16));
  },
  b64(b) { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); },
  unb64(s) {
    s = s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (/[^A-Za-z0-9+/=]/.test(s)) throw new Error('Not valid Base64: contains characters outside A–Z, a–z, 0–9, +, /');
    s = s.replace(/=+$/, ''); while (s.length % 4) s += '=';
    const bin = atob(s); return Uint8Array.from(bin, c => c.charCodeAt(0));
  },
  b64url: b => U.b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  rand: n => crypto.getRandomValues(new Uint8Array(n)),
  randInt(max) {
    if (max <= 1) return 0;
    const a = new Uint32Array(1), lim = Math.floor(0x100000000 / max) * max;
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % max;
  },
  randRange: (min, max) => min + U.randInt(max - min + 1),
  pick: arr => arr[U.randInt(arr.length)],
  words: s => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean),
  cap: w => w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w,
  fmtBytes(n) { if (n < 1024) return n + ' B'; const u = ['KB', 'MB', 'GB']; let i = -1; do { n /= 1024; i++; } while (n >= 1024 && i < 2); return n.toFixed(n < 10 ? 2 : 1) + ' ' + u[i]; },
  lines: s => s.split(/\r?\n/),
  perLine: (s, f) => s.split(/\r?\n/).map(f).join('\n'),
  delay: ms => new Promise(r => setTimeout(r, ms)),

  csvDetect(text) {
    const first = text.split(/\r?\n/)[0] || '';
    const c = { ',': 0, ';': 0, '\t': 0, '|': 0 };
    for (const ch of first) if (ch in c) c[ch]++;
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][1] ? Object.entries(c).sort((a, b) => b[1] - a[1])[0][0] : ',';
  },
  csv(text, d) {
    d = d || U.csvDetect(text);
    const rows = []; let row = [], f = '', q = false, quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
      } else if (c === '"' && f === '') { q = true; quoted = true; }
      else if (c === d) { row.push(f); f = ''; quoted = false; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(f); rows.push(row); row = []; f = ''; quoted = false;
      } else f += c;
    }
    if (f !== '' || row.length || quoted) { row.push(f); rows.push(row); }
    return rows.filter(r => !(r.length === 1 && r[0] === ''));
  },
  toCSV(rows, d = ',') {
    return rows.map(r => r.map(v => { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) || v.includes(d) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(d)).join('\n');
  },

  download(name, data, mime = 'text/plain') {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    saveBar(blob, name);
  },
  copy(text) {
    const done = () => toast('Copied to clipboard');
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(done, () => U.copyFallback(text, done));
    U.copyFallback(text, done);
  },
  copyFallback(text, done) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { toast('Copy failed'); }
    ta.remove();
  },
  readFile(file, as = 'text') {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(as === 'buffer' ? new Uint8Array(r.result) : r.result);
      r.onerror = () => rej(r.error);
      if (as === 'buffer') r.readAsArrayBuffer(file); else if (as === 'dataurl') r.readAsDataURL(file); else r.readAsText(file);
    });
  },
  loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not load that image')); i.src = src; });
  },
  canvasBlob: (cv, type = 'image/png', q) => new Promise(r => cv.toBlob(r, type, q)),
  async sha(alg, bytes) { return new Uint8Array(await crypto.subtle.digest(alg, bytes)); },
  async hmac(alg, keyBytes, dataBytes) {
    // WebCrypto rejects empty keys; HMAC pads keys with zeros, so an all-zero block is equivalent.
    const key = keyBytes.length ? keyBytes : new Uint8Array(alg === 'SHA-384' || alg === 'SHA-512' ? 128 : 64);
    const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: alg }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', k, dataBytes));
  },
  jsonParse(text) {
    try { return JSON.parse(text); }
    catch (e) {
      const m = String(e.message);
      let pos = null, line, col;
      const lc = m.match(/line (\d+) column (\d+)/);
      if (lc) { line = +lc[1]; col = +lc[2]; }
      else { const p = m.match(/position (\d+)/); if (p) pos = +p[1]; }
      let reason = m.replace(/ in JSON.*$/s, '').replace(/^JSON\.parse: /, '').replace(/, ".*" is not valid JSON$/s, '');
      if (!lc && pos == null) { const f = U.jsonLocate(text); if (f) { pos = f.pos; reason = f.msg; } }
      if (pos != null && !lc) { const before = text.slice(0, pos).split('\n'); line = before.length; col = before[before.length - 1].length + 1; }
      const err = new Error(line ? `Invalid JSON at line ${line}, column ${col}: ${reason}` : 'Invalid JSON: ' + reason);
      err.line = line; err.col = col; throw err;
    }
  },
  /* Finds the first JSON syntax error (some browsers don't report a position). */
  jsonLocate(s) {
    let i = 0;
    const fail = msg => { throw { pos: i, msg }; };
    const ws = () => { while (i < s.length && ' \t\n\r'.includes(s[i])) i++; };
    const val = () => {
      ws(); const c = s[i];
      if (c === '{') { i++; ws(); if (s[i] === '}') { i++; return; } for (;;) { ws(); if (s[i] !== '"') fail(s[i] === '}' ? 'Trailing comma before }' : 'Expected a double-quoted property name'); str(); ws(); if (s[i] !== ':') fail('Expected : after property name'); i++; val(); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === '}') { i++; return; } fail('Expected , or } after property value'); } }
      if (c === '[') { i++; ws(); if (s[i] === ']') { i++; return; } for (;;) { ws(); if (s[i] === ']') fail('Trailing comma before ]'); val(); ws(); if (s[i] === ',') { i++; continue; } if (s[i] === ']') { i++; return; } fail('Expected , or ] after array element'); } }
      if (c === '"') return str();
      const m = s.slice(i).match(/^-?(0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?|^(true|false|null)/);
      if (m && m[0]) { i += m[0].length; return; }
      fail(c === undefined ? 'Unexpected end of input' : c === "'" ? 'Strings must use double quotes' : `Unexpected character “${c}”`);
    };
    const str = () => { i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\') i++; else if (s[i] < ' ') fail('Unescaped control character in string'); i++; } if (i >= s.length) fail('Unterminated string'); i++; };
    try { val(); ws(); if (i < s.length) fail('Unexpected text after the JSON value'); return null; } catch (e) { return e && e.msg ? e : null; }
  },
  isObj: v => v !== null && typeof v === 'object' && !Array.isArray(v),
  kv(rows) {
    return '<table class="kv">' + rows.filter(r => r).map(([k, v, raw]) =>
      `<tr><td>${U.esc(k)}</td><td class="copyable" data-copy="${U.esc(v ?? '')}">${raw ? v : U.esc(v ?? '—')}</td></tr>`).join('') + '</table>';
  },
  table(head, rows, o = {}) {
    const raw = new Set(o.raw || []);
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + head.map(h => `<th>${U.esc(h)}</th>`).join('') +
      '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map((c, i) => `<td class="m">${raw.has(i) ? c : U.esc(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
  },

  crcTable: null,
  crc32(b) {
    if (!U.crcTable) { U.crcTable = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; U.crcTable[n] = c >>> 0; } }
    let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = U.crcTable[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  },
  /* store-only ZIP builder */
  zip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const time = 0, date = ((2024 - 1980) << 9) | (1 << 5) | 1;
    for (const f of files) {
      const name = enc.encode(f.name), d = f.data, crc = U.crc32(d);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, d.length, true); lh.setUint32(22, d.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, d);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + d.length;
    }
    const cdSize = central.reduce((s, p) => s + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  },
  pem(label, bytes) { return `-----BEGIN ${label}-----\n${U.b64(bytes).match(/.{1,64}/g).join('\n')}\n-----END ${label}-----\n`; },
};
/* ---------- MD5 (WebCrypto has none) ---------- */
U.md5 = (function () {
  const K = new Uint32Array(64), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
  return function (bytes) {
    const len = bytes.length, nBlocks = ((len + 8) >>> 6) + 1, words = new Uint32Array(nBlocks * 16);
    for (let i = 0; i < len; i++) words[i >> 2] |= bytes[i] << ((i % 4) * 8);
    words[len >> 2] |= 0x80 << ((len % 4) * 8);
    words[nBlocks * 16 - 2] = (len * 8) >>> 0; words[nBlocks * 16 - 1] = Math.floor(len / 0x20000000);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let b = 0; b < nBlocks; b++) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + words[b * 16 + g]) >>> 0;
        A = D; D = C; C = B;
        const s = S[(i >> 4) * 4 + (i % 4)];
        B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new Uint8Array(16), dv = new DataView(out.buffer);
    [a0, b0, c0, d0].forEach((v, i) => dv.setUint32(i * 4, v, true));
    return out;
  };
})();

/* ---------- YAML (practical subset: block maps/seqs, flow collections, scalars, block scalars, anchors) ---------- */
U.yaml = (function () {
  const KEY_RE = /^((?:"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#'"\-?:,\[\]{}&*!|>%@`][^#]*?|-[^\s#][^#]*?|\?[^\s][^#]*?))\s*:(?:\s+|$)(.*)$/;
  function stripComment(s) {
    let q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) { if (q === "'" && s[i + 1] === "'") { i++; continue; } q = null; } else if (c === '\\' && q === '"') i++; }
      else if (c === '"' || c === "'") { if (i === 0 || /[\s\[{,:]/.test(s[i - 1])) q = c; }
      else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd();
    }
    return s.trimEnd();
  }
  function scalar(s) {
    s = s.trim();
    if (s === '' || s === '~' || /^null$/i.test(s)) return null;
    if (s[0] === '"') return JSON.parse(s.replace(/\\x([0-9a-fA-F]{2})/g, '\\u00$1').replace(/\t/g, '\\t'));
    if (s[0] === "'") return s.slice(1, -1).replace(/''/g, "'");
    if (/^(true|yes|on)$/i.test(s) && /^(true|True|TRUE)$/.test(s)) return true;
    if (/^(false|False|FALSE)$/.test(s)) return false;
    if (/^[-+]?(0|[1-9][\d_]*)$/.test(s)) return Number(s.replace(/_/g, ''));
    if (/^[-+]?(\d[\d_]*)?\.\d+([eE][-+]?\d+)?$|^[-+]?\d[\d_]*(\.\d*)?[eE][-+]?\d+$|^[-+]?\d[\d_]*\.\d*$/.test(s)) return Number(s.replace(/_/g, ''));
    if (/^0x[0-9a-fA-F]+$/.test(s)) return parseInt(s, 16);
    if (/^0o[0-7]+$/.test(s)) return parseInt(s.slice(2), 8);
    if (/^[-+]?\.(inf|Inf|INF)$/.test(s)) return s[0] === '-' ? -Infinity : Infinity;
    if (/^\.(nan|NaN|NAN)$/.test(s)) return NaN;
    return s;
  }
  function flow(src, anchors) {
    let i = 0;
    const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
    function val(inMap) {
      ws();
      const c = src[i];
      if (c === '[') { i++; const a = []; ws(); if (src[i] === ']') { i++; return a; }
        for (;;) { a.push(val(false)); ws(); if (src[i] === ',') { i++; ws(); if (src[i] === ']') { i++; return a; } continue; } if (src[i] === ']') { i++; return a; } throw new Error('Expected , or ] in flow sequence'); } }
      if (c === '{') { i++; const o = {}; ws(); if (src[i] === '}') { i++; return o; }
        for (;;) { const k = val(true); ws(); let v = null; if (src[i] === ':') { i++; v = val(false); } o[String(k)] = v; ws();
          if (src[i] === ',') { i++; ws(); if (src[i] === '}') { i++; return o; } continue; } if (src[i] === '}') { i++; return o; } throw new Error('Expected , or } in flow mapping'); } }
      if (c === '"' || c === "'") { const st = i; i++; while (i < src.length && src[i] !== c) { if (c === '"' && src[i] === '\\') i++; else if (c === "'" && src[i] === "'" && src[i + 1] === "'") i++; i++; } i++; return scalar(src.slice(st, i)); }
      if (c === '*') { const m = src.slice(i).match(/^\*([^\s,\]}]+)/); i += m[0].length; if (!(m[1] in anchors)) throw new Error('Unknown alias *' + m[1]); return anchors[m[1]]; }
      const st = i;
      while (i < src.length && !/[,\]}]/.test(src[i]) && !(inMap && src[i] === ':' && /[\s,\]}]|$/.test(src[i + 1] || ''))) i++;
      return scalar(src.slice(st, i));
    }
    const v = val(false); ws();
    if (i < src.length) throw new Error('Unexpected text after flow collection: ' + src.slice(i, i + 20));
    return v;
  }
  function parse(text) {
    const raw = text.replace(/\r\n?/g, '\n').replace(/^﻿/, '').split('\n');
    const L = raw.map(r => { const ind = r.match(/^ */)[0].length; const body = r.slice(ind); return { ind, raw: r, text: stripComment(body), blank: /^\s*(#.*)?$/.test(r) || /^(---|\.\.\.)(\s.*)?$/.test(r) }; });
    if (raw.some(r => /^\t/.test(r))) throw new Error('Tabs are not allowed for indentation in YAML');
    const docs = raw.filter(r => /^---(\s|$)/.test(r)).length;
    let i = 0; const anchors = {};
    const skip = () => { while (i < L.length && L[i].blank) i++; };
    const isSeq = t => t === '-' || t.startsWith('- ');
    function withAnchor(rest, fn) {
      const m = rest.match(/^&(\S+)\s*(.*)$/);
      if (m) { const v = fn(m[2]); anchors[m[1]] = v; return v; }
      return fn(rest);
    }
    function inline(rest, ind) {
      rest = rest.trim();
      if (/^!!?\S+\s*/.test(rest)) rest = rest.replace(/^!!?\S+\s*/, '');
      if (rest[0] === '*') { const n = rest.slice(1); if (!(n in anchors)) throw new Error('Unknown alias *' + n); i++; return anchors[n]; }
      if (rest[0] === '|' || rest[0] === '>') return block(rest, ind);
      if (rest[0] === '[' || rest[0] === '{') {
        let s = rest, depth = bal(s); i++;
        while (depth > 0 && i < L.length) { s += ' ' + L[i].text.trim(); depth = bal(s); i++; }
        return flow(s, anchors);
      }
      let s = rest; i++;
      if (rest[0] !== '"' && rest[0] !== "'") {
        while (i < L.length && !L[i].blank && L[i].ind > ind && !KEY_RE.test(L[i].text) && !isSeq(L[i].text)) { s += ' ' + L[i].text.trim(); i++; }
      } else if ((rest[0] === '"' || rest[0] === "'") && !closed(rest)) {
        while (i < L.length && !closed(s)) { s += ' ' + L[i].raw.trim(); i++; }
      }
      return scalar(s);
    }
    function closed(s) { const q = s[0]; let j = 1; while (j < s.length) { if (q === '"' && s[j] === '\\') { j += 2; continue; } if (s[j] === q) { if (q === "'" && s[j + 1] === "'") { j += 2; continue; } return true; } j++; } return false; }
    function bal(s) { let d = 0, q = null; for (let j = 0; j < s.length; j++) { const c = s[j]; if (q) { if (c === q) q = null; else if (c === '\\') j++; } else if (c === '"' || c === "'") q = c; else if (c === '[' || c === '{') d++; else if (c === ']' || c === '}') d--; } return d; }
    function block(hdr, ind) {
      const fold = hdr[0] === '>', chomp = hdr.includes('-') ? 'strip' : hdr.includes('+') ? 'keep' : 'clip';
      i++; const lines = []; let cind = null;
      while (i < L.length) {
        const r = L[i].raw;
        if (/^\s*$/.test(r)) { lines.push(''); i++; continue; }
        const li = r.match(/^ */)[0].length;
        if (li <= ind) break;
        if (cind === null) cind = li;
        if (li < cind) break;
        lines.push(r.slice(cind)); i++;
      }
      let trail = 0; while (lines.length && lines[lines.length - 1] === '') { lines.pop(); trail++; }
      let out;
      if (fold) { out = ''; lines.forEach((l, k) => { if (k === 0) out = l; else if (l === '' ) out += '\n'; else if (lines[k - 1] === '' || /^\s/.test(l)) out += l; else out += ' ' + l; }); }
      else out = lines.join('\n');
      if (chomp === 'clip' && lines.length) out += '\n';
      if (chomp === 'keep') out += '\n' + '\n'.repeat(trail);
      return out;
    }
    function node(ind) {
      skip(); if (i >= L.length) return null;
      const ln = L[i];
      if (ln.ind < ind) return null;
      if (isSeq(ln.text)) return seq(ln.ind);
      if (KEY_RE.test(ln.text)) return map(ln.ind);
      return withAnchor(ln.text, r => inline(r, ln.ind - 1));
    }
    function map(ind) {
      const o = {};
      for (;;) {
        skip(); if (i >= L.length) break;
        const ln = L[i]; if (ln.ind !== ind) { if (ln.ind > ind) throw new Error(`Bad indentation at line ${i + 1}`); break; }
        const m = ln.text.match(KEY_RE); if (!m) { if (isSeq(ln.text)) break; throw new Error(`Expected "key: value" at line ${i + 1}`); }
        let key = m[1].trim(); key = key[0] === '"' || key[0] === "'" ? scalar(key) : key;
        if (key === '<<') { const rest = m[2].trim(); i++; const v = rest ? (rest[0] === '*' ? anchors[rest.slice(1)] : flow(rest, anchors)) : node(ind + 1); [].concat(v).forEach(x => Object.assign(o, x)); continue; }
        const rest = m[2];
        o[key] = withAnchor(rest, r => {
          if (r.trim() === '') { i++; skip(); if (i < L.length && (L[i].ind > ind || (L[i].ind === ind && isSeq(L[i].text)))) return node(L[i].ind); return null; }
          return inline(r, ind);
        });
      }
      return o;
    }
    function seq(ind) {
      const a = [];
      for (;;) {
        skip(); if (i >= L.length) break;
        const ln = L[i]; if (ln.ind !== ind || !isSeq(ln.text)) break;
        const rest = ln.text.slice(1).replace(/^ +/, '');
        if (rest === '') { i++; a.push(node(ind + 1)); continue; }
        const off = ln.text.length - rest.length;
        if (KEY_RE.test(rest) || isSeq(rest)) { ln.ind = ind + off; ln.text = rest; a.push(withAnchor('', () => node(ln.ind))); continue; }
        a.push(withAnchor(rest, r => inline(r, ind)));
      }
      return a;
    }
    if (docs > 1) throw new Error('Multiple YAML documents (---) are not supported; paste one document at a time');
    const v = node(0); skip();
    if (i < L.length) throw new Error(`Unexpected content at line ${i + 1}: ${L[i].raw.trim()}`);
    return v;
  }
  const SPECIAL = /^[-?:,\[\]{}#&*!|>'"%@`]|^\s|\s$|: |\s#|^$/;
  function q(s) {
    if (typeof s !== 'string') return s === null ? 'null' : typeof s === 'number' ? (Number.isNaN(s) ? '.nan' : s === Infinity ? '.inf' : s === -Infinity ? '-.inf' : String(s)) : String(s);
    if (SPECIAL.test(s) || /^(true|false|yes|no|on|off|null|~)$/i.test(s) || typeof scalar(s) !== 'string' || /[\u0000-\u001f]/.test(s)) return JSON.stringify(s);
    return s;
  }
  const isO = v => v && typeof v === 'object' && !Array.isArray(v);
  function str(v, ind) {
    const pad = ' '.repeat(ind);
    if (Array.isArray(v)) {
      if (!v.length) return pad + '[]';
      return v.map(x => {
        if ((isO(x) && Object.keys(x).length) || (Array.isArray(x) && x.length)) return pad + '- ' + str(x, ind + 2).slice(ind + 2);
        if (typeof x === 'string' && x.includes('\n')) return pad + '- ' + multi(x, ind + 2);
        return pad + '- ' + (isO(x) ? '{}' : Array.isArray(x) ? '[]' : q(x));
      }).join('\n');
    }
    if (isO(v)) {
      const ks = Object.keys(v); if (!ks.length) return pad + '{}';
      return ks.map(k => {
        const x = v[k], key = pad + q(k) + ':';
        if ((isO(x) && Object.keys(x).length) || (Array.isArray(x) && x.length)) return key + '\n' + str(x, ind + 2);
        if (typeof x === 'string' && x.includes('\n')) return key + ' ' + multi(x, ind + 2);
        return key + ' ' + (isO(x) ? '{}' : Array.isArray(x) ? '[]' : q(x));
      }).join('\n');
    }
    return pad + q(v);
  }
  function multi(s, ind) {
    const pad = ' '.repeat(ind), body = s.endsWith('\n') ? s.slice(0, -1) : s;
    return '|' + (s.endsWith('\n') ? '' : '-') + '\n' + body.split('\n').map(l => l ? pad + l : '').join('\n');
  }
  return { parse, stringify: v => str(v, 0) + '\n' };
})();

let toastTimer;
function toast(m) {
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = m; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1700);
}

/* Save bar: after any download, keep a visible "Save again" button on screen (until closed or the page
   changes), in case the browser blocked or hid the automatic download. */
let saveBarUrl = null;
function saveBar(blob, name) {
  let bar = document.getElementById('saveBar');
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'saveBar'; bar.setAttribute('role', 'status');
    document.body.appendChild(bar);
    bar.addEventListener('click', e => { if (e.target.closest('.sb-x')) hideSaveBar(); });
    addEventListener('hashchange', hideSaveBar);
  }
  if (saveBarUrl) URL.revokeObjectURL(saveBarUrl);
  saveBarUrl = URL.createObjectURL(blob);
  const size = blob.size < 1024 ? blob.size + ' B' : blob.size < 1048576 ? (blob.size / 1024).toFixed(1) + ' KB' : (blob.size / 1048576).toFixed(1) + ' MB';
  bar.innerHTML = `<span class="sb-ok">✓</span><span class="sb-txt"><b></b><small>${size} · downloaded. Didn't get it?</small></span><a class="btn primary sm sb-save" href="${saveBarUrl}">Save again</a><button class="sb-x" aria-label="Close">×</button>`;
  bar.querySelector('b').textContent = name;
  bar.querySelector('.sb-save').setAttribute('download', name);
  bar.classList.add('show');
}
function hideSaveBar() {
  const bar = document.getElementById('saveBar'); if (!bar) return;
  bar.classList.remove('show');
  if (saveBarUrl) { const u = saveBarUrl; saveBarUrl = null; setTimeout(() => URL.revokeObjectURL(u), 1000); }
}
