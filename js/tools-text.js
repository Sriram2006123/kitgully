/* Text category tools. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'text', icon: 'text' }, o));
const SAMPLE = `The quick brown fox jumps over the lazy dog. It was a bright, cold day in April!

Writing clearly is a skill. Short sentences help readers. Long, winding sentences that pile clause upon clause tend to lose people before they reach the end.`;
const LINES = 'banana\napple\ncherry\napple\nDate\nbanana\n\nelderberry\nfig 10\nfig 2';

/* ---------- shared text helpers ---------- */
const wordList = s => s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || [];
const sentences = s => (s.replace(/\s+/g, ' ').match(/[^.!?…]+(?:[.!?…]+["'”’)]*|$)/g) || []).map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x));
const paragraphs = s => s.split(/\n\s*\n/).filter(p => p.trim());
function syllables(w) {
  w = w.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}
const fmtDur = min => { const s = Math.round(min * 60); return s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`; };
const STOP = new Set('a an and are as at be been but by for from has have he her his i if in into is it its of on or our she so than that the their them then there these they this to was we were what when which who will with you your not no do does did can could would should my me us him also just about over more most some any all one out up down very'.split(' '));
const graphemes = s => { try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length; } catch { return [...s].length; } };

/* ---------- counters ---------- */
T({ name: 'Word Counter', desc: 'Words, characters, sentences, reading time and top keywords', icon: 'text', pop: 1, html: true, sample: SAMPLE, file: true, tags: ['TEXT'],
  run(s) {
    const w = wordList(s), sn = sentences(s), p = paragraphs(s);
    const freq = {}; w.forEach(x => { const k = x.toLowerCase(); if (!STOP.has(k) && k.length > 2) freq[k] = (freq[k] || 0) + 1; });
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const rows = [['Words', w.length], ['Characters', graphemes(s)], ['Characters (no spaces)', graphemes(s.replace(/\s/g, ''))], ['Sentences', sn.length], ['Paragraphs', p.length], ['Lines', s ? s.split(/\r?\n/).length : 0],
      ['Unique words', new Set(w.map(x => x.toLowerCase())).size], ['Avg. word length', w.length ? (w.join('').length / w.length).toFixed(1) + ' chars' : '—'], ['Avg. sentence length', sn.length ? (w.length / sn.length).toFixed(1) + ' words' : '—'],
      ['Reading time', fmtDur(w.length / 238)], ['Speaking time', fmtDur(w.length / 140)]];
    return { html: U.kv(rows.map(([k, v]) => [k, String(v)])) + (top.length ? '<h4 style="margin:16px 0 6px;font-size:12px;letter-spacing:.06em">TOP KEYWORDS</h4>' + U.kv(top.map(([k, n]) => [k, `${n} × (${(n / w.length * 100).toFixed(1)}%)`])) : ''), copy: rows.map(r => r.join(': ')).join('\n') };
  } });

const LIMITS = { none: 0, x: 280, sms: 160, meta: 160, title: 60, ig: 2200, li: 3000, yt: 100, custom: -1 };
T({ name: 'Character Counter', desc: 'Count characters with limits for posts, SMS and meta tags', icon: 'text', pop: 2, html: true, sample: 'Check how long this message is before you post it.', tags: ['TEXT'],
  options: [{ id: 'lim', label: 'Limit', type: 'select', value: 'x', options: [['none', 'No limit'], ['x', 'X / Twitter post (280)'], ['sms', 'SMS (160)'], ['meta', 'Meta description (160)'], ['title', 'SEO title (60)'], ['ig', 'Instagram caption (2,200)'], ['li', 'LinkedIn post (3,000)'], ['yt', 'YouTube title (100)'], ['custom', 'Custom']] },
    { id: 'n', label: 'Custom limit', type: 'number', value: 500, min: 1 }],
  run(s, o) {
    const n = graphemes(s), lim = LIMITS[o.lim] === -1 ? o.n : LIMITS[o.lim];
    const bytes = U.enc(s).length;
    const gsm = /^[\n\r -_a-zA-Z0-9@£$¥èéùìòÇØøÅåΔΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\[~\]|€]*$/.test(s);
    let bar = '';
    if (lim) { const pct = Math.min(100, n / lim * 100), over = n > lim; bar = `<div style="margin:6px 0 14px"><div class="big-out" style="color:${over ? 'var(--bad)' : 'inherit'}">${n} / ${lim}</div><div class="bar" style="margin-top:8px"><i style="width:${pct}%;background:${over ? 'var(--bad)' : 'var(--mint)'}"></i></div><div class="note">${over ? `${n - lim} over the limit` : `${lim - n} left`}</div></div>`; }
    const rows = [['Characters', n], ['Without spaces', graphemes(s.replace(/\s/g, ''))], ['Letters', (s.match(/\p{L}/gu) || []).length], ['Digits', (s.match(/\p{N}/gu) || []).length], ['Spaces', (s.match(/ /g) || []).length], ['Words', wordList(s).length], ['UTF-8 bytes', bytes], ['UTF-16 code units', s.length],
      ['SMS segments', s ? (gsm ? (n <= 160 ? 1 : Math.ceil(n / 153)) : (s.length <= 70 ? 1 : Math.ceil(s.length / 67))) + (gsm ? ' (GSM-7)' : ' (Unicode)') : 0]];
    return { html: bar + U.kv(rows.map(([k, v]) => [k, String(v)])) };
  } });

T({ name: 'Word Frequency Counter', desc: 'Count how often each word or phrase appears', icon: 'table', pop: 20, html: true, sample: SAMPLE, file: true, tags: ['TEXT'],
  options: [{ id: 'n', label: 'Phrase length', type: 'select', value: '1', options: [['1', 'Single words'], ['2', '2-word phrases'], ['3', '3-word phrases']] }, { id: 'stop', label: 'Ignore common words', type: 'check', value: true }, { id: 'min', label: 'Min. length', type: 'number', value: 1, min: 1 }, { id: 'case', label: 'Case sensitive', type: 'check' }],
  run(s, o) {
    let w = wordList(s); if (!o.case) w = w.map(x => x.toLowerCase());
    const n = +o.n, f = {};
    for (let i = 0; i + n <= w.length; i++) {
      const g = w.slice(i, i + n);
      if (o.stop && (n === 1 ? STOP.has(g[0].toLowerCase()) : STOP.has(g[0].toLowerCase()) || STOP.has(g[n - 1].toLowerCase()))) continue;
      if (g.some(x => x.length < o.min)) continue;
      const k = g.join(' '); f[k] = (f[k] || 0) + 1;
    }
    const rows = Object.entries(f).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const total = Math.max(1, w.length - n + 1);
    if (!rows.length) return { html: '<div class="note">No words found.</div>' };
    return { html: `<div class="note" style="margin:0 0 8px">${rows.length} distinct · ${w.length} words total</div>` + U.table(['#', n === 1 ? 'Word' : 'Phrase', 'Count', 'Share'], rows.slice(0, 500).map(([k, c], i) => [i + 1, k, c, (c / total * 100).toFixed(2) + '%'])), copy: rows.map(([k, c]) => `${k}\t${c}`).join('\n') };
  } });

T({ name: 'Character Frequency', desc: 'Count each letter, digit and symbol in your text', icon: 'table', pop: 60, html: true, sample: 'Mississippi river', tags: ['TEXT'],
  options: [{ id: 'case', label: 'Case sensitive', type: 'check' }, { id: 'sp', label: 'Include spaces', type: 'check' }],
  run(s, o) {
    const f = {}; let total = 0;
    for (const ch of o.case ? s : s.toLowerCase()) { if (!o.sp && /\s/.test(ch)) continue; f[ch] = (f[ch] || 0) + 1; total++; }
    const rows = Object.entries(f).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const vow = [...s.toLowerCase()].filter(c => 'aeiou'.includes(c)).length, cons = (s.toLowerCase().match(/[b-df-hj-np-tv-z]/g) || []).length;
    return { html: `<div class="note" style="margin:0 0 8px">${rows.length} distinct · ${total} total · ${vow} vowels · ${cons} consonants</div>` + U.table(['Char', 'Code', 'Count', 'Share'], rows.map(([c, n]) => [c === ' ' ? '␠' : c === '\n' ? '↵' : c === '\t' ? '⇥' : c, 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'), n, (n / total * 100).toFixed(2) + '%'])) };
  } });

T({ name: 'Readability Score', desc: 'Flesch, Flesch–Kincaid, Gunning Fog, SMOG and more', icon: 'doc', pop: 8, html: true, sample: SAMPLE, file: true, tags: ['TEXT'],
  run(s) {
    const w = wordList(s), sn = Math.max(1, sentences(s).length);
    if (!w.length) return { html: '<div class="note">Enter some text to score.</div>' };
    const syl = w.map(syllables), S = syl.reduce((a, b) => a + b, 0), W = w.length;
    const poly = syl.filter(x => x >= 3).length, letters = w.join('').replace(/[^\p{L}\p{N}]/gu, '').length;
    const fre = 206.835 - 1.015 * (W / sn) - 84.6 * (S / W);
    const fk = 0.39 * (W / sn) + 11.8 * (S / W) - 15.59;
    const fog = 0.4 * ((W / sn) + 100 * (poly / W));
    const smog = 1.043 * Math.sqrt(poly * 30 / sn) + 3.1291;
    const cli = 0.0588 * (letters / W * 100) - 0.296 * (sn / W * 100) - 15.8;
    const ari = 4.71 * (letters / W) + 0.5 * (W / sn) - 21.43;
    const band = fre >= 90 ? 'Very easy (5th grade)' : fre >= 80 ? 'Easy (6th grade)' : fre >= 70 ? 'Fairly easy (7th grade)' : fre >= 60 ? 'Plain English (8th–9th grade)' : fre >= 50 ? 'Fairly difficult (10th–12th grade)' : fre >= 30 ? 'Difficult (college)' : 'Very difficult (graduate)';
    const g = x => Math.max(0, x).toFixed(1);
    const avgGrade = (fk + fog + smog + cli + ari) / 5;
    return { html: `<div class="big-out">${fre.toFixed(1)}</div><div class="note" style="margin:2px 0 12px">Flesch Reading Ease · ${band}</div>` + U.kv([
      ['Flesch–Kincaid grade', g(fk)], ['Gunning Fog index', g(fog)], ['SMOG index', g(smog)], ['Coleman–Liau index', g(cli)], ['Automated Readability', g(ari)], ['Average grade level', g(avgGrade)],
      ['Sentences', String(sn)], ['Words', String(W)], ['Syllables', String(S)], ['Complex words (3+ syl.)', `${poly} (${(poly / W * 100).toFixed(1)}%)`], ['Words per sentence', (W / sn).toFixed(1)], ['Syllables per word', (S / W).toFixed(2)]]) };
  } });

/* ---------- case & cleanup ---------- */
const smallWords = new Set('a an and as at but by en for if in nor of on or per the to v vs via'.split(' '));
function titleCase(s) {
  return s.toLowerCase().replace(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu, (w, i) => {
    const before = s.slice(0, i), atStart = !/[\p{L}\p{N}]/u.test(before) || /[:.!?—–]\s*$/.test(before);
    const after = s.slice(i + w.length);
    return (!atStart && !/^\s*$/.test(after) && smallWords.has(w)) ? w : w[0].toUpperCase() + w.slice(1);
  });
}
const sentenceCase = s => s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\bi\b/g, 'I');
T({ name: 'Case Converter', desc: 'UPPER, lower, Title, Sentence, aLtErNaTiNg and more', icon: 'case', pop: 3, sample: 'the QUICK brown fox. jumps over the lazy dog! what a day.', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Convert to', type: 'select', value: 'title', options: [['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case'], ['cap', 'Capitalize Each Word'], ['alt', 'aLtErNaTiNg cAsE'], ['inv', 'iNVERSE cASE'], ['rand', 'RaNdOm CaSe']] }],
  run(s, o) {
    switch (o.m) {
      case 'upper': return s.toUpperCase();
      case 'lower': return s.toLowerCase();
      case 'title': return titleCase(s);
      case 'sentence': return sentenceCase(s);
      case 'cap': return s.toLowerCase().replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
      case 'alt': { let i = 0; return [...s].map(c => /\p{L}/u.test(c) ? (i++ % 2 ? c.toUpperCase() : c.toLowerCase()) : c).join(''); }
      case 'inv': return [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('');
      case 'rand': return [...s].map(c => U.randInt(2) ? c.toUpperCase() : c.toLowerCase()).join('');
    }
  } });

T({ name: 'Remove Duplicate Lines', desc: 'Delete repeated lines and keep the first of each', icon: 'eraser', pop: 4, sample: LINES, file: true, tags: ['TEXT'],
  options: [{ id: 'ci', label: 'Ignore case', type: 'check' }, { id: 'trim', label: 'Trim spaces when comparing', type: 'check', value: true }, { id: 'empty', label: 'Remove empty lines', type: 'check', value: true }, { id: 'only', label: 'Show only the duplicates', type: 'check' }],
  run(s, o) {
    const seen = new Map(), out = [], dups = new Set(); let removed = 0;
    for (const l of s.split(/\r?\n/)) {
      if (o.empty && !l.trim()) { removed++; continue; }
      let k = o.trim ? l.trim() : l; if (o.ci) k = k.toLowerCase();
      if (seen.has(k)) { removed++; dups.add(seen.get(k)); continue; }
      seen.set(k, l); out.push(l);
    }
    return { out: o.only ? [...dups].join('\n') : out.join('\n'), note: o.only ? `${dups.size} lines appear more than once` : `${removed} lines removed · ${out.length} kept` };
  } });

const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
T({ name: 'Sort Lines', desc: 'Sort alphabetically, naturally, by length or number', icon: 'text', pop: 5, sample: LINES, file: true, tags: ['TEXT'], rerun: 'Run again',
  options: [{ id: 'by', label: 'Sort by', type: 'select', value: 'natural', options: [['alpha', 'Alphabetical (A–Z)'], ['natural', 'Natural (file2 before file10)'], ['len', 'Line length'], ['num', 'First number in line'], ['rev', 'Reverse current order'], ['shuffle', 'Random shuffle']] },
    { id: 'desc', label: 'Descending', type: 'check' }, { id: 'ci', label: 'Ignore case', type: 'check', value: true }, { id: 'empty', label: 'Remove empty lines', type: 'check', value: true }, { id: 'dedupe', label: 'Remove duplicates', type: 'check' }],
  run(s, o) {
    let l = s.split(/\r?\n/);
    if (o.empty) l = l.filter(x => x.trim());
    if (o.dedupe) { const seen = new Set(); l = l.filter(x => { const k = o.ci ? x.toLowerCase() : x; if (seen.has(k)) return false; seen.add(k); return true; }); }
    const num = x => { const m = x.match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : Infinity; };
    if (o.by === 'alpha') l.sort((a, b) => o.ci ? a.toLowerCase().localeCompare(b.toLowerCase()) : a < b ? -1 : a > b ? 1 : 0);
    else if (o.by === 'natural') l.sort((a, b) => o.ci ? coll.compare(a, b) : a.localeCompare(b, undefined, { numeric: true }));
    else if (o.by === 'len') l.sort((a, b) => a.length - b.length || coll.compare(a, b));
    else if (o.by === 'num') l.sort((a, b) => num(a) - num(b));
    else if (o.by === 'rev') l.reverse();
    else if (o.by === 'shuffle') for (let i = l.length - 1; i > 0; i--) { const j = U.randInt(i + 1); [l[i], l[j]] = [l[j], l[i]]; }
    if (o.desc && o.by !== 'rev' && o.by !== 'shuffle') l.reverse();
    return { out: l.join('\n'), note: `${l.length} lines` };
  } });

T({ name: 'Reverse Text', desc: 'Reverse characters, word order or line order', icon: 'text', pop: 30, sample: 'Hello world, how are you?', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Reverse', type: 'select', value: 'chars', options: [['chars', 'Characters'], ['words', 'Word order'], ['eachword', 'Letters in each word'], ['lines', 'Line order']] }],
  run(s, o) {
    const seg = x => { try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(x)].map(g => g.segment); } catch { return [...x]; } };
    if (o.m === 'chars') return seg(s).reverse().join('');
    if (o.m === 'words') return U.perLine(s, l => l.split(/(\s+)/).reverse().join(''));
    if (o.m === 'eachword') return s.replace(/\S+/g, w => seg(w).reverse().join(''));
    return s.split(/\r?\n/).reverse().join('\n');
  } });

T({ name: 'Remove Line Breaks', desc: 'Join lines into one paragraph or keep paragraph breaks', icon: 'eraser', pop: 9, sample: 'This text was copied\nfrom a PDF and has\nbreaks in odd places.\n\nA second paragraph\ncontinues here.', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Mode', type: 'select', value: 'para', options: [['para', 'Keep paragraph breaks'], ['all', 'Remove all line breaks']] }, { id: 'rep', label: 'Replace with', type: 'select', value: ' ', options: [[' ', 'Space'], ['', 'Nothing'], [', ', 'Comma'], ['; ', 'Semicolon']] }, { id: 'hyph', label: 'Re-join hyphenated words', type: 'check', value: true }],
  run(s, o) {
    if (o.hyph) s = s.replace(/(\p{L})-\r?\n(\p{L})/gu, '$1$2');
    const join = p => p.split(/\r?\n/).map(x => x.trim()).filter(Boolean).join(o.rep);
    return o.m === 'para' ? s.split(/\r?\n\s*\r?\n/).map(join).filter(Boolean).join('\n\n') : join(s);
  } });

T({ name: 'Remove Extra Spaces', desc: 'Collapse repeated spaces and trim each line', icon: 'eraser', pop: 12, sample: '  Too    many   spaces\there.  \n\n\n   And   blank lines.   ', tags: ['TEXT'],
  options: [{ id: 'trim', label: 'Trim lines', type: 'check', value: true }, { id: 'tabs', label: 'Tabs to spaces', type: 'check', value: true }, { id: 'blank', label: 'Collapse blank lines', type: 'check', value: true }, { id: 'all', label: 'Remove all whitespace', type: 'check' }],
  run(s, o) {
    if (o.all) return s.replace(/\s+/g, '');
    if (o.tabs) s = s.replace(/\t/g, ' ');
    s = s.replace(/[  ]{2,}/g, ' ');
    if (o.trim) s = U.perLine(s, l => l.trim());
    if (o.blank) s = s.replace(/(\r?\n\s*){3,}/g, '\n\n').replace(/^\s*\n|\n\s*$/g, '');
    return s;
  } });

T({ name: 'Remove Empty Lines', desc: 'Delete blank lines, including ones with only spaces', icon: 'eraser', pop: 25, sample: 'one\n\ntwo\n   \n\nthree', tags: ['TEXT'],
  options: [{ id: 'ws', label: 'Treat whitespace-only lines as empty', type: 'check', value: true }],
  run(s, o) { const l = s.split(/\r?\n/), k = l.filter(x => o.ws ? x.trim() : x !== ''); return { out: k.join('\n'), note: `${l.length - k.length} empty lines removed` }; } });

T({ name: 'Remove Punctuation', desc: 'Strip punctuation marks, optionally keep some', icon: 'eraser', pop: 40, sample: 'Hello, world! "Quotes" — and (brackets); it\'s done...', tags: ['TEXT'],
  options: [{ id: 'keep', label: 'Keep these characters', type: 'text', value: "'", width: 120 }, { id: 'sym', label: 'Also remove symbols ($ + = …)', type: 'check' }],
  run(s, o) {
    const keep = new Set([...o.keep]);
    const re = o.sym ? /[\p{P}\p{S}]/u : /\p{P}/u;
    return [...s].filter(c => keep.has(c) || !re.test(c)).join('').replace(/ {2,}/g, ' ');
  } });

T({ name: 'Remove Accents', desc: 'Turn café, naïve and Łódź into cafe, naive and Lodz', icon: 'eraser', pop: 45, sample: 'Café crème, naïve façade, Łódź, Ærøskøbing, straße, Ångström', tags: ['TEXT'],
  run(s) {
    const SP = { 'ß': 'ss', 'ẞ': 'SS', 'æ': 'ae', 'Æ': 'AE', 'œ': 'oe', 'Œ': 'OE', 'ø': 'o', 'Ø': 'O', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ð': 'd', 'Ð': 'D', 'þ': 'th', 'Þ': 'Th', 'ı': 'i', 'ħ': 'h', 'Ħ': 'H' };
    return s.replace(/[ßẞæÆœŒøØłŁđĐðÐþÞıħĦ]/g, c => SP[c]).normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
  } });

const INVIS = { '​': 'Zero-width space', '‌': 'Zero-width non-joiner', '‍': 'Zero-width joiner', '⁠': 'Word joiner', '﻿': 'Byte order mark', '­': 'Soft hyphen', '‎': 'Left-to-right mark', '‏': 'Right-to-left mark', '‪': 'LTR embedding', '‫': 'RTL embedding', '‬': 'Pop directional', '‭': 'LTR override', '‮': 'RTL override', '⁦': 'LTR isolate', '⁧': 'RTL isolate', '⁨': 'First strong isolate', '⁩': 'Pop isolate', '᠎': 'Mongolian vowel separator', ' ': 'No-break space', ' ': 'Narrow no-break space', ' ': 'Figure space', ' ': 'Thin space', ' ': 'Hair space', '　': 'Ideographic space' };
T({ name: 'Invisible Character Remover', desc: 'Find and remove zero-width, BOM and odd spaces', icon: 'eraser', pop: 35, sample: 'Copied​ text with hidden‍ characters﻿.', tags: ['TEXT'],
  options: [{ id: 'sp', label: 'Turn odd spaces into normal spaces', type: 'check', value: true }],
  run(s, o) {
    const counts = {};
    const out = [...s].map(c => {
      if (!(c in INVIS)) return c;
      counts[c] = (counts[c] || 0) + 1;
      return o.sp && /[     　]/.test(c) ? ' ' : '';
    }).join('');
    const found = Object.entries(counts).map(([c, n]) => `${n} × ${INVIS[c]} (U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`);
    return { out, note: found.length ? 'Removed: ' + found.join(', ') : 'No invisible characters found' };
  } });

T({ name: 'Smart Quotes Converter', desc: 'Switch between “curly” and "straight" quotes', icon: 'text', pop: 70, sample: 'He said, "It\'s the \'best\' day" -- and left...', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Convert to', type: 'select', value: 'smart', options: [['smart', 'Curly quotes and dashes'], ['straight', 'Straight quotes (plain ASCII)']] }],
  run(s, o) {
    if (o.m === 'straight') return s.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"').replace(/—/g, '--').replace(/–/g, '-').replace(/…/g, '...').replace(/ /g, ' ');
    return s.replace(/(^|[\s(\[{<—–-])"/g, '$1“').replace(/"/g, '”')
      .replace(/(^|[\s(\[{<—–-])'/g, '$1‘').replace(/'/g, '’')
      .replace(/---/g, '—').replace(/--/g, '—').replace(/ - /g, ' – ').replace(/\.\.\./g, '…');
  } });

T({ name: 'Tabs to Spaces', desc: 'Convert tabs to spaces or leading spaces to tabs', icon: 'text', pop: 80, sample: '\tindented\n\t\ttwice\n    four spaces', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Direction', type: 'select', value: 'ts', options: [['ts', 'Tabs → spaces'], ['st', 'Spaces → tabs (indentation)']] }, { id: 'w', label: 'Tab width', type: 'number', value: 4, min: 1, max: 16 }],
  run(s, o) {
    const w = Math.max(1, o.w);
    if (o.m === 'ts') return U.perLine(s, l => { let col = 0, r = ''; for (const c of l) { if (c === '\t') { const n = w - (col % w); r += ' '.repeat(n); col += n; } else { r += c; col++; } } return r; });
    return U.perLine(s, l => l.replace(/^[ \t]+/, ind => { const cols = [...ind].reduce((c, ch) => ch === '\t' ? c + w - (c % w) : c + 1, 0); return '\t'.repeat(Math.floor(cols / w)) + ' '.repeat(cols % w); }));
  } });

/* ---------- line tools ---------- */
T({ name: 'Find and Replace', desc: 'Replace text, with optional regex, case and whole-word', icon: 'regex', pop: 6, sample: 'I like cats. Cats are great. My cat is called Cat.', tags: ['TEXT'],
  options: [{ id: 'f', label: 'Find', type: 'text', value: 'cat', width: 180 }, { id: 'r', label: 'Replace with', type: 'text', value: 'dog', width: 180 }, { id: 're', label: 'Regex', type: 'check' }, { id: 'cs', label: 'Match case', type: 'check' }, { id: 'ww', label: 'Whole words', type: 'check' }],
  run(s, o) {
    if (!o.f) return { out: s, note: 'Type something to find' };
    let src = o.re ? o.f : o.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (o.ww) src = `(?<![\\p{L}\\p{N}_])(?:${src})(?![\\p{L}\\p{N}_])`;
    let re; try { re = new RegExp(src, 'gu' + (o.cs ? '' : 'i')); } catch (e) { throw new Error('Invalid regex: ' + e.message); }
    let n = 0;
    const out = s.replace(re, (...a) => { n++; if (!o.re) return o.r; const m = a[0], groups = a.slice(1, -2); return o.r.replace(/\$(\d+|&|\$)/g, (x, g) => g === '&' ? m : g === '$' ? '$' : (groups[+g - 1] ?? '')).replace(/\\n/g, '\n').replace(/\\t/g, '\t'); });
    return { out, note: `${n} replacement${n === 1 ? '' : 's'}` };
  } });

T({ name: 'Filter Lines', desc: 'Keep or remove lines that contain a word or pattern', icon: 'regex', pop: 22, sample: 'ERROR disk full\nINFO started\nWARN slow\nERROR timeout\nINFO done', tags: ['TEXT'],
  options: [{ id: 'q', label: 'Text or pattern', type: 'text', value: 'ERROR', width: 180 }, { id: 'm', label: 'Lines that', type: 'select', value: 'keep', options: [['keep', 'Contain it (keep)'], ['drop', 'Contain it (remove)'], ['starts', 'Start with it'], ['ends', 'End with it']] }, { id: 're', label: 'Regex', type: 'check' }, { id: 'cs', label: 'Match case', type: 'check' }],
  run(s, o) {
    const l = s.split(/\r?\n/);
    if (!o.q) return { out: s, note: `${l.length} lines` };
    let src = o.re ? o.q : o.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (o.m === 'starts') src = '^(?:' + src + ')'; if (o.m === 'ends') src = '(?:' + src + ')$';
    let re; try { re = new RegExp(src, o.cs ? 'u' : 'iu'); } catch (e) { throw new Error('Invalid regex: ' + e.message); }
    const k = l.filter(x => o.m === 'drop' ? !re.test(x) : re.test(x));
    return { out: k.join('\n'), note: `${k.length} of ${l.length} lines` };
  } });

T({ name: 'Add Line Numbers', desc: 'Number each line with your own format', icon: 'text', pop: 28, sample: 'first line\nsecond line\n\nfourth line', tags: ['TEXT'],
  options: [{ id: 'start', label: 'Start at', type: 'number', value: 1 }, { id: 'fmt', label: 'Format', type: 'select', value: '{n}. ', options: [['{n}. ', '1. '], ['{n}) ', '1) '], ['{n}: ', '1: '], ['{n}\t', '1<tab>'], ['[{n}] ', '[1] '], ['{n} | ', '1 | ']] }, { id: 'pad', label: 'Pad with zeros', type: 'check' }, { id: 'skip', label: 'Skip empty lines', type: 'check' }],
  run(s, o) {
    const l = s.split(/\r?\n/); let n = o.start;
    const width = String(o.start + l.length - 1).length;
    return l.map(x => (o.skip && !x.trim()) ? x : o.fmt.replace('{n}', o.pad ? String(n++).padStart(width, '0') : n++) + x).join('\n');
  } });

T({ name: 'Remove Line Numbers', desc: 'Strip leading numbers like “1.”, “2)” or “03:”', icon: 'eraser', pop: 75, sample: '1. first\n2) second\n03: third\n[4] fourth', tags: ['TEXT'],
  run: s => U.perLine(s, l => l.replace(/^\s*(?:\[\d+\]|\(\d+\)|\d+[.):|\-]?)[ \t]*(?:\|\s*)?/, '')) });

T({ name: 'Add Prefix and Suffix', desc: 'Add text to the start and end of every line', icon: 'text', pop: 32, sample: 'apple\nbanana\ncherry', tags: ['TEXT'],
  options: [{ id: 'p', label: 'Prefix', type: 'text', value: '"', width: 120 }, { id: 'x', label: 'Suffix', type: 'text', value: '",', width: 120 }, { id: 'skip', label: 'Skip empty lines', type: 'check', value: true }],
  run: (s, o) => U.perLine(s, l => o.skip && !l.trim() ? l : o.p + l + o.x) });

T({ name: 'Join Lines', desc: 'Combine lines into one with a separator of your choice', icon: 'text', pop: 26, sample: 'red\ngreen\nblue', tags: ['TEXT'],
  options: [{ id: 'sep', label: 'Separator', type: 'text', value: ', ', width: 90 }, { id: 'wrap', label: 'Wrap each in', type: 'select', value: '', options: [['', 'Nothing'], ['"', '"double"'], ["'", "'single'"], ['`', '`backtick`']] }, { id: 'trim', label: 'Trim and skip empty', type: 'check', value: true }],
  run(s, o) { let l = s.split(/\r?\n/); if (o.trim) l = l.map(x => x.trim()).filter(Boolean); return l.map(x => o.wrap + x + o.wrap).join(o.sep.replace(/\\n/g, '\n').replace(/\\t/g, '\t')); } });

T({ name: 'Split Text', desc: 'Split text into lines at commas, spaces or any separator', icon: 'text', pop: 27, sample: 'red, green, blue, yellow', tags: ['TEXT'],
  options: [{ id: 'sep', label: 'Split at', type: 'select', value: ',', options: [[',', 'Comma'], [';', 'Semicolon'], ['|', 'Pipe'], ['\\t', 'Tab'], ['space', 'Spaces'], ['sentence', 'Sentences'], ['chars', 'Every N characters'], ['custom', 'Custom']] }, { id: 'c', label: 'Custom / N', type: 'text', value: '10', width: 80 }, { id: 'trim', label: 'Trim pieces', type: 'check', value: true }],
  run(s, o) {
    let p;
    if (o.sep === 'space') p = s.split(/\s+/);
    else if (o.sep === 'sentence') p = sentences(s);
    else if (o.sep === 'chars') { const n = Math.max(1, parseInt(o.c) || 10), a = [...s.replace(/\r?\n/g, ' ')]; p = []; for (let i = 0; i < a.length; i += n) p.push(a.slice(i, i + n).join('')); }
    else p = s.split(o.sep === 'custom' ? o.c.replace(/\\n/g, '\n').replace(/\\t/g, '\t') || ',' : o.sep === '\\t' ? '\t' : o.sep);
    if (o.trim && o.sep !== 'chars') p = p.map(x => x.trim()).filter(Boolean);
    return { out: p.join('\n'), note: `${p.length} pieces` };
  } });

T({ name: 'Column Extractor', desc: 'Pull specific columns out of delimited text', icon: 'table', pop: 50, sample: 'name,age,city\nAda,36,London\nLinus,28,Helsinki', tags: ['TEXT', 'CSV'],
  options: [{ id: 'd', label: 'Delimiter', type: 'select', value: 'auto', options: [['auto', 'Auto-detect'], [',', 'Comma'], ['\t', 'Tab'], [';', 'Semicolon'], ['|', 'Pipe'], ['space', 'Whitespace']] }, { id: 'cols', label: 'Columns (e.g. 1,3 or 2-4)', type: 'text', value: '1,3', width: 120 }, { id: 'od', label: 'Output delimiter', type: 'text', value: ',', width: 60 }],
  run(s, o) {
    const want = []; o.cols.split(',').forEach(p => { const m = p.trim().match(/^(\d+)(?:-(\d+))?$/); if (m) { const a = +m[1], b = +(m[2] || m[1]); for (let i = a; i <= b; i++) want.push(i - 1); } });
    if (!want.length) throw new Error('List column numbers like 1,3 or 2-4');
    const rows = o.d === 'space' ? s.split(/\r?\n/).filter(l => l.trim()).map(l => l.trim().split(/\s+/)) : U.csv(s, o.d === 'auto' ? undefined : o.d);
    return rows.map(r => want.map(i => r[i] ?? '').join(o.od.replace(/\\t/g, '\t'))).join('\n');
  } });

T({ name: 'Text Repeater', desc: 'Repeat text any number of times', icon: 'text', pop: 38, sample: 'Hello! ', tags: ['TEXT'],
  options: [{ id: 'n', label: 'Times', type: 'number', value: 5, min: 1, max: 100000 }, { id: 'sep', label: 'Separator', type: 'select', value: 'nl', options: [['nl', 'New line'], ['none', 'None'], ['sp', 'Space'], ['comma', 'Comma']] }],
  run(s, o) {
    const n = Math.min(Math.max(1, o.n | 0), 100000);
    if (s.length * n > 5e6) throw new Error('That would be over 5 million characters. Use a smaller count.');
    return Array(n).fill(s).join({ nl: '\n', none: '', sp: ' ', comma: ', ' }[o.sep]);
  } });

T({ name: 'Word Wrap', desc: 'Wrap long lines at a fixed width', icon: 'text', pop: 55, sample: 'This is a long line of text that should be wrapped neatly so that no line is longer than the width you choose here.', tags: ['TEXT'],
  options: [{ id: 'w', label: 'Width', type: 'number', value: 40, min: 5 }, { id: 'brk', label: 'Break long words', type: 'check' }, { id: 'ind', label: 'Prefix each line', type: 'text', value: '', width: 70 }],
  run(s, o) {
    const W = Math.max(5, o.w);
    return s.split(/\r?\n/).map(par => {
      if (!par.trim()) return par;
      const out = []; let line = '';
      for (let word of par.split(/\s+/).filter(Boolean)) {
        while (o.brk && word.length > W) { if (line) { out.push(line); line = ''; } out.push(word.slice(0, W)); word = word.slice(W); }
        if (!line) line = word; else if ((line + ' ' + word).length <= W) line += ' ' + word; else { out.push(line); line = word; }
      }
      if (line) out.push(line);
      return out.map(l => o.ind + l).join('\n');
    }).join('\n');
  } });

T({ name: 'Text Truncator', desc: 'Shorten text to a length without cutting words', icon: 'text', pop: 65, sample: 'The quick brown fox jumps over the lazy dog and keeps running far away.', tags: ['TEXT'],
  options: [{ id: 'n', label: 'Max length', type: 'number', value: 40, min: 1 }, { id: 'unit', label: 'Count', type: 'select', value: 'chars', options: [['chars', 'Characters'], ['words', 'Words']] }, { id: 'ell', label: 'Ending', type: 'text', value: '…', width: 60 }, { id: 'wb', label: 'Keep whole words', type: 'check', value: true }, { id: 'per', label: 'Each line separately', type: 'check' }],
  run(s, o) {
    const cut = t => {
      if (o.unit === 'words') { const w = t.split(/\s+/).filter(Boolean); return w.length <= o.n ? t : w.slice(0, o.n).join(' ') + o.ell; }
      const a = [...t]; if (a.length <= o.n) return t;
      const room = Math.max(0, o.n - [...o.ell].length);
      let r = a.slice(0, room).join('');
      if (o.wb && a[room] && /\S/.test(a[room])) { const i = r.search(/\s\S*$/); if (i > 0) r = r.slice(0, i); }
      return r.replace(/[\s,.;:]+$/, '') + o.ell;
    };
    return o.per ? U.perLine(s, cut) : cut(s);
  } });

T({ name: 'List Formatter', desc: 'Turn lines into bullets, numbers, a sentence or HTML', icon: 'text', pop: 33, sample: 'apples\nbananas\ncherries', tags: ['TEXT'],
  options: [{ id: 'f', label: 'Format', type: 'select', value: 'bullet', options: [['bullet', '• Bullets'], ['dash', '- Dashes'], ['num', '1. Numbers'], ['alpha', 'a. Letters'], ['roman', 'i. Roman numerals'], ['check', '- [ ] Checklist'], ['sentence', 'a, b and c'], ['oxford', 'a, b, and c'], ['comma', 'a, b, c'], ['json', 'JSON array'], ['ul', 'HTML <ul>'], ['ol', 'HTML <ol>']] }],
  run(s, o) {
    const l = s.split(/\r?\n/).map(x => x.replace(/^\s*(?:[-*•]\s+|\d+[.)]\s+|[a-z][.)]\s+)/i, '').trim()).filter(Boolean);
    const alpha = i => { let r = ''; i++; while (i > 0) { i--; r = String.fromCharCode(97 + i % 26) + r; i = Math.floor(i / 26); } return r; };
    switch (o.f) {
      case 'bullet': return l.map(x => '• ' + x).join('\n');
      case 'dash': return l.map(x => '- ' + x).join('\n');
      case 'num': return l.map((x, i) => `${i + 1}. ${x}`).join('\n');
      case 'alpha': return l.map((x, i) => `${alpha(i)}. ${x}`).join('\n');
      case 'roman': return l.map((x, i) => `${toRoman(i + 1).toLowerCase()}. ${x}`).join('\n');
      case 'check': return l.map(x => '- [ ] ' + x).join('\n');
      case 'sentence': return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
      case 'oxford': return l.length < 3 ? l.join(' and ') : l.slice(0, -1).join(', ') + ', and ' + l[l.length - 1];
      case 'comma': return l.join(', ');
      case 'json': return JSON.stringify(l, null, 2);
      case 'ul': case 'ol': return `<${o.f}>\n${l.map(x => `  <li>${U.esc(x)}</li>`).join('\n')}\n</${o.f}>`;
    }
  } });

T({ name: 'Random Line Picker', desc: 'Pick random lines or names from a list', icon: 'dice', pop: 42, sample: 'Alice\nBob\nCharlie\nDiana\nEthan\nFatima', tags: ['TEXT'], rerun: 'Pick again',
  options: [{ id: 'n', label: 'How many', type: 'number', value: 1, min: 1 }, { id: 'uniq', label: 'No repeats', type: 'check', value: true }],
  run(s, o) {
    const l = s.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (!l.length) return { out: '', note: 'Add one item per line' };
    const n = Math.max(1, o.n | 0), out = [];
    if (o.uniq) { const a = l.slice(); for (let i = 0; i < Math.min(n, a.length); i++) { const j = i + U.randInt(a.length - i); [a[i], a[j]] = [a[j], a[i]]; out.push(a[i]); } }
    else for (let i = 0; i < n; i++) out.push(U.pick(l));
    return { out: out.join('\n'), note: `Picked ${out.length} of ${l.length}` + (o.uniq && n > l.length ? ' (list is shorter than the count)' : '') };
  } });

/* ---------- extractors ---------- */
const extractor = (name, desc, re, sample, norm = x => x, pop = 50) => T({ name, desc, icon: 'regex', pop, sample, file: true, tags: ['TEXT'],
  options: [{ id: 'uniq', label: 'Remove duplicates', type: 'check', value: true }, { id: 'sort', label: 'Sort', type: 'check' }, { id: 'sep', label: 'Output', type: 'select', value: 'nl', options: [['nl', 'One per line'], ['comma', 'Comma separated']] }],
  run(s, o) {
    let m = (s.match(re) || []).map(norm).filter(Boolean);
    if (o.uniq) m = [...new Set(m)];
    if (o.sort) m.sort(coll.compare);
    return { out: m.join(o.sep === 'nl' ? '\n' : ', '), note: `${m.length} found` };
  } });
extractor('Extract Emails', 'Find every email address in a block of text', /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, 'Contact ada@example.com or sales@shop.co.uk.\nDuplicate: ada@example.com, invalid: bob@ and @x.com', x => x.replace(/\.$/, ''), 15);
extractor('Extract URLs', 'Pull all links out of text or HTML', /\bhttps?:\/\/[^\s<>"'`)\]]+|\bwww\.[^\s<>"'`)\]]+/gi, 'Visit https://example.com/page?x=1 and www.test.org.\n<a href="https://site.io/a">link</a>', x => x.replace(/[.,;:!?]+$/, ''), 16);
extractor('Extract Numbers', 'Find all numbers, including decimals and negatives', /-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/g, 'Order 1,250 units at $3.99 each; temperature -4.5°C on day 12.', x => x, 48);
extractor('Extract Phone Numbers', 'Find phone numbers in many common formats', /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{1,4}\)[\s.-]?)?\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g, 'Call +1 (555) 123-4567 or 020 7946 0958.\nOffice: +91 98765 43210, fax 555.987.6543', x => x.trim(), 49);
extractor('Extract Hashtags and Mentions', 'List all #hashtags and @mentions in text', /(?:^|[^\p{L}\p{N}_])([#@][\p{L}\p{N}_]+)/gu, 'Loving the #sunset with @maria and @jo_dev! #travel #Sunset', x => x.replace(/^[^#@]+/, ''), 52);

/* ---------- fun & styling ---------- */
const FLIP = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', A: '∀', B: 'ᗺ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ', K: 'ꓘ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z', 1: 'Ɩ', 2: 'ᄅ', 3: 'Ɛ', 4: 'ㄣ', 5: 'ϛ', 6: '9', 7: 'ㄥ', 8: '8', 9: '6', 0: '0', '.': '˙', ',': "'", "'": ',', '"': '„', '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '&': '⅋', _: '‾', ';': '؛' };
const MIRROR = { a: 'ɒ', b: 'd', c: 'ɔ', d: 'b', e: 'ɘ', f: 'ʇ', g: 'ϱ', h: 'ʜ', j: 'ꞁ', k: 'ʞ', p: 'q', q: 'p', r: 'ɿ', s: 'ꙅ', t: 'ƚ', y: 'ʏ', z: 'ƹ', B: 'ᙠ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'ꟻ', G: 'Ꭾ', J: 'Ⴑ', K: 'ꓘ', L: '⅃', N: 'И', P: 'ꟼ', Q: 'Ọ', R: 'Я', S: 'Ꙅ', Z: 'Ƹ', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '?': '⸮' };
T({ name: 'Upside Down Text', desc: 'Flip text upside down or mirror it', icon: 'text', pop: 44, sample: 'Hello, World!', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Style', type: 'select', value: 'flip', options: [['flip', 'Upside down'], ['mirror', 'Mirrored'], ['flipnorev', 'Upside down, same order']] }],
  run(s, o) {
    if (o.m === 'mirror') return U.perLine(s, l => [...l].reverse().map(c => MIRROR[c] || c).join(''));
    const f = [...s].map(c => FLIP[c] || c);
    return o.m === 'flip' ? f.reverse().join('') : f.join('');
  } });

const mathAlpha = (U0, L0, D0, ex = {}) => c => {
  if (ex[c]) return ex[c];
  const k = c.charCodeAt(0);
  if (k >= 65 && k <= 90 && U0) return String.fromCodePoint(U0 + k - 65);
  if (k >= 97 && k <= 122 && L0) return String.fromCodePoint(L0 + k - 97);
  if (k >= 48 && k <= 57 && D0) return String.fromCodePoint(D0 + k - 48);
  return c;
};
const SMALLCAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ';
const FONTS = [
  ['Bold', mathAlpha(0x1D400, 0x1D41A, 0x1D7CE)],
  ['Italic', mathAlpha(0x1D434, 0x1D44E, 0, { h: 'ℎ' })],
  ['Bold italic', mathAlpha(0x1D468, 0x1D482, 0)],
  ['Script', mathAlpha(0x1D49C, 0x1D4B6, 0, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' })],
  ['Bold script', mathAlpha(0x1D4D0, 0x1D4EA, 0)],
  ['Fraktur', mathAlpha(0x1D504, 0x1D51E, 0, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' })],
  ['Bold fraktur', mathAlpha(0x1D56C, 0x1D586, 0)],
  ['Double-struck', mathAlpha(0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })],
  ['Sans-serif', mathAlpha(0x1D5A0, 0x1D5BA, 0x1D7E2)],
  ['Sans bold', mathAlpha(0x1D5D4, 0x1D5EE, 0x1D7EC)],
  ['Sans italic', mathAlpha(0x1D608, 0x1D622, 0)],
  ['Sans bold italic', mathAlpha(0x1D63C, 0x1D656, 0)],
  ['Monospace', mathAlpha(0x1D670, 0x1D68A, 0x1D7F6)],
  ['Circled', c => /[A-Z]/.test(c) ? String.fromCodePoint(0x24B6 + c.charCodeAt(0) - 65) : /[a-z]/.test(c) ? String.fromCodePoint(0x24D0 + c.charCodeAt(0) - 97) : c === '0' ? '⓪' : /[1-9]/.test(c) ? String.fromCodePoint(0x2460 + +c - 1) : c],
  ['Negative circled', c => /[a-z]/i.test(c) ? String.fromCodePoint(0x1F150 + c.toUpperCase().charCodeAt(0) - 65) : c],
  ['Squared', c => /[a-z]/i.test(c) ? String.fromCodePoint(0x1F130 + c.toUpperCase().charCodeAt(0) - 65) : c],
  ['Negative squared', c => /[a-z]/i.test(c) ? String.fromCodePoint(0x1F170 + c.toUpperCase().charCodeAt(0) - 65) : c],
  ['Fullwidth', c => c === ' ' ? '　' : c.charCodeAt(0) >= 0x21 && c.charCodeAt(0) <= 0x7e ? String.fromCharCode(c.charCodeAt(0) + 0xFEE0) : c],
  ['Small caps', c => /[a-z]/i.test(c) ? SMALLCAPS[c.toLowerCase().charCodeAt(0) - 97] : c],
  ['Strikethrough', c => c === '\n' ? c : c + '̶'],
  ['Underline', c => c === '\n' ? c : c + '̲'],
  ['Slashed', c => c === '\n' ? c : c + '̸'],
];
T({ name: 'Fancy Text Generator', desc: 'Bold, italic, script and other Unicode text styles to copy', icon: 'case', pop: 7, html: true, sample: 'Fancy Text 123', tags: ['TEXT'],
  run(s) {
    const t = s || 'Fancy Text';
    return { html: '<div class="note" style="margin:0 0 8px">Click any style to copy it. These are Unicode characters, so they work in bios, posts and names.</div>' + U.kv(FONTS.map(([n, f]) => { const v = [...t].map(f).join(''); return [n, v]; })) };
  } });

T({ name: 'Strikethrough Text', desc: 'S̶t̶r̶i̶k̶e̶, u̲n̲d̲e̲r̲l̲i̲n̲e̲ or o̅v̅e̅r̅l̅i̅n̅e̅ any text', icon: 'case', pop: 46, sample: 'cross this out', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Style', type: 'select', value: '̶', options: [['̶', 'Strikethrough'], ['̵', 'Short strike'], ['̲', 'Underline'], ['̳', 'Double underline'], ['̅', 'Overline'], ['̸', 'Slash through'], ['̴', 'Tilde through'], ['⃥', 'Backslash through']] }, { id: 'sp', label: 'Include spaces', type: 'check', value: true }],
  run: (s, o) => [...s.normalize('NFC')].map(c => c === '\n' || (!o.sp && c === ' ') ? c : c + o.m).join('') });

const ZUP = '̍̎̄̅̿̑̆̐͒͗͑̇̈̊͂̓̈́͊͋͌̃̂̌͐̀́̋̏̒̓̔̽̉ͣͤͥͦͧͨͩͪͫͬͭͮͯ̾͛͆̚', ZMID = '̴̵̶̷̸̡̢̧̨̛̖̗̘̙̜̝̞̟̠̣̤̥̦̩̪̫̬̭̮̯̰̱̲̳̹̺̻̼͇͈͉͍͎͓͚', ZDN = '̖̗̘̙̜̝̞̟̠̤̥̦̩̪̫̬̭̮̯̰̱̲̳̹̺̻̼͇͈͉͍͎͓͔͕͖͙͚̣ͅ';
T({ name: 'Zalgo Text', desc: 'Make glitchy “cursed” text with stacked marks', icon: 'case', pop: 58, sample: 'he comes', tags: ['TEXT'], rerun: 'Regenerate',
  options: [{ id: 'n', label: 'Intensity', type: 'select', value: '6', options: [['2', 'Mild'], ['6', 'Medium'], ['14', 'Heavy']] }, { id: 'up', label: 'Up', type: 'check', value: true }, { id: 'mid', label: 'Middle', type: 'check', value: true }, { id: 'dn', label: 'Down', type: 'check', value: true }],
  run(s, o) {
    const n = +o.n, a = [...ZUP], b = [...ZMID], d = [...ZDN];
    const add = (set, k) => { let r = ''; for (let i = 0; i < k; i++) r += U.pick(set); return r; };
    return [...s].map(c => /\s/.test(c) ? c : c + (o.up ? add(a, U.randInt(n) + 1) : '') + (o.mid ? add(b, U.randInt(Math.ceil(n / 3)) ) : '') + (o.dn ? add(d, U.randInt(n) + 1) : '')).join('');
  } });

T({ name: 'Emoji Remover', desc: 'Strip emojis from text, or extract only the emojis', icon: 'eraser', pop: 54, sample: 'Great job 🎉🔥! See you tomorrow 👋🏽 🇬🇧 ❤️', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Mode', type: 'select', value: 'rm', options: [['rm', 'Remove emojis'], ['only', 'Keep only emojis']] }],
  run(s, o) {
    const re = /(?:\p{RI}\p{RI}|[#*0-9]️?⃣|\p{Extended_Pictographic}(?:️|[\u{1F3FB}-\u{1F3FF}])?(?:‍\p{Extended_Pictographic}(?:️|[\u{1F3FB}-\u{1F3FF}])?)*)/gu;
    const found = s.match(re) || [];
    if (o.m === 'only') return { out: found.join(' '), note: `${found.length} emojis` };
    return { out: s.replace(re, '').replace(/[️‍]/g, '').replace(/ {2,}/g, ' ').replace(/ +([!?.,])/g, '$1').trim(), note: `${found.length} emojis removed` };
  } });

T({ name: 'Caesar Cipher', desc: 'Shift letters by any amount, or try all 25 shifts', icon: 'lock', pop: 62, sample: 'Meet me at the old bridge', tags: ['TEXT'],
  options: [{ id: 'k', label: 'Shift', type: 'number', value: 3, min: -25, max: 25 }, { id: 'dec', label: 'Decode', type: 'check' }, { id: 'all', label: 'Show all shifts', type: 'check' }],
  run(s, o) {
    const sh = (t, k) => t.replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + k % 26 + 26) % 26 + b); });
    if (o.all) return Array.from({ length: 25 }, (_, i) => `${String(i + 1).padStart(2)}: ${sh(s, -(i + 1))}`).join('\n');
    return sh(s, o.dec ? -o.k : o.k);
  } });

const NATO = { A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu', 0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Niner', '.': 'Stop', '-': 'Dash' };
T({ name: 'NATO Phonetic Alphabet', desc: 'Spell text as Alfa Bravo Charlie, or decode it back', icon: 'text', pop: 47, sample: 'AB12 XYZ', tags: ['TEXT'],
  options: [{ id: 'm', label: 'Direction', type: 'select', value: 'to', options: [['to', 'Text → NATO'], ['from', 'NATO → text']] }],
  run(s, o) {
    if (o.m === 'to') return U.perLine(s, l => [...l.toUpperCase()].map(c => c === ' ' ? '/' : NATO[c] || c).join(' '));
    const rev = {}; Object.entries(NATO).forEach(([k, v]) => rev[v.toLowerCase()] = k); rev.alpha = 'A'; rev.juliet = 'J'; rev.nine = '9'; rev.xray = 'X';
    return U.perLine(s, l => l.split(/\s+/).filter(Boolean).map(w => w === '/' ? ' ' : rev[w.toLowerCase().replace(/[^a-z-]/g, '')] ?? `[${w}]`).join(''));
  } });

T({ name: 'Pig Latin Translator', desc: 'Translate English into Pig Latin', icon: 'text', pop: 85, sample: 'Hello there, smart friends!', tags: ['TEXT'],
  run: s => s.replace(/[a-z]+(?:'[a-z]+)?/gi, w => {
    const lower = w.toLowerCase(), m = lower.match(/^(qu|[^aeiou]+(?=y)|[^aeiouy]+)?(.*)$/);
    let r = !m[1] ? lower + 'way' : m[2] ? m[2] + m[1] + 'ay' : lower + 'ay';
    if (w === w.toUpperCase() && w.length > 1) return r.toUpperCase();
    if (w[0] === w[0].toUpperCase()) return r[0].toUpperCase() + r.slice(1);
    return r;
  }) });

T({ name: 'Palindrome Checker', desc: 'Check if text reads the same backwards', icon: 'text', pop: 72, html: true, sample: 'A man, a plan, a canal: Panama', tags: ['TEXT'],
  run(s) {
    const lines = s.split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return { html: '<div class="note">Enter a word or phrase (one per line).</div>' };
    const norm = l => [...l.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')].filter(c => /[\p{L}\p{N}]/u.test(c)).join('');
    return { html: U.kv(lines.map(l => { const n = norm(l); const ok = n.length > 0 && n === [...n].reverse().join(''); return [l.slice(0, 60), `<span class="badge" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? 'PALINDROME' : 'NOT A PALINDROME'}</span> <span style="color:var(--ink-3)">${U.esc(n)}</span>`, true]; })) };
  } });

T({ name: 'Anagram Checker', desc: 'Check whether phrases use exactly the same letters', icon: 'text', pop: 78, html: true, sample: 'Listen\nSilent\nEnlist\nGoogle', tags: ['TEXT'], placeholder: 'One word or phrase per line; each is compared with the first',
  run(s) {
    const l = s.split(/\r?\n/).filter(x => x.trim());
    if (l.length < 2) return { html: '<div class="note">Enter at least two lines. Each line is compared with the first.</div>' };
    const key = x => [...x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')].filter(c => /[\p{L}\p{N}]/u.test(c)).sort().join('');
    const k0 = key(l[0]);
    return { html: U.kv(l.slice(1).map(x => { const ok = key(x) === k0 && k0; return [`${l[0]} ↔ ${x}`.slice(0, 60), `<span class="badge" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? 'ANAGRAM' : 'NOT AN ANAGRAM'}</span>`, true]; })) };
  } });

/* ---------- numbers in words ---------- */
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
function intWords(digits, uk) {
  digits = digits.replace(/^0+(?=\d)/, '');
  if (digits === '0') return 'zero';
  if (digits.length > SCALES.length * 3) throw new Error('Number too large (max 36 digits)');
  const groups = []; for (let i = digits.length; i > 0; i -= 3) groups.unshift(+digits.slice(Math.max(0, i - 3), i));
  const two = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  const three = (n, last) => { const h = Math.floor(n / 100), r = n % 100; const parts = []; if (h) parts.push(ONES[h] + ' hundred'); if (r) parts.push((h && uk ? 'and ' : (uk && last && !h && groups.length > 1 ? 'and ' : '')) + two(r)); return parts.join(' '); };
  const out = [];
  groups.forEach((g, i) => { if (!g) return; const sc = SCALES[groups.length - 1 - i]; out.push(three(g, i === groups.length - 1) + (sc ? ' ' + sc : '')); });
  return out.join(' ');
}
function ordinalize(w) {
  const IRR = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
  return w.replace(/([a-z]+)$/, last => IRR[last] || (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th'));
}
function numberWords(input, o) {
  const s = input.trim().replace(/[, _]/g, '');
  const m = s.match(/^([-+])?(\d*)(?:\.(\d+))?$/);
  if (!m || (!m[2] && !m[3])) throw new Error(`“${input.trim()}” is not a number`);
  const neg = m[1] === '-', int = m[2] || '0', frac = m[3] || '';
  let r;
  if (o.mode === 'currency') {
    let cents = Math.round(parseFloat('0.' + (frac || '0')) * 100), dollars = BigInt(int);
    if (cents === 100) { cents = 0; dollars += 1n; }
    const [major, minor] = { USD: ['dollar', 'cent'], EUR: ['euro', 'cent'], GBP: ['pound', 'penny'], INR: ['rupee', 'paisa'], NONE: ['', ''] }[o.cur];
    const plural = (w, n) => !w ? '' : n === 1 ? w : w === 'penny' ? 'pence' : w === 'paisa' ? 'paise' : w + 's';
    r = intWords(dollars.toString(), o.uk) + (major ? ' ' + plural(major, dollars === 1n ? 1 : 2) : '');
    if (cents) r += ' and ' + intWords(String(cents), o.uk) + (minor ? ' ' + plural(minor, cents) : '');
    else if (o.cheque) r += ' only';
  } else if (o.mode === 'cheque') {
    const cents = Math.round(parseFloat('0.' + (frac || '0')) * 100);
    r = intWords(int, o.uk) + ' and ' + String(cents).padStart(2, '0') + '/100';
  } else {
    r = intWords(int, o.uk);
    if (o.mode === 'ordinal') { if (frac) throw new Error('Ordinals need a whole number'); r = ordinalize(r); }
    else if (frac) r += ' point ' + [...frac].map(d => ONES[+d]).join(' ');
  }
  if (neg) r = 'minus ' + r;
  return o.case === 'upper' ? r.toUpperCase() : o.case === 'title' ? r.replace(/(^|[\s-])([a-z])/g, (x, a, b) => a + b.toUpperCase()).replace(/ And /g, ' and ') : o.case === 'sentence' ? r[0].toUpperCase() + r.slice(1) : r;
}
T({ name: 'Number to Words', desc: 'Spell out numbers, money amounts, cheques and ordinals', icon: 'text', pop: 10, sample: '1234567.89\n42\n-17\n1000000000', tags: ['TEXT'],
  options: [{ id: 'mode', label: 'Style', type: 'select', value: 'plain', options: [['plain', 'Number (one point five)'], ['currency', 'Money amount'], ['cheque', 'Cheque (and 89/100)'], ['ordinal', 'Ordinal (forty-second)']] },
    { id: 'cur', label: 'Currency', type: 'select', value: 'USD', options: [['USD', 'Dollars'], ['EUR', 'Euros'], ['GBP', 'Pounds'], ['INR', 'Rupees'], ['NONE', 'No unit']] },
    { id: 'case', label: 'Case', type: 'select', value: 'lower', options: [['lower', 'lowercase'], ['sentence', 'Sentence case'], ['title', 'Title Case'], ['upper', 'UPPERCASE']] },
    { id: 'uk', label: 'British “and” (one hundred and one)', type: 'check' }, { id: 'cheque', label: 'Add “only” to whole amounts', type: 'check' }],
  run: (s, o) => s.split(/\r?\n/).map(l => l.trim() ? numberWords(l, o) : '').join('\n') });

const W2N = {}; ONES.forEach((w, i) => W2N[w] = i); TENS.forEach((w, i) => { if (w) W2N[w] = i * 10; });
const ORD = { first: 'one', second: 'two', third: 'three', fifth: 'five', eighth: 'eight', ninth: 'nine', twelfth: 'twelve' };
function wordsToNumber(s) {
  let t = s.toLowerCase().replace(/[,]/g, ' ').replace(/-/g, ' ').trim().split(/\s+/).filter(w => w && w !== 'and');
  if (!t.length) return '';
  let neg = false; if (t[0] === 'minus' || t[0] === 'negative') { neg = true; t.shift(); }
  t = t.map(w => ORD[w] || (w.endsWith('ieth') ? w.slice(0, -4) + 'y' : w.endsWith('th') && !W2N[w] && (W2N[w.slice(0, -2)] != null || w.slice(0, -2) === 'hundred' || SCALES.includes(w.slice(0, -2))) ? w.slice(0, -2) : w));
  let total = 0n, cur = 0n, i = 0, frac = '';
  for (; i < t.length; i++) {
    const w = t[i];
    if (w === 'point') { frac = t.slice(i + 1).map(d => { if (W2N[d] == null || W2N[d] > 9) throw new Error(`After “point” use single digits, not “${d}”`); return W2N[d]; }).join(''); break; }
    if (w === 'a' || w === 'an') { cur += 1n; continue; }
    if (W2N[w] != null) cur += BigInt(W2N[w]);
    else if (w === 'hundred') cur = (cur || 1n) * 100n;
    else if (SCALES.includes(w) && w) { const p = 10n ** BigInt(SCALES.indexOf(w) * 3); total += (cur || 1n) * p; cur = 0n; }
    else if (/^\d+$/.test(w)) cur += BigInt(w);
    else throw new Error(`Unknown word “${w}”`);
  }
  return (neg ? '-' : '') + (total + cur).toString() + (frac ? '.' + frac : '');
}
T({ name: 'Words to Number', desc: 'Turn “two thousand and five” into 2005', icon: 'text', pop: 64, sample: 'two thousand and five\none million two hundred thousand\nminus forty-two point five\ntwenty-first', tags: ['TEXT'],
  run: s => s.split(/\r?\n/).map(l => l.trim() ? wordsToNumber(l) : '').join('\n') });

function toRoman(n) {
  const M = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let r = ''; for (const [v, s] of M) while (n >= v) { r += s; n -= v; } return r;
}
function fromRoman(s) {
  s = s.toUpperCase();
  if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s) || !s) throw new Error(`“${s}” is not a valid Roman numeral`);
  const V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; let t = 0;
  for (let i = 0; i < s.length; i++) { const a = V[s[i]], b = V[s[i + 1]] || 0; t += a < b ? -a : a; }
  return t;
}
T({ name: 'Roman Numeral Converter', desc: 'Convert numbers to Roman numerals and back', icon: 'text', pop: 24, sample: '2025\n1999\nMMXXIV\nXLII', tags: ['TEXT'],
  run: s => s.split(/\r?\n/).map(l => {
    l = l.trim(); if (!l) return '';
    if (/^\d+$/.test(l)) { const n = +l; if (n < 1 || n > 3999) throw new Error(`${l}: Roman numerals cover 1 to 3999`); return toRoman(n); }
    return String(fromRoman(l));
  }).join('\n') });

/* ---------- generators ---------- */
const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis et commodo pharetra eros bibendum elit nec luctus magna felis sollicitudin mauris integer in mauris eu nibh euismod gravida duis ac tellus et risus vulputate vehicula donec lobortis risus a elit etiam tempor ut ullamcorper ligula eu tempor congue eros est euismod turpis id tincidunt sapien risus a quam maecenas fermentum consequat mi donec fermentum pellentesque malesuada nulla a mi duis sapien sem aliquet nec commodo eget consequat quis neque aliquam faucibus elit ut dictum aliquet felis nisl adipiscing sapien sed malesuada diam lacus eget erat cras mollis scelerisque nunc nullam arcu aliquam consequat curabitur augue lorem dapibus quis laoreet et pretium ac nisi aenean magna nisl mollis quis molestie eu feugiat in orci in hac habitasse platea dictumst'.split(' ');
const LOREM_START = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit';
function loremSentence() {
  const n = U.randRange(6, 15), w = Array.from({ length: n }, () => U.pick(LOREM));
  if (n > 8 && U.randInt(2)) w[U.randRange(3, n - 4)] += ',';
  const s = w.join(' '); return s[0].toUpperCase() + s.slice(1) + '.';
}
const loremPara = () => Array.from({ length: U.randRange(4, 7) }, loremSentence).join(' ');
T({ name: 'Lorem Ipsum Generator', desc: 'Placeholder paragraphs, sentences, words or list items', icon: 'doc', pop: 11, noInput: true, tags: ['TEXT'],
  options: [{ id: 'n', label: 'Amount', type: 'number', value: 3, min: 1, max: 500 }, { id: 'unit', label: 'Of', type: 'select', value: 'p', options: [['p', 'Paragraphs'], ['s', 'Sentences'], ['w', 'Words'], ['li', 'List items']] }, { id: 'start', label: 'Start with “Lorem ipsum…”', type: 'check', value: true }, { id: 'html', label: 'Wrap in HTML tags', type: 'check' }],
  run(_, o) {
    const n = Math.min(Math.max(1, o.n | 0), 500);
    let items;
    if (o.unit === 'w') { const w = Array.from({ length: n }, () => U.pick(LOREM)); if (o.start) w.splice(0, Math.min(n, 5), ...'lorem ipsum dolor sit amet'.split(' ').slice(0, Math.min(n, 5))); const s = w.join(' '); return o.html ? `<p>${s}</p>` : s[0].toUpperCase() + s.slice(1); }
    if (o.unit === 's') items = Array.from({ length: n }, loremSentence);
    else if (o.unit === 'li') items = Array.from({ length: n }, () => loremSentence().replace(/\.$/, ''));
    else items = Array.from({ length: n }, loremPara);
    if (o.start) items[0] = LOREM_START + (o.unit === 'li' ? '' : '. ' + items[0].split('. ').slice(1).join('. ')).replace(/\. $/, '.');
    if (o.unit === 's') return o.html ? `<p>${items.join(' ')}</p>` : items.join(' ');
    if (o.unit === 'li') return o.html ? `<ul>\n${items.map(x => `  <li>${x}</li>`).join('\n')}\n</ul>` : items.map(x => '• ' + x).join('\n');
    return o.html ? items.map(p => `<p>${p}</p>`).join('\n\n') : items.join('\n\n');
  } });

const RWORDS = {
  noun: 'apple river mountain window garden pencil ocean candle forest bridge castle rocket island planet camera guitar dragon anchor lantern meadow harbor compass feather blanket marble violin tunnel desert glacier pepper cookie ladder mirror puzzle jacket orchard falcon thunder whistle helmet canyon pillow tiger rabbit engine wallet saddle cactus pebble crystal parrot coffee button carpet ribbon trumpet magnet tractor shadow kettle cherry walnut beacon spider oyster turtle velvet zipper biscuit cottage dolphin emerald fountain goblet hammock iceberg jungle kitten lemon monkey nectar onion piano quilt rainbow sunset teacup umbrella village wagon yogurt zebra'.split(' '),
  adj: 'brave calm eager fancy gentle happy jolly kind lively proud silly witty bright cozy daring fierce golden humble icy jagged loud mellow noble quiet rapid shiny tiny vast warm young zesty ancient bitter crisp dusty elegant fragile giant hollow ideal lucky misty narrow odd polite rusty sleepy tender urban vivid wild clever bold curious frosty gloomy hasty honest keen lazy magic nimble plain royal smooth sturdy swift tidy upbeat'.split(' '),
  verb: 'run jump swim climb dance sing write read build paint cook drive fly laugh whisper wander explore discover create imagine travel gather shine float bounce glide sparkle juggle knit hike sail skate sketch bake brew carve dig fold grow hum invent listen mend nap open plant quilt race ride roam sew skip sleep stretch surf talk teach throw toss wave'.split(' '),
};
T({ name: 'Random Word Generator', desc: 'Random nouns, adjectives and verbs for games and ideas', icon: 'dice', pop: 34, noInput: true, tags: ['TEXT'],
  options: [{ id: 'n', label: 'How many', type: 'number', value: 10, min: 1, max: 1000 }, { id: 't', label: 'Type', type: 'select', value: 'any', options: [['any', 'Any'], ['noun', 'Nouns'], ['adj', 'Adjectives'], ['verb', 'Verbs'], ['pair', 'Adjective + noun']] }, { id: 'sep', label: 'Separator', type: 'select', value: 'nl', options: [['nl', 'New line'], ['comma', 'Comma'], ['space', 'Space']] }],
  run(_, o) {
    const n = Math.min(Math.max(1, o.n | 0), 1000), all = [...RWORDS.noun, ...RWORDS.adj, ...RWORDS.verb];
    const one = () => o.t === 'pair' ? U.pick(RWORDS.adj) + ' ' + U.pick(RWORDS.noun) : U.pick(o.t === 'any' ? all : RWORDS[o.t]);
    return Array.from({ length: n }, one).join({ nl: '\n', comma: ', ', space: ' ' }[o.sep]);
  } });

/* ---------- markdown ---------- */
const safeUrl = u => /^\s*(javascript|vbscript|data):/i.test(u) && !/^\s*data:image\//i.test(u) ? '#' : u;
function mdInline(s) {
  const codes = [];
  s = U.esc(s).replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+&quot;(.*?)&quot;)?\)/g, (m, a, u, t) => `<img src="${safeUrl(u)}" alt="${a}"${t ? ` title="${t}"` : ''}>`)
    .replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+&quot;(.*?)&quot;)?\)/g, (m, a, u, t) => `<a href="${safeUrl(u)}"${t ? ` title="${t}"` : ''}>${a}</a>`)
    .replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, '<a href="$1">$1</a>')
    .replace(/\*\*(?=\S)(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^\w])__(?=\S)(.+?)__(?!\w)/g, '$1<strong>$2</strong>')
    .replace(/\*(?=\S)(.+?)\*/g, '<em>$1</em>').replace(/(^|[^\w])_(?=\S)(.+?)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)(.+?)~~/g, '<del>$1</del>')
    .replace(/ {2,}\n|\\\n/g, '<br>\n');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[+i]}</code>`);
}
function md(src) {
  const L = src.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n'), out = [];
  const isList = l => /^\s*([*+-]|\d+[.)])\s+/.test(l);
  const isBlockStart = (l, n) => /^\s{0,3}(#{1,6}\s|>|```|~~~)/.test(l) || /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l) || isList(l) || (l.includes('|') && n != null && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(n) && n.includes('-'));
  let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^\s{0,3}(```+|~~~+)\s*([\w+#.-]*)/))) {
      const fence = m[1], body = []; i++;
      while (i < L.length && !L[i].trim().startsWith(fence)) body.push(L[i++]);
      i++;
      out.push(`<pre><code${m[2] ? ` class="language-${U.esc(m[2])}"` : ''}>${U.esc(body.join('\n'))}</code></pre>`); continue;
    }
    if ((m = l.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) { const id = TB.slugify(m[2].replace(/[*_`]/g, '')); out.push(`<h${m[1].length} id="${id}">${mdInline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^\s{0,3}>/.test(l)) { const b = []; while (i < L.length && L[i].trim() && (/^\s{0,3}>/.test(L[i]) || !isBlockStart(L[i]))) b.push(L[i++].replace(/^\s{0,3}>\s?/, '')); out.push(`<blockquote>\n${md(b.join('\n'))}\n</blockquote>`); continue; }
    if (l.includes('|') && i + 1 < L.length && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(L[i + 1]) && L[i + 1].includes('-')) {
      const cells = r => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
      const head = cells(l), al = cells(L[i + 1]).map(c => c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : '');
      i += 2; const rows = [];
      while (i < L.length && L[i].includes('|') && L[i].trim()) rows.push(cells(L[i++]));
      const td = (tag, c, j) => `<${tag}${al[j] ? ` style="text-align:${al[j]}"` : ''}>${mdInline(c ?? '')}</${tag}>`;
      out.push(`<table>\n<thead><tr>${head.map((c, j) => td('th', c, j)).join('')}</tr></thead>\n<tbody>\n${rows.map(r => `<tr>${head.map((_, j) => td('td', r[j], j)).join('')}</tr>`).join('\n')}\n</tbody>\n</table>`); continue;
    }
    if (isList(l)) {
      const base = l.match(/^\s*/)[0].length, ordered = /^\s*\d/.test(l), start = ordered ? parseInt(l.trim()) : 1, items = [];
      while (i < L.length) {
        const cur = L[i], ind = cur.match(/^\s*/)[0].length;
        if (isList(cur) && ind <= base + 1) { items.push([cur.replace(/^\s*([*+-]|\d+[.)])\s+/, '')]); i++; continue; }
        if (!cur.trim()) { if (i + 1 < L.length && (L[i + 1].match(/^\s*/)[0].length > base || (isList(L[i + 1]) && L[i + 1].match(/^\s*/)[0].length <= base + 1))) { items[items.length - 1].push(''); i++; continue; } break; }
        if (ind > base) { items[items.length - 1].push(cur.slice(Math.min(ind, base + 2))); i++; continue; }
        if (!isBlockStart(cur)) { items[items.length - 1].push(cur.trim()); i++; continue; }
        break;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}${ordered && start !== 1 ? ` start="${start}"` : ''}>\n` + items.map(it => {
        let first = it[0], task = '';
        const tm = first.match(/^\[([ xX])\]\s+/); if (tm) { task = `<input type="checkbox" disabled${tm[1] !== ' ' ? ' checked' : ''}> `; first = first.slice(tm[0].length); }
        const rest = it.slice(1);
        const inner = rest.some(x => x.trim()) ? md([first, ...rest].join('\n')).replace(/^<p>([\s\S]*?)<\/p>/, '$1') : mdInline(first);
        return `<li>${task}${inner}</li>`;
      }).join('\n') + `\n</${tag}>`); continue;
    }
    if (/^ {4}/.test(l)) { const b = []; while (i < L.length && (/^ {4}/.test(L[i]) || !L[i].trim())) b.push(L[i++].slice(4)); while (b.length && !b[b.length - 1].trim()) b.pop(); out.push(`<pre><code>${U.esc(b.join('\n'))}</code></pre>`); continue; }
    const p = [l]; i++;
    if (i < L.length && /^\s{0,3}(=+|-+)\s*$/.test(L[i])) { out.push(`<h${L[i].includes('=') ? 1 : 2}>${mdInline(l.trim())}</h${L[i].includes('=') ? 1 : 2}>`); i++; continue; }
    while (i < L.length && L[i].trim() && !isBlockStart(L[i], L[i + 1])) p.push(L[i++]);
    out.push(`<p>${mdInline(p.map((x, j) => j < p.length - 1 ? x.replace(/^\s+/, '') : x.trim()).join('\n'))}</p>`);
  }
  return out.join('\n');
}
TB.md = md;
const MD_SAMPLE = `# Project Notes

This is **bold**, this is *italic*, and this is \`inline code\`.
Here is a [link](https://example.com) and ~~old text~~.

## To do
- [x] Write the outline
- [ ] Add examples
  - nested item
1. First
2. Second

> Quotes work too.

| Tool | Status |
|:-----|-------:|
| Parser | done |
| Docs | 80% |

\`\`\`js
console.log("hello");
\`\`\`
---
The end.`;
T({ name: 'Markdown Preview', desc: 'See formatted Markdown as you type, with tables and task lists', icon: 'doc', pop: 13, html: true, sample: MD_SAMPLE, file: true, accept: '.md,.markdown,.txt', tags: ['MARKDOWN'],
  run: s => ({ html: `<div class="md-body">${md(s)}</div>`, copy: md(s) }) });
T({ name: 'Markdown to HTML', desc: 'Convert Markdown into clean HTML code', icon: 'code', pop: 14, sample: MD_SAMPLE, file: true, accept: '.md,.markdown,.txt', filename: 'converted.html', tags: ['MARKDOWN'],
  options: [{ id: 'full', label: 'Full HTML document', type: 'check' }],
  run: (s, o) => o.full ? `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Document</title>\n</head>\n<body>\n${md(s)}\n</body>\n</html>` : md(s) });

function htmlToMd(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (n, ctx) => {
    if (n.nodeType === 3) return ctx.pre ? n.nodeValue : n.nodeValue.replace(/\s+/g, ' ');
    if (n.nodeType !== 1) return '';
    const tag = n.tagName.toLowerCase(), kids = c => [...n.childNodes].map(k => walk(k, c || ctx)).join('');
    switch (tag) {
      case 'script': case 'style': case 'head': case 'noscript': case 'template': return '';
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': return `\n\n${'#'.repeat(+tag[1])} ${kids().trim()}\n\n`;
      case 'p': case 'div': case 'section': case 'article': case 'header': case 'footer': case 'main': case 'aside': case 'nav': case 'figure': return `\n\n${kids().trim()}\n\n`;
      case 'br': return '  \n';
      case 'hr': return '\n\n---\n\n';
      case 'strong': case 'b': { const k = kids(); return k.trim() ? `**${k.trim()}**` : k; }
      case 'em': case 'i': { const k = kids(); return k.trim() ? `*${k.trim()}*` : k; }
      case 'del': case 's': case 'strike': return `~~${kids().trim()}~~`;
      case 'code': return ctx.pre ? kids() : '`' + kids() + '`';
      case 'pre': { const c = n.querySelector('code'), lang = c && (c.className.match(/language-(\S+)/) || [])[1]; return `\n\n\`\`\`${lang || ''}\n${(c || n).textContent.replace(/\n$/, '')}\n\`\`\`\n\n`; }
      case 'a': { const h = n.getAttribute('href'), k = kids().trim(); return h ? `[${k || h}](${h}${n.title ? ` "${n.title}"` : ''})` : k; }
      case 'img': return `![${n.getAttribute('alt') || ''}](${n.getAttribute('src') || ''})`;
      case 'blockquote': return '\n\n' + kids().trim().split('\n').map(x => '> ' + x).join('\n') + '\n\n';
      case 'ul': case 'ol': {
        const depth = ctx.depth || 0; let k = +(n.getAttribute('start') || 1);
        const items = [...n.children].filter(c => c.tagName === 'LI').map(li => {
          const cb = li.querySelector(':scope > input[type=checkbox]');
          const body = [...li.childNodes].map(c => walk(c, { ...ctx, depth: depth + 1 })).join('').trim().replace(/\n{2,}/g, '\n');
          const marker = tag === 'ol' ? `${k++}.` : '-';
          return '  '.repeat(depth) + marker + ' ' + (cb ? (cb.checked ? '[x] ' : '[ ] ') : '') + body;
        });
        return (depth ? '\n' : '\n\n') + items.join('\n') + (depth ? '' : '\n\n');
      }
      case 'input': return '';
      case 'table': {
        const rows = [...n.querySelectorAll('tr')].map(tr => [...tr.children].map(td => walk(td, ctx).trim().replace(/\|/g, '\\|').replace(/\n+/g, ' ')));
        if (!rows.length) return '';
        const w = Math.max(...rows.map(r => r.length));
        const line = r => '| ' + Array.from({ length: w }, (_, j) => r[j] || '').join(' | ') + ' |';
        return '\n\n' + [line(rows[0]), '|' + ' --- |'.repeat(w), ...rows.slice(1).map(line)].join('\n') + '\n\n';
      }
      default: return kids(tag === 'pre' ? { ...ctx, pre: true } : ctx);
    }
  };
  return walk(doc.body, {}).replace(/[ \t]+\n/g, m => m.startsWith('  ') ? '  \n' : '\n').replace(/\n{3,}/g, '\n\n').trim();
}
T({ name: 'HTML to Markdown', desc: 'Convert HTML into readable Markdown', icon: 'doc', pop: 21, sample: '<h1>Title</h1>\n<p>Some <strong>bold</strong> and <em>italic</em> text with a <a href="https://example.com">link</a>.</p>\n<ul><li>One</li><li>Two<ul><li>Nested</li></ul></li></ul>\n<blockquote><p>A quote</p></blockquote>\n<pre><code class="language-js">let x = 1;</code></pre>\n<table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table>', file: true, accept: '.html,.htm', filename: 'converted.md', tags: ['MARKDOWN'],
  run: s => htmlToMd(s) });

T({ name: 'Strip HTML Tags', desc: 'Remove HTML tags and keep the readable text', icon: 'eraser', pop: 23, sample: '<div><h2>Hello</h2><p>This is <b>bold</b> &amp; <a href="#">linked</a>.</p><script>alert(1)</script><ul><li>One</li><li>Two</li></ul></div>', file: true, tags: ['TEXT'],
  options: [{ id: 'lines', label: 'Keep line breaks between blocks', type: 'check', value: true }],
  run(s, o) {
    const doc = new DOMParser().parseFromString(s, 'text/html');
    doc.querySelectorAll('script,style,noscript,template,head').forEach(e => e.remove());
    if (!o.lines) return doc.body.textContent.replace(/\s+/g, ' ').trim();
    doc.querySelectorAll('br').forEach(e => e.replaceWith('\n'));
    doc.querySelectorAll('p,div,h1,h2,h3,h4,h5,h6,li,tr,section,article,blockquote,pre,header,footer').forEach(e => { e.prepend('\n'); e.append('\n'); });
    doc.querySelectorAll('li').forEach(e => e.prepend('• '));
    doc.querySelectorAll('td,th').forEach(e => e.append('\t'));
    return doc.body.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ ]{2,}/g, ' ').trim();
  } });

/* ---------- interactive ---------- */
const store = { get(k, d) { try { const v = localStorage.getItem('tb-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('tb-' + k, JSON.stringify(v)); return true; } catch { return false; } } };

T({ name: 'Online Notepad', desc: 'A plain notepad that saves in your browser automatically', icon: 'doc', pop: 17, tags: ['TEXT'],
  render(el) {
    el.innerHTML = `<div class="opts"><button class="btn" id="npNew">New</button><label class="btn">Open file<input type="file" id="npOpen" hidden accept=".txt,.md,.csv,.json,.log,text/*"></label><button class="btn" id="npDl">Download .txt</button><button class="btn" id="npCopy">Copy all</button><label class="check"><input type="checkbox" id="npWrap" checked>Wrap lines</label><span class="note" id="npStat" style="margin:0 0 0 auto"></span></div>
      <textarea class="io wrap" id="np" style="min-height:60vh;font-size:14px" spellcheck="true" placeholder="Start typing. Your note is saved in this browser as you type."></textarea>`;
    const ta = el.querySelector('#np'), stat = el.querySelector('#npStat');
    ta.value = store.get('notepad', '');
    let t;
    const upd = (save) => { const w = wordList(ta.value).length; stat.textContent = `${w} words · ${ta.value.length} chars` + (save ? (store.set('notepad', ta.value) ? ' · saved' : ' · could not save (storage blocked)') : ''); };
    ta.oninput = () => { clearTimeout(t); t = setTimeout(() => upd(true), 300); };
    el.querySelector('#npNew').onclick = () => { if (!ta.value || confirm('Clear the current note?')) { ta.value = ''; upd(true); ta.focus(); } };
    el.querySelector('#npDl').onclick = () => U.download('note.txt', ta.value);
    el.querySelector('#npCopy').onclick = () => U.copy(ta.value);
    el.querySelector('#npWrap').onchange = e => ta.classList.toggle('wrap', e.target.checked);
    el.querySelector('#npOpen').onchange = async e => { const f = e.target.files[0]; if (f) { ta.value = await U.readFile(f); upd(true); } e.target.value = ''; };
    upd(false);
    return () => { clearTimeout(t); store.set('notepad', ta.value); };
  } });

const PASSAGES = [
  'The sun rose slowly over the quiet hills, painting the sky in soft shades of orange and pink. Birds began to sing as the town woke up and the first buses rolled down the empty streets.',
  'Good habits are built one small step at a time. Practice a little every day, notice what works, and keep going even when progress feels slow. Over months the results add up.',
  'A good cup of coffee starts with fresh beans, clean water and a bit of patience. Grind just before brewing, use the right amount, and let the flavor develop before you take the first sip.',
  'Typing quickly is useful, but typing accurately matters more. Keep your eyes on the screen, your fingers on the home row, and your shoulders relaxed. Speed comes naturally with practice.',
  'The library was silent except for the soft turning of pages. Rows of old books stretched toward the ceiling, each one holding stories that had waited years for someone to read them.',
];
T({ name: 'Typing Speed Test', desc: 'Measure your words per minute and accuracy', icon: 'keyboard', pop: 18, tags: ['TEXT'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>DURATION</span><select class="inp" id="tsDur"><option value="30">30 seconds</option><option value="60" selected>1 minute</option><option value="120">2 minutes</option><option value="0">Until the end of the text</option></select></label><button class="btn primary" id="tsNew">New text</button><span class="note" style="margin:0">The timer starts with your first key.</span></div>
      <div class="card" id="tsText" style="font-size:20px;line-height:1.7;font-family:var(--font-mono);user-select:none;margin-bottom:12px"></div>
      <textarea class="io wrap" id="tsIn" style="min-height:120px;font-size:16px" spellcheck="false" autocomplete="off" placeholder="Start typing the text above…"></textarea>
      <div class="row" style="margin-top:14px;gap:28px"><div><div class="lbl2">WPM</div><div class="big-out" id="tsWpm">0</div></div><div><div class="lbl2">ACCURACY</div><div class="big-out" id="tsAcc">100%</div></div><div><div class="lbl2">TIME</div><div class="big-out" id="tsTime">0:00</div></div><div><div class="lbl2">ERRORS</div><div class="big-out" id="tsErr">0</div></div></div>
      <div class="note" id="tsDone"></div>`;
    const $ = s => el.querySelector(s);
    let text = '', start = 0, timer = null, done = false, keys = 0, mistakes = 0, prevLen = 0;
    const draw = () => {
      const typed = $('#tsIn').value;
      $('#tsText').innerHTML = [...text].map((c, i) => { const t = typed[i]; const st = t == null ? (i === typed.length ? 'background:var(--lavender);color:#111' : 'color:var(--ink-3)') : t === c ? 'color:var(--ok)' : 'background:var(--coral);color:#111'; return `<span style="${st}">${U.esc(c)}</span>`; }).join('');
    };
    const stats = () => {
      const typed = $('#tsIn').value, el2 = start ? (Date.now() - start) / 1000 : 0;
      let correct = 0; for (let i = 0; i < typed.length; i++) if (typed[i] === text[i]) correct++;
      const wpm = el2 > 0 ? Math.round((correct / 5) / (el2 / 60)) : 0;
      $('#tsWpm').textContent = wpm; $('#tsAcc').textContent = keys ? Math.max(0, Math.round((keys - mistakes) / keys * 100)) + '%' : '100%';
      const dur = +$('#tsDur').value, shown = dur ? Math.max(0, dur - el2) : el2;
      $('#tsTime').textContent = `${Math.floor(shown / 60)}:${String(Math.floor(shown % 60)).padStart(2, '0')}`;
      $('#tsErr').textContent = typed.length - correct;
      return { wpm, el2, dur };
    };
    const finish = () => { done = true; clearInterval(timer); $('#tsIn').disabled = true; const { wpm } = stats(); $('#tsDone').textContent = `Done! ${wpm} words per minute with ${$('#tsAcc').textContent} accuracy. Press “New text” to try again.`; };
    const reset = () => { clearInterval(timer); text = U.pick(PASSAGES); start = 0; done = false; keys = 0; mistakes = 0; prevLen = 0; $('#tsIn').value = ''; $('#tsIn').disabled = false; $('#tsDone').textContent = ''; draw(); stats(); $('#tsIn').focus(); };
    $('#tsIn').oninput = () => {
      if (done) return;
      const v = $('#tsIn').value;
      if (!start && v) { start = Date.now(); timer = setInterval(() => { const s = stats(); if (s.dur && s.el2 >= s.dur) finish(); }, 200); }
      if (v.length > prevLen) for (let i = prevLen; i < v.length; i++) { keys++; if (v[i] !== text[i]) mistakes++; }
      prevLen = v.length;
      draw(); stats();
      if (v.length >= text.length) finish();
    };
    $('#tsIn').onpaste = e => e.preventDefault();
    $('#tsNew').onclick = reset; $('#tsDur').onchange = reset;
    reset();
    return () => clearInterval(timer);
  } });

T({ name: 'Text to Speech', desc: 'Read text aloud with your device’s built-in voices', icon: 'play', pop: 19, tags: ['TEXT'],
  render(el) {
    if (!('speechSynthesis' in window)) { el.innerHTML = '<div class="note err">This browser does not support speech synthesis.</div>'; return; }
    el.innerHTML = `<div class="opts"><label class="field wide"><span>VOICE</span><select class="inp" id="tvV"></select></label><label class="field"><span>SPEED <b id="tvRl">1</b></span><input type="range" id="tvR" min="0.5" max="2" step="0.1" value="1"></label><label class="field"><span>PITCH <b id="tvPl">1</b></span><input type="range" id="tvP" min="0" max="2" step="0.1" value="1"></label></div>
      <textarea class="io wrap" id="tvT" style="min-height:200px;font-size:15px">Hello! This text will be read aloud using a voice installed on your device. Choose a voice and speed, then press Speak.</textarea>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="tvGo">Speak</button><button class="btn" id="tvPause">Pause</button><button class="btn" id="tvStop">Stop</button><span class="note" id="tvN" style="margin:0"></span></div>`;
    const $ = s => el.querySelector(s), ss = speechSynthesis;
    let voices = [];
    const load = () => { voices = ss.getVoices(); const cur = $('#tvV').value; $('#tvV').innerHTML = voices.map((v, i) => `<option value="${i}">${U.esc(v.name)} (${v.lang})${v.default ? ' · default' : ''}</option>`).join('') || '<option>Default voice</option>'; if (cur) $('#tvV').value = cur; else { const d = voices.findIndex(v => v.lang.startsWith((navigator.language || 'en').slice(0, 2))); if (d >= 0) $('#tvV').value = d; } };
    load(); ss.onvoiceschanged = load;
    $('#tvR').oninput = e => $('#tvRl').textContent = e.target.value;
    $('#tvP').oninput = e => $('#tvPl').textContent = e.target.value;
    $('#tvGo').onclick = () => {
      ss.cancel(); const u = new SpeechSynthesisUtterance($('#tvT').value);
      const v = voices[+$('#tvV').value]; if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = +$('#tvR').value; u.pitch = +$('#tvP').value;
      u.onstart = () => $('#tvN').textContent = 'Speaking…'; u.onend = () => $('#tvN').textContent = 'Finished'; u.onerror = e => $('#tvN').textContent = 'Error: ' + e.error;
      ss.speak(u);
    };
    $('#tvPause').onclick = () => { if (ss.paused) { ss.resume(); $('#tvPause').textContent = 'Pause'; } else { ss.pause(); $('#tvPause').textContent = 'Resume'; } };
    $('#tvStop').onclick = () => { ss.cancel(); $('#tvN').textContent = 'Stopped'; $('#tvPause').textContent = 'Pause'; };
    return () => { ss.cancel(); ss.onvoiceschanged = null; };
  } });

TB.text = { wordList, sentences, syllables, titleCase, numberWords, wordsToNumber, toRoman, fromRoman, md, htmlToMd };
})();
