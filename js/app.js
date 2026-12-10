/* KitGully app: routing, catalog page, tool pages, palette. */
'use strict';
(function () {
const $ = s => document.querySelector(s);
const view = $('#view');

const CATS = [
  { id: 'images', name: 'Images', color: 'var(--blue)', icon: 'image', blurb: 'Compress, resize, crop, convert and edit images. Your files never leave your device.', glyph: '▣',
    feat: ['image-compressor', 'image-resizer', 'crop-image'],
    pop: ['compress-image-to-target-size-kb', 'passport-photo-maker', 'image-converter', 'remove-background-color', 'social-media-image-resizer', 'meme-generator', 'add-watermark-to-image', 'image-color-picker', 'gif-maker', 'adjust-image'] },
  { id: 'pdf', name: 'PDF', color: 'var(--coral)', icon: 'pdf', blurb: 'Merge, split, convert, sign and edit PDFs. Your files never leave your device.', glyph: '¶',
    feat: ['merge-pdf', 'split-pdf', 'sign-pdf'],
    pop: ['word-to-pdf', 'powerpoint-to-pdf', 'excel-to-pdf', 'compress-pdf', 'pdf-to-images', 'images-to-pdf', 'rotate-pdf', 'organize-pdf', 'pdf-to-text'] },
  { id: 'data', name: 'Data', color: 'var(--acid)', icon: 'db', blurb: 'Convert, clean and chart CSV, Excel, JSON and XML right in your browser.', glyph: '▤', feat: ['csv-to-json', 'excel-to-csv', 'chart-maker'], pop: ['json-to-csv', 'csv-to-excel', 'csv-viewer', 'pivot-table-generator', 'xml-to-json', 'csv-remove-duplicates', 'csv-merger', 'csv-to-markdown-table'] },
  { id: 'developer', name: 'Developer', color: 'var(--lavender)', icon: 'braces', blurb: 'Formatters, encoders, decoders, generators and references.', glyph: '{}',
    feat: ['regex-tester', 'diff-checker', 'jwt-decoder'],
    pop: ['json-to-go-struct', 'binary-to-decimal-converter', 'json-formatter', 'uuid-generator', 'base64-encoder', 'timestamp-converter', 'color-picker', 'mock-data-generator', 'contrast-checker', 'url-cleaner'] },
  { id: 'text', name: 'Text', color: 'var(--yellow)', icon: 'text', blurb: 'Count, clean, convert, sort and style any text.', glyph: 'Aa',
    feat: ['word-counter', 'case-converter', 'markdown-preview'],
    pop: ['character-counter', 'remove-duplicate-lines', 'sort-lines', 'find-and-replace', 'lorem-ipsum-generator', 'fancy-text-generator', 'number-to-words', 'readability-score'] },
  { id: 'design', name: 'Design', color: 'var(--pink)', icon: 'palette', blurb: 'Colour palettes, gradients, CSS generators and SVG makers for designers and developers.', glyph: '◐', feat: ['color-palette-generator', 'css-gradient-generator', 'box-shadow-generator'], pop: ['color-converter', 'svg-optimizer', 'glassmorphism-generator', 'tailwind-color-scale-generator', 'css-animation-generator', 'color-blindness-simulator', 'mesh-gradient-generator', 'aspect-ratio-calculator'] },
  { id: 'files', name: 'Files', color: 'var(--orange)', icon: 'file', blurb: 'Zip, unzip, rename, split, compare and inspect files. Your files never leave your device.', glyph: '▢', feat: ['zip-file-creator', 'zip-extractor', 'file-type-detector'], pop: ['batch-file-renamer', 'file-to-base64', 'text-encoding-converter', 'checksum-verifier', 'duplicate-file-finder', 'folder-size-analyzer', 'file-splitter', 'tar-extractor'] },
  { id: 'utilities', name: 'Utilities', color: 'var(--cyan)', icon: 'wrench', blurb: 'Calculators, converters, timers and everyday helpers.', glyph: '±',
    feat: ['unit-converter', 'age-calculator', 'stopwatch'],
    pop: ['land-area-converter-india', 'length-converter', 'week-number-calculator', 'percentage-calculator', 'date-difference-calculator', 'time-zone-converter', 'bmi-calculator', 'random-number-generator', 'countdown-timer', 'tip-calculator', 'scientific-calculator'] },
  { id: 'business', name: 'Business', color: 'var(--mint)', icon: 'briefcase', blurb: 'Invoices, quotations, payslips, loan and investment calculators, pricing, tax and business metrics.', glyph: '◆', feat: ['invoice-generator', 'quotation-maker', 'payslip-generator'], pop: ['rent-receipt-generator', 'sip-calculator', 'emi-calculator', 'upi-qr-code-generator', 'privacy-policy-generator', 'loan-calculator', 'compound-interest-calculator', 'mortgage-calculator', 'profit-margin-calculator', 'vat-calculator', 'break-even-calculator', 'roi-calculator', 'amortization-schedule', 'salary-to-hourly-converter', 'business-days-calculator'] },
  { id: 'social', name: 'Social', color: 'var(--magenta)', icon: 'heart', blurb: 'Character counters, hashtags, link builders, YouTube helpers and SEO tags.', glyph: '♥', feat: ['x-twitter-character-counter', 'hashtag-generator', 'meta-tag-generator'], pop: ['social-media-character-counter', 'caption-formatter', 'thread-splitter', 'youtube-thumbnail-downloader', 'whatsapp-link-generator', 'emoji-picker', 'link-in-bio-page-generator', 'giveaway-winner-picker'] },
  { id: 'security', name: 'Security', color: 'var(--indigo)', icon: 'shield', blurb: 'Passwords, encryption, checks and privacy helpers.', glyph: '#',
    feat: ['password-generator', 'password-strength-checker', 'text-encryption'],
    pop: ['passphrase-generator', 'file-encryption', 'vigenere-cipher', 'password-entropy-calculator', 'credit-card-validator', 'exif-viewer', 'pin-generator', 'string-obfuscator'] },
  { id: 'media', name: 'Media', color: 'var(--teal)', icon: 'play', blurb: 'Record your screen, voice or webcam, edit audio and make GIFs from video.', glyph: '▶', feat: ['screen-recorder', 'audio-trimmer', 'video-to-gif'], pop: ['voice-recorder', 'audio-converter', 'video-trimmer', 'video-to-audio', 'speech-to-text', 'microphone-test', 'online-metronome', 'guitar-tuner'] },
  { id: 'student', name: 'Student', color: 'var(--sky)', icon: 'grad', blurb: 'CGPA calculator, CGPA to percentage, target CGPA, attendance and marks.', glyph: 'G', feat: ['cgpa-calculator', 'cgpa-to-percentage-converter', 'target-cgpa-calculator'], pop: ['sgpa-calculator', 'final-grade-calculator', 'attendance-calculator', 'percentage-to-cgpa-converter', 'marks-percentage-calculator'] },
  { id: 'science', name: 'Science', color: 'var(--acid)', icon: 'cube', blurb: 'Physics, electronics, chemistry and engineering solvers, graphing and reference tables.', glyph: 'Σ',
    feat: ['graphing-calculator', 'ohms-law-calculator', 'periodic-table'],
    pop: ['ideal-gas-law-calculator', 'kinetic-energy-calculator', 'molarity-calculator', 'led-resistor-calculator', 'projectile-range-calculator', 'density-calculator', 'scientific-calculator'] },
];
const catTools = id => TB.tools.filter(t => t.cat === id);
const catOf = id => CATS.find(c => c.id === id) || {};
const FEATURED = CATS.flatMap(c => c.feat || []);
const POPULAR = CATS.flatMap(c => c.pop || []);

/* ---------- storage (safe when blocked) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('tb-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('tb-' + k, JSON.stringify(v)); } catch {} },
};
let recent = store.get('recent', []);
let favs = store.get('favs', []);
document.documentElement.classList.toggle('dark', store.get('theme', 'dark') === 'dark');

/* ---------- sidebar ---------- */
function renderSidebar(activeCat) {
  $('#catNav').innerHTML = CATS.map(c => {
    const n = catTools(c.id).length, active = c.id === activeCat;
    return `<a class="cb-item ${active ? 'active' : ''}" href="#/c/${c.id}" style="--c:${c.color}"><span class="cat-chip" style="--c:${c.color}">${ico(c.icon, 2.2)}</span>${c.name}<em>${n}</em></a>`;
  }).join('');
  document.querySelectorAll('.topnav [data-route]').forEach(a => a.classList.toggle('here', location.hash === a.getAttribute('href')));
  const act = $('#catNav .active'); if (act) act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function setMeta(title, desc) {
  document.title = title;
  const set = (sel, val) => { const m = document.querySelector(sel); if (m && val) m.setAttribute('content', val); };
  set('meta[name="description"]', desc);
  set('meta[property="og:title"]', title);
  set('meta[property="og:description"]', desc);
}
function setCrumbs(html) { $('#crumbs').innerHTML = html; $('.crumbbar').hidden = !html; }
const backArrow = '';
const openArrow = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const lockIco = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

/* ---------- category page ---------- */
let sort = 'Recommended', tag = 'All', q = '';
const tagLabel = g => g[0] + g.slice(1).toLowerCase();
function tcard(t) {
  return `<a class="tcard" href="#/t/${t.slug}"><span class="ticon" style="--c:${catOf(t.cat).color}">${ico(t.icon)}</span><span class="arrow">${openArrow}</span><h3>${U.esc(t.name)}</h3><p>${U.esc(t.desc)}</p>${t.tags.length ? `<span class="tag">${t.tags.map(tagLabel).join(' · ')}</span>` : ''}</a>`;
}
function pcard(t) {
  return `<a class="pcard" href="#/t/${t.slug}"><span class="ticon" style="--c:${catOf(t.cat).color}">${ico(t.icon)}</span><div><b>${U.esc(t.name)}</b><span>${U.esc(t.desc)}</span></div></a>`;
}
const otherCats = skip => `<div class="others">${CATS.filter(x => x.id !== skip).map(x => `<a href="#/c/${x.id}" style="--c:${x.color}"><span class="cat-chip" style="--c:${x.color}">${ico(x.icon, 2.2)}</span>${x.name}</a>`).join('')}</div>`;

function renderCategory(catId, scrollTo) {
  const c = CATS.find(x => x.id === catId) || CATS[3];
  const tools = catTools(c.id);
  renderSidebar(c.id);
  setMeta(`${c.name} Tools | Free, No Upload | KitGully`, `${c.name} tools on KitGully: ${c.blurb || ''} Free, no sign-up, runs 100% in your browser.`);
  setCrumbs(`<a href="#/">Home</a><span class="sep"></span><span>${c.name}</span>`);
  document.documentElement.style.setProperty('--cat', c.color);

  if (!tools.length) {
    view.innerHTML = `<section class="hero"><span class="big-ico">${ico(c.icon, 2)}</span><div><h1>${c.name} tools</h1><p>Coming soon.</p></div></section><div class="sec-h"><h2>Other categories</h2></div>${otherCats(c.id)}`;
    return;
  }
  const feat = FEATURED.map(TB.get).filter(t => t && t.cat === c.id);
  const pop = POPULAR.map(TB.get).filter(t => t && t.cat === c.id);
  const tagCounts = {}; tools.forEach(t => t.tags.forEach(g => tagCounts[g] = (tagCounts[g] || 0) + 1));
  const TAGS = Object.entries(tagCounts).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([g]) => g);

  view.innerHTML = `
    <section class="hero">
      <span class="big-ico">${ico(c.icon, 2)}</span>
      <div><h1>${c.name} tools</h1><p>${c.blurb || ''}</p>
      <div class="hero-row"><span class="pill">${tools.length} tools</span><span class="pill"><span class="dot"></span>Runs on your device</span><span class="pill">Free, no sign-up</span></div></div>
    </section>
    ${feat.length ? `<div class="sec-h"><div><h2>Start here</h2><p>The ${c.name.toLowerCase()} tools people reach for first.</p></div></div><div class="featured">${feat.map(featuredCard).join('')}</div>` : ''}
    ${pop.length ? `<div class="sec-h"><h2>Popular</h2></div><div class="popular">${pop.map(pcard).join('')}</div>` : ''}
    <div class="all-h"><h2>All ${c.name.toLowerCase()} tools</h2>
      <label class="filter"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="filter" placeholder="Filter ${tools.length} tools" value="${U.esc(q)}"></label></div>
    <div class="chips" id="sortChips"></div>
    <div class="chips" id="tagChips"></div>
    <div class="grid" id="grid"></div>
    <div class="sec-h"><h2>Other categories</h2></div>
    ${otherCats(c.id)}`;

  const SORTS = ['Recommended', 'Popular', 'Recently used', 'A–Z'];
  const chips = () => {
    $('#sortChips').innerHTML = '<span class="lbl">Sort</span>' + SORTS.map(s => `<button class="chip ${s === sort ? 'on' : ''}" data-sort="${s}">${s}</button>`).join('');
    $('#tagChips').innerHTML = `<button class="chip ${tag === 'All' ? 'on' : ''}" data-tag="All">All</button>` + TAGS.map(g => `<button class="chip ${tag === g ? 'on' : ''}" data-tag="${g}">${tagLabel(g)} <small>${tagCounts[g]}</small></button>`).join('');
  };
  const grid = () => {
    let list = tools.filter(t => (tag === 'All' || t.tags.includes(tag)) && (!q || (t.name + ' ' + t.desc).toLowerCase().includes(q)));
    if (sort === 'Popular') list.sort((a, b) => a.pop - b.pop);
    else if (sort === 'A–Z') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'Recently used') list.sort((a, b) => { const ia = recent.indexOf(a.slug), ib = recent.indexOf(b.slug); return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib) || a.order - b.order; });
    $('#grid').innerHTML = list.length ? list.map(tcard).join('') : `<div class="empty">No tools match “${U.esc(q)}”.</div>`;
  };
  if (tag !== 'All' && !TAGS.includes(tag)) tag = 'All';
  chips(); grid();
  $('#sortChips').onclick = e => { const b = e.target.closest('[data-sort]'); if (b) { sort = b.dataset.sort; chips(); grid(); } };
  $('#tagChips').onclick = e => { const b = e.target.closest('[data-tag]'); if (b) { tag = b.dataset.tag; chips(); grid(); } };
  $('#filter').oninput = e => { q = e.target.value.trim().toLowerCase(); grid(); };
  if (scrollTo) $('#' + scrollTo)?.scrollIntoView({ block: 'start' });
}

function featuredCard(t) {
  return `<a class="fcard" href="#/t/${t.slug}" style="--c:${catOf(t.cat).color}"><div class="fcard-art"><span class="fa">${ico(t.icon)}</span></div><div class="fcard-body"><div class="fcard-title">${U.esc(t.name)}</div><p>${U.esc(t.desc)}</p><span class="open">Open tool ${openArrow}</span></div></a>`;
}

/* ---------- home page ---------- */
const alive = el => el && document.body.contains(el);
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const BENTO = { pdf: 'big', images: 'wide', developer: 'wide', media: 'wide', text: 'wide' };
const ROT = ['merge PDFs', 'compress images', 'format JSON', 'sign documents', 'record your screen', 'calculate your CGPA', 'edit photos', 'convert anything'];
const TYPE = ['merge pdf', 'compress image', 'json formatter', 'remove background', 'qr code', 'cgpa calculator', 'word to pdf', 'password generator'];

function heroCards() {
  return `<div class="fcs" aria-hidden="true">
    <a class="fc fc1" href="#/t/merge-pdf" tabindex="-1" style="--d:22"><div class="fc-in">
      <div class="fc-h"><span class="fc-i" style="--c:#fb7185">${ico('pdf')}</span><b>Merge PDF</b><span class="fc-ok">Done</span></div>
      <div class="fc-pages"><i></i><i></i><i></i></div><div class="fc-bar"><span></span></div><small>3 files → report.pdf · 12 pages</small></div></a>
    <a class="fc fc2" href="#/t/image-compressor" tabindex="-1" style="--d:-30"><div class="fc-in">
      <div class="fc-h"><span class="fc-i" style="--c:#60a5fa">${ico('image')}</span><b>Compress image</b></div>
      <div class="fc-size"><s>4.2 MB</s><span>→</span><b>1.1 MB</b></div><span class="fc-badge">−74% smaller</span></div></a>
    <a class="fc fc3" href="#/t/json-formatter" tabindex="-1" style="--d:-18"><div class="fc-in">
      <div class="fc-h"><span class="fc-i" style="--c:#a78bfa">${ico('braces')}</span><b>JSON formatter</b></div>
      <pre><i>{</i>\n  <u>"name"</u>: <q>"KitGully"</q>,\n  <u>"free"</u>: <em>true</em>,\n  <u>"uploads"</u>: <em>0</em>\n<i>}</i></pre></div></a>
    <a class="fc fc4" href="#/t/color-palette-generator" tabindex="-1" style="--d:26"><div class="fc-in">
      <div class="fc-h"><span class="fc-i" style="--c:#f472b6">${ico('palette')}</span><b>Colour palette</b></div>
      <div class="fc-sw"><i></i><i></i><i></i><i></i><i></i></div></div></a>
  </div>`;
}

function marqueeRow(list, rev) {
  const chips = list.map(t => `<a href="#/t/${t.slug}" style="--c:${catOf(t.cat).color}"><span>${ico(t.icon)}</span>${U.esc(t.name)}</a>`).join('');
  return `<div class="mq ${rev ? 'rev' : ''}"><div class="mq-track">${chips}${chips}</div></div>`;
}

function renderHome() {
  renderSidebar(null);
  document.title = `KitGully | ${TB.tools.length} Free Online Tools, No Upload`;
  setCrumbs('');
  document.documentElement.style.setProperty('--cat', 'var(--accent)');
  const total = TB.tools.length;
  const recentTools = recent.map(TB.get).filter(Boolean).slice(0, 4);
  const popular = CATS.map(c => (c.pop || [])[0]).concat(CATS.map(c => (c.feat || [])[0])).map(TB.get).filter(Boolean).slice(0, 8);
  const quick = ['merge-pdf', 'image-compressor', 'pdf-editor', 'cgpa-calculator', 'qr-code-generator', 'photo-editor'].map(TB.get).filter(Boolean);
  const mq1 = CATS.flatMap(c => [...(c.feat || []), ...(c.pop || []).slice(0, 2)]).map(TB.get).filter(Boolean);
  const mq2 = CATS.flatMap(c => (c.pop || []).slice(2, 7)).map(TB.get).filter(Boolean);

  view.innerHTML = `
    <section class="stage" id="stage">
      <div class="st-bg"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i><span class="st-grid"></span><span class="st-spot"></span></div>
      ${heroCards()}
      <div class="st-in">
        <a class="eyebrow up" style="--i:0" href="#/t/latex-editor"><b>New</b>LaTeX Editor: real TeX Live in your browser, nothing uploaded →</a>${document.documentElement.classList.contains('in-app') ? '' : ` <a class="eyebrow up" style="--i:0" href="#/apps"><b>App</b>Get the KitGully app: works offline, no browser needed →</a>`}
        <h1 class="up" style="--i:1">The free toolbox to<br><span class="rot-w"><span class="rot" id="rot">${ROT[0]}</span></span></h1>
        <p class="lead up" style="--i:2">Everything runs right in your browser. No sign-up, no waiting, and your files never leave your device.</p>
        <div class="up" style="--i:3"><label class="hs"><span class="hs-ring"></span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="homeQ" placeholder="Try “${TYPE[0]}”" autocomplete="off" aria-label="Search tools"><button class="go" id="homeGo">Search<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></label>
        <div class="home-results" id="homeRes"></div></div>
        <div class="quick up" style="--i:4"><span>Popular:</span>${quick.map(t => `<a href="#/t/${t.slug}">${U.esc(t.name)}</a>`).join('')}</div>
        <div class="stats up" style="--i:5">
          <div><b data-count="${total}">0</b><span>free tools</span></div>
          <div><b data-count="0" data-suffix=" bytes">0 bytes</b><span>sent to any server</span></div>
          <div><b data-count="${CATS.length}">0</b><span>categories</span></div>
          <div><b>₹0</b><span>no sign-up</span></div>
        </div>
      </div>
      <div class="st-mq">${marqueeRow(mq1)}${marqueeRow(mq2, true)}</div>
    </section>

    ${recentTools.length ? `<div class="sec-h reveal"><h2>Pick up where you left off</h2><a class="more" href="#/recent">History →</a></div><div class="popular reveal">${recentTools.map(pcard).join('')}</div>` : ''}

    <div class="sec-h big reveal"><div><span class="kicker">Explore</span><h2>Everything you need, in one place</h2><p>${total} tools across ${CATS.length} categories. Pick one and start in a second.</p></div></div>
    <div class="bento">${CATS.map((c, i) => {
      const n = catTools(c.id).length, size = BENTO[c.id] || '';
      return `<a class="bt spot reveal ${size}" href="#/c/${c.id}" style="--c:${c.color};--i:${i % 4}">
        <span class="bt-deco">${ico(c.icon, 1.4)}</span>
        <span class="cat-chip" style="--c:${c.color}">${ico(c.icon, 2)}</span>
        <h3>${c.name}</h3><span class="bt-n">${n} tools</span>
        <p>${c.blurb}</p>
        <div class="ct-ex">${(c.feat || []).concat(size === 'big' ? (c.pop || []).slice(0, 5) : []).map(TB.get).filter(Boolean).map(t => `<span>${U.esc(t.name)}</span>`).join('')}</div>
        <span class="bt-go">${openArrow}</span></a>`;
    }).join('')}</div>

    <div class="sec-h big reveal"><div><span class="kicker">Try it</span><h2>See how fast it is, right here</h2><p>No loading screens. These run instantly on your device.</p></div></div>
    <div class="play reveal">
      <div class="play-tabs" id="playTabs"><button data-p="pw" class="on">${ico('shield', 2)}Password</button><button data-p="gr">${ico('palette', 2)}Gradient</button><button data-p="tx">${ico('text', 2)}Text case</button></div>
      <div class="play-body" id="playBody"></div>
    </div>

    <div class="sec-h big reveal"><div><span class="kicker">Private by design</span><h2>Your files never leave your device</h2><p>Most online tools upload your files to their servers. KitGully doesn't have one to upload to.</p></div></div>
    <div class="how">
      <div class="how-s spot reveal" style="--i:0"><span class="how-n">1</span><span class="why-i" style="--c:var(--blue)">${ico('file', 2)}</span><h3>Open your file</h3><p>Drop a PDF, image, spreadsheet or text into any tool.</p></div>
      <div class="how-s spot reveal" style="--i:1"><span class="how-n">2</span><span class="why-i" style="--c:var(--lavender)">${ico('wrench', 2)}</span><h3>Your browser does the work</h3><p>The tool runs on your own computer or phone, so it's instant even with big files.</p></div>
      <div class="how-s spot reveal" style="--i:2"><span class="how-n">3</span><span class="why-i" style="--c:var(--mint)">${ico('shield', 2)}</span><h3>Download the result</h3><p>Nothing is uploaded, stored or seen by anyone else. No watermarks, no limits.</p></div>
      <div class="how-meter reveal" style="--i:3"><div><small>Sent to our servers</small><b>0 bytes</b></div><div><small>Account needed</small><b>No</b></div><div><small>Watermarks</small><b>None</b></div><div><small>Price</small><b>Free</b></div></div>
    </div>

    <div class="sec-h big reveal"><div><span class="kicker">Popular</span><h2>Most used tools</h2></div></div>
    <div class="popular reveal">${popular.map(pcard).join('')}</div>

    <div class="cta2 reveal"><div class="cta-bg"><i></i><i></i></div><div class="cta-in"><h3>Can't find what you need?</h3><p>Press <span class="kbd">Ctrl K</span> anywhere to search all ${total} tools by name or task.</p></div><button class="btn" data-click="openPalette">Search all tools ${openArrow}</button></div>`;

  /* search */
  const inp = $('#homeQ'), res = $('#homeRes');
  inp.oninput = () => {
    const v = inp.value.trim().toLowerCase();
    if (!v) { res.innerHTML = ''; return; }
    const words = v.split(/\s+/);
    const list = TB.tools.filter(t => { const s = (t.name + ' ' + t.desc + ' ' + t.cat).toLowerCase(); return words.every(w => s.includes(w)); })
      .sort((a, b) => (a.name.toLowerCase().startsWith(v) ? 0 : 1) - (b.name.toLowerCase().startsWith(v) ? 0 : 1) || a.pop - b.pop).slice(0, 6);
    res.innerHTML = list.length ? list.map(pcard).join('') : `<div class="empty">No tools match “${U.esc(inp.value)}”.</div>`;
  };
  inp.onkeydown = e => { if (e.key === 'Enter') { const a = res.querySelector('a'); if (a) location.hash = a.getAttribute('href'); } };
  $('#homeGo').onclick = e => { e.preventDefault(); const a = res.querySelector('a'); if (a) location.hash = a.getAttribute('href'); else inp.focus(); };

  homeMotion();
  playground();
}

function homeMotion() {
  const stage = $('#stage'), rot = $('#rot'), inp = $('#homeQ');
  const still = reduceMotion();
  /* rotating headline word */
  let ri = 0;
  const rt = setInterval(() => {
    if (!alive(rot)) return clearInterval(rt);
    if (still) { ri = (ri + 1) % ROT.length; rot.textContent = ROT[ri]; return; }
    rot.classList.add('out');
    setTimeout(() => { ri = (ri + 1) % ROT.length; rot.textContent = ROT[ri]; rot.classList.remove('out'); rot.classList.add('in'); requestAnimationFrame(() => requestAnimationFrame(() => rot.classList.remove('in'))); }, 380);
  }, 2600);
  /* typing placeholder */
  let ti = 0, ci = 0, del = false;
  const tt = setInterval(() => {
    if (!alive(inp)) return clearInterval(tt);
    if (inp.value || document.activeElement === inp) return;
    const w = TYPE[ti];
    if (!del) { ci++; if (ci > w.length + 12) del = true; }
    else { ci -= 2; if (ci <= 0) { ci = 0; del = false; ti = (ti + 1) % TYPE.length; } }
    inp.placeholder = 'Try “' + w.slice(0, Math.min(ci, w.length)) + (ci <= w.length ? '|' : '') + '”';
  }, 85);
  /* counters */
  stage.querySelectorAll('[data-count]').forEach(b => {
    const end = +b.dataset.count, suf = b.dataset.suffix || '';
    if (still || !end) { b.textContent = end + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); b.textContent = Math.round(end * e) + suf; if (p < 1 && alive(b)) requestAnimationFrame(step); };
    setTimeout(() => requestAnimationFrame(step), 500);
  });
  /* parallax + spotlight */
  if (!still) stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    stage.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); stage.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    stage.style.setProperty('--px', ((x - .5) * 2).toFixed(3)); stage.style.setProperty('--py', ((y - .5) * 2).toFixed(3));
  });
  /* scroll reveal */
  const els = view.querySelectorAll('.reveal');
  if (still || !('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.forEach(el => io.observe(el));
}

/* cursor glow on .spot cards (all pages) */
document.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest('.spot'); if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--sx', (e.clientX - r.left) + 'px'); el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
}, { passive: true });

function playground() {
  const body = $('#playBody'), tabs = $('#playTabs');
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const hex = () => '#' + Array.from({ length: 3 }, () => (rnd(200) + 40).toString(16).padStart(2, '0')).join('');
  const openLink = (slug, label) => `<a class="play-open" href="#/t/${slug}">${label} ${openArrow}</a>`;
  const P = {
    pw() {
      body.innerHTML = `<div class="pw-out"><code id="pwV"></code><button class="btn" id="pwNew" title="New password">${ico('refresh', 2.2)}</button><button class="btn primary" id="pwCopy">Copy</button></div>
        <div class="pw-meter"><span id="pwBar"></span></div><div class="pw-lab"><b id="pwLab"></b><span id="pwBits"></span></div>
        <div class="play-ctl"><label>Length <b id="pwLn">20</b><input type="range" id="pwL" min="8" max="48" value="20"></label>
        <label class="ck"><input type="checkbox" id="pwN" checked> Numbers</label><label class="ck"><input type="checkbox" id="pwS" checked> Symbols</label>${openLink('password-generator', 'More options')}</div>`;
      const gen = () => {
        const L = +$('#pwL').value; let set = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
        if ($('#pwN').checked) set += '23456789'; if ($('#pwS').checked) set += '!@#$%^&*-_=+?';
        let s = ''; for (let i = 0; i < L; i++) s += set[rnd(set.length)];
        const bits = Math.round(L * Math.log2(set.length)), pct = Math.min(100, bits / 1.28);
        $('#pwV').textContent = s; $('#pwLn').textContent = L; $('#pwBits').textContent = bits + ' bits of entropy';
        $('#pwBar').style.width = pct + '%'; $('#pwBar').style.background = bits < 50 ? 'var(--bad)' : bits < 80 ? 'var(--warn)' : 'var(--ok)';
        $('#pwLab').textContent = bits < 50 ? 'Weak' : bits < 80 ? 'Good' : bits < 110 ? 'Strong' : 'Very strong';
      };
      $('#pwL').oninput = gen; $('#pwN').onchange = gen; $('#pwS').onchange = gen; $('#pwNew').onclick = gen;
      $('#pwCopy').onclick = () => U.copy($('#pwV').textContent); gen();
    },
    gr() {
      body.innerHTML = `<div class="gr-prev" id="grP"></div>
        <div class="play-ctl"><label class="sw">From<input type="color" id="grA" value="#6366f1"></label><label class="sw">To<input type="color" id="grB" value="#ec4899"></label>
        <label>Angle <b id="grDn">135°</b><input type="range" id="grD" min="0" max="360" value="135"></label><button class="btn" id="grR">${ico('refresh', 2.2)}Shuffle</button></div>
        <div class="pw-out sm"><code id="grC"></code><button class="btn primary" id="grCopy">Copy CSS</button></div>${openLink('css-gradient-generator', 'Open gradient generator')}`;
      const upd = () => { const v = `linear-gradient(${$('#grD').value}deg, ${$('#grA').value}, ${$('#grB').value})`; $('#grP').style.background = v; $('#grC').textContent = 'background: ' + v + ';'; $('#grDn').textContent = $('#grD').value + '°'; };
      ['grA', 'grB', 'grD'].forEach(id => $('#' + id).oninput = upd);
      $('#grR').onclick = () => { $('#grA').value = hex(); $('#grB').value = hex(); $('#grD').value = rnd(360); upd(); };
      $('#grCopy').onclick = () => U.copy($('#grC').textContent); upd();
    },
    tx() {
      body.innerHTML = `<textarea id="txI" rows="3" spellcheck="false">kitgully turns your browser into a free toolbox</textarea>
        <div class="play-ctl modes" id="txM">${['UPPER CASE', 'lower case', 'Title Case', 'Sentence case', 'camelCase', 'snake_case', 'kebab-case'].map((m, i) => `<button class="chip ${i === 2 ? 'on' : ''}" data-m="${i}">${m}</button>`).join('')}</div>
        <div class="pw-out sm"><code id="txO"></code><button class="btn primary" id="txCopy">Copy</button></div>
        <div class="pw-lab"><span id="txS"></span>${openLink('case-converter', 'Open case converter')}</div>`;
      let m = 2;
      const words = s => s.trim().replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_\-]+/).filter(Boolean);
      const F = [s => s.toUpperCase(), s => s.toLowerCase(), s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
        s => s.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, c => c.toUpperCase()),
        s => words(s).map((w, i) => i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join(''),
        s => words(s).map(w => w.toLowerCase()).join('_'), s => words(s).map(w => w.toLowerCase()).join('-')];
      const upd = () => { const v = $('#txI').value; $('#txO').textContent = F[m](v) || ' '; $('#txS').textContent = `${words(v).length} words · ${v.length} characters`; };
      $('#txI').oninput = upd;
      $('#txM').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; m = +b.dataset.m; $('#txM').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); upd(); };
      $('#txCopy').onclick = () => U.copy($('#txO').textContent); upd();
    },
  };
  tabs.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); P[b.dataset.p](); };
  P.pw();
}

function siteFooter() {
  const half = Math.ceil(CATS.length / 2);
  return `<footer class="site-foot"><div class="sf-in"><div>${$('.topnav .logo').outerHTML}<p>${TB.tools.length} free tools that run in your browser. No sign-up, and your files never leave your device.</p></div>
    <div class="sf-cols"><div><h4>Tools</h4>${CATS.slice(0, half).map(c => `<a href="#/c/${c.id}">${c.name}</a>`).join('')}</div><div><h4>&nbsp;</h4>${CATS.slice(half).map(c => `<a href="#/c/${c.id}">${c.name}</a>`).join('')}</div>
    <div><h4>KitGully</h4><a href="#/recent">Recent</a><a href="#/favorites">Favorites</a><a href="#/settings">Settings</a><a href="#/apps" class="get-app">Get the app</a><a href="#/privacy">Privacy</a><a href="#/terms">Terms</a><a href="#/credits">Credits</a><a href="#/contact">Contact</a></div></div>
    <div class="sf-bottom"><span>© ${new Date().getFullYear()} KitGully · Made for everyone, free.</span></div></div></footer>`;
}

/* ---------- list pages ---------- */
function renderList(title, slugs, emptyMsg) {
  renderSidebar(null);
  document.title = `${title} | KitGully`;
  setCrumbs(`<a href="#/">Home</a><span class="sep"></span><span>${title}</span>`);
  const list = slugs.map(TB.get).filter(Boolean);
  view.innerHTML = `<h1 class="page-title">${title}</h1><div class="grid">${list.length ? list.map(tcard).join('') : `<div class="empty">${emptyMsg}</div>`}</div>`;
}

/* Windows app download link (the exe is too big for Cloudflare Pages). Leave empty to show "Coming soon". */
const APP_WIN_URL = '';
/* Inside the Windows or Android app, hide the "Get the app" links. */
if (window.Capacitor || location.protocol === 'kitgully:') document.documentElement.classList.add('in-app');

/* The Windows installer is bigger than Cloudflare Pages' 25 MB file limit, so it's stored in pieces
   (downloads/win/, see manifest.json). This downloads them, joins them, checks the SHA-256 and saves one .exe. */
async function downloadWindowsApp(btn, st) {
  const show = (m, err) => { st.hidden = false; st.className = 'note' + (err ? ' err' : ''); st.textContent = m; };
  btn.disabled = true;
  try {
    const base = '/downloads/win/';
    const man = await (await fetch(base + 'manifest.json', { cache: 'no-cache' })).json();
    const parts = []; let got = 0;
    for (let i = 0; i < man.parts.length; i++) {
      const r = await fetch(base + man.parts[i]);
      if (!r.ok) throw new Error('part ' + (i + 1) + ' could not be downloaded');
      const reader = r.body.getReader(), chunks = [];
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; show(`Downloading… ${Math.floor(got / man.size * 100)}% (${U.fmtBytes(got)} of ${U.fmtBytes(man.size)})`); }
      parts.push(new Blob(chunks));
    }
    show('Checking the file…');
    const blob = new Blob(parts, { type: 'application/vnd.microsoft.portable-executable' });
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (blob.size !== man.size || hash !== man.sha256) throw new Error('the downloaded file is damaged. Please try again');
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = man.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    show(`Done! ${man.name} is in your Downloads folder (file checked: it is exactly the original).`);
  } catch (e) { show('Download failed: ' + (e.message || e), true); }
  btn.disabled = false;
}

function renderPage(name) {
  renderSidebar(null);
  const pages = {
    privacy: ['Privacy', `<p>Every tool on KitGully runs entirely inside your browser. Text you paste and files you open are processed on your device and are never uploaded to a server.</p><p>The LaTeX Editor downloads the free TeX programs and any LaTeX packages your document needs from packages.siglum.org (the Siglum project&#39;s server) the first time they are needed, then keeps them in your browser. Like any download, that server sees your IP address and which packages are requested. Your documents themselves are never sent.</p><h2>What is stored</h2><p>Your recently used tools, favorites and theme choice are saved in your browser's local storage so they survive a reload. Clear your site data to remove them.</p><h2>Network access</h2><p>No tool sends your data anywhere, with one exception you trigger yourself: the HTTP Client sends the request you build to the address you type.</p><h2>Open-source libraries</h2><p>The PDF tools use <b>pdf-lib</b> (MIT licence) and Mozilla's <b>pdf.js</b> (Apache 2.0 licence). Both are stored with the site in the <code>vendor</code> folder and run in your browser.</p>`],
    contact: ['Contact & Feedback', `<p>Thanks for using KitGully! Found a bug, have feedback, or want a new tool added? Reach out anytime.</p>
      <h2>Email</h2>
      <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:10px 0 20px">
        <a href="mailto:sriramraghava89@gmail.com" style="font-weight:700;color:var(--accent);font-size:15.5px">sriramraghava89@gmail.com</a>
        <button class="btn sm" id="cpEmail">Copy email</button>
      </div>
      <h2>Send Feedback</h2>
      <div class="card stack" style="max-width:560px;margin:10px 0 22px">
        <div class="row" style="flex-wrap:wrap">
          <label class="field" style="flex:1;min-width:150px"><span>TYPE</span><select class="inp" id="fbType"><option>General Feedback</option><option>Tool Request</option><option>Bug Report</option></select></label>
          <label class="field" style="flex:1;min-width:150px"><span>TOOL NAME (OPTIONAL)</span><input class="inp" id="fbTool" placeholder="e.g. PDF to PowerPoint"></label>
        </div>
        <label class="field"><span>YOUR MESSAGE</span><textarea class="inp" id="fbMsg" rows="4" placeholder="Share your feedback, bug details, or tool idea…"></textarea></label>
        <div class="row" style="flex-wrap:wrap">
          <button class="btn primary" id="fbSend">Send via Email</button>
          <button class="btn" id="fbCopy">Copy message</button>
        </div>
        <div class="note" style="margin:0">Opens your email app addressed to sriramraghava89@gmail.com (KitGully has no backend server).</div>
      </div>
      `],
    apps: ['Get the KitGully app', `<h2 style="margin-top:0;font-size:clamp(22px,3vw,30px);line-height:1.25">Now you can use KitGully offline, without a browser ✨</h2><p>Install the app and use KitGully like a normal app, with its own icon and window. The tools are the same as on this website and run on your device, mostly without internet (OCR and HEIC need it to download their libraries).</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin:18px 0 24px">
        <div class="card stack">
          <h2 style="margin:0">🤖 Android</h2>
          <p style="margin:0">For Android 8 and newer. 8.8 MB. Version 1.0.4.</p>
          <a class="btn primary" href="/downloads/KitGully-1.0.4.apk" download="KitGully-1.0.4.apk">Download APK</a>
          <div class="note" style="margin:0"><b>How to install:</b> open the downloaded file. If Android asks, allow <i>Install unknown apps</i> for your browser or Files app. If Google Play Protect warns that the app isn't from the Play Store, tap <i>More details → Install anyway</i>.</div>
        </div>
        <div class="card stack">
          <h2 style="margin:0">🪟 Windows 10 / 11</h2>
          ${APP_WIN_URL ? `<p style="margin:0">Installer for 64-bit Windows. About 118 MB.</p><a class="btn primary" href="${APP_WIN_URL}" target="_blank" rel="noopener">Download for Windows</a>
          <div class="note" style="margin:0"><b>How to install:</b> run the downloaded file. Windows may show <i>Windows protected your PC</i> because the app is new and not yet code-signed: click <i>More info → Run anyway</i>.</div>` : `<p style="margin:0">Installer for 64-bit Windows. 118 MB. Version 1.0.4.</p><button class="btn primary" id="winDl">Download for Windows</button><div class="note" id="winSt" style="margin:0" hidden></div>
          <div class="note" style="margin:0"><b>How to install:</b> run the downloaded <i>KitGully-Setup-1.0.4.exe</i>. Windows may show <i>Windows protected your PC</i> because the app is new and not yet code-signed: click <i>More info → Run anyway</i>.</div>`}
        </div>      </div>
      <h2>Is it safe?</h2><p>The apps contain exactly the same code as this website, with the same strict security rules, and don't upload your files. Only download them from this page. Android APK SHA-256 fingerprint, for checking the file: <code style="word-break:break-all">a41ca25a66e01f979ded7ab105f58a58e5102995eaf14ac7ab529627368ea7bb</code></p>`],
    terms: ['Terms of Use', `<p>Last updated 4 December 2026. By using KitGully you agree to these terms.</p>
      <h2>Free tools, provided as-is</h2><p>KitGully's tools are free and run in your own browser. They are provided "as is", without any warranty. We do our best to make them accurate, but we can't promise every result is correct, so check important results (for example legal, medical, financial or exam figures) yourself and keep a copy of your original files. KitGully is not liable for any loss or damage from using the tools.</p>
      <h2>Your files and your responsibility</h2><p>Your files are processed on your device and never uploaded to us. You are responsible for the files and text you use with KitGully, and you must have the right to use and change them. Don't use the tools to break the law or other people's rights. In particular, only unlock, edit or convert documents you own or have permission to change, and don't remove protection to copy someone else's copyrighted work.</p>
      <h2>Brands and trademarks</h2><p>Tool names mention products such as PDF, Word, Excel, PowerPoint, YouTube, WhatsApp, Instagram and X only to describe what a tool works with. KitGully is not affiliated with, endorsed by or sponsored by the owners of these brands. All trademarks belong to their owners. QR Code is a registered trademark of DENSO WAVE INCORPORATED.</p>
      <h2>Outside content</h2><p>Some tools show content from other services, such as public YouTube thumbnails, or send a request you build to an address you type (HTTP Client). That content belongs to its owners; ask them before reusing it.</p>
      <h2>Open-source software</h2><p>KitGully uses open-source libraries under their own licences. See <a href="#/credits">Credits</a>.</p>
      <h2>Changes and contact</h2><p>These terms may be updated; the date above shows the latest version. Questions? See the <a href="#/contact">Contact</a> page.</p>`],
    credits: ['Credits & Licences', `<p>KitGully is built on these open-source projects. Thank you to their authors.</p>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Project</th><th>Used for</th><th>Licence</th></tr></thead><tbody>
      <tr><td><a href="https://github.com/SiglumProject/siglum" target="_blank" rel="noopener">Siglum engine</a> (with xzwasm)</td><td>LaTeX Editor: runs TeX in the browser</td><td>MIT</td></tr>
<tr><td><a href="https://tug.org/texlive/" target="_blank" rel="noopener">TeX Live</a> via BusyTeX (downloaded when you first compile)</td><td>LaTeX Editor: the TeX programs, fonts and packages</td><td>GPL, LPPL and other free licences (each package keeps its own)</td></tr>
<tr><td><a href="https://pdf-lib.js.org" target="_blank" rel="noopener">pdf-lib</a></td><td>Creating and editing PDFs</td><td>MIT (includes tslib, Apache 2.0)</td></tr>
      <tr><td><a href="https://mozilla.github.io/pdf.js/" target="_blank" rel="noopener">PDF.js</a> by Mozilla</td><td>Reading and showing PDFs</td><td>Apache 2.0</td></tr>
      <tr><td>PDF.js extras: Adobe CMaps, Foxit and Liberation fonts, ICC profile, JBIG2, OpenJPEG, QCMS, QuickJS</td><td>PDF fonts, colours and images</td><td>BSD-3-Clause, BSD, GPL-2.0 with font exception, CC0, MIT, Apache 2.0</td></tr>
      <tr><td><a href="https://tesseract.projectnaptha.com" target="_blank" rel="noopener">Tesseract.js</a></td><td>OCR (reading text from images)</td><td>Apache 2.0</td></tr>
      <tr><td><a href="https://github.com/alexcorvi/heic2any" target="_blank" rel="noopener">heic2any</a> (with libheif and libde265)</td><td>Opening iPhone HEIC photos</td><td>MIT (libheif and libde265: LGPL-3.0, used unmodified)</td></tr>
      <tr><td><a href="https://fonts.google.com/specimen/Plus+Jakarta+Sans" target="_blank" rel="noopener">Plus Jakarta Sans</a> and <a href="https://fonts.google.com/specimen/JetBrains+Mono" target="_blank" rel="noopener">JetBrains Mono</a></td><td>Lettering</td><td>SIL Open Font License 1.1</td></tr>
      </tbody></table></div>
      <p>The full licence texts are kept with the libraries in the site's <code>vendor</code> folder, or on each project's page for libraries loaded from jsDelivr. Icons are simple SVG shapes drawn for KitGully in a Feather-like style.</p>
      <h2>Trademarks</h2><p>QR Code is a registered trademark of DENSO WAVE INCORPORATED. Other product names belong to their owners and are used only to describe what a tool works with; see the <a href="#/terms">Terms of Use</a>.</p>`],
    settings: ['Settings', `<div class="stack" style="max-width:420px"><div class="card"><div class="lbl2" style="margin-bottom:8px">Theme</div><div class="row"><button class="btn" data-theme="light">Light</button><button class="btn" data-theme="dark">Dark</button></div></div><div class="card"><div class="lbl2" style="margin-bottom:8px">History</div><button class="btn" id="clearHist">Clear recent and favorites</button></div></div>`],
  };
  const [title, body] = pages[name];
  document.title = `${title} | KitGully`;
  setCrumbs(`<a href="#/">Home</a><span class="sep"></span><span>${title}</span>`);
  view.innerHTML = `<h1 class="page-title">${title}</h1><div class="page-text">${body}</div>`;
  view.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => { document.documentElement.classList.toggle('dark', b.dataset.theme === 'dark'); store.set('theme', b.dataset.theme); toast('Theme: ' + b.dataset.theme); });
  const ch = $('#clearHist'); if (ch) ch.onclick = () => { recent = []; favs = []; store.set('recent', []); store.set('favs', []); toast('Cleared'); };
  const wd = $('#winDl'); if (wd) wd.onclick = () => downloadWindowsApp(wd, $('#winSt'));
  const ce = $('#cpEmail'); if (ce) ce.onclick = () => U.copy('sriramraghava89@gmail.com');
  const fbSend = $('#fbSend');
  if (fbSend) {
    const buildFb = () => {
      const type = $('#fbType').value, tool = $('#fbTool').value.trim(), msg = $('#fbMsg').value.trim();
      const sub = `[KitGully ${type}]${tool ? ' ' + tool : ''}`;
      const body = `Type: ${type}\n${tool ? 'Tool: ' + tool + '\n' : ''}\n${msg || '(Write your message here)'}`;
      return { sub, body };
    };
    fbSend.onclick = () => { const { sub, body } = buildFb(); location.href = `mailto:sriramraghava89@gmail.com?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`; };
    $('#fbCopy').onclick = () => { const { sub, body } = buildFb(); U.copy(`${sub}\n\n${body}`); };
  }
}

/* ---------- tool page ---------- */
let cleanup = null;
function renderTool(slug) {
  const t = TB.get(slug);
  if (!t) { view.innerHTML = `<div class="empty">Tool not found. <a href="#/" style="text-decoration:underline">Go home</a></div>`; return; }
  const c = CATS.find(x => x.id === t.cat);
  renderSidebar(t.cat);
  document.documentElement.style.setProperty('--cat', c.color);
  setMeta(`${t.name} | Free, No Upload | KitGully`, `${t.desc} Runs 100% in your browser — free, no sign-up, and your files never leave your device.`);
  setCrumbs(`<a href="#/">Home</a><span class="sep"></span><a href="#/c/${c.id}">${c.name}</a><span class="sep"></span><span>${U.esc(t.name)}</span>`);
  recent = [slug, ...recent.filter(s => s !== slug)].slice(0, 40); store.set('recent', recent);
  const isFav = favs.includes(slug);
  const related = TB.tools.filter(x => x !== t && x.cat === t.cat && (x.icon === t.icon || x.tags.some(g => t.tags.includes(g)))).sort((a, b) => a.pop - b.pop).slice(0, 4);
  view.innerHTML = `
    <div class="tool-hero"><span class="ticon" style="--c:${c.color}">${ico(t.icon)}</span><div class="grow"><h1>${U.esc(t.name)}</h1><p>${U.esc(t.desc)}</p></div>
      <button class="fav ${isFav ? 'on' : ''}" id="favBtn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">${ICONS.star}</svg>${isFav ? 'Saved' : 'Favorite'}</button></div>
    <div id="toolBody"></div>
    <div class="trust"><span>${lockIco}Runs entirely in your browser</span><span><span class="dot"></span>Files stay on your device</span><span>${ico('heart', 2).replace('<svg', '<svg width="14" height="14"')}Free to use</span></div>
    ${related.length ? `<div class="sec-h"><h2>Related tools</h2></div><div class="related">${related.map(pcard).join('')}</div>` : ''}`;
  $('#favBtn').onclick = () => {
    favs = favs.includes(slug) ? favs.filter(s => s !== slug) : [slug, ...favs]; store.set('favs', favs);
    const on = favs.includes(slug); $('#favBtn').classList.toggle('on', on); $('#favBtn').lastChild.textContent = on ? 'Saved' : 'Favorite';
  };
  const body = $('#toolBody');
  try {
    if (t.kind === 'transform') cleanup = renderTransform(t, body);
    else if (t.kind === 'reference') cleanup = renderReference(t, body);
    else cleanup = t.render(body, t) || null;
  } catch (e) { console.error(e); body.innerHTML = `<div class="note err">This tool failed to load: ${U.esc(e.message)}</div>`; }
}

/* option fields */
function optHTML(o) {
  const id = `o-${o.id}`, cls = o.wide ? 'field wide' : o.full ? 'field full' : 'field';
  if (o.type === 'check') return `<label class="check"><input type="checkbox" id="${id}" ${o.value ? 'checked' : ''}>${U.esc(o.label)}</label>`;
  let inner;
  if (o.type === 'select') inner = `<select class="inp" id="${id}">${o.options.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${U.esc(v)}" ${String(v) === String(o.value) ? 'selected' : ''}>${U.esc(l)}</option>`; }).join('')}</select>`;
  else if (o.type === 'textarea') inner = `<textarea class="inp" id="${id}" rows="${o.rows || 3}" placeholder="${U.esc(o.placeholder || '')}">${U.esc(o.value ?? '')}</textarea>`;
  else inner = `<input class="inp" id="${id}" type="${o.type || 'text'}" value="${U.esc(o.value ?? '')}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${o.step != null ? `step="${o.step}"` : ''} placeholder="${U.esc(o.placeholder || '')}" ${o.type === 'number' ? `style="width:${o.width || 90}px"` : o.width ? `style="width:${o.width}px"` : ''} spellcheck="false">`;
  return `<label class="${cls}"><span>${U.esc(o.label)}</span>${inner}</label>`;
}
function readOpts(t, el) {
  const o = {};
  (t.options || []).forEach(x => {
    const f = el.querySelector('#o-' + x.id);
    o[x.id] = x.type === 'check' ? f.checked : x.type === 'number' ? (f.value === '' ? (x.value ?? 0) : Number(f.value)) : f.value;
  });
  return o;
}
TB.optHTML = optHTML; TB.readOpts = readOpts;

function renderTransform(t, el) {
  const out = t.html ? '<div class="io out"></div>' : `<textarea class="io out ${t.wrap ? 'wrap' : ''}" readonly spellcheck="false"></textarea>`;
  el.innerHTML = `
    ${t.options && t.options.length ? `<div class="opts">${t.options.map(optHTML).join('')}</div>` : ''}
    <div class="panes ${t.noInput ? 'single' : ''}">
      ${t.noInput ? '' : `<div class="pane"><div class="pane-h"><span>${t.inLabel || 'INPUT'}</span><div class="pane-acts">
        ${t.file ? `<label class="btn sm">Open file<input type="file" hidden ${t.accept ? `accept="${t.accept}"` : ''}></label>` : ''}
        ${t.sample != null ? '<button class="btn sm" data-a="sample">Sample</button>' : ''}<button class="btn sm" data-a="clear">Clear</button></div></div>
        <textarea class="io in ${t.wrap ? 'wrap' : ''}" spellcheck="false" placeholder="${U.esc(t.placeholder || 'Paste or type here…')}"></textarea></div>`}
      <div class="pane"><div class="pane-h"><span>${t.outLabel || 'OUTPUT'}</span><div class="pane-acts">
        ${t.noInput ? `<button class="btn sm primary" data-a="gen">${t.rerun || 'Generate'}</button>` : t.rerun ? `<button class="btn sm primary" data-a="gen">${t.rerun}</button>` : ''}
        ${t.html ? '' : '<button class="btn sm" data-a="use">Use as input</button>'}
        <button class="btn sm" data-a="copy">Copy</button><button class="btn sm" data-a="dl">Download</button></div></div>
        ${out}<div class="note"></div></div>
    </div>`;
  if (t.noInput || t.html) el.querySelector('[data-a=use]')?.remove();
  const inp = el.querySelector('.io.in'), outEl = el.querySelector('.io.out'), note = el.querySelector('.note');
  let last = null, seq = 0, timer;
  const sample = () => typeof t.sample === 'function' ? t.sample() : t.sample;
  if (inp && t.sample != null) inp.value = sample();
  const run = async () => {
    const my = ++seq;
    const o = readOpts(t, el);
    try {
      let r = await t.run(inp ? inp.value : '', o, el);
      if (my !== seq) return;
      if (r == null) r = '';
      if (typeof r === 'string') r = { out: r };
      last = r;
      if (t.html) outEl.innerHTML = r.html ?? U.esc(r.out ?? ''); else outEl.value = r.out ?? '';
      note.className = 'note'; note.innerHTML = r.note ? r.note : '';
    } catch (e) {
      if (my !== seq) return;
      last = null;
      if (t.html) outEl.innerHTML = ''; else outEl.value = '';
      note.className = 'note err'; note.textContent = e.message || String(e);
    }
  };
  /* wait longer before re-running on very large input, so typing into a huge paste doesn't freeze the page every keystroke */
  const schedule = () => { clearTimeout(timer); const n = inp ? inp.value.length : 0; timer = setTimeout(run, n > 1e6 ? 1200 : n > 2e5 ? 500 : 120); };
  inp && inp.addEventListener('input', schedule);
  el.querySelectorAll('.opts input, .opts select, .opts textarea').forEach(f => f.addEventListener(f.type === 'checkbox' || f.tagName === 'SELECT' ? 'change' : 'input', schedule));
  el.addEventListener('click', e => {
    const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy) { U.copy(c.dataset.copy); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'sample') { inp.value = sample(); run(); }
    else if (a === 'clear') { inp.value = ''; run(); inp.focus(); }
    else if (a === 'gen') run();
    else if (a === 'use') { if (inp && last?.out != null) { inp.value = last.out; run(); } }
    else if (a === 'copy') { const txt = last?.copy ?? last?.out ?? outEl.innerText ?? ''; if (txt) U.copy(txt); }
    else if (a === 'dl') {
      if (last?.download) U.download(last.download.name, last.download.data, last.download.mime);
      else U.download((t.filename || t.slug + '.txt'), last?.out ?? outEl.innerText ?? '');
    }
  });
  const fileIn = el.querySelector('input[type=file]');
  if (fileIn) fileIn.onchange = async () => {
    const f = fileIn.files[0]; if (!f) return;
    const ctx = { setInput: v => { inp.value = v; }, run, opts: () => readOpts(t, el), setResult: r => { last = r; outEl.value = r.out; note.className = 'note'; note.innerHTML = r.note || ''; } };
    try { if (t.onFile) await t.onFile(f, ctx); else { inp.value = await U.readFile(f); run(); } }
    catch (e) { note.className = 'note err'; note.textContent = e.message; }
    fileIn.value = '';
  };
  run();
  return () => clearTimeout(timer);
}

function renderReference(t, el) {
  const { cols, rows, copyCol = 0 } = typeof t.ref === 'function' ? t.ref() : t.ref;
  el.innerHTML = `<div class="opts"><label class="field wide"><span>SEARCH</span><input class="inp" id="refQ" placeholder="Filter ${rows.length} entries" spellcheck="false"></label><span class="note" style="margin:0">Click a row to copy “${U.esc(cols[copyCol])}”.</span></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th>${U.esc(c)}</th>`).join('')}</tr></thead><tbody id="refBody"></tbody></table></div>`;
  const body = el.querySelector('#refBody');
  const draw = (qq) => {
    const f = rows.filter(r => !qq || r.join(' ').toLowerCase().includes(qq));
    body.innerHTML = f.map(r => `<tr class="click" data-copy="${U.esc(r[copyCol])}">${r.map((c, i) => `<td class="${i === copyCol || (t.monoCols || []).includes(i) ? 'm' : ''}">${U.esc(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" style="text-align:center;color:var(--ink-3);padding:24px">No matches</td></tr>`;
  };
  draw('');
  el.querySelector('#refQ').oninput = e => draw(e.target.value.trim().toLowerCase());
  body.onclick = e => { const tr = e.target.closest('tr[data-copy]'); if (tr) U.copy(tr.dataset.copy); };
}

/* ---------- router ---------- */
function route() {
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  /* hash routes (#/t/x) inside the app; real paths (/t/x/) when arriving from search engines or the sitemap */
  const h = location.hash.replace(/^#/, '') || (location.pathname.match(/^\/(t|c)\/[^/]+/) || [])[0] || '/';
  const [, a, b] = h.split('/');
  if (a === 't') renderTool(b);
  else if (a === 'c') renderCategory(b);
  else if (a === 'recent') renderList('Recent', recent, 'Tools you open will show up here.');
  else if (a === 'favorites') renderList('Favorites', favs, 'Press “Favorite” on any tool to save it here.');
  else if (['privacy', 'contact', 'settings', 'terms', 'credits', 'apps'].includes(a)) renderPage(a);
  else renderHome();
  const fs = $('#footSlot'); if (fs && !fs.innerHTML) fs.innerHTML = siteFooter();
  window.scrollTo(0, 0);
  if (pendingScroll) { const id = pendingScroll; pendingScroll = null; setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 0); }
}
let pendingScroll = null;
document.addEventListener('click', e => {
  const s = e.target.closest('[data-scroll]'); if (s) pendingScroll = s.dataset.scroll;
});
window.addEventListener('hashchange', route);

/* ---------- chrome ---------- */
$('#themeBtn').onclick = () => { const d = document.documentElement.classList.toggle('dark'); store.set('theme', d ? 'dark' : 'light'); };

let sel = 0, pres = [];
function renderPalette() {
  const v = $('#pInput').value.trim().toLowerCase();
  const score = t => { const n = t.name.toLowerCase(); return n.startsWith(v) ? 0 : n.includes(v) ? 1 : 2; };
  pres = TB.tools.filter(t => !v || (t.name + ' ' + t.desc + ' ' + t.tags.join(' ')).toLowerCase().includes(v)).sort((a, b) => score(a) - score(b) || a.pop - b.pop).slice(0, 14);
  sel = Math.min(sel, Math.max(pres.length - 1, 0));
  $('#pList').innerHTML = pres.map((t, i) => `<li class="${i === sel ? 'sel' : ''}" data-i="${i}"><span class="ticon" style="--c:${catOf(t.cat).color}">${ico(t.icon)}</span>${U.esc(t.name)}<small>${U.esc(t.desc)}</small></li>`).join('') || '<li>No results</li>';
  $('#pList .sel')?.scrollIntoView({ block: 'nearest' });
}
function openPalette() { $('#paletteBg').classList.add('open'); $('#pInput').value = ''; sel = 0; renderPalette(); $('#pInput').focus(); }
function closePalette() { $('#paletteBg').classList.remove('open'); }
const go = t => { closePalette(); location.hash = '#/t/' + t.slug; };
$('#openPalette').onclick = openPalette;
$('#paletteBg').onclick = e => { if (e.target.id === 'paletteBg') closePalette(); };
$('#pInput').oninput = () => { sel = 0; renderPalette(); };
$('#pList').onclick = e => { const li = e.target.closest('li[data-i]'); if (li) go(pres[+li.dataset.i]); };
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (!$('#paletteBg').classList.contains('open')) return;
  if (e.key === 'Escape') closePalette();
  else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, pres.length - 1); renderPalette(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); renderPalette(); }
  else if (e.key === 'Enter' && pres[sel]) go(pres[sel]);
});

TB.CATS = CATS;
route();
})();

/* Buttons that open the search popup (no inline onclick, so the security policy can block inline scripts) */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-click]'); if (!b) return; e.preventDefault(); const t = document.getElementById(b.dataset.click); if (t) t.click(); });
