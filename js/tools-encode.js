/* Encoders, decoders, text/case tools, regex tools, diff. */
'use strict';
(function () {
const dirOpt = (a = 'Encode', b = 'Decode') => ({ id: 'dir', label: 'Direction', type: 'select', options: [['auto', 'Auto-detect'], ['enc', a], ['dec', b]], value: 'auto' });

/* ---------------- Regex ---------------- */
TB.add({
  name: 'Regex Tester', desc: 'Live matching, capture groups and replace', tags: ['TEXT'], icon: 'regex', pop: 3,
  render(el) {
    const h = TB.handoff && TB.handoff.pattern; TB.handoff = null;
    const FL = [['g', 'global'], ['i', 'ignore case'], ['m', 'multiline'], ['s', 'dot all'], ['u', 'unicode'], ['y', 'sticky']];
    el.innerHTML = `
      <div class="opts"><label class="field wide"><span>PATTERN</span><input class="inp mono" id="rp" spellcheck="false" value="${U.esc(h || '(\\d{4})-(\\d{2})')}"></label>
        <div class="row">${FL.map(([f, l]) => `<label class="check" title="${l}"><input type="checkbox" data-f="${f}" ${f === 'g' ? 'checked' : ''}>${f}</label>`).join('')}</div></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>TEST STRING</span></div><textarea class="io in wrap short" id="rt" spellcheck="false">Invoices due 2025-03 or 2025-04, paid 2024-12.</textarea></div>
        <div class="pane"><div class="pane-h"><span>HIGHLIGHTED</span><span class="note" id="rc" style="margin:0"></span></div><div class="io short" id="rh" style="font-family:var(--font-mono);white-space:pre-wrap;word-break:break-all"></div></div></div>
      <div class="opts" style="margin-top:16px"><label class="field wide"><span>REPLACE WITH</span><input class="inp mono" id="rr" value="$2/$1" placeholder="$1, $<name>, $&amp;" spellcheck="false"></label></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>MATCH DETAILS</span></div><div id="rd"></div></div>
        <div class="pane"><div class="pane-h"><span>REPLACE RESULT</span><div class="pane-acts"><button class="btn sm" id="rcp">Copy</button></div></div><textarea class="io short wrap" id="ro" readonly></textarea></div></div>`;
    const $ = s => el.querySelector(s);
    const upd = () => {
      const flags = [...el.querySelectorAll('[data-f]')].filter(c => c.checked).map(c => c.dataset.f).join('');
      const text = $('#rt').value;
      let re;
      try { re = new RegExp($('#rp').value, flags); }
      catch (e) { $('#rc').innerHTML = `<span class="err">${U.esc(e.message)}</span>`; $('#rh').textContent = text; $('#rd').innerHTML = ''; $('#ro').value = ''; return; }
      const all = new RegExp(re.source, flags.includes('g') ? flags : flags + 'g');
      const matches = [];
      if ($('#rp').value) for (const m of text.matchAll(all)) { matches.push(m); if (!flags.includes('g') || matches.length >= 2000) break; }
      let html = '', pos = 0;
      matches.forEach((m, k) => { html += U.esc(text.slice(pos, m.index)) + `<mark class="hl ${k % 2 ? 'alt' : ''}">${U.esc(m[0]) || '&#8203;'}</mark>`; pos = m.index + m[0].length; });
      $('#rh').innerHTML = html + U.esc(text.slice(pos));
      $('#rc').textContent = `${matches.length} match${matches.length === 1 ? '' : 'es'}`;
      $('#rd').innerHTML = matches.length ? U.table(['#', 'Index', 'Match', 'Groups'], matches.slice(0, 300).map((m, k) => [k + 1, m.index, m[0], m.length > 1 ? m.slice(1).map((g, j) => `${j + 1}: ${g ?? '∅'}`).join('  ') + (m.groups ? '  ' + Object.entries(m.groups).map(([n, v]) => `${n}: ${v ?? '∅'}`).join('  ') : '') : '—'])) : '<div class="note">No matches.</div>';
      try { $('#ro').value = text.replace(re, $('#rr').value); } catch (e) { $('#ro').value = e.message; }
    };
    el.addEventListener('input', upd); el.addEventListener('change', upd);
    $('#rcp').onclick = () => U.copy($('#ro').value);
    upd();
  },
});

const PATTERNS = [
  ['Email address', '^[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+$', 'jane.doe+news@example.co.uk'],
  ['URL (http/https)', '^https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[\\w\\-._~:/?#[\\]@!$&\'()*+,;=%]*$', 'https://example.com/path?q=1'],
  ['Domain name', '^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,}$', 'sub.example.org'],
  ['IPv4 address', '^(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)$', '192.168.0.1'],
  ['IPv6 address (full or compressed)', '^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^(?:[0-9a-fA-F]{1,4}:){0,7}:(?:[0-9a-fA-F]{1,4}:){0,7}[0-9a-fA-F]{0,4}$', '2001:db8::1'],
  ['Date (YYYY-MM-DD)', '^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$', '2025-03-14'],
  ['Date (DD/MM/YYYY)', '^(?:0[1-9]|[12]\\d|3[01])\\/(?:0[1-9]|1[0-2])\\/\\d{4}$', '14/03/2025'],
  ['Time (24h HH:MM)', '^(?:[01]\\d|2[0-3]):[0-5]\\d$', '23:59'],
  ['ISO 8601 datetime', '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:\\d{2})$', '2025-03-14T09:26:53Z'],
  ['Hex color', '^#(?:[0-9a-fA-F]{3}){1,2}$', '#ff6b5e'],
  ['UUID', '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', '3f2504e0-4f89-41d3-9a0c-0305e82c3301'],
  ['Slug', '^[a-z0-9]+(?:-[a-z0-9]+)*$', 'my-blog-post'],
  ['Username (3–16, letters, digits, _ -)', '^[a-zA-Z0-9_-]{3,16}$', 'dev_user-42'],
  ['Strong password (8+, upper, lower, digit, symbol)', '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s]).{8,}$', 'Tr0ub4dor&3'],
  ['Integer', '^-?\\d+$', '-42'],
  ['Decimal number', '^-?\\d*\\.?\\d+$', '3.14'],
  ['Phone (E.164)', '^\\+[1-9]\\d{1,14}$', '+14155552671'],
  ['US ZIP code', '^\\d{5}(?:-\\d{4})?$', '94103-1234'],
  ['UK postcode', '^[A-Z]{1,2}\\d[A-Z\\d]? ?\\d[A-Z]{2}$', 'SW1A 1AA'],
  ['Indian PIN code', '^[1-9]\\d{5}$', '560001'],
  ['Credit card number (13–19 digits, spaces allowed)', '^(?:\\d[ -]?){12,18}\\d$', '4111 1111 1111 1111'],
  ['MAC address', '^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$', '00:1A:2B:3C:4D:5E'],
  ['Semantic version', '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[\\da-zA-Z-]+(?:\\.[\\da-zA-Z-]+)*)?(?:\\+[\\da-zA-Z-]+(?:\\.[\\da-zA-Z-]+)*)?$', '1.4.0-beta.2+build.7'],
  ['HTML tag', '<\\/?([a-zA-Z][\\w-]*)\\b[^>]*>', '<div class="x">'],
  ['HTML comment', '<!--[\\s\\S]*?-->', '<!-- note -->'],
  ['Hashtag', '#[\\p{L}\\d_]+', '#100DaysOfCode (u flag)'],
  ['@mention', '@[A-Za-z0-9_]{1,15}', '@octocat'],
  ['Leading/trailing whitespace', '^\\s+|\\s+$', '  padded  '],
  ['Duplicate words', '\\b(\\w+)\\s+\\1\\b', 'the the'],
  ['Base64 string', '^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$', 'SGVsbG8='],
  ['JWT', '^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]*$', 'eyJhbGciOi…'],
  ['File extension', '\\.([0-9a-zA-Z]+)$', 'report.final.pdf'],
  ['Windows path', '^[a-zA-Z]:\\\\(?:[^\\\\/:*?"<>|\\r\\n]+\\\\)*[^\\\\/:*?"<>|\\r\\n]*$', 'C:\\Users\\me\\file.txt'],
  ['Unix path', '^\\/(?:[^\\/\\0]+\\/?)*$', '/usr/local/bin'],
];
TB.add({
  name: 'Regex Patterns', desc: 'Ready-to-use patterns for emails, URLs, dates and more', icon: 'doc', pop: 30,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>SEARCH</span><input class="inp" id="pq" placeholder="Filter ${PATTERNS.length} patterns"></label><span class="note" style="margin:0">Click a pattern to copy it, or open it in the tester.</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Pattern</th><th>Example match</th><th></th></tr></thead><tbody id="pb"></tbody></table></div>`;
    const draw = q => {
      el.querySelector('#pb').innerHTML = PATTERNS.filter(p => !q || p.join(' ').toLowerCase().includes(q)).map((p) => `<tr><td>${U.esc(p[0])}</td><td class="m copyable" data-copy="${U.esc(p[1])}">${U.esc(p[1])}</td><td class="m">${U.esc(p[2])}</td><td><button class="btn sm" data-try="${PATTERNS.indexOf(p)}">Test</button></td></tr>`).join('');
    };
    draw('');
    el.querySelector('#pq').oninput = e => draw(e.target.value.toLowerCase());
    el.onclick = e => {
      const c = e.target.closest('[data-copy]'); if (c) U.copy(c.dataset.copy);
      const t = e.target.closest('[data-try]'); if (t) { TB.handoff = { pattern: PATTERNS[+t.dataset.try][1] }; location.hash = '#/t/regex-tester'; }
    };
  },
});

TB.add({ name: 'Regex Escape', desc: 'Escape special characters so text matches literally', icon: 'regex', pop: 84,
  sample: 'Price: $5.00 (approx.) [USD]?', run: s => s.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&') });

const reOpts = (p, f = 'g') => [{ id: 'pat', label: 'Pattern', value: p, wide: true }, { id: 'flags', label: 'Flags', value: f, width: 70 }];
const mkRe = (o, force) => { try { return new RegExp(o.pat, force && !o.flags.includes(force) ? o.flags + force : o.flags); } catch (e) { throw new Error('Pattern error: ' + e.message); } };
TB.add({ name: 'Regex Splitter', desc: 'Split text on a regular expression', icon: 'regex', pop: 87,
  options: [...reOpts('[,;]\\s*', ''), { id: 'trim', label: 'Trim pieces', type: 'check', value: true }, { id: 'empty', label: 'Drop empty', type: 'check', value: true }],
  sample: 'apples, pears;bananas ,  kiwis;;plums',
  run(s, o) { let parts = s.split(mkRe(o)); if (o.trim) parts = parts.map(x => x == null ? '' : x.trim()); if (o.empty) parts = parts.filter(x => x); return { out: parts.join('\n'), note: `${parts.length} pieces` }; } });
TB.add({ name: 'Regex Match Extractor', desc: 'Pull every match or capture group into a list', icon: 'regex', pop: 83,
  options: [...reOpts('[\\w.+-]+@[\\w-]+\\.[\\w.]+'), { id: 'group', label: 'Group (0 = whole)', type: 'number', value: 0, min: 0 }, { id: 'uniq', label: 'Unique only', type: 'check', value: false }],
  sample: 'Contact sales@example.com or support@example.org.\nCC: sales@example.com',
  run(s, o) { let r = [...s.matchAll(mkRe(o, 'g'))].map(m => m[o.group] ?? ''); if (o.uniq) r = [...new Set(r)]; return { out: r.join('\n'), note: `${r.length} result${r.length === 1 ? '' : 's'}` }; } });

/* ---------------- Diff ---------------- */
U.diffSeq = function (a, b, eq = (x, y) => x === y) {
  const n = a.length, m = b.length;
  let s = 0; while (s < n && s < m && eq(a[s], b[s])) s++;
  let e = 0; while (e < n - s && e < m - s && eq(a[n - 1 - e], b[m - 1 - e])) e++;
  const A = a.slice(s, n - e), B = b.slice(s, m - e), N = A.length, M = B.length;
  if ((N + 1) * (M + 1) > 6e6) throw new Error('The inputs differ in too many places to compare at once. Try smaller pieces.');
  const W = M + 1, dp = new Uint32Array((N + 1) * W);
  for (let i = N - 1; i >= 0; i--) for (let j = M - 1; j >= 0; j--) dp[i * W + j] = eq(A[i], B[j]) ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
  const ops = [];
  for (let k = 0; k < s; k++) ops.push({ t: '=', a: a[k], b: b[k] });
  let i = 0, j = 0;
  while (i < N && j < M) {
    if (eq(A[i], B[j])) { ops.push({ t: '=', a: A[i], b: B[j] }); i++; j++; }
    else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) ops.push({ t: '-', a: A[i++] });
    else ops.push({ t: '+', b: B[j++] });
  }
  while (i < N) ops.push({ t: '-', a: A[i++] });
  while (j < M) ops.push({ t: '+', b: B[j++] });
  for (let k = n - e; k < n; k++) ops.push({ t: '=', a: a[k], b: b[k - n + m] });
  return ops;
};
TB.add({
  name: 'Diff Checker', desc: 'Compare text, JSON or code side by side', tags: ['TEXT', 'JSON'], icon: 'diff', pop: 4,
  render(el) {
    el.innerHTML = `
      <div class="opts"><label class="field"><span>COMPARE BY</span><select class="inp" id="dm"><option value="line">Lines</option><option value="word">Words</option><option value="char">Characters</option></select></label>
        <label class="check"><input type="checkbox" id="dw">Ignore whitespace</label><label class="check"><input type="checkbox" id="dc">Ignore case</label>
        <label class="check"><input type="checkbox" id="dj">Format JSON first</label><button class="btn sm" id="dswap">Swap sides</button></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>ORIGINAL</span></div><textarea class="io in short" id="da" spellcheck="false">.button {\n  color: red;\n  margin: 0;\n  padding: 4px 8px;\n}</textarea></div>
        <div class="pane"><div class="pane-h"><span>CHANGED</span></div><textarea class="io in short" id="db" spellcheck="false">.button {\n  color: ink;\n  margin: 0;\n  padding: 6px 12px;\n  border: 2px solid;\n}</textarea></div></div>
      <div class="pane-h" style="margin-top:16px"><span>DIFFERENCE</span><span class="note" id="ds" style="margin:0"></span></div>
      <div class="io" id="dout" style="min-height:120px;padding:8px 0;white-space:normal"></div>`;
    const $ = s => el.querySelector(s);
    const upd = () => {
      let a = $('#da').value, b = $('#db').value;
      if ($('#dj').checked) { try { a = JSON.stringify(JSON.parse(a), null, 2); b = JSON.stringify(JSON.parse(b), null, 2); } catch (e) { $('#ds').innerHTML = '<span class="err">Both sides must be valid JSON</span>'; return; } }
      const norm = x => { if ($('#dw').checked) x = x.replace(/\s+/g, ' ').trim(); if ($('#dc').checked) x = x.toLowerCase(); return x; };
      const eq = (x, y) => norm(x) === norm(y);
      const mode = $('#dm').value;
      try {
        if (mode === 'line') {
          const ops = U.diffSeq(a.split('\n'), b.split('\n'), eq);
          let la = 0, lb = 0, add = 0, del = 0;
          $('#dout').innerHTML = ops.map(o => {
            if (o.t === '=') { la++; lb++; return `<div class="diff-line"><span class="ln">${lb}</span><span class="sg"> </span><span>${U.esc(o.b) || ' '}</span></div>`; }
            if (o.t === '-') { la++; del++; return `<div class="diff-line del"><span class="ln">${la}</span><span class="sg">−</span><span>${U.esc(o.a) || ' '}</span></div>`; }
            lb++; add++; return `<div class="diff-line add"><span class="ln">${lb}</span><span class="sg">+</span><span>${U.esc(o.b) || ' '}</span></div>`;
          }).join('');
          $('#ds').textContent = add || del ? `+${add} added  −${del} removed` : 'No differences';
        } else {
          const split = x => mode === 'word' ? x.split(/(\s+)/).filter(Boolean) : [...x];
          const ops = U.diffSeq(split(a), split(b), eq);
          let add = 0, del = 0;
          $('#dout').innerHTML = '<div style="padding:4px 12px;font-family:var(--font-mono);font-size:12.5px;white-space:pre-wrap;word-break:break-all">' + ops.map(o => o.t === '=' ? U.esc(o.b) : o.t === '-' ? (del++, `<del style="background:var(--del-bg);text-decoration:line-through">${U.esc(o.a)}</del>`) : (add++, `<ins style="background:var(--add-bg);text-decoration:none">${U.esc(o.b)}</ins>`)).join('') + '</div>';
          $('#ds').textContent = add || del ? `${add} insertions, ${del} deletions` : 'No differences';
        }
      } catch (e) { $('#ds').innerHTML = `<span class="err">${U.esc(e.message)}</span>`; }
    };
    el.addEventListener('input', upd); el.addEventListener('change', upd);
    $('#dswap').onclick = () => { const t = $('#da').value; $('#da').value = $('#db').value; $('#db').value = t; upd(); };
    upd();
  },
});

/* ---------------- Base64 / URL / HTML ---------------- */
TB.add({ name: 'Base64 Encoder', desc: 'Encode text or files as Base64 and data URLs', icon: 'binary', pop: 6, file: true,
  options: [{ id: 'url', label: 'URL-safe (no + / =)', type: 'check' }, { id: 'wrap', label: 'Wrap at 76 chars', type: 'check' }, { id: 'dataurl', label: 'Files as data URL', type: 'check', value: true }],
  sample: 'Hello, world! 👋',
  run(s, o) { let r = o.url ? U.b64url(U.enc(s)) : U.b64(U.enc(s)); if (o.wrap) r = r.replace(/.{76}/g, '$&\n'); return r; },
  async onFile(f, ctx) {
    const o = ctx.opts(), b = await U.readFile(f, 'buffer');
    let r = o.url ? U.b64url(b) : U.b64(b);
    if (o.dataurl && !o.url) r = `data:${f.type || 'application/octet-stream'};base64,${r}`;
    else if (o.wrap) r = r.replace(/.{76}/g, '$&\n');
    ctx.setInput(`[file] ${f.name} (${U.fmtBytes(f.size)})`);
    ctx.setResult({ out: r, note: `${f.name}: ${U.fmtBytes(f.size)} → ${U.fmtBytes(r.length)} of Base64` });
  } });
TB.add({ name: 'Base64 Decoder', desc: 'Decode Base64 back to text or a file', tags: ['TEXT'], icon: 'binary', pop: 12,
  sample: 'SGVsbG8sIHdvcmxkISDwn5GL',
  run(s) {
    let mime = 'application/octet-stream';
    const m = s.trim().match(/^data:([^;,]+)?(?:;[^,]*)?,/); if (m) { mime = m[1] || mime; s = s.trim().slice(m[0].length); }
    if (!s.trim()) return '';
    const b = U.unb64(s);
    const ext = (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 6) || 'bin';
    try { const t = U.decStrict(b); if (/[\x00-\x08\x0e-\x1f]/.test(t)) throw 0; return { out: t, note: `${b.length} bytes of UTF-8 text` }; }
    catch { return { out: U.hex(b, ' ').replace(/(.{48})/g, '$1\n'), note: `Binary data (${U.fmtBytes(b.length)}): shown as hex. Use Download to save the file.`, download: { name: 'decoded.' + ext, data: b, mime } }; }
  } });
TB.add({ name: 'URL Encoder', desc: 'Percent-encode text for URLs and query strings', tags: ['TEXT'], icon: 'link', pop: 14,
  options: [{ id: 'mode', label: 'Mode', type: 'select', options: [['comp', 'Component (encodeURIComponent)'], ['full', 'Full URL (encodeURI)']], value: 'comp' }, { id: 'plus', label: 'Spaces as +', type: 'check' }],
  sample: 'name=Jane Doe & city=São Paulo',
  run(s, o) { let r = o.mode === 'full' ? encodeURI(s) : encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()); if (o.plus) r = r.replace(/%20/g, '+'); return r; } });
TB.add({ name: 'URL Decoder', desc: 'Decode percent-encoded URLs and parameters', tags: ['TEXT'], icon: 'link', pop: 15,
  options: [{ id: 'plus', label: 'Treat + as space', type: 'check', value: true }],
  sample: 'name%3DJane%20Doe%20%26%20city%3DS%C3%A3o%20Paulo',
  run(s, o) { if (o.plus) s = s.replace(/\+/g, ' '); try { return decodeURIComponent(s); } catch { throw new Error('Malformed percent-encoding (a % must be followed by two hex digits forming valid UTF-8)'); } } });
TB.add({ name: 'HTML Encoder', desc: 'Escape text as HTML entities', tags: ['TEXT', 'HTML'], icon: 'code', pop: 40,
  options: [{ id: 'all', label: 'Encode all non-ASCII', type: 'check' }, { id: 'named', label: 'Use &nbsp; &copy; style names', type: 'check', value: true }],
  sample: '<a href="/?q=1&lang=fr">Café © 2025</a>',
  run(s, o) {
    const NAMED = { '\u00a0': 'nbsp', '©': 'copy', '®': 'reg', '™': 'trade', '€': 'euro', '£': 'pound', '¥': 'yen', '—': 'mdash', '–': 'ndash', '…': 'hellip', '«': 'laquo', '»': 'raquo' };
    let r = s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    if (o.all) r = [...r].map(c => { const cp = c.codePointAt(0); if (cp < 128) return c; if (o.named && NAMED[c]) return `&${NAMED[c]};`; return `&#x${cp.toString(16).toUpperCase()};`; }).join('');
    return r;
  } });
TB.add({ name: 'HTML Decoder', desc: 'Turn &amp;amp; and &amp;#x27; back into characters', tags: ['TEXT', 'HTML'], icon: 'code', pop: 41,
  sample: '&lt;p&gt;Fish &amp;amp; chips &#x2014; &quot;caf&eacute;&quot; &#127829;&lt;/p&gt;',
  run(s) { const ta = document.createElement('textarea'); ta.innerHTML = s; return ta.value; } });

/* ---------------- byte encodings ---------------- */
TB.add({ name: 'Hex Encoder', desc: 'Text to hexadecimal UTF-8 bytes', tags: ['TEXT'], icon: 'binary', pop: 65,
  options: [{ id: 'sep', label: 'Separator', type: 'select', options: [['', 'None'], [' ', 'Space'], [':', 'Colon'], ['\\x', '\\x prefix'], ['0x', '0x, comma']], value: ' ' }, { id: 'up', label: 'Uppercase', type: 'check' }],
  sample: 'Hi! ✓',
  run(s, o) { const b = U.enc(s); let h = Array.from(b, x => x.toString(16).padStart(2, '0')); if (o.up) h = h.map(x => x.toUpperCase());
    if (o.sep === '\\x') return h.map(x => '\\x' + x).join(''); if (o.sep === '0x') return h.map(x => '0x' + x).join(', '); return h.join(o.sep); } });
TB.add({ name: 'Hex Decoder', desc: 'Hexadecimal bytes back to text', tags: ['TEXT'], icon: 'binary', pop: 66,
  sample: '48 69 21 20 e2 9c 93', run(s) { s = s.replace(/\\x/gi, ''); const b = U.unhex(s); try { return U.decStrict(b); } catch { return { out: U.dec(b), note: 'Some bytes were not valid UTF-8 and show as �' }; } } });
const bytesTool = (name, desc, base, width, pop, sample) => TB.add({ name, desc, tags: ['TEXT'], icon: 'binary', pop, options: [dirOpt('Text → codes', 'Codes → text')], sample,
  run(s, o) {
    const re = base === 2 ? /^[01\s,]+$/ : base === 8 ? /^[0-7\s,]+$/ : /^[\d\s,]+$/;
    const dec = o.dir === 'dec' || (o.dir === 'auto' && s.trim() && re.test(s));
    if (dec) {
      const parts = s.trim().split(/[\s,]+/).filter(Boolean);
      const bytes = parts.map(p => { const v = parseInt(p, base); if (isNaN(v) || v > 255) throw new Error(`“${p}” is not a byte value`); return v; });
      return { out: U.dec(Uint8Array.from(bytes)), note: 'Decoded ' + bytes.length + ' bytes' };
    }
    return { out: Array.from(U.enc(s), x => x.toString(base).padStart(width, '0')).join(' '), note: 'Encoded as UTF-8 bytes' };
  } });
bytesTool('Text ⇄ Binary', 'Text to 8-bit binary and back', 2, 8, 45, 'Hi!');
bytesTool('Text ⇄ ASCII Codes', 'Characters to decimal byte values and back', 10, 0, 70, 'Hello');
bytesTool('Text ⇄ Octal', 'Characters to octal byte values and back', 8, 3, 96, 'Hello');

TB.add({ name: 'Unicode Escape Converter', desc: 'Text ⇄ \\u escapes, code points and back', tags: ['TEXT'], icon: 'text', pop: 88,
  options: [dirOpt('Escape', 'Unescape'), { id: 'style', label: 'Style', type: 'select', options: [['js', '\\uXXXX (JS/JSON)'], ['es6', '\\u{X} (ES6)'], ['py', '\\UXXXXXXXX (Python)'], ['css', '\\X (CSS)']], value: 'js' }, { id: 'all', label: 'Escape ASCII too', type: 'check' }],
  sample: 'Café ☕ — 日本',
  run(s, o) {
    const dec = o.dir === 'dec' || (o.dir === 'auto' && /\\(u\{?[0-9a-f]|U[0-9a-f]{8}|x[0-9a-f]{2})/i.test(s));
    if (dec) return s.replace(/\\u\{([0-9a-fA-F]+)\}|\\U([0-9a-fA-F]{8})|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})/g, (m, a, b, c, d) => String.fromCodePoint(parseInt(a || b || c || d, 16)))
      .replace(/[\ud800-\udbff][\udc00-\udfff]/g, x => x);
    return [...s].map(ch => {
      const cp = ch.codePointAt(0);
      if (cp < 128 && !o.all) return ch;
      if (o.style === 'es6') return `\\u{${cp.toString(16).toUpperCase()}}`;
      if (o.style === 'py') return cp > 0xffff ? '\\U' + cp.toString(16).padStart(8, '0') : '\\u' + cp.toString(16).padStart(4, '0');
      if (o.style === 'css') return '\\' + cp.toString(16).toUpperCase() + ' ';
      return ch.split('').map(u => '\\u' + u.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('');
    }).join('');
  } });
TB.add({ name: 'Text ⇄ Unicode Code Points', desc: 'U+0041 notation for every character', tags: ['TEXT'], icon: 'text', pop: 97, options: [dirOpt('Text → U+', 'U+ → text')],
  sample: 'Hi 👋', run(s, o) {
    const dec = o.dir === 'dec' || (o.dir === 'auto' && /^(\s*U\+[0-9a-f]+\s*)+$/i.test(s));
    if (dec) return s.replace(/U\+([0-9a-fA-F]{1,6})\s?/g, (m, h) => String.fromCodePoint(parseInt(h, 16)));
    return [...s].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
  } });

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
U.b32enc = (b, pad = true) => { let bits = 0, val = 0, out = ''; for (const x of b) { val = (val << 8) | x; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } } if (bits > 0) out += B32[(val << (5 - bits)) & 31]; if (pad) while (out.length % 8) out += '='; return out; };
U.b32dec = s => { s = s.toUpperCase().replace(/[\s=-]/g, ''); let bits = 0, val = 0; const out = []; for (const c of s) { const i = B32.indexOf(c); if (i < 0) throw new Error(`“${c}” is not a Base32 character`); val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } } return Uint8Array.from(out); };
TB.add({ name: 'Base32 Encode / Decode', desc: 'RFC 4648 Base32, as used by TOTP secrets', tags: ['TEXT'], icon: 'binary', pop: 95,
  options: [dirOpt(), { id: 'pad', label: 'Padding (=)', type: 'check', value: true }], sample: 'Hello!',
  run(s, o) { const dec = o.dir === 'dec' || (o.dir === 'auto' && s.trim() && /^[A-Z2-7=\s]+$/.test(s.trim()) && s.trim().replace(/[\s=]/g, '').length % 8 !== 1);
    return dec ? U.dec(U.b32dec(s)) : U.b32enc(U.enc(s), o.pad); } });
TB.add({ name: 'ROT13', desc: 'The classic letter-rotation cipher', tags: ['TEXT'], icon: 'text', pop: 99,
  options: [{ id: 'n', label: 'Shift', type: 'number', value: 13, min: 1, max: 25 }], sample: 'Why did the chicken cross the road?',
  run: (s, o) => s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + o.n) % 26 + b); }) });
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-', '@': '.--.-.' };
const RMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
TB.add({ name: 'Morse Code Translator', desc: 'Text ⇄ Morse code', tags: ['TEXT'], icon: 'text', pop: 92, options: [dirOpt('Text → Morse', 'Morse → text')],
  sample: 'SOS Help', run(s, o) {
    const dec = o.dir === 'dec' || (o.dir === 'auto' && /^[.\-·•−–\/\s|]+$/.test(s.trim()) && s.trim());
    if (dec) return s.trim().replace(/[·•]/g, '.').replace(/[−–]/g, '-').split(/\s*[\/|]\s*|\s{3,}/).map(w => w.split(/\s+/).map(c => RMORSE[c] ?? (c ? '�' : '')).join('')).join(' ');
    return s.toUpperCase().split(/\s+/).filter(Boolean).map(w => [...w].map(c => MORSE[c] ?? '').filter(Boolean).join(' ')).join(' / ');
  } });

TB.add({ name: 'Unicode Character Inspector', desc: 'Code point, UTF-8/16 bytes and type of every character', tags: ['TEXT'], icon: 'text', pop: 98, html: true,
  sample: 'A é 😀\u200b',
  run(s) {
    const chars = [...s].slice(0, 500);
    const kind = c => /\p{Lu}/u.test(c) ? 'Uppercase letter' : /\p{Ll}/u.test(c) ? 'Lowercase letter' : /\p{L}/u.test(c) ? 'Letter' : /\p{Nd}/u.test(c) ? 'Digit' : /\p{N}/u.test(c) ? 'Number' : /\p{Extended_Pictographic}/u.test(c) ? 'Emoji / pictograph' : /\p{Zs}/u.test(c) ? 'Space' : /\p{Cf}/u.test(c) ? 'Format (invisible)' : /\p{Cc}/u.test(c) ? 'Control' : /\p{P}/u.test(c) ? 'Punctuation' : /\p{S}/u.test(c) ? 'Symbol' : /\p{M}/u.test(c) ? 'Combining mark' : 'Other';
    const show = c => /\p{Cc}|\p{Cf}|\s/u.test(c) ? `<span class="badge">${c === ' ' ? 'SPACE' : c === '\n' ? 'LF' : c === '\t' ? 'TAB' : 'U+' + c.codePointAt(0).toString(16).toUpperCase()}</span>` : U.esc(c);
    return { html: `<div class="tbl-wrap" style="max-height:none;border:0"><table class="tbl"><thead><tr><th>Char</th><th>Code point</th><th>Type</th><th>UTF-8</th><th>UTF-16</th><th>HTML</th></tr></thead><tbody>${chars.map(c => { const cp = c.codePointAt(0); return `<tr><td style="font-size:18px">${show(c)}</td><td class="m">U+${cp.toString(16).toUpperCase().padStart(4, '0')} (${cp})</td><td>${kind(c)}</td><td class="m">${U.hex(U.enc(c), ' ')}</td><td class="m">${c.split('').map(u => u.charCodeAt(0).toString(16).padStart(4, '0')).join(' ')}</td><td class="m">&amp;#${cp};</td></tr>`; }).join('')}</tbody></table></div>`,
      note: `${chars.length} characters, ${s.length} UTF-16 units, ${U.enc(s).length} UTF-8 bytes` };
  } });

/* ---------------- case & text ---------------- */
const caseTool = (name, desc, f, pop, sample = 'hello world from KitGully\nuserID and XMLParser') => TB.add({ name, desc, tags: ['TEXT'], icon: 'case', pop, sample, run: s => U.perLine(s, l => l.trim() ? f(l) : l) });
const W = U.words;
caseTool('camelCase', 'Convert text to camelCase', l => W(l).map((w, i) => i ? U.cap(w) : w.toLowerCase()).join(''), 54);
caseTool('PascalCase', 'Convert text to PascalCase', l => W(l).map(U.cap).join(''), 74);
caseTool('snake_case', 'Convert text to snake_case', l => W(l).map(w => w.toLowerCase()).join('_'), 59);
caseTool('kebab-case', 'Convert text to kebab-case', l => W(l).map(w => w.toLowerCase()).join('-'), 61);
caseTool('CONSTANT_CASE', 'Convert text to CONSTANT_CASE', l => W(l).map(w => w.toUpperCase()).join('_'), 76);
caseTool('dot.case', 'Convert text to dot.case', l => W(l).map(w => w.toLowerCase()).join('.'), 91);
caseTool('path/case', 'Convert text to path/case', l => W(l).map(w => w.toLowerCase()).join('/'), 93);
caseTool('lowercase', 'Convert text to lowercase', l => l.toLowerCase(), 79);
caseTool('UPPERCASE', 'Convert text to UPPERCASE', l => l.toUpperCase(), 80);
const SMALL = new Set('a an and as at but by for in nor of on or per the to vs via'.split(' '));
caseTool('Title Case', 'Convert text to Title Case', l => { const ws = l.toLowerCase().split(/(\s+)/); const idx = ws.map((w, i) => /\S/.test(w) ? i : -1).filter(i => i >= 0); return ws.map((w, i) => /\S/.test(w) && (!SMALL.has(w) || i === idx[0] || i === idx[idx.length - 1]) ? w.replace(/^(\W*)(\p{L})/u, (m, p, c) => p + c.toUpperCase()) : w).join(''); }, 81, 'the lord of the rings: the return of the king');
caseTool('Sentence case', 'Convert text to Sentence case', l => l.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, p, c) => p + c.toUpperCase()), 82, 'THIS IS LOUD. please calm down! ok?');
TB.add({ name: 'Slug Generator', desc: 'Turn titles into clean URL slugs', tags: ['TEXT'], icon: 'case', pop: 43,
  options: [{ id: 'sep', label: 'Separator', type: 'select', options: [['-', 'Hyphen -'], ['_', 'Underscore _'], ['.', 'Dot .']], value: '-' }, { id: 'max', label: 'Max length (0 = none)', type: 'number', value: 0, min: 0 }, { id: 'lower', label: 'Lowercase', type: 'check', value: true }],
  sample: 'Ten Tips & Tricks for Café Owners — 2025 Edition!',
  run: (s, o) => U.perLine(s, l => { const map = { ß: 'ss', æ: 'ae', ø: 'o', œ: 'oe', đ: 'd', ł: 'l', '&': ' and ' }; let r = l.replace(/[ßæøœđł&]/gi, c => map[c.toLowerCase()] || c).normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); if (o.lower) r = r.toLowerCase(); r = r.replace(/[^A-Za-z0-9]+/g, o.sep).replace(new RegExp(`^\\${o.sep}+|\\${o.sep}+$`, 'g'), ''); if (o.max > 0) r = r.slice(0, o.max).replace(new RegExp(`\\${o.sep}+$`), ''); return r; }) });
TB.add({ name: 'Whitespace Visualizer', desc: 'Reveal tabs, non-breaking spaces and invisible characters', tags: ['TEXT'], icon: 'text', pop: 89, html: true,
  sample: 'Normal text\twith a tab,\u00a0a non-breaking space,\u200b a zero-width space  \nand trailing spaces   ',
  run(s) {
    const c = { space: 0, tab: 0, nbsp: 0, zw: 0, cr: 0, trailing: 0 };
    s.split('\n').forEach(l => { if (/[ \t]+\r?$/.test(l)) c.trailing++; });
    const html = [...s].map(ch => {
      if (ch === ' ') { c.space++; return '<span class="ws-sp">·</span>'; }
      if (ch === '\t') { c.tab++; return '<span class="ws-tab">→\t</span>'; }
      if (ch === '\u00a0') { c.nbsp++; return '<span class="ws-bad" title="U+00A0 no-break space">⍽</span>'; }
      if (/[\u200b-\u200f\u2028\u2029\u2060\ufeff\u00ad]/.test(ch)) { c.zw++; return `<span class="ws-bad" title="U+${ch.charCodeAt(0).toString(16).toUpperCase()}">U+${ch.charCodeAt(0).toString(16).toUpperCase()}</span>`; }
      if (/[\u2000-\u200a\u202f\u205f\u3000]/.test(ch)) { c.nbsp++; return `<span class="ws-bad" title="Unusual space U+${ch.charCodeAt(0).toString(16).toUpperCase()}">␣</span>`; }
      if (ch === '\r') { c.cr++; return '<span class="ws-tab">␍</span>'; }
      if (ch === '\n') return '<span class="ws-sp">↵</span>\n';
      return U.esc(ch);
    }).join('');
    return { html: `<div style="font-family:var(--font-mono);white-space:pre-wrap;word-break:break-all;font-size:13px">${html}</div>`, note: `${c.space} spaces · ${c.tab} tabs · ${c.nbsp} unusual spaces · ${c.zw} invisible chars · ${c.cr} CR · ${c.trailing} lines with trailing whitespace` };
  } });

/* ---------------- number base ---------------- */
TB.add({
  name: 'Number Base Converter', desc: 'Binary, octal, decimal, hex and any base 2–36, any size', icon: 'binary', pop: 56,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>NUMBER</span><input class="inp mono" id="nv" value="255" spellcheck="false"></label>
      <label class="field"><span>FROM BASE</span><select class="inp" id="nf">${[2, 8, 10, 16, 32, 36].map(b => `<option ${b === 10 ? 'selected' : ''}>${b}</option>`).join('')}<option value="c">Custom…</option></select></label>
      <label class="field" id="ncw" hidden><span>CUSTOM</span><input class="inp" id="nc" type="number" min="2" max="36" value="3" style="width:70px"></label>
      <label class="field"><span>ALSO SHOW BASE</span><input class="inp" id="nt" type="number" min="2" max="36" value="7" style="width:70px"></label></div>
      <div id="nout"></div><div class="note" id="nn"></div>`;
    const $ = s => el.querySelector(s);
    const parse = (str, base) => {
      str = str.trim().toLowerCase().replace(/[_\s]/g, ''); let neg = false;
      if (str.startsWith('-')) { neg = true; str = str.slice(1); }
      if (base === 16) str = str.replace(/^0x/, ''); if (base === 2) str = str.replace(/^0b/, ''); if (base === 8) str = str.replace(/^0o/, '');
      if (!str) throw new Error('Enter a number');
      let v = 0n; const B = BigInt(base);
      for (const ch of str) { const d = parseInt(ch, 36); if (isNaN(d) || d >= base) throw new Error(`“${ch}” is not a valid digit in base ${base}`); v = v * B + BigInt(d); }
      return neg ? -v : v;
    };
    const upd = () => {
      const fb = $('#nf').value === 'c' ? +$('#nc').value : +$('#nf').value;
      $('#ncw').hidden = $('#nf').value !== 'c';
      try {
        const v = parse($('#nv').value, fb), tb = Math.min(36, Math.max(2, +$('#nt').value || 7));
        const abs = v < 0n ? -v : v, sign = v < 0n ? '-' : '';
        const rows = [['Binary (2)', sign + abs.toString(2).replace(/\B(?=(\d{4})+$)/g, ' ')], ['Octal (8)', sign + abs.toString(8)], ['Decimal (10)', v.toString()], ['Decimal, grouped', sign + abs.toString().replace(/\B(?=(\d{3})+$)/g, ',')], ['Hexadecimal (16)', sign + abs.toString(16).toUpperCase()], ['Base 32', sign + abs.toString(32)], ['Base 36', sign + abs.toString(36)], [`Base ${tb}`, sign + abs.toString(tb)], ['Bits needed', abs === 0n ? '1' : String(abs.toString(2).length)]];
        $('#nout').innerHTML = U.kv(rows); $('#nn').textContent = 'Click a value to copy it.'; $('#nn').className = 'note';
      } catch (e) { $('#nout').innerHTML = ''; $('#nn').textContent = e.message; $('#nn').className = 'note err'; }
    };
    el.addEventListener('input', upd); el.addEventListener('change', upd);
    el.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c) U.copy(c.dataset.copy.replace(/[ ,]/g, '')); });
    upd();
  },
});
})();
