/* Security category: passwords, encryption, checks, privacy helpers. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'security', icon: 'shield' }, o));
const kv = rows => U.kv(rows.filter(Boolean).map(r => [r[0], String(r[1]), r[2]]));
const big = (v, sub) => `<div class="big-out">${v}</div>${sub ? `<div class="note" style="margin:2px 0 12px">${sub}</div>` : ''}`;

/* ---------- passwords ---------- */
const SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.<>/?~' };
const AMBIG = /[Il1O0o|`'"]/g;
function genPassword(o) {
  let pool = '', required = [];
  for (const k of ['lower', 'upper', 'digits', 'symbols']) if (o[k]) { let s = SETS[k]; if (o.amb) s = s.replace(AMBIG, ''); pool += s; required.push(s); }
  if (o.extra) { pool += o.extra; }
  pool = [...new Set(pool)].join('');
  if (!pool) throw new Error('Pick at least one character set');
  const len = Math.min(Math.max(4, o.len | 0), 256);
  for (let tries = 0; tries < 100; tries++) {
    const p = Array.from({ length: len }, () => pool[U.randInt(pool.length)]).join('');
    if (len < required.length || required.every(s => [...p].some(c => s.includes(c)))) return { p, bits: len * Math.log2(pool.length) };
  }
  throw new Error('Could not satisfy the rules');
}
const strengthLabel = bits => bits < 28 ? ['Very weak', 'var(--bad)'] : bits < 36 ? ['Weak', 'var(--bad)'] : bits < 60 ? ['Fair', 'var(--warn)'] : bits < 128 ? ['Strong', 'var(--ok)'] : ['Very strong', 'var(--ok)'];
T({ name: 'Password Generator', desc: 'Strong random passwords with the characters you choose', icon: 'key', pop: 1, noInput: true, html: true, tags: ['PASSWORD'],
  options: [{ id: 'len', label: 'Length', type: 'number', value: 20, min: 4, max: 256 }, { id: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 200 }, { id: 'lower', label: 'a–z', type: 'check', value: true }, { id: 'upper', label: 'A–Z', type: 'check', value: true }, { id: 'digits', label: '0–9', type: 'check', value: true }, { id: 'symbols', label: '!@#$', type: 'check', value: true }, { id: 'amb', label: 'Avoid look-alikes (l 1 O 0)', type: 'check' }, { id: 'extra', label: 'Extra characters', type: 'text', value: '', width: 90 }],
  run(_, o) {
    const n = Math.min(Math.max(1, o.n | 0), 200), list = Array.from({ length: n }, () => genPassword(o));
    const [lab, col] = strengthLabel(list[0].bits);
    return { html: `<div class="note" style="margin:0 0 10px"><span class="badge" style="color:${col}">${lab.toUpperCase()}</span> about ${Math.round(list[0].bits)} bits of entropy each. Click a password to copy it.</div>` + list.map(x => `<div class="copyable mono" data-copy="${U.esc(x.p)}" style="font-size:16px;padding:6px 0;border-bottom:1px solid var(--line-soft);word-break:break-all">${U.esc(x.p)}</div>`).join(''), copy: list.map(x => x.p).join('\n') };
  } });

const WORDS = ('able acid aged also area army away baby back ball band bank base bath bear beat bell belt bend best bird blow blue boat body bold bone book boot born boss both bowl bulk burn bush busy cake calm came camp card care cart case cash cast cave cell chef chin chip city clay clip club coal coat code coin cold comb cook cool copy cord corn cost crew crop crow cube cute dark dart data dawn deal deck deep deer desk dial dice diet dirt dish dock door dose dove down draw drum duck dune dust duty each earn east easy echo edge epic even exam exit face fact fair fame farm fast fawn fern film find fire firm fish five flag flat flip flow foam fold folk font food foot fork form fort four free frog fuel full fund gain game gate gear gift girl glad glow glue goal gold golf good gown grab gray grid grin grip grow gulf hair half hall halo hand hard harp hawk head heat herb hero high hike hill hint hive hold hole home hood hook hope horn host hour huge hunt idea inch iron item jade jazz jeep jest join joke jump june jury keen keep kick kind king kite knee knot lake lamb lamp land lane last lava lawn lazy leaf lean left lens life lift lily lime line link lion list loaf lock loft long loop lord loud love luck lung made mail main make mall many maps mark mask mass mate maze meal meat mild milk mill mind mint mist moat mode mole moon moss most moth move much mule nail name navy neat neck nest news next nice nine node noon nose note oath oboe odor once only open oval oven over pack page pail pain palm park part path peak pear pen pick pier pine pink pipe plan play plot plum poem poet pole pond pony pool port pose post pour pump pure push quiz race raft rain ramp rare rays read real reef rice rich ride ring ripe rise road roar robe rock role roof room root rope rose ruby rule rush safe sage sail salt sand save scan seal seat seed self ship shoe shop shot silk sing sink site size skip sled slim slow snow soap sock sofa soft soil song soup spin spot star stem step stew stop such suit sung swan swim tail take tale talk tall tank tape task taxi team tent term test text tide tile time tiny toad tone tool tour town tree trim trip tube tuna tune turn twig type unit urge used vase vast verb vest view vine vote wade wage wait wake walk wall wand warm wave wavy weed week well west whip wide wife wild wind wine wing wire wise wish wolf wood wool word work worm yard yarn year yell yoga zero zinc zone zoom acorn adobe agent alarm album alien alley amber angel ankle apple apron arena arrow aspen atlas attic award bacon badge bagel baker basil beach beard bench berry bison blade blank blaze blend bloom board bonus booth brain brass bread brick bride brook brush buddy bugle cabin cable camel candy canoe cargo carol cedar chair chalk charm chess chief cider cliff clock cloud clown coral couch crane crate cream crown crumb daisy dance delta denim depot diary dingo diver dozen dream drill eagle earth easel elbow ember entry fable fairy feast fence ferry fiber field flame flute focus forge frost fruit gecko ghost giant glass globe glove grape grass gravy guide habit hatch haven hazel heart honey horse hotel house igloo image inlet ivory jelly jewel juice kayak koala label laser latch lemon level light lilac linen llama lobby lodge lotus lunar magic mango maple march medal melon metal mixer model mango motor mouse movie music nacho noble north novel nurse oasis ocean olive onion opera orbit otter owner paint panda paper party pasta patch peach pearl pedal penny piano pilot pizza plaza poppy porch pouch prism pupil queen quill quilt radar radio raven razor relay ridge river robin rocket rodeo royal ruler salad salsa sauce scarf scout shark sheep shelf shell shirt skate skirt slope smile snack solar spark spice spoon squid stage stamp steam stone storm stove sugar sunny swamp sword table tango teeth thorn tiger toast token topaz torch tower toxic trail train trend tulip tuner ultra umbra uncle unity urban valve vapor vault venue video villa vinyl viola vivid vocal wagon waltz watch water whale wheat wheel width witch world wrist yacht yeast yield zebra').split(' ');
const PWORDS = [...new Set(WORDS)];
T({ name: 'Passphrase Generator', desc: 'Memorable multi-word passphrases like “maple-otter-quilt”', icon: 'key', pop: 2, noInput: true, html: true, tags: ['PASSWORD'],
  options: [{ id: 'w', label: 'Words', type: 'number', value: 6, min: 3, max: 20 }, { id: 'sep', label: 'Separator', type: 'select', value: '-', options: [['-', 'Hyphen'], [' ', 'Space'], ['.', 'Dot'], ['_', 'Underscore'], ['', 'None']] }, { id: 'cap', label: 'Capitalize', type: 'check' }, { id: 'num', label: 'Add a number', type: 'check' }, { id: 'n', label: 'How many', type: 'number', value: 5, min: 1, max: 50 }],
  run(_, o) {
    const w = Math.min(Math.max(3, o.w | 0), 20), n = Math.min(Math.max(1, o.n | 0), 50);
    const one = () => { const a = Array.from({ length: w }, () => { const x = U.pick(PWORDS); return o.cap ? x[0].toUpperCase() + x.slice(1) : x; }); if (o.num) a.splice(U.randInt(a.length + 1), 0, String(U.randInt(100))); return a.join(o.sep); };
    const list = Array.from({ length: n }, one), bits = w * Math.log2(PWORDS.length) + (o.num ? Math.log2(100 * (w + 1)) : 0), [lab, col] = strengthLabel(bits);
    return { html: `<div class="note" style="margin:0 0 10px"><span class="badge" style="color:${col}">${lab.toUpperCase()}</span> about ${Math.round(bits)} bits each (list of ${PWORDS.length} words). Click to copy.</div>` + list.map(p => `<div class="copyable mono" data-copy="${U.esc(p)}" style="font-size:16px;padding:6px 0;border-bottom:1px solid var(--line-soft)">${U.esc(p)}</div>`).join(''), copy: list.join('\n') };
  } });

T({ name: 'PIN Generator', desc: 'Random numeric PINs that avoid easy patterns', icon: 'key', pop: 20, noInput: true, tags: ['PASSWORD'],
  options: [{ id: 'len', label: 'Digits', type: 'number', value: 6, min: 3, max: 20 }, { id: 'n', label: 'How many', type: 'number', value: 10, min: 1, max: 500 }, { id: 'avoid', label: 'Avoid repeats and sequences (1111, 1234)', type: 'check', value: true }],
  run(_, o) {
    const len = Math.min(Math.max(3, o.len | 0), 20), n = Math.min(Math.max(1, o.n | 0), 500);
    const bad = p => /(\d)\1\1/.test(p) || [...p].every((c, i) => !i || +c === (+p[i - 1] + 1) % 10) || [...p].every((c, i) => !i || +c === (+p[i - 1] + 9) % 10) || /^(19|20)\d\d$/.test(p);
    return Array.from({ length: n }, () => { let p; do p = Array.from({ length: len }, () => U.randInt(10)).join(''); while (o.avoid && bad(p)); return p; }).join('\n');
  } });

const COMMON = '123456 password 123456789 12345678 12345 qwerty 1234567 111111 1234567890 123123 abc123 1234 password1 iloveyou 1q2w3e4r 000000 qwerty123 zaq12wsx dragon sunshine princess letmein 654321 monkey 27653 1qaz2wsx 123321 qwertyuiop superman asdfghjkl trustno1 welcome shadow master football baseball michael jordan login admin passw0rd starwars hello freedom whatever qazwsx 666666 121212 flower hottie loveme zaq1zaq1 password123 donald batman 7777777 aa123456 charlie 888888 access mustang 123qwe 1q2w3e ninja azerty solo 159753 secret 987654321 pokemon cheese computer jennifer hunter killer soccer ranger harley 112233 joshua buster tigger summer biteme asdf 1111 matrix internet thomas george andrew robert daniel'.split(' ');
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'abcdefghijklmnopqrstuvwxyz'];
function analyze(pw) {
  const issues = [], lower = pw.toLowerCase();
  const unleet = lower.replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[5$]/g, 's').replace(/7/g, 't');
  let pool = 0; if (/[a-z]/.test(pw)) pool += 26; if (/[A-Z]/.test(pw)) pool += 26; if (/\d/.test(pw)) pool += 10; if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  let bits = pw.length * Math.log2(Math.max(pool, 1));
  const ci = COMMON.indexOf(lower), cu = COMMON.indexOf(unleet);
  if (ci >= 0 || cu >= 0) { issues.push('This is one of the most common passwords'); bits = Math.log2((ci >= 0 ? ci : cu) + 1) + 1; }
  else {
    const base = COMMON.find(c => c.length >= 4 && (lower.includes(c) || unleet.includes(c)));
    if (base) { issues.push(`Contains the common password “${base}”`); bits -= base.length * Math.log2(Math.max(pool, 1)) - Math.log2(COMMON.length); }
    const word = PWORDS.filter(w => w.length >= 4 && unleet.includes(w)).sort((a, b) => b.length - a.length)[0];
    if (word && !base) { issues.push(`Contains the dictionary word “${word}”`); bits -= word.length * Math.log2(Math.max(pool, 1)) - Math.log2(PWORDS.length * 4); }
    let seq = 0; for (const r of ROWS) for (let k = 4; k <= Math.min(r.length, lower.length); k++) for (let i = 0; i + k <= r.length; i++) { const s = r.slice(i, i + k), rv = [...s].reverse().join(''); if (lower.includes(s) || lower.includes(rv)) seq = Math.max(seq, k); }
    if (seq) { issues.push(`Contains a ${seq}-character keyboard or alphabet sequence`); bits -= (seq - 1) * Math.log2(Math.max(pool, 1)) * 0.9; }
    const rep = pw.match(/(.)\1{2,}/g); if (rep) { const l = rep.reduce((a, r) => a + r.length - 1, 0); issues.push('Repeats the same character several times'); bits -= l * Math.log2(Math.max(pool, 1)) * 0.9; }
    const rr = pw.match(/(.{2,})\1+/); if (rr && !rep) { issues.push(`Repeats the pattern “${rr[1]}”`); bits -= (rr[0].length - rr[1].length) * Math.log2(Math.max(pool, 1)) * 0.8; }
    if (/(19|20)\d\d/.test(pw)) { issues.push('Contains what looks like a year'); bits -= 6; }
    if (/^[A-Z][a-z]+\d{1,4}[!.?]?$/.test(pw)) { issues.push('Uses the common “Word123!” shape'); bits -= 10; }
  }
  if (pw.length < 12) issues.push('Shorter than 12 characters');
  if (pool <= 26 && pw.length < 16) issues.push('Uses only one kind of character');
  bits = Math.max(0, Math.min(bits, pw.length * 8));
  return { bits, issues, pool };
}
const crack = (bits, rate) => { const s = Math.pow(2, bits) / 2 / rate; if (s < 1) return 'instantly'; const U2 = [[31557600 * 1e9, 'billion years'], [31557600 * 1e6, 'million years'], [31557600 * 1000, 'thousand years'], [31557600 * 100, 'centuries'], [31557600, 'years'], [2629800, 'months'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'], [1, 'seconds']]; if (s > 31557600 * 1e12) return 'longer than the universe has existed'; for (const [d, n] of U2) if (s >= d) return `${Math.round(s / d).toLocaleString()} ${n}`; return 'instantly'; };
TB.analyzePassword = analyze;
T({ name: 'Password Strength Checker', desc: 'See how guessable a password is and how to improve it', icon: 'shield', pop: 3, tags: ['PASSWORD'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide" style="flex:1"><span>PASSWORD</span><input class="inp mono" id="psI" type="password" autocomplete="off" spellcheck="false" placeholder="Type a password to test" style="font-size:16px"></label><label class="check"><input type="checkbox" id="psShow">Show</label></div>
      <div id="psO"></div><div class="note">Checked only on this device. Nothing is sent anywhere. The estimate looks for common passwords, words, sequences and repeats.</div>`;
    const $ = s => el.querySelector(s);
    const upd = () => {
      const pw = $('#psI').value; if (!pw) { $('#psO').innerHTML = ''; return; }
      const { bits, issues } = analyze(pw), score = bits < 28 ? 0 : bits < 36 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4, labels = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'], cols = ['var(--bad)', 'var(--bad)', 'var(--warn)', 'var(--ok)', 'var(--ok)'];
      $('#psO').innerHTML = `<div class="card" style="margin-bottom:12px"><div class="big-out" style="color:${cols[score]}">${labels[score]}</div><div class="bar" style="margin:10px 0"><i style="width:${(score + 1) * 20}%;background:${cols[score]};transition:none"></i></div><div class="note" style="margin:0">About ${Math.round(bits)} bits of guessing work · ${pw.length} characters</div></div>` +
        kv([['Online, rate-limited (100/hour)', crack(bits, 100 / 3600)], ['Online, unthrottled (10/sec)', crack(bits, 10)], ['Offline, slow hash (10k/sec)', crack(bits, 1e4)], ['Offline, fast hash (10 billion/sec)', crack(bits, 1e10)]]) +
        (issues.length ? `<h4 style="margin:14px 0 6px;font-size:12px;letter-spacing:.06em">WEAKNESSES</h4><ul style="padding-left:18px;line-height:1.8">${issues.map(i => `<li>${U.esc(i)}</li>`).join('')}</ul>` : '<div class="note ok-txt">No obvious weaknesses found.</div>');
    };
    $('#psI').oninput = upd; $('#psShow').onchange = e => $('#psI').type = e.target.checked ? 'text' : 'password'; $('#psI').focus();
  } });

T({ name: 'Password Entropy Calculator', desc: 'Entropy and search space for a length and character set', icon: 'hash', pop: 15, noInput: true, html: true, rerun: 'Calculate', tags: ['PASSWORD'],
  options: [{ id: 'len', label: 'Length', type: 'number', value: 16, min: 1, max: 1024 }, { id: 'set', label: 'Character set', type: 'select', value: '94', options: [['10', 'Digits (10)'], ['26', 'Lowercase (26)'], ['36', 'Lowercase + digits (36)'], ['52', 'Upper + lower (52)'], ['62', 'Letters + digits (62)'], ['94', 'All printable ASCII (94)'], ['16', 'Hex (16)'], ['64', 'Base64 (64)'], ['wl', 'Words from a list']] }, { id: 'wl', label: 'Word list size', type: 'number', value: 7776, min: 2 }],
  run(_, o) {
    const n = o.set === 'wl' ? o.wl : +o.set, bits = o.len * Math.log2(n), [lab, col] = strengthLabel(bits);
    return { html: big(`${bits.toFixed(1)} bits`, `<span class="badge" style="color:${col}">${lab.toUpperCase()}</span>`) + kv([['Possible combinations', bits > 1000 ? `2^${bits.toFixed(0)}` : BigInt(n) ** BigInt(o.len) < 10n ** 30n ? (BigInt(n) ** BigInt(o.len)).toLocaleString() : `≈ 10^${(bits * Math.log10(2)).toFixed(1)}`], ['Average guesses to crack', `≈ 2^${(bits - 1).toFixed(1)}`], ['At 10 billion guesses/sec', crack(bits, 1e10)], ['At 1 trillion guesses/sec', crack(bits, 1e12)]]) };
  } });

/* ---------- encryption ---------- */
const ITER = 310000, MAGIC = U.enc('TBENC1');
async function deriveKey(pw, salt, iter = ITER) {
  const base = await crypto.subtle.importKey('raw', U.enc(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encryptBytes(bytes, pw) {
  const salt = U.rand(16), iv = U.rand(12), key = await deriveKey(pw, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  const out = new Uint8Array(MAGIC.length + 28 + ct.length); out.set(MAGIC); out.set(salt, 6); out.set(iv, 22); out.set(ct, 34); return out;
}
async function decryptBytes(buf, pw) {
  if (buf.length < 34 + 16 || U.dec(buf.slice(0, 6)) !== 'TBENC1') throw new Error('This is not data encrypted by this tool (missing TBENC1 header)');
  const key = await deriveKey(pw, buf.slice(6, 22));
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(22, 34) }, key, buf.slice(34))); }
  catch { throw new Error('Wrong password, or the data was changed'); }
}
TB.sec = { encryptBytes, decryptBytes };
T({ name: 'Text Encryption', desc: 'Encrypt and decrypt text with a password (AES-256-GCM)', icon: 'lock', pop: 4, sample: 'Meet at the north gate at 6pm.', wrap: true, tags: ['CRYPTO'],
  options: [{ id: 'm', label: 'Mode', type: 'select', value: 'enc', options: [['enc', 'Encrypt'], ['dec', 'Decrypt']] }, { id: 'pw', label: 'Password', type: 'text', value: '', width: 220, placeholder: 'Choose a strong password' }],
  async run(s, o) {
    if (!s) return '';
    if (!o.pw) return { out: '', note: 'Enter a password to ' + (o.m === 'enc' ? 'encrypt' : 'decrypt') };
    if (o.m === 'enc') return { out: U.b64(await encryptBytes(U.enc(s), o.pw)), note: 'AES-256-GCM, key from PBKDF2-SHA256 (310,000 rounds) with a random salt. Share the password separately.' };
    let buf; try { buf = U.unb64(s.trim()); } catch { throw new Error('Paste the Base64 text this tool produced'); }
    return { out: U.dec(await decryptBytes(buf, o.pw)), note: 'Decrypted and verified' };
  } });

T({ name: 'File Encryption', desc: 'Lock any file with a password; unlock it again later', icon: 'lock', pop: 5, tags: ['CRYPTO', 'FILE'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>MODE</span><select class="inp" id="feM"><option value="enc">Encrypt</option><option value="dec">Decrypt</option></select></label><label class="field"><span>PASSWORD</span><input class="inp" id="fePw" type="password" style="width:220px" autocomplete="new-password"></label><label class="field"><span>CONFIRM</span><input class="inp" id="fePw2" type="password" style="width:220px" autocomplete="new-password"></label></div>
      <label class="drop" id="feD">Drop a file here or click to choose<input type="file" id="feF" hidden></label><div class="row" style="margin-top:12px"><button class="btn primary" id="feGo">Encrypt file</button></div><div class="note" id="feN">Files never leave your device. Encrypted files end in .enc and can only be opened with this tool and the password.</div>`;
    const $ = s => el.querySelector(s); let file = null;
    const pick = f => { file = f; $('#feD').firstChild.textContent = `${f.name} (${U.fmtBytes(f.size)})`; if (f.name.endsWith('.enc')) { $('#feM').value = 'dec'; mode(); } };
    const mode = () => { const e = $('#feM').value === 'enc'; $('#feGo').textContent = e ? 'Encrypt file' : 'Decrypt file'; $('#fePw2').parentElement.style.display = e ? '' : 'none'; };
    $('#feF').onchange = e => e.target.files[0] && pick(e.target.files[0]);
    $('#feD').ondragover = e => e.preventDefault(); $('#feD').ondrop = e => { e.preventDefault(); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); };
    $('#feM').onchange = mode;
    $('#feGo').onclick = async () => {
      const n = $('#feN'); n.className = 'note';
      if (!file) { n.textContent = 'Choose a file first'; return; }
      const pw = $('#fePw').value; if (!pw) { n.textContent = 'Enter a password'; return; }
      try {
        const buf = await U.readFile(file, 'buffer');
        if ($('#feM').value === 'enc') {
          if (pw !== $('#fePw2').value) { n.className = 'note err'; n.textContent = 'Passwords do not match'; return; }
          n.textContent = 'Encrypting…';
          const name = U.enc(file.name), payload = new Uint8Array(2 + name.length + buf.length); payload[0] = name.length >> 8; payload[1] = name.length & 255; payload.set(name, 2); payload.set(buf, 2 + name.length);
          U.download(file.name + '.enc', new Blob([await encryptBytes(payload, pw)], { type: 'application/octet-stream' }));
          n.textContent = `Encrypted ${file.name}. Keep the password safe: there is no way to recover it.`;
        } else {
          n.textContent = 'Decrypting…';
          const p = await decryptBytes(buf, pw), nl = p[0] << 8 | p[1], name = U.dec(p.slice(2, 2 + nl)) || file.name.replace(/\.enc$/, '');
          U.download(name, new Blob([p.slice(2 + nl)]));
          n.textContent = `Decrypted ${name}`;
        }
      } catch (e) { n.className = 'note err'; n.textContent = e.message; }
    };
    mode();
  } });

T({ name: 'PBKDF2 Key Derivation', desc: 'Derive a key from a password with PBKDF2', icon: 'key', pop: 40, noInput: true, html: true, rerun: 'Derive', tags: ['CRYPTO'],
  options: [{ id: 'pw', label: 'Password', type: 'text', value: 'password', width: 160 }, { id: 'salt', label: 'Salt', type: 'text', value: 'salt', width: 160 }, { id: 'saltHex', label: 'Salt is hex', type: 'check' }, { id: 'it', label: 'Iterations', type: 'number', value: 4096, min: 1 }, { id: 'h', label: 'Hash', type: 'select', value: 'SHA-256', options: ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] }, { id: 'len', label: 'Key bytes', type: 'number', value: 32, min: 1, max: 256 }],
  async run(_, o) {
    if (o.it > 5e6) throw new Error('Use 5,000,000 iterations or fewer');
    const base = await crypto.subtle.importKey('raw', U.enc(o.pw), 'PBKDF2', false, ['deriveBits']);
    const salt = o.saltHex ? U.unhex(o.salt) : U.enc(o.salt);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: Math.max(1, o.it | 0), hash: o.h }, base, (o.len | 0) * 8));
    return { html: kv([['Hex', U.hex(bits)], ['Base64', U.b64(bits)]]), copy: U.hex(bits) };
  } });

/* ---------- classic ciphers ---------- */
T({ name: 'Vigenère Cipher', desc: 'Encrypt or decrypt with a keyword (Vigenère)', icon: 'lock', pop: 10, sample: 'Attack at dawn', tags: ['CIPHER'],
  options: [{ id: 'k', label: 'Keyword', type: 'text', value: 'LEMON', width: 140 }, { id: 'dec', label: 'Decrypt', type: 'check' }],
  run(s, o) {
    const key = o.k.toUpperCase().replace(/[^A-Z]/g, ''); if (!key) throw new Error('The keyword needs at least one letter');
    let j = 0;
    return s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97, k = key.charCodeAt(j++ % key.length) - 65; return String.fromCharCode((c.charCodeAt(0) - b + (o.dec ? 26 - k : k)) % 26 + b); });
  } });

T({ name: 'Atbash Cipher', desc: 'Swap A↔Z, B↔Y and so on (it decodes itself)', icon: 'lock', pop: 60, sample: 'Hello World', tags: ['CIPHER'],
  run: s => s.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(25 - (c.charCodeAt(0) - b) + b); }) });

T({ name: 'Rail Fence Cipher', desc: 'Zig-zag transposition cipher with any number of rails', icon: 'lock', pop: 65, sample: 'WE ARE DISCOVERED FLEE AT ONCE', tags: ['CIPHER'],
  options: [{ id: 'r', label: 'Rails', type: 'number', value: 3, min: 2, max: 50 }, { id: 'dec', label: 'Decrypt', type: 'check' }],
  run(s, o) {
    const r = Math.max(2, o.r | 0), n = [...s], pat = n.map((_, i) => { const c = 2 * (r - 1), m = i % c; return m < r ? m : c - m; });
    if (!o.dec) { const rows = Array.from({ length: r }, () => []); n.forEach((c, i) => rows[pat[i]].push(c)); return rows.flat().join(''); }
    const order = pat.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), out = new Array(n.length);
    order.forEach(([, i], k) => out[i] = n[k]); return out.join('');
  } });

T({ name: 'XOR Cipher', desc: 'XOR text with a key and get hex or Base64 output', icon: 'lock', pop: 55, sample: 'secret message', tags: ['CIPHER'],
  options: [{ id: 'k', label: 'Key', type: 'text', value: 'key', width: 120 }, { id: 'm', label: 'Mode', type: 'select', value: 'hex', options: [['hex', 'Text → hex'], ['b64', 'Text → Base64'], ['fromhex', 'Hex → text'], ['fromb64', 'Base64 → text']] }],
  run(s, o) {
    const k = U.enc(o.k); if (!k.length) throw new Error('Enter a key');
    const x = b => b.map((v, i) => v ^ k[i % k.length]);
    if (o.m === 'hex') return U.hex(x(U.enc(s)));
    if (o.m === 'b64') return U.b64(x(U.enc(s)));
    let raw;
    try { raw = o.m === 'fromhex' ? U.unhex(s.replace(/\s+/g, '')) : U.unb64(s.trim()); }
    catch { throw new Error(o.m === 'fromhex' ? 'That is not valid hex. Paste the hex output of this tool.' : 'That is not valid Base64. Paste the Base64 output of this tool.'); }
    return U.dec(x(raw));
  } });

/* ---------- validators ---------- */
const luhn = d => { let s = 0; [...d].reverse().forEach((c, i) => { let v = +c; if (i % 2) { v *= 2; if (v > 9) v -= 9; } s += v; }); return s % 10 === 0; };
const BRANDS = [['American Express', /^3[47]/, [15]], ['Visa', /^4/, [13, 16, 19]], ['Mastercard', /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/, [16]], ['Discover', /^(6011|65|64[4-9]|622(12[6-9]|1[3-9]\d|[2-8]\d\d|9[01]\d|92[0-5]))/, [16, 17, 18, 19]], ['Diners Club', /^3(0[0-5]|[689])/, [14, 16, 19]], ['JCB', /^35(2[89]|[3-8]\d)/, [16, 17, 18, 19]], ['UnionPay', /^62/, [16, 17, 18, 19]], ['Maestro', /^(5018|5020|5038|5893|6304|6759|676[1-3])/, [12, 13, 14, 15, 16, 17, 18, 19]]];
TB.luhn = luhn;
T({ name: 'Credit Card Validator', desc: 'Check card number format, brand and Luhn checksum', icon: 'shield', pop: 12, html: true, sample: '4111 1111 1111 1111\n5500 0000 0000 0004\n3782 822463 10005\n4111 1111 1111 1112', tags: ['VALIDATE'], placeholder: 'One number per line. Use test numbers; this only checks the format.',
  run(s) {
    const lines = s.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return { html: '<div class="note">Enter card numbers, one per line.</div>' };
    return { html: U.kv(lines.map(l => {
      const d = l.replace(/[\s-]/g, '');
      if (!/^\d+$/.test(d)) return [l.trim(), 'Contains characters other than digits'];
      const b = BRANDS.find(x => x[1].test(d)), lenOk = b ? b[2].includes(d.length) : d.length >= 12 && d.length <= 19, ok = luhn(d) && lenOk;
      return [d.replace(/(\d{4})(?=\d)/g, '$1 '), `<span class="badge" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? 'VALID FORMAT' : 'INVALID'}</span> ${b ? b[0] : 'Unknown brand'} · ${d.length} digits · Luhn ${luhn(d) ? 'passes' : 'fails'}${lenOk ? '' : ' · wrong length'}`, true];
    })) + '<div class="note">Checked on your device only. A valid format does not mean the card exists or has funds.</div>' };
  } });

const IBAN_LEN = { AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18, NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SE: 24, SI: 19, SK: 24, SM: 27, TN: 24, TR: 26, UA: 29, VG: 24, XK: 20 };
function ibanCheck(raw) {
  const s = raw.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) return [false, 'Must start with a country code and two check digits'];
  const want = IBAN_LEN[s.slice(0, 2)];
  if (want && s.length !== want) return [false, `${s.slice(0, 2)} IBANs have ${want} characters, this has ${s.length}`];
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, c => c.charCodeAt(0) - 55);
  let m = 0; for (const c of r) m = (m * 10 + +c) % 97;
  return [m === 1, m === 1 ? `Checksum OK${want ? '' : ' (country length not in list)'}` : 'Checksum fails (typo?)'];
}
TB.ibanCheck = ibanCheck;
T({ name: 'IBAN Validator', desc: 'Check an international bank account number’s format and checksum', icon: 'shield', pop: 30, html: true, sample: 'GB82 WEST 1234 5698 7654 32\nDE89 3704 0044 0532 0130 00\nFR14 2004 1010 0505 0001 3M02 607\nGB82 WEST 1234 5698 7654 33', tags: ['VALIDATE'],
  run(s) {
    const lines = s.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return { html: '<div class="note">Enter IBANs, one per line.</div>' };
    return { html: U.kv(lines.map(l => { const [ok, msg] = ibanCheck(l); return [l.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 '), `<span class="badge" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? 'VALID' : 'INVALID'}</span> ${U.esc(msg)}`, true]; })) };
  } });

const HASHES = [
  [/^\$2[abxy]?\$\d\d\$[./A-Za-z0-9]{53}$/, 'bcrypt'], [/^\$argon2(id|i|d)\$/, 'Argon2'], [/^\$1\$/, 'MD5-crypt (Unix)'], [/^\$apr1\$/, 'Apache MD5 (htpasswd)'], [/^\$5\$/, 'SHA-256-crypt (Unix)'], [/^\$6\$/, 'SHA-512-crypt (Unix)'], [/^\$y\$/, 'yescrypt'], [/^\$scrypt\$|^\$7\$/, 'scrypt'],
  [/^pbkdf2_sha256\$\d+\$/, 'Django PBKDF2-SHA256'], [/^\{SSHA\}/i, 'LDAP salted SHA-1'], [/^\{SHA\}/i, 'LDAP SHA-1'], [/^\*[0-9A-F]{40}$/i, 'MySQL 4.1+ password'], [/^[a-f0-9]{8}$/i, 'CRC32 or Adler-32'], [/^[a-f0-9]{16}$/i, 'MySQL 3.x, CRC-64 or half of MD5'],
  [/^[a-f0-9]{32}$/i, 'MD5, NTLM or MD4'], [/^[a-f0-9]{40}$/i, 'SHA-1 or RIPEMD-160'], [/^[a-f0-9]{56}$/i, 'SHA-224 or SHA3-224'], [/^[a-f0-9]{64}$/i, 'SHA-256, SHA3-256 or BLAKE2s'], [/^[a-f0-9]{96}$/i, 'SHA-384 or SHA3-384'], [/^[a-f0-9]{128}$/i, 'SHA-512, SHA3-512, BLAKE2b or Whirlpool'],
  [/^[A-Za-z0-9+/]{22}==$/, 'MD5 in Base64'], [/^[A-Za-z0-9+/]{27}=$/, 'SHA-1 in Base64'], [/^[A-Za-z0-9+/]{43}=$/, 'SHA-256 in Base64'], [/^[A-Za-z0-9+/]{86}==$/, 'SHA-512 in Base64'],
  [/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i, 'UUID (not a hash)'], [/^eyJ[\w-]+\.[\w-]+\.[\w-]*$/, 'JWT (not a hash)']];
T({ name: 'Hash Identifier', desc: 'Guess which algorithm produced a hash', icon: 'hash', pop: 25, html: true, sample: '5f4dcc3b5aa765d61d8327deb882cf99\n$2b$12$KIXQJ7ZbE1Yb3v6s9uGzUeQ8m1Y0kq2bH5mL3nJ7pR9tV2wX4yZ6a\n5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8', tags: ['CRYPTO'],
  run(s) {
    const lines = s.split(/\r?\n/).map(l => l.trim()).filter(Boolean); if (!lines.length) return { html: '<div class="note">Paste one hash per line.</div>' };
    return { html: U.kv(lines.map(l => { const m = HASHES.filter(([re]) => re.test(l)).map(x => x[1]); return [l.length > 40 ? l.slice(0, 38) + '…' : l, m.length ? m.join(' · ') : `Unknown (${l.length} characters)`]; })) + '<div class="note">Based on length and format only. Many algorithms share the same length.</div>' };
  } });

/* ---------- obfuscation & links ---------- */
T({ name: 'String Obfuscator', desc: 'Hide emails and text from scrapers with HTML entities or escapes', icon: 'code', pop: 18, sample: 'hello@example.com', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Output', type: 'select', value: 'ent', options: [['ent', 'HTML decimal entities'], ['hex', 'HTML hex entities'], ['mix', 'Mixed entities'], ['mailto', 'Obfuscated mailto link'], ['js', 'JavaScript \\u escapes'], ['url', 'URL percent-encoding (all)'], ['rev', 'CSS reversed text trick']] }],
  run(s, o) {
    const cps = [...s].map(c => c.codePointAt(0));
    switch (o.m) {
      case 'ent': return cps.map(c => `&#${c};`).join('');
      case 'hex': return cps.map(c => `&#x${c.toString(16)};`).join('');
      case 'mix': return cps.map(c => U.randInt(3) === 0 ? String.fromCodePoint(c).replace(/[<>&"'@.]/, x => `&#${x.charCodeAt(0)};`) : U.randInt(2) ? `&#${c};` : `&#x${c.toString(16)};`).join('');
      case 'mailto': { const e = x => [...x].map(c => `&#${c.codePointAt(0)};`).join(''); return `<a href="${e('mailto:' + s)}">${e(s)}</a>`; }
      case 'js': return [...s].map(c => { const k = c.codePointAt(0); return k > 0xffff ? `\\u{${k.toString(16)}}` : '\\u' + k.toString(16).padStart(4, '0'); }).join('');
      case 'url': return [...U.enc(s)].map(b => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
      case 'rev': return `<span style="unicode-bidi:bidi-override;direction:rtl">${U.esc([...s].reverse().join(''))}</span>`;
    }
  } });

const CONFUSE = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g', 'һ': 'h', 'ӏ': 'l', 'ո': 'n', 'ս': 'u', 'ν': 'v', 'ο': 'o', 'α': 'a', 'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Χ': 'X', 'Υ': 'Y', 'Ζ': 'Z', 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'ℓ': 'l', 'ⅼ': 'l', 'ı': 'i', '０': '0', '１': '1', 'ɑ': 'a', 'ʏ': 'y', 'ᴠ': 'v' };
const scriptOf = c => /\p{Script=Latin}/u.test(c) ? 'Latin' : /\p{Script=Cyrillic}/u.test(c) ? 'Cyrillic' : /\p{Script=Greek}/u.test(c) ? 'Greek' : /\p{Script=Armenian}/u.test(c) ? 'Armenian' : /\p{L}/u.test(c) ? 'Other' : null;
T({ name: 'Homoglyph Detector', desc: 'Find look-alike letters (Cyrillic “а” vs Latin “a”) in text', icon: 'shield', pop: 35, html: true, sample: 'pаypal.com and аpple.com look normal, but contain Cyrillic letters.', tags: ['TEXT'],
  run(s) {
    if (!s) return { html: '<div class="note">Paste text, a link or a username.</div>' };
    const found = []; const scripts = new Set();
    const marked = [...s].map(c => { const sc = scriptOf(c); if (sc) scripts.add(sc); if (CONFUSE[c] || (sc && sc !== 'Latin' && sc !== 'Other')) { found.push(c); return `<mark style="background:var(--coral);color:#111" title="U+${c.codePointAt(0).toString(16).toUpperCase()} ${sc}">${U.esc(c)}</mark>`; } if (/[​-‏‪-‮⁦-⁩﻿]/.test(c)) { found.push(c); return '<mark style="background:var(--warn)">⟨hidden⟩</mark>'; } return U.esc(c); }).join('');
    const clean = [...s].map(c => CONFUSE[c] || c).join('');
    return { html: (found.length ? big(`${found.length} suspicious character${found.length === 1 ? '' : 's'}`, `Scripts used: ${[...scripts].join(', ')}`) : big('Looks clean', `Scripts used: ${[...scripts].join(', ') || 'none'}`)) + `<div class="card mono" style="white-space:pre-wrap;word-break:break-all;margin-bottom:12px">${marked}</div>` + (found.length ? kv([['Latin look-alike version', clean]]) + U.table(['Char', 'Code point', 'Script', 'Looks like'], [...new Set(found)].map(c => [c, 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'), scriptOf(c) || 'Invisible', CONFUSE[c] || '—'])) : ''), copy: clean };
  } });

function punyDecode(label) {
  const base = 36, tmin = 1, tmax = 26, skew = 38, damp = 700; let n = 128, i = 0, bias = 72;
  const s = label.slice(4), d = s.lastIndexOf('-'), out = d > 0 ? [...s.slice(0, d)] : [];
  const adapt = (delta, num, first) => { delta = first ? Math.floor(delta / damp) : delta >> 1; delta += Math.floor(delta / num); let k = 0; while (delta > ((base - tmin) * tmax) >> 1) { delta = Math.floor(delta / (base - tmin)); k += base; } return k + Math.floor((base - tmin + 1) * delta / (delta + skew)); };
  for (let p = d > 0 ? d + 1 : 0; p < s.length;) {
    const oldi = i; let w = 1;
    for (let k = base; ; k += base) { const c = s.charCodeAt(p++); const dig = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : base; if (dig >= base) throw new Error('bad punycode'); i += dig * w; const t = k <= bias ? tmin : k >= bias + tmax ? tmax : k - bias; if (dig < t) break; w *= base - t; }
    bias = adapt(i - oldi, out.length + 1, oldi === 0); n += Math.floor(i / (out.length + 1)); i %= out.length + 1; out.splice(i++, 0, String.fromCodePoint(n));
  }
  return out.join('');
}
T({ name: 'Suspicious Link Checker', desc: 'Spot phishing signs in a URL without opening it', icon: 'link', pop: 8, html: true, sample: 'http://secure-login.paypal.com.account-verify.xyz/signin?redirect=https://evil.example', tags: ['URL'],
  run(s) {
    const raw = s.trim(); if (!raw) return { html: '<div class="note">Paste a link. It is checked here and never opened.</div>' };
    let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'http://' + raw); } catch { throw new Error('That does not look like a valid link'); }
    const warn = [], info = [], host = u.hostname, parts = host.split('.');
    if (u.protocol === 'http:') warn.push('Not encrypted (http instead of https)');
    if (/^(javascript|data|vbscript|file):/i.test(u.protocol)) warn.push(`Uses the ${u.protocol} scheme, which can run code or open local files`);
    if (u.username || u.password || raw.includes('@') && raw.indexOf('@') < raw.indexOf(host) + host.length) warn.push('Contains “@” before the host: everything before it is ignored by the browser');
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[')) warn.push('Uses a raw IP address instead of a domain name');
    let shown = host;
    if (parts.some(p => p.startsWith('xn--'))) { try { shown = parts.map(p => p.startsWith('xn--') ? punyDecode(p) : p).join('.'); } catch {} warn.push(`Internationalized domain (punycode). Displays as “${shown}”`); }
    if ([...shown].some(c => CONFUSE[c] || (scriptOf(c) && scriptOf(c) !== 'Latin'))) warn.push('Domain contains non-Latin look-alike characters');
    if (parts.length > 4) warn.push(`Many subdomains (${parts.length - 2}): the real domain is “${parts.slice(-2).join('.')}”`);
    const brands = ['paypal', 'apple', 'google', 'microsoft', 'amazon', 'netflix', 'facebook', 'instagram', 'bank', 'chase', 'wellsfargo', 'outlook', 'office365', 'icloud', 'whatsapp', 'dhl', 'fedex', 'usps', 'coinbase', 'binance'];
    const reg = parts.slice(-2).join('.'), sub = parts.slice(0, -2).join('.');
    const b = brands.find(x => sub.includes(x) || (host.replace(reg, '').includes(x)) || (reg.includes(x) && !reg.startsWith(x + '.')));
    if (b) warn.push(`Mentions “${b}” but the registered domain is “${reg}”`);
    if (/\.(zip|mov|xyz|top|click|gq|tk|ml|cf|work|country|support|rest|cam)$/.test(host)) warn.push(`The “.${parts[parts.length - 1]}” ending is often abused`);
    if ((host.match(/-/g) || []).length >= 3) warn.push('Many hyphens in the domain');
    if (u.port && !['80', '443'].includes(u.port)) warn.push(`Unusual port ${u.port}`);
    if (raw.length > 120) warn.push(`Very long link (${raw.length} characters)`);
    const redir = [...u.searchParams].find(([k, v]) => /^https?:\/\//i.test(v) || /^(url|redirect|next|goto|dest|return)/i.test(k) && v);
    if (redir) warn.push(`Contains a redirect to “${redir[1].slice(0, 80)}”`);
    if (/(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|rebrand\.ly|cutt\.ly|shorturl\.at)$/.test(host)) warn.push('URL shortener: the real destination is hidden');
    if (/login|signin|verify|account|secure|update|confirm|password|wallet/i.test(u.pathname + sub)) info.push('Asks for login/verification-related pages: double-check the domain before typing a password');
    const level = warn.length >= 3 ? ['HIGH RISK', 'var(--bad)'] : warn.length ? ['SUSPICIOUS', 'var(--warn)'] : ['NO OBVIOUS RED FLAGS', 'var(--ok)'];
    return { html: `<div class="big-out" style="color:${level[1]};font-size:28px">${level[0]}</div><div class="note" style="margin:2px 0 12px">Registered domain: <b>${U.esc(reg)}</b></div>` + (warn.length ? `<ul style="padding-left:18px;line-height:1.8">${warn.map(w => `<li>${U.esc(w)}</li>`).join('')}</ul>` : '') + (info.length ? `<div class="note">${info.map(U.esc).join('<br>')}</div>` : '') + kv([['Scheme', u.protocol.replace(':', '')], ['Host', host], ['Displays as', shown], ['Path', decodeURIComponent(u.pathname)], ['Query parameters', [...u.searchParams].length]]) + '<div class="note">These are heuristics. A clean result does not prove a link is safe.</div>' };
  } });

/* ---------- metadata ---------- */
const EXIF_TAGS = { 0x010f: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x011a: 'X resolution', 0x011b: 'Y resolution', 0x0131: 'Software', 0x0132: 'Date modified', 0x013b: 'Artist', 0x8298: 'Copyright', 0x829a: 'Exposure time', 0x829d: 'F-number', 0x8822: 'Exposure program', 0x8827: 'ISO', 0x9003: 'Date taken', 0x9004: 'Date digitized', 0x9010: 'Time zone offset', 0x9201: 'Shutter speed (APEX)', 0x9202: 'Aperture (APEX)', 0x9204: 'Exposure bias', 0x9207: 'Metering mode', 0x9209: 'Flash', 0x920a: 'Focal length', 0xa002: 'Pixel width', 0xa003: 'Pixel height', 0xa405: 'Focal length (35mm)', 0xa430: 'Camera owner', 0xa431: 'Body serial number', 0xa433: 'Lens make', 0xa434: 'Lens model', 0xa435: 'Lens serial number', 0x9c9b: 'Title (Windows)', 0x9c9c: 'Comment (Windows)', 0x9c9d: 'Author (Windows)', 0x010e: 'Description', 0xa420: 'Unique image ID' };
const GPS_TAGS = { 1: 'GPS latitude ref', 2: 'GPS latitude', 3: 'GPS longitude ref', 4: 'GPS longitude', 5: 'GPS altitude ref', 6: 'GPS altitude', 7: 'GPS time (UTC)', 29: 'GPS date', 17: 'GPS image direction', 12: 'GPS speed ref', 13: 'GPS speed' };
function parseTiff(b, start) {
  const dv = new DataView(b.buffer, b.byteOffset + start, b.length - start), le = dv.getUint16(0) === 0x4949;
  const u16 = o => dv.getUint16(o, le), u32 = o => dv.getUint32(o, le), out = {}, gps = {};
  const SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const read = (type, cnt, off) => {
    const vals = [];
    for (let k = 0; k < Math.min(cnt, 256); k++) {
      const o = off + k * SZ[type];
      if (type === 1 || type === 7) vals.push(dv.getUint8(o)); else if (type === 2) vals.push(dv.getUint8(o)); else if (type === 3) vals.push(u16(o)); else if (type === 4) vals.push(u32(o)); else if (type === 9) vals.push(dv.getInt32(o, le));
      else if (type === 5) vals.push(u32(o + 4) ? u32(o) / u32(o + 4) : 0); else if (type === 10) vals.push(dv.getInt32(o + 4, le) ? dv.getInt32(o, le) / dv.getInt32(o + 4, le) : 0);
    }
    return type === 2 ? String.fromCharCode(...vals).replace(/\0+$/, '').trim() : vals;
  };
  const ifd = (off, names, dst, depth = 0) => {
    if (depth > 3 || off + 2 > dv.byteLength) return;
    const n = u16(off);
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12; if (e + 12 > dv.byteLength) break;
      const tag = u16(e), type = u16(e + 2), cnt = u32(e + 4); if (!SZ[type]) continue;
      const voff = SZ[type] * cnt > 4 ? u32(e + 8) : e + 8; if (voff + SZ[type] * Math.min(cnt, 256) > dv.byteLength) continue;
      if (tag === 0x8769) { ifd(u32(e + 8), EXIF_TAGS, dst, depth + 1); continue; }
      if (tag === 0x8825) { ifd(u32(e + 8), GPS_TAGS, gps, depth + 1); continue; }
      if (names[tag]) { let v = read(type, cnt, voff); if (tag >= 0x9c9b && tag <= 0x9c9f) v = new TextDecoder('utf-16le').decode(new Uint8Array(v)).replace(/\0+$/, ''); dst[tag] = v; }
    }
  };
  if (u16(2) !== 42) throw new Error('Bad TIFF header');
  ifd(u32(4), EXIF_TAGS, out);
  return { tags: out, gps };
}
function readExif(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let p = 2;
    while (p + 4 < buf.length) {
      if (buf[p] !== 0xff) break; const m = buf[p + 1], len = buf[p + 2] << 8 | buf[p + 3];
      if (m === 0xe1 && U.dec(buf.slice(p + 4, p + 10)) === 'Exif\0\0') return parseTiff(buf, p + 10);
      if (m === 0xda) break; p += 2 + len;
    }
    return null;
  }
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    let p = 8;
    while (p + 8 < buf.length) { const len = (buf[p] << 24 | buf[p + 1] << 16 | buf[p + 2] << 8 | buf[p + 3]) >>> 0, type = U.dec(buf.slice(p + 4, p + 8)); if (type === 'eXIf') return parseTiff(buf, p + 8); if (type === 'IEND') break; p += 12 + len; }
    return null;
  }
  if ((buf[0] === 0x49 && buf[1] === 0x49) || (buf[0] === 0x4d && buf[1] === 0x4d)) return parseTiff(buf, 0);
  throw new Error('Supported formats: JPEG, PNG and TIFF');
}
const fmtVal = (tag, v) => {
  if (typeof v === 'string') return v;
  if (tag === 0x829a) return v[0] >= 1 ? v[0] + ' s' : '1/' + Math.round(1 / v[0]) + ' s';
  if (tag === 0x829d) return 'f/' + (+v[0].toFixed(1));
  if (tag === 0x920a || tag === 0xa405) return (+v[0].toFixed(1)) + ' mm';
  if (tag === 0x0112) return ['', 'Normal', 'Mirrored', 'Rotated 180°', 'Mirrored vertically', 'Mirrored + rotated 90° CCW', 'Rotated 90° CW', 'Mirrored + rotated 90° CW', 'Rotated 90° CCW'][v[0]] || v[0];
  if (tag === 0x9209) return v[0] & 1 ? 'Fired' : 'Did not fire';
  return v.map(x => typeof x === 'number' ? +x.toFixed(4) : x).join(', ');
};
TB.readExif = readExif;
T({ name: 'EXIF Viewer', desc: 'See camera, date and GPS location hidden in a photo', icon: 'image', pop: 7, tags: ['IMAGE'],
  render(el) {
    el.innerHTML = `<label class="drop" id="exD">Drop a JPEG, PNG or TIFF photo here, or click to choose<input type="file" id="exF" hidden accept="image/jpeg,image/png,image/tiff"></label><div id="exO" style="margin-top:14px"></div>`;
    const $ = s => el.querySelector(s);
    const show = async f => {
      try {
        const buf = await U.readFile(f, 'buffer'), r = readExif(buf);
        let html = `<div class="note" style="margin:0 0 10px">${U.esc(f.name)} · ${U.fmtBytes(f.size)}</div>`;
        if (!r || (!Object.keys(r.tags).length && !Object.keys(r.gps).length)) { $('#exO').innerHTML = html + big('No EXIF data', 'This image has no camera metadata.'); return; }
        const rows = Object.entries(r.tags).map(([t, v]) => [EXIF_TAGS[t], fmtVal(+t, v)]);
        const g = r.gps; let gpsHtml = '';
        if (g[2] && g[4]) {
          const dms = a => a[0] + a[1] / 60 + a[2] / 3600, lat = dms(g[2]) * (g[1] === 'S' ? -1 : 1), lon = dms(g[4]) * (g[3] === 'W' ? -1 : 1);
          gpsHtml = `<div class="card" style="margin-bottom:12px;border-color:var(--bad)"><b style="color:var(--bad)">⚠ This photo contains its GPS location</b><div class="mono" style="margin-top:6px">${lat.toFixed(6)}, ${lon.toFixed(6)}</div><div class="note">Anyone you send the original file to can see where it was taken. Use “Remove EXIF Data” before sharing. <a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">Open on a map</a> (opens openstreetmap.org)</div></div>`;
          if (g[6]) rows.push(['GPS altitude', (+g[6][0].toFixed(1)) + ' m' + (g[5] && g[5][0] === 1 ? ' below sea level' : '')]);
          if (g[29]) rows.push(['GPS date', g[29] + (g[7] ? ' ' + g[7].map(x => String(Math.floor(x)).padStart(2, '0')).join(':') + ' UTC' : '')]);
        }
        $('#exO').innerHTML = html + gpsHtml + kv(rows);
      } catch (e) { $('#exO').innerHTML = `<div class="note err">${U.esc(e.message)}</div>`; }
    };
    $('#exF').onchange = e => e.target.files[0] && show(e.target.files[0]);
    $('#exD').ondragover = e => e.preventDefault(); $('#exD').ondrop = e => { e.preventDefault(); e.dataTransfer.files[0] && show(e.dataTransfer.files[0]); };
  } });

function stripMeta(buf, keepIcc) {
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    const parts = [buf.slice(0, 2)]; let p = 2, removed = 0;
    while (p + 4 <= buf.length) {
      if (buf[p] !== 0xff) throw new Error('Unexpected JPEG structure');
      const m = buf[p + 1];
      if (m === 0xda) { parts.push(buf.slice(p)); break; }
      const len = buf[p + 2] << 8 | buf[p + 3], seg = buf.slice(p, p + 2 + len);
      const isIcc = m === 0xe2 && U.dec(seg.slice(4, 15)) === 'ICC_PROFILE';
      if ((m >= 0xe1 && m <= 0xef && !(keepIcc && isIcc)) || m === 0xfe) removed++; else parts.push(seg);
      p += 2 + len;
    }
    return { blob: new Blob(parts, { type: 'image/jpeg' }), removed };
  }
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    const parts = [buf.slice(0, 8)]; let p = 8, removed = 0;
    const DROP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
    while (p + 8 <= buf.length) {
      const len = (buf[p] << 24 | buf[p + 1] << 16 | buf[p + 2] << 8 | buf[p + 3]) >>> 0, type = U.dec(buf.slice(p + 4, p + 8)), chunk = buf.slice(p, p + 12 + len);
      if (DROP.has(type) || (type === 'iCCP' && !keepIcc)) removed++; else parts.push(chunk);
      p += 12 + len; if (type === 'IEND') break;
    }
    return { blob: new Blob(parts, { type: 'image/png' }), removed };
  }
  throw new Error('Only JPEG and PNG files are supported');
}
TB.stripMeta = stripMeta;
T({ name: 'Remove EXIF Data', desc: 'Strip GPS, camera and other metadata from photos without re-compressing', icon: 'image', pop: 6, tags: ['IMAGE', 'FILE'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="check"><input type="checkbox" id="rmIcc" checked>Keep color profile (ICC)</label></div><label class="drop" id="rmD">Drop JPEG or PNG photos here, or click to choose (several at once is fine)<input type="file" id="rmF" hidden multiple accept="image/jpeg,image/png"></label><div id="rmO" style="margin-top:14px"></div>`;
    const $ = s => el.querySelector(s);
    const run = async files => {
      const rows = [];
      for (const f of files) {
        try {
          const buf = await U.readFile(f, 'buffer'), ex = (() => { try { return readExif(buf); } catch { return null; } })();
          const { blob, removed } = stripMeta(buf, $('#rmIcc').checked);
          const name = f.name.replace(/(\.\w+)$/, '-clean$1');
          U.download(name, blob);
          rows.push([f.name, `${removed} metadata block${removed === 1 ? '' : 's'} removed · ${U.fmtBytes(f.size)} → ${U.fmtBytes(blob.size)}${ex && ex.gps && ex.gps[2] ? ' · GPS removed' : ''}${ex && ex.tags[0x0112] && ex.tags[0x0112][0] > 1 ? ' · note: orientation flag removed, the photo may appear rotated' : ''}`]);
        } catch (e) { rows.push([f.name, 'Error: ' + e.message]); }
      }
      $('#rmO').innerHTML = kv(rows) + '<div class="note">Cleaned copies were downloaded with “-clean” in the name. Image pixels are untouched.</div>';
    };
    $('#rmF').onchange = e => { run([...e.target.files]); e.target.value = ''; };
    $('#rmD').ondragover = e => e.preventDefault(); $('#rmD').ondrop = e => { e.preventDefault(); run([...e.dataTransfer.files]); };
  } });

/* ---------- steganography ---------- */
T({ name: 'Image Steganography', desc: 'Hide a secret message inside an image, or reveal one', icon: 'image', pop: 22, tags: ['IMAGE'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>MODE</span><select class="inp" id="stM"><option value="hide">Hide a message</option><option value="reveal">Reveal a message</option></select></label><span class="note" style="margin:0">Tip: encrypt the message first with Text Encryption for real secrecy.</span></div>
      <div class="panes"><div class="pane"><label class="drop" id="stD">Drop an image here or click to choose<input type="file" id="stF" hidden accept="image/*"></label><textarea class="io wrap" id="stT" style="min-height:160px;margin-top:12px" placeholder="Message to hide"></textarea><div class="row" style="margin-top:10px"><button class="btn primary" id="stGo">Hide and download PNG</button></div></div>
      <div class="pane"><canvas id="stC" style="max-width:100%;border:var(--bw) solid var(--line-mid);border-radius:var(--r-lg)"></canvas><div class="note" id="stN"></div></div></div>`;
    const $ = s => el.querySelector(s), cv = $('#stC'), cx = cv.getContext('2d', { willReadFrequently: true }); let loaded = false;
    const mode = () => { const h = $('#stM').value === 'hide'; $('#stT').readOnly = !h; $('#stT').placeholder = h ? 'Message to hide' : 'The hidden message will appear here'; $('#stGo').textContent = h ? 'Hide and download PNG' : 'Reveal message'; };
    const load = async f => { const url = URL.createObjectURL(f); let img; try { img = await U.loadImage(url); } catch (e) { $('#stN').className = 'note err'; $('#stN').textContent = e.message; return; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } cv.width = img.naturalWidth; cv.height = img.naturalHeight; cx.drawImage(img, 0, 0); loaded = true; const cap = Math.floor(cv.width * cv.height * 3 / 8) - 4; $('#stN').className = 'note'; $('#stN').textContent = `${cv.width}×${cv.height} · can hold about ${U.fmtBytes(cap)} of text`; if ($('#stM').value === 'reveal') $('#stGo').click(); };
    $('#stF').onchange = e => e.target.files[0] && load(e.target.files[0]);
    $('#stD').ondragover = e => e.preventDefault(); $('#stD').ondrop = e => { e.preventDefault(); e.dataTransfer.files[0] && load(e.dataTransfer.files[0]); };
    $('#stM').onchange = mode;
    $('#stGo').onclick = async () => {
      const n = $('#stN'); if (!loaded) { n.className = 'note err'; n.textContent = 'Choose an image first'; return; }
      const id = cx.getImageData(0, 0, cv.width, cv.height), d = id.data, slots = [];
      for (let i = 0; i < d.length; i += 4) slots.push(i, i + 1, i + 2);
      if ($('#stM').value === 'hide') {
        const msg = U.enc($('#stT').value), data = new Uint8Array(4 + msg.length);
        new DataView(data.buffer).setUint32(0, msg.length); data.set(msg, 4);
        if (data.length * 8 > slots.length) { n.className = 'note err'; n.textContent = 'Message is too long for this image'; return; }
        for (let i = 0; i < d.length; i += 4) d[i + 3] = 255;
        for (let b = 0; b < data.length * 8; b++) { const bit = (data[b >> 3] >> (7 - (b & 7))) & 1, s = slots[b]; d[s] = (d[s] & 0xfe) | bit; }
        cx.putImageData(id, 0, 0);
        U.download('hidden-message.png', await U.canvasBlob(cv, 'image/png'));
        n.className = 'note'; n.textContent = `Hid ${msg.length} bytes. Share the PNG as a file: re-saving as JPEG or sending through apps that compress photos destroys the message.`;
      } else {
        const byte = k => { let v = 0; for (let b = 0; b < 8; b++) v = (v << 1) | (d[slots[k * 8 + b]] & 1); return v; };
        const len = (byte(0) << 24 | byte(1) << 16 | byte(2) << 8 | byte(3)) >>> 0;
        if (!len || (len + 4) * 8 > slots.length) { $('#stT').value = ''; n.className = 'note err'; n.textContent = 'No hidden message found'; return; }
        const out = new Uint8Array(len); for (let k = 0; k < len; k++) out[k] = byte(k + 4);
        try { $('#stT').value = U.decStrict(out); n.className = 'note'; n.textContent = `Found a ${len}-byte message`; } catch { $('#stT').value = ''; n.className = 'note err'; n.textContent = 'No readable hidden message found'; }
      }
    };
    mode();
  } });
})();
