/* Color, CSS units, hex viewer, image generators, playgrounds. */
'use strict';
(function () {
const kvCopy = el => el.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy) U.copy(c.dataset.copy); });
const $$ = (el) => s => el.querySelector(s);

/* ---------- color ---------- */
const cctx = document.createElement('canvas').getContext('2d');
function parseColor(str) {
  str = String(str).trim(); if (!str) return null;
  if (/^[0-9a-f]{3,8}$/i.test(str)) str = '#' + str;
  cctx.fillStyle = '#010203'; cctx.fillStyle = str; const a = cctx.fillStyle;
  cctx.fillStyle = '#040506'; cctx.fillStyle = str; const b = cctx.fillStyle;
  if (a !== b) return null;
  if (a[0] === '#') return { r: parseInt(a.slice(1, 3), 16), g: parseInt(a.slice(3, 5), 16), b: parseInt(a.slice(5, 7), 16), a: 1 };
  const m = a.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] };
  // browsers that keep modern syntaxes (e.g. oklch) as-is: rasterize to read back
  cctx.clearRect(0, 0, 1, 1); cctx.fillRect(0, 0, 1, 1); const d = cctx.getImageData(0, 0, 1, 1).data;
  return { r: d[0], g: d[1], b: d[2], a: +(d[3] / 255).toFixed(3) };
}
const hex2 = n => Math.round(n).toString(16).padStart(2, '0');
const toHex = c => '#' + hex2(c.r) + hex2(c.g) + hex2(c.b) + (c.a < 1 ? hex2(c.a * 255) : '');
function toHsl({ r, g, b }) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s: s * 100, l: l * 100 }; }
function toHsv({ r, g, b }) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s: mx ? d / mx * 100 : 0, v: mx * 100 }; }
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function toOklch({ r, g, b }) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.sqrt(a * a + bb * bb); let H = Math.atan2(bb, a) * 180 / Math.PI; if (H < 0) H += 360;
  return { L: L * 100, C, H: C < 0.0001 ? 0 : H };
}
const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const f1 = n => +n.toFixed(1), f3 = n => +n.toFixed(3);
function colorFormats(c) {
  const hsl = toHsl(c), hsv = toHsv(c), ok = toOklch(c), k = 1 - Math.max(c.r, c.g, c.b) / 255;
  const cmyk = k === 1 ? [0, 0, 0, 100] : [c.r, c.g, c.b].map(v => Math.round((1 - v / 255 - k) / (1 - k) * 100)).concat(Math.round(k * 100));
  const al = c.a < 1 ? ` / ${f3(c.a)}` : '';
  return [['HEX', toHex(c)], ['RGB', `rgb(${c.r} ${c.g} ${c.b}${al})`], ['RGB (legacy)', c.a < 1 ? `rgba(${c.r}, ${c.g}, ${c.b}, ${f3(c.a)})` : `rgb(${c.r}, ${c.g}, ${c.b})`], ['HSL', `hsl(${f1(hsl.h)} ${f1(hsl.s)}% ${f1(hsl.l)}%${al})`], ['HSV / HSB', `${f1(hsv.h)}°, ${f1(hsv.s)}%, ${f1(hsv.v)}%`], ['OKLCH', `oklch(${f1(ok.L)}% ${f3(ok.C)} ${f1(ok.H)}${al})`], ['CMYK', `${cmyk.join('%, ')}%`], ['Integer', String((c.r << 16) + (c.g << 8) + c.b)], ['Contrast vs white', f1(contrast(c, { r: 255, g: 255, b: 255 })) + ':1'], ['Contrast vs black', f1(contrast(c, { r: 0, g: 0, b: 0 })) + ':1']];
}
U.parseColor = parseColor; U.toHex = toHex;
TB.add({ name: 'Color Picker', desc: 'Pick and convert HEX, RGB, HSL, HSV and OKLCH', icon: 'palette', pop: 8,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>PICK</span><input type="color" class="inp" id="cp" value="#b8a7ff"></label><label class="field wide"><span>OR TYPE ANY CSS COLOR</span><input class="inp mono" id="ct" value="#b8a7ff" spellcheck="false" placeholder="#ff6b5e, rgb(…), hsl(…), oklch(…), tomato"></label>${window.EyeDropper ? '<button class="btn sm" id="ce">Eyedropper</button>' : ''}</div>
      <div class="panes"><div class="stack"><div class="swatch" id="cs"></div><div><div class="lbl2" style="margin-bottom:6px">TINTS & SHADES (click to use)</div><div class="row" id="csh" style="gap:4px"></div></div></div><div id="co"></div></div><div class="note" id="cn">Click a value to copy it.</div>`;
    const $ = $$(el);
    const show = (c, from) => {
      $('#cs').style.background = toHex(c); if (from !== 'pick') $('#cp').value = toHex({ ...c, a: 1 }).slice(0, 7);
      $('#co').innerHTML = U.kv(colorFormats(c)); $('#cn').className = 'note'; $('#cn').textContent = 'Click a value to copy it.';
      const hsl = toHsl(c);
      $('#csh').innerHTML = [95, 85, 75, 65, 55, 45, 35, 25, 15, 8].map(l => { cctx.fillStyle = `hsl(${hsl.h} ${hsl.s}% ${l}%)`; const hx = cctx.fillStyle; return `<button title="${hx}" data-set="${hx}" style="width:34px;height:34px;border-radius:6px;border:2px solid var(--ink);background:${hx};cursor:pointer"></button>`; }).join('');
    };
    $('#cp').oninput = () => { $('#ct').value = $('#cp').value; show(parseColor($('#cp').value), 'pick'); };
    $('#ct').oninput = () => { const c = parseColor($('#ct').value); if (c) show(c); else { $('#cn').className = 'note err'; $('#cn').textContent = 'Not a color the browser understands.'; } };
    el.addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (b) { $('#ct').value = b.dataset.set; show(parseColor(b.dataset.set)); } });
    if ($('#ce')) $('#ce').onclick = async () => { try { const r = await new EyeDropper().open(); $('#ct').value = r.sRGBHex; show(parseColor(r.sRGBHex)); } catch {} };
    kvCopy(el); show(parseColor('#b8a7ff'));
  } });
TB.add({ name: 'Contrast Checker', desc: 'WCAG 2 contrast ratio for text and UI', icon: 'contrast', pop: 10.5,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>TEXT</span><input type="color" class="inp" id="fgp" value="#111111"></label><label class="field"><span></span><input class="inp mono" id="fg" value="#111111" style="width:130px"></label>
      <button class="btn sm" id="sw">⇄ Swap</button><label class="field"><span>BACKGROUND</span><input type="color" class="inp" id="bgp" value="#b8a7ff"></label><label class="field"><span></span><input class="inp mono" id="bg" value="#b8a7ff" style="width:130px"></label></div>
      <div class="panes"><div class="card" id="pv" style="padding:26px"><div style="font-size:30px;font-weight:800;letter-spacing:-.02em">Large heading text</div><p style="font-size:16px;margin-top:6px">Normal body text at 16px. The quick brown fox jumps over the lazy dog.</p><p style="font-size:13px;margin-top:6px">Small 13px text for captions and labels.</p><button style="margin-top:12px;padding:6px 12px;border:2px solid currentColor;border-radius:6px;background:transparent;color:inherit;font-weight:700">Button</button></div>
      <div class="card"><div class="lbl2">CONTRAST RATIO</div><div class="big-out" id="cr"></div><div id="cres" style="margin-top:10px"></div><div class="note" id="sug"></div></div></div>`;
    const $ = $$(el);
    const upd = () => {
      const f = parseColor($('#fg').value), b = parseColor($('#bg').value); if (!f || !b) { $('#cr').textContent = '—'; return; }
      $('#fgp').value = toHex({ ...f, a: 1 }).slice(0, 7); $('#bgp').value = toHex({ ...b, a: 1 }).slice(0, 7);
      $('#pv').style.color = toHex(f); $('#pv').style.background = toHex(b);
      const r = contrast(f, b); $('#cr').textContent = r.toFixed(2) + ':1';
      const pass = (ok, l) => `<tr><td>${l}</td><td><span class="badge ${ok ? 'ok' : 'bad'}">${ok ? 'PASS' : 'FAIL'}</span></td></tr>`;
      $('#cres').innerHTML = `<table class="kv">${pass(r >= 4.5, 'AA normal text (4.5:1)')}${pass(r >= 3, 'AA large text (3:1)')}${pass(r >= 7, 'AAA normal text (7:1)')}${pass(r >= 4.5, 'AAA large text (4.5:1)')}${pass(r >= 3, 'UI components & graphics (3:1)')}</table>`;
      if (r < 4.5) { const hsl = toHsl(f), dark = lum(b) > 0.18; let best = null; for (let l = hsl.l; dark ? l >= 0 : l <= 100; l += dark ? -1 : 1) { cctx.fillStyle = `hsl(${hsl.h} ${hsl.s}% ${l}%)`; const c = parseColor(cctx.fillStyle); if (contrast(c, b) >= 4.5) { best = toHex(c); break; } } $('#sug').innerHTML = best ? `Closest passing text color: <span class="mono copyable" data-copy="${best}">${best}</span>` : ''; } else $('#sug').textContent = '';
    };
    $('#fgp').oninput = () => { $('#fg').value = $('#fgp').value; upd(); }; $('#bgp').oninput = () => { $('#bg').value = $('#bgp').value; upd(); };
    $('#fg').oninput = upd; $('#bg').oninput = upd;
    $('#sw').onclick = () => { const t = $('#fg').value; $('#fg').value = $('#bg').value; $('#bg').value = t; upd(); };
    kvCopy(el); upd();
  } });

/* ---------- CSS units ---------- */
TB.add({ name: 'CSS clamp() Generator', desc: 'Fluid font sizes and spacing between two viewport widths', icon: 'ruler', pop: 51, noInput: true,
  options: [{ id: 'min', label: 'Min size (px)', type: 'number', value: 16 }, { id: 'max', label: 'Max size (px)', type: 'number', value: 24 }, { id: 'vmin', label: 'Min viewport (px)', type: 'number', value: 375 }, { id: 'vmax', label: 'Max viewport (px)', type: 'number', value: 1280 }, { id: 'root', label: 'Root font (px)', type: 'number', value: 16 }, { id: 'prop', label: 'Property', value: 'font-size', width: 120 }],
  run(s, o) {
    if (o.vmax <= o.vmin) throw new Error('Max viewport must be larger than min viewport');
    const slope = (o.max - o.min) / (o.vmax - o.vmin), icpt = o.min - slope * o.vmin, rem = v => +(v / o.root).toFixed(4);
    const lo = Math.min(o.min, o.max), hi = Math.max(o.min, o.max);
    const val = `clamp(${rem(lo)}rem, ${rem(icpt)}rem + ${+(slope * 100).toFixed(4)}vw, ${rem(hi)}rem)`;
    return { out: `${o.prop}: ${val};`, note: `${o.min}px at ${o.vmin}px wide → ${o.max}px at ${o.vmax}px wide. At 768px: ${(icpt + slope * 768).toFixed(1)}px.` };
  } });
TB.add({ name: 'PX ⇄ REM / EM Converter', desc: 'Pixels to rem and em (and back) for any root size', icon: 'ruler', pop: 40.5, html: true,
  options: [{ id: 'root', label: 'Root / parent font size (px)', type: 'number', value: 16 }], inLabel: 'VALUES (e.g. 24px, 1.5rem, 12)', sample: '12px\n14\n16px\n1.25rem\n2em\n40px',
  run(s, o) {
    const rows = s.split(/[\n,]+/).map(x => x.trim()).filter(Boolean).map(v => {
      const m = v.match(/^(-?[\d.]+)\s*(px|rem|em)?$/i); if (!m) return [v, '?', '?', '?'];
      const n = +m[1], u = (m[2] || 'px').toLowerCase(), px = u === 'px' ? n : n * o.root;
      return [v, +px.toFixed(3) + 'px', +(px / o.root).toFixed(4) + 'rem', +(px / o.root).toFixed(4) + 'em'];
    });
    return { html: U.table(['Input', 'px', 'rem', 'em'], rows), copy: rows.map(r => r.join('\t')).join('\n') };
  } });
TB.add({ name: 'Viewport Unit Calculator', desc: 'vw, vh, vmin and vmax to pixels and back', icon: 'ruler', pop: 118, html: true, noInput: true,
  options: [{ id: 'w', label: 'Viewport width (px)', type: 'number', value: 1440 }, { id: 'h', label: 'Viewport height (px)', type: 'number', value: 900 }, { id: 'v', label: 'Value', type: 'number', value: 50, step: 'any' }, { id: 'u', label: 'Unit', type: 'select', options: ['px', 'vw', 'vh', 'vmin', 'vmax'], value: 'vw' }],
  run(s, o) {
    const mn = Math.min(o.w, o.h), mx = Math.max(o.w, o.h), per = { vw: o.w / 100, vh: o.h / 100, vmin: mn / 100, vmax: mx / 100, px: 1 };
    const px = o.v * per[o.u];
    return { html: U.kv([['Pixels', +px.toFixed(3) + 'px'], ['vw', +(px / per.vw).toFixed(4) + 'vw'], ['vh', +(px / per.vh).toFixed(4) + 'vh'], ['vmin', +(px / per.vmin).toFixed(4) + 'vmin'], ['vmax', +(px / per.vmax).toFixed(4) + 'vmax'], ['Your viewport now', `${innerWidth} × ${innerHeight}px`]]), note: 'Click a value to copy it.' };
  } });
TB.add({ name: '8px Grid Calculator', desc: 'Snap sizes to an 8-point (or any) grid', icon: 'grid', pop: 119, html: true,
  options: [{ id: 'base', label: 'Grid base (px)', type: 'number', value: 8, min: 1 }], inLabel: 'SIZES (px)', sample: '13\n22\n37\n50\n101',
  run(s, o) {
    const b = Math.max(1, o.base);
    const rows = s.split(/[\s,]+/).filter(Boolean).map(v => { const n = parseFloat(v); if (isNaN(n)) return [v, '?', '?', '?']; return [n + 'px', Math.floor(n / b) * b + 'px', Math.round(n / b) * b + 'px', Math.ceil(n / b) * b + 'px']; });
    const scale = Array.from({ length: 12 }, (_, i) => (i + 1) * b + 'px').join('  ');
    return { html: U.table(['Size', 'Round down', 'Nearest', 'Round up'], rows) + `<p class="note">Scale: ${scale}</p>` };
  } });
TB.add({ name: 'Golden Ratio Calculator', desc: 'Split a size by φ and build a modular type scale', icon: 'ruler', pop: 120, html: true, noInput: true,
  options: [{ id: 'a', label: 'Size', type: 'number', value: 960, step: 'any' }, { id: 'base', label: 'Type scale base (px)', type: 'number', value: 16 }, { id: 'ratio', label: 'Scale ratio', type: 'select', options: [['1.618', 'Golden ratio 1.618'], ['1.5', 'Perfect fifth 1.5'], ['1.333', 'Perfect fourth 1.333'], ['1.25', 'Major third 1.25'], ['1.2', 'Minor third 1.2'], ['1.125', 'Major second 1.125']], value: '1.618' }],
  run(s, o) {
    const φ = (1 + Math.sqrt(5)) / 2, a = o.a, r = +o.ratio;
    const scale = [-2, -1, 0, 1, 2, 3, 4, 5].map(i => [i === 0 ? 'base' : (i > 0 ? '+' : '') + i, +(o.base * r ** i).toFixed(2) + 'px', +(r ** i).toFixed(3) + 'rem']);
    return { html: U.kv([['φ (phi)', φ.toFixed(6)], ['Larger (a × φ)', +(a * φ).toFixed(3)], ['Smaller (a ÷ φ)', +(a / φ).toFixed(3)], ['Split into', `${+(a / φ).toFixed(3)} + ${+(a - a / φ).toFixed(3)}`], ['As %', '61.803% / 38.197%']]) + '<div class="lbl2" style="margin:14px 0 6px">TYPE SCALE</div>' + U.table(['Step', 'Size', 'rem (16px root)'], scale) };
  } });

/* ---------- hex viewer ---------- */
TB.add({ name: 'Hex Viewer', desc: 'Raw bytes of any file in hex and ASCII, with search and an inspector', icon: 'binary', pop: 121,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="btn sm">Open file<input type="file" hidden id="hf"></label><span class="note" style="margin:0" id="hinfo">Showing sample text. Open any file to inspect it.</span>
      <label class="field"><span>SEARCH (TEXT OR HEX)</span><input class="inp mono" id="hq" placeholder="PNG or 89 50 4E 47" style="width:200px"></label><button class="btn sm" id="hs">Find next</button>
      <button class="btn sm" id="hp">◀ Prev</button><button class="btn sm" id="hn">Next ▶</button><span class="note" style="margin:0" id="hpg"></span></div>
      <div class="panes" style="grid-template-columns:1fr 280px"><div class="io hexdump" id="hd" style="min-height:420px"></div><div class="card"><div class="lbl2" style="margin-bottom:8px">INSPECTOR</div><div id="hi" class="note">Click a byte.</div></div></div>`;
    const $ = $$(el); const PAGE = 4096;
    let bytes = U.enc('Hello, KitGully! 👋\nThis is a hex viewer.\n\x00\x01\x02\xff'), page = 0, sel = -1;
    const draw = () => {
      const start = page * PAGE, end = Math.min(bytes.length, start + PAGE); let html = '';
      for (let o = start; o < end; o += 16) {
        let hx = '', as = '';
        for (let i = 0; i < 16; i++) { const p = o + i; if (p < end) { const b = bytes[p]; hx += `<span class="b${p === sel ? ' sel' : ''}" data-o="${p}">${b.toString(16).padStart(2, '0')}</span>${i === 7 ? '  ' : ' '}`; as += `<span class="b${p === sel ? ' sel' : ''}" data-o="${p}">${b >= 32 && b < 127 ? U.esc(String.fromCharCode(b)) : '.'}</span>`; } else { hx += '   ' + (i === 7 ? ' ' : ''); } }
        html += `<span style="color:var(--ink-4)">${o.toString(16).padStart(8, '0')}</span>  ${hx} ${as}\n`;
      }
      $('#hd').innerHTML = html || '<span class="note">Empty file</span>';
      const pages = Math.max(1, Math.ceil(bytes.length / PAGE)); $('#hpg').textContent = `Page ${page + 1} / ${pages} · ${bytes.length.toLocaleString()} bytes`;
    };
    const inspect = o => {
      sel = o; const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), rows = [['Offset', `${o} (0x${o.toString(16)})`], ['Binary', bytes[o].toString(2).padStart(8, '0')], ['uint8 / int8', `${dv.getUint8(o)} / ${dv.getInt8(o)}`]];
      const t = (n, f) => { if (o + n <= bytes.length) rows.push(...f()); };
      t(2, () => [['uint16 LE / BE', `${dv.getUint16(o, true)} / ${dv.getUint16(o)}`], ['int16 LE', String(dv.getInt16(o, true))]]);
      t(4, () => [['uint32 LE / BE', `${dv.getUint32(o, true)} / ${dv.getUint32(o)}`], ['int32 LE', String(dv.getInt32(o, true))], ['float32 LE', String(dv.getFloat32(o, true))]]);
      t(8, () => [['int64 LE', dv.getBigInt64(o, true).toString()], ['float64 LE', String(dv.getFloat64(o, true))]]);
      $('#hi').innerHTML = U.kv(rows); draw();
    };
    $('#hd').onclick = e => { const b = e.target.closest('[data-o]'); if (b) inspect(+b.dataset.o); };
    $('#hp').onclick = () => { if (page > 0) { page--; draw(); } };
    $('#hn').onclick = () => { if ((page + 1) * PAGE < bytes.length) { page++; draw(); } };
    $('#hs').onclick = () => {
      const q = $('#hq').value.trim(); if (!q) return;
      let needle; try { needle = /^([0-9a-f]{2}\s*)+$/i.test(q) && q.replace(/\s/g, '').length % 2 === 0 ? U.unhex(q) : U.enc(q); } catch { needle = U.enc(q); }
      for (let i = sel + 1; i <= bytes.length - needle.length; i++) { let ok = true; for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle[j]) { ok = false; break; } if (ok) { page = Math.floor(i / PAGE); inspect(i); el.querySelector('.b.sel')?.scrollIntoView({ block: 'center' }); return; } }
      toast(sel >= 0 ? 'No more matches (search starts after the selected byte)' : 'Not found'); sel = -1;
    };
    $('#hf').onchange = async e => { const f = e.target.files[0]; if (!f) return; bytes = await U.readFile(f, 'buffer'); page = 0; sel = -1; $('#hinfo').textContent = `${f.name} · ${f.type || 'unknown type'}`; $('#hi').textContent = 'Click a byte.'; draw(); };
    kvCopy(el); draw();
  } });

/* ---------- image helpers ---------- */
function dropZone(el, accept, multiple, onFiles, label) {
  el.innerHTML = `<label class="drop"><input type="file" hidden accept="${accept}" ${multiple ? 'multiple' : ''}><div><div style="font-size:15px">${label || 'Drop an image here or click to choose'}</div><div class="note">Processed on your device, never uploaded.</div></div></label>`;
  const d = el.querySelector('.drop'), inp = el.querySelector('input');
  inp.onchange = () => inp.files.length && onFiles([...inp.files]);
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
  d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]); };
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function blobBytes(b) { return new Uint8Array(await b.arrayBuffer()); }
function drawContain(ctx, img, size, pad, bg) {
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size); }
  const inner = size * (1 - 2 * pad), sc = Math.min(inner / img.width, inner / img.height), w = img.width * sc, h = img.height * sc;
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
}
function letterImage(text, bg, fg, radius, font) {
  const c = canvasOf(512, 512), x = c.getContext('2d');
  x.fillStyle = bg; const r = radius / 100 * 256; x.beginPath(); x.roundRect(0, 0, 512, 512, r); x.fill();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const t = text.slice(0, 3) || 'T'; let size = t.length === 1 ? 330 : t.length === 2 ? 250 : 180;
  x.font = `800 ${size}px ${font}`; x.fillText(t, 256, 272);
  return c;
}
function buildIco(pngs) {
  const head = new DataView(new ArrayBuffer(6 + 16 * pngs.length)); head.setUint16(2, 1, true); head.setUint16(4, pngs.length, true);
  let off = 6 + 16 * pngs.length;
  pngs.forEach((p, i) => { const b = 6 + 16 * i; head.setUint8(b, p.size >= 256 ? 0 : p.size); head.setUint8(b + 1, p.size >= 256 ? 0 : p.size); head.setUint16(b + 4, 1, true); head.setUint16(b + 6, 32, true); head.setUint32(b + 8, p.data.length, true); head.setUint32(b + 12, off, true); off += p.data.length; });
  return new Blob([head.buffer, ...pngs.map(p => p.data)], { type: 'image/x-icon' });
}

TB.add({ name: 'Favicon Generator', desc: 'favicon.ico, PNG and PWA icons from a logo or a letter', tags: ['IMAGE', 'SVG'], icon: 'image', pop: 13,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>SOURCE</span><select class="inp" id="fs"><option value="letter">Letter / text</option><option value="image">Upload image</option></select></label>
      <span id="fl" class="row"><label class="field"><span>TEXT</span><input class="inp" id="ft" value="T" style="width:70px" maxlength="3"></label><label class="field"><span>BACKGROUND</span><input type="color" class="inp" id="fb" value="#b8a7ff"></label><label class="field"><span>TEXT COLOR</span><input type="color" class="inp" id="fc" value="#111111"></label><label class="field"><span>ROUNDNESS %</span><input class="inp" type="number" id="fr" value="22" min="0" max="100" style="width:70px"></label></span>
      <span id="fi" hidden style="flex:1"></span></div>
      <div class="pane-h"><span>PREVIEW</span><div class="pane-acts"><button class="btn sm primary" id="fzip">Download all (.zip)</button><button class="btn sm" id="fico">favicon.ico</button></div></div><div class="thumbs card" id="fp"></div>
      <div class="pane-h" style="margin-top:16px"><span>ADD TO YOUR &lt;head&gt;</span><button class="btn sm" id="fcopy">Copy</button></div><textarea class="io short" id="fh" readonly></textarea>`;
    const $ = $$(el); let src = null; const SIZES = [16, 32, 48, 180, 192, 512];
    dropZone($('#fi'), 'image/*', false, async fs => { src = await U.loadImage(URL.createObjectURL(fs[0])); render(); });
    let files = [];
    const render = async () => {
      const mode = $('#fs').value; $('#fl').hidden = mode !== 'letter'; $('#fi').hidden = mode !== 'image';
      const img = mode === 'letter' ? letterImage($('#ft').value, $('#fb').value, $('#fc').value, +$('#fr').value, 'Inter, Arial, sans-serif') : src;
      if (!img) { $('#fp').innerHTML = '<div class="note">Upload an image (square works best; SVG and PNG with transparency are ideal).</div>'; files = []; return; }
      files = []; $('#fp').innerHTML = '';
      for (const s of SIZES) {
        const c = canvasOf(s, s), x = c.getContext('2d'); drawContain(x, img, s, 0, s === 180 && mode === 'image' ? '#ffffff' : null);
        const data = await blobBytes(await U.canvasBlob(c));
        const name = s === 180 ? 'apple-touch-icon.png' : s >= 192 ? `icon-${s}.png` : `favicon-${s}x${s}.png`;
        files.push({ name, data, size: s });
        const fig = document.createElement('figure'); const show = c; show.style.width = Math.min(s, 96) + 'px'; show.style.height = Math.min(s, 96) + 'px'; fig.append(show); fig.insertAdjacentHTML('beforeend', `<figcaption>${s}×${s}</figcaption>`); $('#fp').append(fig);
      }
      const ico = await blobBytes(buildIco(files.filter(f => f.size <= 48)));
      files.push({ name: 'favicon.ico', data: ico });
      const manifest = JSON.stringify({ name: 'My Site', short_name: 'Site', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }], theme_color: $('#fb').value, background_color: '#ffffff', display: 'standalone' }, null, 2);
      files.push({ name: 'site.webmanifest', data: U.enc(manifest) });
      $('#fh').value = `<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">`;
    };
    el.querySelectorAll('#fs,#ft,#fb,#fc,#fr').forEach(f => f.addEventListener('input', render));
    $('#fzip').onclick = () => files.length && U.download('favicons.zip', U.zip(files.map(f => ({ name: f.name, data: f.data }))));
    $('#fico').onclick = () => { const f = files.find(x => x.name === 'favicon.ico'); if (f) U.download('favicon.ico', new Blob([f.data], { type: 'image/x-icon' })); };
    $('#fcopy').onclick = () => U.copy($('#fh').value);
    render();
  } });
TB.add({ name: 'App Icon Generator', desc: 'Every iOS and Android launcher icon size from one image', tags: ['IMAGE', 'SVG'], icon: 'image', pop: 46,
  render(el) {
    el.innerHTML = `<div id="ad"></div><div class="opts" style="margin-top:14px"><label class="field"><span>BACKGROUND (iOS icons can't be transparent)</span><input type="color" class="inp" id="abg" value="#ffffff"></label><label class="field"><span>PADDING %</span><input class="inp" type="number" id="apad" value="0" min="0" max="30" style="width:70px"></label><button class="btn primary" id="az" disabled>Download all (.zip)</button></div><div class="thumbs card" id="ap"><div class="note">Upload a square image, at least 1024×1024 for best results.</div></div>`;
    const $ = $$(el); let img = null, files = [];
    const SET = [['ios/AppIcon-20@2x.png', 40], ['ios/AppIcon-20@3x.png', 60], ['ios/AppIcon-29@2x.png', 58], ['ios/AppIcon-29@3x.png', 87], ['ios/AppIcon-40@2x.png', 80], ['ios/AppIcon-40@3x.png', 120], ['ios/AppIcon-60@2x.png', 120], ['ios/AppIcon-60@3x.png', 180], ['ios/AppIcon-76.png', 76], ['ios/AppIcon-76@2x.png', 152], ['ios/AppIcon-83.5@2x.png', 167], ['ios/AppIcon-1024.png', 1024], ['android/mipmap-mdpi/ic_launcher.png', 48], ['android/mipmap-hdpi/ic_launcher.png', 72], ['android/mipmap-xhdpi/ic_launcher.png', 96], ['android/mipmap-xxhdpi/ic_launcher.png', 144], ['android/mipmap-xxxhdpi/ic_launcher.png', 192], ['android/play-store-512.png', 512]];
    const render = async () => {
      if (!img) return; files = []; $('#ap').innerHTML = '';
      for (const [name, s] of SET) {
        const c = canvasOf(s, s), x = c.getContext('2d'); drawContain(x, img, s, +$('#apad').value / 100, name.startsWith('ios') ? $('#abg').value : null);
        files.push({ name, data: await blobBytes(await U.canvasBlob(c)) });
        c.style.width = c.style.height = Math.min(s, 72) + 'px'; const fig = document.createElement('figure'); fig.append(c); fig.insertAdjacentHTML('beforeend', `<figcaption>${s}px</figcaption>`); $('#ap').append(fig);
      }
      $('#az').disabled = false;
    };
    dropZone($('#ad'), 'image/*', false, async fs => { img = await U.loadImage(URL.createObjectURL(fs[0])); if (img.width !== img.height) toast('Image is not square; it will be centered'); render(); });
    $('#abg').oninput = render; $('#apad').oninput = render;
    $('#az').onclick = () => U.download('app-icons.zip', U.zip(files));
  } });
TB.add({ name: 'Sprite Sheet Generator', desc: 'Pack icons or frames into one PNG with CSS and JSON', tags: ['IMAGE'], icon: 'grid', pop: 122,
  render(el) {
    el.innerHTML = `<div id="sd"></div><div class="opts" style="margin-top:14px"><label class="field"><span>COLUMNS (0 = auto)</span><input class="inp" type="number" id="sc" value="0" min="0" style="width:70px"></label><label class="field"><span>PADDING (px)</span><input class="inp" type="number" id="sp" value="2" min="0" style="width:70px"></label><label class="field"><span>CSS PREFIX</span><input class="inp" id="sx" value="sprite" style="width:100px"></label><button class="btn primary" id="sdl" disabled>Download PNG</button><button class="btn" id="sz" disabled>Download all (.zip)</button></div>
      <div class="panes"><div class="card" style="overflow:auto"><div class="thumbs" id="sv"><div class="note">Choose several images (icons, animation frames…).</div></div></div><div class="pane"><div class="pane-h"><span>CSS</span><button class="btn sm" id="scc">Copy</button></div><textarea class="io short" id="scss" readonly></textarea><div class="pane-h" style="margin-top:10px"><span>JSON</span></div><textarea class="io short" id="sj" readonly></textarea></div></div>`;
    const $ = $$(el); let imgs = [], blob = null;
    const render = async () => {
      if (!imgs.length) return;
      const pad = Math.max(0, +$('#sp').value), cw = Math.max(...imgs.map(i => i.img.width)), ch = Math.max(...imgs.map(i => i.img.height));
      const cols = +$('#sc').value > 0 ? +$('#sc').value : Math.ceil(Math.sqrt(imgs.length)), rows = Math.ceil(imgs.length / cols);
      const c = canvasOf(cols * (cw + pad) - pad, rows * (ch + pad) - pad), x = c.getContext('2d'); const frames = {}, pre = $('#sx').value.trim() || 'sprite';
      let css = `.${pre} { display: inline-block; background-image: url("sprite.png"); background-repeat: no-repeat; }\n`;
      imgs.forEach((it, i) => { const px = (i % cols) * (cw + pad), py = Math.floor(i / cols) * (ch + pad); x.drawImage(it.img, px, py); const n = TB.slugify(it.name.replace(/\.[^.]+$/, '')) || 'img-' + i; frames[n] = { x: px, y: py, w: it.img.width, h: it.img.height }; css += `.${pre}-${n} { width: ${it.img.width}px; height: ${it.img.height}px; background-position: -${px}px -${py}px; }\n`; });
      blob = await U.canvasBlob(c); c.style.maxWidth = '100%'; $('#sv').innerHTML = ''; $('#sv').append(c);
      $('#scss').value = css; $('#sj').value = JSON.stringify({ meta: { image: 'sprite.png', size: { w: c.width, h: c.height } }, frames }, null, 2);
      $('#sdl').disabled = $('#sz').disabled = false;
    };
    dropZone($('#sd'), 'image/*', true, async fs => { imgs = await Promise.all(fs.map(async f => ({ name: f.name, img: await U.loadImage(URL.createObjectURL(f)) }))); render(); }, 'Drop images here or click to choose several');
    el.querySelectorAll('#sc,#sp,#sx').forEach(f => f.oninput = render);
    $('#sdl').onclick = () => blob && U.download('sprite.png', blob);
    $('#sz').onclick = async () => blob && U.download('sprite.zip', U.zip([{ name: 'sprite.png', data: await blobBytes(blob) }, { name: 'sprite.css', data: U.enc($('#scss').value) }, { name: 'sprite.json', data: U.enc($('#sj').value) }]));
    $('#scc').onclick = () => U.copy($('#scss').value);
  } });
TB.add({ name: 'Placeholder Image Generator', desc: 'Dummy images of any size as PNG, JPG, WebP or SVG', tags: ['IMAGE'], icon: 'image', pop: 53,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>WIDTH</span><input class="inp" type="number" id="pw" value="800" min="1" max="8000" style="width:80px"></label><label class="field"><span>HEIGHT</span><input class="inp" type="number" id="ph" value="450" min="1" max="8000" style="width:80px"></label>
      <label class="field"><span>BACKGROUND</span><input type="color" class="inp" id="pb" value="#b8a7ff"></label><label class="field"><span>TEXT COLOR</span><input type="color" class="inp" id="pc" value="#111111"></label><label class="field wide"><span>TEXT (blank = size)</span><input class="inp" id="pt" placeholder="800 × 450"></label>
      <label class="field"><span>FORMAT</span><select class="inp" id="pf"><option value="png">PNG</option><option value="jpeg">JPG</option><option value="webp">WebP</option><option value="svg">SVG</option></select></label><button class="btn primary" id="pd">Download</button><button class="btn" id="pu">Copy data URI</button></div>
      <div class="card" style="text-align:center"><img id="pi" style="max-width:100%;max-height:60vh;border:1px solid var(--line-mid)"></div><div class="note" id="pn"></div>`;
    const $ = $$(el); let out = null;
    const render = async () => {
      const w = Math.min(8000, Math.max(1, +$('#pw').value || 1)), h = Math.min(8000, Math.max(1, +$('#ph').value || 1)), t = $('#pt').value || `${w} × ${h}`, fs = Math.max(10, Math.min(w / (t.length * 0.62), h / 3));
      if ($('#pf').value === 'svg') {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${$('#pb').value}"/><text x="50%" y="50%" fill="${$('#pc').value}" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="${fs.toFixed(0)}" text-anchor="middle" dominant-baseline="central">${U.esc(t)}</text></svg>`;
        out = { blob: new Blob([svg], { type: 'image/svg+xml' }), uri: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) };
      } else {
        const c = canvasOf(w, h), x = c.getContext('2d'); x.fillStyle = $('#pb').value; x.fillRect(0, 0, w, h);
        x.fillStyle = $('#pc').value; x.font = `800 ${fs}px Inter, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2);
        const type = 'image/' + $('#pf').value; out = { blob: await U.canvasBlob(c, type, 0.9), uri: c.toDataURL(type, 0.9) };
      }
      $('#pi').src = out.uri; $('#pn').textContent = `${w}×${h} ${$('#pf').value.toUpperCase()} · ${U.fmtBytes(out.blob.size)}`;
    };
    el.querySelectorAll('input,select').forEach(f => f.addEventListener('input', render));
    $('#pd').onclick = () => out && U.download(`placeholder-${$('#pw').value}x${$('#ph').value}.${$('#pf').value === 'jpeg' ? 'jpg' : $('#pf').value}`, out.blob);
    $('#pu').onclick = () => out && U.copy(out.uri);
    render();
  } });
TB.add({ name: 'Image to Base64', desc: 'Encode an image as a Base64 data URI for HTML or CSS', tags: ['IMAGE'], icon: 'image', pop: 34,
  render(el) {
    el.innerHTML = `<div id="bd"></div><div class="panes" style="margin-top:16px"><div class="card" style="text-align:center"><img id="bi" style="max-width:100%;max-height:300px" alt=""><div class="note" id="bn">No image yet.</div></div><div id="bo"></div></div>`;
    const $ = $$(el);
    dropZone($('#bd'), 'image/*', false, async fs => {
      const f = fs[0], uri = await U.readFile(f, 'dataurl'); $('#bi').src = uri;
      const img = await U.loadImage(uri).catch(() => null);
      $('#bn').textContent = `${f.name} · ${img ? img.width + '×' + img.height + ' · ' : ''}${U.fmtBytes(f.size)} → ${U.fmtBytes(uri.length)} as Base64 (+${Math.round((uri.length / f.size - 1) * 100)}%)`;
      const raw = uri.slice(uri.indexOf(',') + 1);
      const box = (id, l, v) => `<div class="pane-h"><span>${l}</span><button class="btn sm" data-c="${id}">Copy</button></div><textarea class="io wrap" id="${id}" readonly style="min-height:70px;margin-bottom:10px">${U.esc(v)}</textarea>`;
      $('#bo').innerHTML = box('b1', 'DATA URI', uri) + box('b2', 'HTML', `<img src="${uri}" alt="">`) + box('b3', 'CSS', `background-image: url("${uri}");`) + box('b4', 'RAW BASE64', raw);
      if (f.size > 20000) $('#bn').textContent += ' · Tip: data URIs are best for images under ~10 KB.';
    });
    el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) U.copy(el.querySelector('#' + b.dataset.c).value); });
  } });
TB.add({ name: 'Open Graph Image (1200×630)', desc: 'Link-preview images for websites and blog posts', tags: ['IMAGE'], icon: 'image', pop: 73,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>TITLE</span><input class="inp" id="ot" value="How we made our build 3× faster"></label><label class="field wide"><span>SUBTITLE</span><input class="inp" id="os" value="Caching, parallel jobs and a few surprises"></label><label class="field"><span>SITE / AUTHOR</span><input class="inp" id="on" value="kitgully.app" style="width:150px"></label>
      <label class="field"><span>STYLE</span><select class="inp" id="ost"><option value="brutal">Bold block</option><option value="minimal">Minimal</option><option value="gradient">Gradient</option></select></label><label class="field"><span>BACKGROUND</span><input type="color" class="inp" id="obg" value="#b8a7ff"></label><label class="field"><span>TEXT</span><input type="color" class="inp" id="ofg" value="#111111"></label><label class="field"><span>ACCENT</span><input type="color" class="inp" id="oac" value="#ffd84d"></label><label class="btn sm">Logo…<input type="file" hidden accept="image/*" id="ol"></label><button class="btn primary" id="od">Download PNG</button></div>
      <div class="card"><canvas id="oc" width="1200" height="630" style="width:100%;height:auto;display:block;border:1px solid var(--line-mid)"></canvas></div><p class="note">1200×630 is the size Facebook, LinkedIn, X and Slack expect. Add it with &lt;meta property="og:image" content="https://…/og.png"&gt;.</p>`;
    const $ = $$(el); let logo = null;
    const wrap = (x, text, maxW) => { const words = text.split(/\s+/), lines = []; let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }); if (line) lines.push(line); return lines; };
    const draw = () => {
      const c = $('#oc'), x = c.getContext('2d'), st = $('#ost').value, bg = $('#obg').value, fg = $('#ofg').value, ac = $('#oac').value;
      x.clearRect(0, 0, 1200, 630);
      if (st === 'gradient') { const g = x.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, bg); g.addColorStop(1, ac); x.fillStyle = g; x.fillRect(0, 0, 1200, 630); }
      else { x.fillStyle = st === 'brutal' ? '#111' : bg; x.fillRect(0, 0, 1200, 630); }
      let pad = 80;
      if (st === 'brutal') { x.fillStyle = '#f5f2ea'; x.fillRect(52, 52, 1110, 540); x.fillStyle = bg; x.fillRect(40, 40, 1110, 540); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(40, 40, 1110, 540); pad = 100; }
      x.fillStyle = fg; x.textBaseline = 'top';
      let size = 76; x.font = `900 ${size}px Inter, Arial, sans-serif`; let lines = wrap(x, $('#ot').value, 1200 - pad * 2);
      while (lines.length > 3 && size > 40) { size -= 6; x.font = `900 ${size}px Inter, Arial, sans-serif`; lines = wrap(x, $('#ot').value, 1200 - pad * 2); }
      let y = st === 'brutal' ? 130 : 120; lines.slice(0, 4).forEach(l => { x.fillText(l, pad, y); y += size * 1.08; });
      x.font = '500 34px Inter, Arial, sans-serif'; x.globalAlpha = .85; wrap(x, $('#os').value, 1200 - pad * 2).slice(0, 2).forEach(l => { x.fillText(l, pad, y + 18); y += 44; }); x.globalAlpha = 1;
      const by = st === 'brutal' ? 500 : 520;
      if (st !== 'gradient') { x.fillStyle = ac; x.fillRect(pad, by, 14, 46); }
      x.fillStyle = fg; x.font = '800 30px Inter, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText($('#on').value, pad + (st !== 'gradient' ? 30 : 0), by + 23);
      if (logo) { const s = 90, sc = Math.min(s / logo.width, s / logo.height); x.drawImage(logo, 1200 - pad - logo.width * sc, by + 23 - logo.height * sc / 2, logo.width * sc, logo.height * sc); }
    };
    el.querySelectorAll('input:not([type=file]),select').forEach(f => f.addEventListener('input', draw));
    $('#ol').onchange = async e => { const f = e.target.files[0]; if (f) { logo = await U.loadImage(URL.createObjectURL(f)); draw(); } };
    $('#od').onclick = async () => U.download('og-image.png', await U.canvasBlob($('#oc')));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw); draw();
  } });

/* ---------- code to image ---------- */
const KW = /\b(const|let|var|function|return|if|else|elif|for|while|do|switch|case|break|continue|import|from|export|default|class|new|async|await|def|print|public|private|protected|static|void|int|float|double|bool|boolean|string|type|interface|enum|struct|fn|pub|use|mod|impl|package|func|go|defer|match|try|catch|finally|throw|raise|in|of|and|or|not|is|self|this|super|extends|implements|yield|lambda|with|as|true|false|null|undefined|None|True|False|nil)\b/;
const TOK = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\n)|([^\w\s"'`\n]+|\s+)/g;
const THEMES = { ink: { bg: '#161616', fg: '#f5f2ea', kw: '#b8a7ff', str: '#5ce1a3', num: '#ff9f43', cm: '#6f6b62', fn: '#46d4e6', frame: '#b8a7ff' }, paper: { bg: '#fffdf8', fg: '#111111', kw: '#9b21b8', str: '#17733a', num: '#b04a00', cm: '#77736a', fn: '#00707f', frame: '#ffd84d' }, night: { bg: '#0f172a', fg: '#e2e8f0', kw: '#f472b6', str: '#a3e635', num: '#fbbf24', cm: '#64748b', fn: '#38bdf8', frame: '#1e293b' } };
function highlight(code) {
  const lines = [[]]; let m; TOK.lastIndex = 0;
  while ((m = TOK.exec(code))) {
    const [t, cm, str, num, word, nl] = m;
    if (nl) { lines.push([]); continue; }
    let k = 'fg'; if (cm) k = 'cm'; else if (str) k = 'str'; else if (num) k = 'num'; else if (word) k = KW.test(word) && word.match(KW)[0] === word ? 'kw' : /^\s*\(/.test(code.slice(TOK.lastIndex)) ? 'fn' : 'fg';
    t.split('\n').forEach((part, i) => { if (i) lines.push([]); if (part) lines[lines.length - 1].push([part, k]); });
  }
  return lines;
}
TB.add({ name: 'Code to Image', desc: 'Highlighted code screenshots for slides and posts', tags: ['TEXT'], icon: 'image', pop: 32,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>THEME</span><select class="inp" id="kt"><option value="ink">Ink</option><option value="paper">Paper</option><option value="night">Night</option></select></label><label class="field"><span>FONT SIZE</span><input class="inp" type="number" id="kf" value="22" min="10" max="40" style="width:70px"></label><label class="field"><span>PADDING</span><input class="inp" type="number" id="kp" value="56" min="0" max="160" style="width:70px"></label><label class="field"><span>TITLE</span><input class="inp" id="kn" value="app.js" style="width:140px"></label><label class="check"><input type="checkbox" id="kw" checked>Window</label><label class="check"><input type="checkbox" id="kl">Line numbers</label><button class="btn primary" id="kd">Download PNG</button><button class="btn" id="kc">Copy image</button></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>CODE</span></div><textarea class="io" id="kx" spellcheck="false">// Fetch a user and greet them\nasync function greet(id) {\n  const res = await fetch(\`/api/users/\${id}\`);\n  const user = await res.json();\n  return "Hello, " + user.name + "!"; // 👋\n}\n\ngreet(42).then(console.log);</textarea></div><div class="pane"><div class="pane-h"><span>PREVIEW</span></div><div class="card" style="overflow:auto;padding:8px"><canvas id="kcv" style="max-width:100%;height:auto"></canvas></div></div></div>`;
    const $ = $$(el);
    const draw = () => {
      const th = THEMES[$('#kt').value], fs = +$('#kf').value || 22, pad = +$('#kp').value, win = $('#kw').checked, ln = $('#kl').checked;
      const code = $('#kx').value.replace(/\t/g, '  ') || ' ', lines = highlight(code), c = $('#kcv'), x = c.getContext('2d'), scale = 2;
      const font = `${fs}px "JetBrains Mono", "SF Mono", Menlo, Consolas, monospace`; x.font = font;
      const lh = fs * 1.55, gut = ln ? x.measureText(String(lines.length)).width + fs : 0;
      const textW = Math.max(...code.split('\n').map(l => x.measureText(l).width), 200);
      const head = win ? fs * 2.4 : 0, cardW = textW + gut + fs * 2.4, cardH = lines.length * lh + head + fs * 2;
      const W = cardW + pad * 2, H = cardH + pad * 2;
      c.width = W * scale; c.height = H * scale; x.setTransform(scale, 0, 0, scale, 0, 0);
      x.fillStyle = th.frame; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(0,0,0,.9)'; x.beginPath(); x.roundRect(pad + 8, pad + 8, cardW, cardH, 12); x.fill();
      x.fillStyle = th.bg; x.strokeStyle = '#111'; x.lineWidth = 3; x.beginPath(); x.roundRect(pad, pad, cardW, cardH, 12); x.fill(); x.stroke();
      if (win) { ['#ff6b5e', '#ffd84d', '#5ce1a3'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(pad + fs * 1.2 + i * fs * 1.1, pad + head / 2, fs * 0.35, 0, 7); x.fill(); }); x.fillStyle = th.cm; x.font = `600 ${fs * 0.75}px Inter, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText($('#kn').value, pad + cardW / 2, pad + head / 2); x.textAlign = 'left'; }
      x.font = font; x.textBaseline = 'middle';
      lines.forEach((toks, i) => {
        const y = pad + head + fs + i * lh + lh / 2 - lh * 0.2; let cx = pad + fs * 1.2;
        if (ln) { x.fillStyle = th.cm; x.textAlign = 'right'; x.fillText(String(i + 1), cx + gut - fs * 0.8, y); x.textAlign = 'left'; cx += gut; }
        toks.forEach(([t, k]) => { x.fillStyle = th[k]; x.fillText(t, cx, y); cx += x.measureText(t).width; });
      });
      c.style.width = Math.min(W, 1100) + 'px';
    };
    el.querySelectorAll('input,select,textarea').forEach(f => f.addEventListener('input', draw));
    $('#kd').onclick = async () => U.download(($('#kn').value || 'code').replace(/[^\w.-]/g, '_') + '.png', await U.canvasBlob($('#kcv')));
    $('#kc').onclick = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await U.canvasBlob($('#kcv')) })]); toast('Image copied'); } catch { toast('Your browser blocked image copying; use Download instead'); } };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw); draw();
  } });

/* ---------- HTML to PDF ---------- */
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,iframe,object,embed,frame,frameset,form,base,meta[http-equiv]').forEach(n => n.remove());
  doc.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|action|xlink:href|formaction)$/i.test(a.name) && /^\s*(javascript|vbscript|data:text\/html)/i.test(a.value))) n.removeAttribute(a.name); }));
  return '<!doctype html>' + doc.documentElement.outerHTML;
}
TB.add({ name: 'HTML to PDF', desc: 'Turn sanitized HTML into a PDF with your browser’s print dialog', tags: ['HTML'], icon: 'pdf', pop: 123,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>PAGE SIZE</span><select class="inp" id="ps"><option>A4</option><option>Letter</option><option>Legal</option><option>A5</option></select></label><label class="field"><span>ORIENTATION</span><select class="inp" id="po"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label><label class="field"><span>MARGIN</span><select class="inp" id="pm"><option value="0">None</option><option value="10mm">Narrow</option><option value="18mm" selected>Normal</option><option value="25mm">Wide</option></select></label><button class="btn primary" id="pp">Save as PDF…</button></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>HTML</span><label class="btn sm">Open .html<input type="file" hidden accept=".html,.htm,text/html" id="pf"></label></div><textarea class="io" id="ph" spellcheck="false"><h1 style="font-family:Arial">Invoice #1024</h1>\n<p style="font-family:Arial">Thank you for your order.</p>\n<table border="1" cellpadding="8" style="border-collapse:collapse;font-family:Arial">\n  <tr><th>Item</th><th>Qty</th><th>Price</th></tr>\n  <tr><td>Keyboard</td><td>1</td><td>$49.90</td></tr>\n  <tr><td>Mouse</td><td>2</td><td>$39.00</td></tr>\n</table></textarea></div>
      <div class="pane"><div class="pane-h"><span>PREVIEW (scripts removed)</span></div><iframe class="sandbox" id="pv" sandbox="allow-same-origin allow-modals" title="Preview"></iframe></div></div><p class="note">Click “Save as PDF…”, then choose “Save as PDF” as the printer. Scripts, frames and event handlers are stripped before preview.</p>`;
    const $ = $$(el); let t;
    const upd = () => { const page = `<style>@page{size:${$('#ps').value} ${$('#po').value};margin:${$('#pm').value}}</style>`; $('#pv').srcdoc = sanitizeHtml(page + $('#ph').value); };
    el.querySelectorAll('select,textarea').forEach(f => f.addEventListener('input', () => { clearTimeout(t); t = setTimeout(upd, 250); }));
    $('#pf').onchange = async e => { const f = e.target.files[0]; if (f) { $('#ph').value = await U.readFile(f); upd(); } };
    $('#pp').onclick = () => { try { $('#pv').contentWindow.focus(); $('#pv').contentWindow.print(); } catch { toast('Printing was blocked by the browser'); } };
    upd();
  } });

/* ---------- playgrounds ---------- */
const CONSOLE_SHIM = `<script>(function(){var send=function(t,a){try{parent.postMessage({__tb:1,t:t,m:[].map.call(a,function(x){try{return typeof x==='object'?JSON.stringify(x,null,2):String(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};['log','info','warn','error','debug'].forEach(function(k){var o=console[k];console[k]=function(){send(k,arguments);o.apply(console,arguments)}});window.addEventListener('error',function(e){send('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')])});window.addEventListener('unhandledrejection',function(e){send('error',['Unhandled promise rejection: '+(e.reason&&e.reason.message||e.reason)])});})();<\/script>`;
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:">`;
function consoleHook(iframe, box) {
  const on = e => { if (e.source !== iframe.contentWindow || !e.data || !e.data.__tb) return; const d = document.createElement('div'); d.className = { error: 'e', warn: 'w', info: 'i' }[e.data.t] || ''; d.textContent = (e.data.t === 'log' ? '› ' : e.data.t + ': ') + e.data.m; box.append(d); box.scrollTop = box.scrollHeight; };
  addEventListener('message', on); return () => removeEventListener('message', on);
}
const safeScript = s => s.replace(/<\/script/gi, '<\\/script');
/* Code runs in sandbox/run/, a separate page with its own relaxed security policy, inside a sandboxed iframe.
   The main site's policy blocks inline scripts and eval, and srcdoc frames would inherit it. */
const RUN_SBX = new URL('../sandbox/run/', document.currentScript.src).href;
function sandboxRunner(iframe) {
  let pending = null;
  const on = e => { if (e.source === iframe.contentWindow && e.data && e.data.__kgReady && pending != null) { iframe.contentWindow.postMessage({ __kgRun: 1, html: pending }, '*'); pending = null; } };
  addEventListener('message', on);
  const run = html => { pending = html; iframe.src = RUN_SBX; };
  run.off = () => removeEventListener('message', on);
  return run;
}
TB.add({ name: 'HTML / CSS / JS Playground', desc: 'Write code and see it run in a locked-down sandbox', tags: ['HTML'], icon: 'play', pop: 23,
  render(el) {
    el.innerHTML = `<div class="opts"><button class="btn primary" id="gr">Run ▶</button><label class="check"><input type="checkbox" id="ga" checked>Auto-run</label><span class="note" style="margin:0">Sandboxed: no network, no access to this page.</span></div>
      <div class="panes" style="grid-template-columns:1fr 1fr 1fr"><div class="pane"><div class="pane-h"><span>HTML</span></div><textarea class="io short" id="gh" spellcheck="false"><h1>Hello!</h1>\n<button id="b">Click me</button>\n<p id="out"></p></textarea></div><div class="pane"><div class="pane-h"><span>CSS</span></div><textarea class="io short" id="gc" spellcheck="false">body { font-family: system-ui; padding: 20px; }\nh1 { color: #6b4eff; }\nbutton { padding: 8px 14px; border: 2px solid #111; border-radius: 6px; background: #ffd84d; cursor: pointer; }</textarea></div><div class="pane"><div class="pane-h"><span>JAVASCRIPT</span></div><textarea class="io short" id="gj" spellcheck="false">let n = 0;\ndocument.getElementById('b').onclick = () => {\n  n++;\n  document.getElementById('out').textContent = 'Clicked ' + n + ' times';\n  console.log('click', n);\n};</textarea></div></div>
      <div class="panes" style="margin-top:16px"><div class="pane"><div class="pane-h"><span>RESULT</span></div><iframe class="sandbox" id="gf" sandbox="allow-scripts allow-modals" title="Result"></iframe></div><div class="pane"><div class="pane-h"><span>CONSOLE</span><button class="btn sm" id="gx">Clear</button></div><div class="console" id="gco" style="min-height:340px"></div></div></div>`;
    const $ = $$(el); let t;
    const go = sandboxRunner($('#gf'));
    const run = () => { $('#gco').innerHTML = ''; go(`<!doctype html><html><head><meta charset="utf-8">${CSP}${CONSOLE_SHIM}<style>${$('#gc').value.replace(/<\/style/gi, '<\\/style')}</style></head><body>${$('#gh').value}<script>${safeScript($('#gj').value)}<\/script></body></html>`); };
    el.querySelectorAll('textarea').forEach(f => f.addEventListener('input', () => { if ($('#ga').checked) { clearTimeout(t); t = setTimeout(run, 500); } }));
    $('#gr').onclick = run; $('#gx').onclick = () => $('#gco').innerHTML = '';
    const off = consoleHook($('#gf'), $('#gco')); run();
    return () => { off(); go.off(); clearTimeout(t); };
  } });
TB.add({ name: 'CSS Playground', desc: 'Try CSS against live HTML', icon: 'play', pop: 124,
  render(el) {
    el.innerHTML = `<div class="panes"><div class="pane"><div class="pane-h"><span>CSS</span></div><textarea class="io short" id="cc" spellcheck="false">.card {\n  padding: 24px;\n  border: 3px solid #111;\n  border-radius: 12px;\n  box-shadow: 6px 6px 0 #111;\n  background: #b8a7ff;\n  font-family: system-ui;\n  max-width: 320px;\n  transition: transform .2s;\n}\n.card:hover { transform: rotate(-2deg); }</textarea><div class="pane-h" style="margin-top:12px"><span>HTML</span></div><textarea class="io short" id="ch" spellcheck="false"><div class="card">\n  <h2>Card title</h2>\n  <p>Hover me. Edit the CSS on the left.</p>\n</div></textarea></div>
      <div class="pane"><div class="pane-h"><span>RESULT</span><div class="pane-acts"><button class="btn sm" data-w="100%">Full</button><button class="btn sm" data-w="768px">Tablet</button><button class="btn sm" data-w="375px">Phone</button></div></div><iframe class="sandbox" id="cf" sandbox="" title="Result" style="min-height:560px"></iframe></div></div>`;
    const $ = $$(el); let t;
    const run = () => { $('#cf').srcdoc = `<!doctype html><html><head><meta charset="utf-8">${CSP}<style>body{margin:16px}${$('#cc').value.replace(/<\/style/gi, '<\\/style')}</style></head><body>${$('#ch').value.replace(/<script[\s\S]*?<\/script>/gi, '')}</body></html>`; };
    el.querySelectorAll('textarea').forEach(f => f.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 250); }));
    el.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { $('#cf').style.width = b.dataset.w; $('#cf').style.margin = '0 auto'; $('#cf').style.display = 'block'; });
    run(); return () => clearTimeout(t);
  } });
TB.add({ name: 'JavaScript Playground', desc: 'Run JavaScript with a console and no network access', icon: 'play', pop: 31,
  render(el) {
    el.innerHTML = `<div class="opts"><button class="btn primary" id="jr">Run ▶ <span class="kbd" style="border-color:#111">Ctrl+Enter</span></button><button class="btn" id="jx">Clear console</button><span class="note" style="margin:0">Runs in a sandboxed frame: no network, no access to this page or your data.</span></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>CODE</span></div><textarea class="io" id="jc" spellcheck="false" style="min-height:420px">// Try anything: top-level await works.\nconst nums = [5, 3, 8, 1];\nconsole.log('sorted', [...nums].sort((a, b) => a - b));\nconsole.log({ sum: nums.reduce((a, b) => a + b, 0) });\n\nconst wait = ms => new Promise(r => setTimeout(r, ms));\nawait wait(300);\nconsole.info('done after 300 ms');\nconsole.warn('this is a warning');</textarea></div>
      <div class="pane"><div class="pane-h"><span>CONSOLE</span></div><div class="console" id="jo" style="min-height:420px;max-height:none"></div></div></div><iframe id="jf" sandbox="allow-scripts" hidden title="Runner"></iframe>`;
    const $ = $$(el);
    const go = sandboxRunner($('#jf'));
    const run = () => { $('#jo').innerHTML = ''; go(`<!doctype html><html><head>${CSP}${CONSOLE_SHIM}</head><body><script type="module">try{\n${safeScript($('#jc').value)}\n}catch(e){console.error(e && e.stack ? e.stack.split('\\n')[0] : e)}<\/script></body></html>`); };
    $('#jr').onclick = run; $('#jx').onclick = () => $('#jo').innerHTML = '';
    $('#jc').onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } if (e.key === 'Tab') { e.preventDefault(); const s = e.target.selectionStart; e.target.setRangeText('  ', s, e.target.selectionEnd, 'end'); } };
    const off = consoleHook($('#jf'), $('#jo')); run();
    return () => { off(); go.off(); };
  } });
})();
