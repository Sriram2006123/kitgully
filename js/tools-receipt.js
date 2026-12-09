/* Receipt & Payment Voucher Maker: payment receipts (money received) and payment vouchers (money paid), with
   amount in words, payment mode, reference, logo, 3 templates, signature, saved records, PDF/print/CSV and backup.
   Shares the document engine of the Invoice Generator (TB.invoiceKit). Everything stays in this browser. */
'use strict';
(function () {
const KEY = 'kg-receipt', K = TB.invoiceKit;
const { esc, nl, money, fmtNum, fmtDate, amountWords, makePdf, fitCanvas, trimCanvas, inkOnly, CURS, CUR_LOC, LOCS, curName, locLabel, textOn, todayIso, uid, clone, rnd, digits, opt, COLS, INV_CSS, SIG_FONTS, defCur, defLoc } = K;
const MODES = ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'Card', 'Demand draft', 'Online'];
const TYPES = { receipt: { title: 'Payment Receipt', party: 'Received from', amt: 'Amount received', pre: 'RC-', sig: 'Receiver signature', verb: 'received' }, voucher: { title: 'Payment Voucher', party: 'Paid to', amt: 'Amount paid', pre: 'PV-', sig: 'Authorised signatory', verb: 'paid' } };

const RC_CSS = `.kgi-page{min-height:0}
.kgr-box{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:16px 22px;border-radius:10px;background:var(--c);color:var(--ct);margin-bottom:20px}
.kgr-box .l{font-size:11px;letter-spacing:.1em;text-transform:uppercase;opacity:.85;font-weight:700}.kgr-box .v{font-size:30px;font-weight:800;line-height:1.1}
.kgr-rows{width:100%;border-collapse:collapse;margin-bottom:18px}
.kgr-rows td{padding:10px 8px;border-bottom:1px solid #e6e8ef;vertical-align:top}
.kgr-rows td:first-child{width:170px;color:#6b7080;font-size:11px;letter-spacing:.06em;text-transform:uppercase;font-weight:700;padding-top:12px}
.kgr-rows td:last-child{font-size:14px}
.kgr-stamp{position:absolute;right:56px;top:210px;transform:rotate(-12deg);border:4px solid #15803d;color:#15803d;border-radius:10px;padding:2px 16px;font-size:30px;font-weight:900;letter-spacing:.12em;opacity:.7;text-transform:uppercase}
.t-minimal .kgr-box{background:none;color:#111827;border:2px solid var(--c)}.t-minimal .kgr-box .v{color:var(--c)}
.t-modern .kgr-rows tr:nth-child(odd) td{background:#f7f8fb}`;

function docHtml(S) {
  const p = S.prof, r = S.rc, T = TYPES[r.type], L = r.locale, C = r.currency, m = v => money(v, C, L), from = (p.from || '').split('\n'), amt = rnd(+r.amount || 0, digits(C));
  const rows = [[T.party, `<b>${esc((r.party || '').split('\n')[0])}</b>${(r.party || '').includes('\n') ? '<br/>' + nl(r.party.split('\n').slice(1).join('\n')) : ''}`], ['Amount in words', esc(amountWords(amt, C))], [`${r.type === 'receipt' ? 'Payment for' : 'Being payment of'}`, nl(r.purpose)], ['Payment mode', esc(r.mode) + (r.ref ? ` · Ref: ${esc(r.ref)}` : '')],
    ...(r.invoiceNo ? [['Against invoice', esc(r.invoiceNo)]] : []), ...(r.fields || []).filter(f => f.l || f.v).map(f => [esc(f.l), esc(f.v)])].filter(x => x[1]);
  return `<div class="kgi t-${esc(p.tpl)}" style="--c:${esc(p.color)};--ct:${textOn(p.color)}"><style>${INV_CSS}${RC_CSS}</style><div class="kgi-page" style="position:relative">
<header class="kgi-head brk"><div class="kgi-from">${p.logo ? `<img class="kgi-logo" src="${p.logo}" alt=""/>` : ''}<b>${esc(from[0])}</b>${from.length > 1 ? '<br/>' + nl(from.slice(1).join('\n')) : ''}${p.taxId ? `<div class="kgi-muted">${esc(p.taxLabel || 'Tax ID')}: ${esc(p.taxId)}</div>` : ''}</div>
<div class="kgi-title"><h1>${esc(r.title || T.title)}</h1><table class="kgi-meta"><tr><td>${r.type === 'receipt' ? 'Receipt no.' : 'Voucher no.'}</td><td>${esc(r.no)}</td></tr><tr><td>Date</td><td>${esc(fmtDate(r.date, L))}</td></tr></table></div></header>
<section class="kgr-box brk"><div><div class="l">${T.amt}</div><div class="v">${m(amt)}</div></div>${r.stamp ? `<div style="font-weight:800;letter-spacing:.12em;text-transform:uppercase;border:3px solid currentColor;border-radius:8px;padding:2px 14px;transform:rotate(-8deg)">${esc(r.stamp)}</div>` : ''}</section>
<table class="kgr-rows brk">${rows.map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table>
<section class="kgi-foot brk"><div class="kgi-notes">${r.notes ? `<p>${nl(r.notes)}</p>` : ''}</div>${p.sig || p.sigLabel ? `<div class="kgi-sig">${p.sig ? `<img src="${p.sig}" alt=""/>` : '<div style="height:56px"></div>'}<div class="ln">${esc(p.sigLabel || T.sig)}</div></div>` : ''}</section>
</div></div>`;
}

const blankProf = () => ({ from: 'Your Business Name\nStreet address\nCity, State, PIN\nPhone · email@example.com', taxLabel: defCur === 'INR' ? 'GSTIN' : 'Tax ID', taxId: '', logo: '', color: '#0f766e', tpl: 'modern', prefixR: 'RC-', prefixV: 'PV-', nextR: 1, nextV: 1, pad: 4, sig: '', sigLabel: '', currency: defCur, locale: defLoc });
const fmtNo = (p, t) => (t === 'receipt' ? p.prefixR : p.prefixV) + String(t === 'receipt' ? p.nextR : p.nextV).padStart(Math.max(1, +p.pad || 1), '0');
function nextNo(S, type) {
  const used = new Set(S.saved.map(x => x.no)), key = type === 'receipt' ? 'nextR' : 'nextV'; S.prof[key] = Math.max(1, +S.prof[key] || 1);
  while (used.has(fmtNo(S.prof, type))) S.prof[key]++; return fmtNo(S.prof, type);
}
const blankRc = (p, type) => ({ id: uid(), type: type || 'receipt', title: '', no: '', date: todayIso(), party: '', amount: '', purpose: '', mode: 'Cash', ref: '', invoiceNo: '', stamp: 'PAID', fields: [], notes: '', currency: p.currency, locale: p.locale });
function load() {
  let S = null; try { S = JSON.parse(localStorage.getItem(KEY)); } catch { }
  if (!S || typeof S !== 'object' || !S.prof) {
    S = { v: 1, kind: 'receipt', prof: blankProf(), rc: null, saved: [] };
    let I = null; try { I = JSON.parse(localStorage.getItem('kg-invoice-pro')); } catch { }
    if (I && I.prof) for (const k of ['from', 'taxLabel', 'taxId', 'logo', 'color', 'tpl', 'sig', 'currency', 'locale']) if (I.prof[k] != null) S.prof[k] = I.prof[k];
    S.rc = blankRc(S.prof); Object.assign(S.rc, { party: 'Customer Name\nAddress', amount: 15000, purpose: 'Website design advance' }); S.rc.no = nextNo(S, 'receipt');
  }
  S.prof = Object.assign(blankProf(), S.prof); if (!Array.isArray(S.saved)) S.saved = [];
  S.rc = Object.assign(blankRc(S.prof), S.rc); return S;
}

TB.add({ name: 'Receipt & Voucher Maker', slug: 'receipt-maker', cat: 'business', icon: 'doc', pop: 5, tags: ['BUSINESS', 'PDF', 'RECEIPT'],
  desc: 'Make payment receipts and payment vouchers with amount in words, payment mode and signature, then download as PDF',
  render(el) {
    const S = load();
    el.innerHTML = `<div class="ivp">
<div class="ivp-form" id="rcForm">
 <div class="ivp-bar"><button class="btn primary" data-a="pdf">Download PDF</button><button class="btn" data-a="print">Print</button><button class="btn" data-a="save">Save</button><button class="btn" data-a="new">New</button></div>
 <details class="ivp-sec" open><summary>Document</summary><div class="ivp-body">
  <div class="field"><span>TYPE</span><div class="ivp-seg" id="rcType"><button type="button" data-type="receipt">Receipt (money received)</button><button type="button" data-type="voucher">Voucher (money paid)</button></div></div>
  <div class="ivp-g3"><label class="field"><span>NUMBER</span><div class="ivp-in"><input class="inp mono" data-r="no"><button class="btn sm" data-a="renum" title="Use the next number">↻</button></div></label><label class="field"><span>DATE</span><input class="inp" type="date" data-r="date"></label><label class="field"><span>HEADING (optional)</span><input class="inp" data-r="title" id="rcTitle"></label></div>
  <div class="ivp-g2"><label class="field"><span>CURRENCY (${CURS.length})</span><select class="inp" data-r="currency">${CURS.map(c => `<option value="${c}">${c} · ${esc(curName(c))}</option>`).join('')}</select></label><label class="field"><span>NUMBER AND DATE FORMAT</span><select class="inp" data-r="locale">${LOCS.map(l => `<option value="${l}">${esc(locLabel(l))}</option>`).join('')}</select></label></div>
  <div class="ivp-g3"><label class="field"><span>RECEIPT PREFIX</span><input class="inp mono" data-p="prefixR"></label><label class="field"><span>VOUCHER PREFIX</span><input class="inp mono" data-p="prefixV"></label><label class="field"><span>DIGITS</span><input class="inp" type="number" min="1" max="8" data-p="pad"></label></div>
 </div></details>
 <details class="ivp-sec" open><summary>Payment</summary><div class="ivp-body">
  <label class="field"><span id="rcPartyL">RECEIVED FROM</span><textarea class="inp" rows="3" data-r="party" placeholder="Name&#10;Address"></textarea></label>
  <div class="ivp-g2"><label class="field"><span>AMOUNT</span><input class="inp" type="number" step="any" min="0" data-r="amount" placeholder="0"></label><label class="field"><span>STAMP (optional)</span><input class="inp" data-r="stamp" list="rcStamps" placeholder="e.g. PAID"></label></div>
  <datalist id="rcStamps"><option value="PAID"><option value="RECEIVED"><option value="ADVANCE"><option value="PART PAYMENT"><option value="CANCELLED"></datalist>
  <label class="field"><span>PAYMENT FOR / PURPOSE</span><textarea class="inp" rows="2" data-r="purpose" placeholder="e.g. Rent for December 2026"></textarea></label>
  <div class="ivp-g3"><label class="field"><span>PAYMENT MODE</span><select class="inp" data-r="mode">${opt(MODES)}</select></label><label class="field"><span>REFERENCE (UTR / cheque no.)</span><input class="inp mono" data-r="ref"></label><label class="field"><span>AGAINST INVOICE (optional)</span><input class="inp mono" data-r="invoiceNo"></label></div>
  <div class="ivp-sub">Custom fields <span class="note">e.g. Flat no., Period, PAN</span></div>
  <div id="rcFields" class="ivp-list"></div><button class="btn sm" data-a="field-add">+ Add field</button>
  <label class="field"><span>NOTES (optional)</span><textarea class="inp" rows="2" data-r="notes"></textarea></label>
 </div></details>
 <details class="ivp-sec"><summary>Your business, look and signature</summary><div class="ivp-body">
  <div class="ivp-logo"><div class="ivp-logo-box" id="rcLogoBox"></div><label class="btn sm">Upload logo<input type="file" accept="image/*" id="rcLogo" hidden></label><button class="btn sm" data-a="logo-x">Remove</button></div>
  <label class="field"><span>NAME AND ADDRESS (first line is the name)</span><textarea class="inp" rows="3" data-p="from"></textarea></label>
  <div class="ivp-g2"><label class="field"><span>TAX ID TYPE</span><input class="inp" data-p="taxLabel"></label><label class="field"><span>TAX ID (optional)</span><input class="inp mono" data-p="taxId"></label></div>
  <div class="field"><span>TEMPLATE</span><div class="ivp-seg" id="rcTpl"><button type="button" data-tpl="modern">Modern</button><button type="button" data-tpl="classic">Classic</button><button type="button" data-tpl="minimal">Minimal</button></div></div>
  <div class="field"><span>BRAND COLOUR</span><div class="ivp-cols">${COLS.map(c => `<button type="button" class="ivp-col" data-col="${c}" style="background:${c}" title="${c}"></button>`).join('')}<input type="color" data-p="color" title="Any colour"></div></div>
  <div class="ivp-in"><label class="btn sm">Upload signature<input type="file" accept="image/*" id="rcSigFile" hidden></label><input class="inp" id="rcSigText" placeholder="or type a name"><select class="inp" id="rcSigFont" style="max-width:150px">${opt(SIG_FONTS.map((f, i) => [i, f[1]]))}</select></div>
  <div class="ivp-sigprev" id="rcSigPrev"></div>
  <div class="ivp-in"><label class="field" style="flex:1"><span>TEXT UNDER SIGNATURE</span><input class="inp" data-p="sigLabel" placeholder="e.g. Receiver signature"></label><button class="btn sm" data-a="sig-x">Remove signature</button></div>
 </div></details>
 <details class="ivp-sec"><summary>Saved (<span id="rcSavedN">0</span>) and backup</summary><div class="ivp-body">
  <div id="rcSaved"></div>
  <div class="ivp-in" style="flex-wrap:wrap"><button class="btn sm" data-a="csv">CSV</button><button class="btn sm" data-a="backup">Backup (JSON)</button><label class="btn sm">Restore<input type="file" accept=".json,application/json" id="rcRestore" hidden></label></div>
  <p class="note">Everything is stored in this browser only, never uploaded. Make a backup before clearing browser data or to move to another device.</p>
 </div></details>
</div>
<div class="ivp-prev"><div class="ivp-prevbar"><span>PREVIEW</span><span id="rcStatus" class="ivp-status"></span></div><div class="ivp-stage" id="rcStage"><div id="rcDoc" class="ivp-doc"></div></div></div>
</div>`;
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
    let saveT, raf;
    const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Browser storage is full: remove the logo or some saved records'); } }, 250); };
    const drawFields = () => { $('#rcFields').innerHTML = S.rc.fields.map((f, i) => `<div class="ivp-in" data-row="${i}"><input class="inp" data-k="l" placeholder="Label"><input class="inp" data-k="v" placeholder="Value"><button class="btn sm" data-a="row-del" title="Remove">✕</button></div>`).join(''); $$('#rcFields [data-k]').forEach(i => { i.value = S.rc.fields[+i.closest('[data-row]').dataset.row][i.dataset.k] ?? ''; }); };
    const drawSaved = () => {
      $('#rcSavedN').textContent = S.saved.length;
      $('#rcSaved').innerHTML = S.saved.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>No.</th><th>Party</th><th>Date</th><th>Amount</th><th></th></tr></thead><tbody>${S.saved.map((x, i) => `<tr><td class="mono">${esc(x.no)}</td><td>${esc((x.party || '').split('\n')[0])}</td><td>${esc(x.date)}</td><td>${esc(money(+x.amount || 0, x.currency, x.locale))}</td><td style="white-space:nowrap"><button class="btn sm" data-a="open" data-n="${i}">Open</button> <button class="btn sm" data-a="dup" data-n="${i}" title="Copy into a new one">Copy</button> <button class="btn sm" data-a="del" data-n="${i}" title="Delete">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="note" style="margin:0">Nothing saved yet. Press Save to keep one here.</p>';
    };
    const logoBox = () => { $('#rcLogoBox').innerHTML = S.prof.logo ? `<img src="${S.prof.logo}" alt="Logo">` : '<span>No logo</span>'; };
    const sigPrev = () => { $('#rcSigPrev').innerHTML = S.prof.sig ? `<img src="${S.prof.sig}" alt="Signature">` : '<span class="note" style="margin:0">No signature yet (optional)</span>'; };
    function fill() {
      $$('[data-p]').forEach(i => { i.value = S.prof[i.dataset.p] ?? ''; });
      $$('[data-r]').forEach(i => { i.value = S.rc[i.dataset.r] ?? ''; });
      drawFields(); drawSaved(); logoBox(); sigPrev(); refresh();
    }
    function fit() { if (!$('#rcStage')) return; const doc = $('#rcDoc'), w = $('#rcStage').clientWidth, k = Math.min(1, w / 794); doc.style.transform = `scale(${k})`; $('#rcStage').style.height = Math.ceil(doc.offsetHeight * k) + 'px'; }
    function refresh() {
      clearTimeout(raf);
      raf = setTimeout(() => {
        const T = TYPES[S.rc.type];
        $('#rcDoc').innerHTML = docHtml(S); fit();
        $('#rcPartyL').textContent = T.party.toUpperCase(); $('#rcTitle').placeholder = T.title;
        $$('#rcType [data-type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === S.rc.type));
        $$('#rcTpl [data-tpl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tpl === S.prof.tpl));
        $$('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col.toLowerCase() === String(S.prof.color).toLowerCase()));
        $('#rcStatus').textContent = `${T.amt} ${money(+S.rc.amount || 0, S.rc.currency, S.rc.locale)}`;
      }, 16);
      persist();
    }
    const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); fit(); });
    ro.observe($('#rcStage'));
    el.addEventListener('input', e => {
      const t = e.target; if (t.type === 'file' || t.id === 'rcSigText' || t.id === 'rcSigFont') return;
      const v = t.value;
      if (t.dataset.p) S.prof[t.dataset.p] = v;
      else if (t.dataset.r) { S.rc[t.dataset.r] = v; if (t.dataset.r === 'currency') { if (CUR_LOC[v]) { S.rc.locale = CUR_LOC[v]; $('[data-r=locale]').value = S.rc.locale; } S.prof.currency = v; S.prof.locale = S.rc.locale; } if (t.dataset.r === 'locale') S.prof.locale = v; }
      else if (t.dataset.k) S.rc.fields[+t.closest('[data-row]').dataset.row][t.dataset.k] = v;
      else return;
      refresh();
    });
    const loadImg = async f => U.loadImage(await U.readFile(f, 'dataurl'));
    el.addEventListener('change', async e => {
      const t = e.target;
      try {
        if (t.id === 'rcLogo' && t.files[0]) { const c = fitCanvas(await loadImg(t.files[0]), 480, 200); S.prof.logo = c.toDataURL('image/png'); if (S.prof.logo.length > 400000) S.prof.logo = c.toDataURL('image/jpeg', 0.9); logoBox(); refresh(); }
        if (t.id === 'rcSigFile' && t.files[0]) { const c = inkOnly(fitCanvas(await loadImg(t.files[0]), 700, 240)); S.prof.sig = trimCanvas(c) || c.toDataURL('image/png'); sigPrev(); refresh(); }
        if (t.id === 'rcRestore' && t.files[0]) {
          const d = JSON.parse(await U.readFile(t.files[0]));
          if (!d || !d.prof || !Array.isArray(d.saved) || d.kind !== 'receipt') throw new Error('That is not a KitGully receipt backup');
          if (!confirm(`Replace everything here with this backup (${d.saved.length} saved)?`)) return;
          localStorage.setItem(KEY, JSON.stringify(d)); Object.assign(S, load()); fill(); toast('Backup restored');
        }
        if (t.id === 'rcSigText' || t.id === 'rcSigFont') typeSig();
      } catch (err) { toast(err.message || 'Could not read that file'); }
      if (t.type === 'file') t.value = '';
    });
    $('#rcSigText').addEventListener('input', () => typeSig());
    function typeSig() {
      const txt = $('#rcSigText').value.trim(); if (!txt) { S.prof.sig = ''; sigPrev(); refresh(); return; }
      const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 300; const x = cv.getContext('2d');
      x.font = `italic 96px ${SIG_FONTS[+$('#rcSigFont').value || 0][0]}`; x.fillStyle = '#1a2340'; x.textBaseline = 'middle';
      const w = x.measureText(txt).width, s = Math.min(1, 1360 / w); x.setTransform(s, 0, 0, s, 20, 150); x.fillText(txt, 0, 0);
      S.prof.sig = trimCanvas(cv); sigPrev(); refresh();
    }
    const fname = () => TB.slugify(`${S.rc.type} ${S.rc.no}`);
    async function doPdf(btn) {
      btn.disabled = true; const old = btn.textContent; btn.textContent = 'Making PDF…';
      try { await new Promise(r => setTimeout(r, 60)); const bytes = await makePdf($('#rcDoc').firstElementChild, `${S.rc.title || TYPES[S.rc.type].title} ${S.rc.no}`); U.download(fname() + '.pdf', new Blob([bytes], { type: 'application/pdf' })); }
      catch (err) { console.warn(err); toast('This browser cannot build the PDF directly. Opening Print: choose "Save as PDF".'); doPrint(); }
      btn.disabled = false; btn.textContent = old;
    }
    function doPrint() {
      const w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to print, or use Download PDF'); return; }
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(S.rc.no)}</title><style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}</style></head><body>${docHtml(S)}</body></html>`);
      w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 350);
    }
    function save(quiet) {
      const i = S.saved.findIndex(x => x.id === S.rc.id), dup = S.saved.findIndex(x => x.no === S.rc.no && x.id !== S.rc.id);
      if (dup >= 0 && !confirm(`${S.rc.no} is already saved. Save another one with the same number?`)) return false;
      const copy = clone(S.rc); copy.savedAt = Date.now(); if (i >= 0) S.saved[i] = copy; else S.saved.unshift(copy);
      const key = S.rc.type === 'receipt' ? 'nextR' : 'nextV'; if (S.rc.no === fmtNo(S.prof, S.rc.type)) { S.prof[key] = +S.prof[key] + 1; }
      S.saved.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.savedAt - a.savedAt); drawSaved(); persist(); if (!quiet) toast(`Saved ${S.rc.no}`); return true;
    }
    function newRc(from, type) {
      const t = type || (from && from.type) || S.rc.type, n = from ? Object.assign(clone(from), { id: uid(), date: todayIso() }) : Object.assign(blankRc(S.prof, t), { currency: S.rc.currency, locale: S.rc.locale });
      n.type = t; S.rc = n; S.rc.no = nextNo(S, t); fill(); el.querySelector('.ivp-form').scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    const isSaved = () => { const x = S.saved.find(s => s.id === S.rc.id); return x && JSON.stringify(Object.assign({}, x, { savedAt: 0 })) === JSON.stringify(Object.assign({}, S.rc, { savedAt: 0 })); };
    el.addEventListener('click', e => {
      const ty = e.target.closest('[data-type]'); if (ty) { if (ty.dataset.type !== S.rc.type) { S.rc.type = ty.dataset.type; S.rc.no = nextNo(S, S.rc.type); $('[data-r=no]').value = S.rc.no; S.rc.stamp = S.rc.stamp === 'PAID' || S.rc.stamp === 'RECEIVED' ? 'PAID' : S.rc.stamp; refresh(); } return; }
      const tpl = e.target.closest('[data-tpl]'); if (tpl) { S.prof.tpl = tpl.dataset.tpl; refresh(); return; }
      const col = e.target.closest('[data-col]'); if (col) { S.prof.color = col.dataset.col; $('[data-p=color]').value = col.dataset.col; refresh(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, row = b.closest('[data-row]'), ri = row ? +row.dataset.row : -1, n = +b.dataset.n;
      switch (a) {
        case 'pdf': return doPdf(b);
        case 'print': return doPrint();
        case 'save': return void save();
        case 'new': if (!isSaved() && (S.rc.party.trim() || +S.rc.amount) && !confirm('Start a new one? This one is not saved (press Cancel, then Save to keep it).')) return; return newRc();
        case 'renum': S.rc.no = nextNo(S, S.rc.type); $('[data-r=no]').value = S.rc.no; break;
        case 'logo-x': S.prof.logo = ''; logoBox(); break;
        case 'field-add': S.rc.fields.push({ l: '', v: '' }); drawFields(); $('#rcFields').lastElementChild.querySelector('input').focus(); break;
        case 'row-del': S.rc.fields.splice(ri, 1); drawFields(); break;
        case 'open': S.rc = Object.assign(blankRc(S.prof), clone(S.saved[n])); fill(); el.querySelector('.ivp-form').scrollIntoView({ block: 'start', behavior: 'smooth' }); return;
        case 'dup': return newRc(S.saved[n]);
        case 'del': if (!confirm(`Delete saved ${S.saved[n].no}? This cannot be undone.`)) return; S.saved.splice(n, 1); drawSaved(); persist(); return;
        case 'sig-x': S.prof.sig = ''; $('#rcSigText').value = ''; sigPrev(); break;
        case 'csv': { const src = S.saved.length ? S.saved : [S.rc], rows = [['Number', 'Type', 'Date', 'Party', 'Amount', 'Currency', 'Mode', 'Reference', 'Purpose']]; src.forEach(x => rows.push([x.no, x.type, x.date, (x.party || '').split('\n')[0], (+x.amount || 0).toFixed(digits(x.currency)), x.currency, x.mode, x.ref, x.purpose])); U.download('receipts.csv', '﻿' + U.toCSV(rows), 'text/csv'); return; }
        case 'backup': U.download(`kitgully-receipts-${todayIso()}.json`, JSON.stringify(Object.assign({ app: 'KitGully Receipt Maker', exported: new Date().toISOString() }, S), null, 1), 'application/json'); return;
        default: return;
      }
      refresh();
    });
    fill();
  } });
})();
