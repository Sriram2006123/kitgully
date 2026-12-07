/* JSON, YAML, XML, SQL, HTML/CSS formatters, mock data. */
'use strict';
(function () {
const isObj = U.isObj;
const SAMPLE_JSON = '{"store":{"name":"Corner Books","open":true,"rating":4.7,"tags":["books","coffee"],"book":[{"title":"Dune","author":"Frank Herbert","price":9.99,"isbn":null},{"title":"Emma","author":"Jane Austen","price":5.5}],"address":{"city":"Pune","zip":"411001"}}}';
const indentOpt = (v = '2') => ({ id: 'indent', label: 'Indent', type: 'select', options: [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab'], ['0', 'Minified']], value: v });
const indentOf = o => o.indent === 'tab' ? '\t' : Number(o.indent);
const sortKeys = (v, desc) => Array.isArray(v) ? v.map(x => sortKeys(x, desc)) : isObj(v) ? Object.keys(v).sort((a, b) => desc ? b.localeCompare(a) : a.localeCompare(b)).reduce((o, k) => (o[k] = sortKeys(v[k], desc), o), {}) : v;

/* ---------- JSON ---------- */
TB.add({ name: 'JSON Formatter', desc: 'Beautify or minify JSON with your choice of indentation', tags: ['JSON'], icon: 'braces', pop: 1, file: true, accept: '.json,application/json,text/plain',
  options: [indentOpt(), { id: 'sort', label: 'Sort keys', type: 'check' }], sample: SAMPLE_JSON, filename: 'formatted.json',
  run(s, o) { if (!s.trim()) return ''; let v = U.jsonParse(s); if (o.sort) v = sortKeys(v); return JSON.stringify(v, null, indentOf(o)); } });
TB.add({ name: 'JSON Validator', desc: 'Find syntax errors with the exact line and column', tags: ['JSON'], icon: 'braces', pop: 10, html: true, file: true,
  sample: '{\n  "name": "KitGully",\n  "version": 2,\n  "tags": ["fast", "local",]\n}',
  run(s) {
    if (!s.trim()) return { html: '<div class="note">Paste JSON to validate.</div>' };
    try {
      const v = U.jsonParse(s);
      let nodes = 0, depth = 0; const walk = (x, d) => { nodes++; depth = Math.max(depth, d); if (x && typeof x === 'object') Object.values(x).forEach(y => walk(y, d + 1)); }; walk(v, 1);
      return { html: `<div class="big-out ok-txt">✓ Valid JSON</div>` + U.kv([['Top-level type', Array.isArray(v) ? `array (${v.length} items)` : v === null ? 'null' : typeof v === 'object' ? `object (${Object.keys(v).length} keys)` : typeof v], ['Total values', nodes], ['Max depth', depth], ['Size', U.fmtBytes(U.enc(s).length)], ['Minified size', U.fmtBytes(U.enc(JSON.stringify(v)).length)]]) };
    } catch (e) {
      let ctx = '';
      if (e.line) { const ls = s.split('\n'); const from = Math.max(0, e.line - 3); ctx = '<pre class="io" style="min-height:0;margin-top:12px;white-space:pre">' + ls.slice(from, e.line).map((l, k) => `<span style="color:var(--ink-4)">${String(from + k + 1).padStart(4)} │ </span>${U.esc(l)}`).join('\n') + `\n<span class="err">       ${' '.repeat(Math.max(0, e.col - 1))}^</span></pre>`; }
      return { html: `<div class="big-out err">✗ Invalid JSON</div><p class="err" style="margin-top:8px">${U.esc(e.message)}</p>${ctx}` };
    }
  } });
TB.add({ name: 'JSON Minifier', desc: 'Remove whitespace and see how many bytes you save', tags: ['JSON'], icon: 'braces', pop: 28, file: true, sample: () => JSON.stringify(JSON.parse(SAMPLE_JSON), null, 2), filename: 'min.json',
  run(s) { if (!s.trim()) return ''; const r = JSON.stringify(U.jsonParse(s)); const a = U.enc(s).length, b = U.enc(r).length; return { out: r, note: `${U.fmtBytes(a)} → ${U.fmtBytes(b)} (saved ${a ? Math.round((1 - b / a) * 100) : 0}%)` }; } });
TB.add({ name: 'JSON Sort Keys', desc: 'Alphabetize object keys at every level', tags: ['JSON'], icon: 'braces', pop: 55, options: [indentOpt(), { id: 'desc', label: 'Z → A', type: 'check' }], sample: '{"zeta":1,"alpha":{"b":2,"a":1},"mid":[{"y":1,"x":2}]}',
  run: (s, o) => s.trim() ? JSON.stringify(sortKeys(U.jsonParse(s), o.desc), null, indentOf(o)) : '' });

const flatten = (v, sep, brackets, pre = '', out = {}) => {
  if (Array.isArray(v) || isObj(v)) {
    const entries = Array.isArray(v) ? v.map((x, i) => [i, x]) : Object.entries(v);
    if (!entries.length && pre) out[pre] = Array.isArray(v) ? [] : {};
    entries.forEach(([k, x]) => { const key = Array.isArray(v) && brackets ? `${pre}[${k}]` : pre ? pre + sep + k : String(k); flatten(x, sep, brackets, key, out); });
  } else out[pre] = v;
  return out;
};
const unflatten = (obj, sep) => {
  const root = {};
  for (const [path, val] of Object.entries(obj)) {
    const parts = path.replace(/\[(\d+)\]/g, sep + '$1').split(sep).filter(p => p !== '');
    let cur = root;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) { cur[p] = val; return; }
      if (cur[p] == null || typeof cur[p] !== 'object') cur[p] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[p];
    });
  }
  const fix = v => { if (isObj(v)) { const ks = Object.keys(v); if (ks.length && ks.every((k, i) => String(i) === k)) return ks.map(k => fix(v[k])); for (const k of ks) v[k] = fix(v[k]); } else if (Array.isArray(v)) return v.map(fix); return v; };
  return fix(root);
};
U.flatten = flatten;
TB.add({ name: 'JSON Flatten', desc: 'Nested objects to dot-path keys', tags: ['JSON'], icon: 'braces', pop: 58,
  options: [{ id: 'sep', label: 'Separator', value: '.', width: 60 }, { id: 'br', label: 'Arrays as [0]', type: 'check' }], sample: SAMPLE_JSON,
  run: (s, o) => s.trim() ? JSON.stringify(flatten(U.jsonParse(s), o.sep || '.', o.br), null, 2) : '' });
TB.add({ name: 'JSON Unflatten', desc: 'Dot-path keys back to nested JSON', tags: ['JSON'], icon: 'braces', pop: 77,
  options: [{ id: 'sep', label: 'Separator', value: '.', width: 60 }], sample: '{"user.name":"Ada","user.langs.0":"en","user.langs.1":"fr","user.address.city":"London","active":true}',
  run(s, o) { if (!s.trim()) return ''; const v = U.jsonParse(s); if (!isObj(v)) throw new Error('Input must be a flat JSON object'); return JSON.stringify(unflatten(v, o.sep || '.'), null, 2); } });
TB.add({ name: 'JSON Escape', desc: 'Turn text into a JSON string literal', tags: ['JSON'], icon: 'braces', pop: 85, options: [{ id: 'q', label: 'Include surrounding quotes', type: 'check', value: true }],
  sample: 'He said "hi"\nthen left\ttab', run: (s, o) => { const r = JSON.stringify(s); return o.q ? r : r.slice(1, -1); } });
TB.add({ name: 'JSON Unescape', desc: 'Turn a JSON string literal back into text', tags: ['JSON'], icon: 'braces', pop: 86,
  sample: '"He said \\"hi\\"\\nthen left\\ttab"', run(s) { s = s.trim(); if (!s) return ''; if (!s.startsWith('"')) s = '"' + s + '"'; const v = U.jsonParse(s); if (typeof v !== 'string') throw new Error('Input is not a JSON string'); return v; } });

/* JSONPath (subset: $, .k, ['k'], [n], [*], .., [a:b:c], [a,b], [?(@.x op v)]) */
function jsonPath(data, path) {
  path = path.trim(); if (!path.startsWith('$')) throw new Error('Path must start with $');
  let i = 1; const steps = [];
  while (i < path.length) {
    if (path.startsWith('..', i)) { i += 2; steps.push({ t: 'desc' }); if (path[i] === '[') continue; const m = path.slice(i).match(/^(\*|[\w$-]+)/); if (!m) throw new Error('Expected a name after ..'); steps.push(m[1] === '*' ? { t: 'all' } : { t: 'key', k: [m[1]] }); i += m[0].length; continue; }
    if (path[i] === '.') { const m = path.slice(i + 1).match(/^(\*|[\w$-]+)/); if (!m) throw new Error(`Expected a name at position ${i + 1}`); steps.push(m[1] === '*' ? { t: 'all' } : { t: 'key', k: [m[1]] }); i += 1 + m[0].length; continue; }
    if (path[i] === '[') {
      let depth = 0, j = i, q = null;
      for (; j < path.length; j++) { const c = path[j]; if (q) { if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; else if (c === '[') depth++; else if (c === ']' && --depth === 0) break; }
      const inner = path.slice(i + 1, j).trim(); i = j + 1;
      if (inner === '*') steps.push({ t: 'all' });
      else if (inner.startsWith('?')) steps.push({ t: 'filter', f: compileFilter(inner.replace(/^\?\s*\(?/, '').replace(/\)\s*$/, '')) });
      else if (/^-?\d*:-?\d*(:-?\d+)?$/.test(inner)) { const [a, b, c] = inner.split(':').map(x => x === '' || x == null ? null : +x); steps.push({ t: 'slice', a, b, c: c || 1 }); }
      else steps.push({ t: 'key', k: inner.split(',').map(x => x.trim()).map(x => /^['"]/.test(x) ? x.slice(1, -1) : /^-?\d+$/.test(x) ? +x : x) });
      continue;
    }
    throw new Error(`Unexpected “${path[i]}” at position ${i}`);
  }
  let nodes = [data];
  const kids = v => Array.isArray(v) ? v : isObj(v) ? Object.values(v) : [];
  const all = v => { const r = [v]; kids(v).forEach(k => r.push(...all(k))); return r; };
  for (const st of steps) {
    const next = [];
    for (const n of nodes) {
      if (st.t === 'desc') next.push(...all(n));
      else if (st.t === 'all') next.push(...kids(n));
      else if (st.t === 'key') st.k.forEach(k => { if (Array.isArray(n) && typeof k === 'number') { const v = n[k < 0 ? n.length + k : k]; if (v !== undefined) next.push(v); } else if (n && typeof n === 'object' && k in n) next.push(n[k]); });
      else if (st.t === 'slice' && Array.isArray(n)) { const L = n.length, norm = x => x < 0 ? Math.max(L + x, 0) : Math.min(x, L); const a = st.a == null ? 0 : norm(st.a), b = st.b == null ? L : norm(st.b); for (let k = a; k < b; k += st.c) next.push(n[k]); }
      else if (st.t === 'filter') kids(n).forEach(k => { try { if (st.f(k)) next.push(k); } catch {} });
    }
    nodes = next;
  }
  return nodes;
}
function compileFilter(expr) {
  const getPath = (obj, p) => { if (p === '@') return obj; let cur = obj; const parts = p.slice(1).match(/\.[\w$-]+|\[\d+\]|\['[^']*'\]|\["[^"]*"\]/g) || []; for (const s of parts) { if (cur == null) return undefined; const k = s[0] === '.' ? s.slice(1) : s.slice(1, -1).replace(/^['"]|['"]$/g, ''); cur = k === 'length' && (Array.isArray(cur) || typeof cur === 'string') ? cur.length : cur[k]; } return cur; };
  const lit = s => { s = s.trim(); if (/^\/.*\/[a-z]*$/.test(s)) { const m = s.match(/^\/(.*)\/([a-z]*)$/); return new RegExp(m[1], m[2]); } if (/^'.*'$/.test(s)) return s.slice(1, -1); try { return JSON.parse(s); } catch { return s; } };
  const cmp = part => {
    const m = part.trim().match(/^(@[\w.$\[\]'"-]*)\s*(==|!=|<=|>=|<|>|=~)?\s*(.*)$/);
    if (!m) throw new Error('Unsupported filter: ' + part);
    const [, p, op, rhs] = m; const v = op ? lit(rhs) : null;
    return x => { const a = getPath(x, p); switch (op) { case '==': return a === v; case '!=': return a !== v; case '<': return a < v; case '<=': return a <= v; case '>': return a > v; case '>=': return a >= v; case '=~': return v instanceof RegExp && v.test(String(a)); default: return a !== undefined && a !== null && a !== false; } };
  };
  const ors = expr.split('||').map(o => o.split('&&').map(cmp));
  return x => ors.some(ands => ands.every(f => f(x)));
}
TB.add({ name: 'JSONPath Tester', desc: 'Query JSON with paths like $.store.book[*].title and filters', tags: ['JSON'], icon: 'braces', pop: 48,
  options: [{ id: 'path', label: 'JSONPath', value: '$.store.book[?(@.price < 8)].title', wide: true }], sample: SAMPLE_JSON,
  run(s, o) { if (!s.trim()) return ''; const r = jsonPath(U.jsonParse(s), o.path); return { out: JSON.stringify(r, null, 2), note: `${r.length} result${r.length === 1 ? '' : 's'} · try $..author, $.store.book[0], $.store.book[-1:], $..*` }; } });

function jsonToTs(v, rootName, useType) {
  const out = [], names = new Set();
  const pascal = s => U.words(s).map(U.cap).join('') || 'Item';
  const name = base => { let n = pascal(base), k = n, i = 2; if (/^\d/.test(k)) k = n = 'T' + n; while (names.has(k)) k = n + i++; names.add(k); return k; };
  const singular = s => s.replace(/ies$/, 'y').replace(/(ss)$/, '$1').replace(/s$/, '') || s + 'Item';
  const typeOf = (x, hint) => {
    if (x === null) return 'null';
    if (Array.isArray(x)) {
      if (!x.length) return 'unknown[]';
      const objs = x.filter(isObj), set = new Set(x.filter(y => !isObj(y)).map(y => typeOf(y, hint)));
      if (objs.length) set.add(iface(objs, singular(hint)));
      const t = [...set]; return t.length === 1 && !t[0].includes('|') ? t[0] + '[]' : `(${t.join(' | ')})[]`;
    }
    if (isObj(x)) return iface([x], hint);
    return typeof x;
  };
  const iface = (objs, hint) => {
    const n = name(hint), keys = [...new Set(objs.flatMap(Object.keys))];
    const lines = keys.map(k => {
      const vals = objs.filter(o => k in o).map(o => o[k]);
      const set = new Set(vals.filter(x => !isObj(x)).map(x => typeOf(x, k)));
      const ov = vals.filter(isObj); if (ov.length) set.add(iface(ov, k));
      const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
      return `  ${key}${vals.length < objs.length ? '?' : ''}: ${[...set].join(' | ')};`;
    });
    out.push(useType ? `export type ${n} = {\n${lines.join('\n')}\n};` : `export interface ${n} {\n${lines.join('\n')}\n}`);
    return n;
  };
  const t = typeOf(v, rootName);
  if (!isObj(v)) out.push(`export type ${name(rootName + (Array.isArray(v) ? 'List' : ''))} = ${t};`);
  return out.reverse().join('\n\n');
}
U.jsonToTs = jsonToTs;
TB.add({ name: 'JSON to TypeScript', desc: 'Generate interfaces from a JSON sample', tags: ['JSON'], icon: 'braces', pop: 21, filename: 'types.ts',
  options: [{ id: 'root', label: 'Root name', value: 'Root', width: 120 }, { id: 'type', label: 'Use type aliases', type: 'check' }], sample: SAMPLE_JSON,
  run: (s, o) => s.trim() ? jsonToTs(U.jsonParse(s), o.root || 'Root', o.type) : '' });

function schemaOf(v) {
  if (v === null) return { type: 'null' };
  if (Array.isArray(v)) { const s = { type: 'array' }; if (v.length) s.items = mergeSchemas(v.map(schemaOf)); return s; }
  if (isObj(v)) { const props = {}; for (const k in v) props[k] = schemaOf(v[k]); return { type: 'object', properties: props, required: Object.keys(v) }; }
  if (typeof v === 'number') return { type: Number.isInteger(v) ? 'integer' : 'number' };
  if (typeof v === 'boolean') return { type: 'boolean' };
  const s = { type: 'string' };
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) s.format = 'date-time'; else if (/^\d{4}-\d{2}-\d{2}$/.test(v)) s.format = 'date';
  else if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) s.format = 'email'; else if (/^https?:\/\//.test(v)) s.format = 'uri';
  else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) s.format = 'uuid';
  return s;
}
function mergeSchemas(list) {
  const uniq = [...new Map(list.map(s => [JSON.stringify(s), s])).values()];
  if (uniq.length === 1) return uniq[0];
  if (uniq.every(s => s.type === 'object')) {
    const props = {}, req = uniq.map(s => new Set(s.required));
    uniq.forEach(s => { for (const k in s.properties) (props[k] = props[k] || []).push(s.properties[k]); });
    const merged = {}; for (const k in props) merged[k] = mergeSchemas(props[k]);
    return { type: 'object', properties: merged, required: Object.keys(merged).filter(k => req.every(r => r.has(k))) };
  }
  if (uniq.every(s => s.type === 'integer' || s.type === 'number')) return { type: 'number' };
  if (uniq.every(s => typeof s.type === 'string' && !['object', 'array'].includes(s.type))) return { type: [...new Set(uniq.map(s => s.type))] };
  return { anyOf: uniq };
}
TB.add({ name: 'JSON Schema Generator', desc: 'Infer a JSON Schema from sample data', tags: ['JSON'], icon: 'braces', pop: 49, filename: 'schema.json',
  options: [{ id: 'title', label: 'Title', value: 'Root', width: 120 }], sample: SAMPLE_JSON,
  run: (s, o) => s.trim() ? JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: o.title || undefined, ...schemaOf(U.jsonParse(s)) }, null, 2) : '' });

function jsonDiff(a, b, path = '$', out = []) {
  const same = JSON.stringify(a) === JSON.stringify(b);
  if (same) return out;
  if (isObj(a) && isObj(b)) {
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
      const p = /^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`;
      if (!(k in b)) out.push(['removed', p, a[k], undefined]); else if (!(k in a)) out.push(['added', p, undefined, b[k]]); else jsonDiff(a[k], b[k], p, out);
    });
  } else if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) { const p = `${path}[${i}]`; if (i >= b.length) out.push(['removed', p, a[i], undefined]); else if (i >= a.length) out.push(['added', p, undefined, b[i]]); else jsonDiff(a[i], b[i], p, out); }
  } else if (!(isObj(a) && isObj(b)) && JSON.stringify(sortKeys(a)) !== JSON.stringify(sortKeys(b))) out.push(['changed', path, a, b]);
  return out;
}
TB.add({ name: 'JSON Diff', desc: 'Compare two JSON documents, ignoring key order', tags: ['JSON'], icon: 'diff', pop: 50,
  render(el) {
    el.innerHTML = `<div class="panes"><div class="pane"><div class="pane-h"><span>ORIGINAL JSON</span></div><textarea class="io in short" id="ja" spellcheck="false">{"name":"Ada","age":36,"langs":["en","fr"],"address":{"city":"London"}}</textarea></div>
      <div class="pane"><div class="pane-h"><span>CHANGED JSON</span></div><textarea class="io in short" id="jb" spellcheck="false">{"age":37,"name":"Ada","langs":["en","de","it"],"address":{"city":"Paris","zip":"75001"}}</textarea></div></div>
      <div class="pane-h" style="margin-top:16px"><span>CHANGES</span><span class="note" id="js" style="margin:0"></span></div><div id="jo"></div>`;
    const $ = s => el.querySelector(s);
    const show = v => v === undefined ? '' : JSON.stringify(v);
    const upd = () => {
      let a, b;
      try { a = U.jsonParse($('#ja').value); } catch (e) { $('#js').innerHTML = `<span class="err">Original: ${U.esc(e.message)}</span>`; $('#jo').innerHTML = ''; return; }
      try { b = U.jsonParse($('#jb').value); } catch (e) { $('#js').innerHTML = `<span class="err">Changed: ${U.esc(e.message)}</span>`; $('#jo').innerHTML = ''; return; }
      const d = jsonDiff(a, b);
      $('#js').textContent = d.length ? `${d.length} difference${d.length === 1 ? '' : 's'}` : 'The documents are equivalent';
      $('#jo').innerHTML = d.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Change</th><th>Path</th><th>Old value</th><th>New value</th></tr></thead><tbody>' + d.map(([t, p, x, y]) => `<tr><td><span class="badge ${t === 'added' ? 'ok' : t === 'removed' ? 'bad' : 'warn'}">${t.toUpperCase()}</span></td><td class="m">${U.esc(p)}</td><td class="m">${U.esc(show(x))}</td><td class="m">${U.esc(show(y))}</td></tr>`).join('') + '</tbody></table></div>' : '';
    };
    el.addEventListener('input', upd); upd();
  } });

function treeHTML(v, key, path, depth, budget) {
  if (budget.n-- <= 0) return '<div class="leaf z">… (truncated)</div>';
  const k = key != null ? `<span class="k copyable" data-copy="${U.esc(path)}" title="${U.esc(path)}">${U.esc(typeof key === 'number' ? key : JSON.stringify(key))}</span>: ` : '';
  if (v && typeof v === 'object') {
    const arr = Array.isArray(v), entries = arr ? v.map((x, i) => [i, x]) : Object.entries(v);
    const summ = arr ? `[${v.length}]` : `{${entries.length}}`;
    if (!entries.length) return `<div class="leaf">${k}<span class="z">${arr ? '[]' : '{}'}</span></div>`;
    return `<details ${depth < 2 ? 'open' : ''}><summary>${k}<span class="z">${summ}</span></summary>${entries.map(([kk, x]) => treeHTML(x, kk, arr ? `${path}[${kk}]` : /^[A-Za-z_$][\w$]*$/.test(kk) ? `${path}.${kk}` : `${path}[${JSON.stringify(kk)}]`, depth + 1, budget)).join('')}</details>`;
  }
  const cls = typeof v === 'string' ? 's' : typeof v === 'number' ? 'n' : typeof v === 'boolean' ? 'b' : 'z';
  return `<div class="leaf">${k}<span class="${cls}">${U.esc(JSON.stringify(v))}</span></div>`;
}
U.treeHTML = v => `<div class="tree">${treeHTML(v, null, '$', 0, { n: 8000 })}</div>`;
TB.add({ name: 'JSON Viewer', desc: 'Collapsible tree view for large documents', tags: ['JSON'], icon: 'braces', pop: 37,
  render(el) {
    el.innerHTML = `<div class="panes"><div class="pane"><div class="pane-h"><span>JSON</span><div class="pane-acts"><label class="btn sm">Open file<input type="file" hidden accept=".json,application/json"></label></div></div><textarea class="io in" id="vi" spellcheck="false"></textarea></div>
      <div class="pane"><div class="pane-h"><span>TREE</span><div class="pane-acts"><button class="btn sm" id="vx">Expand all</button><button class="btn sm" id="vc">Collapse all</button></div></div><div class="io" id="vo" style="white-space:normal"></div><div class="note" id="vn">Click a key to copy its path.</div></div></div>`;
    const $ = s => el.querySelector(s);
    $('#vi').value = JSON.stringify(JSON.parse(SAMPLE_JSON), null, 2);
    const upd = () => { try { $('#vo').innerHTML = $('#vi').value.trim() ? U.treeHTML(U.jsonParse($('#vi').value)) : ''; $('#vn').className = 'note'; $('#vn').textContent = 'Click a key to copy its path.'; } catch (e) { $('#vn').className = 'note err'; $('#vn').textContent = e.message; } };
    $('#vi').oninput = upd;
    $('#vx').onclick = () => $('#vo').querySelectorAll('details').forEach(d => d.open = true);
    $('#vc').onclick = () => $('#vo').querySelectorAll('details').forEach((d, i) => d.open = i === 0);
    $('#vo').onclick = e => { const c = e.target.closest('[data-copy]'); if (c) { e.preventDefault(); U.copy(c.dataset.copy); } };
    el.querySelector('input[type=file]').onchange = async e => { const f = e.target.files[0]; if (f) { $('#vi').value = await U.readFile(f); upd(); } };
    upd();
  } });

const toXml = (v, tag = 'root', ind = '') => {
  const t = String(tag).replace(/[^\w.-]/g, '_').replace(/^(\d)/, '_$1');
  if (Array.isArray(v)) return v.map(x => toXml(x, tag === 'root' ? 'item' : tag, ind)).join('\n');
  if (isObj(v)) return `${ind}<${t}>\n${Object.entries(v).map(([k, x]) => toXml(x, k, ind + '  ')).join('\n')}\n${ind}</${t}>`;
  return v === null ? `${ind}<${t}/>` : `${ind}<${t}>${U.esc(String(v))}</${t}>`;
};
const toCsv = v => {
  const rows = Array.isArray(v) ? v : [v];
  const flat = rows.map(r => isObj(r) ? flatten(r, '.') : { value: r });
  const cols = [...new Set(flat.flatMap(Object.keys))];
  return U.toCSV([cols, ...flat.map(r => cols.map(c => r[c] === undefined ? '' : typeof r[c] === 'object' ? JSON.stringify(r[c]) : r[c]))]);
};
TB.add({ name: 'JSON Studio', desc: 'Format, validate, explore and convert JSON in one place', tags: ['JSON'], icon: 'braces', pop: 26,
  render(el) {
    const ACT = [['format', 'Format'], ['minify', 'Minify'], ['sort', 'Sort keys'], ['tree', 'Tree view'], ['yaml', '→ YAML'], ['csv', '→ CSV'], ['xml', '→ XML'], ['ts', '→ TypeScript'], ['schema', '→ JSON Schema']];
    el.innerHTML = `<div class="opts">${ACT.map(([k, l]) => `<button class="btn sm ${k === 'format' ? 'primary' : ''}" data-act="${k}">${l}</button>`).join('')}</div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>INPUT</span><div class="pane-acts"><label class="btn sm">Open file<input type="file" hidden></label><button class="btn sm" id="sclear">Clear</button></div></div><textarea class="io in" id="si" spellcheck="false"></textarea><div class="note" id="sv"></div></div>
      <div class="pane"><div class="pane-h"><span id="sl">OUTPUT</span><div class="pane-acts"><button class="btn sm" id="scopy">Copy</button><button class="btn sm" id="sdl">Download</button></div></div><textarea class="io out" id="so" readonly spellcheck="false"></textarea><div class="io" id="st" hidden style="white-space:normal"></div></div></div>`;
    const $ = s => el.querySelector(s);
    let act = 'format';
    const EXT = { format: 'json', minify: 'json', sort: 'json', yaml: 'yaml', csv: 'csv', xml: 'xml', ts: 'ts', schema: 'json', tree: 'json' };
    $('#si').value = SAMPLE_JSON;
    const upd = () => {
      el.querySelectorAll('[data-act]').forEach(b => b.classList.toggle('primary', b.dataset.act === act));
      $('#sl').textContent = ACT.find(a => a[0] === act)[1].replace('→ ', '').toUpperCase();
      let v;
      try { v = $('#si').value.trim() ? U.jsonParse($('#si').value) : undefined; $('#sv').className = 'note ok-txt'; $('#sv').textContent = v === undefined ? '' : '✓ Valid JSON · ' + U.fmtBytes(U.enc($('#si').value).length); }
      catch (e) { $('#sv').className = 'note err'; $('#sv').textContent = e.message; $('#so').value = ''; $('#st').innerHTML = ''; return; }
      $('#st').hidden = act !== 'tree'; $('#so').hidden = act === 'tree';
      if (v === undefined) { $('#so').value = ''; $('#st').innerHTML = ''; return; }
      const r = { format: () => JSON.stringify(v, null, 2), minify: () => JSON.stringify(v), sort: () => JSON.stringify(sortKeys(v), null, 2), yaml: () => U.yaml.stringify(v), csv: () => toCsv(v), xml: () => '<?xml version="1.0" encoding="UTF-8"?>\n' + toXml(Array.isArray(v) ? { item: v } : v), ts: () => jsonToTs(v, 'Root'), schema: () => JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...schemaOf(v) }, null, 2) };
      if (act === 'tree') $('#st').innerHTML = U.treeHTML(v); else $('#so').value = r[act]();
    };
    el.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { act = b.dataset.act; upd(); } const c = e.target.closest('#st [data-copy]'); if (c) { e.preventDefault(); U.copy(c.dataset.copy); } });
    $('#si').oninput = upd;
    $('#sclear').onclick = () => { $('#si').value = ''; upd(); };
    $('#scopy').onclick = () => U.copy(act === 'tree' ? $('#si').value : $('#so').value);
    $('#sdl').onclick = () => U.download('data.' + EXT[act], act === 'tree' ? $('#si').value : $('#so').value);
    el.querySelector('input[type=file]').onchange = async e => { const f = e.target.files[0]; if (f) { $('#si').value = await U.readFile(f); upd(); } };
    upd();
  } });

/* ---------- YAML / XML ---------- */
const SAMPLE_YAML = `# Service config\nname: kitgully\nversion: 2.1\nenabled: true\nports:\n  - 8080\n  - 8443\ndatabase:\n  host: localhost\n  user: admin\n  options: {pool: 10, ssl: false}\nmotd: |\n  Welcome!\n  Everything runs locally.\n`;
TB.add({ name: 'YAML Formatter', desc: 'Validate and tidy YAML', tags: ['YAML'], icon: 'doc', pop: 25, file: true, filename: 'formatted.yaml',
  options: [{ id: 'sort', label: 'Sort keys', type: 'check' }], sample: SAMPLE_YAML,
  run(s, o) { if (!s.trim()) return ''; let v = U.yaml.parse(s); if (o.sort) v = sortKeys(v); return { out: U.yaml.stringify(v), note: '✓ Valid YAML (comments are not preserved)' }; } });
TB.add({ name: 'YAML ⇄ JSON', desc: 'Convert between YAML and JSON in both directions', tags: ['YAML', 'JSON'], icon: 'braces', pop: 22, file: true,
  options: [{ id: 'dir', label: 'Direction', type: 'select', options: [['auto', 'Auto-detect'], ['y2j', 'YAML → JSON'], ['j2y', 'JSON → YAML']], value: 'auto' }, indentOpt()], sample: SAMPLE_YAML,
  run(s, o) {
    if (!s.trim()) return '';
    const j2y = o.dir === 'j2y' || (o.dir === 'auto' && /^\s*[\[{]/.test(s) && (() => { try { JSON.parse(s); return true; } catch { return false; } })());
    return j2y ? { out: U.yaml.stringify(U.jsonParse(s)), note: 'JSON → YAML' } : { out: JSON.stringify(U.yaml.parse(s), null, indentOf(o)), note: 'YAML → JSON' };
  } });

function xmlDoc(src) {
  const doc = new DOMParser().parseFromString(src, 'application/xml');
  const err = doc.getElementsByTagName('parsererror')[0];
  if (err) { const t = err.textContent.replace(/Below is a rendering of the page up to the first error\.?/i, '').replace(/This page contains the following errors:/i, ''); const m = t.match(/(?:error on )?line (\d+) at column (\d+):\s*([^\n]*)/i); throw new Error(m ? `Line ${m[1]}, column ${m[2]}: ${m[3]}` : t.replace(/\s+/g, ' ').slice(0, 200)); }
  return doc;
}
function xmlSerialize(src, ind) {
  const doc = xmlDoc(src), pretty = ind !== '';
  const decl = (src.match(/^\s*<\?xml[^?]*\?>/) || [])[0];
  const ea = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const et = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nl = pretty ? '\n' : '';
  const ser = (n, d) => {
    const pad = pretty ? ind.repeat(d) : '';
    switch (n.nodeType) {
      case 1: {
        const attrs = [...n.attributes].map(a => ` ${a.name}="${ea(a.value)}"`).join('');
        const kids = [...n.childNodes].filter(k => !(k.nodeType === 3 && !k.nodeValue.trim()));
        if (!kids.length) return `${pad}<${n.nodeName}${attrs}/>`;
        if (kids.length === 1 && kids[0].nodeType === 3) return `${pad}<${n.nodeName}${attrs}>${et(pretty ? kids[0].nodeValue.trim() : kids[0].nodeValue.replace(/\s+/g, ' ').trim())}</${n.nodeName}>`;
        return `${pad}<${n.nodeName}${attrs}>${nl}${kids.map(k => ser(k, d + 1)).join(nl)}${nl}${pad}</${n.nodeName}>`;
      }
      case 3: return pad + et(n.nodeValue.trim());
      case 4: return `${pad}<![CDATA[${n.nodeValue}]]>`;
      case 7: return `${pad}<?${n.target} ${n.data}?>`;
      case 8: return pretty ? `${pad}<!--${n.nodeValue}-->` : '';
      case 10: return `<!DOCTYPE ${n.name}${n.publicId ? ` PUBLIC "${n.publicId}" "${n.systemId}"` : n.systemId ? ` SYSTEM "${n.systemId}"` : ''}>`;
      default: return '';
    }
  };
  return (decl ? decl.trim() + nl : '') + [...doc.childNodes].map(n => ser(n, 0)).filter(Boolean).join(nl);
}
const SAMPLE_XML = '<?xml version="1.0" encoding="UTF-8"?><catalog><!-- spring list --><book id="b1" lang="en"><title>Dune</title><price currency="USD">9.99</price></book><book id="b2"><title>Emma &amp; Co</title><notes/></book></catalog>';
TB.add({ name: 'XML Formatter', desc: 'Pretty-print, minify and validate XML', tags: ['XML'], icon: 'code', pop: 35, file: true, filename: 'formatted.xml',
  options: [{ id: 'indent', label: 'Indent', type: 'select', options: [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab'], ['min', 'Minify']], value: '2' }], sample: SAMPLE_XML,
  run: (s, o) => s.trim() ? xmlSerialize(s, o.indent === 'min' ? '' : o.indent === 'tab' ? '\t' : ' '.repeat(+o.indent)) : '' });
TB.add({ name: 'XML Validator', desc: 'Check that XML is well-formed', tags: ['XML'], icon: 'code', pop: 71, html: true, file: true,
  sample: '<note>\n  <to>Ada</to>\n  <from>Charles</fro>\n</note>',
  run(s) {
    if (!s.trim()) return { html: '<div class="note">Paste XML to check.</div>' };
    try { const d = xmlDoc(s); const els = d.getElementsByTagName('*').length; return { html: `<div class="big-out ok-txt">✓ Well-formed XML</div>` + U.kv([['Root element', d.documentElement.nodeName], ['Elements', els], ['Attributes', [...d.getElementsByTagName('*')].reduce((n, e) => n + e.attributes.length, 0)]]) }; }
    catch (e) { return { html: `<div class="big-out err">✗ Not well-formed</div><p class="err" style="margin-top:8px">${U.esc(e.message)}</p>` }; }
  } });

/* ---------- SQL ---------- */
function sqlTokens(s) {
  const t = []; let i = 0; const n = s.length;
  while (i < n) {
    const c = s[i];
    if (/\s/.test(c)) { let j = i; while (j < n && /\s/.test(s[j])) j++; t.push({ t: 'ws', v: s.slice(i, j) }); i = j; continue; }
    if ((c === '-' && s[i + 1] === '-') || c === '#') { let j = s.indexOf('\n', i); if (j < 0) j = n; t.push({ t: 'lc', v: s.slice(i, j).trimEnd() }); i = j; continue; }
    if (c === '/' && s[i + 1] === '*') { let j = s.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; t.push({ t: 'bc', v: s.slice(i, j) }); i = j; continue; }
    if (c === "'" || c === '"' || c === '`') { let j = i + 1; while (j < n) { if (s[j] === '\\' && c === "'") { j += 2; continue; } if (s[j] === c) { if (s[j + 1] === c) { j += 2; continue; } break; } j++; } t.push({ t: 'str', v: s.slice(i, j + 1) }); i = j + 1; continue; }
    if (c === '[') { let j = s.indexOf(']', i); j = j < 0 ? n : j + 1; t.push({ t: 'str', v: s.slice(i, j) }); i = j; continue; }
    if (/[\w$]/.test(c) || ((c === '@' || c === ':' || c === '?') && /[\w$]/.test(s[i + 1] || ''))) { let j = i + 1; while (j < n && /[\w$.]/.test(s[j]) && !(s[j] === '.' && !/[\w$]/.test(s[j + 1] || ''))) { if (s[j] === '.' && /\d/.test(c) === false) break; j++; } t.push({ t: 'word', v: s.slice(i, j) }); i = j; continue; }
    if ('(),;'.includes(c)) { t.push({ t: c, v: c }); i++; continue; }
    const m = s.slice(i).match(/^(<=|>=|<>|!=|\|\||::|->>|->|=>|[-+*/%=<>!~^&|.])/);
    const v = m ? m[0] : c; t.push({ t: 'op', v }); i += v.length;
  }
  return t;
}
const CLAUSES = ['SELECT DISTINCT', 'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION', 'EXCEPT', 'INTERSECT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'WITH RECURSIVE', 'WITH', 'RETURNING', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'CROSS JOIN', 'JOIN', 'ON CONFLICT', 'WINDOW', 'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE'].map(c => c.split(' ')).sort((a, b) => b.length - a.length);
const LIST_CLAUSES = new Set(['SELECT', 'SELECT DISTINCT', 'GROUP BY', 'ORDER BY', 'SET', 'RETURNING']);
const SQL_KW = new Set('ADD ALL ALTER AND ANY AS ASC BETWEEN BY CASE CHECK COLUMN CONSTRAINT CREATE CROSS DATABASE DEFAULT DELETE DESC DISTINCT DROP ELSE END EXISTS FOREIGN FROM FULL GROUP HAVING IN INDEX INNER INSERT INTO IS JOIN KEY LEFT LIKE ILIKE LIMIT NOT NULL OFFSET ON OR ORDER OUTER PRIMARY REFERENCES RIGHT SELECT SET TABLE THEN TOP TRUNCATE UNION UNIQUE UPDATE VALUES VIEW WHEN WHERE WITH RETURNING OVER PARTITION ROWS RANGE INTERVAL CAST COALESCE COUNT SUM AVG MIN MAX TRUE FALSE IF REPLACE RECURSIVE LATERAL USING NATURAL FETCH NEXT ONLY FIRST LAST NULLS EXCEPT INTERSECT CONFLICT DO NOTHING BEGIN COMMIT ROLLBACK TRANSACTION AUTO_INCREMENT SERIAL INTEGER INT BIGINT SMALLINT VARCHAR CHAR TEXT BOOLEAN DATE TIMESTAMP NUMERIC DECIMAL FLOAT REAL DOUBLE LOWER UPPER NOW EXTRACT ROW_NUMBER RANK DENSE_RANK'.split(' '));
const SPACE_PAREN = new Set(['IN', 'VALUES', 'AS', 'ON', 'AND', 'OR', 'NOT', 'EXISTS', 'FROM', 'JOIN', 'WHERE', 'WITH', 'USING', 'INTO', 'BETWEEN', 'THEN', 'ELSE', 'WHEN', 'CASE', 'ALL', 'ANY', 'SELECT', 'TABLE', 'RETURNING', 'BY']);
function sqlFormat(sql, upper, ind) {
  const toks = sqlTokens(sql);
  const sig = toks.map((t, i) => i).filter(i => toks[i].t !== 'ws');
  let out = '', depth = 0, clause = null, between = false, prev = null;
  const stack = [];
  const trimEnd = () => { out = out.replace(/[ \t]+$/, ''); };
  const nl = (extra = 0) => { trimEnd(); if (out && !out.endsWith('\n')) out += '\n'; out += ind.repeat(depth + extra); };
  const add = v => { if (out && !/[\s(.]$/.test(out) && !/^[.,)]/.test(v) && !out.endsWith('::') && v !== '::') out += ' '; out += v; };
  const kw = v => upper ? v.toUpperCase() : v.toLowerCase();
  for (let si = 0; si < sig.length; si++) {
    const tk = toks[sig[si]];
    if (tk.t === 'lc') { add(tk.v); nl(); prev = tk; continue; }
    if (tk.t === 'bc') { add(tk.v); prev = tk; continue; }
    if (tk.t === 'word') {
      const U2 = tk.v.toUpperCase();
      let match = null;
      for (const c of CLAUSES) { if (c.every((w, k) => toks[sig[si + k]] && toks[sig[si + k]].t === 'word' && toks[sig[si + k]].v.toUpperCase() === w)) { match = c; break; } }
      if (match) {
        const name = match.join(' ');
        si += match.length - 1; clause = name;
        if (out.trim()) nl(); out += kw(name);
        if (LIST_CLAUSES.has(name)) nl(1); else out += ' ';
        prev = tk; continue;
      }
      if ((U2 === 'AND' || U2 === 'OR') && !(U2 === 'AND' && between)) { nl(1); out += kw(U2) + ' '; prev = tk; continue; }
      if (U2 === 'AND' && between) between = false;
      if (U2 === 'BETWEEN') between = true;
      if (U2 === 'ON' && clause && clause.endsWith('JOIN')) { nl(1); out += kw('ON') + ' '; prev = tk; continue; }
      add(SQL_KW.has(U2) ? kw(U2) : tk.v); prev = tk; continue;
    }
    if (tk.t === '(') {
      const nx = toks[sig[si + 1]]; const sub = nx && nx.t === 'word' && /^(SELECT|WITH)$/i.test(nx.v);
      const tableCols = !stack.length && (clause === 'INSERT INTO' || clause === 'CREATE TABLE');
      if (prev && prev.t === 'word' && !tableCols && !SPACE_PAREN.has(prev.v.toUpperCase()) && !CLAUSES.some(c => c[c.length - 1] === prev.v.toUpperCase())) { trimEnd(); out += '('; } else add('(');
      const lastLine = out.slice(out.lastIndexOf('\n') + 1), lvl = ind ? Math.floor(lastLine.match(/^[ \t]*/)[0].length / ind.length) : 0;
      stack.push({ sub, depth, clause, lvl }); if (sub) depth = lvl + 1;
      prev = tk; continue;
    }
    if (tk.t === ')') { const p = stack.pop(); if (p && p.sub) { depth = p.lvl; nl(); out += ')'; depth = p.depth; clause = p.clause; } else { trimEnd(); out += ')'; if (p) clause = p.clause; } prev = tk; continue; }
    if (tk.t === ',') { trimEnd(); out += ','; const top = stack[stack.length - 1]; if ((!top || top.sub) && clause && (LIST_CLAUSES.has(clause) || clause === 'VALUES')) nl(1); else out += ' '; prev = tk; continue; }
    if (tk.t === ';') { trimEnd(); out += ';\n\n'; depth = 0; clause = null; stack.length = 0; prev = tk; continue; }
    add(tk.v); prev = tk;
  }
  return out.trim() + '\n';
}
const SAMPLE_SQL = "select u.id, u.name, count(o.id) as orders, sum(o.total) total from users u left join orders o on o.user_id = u.id and o.status = 'paid' where u.created_at between '2025-01-01' and '2025-12-31' and u.id in (select user_id from vip) group by u.id, u.name having count(o.id) > 2 order by total desc limit 10;";
TB.add({ name: 'SQL Formatter', desc: 'Format and tidy SQL queries', tags: ['SQL'], icon: 'db', pop: 18, file: true, filename: 'query.sql',
  options: [{ id: 'up', label: 'Uppercase keywords', type: 'check', value: true }, { id: 'ind', label: 'Indent', type: 'select', options: [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab']], value: '2' }], sample: SAMPLE_SQL,
  run: (s, o) => s.trim() ? sqlFormat(s, o.up, o.ind === 'tab' ? '\t' : ' '.repeat(+o.ind)) : '' });
TB.add({ name: 'SQL Minifier', desc: 'Collapse SQL onto a single line', tags: ['SQL'], icon: 'db', pop: 60, sample: () => sqlFormat(SAMPLE_SQL, true, '  ') + '-- comment\n',
  run(s) {
    const t = sqlTokens(s).filter(x => x.t !== 'lc' && x.t !== 'bc');
    const wordy = x => x && (x.t === 'word' || x.t === 'str' || (x.t === 'op' && x.v === '*'));
    let out = '';
    t.forEach((x, i) => { if (x.t === 'ws') { const a = t[i - 1], b = t[i + 1]; if ((wordy(a) && wordy(b)) || (a && b && a.t === 'op' && b.t === 'op')) out += ' '; } else out += x.v; });
    return { out: out.trim(), note: `${s.length} → ${out.trim().length} characters` };
  } });

const DIALECTS = [['postgres', 'PostgreSQL'], ['mysql', 'MySQL'], ['sqlite', 'SQLite'], ['mssql', 'SQL Server']];
const qid = (n, d) => d === 'mysql' ? '`' + n.replace(/`/g, '``') + '`' : d === 'mssql' ? '[' + n.replace(/]/g, ']]') + ']' : '"' + n.replace(/"/g, '""') + '"';
function sqlVal(v, d, nullEmpty) {
  if (v === null || v === undefined || (nullEmpty && v === '')) return 'NULL';
  if (typeof v === 'boolean') return d === 'mssql' || d === 'sqlite' ? (v ? '1' : '0') : v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'object') v = JSON.stringify(v);
  const s = String(v);
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) && s.length < 16) return s;
  if (/^(true|false)$/i.test(s)) return sqlVal(s.toLowerCase() === 'true', d);
  return (d === 'mssql' && /[^\x00-\x7f]/.test(s) ? 'N' : '') + "'" + s.replace(/'/g, "''") + "'";
}
function inferType(vals, d) {
  const v = vals.filter(x => x !== '' && x != null).map(String);
  if (!v.length) return d === 'mssql' ? 'NVARCHAR(255)' : 'TEXT';
  if (v.every(x => /^-?\d+$/.test(x))) return v.some(x => Math.abs(+x) > 2147483647) ? 'BIGINT' : 'INTEGER';
  if (v.every(x => /^-?\d+(\.\d+)?$/.test(x))) return d === 'sqlite' ? 'REAL' : 'DECIMAL(18,4)';
  if (v.every(x => /^(true|false)$/i.test(x))) return d === 'mssql' ? 'BIT' : d === 'mysql' ? 'TINYINT(1)' : 'BOOLEAN';
  if (v.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x))) return 'DATE';
  if (v.every(x => /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(x))) return d === 'mssql' ? 'DATETIME2' : 'TIMESTAMP';
  const max = Math.max(...v.map(x => x.length));
  if (d === 'mysql') return max <= 255 ? 'VARCHAR(255)' : 'TEXT';
  if (d === 'mssql') return max <= 4000 ? `NVARCHAR(${Math.max(50, Math.ceil(max / 50) * 50)})` : 'NVARCHAR(MAX)';
  return 'TEXT';
}
function buildInserts(cols, rows, o) {
  const d = o.dialect || 'postgres', tbl = qid(o.table || 'my_table', d), colList = cols.map(c => qid(c, d)).join(', ');
  let out = '';
  if (o.create) out += `CREATE TABLE ${tbl} (\n${cols.map((c, i) => `  ${qid(c, d)} ${inferType(rows.map(r => r[i]), d)}`).join(',\n')}\n);\n\n`;
  const vals = rows.map(r => '(' + cols.map((c, i) => sqlVal(r[i], d, o.nullEmpty)).join(', ') + ')');
  const batch = Math.max(1, o.batch || 1);
  if (batch === 1) out += vals.map(v => `INSERT INTO ${tbl} (${colList}) VALUES ${v};`).join('\n');
  else for (let i = 0; i < vals.length; i += batch) out += `INSERT INTO ${tbl} (${colList}) VALUES\n  ${vals.slice(i, i + batch).join(',\n  ')};\n`;
  return { out: out.trim() + '\n', note: `${rows.length} row${rows.length === 1 ? '' : 's'}, ${cols.length} columns` };
}
const sqlOpts = (batch = 1, more = []) => [{ id: 'table', label: 'Table name', value: 'my_table', width: 130 }, { id: 'dialect', label: 'Dialect', type: 'select', options: DIALECTS, value: 'postgres' }, { id: 'batch', label: 'Rows per INSERT', type: 'number', value: batch, min: 1 }, { id: 'create', label: 'CREATE TABLE', type: 'check' }, { id: 'nullEmpty', label: 'Empty → NULL', type: 'check', value: true }, ...more];
const SAMPLE_CSV = 'id,name,email,active,signup\n1,Ada Lovelace,ada@example.com,true,2025-01-14\n2,"O\'Brien, Pat",pat@example.com,false,2025-02-03\n3,Grace Hopper,,true,2025-03-22';
TB.add({ name: 'CSV to SQL Insert', desc: 'INSERT statements (and CREATE TABLE) from CSV', tags: ['CSV', 'SQL'], icon: 'db', pop: 44, file: true, accept: '.csv,.tsv,text/csv', filename: 'inserts.sql', options: sqlOpts(1), sample: SAMPLE_CSV,
  run(s, o) { if (!s.trim()) return ''; const [head, ...rows] = U.csv(s); if (!rows.length) throw new Error('Need a header row and at least one data row'); return buildInserts(head.map(h => h.trim() || 'col'), rows, o); } });
TB.add({ name: 'JSON to SQL Insert', desc: 'INSERT statements from an array of JSON objects', tags: ['JSON', 'SQL'], icon: 'db', pop: 57, file: true, filename: 'inserts.sql', options: sqlOpts(1),
  sample: '[{"id":1,"name":"Ada","tags":["math"],"active":true},{"id":2,"name":"Grace","active":false,"note":null}]',
  run(s, o) { if (!s.trim()) return ''; let v = U.jsonParse(s); if (isObj(v)) v = [v]; if (!Array.isArray(v) || !v.every(isObj)) throw new Error('Input must be an object or an array of objects'); const cols = [...new Set(v.flatMap(Object.keys))]; return buildInserts(cols, v.map(r => cols.map(c => r[c] === undefined ? null : r[c])), { ...o, nullEmpty: o.nullEmpty }); } });
TB.add({ name: 'SQL Insert Generator', desc: 'Batch INSERTs for PostgreSQL, MySQL, SQLite and SQL Server from pasted rows', tags: ['SQL'], icon: 'db', pop: 63, file: true, filename: 'inserts.sql',
  options: sqlOpts(500, [{ id: 'cols', label: 'Columns (blank = first row)', value: '', width: 220, placeholder: 'id, name, email' }]),
  placeholder: 'Paste rows from a spreadsheet (tab-separated) or CSV', sample: 'id\tproduct\tprice\n1\tKeyboard\t49.90\n2\tMouse\t19.50\n3\tMonitor\t189.00',
  run(s, o) { if (!s.trim()) return ''; let rows = U.csv(s); let cols; if (o.cols.trim()) cols = o.cols.split(',').map(c => c.trim()).filter(Boolean); else cols = rows.shift(); if (!rows.length) throw new Error('No data rows'); return buildInserts(cols, rows, o); } });
TB.add({ name: 'SQL IN Clause Generator', desc: 'Turn a list of values into IN (…)', tags: ['SQL'], icon: 'db', pop: 78,
  options: [{ id: 'quote', label: 'Quoting', type: 'select', options: [['auto', 'Auto (numbers bare)'], ['always', 'Always quote'], ['never', 'Never quote']], value: 'auto' }, { id: 'col', label: 'Column', value: 'id', width: 100 }, { id: 'uniq', label: 'Remove duplicates', type: 'check', value: true }, { id: 'multi', label: 'One per line', type: 'check' }],
  sample: '101\n102\n103\n102\nA-77\nO\'Neil',
  run(s, o) { let v = s.split(/[\n,\t]+/).map(x => x.trim()).filter(Boolean); if (o.uniq) v = [...new Set(v)]; const fmt = x => o.quote === 'never' || (o.quote === 'auto' && /^-?\d+(\.\d+)?$/.test(x)) ? x : "'" + x.replace(/'/g, "''") + "'"; const list = v.map(fmt).join(o.multi ? ',\n  ' : ', '); return { out: `${o.col ? o.col + ' ' : ''}IN (${o.multi ? '\n  ' : ''}${list}${o.multi ? '\n' : ''})`, note: `${v.length} values` }; } });

/* ---------- Mock data ---------- */
const FIRST = 'Aarav Ada Aiko Alex Amara Ana Arjun Ava Ben Carlos Chloe Dev Diego Elena Emma Ethan Fatima Grace Hana Hugo Isla Ivan Jade Jonas Kai Lara Leo Lina Luca Maya Mei Mia Nadia Noah Omar Priya Rafael Ravi Rosa Sam Sara Sofia Tariq Theo Uma Vera Yara Yusuf Zara Zoe'.split(' ');
const LAST = 'Ahmed Alvarez Brown Chen Costa Das Dubois Evans Fischer Garcia Gupta Hansen Ito Ivanova Jensen Kim Kowalski Lee Lopez Martin Meyer Moreau Murphy Nair Nguyen Novak Okafor Patel Petrov Rossi Santos Schmidt Silva Singh Smith Suzuki Tanaka Taylor Wagner Walker Wang Williams Wilson Yilmaz Zhang'.split(' ');
const CITIES = [['Mumbai', 'India'], ['Pune', 'India'], ['Bengaluru', 'India'], ['London', 'United Kingdom'], ['Manchester', 'United Kingdom'], ['New York', 'United States'], ['Austin', 'United States'], ['Toronto', 'Canada'], ['Berlin', 'Germany'], ['Paris', 'France'], ['Madrid', 'Spain'], ['Lisbon', 'Portugal'], ['Tokyo', 'Japan'], ['Seoul', 'South Korea'], ['Sydney', 'Australia'], ['São Paulo', 'Brazil'], ['Lagos', 'Nigeria'], ['Nairobi', 'Kenya'], ['Dubai', 'United Arab Emirates'], ['Singapore', 'Singapore']];
const STREETS = 'Oak Maple Cedar Park Lake Hill River Station Market Church Mill Garden Victoria King Queen'.split(' ');
const COMPANIES = 'Acme Globex Initech Umbrella Stark Wayne Hooli Vandelay Soylent Cyberdyne Massive Dynamic Northwind Contoso Fabrikam Tailspin'.split(' ');
const JOBS = 'Software Engineer|Product Manager|Data Analyst|Designer|DevOps Engineer|QA Engineer|Sales Lead|Support Specialist|Marketing Manager|Accountant|HR Partner|CTO'.split('|');
const PRODUCTS = 'Wireless Mouse|Mechanical Keyboard|USB-C Hub|27" Monitor|Laptop Stand|Noise-Cancelling Headphones|Webcam|Desk Lamp|Ergonomic Chair|Portable SSD|Phone Case|Smart Watch|Bluetooth Speaker|Coffee Grinder|Water Bottle'.split('|');
const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat'.split(' ');
const pad2 = n => String(n).padStart(2, '0');
const randDate = (y0 = 2020, y1 = 2025) => { const t = Date.UTC(y0, 0, 1) + U.randInt(Math.floor((Date.UTC(y1, 11, 31) - Date.UTC(y0, 0, 1)) / 60000)) * 60000; return new Date(t); };
const uuid4 = () => { const b = U.rand(16); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = U.hex(b); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
U.uuid4 = uuid4;
const GEN = {
  uuid: () => uuid4(), id: (c) => c.i + 1,
  firstName: () => U.pick(FIRST), lastName: () => U.pick(LAST), fullName: () => U.pick(FIRST) + ' ' + U.pick(LAST),
  email: (c) => { const f = c.row.firstName || U.pick(FIRST), l = c.row.lastName || U.pick(LAST); return `${f}.${l}${U.randInt(100)}@example.${U.pick(['com', 'org', 'net'])}`.toLowerCase(); },
  username: () => (U.pick(FIRST) + '_' + U.pick(LOREM) + U.randInt(1000)).toLowerCase(),
  phone: () => '+1-555-' + String(U.randRange(100, 999)) + '-' + String(U.randRange(1000, 9999)),
  street: () => `${U.randRange(1, 999)} ${U.pick(STREETS)} ${U.pick(['Street', 'Road', 'Avenue', 'Lane'])}`,
  city: (c) => (c.place = c.place || U.pick(CITIES))[0], country: (c) => (c.place = c.place || U.pick(CITIES))[1],
  zip: () => String(U.randRange(10000, 99999)), company: () => U.pick(COMPANIES) + ' ' + U.pick(['Inc', 'Ltd', 'GmbH', 'LLC', 'Labs']),
  jobTitle: () => U.pick(JOBS), product: () => U.pick(PRODUCTS),
  date: () => randDate().toISOString().slice(0, 10), datetime: () => randDate().toISOString().replace(/\.\d+Z$/, 'Z'),
  bool: () => U.randInt(2) === 1, int: (c, a = '0', b = '1000') => U.randRange(+a, +b), float: (c, a = '0', b = '100') => +(+a + Math.random() * (+b - +a)).toFixed(2),
  price: () => +(U.randRange(199, 49999) / 100).toFixed(2), word: () => U.pick(LOREM), sentence: () => { const w = Array.from({ length: U.randRange(6, 12) }, () => U.pick(LOREM)).join(' '); return w[0].toUpperCase() + w.slice(1) + '.'; },
  paragraph: () => Array.from({ length: U.randRange(3, 5) }, () => GEN.sentence()).join(' '), url: () => `https://${U.pick(LOREM)}.example.com/${U.pick(LOREM)}`,
  ip: () => [U.randRange(1, 223), U.randInt(256), U.randInt(256), U.randRange(1, 254)].join('.'), color: () => '#' + U.hex(U.rand(3)),
  status: () => U.pick(['pending', 'paid', 'shipped', 'delivered', 'cancelled']), enum: (c, ...opts) => U.pick(opts.length ? opts : ['a', 'b']),
};
const DATASETS = {
  users: { id: 'id', firstName: 'firstName', lastName: 'lastName', email: 'email', phone: 'phone', city: 'city', country: 'country', jobTitle: 'jobTitle', active: 'bool', createdAt: 'datetime' },
  orders: { orderId: 'uuid', customer: 'fullName', product: 'product', quantity: 'int:1-5', unitPrice: 'price', status: 'status', orderedAt: 'datetime' },
  products: { sku: 'uuid', name: 'product', price: 'price', stock: 'int:0-500', rating: 'float:1-5', color: 'color' },
  companies: { id: 'id', name: 'company', city: 'city', country: 'country', website: 'url', employees: 'int:5-5000' },
};
function genRows(schema, n) {
  return Array.from({ length: n }, (_, i) => {
    const ctx = { i, row: {} };
    for (const [k, spec] of Object.entries(schema)) {
      const [type, arg] = String(spec).split(':'); const fn = GEN[type];
      if (!fn) throw new Error(`Unknown type “${type}” for “${k}”. Available: ${Object.keys(GEN).join(', ')}`);
      const args = arg ? (type === 'enum' ? arg.split('|') : arg.split('-')) : [];
      ctx.row[k] = fn(ctx, ...args);
    }
    return ctx.row;
  });
}
function rowsOut(rows, fmt, name = 'records') {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  if (fmt === 'csv') return U.toCSV([cols, ...rows.map(r => cols.map(c => r[c]))]);
  if (fmt === 'sql') return buildInserts(cols, rows.map(r => cols.map(c => r[c])), { table: name, dialect: 'postgres', batch: 100, create: true }).out;
  if (fmt === 'ts') return jsonToTs(rows, name.replace(/s$/, '')) + `\n\nexport const ${name}: ${U.words(name.replace(/s$/, '')).map(U.cap).join('')}[] = ${JSON.stringify(rows, null, 2)};\n`;
  return JSON.stringify(rows, null, 2);
}
TB.add({ name: 'Mock Data Generator', desc: 'Realistic fake users, orders and more as JSON, CSV, SQL or TypeScript', icon: 'cube', pop: 9, noInput: true,
  options: [{ id: 'set', label: 'Dataset', type: 'select', options: Object.keys(DATASETS), value: 'users' }, { id: 'n', label: 'Rows', type: 'number', value: 10, min: 1, max: 10000 }, { id: 'fmt', label: 'Format', type: 'select', options: [['json', 'JSON'], ['csv', 'CSV'], ['sql', 'SQL'], ['ts', 'TypeScript']], value: 'json' }],
  run(s, o) { const n = Math.min(10000, Math.max(1, o.n)); const out = rowsOut(genRows(DATASETS[o.set], n), o.fmt, o.set); return { out, note: `${n} ${o.set}`, download: { name: `${o.set}.${o.fmt}`, data: out } }; } });
TB.add({ name: 'Mock JSON Generator', desc: 'Fake JSON records from a field → type schema', tags: ['JSON'], icon: 'cube', pop: 64,
  options: [{ id: 'n', label: 'Records', type: 'number', value: 5, min: 1, max: 10000 }], inLabel: 'SCHEMA (JSON: field → type)',
  sample: '{\n  "id": "uuid",\n  "name": "fullName",\n  "email": "email",\n  "age": "int:18-80",\n  "plan": "enum:free|pro|team",\n  "joined": "date"\n}',
  run(s, o) { if (!s.trim()) return ''; const sc = U.jsonParse(s); if (!isObj(sc)) throw new Error('Schema must be an object like {"name":"fullName"}'); return { out: JSON.stringify(genRows(sc, Math.min(10000, o.n)), null, 2), note: 'Types: ' + Object.keys(GEN).join(', ') }; } });
TB.add({ name: 'Mock CSV Generator', desc: 'Fake CSV datasets from a column schema', tags: ['CSV'], icon: 'cube', pop: 67, filename: 'mock.csv',
  options: [{ id: 'n', label: 'Rows', type: 'number', value: 10, min: 1, max: 50000 }], inLabel: 'SCHEMA (one “column: type” per line)',
  sample: 'id: id\nname: fullName\ncity: city\ncountry: country\nsalary: int:30000-150000\nstart_date: date',
  run(s, o) { const sc = {}; s.split('\n').filter(l => l.trim()).forEach(l => { const m = l.match(/^\s*([^:]+?)\s*:\s*(.+?)\s*$/); if (!m) throw new Error(`Expected “column: type”, got “${l}”`); sc[m[1]] = m[2]; }); if (!Object.keys(sc).length) return ''; return { out: rowsOut(genRows(sc, Math.min(50000, o.n)), 'csv'), note: 'Types: ' + Object.keys(GEN).join(', ') }; } });

/* ---------- HTML / CSS ---------- */
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW = new Set(['pre', 'script', 'style', 'textarea']);
const INLINE = new Set('a abbr b bdi bdo cite code data dfn em i kbd mark q s samp small span strong sub sup time u var label'.split(' '));
function htmlFormat(src, ind) {
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/?([a-zA-Z][\w:-]*)(?:\s(?:[^>"']|"[^"]*"|'[^']*')*)?\s*\/?>|[^<]+|</gi;
  const out = []; let depth = 0, line = '', m;
  const flush = () => { const t = line.replace(/\s+/g, ' ').trim(); if (t) out.push('\u0001' + ind.repeat(depth) + t); line = ''; };
  while ((m = re.exec(src))) {
    const tok = m[0];
    if (tok.startsWith('<!--')) { flush(); out.push(ind.repeat(depth) + tok.trim()); continue; }
    if (/^<!doctype/i.test(tok)) { flush(); out.push(tok); continue; }
    const name = m[1] && m[1].toLowerCase();
    if (!name) { line += tok; continue; }
    if (INLINE.has(name)) { line += tok; continue; }
    if (tok[1] === '/') { flush(); depth = Math.max(0, depth - 1); out.push(ind.repeat(depth) + tok); continue; }
    flush(); out.push(ind.repeat(depth) + tok.replace(/\s*\n\s*/g, ' '));
    if (RAW.has(name) && !tok.endsWith('/>')) {
      const endRe = new RegExp(`</${name}\\s*>`, 'ig'); endRe.lastIndex = re.lastIndex; const em = endRe.exec(src);
      const end = em ? em.index : src.length, content = src.slice(re.lastIndex, end);
      if (name === 'pre' || name === 'textarea') out[out.length - 1] += content + (em ? em[0] : '');
      else {
        const ls = content.replace(/^\s*\n|\s+$/g, '').split('\n'), nonEmpty = ls.filter(l => l.trim());
        if (nonEmpty.length) { const mi = Math.min(...nonEmpty.map(l => l.match(/^\s*/)[0].length)); ls.forEach(l => out.push(l.trim() ? ind.repeat(depth + 1) + l.slice(mi) : '')); }
        if (em) out.push(ind.repeat(depth) + em[0]);
      }
      re.lastIndex = em ? em.index + em[0].length : src.length; continue;
    }
    if (!VOID.has(name) && !tok.endsWith('/>')) depth++;
  }
  flush();
  // join "<tag>\n  text\n</tag>" onto one line when short
  // (lines produced by flush() are text/inline content and carry a \u0001 marker)
  for (let k = 0; k < out.length - 2; k++) {
    const a = out[k].match(/^(\s*)<([a-zA-Z][\w:-]*)\b[^>]*>$/), c = out[k + 2].match(/^\s*<\/([a-zA-Z][\w:-]*)>$/);
    if (a && c && out[k + 1].startsWith('\u0001') && a[2].toLowerCase() === c[1].toLowerCase() && !RAW.has(a[2].toLowerCase()) && (out[k] + out[k + 1].trim() + out[k + 2].trim()).length < 120)
      out.splice(k, 3, out[k] + out[k + 1].slice(1).trim() + out[k + 2].trim());
  }
  return out.map(l => l.replace(/^\u0001/, '')).join('\n');
}
const SAMPLE_HTML = '<!DOCTYPE html><html><head><title>Demo</title><style>body{margin:0}</style></head><body><!-- main --><header class="top"><h1>Hello <em>world</em></h1><nav><a href="/">Home</a> <a href="/about">About</a></nav></header><main><p>Some <strong>bold</strong> text.</p><ul><li>One</li><li>Two</li></ul><img src="a.png" alt=""><br></main><script>console.log("hi")</script></body></html>';
TB.add({ name: 'HTML Formatter', desc: 'Beautify HTML with consistent indentation', tags: ['HTML'], icon: 'code', pop: 29, file: true, filename: 'formatted.html',
  options: [{ id: 'ind', label: 'Indent', type: 'select', options: [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab']], value: '2' }], sample: SAMPLE_HTML,
  run: (s, o) => s.trim() ? htmlFormat(s, o.ind === 'tab' ? '\t' : ' '.repeat(+o.ind)) : '' });
TB.add({ name: 'HTML Minifier', desc: 'Remove whitespace and comments from HTML', tags: ['HTML'], icon: 'code', pop: 47, file: true, filename: 'min.html',
  options: [{ id: 'cm', label: 'Remove comments', type: 'check', value: true }, { id: 'aggr', label: 'Remove all space between tags', type: 'check' }], sample: () => htmlFormat(SAMPLE_HTML, '  '),
  run(s, o) {
    const keep = []; let r = s.replace(/<(pre|script|style|textarea)\b[\s\S]*?<\/\1\s*>/gi, m => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
    if (o.cm) r = r.replace(/<!--(?!\[if)[\s\S]*?-->/g, '');
    r = r.replace(/\s+/g, ' ').replace(/>\s+</g, o.aggr ? '><' : '> <').replace(/\s+>/g, '>').replace(/\s*(<\/?(?:html|head|body|div|p|ul|ol|li|section|header|footer|main|nav|article|aside|table|tr|td|th|thead|tbody|h[1-6]|meta|link|title|br|hr)\b[^>]*>)\s*/gi, '$1');
    r = r.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[i].replace(/^(<(?:script|style)\b[^>]*>)\s*([\s\S]*?)\s*(<\/)/i, '$1$2$3'));
    r = r.trim(); return { out: r, note: `${U.fmtBytes(U.enc(s).length)} → ${U.fmtBytes(U.enc(r).length)}` };
  } });

function cssParse(src) {
  let i = 0; const n = src.length;
  function block() {
    const items = []; let buf = '', paren = 0;
    while (i < n) {
      const c = src[i];
      if (c === '"' || c === "'") { let j = i + 1; while (j < n && src[j] !== c) { if (src[j] === '\\') j++; j++; } buf += src.slice(i, j + 1); i = j + 1; continue; }
      if (c === '/' && src[i + 1] === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; if (buf.trim()) buf += src.slice(i, j); else items.push({ comment: src.slice(i, j) }); i = j; continue; }
      if (c === '(') paren++; if (c === ')') paren--;
      if (c === '{' && paren <= 0) { i++; const sel = buf.trim(); buf = ''; items.push({ sel, body: block() }); continue; }
      if (c === ';' && paren <= 0) { if (buf.trim()) items.push({ decl: buf.trim() }); buf = ''; i++; continue; }
      if (c === '}' && paren <= 0) { if (buf.trim()) items.push({ decl: buf.trim() }); i++; return items; }
      buf += c; i++;
    }
    if (buf.trim()) items.push({ decl: buf.trim() });
    return items;
  }
  return block();
}
const squash = s => { let out = '', q = null; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { out += c; if (c === '\\') { out += s[++i] || ''; } else if (c === q) q = null; } else if (c === '"' || c === "'") { q = c; out += c; } else if (/\s/.test(c)) { if (!/\s$/.test(out)) out += ' '; } else out += c; } return out.trim(); };
function cssFormat(src, ind) {
  const fmt = (items, d) => items.map(it => {
    const pad = ind.repeat(d);
    if (it.comment) return pad + it.comment;
    if (it.decl) { const s = squash(it.decl); const k = s.indexOf(':'); return pad + (k > 0 && !s.startsWith('@') ? s.slice(0, k).trim() + ': ' + s.slice(k + 1).trim() : s) + ';'; }
    const sel = squash(it.sel).replace(/\s*,\s*(?![^(]*\))/g, ',\n' + pad).replace(/\s*([>+~])\s*(?![^(]*\))/g, ' $1 ');
    return `${pad}${sel} {\n${fmt(it.body, d + 1)}\n${pad}}`;
  }).join('\n').replace(/\n{2,}/g, '\n');
  const top = cssParse(src);
  return top.map(it => fmt([it], 0)).join('\n\n');
}
function cssMinify(src) {
  const min = items => items.filter(it => !it.comment || it.comment.startsWith('/*!')).map(it => {
    if (it.comment) return it.comment;
    if (it.decl) { const s = squash(it.decl); const k = s.indexOf(':'); return k > 0 && !s.startsWith('@') ? s.slice(0, k).trim() + ':' + s.slice(k + 1).trim().replace(/\s*,\s*/g, ',').replace(/\s*!important/i, '!important') : s; }
    const sel = squash(it.sel).replace(/\s*([>+~,])\s*(?![^(]*\))/g, '$1');
    const body = min(it.body);
    return `${sel}{${body.join(';').replace(/;(?=\})/g, '')}}`;
  });
  return min(cssParse(src)).join('').replace(/;}/g, '}');
}
const SAMPLE_CSS = '/* buttons */\n.btn,.btn:hover>span{color:#fff;background:url("data:image/svg+xml;utf8,<svg></svg>");padding:4px  8px}@media (max-width:600px){.btn{padding:2px;margin:calc(1rem + 2px) 0}}a::after{content:"; {}"}';
TB.add({ name: 'CSS Formatter', desc: 'Beautify CSS rules and media queries', icon: 'code', pop: 38, file: true, filename: 'formatted.css',
  options: [{ id: 'ind', label: 'Indent', type: 'select', options: [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab']], value: '2' }], sample: SAMPLE_CSS,
  run: (s, o) => s.trim() ? cssFormat(s, o.ind === 'tab' ? '\t' : ' '.repeat(+o.ind)) : '' });
TB.add({ name: 'CSS Minifier', desc: 'Smaller CSS, with strings and comments handled safely', icon: 'code', pop: 39, file: true, filename: 'min.css', sample: () => cssFormat(SAMPLE_CSS, '  '),
  run(s) { if (!s.trim()) return ''; const r = cssMinify(s); return { out: r, note: `${U.fmtBytes(U.enc(s).length)} → ${U.fmtBytes(U.enc(r).length)}` }; } });
})();
