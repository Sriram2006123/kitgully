/* URL, HTTP, git, references, network, time tools. */
'use strict';
(function () {
const kvCopy = (el) => el.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy) U.copy(c.dataset.copy); });

/* ---------------- URLs ---------------- */
const parseUrl = s => { s = s.trim(); try { return new URL(s); } catch { try { return new URL('https://' + s); } catch { throw new Error('That does not look like a URL'); } } };
TB.add({ name: 'URL Parser', desc: 'Break a URL into protocol, host, path, query and fragment', tags: ['TEXT'], icon: 'link', pop: 52, html: true,
  sample: 'https://user:pass@shop.example.com:8443/en/products/42?color=red&size=M&size=L#reviews',
  run(s) {
    if (!s.trim()) return '';
    const u = parseUrl(s);
    const q = [...u.searchParams].map(([k, v]) => [`?${k}`, v]);
    return { html: U.kv([['Protocol', u.protocol.replace(':', '')], ['Username', u.username || null], ['Password', u.password || null], ['Host', u.host], ['Hostname', u.hostname], ['Port', u.port || `(default ${u.protocol === 'https:' ? 443 : u.protocol === 'http:' ? 80 : '—'})`], ['Origin', u.origin], ['Path', decodeURIComponent(u.pathname)], ['Path segments', u.pathname.split('/').filter(Boolean).map(decodeURIComponent).join('  ·  ') || null], ['Query string', u.search || null], ...q, ['Fragment', u.hash ? decodeURIComponent(u.hash.slice(1)) : null]]), note: 'Click any value to copy it.' };
  } });
const TRACKING = /^(utm_\w+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igshid|igsh|_hsenc|_hsmi|__hssc|__hstc|__hsfp|hsCtaTracking|mkt_tok|yclid|twclid|ttclid|li_fat_id|ref_src|ref_url|s_cid|vero_id|vero_conv|oly_anon_id|oly_enc_id|_openstat|wickedid|rb_clickid|ScCid|spm|scm|trk|trkCampaign|sc_campaign|sc_channel|sc_content|sc_medium|sc_outcome|sc_geo|sc_country|cmpid|ncid|icid|_ga|_gl|epik|pk_\w+|piwik_\w+|mtm_\w+|matomo_\w+)$/i;
const cleanTool = (name, desc, test, pop, icon) => TB.add({ name, desc, icon, pop, wrap: true,
  sample: 'https://example.com/article?id=7&utm_source=newsletter&utm_medium=email&utm_campaign=spring&fbclid=IwAR0abc&gclid=Cj0KCQ\nhttps://shop.example.com/p/9?ref=home&mc_eid=123&color=blue',
  run(s) {
    let removed = 0;
    const out = U.perLine(s, l => { const t = l.trim(); if (!/^[a-z]+:\/\/|^www\./i.test(t)) return l; try { const u = new URL(/^www\./i.test(t) ? 'https://' + t : t); [...u.searchParams.keys()].forEach(k => { if (test(k)) { u.searchParams.delete(k); removed++; } }); return u.toString().replace(/\?$/, ''); } catch { return l; } });
    return { out, note: `Removed ${removed} parameter${removed === 1 ? '' : 's'}` };
  } });
cleanTool('URL Cleaner', 'Strip utm_, fbclid, gclid and other tracking from links', k => TRACKING.test(k), 11, 'eraser');
cleanTool('UTM Cleaner', 'Remove only the UTM campaign parameters from links', k => /^utm_/i.test(k), 90, 'eraser');
TB.add({ name: 'Query String Builder', desc: 'Build properly encoded ?key=value strings', icon: 'link', pop: 100, inLabel: 'PARAMETERS (one key=value per line)',
  options: [{ id: 'base', label: 'Base URL (optional)', value: 'https://api.example.com/search', wide: true }, { id: 'space', label: 'Spaces as %20 (not +)', type: 'check' }],
  sample: 'q=coffee & tea\ncity=São Paulo\ntags=new\ntags=sale\nempty=',
  run(s, o) {
    const p = new URLSearchParams();
    s.split('\n').filter(l => l.trim()).forEach(l => { const m = l.match(/^([^=:]+?)\s*[=:]\s?(.*)$/); if (m) p.append(m[1].trim(), m[2]); else p.append(l.trim(), ''); });
    let qs = p.toString(); if (o.space) qs = qs.replace(/\+/g, '%20');
    if (!o.base.trim()) return qs ? '?' + qs : '';
    try { const u = new URL(o.base.trim()); return u.origin + u.pathname + (u.search ? u.search + (qs ? '&' + qs : '') : qs ? '?' + qs : '') + u.hash; } catch { return o.base.trim() + (qs ? (o.base.includes('?') ? '&' : '?') + qs : ''); }
  } });
TB.add({ name: 'Query String Parser', desc: 'See every parameter in a URL, decoded', icon: 'link', pop: 101, html: true,
  sample: 'https://example.com/search?q=coffee+%26+tea&city=S%C3%A3o%20Paulo&tags=new&tags=sale&debug',
  run(s) {
    s = s.trim(); if (!s) return '';
    let qs = s; if (/^[a-z]+:\/\//i.test(s)) qs = new URL(s).search; else if (s.includes('?')) qs = s.slice(s.indexOf('?'));
    qs = qs.split('#')[0];
    const rows = [...new URLSearchParams(qs)];
    if (!rows.length) return { html: '<div class="note">No query parameters found.</div>' };
    return { html: U.table(['#', 'Key', 'Value (decoded)'], rows.map(([k, v], i) => [i + 1, k, v])), note: `${rows.length} parameters`, copy: JSON.stringify(Object.fromEntries(rows), null, 2) };
  } });
TB.add({ name: 'UTM Link Builder', desc: 'Campaign URLs with utm_source, medium and campaign', icon: 'link', pop: 94, noInput: true, wrap: true,
  options: [{ id: 'url', label: 'Website URL', value: 'https://example.com/landing', full: true }, { id: 'source', label: 'utm_source *', value: 'newsletter', placeholder: 'google, newsletter' }, { id: 'medium', label: 'utm_medium *', value: 'email', placeholder: 'cpc, email, social' }, { id: 'campaign', label: 'utm_campaign *', value: 'spring_sale' }, { id: 'term', label: 'utm_term', value: '' }, { id: 'content', label: 'utm_content', value: '' }, { id: 'id', label: 'utm_id', value: '' }],
  run(s, o) {
    if (!o.url.trim()) throw new Error('Enter the website URL');
    const u = parseUrl(o.url);
    ['source', 'medium', 'campaign', 'term', 'content', 'id'].forEach(k => { if (o[k].trim()) u.searchParams.set('utm_' + k, o[k].trim()); else u.searchParams.delete('utm_' + k); });
    const miss = ['source', 'medium', 'campaign'].filter(k => !o[k].trim());
    return { out: u.toString(), note: miss.length ? `Recommended fields missing: ${miss.map(m => 'utm_' + m).join(', ')}` : 'Ready to share.' };
  } });

/* ---------------- HTTP requests & code generation ---------------- */
function shellSplit(cmd) {
  cmd = cmd.replace(/\\\r?\n/g, ' ').replace(/\^\r?\n/g, ' ').replace(/`\r?\n/g, ' ');
  const out = []; let cur = '', q = null, has = false;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (q === "'") { if (c === "'") q = null; else cur += c; continue; }
    if (q === '$') { if (c === "'") q = null; else if (c === '\\') { const n = cmd[++i]; cur += { n: '\n', t: '\t', r: '\r', "'": "'", '\\': '\\', '"': '"' }[n] ?? '\\' + n; } else cur += c; continue; }
    if (q === '"') { if (c === '"') q = null; else if (c === '\\' && /["\\$`]/.test(cmd[i + 1])) cur += cmd[++i]; else cur += c; continue; }
    if (c === '$' && cmd[i + 1] === "'") { q = '$'; i++; has = true; continue; }
    if (c === "'" || c === '"') { q = c; has = true; continue; }
    if (c === '\\' && i + 1 < cmd.length) { cur += cmd[++i]; has = true; continue; }
    if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ''; has = false; continue; }
    cur += c; has = true;
  }
  if (q) throw new Error('Unclosed quote in command');
  if (cur || has) out.push(cur);
  return out;
}
function parseCurl(cmd) {
  const a = shellSplit(cmd.trim()); if (!a.length) throw new Error('Paste a curl command');
  if (!/^curl(\.exe)?$/i.test(a[0])) throw new Error('Command must start with curl');
  const r = { method: null, url: '', headers: [], body: null, form: [] }; let get = false; const data = [];
  const WITH_ARG = new Set(['-o', '--output', '-m', '--max-time', '--connect-timeout', '-w', '--write-out', '--retry', '-x', '--proxy', '--cacert', '--cert', '--key', '-c', '--cookie-jar', '-r', '--range', '--limit-rate', '-T', '--upload-file', '--resolve', '-K', '--config']);
  for (let i = 1; i < a.length; i++) {
    let t = a[i], v;
    const eq = t.match(/^(--[\w-]+)=(.*)$/s); if (eq) { t = eq[1]; v = eq[2]; }
    const next = () => v !== undefined ? v : a[++i];
    if (/^-[A-Za-z]./.test(t) && !t.startsWith('--') && ['-X', '-H', '-d', '-u', '-A', '-b', '-e', '-F'].includes(t.slice(0, 2))) { v = t.slice(2); t = t.slice(0, 2); }
    switch (t) {
      case '-X': case '--request': r.method = next().toUpperCase(); break;
      case '-H': case '--header': { const h = next(); const k = h.indexOf(':'); if (k > 0) r.headers.push([h.slice(0, k).trim(), h.slice(k + 1).trim()]); break; }
      case '-d': case '--data': case '--data-raw': case '--data-binary': case '--data-ascii': data.push(next()); break;
      case '--data-urlencode': { const d = next(); const k = d.indexOf('='); data.push(k >= 0 ? d.slice(0, k + 1) + encodeURIComponent(d.slice(k + 1)) : encodeURIComponent(d)); break; }
      case '--json': data.push(next()); if (!r.headers.some(h => /^content-type$/i.test(h[0]))) r.headers.push(['Content-Type', 'application/json']); r.headers.push(['Accept', 'application/json']); break;
      case '-u': case '--user': r.headers.push(['Authorization', 'Basic ' + btoa(unescape(encodeURIComponent(next())))]); break;
      case '-A': case '--user-agent': r.headers.push(['User-Agent', next()]); break;
      case '-b': case '--cookie': r.headers.push(['Cookie', next()]); break;
      case '-e': case '--referer': r.headers.push(['Referer', next()]); break;
      case '-F': case '--form': { const f = next(); const k = f.indexOf('='); r.form.push([f.slice(0, k), f.slice(k + 1)]); break; }
      case '-G': case '--get': get = true; break;
      case '-I': case '--head': r.method = 'HEAD'; break;
      case '--url': r.url = next(); break;
      default:
        if (WITH_ARG.has(t)) { next(); break; }
        if (!t.startsWith('-') && !r.url) r.url = t;
    }
  }
  if (!r.url) throw new Error('No URL found in the command');
  if (data.length) { if (get) r.url += (r.url.includes('?') ? '&' : '?') + data.join('&'); else r.body = data.join('&'); }
  if (!r.method) r.method = r.body != null || r.form.length ? 'POST' : 'GET';
  if (r.body != null && !r.headers.some(h => /^content-type$/i.test(h[0])) && !r.form.length) r.headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
  return r;
}
const sq = s => "'" + String(s).replace(/'/g, "'\\''") + "'";
const isJsonBody = r => { if (r.body == null) return false; try { const v = JSON.parse(r.body); return typeof v === 'object' && v !== null; } catch { return false; } };
const pyStr = s => JSON.stringify(s);
function codegen(r, target) {
  const H = r.headers.filter(([k]) => k), json = isJsonBody(r), body = r.body;
  const hObj = Object.fromEntries(H);
  const jsHeaders = ind => JSON.stringify(hObj, null, 2).replace(/\n/g, '\n' + ind);
  switch (target) {
    case 'curl': {
      const parts = ['curl' + (r.method !== 'GET' && !(r.method === 'POST' && (body != null || r.form.length)) ? ` -X ${r.method}` : ''), sq(r.url)];
      H.forEach(([k, v]) => parts.push(`-H ${sq(k + ': ' + v)}`));
      r.form.forEach(([k, v]) => parts.push(`-F ${sq(k + '=' + v)}`));
      if (body != null && body !== '') parts.push(`--data-raw ${sq(body)}`);
      return parts.join(' \\\n  ');
    }
    case 'fetch': case 'node': {
      const opts = [`  method: ${JSON.stringify(r.method)}`];
      if (H.length) opts.push(`  headers: ${jsHeaders('  ')}`);
      if (r.form.length) opts.push('  body: form');
      else if (body != null && body !== '') opts.push(`  body: ${json ? 'JSON.stringify(' + JSON.stringify(JSON.parse(body), null, 2).replace(/\n/g, '\n  ') + ')' : JSON.stringify(body)}`);
      const pre = r.form.length ? `const form = new FormData();\n${r.form.map(([k, v]) => `form.append(${JSON.stringify(k)}, ${v.startsWith('@') ? `/* file: ${v.slice(1)} */ new Blob()` : JSON.stringify(v)});`).join('\n')}\n\n` : '';
      return `${pre}const response = await fetch(${JSON.stringify(r.url)}, {\n${opts.join(',\n')}\n});\n\nif (!response.ok) throw new Error(\`HTTP \${response.status}\`);\nconst data = await response.${/json/i.test(hObj.Accept || hObj.accept || '') || json ? 'json' : 'text'}();\nconsole.log(data);`;
    }
    case 'axios': {
      const opts = [`  method: ${JSON.stringify(r.method.toLowerCase())}`, `  url: ${JSON.stringify(r.url)}`];
      if (H.length) opts.push(`  headers: ${jsHeaders('  ')}`);
      if (body != null && body !== '') opts.push(`  data: ${json ? JSON.stringify(JSON.parse(body), null, 2).replace(/\n/g, '\n  ') : JSON.stringify(body)}`);
      return `import axios from 'axios';\n\nconst { data } = await axios({\n${opts.join(',\n')}\n});\nconsole.log(data);`;
    }
    case 'python': {
      const lines = ['import requests', '', `url = ${pyStr(r.url)}`];
      if (H.length) lines.push(`headers = {\n${H.map(([k, v]) => `    ${pyStr(k)}: ${pyStr(v)}`).join(',\n')}\n}`);
      let arg = '';
      if (json) { lines.push(`payload = ${JSON.stringify(JSON.parse(body), null, 4).replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None')}`); arg = ', json=payload'; }
      else if (body != null && body !== '') { lines.push(`payload = ${pyStr(body)}`); arg = ', data=payload'; }
      if (r.form.length) { lines.push(`files = {\n${r.form.map(([k, v]) => `    ${pyStr(k)}: ${v.startsWith('@') ? `open(${pyStr(v.slice(1))}, "rb")` : `(None, ${pyStr(v)})`}`).join(',\n')}\n}`); arg += ', files=files'; }
      lines.push('', `response = requests.request(${pyStr(r.method)}, url${H.length ? ', headers=headers' : ''}${arg}, timeout=30)`, 'response.raise_for_status()', 'print(response.text)');
      return lines.join('\n');
    }
    case 'go': {
      const hasBody = body != null && body !== '';
      return `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"${hasBody ? '\n\t"strings"' : ''}\n)\n\nfunc main() {\n\t${hasBody ? `body := strings.NewReader(${'`' + body.replace(/`/g, '` + "`" + `') + '`'})\n\t` : ''}req, err := http.NewRequest(${JSON.stringify(r.method)}, ${JSON.stringify(r.url)}, ${hasBody ? 'body' : 'nil'})\n\tif err != nil {\n\t\tpanic(err)\n\t}\n${H.map(([k, v]) => `\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`).join('\n')}${H.length ? '\n' : ''}\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tpanic(err)\n\t}\n\tdefer resp.Body.Close()\n\n\tdata, _ := io.ReadAll(resp.Body)\n\tfmt.Println(resp.Status)\n\tfmt.Println(string(data))\n}`;
    }
    case 'php': {
      const php = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
      const o = [`    CURLOPT_URL => ${php(r.url)}`, '    CURLOPT_RETURNTRANSFER => true', `    CURLOPT_CUSTOMREQUEST => ${php(r.method)}`];
      if (H.length) o.push(`    CURLOPT_HTTPHEADER => [\n${H.map(([k, v]) => `        ${php(k + ': ' + v)}`).join(',\n')}\n    ]`);
      if (body != null && body !== '') o.push(`    CURLOPT_POSTFIELDS => ${php(body)}`);
      return `<?php\n$ch = curl_init();\ncurl_setopt_array($ch, [\n${o.join(',\n')},\n]);\n\n$response = curl_exec($ch);\nif ($response === false) {\n    throw new Exception(curl_error($ch));\n}\ncurl_close($ch);\necho $response;`;
    }
    case 'httpie': {
      const parts = ['http'];
      if (body != null && body !== '') parts.push(`--raw ${sq(body)}`);
      if (r.form.length) parts.push('--form');
      parts.push(r.method, sq(r.url));
      H.forEach(([k, v]) => parts.push(sq(`${k}:${v}`)));
      r.form.forEach(([k, v]) => parts.push(sq(v.startsWith('@') ? `${k}@${v.slice(1)}` : `${k}=${v}`)));
      return parts.join(' ');
    }
  }
}
U.codegen = codegen;
const TARGETS = [['fetch', 'JavaScript fetch'], ['axios', 'Axios'], ['python', 'Python requests'], ['go', 'Go net/http'], ['php', 'PHP cURL'], ['httpie', 'HTTPie'], ['curl', 'cURL (normalized)']];
TB.add({ name: 'cURL Converter', desc: 'Turn a cURL command into fetch, Axios, Python, Go or PHP', icon: 'terminal', pop: 17,
  options: [{ id: 'to', label: 'Convert to', type: 'select', options: TARGETS, value: 'fetch' }],
  sample: `curl -X POST 'https://api.example.com/v1/users?notify=true' \\\n  -H 'Authorization: Bearer TOKEN' \\\n  -H 'Content-Type: application/json' \\\n  -d '{"name":"Ada","roles":["admin"],"active":true}'`,
  run: (s, o) => s.trim() ? codegen(parseCurl(s), o.to) : '' });

function requestForm(el, onChange, initial = {}) {
  el.innerHTML = `<div class="opts"><label class="field"><span>METHOD</span><select class="inp" id="rm">${['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map(m => `<option ${m === (initial.method || 'GET') ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label class="field wide"><span>URL</span><input class="inp mono" id="ru" value="${U.esc(initial.url || 'https://jsonplaceholder.typicode.com/posts/1')}" spellcheck="false"></label></div>
    <div class="panes"><div class="pane"><div class="pane-h"><span>HEADERS (one “Name: value” per line)</span></div><textarea class="io short" id="rh" spellcheck="false">${U.esc(initial.headers ?? 'Accept: application/json')}</textarea>
      <div class="pane-h" style="margin-top:12px"><span>BODY</span></div><textarea class="io short" id="rb" spellcheck="false" placeholder='{"title": "hello"}'>${U.esc(initial.body || '')}</textarea></div>
      <div class="pane" id="rout"></div></div>`;
  const $ = s => el.querySelector(s);
  const get = () => ({ method: $('#rm').value, url: $('#ru').value.trim(), headers: $('#rh').value.split('\n').map(l => { const k = l.indexOf(':'); return k > 0 ? [l.slice(0, k).trim(), l.slice(k + 1).trim()] : null; }).filter(Boolean), body: $('#rb').value === '' || ['GET', 'HEAD'].includes($('#rm').value) ? null : $('#rb').value, form: [] });
  el.querySelectorAll('#rm,#ru,#rh,#rb').forEach(f => f.addEventListener('input', () => onChange(get())));
  return { get, out: $('#rout') };
}
const genTool = (name, desc, target, pop, icon = 'code') => TB.add({ name, desc, icon, pop,
  render(el) {
    const f = requestForm(el, r => upd(r), { method: 'POST', url: 'https://api.example.com/v1/items', headers: 'Content-Type: application/json\nAuthorization: Bearer YOUR_TOKEN', body: '{\n  "name": "Desk lamp",\n  "price": 39.5\n}' });
    f.out.innerHTML = `<div class="pane-h"><span>CODE</span><div class="pane-acts"><button class="btn sm" id="gc">Copy</button></div></div><textarea class="io" id="go" readonly spellcheck="false"></textarea>`;
    const upd = r => { el.querySelector('#go').value = r.url ? codegen(r, target) : 'Enter a URL'; };
    el.querySelector('#gc').onclick = () => U.copy(el.querySelector('#go').value);
    upd(f.get());
  } });
genTool('cURL Generator', 'Build a cURL command from a request form', 'curl', 102, 'terminal');
genTool('fetch() Code Generator', 'JavaScript fetch code for any request', 'fetch', 72);
genTool('Axios Code Generator', 'Axios request code for any request', 'axios', 103);
genTool('HTTPie Command Generator', 'HTTPie commands for any request', 'httpie', 104, 'terminal');

TB.add({ name: 'HTTP Client', desc: 'Send GET, POST, PUT, PATCH and DELETE requests from your browser', icon: 'globe', pop: 19,
  render(el) {
    const f = requestForm(el, () => {});
    f.out.innerHTML = `<div class="pane-h"><span>RESPONSE</span><div class="pane-acts"><button class="btn sm primary" id="hs">Send request</button><button class="btn sm" id="hc">Copy body</button></div></div>
      <div id="hm" class="note" style="margin:0 0 6px"></div><textarea class="io" id="hb" readonly spellcheck="false" placeholder="The response will appear here."></textarea>
      <details style="margin-top:10px"><summary class="lbl2" style="cursor:pointer">RESPONSE HEADERS</summary><div id="hh"></div></details>
      <p class="note">Requests go straight from your browser to the server you name. Servers that don't allow cross-origin requests (CORS) will be blocked by the browser.</p>`;
    const $ = s => el.querySelector(s);
    let ctrl;
    $('#hs').onclick = async () => {
      const r = f.get(); if (!r.url) return;
      if (ctrl) ctrl.abort(); ctrl = new AbortController();
      $('#hm').className = 'note'; $('#hm').textContent = 'Sending…'; $('#hb').value = ''; $('#hh').innerHTML = '';
      const t0 = performance.now();
      try {
        const res = await fetch(r.url, { method: r.method, headers: r.headers, body: r.body, signal: ctrl.signal });
        const txt = await res.text(), ms = Math.round(performance.now() - t0);
        let pretty = txt; try { pretty = JSON.stringify(JSON.parse(txt), null, 2); } catch {}
        $('#hb').value = pretty;
        $('#hm').innerHTML = `<span class="badge ${res.ok ? 'ok' : res.status < 500 ? 'warn' : 'bad'}">${res.status} ${U.esc(res.statusText)}</span>  ${ms} ms · ${U.fmtBytes(U.enc(txt).length)}`;
        $('#hh').innerHTML = U.kv([...res.headers]);
      } catch (e) { if (e.name === 'AbortError') return; $('#hm').className = 'note err'; $('#hm').textContent = `Request failed: ${e.message}. The server may be unreachable or may block cross-origin requests (CORS).`; }
    };
    $('#hc').onclick = () => U.copy($('#hb').value);
    kvCopy(el);
    return () => ctrl && ctrl.abort();
  } });

/* ---------------- references ---------------- */
const STATUS = [[100, 'Continue', 'The server got the request headers; the client should send the body.'], [101, 'Switching Protocols', 'The server is switching protocols, e.g. to WebSocket.'], [103, 'Early Hints', 'Preload hints sent before the final response.'],
  [200, 'OK', 'The request succeeded.'], [201, 'Created', 'A new resource was created (usually after POST/PUT).'], [202, 'Accepted', 'Accepted for processing, which has not finished yet.'], [203, 'Non-Authoritative Information', 'Returned metadata comes from a copy, not the origin.'], [204, 'No Content', 'Success with no response body.'], [205, 'Reset Content', 'Success; the client should reset the document view.'], [206, 'Partial Content', 'Only part of the resource, in response to a Range header.'],
  [300, 'Multiple Choices', 'Several representations are available.'], [301, 'Moved Permanently', 'The resource has a new permanent URL. Clients may change POST to GET.'], [302, 'Found', 'Temporary redirect. Clients may change POST to GET.'], [303, 'See Other', 'Fetch the result from another URL with GET.'], [304, 'Not Modified', 'The cached copy is still valid.'], [307, 'Temporary Redirect', 'Temporary redirect that keeps the method and body.'], [308, 'Permanent Redirect', 'Permanent redirect that keeps the method and body.'],
  [400, 'Bad Request', 'The request is malformed or invalid.'], [401, 'Unauthorized', 'Authentication is missing or invalid.'], [402, 'Payment Required', 'Reserved; sometimes used by paid APIs.'], [403, 'Forbidden', 'Authenticated but not allowed.'], [404, 'Not Found', 'No resource at this URL.'], [405, 'Method Not Allowed', 'The method is not supported for this resource.'], [406, 'Not Acceptable', 'No representation matches the Accept headers.'], [407, 'Proxy Authentication Required', 'Authenticate with the proxy first.'], [408, 'Request Timeout', 'The server timed out waiting for the request.'], [409, 'Conflict', 'The request conflicts with the current state (e.g. edit conflict).'], [410, 'Gone', 'The resource was deliberately removed.'], [411, 'Length Required', 'A Content-Length header is required.'], [412, 'Precondition Failed', 'An If-* precondition failed.'], [413, 'Content Too Large', 'The request body is too large.'], [414, 'URI Too Long', 'The URL is too long.'], [415, 'Unsupported Media Type', 'The Content-Type is not supported.'], [416, 'Range Not Satisfiable', 'The requested range is outside the resource.'], [417, 'Expectation Failed', 'The Expect header cannot be met.'], [418, "I'm a teapot", 'An April Fools joke code (RFC 2324).'], [421, 'Misdirected Request', 'The request went to a server that cannot answer it.'], [422, 'Unprocessable Content', 'Well-formed, but semantically invalid (validation errors).'], [423, 'Locked', 'The resource is locked (WebDAV).'], [424, 'Failed Dependency', 'A previous request failed (WebDAV).'], [425, 'Too Early', 'The server will not risk processing a replayable request.'], [426, 'Upgrade Required', 'Switch to another protocol.'], [428, 'Precondition Required', 'The request must be conditional.'], [429, 'Too Many Requests', 'Rate limit exceeded; check Retry-After.'], [431, 'Request Header Fields Too Large', 'Headers are too large.'], [451, 'Unavailable For Legal Reasons', 'Blocked for legal reasons.'],
  [500, 'Internal Server Error', 'A generic server failure.'], [501, 'Not Implemented', 'The server does not support this functionality.'], [502, 'Bad Gateway', 'An upstream server returned an invalid response.'], [503, 'Service Unavailable', 'Overloaded or down for maintenance.'], [504, 'Gateway Timeout', 'An upstream server did not respond in time.'], [505, 'HTTP Version Not Supported', 'The HTTP version is not supported.'], [507, 'Insufficient Storage', 'The server cannot store the representation (WebDAV).'], [508, 'Loop Detected', 'An infinite loop was detected (WebDAV).'], [511, 'Network Authentication Required', 'Log in to the network first (captive portal).']]
  .map(([c, n, d]) => [String(c), n, c < 200 ? 'Informational' : c < 300 ? 'Success' : c < 400 ? 'Redirect' : c < 500 ? 'Client error' : 'Server error', d]);
TB.add({ name: 'HTTP Status Codes', desc: 'Every status code with its meaning and usage', icon: 'globe', pop: 24, ref: { cols: ['Code', 'Name', 'Class', 'Meaning'], rows: STATUS } });
const MIME = 'aac audio/aac|abw application/x-abiword|apng image/apng|arc application/x-freearc|avif image/avif|avi video/x-msvideo|azw application/vnd.amazon.ebook|bin application/octet-stream|bmp image/bmp|bz application/x-bzip|bz2 application/x-bzip2|cda application/x-cdf|csh application/x-csh|css text/css|csv text/csv|doc application/msword|docx application/vnd.openxmlformats-officedocument.wordprocessingml.document|eot application/vnd.ms-fontobject|epub application/epub+zip|gz application/gzip|gif image/gif|htm text/html|html text/html|ico image/vnd.microsoft.icon|ics text/calendar|jar application/java-archive|jpeg image/jpeg|jpg image/jpeg|js text/javascript|json application/json|jsonld application/ld+json|md text/markdown|mid audio/midi|midi audio/midi|mjs text/javascript|mp3 audio/mpeg|mp4 video/mp4|mpeg video/mpeg|mpkg application/vnd.apple.installer+xml|odp application/vnd.oasis.opendocument.presentation|ods application/vnd.oasis.opendocument.spreadsheet|odt application/vnd.oasis.opendocument.text|oga audio/ogg|ogv video/ogg|ogx application/ogg|opus audio/ogg|otf font/otf|png image/png|pdf application/pdf|php application/x-httpd-php|ppt application/vnd.ms-powerpoint|pptx application/vnd.openxmlformats-officedocument.presentationml.presentation|rar application/vnd.rar|rtf application/rtf|sh application/x-sh|svg image/svg+xml|tar application/x-tar|tif image/tiff|tiff image/tiff|ts video/mp2t|ttf font/ttf|txt text/plain|vsd application/vnd.visio|wasm application/wasm|wav audio/wav|weba audio/webm|webm video/webm|webmanifest application/manifest+json|webp image/webp|woff font/woff|woff2 font/woff2|xhtml application/xhtml+xml|xls application/vnd.ms-excel|xlsx application/vnd.openxmlformats-officedocument.spreadsheetml.sheet|xml application/xml|xul application/vnd.mozilla.xul+xml|yaml application/yaml|yml application/yaml|zip application/zip|7z application/x-7z-compressed|heic image/heic|mov video/quicktime|mkv video/x-matroska|flac audio/flac|m4a audio/mp4|apk application/vnd.android.package-archive|exe application/vnd.microsoft.portable-executable|dmg application/x-apple-diskimage|iso application/x-iso9660-image|sql application/sql|toml application/toml|graphql application/graphql'.split('|').map(x => { const [e, m] = x.split(' '); return ['.' + e, m, m.split('/')[0]]; });
TB.add({ name: 'MIME Type Lookup', desc: 'Find the MIME type for an extension, or the reverse', icon: 'doc', pop: 80, ref: { cols: ['Extension', 'MIME type', 'Kind'], rows: MIME, copyCol: 1 }, monoCols: [0] });
const HEADERS = [['Accept', 'Request', 'Media types the client can handle, e.g. application/json'], ['Accept-Encoding', 'Request', 'Compression the client supports: gzip, br, zstd'], ['Accept-Language', 'Request', 'Preferred languages, e.g. en-IN,en;q=0.9'], ['Authorization', 'Request', 'Credentials: Bearer <token> or Basic <base64>'], ['Cache-Control', 'Both', 'Caching rules: no-store, max-age=3600, private, immutable'], ['Connection', 'Both', 'keep-alive or close (HTTP/1.1 only)'], ['Content-Disposition', 'Response', 'attachment; filename="report.pdf" triggers a download'], ['Content-Encoding', 'Both', 'Compression applied to the body'], ['Content-Language', 'Response', 'Language of the content'], ['Content-Length', 'Both', 'Body size in bytes'], ['Content-Security-Policy', 'Response', 'Restricts which scripts, styles and frames may load'], ['Content-Type', 'Both', 'Media type of the body, e.g. application/json; charset=utf-8'], ['Cookie', 'Request', 'Cookies previously set by the server'], ['Cross-Origin-Opener-Policy', 'Response', 'Isolates the browsing context (same-origin)'], ['Cross-Origin-Resource-Policy', 'Response', 'Who may embed the resource'], ['Date', 'Both', 'When the message was sent'], ['ETag', 'Response', 'Version identifier for caching and conditional requests'], ['Expires', 'Response', 'Absolute expiry time (superseded by max-age)'], ['Forwarded', 'Request', 'Client info added by proxies (standard form of X-Forwarded-*)'], ['Host', 'Request', 'Target host and port; required in HTTP/1.1'], ['If-Match', 'Request', 'Only act if the ETag matches (optimistic locking)'], ['If-Modified-Since', 'Request', 'Return 304 if unchanged since this date'], ['If-None-Match', 'Request', 'Return 304 if the ETag still matches'], ['Last-Modified', 'Response', 'When the resource last changed'], ['Link', 'Response', 'Related resources, e.g. preload hints or pagination'], ['Location', 'Response', 'Redirect target, or URL of a created resource'], ['Origin', 'Request', 'Origin that started a cross-origin request'], ['Permissions-Policy', 'Response', 'Enables or disables browser features (camera, geolocation…)'], ['Range', 'Request', 'Request part of a resource: bytes=0-1023'], ['Referer', 'Request', 'The page that linked to this request'], ['Referrer-Policy', 'Response', 'How much referrer information to send'], ['Retry-After', 'Response', 'How long to wait after 429 or 503'], ['Server', 'Response', 'Server software'], ['Set-Cookie', 'Response', 'Store a cookie: name=value; HttpOnly; Secure; SameSite=Lax'], ['Strict-Transport-Security', 'Response', 'Force HTTPS: max-age=31536000; includeSubDomains'], ['Transfer-Encoding', 'Both', 'chunked body framing (HTTP/1.1)'], ['Upgrade', 'Both', 'Switch protocols, e.g. websocket'], ['User-Agent', 'Request', 'Client software identification'], ['Vary', 'Response', 'Request headers that change the response (for caches)'], ['WWW-Authenticate', 'Response', 'Authentication scheme required after 401'], ['Access-Control-Allow-Origin', 'Response', 'CORS: which origins may read the response'], ['Access-Control-Allow-Methods', 'Response', 'CORS: allowed methods for preflight'], ['Access-Control-Allow-Headers', 'Response', 'CORS: allowed request headers'], ['Access-Control-Allow-Credentials', 'Response', 'CORS: whether cookies/auth may be sent'], ['Access-Control-Max-Age', 'Response', 'CORS: how long to cache the preflight'], ['Access-Control-Request-Method', 'Request', 'CORS preflight: the method that will be used'], ['X-Content-Type-Options', 'Response', 'nosniff stops MIME-type sniffing'], ['X-Frame-Options', 'Response', 'DENY or SAMEORIGIN against clickjacking (prefer CSP frame-ancestors)'], ['X-Forwarded-For', 'Request', 'Original client IP behind proxies'], ['X-Request-ID', 'Both', 'Correlation ID for tracing a request']];
TB.add({ name: 'HTTP Headers Reference', desc: 'What every common request and response header does', icon: 'globe', pop: 105, ref: { cols: ['Header', 'Sent in', 'Purpose'], rows: HEADERS } });
const GIT = [['git init', 'Start', 'Create a new repository in the current folder'], ['git clone <url>', 'Start', 'Copy a remote repository'], ['git status', 'Inspect', 'Show changed, staged and untracked files'], ['git diff', 'Inspect', 'Unstaged changes'], ['git diff --staged', 'Inspect', 'Staged changes'], ['git log --oneline --graph --all', 'Inspect', 'Compact history of every branch'], ['git show <commit>', 'Inspect', 'Show one commit and its diff'], ['git blame <file>', 'Inspect', 'Who last changed each line'], ['git add <file>', 'Commit', 'Stage a file'], ['git add -p', 'Commit', 'Stage changes hunk by hunk'], ['git commit -m "msg"', 'Commit', 'Commit staged changes'], ['git commit --amend', 'Commit', 'Change the last commit (message or content)'], ['git branch', 'Branch', 'List branches'], ['git switch -c <name>', 'Branch', 'Create and switch to a branch'], ['git switch <name>', 'Branch', 'Switch branches'], ['git branch -d <name>', 'Branch', 'Delete a merged branch'], ['git merge <branch>', 'Branch', 'Merge another branch into the current one'], ['git rebase <branch>', 'Branch', 'Replay your commits on top of another branch'], ['git cherry-pick <commit>', 'Branch', 'Apply one commit onto the current branch'], ['git remote -v', 'Remote', 'List remotes'], ['git fetch', 'Remote', 'Download remote changes without merging'], ['git pull --rebase', 'Remote', 'Fetch and rebase your work on top'], ['git push -u origin <branch>', 'Remote', 'Push and set upstream'], ['git push --force-with-lease', 'Remote', 'Force-push only if nobody else pushed meanwhile'], ['git stash', 'Stash', 'Shelve uncommitted changes'], ['git stash pop', 'Stash', 'Restore the latest stash'], ['git stash list', 'Stash', 'List stashes'], ['git tag v1.0.0', 'Tag', 'Tag the current commit'], ['git push --tags', 'Tag', 'Push tags'], ['git restore <file>', 'Undo', 'Discard unstaged changes to a file'], ['git restore --staged <file>', 'Undo', 'Unstage a file, keeping changes'], ['git reset --soft HEAD~1', 'Undo', 'Undo the last commit, keep changes staged'], ['git reset --mixed HEAD~1', 'Undo', 'Undo the last commit, keep changes unstaged'], ['git reset --hard HEAD~1', 'Undo', 'Undo the last commit and DELETE its changes'], ['git revert <commit>', 'Undo', 'Make a new commit that undoes an old one (safe for shared branches)'], ['git reflog', 'Undo', 'Every place HEAD has been: recover "lost" commits'], ['git clean -fd', 'Undo', 'Delete untracked files and folders (careful)'], ['git commit --fixup <commit> && git rebase -i --autosquash <base>', 'Undo', 'Fold a fix into an earlier commit'], ['git bisect start / good / bad', 'Debug', 'Binary-search for the commit that broke something'], ['git config --global user.name "Name"', 'Config', 'Set your name for commits'], ['git config --global init.defaultBranch main', 'Config', 'Default branch name for new repos']];
TB.add({ name: 'Git Command Reference', desc: 'Everyday git commands, with recipes for undoing mistakes', icon: 'git', pop: 33, ref: { cols: ['Command', 'Area', 'What it does'], rows: GIT } });
const CTRL = ['NUL Null', 'SOH Start of heading', 'STX Start of text', 'ETX End of text', 'EOT End of transmission', 'ENQ Enquiry', 'ACK Acknowledge', 'BEL Bell', 'BS Backspace', 'HT Horizontal tab', 'LF Line feed', 'VT Vertical tab', 'FF Form feed', 'CR Carriage return', 'SO Shift out', 'SI Shift in', 'DLE Data link escape', 'DC1 Device control 1 (XON)', 'DC2 Device control 2', 'DC3 Device control 3 (XOFF)', 'DC4 Device control 4', 'NAK Negative acknowledge', 'SYN Synchronous idle', 'ETB End of block', 'CAN Cancel', 'EM End of medium', 'SUB Substitute', 'ESC Escape', 'FS File separator', 'GS Group separator', 'RS Record separator', 'US Unit separator'];
TB.add({ name: 'ASCII Table', desc: 'All 128 ASCII characters in decimal, hex, octal and binary', icon: 'table', pop: 106,
  ref: () => ({ cols: ['Char', 'Dec', 'Hex', 'Oct', 'Binary', 'Description'], copyCol: 0, rows: Array.from({ length: 128 }, (_, i) => [i < 32 ? CTRL[i].split(' ')[0] : i === 32 ? 'SPACE' : i === 127 ? 'DEL' : String.fromCharCode(i), String(i), '0x' + i.toString(16).toUpperCase().padStart(2, '0'), i.toString(8).padStart(3, '0'), i.toString(2).padStart(8, '0'), i < 32 ? CTRL[i].split(' ').slice(1).join(' ') : i === 32 ? 'Space' : i === 127 ? 'Delete' : /[0-9]/.test(String.fromCharCode(i)) ? 'Digit' : /[A-Z]/.test(String.fromCharCode(i)) ? 'Uppercase letter' : /[a-z]/.test(String.fromCharCode(i)) ? 'Lowercase letter' : 'Punctuation / symbol']) }), monoCols: [1, 2, 3, 4] });

/* ---------------- Git helpers ---------------- */
const GI = {
  'Node': 'node_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\npnpm-debug.log*\n.npm/\n.yarn/cache\n.pnp.*\ndist/\nbuild/\ncoverage/\n.env\n.env.*.local\n*.tsbuildinfo',
  'Next.js': '.next/\nout/\nnext-env.d.ts\n.vercel/',
  'Vite / React': 'dist/\ndist-ssr/\n*.local\n.vite/',
  'Python': '__pycache__/\n*.py[cod]\n*.egg-info/\n.eggs/\nbuild/\ndist/\n.venv/\nvenv/\nenv/\n.pytest_cache/\n.mypy_cache/\n.ruff_cache/\n.coverage\nhtmlcov/\n.ipynb_checkpoints/\n.env',
  'Django': '*.log\nlocal_settings.py\ndb.sqlite3\nmedia/\nstaticfiles/',
  'Go': '*.exe\n*.exe~\n*.dll\n*.so\n*.dylib\n*.test\n*.out\nvendor/\ngo.work',
  'Rust': 'target/\n**/*.rs.bk\n*.pdb',
  'Java / Gradle / Maven': '*.class\n*.jar\n*.war\n*.log\ntarget/\nbuild/\n.gradle/\nout/\nhs_err_pid*',
  'C / C++': '*.o\n*.obj\n*.a\n*.lib\n*.so\n*.dll\n*.exe\nbuild/\ncmake-build-*/\nCMakeCache.txt\nCMakeFiles/',
  '.NET': 'bin/\nobj/\n*.user\n*.suo\n.vs/\nTestResults/\n*.nupkg',
  'PHP / Laravel': 'vendor/\n.env\nstorage/*.key\n/public/hot\n/public/storage\n.phpunit.result.cache',
  'Ruby / Rails': '*.gem\n.bundle/\nvendor/bundle\nlog/*\ntmp/*\n/db/*.sqlite3\n/public/assets\n.byebug_history',
  'Flutter / Dart': '.dart_tool/\n.packages\nbuild/\n.flutter-plugins\n.flutter-plugins-dependencies',
  'Terraform': '.terraform/\n*.tfstate\n*.tfstate.*\ncrash.log\n*.tfvars\n.terraform.lock.hcl',
  'Unity': '/[Ll]ibrary/\n/[Tt]emp/\n/[Oo]bj/\n/[Bb]uild/\n/[Bb]uilds/\n/[Ll]ogs/\n/[Uu]ser[Ss]ettings/\n*.csproj\n*.sln',
  'macOS': '.DS_Store\n.AppleDouble\n.LSOverride\n._*\n.Spotlight-V100\n.Trashes',
  'Windows': 'Thumbs.db\nehthumbs.db\nDesktop.ini\n$RECYCLE.BIN/\n*.lnk',
  'Linux': '*~\n.directory\n.Trash-*\n.nfs*',
  'VS Code': '.vscode/*\n!.vscode/settings.json\n!.vscode/tasks.json\n!.vscode/launch.json\n!.vscode/extensions.json\n*.code-workspace',
  'JetBrains IDEs': '.idea/\n*.iml\n*.ipr\n*.iws\nout/',
  'Vim / Emacs': '*.swp\n*.swo\n*~\n\\#*\\#\n.\\#*\nSession.vim',
  'Logs & secrets': '*.log\nlogs/\n.env\n.env.*\n!.env.example\n*.pem\n*.key\nsecrets.*',
};
TB.add({ name: '.gitignore Generator', desc: 'Combine templates for Node, Python, Go, Rust, Next.js, IDEs and operating systems', icon: 'git', pop: 27,
  render(el) {
    el.innerHTML = `<div class="opts">${Object.keys(GI).map(k => `<label class="check"><input type="checkbox" value="${U.esc(k)}" ${['Node', 'macOS', 'Windows', 'VS Code'].includes(k) ? 'checked' : ''}>${U.esc(k)}</label>`).join('')}</div>
      <div class="pane-h"><span>.gitignore</span><div class="pane-acts"><button class="btn sm" id="gc">Copy</button><button class="btn sm" id="gd">Download</button></div></div><textarea class="io" id="go" readonly></textarea>`;
    const $ = s => el.querySelector(s);
    const upd = () => { const sel = [...el.querySelectorAll('.opts input:checked')].map(c => c.value); const seen = new Set(); $('#go').value = sel.map(k => `# ${k}\n` + GI[k].split('\n').filter(l => { if (seen.has(l)) return false; seen.add(l); return true; }).join('\n')).join('\n\n') + '\n'; };
    el.addEventListener('change', upd);
    $('#gc').onclick = () => U.copy($('#go').value); $('#gd').onclick = () => U.download('.gitignore', $('#go').value);
    upd();
  } });
TB.add({ name: 'Conventional Commit Builder', desc: 'Well-formed commit messages with type, scope and breaking changes', icon: 'git', pop: 62, noInput: true, wrap: true,
  options: [{ id: 'type', label: 'Type', type: 'select', options: [['feat', 'feat: new feature'], ['fix', 'fix: bug fix'], ['docs', 'docs'], ['style', 'style'], ['refactor', 'refactor'], ['perf', 'perf'], ['test', 'test'], ['build', 'build'], ['ci', 'ci'], ['chore', 'chore'], ['revert', 'revert']], value: 'feat' }, { id: 'scope', label: 'Scope', value: 'auth', width: 120 }, { id: 'subject', label: 'Description', value: 'add password reset by email', wide: true }, { id: 'body', label: 'Body (optional)', type: 'textarea', full: true, value: '' }, { id: 'breaking', label: 'Breaking change', type: 'check' }, { id: 'bdesc', label: 'Breaking change details', value: '', wide: true }, { id: 'issues', label: 'Closes issues', value: '', placeholder: '#123, #456', width: 160 }],
  run(s, o) {
    if (!o.subject.trim()) throw new Error('Add a short description');
    let subj = o.subject.trim().replace(/\.$/, ''); subj = subj[0].toLowerCase() + subj.slice(1);
    const head = `${o.type}${o.scope.trim() ? `(${o.scope.trim()})` : ''}${o.breaking ? '!' : ''}: ${subj}`;
    const parts = [head];
    if (o.body.trim()) parts.push(o.body.trim().replace(/(.{1,72})(\s+|$)/g, '$1\n').trim());
    const foot = []; if (o.breaking) foot.push(`BREAKING CHANGE: ${o.bdesc.trim() || subj}`);
    if (o.issues.trim()) foot.push(...o.issues.split(/[,\s]+/).filter(Boolean).map(i => `Closes ${i.startsWith('#') ? i : '#' + i}`));
    if (foot.length) parts.push(foot.join('\n'));
    return { out: parts.join('\n\n'), note: head.length > 72 ? `⚠ Header is ${head.length} characters; aim for 72 or fewer.` : `Header: ${head.length}/72 characters` };
  } });
TB.add({ name: 'Git Branch Name Generator', desc: 'Clean branch names from a ticket and description', icon: 'git', pop: 107, noInput: true,
  options: [{ id: 'type', label: 'Type', type: 'select', options: ['feature', 'fix', 'hotfix', 'chore', 'docs', 'refactor', 'release', 'test'], value: 'feature' }, { id: 'ticket', label: 'Ticket', value: 'PROJ-142', width: 110 }, { id: 'desc', label: 'Description', value: 'Add CSV export to reports page', wide: true }, { id: 'sep', label: 'Word separator', type: 'select', options: [['-', 'hyphen'], ['_', 'underscore']], value: '-' }, { id: 'max', label: 'Max length', type: 'number', value: 50, min: 10 }],
  run(s, o) { const slug = o.desc.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, o.sep).replace(/^[-_]+|[-_]+$/g, ''); let name = `${o.type}/${o.ticket.trim() ? o.ticket.trim().replace(/[^\w-]/g, '') + o.sep : ''}${slug}`; if (name.length > o.max) name = name.slice(0, o.max).replace(/[-_/]+$/, ''); return { out: name, note: `git switch -c ${name}` }; } });

/* SemVer */
const SV_RE = /^\s*v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?\s*$/;
const svParse = s => { const m = String(s).match(SV_RE); if (!m) return null; return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ? m[4].split('.') : [], build: m[5] || '' }; };
const svStr = v => `${v.major}.${v.minor}.${v.patch}${v.pre.length ? '-' + v.pre.join('.') : ''}`;
const svCmp = (a, b) => {
  for (const k of ['major', 'minor', 'patch']) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
  if (!a.pre.length && !b.pre.length) return 0; if (!a.pre.length) return 1; if (!b.pre.length) return -1;
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const x = a.pre[i], y = b.pre[i]; if (x === undefined) return -1; if (y === undefined) return 1;
    const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
    if (nx && ny) { if (+x !== +y) return +x < +y ? -1 : 1; } else if (nx) return -1; else if (ny) return 1; else if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};
function svBump(v, kind, id = 'beta') {
  const n = { ...v, pre: [...v.pre] };
  if (kind === 'major') { if (!(n.pre.length && n.minor === 0 && n.patch === 0)) n.major++; n.minor = 0; n.patch = 0; n.pre = []; }
  else if (kind === 'minor') { if (!(n.pre.length && n.patch === 0)) n.minor++; n.patch = 0; n.pre = []; }
  else if (kind === 'patch') { if (!n.pre.length) n.patch++; n.pre = []; }
  else if (kind === 'premajor') { n.major++; n.minor = 0; n.patch = 0; n.pre = [id, '0']; }
  else if (kind === 'preminor') { n.minor++; n.patch = 0; n.pre = [id, '0']; }
  else if (kind === 'prepatch') { n.patch++; n.pre = [id, '0']; }
  else if (kind === 'prerelease') { if (!n.pre.length) { n.patch++; n.pre = [id, '0']; } else { const last = n.pre[n.pre.length - 1]; if (/^\d+$/.test(last)) n.pre[n.pre.length - 1] = String(+last + 1); else n.pre.push('0'); } }
  return svStr(n);
}
function svSatisfies(ver, range) {
  const v = svParse(ver); if (!v) throw new Error('Invalid version');
  const partial = s => { const m = s.trim().replace(/^v/, '').match(/^(\d+|[xX*])?(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([\w.-]+))?$/); if (!m) throw new Error(`Cannot parse “${s}”`); const p = [m[1], m[2], m[3]].map(x => x === undefined || /[xX*]/.test(x) ? null : +x); return { p, pre: m[4] ? m[4].split('.') : [] }; };
  const V = (a, b, c, pre = []) => ({ major: a, minor: b, patch: c, pre });
  const sets = range.split('||').map(r => {
    r = r.trim().replace(/\s*-\s+/, ' - ').replace(/(>=|<=|>|<|=|\^|~)\s+/g, '$1');
    const cmp = [];
    const hy = r.match(/^(\S+)\s+-\s+(\S+)$/);
    if (hy) { const a = partial(hy[1]), b = partial(hy[2]); cmp.push(['>=', V(a.p[0] ?? 0, a.p[1] ?? 0, a.p[2] ?? 0, a.pre)]); if (b.p[0] === null) {} else if (b.p[1] === null) cmp.push(['<', V(b.p[0] + 1, 0, 0, ['0'])]); else if (b.p[2] === null) cmp.push(['<', V(b.p[0], b.p[1] + 1, 0, ['0'])]); else cmp.push(['<=', V(...b.p, b.pre)]); return cmp; }
    for (const tok of r.split(/\s+/).filter(Boolean)) {
      const m = tok.match(/^(>=|<=|>|<|=|\^|~>?|)(.*)$/); const op = m[1], { p, pre } = partial(m[2] || '*'); const [a, b, c] = p;
      if (op === '^') { if (a === null) continue; const lo = V(a, b ?? 0, c ?? 0, pre); let hi; if (a > 0 || b === null) hi = V(a + 1, 0, 0, ['0']); else if (b > 0 || c === null) hi = V(0, b + 1, 0, ['0']); else hi = V(0, 0, c + 1, ['0']); cmp.push(['>=', lo], ['<', hi]); }
      else if (op === '~' || op === '~>') { if (a === null) continue; cmp.push(['>=', V(a, b ?? 0, c ?? 0, pre)], ['<', b === null ? V(a + 1, 0, 0, ['0']) : V(a, b + 1, 0, ['0'])]); }
      else if (a === null) continue;
      else if (b === null || c === null) {
        const lo = V(a, b ?? 0, 0), hi = b === null ? V(a + 1, 0, 0, ['0']) : V(a, b + 1, 0, ['0']);
        if (op === '' || op === '=') cmp.push(['>=', lo], ['<', hi]);
        else if (op === '>') cmp.push(['>=', { ...hi, pre: [] }]);
        else if (op === '>=') cmp.push(['>=', lo]);
        else if (op === '<') cmp.push(['<', { ...lo, pre: ['0'] }]);
        else if (op === '<=') cmp.push(['<', hi]);
      } else cmp.push([op || '=', V(a, b, c, pre)]);
    }
    return cmp.filter(Boolean);
  });
  const test = ([op, w]) => { const c = svCmp(v, w); return op === '>=' ? c >= 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : op === '<' ? c < 0 : c === 0; };
  // npm rule: a pre-release only matches if some comparator in the set names a pre-release of the same x.y.z
  const realPre = w => w.pre.length && !(w.pre.length === 1 && w.pre[0] === '0');
  return sets.some(set => set.every(test) && (!v.pre.length || set.some(([, w]) => realPre(w) && w.major === v.major && w.minor === v.minor && w.patch === v.patch)));
}
TB.add({ name: 'SemVer Calculator', desc: 'Parse, compare and bump versions; check npm ranges', icon: 'git', pop: 68,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>VERSION</span><input class="inp mono" id="sv" value="1.4.2-beta.1" style="width:180px"></label><label class="field"><span>PRE-RELEASE ID</span><input class="inp" id="sid" value="beta" style="width:90px"></label>
      <label class="field"><span>COMPARE WITH</span><input class="inp mono" id="sc" value="1.4.2" style="width:160px"></label><label class="field wide"><span>NPM RANGE</span><input class="inp mono" id="sr" value="^1.4.0 || >=2.0.0-rc.1"></label></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>NEXT VERSIONS</span></div><div id="sb"></div></div><div class="pane"><div class="pane-h"><span>COMPARISON & RANGE</span></div><div id="sx"></div></div></div><div class="note" id="sn"></div>`;
    const $ = s => el.querySelector(s);
    const upd = () => {
      const v = svParse($('#sv').value);
      if (!v) { $('#sn').className = 'note err'; $('#sn').textContent = 'Not a valid semantic version (expected MAJOR.MINOR.PATCH, e.g. 1.4.2 or 2.0.0-rc.1).'; $('#sb').innerHTML = $('#sx').innerHTML = ''; return; }
      $('#sn').className = 'note'; $('#sn').textContent = 'Click a value to copy it.';
      const id = $('#sid').value.trim() || 'beta';
      $('#sb').innerHTML = U.kv(['major', 'minor', 'patch', 'premajor', 'preminor', 'prepatch', 'prerelease'].map(k => [k, svBump(v, k, id)]));
      const rows = []; const c = svParse($('#sc').value);
      if (c) { const r = svCmp(v, c); rows.push([`${svStr(v)} vs ${svStr(c)}`, r === 0 ? 'equal' : r < 0 ? `${svStr(v)} is older` : `${svStr(v)} is newer`]); } else if ($('#sc').value.trim()) rows.push(['Compare', 'Invalid version']);
      if ($('#sr').value.trim()) { try { const ok = svSatisfies($('#sv').value, $('#sr').value); rows.push(['Satisfies range?', ok ? '✓ yes' : '✗ no']); } catch (e) { rows.push(['Range', e.message]); } }
      $('#sx').innerHTML = U.kv(rows);
    };
    el.addEventListener('input', upd); kvCopy(el); upd();
  } });
TB.add({ name: 'SemVer Parser', desc: 'Major, minor, patch, pre-release and build parts', icon: 'git', pop: 108, html: true, sample: 'v2.0.0-rc.1+build.20250314',
  run(s) { if (!s.trim()) return ''; const v = svParse(s); if (!v) throw new Error('Not a valid semantic version'); return { html: U.kv([['Normalized', svStr(v) + (v.build ? '+' + v.build : '')], ['Major', v.major], ['Minor', v.minor], ['Patch', v.patch], ['Pre-release', v.pre.join('.') || null], ['Build metadata', v.build || null], ['Stable release?', v.pre.length || v.major === 0 ? 'No' : 'Yes'], ['Caret range', `^${svStr(v)} (<${v.major ? v.major + 1 + '.0.0' : v.minor ? '0.' + (v.minor + 1) + '.0' : '0.0.' + (v.patch + 1)})`], ['Tilde range', `~${svStr(v)} (<${v.major}.${v.minor + 1}.0)`]]) }; } });
TB.add({ name: 'GitHub URL Parser', desc: 'Owner, repo, branch and path, plus raw, clone and ZIP links', icon: 'git', pop: 109, html: true,
  sample: 'https://github.com/vercel/next.js/blob/canary/packages/next/package.json',
  run(s) {
    s = s.trim(); if (!s) return '';
    let owner, repo, type = 'repo', ref = '', path = '';
    let m = s.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/);
    if (m) [, owner, repo] = m;
    else if ((m = s.match(/^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/?(.*)$/))) { [, owner, repo, ref, path] = m; type = 'file'; }
    else {
      const u = parseUrl(s); if (!/(^|\.)github\.com$/.test(u.hostname)) throw new Error('Not a github.com URL');
      const p = u.pathname.split('/').filter(Boolean).map(decodeURIComponent); [owner, repo] = p; if (repo) repo = repo.replace(/\.git$/, '');
      if (p[2] === 'blob' || p[2] === 'tree') { type = p[2] === 'blob' ? 'file' : 'folder'; ref = p[3] || ''; path = p.slice(4).join('/'); }
      else if (p[2]) type = p[2];
    }
    if (!owner || !repo) throw new Error('Could not find owner/repo in the URL');
    const base = `https://github.com/${owner}/${repo}`;
    return { html: U.kv([['Owner', owner], ['Repository', repo], ['Kind', type], ['Branch / ref', ref || null], ['Path', path || null], ['Web URL', base + (ref ? `/${type === 'file' ? 'blob' : 'tree'}/${ref}${path ? '/' + path : ''}` : '')], ['Raw file', type === 'file' ? `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}` : null], ['Clone (HTTPS)', base + '.git'], ['Clone (SSH)', `git@github.com:${owner}/${repo}.git`], ['ZIP download', `${base}/archive/refs/heads/${ref || 'main'}.zip`], ['API', `https://api.github.com/repos/${owner}/${repo}`]]), note: 'Click a value to copy it.' };
  } });

/* ---------------- browser / UA / keyboard ---------------- */
function parseUA(ua) {
  const t = (re) => { const m = ua.match(re); return m ? m[1] : null; };
  let browser = 'Unknown', bv = null;
  const B = [[/Edg(?:e|A|iOS)?\/([\d.]+)/, 'Microsoft Edge'], [/OPR\/([\d.]+)/, 'Opera'], [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'], [/YaBrowser\/([\d.]+)/, 'Yandex'], [/Vivaldi\/([\d.]+)/, 'Vivaldi'], [/UCBrowser\/([\d.]+)/, 'UC Browser'], [/FxiOS\/([\d.]+)/, 'Firefox (iOS)'], [/CriOS\/([\d.]+)/, 'Chrome (iOS)'], [/Firefox\/([\d.]+)/, 'Firefox'], [/Chrome\/([\d.]+)/, 'Chrome'], [/Version\/([\d.]+).*Safari/, 'Safari'], [/MSIE ([\d.]+)/, 'Internet Explorer'], [/Trident\/.*rv:([\d.]+)/, 'Internet Explorer']];
  for (const [re, n] of B) { const v = t(re); if (v) { browser = n; bv = v; break; } }
  const engine = /Gecko\/\d/.test(ua) && /Firefox/.test(ua) ? 'Gecko' : /Trident/.test(ua) ? 'Trident' : /(iPhone|iPad|iPod)/.test(ua) ? 'WebKit' : /Chrome\/|Chromium/.test(ua) ? 'Blink' : /AppleWebKit/.test(ua) ? 'WebKit' : 'Unknown';
  let os = 'Unknown', ov = null;
  if (/Windows NT/.test(ua)) { const v = t(/Windows NT ([\d.]+)/); os = 'Windows'; ov = { '10.0': '10 / 11', '6.3': '8.1', '6.2': '8', '6.1': '7', '6.0': 'Vista', '5.1': 'XP' }[v] || v; }
  else if (/(iPhone|iPad|iPod)/.test(ua)) { os = /iPad/.test(ua) ? 'iPadOS' : 'iOS'; ov = (t(/OS ([\d_]+)/) || '').replace(/_/g, '.'); }
  else if (/Android/.test(ua)) { os = 'Android'; ov = t(/Android ([\d.]+)/); }
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Mac OS X/.test(ua)) { os = 'macOS'; ov = (t(/Mac OS X ([\d_.]+)/) || '').replace(/_/g, '.'); }
  else if (/Linux/.test(ua)) os = 'Linux';
  const bot = /bot|crawl|spider|slurp|facebookexternalhit|curl|wget|python-requests|headless/i.test(ua);
  const device = bot ? 'Bot / crawler' : /iPad|Tablet|(Android(?!.*Mobile))/.test(ua) ? 'Tablet' : /Mobi|iPhone|iPod|Android/.test(ua) ? 'Mobile' : 'Desktop';
  const model = t(/Android [\d.]+; ([^;)]+?)(?: Build|\))/);
  return { browser, bv, engine, os, ov, device, model, bot };
}
TB.add({ name: 'User-Agent Inspector', desc: 'Parse browser, engine, OS and device from a user-agent string', icon: 'globe', pop: 75, html: true, wrap: true,
  sample: () => navigator.userAgent,
  run(s) { if (!s.trim()) return ''; const r = parseUA(s); return { html: U.kv([['Browser', r.browser + (r.bv ? ' ' + r.bv : '')], ['Engine', r.engine], ['Operating system', r.os + (r.ov ? ' ' + r.ov : '')], ['Device type', r.device], ['Device model', r.model], ['Looks like a bot?', r.bot ? 'Yes' : 'No']]), note: 'The sample is your own browser’s user agent.' }; } });
TB.add({ name: 'Browser Info', desc: 'Screen, features and capabilities of this browser', icon: 'globe', pop: 110,
  render(el) {
    const draw = () => {
      const n = navigator, mm = q => matchMedia(q).matches;
      let gpu = null; try { const gl = document.createElement('canvas').getContext('webgl'); const d = gl && gl.getExtension('WEBGL_debug_renderer_info'); gpu = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl ? gl.getParameter(gl.RENDERER) : null; } catch {}
      const ua = parseUA(n.userAgent), yes = b => b ? '✓ Yes' : '✗ No';
      el.innerHTML = `<div class="panes"><div class="pane"><div class="pane-h"><span>DEVICE & DISPLAY</span></div>${U.kv([['Browser', ua.browser + ' ' + (ua.bv || '')], ['OS', ua.os + ' ' + (ua.ov || '')], ['Screen', `${screen.width} × ${screen.height}`], ['Available screen', `${screen.availWidth} × ${screen.availHeight}`], ['Viewport', `${innerWidth} × ${innerHeight}`], ['Device pixel ratio', devicePixelRatio], ['Color depth', screen.colorDepth + '-bit'], ['Orientation', screen.orientation ? screen.orientation.type : null], ['Touch points', n.maxTouchPoints], ['CPU threads', n.hardwareConcurrency], ['Memory (approx.)', n.deviceMemory ? n.deviceMemory + ' GB' : null], ['GPU', gpu], ['Language', n.language], ['All languages', (n.languages || []).join(', ')], ['Time zone', Intl.DateTimeFormat().resolvedOptions().timeZone], ['Online', yes(n.onLine)]])}</div>
        <div class="pane"><div class="pane-h"><span>PREFERENCES & FEATURES</span></div>${U.kv([['Prefers dark mode', yes(mm('(prefers-color-scheme: dark)'))], ['Reduced motion', yes(mm('(prefers-reduced-motion: reduce)'))], ['High contrast', yes(mm('(prefers-contrast: more)'))], ['Pointer', mm('(pointer: fine)') ? 'Fine (mouse)' : mm('(pointer: coarse)') ? 'Coarse (touch)' : 'None'], ['Cookies enabled', yes(n.cookieEnabled)], ['Do Not Track', n.doNotTrack === '1' ? 'On' : 'Off'], ['Secure context', yes(isSecureContext)], ['WebAssembly', yes(typeof WebAssembly === 'object')], ['WebGPU', yes('gpu' in n)], ['WebGL 2', yes(!!document.createElement('canvas').getContext('webgl2'))], ['Service workers', yes('serviceWorker' in n)], ['IndexedDB', yes('indexedDB' in window)], ['Clipboard API', yes(!!n.clipboard)], ['Notifications', yes('Notification' in window)], ['Geolocation', yes('geolocation' in n)], ['WebRTC', yes('RTCPeerConnection' in window)], ['Web Bluetooth', yes('bluetooth' in n)], ['WebUSB', yes('usb' in n)], ['Share API', yes('share' in n)], ['User agent', n.userAgent]])}</div></div><p class="note">Values update when you resize the window. Click to copy.</p>`;
    };
    draw(); kvCopy(el);
    let t; const onR = () => { clearTimeout(t); t = setTimeout(draw, 150); };
    addEventListener('resize', onR);
    return () => removeEventListener('resize', onR);
  } });
TB.add({ name: 'Keyboard Inspector', desc: 'See key, code and modifiers for any keypress', icon: 'keyboard', pop: 111,
  render(el) {
    el.innerHTML = `<div class="card" style="text-align:center;padding:30px"><div class="lbl2">PRESS ANY KEY</div><div class="big-out" id="kk" style="font-size:56px;margin:10px 0">—</div><div id="km" class="note"></div></div>
      <div class="panes" style="margin-top:16px"><div class="pane"><div class="pane-h"><span>EVENT DETAILS</span></div><div id="kd"></div></div><div class="pane"><div class="pane-h"><span>HISTORY</span><button class="btn sm" id="kc">Clear</button></div><div id="kh" class="console" style="max-height:340px"></div></div></div>`;
    const $ = s => el.querySelector(s); const hist = [];
    const LOC = ['Standard', 'Left', 'Right', 'Numpad'];
    const on = e => {
      if (e.target.closest && e.target.closest('input,textarea,select,.palette')) return;
      if (!(e.ctrlKey && e.key.toLowerCase() === 'k')) e.preventDefault();
      const mods = ['ctrlKey', 'shiftKey', 'altKey', 'metaKey'].filter(m => e[m]).map(m => m.replace('Key', ''));
      $('#kk').textContent = e.key === ' ' ? 'Space' : e.key;
      $('#km').textContent = mods.length ? 'Modifiers: ' + mods.join(' + ') : 'No modifiers';
      $('#kd').innerHTML = U.kv([['event.key', JSON.stringify(e.key)], ['event.code', e.code], ['event.keyCode (legacy)', e.keyCode], ['event.which (legacy)', e.which], ['event.location', `${e.location} (${LOC[e.location]})`], ['ctrlKey', e.ctrlKey], ['shiftKey', e.shiftKey], ['altKey', e.altKey], ['metaKey', e.metaKey], ['repeat', e.repeat], ['Shortcut', [...mods.map(m => m[0].toUpperCase() + m.slice(1)), e.key.length === 1 ? e.key.toUpperCase() : e.key].filter((x, i, a) => !['Control', 'Shift', 'Alt', 'Meta'].includes(x) || a.length === 1).join('+')]]);
      hist.unshift(`${e.code.padEnd(14)} key=${JSON.stringify(e.key)}${mods.length ? '  [' + mods.join('+') + ']' : ''}`); hist.length = Math.min(hist.length, 50);
      $('#kh').textContent = hist.join('\n');
    };
    document.addEventListener('keydown', on);
    $('#kc').onclick = () => { hist.length = 0; $('#kh').textContent = ''; };
    kvCopy(el);
    return () => document.removeEventListener('keydown', on);
  } });

/* ---------------- cron ---------------- */
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MON_N = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DOW_N = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function cronField(str, min, max, names) {
  const set = new Set(); const label = names ? s => { const i = names.indexOf(s.toUpperCase()); return i >= 0 ? String(i + (min === 1 ? 1 : 0)) : s; } : s => s;
  for (const part of str.split(',')) {
    const m = part.match(/^(\*|\?|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/); if (!m) throw new Error(`Cannot read “${part}”`);
    let [lo, hi] = m[1] === '*' || m[1] === '?' ? [min, max] : m[1].split('-').map(x => +label(x));
    if (hi === undefined) hi = m[2] ? max : lo;
    if ([lo, hi].some(x => isNaN(x) || x < min || x > (max === 6 ? 7 : max))) throw new Error(`“${part}” is out of range ${min}–${max}`);
    const step = m[2] ? +m[2] : 1; if (!step) throw new Error('Step cannot be 0');
    for (let v = lo; v <= hi; v += step) set.add(max === 6 && v === 7 ? 0 : v);
  }
  return set;
}
const MACROS = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
function cronParse(expr) {
  let e = expr.trim(); e = MACROS[e.toLowerCase()] || e;
  const f = e.split(/\s+/); if (f.length !== 5) throw new Error(`Expected 5 fields (minute hour day month weekday), got ${f.length}`);
  return { raw: f, min: cronField(f[0], 0, 59), hour: cronField(f[1], 0, 23), dom: cronField(f[2], 1, 31), mon: cronField(f[3], 1, 12, MON), dow: cronField(f[4], 0, 6, DOW) };
}
function cronDescribe(c) {
  const [fm, fh, fd, fmo, fw] = c.raw;
  const list = (set, fn) => { const a = [...set].sort((x, y) => x - y); if (a.length > 2 && a.every((v, i) => !i || v === a[i - 1] + 1)) return `${fn(a[0])} through ${fn(a[a.length - 1])}`; return a.map(fn).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
  const step = f => (f.match(/^\*\/(\d+)$/) || [])[1];
  let time;
  if (c.min.size === 1 && c.hour.size === 1) time = `At ${String([...c.hour][0]).padStart(2, '0')}:${String([...c.min][0]).padStart(2, '0')}`;
  else if (fm === '*' && fh === '*') time = 'Every minute';
  else if (step(fm) && fh === '*') time = `Every ${step(fm)} minutes`;
  else if (c.min.size === 1 && fh === '*') time = `At minute ${[...c.min][0]} past every hour`;
  else if (c.min.size === 1 && step(fh)) time = `At minute ${[...c.min][0]} past every ${step(fh)} hours`;
  else if (c.min.size === 1) time = `At minute ${[...c.min][0]} past hour ${list(c.hour, String)}`;
  else time = `${fm === '*' ? 'Every minute' : step(fm) ? `Every ${step(fm)} minutes` : `At minutes ${list(c.min, String)}`}${fh === '*' ? '' : step(fh) ? ` of every ${step(fh)} hours` : ` during hour ${list(c.hour, String)}`}`;
  const parts = [time];
  if (fd !== '*' && fd !== '?') parts.push(step(fd) ? `every ${step(fd)} days` : `on day ${list(c.dom, String)} of the month`);
  if (fw !== '*' && fw !== '?') parts.push(`${fd !== '*' && fd !== '?' ? 'or ' : ''}on ${list(c.dow, i => DOW_N[i])}`);
  if (fmo !== '*') parts.push(`in ${list(c.mon, i => MON_N[i - 1])}`);
  return parts.join(', ') + '.';
}
function cronNext(c, from, n) {
  const out = []; const d = new Date(from); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
  const domR = c.raw[2] !== '*' && c.raw[2] !== '?', dowR = c.raw[4] !== '*' && c.raw[4] !== '?';
  let guard = 0;
  while (out.length < n && guard++ < 600000) {
    if (!c.mon.has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0); continue; }
    const dm = c.dom.has(d.getDate()), dw = c.dow.has(d.getDay());
    if (!(domR && dowR ? dm || dw : dm && dw)) { d.setDate(d.getDate() + 1); d.setHours(0, 0); continue; }
    if (!c.hour.has(d.getHours())) { d.setHours(d.getHours() + 1, 0); continue; }
    if (!c.min.has(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1); continue; }
    out.push(new Date(d)); d.setMinutes(d.getMinutes() + 1);
  }
  return out;
}
TB.add({ name: 'Cron Expression Helper', desc: 'Explain cron schedules in plain English and preview the next runs', icon: 'clock', pop: 20,
  render(el) {
    const EX = [['*/15 * * * *', 'Every 15 minutes'], ['0 9 * * 1-5', 'Weekdays at 09:00'], ['30 2 * * 0', 'Sundays at 02:30'], ['0 0 1 * *', 'Monthly'], ['0 */6 * * *', 'Every 6 hours'], ['0 8,17 * * MON-FRI', 'Twice on weekdays'], ['@daily', 'Daily']];
    el.innerHTML = `<div class="opts"><label class="field wide"><span>CRON EXPRESSION</span><input class="inp mono" id="ce" value="0 9 * * 1-5" style="font-size:18px" spellcheck="false"></label></div>
      <div class="row" style="margin-bottom:16px">${EX.map(([e, l]) => `<button class="chip" data-ex="${e}">${l}</button>`).join('')}</div>
      <div class="card"><div class="big-out" id="cd" style="font-size:clamp(18px,2.6vw,26px);font-family:var(--font-sans)"></div><div class="note" id="cn"></div></div>
      <div class="panes" style="margin-top:16px"><div class="pane"><div class="pane-h"><span>NEXT 10 RUNS (YOUR TIME ZONE)</span></div><div id="cr"></div></div>
        <div class="pane"><div class="pane-h"><span>FIELD REFERENCE</span></div>${U.table(['Field', 'Allowed', 'Special'], [['Minute', '0–59', '* , - /'], ['Hour', '0–23', '* , - /'], ['Day of month', '1–31', '* , - / ?'], ['Month', '1–12 or JAN–DEC', '* , - /'], ['Day of week', '0–7 or SUN–SAT (0 and 7 = Sunday)', '* , - / ?']])}<p class="note">Macros: @yearly @monthly @weekly @daily @hourly. If both day fields are set, a run happens when either matches (standard cron behavior).</p></div></div>`;
    const $ = s => el.querySelector(s);
    const upd = () => {
      try {
        const c = cronParse($('#ce').value); $('#cd').textContent = cronDescribe(c); $('#cn').className = 'note'; $('#cn').textContent = '';
        const runs = cronNext(c, new Date(), 10);
        $('#cr').innerHTML = runs.length ? U.table(['#', 'Date & time', 'In'], runs.map((d, i) => [i + 1, d.toLocaleString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), relTime(d)])) : '<div class="note">This schedule never runs (e.g. 30 February).</div>';
      } catch (e) { $('#cd').textContent = '—'; $('#cn').className = 'note err'; $('#cn').textContent = e.message; $('#cr').innerHTML = ''; }
    };
    $('#ce').oninput = upd;
    el.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#ce').value = b.dataset.ex; upd(); });
    upd();
  } });

/* ---------------- time ---------------- */
function relTime(d) {
  const s = Math.round((d - Date.now()) / 1000), a = Math.abs(s);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const U2 = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
  for (const [u, n] of U2) if (a >= n || u === 'second') return rtf.format(Math.round(s / n), u);
}
U.relTime = relTime;
function parseTime(s) {
  s = s.trim(); if (!s) return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s), digits = s.replace(/^-/, '').split('.')[0].length;
    if (digits >= 17) return { d: new Date(n / 1e6), unit: 'nanoseconds' };
    if (digits >= 15) return { d: new Date(n / 1e3), unit: 'microseconds' };
    if (digits >= 12) return { d: new Date(n), unit: 'milliseconds' };
    return { d: new Date(n * 1000), unit: 'seconds' };
  }
  const d = new Date(s); if (isNaN(d)) throw new Error('Could not understand that date. Try a Unix timestamp, ISO 8601 (2025-03-14T09:26:53Z) or a date like “March 14, 2025 9:26”.');
  return { d, unit: 'date string' };
}
const isoWeek = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 86400000 + 1) / 7); };
TB.add({ name: 'Timestamp Converter', desc: 'Unix time, ISO 8601 and time zones', icon: 'clock', pop: 7,
  render(el) {
    const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['UTC', 'Asia/Kolkata', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Australia/Sydney'];
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    el.innerHTML = `<div class="opts"><label class="field wide"><span>TIMESTAMP OR DATE</span><input class="inp mono" id="ti" spellcheck="false"></label><button class="btn sm" id="tnow">Now</button>
      <label class="field"><span>ALSO SHOW IN</span><select class="inp" id="tz">${zones.map(z => `<option ${z === 'UTC' || (z === 'Etc/UTC' && !zones.includes('UTC')) ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
      <label class="field"><span>PICK A DATE</span><input class="inp" type="datetime-local" id="tp" step="1"></label></div>
      <div id="to"></div><div class="note" id="tn"></div>`;
    const $ = s => el.querySelector(s);
    $('#ti').value = String(Math.floor(Date.now() / 1000));
    const fmt = (d, tz) => d.toLocaleString('en-GB', { timeZone: tz, weekday: 'short', year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' });
    const upd = () => {
      try {
        const r = parseTime($('#ti').value); if (!r) { $('#to').innerHTML = ''; return; }
        const d = r.d; if (isNaN(d)) throw new Error('Out of range');
        const tz = $('#tz').value, start = new Date(d.getFullYear(), 0, 0);
        $('#to').innerHTML = U.kv([['Interpreted as', r.unit], ['Unix seconds', String(Math.floor(d.getTime() / 1000))], ['Unix milliseconds', String(d.getTime())], ['ISO 8601 (UTC)', d.toISOString()], ['RFC 2822 / HTTP date', d.toUTCString()], [`Your time (${here})`, fmt(d, here)], [`In ${tz}`, fmt(d, tz)], ['Relative', relTime(d)], ['Day of year', Math.floor((d - start) / 86400000)], ['ISO week', isoWeek(d)]]);
        $('#tn').className = 'note'; $('#tn').textContent = 'Click a value to copy it. Numbers with 10 digits are seconds, 13 milliseconds, 16 microseconds.';
      } catch (e) { $('#to').innerHTML = ''; $('#tn').className = 'note err'; $('#tn').textContent = e.message; }
    };
    $('#ti').oninput = upd; $('#tz').onchange = upd;
    $('#tnow').onclick = () => { $('#ti').value = String(Math.floor(Date.now() / 1000)); upd(); };
    $('#tp').onchange = () => { if ($('#tp').value) { $('#ti').value = String(Math.floor(new Date($('#tp').value).getTime() / 1000)); upd(); } };
    kvCopy(el); upd();
  } });
TB.add({ name: 'Unix Timestamp', desc: 'The current epoch time, live, with quick conversions', icon: 'clock', pop: 45.5,
  render(el) {
    el.innerHTML = `<div class="panes"><div class="card"><div class="lbl2">CURRENT UNIX TIME (SECONDS)</div><div class="big-out copyable" id="us"></div><div class="lbl2" style="margin-top:12px">MILLISECONDS</div><div class="mono copyable" id="ums" style="font-size:20px"></div><div class="lbl2" style="margin-top:12px">UTC</div><div class="mono" id="uu"></div><p class="note">Click a number to copy it.</p></div>
      <div class="card"><label class="field"><span>EPOCH → DATE</span><input class="inp mono" id="ue" placeholder="1735689600"></label><div class="mono" id="ueo" style="margin:8px 0 16px;min-height:20px"></div>
        <label class="field"><span>DATE → EPOCH</span><input class="inp" type="datetime-local" id="ud" step="1"></label><div class="mono" id="udo" style="margin-top:8px;min-height:20px"></div></div></div>`;
    const $ = s => el.querySelector(s);
    const tick = () => { const n = Date.now(); $('#us').textContent = Math.floor(n / 1000); $('#ums').textContent = n; $('#uu').textContent = new Date(n).toISOString(); };
    tick(); const iv = setInterval(tick, 250);
    $('#us').onclick = () => U.copy($('#us').textContent); $('#ums').onclick = () => U.copy($('#ums').textContent);
    $('#ue').oninput = () => { try { const r = parseTime($('#ue').value); $('#ueo').textContent = r ? `${r.d.toISOString()}  ·  ${r.d.toLocaleString()}  (${r.unit})` : ''; } catch (e) { $('#ueo').textContent = e.message; } };
    $('#ud').onchange = () => { const d = new Date($('#ud').value); $('#udo').textContent = isNaN(d) ? '' : `${Math.floor(d / 1000)} s  ·  ${d.getTime()} ms`; };
    return () => clearInterval(iv);
  } });

/* ---------------- networking ---------------- */
const ip2int = s => { const p = s.trim().split('.'); if (p.length !== 4 || p.some(x => !/^\d{1,3}$/.test(x) || +x > 255)) throw new Error(`“${s}” is not a valid IPv4 address`); return p.reduce((a, x) => a * 256 + +x, 0); };
const int2ip = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const maskOf = p => p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0;
function parseCidr(s) {
  s = s.trim(); let ip, p;
  let m = s.match(/^([\d.]+)\s*\/\s*(\d{1,2})$/);
  if (m) { ip = ip2int(m[1]); p = +m[2]; }
  else if ((m = s.match(/^([\d.]+)\s+([\d.]+)$/))) { ip = ip2int(m[1]); const mk = ip2int(m[2]); p = mk.toString(2).replace(/0+$/, '').length; if (maskOf(p) !== mk) throw new Error('That subnet mask is not contiguous'); }
  else { ip = ip2int(s); p = 32; }
  if (p > 32) throw new Error('Prefix must be 0–32');
  return { ip, p };
}
function subnetInfo(ip, p) {
  const mask = maskOf(p), net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0, total = 2 ** (32 - p);
  return { net, bc, mask, total, first: p >= 31 ? net : net + 1, last: p >= 31 ? bc : bc - 1, hosts: p === 32 ? 1 : p === 31 ? 2 : total - 2 };
}
const ipClass = ip => { const a = ip >>> 24; return a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : a < 240 ? 'D (multicast)' : 'E (reserved)'; };
const ipScope = ip => { const [a, b] = [ip >>> 24, (ip >>> 16) & 255]; if (a === 10 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168)) return 'Private (RFC 1918)'; if (a === 127) return 'Loopback'; if (a === 169 && b === 254) return 'Link-local'; if (a === 100 && b >= 64 && b < 128) return 'Carrier-grade NAT (RFC 6598)'; if (a >= 224 && a < 240) return 'Multicast'; if (a === 0) return '“This network”'; if (a >= 240) return 'Reserved'; return 'Public'; };
const bin32 = n => n.toString(2).padStart(32, '0').match(/.{8}/g).join('.');
TB.add({ name: 'Subnet / CIDR Calculator', desc: 'Network, broadcast, host range and mask for any IPv4 CIDR', icon: 'network', pop: 27.5, html: true, sample: '192.168.10.77/26', placeholder: '10.0.0.5/24  or  10.0.0.5 255.255.255.0',
  run(s) {
    if (!s.trim()) return '';
    const { ip, p } = parseCidr(s), r = subnetInfo(ip, p);
    return { html: U.kv([['CIDR', `${int2ip(r.net)}/${p}`], ['Address', int2ip(ip)], ['Network', int2ip(r.net)], ['Broadcast', p >= 31 ? '— (none for /31, /32)' : int2ip(r.bc)], ['First usable host', int2ip(r.first)], ['Last usable host', int2ip(r.last)], ['Usable hosts', r.hosts.toLocaleString()], ['Total addresses', r.total.toLocaleString()], ['Subnet mask', int2ip(r.mask)], ['Wildcard mask', int2ip(~r.mask >>> 0)], ['Prefix length', '/' + p], ['Class', ipClass(ip)], ['Scope', ipScope(ip)], ['Binary address', bin32(ip)], ['Binary mask', bin32(r.mask)], ['Reverse DNS zone', int2ip(r.net).split('.').slice(0, Math.max(1, Math.floor(p / 8))).reverse().join('.') + '.in-addr.arpa']]), note: 'Click a value to copy it.' };
  } });
TB.add({ name: 'Subnet Splitter', desc: 'Divide a network into equal smaller subnets', icon: 'network', pop: 112, noInput: true, html: true,
  options: [{ id: 'net', label: 'Network', value: '10.0.0.0/22', width: 160 }, { id: 'mode', label: 'Split by', type: 'select', options: [['count', 'Number of subnets'], ['prefix', 'New prefix length']], value: 'count' }, { id: 'n', label: 'Value', type: 'number', value: 4, min: 1 }],
  run(s, o) {
    const { ip, p } = parseCidr(o.net); const base = subnetInfo(ip, p).net;
    const np = o.mode === 'count' ? p + Math.ceil(Math.log2(Math.max(1, o.n))) : o.n;
    if (np < p) throw new Error(`Set Value to a prefix length between ${p} and 32 (for example ${Math.min(32, p + 2)} for /${Math.min(32, p + 2)} subnets)`); if (np > 32) throw new Error('Not enough addresses for that many subnets');
    const count = 2 ** (np - p); if (count > 4096) throw new Error(`That makes ${count.toLocaleString()} subnets; choose fewer (max 4096)`);
    const size = 2 ** (32 - np), rows = [];
    for (let i = 0; i < count; i++) { const r = subnetInfo(base + i * size, np); rows.push([i + 1, `${int2ip(r.net)}/${np}`, `${int2ip(r.first)} – ${int2ip(r.last)}`, p >= 31 || np >= 31 ? '—' : int2ip(r.bc), r.hosts.toLocaleString()]); }
    return { html: U.table(['#', 'Subnet', 'Usable range', 'Broadcast', 'Hosts'], rows), note: `${count} subnets of /${np} (${size} addresses each)`, copy: rows.map(r => r[1]).join('\n') };
  } });
TB.add({ name: 'IP Range to CIDR', desc: 'The smallest set of CIDR blocks covering an IP range', icon: 'network', pop: 113, sample: '192.168.1.10 - 192.168.1.100', placeholder: 'start - end (one range per line)',
  run(s) {
    const out = [];
    for (const line of s.split('\n').filter(l => l.trim())) {
      const m = line.match(/^\s*([\d.]+)\s*(?:-|–|to|\s)\s*([\d.]+)\s*$/); if (!m) throw new Error(`Expected “start - end”, got “${line}”`);
      let a = ip2int(m[1]); const b = ip2int(m[2]); if (a > b) throw new Error('Start must not be after end');
      while (a <= b) { let size = 0; while (size < 32 && a % 2 ** (size + 1) === 0 && a + 2 ** (size + 1) - 1 <= b) size++; out.push(`${int2ip(a)}/${32 - size}`); a += 2 ** size; }
    }
    return { out: out.join('\n'), note: `${out.length} block${out.length === 1 ? '' : 's'}` };
  } });
function ip6parse(s) {
  s = s.trim().replace(/^\[|\]$/g, '').split('%')[0];
  let tail = [];
  const v4 = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) { const n = ip2int(v4[1]); tail = [(n >>> 16).toString(16), (n & 0xffff).toString(16)]; s = s.slice(0, -v4[1].length) + (s.endsWith(':' + v4[1]) ? '' : ''); s = s.replace(/:$/, s.endsWith('::') ? ':' : ''); }
  const parts = s.split('::'); if (parts.length > 2) throw new Error('“::” can appear only once');
  const L = parts[0] ? parts[0].split(':') : [], R = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const groups = [...L, ...(parts.length === 2 ? Array(8 - L.length - R.length - tail.length).fill('0') : []), ...R, ...tail];
  if (groups.length !== 8 || groups.some(g => !/^[0-9a-f]{1,4}$/i.test(g))) throw new Error('Not a valid IPv6 address');
  return groups.reduce((a, g) => (a << 16n) | BigInt(parseInt(g, 16)), 0n);
}
const ip6groups = n => Array.from({ length: 8 }, (_, i) => Number((n >> BigInt(16 * (7 - i))) & 0xffffn));
const ip6full = n => ip6groups(n).map(g => g.toString(16).padStart(4, '0')).join(':');
function ip6short(n) {
  const g = ip6groups(n); let best = [-1, 0], cur = [-1, 0];
  g.forEach((x, i) => { if (x === 0) { if (cur[0] < 0) cur = [i, 0]; cur[1]++; if (cur[1] > best[1]) best = [...cur]; } else cur = [-1, 0]; });
  const h = g.map(x => x.toString(16));
  if (best[1] < 2) return h.join(':');
  return (h.slice(0, best[0]).join(':') + '::' + h.slice(best[0] + best[1]).join(':'));
}
TB.add({ name: 'IPv6 Calculator', desc: 'Compress, expand and analyse IPv6 addresses and prefixes', icon: 'network', pop: 114, html: true, sample: '2001:db8:85a3::8a2e:370:7334/64',
  run(s) {
    if (!s.trim()) return '';
    const [a, pre] = s.trim().split('/'); const n = ip6parse(a), p = pre === undefined ? 128 : +pre;
    if (!(p >= 0 && p <= 128)) throw new Error('Prefix must be 0–128');
    const mask = p === 0 ? 0n : ((1n << 128n) - 1n) ^ ((1n << BigInt(128 - p)) - 1n), net = n & mask, last = net | (((1n << 128n) - 1n) ^ mask);
    const type = n === 0n ? 'Unspecified (::)' : n === 1n ? 'Loopback (::1)' : (n >> 118n) === 0x3fan ? 'Link-local (fe80::/10)' : (n >> 121n) === 0x7en ? 'Unique local (fc00::/7)' : (n >> 120n) === 0xffn ? 'Multicast (ff00::/8)' : (n >> 32n) === 0xffffn ? `IPv4-mapped (::ffff:0:0/96) → ${int2ip(Number(n & 0xffffffffn))}` : (n >> 96n) === 0x20010db8n ? 'Documentation (2001:db8::/32)' : (n >> 125n) === 1n ? 'Global unicast (2000::/3)' : 'Other / reserved';
    const total = 1n << BigInt(128 - p);
    return { html: U.kv([['Compressed', ip6short(n)], ['Expanded', ip6full(n)], ['Prefix', `/${p}`], ['Network', `${ip6short(net)}/${p}`], ['First address', ip6short(net)], ['Last address', ip6short(last)], ['Addresses in prefix', total > 10n ** 15n ? `2^${128 - p}` : total.toLocaleString()], ['Type', type], ['Integer', n.toString()], ['Reverse DNS (ip6.arpa)', ip6full(n).replace(/:/g, '').split('').reverse().join('.') + '.ip6.arpa']]), note: 'Click a value to copy it.' };
  } });
TB.add({ name: 'IP Address Converter', desc: 'IPv4 as integer, hex, binary and IPv4-mapped IPv6', icon: 'network', pop: 115, html: true, sample: '192.168.1.1', placeholder: 'Dotted (1.2.3.4), integer (16909060), hex (0x01020304) or binary',
  run(s) {
    s = s.trim(); if (!s) return '';
    let n;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) n = ip2int(s);
    else if (/^0x[0-9a-f]{1,8}$/i.test(s)) n = parseInt(s, 16);
    else if (/^[01]{32}$|^([01]{8}\.){3}[01]{8}$/.test(s)) n = parseInt(s.replace(/\./g, ''), 2);
    else if (/^\d+$/.test(s) && +s <= 0xFFFFFFFF) n = +s;
    else throw new Error('Could not read that address');
    const ip = int2ip(n), hx = n.toString(16).padStart(8, '0');
    return { html: U.kv([['Dotted decimal', ip], ['Integer', String(n)], ['Hex', '0x' + hx.toUpperCase()], ['Dotted hex', ip.split('.').map(x => (+x).toString(16).padStart(2, '0')).join('.')], ['Binary', bin32(n)], ['Octal (dotted)', ip.split('.').map(x => '0' + (+x).toString(8)).join('.')], ['IPv4-mapped IPv6', '::ffff:' + ip], ['IPv4-mapped IPv6 (hex)', `::ffff:${hx.slice(0, 4)}:${hx.slice(4)}`], ['6to4 prefix', `2002:${hx.slice(0, 4)}:${hx.slice(4)}::/48`], ['Scope', ipScope(n)], ['Class', ipClass(n)]]), note: 'Click a value to copy it.' };
  } });
TB.add({ name: 'Chmod Calculator', desc: 'Unix permissions as checkboxes, octal, symbolic and umask', icon: 'lock', pop: 42,
  render(el) {
    const W = ['Owner', 'Group', 'Others'], P = [['r', 'Read', 4], ['w', 'Write', 2], ['x', 'Execute', 1]];
    el.innerHTML = `<div class="panes"><div class="card"><table class="tbl"><thead><tr><th></th>${P.map(p => `<th>${p[1]}</th>`).join('')}</tr></thead><tbody>${W.map((w, i) => `<tr><td><b>${w}</b></td>${P.map((p, j) => `<td><input type="checkbox" class="pb" data-i="${i}" data-v="${p[2]}" style="width:18px;height:18px;accent-color:var(--lavender)"></td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="row" style="margin-top:12px"><label class="check"><input type="checkbox" id="suid">setuid</label><label class="check"><input type="checkbox" id="sgid">setgid</label><label class="check"><input type="checkbox" id="stk">sticky</label></div></div>
      <div class="card stack"><label class="field"><span>OCTAL</span><input class="inp mono" id="oct" value="755" style="font-size:22px;width:140px"></label><label class="field"><span>SYMBOLIC</span><input class="inp mono" id="sym" style="font-size:18px;width:180px"></label>
      <div><div class="lbl2">COMMAND</div><div class="mono copyable" id="cmd" style="font-size:16px;margin-top:4px"></div></div>
      <label class="field"><span>UMASK → DEFAULT PERMISSIONS</span><input class="inp mono" id="um" value="022" style="width:100px"></label><div class="mono" id="umo"></div></div></div>`;
    const $ = s => el.querySelector(s);
    const toSym = (m) => { let s = ''; for (let i = 0; i < 3; i++) { const d = (m >> (3 * (2 - i))) & 7; let x = d & 1 ? 'x' : '-'; if (i === 0 && m & 0o4000) x = d & 1 ? 's' : 'S'; if (i === 1 && m & 0o2000) x = d & 1 ? 's' : 'S'; if (i === 2 && m & 0o1000) x = d & 1 ? 't' : 'T'; s += (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + x; } return s; };
    const fromSym = s => { if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(s)) return null; let m = 0; for (let i = 0; i < 9; i++) { const c = s[i]; if (c !== '-' && c !== 'S' && c !== 'T') m |= 1 << (8 - i); } if (/[sS]/.test(s[2])) m |= 0o4000; if (/[sS]/.test(s[5])) m |= 0o2000; if (/[tT]/.test(s[8])) m |= 0o1000; return m; };
    const setAll = (m, skip) => {
      el.querySelectorAll('.pb').forEach(c => { c.checked = !!((m >> (3 * (2 - +c.dataset.i))) & +c.dataset.v); });
      $('#suid').checked = !!(m & 0o4000); $('#sgid').checked = !!(m & 0o2000); $('#stk').checked = !!(m & 0o1000);
      const o = (m & 0o7000 ? (m >> 9).toString() : '') + (m & 0o777).toString(8).padStart(3, '0');
      if (skip !== 'oct') $('#oct').value = o; if (skip !== 'sym') $('#sym').value = toSym(m);
      $('#cmd').textContent = `chmod ${o} filename`; $('#cmd').dataset.copy = `chmod ${o} `;
    };
    const fromBoxes = () => { let m = 0; el.querySelectorAll('.pb').forEach(c => { if (c.checked) m |= +c.dataset.v << (3 * (2 - +c.dataset.i)); }); if ($('#suid').checked) m |= 0o4000; if ($('#sgid').checked) m |= 0o2000; if ($('#stk').checked) m |= 0o1000; setAll(m); };
    el.querySelectorAll('.pb,#suid,#sgid,#stk').forEach(c => c.onchange = fromBoxes);
    $('#oct').oninput = () => { const v = $('#oct').value.trim(); if (/^[0-7]{3,4}$/.test(v)) setAll(parseInt(v, 8), 'oct'); };
    $('#sym').oninput = () => { const m = fromSym($('#sym').value.trim()); if (m != null) setAll(m, 'sym'); };
    const um = () => { const v = $('#um').value.trim(); if (!/^[0-7]{3,4}$/.test(v)) { $('#umo').textContent = 'Enter an octal umask like 022'; return; } const u = parseInt(v, 8) & 0o777; $('#umo').textContent = `New files: ${(0o666 & ~u).toString(8).padStart(3, '0')} (${toSym(0o666 & ~u)})\nNew folders: ${(0o777 & ~u).toString(8).padStart(3, '0')} (${toSym(0o777 & ~u)})`; $('#umo').style.whiteSpace = 'pre'; };
    $('#um').oninput = um; $('#cmd').onclick = () => U.copy($('#cmd').textContent);
    setAll(0o755); um();
  } });
})();
