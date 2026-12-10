/* Flagship apps: whiteboard, pixel art, kanban, to-do, habits, expenses, flashcards, timetable, Gantt, certificate,
   business card, mind map, flowchart, drum machine, collage, reflex tests, team picker and a full-screen clock.
   Everything is stored in this browser only. */
'use strict';
(function () {
const add = o => TB.add(Object.assign({ cat: 'utilities', icon: 'grid', tags: ['APP'] }, o));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Browser storage is full'); } };
const esc = s => U.esc(s == null ? '' : String(s));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const png = (cv, name) => cv.toBlob(b => U.download(name, b));
async function canvasPdf(cv, name, w, h, place) {
  const { PDFDocument } = await TB.pdf.pdfLib(), pdf = await PDFDocument.create(), bytes = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer()), img = await pdf.embedPng(bytes), page = pdf.addPage([w, h]);
  place ? place(page, img) : page.drawImage(img, { x: 0, y: 0, width: w, height: h });
  U.download(name, new Blob([await pdf.save()], { type: 'application/pdf' }));
}
async function svgToPng(svg, name) {
  const w = +svg.getAttribute('width'), h = +svg.getAttribute('height'), img = await U.loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))), c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); png(c, name);
}

/* ---------- whiteboard ---------- */
add({ name: 'Online Whiteboard', desc: 'Draw, sketch and explain with pen, shapes, arrows and text, then save as an image', cat: 'design', pop: 4, tags: ['APP', 'DRAW'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>TOOL</span><select class="inp" id="wT"><option value="pen">Pen</option><option value="hl">Highlighter</option><option value="line">Line</option><option value="arrow">Arrow</option><option value="rect">Rectangle</option><option value="ell">Ellipse</option><option value="text">Text</option><option value="erase">Eraser</option></select></label><label class="field"><span>COLOUR</span><input type="color" id="wC" value="#111827"></label><label class="field"><span>SIZE</span><input type="range" id="wS" min="1" max="30" value="4"></label><label class="field wide"><span>TEXT (for the text tool)</span><input class="inp" id="wX" value="Hello"></label></div>
      <div class="row" style="margin:10px 0"><button class="btn sm" id="wU">Undo</button><button class="btn sm" id="wR">Redo</button><button class="btn sm" id="wClr">Clear</button><button class="btn sm primary" id="wDl">Save PNG</button></div>
      <canvas id="wCv" width="1400" height="880" style="width:100%;background:#fff;border:1px solid var(--line-mid);border-radius:12px;touch-action:none;cursor:crosshair"></canvas>`;
    const $ = s => el.querySelector(s), cv = $('#wCv'), x = cv.getContext('2d'); const undo = [], redo = []; let start = null, base = null, last = null;
    x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
    const snap = () => x.getImageData(0, 0, cv.width, cv.height);
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    const style = () => { const t = $('#wT').value, s = +$('#wS').value; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = t === 'erase' ? '#ffffff' : $('#wC').value; x.lineWidth = t === 'erase' ? s * 5 : t === 'hl' ? s * 4 : s; x.globalAlpha = t === 'hl' ? 0.3 : 1; };
    const shape = (t, a, b) => { x.beginPath(); if (t === 'line' || t === 'arrow') { x.moveTo(...a); x.lineTo(...b); if (t === 'arrow') { const g = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 14 + x.lineWidth * 2; x.moveTo(...b); x.lineTo(b[0] - h * Math.cos(g - 0.45), b[1] - h * Math.sin(g - 0.45)); x.moveTo(...b); x.lineTo(b[0] - h * Math.cos(g + 0.45), b[1] - h * Math.sin(g + 0.45)); } } else if (t === 'rect') x.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); else x.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7); x.stroke(); };
    cv.onpointerdown = e => { const t = $('#wT').value, p = pos(e); undo.push(snap()); if (undo.length > 25) undo.shift(); redo.length = 0; style(); if (t === 'text') { x.font = `${14 + +$('#wS').value * 4}px sans-serif`; x.fillText($('#wX').value, ...p); x.globalAlpha = 1; return; } start = last = p; base = snap(); cv.setPointerCapture(e.pointerId); if (t === 'pen' || t === 'erase') { x.beginPath(); x.arc(p[0], p[1], x.lineWidth / 2, 0, 7); x.fill(); } };
    let path = [];
    cv.onpointermove = e => { if (!start) return; const t = $('#wT').value, p = pos(e); style(); if (t === 'pen' || t === 'erase') { x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); } else if (t === 'hl') { path.push(p); x.putImageData(base, 0, 0); x.beginPath(); x.moveTo(...start); path.forEach(q => x.lineTo(...q)); x.stroke(); } else { x.putImageData(base, 0, 0); shape(t, start, p); } last = p; };
    cv.onpointerup = cv.onpointercancel = () => { start = null; path = []; x.globalAlpha = 1; };
    $('#wU').onclick = () => { if (undo.length) { redo.push(snap()); x.putImageData(undo.pop(), 0, 0); } };
    $('#wR').onclick = () => { if (redo.length) { undo.push(snap()); x.putImageData(redo.pop(), 0, 0); } };
    $('#wClr').onclick = () => { undo.push(snap()); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); };
    $('#wDl').onclick = () => png(cv, 'whiteboard.png');
  } });

/* ---------- pixel art ---------- */
add({ name: 'Pixel Art Editor', desc: 'Draw pixel art with a pencil, fill bucket and eraser, then export a crisp PNG', cat: 'design', pop: 8, tags: ['APP', 'DRAW'],
  render(el) {
    const S = load('kg-pixel', { n: 16, px: null });
    if (!S.px || S.px.length !== S.n * S.n) S.px = Array(S.n * S.n).fill('');
    el.innerHTML = `<div class="opts"><label class="field"><span>GRID</span><select class="inp" id="pN">${[8, 16, 24, 32, 48, 64].map(n => `<option${n === S.n ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="field"><span>TOOL</span><select class="inp" id="pT"><option value="pen">Pencil</option><option value="fill">Fill bucket</option><option value="erase">Eraser</option><option value="pick">Colour picker</option></select></label><label class="field"><span>COLOUR</span><input type="color" id="pC" value="#e11d48"></label></div>
      <div class="row" style="margin:8px 0;flex-wrap:wrap">${['#000000', '#ffffff', '#e11d48', '#f97316', '#facc15', '#16a34a', '#0ea5e9', '#2563eb', '#7c3aed', '#db2777', '#92400e', '#6b7280'].map(c => `<button type="button" data-c="${c}" title="${c}" style="width:28px;height:28px;border-radius:6px;background:${c};border:2px solid var(--line-mid);cursor:pointer"></button>`).join('')}</div>
      <canvas id="pCv" width="640" height="640" style="width:100%;max-width:520px;display:block;margin:0 auto;border:1px solid var(--line-mid);touch-action:none;cursor:crosshair;background:#fff"></canvas>
      <div class="row" style="margin-top:10px;justify-content:center"><button class="btn sm" id="pClr">Clear</button><button class="btn primary sm" id="pDl">Export PNG</button></div>`;
    const $ = s => el.querySelector(s), cv = $('#pCv'), x = cv.getContext('2d');
    const draw = () => { const c = 640 / S.n; x.clearRect(0, 0, 640, 640); for (let i = 0; i < S.n * S.n; i++) { const cx = (i % S.n) * c, cy = Math.floor(i / S.n) * c; x.fillStyle = S.px[i] || ((i % S.n + Math.floor(i / S.n)) % 2 ? '#f3f4f6' : '#ffffff'); x.fillRect(cx, cy, c + 0.5, c + 0.5); } };
    const cell = e => { const r = cv.getBoundingClientRect(), cx = Math.floor((e.clientX - r.left) / r.width * S.n), cy = Math.floor((e.clientY - r.top) / r.height * S.n); return cx < 0 || cy < 0 || cx >= S.n || cy >= S.n ? -1 : cy * S.n + cx; };
    const apply = i => { if (i < 0) return; const t = $('#pT').value; if (t === 'pick') { if (S.px[i]) $('#pC').value = S.px[i]; $('#pT').value = 'pen'; return; } const col = t === 'erase' ? '' : $('#pC').value; if (t === 'fill') { const from = S.px[i]; if (from === col) return; const q = [i]; while (q.length) { const k = q.pop(); if (S.px[k] !== from) continue; S.px[k] = col; const cx = k % S.n, cy = Math.floor(k / S.n); if (cx > 0) q.push(k - 1); if (cx < S.n - 1) q.push(k + 1); if (cy > 0) q.push(k - S.n); if (cy < S.n - 1) q.push(k + S.n); } } else S.px[i] = col; draw(); save('kg-pixel', S); };
    let down = false; cv.onpointerdown = e => { down = true; cv.setPointerCapture(e.pointerId); apply(cell(e)); }; cv.onpointermove = e => { if (down && ['pen', 'erase'].includes($('#pT').value)) apply(cell(e)); }; cv.onpointerup = () => { down = false; };
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { $('#pC').value = b.dataset.c; if ($('#pT').value === 'erase') $('#pT').value = 'pen'; });
    $('#pN').onchange = () => { const n = +$('#pN').value; if (S.px.some(Boolean) && !confirm('Changing the grid size clears the drawing. Continue?')) { $('#pN').value = S.n; return; } S.n = n; S.px = Array(n * n).fill(''); save('kg-pixel', S); draw(); };
    $('#pClr').onclick = () => { S.px.fill(''); save('kg-pixel', S); draw(); };
    $('#pDl').onclick = () => { const k = Math.max(1, Math.floor(1024 / S.n)), c = document.createElement('canvas'); c.width = c.height = S.n * k; const g = c.getContext('2d'); S.px.forEach((v, i) => { if (v) { g.fillStyle = v; g.fillRect((i % S.n) * k, Math.floor(i / S.n) * k, k, k); } }); png(c, 'pixel-art.png'); };
    draw();
  } });

/* ---------- kanban ---------- */
add({ name: 'Kanban Board', desc: 'Organise tasks into To do, Doing and Done with drag and drop, saved in your browser', pop: 5, tags: ['APP', 'PRODUCTIVITY'],
  render(el) {
    const COLS = [['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']];
    let S = load('kg-kanban', { cards: [{ id: uid(), col: 'todo', text: 'Plan the week' }, { id: uid(), col: 'doing', text: 'Write the report' }, { id: uid(), col: 'done', text: 'Set up this board' }] });
    el.innerHTML = `<div class="row" style="margin-bottom:12px"><input class="inp" id="kNew" placeholder="New task, then press Enter" style="flex:1;min-width:180px"><button class="btn primary" id="kAdd">Add</button><button class="btn" id="kExp">Export</button><button class="btn" id="kClr">Clear done</button></div><div id="kB" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px"></div>`;
    const $ = s => el.querySelector(s);
    const draw = () => { $('#kB').innerHTML = COLS.map(([k, n], ci) => { const cs = S.cards.filter(c => c.col === k); return `<div data-col="${k}" style="background:var(--surface-2);border:1px solid var(--line-mid);border-radius:12px;padding:10px;min-height:200px"><div style="font-weight:700;margin-bottom:8px">${n} <span class="note">${cs.length}</span></div>${cs.map(c => `<div draggable="true" data-id="${c.id}" style="background:var(--surface,var(--bg));border:1px solid var(--line-mid);border-radius:9px;padding:8px 10px;margin-bottom:8px;cursor:grab"><div data-edit contenteditable="true" spellcheck="false" style="outline:none;white-space:pre-wrap;word-break:break-word">${esc(c.text)}</div><div style="display:flex;gap:4px;justify-content:flex-end;margin-top:6px">${ci > 0 ? '<button class="btn sm" data-m="-1" title="Move left">←</button>' : ''}${ci < 2 ? '<button class="btn sm" data-m="1" title="Move right">→</button>' : ''}<button class="btn sm" data-del title="Delete">✕</button></div></div>`).join('')}</div>`; }).join(''); save('kg-kanban', S); };
    const addCard = () => { const t = $('#kNew').value.trim(); if (!t) return; S.cards.push({ id: uid(), col: 'todo', text: t }); $('#kNew').value = ''; draw(); };
    $('#kAdd').onclick = addCard; $('#kNew').onkeydown = e => { if (e.key === 'Enter') addCard(); };
    $('#kB').onclick = e => { const card = e.target.closest('[data-id]'); if (!card) return; const c = S.cards.find(v => v.id === card.dataset.id); if (e.target.closest('[data-del]')) { S.cards = S.cards.filter(v => v !== c); draw(); } const m = e.target.closest('[data-m]'); if (m) { c.col = COLS[COLS.findIndex(v => v[0] === c.col) + +m.dataset.m][0]; draw(); } };
    $('#kB').addEventListener('focusout', e => { const t = e.target.closest('[data-edit]'); if (!t) return; const c = S.cards.find(v => v.id === t.closest('[data-id]').dataset.id); if (c) { c.text = t.innerText.trim() || c.text; save('kg-kanban', S); } });
    $('#kB').addEventListener('dragstart', e => { const c = e.target.closest('[data-id]'); if (c) e.dataTransfer.setData('text/plain', c.dataset.id); });
    $('#kB').addEventListener('dragover', e => { if (e.target.closest('[data-col]')) e.preventDefault(); });
    $('#kB').addEventListener('drop', e => { const col = e.target.closest('[data-col]'); if (!col) return; e.preventDefault(); const c = S.cards.find(v => v.id === e.dataTransfer.getData('text/plain')); if (c) { c.col = col.dataset.col; draw(); } });
    $('#kClr').onclick = () => { if (S.cards.some(c => c.col === 'done') && confirm('Remove all finished cards?')) { S.cards = S.cards.filter(c => c.col !== 'done'); draw(); } };
    $('#kExp').onclick = () => U.download('kanban.txt', COLS.map(([k, n]) => `## ${n}\n` + S.cards.filter(c => c.col === k).map(c => '- ' + c.text).join('\n')).join('\n\n'));
    draw();
  } });

/* ---------- to-do ---------- */
add({ name: 'To-Do List', desc: 'A fast private to-do list with due dates, priorities and filters', pop: 3, tags: ['APP', 'PRODUCTIVITY'],
  render(el) {
    let list = load('kg-todo', []), view = 'open';
    el.innerHTML = `<div class="row" style="flex-wrap:wrap"><input class="inp" id="tT" placeholder="What needs doing?" style="flex:1;min-width:200px"><input class="inp" type="date" id="tD" style="width:auto"><select class="inp" id="tP" style="width:auto"><option value="1">Normal</option><option value="2">High</option><option value="0">Low</option></select><button class="btn primary" id="tA">Add</button></div>
      <div class="row" style="margin:12px 0"><button class="btn sm" data-v="open">Open</button><button class="btn sm" data-v="done">Done</button><button class="btn sm" data-v="all">All</button><span class="note" id="tN" style="margin:0"></span></div><div id="tL"></div>`;
    const $ = s => el.querySelector(s), today = iso(new Date());
    const draw = () => { const show = list.filter(i => view === 'all' || (view === 'done') === i.done).sort((a, b) => a.done - b.done || b.p - a.p || (a.due || '9').localeCompare(b.due || '9')); $('#tL').innerHTML = show.length ? show.map(i => `<div data-id="${i.id}" style="display:flex;gap:10px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line-mid)"><input type="checkbox" ${i.done ? 'checked' : ''} style="width:20px;height:20px"><span style="flex:1;${i.done ? 'text-decoration:line-through;opacity:.55' : ''}">${i.p === 2 ? '<b style="color:#ef4444">! </b>' : ''}${esc(i.text)}</span>${i.due ? `<span class="note" style="margin:0;${!i.done && i.due < today ? 'color:#ef4444' : ''}">${i.due === today ? 'Today' : esc(i.due)}</span>` : ''}<button class="btn sm" data-del>✕</button></div>`).join('') : '<div class="note">Nothing here.</div>'; $('#tN').textContent = `${list.filter(i => !i.done).length} open, ${list.filter(i => i.done).length} done`; el.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('primary', b.dataset.v === view)); save('kg-todo', list); };
    const addT = () => { const t = $('#tT').value.trim(); if (!t) return; list.push({ id: uid(), text: t, due: $('#tD').value, p: +$('#tP').value, done: false }); $('#tT').value = ''; draw(); };
    $('#tA').onclick = addT; $('#tT').onkeydown = e => { if (e.key === 'Enter') addT(); };
    el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { view = b.dataset.v; draw(); });
    $('#tL').onclick = e => { const r = e.target.closest('[data-id]'); if (!r) return; const i = list.find(v => v.id === r.dataset.id); if (e.target.type === 'checkbox') { i.done = e.target.checked; draw(); } if (e.target.closest('[data-del]')) { list = list.filter(v => v !== i); draw(); } };
    draw();
  } });

/* ---------- habit tracker ---------- */
add({ name: 'Habit Tracker', desc: 'Tick off daily habits and build streaks over the last two weeks', pop: 10, tags: ['APP', 'PRODUCTIVITY'],
  render(el) {
    let H = load('kg-habits', [{ id: uid(), name: 'Drink water', days: {} }, { id: uid(), name: 'Read 20 minutes', days: {} }, { id: uid(), name: 'Exercise', days: {} }]);
    el.innerHTML = `<div class="row"><input class="inp" id="hN" placeholder="New habit" style="flex:1"><button class="btn primary" id="hA">Add habit</button></div><div class="tbl-wrap" style="margin-top:12px"><table class="tbl" id="hT"></table></div><div class="note">Tap a box to mark a day. A streak counts consecutive days ending today or yesterday.</div>`;
    const $ = s => el.querySelector(s), days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d; });
    const streak = h => { let n = 0; const d = new Date(); if (!h.days[iso(d)]) d.setDate(d.getDate() - 1); while (h.days[iso(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
    const draw = () => { $('#hT').innerHTML = `<thead><tr><th>Habit</th>${days.map(d => `<th style="text-align:center">${d.toLocaleDateString(undefined, { weekday: 'narrow' })}<br>${d.getDate()}</th>`).join('')}<th>Streak</th><th></th></tr></thead><tbody>${H.map(h => `<tr data-id="${h.id}"><td>${esc(h.name)}</td>${days.map(d => `<td style="text-align:center;padding:4px"><button data-d="${iso(d)}" aria-label="${iso(d)}" style="width:26px;height:26px;border-radius:7px;border:1.5px solid var(--line-mid);cursor:pointer;background:${h.days[iso(d)] ? '#10b981' : 'transparent'};color:#fff">${h.days[iso(d)] ? '✓' : ''}</button></td>`).join('')}<td><b>${streak(h)}</b> 🔥</td><td><button class="btn sm" data-del>✕</button></td></tr>`).join('')}</tbody>`; save('kg-habits', H); };
    const addH = () => { const n = $('#hN').value.trim(); if (!n) return; H.push({ id: uid(), name: n, days: {} }); $('#hN').value = ''; draw(); };
    $('#hA').onclick = addH; $('#hN').onkeydown = e => { if (e.key === 'Enter') addH(); };
    $('#hT').onclick = e => { const r = e.target.closest('[data-id]'); if (!r) return; const h = H.find(v => v.id === r.dataset.id), d = e.target.closest('[data-d]'); if (d) { h.days[d.dataset.d] ? delete h.days[d.dataset.d] : h.days[d.dataset.d] = 1; draw(); } if (e.target.closest('[data-del]') && confirm(`Delete "${h.name}" and its history?`)) { H = H.filter(v => v !== h); draw(); } };
    draw();
  } });

/* ---------- expense tracker ---------- */
add({ name: 'Expense Tracker', desc: 'Track spending and income by category with monthly totals, charts and CSV export', cat: 'business', icon: 'briefcase', pop: 4, tags: ['APP', 'MONEY'],
  render(el) {
    let list = load('kg-expense', []);
    const CATS = ['Food', 'Rent', 'Travel', 'Bills', 'Shopping', 'Health', 'Education', 'Entertainment', 'Salary', 'Other'];
    el.innerHTML = `<div class="opts"><label class="field"><span>TYPE</span><select class="inp" id="eK"><option value="out">Expense</option><option value="in">Income</option></select></label><label class="field"><span>AMOUNT</span><input class="inp" type="number" id="eA" min="0" step="any" style="width:120px"></label><label class="field"><span>CATEGORY</span><select class="inp" id="eC">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label><label class="field wide"><span>NOTE</span><input class="inp" id="eN" placeholder="e.g. Groceries"></label><label class="field"><span>DATE</span><input class="inp" type="date" id="eD" value="${iso(new Date())}"></label><button class="btn primary" id="eAdd">Add</button></div>
      <div class="row" style="margin:14px 0"><label class="field"><span>MONTH</span><input class="inp" type="month" id="eM" value="${iso(new Date()).slice(0, 7)}"></label><button class="btn" id="eCsv">Export all (CSV)</button></div><div id="eSum"></div><div id="eBars" style="margin:12px 0"></div><div id="eList"></div>`;
    const $ = s => el.querySelector(s), money = v => v.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const draw = () => { const m = $('#eM').value, rows = list.filter(e => e.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date)), inc = rows.filter(r => r.kind === 'in').reduce((a, r) => a + r.amt, 0), out = rows.filter(r => r.kind === 'out').reduce((a, r) => a + r.amt, 0), by = {}; rows.filter(r => r.kind === 'out').forEach(r => by[r.cat] = (by[r.cat] || 0) + r.amt); const max = Math.max(1, ...Object.values(by));
      $('#eSum').innerHTML = U.kv([['Income', money(inc)], ['Spent', money(out)], ['Left over', money(inc - out)]]);
      $('#eBars').innerHTML = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div style="display:flex;gap:10px;align-items:center;margin:5px 0"><span style="width:110px">${esc(c)}</span><span style="flex:1;background:var(--surface-2);border-radius:6px;overflow:hidden"><span style="display:block;height:16px;width:${v / max * 100}%;background:linear-gradient(90deg,#6366f1,#ec4899)"></span></span><span class="mono" style="width:100px;text-align:right">${money(v)}</span></div>`).join('');
      $('#eList').innerHTML = rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Category</th><th>Note</th><th>Amount</th><th></th></tr></thead><tbody>${rows.map(r => `<tr data-id="${r.id}"><td>${esc(r.date)}</td><td>${esc(r.cat)}</td><td>${esc(r.note)}</td><td class="mono" style="color:${r.kind === 'in' ? '#10b981' : 'inherit'}">${r.kind === 'in' ? '+' : '−'}${money(r.amt)}</td><td><button class="btn sm" data-del>✕</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="note">No entries for this month yet.</div>'; save('kg-expense', list); };
    $('#eAdd').onclick = () => { const amt = +$('#eA').value; if (!(amt > 0)) return toast('Enter an amount'); const date = $('#eD').value || iso(new Date()); list.push({ id: uid(), kind: $('#eK').value, amt, cat: $('#eC').value, note: $('#eN').value.trim(), date }); $('#eA').value = ''; $('#eN').value = ''; $('#eM').value = date.slice(0, 7); draw(); };
    $('#eM').onchange = draw;
    $('#eList').onclick = e => { if (!e.target.closest('[data-del]')) return; const id = e.target.closest('[data-id]').dataset.id; list = list.filter(v => v.id !== id); draw(); };
    $('#eCsv').onclick = () => U.download('expenses.csv', U.toCSV([['date', 'type', 'category', 'note', 'amount'], ...list.map(r => [r.date, r.kind === 'in' ? 'income' : 'expense', r.cat, r.note, r.amt])]), 'text/csv');
    draw();
  } });

/* ---------- flashcards ---------- */
add({ name: 'Flashcard Study App', desc: 'Make flashcards and study them; cards you miss come back until you know them', cat: 'student', icon: 'grad', pop: 5, tags: ['APP', 'STUDY'],
  render(el) {
    let text = load('kg-cards', 'Capital of India | New Delhi\nH2O | Water\n7 × 8 | 56\nPowerhouse of the cell | Mitochondria');
    el.innerHTML = `<div class="field wide"><span>YOUR CARDS (one per line: question | answer)</span><textarea class="inp" id="fT" rows="6"></textarea></div><div class="row" style="margin:10px 0"><button class="btn primary" id="fGo">Study</button><label class="check"><input type="checkbox" id="fSh" checked>Shuffle</label><label class="check"><input type="checkbox" id="fRev">Show answer first</label></div><div id="fS"></div>`;
    const $ = s => el.querySelector(s); $('#fT').value = text; let queue = [], total = 0, known = 0, flipped = false, misses = 0;
    $('#fT').oninput = () => save('kg-cards', $('#fT').value);
    const draw = () => { if (!queue.length) { $('#fS').innerHTML = `<div class="big-out">Done! 🎉</div><div class="note">${total} cards learned, ${misses} retr${misses === 1 ? 'y' : 'ies'}.</div>`; return; } const c = queue[0], front = $('#fRev').checked ? c[1] : c[0], back = $('#fRev').checked ? c[0] : c[1]; $('#fS').innerHTML = `<div class="note">${known} of ${total} learned</div><button data-flip style="width:100%;min-height:190px;border-radius:16px;border:2px solid var(--line-mid);background:var(--surface-2);color:var(--ink);font-size:1.5em;padding:24px;cursor:pointer;white-space:pre-wrap">${esc(flipped ? back : front)}</button><div class="row" style="margin-top:10px;justify-content:center">${flipped ? '<button class="btn" data-r="again">Again</button><button class="btn primary" data-r="good">I knew it</button>' : '<button class="btn primary" data-flip>Show answer</button>'}</div>`; };
    $('#fGo').onclick = () => { queue = $('#fT').value.split('\n').map(l => l.split('|').map(s => s.trim())).filter(a => a.length >= 2 && a[0] && a[1]).map(a => [a[0], a.slice(1).join(' | ')]); if (!queue.length) return toast('Add lines like: question | answer'); if ($('#fSh').checked) for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } total = queue.length; known = 0; misses = 0; flipped = false; draw(); };
    $('#fS').onclick = e => { const r = e.target.closest('[data-r]'); if (r) { const c = queue.shift(); if (r.dataset.r === 'good') known++; else { misses++; queue.splice(Math.min(3, queue.length), 0, c); } flipped = false; draw(); } else if (e.target.closest('[data-flip]')) { flipped = !flipped; draw(); } };
  } });

/* ---------- timetable ---------- */
add({ name: 'Class Timetable Maker', desc: 'Build a weekly class or study timetable and download it as an image or PDF', cat: 'student', icon: 'grad', pop: 7, tags: ['APP', 'STUDY'],
  render(el) {
    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let S = load('kg-timetable', { title: 'My Timetable', rows: [['9:00', 'Maths', 'Physics', 'Maths', 'Chemistry', 'Physics', ''], ['10:00', 'English', 'Maths', 'Lab', 'Maths', 'English', ''], ['11:00', 'Break', 'Break', 'Break', 'Break', 'Break', ''], ['11:30', 'Chemistry', 'English', 'Lab', 'Physics', 'Computer', '']] });
    el.innerHTML = `<label class="field wide"><span>TITLE</span><input class="inp" id="ttT"></label><div class="tbl-wrap" style="margin-top:10px"><table class="tbl" id="ttG"></table></div><div class="row" style="margin-top:10px"><button class="btn sm" id="ttA">Add time slot</button><button class="btn sm primary" id="ttPng">Download PNG</button><button class="btn sm" id="ttPdf">Download PDF</button></div>`;
    const $ = s => el.querySelector(s); $('#ttT').value = S.title;
    const draw = () => { $('#ttG').innerHTML = `<thead><tr><th>Time</th>${DAYS.map(d => `<th>${d}</th>`).join('')}<th></th></tr></thead><tbody>${S.rows.map((r, i) => `<tr>${r.map((v, j) => `<td style="padding:3px"><input class="inp" data-r="${i}" data-c="${j}" value="${esc(v)}" style="min-width:${j ? 90 : 70}px;width:100%"></td>`).join('')}<td><button class="btn sm" data-x="${i}">✕</button></td></tr>`).join('')}</tbody>`; };
    const image = () => { const c = document.createElement('canvas'), cw = 190, tw = 130, rh = 74, W = tw + cw * 6 + 60, H = 130 + rh * (S.rows.length + 1) + 30; c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111827'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.fillText(S.title, W / 2, 70); const col = ['#eef2ff', '#fef3c7', '#dcfce7', '#fce7f3', '#e0f2fe', '#ede9fe']; [['Time', ...DAYS], ...S.rows].forEach((r, i) => r.forEach((v, j) => { const px = 30 + (j ? tw + (j - 1) * cw : 0), py = 110 + i * rh, w = j ? cw : tw; x.fillStyle = i === 0 ? '#4f46e5' : j === 0 ? '#f3f4f6' : v ? col[[...v].reduce((a, ch) => a + ch.charCodeAt(0), 0) % col.length] : '#fff'; x.fillRect(px, py, w, rh); x.strokeStyle = '#d1d5db'; x.strokeRect(px, py, w, rh); x.fillStyle = i === 0 ? '#fff' : '#111827'; x.font = `${i === 0 || j === 0 ? 'bold ' : ''}22px sans-serif`; x.fillText(v, px + w / 2, py + rh / 2 + 8, w - 14); })); return c; };
    $('#ttG').addEventListener('input', e => { const i = e.target; if (i.dataset.r !== undefined) { S.rows[+i.dataset.r][+i.dataset.c] = i.value; save('kg-timetable', S); } });
    $('#ttG').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { S.rows.splice(+b.dataset.x, 1); save('kg-timetable', S); draw(); } });
    $('#ttT').oninput = () => { S.title = $('#ttT').value; save('kg-timetable', S); };
    $('#ttA').onclick = () => { S.rows.push(['', '', '', '', '', '', '']); save('kg-timetable', S); draw(); };
    $('#ttPng').onclick = () => png(image(), 'timetable.png');
    $('#ttPdf').onclick = () => { const c = image(), W = 842, H = 595; canvasPdf(c, 'timetable.pdf', W, H, (page, img) => { const k = Math.min((W - 40) / c.width, (H - 40) / c.height); page.drawImage(img, { x: (W - c.width * k) / 2, y: (H - c.height * k) / 2, width: c.width * k, height: c.height * k }); }); };
    draw();
  } });

/* ---------- Gantt ---------- */
add({ name: 'Gantt Chart Maker', desc: 'Turn a simple task list into a clear project timeline chart', cat: 'business', icon: 'briefcase', pop: 6, tags: ['APP', 'PROJECT'],
  render(el) {
    const t = new Date(), d = n => { const x = new Date(t); x.setDate(x.getDate() + n); return iso(x); };
    let text = load('kg-gantt', `Research | ${d(0)} | 5\nDesign | ${d(4)} | 7\nBuild | ${d(10)} | 14\nTesting | ${d(22)} | 6\nLaunch | ${d(28)} | 1`);
    el.innerHTML = `<div class="field wide"><span>TASKS (name | start date YYYY-MM-DD | days)</span><textarea class="inp mono" id="gT" rows="7" spellcheck="false"></textarea></div><div class="row" style="margin:10px 0"><button class="btn sm primary" id="gP">Download PNG</button><button class="btn sm" id="gS">Download SVG</button><span class="note" id="gN" style="margin:0"></span></div><div id="gO" style="overflow:auto;background:#fff;border-radius:12px"></div>`;
    const $ = s => el.querySelector(s); $('#gT').value = text;
    const draw = () => { save('kg-gantt', $('#gT').value); const tasks = $('#gT').value.split('\n').map(l => l.split('|').map(s => s.trim())).filter(a => a.length >= 3 && /^\d{4}-\d{2}-\d{2}$/.test(a[1]) && +a[2] > 0).map(a => ({ n: a[0], s: Date.parse(a[1] + 'T00:00:00Z') / 864e5, len: Math.min(+a[2], 1000) }));
      if (!tasks.length) { $('#gO').innerHTML = ''; $('#gN').textContent = 'Add lines like: Design | 2026-01-05 | 7'; return; }
      const min = Math.min(...tasks.map(t => t.s)), max = Math.max(...tasks.map(t => t.s + t.len)), span = max - min, dw = Math.max(8, Math.min(40, 720 / span)), L = 170, W = L + span * dw + 30, H = 50 + tasks.length * 38 + 10, step = Math.max(1, Math.ceil(54 / dw)), day = n => new Date(n * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), col = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#a855f7'];
      let g = ''; for (let i = 0; i <= span; i += step) g += `<line x1="${L + i * dw}" y1="34" x2="${L + i * dw}" y2="${H - 6}" stroke="#e5e7eb"/><text x="${L + i * dw + 2}" y="26" font-size="11" fill="#6b7280">${day(min + i)}</text>`;
      tasks.forEach((t, i) => { const y = 42 + i * 38; g += `<text x="10" y="${y + 18}" font-size="13" fill="#111827">${esc(t.n.slice(0, 22))}</text><rect x="${L + (t.s - min) * dw}" y="${y + 3}" width="${Math.max(4, t.len * dw)}" height="22" rx="6" fill="${col[i % col.length]}"><title>${esc(t.n)}: ${day(t.s)} to ${day(t.s + t.len - 1)}</title></rect>`; });
      $('#gO').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${g}</svg>`; $('#gN').textContent = `${tasks.length} tasks over ${span} days, ends ${day(max - 1)}`; };
    $('#gT').oninput = draw; $('#gP').onclick = () => { const s = $('#gO svg'); s && svgToPng(s, 'gantt.png'); }; $('#gS').onclick = () => { const s = $('#gO svg'); s && U.download('gantt.svg', new XMLSerializer().serializeToString(s), 'image/svg+xml'); }; draw();
  } });

/* ---------- certificate ---------- */
add({ name: 'Certificate Maker', desc: 'Design course, internship and achievement certificates and download them as PDF or PNG', cat: 'business', icon: 'doc', pop: 3, tags: ['APP', 'PDF', 'DESIGN'],
  render(el) {
    const F = [['t', 'HEADING', 'Certificate of Achievement'], ['p', 'LINE ABOVE THE NAME', 'This certificate is proudly presented to'], ['n', 'RECIPIENT NAME', 'Aarav Sharma'], ['d', 'DESCRIPTION', 'for successfully completing the Web Development Internship with dedication and excellent performance.'], ['o', 'ORGANISATION', 'KitGully Academy'], ['s', 'SIGNATORY', 'Program Director'], ['dt', 'DATE', new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })]];
    el.innerHTML = `<div class="opts">${F.map(([k, l, v]) => `<label class="field wide"><span>${l}</span><input class="inp" data-f="${k}" value="${esc(v)}"></label>`).join('')}<label class="field"><span>STYLE</span><select class="inp" id="ctS"><option value="classic">Classic gold</option><option value="modern">Modern</option><option value="minimal">Minimal</option></select></label><label class="field"><span>ACCENT</span><input type="color" id="ctC" value="#a16207"></label></div>
      <div class="row" style="margin:10px 0"><button class="btn primary" id="ctPdf">Download PDF</button><button class="btn" id="ctPng">Download PNG</button></div><canvas id="ctCv" width="1754" height="1240" style="width:100%;border:1px solid var(--line-mid);border-radius:8px"></canvas>`;
    const $ = s => el.querySelector(s), cv = $('#ctCv'), x = cv.getContext('2d'), W = 1754, H = 1240;
    const wrap = (t, y, maxW, lh) => { let line = ''; for (const w of t.split(' ')) { if (x.measureText(line + w).width > maxW && line) { x.fillText(line.trim(), W / 2, y); y += lh; line = ''; } line += w + ' '; } x.fillText(line.trim(), W / 2, y); return y; };
    const draw = () => { const v = {}; el.querySelectorAll('[data-f]').forEach(i => v[i.dataset.f] = i.value); const st = $('#ctS').value, c = $('#ctC').value; x.textAlign = 'center'; x.fillStyle = st === 'classic' ? '#fffdf7' : '#ffffff'; x.fillRect(0, 0, W, H); x.strokeStyle = c;
      if (st === 'classic') { x.lineWidth = 16; x.strokeRect(40, 40, W - 80, H - 80); x.lineWidth = 3; x.strokeRect(72, 72, W - 144, H - 144); [[72, 72], [W - 72, 72], [72, H - 72], [W - 72, H - 72]].forEach(([a, b]) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, 18, 0, 7); x.fill(); }); }
      else if (st === 'modern') { x.fillStyle = c; x.fillRect(0, 0, W, 40); x.fillRect(0, H - 40, W, 40); x.globalAlpha = 0.1; x.beginPath(); x.arc(0, 0, 460, 0, 7); x.arc(W, H, 460, 0, 7); x.fill(); x.globalAlpha = 1; }
      else { x.lineWidth = 2; x.strokeRect(70, 70, W - 140, H - 140); }
      const serif = st === 'modern' ? 'sans-serif' : 'Georgia, serif'; x.fillStyle = c; x.font = `bold 40px ${serif}`; x.fillText(v.o.toUpperCase(), W / 2, 200); x.fillStyle = '#111827'; x.font = `bold 92px ${serif}`; x.fillText(v.t, W / 2, 340, W - 260); x.fillStyle = '#4b5563'; x.font = `34px ${serif}`; x.fillText(v.p, W / 2, 450, W - 300); x.fillStyle = c; x.font = `italic bold 96px ${serif}`; x.fillText(v.n, W / 2, 590, W - 300); x.fillRect(W / 2 - 380, 625, 760, 3); x.fillStyle = '#374151'; x.font = `36px ${serif}`; wrap(v.d, 720, W - 480, 54);
      x.fillStyle = '#111827'; x.font = `32px ${serif}`; x.fillText(v.dt, 460, 1000, 460); x.fillText(v.s, W - 460, 1055, 460); x.fillStyle = '#6b7280'; x.fillRect(250, 1015, 420, 2); x.fillRect(W - 670, 1015, 420, 2); x.font = `24px ${serif}`; x.fillText('Date', 460, 1055); x.fillText('Signature', W - 460, 1092); };
    el.addEventListener('input', draw); $('#ctPng').onclick = () => png(cv, 'certificate.png'); $('#ctPdf').onclick = () => canvasPdf(cv, 'certificate.pdf', 842, 595); draw();
  } });

/* ---------- business card ---------- */
add({ name: 'Business Card Maker', desc: 'Design a business card and download a print-ready image or an A4 sheet of 10 cards', cat: 'business', icon: 'briefcase', pop: 4, tags: ['APP', 'PDF', 'DESIGN'],
  render(el) {
    const F = [['n', 'NAME', 'Priya Verma'], ['r', 'JOB TITLE', 'Product Designer'], ['c', 'COMPANY', 'Studio North'], ['p', 'PHONE', '+91 98765 43210'], ['e', 'EMAIL', 'priya@example.com'], ['w', 'WEBSITE', 'www.example.com'], ['a', 'ADDRESS', 'Hyderabad, India']];
    const S = load('kg-bizcard', {});
    el.innerHTML = `<div class="opts">${F.map(([k, l, v]) => `<label class="field"><span>${l}</span><input class="inp" data-f="${k}" value="${esc(S[k] ?? v)}"></label>`).join('')}<label class="field"><span>LAYOUT</span><select class="inp" id="bcL"><option value="side">Colour side bar</option><option value="dark">Dark</option><option value="center">Centred</option></select></label><label class="field"><span>COLOUR</span><input type="color" id="bcC" value="${S.col || '#4f46e5'}"></label></div>
      <canvas id="bcCv" width="1050" height="600" style="width:100%;max-width:620px;display:block;margin:14px auto;border:1px solid var(--line-mid);border-radius:10px"></canvas><div class="row" style="justify-content:center"><button class="btn primary" id="bcPdf">A4 sheet of 10 (PDF)</button><button class="btn" id="bcPng">Single card (PNG)</button></div><div class="note">Card size 3.5 × 2 inches at 300 dpi.</div>`;
    const $ = s => el.querySelector(s), cv = $('#bcCv'), x = cv.getContext('2d');
    if (S.layout) $('#bcL').value = S.layout;
    const draw = () => { const v = {}; el.querySelectorAll('[data-f]').forEach(i => v[i.dataset.f] = i.value); const l = $('#bcL').value, c = $('#bcC').value; save('kg-bizcard', Object.assign({ layout: l, col: c }, v)); const W = 1050, H = 600; x.textAlign = 'left'; x.fillStyle = l === 'dark' ? '#111827' : '#ffffff'; x.fillRect(0, 0, W, H); const ink = l === 'dark' ? '#f9fafb' : '#111827', soft = l === 'dark' ? '#9ca3af' : '#4b5563';
      if (l === 'center') { x.textAlign = 'center'; x.fillStyle = c; x.fillRect(0, 0, W, 18); x.fillRect(0, H - 18, W, 18); x.fillStyle = ink; x.font = 'bold 66px sans-serif'; x.fillText(v.n, W / 2, 165, W - 80); x.fillStyle = c; x.font = '34px sans-serif'; x.fillText([v.r, v.c].filter(Boolean).join('  ·  '), W / 2, 225, W - 80); x.fillStyle = soft; x.font = '30px sans-serif'; [v.p, v.e, v.w, v.a].filter(Boolean).forEach((t, i) => x.fillText(t, W / 2, 335 + i * 52, W - 80)); }
      else { const X = l === 'side' ? 380 : 80; if (l === 'side') { x.fillStyle = c; x.fillRect(0, 0, 320, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 130px sans-serif'; x.fillText((v.c || v.n).split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase(), 160, 320); x.font = 'bold 30px sans-serif'; x.fillText(v.c, 160, 400, 280); x.textAlign = 'left'; } else { x.fillStyle = c; x.fillRect(80, 250, 120, 10); x.textAlign = 'right'; x.font = 'bold 34px sans-serif'; x.fillText(v.c, W - 70, 90, 500); x.textAlign = 'left'; } x.fillStyle = ink; x.font = 'bold 62px sans-serif'; x.fillText(v.n, X, 150, W - X - 50); x.fillStyle = c; x.font = '34px sans-serif'; x.fillText(v.r, X, 208, W - X - 50); x.fillStyle = soft; x.font = '30px sans-serif'; [v.p, v.e, v.w, v.a].filter(Boolean).forEach((t, i) => x.fillText(t, X, 340 + i * 56, W - X - 50)); } };
    el.addEventListener('input', draw);
    $('#bcPng').onclick = () => png(cv, 'business-card.png');
    $('#bcPdf').onclick = () => canvasPdf(cv, 'business-cards-a4.pdf', 595.28, 841.89, (page, img) => { const w = 252, h = 144, ox = (595.28 - w * 2) / 2, oy = (841.89 - h * 5) / 2; for (let r = 0; r < 5; r++) for (let q = 0; q < 2; q++) page.drawImage(img, { x: ox + q * w, y: oy + r * h, width: w, height: h }); });
    draw();
  } });

/* ---------- mind map ---------- */
add({ name: 'Mind Map Maker', desc: 'Type an indented outline and get a colourful mind map you can download', cat: 'student', icon: 'grad', pop: 8, tags: ['APP', 'DIAGRAM'],
  render(el) {
    let text = load('kg-mindmap', 'Study plan\n  Maths\n    Algebra\n    Calculus\n  Science\n    Physics\n    Chemistry\n  English\n    Essay practice\n    Vocabulary');
    el.innerHTML = `<div class="field wide"><span>OUTLINE (indent with spaces to make branches)</span><textarea class="inp mono" id="mT" rows="9" spellcheck="false"></textarea></div><div class="row" style="margin:10px 0"><button class="btn sm primary" id="mP">Download PNG</button><button class="btn sm" id="mS">Download SVG</button></div><div id="mO" style="overflow:auto;background:#fff;border-radius:12px"></div>`;
    const $ = s => el.querySelector(s); $('#mT').value = text;
    $('#mT').onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, a = t.selectionStart; t.setRangeText('  ', a, t.selectionEnd, 'end'); draw(); } };
    const draw = () => { save('kg-mindmap', $('#mT').value); const lines = $('#mT').value.split('\n').filter(l => l.trim()).slice(0, 150); if (!lines.length) { $('#mO').innerHTML = ''; return; }
      const root = { t: lines[0].trim(), kids: [] }, stack = [[-1, root]];
      lines.slice(1).forEach(l => { const d = l.match(/^[ \t]*/)[0].replace(/\t/g, '  ').length, n = { t: l.trim(), kids: [] }; while (stack.length > 1 && stack[stack.length - 1][0] >= d) stack.pop(); stack[stack.length - 1][1].kids.push(n); stack.push([d, n]); });
      let leaf = 0, depth = 0; const lay = (n, d) => { n.d = d; depth = Math.max(depth, d); if (!n.kids.length) n.y = leaf++ * 46 + 30; else { n.kids.forEach(k => lay(k, d + 1)); n.y = (n.kids[0].y + n.kids[n.kids.length - 1].y) / 2; } }; lay(root, 0);
      const col = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#a855f7', '#ef4444'], W = (depth + 1) * 210 + 20, H = Math.max(1, leaf) * 46 + 20; let edges = '', nodes = '';
      const walk = (n, c) => { const x = n.d * 210 + 15; nodes += `<rect x="${x}" y="${n.y - 17}" width="170" height="34" rx="17" fill="${n.d === 0 ? '#111827' : c}" fill-opacity="${n.d > 1 ? 0.18 : 1}"/><text x="${x + 85}" y="${n.y + 5}" text-anchor="middle" font-size="13" font-weight="${n.d < 2 ? 700 : 500}" fill="${n.d > 1 ? '#111827' : '#fff'}">${esc(n.t.length > 24 ? n.t.slice(0, 23) + '…' : n.t)}</text>`; n.kids.forEach((k, i) => { const cc = n.d === 0 ? col[i % col.length] : c, kx = k.d * 210 + 15; edges += `<path d="M${x + 170} ${n.y} C ${x + 195} ${n.y}, ${kx - 25} ${k.y}, ${kx} ${k.y}" fill="none" stroke="${cc}" stroke-width="2.5"/>`; walk(k, cc); }); }; walk(root, '#111827');
      $('#mO').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${edges}${nodes}</svg>`; };
    $('#mT').oninput = draw; $('#mP').onclick = () => { const s = $('#mO svg'); s && svgToPng(s, 'mind-map.png'); }; $('#mS').onclick = () => { const s = $('#mO svg'); s && U.download('mind-map.svg', new XMLSerializer().serializeToString(s), 'image/svg+xml'); }; draw();
  } });

/* ---------- flowchart ---------- */
add({ name: 'Flowchart Maker', desc: 'Write arrows like "Start -> Check -> Done" and get a clean flowchart', cat: 'developer', icon: 'git', pop: 12, tags: ['APP', 'DIAGRAM'],
  render(el) {
    let text = load('kg-flow', 'Start -> Enter password\nEnter password -> Correct?\nCorrect? -> Show dashboard : yes\nCorrect? -> Show error : no\nShow error -> Try again\nShow dashboard -> End');
    el.innerHTML = `<div class="field wide"><span>STEPS (A -> B, add " : label" for the arrow; steps ending in ? become diamonds)</span><textarea class="inp mono" id="fcT" rows="8" spellcheck="false"></textarea></div><div class="row" style="margin:10px 0"><button class="btn sm primary" id="fcP">Download PNG</button><button class="btn sm" id="fcS">Download SVG</button></div><div id="fcO" style="overflow:auto;background:#fff;border-radius:12px;text-align:center"></div>`;
    const $ = s => el.querySelector(s); $('#fcT').value = text;
    const draw = () => { save('kg-flow', $('#fcT').value); const nodes = [], edges = [], id = n => { let i = nodes.findIndex(v => v.t === n); if (i < 0) { i = nodes.length; nodes.push({ t: n, lv: 0 }); } return i; };
      $('#fcT').value.split('\n').slice(0, 120).forEach(l => { const m = /^(.*?)(?:\s+:\s+(.*))?$/.exec(l.trim()), parts = m[1].split(/\s*(?:->|→)\s*/).filter(Boolean); parts.forEach((p, i) => { const a = id(p); if (i) edges.push({ a: id(parts[i - 1]), b: a, label: i === parts.length - 1 ? m[2] || '' : '' }); }); });
      if (!nodes.length) { $('#fcO').innerHTML = ''; return; }
      const state = nodes.map(() => 0), back = new Set(); const dfs = i => { state[i] = 1; edges.forEach(e => { if (e.a !== i) return; if (state[e.b] === 1) back.add(e); else if (!state[e.b]) dfs(e.b); }); state[i] = 2; }; nodes.forEach((_, i) => { if (!state[i]) dfs(i); });
      for (let k = 0; k < nodes.length; k++) edges.forEach(e => { if (!back.has(e) && nodes[e.b].lv <= nodes[e.a].lv) nodes[e.b].lv = nodes[e.a].lv + 1; });
      const levels = []; nodes.forEach(n => (levels[n.lv] = levels[n.lv] || []).push(n)); const rows = levels.filter(Boolean), widest = Math.max(...rows.map(r => r.length)), W = Math.max(420, widest * 210 + 80), H = rows.length * 110 + 30;
      rows.forEach((r, y) => r.forEach((n, i) => { n.x = (W - r.length * 210) / 2 + i * 210 + 105; n.y = y * 110 + 45; }));
      let g = '<defs><marker id="fcA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#475569"/></marker></defs>';
      edges.forEach(e => { const a = nodes[e.a], b = nodes[e.b], up = back.has(e) || b.y <= a.y, d = up ? `M${a.x + 82} ${a.y} C ${a.x + 150} ${a.y}, ${b.x + 150} ${b.y}, ${b.x + 84} ${b.y}` : `M${a.x} ${a.y + 26} L ${b.x} ${b.y - 28}`; g += `<path d="${d}" fill="none" stroke="#475569" stroke-width="1.8" marker-end="url(#fcA)"/>`; if (e.label) g += `<text x="${up ? Math.max(a.x, b.x) + 130 : (a.x + b.x) / 2 + 8}" y="${(a.y + b.y) / 2 + 2}" font-size="12" fill="#6366f1" font-weight="700">${esc(e.label)}</text>`; });
      nodes.forEach(n => { const q = /\?$/.test(n.t), end = /^(start|end|stop)$/i.test(n.t), label = n.t.length > 24 ? n.t.slice(0, 23) + '…' : n.t; g += q ? `<path d="M${n.x} ${n.y - 32}L${n.x + 92} ${n.y}L${n.x} ${n.y + 32}L${n.x - 92} ${n.y}Z" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/>` : `<rect x="${n.x - 82}" y="${n.y - 25}" width="164" height="50" rx="${end ? 25 : 8}" fill="${end ? '#dcfce7' : '#eef2ff'}" stroke="${end ? '#16a34a' : '#6366f1'}" stroke-width="1.8"/>`; g += `<text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-size="13" fill="#111827">${esc(label)}</text>`; });
      $('#fcO').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${g}</svg>`; };
    $('#fcT').oninput = draw; $('#fcP').onclick = () => { const s = $('#fcO svg'); s && svgToPng(s, 'flowchart.png'); }; $('#fcS').onclick = () => { const s = $('#fcO svg'); s && U.download('flowchart.svg', new XMLSerializer().serializeToString(s), 'image/svg+xml'); }; draw();
  } });

/* ---------- drum machine ---------- */
add({ name: 'Drum Machine', desc: 'Program beats on a 16-step sequencer with synthesised drums', cat: 'media', icon: 'play', pop: 9, tags: ['APP', 'MUSIC'],
  render(el) {
    const NAMES = ['Kick', 'Snare', 'Hi-hat', 'Clap', 'Tom'];
    let S = load('kg-drums', null); if (!S || !S.g) { S = { bpm: 100, g: NAMES.map(() => Array(16).fill(0)) }; [0, 4, 8, 12].forEach(i => S.g[0][i] = 1); [4, 12].forEach(i => S.g[1][i] = 1); [0, 2, 4, 6, 8, 10, 12, 14].forEach(i => S.g[2][i] = 1); }
    el.innerHTML = `<div class="row"><button class="btn primary" id="dP">▶ Play</button><label class="field"><span>TEMPO: <b id="dB"></b> BPM</span><input type="range" id="dT" min="60" max="200" value="${S.bpm}"></label><button class="btn sm" id="dR">Random beat</button><button class="btn sm" id="dC">Clear</button></div><div style="overflow-x:auto;margin-top:14px"><div id="dG" style="display:grid;grid-template-columns:70px repeat(16,minmax(26px,1fr));gap:4px;min-width:560px"></div></div>`;
    const $ = s => el.querySelector(s); let ac = null, timer = null, step = 0, noise = null;
    const draw = () => { $('#dG').innerHTML = NAMES.map((n, r) => `<span style="align-self:center;font-weight:700;font-size:13px">${n}</span>` + S.g[r].map((v, c) => `<button type="button" data-r="${r}" data-c="${c}" aria-label="${n} step ${c + 1}" style="height:36px;border-radius:7px;border:1.5px solid var(--line-mid);cursor:pointer;background:${v ? ['#ef4444', '#f59e0b', '#10b981', '#6366f1', '#ec4899'][r] : Math.floor(c / 4) % 2 ? 'var(--surface-2)' : 'transparent'}"></button>`).join('')).join(''); $('#dB').textContent = S.bpm; save('kg-drums', S); };
    const hit = (r, t) => { const g = ac.createGain(); g.connect(ac.destination); const env = (v, d) => { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); };
      if (r === 0 || r === 4) { const o = ac.createOscillator(); o.frequency.setValueAtTime(r ? 220 : 150, t); o.frequency.exponentialRampToValueAtTime(r ? 90 : 40, t + 0.15); env(r ? 0.6 : 1, r ? 0.3 : 0.4); o.connect(g); o.start(t); o.stop(t + 0.45); }
      else { const s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = r === 2 ? 'highpass' : 'bandpass'; f.frequency.value = r === 2 ? 7000 : r === 1 ? 1800 : 1100; s.connect(f); f.connect(g); env(r === 2 ? 0.35 : 0.8, r === 2 ? 0.05 : r === 1 ? 0.18 : 0.12); s.start(t); s.stop(t + 0.25); } };
    const stop = () => { clearTimeout(timer); timer = null; $('#dP') && ($('#dP').textContent = '▶ Play'); el.querySelectorAll('[data-c]').forEach(b => b.style.outline = ''); };
    const tick = () => { if (!el.isConnected || !$('#dG')) { clearTimeout(timer); ac && ac.close(); return; } S.g.forEach((row, r) => { if (row[step]) hit(r, ac.currentTime + 0.02); }); el.querySelectorAll('[data-c]').forEach(b => b.style.outline = +b.dataset.c === step ? '2px solid var(--ink)' : ''); step = (step + 1) % 16; timer = setTimeout(tick, 60000 / S.bpm / 4); };
    $('#dP').onclick = () => { if (timer) return stop(); if (!ac || ac.state === 'closed') { ac = new AudioContext(); noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } ac.resume(); step = 0; $('#dP').textContent = '■ Stop'; tick(); };
    $('#dG').onclick = e => { const b = e.target.closest('[data-r]'); if (b) { S.g[+b.dataset.r][+b.dataset.c] ^= 1; draw(); } };
    $('#dT').oninput = () => { S.bpm = +$('#dT').value; $('#dB').textContent = S.bpm; save('kg-drums', S); };
    $('#dR').onclick = () => { const p = [0.25, 0.15, 0.55, 0.08, 0.1]; S.g = p.map((q, r) => Array.from({ length: 16 }, (_, c) => (r === 0 && c % 8 === 0) || Math.random() < q ? 1 : 0)); draw(); };
    $('#dC').onclick = () => { S.g = NAMES.map(() => Array(16).fill(0)); draw(); };
    draw();
    return () => { clearTimeout(timer); ac && ac.state !== 'closed' && ac.close(); };
  } });

/* ---------- collage ---------- */
add({ name: 'Photo Collage Maker', desc: 'Combine several photos into a grid collage with spacing and background colour', cat: 'images', icon: 'image', pop: 5, tags: ['APP', 'IMAGE'],
  render(el) {
    el.innerHTML = `<div id="coIn"></div><div class="opts" style="margin-top:12px"><label class="field"><span>COLUMNS</span><select class="inp" id="coC"><option value="0">Automatic</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label><label class="field"><span>TILE SHAPE</span><select class="inp" id="coA"><option value="1">Square</option><option value="1.3333">Landscape 4:3</option><option value="0.75">Portrait 3:4</option><option value="1.7778">Wide 16:9</option></select></label><label class="field"><span>WIDTH (PX)</span><select class="inp" id="coW"><option>1200</option><option selected>2000</option><option>3000</option></select></label><label class="field"><span>GAP</span><input type="range" id="coG" min="0" max="80" value="20"></label><label class="field"><span>BACKGROUND</span><input type="color" id="coB" value="#ffffff"></label></div>
      <div class="row" style="margin:10px 0"><button class="btn primary" id="coD" disabled>Download collage</button><button class="btn" id="coS" disabled>Shuffle</button><button class="btn" id="coX" disabled>Clear</button><span class="note" id="coN" style="margin:0">Add 2 to 25 photos.</span></div><canvas id="coCv" style="max-width:100%;border-radius:10px" width="1" height="1"></canvas>`;
    const $ = s => el.querySelector(s), cv = $('#coCv'); let imgs = [];
    const draw = () => { const on = imgs.length > 0; $('#coD').disabled = $('#coS').disabled = $('#coX').disabled = !on; if (!on) { cv.width = cv.height = 1; $('#coN').textContent = 'Add 2 to 25 photos.'; return; } const cols = +$('#coC').value || Math.ceil(Math.sqrt(imgs.length)), rows = Math.ceil(imgs.length / cols), W = +$('#coW').value, g = +$('#coG').value, tw = (W - g * (cols + 1)) / cols, th = tw / +$('#coA').value, H = Math.round(rows * th + g * (rows + 1)); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = $('#coB').value; x.fillRect(0, 0, W, H); imgs.forEach((im, i) => { const inRow = i >= (rows - 1) * cols ? imgs.length - (rows - 1) * cols : cols, off = (cols - inRow) * (tw + g) / 2, px = g + (i % cols) * (tw + g) + off, py = g + Math.floor(i / cols) * (th + g), k = Math.max(tw / im.naturalWidth, th / im.naturalHeight), sw = tw / k, sh = th / k; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, px, py, tw, th); }); $('#coN').textContent = `${imgs.length} photos · ${W} × ${H} px`; };
    TB.pdf.dropZone($('#coIn'), { accept: 'image/*', multiple: true, label: 'Drop photos here or click to choose (pick several)', onFiles: async fs => { for (const f of [...fs]) { if (imgs.length >= 25) break; try { imgs.push(await U.loadImage(await U.readFile(f, 'dataurl'))); } catch { toast('Could not open ' + f.name); } } draw(); } });
    ['#coC', '#coA', '#coW', '#coG', '#coB'].forEach(s => $(s).addEventListener('input', draw));
    $('#coS').onclick = () => { imgs.sort(() => Math.random() - 0.5); draw(); };
    $('#coX').onclick = () => { imgs = []; draw(); };
    $('#coD').onclick = () => cv.toBlob(b => U.download('collage.jpg', b), 'image/jpeg', 0.93);
  } });

/* ---------- reflex tests ---------- */
add({ name: 'Reaction Time Test', desc: 'Test how fast you react when the screen turns green', pop: 12, tags: ['APP', 'FUN'],
  render(el) {
    el.innerHTML = `<button id="rtB" style="width:100%;height:300px;border:0;border-radius:18px;font-size:1.7em;font-weight:800;color:#fff;background:#2563eb;cursor:pointer;touch-action:manipulation">Click to start</button><div id="rtS" style="margin-top:12px"></div>`;
    const b = el.querySelector('#rtB'); let state = 'idle', t0 = 0, timer = null; const times = [];
    const set = (s, text, bg) => { state = s; b.textContent = text; b.style.background = bg; };
    b.onpointerdown = () => { if (state === 'idle' || state === 'result') { set('wait', 'Wait for green…', '#dc2626'); timer = setTimeout(() => { set('go', 'CLICK!', '#16a34a'); t0 = performance.now(); }, 1500 + Math.random() * 3000); } else if (state === 'wait') { clearTimeout(timer); set('result', 'Too soon! Click to try again', '#d97706'); } else { const ms = Math.round(performance.now() - t0); times.push(ms); set('result', `${ms} ms · click to go again`, '#2563eb'); el.querySelector('#rtS').innerHTML = U.kv([['Attempts', String(times.length)], ['Best', Math.min(...times) + ' ms'], ['Average', Math.round(times.reduce((a, v) => a + v, 0) / times.length) + ' ms']]); } };
    return () => clearTimeout(timer);
  } });
add({ name: 'Click Speed Test (CPS)', slug: 'click-speed-test', desc: 'Count how many times you can click per second', pop: 11, tags: ['APP', 'FUN'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>DURATION</span><select class="inp" id="csD"><option value="1">1 second</option><option value="5" selected>5 seconds</option><option value="10">10 seconds</option><option value="30">30 seconds</option></select></label></div><button id="csB" style="width:100%;height:280px;border:0;border-radius:18px;font-size:1.7em;font-weight:800;color:#fff;background:#7c3aed;cursor:pointer;margin-top:12px;touch-action:manipulation;user-select:none">Click here to start</button><div id="csR" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s), b = $('#csB'); let n = 0, running = false, locked = false, timer = null, end = 0, best = load('kg-cps', 0);
    b.onpointerdown = () => { if (locked) return; const dur = +$('#csD').value; if (!running) { running = true; n = 0; end = Date.now() + dur * 1000; timer = setInterval(() => { const left = (end - Date.now()) / 1000; if (left <= 0) { clearInterval(timer); running = false; locked = true; const cps = n / dur; best = Math.max(best, cps); save('kg-cps', best); b.textContent = `${cps.toFixed(2)} clicks per second`; $('#csR').innerHTML = U.kv([['Clicks', String(n)], ['Time', dur + ' s'], ['Your best', best.toFixed(2) + ' CPS']]); setTimeout(() => { locked = false; b.textContent = 'Click to try again'; }, 1500); } else b.textContent = `${n} clicks · ${left.toFixed(1)} s`; }, 50); } n++; };
    return () => clearInterval(timer);
  } });

/* ---------- team generator ---------- */
add({ name: 'Random Team Generator', desc: 'Split a list of names into fair random teams or pairs', pop: 10, tags: ['APP', 'RANDOM'],
  render(el) {
    el.innerHTML = `<div class="field wide"><span>NAMES (one per line)</span><textarea class="inp" id="tgN" rows="8">Aarav\nDiya\nKabir\nMeera\nRohan\nSaanvi\nVikram\nAnanya\nIshaan\nRiya</textarea></div><div class="opts" style="margin-top:10px"><label class="field"><span>SPLIT BY</span><select class="inp" id="tgM"><option value="teams">Number of teams</option><option value="size">People per team</option></select></label><label class="field"><span>NUMBER</span><input class="inp" type="number" id="tgK" value="3" min="1" style="width:90px"></label><button class="btn primary" id="tgGo">Make teams</button><button class="btn" id="tgCp">Copy</button></div><div id="tgO" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:14px"></div>`;
    const $ = s => el.querySelector(s); let out = '';
    const go = () => { const names = $('#tgN').value.split('\n').map(s => s.trim()).filter(Boolean); if (names.length < 2) return toast('Add at least two names'); for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; } const k = Math.max(1, Math.floor(+$('#tgK').value || 1)), n = Math.min(names.length, $('#tgM').value === 'teams' ? k : Math.ceil(names.length / k)), teams = Array.from({ length: n }, () => []); names.forEach((m, i) => teams[i % n].push(m)); $('#tgO').innerHTML = teams.map((t, i) => `<div style="border:1px solid var(--line-mid);border-radius:12px;padding:12px;background:var(--surface-2)"><b>Team ${i + 1}</b><div>${t.map(esc).join('<br>')}</div></div>`).join(''); out = teams.map((t, i) => `Team ${i + 1}: ${t.join(', ')}`).join('\n'); };
    $('#tgGo').onclick = go; $('#tgCp').onclick = () => out && U.copy(out); go();
  } });

/* ---------- clock ---------- */
add({ name: 'Full Screen Clock', desc: 'A big clean digital clock with the date, perfect for a second screen', pop: 13, tags: ['APP', 'TIME'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="check"><input type="checkbox" id="clH">24-hour</label><label class="check"><input type="checkbox" id="clS" checked>Show seconds</label><label class="field"><span>COLOUR</span><input type="color" id="clC" value="#38bdf8"></label><button class="btn primary" id="clF">Full screen</button></div><div id="clB" style="background:#020617;border-radius:18px;margin-top:12px;min-height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px"><div id="clT" style="font:800 clamp(48px,13vw,190px)/1.05 var(--font-mono);letter-spacing:-.02em"></div><div id="clD" style="color:#94a3b8;font-size:clamp(15px,2.4vw,30px);margin-top:8px"></div></div>`;
    const $ = s => el.querySelector(s);
    const tick = () => { const n = new Date(); if (!$('#clT')) return; $('#clT').textContent = n.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: $('#clS').checked ? '2-digit' : undefined, hour12: !$('#clH').checked }); $('#clT').style.color = $('#clC').value; $('#clD').textContent = n.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
    const timer = setInterval(() => { if (!el.isConnected) return clearInterval(timer); tick(); }, 250);
    el.addEventListener('input', tick); $('#clF').onclick = () => $('#clB').requestFullscreen?.(); tick();
    return () => clearInterval(timer);
  } });
})();
