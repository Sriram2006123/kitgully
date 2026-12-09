/* Payslip / Salary Slip Generator: monthly salary slip with earnings, deductions, loss of pay, net pay in words,
   logo, 3 templates, saved employees and payslips, PDF/print/CSV and backup. Shares the document engine of the
   Invoice Generator (TB.invoiceKit). Everything stays in this browser (localStorage). */
'use strict';
(function () {
const KEY = 'kg-payslip', K = TB.invoiceKit;
const { esc, nl, money, fmtNum, amountWords, makePdf, fitCanvas, trimCanvas, inkOnly, CURS, CUR_LOC, LOCS, curName, locLabel, textOn, todayIso, uid, clone, rnd, digits, opt, COLS, INV_CSS, SIG_FONTS, defCur, defLoc } = K;

const monthOf = d => d.slice(0, 7);
const daysIn = m => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };
const monthLabel = (m, l) => { try { return new Intl.DateTimeFormat(l, { month: 'long', year: 'numeric' }).format(new Date(m + '-01T00:00:00')); } catch { return m; } };
const dateLabel = (s, l) => { if (!s) return ''; try { return new Intl.DateTimeFormat(l, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(s + 'T00:00:00')); } catch { return s; } };
const nextMonth = m => { const [y, mo] = m.split('-').map(Number), d = new Date(y, mo, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };

function calc(ps) {
  const d = digits(ps.currency || 'USD'), days = daysIn(ps.month || monthOf(todayIso()));
  const earn = (ps.earn || []).filter(r => r.l || +r.a).map(r => ({ l: r.l || 'Earning', a: rnd(+r.a || 0, d) }));
  const ded = (ps.ded || []).filter(r => r.l || +r.a).map(r => ({ l: r.l || 'Deduction', a: rnd(+r.a || 0, d) }));
  const gross = rnd(earn.reduce((a, r) => a + r.a, 0), d), lop = Math.min(days, Math.max(0, +ps.lop || 0));
  const lopAmt = rnd(gross / days * lop, d);
  if (lopAmt) ded.push({ l: `Loss of pay (${fmtNum(lop, 'en')} day${lop === 1 ? '' : 's'})`, a: lopAmt });
  const totalDed = rnd(ded.reduce((a, r) => a + r.a, 0), d);
  return { d, days, earn, ded, gross, lop, lopAmt, worked: days - lop, totalDed, net: rnd(gross - totalDed, d) };
}

const PS_CSS = `.kgi-page{min-height:0}
.kgp-emp{display:grid;grid-template-columns:1fr 1fr;gap:3px 32px;margin-bottom:20px;padding:14px 18px;background:#f4f5f9;border-radius:8px;font-size:12.5px}
.kgp-emp div{display:flex;justify-content:space-between;gap:14px;padding:2px 0;border-bottom:1px dashed #dfe2ea}
.kgp-emp span{color:#6b7080}.kgp-emp b{font-weight:600;text-align:right}
.kgp-tab{width:100%;border-collapse:collapse;margin-bottom:18px}
.kgp-tab th{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;text-align:left;padding:9px 8px;color:var(--c);border-bottom:2px solid var(--c)}
.kgp-tab td{padding:8px;border-bottom:1px solid #e6e8ef;vertical-align:top;height:34px}
.kgp-tab .a{text-align:right;white-space:nowrap}
.kgp-tab .s{border-left:1px solid #e6e8ef}
.kgp-tab tfoot td{font-weight:800;border-top:2px solid var(--c);border-bottom:0;background:#f7f8fb}
.kgp-net{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:16px 22px;border-radius:10px;background:var(--c);color:var(--ct)}
.kgp-net .l{font-size:11px;letter-spacing:.1em;text-transform:uppercase;opacity:.85;font-weight:700}
.kgp-net .v{font-size:28px;font-weight:800;line-height:1.1}
.kgp-net .r{text-align:right;font-size:12px;opacity:.92;max-width:330px}
.kgp-note{font-size:11px;color:#8a8fa0;margin-top:26px;text-align:center}
.t-modern .kgp-tab th{background:var(--c);color:var(--ct);border:0}
.t-minimal .kgp-net{background:none;color:#111827;border:2px solid var(--c)}
.t-minimal .kgp-net .v{color:var(--c)}
.t-minimal .kgp-emp{background:none;border:1px solid #e3e5eb}
.t-minimal .kgp-tab th{color:#6b7080;border-bottom:1px solid #111827}`;

function docHtml(S) {
  const p = S.prof, ps = S.ps, c = calc(ps), L = ps.locale, C = ps.currency, m = v => money(v, C, L), e = ps.emp;
  const from = (p.from || '').split('\n');
  const pairs = [['Employee name', e.name], ['Employee ID', e.id], ['Designation', e.desig], ['Department', e.dept], ['Date of joining', dateLabel(e.doj, L)], ['PAN', e.pan], ['UAN / PF no.', e.uan], ['Bank / A/c no.', e.bank],
    ['Pay days', `${fmtNum(c.worked, L)} of ${c.days}`], ['Loss of pay days', fmtNum(c.lop, L)], ps.payDate ? ['Pay date', dateLabel(ps.payDate, L)] : null, ...(ps.fields || []).filter(f => f.l || f.v).map(f => [f.l, f.v])].filter(x => x && (x[1] || x[1] === 0));
  const n = Math.max(c.earn.length, c.ded.length, 1), rows = [];
  for (let i = 0; i < n; i++) { const a = c.earn[i], b = c.ded[i]; rows.push(`<tr class="brk"><td>${a ? esc(a.l) : ''}</td><td class="a">${a ? m(a.a) : ''}</td><td class="s">${b ? esc(b.l) : ''}</td><td class="a">${b ? m(b.a) : ''}</td></tr>`); }
  return `<div class="kgi t-${esc(p.tpl)}" style="--c:${esc(p.color)};--ct:${textOn(p.color)}"><style>${INV_CSS}${PS_CSS}</style><div class="kgi-page">
<header class="kgi-head brk"><div class="kgi-from">${p.logo ? `<img class="kgi-logo" src="${p.logo}" alt=""/>` : ''}<b>${esc(from[0])}</b>${from.length > 1 ? '<br/>' + nl(from.slice(1).join('\n')) : ''}${p.regNo ? `<div class="kgi-muted">${esc(p.regLabel || 'Reg. no.')}: ${esc(p.regNo)}</div>` : ''}</div>
<div class="kgi-title"><h1>${esc(ps.title || 'Payslip')}</h1><table class="kgi-meta"><tr><td>For the month of</td><td><b>${esc(monthLabel(ps.month, L))}</b></td></tr></table></div></header>
<section class="kgp-emp brk">${pairs.map(x => `<div><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</section>
<table class="kgp-tab"><thead><tr><th>Earnings</th><th class="a">Amount</th><th class="s">Deductions</th><th class="a">Amount</th></tr></thead><tbody>${rows.join('')}</tbody><tfoot><tr class="brk"><td>Gross earnings</td><td class="a">${m(c.gross)}</td><td class="s">Total deductions</td><td class="a">${m(c.totalDed)}</td></tr></tfoot></table>
<section class="kgp-net brk"><div><div class="l">Net pay</div><div class="v">${m(c.net)}</div></div><div class="r">${esc(amountWords(c.net, C))}<br/>Gross ${m(c.gross)} − Deductions ${m(c.totalDed)}</div></section>
<section class="kgi-foot brk"><div class="kgi-notes">${ps.notes ? `<p>${nl(ps.notes)}</p>` : ''}</div>${p.sig || p.sigLabel ? `<div class="kgi-sig">${p.sig ? `<img src="${p.sig}" alt=""/>` : '<div style="height:56px"></div>'}<div class="ln">${esc(p.sigLabel || '')}</div></div>` : ''}</section>
${ps.footer ? `<div class="kgp-note">${esc(ps.footer)}</div>` : ''}
</div></div>`;
}

/* ---------- state ---------- */
function blankProf() { return { from: 'Your Company Name\nStreet address\nCity, State, PIN', regLabel: 'CIN', regNo: '', logo: '', color: '#0f766e', tpl: 'modern', currency: defCur, locale: defLoc, sig: '', sigLabel: 'Authorised Signatory' }; }
const blankEmp = () => ({ name: '', id: '', desig: '', dept: '', doj: '', pan: '', uan: '', bank: '' });
function blankPs(p, keep) {
  const m = monthOf(todayIso());
  return Object.assign({ id: uid(), title: 'Payslip', month: m, payDate: '', emp: blankEmp(), fields: [], earn: [{ l: 'Basic salary', a: '' }, { l: 'House rent allowance', a: '' }, { l: 'Special allowance', a: '' }], ded: [{ l: 'Provident fund', a: '' }, { l: 'Professional tax', a: '' }], lop: '', notes: '', footer: 'This is a computer-generated payslip and does not require a signature.', currency: p.currency, locale: p.locale }, keep || {});
}
function load() {
  let S = null; try { S = JSON.parse(localStorage.getItem(KEY)); } catch { }
  if (!S || typeof S !== 'object' || !S.prof) {
    S = { v: 1, kind: 'payslip', prof: blankProf(), ps: null, saved: [], employees: [] };
    S.ps = blankPs(S.prof);
    S.ps.emp = Object.assign(blankEmp(), { name: 'Employee Name', id: 'EMP-001', desig: 'Software Engineer', dept: 'Engineering' });
    S.ps.earn = [{ l: 'Basic salary', a: 25000 }, { l: 'House rent allowance', a: 12500 }, { l: 'Special allowance', a: 12500 }];
    S.ps.ded = [{ l: 'Provident fund', a: 3000 }, { l: 'Professional tax', a: 200 }];
  }
  S.prof = Object.assign(blankProf(), S.prof);
  ['saved', 'employees'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  S.ps = Object.assign(blankPs(S.prof), S.ps); S.ps.emp = Object.assign(blankEmp(), S.ps.emp);
  return S;
}

TB.add({ name: 'Payslip Generator', slug: 'payslip-generator', cat: 'business', icon: 'doc', pop: 4, tags: ['BUSINESS', 'PDF', 'HR'],
  desc: 'Make monthly salary slips with earnings, deductions, loss of pay and net pay in words, then download as PDF',
  render(el) {
    const S = load();
    el.innerHTML = `<div class="ivp">
<div class="ivp-form" id="psForm">
 <div class="ivp-bar"><button class="btn primary" data-a="pdf">Download PDF</button><button class="btn" data-a="print">Print</button><button class="btn" data-a="save">Save payslip</button><button class="btn" data-a="next" title="Copy this payslip to the next month">Next month</button><button class="btn" data-a="new">New</button></div>
 <details class="ivp-sec" open><summary>Company</summary><div class="ivp-body">
  <div class="ivp-logo"><div class="ivp-logo-box" id="psLogoBox"></div><label class="btn sm">Upload logo<input type="file" accept="image/*" id="psLogo" hidden></label><button class="btn sm" data-a="logo-x">Remove</button></div>
  <label class="field"><span>COMPANY NAME AND ADDRESS (first line is the name)</span><textarea class="inp" rows="3" data-p="from"></textarea></label>
  <div class="ivp-g2"><label class="field"><span>REGISTRATION LABEL</span><input class="inp" data-p="regLabel" list="psRegL"></label><label class="field"><span>REGISTRATION NO. (optional)</span><input class="inp mono" data-p="regNo"></label></div>
  <datalist id="psRegL"><option value="CIN"><option value="GSTIN"><option value="PAN"><option value="TAN"><option value="EPF code"><option value="Reg. no."></datalist>
  <div class="field"><span>TEMPLATE</span><div class="ivp-seg" id="psTpl"><button type="button" data-tpl="modern">Modern</button><button type="button" data-tpl="classic">Classic</button><button type="button" data-tpl="minimal">Minimal</button></div></div>
  <div class="field"><span>BRAND COLOUR</span><div class="ivp-cols">${COLS.map(c => `<button type="button" class="ivp-col" data-col="${c}" style="background:${c}" title="${c}"></button>`).join('')}<input type="color" data-p="color" title="Any colour"></div></div>
  <div class="ivp-g2"><label class="field"><span>CURRENCY (${CURS.length})</span><select class="inp" data-i="currency">${CURS.map(c => `<option value="${c}">${c} · ${esc(curName(c))}</option>`).join('')}</select></label><label class="field"><span>NUMBER AND DATE FORMAT</span><select class="inp" data-i="locale">${LOCS.map(l => `<option value="${l}">${esc(locLabel(l))}</option>`).join('')}</select></label></div>
 </div></details>
 <details class="ivp-sec" open><summary>Pay period</summary><div class="ivp-body">
  <div class="ivp-g3"><label class="field"><span>MONTH</span><input class="inp" type="month" data-i="month"></label><label class="field"><span>PAY DATE (optional)</span><input class="inp" type="date" data-i="payDate"></label><label class="field"><span>LOSS OF PAY DAYS</span><input class="inp" type="number" step="any" min="0" data-i="lop" placeholder="0"></label></div>
  <p class="note" style="margin:0" id="psDays"></p>
  <label class="field"><span>TITLE</span><input class="inp" data-i="title" list="psTitles"></label><datalist id="psTitles"><option value="Payslip"><option value="Salary Slip"><option value="Pay Stub"><option value="Salary Statement"></datalist>
 </div></details>
 <details class="ivp-sec" open><summary>Employee</summary><div class="ivp-body">
  <div class="ivp-in"><select class="inp" id="psEmpPick"></select><button class="btn sm" data-a="emp-save">Save employee</button><button class="btn sm" data-a="emp-del" title="Delete the selected saved employee">✕</button></div>
  <div class="ivp-g2"><label class="field"><span>NAME</span><input class="inp" data-e="name"></label><label class="field"><span>EMPLOYEE ID</span><input class="inp mono" data-e="id"></label></div>
  <div class="ivp-g2"><label class="field"><span>DESIGNATION</span><input class="inp" data-e="desig"></label><label class="field"><span>DEPARTMENT</span><input class="inp" data-e="dept"></label></div>
  <div class="ivp-g3"><label class="field"><span>DATE OF JOINING</span><input class="inp" type="date" data-e="doj"></label><label class="field"><span>PAN</span><input class="inp mono" data-e="pan" maxlength="10"></label><label class="field"><span>UAN / PF NO.</span><input class="inp mono" data-e="uan"></label></div>
  <label class="field"><span>BANK AND ACCOUNT NO.</span><input class="inp" data-e="bank" placeholder="e.g. HDFC Bank, XXXX1234"></label>
  <div class="ivp-sub">Custom fields <span class="note">e.g. Location, Grade, ESI no.</span></div>
  <div id="psFields" class="ivp-list"></div><button class="btn sm" data-a="field-add">+ Add field</button>
 </div></details>
 <details class="ivp-sec" open><summary>Earnings</summary><div class="ivp-body">
  <div id="psEarn" class="ivp-list"></div>
  <div class="ivp-in" style="flex-wrap:wrap"><button class="btn sm" data-a="earn-add">+ Add earning</button><input class="inp" type="number" step="any" min="0" id="psGross" placeholder="Monthly gross" style="max-width:150px"><button class="btn sm" data-a="split" title="Basic 50%, HRA 50% of basic, the rest as special allowance">Split gross</button></div>
 </div></details>
 <details class="ivp-sec" open><summary>Deductions</summary><div class="ivp-body">
  <div id="psDed" class="ivp-list"></div>
  <div class="ivp-in" style="flex-wrap:wrap"><button class="btn sm" data-a="ded-add">+ Add deduction</button><button class="btn sm" data-a="pf" title="12% of the line named Basic">PF 12% of basic</button></div>
  <p class="note" style="margin:0">Loss of pay is deducted automatically (gross ÷ days in the month × LOP days). Amounts are what you type: check statutory deductions such as PF, ESI, professional tax and TDS with your accountant.</p>
 </div></details>
 <details class="ivp-sec"><summary>Notes and signature</summary><div class="ivp-body">
  <label class="field"><span>NOTES (optional)</span><textarea class="inp" rows="2" data-i="notes"></textarea></label>
  <label class="field"><span>FOOTER LINE</span><input class="inp" data-i="footer"></label>
  <div class="ivp-in"><label class="btn sm">Upload signature<input type="file" accept="image/*" id="psSigFile" hidden></label><input class="inp" id="psSigText" placeholder="or type a name"><select class="inp" id="psSigFont" style="max-width:150px">${opt(SIG_FONTS.map((f, i) => [i, f[1]]))}</select></div>
  <div class="ivp-sigprev" id="psSigPrev"></div>
  <div class="ivp-in"><label class="field" style="flex:1"><span>TEXT UNDER SIGNATURE</span><input class="inp" data-p="sigLabel"></label><button class="btn sm" data-a="sig-x">Remove signature</button></div>
 </div></details>
 <details class="ivp-sec"><summary>Bulk: payslips for many employees</summary><div class="ivp-body">
  <p class="note" style="margin:0">Upload a CSV or Excel file with one row per employee and get one PDF each, zipped. It uses the company, month, currency, template and notes set above. Extra columns become earnings; a column starting with "Ded:" or "-" becomes a deduction.</p>
  <div class="ivp-in" style="flex-wrap:wrap"><button class="btn sm" data-a="bulk-tpl">Download template (CSV)</button><label class="btn sm">Choose CSV or Excel<input type="file" accept=".csv,.tsv,.txt,.xlsx" id="psBulk" hidden></label></div>
  <p class="note" id="psBulkN" style="margin:0"></p>
  <div class="ivp-in"><button class="btn primary" data-a="bulk-go" id="psBulkGo" disabled>Make all PDFs (ZIP)</button></div>
 </div></details>
 <details class="ivp-sec" id="psSavedSec"><summary>Saved payslips (<span id="psSavedN">0</span>) and backup</summary><div class="ivp-body">
  <div id="psSaved"></div>
  <div class="ivp-in" style="flex-wrap:wrap"><button class="btn sm" data-a="csv">Payslips CSV</button><button class="btn sm" data-a="backup">Backup (JSON)</button><label class="btn sm">Restore<input type="file" accept=".json,application/json" id="psRestore" hidden></label></div>
  <p class="note">Everything is stored in this browser only, never uploaded. Make a backup before clearing browser data or to move to another device.</p>
 </div></details>
</div>
<div class="ivp-prev"><div class="ivp-prevbar"><span>PREVIEW</span><span id="psStatus" class="ivp-status"></span></div><div class="ivp-stage" id="psStage"><div id="psDoc" class="ivp-doc"></div></div></div>
</div>`;
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
    let saveT, raf;
    const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Browser storage is full: remove the logo or some saved payslips'); } }, 250); };
    const rowHtml = (list, r, i, a, b) => `<div class="ivp-in" data-list="${list}" data-row="${i}"><input class="inp" data-k="${a[0]}" placeholder="${a[1]}"><input class="inp" ${a[2] || ''} data-k="${b[0]}" placeholder="${b[1]}" style="${b[2] || ''}"><button class="btn sm" data-a="row-del" title="Remove">✕</button></div>`;
    const drawRows = (box, list, a, b) => { $(box).innerHTML = S.ps[list].map((r, i) => rowHtml(list, r, i, a, b)).join(''); $$(box + ' [data-k]').forEach(i => { i.value = S.ps[list][+i.closest('[data-row]').dataset.row][i.dataset.k] ?? ''; }); };
    const drawEarn = () => drawRows('#psEarn', 'earn', ['l', 'Earning (e.g. Basic salary)'], ['a', 'Amount', 'type="number" step="any" min="0"', 'max-width:130px']);
    const drawDed = () => drawRows('#psDed', 'ded', ['l', 'Deduction (e.g. Provident fund)'], ['a', 'Amount', 'type="number" step="any" min="0"', 'max-width:130px']);
    const drawFields = () => drawRows('#psFields', 'fields', ['l', 'Label'], ['v', 'Value']);
    function drawPick() { $('#psEmpPick').innerHTML = `<option value="">${S.employees.length ? 'Pick a saved employee…' : 'No saved employees yet'}</option>` + S.employees.map((x, i) => `<option value="${i}">${esc(x.emp.name || 'Unnamed')}${x.emp.id ? ' · ' + esc(x.emp.id) : ''}</option>`).join(''); }
    function drawSaved() {
      $('#psSavedN').textContent = S.saved.length;
      $('#psSaved').innerHTML = S.saved.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Employee</th><th>Month</th><th>Net pay</th><th></th></tr></thead><tbody>${S.saved.map((x, i) => { const c = calc(x); return `<tr><td>${esc(x.emp.name || '—')}${x.emp.id ? ` <span class="mono">${esc(x.emp.id)}</span>` : ''}</td><td>${esc(monthLabel(x.month, x.locale))}</td><td>${esc(money(c.net, x.currency, x.locale))}</td><td style="white-space:nowrap"><button class="btn sm" data-a="open" data-n="${i}">Open</button> <button class="btn sm" data-a="dup" data-n="${i}" title="Copy to the next month">Next month</button> <button class="btn sm" data-a="del" data-n="${i}" title="Delete">✕</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="note" style="margin:0">No saved payslips yet. Press Save payslip to keep one here.</p>';
    }
    const logoBox = () => { $('#psLogoBox').innerHTML = S.prof.logo ? `<img src="${S.prof.logo}" alt="Logo">` : '<span>No logo</span>'; };
    const sigPrev = () => { $('#psSigPrev').innerHTML = S.prof.sig ? `<img src="${S.prof.sig}" alt="Signature">` : '<span class="note" style="margin:0">No signature yet (optional)</span>'; };
    function fill() {
      $$('[data-p]').forEach(i => { i.value = S.prof[i.dataset.p] ?? ''; });
      $$('[data-i]').forEach(i => { i.value = S.ps[i.dataset.i] ?? ''; });
      $$('[data-e]').forEach(i => { i.value = S.ps.emp[i.dataset.e] ?? ''; });
      drawEarn(); drawDed(); drawFields(); drawPick(); drawSaved(); logoBox(); sigPrev(); refresh();
    }
    function fit() { if (!$('#psStage')) return; const doc = $('#psDoc'), w = $('#psStage').clientWidth, k = Math.min(1, w / 794); doc.style.transform = `scale(${k})`; $('#psStage').style.height = Math.ceil(doc.offsetHeight * k) + 'px'; }
    function refresh() {
      clearTimeout(raf);
      raf = setTimeout(() => {
        const c = calc(S.ps), L = S.ps.locale, C = S.ps.currency;
        $('#psDoc').innerHTML = docHtml(S); fit();
        $('#psDays').textContent = `${monthLabel(S.ps.month, L)} has ${c.days} days: ${fmtNum(c.worked, L)} paid${c.lop ? `, ${fmtNum(c.lop, L)} loss of pay (${money(c.lopAmt, C, L)} deducted)` : ''}.`;
        $$('#psTpl [data-tpl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tpl === S.prof.tpl));
        $$('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col.toLowerCase() === String(S.prof.color).toLowerCase()));
        $('#psStatus').textContent = `Net pay ${money(c.net, C, L)}`;
      }, 16);
      persist();
    }
    const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); fit(); });
    ro.observe($('#psStage'));

    el.addEventListener('input', e => {
      const t = e.target; if (t.type === 'file' || t.id === 'psSigText' || t.id === 'psEmpPick' || t.id === 'psSigFont' || t.id === 'psGross') return;
      const v = t.value;
      if (t.dataset.p) S.prof[t.dataset.p] = v;
      else if (t.dataset.i) { S.ps[t.dataset.i] = v; if (t.dataset.i === 'currency') { if (CUR_LOC[v]) { S.ps.locale = CUR_LOC[v]; $('[data-i=locale]').value = S.ps.locale; } S.prof.currency = v; S.prof.locale = S.ps.locale; } if (t.dataset.i === 'locale') S.prof.locale = v; }
      else if (t.dataset.e) S.ps.emp[t.dataset.e] = v;
      else if (t.dataset.k) { const r = t.closest('[data-row]'); S.ps[r.dataset.list][+r.dataset.row][t.dataset.k] = v; }
      else return;
      refresh();
    });
    const loadImg = async f => U.loadImage(await U.readFile(f, 'dataurl'));
    el.addEventListener('change', async e => {
      const t = e.target;
      try {
        if (t.id === 'psLogo' && t.files[0]) { const c = fitCanvas(await loadImg(t.files[0]), 480, 200); S.prof.logo = c.toDataURL('image/png'); if (S.prof.logo.length > 400000) S.prof.logo = c.toDataURL('image/jpeg', 0.9); logoBox(); refresh(); }
        if (t.id === 'psSigFile' && t.files[0]) { const c = inkOnly(fitCanvas(await loadImg(t.files[0]), 700, 240)); S.prof.sig = trimCanvas(c) || c.toDataURL('image/png'); sigPrev(); refresh(); }
        if (t.id === 'psRestore' && t.files[0]) {
          const d = JSON.parse(await U.readFile(t.files[0]));
          if (!d || !d.prof || !Array.isArray(d.saved) || d.kind !== 'payslip') throw new Error('That is not a KitGully payslip backup');
          if (!confirm(`Replace everything here with this backup (${d.saved.length} saved payslips)?`)) return;
          localStorage.setItem(KEY, JSON.stringify(d)); Object.assign(S, load()); fill(); toast('Backup restored');
        }
        if (t.id === 'psEmpPick' && t.value !== '') { const x = S.employees[+t.value]; S.ps.emp = Object.assign(blankEmp(), clone(x.emp)); if (x.earn) S.ps.earn = clone(x.earn); if (x.ded) S.ps.ded = clone(x.ded); $$('[data-e]').forEach(i => { i.value = S.ps.emp[i.dataset.e] ?? ''; }); drawEarn(); drawDed(); refresh(); }
        if (t.id === 'psBulk' && t.files[0]) await loadBulk(t.files[0]);
        if (t.id === 'psSigText' || t.id === 'psSigFont') typeSig();
      } catch (err) { toast(err.message || 'Could not read that file'); }
      if (t.type === 'file') t.value = '';
    });
    $('#psSigText').addEventListener('input', () => typeSig());
    function typeSig() {
      const txt = $('#psSigText').value.trim(); if (!txt) { S.prof.sig = ''; sigPrev(); refresh(); return; }
      const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 300; const x = cv.getContext('2d');
      x.font = `italic 96px ${SIG_FONTS[+$('#psSigFont').value || 0][0]}`; x.fillStyle = '#1a2340'; x.textBaseline = 'middle';
      const w = x.measureText(txt).width, s = Math.min(1, 1360 / w); x.setTransform(s, 0, 0, s, 20, 150); x.fillText(txt, 0, 0);
      S.prof.sig = trimCanvas(cv); sigPrev(); refresh();
    }

    /* ---------- bulk ---------- */
    let bulk = [];
    const KNOWN = { name: 'name', 'employee name': 'name', 'employee id': 'id', id: 'id', 'emp id': 'id', 'emp no': 'id', designation: 'desig', department: 'dept', dept: 'dept', doj: 'doj', 'date of joining': 'doj', pan: 'pan', uan: 'uan', 'pf no': 'uan', bank: 'bank', 'bank account': 'bank', 'bank / a/c no.': 'bank', lop: 'lop', 'lop days': 'lop', 'loss of pay days': 'lop', month: 'month' };
    const num = v => { const x = parseFloat(String(v ?? '').replace(/[,₹$\s]/g, '')); return isFinite(x) ? x : null; };
    async function loadBulk(file) {
      let rows;
      if (/\.xlsx$/i.test(file.name)) { const sh = await TB.readXlsx(await U.readFile(file, 'buffer')); rows = (sh[0] && sh[0].rows || []).map(r => r.map(v => v == null ? '' : v)); }
      else rows = U.csv(await U.readFile(file));
      rows = rows.filter(r => r.some(v => String(v).trim() !== '')); if (rows.length < 2) throw new Error('The file needs a header row and at least one employee');
      if (rows.length > 301) throw new Error('Up to 300 employees at a time, please split the file');
      const head = rows[0].map(h => String(h).trim()); const cols = head.map(h => { const k = h.toLowerCase(); if (KNOWN[k]) return { t: 'f', k: KNOWN[k] }; const m = /^(ded(uction)?s?\s*[:\-]|-)\s*(.*)$/i.exec(h); return h ? m ? { t: 'd', l: m[3].trim() || 'Deduction' } : { t: 'e', l: h } : null; });
      if (!cols.some(c => c && c.k === 'name')) throw new Error('Add a column named Name');
      bulk = rows.slice(1).map(r => { const o = { emp: blankEmp(), earn: [], ded: [], lop: '', month: '' }; cols.forEach((c, i) => { const v = r[i]; if (!c || v === '' || v == null) return; if (c.t === 'f') { if (c.k === 'lop') o.lop = num(v) || ''; else if (c.k === 'month') o.month = /^\d{4}-\d{2}$/.test(String(v).trim()) ? String(v).trim() : ''; else o.emp[c.k] = String(v).trim(); } else { const a = num(v); if (a) (c.t === 'e' ? o.earn : o.ded).push({ l: c.l, a }); } }); return o; }).filter(o => o.emp.name);
      $('#psBulkN').textContent = bulk.length ? `${bulk.length} employee${bulk.length === 1 ? '' : 's'} ready: ${bulk.slice(0, 3).map(o => o.emp.name).join(', ')}${bulk.length > 3 ? '…' : ''}` : 'No employee rows found';
      $('#psBulkGo').disabled = !bulk.length;
    }
    async function bulkGo(btn) {
      const keep = S.ps, files = [], used = new Set(); btn.disabled = true; const old = btn.textContent;
      try {
        for (let i = 0; i < bulk.length; i++) {
          btn.textContent = `Making ${i + 1} of ${bulk.length}…`;
          const o = bulk[i]; S.ps = Object.assign(blankPs(S.prof), { title: keep.title, month: o.month || keep.month, currency: keep.currency, locale: keep.locale, notes: keep.notes, footer: keep.footer }, { emp: o.emp, earn: o.earn, ded: o.ded, lop: o.lop });
          $('#psDoc').innerHTML = docHtml(S); fit(); await new Promise(r => setTimeout(r, 40));
          const bytes = await makePdf($('#psDoc').firstElementChild, `Payslip ${o.emp.name} ${S.ps.month}`);
          let nm = TB.slugify(`${o.emp.id || ''} ${o.emp.name} ${S.ps.month}`) || 'payslip-' + (i + 1); while (used.has(nm)) nm += '-' + (i + 1); used.add(nm);
          files.push({ name: nm + '.pdf', data: bytes });
        }
        U.download(`payslips-${keep.month}.zip`, new Blob([U.zip(files)], { type: 'application/zip' })); toast(`Made ${files.length} payslips`);
      } catch (err) { console.warn(err); toast('Could not make all the PDFs: ' + (err.message || err)); }
      S.ps = keep; refresh(); btn.disabled = false; btn.textContent = old;
    }
    async function doPdf(btn) {
      btn.disabled = true; const old = btn.textContent; btn.textContent = 'Making PDF…';
      try {
        await new Promise(r => setTimeout(r, 60));
        const bytes = await makePdf($('#psDoc').firstElementChild, `${S.ps.title || 'Payslip'} ${S.ps.emp.name} ${S.ps.month}`);
        U.download(TB.slugify(`payslip ${S.ps.emp.name || 'employee'} ${S.ps.month}`) + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
      } catch (err) { console.warn(err); toast('This browser cannot build the PDF directly. Opening Print: choose "Save as PDF".'); doPrint(); }
      btn.disabled = false; btn.textContent = old;
    }
    function doPrint() {
      const w = window.open('', '_blank');
      if (!w) { toast('Allow pop-ups to print, or use Download PDF'); return; }
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc((S.ps.title || 'Payslip') + ' ' + S.ps.emp.name + ' ' + S.ps.month)}</title><style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}</style></head><body>${docHtml(S)}</body></html>`);
      w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 350);
    }
    function savePs(quiet) {
      const same = S.saved.findIndex(x => x.id !== S.ps.id && x.month === S.ps.month && x.emp.name === S.ps.emp.name && (x.emp.id || '') === (S.ps.emp.id || ''));
      if (same >= 0 && !confirm(`A payslip for ${S.ps.emp.name || 'this employee'} for ${monthLabel(S.ps.month, S.ps.locale)} is already saved. Save another one?`)) return false;
      const i = S.saved.findIndex(x => x.id === S.ps.id), copy = clone(S.ps); copy.savedAt = Date.now();
      if (i >= 0) S.saved[i] = copy; else S.saved.unshift(copy);
      S.saved.sort((a, b) => b.month.localeCompare(a.month) || (a.emp.name || '').localeCompare(b.emp.name || ''));
      drawSaved(); persist(); if (!quiet) toast('Payslip saved'); return true;
    }
    function nextPs(from) { const n = clone(from); n.id = uid(); n.month = nextMonth(from.month); n.lop = ''; n.payDate = ''; S.ps = n; fill(); el.querySelector('.ivp-form').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    const isSaved = () => { const x = S.saved.find(s => s.id === S.ps.id); return x && JSON.stringify(Object.assign({}, x, { savedAt: 0 })) === JSON.stringify(Object.assign({}, S.ps, { savedAt: 0 })); };
    el.addEventListener('click', async e => {
      const tpl = e.target.closest('[data-tpl]'); if (tpl) { S.prof.tpl = tpl.dataset.tpl; refresh(); return; }
      const col = e.target.closest('[data-col]'); if (col) { S.prof.color = col.dataset.col; $('[data-p=color]').value = col.dataset.col; refresh(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, row = b.closest('[data-row]'), ri = row ? +row.dataset.row : -1, n = +b.dataset.n, ps = S.ps;
      switch (a) {
        case 'pdf': return doPdf(b);
        case 'print': return doPrint();
        case 'save': return savePs();
        case 'next': savePs(true); return nextPs(ps);
        case 'new': if (!isSaved() && (ps.emp.name || ps.earn.some(r => +r.a)) && !confirm('Start a blank payslip? This one is not saved (press Cancel, then Save payslip to keep it).')) return; S.ps = blankPs(S.prof); fill(); return;
        case 'logo-x': S.prof.logo = ''; logoBox(); break;
        case 'field-add': ps.fields.push({ l: '', v: '' }); drawFields(); $('#psFields').lastElementChild.querySelector('input').focus(); break;
        case 'earn-add': ps.earn.push({ l: '', a: '' }); drawEarn(); $('#psEarn').lastElementChild.querySelector('input').focus(); break;
        case 'ded-add': ps.ded.push({ l: '', a: '' }); drawDed(); $('#psDed').lastElementChild.querySelector('input').focus(); break;
        case 'row-del': ps[row.dataset.list].splice(ri, 1); ({ earn: drawEarn, ded: drawDed, fields: drawFields })[row.dataset.list](); break;
        case 'split': {
          const g = +$('#psGross').value; if (!(g > 0)) return toast('Type the monthly gross amount first');
          const d = digits(ps.currency), basic = rnd(g * 0.5, d), hra = rnd(basic * 0.5, d);
          ps.earn = [{ l: 'Basic salary', a: basic }, { l: 'House rent allowance', a: hra }, { l: 'Special allowance', a: rnd(g - basic - hra, d) }]; drawEarn(); break;
        }
        case 'pf': {
          const basic = ps.earn.find(r => /^basic/i.test(r.l.trim())); if (!basic || !(+basic.a > 0)) return toast('Add an earning named "Basic salary" with an amount first');
          const v = rnd(+basic.a * 0.12, digits(ps.currency)), pf = ps.ded.find(r => /provident|^pf\b|epf/i.test(r.l));
          if (pf) pf.a = v; else ps.ded.unshift({ l: 'Provident fund', a: v }); drawDed(); break;
        }
        case 'emp-save': { if (!ps.emp.name.trim()) return toast('Type the employee name first'); const k = S.employees.findIndex(x => x.emp.name === ps.emp.name && (x.emp.id || '') === (ps.emp.id || '')), rec = { emp: clone(ps.emp), earn: clone(ps.earn), ded: clone(ps.ded) }; if (k >= 0) S.employees[k] = rec; else S.employees.push(rec); drawPick(); persist(); toast(`Saved ${ps.emp.name} with this salary structure`); return; }
        case 'emp-del': { const v = $('#psEmpPick').value; if (v === '') return toast('Pick a saved employee to delete'); S.employees.splice(+v, 1); drawPick(); persist(); return; }
        case 'open': S.ps = Object.assign(blankPs(S.prof), clone(S.saved[n])); fill(); el.querySelector('.ivp-form').scrollIntoView({ block: 'start', behavior: 'smooth' }); return;
        case 'dup': return nextPs(S.saved[n]);
        case 'del': if (!confirm(`Delete the saved payslip for ${S.saved[n].emp.name || 'this employee'}, ${monthLabel(S.saved[n].month, S.saved[n].locale)}? This cannot be undone.`)) return; S.saved.splice(n, 1); drawSaved(); persist(); return;
        case 'sig-x': S.prof.sig = ''; $('#psSigText').value = ''; sigPrev(); break;
        case 'bulk-tpl': U.download('payslip-bulk-template.csv', '﻿' + U.toCSV([['Name', 'Employee ID', 'Designation', 'Department', 'PAN', 'Bank', 'LOP days', 'Basic salary', 'House rent allowance', 'Special allowance', 'Ded: Provident fund', 'Ded: Professional tax'], ['Asha Rao', 'EMP-001', 'Engineer', 'Technology', 'ABCDE1234F', 'HDFC XXXX1234', 0, 30000, 15000, 15000, 3600, 200], ['Ben Thomas', 'EMP-002', 'Designer', 'Design', '', 'SBI XXXX5678', 2, 25000, 12500, 7500, 3000, 200]]), 'text/csv'); return;
        case 'bulk-go': return bulkGo(b);
        case 'csv': {
          const src = S.saved.length ? S.saved : [S.ps], rows = [['Employee', 'Employee ID', 'Designation', 'Month', 'Currency', 'Gross earnings', 'Loss of pay', 'Total deductions', 'Net pay']];
          src.forEach(x => { const c = calc(x); rows.push([x.emp.name, x.emp.id, x.emp.desig, x.month, x.currency, c.gross.toFixed(c.d), c.lopAmt.toFixed(c.d), c.totalDed.toFixed(c.d), c.net.toFixed(c.d)]); });
          U.download('payslips.csv', '﻿' + U.toCSV(rows), 'text/csv'); return;
        }
        case 'backup': U.download(`kitgully-payslips-${todayIso()}.json`, JSON.stringify(Object.assign({ app: 'KitGully Payslip Generator', exported: new Date().toISOString() }, S), null, 1), 'application/json'); return;
        default: return;
      }
      refresh();
    });
    fill();
  } });
})();
