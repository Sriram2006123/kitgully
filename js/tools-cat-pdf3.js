/* PDF page editor (Annotator, Editor, Redact, Studio) and password tools with a hand-written PDF security handler. */
'use strict';
(function () {
const P = TB.pdf, T = o => TB.add(Object.assign({ cat: 'pdf', icon: 'pdf', tags: ['PDF'] }, o));
const { pdfLib, pdfjs, openJs, openLib, closeJs, dropZone, renderPage, stem, savePdf, hexRgb } = P;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* =====================================================================
   Page editor engine. Items are stored in PDF user-space coordinates so
   they survive zoom and page rotation.
   ===================================================================== */
const TOOLS = {
  select: ['Select', 'Click an item to select it, drag to move it, Delete to remove it'],
  pen: ['Draw', 'Freehand drawing'], hl: ['Highlight', 'Drag over text to highlight it'], rect: ['Box', 'Drag to draw a rectangle'], ellipse: ['Circle', 'Drag to draw an ellipse'],
  line: ['Line', 'Drag to draw a line'], arrow: ['Arrow', 'Drag to draw an arrow'], text: ['Text', 'Click where the text should start'], note: ['Comment', 'Click to add a sticky-note comment (a real PDF comment)'],
  white: ['Whiteout', 'Drag to cover something with white'], image: ['Image', 'Choose an image, then click or drag on the page'], redact: ['Redact', 'Drag over anything that must be removed'], strike: ['Strike', 'Drag over text to strike it through'], under: ['Underline', 'Drag over text to underline it'],
};
const RECTISH = new Set(['rect', 'hl', 'white', 'redact', 'ellipse', 'image', 'strike', 'under']);

function pageEditor(el, cfg) {
  const tools = cfg.tools;
  el.innerHTML = `<div id="edIn"></div><div id="edUI" hidden>
    <div class="ed-bar"><div class="ed-tools">${tools.map(k => `<button class="chip" data-tool="${k}" title="${TOOLS[k][1]}">${TOOLS[k][0]}</button>`).join('')}</div>
      <span class="pe-sep"></span><label class="pe-col">Colour <input type="color" id="edCol" value="${cfg.color || '#e0262b'}"></label><label class="pe-col">Width <input type="range" id="edW" min="0.5" max="12" step="0.5" value="2"></label>
      <span class="pe-sep"></span><button class="btn sm" id="edUndo">Undo</button><button class="btn sm" id="edRedo">Redo</button><button class="btn sm" id="edDel">Delete</button></div>
    <div class="ed-text" id="edTextBar"><textarea class="inp" id="edTxt" rows="1" placeholder="Text to place (or edit the selected text)">${cfg.text || 'Your text'}</textarea><label class="pe-col">Size <input class="inp" type="number" id="edSz" value="14" min="4" max="144" style="width:64px"></label><select class="inp" id="edFont"><option value="Helvetica">Helvetica</option><option value="HelveticaBold">Helvetica Bold</option><option value="TimesRoman">Times</option><option value="TimesRomanBold">Times Bold</option><option value="Courier">Courier</option></select><label class="btn sm" id="edImgL" hidden>Choose image…<input type="file" id="edImg" hidden accept="image/png,image/jpeg"></label><span class="note" id="edHint" style="margin:0"></span></div>
    ${cfg.top || ''}
    <div class="ed-main">${cfg.pages ? '<div class="ed-pages" id="edPages"></div>' : ''}<div class="ed-center"><div class="row ed-nav"><button class="btn sm" id="edPrev">◀</button><span class="note" id="edPg" style="margin:0"></span><button class="btn sm" id="edNext">▶</button><select class="inp" id="edZoom"><option value="fit">Fit width</option><option value="0.75">75%</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select></div>
      <div class="ed-stage" id="edStage"><canvas id="edCv"></canvas><svg id="edSvg" xmlns="http://www.w3.org/2000/svg"></svg></div></div></div>
    <div class="row" style="margin-top:14px"><button class="btn primary" id="edSave">${cfg.action || 'Save PDF'}</button><span class="note" id="edN" style="margin:0"></span></div></div>`;
  const $ = s => el.querySelector(s), svg = $('#edSvg'), cv = $('#edCv');
  const st = { srcs: [], pages: [], cur: 0, items: [], sel: -1, tool: cfg.def || tools[0], hist: [], fut: [], vp: null, img: null, pid: 1, name: 'document' };
  const entry = () => st.pages[st.cur];
  const note = (m, err) => { $('#edN').className = 'note' + (err ? ' err' : ''); $('#edN').textContent = m; };
  const snap = () => JSON.stringify({ items: st.items, pages: st.pages });
  const push = () => { st.hist.push(snap()); if (st.hist.length > 80) st.hist.shift(); st.fut = []; };
  const restore = s => { const o = JSON.parse(s); st.items = o.items; st.pages = o.pages; st.sel = -1; st.cur = Math.min(st.cur, st.pages.length - 1); thumbs(); draw(); };
  let M = null; const lib = async () => M || (M = await pdfjs());
  async function viewport(e, scale) {
    if (e.blank) { const m = await lib(); return new m.PageViewport({ viewBox: [0, 0, e.w, e.h], scale, rotation: e.rot % 360, offsetX: 0, offsetY: 0 }); }
    const p = await st.srcs[e.s].doc.getPage(e.src + 1); return p.getViewport({ scale, rotation: (p.rotate + e.rot) % 360 });
  }
  const V = p => st.vp.convertToViewportPoint(p[0], p[1]), Pd = p => st.vp.convertToPdfPoint(p[0], p[1]);
  let drawTok = 0;
  async function draw() {
    if (!st.pages.length) return; const my = ++drawTok, e = entry(), z = $('#edZoom').value, v1 = await viewport(e, 1), avail = Math.max(300, $('#edStage').parentElement.clientWidth - 8);
    const s = z === 'fit' ? Math.min(avail, 1000) / v1.width : +z, vp = await viewport(e, s), dpr = window.devicePixelRatio || 1;
    const c = document.createElement('canvas'); c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (!e.blank) { const p = await st.srcs[e.s].doc.getPage(e.src + 1); await p.render({ canvas: c, canvasContext: x, viewport: await viewport(e, s * dpr) }).promise.catch(() => {}); }
    if (my !== drawTok) return; st.vp = vp; cv.width = c.width; cv.height = c.height; cv.style.width = vp.width + 'px'; cv.style.height = vp.height + 'px'; cv.getContext('2d').drawImage(c, 0, 0);
    svg.setAttribute('width', vp.width); svg.setAttribute('height', vp.height); $('#edPg').textContent = `Page ${st.cur + 1} of ${st.pages.length}`; overlay();
    el.querySelectorAll('#edPages .ed-th').forEach((b, k) => b.classList.toggle('on', k === st.cur));
  }
  const esc = U.esc;
  function itemSvg(it, i) {
    const s = st.vp.scale, c = it.c, sw = (it.w || 2) * s, sel = i === st.sel, d = `data-i="${i}"`;
    let g = '';
    if (RECTISH.has(it.t)) {
      const [x1, y1] = V(it.a), [x2, y2] = V(it.b), X = Math.min(x1, x2), Y = Math.min(y1, y2), W = Math.abs(x2 - x1), H = Math.abs(y2 - y1);
      g = it.t === 'rect' ? `<rect ${d} x="${X}" y="${Y}" width="${W}" height="${H}" fill="none" stroke="${c}" stroke-width="${sw}"/>`
        : it.t === 'hl' ? `<rect ${d} x="${X}" y="${Y}" width="${W}" height="${H}" fill="${c}" fill-opacity=".38" style="mix-blend-mode:multiply"/>`
        : it.t === 'white' ? `<rect ${d} x="${X}" y="${Y}" width="${W}" height="${H}" fill="#fff" stroke="#bbb" stroke-dasharray="3 3" stroke-width="1"/>`
        : it.t === 'redact' ? `<rect ${d} x="${X}" y="${Y}" width="${W}" height="${H}" fill="#000" fill-opacity=".82" stroke="#ff2a2a" stroke-width="1"/>`
        : it.t === 'ellipse' ? `<ellipse ${d} cx="${X + W / 2}" cy="${Y + H / 2}" rx="${W / 2}" ry="${H / 2}" fill="none" stroke="${c}" stroke-width="${sw}"/>`
        : it.t === 'strike' ? `<rect ${d} x="${X}" y="${Y}" width="${W}" height="${H}" fill="transparent"/><line x1="${X}" y1="${Y + H / 2}" x2="${X + W}" y2="${Y + H / 2}" stroke="${c}" stroke-width="${Math.max(1, sw / 2)}" pointer-events="none"/>`
        : it.t === 'under' ? `<rect ${d} x="${X}" y="${Y}" width="${W}" height="${H}" fill="transparent"/><line x1="${X}" y1="${Y + H}" x2="${X + W}" y2="${Y + H}" stroke="${c}" stroke-width="${Math.max(1, sw / 2)}" pointer-events="none"/>`
        : `<image ${d} href="${it.src}" x="${X}" y="${Y}" width="${W}" height="${H}" preserveAspectRatio="none"/>`;
      if (sel) g += `<rect x="${X - 4}" y="${Y - 4}" width="${W + 8}" height="${H + 8}" class="ed-selbox"/>`;
    } else if (it.t === 'line' || it.t === 'arrow') {
      const [x1, y1] = V(it.a), [x2, y2] = V(it.b), ang = Math.atan2(y2 - y1, x2 - x1), hl = Math.max(9, sw * 4);
      g = `<g ${d}><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="${sw + 12}"/>${it.t === 'arrow' ? `<polygon points="${x2},${y2} ${x2 - hl * Math.cos(ang - 0.45)},${y2 - hl * Math.sin(ang - 0.45)} ${x2 - hl * Math.cos(ang + 0.45)},${y2 - hl * Math.sin(ang + 0.45)}" fill="${c}"/>` : ''}</g>`;
      if (sel) g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ed-selbox"/>`;
    } else if (it.t === 'pen') {
      const pts = it.pts.map(p => V(p).map(n => n.toFixed(1)).join(',')).join(' ');
      g = `<g ${d}><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="transparent" stroke-width="${sw + 12}"/></g>`;
      if (sel) { const vs = it.pts.map(V), xs = vs.map(p => p[0]), ys = vs.map(p => p[1]); g += `<rect x="${Math.min(...xs) - 4}" y="${Math.min(...ys) - 4}" width="${Math.max(...xs) - Math.min(...xs) + 8}" height="${Math.max(...ys) - Math.min(...ys) + 8}" class="ed-selbox"/>`; }
    } else if (it.t === 'text') {
      const [x, y] = V(it.at), fs = it.size * s, lines = it.text.split('\n'), fam = /Times/.test(it.font) ? 'Times New Roman,serif' : /Courier/.test(it.font) ? 'Courier New,monospace' : 'Helvetica,Arial,sans-serif';
      g = `<text ${d} x="${x}" y="${y}" font-family="${fam}" font-weight="${/Bold/.test(it.font) ? 700 : 400}" font-size="${fs}" fill="${c}">${lines.map((l, k) => `<tspan x="${x}" y="${y + fs * (0.8 + 1.2 * k)}">${esc(l) || ' '}</tspan>`).join('')}</text>`;
      if (sel) { const w = Math.max(...lines.map(l => l.length)) * fs * 0.55; g += `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${lines.length * fs * 1.2 + 8}" class="ed-selbox"/>`; }
    } else if (it.t === 'note') {
      const [x, y] = V(it.at); g = `<g ${d}><rect x="${x}" y="${y}" width="22" height="22" rx="3" fill="#ffd84d" stroke="#b8901a"/><text x="${x + 11}" y="${y + 16}" text-anchor="middle" font-size="13">💬</text><title>${esc(it.text)}</title></g>`;
      if (sel) g += `<rect x="${x - 4}" y="${y - 4}" width="30" height="30" class="ed-selbox"/>`;
    }
    return g;
  }
  const overlay = () => { if (!st.vp) return; const pid = entry().pid; svg.innerHTML = st.items.map((it, i) => it.pid === pid ? itemSvg(it, i) : '').join('') + (st.ghost ? st.ghost : ''); const s = st.items[st.sel]; if (s && (s.t === 'text' || s.t === 'note') && document.activeElement !== $('#edTxt')) $('#edTxt').value = s.text; if (cfg.onChange) cfg.onChange(st); };
  const pt = e => { const r = svg.getBoundingClientRect(); return [clamp(e.clientX - r.left, 0, r.width), clamp(e.clientY - r.top, 0, r.height)]; };
  let drag = null;
  svg.addEventListener('pointerdown', async e => {
    if (!st.vp) return; e.preventDefault(); const vpt = pt(e), p = Pd(vpt), col = $('#edCol').value, w = +$('#edW').value, pid = entry().pid, tool = st.tool;
    if (tool === 'select') { const h = e.target.closest('[data-i]'); st.sel = h ? +h.dataset.i : -1; if (st.sel >= 0) { push(); drag = { move: true, last: p }; svg.setPointerCapture(e.pointerId); } overlay(); return; }
    if (tool === 'text') { const t = $('#edTxt').value; if (!t.trim()) { $('#edHint').textContent = 'Type the text first.'; return; } push(); st.items.push({ t: 'text', pid, at: p, text: t, size: clamp(+$('#edSz').value || 14, 4, 144), font: $('#edFont').value, c: col, rot: st.vp.rotation }); st.sel = st.items.length - 1; overlay(); return; }
    if (tool === 'note') { const t = $('#edTxt').value.trim() || 'Comment'; push(); st.items.push({ t: 'note', pid, at: p, text: t, c: col }); st.sel = st.items.length - 1; overlay(); return; }
    if (tool === 'image' && !st.img) { $('#edHint').textContent = 'Choose an image first.'; $('#edImg').click(); return; }
    svg.setPointerCapture(e.pointerId); push();
    const it = tool === 'pen' ? { t: 'pen', pid, pts: [p], c: col, w } : { t: tool, pid, a: p, b: p, c: tool === 'hl' && col === (cfg.color || '#e0262b') ? '#ffe14d' : col, w, ...(tool === 'image' ? { src: st.img.src, ratio: st.img.ratio, mime: st.img.mime } : {}) };
    st.items.push(it); drag = { it, start: vpt };
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return; const vpt = pt(e), p = Pd(vpt);
    if (drag.move) { const it = st.items[st.sel], dx = p[0] - drag.last[0], dy = p[1] - drag.last[1]; drag.last = p; const mv = q => [q[0] + dx, q[1] + dy]; if (it.pts) it.pts = it.pts.map(mv); if (it.a) { it.a = mv(it.a); it.b = mv(it.b); } if (it.at) it.at = mv(it.at); overlay(); return; }
    const it = drag.it; if (it.t === 'pen') it.pts.push(p); else if (it.t === 'image') { const dxv = vpt[0] - drag.start[0], h = Math.abs(dxv) / it.ratio; it.b = Pd([vpt[0], drag.start[1] + h]); } else it.b = p; overlay();
  });
  svg.addEventListener('pointerup', e => {
    if (!drag) return; const it = drag.it; drag = null;
    if (it) { const vp = st.vp, small = it.t === 'pen' ? it.pts.length < 2 : (() => { const [a, b] = [V(it.a), V(it.b)]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 4; })();
      if (small && it.t === 'image') { const [x, y] = V(it.a), wv = 160 * vp.scale; it.b = Pd([x + wv, y + wv / it.ratio]); }
      else if (small) { st.items.pop(); st.hist.pop(); }
      if (it.t === 'pen' && it.pts.length > 400) it.pts = it.pts.filter((_, k) => k % Math.ceil(it.pts.length / 400) === 0 || k === it.pts.length - 1);
    }
    overlay();
  });
  const pickTool = k => { st.tool = k; el.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === k)); svg.style.cursor = k === 'select' ? 'default' : k === 'text' ? 'text' : 'crosshair'; $('#edImgL').hidden = k !== 'image'; $('#edHint').textContent = TOOLS[k][1]; };
  $('.ed-tools').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) pickTool(b.dataset.tool); };
  $('#edImg').onchange = async e => { const f = e.target.files[0]; if (!f) return; const src = await U.readFile(f, 'dataurl'), im = await U.loadImage(src); st.img = { src, ratio: im.naturalWidth / im.naturalHeight, mime: f.type }; e.target.value = ''; $('#edHint').textContent = `${f.name} ready. Click or drag on the page to place it.`; pickTool('image'); };
  $('#edTxt').addEventListener('input', () => { const s = st.items[st.sel]; if (s && (s.t === 'text' || s.t === 'note')) { s.text = $('#edTxt').value; overlay(); } });
  ['#edSz', '#edFont', '#edCol'].forEach(k => $(k).addEventListener('input', () => { const s = st.items[st.sel]; if (!s) return; if (k === '#edCol') s.c = $('#edCol').value; else if (s.t === 'text') { if (k === '#edSz') s.size = clamp(+$('#edSz').value || 14, 4, 144); else s.font = $('#edFont').value; } overlay(); }));
  $('#edUndo').onclick = () => { if (st.hist.length) { st.fut.push(snap()); restore(st.hist.pop()); } };
  $('#edRedo').onclick = () => { if (st.fut.length) { st.hist.push(snap()); restore(st.fut.pop()); } };
  $('#edDel').onclick = () => { if (st.sel < 0) return; push(); st.items.splice(st.sel, 1); st.sel = -1; overlay(); };
  $('#edPrev').onclick = () => { if (st.cur > 0) { st.cur--; st.sel = -1; draw(); } };
  $('#edNext').onclick = () => { if (st.cur < st.pages.length - 1) { st.cur++; st.sel = -1; draw(); } };
  $('#edZoom').onchange = draw;
  const key = e => { if (!st.pages.length || !el.isConnected || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('#edRedo') : $('#edUndo')).click(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel >= 0) { e.preventDefault(); $('#edDel').click(); } else if (e.key === 'PageDown') $('#edNext').click(); else if (e.key === 'PageUp') $('#edPrev').click(); };
  document.addEventListener('keydown', key);

  /* ----- page panel (Studio) ----- */
  const thumbCache = new Map();
  async function thumbs() {
    if (!cfg.pages) return; const box = $('#edPages');
    box.innerHTML = `<button class="btn sm" id="edAddB">+ Blank page</button><label class="btn sm">+ Add PDF<input type="file" id="edAddP" hidden accept="application/pdf,.pdf" multiple></label>` + st.pages.map((e, k) => `<div class="ed-th ${k === st.cur ? 'on' : ''}" data-k="${k}"><div class="ed-thc" data-k="${k}"></div><span>${k + 1}</span><div class="ed-tha"><button data-a="up" title="Move up">↑</button><button data-a="dn" title="Move down">↓</button><button data-a="rot" title="Rotate">⟳</button><button data-a="dup" title="Duplicate">⧉</button><button data-a="del" title="Delete">✕</button></div></div>`).join('');
    for (const [k, e] of st.pages.entries()) {
      const id = `${e.blank ? 'b' + e.w + 'x' + e.h : e.s + ':' + e.src}:${e.rot}`; let c = thumbCache.get(id);
      if (!c) { const v = await viewport(e, 1), s = 120 / v.width, vp = await viewport(e, s); c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); if (!e.blank) await (await st.srcs[e.s].doc.getPage(e.src + 1)).render({ canvas: c, canvasContext: x, viewport: vp }).promise.catch(() => {}); thumbCache.set(id, c); }
      const slot = box.querySelector(`.ed-thc[data-k="${k}"]`); if (slot) { const cc = document.createElement('canvas'); cc.width = c.width; cc.height = c.height; cc.getContext('2d').drawImage(c, 0, 0); slot.replaceChildren(cc); }
    }
  }
  if (cfg.pages) {
    $('#edPages').addEventListener('click', async e => {
      if (e.target.id === 'edAddB') { push(); const ref = await viewport(entry(), 1); st.pages.splice(st.cur + 1, 0, { pid: st.pid++, blank: true, w: ref.width, h: ref.height, rot: 0 }); st.cur++; thumbs(); draw(); return; }
      const th = e.target.closest('.ed-th'); if (!th) return; const k = +th.dataset.k, a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) { st.cur = k; st.sel = -1; draw(); return; }
      push();
      if (a === 'up' && k > 0) { [st.pages[k - 1], st.pages[k]] = [st.pages[k], st.pages[k - 1]]; st.cur = k - 1; }
      if (a === 'dn' && k < st.pages.length - 1) { [st.pages[k + 1], st.pages[k]] = [st.pages[k], st.pages[k + 1]]; st.cur = k + 1; }
      if (a === 'rot') { st.pages[k].rot = (st.pages[k].rot + 90) % 360; st.cur = k; }
      if (a === 'dup') { const n = { ...st.pages[k], pid: st.pid++ }; st.items.filter(i => i.pid === st.pages[k].pid).forEach(i => st.items.push({ ...JSON.parse(JSON.stringify(i)), pid: n.pid })); st.pages.splice(k + 1, 0, n); st.cur = k + 1; }
      if (a === 'del') { if (st.pages.length === 1) { st.hist.pop(); note('A PDF needs at least one page.', true); return; } const pid = st.pages[k].pid; st.items = st.items.filter(i => i.pid !== pid); st.pages.splice(k, 1); st.cur = Math.min(k, st.pages.length - 1); }
      st.sel = -1; thumbs(); draw();
    });
    $('#edPages').addEventListener('change', async e => { if (e.target.id !== 'edAddP') return; for (const f of e.target.files) { try { const bytes = await U.readFile(f, 'buffer'), doc = await openJs(bytes); st.srcs.push({ bytes, doc, name: f.name }); push(); const s = st.srcs.length - 1; for (let i = 0; i < doc.numPages; i++) st.pages.push({ pid: st.pid++, s, src: i, rot: 0 }); } catch (err) { note(`${f.name}: ${err.message}`, true); } } thumbs(); draw(); });
  }

  /* ----- writing items into the PDF ----- */
  async function drawItems(d, page, e, items) {
    const L = await pdfLib(), { rgb, degrees, BlendMode, StandardFonts, PDFHexString, PDFString } = L, col = h => hexRgb(h, rgb), fonts = {};
    for (const it of items) {
      if (RECTISH.has(it.t)) {
        const x = Math.min(it.a[0], it.b[0]), y = Math.min(it.a[1], it.b[1]), w = Math.abs(it.b[0] - it.a[0]), h = Math.abs(it.b[1] - it.a[1]);
        if (it.t === 'rect') page.drawRectangle({ x, y, width: w, height: h, borderColor: col(it.c), borderWidth: it.w });
        else if (it.t === 'hl') page.drawRectangle({ x, y, width: w, height: h, color: col(it.c), opacity: 0.4, blendMode: BlendMode.Multiply });
        else if (it.t === 'white') page.drawRectangle({ x, y, width: w, height: h, color: rgb(1, 1, 1) });
        else if (it.t === 'redact') page.drawRectangle({ x, y, width: w, height: h, color: rgb(0, 0, 0) });
        else if (it.t === 'ellipse') page.drawEllipse({ x: x + w / 2, y: y + h / 2, xScale: w / 2, yScale: h / 2, borderColor: col(it.c), borderWidth: it.w });
        else if (it.t === 'strike' || it.t === 'under') { const v = await viewport(e, 1), A = v.convertToViewportPoint(it.a[0], it.a[1]), B = v.convertToViewportPoint(it.b[0], it.b[1]), X1 = Math.min(A[0], B[0]), X2 = Math.max(A[0], B[0]), Yv = it.t === 'strike' ? (A[1] + B[1]) / 2 : Math.max(A[1], B[1]), s = v.convertToPdfPoint(X1, Yv), en = v.convertToPdfPoint(X2, Yv); page.drawLine({ start: { x: s[0], y: s[1] }, end: { x: en[0], y: en[1] }, thickness: Math.max(0.8, it.w / 2), color: col(it.c) }); }
        else if (it.t === 'image') { const bytes = U.unb64(it.src.split(',')[1]), img = /png/.test(it.src.slice(0, 30)) ? await d.embedPng(bytes) : await d.embedJpg(bytes); page.drawImage(img, { x, y, width: w, height: h }); }
      } else if (it.t === 'line' || it.t === 'arrow') {
        page.drawLine({ start: { x: it.a[0], y: it.a[1] }, end: { x: it.b[0], y: it.b[1] }, thickness: it.w, color: col(it.c), lineCap: 1 });
        if (it.t === 'arrow') { const ang = Math.atan2(it.b[1] - it.a[1], it.b[0] - it.a[0]), hl = Math.max(9, it.w * 4), [x2, y2] = it.b, p = [[x2, y2], [x2 - hl * Math.cos(ang - 0.45), y2 - hl * Math.sin(ang - 0.45)], [x2 - hl * Math.cos(ang + 0.45), y2 - hl * Math.sin(ang + 0.45)]]; page.drawSvgPath(`M${p[0][0]},${-p[0][1]} L${p[1][0]},${-p[1][1]} L${p[2][0]},${-p[2][1]} Z`, { x: 0, y: 0, color: col(it.c), borderWidth: 0 }); }
      } else if (it.t === 'pen') {
        page.drawSvgPath('M' + it.pts.map(p => `${p[0].toFixed(2)},${(-p[1]).toFixed(2)}`).join(' L'), { x: 0, y: 0, borderColor: col(it.c), borderWidth: it.w, borderLineCap: 1 });
      } else if (it.t === 'text') {
        const f = fonts[it.font] = fonts[it.font] || await d.embedFont(StandardFonts[it.font]), v = await viewport(e, 1), [ux, uy] = v.convertToViewportPoint(it.at[0], it.at[1]);
        P.safeText(f, it.text).split('\n').forEach((l, k) => { const [bx, by] = v.convertToPdfPoint(ux, uy + it.size * (0.8 + 1.2 * k)); page.drawText(l, { x: bx, y: by, size: it.size, font: f, color: col(it.c), rotate: degrees(v.rotation) }); });
      } else if (it.t === 'note') {
        const [x, y] = it.at, a = d.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [x, y - 20, x + 20, y], Contents: PDFHexString.fromText(it.text), T: PDFHexString.fromText('KitGully'), Name: 'Comment', C: [1, 0.85, 0.3], F: 4, Open: false, M: PDFString.fromDate(new Date()) });
        page.node.addAnnot(d.context.register(a));
      }
    }
  }
  async function build() {
    const L = await pdfLib(), byPid = pid => st.items.filter(i => i.pid === pid);
    if (cfg.redact) return redactBuild(st, viewport, cfg.redactOpts ? cfg.redactOpts() : {});
    let d, pages;
    if (cfg.pages) {
      d = await L.PDFDocument.create(); const libs = []; pages = [];
      for (const e of st.pages) { if (e.blank) { pages.push(d.addPage([e.w, e.h])); continue; } libs[e.s] = libs[e.s] || await openLib(st.srcs[e.s].bytes); const [p] = await d.copyPages(libs[e.s], [e.src]); d.addPage(p); pages.push(p); }
      st.pages.forEach((e, k) => { if (e.rot) pages[k].setRotation(L.degrees(((pages[k].getRotation().angle || 0) + e.rot) % 360)); });
    } else { d = await openLib(st.srcs[0].bytes); pages = d.getPages(); }
    for (const [k, e] of st.pages.entries()) { const its = byPid(e.pid); if (its.length) await drawItems(d, pages[k], e, its); }
    return d.save();
  }
  $('#edSave').onclick = async () => {
    if (!st.pages.length) return; if (!cfg.pages && !st.items.length) { note('Add something to the page first.', true); return; }
    $('#edSave').disabled = true; note('Saving…');
    try { const out = await build(), name = stem(st.name) + (cfg.suffix || '-edited') + '.pdf'; savePdf(out, name); note(`Saved ${name} · ${U.fmtBytes(out.length)}${cfg.savedNote ? ' · ' + cfg.savedNote(st) : ''}`); }
    catch (e) { console.error(e); note(e.message, true); }
    $('#edSave').disabled = false;
  };
  dropZone($('#edIn'), { onFiles: async fs => {
    try { st.srcs.forEach(s => closeJs(s.doc)); const f = fs[0], bytes = await U.readFile(f, 'buffer'), doc = await openJs(bytes);
      st.srcs = [{ bytes, doc, name: f.name }]; st.name = f.name; st.pages = Array.from({ length: doc.numPages }, (_, i) => ({ pid: st.pid++, s: 0, src: i, rot: 0 })); st.items = []; st.hist = []; st.fut = []; st.cur = 0; st.sel = -1; thumbCache.clear();
      $('#edIn .drop').firstChild.textContent = `${f.name} · ${plural(doc.numPages, 'page')} (click to change)`; $('#edUI').hidden = false; pickTool(st.tool); note(''); await draw(); thumbs(); if (cfg.onLoad) cfg.onLoad(st, api);
    } catch (e) { note(e.message, true); $('#edIn').insertAdjacentHTML('beforeend', `<div class="note err">${U.esc(e.message)}</div>`); }
  } });
  const ro = new ResizeObserver(() => { if (st.pages.length && $('#edZoom').value === 'fit') { clearTimeout(ro.t); ro.t = setTimeout(draw, 200); } }); ro.observe(el);
  const api = { st, $, draw, overlay, push, note, viewport, thumbs };
  api.cleanup = () => { document.removeEventListener('keydown', key); ro.disconnect(); st.srcs.forEach(s => closeJs(s.doc)); };
  pickTool(st.tool);
  return api;
}
P.pageEditor = pageEditor;

/* secure redaction: every page with a redaction is re-drawn as an image with the boxes burned in */
async function redactBuild(st, viewport, o) {
  const L = await pdfLib(), src = await openLib(st.srcs[0].bytes), out = await L.PDFDocument.create(), dpi = o.dpi || 200; let n = 0;
  for (const [k, e] of st.pages.entries()) {
    const boxes = st.items.filter(i => i.pid === e.pid && i.t === 'redact');
    if (!boxes.length) { const [p] = await out.copyPages(src, [e.src]); out.addPage(p); continue; }
    n++; const doc = st.srcs[0].doc, page = await doc.getPage(e.src + 1), v1 = await viewport(e, 1), vp = await viewport(e, dpi / 72), c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await page.render({ canvas: c, canvasContext: x, viewport: vp, annotationMode: 0 }).promise;
    x.fillStyle = o.color || '#000'; boxes.forEach(b => { const [x1, y1] = vp.convertToViewportPoint(b.a[0], b.a[1]), [x2, y2] = vp.convertToViewportPoint(b.b[0], b.b[1]); x.fillRect(Math.min(x1, x2) - 1, Math.min(y1, y2) - 1, Math.abs(x2 - x1) + 2, Math.abs(y2 - y1) + 2); });
    const img = await out.embedJpg(new Uint8Array(await (await U.canvasBlob(c, 'image/jpeg', 0.9)).arrayBuffer())); out.addPage([v1.width, v1.height]).drawImage(img, { x: 0, y: 0, width: v1.width, height: v1.height });
  }
  if (o.meta !== false) { out.setTitle(''); out.setAuthor(''); out.setSubject(''); out.setKeywords([]); out.setCreator('KitGully'); out.setProducer('KitGully'); }
  else { try { const info = src.getTitle(); if (info) out.setTitle(info); } catch {} }
  st.redactedPages = n; return out.save();
}

T({ name: 'PDF Annotator', desc: 'Highlight, underline, draw, add shapes, text and sticky-note comments on a PDF', icon: 'pdf', pop: 9,
  render(el) { const ed = pageEditor(el, { tools: ['hl', 'under', 'strike', 'pen', 'rect', 'ellipse', 'arrow', 'text', 'note', 'select'], def: 'hl', suffix: '-annotated', text: 'Comment' }); return ed.cleanup; } });

T({ name: 'PDF Editor', desc: 'Add or white out text, place images, shapes and lines on any page of a PDF', icon: 'pdf', pop: 4,
  render(el) { const ed = pageEditor(el, { tools: ['text', 'white', 'image', 'rect', 'ellipse', 'line', 'arrow', 'hl', 'pen', 'select'], def: 'text', color: '#111111', suffix: '-edited', text: 'New text' });
    ed.$('#edUI').insertAdjacentHTML('afterbegin', '<div class="note">Tip: cover old text with Whiteout, then type the new text on top. Whiteout only hides; use Redact PDF to remove confidential text for real.</div>'); return ed.cleanup; } });

T({ name: 'Redact PDF', desc: 'Permanently remove confidential text and images: search or draw, then burn in black boxes', icon: 'shield', pop: 15, tags: ['PDF', 'PRIVACY'],
  render(el) {
    const top = `<div class="ed-text"><input class="inp" id="rdQ" placeholder="Find text to redact, e.g. a name" style="width:220px"><label class="check" style="margin:0"><input type="checkbox" id="rdCs">Match case</label><button class="btn sm" id="rdFind">Mark all matches</button><select class="inp" id="rdPat"><option value="">Mark a pattern…</option><option value="email">Email addresses</option><option value="phone">Phone numbers</option><option value="card">Card numbers</option><option value="date">Dates</option><option value="money">Money amounts</option><option value="url">Web addresses</option></select><span class="pe-sep"></span><label class="pe-col">Quality <select class="inp" id="rdD"><option value="150">150 DPI</option><option value="200" selected>200 DPI</option><option value="300">300 DPI</option></select></label><label class="check" style="margin:0"><input type="checkbox" id="rdM" checked>Remove document info (title, author…)</label><span class="note" id="rdN" style="margin:0"></span></div>`;
    const ed = pageEditor(el, { tools: ['redact', 'select'], def: 'redact', suffix: '-redacted', redact: true, action: 'Apply redactions & save', top, redactOpts: () => ({ dpi: +el.querySelector('#rdD').value, meta: el.querySelector('#rdM').checked }), savedNote: st => `${plural(st.redactedPages || 0, 'page')} flattened; marked content is gone for good.` });
    ed.$('#edUI').insertAdjacentHTML('afterbegin', '<div class="note">Redacted pages are rebuilt as images with the black boxes burned in, so the hidden text, images and links are really removed (not just covered). Pages without redactions stay unchanged.</div>');
    ed.$('#edTextBar').hidden = true;
    const RX = { email: /[\w.+-]+@[\w-]+\.[\w.-]+/g, phone: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g, card: /\b(?:\d[ -]?){13,19}\b/g, date: /\b(?:\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4})\b/gi, money: /[$€£₹¥]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|INR|Rs\.?)\b/g, url: /\bhttps?:\/\/\S+|\bwww\.\S+/gi };
    const mark = async finder => { const st = ed.st, doc = st.srcs[0].doc; el.querySelector('#rdN').textContent = 'Searching…'; const hits = await finder(doc); ed.push(); hits.forEach(h => { const [x0, y0, x1, y1] = P.quadBox(h.quad), pad = 1.5, e = st.pages.find(p => p.src === h.page); if (e) st.items.push({ t: 'redact', pid: e.pid, a: [x0 - pad, y0 - pad], b: [x1 + pad, y1 + pad], c: '#000' }); }); el.querySelector('#rdN').textContent = hits.length ? `Marked ${plural(hits.length, 'match')}${new Set(hits.map(h => h.page)).size > 1 ? ` on ${new Set(hits.map(h => h.page)).size} pages` : ''}. Check each page before saving.` : 'No matches found.'; ed.overlay(); };
    const findRe = re => async doc => { const out = []; for (let i = 0; i < doc.numPages; i++) for (const it of await P.pageText(doc, i)) { re.lastIndex = 0; for (const m of it.str.matchAll(re)) { const q = await P.findTextIn(it, m.index, m[0].length); out.push({ page: i, quad: q }); } } return out; };
    el.querySelector('#rdFind').onclick = () => { const q = el.querySelector('#rdQ').value; if (!q.trim() || !ed.st.pages.length) return; mark(doc => P.findText(doc, q, { cs: el.querySelector('#rdCs').checked })); };
    el.querySelector('#rdQ').onkeydown = e => { if (e.key === 'Enter') el.querySelector('#rdFind').click(); };
    el.querySelector('#rdPat').onchange = e => { const k = e.target.value; e.target.value = ''; if (k && ed.st.pages.length) mark(findRe(new RegExp(RX[k].source, RX[k].flags))); };
    return ed.cleanup;
  } });
P.findTextIn = (it, start, len) => { const [a, b, c, dd, e, f] = it.transform, h = Math.hypot(c, dd) || Math.hypot(a, b), n = it.str.length || 1, s = Math.hypot(a, b) || 1, ux = a / s, uy = b / s, x0 = it.width * start / n, x1 = it.width * (start + len) / n; return [[e + ux * x0 + uy * 0.25 * h, f + uy * x0 - ux * 0.25 * h], [e + ux * x1 + uy * 0.25 * h, f + uy * x1 - ux * 0.25 * h], [e + ux * x1 - uy * h, f + uy * x1 + ux * h], [e + ux * x0 - uy * h, f + uy * x0 + ux * h]]; };

T({ name: 'PDF Studio', desc: 'One workspace to reorder, rotate, insert and delete pages, merge PDFs, and annotate or edit', icon: 'grid', pop: 2,
  render(el) { const ed = pageEditor(el, { tools: ['select', 'text', 'white', 'image', 'hl', 'under', 'strike', 'pen', 'rect', 'ellipse', 'line', 'arrow', 'note'], def: 'select', color: '#e0262b', suffix: '-studio', pages: true, text: 'New text' });
    ed.$('#edUI').insertAdjacentHTML('afterbegin', '<div class="note">Left: pages (move, rotate, duplicate, delete, add blank pages or other PDFs). Centre: edit the current page with the tools above. Save builds one new PDF.</div>'); return ed.cleanup; } });

/* =====================================================================
   PDF Standard security handler (RC4 / AES-128 / AES-256), written from
   the PDF spec. Used by Protect, Unlock, Change Password and Restrict.
   ===================================================================== */
const te = new TextEncoder(), subtle = crypto.subtle, rand = n => crypto.getRandomValues(new Uint8Array(n));
const PAD = Uint8Array.from([0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08, 0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A]);
const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let k = 0; a.forEach(x => { o.set(x, k); k += x.length; }); return o; };
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const latin1 = s => Uint8Array.from([...s].map(c => c.charCodeAt(0) & 255));
const padPw = pw => { const b = latin1(pw).slice(0, 32); return cat(b, PAD.slice(0, 32 - b.length)); };
const le32 = v => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v, true); return b; };
function rc4(key, data) { const S = new Uint8Array(256); for (let i = 0; i < 256; i++) S[i] = i; for (let i = 0, j = 0; i < 256; i++) { j = (j + S[i] + key[i % key.length]) & 255; const t = S[i]; S[i] = S[j]; S[j] = t; } const out = new Uint8Array(data.length); for (let k = 0, i = 0, j = 0; k < data.length; k++) { i = (i + 1) & 255; j = (j + S[i]) & 255; const t = S[i]; S[i] = S[j]; S[j] = t; out[k] = data[k] ^ S[(S[i] + S[j]) & 255]; } return out; }
function fileKey4(padded, O, P, id, n, R, encMeta = true) { let h = U.md5(cat(padded, O.slice(0, 32), le32(P), id, R >= 4 && !encMeta ? Uint8Array.of(255, 255, 255, 255) : new Uint8Array(0))); if (R >= 3) for (let i = 0; i < 50; i++) h = U.md5(h.slice(0, n)); return h.slice(0, n); }
function ownerRc4Key(opw, n, R) { let h = U.md5(padPw(opw)); if (R >= 3) for (let i = 0; i < 50; i++) h = U.md5(h); return h.slice(0, n); }
function computeO(opw, upw, n, R) { const k = ownerRc4Key(opw, n, R); let o = rc4(k, padPw(upw)); if (R >= 3) for (let i = 1; i <= 19; i++) o = rc4(k.map(b => b ^ i), o); return o; }
function computeU(key, id, R) { if (R === 2) return rc4(key, PAD); let u = rc4(key, U.md5(cat(PAD, id))); for (let i = 1; i <= 19; i++) u = rc4(key.map(b => b ^ i), u); return cat(u, new Uint8Array(16)); }
async function aesCbc(key, iv, data, dec) { const k = await subtle.importKey('raw', key, 'AES-CBC', false, [dec ? 'decrypt' : 'encrypt']); return new Uint8Array(await subtle[dec ? 'decrypt' : 'encrypt']({ name: 'AES-CBC', iv }, k, data)); }
const aesEncNoPad = async (key, iv, data) => (await aesCbc(key, iv, data)).slice(0, data.length);
async function aesDecNoPad(key, iv, data) { const fake = (await aesCbc(key, data.slice(data.length - 16), new Uint8Array(16).fill(16))).slice(0, 16); return aesCbc(key, iv, cat(data, fake), true); }
const sha = async (alg, d) => new Uint8Array(await subtle.digest(alg, d));
async function hash2B(pw, salt, udata, R) {
  let K = await sha('SHA-256', cat(pw, salt, udata)); if (R === 5) return K;
  for (let i = 0; ; i++) {
    const one = cat(pw, K, udata), K1 = new Uint8Array(one.length * 64); for (let r = 0; r < 64; r++) K1.set(one, r * one.length);
    const E = await aesEncNoPad(K.slice(0, 16), K.slice(16, 32), K1); let s = 0; for (let j = 0; j < 16; j++) s += E[j];
    K = await sha(['SHA-256', 'SHA-384', 'SHA-512'][s % 3], E);
    if (i + 1 >= 64 && E[E.length - 1] <= i + 1 - 32) break;
  }
  return K.slice(0, 32);
}
const pw6 = pw => te.encode(pw.normalize('NFKC')).slice(0, 127);
function objKey(E, num, gen, aes) { const k = U.md5(cat(E.key, Uint8Array.of(num & 255, (num >> 8) & 255, (num >> 16) & 255, gen & 255, (gen >> 8) & 255), aes ? Uint8Array.of(0x73, 0x41, 0x6C, 0x54) : new Uint8Array(0))); return k.slice(0, Math.min(E.key.length + 5, 16)); }
async function crypt(E, kind, num, gen, data, dec) {
  const m = E[kind]; if (m === 'none') return data;
  if (m === 'rc4') return rc4(objKey(E, num, gen, false), data);
  const key = m === 'aes256' ? E.key : objKey(E, num, gen, true);
  if (dec) { if (data.length === 16) return new Uint8Array(0); if (data.length < 32 || data.length % 16) return data; try { return await aesCbc(key, data.slice(0, 16), data.slice(16), true); } catch { return data; } }
  const iv = rand(16); return cat(iv, await aesCbc(key, iv, data));
}
async function transformDoc(d, E, dec, skip) {
  const L = await pdfLib(), { PDFDict, PDFArray, PDFString, PDFHexString, PDFStream, PDFRawStream, PDFName, PDFNumber } = L, N = n => PDFName.of(n), C = d.context;
  const skipKey = skip ? skip.toString() : null; let n = 0;
  for (const [ref, obj] of C.enumerateIndirectObjects()) {
    if (ref.toString() === skipKey) continue; const num = ref.objectNumber, gen = ref.generationNumber;
    const walk = async (o, depth = 0) => {
      if (o instanceof PDFString || o instanceof PDFHexString) return PDFHexString.of(hex(await crypt(E, 'str', num, gen, o.asBytes(), dec)));
      if (depth > 40) return o;
      if (o instanceof PDFDict) { if (o.get(N('Type')) === N('Sig')) return o; for (const [k, v] of o.entries()) { const r = await walk(v, depth + 1); if (r !== v) o.set(k, r); } }
      else if (o instanceof PDFArray) for (let i = 0; i < o.size(); i++) { const v = o.get(i), r = await walk(v, depth + 1); if (r !== v) o.set(i, r); }
      return o;
    };
    if (obj instanceof PDFStream) {
      const t = obj.dict.get(N('Type')); if (t === N('XRef') || t === N('ObjStm')) continue;
      if (t === N('Metadata') && E.encMeta === false) continue;
      await walk(obj.dict); const data = obj instanceof PDFRawStream ? obj.contents : obj.getContents(), out = await crypt(E, 'stm', num, gen, data, dec);
      obj.dict.set(N('Length'), PDFNumber.of(out.length)); C.assign(ref, PDFRawStream.of(obj.dict, out));
    } else { const r = await walk(obj); if (r !== obj) C.assign(ref, r); }
    if (++n % 400 === 0) await new Promise(r => setTimeout(r));
  }
}
const PERM = { print: 4, modify: 8, copy: 16, annot: 32, fill: 256, access: 512, assemble: 1024, hqprint: 2048 };
const permValue = allowed => -3904 | Object.entries(PERM).reduce((a, [k, v]) => allowed[k] ? a | v : a, 0);
async function encryptDoc(d, { upw = '', opw = '', algo = 'aes256', P = -4 }) {
  const L = await pdfLib(), { PDFHexString } = L, C = d.context, id = rand(16), H = b => PDFHexString.of(hex(b));
  opw = opw || upw; let E, dict;
  if (algo === 'aes256') {
    const key = rand(32), up = pw6(upw), op = pw6(opw), z = new Uint8Array(0), iv0 = new Uint8Array(16);
    const vs = rand(8), ks = rand(8), Uv = cat(await hash2B(up, vs, z, 6), vs, ks), UE = await aesEncNoPad(await hash2B(up, ks, z, 6), iv0, key);
    const ovs = rand(8), oks = rand(8), Ov = cat(await hash2B(op, ovs, Uv, 6), ovs, oks), OE = await aesEncNoPad(await hash2B(op, oks, Uv, 6), iv0, key);
    const perms = new Uint8Array(16); perms.set(le32(P), 0); perms.set([255, 255, 255, 255], 4); perms.set(te.encode('Tadb'), 8); perms.set(rand(4), 12);
    E = { key, str: 'aes256', stm: 'aes256' };
    dict = C.obj({ Filter: 'Standard', V: 5, R: 6, Length: 256, CF: { StdCF: { AuthEvent: 'DocOpen', CFM: 'AESV3', Length: 32 } }, StmF: 'StdCF', StrF: 'StdCF', P, EncryptMetadata: true });
    dict.set(L.PDFName.of('O'), H(Ov)); dict.set(L.PDFName.of('U'), H(Uv)); dict.set(L.PDFName.of('OE'), H(OE)); dict.set(L.PDFName.of('UE'), H(UE)); dict.set(L.PDFName.of('Perms'), H(await aesEncNoPad(key, iv0, perms)));
  } else {
    const n = 16, R = 4, O = computeO(opw, upw, n, R), key = fileKey4(padPw(upw), O, P, id, n, R), Uv = computeU(key, id, R);
    E = { key, str: 'aes', stm: 'aes' };
    dict = C.obj({ Filter: 'Standard', V: 4, R: 4, Length: 128, CF: { StdCF: { AuthEvent: 'DocOpen', CFM: 'AESV2', Length: 16 } }, StmF: 'StdCF', StrF: 'StdCF', P });
    dict.set(L.PDFName.of('O'), H(O)); dict.set(L.PDFName.of('U'), H(Uv));
  }
  await transformDoc(d, E, false);
  C.trailerInfo.Encrypt = C.register(dict); C.trailerInfo.ID = C.obj([H(id), H(id)]);
  return d.save({ useObjectStreams: false, updateFieldAppearances: false });
}
/* opens a PDF for editing; decrypts it with the password if it is protected */
async function openDecrypted(bytes, pw = '') {
  const L = await pdfLib(), { PDFName, PDFNumber, PDFString, PDFHexString, PDFDict, PDFBool } = L, N = n => PDFName.of(n);
  let d; try { d = await L.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }); } catch (e) { const err = new Error('Could not read this PDF: ' + e.message); err.parse = true; throw err; }
  /* a broken file can "load" without a page tree; fail clearly here instead of with a cryptic error later */
  if (!(d.catalog && d.catalog.get(PDFName.of('Pages')))) { const err = new Error('Could not read this PDF. It may be damaged or not a real PDF file.'); err.parse = true; throw err; }
  const C = d.context, er = C.trailerInfo.Encrypt; if (!er) return { d, encrypted: false };
  const ed = C.lookup(er); if (!(ed instanceof PDFDict)) throw new Error('The encryption settings in this PDF are damaged');
  const g = k => { const v = ed.get(N(k)); return v ? C.lookup(v) : undefined; }, num = k => { const v = g(k); return v instanceof PDFNumber ? v.asNumber() : undefined; }, bytesOf = v => v instanceof PDFString || v instanceof PDFHexString ? v.asBytes() : new Uint8Array(0);
  if (g('Filter') !== N('Standard')) throw new Error('This PDF uses certificate (public-key) encryption, which needs the recipient’s digital ID and cannot be opened here.');
  const V = num('V') || 0, R = num('R') || 2, Pv = num('P') | 0, O = bytesOf(g('O')), Ub = bytesOf(g('U')), em = g('EncryptMetadata'), encMeta = !(em instanceof PDFBool && em.asBoolean && em.asBoolean() === false);
  const idA = C.trailerInfo.ID ? C.lookup(C.trailerInfo.ID) : null, id = idA && idA.get ? bytesOf(C.lookup(idA.get(0))) : new Uint8Array(0);
  const cfm = name => { if (!name || name === N('Identity')) return 'none'; const cf = g('CF'), f = cf && C.lookup(cf.get(name)), m = f && C.lookup(f.get(N('CFM'))); return m === N('AESV2') ? 'aes' : m === N('AESV3') ? 'aes256' : m === N('None') ? 'none' : 'rc4'; };
  let key = null, how = 'user';
  if (R <= 4) {
    const n = R === 2 ? 5 : clamp(((num('Length') || 40) / 8) | 0, 5, 16), tryPad = pad => { const k = fileKey4(pad, O, Pv, id, n, R, encMeta), u = computeU(k, id, R); return (R === 2 ? eq(u, Ub.slice(0, 32)) : eq(u.slice(0, 16), Ub.slice(0, 16))) ? k : null; };
    key = tryPad(padPw(pw));
    if (!key) { const ok = ownerRc4Key(pw, n, R); let u = O.slice(0, 32); if (R === 2) u = rc4(ok, u); else for (let i = 19; i >= 0; i--) u = rc4(ok.map(b => b ^ i), u); key = tryPad(u); how = 'owner'; }
    var E = V >= 4 ? { key, str: cfm(g('StrF')), stm: cfm(g('StmF')) } : { key, str: 'rc4', stm: 'rc4' };
  } else if (R === 5 || R === 6) {
    const p = pw6(pw), z = new Uint8Array(0), iv0 = new Uint8Array(16);
    if (eq(await hash2B(p, Ub.slice(32, 40), z, R), Ub.slice(0, 32))) key = await aesDecNoPad(await hash2B(p, Ub.slice(40, 48), z, R), iv0, bytesOf(g('UE')));
    else if (eq(await hash2B(p, O.slice(32, 40), Ub.slice(0, 48), R), O.slice(0, 32))) { key = await aesDecNoPad(await hash2B(p, O.slice(40, 48), Ub.slice(0, 48), R), iv0, bytesOf(g('OE'))); how = 'owner'; }
    var E = { key, str: cfm(g('StrF')), stm: cfm(g('StmF')) };
  } else throw new Error(`This PDF uses an unknown encryption revision (R${R})`);
  if (!key) { const err = new Error(pw ? 'Wrong password' : 'This PDF needs a password to open'); err.pw = true; throw err; }
  E.key = key; E.encMeta = encMeta;
  await transformDoc(d, E, true, er);
  if (er instanceof L.PDFRef) C.delete(er); C.trailerInfo.Encrypt = undefined;
  return { d, encrypted: true, how, R, P: Pv, algo: R >= 5 ? 'AES-256' : E.stm === 'aes' ? 'AES-128' : `RC4 ${(key.length * 8)}-bit` };
}
P.security = { encryptDoc, openDecrypted, permValue };
const permDesc = Pv => Object.entries({ print: 'printing', copy: 'copying text', modify: 'editing', annot: 'comments', fill: 'form filling', assemble: 'page assembly' }).map(([k, l]) => `${l}: ${Pv & PERM[k] ? 'allowed' : 'blocked'}`).join(' · ');
const PERM_OPTS = [{ id: 'print', label: 'Allow printing', type: 'check', value: true }, { id: 'copy', label: 'Allow copying text', type: 'check', value: true }, { id: 'modify', label: 'Allow editing', type: 'check', value: true }, { id: 'annot', label: 'Allow comments', type: 'check', value: true }, { id: 'fill', label: 'Allow form filling', type: 'check', value: true }, { id: 'assemble', label: 'Allow adding/removing pages', type: 'check', value: true }];
const permsFrom = o => permValue({ ...o, hqprint: o.print, access: true });
async function rasterUnlock(ctx, pw) {
  const L = await pdfLib(), doc = await openJs(ctx.bytes, pw), out = await L.PDFDocument.create();
  for (let i = 0; i < doc.numPages; i++) { ctx.note(`Rebuilding page ${i + 1} of ${doc.numPages}…`); const p = await doc.getPage(i + 1), v = p.getViewport({ scale: 1 }), c = await renderPage(doc, i, 2); const img = await out.embedJpg(new Uint8Array(await (await U.canvasBlob(c, 'image/jpeg', 0.88)).arrayBuffer())); out.addPage([v.width, v.height]).drawImage(img, { x: 0, y: 0, width: v.width, height: v.height }); }
  closeJs(doc); return out.save();
}
const pwField = (id, label) => ({ id, label, type: 'password', value: '', width: 170 });

pdfTool0({ name: 'Protect PDF', desc: 'Lock a PDF with a password using strong AES-256 encryption', icon: 'lock', pop: 13, action: 'Protect PDF', suffix: '-protected', tags: ['PDF', 'SECURITY'],
  options: [pwField('pw', 'Password to open'), pwField('pw2', 'Repeat password'), pwField('opw', 'Owner password (optional)'), { id: 'algo', label: 'Encryption', type: 'select', value: 'aes256', options: [['aes256', 'AES-256 (recommended)'], ['aes128', 'AES-128 (very old readers)']] }, ...PERM_OPTS],
  init(ctx) { const n = document.createElement('div'); n.className = 'note'; n.textContent = 'The owner password controls the permissions below. If you leave it blank, the open password is used for both. Your file never leaves your device.'; ctx.el.querySelector('#pdOpts').after(n); },
  async run(ctx) {
    const o = ctx.opts(); if (!o.pw) throw new Error('Enter a password'); if (o.pw !== o.pw2) throw new Error('The two passwords do not match');
    let r; try { r = await openDecrypted(ctx.bytes, ''); } catch (e) { if (e.pw) throw new Error('This PDF already has a password. Use Change PDF Password instead.'); throw e; }
    const out = await encryptDoc(r.d, { upw: o.pw, opw: o.opw, algo: o.algo, P: permsFrom(o) });
    return { bytes: out, note: `Protected with ${o.algo === 'aes256' ? 'AES-256' : 'AES-128'} · ${U.fmtBytes(out.length)}. Keep your password safe: it cannot be recovered. Download started.` };
  } });

pdfTool0({ name: 'Unlock PDF', desc: 'Remove the password from a PDF you have the password for', icon: 'lock', pop: 16, action: 'Unlock PDF', suffix: '-unlocked', tags: ['PDF', 'SECURITY'],
  options: [pwField('pw', 'Password'), { id: 'rights', label: 'I own this PDF or have permission to remove its protection', type: 'check', value: false }],
  init(ctx) { const n = document.createElement('div'); n.className = 'note'; n.textContent = 'Enter the PDF’s open or owner password. PDFs that only restrict printing or copying can usually be unlocked with the box left empty. This tool does not guess passwords. Only unlock files you own or have permission to change; removing protection to copy someone else’s work can break copyright law.'; ctx.el.querySelector('#pdOpts').after(n); },
  async run(ctx) {
    const o = ctx.opts(); let r;
    if (!o.rights) throw new Error('Please tick “I own this PDF or have permission to remove its protection” first');
    try { r = await openDecrypted(ctx.bytes, o.pw); }
    catch (e) { if (e.pw) throw e; if (!e.parse) throw e; const out = await rasterUnlock(ctx, o.pw); return { bytes: out, note: `This PDF’s structure could not be decrypted directly, so its pages were rebuilt as images (text is no longer selectable). ${U.fmtBytes(out.length)}. Download started.` }; }
    if (!r.encrypted) return { note: 'This PDF is not password-protected, so there is nothing to remove.' };
    const out = await r.d.save({ useObjectStreams: false, updateFieldAppearances: false });
    try { const chk = await openJs(out); closeJs(chk); } catch { const ras = await rasterUnlock(ctx, o.pw); return { bytes: ras, note: `Unlocked by rebuilding the pages as images · ${U.fmtBytes(ras.length)}. Download started.` }; }
    return { bytes: out, note: `Removed ${r.algo} encryption (${r.how} password). Previous restrictions were: ${permDesc(r.P)}. Download started.` };
  } });

pdfTool0({ name: 'Change PDF Password', desc: 'Replace a PDF’s password with a new one, or upgrade it to AES-256', icon: 'key', pop: 50, action: 'Change password', suffix: '-new-password', tags: ['PDF', 'SECURITY'],
  options: [pwField('cur', 'Current password'), pwField('pw', 'New password'), pwField('pw2', 'Repeat new password'), pwField('opw', 'New owner password (optional)'), { id: 'algo', label: 'Encryption', type: 'select', value: 'aes256', options: [['aes256', 'AES-256'], ['aes128', 'AES-128']] }, { id: 'keep', label: 'Keep the existing permissions', type: 'check', value: true }],
  async run(ctx) {
    const o = ctx.opts(); if (!o.pw) throw new Error('Enter the new password'); if (o.pw !== o.pw2) throw new Error('The new passwords do not match');
    const r = await openDecrypted(ctx.bytes, o.cur); const P0 = r.encrypted && o.keep ? r.P : -4;
    const out = await encryptDoc(r.d, { upw: o.pw, opw: o.opw, algo: o.algo, P: P0 });
    return { bytes: out, note: `${r.encrypted ? 'Password changed' : 'This PDF had no password; it is now protected'} with ${o.algo === 'aes256' ? 'AES-256' : 'AES-128'}. Download started.` };
  } });

pdfTool0({ name: 'Restrict PDF Permissions', desc: 'Let anyone open a PDF but block printing, copying or editing', icon: 'shield', pop: 55, action: 'Apply restrictions', suffix: '-restricted', tags: ['PDF', 'SECURITY'],
  options: [pwField('opw', 'Owner password (blank = random)'), pwField('cur', 'Current password (if any)'), ...PERM_OPTS.map(p => ({ ...p, value: p.id === 'print' })), { id: 'algo', label: 'Encryption', type: 'select', value: 'aes256', options: [['aes256', 'AES-256'], ['aes128', 'AES-128']] }],
  init(ctx) { const n = document.createElement('div'); n.className = 'note'; n.textContent = 'The PDF will open without a password, but readers that honour PDF permissions (Acrobat, browsers, most apps) will block what you untick. Keep the owner password to lift the restrictions later.'; ctx.el.querySelector('#pdOpts').after(n); },
  async run(ctx) {
    const o = ctx.opts(), opw = o.opw || Array.from(rand(12), b => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[b % 56]).join('');
    const r = await openDecrypted(ctx.bytes, o.cur), Pv = permsFrom(o), out = await encryptDoc(r.d, { upw: '', opw, algo: o.algo, P: Pv });
    return { bytes: out, note: `Restrictions applied (${permDesc(Pv)}).${o.opw ? '' : ` Owner password: ${opw} (save it now; it is shown only once).`} Download started.` };
  } });

/* pdfTool variant that does not open the PDF with pdf.js first (encrypted files would fail) */
function pdfTool0(o) { P.tool(Object.assign({ needsJs: false }, o)); }
})();
