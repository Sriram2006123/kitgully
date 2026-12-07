/* Data category: CSV, Excel, JSON and XML conversion, cleaning and charts. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'data', icon: 'table', tags: ['DATA'] }, o));
const CSV_SAMPLE = 'name,city,sales,joined\nAsha,Pune,1200,2024-01-15\nBen,London,950,2023-11-02\nChen,Shanghai,1430,2024-03-09\nDiego,Madrid,780,2022-07-21\nAsha,Pune,1200,2024-01-15';
const HEAD = { id: 'head', label: 'First row is a header', type: 'check', value: true };
const DELIM = { id: 'd', label: 'Delimiter', type: 'select', value: 'auto', options: [['auto', 'Auto-detect'], [',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab'], ['|', 'Pipe']] };
const parse = (s, o = {}) => { if (!s.trim()) throw new Error('Paste some CSV first'); return U.csv(s, o.d && o.d !== 'auto' ? o.d : undefined); };
const split = (rows, head) => head ? { h: rows[0].map((c, i) => c || `column${i + 1}`), b: rows.slice(1) } : { h: rows[0].map((_, i) => `column${i + 1}`), b: rows };
const num = v => { if (typeof v === 'number') return v; const s = String(v).trim().replace(/[,\s](?=\d{3}\b)/g, ''); return s !== '' && isFinite(+s) ? +s : NaN; };
const typed = v => { const n = num(v); return v === '' ? '' : !isNaN(n) && /^-?[\d.,\s]+(e[-+]?\d+)?$/i.test(String(v).trim()) ? n : v === 'true' ? true : v === 'false' ? false : v; };
const colIdx = (h, c) => { if (c === '' || c == null) return -1; const i = h.findIndex(x => x.toLowerCase() === String(c).trim().toLowerCase()); if (i >= 0) return i; const n = parseInt(c, 10); if (n >= 1 && n <= h.length) return n - 1; throw new Error(`No column called “${c}”. Columns: ${h.join(', ')}`); };
const cols = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const table = (h, b, max = 500) => U.table(h, b.slice(0, max)) + (b.length > max ? `<div class="note">Showing ${max} of ${b.length} rows.</div>` : '');
const xmlEsc = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const fmt = (x, d = 4) => isFinite(x) ? (+x.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d }) : '—';

/* ---------- conversions ---------- */
T({ name: 'CSV to JSON', desc: 'Turn CSV rows into a JSON array of objects', pop: 1, sample: CSV_SAMPLE, file: true, accept: '.csv,.tsv,.txt', filename: 'data.json',
  options: [HEAD, DELIM, { id: 'types', label: 'Detect numbers & booleans', type: 'check', value: true }, { id: 'shape', label: 'Output', type: 'select', value: 'objects', options: [['objects', 'Array of objects'], ['arrays', 'Array of arrays'], ['columns', 'Object of columns']] }],
  run(s, o) {
    const rows = parse(s, o), { h, b } = split(rows, o.head), v = x => o.types ? typed(x) : x;
    const out = o.shape === 'arrays' ? (o.head ? [h, ...b] : b).map(r => r.map(v)) : o.shape === 'columns' ? Object.fromEntries(h.map((k, i) => [k, b.map(r => v(r[i] ?? ''))])) : b.map(r => Object.fromEntries(h.map((k, i) => [k, v(r[i] ?? '')])));
    return { out: JSON.stringify(out, null, 2), note: `${b.length} rows · ${h.length} columns` };
  } });
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o)) { const key = p ? p + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key, out); else out[key] = Array.isArray(v) ? JSON.stringify(v) : v; } return out; };
const jsonRows = s => { let v = JSON.parse(s); if (!Array.isArray(v)) { const arr = Object.values(v).find(Array.isArray); v = arr || [v]; } return v.map(r => r && typeof r === 'object' && !Array.isArray(r) ? flat(r) : Array.isArray(r) ? Object.fromEntries(r.map((x, i) => [`column${i + 1}`, x])) : { value: r }); };
const jsonHead = rows => { const h = []; rows.forEach(r => Object.keys(r).forEach(k => { if (!h.includes(k)) h.push(k); })); return h; };
T({ name: 'JSON to CSV', desc: 'Turn a JSON array into CSV, flattening nested objects', pop: 2, file: true, accept: '.json', filename: 'data.csv',
  sample: '[{"name":"Asha","city":"Pune","sales":1200,"tags":["a","b"],"meta":{"vip":true}},{"name":"Ben","city":"London","sales":950}]',
  options: [{ id: 'd', label: 'Delimiter', type: 'select', value: ',', options: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']] }],
  run(s, o) { const rows = jsonRows(s), h = jsonHead(rows); return { out: U.toCSV([h, ...rows.map(r => h.map(k => r[k] ?? ''))], o.d), note: `${rows.length} rows · ${h.length} columns` }; } });
T({ name: 'JSON to HTML Table', desc: 'Show a JSON array as a table and get the HTML', pop: 20, html: true, sample: '[{"name":"Asha","sales":1200},{"name":"Ben","sales":950}]',
  run(s) { const rows = jsonRows(s), h = jsonHead(rows), b = rows.map(r => h.map(k => r[k] ?? '')), code = `<table>\n  <thead><tr>${h.map(x => `<th>${U.esc(x)}</th>`).join('')}</tr></thead>\n  <tbody>\n${b.map(r => `    <tr>${r.map(c => `<td>${U.esc(c)}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>`; return { html: table(h, b) + `<div class="pane-h" style="margin-top:12px"><span>HTML</span></div><pre class="code">${U.esc(code)}</pre>`, copy: code }; } });
T({ name: 'CSV to HTML Table', desc: 'Convert CSV to a clean HTML table', pop: 15, sample: CSV_SAMPLE, file: true, filename: 'table.html', options: [HEAD, DELIM],
  run(s, o) { const { h, b } = split(parse(s, o), o.head); return `<table>\n${o.head ? `  <thead>\n    <tr>${h.map(x => `<th>${U.esc(x)}</th>`).join('')}</tr>\n  </thead>\n` : ''}  <tbody>\n${b.map(r => `    <tr>${r.map(c => `<td>${U.esc(c)}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>`; } });
T({ name: 'CSV to Markdown Table', desc: 'Convert CSV into a GitHub-style Markdown table', pop: 9, sample: CSV_SAMPLE, file: true, filename: 'table.md',
  options: [HEAD, DELIM, { id: 'al', label: 'Align', type: 'select', value: 'l', options: [['l', 'Left'], ['c', 'Centre'], ['r', 'Right'], ['auto', 'Numbers right']] }],
  run(s, o) {
    const { h, b } = split(parse(s, o), o.head), w = h.map((x, i) => Math.max(3, x.length, ...b.map(r => String(r[i] ?? '').length))), cell = (v, i) => String(v ?? '').replace(/\|/g, '\\|').padEnd(w[i]);
    const isNum = i => b.length && b.every(r => r[i] === '' || !isNaN(num(r[i]))), sep = w.map((n, i) => { const a = o.al === 'auto' ? (isNum(i) ? 'r' : 'l') : o.al; return a === 'c' ? ':' + '-'.repeat(n - 2) + ':' : a === 'r' ? '-'.repeat(n - 1) + ':' : '-'.repeat(n); });
    return [`| ${h.map(cell).join(' | ')} |`, `| ${sep.join(' | ')} |`, ...b.map(r => `| ${h.map((_, i) => cell(r[i], i)).join(' | ')} |`)].join('\n');
  } });
T({ name: 'Markdown Table to CSV', desc: 'Turn a Markdown table back into CSV', pop: 40, filename: 'table.csv', sample: '| name | sales |\n|------|------:|\n| Asha | 1200 |\n| Ben  | 950  |',
  run(s) { const rows = s.split(/\r?\n/).filter(l => l.trim().startsWith('|') || l.includes('|')).map(l => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'))).filter(r => !r.every(c => /^:?-{2,}:?$/.test(c))); if (!rows.length) throw new Error('No Markdown table found'); return U.toCSV(rows); } });
T({ name: 'CSV Delimiter Converter', desc: 'Switch between comma, semicolon, tab (TSV) and pipe', pop: 18, sample: CSV_SAMPLE, file: true, filename: 'converted.csv',
  options: [DELIM, { id: 'to', label: 'Convert to', type: 'select', value: '\t', options: [[',', 'Comma (CSV)'], [';', 'Semicolon'], ['\t', 'Tab (TSV)'], ['|', 'Pipe']] }],
  run(s, o) { return U.toCSV(parse(s, o), o.to); } });
T({ name: 'JSON Lines Converter', desc: 'Convert between JSON arrays and JSON Lines (NDJSON)', pop: 45, filename: 'data.txt', sample: '{"id":1,"name":"Asha"}\n{"id":2,"name":"Ben"}',
  options: [{ id: 'dir', label: 'Direction', type: 'select', value: 'auto', options: [['auto', 'Auto-detect'], ['toArr', 'JSON Lines → JSON array'], ['toNd', 'JSON array → JSON Lines']] }],
  run(s, o) { const t = s.trim(); if (!t) return ''; const dir = o.dir === 'auto' ? (t.startsWith('[') ? 'toNd' : 'toArr') : o.dir; if (dir === 'toNd') { let v; try { v = JSON.parse(t); } catch (e) { throw new Error(t.startsWith('[') ? 'Invalid JSON: ' + e.message : 'This input looks like JSON Lines, not a JSON array. Choose “JSON Lines → JSON array” or Auto-detect.'); } if (!Array.isArray(v)) throw new Error('Expected a JSON array'); return v.map(x => JSON.stringify(x)).join('\n'); } return JSON.stringify(t.split(/\r?\n/).filter(l => l.trim()).map((l, i) => { try { return JSON.parse(l); } catch (e) { throw new Error(`Line ${i + 1}: ${e.message}`); } }), null, 2); } });

function toXml(v, name, ind = '') {
  const tag = String(name).replace(/[^A-Za-z0-9_.-]/g, '_').replace(/^(?=[\d.-])/, '_') || 'item';
  if (Array.isArray(v)) return v.map(x => toXml(x, tag, ind)).join('\n');
  if (v && typeof v === 'object') { const attrs = Object.entries(v).filter(([k]) => k.startsWith('@')), body = Object.entries(v).filter(([k]) => !k.startsWith('@') && k !== '#text'); const a = attrs.map(([k, x]) => ` ${k.slice(1)}="${xmlEsc(x)}"`).join(''); if (!body.length) return `${ind}<${tag}${a}>${v['#text'] != null ? xmlEsc(v['#text']) : ''}</${tag}>`; return `${ind}<${tag}${a}>\n${body.map(([k, x]) => toXml(x, k, ind + '  ')).join('\n')}\n${ind}</${tag}>`; }
  return `${ind}<${tag}>${v == null ? '' : xmlEsc(v)}</${tag}>`;
}
T({ name: 'JSON to XML', desc: 'Convert JSON to XML (keys starting with @ become attributes)', pop: 12, filename: 'data.xml', sample: '{"catalog":{"book":[{"@id":"1","title":"Dune","price":9.99},{"@id":"2","title":"Emma","price":5.5}]}}',
  options: [{ id: 'root', label: 'Root element (if needed)', type: 'text', value: 'root' }, { id: 'decl', label: 'XML declaration', type: 'check', value: true }],
  run(s, o) { let v = JSON.parse(s); const keys = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : []; const body = keys.length === 1 && !Array.isArray(v[keys[0]]) ? toXml(v[keys[0]], keys[0]) : toXml(Array.isArray(v) ? { item: v } : v, o.root || 'root'); return (o.decl ? '<?xml version="1.0" encoding="UTF-8"?>\n' : '') + body; } });
function fromXml(el) {
  const o = {}; for (const a of el.attributes) o['@' + a.name] = a.value;
  const kids = [...el.children];
  if (!kids.length) { const t = el.textContent.trim(); if (!el.attributes.length) return typed(t); if (t) o['#text'] = t; return o; }
  for (const k of kids) { const v = fromXml(k); if (k.nodeName in o) { if (!Array.isArray(o[k.nodeName]) || !o[k.nodeName].__multi) { o[k.nodeName] = [o[k.nodeName]]; Object.defineProperty(o[k.nodeName], '__multi', { value: true }); } o[k.nodeName].push(v); } else o[k.nodeName] = v; }
  return o;
}
const xmlDoc = s => { const d = new DOMParser().parseFromString(s, 'application/xml'), e = d.querySelector('parsererror'); if (e) throw new Error('Invalid XML: ' + e.textContent.split('\n')[0]); return d; };
T({ name: 'XML to JSON', desc: 'Convert XML to JSON (attributes become @keys)', pop: 13, filename: 'data.json', file: true, accept: '.xml', sample: '<catalog><book id="1"><title>Dune</title><price>9.99</price></book><book id="2"><title>Emma</title><price>5.5</price></book></catalog>',
  run(s) { const d = xmlDoc(s); return JSON.stringify({ [d.documentElement.nodeName]: fromXml(d.documentElement) }, null, 2); } });
T({ name: 'XML to CSV', desc: 'Flatten repeating XML records into CSV rows', pop: 41, filename: 'data.csv', file: true, accept: '.xml', sample: '<people><person id="1"><name>Asha</name><city>Pune</city></person><person id="2"><name>Ben</name><city>London</city></person></people>',
  options: [{ id: 'rec', label: 'Record element (blank = auto)', type: 'text', value: '' }],
  run(s, o) {
    const d = xmlDoc(s); let recs;
    if (o.rec) recs = [...d.getElementsByTagName(o.rec)]; else { const cnt = {}; for (const e of d.getElementsByTagName('*')) if (e.children.length || e.attributes.length) cnt[e.nodeName] = (cnt[e.nodeName] || 0) + 1; const best = Object.entries(cnt).filter(([n]) => n !== d.documentElement.nodeName).sort((a, b) => b[1] - a[1])[0]; recs = best ? [...d.getElementsByTagName(best[0])] : []; }
    if (!recs.length) throw new Error('No repeating records found. Enter the record element name.');
    const rows = recs.map(r => flat(fromXml(r))), h = jsonHead(rows.map(r => typeof r === 'object' ? r : { value: r }));
    return { out: U.toCSV([h, ...rows.map(r => h.map(k => r[k] ?? ''))]), note: `${rows.length} <${recs[0].nodeName}> records` };
  } });
T({ name: 'Fixed Width to CSV', desc: 'Split fixed-width text columns into CSV', pop: 60, filename: 'data.csv', sample: 'NAME      CITY      SALES\nAsha      Pune       1200\nBen       London      950',
  options: [{ id: 'w', label: 'Column widths (blank = auto-detect)', type: 'text', value: '', placeholder: '10,10,6' }],
  run(s, o) {
    const lines = s.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return ''; let cuts;
    if (o.w.trim()) { let p = 0; cuts = [0, ...cols(o.w).map(n => (p += +n))]; }
    else { const L = Math.max(...lines.map(l => l.length)), blank = Array.from({ length: L }, (_, i) => lines.every(l => (l[i] || ' ') === ' ')); cuts = [0]; for (let i = 1; i < L; i++) if (blank[i - 1] && !blank[i]) cuts.push(i); }
    return U.toCSV(lines.map(l => cuts.map((c, i) => l.slice(c, cuts[i + 1] ?? undefined).trim())));
  } });
T({ name: 'Comma Separator', desc: 'Turn a list into comma-separated values and back', icon: 'text', pop: 25, sample: 'apple\nbanana\ncherry',
  options: [{ id: 'dir', label: 'Direction', type: 'select', value: 'join', options: [['join', 'Lines → one line'], ['split', 'One line → lines']] }, { id: 'sep', label: 'Separator', type: 'text', value: ', ', width: 60 }, { id: 'q', label: 'Wrap each in', type: 'select', value: '', options: [['', 'Nothing'], ["'", "'single'"], ['"', '"double"']] }, { id: 'dedupe', label: 'Remove duplicates', type: 'check' }],
  run(s, o) { let items = o.dir === 'join' ? s.split(/\r?\n/) : s.split(o.sep.trim() || ',').map(x => x.trim()); items = items.map(x => x.trim()).filter(Boolean).map(x => o.dir === 'split' ? x.replace(/^["']|["']$/g, '') : x); if (o.dedupe) items = [...new Set(items)]; return { out: o.dir === 'join' ? items.map(x => o.q + x + o.q).join(o.sep) : items.join('\n'), note: `${items.length} items` }; } });

/* ---------- clean & reshape ---------- */
T({ name: 'CSV Column Selector', desc: 'Keep, remove or reorder CSV columns', pop: 8, sample: CSV_SAMPLE, file: true, filename: 'columns.csv',
  options: [DELIM, { id: 'mode', label: 'Mode', type: 'select', value: 'keep', options: [['keep', 'Keep these (in this order)'], ['drop', 'Remove these']] }, { id: 'c', label: 'Columns (names or numbers)', type: 'text', value: 'name,sales', wide: true }],
  run(s, o) { const rows = parse(s, o), h = rows[0], want = cols(o.c).map(c => colIdx(h, c)); const idx = o.mode === 'keep' ? want : h.map((_, i) => i).filter(i => !want.includes(i)); return U.toCSV(rows.map(r => idx.map(i => r[i] ?? ''))); } });
T({ name: 'CSV Sorter', desc: 'Sort CSV rows by one or more columns', pop: 10, sample: CSV_SAMPLE, file: true, filename: 'sorted.csv',
  options: [HEAD, DELIM, { id: 'c', label: 'Sort by column(s)', type: 'text', value: 'sales' }, { id: 'desc', label: 'Descending', type: 'check' }, { id: 'nat', label: 'Numbers as numbers', type: 'check', value: true }],
  run(s, o) { const rows = parse(s, o), { h, b } = split(rows, o.head), keys = cols(o.c).map(c => colIdx(h, c)), col = new Intl.Collator(undefined, { numeric: o.nat, sensitivity: 'base' });
    const sorted = [...b].sort((x, y) => { for (const k of keys) { const a = x[k] ?? '', c = y[k] ?? '', na = num(a), nc = num(c); const r = o.nat && !isNaN(na) && !isNaN(nc) ? na - nc : col.compare(a, c); if (r) return o.desc ? -r : r; } return 0; });
    return U.toCSV(o.head ? [rows[0], ...sorted] : sorted); } });
T({ name: 'CSV Filter Rows', desc: 'Keep only rows that match a condition', pop: 11, sample: CSV_SAMPLE, file: true, filename: 'filtered.csv',
  options: [DELIM, { id: 'c', label: 'Column', type: 'text', value: 'sales' }, { id: 'op', label: 'Condition', type: 'select', value: '>', options: [['contains', 'contains'], ['!contains', 'does not contain'], ['=', 'equals'], ['!=', 'not equal'], ['>', '> (number)'], ['>=', '≥'], ['<', '<'], ['<=', '≤'], ['empty', 'is empty'], ['!empty', 'is not empty'], ['regex', 'matches regex']] }, { id: 'v', label: 'Value', type: 'text', value: '1000' }, { id: 'ci', label: 'Ignore case', type: 'check', value: true }],
  run(s, o) {
    const rows = parse(s, o), h = rows[0], k = colIdx(h, o.c), lc = x => o.ci ? String(x).toLowerCase() : String(x), V = lc(o.v), re = o.op === 'regex' ? new RegExp(o.v, o.ci ? 'i' : '') : null;
    const test = x => { x = x ?? ''; switch (o.op) { case 'contains': return lc(x).includes(V); case '!contains': return !lc(x).includes(V); case '=': return lc(x) === V; case '!=': return lc(x) !== V; case 'empty': return !String(x).trim(); case '!empty': return !!String(x).trim(); case 'regex': return re.test(x); default: { const a = num(x), b = num(o.v); if (isNaN(a) || isNaN(b)) return false; return o.op === '>' ? a > b : o.op === '>=' ? a >= b : o.op === '<' ? a < b : a <= b; } } };
    const kept = rows.slice(1).filter(r => test(r[k]));
    return { out: U.toCSV([h, ...kept]), note: `${kept.length} of ${rows.length - 1} rows match` };
  } });
T({ name: 'CSV Remove Duplicates', desc: 'Drop duplicate rows, optionally by chosen columns', pop: 14, sample: CSV_SAMPLE, file: true, filename: 'deduped.csv',
  options: [HEAD, DELIM, { id: 'c', label: 'Compare columns (blank = whole row)', type: 'text', value: '' }, { id: 'ci', label: 'Ignore case & spaces', type: 'check' }],
  run(s, o) { const rows = parse(s, o), { h, b } = split(rows, o.head), ks = cols(o.c).map(c => colIdx(h, c)), seen = new Set(); const kept = b.filter(r => { let key = (ks.length ? ks.map(i => r[i]) : r).join('\u0001'); if (o.ci) key = key.toLowerCase().replace(/\s+/g, ' ').trim(); if (seen.has(key)) return false; seen.add(key); return true; }); return { out: U.toCSV(o.head ? [rows[0], ...kept] : kept), note: `Removed ${b.length - kept.length} duplicate row${b.length - kept.length === 1 ? '' : 's'}` }; } });
T({ name: 'CSV Transpose', desc: 'Swap rows and columns', pop: 30, sample: 'metric,Jan,Feb,Mar\nvisits,120,150,170\nsales,12,18,20', file: true, filename: 'transposed.csv', options: [DELIM],
  run(s, o) { const rows = parse(s, o), w = Math.max(...rows.map(r => r.length)); return U.toCSV(Array.from({ length: w }, (_, i) => rows.map(r => r[i] ?? ''))); } });
T({ name: 'CSV Find and Replace', desc: 'Replace text in one column or the whole file', pop: 42, sample: CSV_SAMPLE, file: true, filename: 'replaced.csv',
  options: [DELIM, { id: 'c', label: 'Column (blank = all)', type: 'text', value: 'city' }, { id: 'f', label: 'Find', type: 'text', value: 'Pune' }, { id: 'r', label: 'Replace with', type: 'text', value: 'Mumbai' }, { id: 'whole', label: 'Whole cell only', type: 'check' }, { id: 'ci', label: 'Ignore case', type: 'check' }],
  run(s, o) { const rows = parse(s, o), k = o.c ? colIdx(rows[0], o.c) : -1; if (!o.f) return U.toCSV(rows); const re = new RegExp(o.whole ? `^${o.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$` : o.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g' + (o.ci ? 'i' : '')); let n = 0; const out = rows.map((r, ri) => ri === 0 ? r : r.map((c, i) => (k < 0 || i === k) ? c.replace(re, () => { n++; return o.r; }) : c)); return { out: U.toCSV(out), note: `${n} replacement${n === 1 ? '' : 's'}` }; } });
T({ name: 'CSV Splitter', desc: 'Split a big CSV into smaller files (ZIP)', pop: 22, sample: CSV_SAMPLE, file: true,
  options: [HEAD, DELIM, { id: 'n', label: 'Rows per file', type: 'number', value: 2, min: 1 }],
  run(s, o) { const rows = parse(s, o), { b } = split(rows, o.head), n = Math.max(1, o.n | 0), files = []; for (let i = 0; i < b.length; i += n) files.push({ name: `part-${String(files.length + 1).padStart(3, '0')}.csv`, data: U.enc(U.toCSV(o.head ? [rows[0], ...b.slice(i, i + n)] : b.slice(i, i + n))) }); return { out: files.map(f => `${f.name}  (${U.fmtBytes(f.data.length)})`).join('\n'), note: `${files.length} files. Click Download to save them as a ZIP.`, download: { name: 'csv-parts.zip', data: U.zip(files) } }; } });
T({ name: 'CSV Random Sample', desc: 'Pick random rows from a CSV', pop: 48, sample: CSV_SAMPLE, file: true, rerun: 'Shuffle again', filename: 'sample.csv',
  options: [HEAD, DELIM, { id: 'n', label: 'Rows to pick', type: 'number', value: 2, min: 1 }],
  run(s, o) { const rows = parse(s, o), { b } = split(rows, o.head), a = [...b]; for (let i = a.length - 1; i > 0; i--) { const j = U.randInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } const pick = a.slice(0, Math.max(1, o.n | 0)); return U.toCSV(o.head ? [rows[0], ...pick] : pick); } });
T({ name: 'CSV Validator', desc: 'Check CSV for uneven rows, empty cells and duplicates', icon: 'table', pop: 26, html: true, sample: 'a,b,c\n1,2,3\n4,5\n6,7,8,9\n1,2,3', file: true, options: [DELIM],
  run(s, o) {
    const rows = parse(s, o), w = rows[0].length, bad = rows.map((r, i) => [i + 1, r.length]).filter(([, n]) => n !== w), empty = rows.reduce((a, r) => a + r.filter(c => c === '').length, 0), seen = new Map(); let dup = 0; rows.slice(1).forEach(r => { const k = r.join('\u0001'); if (seen.has(k)) dup++; else seen.set(k, 1); });
    const ok = !bad.length; return { html: `<div class="big-out ${ok ? 'ok-txt' : 'err'}">${ok ? '✓ Every row has the same number of columns' : `✗ ${bad.length} row${bad.length === 1 ? '' : 's'} with the wrong number of columns`}</div>` + U.kv([['Rows', rows.length], ['Columns (from first row)', w], ['Empty cells', empty], ['Duplicate rows', dup], ['Delimiter', JSON.stringify(o.d === 'auto' ? U.csvDetect(s) : o.d)]]) + (bad.length ? U.table(['Row', 'Columns found'], bad.slice(0, 200).map(([r, n]) => [r, `${n} (expected ${w})`])) : '') };
  } });
T({ name: 'CSV Column Statistics', desc: 'Count, sum, average, min, max and unique values per column', icon: 'table', pop: 16, html: true, sample: CSV_SAMPLE, file: true, options: [DELIM],
  run(s, o) { const { h, b } = split(parse(s, o), true); return { html: U.table(['Column', 'Type', 'Filled', 'Unique', 'Sum', 'Average', 'Min', 'Max'], h.map((name, i) => { const vals = b.map(r => r[i] ?? '').filter(v => v !== ''), nums = vals.map(num).filter(v => !isNaN(v)), isN = vals.length && nums.length === vals.length; return [name, isN ? 'number' : vals.length ? 'text' : 'empty', `${vals.length}/${b.length}`, new Set(vals).size, isN ? fmt(nums.reduce((a, x) => a + x, 0)) : '', isN ? fmt(nums.reduce((a, x) => a + x, 0) / nums.length) : '', isN ? fmt(Math.min(...nums)) : vals.length ? [...vals].sort()[0] : '', isN ? fmt(Math.max(...nums)) : vals.length ? [...vals].sort().pop() : '']; })) }; } });
T({ name: 'Pivot Table Generator', desc: 'Group rows and sum, count or average a column', icon: 'table', pop: 7, html: true, sample: CSV_SAMPLE, file: true,
  options: [DELIM, { id: 'g', label: 'Group by column(s)', type: 'text', value: 'city' }, { id: 'v', label: 'Value column', type: 'text', value: 'sales' }, { id: 'agg', label: 'Calculate', type: 'select', value: 'sum', options: [['sum', 'Sum'], ['count', 'Count'], ['avg', 'Average'], ['min', 'Min'], ['max', 'Max'], ['distinct', 'Count distinct']] }, { id: 'sort', label: 'Sort by result', type: 'check', value: true }],
  run(s, o) {
    const { h, b } = split(parse(s, o), true), gs = cols(o.g).map(c => colIdx(h, c)), vi = o.agg === 'count' && !o.v ? -1 : colIdx(h, o.v), groups = new Map();
    for (const r of b) { const k = gs.map(i => r[i] ?? '').join(' · '), g = groups.get(k) || { key: gs.map(i => r[i] ?? ''), vals: [] }; g.vals.push(vi < 0 ? 1 : r[vi]); groups.set(k, g); }
    let out = [...groups.values()].map(g => { const n = g.vals.map(num).filter(x => !isNaN(x)); const v = o.agg === 'count' ? g.vals.length : o.agg === 'distinct' ? new Set(g.vals).size : o.agg === 'sum' ? n.reduce((a, x) => a + x, 0) : o.agg === 'avg' ? n.reduce((a, x) => a + x, 0) / (n.length || 1) : o.agg === 'min' ? Math.min(...n) : Math.max(...n); return [...g.key, v]; });
    if (o.sort) out.sort((a, c) => c[c.length - 1] - a[a.length - 1]);
    const head = [...gs.map(i => h[i]), `${o.agg} of ${vi < 0 ? 'rows' : h[vi]}`], csv = U.toCSV([head, ...out]);
    return { html: U.table(head, out.map(r => r.map((c, i) => i === r.length - 1 ? fmt(c, 2) : c))) + `<div class="note">${out.length} groups</div>`, copy: csv, download: { name: 'pivot.csv', data: csv, mime: 'text/csv' } };
  } });
T({ name: 'Frequency Table Generator', desc: 'Count how often each value appears in a list or column', icon: 'table', pop: 33, html: true, sample: 'red\nblue\nred\ngreen\nblue\nred',
  options: [{ id: 'csv', label: 'Input is CSV', type: 'check' }, { id: 'c', label: 'Column (CSV)', type: 'text', value: '1' }, { id: 'ci', label: 'Ignore case', type: 'check', value: true }],
  run(s, o) { let vals; if (o.csv) { const rows = parse(s), k = colIdx(rows[0], o.c); vals = rows.slice(1).map(r => r[k] ?? ''); } else vals = s.split(/\r?\n/); vals = vals.map(v => v.trim()).filter(Boolean).map(v => o.ci ? v.toLowerCase() : v); const m = new Map(); vals.forEach(v => m.set(v, (m.get(v) || 0) + 1)); const rows = [...m].sort((a, b) => b[1] - a[1]); const csv = U.toCSV([['value', 'count', 'percent'], ...rows.map(([v, n]) => [v, n, (n / vals.length * 100).toFixed(1)])]); return { html: U.table(['Value', 'Count', '%', ''], rows.map(([v, n]) => [v, n, (n / vals.length * 100).toFixed(1) + '%', '█'.repeat(Math.max(1, Math.round(n / rows[0][1] * 20)))])) + `<div class="note">${vals.length} values · ${rows.length} distinct</div>`, copy: csv, download: { name: 'frequency.csv', data: csv, mime: 'text/csv' } }; } });
T({ name: 'CSV Join (VLOOKUP)', desc: 'Join two CSV tables on a shared column', icon: 'table', pop: 17, sample: 'id,name\n1,Asha\n2,Ben\n3,Chen', filename: 'joined.csv', inLabel: 'TABLE A',
  options: [{ id: 'b', label: 'Table B (CSV)', type: 'textarea', value: 'id,city\n1,Pune\n3,Shanghai\n4,Oslo', full: true, rows: 4 }, { id: 'ka', label: 'Key column in A', type: 'text', value: 'id' }, { id: 'kb', label: 'Key column in B', type: 'text', value: 'id' }, { id: 'how', label: 'Join type', type: 'select', value: 'left', options: [['left', 'Left (all of A)'], ['inner', 'Inner (matches only)'], ['outer', 'Full outer']] }],
  run(s, o) { const A = parse(s), B = parse(o.b), ia = colIdx(A[0], o.ka), ib = colIdx(B[0], o.kb), bh = B[0].filter((_, i) => i !== ib), map = new Map(); B.slice(1).forEach(r => map.set(r[ib], r.filter((_, i) => i !== ib))); const used = new Set(), out = [[...A[0], ...bh]]; for (const r of A.slice(1)) { const m = map.get(r[ia]); if (m) used.add(r[ia]); if (m || o.how !== 'inner') out.push([...r, ...(m || bh.map(() => ''))]); } if (o.how === 'outer') for (const [k, m] of map) if (!used.has(k)) out.push([...A[0].map((_, i) => i === ia ? k : ''), ...m]); return { out: U.toCSV(out), note: `${out.length - 1} rows · ${used.size} matched` }; } });

/* ---------- Excel ---------- */
const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function xlsxBlob(sheets) {
  const enc = U.enc, files = [];
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  files.push({ name: '[Content_Types].xml', data: enc(ct) });
  files.push({ name: '_rels/.rels', data: enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') });
  files.push({ name: 'xl/workbook.xml', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name.slice(0, 31).replace(/[\\/?*[\]:]/g, '_'))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`) });
  files.push({ name: 'xl/_rels/workbook.xml.rels', data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) });
  files.push({ name: 'xl/styles.xml', data: enc('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>') });
  sheets.forEach((s, si) => {
    const rows = s.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = colName(ci) + (ri + 1), st = s.bold && ri === 0 ? ' s="1"' : ''; if (v === '' || v == null) return ''; return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : typeof v === 'boolean' ? `<c r="${ref}" t="b"${st}><v>${v ? 1 : 0}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`; }).join('')}</row>`).join('');
    files.push({ name: `xl/worksheets/sheet${si + 1}.xml`, data: enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${s.bold ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ''}<sheetData>${rows}</sheetData></worksheet>`) });
  });
  return new Blob([U.zip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
TB.xlsxBlob = xlsxBlob;
async function readXlsx(bytes) {
  const z = await TB.office.unzip(bytes), wb = await z.xml('xl/workbook.xml'); if (!wb) throw new Error('This is not an Excel .xlsx file. (Old .xls files must be re-saved as .xlsx.)');
  const rl = {}; const rd = await z.xml('xl/_rels/workbook.xml.rels'); if (rd) for (const r of rd.getElementsByTagName('Relationship')) rl[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/');
  const ss = []; const sd = await z.xml('xl/sharedStrings.xml'); if (sd) for (const si of sd.getElementsByTagNameNS('*', 'si')) ss.push([...si.getElementsByTagNameNS('*', 't')].map(t => t.textContent).join(''));
  const dateStyles = new Set(); const st = await z.xml('xl/styles.xml');
  if (st) { const custom = {}; for (const n of st.getElementsByTagNameNS('*', 'numFmt')) custom[n.getAttribute('numFmtId')] = n.getAttribute('formatCode'); const xfs = st.getElementsByTagNameNS('*', 'cellXfs')[0]; if (xfs) [...xfs.children].forEach((x, i) => { const id = +x.getAttribute('numFmtId'); if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (custom[id] && /[dmyhs]/i.test(custom[id].replace(/"[^"]*"|\[[^\]]*\]/g, '')))) dateStyles.add(i); }); }
  const sheets = [];
  for (const s of wb.getElementsByTagNameNS('*', 'sheet')) {
    const id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), x = await z.xml(rl[id]); if (!x) continue;
    const rows = [];
    for (const r of x.getElementsByTagNameNS('*', 'row')) {
      const ri = +r.getAttribute('r') - 1 || rows.length, row = rows[ri] = rows[ri] || [];
      let auto = 0;
      for (const c of r.getElementsByTagNameNS('*', 'c')) {
        const ref = c.getAttribute('r'), ci = ref ? ref.replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : auto; auto = ci + 1;
        const t = c.getAttribute('t'), v = c.getElementsByTagNameNS('*', 'v')[0]?.textContent, sIdx = +(c.getAttribute('s') || 0);
        let val = '';
        if (t === 's') val = ss[+v] ?? ''; else if (t === 'inlineStr') val = [...c.getElementsByTagNameNS('*', 't')].map(e => e.textContent).join(''); else if (t === 'b') val = v === '1'; else if (t === 'str' || t === 'e') val = v ?? ''; else if (v != null) { val = +v; if (dateStyles.has(sIdx)) { const d = new Date(Math.round((val - 25569) * 864e5)); val = val % 1 ? d.toISOString().replace('T', ' ').slice(0, 19) : d.toISOString().slice(0, 10); } }
        row[ci] = val;
      }
    }
    const w = Math.max(0, ...rows.filter(Boolean).map(r => r.length));
    sheets.push({ name: s.getAttribute('name'), rows: Array.from(rows, r => Array.from({ length: w }, (_, i) => (r || [])[i] ?? '')) });
  }
  return sheets;
}
TB.readXlsx = readXlsx;
function excelReader(name, desc, pop, mode) {
  T({ name, desc, icon: 'table', pop, tags: ['DATA', 'EXCEL'],
    render(el) {
      el.innerHTML = `<div id="xIn"></div><div class="opts" style="margin-top:14px"><label class="field"><span>SHEET</span><select class="inp" id="xS"></select></label>${mode === 'json' ? '<label class="check"><input type="checkbox" id="xH" checked>First row is a header</label>' : ''}<button class="btn primary" id="xDl" disabled>Download ${mode === 'json' ? 'JSON' : 'CSV'}</button><button class="btn" id="xAll" disabled>All sheets (.zip)</button><button class="btn sm" id="xCp" disabled>Copy</button></div><div class="note" id="xN"></div><div id="xT"></div>`;
      const $ = s => el.querySelector(s); let sheets = [], file = null;
      const conv = sh => mode === 'json' ? JSON.stringify($('#xH').checked ? sh.rows.slice(1).map(r => Object.fromEntries(sh.rows[0].map((h, i) => [h || `column${i + 1}`, r[i]]))) : sh.rows, null, 2) : U.toCSV(sh.rows);
      const show = () => { const sh = sheets[+$('#xS').value]; if (!sh) return; $('#xT').innerHTML = sh.rows.length ? table(sh.rows[0].map(String), sh.rows.slice(1), 200) : '<div class="note">This sheet is empty.</div>'; $('#xN').textContent = `${sh.rows.length} rows × ${sh.rows[0]?.length || 0} columns`; };
      TB.pdf.dropZone($('#xIn'), { accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', label: 'Drop an Excel file (.xlsx) here or click to choose', onFiles: async fs => { file = fs[0]; try { sheets = await readXlsx(await U.readFile(file, 'buffer')); $('#xIn .drop').firstChild.textContent = `${file.name} · ${sheets.length} sheet${sheets.length === 1 ? '' : 's'} (click to change)`; $('#xS').innerHTML = sheets.map((s, i) => `<option value="${i}">${U.esc(s.name)}</option>`).join(''); ['#xDl', '#xAll', '#xCp'].forEach(s => $(s).disabled = false); show(); } catch (e) { $('#xN').className = 'note err'; $('#xN').textContent = e.message; } } });
      $('#xS').onchange = show; if ($('#xH')) $('#xH').onchange = show;
      const ext = mode === 'json' ? 'json' : 'csv', base = () => file.name.replace(/\.[^.]+$/, '');
      $('#xDl').onclick = () => { const sh = sheets[+$('#xS').value]; U.download(`${base()}-${sh.name}.${ext}`, conv(sh), mode === 'json' ? 'application/json' : 'text/csv'); };
      $('#xAll').onclick = () => U.download(base() + `-${ext}.zip`, U.zip(sheets.map(sh => ({ name: `${sh.name.replace(/[\\/:*?"<>|]/g, '_')}.${ext}`, data: U.enc(conv(sh)) }))));
      $('#xCp').onclick = () => U.copy(conv(sheets[+$('#xS').value]));
    } });
}
excelReader('Excel to CSV', 'Convert .xlsx sheets to CSV files', 3, 'csv');
excelReader('Excel to JSON', 'Convert .xlsx sheets to JSON', 5, 'json');
T({ name: 'CSV to Excel', desc: 'Make a real .xlsx spreadsheet from CSV', pop: 4, sample: CSV_SAMPLE, file: true, accept: '.csv,.tsv,.txt', tags: ['DATA', 'EXCEL'],
  options: [HEAD, DELIM, { id: 'types', label: 'Store numbers as numbers', type: 'check', value: true }, { id: 'sheet', label: 'Sheet name', type: 'text', value: 'Sheet1' }],
  run(s, o) { const rows = parse(s, o).map((r, i) => o.types && !(o.head && i === 0) ? r.map(typed) : r); return { out: `${rows.length} rows × ${Math.max(...rows.map(r => r.length))} columns ready.\nClick Download to save the .xlsx file.`, download: { name: 'spreadsheet.xlsx', data: xlsxBlob([{ name: o.sheet || 'Sheet1', rows, bold: o.head }]) } }; } });
T({ name: 'JSON to Excel', desc: 'Make an .xlsx spreadsheet from a JSON array', pop: 6, tags: ['DATA', 'EXCEL'], sample: '[{"name":"Asha","sales":1200},{"name":"Ben","sales":950}]', file: true, accept: '.json',
  run(s) { const rows = jsonRows(s), h = jsonHead(rows); return { out: `${rows.length} rows × ${h.length} columns ready.\nClick Download to save the .xlsx file.`, download: { name: 'data.xlsx', data: xlsxBlob([{ name: 'Sheet1', rows: [h, ...rows.map(r => h.map(k => r[k] ?? ''))], bold: true }]) } }; } });

/* custom: viewer, merge, chart */
T({ name: 'CSV Viewer', desc: 'Open a CSV file as a searchable, sortable table', icon: 'table', pop: 9,
  render(el) {
    el.innerHTML = `<div id="vIn"></div><div class="opts" style="margin-top:14px"><label class="field wide"><span>SEARCH</span><input class="inp" id="vQ" placeholder="Filter rows"></label><label class="check"><input type="checkbox" id="vH" checked>Header row</label><span class="note" id="vN" style="margin:0"></span></div><div class="pane-h"><span>OR PASTE CSV</span></div><textarea class="io" id="vX" style="min-height:90px" spellcheck="false">${U.esc(CSV_SAMPLE)}</textarea><div id="vT" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let sortK = -1, desc = false;
    const draw = () => { let rows; try { rows = U.csv($('#vX').value); } catch { rows = []; } if (!rows.length) { $('#vT').innerHTML = ''; return; } const { h, b } = split(rows, $('#vH').checked), q = $('#vQ').value.toLowerCase(); let f = q ? b.filter(r => r.join(' ').toLowerCase().includes(q)) : [...b]; if (sortK >= 0) { const col = new Intl.Collator(undefined, { numeric: true }); f.sort((x, y) => (desc ? -1 : 1) * col.compare(x[sortK] ?? '', y[sortK] ?? '')); }
      $('#vT').innerHTML = `<div class="tbl-wrap" style="max-height:65vh"><table class="tbl"><thead><tr>${h.map((x, i) => `<th data-k="${i}" style="cursor:pointer">${U.esc(x)}${i === sortK ? (desc ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>${f.slice(0, 2000).map(r => `<tr>${h.map((_, i) => `<td>${U.esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; $('#vN').textContent = `${f.length} of ${b.length} rows · ${h.length} columns${f.length > 2000 ? ' · showing first 2000' : ''}`; };
    TB.pdf.dropZone($('#vIn'), { accept: '.csv,.tsv,.txt', label: 'Drop a CSV / TSV file here or click to choose', onFiles: async fs => { $('#vX').value = await U.readFile(fs[0]); $('#vIn .drop').firstChild.textContent = fs[0].name + ' (click to change)'; sortK = -1; draw(); } });
    $('#vT').onclick = e => { const th = e.target.closest('th[data-k]'); if (!th) return; const k = +th.dataset.k; desc = sortK === k ? !desc : false; sortK = k; draw(); };
    ['#vQ', '#vX'].forEach(s => $(s).addEventListener('input', draw)); $('#vH').onchange = draw; draw();
  } });
T({ name: 'CSV Merger', desc: 'Combine several CSV files into one (matching columns by name)', icon: 'table', pop: 19,
  render(el) {
    el.innerHTML = `<div id="mIn"></div><div class="opts" style="margin-top:14px"><label class="check"><input type="checkbox" id="mSrc">Add a "source file" column</label><button class="btn primary" id="mDl" disabled>Download merged CSV</button><span class="note" id="mN" style="margin:0"></span></div><div id="mT"></div>`;
    const $ = s => el.querySelector(s); let files = [], out = '';
    const build = () => { if (!files.length) return; const head = []; files.forEach(f => f.rows[0].forEach(h => { if (!head.includes(h)) head.push(h); })); const H = $('#mSrc').checked ? [...head, 'source_file'] : head; const rows = [H]; files.forEach(f => f.rows.slice(1).forEach(r => { const o = head.map(h => r[f.rows[0].indexOf(h)] ?? ''); if ($('#mSrc').checked) o.push(f.name); rows.push(o); })); out = U.toCSV(rows); $('#mT').innerHTML = table(H, rows.slice(1), 100); $('#mN').textContent = `${files.length} files → ${rows.length - 1} rows × ${H.length} columns`; $('#mDl').disabled = false; };
    TB.pdf.dropZone($('#mIn'), { multiple: true, accept: '.csv,.tsv,.txt', label: 'Drop several CSV files here or click to choose', onFiles: async fs => { for (const f of fs) { const rows = U.csv(await U.readFile(f)); if (rows.length) files.push({ name: f.name, rows }); } $('#mIn .drop').firstChild.textContent = files.map(f => f.name).join(', ') + ' (click to add more)'; build(); } });
    $('#mSrc').onchange = build; $('#mDl').onclick = () => U.download('merged.csv', out, 'text/csv');
  } });

const PAL = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f', '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac'];
function drawChart(cv, rows, o) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d'), dark = o.theme === 'dark', ink = dark ? '#e8e8ee' : '#222', grid = dark ? '#ffffff22' : '#00000018';
  x.fillStyle = dark ? '#16161c' : '#ffffff'; x.fillRect(0, 0, W, H);
  const head = rows[0], labels = rows.slice(1).map(r => r[0]), series = head.slice(1).map((name, si) => ({ name, vals: rows.slice(1).map(r => num(r[si + 1]) || 0), col: PAL[si % PAL.length] }));
  if (!series.length || !labels.length) throw new Error('Need a label column and at least one number column');
  x.fillStyle = ink; x.font = '700 28px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(o.title || '', W / 2, 46);
  if (o.type === 'pie' || o.type === 'doughnut') {
    const vals = series[0].vals, tot = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1, cx = W * 0.38, cy = H / 2 + 20, R = Math.min(W * 0.3, H * 0.36); let a = -Math.PI / 2;
    vals.forEach((v, i) => { const s = Math.max(0, v) / tot * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a, a + s); x.closePath(); x.fillStyle = PAL[i % PAL.length]; x.fill(); x.strokeStyle = dark ? '#16161c' : '#fff'; x.lineWidth = 3; x.stroke(); a += s; });
    if (o.type === 'doughnut') { x.beginPath(); x.arc(cx, cy, R * 0.55, 0, Math.PI * 2); x.fillStyle = dark ? '#16161c' : '#fff'; x.fill(); }
    x.textAlign = 'left'; x.font = '500 20px Inter, Arial, sans-serif'; labels.forEach((l, i) => { const y = cy - labels.length * 15 + i * 30; x.fillStyle = PAL[i % PAL.length]; x.fillRect(W * 0.72, y - 14, 18, 18); x.fillStyle = ink; x.fillText(`${l}  ${(Math.max(0, vals[i]) / tot * 100).toFixed(1)}%`, W * 0.72 + 28, y); });
    return;
  }
  const horiz = o.type === 'hbar', L = horiz ? 160 : 90, R0 = 40, T0 = 80, B = 90, pw = W - L - R0, ph = H - T0 - B, all = series.flatMap(s => s.vals), lo = Math.min(0, ...all), hi = Math.max(0, ...all) || 1;
  const step = (() => { const raw = (hi - lo) / 5, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw); })(), top = Math.ceil(hi / step) * step, bot = Math.floor(lo / step) * step;
  const V = v => (v - bot) / (top - bot);
  x.font = '500 17px Inter, Arial, sans-serif'; x.strokeStyle = grid; x.lineWidth = 1; x.fillStyle = ink;
  for (let t = bot; t <= top + 1e-9; t += step) { const f = V(t); x.beginPath(); if (horiz) { const X = L + f * pw; x.moveTo(X, T0); x.lineTo(X, T0 + ph); x.stroke(); x.textAlign = 'center'; x.fillText(fmt(t, 2), X, T0 + ph + 26); } else { const Y = T0 + ph - f * ph; x.moveTo(L, Y); x.lineTo(L + pw, Y); x.stroke(); x.textAlign = 'right'; x.fillText(fmt(t, 2), L - 10, Y + 6); } }
  const n = labels.length, band = (horiz ? ph : pw) / n;
  labels.forEach((l, i) => { x.fillStyle = ink; if (horiz) { x.textAlign = 'right'; x.fillText(String(l).slice(0, 18), L - 10, T0 + band * (i + 0.5) + 6); } else { x.save(); x.translate(L + band * (i + 0.5), T0 + ph + 24); if (n > 8) { x.rotate(-Math.PI / 5); x.textAlign = 'right'; } else x.textAlign = 'center'; x.fillText(String(l).slice(0, 16), 0, 0); x.restore(); } });
  if (o.type === 'bar' || horiz) { const bw = band * 0.75 / series.length; series.forEach((s, si) => s.vals.forEach((v, i) => { x.fillStyle = s.col; const a = V(Math.min(0, v) > bot ? 0 : bot), b0 = V(0), b = V(v); if (horiz) { const y = T0 + band * i + band * 0.125 + bw * si; x.fillRect(L + Math.min(b0, b) * pw, y, Math.abs(b - b0) * pw, bw - 2); } else { const X = L + band * i + band * 0.125 + bw * si; x.fillRect(X, T0 + ph - Math.max(b0, b) * ph, bw - 2, Math.abs(b - b0) * ph); } void a; })); }
  else series.forEach(s => { x.beginPath(); s.vals.forEach((v, i) => { const X = L + band * (i + 0.5), Y = T0 + ph - V(v) * ph; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); if (o.type === 'area') { x.lineTo(L + band * (n - 0.5), T0 + ph - V(Math.max(0, bot)) * ph); x.lineTo(L + band * 0.5, T0 + ph - V(Math.max(0, bot)) * ph); x.closePath(); x.globalAlpha = 0.25; x.fillStyle = s.col; x.fill(); x.globalAlpha = 1; x.beginPath(); s.vals.forEach((v, i) => { const X = L + band * (i + 0.5), Y = T0 + ph - V(v) * ph; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); } x.strokeStyle = s.col; x.lineWidth = 4; x.stroke(); s.vals.forEach((v, i) => { x.beginPath(); x.arc(L + band * (i + 0.5), T0 + ph - V(v) * ph, 5, 0, Math.PI * 2); x.fillStyle = s.col; x.fill(); }); });
  if (series.length > 1) { x.font = '600 17px Inter, Arial, sans-serif'; let lx = L; series.forEach(s => { x.fillStyle = s.col; x.fillRect(lx, H - 30, 16, 16); x.fillStyle = ink; x.textAlign = 'left'; x.fillText(s.name, lx + 22, H - 16); lx += x.measureText(s.name).width + 50; }); }
}
T({ name: 'Chart Maker', desc: 'Make bar, line, area and pie charts from CSV and save as PNG', icon: 'table', pop: 3, tags: ['DATA', 'CHART'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>CHART</span><select class="inp" id="chT"><option value="bar">Bar</option><option value="hbar">Horizontal bar</option><option value="line">Line</option><option value="area">Area</option><option value="pie">Pie</option><option value="doughnut">Doughnut</option></select></label><label class="field wide"><span>TITLE</span><input class="inp" id="chTi" value="Monthly sales"></label><label class="field"><span>THEME</span><select class="inp" id="chTh"><option value="light">Light</option><option value="dark">Dark</option></select></label><label class="field"><span>SIZE</span><select class="inp" id="chS"><option value="1200x700">1200×700</option><option value="1600x900">1600×900</option><option value="1080x1080">1080×1080</option></select></label><button class="btn primary" id="chDl">Download PNG</button></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>DATA (first column = labels, others = series)</span></div><textarea class="io" id="chX" spellcheck="false">month,2025,2026\nJan,120,140\nFeb,150,165\nMar,170,190\nApr,160,210\nMay,190,230</textarea><div class="note" id="chN"></div></div><div class="pane"><canvas id="chC" style="width:100%;border:var(--bw) solid var(--line-mid);border-radius:var(--r-lg)"></canvas></div></div>`;
    const $ = s => el.querySelector(s);
    const draw = () => { const [w, h] = $('#chS').value.split('x').map(Number), cv = $('#chC'); cv.width = w; cv.height = h; try { drawChart(cv, U.csv($('#chX').value), { type: $('#chT').value, title: $('#chTi').value, theme: $('#chTh').value }); $('#chN').textContent = ''; } catch (e) { $('#chN').className = 'note err'; $('#chN').textContent = e.message; } };
    el.querySelectorAll('input,select,textarea').forEach(f => f.addEventListener('input', draw));
    $('#chDl').onclick = async () => U.download((TB.slugify($('#chTi').value) || 'chart') + '.png', await U.canvasBlob($('#chC')));
    draw();
  } });

/* ---------- data units ---------- */
T({ name: 'Data Storage Converter', desc: 'Convert bytes, KB, MB, GB, TB (decimal and binary)', icon: 'db', pop: 21, noInput: true, html: true, rerun: 'Convert',
  options: [{ id: 'v', label: 'Value', type: 'number', value: 1.5, step: 'any' }, { id: 'u', label: 'Unit', type: 'select', value: 'GB', options: ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'PB', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'] }],
  run(_, o) { const F = { bit: 1 / 8, B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4, PiB: 1024 ** 5 }, b = o.v * F[o.u]; return { html: U.kv(Object.keys(F).map(k => [k, fmt(b / F[k], 6)])) + '<div class="note">KB/MB/GB use 1000 (how drives are sold); KiB/MiB/GiB use 1024 (how many operating systems count).</div>' }; } });
T({ name: 'Download Time Calculator', desc: 'How long a file takes at a given internet speed', icon: 'db', pop: 34, noInput: true, html: true, rerun: 'Calculate',
  options: [{ id: 's', label: 'File size', type: 'number', value: 4, step: 'any' }, { id: 'su', label: 'Unit', type: 'select', value: 'GB', options: ['MB', 'GB', 'TB'] }, { id: 'v', label: 'Speed', type: 'number', value: 100, step: 'any' }, { id: 'vu', label: 'Speed unit', type: 'select', value: 'Mbps', options: ['Kbps', 'Mbps', 'Gbps', 'MB/s'] }, { id: 'eff', label: 'Real-world efficiency %', type: 'number', value: 90, min: 1, max: 100 }],
  run(_, o) { const bits = o.s * { MB: 1e6, GB: 1e9, TB: 1e12 }[o.su] * 8, bps = o.v * { Kbps: 1e3, Mbps: 1e6, Gbps: 1e9, 'MB/s': 8e6 }[o.vu] * o.eff / 100; if (!(bps > 0)) throw new Error('Enter a speed'); const t = bits / bps, d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = Math.round(t % 60); return { html: `<div class="big-out">${[d && d + 'd', (d || h) && h + 'h', (d || h || m) && m + 'm', s + 's'].filter(Boolean).join(' ')}</div>` + U.kv([['Total seconds', fmt(t, 1)], ['Effective speed', fmt(bps / 1e6, 2) + ' Mbps (' + fmt(bps / 8e6, 2) + ' MB/s)']]) }; } });
})();
