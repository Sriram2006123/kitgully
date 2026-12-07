/* New high-value PDF & OCR tools: OCR / Image to Text, PDF OCR, PDF Repair, PDF to Word, PDF to Excel, Screenshot to PDF. */
'use strict';
(function () {
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stem = n => (n || 'document').replace(/\.[^.]+$/, '');

/* Load Tesseract.js v5 on demand for 100% in-browser WASM OCR */
let tessP;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return tessP = tessP || new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = () => res(window.Tesseract);
    s.onerror = () => { tessP = null; rej(new Error('Could not load Tesseract OCR engine. Check your internet connection.')); };
    document.head.appendChild(s);
  });
}

const OCR_LANGS = [
  ['eng', 'English'], ['hin', 'Hindi'], ['spa', 'Spanish'], ['fra', 'French'],
  ['deu', 'German'], ['por', 'Portuguese'], ['ita', 'Italian'], ['rus', 'Russian'],
  ['ara', 'Arabic'], ['jpn', 'Japanese'], ['kor', 'Korean'], ['chi_sim', 'Chinese (Simplified)'],
];

/* Minimal OOXML .docx builder using U.zip */
function buildDocx(pages) {
  const paras = [];
  pages.forEach((lines, pi) => {
    lines.forEach(line => {
      paras.push(`<w:p><w:r><w:t xml:space="preserve">${xmlEsc(line)}</w:t></w:r></w:p>`);
    });
    if (pi < pages.length - 1) paras.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  });
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paras.join('')}<w:sectPr/></w:body></w:document>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  return new Blob([U.zip([
    { name: '[Content_Types].xml', data: U.enc(types) },
    { name: '_rels/.rels', data: U.enc(rels) },
    { name: 'word/document.xml', data: U.enc(docXml) },
  ])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* Minimal OOXML .xlsx builder using U.zip */
function colLetter(i) {
  let s = '';
  for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s;
  return s;
}
function buildXlsx(sheets) {
  const files = [];
  const ov = ['<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'];
  const wbSheets = [];
  const wbRels = [];
  sheets.forEach((sh, idx) => {
    const id = idx + 1, name = (sh.name || `Page ${id}`).replace(/[\\/*?:[\]]/g, '').slice(0, 31) || `Sheet${id}`;
    wbSheets.push(`<sheet name="${xmlEsc(name)}" sheetId="${id}" r:id="rId${id}"/>`);
    wbRels.push(`<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${id}.xml"/>`);
    ov.push(`<Override PartName="/xl/worksheets/sheet${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    const rowsXml = sh.rows.map((r, ri) => {
      const cells = r.map((v, ci) => {
        const ref = colLetter(ci) + (ri + 1);
        const s = String(v ?? '');
        if (/^-?\d+(\.\d+)?$/.test(s.trim()) && s.trim() !== '') return `<c r="${ref}"><v>${s.trim()}</v></c>`;
        return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(s)}</t></is></c>`;
      }).join('');
      return `<row r="${ri + 1}">${cells}</row>`;
    }).join('');
    files.push({ name: `xl/worksheets/sheet${id}.xml`, data: U.enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`) });
  });
  files.push({ name: '[Content_Types].xml', data: U.enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ov.join('')}</Types>`) });
  files.push({ name: '_rels/.rels', data: U.enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) });
  files.push({ name: 'xl/workbook.xml', data: U.enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheets.join('')}</sheets></workbook>`) });
  files.push({ name: 'xl/_rels/workbook.xml.rels', data: U.enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels.join('')}</Relationships>`) });
  return new Blob([U.zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- 1. OCR / Image to Text ---------- */
TB.add({ name: 'OCR / Image to Text', slug: 'ocr-image-to-text', cat: 'images', icon: 'text', pop: 5, tags: ['IMAGE', 'OCR', 'TEXT'],
  desc: 'Extract text from images, screenshots and photos using in-browser OCR, with nothing sent to a server',
  render(el) {
    el.innerHTML = `<div id="ocrDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>LANGUAGE</span><select class="inp" id="ocrLang">${OCR_LANGS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <button class="btn primary" id="ocrRun" disabled>Extract text</button>
        <button class="btn" id="ocrCp" disabled>Copy text</button>
        <button class="btn" id="ocrDl" disabled>Download .txt</button>
      </div>
      <div class="note" id="ocrSt">Choose or drop an image (PNG, JPG, WebP, BMP) — or paste from clipboard (Ctrl+V). Runs 100% locally via WebAssembly.</div>
      <div class="panes" style="margin-top:12px">
        <div class="pane"><div class="pane-h"><span>IMAGE PREVIEW</span></div><div id="ocrPrev" class="card" style="min-height:220px;display:grid;place-items:center"><span class="note">No image selected</span></div></div>
        <div class="pane"><div class="pane-h"><span>EXTRACTED TEXT</span><span id="ocrMeta"></span></div><textarea class="io" id="ocrOut" rows="12" placeholder="Recognized text will appear here…"></textarea></div>
      </div>`;
    const $ = s => el.querySelector(s); let file = null, url = null;
    const setFile = f => {
      file = f; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f);
      $('#ocrPrev').innerHTML = `<img src="${url}" style="max-width:100%;max-height:360px;border-radius:var(--r)">`;
      $('#ocrRun').disabled = false; $('#ocrSt').className = 'note'; $('#ocrSt').textContent = `Ready: ${f.name} (${U.fmtBytes(f.size)})`;
    };
    TB.pdf.dropZone($('#ocrDrop'), { accept: 'image/*', label: 'Drop an image here, click to choose, or paste with Ctrl+V', onFiles: fs => setFile(fs[0]) });
    const onPaste = e => { const it = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/')); if (it) setFile(it.getAsFile()); };
    window.addEventListener('paste', onPaste);
    $('#ocrRun').onclick = async () => {
      if (!file) return;
      $('#ocrRun').disabled = true; $('#ocrSt').className = 'note'; $('#ocrSt').textContent = 'Loading OCR engine…';
      try {
        /* check the image is readable first: a broken file would otherwise fail inside the OCR worker with no message */
        let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error(`Could not read “${file.name}”. It may be damaged or in a format your browser can't open (try PNG, JPG or WebP).`); }
        const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0); bmp.close && bmp.close();
        const T = await loadTesseract();
        const res = await T.recognize(cv, $('#ocrLang').value, {
          logger: m => { if (m.status) $('#ocrSt').textContent = `${m.status}${m.progress ? ' · ' + Math.round(m.progress * 100) + '%' : ''}`; }
        });
        const txt = (res.data.text || '').trim();
        $('#ocrOut').value = txt;
        const words = txt ? txt.split(/\s+/).length : 0;
        $('#ocrMeta').textContent = `${words} words · ${Math.round(res.data.confidence || 0)}% confidence`;
        $('#ocrCp').disabled = $('#ocrDl').disabled = !txt;
        $('#ocrSt').textContent = 'Done! Text extracted locally in your browser.';
      } catch (e) { $('#ocrSt').className = 'note err'; $('#ocrSt').textContent = e.message; }
      $('#ocrRun').disabled = false;
    };
    $('#ocrCp').onclick = () => U.copy($('#ocrOut').value);
    $('#ocrDl').onclick = () => U.download(stem(file?.name) + '.txt', $('#ocrOut').value, 'text/plain');
    return () => { window.removeEventListener('paste', onPaste); if (url) URL.revokeObjectURL(url); };
  } });

/* ---------- 2. PDF OCR ---------- */
TB.add({ name: 'PDF OCR', slug: 'pdf-ocr', cat: 'pdf', icon: 'pdf', pop: 6, tags: ['PDF', 'OCR', 'TEXT'],
  desc: 'Extract text from scanned PDFs page by page right in your browser',
  render(el) {
    el.innerHTML = `<div id="pocrDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>LANGUAGE</span><select class="inp" id="pocrLang">${OCR_LANGS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label class="field"><span>PAGES (optional)</span><input class="inp" id="pocrPages" placeholder="e.g. 1-3, 5 (blank = all)" style="width:190px"></label>
        <label class="field"><span>QUALITY</span><select class="inp" id="pocrScale"><option value="1.5">Fast (1.5×)</option><option value="2" selected>Balanced (2×)</option><option value="2.5">High (2.5×)</option></select></label>
        <button class="btn primary" id="pocrRun" disabled>Run PDF OCR</button>
        <button class="btn" id="pocrCp" disabled>Copy</button>
        <button class="btn" id="pocrDl" disabled>Download .txt</button>
      </div>
      <div class="note" id="pocrSt">Drop a scanned PDF to extract text locally with WebAssembly OCR.</div>
      <textarea class="io" id="pocrOut" rows="14" style="margin-top:10px" placeholder="OCR output from each PDF page will appear here…"></textarea>`;
    const $ = s => el.querySelector(s); let file = null, bytes = null;
    TB.pdf.dropZone($('#pocrDrop'), { onFiles: async fs => {
      file = fs[0]; bytes = new Uint8Array(await U.readFile(file, 'buffer'));
      $('#pocrDrop .drop').firstChild.textContent = `${file.name} (${U.fmtBytes(file.size)})`;
      $('#pocrRun').disabled = false; $('#pocrSt').className = 'note'; $('#pocrSt').textContent = 'Ready. Click "Run PDF OCR" to begin.';
    } });
    $('#pocrRun').onclick = async () => {
      if (!bytes) return;
      $('#pocrRun').disabled = true; $('#pocrSt').className = 'note'; let doc = null, worker = null;
      try {
        $('#pocrSt').textContent = 'Opening PDF & loading OCR engine…';
        doc = await TB.pdf.openJs(bytes);
        const idxs = $('#pocrPages').value.trim() ? TB.pdf.parseRanges($('#pocrPages').value, doc.numPages) : Array.from({ length: doc.numPages }, (_, i) => i);
        const T = await loadTesseract();
        worker = await T.createWorker($('#pocrLang').value);
        const scale = +$('#pocrScale').value, parts = [];
        for (let k = 0; k < idxs.length; k++) {
          const pno = idxs[k] + 1;
          $('#pocrSt').textContent = `OCR page ${pno} (${k + 1} of ${idxs.length})…`;
          const page = await doc.getPage(pno), vp = page.getViewport({ scale });
          const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
          await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          const { data } = await worker.recognize(cv);
          parts.push(`--- Page ${pno} ---\n${(data.text || '').trim()}`);
          $('#pocrOut').value = parts.join('\n\n');
        }
        $('#pocrCp').disabled = $('#pocrDl').disabled = !parts.length;
        $('#pocrSt').textContent = `Completed OCR on ${idxs.length} page${idxs.length === 1 ? '' : 's'}.`;
      } catch (e) { $('#pocrSt').className = 'note err'; $('#pocrSt').textContent = e.message; }
      finally { if (worker) await worker.terminate().catch(() => {}); TB.pdf.closeJs(doc); $('#pocrRun').disabled = false; }
    };
    $('#pocrCp').onclick = () => U.copy($('#pocrOut').value);
    $('#pocrDl').onclick = () => U.download(stem(file?.name) + '-ocr.txt', $('#pocrOut').value, 'text/plain');
  } });

/* ---------- 3. PDF Repair ---------- */
TB.add({ name: 'PDF Repair', slug: 'pdf-repair', cat: 'pdf', icon: 'wrench', pop: 18, tags: ['PDF', 'REPAIR'],
  desc: 'Rebuild broken PDF cross-references and recover readable pages into a clean PDF',
  render(el) {
    el.innerHTML = `<div id="repDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>REPAIR MODE</span><select class="inp" id="repMode"><option value="auto" selected>Auto (fast structure rebuild, fallback to visual recovery)</option><option value="struct">Structure rebuild only (keeps vector text)</option><option value="raster">Deep visual recovery (re-renders pages via pdf.js)</option></select></label>
        <button class="btn primary" id="repRun" disabled>Repair PDF</button>
      </div>
      <div class="note" id="repSt">Drop a damaged or stubborn PDF to rebuild a clean, standards-compliant copy.</div>
      <div id="repRes" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let file = null, bytes = null;
    TB.pdf.dropZone($('#repDrop'), { onFiles: async fs => {
      file = fs[0]; bytes = new Uint8Array(await U.readFile(file, 'buffer'));
      $('#repDrop .drop').firstChild.textContent = `${file.name} (${U.fmtBytes(file.size)})`;
      $('#repRun').disabled = false; $('#repRes').innerHTML = ''; $('#repSt').className = 'note'; $('#repSt').textContent = 'Ready to repair.';
    } });
    $('#repRun').onclick = async () => {
      if (!bytes) return;
      $('#repRun').disabled = true; $('#repSt').className = 'note'; $('#repSt').textContent = 'Attempting repair…';
      try {
        const { PDFDocument } = await TB.pdf.pdfLib();
        const mode = $('#repMode').value;
        let outBytes = null, method = '', pages = 0;
        if (mode !== 'raster') {
          try {
            const src = await PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false, updateMetadata: false });
            const clean = await PDFDocument.create();
            const idxs = src.getPageIndices();
            const copied = await clean.copyPages(src, idxs);
            copied.forEach(p => clean.addPage(p));
            outBytes = await clean.save({ useObjectStreams: true });
            pages = idxs.length; method = 'Structure rebuild (vector text & layout preserved)';
          } catch (e) { if (mode === 'struct') throw e; }
        }
        if (!outBytes) {
          $('#repSt').textContent = 'Running deep visual recovery via pdf.js…';
          const doc = await TB.pdf.openJs(bytes);
          try {
            const clean = await PDFDocument.create();
            for (let i = 1; i <= doc.numPages; i++) {
              $('#repSt').textContent = `Recovering page ${i} of ${doc.numPages}…`;
              const page = await doc.getPage(i), vp = page.getViewport({ scale: 1.8 });
              const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
              await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
              const jpg = await new Promise(r => cv.toBlob(b => b.arrayBuffer().then(a => r(new Uint8Array(a))), 'image/jpeg', 0.92));
              const img = await clean.embedJpg(jpg);
              const vp1 = page.getViewport({ scale: 1 });
              const p = clean.addPage([vp1.width, vp1.height]);
              p.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
            }
            outBytes = await clean.save();
            pages = doc.numPages; method = 'Deep visual recovery (pages re-rendered into clean PDF)';
          } finally { TB.pdf.closeJs(doc); }
        }
        U.download(stem(file.name) + '-repaired.pdf', new Blob([outBytes], { type: 'application/pdf' }));
        $('#repSt').textContent = 'Repaired PDF downloaded!';
        $('#repRes').innerHTML = U.kv([['Method', method], ['Recovered pages', String(pages)], ['Original size', U.fmtBytes(bytes.length)], ['Repaired size', U.fmtBytes(outBytes.length)]]);
      } catch (e) { $('#repSt').className = 'note err'; $('#repSt').textContent = 'Could not repair this file: ' + e.message; }
      $('#repRun').disabled = false;
    };
  } });

/* ---------- 4. PDF to Word (.docx) ---------- */
TB.add({ name: 'PDF to Word', slug: 'pdf-to-word', cat: 'pdf', icon: 'doc', pop: 4, tags: ['PDF', 'CONVERT', 'WORD'],
  desc: 'Convert a PDF to an editable Word (.docx) document 100% in your browser',
  render(el) {
    el.innerHTML = `<div id="p2wDrop"></div>
      <div class="opts" style="margin-top:12px">
        <button class="btn primary" id="p2wDl" disabled>Download .docx</button>
        <button class="btn" id="p2wCp" disabled>Copy extracted text</button>
      </div>
      <div class="note" id="p2wSt">Drop a text-based PDF to extract paragraphs into an editable Word (.docx) file. For scanned PDFs, use PDF OCR first.</div>
      <textarea class="io" id="p2wPrev" rows="12" style="margin-top:10px" readonly placeholder="Extracted document preview…"></textarea>`;
    const $ = s => el.querySelector(s); let file = null, pages = [];
    TB.pdf.dropZone($('#p2wDrop'), { onFiles: async fs => {
      file = fs[0]; pages = []; $('#p2wDl').disabled = $('#p2wCp').disabled = true;
      $('#p2wSt').className = 'note'; $('#p2wSt').textContent = 'Extracting text from PDF…';
      let doc = null;
      try {
        doc = await TB.pdf.openJs(new Uint8Array(await U.readFile(file, 'buffer')));
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i), tc = await page.getTextContent();
          const lines = []; let curY = null, buf = [];
          for (const it of tc.items) {
            if (!('str' in it)) continue;
            const y = Math.round(it.transform[5] / 3) * 3;
            if (curY !== null && Math.abs(y - curY) > 4) { lines.push(buf.join(' ').replace(/\s+/g, ' ').trim()); buf = []; }
            buf.push(it.str); curY = y;
          }
          if (buf.length) lines.push(buf.join(' ').replace(/\s+/g, ' ').trim());
          pages.push(lines.filter(Boolean));
        }
        const preview = pages.map((ls, i) => `--- Page ${i + 1} ---\n` + ls.join('\n')).join('\n\n');
        $('#p2wPrev').value = preview;
        const totalLines = pages.reduce((a, b) => a + b.length, 0);
        $('#p2wSt').textContent = totalLines ? `Extracted ${pages.length} page${pages.length === 1 ? '' : 's'} (${totalLines} lines). Ready to download as .docx.` : 'No selectable text found (this may be a scanned PDF — try PDF OCR).';
        $('#p2wDl').disabled = $('#p2wCp').disabled = !totalLines;
      } catch (e) { $('#p2wSt').className = 'note err'; $('#p2wSt').textContent = e.message; }
      finally { TB.pdf.closeJs(doc); }
    } });
    $('#p2wDl').onclick = () => U.download(stem(file?.name) + '.docx', buildDocx(pages));
    $('#p2wCp').onclick = () => U.copy($('#p2wPrev').value);
  } });

/* ---------- 5. PDF to Excel (.xlsx / .csv) ---------- */
TB.add({ name: 'PDF to Excel', slug: 'pdf-to-excel', cat: 'pdf', icon: 'table', pop: 5, tags: ['PDF', 'CONVERT', 'EXCEL'],
  desc: 'Extract tables and rows from a PDF into an Excel (.xlsx) spreadsheet or CSV',
  render(el) {
    el.innerHTML = `<div id="p2xDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>COLUMN GAP (PX)</span><input class="inp" type="number" id="p2xGap" value="14" min="4" max="80" style="width:85px"></label>
        <button class="btn primary" id="p2xXlsx" disabled>Download .xlsx</button>
        <button class="btn" id="p2xCsv" disabled>Download .csv</button>
      </div>
      <div class="note" id="p2xSt">Drop a PDF with tables or structured data. Each PDF page becomes a worksheet in Excel.</div>
      <div id="p2xPrev" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let file = null, rawPages = [], sheets = [];
    const build = () => {
      const gap = +$('#p2xGap').value || 14;
      sheets = rawPages.map((items, idx) => {
        const byY = [];
        items.forEach(it => {
          let row = byY.find(r => Math.abs(r.y - it.y) <= 4);
          if (!row) { row = { y: it.y, cells: [] }; byY.push(row); }
          row.cells.push(it);
        });
        byY.sort((a, b) => b.y - a.y);
        const rows = byY.map(r => {
          r.cells.sort((a, b) => a.x - b.x);
          const cols = []; let cur = '', lastEnd = null;
          for (const c of r.cells) {
            if (lastEnd !== null && c.x - lastEnd > gap) { cols.push(cur.trim()); cur = c.str; }
            else cur += (cur && !cur.endsWith(' ') && !c.str.startsWith(' ') ? ' ' : '') + c.str;
            lastEnd = c.x + (c.w || c.str.length * 4);
          }
          if (cur.trim()) cols.push(cur.trim());
          return cols;
        }).filter(r => r.length);
        return { name: `Page ${idx + 1}`, rows };
      }).filter(s => s.rows.length);
      const first = sheets[0];
      if (first && first.rows.length) {
        const maxCols = Math.max(...first.rows.map(r => r.length));
        const head = Array.from({ length: maxCols }, (_, i) => `Col ${i + 1}`);
        $('#p2xPrev').innerHTML = U.table(head, first.rows.slice(0, 60));
        $('#p2xXlsx').disabled = $('#p2xCsv').disabled = false;
        $('#p2xSt').textContent = `Extracted ${sheets.length} sheet${sheets.length === 1 ? '' : 's'} (${sheets.reduce((a, s) => a + s.rows.length, 0)} total rows). Previewing Page 1.`;
      } else {
        $('#p2xPrev').innerHTML = ''; $('#p2xXlsx').disabled = $('#p2xCsv').disabled = true;
        $('#p2xSt').textContent = 'No extractable text rows found in this PDF.';
      }
    };
    TB.pdf.dropZone($('#p2xDrop'), { onFiles: async fs => {
      file = fs[0]; rawPages = []; $('#p2xSt').className = 'note'; $('#p2xSt').textContent = 'Reading PDF coordinates…';
      let doc = null;
      try {
        doc = await TB.pdf.openJs(new Uint8Array(await U.readFile(file, 'buffer')));
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i), tc = await page.getTextContent();
          rawPages.push(tc.items.filter(it => it.str && it.str.trim()).map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width })));
        }
        build();
      } catch (e) { $('#p2xSt').className = 'note err'; $('#p2xSt').textContent = e.message; }
      finally { TB.pdf.closeJs(doc); }
    } });
    $('#p2xGap').oninput = () => rawPages.length && build();
    $('#p2xXlsx').onclick = () => U.download(stem(file?.name) + '.xlsx', buildXlsx(sheets));
    $('#p2xCsv').onclick = () => U.download(stem(file?.name) + '.csv', U.toCSV(sheets.flatMap(s => s.rows)), 'text/csv');
  } });

/* ---------- 6. Screenshot to PDF ---------- */
TB.add({ name: 'Screenshot to PDF', slug: 'screenshot-to-pdf', cat: 'pdf', icon: 'image', pop: 12, tags: ['PDF', 'IMAGE', 'CONVERT'],
  desc: 'Paste screenshots (Ctrl+V) or drop images and turn them into a clean PDF instantly',
  render(el) {
    el.innerHTML = `<div id="ssDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>PAGE SIZE</span><select class="inp" id="ssSize"><option value="fit" selected>Fit to screenshot</option><option value="A4">A4</option><option value="Letter">Letter</option></select></label>
        <label class="field"><span>MARGIN (PT)</span><input class="inp" type="number" id="ssM" value="24" min="0" max="100" style="width:80px"></label>
        <button class="btn primary" id="ssGo" disabled>Download PDF</button>
        <button class="btn" id="ssClr" disabled>Clear</button>
      </div>
      <div class="note" id="ssSt">Press Ctrl+V to paste screenshots from your clipboard, or drop PNG/JPG/WebP files above.</div>
      <div id="ssList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let items = [];
    const draw = () => {
      $('#ssList').innerHTML = items.map((it, i) => `<div class="card" style="padding:8px;text-align:center"><img src="${it.url}" style="width:100%;height:110px;object-fit:contain;border-radius:6px"><div class="row" style="justify-content:space-between;margin-top:6px"><small class="note" style="margin:0">#${i + 1}</small><button class="btn sm" data-rm="${i}">Remove</button></div></div>`).join('');
      $('#ssGo').disabled = $('#ssClr').disabled = !items.length;
      $('#ssSt').textContent = items.length ? `${items.length} screenshot${items.length === 1 ? '' : 's'} ready. Paste more or click Download PDF.` : 'Press Ctrl+V to paste screenshots or drop files above.';
    };
    const addFiles = fs => { for (const f of fs) if (f.type.startsWith('image/')) items.push({ file: f, url: URL.createObjectURL(f) }); draw(); };
    TB.pdf.dropZone($('#ssDrop'), { multiple: true, accept: 'image/*', label: 'Drop screenshots here, click to choose, or press Ctrl+V anywhere', onFiles: addFiles });
    const onPaste = e => { const fs = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile()).filter(Boolean); if (fs.length) addFiles(fs); };
    window.addEventListener('paste', onPaste);
    $('#ssList').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; const idx = +b.dataset.rm; URL.revokeObjectURL(items[idx].url); items.splice(idx, 1); draw(); };
    $('#ssClr').onclick = () => { items.forEach(i => URL.revokeObjectURL(i.url)); items = []; draw(); };
    $('#ssGo').onclick = async () => {
      $('#ssGo').disabled = true; $('#ssSt').textContent = 'Building PDF…';
      try {
        const { PDFDocument } = await TB.pdf.pdfLib();
        const pdf = await PDFDocument.create(), m = +$('#ssM').value || 0, mode = $('#ssSize').value;
        const DIMS = { A4: [595.28, 841.89], Letter: [612, 792] };
        for (const it of items) {
          const imgEl = new Image(); imgEl.src = it.url; await imgEl.decode();
          const cv = document.createElement('canvas'); cv.width = imgEl.naturalWidth; cv.height = imgEl.naturalHeight;
          cv.getContext('2d').drawImage(imgEl, 0, 0);
          const png = new Uint8Array(await (await U.canvasBlob(cv, 'image/png')).arrayBuffer());
          const emb = await pdf.embedPng(png);
          if (mode === 'fit') {
            const p = pdf.addPage([emb.width + m * 2, emb.height + m * 2]);
            p.drawImage(emb, { x: m, y: m, width: emb.width, height: emb.height });
          } else {
            const [pw, ph] = DIMS[mode], p = pdf.addPage([pw, ph]);
            const sc = Math.min((pw - m * 2) / emb.width, (ph - m * 2) / emb.height);
            const w = emb.width * sc, h = emb.height * sc;
            p.drawImage(emb, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
          }
        }
        U.download('screenshots.pdf', new Blob([await pdf.save()], { type: 'application/pdf' }));
        $('#ssSt').textContent = `Downloaded screenshots.pdf (${items.length} page${items.length === 1 ? '' : 's'}).`;
      } catch (e) { $('#ssSt').className = 'note err'; $('#ssSt').textContent = e.message; }
      $('#ssGo').disabled = false;
    };
    return () => { window.removeEventListener('paste', onPaste); items.forEach(i => URL.revokeObjectURL(i.url)); };
  } });

/* ---------- 7. PDF to PowerPoint (.pptx) ---------- */
function buildPptx(slides, sw, sh) {
  const files = [];
  const ov = [
    '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
    '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
    '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
    '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
  ];
  const sldIds = [], presRels = [
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>',
  ];
  slides.forEach((sl, idx) => {
    const n = idx + 1, rId = `rId${n + 1}`;
    ov.push(`<Override PartName="/ppt/slides/slide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`);
    sldIds.push(`<p:sldId id="${256 + idx}" r:id="${rId}"/>`);
    presRels.push(`<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${n}.xml"/>`);
    const scale = Math.min(sw / sl.w, sh / sl.h);
    const cx = Math.round(sl.w * scale), cy = Math.round(sl.h * scale);
    const x = Math.round((sw - cx) / 2), y = Math.round((sh - cy) / 2);
    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr><p:pic><p:nvPicPr><p:cNvPr id="2" name="Page ${n}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
    const slideRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${n}.jpg"/></Relationships>`;
    files.push({ name: `ppt/slides/slide${n}.xml`, data: U.enc(slideXml) });
    files.push({ name: `ppt/slides/_rels/slide${n}.xml.rels`, data: U.enc(slideRels) });
    files.push({ name: `ppt/media/image${n}.jpg`, data: sl.jpg });
  });
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>${ov.join('')}</Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>`;
  const presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${sldIds.join('')}</p:sldIdLst><p:sldSz cx="${sw}" cy="${sh}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
  const presRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${presRels.join('')}</Relationships>`;
  const masterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`;
  const masterRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`;
  const layoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
  const layoutRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`;
  const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="KitGully"><a:themeElements><a:clrScheme name="Office"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2937"/></a:dk2><a:lt2><a:srgbClr val="F3F4F6"/></a:lt2><a:accent1><a:srgbClr val="4F46E5"/></a:accent1><a:accent2><a:srgbClr val="7C3AED"/></a:accent2><a:accent3><a:srgbClr val="0EA5E9"/></a:accent3><a:accent4><a:srgbClr val="10B981"/></a:accent4><a:accent5><a:srgbClr val="F59E0B"/></a:accent5><a:accent6><a:srgbClr val="EF4444"/></a:accent6><a:hlink><a:srgbClr val="4F46E5"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme><a:fontScheme name="Office"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  files.push(
    { name: '[Content_Types].xml', data: U.enc(contentTypes) },
    { name: '_rels/.rels', data: U.enc(rootRels) },
    { name: 'ppt/presentation.xml', data: U.enc(presXml) },
    { name: 'ppt/_rels/presentation.xml.rels', data: U.enc(presRelsXml) },
    { name: 'ppt/slideMasters/slideMaster1.xml', data: U.enc(masterXml) },
    { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: U.enc(masterRels) },
    { name: 'ppt/slideLayouts/slideLayout1.xml', data: U.enc(layoutXml) },
    { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: U.enc(layoutRels) },
    { name: 'ppt/theme/theme1.xml', data: U.enc(themeXml) },
  );
  return new Blob([U.zip(files)], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

TB.add({ name: 'PDF to PowerPoint', slug: 'pdf-to-powerpoint', cat: 'pdf', icon: 'pdf', pop: 5, tags: ['PDF', 'CONVERT', 'PPT'],
  desc: 'Convert PDF pages into a PowerPoint (.pptx) presentation right in your browser',
  render(el) {
    el.innerHTML = `<div id="p2pDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>SLIDE RATIO</span><select class="inp" id="p2pRat"><option value="fit" selected>Match PDF page</option><option value="16x9">Widescreen (16:9)</option><option value="4x3">Standard (4:3)</option></select></label>
        <label class="field"><span>QUALITY</span><select class="inp" id="p2pSc"><option value="1.5">Fast (1.5×)</option><option value="2" selected>Crisp (2×)</option><option value="2.5">High (2.5×)</option></select></label>
        <label class="field"><span>PAGES (optional)</span><input class="inp" id="p2pPg" placeholder="e.g. 1-5 (blank = all)" style="width:170px"></label>
        <button class="btn primary" id="p2pGo" disabled>Convert to .pptx</button>
      </div>
      <div class="note" id="p2pSt">Drop a PDF to turn each page into a crisp PowerPoint slide. Opens in PowerPoint, Google Slides and Keynote.</div>
      <div id="p2pRes" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let file = null, bytes = null;
    TB.pdf.dropZone($('#p2pDrop'), { onFiles: async fs => {
      file = fs[0]; bytes = new Uint8Array(await U.readFile(file, 'buffer'));
      $('#p2pDrop .drop').firstChild.textContent = `${file.name} (${U.fmtBytes(file.size)})`;
      $('#p2pGo').disabled = false; $('#p2pRes').innerHTML = ''; $('#p2pSt').className = 'note'; $('#p2pSt').textContent = 'Ready to convert.';
    } });
    $('#p2pGo').onclick = async () => {
      if (!bytes) return;
      $('#p2pGo').disabled = true; $('#p2pSt').className = 'note'; $('#p2pSt').textContent = 'Opening PDF…';
      let doc = null;
      try {
        doc = await TB.pdf.openJs(bytes);
        const idxs = $('#p2pPg').value.trim() ? TB.pdf.parseRanges($('#p2pPg').value, doc.numPages) : Array.from({ length: doc.numPages }, (_, i) => i);
        if (!idxs.length) throw new Error('No pages selected');
        const scale = +$('#p2pSc').value || 2, slides = [];
        let firstW = 12192000, firstH = 6858000;
        for (let k = 0; k < idxs.length; k++) {
          const pno = idxs[k] + 1;
          $('#p2pSt').textContent = `Rendering slide ${k + 1} of ${idxs.length} (page ${pno})…`;
          const page = await doc.getPage(pno), vp1 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale });
          if (k === 0) { firstW = Math.round(vp1.width * 12700); firstH = Math.round(vp1.height * 12700); }
          const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
          const ctx = cv.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          const blob = await U.canvasBlob(cv, 'image/jpeg', 0.9);
          slides.push({ jpg: new Uint8Array(await blob.arrayBuffer()), w: vp1.width * 12700, h: vp1.height * 12700 });
          await U.delay(0);
        }
        const rat = $('#p2pRat').value;
        const [sw, sh] = rat === '16x9' ? [12192000, 6858000] : rat === '4x3' ? [9144000, 6858000] : [firstW, firstH];
        $('#p2pSt').textContent = 'Packaging PowerPoint (.pptx)…';
        const pptx = buildPptx(slides, sw, sh);
        const outName = stem(file.name) + '.pptx';
        U.download(outName, pptx);
        $('#p2pSt').textContent = `Downloaded ${outName} (${slides.length} slide${slides.length === 1 ? '' : 's'})!`;
        $('#p2pRes').innerHTML = U.kv([['File', outName], ['Slides', String(slides.length)], ['Size', U.fmtBytes(pptx.size)]]);
      } catch (e) { $('#p2pSt').className = 'note err'; $('#p2pSt').textContent = e.message; }
      finally { TB.pdf.closeJs(doc); $('#p2pGo').disabled = false; }
    };
  } });
})();
