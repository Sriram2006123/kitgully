/* KitGully app: routing, catalog page, tool pages, palette. */
'use strict';
(function () {
const $ = s => document.querySelector(s);
const view = $('#view');

const CATS = [
  { id: 'images', name: 'Images', color: 'var(--blue)', icon: 'image', blurb: 'Compress, resize, crop, convert and edit images. Your files never leave your device.', glyph: '▣',
    feat: ['ai-background-remover', 'image-compressor', 'image-resizer'],
    pop: ['crop-image', 'compress-image-to-target-size-kb', 'passport-photo-maker', 'image-converter', 'remove-background-color', 'social-media-image-resizer', 'meme-generator', 'add-watermark-to-image', 'image-color-picker', 'gif-maker', 'adjust-image'] },
  { id: 'pdf', name: 'PDF', color: 'var(--coral)', icon: 'pdf', blurb: 'Merge, split, convert, sign and edit PDFs. Your files never leave your device.', glyph: '¶',
    feat: ['merge-pdf', 'split-pdf', 'sign-pdf'],
    pop: ['pdf-to-target-size', 'word-to-pdf', 'powerpoint-to-pdf', 'excel-to-pdf', 'compress-pdf', 'pdf-to-images', 'images-to-pdf', 'rotate-pdf', 'organize-pdf', 'pdf-to-text'] },
  { id: 'data', name: 'Data', color: 'var(--acid)', icon: 'db', blurb: 'Convert, clean and chart CSV, Excel, JSON and XML right in your browser.', glyph: '▤', feat: ['csv-to-json', 'excel-to-csv', 'chart-maker'], pop: ['json-to-csv', 'csv-to-excel', 'csv-viewer', 'pivot-table-generator', 'xml-to-json', 'csv-remove-duplicates', 'csv-merger', 'csv-to-markdown-table'] },
  { id: 'developer', name: 'Developer', color: 'var(--lavender)', icon: 'braces', blurb: 'Formatters, encoders, decoders, generators and references.', glyph: '{}',
    feat: ['regex-tester', 'diff-checker', 'jwt-decoder'],
    pop: ['json-to-go-struct', 'binary-to-decimal-converter', 'json-formatter', 'uuid-generator', 'base64-encoder', 'timestamp-converter', 'color-picker', 'mock-data-generator', 'contrast-checker', 'url-cleaner'] },
  { id: 'text', name: 'Text', color: 'var(--yellow)', icon: 'text', blurb: 'Count, clean, convert, sort and style any text.', glyph: 'Aa',
    feat: ['word-counter', 'case-converter', 'markdown-preview'],
    pop: ['character-counter', 'remove-duplicate-lines', 'sort-lines', 'find-and-replace', 'lorem-ipsum-generator', 'fancy-text-generator', 'number-to-words', 'readability-score'] },
  { id: 'design', name: 'Design', color: 'var(--pink)', icon: 'palette', blurb: 'Colour palettes, gradients, CSS generators and SVG makers for designers and developers.', glyph: '◐', feat: ['color-palette-generator', 'css-gradient-generator', 'box-shadow-generator'], pop: ['color-converter', 'svg-optimizer', 'glassmorphism-generator', 'tailwind-color-scale-generator', 'css-animation-generator', 'color-blindness-simulator', 'mesh-gradient-generator', 'aspect-ratio-calculator'] },
  { id: 'files', name: 'Files', color: 'var(--orange)', icon: 'file', blurb: 'Zip, unzip, rename, split, compare and inspect files. Your files never leave your device.', glyph: '▢', feat: ['workflow-builder', 'zip-file-creator', 'zip-extractor', 'file-type-detector'], pop: ['batch-file-renamer', 'file-to-base64', 'text-encoding-converter', 'checksum-verifier', 'duplicate-file-finder', 'folder-size-analyzer', 'file-splitter', 'tar-extractor'] },
  { id: 'utilities', name: 'Utilities', color: 'var(--cyan)', icon: 'wrench', blurb: 'Calculators, converters, timers and everyday helpers.', glyph: '±',
    feat: ['unit-converter', 'age-calculator', 'stopwatch'],
    pop: ['land-area-converter-india', 'length-converter', 'week-number-calculator', 'percentage-calculator', 'date-difference-calculator', 'time-zone-converter', 'bmi-calculator', 'random-number-generator', 'countdown-timer', 'tip-calculator', 'scientific-calculator'] },
  { id: 'business', name: 'Business', color: 'var(--mint)', icon: 'briefcase', blurb: 'Invoices, quotations, payslips, loan and investment calculators, pricing, tax and business metrics.', glyph: '◆', feat: ['invoice-generator', 'quotation-maker', 'payslip-generator'], pop: ['rent-receipt-generator', 'sip-calculator', 'emi-calculator', 'upi-qr-code-generator', 'privacy-policy-generator', 'loan-calculator', 'compound-interest-calculator', 'mortgage-calculator', 'profit-margin-calculator', 'vat-calculator', 'break-even-calculator', 'roi-calculator', 'amortization-schedule', 'salary-to-hourly-converter', 'business-days-calculator'] },
  { id: 'social', name: 'Social', color: 'var(--magenta)', icon: 'heart', blurb: 'Character counters, hashtags, link builders, YouTube helpers and SEO tags.', glyph: '♥', feat: ['x-twitter-character-counter', 'hashtag-generator', 'meta-tag-generator'], pop: ['social-media-character-counter', 'caption-formatter', 'thread-splitter', 'youtube-thumbnail-downloader', 'whatsapp-link-generator', 'emoji-picker', 'link-in-bio-page-generator', 'giveaway-winner-picker'] },
  { id: 'security', name: 'Security', color: 'var(--indigo)', icon: 'shield', blurb: 'Passwords, encryption, checks and privacy helpers.', glyph: '#',
    feat: ['password-generator', 'password-strength-checker', 'text-encryption'],
    pop: ['passphrase-generator', 'file-encryption', 'vigenere-cipher', 'password-entropy-calculator', 'credit-card-validator', 'exif-viewer', 'pin-generator', 'string-obfuscator'] },
  { id: 'media', name: 'Media', color: 'var(--teal)', icon: 'play', blurb: 'Record your screen, voice or webcam, edit audio and make GIFs from video.', glyph: '▶', feat: ['screen-recorder', 'audio-trimmer', 'video-to-gif'], pop: ['voice-recorder', 'audio-converter', 'video-trimmer', 'video-to-audio', 'speech-to-text', 'microphone-test', 'online-metronome', 'guitar-tuner'] },
  { id: 'student', name: 'Student', color: 'var(--sky)', icon: 'grad', blurb: 'CGPA calculator, CGPA to percentage, target CGPA, attendance and marks.', glyph: 'G', feat: ['application-form-assistant', 'cgpa-calculator', 'cgpa-to-percentage-converter', 'target-cgpa-calculator'], pop: ['sgpa-calculator', 'final-grade-calculator', 'attendance-calculator', 'percentage-to-cgpa-converter', 'marks-percentage-calculator'] },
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
const menu = $('#kitNav'), browse = $('#browse');
const arrowUp = '<svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15 15 5M5 5h10v10"/></svg>';
const toolCount = n => n.toLocaleString('en-US');
function renderDirectory(activeCat) {
  const category = activeCat ? catOf(activeCat) : null;
  browse.querySelector('span').textContent = category ? category.name : 'All tools';
  $('.kg-nav').querySelectorAll('a').forEach(a => a.classList.toggle('here',a.hash === location.hash));
  $('#catNav').innerHTML = CATS.map(c=>`<a href="#/c/${c.id}" style="--c:${c.color}" ${c===category?'aria-current="page"':''}>${ico(c.icon,1.85)}${c.name}<small>${catTools(c.id).length}</small></a>`).join('')+
    `<a class="kg-every" href="#/all">All ${toolCount(TB.tools.length)} tools ${arrowUp}</a>`;
}
function showMenu(open) {
  menu.hidden = !open;
  browse.setAttribute('aria-expanded', String(open));
}
function dismissMenu() {
  showMenu(false);
  browse.focus({preventScroll:true});
}
browse.onclick = () => {
  showMenu(menu.hidden);
  if(!menu.hidden) $('#catNav a').focus({preventScroll:true});
};
$('#kgClose').onclick = dismissMenu;
document.addEventListener('click', e => {
  if(!menu.hidden && !browse.contains(e.target) && (!menu.contains(e.target) || e.target.closest('a'))) showMenu(false);
});
document.addEventListener('focusin',e=>{
  if(!menu.hidden && !menu.contains(e.target) && e.target!==browse) showMenu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !menu.hidden) dismissMenu();
});
$('.kg-skip').onclick=e=>{e.preventDefault();$('#kgMain').focus();};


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
  renderDirectory(c.id);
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

/* Home and tool directory */
const picks = new Map([
  ['merge-pdf',['#ff6347','Merge PDF','Combine multiple PDFs into one file.']],
  ['image-compressor',['#429cfa','Image Compressor','Reduce image size while keeping detail.']],
  ['json-formatter',['#9e6cf3','JSON Formatter','Format, validate and clean up JSON.']],
  ['qr-code-generator',['#52be7b','QR Code Generator','Turn a link or text into a QR code.']],
  ['word-counter',['#fb9c3b','Word Counter','Count words, characters and reading time.']],
  ['color-palette-generator',['#f465b3','Color Palette','Create a set of matching colors.']],
  ['password-generator',['#9cbd32','Password Generator','Generate strong, random passwords.']],
  ['photo-editor',['#4380ff','Photo Editor','Crop, adjust and enhance photos.']]
]);
const popularTools=[...picks.keys()].map(TB.get).filter(Boolean);
const catalog=[...popularTools,...TB.tools.filter(t=>!picks.has(t.slug))];
const filters=['popular','pdf','images','developer','design','text','all'];
const filterName = key => key==='popular' ? 'Popular' : key==='all' ? 'All tools' : catOf(key).name;
function tile(t) {
  const c=catOf(t.cat), pick=picks.get(t.slug);
  const visual=pick
    ? `<span aria-hidden="true" class="kg-model kg-model-${popularTools.indexOf(t)}"></span>`
    : `<span aria-hidden="true" class="kg-glyph">${ico(t.icon,1.8)}</span>`;
  return `<article class="kg-tile" style="--tone:${pick?.[0]||c.color}">
    <a href="#/t/${t.slug}" aria-label="${U.esc(t.name)}">
      ${visual}
      <div class="kg-caption"><h3>${U.esc(pick?.[1]||t.name)}${arrowUp}</h3>
        <p>${U.esc(pick?.[2]||t.desc)}</p></div>
    </a>
    <button type="button" class="kg-star" data-save="${t.slug}" aria-label="Favorite ${U.esc(t.name)}" aria-pressed="${favs.includes(t.slug)}">${ico('star',1.7)}</button>
  </article>`;
}
function renderHome(all=false) {
  renderDirectory(null);
  const total=toolCount(TB.tools.length);
  setMeta(`KitGully Studio | ${total} Free Online Tools`,`${total} free browser tools for images, PDFs, code, data, design and more. Your files stay on your device.`);
  setCrumbs('');
  document.documentElement.style.setProperty('--cat','var(--accent)');
  view.innerHTML=`<section class="kg-intro" aria-labelledby="kit-title">
    <div class="studio-sky" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="kg-copy">
      <h1 id="kit-title">A thousand tools.<br><span>One workspace.</span></h1>
      <p>Free tools for PDFs, images, code and more.<br> No sign-up. Your files stay on your device.</p>
    </div>
    <div class="kg-launch">
      <div class="kg-query">
        ${$('#openPalette svg').outerHTML}
        <input type="search" id="homeQ" placeholder="Search ${total} tools" autocomplete="off" aria-label="Search tools" role="combobox" aria-autocomplete="list" aria-controls="kgSuggest" aria-expanded="false">
        <kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd>
        <div id="kgSuggest" role="listbox" aria-label="Suggestions" hidden></div>
      </div>
      <button id="kgFile" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5M4 15v4q0 1 1 1h14q1 0 1-1v-4"/></svg>Choose a file</button>
    </div>
  </section>
  <section class="kg-library" aria-label="Tools">
    <div class="kg-tabs">
      <div id="kgTabs" role="group" aria-label="Filter tools">
        ${filters.map(key=>`<button data-tab="${key}">${key==='popular'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 22C3 21 2 14 6 8q.3 3 2 4 4-6 2-10 7 2 7 10 2-1 2-4 5 11-5 14-2 0-3 0Z"/></svg>':key==='all'?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="5" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="19" r="1"/><path d="M10 5h10m-10 7h10m-10 7h10"/></svg>':ico(catOf(key).icon,1.8)}${filterName(key)}</button>`).join('')}
      </div>
      <div class="kg-switch" role="group" aria-label="Layout">
        <button data-layout="grid" aria-label="Grid view" title="Grid view"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.2"/></svg></button>
        <button data-layout="list" aria-label="List view" title="List view"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
      </div>
    </div>
    <div id="kgCount" role="status"></div>
    <div id="kgGallery"></div>
    <div class="kg-next"><button id="kgMore"></button></div>
  </section>`;
  KitPicker.bind($('#kgFile'),$('.kg-intro'));
  const inp=$('#homeQ'), suggest=$('#kgSuggest'), gallery=$('#kgGallery'), more=$('#kgMore');
  let filter=all?'all':'popular', limit=24, results=[], choice=-1;
  function layout(mode){
    gallery.classList.toggle('kg-rows',mode==='list');
    document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===mode)));
  }
  layout(store.get('display','grid'));
  $('.kg-switch').onclick=e=>{
    const mode=e.target.closest('[data-layout]')?.dataset.layout;
    if(mode){layout(mode);store.set('display',mode);}
  };

  const smallInput = matchMedia('(max-width: 430px)');
  const setPlaceholder = ()=>{inp.placeholder=smallInput.matches ? 'Search tools' : "Search "+total+" tools";};
  setPlaceholder();
  smallInput.addEventListener('change',setPlaceholder);
  cleanup=()=>smallInput.removeEventListener('change',setPlaceholder);
  const close=()=>{
    suggest.hidden=true; choice=-1;
    inp.setAttribute('aria-expanded','false');
    inp.removeAttribute('aria-activedescendant');
  };
  const jump=()=>{ if(!inp.isConnected)return; close(); $('.kg-library').scrollIntoView({block:'start'}); };
  const draw=()=>{
    const subset=results.slice(0,limit);
    gallery.innerHTML=subset.map(tile).join('') || '<div class="empty">No matching tools. Try a shorter name or another category.</div>';
    const left=results.length-subset.length;
    more.hidden=!left && filter==='all' && !inp.value.trim();
    more.textContent=left ? `Show ${Math.min(24,left)} more` : `Browse all ${total} tools →`;
    $('#kgCount').textContent=results.length.toLocaleString('en-US') + (results.length===1?' tool':' tools');
  };
  function refresh() {
    close();
    const q=inp.value.trim().toLowerCase();
    limit=24;
    if(q) {
      const words=q.split(/\s+/);
      const score=t=>t.name.toLowerCase().startsWith(q)?0:t.name.toLowerCase().includes(q)?1:2;
      results=catalog.filter(t=>{const s=`${t.name} ${t.desc} ${t.tags.join(' ')} ${t.cat}`.toLowerCase();return words.every(w=>s.includes(w));})
        .sort((a,b)=>score(a)-score(b)||a.pop-b.pop);
      suggest.innerHTML=results.slice(0,5).map((t,i)=>`<a href="#/t/${t.slug}" id="kgOption${i}" role="option" aria-selected="false">${U.esc(t.name)}<small>${catOf(t.cat).name}</small></a>`).join('')||'<p>No matching tools</p>';
      if(document.activeElement===inp) {suggest.hidden=false;inp.setAttribute('aria-expanded','true');}
    } else results=filter==='popular'?popularTools:filter==='all'?catalog:catalog.filter(t=>t.cat===filter);
    $('#kgTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===(q?'all':filter))));
    draw();
  }
  inp.oninput=refresh;
  inp.onfocus=()=>{ if(inp.value.trim()) refresh(); };
  $('.kg-query').onfocusout=e=>{ if(!e.currentTarget.contains(e.relatedTarget)) close(); };
  inp.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();inp.value='';refresh();return;}
    if(!results.length||!inp.value.trim())return;
    const size=Math.min(results.length,5);
    if(e.key==='Enter'){ e.preventDefault();location.hash='#/t/'+results[Math.max(0,choice)].slug; }
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();
      choice=choice<0?(e.key==='ArrowDown'?0:size-1):(choice+(e.key==='ArrowDown'?1:-1)+size)%size;
      inp.setAttribute('aria-activedescendant','kgOption'+choice);
      const active=suggest.children[choice];
      if(active.offsetTop<suggest.scrollTop) suggest.scrollTop=active.offsetTop;
      if(active.offsetTop+active.offsetHeight>suggest.scrollTop+suggest.clientHeight)
        suggest.scrollTop=active.offsetTop+active.offsetHeight-suggest.clientHeight;
      [...suggest.children].forEach((el,i)=>el.setAttribute('aria-selected',String(i===choice)));
    }
  };
  $('#kgTabs').onclick=e=>{
    const b=e.target.closest('[data-tab]'); if(!b)return;
    const strip=$('#kgTabs');
    const delta=b.getBoundingClientRect().left-strip.getBoundingClientRect().left;
    if(delta<0 || delta+b.offsetWidth>strip.clientWidth-12)
      strip.scrollBy({left:delta-(strip.clientWidth-b.offsetWidth)/2});
    filter=b.dataset.tab; inp.value=''; refresh();
  };
  more.onclick=()=>{
    if(limit>=results.length){ filter='all';inp.value='';refresh();jump();return; }
    const start=limit;limit+=24;draw();gallery.children[start]?.querySelector('a').focus({preventScroll:true});
  };
  gallery.onclick=e=>{
    const b=e.target.closest('[data-save]');if(!b)return;
    const slug=b.dataset.save;
    favs=favs.includes(slug)?favs.filter(x=>x!==slug):[slug,...favs];
    store.set('favs',favs);b.setAttribute('aria-pressed',String(favs.includes(slug)));
  };
  refresh();
  if(all) requestAnimationFrame(jump);
}

function renderPlayground(){
  renderDirectory(null);
  setCrumbs('<a href="#/">Home</a><span class="sep"></span>Playground');
  document.title='Playground | KitGully';
  view.innerHTML=`<h1 class="page-title">Playground</h1><div class="play"><div class="play-tabs" id="playTabs"><button data-p="pw" class="on">Password</button><button data-p="gr">Gradient</button><button data-p="tx">Text case</button></div><div class="play-body" id="playBody"></div></div>`;
  playground();
}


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
  return `<footer class="site-foot"><div class="sf-in"><div>${$('.kg-bar .kg-brand').outerHTML}<p>${TB.tools.length} free tools that run in your browser. No sign-up, and your files never leave your device.</p></div>
    <div class="sf-cols"><div><h4>Tools</h4>${CATS.slice(0, half).map(c => `<a href="#/c/${c.id}">${c.name}</a>`).join('')}</div><div><h4>&nbsp;</h4>${CATS.slice(half).map(c => `<a href="#/c/${c.id}">${c.name}</a>`).join('')}</div>
    <div><h4>KitGully</h4><a href="#/recent">Recent</a><a href="#/favorites">Favorites</a><a href="#/settings">Settings</a><a href="#/apps" class="get-app">Get the app</a><a href="#/privacy">Privacy</a><a href="#/terms">Terms</a><a href="#/credits">Credits</a><a href="#/contact">Contact</a></div></div>
    <div class="sf-bottom"><span>© ${new Date().getFullYear()} KitGully · Made for everyone, free.</span></div></div></footer>`;
}

/* ---------- list pages ---------- */
function renderList(title, slugs, emptyMsg) {
  renderDirectory(null);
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
  renderDirectory(null);
  const pages = {
    privacy: ['Privacy', `<p>Every tool on KitGully runs entirely inside your browser. Text you paste and files you open are processed on your device and are never uploaded to a server.</p><p>The LaTeX Editor downloads the free TeX programs and any LaTeX packages your document needs from packages.siglum.org (the Siglum project&#39;s server) the first time they are needed, then keeps them in your browser. Like any download, that server sees your IP address and which packages are requested. Your documents themselves are never sent.</p><p>The AI Background Remover (also a Workflow Builder step) downloads its engine from cdn.jsdelivr.net and its model from huggingface.co the first time you use it, then keeps the model in your browser. Those servers see your IP address, but never your photo.</p><h2>What is stored</h2><p>Your recently used tools, favorites and theme choice are saved in your browser's local storage so they survive a reload. Workflows you save are kept there too, and so are your Application Form Assistant details, but only if you tick the box to remember them. Clear your site data to remove them.</p><h2>Network access</h2><p>No tool sends your data anywhere, with one exception you trigger yourself: the HTTP Client sends the request you build to the address you type.</p><h2>Open-source libraries</h2><p>The PDF tools use <b>pdf-lib</b> (MIT licence) and Mozilla's <b>pdf.js</b> (Apache 2.0 licence). Both are stored with the site in the <code>vendor</code> folder and run in your browser.</p>`],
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
          <p style="margin:0">For Android 8 and newer. 9.0 MB. Version 1.0.5.</p>
          <a class="btn primary" href="/downloads/KitGully-1.0.5.apk" download="KitGully-1.0.5.apk">Download APK</a>
          <div class="note" style="margin:0"><b>How to install:</b> open the downloaded file. If Android asks, allow <i>Install unknown apps</i> for your browser or Files app. If Google Play Protect warns that the app isn't from the Play Store, tap <i>More details → Install anyway</i>.</div>
        </div>
        <div class="card stack">
          <h2 style="margin:0">🪟 Windows 10 / 11</h2>
          ${APP_WIN_URL ? `<p style="margin:0">Installer for 64-bit Windows. About 118 MB.</p><a class="btn primary" href="${APP_WIN_URL}" target="_blank" rel="noopener">Download for Windows</a>
          <div class="note" style="margin:0"><b>How to install:</b> run the downloaded file. Windows may show <i>Windows protected your PC</i> because the app is new and not yet code-signed: click <i>More info → Run anyway</i>.</div>` : `<p style="margin:0">Installer for 64-bit Windows. 118 MB. Version 1.0.5.</p><button class="btn primary" id="winDl">Download for Windows</button><div class="note" id="winSt" style="margin:0" hidden></div>
          <div class="note" style="margin:0"><b>How to install:</b> run the downloaded <i>KitGully-Setup-1.0.5.exe</i>. Windows may show <i>Windows protected your PC</i> because the app is new and not yet code-signed: click <i>More info → Run anyway</i>.</div>`}
        </div>      </div>
      <h2>Is it safe?</h2><p>The apps contain exactly the same code as this website, with the same strict security rules, and don't upload your files. Only download them from this page. Android APK SHA-256 fingerprint, for checking the file: <code style="word-break:break-all">e9f4cfd8edab6d2a3588273c13d1727b9e97774268c3ea803107baa6525768fb</code></p>`],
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
      <tr><td><a href="https://onnxruntime.ai" target="_blank" rel="noopener">ONNX Runtime Web</a></td><td>AI Background Remover: runs the model in the browser</td><td>MIT</td></tr>
      <tr><td><a href="https://huggingface.co/onnx-community/ormbg-ONNX" target="_blank" rel="noopener">ormbg</a> and <a href="https://huggingface.co/Xenova/modnet" target="_blank" rel="noopener">MODNet</a></td><td>AI Background Remover: the models that find the subject</td><td>Apache 2.0</td></tr>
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
  const ch = $('#clearHist'); if (ch) ch.onclick = () => { recent = []; favs = []; store.set('recent', []); store.set('favs', []);  toast('Cleared'); };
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
  renderDirectory(t.cat);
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
TB.optHTML = optHTML; TB.readOpts = readOpts; TB.store = store;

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
  showMenu(false);
  if ($('#paletteBg').classList.contains('open')) closePalette();
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  /* hash routes (#/t/x) inside the app; real paths (/t/x/) when arriving from search engines or the sitemap */
  const h = location.hash.replace(/^#/, '') || (location.pathname.match(/^\/(t|c)\/[^/]+/) || [])[0] || '/';
  const [, a, b] = h.split('/');
  document.body.classList.toggle('kg-home', !a || a==='all');
  if (a === 't') renderTool(b);
  else if (a === 'c') renderCategory(b);
  else if (a === 'playground') renderPlayground();
  else if (a === 'recent') renderList('Recent', recent, 'Tools you open will show up here.');
  else if (a === 'favorites') renderList('Favorites', favs, 'Press “Favorite” on any tool to save it here.');
  else if (['privacy', 'contact', 'settings', 'terms', 'credits', 'apps'].includes(a)) renderPage(a);
  else renderHome(a==='all');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(document.body).backgroundColor);
  const fs = $('#footSlot'); if (fs && !fs.innerHTML) fs.innerHTML = siteFooter();
  window.scrollTo({top:0,behavior:'instant'});
  if (pendingScroll) { const id = pendingScroll; pendingScroll = null; setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 0); }
}
let pendingScroll = null;
document.addEventListener('click', e => {
  const s = e.target.closest('[data-scroll]'); if (s) pendingScroll = s.dataset.scroll;
});
window.addEventListener('hashchange', route);

/* ---------- chrome ---------- */
function labelThemeButton(){
  const next=document.documentElement.classList.contains('dark')?'light':'dark';
  const button=$('#themeBtn');
  button.title='Switch to '+next+' mode';
  button.setAttribute('aria-label',button.title);
}
labelThemeButton();
new MutationObserver(labelThemeButton).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
$('#themeBtn').onclick = () => {
  const dark = document.documentElement.classList.toggle('dark');
  store.set('theme', dark ? 'dark' : 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(document.body).backgroundColor);
};

let sel = 0, pres = [];
function renderPalette() {
  const v = $('#pInput').value.trim().toLowerCase();
  const score = t => { const n = t.name.toLowerCase(); return n.startsWith(v) ? 0 : n.includes(v) ? 1 : 2; };
  pres = TB.tools.filter(t => !v || (t.name + ' ' + t.desc + ' ' + t.tags.join(' ')).toLowerCase().includes(v)).sort((a, b) => score(a) - score(b) || a.pop - b.pop).slice(0, 14);
  sel = Math.min(sel, Math.max(pres.length - 1, 0));
  $('#pList').innerHTML = pres.map((t, i) => `<li class="${i === sel ? 'sel' : ''}" data-i="${i}"><span class="ticon" style="--c:${catOf(t.cat).color}">${ico(t.icon)}</span>${U.esc(t.name)}<small>${U.esc(t.desc)}</small></li>`).join('') || '<li>No results</li>';
  $('#pList .sel')?.scrollIntoView({ block: 'nearest' });
}
let lastFocus;
function openPalette() { lastFocus = document.activeElement; showMenu(false); $('#app').inert = true; $('#paletteBg').classList.add('open'); $('#pInput').value = ''; sel = 0; renderPalette(); $('#pInput').focus(); }
function closePalette() { $('#app').inert = false; lastFocus?.focus({preventScroll:true}); $('#paletteBg').classList.remove('open'); }
const go = t => { closePalette(); location.hash = '#/t/' + t.slug; };
$('#openPalette').onclick = openPalette;
$('#paletteBg').onclick = e => { if (e.target.id === 'paletteBg') closePalette(); };
$('#pInput').oninput = () => { sel = 0; renderPalette(); };
$('#pList').onclick = e => { const li = e.target.closest('li[data-i]'); if (li) go(pres[+li.dataset.i]); };
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const search=$('#homeQ');
    if(search && !$('#paletteBg').classList.contains('open')) {
      showMenu(false);
      search.focus({preventScroll:true});
      search.select();
      search.scrollIntoView({block:'center'});
    } else openPalette();
    return;
  }
  if (!$('#paletteBg').classList.contains('open')) return;
  if (e.key === 'Tab') { e.preventDefault(); $('#pInput').focus(); }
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
