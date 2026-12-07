/* More PDF tools: page tools, stamping, conversions, inspectors, viewer, presentation, screenshot, compare. */
'use strict';
(function () {
const P = TB.pdf, T = o => TB.add(Object.assign({ cat: 'pdf', icon: 'pdf', tags: ['PDF'] }, o));
const { pdfLib, pdfjs, openJs, openLib, closeJs, parseRanges, dropZone, renderPage, stem, savePdf, rangeStr, MM, SIZES, hexRgb, targetPages, placeText, fontFor, safeText, POS } = P;
const pdfTool = P.tool;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------------- pages ---------------- */
pdfTool({ name: 'Duplicate PDF Pages', desc: 'Copy pages within a PDF, right after the original or at the end', icon: 'pdf', pop: 45, action: 'Duplicate pages', thumbs: true, suffix: '-duplicated', selHint: 'Click the pages to duplicate (or type a range; blank = every page)',
  options: [{ id: 'r', label: 'Or pages (e.g. 1, 3-4)', type: 'text', value: '', width: 160 }, { id: 'n', label: 'Copies of each', type: 'number', value: 1, min: 1, max: 50 }, { id: 'where', label: 'Put copies', type: 'select', value: 'after', options: [['after', 'Right after each page'], ['end', 'At the end'], ['whole', 'Repeat the whole document']] }],
  async run(ctx) {
    const o = ctx.opts(), { PDFDocument } = await pdfLib(), src = await openLib(ctx.bytes), total = src.getPageCount(), n = clamp(o.n | 0, 1, 50);
    const idx = targetPages(ctx, total, o.r), set = new Set(idx); let order = [];
    if (o.where === 'whole') { for (let k = 0; k <= n; k++) order.push(...src.getPageIndices()); }
    else if (o.where === 'end') { order = [...src.getPageIndices()]; for (let k = 0; k < n; k++) order.push(...idx); }
    else src.getPageIndices().forEach(i => { order.push(i); if (set.has(i)) for (let k = 0; k < n; k++) order.push(i); });
    const d = await PDFDocument.create(); (await d.copyPages(src, order)).forEach(p => d.addPage(p));
    return { bytes: await d.save(), note: `${total} → ${order.length} pages. Download started.` };
  } });

pdfTool({ name: 'Extract Odd or Even Pages', desc: 'Keep only the odd or the even pages, for example for manual double-sided printing', icon: 'pdf', pop: 50, action: 'Extract pages', needsJs: false,
  options: [{ id: 'which', label: 'Keep', type: 'select', value: 'odd', options: [['odd', 'Odd pages (1, 3, 5…)'], ['even', 'Even pages (2, 4, 6…)']] }, { id: 'rev', label: 'Reverse the order', type: 'check', value: false }],
  async run(ctx) {
    const o = ctx.opts(), { PDFDocument } = await pdfLib(), src = await openLib(ctx.bytes);
    let idx = src.getPageIndices().filter(i => (i % 2 === 0) === (o.which === 'odd')); if (o.rev) idx.reverse();
    if (!idx.length) throw new Error('This PDF has no ' + o.which + ' pages');
    const d = await PDFDocument.create(); (await d.copyPages(src, idx)).forEach(p => d.addPage(p));
    return { bytes: await d.save(), name: stem(ctx.file.name) + `-${o.which}-pages.pdf`, note: `Kept ${plural(idx.length, 'page')} (${rangeStr(idx)}). Download started.` };
  } });

T({ name: 'Merge Front and Back Scans', desc: 'Interleave separately scanned front and back sides into one correctly ordered PDF', icon: 'pdf', pop: 48,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>INPUT</span><select class="inp" id="fbM"><option value="two">Two PDFs: fronts and backs</option><option value="one">One PDF: all fronts, then all backs</option></select></label><label class="check"><input type="checkbox" id="fbR" checked>Backs were scanned in reverse order (last page first)</label></div>
      <div class="cols2" style="margin-top:12px"><div><div class="lbl2">FRONTS (or the single PDF)</div><div id="fbA"></div></div><div id="fbBw"><div class="lbl2">BACKS</div><div id="fbB"></div></div></div>
      <div class="row" style="margin-top:14px"><button class="btn primary" id="fbGo" disabled>Merge scans</button><span class="note" id="fbN" style="margin:0"></span></div>`;
    const $ = s => el.querySelector(s); let A = null, B = null;
    const upd = () => { const two = $('#fbM').value === 'two'; $('#fbBw').hidden = !two; $('#fbGo').disabled = !A || (two && !B); };
    const zone = (id, set) => dropZone($(id), { onFiles: async fs => { const f = fs[0]; set({ name: f.name, bytes: await U.readFile(f, 'buffer') }); $(id + ' .drop').firstChild.textContent = f.name + ' (click to change)'; upd(); } });
    zone('#fbA', v => A = v); zone('#fbB', v => B = v); $('#fbM').onchange = upd;
    $('#fbGo').onclick = async () => {
      const n = $('#fbN'); n.className = 'note';
      try {
        const { PDFDocument } = await pdfLib(), out = await PDFDocument.create(), a = await openLib(A.bytes), two = $('#fbM').value === 'two';
        let fronts, backs, b = a;
        if (two) { b = await openLib(B.bytes); fronts = a.getPageIndices(); backs = b.getPageIndices(); }
        else { const t = a.getPageCount(), h = Math.ceil(t / 2); fronts = [...Array(h).keys()]; backs = Array.from({ length: t - h }, (_, i) => h + i); }
        if ($('#fbR').checked) backs.reverse();
        const fp = await out.copyPages(a, fronts), bp = await out.copyPages(b, backs);
        for (let i = 0; i < Math.max(fp.length, bp.length); i++) { if (fp[i]) out.addPage(fp[i]); if (bp[i]) out.addPage(bp[i]); }
        const bytes = await out.save(); savePdf(bytes, stem(A.name) + '-merged-scans.pdf');
        n.textContent = `${fronts.length} fronts + ${backs.length} backs → ${out.getPageCount()} pages.${fronts.length !== backs.length ? ' The counts differ, so the extra pages were added at the end.' : ''} Download started.`;
      } catch (e) { n.className = 'note err'; n.textContent = e.message; }
    };
    upd();
  } });

pdfTool({ name: 'PDF Booklet Maker', desc: 'Arrange pages two-up for printing and folding into a booklet', icon: 'pdf', pop: 42, action: 'Make booklet', suffix: '-booklet', needsJs: false,
  options: [{ id: 'paper', label: 'Sheet size', type: 'select', value: 'auto', options: [['auto', 'Two original pages side by side'], ['A4', 'A4 landscape'], ['Letter', 'Letter landscape'], ['A3', 'A3 landscape']] }, { id: 'bind', label: 'Binding', type: 'select', value: 'left', options: [['left', 'Left (normal)'], ['right', 'Right (right-to-left languages)']] }, { id: 'gap', label: 'Centre gutter (mm)', type: 'number', value: 0, min: 0, max: 40 }],
  init(ctx) { const n = document.createElement('div'); n.className = 'note'; n.textContent = 'Print the result double-sided, flipping on the SHORT edge, then fold the stack in half. Blank pages are added so the page count is a multiple of 4.'; ctx.el.querySelector('#pdOpts').after(n); },
  async run(ctx) {
    const o = ctx.opts(), { PDFDocument } = await pdfLib(), src = await openLib(ctx.bytes), pages = src.getPages(), n0 = pages.length, n = Math.ceil(n0 / 4) * 4;
    const out = await PDFDocument.create(), emb = await out.embedPages(pages), ps = pages[0].getSize();
    const [W, H] = o.paper === 'auto' ? [ps.width * 2, ps.height] : [SIZES[o.paper][1], SIZES[o.paper][0]], g = o.gap * MM, half = (W - g) / 2;
    const put = (sheet, i, right) => { if (i >= n0) return; const e = emb[i], s = Math.min(half / e.width, H / e.height), w = e.width * s, h = e.height * s; const x0 = right ? half + g : 0; sheet.drawPage(e, { x: x0 + (half - w) / 2, y: (H - h) / 2, width: w, height: h }); };
    for (let s = 0; s < n / 4; s++) {
      let pairs = [[n - 1 - 2 * s, 2 * s], [2 * s + 1, n - 2 - 2 * s]];
      if (o.bind === 'right') pairs = pairs.map(([a, b]) => [b, a]);
      for (const [l, r] of pairs) { const sh = out.addPage([W, H]); put(sh, l, false); put(sh, r, true); }
    }
    return { bytes: await out.save(), note: `${n0} pages → ${out.getPageCount()} sheet sides (${n / 4} sheets of paper${n > n0 ? `, ${n - n0} blank pages added` : ''}). Download started.` };
  } });

pdfTool({ name: 'Add Margins to PDF', desc: 'Add white space around pages, with an optional binding gutter', icon: 'pdf', pop: 52, action: 'Add margins', suffix: '-margins', needsJs: false,
  options: [{ id: 't', label: 'Top (mm)', type: 'number', value: 10, min: 0 }, { id: 'b', label: 'Bottom (mm)', type: 'number', value: 10, min: 0 }, { id: 'l', label: 'Left (mm)', type: 'number', value: 10, min: 0 }, { id: 'r', label: 'Right (mm)', type: 'number', value: 10, min: 0 }, { id: 'gut', label: 'Extra binding gutter (mm)', type: 'number', value: 0, min: 0 }, { id: 'mirror', label: 'Gutter alternates for double-sided', type: 'check', value: true }, { id: 'pr', label: 'Pages (blank = all)', type: 'text', value: '', width: 120 }],
  async run(ctx) {
    const o = ctx.opts(), d = await openLib(ctx.bytes), pages = d.getPages(), idx = targetPages(ctx, pages.length, o.pr);
    idx.forEach(i => {
      const p = pages[i], mb = p.getMediaBox(), cb = p.getCropBox ? p.getCropBox() : mb, even = i % 2 === 1, gL = o.mirror && even ? 0 : o.gut, gR = o.mirror && even ? o.gut : 0;
      const L = (o.l + gL) * MM, R = (o.r + gR) * MM, Tt = o.t * MM, B = o.b * MM;
      p.setMediaBox(cb.x - L, cb.y - B, cb.width + L + R, cb.height + Tt + B); p.setCropBox(cb.x - L, cb.y - B, cb.width + L + R, cb.height + Tt + B);
    });
    return { bytes: await d.save(), note: `Added margins to ${plural(idx.length, 'page')}. Page content is untouched, so text stays sharp and selectable. Download started.` };
  } });

/* ---------------- stamping ---------------- */
const DATEF = [['local', 'Your locale (e.g. 03/12/2026)'], ['iso', '2026-12-03'], ['long', '3 December 2026'], ['us', 'December 3, 2026'], ['dmy', '03.12.2026'], ['time', 'Date and time']];
const fmtDate = (dt, f) => { const p = n => String(n).padStart(2, '0'), M = dt.toLocaleString('en', { month: 'long' }); return f === 'iso' ? `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}` : f === 'long' ? `${dt.getDate()} ${M} ${dt.getFullYear()}` : f === 'us' ? `${M} ${dt.getDate()}, ${dt.getFullYear()}` : f === 'dmy' ? `${p(dt.getDate())}.${p(dt.getMonth() + 1)}.${dt.getFullYear()}` : f === 'time' ? dt.toLocaleString() : dt.toLocaleDateString(); };
pdfTool({ name: 'Add Date to PDF', desc: 'Stamp today’s (or any) date on PDF pages', icon: 'clock', pop: 55, action: 'Add date', suffix: '-dated', needsJs: false,
  options: [{ id: 'date', label: 'Date', type: 'date', value: new Date().toISOString().slice(0, 10) }, { id: 'f', label: 'Format', type: 'select', value: 'long', options: DATEF }, { id: 'pre', label: 'Text before', type: 'text', value: 'Date: ', width: 120 }, { id: 'pos', label: 'Position', type: 'select', value: 'tr', options: POS }, { id: 'size', label: 'Font size', type: 'number', value: 10, min: 5, max: 72 }, { id: 'm', label: 'Margin (mm)', type: 'number', value: 12, min: 0 }, { id: 'color', label: 'Colour', type: 'color', value: '#333333' }, { id: 'pr', label: 'Pages (blank = all)', type: 'text', value: '1', width: 120 }],
  async run(ctx) {
    const o = ctx.opts(), { rgb } = await pdfLib(), d = await openLib(ctx.bytes), font = await fontFor(d, 'Helvetica'), pages = d.getPages(), idx = targetPages(ctx, pages.length, o.pr);
    const dt = o.date ? new Date(o.date + (o.f === 'time' ? 'T' + new Date().toTimeString().slice(0, 8) : 'T12:00:00')) : new Date(), t = safeText(font, o.pre + fmtDate(dt, o.f));
    idx.forEach(i => { const { x, y } = placeText(pages[i], t, font, o.size, o.pos, o.m * MM); pages[i].drawText(t, { x, y, size: o.size, font, color: hexRgb(o.color, rgb) }); });
    return { bytes: await d.save(), note: `Stamped “${t}” on ${plural(idx.length, 'page')}. Download started.` };
  } });

T({ name: 'Bates Numbering', desc: 'Legal-style sequential numbers (ABC000001) across one or many PDFs', icon: 'hash', pop: 60,
  render(el) {
    el.innerHTML = `<div id="btIn"></div><div class="opts" style="margin-top:14px">
      <label class="field"><span>PREFIX</span><input class="inp" id="btP" value="ABC" style="width:100px"></label><label class="field"><span>START AT</span><input class="inp" type="number" id="btS" value="1" min="0" style="width:90px"></label>
      <label class="field"><span>DIGITS</span><input class="inp" type="number" id="btD" value="6" min="1" max="12" style="width:70px"></label><label class="field"><span>SUFFIX</span><input class="inp" id="btX" value="" style="width:80px"></label>
      <label class="field"><span>POSITION</span><select class="inp" id="btPos">${POS.map(([v, l]) => `<option value="${v}" ${v === 'br' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>FONT SIZE</span><input class="inp" type="number" id="btZ" value="10" min="5" max="48" style="width:70px"></label><label class="field"><span>MARGIN (MM)</span><input class="inp" type="number" id="btM" value="10" min="0" style="width:70px"></label>
      <label class="field"><span>COLOUR</span><input type="color" id="btC" value="#000000"></label><label class="check"><input type="checkbox" id="btB" checked>White box behind the number</label></div>
      <div id="btL" style="margin-top:12px"></div><div class="row" style="margin-top:12px"><button class="btn primary" id="btGo" disabled>Add Bates numbers</button><span class="note" id="btN" style="margin:0"></span></div>`;
    const $ = s => el.querySelector(s); let files = [];
    const fmt = n => $('#btP').value + String(n).padStart(clamp(+$('#btD').value || 6, 1, 12), '0') + $('#btX').value;
    const draw = () => { let n = +$('#btS').value || 0; $('#btL').innerHTML = files.length ? U.table(['Order', 'File', 'Pages', 'Numbers'], files.map((f, i) => { const a = n; n += f.pages || 0; return [i + 1, f.name, f.pages ?? '…', f.pages ? `${fmt(a)} – ${fmt(n - 1)}` : '']; })) : ''; $('#btGo').disabled = !files.length || files.some(f => !f.pages); };
    dropZone($('#btIn'), { multiple: true, label: 'Drop one or more PDFs here (they are numbered in this order)', onFiles: async fs => { for (const f of fs) { const it = { name: f.name, bytes: await U.readFile(f, 'buffer') }; files.push(it); try { it.pages = (await openLib(it.bytes)).getPageCount(); } catch (e) { it.pages = 0; $('#btN').textContent = `${f.name}: ${e.message}`; } } $('#btIn .drop').firstChild.textContent = `${plural(files.length, 'file')} (click to add more)`; draw(); } });
    el.querySelector('.opts').addEventListener('input', draw);
    $('#btGo').onclick = async () => {
      const n = $('#btN'); n.className = 'note';
      try {
        const { rgb } = await pdfLib(); let k = +$('#btS').value || 0; const outs = [], size = +$('#btZ').value || 10, m = (+$('#btM').value || 0) * MM, col = hexRgb($('#btC').value, rgb);
        for (const f of files) {
          const d = await openLib(f.bytes), font = await fontFor(d, 'HelveticaBold'), a = k;
          d.getPages().forEach(p => { const t = safeText(font, fmt(k++)), { x, y } = placeText(p, t, font, size, $('#btPos').value, m); if ($('#btB').checked) p.drawRectangle({ x: x - 3, y: y - 3, width: font.widthOfTextAtSize(t, size) + 6, height: size + 5, color: rgb(1, 1, 1) }); p.drawText(t, { x, y, size, font, color: col }); });
          outs.push({ name: `${stem(f.name)}_${fmt(a)}-${fmt(k - 1)}.pdf`, data: await d.save() });
        }
        if (outs.length === 1) savePdf(outs[0].data, outs[0].name); else U.download('bates-numbered.zip', U.zip(outs));
        n.textContent = `Numbered ${plural(k - (+$('#btS').value || 0), 'page')} in ${plural(outs.length, 'file')}. Next number would be ${fmt(k)}.`;
      } catch (e) { n.className = 'note err'; n.textContent = e.message; }
    };
  } });

/* ---------------- Markdown to PDF (real text, laid out with pdf-lib) ---------------- */
const MD_SAMPLE = `# Project report

A short **Markdown** document turned into a *real* PDF with selectable text.

## Highlights

- Fast, private and free
- Works with \`inline code\`, **bold** and *italic*
- Numbered lists, quotes, tables and code blocks

1. Write Markdown
2. Pick a page size
3. Download the PDF

> Good tools get out of your way.

\`\`\`
function hello() {
  return 'world';
}
\`\`\`

| Tool | Status |
|------|--------|
| Converter | Done |
| Viewer | Done |

---

Made with [KitGully](https://kitgully.pages.dev).`;
function mdInline(s) {
  const out = []; let i = 0, b = false, it = false, buf = '';
  const flush = (extra = {}) => { if (buf) out.push({ t: buf, b, i: it, ...extra }); buf = ''; };
  while (i < s.length) {
    if (s[i] === '\\' && i + 1 < s.length) { buf += s[i + 1]; i += 2; continue; }
    if (s[i] === '`') { const j = s.indexOf('`', i + 1); if (j > i) { flush(); out.push({ t: s.slice(i + 1, j), code: true }); i = j + 1; continue; } }
    if (s[i] === '[') { const m = s.slice(i).match(/^\[([^\]]+)\]\(([^)\s]+)\)/); if (m) { flush(); out.push({ t: m[1], b, i: it, link: m[2] }); i += m[0].length; continue; } }
    if (s.startsWith('**', i) || s.startsWith('__', i)) { flush(); b = !b; i += 2; continue; }
    if ((s[i] === '*' || s[i] === '_') && s[i + 1] !== ' ') { flush(); it = !it; i++; continue; }
    if ((s[i] === '*' || s[i] === '_') && it) { flush(); it = !it; i++; continue; }
    buf += s[i++];
  }
  flush(); return out;
}
function mdBlocks(src) {
  const L = src.replace(/\r/g, '').split('\n'), out = []; let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if (/^```/.test(l)) { const code = []; i++; while (i < L.length && !/^```/.test(L[i])) code.push(L[i++]); i++; out.push({ k: 'code', lines: code }); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)/))) { out.push({ k: 'h', lv: m[1].length, runs: mdInline(m[2].replace(/\s#+\s*$/, '')) }); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push({ k: 'hr' }); i++; continue; }
    if (/^\s*\|/.test(l) && i + 1 < L.length && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])) { const rows = []; while (i < L.length && /^\s*\|/.test(L[i])) { const cells = L[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()); if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells); i++; } out.push({ k: 'table', rows }); continue; }
    if (/^>\s?/.test(l)) { const q = []; while (i < L.length && /^>\s?/.test(L[i])) q.push(L[i++].replace(/^>\s?/, '')); out.push({ k: 'quote', runs: mdInline(q.join(' ')) }); continue; }
    if ((m = l.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)/))) { const items = []; while (i < L.length && (m = L[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)/))) { let t = m[3]; i++; while (i < L.length && L[i].trim() && !/^(\s*)([-*+]|\d+[.)])\s+/.test(L[i]) && /^\s+/.test(L[i])) t += ' ' + L[i++].trim(); const task = t.match(/^\[( |x)\]\s+(.*)/i); items.push({ lv: Math.floor(m[1].length / 2), mark: /\d/.test(m[2]) ? m[2].replace(')', '.') : task ? (task[1] === ' ' ? '[ ]' : '[x]') : '•', runs: mdInline(task ? task[2] : t) }); } out.push({ k: 'list', items }); continue; }
    const para = [l.trim()]; i++; while (i < L.length && L[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s|\s*\|)/.test(L[i])) para.push(L[i++].trim());
    out.push({ k: 'p', runs: mdInline(para.join(' ')) });
  }
  return out;
}
async function mdToPdf(src, o) {
  const { PDFDocument, StandardFonts, rgb, PDFName, PDFString } = await pdfLib(), d = await PDFDocument.create();
  const F = { r: await d.embedFont(StandardFonts.Helvetica), b: await d.embedFont(StandardFonts.HelveticaBold), i: await d.embedFont(StandardFonts.HelveticaOblique), bi: await d.embedFont(StandardFonts.HelveticaBoldOblique), c: await d.embedFont(StandardFonts.Courier), s: await d.embedFont(StandardFonts.TimesRoman), sb: await d.embedFont(StandardFonts.TimesRomanBold), si: await d.embedFont(StandardFonts.TimesRomanItalic), sbi: await d.embedFont(StandardFonts.TimesRomanBoldItalic) };
  const serif = o.font === 'serif', fontOf = r => r.code ? F.c : serif ? (r.b && r.i ? F.sbi : r.b ? F.sb : r.i ? F.si : F.s) : (r.b && r.i ? F.bi : r.b ? F.b : r.i ? F.i : F.r);
  const [PW, PH] = SIZES[o.size], M = o.margin * MM, W = PW - 2 * M, base = o.fs, ink = rgb(0.1, 0.1, 0.12), acc = hexRgb(o.accent, rgb), grey = rgb(0.45, 0.45, 0.5);
  let page, y; const links = [];
  const newPage = () => { page = d.addPage([PW, PH]); y = PH - M; if (o.num) { const t = String(d.getPageCount()); page.drawText(t, { x: PW / 2 - F.r.widthOfTextAtSize(t, 9) / 2, y: M / 2, size: 9, font: F.r, color: grey }); } };
  const need = h => { if (y - h < M) newPage(); };
  // lay out inline runs into lines of words
  function flow(runs, size, x0, width, { color = ink, bold = false, lh = 1.45 } = {}) {
    const words = []; runs.forEach(r => { const rr = bold ? { ...r, b: true } : r; String(r.t).split(/(\s+)/).forEach(w => { if (w) words.push({ ...rr, t: safeText(fontOf(rr), w) }); }); });
    let line = [], lw = 0; const lines = [];
    for (const w of words) { const f = fontOf(w), sz = w.code ? size * 0.92 : size, ww = f.widthOfTextAtSize(w.t, sz); if (/^\s+$/.test(w.t)) { if (line.length) { line.push({ ...w, w: f.widthOfTextAtSize(' ', sz), sp: true }); lw += f.widthOfTextAtSize(' ', sz); } continue; } if (lw + ww > width && line.length) { while (line.length && line[line.length - 1].sp) lw -= line.pop().w; lines.push(line); line = []; lw = 0; } line.push({ ...w, w: ww, sz }); lw += ww; }
    if (line.length) lines.push(line);
    for (const ln of lines) {
      need(size * lh); y -= size * lh; let x = x0;
      for (const w of ln) { if (!w.sp) { const f = fontOf(w); if (w.code) page.drawRectangle({ x: x - 1, y: y - size * 0.22, width: w.w + 2, height: size * 1.1, color: rgb(0.94, 0.94, 0.96) }); page.drawText(w.t, { x, y, size: w.sz, font: f, color: w.link ? acc : color }); if (w.link) { page.drawLine({ start: { x, y: y - 1.5 }, end: { x: x + w.w, y: y - 1.5 }, thickness: 0.5, color: acc }); links.push({ page, rect: [x, y - 2, x + w.w, y + size], url: w.link }); } } x += w.w; }
    }
  }
  newPage();
  for (const b of mdBlocks(src)) {
    if (b.k === 'h') { const sz = base * [2.1, 1.65, 1.35, 1.15, 1.05, 1][b.lv - 1]; y -= sz * 0.5; need(sz * 2); flow(b.runs, sz, M, W, { bold: true, color: b.lv <= 2 ? acc : ink, lh: 1.25 }); if (b.lv <= 2) { y -= 5; page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: b.lv === 1 ? 1.2 : 0.6, color: rgb(0.85, 0.85, 0.88) }); } y -= sz * 0.35; }
    else if (b.k === 'p') { flow(b.runs, base, M, W); y -= base * 0.6; }
    else if (b.k === 'quote') { const top = y; flow(b.runs, base, M + 14, W - 14, { color: grey }); page.drawRectangle({ x: M + 2, y: y - base * 0.3, width: 3, height: Math.max(base, top - y), color: acc }); y -= base * 0.8; }
    else if (b.k === 'list') { b.items.forEach(it => { const ind = M + 6 + it.lv * 16, mw = it.mark === '•' ? 10 : F.r.widthOfTextAtSize(it.mark, base) + 5; need(base * 1.45); const top = y; flow(it.runs, base, ind + mw + 4, W - (ind - M) - mw - 4); page.drawText(it.mark, { x: ind, y: top - base * 1.45, size: base, font: F.r, color: ink }); }); y -= base * 0.6; }
    else if (b.k === 'code') { const sz = base * 0.85, lh = sz * 1.4; const lines = b.lines.flatMap(l => { const out = [], max = Math.floor((W - 16) / F.c.widthOfTextAtSize('m', sz)); let s = l.replace(/\t/g, '  '); do { out.push(s.slice(0, max)); s = s.slice(max); } while (s.length); return out; }); let k = 0; while (k < lines.length) { need(lh + 12); const room = Math.max(1, Math.floor((y - M - 12) / lh)), chunk = lines.slice(k, k + room), h = chunk.length * lh + 12; page.drawRectangle({ x: M, y: y - h, width: W, height: h, color: rgb(0.96, 0.96, 0.97), borderColor: rgb(0.88, 0.88, 0.9), borderWidth: 0.6 }); chunk.forEach((l, j) => page.drawText(safeText(F.c, l), { x: M + 8, y: y - 6 - (j + 1) * lh + sz * 0.3, size: sz, font: F.c, color: ink })); y -= h; k += chunk.length; if (k < lines.length) newPage(); } y -= base * 0.8; }
    else if (b.k === 'hr') { need(base * 1.5); y -= base * 0.7; page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.8, color: rgb(0.8, 0.8, 0.83) }); y -= base * 0.7; }
    else if (b.k === 'table') { const cols = Math.max(...b.rows.map(r => r.length)), cw = W / cols, sz = base * 0.9; b.rows.forEach((r, ri) => { const cells = r.map(c => { const f = ri === 0 ? F.b : F.r, words = safeText(f, c).split(/\s+/); const ls = []; let cur = ''; words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(t, sz) > cw - 8 && cur) { ls.push(cur); cur = w; } else cur = t; }); ls.push(cur); return ls; }); const h = Math.max(...cells.map(c => c.length)) * sz * 1.3 + 8; need(h); if (ri === 0) page.drawRectangle({ x: M, y: y - h, width: W, height: h, color: rgb(0.94, 0.94, 0.96) }); cells.forEach((ls, ci) => ls.forEach((t, li) => page.drawText(t, { x: M + ci * cw + 4, y: y - 4 - (li + 1) * sz * 1.3 + sz * 0.3, size: sz, font: ri === 0 ? F.b : F.r, color: ink }))); y -= h; page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.5, color: rgb(0.82, 0.82, 0.86) }); }); y -= base * 0.8; }
  }
  for (const l of links) { const a = d.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: l.rect, Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(l.url) } }); l.page.node.addAnnot(d.context.register(a)); }
  if (o.title) d.setTitle(o.title);
  return d.save();
}
T({ name: 'Markdown to PDF', desc: 'Turn Markdown into a clean PDF with real, selectable text and working links', icon: 'doc', pop: 20, tags: ['PDF', 'MARKDOWN'],
  render(el) {
    el.innerHTML = `<div class="row" style="margin-bottom:8px"><label class="btn sm">Open .md file<input type="file" id="mdF" hidden accept=".md,.markdown,.txt,text/*"></label><button class="btn sm" id="mdS">Sample</button><button class="btn sm" id="mdC">Clear</button></div>
      <textarea class="inp code" id="mdT" rows="16" spellcheck="false"></textarea>
      <div class="opts" style="margin-top:12px"><label class="field"><span>PAGE</span><select class="inp" id="mdP"><option>A4</option><option>Letter</option><option>A5</option><option>Legal</option></select></label>
      <label class="field"><span>FONT</span><select class="inp" id="mdFo"><option value="sans">Sans-serif</option><option value="serif">Serif</option></select></label>
      <label class="field"><span>TEXT SIZE</span><input class="inp" type="number" id="mdZ" value="11" min="7" max="18" style="width:70px"></label>
      <label class="field"><span>MARGIN (MM)</span><input class="inp" type="number" id="mdM" value="20" min="5" max="50" style="width:70px"></label>
      <label class="field"><span>ACCENT</span><input type="color" id="mdA" value="#2b59c3"></label><label class="check"><input type="checkbox" id="mdN" checked>Page numbers</label></div>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="mdGo">Create PDF</button><button class="btn" id="mdPv">Preview</button><span class="note" id="mdNo" style="margin:0"></span></div><div id="mdV" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); $('#mdT').value = MD_SAMPLE;
    $('#mdF').onchange = async e => { const f = e.target.files[0]; if (f) $('#mdT').value = await U.readFile(f); e.target.value = ''; };
    $('#mdS').onclick = () => $('#mdT').value = MD_SAMPLE; $('#mdC').onclick = () => $('#mdT').value = '';
    const build = () => mdToPdf($('#mdT').value, { size: $('#mdP').value, font: $('#mdFo').value, fs: clamp(+$('#mdZ').value || 11, 7, 18), margin: clamp(+$('#mdM').value || 20, 5, 50), accent: $('#mdA').value, num: $('#mdN').checked, title: ($('#mdT').value.match(/^#\s+(.*)/m) || [])[1] });
    $('#mdGo').onclick = async () => { try { if (!$('#mdT').value.trim()) throw new Error('Type or paste some Markdown first'); const b = await build(); savePdf(b, 'document.pdf'); $('#mdNo').className = 'note'; $('#mdNo').textContent = `Created ${U.fmtBytes(b.length)}. Download started.`; } catch (e) { $('#mdNo').className = 'note err'; $('#mdNo').textContent = e.message; } };
    $('#mdPv').onclick = async () => { try { const doc = await openJs(await build()); $('#mdV').innerHTML = ''; for (let i = 0; i < Math.min(doc.numPages, 6); i++) { const c = await renderPage(doc, i, 1); c.style.cssText = 'max-width:100%;border:1px solid var(--line);margin:0 8px 8px 0;width:300px'; $('#mdV').appendChild(c); } $('#mdNo').className = 'note'; $('#mdNo').textContent = `${plural(doc.numPages, 'page')}${doc.numPages > 6 ? ' (showing the first 6)' : ''}`; closeJs(doc); } catch (e) { $('#mdNo').className = 'note err'; $('#mdNo').textContent = e.message; } };
  } });

/* ---------------- text helpers shared by viewer / search ---------------- */
async function pageText(doc, i) { const p = await doc.getPage(i + 1), tc = await p.getTextContent(); return tc.items.filter(t => 'str' in t); }
const joinText = items => items.map(t => t.str + (t.hasEOL ? '\n' : '')).join('');
async function findText(doc, q, { cs = false, word = false } = {}) {
  const out = []; if (!q) return out; const needle = cs ? q : q.toLowerCase(), re = word ? new RegExp(`\\b${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, cs ? 'g' : 'gi') : null;
  for (let i = 0; i < doc.numPages; i++) {
    for (const it of await pageText(doc, i)) {
      const s = cs ? it.str : it.str.toLowerCase(); if (!s) continue; let k = -1;
      const hits = re ? [...it.str.matchAll(re)].map(m => m.index) : (() => { const a = []; while ((k = s.indexOf(needle, k + 1)) >= 0) a.push(k); return a; })();
      const [a, b, c, dd, e, f] = it.transform, h = Math.hypot(c, dd) || Math.hypot(a, b), len = it.str.length, ux = a / (Math.hypot(a, b) || 1), uy = b / (Math.hypot(a, b) || 1);
      for (const st of hits) { const x0 = it.width * st / len, x1 = it.width * (st + q.length) / len; out.push({ page: i, quad: [[e + ux * x0 - uy * (-0.25 * h), f + uy * x0 + ux * (-0.25 * h)], [e + ux * x1 + uy * 0.25 * h, f + uy * x1 - ux * 0.25 * h], [e + ux * x1 - uy * h, f + uy * x1 + ux * h], [e + ux * x0 - uy * h, f + uy * x0 + ux * h]], text: it.str }); }
    }
  }
  return out;
}
const quadBox = q => [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))];
Object.assign(P, { pageText, joinText, findText, quadBox });

/* ---------------- conversions ---------------- */
pdfTool({ name: 'PDF to HTML', desc: 'Convert a PDF into an HTML page, keeping the layout or as clean reflowed text', icon: 'code', pop: 30, action: 'Convert to HTML',
  options: [{ id: 'mode', label: 'Style', type: 'select', value: 'layout', options: [['layout', 'Keep layout (positioned text)'], ['layoutbg', 'Keep layout + page images behind text'], ['flow', 'Reflowed text (clean, responsive)']] }, { id: 'r', label: 'Pages (blank = all)', type: 'text', value: '', width: 120 }],
  async run(ctx) {
    const o = ctx.opts(), doc = ctx.jsDoc, idx = targetPages(ctx, doc.numPages, o.r), esc = U.esc, title = esc(stem(ctx.file.name));
    let body = '';
    for (const i of idx) {
      ctx.note(`Converting page ${i + 1}…`);
      const p = await doc.getPage(i + 1), vp = p.getViewport({ scale: 1 }), items = (await p.getTextContent()).items.filter(t => 'str' in t && t.str.trim());
      if (o.mode === 'flow') {
        const lines = []; items.forEach(t => { const y = Math.round(t.transform[5]), L = lines.find(l => Math.abs(l.y - y) < 3); if (L) L.items.push(t); else lines.push({ y, items: [t], h: Math.hypot(t.transform[2], t.transform[3]) }); });
        lines.sort((a, b) => b.y - a.y); const paras = []; let cur = null, prevY = null;
        const bodyH = lines.map(l => l.h).sort((a, b) => a - b)[Math.floor(lines.length / 2)] || 10;
        lines.forEach(l => { const txt = l.items.sort((a, b) => a.transform[4] - b.transform[4]).map(t => t.str).join(' ').replace(/\s+/g, ' ').trim(); const gap = prevY == null ? 0 : prevY - l.y; const head = l.h > bodyH * 1.25; if (!cur || head || cur.head || gap > l.h * 1.8) { cur = { head, h: l.h, t: txt }; paras.push(cur); } else cur.t += (cur.t.endsWith('-') ? '' : ' ') + txt; prevY = l.y; });
        body += `<section class="page"><div class="pn">Page ${i + 1}</div>${paras.map(p => p.head ? `<h2>${esc(p.t)}</h2>` : `<p>${esc(p.t)}</p>`).join('\n')}</section>\n`;
      } else {
        let bg = ''; if (o.mode === 'layoutbg') { const c = await renderPage(doc, i, 1.5); bg = `background-image:url(${c.toDataURL('image/jpeg', 0.8)});`; }
        const spans = items.map(t => { const [x, y] = vp.convertToViewportPoint(t.transform[4], t.transform[5]), h = Math.hypot(t.transform[2], t.transform[3]), font = (t.fontName && (/bold/i.test(t.fontName) ? 'font-weight:700;' : '')); return `<span style="left:${x.toFixed(1)}px;top:${(y - h * 0.85).toFixed(1)}px;font-size:${h.toFixed(1)}px;${font}${bg ? 'color:transparent;' : ''}">${esc(t.str)}</span>`; }).join('');
        body += `<div class="page" style="width:${vp.width.toFixed(0)}px;height:${vp.height.toFixed(0)}px;${bg}">${spans}</div>\n`;
      }
    }
    const css = o.mode === 'flow' ? `body{font:17px/1.65 Georgia,serif;max-width:740px;margin:40px auto;padding:0 20px;color:#222}h2{font:700 1.3em system-ui,sans-serif;margin:1.4em 0 .4em}.page{border-bottom:1px solid #ddd;padding-bottom:20px;margin-bottom:20px}.pn{font:12px system-ui;color:#999;text-transform:uppercase;letter-spacing:.1em}`
      : `body{background:#e8e8ec;margin:0;padding:24px}.page{position:relative;margin:0 auto 24px;background:#fff center/100% 100% no-repeat;box-shadow:0 2px 12px rgba(0,0,0,.18);overflow:hidden}.page span{position:absolute;white-space:pre;font-family:Helvetica,Arial,sans-serif;line-height:1;transform-origin:0 0}`;
    const html = `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${css}</style></head><body>\n${body}</body></html>`;
    const blob = new Blob([html], { type: 'text/html' }), url = URL.createObjectURL(blob);
    return { blob, name: stem(ctx.file.name) + '.html', note: `Converted ${plural(idx.length, 'page')} · ${U.fmtBytes(blob.size)}. Download started.`, html: `<iframe src="${url}" style="width:100%;height:480px;border:var(--bw) solid var(--line);border-radius:var(--r);background:#fff" title="Preview"></iframe>` };
  } });

const objGet = (objs, id) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), 8000); try { objs.get(id, v => { clearTimeout(t); res(v); }); } catch (e) { clearTimeout(t); rej(e); } });
function imgToCanvas(im) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
  if (im.bitmap) { x.drawImage(im.bitmap, 0, 0); return c; }
  if (im.data) {
    const id = x.createImageData(im.width, im.height), d = id.data, s = im.data, n = im.width * im.height;
    if (im.kind === 3 || s.length === n * 4) d.set(s.subarray(0, n * 4));
    else if (im.kind === 2 || s.length === n * 3) for (let i = 0, j = 0; i < n; i++, j += 3) { d[i * 4] = s[j]; d[i * 4 + 1] = s[j + 1]; d[i * 4 + 2] = s[j + 2]; d[i * 4 + 3] = 255; }
    else { const row = (im.width + 7) >> 3; for (let y = 0; y < im.height; y++) for (let xx = 0; xx < im.width; xx++) { const v = (s[y * row + (xx >> 3)] >> (7 - (xx & 7))) & 1 ? 255 : 0, k = (y * im.width + xx) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; } }
    x.putImageData(id, 0, 0); return c;
  }
  return null;
}
pdfTool({ name: 'Extract PDF Images', desc: 'Pull out the pictures embedded in a PDF and save them as PNG or JPG', icon: 'image', pop: 18, action: 'Find images', tags: ['PDF', 'IMAGE'],
  options: [{ id: 'fmt', label: 'Save as', type: 'select', value: 'png', options: [['png', 'PNG (lossless)'], ['jpg', 'JPG (smaller)']] }, { id: 'min', label: 'Skip images smaller than (px)', type: 'number', value: 24, min: 0 }, { id: 'r', label: 'Pages (blank = all)', type: 'text', value: '', width: 120 }],
  async run(ctx) {
    const o = ctx.opts(), doc = ctx.jsDoc, { OPS } = await pdfjs(), idx = targetPages(ctx, doc.numPages, o.r), seen = new Set(), found = [];
    const kinds = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageXObjectRepeat, OPS.paintJpegXObject].filter(v => v != null));
    for (const i of idx) {
      ctx.note(`Scanning page ${i + 1} of ${doc.numPages}…`);
      const p = await doc.getPage(i + 1), ops = await p.getOperatorList();
      for (let k = 0; k < ops.fnArray.length; k++) {
        if (!kinds.has(ops.fnArray[k])) continue; const a = ops.argsArray[k]; let im = null, id = null;
        if (ops.fnArray[k] === OPS.paintInlineImageXObject) im = a[0]; else { id = a[0]; if (seen.has(id)) continue; seen.add(id); try { im = await objGet(String(id).startsWith('g_') ? p.commonObjs : p.objs, id); } catch { im = null; } }
        if (!im || im.width < o.min || im.height < o.min) continue; const c = imgToCanvas(im); if (c) found.push({ page: i, c });
      }
    }
    if (!found.length) return { note: 'No embedded images found. (Scanned pages and vector drawings are not stored as separate images; try PDF to Images instead.)', html: '' };
    const files = [], ext = o.fmt; ctx.note('Saving…');
    for (const [k, f] of found.entries()) { const b = await TB.img.encode(f.c, ext, { q: 90 }); files.push({ name: `${stem(ctx.file.name)}-p${f.page + 1}-img${k + 1}.${ext}`, data: new Uint8Array(await b.arrayBuffer()), f }); }
    const grid = `<div class="gf-grid">${files.slice(0, 120).map((x, k) => `<figure><img src="${URL.createObjectURL(new Blob([x.data], { type: ext === 'png' ? 'image/png' : 'image/jpeg' }))}" alt=""><figcaption>Page ${x.f.page + 1} · ${x.f.c.width}×${x.f.c.height}</figcaption></figure>`).join('')}</div>`;
    if (files.length === 1) return { blob: new Blob([files[0].data]), name: files[0].name, note: 'Found 1 image. Download started.', html: grid };
    return { blob: U.zip(files.map(({ name, data }) => ({ name, data }))), name: stem(ctx.file.name) + '-images.zip', note: `Found ${files.length} images. Download (ZIP) started.`, html: grid };
  } });

pdfTool({ name: 'PDF Attachment Extractor', desc: 'List and save files that are embedded inside a PDF', icon: 'file', pop: 65, action: 'Download all attachments',
  async onLoad(ctx) {
    const doc = ctx.jsDoc, list = []; const att = await doc.getAttachments().catch(() => null);
    if (att) for (const [k, v] of Object.entries(att)) list.push({ name: v.filename || k, content: v.content, desc: v.description || '', where: 'Document' });
    for (let i = 0; i < doc.numPages; i++) { const ann = await (await doc.getPage(i + 1)).getAnnotations().catch(() => []); ann.filter(a => a.file || a.attachment).forEach(a => { const f = a.file || a.attachment; list.push({ name: f.filename, content: f.content, desc: f.description || a.contentsObj?.str || '', where: `Page ${i + 1} (annotation)` }); }); }
    ctx.list = list; const out = ctx.el.querySelector('#pdOut');
    out.innerHTML = list.length ? U.table(['File', 'Size', 'Where', 'Description', ''], list.map((f, i) => [f.name, U.fmtBytes(f.content?.length || 0), f.where, f.desc, `<button class="btn sm" data-att="${i}">Save</button>`]), { raw: [4] }) : '<div class="note">This PDF has no attachments.</div>';
    out.onclick = e => { const b = e.target.closest('[data-att]'); if (b) { const f = list[+b.dataset.att]; U.download(f.name, new Blob([f.content])); } };
    ctx.el.querySelector('#pdGo').disabled = !list.length;
  },
  async run(ctx) {
    const l = ctx.list || []; if (!l.length) throw new Error('This PDF has no attachments');
    if (l.length === 1) return { blob: new Blob([l[0].content]), name: l[0].name, note: 'Download started.' };
    const used = new Set(); return { blob: U.zip(l.map(f => { let n = f.name, k = 1; while (used.has(n)) n = f.name.replace(/(\.[^.]*)?$/, `-${k++}$1`); used.add(n); return { name: n, data: f.content }; })), name: stem(ctx.file.name) + '-attachments.zip', note: `Saved ${l.length} attachments in a ZIP file.` };
  } });

/* ---------------- inspectors ---------------- */
const STOP = new Set('the a an and or of to in on for is are was were be been it its this that with as at by from not but have has had i you he she they we our your their his her them us me my so if then than there which who what when where how all any can will would should could do does did no yes up out about into over also more most other some such only own same too very just'.split(' '));
pdfTool({ name: 'PDF Word Counter', desc: 'Count words, characters and reading time in a PDF, page by page', icon: 'hash', pop: 33, action: 'Count again', tags: ['PDF', 'TEXT'],
  async onLoad(ctx) { await ctx.run(); },
  init(ctx) { ctx.run = async () => { const doc = ctx.jsDoc; if (!doc) return; const rows = [], freq = new Map(); let W = 0, C = 0, Cn = 0, S = 0;
    for (let i = 0; i < doc.numPages; i++) { ctx.note(`Reading page ${i + 1}…`); const t = joinText(await pageText(doc, i)), words = t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []; W += words.length; C += t.replace(/\n/g, '').length; Cn += t.replace(/\s/g, '').length; S += (t.match(/[.!?](\s|$)/g) || []).length; words.forEach(w => { const k = w.toLowerCase(); if (k.length > 2 && !STOP.has(k) && !/^\d+$/.test(k)) freq.set(k, (freq.get(k) || 0) + 1); }); rows.push([i + 1, words.length.toLocaleString(), t.replace(/\s/g, '').length.toLocaleString()]); }
    const top = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 15), min = n => n < 1 ? '< 1 min' : Math.round(n) + ' min';
    ctx.el.querySelector('#pdOut').innerHTML = `<div class="stat-grid">${[['Words', W], ['Characters', C], ['Without spaces', Cn], ['Sentences', S], ['Pages', doc.numPages], ['Words / page', Math.round(W / doc.numPages)], ['Reading time', min(W / 230)], ['Speaking time', min(W / 130)]].map(([k, v]) => `<div class="stat"><b>${typeof v === 'number' ? v.toLocaleString() : v}</b><span>${k}</span></div>`).join('')}</div>
      ${W === 0 ? '<div class="note err">No text was found. This PDF is probably scanned images; use an OCR tool first.</div>' : ''}
      <div class="cols2" style="margin-top:12px"><div><div class="lbl2">PER PAGE</div>${U.table(['Page', 'Words', 'Characters'], rows)}</div><div><div class="lbl2">MOST USED WORDS</div>${top.length ? U.table(['Word', 'Times'], top) : ''}</div></div>`;
    ctx.note(''); return { note: '' }; }; },
  async run(ctx) { return ctx.run(); } });

pdfTool({ name: 'PDF Size Analyzer', desc: 'See what makes a PDF big: images, fonts, page content or metadata', icon: 'db', pop: 58, action: 'Analyze again', needsJs: false,
  async onLoad(ctx) { await ctx.run(); },
  init(ctx) { ctx.run = async () => {
    const L = await pdfLib(), d = await openLib(ctx.bytes), C = d.context, { PDFName, PDFRawStream, PDFStream, PDFDict, PDFRef, PDFArray } = L;
    const N = n => PDFName.of(n), cat = { Images: 0, Fonts: 0, 'Page content': 0, 'Forms & drawings': 0, 'Colour profiles': 0, Metadata: 0, Attachments: 0, 'Other objects': 0 }, cnt = Object.fromEntries(Object.keys(cat).map(k => [k, 0]));
    const fontRefs = new Set(), contentRefs = new Set(), big = [];
    for (const [ref, obj] of C.enumerateIndirectObjects()) if (obj instanceof PDFDict && obj.get(N('Type')) === N('FontDescriptor')) ['FontFile', 'FontFile2', 'FontFile3'].forEach(k => { const r = obj.get(N(k)); if (r instanceof PDFRef) fontRefs.add(r.toString()); });
    d.getPages().forEach(p => { const c = p.node.get(N('Contents')); if (c instanceof PDFRef) contentRefs.add(c.toString()); else if (c instanceof PDFArray) c.asArray().forEach(r => r instanceof PDFRef && contentRefs.add(r.toString())); });
    for (const [ref, obj] of C.enumerateIndirectObjects()) {
      let size = 0, k = 'Other objects', desc = '';
      try { size = obj instanceof PDFRawStream ? obj.contents.length : obj.sizeInBytes ? obj.sizeInBytes() : 0; } catch {}
      if (obj instanceof PDFStream) {
        const dict = obj.dict, st = dict.get(N('Subtype')), ty = dict.get(N('Type'));
        if (st === N('Image')) { k = 'Images'; desc = `${dict.get(N('Width'))}×${dict.get(N('Height'))} ${String(dict.get(N('Filter')) || '').replace(/[\[\]\/]/g, '') || 'raw'}`; }
        else if (fontRefs.has(ref.toString())) k = 'Fonts';
        else if (contentRefs.has(ref.toString())) k = 'Page content';
        else if (st === N('Form')) k = 'Forms & drawings';
        else if (ty === N('Metadata')) k = 'Metadata';
        else if (ty === N('EmbeddedFile')) k = 'Attachments';
        else if (dict.get(N('N')) && !dict.get(N('Subtype'))) k = 'Colour profiles';
      }
      cat[k] += size; cnt[k]++; big.push({ ref: ref.toString().replace(' R', ''), k, size, desc });
    }
    const total = Object.values(cat).reduce((a, b) => a + b, 0) || 1, fileSize = ctx.bytes.length;
    const bars = Object.entries(cat).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="sz-row"><span>${k}</span><div class="sz-bar"><i style="width:${(v / total * 100).toFixed(1)}%"></i></div><b>${U.fmtBytes(v)}</b><em>${(v / total * 100).toFixed(1)}% · ${plural(cnt[k], 'object')}</em></div>`).join('');
    big.sort((a, b) => b.size - a.size);
    const tip = cat.Images / total > 0.5 ? 'Images make up most of this file. Compress PDF (balanced) will shrink it the most.' : cat.Fonts / total > 0.4 ? 'Embedded fonts are a large share. That is normal for short documents; the size will not grow much with more pages.' : cat['Page content'] / total > 0.5 ? 'Most of the size is page drawing instructions (vector graphics or lots of text). Lossless compression may help a little.' : 'The size is spread out; lossless compression may save a little.';
    ctx.el.querySelector('#pdOut').innerHTML = `<div class="big-out" style="font-size:26px">${U.fmtBytes(fileSize)} <span style="font-size:14px;color:var(--ink-3)">${plural(d.getPageCount(), 'page')} · ${U.fmtBytes(Math.round(fileSize / d.getPageCount()))} per page</span></div><div class="sz">${bars}</div><div class="note">${tip}</div><div class="lbl2" style="margin-top:12px">LARGEST OBJECTS</div>${U.table(['Object', 'Kind', 'Size', 'Details'], big.slice(0, 12).map(b => [b.ref, b.k, U.fmtBytes(b.size), b.desc]))}`;
    ctx.note(''); return { note: '' }; }; },
  async run(ctx) { return ctx.run(); } });

pdfTool({ name: 'PDF Color Space Inspector', desc: 'Find which pages are in colour, grayscale or black & white, and which colour spaces are used', icon: 'palette', pop: 62, action: 'Inspect again',
  async onLoad(ctx) { await ctx.run(); },
  init(ctx) { ctx.run = async () => {
    const doc = ctx.jsDoc, L = await pdfLib(), ld = await openLib(ctx.bytes).catch(() => null), rows = []; let col = 0, gray = 0, bw = 0;
    const csNames = page => { const set = new Set(); if (!page) return set; const N = n => L.PDFName.of(n); const walk = (o, depth = 0) => { if (!o || depth > 6) return; o = ld.context.lookup(o); if (o instanceof L.PDFName) { const s = o.asString().slice(1); if (/^(Device(RGB|CMYK|Gray|N)|ICCBased|Separation|Indexed|Lab|CalRGB|CalGray|Pattern)$/.test(s)) set.add(s); } else if (o instanceof L.PDFArray) o.asArray().forEach(x => walk(x, depth + 1)); else if (o instanceof L.PDFDict) { for (const [k, v] of o.entries()) { const kn = k.asString(); if (/^\/(ColorSpace|CS|XObject|Resources|Pattern|Shading|Group)$/.test(kn) || o.get(N('Subtype')) === N('Image') || depth > 0) walk(v, depth + 1); } } else if (o && o.dict) walk(o.dict, depth + 1); }; walk(page.node.get(N('Resources'))); return set; };
    for (let i = 0; i < doc.numPages; i++) {
      ctx.note(`Checking page ${i + 1} of ${doc.numPages}…`);
      const c = await renderPage(doc, i, 0.5), dd = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let colored = 0, mid = 0; const n = dd.length / 4;
      for (let k = 0; k < dd.length; k += 4) { const r = dd[k], g = dd[k + 1], b = dd[k + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn > 28) colored++; else if (mx > 40 && mx < 215) mid++; }
      const pc = colored / n * 100, kind = pc > 0.05 ? 'Colour' : mid / n > 0.01 ? 'Grayscale' : 'Black & white'; if (kind === 'Colour') col++; else if (kind === 'Grayscale') gray++; else bw++;
      const cs = [...csNames(ld && ld.getPage(i))].join(', ') || '—';
      rows.push([i + 1, `<span class="cs-tag cs-${kind[0]}">${kind}</span>`, kind === 'Colour' ? pc.toFixed(2) + '%' : '0%', U.esc(cs)]);
    }
    const colourPages = rows.filter(r => /Colour/.test(r[1])).map(r => r[0] - 1);
    ctx.el.querySelector('#pdOut').innerHTML = `<div class="stat-grid">${[['Colour pages', col], ['Grayscale pages', gray], ['Black & white pages', bw]].map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('')}</div>${colourPages.length ? `<div class="note">Colour pages: <b>${rangeStr(colourPages)}</b>. Useful for print shops that charge per colour page.</div>` : ''}${U.table(['Page', 'Looks like', 'Coloured area', 'Colour spaces declared'], rows, { raw: [1] })}`;
    ctx.note(''); return { note: '' }; }; },
  async run(ctx) { return ctx.run(); } });

/* ---------------- viewer ---------------- */
T({ name: 'PDF Viewer', desc: 'Read PDFs with zoom, search, thumbnails and keyboard navigation', icon: 'pdf', pop: 8,
  render(el) {
    el.innerHTML = `<div id="vwIn"></div><div id="vwUI" hidden><div class="vw-bar"><button class="btn sm" id="vwSide" title="Thumbnails">☰</button><button class="btn sm" id="vwPrev">◀</button><input class="inp" id="vwPg" style="width:56px;text-align:center"><span class="note" id="vwTot" style="margin:0"></span><button class="btn sm" id="vwNext">▶</button><span class="pe-sep"></span>
      <button class="btn sm" id="vwZo">－</button><select class="inp" id="vwZ"><option value="fitw">Fit width</option><option value="fitp">Fit page</option><option value="0.5">50%</option><option value="0.75">75%</option><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option><option value="2">200%</option><option value="3">300%</option></select><button class="btn sm" id="vwZi">＋</button><button class="btn sm" id="vwRot" title="Rotate view">⟳</button><span class="pe-sep"></span>
      <input class="inp" id="vwQ" placeholder="Search text…" style="width:170px"><button class="btn sm" id="vwQp">↑</button><button class="btn sm" id="vwQn">↓</button><span class="note" id="vwQN" style="margin:0"></span><label class="check" style="margin:0"><input type="checkbox" id="vwCs">Match case</label><span class="pe-sep"></span><button class="btn sm" id="vwFs">Full screen</button><button class="btn sm" id="vwInfo">Info</button></div>
      <div class="vw-main" id="vwMain"><div class="vw-side" id="vwThumbs" hidden></div><div class="vw-scroll" id="vwSc"></div></div><div id="vwMeta"></div></div>`;
    const $ = s => el.querySelector(s); let doc = null, zoom = 'fitw', rot = 0, sizes = [], hits = [], hi = -1, io = null, rendered = new Map(), cancelT = null, name = '';
    const sc = $('#vwSc');
    const scaleFor = i => { const [w, h] = rot % 180 ? [sizes[i][1], sizes[i][0]] : sizes[i]; if (zoom === 'fitw') return (sc.clientWidth - 40) / w; if (zoom === 'fitp') return Math.min((sc.clientWidth - 40) / w, (sc.clientHeight - 30) / h); return +zoom; };
    const layout = () => {
      io && io.disconnect(); rendered.clear(); sc.innerHTML = sizes.map((s, i) => { const k = scaleFor(i), [w, h] = rot % 180 ? [s[1], s[0]] : s; return `<div class="vw-page" data-p="${i}" style="width:${w * k}px;height:${h * k}px"><canvas></canvas><div class="vw-hl"></div><span class="vw-pn">${i + 1}</span></div>`; }).join('');
      io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) draw(+e.target.dataset.p); }), { root: sc, rootMargin: '600px 0px' });
      sc.querySelectorAll('.vw-page').forEach(p => io.observe(p)); $('#vwZ').value = zoom;
    };
    const draw = async i => {
      const k = scaleFor(i), key = k + ':' + rot; if (rendered.get(i) === key) return; rendered.set(i, key);
      const p = await doc.getPage(i + 1), dpr = window.devicePixelRatio || 1, vp = p.getViewport({ scale: k * dpr, rotation: (p.rotate + rot) % 360 }), box = sc.querySelector(`.vw-page[data-p="${i}"]`); if (!box) return;
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise.catch(() => {});
      if (rendered.get(i) !== key) return; box.querySelector('canvas').replaceWith(c); marks(i);
    };
    const marks = i => { const box = sc.querySelector(`.vw-page[data-p="${i}"]`); if (!box || !doc) return; doc.getPage(i + 1).then(p => { const vp = p.getViewport({ scale: scaleFor(i), rotation: (p.rotate + rot) % 360 }); box.querySelector('.vw-hl').innerHTML = hits.map((h, k) => ({ h, k })).filter(x => x.h.page === i).map(({ h, k }) => { const pts = h.quad.map(q => vp.convertToViewportPoint(q[0], q[1])), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return `<i class="${k === hi ? 'on' : ''}" style="left:${Math.min(...xs)}px;top:${Math.min(...ys)}px;width:${Math.max(...xs) - Math.min(...xs)}px;height:${Math.max(...ys) - Math.min(...ys)}px"></i>`; }).join(''); }); };
    const cur = () => { const top = sc.scrollTop + 40; let best = 0; sc.querySelectorAll('.vw-page').forEach(p => { if (p.offsetTop <= top) best = +p.dataset.p; }); return best; };
    const go = i => { if (!doc) return; i = clamp(i, 0, doc.numPages - 1); const p = sc.querySelector(`.vw-page[data-p="${i}"]`); if (p) sc.scrollTop = p.offsetTop - 12; $('#vwPg').value = i + 1; };
    sc.addEventListener('scroll', () => { if (doc) { const c = cur(); $('#vwPg').value = c + 1; $('#vwThumbs').querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === c)); } });
    dropZone($('#vwIn'), { onFiles: async fs => {
      try { if (cancelT) cancelT(); closeJs(doc); const f = fs[0]; name = f.name; doc = await openJs(await U.readFile(f, 'buffer')); sizes = [];
        for (let i = 0; i < doc.numPages; i++) { const v = (await doc.getPage(i + 1)).getViewport({ scale: 1 }); sizes.push([v.width, v.height]); }
        $('#vwIn .drop').firstChild.textContent = `${f.name} · ${plural(doc.numPages, 'page')} (click to change)`; $('#vwUI').hidden = false; $('#vwTot').textContent = '/ ' + doc.numPages; hits = []; hi = -1; $('#vwQN').textContent = ''; rot = 0;
        $('#vwThumbs').innerHTML = sizes.map((_, i) => `<button data-p="${i}"><canvas data-p="${i}"></canvas><span>${i + 1}</span></button>`).join(''); cancelT = P.renderThumbs(doc, $('#vwThumbs'), { width: 110 });
        requestAnimationFrame(() => { layout(); go(0); }); $('#vwMeta').innerHTML = '';
      } catch (e) { $('#vwIn').insertAdjacentHTML('beforeend', `<div class="note err">${U.esc(e.message)}</div>`); }
    } });
    const setZoom = z => { if (!doc) { zoom = z; return; } const c = doc ? cur() : 0; zoom = z; layout(); go(c); };
    const step = dir => { const cs = scaleFor(cur()), lv = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4], nx = dir > 0 ? lv.find(v => v > cs + 0.01) || 4 : [...lv].reverse().find(v => v < cs - 0.01) || 0.25; if (![...$('#vwZ').options].some(o => o.value === String(nx))) $('#vwZ').insertAdjacentHTML('beforeend', `<option value="${nx}">${nx * 100}%</option>`); setZoom(String(nx)); };
    $('#vwZ').onchange = () => setZoom($('#vwZ').value); $('#vwZi').onclick = () => step(1); $('#vwZo').onclick = () => step(-1);
    $('#vwRot').onclick = () => { const c = cur(); rot = (rot + 90) % 360; layout(); go(c); };
    $('#vwPrev').onclick = () => go(cur() - 1); $('#vwNext').onclick = () => go(cur() + 1);
    $('#vwPg').onchange = () => go((+$('#vwPg').value || 1) - 1);
    $('#vwSide').onclick = () => { $('#vwThumbs').hidden = !$('#vwThumbs').hidden; setZoom(zoom); };
    $('#vwThumbs').onclick = e => { const b = e.target.closest('[data-p]'); if (b) go(+b.dataset.p); };
    $('#vwFs').onclick = () => $('#vwMain').requestFullscreen?.().then(() => setTimeout(() => setZoom(zoom), 150));
    const search = async () => { const q = $('#vwQ').value; hits = q ? await findText(doc, q, { cs: $('#vwCs').checked }) : []; hi = hits.length ? 0 : -1; $('#vwQN').textContent = q ? (hits.length ? `1 of ${hits.length}` : 'No matches') : ''; for (let i = 0; i < doc.numPages; i++) marks(i); if (hits.length) go(hits[0].page); };
    const jump = d => { if (!hits.length) return; hi = (hi + d + hits.length) % hits.length; $('#vwQN').textContent = `${hi + 1} of ${hits.length}`; for (let i = 0; i < doc.numPages; i++) marks(i); go(hits[hi].page); };
    $('#vwQ').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (hits.length && e.target.dataset.q === e.target.value) jump(e.shiftKey ? -1 : 1); else { e.target.dataset.q = e.target.value; search(); } } };
    $('#vwQn').onclick = () => jump(1); $('#vwQp').onclick = () => jump(-1); $('#vwCs').onchange = () => doc && search();
    $('#vwInfo').onclick = async () => { const m = await doc.getMetadata().catch(() => ({ info: {} })), i = m.info || {}; $('#vwMeta').innerHTML = U.table(['Property', 'Value'], [['File', name], ['Pages', doc.numPages], ['Title', i.Title || ''], ['Author', i.Author || ''], ['Creator', i.Creator || ''], ['Producer', i.Producer || ''], ['PDF version', i.PDFFormatVersion || ''], ['Page size (first)', `${Math.round(sizes[0][0] / MM)} × ${Math.round(sizes[0][1] / MM)} mm`]].filter(r => r[1] !== '')); };
    const key = e => { if (!doc || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || !el.isConnected) return; if (e.key === 'ArrowRight' || e.key === 'PageDown' && e.ctrlKey) { go(cur() + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go(cur() - 1); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); $('#vwQ').focus(); } else if (e.key === '+' || e.key === '=') step(1); else if (e.key === '-') step(-1); };
    document.addEventListener('keydown', key); const ro = new ResizeObserver(() => { if (doc && /fit/.test(zoom)) { clearTimeout(ro.t); ro.t = setTimeout(() => setZoom(zoom), 150); } }); ro.observe(sc);
    return () => { document.removeEventListener('keydown', key); ro.disconnect(); io && io.disconnect(); if (cancelT) cancelT(); closeJs(doc); };
  } });

/* ---------------- presentation mode ---------------- */
T({ name: 'PDF Presentation Mode', desc: 'Present PDF slides full screen with keyboard control, a timer and a blackout key', icon: 'play', pop: 40,
  render(el) {
    el.innerHTML = `<div id="prIn"></div><div id="prUI" hidden><div class="row" style="margin:12px 0"><button class="btn primary" id="prGo">▶ Start presenting</button><label class="check"><input type="checkbox" id="prT" checked>Show timer and slide number</label><label class="field" style="flex-direction:row;align-items:center;gap:6px"><span>AUTO-ADVANCE (S, 0 = OFF)</span><input class="inp" type="number" id="prA" value="0" min="0" style="width:64px"></label></div>
      <div class="note">Keys: → Space PageDown next · ← PageUp previous · Home/End · type a number + Enter to jump · B black screen · W white screen · F full screen · Esc exit. Click the right half to advance, left half to go back.</div><div class="pr-stage" id="prSt"><canvas id="prCv"></canvas><div class="pr-hud" id="prH"></div><div class="pr-cover" id="prCo"></div></div></div>`;
    const $ = s => el.querySelector(s), st = $('#prSt'), cv = $('#prCv'); let doc = null, i = 0, t0 = 0, tick = null, auto = null, typed = '', cache = new Map();
    const fitRender = async (k, w, h) => { const p = await doc.getPage(k + 1), v1 = p.getViewport({ scale: 1 }), dpr = window.devicePixelRatio || 1, s = Math.min(w / v1.width, h / v1.height) * dpr, vp = p.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise; return c; };
    const show = async () => { if (!doc) return; const w = st.clientWidth, h = st.clientHeight, key = `${i}:${w}x${h}`; let c = cache.get(key); if (!c) { c = await fitRender(i, w, h); cache.set(key, c); } const dpr = window.devicePixelRatio || 1; cv.width = c.width; cv.height = c.height; cv.style.width = c.width / dpr + 'px'; cv.style.height = c.height / dpr + 'px'; cv.getContext('2d').drawImage(c, 0, 0); hud(); if (i + 1 < doc.numPages && !cache.has(`${i + 1}:${w}x${h}`)) fitRender(i + 1, w, h).then(n => cache.set(`${i + 1}:${w}x${h}`, n)); if (cache.size > 12) cache.delete(cache.keys().next().value); };
    const hud = () => { const s = Math.floor((Date.now() - t0) / 1000); $('#prH').hidden = !$('#prT').checked; $('#prH').textContent = `${i + 1} / ${doc.numPages}   ·   ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    const go = k => { if (!doc) return; i = clamp(k, 0, doc.numPages - 1); $('#prCo').className = 'pr-cover'; show(); };
    const setAuto = () => { clearInterval(auto); const s = +$('#prA').value; if (s > 0) auto = setInterval(() => { if (i < doc.numPages - 1) go(i + 1); else clearInterval(auto); }, s * 1000); };
    dropZone($('#prIn'), { onFiles: async fs => { try { closeJs(doc); cache.clear(); doc = await openJs(await U.readFile(fs[0], 'buffer')); i = 0; $('#prIn .drop').firstChild.textContent = `${fs[0].name} · ${plural(doc.numPages, 'slide')} (click to change)`; $('#prUI').hidden = false; t0 = Date.now(); requestAnimationFrame(show); } catch (e) { $('#prIn').insertAdjacentHTML('beforeend', `<div class="note err">${U.esc(e.message)}</div>`); } } });
    $('#prGo').onclick = async () => { t0 = Date.now(); try { await st.requestFullscreen(); } catch {} cache.clear(); setTimeout(show, 120); setAuto(); };
    $('#prT').onchange = () => doc && hud(); $('#prA').onchange = setAuto;
    st.onclick = e => { const r = st.getBoundingClientRect(); go(e.clientX - r.left > r.width / 2 ? i + 1 : i - 1); };
    const key = e => { if (!doc || !el.isConnected || (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.fullscreenElement)) return; const k = e.key;
      if (['ArrowRight', ' ', 'PageDown', 'ArrowDown', 'Enter'].includes(k) && !(k === 'Enter' && typed)) go(i + 1); else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(k)) go(i - 1); else if (k === 'Home') go(0); else if (k === 'End') go(doc.numPages - 1);
      else if (/^\d$/.test(k)) { typed += k; return; } else if (k === 'Enter' && typed) { go(+typed - 1); typed = ''; } else if (k.toLowerCase() === 'b') $('#prCo').className = $('#prCo').className.includes('black') ? 'pr-cover' : 'pr-cover on black'; else if (k.toLowerCase() === 'w') $('#prCo').className = $('#prCo').className.includes('white') ? 'pr-cover' : 'pr-cover on white'; else if (k.toLowerCase() === 'f') $('#prGo').click(); else return; typed = ''; e.preventDefault(); };
    document.addEventListener('keydown', key); tick = setInterval(() => doc && hud(), 1000);
    const fsch = () => { cache.clear(); setTimeout(show, 100); }; document.addEventListener('fullscreenchange', fsch);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', fsch); clearInterval(tick); clearInterval(auto); closeJs(doc); };
  } });

/* ---------------- screenshot ---------------- */
T({ name: 'PDF Screenshot', desc: 'Capture a whole page or any region of a PDF as a sharp image', icon: 'image', pop: 38, tags: ['PDF', 'IMAGE'],
  render(el) {
    el.innerHTML = `<div id="ssIn"></div><div id="ssUI" hidden><div class="opts" style="margin:12px 0"><label class="field"><span>PAGE</span><span class="row" style="gap:4px"><button class="btn sm" id="ssPv">◀</button><input class="inp" id="ssP" value="1" style="width:56px;text-align:center"><button class="btn sm" id="ssNx">▶</button></span></label>
      <label class="field"><span>RESOLUTION</span><select class="inp" id="ssD"><option value="96">96 DPI</option><option value="150">150 DPI</option><option value="200" selected>200 DPI</option><option value="300">300 DPI</option><option value="600">600 DPI</option></select></label>
      <label class="field"><span>FORMAT</span><select class="inp" id="ssF"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WebP</option></select></label>
      <label class="check"><input type="checkbox" id="ssT">Transparent background (PNG)</label></div>
      <div class="row" style="margin-bottom:8px"><button class="btn primary" id="ssGo">Download selection</button><button class="btn" id="ssAll">Download whole page</button><button class="btn" id="ssCp">Copy to clipboard</button><button class="btn sm" id="ssClr">Clear selection</button><span class="note" id="ssN" style="margin:0">Drag on the page to select a region.</span></div>
      <div class="ss-wrap" id="ssW"><canvas id="ssCv"></canvas><div class="ss-sel" id="ssSel" hidden></div></div></div>`;
    const $ = s => el.querySelector(s); let doc = null, page = 0, sel = null, drag = null, name = 'pdf';
    const show = async () => { if (!doc) return; $('#ssP').value = page + 1; const p = await doc.getPage(page + 1), w = Math.min(860, el.clientWidth - 6), v1 = p.getViewport({ scale: 1 }), dpr = window.devicePixelRatio || 1, vp = p.getViewport({ scale: w / v1.width * dpr }), c = $('#ssCv'); c.width = vp.width; c.height = vp.height; c.style.width = w + 'px'; await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise; sel = null; $('#ssSel').hidden = true; };
    const grab = async (region) => {
      const p = await doc.getPage(page + 1), s = +$('#ssD').value / 72, vp = p.getViewport({ scale: s }), cssW = $('#ssCv').getBoundingClientRect().width, f = vp.width / cssW;
      const full = document.createElement('canvas'); full.width = vp.width; full.height = vp.height; const x = full.getContext('2d'), tr = $('#ssT').checked && $('#ssF').value === 'png';
      if (!tr) { x.fillStyle = '#fff'; x.fillRect(0, 0, full.width, full.height); }
      if (full.width * full.height > 120e6) throw new Error('That resolution is too large for this page. Choose a lower DPI.');
      await p.render({ canvas: full, canvasContext: x, viewport: vp, background: tr ? 'rgba(0,0,0,0)' : '#ffffff' }).promise;
      if (!region) return full; const [X, Y, W, H] = region.map(v => Math.round(v * f)), o = document.createElement('canvas'); o.width = Math.max(1, W); o.height = Math.max(1, H); o.getContext('2d').drawImage(full, X, Y, W, H, 0, 0, W, H); return o;
    };
    const save = async region => { try { const c = await grab(region), fmt = $('#ssF').value, b = await TB.img.encode(c, fmt, { q: 92 }); U.download(`${name}-p${page + 1}${region ? '-region' : ''}.${fmt}`, b); $('#ssN').textContent = `Saved ${c.width}×${c.height} px · ${U.fmtBytes(b.size)}`; } catch (e) { $('#ssN').textContent = e.message; } };
    dropZone($('#ssIn'), { onFiles: async fs => { try { closeJs(doc); name = stem(fs[0].name); doc = await openJs(await U.readFile(fs[0], 'buffer')); page = 0; $('#ssIn .drop').firstChild.textContent = `${fs[0].name} · ${plural(doc.numPages, 'page')} (click to change)`; $('#ssUI').hidden = false; await show(); } catch (e) { $('#ssIn').insertAdjacentHTML('beforeend', `<div class="note err">${U.esc(e.message)}</div>`); } } });
    $('#ssPv').onclick = () => { if (page > 0) { page--; show(); } }; $('#ssNx').onclick = () => { if (doc && page < doc.numPages - 1) { page++; show(); } }; $('#ssP').onchange = () => { if (!doc) return; page = clamp((+$('#ssP').value || 1) - 1, 0, doc.numPages - 1); show(); };
    const w = $('#ssW'), pt = e => { const r = $('#ssCv').getBoundingClientRect(); return [clamp(e.clientX - r.left, 0, r.width), clamp(e.clientY - r.top, 0, r.height)]; };
    w.onpointerdown = e => { e.preventDefault(); w.setPointerCapture(e.pointerId); drag = pt(e); };
    w.onpointermove = e => { if (!drag) return; const [x, y] = pt(e); sel = [Math.min(x, drag[0]), Math.min(y, drag[1]), Math.abs(x - drag[0]), Math.abs(y - drag[1])]; Object.assign($('#ssSel').style, { left: sel[0] + 'px', top: sel[1] + 'px', width: sel[2] + 'px', height: sel[3] + 'px' }); $('#ssSel').hidden = false; };
    w.onpointerup = () => { drag = null; if (sel && (sel[2] < 4 || sel[3] < 4)) { sel = null; $('#ssSel').hidden = true; } if (sel) $('#ssN').textContent = 'Region selected.'; };
    $('#ssGo').onclick = () => sel ? save(sel) : ($('#ssN').textContent = 'Drag on the page to select a region first (or download the whole page).');
    $('#ssAll').onclick = () => save(null); $('#ssClr').onclick = () => { sel = null; $('#ssSel').hidden = true; };
    $('#ssCp').onclick = async () => { try { const c = await grab(sel), b = await U.canvasBlob(c, 'image/png'); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); $('#ssN').textContent = `Copied ${c.width}×${c.height} px to the clipboard.`; } catch (e) { $('#ssN').textContent = 'Copy failed: ' + e.message; } };
    return () => closeJs(doc);
  } });

/* ---------------- compare ---------------- */
function lineDiff(a, b) {
  a = a.slice(0, 3000); b = b.slice(0, 3000); const n = a.length, m = b.length, dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0; while (i < n && j < m) { if (a[i] === b[j]) { out.push([' ', a[i]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
  while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]); return out;
}
T({ name: 'Compare PDFs', desc: 'Spot the differences between two PDF versions, visually and in the text', icon: 'diff', pop: 22,
  render(el) {
    el.innerHTML = `<div class="cols2"><div><div class="lbl2">ORIGINAL (A)</div><div id="cpA"></div></div><div><div class="lbl2">CHANGED (B)</div><div id="cpB"></div></div></div>
      <div id="cpUI" hidden><div class="row" style="margin:12px 0"><select class="inp" id="cpM"><option value="hl">Highlight changes on B</option><option value="side">Side by side</option><option value="overlay">Overlay (A red, B blue)</option><option value="slider">Swipe slider</option><option value="text">Text differences</option></select>
      <button class="btn sm" id="cpPv">◀</button><span class="note" id="cpPg" style="margin:0"></span><button class="btn sm" id="cpNx">▶</button><label class="field" style="flex-direction:row;align-items:center;gap:6px"><span>SENSITIVITY</span><input type="range" id="cpS" min="5" max="120" value="40"></label><button class="btn" id="cpScan">Scan all pages</button><span class="note" id="cpN" style="margin:0"></span></div>
      <div id="cpSum"></div><div id="cpV" class="cp-view"></div></div>`;
    const $ = s => el.querySelector(s); let A = null, B = null, page = 0, diffs = {};
    const both = () => { if (A && B) { $('#cpUI').hidden = false; page = 0; diffs = {}; $('#cpSum').innerHTML = ''; draw(); } };
    const zone = (id, set) => dropZone($(id), { onFiles: async fs => { try { const doc = await openJs(await U.readFile(fs[0], 'buffer')); set(doc); $(id + ' .drop').firstChild.textContent = `${fs[0].name} · ${plural(doc.numPages, 'page')}`; both(); } catch (e) { $(id).insertAdjacentHTML('beforeend', `<div class="note err">${U.esc(e.message)}</div>`); } } });
    zone('#cpA', d => { closeJs(A); A = d; }); zone('#cpB', d => { closeJs(B); B = d; });
    const N = () => A && B ? Math.max(A.numPages, B.numPages) : 0;
    const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#f3f3f3'; x.fillRect(0, 0, w, h); x.fillStyle = '#999'; x.font = '20px sans-serif'; x.fillText('(no page)', 20, 40); return c; };
    const pair = async (i, w) => { const ra = i < A.numPages ? await renderPage(A, i, 1) : null, rb = i < B.numPages ? await renderPage(B, i, 1) : null, ref = ra || rb, s = w / ref.width; const a = ra ? await renderPage(A, i, s) : null, b = rb ? await renderPage(B, i, s) : null; const W = Math.max(a?.width || 0, b?.width || 0), H = Math.max(a?.height || 0, b?.height || 0); return [a || blank(W, H), b || blank(W, H), W, H]; };
    const diffMap = (a, b, W, H, thr) => { const ca = document.createElement('canvas'); ca.width = W; ca.height = H; const xa = ca.getContext('2d'); xa.fillStyle = '#fff'; xa.fillRect(0, 0, W, H); xa.drawImage(a, 0, 0); const cb = document.createElement('canvas'); cb.width = W; cb.height = H; const xb = cb.getContext('2d'); xb.fillStyle = '#fff'; xb.fillRect(0, 0, W, H); xb.drawImage(b, 0, 0); const da = xa.getImageData(0, 0, W, H).data, db = xb.getImageData(0, 0, W, H), d = db.data; let n = 0; const mask = new Uint8Array(W * H); for (let k = 0, p = 0; k < d.length; k += 4, p++) { const dif = Math.abs(da[k] - d[k]) + Math.abs(da[k + 1] - d[k + 1]) + Math.abs(da[k + 2] - d[k + 2]); if (dif > thr) { mask[p] = 1; n++; } } return { mask, n, pct: n / (W * H) * 100, cb, db }; };
    const draw = async () => {
      if (!A || !B) return; const v = $('#cpV'), mode = $('#cpM').value, w = Math.min(mode === 'side' ? 440 : 880, (el.clientWidth - 20) / (mode === 'side' ? 2 : 1)); $('#cpPg').textContent = `Page ${page + 1} of ${N()}`; $('#cpN').textContent = '';
      if (mode === 'text') { const ta = page < A.numPages ? joinText(await pageText(A, page)) : '', tb = page < B.numPages ? joinText(await pageText(B, page)) : '', L = s => s.split('\n').map(l => l.trim()).filter(Boolean); const df = lineDiff(L(ta), L(tb)), add = df.filter(x => x[0] === '+').length, del = df.filter(x => x[0] === '-').length; v.innerHTML = `<div class="note">${add} line${add === 1 ? '' : 's'} added, ${del} removed on this page.</div><pre class="diff-out">${df.map(([k, l]) => `<div class="${k === '+' ? 'add' : k === '-' ? 'del' : ''}">${k} ${U.esc(l)}</div>`).join('') || '(no text on this page)'}</pre>`; return; }
      const [a, b, W, H] = await pair(page, w);
      if (mode === 'side') { v.innerHTML = '<div class="cp-side"></div>'; [a, b].forEach((c, k) => { const f = document.createElement('figure'); f.innerHTML = `<figcaption>${k ? 'B' : 'A'}</figcaption>`; c.style.maxWidth = '100%'; f.appendChild(c); v.firstChild.appendChild(f); }); return; }
      if (mode === 'overlay') { const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const tint = (c, col) => { const t = document.createElement('canvas'); t.width = W; t.height = H; const tx = t.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, W, H); tx.drawImage(c, 0, 0); tx.globalCompositeOperation = 'screen'; tx.fillStyle = col; tx.fillRect(0, 0, W, H); return t; }; x.globalCompositeOperation = 'multiply'; x.drawImage(tint(a, '#00ffff'), 0, 0); x.drawImage(tint(b, '#ffff00'), 0, 0); v.replaceChildren(o); $('#cpN').textContent = 'Red = only in A, blue/green = only in B, black = in both.'; return; }
      if (mode === 'slider') { v.innerHTML = `<div class="cp-slide" style="width:${W}px;height:${H}px"><div class="cp-b"></div><div class="cp-a"></div><input type="range" min="0" max="100" value="50"></div>`; v.querySelector('.cp-b').appendChild(b); v.querySelector('.cp-a').appendChild(a); const r = v.querySelector('input'), upd = () => v.querySelector('.cp-a').style.clipPath = `inset(0 ${100 - r.value}% 0 0)`; r.oninput = upd; upd(); $('#cpN').textContent = 'Drag the slider: left part shows A, right part shows B.'; return; }
      const r = diffMap(a, b, W, H, +$('#cpS').value * 3), x = r.cb.getContext('2d'); diffs[page] = r.pct;
      x.globalAlpha = 0.35; x.drawImage((() => { const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').drawImage(a, 0, 0); return t; })(), 0, 0); x.globalAlpha = 1;
      const cell = 12, boxes = []; for (let yy = 0; yy < H; yy += cell) for (let xx = 0; xx < W; xx += cell) { let hit = 0; for (let y2 = yy; y2 < Math.min(H, yy + cell) && !hit; y2++) for (let x2 = xx; x2 < Math.min(W, xx + cell); x2++) if (r.mask[y2 * W + x2]) { hit = 1; break; } if (hit) boxes.push([xx, yy]); }
      x.fillStyle = 'rgba(255,40,40,.28)'; x.strokeStyle = 'rgba(220,0,0,.9)'; x.lineWidth = 1; boxes.forEach(([xx, yy]) => x.fillRect(xx, yy, cell, cell));
      v.replaceChildren(r.cb); $('#cpN').textContent = r.n ? `${r.pct.toFixed(2)}% of this page differs (red).` : 'No visible differences on this page.';
    };
    $('#cpM').onchange = draw; $('#cpS').onchange = () => $('#cpM').value === 'hl' && draw();
    $('#cpPv').onclick = () => { if (page > 0) { page--; draw(); } }; $('#cpNx').onclick = () => { if (page < N() - 1) { page++; draw(); } };
    $('#cpScan').onclick = async () => { if (!N()) return; const rows = []; for (let i = 0; i < N(); i++) { $('#cpN').textContent = `Scanning page ${i + 1} of ${N()}…`; const [a, b, W, H] = await pair(i, 500), r = diffMap(a, b, W, H, +$('#cpS').value * 3); diffs[i] = r.pct; rows.push(i); } const changed = rows.filter(i => diffs[i] > 0.01); $('#cpSum').innerHTML = `<div class="note">${A.numPages !== B.numPages ? `Page counts differ: A has ${A.numPages}, B has ${B.numPages}. ` : ''}${changed.length ? `Changed pages: <b>${changed.map(i => `<a href="#" data-g="${i}">${i + 1}</a>`).join(', ')}</b> (click to view).` : 'No visible differences on any page.'}</div>`; $('#cpN').textContent = ''; };
    $('#cpSum').onclick = e => { const a = e.target.closest('[data-g]'); if (a) { e.preventDefault(); page = +a.dataset.g; $('#cpM').value = 'hl'; draw(); } };
    return () => { closeJs(A); closeJs(B); };
  } });
})();
