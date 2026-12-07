/* File-feeding pass: gives every tool that has a file input a real generated file, then presses its buttons. Needs harness.js loaded first. */
(() => {
  const R = window.TBTEST;
  const mc = new MessageChannel(), q = []; mc.port1.onmessage = () => { const f = q.shift(); f && f(); };
  const tick = () => new Promise(r => { q.push(r); mc.port2.postMessage(0); });
  const sleep = async ms => { const end = performance.now() + ms; while (performance.now() < end) await tick(); };

  const F = {};
  async function png(w = 320, h = 200, type = 'image/png') {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#4d6fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd84d'; x.beginPath(); x.arc(w / 2, h / 2, h / 3, 0, 7); x.fill();
    x.fillStyle = '#111'; x.font = 'bold 28px Arial'; x.fillText('Toolbin test', 20, 40);
    return new Promise(r => c.toBlob(r, type, 0.9));
  }
  function wavBlob(sec = 1.2, sr = 22050) {
    const n = Math.floor(sec * sr), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const t = i / sr, amp = t > 0.4 && t < 0.6 ? 0 : 0.5; v.setInt16(44 + i * 2, Math.sin(2 * Math.PI * 440 * t) * amp * 32767, true); }
    return new Blob([buf], { type: 'audio/wav' });
  }
  async function pdfBlob() {
    const L = await TB.pdf.pdfLib(), d = await L.PDFDocument.create(), font = await d.embedFont(L.StandardFonts.Helvetica);
    for (let p = 1; p <= 3; p++) { const pg = d.addPage([400, 500]); pg.drawText('Toolbin test page ' + p, { x: 40, y: 440, size: 20, font }); pg.drawText('Hello world. Lorem ipsum dolor sit amet.', { x: 40, y: 400, size: 12, font }); }
    return new Blob([await d.save()], { type: 'application/pdf' });
  }
  const T = (s, type = 'text/plain') => new Blob([s], { type });
  const CSV = 'name,city,sales,joined\nAsha,Pune,120,2024-01-05\nRavi,Delhi,95,2023-11-20\nMeera,Chennai,140,2024-03-14\n';
  const SRT = '1\n00:00:01,000 --> 00:00:03,000\nHello there\n\n2\n00:00:04,000 --> 00:00:06,500\nSecond line\n';
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><!-- c --><rect x="10" y="10" width="100" height="60" fill="#ff0000"/><circle cx="60" cy="40" r="20" fill="#00ff00"/></svg>';
  async function make(accept, slug) {
    const a = (accept || '').toLowerCase();
    if (/video/.test(a) && !/audio/.test(a)) return null; // video tools tested separately
    if (/audio|\.wav|\.mp3/.test(a)) return [new File([wavBlob()], 'tone.wav', { type: 'audio/wav' })];
    if (/pdf/.test(a)) { const b = await pdfBlob(); return [new File([b], 'test.pdf', { type: 'application/pdf' }), new File([b], 'test2.pdf', { type: 'application/pdf' })]; }
    if (/svg/.test(a) && !/image\/\*/.test(a)) return [new File([SVG], 'test.svg', { type: 'image/svg+xml' })];
    if (/image/.test(a)) { const t = /jpeg/.test(a) && !/png|\*/.test(a) ? 'image/jpeg' : (/jpeg/.test(a) ? 'image/jpeg' : 'image/png'); const ext = t === 'image/jpeg' ? 'jpg' : 'png'; return [new File([await png(320, 200, t)], 'photo.' + ext, { type: t }), new File([await png(200, 300, t)], 'photo2.' + ext, { type: t })]; }
    if (/\.xlsx/.test(a) && !/zip/.test(a)) return [new File([TB.xlsxBlob([{ name: 'Sheet1', rows: [['name', 'qty'], ['Apple', 3], ['Pear', 5]], bold: true }])], 'book.xlsx')];
    if (/\.docx|\.pptx/.test(a) && !/zip/.test(a)) return 'office';
    if (/zip/.test(a)) return [new File([await TB.zipFiles([{ name: 'a.txt', data: U.enc('hello') }, { name: 'dir/b.txt', data: U.enc('world') }])], 'test.zip', { type: 'application/zip' })];
    if (/tar|gz/.test(a)) return [new File([TB.mktar([{ name: 'a.txt', data: U.enc('hello tar') }])], 'test.tar')];
    if (/\.srt|\.vtt/.test(a)) return [new File([SRT], 'subs.srt', { type: 'text/plain' })];
    if (/\.json/.test(a) && !/\.csv/.test(a)) return [new File(['[{"name":"Asha","city":"Pune"},{"name":"Ravi","city":"Delhi"}]'], 'data.json', { type: 'application/json' })];
    if (/\.xml/.test(a)) return [new File(['<root><item id="1">A</item><item id="2">B</item></root>'], 'data.xml', { type: 'text/xml' })];
    if (/\.html?/.test(a) && !/\.txt/.test(a)) return [new File(['<html><body><h1>Title</h1><p>Hello <b>world</b></p></body></html>'], 'page.html', { type: 'text/html' })];
    if (/\.md/.test(a) && !/\.csv/.test(a)) return [new File(['# Title\n\nHello **world**\n\n- one\n- two\n'], 'notes.md', { type: 'text/markdown' })];
    if (/\.csv|\.tsv/.test(a)) return [new File([CSV], 'data.csv', { type: 'text/csv' }), new File([CSV.replace('Asha', 'Zoya')], 'data2.csv', { type: 'text/csv' })];
    return [new File(['Hello world\nline two\nline three\n'], 'notes.txt', { type: 'text/plain' }), new File([CSV], 'data.csv', { type: 'text/csv' })];
  }
  const errNote = body => [...body.querySelectorAll('.note.err, .err')].map(n => n.textContent.trim()).filter(Boolean);

  R.files = async (from = 0, to = TB.tools.length) => {
    R.fileResults = R.fileResults || []; R.fdone = false;
    for (let i = from; i < Math.min(to, TB.tools.length); i++) {
      const t = TB.tools[i]; R.fprogress = i;
      location.hash = '#/t/' + t.slug; await sleep(400);
      const body = document.querySelector('#toolBody'); if (!body) continue;
      const fin = body.querySelector('input[type=file]'); if (!fin) continue;
      const rec = { slug: t.slug, issues: [], dl: [], file: '' };
      const origPush = rec.issues.push.bind(rec.issues);
      // route harness logging into this record
      const prev = window.__tbCur; window.__tbCur = rec;
      try {
        const files = await make(fin.getAttribute('accept'), t.slug);
        if (!files) { rec.file = 'skipped (video)'; R.fileResults.push(rec); continue; }
        if (files === 'office') { rec.file = 'skipped (office, tested before)'; R.fileResults.push(rec); continue; }
        rec.file = files.map(f => f.name).join(',');
        const dt = new DataTransfer(); (fin.multiple ? files : files.slice(0, 1)).forEach(f => dt.items.add(f));
        fin.files = dt.files; fin.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(1800);
        errNote(body).forEach(m => rec.issues.push('after-load: ' + m));
        const before = R.downloads.length;
        const btns = [...body.querySelectorAll('button.primary, .btn.primary')].filter(b => b.offsetParent !== null && !b.disabled);
        for (const b of btns.slice(0, 4).filter(b => b.id !== 'pp')) { try { b.click(); } catch (e) { rec.issues.push('click: ' + e.message); } await sleep(2200); }
        errNote(body).forEach(m => rec.issues.push('after-click: ' + m));
        rec.dl = R.downloads.slice(before);
        rec.outText = (body.innerText || '').slice(0, 120).replace(/\s+/g, ' ');
      } catch (e) { rec.issues.push('harness: ' + e.message); }
      window.__tbCur = prev;
      R.fileResults.push(rec);
    }
    R.fdone = true;
  };
})();
