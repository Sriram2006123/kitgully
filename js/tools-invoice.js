/* Invoice Generator Pro: logo, 3 templates, every currency with local formats, several taxes (GST/VAT),
   per-line unit/discount/tax, UPI or link QR, signature, status stamp, saved invoices/clients/items,
   PDF/print/CSV and backup. Everything stays in this browser (localStorage). */
'use strict';
(function () {
const KEYS = { invoice: 'kg-invoice-pro', quote: 'kg-quote-pro' };
const esc = s => U.esc(s == null ? '' : s);
const nl = s => esc(s).replace(/\n/g, '<br/>');
const isoOf = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const todayIso = () => isoOf(new Date());
const addDays = (s, n) => { const d = new Date((s || todayIso()) + 'T00:00:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- currencies and formats ---------- */
const CURS = (() => { try { const l = Intl.supportedValuesOf('currency'); if (l.length) return l; } catch { } return ['AED', 'AUD', 'BDT', 'BRL', 'CAD', 'CHF', 'CNY', 'DKK', 'EGP', 'EUR', 'GBP', 'HKD', 'IDR', 'INR', 'JPY', 'KES', 'KRW', 'LKR', 'MXN', 'MYR', 'NGN', 'NOK', 'NPR', 'NZD', 'PHP', 'PKR', 'PLN', 'SAR', 'SEK', 'SGD', 'THB', 'TRY', 'USD', 'ZAR']; })();
let dnC, dnL; try { dnC = new Intl.DisplayNames(['en'], { type: 'currency' }); dnL = new Intl.DisplayNames(['en'], { type: 'language' }); } catch { }
const curName = c => { try { return (dnC && dnC.of(c)) || c; } catch { return c; } };
const LOCS = ['en-IN', 'hi-IN', 'en-US', 'en-GB', 'en-AU', 'en-CA', 'fr-CA', 'en-NZ', 'en-SG', 'en-ZA', 'en-AE', 'ar-AE', 'en-PK', 'en-IE', 'de-DE', 'de-CH', 'fr-FR', 'es-ES', 'es-MX', 'it-IT', 'nl-NL', 'pt-BR', 'pt-PT', 'sv-SE', 'nb-NO', 'da-DK', 'fi-FI', 'pl-PL', 'tr-TR', 'ru-RU', 'ja-JP', 'zh-CN', 'ko-KR', 'id-ID', 'th-TH', 'ms-MY', 'fil-PH', 'vi-VN'];
const CUR_LOC = { INR: 'en-IN', USD: 'en-US', GBP: 'en-GB', AUD: 'en-AU', CAD: 'en-CA', NZD: 'en-NZ', SGD: 'en-SG', ZAR: 'en-ZA', AED: 'en-AE', PKR: 'en-PK', CHF: 'de-CH', JPY: 'ja-JP', CNY: 'zh-CN', KRW: 'ko-KR', BRL: 'pt-BR', MXN: 'es-MX', SEK: 'sv-SE', NOK: 'nb-NO', DKK: 'da-DK', PLN: 'pl-PL', TRY: 'tr-TR', RUB: 'ru-RU', IDR: 'id-ID', THB: 'th-TH', MYR: 'ms-MY', PHP: 'fil-PH', VND: 'vi-VN' };
const digits = c => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions().maximumFractionDigits; } catch { return 2; } };
const fmts = {};
const money = (v, c, l) => {
  const k = c + '|' + l; let f = fmts[k];
  if (!f) { for (const o of [[l, 'narrowSymbol'], [l, 'symbol'], ['en', 'symbol']]) { try { f = new Intl.NumberFormat(o[0], { style: 'currency', currency: c, currencyDisplay: o[1] }); break; } catch { } } fmts[k] = f; }
  return f.format(Math.abs(v) < 1e-9 ? 0 : v);
};
const fmtNum = (v, l) => { try { return new Intl.NumberFormat(l, { maximumFractionDigits: 3 }).format(v); } catch { return String(v); } };
const fmtDate = (s, l) => { if (!s) return ''; try { return new Intl.DateTimeFormat(l, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(s + 'T00:00:00')); } catch { return s; } };
const rnd = (v, d) => Math.round((v + Math.sign(v) * Number.EPSILON) * 10 ** d) / 10 ** d;
const locLabel = l => { let n = l; try { n = (dnL && dnL.of(l)) || l; } catch { } return `${n} · ${fmtNum(123456.78, l)} · ${fmtDate('2026-12-31', l)}`; };

/* ---------- amount in words (lakh/crore for South Asian currencies) ---------- */
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const w99 = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
const w999 = n => [Math.floor(n / 100) ? ONES[Math.floor(n / 100)] + ' Hundred' : '', n % 100 ? w99(n % 100) : ''].filter(Boolean).join(' ');
function words(n, indian) {
  n = Math.floor(Math.abs(n)); if (!n) return 'Zero';
  const out = [];
  if (indian) {
    const cr = Math.floor(n / 1e7); n %= 1e7;
    if (cr) out.push(words(cr, true) + ' Crore');
    const l = Math.floor(n / 1e5); n %= 1e5; if (l) out.push(w99(l) + ' Lakh');
    const t = Math.floor(n / 1e3); n %= 1e3; if (t) out.push(w99(t) + ' Thousand');
    if (n) out.push(w999(n));
  } else {
    for (const [u, name] of [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']]) { const k = Math.floor(n / u); if (k) { out.push((k > 999 ? words(k) : w999(k)) + ' ' + name); n -= k * u; } }
    if (n) out.push(w999(n));
  }
  return out.join(' ');
}
const UNITS = { INR: ['Rupee', 'Rupees', 'Paisa', 'Paise'], NPR: ['Rupee', 'Rupees', 'Paisa', 'Paisa'], PKR: ['Rupee', 'Rupees', 'Paisa', 'Paisa'], LKR: ['Rupee', 'Rupees', 'Cent', 'Cents'], BDT: ['Taka', 'Taka', 'Poisha', 'Poisha'], USD: ['Dollar', 'Dollars', 'Cent', 'Cents'], AUD: ['Dollar', 'Dollars', 'Cent', 'Cents'], CAD: ['Dollar', 'Dollars', 'Cent', 'Cents'], NZD: ['Dollar', 'Dollars', 'Cent', 'Cents'], SGD: ['Dollar', 'Dollars', 'Cent', 'Cents'], HKD: ['Dollar', 'Dollars', 'Cent', 'Cents'], EUR: ['Euro', 'Euros', 'Cent', 'Cents'], GBP: ['Pound', 'Pounds', 'Penny', 'Pence'], AED: ['Dirham', 'Dirhams', 'Fils', 'Fils'], SAR: ['Riyal', 'Riyals', 'Halala', 'Halalas'], QAR: ['Riyal', 'Riyals', 'Dirham', 'Dirhams'], ZAR: ['Rand', 'Rand', 'Cent', 'Cents'], CHF: ['Franc', 'Francs', 'Centime', 'Centimes'], JPY: ['Yen', 'Yen'], CNY: ['Yuan', 'Yuan', 'Fen', 'Fen'], MYR: ['Ringgit', 'Ringgit', 'Sen', 'Sen'], NGN: ['Naira', 'Naira', 'Kobo', 'Kobo'], KES: ['Shilling', 'Shillings', 'Cent', 'Cents'] };
const SOUTH_ASIA = ['INR', 'NPR', 'PKR', 'BDT'];
function amountWords(v, cur) {
  const d = digits(cur); v = Math.abs(rnd(v, d));
  const maj = Math.floor(v), min = Math.round((v - maj) * 10 ** d), ind = SOUTH_ASIA.includes(cur), u = UNITS[cur];
  const minor = min ? (u && u[2] ? ` and ${words(min, ind)} ${min === 1 ? u[2] : u[3]}` : ` and ${min}/${10 ** d}`) : '';
  if (cur === 'INR') return `Rupees ${words(maj, true)}${min ? ` and ${words(min, true)} Paise` : ''} Only`;
  return `${words(maj, ind)} ${u ? (maj === 1 ? u[0] : u[1]) : curName(cur)}${minor} Only`;
}

/* ---------- taxes ---------- */
const MODES = [['none', 'No tax'], ['gst', 'GST: CGST + SGST (same state)'], ['igst', 'GST: IGST (other state)'], ['vat', 'VAT'], ['sales', 'Sales tax'], ['custom', 'Custom / several taxes']];
const PRESETS = { none: [], gst: [['CGST', 9], ['SGST', 9]], igst: [['IGST', 18]], vat: [['VAT', 20]], sales: [['Sales tax', 8]], custom: [['Tax 1', 5], ['Tax 2', 2]] };
const TERMS = [['0', 'Due on receipt'], ['7', 'Net 7'], ['15', 'Net 15'], ['30', 'Net 30'], ['45', 'Net 45'], ['60', 'Net 60'], ['90', 'Net 90'], ['custom', 'Custom due date']];
const STAMPS = [['none', 'No stamp'], ['auto', 'Automatic (from balance and due date)'], ['paid', 'Paid'], ['unpaid', 'Unpaid'], ['overdue', 'Overdue'], ['partial', 'Partly paid']];
const STAMP_TXT = { paid: 'Paid', unpaid: 'Unpaid', overdue: 'Overdue', partial: 'Partly paid' };
const QSTAMPS = [['none', 'No stamp'], ['auto', 'Automatic (expires on the valid-until date)'], ['accepted', 'Accepted'], ['rejected', 'Declined'], ['expired', 'Expired']];
const QSTAMP_TXT = { open: 'Open', accepted: 'Accepted', rejected: 'Declined', expired: 'Expired' };
const QTERMS = [['7', 'Valid for 7 days'], ['15', 'Valid for 15 days'], ['30', 'Valid for 30 days'], ['45', 'Valid for 45 days'], ['60', 'Valid for 60 days'], ['90', 'Valid for 90 days'], ['custom', 'Custom date']];

function calc(inv) {
  const d = digits(inv.currency || 'USD');
  const taxes = inv.taxMode === 'none' ? [] : (inv.taxes || []).filter(t => t.n || +t.r);
  const defRate = taxes.reduce((a, t) => a + (+t.r || 0), 0);
  const lines = (inv.items || []).map(it => {
    const q = +it.q || 0, p = +it.p || 0, disc = Math.min(100, Math.max(0, +it.disc || 0));
    const rate = taxes.length ? (it.tax === '' || it.tax == null ? defRate : Math.max(0, +it.tax || 0)) : 0;
    return { it, q, p, disc, rate, gross: rnd(q * p * (1 - disc / 100), d) };
  });
  const sub = lines.reduce((a, l) => a + l.gross, 0);
  const invDisc = rnd(Math.min(sub, Math.max(0, inv.discType === 'amt' ? +inv.disc || 0 : sub * (+inv.disc || 0) / 100)), d);
  const f = sub ? (sub - invDisc) / sub : 1;
  const groups = new Map(); let net = 0;
  lines.forEach(l => {
    const g = l.gross * f, base = inv.incl ? g / (1 + l.rate / 100) : g;
    net += base;
    if (!l.rate) return;
    const parts = defRate ? taxes.map(t => [t.n || 'Tax', l.rate * (+t.r || 0) / defRate]) : [[taxes[0].n || 'Tax', l.rate]];
    parts.forEach(([n, r]) => { if (!r) return; const k = n + '|' + rnd(r, 4); const x = groups.get(k) || { n, r: rnd(r, 4), amt: 0 }; x.amt += base * r / 100; groups.set(k, x); });
  });
  const gl = [...groups.values()].map(g => (g.amt = rnd(g.amt, d), g));
  const tax = gl.reduce((a, g) => a + g.amt, 0), ship = rnd(Math.max(0, +inv.ship || 0), d);
  let total = inv.incl ? rnd(sub - invDisc, d) + ship : rnd(net, d) + tax + ship, roundOff = 0;
  if (inv.roundOff) { roundOff = rnd(Math.round(total) - total, d); total = Math.round(total); }
  total = rnd(total, d);
  const paid = rnd(Math.max(0, +inv.paid || 0), d), balance = rnd(total - paid, d);
  return { d, lines, taxes, defRate, sub, invDisc, net: rnd(net, d), groups: gl, tax, ship, roundOff, total, paid, balance };
}
const qStatus = inv => inv.stamp === 'auto' || !inv.stamp || inv.stamp === 'none' ? (inv.due && inv.due < todayIso() ? 'expired' : 'open') : inv.stamp;
const statusOf = (inv, c, Q) => Q ? qStatus(inv) : c.total > 0 && c.balance <= 0 ? 'paid' : inv.due && inv.due < todayIso() ? 'overdue' : c.paid > 0 ? 'partial' : 'unpaid';
const textOn = hex => { const m = /^#?([\da-f]{6})$/i.exec(hex || ''); if (!m) return '#fff'; const n = parseInt(m[1], 16), lum = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; return lum > 0.62 ? '#111827' : '#ffffff'; };

/* ---------- payment QR ---------- */
function qrText(p, inv, c) {
  if (p.qr === 'upi' && p.upi && inv.currency === 'INR' && c.balance > 0) {
    const e = encodeURIComponent, name = p.payee || (p.from || '').split('\n')[0];
    return { text: `upi://pay?pa=${e(p.upi.trim())}&pn=${e(name)}&am=${c.balance.toFixed(2)}&cu=INR&tn=${e('Invoice ' + inv.no)}`, cap: `Scan with any UPI app to pay <b>${money(c.balance, 'INR', inv.locale)}</b><br/>UPI ID: ${esc(p.upi)}` };
  }
  if (p.qr === 'link' && p.link) return { text: p.link.trim(), cap: `Scan to pay online<br/><span class="kgi-muted">${esc(p.link.replace(/^https?:\/\//, '').slice(0, 48))}</span>` };
  return null;
}
const qrCache = {};
function qrUrl(text) {
  if (qrCache[text]) return qrCache[text];
  try { const u = TB.qrCanvas(TB.QR.encode(text, 'M'), 6, 2, '#111111', '#ffffff').toDataURL('image/png'); return (qrCache[text] = u); } catch { return ''; }
}

/* ---------- the invoice document (shared by preview, print and PDF) ---------- */
const INV_CSS = `.kgi{width:794px;background:#fff;color:#1f2330;font:13px/1.45 "Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;position:relative;text-align:left;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.kgi *{box-sizing:border-box}
.kgi-page{padding:44px 48px 48px;min-height:1123px;position:relative;overflow:hidden}
.kgi h1{margin:0;font-size:30px;letter-spacing:.04em;text-transform:uppercase;color:var(--c);font-weight:800;line-height:1.1}
.kgi-head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding-bottom:20px;margin-bottom:22px;border-bottom:2px solid var(--c)}
.kgi-logo{max-width:190px;max-height:80px;display:block;margin-bottom:10px}
.kgi-from{max-width:360px}
.kgi-from b{font-size:16px}
.kgi-muted{color:#6b7080}
.kgi-title{text-align:right}
.kgi-meta{margin:10px 0 0 auto;border-collapse:collapse}
.kgi-meta td{padding:2px 0 2px 16px;text-align:right;white-space:nowrap}
.kgi-meta td:first-child{color:#6b7080}
.kgi-lbl{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7080;margin-bottom:4px}
.kgi-parties{position:relative;min-height:84px;display:flex;justify-content:space-between;gap:24px;margin-bottom:22px;align-items:flex-start}
.kgi-to{max-width:400px}
.kgi-due{text-align:right;background:#f4f5f9;border-radius:8px;padding:12px 16px;min-width:210px}
.kgi-due .v{font-size:22px;font-weight:800;color:var(--c)}
.kgi-items{width:100%;border-collapse:collapse;margin-bottom:16px}
.kgi-items th{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;text-align:left;padding:9px 8px;color:var(--c);border-bottom:2px solid var(--c)}
.kgi-items td{padding:9px 8px;border-bottom:1px solid #e6e8ef;vertical-align:top}
.kgi-items .r{text-align:right;white-space:nowrap}
.kgi-items .n{width:28px;color:#8a8fa0}
.kgi-items .sub{font-size:11px;color:#6b7080}
.kgi-sum{display:flex;justify-content:space-between;gap:28px;align-items:flex-start}
.kgi-words{flex:1;font-size:12px;padding-top:6px}
.kgi-tot{border-collapse:collapse;min-width:290px}
.kgi-tot td{padding:5px 8px}
.kgi-tot td:last-child{text-align:right;white-space:nowrap}
.kgi-tot .grand td{background:var(--c);color:var(--ct);font-weight:800;font-size:15px;padding:9px 8px}
.kgi-tot .bal td{font-weight:800;font-size:14px;border-top:1px solid #d9dce5}
.kgi-foot{display:flex;justify-content:space-between;gap:28px;margin-top:30px;align-items:flex-end}
.kgi-notes{flex:1;font-size:12px}
.kgi-notes p{margin:0 0 10px}
.kgi-qr{display:flex;gap:12px;align-items:center;margin-top:4px;font-size:11.5px}
.kgi-qr img{width:108px;height:108px;image-rendering:pixelated;flex:none}
.kgi-sig{text-align:center;min-width:200px}.kgi-foot{gap:20px}.s-open{color:#2563eb}.s-accepted{color:#15803d}.s-rejected{color:#dc2626}.s-expired{color:#b45309}
.kgi-sig img{max-width:210px;max-height:72px;display:block;margin:0 auto 4px}
.kgi-sig .ln{border-top:1px solid #9aa0b0;padding-top:4px;font-size:11.5px;color:#4b5060}
.kgi-stamp{position:absolute;top:8px;left:52%;transform:translateX(-50%) rotate(-12deg);border:4px solid;border-radius:10px;padding:2px 16px;font-size:30px;font-weight:900;letter-spacing:.12em;opacity:.78;text-transform:uppercase;white-space:nowrap}
.s-paid{color:#15803d}.s-unpaid{color:#b45309}.s-overdue{color:#dc2626}.s-partial{color:#2563eb}
.t-modern .kgi-head{margin:-44px -48px 24px;padding:36px 48px 28px;background:var(--c);color:var(--ct);border:0}
.t-modern .kgi-head h1,.t-modern .kgi-head .kgi-muted,.t-modern .kgi-head .kgi-meta td{color:var(--ct)}
.t-modern .kgi-head .kgi-meta td:first-child{opacity:.78}
.t-modern .kgi-items th{background:var(--c);color:var(--ct);border:0}
.t-modern .kgi-items tbody tr:nth-child(even) td{background:#f7f8fb}
.t-minimal h1{color:#111827;font-weight:300;font-size:34px;letter-spacing:.14em}
.t-minimal .kgi-head{border-bottom:1px solid #e3e5eb}
.t-minimal .kgi-items th{color:#6b7080;border-bottom:1px solid #111827}
.t-minimal .kgi-tot .grand td{background:none;color:var(--c);border-top:2px solid var(--c);border-bottom:2px solid var(--c)}
.t-minimal .kgi-due{background:none;border:1px solid #e3e5eb}
.t-minimal .kgi-due .v{color:#111827}
.brk{break-inside:avoid}`;

function invoiceHtml(S) {
  const p = S.prof, inv = S.inv, c = calc(inv), L = inv.locale, C = inv.currency, m = v => money(v, C, L), Q = S.kind === 'quote';
  const gst = inv.taxMode === 'gst' || inv.taxMode === 'igst';
  const showDisc = c.lines.some(l => l.disc), showTax = c.taxes.length > 0;
  const from = (p.from || '').split('\n'), term = TERMS.find(t => t[0] === inv.terms);
  const meta = [[Q ? 'Quote no.' : 'Invoice no.', inv.no], ['Date', fmtDate(inv.date, L)], inv.due ? [Q ? 'Valid until' : 'Due date', fmtDate(inv.due, L)] : null, !Q && term && inv.terms !== 'custom' ? ['Terms', term[1]] : null, inv.po ? [Q ? 'Reference' : 'PO number', inv.po] : null, ...(inv.fields || []).filter(f => f.l || f.v).map(f => [f.l, f.v])].filter(Boolean);
  const rows = c.lines.map((l, i) => `<tr class="brk"><td class="n">${i + 1}</td><td>${nl(l.it.d)}${l.it.code ? `<div class="sub">${gst ? 'HSN/SAC' : 'Code'}: ${esc(l.it.code)}</div>` : ''}</td><td class="r">${fmtNum(l.q, L)}${l.it.unit ? ' ' + esc(l.it.unit) : ''}</td><td class="r">${m(l.p)}</td>${showDisc ? `<td class="r">${l.disc ? fmtNum(l.disc, L) + '%' : '–'}</td>` : ''}${showTax ? `<td class="r">${fmtNum(l.rate, L)}%</td>` : ''}<td class="r">${m(l.gross)}</td></tr>`).join('');
  const tr = [['Subtotal', m(c.sub)]];
  if (c.invDisc) tr.push([`Discount${inv.discType !== 'amt' ? ` (${fmtNum(+inv.disc || 0, L)}%)` : ''}`, '−' + m(c.invDisc)]);
  if (showTax && !inv.incl && c.groups.length) tr.push(['Taxable amount', m(c.net)]);
  c.groups.forEach(g => tr.push([`${inv.incl ? 'Incl. ' : ''}${esc(g.n)} @ ${fmtNum(g.r, L)}%`, m(g.amt)]));
  if (c.ship) tr.push(['Shipping', m(c.ship)]);
  if (c.roundOff) tr.push(['Round off', (c.roundOff > 0 ? '+' : '−') + m(Math.abs(c.roundOff))]);
  const qr = !Q && qrText(p, inv, c), qrImg = qr && qrUrl(qr.text);
  const st = Q ? qStatus(inv) : inv.stamp === 'auto' ? statusOf(inv, c) : inv.stamp, stTxt = Q ? (st === 'open' ? null : QSTAMP_TXT[st]) : STAMP_TXT[st];
  const notes = [inv.notes ? `<p>${nl(inv.notes)}</p>` : '', inv.bank ? `<div class="kgi-lbl">Payment details</div><p>${nl(inv.bank)}</p>` : ''].join('');
  return `<div class="kgi t-${esc(p.tpl)}" style="--c:${esc(p.color)};--ct:${textOn(p.color)}"><style>${INV_CSS}</style><div class="kgi-page">
<header class="kgi-head brk"><div class="kgi-from">${p.logo ? `<img class="kgi-logo" src="${p.logo}" alt=""/>` : ''}<b>${esc(from[0])}</b>${from.length > 1 ? '<br/>' + nl(from.slice(1).join('\n')) : ''}${p.taxId ? `<div class="kgi-muted">${esc(p.taxLabel || 'Tax ID')}: ${esc(p.taxId)}</div>` : ''}</div>
<div class="kgi-title"><h1>${esc(inv.title || 'Invoice')}</h1><table class="kgi-meta">${meta.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table></div></header>
<section class="kgi-parties brk">${stTxt ? `<div class="kgi-stamp s-${st}">${stTxt}</div>` : ''}<div class="kgi-to"><div class="kgi-lbl">${Q ? 'Prepared for' : 'Bill to'}</div>${nl(inv.to)}${inv.toTax ? `<div class="kgi-muted">${esc(p.taxLabel || 'Tax ID')}: ${esc(inv.toTax)}</div>` : ''}</div>
<div class="kgi-due"><div class="kgi-lbl">${Q ? 'Quotation total' : c.paid ? 'Balance due' : 'Amount due'}</div><div class="v">${m(Q ? c.total : c.balance)}</div>${inv.due ? `<div class="kgi-muted">${Q ? 'valid until' : 'by'} ${fmtDate(inv.due, L)}</div>` : ''}</div></section>
<table class="kgi-items"><thead><tr><th class="n">#</th><th>Description</th><th class="r">Qty</th><th class="r">${inv.incl && showTax ? 'Rate (incl. tax)' : 'Rate'}</th>${showDisc ? '<th class="r">Disc.</th>' : ''}${showTax ? '<th class="r">Tax</th>' : ''}<th class="r">Amount</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="kgi-muted">No items yet</td></tr>'}</tbody></table>
<section class="kgi-sum brk"><div class="kgi-words"><div class="kgi-lbl">Amount in words</div>${esc(amountWords(c.total, C))}</div>
<table class="kgi-tot">${tr.map(r => `<tr><td class="kgi-muted">${r[0]}</td><td>${r[1]}</td></tr>`).join('')}<tr class="grand"><td>Total</td><td>${m(c.total)}</td></tr>${c.paid && !Q ? `<tr><td class="kgi-muted">Amount paid</td><td>−${m(c.paid)}</td></tr><tr class="bal"><td>Balance due</td><td>${m(c.balance)}</td></tr>` : ''}</table></section>
<section class="kgi-foot brk"><div class="kgi-notes">${notes}${qrImg ? `<div class="kgi-qr"><img src="${qrImg}" alt=""/><div>${qr.cap}</div></div>` : ''}</div>
${Q ? '<div class="kgi-sig"><div style="height:56px"></div><div class="ln">Client acceptance (signature and date)</div></div>' : ''}${p.sig || p.sigLabel ? `<div class="kgi-sig">${p.sig ? `<img src="${p.sig}" alt=""/>` : '<div style="height:56px"></div>'}<div class="ln">${esc(p.sigLabel || '')}</div></div>` : ''}</section>
</div></div>`;
}

/* ---------- PDF: render the same HTML to high-res page images (keeps ₹ and any script) ---------- */
async function makePdf(root, title) {
  const W = 794, PH = 1123, M = 36, SC = 2.5, box = root.getBoundingClientRect(), k = box.width / W;
  const H = Math.ceil(root.offsetHeight);
  const tops = [...root.querySelectorAll('.brk')].map(e => (e.getBoundingClientRect().top - box.top) / k);
  const cuts = [0];
  for (;;) {
    const i = cuts.length - 1, s = cuts[i];
    if (H - s <= (i ? PH - M : PH)) break;
    const lim = s + (i ? PH - 2 * M : PH - M); let c = -1;
    for (const t of tops) if (t > s + 120 && t <= lim && t > c) c = t;
    cuts.push(c < 0 ? lim : c);
  }
  cuts.push(H);
  const cl = root.cloneNode(true);
  const xml = new XMLSerializer().serializeToString(cl);
  const { PDFDocument } = await TB.pdf.pdfLib(), pdf = await PDFDocument.create();
  pdf.setTitle(title); pdf.setCreator('KitGully Invoice Generator');
  for (let i = 0; i < cuts.length - 1; i++) {
    const s = cuts[i], len = cuts[i + 1] - s, dy = i ? M : 0;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SC}" height="${len * SC}" viewBox="0 ${s} ${W} ${len}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xml}</foreignObject></svg>`;
    const img = await U.loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    try { await img.decode(); } catch { }
    const cv = document.createElement('canvas'); cv.width = W * SC; cv.height = PH * SC;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
    x.drawImage(img, 0, dy * SC, W * SC, len * SC);
    const blob = await U.canvasBlob(cv, 'image/jpeg', 0.92);
    if (!blob) throw new Error('canvas export failed');
    const jpg = await pdf.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    pdf.addPage([595.28, 841.89]).drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }
  return pdf.save();
}

/* ---------- images: logo, signature ---------- */
function fitCanvas(img, mw, mh) {
  const r = Math.min(1, mw / img.naturalWidth, mh / img.naturalHeight), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * r)); c.height = Math.max(1, Math.round(img.naturalHeight * r));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
function trimCanvas(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
  let t = h, l = w, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 10) { if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return '';
  const o = document.createElement('canvas'); o.width = r - l + 9; o.height = b - t + 9;
  o.getContext('2d').drawImage(cv, l - 4, t - 4, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}
function inkOnly(cv) { // paper to transparent, so an uploaded signature sits cleanly on the invoice
  const x = cv.getContext('2d'), im = x.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; if (lum > 200) d[i + 3] = 0; else if (lum > 150) d[i + 3] = Math.min(d[i + 3], (200 - lum) * 5); }
  x.putImageData(im, 0, 0); return cv;
}
const SIG_FONTS = [['"Segoe Script","Dancing Script",cursive', 'Script'], ['"Brush Script MT","Lucida Handwriting",cursive', 'Brush'], ['"Lucida Handwriting","Segoe Print",cursive', 'Handwriting'], ['Georgia,"Times New Roman",serif', 'Classic italic']];

/* ---------- state ---------- */
const nav = navigator.language || 'en-US', region = (nav.split('-')[1] || 'US').toUpperCase();
const defCur = Object.keys(CUR_LOC).find(c => CUR_LOC[c].toUpperCase().endsWith('-' + region)) || 'USD';
const defLoc = CUR_LOC[defCur] || (LOCS.includes(nav) ? nav : 'en-US');
const taxLabelFor = c => c === 'INR' ? 'GSTIN' : ['EUR', 'GBP', 'AED', 'SAR', 'ZAR', 'CHF', 'NOK', 'SEK', 'DKK', 'PLN'].includes(c) ? 'VAT No.' : c === 'AUD' ? 'ABN' : 'Tax ID';
const modeFor = c => c === 'INR' ? 'gst' : ['EUR', 'GBP', 'AED', 'SAR', 'ZAR'].includes(c) ? 'vat' : 'none';
function blankProf(kind) {
  const Q = kind === 'quote';
  return { kind: kind || 'invoice', from: 'Your Business Name\nStreet address\nCity, State, PIN\nPhone · email@example.com', taxLabel: taxLabelFor(defCur), taxId: '', logo: '', color: '#4f46e5', tpl: 'modern', prefix: Q ? 'QT-' : 'INV-', next: 1, pad: 4, qr: !Q && defCur === 'INR' ? 'upi' : 'none', upi: '', payee: '', link: '', sig: '', sigLabel: 'Authorised Signatory', notes: Q ? 'Prices are valid until the date shown. 50% advance to start the work, balance on delivery.' : 'Thank you for your business!', bank: '', currency: defCur, locale: defLoc, taxMode: modeFor(defCur), taxes: null };
}
function blankInv(p, items) {
  const d = todayIso(), mode = p.taxMode || modeFor(p.currency);
  return { id: uid(), title: p.kind === 'quote' ? 'Quotation' : mode === 'gst' || mode === 'igst' ? 'Tax Invoice' : 'Invoice', no: '', date: d, terms: '30', due: addDays(d, 30), po: '', to: '', toTax: '', fields: [], items: items || [{ d: '', code: '', q: 1, unit: '', p: '', disc: '', tax: '' }], taxMode: mode, taxes: p.taxes ? clone(p.taxes) : PRESETS[mode].map(([n, r]) => ({ n, r })), incl: false, disc: '', discType: '%', ship: '', paid: '', roundOff: false, notes: p.notes, bank: p.bank, stamp: 'none', currency: p.currency, locale: p.locale };
}
const fmtNo = (p, n) => (p.prefix || '') + String(n).padStart(Math.max(1, +p.pad || 1), '0');
function nextNo(S) { const used = new Set(S.saved.map(x => x.no)); let n = Math.max(1, +S.prof.next || 1); while (used.has(fmtNo(S.prof, n))) n++; S.prof.next = n; return fmtNo(S.prof, n); }
function load(kind) {
  const Q = kind === 'quote'; let S = null; try { S = JSON.parse(localStorage.getItem(KEYS[kind])); } catch { }
  if (!S || typeof S !== 'object' || !S.prof) {
    S = { v: 1, kind, prof: blankProf(kind), inv: null, saved: [], clients: [], items: [] };
    if (Q) { let I = null; try { I = JSON.parse(localStorage.getItem(KEYS.invoice)); } catch { } // reuse the business details from the invoice tool
      if (I && I.prof) for (const k of ['from', 'taxLabel', 'taxId', 'logo', 'color', 'tpl', 'sig', 'sigLabel', 'currency', 'locale', 'taxMode', 'taxes', 'bank']) if (I.prof[k] != null) S.prof[k] = I.prof[k]; }
    let old = null; if (!Q) try { old = JSON.parse(localStorage.getItem('tb-invoice')); } catch { }
    S.inv = blankInv(S.prof);
    if (old && typeof old === 'object') { // bring over what the old basic generator saved
      if (old.from) S.prof.from = old.from; if (old.to) S.inv.to = old.to; if (old.notes) S.inv.notes = old.notes;
      if (Array.isArray(old.items) && old.items.length) S.inv.items = old.items.map(i => ({ d: i[0] || '', code: '', q: i[1], unit: '', p: i[2], disc: '', tax: '' }));
    } else {
      S.inv.to = 'Client Name\nClient address\nCity';
      S.inv.items = [{ d: 'Website design and development', code: '998314', q: 1, unit: '', p: 25000, disc: '', tax: '' }, { d: 'Hosting and maintenance', code: '998315', q: 12, unit: 'months', p: 1500, disc: 10, tax: '' }];
    }
    S.inv.no = nextNo(S);
  }
  S.kind = kind; S.prof = Object.assign(blankProf(kind), S.prof, { kind });
  ['saved', 'clients', 'items'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  if (!S.inv) { S.inv = blankInv(S.prof); S.inv.no = nextNo(S); }
  S.inv = Object.assign(blankInv(S.prof), S.inv);
  if (Q && S.inv.terms === '0') S.inv.terms = '30';
  return S;
}

/* ---------- UI ---------- */
const opt = (list, v) => list.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${String(val) === String(v) ? ' selected' : ''}>${esc(lab)}</option>`; }).join('');
const COLS = ['#4f46e5', '#0f766e', '#2563eb', '#b91c1c', '#c2410c', '#7c3aed', '#be185d', '#111827'];

TB.invoiceKit = { esc, nl, money, fmtNum, fmtDate, amountWords, makePdf, fitCanvas, trimCanvas, inkOnly, CURS, CUR_LOC, LOCS, curName, locLabel, textOn, todayIso, uid, clone, rnd, digits, opt, COLS, INV_CSS, SIG_FONTS, defCur, defLoc };
const mk = kind => Object.assign(kind === 'quote'
  ? { name: 'Quotation Maker', slug: 'quotation-maker', cat: 'business', icon: 'doc', pop: 3, tags: ['BUSINESS', 'PDF', 'GST'], desc: 'Professional quotations and estimates with your logo, GST/VAT, validity date and PDF export, saved in your browser' }
  : { name: 'Invoice Generator Pro', slug: 'invoice-generator', cat: 'business', icon: 'doc', pop: 1, tags: ['BUSINESS', 'PDF', 'GST'], desc: 'Professional invoices with your logo, GST/VAT, UPI QR, signature and PDF export, saved in your browser' }, {
  render(el) {
    const Q = kind === 'quote', KEY = KEYS[kind], S = load(kind), W = Q ? { N: 'quotation', Ns: 'Quotations', st: QSTAMP_TXT, stamps: QSTAMPS, terms: QTERMS } : { N: 'invoice', Ns: 'Invoices', st: STAMP_TXT, stamps: STAMPS, terms: TERMS };
    el.innerHTML = `<div class="ivp">
<div class="ivp-form" id="ivForm">
 <div class="ivp-bar"><button class="btn primary" data-a="pdf">Download PDF</button><button class="btn" data-a="print">Print</button><button class="btn" data-a="save">Save ${W.N}</button><button class="btn" data-a="new">New ${W.N}</button>${Q ? '<button class="btn" data-a="toinv" title="Turn this quotation into an invoice">Make invoice</button>' : ''}</div>
 <details class="ivp-sec" open><summary>Your business</summary><div class="ivp-body">
  <div class="ivp-logo"><div class="ivp-logo-box" id="ivLogoBox"></div><label class="btn sm">Upload logo<input type="file" accept="image/*" id="ivLogo" hidden></label><button class="btn sm" data-a="logo-x">Remove</button></div>
  <label class="field"><span>NAME AND ADDRESS (first line is your business name)</span><textarea class="inp" rows="4" data-p="from"></textarea></label>
  <div class="ivp-g2"><label class="field"><span>TAX ID TYPE</span><input class="inp" data-p="taxLabel" list="ivTaxL"></label><label class="field"><span>YOUR TAX ID</span><input class="inp mono" data-p="taxId" placeholder="e.g. 29ABCDE1234F1Z5"></label></div>
  <datalist id="ivTaxL"><option value="GSTIN"><option value="VAT No."><option value="TRN"><option value="ABN"><option value="EIN"><option value="PAN"><option value="Tax ID"></datalist>
  <div class="field"><span>TEMPLATE</span><div class="ivp-seg" id="ivTpl"><button type="button" data-tpl="modern">Modern</button><button type="button" data-tpl="classic">Classic</button><button type="button" data-tpl="minimal">Minimal</button></div></div>
  <div class="field"><span>BRAND COLOUR</span><div class="ivp-cols">${COLS.map(c => `<button type="button" class="ivp-col" data-col="${c}" style="background:${c}" title="${c}"></button>`).join('')}<input type="color" data-p="color" title="Any colour"></div></div>
 </div></details>
 <details class="ivp-sec" open><summary>${Q ? 'Quotation' : 'Invoice'} details</summary><div class="ivp-body">
  <div class="ivp-g3"><label class="field"><span>TITLE</span><input class="inp" data-i="title" list="ivTitles"></label><label class="field"><span>${Q ? 'QUOTE NO.' : 'INVOICE NO.'}</span><div class="ivp-in"><input class="inp mono" data-i="no"><button class="btn sm" data-a="renum" title="Use the next number">↻</button></div></label><label class="field"><span>${Q ? 'REFERENCE' : 'PO NUMBER'}</span><input class="inp" data-i="po" placeholder="optional"></label></div>
  <datalist id="ivTitles">${Q ? '<option value="Quotation"><option value="Estimate"><option value="Proposal"><option value="Price List"><option value="Proforma Invoice">' : '<option value="Invoice"><option value="Tax Invoice"><option value="Proforma Invoice"><option value="Bill of Supply"><option value="Quotation"><option value="Receipt">'}</datalist>
  <div class="ivp-g3"><label class="field"><span>${Q ? 'QUOTE DATE' : 'INVOICE DATE'}</span><input class="inp" type="date" data-i="date"></label><label class="field"><span>${Q ? 'VALIDITY' : 'PAYMENT TERMS'}</span><select class="inp" data-i="terms">${opt(W.terms)}</select></label><label class="field"><span>${Q ? 'VALID UNTIL' : 'DUE DATE'}</span><input class="inp" type="date" data-i="due"></label></div>
  <div class="ivp-g2"><label class="field"><span>CURRENCY (${CURS.length})</span><select class="inp" data-i="currency">${CURS.map(c => `<option value="${c}">${c} · ${esc(curName(c))}</option>`).join('')}</select></label><label class="field"><span>NUMBER AND DATE FORMAT</span><select class="inp" data-i="locale">${LOCS.map(l => `<option value="${l}">${esc(locLabel(l))}</option>`).join('')}</select></label></div>
  <div class="ivp-g3"><label class="field"><span>NUMBER PREFIX</span><input class="inp mono" data-p="prefix"></label><label class="field"><span>NEXT NUMBER</span><input class="inp" type="number" min="1" data-p="next"></label><label class="field"><span>DIGITS</span><input class="inp" type="number" min="1" max="8" data-p="pad"></label></div>
  <div class="ivp-sub">Custom fields <span class="note">e.g. Place of supply, Vehicle no., Project</span></div>
  <div id="ivFields" class="ivp-list"></div><button class="btn sm" data-a="field-add">+ Add field</button>
 </div></details>
 <details class="ivp-sec" open><summary>${Q ? 'Prepared for' : 'Bill to'}</summary><div class="ivp-body">
  <div class="ivp-in"><select class="inp" id="ivClient"></select><button class="btn sm" data-a="client-save">Save client</button><button class="btn sm" data-a="client-del" title="Delete the selected saved client">✕</button></div>
  <label class="field"><span>CLIENT NAME AND ADDRESS</span><textarea class="inp" rows="3" data-i="to" placeholder="Client name&#10;Address"></textarea></label>
  <label class="field"><span>CLIENT TAX ID (optional)</span><input class="inp mono" data-i="toTax"></label>
 </div></details>
 <details class="ivp-sec" open><summary>Items</summary><div class="ivp-body">
  <div id="ivItems" class="ivp-list"></div>
  <div class="ivp-in"><button class="btn sm" data-a="item-add">+ Add line</button><select class="inp" id="ivCat"></select></div>
  <datalist id="ivUnits"><option value="hrs"><option value="days"><option value="pcs"><option value="nos"><option value="kg"><option value="months"><option value="m"><option value="sq ft"></datalist>
 </div></details>
 <details class="ivp-sec" open><summary>${Q ? 'Tax and discount' : 'Tax, discount and payments'}</summary><div class="ivp-body">
  <label class="field"><span>TAX</span><select class="inp" data-i="taxMode">${opt(MODES)}</select></label>
  <div id="ivTaxBox"><div id="ivTaxes" class="ivp-list"></div><div class="ivp-in"><button class="btn sm" data-a="tax-add">+ Add tax</button><label class="ivp-chk"><input type="checkbox" data-i="incl"> Prices include tax</label></div>
  <p class="note" style="margin:4px 0 0">Each line uses these rates unless you type its own Tax % (0 = exempt). GST rates split into CGST and SGST halves automatically.</p></div>
  <div class="ivp-g3"><label class="field"><span>DISCOUNT</span><div class="ivp-in"><input class="inp" type="number" step="any" min="0" data-i="disc" placeholder="0"><select class="inp" data-i="discType" style="width:auto"><option value="%">%</option><option value="amt">amount</option></select></div></label><label class="field"><span>SHIPPING</span><input class="inp" type="number" step="any" min="0" data-i="ship" placeholder="0"></label>${Q ? '' : '<label class="field"><span>AMOUNT PAID</span><input class="inp" type="number" step="any" min="0" data-i="paid" placeholder="0"></label>'}</div>
  <label class="ivp-chk"><input type="checkbox" data-i="roundOff"> Round the total to a whole number</label>
  <div class="ivp-g2">${Q ? '' : '<label class="field"><span>PAYMENT QR CODE</span><select class="inp" data-p="qr"><option value="none">None</option><option value="upi">UPI (amount filled in)</option><option value="link">Any payment link</option></select></label>'}<label class="field"><span>STATUS STAMP</span><select class="inp" data-i="stamp">${opt(W.stamps)}</select></label></div>
  <div class="ivp-g2" data-show="upi"><label class="field"><span>YOUR UPI ID</span><input class="inp mono" data-p="upi" placeholder="name@okbank"></label><label class="field"><span>PAYEE NAME</span><input class="inp" data-p="payee" placeholder="defaults to business name"></label></div>
  <label class="field" data-show="link"><span>PAYMENT LINK (Stripe, PayPal, Razorpay…)</span><input class="inp" data-p="link" placeholder="https://"></label>
  <p class="note err" id="ivQrWarn" hidden></p>
  <label class="field"><span>NOTES</span><textarea class="inp" rows="2" data-i="notes"></textarea></label>
  <label class="field"><span>PAYMENT DETAILS (bank, account, IFSC…)</span><textarea class="inp" rows="3" data-i="bank"></textarea></label>
 </div></details>
 <details class="ivp-sec"><summary>Signature</summary><div class="ivp-body">
  <div class="ivp-seg" id="ivSigTab"><button type="button" data-sig="draw" aria-pressed="true">Draw</button><button type="button" data-sig="upload">Upload</button><button type="button" data-sig="type">Type</button></div>
  <div data-sigp="draw"><canvas id="ivPad" class="ivp-pad" width="900" height="260"></canvas><div class="ivp-in"><button class="btn sm" data-a="pad-clear">Clear</button><span class="note" style="margin:0">Sign with your mouse, pen or finger.</span></div></div>
  <div data-sigp="upload" hidden><label class="btn sm">Choose image<input type="file" accept="image/*" id="ivSigFile" hidden></label><p class="note">A photo of your signature on white paper works; the paper is made transparent.</p></div>
  <div data-sigp="type" hidden><div class="ivp-g2"><input class="inp" id="ivSigText" placeholder="Type your name"><select class="inp" id="ivSigFont">${opt(SIG_FONTS.map((f, i) => [i, f[1]]))}</select></div></div>
  <div class="ivp-sigprev" id="ivSigPrev"></div>
  <div class="ivp-in"><label class="field" style="flex:1"><span>TEXT UNDER SIGNATURE</span><input class="inp" data-p="sigLabel"></label><button class="btn sm" data-a="sig-x">Remove signature</button></div>
 </div></details>
 <details class="ivp-sec" id="ivSavedSec"><summary>Saved ${W.N}s (<span id="ivSavedN">0</span>), items and backup</summary><div class="ivp-body">
  <div id="ivSaved"></div>
  <div class="ivp-sub">Saved items</div><div id="ivCatList"></div>
  <div class="ivp-in" style="flex-wrap:wrap"><button class="btn sm" data-a="csv">${W.Ns} CSV</button><button class="btn sm" data-a="csv-lines">Line items CSV</button><button class="btn sm" data-a="backup">Backup (JSON)</button><label class="btn sm">Restore<input type="file" accept=".json,application/json" id="ivRestore" hidden></label></div>
  <p class="note">Everything is stored in this browser only. Make a backup before clearing browser data or to move to another device.</p>
 </div></details>
</div>
<div class="ivp-prev"><div class="ivp-prevbar"><span>PREVIEW</span><span id="ivStatus" class="ivp-status"></span></div><div class="ivp-stage" id="ivStage"><div id="ivDoc" class="ivp-doc"></div></div></div>
</div>`;
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
    let saveT;
    const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Browser storage is full: remove the logo or some saved invoices'); } }, 250); };

    /* lists */
    const mini = (lab, inner, cls = '') => `<label class="ivp-mini ${cls}"><span>${lab}</span>${inner}</label>`;
    function drawItems() {
      const c = calc(S.inv), gst = S.inv.taxMode === 'gst' || S.inv.taxMode === 'igst';
      $('#ivItems').innerHTML = S.inv.items.map((it, i) => `<div class="ivp-item" data-list="items" data-row="${i}">
${mini('Description', `<textarea class="inp" rows="1" data-k="d" placeholder="Item or service"></textarea>`, 'd')}
${mini('Qty', `<input class="inp" type="number" step="any" data-k="q">`, 'q')}${mini('Unit', `<input class="inp" data-k="unit" list="ivUnits" placeholder="—">`, 'u')}
${mini('Price', `<input class="inp" type="number" step="any" data-k="p" placeholder="0">`, 'p')}${mini('Disc %', `<input class="inp" type="number" step="any" min="0" max="100" data-k="disc" placeholder="0">`, 'ds')}
${mini('Tax %', `<input class="inp" type="number" step="any" min="0" data-k="tax" placeholder="${fmtNum(c.defRate, 'en')}">`, 't')}
${mini(gst ? 'HSN/SAC' : 'Code / SKU', `<input class="inp mono" data-k="code" placeholder="optional">`, 'c')}
<span class="ivp-amt" data-amt></span><span class="ivp-btns"><button class="btn sm" data-a="item-up" title="Move up">↑</button><button class="btn sm" data-a="item-save" title="Save to your item list">☆</button><button class="btn sm" data-a="item-del" title="Remove line">✕</button></span></div>`).join('');
      $$('#ivItems [data-k]').forEach(i => { const it = S.inv.items[+i.closest('[data-row]').dataset.row]; i.value = it[i.dataset.k] ?? ''; });
      $$('#ivItems textarea').forEach(t => { if (t.scrollHeight > t.clientHeight) t.style.height = t.scrollHeight + 2 + 'px'; });
    }
    function drawTaxes() {
      $('#ivTaxes').innerHTML = S.inv.taxes.map((t, i) => `<div class="ivp-in" data-list="taxes" data-row="${i}"><input class="inp" data-k="n" placeholder="Tax name"><input class="inp" type="number" step="any" min="0" data-k="r" style="width:90px" placeholder="%"><span class="note" style="margin:0">%</span><button class="btn sm" data-a="row-del" title="Remove">✕</button></div>`).join('');
      $$('#ivTaxes [data-k]').forEach(i => { i.value = S.inv.taxes[+i.closest('[data-row]').dataset.row][i.dataset.k] ?? ''; });
    }
    function drawFields() {
      $('#ivFields').innerHTML = S.inv.fields.map((f, i) => `<div class="ivp-in" data-list="fields" data-row="${i}"><input class="inp" data-k="l" placeholder="Label"><input class="inp" data-k="v" placeholder="Value"><button class="btn sm" data-a="row-del" title="Remove">✕</button></div>`).join('');
      $$('#ivFields [data-k]').forEach(i => { i.value = S.inv.fields[+i.closest('[data-row]').dataset.row][i.dataset.k] ?? ''; });
    }
    function drawPickers() {
      $('#ivClient').innerHTML = `<option value="">${S.clients.length ? 'Pick a saved client…' : 'No saved clients yet'}</option>` + S.clients.map((c, i) => `<option value="${i}">${esc(c.to.split('\n')[0])}</option>`).join('');
      $('#ivCat').innerHTML = `<option value="">${S.items.length ? '+ Add a saved item…' : 'Saved items appear here (☆ on a line)'}</option>` + S.items.map((c, i) => `<option value="${i}">${esc(c.d.split('\n')[0])} · ${esc(money(+c.p || 0, S.inv.currency, S.inv.locale))}</option>`).join('');
      $('#ivCatList').innerHTML = S.items.length ? S.items.map((c, i) => `<span class="ivp-chip">${esc(c.d.split('\n')[0])}<button data-a="cat-del" data-n="${i}" title="Remove">✕</button></span>`).join('') : '<p class="note" style="margin:0">None yet. Press ☆ on a line to save it for reuse.</p>';
    }
    function drawSaved() {
      $('#ivSavedN').textContent = S.saved.length;
      $('#ivSaved').innerHTML = S.saved.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>No.</th><th>Client</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${S.saved.map((x, i) => { const c = calc(x), st = statusOf(x, c, Q); return `<tr><td class="mono">${esc(x.no)}</td><td>${esc((x.to || '').split('\n')[0])}</td><td>${esc(x.date)}</td><td>${esc(money(c.total, x.currency, x.locale))}</td><td><span class="ivp-st s-${st}">${W.st[st]}</span></td><td style="white-space:nowrap"><button class="btn sm" data-a="open" data-n="${i}">Open</button> <button class="btn sm" data-a="dup" data-n="${i}" title="Copy into a new ${W.N}">Copy</button> <button class="btn sm" data-a="del" data-n="${i}" title="Delete">✕</button></td></tr>`; }).join('')}</tbody></table></div>` : `<p class="note" style="margin:0">No saved ${W.N}s yet. Press Save ${W.N} to keep one here.</p>`;
    }
    const logoBox = () => { $('#ivLogoBox').innerHTML = S.prof.logo ? `<img src="${S.prof.logo}" alt="Logo">` : '<span>No logo</span>'; };
    const sigPrev = () => { $('#ivSigPrev').innerHTML = S.prof.sig ? `<img src="${S.prof.sig}" alt="Signature">` : '<span class="note" style="margin:0">No signature yet</span>'; };

    function fill() {
      $$('[data-p]').forEach(i => { const v = S.prof[i.dataset.p]; if (i.type === 'checkbox') i.checked = !!v; else i.value = v ?? ''; });
      $$('[data-i]').forEach(i => { const v = S.inv[i.dataset.i]; if (i.type === 'checkbox') i.checked = !!v; else i.value = v ?? ''; });
      drawItems(); drawTaxes(); drawFields(); drawPickers(); drawSaved(); logoBox(); sigPrev(); refresh();
    }

    /* preview */
    let raf = 0;
    function fit() { if (!$('#ivStage')) return; const doc = $('#ivDoc'), w = $('#ivStage').clientWidth, k = Math.min(1, w / 794); doc.style.transform = `scale(${k})`; $('#ivStage').style.height = Math.ceil(doc.offsetHeight * k) + 'px'; }
    function refresh() {
      clearTimeout(raf);
      raf = setTimeout(() => {
        const c = calc(S.inv), L = S.inv.locale, C = S.inv.currency;
        $('#ivDoc').innerHTML = invoiceHtml(S); fit();
        $$('#ivItems [data-row]').forEach((r, i) => { const l = c.lines[i]; if (l) r.querySelector('[data-amt]').textContent = money(l.gross, C, L); });
        $$('#ivItems [data-k=tax]').forEach(i => { i.placeholder = fmtNum(c.defRate, 'en'); });
        $('#ivForm').classList.toggle('notax', S.inv.taxMode === 'none');
        $('#ivTaxBox').hidden = S.inv.taxMode === 'none';
        $$('[data-show]').forEach(x => { x.hidden = S.prof.qr !== x.dataset.show; });
        const w = $('#ivQrWarn'); w.hidden = true;
        if (S.prof.qr === 'upi' && S.inv.currency !== 'INR') { w.hidden = false; w.textContent = 'UPI only takes rupees: set the currency to INR, or use a payment link instead.'; }
        else if (S.prof.qr === 'upi' && S.prof.upi && !/^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,64}$/.test(S.prof.upi.trim())) { w.hidden = false; w.textContent = 'That does not look like a UPI ID (it should be like name@bank).'; }
        $$('#ivTpl [data-tpl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tpl === S.prof.tpl));
        $$('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col.toLowerCase() === String(S.prof.color).toLowerCase()));
        const st = statusOf(S.inv, c, Q), days = S.inv.due ? Math.round((new Date(S.inv.due + 'T00:00:00') - new Date(todayIso() + 'T00:00:00')) / 864e5) : null;
        $('#ivStatus').innerHTML = `<span class="ivp-st s-${st}">${W.st[st]}</span> ${money(Q ? c.total : c.balance, C, L)} ${st === 'paid' || days == null ? '' : Q ? (days < 0 ? `· expired ${-days} day${days === -1 ? '' : 's'} ago` : days === 0 ? '· expires today' : `· valid for ${days} more day${days === 1 ? '' : 's'}`) : days < 0 ? `· ${-days} day${days === -1 ? '' : 's'} late` : days === 0 ? '· due today' : `· due in ${days} day${days === 1 ? '' : 's'}`}`;
      }, 16);
      persist();
    }
    const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); fit(); });
    ro.observe($('#ivStage'));

    /* edits */
    function afterInv(k, v) {
      const inv = S.inv;
      if ((k === 'terms' || k === 'date') && inv.terms !== 'custom') { inv.due = addDays(inv.date, +inv.terms); $('[data-i=due]').value = inv.due; }
      if (k === 'due') { inv.terms = 'custom'; $('[data-i=terms]').value = 'custom'; }
      if (k === 'currency') {
        if (CUR_LOC[v]) { inv.locale = CUR_LOC[v]; $('[data-i=locale]').value = inv.locale; }
        S.prof.currency = v; S.prof.locale = inv.locale; drawPickers();
      }
      if (k === 'locale') S.prof.locale = v;
      if (k === 'taxMode') {
        inv.taxes = PRESETS[v].map(([n, r]) => ({ n, r })); S.prof.taxMode = v; S.prof.taxes = clone(inv.taxes);
        if (v === 'gst' || v === 'igst') { if (/^invoice$/i.test(inv.title)) { inv.title = 'Tax Invoice'; $('[data-i=title]').value = inv.title; } if (/^(tax id|vat no\.)$/i.test(S.prof.taxLabel)) { S.prof.taxLabel = 'GSTIN'; $('[data-p=taxLabel]').value = 'GSTIN'; } }
        drawTaxes(); drawItems();
      }
      if (k === 'notes' || k === 'bank') S.prof[k] = v;
    }
    el.addEventListener('input', e => {
      const t = e.target; if (t.type === 'file' || t.id === 'ivSigText' || t.id === 'ivClient' || t.id === 'ivCat' || t.id === 'ivSigFont') return;
      const v = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.p) S.prof[t.dataset.p] = v;
      else if (t.dataset.i) { S.inv[t.dataset.i] = v; afterInv(t.dataset.i, v); }
      else if (t.dataset.k) { const r = t.closest('[data-row]'); S.inv[r.dataset.list][+r.dataset.row][t.dataset.k] = v; if (r.dataset.list === 'taxes') { S.prof.taxes = clone(S.inv.taxes); } }
      else return;
      if (t.tagName === 'TEXTAREA' && t.closest('.ivp-item')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }
      refresh();
    });

    const loadImg = async f => U.loadImage(await U.readFile(f, 'dataurl'));
    el.addEventListener('change', async e => {
      const t = e.target;
      try {
        if (t.id === 'ivLogo' && t.files[0]) { const c = fitCanvas(await loadImg(t.files[0]), 480, 200); S.prof.logo = c.toDataURL('image/png'); if (S.prof.logo.length > 400000) S.prof.logo = c.toDataURL('image/jpeg', 0.9); logoBox(); refresh(); }
        if (t.id === 'ivSigFile' && t.files[0]) { const c = inkOnly(fitCanvas(await loadImg(t.files[0]), 700, 240)); S.prof.sig = trimCanvas(c) || c.toDataURL('image/png'); sigPrev(); refresh(); }
        if (t.id === 'ivRestore' && t.files[0]) {
          const d = JSON.parse(await U.readFile(t.files[0]));
          if (!d || !d.prof || !Array.isArray(d.saved) || (d.kind || 'invoice') !== kind) throw new Error(`That is not a KitGully ${W.N} backup`);
          if (!confirm(`Replace everything here with this backup (${d.saved.length} saved ${W.N}s)?`)) return;
          localStorage.setItem(KEY, JSON.stringify(d)); Object.assign(S, load(kind)); fill(); toast('Backup restored');
        }
        if (t.id === 'ivClient' && t.value !== '') { const c = S.clients[+t.value]; S.inv.to = c.to; S.inv.toTax = c.toTax || ''; $('[data-i=to]').value = S.inv.to; $('[data-i=toTax]').value = S.inv.toTax; refresh(); }
        if (t.id === 'ivCat' && t.value !== '') { const c = S.items[+t.value]; const its = S.inv.items, rec = { d: c.d, code: c.code || '', q: 1, unit: c.unit || '', p: c.p, disc: '', tax: c.tax ?? '' }, last = its[its.length - 1]; if (last && !last.d && !(+last.p)) its[its.length - 1] = rec; else its.push(rec); t.value = ''; drawItems(); refresh(); }
        if (t.id === 'ivSigText' || t.id === 'ivSigFont') typeSig();
      } catch (err) { toast(err.message || 'Could not read that file'); }
      if (t.type === 'file') t.value = '';
    });
    $('#ivSigText').addEventListener('input', () => typeSig());
    function typeSig() {
      const txt = $('#ivSigText').value.trim(); if (!txt) { S.prof.sig = ''; sigPrev(); refresh(); return; }
      const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 300; const x = cv.getContext('2d');
      const f = SIG_FONTS[+$('#ivSigFont').value || 0][0]; x.font = `italic 96px ${f}`; x.fillStyle = '#1a2340'; x.textBaseline = 'middle';
      const w = x.measureText(txt).width, s = Math.min(1, 1360 / w); x.setTransform(s, 0, 0, s, 20, 150); x.fillText(txt, 0, 0);
      S.prof.sig = trimCanvas(cv); sigPrev(); refresh();
    }

    /* signature pad */
    const pad = $('#ivPad'), px = pad.getContext('2d'); let drawing = false, last = null;
    const pt = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener('pointerdown', e => { drawing = true; last = pt(e); pad.setPointerCapture(e.pointerId); px.lineWidth = 5; px.lineCap = px.lineJoin = 'round'; px.strokeStyle = '#1a2340'; px.beginPath(); px.arc(last[0], last[1], 2.5, 0, 7); px.fillStyle = '#1a2340'; px.fill(); e.preventDefault(); });
    pad.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); px.beginPath(); px.moveTo(last[0], last[1]); px.lineTo(p[0], p[1]); px.stroke(); last = p; });
    const endPad = () => { if (!drawing) return; drawing = false; S.prof.sig = trimCanvas(pad); sigPrev(); refresh(); };
    pad.addEventListener('pointerup', endPad); pad.addEventListener('pointercancel', endPad);

    /* buttons */
    const list = name => S.inv[name];
    async function doPdf(btn) {
      btn.disabled = true; const old = btn.textContent; btn.textContent = 'Making PDF…';
      try {
        await new Promise(r => setTimeout(r, 60));
        const bytes = await makePdf($('#ivDoc').firstElementChild, `${S.inv.title || (Q ? 'Quotation' : 'Invoice')} ${S.inv.no}`);
        U.download(TB.slugify(S.inv.no || W.N) + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
      } catch (err) { console.warn(err); toast('This browser cannot build the PDF directly. Opening Print: choose "Save as PDF".'); doPrint(); }
      btn.disabled = false; btn.textContent = old;
    }
    function doPrint() {
      const w = window.open('', '_blank');
      if (!w) { toast('Allow pop-ups to print, or use Download PDF'); return; }
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc((S.inv.title || (Q ? 'Quotation' : 'Invoice')) + ' ' + S.inv.no)}</title><style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}.kgi-page{min-height:0!important}</style></head><body>${invoiceHtml(S)}</body></html>`);
      w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 350);
    }
    function saveInv(quiet) {
      const i = S.saved.findIndex(x => x.id === S.inv.id), dupNo = S.saved.findIndex(x => x.no === S.inv.no && x.id !== S.inv.id);
      if (dupNo >= 0 && !confirm(`${Q ? 'Quotation' : 'Invoice'} ${S.inv.no} is already saved. Save another one with the same number?`)) return false;
      const copy = clone(S.inv); copy.savedAt = Date.now();
      if (i >= 0) S.saved[i] = copy; else S.saved.unshift(copy);
      if (S.inv.no === fmtNo(S.prof, S.prof.next)) { S.prof.next = +S.prof.next + 1; $('[data-p=next]').value = S.prof.next; }
      S.saved.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.savedAt - a.savedAt);
      drawSaved(); persist(); if (!quiet) toast(`Saved ${S.inv.no}`); return true;
    }
    function newInv(from) {
      const n = from ? Object.assign(clone(from), { id: uid(), date: todayIso(), paid: '', stamp: 'none' }) : blankInv(S.prof, null);
      if (from) n.due = n.terms !== 'custom' ? addDays(n.date, +n.terms) : addDays(n.date, 30);
      if (!from) { n.currency = S.inv.currency; n.locale = S.inv.locale; n.taxMode = S.inv.taxMode; n.taxes = clone(S.inv.taxes); n.incl = S.inv.incl; n.title = S.inv.title; n.terms = S.inv.terms; n.due = S.inv.terms !== 'custom' ? addDays(n.date, +S.inv.terms) : n.due; }
      S.inv = n; S.inv.no = nextNo(S); fill(); el.querySelector('.ivp-form').scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    const isSaved = () => { const x = S.saved.find(s => s.id === S.inv.id); return x && JSON.stringify(Object.assign({}, x, { savedAt: 0 })) === JSON.stringify(Object.assign({}, S.inv, { savedAt: 0 })); };
    const csvMoney = (v, d) => (+v || 0).toFixed(d);
    el.addEventListener('click', async e => {
      const tpl = e.target.closest('[data-tpl]'); if (tpl) { S.prof.tpl = tpl.dataset.tpl; refresh(); return; }
      const col = e.target.closest('[data-col]'); if (col) { S.prof.color = col.dataset.col; $('[data-p=color]').value = col.dataset.col; refresh(); return; }
      const sg = e.target.closest('[data-sig]'); if (sg) { $$('#ivSigTab [data-sig]').forEach(b => b.setAttribute('aria-pressed', b === sg)); $$('[data-sigp]').forEach(p => { p.hidden = p.dataset.sigp !== sg.dataset.sig; }); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, row = b.closest('[data-row]'), ri = row ? +row.dataset.row : -1, n = +b.dataset.n;
      switch (a) {
        case 'pdf': return doPdf(b);
        case 'print': return doPrint();
        case 'save': return saveInv();
        case 'new': if (!isSaved() && S.inv.items.some(i => i.d || +i.p) && !confirm(`Start a new ${W.N}? This one is not saved (press Cancel, then Save ${W.N} to keep it).`)) return; return newInv();
        case 'renum': S.inv.no = nextNo(S); $('[data-i=no]').value = S.inv.no; $('[data-p=next]').value = S.prof.next; break;
        case 'logo-x': S.prof.logo = ''; logoBox(); break;
        case 'field-add': S.inv.fields.push({ l: '', v: '' }); drawFields(); $('#ivFields').lastElementChild.querySelector('input').focus(); break;
        case 'tax-add': S.inv.taxes.push({ n: '', r: '' }); if (S.inv.taxMode === 'none') S.inv.taxMode = 'custom'; S.prof.taxes = clone(S.inv.taxes); drawTaxes(); drawItems(); break;
        case 'row-del': list(row.dataset.list).splice(ri, 1); if (row.dataset.list === 'taxes') { S.prof.taxes = clone(S.inv.taxes); drawTaxes(); drawItems(); } else drawFields(); break;
        case 'item-add': S.inv.items.push({ d: '', code: '', q: 1, unit: '', p: '', disc: '', tax: '' }); drawItems(); $('#ivItems').lastElementChild.querySelector('textarea').focus(); break;
        case 'item-del': S.inv.items.splice(ri, 1); drawItems(); break;
        case 'item-up': if (ri > 0) { const it = S.inv.items; [it[ri - 1], it[ri]] = [it[ri], it[ri - 1]]; drawItems(); } break;
        case 'item-save': { const it = S.inv.items[ri]; if (!it.d) return toast('Give the line a description first'); const k = S.items.findIndex(x => x.d === it.d); const rec = { d: it.d, code: it.code, unit: it.unit, p: it.p, tax: it.tax }; if (k >= 0) S.items[k] = rec; else S.items.push(rec); drawPickers(); persist(); toast('Saved to your item list'); return; }
        case 'cat-del': S.items.splice(n, 1); drawPickers(); persist(); return;
        case 'client-save': { if (!S.inv.to.trim()) return toast('Type the client details first'); const name = S.inv.to.split('\n')[0], k = S.clients.findIndex(c => c.to.split('\n')[0] === name); const rec = { to: S.inv.to, toTax: S.inv.toTax }; if (k >= 0) S.clients[k] = rec; else S.clients.push(rec); drawPickers(); persist(); toast(`Saved client ${name}`); return; }
        case 'client-del': { const v = $('#ivClient').value; if (v === '') return toast('Pick a saved client to delete'); S.clients.splice(+v, 1); drawPickers(); persist(); return; }
        case 'open': S.inv = Object.assign(blankInv(S.prof), clone(S.saved[n])); fill(); el.querySelector('.ivp-form').scrollIntoView({ block: 'start', behavior: 'smooth' }); return;
        case 'dup': return newInv(S.saved[n]);
        case 'toinv': {
          if (!S.inv.items.some(i => i.d || +i.p)) return toast('Add at least one item first');
          saveInv(true); const I = load('invoice'), d = todayIso(), q = clone(S.inv), gstMode = q.taxMode === 'gst' || q.taxMode === 'igst';
          I.inv = Object.assign(blankInv(I.prof), q, { id: uid(), title: gstMode ? 'Tax Invoice' : 'Invoice', date: d, terms: '30', due: addDays(d, 30), paid: '', stamp: 'none', notes: I.prof.notes || '', bank: I.prof.bank || q.bank || '', no: '' });
          I.inv.no = nextNo(I); try { localStorage.setItem(KEYS.invoice, JSON.stringify(I)); } catch { return toast('Browser storage is full'); }
          toast('Opening the invoice…'); location.hash = '#/t/invoice-generator'; return;
        }
        case 'del': if (!confirm(`Delete saved ${W.N} ${S.saved[n].no}? This cannot be undone.`)) return; S.saved.splice(n, 1); drawSaved(); persist(); return;
        case 'pad-clear': px.clearRect(0, 0, pad.width, pad.height); S.prof.sig = ''; sigPrev(); break;
        case 'sig-x': px.clearRect(0, 0, pad.width, pad.height); S.prof.sig = ''; $('#ivSigText').value = ''; sigPrev(); break;
        case 'csv': case 'csv-lines': {
          const src = S.saved.length ? S.saved : [S.inv], rows = [];
          if (a === 'csv') {
            rows.push([Q ? 'Quote no' : 'Invoice no', 'Date', Q ? 'Valid until' : 'Due date', 'Client', 'Client tax ID', 'Currency', 'Subtotal', 'Discount', 'Tax', 'Shipping', 'Total', 'Paid', 'Balance', 'Status']);
            src.forEach(x => { const c = calc(x); rows.push([x.no, x.date, x.due, (x.to || '').split('\n')[0], x.toTax, x.currency, csvMoney(c.sub, c.d), csvMoney(c.invDisc, c.d), csvMoney(c.tax, c.d), csvMoney(c.ship, c.d), csvMoney(c.total, c.d), csvMoney(c.paid, c.d), csvMoney(c.balance, c.d), W.st[statusOf(x, c, Q)]]); });
            if (Q) rows.forEach((r, i) => rows[i] = r.filter((_, j) => j !== 11 && j !== 12));
          } else {
            rows.push([Q ? 'Quote no' : 'Invoice no', 'Date', 'Client', 'Description', 'Code', 'Qty', 'Unit', 'Price', 'Discount %', 'Tax %', 'Amount', 'Currency']);
            src.forEach(x => { const c = calc(x); c.lines.forEach(l => rows.push([x.no, x.date, (x.to || '').split('\n')[0], l.it.d, l.it.code, l.q, l.it.unit, l.p, l.disc, l.rate, csvMoney(l.gross, c.d), x.currency])); });
          }
          U.download(a === 'csv' ? W.N + 's.csv' : W.N + '-lines.csv', '﻿' + U.toCSV(rows), 'text/csv'); return;
        }
        case 'backup': U.download(`kitgully-${W.N}s-${todayIso()}.json`, JSON.stringify(Object.assign({ app: 'KitGully ' + (Q ? 'Quotation Maker' : 'Invoice Generator'), exported: new Date().toISOString() }, S), null, 1), 'application/json'); return;
        default: return;
      }
      refresh();
    });

    fill();
  } });
TB.add(mk('invoice')); TB.add(mk('quote'));
})();
