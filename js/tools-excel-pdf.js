/* Excel (.xlsx) to PDF, in the browser.
   Reads the workbook XML (values, number formats, fonts, fills, borders, merges, column widths, row heights,
   pictures, print settings) and draws each sheet as vector pages with pdf-lib. Reuses the Office helpers. */
'use strict';
(function () {
const K = () => TB.office.kit;
const stem = n => n.replace(/\.[^.]+$/, '');
const ch = (el, n) => el ? [...el.children].filter(c => c.localName === n) : [];
const c1 = (el, n) => { if (!el) return null; for (const c of el.children) if (c.localName === n) return c; return null; };
const at = (el, n) => el ? el.getAttribute(n) : null;
const on = (el, n, d = false) => { const v = at(el, n); return v == null ? d : v === '1' || v === 'true'; };
const colNum = s => s.split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
const refRC = ref => { const m = /^\$?([A-Z]+)\$?(\d+)$/.exec(ref || ''); return m ? [+m[2] - 1, colNum(m[1])] : null; };
const range = s => { const [a, b] = String(s).split(':'), p = refRC(a), q = refRC(b || a); return p && q ? { r0: Math.min(p[0], q[0]), c0: Math.min(p[1], q[1]), r1: Math.max(p[0], q[0]), c1: Math.max(p[1], q[1]) } : null; };

/* ---------- colours ---------- */
const IDX = '000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 800000 008000 000080 808000 800080 008080 C0C0C0 808080 9999FF 993366 FFFFCC CCFFFF 660066 FF8080 0066CC CCCCFF 000080 FF00FF FFFF00 00FFFF 800080 800000 008080 0000FF 00CCFF CCFFFF CCFFCC FFFF99 99CCFF FF99CC CC99FF FFCC99 3366FF 33CCCC 99CC00 FFCC00 FF9900 FF6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333'.split(' ');
function xColor(el, C) {
  if (!el || on(el, 'auto')) return null;
  let hex = null;
  const rgbA = at(el, 'rgb'), th = at(el, 'theme'), ix = at(el, 'indexed');
  if (rgbA) hex = rgbA.length === 8 ? rgbA.slice(2) : rgbA;
  else if (th != null) hex = C.theme[+th];
  else if (ix != null) hex = +ix === 64 ? '000000' : +ix === 65 ? 'FFFFFF' : (C.idx[+ix] || null);
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return null;
  let c = K().hex01(hex); const tint = +(at(el, 'tint') || 0);
  if (tint) { const [h, s, l] = K().rgb2hsl(...c); c = K().hsl2rgb(h, s, tint < 0 ? l * (1 + tint) : l * (1 - tint) + tint); }
  return c;
}

/* ---------- number formats ---------- */
const BUILTIN = { 0: 'General', 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5: '"$"#,##0_);("$"#,##0)', 6: '"$"#,##0_);[Red]("$"#,##0)', 7: '"$"#,##0.00_);("$"#,##0.00)', 8: '"$"#,##0.00_);[Red]("$"#,##0.00)', 9: '0%', 10: '0.00%', 11: '0.00E+00', 12: '# ?/?', 13: '# ??/??', 14: 'SHORTDATE', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: 'SHORTDATE h:mm', 37: '#,##0 ;(#,##0)', 38: '#,##0 ;[Red](#,##0)', 39: '#,##0.00;(#,##0.00)', 40: '#,##0.00;[Red](#,##0.00)', 41: '_(* #,##0_);_(* (#,##0);_(* "-"_);_(@_)', 42: '_("$"* #,##0_);_("$"* (#,##0);_("$"* "-"_);_(@_)', 43: '_(* #,##0.00_);_(* (#,##0.00);_(* "-"??_);_(@_)', 44: '_("$"* #,##0.00_);_("$"* (#,##0.00);_("$"* "-"??_);_(@_)', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss.0', 48: '##0.0E+0', 49: '@' };
const NAMED = { black: '000000', blue: '0000FF', cyan: '00FFFF', green: '00FF00', magenta: 'FF00FF', red: 'FF0000', white: 'FFFFFF', yellow: 'FFFF00' };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function sections(code) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (q) { cur += c; if (c === '"') q = false; continue; }
    if (c === '"') { q = true; cur += c; continue; }
    if (c === '\\' || c === '_' || c === '*') { cur += c + (code[i + 1] ?? ''); i++; continue; }
    if (c === '[') { const j = code.indexOf(']', i); if (j > i) { cur += code.slice(i, j + 1); i = j; continue; } }
    if (c === ';') { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur); return out;
}
/* pull out [Red], [>=100], [$€-407] and similar; returns { s, color, cond } */
function brackets(s) {
  let color = null, cond = null;
  s = s.replace(/\[([^\]]*)\]/g, (m, inner) => {
    const lo = inner.toLowerCase();
    if (NAMED[lo]) { color = NAMED[lo]; return ''; }
    let k = /^color\s*(\d+)$/.exec(lo); if (k) { color = IDX[+k[1] + 7] || null; return ''; }
    k = /^(<=|>=|<>|<|>|=)\s*(-?[\d.]+(?:e[-+]?\d+)?)$/.exec(lo); if (k) { cond = { op: k[1], v: +k[2] }; return ''; }
    if (inner[0] === '$') { const sym = inner.slice(1).split('-')[0]; return sym ? '"' + sym.replace(/"/g, '') + '"' : ''; }
    if (/^(h+|m+|s+)$/.test(lo)) return m;
    return '';
  });
  return { s, color, cond };
}
const test = (c, v) => c.op === '<' ? v < c.v : c.op === '<=' ? v <= c.v : c.op === '>' ? v > c.v : c.op === '>=' ? v >= c.v : c.op === '=' ? v === c.v : v !== c.v;
const bare = s => s.replace(/"[^"]*"/g, '').replace(/\\.|_.|\*./g, '');
const isDate = s => { const b = bare(s).replace(/General/gi, ''); return /SHORTDATE|[dyhs]|\[[hms]|am\/pm|a\/p/i.test(b) || (/m/i.test(b) && !/[0#?]/.test(b)); };
function general(v) {
  if (!isFinite(v)) return String(v);
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e11 || a < 1e-9) { let [m, e] = v.toExponential(5).split('e'); m = m.replace(/\.?0+$/, ''); return `${m}E${e[0] === '-' ? '-' : '+'}${e.replace(/^[-+]/, '').padStart(2, '0')}`; }
  return String(+v.toPrecision(Number.isInteger(v) ? 15 : 10));
}
function lits(s) { // literal pieces of a format string
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') { const j = s.indexOf('"', i + 1); out += s.slice(i + 1, j < 0 ? s.length : j); i = j < 0 ? s.length : j; }
    else if (c === '\\') { out += s[i + 1] ?? ''; i++; }
    else if (c === '_') { out += ' '; i++; }
    else if (c === '*') i++;
    else out += c;
  }
  return out;
}
function fmtDate(v, s, d1904) {
  let serial = v + (d1904 ? 1462 : 0); if (serial < 0) return general(v);
  if (!d1904 && serial < 60) serial += 1;
  const sub = /s\.0/i.test(s), ms0 = Date.UTC(1899, 11, 30) + Math.floor(serial) * 864e5, frac = serial - Math.floor(serial);
  const ms = ms0 + (sub ? Math.round(frac * 864e5) : Math.round(frac * 86400) * 1000), d = new Date(ms);
  if (/SHORTDATE/.test(s)) s = s.replace('SHORTDATE', '"' + d.toLocaleDateString(undefined, { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }) + '"');
  const toks = [];
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i), lo = rest.toLowerCase();
    if (rest[0] === '"') { const j = s.indexOf('"', i + 1); toks.push({ lit: s.slice(i + 1, j < 0 ? s.length : j) }); i = j < 0 ? s.length : j + 1; continue; }
    if (rest[0] === '\\') { toks.push({ lit: s[i + 1] ?? '' }); i += 2; continue; }
    if (rest[0] === '_') { toks.push({ lit: ' ' }); i += 2; continue; }
    if (rest[0] === '*') { i += 2; continue; }
    let m = /^\[(h+|m+|s+)\]/.exec(lo); if (m) { toks.push({ t: 'el' + m[1][0], n: m[1].length }); i += m[0].length; continue; }
    if (lo.startsWith('am/pm')) { toks.push({ t: 'ampm' }); i += 5; continue; }
    if (lo.startsWith('a/p')) { toks.push({ t: 'ap' }); i += 3; continue; }
    m = /^(y+|m+|d+|h+|s+)/.exec(lo); if (m) { toks.push({ t: m[1][0], n: m[1].length }); i += m[1].length; continue; }
    m = /^\.(0+)/.exec(lo); if (m && toks.some(t => t.t === 's' || t.t === 'els')) { toks.push({ t: 'frac', n: m[1].length }); i += m[0].length; continue; }
    toks.push({ lit: rest[0] }); i++;
  }
  const dt = toks.filter(t => t.t);
  dt.forEach((t, k) => { if (t.t === 'm' && t.n <= 2) { const p = dt[k - 1], n = dt[k + 1]; if ((p && (p.t === 'h' || p.t === 'elh')) || (n && (n.t === 's' || n.t === 'els'))) t.t = 'min'; } });
  const h12 = toks.some(t => t.t === 'ampm' || t.t === 'ap'), H = d.getUTCHours(), p2 = n => String(n).padStart(2, '0');
  const totalSec = Math.round(v * 86400 * 1000) / 1000;
  return toks.map(t => {
    if (t.lit != null) return t.lit;
    switch (t.t) {
      case 'y': return t.n <= 2 ? p2(d.getUTCFullYear() % 100) : String(d.getUTCFullYear());
      case 'm': return t.n === 1 ? String(d.getUTCMonth() + 1) : t.n === 2 ? p2(d.getUTCMonth() + 1) : t.n === 3 ? MON[d.getUTCMonth()].slice(0, 3) : t.n === 5 ? MON[d.getUTCMonth()][0] : MON[d.getUTCMonth()];
      case 'd': return t.n === 1 ? String(d.getUTCDate()) : t.n === 2 ? p2(d.getUTCDate()) : t.n === 3 ? DAY[d.getUTCDay()].slice(0, 3) : DAY[d.getUTCDay()];
      case 'h': { const h = h12 ? (H % 12 || 12) : H; return t.n >= 2 ? p2(h) : String(h); }
      case 'min': return t.n >= 2 ? p2(d.getUTCMinutes()) : String(d.getUTCMinutes());
      case 's': return t.n >= 2 ? p2(d.getUTCSeconds()) : String(d.getUTCSeconds());
      case 'frac': return '.' + String(d.getUTCMilliseconds()).padStart(3, '0').slice(0, t.n);
      case 'elh': return String(Math.floor(totalSec / 3600)).padStart(t.n, '0');
      case 'elm': return String(Math.floor(totalSec / 60)).padStart(t.n, '0');
      case 'els': return String(Math.floor(totalSec)).padStart(t.n, '0');
      case 'ampm': return H < 12 ? 'AM' : 'PM';
      case 'ap': return H < 12 ? 'A' : 'P';
    }
    return '';
  }).join('');
}
function fmtNumber(v, s) {
  if (/general/i.test(bare(s))) { const parts = s.split(/general/i); return lits(parts[0]) + general(v) + lits(parts.slice(1).join('')); }
  // split into literal prefix, numeric core, literal suffix
  let i = 0, pre = '', core = '', suf = '', state = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"') { const j = s.indexOf('"', i + 1), t = s.slice(i + 1, j < 0 ? s.length : j); i = j < 0 ? s.length : j + 1; if (state === 0) pre += t; else { state = 2; suf += t; } continue; }
    if (c === '\\') { const t = s[i + 1] ?? ''; i += 2; if (state === 0) pre += t; else if (state === 1 && /[-\s/()]/.test(t) && /[0#?]/.test(s.slice(i))) core += '\u0001' + t; else { state = 2; suf += t; } continue; }
    if (c === '_') { i += 2; if (state === 0) pre += ' '; else { state = 2; suf += ' '; } continue; }
    if (c === '*') { i += 2; continue; }
    if (/[0#?.,%]/.test(c) || (/[eE]/.test(c) && /[-+]/.test(s[i + 1] || '') && state === 1) || (c === '/' && state === 1)) {
      if (state === 2) { // placeholder after a literal (e.g. 000-0000): keep literal inside the core
        if (/[0#?]/.test(c)) { core += [...suf].map(x => '\u0001' + x).join(''); suf = ''; state = 1; } else { suf += c; i++; continue; }
      }
      if (c === '%') { if (state === 0) pre += '%'; else suf += '%'; i++; v *= 100; continue; }
      if (/[eE]/.test(c)) { core += 'E' + s[i + 1]; i += 2; continue; }
      if (state === 0 && c === ',') { pre += c; i++; continue; }
      state = 1; core += c; i++; continue;
    }
    if (state === 0) pre += c; else { state = 2; suf += c; }
    i++;
  }
  if (!core) return lits(pre) + lits(suf);
  // fractions
  if (core.includes('/')) {
    const [left, den] = core.split('/'), hasWhole = /[0#?]+[ \u0001]*[0#?]+$/.test(left.replace(/,/g, '')) && /\s|\u0001/.test(left);
    const digits = Math.max(1, (den.match(/[0#?]/g) || []).length), fixed = /^\d+$/.test(den) ? +den : 0, a = Math.abs(v);
    let whole = hasWhole ? Math.floor(a) : 0, f = a - whole, bn = 0, bd = 1, best = Infinity;
    if (fixed) { bd = fixed; bn = Math.round(f * fixed); } else for (let d = 1; d < 10 ** digits; d++) { const n = Math.round(f * d), e = Math.abs(f - n / d); if (e < best - 1e-12) { best = e; bn = n; bd = d; } }
    if (bn === bd) { whole++; bn = 0; }
    const sign = v < 0 ? '-' : '', fr = bn ? `${bn}/${bd}` : '';
    return lits(pre) + sign + (hasWhole ? (whole || !fr ? String(whole) : '') + (fr ? (whole ? ' ' : '') + fr : '') : (bn ? fr : '0')) + lits(suf);
  }
  let exp = null; const em = /E([-+])(.*)$/.exec(core); if (em) { exp = { sign: em[1], digits: (em[2].match(/0/g) || []).length || 1 }; core = core.slice(0, em.index); }
  let [ip, dp = ''] = core.split('.'); const hasDot = core.includes('.');
  // trailing commas scale by 1000
  while (ip.endsWith(',') && !hasDot) { ip = ip.slice(0, -1); v /= 1000; }
  while (hasDot && ip.endsWith(',')) { ip = ip.slice(0, -1); v /= 1000; }
  const group = /[0#?],+[0#?]/.test(ip.replace(/\u0001./g, '')), ph = ip.replace(/\u0001./g, '').replace(/,/g, '');
  const decs = (dp.match(/[0#?]/g) || []).length, neg = v < 0; let a = Math.abs(v), eStr = '';
  if (exp) { const intN = Math.max(1, (ph.match(/[0#?]/g) || []).length); let e = a ? Math.floor(Math.log10(a)) : 0; if (intN > 1 && /#/.test(ph)) e = Math.floor(e / intN) * intN; a = a / 10 ** e; if (+a.toFixed(decs) >= 10 ** Math.max(1, intN)) { a /= 10; e++; } eStr = 'E' + (e < 0 ? '-' : exp.sign === '+' ? '+' : '') + String(Math.abs(e)).padStart(exp.digits, '0'); }
  let [ids, dds = ''] = a.toFixed(Math.min(20, decs)).split('.');
  // decimals: 0 keeps, # drops trailing zeros, ? pads with spaces
  let dOut = ''; if (decs) { const pat = dp.replace(/[^0#?]/g, ''); let keep = dds.split(''); for (let k = pat.length - 1; k >= 0; k--) { if (keep[k] === '0' && pat[k] !== '0' && k === keep.length - 1) { keep.pop(); if (pat[k] === '?') keep.push(' '); } else if (keep[k] !== '0' || pat[k] === '0') break; } dOut = keep.join(''); }
  const minInt = (ph.match(/0/g) || []).length;
  if (ids === '0' && !minInt) ids = '';
  ids = ids.padStart(minInt, '0');
  let iOut;
  if (/\u0001/.test(ip) && !group) { // fill digits into a pattern with literals, right to left
    const toks = []; for (let k = 0; k < ip.length; k++) { if (ip[k] === '\u0001') { toks.push({ lit: ip[k + 1] }); k++; } else if (/[0#?]/.test(ip[k])) toks.push({ ph: ip[k] }); }
    let dg = ids.split(''), out = '';
    for (let k = toks.length - 1; k >= 0; k--) { const t = toks[k]; if (t.lit != null) { out = t.lit + out; continue; } const isFirst = !toks.slice(0, k).some(x => x.ph); out = (isFirst ? dg.join('') : dg.pop() ?? (t.ph === '0' ? '0' : t.ph === '?' ? ' ' : '')) + out; if (isFirst) dg = []; }
    iOut = out;
  } else iOut = group ? ids.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ids;
  const num = iOut + (hasDot && (dOut || /0/.test(dp) || !decs) ? '.' + dOut : '') + eStr;
  return lits(pre) + (neg ? '-' : '') + (num === '.' ? '0' : num) + lits(suf);
}
function formatValue(v, code, d1904) {
  if (typeof v === 'boolean') return { text: v ? 'TRUE' : 'FALSE' };
  code = code || 'General';
  const secs = sections(code).map(brackets);
  if (typeof v === 'string') { const ts = secs.length >= 4 ? secs[3] : secs.find(x => /@/.test(bare(x.s))); return ts ? { text: lits(ts.s.replace(/@/g, '\u0002')).replace(/\u0002/g, v), color: ts.color } : { text: v }; }
  if (typeof v !== 'number' || !isFinite(v)) return { text: String(v) };
  const num = secs.filter(x => !/@/.test(bare(x.s)) || secs.length < 2);
  let sec, val = v;
  if (num.some(x => x.cond)) {
    sec = num.find(x => x.cond && test(x.cond, v)) || num.find(x => !x.cond) || num[num.length - 1];
    if (sec !== num[0] && v < 0 && !sec.cond) val = Math.abs(v);
    if (sec.cond && v < 0 && sec.cond.v <= 0 && /^</.test(sec.cond.op)) val = Math.abs(v);
  } else if (v < 0 && num.length >= 2) { sec = num[1]; val = -v; }
  else if (v === 0 && num.length >= 3) sec = num[2];
  else sec = num[0] || { s: 'General' };
  const text = isDate(sec.s) ? fmtDate(val, sec.s, d1904) : fmtNumber(val, sec.s);
  return { text, color: sec.color };
}

/* ---------- workbook parsing ---------- */
async function parseWorkbook(bytes) {
  const k = K();
  if (bytes[0] === 0xD0 && bytes[1] === 0xCF) throw new Error('This is an old-format Excel file (.xls) or a password-protected workbook. Open it in Excel, choose Save As → Excel Workbook (.xlsx), then try again.');
  let z; try { z = await TB.office.unzip(bytes); } catch (e) { throw new Error(/browser/.test(e.message) ? e.message : 'This is not a valid Excel file (.xlsx).'); }
  const root = await k.rels(z, '');
  const wbPart = (k.byType(root, 'officeDocument') || {}).target || 'xl/workbook.xml', wb = await z.xml(wbPart);
  if (!wb || !wb.getElementsByTagNameNS('*', 'sheets').length) throw new Error('This file is not an Excel workbook (.xlsx). Old .xls files must be re-saved as .xlsx first.');
  const rl = await k.rels(z, wbPart);
  const th = await z.xml((k.byType(rl, 'theme') || {}).target || 'xl/theme/theme1.xml'), t = import_theme(th);
  const C = { theme: [t.lt1, t.dk1, t.lt2, t.dk2, t.accent1, t.accent2, t.accent3, t.accent4, t.accent5, t.accent6, t.hlink, t.folHlink], idx: IDX.slice() };
  const sx = await z.xml((k.byType(rl, 'styles') || {}).target || 'xl/styles.xml'), S = sx && sx.documentElement;
  const ic = S && S.getElementsByTagNameNS('*', 'indexedColors')[0]; if (ic) ch(ic, 'rgbColor').forEach((c, i) => { const v = at(c, 'rgb'); if (v) C.idx[i] = v.slice(-6); });
  const numFmts = {}; if (S) for (const n of S.getElementsByTagNameNS('*', 'numFmt')) numFmts[at(n, 'numFmtId')] = at(n, 'formatCode');
  const font = f => ({ name: at(c1(f, 'name'), 'val') || 'Calibri', sz: +(at(c1(f, 'sz'), 'val') || 11), b: !!c1(f, 'b') && at(c1(f, 'b'), 'val') !== '0' && at(c1(f, 'b'), 'val') !== 'false', i: !!c1(f, 'i') && at(c1(f, 'i'), 'val') !== '0' && at(c1(f, 'i'), 'val') !== 'false', u: !!c1(f, 'u') && at(c1(f, 'u'), 'val') !== 'none', s: !!c1(f, 'strike') && at(c1(f, 'strike'), 'val') !== '0', color: xColor(c1(f, 'color'), C), va: at(c1(f, 'vertAlign'), 'val') });
  const fonts = S ? ch(c1(S, 'fonts'), 'font').map(font) : []; if (!fonts.length) fonts.push({ name: 'Calibri', sz: 11 });
  const fills = S ? ch(c1(S, 'fills'), 'fill').map(f => {
    const p = c1(f, 'patternFill'), g = c1(f, 'gradientFill');
    if (g) { const st = ch(g, 'stop'); return st.length ? xColor(c1(st[0], 'color'), C) : null; }
    const type = at(p, 'patternType'); if (!p || !type || type === 'none') return null;
    const fg = xColor(c1(p, 'fgColor'), C), bg = xColor(c1(p, 'bgColor'), C);
    if (type === 'solid') return fg || bg || null;
    if (!fg) return null; const mix = /gray125|gray0625/.test(type) ? 0.15 : 0.4, b2 = bg || [1, 1, 1];
    return fg.map((x, i) => x * mix + b2[i] * (1 - mix));
  }) : [];
  const edge = (b, n) => { const e = c1(b, n), st = at(e, 'style'); return st && st !== 'none' ? { st, c: xColor(c1(e, 'color'), C) || [0, 0, 0] } : null; };
  const borders = S ? ch(c1(S, 'borders'), 'border').map(b => ({ l: edge(b, 'left') || edge(b, 'start'), r: edge(b, 'right') || edge(b, 'end'), t: edge(b, 'top'), b: edge(b, 'bottom') })) : [];
  const xfs = S ? ch(c1(S, 'cellXfs'), 'xf').map(x => { const a = c1(x, 'alignment'); return { fmt: numFmts[at(x, 'numFmtId')] ?? BUILTIN[+(at(x, 'numFmtId') || 0)] ?? 'General', font: fonts[+(at(x, 'fontId') || 0)] || fonts[0], fill: fills[+(at(x, 'fillId') || 0)] || null, border: borders[+(at(x, 'borderId') || 0)] || null, h: at(a, 'horizontal'), v: at(a, 'vertical') || 'bottom', wrap: on(a, 'wrapText'), shrink: on(a, 'shrinkToFit'), indent: +(at(a, 'indent') || 0), rot: +(at(a, 'textRotation') || 0) }; }) : [];
  const defXf = xfs[0] || { fmt: 'General', font: fonts[0], v: 'bottom' };
  // shared strings (keeping rich-text runs)
  const ss = []; const sd = await z.xml((k.byType(rl, 'sharedStrings') || {}).target || 'xl/sharedStrings.xml');
  const rich = si => { const rs = ch(si, 'r'); if (!rs.length) return ch(si, 't').map(x => x.textContent).join(''); return { runs: rs.map(r => ({ t: ch(r, 't').map(x => x.textContent).join(''), f: c1(r, 'rPr') ? font(c1(r, 'rPr')) : null })), toString() { return this.runs.map(x => x.t).join(''); } }; };
  if (sd) for (const si of ch(sd.documentElement, 'si')) ss.push(rich(si));
  const d1904 = on(wb.getElementsByTagNameNS('*', 'workbookPr')[0], 'date1904');
  const sheetEls = [...wb.getElementsByTagNameNS('*', 'sheet')], names = {};
  for (const dn of wb.getElementsByTagNameNS('*', 'definedName')) { const n = at(dn, 'name'), ls = at(dn, 'localSheetId'); if (ls != null && /^_xlnm\.(Print_Area|Print_Titles)$/.test(n)) (names[+ls] = names[+ls] || {})[n.slice(6)] = dn.textContent; }
  const sheets = sheetEls.map((s, i) => ({ name: at(s, 'name'), hidden: (at(s, 'state') || 'visible') !== 'visible', part: (rl[at(s, 'r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] || {}).target, names: names[i] || {} }));
  return { z, C, xfs, defXf, fonts, ss, d1904, sheets, rich };
}
function import_theme(th) { // reuse the PowerPoint theme reader shape
  const t = { dk1: '000000', lt1: 'FFFFFF', dk2: '44546A', lt2: 'E7E6E6', accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5', accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47', hlink: '0563C1', folHlink: '954F72' };
  const cs = th && th.getElementsByTagNameNS('*', 'clrScheme')[0];
  if (cs) for (const c of cs.children) { const s = c1(c, 'srgbClr'), y = c1(c, 'sysClr'); const v = s ? at(s, 'val') : y ? (at(y, 'lastClr') || (at(y, 'val') === 'window' ? 'FFFFFF' : '000000')) : null; if (v) t[c.localName] = v; }
  return t;
}

async function parseSheet(W, sh) {
  const k = K(), x = await W.z.xml(sh.part); if (!x) return null;
  const ws = x.documentElement, fp = c1(ws, 'sheetFormatPr');
  const mdw = 7, pxOf = w => Math.trunc(((256 * w + Math.trunc(128 / mdw)) / 256) * mdw);
  const defW = at(fp, 'defaultColWidth') ? pxOf(+at(fp, 'defaultColWidth')) * 0.75 : (+(at(fp, 'baseColWidth') || 8) * 7 + 8) * 0.75;
  const defH = +(at(fp, 'defaultRowHeight') || 15);
  const colW = [], colHidden = [], colStyle = [];
  for (const c of ch(c1(ws, 'cols'), 'col')) for (let i = +at(c, 'min') - 1; i < Math.min(+at(c, 'max'), 16384); i++) { colW[i] = at(c, 'width') != null ? pxOf(+at(c, 'width')) * 0.75 : defW; colHidden[i] = on(c, 'hidden'); if (at(c, 's')) colStyle[i] = +at(c, 's'); }
  const rowH = [], rowCustom = [], rowHidden = [], cells = new Map(); let maxR = -1, maxC = -1, noCache = 0;
  const key = (r, c) => r * 16384 + c;
  for (const r of ch(c1(ws, 'sheetData'), 'row')) {
    const ri = +at(r, 'r') - 1;
    if (at(r, 'ht')) rowH[ri] = +at(r, 'ht'); if (on(r, 'customHeight')) rowCustom[ri] = true; if (on(r, 'hidden')) rowHidden[ri] = true;
    let auto = 0;
    for (const c of ch(r, 'c')) {
      const rc = refRC(at(c, 'r')), ci = rc ? rc[1] : auto; auto = ci + 1;
      const t = at(c, 't'), vEl = c1(c, 'v'), v = vEl ? vEl.textContent : null, xf = W.xfs[+(at(c, 's') || 0)] || W.defXf;
      if ((v == null || v === '') && c1(c, 'f') && t !== 'inlineStr') noCache++;
      let val = '';
      if (t === 's') val = W.ss[+v] ?? ''; else if (t === 'inlineStr') val = W.rich(c1(c, 'is') || c); else if (t === 'b') val = v === '1'; else if (t === 'str' || t === 'e') val = v ?? ''; else if (v != null && v !== '') val = +v;
      const visible = val !== '' || xf.fill || (xf.border && (xf.border.l || xf.border.r || xf.border.t || xf.border.b));
      if (!visible) continue;
      cells.set(key(ri, ci), { v: val, xf, err: t === 'e' });
      if (val !== '' || xf.fill || xf.border) { maxR = Math.max(maxR, ri); maxC = Math.max(maxC, ci); }
    }
  }
  const merges = ch(c1(ws, 'mergeCells'), 'mergeCell').map(m => range(at(m, 'ref'))).filter(Boolean);
  const ps = c1(ws, 'pageSetup'), pm = c1(ws, 'pageMargins'), po = c1(ws, 'printOptions'), spr = c1(c1(ws, 'sheetPr'), 'pageSetUpPr');
  const brks = ch(c1(ws, 'rowBreaks'), 'brk').map(b => +at(b, 'id')), cbrks = ch(c1(ws, 'colBreaks'), 'brk').map(b => +at(b, 'id'));
  // pictures
  const pics = []; let skipped = 0;
  const dEl = c1(ws, 'drawing');
  if (dEl) {
    const srl = await k.rels(W.z, sh.part), dr = srl[at(dEl, 'r:id') || dEl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')];
    const dx = dr && await W.z.xml(dr.target);
    if (dx) {
      const drl = await k.rels(W.z, dr.target);
      for (const a of dx.documentElement.children) {
        if (!/Anchor$/.test(a.localName)) continue;
        const pic = c1(a, 'pic'), from = c1(a, 'from'), to = c1(a, 'to'), ext = c1(a, 'ext'), pos = c1(a, 'pos');
        if (!pic) { skipped++; continue; }
        const blip = pic.getElementsByTagNameNS('*', 'blip')[0], id = blip && (blip.getAttribute('r:embed') || blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed'));
        const tgt = id && drl[id]; if (!tgt || tgt.ext) { skipped++; continue; }
        const anc = e => e && { c: +c1(e, 'col').textContent, co: +c1(e, 'colOff').textContent / 12700, r: +c1(e, 'row').textContent, ro: +c1(e, 'rowOff').textContent / 12700 };
        pics.push({ target: tgt.target, from: anc(from), to: anc(to), ext: ext && { w: +at(ext, 'cx') / 12700, h: +at(ext, 'cy') / 12700 }, pos: pos && { x: +at(pos, 'x') / 12700, y: +at(pos, 'y') / 12700 } });
      }
    }
  }
  return { noCache, cells, key, colW, colHidden, defW, rowH, rowCustom, rowHidden, defH, maxR, maxC, merges, pics, skipped, brks, cbrks,
    setup: { orient: at(ps, 'orientation'), paper: +(at(ps, 'paperSize') || 0), scale: +(at(ps, 'scale') || 100), fitW: at(ps, 'fitToWidth') != null ? +at(ps, 'fitToWidth') : 1, fitH: at(ps, 'fitToHeight') != null ? +at(ps, 'fitToHeight') : 1, fit: on(spr, 'fitToPage'), grid: on(po, 'gridLines'), hc: on(po, 'horizontalCentered'), vc: on(po, 'verticalCentered'), order: at(ps, 'pageOrder'),
      m: pm ? { l: +at(pm, 'left') * 72, r: +at(pm, 'right') * 72, t: +at(pm, 'top') * 72, b: +at(pm, 'bottom') * 72 } : { l: 50.4, r: 50.4, t: 54, b: 54 } } };
}

/* ---------- drawing ---------- */
const PAPER = { 1: [612, 792], 3: [792, 1224], 5: [612, 1008], 8: [841.89, 1190.55], 9: [595.28, 841.89], 11: [419.53, 595.28], 13: [515.91, 728.5] };
const BW = { hair: 0.25, thin: 0.6, dotted: 0.6, dashed: 0.6, dashDot: 0.6, dashDotDot: 0.6, medium: 1.2, mediumDashed: 1.2, mediumDashDot: 1.2, mediumDashDotDot: 1.2, slantDashDot: 1.2, thick: 1.8, double: 0.5 };
const DASH = { dotted: [0.8, 1.6], hair: [0.8, 0.8], dashed: [3, 1.5], mediumDashed: [4, 2], dashDot: [3, 1.5, 0.8, 1.5], mediumDashDot: [4, 2, 1, 2], dashDotDot: [3, 1.5, 0.8, 1.5, 0.8, 1.5], mediumDashDotDot: [4, 2, 1, 2, 1, 2], slantDashDot: [4, 1.5, 1.5, 1.5] };

async function xlsxToPdf(bytes, opts, progress = () => {}) {
  const PL = await TB.pdf.pdfLib(), { PDFDocument, rgb, pushGraphicsState, popGraphicsState, concatTransformationMatrix, rectangle, clip, endPath } = PL;
  const k = K(), W = await parseWorkbook(bytes), pdf = await PDFDocument.create(), fk = await k.fontKit(pdf), imgCache = new Map();
  const want = W.sheets.map((s, i) => i).filter(i => opts.sheet === 'all' ? !W.sheets[i].hidden : String(i) === String(opts.sheet));
  if (!want.length) throw new Error('This workbook has no visible sheets.');
  let skipped = 0, empty = 0, noCache = 0;
  for (const si of want) {
    const sh = W.sheets[si]; progress(`Reading “${sh.name}”…`);
    const D = await parseSheet(W, sh); if (!D) continue; skipped += D.skipped; noCache += D.noCache;
    // printed range
    let R = sh.names.Print_Area && range(sh.names.Print_Area.split(',')[0].split('!').pop().replace(/'/g, ''));
    if (!R) {
      let r1 = D.maxR, c1x = D.maxC;
      for (const m of D.merges) { r1 = Math.max(r1, m.r1); c1x = Math.max(c1x, m.c1); }
      R = { r0: 0, c0: 0, r1, c1: c1x };
    }
    // widths/heights before pictures are placed
    const cw = c => D.colHidden[c] ? 0 : (D.colW[c] ?? D.defW);
    const mergeAt = new Map(), inMerge = new Set();
    for (const m of D.merges) { mergeAt.set(D.key(m.r0, m.c0), m); for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) inMerge.add(D.key(r, c)); }
    const rhBase = r => D.rowHidden[r] ? 0 : (D.rowH[r] ?? D.defH);
    const colX = c => { let x = 0; for (let i = 0; i < c; i++) x += cw(i); return x; };
    const rowY = r => { let y = 0; for (let i = 0; i < r; i++) y += rhBase(i); return y; };
    if (!sh.names.Print_Area) for (const p of D.pics) { // extend range to cover pictures
      if (p.to) { R.r1 = Math.max(R.r1, p.to.r); R.c1 = Math.max(R.c1, p.to.c); }
      else if (p.from && p.ext) { let c = p.from.c, w = p.ext.w + p.from.co; while (w > cw(c) && c < 16383) { w -= cw(c); c++; } let r = p.from.r, h = p.ext.h + p.from.ro; while (h > rhBase(r) && r < 1048575) { h -= rhBase(r); r++; } R.r1 = Math.max(R.r1, r); R.c1 = Math.max(R.c1, c); }
    }
    if (R.r1 < R.r0 || R.c1 < R.c0) { empty++; continue; }
    if ((R.r1 - R.r0 + 1) * (R.c1 - R.c0 + 1) > 3e6) throw new Error(`Sheet “${sh.name}” is too large to convert in the browser (over 3 million cells).`);
    // text styling per cell
    const fontFor = f => { const fam = fk.family(f.name), font = fk.get(fam, f.b, f.i); const narrow = /calibri|aptos|arial narrow|segoe|tahoma|verdana(?!)/i.test(f.name) && fam === 'helv'; return { font, size: Math.max(1, (f.sz || 11) * (narrow ? 0.9 : 1) * (f.va === 'superscript' || f.va === 'subscript' ? 0.7 : 1)), baseSize: (f.sz || 11), color: f.color || [0, 0, 0], u: f.u, s: f.s, rise: f.va === 'superscript' ? (f.sz || 11) * 0.33 : f.va === 'subscript' ? -(f.sz || 11) * 0.12 : 0 }; };
    const clean = (font, t) => String(t).split(/\r?\n/).map(x => fk.clean(font, x)).join('\n');
    const runsOf = (cell, wrap) => {
      const xf = cell.xf, base = xf.font || W.fonts[0];
      if (cell.v && cell.v.runs) return cell.v.runs.map(r => { const f = fontFor(Object.assign({}, base, r.f || {})); const t = wrap ? r.t : r.t.replace(/\r?\n/g, ' '); return Object.assign(f, { text: clean(f.font, t) }); });
      const { text, color } = formatValue(cell.v, xf.fmt, W.d1904), f = fontFor(base);
      if (color) f.color = k.hex01(color);
      const t = wrap ? text : String(text).replace(/\r?\n/g, ' ');
      return [Object.assign(f, { text: clean(f.font, t) })];
    };
    const alignOf = cell => { const h = cell.xf.h; if (h && h !== 'general') return h === 'centerContinuous' ? 'center' : h === 'fill' || h === 'justify' || h === 'distributed' ? 'left' : h; return typeof cell.v === 'number' ? 'right' : typeof cell.v === 'boolean' || cell.err ? 'center' : 'left'; };
    // let unwrapped text in the last columns spill into empty columns to its right, as Excel prints it
    if (!sh.names.Print_Area) {
      let c1x = R.c1;
      for (const [kk, cell] of D.cells) {
        const r = Math.floor(kk / 16384), c = kk % 16384;
        if (c < R.c1 - 8 || typeof cell.v !== 'string' || !cell.v || cell.xf.wrap || inMerge.has(kk) || D.rowHidden[r] || alignOf(cell) !== 'left') continue;
        const need = runsOf(cell, false).reduce((a, x) => a + x.font.widthOfTextAtSize(x.text, x.size), 0) + 4 + cell.xf.indent * 9;
        let e = c, w = cw(c); while (w < need && e < c + 20) { e++; w += cw(e); }
        if (e > c1x) { let ok = true; for (let q = c + 1; q <= e; q++) if (D.cells.get(D.key(r, q))?.v !== undefined && D.cells.get(D.key(r, q)).v !== '') { ok = false; break; } if (ok) c1x = e; }
      }
      R.c1 = c1x;
    }
    // auto row heights for wrapped text / big fonts (rows without a custom height)
    const rowHeight = [];
    for (let r = R.r0; r <= R.r1; r++) {
      let h = rhBase(r);
      if (!D.rowHidden[r] && !D.rowCustom[r]) {
        for (let c = R.c0; c <= R.c1; c++) {
          const cell = D.cells.get(D.key(r, c)); if (!cell || cell.v === '' || inMerge.has(D.key(r, c))) continue;
          const runs = runsOf(cell, cell.xf.wrap), maxSz = Math.max(...runs.map(x => x.baseSize));
          let need = maxSz * 1.36;
          if (cell.xf.wrap) { const w = Math.max(2, cw(c) - 4 - cell.xf.indent * 9); const L = k.buildLines(runs.filter(x => x.text), w, w, maxSz); need = L.reduce((a, l) => a + Math.max(l.asc + l.desc, maxSz * 1.02) * 1.2, 0) + 3; }
          if (need > h) h = need;
        }
        if (D.rowH[r] == null) h = Math.max(h, D.defH);
      }
      rowHeight[r] = h;
    }
    const rh = r => rowHeight[r] ?? rhBase(r);
    // page geometry
    const st = D.setup, hasBorders = [...D.cells.values()].some(c => c.xf.border && (c.xf.border.l || c.xf.border.r || c.xf.border.t || c.xf.border.b));
    const grid = opts.grid === 'show' ? true : opts.grid === 'hide' ? false : opts.grid === 'file' ? st.grid : (st.grid || !hasBorders);
    let paper = opts.paper === 'file' ? (PAPER[st.paper] || PAPER[9]) : opts.paper === 'Letter' ? PAPER[1] : opts.paper === 'Legal' ? PAPER[5] : opts.paper === 'A3' ? PAPER[8] : PAPER[9];
    const m = opts.margins === 'narrow' ? { l: 18, r: 18, t: 27, b: 27 } : opts.margins === 'none' ? { l: 10, r: 10, t: 10, b: 10 } : st.m;
    let contentW = 0; for (let c = R.c0; c <= R.c1; c++) contentW += cw(c);
    let contentH = 0; for (let r = R.r0; r <= R.r1; r++) contentH += rh(r);
    let land;
    if (opts.orient === 'portrait') land = false; else if (opts.orient === 'landscape') land = true;
    else if (opts.orient === 'file' || st.orient) land = st.orient === 'landscape';
    else land = contentW > (paper[0] - m.l - m.r) * 1.05 && contentW > contentH * 0.6;
    const [PW, PH] = land ? [Math.max(...paper), Math.min(...paper)] : [Math.min(...paper), Math.max(...paper)];
    const aw = PW - m.l - m.r, ah = PH - m.t - m.b;
    // print titles (repeat rows at top)
    let titles = null; const pt = sh.names.Print_Titles; if (pt) { const mm = /\$(\d+):\$(\d+)/.exec(pt); if (mm) titles = { r0: +mm[1] - 1, r1: +mm[2] - 1 }; }
    let titleH = 0; if (titles) for (let r = titles.r0; r <= titles.r1; r++) titleH += rh(r);
    let s = 1;
    if (opts.scale === 'width') s = Math.min(1, aw / contentW);
    else if (opts.scale === 'page') s = Math.min(1, aw / contentW, ah / contentH);
    else if (opts.scale === 'file') { if (st.fit) { const sw = st.fitW ? aw * st.fitW / contentW : Infinity, sh2 = st.fitH ? ah * st.fitH / contentH : Infinity; s = Math.min(1, sw, sh2); } else s = Math.min(4, Math.max(0.1, st.scale / 100)); }
    s = Math.max(0.05, s);
    // split into column bands and row bands
    const bands = (from, to, size, avail, manual) => { const out = []; let start = from, acc = 0; for (let i = from; i <= to; i++) { const z = size(i); if (i > start && (acc + z > avail + 0.01 || manual.includes(i))) { out.push([start, i - 1]); start = i; acc = 0; } acc += z; } out.push([start, to]); return out; };
    const colBands = bands(R.c0, R.c1, cw, aw / s, D.cbrks);
    const firstAvail = ah / s, nextAvail = ah / s - (titles ? titleH : 0);
    const rowBands = []; { let start = R.r0, acc = 0, avail = firstAvail; for (let r = R.r0; r <= R.r1; r++) { const z = rh(r); if (r > start && (acc + z > avail + 0.01 || D.brks.includes(r))) { rowBands.push([start, r - 1]); start = r; acc = 0; avail = titles && r > titles.r1 ? nextAvail : firstAvail; } acc += z; } rowBands.push([start, R.r1]); }
    if (colBands.length * rowBands.length > 2000) throw new Error(`Sheet “${sh.name}” would make over 2,000 pages. Try “Fit all columns on one page” or set a print area in Excel.`);
    const order = [];
    if (st.order === 'overThenDown') for (const rb of rowBands) for (const cb of colBands) order.push([rb, cb]); else for (const cb of colBands) for (const rb of rowBands) order.push([rb, cb]);
    const xAt = {}; { let x = 0; for (let c = R.c0; c <= R.c1 + 1; c++) { xAt[c] = x; x += cw(c); } }
    const yAt = {}; { let y = 0; for (let r = R.r0; r <= R.r1 + 1; r++) { yAt[r] = y; y += rh(r); } }
    const X = c => xAt[c] ?? (c < R.c0 ? colX(c) - colX(R.c0) : xAt[R.c1 + 1] + colX(c) - colX(R.c1 + 1));
    const Y = r => yAt[r] ?? (r < R.r0 ? rowY(r) - rowY(R.r0) : yAt[R.r1 + 1] + (rowY(r) - rowY(R.r1 + 1)));
    const cellAt = (r, c) => D.cells.get(D.key(r, c));
    const isEmpty = (r, c) => { const x = cellAt(r, c); return (!x || x.v === '') && !inMerge.has(D.key(r, c)); };
    let pn = 0;
    for (const [[ra, rb], [ca, cb]] of order) {
      pn++; if (pn % 5 === 1) progress(`Drawing “${sh.name}” page ${pn} of ${order.length}…`);
      const page = pdf.addPage([PW, PH]);
      const rowsHere = []; if (titles && ra > titles.r1) for (let r = titles.r0; r <= titles.r1; r++) rowsHere.push(r); for (let r = ra; r <= rb; r++) rowsHere.push(r);
      // per-page y offsets: title rows stacked above the band
      const yOff = new Map(); let yy = 0; for (const r of rowsHere) { yOff.set(r, yy); yy += rh(r); }
      const bandW = X(cb + 1) - X(ca), bandH = yy;
      const left = m.l + (st.hc ? Math.max(0, (aw - bandW * s) / 2) : 0), top = PH - m.t - (st.vc ? Math.max(0, (ah - bandH * s) / 2) : 0);
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(s, 0, 0, s, left, top), rectangle(0, -bandH, bandW, bandH), clip(), endPath());
      // segments: title rows and body rows are separate vertical pieces of the sheet
      const segs = []; if (titles && ra > titles.r1) segs.push([titles.r0, titles.r1]); segs.push([ra, rb]);
      const sx = c => X(c) - X(ca);
      for (const [g0, g1] of segs) {
        const base = yOff.get(g0) - (Y(g0) - Y(R.r0)) , sy = r => base + (Y(r) - Y(R.r0)); // sheet row -> page y (down)
        const segTop = yOff.get(g0), segH = Y(g1 + 1) - Y(g0);
        page.pushOperators(pushGraphicsState(), rectangle(0, -(segTop + segH), bandW, segH), clip(), endPath());
        const rect = (x, y, w, h, color) => page.drawRectangle({ x, y: -(y + h), width: w, height: h, color: rgb(...color) });
        const line = (x1, y1, x2, y2, th, color, dash) => page.drawLine({ start: { x: x1, y: -y1 }, end: { x: x2, y: -y2 }, thickness: th, color: rgb(...color), dashArray: dash });
        // gridlines
        if (grid) {
          const gc = [0.82, 0.82, 0.82];
          for (let c = ca; c <= cb + 1; c++) if (c === ca || cw(c - 1)) line(sx(c), sy(g0), sx(c), sy(g1 + 1), 0.35, gc);
          for (let r = g0; r <= g1 + 1; r++) if (r === g0 || rh(r - 1)) line(0, sy(r), bandW, sy(r), 0.35, gc);
        }
        // merged cells that start outside this band but cover it
        const mergesHere = D.merges.filter(mg => mg.r1 >= g0 && mg.r0 <= g1 && mg.c1 >= ca && mg.c0 <= cb);
        // fills
        for (let r = g0; r <= g1; r++) { if (!rh(r)) continue; for (let c = ca; c <= cb; c++) { if (!cw(c) || inMerge.has(D.key(r, c))) continue; const cell = cellAt(r, c); if (cell && cell.xf.fill) rect(sx(c), sy(r), cw(c), rh(r), cell.xf.fill); } }
        for (const mg of mergesHere) { const cell = cellAt(mg.r0, mg.c0), f = cell && cell.xf.fill; if (f || grid) rect(sx(mg.c0), sy(mg.r0), X(mg.c1 + 1) - X(mg.c0), Y(mg.r1 + 1) - Y(mg.r0), f || [1, 1, 1]); }
        // text
        const drawText = (cell, x0, y0, w0, h0, clipX0, clipW, align) => {
          const xf = cell.xf, wrap = xf.wrap || xf.h === 'justify' || xf.h === 'distributed';
          let runs = runsOf(cell, wrap).filter(x => x.text); if (!runs.length) return;
          const ind = xf.indent * 9, pad = 2, availW = Math.max(2, w0 - 2 * pad - ind);
          let lines = k.buildLines(runs, wrap ? availW : 1e9, wrap ? availW : 1e9, runs[0].baseSize);
          if (xf.shrink && !wrap) { const lw = Math.max(...lines.map(l => l.w)); if (lw > availW) { const f = availW / lw; runs = runs.map(x => Object.assign({}, x, { size: x.size * f, baseSize: x.baseSize * f })); lines = k.buildLines(runs, 1e9, 1e9, runs[0].baseSize); } }
          if (typeof cell.v === 'number' && !wrap && !cell.v.runs && xf.h !== 'fill') { const lw = Math.max(...lines.map(l => l.w)); if (lw > availW + 1 && !/general/i.test(xf.fmt)) { const f = runs[0], hs = '#'.repeat(Math.max(1, Math.floor(availW / f.font.widthOfTextAtSize('#', f.size)))); lines = k.buildLines([Object.assign({}, f, { text: hs })], 1e9, 1e9, f.baseSize); } }
          const lh = l => Math.max(l.asc + l.desc, runs[0].baseSize * 1.02) * (wrap ? 1.2 : 1), total = lines.reduce((a, l) => a + lh(l), 0);
          let y = xf.v === 'top' ? y0 + 2 : xf.v === 'center' || xf.v === 'distributed' || xf.v === 'justify' ? y0 + (h0 - total) / 2 : y0 + h0 - total - 2;
          page.pushOperators(pushGraphicsState(), rectangle(clipX0, -(y0 + h0), clipW, h0), clip(), endPath());
          for (const l of lines) {
            const extra = (lh(l) - l.asc - l.desc) / 2, baseY = y + extra + l.asc;
            k.drawLine(page, l, x0 + pad + (align === 'left' ? ind : 0), -baseY, availW, align, true);
            y += lh(l);
          }
          page.pushOperators(popGraphicsState());
        };
        for (let r = g0; r <= g1; r++) {
          if (!rh(r)) continue;
          for (let c = R.c0; c <= R.c1; c++) {
            const cell = cellAt(r, c); if (!cell || cell.v === '' || !cw(c) || inMerge.has(D.key(r, c))) continue;
            const align = alignOf(cell), wrap = cell.xf.wrap;
            // overflow into empty neighbours (text only, not wrapped)
            let cl = c, cr = c;
            if (!wrap && typeof cell.v !== 'number') {
              const runs = runsOf(cell, false), need = runs.reduce((a, x) => a + x.font.widthOfTextAtSize(x.text, x.size), 0) + 4 + cell.xf.indent * 9;
              const room = () => X(cr + 1) - X(cl);
              if (align === 'left') while (room() < need && cr < R.c1 && isEmpty(r, cr + 1)) cr++;
              else if (align === 'right') while (room() < need && cl > R.c0 && isEmpty(r, cl - 1)) cl--;
              else if (align === 'center') { while (room() < need) { const okR = cr < R.c1 && isEmpty(r, cr + 1), okL = cl > R.c0 && isEmpty(r, cl - 1); if (!okR && !okL) break; if (okR) cr++; if (okL && room() < need) cl--; } }
            }
            if (cr < ca || cl > cb) continue;
            const x0 = sx(c), w0 = cw(c), cx0 = sx(cl), cxw = X(cr + 1) - X(cl);
            if (align === 'center' && (cl !== c || cr !== c)) drawText(cell, cx0, sy(r), cxw, rh(r), cx0, cxw, 'center');
            else if (align === 'right' && cl !== c) drawText(cell, cx0, sy(r), X(c + 1) - X(cl), rh(r), cx0, X(c + 1) - X(cl), 'right');
            else if (align === 'left' && cr !== c) drawText(cell, x0, sy(r), X(cr + 1) - X(c), rh(r), x0, X(cr + 1) - X(c), 'left');
            else drawText(cell, x0, sy(r), w0, rh(r), x0, w0, align);
          }
        }
        for (const mg of mergesHere) { const cell = cellAt(mg.r0, mg.c0); if (!cell || cell.v === '') continue; const w = X(mg.c1 + 1) - X(mg.c0), h = Y(mg.r1 + 1) - Y(mg.r0); drawText(cell, sx(mg.c0), sy(mg.r0), w, h, sx(mg.c0), w, alignOf(cell)); }
        // borders (skip edges inside merged areas)
        const inner = (r, c, side) => { for (const mg of mergesHere) if (r >= mg.r0 && r <= mg.r1 && c >= mg.c0 && c <= mg.c1) { if (side === 'l') return c > mg.c0; if (side === 'r') return c < mg.c1; if (side === 't') return r > mg.r0; return r < mg.r1; } return false; };
        const drawEdge = (e, x1, y1, x2, y2, horiz) => {
          if (!e) return; const th = BW[e.st] ?? 0.6;
          if (e.st === 'double') { const o = 0.9; if (horiz) { line(x1, y1 - o, x2, y2 - o, 0.45, e.c); line(x1, y1 + o, x2, y2 + o, 0.45, e.c); } else { line(x1 - o, y1, x2 - o, y2, 0.45, e.c); line(x1 + o, y1, x2 + o, y2, 0.45, e.c); } return; }
          line(x1, y1, x2, y2, th, e.c, DASH[e.st]);
        };
        for (let r = g0; r <= g1; r++) {
          if (!rh(r)) continue;
          for (let c = ca; c <= cb; c++) {
            if (!cw(c)) continue; const cell = cellAt(r, c), b = cell && cell.xf.border; if (!b) continue;
            const x1 = sx(c), x2 = sx(c + 1), y1 = sy(r), y2 = sy(r + 1);
            if (b.t && !inner(r, c, 't')) drawEdge(b.t, x1, y1, x2, y1, true);
            if (b.b && !inner(r, c, 'b')) drawEdge(b.b, x1, y2, x2, y2, true);
            if (b.l && !inner(r, c, 'l')) drawEdge(b.l, x1, y1, x1, y2, false);
            if (b.r && !inner(r, c, 'r')) drawEdge(b.r, x2, y1, x2, y2, false);
          }
        }
        // pictures
        for (const p of D.pics) {
          let px, py, pw, ph2;
          if (p.from) { px = X(p.from.c) + p.from.co; py = Y(p.from.r) + p.from.ro; if (p.to) { pw = X(p.to.c) + p.to.co - px; ph2 = Y(p.to.r) + p.to.ro - py; } else { pw = p.ext.w; ph2 = p.ext.h; } }
          else if (p.pos) { px = p.pos.x - colX(R.c0); py = p.pos.y - rowY(R.r0); pw = p.ext.w; ph2 = p.ext.h; } else continue;
          const x = px - X(ca), y = base + py; if (pw <= 0 || ph2 <= 0 || x > bandW || x + pw < 0 || y > segTop + segH || y + ph2 < segTop) continue;
          const img = await k.embedImage(pdf, await W.z.get(p.target), imgCache, p.target); if (!img) { skipped++; continue; }
          page.drawImage(img, { x, y: -(y + ph2), width: pw, height: ph2 });
        }
        page.pushOperators(popGraphicsState());
      }
      page.pushOperators(popGraphicsState());
      if (opts.pageNums) { const f = fk.get('helv', false, false), t = `${sh.name} · Page ${pn} of ${order.length}`.replace(/[^\x20-\x7E·]/g, '?'); const tw = f.widthOfTextAtSize(t, 8); page.drawText(t, { x: (PW - tw) / 2, y: Math.max(8, m.b / 2 - 3), size: 8, font: f, color: rgb(0.4, 0.4, 0.4) }); }
    }
  }
  if (!pdf.getPageCount()) throw new Error(empty ? 'The selected sheet' + (want.length > 1 ? 's are' : ' is') + ' empty.' : 'Nothing to convert.');
  return { bytes: await pdf.save(), pages: pdf.getPageCount(), bad: fk.stats.bad, skipped, noCache };
}
TB.office.xlsxToPdf = xlsxToPdf; TB.office.formatValue = formatValue;

/* ---------- tool page ---------- */
TB.add({ name: 'Excel to PDF', slug: 'excel-to-pdf', cat: 'pdf', icon: 'table', pop: 3, tags: ['PDF', 'EXCEL', 'CONVERT'],
  desc: 'Convert Excel spreadsheets (.xlsx) to PDF with formatting, borders, colours and fit-to-page',
  render(el) {
    const sel = (id, label, opts, v) => `<label class="field"><span>${label}</span><select class="inp" id="${id}">${opts.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
    el.innerHTML = `<div id="xpIn"></div>
      <div class="opts" style="margin-top:14px">
        ${sel('xpSheet', 'SHEETS', [['all', 'All visible sheets']], 'all')}
        ${sel('xpScale', 'SCALING', [['width', 'Fit all columns on one page'], ['page', 'Fit each sheet on one page'], ['actual', 'Actual size (100%)'], ['file', 'As set in Excel']], 'width')}
        ${sel('xpOrient', 'ORIENTATION', [['auto', 'Automatic'], ['portrait', 'Portrait'], ['landscape', 'Landscape']], 'auto')}
        ${sel('xpPaper', 'PAGE SIZE', [['file', 'As set in Excel'], ['A4', 'A4'], ['Letter', 'US Letter'], ['Legal', 'US Legal'], ['A3', 'A3']], 'file')}
        ${sel('xpMargins', 'MARGINS', [['file', 'As set in Excel'], ['narrow', 'Narrow'], ['none', 'Minimal']], 'file')}
        ${sel('xpGrid', 'GRIDLINES', [['auto', 'Automatic'], ['show', 'Show'], ['hide', 'Hide'], ['file', 'As set in Excel']], 'auto')}
        <label class="check"><input type="checkbox" id="xpNums">Page numbers</label>
      </div>
      <div class="row" style="margin:12px 0"><button class="btn primary" id="xpGo" disabled>Convert to PDF</button><button class="btn" id="xpDl" disabled>Download PDF</button><span class="note" id="xpN" style="margin:0"></span></div>
      <div class="note">Runs fully in your browser, so nothing is uploaded. Values, number and date formats, fonts, fills, borders, merged cells, column widths, pictures and print areas carry over. Formulas show their last saved result. Charts and shapes are not drawn yet, and fonts are swapped for similar standard PDF fonts. “Automatic” gridlines are shown only on sheets that have no borders of their own.</div>
      <div class="pgrid" id="xpPv"></div>`;
    const $ = s => el.querySelector(s); let file = null, buf = null, out = null, busy = false;
    const note = (m, err) => { $('#xpN').className = 'note' + (err ? ' err' : ''); $('#xpN').textContent = m; };
    const go = async () => {
      if (!buf || busy) return; busy = true; $('#xpGo').disabled = true; $('#xpDl').disabled = true; note('Converting…');
      try {
        const r = await xlsxToPdf(buf.slice(), { sheet: $('#xpSheet').value, scale: $('#xpScale').value, orient: $('#xpOrient').value, paper: $('#xpPaper').value, margins: $('#xpMargins').value, grid: $('#xpGrid').value, pageNums: $('#xpNums').checked }, m => note(m));
        out = r.bytes; $('#xpDl').disabled = false;
        const extra = [r.bad ? `${r.bad} character${r.bad === 1 ? '' : 's'} could not be shown and became “?”` : '', r.skipped ? `${r.skipped} chart${r.skipped === 1 ? '' : 's'} or shape${r.skipped === 1 ? '' : 's'} skipped` : '', r.noCache ? `${r.noCache} formula${r.noCache === 1 ? ' has' : 's have'} no saved result, so ${r.noCache === 1 ? 'it shows' : 'they show'} blank (open and save the file in Excel first)` : ''].filter(Boolean).join(' · ');
        const head = `${r.pages} page${r.pages === 1 ? '' : 's'} · ${U.fmtBytes(out.length)}`;
        note(`${head}${extra ? ' · ' + extra : ''}. Rendering preview…`);
        const shown = await K().preview(out, $('#xpPv'));
        note(`${head}${shown < r.pages ? ` · preview shows the first ${shown}` : ''}${extra ? ' · ' + extra : ''}`);
      } catch (e) { console.error(e); note(e.message, true); $('#xpPv').innerHTML = ''; }
      busy = false; $('#xpGo').disabled = false;
    };
    TB.pdf.dropZone($('#xpIn'), { accept: '.xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.xls', label: 'Drop an Excel file (.xlsx) here or click to choose', onFiles: async fs => {
      file = fs[0]; out = null; $('#xpDl').disabled = true; $('#xpPv').innerHTML = '';
      $('#xpIn .drop').firstChild.textContent = `${file.name} · ${U.fmtBytes(file.size)} (click to change)`;
      try {
        buf = new Uint8Array(await U.readFile(file, 'buffer'));
        const W = await parseWorkbook(buf.slice());
        $('#xpSheet').innerHTML = `<option value="all">All visible sheets (${W.sheets.filter(s => !s.hidden).length})</option>` + W.sheets.map((s, i) => `<option value="${i}">${U.esc(s.name)}${s.hidden ? ' (hidden)' : ''}</option>`).join('');
        $('#xpGo').disabled = false; go();
      } catch (e) { console.error(e); buf = null; note(e.message, true); }
    } });
    $('#xpGo').onclick = go;
    ['#xpSheet', '#xpScale', '#xpOrient', '#xpPaper', '#xpMargins', '#xpGrid', '#xpNums'].forEach(id => { $(id).onchange = () => { if (buf) go(); }; });
    $('#xpDl').onclick = () => out && U.download(stem(file.name) + ($('#xpSheet').value === 'all' ? '' : '-' + ($('#xpSheet').selectedOptions[0].textContent.replace(/[\\/:*?"<>|]/g, '_'))) + '.pdf', new Blob([out], { type: 'application/pdf' }));
  } });
})();
