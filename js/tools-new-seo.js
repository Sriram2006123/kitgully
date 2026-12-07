/* New high-value SEO tools: Resume Builder, Cover Letter Generator, Citation Generator, Salary Calculator, GST/VAT Invoice Generator, QR Code with Logo, Email Signature Generator. */
'use strict';
(function () {
const printHtml = (title, bodyCss, html) => {
  const w = window.open('', '_blank', 'width=900,height=1000');
  if (!w) { toast('Allow pop-ups to print or save as PDF'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${U.esc(title)}</title><style>body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#111;margin:0;padding:32px;line-height:1.5}${bodyCss}@media print{body{padding:0}@page{margin:14mm}}</style></head><body>${html}</body></html>`);
  w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 250);
};

/* ---------- 17. Resume Builder ---------- */
TB.add({ name: 'Resume Builder', slug: 'resume-builder', cat: 'business', icon: 'doc', pop: 3, tags: ['CAREER', 'PDF'],
  desc: 'Build a clean, ATS-friendly resume with live preview and instant Print / Save as PDF',
  render(el) {
    const def = {
      name: 'Aarav Sharma', title: 'Full-Stack Software Engineer', email: 'aarav@example.com', phone: '+91 98765 43210',
      location: 'Bengaluru, India', links: 'github.com/aarav · linkedin.com/in/aarav', accent: '#4f46e5', tpl: 'modern',
      summary: 'Product-focused software engineer with 4+ years of experience building fast web apps, APIs, and scalable cloud systems.',
      exp: 'Senior Software Engineer | Acme Tech | 2023 – Present\n- Led frontend performance overhaul, reducing load time by 42%.\n- Built real-time analytics dashboard serving 80k+ monthly users.\n\nSoftware Engineer | BrightApps | 2021 – 2023\n- Developed REST APIs and automated CI/CD pipelines.',
      edu: 'B.Tech in Computer Science | IIT Madras | 2017 – 2021\nCGPA: 8.7 / 10',
      skills: 'JavaScript, TypeScript, React, Node.js, Python, PostgreSQL, Docker, AWS',
    };
    let st = def;
    try { const s = JSON.parse(localStorage.getItem('tb-resume')); if (s) st = Object.assign({}, def, s); } catch {}
    el.innerHTML = `<div class="opts">
        <label class="field"><span>TEMPLATE</span><select class="inp" id="rsTpl"><option value="modern">Modern</option><option value="classic">Classic</option><option value="minimal">Minimal</option></select></label>
        <label class="field"><span>ACCENT</span><input type="color" id="rsCol" value="${st.accent}"></label>
        <button class="btn primary" id="rsPdf">Print / Save PDF</button>
        <button class="btn" id="rsReset">Reset sample</button>
      </div>
      <div class="panes" style="margin-top:12px">
        <div class="pane stack">
          <label class="field"><span>FULL NAME</span><input class="inp" data-k="name" value="${U.esc(st.name)}"></label>
          <label class="field"><span>ROLE / HEADLINE</span><input class="inp" data-k="title" value="${U.esc(st.title)}"></label>
          <div class="row" style="flex-wrap:wrap"><label class="field" style="flex:1;min-width:140px"><span>EMAIL</span><input class="inp" data-k="email" value="${U.esc(st.email)}"></label>
          <label class="field" style="flex:1;min-width:140px"><span>PHONE</span><input class="inp" data-k="phone" value="${U.esc(st.phone)}"></label></div>
          <div class="row" style="flex-wrap:wrap"><label class="field" style="flex:1;min-width:140px"><span>LOCATION</span><input class="inp" data-k="location" value="${U.esc(st.location)}"></label>
          <label class="field" style="flex:1;min-width:140px"><span>LINKS</span><input class="inp" data-k="links" value="${U.esc(st.links)}"></label></div>
          <label class="field"><span>SUMMARY</span><textarea class="inp" data-k="summary" rows="3">${U.esc(st.summary)}</textarea></label>
          <label class="field"><span>EXPERIENCE (Role | Company | Dates, then bullets with -)</span><textarea class="inp" data-k="exp" rows="7">${U.esc(st.exp)}</textarea></label>
          <label class="field"><span>EDUCATION</span><textarea class="inp" data-k="edu" rows="3">${U.esc(st.edu)}</textarea></label>
          <label class="field"><span>SKILLS (comma-separated)</span><textarea class="inp" data-k="skills" rows="2">${U.esc(st.skills)}</textarea></label>
        </div>
        <div class="pane"><div id="rsPrev" style="background:#fff;color:#111;padding:28px;border:1px solid var(--line-mid);border-radius:var(--r-lg);box-shadow:var(--sh)"></div></div>
      </div>`;
    const $ = s => el.querySelector(s); $('#rsTpl').value = st.tpl;
    const renderBlocks = txt => txt.split(/\n\s*\n/).map(b => {
      const ls = b.split('\n').map(l => l.trim()).filter(Boolean); if (!ls.length) return '';
      const head = ls[0].split('|').map(x => x.trim());
      const bullets = ls.slice(1).map(l => l.startsWith('-') ? `<li>${U.esc(l.slice(1).trim())}</li>` : `<p style="margin:3px 0">${U.esc(l)}</p>`).join('');
      return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${U.esc(head[0] || '')}${head[1] ? ' · ' + U.esc(head[1]) : ''}</strong><span style="color:#555;font-size:13px">${U.esc(head[2] || '')}</span></div>${bullets.includes('<li>') ? `<ul style="margin:4px 0 0 18px;padding:0;list-style:disc">${bullets}</ul>` : bullets}</div>`;
    }).join('');
    const html = () => {
      const c = st.accent, classic = st.tpl === 'classic', min = st.tpl === 'minimal';
      const sec = (t, body) => body ? `<div style="margin-top:14px"><h3 style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:${min ? '#111' : c};border-bottom:${classic ? '1px solid #222' : '2px solid ' + (min ? '#e5e7eb' : c)};padding-bottom:3px;margin:0 0 8px">${t}</h3>${body}</div>` : '';
      const contact = [st.email, st.phone, st.location, st.links].filter(Boolean).map(U.esc).join(' · ');
      const skills = st.skills.split(',').map(x => x.trim()).filter(Boolean).map(s => `<span style="display:inline-block;padding:2px 8px;margin:2px 4px 2px 0;border-radius:4px;background:${min ? '#f3f4f6' : c + '18'};color:${min ? '#111' : c};font-size:12.5px;font-weight:600">${U.esc(s)}</span>`).join('');
      return `<div style="font-family:${classic ? 'Georgia,serif' : 'system-ui,sans-serif'};font-size:13.5px;line-height:1.5;color:#111">
        <div style="${classic ? 'text-align:center;' : ''}border-bottom:${min ? '1px solid #e5e7eb' : '3px solid ' + c};padding-bottom:12px">
          <h1 style="margin:0;font-size:24px;color:${min ? '#111' : c}">${U.esc(st.name)}</h1>
          <div style="font-size:14.5px;font-weight:600;color:#333;margin-top:2px">${U.esc(st.title)}</div>
          <div style="font-size:12.5px;color:#555;margin-top:4px">${contact}</div>
        </div>
        ${sec('Summary', st.summary ? `<p style="margin:0">${U.esc(st.summary)}</p>` : '')}
        ${sec('Experience', renderBlocks(st.exp))}
        ${sec('Education', renderBlocks(st.edu))}
        ${sec('Skills', skills ? `<div>${skills}</div>` : '')}
      </div>`;
    };
    const upd = () => { $('#rsPrev').innerHTML = html(); try { localStorage.setItem('tb-resume', JSON.stringify(st)); } catch {} };
    el.addEventListener('input', e => {
      if (e.target.dataset.k) st[e.target.dataset.k] = e.target.value;
      else if (e.target.id === 'rsCol') st.accent = e.target.value;
      else if (e.target.id === 'rsTpl') st.tpl = e.target.value;
      upd();
    });
    $('#rsPdf').onclick = () => printHtml(`${st.name} - Resume`, '', html());
    $('#rsReset').onclick = () => { st = Object.assign({}, def); el.querySelectorAll('[data-k]').forEach(f => f.value = st[f.dataset.k]); $('#rsCol').value = st.accent; $('#rsTpl').value = st.tpl; upd(); };
    upd();
  } });

/* ---------- 18. Cover Letter Generator ---------- */
TB.add({ name: 'Cover Letter Generator', slug: 'cover-letter-generator', cat: 'business', icon: 'doc', pop: 12, tags: ['CAREER', 'WRITING'],
  desc: 'Generate a tailored, professional cover letter with live preview, copy and PDF export',
  render(el) {
    el.innerHTML = `<div class="panes">
        <div class="pane stack">
          <label class="field"><span>YOUR NAME</span><input class="inp" id="clName" value="Aarav Sharma"></label>
          <label class="field"><span>YOUR EMAIL / PHONE</span><input class="inp" id="clCont" value="aarav@example.com · +91 98765 43210"></label>
          <div class="row"><label class="field" style="flex:1"><span>JOB TITLE</span><input class="inp" id="clRole" value="Frontend Engineer"></label>
          <label class="field" style="flex:1"><span>COMPANY</span><input class="inp" id="clComp" value="Acme Corp"></label></div>
          <div class="row"><label class="field" style="flex:1"><span>HIRING MANAGER</span><input class="inp" id="clMgr" value="Hiring Team"></label>
          <label class="field" style="flex:1"><span>TONE</span><select class="inp" id="clTone"><option value="pro" selected>Professional</option><option value="enth">Enthusiastic</option><option value="concise">Concise</option></select></label></div>
          <label class="field"><span>KEY SKILLS</span><input class="inp" id="clSkills" value="React, TypeScript, performance optimization, and accessible UI design"></label>
          <label class="field"><span>TOP ACHIEVEMENT</span><textarea class="inp" id="clAch" rows="3">In my previous role, I redesigned the checkout flow and improved conversion by 18% while cutting page load times nearly in half.</textarea></label>
        </div>
        <div class="pane">
          <div class="pane-h"><span>GENERATED COVER LETTER</span><div class="row"><button class="btn sm primary" id="clCp">Copy</button><button class="btn sm" id="clPdf">Print / PDF</button></div></div>
          <textarea class="io" id="clOut" rows="16"></textarea>
        </div>
      </div>`;
    const $ = s => el.querySelector(s);
    const build = () => {
      const name = $('#clName').value.trim(), cont = $('#clCont').value.trim(), role = $('#clRole').value.trim(), comp = $('#clComp').value.trim(), mgr = $('#clMgr').value.trim() || 'Hiring Manager', skills = $('#clSkills').value.trim(), ach = $('#clAch').value.trim(), tone = $('#clTone').value;
      const date = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      const open = tone === 'enth' ? `I am thrilled to apply for the ${role} role at ${comp}. I have long admired ${comp}'s product craft and would love to bring my energy and experience to your team.`
        : tone === 'concise' ? `I am writing to apply for the ${role} position at ${comp}. With hands-on experience in ${skills}, I can contribute immediately to your team.`
        : `I am writing to express my strong interest in the ${role} position at ${comp}. My background in ${skills} aligns closely with the goals of your team.`;
      const close = tone === 'concise' ? `Thank you for your time. I would welcome the chance to discuss how I can support ${comp}.` : `Thank you for considering my application. I would welcome the opportunity to discuss how my skills and experience can contribute to ${comp}'s continued success.`;
      $('#clOut').value = `${name}\n${cont}\n\n${date}\n\nDear ${mgr},\n\n${open}\n\n${ach}\n\nI am particularly excited about bringing my strengths in ${skills} to ${comp} and collaborating with your team to deliver measurable impact.\n\n${close}\n\nSincerely,\n${name}`;
    };
    el.addEventListener('input', e => { if (e.target.id !== 'clOut') build(); });
    $('#clCp').onclick = () => U.copy($('#clOut').value);
    $('#clPdf').onclick = () => printHtml('Cover Letter', 'pre{white-space:pre-wrap;font:15px/1.65 Georgia,serif}', `<pre>${U.esc($('#clOut').value)}</pre>`);
    build();
  } });

/* ---------- 19. Citation Generator ---------- */
TB.add({ name: 'Citation Generator', slug: 'citation-generator', cat: 'student', icon: 'grad', pop: 8, tags: ['STUDENT', 'WRITING'],
  desc: 'Generate APA 7, MLA 9, Chicago, Harvard and IEEE citations for websites, books and journals',
  render(el) {
    el.innerHTML = `<div class="opts">
        <label class="field"><span>SOURCE TYPE</span><select class="inp" id="ciType"><option value="web">Website</option><option value="book">Book</option><option value="journal">Journal Article</option></select></label>
        <label class="field"><span>STYLE</span><select class="inp" id="ciStyle"><option value="apa">APA 7th</option><option value="mla">MLA 9th</option><option value="chicago">Chicago 17th</option><option value="harvard">Harvard</option><option value="ieee">IEEE</option></select></label>
      </div>
      <div class="opts" style="margin-top:8px">
        <label class="field"><span>AUTHOR (First Last)</span><input class="inp" id="ciAuth" value="Ada Lovelace" style="width:180px"></label>
        <label class="field"><span>YEAR</span><input class="inp" id="ciYear" value="2025" style="width:90px"></label>
        <label class="field wide"><span>TITLE</span><input class="inp" id="ciTitle" value="Notes on the Analytical Engine"></label>
        <label class="field"><span>SITE / PUBLISHER / JOURNAL</span><input class="inp" id="ciPub" value="Scientific Memoirs" style="width:190px"></label>
        <label class="field wide"><span>URL / DOI (optional)</span><input class="inp" id="ciUrl" value="https://example.com/notes"></label>
      </div>
      <div class="card" style="margin-top:14px">
        <div class="lbl2">FORMATTED CITATION</div>
        <div id="ciOut" style="font-size:15.5px;line-height:1.6;margin:8px 0"></div>
        <div class="lbl2" style="margin-top:12px">IN-TEXT CITATION</div>
        <div id="ciIn" class="mono" style="margin:4px 0 12px"></div>
        <div class="row"><button class="btn primary" id="ciCp">Copy citation</button><button class="btn" id="ciAdd">+ Add to bibliography</button></div>
      </div>
      <div id="ciBibWrap" style="margin-top:14px;display:none"><div class="pane-h"><span>BIBLIOGRAPHY</span><button class="btn sm" id="ciBibCp">Copy all</button></div><textarea class="io" id="ciBib" rows="5"></textarea></div>`;
    const $ = s => el.querySelector(s); let curPlain = '', bib = [];
    const fmtAuthor = (raw, style) => {
      const p = raw.trim().split(/\s+/).filter(Boolean);
      if (p.length < 2) return raw.trim() || 'Anonymous';
      const last = p[p.length - 1], firsts = p.slice(0, -1), inits = firsts.map(x => x[0].toUpperCase() + '.').join(' ');
      if (style === 'apa' || style === 'harvard') return `${last}, ${inits}`;
      if (style === 'ieee') return `${inits} ${last}`;
      return `${last}, ${firsts.join(' ')}`;
    };
    const upd = () => {
      const a = $('#ciAuth').value.trim(), y = $('#ciYear').value.trim() || 'n.d.', t = $('#ciTitle').value.trim(), pub = $('#ciPub').value.trim(), url = $('#ciUrl').value.trim(), st = $('#ciStyle').value, tp = $('#ciType').value;
      const last = a.split(/\s+/).filter(Boolean).slice(-1)[0] || 'Anonymous', fa = fmtAuthor(a, st);
      let html = '', intext = '';
      if (st === 'apa') {
        html = `${U.esc(fa)} (${U.esc(y)}). ${tp === 'journal' ? U.esc(t) : `<i>${U.esc(t)}</i>`}. ${pub ? (tp === 'journal' ? `<i>${U.esc(pub)}</i>. ` : `${U.esc(pub)}. `) : ''}${url ? U.esc(url) : ''}`;
        intext = `(${last}, ${y})`;
      } else if (st === 'mla') {
        html = `${U.esc(fa)}. ${tp === 'book' ? `<i>${U.esc(t)}</i>` : `“${U.esc(t)}.”`} ${pub ? `<i>${U.esc(pub)}</i>, ` : ''}${U.esc(y)}${url ? ', ' + U.esc(url) : ''}.`;
        intext = `(${last})`;
      } else if (st === 'chicago') {
        html = `${U.esc(fa)}. ${U.esc(y)}. ${tp === 'book' ? `<i>${U.esc(t)}</i>` : `“${U.esc(t)}.”`} ${pub ? `${U.esc(pub)}. ` : ''}${url ? U.esc(url) : ''}`;
        intext = `(${last} ${y})`;
      } else if (st === 'harvard') {
        html = `${U.esc(fa)} (${U.esc(y)}) ${tp === 'book' ? `<i>${U.esc(t)}</i>` : `'${U.esc(t)}'`}, ${pub ? `<i>${U.esc(pub)}</i>` : ''}${url ? `. Available at: ${U.esc(url)}` : ''}.`;
        intext = `(${last}, ${y})`;
      } else {
        html = `${U.esc(fa)}, “${U.esc(t)},” ${pub ? `<i>${U.esc(pub)}</i>, ` : ''}${U.esc(y)}.${url ? ' [Online]. Available: ' + U.esc(url) : ''}`;
        intext = `[1]`;
      }
      $('#ciOut').innerHTML = html; $('#ciIn').textContent = intext; curPlain = $('#ciOut').textContent;
    };
    el.addEventListener('input', upd); el.addEventListener('change', upd);
    $('#ciCp').onclick = () => U.copy(curPlain);
    $('#ciAdd').onclick = () => { bib.push(curPlain); $('#ciBibWrap').style.display = 'block'; $('#ciBib').value = bib.join('\n\n'); };
    $('#ciBibCp').onclick = () => U.copy($('#ciBib').value);
    upd();
  } });

/* ---------- 20. Salary Calculator ---------- */
TB.add({ name: 'Salary Calculator', slug: 'salary-calculator', cat: 'business', icon: 'briefcase', pop: 7, tags: ['FINANCE', 'CALC'],
  desc: 'Convert annual, monthly, bi-weekly, weekly, daily and hourly pay with gross vs. take-home estimates',
  noInput: true, html: true, rerun: 'Calculate',
  options: [
    { id: 'amt', label: 'Salary amount', type: 'number', value: 75000, step: 'any', width: 130 },
    { id: 'per', label: 'Per', type: 'select', value: 'year', options: [['year', 'Year'], ['month', 'Month'], ['biweek', 'Bi-weekly'], ['week', 'Week'], ['day', 'Day'], ['hour', 'Hour']] },
    { id: 'cur', label: 'Currency', type: 'select', value: '$', options: ['$', '₹', '€', '£', 'A$', 'C$'] },
    { id: 'hpw', label: 'Hours / week', type: 'number', value: 40, min: 1, max: 120, width: 90 },
    { id: 'dpw', label: 'Days / week', type: 'number', value: 5, min: 1, max: 7, width: 80 },
    { id: 'tax', label: 'Est. tax / deductions %', type: 'number', value: 20, min: 0, max: 80, step: 'any', width: 95 },
  ],
  run(_, o) {
    if (!(o.amt >= 0)) throw new Error('Enter a valid salary amount');
    const hpy = o.hpw * 52, dpy = o.dpw * 52;
    const mult = { year: 1, month: 12, biweek: 26, week: 52, day: dpy, hour: hpy };
    const ann = o.amt * mult[o.per], netF = 1 - Math.min(80, Math.max(0, o.tax || 0)) / 100;
    const fmt = v => o.cur + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const rows = [
      ['Annual', fmt(ann), fmt(ann * netF)],
      ['Monthly', fmt(ann / 12), fmt(ann * netF / 12)],
      ['Bi-weekly (26/yr)', fmt(ann / 26), fmt(ann * netF / 26)],
      ['Weekly (52/yr)', fmt(ann / 52), fmt(ann * netF / 52)],
      ['Daily', fmt(ann / dpy), fmt(ann * netF / dpy)],
      ['Hourly', fmt(ann / hpy), fmt(ann * netF / hpy)],
    ];
    return { html: `<div class="big-out">${fmt(ann)}<small style="font-size:15px;font-weight:600;color:var(--ink-3)"> / year gross</small></div><div class="note" style="margin:2px 0 12px">Estimated take-home after ${o.tax}% deductions: <b>${fmt(ann * netF)}/yr</b> (${fmt(ann * netF / 12)}/mo)</div>` + U.table(['Period', 'Gross Pay', 'Est. Take-Home'], rows) };
  } });

/* ---------- 21. GST / VAT Invoice Generator ---------- */
TB.add({ name: 'GST / VAT Invoice Generator', slug: 'gst-vat-invoice-generator', cat: 'business', icon: 'briefcase', pop: 6, tags: ['FINANCE', 'INVOICE', 'PDF'],
  desc: 'Create professional GST (CGST/SGST/IGST) or VAT tax invoices and export as PDF',
  render(el) {
    let items = [{ desc: 'Web Development Services', hsn: '998314', qty: 1, rate: 25000, tax: 18 }, { desc: 'UI/UX Consultation', hsn: '998313', qty: 2, rate: 4000, tax: 18 }];
    el.innerHTML = `<div class="opts">
        <label class="field"><span>TAX MODE</span><select class="inp" id="ivMode"><option value="gst-intra" selected>GST (CGST + SGST)</option><option value="gst-inter">GST (IGST)</option><option value="vat">VAT</option></select></label>
        <label class="field"><span>CURRENCY</span><select class="inp" id="ivCur"><option value="₹" selected>₹ INR</option><option value="$">$ USD</option><option value="€">€ EUR</option><option value="£">£ GBP</option></select></label>
        <label class="field"><span>INVOICE #</span><input class="inp mono" id="ivNo" value="INV-2026-001" style="width:140px"></label>
        <label class="field"><span>DATE</span><input class="inp" type="date" id="ivDate" value="${new Date().toISOString().slice(0, 10)}"></label>
        <button class="btn primary" id="ivPdf">Print / Save PDF</button>
      </div>
      <div class="panes" style="margin-top:12px">
        <div class="pane stack">
          <label class="field"><span>SELLER NAME & ADDRESS</span><textarea class="inp" id="ivFrom" rows="2">KitGully Studio Pvt Ltd\nBengaluru, Karnataka</textarea></label>
          <label class="field"><span>SELLER GSTIN / VAT ID</span><input class="inp mono" id="ivG1" value="29ABCDE1234F1Z5"></label>
          <label class="field"><span>BILL TO (CLIENT)</span><textarea class="inp" id="ivTo" rows="2">Acme Innovations\nMumbai, Maharashtra</textarea></label>
          <label class="field"><span>CLIENT GSTIN / VAT ID (optional)</span><input class="inp mono" id="ivG2" value=""></label>
          <div class="pane-h" style="margin-top:6px"><span>LINE ITEMS</span><button class="btn sm" id="ivAdd">+ Add item</button></div>
          <div id="ivItems" class="stack"></div>
        </div>
        <div class="pane"><div id="ivPrev" style="background:#fff;color:#111;padding:24px;border:1px solid var(--line-mid);border-radius:var(--r-lg);box-shadow:var(--sh)"></div></div>
      </div>`;
    const $ = s => el.querySelector(s);
    const drawItems = () => {
      $('#ivItems').innerHTML = items.map((it, i) => `<div class="row" data-i="${i}" style="gap:6px;flex-wrap:wrap">
        <input class="inp" data-k="desc" value="${U.esc(it.desc)}" placeholder="Description" style="flex:2;min-width:130px">
        <input class="inp mono" data-k="hsn" value="${U.esc(it.hsn)}" placeholder="HSN/SAC" style="width:78px">
        <input class="inp" data-k="qty" type="number" min="0" step="any" value="${it.qty}" style="width:62px" title="Qty">
        <input class="inp" data-k="rate" type="number" min="0" step="any" value="${it.rate}" style="width:88px" title="Rate">
        <input class="inp" data-k="tax" type="number" min="0" max="100" step="any" value="${it.tax}" style="width:62px" title="Tax %">
        <button class="btn sm" data-del="${i}">×</button></div>`).join('');
    };
    const buildHtml = () => {
      const mode = $('#ivMode').value, cur = $('#ivCur').value;
      const fmt = v => cur + (+v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      let sub = 0, taxTot = 0;
      const rows = items.map(it => {
        const base = (+it.qty || 0) * (+it.rate || 0), t = base * (+it.tax || 0) / 100;
        sub += base; taxTot += t;
        return `<tr><td>${U.esc(it.desc)}</td><td>${U.esc(it.hsn)}</td><td style="text-align:right">${it.qty}</td><td style="text-align:right">${fmt(it.rate)}</td><td style="text-align:right">${it.tax}%</td><td style="text-align:right">${fmt(base + t)}</td></tr>`;
      }).join('');
      const taxLines = mode === 'gst-intra' ? `<tr><td colspan="5" style="text-align:right">CGST</td><td style="text-align:right">${fmt(taxTot / 2)}</td></tr><tr><td colspan="5" style="text-align:right">SGST</td><td style="text-align:right">${fmt(taxTot / 2)}</td></tr>`
        : `<tr><td colspan="5" style="text-align:right">${mode === 'vat' ? 'VAT' : 'IGST'}</td><td style="text-align:right">${fmt(taxTot)}</td></tr>`;
      return `<div style="font-size:13.5px;color:#111">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #4f46e5;padding-bottom:12px;margin-bottom:14px">
          <div><h2 style="margin:0;color:#4f46e5">TAX INVOICE</h2><div style="color:#555;font-size:12.5px">${mode === 'vat' ? 'VAT Invoice' : 'GST Tax Invoice'}</div></div>
          <div style="text-align:right"><div><b>${U.esc($('#ivNo').value)}</b></div><div style="color:#555">Date: ${U.esc($('#ivDate').value)}</div></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:16px">
          <div><div style="font-size:11px;color:#666;text-transform:uppercase;font-weight:700">From</div><div style="white-space:pre-line;font-weight:600">${U.esc($('#ivFrom').value)}</div>${$('#ivG1').value ? `<div style="font-size:12px;color:#555">Tax ID: ${U.esc($('#ivG1').value)}</div>` : ''}</div>
          <div><div style="font-size:11px;color:#666;text-transform:uppercase;font-weight:700">Bill To</div><div style="white-space:pre-line;font-weight:600">${U.esc($('#ivTo').value)}</div>${$('#ivG2').value ? `<div style="font-size:12px;color:#555">Tax ID: ${U.esc($('#ivG2').value)}</div>` : ''}</div>
        </div>
        <div style="overflow-x:auto"><table style="width:100%;min-width:420px;border-collapse:collapse;font-size:13px">
          <thead><tr style="background:#f3f4f6"><th style="text-align:left;padding:7px;border-bottom:1px solid #d1d5db">Item</th><th style="text-align:left;padding:7px;border-bottom:1px solid #d1d5db">HSN/Code</th><th style="text-align:right;padding:7px;border-bottom:1px solid #d1d5db">Qty</th><th style="text-align:right;padding:7px;border-bottom:1px solid #d1d5db">Rate</th><th style="text-align:right;padding:7px;border-bottom:1px solid #d1d5db">Tax</th><th style="text-align:right;padding:7px;border-bottom:1px solid #d1d5db">Amount</th></tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr><td colspan="5" style="text-align:right;padding-top:10px">Subtotal</td><td style="text-align:right;padding-top:10px">${fmt(sub)}</td></tr>${taxLines}
          <tr style="font-weight:800;font-size:15px"><td colspan="5" style="text-align:right;padding-top:8px;border-top:2px solid #111">Grand Total</td><td style="text-align:right;padding-top:8px;border-top:2px solid #111">${fmt(sub + taxTot)}</td></tr></tfoot>
        </table></div></div>`;
    };
    const upd = () => { $('#ivPrev').innerHTML = buildHtml(); };
    $('#ivItems').addEventListener('input', e => { const r = e.target.closest('[data-i]'); if (!r) return; items[+r.dataset.i][e.target.dataset.k] = e.target.value; upd(); });
    $('#ivItems').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; items.splice(+b.dataset.del, 1); drawItems(); upd(); });
    $('#ivAdd').onclick = () => { items.push({ desc: 'New item', hsn: '', qty: 1, rate: 1000, tax: 18 }); drawItems(); upd(); };
    el.addEventListener('input', e => { if (!e.target.closest('#ivItems')) upd(); });
    el.addEventListener('change', upd);
    $('#ivPdf').onclick = () => printHtml($('#ivNo').value || 'Invoice', 'td,th{padding:6px}', buildHtml());
    drawItems(); upd();
  } });

/* ---------- 22. QR Code with Logo ---------- */
TB.add({ name: 'QR Code with Logo', slug: 'qr-code-with-logo', cat: 'utilities', icon: 'grid', pop: 12, tags: ['IMAGE', 'QR'],
  desc: 'Generate a branded high-error-correction QR code with your custom center logo as PNG',
  render(el) {
    el.innerHTML = `<div class="opts">
        <label class="field wide"><span>URL OR TEXT</span><input class="inp" id="qlTxt" value="https://kitgully.pages.dev"></label>
        <label class="field"><span>SIZE (PX)</span><input class="inp" type="number" id="qlSz" value="600" min="200" max="2048" step="50" style="width:90px"></label>
        <label class="field"><span>LOGO %</span><input class="inp" type="number" id="qlLp" value="22" min="10" max="30" style="width:75px"></label>
        <label class="field"><span>COLOR</span><input type="color" id="qlFg" value="#151831"></label>
        <label class="field"><span>BG</span><input type="color" id="qlBg" value="#ffffff"></label>
      </div>
      <div id="qlDrop" style="margin-top:10px"></div>
      <div class="card" style="margin-top:12px;text-align:center">
        <canvas id="qlCv" style="max-width:340px;width:100%;border-radius:var(--r-lg);border:1px solid var(--line-mid)"></canvas>
        <div class="row" style="justify-content:center;margin-top:12px"><button class="btn primary" id="qlDl">Download PNG</button><button class="btn" id="qlClr">Remove logo</button></div>
        <div class="note" id="qlSt">Uses Level H (30%) error correction so the QR stays scannable with a center logo.</div>
      </div>`;
    const $ = s => el.querySelector(s); let logoImg = null;
    const draw = () => {
      const txt = $('#qlTxt').value.trim(); if (!txt) return;
      try {
        const q = TB.QR.encode(txt, 'H'), m = 4, sz = Math.max(200, Math.min(2048, +$('#qlSz').value || 600));
        const sc = Math.max(2, Math.floor(sz / (q.size + m * 2)));
        const src = TB.qrCanvas(q, sc, m, $('#qlFg').value, $('#qlBg').value);
        const cv = $('#qlCv'); cv.width = src.width; cv.height = src.height;
        const ctx = cv.getContext('2d'); ctx.drawImage(src, 0, 0);
        if (logoImg) {
          const pct = Math.min(30, Math.max(10, +$('#qlLp').value || 22)) / 100;
          const lw = Math.round(cv.width * pct), pad = Math.round(lw * 0.14), bw = lw + pad * 2;
          const bx = (cv.width - bw) / 2, by = (cv.height - bw) / 2, r = Math.round(bw * 0.18);
          ctx.fillStyle = $('#qlBg').value;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bw, r); ctx.fill();
          ctx.drawImage(logoImg, (cv.width - lw) / 2, (cv.height - lw) / 2, lw, lw);
        }
        $('#qlSt').className = 'note'; $('#qlSt').textContent = `${cv.width}×${cv.height}px · Error correction: High (30%). Test with your phone camera before printing.`;
      } catch (e) { $('#qlSt').className = 'note err'; $('#qlSt').textContent = e.message; }
    };
    TB.pdf.dropZone($('#qlDrop'), { accept: 'image/*', label: 'Drop a logo image (PNG/SVG/JPG) to place in the center', onFiles: async fs => {
      const u = URL.createObjectURL(fs[0]), im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u);
      logoImg = im; $('#qlDrop .drop').firstChild.textContent = `Logo: ${fs[0].name} (click to change)`; draw();
    } });
    $('#qlClr').onclick = () => { logoImg = null; $('#qlDrop .drop').firstChild.textContent = 'Drop a logo image (PNG/SVG/JPG) to place in the center'; draw(); };
    $('#qlDl').onclick = async () => U.download('qr-logo.png', await U.canvasBlob($('#qlCv')));
    el.addEventListener('input', draw); draw();
  } });

/* ---------- 23. Email Signature Generator ---------- */
TB.add({ name: 'Email Signature Generator', slug: 'email-signature-generator', cat: 'social', icon: 'heart', pop: 9, tags: ['EMAIL', 'HTML'],
  desc: 'Design a clean HTML email signature for Gmail, Outlook and Apple Mail with 1-click rich copy',
  render(el) {
    el.innerHTML = `<div class="panes">
        <div class="pane stack">
          <div class="row"><label class="field" style="flex:1"><span>FULL NAME</span><input class="inp" id="esN" value="Aarav Sharma"></label>
          <label class="field" style="flex:1"><span>JOB TITLE</span><input class="inp" id="esT" value="Product Designer"></label></div>
          <div class="row"><label class="field" style="flex:1"><span>COMPANY</span><input class="inp" id="esC" value="KitGully Studio"></label>
          <label class="field" style="flex:1"><span>ACCENT COLOR</span><input type="color" id="esCol" value="#4f46e5"></label></div>
          <div class="row"><label class="field" style="flex:1"><span>EMAIL</span><input class="inp" id="esE" value="aarav@example.com"></label>
          <label class="field" style="flex:1"><span>PHONE</span><input class="inp" id="esP" value="+91 98765 43210"></label></div>
          <div class="row"><label class="field" style="flex:1"><span>WEBSITE</span><input class="inp" id="esW" value="https://kitgully.pages.dev"></label>
          <label class="field" style="flex:1"><span>LINKEDIN URL</span><input class="inp" id="esL" value="https://linkedin.com/in/aarav"></label></div>
          <label class="field"><span>AVATAR / LOGO URL (optional)</span><input class="inp" id="esImg" placeholder="https://.../photo.jpg"></label>
        </div>
        <div class="pane">
          <div class="pane-h"><span>LIVE PREVIEW (EMAIL-CLIENT SAFE)</span></div>
          <div id="esPrev" class="card" style="background:#fff;color:#111;padding:20px;overflow-x:auto"></div>
          <div class="row" style="margin-top:12px">
            <button class="btn primary" id="esCopyRich">Copy signature (for Gmail/Outlook)</button>
            <button class="btn" id="esCopyHtml">Copy HTML code</button>
          </div>
          <div class="note" id="esSt">Click "Copy signature" and paste directly into Gmail → Settings → Signature.</div>
        </div>
      </div>`;
    const $ = s => el.querySelector(s); let html = '';
    const upd = () => {
      const n = $('#esN').value, t = $('#esT').value, c = $('#esC').value, col = $('#esCol').value, e = $('#esE').value, p = $('#esP').value, w = $('#esW').value, l = $('#esL').value, img = $('#esImg').value.trim();
      const lines = [
        e && `<a href="mailto:${U.esc(e)}" style="color:#374151;text-decoration:none">${U.esc(e)}</a>`,
        p && `<span style="color:#374151">${U.esc(p)}</span>`,
        w && `<a href="${U.esc(w)}" style="color:${col};text-decoration:none">${U.esc(w.replace(/^https?:\/\//, ''))}</a>`,
        l && `<a href="${U.esc(l)}" style="color:${col};text-decoration:none">LinkedIn</a>`,
      ].filter(Boolean);
      html = `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:13.5px;line-height:1.45;color:#111827"><tr>${img ? `<td style="padding-right:14px;vertical-align:top"><img src="${U.esc(img)}" width="64" height="64" style="border-radius:50%;object-fit:cover;display:block"></td>` : ''}<td style="border-left:3px solid ${col};padding-left:14px;vertical-align:top"><div style="font-size:16px;font-weight:700;color:#111827">${U.esc(n)}</div><div style="font-size:13px;color:${col};font-weight:600;margin-bottom:6px">${U.esc(t)}${c ? ' · ' + U.esc(c) : ''}</div><div style="font-size:12.5px;color:#374151">${lines.join(' &nbsp;|&nbsp; ')}</div></td></tr></table>`;
      $('#esPrev').innerHTML = html;
    };
    $('#esCopyRich').onclick = async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([$('#esPrev').innerText], { type: 'text/plain' }) })]);
        toast('Rich signature copied! Paste into Gmail or Outlook.');
      } catch { U.copy(html); toast('Copied HTML (rich copy unavailable in this browser)'); }
    };
    $('#esCopyHtml').onclick = () => U.copy(html);
    el.addEventListener('input', upd); upd();
  } });
})();
