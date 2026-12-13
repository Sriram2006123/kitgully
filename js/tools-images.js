/* Images category. Everything runs on <canvas> in the browser; encoders for PNG-8, GIF, BMP and ICO are written here. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'images', icon: 'image', tags: ['IMAGE'] }, o));

/* ---------- basics ---------- */
const stem = n => n.replace(/\.[^.]+$/, '');
const MAXSIDE = 16384, MAXPX = 60e6;
const canvas = (w, h) => {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  if (w > MAXSIDE || h > MAXSIDE || w * h > MAXPX) throw new Error(`The result would be ${w}×${h} pixels, which is too large for the browser (limit about ${MAXSIDE}px per side)`);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
};
const ctx2 = c => c.getContext('2d', { willReadFrequently: true });
const clone = src => { const c = canvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const c255 = v => v < 0 ? 0 : v > 255 ? 255 : v;
const getData = c => ctx2(c).getImageData(0, 0, c.width, c.height);
const pixels = (c, fn) => { const x = ctx2(c), id = x.getImageData(0, 0, c.width, c.height); fn(id.data, c.width, c.height); x.putImageData(id, 0, 0); return c; };
const hexToRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgbToHsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [Math.round(h), Math.round(s * 100), Math.round(l * 100)]; };
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const rng = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const roundRect = (x, X, Y, W, H, r) => { r = Math.max(0, Math.min(r, W / 2, H / 2)); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
const hasAlpha = c => { const d = getData(c).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return true; return false; };

/* high-quality resize: halve step by step when shrinking a lot */
function resize(src, w, h) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  let cur = src;
  while (cur.width / 2 >= w && cur.height / 2 >= h) { const n = canvas(cur.width / 2, cur.height / 2), x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
  const o = canvas(w, h), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, w, h); return o;
}

/* gaussian-ish blur (3 box passes) on premultiplied RGBA */
function boxSizes(sigma, n) { const wi = Math.sqrt(12 * sigma * sigma / n + 1); let wl = Math.floor(wi); if (wl % 2 === 0) wl--; const wu = wl + 2, m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4)); return Array.from({ length: n }, (_, i) => i < m ? wl : wu); }
function boxH(s, d, w, h, r) { const k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { const o = y * w; let a = 0; for (let i = -r; i <= r; i++) a += s[o + clamp(i, 0, w - 1)]; for (let x = 0; x < w; x++) { d[o + x] = a * k; a += s[o + Math.min(x + r + 1, w - 1)] - s[o + Math.max(x - r, 0)]; } } }
function boxV(s, d, w, h, r) { const k = 1 / (2 * r + 1); for (let x = 0; x < w; x++) { let a = 0; for (let i = -r; i <= r; i++) a += s[clamp(i, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { d[y * w + x] = a * k; a += s[Math.min(y + r + 1, h - 1) * w + x] - s[Math.max(y - r, 0) * w + x]; } } }
function blurChannel(ch, w, h, sigma) { if (sigma < 0.3) return ch; const t = new Float32Array(ch.length); for (const s of boxSizes(sigma, 3)) { const r = (s - 1) >> 1; boxH(ch, t, w, h, r); boxV(t, ch, w, h, r); } return ch; }
function blurData(d, w, h, sigma) {
  if (sigma < 0.3) return d;
  const n = w * h, ch = [0, 1, 2, 3].map(() => new Float32Array(n));
  for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; ch[0][i] = d[i * 4] * a; ch[1][i] = d[i * 4 + 1] * a; ch[2][i] = d[i * 4 + 2] * a; ch[3][i] = d[i * 4 + 3]; }
  ch.forEach(c => blurChannel(c, w, h, sigma));
  for (let i = 0; i < n; i++) { const a = ch[3][i], m = a > 0 ? 255 / a : 0; d[i * 4] = c255(ch[0][i] * m); d[i * 4 + 1] = c255(ch[1][i] * m); d[i * 4 + 2] = c255(ch[2][i] * m); d[i * 4 + 3] = c255(a); }
  return d;
}
const blurCanvas = (c, sigma) => pixels(c, (d, w, h) => blurData(d, w, h, sigma));
function conv3(s, w, h, k) { const o = new Float32Array(s.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0, i = 0; for (let dy = -1; dy <= 1; dy++) { const yy = clamp(y + dy, 0, h - 1) * w; for (let dx = -1; dx <= 1; dx++) a += s[yy + clamp(x + dx, 0, w - 1)] * k[i++]; } o[y * w + x] = a; } return o; }
const lumaArr = d => { const n = d.length / 4, g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = luma(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); return g; };

/* fit an image into W×H: cover (crop), contain (pad with colour) or blur (pad with blurred copy) */
function fitInto(src, W, H, fit = 'cover', bg = '#ffffff', pos = 'center') {
  const c = canvas(W, H), x = c.getContext('2d'), sw = src.width, sh = src.height;
  if (fit === 'cover') {
    const s = Math.max(W / sw, H / sh), dw = sw * s, dh = sh * s;
    const oy = pos === 'top' ? 0 : pos === 'bottom' ? H - dh : (H - dh) / 2, ox = pos === 'left' ? 0 : pos === 'right' ? W - dw : (W - dw) / 2;
    x.drawImage(resize(src, dw, dh), ox, oy);
    return c;
  }
  if (fit === 'blur') {
    const s = Math.max(W / sw, H / sh), small = blurCanvas(resize(src, Math.max(4, sw * s / 10), Math.max(4, sh * s / 10)), 3);
    x.imageSmoothingQuality = 'high'; x.drawImage(small, (W - sw * s) / 2, (H - sh * s) / 2, sw * s, sh * s);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, W, H);
  } else if (bg && bg !== 'transparent') { x.fillStyle = bg; x.fillRect(0, 0, W, H); }
  const s = Math.min(W / sw, H / sh), dw = sw * s, dh = sh * s;
  x.drawImage(resize(src, dw, dh), Math.round((W - dw) / 2), Math.round((H - dh) / 2));
  return c;
}

/* ---------- loading ---------- */
function fixSvg(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), s = doc.documentElement;
  if (!s || s.nodeName.toLowerCase() !== 'svg') throw new Error('That file is not a valid SVG');
  const num = a => { const v = s.getAttribute(a); return v && !/%/.test(v) ? parseFloat(v) : NaN; };
  let w = num('width'), h = num('height'); const vb = (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (!(w > 0 && h > 0)) {
    if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) { if (w > 0) h = w * vb[3] / vb[2]; else if (h > 0) w = h * vb[2] / vb[3]; else { w = vb[2]; h = vb[3]; } }
    else { w = w > 0 ? w : 512; h = h > 0 ? h : 512; }
  }
  s.setAttribute('width', w); s.setAttribute('height', h);
  return new XMLSerializer().serializeToString(doc);
}
async function loadFile(f) {
  const svg = /svg/.test(f.type) || /\.svg$/i.test(f.name);
  let src = f, img = null;
  if (svg) src = new Blob([fixSvg(await f.text())], { type: 'image/svg+xml' });
  else { try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch {} }
  if (!img) {
    const url = URL.createObjectURL(src);
    try { img = await U.loadImage(url); } catch { URL.revokeObjectURL(url); throw new Error(`${f.name}: this browser can't open this kind of image`); }
    if (!svg) URL.revokeObjectURL(url);
  }
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (!w || !h) throw new Error(`${f.name}: the image has no size`);
  if (w * h > MAXPX) throw new Error(`${f.name} is ${w}×${h}, which is too large to edit in the browser`);
  const c = canvas(w, h); c.getContext('2d').drawImage(img, 0, 0, w, h);
  return { file: f, name: f.name, type: f.type || (svg ? 'image/svg+xml' : ''), canvas: c, img, svg };
}
async function loadAll(files, note) {
  const out = [], errs = [];
  for (const f of files) { try { out.push(await loadFile(f)); } catch (e) { errs.push(e.message); } }
  if (errs.length && note) note(errs.join(' · '), true);
  return out;
}
const drop = (el, o) => TB.pdf.dropZone(el, Object.assign({ accept: 'image/*', label: o.multiple ? 'Drop images here or click to choose (you can pick several)' : 'Drop an image here or click to choose' }, o));
TB.img = { loadFile, resize, fitInto, canvas };

/* ---------- encoders ---------- */
const MIME = { png: 'image/png', png8: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp', gif: 'image/gif', ico: 'image/x-icon' };
const EXT = { png: 'png', png8: 'png', jpg: 'jpg', webp: 'webp', bmp: 'bmp', gif: 'gif', ico: 'ico' };
const flatten = (c, bg = '#ffffff') => { const o = canvas(c.width, c.height), x = o.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; };
class Bytes { constructor() { this.a = new Uint8Array(1 << 16); this.n = 0; } push(v) { if (this.n >= this.a.length) { const t = new Uint8Array(this.a.length * 2); t.set(this.a); this.a = t; } this.a[this.n++] = v; } out() { return this.a.slice(0, this.n); } }

/* median-cut quantiser; binaryAlpha = GIF-style transparency */
function quantize(d, maxColors, binaryAlpha) {
  const n = d.length / 4, isT = a => binaryAlpha ? a < 128 : a === 0;
  let hasT = false; for (let i = 3; i < d.length; i += 4) if (isT(d[i])) { hasT = true; break; }
  const step = Math.max(1, Math.floor(n / 80000)), list = [];
  for (let i = 0; i < n; i += step) if (!isT(d[i * 4 + 3])) list.push(i);
  const idx = Uint32Array.from(list), chans = binaryAlpha ? 3 : 4, target = Math.max(1, maxColors - (hasT ? 1 : 0));
  const mk = (s, e) => { const mn = [255, 255, 255, 255], mx = [0, 0, 0, 0]; for (let k = s; k < e; k++) { const p = idx[k] * 4; for (let c = 0; c < chans; c++) { const v = d[p + c]; if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; } } let ch = 0, r = -1; for (let c = 0; c < chans; c++) if (mx[c] - mn[c] > r) { r = mx[c] - mn[c]; ch = c; } return { s, e, ch, r }; };
  const boxes = idx.length ? [mk(0, idx.length)] : [];
  while (boxes.length < target) {
    let bi = -1, best = 0;
    for (let i = 0; i < boxes.length; i++) { const b = boxes[i], sc = b.r * Math.sqrt(b.e - b.s); if (b.e - b.s > 1 && b.r > 0 && sc > best) { best = sc; bi = i; } }
    if (bi < 0) break;
    const b = boxes[bi], ch = b.ch; idx.subarray(b.s, b.e).sort((x, y) => d[x * 4 + ch] - d[y * 4 + ch]);
    const m = b.s + ((b.e - b.s) >> 1); boxes.splice(bi, 1, mk(b.s, m), mk(m, b.e));
  }
  const pal = boxes.map(b => { const s = [0, 0, 0, 0], cnt = b.e - b.s; for (let k = b.s; k < b.e; k++) { const p = idx[k] * 4; for (let c = 0; c < 4; c++) s[c] += d[p + c]; } return s.map((v, c) => binaryAlpha && c === 3 ? 255 : Math.round(v / cnt)); });
  if (!pal.length && !hasT) pal.push([0, 0, 0, 255]);
  if (hasT) pal.unshift([0, 0, 0, 0]);
  return { pal, transIdx: hasT ? 0 : -1 };
}
function mapPixels(d, w, h, q, { dither = false, binaryAlpha = false } = {}) {
  const { pal, transIdx } = q, np = pal.length, start = transIdx >= 0 ? 1 : 0, out = new Uint8Array(w * h), cache = new Int16Array(1 << 20).fill(-1);
  const near = (r, g, b, a) => {
    const key = ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3); let c = cache[key]; if (c >= 0) return c;
    let bd = Infinity; c = start;
    for (let i = start; i < np; i++) { const p = pal[i], dr = p[0] - r, dg = p[1] - g, db = p[2] - b, da = p[3] - a, dd = 2 * dr * dr + 4 * dg * dg + 3 * db * db + 4 * da * da; if (dd < bd) { bd = dd; c = i; } }
    return cache[key] = c;
  };
  let e0 = new Float32Array((w + 2) * 3), e1 = new Float32Array((w + 2) * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, p = i * 4, a = d[p + 3];
      if (transIdx >= 0 && (binaryAlpha ? a < 128 : a === 0)) { out[i] = transIdx; continue; }
      let r = d[p], g = d[p + 1], b = d[p + 2];
      if (dither) { const k = (x + 1) * 3; r = c255(r + e0[k]); g = c255(g + e0[k + 1]); b = c255(b + e0[k + 2]); }
      const c = near(r | 0, g | 0, b | 0, binaryAlpha ? 255 : a); out[i] = c;
      if (dither) {
        const P = pal[c], er = r - P[0], eg = g - P[1], eb = b - P[2], add = (arr, k, f) => { arr[k] += er * f; arr[k + 1] += eg * f; arr[k + 2] += eb * f; };
        add(e0, (x + 2) * 3, 7 / 16); add(e1, x * 3, 3 / 16); add(e1, (x + 1) * 3, 5 / 16); add(e1, (x + 2) * 3, 1 / 16);
      }
    }
    if (dither) { const t = e0; e0 = e1; e1 = t; e1.fill(0); }
  }
  return out;
}
const reduceColors = (c, n, dither) => { const id = getData(c), q = quantize(id.data, n, false), m = mapPixels(id.data, c.width, c.height, q, { dither }); for (let i = 0; i < m.length; i++) id.data.set(q.pal[m[i]], i * 4); ctx2(c).putImageData(id, 0, 0); return c; };

const PNGSIG = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
function pngChunk(type, data) { const o = new Uint8Array(12 + data.length), v = new DataView(o.buffer); v.setUint32(0, data.length); for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i); o.set(data, 8); v.setUint32(8 + data.length, U.crc32(o.subarray(4, 8 + data.length))); return o; }
async function deflate(b) {
  if (!window.CompressionStream) throw new Error('This browser cannot make reduced-colour PNGs. Choose JPG or WebP instead.');
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}
async function png8(c, colors = 256, dither = true) {
  const w = c.width, h = c.height, d = getData(c).data, q = quantize(d, clamp(colors, 2, 256), false), idx = mapPixels(d, w, h, q, { dither }), pal = q.pal, n = pal.length;
  const bits = n <= 2 ? 1 : n <= 4 ? 2 : n <= 16 ? 4 : 8, row = Math.ceil(w * bits / 8), raw = new Uint8Array((row + 1) * h);
  for (let y = 0; y < h; y++) { const o = y * (row + 1) + 1; for (let x = 0; x < w; x++) { const v = idx[y * w + x]; if (bits === 8) raw[o + x] = v; else { const pos = x * bits; raw[o + (pos >> 3)] |= v << (8 - bits - (pos & 7)); } } }
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr[8] = bits; ihdr[9] = 3;
  const plte = new Uint8Array(n * 3); pal.forEach((p, i) => { plte[i * 3] = p[0]; plte[i * 3 + 1] = p[1]; plte[i * 3 + 2] = p[2]; });
  let tl = 0; pal.forEach((p, i) => { if (p[3] < 255) tl = i + 1; });
  const parts = [PNGSIG, pngChunk('IHDR', ihdr), pngChunk('PLTE', plte)];
  if (tl) parts.push(pngChunk('tRNS', Uint8Array.from(pal.slice(0, tl), p => p[3])));
  parts.push(pngChunk('IDAT', await deflate(raw)), pngChunk('IEND', new Uint8Array(0)));
  return new Blob(parts, { type: 'image/png' });
}
function lzw(idx, min, out) {
  const clear = 1 << min, eoi = clear + 1, tab = new Int16Array(4096 * 256);
  let size = min + 1, next = eoi + 1, cur = 0, nb = 0;
  const emit = c => { cur |= c << nb; nb += size; while (nb >= 8) { out.push(cur & 255); cur >>>= 8; nb -= 8; } };
  emit(clear);
  let prefix = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = prefix * 256 + k, v = tab[key];
    if (v) { prefix = v; continue; }
    emit(prefix);
    if (next === 4096) { emit(clear); tab.fill(0); size = min + 1; next = eoi + 1; }
    else { if (next >= (1 << size)) size++; tab[key] = next++; }
    prefix = k;
  }
  emit(prefix); emit(eoi); if (nb > 0) out.push(cur & 255);
}
function gifEncode(frames, w, h, { loop = true, colors = 256, dither = true } = {}) {
  const B = new Bytes(), b = (...a) => a.forEach(v => B.push(v)), w16 = v => b(v & 255, (v >> 8) & 255), str = s => { for (const ch of s) B.push(ch.charCodeAt(0)); };
  str('GIF89a'); w16(w); w16(h); b(0, 0, 0);
  if (loop && frames.length > 1) { b(0x21, 0xFF, 0x0B); str('NETSCAPE2.0'); b(3, 1); w16(0); b(0); }
  for (const f of frames) {
    const d = getData(f.canvas).data, q = quantize(d, clamp(colors, 2, 256), true), idx = mapPixels(d, w, h, q, { dither, binaryAlpha: true }), t = q.transIdx >= 0;
    let bits = 1; while ((1 << bits) < q.pal.length) bits++;
    b(0x21, 0xF9, 4, ((t ? 2 : 1) << 2) | (t ? 1 : 0)); w16(Math.round((f.delay || 0) / 10)); b(t ? q.transIdx : 0, 0);
    b(0x2C); w16(0); w16(0); w16(w); w16(h); b(0x80 | (bits - 1));
    for (let i = 0; i < (1 << bits); i++) { const p = q.pal[i] || [0, 0, 0]; b(p[0], p[1], p[2]); }
    const min = Math.max(2, bits), data = new Bytes(); b(min); lzw(idx, min, data);
    const raw = data.out(); for (let i = 0; i < raw.length; i += 255) { const n = Math.min(255, raw.length - i); B.push(n); for (let k = 0; k < n; k++) B.push(raw[i + k]); }
    b(0);
  }
  b(0x3B);
  return new Blob([B.out()], { type: 'image/gif' });
}
function bmpBlob(c) {
  const w = c.width, h = c.height, row = (w * 3 + 3) & ~3, size = 54 + row * h, buf = new ArrayBuffer(size), v = new DataView(buf), u = new Uint8Array(buf), d = getData(c).data;
  v.setUint16(0, 0x4d42, true); v.setUint32(2, size, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true);
  v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, row * h, true); v.setInt32(38, 2835, true); v.setInt32(42, 2835, true);
  for (let y = 0; y < h; y++) { const o = 54 + (h - 1 - y) * row; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; u[o + x * 3] = d[i + 2]; u[o + x * 3 + 1] = d[i + 1]; u[o + x * 3 + 2] = d[i]; } }
  return new Blob([buf], { type: 'image/bmp' });
}
async function icoBlob(c) {
  const big = Math.max(c.width, c.height), sizes = [16, 24, 32, 48, 64, 128, 256].filter(s => s <= Math.max(16, big)), pngs = [];
  for (const s of sizes) pngs.push({ s, data: new Uint8Array(await (await U.canvasBlob(fitInto(c, s, s, 'contain', 'transparent'))).arrayBuffer()) });
  const head = new DataView(new ArrayBuffer(6 + 16 * pngs.length)); head.setUint16(2, 1, true); head.setUint16(4, pngs.length, true);
  let off = 6 + 16 * pngs.length;
  pngs.forEach((p, i) => { const o = 6 + 16 * i; head.setUint8(o, p.s >= 256 ? 0 : p.s); head.setUint8(o + 1, p.s >= 256 ? 0 : p.s); head.setUint16(o + 4, 1, true); head.setUint16(o + 6, 32, true); head.setUint32(o + 8, p.data.length, true); head.setUint32(o + 12, off, true); off += p.data.length; });
  return new Blob([head.buffer, ...pngs.map(p => p.data)], { type: 'image/x-icon' });
}
async function encode(c, fmt, v = {}) {
  const q = clamp((v.q ?? 90) / 100, 0.01, 1), bg = v.bg || '#ffffff';
  if (fmt === 'png8') return png8(c, v.colors || 256, v.dither !== false);
  if (fmt === 'bmp') return bmpBlob(flatten(c, bg));
  if (fmt === 'gif') return gifEncode([{ canvas: c }], c.width, c.height, { loop: false, dither: v.dither !== false });
  if (fmt === 'ico') return icoBlob(c);
  const src = fmt === 'jpg' ? flatten(c, bg) : c, b = await U.canvasBlob(src, MIME[fmt], q);
  if (!b || b.type !== MIME[fmt]) throw new Error(`This browser can't save ${fmt.toUpperCase()} images. Choose another format.`);
  return b;
}
/* Best-looking JPG or WebP of at most `target` bytes; null when it cannot be done. keepSize: lower the quality only, never the pixels. */
async function toSize(c, target, fmt = 'jpg', { bg, keepSize } = {}) {
  let best = null;
  for (let s = 1, n = 0; n < 16; n++, s *= 0.87) {
    const cv = s === 1 ? c : resize(c, c.width * s, c.height * s), size = async q => (await encode(cv, fmt, { q, bg })).size;
    if (s !== 1 && (cv.width < 24 || cv.height < 24)) break;
    if (await size(4) > target) { if (keepSize) return null; continue; }
    let lo = 4, hi = 96;
    for (let i = 0; i < 8 && lo < hi; i++) { const mid = Math.ceil((lo + hi) / 2); if (await size(mid) <= target) lo = mid; else hi = mid - 1; }
    const score = lo / 100 * Math.sqrt(s); if (!best || score > best.score) best = { canvas: cv, q: lo, score };
    if (lo >= 45 || keepSize) break;
  }
  return best && { ...best, blob: await encode(best.canvas, fmt, { q: best.q, bg }) };
}
TB.img.toSize = toSize;
TB.img.encode = encode; TB.img.gifEncode = gifEncode; TB.img.quantize = quantize;
const srcFmt = it => /jpe?g/.test(it.type) ? 'jpg' : /webp/.test(it.type) ? 'webp' : 'png';
const blobBytes = async b => new Uint8Array(await b.arrayBuffer());
const pctChange = (a, b) => { const p = Math.round((b / a - 1) * 100); return p === 0 ? '(same size)' : p < 0 ? `(${-p}% smaller)` : `(${p}% larger)`; };

/* ---------- generic image tool ----------
   process(src, opts, item) returns a canvas (or {canvas, note}); src is a fresh copy the tool may change. */
function imgTool(o) {
  T({ name: o.name, desc: o.desc, icon: o.icon || 'image', pop: o.pop, tags: o.tags || ['IMAGE'],
    render(el) {
      const fmtList = o.fmts || ['same', 'png', 'jpg', 'webp'], FL = { same: 'Same as original', png: 'PNG', jpg: 'JPG', webp: 'WebP' };
      const outFmt = (v, it) => o.outFmt ? o.outFmt(v, it) : (!v.fmt || v.fmt === 'same') ? (it ? srcFmt(it) : 'png') : v.fmt;
      const fmtOpts = o.format === false ? [] : [
        { id: 'fmt', label: 'Save as', type: 'select', options: fmtList.map(f => [f, FL[f]]), value: o.defFmt || fmtList[0] },
        { id: 'q', label: 'Quality %', type: 'number', value: 90, min: 1, max: 100, show: (v, it) => /jpg|webp/.test(outFmt(v, it)) }];
      const opts = [...(o.options || []), ...fmtOpts];
      el.innerHTML = `<div id="imIn"></div><div class="imfiles" id="imFiles"></div>
        ${opts.length ? `<div class="opts" id="imOpts" style="margin:14px 0 0">${opts.map(TB.optHTML).join('')}</div>` : ''}
        <div class="row" style="margin:12px 0"><button class="btn primary" id="imGo" disabled>${o.action || 'Download'}</button><button class="btn" id="imZip" hidden>Download all (.zip)</button><span class="note" id="imN" style="margin:0"></span></div>
        ${o.hint ? `<div class="note" id="imHint" hidden>${o.hint}</div>` : ''}
        <div class="imcmp" id="imCmp" hidden><figure><figcaption>ORIGINAL</figcaption><div class="imbox" id="imA"></div></figure><figure><figcaption>RESULT</figcaption><div class="imbox" id="imB"></div></figure></div><div id="imOut"></div>`;
      const $ = s => el.querySelector(s), items = []; let cur = 0, result = null, token = 0, timer = null;
      opts.forEach(x => { if (x.type === 'range') $('#o-' + x.id).closest('label').querySelector('span').insertAdjacentHTML('beforeend', ' <b class="rv"></b>'); });
      const vals = () => { const v = opts.length ? TB.readOpts({ options: opts }, el) : {}; opts.forEach(x => { if (x.type === 'range') v[x.id] = +v[x.id]; }); return v; };
      const note = (m, err) => { $('#imN').className = 'note' + (err ? ' err' : ''); $('#imN').textContent = m; };
      const syncVis = () => { const v = vals(); opts.forEach(x => { if (x.show) $('#o-' + x.id).closest('label').hidden = !x.show(v, items[cur]); }); el.querySelectorAll('#imOpts input[type=range]').forEach(r => { r.closest('label').querySelector('.rv').textContent = r.value; }); };
      const run = async (it, v) => { let r = await o.process(clone(it.canvas), v, it); if (r instanceof HTMLCanvasElement) r = { canvas: r }; return r; };
      const outName = (it, fmt) => stem(it.name) + (o.suffix ?? '-edited') + '.' + EXT[fmt];
      const render = async () => {
        const it = items[cur]; if (!it) return; const my = ++token; syncVis();
        const v = vals();
        try {
          note('Working…');
          const r = await run(it, v); if (my !== token) return;
          const fmt = outFmt(v, it), blob = await encode(r.canvas, fmt, v); if (my !== token) return;
          result = { ...r, blob, fmt };
          $('#imCmp').hidden = false; if ($('#imHint')) $('#imHint').hidden = false;
          r.canvas.removeAttribute('style'); $('#imB').replaceChildren(r.canvas);
          note(r.note ?? `${it.canvas.width}×${it.canvas.height} → ${r.canvas.width}×${r.canvas.height} · ${U.fmtBytes(it.file.size)} → ${U.fmtBytes(blob.size)} ${pctChange(it.file.size, blob.size)}`);
          $('#imGo').disabled = false;
          if (o.onShow) o.onShow(api, r);
        } catch (e) { if (my === token) { console.error(e); note(e.message, true); $('#imGo').disabled = true; } }
      };
      const schedule = (ms = 160) => { clearTimeout(timer); timer = setTimeout(render, ms); };
      const show = i => {
        cur = i; const it = items[i]; it.canvas.removeAttribute('style'); $('#imA').replaceChildren(it.canvas);
        $('#imFiles').innerHTML = items.length > 1 ? items.map((x, k) => `<button class="${k === cur ? 'on' : ''}" data-i="${k}">${U.esc(x.name)}</button>`).join('') : '';
        if (o.onLoad) o.onLoad(api, it);
        render();
      };
      const api = { el, $, get item() { return items[cur]; }, rerender: schedule, render, vals, note,
        set(obj) { for (const k in obj) { const f = $('#o-' + k); if (f) { if (f.type === 'checkbox') f.checked = !!obj[k]; else f.value = obj[k]; } } syncVis(); },
        toSrc(e) { const cv = items[cur].canvas, r = cv.getBoundingClientRect(); return [clamp((e.clientX - r.left) * cv.width / r.width, 0, cv.width), clamp((e.clientY - r.top) * cv.height / r.height, 0, cv.height)]; },
        pick(e) { const [x, y] = api.toSrc(e), cv = items[cur].canvas; return [...ctx2(cv).getImageData(Math.min(cv.width - 1, Math.floor(x)), Math.min(cv.height - 1, Math.floor(y)), 1, 1).data]; } };
      drop($('#imIn'), { multiple: o.multiple !== false, accept: o.accept || 'image/*', onFiles: async fs => {
        note('Opening…'); const got = await loadAll(fs, note); if (!got.length) return;
        items.length = 0; items.push(...got);
        $('#imIn .drop').firstChild.textContent = (items.length === 1 ? `${items[0].name} · ${items[0].canvas.width}×${items[0].canvas.height} · ${U.fmtBytes(items[0].file.size)}` : `${items.length} images`) + ' (click to change)';
        $('#imZip').hidden = items.length < 2; show(0);
      } });
      $('#imFiles').onclick = e => { const b = e.target.closest('[data-i]'); if (b) show(+b.dataset.i); };
      if (opts.length) $('#imOpts').addEventListener('input', e => { if (o.onOpts) o.onOpts(api, e.target); syncVis(); schedule(); });
      $('#imGo').onclick = () => { if (result && result.blob) U.download(outName(items[cur], result.fmt), result.blob); };
      $('#imZip').onclick = async () => {
        const v = vals(), files = [], used = new Set(); $('#imZip').disabled = true;
        try {
          for (let k = 0; k < items.length; k++) {
            note(`Processing ${k + 1} of ${items.length}…`);
            const it = items[k], r = await run(it, v), fmt = outFmt(v, it), b = await encode(r.canvas, fmt, v);
            let n = outName(it, fmt), j = 1; while (used.has(n)) n = outName(it, fmt).replace(/(\.\w+)$/, `-${j++}$1`); used.add(n);
            files.push({ name: n, data: await blobBytes(b) });
          }
          U.download((o.zipName || 'images') + '.zip', U.zip(files)); note(`Saved ${files.length} images in a ZIP file.`);
        } catch (e) { note(e.message, true); }
        $('#imZip').disabled = false;
      };
      syncVis();
      if (o.setup) o.setup(api);
      return () => clearTimeout(timer);
    } });
}

/* ======================================================================
   TOOLS
   ====================================================================== */

/* ---------- compress / resize / convert ---------- */
const compFmt = (v, it) => v.fmt !== 'same' ? v.fmt : !it ? 'jpg' : srcFmt(it) === 'png' ? 'png8' : srcFmt(it);
imgTool({ name: 'Image Compressor', desc: 'Make JPG, PNG and WebP files smaller, with a live before/after preview', pop: 1, suffix: '-compressed', zipName: 'compressed-images', format: false,
  options: [
    { id: 'fmt', label: 'Output', type: 'select', options: [['same', 'Keep format'], ['jpg', 'JPG'], ['webp', 'WebP'], ['png8', 'PNG (fewer colours, much smaller)'], ['png', 'PNG (lossless)']], value: 'same' },
    { id: 'q', label: 'Quality %', type: 'range', value: 75, min: 1, max: 100, show: (v, it) => /jpg|webp/.test(compFmt(v, it)) },
    { id: 'colors', label: 'Colours', type: 'number', value: 256, min: 2, max: 256, show: (v, it) => compFmt(v, it) === 'png8' },
    { id: 'dither', label: 'Smooth gradients (dither)', type: 'check', value: true, show: (v, it) => compFmt(v, it) === 'png8' },
    { id: 'maxw', label: 'Max width px (0 = keep)', type: 'number', value: 0, min: 0, width: 100 },
  ],
  outFmt: compFmt,
  process(c, v) { return v.maxw > 0 && c.width > v.maxw ? resize(c, v.maxw, c.height * v.maxw / c.width) : c; } });

imgTool({ name: 'Image Resizer', desc: 'Resize images by pixels, percentage or longest side', pop: 2, suffix: '-resized', zipName: 'resized-images',
  options: [
    { id: 'mode', label: 'Resize by', type: 'select', options: [['px', 'Width / height'], ['pct', 'Percentage'], ['long', 'Longest side']], value: 'px' },
    { id: 'w', label: 'Width px', type: 'number', value: '', min: 1, width: 90, show: v => v.mode === 'px' },
    { id: 'h', label: 'Height px', type: 'number', value: '', min: 1, width: 90, show: v => v.mode === 'px' },
    { id: 'keep', label: 'Keep aspect ratio', type: 'check', value: true, show: v => v.mode === 'px' },
    { id: 'pct', label: 'Percent', type: 'number', value: 50, min: 1, max: 1000, show: v => v.mode === 'pct' },
    { id: 'long', label: 'Longest side px', type: 'number', value: 1080, min: 1, width: 90, show: v => v.mode === 'long' },
    { id: 'noup', label: "Don't enlarge smaller images", type: 'check', value: false },
  ],
  onLoad(api, it) { const v = api.vals(); if (!v.w && !v.h) api.set({ w: it.canvas.width }); },
  process(c, v) {
    const w = c.width, h = c.height; let W = w, H = h;
    if (v.mode === 'pct') { W = w * v.pct / 100; H = h * v.pct / 100; }
    else if (v.mode === 'long') { const s = v.long / Math.max(w, h); W = w * s; H = h * s; }
    else { const tw = +v.w > 0 ? +v.w : 0, th = +v.h > 0 ? +v.h : 0;
      if (v.keep) { const s = tw && th ? Math.min(tw / w, th / h) : tw ? tw / w : th ? th / h : 1; W = w * s; H = h * s; }
      else { W = tw || w; H = th || h; } }
    if (v.noup && (W > w || H > h)) { W = w; H = h; }
    return resize(c, W, H);
  } });

TB.imgTool = imgTool;
imgTool({ name: 'Image Converter', desc: 'Convert between PNG, JPG, WebP, GIF, BMP and ICO', pop: 4, suffix: '', zipName: 'converted-images', format: false, action: 'Download converted',
  options: [
    { id: 'fmt', label: 'Convert to', type: 'select', options: [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['gif', 'GIF'], ['bmp', 'BMP'], ['ico', 'ICO (favicon, several sizes)']], value: 'jpg' },
    { id: 'q', label: 'Quality %', type: 'number', value: 92, min: 1, max: 100, show: v => /jpg|webp/.test(v.fmt) },
    { id: 'bg', label: 'Background for transparent areas', type: 'color', value: '#ffffff', show: v => /jpg|bmp/.test(v.fmt) },
  ],
  outFmt: v => v.fmt,
  process: c => c });

imgTool({ name: 'Crop Image', desc: 'Drag to crop, with fixed aspect ratios like 1:1 and 16:9', pop: 3, suffix: '-cropped', multiple: false,
  hint: 'Drag on the original to choose the area. Drag inside the box to move it.',
  options: [
    { id: 'ratio', label: 'Aspect ratio', type: 'select', options: [['free', 'Free'], ['1', '1:1 square'], ['1.3333', '4:3'], ['0.75', '3:4'], ['1.7778', '16:9'], ['0.5625', '9:16'], ['1.5', '3:2'], ['0.6667', '2:3'], ['0.8', '4:5']], value: 'free' },
    { id: 'x', label: 'X', type: 'number', value: 0, min: 0, width: 80 }, { id: 'y', label: 'Y', type: 'number', value: 0, min: 0, width: 80 },
    { id: 'w', label: 'Width', type: 'number', value: 100, min: 1, width: 80 }, { id: 'h', label: 'Height', type: 'number', value: 100, min: 1, width: 80 },
  ],
  onLoad(api, it) { const W = it.canvas.width, H = it.canvas.height; api.set({ x: 0, y: 0, w: W, h: H, ratio: 'free' }); },
  onOpts(api, t) {
    if (t.id !== 'o-ratio' || !api.item) return; const v = api.vals(), r = +v.ratio; if (!r) return;
    const W = api.item.canvas.width, H = api.item.canvas.height; let w = v.w, h = w / r; if (h > v.h) { h = v.h; w = h * r; }
    if (w > W) { w = W; h = w / r; } if (h > H) { h = H; w = h * r; }
    api.set({ x: Math.round(clamp(v.x + (v.w - w) / 2, 0, W - w)), y: Math.round(clamp(v.y + (v.h - h) / 2, 0, H - h)), w: Math.round(w), h: Math.round(h) });
  },
  setup(api) {
    const box = api.$('#imA'); box.classList.add('pick'); let drag = null;
    const sel = document.createElement('div'); sel.className = 'crop-sel';
    api.overlay = () => { const it = api.item; if (!it) return; const cv = it.canvas, s = cv.clientWidth / cv.width, v = api.vals(); if (!sel.parentNode) box.append(sel); Object.assign(sel.style, { left: cv.offsetLeft + v.x * s + 'px', top: cv.offsetTop + v.y * s + 'px', width: v.w * s + 'px', height: v.h * s + 'px' }); };
    box.addEventListener('pointerdown', e => { if (!api.item) return; e.preventDefault(); box.setPointerCapture(e.pointerId); const [px, py] = api.toSrc(e), v = api.vals(); drag = px >= v.x && px <= v.x + v.w && py >= v.y && py <= v.y + v.h ? { move: true, px, py, v } : { move: false, px, py }; });
    box.addEventListener('pointermove', e => {
      if (!drag) return; const [px, py] = api.toSrc(e), W = api.item.canvas.width, H = api.item.canvas.height, r = +api.vals().ratio;
      if (drag.move) { const v = drag.v; api.set({ x: Math.round(clamp(v.x + px - drag.px, 0, W - v.w)), y: Math.round(clamp(v.y + py - drag.py, 0, H - v.h)) }); }
      else {
        let w = Math.abs(px - drag.px), h = Math.abs(py - drag.py);
        if (r) { if (w / r > h) h = w / r; else w = h * r; }
        const sx = px < drag.px ? -1 : 1, sy = py < drag.py ? -1 : 1;
        const maxW = sx > 0 ? W - drag.px : drag.px, maxH = sy > 0 ? H - drag.py : drag.py;
        if (w > maxW) { w = maxW; if (r) h = w / r; } if (h > maxH) { h = maxH; if (r) w = h * r; }
        api.set({ x: Math.round(sx > 0 ? drag.px : drag.px - w), y: Math.round(sy > 0 ? drag.py : drag.py - h), w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) });
      }
      api.overlay(); api.rerender(250);
    });
    const end = () => { if (drag) { drag = null; api.rerender(0); } };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    api.$('#imOpts').addEventListener('input', () => setTimeout(api.overlay));
    new ResizeObserver(() => api.overlay()).observe(box);
  },
  onShow(api) { api.overlay(); },
  process(c, v) {
    const W = c.width, H = c.height, x = clamp(Math.round(v.x), 0, W - 1), y = clamp(Math.round(v.y), 0, H - 1), w = clamp(Math.round(v.w), 1, W - x), h = clamp(Math.round(v.h), 1, H - y);
    const o = canvas(w, h); o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h); return o;
  } });

const SOCIAL = [['ig-post', 'Instagram post (square)', 1080, 1080], ['ig-portrait', 'Instagram portrait', 1080, 1350], ['ig-story', 'Instagram / TikTok story', 1080, 1920], ['fb-post', 'Facebook post / link', 1200, 630], ['fb-cover', 'Facebook cover', 851, 315], ['x-post', 'X (Twitter) post', 1600, 900], ['x-header', 'X (Twitter) header', 1500, 500], ['li-post', 'LinkedIn post', 1200, 627], ['li-banner', 'LinkedIn banner', 1584, 396], ['yt-thumb', 'YouTube thumbnail', 1280, 720], ['yt-banner', 'YouTube channel banner', 2560, 1440], ['pin', 'Pinterest pin', 1000, 1500], ['og', 'Website share image (OG)', 1200, 630], ['wa', 'WhatsApp / profile picture', 640, 640]];
imgTool({ name: 'Social Media Image Resizer', desc: 'Resize photos for Instagram, YouTube, X, Facebook, LinkedIn and more', pop: 11, suffix: '-social', zipName: 'social-images',
  options: [
    { id: 'preset', label: 'Size', type: 'select', options: SOCIAL.map(s => [s[0], `${s[1]} · ${s[2]}×${s[3]}`]), value: 'ig-post' },
    { id: 'fit', label: 'Fit', type: 'select', options: [['cover', 'Fill (crop edges)'], ['blur', 'Fit, blurred background'], ['contain', 'Fit, colour background']], value: 'cover' },
    { id: 'pos', label: 'Crop focus', type: 'select', options: [['center', 'Centre'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']], value: 'center', show: v => v.fit === 'cover' },
    { id: 'bg', label: 'Background', type: 'color', value: '#ffffff', show: v => v.fit === 'contain' },
  ],
  process(c, v) { const p = SOCIAL.find(s => s[0] === v.preset); return { canvas: fitInto(c, p[2], p[3], v.fit, v.bg, v.pos) }; } });

imgTool({ name: 'Make Image Square', desc: 'Pad or crop any picture to a perfect square', pop: 23, suffix: '-square',
  options: [
    { id: 'fit', label: 'Method', type: 'select', options: [['contain', 'Add colour bars'], ['blur', 'Add blurred background'], ['cover', 'Crop to square']], value: 'contain' },
    { id: 'bg', label: 'Colour', type: 'color', value: '#ffffff', show: v => v.fit === 'contain' },
    { id: 'trans', label: 'Transparent bars', type: 'check', value: false, show: v => v.fit === 'contain' },
    { id: 'size', label: 'Size px (0 = keep)', type: 'number', value: 0, min: 0, width: 90 },
  ],
  process(c, v) { const s = v.size > 0 ? v.size : v.fit === 'cover' ? Math.min(c.width, c.height) : Math.max(c.width, c.height); return fitInto(c, s, s, v.fit, v.trans ? 'transparent' : v.bg); } });

imgTool({ name: 'SVG to PNG', desc: 'Turn SVG files into sharp PNG, JPG or WebP at any size', icon: 'image', pop: 24, suffix: '', accept: 'image/svg+xml,.svg', fmts: ['png', 'jpg', 'webp'], defFmt: 'png', tags: ['IMAGE', 'SVG'],
  options: [
    { id: 'scale', label: 'Size', type: 'select', options: [['1', '1×'], ['2', '2×'], ['3', '3×'], ['4', '4×'], ['w', 'Custom width']], value: '2' },
    { id: 'w', label: 'Width px', type: 'number', value: 1024, min: 1, width: 90, show: v => v.scale === 'w' },
    { id: 'trans', label: 'Transparent background', type: 'check', value: true },
    { id: 'bg', label: 'Background', type: 'color', value: '#ffffff', show: v => !v.trans },
  ],
  process(c, v, it) {
    const w0 = it.canvas.width, h0 = it.canvas.height, s = v.scale === 'w' ? v.w / w0 : +v.scale, o = canvas(w0 * s, h0 * s), x = o.getContext('2d');
    if (!v.trans) { x.fillStyle = v.bg; x.fillRect(0, 0, o.width, o.height); }
    x.imageSmoothingQuality = 'high'; x.drawImage(it.svg ? it.img : it.canvas, 0, 0, o.width, o.height); return o;
  } });

/* ---------- transform ---------- */
imgTool({ name: 'Rotate Image', desc: 'Rotate by 90°, 180° or any angle', pop: 6, suffix: '-rotated',
  options: [
    { id: 'a', label: 'Rotate', type: 'select', options: [['90', '90° clockwise'], ['-90', '90° counter-clockwise'], ['180', '180°'], ['c', 'Custom angle']], value: '90' },
    { id: 'deg', label: 'Degrees (clockwise)', type: 'number', value: 15, min: -360, max: 360, show: v => v.a === 'c' },
    { id: 'trans', label: 'Transparent corners', type: 'check', value: true, show: v => v.a === 'c' },
    { id: 'bg', label: 'Corner colour', type: 'color', value: '#ffffff', show: v => v.a === 'c' && !v.trans },
  ],
  process(c, v) {
    const deg = v.a === 'c' ? v.deg : +v.a, r = deg * Math.PI / 180, right = Math.abs(deg % 90) < 1e-9, cs = Math.abs(Math.cos(r)), sn = Math.abs(Math.sin(r));
    const W = right ? (Math.round(cs) ? c.width : c.height) : c.width * cs + c.height * sn, H = right ? (Math.round(cs) ? c.height : c.width) : c.width * sn + c.height * cs;
    const o = canvas(W, H), x = o.getContext('2d');
    if (v.a === 'c' && !v.trans) { x.fillStyle = v.bg; x.fillRect(0, 0, o.width, o.height); }
    x.translate(o.width / 2, o.height / 2); x.rotate(r); x.imageSmoothingQuality = 'high'; x.drawImage(c, -c.width / 2, -c.height / 2); return o;
  } });

imgTool({ name: 'Flip Image', desc: 'Mirror an image horizontally or vertically', pop: 7, suffix: '-flipped',
  options: [{ id: 'dir', label: 'Flip', type: 'select', options: [['h', 'Horizontal (mirror)'], ['v', 'Vertical (upside down)'], ['b', 'Both']], value: 'h' }],
  process(c, v) { const o = canvas(c.width, c.height), x = o.getContext('2d'); x.translate(v.dir !== 'v' ? c.width : 0, v.dir !== 'h' ? c.height : 0); x.scale(v.dir !== 'v' ? -1 : 1, v.dir !== 'h' ? -1 : 1); x.drawImage(c, 0, 0); return o; } });

imgTool({ name: 'Trim Image', desc: 'Automatically cut away empty borders and whitespace', pop: 27, suffix: '-trimmed',
  options: [{ id: 'tol', label: 'Tolerance %', type: 'number', value: 8, min: 0, max: 100 }, { id: 'pad', label: 'Keep padding px', type: 'number', value: 0, min: 0 }],
  process(c, v) {
    const { data: d } = getData(c), w = c.width, h = c.height, ref = [d[0], d[1], d[2], d[3]], tol = v.tol / 100;
    const diff = i => ref[3] < 10 ? d[i + 3] / 255 > tol + 0.02 : (Math.abs(d[i + 3] - ref[3]) / 255 > tol + 0.02 || Math.hypot(d[i] - ref[0], d[i + 1] - ref[1], d[i + 2] - ref[2]) / 441.7 > tol);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (diff((y * w + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { canvas: c, note: 'The whole image is one colour, so there is nothing to trim.' };
    x0 = Math.max(0, x0 - v.pad); y0 = Math.max(0, y0 - v.pad); x1 = Math.min(w - 1, x1 + v.pad); y1 = Math.min(h - 1, y1 + v.pad);
    const o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return { canvas: o, note: x0 === 0 && y0 === 0 && o.width === w && o.height === h ? 'No empty border found at this tolerance.' : `Trimmed ${w}×${h} → ${o.width}×${o.height}` };
  } });

imgTool({ name: 'Image Splitter', desc: 'Cut an image into a grid of tiles, such as an Instagram 3×3 grid', icon: 'grid', pop: 16, multiple: false, action: 'Download tiles (.zip)',
  options: [{ id: 'rows', label: 'Rows', type: 'number', value: 3, min: 1, max: 50 }, { id: 'cols', label: 'Columns', type: 'number', value: 3, min: 1, max: 50 }],
  process(c, v) {
    const o = clone(c), x = o.getContext('2d'), rows = clamp(v.rows | 0, 1, 50), cols = clamp(v.cols | 0, 1, 50);
    x.strokeStyle = '#ff2d55'; x.lineWidth = Math.max(2, Math.min(c.width, c.height) / 300); x.setLineDash([x.lineWidth * 4, x.lineWidth * 3]);
    for (let i = 1; i < cols; i++) { const X = Math.round(c.width * i / cols); x.beginPath(); x.moveTo(X, 0); x.lineTo(X, c.height); x.stroke(); }
    for (let i = 1; i < rows; i++) { const Y = Math.round(c.height * i / rows); x.beginPath(); x.moveTo(0, Y); x.lineTo(c.width, Y); x.stroke(); }
    return { canvas: o, note: `${rows * cols} tiles of about ${Math.round(c.width / cols)}×${Math.round(c.height / rows)} px`, tiles: { rows, cols, src: c } };
  },
  setup(api) {
    api.$('#imGo').onclick = async () => {
      const it = api.item; if (!it) return; const v = api.vals(), rows = clamp(v.rows | 0, 1, 50), cols = clamp(v.cols | 0, 1, 50), c = it.canvas, fmt = v.fmt === 'same' ? srcFmt(it) : v.fmt, files = [];
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
        const x0 = Math.round(c.width * k / cols), x1 = Math.round(c.width * (k + 1) / cols), y0 = Math.round(c.height * r / rows), y1 = Math.round(c.height * (r + 1) / rows);
        const t = canvas(x1 - x0, y1 - y0); t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
        files.push({ name: `${stem(it.name)}_r${r + 1}_c${k + 1}.${EXT[fmt]}`, data: await blobBytes(await encode(t, fmt, v)) });
      }
      U.download(stem(it.name) + '-tiles.zip', U.zip(files)); api.note(`Saved ${files.length} tiles in a ZIP file.`);
    };
  } });

/* ---------- colour & tone ---------- */
imgTool({ name: 'Adjust Image', desc: 'Brightness, contrast, saturation, warmth and hue sliders', icon: 'contrast', pop: 8, suffix: '-adjusted',
  options: [
    { id: 'br', label: 'Brightness', type: 'range', value: 0, min: -100, max: 100 }, { id: 'ct', label: 'Contrast', type: 'range', value: 0, min: -100, max: 100 },
    { id: 'sat', label: 'Saturation', type: 'range', value: 0, min: -100, max: 100 }, { id: 'warm', label: 'Warmth', type: 'range', value: 0, min: -100, max: 100 },
    { id: 'hue', label: 'Hue shift °', type: 'range', value: 0, min: -180, max: 180 }, { id: 'gam', label: 'Shadows / gamma', type: 'range', value: 0, min: -100, max: 100 },
  ],
  process(c, v) {
    const b = v.br * 2.55, C = v.ct * 2.55, f = (259 * (C + 255)) / (255 * (259 - C)), s = 1 + v.sat / 100, wm = v.warm * 0.35, g = Math.pow(2, -v.gam / 100);
    const r = v.hue * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
    const m = [0.213 + co * 0.787 - si * 0.213, 0.715 - co * 0.715 - si * 0.715, 0.072 - co * 0.072 + si * 0.928, 0.213 - co * 0.213 + si * 0.143, 0.715 + co * 0.285 + si * 0.140, 0.072 - co * 0.072 - si * 0.283, 0.213 - co * 0.213 - si * 0.787, 0.715 - co * 0.715 + si * 0.715, 0.072 + co * 0.928 + si * 0.072];
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) lut[i] = 255 * Math.pow(i / 255, g);
    return pixels(c, d => { for (let i = 0; i < d.length; i += 4) {
      let R = d[i], G = d[i + 1], B = d[i + 2];
      if (v.hue) { const r2 = R * m[0] + G * m[1] + B * m[2], g2 = R * m[3] + G * m[4] + B * m[5], b2 = R * m[6] + G * m[7] + B * m[8]; R = r2; G = g2; B = b2; }
      R += b + wm; G += b; B += b - wm;
      R = f * (R - 128) + 128; G = f * (G - 128) + 128; B = f * (B - 128) + 128;
      const L = luma(R, G, B); R = L + (R - L) * s; G = L + (G - L) * s; B = L + (B - L) * s;
      if (v.gam) { R = lut[c255(R) | 0]; G = lut[c255(G) | 0]; B = lut[c255(B) | 0]; }
      d[i] = c255(R); d[i + 1] = c255(G); d[i + 2] = c255(B);
    } });
  } });

imgTool({ name: 'Black and White Image', desc: 'Grayscale, pure black & white, or dithered', icon: 'contrast', pop: 17, suffix: '-bw',
  options: [
    { id: 'mode', label: 'Style', type: 'select', options: [['gray', 'Grayscale'], ['th', 'Black & white (threshold)'], ['fs', 'Dithered (Floyd–Steinberg)'], ['at', 'Dithered (Atkinson, retro)']], value: 'gray' },
    { id: 'lvl', label: 'Threshold', type: 'range', value: 128, min: 1, max: 254, show: v => v.mode === 'th' },
  ],
  process(c, v) {
    return pixels(c, (d, w, h) => {
      const g = lumaArr(d);
      if (v.mode === 'fs' || v.mode === 'at') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, o = g[i], n = o < 128 ? 0 : 255, e = o - n; g[i] = n;
        const add = (dx, dy, f) => { const X = x + dx, Y = y + dy; if (X >= 0 && X < w && Y < h) g[Y * w + X] += e * f; };
        if (v.mode === 'fs') { add(1, 0, 7 / 16); add(-1, 1, 3 / 16); add(0, 1, 5 / 16); add(1, 1, 1 / 16); }
        else { const f = 1 / 8; add(1, 0, f); add(2, 0, f); add(-1, 1, f); add(0, 1, f); add(1, 1, f); add(0, 2, f); }
      }
      for (let i = 0; i < g.length; i++) { const val = v.mode === 'th' ? (g[i] < v.lvl ? 0 : 255) : c255(g[i]); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = val; }
    });
  } });

imgTool({ name: 'Invert Image Colors', desc: 'Make a negative of an image', icon: 'contrast', pop: 30, suffix: '-inverted',
  options: [{ id: 'ch', label: 'Channels', type: 'select', options: [['rgb', 'All colours'], ['r', 'Red only'], ['g', 'Green only'], ['b', 'Blue only'], ['l', 'Brightness only (keep hues)']], value: 'rgb' }],
  process(c, v) { return pixels(c, d => { for (let i = 0; i < d.length; i += 4) {
    if (v.ch === 'l') { const L = luma(d[i], d[i + 1], d[i + 2]), t = 255 - 2 * L; d[i] = c255(d[i] + t); d[i + 1] = c255(d[i + 1] + t); d[i + 2] = c255(d[i + 2] + t); }
    else { if (v.ch === 'rgb' || v.ch === 'r') d[i] = 255 - d[i]; if (v.ch === 'rgb' || v.ch === 'g') d[i + 1] = 255 - d[i + 1]; if (v.ch === 'rgb' || v.ch === 'b') d[i + 2] = 255 - d[i + 2]; }
  } }); } });

imgTool({ name: 'Sepia Filter', desc: 'Give photos a warm, old-fashioned brown tone', icon: 'contrast', pop: 31, suffix: '-sepia',
  options: [{ id: 'amt', label: 'Strength %', type: 'range', value: 100, min: 0, max: 100 }],
  process(c, v) { const t = v.amt / 100; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = c255(r + (0.393 * r + 0.769 * g + 0.189 * b - r) * t); d[i + 1] = c255(g + (0.349 * r + 0.686 * g + 0.168 * b - g) * t); d[i + 2] = c255(b + (0.272 * r + 0.534 * g + 0.131 * b - b) * t); } }); } });

imgTool({ name: 'Duotone Effect', desc: 'Map an image to two colours, poster-style', icon: 'palette', pop: 35, suffix: '-duotone',
  options: [{ id: 'a', label: 'Shadows', type: 'color', value: '#1d2b64' }, { id: 'b', label: 'Highlights', type: 'color', value: '#f8cdda' }, { id: 'ct', label: 'Contrast', type: 'range', value: 20, min: 0, max: 100 }],
  process(c, v) { const A = hexToRgb(v.a), B = hexToRgb(v.b), k = 1 + v.ct / 50; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const t = clamp(((luma(d[i], d[i + 1], d[i + 2]) / 255) - 0.5) * k + 0.5, 0, 1); d[i] = A[0] + (B[0] - A[0]) * t; d[i + 1] = A[1] + (B[1] - A[1]) * t; d[i + 2] = A[2] + (B[2] - A[2]) * t; } }); } });

imgTool({ name: 'Tint Image', desc: 'Wash an image with any colour', icon: 'palette', pop: 42, suffix: '-tinted',
  options: [{ id: 'col', label: 'Colour', type: 'color', value: '#3a7bd5' }, { id: 'amt', label: 'Strength %', type: 'range', value: 50, min: 0, max: 100 }],
  process(c, v) { const C = hexToRgb(v.col), t = v.amt / 100; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const L = luma(d[i], d[i + 1], d[i + 2]) / 255 * 1.15; for (let k = 0; k < 3; k++) d[i + k] = c255(d[i + k] * (1 - t) + C[k] * L * t); } }); } });

imgTool({ name: 'Posterize Image', desc: 'Reduce each colour channel to a few flat levels', icon: 'palette', pop: 37, suffix: '-posterized',
  options: [{ id: 'lv', label: 'Levels per channel', type: 'range', value: 4, min: 2, max: 16 }],
  process(c, v) { const L = v.lv - 1; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = Math.round(Math.round(d[i + k] / 255 * L) * 255 / L); }); } });

imgTool({ name: 'Replace Color in Image', desc: 'Swap one colour for another; click the image to pick it', icon: 'palette', pop: 44, suffix: '-recolored',
  hint: 'Click the original image to pick the colour to replace.',
  options: [{ id: 'from', label: 'Replace', type: 'color', value: '#ff0000' }, { id: 'to', label: 'With', type: 'color', value: '#2b6cff' }, { id: 'tol', label: 'Tolerance %', type: 'range', value: 20, min: 0, max: 100 }, { id: 'soft', label: 'Softness %', type: 'range', value: 10, min: 0, max: 50 }, { id: 'shade', label: 'Keep shading', type: 'check', value: true }],
  setup(api) { api.$('#imA').classList.add('pick'); api.$('#imA').addEventListener('click', e => { if (!api.item || e.target.tagName !== 'CANVAS') return; const p = api.pick(e); api.set({ from: rgbToHex(p[0], p[1], p[2]) }); api.rerender(0); }); },
  process(c, v) {
    const F = hexToRgb(v.from), D = hexToRgb(v.to), tol = v.tol / 100 * 441.7, soft = Math.max(1e-6, v.soft / 100 * 441.7); let n = 0;
    pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const dist = Math.hypot(d[i] - F[0], d[i + 1] - F[1], d[i + 2] - F[2]); const wgt = dist <= tol ? 1 : dist >= tol + soft ? 0 : 1 - (dist - tol) / soft; if (!wgt) continue; n++; for (let k = 0; k < 3; k++) { const nv = v.shade ? D[k] + (d[i + k] - F[k]) : D[k]; d[i + k] = c255(d[i + k] + (nv - d[i + k]) * wgt); } } });
    return { canvas: c, note: `Changed ${n.toLocaleString()} pixels (${(n / (c.width * c.height) * 100).toFixed(1)}%)` };
  } });

/* ---------- transparency ---------- */
imgTool({ name: 'Remove Background Color', desc: 'Make a solid background (white, green screen…) transparent', icon: 'eraser', pop: 5, suffix: '-transparent', fmts: ['png', 'webp'], defFmt: 'png',
  hint: 'Click the original image to pick the background colour. Works best on plain, solid backgrounds such as logos and product shots.',
  options: [
    { id: 'col', label: 'Background colour', type: 'color', value: '#ffffff' }, { id: 'tol', label: 'Tolerance %', type: 'range', value: 12, min: 0, max: 100 }, { id: 'soft', label: 'Edge softness %', type: 'range', value: 6, min: 0, max: 40 },
    { id: 'mode', label: 'Remove', type: 'select', options: [['edge', 'Only background touching the edges'], ['all', 'This colour everywhere']], value: 'edge' },
  ],
  onLoad(api, it) { const d = ctx2(it.canvas).getImageData(0, 0, 1, 1).data; api.set({ col: rgbToHex(d[0], d[1], d[2]) }); },
  setup(api) { api.$('#imA').classList.add('pick'); api.$('#imA').addEventListener('click', e => { if (!api.item || e.target.tagName !== 'CANVAS') return; const p = api.pick(e); api.set({ col: rgbToHex(p[0], p[1], p[2]) }); api.rerender(0); }); },
  process(c, v) {
    const C = hexToRgb(v.col), tol = v.tol / 100 * 441.7, soft = v.soft / 100 * 441.7, lim = tol + soft;
    return pixels(c, (d, w, h) => {
      const n = w * h, dist = new Float32Array(n); for (let i = 0; i < n; i++) dist[i] = Math.hypot(d[i * 4] - C[0], d[i * 4 + 1] - C[1], d[i * 4 + 2] - C[2]);
      let mask;
      if (v.mode === 'edge') {
        mask = new Uint8Array(n); const st = []; const push = i => { if (!mask[i] && dist[i] <= lim) { mask[i] = 1; st.push(i); } };
        for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
        while (st.length) { const i = st.pop(), x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
      }
      for (let i = 0; i < n; i++) { if (mask && !mask[i]) continue; const dd = dist[i]; if (dd > lim) continue; const a = dd <= tol ? 0 : (dd - tol) / (soft || 1); d[i * 4 + 3] = Math.round(d[i * 4 + 3] * a); }
    });
  } });

imgTool({ name: 'Change Image Opacity', desc: 'Make a whole image partly see-through', icon: 'contrast', pop: 43, suffix: '-opacity', fmts: ['png', 'webp'], defFmt: 'png',
  options: [{ id: 'op', label: 'Opacity %', type: 'range', value: 50, min: 0, max: 100 }],
  process(c, v) { return pixels(c, d => { for (let i = 3; i < d.length; i += 4) d[i] = Math.round(d[i] * v.op / 100); }); } });

imgTool({ name: 'Fill Transparent Background', desc: 'Put a solid colour behind transparent areas', icon: 'palette', pop: 45, suffix: '-filled',
  options: [{ id: 'bg', label: 'Colour', type: 'color', value: '#ffffff' }],
  process(c, v) { return flatten(c, v.bg); } });

/* ---------- blur / sharpen / effects ---------- */
imgTool({ name: 'Blur Image', desc: 'Soften a whole image with an adjustable blur', icon: 'image', pop: 18, suffix: '-blurred',
  options: [{ id: 'r', label: 'Blur radius', type: 'range', value: 6, min: 0, max: 60 }],
  process(c, v) { return blurCanvas(c, v.r * Math.max(1, Math.max(c.width, c.height) / 1500) / 2); } });

imgTool({ name: 'Sharpen Image', desc: 'Crisp up soft or slightly blurry photos', icon: 'image', pop: 29, suffix: '-sharpened',
  options: [{ id: 'amt', label: 'Amount', type: 'range', value: 60, min: 0, max: 300 }, { id: 'r', label: 'Radius', type: 'range', value: 2, min: 1, max: 10 }],
  process(c, v) {
    const src = getData(c), bl = blurData(new Uint8ClampedArray(src.data), c.width, c.height, v.r * 0.7), a = v.amt / 100, d = src.data;
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = c255(d[i + k] + (d[i + k] - bl[i + k]) * a);
    ctx2(c).putImageData(src, 0, 0); return c;
  } });

imgTool({ name: 'Pixelate Image', desc: 'Turn a picture into big blocks or retro pixel art', icon: 'grid', pop: 19, suffix: '-pixelated',
  options: [{ id: 'b', label: 'Block size px', type: 'range', value: 12, min: 2, max: 100 }, { id: 'cols', label: 'Limit colours (0 = off)', type: 'number', value: 0, min: 0, max: 256 }],
  process(c, v) {
    const w = c.width, h = c.height, b = v.b, sw = Math.max(1, Math.round(w / b)), sh = Math.max(1, Math.round(h / b));
    let small = resize(c, sw, sh); if (v.cols >= 2) small = reduceColors(small, v.cols, false);
    const o = canvas(w, h), x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, w, h); return o;
  } });

imgTool({ name: 'Pencil Sketch Effect', desc: 'Turn a photo into a pencil drawing', icon: 'palette', pop: 34, suffix: '-sketch',
  options: [{ id: 'r', label: 'Line width', type: 'range', value: 8, min: 1, max: 30 }, { id: 'dk', label: 'Darkness', type: 'range', value: 40, min: 0, max: 100 }, { id: 'col', label: 'Coloured pencil', type: 'check', value: false }],
  process(c, v) {
    return pixels(c, (d, w, h) => {
      const g = lumaArr(d), inv = new Float32Array(g.length); for (let i = 0; i < g.length; i++) inv[i] = 255 - g[i];
      blurChannel(inv, w, h, v.r * Math.max(1, Math.max(w, h) / 1500) / 2); const gm = 1 + v.dk / 25;
      for (let i = 0; i < g.length; i++) { let s = Math.min(255, g[i] * 255 / Math.max(1, 255 - inv[i])); s = 255 * Math.pow(s / 255, gm);
        if (v.col) for (let k = 0; k < 3; k++) d[i * 4 + k] = c255(255 - (255 - d[i * 4 + k] * 0.9) * (1 - s / 255)); else d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = s; }
    });
  } });

imgTool({ name: 'Edge Detection', desc: 'Find outlines in an image (Sobel filter)', icon: 'image', pop: 38, suffix: '-edges',
  options: [{ id: 'style', label: 'Style', type: 'select', options: [['dark', 'Dark lines on white'], ['light', 'Light lines on black']], value: 'dark' }, { id: 's', label: 'Strength', type: 'range', value: 100, min: 20, max: 400 }],
  process(c, v) {
    return pixels(c, (d, w, h) => { const g = lumaArr(d), gx = conv3(g, w, h, [-1, 0, 1, -2, 0, 2, -1, 0, 1]), gy = conv3(g, w, h, [-1, -2, -1, 0, 0, 0, 1, 2, 1]), k = v.s / 100;
      for (let i = 0; i < g.length; i++) { const m = c255(Math.hypot(gx[i], gy[i]) * k), o = v.style === 'dark' ? 255 - m : m; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = o; } });
  } });

imgTool({ name: 'Emboss Image', desc: 'Raised, stamped-metal look', icon: 'image', pop: 39, suffix: '-emboss',
  options: [{ id: 's', label: 'Strength', type: 'range', value: 100, min: 10, max: 400 }, { id: 'gray', label: 'Gray', type: 'check', value: true }],
  process(c, v) {
    const K = [-2, -1, 0, -1, 0, 1, 0, 1, 2], k = v.s / 100;
    return pixels(c, (d, w, h) => {
      if (v.gray) { const e = conv3(lumaArr(d), w, h, K); for (let i = 0; i < e.length; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = c255(128 + e[i] * k / 2); }
      else for (let ch = 0; ch < 3; ch++) { const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + ch]; const e = conv3(a, w, h, K); for (let i = 0; i < a.length; i++) d[i * 4 + ch] = c255(a[i] + e[i] * k / 2); }
    });
  } });

imgTool({ name: 'Vignette Effect', desc: 'Darken (or lighten) the edges of a photo', icon: 'image', pop: 36, suffix: '-vignette',
  options: [{ id: 'amt', label: 'Strength %', type: 'range', value: 60, min: 0, max: 100 }, { id: 'size', label: 'Clear centre %', type: 'range', value: 45, min: 0, max: 95 }, { id: 'col', label: 'Colour', type: 'color', value: '#000000' }],
  process(c, v) {
    const x = c.getContext('2d'), w = c.width, h = c.height, R = Math.hypot(w, h) / 2, [r, g, b] = hexToRgb(v.col), gr = x.createRadialGradient(w / 2, h / 2, R * v.size / 100, w / 2, h / 2, R);
    gr.addColorStop(0, `rgba(${r},${g},${b},0)`); gr.addColorStop(1, `rgba(${r},${g},${b},${v.amt / 100})`);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = gr; x.fillRect(0, 0, w, h); return c;
  } });

imgTool({ name: 'Glitch Effect', desc: 'RGB split and sliced, broken-screen distortion', icon: 'image', pop: 40, suffix: '-glitch',
  options: [{ id: 'sh', label: 'Colour shift px', type: 'range', value: 8, min: 0, max: 60 }, { id: 'sl', label: 'Slices', type: 'range', value: 10, min: 0, max: 40 }, { id: 'seed', label: 'Variation', type: 'number', value: 1, min: 1, max: 9999 }],
  process(c, v) {
    const w = c.width, h = c.height, src = getData(c).data, out = ctx2(c).createImageData(w, h), d = out.data, s = Math.round(v.sh * Math.max(1, w / 1200)), rnd = rng(v.seed | 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d[i] = src[(y * w + clamp(x - s, 0, w - 1)) * 4]; d[i + 1] = src[i + 1]; d[i + 2] = src[(y * w + clamp(x + s, 0, w - 1)) * 4 + 2]; d[i + 3] = src[i + 3]; }
    for (let k = 0; k < v.sl; k++) { const y0 = Math.floor(rnd() * h), sh = Math.max(1, Math.floor(rnd() * h / 14)), dx = Math.round((rnd() - 0.5) * w / 6); const row = new Uint8ClampedArray(w * 4);
      for (let y = y0; y < Math.min(h, y0 + sh); y++) { row.set(d.subarray(y * w * 4, (y + 1) * w * 4)); for (let x = 0; x < w; x++) { const sx = ((x - dx) % w + w) % w; d.set(row.subarray(sx * 4, sx * 4 + 4), (y * w + x) * 4); } } }
    ctx2(c).putImageData(out, 0, 0); return c;
  } });

imgTool({ name: 'Add Noise to Image', desc: 'Film grain or digital noise', icon: 'image', pop: 41, suffix: '-grain',
  options: [{ id: 'amt', label: 'Amount', type: 'range', value: 25, min: 0, max: 100 }, { id: 'mono', label: 'Monochrome grain', type: 'check', value: true }],
  process(c, v) { const rnd = rng(12345), a = v.amt * 1.6; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { if (v.mono) { const n = (rnd() + rnd() - 1) * a; d[i] = c255(d[i] + n); d[i + 1] = c255(d[i + 1] + n); d[i + 2] = c255(d[i + 2] + n); } else for (let k = 0; k < 3; k++) d[i + k] = c255(d[i + k] + (rnd() + rnd() - 1) * a); } }); } });

/* ---------- frames, shapes, text ---------- */
imgTool({ name: 'Round Image Corners', desc: 'Rounded corners or an oval shape with a transparent background', icon: 'image', pop: 20, suffix: '-rounded', fmts: ['png', 'webp'], defFmt: 'png',
  options: [{ id: 'r', label: 'Corner radius', type: 'range', value: 12, min: 0, max: 50 }, { id: 'unit', label: 'Radius unit', type: 'select', options: [['pct', '% of shorter side'], ['px', 'Pixels']], value: 'pct' }, { id: 'oval', label: 'Oval / ellipse', type: 'check', value: false }],
  process(c, v) {
    const o = canvas(c.width, c.height), x = o.getContext('2d');
    if (v.oval) { x.beginPath(); x.ellipse(c.width / 2, c.height / 2, c.width / 2, c.height / 2, 0, 0, Math.PI * 2); }
    else roundRect(x, 0, 0, c.width, c.height, v.unit === 'px' ? v.r * 4 : Math.min(c.width, c.height) * v.r / 100);
    x.clip(); x.drawImage(c, 0, 0); return o;
  } });

imgTool({ name: 'Circle Crop', desc: 'Round profile pictures with an optional ring', icon: 'image', pop: 21, suffix: '-circle', fmts: ['png', 'webp'], defFmt: 'png',
  options: [{ id: 'size', label: 'Size px (0 = keep)', type: 'number', value: 0, min: 0, width: 90 }, { id: 'ring', label: 'Ring width %', type: 'range', value: 0, min: 0, max: 15 }, { id: 'rc', label: 'Ring colour', type: 'color', value: '#ffffff' }],
  process(c, v) {
    const side = Math.min(c.width, c.height), S = v.size > 0 ? v.size : side, o = canvas(S, S), x = o.getContext('2d');
    x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.save(); x.clip(); x.imageSmoothingQuality = 'high';
    x.drawImage(resize(fitInto(c, side, side, 'cover'), S, S), 0, 0); x.restore();
    if (v.ring > 0) { const lw = S * v.ring / 100; x.lineWidth = lw; x.strokeStyle = v.rc; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - lw / 2, 0, Math.PI * 2); x.stroke(); }
    return o;
  } });

imgTool({ name: 'Add Border to Image', desc: 'Frame an image with a coloured border', icon: 'image', pop: 22, suffix: '-border',
  options: [{ id: 'bw', label: 'Border width %', type: 'range', value: 4, min: 0, max: 30 }, { id: 'col', label: 'Colour', type: 'color', value: '#ffffff' }, { id: 'r', label: 'Outer corner radius %', type: 'range', value: 0, min: 0, max: 50 }],
  process(c, v) {
    const b = Math.round(Math.max(c.width, c.height) * v.bw / 100), o = canvas(c.width + 2 * b, c.height + 2 * b), x = o.getContext('2d');
    if (v.r) { roundRect(x, 0, 0, o.width, o.height, Math.min(o.width, o.height) * v.r / 100); x.clip(); }
    x.fillStyle = v.col; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, b, b); return o;
  } });

const POS9 = [['tl', 'Top left'], ['tc', 'Top centre'], ['tr', 'Top right'], ['ml', 'Middle left'], ['mc', 'Centre'], ['mr', 'Middle right'], ['bl', 'Bottom left'], ['bc', 'Bottom centre'], ['br', 'Bottom right'], ['tile', 'Tiled across image']];
imgTool({ name: 'Add Watermark to Image', desc: 'Stamp text on photos, in a corner or tiled', icon: 'text', pop: 9, suffix: '-watermarked', zipName: 'watermarked',
  options: [{ id: 't', label: 'Text', type: 'text', value: '© Your Name', wide: true }, { id: 'pos', label: 'Position', type: 'select', options: POS9, value: 'br' }, { id: 'size', label: 'Size %', type: 'range', value: 5, min: 1, max: 30 }, { id: 'col', label: 'Colour', type: 'color', value: '#ffffff' }, { id: 'op', label: 'Opacity %', type: 'range', value: 60, min: 5, max: 100 }, { id: 'ang', label: 'Angle °', type: 'range', value: -30, min: -90, max: 90, show: v => v.pos === 'tile' }, { id: 'shadow', label: 'Shadow', type: 'check', value: true }],
  process(c, v) {
    const x = c.getContext('2d'), w = c.width, h = c.height, fs = Math.max(8, Math.min(w, h) * v.size / 100), m = fs * 0.8;
    x.font = `700 ${fs}px Inter, Arial, sans-serif`; x.fillStyle = v.col; x.globalAlpha = v.op / 100;
    if (v.shadow) { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = fs / 6; x.shadowOffsetY = fs / 20; }
    const tw = x.measureText(v.t).width;
    if (v.pos === 'tile') { x.translate(w / 2, h / 2); x.rotate(v.ang * Math.PI / 180); x.textAlign = 'center'; x.textBaseline = 'middle'; const R = Math.hypot(w, h) / 2, gx = tw + fs * 2.5, gy = fs * 3.5; for (let y = -R, row = 0; y <= R; y += gy, row++) for (let X = -R - (row % 2) * gx / 2; X <= R + gx; X += gx) x.fillText(v.t, X, y); }
    else { const [vy, hx] = v.pos; x.textAlign = hx === 'l' ? 'left' : hx === 'r' ? 'right' : 'center'; x.textBaseline = vy === 't' ? 'top' : vy === 'b' ? 'bottom' : 'middle'; x.fillText(v.t, hx === 'l' ? m : hx === 'r' ? w - m : w / 2, vy === 't' ? m : vy === 'b' ? h - m : h / 2); }
    return c;
  } });

function wrapLines(x, text, maxW) { const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const word of para.split(/\s+/).filter(Boolean)) { const t = line ? line + ' ' + word : word; if (x.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; }
imgTool({ name: 'Meme Generator', desc: 'Classic top and bottom caption memes from your own picture', icon: 'text', pop: 10, suffix: '-meme', multiple: false,
  options: [{ id: 'top', label: 'Top text', type: 'text', value: 'WHEN THE CODE WORKS', wide: true }, { id: 'bot', label: 'Bottom text', type: 'text', value: 'ON THE FIRST TRY', wide: true }, { id: 'size', label: 'Text size %', type: 'range', value: 10, min: 3, max: 25 }, { id: 'col', label: 'Text colour', type: 'color', value: '#ffffff' }, { id: 'upper', label: 'ALL CAPS', type: 'check', value: true }],
  process(c, v) {
    const x = c.getContext('2d'), w = c.width, h = c.height, fs = Math.max(10, w * v.size / 100), m = fs * 0.3, lh = fs * 1.08;
    x.font = `900 ${fs}px Impact, Haettenschweiler, 'Arial Narrow Bold', 'Arial Black', sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = Math.max(2, fs / 7); x.strokeStyle = '#000'; x.fillStyle = v.col;
    const draw = (t, top) => { if (!t.trim()) return; const lines = wrapLines(x, v.upper ? t.toUpperCase() : t, w * 0.94); lines.forEach((l, i) => { const y = top ? m + i * lh : h - m - (lines.length - 1 - i) * lh; x.textBaseline = top ? 'top' : 'bottom'; x.strokeText(l, w / 2, y); x.fillText(l, w / 2, y); }); };
    draw(v.top, true); draw(v.bot, false); return c;
  } });

const GRADS = { sunset: ['#ff9a8b', '#ff6a88', '#ff99ac'], ocean: ['#2e3192', '#1bffff'], mint: ['#d4fc79', '#96e6a1'], grape: ['#7f00ff', '#e100ff'], peach: ['#ffecd2', '#fcb69f'], night: ['#0f2027', '#203a43', '#2c5364'], candy: ['#f093fb', '#f5576c'], sky: ['#a1c4fd', '#c2e9fb'] };
imgTool({ name: 'Screenshot Beautifier', desc: 'Put screenshots on a gradient with padding, shadow and a window frame', icon: 'image', pop: 33, suffix: '-pretty', fmts: ['png', 'jpg', 'webp'], defFmt: 'png',
  options: [{ id: 'bgk', label: 'Background', type: 'select', options: [...Object.keys(GRADS).map(k => [k, k[0].toUpperCase() + k.slice(1)]), ['solid', 'Solid colour'], ['none', 'Transparent']], value: 'sunset' }, { id: 'bg', label: 'Colour', type: 'color', value: '#e9e4ff', show: v => v.bgk === 'solid' }, { id: 'pad', label: 'Padding %', type: 'range', value: 8, min: 0, max: 30 }, { id: 'r', label: 'Corner radius', type: 'range', value: 12, min: 0, max: 40 }, { id: 'frame', label: 'Window frame', type: 'select', options: [['none', 'None'], ['light', 'Light window'], ['dark', 'Dark window']], value: 'light' }, { id: 'shadow', label: 'Shadow', type: 'check', value: true }],
  process(c, v) {
    const s = Math.max(1, c.width / 1200), bar = v.frame === 'none' ? 0 : Math.round(30 * s), pad = Math.round(Math.max(c.width, c.height) * v.pad / 100), W = c.width + pad * 2, H = c.height + bar + pad * 2, o = canvas(W, H), x = o.getContext('2d'), r = v.r * s;
    if (v.bgk === 'solid') { x.fillStyle = v.bg; x.fillRect(0, 0, W, H); } else if (v.bgk !== 'none') { const g = x.createLinearGradient(0, 0, W, H), cs = GRADS[v.bgk]; cs.forEach((col, i) => g.addColorStop(i / (cs.length - 1), col)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    x.save(); if (v.shadow) { x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40 * s; x.shadowOffsetY = 16 * s; }
    roundRect(x, pad, pad, c.width, c.height + bar, r); x.fillStyle = v.frame === 'dark' ? '#1f1f24' : '#ffffff'; x.fill(); x.restore();
    x.save(); roundRect(x, pad, pad, c.width, c.height + bar, r); x.clip();
    if (bar) { x.fillStyle = v.frame === 'dark' ? '#2b2b31' : '#ececf0'; x.fillRect(pad, pad, c.width, bar); ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(pad + bar * 0.6 + i * bar * 0.65, pad + bar / 2, bar * 0.2, 0, Math.PI * 2); x.fill(); }); }
    x.drawImage(c, pad, pad + bar); x.restore(); return o;
  } });

/* ---------- custom tools ---------- */
const fileCard = it => `${U.esc(it.name)} · ${it.canvas.width}×${it.canvas.height} · ${U.fmtBytes(it.file.size)}`;

T({ name: 'Image Color Picker', desc: 'Click anywhere on an image to get HEX, RGB and HSL colours', icon: 'palette', pop: 12,
  render(el) {
    el.innerHTML = `<div id="cpIn"></div><div class="note" id="cpN"></div><div class="cp-wrap" id="cpW" hidden><div class="imbox pick" id="cpBox"></div><div class="stack"><canvas id="cpLoupe" width="132" height="132" class="loupe"></canvas><div class="cp-now" id="cpNow"></div><div class="pane-h"><span>PICKED (click image)</span><button class="btn sm" id="cpClr">Clear</button></div><div id="cpList" class="cp-list"></div></div></div>`;
    const $ = s => el.querySelector(s); let it = null; const picks = [];
    const fmt = p => { const hex = rgbToHex(p[0], p[1], p[2]), [h, s, l] = rgbToHsl(p[0], p[1], p[2]); return { hex, rgb: `rgb(${p[0]}, ${p[1]}, ${p[2]})`, hsl: `hsl(${h}, ${s}%, ${l}%)` }; };
    const row = p => { const f = fmt(p); return `<div class="cp-row"><i style="background:${f.hex}"></i>${['hex', 'rgb', 'hsl'].map(k => `<button class="copyable" data-copy="${f[k]}">${f[k]}</button>`).join('')}</div>`; };
    const at = e => { const cv = it.canvas, r = cv.getBoundingClientRect(), x = clamp(Math.floor((e.clientX - r.left) * cv.width / r.width), 0, cv.width - 1), y = clamp(Math.floor((e.clientY - r.top) * cv.height / r.height), 0, cv.height - 1); return [x, y]; };
    const loupe = (x, y) => { const L = $('#cpLoupe'), lx = L.getContext('2d'); lx.imageSmoothingEnabled = false; lx.clearRect(0, 0, 132, 132); lx.drawImage(it.canvas, x - 5, y - 5, 11, 11, 0, 0, 132, 132); lx.strokeStyle = '#fff'; lx.lineWidth = 2; lx.strokeRect(60, 60, 12, 12); lx.strokeStyle = '#000'; lx.lineWidth = 1; lx.strokeRect(59, 59, 14, 14); };
    drop($('#cpIn'), { onFiles: async fs => { const g = await loadAll(fs.slice(0, 1), (m) => { $('#cpN').className = 'note err'; $('#cpN').textContent = m; }); if (!g.length) return; it = g[0]; $('#cpIn .drop').firstChild.textContent = fileCard(it) + ' (click to change)'; it.canvas.removeAttribute('style'); $('#cpBox').replaceChildren(it.canvas); $('#cpW').hidden = false; $('#cpN').textContent = '';
      const d = ctx2(it.canvas).getImageData(0, 0, 1, 1).data; $('#cpNow').innerHTML = row([d[0], d[1], d[2]]); } });
    $('#cpBox').addEventListener('mousemove', e => { if (!it || e.target.tagName !== 'CANVAS') return; const [x, y] = at(e), d = ctx2(it.canvas).getImageData(x, y, 1, 1).data; loupe(x, y); $('#cpNow').innerHTML = row([d[0], d[1], d[2]]) + `<div class="note" style="margin:4px 0 0">x ${x}, y ${y}${d[3] < 255 ? ` · alpha ${Math.round(d[3] / 2.55)}%` : ''}</div>`; });
    $('#cpBox').addEventListener('click', e => { if (!it || e.target.tagName !== 'CANVAS') return; const [x, y] = at(e), d = ctx2(it.canvas).getImageData(x, y, 1, 1).data; picks.unshift([d[0], d[1], d[2]]); if (picks.length > 30) picks.pop(); $('#cpList').innerHTML = picks.map(row).join(''); U.copy(rgbToHex(d[0], d[1], d[2])); });
    el.addEventListener('click', e => { const b = e.target.closest('button.copyable'); if (b) U.copy(b.dataset.copy); });
    $('#cpClr').onclick = () => { picks.length = 0; $('#cpList').innerHTML = ''; };
  } });

T({ name: 'Color Palette from Image', desc: 'Extract the main colours of a photo as HEX codes', icon: 'palette', pop: 13,
  render(el) {
    el.innerHTML = `<div id="paIn"></div><div class="opts" style="margin-top:14px"><label class="field"><span>COLOURS</span><input class="inp" type="number" id="paN" value="8" min="2" max="24" style="width:80px"></label><button class="btn sm" id="paCss" disabled>Copy CSS variables</button><button class="btn sm" id="paHex" disabled>Copy HEX list</button><button class="btn sm" id="paPng" disabled>Download palette PNG</button></div><div class="panes"><div class="imbox" id="paImg"></div><div class="swatches" id="paSw"></div></div>`;
    const $ = s => el.querySelector(s); let it = null, cols = [];
    const run = () => {
      if (!it) return; const n = clamp(+$('#paN').value || 8, 2, 24), sm = resize(it.canvas, ...((s) => [it.canvas.width * s, it.canvas.height * s])(Math.min(1, 250 / Math.max(it.canvas.width, it.canvas.height)))), d = getData(sm).data;
      const q = quantize(d, n, true), m = mapPixels(d, sm.width, sm.height, q, { binaryAlpha: true }), cnt = new Array(q.pal.length).fill(0); m.forEach(i => cnt[i]++);
      const total = m.length - (q.transIdx >= 0 ? cnt[q.transIdx] : 0);
      cols = q.pal.map((p, i) => ({ hex: rgbToHex(p[0], p[1], p[2]), p, share: cnt[i] / (total || 1), i })).filter(c => c.i !== q.transIdx && cnt[c.i] > 0).sort((a, b) => b.share - a.share);
      $('#paSw').innerHTML = cols.map(c => { const [h, s, l] = rgbToHsl(...c.p); return `<button class="swatch" data-copy="${c.hex}"><i style="background:${c.hex}"></i><b>${c.hex}</b><span>rgb(${c.p.slice(0, 3).join(', ')})<br>hsl(${h}, ${s}%, ${l}%)<br>${(c.share * 100).toFixed(1)}%</span></button>`; }).join('');
      ['#paCss', '#paHex', '#paPng'].forEach(s => $(s).disabled = !cols.length);
    };
    drop($('#paIn'), { onFiles: async fs => { const g = await loadAll(fs.slice(0, 1), m => toast(m)); if (!g.length) return; it = g[0]; $('#paIn .drop').firstChild.textContent = fileCard(it) + ' (click to change)'; it.canvas.removeAttribute('style'); $('#paImg').replaceChildren(it.canvas); run(); } });
    $('#paN').oninput = run;
    $('#paSw').onclick = e => { const b = e.target.closest('[data-copy]'); if (b) U.copy(b.dataset.copy); };
    $('#paCss').onclick = () => U.copy(':root {\n' + cols.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n') + '\n}');
    $('#paHex').onclick = () => U.copy(cols.map(c => c.hex).join('\n'));
    $('#paPng').onclick = async () => { const S = 120, o = canvas(S * cols.length, S * 1.4), x = o.getContext('2d'); cols.forEach((c, i) => { x.fillStyle = c.hex; x.fillRect(i * S, 0, S, S); x.fillStyle = '#fff'; x.fillRect(i * S, S, S, S * 0.4); x.fillStyle = '#111'; x.font = '600 18px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(c.hex.toUpperCase(), i * S + S / 2, S * 1.27); }); U.download('palette.png', await U.canvasBlob(o)); };
  } });

T({ name: 'Image Info', desc: 'Size, dimensions, transparency, DPI, colours and a histogram', icon: 'image', pop: 28,
  render(el) {
    el.innerHTML = `<div id="iiIn"></div><div class="panes" style="margin-top:14px" id="iiW" hidden><div class="stack"><div class="imbox" id="iiImg"></div><canvas id="iiH" width="512" height="160" class="hist"></canvas><div class="note">Histogram: red, green and blue levels from dark (left) to bright (right).</div></div><div id="iiT"></div></div>`;
    const $ = s => el.querySelector(s);
    drop($('#iiIn'), { onFiles: async fs => {
      const f = fs[0], g = await loadAll([f], m => toast(m)); if (!g.length) return; const it = g[0], c = it.canvas, w = c.width, h = c.height, d = getData(c).data, bytes = await U.readFile(f, 'buffer');
      $('#iiIn .drop').firstChild.textContent = f.name + ' (click to change)'; $('#iiW').hidden = false; c.removeAttribute('style'); $('#iiImg').replaceChildren(c);
      const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]; let sr = 0, sg = 0, sb = 0, n = 0, trans = 0, semi = 0; const uniq = new Set(); const step = Math.max(1, Math.floor(w * h / 400000));
      for (let i = 0; i < w * h; i++) { const p = i * 4; if (d[p + 3] < 255) { if (d[p + 3] === 0) trans++; else semi++; } if (d[p + 3] === 0) continue; hist[0][d[p]]++; hist[1][d[p + 1]]++; hist[2][d[p + 2]]++; sr += d[p]; sg += d[p + 1]; sb += d[p + 2]; n++; if (i % step === 0) uniq.add((d[p] << 16) | (d[p + 1] << 8) | d[p + 2]); }
      const gcd = (a, b) => b ? gcd(b, a % b) : a, gd = gcd(w, h), avg = n ? rgbToHex(sr / n, sg / n, sb / n) : '—', dpi = readDpi(bytes);
      const hc = $('#iiH'), hx = hc.getContext('2d'), mx = Math.max(...hist.flatMap(a => [...a]).slice(0)); hx.clearRect(0, 0, 512, 160); hx.globalCompositeOperation = 'lighter';
      ['#ff3b30', '#34c759', '#0a84ff'].forEach((col, k) => { hx.fillStyle = col; for (let i = 0; i < 256; i++) { const v = Math.sqrt(hist[k][i] / (mx || 1)) * 156; hx.fillRect(i * 2, 160 - v, 2, v); } });
      const type = f.type || (it.svg ? 'image/svg+xml' : 'unknown');
      $('#iiT').innerHTML = U.table(['Property', 'Value'], [
        ['File name', f.name], ['File type', type], ['File size', `${U.fmtBytes(f.size)} (${f.size.toLocaleString()} bytes)`], ['Dimensions', `${w} × ${h} px`], ['Megapixels', (w * h / 1e6).toFixed(2) + ' MP'],
        ['Aspect ratio', `${w / gd}:${h / gd} (${(w / h).toFixed(3)})`], ['Orientation', w > h ? 'Landscape' : w < h ? 'Portrait' : 'Square'], ['DPI (stored)', dpi ? `${dpi} DPI` : 'Not set'],
        ['Print size at 300 DPI', `${(w / 300 * 2.54).toFixed(1)} × ${(h / 300 * 2.54).toFixed(1)} cm (${(w / 300).toFixed(2)} × ${(h / 300).toFixed(2)} in)`],
        ['Transparency', trans || semi ? `Yes: ${((trans + semi) / (w * h) * 100).toFixed(1)}% of pixels` : 'No'], ['Average colour', avg], ['Distinct colours', uniq.size.toLocaleString() + (step > 1 ? ' (sampled)' : '')],
        ['Last modified', f.lastModified ? new Date(f.lastModified).toLocaleString() : '—'],
      ]);
    } });
  } });

T({ name: 'Image to ASCII Art', desc: 'Convert a picture into text characters', icon: 'text', pop: 25,
  render(el) {
    el.innerHTML = `<div id="asIn"></div><div class="opts" style="margin-top:14px"><label class="field"><span>WIDTH (characters)</span><input class="inp" type="number" id="asW" value="100" min="10" max="400" style="width:80px"></label><label class="field"><span>CHARACTERS</span><select class="inp" id="asC"><option value=" .:-=+*#%@">Standard</option><option value=" .'\`^&quot;,:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&amp;8%B@$">Detailed</option><option value=" ░▒▓█">Blocks</option><option value=" ·•●">Dots</option><option value="01">Binary</option></select></label><label class="check"><input type="checkbox" id="asI">Light text on dark background</label><button class="btn sm" id="asCp" disabled>Copy</button><button class="btn sm" id="asDl" disabled>Download .txt</button></div><pre class="ascii card" id="asO">Choose an image to begin.</pre>`;
    const $ = s => el.querySelector(s); let it = null;
    const run = () => {
      if (!it) return; const W = clamp(+$('#asW').value || 100, 10, 400), H = Math.max(1, Math.round(W * it.canvas.height / it.canvas.width * 0.5)), sm = resize(flatten(it.canvas, $('#asI').checked ? '#000' : '#fff'), W, H), d = getData(sm).data, ch = $('#asC').value, inv = $('#asI').checked;
      let s = ''; for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, L = luma(d[i], d[i + 1], d[i + 2]) / 255, t = inv ? L : 1 - L; s += ch[Math.min(ch.length - 1, Math.floor(t * ch.length))]; } s += '\n'; }
      $('#asO').textContent = s; $('#asO').classList.toggle('inv', inv); $('#asCp').disabled = $('#asDl').disabled = false;
    };
    drop($('#asIn'), { onFiles: async fs => { const g = await loadAll(fs.slice(0, 1), m => toast(m)); if (!g.length) return; it = g[0]; $('#asIn .drop').firstChild.textContent = fileCard(it) + ' (click to change)'; run(); } });
    el.querySelectorAll('#asW,#asC,#asI').forEach(f => f.addEventListener('input', run));
    $('#asCp').onclick = () => U.copy($('#asO').textContent); $('#asDl').onclick = () => U.download(stem(it.name) + '-ascii.txt', $('#asO').textContent);
  } });

/* list of images with reorder/remove, shared by GIF maker and combiner */
function imageList(el, onChange) {
  const items = [];
  const draw = () => { el.innerHTML = items.map((it, i) => `<div class="it"><img src="${it.thumb}" alt=""><span>${i + 1}. ${U.esc(it.name)} <em>${it.canvas.width}×${it.canvas.height}</em></span><button class="btn sm" data-up="${i}" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" data-dn="${i}" ${i < items.length - 1 ? '' : 'disabled'}>↓</button><button class="btn sm" data-rm="${i}">✕</button></div>`).join(''); onChange(items); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.up) { const i = +d.up; [items[i - 1], items[i]] = [items[i], items[i - 1]]; } else if (d.dn) { const i = +d.dn; [items[i + 1], items[i]] = [items[i], items[i + 1]]; } else if (d.rm) items.splice(+d.rm, 1); draw(); };
  return { items, add(list) { list.forEach(it => { it.thumb = resize(it.canvas, ...((s) => [it.canvas.width * s, it.canvas.height * s])(Math.min(1, 96 / Math.max(it.canvas.width, it.canvas.height)))).toDataURL(); items.push(it); }); draw(); }, clear() { items.length = 0; draw(); } };
}

T({ name: 'GIF Maker', desc: 'Make an animated GIF from several images', icon: 'play', pop: 14, tags: ['IMAGE', 'GIF'],
  render(el) {
    el.innerHTML = `<div id="gfIn"></div><div class="imlist" id="gfL"></div>
      <div class="opts" style="margin-top:14px"><label class="field"><span>WIDTH PX</span><input class="inp" type="number" id="gfW" value="480" min="16" max="1600" style="width:80px"></label><label class="field"><span>DELAY PER FRAME (MS)</span><input class="inp" type="number" id="gfD" value="500" min="20" max="10000" step="10" style="width:90px"></label>
      <label class="field"><span>FIT</span><select class="inp" id="gfF"><option value="contain">Fit (add background)</option><option value="cover">Fill (crop)</option></select></label><label class="field"><span>BACKGROUND</span><input type="color" class="inp" id="gfB" value="#ffffff"></label>
      <label class="check"><input type="checkbox" id="gfT">Transparent background</label><label class="check"><input type="checkbox" id="gfLp" checked>Loop forever</label><label class="check"><input type="checkbox" id="gfDi" checked>Dither (smoother colours)</label>
      <button class="btn primary" id="gfGo" disabled>Make GIF</button><button class="btn" id="gfDl" disabled>Download GIF</button></div><div class="note" id="gfN">Add at least 2 images. Frames play in the order shown.</div><div class="imbox" id="gfOut" hidden></div>`;
    const $ = s => el.querySelector(s); let blob = null, url = null;
    const list = imageList($('#gfL'), items => { $('#gfGo').disabled = items.length < 1; });
    drop($('#gfIn'), { multiple: true, label: 'Drop images here or click to add frames', onFiles: async fs => list.add(await loadAll(fs, m => toast(m))) });
    $('#gfGo').onclick = async () => {
      const items = list.items; if (!items.length) return; $('#gfGo').disabled = true; $('#gfN').className = 'note'; $('#gfN').textContent = 'Building GIF…'; await U.delay(30);
      try {
        const W = clamp(+$('#gfW').value || 480, 16, 1600), H = Math.max(1, Math.round(W * items[0].canvas.height / items[0].canvas.width)), bg = $('#gfT').checked ? 'transparent' : $('#gfB').value, delay = Math.max(20, +$('#gfD').value || 500);
        const frames = items.map(it => ({ canvas: fitInto(it.canvas, W, H, $('#gfF').value, bg), delay }));
        blob = gifEncode(frames, W, H, { loop: $('#gfLp').checked, dither: $('#gfDi').checked });
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
        $('#gfOut').hidden = false; $('#gfOut').innerHTML = `<img src="${url}" alt="GIF preview">`; $('#gfDl').disabled = false;
        $('#gfN').textContent = `${frames.length} frames · ${W}×${H} · ${U.fmtBytes(blob.size)}`;
      } catch (e) { $('#gfN').className = 'note err'; $('#gfN').textContent = e.message; }
      $('#gfGo').disabled = false;
    };
    $('#gfDl').onclick = () => blob && U.download('animation.gif', blob);
    return () => { if (url) URL.revokeObjectURL(url); };
  } });

T({ name: 'Combine Images', desc: 'Join images side by side, stacked, or in a grid', icon: 'grid', pop: 15,
  render(el) {
    el.innerHTML = `<div id="cbIn"></div><div class="imlist" id="cbL"></div>
      <div class="opts" style="margin-top:14px"><label class="field"><span>LAYOUT</span><select class="inp" id="cbM"><option value="h">Side by side</option><option value="v">Stacked</option><option value="g">Grid</option></select></label><label class="field" id="cbCw"><span>COLUMNS</span><input class="inp" type="number" id="cbC" value="2" min="1" max="20" style="width:70px"></label>
      <label class="field"><span>GAP PX</span><input class="inp" type="number" id="cbG" value="0" min="0" max="500" style="width:70px"></label><label class="field"><span>BACKGROUND</span><input type="color" class="inp" id="cbB" value="#ffffff"></label><label class="check"><input type="checkbox" id="cbT">Transparent</label><label class="check"><input type="checkbox" id="cbS" checked>Make sizes match</label>
      <label class="field"><span>SAVE AS</span><select class="inp" id="cbF"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WebP</option></select></label><button class="btn primary" id="cbDl" disabled>Download</button></div><div class="note" id="cbN">Add 2 or more images.</div><div class="imbox" id="cbOut" hidden></div>`;
    const $ = s => el.querySelector(s); let out = null;
    const build = () => {
      const items = list.items; $('#cbCw').hidden = $('#cbM').value !== 'g'; if (!items.length) { $('#cbOut').hidden = true; $('#cbDl').disabled = true; return; }
      try {
        const m = $('#cbM').value, gap = Math.max(0, +$('#cbG').value || 0), match = $('#cbS').checked, cs = items.map(it => it.canvas); let W, H, place = [];
        if (m === 'h') { const th = match ? Math.min(...cs.map(c => c.height)) : 0; let x = 0; cs.forEach(c => { const w = match ? c.width * th / c.height : c.width, h = match ? th : c.height; place.push([c, x, 0, w, h]); x += w + gap; }); W = x - gap; H = Math.max(...place.map(p => p[4])); if (!match) place.forEach(p => p[2] = (H - p[4]) / 2); }
        else if (m === 'v') { const tw = match ? Math.min(...cs.map(c => c.width)) : 0; let y = 0; cs.forEach(c => { const w = match ? tw : c.width, h = match ? c.height * tw / c.width : c.height; place.push([c, 0, y, w, h]); y += h + gap; }); H = y - gap; W = Math.max(...place.map(p => p[3])); if (!match) place.forEach(p => p[1] = (W - p[3]) / 2); }
        else { const cols = clamp(+$('#cbC').value || 2, 1, 20), rows = Math.ceil(cs.length / cols), cw = Math.min(...cs.map(c => c.width)), ch = Math.round(cw * cs[0].height / cs[0].width); W = cols * cw + (cols - 1) * gap; H = rows * ch + (rows - 1) * gap; cs.forEach((c, i) => { const s = Math.min(cw / c.width, ch / c.height), w = c.width * s, h = c.height * s; place.push([c, (i % cols) * (cw + gap) + (cw - w) / 2, Math.floor(i / cols) * (ch + gap) + (ch - h) / 2, w, h]); }); }
        out = canvas(W, H); const x = out.getContext('2d'); if (!$('#cbT').checked) { x.fillStyle = $('#cbB').value; x.fillRect(0, 0, out.width, out.height); }
        place.forEach(([c, X, Y, w, h]) => x.drawImage(resize(c, w, h), Math.round(X), Math.round(Y)));
        $('#cbOut').hidden = false; $('#cbOut').replaceChildren(out); $('#cbDl').disabled = false; $('#cbN').className = 'note'; $('#cbN').textContent = `${items.length} images → ${out.width}×${out.height}`;
      } catch (e) { $('#cbN').className = 'note err'; $('#cbN').textContent = e.message; }
    };
    const list = imageList($('#cbL'), build);
    drop($('#cbIn'), { multiple: true, label: 'Drop images here or click to add them', onFiles: async fs => list.add(await loadAll(fs, m => toast(m))) });
    el.querySelectorAll('.opts input,.opts select').forEach(f => f.addEventListener('input', build));
    $('#cbDl').onclick = async () => { if (!out) return; const f = $('#cbF').value; try { U.download('combined.' + EXT[f], await encode(out, f, { q: 92 })); } catch (e) { toast(e.message); } };
    build();
  } });

T({ name: 'Compare Images', desc: 'Slider, side-by-side and pixel-difference views of two images', icon: 'diff', pop: 26,
  render(el) {
    el.innerHTML = `<div class="panes"><div><div class="lbl2" style="margin-bottom:6px">IMAGE A (BEFORE)</div><div id="cmA"></div></div><div><div class="lbl2" style="margin-bottom:6px">IMAGE B (AFTER)</div><div id="cmB"></div></div></div>
      <div class="opts" style="margin-top:14px"><label class="field"><span>VIEW</span><select class="inp" id="cmM"><option value="slide">Slider</option><option value="side">Side by side</option><option value="diff">Difference</option></select></label><label class="field" id="cmTw"><span>DIFFERENCE THRESHOLD</span><input class="inp" type="number" id="cmT" value="16" min="0" max="255" style="width:80px"></label></div>
      <div class="note" id="cmN">Choose two images.</div><div id="cmOut"></div>`;
    const $ = s => el.querySelector(s); const im = { A: null, B: null };
    const show = () => {
      $('#cmTw').hidden = $('#cmM').value !== 'diff'; const A = im.A, B = im.B; if (!A || !B) return;
      const w = A.canvas.width, h = A.canvas.height, b = B.canvas.width === w && B.canvas.height === h ? B.canvas : resize(B.canvas, w, h), m = $('#cmM').value;
      $('#cmN').className = 'note'; $('#cmN').textContent = B.canvas.width === w && B.canvas.height === h ? `Both images are ${w}×${h}.` : `Sizes differ (${w}×${h} vs ${B.canvas.width}×${B.canvas.height}); B is scaled to match A.`;
      if (m === 'slide') {
        const a = clone(A.canvas), bb = clone(b); a.className = 'cmp-a'; bb.className = 'cmp-b';
        $('#cmOut').innerHTML = `<div class="cmp-slider" id="cmS"></div><input type="range" class="inp" id="cmR" min="0" max="100" value="50" style="width:100%;margin-top:8px">`;
        $('#cmS').append(bb, a); const set = p => { a.style.clipPath = `inset(0 ${100 - p}% 0 0)`; }; set(50);
        $('#cmR').oninput = e => set(+e.target.value);
        $('#cmS').onpointermove = e => { if (e.buttons !== 1 && e.pointerType === 'mouse') return; const r = $('#cmS').getBoundingClientRect(), p = clamp((e.clientX - r.left) / r.width * 100, 0, 100); $('#cmR').value = p; set(p); };
      } else if (m === 'side') { $('#cmOut').innerHTML = '<div class="imcmp"><div class="imbox" id="cs1"></div><div class="imbox" id="cs2"></div></div>'; $('#cs1').append(clone(A.canvas)); $('#cs2').append(clone(b)); }
      else {
        const da = getData(A.canvas).data, db = getData(b).data, o = canvas(w, h), x = ctx2(o), id = x.createImageData(w, h), d = id.data, th = +$('#cmT').value || 0; let n = 0;
        for (let i = 0; i < da.length; i += 4) { const df = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]), Math.abs(da[i + 3] - db[i + 3])), L = luma(da[i], da[i + 1], da[i + 2]) * 0.35 + 140;
          if (df > th) { n++; d[i] = 255; d[i + 1] = 40; d[i + 2] = 80; } else { d[i] = d[i + 1] = d[i + 2] = L; } d[i + 3] = 255; }
        x.putImageData(id, 0, 0); $('#cmOut').innerHTML = '<div class="imbox" id="cd"></div>'; $('#cd').append(o);
        $('#cmN').textContent += ` ${n.toLocaleString()} pixels differ (${(n / (w * h) * 100).toFixed(2)}%), shown in red.`;
      }
    };
    ['A', 'B'].forEach(k => drop($('#cm' + k), { onFiles: async fs => { const g = await loadAll(fs.slice(0, 1), m => toast(m)); if (!g.length) return; im[k] = g[0]; $('#cm' + k + ' .drop').firstChild.textContent = fileCard(g[0]); show(); } }));
    $('#cmM').oninput = show; $('#cmT').oninput = show;
  } });

/* DPI read/write without re-encoding */
const str4 = (u, p, n) => String.fromCharCode(...u.subarray(p, p + n));
function readDpi(u) {
  if (u[0] === 0xFF && u[1] === 0xD8) { let p = 2; while (p + 4 < u.length && u[p] === 0xFF) { const m = u[p + 1], len = (u[p + 2] << 8) | u[p + 3]; if (m === 0xE0 && str4(u, p + 4, 5) === 'JFIF\0') { const unit = u[p + 11], x = (u[p + 12] << 8) | u[p + 13]; return unit === 1 ? x : unit === 2 ? Math.round(x * 2.54) : null; } if (m === 0xDA) break; p += 2 + len; } return null; }
  if (u[0] === 137 && u[1] === 80) { const v = new DataView(u.buffer, u.byteOffset); let p = 8; while (p + 8 < u.length) { const len = v.getUint32(p), t = str4(u, p + 4, 4); if (t === 'pHYs') { const x = v.getUint32(p + 8); return u[p + 16] === 1 ? Math.round(x * 0.0254) : null; } if (t === 'IDAT') break; p += 12 + len; } }
  return null;
}
function setDpi(u, dpi) {
  if (u[0] === 0xFF && u[1] === 0xD8) {
    const o = u.slice(); let p = 2, found = false;
    while (p + 4 < o.length && o[p] === 0xFF) {
      const m = o[p + 1], len = (o[p + 2] << 8) | o[p + 3];
      if (m === 0xE0 && str4(o, p + 4, 5) === 'JFIF\0') { o[p + 11] = 1; o[p + 12] = o[p + 14] = dpi >> 8; o[p + 13] = o[p + 15] = dpi & 255; found = true; }
      if (m === 0xE1 && str4(o, p + 4, 6) === 'Exif\0\0') { try { const t = p + 10, v = new DataView(o.buffer, t), le = o[t] === 0x49, ifd = v.getUint32(4, le), n = v.getUint16(ifd, le); for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12, tag = v.getUint16(e, le), type = v.getUint16(e + 2, le); if ((tag === 0x011A || tag === 0x011B) && type === 5) { const off = v.getUint32(e + 8, le); v.setUint32(off, dpi, le); v.setUint32(off + 4, 1, le); } if (tag === 0x0128 && type === 3) v.setUint16(e + 8, 2, le); } } catch {} }
      if (m === 0xDA) break; p += 2 + len;
    }
    if (found) return o;
    const app0 = Uint8Array.of(0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0), r = new Uint8Array(o.length + 18); r.set(o.subarray(0, 2)); r.set(app0, 2); r.set(o.subarray(2), 20); return r;
  }
  if (u[0] === 137 && u[1] === 80) {
    const v = new DataView(u.buffer, u.byteOffset), parts = [u.subarray(0, 8)]; let p = 8, ins = false;
    const ph = new Uint8Array(9), pv = new DataView(ph.buffer), ppm = Math.round(dpi / 0.0254); pv.setUint32(0, ppm); pv.setUint32(4, ppm); ph[8] = 1;
    while (p + 8 <= u.length) { const len = v.getUint32(p), t = str4(u, p + 4, 4), ch = u.subarray(p, p + 12 + len); if (t !== 'pHYs') parts.push(ch); if (t === 'IHDR' && !ins) { parts.push(pngChunk('pHYs', ph)); ins = true; } p += 12 + len; if (t === 'IEND') break; }
    const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; parts.forEach(b => { out.set(b, o); o += b.length; }); return out;
  }
  throw new Error('Only JPG and PNG files store a DPI value. Convert the image to one of those first.');
}
TB.img.readDpi = readDpi; TB.img.setDpi = setDpi;
Object.assign(TB.img, { tool: imgTool, loadAll, drop, clone, ctx2, pixels, getData, clamp, c255, hexToRgb, luma, lumaArr, conv3, blurCanvas, roundRect, wrapLines, GRADS, stem, flatten });
T({ name: 'Change Image DPI', desc: 'Set the DPI of a JPG or PNG for printing, without changing pixels', icon: 'image', pop: 32,
  render(el) {
    el.innerHTML = `<div id="dpIn"></div><div class="opts" style="margin-top:14px"><label class="field"><span>NEW DPI</span><input class="inp" type="number" id="dpV" value="300" min="1" max="65535" style="width:90px"></label>${[72, 96, 150, 300, 600].map(d => `<button class="btn sm" data-d="${d}">${d}</button>`).join('')}<button class="btn primary" id="dpGo" disabled>Download</button></div><div id="dpO"></div>`;
    const $ = s => el.querySelector(s); let f = null, bytes = null, it = null;
    const info = () => { if (!it) return; const d = +$('#dpV').value || 300, w = it.canvas.width, h = it.canvas.height; $('#dpO').innerHTML = U.table(['', 'Value'], [['Pixels', `${w} × ${h} (unchanged)`], ['Current DPI', readDpi(bytes) ? readDpi(bytes) + ' DPI' : 'Not set (most apps assume 72 or 96)'], [`Print size at ${d} DPI`, `${(w / d * 2.54).toFixed(2)} × ${(h / d * 2.54).toFixed(2)} cm · ${(w / d).toFixed(2)} × ${(h / d).toFixed(2)} in`]]); };
    drop($('#dpIn'), { accept: 'image/jpeg,image/png,.jpg,.jpeg,.png', label: 'Drop a JPG or PNG here or click to choose', onFiles: async fs => { f = fs[0]; bytes = await U.readFile(f, 'buffer'); if (!(bytes[0] === 0xFF && bytes[1] === 0xD8) && !(bytes[0] === 137 && bytes[1] === 80)) { $('#dpO').innerHTML = '<div class="note err">That is not a JPG or PNG file.</div>'; $('#dpGo').disabled = true; return; } const g = await loadAll([f]); it = g[0]; $('#dpIn .drop').firstChild.textContent = f.name + ' (click to change)'; $('#dpGo').disabled = !it; info(); } });
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { $('#dpV').value = b.dataset.d; info(); }); $('#dpV').oninput = info;
    $('#dpGo').onclick = () => { try { const d = clamp(Math.round(+$('#dpV').value || 300), 1, 65535), out = setDpi(bytes, d); U.download(stem(f.name) + `-${d}dpi.` + (bytes[0] === 0xFF ? 'jpg' : 'png'), new Blob([out], { type: bytes[0] === 0xFF ? 'image/jpeg' : 'image/png' })); } catch (e) { toast(e.message); } };
  } });

T({ name: 'Base64 to Image', desc: 'Paste a Base64 string or data URI and see or save the image', icon: 'image', pop: 46,
  render(el) {
    el.innerHTML = `<div class="pane-h"><span>BASE64 OR DATA URI</span><button class="btn sm" id="b6Clr">Clear</button></div><textarea class="io wrap" id="b6I" style="min-height:120px" spellcheck="false" placeholder="data:image/png;base64,iVBORw0KGgo… or just the Base64 part"></textarea><div class="row" style="margin:10px 0"><button class="btn primary" id="b6Dl" disabled>Download image</button><span class="note" id="b6N" style="margin:0"></span></div><div class="imbox" id="b6O" hidden></div>`;
    const $ = s => el.querySelector(s); let blob = null, ext = 'png';
    const sniff = b => b[0] === 0x89 && b[1] === 0x50 ? ['image/png', 'png'] : b[0] === 0xFF && b[1] === 0xD8 ? ['image/jpeg', 'jpg'] : b[0] === 0x47 && b[1] === 0x49 ? ['image/gif', 'gif'] : b[0] === 0x52 && b[8] === 0x57 ? ['image/webp', 'webp'] : b[0] === 0x42 && b[1] === 0x4D ? ['image/bmp', 'bmp'] : b[0] === 0 && b[1] === 0 && b[2] === 1 ? ['image/x-icon', 'ico'] : b[4] === 0x66 && b[5] === 0x74 && b[8] === 0x61 && b[9] === 0x76 ? ['image/avif', 'avif'] : /^\s*</.test(String.fromCharCode(...b.subarray(0, 64))) ? ['image/svg+xml', 'svg'] : null;
    const run = async () => {
      const s = $('#b6I').value.trim(); $('#b6O').hidden = true; $('#b6Dl').disabled = true; blob = null; if (!s) { $('#b6N').textContent = ''; return; }
      try {
        const m = s.match(/^data:([^;,]+)?(;base64)?,(.*)$/s); let bytes;
        if (m && !m[2]) bytes = U.enc(decodeURIComponent(m[3])); else bytes = U.unb64(m ? m[3] : s);
        const t = sniff(bytes) || (m && m[1] ? [m[1], m[1].split('/')[1] || 'bin'] : null); if (!t) throw new Error('These bytes are not a recognised image format');
        blob = new Blob([bytes], { type: t[0] }); ext = t[1];
        const url = URL.createObjectURL(blob), img = await U.loadImage(url).finally(() => setTimeout(() => URL.revokeObjectURL(url), 1000));
        $('#b6O').hidden = false; $('#b6O').replaceChildren(img); $('#b6Dl').disabled = false; $('#b6N').className = 'note'; $('#b6N').textContent = `${t[1].toUpperCase()} · ${img.naturalWidth}×${img.naturalHeight} · ${U.fmtBytes(bytes.length)}`;
      } catch (e) { $('#b6N').className = 'note err'; $('#b6N').textContent = e.message; }
    };
    $('#b6I').addEventListener('input', () => { clearTimeout(run.t); run.t = setTimeout(run, 200); });
    $('#b6Clr').onclick = () => { $('#b6I').value = ''; run(); };
    $('#b6Dl').onclick = () => blob && U.download('image.' + ext, blob);
  } });
})();
