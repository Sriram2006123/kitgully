/* Hashes, IDs, random values, JWT, keys, TOTP. */
'use strict';
(function () {
const kvCopy = el => el.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy) U.copy(c.dataset.copy); });

/* ---------- hashing ---------- */
const hmacMd5 = (key, msg) => {
  let k = key.length > 64 ? U.md5(key) : key; const kp = new Uint8Array(64); kp.set(k);
  const ip = kp.map(b => b ^ 0x36), op = kp.map(b => b ^ 0x5c);
  const inner = new Uint8Array(64 + msg.length); inner.set(ip); inner.set(msg, 64);
  const ih = U.md5(inner), outer = new Uint8Array(80); outer.set(op); outer.set(ih, 64);
  return U.md5(outer);
};
async function digest(alg, bytes, key) {
  if (alg === 'MD5') return key && key.length ? hmacMd5(key, bytes) : U.md5(bytes);
  return key && key.length ? U.hmac(alg, key, bytes) : U.sha(alg, bytes);
}
const ALGS = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
TB.add({ name: 'Hash Generator', desc: 'MD5, SHA-1, SHA-256, SHA-384, SHA-512 and HMAC', icon: 'hash', pop: 16,
  options: [{ id: 'alg', label: 'Algorithm', type: 'select', options: [['all', 'All'], ...ALGS], value: 'all' }, { id: 'key', label: 'HMAC key (optional)', value: '', width: 180 }, { id: 'enc', label: 'Output', type: 'select', options: [['hex', 'Hex'], ['HEX', 'HEX (upper)'], ['b64', 'Base64']], value: 'hex' }],
  sample: 'The quick brown fox jumps over the lazy dog',
  async run(s, o) {
    const b = U.enc(s), k = o.key ? U.enc(o.key) : null;
    const fmt = h => o.enc === 'b64' ? U.b64(h) : o.enc === 'HEX' ? U.hex(h).toUpperCase() : U.hex(h);
    const list = o.alg === 'all' ? ALGS : [o.alg];
    const res = await Promise.all(list.map(a => digest(a, b, k)));
    const out = list.length === 1 ? fmt(res[0]) : list.map((a, i) => `${(k ? 'HMAC-' : '') + a}: ${fmt(res[i])}`).join('\n');
    return { out, note: `${b.length} bytes hashed${k ? ' with HMAC' : ''}${list.includes('MD5') || list.includes('SHA-1') ? ' · MD5 and SHA-1 are fine for checksums but not for security' : ''}` };
  } });
TB.add({ name: 'File Hash / Checksum', desc: 'MD5, SHA-1, SHA-256, SHA-384 and SHA-512 of any file, to verify downloads', icon: 'hash', pop: 69,
  render(el) {
    el.innerHTML = `<label class="drop" id="fd"><input type="file" hidden id="ff"><div><div style="font-size:16px">Drop a file here or click to choose</div><div class="note">The file is read on your device and never uploaded.</div></div></label>
      <div class="opts" style="margin-top:16px"><label class="field wide"><span>EXPECTED CHECKSUM (OPTIONAL)</span><input class="inp mono" id="fv" placeholder="Paste the checksum from the download page" spellcheck="false"></label></div><div id="fr"></div><div class="note" id="fn"></div>`;
    const $ = s => el.querySelector(s); let hashes = null;
    const verify = () => { const v = $('#fv').value.trim().toLowerCase().replace(/^\w+[:=]\s*/, ''); if (!hashes || !v) { $('#fn').className = 'note'; $('#fn').textContent = hashes ? 'Click a hash to copy it.' : ''; return; } const hit = Object.entries(hashes).find(([, h]) => h === v); $('#fn').className = hit ? 'note ok-txt' : 'note err'; $('#fn').textContent = hit ? `✓ Match: the ${hit[0]} checksum is identical.` : '✗ No match. The file may be corrupted, or the checksum is for a different file.'; };
    const go = async f => {
      $('#fr').innerHTML = `<div class="note">Reading ${U.esc(f.name)}…</div>`;
      const b = await U.readFile(f, 'buffer'); hashes = {};
      for (const a of ALGS) hashes[a] = U.hex(await digest(a, b));
      $('#fr').innerHTML = U.kv([['File', f.name], ['Size', `${U.fmtBytes(f.size)} (${f.size.toLocaleString()} bytes)`], ['Type', f.type || 'unknown'], ...ALGS.map(a => [a, hashes[a]])]);
      verify();
    };
    $('#ff').onchange = e => e.target.files[0] && go(e.target.files[0]);
    $('#fd').ondragover = e => { e.preventDefault(); $('#fd').classList.add('over'); };
    $('#fd').ondragleave = () => $('#fd').classList.remove('over');
    $('#fd').ondrop = e => { e.preventDefault(); $('#fd').classList.remove('over'); e.dataTransfer.files[0] && go(e.dataTransfer.files[0]); };
    $('#fv').oninput = verify; kvCopy(el);
  } });

/* ---------- identifiers & random ---------- */
const uuid7 = () => { const b = U.rand(16), t = Date.now(); for (let i = 0; i < 6; i++) b[i] = Math.floor(t / 2 ** (8 * (5 - i))) & 255; b[6] = (b[6] & 15) | 0x70; b[8] = (b[8] & 63) | 128; return b; };
const uuidStr = b => { const h = U.hex(b); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
TB.add({ name: 'UUID Generator', desc: 'Generate random v4 and time-ordered v7 UUIDs', icon: 'finger', pop: 2, noInput: true, filename: 'uuids.txt',
  options: [{ id: 'v', label: 'Version', type: 'select', options: [['4', 'v4 (random)'], ['7', 'v7 (time-ordered)'], ['nil', 'Nil (all zeros)']], value: '4' }, { id: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 10000 }, { id: 'up', label: 'Uppercase', type: 'check' }, { id: 'nh', label: 'No hyphens', type: 'check' }, { id: 'br', label: '{braces}', type: 'check' }],
  run(s, o) {
    const n = Math.min(10000, Math.max(1, o.n));
    const out = Array.from({ length: n }, () => { let u = o.v === 'nil' ? '00000000-0000-0000-0000-000000000000' : o.v === '7' ? uuidStr(uuid7()) : U.uuid4(); if (o.nh) u = u.replace(/-/g, ''); if (o.up) u = u.toUpperCase(); return o.br ? `{${u}}` : u; });
    return { out: out.join('\n'), note: `${n} UUID${n > 1 ? 's' : ''} · generated with crypto.getRandomValues` };
  } });
const NANO_SETS = { default: '_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', alnum: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: '0123456789abcdefghijklmnopqrstuvwxyz', hex: '0123456789abcdef', num: '0123456789', nolook: '346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz' };
TB.add({ name: 'Nano ID Generator', desc: 'Short, URL-safe random IDs with custom alphabets', icon: 'finger', pop: 50.5, noInput: true,
  options: [{ id: 'size', label: 'Length', type: 'number', value: 21, min: 2, max: 256 }, { id: 'set', label: 'Alphabet', type: 'select', options: [['default', 'URL-safe (A-Za-z0-9_-)'], ['alnum', 'Alphanumeric'], ['lower', 'Lowercase + digits'], ['hex', 'Hex'], ['num', 'Numbers'], ['nolook', 'No look-alikes'], ['custom', 'Custom…']], value: 'default' }, { id: 'custom', label: 'Custom alphabet', value: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', width: 220 }, { id: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 10000 }],
  run(s, o) {
    const abc = [...new Set(o.set === 'custom' ? o.custom : NANO_SETS[o.set])]; if (abc.length < 2) throw new Error('The alphabet needs at least 2 different characters');
    const size = Math.min(256, Math.max(2, o.size));
    const ids = Array.from({ length: Math.min(10000, o.n) }, () => Array.from({ length: size }, () => abc[U.randInt(abc.length)]).join(''));
    const bits = size * Math.log2(abc.length);
    return { out: ids.join('\n'), note: `${bits.toFixed(0)} bits of randomness per ID` };
  } });
TB.add({ name: 'Random String Generator', desc: 'Random strings from any mix of character sets', icon: 'dice', pop: 63.5, noInput: true,
  options: [{ id: 'len', label: 'Length', type: 'number', value: 16, min: 1, max: 4096 }, { id: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 5000 }, { id: 'up', label: 'A–Z', type: 'check', value: true }, { id: 'lo', label: 'a–z', type: 'check', value: true }, { id: 'dg', label: '0–9', type: 'check', value: true }, { id: 'sy', label: 'Symbols', type: 'check' }, { id: 'amb', label: 'Avoid look-alikes (Il1O0)', type: 'check' }, { id: 'extra', label: 'Extra characters', value: '', width: 120 }],
  run(s, o) {
    const sets = []; if (o.up) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ'); if (o.lo) sets.push('abcdefghijklmnopqrstuvwxyz'); if (o.dg) sets.push('0123456789'); if (o.sy) sets.push('!@#$%^&*()-_=+[]{};:,.?/~'); if (o.extra) sets.push(o.extra);
    let clean = sets.map(x => o.amb ? x.replace(/[Il1O0o]/g, '') : x).filter(Boolean);
    const pool = [...new Set(clean.join(''))]; if (!pool.length) throw new Error('Choose at least one character set');
    const len = Math.min(4096, Math.max(1, o.len));
    const one = () => { const a = Array.from({ length: len }, () => pool[U.randInt(pool.length)]); if (len >= clean.length) clean.forEach((set, i) => { if (!a.some(c => set.includes(c))) { const pos = U.randInt(len); a[pos] = set[U.randInt(set.length)]; } }); return a.join(''); };
    return { out: Array.from({ length: Math.min(5000, o.n) }, one).join('\n'), note: `≈ ${(len * Math.log2(pool.length)).toFixed(0)} bits of entropy each` };
  } });
TB.add({ name: 'Secret Key Generator', desc: '256-bit (or other) keys as hex, Base64 or Base64URL', icon: 'lock', pop: 64.5, noInput: true,
  options: [{ id: 'bits', label: 'Size', type: 'select', options: [['128', '128-bit'], ['192', '192-bit'], ['256', '256-bit'], ['384', '384-bit'], ['512', '512-bit']], value: '256' }, { id: 'fmt', label: 'Format', type: 'select', options: [['hex', 'Hex'], ['b64', 'Base64'], ['b64url', 'Base64URL']], value: 'hex' }, { id: 'n', label: 'How many', type: 'number', value: 1, min: 1, max: 100 }],
  run(s, o) { const keys = Array.from({ length: Math.min(100, o.n) }, () => { const b = U.rand(+o.bits / 8); return o.fmt === 'hex' ? U.hex(b) : o.fmt === 'b64' ? U.b64(b) : U.b64url(b); }); return { out: keys.join('\n'), note: 'Suitable for JWT HMAC secrets, session keys and API tokens.' }; } });

/* ---------- JWT ---------- */
const JALG = {
  HS256: { k: 'hmac', hash: 'SHA-256' }, HS384: { k: 'hmac', hash: 'SHA-384' }, HS512: { k: 'hmac', hash: 'SHA-512' },
  RS256: { k: 'rsa', name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, RS384: { k: 'rsa', name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-384' }, RS512: { k: 'rsa', name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' },
  PS256: { k: 'rsa', name: 'RSA-PSS', hash: 'SHA-256', salt: 32 }, PS384: { k: 'rsa', name: 'RSA-PSS', hash: 'SHA-384', salt: 48 }, PS512: { k: 'rsa', name: 'RSA-PSS', hash: 'SHA-512', salt: 64 },
  ES256: { k: 'ec', curve: 'P-256', hash: 'SHA-256' }, ES384: { k: 'ec', curve: 'P-384', hash: 'SHA-384' }, ES512: { k: 'ec', curve: 'P-521', hash: 'SHA-512' },
  EdDSA: { k: 'ed' },
};
const importParams = a => a.k === 'hmac' ? { name: 'HMAC', hash: a.hash } : a.k === 'rsa' ? { name: a.name, hash: a.hash } : a.k === 'ec' ? { name: 'ECDSA', namedCurve: a.curve } : { name: 'Ed25519' };
const signParams = a => a.k === 'hmac' ? 'HMAC' : a.k === 'rsa' ? (a.salt ? { name: 'RSA-PSS', saltLength: a.salt } : 'RSASSA-PKCS1-v1_5') : a.k === 'ec' ? { name: 'ECDSA', hash: a.hash } : 'Ed25519';
const pemDer = pem => { const m = pem.match(/-----BEGIN ([A-Z ]+)-----([\s\S]+?)-----END \1-----/); if (!m) throw new Error('Paste a PEM key (-----BEGIN … KEY-----)'); return { label: m[1], der: U.unb64(m[2]) }; };
async function jwtKey(alg, keyText, usage) {
  const a = JALG[alg]; if (!a) throw new Error(`Unsupported algorithm “${alg}”`);
  if (a.k === 'hmac') { const raw = keyText.startsWith('base64:') ? U.unb64(keyText.slice(7)) : U.enc(keyText); return crypto.subtle.importKey('raw', raw.length ? raw : new Uint8Array(a.hash === 'SHA-256' ? 64 : 128), { name: 'HMAC', hash: a.hash }, false, [usage]); }
  const t = keyText.trim();
  if (t.startsWith('{')) return crypto.subtle.importKey('jwk', JSON.parse(t), importParams(a), false, [usage]);
  const { label, der } = pemDer(t);
  if (label === 'RSA PRIVATE KEY' || label === 'RSA PUBLIC KEY' || label === 'EC PRIVATE KEY') throw new Error(`“${label}” (PKCS#1/SEC1) isn't supported by browsers; convert it to PKCS#8/SPKI (“PRIVATE KEY” / “PUBLIC KEY”)`);
  return crypto.subtle.importKey(usage === 'sign' ? 'pkcs8' : 'spki', der, importParams(a), false, [usage]);
}
const b64j = o => U.b64url(U.enc(JSON.stringify(o)));
const decPart = p => JSON.parse(U.dec(U.unb64(p)));
TB.add({ name: 'JWT Decoder', desc: 'Decode header and claims, check expiry and verify signatures', icon: 'key', pop: 5,
  render(el) {
    el.innerHTML = `<div class="panes"><div class="pane"><div class="pane-h"><span>ENCODED TOKEN</span></div><textarea class="io in wrap short" id="jt" spellcheck="false"></textarea>
        <div class="pane-h" style="margin-top:14px"><span>VERIFY SIGNATURE: SECRET OR PUBLIC KEY</span></div><textarea class="io wrap" id="jk" spellcheck="false" style="min-height:90px" placeholder="HMAC secret, or a PEM public key / JWK for RS, PS, ES and EdDSA">your-256-bit-secret</textarea><div class="note" id="jv"></div></div>
      <div class="pane"><div class="pane-h"><span>HEADER</span></div><pre class="io" id="jh" style="min-height:0"></pre><div class="pane-h" style="margin-top:12px"><span>PAYLOAD</span></div><pre class="io" id="jp" style="min-height:0"></pre><div id="jc" style="margin-top:12px"></div></div></div><div class="note" id="je"></div>`;
    const $ = s => el.querySelector(s);
    const sample = async () => { const h = { alg: 'HS256', typ: 'JWT' }, now = Math.floor(Date.now() / 1000); const p = { sub: '1234567890', name: 'Ada Lovelace', role: 'admin', iat: now, exp: now + 3600 }; const si = b64j(h) + '.' + b64j(p); const k = await jwtKey('HS256', 'your-256-bit-secret', 'sign'); return si + '.' + U.b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, U.enc(si)))); };
    const upd = async () => {
      const t = $('#jt').value.trim().replace(/^Bearer\s+/i, '');
      $('#je').textContent = ''; $('#jv').textContent = '';
      if (!t) { $('#jh').textContent = $('#jp').textContent = ''; $('#jc').innerHTML = ''; return; }
      const parts = t.split('.');
      try {
        if (parts.length !== 3) throw new Error(`A JWT has 3 parts separated by dots; this has ${parts.length}${parts.length === 5 ? ' (looks like an encrypted JWE, which can’t be decoded without the key)' : ''}.`);
        const h = decPart(parts[0]), p = decPart(parts[1]);
        $('#jh').textContent = JSON.stringify(h, null, 2); $('#jp').textContent = JSON.stringify(p, null, 2);
        const now = Date.now() / 1000, d = s => typeof s === 'number' ? `${new Date(s * 1000).toLocaleString()} (${U.relTime(new Date(s * 1000))})` : String(s);
        const rows = [['Algorithm', h.alg], ['Type', h.typ]];
        if (p.iss) rows.push(['Issuer (iss)', p.iss]); if (p.sub) rows.push(['Subject (sub)', p.sub]); if (p.aud) rows.push(['Audience (aud)', [].concat(p.aud).join(', ')]);
        if (p.iat) rows.push(['Issued at (iat)', d(p.iat)]); if (p.nbf) rows.push(['Not before (nbf)', d(p.nbf)]);
        if (p.exp) rows.push(['Expires (exp)', d(p.exp)]);
        rows.push(['Status', p.exp && p.exp < now ? '<span class="badge bad">EXPIRED</span>' : p.nbf && p.nbf > now ? '<span class="badge warn">NOT YET VALID</span>' : '<span class="badge ok">TIME-VALID</span>', true]);
        $('#jc').innerHTML = U.kv(rows);
        const key = $('#jk').value;
        if (h.alg === 'none') { $('#jv').className = 'note err'; $('#jv').textContent = '⚠ alg “none”: this token is unsigned and must not be trusted.'; return; }
        if (!key.trim()) { $('#jv').className = 'note'; $('#jv').textContent = 'Enter a secret or public key to verify the signature.'; return; }
        const k = await jwtKey(h.alg, key, 'verify'), a = JALG[h.alg];
        const ok = await crypto.subtle.verify(signParams(a), k, U.unb64(parts[2]), U.enc(parts[0] + '.' + parts[1]));
        $('#jv').className = ok ? 'note ok-txt' : 'note err'; $('#jv').textContent = ok ? '✓ Signature verified' : '✗ Invalid signature for this key';
      } catch (e) { $('#je').className = 'note err'; $('#je').textContent = e.message.startsWith('Unexpected') || e instanceof SyntaxError ? 'Could not decode: the header or payload is not valid Base64URL JSON.' : e.message; }
    };
    el.addEventListener('input', upd);
    sample().then(t => { $('#jt').value = t; upd(); });
  } });
TB.add({ name: 'JWT Generator / Signer', desc: 'Sign JWTs with HS256, RS256, PS256, ES256 or EdDSA', icon: 'key', pop: 36,
  render(el) {
    const now = Math.floor(Date.now() / 1000);
    el.innerHTML = `<div class="opts"><label class="field"><span>ALGORITHM</span><select class="inp" id="ga">${Object.keys(JALG).map(a => `<option>${a}</option>`).join('')}</select></label>
      <label class="field"><span>EXPIRES IN</span><select class="inp" id="gx"><option value="0">No exp</option><option value="900">15 minutes</option><option value="3600" selected>1 hour</option><option value="86400">1 day</option><option value="604800">7 days</option></select></label>
      <button class="btn sm" id="gk">Generate key pair</button></div>
      <div class="panes"><div class="pane"><div class="pane-h"><span>PAYLOAD (JSON)</span></div><textarea class="io short" id="gp" spellcheck="false">${U.esc(JSON.stringify({ sub: 'user_123', name: 'Ada Lovelace', role: 'admin', iat: now }, null, 2))}</textarea>
        <div class="pane-h" style="margin-top:12px"><span id="gkl">SECRET</span></div><textarea class="io wrap" id="gs" spellcheck="false" style="min-height:110px">${U.b64url(U.rand(32))}</textarea><div class="note">For HS algorithms, prefix with base64: to use a Base64 secret.</div></div>
      <div class="pane"><div class="pane-h"><span>SIGNED TOKEN</span><div class="pane-acts"><button class="btn sm" id="gc">Copy</button><button class="btn sm" id="gd">Open in decoder</button></div></div><textarea class="io wrap short" id="go" readonly></textarea>
        <div class="pane-h" style="margin-top:12px"><span>PUBLIC KEY (FOR VERIFYING)</span></div><textarea class="io wrap" id="gpub" readonly style="min-height:110px" placeholder="Generate a key pair to see its public key"></textarea><div class="note" id="gn"></div></div></div>`;
    const $ = s => el.querySelector(s);
    const sync = () => { const a = JALG[$('#ga').value]; $('#gkl').textContent = a.k === 'hmac' ? 'SECRET' : 'PRIVATE KEY (PKCS#8 PEM or JWK)'; $('#gk').hidden = a.k === 'hmac'; };
    const sign = async () => {
      sync();
      const alg = $('#ga').value, a = JALG[alg];
      try {
        const p = U.jsonParse($('#gp').value); const x = +$('#gx').value; if (x) p.exp = (p.iat || Math.floor(Date.now() / 1000)) + x; else delete p.exp;
        const si = b64j({ alg, typ: 'JWT' }) + '.' + b64j(p);
        const k = await jwtKey(alg, $('#gs').value, 'sign');
        $('#go').value = si + '.' + U.b64url(new Uint8Array(await crypto.subtle.sign(signParams(a), k, U.enc(si))));
        $('#gn').className = 'note'; $('#gn').textContent = '';
      } catch (e) { $('#go').value = ''; $('#gn').className = 'note err'; $('#gn').textContent = e.name === 'DataError' ? 'That key does not match the chosen algorithm. Generate a key pair or paste a matching PKCS#8 key.' : e.message; }
    };
    $('#gk').onclick = async () => {
      const a = JALG[$('#ga').value];
      try {
        const params = a.k === 'rsa' ? { ...importParams(a), modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) } : importParams(a);
        const kp = await crypto.subtle.generateKey(params, true, ['sign', 'verify']);
        $('#gs').value = U.pem('PRIVATE KEY', new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey)));
        $('#gpub').value = U.pem('PUBLIC KEY', new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey)));
        sign();
      } catch (e) { $('#gn').className = 'note err'; $('#gn').textContent = a.k === 'ed' ? 'This browser does not support Ed25519 keys yet. Try a recent Chrome, Edge, Firefox or Safari.' : e.message; }
    };
    $('#ga').onchange = () => { const a = JALG[$('#ga').value]; $('#gpub').value = ''; if (a.k === 'hmac') { if ($('#gs').value.includes('BEGIN')) $('#gs').value = U.b64url(U.rand(32)); sign(); } else $('#gk').click(); };
    el.querySelectorAll('#gp,#gs').forEach(f => f.oninput = sign); $('#gx').onchange = sign;
    $('#gc').onclick = () => U.copy($('#go').value);
    $('#gd').onclick = () => { const t = $('#go').value; const k = JALG[$('#ga').value].k === 'hmac' ? $('#gs').value : $('#gpub').value; location.hash = '#/t/jwt-decoder'; setTimeout(() => { const v = document.querySelector('#jt'), kk = document.querySelector('#jk'); if (v) { v.value = t; kk.value = k; v.dispatchEvent(new Event('input', { bubbles: true })); } }, 60); };
    sign();
  } });

/* ---------- key pairs & SSH ---------- */
const sshStr = b => { const out = new Uint8Array(4 + b.length); new DataView(out.buffer).setUint32(0, b.length); out.set(b, 4); return out; };
const sshS = s => sshStr(U.enc(s));
const mpint = b => { let i = 0; while (i < b.length - 1 && b[i] === 0) i++; b = b.slice(i); if (b[0] & 0x80) { const c = new Uint8Array(b.length + 1); c.set(b, 1); b = c; } return sshStr(b); };
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; };
const u32 = n => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };
async function sshPublicBlob(kind, kp) {
  if (kind === 'ed25519') return cat(sshS('ssh-ed25519'), sshStr(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))));
  if (kind === 'rsa') { const j = await crypto.subtle.exportKey('jwk', kp.publicKey); return cat(sshS('ssh-rsa'), mpint(U.unb64(j.e)), mpint(U.unb64(j.n))); }
  const curve = { 'P-256': 'nistp256', 'P-384': 'nistp384', 'P-521': 'nistp521' }[kind];
  return cat(sshS('ecdsa-sha2-' + curve), sshS(curve), sshStr(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))));
}
const sshType = kind => kind === 'ed25519' ? 'ssh-ed25519' : kind === 'rsa' ? 'ssh-rsa' : 'ecdsa-sha2-' + { 'P-256': 'nistp256', 'P-384': 'nistp384', 'P-521': 'nistp521' }[kind];
async function opensshPrivate(kind, kp, comment) {
  const pub = await sshPublicBlob(kind, kp);
  let priv;
  if (kind === 'ed25519') {
    const p8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey)), seed = p8.slice(-32), pk = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    priv = cat(sshS('ssh-ed25519'), sshStr(pk), sshStr(cat(seed, pk)));
  } else if (kind === 'rsa') {
    const j = await crypto.subtle.exportKey('jwk', kp.privateKey), d = x => U.unb64(x);
    priv = cat(sshS('ssh-rsa'), mpint(d(j.n)), mpint(d(j.e)), mpint(d(j.d)), mpint(d(j.qi)), mpint(d(j.p)), mpint(d(j.q)));
  } else {
    const j = await crypto.subtle.exportKey('jwk', kp.privateKey), curve = { 'P-256': 'nistp256', 'P-384': 'nistp384', 'P-521': 'nistp521' }[kind];
    priv = cat(sshS('ecdsa-sha2-' + curve), sshS(curve), sshStr(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), mpint(U.unb64(j.d)));
  }
  const check = U.rand(4);
  let body = cat(check, check, priv, sshS(comment || ''));
  const padLen = (8 - (body.length % 8)) % 8; body = cat(body, Uint8Array.from({ length: padLen }, (_, i) => i + 1));
  const blob = cat(U.enc('openssh-key-v1\0'), sshS('none'), sshS('none'), sshS(''), u32(1), sshStr(pub), sshStr(body));
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${U.b64(blob).match(/.{1,70}/g).join('\n')}\n-----END OPENSSH PRIVATE KEY-----\n`;
}
const fingerprint = async blob => 'SHA256:' + U.b64(await U.sha('SHA-256', blob)).replace(/=+$/, '');
const genParams = (kind, bits) => kind === 'ed25519' ? { name: 'Ed25519' } : kind === 'rsa' ? { name: 'RSASSA-PKCS1-v1_5', modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: kind };
const keyField = (id, label, file) => `<div class="pane"><div class="pane-h"><span>${label}</span><div class="pane-acts"><button class="btn sm" data-cp="${id}">Copy</button>${file ? `<button class="btn sm" data-dl="${id}" data-name="${file}">Download</button>` : ''}</div></div><textarea class="io wrap" id="${id}" readonly style="min-height:150px"></textarea></div>`;
function keyUI(el) { el.addEventListener('click', e => { const c = e.target.closest('[data-cp]'); if (c) U.copy(el.querySelector('#' + c.dataset.cp).value); const d = e.target.closest('[data-dl]'); if (d) U.download(d.dataset.name, el.querySelector('#' + d.dataset.dl).value); }); }

TB.add({ name: 'SSH Key Generator', desc: 'id_ed25519 / id_rsa key pairs ready for ~/.ssh and GitHub', icon: 'key', pop: 71.5,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>KEY TYPE</span><select class="inp" id="kt"><option value="ed25519">Ed25519 (recommended)</option><option value="rsa:3072">RSA 3072</option><option value="rsa:4096">RSA 4096</option><option value="P-256">ECDSA P-256</option></select></label>
      <label class="field wide"><span>COMMENT</span><input class="inp" id="kc" value="me@laptop"></label><button class="btn primary" id="kg">Generate</button></div>
      <div class="panes">${keyField('kpub', 'PUBLIC KEY (paste into GitHub / authorized_keys)', 'id_ed25519.pub')}${keyField('kpriv', 'PRIVATE KEY (keep secret)', 'id_ed25519')}</div>
      <div class="note" id="kn"></div><p class="note">Generated in your browser. The private key is unencrypted; add a passphrase later with <code>ssh-keygen -p -f ~/.ssh/id_ed25519</code>. On macOS/Linux run <code>chmod 600</code> on the private key file.</p>`;
    const $ = s => el.querySelector(s); keyUI(el);
    const go = async () => {
      const [kind, bits] = $('#kt').value.split(':');
      $('#kn').className = 'note'; $('#kn').textContent = kind === 'rsa' ? 'Generating RSA key…' : '';
      try {
        const kp = await crypto.subtle.generateKey(genParams(kind, +bits), true, ['sign', 'verify']);
        const blob = await sshPublicBlob(kind, kp), name = kind === 'ed25519' ? 'id_ed25519' : kind === 'rsa' ? 'id_rsa' : 'id_ecdsa';
        $('#kpub').value = `${sshType(kind)} ${U.b64(blob)} ${$('#kc').value.trim()}`.trim();
        $('#kpriv').value = await opensshPrivate(kind, kp, $('#kc').value.trim());
        el.querySelector('[data-dl=kpub]').dataset.name = name + '.pub'; el.querySelector('[data-dl=kpriv]').dataset.name = name;
        $('#kn').textContent = 'Fingerprint: ' + await fingerprint(blob);
      } catch (e) { $('#kn').className = 'note err'; $('#kn').textContent = kind === 'ed25519' ? 'This browser cannot generate Ed25519 keys. Update your browser or pick RSA/ECDSA.' : e.message; }
    };
    $('#kg').onclick = go; go();
  } });
TB.add({ name: 'Key Pair Generator', desc: 'Ed25519, RSA and ECDSA keys as OpenSSH, PEM and JWK', icon: 'key', pop: 116,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>ALGORITHM</span><select class="inp" id="pa"><option value="ed25519">Ed25519</option><option value="P-256">ECDSA P-256</option><option value="P-384">ECDSA P-384</option><option value="P-521">ECDSA P-521</option><option value="rsa:2048">RSA 2048</option><option value="rsa:3072">RSA 3072</option><option value="rsa:4096">RSA 4096</option></select></label><button class="btn primary" id="pg">Generate</button></div>
      <div class="panes">${keyField('ppub', 'PUBLIC KEY (SPKI PEM)', 'public.pem')}${keyField('ppriv', 'PRIVATE KEY (PKCS#8 PEM)', 'private.pem')}${keyField('pjpub', 'PUBLIC JWK', 'public.jwk.json')}${keyField('pjpriv', 'PRIVATE JWK', 'private.jwk.json')}</div>
      <div style="margin-top:16px">${keyField('pssh', 'OPENSSH PUBLIC KEY', 'key.pub')}</div><div class="note" id="pn"></div>`;
    const $ = s => el.querySelector(s); keyUI(el);
    const go = async () => {
      const [kind, bits] = $('#pa').value.split(':'); $('#pn').className = 'note'; $('#pn').textContent = '';
      try {
        const kp = await crypto.subtle.generateKey(genParams(kind, +bits), true, ['sign', 'verify']);
        $('#ppub').value = U.pem('PUBLIC KEY', new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey)));
        $('#ppriv').value = U.pem('PRIVATE KEY', new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey)));
        $('#pjpub').value = JSON.stringify(await crypto.subtle.exportKey('jwk', kp.publicKey), null, 2);
        $('#pjpriv').value = JSON.stringify(await crypto.subtle.exportKey('jwk', kp.privateKey), null, 2);
        const blob = await sshPublicBlob(kind, kp); $('#pssh').value = `${sshType(kind)} ${U.b64(blob)}`;
        $('#pn').textContent = 'Fingerprint: ' + await fingerprint(blob);
      } catch (e) { $('#pn').className = 'note err'; $('#pn').textContent = kind === 'ed25519' ? 'This browser cannot generate Ed25519 keys yet.' : e.message; }
    };
    $('#pg').onclick = go; go();
  } });
TB.add({ name: 'RSA Key Generator', desc: '2048–4096-bit RSA keys in PEM (SPKI / PKCS#8)', icon: 'key', pop: 117,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>KEY SIZE</span><select class="inp" id="rb"><option>2048</option><option selected>3072</option><option>4096</option></select></label>
      <label class="field"><span>USE</span><select class="inp" id="ru"><option value="sig">Signing (RSASSA-PKCS1-v1_5, SHA-256)</option><option value="pss">Signing (RSA-PSS, SHA-256)</option><option value="enc">Encryption (RSA-OAEP, SHA-256)</option></select></label><button class="btn primary" id="rg">Generate</button></div>
      <div class="panes">${keyField('rpub', 'PUBLIC KEY', 'rsa_public.pem')}${keyField('rpriv', 'PRIVATE KEY', 'rsa_private.pem')}</div><div class="note" id="rn"></div>`;
    const $ = s => el.querySelector(s); keyUI(el);
    const go = async () => {
      $('#rn').className = 'note'; $('#rn').textContent = 'Generating…'; const t0 = performance.now();
      const u = $('#ru').value, name = u === 'enc' ? 'RSA-OAEP' : u === 'pss' ? 'RSA-PSS' : 'RSASSA-PKCS1-v1_5';
      try {
        const kp = await crypto.subtle.generateKey({ name, modulusLength: +$('#rb').value, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, u === 'enc' ? ['encrypt', 'decrypt'] : ['sign', 'verify']);
        $('#rpub').value = U.pem('PUBLIC KEY', new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey)));
        $('#rpriv').value = U.pem('PRIVATE KEY', new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey)));
        $('#rn').textContent = `${$('#rb').value}-bit ${name} key generated in ${Math.round(performance.now() - t0)} ms.`;
      } catch (e) { $('#rn').className = 'note err'; $('#rn').textContent = e.message; }
    };
    $('#rg').onclick = go; go();
  } });

/* ---------- TOTP ---------- */
async function hotp(secret, counter, alg, digits) {
  const c = new Uint8Array(8); let x = counter; for (let i = 7; i >= 0; i--) { c[i] = x & 255; x = Math.floor(x / 256); }
  const h = await U.hmac(alg, secret, c), off = h[h.length - 1] & 15;
  const n = ((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(n % 10 ** digits).padStart(digits, '0');
}
TB.add({ name: '2FA Code Generator (TOTP)', desc: 'Live authenticator codes from a secret or otpauth:// link', icon: 'shield', pop: 69.5,
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>SECRET (BASE32) OR otpauth:// URI</span><input class="inp mono" id="ts" spellcheck="false"></label><button class="btn sm" id="tr">New random secret</button>
      <label class="field"><span>ALGORITHM</span><select class="inp" id="ta"><option value="SHA-1">SHA-1</option><option value="SHA-256">SHA-256</option><option value="SHA-512">SHA-512</option></select></label>
      <label class="field"><span>DIGITS</span><select class="inp" id="td"><option>6</option><option>8</option></select></label><label class="field"><span>PERIOD (S)</span><input class="inp" type="number" id="tp" value="30" min="5" style="width:70px"></label></div>
      <div class="panes"><div class="card" style="text-align:center"><div class="lbl2">CURRENT CODE</div><div class="otp copyable" id="tc">——————</div><div class="bar" style="margin:10px 0"><i id="tb"></i></div><div class="note" id="tl"></div><div class="note">Next: <span class="mono" id="tnx"></span></div></div>
        <div class="card"><div class="lbl2" style="margin-bottom:8px">SETUP LINK</div><div class="row" style="margin-bottom:8px"><label class="field"><span>ISSUER</span><input class="inp" id="ti" value="KitGully" style="width:130px"></label><label class="field"><span>ACCOUNT</span><input class="inp" id="tac" value="me@example.com" style="width:180px"></label></div><textarea class="io wrap short" id="tu" readonly style="min-height:80px"></textarea><p class="note">Paste this link into an authenticator app that accepts otpauth:// links, or turn it into a QR code.</p></div></div><div class="note" id="te"></div>`;
    const $ = s => el.querySelector(s);
    $('#ts').value = U.b32enc(U.rand(20), false);
    const read = () => {
      const v = $('#ts').value.trim();
      if (/^otpauth:\/\//i.test(v)) { const u = new URL(v); const p = u.searchParams; if (p.get('algorithm')) $('#ta').value = 'SHA-' + p.get('algorithm').replace(/^SHA-?/i, ''); if (p.get('digits')) $('#td').value = p.get('digits'); if (p.get('period')) $('#tp').value = p.get('period'); const label = decodeURIComponent(u.pathname.replace(/^\/+/, '')); if (p.get('issuer')) $('#ti').value = p.get('issuer'); if (label) $('#tac').value = label.includes(':') ? label.split(':').slice(1).join(':') : label; return p.get('secret') || ''; }
      return v;
    };
    const tick = async () => {
      try {
        const sec = read(); const key = U.b32dec(sec); if (key.length < 1) throw new Error('Enter a Base32 secret');
        const per = Math.max(5, +$('#tp').value || 30), now = Date.now() / 1000, ctr = Math.floor(now / per), left = per - (now % per);
        const alg = $('#ta').value, dg = +$('#td').value;
        const code = await hotp(key, ctr, alg, dg), next = await hotp(key, ctr + 1, alg, dg);
        $('#tc').textContent = code.replace(/(\d{3})(?=\d)/g, '$1 '); $('#tc').dataset.copy = code; $('#tnx').textContent = next;
        $('#tb').style.width = (left / per * 100) + '%'; $('#tl').textContent = `Refreshes in ${Math.ceil(left)} s`;
        $('#tu').value = `otpauth://totp/${encodeURIComponent($('#ti').value)}:${encodeURIComponent($('#tac').value)}?secret=${U.b32enc(key, false)}&issuer=${encodeURIComponent($('#ti').value)}&algorithm=${alg.replace('-', '')}&digits=${dg}&period=${per}`;
        $('#te').textContent = '';
      } catch (e) { $('#tc').textContent = '——————'; $('#te').className = 'note err'; $('#te').textContent = e.message; }
    };
    $('#tr').onclick = () => { $('#ts').value = U.b32enc(U.rand(20), false); tick(); };
    el.addEventListener('input', tick); el.addEventListener('change', tick);
    $('#tc').onclick = () => $('#tc').dataset.copy && U.copy($('#tc').dataset.copy);
    tick(); const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  } });
})();
