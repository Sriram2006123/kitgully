/* New high-value Developer tools: JavaScript Minifier, cURL Command Generator, Cron Expression Generator. */
'use strict';
(function () {

/* ---------- 14. JavaScript Minifier ---------- */
function minifyJS(code, dropConsole) {
  let out = '', i = 0, n = code.length, lastTok = '';
  const isId = c => /[A-Za-z0-9_$]/.test(c);
  const canRegex = () => !lastTok || /[=(:,;!&|?{}\[\]\n]/.test(lastTok) || /^(return|case|throw|typeof|in|of|delete|void|new)$/.test(lastTok);
  while (i < n) {
    const c = code[i], nx = code[i + 1];
    // strings & template literals
    if (c === '"' || c === "'" || c === '`') {
      const q = c; let s = c; i++;
      while (i < n) {
        const ch = code[i]; s += ch; i++;
        if (ch === '\\' && i < n) { s += code[i]; i++; }
        else if (ch === q) break;
      }
      out += s; lastTok = 'str'; continue;
    }
    // single-line comment
    if (c === '/' && nx === '/') {
      i += 2; while (i < n && code[i] !== '\n') i++;
      if (out.length && out[out.length - 1] !== '\n' && out[out.length - 1] !== ';') out += '\n';
      continue;
    }
    // multi-line comment
    if (c === '/' && nx === '*') {
      i += 2; while (i < n && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2; out += ' '; continue;
    }
    // regex literal
    if (c === '/' && canRegex()) {
      let s = '/', inClass = false; i++;
      while (i < n) {
        const ch = code[i]; s += ch; i++;
        if (ch === '\\' && i < n) { s += code[i]; i++; }
        else if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) break;
      }
      while (i < n && /[a-z]/i.test(code[i])) { s += code[i]; i++; }
      out += s; lastTok = 're'; continue;
    }
    // whitespace
    if (/\s/.test(c)) {
      let hasNl = c === '\n'; i++;
      while (i < n && /\s/.test(code[i])) { if (code[i] === '\n') hasNl = true; i++; }
      const prev = out[out.length - 1] || '', next = code[i] || '';
      if (!prev || !next) continue;
      if ((isId(prev) && isId(next)) || (prev === '+' && next === '+') || (prev === '-' && next === '-')) {
        out += hasNl ? '\n' : ' ';
      } else if (hasNl && (isId(prev) || prev === ')' || prev === ']' || prev === '"' || prev === "'" || prev === '`') && (isId(next) || next === '(' || next === '[' || next === '`')) {
        out += '\n';
      }
      continue;
    }
    // identifiers / keywords
    if (isId(c)) {
      let w = ''; while (i < n && isId(code[i])) { w += code[i]; i++; }
      out += w; lastTok = w; continue;
    }
    out += c; lastTok = c; i++;
  }
  out = out.trim();
  if (dropConsole) out = out.replace(/\bconsole\.(log|debug|info|warn)\([^)]*\);?/g, '');
  return out;
}

TB.add({ name: 'JavaScript Minifier', slug: 'javascript-minifier', cat: 'developer', icon: 'code', pop: 9, tags: ['CODE', 'MINIFY'],
  desc: 'Minify JavaScript by stripping comments and whitespace safely in your browser',
  sample: '// Calculate total price\nfunction calcTotal(items, taxRate = 0.18) {\n  const subtotal = items.reduce((sum, x) => sum + x.price * x.qty, 0);\n  console.log("Subtotal:", subtotal);\n  return +(subtotal * (1 + taxRate)).toFixed(2);\n}\n',
  options: [{ id: 'dc', label: 'Remove simple console.log() calls', type: 'check', value: false }],
  run(s, o) {
    if (!s.trim()) throw new Error('Paste some JavaScript to minify');
    const min = minifyJS(s, o.dc);
    const saved = Math.max(0, Math.round((1 - min.length / s.length) * 100));
    return { out: min, note: `${U.fmtBytes(U.enc(s).length)} → ${U.fmtBytes(U.enc(min).length)} (${saved}% smaller)`, download: { name: 'script.min.js', data: min, type: 'application/javascript' } };
  } });

/* ---------- 15. cURL Command Generator ---------- */
TB.add({ name: 'cURL Command Generator', slug: 'curl-command-generator', cat: 'developer', icon: 'terminal', pop: 10, tags: ['HTTP', 'API'],
  desc: 'Build ready-to-run cURL commands with headers, auth, query params, JSON body and flags',
  render(el) {
    el.innerHTML = `<div class="opts">
        <label class="field"><span>METHOD</span><select class="inp" id="cuM"><option>GET</option><option selected>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option><option>HEAD</option></select></label>
        <label class="field wide"><span>URL</span><input class="inp mono" id="cuU" value="https://api.example.com/v1/users"></label>
        <label class="field"><span>AUTH</span><select class="inp" id="cuA"><option value="none">None</option><option value="bearer" selected>Bearer Token</option><option value="basic">Basic Auth</option><option value="apikey">API Key Header</option></select></label>
        <label class="field"><span>TOKEN / CRED</span><input class="inp mono" id="cuT" value="your_token_here" style="width:180px"></label>
      </div>
      <div class="opts" style="margin-top:8px">
        <label class="check"><input type="checkbox" id="cuL" checked>Follow redirects (-L)</label>
        <label class="check"><input type="checkbox" id="cuI">Include response headers (-i)</label>
        <label class="check"><input type="checkbox" id="cuC">Compressed (--compressed)</label>
        <label class="check"><input type="checkbox" id="cuK">Ignore SSL (-k)</label>
        <label class="check"><input type="checkbox" id="cuMl" checked>Multi-line format</label>
      </div>
      <div class="panes" style="margin-top:12px">
        <div class="pane">
          <div class="pane-h"><span>HEADERS (Key: Value per line)</span></div>
          <textarea class="io mono" id="cuH" rows="4">Content-Type: application/json\nAccept: application/json</textarea>
          <div class="pane-h" style="margin-top:10px"><span>REQUEST BODY</span></div>
          <textarea class="io mono" id="cuB" rows="5">{\n  "name": "Ada Lovelace",\n  "role": "admin"\n}</textarea>
        </div>
        <div class="pane">
          <div class="pane-h"><span>GENERATED CURL COMMAND</span><button class="btn sm primary" id="cuCp">Copy</button></div>
          <textarea class="io mono" id="cuOut" rows="12" readonly></textarea>
        </div>
      </div>`;
    const $ = s => el.querySelector(s);
    const sh = s => `'${String(s).replace(/'/g, `'\\''`)}'`;
    const upd = () => {
      const m = $('#cuM').value, url = $('#cuU').value.trim() || 'https://api.example.com';
      const parts = ['curl'];
      if ($('#cuL').checked) parts.push('-L');
      if ($('#cuI').checked) parts.push('-i');
      if ($('#cuC').checked) parts.push('--compressed');
      if ($('#cuK').checked) parts.push('-k');
      if (m !== 'GET') parts.push(`-X ${m}`);
      parts.push(sh(url));
      const auth = $('#cuA').value, tok = $('#cuT').value.trim();
      if (auth === 'bearer' && tok) parts.push(`-H ${sh('Authorization: Bearer ' + tok)}`);
      else if (auth === 'basic' && tok) parts.push(`-u ${sh(tok)}`);
      else if (auth === 'apikey' && tok) parts.push(`-H ${sh('X-API-Key: ' + tok)}`);
      $('#cuH').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(h => parts.push(`-H ${sh(h)}`));
      const body = $('#cuB').value.trim();
      if (body && !['GET', 'HEAD'].includes(m)) parts.push(`-d ${sh(body)}`);
      $('#cuOut').value = $('#cuMl').checked ? parts.join(' \\\n  ') : parts.join(' ');
    };
    el.addEventListener('input', upd); el.addEventListener('change', upd);
    $('#cuCp').onclick = () => U.copy($('#cuOut').value);
    upd();
  } });

/* ---------- 16. Cron Expression Generator ---------- */
TB.add({ name: 'Cron Expression Generator', slug: 'cron-expression-generator', cat: 'developer', icon: 'clock', pop: 11, tags: ['CRON', 'DEV'],
  desc: 'Visually build 5-field cron schedules with presets, plain-English summary and next run times',
  render(el) {
    const PRESETS = [
      ['Every minute', '* * * * *'], ['Every 5 minutes', '*/5 * * * *'], ['Every 15 minutes', '*/15 * * * *'],
      ['Every hour', '0 * * * *'], ['Daily at midnight', '0 0 * * *'], ['Daily at 9:00 AM', '0 9 * * *'],
      ['Weekdays at 9:00 AM', '0 9 * * 1-5'], ['Every Sunday at midnight', '0 0 * * 0'], ['1st of every month', '0 0 1 * *'],
    ];
    el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:12px" id="crPre">${PRESETS.map(([l, v]) => `<button class="btn sm" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="opts">
        <label class="field"><span>MINUTE (0–59)</span><input class="inp mono" id="cr0" value="0" style="width:110px"></label>
        <label class="field"><span>HOUR (0–23)</span><input class="inp mono" id="cr1" value="9" style="width:110px"></label>
        <label class="field"><span>DAY OF MONTH (1–31)</span><input class="inp mono" id="cr2" value="*" style="width:130px"></label>
        <label class="field"><span>MONTH (1–12)</span><input class="inp mono" id="cr3" value="*" style="width:110px"></label>
        <label class="field"><span>DAY OF WEEK (0–6)</span><input class="inp mono" id="cr4" value="1-5" style="width:120px"></label>
      </div>
      <div class="card" style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div><div class="lbl2">CRON EXPRESSION</div><div class="big-out mono" id="crExpr">0 9 * * 1-5</div><div class="note" id="crDesc" style="margin:4px 0 0"></div></div>
        <button class="btn primary" id="crCp">Copy expression</button>
      </div>
      <div id="crNext" style="margin-top:14px"></div>`;
    const $ = s => el.querySelector(s);
    const parsePart = (expr, min, max) => {
      const set = new Set();
      for (const tok of expr.split(',')) {
        const [range, stepS] = tok.trim().split('/'), step = stepS ? parseInt(stepS, 10) : 1;
        if (!(step > 0)) return null;
        let a = min, b = max;
        if (range !== '*') {
          const [s, e] = range.split('-').map(Number);
          if (!Number.isInteger(s)) return null;
          a = s; b = e !== undefined ? e : (stepS ? max : s);
        }
        if (a < min || b > max || a > b) return null;
        for (let v = a; v <= b; v += step) set.add(v);
      }
      return set;
    };
    const nextRuns = parts => {
      const mins = parsePart(parts[0], 0, 59), hrs = parsePart(parts[1], 0, 23), dom = parsePart(parts[2], 1, 31), mon = parsePart(parts[3], 1, 12), dow = parsePart(parts[4], 0, 6);
      if (!mins || !hrs || !dom || !mon || !dow) return null;
      const out = [], d = new Date(); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
      for (let guard = 0; guard < 525600 && out.length < 5; guard++) {
        if (mon.has(d.getMonth() + 1) && dom.has(d.getDate()) && dow.has(d.getDay()) && hrs.has(d.getHours()) && mins.has(d.getMinutes())) {
          out.push(d.toLocaleString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
        }
        d.setMinutes(d.getMinutes() + 1);
      }
      return out;
    };
    const describe = ([m, h, dom, mon, dow]) => {
      const p = [];
      p.push(m === '*' ? 'Every minute' : m.startsWith('*/') ? `Every ${m.slice(2)} minutes` : `At minute ${m}`);
      if (h !== '*') p.push(h.startsWith('*/') ? `every ${h.slice(2)} hours` : `past hour ${h}`);
      if (dom !== '*') p.push(`on day ${dom} of the month`);
      if (mon !== '*') p.push(`in month ${mon}`);
      if (dow !== '*') p.push(`on weekday ${dow} (0=Sun)`);
      return p.join(', ') + '.';
    };
    const upd = () => {
      const parts = [0, 1, 2, 3, 4].map(i => $('#cr' + i).value.trim() || '*');
      const expr = parts.join(' ');
      $('#crExpr').textContent = expr;
      const runs = nextRuns(parts);
      if (!runs) {
        $('#crDesc').className = 'note err'; $('#crDesc').textContent = 'Invalid cron field syntax. Use numbers, *, ranges (1-5), steps (*/5), or lists (1,15).';
        $('#crNext').innerHTML = ''; return;
      }
      $('#crDesc').className = 'note'; $('#crDesc').textContent = describe(parts);
      $('#crNext').innerHTML = `<div class="lbl2" style="margin-bottom:6px">NEXT 5 SCHEDULED RUNS (LOCAL TIME)</div>` + U.table(['#', 'Scheduled Date & Time'], runs.map((r, i) => [i + 1, r]));
    };
    $('#crPre').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; b.dataset.v.split(' ').forEach((v, i) => $('#cr' + i).value = v); upd(); };
    [0, 1, 2, 3, 4].forEach(i => $('#cr' + i).addEventListener('input', upd));
    $('#crCp').onclick = () => U.copy($('#crExpr').textContent);
    upd();
  } });
})();
