/* Last batch of new tools: Compress Image to Target Size, Passport Photo Maker, UPI QR, Bulk QR, Rent Receipt, Resignation Letter. */
'use strict';
(function () {
const stem = n => n.replace(/\.[^.]+$/, '');
const sel = (label, id, value, options) => ({ id, label, type: 'select', value, options });
const num = (label, id, value, extra = {}) => Object.assign({ id, label, type: 'number', value, step: 'any', width: 110 }, extra);
const txt = (label, id, value, extra = {}) => Object.assign({ id, label, type: 'text', value }, extra);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dl = (b, name) => U.download(name, b instanceof Blob ? b : new Blob([b]));

/* ---------- plain text to PDF (Helvetica, A4, wrapped) ---------- */
async function textPdf(text, title) {
  const { PDFDocument, StandardFonts, rgb } = await TB.pdf.pdfLib(), pdf = await PDFDocument.create(), f = await pdf.embedFont(StandardFonts.Helvetica), fb = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(title || 'Document'); pdf.setCreator('KitGully');
  const W = 595.28, H = 841.89, M = 64, size = 11.5, lh = 17, maxW = W - 2 * M, clean = s => s.replace(/₹/g, 'Rs.').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
  let page = pdf.addPage([W, H]), y = H - M;
  for (const raw of clean(text).split(/\r?\n/)) {
    const bold = /^\*\*(.*)\*\*$/.exec(raw), line = bold ? bold[1] : raw, font = bold ? fb : f; if (!line.trim()) { y -= lh * 0.6; continue; }
    let cur = ''; const out = [];
    for (const w of line.split(/(\s+)/)) { if (font.widthOfTextAtSize((cur + w).trimEnd(), size) > maxW && cur.trim()) { out.push(cur.trimEnd()); cur = w.trimStart(); } else cur += w; }
    if (cur.trim()) out.push(cur.trimEnd());
    for (const l of out) { if (y < M) { page = pdf.addPage([W, H]); y = H - M; } page.drawText(l, { x: M, y, size, font, color: rgb(0.1, 0.1, 0.12) }); y -= lh; }
  }
  return pdf.save();
}

/* ---------- Compress image to a target size ---------- */
const scaled = (c, k) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k)); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o; };
TB.imgTool({ name: 'Compress Image to Target Size (KB)', desc: 'Shrink a JPG or WebP photo to exactly under 20, 50, 100 or 200 KB for exam forms and uploads', pop: 2, suffix: '-compressed', format: false, multiple: true, action: 'Download',
  options: [num('Target size (KB)', 'kb', 100, { min: 5, max: 5000, width: 120 }), sel('Output format', 'fmt', 'jpg', [['jpg', 'JPG (best for photos and forms)'], ['webp', 'WebP (smaller)']]), { id: 'bg', label: 'Background for transparent images', type: 'color', value: '#ffffff' }],
  outFmt: v => v.fmt,
  async process(c, v) {
    const target = Math.max(5, v.kb) * 1024, enc = TB.img.encode, f = v.fmt === 'webp' ? 'webp' : 'jpg'; let best = null;
    for (let s = 1, n = 0; n < 16; n++, s *= 0.87) {
      const cv = s === 1 ? c : scaled(c, s); if (cv.width < 24 || cv.height < 24) break;
      if ((await enc(cv, f, { q: 4, bg: v.bg })).size > target) continue;
      let lo = 4, hi = 96;
      for (let i = 0; i < 8; i++) { const mid = Math.round((lo + hi) / 2); if ((await enc(cv, f, { q: mid, bg: v.bg })).size <= target) lo = mid; else hi = mid - 1; if (lo >= hi) break; }
      const score = lo / 100 * Math.sqrt(s); if (!best || score > best.score) best = { cv, q: lo, score };
      if (lo >= 45) break;
    }
    if (best) { v.q = best.q; return { canvas: best.cv }; }
    throw new Error(`Could not get this image under ${v.kb} KB. Try a larger target.`);
  } });

/* ---------- Passport photo maker ---------- */
const PHOTO = { in: ['India passport / visa (35 × 45 mm)', 35, 45], us: ['US passport (2 × 2 inch, 51 × 51 mm)', 50.8, 50.8], eu: ['UK, EU, Schengen (35 × 45 mm)', 35, 45], cn: ['China visa (33 × 48 mm)', 33, 48], ex: ['Exam / ID card (25 × 35 mm)', 25, 35], st: ['Stamp size (20 × 25 mm)', 20, 25], pan: ['PAN / Aadhaar style (25 × 35 mm)', 25, 35] };
TB.imgTool({ name: 'Passport Photo Maker', desc: 'Crop a photo to passport, visa or ID size and print copies on a 6 × 4 inch sheet', pop: 3, suffix: '-passport', format: false, multiple: false, action: 'Download',
  hint: 'Use a plain, well-lit photo facing the camera. Move the sliders so the face sits in the middle with a little space above the head.',
  options: [sel('Photo size', 'p', 'in', Object.entries(PHOTO).map(([k, v]) => [k, v[0]])), sel('Output', 'o', 'sheet', [['single', 'One photo'], ['sheet', 'Sheet of copies on 6 × 4 inch (4 × 6) paper'], ['a4', 'Sheet of copies on A4']]), num('Zoom %', 'z', 100, { min: 50, max: 400 }), num('Move left / right', 'x', 0, { min: -100, max: 100 }), num('Move up / down', 'y', 0, { min: -100, max: 100 }), num('Border (px) around each photo', 'b', 2, { min: 0, max: 30 }), { id: 'bg', label: 'Background colour', type: 'color', value: '#ffffff' }, sel('Quality (DPI)', 'd', '300', [['200', '200 dpi'], ['300', '300 dpi (print)'], ['600', '600 dpi']])],
  outFmt: () => 'jpg',
  process(c, v) {
    const [, wm, hm] = PHOTO[v.p], dpi = +v.d, pw = Math.round(wm / 25.4 * dpi), ph = Math.round(hm / 25.4 * dpi);
    const one = document.createElement('canvas'); one.width = pw; one.height = ph; const x = one.getContext('2d'); x.fillStyle = v.bg; x.fillRect(0, 0, pw, ph);
    const ar = pw / ph, base = c.width / c.height > ar ? c.height * ar : c.width, bh = base / ar, k = Math.max(0.1, v.z / 100), sw = base / k, sh = bh / k;
    const sx = Math.min(Math.max(0, (c.width - sw) / 2 - v.x / 100 * c.width / 2), Math.max(0, c.width - sw)), sy = Math.min(Math.max(0, (c.height - sh) / 2 - v.y / 100 * c.height / 2), Math.max(0, c.height - sh));
    x.imageSmoothingQuality = 'high'; x.drawImage(c, sx, sy, Math.min(sw, c.width), Math.min(sh, c.height), 0, 0, pw, ph);
    if (v.b > 0) { x.strokeStyle = '#d0d0d0'; x.lineWidth = v.b; x.strokeRect(v.b / 2, v.b / 2, pw - v.b, ph - v.b); }
    if (v.o === 'single') return { canvas: one, note: `${wm} × ${hm} mm at ${dpi} dpi = ${pw} × ${ph} px` };
    const [SW, SH] = v.o === 'a4' ? [Math.round(210 / 25.4 * dpi), Math.round(297 / 25.4 * dpi)] : [Math.round(6 * dpi), Math.round(4 * dpi)], gap = Math.round(dpi * 0.06);
    const sheet = document.createElement('canvas'); sheet.width = SW; sheet.height = SH; const s = sheet.getContext('2d'); s.fillStyle = '#ffffff'; s.fillRect(0, 0, SW, SH);
    const cols = Math.max(1, Math.floor((SW - gap) / (pw + gap))), rows = Math.max(1, Math.floor((SH - gap) / (ph + gap))), ox = Math.round((SW - (cols * pw + (cols - 1) * gap)) / 2), oy = Math.round((SH - (rows * ph + (rows - 1) * gap)) / 2);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) s.drawImage(one, ox + q * (pw + gap), oy + r * (ph + gap));
    return { canvas: sheet, note: `${cols * rows} photos of ${wm} × ${hm} mm on one sheet, ${SW} × ${SH} px at ${dpi} dpi. Print at 100% / actual size.` };
  } });

/* ---------- UPI QR ---------- */
function qrTool(o) { TB.add(Object.assign({ cat: 'business', icon: 'grid', tags: ['BUSINESS', 'QR'] }, o)); }
const pngBlob = c => new Promise(r => c.toBlob(r, 'image/png'));
qrTool({ name: 'UPI QR Code Generator', slug: 'upi-qr-code-generator', desc: 'Make a UPI payment QR for your UPI ID, with an optional amount and note, for shops and invoices', pop: 2,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>UPI ID (VPA)</span><input class="inp mono" id="uId" placeholder="name@okbank" value="" style="min-width:230px"></label><label class="field"><span>PAYEE NAME</span><input class="inp" id="uName" placeholder="Shop or your name"></label><label class="field"><span>AMOUNT (optional)</span><input class="inp" id="uAmt" type="number" min="0" step="0.01" placeholder="any amount" style="width:130px"></label><label class="field"><span>NOTE (optional)</span><input class="inp" id="uNote" placeholder="Invoice 123" maxlength="50"></label>
      <label class="field"><span>SIZE (PX)</span><input class="inp" id="uSize" type="number" value="512" min="128" max="2048" step="64" style="width:90px"></label><label class="field"><span>CAPTION</span><select class="inp" id="uCap"><option value="1">Show name and UPI ID under the QR</option><option value="0">QR only</option></select></label></div>
      <div style="display:flex;justify-content:center;margin:14px 0"><div id="uOut" style="background:#fff;border:2px solid var(--ink);border-radius:14px;padding:12px;max-width:380px;width:100%;text-align:center"><canvas id="uCv" style="max-width:100%"></canvas></div></div>
      <div class="row"><button class="btn primary" id="uPng">Download PNG</button><button class="btn" id="uCp">Copy UPI link</button></div><div class="note" id="uNt" style="margin-top:10px"></div>`;
    const $ = s => el.querySelector(s); let link = '';
    const draw = () => {
      const id = $('#uId').value.trim(), nt = $('#uNt'); const cv = $('#uCv'), x = cv.getContext('2d');
      if (!/^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,64}$/.test(id)) { nt.className = 'note'; nt.textContent = 'Type your UPI ID like name@okbank to make the QR.'; cv.width = cv.height = 1; link = ''; return; }
      const e = encodeURIComponent, amt = +$('#uAmt').value; link = `upi://pay?pa=${e(id)}&pn=${e($('#uName').value.trim() || id)}${amt > 0 ? `&am=${amt.toFixed(2)}` : ''}&cu=INR${$('#uNote').value.trim() ? `&tn=${e($('#uNote').value.trim())}` : ''}`;
      const S = Math.min(2048, Math.max(128, +$('#uSize').value || 512)), q = TB.QR.encode(link, 'M'), sc = Math.max(2, Math.floor(S / (q.size + 4))), qc = TB.qrCanvas(q, sc, 2, '#000000', '#ffffff'), cap = $('#uCap').value === '1', pad = cap ? Math.round(qc.width * 0.2) : 0;
      cv.width = qc.width; cv.height = qc.height + pad; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(qc, 0, 0);
      if (cap) { x.fillStyle = '#111'; x.textAlign = 'center'; x.font = `700 ${Math.round(qc.width * 0.05)}px sans-serif`; x.fillText(($('#uName').value.trim() || 'Pay with UPI').slice(0, 40), cv.width / 2, qc.height + pad * 0.42); x.font = `${Math.round(qc.width * 0.04)}px sans-serif`; x.fillStyle = '#555'; x.fillText(id, cv.width / 2, qc.height + pad * 0.78); }
      nt.className = 'note'; nt.textContent = amt > 0 ? `Customers will pay exactly ${amt.toFixed(2)} rupees.` : 'No amount set: the customer types the amount. Scan it with any UPI app.';
    };
    el.addEventListener('input', draw); draw();
    $('#uPng').onclick = async () => { if (!link) return toast('Type a valid UPI ID first'); dl(await pngBlob($('#uCv')), 'upi-qr.png'); };
    $('#uCp').onclick = () => { if (!link) return toast('Type a valid UPI ID first'); U.copy(link); };
  } });
qrTool({ name: 'Bulk QR Code Generator', slug: 'bulk-qr-code-generator', desc: 'Make many QR codes at once from a list of links or text and download them all as a ZIP', pop: 8, tags: ['QR', 'BULK'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>SIZE (PX)</span><input class="inp" id="bSize" type="number" value="512" min="128" max="2048" step="64" style="width:90px"></label><label class="field"><span>ERROR CORRECTION</span><select class="inp" id="bEc"><option value="L">Low</option><option value="M" selected>Medium</option><option value="Q">Quartile</option><option value="H">High</option></select></label><label class="field"><span>COLOUR</span><input type="color" id="bFg" value="#000000"></label><label class="field"><span>BACKGROUND</span><input type="color" id="bBg" value="#ffffff"></label></div>
      <div class="field wide" style="margin-top:12px"><span>ONE ITEM PER LINE (a link or text; optional name first: name | https://…)</span><textarea class="inp" id="bList" rows="8" spellcheck="false">Menu | https://example.com/menu\nWi-Fi | https://example.com/wifi\nhttps://example.com/contact</textarea></div>
      <div class="row" style="margin:12px 0"><button class="btn primary" id="bGo">Make QR codes (ZIP)</button><span class="note" id="bNt" style="margin:0"></span></div><div class="pgrid" id="bPv"></div>`;
    const $ = s => el.querySelector(s);
    $('#bGo').onclick = async () => {
      const items = $('#bList').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const m = /^(.+?)\s*\|\s*(.+)$/.exec(l); return m ? [m[1], m[2]] : ['', l]; });
      if (!items.length) return toast('Add at least one line'); if (items.length > 500) return toast('Up to 500 QR codes at a time');
      const S = Math.min(2048, Math.max(128, +$('#bSize').value || 512)), files = [], used = new Set(); $('#bPv').innerHTML = ''; $('#bGo').disabled = true;
      try {
        for (let i = 0; i < items.length; i++) {
          const [nm, data] = items[i], q = TB.QR.encode(data, $('#bEc').value), sc = Math.max(2, Math.floor(S / (q.size + 8))), cv = TB.qrCanvas(q, sc, 4, $('#bFg').value, $('#bBg').value);
          let f = TB.slugify(nm || data.replace(/^https?:\/\//, '')).slice(0, 50) || 'qr'; while (used.has(f)) f += '-' + (i + 1); used.add(f);
          files.push({ name: f + '.png', data: new Uint8Array(await (await pngBlob(cv)).arrayBuffer()) });
          if (i < 12) { const d = document.createElement('div'); d.className = 'pg'; cv.style.cssText = 'width:100%;height:auto'; d.append(cv); d.insertAdjacentHTML('beforeend', `<span>${U.esc(nm || data).slice(0, 18)}</span>`); $('#bPv').append(d); }
        }
        dl(new Blob([U.zip(files)], { type: 'application/zip' }), 'qr-codes.zip'); $('#bNt').textContent = `${files.length} QR code${files.length === 1 ? '' : 's'} made.`;
      } catch (e) { $('#bNt').className = 'note err'; $('#bNt').textContent = e.message.includes('too long') || /overflow|capacity/i.test(e.message) ? 'One of the lines is too long for a QR code.' : e.message; }
      $('#bGo').disabled = false;
    };
  } });

/* ---------- Rent receipt generator ---------- */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
TB.add({ name: 'Rent Receipt Generator', slug: 'rent-receipt-generator', cat: 'business', icon: 'doc', pop: 1, tags: ['BUSINESS', 'PDF', 'INDIA', 'TAX'], desc: 'Make monthly rent receipts for HRA tax claims, three per A4 page, ready to print or save as PDF',
  render(el) {
    const d = new Date(), fy = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
    el.innerHTML = `<div class="opts"><label class="field wide"><span>TENANT NAME (you)</span><input class="inp" id="rTen" value="" placeholder="Your full name"></label><label class="field wide"><span>LANDLORD NAME</span><input class="inp" id="rLan" placeholder="Owner's full name"></label><label class="field"><span>LANDLORD PAN (needed if yearly rent is over ₹1 lakh)</span><input class="inp mono" id="rPan" maxlength="10" placeholder="ABCDE1234F" style="text-transform:uppercase"></label>
      <label class="field wide"><span>RENTED PROPERTY ADDRESS</span><textarea class="inp" id="rAdr" rows="2" placeholder="Flat no, building, area, city, PIN"></textarea></label>
      <label class="field"><span>MONTHLY RENT (₹)</span><input class="inp" id="rAmt" type="number" min="1" value="15000" style="width:130px"></label><label class="field"><span>FROM</span><input class="inp" id="rFrom" type="month" value="${fy}-04"></label><label class="field"><span>TO</span><input class="inp" id="rTo" type="month" value="${fy + 1}-03"></label>
      <label class="field"><span>PAID BY</span><select class="inp" id="rMode"><option>Bank transfer</option><option>UPI</option><option>Cash</option><option>Cheque</option></select></label><label class="field"><span>DATE ON RECEIPT</span><select class="inp" id="rDay"><option value="1">1st of each month</option><option value="5">5th of each month</option><option value="10">10th of each month</option><option value="end">Last day of each month</option></select></label><label class="check"><input type="checkbox" id="rStamp" checked>Leave a box for a revenue stamp (cash payments)</label></div>
      <div class="row" style="margin:12px 0"><button class="btn primary" id="rGo">Download PDF</button><span class="note" id="rNt" style="margin:0"></span></div><div class="pgrid" id="rPv"></div>
      <div class="note">Rent receipts support your HRA claim. Keep a signed copy. If the yearly rent is over ₹1 lakh you must give the landlord's PAN to your employer. Nothing is uploaded: the PDF is made on your device.</div>`;
    const $ = s => el.querySelector(s);
    const val = () => { const a = $('#rFrom').value, b = $('#rTo').value; if (!$('#rTen').value.trim() || !$('#rLan').value.trim()) throw new Error('Type the tenant and landlord names'); if (!$('#rAdr').value.trim()) throw new Error('Type the property address'); if (!a || !b || b < a) throw new Error('Pick a valid month range'); const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number), n = (yb - ya) * 12 + mb - ma + 1; if (n > 36) throw new Error('Up to 36 months at a time'); return { ya, ma, n }; };
    const build = async () => {
      const { ya, ma, n } = val(), { PDFDocument, StandardFonts, rgb } = await TB.pdf.pdfLib(), pdf = await PDFDocument.create(), f = await pdf.embedFont(StandardFonts.Helvetica), fb = await pdf.embedFont(StandardFonts.HelveticaBold), W = 595.28, H = 841.89, amt = Math.round(+$('#rAmt').value || 0), K = TB.invoiceKit;
      if (!(amt > 0)) throw new Error('Type the monthly rent'); const words = K.amountWords(amt, 'INR'), ten = $('#rTen').value.trim(), lan = $('#rLan').value.trim(), pan = $('#rPan').value.trim().toUpperCase(), adr = $('#rAdr').value.trim().replace(/\s*\n\s*/g, ', '), mode = $('#rMode').value, c = s => s.replace(/[^\x20-\x7E]/g, '?');
      const wrap = (t, font, size, w) => { const out = []; let cur = ''; for (const wd of t.split(/\s+/)) { if (font.widthOfTextAtSize((cur + ' ' + wd).trim(), size) > w && cur) { out.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); } if (cur) out.push(cur); return out; };
      const slotH = (H - 60) / 3; let page;
      for (let i = 0; i < n; i++) {
        const slot = i % 3; if (!slot) page = pdf.addPage([W, H]);
        const mi = ma - 1 + i, yr = ya + Math.floor(mi / 12), mo = mi % 12, day = $('#rDay').value === 'end' ? new Date(yr, mo + 1, 0).getDate() : +$('#rDay').value, top = H - 30 - slot * slotH, L = 54, R = W - 54;
        page.drawRectangle({ x: L - 14, y: top - slotH + 14, width: R - L + 28, height: slotH - 24, borderColor: rgb(0.55, 0.55, 0.6), borderWidth: 0.8, borderDashArray: [4, 3] });
        page.drawText('RENT RECEIPT', { x: L, y: top - 40, size: 16, font: fb, color: rgb(0.1, 0.1, 0.15) });
        const dt = `Date: ${String(day).padStart(2, '0')} ${MONTHS[mo].slice(0, 3)} ${yr}`; page.drawText(dt, { x: R - f.widthOfTextAtSize(dt, 10.5), y: top - 38, size: 10.5, font: f }); page.drawText(`Receipt no. ${i + 1}`, { x: R - f.widthOfTextAtSize(`Receipt no. ${i + 1}`, 9.5), y: top - 52, size: 9.5, font: f, color: rgb(0.4, 0.4, 0.45) });
        const body = `Received with thanks Rs. ${amt.toLocaleString('en-IN')}/- (${words}) from ${ten} as rent for the property at ${adr} for the month of ${MONTHS[mo]} ${yr}. Payment made by ${mode.toLowerCase()}.`;
        let y = top - 78; for (const l of wrap(c(body), f, 11, R - L)) { page.drawText(l, { x: L, y, size: 11, font: f }); y -= 16; }
        const by = top - slotH + 48; page.drawText(`Landlord: ${c(lan)}`, { x: R - 190, y: by + 28, size: 10.5, font: fb }); if (pan) page.drawText(`PAN: ${pan}`, { x: R - 190, y: by + 13, size: 10, font: f });
        page.drawLine({ start: { x: R - 190, y: by + 52 }, end: { x: R, y: by + 52 }, thickness: 0.6, color: rgb(0.3, 0.3, 0.3) }); page.drawText('Signature of landlord', { x: R - 190, y: by + 55 + 0, size: 8, font: f, color: rgb(0.45, 0.45, 0.5) });
        if ($('#rStamp').checked) { page.drawRectangle({ x: L, y: by - 6, width: 46, height: 54, borderColor: rgb(0.6, 0.6, 0.65), borderWidth: 0.7 }); page.drawText('Revenue', { x: L + 6, y: by + 30, size: 7, font: f, color: rgb(0.5, 0.5, 0.55) }); page.drawText('stamp', { x: L + 10, y: by + 21, size: 7, font: f, color: rgb(0.5, 0.5, 0.55) }); }
      }
      pdf.setTitle('Rent receipts'); pdf.setCreator('KitGully'); return { bytes: await pdf.save(), n };
    };
    let busy = false;
    $('#rGo').onclick = async () => {
      if (busy) return; busy = true; $('#rGo').disabled = true; $('#rNt').className = 'note'; $('#rNt').textContent = 'Making…';
      try { const { bytes, n } = await build(); U.download('rent-receipts.pdf', new Blob([bytes], { type: 'application/pdf' })); $('#rNt').textContent = `${n} receipt${n === 1 ? '' : 's'} on ${Math.ceil(n / 3)} page${n > 3 ? 's' : ''}.`; $('#rPv').innerHTML = ''; await TB.office.kit.preview(bytes, $('#rPv'), 3); }
      catch (e) { $('#rNt').className = 'note err'; $('#rNt').textContent = e.message; }
      busy = false; $('#rGo').disabled = false;
    };
  } });

/* ---------- Resignation letter ---------- */
const REASONS = { personal: 'for personal reasons', opportunity: 'to pursue another opportunity that matches my career goals', studies: 'to pursue higher studies', relocation: 'because I am relocating', health: 'due to health reasons', family: 'due to family commitments', none: '' };
TB.add({ name: 'Resignation Letter Generator', slug: 'resignation-letter-generator', cat: 'business', icon: 'doc', pop: 3, tags: ['BUSINESS', 'HR', 'LETTER', 'PDF'], desc: 'A polite resignation letter with notice period and last working day, as text or PDF', kind: 'transform',
  noInput: true, rerun: 'Write letter', filename: 'resignation-letter.txt',
  options: [txt('Your name', 'n', 'Your Name'), txt('Your designation', 'd', 'Senior Executive'), txt('Employee ID (optional)', 'id', ''), txt('Manager or HR name', 'm', 'Mr. / Ms. Manager'), txt('Company name', 'c', 'Company Name'), { id: 'date', label: 'Letter date', type: 'date', value: today() }, num('Notice period (days)', 'np', 30, { min: 0 }), { id: 'lwd', label: 'Last working day (leave empty to calculate)', type: 'date', value: '' }, sel('Reason', 'r', 'opportunity', [['opportunity', 'Another opportunity'], ['personal', 'Personal reasons'], ['studies', 'Higher studies'], ['relocation', 'Relocation'], ['health', 'Health'], ['family', 'Family commitments'], ['none', 'Do not mention a reason']]), sel('Tone', 't', 'warm', [['warm', 'Warm and grateful'], ['formal', 'Short and formal']])],
  async run(_, o) {
    const f = s => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), d = o.date || today(), lwd = o.lwd || new Date(Date.parse(d + 'T00:00:00Z') + o.np * 864e5).toISOString().slice(0, 10), why = REASONS[o.r];
    const warm = `Dear ${o.m},\n\n**Subject: Resignation from the position of ${o.d}**\n\nPlease accept this letter as formal notice of my resignation from my position as ${o.d}${o.id ? ` (Employee ID: ${o.id})` : ''} at ${o.c}${why ? `, ${why}` : ''}. In line with my notice period of ${o.np} days, my last working day will be ${f(lwd)}.\n\nI am grateful for the opportunities and support I have received during my time at ${o.c}. I have learned a great deal and have valued working with the team.\n\nI will do my best to make the handover smooth, complete my pending work and train anyone you choose before I leave. Please let me know how I can help with the transition.\n\nThank you for everything. I wish ${o.c} continued success.\n\nYours sincerely,\n\n${o.n}\n${o.d}\nDate: ${f(d)}`;
    const formal = `Dear ${o.m},\n\n**Subject: Resignation**\n\nI, ${o.n}, ${o.d}${o.id ? ` (Employee ID: ${o.id})` : ''}, hereby resign from my position at ${o.c}${why ? ` ${why}` : ''}. My last working day will be ${f(lwd)}, after serving my notice period of ${o.np} days.\n\nI will complete the handover of my work before I leave. Kindly accept my resignation and process the formalities.\n\nYours faithfully,\n\n${o.n}\nDate: ${f(d)}`;
    const text = o.t === 'warm' ? warm : formal;
    return { out: text.replace(/\*\*(.*?)\*\*/g, '$1'), download: { name: 'resignation-letter.pdf', data: new Blob([await textPdf(text, 'Resignation letter')], { type: 'application/pdf' }), mime: 'application/pdf' }, note: 'Copy copies the text. Download saves a PDF you can sign.' };
  } });
})();
