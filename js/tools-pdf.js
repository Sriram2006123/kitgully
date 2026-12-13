/* PDF category. Uses pdf-lib (editing) and Mozilla pdf.js (reading/rendering), both in /vendor and loaded on demand. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'pdf', icon: 'pdf', tags: ['PDF'] }, o));
/* site root, worked out from this script's own URL (…/js/tools-pdf.js) so it also works on /t/<slug>/ pages */
const base = new URL('..', (document.currentScript && document.currentScript.src) || document.baseURI).href;

/* ---------- library loading ---------- */
let libP, jsP;
function pdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  return libP = libP || new Promise((res, rej) => { const s = document.createElement('script'); s.src = base + 'vendor/pdf-lib.min.js'; s.onload = () => res(window.PDFLib); s.onerror = () => { libP = null; rej(new Error('Could not load the PDF library (vendor/pdf-lib.min.js)')); }; document.head.appendChild(s); });
}
function pdfjs() {
  return jsP = jsP || import(base + 'vendor/pdfjs/pdf.min.js').then(m => { m.GlobalWorkerOptions.workerSrc = base + 'vendor/pdfjs/pdf.worker.min.js'; return m; }).catch(e => { jsP = null; throw new Error('Could not load pdf.js: ' + e.message); });
}
async function openJs(bytes, password) {
  const m = await pdfjs();
  const task = m.getDocument({ data: bytes.slice(), password, cMapUrl: base + 'vendor/pdfjs/cmaps/', cMapPacked: true, standardFontDataUrl: base + 'vendor/pdfjs/standard_fonts/', wasmUrl: base + 'vendor/pdfjs/wasm/', iccUrl: base + 'vendor/pdfjs/iccs/', isEvalSupported: false });
  try { return await task.promise; }
  catch (e) { if (e.name === 'PasswordException') throw new Error(password ? 'Wrong password' : 'This PDF is password-protected'); throw new Error('Could not read this PDF: ' + e.message); }
}
async function openLib(bytes) {
  const { PDFDocument } = await pdfLib();
  try { const d = await PDFDocument.load(bytes, { updateMetadata: false }); if (!(d.getPageCount() > 0)) throw new Error('no pages found'); return d; }
  catch (e) { if (e instanceof TypeError || /no pages/.test(e.message)) throw new Error('Could not read this PDF. It may be damaged or not a real PDF file.'); if (/encrypt/i.test(e.message)) throw new Error('This PDF is password-protected or encrypted. Remove the password first, then try again.'); throw new Error('Could not read this PDF: ' + e.message); }
}
const closeJs = doc => { try { if (doc) (doc.destroy ? doc.destroy() : doc.loadingTask && doc.loadingTask.destroy()); } catch {} };
TB.pdf = { pdfLib, pdfjs, openJs, openLib, closeJs };

/* ---------- helpers ---------- */
const stem = n => n.replace(/\.[^.]+$/, '');
const savePdf = (bytes, name) => U.download(name, new Blob([bytes], { type: 'application/pdf' }));
function parseRanges(spec, total) {
  const out = [];
  for (let part of spec.split(',')) {
    part = part.trim().toLowerCase(); if (!part) continue;
    const m = part.match(/^(\d+|last|end)?\s*(?:(-)\s*(\d+|last|end)?)?$/);
    if (!m || (!m[1] && !m[2])) throw new Error(`Cannot read the page range “${part}”`);
    const v = x => x === 'last' || x === 'end' ? total : +x;
    const a = m[1] ? v(m[1]) : 1, b = m[2] ? (m[3] ? v(m[3]) : total) : a;
    if (a < 1 || b < 1 || a > total || b > total) throw new Error(`Page ${Math.max(a, b) > total ? Math.max(a, b) : Math.min(a, b)} does not exist (this PDF has ${total} pages)`);
    if (a <= b) for (let i = a; i <= b; i++) out.push(i - 1); else for (let i = a; i >= b; i--) out.push(i - 1);
  }
  return out;
}
TB.pdf.parseRanges = parseRanges;
const rangeStr = idx => { const s = [...new Set(idx)].sort((a, b) => a - b); const r = []; for (let i = 0; i < s.length; i++) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; r.push(i === j ? `${s[i] + 1}` : `${s[i] + 1}-${s[j] + 1}`); i = j; } return r.join(', '); };
const MM = 72 / 25.4;
const SIZES = { A3: [841.89, 1190.55], A4: [595.28, 841.89], A5: [419.53, 595.28], Letter: [612, 792], Legal: [612, 1008], Tabloid: [792, 1224] };
const hexRgb = (h, rgb) => { const n = parseInt(h.slice(1), 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

function dropZone(el, { multiple, accept = 'application/pdf,.pdf', label, onFiles }) {
  el.innerHTML = `<label class="drop">${label || (multiple ? 'Drop PDF files here or click to choose' : 'Drop a PDF here or click to choose')}<input type="file" hidden ${multiple ? 'multiple' : ''} accept="${accept}"></label>`;
  const inp = el.querySelector('input'), d = el.querySelector('.drop');
  inp.onchange = () => { if (inp.files.length) onFiles([...inp.files]); inp.value = ''; };
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
  d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]); };
}
TB.pdf.dropZone = dropZone;

/* thumbnails rendered one at a time; returns a cancel function */
function renderThumbs(doc, grid, { width = 150, rotate = () => 0, onDone } = {}) {
  let stop = false;
  (async () => {
    for (let i = 1; i <= doc.numPages && !stop; i++) {
      const cv = grid.querySelector(`canvas[data-p="${i - 1}"]`); if (!cv) continue;
      try {
        const page = await doc.getPage(i), vp0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: width / vp0.width * (window.devicePixelRatio || 1) });
        cv.width = vp.width; cv.height = vp.height;
        await page.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      } catch {}
    }
    if (!stop && onDone) onDone();
  })();
  return () => { stop = true; };
}

/* ---------- generic single-PDF tool ---------- */
function pdfTool(o) {
  T({ name: o.name, desc: o.desc, icon: o.icon || 'pdf', pop: o.pop, tags: o.tags || ['PDF'],
    render(el, t) {
      el.innerHTML = `<div id="pdIn"></div>${o.options ? `<div class="opts" id="pdOpts" style="margin-top:14px">${o.options.map(TB.optHTML).join('')}</div>` : ''}
        <div id="pdInfo" class="note"></div><div class="row" style="margin-top:14px"><button class="btn primary" id="pdGo" disabled>${o.action || 'Apply'}</button><span class="note" id="pdN" style="margin:0"></span></div>
        ${o.thumbs ? `<div class="row" id="pdSelBar" style="display:none;margin:14px 0 6px"><span class="note" style="margin:0" id="pdSelN"></span><button class="btn sm" id="pdAll">Select all</button><button class="btn sm" id="pdNone">Clear</button><button class="btn sm" id="pdInv">Invert</button></div><div class="pgrid" id="pdGrid"></div>` : ''}<div id="pdOut" style="margin-top:12px"></div>`;
      const $ = s => el.querySelector(s), sel = new Set();
      let file = null, bytes = null, jsDoc = null, cancel = null;
      const opts = () => o.options ? TB.readOpts({ options: o.options }, el) : {};
      const ctx = { get file() { return file; }, get bytes() { return bytes; }, get jsDoc() { return jsDoc; }, sel, opts, el, note: (m, err) => { $('#pdN').className = 'note' + (err ? ' err' : ''); $('#pdN').textContent = m; } };
      const selUpd = () => { if (!o.thumbs || !jsDoc) return; el.querySelectorAll('.pg').forEach(p => p.classList.toggle('sel', sel.has(+p.dataset.p))); $('#pdSelN').textContent = sel.size ? `Selected: ${rangeStr([...sel])}` : (o.selHint || 'Click pages to select them'); if (o.onSelect) o.onSelect(ctx); };
      dropZone($('#pdIn'), { onFiles: async fs => {
        const f = fs[0]; ctx.note('Reading…');
        try {
          if (cancel) cancel();
          file = f; bytes = await U.readFile(f, 'buffer'); sel.clear(); $('#pdOut').innerHTML = '';
          if (o.needsJs !== false) jsDoc = await openJs(bytes);
          $('#pdIn .drop').firstChild.textContent = `${f.name} · ${U.fmtBytes(f.size)}${jsDoc ? ` · ${jsDoc.numPages} page${jsDoc.numPages === 1 ? '' : 's'}` : ''} (click to change)`;
          if (o.thumbs) {
            $('#pdSelBar').style.display = 'flex';
            $('#pdGrid').innerHTML = Array.from({ length: jsDoc.numPages }, (_, i) => `<div class="pg" data-p="${i}"><canvas data-p="${i}"></canvas><span>${i + 1}</span></div>`).join('');
            cancel = renderThumbs(jsDoc, $('#pdGrid'));
          }
          if (o.onLoad) await o.onLoad(ctx);
          selUpd(); $('#pdGo').disabled = false; ctx.note('');
        } catch (e) { file = bytes = jsDoc = null; $('#pdGo').disabled = true; ctx.note(e.message, true); }
      } });
      if (o.thumbs) {
        let anchor = null;
        $('#pdGrid').onclick = e => { const p = e.target.closest('.pg'); if (!p) return; const i = +p.dataset.p; if (e.shiftKey && anchor != null) { for (let k = Math.min(anchor, i); k <= Math.max(anchor, i); k++) sel.add(k); } else { sel.has(i) ? sel.delete(i) : sel.add(i); anchor = i; } selUpd(); };
        $('#pdAll').onclick = () => { for (let i = 0; i < jsDoc.numPages; i++) sel.add(i); selUpd(); };
        $('#pdNone').onclick = () => { sel.clear(); selUpd(); };
        $('#pdInv').onclick = () => { for (let i = 0; i < jsDoc.numPages; i++) sel.has(i) ? sel.delete(i) : sel.add(i); selUpd(); };
      }
      if (o.options) el.querySelector('#pdOpts').addEventListener('change', () => o.onOpts && o.onOpts(ctx));
      $('#pdGo').onclick = async () => {
        if (!bytes) return;
        $('#pdGo').disabled = true; ctx.note('Working…');
        try {
          const r = await o.run(ctx);
          if (r && r.bytes) { const name = r.name || stem(file.name) + (o.suffix || '-edited') + '.pdf', blob = new Blob([r.bytes], { type: 'application/pdf' }); U.download(name, blob); }
          if (r && r.blob) U.download(r.name, r.blob);
          ctx.note(r && r.note != null ? r.note : `Done${r && r.bytes ? ` · ${U.fmtBytes(r.bytes.length)}` : ''}. Your download has started.`);
          if (r && r.html != null) $('#pdOut').innerHTML = r.html;
        } catch (e) { console.error(e); ctx.note(e.message, true); }
        $('#pdGo').disabled = false;
      };
      ctx.selUpd = selUpd;
      if (o.init) o.init(ctx);
      return () => { if (cancel) cancel(); closeJs(jsDoc); };
    } });
}
TB.pdf.tool = pdfTool;
const targetPages = (ctx, total, spec) => {
  if (ctx.sel.size) return [...ctx.sel].sort((a, b) => a - b);
  if (spec && spec.trim()) return [...new Set(parseRanges(spec, total))];
  return Array.from({ length: total }, (_, i) => i);
};

/* ---------- merge ---------- */
T({ name: 'Merge PDF', desc: 'Combine several PDFs into one, in the order you choose', icon: 'pdf', pop: 1,
  render(el) {
    el.innerHTML = `<div id="mgIn"></div><div class="row" style="margin-top:12px"><button class="btn primary" id="mgGo" disabled>Merge PDFs</button><button class="btn" id="mgSort">Sort by name</button><span class="note" id="mgN" style="margin:0"></span></div><div id="mgList" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let items = [];
    const draw = () => {
      $('#mgList').innerHTML = items.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>File</th><th>Pages</th><th>Use pages (optional)</th><th></th></tr></thead><tbody>${items.map((it, i) => `<tr><td class="m">${i + 1}</td><td class="m">${U.esc(it.name)}<br><span style="color:var(--ink-3)">${U.fmtBytes(it.size)}</span></td><td class="m">${it.pages ?? '…'}</td><td><input class="inp" data-r="${i}" value="${U.esc(it.range)}" placeholder="all, or e.g. 1-3, 5" style="width:150px"></td><td style="white-space:nowrap"><button class="btn sm" data-up="${i}" ${i ? '' : 'disabled'}>↑</button> <button class="btn sm" data-dn="${i}" ${i < items.length - 1 ? '' : 'disabled'}>↓</button> <button class="btn sm" data-rm="${i}">✕</button></td></tr>`).join('')}</tbody></table></div>` : '';
      $('#mgGo').disabled = items.length < 2 || items.some(x => x.err);
      $('#mgN').className = 'note'; $('#mgN').textContent = items.length === 1 ? 'Add at least one more PDF' : items.some(x => x.err) ? 'Remove files that could not be read' : items.length ? `${items.length} files · ${items.reduce((a, x) => a + (x.pages || 0), 0)} pages total` : '';
    };
    dropZone($('#mgIn'), { multiple: true, label: 'Drop PDF files here or click to choose (add as many as you like)', onFiles: async fs => {
      for (const f of fs) {
        const it = { name: f.name, size: f.size, range: '', bytes: await U.readFile(f, 'buffer') }; items.push(it); draw();
        try { const d = await openLib(it.bytes); it.pages = d.getPageCount(); } catch (e) { it.pages = '⚠ ' + e.message; it.err = true; }
        draw();
      }
    } });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.up) { const i = +b.dataset.up; [items[i - 1], items[i]] = [items[i], items[i - 1]]; draw(); }
      if (b.dataset.dn) { const i = +b.dataset.dn; [items[i + 1], items[i]] = [items[i], items[i + 1]]; draw(); }
      if (b.dataset.rm) { items.splice(+b.dataset.rm, 1); draw(); }
    });
    el.addEventListener('input', e => { if (e.target.dataset.r) items[+e.target.dataset.r].range = e.target.value; });
    $('#mgSort').onclick = () => { items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); draw(); };
    $('#mgGo').onclick = async () => {
      $('#mgGo').disabled = true; $('#mgN').textContent = 'Merging…';
      try {
        const { PDFDocument } = await pdfLib(), out = await PDFDocument.create();
        for (const it of items) {
          const src = await openLib(it.bytes), idx = it.range.trim() ? parseRanges(it.range, src.getPageCount()) : src.getPageIndices();
          (await out.copyPages(src, idx)).forEach(p => out.addPage(p));
        }
        const bytes = await out.save(); savePdf(bytes, 'merged.pdf');
        $('#mgN').textContent = `Merged ${out.getPageCount()} pages · ${U.fmtBytes(bytes.length)}. Download started.`;
      } catch (e) { $('#mgN').className = 'note err'; $('#mgN').textContent = e.message; }
      $('#mgGo').disabled = false;
    };
  } });

/* ---------- split / extract / delete ---------- */
pdfTool({ name: 'Split PDF', desc: 'Split a PDF by page ranges, every N pages or into single pages', pop: 2, action: 'Split PDF', thumbs: true, selHint: 'Optional: click pages to choose where each new file starts',
  options: [{ id: 'mode', label: 'Split', type: 'select', value: 'ranges', options: [['ranges', 'By page ranges'], ['every', 'Every N pages'], ['each', 'Into single pages'], ['sel', 'Start a new file at each selected page'], ['half', 'In half']] }, { id: 'ranges', label: 'Ranges (one file each)', type: 'text', value: '1-2, 3-end', width: 200 }, { id: 'n', label: 'N', type: 'number', value: 2, min: 1 }],
  async run(ctx) {
    const o = ctx.opts(), src = await openLib(ctx.bytes), total = src.getPageCount(); let groups;
    if (o.mode === 'ranges') groups = o.ranges.split(/[;,]\s*(?=\d|last|end)/i).filter(s => s.trim()).map(r => parseRanges(r, total));
    else if (o.mode === 'every') { const n = Math.max(1, o.n | 0); groups = []; for (let i = 0; i < total; i += n) groups.push(Array.from({ length: Math.min(n, total - i) }, (_, k) => i + k)); }
    else if (o.mode === 'each') groups = Array.from({ length: total }, (_, i) => [i]);
    else if (o.mode === 'half') { const h = Math.ceil(total / 2); groups = [Array.from({ length: h }, (_, i) => i), Array.from({ length: total - h }, (_, i) => h + i)].filter(g => g.length); }
    else { const starts = [...new Set([0, ...ctx.sel])].sort((a, b) => a - b); if (starts.length < 2) throw new Error('Select the pages where new files should start'); groups = starts.map((s, i) => Array.from({ length: (starts[i + 1] ?? total) - s }, (_, k) => s + k)); }
    if (!groups.length) throw new Error('Nothing to split');
    const { PDFDocument } = await pdfLib(), files = [];
    for (const [i, g] of groups.entries()) { const d = await PDFDocument.create(); (await d.copyPages(src, g)).forEach(p => d.addPage(p)); files.push({ name: `${stem(ctx.file.name)}-${String(i + 1).padStart(String(groups.length).length, '0')}-p${rangeStr(g).replace(/, /g, '_')}.pdf`, data: await d.save() }); }
    if (files.length === 1) return { bytes: files[0].data, name: files[0].name };
    return { blob: U.zip(files), name: stem(ctx.file.name) + '-split.zip', note: `Created ${files.length} PDFs in a ZIP file. Download started.` };
  } });

pdfTool({ name: 'Extract PDF Pages', desc: 'Save selected pages as a new PDF', icon: 'pdf', pop: 4, action: 'Extract pages', thumbs: true, suffix: '-extracted', selHint: 'Click pages to extract (Shift-click for a range), or type a range',
  options: [{ id: 'r', label: 'Or pages (e.g. 1-3, 7)', type: 'text', value: '', width: 180 }],
  async run(ctx) {
    const src = await openLib(ctx.bytes), total = src.getPageCount();
    const idx = ctx.sel.size ? [...ctx.sel].sort((a, b) => a - b) : ctx.opts().r.trim() ? parseRanges(ctx.opts().r, total) : null;
    if (!idx) throw new Error('Select pages or type a page range');
    const { PDFDocument } = await pdfLib(), d = await PDFDocument.create(); (await d.copyPages(src, idx)).forEach(p => d.addPage(p));
    return { bytes: await d.save(), note: `Extracted ${idx.length} page${idx.length === 1 ? '' : 's'} (${rangeStr(idx)}). Download started.` };
  } });

pdfTool({ name: 'Delete PDF Pages', desc: 'Remove pages you do not need from a PDF', icon: 'eraser', pop: 5, action: 'Delete pages', thumbs: true, suffix: '-trimmed', selHint: 'Click the pages to delete, or type a range',
  options: [{ id: 'r', label: 'Or pages (e.g. 2, 5-6)', type: 'text', value: '', width: 180 }],
  async run(ctx) {
    const d = await openLib(ctx.bytes), total = d.getPageCount();
    const idx = ctx.sel.size ? [...ctx.sel] : ctx.opts().r.trim() ? parseRanges(ctx.opts().r, total) : null;
    if (!idx) throw new Error('Select pages or type a page range');
    const uniq = [...new Set(idx)].sort((a, b) => b - a); if (uniq.length >= total) throw new Error('You cannot delete every page');
    uniq.forEach(i => d.removePage(i));
    return { bytes: await d.save(), note: `Deleted ${uniq.length} page${uniq.length === 1 ? '' : 's'}; ${d.getPageCount()} left. Download started.` };
  } });

pdfTool({ name: 'Rotate PDF', desc: 'Rotate all or selected pages by 90°, 180° or 270°', icon: 'pdf', pop: 3, action: 'Rotate pages', thumbs: true, suffix: '-rotated', selHint: 'All pages are rotated unless you select some. This is a preview: click “Rotate pages” to create the rotated PDF',
  options: [{ id: 'a', label: 'Rotate', type: 'select', value: '90', options: [['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']] }],
  onOpts: ctx => ctx.selUpd(), onSelect(ctx) { const a = +ctx.opts().a; ctx.el.querySelectorAll('.pg canvas').forEach(c => { const p = +c.dataset.p; c.style.transform = !ctx.sel.size || ctx.sel.has(p) ? `rotate(${a}deg)` : ''; }); },
  async run(ctx) {
    const { degrees } = await pdfLib(), d = await openLib(ctx.bytes), a = +ctx.opts().a, pages = d.getPages(), idx = targetPages(ctx, pages.length);
    idx.forEach(i => pages[i].setRotation(degrees((pages[i].getRotation().angle + a) % 360)));
    return { bytes: await d.save(), note: `Rotated ${idx.length} page${idx.length === 1 ? '' : 's'}. Download started.` };
  } });

pdfTool({ name: 'Reverse PDF', desc: 'Flip the page order so the last page comes first', icon: 'pdf', pop: 30, action: 'Reverse order', suffix: '-reversed',
  async run(ctx) { const { PDFDocument } = await pdfLib(), src = await openLib(ctx.bytes), d = await PDFDocument.create(); (await d.copyPages(src, src.getPageIndices().reverse())).forEach(p => d.addPage(p)); return { bytes: await d.save() }; } });

/* ---------- organize ---------- */
T({ name: 'Organize PDF', desc: 'Reorder, rotate, delete and add blank pages visually', icon: 'grid', pop: 6,
  render(el) {
    el.innerHTML = `<div id="orIn"></div><div class="row" style="margin-top:14px"><button class="btn primary" id="orGo" disabled>Save PDF</button><span class="note" id="orN" style="margin:0"></span></div><div class="note">Drag pages to reorder them. Use the buttons on each page to rotate, duplicate or delete it.</div><div class="row" style="margin:8px 0"><button class="btn sm" id="orBlank" disabled>Add blank page at end</button><button class="btn sm" id="orRev" disabled>Reverse all</button><button class="btn sm" id="orReset" disabled>Reset</button></div><div class="pgrid" id="orGrid"></div>`;
    const $ = s => el.querySelector(s); let file, bytes, jsDoc, items = [], thumbs = {}, cancel;
    const draw = () => {
      $('#orGrid').innerHTML = items.map((it, k) => `<div class="pg" draggable="true" data-k="${k}"><div class="pg-img" data-k="${k}">${it.blank ? '<div class="pg-blank">blank</div>' : ''}</div><span>${k + 1}${it.blank ? '' : ` · p${it.src + 1}`}</span><div class="pg-acts"><button class="btn sm" data-rot="${k}" title="Rotate">⟳</button><button class="btn sm" data-dup="${k}" title="Duplicate">⧉</button><button class="btn sm" data-del="${k}" title="Delete">✕</button></div></div>`).join('');
      items.forEach((it, k) => { const box = $(`.pg-img[data-k="${k}"]`); if (!it.blank && thumbs[it.src]) { const c = document.createElement('canvas'); c.width = thumbs[it.src].width; c.height = thumbs[it.src].height; c.getContext('2d').drawImage(thumbs[it.src], 0, 0); box.appendChild(c); } box.style.transform = `rotate(${it.rot}deg)`; });
      $('#orN').className = 'note'; $('#orN').textContent = items.length ? `${items.length} pages` : '';
    };
    dropZone($('#orIn'), { onFiles: async fs => {
      try {
        if (cancel) cancel(); file = fs[0]; bytes = await U.readFile(file, 'buffer'); jsDoc = await openJs(bytes); thumbs = {};
        items = Array.from({ length: jsDoc.numPages }, (_, i) => ({ src: i, rot: 0 }));
        $('#orIn .drop').firstChild.textContent = `${file.name} · ${jsDoc.numPages} pages (click to change)`;
        ['#orGo', '#orBlank', '#orRev', '#orReset'].forEach(s => $(s).disabled = false); draw();
        const hidden = document.createElement('div'); hidden.innerHTML = Array.from({ length: jsDoc.numPages }, (_, i) => `<canvas data-p="${i}"></canvas>`).join('');
        let n = 0; const tick = setInterval(() => { hidden.querySelectorAll('canvas').forEach(c => { if (c.width > 0 && !thumbs[c.dataset.p]) { thumbs[c.dataset.p] = c; n++; } }); draw(); if (n >= jsDoc.numPages) clearInterval(tick); }, 400);
        const stop = renderThumbs(jsDoc, hidden, { onDone: () => setTimeout(() => clearInterval(tick), 450) }); cancel = () => { stop(); clearInterval(tick); };
      } catch (e) { $('#orN').className = 'note err'; $('#orN').textContent = e.message; }
    } });
    let dragK = null;
    $('#orGrid').addEventListener('dragstart', e => { const p = e.target.closest('.pg'); if (p) { dragK = +p.dataset.k; e.dataTransfer.effectAllowed = 'move'; } });
    $('#orGrid').addEventListener('dragover', e => { if (dragK != null) e.preventDefault(); });
    $('#orGrid').addEventListener('drop', e => { e.preventDefault(); const p = e.target.closest('.pg'); if (p == null || dragK == null) return; const to = +p.dataset.k, [it] = items.splice(dragK, 1); items.splice(to, 0, it); dragK = null; draw(); });
    $('#orGrid').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rot) { const it = items[+b.dataset.rot]; it.rot = (it.rot + 90) % 360; }
      if (b.dataset.dup) { const k = +b.dataset.dup; items.splice(k + 1, 0, { ...items[k] }); }
      if (b.dataset.del) items.splice(+b.dataset.del, 1);
      draw();
    });
    $('#orBlank').onclick = () => { items.push({ blank: true, rot: 0 }); draw(); };
    $('#orRev').onclick = () => { items.reverse(); draw(); };
    $('#orReset').onclick = () => { items = Array.from({ length: jsDoc.numPages }, (_, i) => ({ src: i, rot: 0 })); draw(); };
    $('#orGo').onclick = async () => {
      if (!items.length) { $('#orN').textContent = 'There are no pages left'; return; }
      try {
        const { PDFDocument, degrees } = await pdfLib(), src = await openLib(bytes), d = await PDFDocument.create();
        const used = items.filter(i => !i.blank).map(i => i.src), copies = await d.copyPages(src, used); let c = 0;
        for (const it of items) {
          if (it.blank) { const ref = d.getPageCount() ? d.getPage(d.getPageCount() - 1).getSize() : src.getPage(0).getSize(); d.addPage([ref.width, ref.height]).setRotation(degrees(it.rot)); continue; }
          const p = d.addPage(copies[c++]); p.setRotation(degrees((p.getRotation().angle + it.rot) % 360));
        }
        const out = await d.save(); savePdf(out, stem(file.name) + '-organized.pdf'); $('#orN').textContent = `Saved ${items.length} pages · ${U.fmtBytes(out.length)}`;
      } catch (e) { $('#orN').className = 'note err'; $('#orN').textContent = e.message; }
    };
    return () => cancel && cancel();
  } });

pdfTool({ name: 'Add Blank Pages', desc: 'Insert blank pages after chosen pages or between every page', icon: 'pdf', pop: 40, action: 'Insert pages', suffix: '-with-blanks',
  options: [{ id: 'mode', label: 'Insert', type: 'select', value: 'after', options: [['after', 'After these pages'], ['every', 'After every page'], ['start', 'At the start'], ['end', 'At the end']] }, { id: 'pages', label: 'Pages', type: 'text', value: '1', width: 120 }, { id: 'n', label: 'How many each time', type: 'number', value: 1, min: 1, max: 50 }],
  async run(ctx) {
    const o = ctx.opts(), d = await openLib(ctx.bytes), total = d.getPageCount(), n = Math.max(1, o.n | 0);
    const after = o.mode === 'every' ? d.getPageIndices() : o.mode === 'start' ? [-1] : o.mode === 'end' ? [total - 1] : [...new Set(parseRanges(o.pages, total))];
    after.sort((a, b) => b - a).forEach(i => { const ref = d.getPage(Math.max(0, i)).getSize(); for (let k = 0; k < n; k++) d.insertPage(i + 1, [ref.width, ref.height]); });
    return { bytes: await d.save(), note: `Added ${after.length * n} blank page${after.length * n === 1 ? '' : 's'}. Download started.` };
  } });

/* ---------- convert ---------- */
async function renderPage(doc, i, scale, { gray = false, bg = '#ffffff' } = {}) {
  const page = await doc.getPage(i + 1), vp = page.getViewport({ scale }), cv = document.createElement('canvas');
  cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
  const cx = cv.getContext('2d'); cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height);
  await page.render({ canvas: cv, canvasContext: cx, viewport: vp, background: bg }).promise;
  if (gray) { const id = cx.getImageData(0, 0, cv.width, cv.height), p = id.data; for (let k = 0; k < p.length; k += 4) { const y = 0.2126 * p[k] + 0.7152 * p[k + 1] + 0.0722 * p[k + 2]; p[k] = p[k + 1] = p[k + 2] = y; } cx.putImageData(id, 0, 0); }
  page.cleanup();
  return cv;
}
TB.pdf.renderPage = renderPage;
pdfTool({ name: 'PDF to Images', desc: 'Turn PDF pages into JPG or PNG images', icon: 'image', pop: 7, action: 'Convert to images', thumbs: true, selHint: 'All pages are converted unless you select some', tags: ['PDF', 'IMAGE'],
  options: [{ id: 'fmt', label: 'Format', type: 'select', value: 'jpg', options: [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']] }, { id: 'dpi', label: 'Resolution', type: 'select', value: '150', options: [['72', '72 DPI (screen)'], ['150', '150 DPI'], ['200', '200 DPI'], ['300', '300 DPI (print)']] }, { id: 'q', label: 'Quality (JPG/WebP)', type: 'number', value: 90, min: 10, max: 100 }],
  async run(ctx) {
    const o = ctx.opts(), idx = targetPages(ctx, ctx.jsDoc.numPages), mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[o.fmt], files = [];
    for (const [k, i] of idx.entries()) {
      ctx.note(`Rendering page ${i + 1} (${k + 1} of ${idx.length})…`);
      const cv = await renderPage(ctx.jsDoc, i, +o.dpi / 72), blob = await U.canvasBlob(cv, mime, o.q / 100);
      files.push({ name: `${stem(ctx.file.name)}-page-${String(i + 1).padStart(String(ctx.jsDoc.numPages).length, '0')}.${o.fmt}`, data: new Uint8Array(await blob.arrayBuffer()), blob });
    }
    if (files.length === 1) return { blob: files[0].blob, name: files[0].name, note: `Saved ${files[0].name} · ${U.fmtBytes(files[0].blob.size)}` };
    return { blob: U.zip(files), name: stem(ctx.file.name) + '-images.zip', note: `${files.length} images saved in a ZIP file.` };
  } });

pdfTool({ name: 'PDF to Text', desc: 'Extract the text from a PDF', icon: 'text', pop: 8, action: 'Extract text', tags: ['PDF', 'TEXT'],
  options: [{ id: 'sep', label: 'Mark page breaks', type: 'check', value: true }, { id: 'r', label: 'Pages (blank = all)', type: 'text', value: '', width: 140 }],
  async run(ctx) {
    const o = ctx.opts(), idx = o.r.trim() ? parseRanges(o.r, ctx.jsDoc.numPages) : Array.from({ length: ctx.jsDoc.numPages }, (_, i) => i), parts = [];
    for (const i of idx) {
      const page = await ctx.jsDoc.getPage(i + 1), tc = await page.getTextContent(); let s = '', lastY = null;
      for (const it of tc.items) { if (it.str === undefined) continue; const y = it.transform[5]; if (lastY !== null && Math.abs(y - lastY) > 2 && !s.endsWith('\n')) s += '\n'; s += it.str; if (it.hasEOL) s += '\n'; lastY = y; }
      parts.push((o.sep ? `--- Page ${i + 1} ---\n` : '') + s.replace(/[ \t]+\n/g, '\n').trim());
    }
    const text = parts.join('\n\n'); ctx.lastText = text;
    const empty = !text.replace(/--- Page \d+ ---/g, '').trim();
    return { html: `<div class="row" style="margin-bottom:8px"><button class="btn sm" id="ptCopy">Copy</button><button class="btn sm" id="ptDl">Download .txt</button></div><textarea class="io wrap" readonly style="min-height:360px">${U.esc(text)}</textarea>`, note: empty ? 'No text found. This PDF is probably scanned images; it would need OCR.' : `Extracted ${text.length.toLocaleString()} characters from ${idx.length} page${idx.length === 1 ? '' : 's'}.` };
  },
  init(ctx) { ctx.el.addEventListener('click', e => { if (e.target.id === 'ptCopy') U.copy(ctx.lastText || ''); if (e.target.id === 'ptDl') U.download(stem(ctx.file.name) + '.txt', ctx.lastText || ''); }); } });

T({ name: 'Images to PDF', desc: 'Combine JPG, PNG and other images into a PDF', icon: 'image', pop: 9, tags: ['PDF', 'IMAGE'],
  render(el) {
    el.innerHTML = `<div id="ipIn"></div><div class="opts" style="margin-top:14px"><label class="field"><span>PAGE SIZE</span><select class="inp" id="ipSz"><option value="fit">Same as each image</option>${Object.keys(SIZES).map(k => `<option ${k === 'A4' ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label class="field"><span>ORIENTATION</span><select class="inp" id="ipOr"><option value="auto">Auto (match image)</option><option value="p">Portrait</option><option value="l">Landscape</option></select></label><label class="field"><span>MARGIN (MM)</span><input class="inp" type="number" id="ipM" value="10" min="0" max="100" style="width:80px"></label><label class="field"><span>IMAGE FIT</span><select class="inp" id="ipFit"><option value="contain">Fit inside page</option><option value="cover">Fill page (crop)</option></select></label></div>
      <div class="row" style="margin-top:14px"><button class="btn primary" id="ipGo" disabled>Create PDF</button><button class="btn" id="ipClr">Clear</button><span class="note" id="ipN" style="margin:0"></span></div><div class="thumbs" id="ipList" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let items = [];
    const draw = () => { $('#ipList').innerHTML = items.map((it, i) => `<figure><img src="${it.url}" style="max-width:110px;max-height:140px"><div class="row" style="gap:4px"><button class="btn sm" data-l="${i}" ${i ? '' : 'disabled'}>◀</button><button class="btn sm" data-x="${i}">✕</button><button class="btn sm" data-r="${i}" ${i < items.length - 1 ? '' : 'disabled'}>▶</button></div>${i + 1}. ${U.esc(it.file.name.slice(0, 18))}</figure>`).join(''); $('#ipGo').disabled = !items.length; $('#ipN').className = 'note'; $('#ipN').textContent = items.length ? `${items.length} image${items.length === 1 ? '' : 's'}` : ''; };
    dropZone($('#ipIn'), { multiple: true, accept: 'image/*', label: 'Drop images here or click to choose (JPG, PNG, WebP, GIF, BMP…)', onFiles: fs => { fs.filter(f => f.type.startsWith('image/')).forEach(f => items.push({ file: f, url: URL.createObjectURL(f) })); draw(); } });
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { const i = +b.dataset.l; [items[i - 1], items[i]] = [items[i], items[i - 1]]; } if (b.dataset.r) { const i = +b.dataset.r; [items[i + 1], items[i]] = [items[i], items[i + 1]]; } if (b.dataset.x) { URL.revokeObjectURL(items[+b.dataset.x].url); items.splice(+b.dataset.x, 1); } draw(); });
    $('#ipClr').onclick = () => { items.forEach(i => URL.revokeObjectURL(i.url)); items = []; draw(); };
    $('#ipGo').onclick = async () => {
      $('#ipGo').disabled = true;
      try {
        const { PDFDocument } = await pdfLib(), d = await PDFDocument.create(), m = Math.max(0, +$('#ipM').value) * MM;
        for (const [k, it] of items.entries()) {
          $('#ipN').textContent = `Adding image ${k + 1} of ${items.length}…`;
          const buf = await U.readFile(it.file, 'buffer'); let img;
          const isJpg = buf[0] === 0xff && buf[1] === 0xd8, isPng = buf[0] === 0x89 && buf[1] === 0x50;
          let orient = 1; if (isJpg) { try { const ex = TB.readExif && TB.readExif(buf); orient = ex && ex.tags[0x0112] ? ex.tags[0x0112][0] : 1; } catch {} }
          if (isJpg && orient === 1) img = await d.embedJpg(buf);
          else if (isPng) img = await d.embedPng(buf);
          else { const bmp = await createImageBitmap(it.file), cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; const cx = cv.getContext('2d'); if (isJpg) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); } cx.drawImage(bmp, 0, 0); const b = await U.canvasBlob(cv, isJpg ? 'image/jpeg' : 'image/png', 0.92); const bb = new Uint8Array(await b.arrayBuffer()); img = isJpg ? await d.embedJpg(bb) : await d.embedPng(bb); }
          let [pw, ph] = $('#ipSz').value === 'fit' ? [img.width * 0.75 + 2 * m, img.height * 0.75 + 2 * m] : SIZES[$('#ipSz').value];
          const or = $('#ipOr').value, landscape = or === 'l' || (or === 'auto' && img.width > img.height);
          if ($('#ipSz').value !== 'fit' && landscape !== pw > ph) [pw, ph] = [ph, pw];
          const page = d.addPage([pw, ph]), bw = pw - 2 * m, bh = ph - 2 * m;
          const s = $('#ipFit').value === 'cover' ? Math.max(bw / img.width, bh / img.height) : Math.min(bw / img.width, bh / img.height), w = img.width * s, h = img.height * s;
          page.drawImage(img, { x: m + (bw - w) / 2, y: m + (bh - h) / 2, width: w, height: h });
        }
        const out = await d.save(); savePdf(out, items.length === 1 ? stem(items[0].file.name) + '.pdf' : 'images.pdf'); $('#ipN').textContent = `Created a ${items.length}-page PDF · ${U.fmtBytes(out.length)}`;
      } catch (e) { $('#ipN').className = 'note err'; $('#ipN').textContent = e.message; }
      $('#ipGo').disabled = false;
    };
    return () => items.forEach(i => URL.revokeObjectURL(i.url));
  } });

T({ name: 'Text to PDF', desc: 'Turn plain text into a clean, paginated PDF', icon: 'doc', pop: 20, tags: ['PDF', 'TEXT'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>FONT</span><select class="inp" id="tpF"><option value="Helvetica">Helvetica (sans)</option><option value="TimesRoman">Times (serif)</option><option value="Courier">Courier (mono)</option></select></label><label class="field"><span>SIZE</span><input class="inp" type="number" id="tpS" value="11" min="5" max="72" style="width:70px"></label><label class="field"><span>LINE SPACING</span><input class="inp" type="number" id="tpL" value="1.4" min="1" max="3" step="0.1" style="width:70px"></label><label class="field"><span>PAGE</span><select class="inp" id="tpP">${Object.keys(SIZES).map(k => `<option ${k === 'A4' ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label class="field"><span>MARGIN (MM)</span><input class="inp" type="number" id="tpM" value="20" min="0" style="width:70px"></label><label class="field"><span>TITLE (OPTIONAL)</span><input class="inp" id="tpT" style="width:180px"></label><label class="check"><input type="checkbox" id="tpN" checked>Page numbers</label></div>
      <textarea class="io wrap" id="tpX" style="min-height:300px">Meeting notes\n\nThis text becomes a PDF with proper word wrapping and pages.\n\n- Long lines wrap automatically\n- Blank lines are kept\n- Page numbers can be added</textarea><div class="row" style="margin-top:12px"><button class="btn primary" id="tpGo">Create PDF</button><label class="btn">Open .txt<input type="file" id="tpO" hidden accept=".txt,.md,.csv,.log,text/*"></label><span class="note" id="tpNo" style="margin:0"></span></div>`;
    const $ = s => el.querySelector(s);
    $('#tpO').onchange = async e => { const f = e.target.files[0]; if (f) $('#tpX').value = await U.readFile(f); e.target.value = ''; };
    $('#tpGo').onclick = async () => {
      try {
        const { PDFDocument, StandardFonts, rgb } = await pdfLib(), d = await PDFDocument.create(), font = await d.embedFont(StandardFonts[$('#tpF').value]), bold = await d.embedFont(StandardFonts[$('#tpF').value === 'Courier' ? 'CourierBold' : $('#tpF').value === 'TimesRoman' ? 'TimesRomanBold' : 'HelveticaBold']);
        const size = +$('#tpS').value, lh = size * +$('#tpL').value, [pw, ph] = SIZES[$('#tpP').value], m = +$('#tpM').value * MM, maxW = pw - 2 * m;
        let replaced = 0; const okChar = {};
        const clean = s => [...s.replace(/\t/g, '    ')].map(c => { if (okChar[c] === undefined) { try { font.widthOfTextAtSize(c, 10); okChar[c] = true; } catch { okChar[c] = false; } } if (!okChar[c]) { replaced++; return '?'; } return c; }).join('');
        const lines = [];
        for (const raw of clean($('#tpX').value).split(/\r?\n/)) {
          if (!raw) { lines.push(''); continue; }
          let cur = '';
          for (const word of raw.split(/(\s+)/)) {
            if (font.widthOfTextAtSize(cur + word, size) <= maxW) { cur += word; continue; }
            if (cur.trim()) lines.push(cur.trimEnd()); cur = word.trimStart();
            while (font.widthOfTextAtSize(cur, size) > maxW) { let k = cur.length; while (k > 1 && font.widthOfTextAtSize(cur.slice(0, k), size) > maxW) k--; lines.push(cur.slice(0, k)); cur = cur.slice(k); }
          }
          lines.push(cur.trimEnd());
        }
        let page, y; const newPage = () => { page = d.addPage([pw, ph]); y = ph - m - size; };
        newPage();
        const title = clean($('#tpT').value.trim());
        if (title) { page.drawText(title, { x: m, y, size: size * 1.6, font: bold, color: rgb(0, 0, 0) }); y -= size * 1.6 * 1.8; d.setTitle(title); }
        for (const l of lines) { if (y < m) newPage(); if (l) page.drawText(l, { x: m, y, size, font, color: rgb(0, 0, 0) }); y -= lh; }
        if ($('#tpN').checked) { const ps = d.getPages(); ps.forEach((p, i) => { const t = `${i + 1} / ${ps.length}`; p.drawText(t, { x: pw / 2 - font.widthOfTextAtSize(t, 9) / 2, y: m / 2, size: 9, font, color: rgb(0.4, 0.4, 0.4) }); }); }
        const out = await d.save(); savePdf(out, (title || 'document').replace(/[^\w-]+/g, '-') + '.pdf');
        $('#tpNo').className = 'note'; $('#tpNo').textContent = `Created ${d.getPageCount()} page${d.getPageCount() === 1 ? '' : 's'} · ${U.fmtBytes(out.length)}` + (replaced ? ` · ${replaced} characters the built-in fonts cannot show were replaced with “?”` : '');
      } catch (e) { $('#tpNo').className = 'note err'; $('#tpNo').textContent = e.message; }
    };
  } });

/* ---------- compress / grayscale ---------- */
async function rasterize(ctx, { dpi, q, gray }) {
  const { PDFDocument } = await pdfLib(), d = await PDFDocument.create(), n = ctx.jsDoc.numPages;
  for (let i = 0; i < n; i++) {
    ctx.note(`Processing page ${i + 1} of ${n}…`);
    const page = await ctx.jsDoc.getPage(i + 1), vp1 = page.getViewport({ scale: 1 });
    const cv = await renderPage(ctx.jsDoc, i, dpi / 72, { gray });
    const img = await d.embedJpg(new Uint8Array(await (await U.canvasBlob(cv, 'image/jpeg', q)).arrayBuffer()));
    d.addPage([vp1.width, vp1.height]).drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
  }
  return d.save();
}
pdfTool({ name: 'Compress PDF', desc: 'Make a PDF smaller, losslessly or by recompressing pages', icon: 'pdf', pop: 10, action: 'Compress PDF', suffix: '-compressed',
  options: [{ id: 'mode', label: 'Method', type: 'select', value: 'medium', options: [['lossless', 'Lossless (keeps text, small savings)'], ['low', 'Strong: 72 DPI images'], ['medium', 'Balanced: 110 DPI images'], ['high', 'Light: 150 DPI images']] }],
  async run(ctx) {
    const mode = ctx.opts().mode, before = ctx.bytes.length; let out;
    if (mode === 'lossless') { const d = await openLib(ctx.bytes); out = await d.save({ useObjectStreams: true }); }
    else { const p = { low: [72, 0.6], medium: [110, 0.7], high: [150, 0.8] }[mode]; out = await rasterize(ctx, { dpi: p[0], q: p[1] }); }
    const pct = (1 - out.length / before) * 100;
    if (out.length >= before) return { note: `The result (${U.fmtBytes(out.length)}) would not be smaller than the original (${U.fmtBytes(before)}), so nothing was downloaded. ${mode === 'lossless' ? 'Try an image-based method.' : 'Try a stronger setting or the lossless method.'}` };
    return { bytes: out, note: `${U.fmtBytes(before)} → ${U.fmtBytes(out.length)} (${pct.toFixed(0)}% smaller).${mode === 'lossless' ? '' : ' Pages were turned into images, so text can no longer be selected or searched.'} Download started.` };
  } });

/* ---------- compress to a target size ---------- */
/* Shrinks the JPEG photos inside a PDF and leaves text alone. Returns null when there are none it can safely change. */
async function shrinkPhotos(bytes, side, q) {
  const { PDFName, PDFRawStream, PDFArray, PDFNumber } = await pdfLib(), d = await openLib(bytes), N = s => PDFName.of(s); let n = 0;
  for (const [ref, o] of d.context.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream) || o.dict.get(N('Subtype')) !== N('Image')) continue;
    let f = o.dict.lookup(N('Filter')); if (f instanceof PDFArray && f.size() === 1) f = f.lookup(0);
    if (f !== N('DCTDecode') || o.dict.has(N('Decode')) || o.dict.has(N('Mask'))) continue;
    const cs = o.dict.lookup(N('ColorSpace')), icc = cs instanceof PDFArray && cs.lookup(0) === N('ICCBased') ? cs.lookup(1) : null, comps = icc && icc.dict && icc.dict.lookup(N('N'));
    if (cs !== N('DeviceRGB') && cs !== N('DeviceGray') && !(comps instanceof PDFNumber && comps.asNumber() !== 4)) continue;
    let bmp; try { bmp = await createImageBitmap(new Blob([o.contents], { type: 'image/jpeg' })); } catch { continue; }
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
    const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
    const jpg = new Uint8Array(await (await U.canvasBlob(cv, 'image/jpeg', q)).arrayBuffer()); if (jpg.length >= o.contents.length) continue;
    const dict = o.dict.clone(d.context); dict.delete(N('DecodeParms'));
    for (const [key, v] of [['Width', cv.width], ['Height', cv.height], ['BitsPerComponent', 8], ['ColorSpace', 'DeviceRGB'], ['Filter', 'DCTDecode'], ['Length', jpg.length]]) dict.set(N(key), d.context.obj(v));
    d.context.assign(ref, PDFRawStream.of(dict, jpg)); n++;
  }
  return n ? d.save({ useObjectStreams: true }) : null;
}
const SCANS = [[200, 0.8], [170, 0.75], [150, 0.7], [130, 0.65], [110, 0.6], [96, 0.55], [84, 0.5], [72, 0.45], [60, 0.4], [50, 0.35], [40, 0.3], [32, 0.25]];
/* Gets a PDF to at most `max` bytes with the least damage: tidy up, then shrink photos, then turn pages into images. */
async function toSize(bytes, max, { gray = false, note = () => {} } = {}) {
  if (bytes.length <= max && !gray) return { bytes, how: 'same' };
  let least = Infinity, textLeast = Infinity;
  if (!gray) {
    note('Trying to keep the text…');
    const tidy = await (await openLib(bytes)).save({ useObjectStreams: true }); if (tidy.length <= max) return { bytes: tidy, how: 'tidy' }; textLeast = tidy.length;
    for (const [side, q] of [[3000, 0.92], [2400, 0.86], [2000, 0.8], [1600, 0.7], [1200, 0.6], [900, 0.5], [700, 0.4]]) { const b = await shrinkPhotos(bytes, side, q); if (!b) break; if (b.length <= max) return { bytes: b, how: 'photos' }; textLeast = Math.min(textLeast, b.length); }
  }
  const doc = await openJs(bytes);
  try {
    const { PDFDocument } = await pdfLib(), total = doc.numPages;
    const page = async (i, [dpi, q]) => new Uint8Array(await (await U.canvasBlob(await renderPage(doc, i, dpi / 72, { gray }), 'image/jpeg', q)).arrayBuffer());
    /* guess the setting from up to 4 pages, so a long PDF isn't redrawn 12 times */
    const sample = [...new Set([0, 1, 2, 3].map(k => Math.floor(k * (total - 1) / 3)))]; let s = 0;
    for (; s < SCANS.length - 1; s++) { note(`Finding the best quality (${s + 1})…`); let sum = 0; for (const i of sample) sum += (await page(i, SCANS[s])).length; if (sum / sample.length * total + 900 * total <= max) break; }
    for (; s < SCANS.length; s++) {
      const d = await PDFDocument.create();
      for (let i = 0; i < total; i++) { note(`Compressing page ${i + 1} of ${total}…`); const { width, height } = (await doc.getPage(i + 1)).getViewport({ scale: 1 }); d.addPage([width, height]).drawImage(await d.embedJpg(await page(i, SCANS[s])), { x: 0, y: 0, width, height }); }
      const out = await d.save({ useObjectStreams: true }); if (out.length <= max) return { bytes: out, how: 'scan', dpi: SCANS[s][0] };
      least = Math.min(least, out.length);
    }
    throw new Error(`The smallest readable version is ${U.fmtBytes(Math.min(least, textLeast))}. Use a bigger limit${gray || textLeast < least ? '' : ', turn on black and white'}${total > 1 ? ', or split the PDF first' : ''}.`);
  } finally { closeJs(doc); }
}
TB.pdf.toSize = toSize;
TB.pdf.HOW = { same: 'It was already small enough, so nothing was changed.', tidy: 'Nothing visible changed and text stays selectable.', photos: 'Only the photos inside were reduced. Text stays sharp and selectable.', scan: 'Pages became images to fit, so text can no longer be selected. Check that it is still readable.' };
pdfTool({ name: 'PDF to Target Size', desc: 'Compress a PDF to under an exact KB or MB limit for forms and uploads', icon: 'pdf', pop: 3, action: 'Compress to this size', suffix: '-compressed', tags: ['PDF', 'COMPRESS'], needsJs: false,
  options: [{ id: 'n', label: 'Maximum size', type: 'number', value: 500, min: 1, step: 'any', width: 110 }, { id: 'u', label: 'Unit', type: 'select', value: 'KB', options: ['KB', 'MB'] }, { id: 'gray', label: 'Black and white (smaller)', type: 'check', value: false }],
  async run(ctx) {
    const o = ctx.opts(); if (!(o.n > 0)) throw new Error('Type the maximum size, for example 200 KB');
    /* 1 KB = 1000 bytes here: a file that passes this also passes sites that count 1024 */
    const r = await toSize(ctx.bytes, o.n * (o.u === 'MB' ? 1e6 : 1e3), { gray: o.gray, note: ctx.note });
    return { bytes: r.bytes, note: `${U.fmtBytes(ctx.bytes.length)} → ${U.fmtBytes(r.bytes.length)}, under your ${o.n} ${o.u} limit. ${TB.pdf.HOW[r.how]} Download started.` };
  } });

pdfTool({ name: 'Grayscale PDF', desc: 'Convert a color PDF to black and white', icon: 'contrast', pop: 35, action: 'Convert to grayscale', suffix: '-grayscale',
  options: [{ id: 'dpi', label: 'Quality', type: 'select', value: '150', options: [['100', 'Screen (100 DPI)'], ['150', 'Standard (150 DPI)'], ['300', 'Print (300 DPI)']] }],
  async run(ctx) { const out = await rasterize(ctx, { dpi: +ctx.opts().dpi, q: 0.85, gray: true }); return { bytes: out, note: `Converted ${ctx.jsDoc.numPages} pages · ${U.fmtBytes(out.length)}. Pages are now images, so text is not selectable.` }; } });

/* ---------- stamping ---------- */
const POS = [['bc', 'Bottom center'], ['br', 'Bottom right'], ['bl', 'Bottom left'], ['tc', 'Top center'], ['tr', 'Top right'], ['tl', 'Top left']];
function placeText(page, text, font, size, pos, margin) {
  const { width, height } = page.getSize(), w = font.widthOfTextAtSize(text, size);
  const box = page.getCropBox ? page.getCropBox() : { x: 0, y: 0, width, height };
  const x = pos[1] === 'l' ? box.x + margin : pos[1] === 'r' ? box.x + box.width - margin - w : box.x + (box.width - w) / 2;
  const y = pos[0] === 'b' ? box.y + margin : box.y + box.height - margin - size;
  return { x, y };
}
async function fontFor(d, name) { const { StandardFonts } = await pdfLib(); return d.embedFont(StandardFonts[name]); }
const safeText = (font, s) => [...s].map(c => { try { font.widthOfTextAtSize(c, 10); return c; } catch { return '?'; } }).join('');
pdfTool({ name: 'Add Page Numbers', desc: 'Number the pages of a PDF in the position and style you like', icon: 'hash', pop: 11, action: 'Add numbers', suffix: '-numbered', needsJs: false,
  options: [{ id: 'pos', label: 'Position', type: 'select', value: 'bc', options: POS }, { id: 'fmt', label: 'Format', type: 'select', value: '{n}', options: [['{n}', '1'], ['Page {n}', 'Page 1'], ['Page {n} of {t}', 'Page 1 of 9'], ['{n} / {t}', '1 / 9'], ['- {n} -', '- 1 -']] }, { id: 'start', label: 'Start at', type: 'number', value: 1 }, { id: 'from', label: 'First numbered page', type: 'number', value: 1, min: 1 }, { id: 'size', label: 'Font size', type: 'number', value: 11, min: 5, max: 72 }, { id: 'm', label: 'Margin (mm)', type: 'number', value: 12, min: 0 }, { id: 'font', label: 'Font', type: 'select', value: 'Helvetica', options: [['Helvetica', 'Helvetica'], ['TimesRoman', 'Times'], ['Courier', 'Courier']] }, { id: 'color', label: 'Color', type: 'color', value: '#000000' }],
  async run(ctx) {
    const o = ctx.opts(), { rgb } = await pdfLib(), d = await openLib(ctx.bytes), font = await fontFor(d, o.font), pages = d.getPages(), from = Math.max(1, o.from | 0) - 1;
    const total = pages.length - from + o.start - 1;
    pages.forEach((p, i) => { if (i < from) return; const t = o.fmt.replace('{n}', i - from + o.start).replace('{t}', total), { x, y } = placeText(p, t, font, o.size, o.pos, o.m * MM); p.drawText(t, { x, y, size: o.size, font, color: hexRgb(o.color, rgb) }); });
    return { bytes: await d.save(), note: `Numbered ${pages.length - from} pages. Download started.` };
  } });

pdfTool({ name: 'Add Header and Footer', desc: 'Put text like a title, date or page count at the top and bottom of every page', icon: 'doc', pop: 25, action: 'Add header & footer', suffix: '-header-footer', needsJs: false,
  options: [{ id: 'h', label: 'Header text', type: 'text', value: '{file}', width: 200 }, { id: 'hp', label: 'Header position', type: 'select', value: 'tc', options: POS.filter(p => p[0][0] === 't') }, { id: 'f', label: 'Footer text', type: 'text', value: 'Page {n} of {t}', width: 200 }, { id: 'fp', label: 'Footer position', type: 'select', value: 'br', options: POS.filter(p => p[0][0] === 'b') }, { id: 'size', label: 'Font size', type: 'number', value: 9, min: 5, max: 48 }, { id: 'm', label: 'Margin (mm)', type: 'number', value: 10, min: 0 }, { id: 'color', label: 'Color', type: 'color', value: '#444444' }],
  init(ctx) { const n = document.createElement('div'); n.className = 'note'; n.textContent = 'Placeholders: {n} page number, {t} total pages, {date} today, {file} file name.'; ctx.el.querySelector('#pdOpts').after(n); },
  async run(ctx) {
    const o = ctx.opts(), { rgb } = await pdfLib(), d = await openLib(ctx.bytes), font = await fontFor(d, 'Helvetica'), pages = d.getPages();
    const fill = (s, i) => safeText(font, s.replace(/\{n\}/g, i + 1).replace(/\{t\}/g, pages.length).replace(/\{date\}/g, new Date().toLocaleDateString()).replace(/\{file\}/g, stem(ctx.file.name)));
    pages.forEach((p, i) => [[o.h, o.hp], [o.f, o.fp]].forEach(([txt, pos]) => { if (!txt.trim()) return; const t = fill(txt, i), { x, y } = placeText(p, t, font, o.size, pos, o.m * MM); p.drawText(t, { x, y, size: o.size, font, color: hexRgb(o.color, rgb) }); }));
    return { bytes: await d.save() };
  } });

pdfTool({ name: 'Watermark PDF', desc: 'Stamp text like CONFIDENTIAL or DRAFT across your pages', icon: 'pdf', pop: 12, action: 'Add watermark', suffix: '-watermarked', needsJs: false,
  options: [{ id: 't', label: 'Text', type: 'text', value: 'CONFIDENTIAL', width: 200 }, { id: 'size', label: 'Font size', type: 'number', value: 60, min: 6, max: 300 }, { id: 'op', label: 'Opacity %', type: 'number', value: 20, min: 1, max: 100 }, { id: 'rot', label: 'Angle', type: 'number', value: 45, min: -180, max: 180 }, { id: 'layout', label: 'Layout', type: 'select', value: 'center', options: [['center', 'Once, centered'], ['tile', 'Tiled across the page']] }, { id: 'color', label: 'Color', type: 'color', value: '#d22d2d' }, { id: 'font', label: 'Font', type: 'select', value: 'HelveticaBold', options: [['HelveticaBold', 'Helvetica Bold'], ['Helvetica', 'Helvetica'], ['TimesRomanBold', 'Times Bold'], ['CourierBold', 'Courier Bold']] }, { id: 'r', label: 'Pages (blank = all)', type: 'text', value: '', width: 120 }],
  async run(ctx) {
    const o = ctx.opts(); if (!o.t.trim()) throw new Error('Enter watermark text');
    const { rgb, degrees } = await pdfLib(), d = await openLib(ctx.bytes), font = await fontFor(d, o.font), pages = d.getPages(), text = safeText(font, o.t);
    const idx = o.r.trim() ? [...new Set(parseRanges(o.r, pages.length))] : pages.map((_, i) => i), a = o.rot * Math.PI / 180, w = font.widthOfTextAtSize(text, o.size), h = font.heightAtSize(o.size) * 0.7;
    const stamp = (p, cx, cy) => p.drawText(text, { x: cx - (w / 2) * Math.cos(a) + (h / 2) * Math.sin(a), y: cy - (w / 2) * Math.sin(a) - (h / 2) * Math.cos(a), size: o.size, font, color: hexRgb(o.color, rgb), opacity: o.op / 100, rotate: degrees(o.rot) });
    idx.forEach(i => { const p = pages[i], { width, height } = p.getSize(); if (o.layout === 'center') stamp(p, width / 2, height / 2); else { const sx = w * 0.9 + 60, sy = o.size * 3; for (let y = sy / 2; y < height + sy; y += sy) for (let x = ((y / sy) % 2) * sx / 2; x < width + sx; x += sx) stamp(p, x, y); } });
    return { bytes: await d.save(), note: `Watermarked ${idx.length} page${idx.length === 1 ? '' : 's'}. Download started.` };
  } });

/* ---------- page geometry ---------- */
pdfTool({ name: 'Crop PDF', desc: 'Trim the margins of PDF pages', icon: 'pdf', pop: 18, action: 'Crop pages', suffix: '-cropped', thumbs: true, selHint: 'All pages are cropped unless you select some',
  options: [{ id: 't', label: 'Top (mm)', type: 'number', value: 10, min: 0, step: 'any' }, { id: 'r', label: 'Right (mm)', type: 'number', value: 10, min: 0, step: 'any' }, { id: 'b', label: 'Bottom (mm)', type: 'number', value: 10, min: 0, step: 'any' }, { id: 'l', label: 'Left (mm)', type: 'number', value: 10, min: 0, step: 'any' }],
  onOpts: ctx => ctx.selUpd(),
  onSelect(ctx) {
    const o = ctx.opts();
    ctx.el.querySelectorAll('.pg').forEach(p => {
      let ov = p.querySelector('.crop-ov'); if (!ov) { ov = document.createElement('div'); ov.className = 'crop-ov'; p.appendChild(ov); }
      const c = p.querySelector('canvas'), on = !ctx.sel.size || ctx.sel.has(+p.dataset.p);
      if (!c.width || !on) { ov.style.display = 'none'; return; }
      const k = c.clientWidth / (+c.dataset.pw || 595) * MM; // css px per mm
      Object.assign(ov.style, { display: '', left: c.offsetLeft + 'px', top: c.offsetTop + 'px', width: c.clientWidth + 'px', height: c.clientHeight + 'px', borderWidth: `${o.t * k}px ${o.r * k}px ${o.b * k}px ${o.l * k}px` });
    });
  },
  async onLoad(ctx) { for (let i = 0; i < ctx.jsDoc.numPages; i++) { const pg = await ctx.jsDoc.getPage(i + 1), c = ctx.el.querySelector(`canvas[data-p="${i}"]`); if (c) c.dataset.pw = pg.getViewport({ scale: 1 }).width; if (i > 200) break; } setTimeout(() => ctx.selUpd(), 800); },
  async run(ctx) {
    const o = ctx.opts(), d = await openLib(ctx.bytes), pages = d.getPages(), idx = targetPages(ctx, pages.length);
    for (const i of idx) {
      const p = pages[i], mb = p.getCropBox(), rot = p.getRotation().angle % 360;
      // map visual margins to page space for rotated pages
      let [t, r, b, l] = [o.t, o.r, o.b, o.l].map(v => v * MM);
      if (rot === 90) [t, r, b, l] = [l, t, r, b]; else if (rot === 180) [t, r, b, l] = [b, l, t, r]; else if (rot === 270) [t, r, b, l] = [r, b, l, t];
      const w = mb.width - l - r, h = mb.height - t - b; if (w < 10 || h < 10) throw new Error(`Margins are larger than page ${i + 1}`);
      p.setCropBox(mb.x + l, mb.y + b, w, h); p.setMediaBox(mb.x + l, mb.y + b, w, h);
    }
    return { bytes: await d.save(), note: `Cropped ${idx.length} page${idx.length === 1 ? '' : 's'}. Download started.` };
  } });

pdfTool({ name: 'Resize PDF Pages', desc: 'Scale every page to A4, Letter or another paper size', icon: 'ruler', pop: 28, action: 'Resize pages', suffix: '-resized', needsJs: false,
  options: [{ id: 'sz', label: 'Paper size', type: 'select', value: 'A4', options: Object.keys(SIZES) }, { id: 'or', label: 'Orientation', type: 'select', value: 'auto', options: [['auto', 'Match each page'], ['p', 'Portrait'], ['l', 'Landscape']] }, { id: 'm', label: 'Margin (mm)', type: 'number', value: 0, min: 0 }],
  async run(ctx) {
    const o = ctx.opts(), { PDFDocument } = await pdfLib(), src = await openLib(ctx.bytes), d = await PDFDocument.create(), m = o.m * MM;
    const embedded = await d.embedPages(src.getPages());
    src.getPages().forEach((sp, i) => {
      const e = embedded[i], rot = sp.getRotation().angle % 180 !== 0, ew = rot ? e.height : e.width, eh = rot ? e.width : e.height;
      let [pw, ph] = SIZES[o.sz]; const land = o.or === 'l' || (o.or === 'auto' && ew > eh); if (land !== pw > ph) [pw, ph] = [ph, pw];
      const s = Math.min((pw - 2 * m) / ew, (ph - 2 * m) / eh), w = ew * s, h = eh * s, page = d.addPage([pw, ph]), x = (pw - w) / 2, y = (ph - h) / 2;
      const r = sp.getRotation().angle % 360, { degrees } = window.PDFLib;
      if (!r) page.drawPage(e, { x, y, width: w, height: h });
      else if (r === 90) page.drawPage(e, { x, y: y + h, width: h, height: w, rotate: degrees(-90) });
      else if (r === 180) page.drawPage(e, { x: x + w, y: y + h, width: w, height: h, rotate: degrees(180) });
      else page.drawPage(e, { x: x + w, y, width: h, height: w, rotate: degrees(90) });
    });
    return { bytes: await d.save(), note: `Resized ${d.getPageCount()} pages to ${o.sz}. Links and form fields are not carried over. Download started.` };
  } });

pdfTool({ name: 'N-up PDF', desc: 'Print 2, 4 or more pages on each sheet', icon: 'grid', pop: 45, action: 'Create N-up PDF', suffix: '-nup', needsJs: false,
  options: [{ id: 'n', label: 'Pages per sheet', type: 'select', value: '2', options: [['2', '2 (side by side)'], ['4', '4 (2 × 2)'], ['6', '6 (2 × 3)'], ['8', '8 (2 × 4)'], ['9', '9 (3 × 3)']] }, { id: 'sz', label: 'Sheet size', type: 'select', value: 'A4', options: Object.keys(SIZES) }, { id: 'border', label: 'Draw borders', type: 'check' }],
  async run(ctx) {
    const o = ctx.opts(), { PDFDocument, rgb } = await pdfLib(), src = await openLib(ctx.bytes), d = await PDFDocument.create(), n = +o.n;
    const [cols, rows] = { 2: [2, 1], 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3] }[n];
    let [pw, ph] = SIZES[o.sz]; if (n === 2 || n === 8) [pw, ph] = [ph, pw];
    const embedded = await d.embedPages(src.getPages()), gap = 10, cw = (pw - gap * (cols + 1)) / cols, ch = (ph - gap * (rows + 1)) / rows;
    for (let i = 0; i < embedded.length; i += n) {
      const page = d.addPage([pw, ph]);
      for (let k = 0; k < n && i + k < embedded.length; k++) {
        const e = embedded[i + k], c = k % cols, r = Math.floor(k / cols), s = Math.min(cw / e.width, ch / e.height), w = e.width * s, h = e.height * s;
        const x = gap + c * (cw + gap) + (cw - w) / 2, y = ph - gap - (r + 1) * ch - r * gap + (ch - h) / 2;
        page.drawPage(e, { x, y, width: w, height: h });
        if (o.border) page.drawRectangle({ x, y, width: w, height: h, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
      }
    }
    return { bytes: await d.save(), note: `${src.getPageCount()} pages on ${d.getPageCount()} sheets. Download started.` };
  } });

/* ---------- forms, metadata, cleanup ---------- */
// Class names are mangled in the minified pdf-lib build, so detect field types with instanceof.
const fieldKind = f => { const L = window.PDFLib; for (const k of ['PDFTextField', 'PDFCheckBox', 'PDFDropdown', 'PDFOptionList', 'PDFRadioGroup', 'PDFButton', 'PDFSignature']) if (L[k] && f instanceof L[k]) return k; return 'PDFField'; };
pdfTool({ name: 'Fill PDF Form', desc: 'Type into a PDF form’s fields and save the filled copy', icon: 'doc', pop: 13, action: 'Save filled PDF', suffix: '-filled', needsJs: false,
  async onLoad(ctx) {
    const d = await openLib(ctx.bytes), form = d.getForm(), fields = form.getFields(), box = document.createElement('div'); box.id = 'ffBox'; box.className = 'stack'; box.style.marginTop = '14px';
    ctx.el.querySelector('#ffBox')?.remove();
    if (!fields.length) { box.innerHTML = '<div class="note err">This PDF has no fillable form fields.</div>'; ctx.el.querySelector('#pdInfo').after(box); return; }
    const kind = fieldKind;
    box.innerHTML = `<div class="opts" style="margin:0"><label class="check"><input type="checkbox" id="ffFlat">Flatten after filling (fields can no longer be edited)</label></div>` + fields.map((f, i) => {
      const n = U.esc(f.getName()), k = kind(f);
      try {
        if (k === 'PDFTextField') return `<label class="field"><span>${n}</span>${f.isMultiline() ? `<textarea class="inp" data-f="${i}" rows="3">${U.esc(f.getText() || '')}</textarea>` : `<input class="inp" data-f="${i}" value="${U.esc(f.getText() || '')}" ${f.getMaxLength() ? `maxlength="${f.getMaxLength()}"` : ''}>`}</label>`;
        if (k === 'PDFCheckBox') return `<label class="check"><input type="checkbox" data-f="${i}" ${f.isChecked() ? 'checked' : ''}>${n}</label>`;
        if (k === 'PDFDropdown' || k === 'PDFOptionList') return `<label class="field"><span>${n}</span><select class="inp" data-f="${i}"><option value=""></option>${f.getOptions().map(op => `<option ${f.getSelected().includes(op) ? 'selected' : ''}>${U.esc(op)}</option>`).join('')}</select></label>`;
        if (k === 'PDFRadioGroup') return `<label class="field"><span>${n}</span><select class="inp" data-f="${i}"><option value=""></option>${f.getOptions().map(op => `<option ${f.getSelected() === op ? 'selected' : ''}>${U.esc(op)}</option>`).join('')}</select></label>`;
      } catch {}
      return `<div class="note">${n}: ${k.replace('PDF', '')} (not editable here)</div>`;
    }).join('');
    ctx.el.querySelector('#pdInfo').after(box);
    ctx.note(`${fields.length} field${fields.length === 1 ? '' : 's'} found`);
  },
  async run(ctx) {
    const d = await openLib(ctx.bytes), form = d.getForm(), fields = form.getFields();
    ctx.el.querySelectorAll('#ffBox [data-f]').forEach(inp => {
      const f = fields[+inp.dataset.f], k = fieldKind(f);
      if (k === 'PDFTextField') f.setText(inp.value || undefined);
      else if (k === 'PDFCheckBox') inp.checked ? f.check() : f.uncheck();
      else if (k === 'PDFDropdown' || k === 'PDFOptionList') inp.value ? f.select(inp.value) : f.clear();
      else if (k === 'PDFRadioGroup') inp.value ? f.select(inp.value) : f.clear();
    });
    const { StandardFonts } = await pdfLib(); try { form.updateFieldAppearances(await d.embedFont(StandardFonts.Helvetica)); } catch {}
    if (ctx.el.querySelector('#ffFlat')?.checked) form.flatten();
    return { bytes: await d.save() };
  } });

pdfTool({ name: 'Flatten PDF', desc: 'Make form fields and their values part of the page', icon: 'pdf', pop: 38, action: 'Flatten', suffix: '-flattened', needsJs: false,
  async run(ctx) { const d = await openLib(ctx.bytes), form = d.getForm(), n = form.getFields().length; if (!n) return { note: 'This PDF has no form fields, so there is nothing to flatten.' }; const { StandardFonts } = await pdfLib(); try { form.updateFieldAppearances(await d.embedFont(StandardFonts.Helvetica)); } catch {} form.flatten(); return { bytes: await d.save(), note: `Flattened ${n} form field${n === 1 ? '' : 's'}. Download started.` }; } });

pdfTool({ name: 'Remove PDF Annotations', desc: 'Strip comments, highlights and other annotations', icon: 'eraser', pop: 42, action: 'Remove annotations', suffix: '-clean', needsJs: false,
  options: [{ id: 'links', label: 'Keep links', type: 'check', value: true }, { id: 'forms', label: 'Keep form fields', type: 'check', value: true }],
  async run(ctx) {
    const o = ctx.opts(), { PDFName, PDFArray, PDFDict } = await pdfLib(), d = await openLib(ctx.bytes); let removed = 0;
    for (const p of d.getPages()) {
      const arr = p.node.lookupMaybe(PDFName.of('Annots'), PDFArray); if (!arr) continue;
      const keep = [];
      for (let i = 0; i < arr.size(); i++) { const ref = arr.get(i), dict = d.context.lookup(ref, PDFDict), st = dict && dict.get(PDFName.of('Subtype')); const sub = st ? st.toString() : ''; if ((o.links && sub === '/Link') || (o.forms && sub === '/Widget')) keep.push(ref); else removed++; }
      if (keep.length) p.node.set(PDFName.of('Annots'), d.context.obj(keep)); else p.node.delete(PDFName.of('Annots'));
    }
    if (!removed) return { note: 'No annotations to remove were found.' };
    return { bytes: await d.save(), note: `Removed ${removed} annotation${removed === 1 ? '' : 's'}. Download started.` };
  } });

pdfTool({ name: 'Edit PDF Metadata', desc: 'Change or clear the title, author, subject and keywords', icon: 'doc', pop: 22, action: 'Save metadata', suffix: '', needsJs: false,
  options: [{ id: 'title', label: 'Title', type: 'text', value: '', width: 220 }, { id: 'author', label: 'Author', type: 'text', value: '', width: 180 }, { id: 'subject', label: 'Subject', type: 'text', value: '', width: 220 }, { id: 'keywords', label: 'Keywords (comma separated)', type: 'text', value: '', width: 220 }, { id: 'creator', label: 'Creator app', type: 'text', value: '', width: 160 }, { id: 'producer', label: 'Producer', type: 'text', value: '', width: 160 }, { id: 'clear', label: 'Remove all metadata', type: 'check' }],
  async onLoad(ctx) {
    const d = await openLib(ctx.bytes), set = (id, v) => { const f = ctx.el.querySelector('#o-' + id); if (f) f.value = v || ''; };
    set('title', d.getTitle()); set('author', d.getAuthor()); set('subject', d.getSubject()); set('keywords', d.getKeywords()); set('creator', d.getCreator()); set('producer', d.getProducer());
    const fmt = x => x ? x.toLocaleString() : '—';
    ctx.el.querySelector('#pdInfo').textContent = `Created: ${fmt(d.getCreationDate())} · Modified: ${fmt(d.getModificationDate())}`;
  },
  async run(ctx) {
    const o = ctx.opts(), { PDFName } = await pdfLib(), d = await openLib(ctx.bytes);
    if (o.clear) {
      const info = d.context.trailerInfo.Info; if (info) { const dict = d.context.lookup(info); if (dict && dict.dict) [...dict.dict.keys()].forEach(k => dict.delete(k)); }
      d.catalog.delete(PDFName.of('Metadata'));
      return { bytes: await d.save({ updateFieldAppearances: false }), name: stem(ctx.file.name) + '-no-metadata.pdf', note: 'All document metadata removed. Download started.' };
    }
    d.setTitle(o.title); d.setAuthor(o.author); d.setSubject(o.subject); d.setKeywords(o.keywords.split(',').map(s => s.trim()).filter(Boolean)); d.setCreator(o.creator); d.setProducer(o.producer); d.setModificationDate(new Date());
    return { bytes: await d.save(), name: ctx.file.name };
  } });

pdfTool({ name: 'PDF Info', desc: 'Pages, page sizes, PDF version, fonts, metadata and more', icon: 'doc', pop: 15, action: 'Show details',
  async onLoad(ctx) { ctx.el.querySelector('#pdGo').click(); },
  async run(ctx) {
    const doc = ctx.jsDoc, meta = await doc.getMetadata().catch(() => ({ info: {} })), info = meta.info || {};
    const sizes = {}; const fonts = new Set(); let textPages = 0;
    for (let i = 1; i <= Math.min(doc.numPages, 300); i++) {
      const p = await doc.getPage(i), vp = p.getViewport({ scale: 1 }), mm = [vp.width / MM, vp.height / MM].map(x => Math.round(x));
      const name = Object.entries(SIZES).find(([, [w, h]]) => (Math.abs(w - vp.width) < 3 && Math.abs(h - vp.height) < 3) || (Math.abs(h - vp.width) < 3 && Math.abs(w - vp.height) < 3));
      const k = `${mm[0]} × ${mm[1]} mm${name ? ` (${name[0]}${vp.width > vp.height ? ', landscape' : ''})` : ''}`; sizes[k] = (sizes[k] || []).concat(i);
      if (i <= 30) { const tc = await p.getTextContent(); if (tc.items.some(t => t.str && t.str.trim())) textPages++; Object.values(tc.styles || {}).forEach(s => s.fontFamily && fonts.add(s.fontFamily)); }
    }
    const outline = await doc.getOutline().catch(() => null), att = await doc.getAttachments().catch(() => null), perms = await doc.getPermissions().catch(() => null);
    const pd = s => { if (!s) return '—'; const m = String(s).match(/D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?/); return m ? `${m[1]}-${m[2] || '01'}-${m[3] || '01'} ${m[4] || '00'}:${m[5] || '00'}` : s; };
    return { html: U.kv([['File', ctx.file.name], ['File size', U.fmtBytes(ctx.bytes.length)], ['Pages', String(doc.numPages)], ['PDF version', info.PDFFormatVersion || '—'], ...Object.entries(sizes).map(([k, v]) => [`Page size`, `${k} · ${v.length === doc.numPages ? 'all pages' : 'pages ' + rangeStr(v.map(x => x - 1))}`]),
      ['Title', info.Title || '—'], ['Author', info.Author || '—'], ['Subject', info.Subject || '—'], ['Keywords', info.Keywords || '—'], ['Creator', info.Creator || '—'], ['Producer', info.Producer || '—'], ['Created', pd(info.CreationDate)], ['Modified', pd(info.ModDate)],
      ['Has form fields', info.IsAcroFormPresent ? 'Yes' : 'No'], ['Bookmarks', outline ? String(outline.length) + ' top-level' : 'None'], ['Attachments', att ? Object.keys(att).length + ' file(s)' : 'None'], ['Restrictions', perms ? 'Yes (some actions are restricted by the author)' : 'None'], ['Contains text', textPages ? `Yes (on ${textPages} of the first ${Math.min(30, doc.numPages)} pages)` : 'No selectable text found (may be scanned)'], ['Fonts (first 30 pages)', fonts.size ? [...fonts].join(', ') : '—']]), note: '' };
  } });

T({ name: 'PDF Page Counter', desc: 'Count pages in many PDFs at once', icon: 'hash', pop: 48,
  render(el) {
    el.innerHTML = `<div id="pcIn"></div><div id="pcO" style="margin-top:12px"></div>`;
    const rows = [];
    const draw = () => { el.querySelector('#pcO').innerHTML = rows.length ? U.table(['File', 'Pages', 'Size'], rows.map(r => [r.name, r.pages, r.size])) + `<div class="big-out" style="font-size:24px;margin-top:10px">${rows.reduce((a, r) => a + (typeof r.pages === 'number' ? r.pages : 0), 0)} pages in ${rows.length} file${rows.length === 1 ? '' : 's'}</div>` : ''; };
    dropZone(el.querySelector('#pcIn'), { multiple: true, onFiles: async fs => { for (const f of fs) { const r = { name: f.name, pages: '…', size: U.fmtBytes(f.size) }; rows.push(r); draw(); try { const d = await openJs(await U.readFile(f, 'buffer')); r.pages = d.numPages; closeJs(d); } catch (e) { r.pages = e.message; } draw(); } } });
  } });

/* ---------- sign / add text ---------- */
function placer(el, { onApply, kind }) {
  el.innerHTML = `<div id="plIn"></div><div id="plTools" style="display:none"><div class="opts" style="margin-top:14px" id="plOpts"></div>
    <div class="row" style="margin-bottom:8px"><button class="btn sm" id="plPrev">◀ Prev</button><span class="note" id="plPg" style="margin:0"></span><button class="btn sm" id="plNext">Next ▶</button><button class="btn sm" id="plUndo">Undo last</button><span class="note" style="margin:0">Click on the page to place it.</span></div>
    <div id="plWrap" style="position:relative;display:inline-block;max-width:100%;border:var(--bw) solid var(--ink);cursor:crosshair;background:#fff"><canvas id="plCv" style="display:block;max-width:100%"></canvas><div id="plOv" style="position:absolute;inset:0;pointer-events:none"></div></div>
    <div class="row" style="margin-top:14px"><button class="btn primary" id="plGo">Save PDF</button><span class="note" id="plN" style="margin:0"></span></div></div>`;
  const $ = s => el.querySelector(s); const st = { file: null, bytes: null, doc: null, page: 0, vp: null, items: [] };
  const draw = async () => {
    const p = await st.doc.getPage(st.page + 1), w = Math.min(820, el.clientWidth - 10), vp0 = p.getViewport({ scale: 1 }), scale = w / vp0.width;
    st.vp = p.getViewport({ scale: scale * (window.devicePixelRatio || 1) }); st.css = p.getViewport({ scale });
    const cv = $('#plCv'); cv.width = st.vp.width; cv.height = st.vp.height; cv.style.width = st.css.width + 'px';
    await p.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: st.vp }).promise;
    $('#plPg').textContent = `Page ${st.page + 1} of ${st.doc.numPages}`; overlay();
  };
  const overlay = () => { $('#plOv').innerHTML = st.items.filter(i => i.page === st.page).map(i => { const [x1, y1] = st.css.convertToViewportPoint(i.x, i.y + i.h), [x2, y2] = st.css.convertToViewportPoint(i.x + i.w, i.y); return `<div style="position:absolute;left:${Math.min(x1, x2)}px;top:${Math.min(y1, y2)}px;width:${Math.abs(x2 - x1)}px;height:${Math.abs(y2 - y1)}px;outline:1px dashed #3a7bd5">${i.preview}</div>`; }).join(''); };
  dropZone($('#plIn'), { onFiles: async fs => { try { st.file = fs[0]; st.bytes = await U.readFile(st.file, 'buffer'); st.doc = await openJs(st.bytes); st.page = 0; st.items = []; $('#plIn .drop').firstChild.textContent = `${st.file.name} · ${st.doc.numPages} pages (click to change)`; $('#plTools').style.display = ''; await draw(); } catch (e) { $('#plIn').insertAdjacentHTML('beforeend', `<div class="note err">${U.esc(e.message)}</div>`); } } });
  $('#plPrev').onclick = () => { if (st.page > 0) { st.page--; draw(); } };
  $('#plNext').onclick = () => { if (st.page < st.doc.numPages - 1) { st.page++; draw(); } };
  $('#plUndo').onclick = () => { st.items.pop(); overlay(); };
  $('#plWrap').onclick = async e => {
    if (!st.css) return; // page not rendered yet
    const r = $('#plCv').getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
    const item = await kind.make(st); if (!item) return;
    const [px, py] = st.css.convertToPdfPoint(cx, cy);
    st.items.push(Object.assign(item, { page: st.page, x: px - item.w / 2, y: py - item.h / 2 })); overlay();
  };
  $('#plGo').onclick = async () => {
    const n = $('#plN'); if (!st.items.length) { n.className = 'note err'; n.textContent = 'Click on the page to place something first'; return; }
    try { const d = await openLib(st.bytes); await onApply(d, st.items); const out = await d.save(); savePdf(out, stem(st.file.name) + (kind.suffix || '-edited') + '.pdf'); n.className = 'note'; n.textContent = `Saved with ${st.items.length} item${st.items.length === 1 ? '' : 's'} · ${U.fmtBytes(out.length)}`; }
    catch (e) { n.className = 'note err'; n.textContent = e.message; }
  };
  return { $, st };
}
T({ name: 'Sign PDF', desc: 'Draw, type or upload a signature and place it on a PDF', icon: 'doc', pop: 14,
  render(el) {
    let sigUrl = null, sigW = 0, sigH = 0;
    const { $ } = placer(el, { kind: { suffix: '-signed', make: async () => { if (!sigUrl) { alert('Create a signature first'); return null; } const w = +$('#sgW').value, h = w * sigH / sigW; return { w, h, data: sigUrl, preview: `<img src="${sigUrl}" style="width:100%;height:100%">` }; } },
      onApply: async (d, items) => { const cache = {}; for (const it of items) { const img = cache[it.data] = cache[it.data] || await d.embedPng(U.unb64(it.data.split(',')[1])); d.getPage(it.page).drawImage(img, { x: it.x, y: it.y, width: it.w, height: it.h }); } } });
    $('#plOpts').innerHTML = `<label class="field"><span>SIGNATURE</span><select class="inp" id="sgM"><option value="draw">Draw</option><option value="type">Type</option><option value="img">Upload image</option></select></label><label class="field"><span>WIDTH ON PAGE (PT)</span><input class="inp" type="number" id="sgW" value="160" min="20" max="600" style="width:90px"></label><label class="field"><span>INK</span><input type="color" id="sgC" value="#1a2b8c"></label>
      <div id="sgPad" style="flex-basis:100%"></div>`;
    const pad = $('#sgPad');
    const trim = cv => { const cx = cv.getContext('2d'), d = cx.getImageData(0, 0, cv.width, cv.height).data; let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 10) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } if (x1 < x0) return null; const o = document.createElement('canvas'); o.width = x1 - x0 + 8; o.height = y1 - y0 + 8; o.getContext('2d').drawImage(cv, x0 - 4, y0 - 4, o.width, o.height, 0, 0, o.width, o.height); return o; };
    const setSig = cv => { const t = cv && trim(cv); if (!t) { sigUrl = null; return; } sigUrl = t.toDataURL('image/png'); sigW = t.width; sigH = t.height; };
    const mode = () => {
      const m = $('#sgM').value;
      if (m === 'draw') {
        pad.innerHTML = `<canvas id="sgCv" width="500" height="160" style="border:2px dashed var(--ink-3);border-radius:var(--r);background:#fff;touch-action:none;max-width:100%"></canvas><div><button class="btn sm" id="sgClr">Clear</button></div>`;
        const cv = $('#sgCv'), cx = cv.getContext('2d'); let down = false;
        const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
        cv.onpointerdown = e => { down = true; cv.setPointerCapture(e.pointerId); cx.beginPath(); cx.moveTo(...pt(e)); cx.lineWidth = 3; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = $('#sgC').value; };
        cv.onpointermove = e => { if (down) { cx.lineTo(...pt(e)); cx.stroke(); } };
        cv.onpointerup = () => { down = false; setSig(cv); };
        $('#sgClr').onclick = () => { cx.clearRect(0, 0, cv.width, cv.height); sigUrl = null; };
      } else if (m === 'type') {
        pad.innerHTML = `<input class="inp" id="sgT" value="Your Name" style="width:260px;font-size:18px"><canvas id="sgTc" width="600" height="140" style="display:block;margin-top:8px;background:#fff;border-radius:var(--r);max-width:100%"></canvas>`;
        const upd = () => { const cv = $('#sgTc'), cx = cv.getContext('2d'); cx.clearRect(0, 0, 600, 140); cx.fillStyle = $('#sgC').value; cx.font = 'italic 64px "Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive'; cx.textBaseline = 'middle'; cx.fillText($('#sgT').value, 12, 70); setSig(cv); };
        $('#sgT').oninput = upd; upd();
      } else {
        pad.innerHTML = `<label class="btn">Choose image<input type="file" id="sgI" hidden accept="image/*"></label><span class="note">A PNG with a transparent background looks best.</span><div id="sgPrev"></div>`;
        $('#sgI').onchange = async e => { const f = e.target.files[0]; if (!f) return; const bmp = await createImageBitmap(f), cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0); setSig(cv); $('#sgPrev').innerHTML = sigUrl ? `<img src="${sigUrl}" style="max-height:80px;background:#fff">` : ''; };
      }
    };
    $('#sgM').onchange = mode; $('#sgC').oninput = () => { if ($('#sgM').value === 'type') $('#sgT').oninput(); };
    mode();
  } });

T({ name: 'Add Text to PDF', desc: 'Click anywhere on a page to type text onto it', icon: 'text', pop: 16,
  render(el) {
    const { $ } = placer(el, { kind: { suffix: '-text', make: async () => {
      const t = $('#atT').value; if (!t.trim()) { alert('Type some text first'); return null; }
      const { StandardFonts } = await pdfLib(), fd = await (await pdfLib()).PDFDocument.create(), font = await fd.embedFont(StandardFonts[$('#atF').value]), size = +$('#atS').value;
      const lines = safeText(font, t).split('\n'), w = Math.max(...lines.map(l => font.widthOfTextAtSize(l, size))), h = size * 1.2 * lines.length;
      return { w, h, lines, size, font: $('#atF').value, color: $('#atC').value, preview: `<div style="font:${size * 0}px sans-serif"></div>` + `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;overflow:visible"><text font-family="${$('#atF').value.startsWith('Times') ? 'serif' : $('#atF').value.startsWith('Courier') ? 'monospace' : 'Helvetica, Arial, sans-serif'}" font-weight="${/Bold/.test($('#atF').value) ? 700 : 400}" font-size="${size}" fill="${$('#atC').value}">${lines.map((l, i) => `<tspan x="0" y="${size * (i + 0.85) * 1.2}">${U.esc(l)}</tspan>`).join('')}</text></svg>` };
    } },
      onApply: async (d, items) => { const { rgb, StandardFonts } = await pdfLib(), fonts = {}; for (const it of items) { const f = fonts[it.font] = fonts[it.font] || await d.embedFont(StandardFonts[it.font]); it.lines.forEach((l, i) => d.getPage(it.page).drawText(l, { x: it.x, y: it.y + it.h - it.size * (i + 0.85) * 1.2, size: it.size, font: f, color: hexRgb(it.color, rgb) })); } } });
    $('#plOpts').innerHTML = `<label class="field wide"><span>TEXT</span><textarea class="inp" id="atT" rows="2" style="width:280px">Approved</textarea></label><label class="field"><span>FONT</span><select class="inp" id="atF"><option value="Helvetica">Helvetica</option><option value="HelveticaBold">Helvetica Bold</option><option value="TimesRoman">Times</option><option value="Courier">Courier</option></select></label><label class="field"><span>SIZE</span><input class="inp" type="number" id="atS" value="14" min="4" max="200" style="width:70px"></label><label class="field"><span>COLOR</span><input type="color" id="atC" value="#000000"></label>`;
  } });
Object.assign(TB.pdf, { stem, savePdf, rangeStr, MM, SIZES, hexRgb, renderThumbs, targetPages, placeText, fontFor, safeText, POS, placer });
})();
