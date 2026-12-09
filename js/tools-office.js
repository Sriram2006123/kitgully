/* Word (.docx) and PowerPoint (.pptx) to PDF, in the browser.
   Office files are ZIP packages of XML; we read them, lay the content out ourselves and draw it with pdf-lib. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'pdf', tags: ['PDF'] }, o));
const stem = n => n.replace(/\.[^.]+$/, '');
const EMU = 12700; // EMU per point

/* ---------- ZIP reading ---------- */
async function unzip(u8) {
  if (u8[0] === 0xD0 && u8[1] === 0xCF && u8[2] === 0x11 && u8[3] === 0xE0) throw new Error('This is an old-format (.doc / .ppt) or password-protected file. Open it in Word or PowerPoint and save it as .docx or .pptx, then try again.');
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let e = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This is not a valid .docx or .pptx file.');
  const n = v.getUint16(e + 10, true), files = new Map(), td = new TextDecoder(); let p = v.getUint32(e + 16, true);
  for (let k = 0; k < n && v.getUint32(p, true) === 0x02014b50; k++) {
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    files.set(td.decode(u8.subarray(p + 46, p + 46 + nl)), { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), off: v.getUint32(p + 42, true) });
    p += 46 + nl + xl + cl;
  }
  const get = async name => {
    const f = files.get(name); if (!f) return null;
    const s = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true), raw = u8.subarray(s, s + f.size);
    if (f.method === 0) return raw.slice();
    if (f.method !== 8) throw new Error('Unsupported compression inside the file');
    if (!window.DecompressionStream) throw new Error('This browser is too old to open Office files. Try a current Chrome, Edge, Firefox or Safari.');
    return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  };
  const xml = async name => { const b = await get(name); if (!b) return null; const d = new DOMParser().parseFromString(td.decode(b), 'application/xml'); return d.getElementsByTagName('parsererror').length ? null : d; };
  return { files, get, xml };
}
const resolve = (base, t) => { if (/^[a-z]+:/i.test(t)) return t; if (t.startsWith('/')) return t.slice(1); const parts = base.split('/'); parts.pop(); for (const s of t.split('/')) { if (s === '..') parts.pop(); else if (s && s !== '.') parts.push(s); } return parts.join('/'); };
async function rels(z, part) {
  const d = part.split('/'), fn = d.pop(), doc = await z.xml([...d, '_rels', fn + '.rels'].join('/')), m = {};
  if (doc) for (const r of doc.getElementsByTagName('Relationship')) { const ext = r.getAttribute('TargetMode') === 'External'; m[r.getAttribute('Id')] = { target: ext ? r.getAttribute('Target') : resolve(part, r.getAttribute('Target')), type: r.getAttribute('Type') || '', ext }; }
  return m;
}
const byType = (rl, t) => Object.values(rl).find(r => r.type.endsWith('/' + t));

/* ---------- XML helpers ---------- */
const kids = (el, name) => el ? [...el.children].filter(c => c.localName === name) : [];
const k1 = (el, name) => { if (!el) return null; for (const c of el.children) if (c.localName === name) return c; return null; };
const path = (el, ...names) => names.reduce((e, n) => k1(e, n), el);
const deep = (el, name) => el ? [...el.getElementsByTagNameNS('*', name)] : [];
const wa = (el, name) => el ? (el.getAttribute('w:' + name) ?? el.getAttribute(name)) : null;
const ra = (el, name) => el ? (el.getAttribute('r:' + name) ?? el.getAttribute(name)) : null;

/* ---------- fonts, text cleaning, images ---------- */
const MAPC = { '₹': 'Rs.', ' ': ' ', ' ': ' ', ' ': ' ', '\t': '    ', '‑': '-', '−': '-', '­': '', '​': '', '‌': '', '‍': '', '﻿': '',
  '': '•', '': '•', '': '•', '': '>', '': '>', '': '•', '': '•', '●': '•', '▪': '•', '■': '•', '◦': 'o', '‣': '>', '⁃': '-', '✓': 'v', '✔': 'v', '➢': '>', '→': '->' };
async function fontKit(pdf) {
  const { StandardFonts } = window.PDFLib, F = {}, names = { helv: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], times: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], cour: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] };
  for (const fam in names) F[fam] = await Promise.all(names[fam].map(n => pdf.embedFont(StandardFonts[n])));
  const ok = new Map(), stats = { bad: 0 };
  const family = name => { name = (name || '').toLowerCase(); return /times|georgia|cambria|garamond|book antiqua|palatino|minion|serif(?!.*sans)|baskerville|century schoolbook/.test(name) ? 'times' : /courier|consolas|mono|lucida console|menlo|source code/.test(name) ? 'cour' : 'helv'; };
  return {
    stats,
    get: (fam, b, i) => F[fam][(b ? 1 : 0) + (i ? 2 : 0)],
    family,
    clean(font, s) {
      let out = '';
      for (let c of s) {
        if (c in MAPC) { out += MAPC[c]; continue; }
        let good = ok.get(c); if (good === undefined) { try { font.widthOfTextAtSize(c, 10); good = true; } catch { good = false; } ok.set(c, good); }
        if (good) out += c; else { out += '?'; stats.bad++; }
      }
      return out;
    },
  };
}
async function embedImage(pdf, bytes, cache, key, crop) {
  if (!bytes) return null;
  const ck = key + (crop ? JSON.stringify(crop) : ''); if (cache.has(ck)) return cache.get(ck);
  let img = null;
  try {
    const png = bytes[0] === 0x89 && bytes[1] === 0x50, jpg = bytes[0] === 0xFF && bytes[1] === 0xD8;
    if (!crop && png) img = await pdf.embedPng(bytes);
    else if (!crop && jpg) img = await pdf.embedJpg(bytes);
    else {
      const bm = await createImageBitmap(new Blob([bytes])), sx = (crop ? crop.l : 0) * bm.width, sy = (crop ? crop.t : 0) * bm.height, sw = Math.max(1, bm.width * (1 - (crop ? crop.l + crop.r : 0))), sh = Math.max(1, bm.height * (1 - (crop ? crop.t + crop.b : 0)));
      const c = document.createElement('canvas'); c.width = Math.round(sw); c.height = Math.round(sh); c.getContext('2d').drawImage(bm, sx, sy, sw, sh, 0, 0, c.width, c.height);
      img = await pdf.embedPng(new Uint8Array(await (await U.canvasBlob(c)).arrayBuffer()));
    }
  } catch { img = null; }
  cache.set(ck, img); return img;
}

/* ---------- line layout shared by both converters ----------
   runs: {text, font, size, color:[r,g,b], u, s, hl, rise} or {img, w, h} */
function buildLines(runs, w1, w2, defSize) {
  const lines = []; let cur = [], cw = 0, maxW = w1;
  const push = () => { while (cur.length && cur[cur.length - 1].sp) cw -= cur.pop().w; lines.push({ items: cur, w: cw }); cur = []; cw = 0; maxW = w2; };
  const add = it => { cur.push(it); cw += it.w; };
  for (const r of runs) {
    if (r.img) { let w = r.w, h = r.h; if (w > w2) { h *= w2 / w; w = w2; } if (cw + w > maxW && cur.length) push(); add({ img: r.img, w, h }); continue; }
    for (const tk of r.text.split(/(\n| +)/)) {
      if (!tk) continue;
      if (tk === '\n') { push(); continue; }
      const sp = tk[0] === ' ', w = r.font.widthOfTextAtSize(tk, r.size);
      if (sp) { if (!cur.length && lines.length) continue; add({ r, t: tk, w, sp: true }); continue; }
      if (cw + w > maxW && cur.some(i => !i.sp)) push();
      if (w > maxW) { let part = ''; for (const ch of tk) { if (part && cw + r.font.widthOfTextAtSize(part + ch, r.size) > maxW) { add({ r, t: part, w: r.font.widthOfTextAtSize(part, r.size) }); push(); part = ch; } else part += ch; } if (part) add({ r, t: part, w: r.font.widthOfTextAtSize(part, r.size) }); continue; }
      add({ r, t: tk, w });
    }
  }
  if (cur.length || !lines.length) push();
  for (const L of lines) {
    let asc = 0, desc = 0;
    for (const it of L.items) { if (it.img) asc = Math.max(asc, it.h); else { const s = it.r.baseSize || it.r.size; asc = Math.max(asc, s * 0.8); desc = Math.max(desc, s * 0.22); } }
    if (!asc) { asc = defSize * 0.8; desc = defSize * 0.22; }
    L.asc = asc; L.desc = desc;
  }
  return lines;
}
function drawLine(page, L, x, baseY, width, align, isLast) {
  const { rgb } = window.PDFLib, free = width - L.w; let cx = x + (align === 'center' || align === 'ctr' ? free / 2 : align === 'right' || align === 'r' ? free : 0), extra = 0;
  if ((align === 'both' || align === 'just' || align === 'distribute') && !isLast && free > 0) { const n = L.items.filter(i => i.sp).length; if (n) extra = free / n; }
  for (const it of L.items) {
    if (it.img) { page.drawImage(it.img, { x: cx, y: baseY, width: it.w, height: it.h }); cx += it.w; continue; }
    const r = it.r, w = it.w + (it.sp ? extra : 0), col = rgb(...r.color);
    if (r.hl) page.drawRectangle({ x: cx, y: baseY - r.size * 0.25, width: w, height: r.size * 1.1, color: rgb(...r.hl) });
    if (!it.sp) page.drawText(it.t, { x: cx, y: baseY + (r.rise || 0), size: r.size, font: r.font, color: col, opacity: r.alpha ?? 1 });
    if (r.u) page.drawLine({ start: { x: cx, y: baseY - r.size * 0.12 }, end: { x: cx + w, y: baseY - r.size * 0.12 }, thickness: Math.max(0.5, r.size / 18), color: col });
    if (r.s) page.drawLine({ start: { x: cx, y: baseY + r.size * 0.28 }, end: { x: cx + w, y: baseY + r.size * 0.28 }, thickness: Math.max(0.5, r.size / 18), color: col });
    cx += w;
  }
}
const hex01 = h => { const n = parseInt(h, 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const HL = { yellow: 'FFFF00', green: '00FF00', cyan: '00FFFF', magenta: 'FF00FF', blue: '0000FF', red: 'FF0000', darkBlue: '000080', darkCyan: '008080', darkGreen: '008000', darkMagenta: '800080', darkRed: '800000', darkYellow: '808000', darkGray: '808080', lightGray: 'C0C0C0', black: '000000', white: 'FFFFFF' };

/* ======================================================================
   WORD
   ====================================================================== */
function wrPr(e) {
  const o = {}; if (!e) return o;
  const onoff = n => { const k = k1(e, n); if (!k) return undefined; const v = wa(k, 'val'); return !(v === '0' || v === 'false' || v === 'none'); };
  for (const [tag, key] of [['b', 'b'], ['i', 'i'], ['strike', 's'], ['dstrike', 's'], ['caps', 'caps'], ['vanish', 'hide']]) { const v = onoff(tag); if (v !== undefined) o[key] = v; }
  const u = k1(e, 'u'); if (u) o.u = wa(u, 'val') !== 'none';
  const sz = k1(e, 'sz'); if (sz) o.sz = +wa(sz, 'val') / 2;
  const col = k1(e, 'color'); if (col && /^[0-9a-f]{6}$/i.test(wa(col, 'val') || '')) o.color = wa(col, 'val');
  const f = k1(e, 'rFonts'); if (f) o.font = wa(f, 'ascii') || wa(f, 'hAnsi') || wa(f, 'cs') || o.font;
  const hl = k1(e, 'highlight'); if (hl && HL[wa(hl, 'val')]) o.hl = HL[wa(hl, 'val')];
  const shd = k1(e, 'shd'); if (shd && /^[0-9a-f]{6}$/i.test(wa(shd, 'fill') || '') && !/^ffffff$/i.test(wa(shd, 'fill'))) o.hl = wa(shd, 'fill');
  const va = k1(e, 'vertAlign'); if (va) o.va = wa(va, 'val');
  const rs = k1(e, 'rStyle'); if (rs) o.rStyle = wa(rs, 'val');
  return o;
}
function wpPr(e) {
  const o = {}; if (!e) return o;
  const st = k1(e, 'pStyle'); if (st) o.style = wa(st, 'val');
  const jc = k1(e, 'jc'); if (jc) o.jc = ({ start: 'left', end: 'right' })[wa(jc, 'val')] || wa(jc, 'val');
  const sp = k1(e, 'spacing'); if (sp) { const g = n => wa(sp, n); if (g('before') != null) o.before = +g('before') / 20; if (g('after') != null) o.after = +g('after') / 20; if (g('line') != null) { o.line = +g('line'); o.lineRule = g('lineRule') || 'auto'; } if (g('beforeAutospacing') === '1') o.before = 14; if (g('afterAutospacing') === '1') o.after = 14; }
  const ind = k1(e, 'ind'); if (ind) { const g = n => wa(ind, n); if (g('left') != null || g('start') != null) o.left = +(g('left') ?? g('start')) / 20; if (g('right') != null || g('end') != null) o.right = +(g('right') ?? g('end')) / 20; if (g('firstLine') != null) o.first = +g('firstLine') / 20; if (g('hanging') != null) o.first = -g('hanging') / 20; }
  const np = k1(e, 'numPr'); if (np) { o.numId = wa(k1(np, 'numId'), 'val'); o.ilvl = +(wa(k1(np, 'ilvl'), 'val') || 0); }
  const pb = k1(e, 'pageBreakBefore'); if (pb && !/^(0|false)$/.test(wa(pb, 'val') || '')) o.pb = true;
  const shd = k1(e, 'shd'); if (shd && /^[0-9a-f]{6}$/i.test(wa(shd, 'fill') || '') && !/^ffffff$/i.test(wa(shd, 'fill'))) o.shd = wa(shd, 'fill');
  const cs = k1(e, 'contextualSpacing'); if (cs && !/^(0|false)$/.test(wa(cs, 'val') || '')) o.ctx = true;
  return o;
}
function wStyles(x) {
  const map = {}, def = { r: {}, p: {} }; let defP = null, defT = null;
  if (x) {
    const d = x.documentElement; def.r = wrPr(path(d, 'docDefaults', 'rPrDefault', 'rPr')); def.p = wpPr(path(d, 'docDefaults', 'pPrDefault', 'pPr'));
    for (const s of kids(d, 'style')) {
      const id = wa(s, 'styleId'), type = wa(s, 'type');
      const tb = path(s, 'tblPr', 'tblBorders');
      map[id] = { type, name: (wa(k1(s, 'name'), 'val') || '').toLowerCase(), based: wa(k1(s, 'basedOn'), 'val'), r: wrPr(k1(s, 'rPr')), p: wpPr(k1(s, 'pPr')), borders: tb ? [...tb.children].some(b => !/none|nil/.test(wa(b, 'val') || '')) : undefined };
      if (wa(s, 'default') === '1' && type === 'paragraph') defP = id; if (wa(s, 'default') === '1' && type === 'table') defT = id;
    }
  }
  const cache = {};
  const get = id => {
    if (!id || !map[id]) return { r: {}, p: {}, name: '' }; if (cache[id]) return cache[id];
    cache[id] = { r: {}, p: {}, name: '' }; const s = map[id], b = s.based && s.based !== id ? get(s.based) : { r: {}, p: {} };
    return cache[id] = { r: { ...b.r, ...s.r }, p: { ...b.p, ...s.p }, name: s.name, borders: s.borders ?? b.borders };
  };
  return { get, def, defP, defT, map };
}
const roman = n => { const v = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [a, r] of v) while (n >= a) { s += r; n -= a; } return s; };
const alpha = n => { let s = ''; while (n > 0) { n--; s = String.fromCharCode(97 + (n % 26)) + s; n = Math.floor(n / 26); } return s; };
const fmtNum = (n, f) => f === 'lowerLetter' ? alpha(n) : f === 'upperLetter' ? alpha(n).toUpperCase() : f === 'lowerRoman' ? roman(n).toLowerCase() : f === 'upperRoman' ? roman(n) : f === 'decimalZero' ? String(n).padStart(2, '0') : String(n);
function wNumbering(x) {
  const abs = {}, nums = {}, counters = {};
  if (x) {
    for (const a of kids(x.documentElement, 'abstractNum')) { const lv = {}; for (const l of kids(a, 'lvl')) lv[+wa(l, 'ilvl')] = { fmt: wa(k1(l, 'numFmt'), 'val') || 'decimal', text: wa(k1(l, 'lvlText'), 'val') ?? '', start: +(wa(k1(l, 'start'), 'val') || 1), p: wpPr(k1(l, 'pPr')), r: wrPr(k1(l, 'rPr')) }; abs[wa(a, 'abstractNumId')] = lv; }
    for (const n of kids(x.documentElement, 'num')) { const ov = {}; for (const o of kids(n, 'lvlOverride')) { const so = k1(o, 'startOverride'); if (so) ov[+wa(o, 'ilvl')] = +wa(so, 'val'); } nums[wa(n, 'numId')] = { abs: wa(k1(n, 'abstractNumId'), 'val'), ov }; }
  }
  return {
    level(numId, ilvl) { const n = nums[numId]; return n && abs[n.abs] ? abs[n.abs][ilvl] || null : null; },
    marker(numId, ilvl) {
      const n = nums[numId]; if (!n || numId === '0') return null; const lv = abs[n.abs]; if (!lv || !lv[ilvl]) return null;
      const c = counters[numId] = counters[numId] || [], st = k => n.ov[k] ?? (lv[k] ? lv[k].start : 1);
      c[ilvl] = c[ilvl] == null ? st(ilvl) : c[ilvl] + 1; for (let k = ilvl + 1; k < 10; k++) c[k] = null;
      const L = lv[ilvl];
      if (L.fmt === 'bullet') { const t = L.text; return { text: t === 'o' ? 'o' : t === '-' || t === '–' ? '–' : t === '' || t === '▪' ? '▪' : ['•', 'o', '•'][ilvl % 3], lv: L }; }
      if (L.fmt === 'none') return { text: L.text.replace(/%\d/g, ''), lv: L };
      return { text: L.text.replace(/%(\d)/g, (_, d) => { const k = +d - 1; return fmtNum(c[k] ?? st(k), (lv[k] || L).fmt); }), lv: L };
    },
  };
}

async function docxToPdf(bytes, { pageSize }, progress) {
  const { PDFDocument, rgb } = await TB.pdf.pdfLib();
  const z = await unzip(bytes);
  const root = await rels(z, ''), main = (byType(root, 'officeDocument') || {}).target || 'word/document.xml';
  const doc = await z.xml(main); if (!doc || !path(doc.documentElement, 'body')) throw new Error('This file is not a Word document (.docx). If it is a PowerPoint file, use PowerPoint to PDF.');
  const rl = await rels(z, main), styles = wStyles(await z.xml((byType(rl, 'styles') || {}).target || 'word/styles.xml'));
  const numbering = wNumbering(await z.xml((byType(rl, 'numbering') || {}).target || 'word/numbering.xml'));
  const pdf = await PDFDocument.create(), fk = await fontKit(pdf), imgCache = new Map(), notes = { skipped: 0 };
  const body = path(doc.documentElement, 'body'), sect = kids(body, 'sectPr').pop();
  const pg = k1(sect, 'pgSz'), mar = k1(sect, 'pgMar');
  let W = pg ? +wa(pg, 'w') / 20 : 612, H = pg ? +wa(pg, 'h') / 20 : 792;
  if (pageSize === 'A4') { W = 595.28; H = 841.89; } else if (pageSize === 'Letter') { W = 612; H = 792; }
  if (pg && wa(pg, 'orient') === 'landscape' && pageSize !== 'doc' && W < H) [W, H] = [H, W];
  const M = { t: mar ? +wa(mar, 'top') / 20 : 72, b: mar ? +wa(mar, 'bottom') / 20 : 72, l: mar ? +wa(mar, 'left') / 20 : 72, r: mar ? +wa(mar, 'right') / 20 : 72 };
  M.t = Math.abs(M.t); M.b = Math.abs(M.b);
  const contentW = W - M.l - M.r;
  const HEAD = { title: [26, false], subtitle: [15, false], 'heading 1': [16, true], 'heading 2': [13, true], 'heading 3': [12, true], 'heading 4': [11, true], 'heading 5': [11, false], 'heading 6': [11, false] };

  /* --- paragraph to runs --- */
  async function paraModel(p) {
    const direct = wpPr(k1(p, 'pPr')), sid = direct.style || styles.defP, st = styles.get(sid);
    let pp = { ...styles.def.p, ...st.p, ...direct };
    let marker = null;
    if (pp.numId != null && pp.numId !== '0') { const m = numbering.marker(pp.numId, pp.ilvl || 0); if (m) { marker = m; pp = { ...styles.def.p, ...st.p, ...m.lv.p, ...direct }; } }
    const hd = HEAD[st.name];
    const baseR = { ...styles.def.r, ...(hd && st.r.sz == null ? { sz: hd[0] } : {}), ...(hd && hd[1] && st.r.b == null ? { b: true } : {}), ...st.r };
    const runs = []; let pageBreakAfter = false, hasBreakBefore = false;
    const addText = (t, rp) => {
      if (!t || rp.hide) return;
      const fam = fk.family(rp.font), font = fk.get(fam, rp.b, rp.i), small = rp.va === 'superscript' || rp.va === 'subscript', size = (rp.sz || 11) * (small ? 0.65 : 1);
      runs.push({ text: fk.clean(font, rp.caps ? t.toUpperCase() : t), font, size, baseSize: rp.sz || 11, color: rp.color && rp.color !== 'auto' ? hex01(rp.color) : [0, 0, 0], u: rp.u, s: rp.s, hl: rp.hl ? hex01(rp.hl) : null, rise: rp.va === 'superscript' ? (rp.sz || 11) * 0.35 : rp.va === 'subscript' ? -(rp.sz || 11) * 0.12 : 0 });
    };
    const walk = async (el, rp0) => {
      for (const c of el.children) {
        const n = c.localName;
        if (n === 'r') {
          const d = wrPr(k1(c, 'rPr')), cs = d.rStyle ? styles.get(d.rStyle).r : {}, rp = { ...rp0, ...cs, ...d };
          for (const k of c.children) {
            const kn = k.localName;
            if (kn === 't') addText(k.textContent, rp);
            else if (kn === 'tab' || kn === 'ptab') addText('\t', rp);
            else if (kn === 'br' || kn === 'cr') { if (wa(k, 'type') === 'page') { if (!runs.length) hasBreakBefore = true; else pageBreakAfter = true; } else addText('\n', rp); }
            else if (kn === 'noBreakHyphen') addText('-', rp);
            else if (kn === 'sym') { const code = parseInt(wa(k, 'char') || '0', 16); addText(code >= 0xF000 ? '•' : String.fromCharCode(code), rp); }
            else if (kn === 'drawing' || kn === 'pict' || kn === 'object') await addImage(k);
            else if (kn === 'lastRenderedPageBreak') { /* ignore */ }
          }
        } else if (/^(hyperlink|ins|smartTag|fldSimple|customXml|sdtContent|moveTo|bdo|dir)$/.test(n)) await walk(c, rp0);
        else if (n === 'sdt') await walk(k1(c, 'sdtContent') || c, rp0);
        else if (n === 'oMath' || n === 'oMathPara') addText(c.textContent, rp0);
      }
    };
    const addImage = async k => {
      const blip = deep(k, 'blip')[0], vml = deep(k, 'imagedata')[0], id = blip ? ra(blip, 'embed') : vml ? ra(vml, 'id') : null;
      if (!id || !rl[id] || rl[id].ext) { notes.skipped++; return; }
      const ext = deep(k, 'extent')[0]; let w, h;
      if (ext) { w = +ext.getAttribute('cx') / EMU; h = +ext.getAttribute('cy') / EMU; }
      else { const shape = deep(k, 'shape')[0], st2 = (shape && shape.getAttribute('style')) || ''; const g = n => { const m = st2.match(new RegExp(n + ':\\s*([\\d.]+)(pt|in|px)?')); return m ? +m[1] * (m[2] === 'in' ? 72 : m[2] === 'px' ? 0.75 : 1) : 0; }; w = g('width'); h = g('height'); }
      const src = deep(k, 'srcRect')[0], crop = src && ['l', 't', 'r', 'b'].some(a => +src.getAttribute(a)) ? { l: +(src.getAttribute('l') || 0) / 1e5, t: +(src.getAttribute('t') || 0) / 1e5, r: +(src.getAttribute('r') || 0) / 1e5, b: +(src.getAttribute('b') || 0) / 1e5 } : null;
      const img = await embedImage(pdf, await z.get(rl[id].target), imgCache, rl[id].target, crop);
      if (!img) { notes.skipped++; return; }
      if (!w || !h) { w = img.width * 0.75; h = img.height * 0.75; }
      runs.push({ img, w, h });
    };
    await walk(p, baseR);
    const defSize = baseR.sz || 11;
    if (marker && marker.text) { const mr = { ...baseR, ...marker.lv.r, b: marker.lv.r.b ?? baseR.b, i: false, u: false }, fam = mr.font && /symbol|wingdings/i.test(mr.font) ? 'helv' : fk.family(mr.font), font = fk.get(fam, mr.b, false); marker = { text: fk.clean(font, marker.text), font, size: mr.sz || defSize, color: mr.color && mr.color !== 'auto' ? hex01(mr.color) : [0, 0, 0] }; } else marker = null;
    return { type: 'p', pp, runs, marker, defSize, pageBreakAfter, pb: pp.pb || hasBreakBefore, styleName: st.name };
  }
  async function tableModel(tbl) {
    const tp = k1(tbl, 'tblPr'), sid = wa(k1(tp, 'tblStyle'), 'val') || styles.defT, sst = styles.get(sid), tb = k1(tp, 'tblBorders');
    const borders = tb ? [...tb.children].some(b => !/none|nil/.test(wa(b, 'val') || '')) : sst.borders ?? !!wa(k1(tp, 'tblStyle'), 'val');
    let cols = kids(k1(tbl, 'tblGrid'), 'gridCol').map(g => +wa(g, 'w') / 20 || 0);
    const rows = [];
    for (const tr of kids(tbl, 'tr')) {
      const cells = [], trh = k1(k1(tr, 'trPr'), 'trHeight');
      for (const tc of kids(tr, 'tc')) {
        const tcp = k1(tc, 'tcPr'), span = +(wa(k1(tcp, 'gridSpan'), 'val') || 1), vm = k1(tcp, 'vMerge'), shd = k1(tcp, 'shd'), fill = shd && /^[0-9a-f]{6}$/i.test(wa(shd, 'fill') || '') ? wa(shd, 'fill') : null;
        const cont = vm && wa(vm, 'val') !== 'restart';
        const blocks = []; if (!cont) for (const c of tc.children) { if (c.localName === 'p') blocks.push(await paraModel(c)); else if (c.localName === 'tbl') for (const p of deep(c, 'p')) blocks.push(await paraModel(p)); }
        cells.push({ span, blocks, fill, va: wa(k1(tcp, 'vAlign'), 'val') || 'top' });
      }
      rows.push({ cells, minH: trh ? +wa(trh, 'val') / 20 : 0 });
    }
    const n = Math.max(cols.length, ...rows.map(r => r.cells.reduce((a, c) => a + c.span, 0)));
    while (cols.length < n) cols.push(0);
    const known = cols.filter(Boolean), sum = cols.reduce((a, b) => a + b, 0);
    if (!known.length || sum <= 0) cols = cols.map(() => contentW / n); else { const avg = sum / known.length; cols = cols.map(c => c || avg); }
    const s = Math.min(1, contentW / cols.reduce((a, b) => a + b, 0)); cols = cols.map(c => c * s);
    return { type: 'tbl', cols, rows, borders };
  }

  /* --- read body --- */
  const blocks = []; const bodyKids = [...body.children];
  for (let i = 0; i < bodyKids.length; i++) {
    const c = bodyKids[i];
    if (c.localName === 'p') blocks.push(await paraModel(c));
    else if (c.localName === 'tbl') blocks.push(await tableModel(c));
    else if (c.localName === 'sdt') for (const k of (k1(c, 'sdtContent') || c).children) { if (k.localName === 'p') blocks.push(await paraModel(k)); else if (k.localName === 'tbl') blocks.push(await tableModel(k)); }
    if (i % 40 === 0) progress && progress(`Reading… ${Math.round(i / bodyKids.length * 100)}%`);
  }

  /* --- layout + draw --- */
  let page = null, y = 0;
  const newPage = () => { page = pdf.addPage([W, H]); y = H - M.t; };
  newPage();
  const paraLayout = (b, width) => {
    const pp = b.pp, left = pp.left || 0, right = pp.right || 0, first = pp.first || 0, avail = Math.max(20, width - left - right);
    let firstX = left + first, mW = 0;
    if (b.marker) { mW = b.marker.font.widthOfTextAtSize(b.marker.text, b.marker.size); firstX = Math.max(left, left + Math.min(first, 0) + mW + 4); if (first >= 0) firstX = left + first + mW + 6; }
    const lines = buildLines(b.runs, Math.max(20, width - right - firstX), avail, b.defSize);
    const mul = pp.lineRule === 'auto' || !pp.lineRule ? (pp.line || 259) / 240 : 1;
    lines.forEach(L => { const nat = (L.asc + L.desc) * 1.12; L.h = pp.lineRule === 'exact' ? pp.line / 20 : pp.lineRule === 'atLeast' ? Math.max(pp.line / 20, nat) : nat * mul; L.base = L.asc + (L.h - L.asc - L.desc) / 2; });
    return { lines, left, right, firstX, first, mW, avail, before: pp.before ?? 0, after: pp.after ?? 8 };
  };
  const drawParaLines = (pg2, b, lay, x0, yTop, i0, i1) => {
    let yy = yTop;
    for (let i = i0; i < i1; i++) {
      const L = lay.lines[i], lx = x0 + (i === 0 ? lay.firstX : lay.left), lw = i === 0 ? lay.avail - (lay.firstX - lay.left) : lay.avail;
      if (b.pp.shd) pg2.drawRectangle({ x: x0 + lay.left, y: yy - L.h, width: lay.avail, height: L.h, color: rgb(...hex01(b.pp.shd)) });
      if (i === 0 && b.marker) { const mx = lay.first >= 0 ? x0 + lay.left + lay.first : x0 + lay.left + lay.first; pg2.drawText(b.marker.text, { x: mx, y: yy - L.base, size: b.marker.size, font: b.marker.font, color: rgb(...b.marker.color) }); }
      drawLine(pg2, L, lx, yy - L.base, lw, b.pp.jc || 'left', i === lay.lines.length - 1);
      yy -= L.h;
    }
    return yy;
  };
  let prevAfter = 0, prevStyle = null;
  for (let bi = 0; bi < blocks.length; bi++) {
    const b = blocks[bi];
    if (bi % 30 === 0) progress && progress(`Laying out… ${Math.round(bi / blocks.length * 100)}%`);
    if (b.type === 'p') {
      if (b.pb && y < H - M.t - 1) newPage();
      const lay = paraLayout(b, contentW);
      const sameCtx = b.pp.ctx && prevStyle === b.pp.style;
      if (!sameCtx && y < H - M.t - 1) y -= Math.max(lay.before, 0);
      let i = 0;
      while (i < lay.lines.length) {
        let j = i, hsum = 0; while (j < lay.lines.length && y - hsum - lay.lines[j].h >= M.b - 0.5) { hsum += lay.lines[j].h; j++; }
        if (j === i) { if (y < H - M.t - 1) { newPage(); continue; } j = i + 1; }
        y = drawParaLines(page, b, lay, M.l, y, i, j);
        // keep line numbering correct for first-line indent: only line 0 is "first"
        if (j < lay.lines.length) { newPage(); lay.lines = lay.lines.slice(j); lay.firstX = lay.left; b.marker = null; i = 0; continue; }
        i = j;
      }
      const aft = b.pp.ctx && blocks[bi + 1] && blocks[bi + 1].pp && blocks[bi + 1].pp.style === b.pp.style ? 0 : lay.after;
      y -= aft; prevAfter = aft; prevStyle = b.pp.style;
      if (b.pageBreakAfter) newPage();
    } else if (b.type === 'tbl') {
      const PAD = 5.4, PV = 2;
      y -= 2;
      for (const row of b.rows) {
        let ci = 0; const cellsLay = row.cells.map(c => { const x = b.cols.slice(0, ci).reduce((a, v) => a + v, 0), w = b.cols.slice(ci, ci + c.span).reduce((a, v) => a + v, 0); ci += c.span; const lays = c.blocks.map(pb => ({ pb, lay: paraLayout(pb, w - PAD * 2) })); const h = lays.reduce((a, { lay }, k) => a + (k ? lay.before : 0) + lay.lines.reduce((s, L) => s + L.h, 0) + (k < lays.length - 1 ? lay.after : 0), 0) + PV * 2; return { c, x, w, lays, h }; });
        const rh = Math.max(row.minH, ...cellsLay.map(c => c.h), 12);
        if (y - rh < M.b && y < H - M.t - 1) newPage();
        for (const cl of cellsLay) {
          const X = M.l + cl.x;
          if (cl.c.fill && !/^auto$/i.test(cl.c.fill)) page.drawRectangle({ x: X, y: y - rh, width: cl.w, height: rh, color: rgb(...hex01(cl.c.fill)) });
          let yy = y - PV - (cl.c.va === 'center' ? (rh - cl.h) / 2 : cl.c.va === 'bottom' ? rh - cl.h : 0);
          cl.lays.forEach(({ pb, lay }, k) => { if (k) yy -= lay.before; yy = drawParaLines(page, pb, lay, X + PAD, yy, 0, lay.lines.length); if (k < cl.lays.length - 1) yy -= lay.after; });
          if (b.borders) page.drawRectangle({ x: X, y: y - rh, width: cl.w, height: rh, borderColor: rgb(0.25, 0.25, 0.25), borderWidth: 0.5 });
        }
        y -= rh;
      }
      y -= 8; prevAfter = 8;
    }
  }
  return { bytes: await pdf.save(), pages: pdf.getPageCount(), bad: fk.stats.bad, skipped: notes.skipped };
}

/* ======================================================================
   POWERPOINT
   ====================================================================== */
const PRST = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080', darkGray: 'A9A9A9', lightGray: 'D3D3D3', orange: 'FFA500' };
const rgb2hsl = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; };
const hsl2rgb = (h, s, l) => { if (!s) return [l, l, l]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; };
function color(el, S) {
  if (!el) return null;
  const c = [...el.children].find(k => /^(srgbClr|schemeClr|sysClr|prstClr|scrgbClr)$/.test(k.localName)); if (!c) return null;
  let hex = '000000';
  if (c.localName === 'srgbClr') hex = c.getAttribute('val');
  else if (c.localName === 'sysClr') hex = c.getAttribute('lastClr') || (c.getAttribute('val') === 'window' ? 'FFFFFF' : '000000');
  else if (c.localName === 'prstClr') hex = PRST[c.getAttribute('val')] || '000000';
  else if (c.localName === 'scrgbClr') hex = ['r', 'g', 'b'].map(k => Math.round(Math.min(1, +c.getAttribute(k) / 100000) * 255).toString(16).padStart(2, '0')).join('');
  else { let v = c.getAttribute('val'); if (v === 'phClr') { if (S.phClr) return S.phClr; v = 'tx1'; } v = S.clrMap[v] || v; hex = S.theme[v] || '000000'; }
  let rgbv = hex01(hex), a = 1, lm = 1, lo = 0, hasL = false;
  for (const m of c.children) {
    const v = +m.getAttribute('val') / 100000;
    if (m.localName === 'lumMod') { lm = v; hasL = true; } else if (m.localName === 'lumOff') { lo = v; hasL = true; }
    else if (m.localName === 'shade') rgbv = rgbv.map(x => x * v);
    else if (m.localName === 'tint') rgbv = rgbv.map(x => x * v + (1 - v));
    else if (m.localName === 'alpha') a = v;
  }
  if (hasL) { const [h, s, l] = rgb2hsl(...rgbv); rgbv = hsl2rgb(h, s, Math.min(1, Math.max(0, l * lm + lo))); }
  return { c: rgbv, a };
}
function parseTheme(x) {
  const t = { dk1: '000000', lt1: 'FFFFFF', dk2: '44546A', lt2: 'E7E6E6', accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5', accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47', hlink: '0563C1', folHlink: '954F72' };
  const cs = x && deep(x, 'clrScheme')[0];
  if (cs) for (const c of cs.children) { const s = k1(c, 'srgbClr'), y = k1(c, 'sysClr'); const v = s ? s.getAttribute('val') : y ? (y.getAttribute('lastClr') || (y.getAttribute('val') === 'window' ? 'FFFFFF' : '000000')) : null; if (v) t[c.localName] = v; }
  return t;
}
function rPrA(e, S) {
  const o = {}; if (!e) return o; const g = n => e.getAttribute(n);
  if (g('sz')) o.sz = +g('sz') / 100;
  if (g('b') != null) o.b = g('b') === '1' || g('b') === 'true'; if (g('i') != null) o.i = g('i') === '1' || g('i') === 'true';
  if (g('u')) o.u = g('u') !== 'none'; if (g('strike')) o.s = g('strike') !== 'noStrike';
  if (g('baseline')) o.base = +g('baseline') / 100000; if (g('cap')) o.caps = g('cap') === 'all';
  const sf = k1(e, 'solidFill'); if (sf) { const col = color(sf, S); if (col) o.color = col; }
  const lat = k1(e, 'latin'); if (lat) o.font = lat.getAttribute('typeface');
  const hl = k1(e, 'highlight'); if (hl) { const col = color(hl, S); if (col) o.hl = col.c; }
  return o;
}
function lvlPr(p, S) {
  if (!p) return {}; const o = {}, g = n => p.getAttribute(n);
  if (g('algn')) o.algn = g('algn'); if (g('marL') != null) o.marL = +g('marL') / EMU; if (g('indent') != null) o.indent = +g('indent') / EMU;
  if (k1(p, 'buNone')) o.bu = null; else if (k1(p, 'buChar')) o.bu = { ch: k1(p, 'buChar').getAttribute('char') }; else if (k1(p, 'buAutoNum')) o.bu = { auto: k1(p, 'buAutoNum').getAttribute('type') || 'arabicPeriod', start: +(k1(p, 'buAutoNum').getAttribute('startAt') || 1) };
  const bc = k1(p, 'buClr'); if (bc) o.buClr = color(bc, S);
  const sp = n => { const e = k1(p, n); if (!e) return undefined; const pts = k1(e, 'spcPts'), pct = k1(e, 'spcPct'); return pts ? { pt: +pts.getAttribute('val') / 100 } : pct ? { pct: +pct.getAttribute('val') / 100000 } : undefined; };
  for (const [n, k] of [['spcBef', 'spcBef'], ['spcAft', 'spcAft'], ['lnSpc', 'lnSpc']]) { const v = sp(n); if (v) o[k] = v; }
  Object.assign(o, rPrA(k1(p, 'defRPr'), S));
  return o;
}
const lstLevels = (lst, S) => lvl => lst ? lvlPr(k1(lst, `lvl${lvl + 1}pPr`), S) : {};
function bodyPrOf(bp) {
  if (!bp) return {}; const o = {}, g = n => bp.getAttribute(n);
  for (const [a, k] of [['lIns', 'l'], ['tIns', 't'], ['rIns', 'r'], ['bIns', 'b']]) if (g(a) != null) o[k] = +g(a) / EMU;
  if (g('anchor')) o.anchor = g('anchor'); if (g('wrap')) o.wrap = g('wrap');
  const na = k1(bp, 'normAutofit'); if (na) { o.fontScale = na.getAttribute('fontScale') ? +na.getAttribute('fontScale') / 100000 : 1; o.lnRed = na.getAttribute('lnSpcReduction') ? +na.getAttribute('lnSpcReduction') / 100000 : 0; }
  if (k1(bp, 'noAutofit') || k1(bp, 'spAutoFit')) { o.fontScale = 1; o.lnRed = 0; }
  return o;
}
const AUTONUM = (type, n) => { const t = type || 'arabicPeriod', core = /alphaLc/.test(t) ? alpha(n) : /alphaUc/.test(t) ? alpha(n).toUpperCase() : /romanLc/.test(t) ? roman(n).toLowerCase() : /romanUc/.test(t) ? roman(n) : String(n); return /ParenBoth/.test(t) ? `(${core})` : /ParenR/.test(t) ? `${core})` : /Plain/.test(t) ? core : `${core}.`; };

async function pptxToPdf(bytes, opts, progress) {
  const { PDFDocument, rgb, degrees } = await TB.pdf.pdfLib();
  const z = await unzip(bytes);
  const root = await rels(z, ''), presPath = (byType(root, 'officeDocument') || {}).target || 'ppt/presentation.xml';
  const pres = await z.xml(presPath); if (!pres || !path(pres.documentElement, 'sldIdLst')) throw new Error('This file is not a PowerPoint presentation (.pptx). If it is a Word file, use Word to PDF.');
  const prl = await rels(z, presPath), ssz = path(pres.documentElement, 'sldSz');
  const SW = ssz ? +ssz.getAttribute('cx') / EMU : 720, SH = ssz ? +ssz.getAttribute('cy') / EMU : 405;
  const slides = kids(path(pres.documentElement, 'sldIdLst'), 'sldId').map(s => prl[ra(s, 'id')]).filter(r => r && !r.ext).map(r => r.target);
  const pdf = await PDFDocument.create(), fk = await fontKit(pdf), imgCache = new Map(), notes = { skipped: 0 }, parts = new Map();
  const part = async p => { if (!parts.has(p)) parts.set(p, (async () => { const x = await z.xml(p); return { x, rl: x ? await rels(z, p) : {} }; })()); return parts.get(p); };

  const phOf = sp => { const ph = path(sp, 'nvSpPr', 'nvPr', 'ph') || path(sp, 'nvPicPr', 'nvPr', 'ph') || path(sp, 'nvGraphicFramePr', 'nvPr', 'ph'); return ph ? { type: ph.getAttribute('type') || 'body', idx: ph.getAttribute('idx') } : null; };
  const findPh = (tree, ph) => {
    if (!tree || !ph) return null; const sps = deep(tree, 'sp'); const cands = sps.map(s => ({ s, p: phOf(s) })).filter(o => o.p);
    const norm = t => ({ ctrTitle: 'title', subTitle: 'body', obj: 'body' })[t] || t;
    return (ph.idx != null && cands.find(o => o.p.idx === ph.idx && (o.p.type === ph.type || ph.type === 'body' || ph.type === 'obj')))?.s || cands.find(o => o.p.type === ph.type)?.s || cands.find(o => norm(o.p.type) === norm(ph.type))?.s || (ph.idx != null ? cands.find(o => o.p.idx === ph.idx)?.s : null) || null;
  };
  const xfrmOf = el => { const sp = k1(el, 'spPr') || k1(el, 'grpSpPr'), x = k1(sp, 'xfrm') || k1(el, 'xfrm'); if (!x) return null; const off = k1(x, 'off'), ext = k1(x, 'ext'); if (!off || !ext) return null; return { x: +off.getAttribute('x'), y: +off.getAttribute('y'), w: +ext.getAttribute('cx'), h: +ext.getAttribute('cy'), rot: +(x.getAttribute('rot') || 0) / 60000, flipH: x.getAttribute('flipH') === '1', flipV: x.getAttribute('flipV') === '1' }; };

  for (let si = 0; si < slides.length; si++) {
    progress && progress(`Slide ${si + 1} of ${slides.length}…`);
    const sp = slides[si], slide = await part(sp); if (!slide.x) continue;
    const layoutP = (byType(slide.rl, 'slideLayout') || {}).target, layout = layoutP ? await part(layoutP) : { x: null, rl: {} };
    const masterP = (byType(layout.rl, 'slideMaster') || {}).target, master = masterP ? await part(masterP) : { x: null, rl: {} };
    const themeP = (byType(master.rl, 'theme') || {}).target, themeX = themeP ? (await part(themeP)).x : null;
    const cm = master.x && deep(master.x, 'clrMap')[0], clrMap = {}; if (cm) for (const a of cm.attributes) clrMap[a.name] = a.value;
    const ovr = deep(slide.x, 'overrideClrMapping')[0]; if (ovr) for (const a of ovr.attributes) clrMap[a.name] = a.value;
    const S = { theme: parseTheme(themeX), clrMap, slideNo: si + 1 };
    const txS = master.x ? path(master.x.documentElement, 'txStyles') : null;
    const page = pdf.addPage([SW, SH]);
    const P = (x, y) => [x / EMU, SH - y / EMU];

    /* background */
    const bgEl = [slide.x, layout.x, master.x].map(x => x && path(x.documentElement, 'cSld', 'bg')).find(Boolean);
    let bgDone = false;
    if (bgEl) {
      const bp = k1(bgEl, 'bgPr'), br = k1(bgEl, 'bgRef');
      const src = slide.x && path(slide.x.documentElement, 'cSld', 'bg') === bgEl ? slide : layout.x && path(layout.x.documentElement, 'cSld', 'bg') === bgEl ? layout : master;
      if (bp) {
        const sf = k1(bp, 'solidFill'), gf = k1(bp, 'gradFill'), bf = k1(bp, 'blipFill');
        const col = sf ? color(sf, S) : gf ? color(deep(gf, 'gs')[0], S) : null;
        if (col) { page.drawRectangle({ x: 0, y: 0, width: SW, height: SH, color: rgb(...col.c) }); bgDone = true; }
        if (bf) { const id = ra(k1(bf, 'blip'), 'embed'), r = id && src.rl[id]; if (r && !r.ext) { const img = await embedImage(pdf, await z.get(r.target), imgCache, r.target); if (img) { page.drawImage(img, { x: 0, y: 0, width: SW, height: SH }); bgDone = true; } } }
      } else if (br) { const col = color(br, S); if (col) { page.drawRectangle({ x: 0, y: 0, width: SW, height: SH, color: rgb(...col.c) }); bgDone = true; } }
    }
    if (!bgDone) page.drawRectangle({ x: 0, y: 0, width: SW, height: SH, color: rgb(...hex01(S.theme[clrMap.bg1 || 'lt1'] || 'FFFFFF')) });

    /* shapes */
    const drawTree = async (tree, src, xf, isTemplate) => {
      if (!tree) return;
      for (const el of tree.children) {
        try {
          const n = el.localName;
          if (n === 'AlternateContent') { const ch = k1(el, 'Choice'), fb = k1(el, 'Fallback'); await drawTree(fb || ch, src, xf, isTemplate); continue; }
          if (n === 'grpSp') {
            const g = path(el, 'grpSpPr', 'xfrm'); let nx = xf;
            if (g) { const off = k1(g, 'off'), ext = k1(g, 'ext'), co = k1(g, 'chOff'), ce = k1(g, 'chExt'); if (off && ext && co && ce) { const sx = +ce.getAttribute('cx') ? +ext.getAttribute('cx') / +ce.getAttribute('cx') : 1, sy = +ce.getAttribute('cy') ? +ext.getAttribute('cy') / +ce.getAttribute('cy') : 1; nx = { a: xf.a + xf.b * (+off.getAttribute('x') - +co.getAttribute('x') * sx), b: xf.b * sx, c: xf.c + xf.d * (+off.getAttribute('y') - +co.getAttribute('y') * sy), d: xf.d * sy }; } }
            await drawTree(el, src, nx, isTemplate); continue;
          }
          if (!/^(sp|pic|cxnSp|graphicFrame)$/.test(n)) continue;
          const ph = phOf(el);
          if (isTemplate && ph) continue; // layout/master placeholders are prompts, not content
          let box = xfrmOf(el), lph = null, mph = null;
          if (ph && !isTemplate) { lph = findPh(layout.x && path(layout.x.documentElement, 'cSld', 'spTree'), ph); mph = findPh(master.x && path(master.x.documentElement, 'cSld', 'spTree'), ph) || (lph && findPh(master.x && path(master.x.documentElement, 'cSld', 'spTree'), phOf(lph))); if (!box) box = (lph && xfrmOf(lph)) || (mph && xfrmOf(mph)); }
          if (!box) continue;
          const X = (xf.a + box.x * xf.b) / EMU, Y = (xf.c + box.y * xf.d) / EMU, Wd = box.w * xf.b / EMU, Ht = box.h * xf.d / EMU, top = SH - Y;
          const spPr = k1(el, 'spPr'), style = k1(el, 'style');
          if (n === 'pic') {
            const blip = path(el, 'blipFill', 'blip'), id = ra(blip, 'embed'), r = id && src.rl[id];
            if (!r || r.ext) { notes.skipped++; continue; }
            const s = path(el, 'blipFill', 'srcRect'), crop = s && ['l', 't', 'r', 'b'].some(a => +s.getAttribute(a)) ? { l: +(s.getAttribute('l') || 0) / 1e5, t: +(s.getAttribute('t') || 0) / 1e5, r: +(s.getAttribute('r') || 0) / 1e5, b: +(s.getAttribute('b') || 0) / 1e5 } : null;
            const img = await embedImage(pdf, await z.get(r.target), imgCache, r.target, crop);
            if (!img) { notes.skipped++; continue; }
            page.drawImage(img, { x: X, y: top - Ht, width: Wd, height: Ht, ...(box.rot ? { rotate: degrees(-box.rot) } : {}) });
            continue;
          }
          if (n === 'cxnSp') {
            const ln = k1(spPr, 'ln'), col = (ln && color(k1(ln, 'solidFill'), S)) || (style && color(k1(style, 'lnRef'), S)); if (!col || (ln && k1(ln, 'noFill'))) continue;
            const w = ln && ln.getAttribute('w') ? +ln.getAttribute('w') / EMU : 0.75;
            const x1 = box.flipH ? X + Wd : X, x2 = box.flipH ? X : X + Wd, y1 = box.flipV ? top - Ht : top, y2 = box.flipV ? top : top - Ht;
            page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: w, color: rgb(...col.c), opacity: col.a });
            continue;
          }
          if (n === 'graphicFrame') {
            const tbl = deep(el, 'tbl')[0]; if (!tbl) { notes.skipped++; continue; }
            const cols = kids(k1(tbl, 'tblGrid'), 'gridCol').map(g => +g.getAttribute('w') / EMU * xf.b);
            let yy = top;
            for (const tr of kids(tbl, 'tr')) {
              const cells = kids(tr, 'tc'); let cx = X; const rows = [];
              let rh = +tr.getAttribute('h') / EMU * xf.d;
              for (let k = 0; k < cells.length; k++) { const tc = cells[k], span = +(tc.getAttribute('gridSpan') || 1), w = cols.slice(k, k + span).reduce((a, b) => a + b, 0) || Wd / cells.length; rows.push({ tc, x: cx, w }); cx += w; if (tc.getAttribute('hMerge')) rows[rows.length - 1].skip = true; }
              const lays = rows.map(r => r.skip ? null : textLayout(k1(r.tc, 'txBody'), r.w, S, [lstLevels(txS && k1(txS, 'otherStyle'), S)], { l: 7.2, r: 7.2, t: 3.6, b: 3.6 }, 18));
              rh = Math.max(rh, ...lays.filter(Boolean).map(l => l.total + 7.2));
              rows.forEach((r, k) => { if (r.skip) return; const fill = color(k1(k1(r.tc, 'tcPr'), 'solidFill'), S); if (fill) page.drawRectangle({ x: r.x, y: yy - rh, width: r.w, height: rh, color: rgb(...fill.c), opacity: fill.a }); page.drawRectangle({ x: r.x, y: yy - rh, width: r.w, height: rh, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 }); drawTextLayout(page, lays[k], r.x, yy, r.w, rh); });
              yy -= rh;
            }
            continue;
          }
          /* sp: geometry */
          const fillEl = spPr && (k1(spPr, 'solidFill') || k1(spPr, 'gradFill') || k1(spPr, 'noFill') || k1(spPr, 'blipFill') || k1(spPr, 'pattFill'));
          let fill = null;
          if (fillEl) { if (fillEl.localName === 'solidFill') fill = color(fillEl, S); else if (fillEl.localName === 'gradFill') fill = color(deep(fillEl, 'gs')[0], S); else if (fillEl.localName === 'pattFill') fill = color(k1(fillEl, 'fgClr'), S); }
          else if (style && +(k1(style, 'fillRef') || { getAttribute: () => 0 }).getAttribute('idx') > 0) fill = color(k1(style, 'fillRef'), S);
          const ln = k1(spPr, 'ln'); let stroke = null, sw = 0;
          if (ln && !k1(ln, 'noFill')) { stroke = color(k1(ln, 'solidFill'), S) || (style && +k1(style, 'lnRef')?.getAttribute('idx') > 0 ? color(k1(style, 'lnRef'), S) : null); sw = ln.getAttribute('w') ? +ln.getAttribute('w') / EMU : 0.75; }
          else if (!ln && style && +k1(style, 'lnRef')?.getAttribute('idx') > 0) { stroke = color(k1(style, 'lnRef'), S); sw = 0.75; }
          const geom = k1(spPr, 'prstGeom')?.getAttribute('prst') || (k1(spPr, 'custGeom') ? 'cust' : 'rect');
          if ((fill || stroke) && geom !== 'cust') {
            const o = { color: fill ? rgb(...fill.c) : undefined, opacity: fill ? fill.a : 0, borderColor: stroke ? rgb(...stroke.c) : undefined, borderWidth: stroke ? sw : 0, borderOpacity: stroke ? stroke.a : 0 };
            if (geom === 'ellipse') page.drawEllipse({ x: X + Wd / 2, y: top - Ht / 2, xScale: Wd / 2, yScale: Ht / 2, ...o });
            else if (geom === 'roundRect') { const r = Math.min(Wd, Ht) * 0.1667; page.drawSvgPath(`M ${r} 0 H ${Wd - r} Q ${Wd} 0 ${Wd} ${r} V ${Ht - r} Q ${Wd} ${Ht} ${Wd - r} ${Ht} H ${r} Q 0 ${Ht} 0 ${Ht - r} V ${r} Q 0 0 ${r} 0 Z`, { x: X, y: top, ...o }); }
            else if (geom === 'triangle') page.drawSvgPath(`M ${Wd / 2} 0 L ${Wd} ${Ht} L 0 ${Ht} Z`, { x: X, y: top, ...o });
            else if (geom === 'rtTriangle') page.drawSvgPath(`M 0 0 L ${Wd} ${Ht} L 0 ${Ht} Z`, { x: X, y: top, ...o });
            else if (geom === 'diamond') page.drawSvgPath(`M ${Wd / 2} 0 L ${Wd} ${Ht / 2} L ${Wd / 2} ${Ht} L 0 ${Ht / 2} Z`, { x: X, y: top, ...o });
            else if (geom === 'line' || geom === 'straightConnector1') { if (stroke) page.drawLine({ start: { x: box.flipH ? X + Wd : X, y: box.flipV ? top - Ht : top }, end: { x: box.flipH ? X : X + Wd, y: box.flipV ? top : top - Ht }, thickness: sw || 0.75, color: rgb(...stroke.c) }); }
            else page.drawRectangle({ x: X, y: top - Ht, width: Wd, height: Ht, ...o, ...(box.rot ? { rotate: degrees(-box.rot) } : {}) });
          }
          /* sp: text */
          const tx = k1(el, 'txBody'); if (!tx) continue;
          const isTitle = ph && /title/i.test(ph.type), isBody = ph && !isTitle && !/dt|ftr|sldNum|hdr/.test(ph.type);
          const chain = [lstLevels(txS && k1(txS, isTitle ? 'titleStyle' : isBody ? 'bodyStyle' : 'otherStyle'), S)];
          if (mph) chain.push(lstLevels(k1(k1(mph, 'txBody'), 'lstStyle'), S)); if (lph) chain.push(lstLevels(k1(k1(lph, 'txBody'), 'lstStyle'), S));
          chain.push(lstLevels(k1(tx, 'lstStyle'), S));
          const fr = style && k1(style, 'fontRef'), fcol = fr && color(fr, S); if (fcol) chain.splice(1, 0, () => ({ color: fcol }));
          const inh = Object.assign({}, mph && bodyPrOf(k1(k1(mph, 'txBody'), 'bodyPr')), lph && bodyPrOf(k1(k1(lph, 'txBody'), 'bodyPr')));
          const bp = { l: 7.2, r: 7.2, t: 3.6, b: 3.6, anchor: isTitle ? 'ctr' : 't', ...inh, ...bodyPrOf(k1(tx, 'bodyPr')) };
          const lay = textLayout(tx, Wd, S, chain, bp, 18);
          drawTextLayout(page, lay, X, top, Wd, Ht);
        } catch (e) { console.warn('pptx shape skipped', e); notes.skipped++; }
      }
    };
    /* DrawingML text layout */
    function textLayout(tx, width, S2, chain, bp, defSz) {
      const out = { paras: [], total: 0, bp }; if (!tx) return out;
      const fs = bp.fontScale || 1, lnRed = bp.lnRed || 0, nums = {};
      for (const p of kids(tx, 'p')) {
        const pPr = k1(p, 'pPr'), lvl = +(pPr?.getAttribute('lvl') || 0), L = Object.assign({}, ...chain.map(f => f(lvl)), lvlPr(pPr, S2));
        const runs = []; let firstSize = null;
        const mk = (t, rp) => {
          const sz = (rp.sz || defSz) * fs, fam = fk.family(rp.font && rp.font.startsWith('+') ? '' : rp.font), font = fk.get(fam, rp.b, rp.i), small = rp.base ? 0.65 : 1;
          if (firstSize == null) firstSize = sz;
          runs.push({ text: fk.clean(font, rp.caps ? t.toUpperCase() : t), font, size: sz * small, baseSize: sz, color: rp.color ? rp.color.c : hex01(S2.theme[S2.clrMap.tx1 || 'dk1'] || '000000'), alpha: rp.color ? rp.color.a : 1, u: rp.u, s: rp.s, hl: rp.hl || null, rise: rp.base ? sz * (rp.base > 0 ? 0.33 : -0.12) : 0 });
        };
        for (const r of p.children) {
          if (r.localName === 'r' || r.localName === 'fld') { let t = k1(r, 't')?.textContent || ''; if (r.localName === 'fld' && /slidenum/i.test(r.getAttribute('type') || '')) t = String(S2.slideNo); if (t) mk(t, { ...L, ...rPrA(k1(r, 'rPr'), S2) }); }
          else if (r.localName === 'br') mk('\n', { ...L, ...rPrA(k1(r, 'rPr'), S2) });
        }
        const endSz = (+(k1(p, 'endParaRPr')?.getAttribute('sz') || 0) / 100 || L.sz || defSz) * fs, size = firstSize || endSz;
        const empty = !runs.some(r => r.text.trim());
        let marker = null;
        if (L.bu && !empty) {
          let txt; if (L.bu.auto) { nums[lvl] = (nums[lvl] ?? (L.bu.start - 1)) + 1; for (const k in nums) if (+k > lvl) delete nums[k]; txt = AUTONUM(L.bu.auto, nums[lvl]); } else txt = L.bu.ch || '•';
          const font = fk.get('helv', false, false); marker = { text: fk.clean(font, txt) || '•', font, size, color: L.buClr ? L.buClr.c : runs[0] ? runs[0].color : [0, 0, 0] };
        } else if (!L.bu || empty) { for (const k in nums) if (+k >= lvl) delete nums[k]; }
        const marL = L.marL || 0, ind = L.indent || 0, avail = Math.max(10, width - bp.l - bp.r - marL);
        const firstX = marker ? Math.max(marL + ind + marker.font.widthOfTextAtSize(marker.text, marker.size) + 4, marL) : marL + ind;
        const lines = bp.wrap === 'none' ? buildLines(runs, 1e6, 1e6, size) : buildLines(runs, Math.max(10, width - bp.l - bp.r - firstX), avail, size);
        const lnMul = L.lnSpc && L.lnSpc.pct ? L.lnSpc.pct : 1;
        lines.forEach(Ln => { const nat = (Ln.asc + Ln.desc) * 1.2; Ln.h = L.lnSpc && L.lnSpc.pt ? L.lnSpc.pt : nat * lnMul * (1 - lnRed); Ln.base = Ln.asc + (Ln.h - Ln.asc - Ln.desc) / 2; });
        const sb = L.spcBef ? (L.spcBef.pt ?? L.spcBef.pct * size) : 0, sa = L.spcAft ? (L.spcAft.pt ?? L.spcAft.pct * size) : 0;
        out.paras.push({ lines, marker, marL, ind, firstX, avail, algn: L.algn || 'l', sb: out.paras.length ? sb : 0, sa });
      }
      out.total = out.paras.reduce((a, p) => a + p.sb + p.sa + p.lines.reduce((s, l) => s + l.h, 0), 0);
      return out;
    }
    function drawTextLayout(pg2, lay, X, top, Wd, Ht) {
      if (!lay || !lay.paras.length) return; const bp = lay.bp;
      let y = bp.anchor === 'ctr' ? top - bp.t - (Ht - bp.t - bp.b - lay.total) / 2 : bp.anchor === 'b' ? top - Ht + bp.b + lay.total : top - bp.t;
      for (const p of lay.paras) {
        y -= p.sb;
        p.lines.forEach((Ln, i) => {
          const lx = X + bp.l + (i === 0 ? p.firstX : p.marL), lw = i === 0 ? p.avail - (p.firstX - p.marL) : p.avail;
          if (i === 0 && p.marker) pg2.drawText(p.marker.text, { x: X + bp.l + p.marL + p.ind, y: y - Ln.base, size: p.marker.size, font: p.marker.font, color: rgb(...p.marker.color) });
          drawLine(pg2, Ln, lx, y - Ln.base, lw, p.algn, i === p.lines.length - 1);
          y -= Ln.h;
        });
        y -= p.sa;
      }
    }
    const root0 = { a: 0, b: 1, c: 0, d: 1 };
    const showMaster = x => !x || x.documentElement.getAttribute('showMasterSp') !== '0';
    if (showMaster(slide.x) && showMaster(layout.x) && master.x) await drawTree(path(master.x.documentElement, 'cSld', 'spTree'), master, root0, true);
    if (showMaster(slide.x) && layout.x) await drawTree(path(layout.x.documentElement, 'cSld', 'spTree'), layout, root0, true);
    await drawTree(path(slide.x.documentElement, 'cSld', 'spTree'), slide, root0, false);
  }
  if (!pdf.getPageCount()) throw new Error('This presentation has no slides.');
  return { bytes: await pdf.save(), pages: pdf.getPageCount(), bad: fk.stats.bad, skipped: notes.skipped };
}
TB.office = { unzip, docxToPdf, pptxToPdf, kit: { rels, byType, k1, kids, deep, fontKit, embedImage, buildLines, drawLine, hex01, rgb2hsl, hsl2rgb, preview: (b, el, m) => preview(b, el, m) } };

/* ---------- tool pages ---------- */
async function preview(bytes, el, max = 8) {
  const doc = await TB.pdf.openJs(bytes); el.innerHTML = '';
  for (let i = 1; i <= Math.min(max, doc.numPages); i++) {
    const p = await doc.getPage(i), vp0 = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: 260 / vp0.width * (window.devicePixelRatio || 1) }), c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height; await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const d = document.createElement('div'); d.className = 'pg'; d.append(c); d.insertAdjacentHTML('beforeend', `<span>${i}</span>`); el.append(d);
  }
  const n = doc.numPages; TB.pdf.closeJs(doc); return n;
}
function officeTool({ name, desc, pop, accept, label, kind, convert, options = [] }) {
  T({ name, desc, icon: 'doc', pop, tags: ['PDF', kind],
    render(el) {
      el.innerHTML = `<div id="ofIn"></div>${options.length ? `<div class="opts" style="margin-top:14px">${options.map(TB.optHTML).join('')}</div>` : ''}
        <div class="row" style="margin:12px 0"><button class="btn primary" id="ofGo" disabled>Convert to PDF</button><button class="btn" id="ofDl" disabled>Download PDF</button><span class="note" id="ofN" style="margin:0"></span></div>
        <div class="note">Runs fully in your browser, so nothing is uploaded. Text, headings, lists, tables, images and colours carry over. Fonts are replaced with similar standard PDF fonts, so line breaks can differ slightly from Office. Text in non-Latin scripts (for example Hindi, Arabic, Chinese) is not supported yet.</div>
        <div class="pgrid" id="ofPv"></div>`;
      const $ = s => el.querySelector(s); let file = null, out = null;
      const note = (m, err) => { $('#ofN').className = 'note' + (err ? ' err' : ''); $('#ofN').textContent = m; };
      TB.pdf.dropZone($('#ofIn'), { accept, label, onFiles: fs => { file = fs[0]; out = null; $('#ofDl').disabled = true; $('#ofPv').innerHTML = ''; $('#ofIn .drop').firstChild.textContent = `${file.name} · ${U.fmtBytes(file.size)} (click to change)`; $('#ofGo').disabled = false; note(''); $('#ofGo').click(); } });
      $('#ofGo').onclick = async () => {
        if (!file) return; $('#ofGo').disabled = true; note('Converting…');
        try {
          const o = options.length ? TB.readOpts({ options }, el) : {};
          const r = await convert(await U.readFile(file, 'buffer'), o, m => note(m));
          out = r.bytes; $('#ofDl').disabled = false;
          const extra = [r.bad ? `${r.bad} character${r.bad === 1 ? '' : 's'} could not be shown and became “?”` : '', r.skipped ? `${r.skipped} object${r.skipped === 1 ? '' : 's'} (charts, SmartArt, EMF images…) could not be converted` : ''].filter(Boolean).join(' · ');
          note(`${r.pages} page${r.pages === 1 ? '' : 's'} · ${U.fmtBytes(out.length)}${extra ? ' · ' + extra : ''}. Rendering preview…`, false);
          const shown = await preview(out, $('#ofPv'));
          note(`${r.pages} page${r.pages === 1 ? '' : 's'} · ${U.fmtBytes(out.length)}${shown < r.pages ? ` · preview shows the first ${shown}` : ''}${extra ? ' · ' + extra : ''}`);
        } catch (e) { console.error(e); note(e.message, true); }
        $('#ofGo').disabled = false;
      };
      $('#ofDl').onclick = () => out && U.download(stem(file.name) + '.pdf', new Blob([out], { type: 'application/pdf' }));
    } });
}
officeTool({ name: 'Word to PDF', desc: 'Convert Word documents (.docx) to PDF right in your browser', pop: 3, kind: 'WORD', accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.doc', label: 'Drop a Word file (.docx) here or click to choose',
  options: [{ id: 'size', label: 'Page size', type: 'select', options: [['doc', 'Same as document'], ['A4', 'A4'], ['Letter', 'US Letter']], value: 'doc' }],
  convert: (b, o, p) => docxToPdf(b, { pageSize: o.size }, p) });
officeTool({ name: 'PowerPoint to PDF', desc: 'Convert PowerPoint slides (.pptx) to a PDF, one slide per page', pop: 4, kind: 'PPT', accept: '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation,.ppt', label: 'Drop a PowerPoint file (.pptx) here or click to choose',
  convert: (b, o, p) => pptxToPdf(b, o, p) });
})();
