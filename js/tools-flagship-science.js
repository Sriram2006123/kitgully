/* Flagship science apps: graphing calculator, calculus tools, interactive periodic table, molar mass,
   resistor colour code and unit circle. Maths expressions are parsed by hand (no eval, so the CSP stays strict). */
'use strict';
(function () {
const add = o => TB.add(Object.assign({ cat: 'science', icon: 'cube', tags: ['SCIENCE'] }, o));
const sig = (v, p = 8) => { if (!isFinite(v)) return '—'; if (Math.abs(v) < 1e-10) return '0'; const a = Math.abs(v); return a >= 1e9 || a < 1e-5 ? v.toExponential(5) : String(+v.toPrecision(p)); };

/* ---------- safe expression compiler: "2x^2 + sin(x)/3" -> function(x) ---------- */
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign };
function compile(src) {
  const s = src.replace(/^\s*(y|f\(x\))\s*=/i, '').replace(/π/g, 'pi').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^').toLowerCase();
  const tk = s.match(/\d+\.?\d*(?:e[-+]?\d+)?|\.\d+|[a-z]+|\S/g) || []; let i = 0;
  const peek = () => tk[i], take = () => tk[i++], need = c => { if (take() !== c) throw new Error(`Expected "${c}" in ${src}`); };
  const expr = () => { let a = term(); while (peek() === '+' || peek() === '-') { const op = take(), b = term(), l = a; a = op === '+' ? x => l(x) + b(x) : x => l(x) - b(x); } return a; };
  const term = () => { let a = unary(); for (;;) { const t = peek(), l = a; if (t === '*' || t === '/') { take(); const b = unary(); a = t === '*' ? x => l(x) * b(x) : x => l(x) / b(x); } else if (t !== undefined && (/^[\d.a-z(]/.test(t))) { const b = power(); a = x => l(x) * b(x); } else return a; } };
  const unary = () => { if (peek() === '-') { take(); const a = unary(); return x => -a(x); } if (peek() === '+') { take(); return unary(); } return power(); };
  const power = () => { const a = primary(); if (peek() === '^') { take(); const b = unary(); return x => Math.pow(a(x), b(x)); } return a; };
  const primary = () => {
    const t = take();
    if (t === undefined) throw new Error('The expression ends too early');
    if (/^[\d.]/.test(t)) { const v = Number(t); if (!isFinite(v)) throw new Error('Bad number: ' + t); return () => v; }
    if (t === '(') { const a = expr(); need(')'); return a; }
    if (t === '|') { const a = expr(); need('|'); return x => Math.abs(a(x)); }
    if (t === 'x') return x => x; if (t === 'pi') return () => Math.PI; if (t === 'e') return () => Math.E;
    if (FN[t]) { const f = FN[t], a = peek() === '(' ? (take(), (() => { const v = expr(); need(')'); return v; })()) : power(); return x => f(a(x)); }
    throw new Error(`I don't understand "${t}". Use x, numbers, + - * / ^, and functions like sin, sqrt, ln.`);
  };
  const f = expr(); if (i < tk.length) throw new Error(`Unexpected "${tk[i]}"`); return f;
}
TB.compileMath = compile;

const COL = ['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#a855f7'];
const nice = r => { const p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 2 ? 1 : m < 5 ? 2 : 5) * p; };
function drawPlot(cv, view, fns, shade) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, [x0, x1, y0, y1] = view, X = v => (v - x0) / (x1 - x0) * W, Y = v => H - (v - y0) / (y1 - y0) * H;
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.lineWidth = 1; x.font = '12px sans-serif';
  const sx = nice((x1 - x0) / 8), sy = nice((y1 - y0) / 6);
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { x.strokeStyle = '#e5e7eb'; x.beginPath(); x.moveTo(X(v), 0); x.lineTo(X(v), H); x.stroke(); x.fillStyle = '#6b7280'; x.fillText(sig(v, 6), X(v) + 3, Math.min(H - 4, Math.max(12, Y(0) + 14))); }
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { x.strokeStyle = '#e5e7eb'; x.beginPath(); x.moveTo(0, Y(v)); x.lineTo(W, Y(v)); x.stroke(); if (Math.abs(v) > sy / 2) { x.fillStyle = '#6b7280'; x.fillText(sig(v, 6), Math.min(W - 40, Math.max(4, X(0) + 5)), Y(v) - 3); } }
  x.strokeStyle = '#374151'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(W, Y(0)); x.moveTo(X(0), 0); x.lineTo(X(0), H); x.stroke();
  if (shade) { x.fillStyle = 'rgba(99,102,241,.22)'; x.beginPath(); x.moveTo(X(shade.a), Y(0)); for (let k = 0; k <= 300; k++) { const v = shade.a + (shade.b - shade.a) * k / 300, y = shade.f(v); x.lineTo(X(v), Y(isFinite(y) ? y : 0)); } x.lineTo(X(shade.b), Y(0)); x.fill(); }
  fns.forEach((f, n) => {
    x.strokeStyle = COL[n % COL.length]; x.lineWidth = 2.5; x.beginPath(); let pen = false, prev = 0;
    for (let px = 0; px <= W; px++) { const v = x0 + px / W * (x1 - x0), y = f(v); if (!isFinite(y)) { pen = false; continue; } const py = Y(y); if (pen && Math.abs(py - prev) > H * 1.5) pen = false; if (pen) x.lineTo(px, py); else x.moveTo(px, py); pen = true; prev = py; }
    x.stroke();
  });
}

add({ name: 'Graphing Calculator', desc: 'Plot up to five functions, drag to move, scroll to zoom, and read exact points', pop: 1, tags: ['SCIENCE', 'MATH', 'GRAPH'],
  render(el) {
    el.innerHTML = `<div class="field wide"><span>FUNCTIONS OF x (one per line)</span><textarea class="inp mono" id="gFn" rows="3" spellcheck="false">sin(x)\nx^2/4 - 2</textarea></div>
      <div class="row" style="margin:10px 0"><button class="btn sm" data-z="0.7">Zoom in</button><button class="btn sm" data-z="1.4">Zoom out</button><button class="btn sm" id="gHome">Reset view</button><button class="btn sm" id="gPng">Save PNG</button><span class="note mono" id="gPos" style="margin:0"></span></div>
      <canvas id="gCv" width="900" height="560" style="width:100%;border-radius:12px;border:1px solid var(--line-mid);touch-action:none;cursor:crosshair;background:#fff"></canvas>
      <div id="gKey" class="note"></div><div class="note">Use x, + − * / ^, brackets, pi, e and sin cos tan asin acos atan sqrt cbrt abs ln log exp. 2x and 3(x+1) work without a * sign.</div>`;
    const $ = s => el.querySelector(s), cv = $('#gCv'); let view = [-10, 10, -6.22, 6.22], fns = [], names = [];
    const draw = () => drawPlot(cv, view, fns);
    const parse = () => { fns = []; names = []; const errs = []; $('#gFn').value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 5).forEach(l => { try { fns.push(compile(l)); names.push(l); } catch (e) { errs.push(e.message); } }); $('#gKey').innerHTML = names.map((n, i) => `<span style="color:${COL[i]};font-weight:700;margin-right:14px">● y = ${U.esc(n)}</span>`).join('') + (errs.length ? `<div class="note err">${U.esc(errs[0])}</div>` : ''); draw(); };
    const zoom = (k, cx, cy) => { const [a, b, c, d] = view; if ((b - a) * k < 1e-6 || (b - a) * k > 1e7) return; view = [cx + (a - cx) * k, cx + (b - cx) * k, cy + (c - cy) * k, cy + (d - cy) * k]; draw(); };
    const at = e => { const r = cv.getBoundingClientRect(); return [view[0] + (e.clientX - r.left) / r.width * (view[1] - view[0]), view[3] - (e.clientY - r.top) / r.height * (view[3] - view[2]), r]; };
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, view.slice()]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { const [px, py, r] = at(e); if (drag) { const dx = (e.clientX - drag[0]) / r.width * (drag[2][1] - drag[2][0]), dy = (e.clientY - drag[1]) / r.height * (drag[2][3] - drag[2][2]); view = [drag[2][0] - dx, drag[2][1] - dx, drag[2][2] + dy, drag[2][3] + dy]; draw(); } $('#gPos').textContent = `x = ${sig(px, 4)}  ` + fns.map((f, i) => `y${i + 1} = ${sig(f(px), 4)}`).join('  '); });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = at(e); zoom(e.deltaY > 0 ? 1.15 : 0.87, px, py); }, { passive: false });
    el.querySelectorAll('[data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z, (view[0] + view[1]) / 2, (view[2] + view[3]) / 2));
    $('#gHome').onclick = () => { view = [-10, 10, -6.22, 6.22]; draw(); };
    $('#gPng').onclick = () => cv.toBlob(b => U.download('graph.png', b));
    $('#gFn').addEventListener('input', parse); parse();
  } });

function calcApp(el, fields, run) {
  el.innerHTML = `<div class="opts">${fields.map(([id, label, val, w]) => `<label class="field${w ? ' wide' : ''}"><span>${label}</span><input class="inp mono" id="${id}" value="${val}"></label>`).join('')}</div><div id="cOut" style="margin-top:12px"></div><canvas id="cCv" width="900" height="420" style="width:100%;border-radius:12px;border:1px solid var(--line-mid);background:#fff;margin-top:12px"></canvas>`;
  const $ = s => el.querySelector(s);
  const go = () => { try { const v = {}; fields.forEach(([id]) => v[id] = $('#' + id).value); $('#cOut').innerHTML = run(v, $('#cCv')); } catch (e) { $('#cOut').innerHTML = `<div class="note err">${U.esc(e.message)}</div>`; } };
  el.addEventListener('input', go); go();
}
const num = (s, what) => { const v = TB.compileMath(String(s))(0); if (!isFinite(v)) throw new Error('Enter a number for ' + what); return v; };
const autoView = (f, a, b) => { const pad = (b - a) * 0.25 || 1, ys = []; for (let k = 0; k <= 200; k++) { const y = f(a - pad + (b - a + 2 * pad) * k / 200); if (isFinite(y)) ys.push(y); } ys.sort((p, q) => p - q); let lo = Math.min(0, ys[Math.floor(ys.length * 0.02)] ?? -1), hi = Math.max(0, ys[Math.floor(ys.length * 0.98)] ?? 1); const h = (hi - lo) * 0.15 || 1; return [a - pad, b + pad, lo - h, hi + h]; };

add({ name: 'Integral Calculator', desc: 'Definite integral of any function with the area shaded on a graph', pop: 4, tags: ['SCIENCE', 'MATH', 'CALCULUS'],
  render(el) {
    calcApp(el, [['f', 'FUNCTION f(x)', 'x^2', true], ['a', 'FROM a', '0'], ['b', 'TO b', '3']], (v, cv) => {
      const f = compile(v.f), a = num(v.a, 'a'), b = num(v.b, 'b'); if (a === b) return '<div class="big-out">0</div>';
      const simpson = n => { const h = (b - a) / n; let s = f(a) + f(b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h); return s * h / 3; };
      const r = simpson(4000), r2 = simpson(2000); if (!isFinite(r)) throw new Error('The function is not defined everywhere between a and b');
      drawPlot(cv, autoView(f, Math.min(a, b), Math.max(a, b)), [f], { a, b, f });
      return `<div class="big-out">∫ = ${sig(r, 10)}</div>` + U.kv([['Average value on the interval', sig(r / (b - a))], ['Method', 'Simpson\'s rule, 4000 steps'], ['Estimated error', sig(Math.abs(r - r2) / 15, 2)]]);
    });
  } });
add({ name: 'Derivative Calculator', desc: 'Slope of a function at a point, with the tangent line drawn', pop: 6, tags: ['SCIENCE', 'MATH', 'CALCULUS'],
  render(el) {
    calcApp(el, [['f', 'FUNCTION f(x)', 'x^3 - 2x', true], ['p', 'AT x =', '2']], (v, cv) => {
      const f = compile(v.f), p = num(v.p, 'x'), h = 1e-5 * Math.max(1, Math.abs(p)), d1 = (f(p - 2 * h) - 8 * f(p - h) + 8 * f(p + h) - f(p + 2 * h)) / (12 * h), h2 = 1e-4 * Math.max(1, Math.abs(p)), d2 = (f(p + h2) - 2 * f(p) + f(p - h2)) / (h2 * h2), y = f(p);
      if (!isFinite(y) || !isFinite(d1)) throw new Error('The function has no derivative at that point');
      const tan = x => y + d1 * (x - p); drawPlot(cv, autoView(f, p - 3, p + 3), [f, tan]);
      return `<div class="big-out">f′(${sig(p)}) = ${sig(d1, 7)}</div>` + U.kv([['f(x) at the point', sig(y)], ['Second derivative', sig(d2, 5)], ['Tangent line', `y = ${sig(d1, 6)}x ${y - d1 * p < 0 ? '−' : '+'} ${sig(Math.abs(y - d1 * p), 6)}`], ['The function is', Math.abs(d1) < 1e-6 ? 'flat here (possible peak or trough)' : d1 > 0 ? 'increasing' : 'decreasing']]);
    });
  } });
add({ name: 'Equation Solver (Find Roots)', slug: 'equation-solver', desc: 'Solve any equation f(x) = 0 numerically and see every root on a graph', pop: 7, tags: ['SCIENCE', 'MATH', 'ALGEBRA'],
  render(el) {
    calcApp(el, [['f', 'SOLVE f(x) = 0 FOR', 'x^3 - 6x^2 + 11x - 6', true], ['a', 'SEARCH FROM', '-10'], ['b', 'TO', '10']], (v, cv) => {
      const f = compile(v.f), a = num(v.a, 'the start'), b = num(v.b, 'the end'); if (!(b > a)) throw new Error('The end must be bigger than the start');
      const roots = [], N = 4000, push = r => { if (!roots.some(q => Math.abs(q - r) < (b - a) / N * 2)) roots.push(r); };
      let px = a, py = f(a);
      for (let k = 1; k <= N; k++) {
        const x = a + (b - a) * k / N, y = f(x);
        if (Math.abs(y) < 1e-12) push(x);
        else if (isFinite(y) && isFinite(py) && y * py < 0) { let lo = px, hi = x, flo = py; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, fm = f(m); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } } const r = (lo + hi) / 2; if (Math.abs(f(r)) < 1e-4) push(r); }
        px = x; py = y;
      }
      const lo = roots.length ? Math.max(a, roots[0] - 2) : a, hi = roots.length ? Math.min(b, roots[roots.length - 1] + 2) : b; drawPlot(cv, autoView(f, lo, hi), [f]);
      return roots.length ? `<div class="big-out">${roots.length} root${roots.length > 1 ? 's' : ''}</div>` + U.kv(roots.slice(0, 40).map((r, i) => [`x${i + 1}`, sig(Math.abs(r - Math.round(r)) < 1e-9 ? Math.round(r) : r, 10)])) + '<div class="note">Roots where the curve only touches zero without crossing can be missed.</div>' : '<div class="note">No sign change found in this range. Try a wider range.</div>';
    });
  } });

/* ---------- elements ---------- */
const EL = 'H Hydrogen 1.008|He Helium 4.0026|Li Lithium 6.94|Be Beryllium 9.0122|B Boron 10.81|C Carbon 12.011|N Nitrogen 14.007|O Oxygen 15.999|F Fluorine 18.998|Ne Neon 20.180|Na Sodium 22.990|Mg Magnesium 24.305|Al Aluminium 26.982|Si Silicon 28.085|P Phosphorus 30.974|S Sulfur 32.06|Cl Chlorine 35.45|Ar Argon 39.948|K Potassium 39.098|Ca Calcium 40.078|Sc Scandium 44.956|Ti Titanium 47.867|V Vanadium 50.942|Cr Chromium 51.996|Mn Manganese 54.938|Fe Iron 55.845|Co Cobalt 58.933|Ni Nickel 58.693|Cu Copper 63.546|Zn Zinc 65.38|Ga Gallium 69.723|Ge Germanium 72.630|As Arsenic 74.922|Se Selenium 78.971|Br Bromine 79.904|Kr Krypton 83.798|Rb Rubidium 85.468|Sr Strontium 87.62|Y Yttrium 88.906|Zr Zirconium 91.224|Nb Niobium 92.906|Mo Molybdenum 95.95|Tc Technetium 98|Ru Ruthenium 101.07|Rh Rhodium 102.91|Pd Palladium 106.42|Ag Silver 107.87|Cd Cadmium 112.41|In Indium 114.82|Sn Tin 118.71|Sb Antimony 121.76|Te Tellurium 127.60|I Iodine 126.90|Xe Xenon 131.29|Cs Caesium 132.91|Ba Barium 137.33|La Lanthanum 138.91|Ce Cerium 140.12|Pr Praseodymium 140.91|Nd Neodymium 144.24|Pm Promethium 145|Sm Samarium 150.36|Eu Europium 151.96|Gd Gadolinium 157.25|Tb Terbium 158.93|Dy Dysprosium 162.50|Ho Holmium 164.93|Er Erbium 167.26|Tm Thulium 168.93|Yb Ytterbium 173.05|Lu Lutetium 174.97|Hf Hafnium 178.49|Ta Tantalum 180.95|W Tungsten 183.84|Re Rhenium 186.21|Os Osmium 190.23|Ir Iridium 192.22|Pt Platinum 195.08|Au Gold 196.97|Hg Mercury 200.59|Tl Thallium 204.38|Pb Lead 207.2|Bi Bismuth 208.98|Po Polonium 209|At Astatine 210|Rn Radon 222|Fr Francium 223|Ra Radium 226|Ac Actinium 227|Th Thorium 232.04|Pa Protactinium 231.04|U Uranium 238.03|Np Neptunium 237|Pu Plutonium 244|Am Americium 243|Cm Curium 247|Bk Berkelium 247|Cf Californium 251|Es Einsteinium 252|Fm Fermium 257|Md Mendelevium 258|No Nobelium 259|Lr Lawrencium 266|Rf Rutherfordium 267|Db Dubnium 268|Sg Seaborgium 269|Bh Bohrium 270|Hs Hassium 269|Mt Meitnerium 278|Ds Darmstadtium 281|Rg Roentgenium 282|Cn Copernicium 285|Nh Nihonium 286|Fl Flerovium 289|Mc Moscovium 290|Lv Livermorium 293|Ts Tennessine 294|Og Oganesson 294'
  .split('|').map((s, i) => { const [sym, name, m] = s.split(' '); return { z: i + 1, sym, name, m: Number(m) }; });
const CAT = { alkali: ['Alkali metal', '#fca5a5'], alkaline: ['Alkaline earth metal', '#fdba74'], transition: ['Transition metal', '#fde68a'], post: ['Post-transition metal', '#a7f3d0'], metalloid: ['Metalloid', '#99f6e4'], nonmetal: ['Reactive non-metal', '#bfdbfe'], halogen: ['Halogen', '#c4b5fd'], noble: ['Noble gas', '#f5d0fe'], lanth: ['Lanthanide', '#fbcfe8'], actin: ['Actinide', '#fecdd3'] };
const catOfZ = z => [3, 11, 19, 37, 55, 87].includes(z) ? 'alkali' : [4, 12, 20, 38, 56, 88].includes(z) ? 'alkaline' : z >= 57 && z <= 71 ? 'lanth' : z >= 89 && z <= 103 ? 'actin' : [5, 14, 32, 33, 51, 52].includes(z) ? 'metalloid' : [1, 6, 7, 8, 15, 16, 34].includes(z) ? 'nonmetal' : [9, 17, 35, 53, 85, 117].includes(z) ? 'halogen' : [2, 10, 18, 36, 54, 86, 118].includes(z) ? 'noble' : [13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116].includes(z) ? 'post' : 'transition';
function place(z) { if (z === 1) return [1, 1]; if (z === 2) return [1, 18]; if (z <= 4) return [2, z - 2]; if (z <= 10) return [2, z + 8]; if (z <= 12) return [3, z - 10]; if (z <= 18) return [3, z]; if (z <= 36) return [4, z - 18]; if (z <= 54) return [5, z - 36]; if (z <= 56) return [6, z - 54]; if (z <= 71) return [9, z - 54]; if (z <= 86) return [6, z - 68]; if (z <= 88) return [7, z - 86]; if (z <= 103) return [10, z - 86]; return [7, z - 100]; }
add({ name: 'Periodic Table', desc: 'Interactive periodic table of all 118 elements with search and details', pop: 2, tags: ['SCIENCE', 'CHEMISTRY'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>SEARCH BY NAME, SYMBOL OR NUMBER</span><input class="inp" id="ptQ" placeholder="e.g. gold, Au or 79"></label></div><div id="ptInfo" style="margin:12px 0"></div>
      <div style="overflow-x:auto"><div id="ptGrid" style="display:grid;grid-template-columns:repeat(18,minmax(38px,1fr));grid-template-rows:repeat(7,auto) 10px auto auto;gap:3px;min-width:720px">${EL.map(e => { const [r, c] = place(e.z); return `<button type="button" data-z="${e.z}" title="${e.name}" style="grid-row:${r};grid-column:${c};background:${CAT[catOfZ(e.z)][1]};color:#111;border:1px solid rgba(0,0,0,.15);border-radius:6px;padding:3px 1px;cursor:pointer;line-height:1.15;font:inherit"><span style="display:block;font-size:9px;opacity:.7">${e.z}</span><b style="font-size:15px">${e.sym}</b></button>`; }).join('')}</div></div>
      <div class="row" style="flex-wrap:wrap;margin-top:12px;gap:8px">${Object.values(CAT).map(([n, c]) => `<span style="background:${c};color:#111;border-radius:12px;padding:2px 10px;font-size:12px">${n}</span>`).join('')}</div>`;
    const $ = s => el.querySelector(s), btns = [...el.querySelectorAll('[data-z]')];
    const show = z => { const e = EL[z - 1], [r, c] = place(z), k = catOfZ(z); $('#ptInfo').innerHTML = `<div class="big-out">${e.sym} · ${e.name}</div>` + U.kv([['Atomic number', z], ['Atomic mass', e.m + ' u'], ['Category', CAT[k][0]], ['Period', r > 8 ? r - 3 : r], ['Group', k === 'lanth' || k === 'actin' ? 'f-block' : c]].map(([a, b]) => [a, String(b)])); btns.forEach(b => { b.style.outline = +b.dataset.z === z ? '3px solid var(--ink)' : 'none'; }); };
    $('#ptGrid').onclick = e => { const b = e.target.closest('[data-z]'); if (b) show(+b.dataset.z); };
    $('#ptQ').oninput = () => { const q = $('#ptQ').value.trim().toLowerCase(); const hits = EL.filter(e => !q || e.name.toLowerCase().includes(q) || e.sym.toLowerCase() === q || String(e.z) === q); btns.forEach(b => { b.style.opacity = hits.includes(EL[+b.dataset.z - 1]) ? 1 : 0.18; }); const exact = EL.find(e => e.sym.toLowerCase() === q || String(e.z) === q || e.name.toLowerCase() === q) || (q && hits[0]); if (exact) show(exact.z); };
    show(26);
  } });
const MASS = Object.fromEntries(EL.map(e => [e.sym, e.m]));
function parseFormula(s) {
  const t = s.replace(/\s/g, '').replace(/[·*.](?=\d*[A-Z(])/g, '·'); const total = {};
  for (const part of t.split('·')) {
    const m = /^(\d*)(.*)$/.exec(part), mult = m[1] ? +m[1] : 1, tk = m[2].match(/[A-Z][a-z]?|\d+|[()\[\]]/g) || [];
    if (tk.join('') !== m[2]) throw new Error('Use element symbols with capitals, like Ca(OH)2');
    const stack = [{}]; let i = 0;
    const count = () => /^\d+$/.test(tk[i] || '') ? +tk[i++] : 1;
    while (i < tk.length) {
      const k = tk[i++];
      if (k === '(' || k === '[') stack.push({});
      else if (k === ')' || k === ']') { if (stack.length < 2) throw new Error('Brackets do not match'); const g = stack.pop(), n = count(); for (const e in g) stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + g[e] * n; }
      else if (/^\d/.test(k)) throw new Error('A number is in an unexpected place');
      else { if (!(k in MASS)) throw new Error(`"${k}" is not an element symbol`); const n = count(); stack[stack.length - 1][k] = (stack[stack.length - 1][k] || 0) + n; }
    }
    if (stack.length !== 1) throw new Error('Brackets do not match');
    for (const e in stack[0]) total[e] = (total[e] || 0) + stack[0][e] * mult;
  }
  if (!Object.keys(total).length) throw new Error('Type a formula such as H2O');
  return total;
}
add({ name: 'Molar Mass Calculator', desc: 'Molar mass and percentage composition of any chemical formula, including brackets and hydrates', pop: 5, tags: ['SCIENCE', 'CHEMISTRY'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>CHEMICAL FORMULA</span><input class="inp mono" id="mmF" value="CuSO4·5H2O" spellcheck="false"></label></div><div id="mmOut" style="margin-top:12px"></div><div class="note">Examples: H2O, C6H12O6, Ca(OH)2, Al2(SO4)3. Write hydrates as CuSO4·5H2O or CuSO4.5H2O.</div>`;
    const $ = s => el.querySelector(s);
    const go = () => { try { const c = parseFormula($('#mmF').value), rows = Object.entries(c).map(([e, n]) => [e, n, MASS[e] * n]), M = rows.reduce((a, r) => a + r[2], 0); $('#mmOut').innerHTML = `<div class="big-out">${M.toFixed(3)} <small style="font-size:.5em">g/mol</small></div>` + U.table(['Element', 'Atoms', 'Mass (g/mol)', 'Percent by mass'], rows.map(r => [r[0], String(r[1]), r[2].toFixed(3), (r[2] / M * 100).toFixed(2) + '%'])); } catch (e) { $('#mmOut').innerHTML = `<div class="note err">${U.esc(e.message)}</div>`; } };
    $('#mmF').oninput = go; go();
  } });

/* ---------- resistor colour code ---------- */
const BAND = [['Black', '#111111', 0, 0, null], ['Brown', '#8b4513', 1, 1, 1], ['Red', '#dc2626', 2, 2, 2], ['Orange', '#f97316', 3, 3, null], ['Yellow', '#facc15', 4, 4, null], ['Green', '#16a34a', 5, 5, 0.5], ['Blue', '#2563eb', 6, 6, 0.25], ['Violet', '#7c3aed', 7, 7, 0.1], ['Grey', '#9ca3af', 8, 8, 0.05], ['White', '#f9fafb', 9, 9, null], ['Gold', '#d4af37', null, -1, 5], ['Silver', '#c0c0c0', null, -2, 10]];
const ohms = v => v >= 1e9 ? +(v / 1e9).toPrecision(4) + ' GΩ' : v >= 1e6 ? +(v / 1e6).toPrecision(4) + ' MΩ' : v >= 1e3 ? +(v / 1e3).toPrecision(4) + ' kΩ' : +v.toPrecision(4) + ' Ω';
add({ name: 'Resistor Color Code Calculator', desc: 'Read a 4 or 5 band resistor from its colours, with a live picture', pop: 9, tags: ['SCIENCE', 'ELECTRONICS'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>BANDS</span><select class="inp" id="rcN"><option value="4">4 bands</option><option value="5">5 bands</option></select></label><div id="rcSel" style="display:contents"></div></div><div id="rcPic" style="margin:16px 0"></div><div id="rcOut"></div>`;
    const $ = s => el.querySelector(s); let pick = [1, 0, 2, 10];
    const options = kind => BAND.map((b, i) => [i, b]).filter(([, b]) => kind === 'digit' ? b[2] !== null : kind === 'mult' ? true : b[4] !== null);
    const build = () => { const n = +$('#rcN').value, kinds = n === 4 ? ['digit', 'digit', 'mult', 'tol'] : ['digit', 'digit', 'digit', 'mult', 'tol']; if (pick.length !== n) pick = n === 4 ? [1, 0, 2, 10] : [1, 0, 0, 1, 1]; $('#rcSel').innerHTML = kinds.map((k, i) => `<label class="field"><span>${k === 'digit' ? 'DIGIT ' + (i + 1) : k === 'mult' ? 'MULTIPLIER' : 'TOLERANCE'}</span><select class="inp" data-b="${i}">${options(k).map(([j, b]) => `<option value="${j}"${j === pick[i] ? ' selected' : ''}>${b[0]}${k === 'tol' ? ` (±${b[4]}%)` : k === 'mult' ? ` (×10^${b[3]})` : ` (${b[2]})`}</option>`).join('')}</select></label>`).join(''); show(); };
    const show = () => { const n = pick.length, digits = pick.slice(0, n - 2).map(i => BAND[i][2]).join(''), val = Number(digits) * 10 ** BAND[pick[n - 2]][3], tol = BAND[pick[n - 1]][4]; $('#rcPic').innerHTML = `<svg viewBox="0 0 360 80" style="width:100%;max-width:460px;display:block;margin:0 auto"><rect x="0" y="37" width="360" height="6" fill="#9ca3af"/><rect x="60" y="10" width="240" height="60" rx="18" fill="#e7cfa0"/>${pick.map((b, i) => `<rect x="${i === n - 1 ? 258 : 95 + i * 34}" y="10" width="16" height="60" fill="${BAND[b][1]}" stroke="rgba(0,0,0,.25)"/>`).join('')}</svg>`; $('#rcOut').innerHTML = `<div class="big-out">${ohms(val)} <small style="font-size:.5em">±${tol}%</small></div>` + U.kv([['Minimum', ohms(val * (1 - tol / 100))], ['Maximum', ohms(val * (1 + tol / 100))], ['Exact value', val.toLocaleString('en-US', { maximumFractionDigits: 3 }) + ' Ω']]); };
    $('#rcN').onchange = build; $('#rcSel').addEventListener('change', e => { pick[+e.target.dataset.b] = +e.target.value; show(); }); build();
  } });

add({ name: 'Unit Circle Explorer', desc: 'Drag around the unit circle to see sine, cosine and tangent change', pop: 14, tags: ['SCIENCE', 'MATH', 'TRIGONOMETRY'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field wide"><span>ANGLE: <b id="ucV"></b></span><input type="range" id="ucA" min="0" max="360" value="35" style="width:100%"></label></div><div style="display:flex;flex-wrap:wrap;gap:18px;justify-content:center;margin-top:12px"><canvas id="ucC" width="420" height="420" style="width:100%;max-width:420px;border-radius:12px;background:#fff;touch-action:none;cursor:pointer"></canvas><div id="ucOut" style="min-width:230px"></div></div>`;
    const $ = s => el.querySelector(s), cv = $('#ucC'), x = cv.getContext('2d');
    const draw = () => { const d = +$('#ucA').value, a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), O = 210, R = 160, px = O + R * c, py = O - R * s; x.clearRect(0, 0, 420, 420); x.strokeStyle = '#d1d5db'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(20, O); x.lineTo(400, O); x.moveTo(O, 20); x.lineTo(O, 400); x.stroke(); x.beginPath(); x.arc(O, O, R, 0, 7); x.strokeStyle = '#374151'; x.stroke(); x.beginPath(); x.arc(O, O, 34, 0, -a, true); x.strokeStyle = '#f59e0b'; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#2563eb'; x.beginPath(); x.moveTo(O, O); x.lineTo(px, O); x.stroke(); x.strokeStyle = '#dc2626'; x.beginPath(); x.moveTo(px, O); x.lineTo(px, py); x.stroke(); x.strokeStyle = '#111827'; x.lineWidth = 2; x.beginPath(); x.moveTo(O, O); x.lineTo(px, py); x.stroke(); x.fillStyle = '#6366f1'; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); x.font = 'bold 14px sans-serif'; x.fillStyle = '#2563eb'; x.fillText('cos', (O + px) / 2 - 12, O + 18); x.fillStyle = '#dc2626'; x.fillText('sin', px + 6, (O + py) / 2); $('#ucV').textContent = `${d}° = ${(d / 180).toFixed(3)}π rad`; $('#ucOut').innerHTML = U.kv([['sin θ', s.toFixed(5)], ['cos θ', c.toFixed(5)], ['tan θ', Math.abs(c) < 1e-9 ? 'undefined' : (s / c).toFixed(5)], ['Point (x, y)', `(${c.toFixed(3)}, ${s.toFixed(3)})`], ['Radians', a.toFixed(5)], ['Quadrant', d % 90 === 0 ? 'on an axis' : ['I', 'II', 'III', 'IV'][Math.floor(d / 90) % 4]]]); };
    let drag = false; const move = e => { const r = cv.getBoundingClientRect(), a = Math.atan2(-(e.clientY - r.top - r.height / 2), e.clientX - r.left - r.width / 2) * 180 / Math.PI; $('#ucA').value = Math.round((a + 360) % 360); draw(); };
    cv.onpointerdown = e => { drag = true; cv.setPointerCapture(e.pointerId); move(e); }; cv.onpointermove = e => drag && move(e); cv.onpointerup = () => { drag = false; };
    $('#ucA').oninput = draw; draw();
  } });
})();
