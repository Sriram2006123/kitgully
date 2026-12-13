/* AI Background Remover, Application Form Assistant, Workflow Builder. */
'use strict';
(function () {
const I = TB.img, P = TB.pdf;
const store = { get: (k, d) => TB.store.get(k, d), set: (k, v) => TB.store.set(k, v) }; // app.js loads later
const here = new URL('.', (document.currentScript && document.currentScript.src) || document.baseURI).href;
const stem = n => n.replace(/\.[^.]+$/, '');
const bytesOf = async b => new Uint8Array(await b.arrayBuffer());
const opt = (list, v) => list.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('');
/* sites count 1 KB as 1000 or 1024 bytes; these limits satisfy both */
const maxBytes = kb => kb * 1000, minBytes = kb => kb * 1024;

/* ======================== AI background remover ======================== */
let worker = null, jobId = 0, onNote = () => {};
const jobs = new Map();
function ask(key, w, h, pixels) {
  if (!worker) {
    worker = new Worker(here + 'bg-worker.js');
    worker.onmessage = ({ data }) => { if (data.note) return onNote(data.note); const j = jobs.get(data.id); jobs.delete(data.id); data.error ? j.rej(new Error(data.error)) : j.res(data.mask); };
    worker.onerror = () => { worker = null; jobs.forEach(j => j.rej(new Error('The AI model stopped, probably because the device ran out of memory. Try the faster model.'))); jobs.clear(); };
  }
  return new Promise((res, rej) => { const id = ++jobId; jobs.set(id, { res, rej }); worker.postMessage({ id, key, w, h, pixels }, [pixels.buffer]); });
}
/* canvas in, the same picture with a see-through background out */
async function cutOut(c, key = 'best', note = () => {}) {
  onNote = note;
  let w = 1024, h = 1024;
  if (key === 'fast') { const k = 512 / Math.min(c.width, c.height), side = v => Math.min(1536, Math.max(32, Math.round(v * k / 32) * 32)); w = side(c.width); h = side(c.height); }
  const mask = await ask(key, w, h, I.ctx2(I.flatten(I.resize(c, w, h))).getImageData(0, 0, w, h).data);
  const m = I.canvas(w, h), id = new ImageData(w, h);
  for (let i = 0; i < mask.length; i++) id.data[i * 4 + 3] = mask[i];
  m.getContext('2d').putImageData(id, 0, 0);
  const o = I.clone(c), x = o.getContext('2d');
  x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, o.width, o.height);
  return o;
}
let bgApi = null;
const cuts = new WeakMap();
TB.imgTool({ name: 'AI Background Remover', desc: 'Cut out people, pets and products automatically, then keep it transparent or add a new background', icon: 'eraser', pop: 1, tags: ['IMAGE', 'AI'], suffix: '-no-background', zipName: 'no-background', fmts: ['png', 'webp', 'jpg'], defFmt: 'png',
  options: [
    { id: 'm', label: 'AI model', type: 'select', value: 'best', options: [['best', 'Best quality, any subject (44 MB)'], ['fast', 'Faster, people only (26 MB)']] },
    { id: 'b', label: 'New background', type: 'select', value: 'none', options: [['none', 'Transparent'], ['col', 'Plain colour'], ['blur', 'Blurred original']] },
    { id: 'col', label: 'Colour', type: 'color', value: '#ffffff', show: v => v.b === 'col' },
  ],
  setup(api) { bgApi = api; api.$('#imIn').insertAdjacentHTML('afterend', '<p class="note">Your photo is never uploaded. The first time, the AI model is downloaded to this browser, so use Wi-Fi if your data is limited.</p>'); },
  async process(c, v, it) {
    const done = cuts.get(it) || {}; cuts.set(it, done);
    done[v.m] = done[v.m] || cutOut(c, v.m, m => bgApi && bgApi.note(m)).catch(e => { delete done[v.m]; throw e; });
    const cut = await done[v.m];
    if (v.b === 'none') return I.clone(cut);
    const o = v.b === 'blur' ? I.blurCanvas(I.clone(c), Math.max(c.width, c.height) / 60) : I.canvas(c.width, c.height), x = o.getContext('2d');
    if (v.b === 'col') { x.fillStyle = v.col; x.fillRect(0, 0, o.width, o.height); }
    x.drawImage(cut, 0, 0); return o;
  } });

/* ======================== Application form assistant ======================== */
const KINDS = {
  photo: ['Photo', /photo(?:graph)?s?|passport[- ]size/], sign: ['Signature', /signatures?/], thumb: ['Thumb impression', /thumb(?: ?impression| ?print)?|finger ?print/],
  decl: ['Handwritten declaration', /declaration/], doc: ['Document', /documents?|certificates?|mark ?sheets?|id proof|aadhaar|resume|cv\b|transcripts?/],
};
const ANY = new RegExp(Object.values(KINDS).map(k => k[1].source).join('|'), 'gi');
/* reads the limits in one item's text, e.g. "Photo: JPG, 20 KB to 50 KB, 200 x 230 pixels" */
function readSpec(t) {
  const r = {}, N = '(\\d+(?:\\.\\d+)?)', kb = (n, u) => Math.round(n * (/^m/i.test(u) ? 1000 : 1) * 10) / 10;
  let m = new RegExp(`${N}\\s*(kb|mb)?\\s*(?:-|–|—|to|and|&)\\s*${N}\\s*(kb|mb)`, 'i').exec(t);
  if (m) { r.min = kb(m[1], m[2] || m[4]); r.max = kb(m[3], m[4]); }
  else {
    const low = '(?:min(?:imum)?|at least|more than|greater than|larger than|above)';
    for (const a of t.matchAll(new RegExp(`(\\b(?:not?|never)\\s+(?:be\\s+)?)?(\\b${low}\\b[^\\d]{0,24})?${N}\\s*(kb|mb)(\\s*(?:min(?:imum)?\\b|or more))?`, 'gi'))) r[(a[2] && !a[1]) || a[5] ? 'min' : 'max'] = kb(a[3], a[4]);
  }
  const dpi = /(\d{2,3})\s*dpi/i.exec(t); if (dpi) r.dpi = +dpi[1];
  const un = '(px|pixels?|cms?|mm)?';
  const d = new RegExp(`${N}\\s*${un}\\s*(?:\\([a-z]+\\)\\s*)?(?:x|×|\\*|by)\\s*${N}\\s*${un}`, 'i').exec(t) || /width\D{0,12}(\d+)\s*(px|pixels?|cms?|mm)?.{0,20}?height\D{0,12}(\d+)\s*(px|pixels?|cms?|mm)?/i.exec(t);
  if (d) {
    const u = (d[4] || d[2] || 'px').toLowerCase(); let k = 1;
    if (u[0] === 'c' || u === 'mm') { r.dpi = r.dpi || 200; k = r.dpi / (u === 'mm' ? 25.4 : 2.54); }
    r.w = Math.round(d[1] * k); r.h = Math.round(d[3] * k);
  }
  r.pdf = /pdf/i.test(t);
  if (/jpe?g/i.test(t)) r.fmt = 'jpg'; else if (/png/i.test(t)) r.fmt = 'png'; else if (r.pdf) r.fmt = 'pdf';
  if (!r.pdf) delete r.pdf;
  return r;
}
function readForm(text) {
  const found = {}; let cur = [];
  const kindOf = w => Object.keys(KINDS).find(k => new RegExp('^(?:' + KINDS[k][1].source + ')$', 'i').test(w));
  for (const line of text.split(/\n+|;|\.(?!\d)/)) {
    /* cut the line at each item name, so "Photo 20-50 KB, signature 10-20 KB" gives two items.
       Names with nothing between them ("photo and signature under 50 KB") share the limits that follow. */
    const marks = [...line.matchAll(ANY)];
    const parts = marks.length ? marks.map((m, i) => [kindOf(m[0]), line.slice(i ? m.index : 0, marks[i + 1] ? marks[i + 1].index : undefined)]) : [[null, line]];
    let open = false;
    for (const [k, t] of parts) {
      if (k) { if (!open) cur = []; cur.push(k); }
      const s = readSpec(t); open = !!k && !Object.keys(s).length;
      for (const c of cur) found[c] = Object.assign(found[c] || {}, s);
    }
  }
  return Object.entries(found).filter(([, s]) => Object.keys(s).length).map(([k, s]) => {
    const fmt = k === 'doc' ? (s.pdf || !s.fmt ? 'pdf' : s.fmt) : s.fmt === 'pdf' || !s.fmt ? 'jpg' : s.fmt, pic = fmt !== 'pdf';
    return { name: KINDS[k][0], kind: k, fmt, min: s.min || 0, max: s.max || 0, w: pic && s.w || 0, h: pic && s.h || 0, dpi: s.dpi || 0 };
  });
}
/* JPEG comments are invisible, so they can lift a file that is under a form's minimum size */
function padJpg(u, size) {
  const add = []; let left = size - u.length; if (left <= 0) return u;
  while (left > 0) {
    const seg = new Uint8Array(Math.min(65535, Math.max(4, left)) + 2 - 2), n = seg.length - 2;
    seg.fill(32); seg[0] = 0xFF; seg[1] = 0xFE; seg[2] = n >> 8; seg[3] = n & 255; add.push(seg); left -= seg.length;
  }
  const o = new Uint8Array(u.length + add.reduce((a, s) => a + s.length, 0)); let p = 2;
  o.set(u.subarray(0, 2)); for (const s of add) { o.set(s, p); p += s.length; } o.set(u.subarray(2), p); return o;
}
async function imagesToPdf(list) {
  const { PDFDocument } = await P.pdfLib(), d = await PDFDocument.create();
  for (const { jpg, w, h } of list) {
    const a4 = w > h ? [841.89, 595.28] : [595.28, 841.89], k = Math.min(a4[0] / w, a4[1] / h);
    d.addPage([w * k, h * k]).drawImage(await d.embedJpg(jpg), { x: 0, y: 0, width: w * k, height: h * k });
  }
  return d.save();
}
const isPdf = f => /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
/* makes one upload match one requirement; returns { data, ext, info, notes, bad } */
async function fitForm(r, files, note) {
  const notes = [], max = r.max ? maxBytes(r.max) : Infinity, min = r.min ? minBytes(r.min) : 0;
  const result = (data, ext, info) => ({ data, ext, info, notes, bad: data.length > max || data.length < min });
  if (r.fmt === 'pdf') {
    let data;
    if (files.some(isPdf)) {
      if (files.length > 1) throw new Error('Choose one PDF, or several photos of the pages');
      data = await U.readFile(files[0], 'buffer'); await P.openLib(data);
    } else {
      const list = [];
      for (const f of files) { const { canvas: c } = await I.loadFile(f), k = Math.min(1, 2400 / Math.max(c.width, c.height)), s = I.resize(c, c.width * k, c.height * k); list.push({ jpg: await bytesOf(await I.encode(s, 'jpg', { q: 88 })), w: s.width, h: s.height }); }
      data = await imagesToPdf(list);
    }
    if (r.max) { const o = await P.toSize(data, max, { note }); data = o.bytes; if (o.how === 'scan' && files.some(isPdf)) notes.push(P.HOW.scan); }
    if (data.length < min) notes.push(`This is under the ${r.min} KB minimum. Scan the page at a higher quality.`);
    return result(data, 'pdf', 'PDF');
  }
  if (isPdf(files[0])) throw new Error('This item needs a picture, not a PDF');
  const src = (await I.loadFile(files[0])).canvas; let c = src, data;
  if (r.w && r.h) {
    c = I.fitInto(src, r.w, r.h, r.kind === 'photo' ? 'cover' : 'contain', '#ffffff');
    if (src.width < r.w || src.height < r.h) notes.push('The original is smaller than the size asked for, so it may look soft.');
  }
  if (r.fmt === 'png') {
    data = await bytesOf(await I.encode(c, 'png')); if (data.length > max) data = await bytesOf(await I.encode(c, 'png8', { colors: 64 }));
    if (data.length > max) throw new Error(`Could not get this PNG under ${r.max} KB. Choose JPG if the form allows it.`);
  } else {
    /* 64 bytes are kept free for the DPI tag */
    const best = max === Infinity ? { canvas: c, blob: await I.encode(c, 'jpg', { q: 92 }) } : await I.toSize(c, max - 64, 'jpg', { keepSize: !!(r.w && r.h) });
    if (!best) throw new Error(`Could not get this picture under ${r.max} KB${r.w && r.h ? ` at ${r.w} × ${r.h} pixels` : ''}`);
    c = best.canvas; data = await bytesOf(best.blob);
  }
  if (r.dpi) data = I.setDpi(data, r.dpi);
  if (data.length < min) {
    if (r.fmt === 'jpg') { data = padJpg(data, min); notes.push(`The picture was already at its best quality, so blank data was added to reach ${r.min} KB.`); }
    else notes.push(`This is under the ${r.min} KB minimum.`);
  }
  return result(data, r.fmt, `${c.width} × ${c.height} px`);
}
TB.form = { read: readForm, fit: fitForm };

const WHO = [['name', 'Full name'], ['father', "Father's name"], ['mother', "Mother's name"], ['dob', 'Date of birth', 'date'], ['mobile', 'Mobile number', 'tel'], ['email', 'Email', 'email'], ['addr', 'Address'], ['pin', 'PIN / ZIP code']];
TB.add({ name: 'Application Form Assistant', desc: 'Paste a form’s upload rules and get your photo, signature and documents in the right size', cat: 'student', icon: 'briefcase', pop: 1, tags: ['FORM', 'PHOTO', 'PDF', 'EXAM'],
  render(el) {
    const kept = store.get('form-details', null), me = kept && typeof kept === 'object' ? kept : {};
    el.innerHTML = `<h2 class="as-h">1. What does the form ask for?</h2>
      <label class="field full"><span>Copy the upload instructions from the form and paste them here</span><textarea class="inp as-txt" id="faT" rows="4" placeholder="Example: Photograph in JPG, 20 KB to 50 KB, 200 x 230 pixels. Signature in JPG, 10 KB to 20 KB, 140 x 60 pixels."></textarea></label>
      <div class="row as-gap"><button class="btn primary" id="faR">Read the rules</button><span class="note" id="faN" role="status"></span></div>
      <h2 class="as-h">2. Add your files</h2><p class="note">Check these limits against the form, then choose each file. Leave a box empty if the form gives no limit.</p><div id="faL"></div>
      <div class="row as-gap"><label class="field"><span>Add an item</span><select class="inp" id="faK">${opt(Object.entries(KINDS).map(([k, v]) => [k, v[0]]), 'doc')}</select></label><button class="btn" id="faAdd">Add</button><button class="btn primary" id="faZ" disabled>Download all (.zip)</button></div>
      <h2 class="as-h">3. Details to copy</h2><p class="note">Type them once, then copy each one into the form.</p>
      <div class="as-who">${WHO.map(([k, l, t]) => `<div class="as-row"><label class="field"><span>${l}</span><input class="inp" data-me="${k}" type="${t || 'text'}" autocomplete="off" value="${U.esc(me[k] || '')}"></label>${k === 'dob' ? '<button class="btn" data-cp="dob" data-f="/">Copy DD/MM/YYYY</button><button class="btn" data-cp="dob" data-f="-">Copy DD-MM-YYYY</button>' : `<button class="btn" data-cp="${k}" aria-label="Copy ${l}">Copy</button>`}</div>`).join('')}</div>
      <label class="check"><input type="checkbox" id="faCaps"> Copy names and address in CAPITAL LETTERS</label>
      <label class="check"><input type="checkbox" id="faKeep" ${kept ? 'checked' : ''}> Remember these details in this browser (not on a shared computer)</label>`;
    const $ = s => el.querySelector(s);
    const mk = (kind, o) => Object.assign({ name: KINDS[kind][0], kind, fmt: kind === 'doc' ? 'pdf' : 'jpg', min: 0, max: 0, w: 0, h: 0, dpi: 0 }, o);
    let items = [mk('photo', { max: 50 }), mk('sign', { max: 20 })], timer;
    const say = (m, err) => { $('#faN').className = 'note' + (err ? ' err' : ''); $('#faN').textContent = m; };
    const free = () => items.forEach(r => r.url && URL.revokeObjectURL(r.url));
    const result = r => r.busy ? `<p class="note">${U.esc(r.busy)}</p>` : r.err ? `<p class="note err">${U.esc(r.err)}</p>` : !r.out ? '' : `<div class="as-out">${r.url ? `<img src="${r.url}" alt="Preview of ${U.esc(r.name)}">` : ''}<div><b class="${r.out.bad ? 'err' : 'as-ok'}">${r.out.bad ? 'Does not match yet' : r.min || r.max || r.w ? 'Matches these limits' : 'Ready'}</b><br>${r.out.info} · ${U.fmtBytes(r.out.data.length)}${r.out.notes.map(n => `<br>${U.esc(n)}`).join('')}</div><button class="btn" data-dl>Download</button></div>`;
    const draw = () => {
      $('#faL').innerHTML = items.map((r, i) => `<section class="as-item" data-i="${i}"><div class="as-top"><input class="inp as-name" data-k="name" aria-label="Item name" value="${U.esc(r.name)}"><button class="btn sm" data-rm aria-label="Remove ${U.esc(r.name)}">Remove</button></div>
        <div class="row"><label class="field"><span>File type</span><select class="inp" data-k="fmt">${opt([['jpg', 'JPG'], ['png', 'PNG'], ['pdf', 'PDF']], r.fmt)}</select></label>${[['min', 'Min KB'], ['max', 'Max KB'], ['w', 'Width px'], ['h', 'Height px']].filter(([k]) => r.fmt !== 'pdf' || k[0] === 'm').map(([k, l]) => `<label class="field"><span>${l}</span><input class="inp as-n" type="number" min="0" data-k="${k}" value="${r[k] || ''}"></label>`).join('')}
        <label class="btn primary as-pick">${r.files ? 'Change file' : 'Choose file'}<input type="file" ${r.fmt === 'pdf' ? 'multiple accept="application/pdf,.pdf,image/*"' : 'accept="image/*"'} aria-label="Choose file for ${U.esc(r.name)}"></label></div><div class="as-res" role="status">${result(r)}</div></section>`).join('');
      $('#faZ').disabled = !items.some(r => r.out);
    };
    const show = r => { const i = items.indexOf(r), box = i >= 0 && $(`[data-i="${i}"] .as-res`); if (box) box.innerHTML = result(r); $('#faZ').disabled = !items.some(x => x.out); };
    async function fit(r) {
      if (!r.files) return;
      const my = r.run = (r.run || 0) + 1; r.err = ''; r.out = null; r.busy = 'Working…'; show(r);
      try {
        if (r.min && r.max && r.min > r.max) throw new Error('The minimum size is bigger than the maximum');
        const out = await fitForm(r, r.files, m => { if (r.run === my) { r.busy = m; show(r); } }); if (r.run !== my) return;
        if (r.url) URL.revokeObjectURL(r.url);
        r.url = out.ext === 'pdf' ? '' : URL.createObjectURL(new Blob([out.data], { type: out.ext === 'png' ? 'image/png' : 'image/jpeg' })); r.out = out;
      } catch (e) { if (r.run !== my) return; r.err = e.message; }
      r.busy = ''; show(r);
    }
    const file = r => (TB.slugify(r.name) || 'file') + '.' + r.out.ext, at = e => items[+e.target.closest('[data-i]').dataset.i];
    draw();
    $('#faR').onclick = () => {
      const got = readForm($('#faT').value);
      if (!got.length) return say('No limits found. Paste the part that mentions the photo, signature or document with a size such as 50 KB, or fill in the boxes below.', true);
      free(); items = got.map(r => mk(r.kind, r)); draw(); say(`Found ${got.length} item${got.length === 1 ? '' : 's'}. Check them against the form.`);
    };
    $('#faAdd').onclick = () => { items.push(mk($('#faK').value)); draw(); };
    $('#faL').addEventListener('input', e => {
      const k = e.target.dataset.k; if (!k || k === 'fmt') return; const r = at(e);
      if (k === 'name') { r.name = e.target.value; return; }
      r[k] = Math.max(0, +e.target.value || 0); clearTimeout(timer); timer = setTimeout(() => fit(r), 500);
    });
    $('#faL').addEventListener('change', e => {
      const r = at(e);
      if (e.target.dataset.k === 'fmt') { r.fmt = e.target.value; draw(); fit(r); }
      if (e.target.type === 'file' && e.target.files.length) { r.files = [...e.target.files]; draw(); fit(r); }
    });
    $('#faL').addEventListener('click', e => {
      if (e.target.matches('[data-dl]')) { const r = at(e); U.download(file(r), new Blob([r.out.data])); }
      if (e.target.matches('[data-rm]')) { const r = at(e); if (r.url) URL.revokeObjectURL(r.url); items.splice(items.indexOf(r), 1); draw(); }
    });
    $('#faZ').onclick = () => {
      const used = new Set();
      U.download('form-uploads.zip', U.zip(items.filter(r => r.out).map(r => { let n = file(r), j = 2; while (used.has(n)) n = file(r).replace(/(\.\w+)$/, `-${j++}$1`); used.add(n); return { name: n, data: r.out.data }; })));
    };
    const keep = () => { if ($('#faKeep').checked) store.set('form-details', me); else try { localStorage.removeItem('tb-form-details'); } catch {} };
    $('.as-who').addEventListener('input', e => { if (e.target.dataset.me) { me[e.target.dataset.me] = e.target.value; keep(); } });
    $('#faKeep').onchange = keep;
    $('.as-who').addEventListener('click', e => {
      const k = e.target.dataset.cp; if (!k) return;
      let v = (me[k] || '').trim(); if (!v) return toast('Type it first');
      if (k === 'dob') v = v.split('-').reverse().join(e.target.dataset.f); else if ($('#faCaps').checked && /name|father|mother|addr/.test(k)) v = v.toUpperCase();
      U.copy(v);
    });
    return () => { clearTimeout(timer); free(); };
  } });

/* ======================== Workflow builder ======================== */
/* A file in a workflow is { name, canvas, fmt, max } or { name, pdf }. Image size limits are applied when it is saved. */
const num = (id, label, value, min = 1) => ({ id, label, value, min, type: 'number' }), sel = (id, label, value, options) => ({ id, label, value, type: 'select', options }), txt = (id, label, value) => ({ id, label, value, type: 'text' });
const each = key => fn => async (list, o, note) => { const out = []; for (const f of list) { note(f.name); out.push({ ...f, [key]: await fn(f[key], o, note) }); } return out; };
const imgEach = each('canvas'), pdfEach = each('pdf');
const TURN = [['90', '90° right'], ['180', 'Upside down'], ['270', '90° left']];
const onPages = async (bytes, fn) => { const L = await P.pdfLib(), d = await P.openLib(bytes), font = await P.fontFor(d, 'Helvetica'); d.getPages().forEach((p, i) => fn(p, i, font, L)); return d.save(); };
const addPages = async (d, bytes, range) => { const s = await P.openLib(bytes), idx = range ? P.parseRanges(range, s.getPageCount()) : s.getPageIndices(); (await d.copyPages(s, idx)).forEach(p => d.addPage(p)); return idx.length; };
async function saveImage(f) {
  if (!f.max) return I.encode(f.canvas, f.fmt, { q: 90 });
  const r = await I.toSize(f.canvas, f.max, f.fmt); if (!r) throw new Error(`${f.name} cannot be made that small`); return r.blob;
}
const STEPS = {
  cut: { name: 'Remove background (AI)', in: 'image', opts: [sel('m', 'Model', 'best', [['best', 'Best quality (44 MB)'], ['fast', 'People, faster (26 MB)']]), sel('bg', 'New background', 'white', [['white', 'White'], ['none', 'Transparent']])],
    async run(list, o, note) { const out = await imgEach(async (c, _, n) => { const k = await cutOut(c, o.m, n); return o.bg === 'white' ? I.flatten(k) : k; })(list, o, note); return out.map(f => o.bg === 'none' && f.fmt === 'jpg' ? { ...f, fmt: 'png' } : f); } },
  resize: { name: 'Resize longest side', in: 'image', opts: [num('px', 'Pixels', 1600)], run: imgEach((c, o) => { const k = Math.min(1, o.px / Math.max(c.width, c.height)); return I.resize(c, c.width * k, c.height * k); }) },
  crop: { name: 'Crop to exact size', in: 'image', opts: [num('w', 'Width', 600), num('h', 'Height', 600), sel('fit', 'If it does not match', 'cover', [['cover', 'Crop the edges'], ['contain', 'Add white space']])], run: imgEach((c, o) => I.fitInto(c, o.w, o.h, o.fit, '#ffffff')) },
  turn: { name: 'Rotate images', in: 'image', opts: [sel('a', 'Turn', '90', TURN)], run: imgEach((c, o) => { const q = o.a !== '180', r = I.canvas(q ? c.height : c.width, q ? c.width : c.height), x = r.getContext('2d'); x.translate(r.width / 2, r.height / 2); x.rotate(o.a * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2); return r; }) },
  gray: { name: 'Black and white images', in: 'image', opts: [], run: imgEach(c => I.pixels(I.clone(c), d => { for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = I.luma(d[i], d[i + 1], d[i + 2]); })) },
  mark: { name: 'Add text to images', in: 'image', opts: [txt('t', 'Text', '© My name')], run: imgEach((c, o) => { const r = I.clone(c), x = r.getContext('2d'), s = Math.max(12, Math.min(r.width, r.height) / 22); x.font = `600 ${s}px sans-serif`; x.textAlign = 'right'; x.lineWidth = s / 8; x.strokeStyle = 'rgba(0,0,0,.55)'; x.fillStyle = '#fff'; x.strokeText(o.t, r.width - s, r.height - s); x.fillText(o.t, r.width - s, r.height - s); return r; }) },
  fmt: { name: 'Change image type', in: 'image', opts: [sel('f', 'Save as', 'jpg', [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']])], run: async (list, o) => list.map(f => ({ ...f, fmt: o.f, max: o.f === 'png' ? 0 : f.max })) },
  kb: { name: 'Limit image file size', in: 'image', opts: [num('kb', 'Max KB', 200, 5)], hint: 'PNG files are saved as WebP, because PNG cannot be made to fit a limit.', run: async (list, o) => list.map(f => ({ ...f, max: maxBytes(o.kb), fmt: f.fmt === 'png' ? 'webp' : f.fmt })) },
  topdf: { name: 'Put images in one PDF', in: 'image', out: 'pdf', opts: [txt('n', 'PDF name', 'document')],
    async run(list, o) { const pages = []; for (const f of list) { const b = await saveImage({ ...f, fmt: 'jpg' }), im = await createImageBitmap(b); pages.push({ jpg: await bytesOf(b), w: im.width, h: im.height }); im.close(); } return [{ name: o.n || 'document', pdf: await imagesToPdf(pages) }]; } },
  merge: { name: 'Merge PDFs', in: 'pdf', opts: [txt('n', 'PDF name', 'merged')], async run(list, o) { const { PDFDocument } = await P.pdfLib(), d = await PDFDocument.create(); for (const f of list) await addPages(d, f.pdf); return [{ name: o.n || 'merged', pdf: await d.save() }]; } },
  pages: { name: 'Keep some PDF pages', in: 'pdf', opts: [txt('r', 'Pages', '1-end')], run: pdfEach(async (b, o) => { const { PDFDocument } = await P.pdfLib(), d = await PDFDocument.create(); if (!await addPages(d, b, o.r || ' ')) throw new Error('Type which pages to keep, for example 1-3'); return d.save(); }) },
  pturn: { name: 'Rotate PDF pages', in: 'pdf', opts: [sel('a', 'Turn', '90', TURN)], run: pdfEach((b, o) => onPages(b, (p, i, font, L) => p.setRotation(L.degrees((p.getRotation().angle + +o.a) % 360)))) },
  num: { name: 'Add page numbers', in: 'pdf', opts: [sel('pos', 'Position', 'bc', [['bc', 'Bottom centre'], ['br', 'Bottom right'], ['tr', 'Top right']])], run: pdfEach((b, o) => onPages(b, (p, i, font) => p.drawText(String(i + 1), { ...P.placeText(p, String(i + 1), font, 11, o.pos, 30), size: 11, font }))) },
  pmark: { name: 'Add text watermark to PDF', in: 'pdf', opts: [txt('t', 'Text', 'CONFIDENTIAL')], run: pdfEach((b, o) => onPages(b, (p, i, font, L) => { const t = P.safeText(font, o.t), { width: w, height: h } = p.getSize(), z = Math.min(90, w * 0.75 / Math.max(1, font.widthOfTextAtSize(t, 1))), l = font.widthOfTextAtSize(t, z) / 2 * Math.SQRT1_2; p.drawText(t, { x: w / 2 - l, y: h / 2 - l, size: z, font, rotate: L.degrees(45), opacity: 0.18 }); })) },
  psize: { name: 'Limit PDF file size', in: 'pdf', opts: [num('kb', 'Max KB', 500, 5)], run: pdfEach(async (b, o, note) => (await P.toSize(b, maxBytes(o.kb), { note })).bytes) },
  toimg: { name: 'Turn PDF pages into images', in: 'pdf', out: 'image', opts: [sel('d', 'Quality', '150', [['100', 'Screen'], ['150', 'Good'], ['300', 'Print']])],
    async run(list, o, note) { const out = []; for (const f of list) { const doc = await P.openJs(f.pdf); try { for (let i = 0; i < doc.numPages; i++) { note(`${f.name}, page ${i + 1} of ${doc.numPages}`); out.push({ name: `${f.name}-page-${i + 1}`, canvas: await P.renderPage(doc, i, o.d / 72), fmt: 'jpg', max: 0 }); } } finally { P.closeJs(doc); } } return out; } },
  name: { name: 'Rename files', in: '', opts: [txt('p', 'Pattern: {name} = old name, {n} = number', '{name}-{n}')], run: async (list, o) => list.map((f, i) => ({ ...f, name: (o.p || '{name}').replace(/\{name\}|\{n\}/g, m => m === '{n}' ? i + 1 : f.name).replace(/[\\/:*?"<>|]/g, '-') })) },
};
/* what kind of file reaches each step; errs[i] explains a step that cannot work there */
function checkFlow(steps) {
  let type = '', start = ''; const errs = [], word = t => t === 'pdf' ? 'PDFs' : 'images';
  steps.forEach((s, i) => {
    const d = STEPS[s.id]; if (!d.in) return;
    if (!type) start = type = d.in;
    if (type !== d.in) errs[i] = `This step needs ${word(d.in)}, but it gets ${word(type)} here. Move it or remove it.`;
    type = d.out || d.in;
  });
  return { start, errs };
}
async function runFlow(steps, files, note = () => {}) {
  const { start, errs } = checkFlow(steps); if (errs.some(Boolean)) throw new Error('Fix the marked step first');
  const pdfs = files.filter(isPdf).length, type = start || (pdfs ? 'pdf' : 'image');
  if (type === 'pdf' ? pdfs !== files.length : pdfs) throw new Error(`This workflow starts with ${type === 'pdf' ? 'PDFs' : 'images'} only. Choose only that kind of file.`);
  let list = [];
  for (const f of files) {
    if (type === 'pdf') list.push({ name: stem(f.name), pdf: await U.readFile(f, 'buffer') });
    else { const im = await I.loadFile(f); list.push({ name: stem(f.name), canvas: im.canvas, fmt: /jpe?g/.test(im.type) ? 'jpg' : /webp/.test(im.type) ? 'webp' : 'png', max: 0 }); }
  }
  for (const [i, s] of steps.entries()) {
    const d = STEPS[s.id];
    try { list = await d.run(list, s.o, m => note(`Step ${i + 1} of ${steps.length}: ${d.name}. ${m}`)); } catch (e) { throw new Error(`Step ${i + 1} (${d.name}): ${e.message}`); }
  }
  const out = [], used = new Set();
  for (const f of list) {
    const ext = f.pdf ? 'pdf' : f.fmt; let name = `${f.name}.${ext}`, j = 2;
    while (used.has(name.toLowerCase())) name = `${f.name}-${j++}.${ext}`; used.add(name.toLowerCase());
    note(`Saving ${name}`); out.push({ name, data: f.pdf || await bytesOf(await saveImage(f)) });
  }
  return out;
}
const step = (id, o) => ({ id, o: Object.assign(Object.fromEntries(STEPS[id].opts.map(x => [x.id, x.value])), o) });
/* saved workflows come from browser storage, so keep only steps and settings that still exist */
const clean = list => (Array.isArray(list) ? list : []).filter(s => s && Object.hasOwn(STEPS, s.id)).map(s => step(s.id, Object.fromEntries(STEPS[s.id].opts.filter(x => s.o && typeof s.o[x.id] === typeof x.value).map(x => [x.id, s.o[x.id]]))));
TB.flow = { run: runFlow, check: checkFlow, step };
const READY = {
  scan: ['Phone photos to one small PDF', () => [step('resize', { px: 1800 }), step('topdf', { n: 'scanned' }), step('psize', { kb: 1000 })]],
  web: ['Photos ready for a website', () => [step('resize', { px: 1600 }), step('fmt', { f: 'webp' }), step('kb', { kb: 200 })]],
  shop: ['Product photos on white', () => [step('cut'), step('crop', { w: 1000, h: 1000, fit: 'contain' }), step('fmt', { f: 'jpg' })]],
  send: ['Merge, number and shrink PDFs', () => [step('merge'), step('num'), step('psize', { kb: 2000 })]],
};
TB.add({ name: 'Workflow Builder', desc: 'Join image and PDF steps into one job, save it and run it on many files at once', cat: 'files', icon: 'network', pop: 1, tags: ['BATCH', 'PDF', 'IMAGE', 'AUTOMATION'],
  render(el) {
    el.innerHTML = `<div class="row as-gap"><label class="field wide"><span>Start from</span><select class="inp" id="wfS"></select></label><button class="btn" id="wfDel" hidden>Delete this workflow</button></div>
      <h2 class="as-h">Steps</h2><ol id="wfL" class="wf-list"></ol>
      <div class="row as-gap"><label class="field"><span>Next step</span><select class="inp" id="wfA">${[['image', 'For images'], ['pdf', 'For PDFs'], ['', 'For any file']].map(([k, l]) => `<optgroup label="${l}">${opt(Object.entries(STEPS).filter(([, s]) => s.in === k).map(([id, s]) => [id, s.name]))}</optgroup>`).join('')}</select></label><button class="btn" id="wfAdd">Add step</button></div>
      <div class="row as-gap"><label class="field"><span>Workflow name</span><input class="inp" id="wfN" maxlength="60" placeholder="My workflow"></label><button class="btn" id="wfSave">Save workflow</button></div>
      <h2 class="as-h">Files</h2><div id="wfIn"></div>
      <div class="row as-gap"><button class="btn primary" id="wfGo" disabled>Run workflow</button><button class="btn" id="wfZip" hidden>Download all (.zip)</button><span class="note" id="wfM" role="status"></span></div><div id="wfOut"></div>`;
    const $ = s => el.querySelector(s); let steps = READY.scan[1](), files = [], out = [], busy = false, gone = false;
    const saved = () => { const v = store.get('workflows', {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
    const say = (m, err) => { $('#wfM').className = 'note' + (err ? ' err' : ''); $('#wfM').textContent = m; };
    const menu = pick => {
      const own = Object.keys(saved());
      $('#wfS').innerHTML = `<optgroup label="Ready-made">${opt(Object.entries(READY).map(([k, v]) => ['r:' + k, v[0]]))}</optgroup>${own.length ? `<optgroup label="Saved in this browser">${opt(own.map(n => ['s:' + U.esc(n), U.esc(n)]))}</optgroup>` : ''}<option value="new">Empty workflow</option>`;
      $('#wfS').value = pick; $('#wfDel').hidden = !pick.startsWith('s:');
    };
    const ready = () => { $('#wfGo').disabled = busy || !files.length || !steps.length || checkFlow(steps).errs.some(Boolean); };
    const draw = () => {
      const { errs } = checkFlow(steps);
      $('#wfL').innerHTML = steps.map((s, i) => {
        const d = STEPS[s.id];
        return `<li data-i="${i}" class="${errs[i] ? 'bad' : ''}"><div class="as-top"><b>${i + 1}. ${d.name}</b><span class="row"><button class="btn sm" data-mv="-1" aria-label="Move ${d.name} up" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" data-mv="1" aria-label="Move ${d.name} down" ${i < steps.length - 1 ? '' : 'disabled'}>↓</button><button class="btn sm" data-rm aria-label="Remove ${d.name}">Remove</button></span></div>
        ${d.opts.length ? `<div class="row">${d.opts.map(x => `<label class="field"><span>${x.label}</span>${x.type === 'select' ? `<select class="inp" data-o="${x.id}">${opt(x.options, s.o[x.id])}</select>` : `<input class="inp ${x.type === 'number' ? 'as-n' : ''}" data-o="${x.id}" type="${x.type}" ${x.min ? `min="${x.min}"` : ''} value="${U.esc(s.o[x.id])}">`}</label>`).join('')}</div>` : ''}${d.hint ? `<p class="note">${d.hint}</p>` : ''}${errs[i] ? `<p class="note err">${errs[i]}</p>` : ''}</li>`;
      }).join('') || '<li class="note">No steps yet. Add the first one below.</li>';
      ready();
    };
    menu('r:scan'); draw();
    P.dropZone($('#wfIn'), { multiple: true, accept: 'image/*,application/pdf,.pdf', label: 'Drop images or PDFs here or click to choose', onFiles: fs => { files = fs; $('#wfIn .drop').firstChild.textContent = `${fs.length === 1 ? fs[0].name : fs.length + ' files'} (click to change)`; say(''); ready(); } });
    $('#wfS').onchange = e => { const v = e.target.value, n = v.slice(2); steps = v === 'new' ? [] : v[0] === 'r' ? READY[n][1]() : clean(saved()[n]); $('#wfN').value = v[0] === 's' ? n : ''; menu(v); draw(); };
    $('#wfAdd').onclick = () => { steps.push(step($('#wfA').value)); draw(); };
    $('#wfL').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const i = +b.closest('li').dataset.i;
      if (!b.dataset.mv) { steps.splice(i, 1); return draw(); }
      const j = i + +b.dataset.mv; [steps[i], steps[j]] = [steps[j], steps[i]]; draw();
      const again = $(`li[data-i="${j}"] [data-mv="${b.dataset.mv}"]`); if (again) again.focus();
    });
    $('#wfL').addEventListener('input', e => { const k = e.target.dataset.o; if (!k) return; const s = steps[+e.target.closest('li').dataset.i], x = STEPS[s.id].opts.find(y => y.id === k); s.o[k] = x.type === 'number' ? Math.max(x.min, +e.target.value || x.value) : e.target.value; });
    $('#wfSave').onclick = () => {
      const n = $('#wfN').value.trim(); if (!n) { $('#wfN').focus(); return toast('Type a name first'); }
      if (!steps.length) return toast('Add a step first');
      store.set('workflows', { ...saved(), [n]: steps });
      if (!Object.hasOwn(saved(), n)) return toast('This browser blocked saving');
      menu('s:' + n); toast('Workflow saved');
    };
    $('#wfDel').onclick = () => { const all = saved(); delete all[$('#wfS').value.slice(2)]; store.set('workflows', all); $('#wfN').value = ''; steps = []; menu('new'); draw(); };
    $('#wfGo').onclick = async () => {
      busy = true; ready(); $('#wfOut').innerHTML = ''; $('#wfZip').hidden = true;
      try {
        const made = await runFlow(steps, files, m => !gone && say(m)); if (gone) return; out = made;
        $('#wfOut').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>File</th><th>Size</th><th></th></tr></thead><tbody>${out.map((f, i) => `<tr><td>${U.esc(f.name)}</td><td>${U.fmtBytes(f.data.length)}</td><td><button class="btn sm" data-dl="${i}">Download</button></td></tr>`).join('')}</tbody></table></div>`;
        $('#wfZip').hidden = out.length < 2; say(`Done. ${out.length} file${out.length === 1 ? '' : 's'} ready.`);
      } catch (e) { if (gone) return; console.warn(e); say(e.message, true); }
      busy = false; ready();
    };
    $('#wfOut').onclick = e => { const i = e.target.dataset.dl; if (i != null) U.download(out[i].name, new Blob([out[i].data])); };
    $('#wfZip').onclick = () => U.download('workflow-results.zip', U.zip(out));
    return () => { gone = true; };
  } });
})();
