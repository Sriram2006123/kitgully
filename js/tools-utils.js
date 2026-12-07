/* Utilities category: calculators, converters, timers, generators. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'utilities', icon: 'wrench' }, o));
/* calculators: option fields, no input pane, HTML result */
const C = o => T(Object.assign({ noInput: true, html: true, rerun: 'Calculate' }, o));
const pad = n => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localDT = (d = new Date()) => `${localDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parseDate = s => { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/); if (!m) throw new Error('Pick a date'); return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)); };
const num = (x, d = 10) => { if (!isFinite(x)) return String(x); const r = +x.toFixed(d); return Math.abs(r) >= 1e15 || (Math.abs(r) < 1e-6 && r !== 0) ? x.toPrecision(10).replace(/\.?0+e/, 'e') : r.toLocaleString('en-US', { maximumFractionDigits: d }); };
const big = (v, sub) => `<div class="big-out">${v}</div>${sub ? `<div class="note" style="margin:2px 0 12px">${sub}</div>` : ''}`;
const kv = rows => U.kv(rows.map(r => r && [r[0], String(r[1])]));
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtD = d => `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
function ymd(a, b) {
  let sign = 1; if (b < a) { [a, b] = [b, a]; sign = -1; }
  const addM = k => { const r = new Date(a.getFullYear(), a.getMonth() + k, 1); r.setDate(Math.min(a.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; };
  let total = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (dayDiff(addM(total), b) < 0) total--;
  return { y: Math.floor(total / 12), m: total % 12, d: dayDiff(addM(total), b), sign };
}
const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let audioCtx;
function beep(times = 3) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.35;
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.start(t); o.stop(t + 0.3);
    }
  } catch {}
}

/* ---------- percentages ---------- */
T({ name: 'Percentage Calculator', desc: 'X% of Y, percent change, increase and decrease', icon: 'wrench', pop: 1, tags: ['MATH'],
  render(el) {
    const rows = [
      ['What is', 'a1', 10, '% of', 'b1', 250, (a, b) => num(a / 100 * b)],
      ['', 'a2', 30, 'is what % of', 'b2', 120, (a, b) => num(a / b * 100) + '%'],
      ['% change from', 'a3', 80, 'to', 'b3', 100, (a, b) => (b - a >= 0 ? '+' : '') + num((b - a) / Math.abs(a) * 100) + '%'],
      ['Increase', 'a4', 200, 'by %', 'b4', 15, (a, b) => num(a * (1 + b / 100))],
      ['Decrease', 'a5', 200, 'by %', 'b5', 15, (a, b) => num(a * (1 - b / 100))],
      ['', 'a6', 45, 'is % of what? %:', 'b6', 30, (a, b) => num(a / (b / 100))],
    ];
    el.innerHTML = `<div class="stack">${rows.map(([pre, a, av, mid, b, bv], i) => `<div class="card row" style="gap:10px"><span style="min-width:110px;font-weight:700">${pre}</span><input class="inp" type="number" step="any" id="${a}" value="${av}" style="width:120px"><span style="font-weight:700">${mid}</span><input class="inp" type="number" step="any" id="${b}" value="${bv}" style="width:120px"><span style="font-weight:700">=</span><b class="copyable mono" data-copy="" id="r${i}" style="font-size:20px"></b></div>`).join('')}</div>`;
    const upd = () => rows.forEach(([, a, , , b, , f], i) => { const x = parseFloat(el.querySelector('#' + a).value), y = parseFloat(el.querySelector('#' + b).value); const r = el.querySelector('#r' + i); const v = isNaN(x) || isNaN(y) ? '—' : f(x, y); r.textContent = /NaN|Infinity/.test(v) ? '—' : v; r.dataset.copy = r.textContent.replace(/[,%+]/g, ''); });
    el.addEventListener('input', upd);
    el.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy && c.dataset.copy !== '—') U.copy(c.dataset.copy); });
    upd();
  } });

/* ---------- scientific calculator ---------- */
function calcEval(src, deg, ans = 0) {
  const toks = []; let i = 0;
  const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\*\*/g, '^');
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
    if (m) { toks.push({ t: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    const id = s.slice(i).match(/^[a-z_][a-z0-9_]*/i);
    if (id) { toks.push({ t: 'id', v: id[0].toLowerCase() }); i += id[0].length; continue; }
    if ('+-*/^%!(),'.includes(c)) { toks.push({ t: c }); i++; continue; }
    throw new Error(`Unexpected “${c}”`);
  }
  let p = 0;
  const peek = () => toks[p], eat = t => { if (toks[p]?.t === t) return toks[p++]; throw new Error(t === ')' ? 'Missing closing bracket' : `Expected “${t}”`); };
  const R = x => deg ? x * Math.PI / 180 : x, D = x => deg ? x * 180 / Math.PI : x;
  const fact = n => { if (n < 0 || !Number.isInteger(n)) throw new Error('Factorial needs a whole number ≥ 0'); if (n > 170) return Infinity; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
  const clean = x => Math.abs(x) < 1e-15 ? 0 : parseFloat(x.toPrecision(15));
  const F = { sin: x => clean(Math.sin(R(x))), cos: x => clean(Math.cos(R(x))), tan: x => { const r = R(x); if (deg && Math.abs((x % 180 + 180) % 180 - 90) < 1e-12) throw new Error('tan is undefined here'); return clean(Math.tan(r)); },
    asin: x => D(Math.asin(x)), acos: x => D(Math.acos(x)), atan: x => D(Math.atan(x)), sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: (x, b) => b === undefined ? Math.log10(x) : Math.log(x) / Math.log(b), log2: Math.log2, exp: Math.exp,
    abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, fact,
    ncr: (n, r) => { if (r < 0 || r > n) return 0; r = Math.min(r, n - r); let v = 1; for (let k = 1; k <= r; k++) v = v * (n - r + k) / k; return Math.round(v); },
    npr: (n, r) => { let v = 1; for (let k = 0; k < r; k++) v *= n - k; return v; } };
  const K = { pi: Math.PI, e: Math.E, tau: Math.PI * 2, phi: (1 + Math.sqrt(5)) / 2, ans };
  const expr = () => { let v = term(); while (peek() && (peek().t === '+' || peek().t === '-')) { const o = toks[p++].t; const r = term(); v = o === '+' ? v + r : v - r; } return v; };
  const startsPrimary = t => t && (t.t === 'n' || t.t === 'id' || t.t === '(');
  const term = () => {
    let v = unary();
    for (;;) {
      const t = peek();
      if (t && (t.t === '*' || t.t === '/')) { p++; const r = unary(); if (t.t === '/' && r === 0) throw new Error('Cannot divide by zero'); v = t.t === '*' ? v * r : v / r; }
      else if (t && t.t === 'id' && t.v === 'mod') { p++; const r = unary(); v = ((v % r) + r) % r; }
      else if (startsPrimary(t)) v *= power();
      else return v;
    }
  };
  const unary = () => { const t = peek(); if (t && t.t === '-') { p++; return -unary(); } if (t && t.t === '+') { p++; return unary(); } return power(); };
  const power = () => { const b = postfix(); if (peek() && peek().t === '^') { p++; return Math.pow(b, unary()); } return b; };
  const postfix = () => { let v = primary(); while (peek() && (peek().t === '!' || peek().t === '%')) { v = toks[p++].t === '!' ? fact(v) : v / 100; } return v; };
  const primary = () => {
    const t = toks[p++];
    if (!t) throw new Error('Expression ends too early');
    if (t.t === 'n') return t.v;
    if (t.t === '(') { const v = expr(); eat(')'); return v; }
    if (t.t === 'id') {
      if (t.v in F) {
        if (peek()?.t === '(') { p++; const args = [expr()]; while (peek()?.t === ',') { p++; args.push(expr()); } eat(')'); return F[t.v](...args); }
        return F[t.v](power());
      }
      if (t.v in K) return K[t.v];
      throw new Error(`Unknown name “${t.v}”`);
    }
    throw new Error(`Unexpected “${t.t}”`);
  };
  if (!toks.length) return 0;
  const v = expr();
  if (p < toks.length) throw new Error(`Unexpected “${toks[p].v ?? toks[p].t}”`);
  return v;
}
const fmtCalc = v => { if (Number.isNaN(v)) return 'Not a number'; if (!isFinite(v)) return v > 0 ? '∞' : '-∞'; const r = parseFloat(v.toPrecision(12)); return Math.abs(r) >= 1e15 || (Math.abs(r) < 1e-9 && r !== 0) ? r.toExponential(9).replace(/\.?0+e/, 'e') : String(r); };
TB.calcEval = calcEval;
T({ name: 'Scientific Calculator', desc: 'Trig, logs, powers, factorials and memory of past results', icon: 'grid', pop: 8, tags: ['MATH'],
  render(el) {
    const keys = ['sin', 'cos', 'tan', 'π', 'e', 'asin', 'acos', 'atan', '(', ')', 'ln', 'log', '√', '^', '!', '7', '8', '9', '÷', 'C', '4', '5', '6', '×', '⌫', '1', '2', '3', '−', 'ans', '0', '.', '%', '+', '='];
    el.innerHTML = `<div style="max-width:560px"><div class="card" style="margin-bottom:12px"><input class="inp mono" id="scIn" style="width:100%;font-size:22px;border:none;background:none;padding:4px 0" placeholder="e.g. 2^10 + sqrt(16) * sin(30)" spellcheck="false" autocomplete="off"><div class="big-out" id="scOut" style="text-align:right;min-height:1.2em">0</div><div class="note" id="scErr" style="text-align:right;margin:0"></div></div>
      <div class="row" style="margin-bottom:10px"><label class="check"><input type="radio" name="scAng" value="deg" checked>Degrees</label><label class="check"><input type="radio" name="scAng" value="rad">Radians</label></div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px" id="scKeys">${keys.map(k => `<button class="btn ${k === '=' ? 'primary' : ''}" data-k="${k}" style="padding:12px 0;font-size:15px">${k}</button>`).join('')}</div>
      <div class="sec-h" style="margin:24px 0 10px"><h2 style="font-size:16px">HISTORY</h2><span class="rule"></span></div><div id="scHist" class="note" style="font-size:13px"></div></div>`;
    const inp = el.querySelector('#scIn'), out = el.querySelector('#scOut'), err = el.querySelector('#scErr');
    let ans = 0; const hist = [];
    const deg = () => el.querySelector('input[name=scAng]:checked').value === 'deg';
    const live = () => { if (!inp.value.trim()) { out.textContent = '0'; err.textContent = ''; return; } try { out.textContent = fmtCalc(calcEval(inp.value, deg(), ans)); err.textContent = ''; } catch (e) { err.textContent = e.message; } };
    const commit = () => {
      try { const v = calcEval(inp.value, deg(), ans); ans = v; hist.unshift(`${inp.value} = ${fmtCalc(v)}`); hist.length = Math.min(hist.length, 20); el.querySelector('#scHist').innerHTML = hist.map(h => `<div class="copyable" data-copy="${U.esc(h.split(' = ').pop())}">${U.esc(h)}</div>`).join(''); inp.value = fmtCalc(v).replace('∞', 'Infinity'); live(); }
      catch (e) { err.textContent = e.message; }
    };
    const insert = t => { const s = inp.selectionStart ?? inp.value.length, e2 = inp.selectionEnd ?? inp.value.length; inp.value = inp.value.slice(0, s) + t + inp.value.slice(e2); inp.focus(); inp.setSelectionRange(s + t.length, s + t.length); live(); };
    el.querySelector('#scKeys').onclick = e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      if (k === '=') commit(); else if (k === 'C') { inp.value = ''; live(); inp.focus(); }
      else if (k === '⌫') { inp.value = inp.value.slice(0, -1); live(); }
      else if (/^[a-z]+$/.test(k) && k !== 'ans' && k !== 'e') insert(k + '(');
      else if (k === '√') insert('√(');
      else insert(k);
    };
    el.querySelector('#scHist').onclick = e => { const c = e.target.closest('[data-copy]'); if (c) U.copy(c.dataset.copy); };
    inp.oninput = live; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } else if (e.key === 'Escape') { inp.value = ''; live(); } };
    el.querySelectorAll('input[name=scAng]').forEach(r => r.onchange = live);
    inp.focus();
  } });

/* ---------- unit converter ---------- */
const UNITS = {
  Length: { base: 'm', u: { nm: 1e-9, 'µm': 1e-6, mm: 1e-3, cm: 1e-2, m: 1, km: 1e3, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, 'nautical mi': 1852, AU: 1.495978707e11, 'light-year': 9.4607304725808e15 } },
  Mass: { base: 'kg', u: { 'µg': 1e-9, mg: 1e-6, g: 1e-3, kg: 1, 'tonne': 1000, ct: 2e-4, oz: 0.028349523125, lb: 0.45359237, st: 6.35029318, 'US ton': 907.18474, 'UK ton': 1016.0469088 } },
  Temperature: { special: true, u: ['°C', '°F', 'K', '°R'] },
  Volume: { base: 'L', u: { mL: 1e-3, L: 1, 'm³': 1000, 'cm³': 1e-3, 'tsp (US)': 0.00492892159375, 'tbsp (US)': 0.01478676478125, 'fl oz (US)': 0.0295735295625, 'cup (US)': 0.2365882365, 'pint (US)': 0.473176473, 'quart (US)': 0.946352946, 'gallon (US)': 3.785411784, 'fl oz (UK)': 0.0284130625, 'pint (UK)': 0.56826125, 'gallon (UK)': 4.54609, 'in³': 0.016387064, 'ft³': 28.316846592 } },
  Area: { base: 'm²', u: { 'mm²': 1e-6, 'cm²': 1e-4, 'm²': 1, 'km²': 1e6, hectare: 1e4, 'in²': 0.00064516, 'ft²': 0.09290304, 'yd²': 0.83612736, acre: 4046.8564224, 'mi²': 2589988.110336 } },
  Speed: { base: 'm/s', u: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 1852 / 3600, 'ft/s': 0.3048, 'Mach (20 °C)': 343 } },
  Time: { base: 's', u: { ns: 1e-9, 'µs': 1e-6, ms: 1e-3, s: 1, min: 60, h: 3600, day: 86400, week: 604800, 'month (avg)': 2629746, 'year (avg)': 31556952, decade: 315569520, century: 3155695200 } },
  'Digital storage': { base: 'B', u: { bit: 0.125, B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15, KiB: 1024, MiB: 1048576, GiB: 1073741824, TiB: 1099511627776, kbit: 125, Mbit: 125000, Gbit: 1.25e8 } },
  'Data rate': { base: 'bit/s', u: { 'bit/s': 1, 'kbit/s': 1e3, 'Mbit/s': 1e6, 'Gbit/s': 1e9, 'B/s': 8, 'KB/s': 8e3, 'MB/s': 8e6, 'GB/s': 8e9 } },
  Pressure: { base: 'Pa', u: { Pa: 1, kPa: 1e3, MPa: 1e6, bar: 1e5, mbar: 100, atm: 101325, psi: 6894.757293168, mmHg: 133.322387415, inHg: 3386.389, torr: 101325 / 760 } },
  Energy: { base: 'J', u: { J: 1, kJ: 1e3, MJ: 1e6, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6, eV: 1.602176634e-19, BTU: 1055.05585262, 'ft·lbf': 1.3558179483314004, therm: 105505585.262 } },
  Power: { base: 'W', u: { W: 1, kW: 1e3, MW: 1e6, 'hp (mechanical)': 745.69987158227022, 'hp (metric)': 735.49875, 'BTU/h': 0.29307107017, 'ft·lbf/s': 1.3558179483314004 } },
  Angle: { base: 'rad', u: { degree: Math.PI / 180, radian: 1, gradian: Math.PI / 200, arcminute: Math.PI / 10800, arcsecond: Math.PI / 648000, turn: Math.PI * 2 } },
  Frequency: { base: 'Hz', u: { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9, rpm: 1 / 60 } },
  'Fuel economy': { special: true, u: ['km/L', 'L/100 km', 'mpg (US)', 'mpg (UK)'] },
};
function convTemp(v, f, t) {
  const c = f === '°C' ? v : f === '°F' ? (v - 32) * 5 / 9 : f === 'K' ? v - 273.15 : (v - 491.67) * 5 / 9;
  return t === '°C' ? c : t === '°F' ? c * 9 / 5 + 32 : t === 'K' ? c + 273.15 : (c + 273.15) * 9 / 5;
}
function convFuel(v, f, t) {
  const KPL = { 'km/L': 1, 'mpg (US)': 0.425143707, 'mpg (UK)': 0.354006189 };
  const k = f === 'L/100 km' ? 100 / v : v * KPL[f];
  return t === 'L/100 km' ? 100 / k : k / KPL[t];
}
function convert(cat, v, f, t) {
  const c = UNITS[cat];
  if (cat === 'Temperature') return convTemp(v, f, t);
  if (cat === 'Fuel economy') return convFuel(v, f, t);
  return v * c.u[f] / c.u[t];
}
TB.convert = convert;
T({ name: 'Unit Converter', desc: 'Length, weight, temperature, volume, speed, data and more', icon: 'ruler', pop: 2, tags: ['CONVERT'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>CATEGORY</span><select class="inp" id="ucC">${Object.keys(UNITS).map(k => `<option>${k}</option>`).join('')}</select></label>
      <label class="field"><span>VALUE</span><input class="inp" id="ucV" type="number" step="any" value="1" style="width:140px"></label>
      <label class="field"><span>FROM</span><select class="inp" id="ucF"></select></label><button class="btn" id="ucSw" title="Swap">⇄</button><label class="field"><span>TO</span><select class="inp" id="ucT"></select></label></div>
      <div class="card" style="margin-bottom:14px"><div class="big-out copyable" id="ucR" data-copy=""></div><div class="note" id="ucN" style="margin:4px 0 0"></div></div><div id="ucAll"></div>`;
    const $ = s => el.querySelector(s);
    const units = c => UNITS[c].special ? UNITS[c].u : Object.keys(UNITS[c].u);
    const DEF = { Length: ['m', 'ft'], Mass: ['kg', 'lb'], Temperature: ['°C', '°F'], Volume: ['L', 'gallon (US)'], Area: ['m²', 'ft²'], Speed: ['km/h', 'mph'], Time: ['h', 'min'], 'Digital storage': ['GB', 'MB'], 'Data rate': ['Mbit/s', 'MB/s'], Pressure: ['bar', 'psi'], Energy: ['kcal', 'kJ'], Power: ['kW', 'hp (mechanical)'], Angle: ['degree', 'radian'], Frequency: ['Hz', 'rpm'], 'Fuel economy': ['L/100 km', 'mpg (US)'] };
    const fill = () => { const c = $('#ucC').value, u = units(c), opts = u.map(x => `<option>${x}</option>`).join(''); $('#ucF').innerHTML = opts; $('#ucT').innerHTML = opts; $('#ucF').value = DEF[c][0]; $('#ucT').value = DEF[c][1]; };
    const upd = () => {
      const c = $('#ucC').value, v = parseFloat($('#ucV').value), f = $('#ucF').value, t = $('#ucT').value;
      if (isNaN(v)) { $('#ucR').textContent = '—'; $('#ucAll').innerHTML = ''; return; }
      const r = convert(c, v, f, t);
      $('#ucR').textContent = `${num(r, 10)} ${t}`; $('#ucR').dataset.copy = String(parseFloat(r.toPrecision(12)));
      $('#ucN').textContent = `${num(v, 10)} ${f} = ${num(r, 10)} ${t}` + (c === 'Fuel economy' || c === 'Temperature' ? '' : ` · 1 ${f} = ${num(convert(c, 1, f, t), 12)} ${t}`);
      $('#ucAll').innerHTML = U.kv(units(c).filter(u => u !== f).map(u => [u, num(convert(c, v, f, u), 10)]));
    };
    $('#ucC').onchange = () => { fill(); upd(); };
    $('#ucSw').onclick = () => { const a = $('#ucF').value; $('#ucF').value = $('#ucT').value; $('#ucT').value = a; upd(); };
    ['#ucV', '#ucF', '#ucT'].forEach(s => $(s).addEventListener(s === '#ucV' ? 'input' : 'change', upd));
    el.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c && c.dataset.copy) U.copy(c.dataset.copy.replace(/,/g, '')); });
    fill(); upd();
  } });

/* ---------- dates ---------- */
C({ name: 'Age Calculator', desc: 'Exact age in years, months and days, plus next birthday', icon: 'clock', pop: 3, tags: ['DATE'],
  options: [{ id: 'b', label: 'Date of birth', type: 'date', value: '1995-06-15' }, { id: 'at', label: 'Age on', type: 'date', value: localDate() }],
  run(_, o) {
    const b = parseDate(o.b), at = parseDate(o.at);
    if (at < b) throw new Error('The “age on” date is before the birth date');
    const { y, m, d } = ymd(b, at), days = dayDiff(b, at);
    let nb = new Date(at.getFullYear(), b.getMonth(), b.getDate()); if (nb.getMonth() !== b.getMonth()) nb = new Date(at.getFullYear(), 2, 1);
    if (dayDiff(at, nb) < 0) { nb = new Date(at.getFullYear() + 1, b.getMonth(), b.getDate()); if (nb.getMonth() !== b.getMonth()) nb = new Date(at.getFullYear() + 1, 2, 1); }
    const until = dayDiff(at, nb);
    return { html: big(`${y} years`, `${plural(m, 'month')}, ${plural(d, 'day')}`) + kv([
      ['Born on', fmtD(b)], ['Total months', y * 12 + m], ['Total weeks', `${Math.floor(days / 7)} weeks ${days % 7} days`], ['Total days', days.toLocaleString()], ['Total hours (approx.)', (days * 24).toLocaleString()],
      ['Next birthday', until === 0 ? 'Today! 🎉' : `${fmtD(nb)} (in ${plural(until, 'day')})`], ['Turning', y + (until === 0 ? 0 : 1)]]) };
  } });

C({ name: 'Date Difference Calculator', desc: 'Days, weeks, months and business days between two dates', icon: 'clock', pop: 4, tags: ['DATE'],
  options: [{ id: 'a', label: 'Start date', type: 'date', value: localDate() }, { id: 'b', label: 'End date', type: 'date', value: `${new Date().getFullYear()}-12-31` }, { id: 'inc', label: 'Include end date', type: 'check' }],
  run(_, o) {
    const a = parseDate(o.a), b = parseDate(o.b);
    let days = dayDiff(a, b); const sign = days < 0 ? -1 : 1;
    const absd = Math.abs(days) + (o.inc ? 1 : 0);
    const [lo, hi] = sign > 0 ? [a, b] : [b, a];
    let biz = 0; const cur = new Date(lo);
    for (let k = 0; k < absd; k++) { const w = cur.getDay(); if (w !== 0 && w !== 6) biz++; cur.setDate(cur.getDate() + 1); }
    const hiAdj = new Date(hi); if (o.inc) hiAdj.setDate(hiAdj.getDate() + 1);
    const { y, m, d } = ymd(lo, hiAdj);
    return { html: big(plural(absd, 'day'), (sign < 0 ? 'End date is before start date · ' : '') + [y && plural(y, 'year'), m && plural(m, 'month'), plural(d, 'day')].filter(Boolean).join(', ')) + kv([
      ['From', fmtD(a)], ['To', fmtD(b)], ['Weeks', `${Math.floor(absd / 7)} weeks ${absd % 7} days`], ['Months (approx.)', num(absd / 30.436875, 2)], ['Years (approx.)', num(absd / 365.2425, 3)],
      ['Business days (Mon–Fri)', biz], ['Weekend days', absd - biz], ['Hours', (absd * 24).toLocaleString()], ['Minutes', (absd * 1440).toLocaleString()], ['Seconds', (absd * 86400).toLocaleString()]]) };
  } });

C({ name: 'Add Days to Date', desc: 'Add or subtract days, weeks, months, years or business days', icon: 'clock', pop: 12, tags: ['DATE'],
  options: [{ id: 'd', label: 'Start date', type: 'date', value: localDate() }, { id: 'op', label: 'Operation', type: 'select', value: '+', options: [['+', 'Add'], ['-', 'Subtract']] }, { id: 'n', label: 'Amount', type: 'number', value: 30, min: 0 }, { id: 'u', label: 'Unit', type: 'select', value: 'd', options: [['d', 'Days'], ['bd', 'Business days'], ['w', 'Weeks'], ['m', 'Months'], ['y', 'Years']] }],
  run(_, o) {
    const s = parseDate(o.d), n = Math.round(o.n) * (o.op === '-' ? -1 : 1), r = new Date(s);
    if (o.u === 'd') r.setDate(r.getDate() + n);
    else if (o.u === 'w') r.setDate(r.getDate() + n * 7);
    else if (o.u === 'bd') { let left = Math.abs(n); const st = Math.sign(n); while (left > 0) { r.setDate(r.getDate() + st); if (r.getDay() !== 0 && r.getDay() !== 6) left--; } }
    else { const day = r.getDate(); r.setDate(1); r.setMonth(r.getMonth() + (o.u === 'y' ? n * 12 : n)); r.setDate(Math.min(day, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); }
    return { html: big(fmtD(r), `${localDate(r)} · ${Math.abs(dayDiff(s, r))} calendar days ${n < 0 ? 'before' : 'after'} ${fmtD(s)}`), copy: localDate(r) };
  } });

function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return [t.getUTCFullYear(), Math.ceil(((t - y0) / 864e5 + 1) / 7)]; }
C({ name: 'Day of the Week', desc: 'Weekday, ISO week number, day of year and quarter for any date', icon: 'clock', pop: 30, tags: ['DATE'],
  options: [{ id: 'd', label: 'Date', type: 'date', value: localDate() }],
  run(_, o) {
    const d = parseDate(o.d), [wy, wn] = isoWeek(d), doy = dayDiff(new Date(d.getFullYear(), 0, 1), d) + 1, leap = new Date(d.getFullYear(), 1, 29).getDate() === 29;
    const ylen = leap ? 366 : 365, today = new Date(); today.setHours(0, 0, 0, 0); const diff = dayDiff(today, d);
    return { html: big(DOW[d.getDay()], fmtD(d)) + kv([['ISO week', `Week ${wn} of ${wy}`], ['Day of year', `${doy} of ${ylen}`], ['Days left in year', ylen - doy], ['Quarter', 'Q' + (Math.floor(d.getMonth() / 3) + 1)], ['Leap year', leap ? 'Yes' : 'No'], ['Days in month', new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()], ['From today', diff === 0 ? 'Today' : diff > 0 ? `In ${plural(diff, 'day')}` : `${plural(-diff, 'day')} ago`], ['Unix timestamp (local midnight)', Math.floor(d / 1000)]]) };
  } });

T({ name: 'Countdown to Date', desc: 'Live countdown to an event, holiday or deadline', icon: 'clock', pop: 22, tags: ['DATE', 'TIMER'],
  render(el) {
    const y = new Date().getFullYear(), def = `${new Date() > new Date(y, 11, 31) ? y + 1 : y}-12-31T23:59`;
    el.innerHTML = `<div class="opts"><label class="field"><span>EVENT NAME</span><input class="inp" id="cdN" value="New Year's Eve" style="width:200px"></label><label class="field"><span>DATE AND TIME</span><input class="inp" type="datetime-local" id="cdD" value="${def}"></label></div>
      <div class="card" style="text-align:center;padding:30px"><div class="lbl2" id="cdT" style="font-size:13px;margin-bottom:12px"></div><div class="row" style="justify-content:center;gap:28px" id="cdBox"></div><div class="note" id="cdS"></div></div>`;
    const $ = s => el.querySelector(s);
    const tick = () => {
      let target; try { target = parseDate($('#cdD').value); } catch { $('#cdBox').innerHTML = ''; return; }
      let ms = target - Date.now(); const past = ms < 0; ms = Math.abs(ms);
      const p2 = [['DAYS', Math.floor(ms / 864e5)], ['HOURS', Math.floor(ms / 36e5) % 24], ['MINUTES', Math.floor(ms / 6e4) % 60], ['SECONDS', Math.floor(ms / 1e3) % 60]];
      $('#cdT').textContent = ($('#cdN').value || 'Event').toUpperCase() + (past ? ' WAS' : ' IN');
      $('#cdBox').innerHTML = p2.map(([l, v]) => `<div><div class="big-out" style="font-size:52px">${l === 'DAYS' ? v : pad(v)}</div><div class="lbl2">${l}</div></div>`).join('');
      $('#cdS').textContent = (past ? 'Passed: ' : '') + fmtD(target) + ` at ${pad(target.getHours())}:${pad(target.getMinutes())}`;
    };
    const t = setInterval(tick, 250); el.addEventListener('input', tick); tick();
    return () => clearInterval(t);
  } });

/* ---------- time zones ---------- */
const ZONES = (() => { try { return Intl.supportedValuesOf('timeZone'); } catch { return ['UTC', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Asia/Kolkata', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Dubai', 'Asia/Singapore', 'Australia/Sydney', 'Pacific/Auckland']; } })();
if (!ZONES.includes('UTC')) ZONES.unshift('UTC');
const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
function tzOffset(tz, date) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date);
  const g = t => +p.find(x => x.type === t).value;
  return (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - Math.floor(date.getTime() / 1000) * 1000) / 60000;
}
function wallToUtc(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo, d, h, mi), o1 = tzOffset(tz, new Date(guess));
  let t = guess - o1 * 60000; const o2 = tzOffset(tz, new Date(t)); if (o2 !== o1) t = guess - o2 * 60000;
  return t;
}
const fmtOff = m => `UTC${m >= 0 ? '+' : '−'}${pad(Math.floor(Math.abs(m) / 60))}:${pad(Math.abs(m) % 60)}`;
const fmtIn = (t, tz, opt = {}) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, opt)).format(new Date(t));
TB.tz = { tzOffset, wallToUtc };
const zoneOpts = sel => ZONES.map(z => `<option ${z === sel ? 'selected' : ''}>${z}</option>`).join('');
T({ name: 'Time Zone Converter', desc: 'Convert a time between cities and time zones', icon: 'globe', pop: 5, tags: ['DATE'],
  render(el) {
    const saved = (() => { try { return JSON.parse(localStorage.getItem('tb-tzlist')) || null; } catch { return null; } })();
    let targets = saved || ['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney'].filter(z => ZONES.includes(z) && z !== HERE);
    el.innerHTML = `<div class="opts"><label class="field"><span>DATE AND TIME</span><input class="inp" type="datetime-local" id="tzD" value="${localDT()}"></label><label class="field"><span>IN TIME ZONE</span><select class="inp" id="tzF">${zoneOpts(HERE)}</select></label><button class="btn" id="tzNow">Now</button>
      <label class="field"><span>ADD A ZONE</span><select class="inp" id="tzAdd"><option value="">Choose…</option>${zoneOpts('')}</select></label></div><div id="tzOut"></div>`;
    const $ = s => el.querySelector(s);
    const upd = () => {
      const m = $('#tzD').value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); if (!m) { $('#tzOut').innerHTML = '<div class="note err">Pick a date and time</div>'; return; }
      const from = $('#tzF').value, t = wallToUtc(+m[1], m[2] - 1, +m[3], +m[4], +m[5], from), fo = tzOffset(from, new Date(t));
      $('#tzOut').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Time zone</th><th>Local time</th><th>Offset</th><th>Difference</th><th></th></tr></thead><tbody>` +
        [from, ...targets.filter(z => z !== from)].map((z, i) => { const o = tzOffset(z, new Date(t)), dh = (o - fo) / 60; return `<tr><td class="m"><b>${z.replace(/_/g, ' ')}</b>${i === 0 ? ' <span class="badge">SOURCE</span>' : ''}</td><td class="m copyable" data-copy="${fmtIn(t, z)}">${fmtIn(t, z)}</td><td class="m">${fmtOff(o)}</td><td class="m">${i === 0 ? '—' : (dh >= 0 ? '+' : '') + dh + ' h'}</td><td>${i === 0 ? '' : `<button class="btn sm" data-rm="${z}">Remove</button>`}</td></tr>`; }).join('') + '</tbody></table></div>';
    };
    const save = () => { try { localStorage.setItem('tb-tzlist', JSON.stringify(targets)); } catch {} };
    $('#tzAdd').onchange = e => { const z = e.target.value; if (z && !targets.includes(z)) { targets.push(z); save(); } e.target.value = ''; upd(); };
    $('#tzNow').onclick = () => { $('#tzD').value = localDT(new Date(wallToUtc(...(() => { const n = new Date(); return [n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes()]; })(), HERE) + (tzOffset($('#tzF').value, new Date()) - tzOffset(HERE, new Date())) * 60000)); upd(); };
    el.addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { targets = targets.filter(z => z !== r.dataset.rm); save(); upd(); return; } const c = e.target.closest('[data-copy]'); if (c) U.copy(c.dataset.copy); });
    $('#tzD').oninput = upd; $('#tzF').onchange = upd; upd();
  } });

T({ name: 'World Clock', desc: 'Live clocks for the cities you care about', icon: 'globe', pop: 18, tags: ['DATE'],
  render(el) {
    let zones = (() => { try { return JSON.parse(localStorage.getItem('tb-clocks')) || null; } catch { return null; } })() || [HERE, 'UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'].filter((z, i, a) => ZONES.includes(z) && a.indexOf(z) === i);
    el.innerHTML = `<div class="opts"><label class="field"><span>ADD A CITY / ZONE</span><select class="inp" id="wcAdd"><option value="">Choose…</option>${zoneOpts('')}</select></label><label class="check"><input type="checkbox" id="wc12">12-hour clock</label></div><div class="grid" id="wcG" style="margin-top:0"></div>`;
    const $ = s => el.querySelector(s);
    const save = () => { try { localStorage.setItem('tb-clocks', JSON.stringify(zones)); } catch {} };
    const draw = () => {
      const now = new Date(), h12 = $('#wc12').checked;
      $('#wcG').innerHTML = zones.map(z => `<div class="card"><div class="row" style="justify-content:space-between"><b>${z.split('/').pop().replace(/_/g, ' ')}</b><button class="btn sm" data-rm="${z}" title="Remove">✕</button></div>
        <div class="big-out" style="font-size:34px;margin:6px 0">${new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: h12 }).format(now)}</div>
        <div class="note" style="margin:0">${new Intl.DateTimeFormat('en-GB', { timeZone: z, weekday: 'long', day: 'numeric', month: 'short' }).format(now)} · ${fmtOff(tzOffset(z, now))}${z === HERE ? ' · your zone' : ''}</div></div>`).join('') || '<div class="empty">Add a time zone above.</div>';
    };
    $('#wcAdd').onchange = e => { const z = e.target.value; if (z && !zones.includes(z)) { zones.push(z); save(); } e.target.value = ''; draw(); };
    $('#wc12').onchange = draw;
    el.addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { zones = zones.filter(z => z !== r.dataset.rm); save(); draw(); } });
    const t = setInterval(draw, 1000); draw();
    return () => clearInterval(t);
  } });

/* ---------- timers ---------- */
const fmtMs = (ms, cs = true) => { const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60, c = Math.floor(ms / 10) % 100; return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s) + (cs ? '.' + pad(c) : ''); };
T({ name: 'Stopwatch', desc: 'Accurate stopwatch with laps and split times', icon: 'clock', pop: 6, tags: ['TIMER'],
  render(el) {
    el.innerHTML = `<div class="card" style="text-align:center;padding:30px"><div class="big-out" id="swT" style="font-size:72px">00:00.00</div><div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" id="swGo">Start</button><button class="btn" id="swLap" disabled>Lap</button><button class="btn" id="swRst">Reset</button><button class="btn" id="swCp">Copy laps</button></div><div class="note">Space starts and stops, L records a lap.</div></div><div id="swL" style="margin-top:14px"></div>`;
    const $ = s => el.querySelector(s);
    let acc = 0, t0 = 0, run = false, raf, laps = [];
    const now = () => acc + (run ? performance.now() - t0 : 0);
    const draw = () => { $('#swT').textContent = fmtMs(now()); if (run) raf = requestAnimationFrame(draw); };
    const drawLaps = () => { let best = Infinity, worst = 0; laps.forEach(l => { best = Math.min(best, l.split); worst = Math.max(worst, l.split); }); $('#swL').innerHTML = laps.length ? U.table(['Lap', 'Lap time', 'Total'], laps.map((l, i) => [i + 1, fmtMs(l.split) + (laps.length > 2 && l.split === best ? ' (fastest)' : laps.length > 2 && l.split === worst ? ' (slowest)' : ''), fmtMs(l.total)]).reverse()) : ''; };
    const toggle = () => { if (run) { acc += performance.now() - t0; run = false; cancelAnimationFrame(raf); $('#swGo').textContent = 'Resume'; } else { t0 = performance.now(); run = true; $('#swGo').textContent = 'Stop'; draw(); } $('#swLap').disabled = !run; };
    const lap = () => { if (!run) return; const total = now(), prev = laps.length ? laps[laps.length - 1].total : 0; laps.push({ split: total - prev, total }); drawLaps(); };
    $('#swGo').onclick = toggle; $('#swLap').onclick = lap;
    $('#swRst').onclick = () => { run = false; acc = 0; laps = []; cancelAnimationFrame(raf); $('#swGo').textContent = 'Start'; $('#swLap').disabled = true; draw(); drawLaps(); };
    $('#swCp').onclick = () => U.copy(laps.map((l, i) => `Lap ${i + 1}\t${fmtMs(l.split)}\t${fmtMs(l.total)}`).join('\n') || fmtMs(now()));
    const key = e => { if (e.target.matches('input,textarea,select')) return; if (e.code === 'Space') { e.preventDefault(); toggle(); } else if (e.key.toLowerCase() === 'l') lap(); };
    document.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', key); };
  } });

T({ name: 'Countdown Timer', desc: 'Set a timer with an alarm sound when it ends', icon: 'clock', pop: 7, tags: ['TIMER'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>HOURS</span><input class="inp" type="number" id="ctH" value="0" min="0" style="width:80px"></label><label class="field"><span>MINUTES</span><input class="inp" type="number" id="ctM" value="5" min="0" style="width:80px"></label><label class="field"><span>SECONDS</span><input class="inp" type="number" id="ctS" value="0" min="0" style="width:80px"></label>
      ${[1, 3, 5, 10, 15, 25, 30, 60].map(m => `<button class="btn sm" data-m="${m}">${m} min</button>`).join('')}<label class="check"><input type="checkbox" id="ctSnd" checked>Sound</label></div>
      <div class="card" style="text-align:center;padding:30px"><div class="big-out" id="ctT" style="font-size:72px">05:00</div><div class="bar" style="margin:14px auto 0;max-width:420px"><i id="ctBar" style="width:100%;transition:none"></i></div><div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" id="ctGo">Start</button><button class="btn" id="ctRst">Reset</button></div><div class="note" id="ctN"></div></div>`;
    const $ = s => el.querySelector(s), title = document.title;
    let total = 0, left = 0, end = 0, run = false, iv;
    const read = () => Math.max(0, ($('#ctH').value * 3600 + $('#ctM').value * 60 + +$('#ctS').value) * 1000);
    const draw = () => { const s = Math.ceil(left / 1000); $('#ctT').textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); $('#ctBar').style.width = (total ? left / total * 100 : 100) + '%'; if (run) document.title = `⏳ ${$('#ctT').textContent} | Timer`; };
    const stop = () => { run = false; clearInterval(iv); $('#ctGo').textContent = left > 0 && left < total ? 'Resume' : 'Start'; document.title = title; };
    const tick = () => { left = Math.max(0, end - Date.now()); draw(); if (left <= 0) { stop(); $('#ctN').textContent = '⏰ Time is up!'; $('#ctGo').textContent = 'Start'; if ($('#ctSnd').checked) beep(4); document.title = '⏰ Time is up!'; setTimeout(() => document.title = title, 4000); } };
    $('#ctGo').onclick = () => { if (run) { stop(); return; } if (left <= 0 || left === total) { total = read(); left = total; } if (!total) { $('#ctN').textContent = 'Set a time first'; return; } $('#ctN').textContent = ''; end = Date.now() + left; run = true; $('#ctGo').textContent = 'Pause'; iv = setInterval(tick, 100); beep(0); tick(); };
    $('#ctRst').onclick = () => { stop(); total = read(); left = total; $('#ctGo').textContent = 'Start'; $('#ctN').textContent = ''; draw(); };
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { $('#ctH').value = Math.floor(b.dataset.m / 60); $('#ctM').value = b.dataset.m % 60; $('#ctS').value = 0; $('#ctRst').click(); });
    ['#ctH', '#ctM', '#ctS'].forEach(s => $(s).oninput = () => { if (!run) $('#ctRst').click(); });
    total = left = read(); draw();
    return () => { clearInterval(iv); document.title = title; };
  } });

T({ name: 'Pomodoro Timer', desc: 'Focus sessions with short and long breaks', icon: 'clock', pop: 15, tags: ['TIMER'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>FOCUS (MIN)</span><input class="inp" type="number" id="pmF" value="25" min="1" style="width:80px"></label><label class="field"><span>SHORT BREAK</span><input class="inp" type="number" id="pmS" value="5" min="1" style="width:80px"></label><label class="field"><span>LONG BREAK</span><input class="inp" type="number" id="pmL" value="15" min="1" style="width:80px"></label><label class="field"><span>LONG BREAK EVERY</span><input class="inp" type="number" id="pmE" value="4" min="1" style="width:80px"></label><label class="check"><input type="checkbox" id="pmA" checked>Auto-start next</label></div>
      <div class="card" style="text-align:center;padding:30px"><div class="lbl2" id="pmP" style="font-size:14px">FOCUS</div><div class="big-out" id="pmT" style="font-size:72px">25:00</div><div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" id="pmGo">Start</button><button class="btn" id="pmSk">Skip</button><button class="btn" id="pmR">Reset</button></div><div class="note" id="pmC">Completed focus sessions: 0</div></div>`;
    const $ = s => el.querySelector(s), title = document.title;
    let phase = 'focus', done = 0, left = 25 * 6e4, end = 0, run = false, iv;
    const len = p => ({ focus: $('#pmF').value, short: $('#pmS').value, long: $('#pmL').value }[p]) * 6e4;
    const draw = () => { const s = Math.ceil(left / 1000); $('#pmT').textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); $('#pmP').textContent = { focus: 'FOCUS', short: 'SHORT BREAK', long: 'LONG BREAK' }[phase]; $('#pmC').textContent = `Completed focus sessions: ${done}`; if (run) document.title = `${$('#pmT').textContent} ${phase === 'focus' ? 'Focus' : 'Break'}`; };
    const next = (auto) => { if (phase === 'focus') { if (auto) done++; phase = done && done % $('#pmE').value === 0 ? 'long' : 'short'; } else phase = 'focus'; left = len(phase); if (auto) beep(3); if (!(auto && $('#pmA').checked)) stopT(); else end = Date.now() + left; draw(); };
    const stopT = () => { run = false; clearInterval(iv); $('#pmGo').textContent = 'Start'; document.title = title; };
    const tick = () => { left = Math.max(0, end - Date.now()); if (left <= 0) next(true); draw(); };
    $('#pmGo').onclick = () => { if (run) { stopT(); $('#pmGo').textContent = 'Resume'; return; } run = true; end = Date.now() + left; $('#pmGo').textContent = 'Pause'; iv = setInterval(tick, 200); };
    $('#pmSk').onclick = () => next(false);
    $('#pmR').onclick = () => { stopT(); phase = 'focus'; done = 0; left = len('focus'); draw(); };
    el.querySelectorAll('.opts input[type=number]').forEach(i => i.oninput = () => { if (!run) { left = len(phase); draw(); } });
    draw();
    return () => { clearInterval(iv); document.title = title; };
  } });

/* ---------- random ---------- */
C({ name: 'Random Number Generator', desc: 'Random integers or decimals in any range, with no repeats', icon: 'dice', pop: 9, rerun: 'Generate', tags: ['RANDOM'],
  options: [{ id: 'min', label: 'Min', type: 'number', value: 1 }, { id: 'max', label: 'Max', type: 'number', value: 100 }, { id: 'n', label: 'How many', type: 'number', value: 1, min: 1, max: 10000 }, { id: 'dec', label: 'Decimal places', type: 'number', value: 0, min: 0, max: 10 }, { id: 'uniq', label: 'No repeats', type: 'check' }, { id: 'sort', label: 'Sort', type: 'check' }],
  run(_, o) {
    let { min, max } = o; if (min > max) [min, max] = [max, min];
    const n = Math.min(Math.max(1, o.n | 0), 10000), dp = Math.min(10, Math.max(0, o.dec | 0)), scale = 10 ** dp;
    const lo = Math.ceil(min * scale), hi = Math.floor(max * scale), span = hi - lo + 1;
    if (span < 1) throw new Error('No values fit in that range');
    if (o.uniq && n > span) throw new Error(`Only ${span} different values exist in that range`);
    const rnd = () => { if (span <= 2 ** 32) return lo + U.randInt(span); const a = new Uint32Array(2); crypto.getRandomValues(a); return lo + Math.floor((a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53 * span); };
    const out = []; const seen = new Set();
    while (out.length < n) { const v = rnd(); if (o.uniq) { if (seen.has(v)) continue; seen.add(v); } out.push(v); }
    if (o.sort) out.sort((a, b) => a - b);
    const strs = out.map(v => (v / scale).toFixed(dp));
    return { html: n === 1 ? big(strs[0], `Between ${min} and ${max}`) : `<div class="big-out" style="font-size:22px;line-height:1.5;word-break:normal">${strs.join(', ')}</div>`, copy: strs.join('\n') };
  } });

C({ name: 'Dice Roller', desc: 'Roll any dice: 2d6, d20+5, 4d6 drop lowest', icon: 'dice', pop: 25, rerun: 'Roll', tags: ['RANDOM'],
  options: [{ id: 'f', label: 'Dice (e.g. 2d6+3, d20, 4d6dl1)', type: 'text', value: '2d6', width: 200 }, { id: 'times', label: 'Rolls', type: 'number', value: 1, min: 1, max: 100 }],
  run(_, o) {
    const parts = o.f.replace(/\s/g, '').toLowerCase().match(/[+-]?[^+-]+/g);
    if (!parts) throw new Error('Enter dice like 2d6+3');
    const rollOnce = () => {
      let total = 0; const detail = [];
      for (const p of parts) {
        const sign = p[0] === '-' ? -1 : 1, body = p.replace(/^[+-]/, '');
        const m = body.match(/^(\d*)d(\d+|%)(?:(dl|dh|kh|kl)(\d+))?$/);
        if (m) {
          const n = +(m[1] || 1), sides = m[2] === '%' ? 100 : +m[2];
          if (n < 1 || n > 1000 || sides < 1 || sides > 1e6) throw new Error('Use 1–1000 dice with up to 1,000,000 sides');
          let rolls = Array.from({ length: n }, () => 1 + U.randInt(sides)), kept = rolls.slice();
          if (m[3]) { const k = +m[4], sorted = rolls.slice().sort((a, b) => a - b); kept = m[3] === 'dl' ? sorted.slice(k) : m[3] === 'dh' ? sorted.slice(0, n - k) : m[3] === 'kh' ? sorted.slice(n - k) : sorted.slice(0, k); }
          const sum = kept.reduce((a, b) => a + b, 0); total += sign * sum;
          detail.push(`${sign < 0 ? '−' : ''}${body}: [${rolls.join(', ')}]${m[3] ? ` kept [${kept.join(', ')}]` : ''}`);
        } else if (/^\d+$/.test(body)) { total += sign * +body; detail.push(`${sign < 0 ? '−' : '+'}${body}`); }
        else throw new Error(`Cannot read “${p}”`);
      }
      return { total, detail: detail.join('  ') };
    };
    const n = Math.min(Math.max(1, o.times | 0), 100), r = Array.from({ length: n }, rollOnce);
    return { html: (n === 1 ? big(r[0].total, r[0].detail) : U.table(['#', 'Total', 'Rolls'], r.map((x, i) => [i + 1, x.total, x.detail])) + `<div class="note">Sum of all rolls: ${r.reduce((a, b) => a + b.total, 0)}</div>`), copy: r.map(x => x.total).join('\n') };
  } });

C({ name: 'Coin Flip', desc: 'Flip one coin or thousands and see the tally', icon: 'dice', pop: 28, rerun: 'Flip', tags: ['RANDOM'],
  options: [{ id: 'n', label: 'Coins', type: 'number', value: 1, min: 1, max: 100000 }],
  run(_, o) {
    const n = Math.min(Math.max(1, o.n | 0), 100000); let h = 0; const seq = [];
    for (let i = 0; i < n; i++) { const x = U.randInt(2); h += x; if (i < 200) seq.push(x ? 'H' : 'T'); }
    if (n === 1) return { html: big(h ? 'Heads' : 'Tails', 'One fair coin flip'), copy: h ? 'Heads' : 'Tails' };
    return { html: big(`${h} heads · ${n - h} tails`, `${(h / n * 100).toFixed(2)}% heads`) + `<div class="mono" style="word-break:break-all;font-size:13px">${seq.join(' ')}${n > 200 ? ' …' : ''}</div>` };
  } });

T({ name: 'Spin the Wheel', desc: 'A decision wheel for picking names, prizes or choices', icon: 'dice', pop: 20, tags: ['RANDOM'],
  render(el) {
    el.innerHTML = `<div class="panes"><div class="pane"><div class="pane-h"><span>CHOICES (ONE PER LINE)</span></div><textarea class="io" id="spI" style="min-height:300px">Pizza\nSushi\nTacos\nBurgers\nPasta\nSalad</textarea><label class="check"><input type="checkbox" id="spRm">Remove the winner after each spin</label></div>
      <div class="pane" style="align-items:center"><canvas id="spC" width="420" height="420" style="max-width:100%;cursor:pointer"></canvas><button class="btn primary" id="spGo" style="margin-top:10px">Spin</button><div class="big-out" id="spW" style="font-size:26px;margin-top:10px;text-align:center"></div></div></div>`;
    const $ = s => el.querySelector(s), cv = $('#spC'), cx = cv.getContext('2d');
    const COLS = ['#f6c344', '#7fd1b9', '#b9a4ff', '#ff8a7a', '#6ec3f4', '#ffb067', '#f59bd0', '#c5e86c'];
    let ang = 0, spinning = false, raf;
    const items = () => $('#spI').value.split('\n').map(s => s.trim()).filter(Boolean);
    const draw = () => {
      const it = items(), n = it.length, R = 200; cx.clearRect(0, 0, 420, 420);
      if (!n) { cx.fillStyle = '#888'; cx.font = '16px sans-serif'; cx.textAlign = 'center'; cx.fillText('Add some choices', 210, 210); return; }
      for (let i = 0; i < n; i++) {
        const a0 = ang + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
        cx.beginPath(); cx.moveTo(210, 210); cx.arc(210, 210, R, a0, a1); cx.closePath(); cx.fillStyle = COLS[i % COLS.length]; if (n % COLS.length === 1 && i === n - 1) cx.fillStyle = COLS[1]; cx.fill(); cx.strokeStyle = '#111'; cx.lineWidth = 2; cx.stroke();
        cx.save(); cx.translate(210, 210); cx.rotate((a0 + a1) / 2); cx.fillStyle = '#111'; cx.font = `bold ${n > 16 ? 11 : 15}px sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'middle';
        const label = it[i].length > 18 ? it[i].slice(0, 17) + '…' : it[i]; cx.fillText(label, R - 12, 0); cx.restore();
      }
      cx.beginPath(); cx.arc(210, 210, 18, 0, 2 * Math.PI); cx.fillStyle = '#111'; cx.fill();
      cx.beginPath(); cx.moveTo(400, 210); cx.lineTo(424, 198); cx.lineTo(424, 222); cx.closePath(); cx.fillStyle = '#111'; cx.fill();
    };
    const spin = () => {
      const it = items(); if (spinning || it.length < 2) { if (it.length < 2) $('#spW').textContent = 'Add at least two choices'; return; }
      spinning = true; $('#spW').textContent = '';
      const start = ang, total = 2 * Math.PI * (5 + U.randInt(4)) + U.randInt(3600) / 3600 * 2 * Math.PI, dur = 4200, t0 = performance.now();
      const step = t => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); ang = start + total * e; draw();
        if (k < 1) { raf = requestAnimationFrame(step); return; }
        spinning = false; ang %= 2 * Math.PI;
        const n = it.length, pointer = (2 * Math.PI - ang % (2 * Math.PI)) % (2 * Math.PI), idx = Math.floor(pointer / (2 * Math.PI / n)) % n;
        $('#spW').textContent = '🎉 ' + it[idx];
        if ($('#spRm').checked) { const arr = $('#spI').value.split('\n'); const j = arr.findIndex(x => x.trim() === it[idx]); arr.splice(j, 1); $('#spI').value = arr.join('\n'); draw(); }
      };
      raf = requestAnimationFrame(step);
    };
    $('#spGo').onclick = spin; cv.onclick = spin; $('#spI').oninput = () => { if (!spinning) draw(); };
    draw();
    return () => cancelAnimationFrame(raf);
  } });

/* ---------- math ---------- */
T({ name: 'Statistics Calculator', desc: 'Mean, median, mode, standard deviation, quartiles and more', icon: 'table', pop: 10, html: true, sample: '12, 15, 15, 18, 21, 22, 22, 22, 30, 41', tags: ['MATH'], placeholder: 'Numbers separated by commas, spaces or new lines',
  run(s) {
    const a = (s.match(/-?\d*\.?\d+(?:e[+-]?\d+)?/gi) || []).map(Number).filter(isFinite);
    if (!a.length) return { html: '<div class="note">Enter some numbers.</div>' };
    const n = a.length, sorted = a.slice().sort((x, y) => x - y), sum = a.reduce((x, y) => x + y, 0), mean = sum / n;
    const q = p => { const pos = (n - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos); return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo); };
    const ss = a.reduce((x, y) => x + (y - mean) ** 2, 0), f = {}; a.forEach(x => f[x] = (f[x] || 0) + 1);
    const mf = Math.max(...Object.values(f)), modes = mf > 1 ? Object.keys(f).filter(k => f[k] === mf).map(Number).sort((x, y) => x - y) : [];
    const pos = a.every(x => x > 0);
    const r = v => num(v, 6);
    return { html: kv([['Count', n], ['Sum', r(sum)], ['Mean (average)', r(mean)], ['Median', r(q(0.5))], ['Mode', modes.length ? modes.map(r).join(', ') + ` (×${mf})` : 'No repeated values'], ['Minimum', r(sorted[0])], ['Maximum', r(sorted[n - 1])], ['Range', r(sorted[n - 1] - sorted[0])],
      ['Population variance', r(ss / n)], ['Population std. dev.', r(Math.sqrt(ss / n))], ['Sample variance', n > 1 ? r(ss / (n - 1)) : '—'], ['Sample std. dev.', n > 1 ? r(Math.sqrt(ss / (n - 1))) : '—'],
      ['Q1 (25th percentile)', r(q(0.25))], ['Q3 (75th percentile)', r(q(0.75))], ['Interquartile range', r(q(0.75) - q(0.25))], ['Geometric mean', pos ? r(Math.exp(a.reduce((x, y) => x + Math.log(y), 0) / n)) : '— (needs positive values)'], ['Harmonic mean', pos ? r(n / a.reduce((x, y) => x + 1 / y, 0)) : '—'], ['Sorted', sorted.map(r).join(', ')]]) };
  } });

/* exact fractions with BigInt */
const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const frac = (n, d = 1n) => { if (d === 0n) throw new Error('Cannot divide by zero'); if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return [n / g, d / g]; };
function fracEval(src) {
  const toks = src.replace(/×/g, '*').replace(/÷/g, '/').match(/\d+\.\d+|\d+|[-+*/()^]|\S/g) || [];
  let p = 0;
  const parseNum = t => { if (/^\d+\.\d+$/.test(t)) { const [i, f] = t.split('.'); return frac(BigInt(i + f), 10n ** BigInt(f.length)); } if (/^\d+$/.test(t)) return [BigInt(t), 1n]; throw new Error(`Unexpected “${t}”`); };
  const add = (a, b) => frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), mul = (a, b) => frac(a[0] * b[0], a[1] * b[1]), div = (a, b) => frac(a[0] * b[1], a[1] * b[0]);
  const expr = () => { let v = term(); while (toks[p] === '+' || toks[p] === '-') { const o = toks[p++]; const r = term(); v = add(v, o === '+' ? r : [-r[0], r[1]]); } return v; };
  const term = () => { let v = unary(); while (toks[p] === '*' || toks[p] === '/') { const o = toks[p++]; const r = unary(); v = o === '*' ? mul(v, r) : div(v, r); } return v; };
  const unary = () => { if (toks[p] === '-') { p++; const v = unary(); return [-v[0], v[1]]; } if (toks[p] === '+') { p++; return unary(); } return pw(); };
  const pw = () => { const b = atom(); if (toks[p] === '^') { p++; const e = unary(); if (e[1] !== 1n) throw new Error('Powers must be whole numbers'); const k = e[0] < 0n ? -e[0] : e[0]; if (k > 1000n) throw new Error('Power too large'); let r = [1n, 1n]; for (let i = 0n; i < k; i++) r = mul(r, b); return e[0] < 0n ? div([1n, 1n], r) : r; } return b; };
  const atom = () => {
    const t = toks[p++]; if (t === undefined) throw new Error('Expression ends too early');
    if (t === '(') { const v = expr(); if (toks[p++] !== ')') throw new Error('Missing closing bracket'); return v; }
    let v = parseNum(t);
    // mixed number: "1 1/2" written as 1 followed by n/d with no operator
    if (/^\d+$/.test(t) && /^\d+$/.test(toks[p] || '') && toks[p + 1] === '/' && /^\d+$/.test(toks[p + 2] || '')) { const f2 = frac(BigInt(toks[p]), BigInt(toks[p + 2])); p += 3; v = add(v, f2); }
    return v;
  };
  const v = expr(); if (p < toks.length) throw new Error(`Unexpected “${toks[p]}”`); return v;
}
const fracStr = ([n, d]) => d === 1n ? String(n) : `${n}/${d}`;
const mixedStr = ([n, d]) => { if (d === 1n) return String(n); const neg = n < 0n, a = neg ? -n : n, w = a / d, r = a % d; return (neg ? '-' : '') + (w ? `${w} ${r}/${d}` : `${r}/${d}`); };
const fracDec = ([n, d]) => { const neg = n < 0n; let a = neg ? -n : n; const w = a / d; let r = a % d, s = ''; const seen = new Map(); while (r && s.length < 60) { if (seen.has(r)) { const i = seen.get(r); s = s.slice(0, i) + '(' + s.slice(i) + ')'; break; } seen.set(r, s.length); r *= 10n; s += r / d; r %= d; } return (neg ? '-' : '') + w + (s ? '.' + s : ''); };
TB.fracEval = fracEval;
T({ name: 'Fraction Calculator', desc: 'Add, subtract, multiply and divide fractions exactly', icon: 'grid', pop: 16, html: true, sample: '1/2 + 3/4 - 1 1/3', tags: ['MATH'], placeholder: 'e.g. 3/4 * (2/3 + 1/6)',
  run(s) {
    if (!s.trim()) return { html: '<div class="note">Type a fraction expression. Mixed numbers like 1 1/2 work.</div>' };
    const v = fracEval(s);
    return { html: big(fracStr(v), 'Simplified fraction') + kv([['Mixed number', mixedStr(v)], ['Decimal', fracDec(v).replace(/\(/, ' (repeating ').replace(/\)$/, ')')], ['Percent', num(Number(v[0]) / Number(v[1]) * 100, 6) + '%']]), copy: fracStr(v) };
  } });

T({ name: 'GCD and LCM Calculator', desc: 'Greatest common divisor and least common multiple', icon: 'grid', pop: 40, html: true, sample: '12, 18, 30', tags: ['MATH'],
  run(s) {
    const a = (s.match(/\d+/g) || []).map(BigInt).filter(x => x > 0n);
    if (a.length < 2) return { html: '<div class="note">Enter two or more positive whole numbers.</div>' };
    const g = a.reduce(bgcd), l = a.reduce((x, y) => x / bgcd(x, y) * y);
    return { html: kv([['GCD (greatest common divisor)', g], ['LCM (least common multiple)', l], ['Numbers', a.join(', ')], ['Coprime', g === 1n ? 'Yes' : 'No']]) };
  } });

function isPrime(n) {
  if (n < 2n) return false;
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { if (n === p) return true; if (n % p === 0n) return false; }
  let d = n - 1n, r = 0; while (d % 2n === 0n) { d /= 2n; r++; }
  const mpow = (b, e, m) => { let x = 1n; b %= m; while (e > 0n) { if (e & 1n) x = x * b % m; b = b * b % m; e >>= 1n; } return x; };
  outer: for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    let x = mpow(a, d, n); if (x === 1n || x === n - 1n) continue;
    for (let i = 1; i < r; i++) { x = x * x % n; if (x === n - 1n) continue outer; }
    return false;
  }
  return true;
}
function rho(n) {
  if (n % 2n === 0n) return 2n;
  for (let c = 1n; c < 50n; c++) {
    let x = 2n, y = 2n, d = 1n; const f = v => (v * v + c) % n; let it = 0;
    while (d === 1n && it++ < 200000) { x = f(x); y = f(f(y)); d = bgcd(x > y ? x - y : y - x, n); }
    if (d !== 1n && d !== n) return d;
  }
  return null;
}
function factorize(n) {
  const out = [];
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n]) while (n % p === 0n) { out.push(p); n /= p; }
  const stack = n > 1n ? [n] : [];
  while (stack.length) {
    const m = stack.pop();
    if (isPrime(m)) { out.push(m); continue; }
    const d = rho(m); if (!d) throw new Error('This number is too hard to factor in the browser');
    stack.push(d, m / d);
  }
  return out.sort((a, b) => (a < b ? -1 : 1));
}
TB.factorize = factorize; TB.isPrime = isPrime;
T({ name: 'Prime Factorization', desc: 'Check if a number is prime and break it into prime factors', icon: 'grid', pop: 35, html: true, sample: '360\n97\n600851475143', tags: ['MATH'],
  run(s) {
    const lines = s.split(/\r?\n/).map(l => l.trim().replace(/[,_ ]/g, '')).filter(Boolean);
    if (!lines.length) return { html: '<div class="note">Enter whole numbers, one per line.</div>' };
    return { html: U.kv(lines.map(l => {
      if (!/^\d+$/.test(l)) return [l, 'Not a whole number'];
      const n = BigInt(l); if (n < 2n) return [l, 'Neither prime nor composite'];
      if (l.length > 30) return [l, 'Too large (max 30 digits)'];
      const f = factorize(n), c = {}; f.forEach(p => c[p] = (c[p] || 0) + 1);
      const expr = Object.entries(c).map(([p, k]) => k > 1 ? `${p}^${k}` : p).join(' × ');
      const divs = Object.values(c).reduce((a, k) => a * (k + 1), 1);
      return [l, f.length === 1 ? 'Prime ✓' : `${expr}  (${divs} divisors)`];
    })) };
  } });

C({ name: 'Quadratic Equation Solver', desc: 'Solve ax² + bx + c = 0 with real or complex roots', icon: 'grid', pop: 45, tags: ['MATH'],
  options: [{ id: 'a', label: 'a', type: 'number', value: 1, step: 'any' }, { id: 'b', label: 'b', type: 'number', value: -3, step: 'any' }, { id: 'c', label: 'c', type: 'number', value: 2, step: 'any' }],
  run(_, o) {
    const { a, b, c } = o, r = v => num(v, 8);
    if (a === 0) { if (b === 0) throw new Error(c === 0 ? 'Every x is a solution' : 'No solution'); return { html: big('x = ' + r(-c / b), 'Linear equation (a = 0)') }; }
    const D = b * b - 4 * a * c, vx = -b / (2 * a), vy = c - b * b / (4 * a);
    let roots;
    if (D > 0) { const s = Math.sqrt(D); const x1 = (-b + s) / (2 * a), x2 = (-b - s) / (2 * a); roots = `x₁ = ${r(Math.max(x1, x2))}, x₂ = ${r(Math.min(x1, x2))}`; }
    else if (D === 0) roots = `x = ${r(vx)} (double root)`;
    else { const im = Math.sqrt(-D) / (2 * Math.abs(a)); roots = `x = ${r(vx)} ± ${r(im)}i`; }
    return { html: big(roots, `${a}x² ${b < 0 ? '−' : '+'} ${Math.abs(b)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0`) + kv([['Discriminant (b² − 4ac)', r(D)], ['Root type', D > 0 ? 'Two real roots' : D === 0 ? 'One real root' : 'Two complex roots'], ['Vertex', `(${r(vx)}, ${r(vy)})`], ['Axis of symmetry', `x = ${r(vx)}`], ['Opens', a > 0 ? 'Upward' : 'Downward'], ['Y-intercept', r(c)]]) };
  } });

C({ name: 'Ratio Calculator', desc: 'Simplify ratios and solve A : B = C : ?', icon: 'grid', pop: 50, tags: ['MATH'],
  options: [{ id: 'a', label: 'A', type: 'number', value: 16, step: 'any' }, { id: 'b', label: 'B', type: 'number', value: 9, step: 'any' }, { id: 'c', label: 'C', type: 'number', value: 1920, step: 'any' }],
  run(_, o) {
    const { a, b, c } = o; if (!a || !b) throw new Error('A and B must not be zero');
    const sc = 10 ** Math.max(...[a, b].map(x => (String(x).split('.')[1] || '').length));
    const A = BigInt(Math.round(Math.abs(a) * sc)), B = BigInt(Math.round(Math.abs(b) * sc)), g = bgcd(A, B);
    return { html: big(`${num(a)} : ${num(b)} = ${num(c)} : ${num(c * b / a, 6)}`, 'D = C × B ÷ A') + kv([['Simplified', `${A / g} : ${B / g}`], ['As decimal', `${num(a / b, 6)} : 1`], ['Inverse solve (A : B = ? : C)', `${num(c * a / b, 6)} : ${num(c)}`], ['A as % of total', num(a / (a + b) * 100, 4) + '%'], ['B as % of total', num(b / (a + b) * 100, 4) + '%']]) };
  } });

T({ name: 'Weighted Average Calculator', desc: 'Average values with weights, like grades or scores', icon: 'table', pop: 55, html: true, sample: '85 30\n92 30\n78 40', tags: ['MATH'], placeholder: 'One “value weight” pair per line',
  run(s) {
    const rows = s.split(/\r?\n/).map(l => l.trim().split(/[\s,;:]+/).map(Number)).filter(r => r.length >= 2 && r.every(isFinite));
    if (!rows.length) return { html: '<div class="note">Enter one value and its weight per line, e.g. “85 30”.</div>' };
    const tw = rows.reduce((a, r) => a + r[1], 0); if (!tw) throw new Error('Weights add up to zero');
    const wa = rows.reduce((a, r) => a + r[0] * r[1], 0) / tw, plain = rows.reduce((a, r) => a + r[0], 0) / rows.length;
    return { html: big(num(wa, 4), 'Weighted average') + kv([['Total weight', num(tw)], ['Simple (unweighted) average', num(plain, 4)], ['Items', rows.length]]), copy: String(wa) };
  } });

/* ---------- time maths ---------- */
const parseDur = s => { s = s.trim(); const neg = s.startsWith('-'); s = s.replace(/^[-+]/, ''); let sec;
  if (/^\d+(\.\d+)?$/.test(s)) sec = parseFloat(s) * 60;
  else if (/^\d+(:\d{1,2}){1,2}(\.\d+)?$/.test(s)) { const p = s.split(':').map(Number); sec = p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; }
  else { const m = s.match(/^(?:(\d+(?:\.\d+)?)\s*d)?\s*(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in)?)?\s*(?:(\d+(?:\.\d+)?)\s*s)?$/i); if (!m || !s) throw new Error(`Cannot read “${s}”`); sec = (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); }
  return neg ? -sec : sec; };
const fmtDurS = sec => { const neg = sec < 0; sec = Math.round(Math.abs(sec)); return (neg ? '-' : '') + Math.floor(sec / 3600) + ':' + pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60); };
T({ name: 'Time Duration Calculator', desc: 'Add and subtract times like 1:30:00 + 45m − 0:10', icon: 'clock', pop: 26, html: true, sample: '1:30:00\n+ 45m\n+ 2h 15m\n- 0:10:30', tags: ['DATE'], placeholder: 'One duration per line: 1:30:00, 45:00, 2h 15m, 90 (minutes). Start a line with - to subtract.',
  run(s) {
    const lines = s.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) return { html: '<div class="note">Enter durations, one per line.</div>' };
    let t = 0; for (const l of lines) { const v = l.trim(), neg = v.startsWith('-'); t += (neg ? -1 : 1) * Math.abs(parseDur(v.replace(/^[+-]\s*/, ''))); }
    return { html: big(fmtDurS(t), 'hours : minutes : seconds') + kv([['Total hours', num(t / 3600, 4)], ['Total minutes', num(t / 60, 2)], ['Total seconds', Math.round(t)], ['Days, hours, minutes', `${Math.floor(Math.abs(t) / 86400)}d ${Math.floor(Math.abs(t) / 3600) % 24}h ${Math.floor(Math.abs(t) / 60) % 60}m`]]), copy: fmtDurS(t) };
  } });

T({ name: 'Work Hours Calculator', desc: 'Hours worked from start and end times, minus breaks', icon: 'clock', pop: 24, html: true, sample: 'Mon 09:00 17:30 30\nTue 08:45 17:15 45\nWed 9am 5:30pm 30\nThu 22:00 06:00 0', tags: ['DATE'], placeholder: 'Each line: [label] start end [break minutes]. Times like 09:00, 9am, 5:30pm.',
  options: [{ id: 'rate', label: 'Hourly rate (optional)', type: 'number', value: 0, min: 0, step: 'any' }],
  run(s, o) {
    const pt = t => { const m = t.toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/); if (!m) return null; let h = +m[1]; const mi = +(m[2] || 0); if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0; if (h > 24 || mi > 59) return null; return h * 60 + mi; };
    const rows = []; let total = 0;
    for (const line of s.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const tk = line.trim().split(/\s+/), times = []; let label = [], brk = 0;
      for (const x of tk) { const v = pt(x); if (v != null && times.length < 2 && (x.includes(':') || /am|pm/i.test(x) || times.length)) times.push(v); else if (times.length === 2 && /^\d+$/.test(x)) brk = +x; else if (!times.length) label.push(x); }
      if (times.length < 2) { rows.push([line.trim(), 'Could not find a start and end time', '']); continue; }
      let mins = times[1] - times[0]; if (mins < 0) mins += 1440; mins -= brk;
      total += mins; rows.push([label.join(' ') || '—', `${fmtDurS(mins * 60).slice(0, -3)} (${num(mins / 60, 2)} h)`, brk ? brk + ' min break' : '']);
    }
    return { html: big(`${num(total / 60, 2)} hours`, `${fmtDurS(total * 60).slice(0, -3)} total` + (o.rate ? ` · pay ${num(total / 60 * o.rate, 2)}` : '')) + U.table(['Day', 'Worked', 'Break'], rows), copy: num(total / 60, 2) };
  } });

C({ name: 'Sleep Calculator', desc: 'Best times to sleep or wake up based on 90-minute cycles', icon: 'clock', pop: 32, tags: ['HEALTH'],
  options: [{ id: 'm', label: 'I want to', type: 'select', value: 'wake', options: [['wake', 'Wake up at…'], ['bed', 'Go to bed at…'], ['now', 'Sleep now']] }, { id: 't', label: 'Time', type: 'time', value: '07:00' }, { id: 'fall', label: 'Minutes to fall asleep', type: 'number', value: 15, min: 0 }],
  run(_, o) {
    const [h, m] = (o.t || '07:00').split(':').map(Number); const base = new Date(); base.setSeconds(0, 0);
    if (o.m !== 'now') base.setHours(h, m);
    const fmt = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const cyc = [6, 5, 4, 3];
    if (o.m === 'wake') {
      const list = cyc.map(c => { const d = new Date(base - (c * 90 + o.fall) * 6e4); return [fmt(d), `${c} cycles · ${num(c * 1.5)} h of sleep`]; });
      return { html: big('Go to bed at ' + list[1][0], `to wake up at ${fmt(base)}`) + kv(list) };
    }
    const list = [...cyc].reverse().concat([]).map(c => c).sort((a, b) => b - a).map(c => { const d = new Date(+base + (c * 90 + o.fall) * 6e4); return [fmt(d), `${c} cycles · ${num(c * 1.5)} h of sleep`]; });
    return { html: big('Wake up at ' + list[1][0], `if you go to bed at ${fmt(base)}`) + kv(list) };
  } });

/* ---------- health ---------- */
C({ name: 'BMI Calculator', desc: 'Body mass index with metric or imperial units', icon: 'heart', pop: 11, tags: ['HEALTH'],
  options: [{ id: 'u', label: 'Units', type: 'select', value: 'metric', options: [['metric', 'Metric (kg, cm)'], ['imp', 'Imperial (lb, ft/in)']] }, { id: 'w', label: 'Weight (kg or lb)', type: 'number', value: 70, step: 'any' }, { id: 'h', label: 'Height (cm, or feet)', type: 'number', value: 175, step: 'any' }, { id: 'hi', label: 'Inches (imperial only)', type: 'number', value: 0, step: 'any' }],
  run(_, o) {
    const kg = o.u === 'metric' ? o.w : o.w * 0.45359237, m = o.u === 'metric' ? o.h / 100 : (o.h * 12 + o.hi) * 0.0254;
    if (!(kg > 0 && m > 0)) throw new Error('Enter weight and height');
    const bmi = kg / (m * m), cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy weight' : bmi < 30 ? 'Overweight' : 'Obese';
    const lo = 18.5 * m * m, hi = 24.9 * m * m, w = x => o.u === 'metric' ? num(x, 1) + ' kg' : num(x / 0.45359237, 1) + ' lb';
    return { html: big(num(bmi, 1), cat) + kv([['Healthy weight for your height', `${w(lo)} – ${w(hi)}`], ['Underweight', 'below 18.5'], ['Healthy', '18.5 – 24.9'], ['Overweight', '25 – 29.9'], ['Obese', '30 and above']]) + '<div class="note">BMI is a rough screening measure for adults. It does not account for muscle, age or body shape.</div>' };
  } });

C({ name: 'Calorie Calculator', desc: 'Daily calories (BMR and TDEE) with the Mifflin–St Jeor formula', icon: 'heart', pop: 27, tags: ['HEALTH'],
  options: [{ id: 'sex', label: 'Sex', type: 'select', value: 'm', options: [['m', 'Male'], ['f', 'Female']] }, { id: 'age', label: 'Age', type: 'number', value: 30, min: 10 }, { id: 'w', label: 'Weight (kg)', type: 'number', value: 70, step: 'any' }, { id: 'h', label: 'Height (cm)', type: 'number', value: 175, step: 'any' },
    { id: 'act', label: 'Activity', type: 'select', value: '1.55', options: [['1.2', 'Sedentary (little exercise)'], ['1.375', 'Light (1–3 days/week)'], ['1.55', 'Moderate (3–5 days/week)'], ['1.725', 'Active (6–7 days/week)'], ['1.9', 'Very active (hard daily training)']] }],
  run(_, o) {
    const bmr = 10 * o.w + 6.25 * o.h - 5 * o.age + (o.sex === 'm' ? 5 : -161), tdee = bmr * +o.act, c = x => Math.round(x).toLocaleString() + ' kcal';
    return { html: big(c(tdee), 'per day to maintain your weight') + kv([['BMR (at rest)', c(bmr)], ['Mild weight loss (−0.25 kg/week)', c(tdee - 275)], ['Weight loss (−0.5 kg/week)', c(tdee - 550)], ['Mild weight gain (+0.25 kg/week)', c(tdee + 275)], ['Weight gain (+0.5 kg/week)', c(tdee + 550)]]) + '<div class="note">Estimates only. Talk to a doctor or dietitian before big diet changes.</div>' };
  } });

C({ name: 'Running Pace Calculator', desc: 'Pace per km or mile, finish time and speed', icon: 'clock', pop: 38, tags: ['HEALTH'],
  options: [{ id: 'd', label: 'Distance', type: 'number', value: 10, step: 'any' }, { id: 'du', label: 'Unit', type: 'select', value: 'km', options: [['km', 'km'], ['mi', 'miles'], ['m', 'meters']] }, { id: 'preset', label: 'Or race', type: 'select', value: '', options: [['', '—'], ['5', '5K'], ['10', '10K'], ['21.0975', 'Half marathon'], ['42.195', 'Marathon']] }, { id: 't', label: 'Time (h:mm:ss)', type: 'text', value: '0:50:00', width: 110 }],
  run(_, o) {
    const km = o.preset ? +o.preset : o.du === 'km' ? o.d : o.du === 'mi' ? o.d * 1.609344 : o.d / 1000;
    const sec = Math.abs(parseDur(o.t)); if (!(km > 0) || !sec) throw new Error('Enter a distance and a time');
    const pk = sec / km, pm = sec / (km / 1.609344), f = x => `${Math.floor(x / 60)}:${pad(Math.round(x % 60))}`;
    return { html: big(`${f(pk)} /km`, `${f(pm)} per mile`) + kv([['Speed', `${num(km / (sec / 3600), 2)} km/h · ${num(km / 1.609344 / (sec / 3600), 2)} mph`], ['Distance', `${num(km, 3)} km · ${num(km / 1.609344, 3)} mi`], ['5K at this pace', fmtDurS(pk * 5)], ['10K at this pace', fmtDurS(pk * 10)], ['Half marathon', fmtDurS(pk * 21.0975)], ['Marathon', fmtDurS(pk * 42.195)]]) };
  } });

/* ---------- money helpers ---------- */
C({ name: 'Tip Calculator', desc: 'Tip and split the bill between people', icon: 'briefcase', pop: 13, tags: ['MONEY'],
  options: [{ id: 'b', label: 'Bill amount', type: 'number', value: 84.5, step: 'any' }, { id: 't', label: 'Tip %', type: 'number', value: 15, step: 'any' }, { id: 'p', label: 'People', type: 'number', value: 2, min: 1 }, { id: 'r', label: 'Round each share up', type: 'check' }],
  run(_, o) {
    const tip = o.b * o.t / 100, total = o.b + tip, p = Math.max(1, o.p | 0); let each = total / p;
    if (o.r) each = Math.ceil(each);
    const m = x => x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return { html: big(m(each), p > 1 ? 'per person' : 'total') + kv([['Tip', m(tip)], ['Total with tip', m(total)], ['Tip per person', m(tip / p)], o.r ? ['Collected after rounding', m(each * p)] : null, ...[10, 15, 18, 20, 25].map(x => [`At ${x}%`, `${m(o.b * (1 + x / 100))} total · ${m(o.b * (1 + x / 100) / p)} each`])]) };
  } });

C({ name: 'Discount Calculator', desc: 'Sale price after a discount, with optional tax', icon: 'briefcase', pop: 14, tags: ['MONEY'],
  options: [{ id: 'p', label: 'Original price', type: 'number', value: 120, step: 'any' }, { id: 'd', label: 'Discount %', type: 'number', value: 25, step: 'any' }, { id: 'd2', label: 'Extra discount %', type: 'number', value: 0, step: 'any' }, { id: 't', label: 'Sales tax %', type: 'number', value: 0, step: 'any' }],
  run(_, o) {
    const after1 = o.p * (1 - o.d / 100), after = after1 * (1 - o.d2 / 100), tax = after * o.t / 100, m = x => x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return { html: big(m(after + tax), o.t ? 'final price including tax' : 'sale price') + kv([['You save', `${m(o.p - after)} (${num((1 - after / o.p) * 100, 2)}% total)`], ['Price after first discount', m(after1)], o.d2 ? ['Price after extra discount', m(after)] : null, o.t ? ['Tax', m(tax)] : null]) };
  } });

C({ name: 'Fuel Cost Calculator', desc: 'Trip fuel cost from distance, efficiency and price', icon: 'briefcase', pop: 42, tags: ['MONEY'],
  options: [{ id: 'd', label: 'Distance', type: 'number', value: 350, step: 'any' }, { id: 'du', label: 'Unit', type: 'select', value: 'km', options: [['km', 'km'], ['mi', 'miles']] }, { id: 'e', label: 'Efficiency', type: 'number', value: 7, step: 'any' }, { id: 'eu', label: 'Efficiency unit', type: 'select', value: 'L/100 km', options: ['L/100 km', 'km/L', 'mpg (US)', 'mpg (UK)'] }, { id: 'p', label: 'Fuel price per litre (or per gallon for mpg)', type: 'number', value: 1.8, step: 'any' }, { id: 'n', label: 'Split between', type: 'number', value: 1, min: 1 }],
  run(_, o) {
    const km = o.du === 'km' ? o.d : o.d * 1.609344, kpl = convFuel(o.e, o.eu, 'km/L'), litres = km / kpl;
    const usesGal = o.eu.startsWith('mpg'), galL = o.eu === 'mpg (UK)' ? 4.54609 : 3.785411784, qty = usesGal ? litres / galL : litres, cost = qty * o.p;
    const m = x => x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return { html: big(m(cost), o.n > 1 ? `${m(cost / o.n)} each for ${o.n} people` : 'total fuel cost') + kv([['Fuel needed', `${num(litres, 2)} L` + (usesGal ? ` (${num(qty, 2)} gal)` : '')], ['Cost per km', m(cost / km)], ['Cost per mile', m(cost / (km / 1.609344))], ['Round trip', m(cost * 2)]]) };
  } });

C({ name: 'Speed Distance Time', desc: 'Find speed, distance or time from the other two', icon: 'clock', pop: 48, tags: ['MATH'],
  options: [{ id: 'f', label: 'Find', type: 'select', value: 'time', options: [['speed', 'Speed'], ['dist', 'Distance'], ['time', 'Time']] }, { id: 's', label: 'Speed (km/h)', type: 'number', value: 90, step: 'any' }, { id: 'd', label: 'Distance (km)', type: 'number', value: 240, step: 'any' }, { id: 't', label: 'Time (h:mm:ss)', type: 'text', value: '2:40:00', width: 110 }],
  run(_, o) {
    if (o.f === 'speed') { const t = Math.abs(parseDur(o.t)) / 3600; if (!t) throw new Error('Enter a time'); const v = o.d / t; return { html: big(`${num(v, 3)} km/h`, `${num(v / 1.609344, 3)} mph · ${num(v / 3.6, 3)} m/s`) }; }
    if (o.f === 'dist') { const t = Math.abs(parseDur(o.t)) / 3600, d = o.s * t; return { html: big(`${num(d, 3)} km`, `${num(d / 1.609344, 3)} miles`) }; }
    if (!o.s) throw new Error('Speed must not be zero');
    const t = o.d / o.s * 3600; return { html: big(fmtDurS(t), `${num(t / 3600, 4)} hours`) };
  } });

T({ name: 'GPA Calculator', desc: 'Grade point average from letter grades and credits', icon: 'table', pop: 33, html: true, sample: 'Calculus, A-, 4\nHistory, B+, 3\nChemistry, A, 4\nArt, C, 2', tags: ['MATH'], placeholder: 'Each line: course, grade (letter or 0–4), credits',
  run(s) {
    const G = { 'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, 'D-': 0.7, F: 0 };
    const rows = []; let pts = 0, cr = 0;
    for (const line of s.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const p = line.split(/[,\t;]/).map(x => x.trim()); if (p.length < 3) { rows.push([line, 'Use: course, grade, credits', '']); continue; }
      const g = p[1].toUpperCase(), gp = G[g] ?? (isFinite(+g) && +g >= 0 && +g <= 4.3 ? +g : null), c = parseFloat(p[2]);
      if (gp == null || !(c >= 0)) { rows.push([p[0], `Unknown grade “${p[1]}” or credits`, '']); continue; }
      pts += gp * c; cr += c; rows.push([p[0], `${p[1]} (${gp.toFixed(1)})`, c]);
    }
    if (!cr) return { html: '<div class="note">Enter courses as “name, grade, credits”.</div>' + (rows.length ? U.table(['Course', 'Grade', 'Credits'], rows) : '') };
    return { html: big((pts / cr).toFixed(2), `GPA on a 4.0 scale · ${num(cr)} credits`) + U.table(['Course', 'Grade', 'Credits'], rows), copy: (pts / cr).toFixed(2) };
  } });

/* ---------- number formatting ---------- */
T({ name: 'Number Formatter', desc: 'Thousands separators, compact (1.2K), scientific and locales', icon: 'hash', pop: 36, sample: '1234567.891\n0.000123\n-98765', tags: ['CONVERT'],
  options: [{ id: 'f', label: 'Style', type: 'select', value: 'group', options: [['group', 'Grouped (1,234,567.89)'], ['compact', 'Compact (1.2M)'], ['compactlong', 'Compact long (1.2 million)'], ['sci', 'Scientific (1.23e6)'], ['eng', 'Engineering (1.23E6)'], ['pct', 'Percent'], ['plain', 'Plain (no separators)']] },
    { id: 'loc', label: 'Locale', type: 'select', value: 'en-US', options: [['en-US', 'English (US)'], ['en-IN', 'English (India) 12,34,567'], ['de-DE', 'German 1.234.567,89'], ['fr-FR', 'French 1 234 567,89'], ['ja-JP', 'Japanese'], ['ar-EG', 'Arabic']] }, { id: 'dp', label: 'Max decimals', type: 'number', value: 2, min: 0, max: 20 }],
  run: (s, o) => s.split(/\r?\n/).map(l => {
    const t = l.trim().replace(/[, _](?=\d{3})/g, ''); if (!t) return '';
    const v = Number(t); if (!isFinite(v)) return `“${l.trim()}” is not a number`;
    const opt = { maximumFractionDigits: o.dp };
    if (o.f === 'compact') Object.assign(opt, { notation: 'compact' });
    if (o.f === 'compactlong') Object.assign(opt, { notation: 'compact', compactDisplay: 'long' });
    if (o.f === 'sci') Object.assign(opt, { notation: 'scientific' });
    if (o.f === 'eng') Object.assign(opt, { notation: 'engineering' });
    if (o.f === 'pct') Object.assign(opt, { style: 'percent' });
    if (o.f === 'plain') Object.assign(opt, { useGrouping: false });
    return new Intl.NumberFormat(o.loc, opt).format(v);
  }).join('\n') });

/* ---------- QR code ---------- */
const QR = (() => {
  const ECC_CW = [[-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
  const ECC_BL = [[-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
  const LVL = { L: [0, 1], M: [1, 0], Q: [2, 3], H: [3, 2] }; // [table index, format bits]
  const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCw = (v, li) => Math.floor(rawModules(v) / 8) - ECC_CW[li][v] * ECC_BL[li][v];
  const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  function segment(text) {
    if (/^\d*$/.test(text)) return { mode: 1, n: text.length, bits: b => { for (let i = 0; i < text.length; i += 3) { const g = text.slice(i, i + 3); b(+g, g.length * 3 + 1); } }, cc: [10, 12, 14] };
    if ([...text].every(c => ALNUM.includes(c))) return { mode: 2, n: text.length, bits: b => { for (let i = 0; i < text.length; i += 2) { if (i + 1 < text.length) b(ALNUM.indexOf(text[i]) * 45 + ALNUM.indexOf(text[i + 1]), 11); else b(ALNUM.indexOf(text[i]), 6); } }, cc: [9, 11, 13] };
    const bytes = U.enc(text); return { mode: 4, n: bytes.length, bits: b => bytes.forEach(x => b(x, 8)), cc: [8, 16, 16] };
  }
  function gfMul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xff; }
  function rsDivisor(deg) { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = gfMul(root, 2); } return r; }
  function rsRem(data, div) { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= gfMul(c, f)); } return r; }
  function encode(text, level = 'M', minVer = 1, forceMask = -1) {
    const [li, fb] = LVL[level], seg = segment(text);
    let ver, bits;
    for (ver = minVer; ver <= 40; ver++) {
      const ccBits = seg.cc[ver < 10 ? 0 : ver < 27 ? 1 : 2];
      if (seg.n >= 1 << ccBits) continue;
      bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
      put(seg.mode, 4); put(seg.n, ccBits); seg.bits(put);
      if (bits.length <= dataCw(ver, li) * 8) break;
    }
    if (ver > 40) throw new Error('Text is too long for a QR code at this error-correction level');
    const cap = dataCw(ver, li) * 8;
    for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0xEC; data.length < cap / 8; p ^= 0xEC ^ 0x11) data.push(p);
    // ECC + interleave
    const nb = ECC_BL[li][ver], ecl = ECC_CW[li][ver], raw = Math.floor(rawModules(ver) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(ecl), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const dat = data.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1)); k += dat.length; const ecc = rsRem(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc)); }
    const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecl || j >= nShort) cw.push(b[i]); });
    // matrix
    const size = ver * 4 + 17, M = Array.from({ length: size }, () => new Array(size).fill(false)), F = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    if (ver > 1) {
      const n = Math.floor(ver / 7) + 2, step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, pos = [6];
      for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
      pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    }
    const drawFormat = mask => {
      const d = fb << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = (d << 10 | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true);
    };
    drawFormat(0);
    if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = ver << 12 | r; for (let i = 0; i < 18; i++) { const bt = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bt); set(c, a, bt); } }
    // codewords
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!F[y][x] && i < cw.length * 8) { M[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const applyMask = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; };
    const penalty = () => {
      let p = 0;
      const line = get => { for (let a = 0; a < size; a++) { let run = 1; for (let b = 1; b <= size; b++) { if (b < size && get(a, b) === get(a, b - 1)) run++; else { if (run >= 5) p += run - 2; run = 1; } } } };
      line((a, b) => M[a][b]); line((a, b) => M[b][a]);
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      const pat = [1, 0, 1, 1, 1, 0, 1];
      const chk = get => { for (let a = 0; a < size; a++) for (let b = 0; b + 7 <= size; b++) { if (!pat.every((v, k) => get(a, b + k) === !!v)) continue; const before = b >= 4 && [1, 2, 3, 4].every(k => !get(a, b - k)), after = b + 11 <= size && [7, 8, 9, 10].every(k => !get(a, b + k)); if (before || after) p += 40; } };
      chk((a, b) => M[a][b]); chk((a, b) => M[b][a]);
      let dark = 0; M.forEach(r => r.forEach(c => dark += c));
      p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
      return p;
    };
    let best = forceMask;
    if (best < 0) { let bp = Infinity; for (let m = 0; m < 8; m++) { applyMask(m); drawFormat(m); const pp = penalty(); if (pp < bp) { bp = pp; best = m; } applyMask(m); } }
    applyMask(best); drawFormat(best);
    return { size, modules: M, version: ver, mask: best, mode: { 1: 'Numeric', 2: 'Alphanumeric', 4: 'Byte (UTF-8)' }[seg.mode] };
  }
  return { encode };
})();
TB.QR = QR;
function qrSvg(q, margin, fg, bg) {
  const n = q.size + margin * 2; let d = '';
  q.modules.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + margin},${y + margin}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}
function qrCanvas(q, scale, margin, fg, bg) {
  const n = (q.size + margin * 2) * scale, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, n, n); x.fillStyle = fg;
  q.modules.forEach((r, yy) => r.forEach((v, xx) => { if (v) x.fillRect((xx + margin) * scale, (yy + margin) * scale, scale, scale); }));
  return c;
}
TB.qrCanvas = qrCanvas; TB.qrSvg = qrSvg;
T({ name: 'QR Code Generator', desc: 'QR codes for links, text, Wi-Fi and contacts as PNG or SVG', icon: 'grid', pop: 17, tags: ['IMAGE'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>TYPE</span><select class="inp" id="qrT"><option value="text">Text or link</option><option value="wifi">Wi-Fi network</option><option value="email">Email</option><option value="tel">Phone number</option><option value="sms">SMS</option><option value="vcard">Contact card</option></select></label>
      <label class="field"><span>ERROR CORRECTION</span><select class="inp" id="qrE"><option value="L">Low (7%)</option><option value="M" selected>Medium (15%)</option><option value="Q">Quartile (25%)</option><option value="H">High (30%)</option></select></label>
      <label class="field"><span>SIZE (PX)</span><input class="inp" type="number" id="qrS" value="512" min="64" max="4096" step="32" style="width:90px"></label><label class="field"><span>MARGIN</span><input class="inp" type="number" id="qrM" value="4" min="0" max="20" style="width:70px"></label>
      <label class="field"><span>COLOR</span><input type="color" id="qrF" value="#000000"></label><label class="field"><span>BACKGROUND</span><input type="color" id="qrB" value="#ffffff"></label></div>
      <div class="panes"><div class="pane" id="qrFields"></div><div class="pane" style="align-items:center"><div id="qrOut" style="width:100%;max-width:360px;background:#fff;border:var(--bw) solid var(--ink);border-radius:var(--r-lg);overflow:hidden"></div>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="qrPng">Download PNG</button><button class="btn" id="qrSvg">Download SVG</button><button class="btn" id="qrCp">Copy image</button></div><div class="note" id="qrN"></div></div></div>`;
    const $ = s => el.querySelector(s);
    const F = {
      text: [['t', 'TEXT OR URL', 'textarea', 'https://example.com']],
      wifi: [['ssid', 'NETWORK NAME (SSID)', 'text', 'MyWiFi'], ['pw', 'PASSWORD', 'text', ''], ['enc', 'SECURITY', 'select', 'WPA', ['WPA', 'WEP', 'nopass']], ['hid', 'HIDDEN NETWORK', 'check']],
      email: [['to', 'EMAIL ADDRESS', 'text', 'someone@example.com'], ['sub', 'SUBJECT', 'text', ''], ['body', 'MESSAGE', 'textarea', '']],
      tel: [['tel', 'PHONE NUMBER', 'text', '+15551234567']],
      sms: [['tel', 'PHONE NUMBER', 'text', '+15551234567'], ['body', 'MESSAGE', 'textarea', '']],
      vcard: [['fn', 'FULL NAME', 'text', 'Ada Lovelace'], ['org', 'ORGANIZATION', 'text', ''], ['tel', 'PHONE', 'text', ''], ['email', 'EMAIL', 'text', ''], ['url', 'WEBSITE', 'text', ''], ['adr', 'ADDRESS', 'text', '']],
    };
    const fields = () => { $('#qrFields').innerHTML = '<div class="stack">' + F[$('#qrT').value].map(([id, l, t, v, opts]) => t === 'check' ? `<label class="check"><input type="checkbox" id="qf-${id}">${l.toLowerCase()}</label>` : `<label class="field"><span>${l}</span>${t === 'textarea' ? `<textarea class="inp" id="qf-${id}" rows="5">${U.esc(v || '')}</textarea>` : t === 'select' ? `<select class="inp" id="qf-${id}">${opts.map(o => `<option>${o}</option>`).join('')}</select>` : `<input class="inp" id="qf-${id}" value="${U.esc(v || '')}">`}</label>`).join('') + '</div>'; };
    const g = id => { const f = $('#qf-' + id); return f ? (f.type === 'checkbox' ? f.checked : f.value) : ''; };
    const wesc = s => s.replace(/([\\;,:"])/g, '\\$1');
    const payload = () => {
      switch ($('#qrT').value) {
        case 'text': return g('t');
        case 'wifi': return `WIFI:T:${g('enc')};S:${wesc(g('ssid'))};${g('enc') !== 'nopass' ? `P:${wesc(g('pw'))};` : ''}${g('hid') ? 'H:true;' : ''};`;
        case 'email': { const q = [g('sub') && 'subject=' + encodeURIComponent(g('sub')), g('body') && 'body=' + encodeURIComponent(g('body'))].filter(Boolean).join('&'); return `mailto:${g('to')}${q ? '?' + q : ''}`; }
        case 'tel': return `tel:${g('tel').replace(/[^\d+]/g, '')}`;
        case 'sms': return `SMSTO:${g('tel').replace(/[^\d+]/g, '')}:${g('body')}`;
        case 'vcard': { const e = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'); return ['BEGIN:VCARD', 'VERSION:3.0', `FN:${e(g('fn'))}`, `N:${e(g('fn').split(' ').slice(-1)[0] || '')};${e(g('fn').split(' ').slice(0, -1).join(' '))};;;`, g('org') && `ORG:${e(g('org'))}`, g('tel') && `TEL:${g('tel')}`, g('email') && `EMAIL:${g('email')}`, g('url') && `URL:${g('url')}`, g('adr') && `ADR:;;${e(g('adr'))};;;;`, 'END:VCARD'].filter(Boolean).join('\n'); }
      }
    };
    let q = null;
    const upd = () => {
      const text = payload();
      if (!text) { $('#qrOut').innerHTML = ''; $('#qrN').textContent = 'Enter some content'; q = null; return; }
      try { q = QR.encode(text, $('#qrE').value); } catch (e) { $('#qrOut').innerHTML = ''; $('#qrN').className = 'note err'; $('#qrN').textContent = e.message; q = null; return; }
      $('#qrOut').innerHTML = qrSvg(q, +$('#qrM').value, $('#qrF').value, $('#qrB').value).replace('<svg ', '<svg style="display:block;width:100%" ');
      $('#qrN').className = 'note'; $('#qrN').textContent = `Version ${q.version} · ${q.size}×${q.size} modules · ${q.mode} · mask ${q.mask} · ${U.enc(text).length} bytes`;
    };
    const canvas = () => { const m = +$('#qrM').value, n = q.size + m * 2, sc = Math.max(1, Math.round(+$('#qrS').value / n)); return qrCanvas(q, sc, m, $('#qrF').value, $('#qrB').value); };
    $('#qrPng').onclick = async () => { if (q) U.download('qr-code.png', await U.canvasBlob(canvas())); };
    $('#qrSvg').onclick = () => { if (q) U.download('qr-code.svg', qrSvg(q, +$('#qrM').value, $('#qrF').value, $('#qrB').value), 'image/svg+xml'); };
    $('#qrCp').onclick = async () => { if (!q) return; try { const b = await U.canvasBlob(canvas()); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast('Image copied'); } catch { toast('Copying images is not supported here. Use Download.'); } };
    $('#qrT').onchange = () => { fields(); upd(); };
    el.addEventListener('input', e => { if (e.target.id !== 'qrT') upd(); });
    el.addEventListener('change', e => { if (e.target.id !== 'qrT') upd(); });
    fields(); upd();
  } });

/* ---------- EAN / UPC barcodes ---------- */
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = EAN_L.map(s => [...s].map(c => c === '0' ? '1' : '0').join(''));
const EAN_P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const eanCheck = d => { const s = [...d].reverse().reduce((a, c, i) => a + +c * (i % 2 ? 1 : 3), 0); return String((10 - s % 10) % 10); };
function eanBits(code, type) {
  let d = code.replace(/\D/g, '');
  const len = { ean13: 12, upca: 11, ean8: 7 }[type];
  if (d.length === len) d += eanCheck(d);
  else if (d.length === len + 1) { if (eanCheck(d.slice(0, -1)) !== d.slice(-1)) throw new Error(`Check digit should be ${eanCheck(d.slice(0, -1))}, not ${d.slice(-1)}`); }
  else throw new Error(`${{ ean13: 'EAN-13', upca: 'UPC-A', ean8: 'EAN-8' }[type]} needs ${len} digits (or ${len + 1} with the check digit)`);
  if (type === 'ean8') return { digits: d, bits: '101' + [...d.slice(0, 4)].map(c => EAN_L[c]).join('') + '01010' + [...d.slice(4)].map(c => EAN_R[c]).join('') + '101' };
  const full = type === 'upca' ? '0' + d : d, par = EAN_P[full[0]];
  return { digits: d, full, bits: '101' + [...full.slice(1, 7)].map((c, i) => (par[i] === 'L' ? EAN_L : EAN_G)[c]).join('') + '01010' + [...full.slice(7)].map(c => EAN_R[c]).join('') + '101' };
}
TB.eanBits = eanBits;
T({ name: 'Barcode Generator', desc: 'EAN-13, UPC-A and EAN-8 product barcodes as SVG or PNG', icon: 'binary', pop: 29, tags: ['IMAGE'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>TYPE</span><select class="inp" id="bcT"><option value="ean13">EAN-13</option><option value="upca">UPC-A</option><option value="ean8">EAN-8</option></select></label><label class="field"><span>DIGITS</span><input class="inp mono" id="bcD" value="590123412345" style="width:180px"></label><label class="field"><span>BAR WIDTH</span><input class="inp" type="number" id="bcW" value="3" min="1" max="10" style="width:70px"></label><label class="field"><span>HEIGHT</span><input class="inp" type="number" id="bcH" value="100" min="20" max="400" style="width:80px"></label></div>
      <div class="card" style="background:#fff;text-align:center"><div id="bcO"></div></div><div class="row" style="margin-top:12px"><button class="btn primary" id="bcPng">Download PNG</button><button class="btn" id="bcSvg">Download SVG</button></div><div class="note" id="bcN"></div>`;
    const $ = s => el.querySelector(s); let svg = '';
    const SAMPLES = { ean13: '590123412345', upca: '03600029145', ean8: '9638507' };
    const upd = () => {
      try {
        const { digits, bits } = eanBits($('#bcD').value, $('#bcT').value), w = +$('#bcW').value, h = +$('#bcH').value, q = 11 * w, W = bits.length * w + q * 2, H = h + 26;
        const guard = i => i < 3 || (i >= bits.length - 3) || (i >= (bits.length - 5) / 2 && i < (bits.length + 5) / 2);
        let rects = ''; [...bits].forEach((b, i) => { if (b === '1') rects += `<rect x="${q + i * w}" y="0" width="${w}" height="${guard(i) ? h + 10 : h}"/>`; });
        let txt; const ty = h + 22, fs = 16;
        if ($('#bcT').value === 'ean13') txt = `<text x="${q - 4}" y="${ty}" text-anchor="end">${digits[0]}</text><text x="${q + (3 + 21) * w}" y="${ty}" text-anchor="middle">${digits.slice(1, 7)}</text><text x="${q + (50 + 21) * w}" y="${ty}" text-anchor="middle">${digits.slice(7)}</text>`;
        else if ($('#bcT').value === 'upca') txt = `<text x="${q - 4}" y="${ty}" text-anchor="end">${digits[0]}</text><text x="${q + (3 + 21) * w}" y="${ty}" text-anchor="middle">${digits.slice(1, 6)}</text><text x="${q + (50 + 21) * w}" y="${ty}" text-anchor="middle">${digits.slice(6, 11)}</text><text x="${W - q + 4}" y="${ty}">${digits[11]}</text>`;
        else txt = `<text x="${q + (3 + 14) * w}" y="${ty}" text-anchor="middle">${digits.slice(0, 4)}</text><text x="${q + (36 + 14) * w}" y="${ty}" text-anchor="middle">${digits.slice(4)}</text>`;
        svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects}</g><g font-family="monospace" font-size="${fs}" fill="#000">${txt}</g></svg>`;
        $('#bcO').innerHTML = svg; $('#bcN').className = 'note'; $('#bcN').textContent = `Full code: ${digits} (check digit ${digits.slice(-1)})`;
      } catch (e) { svg = ''; $('#bcO').innerHTML = ''; $('#bcN').className = 'note err'; $('#bcN').textContent = e.message; }
    };
    $('#bcT').onchange = () => { $('#bcD').value = SAMPLES[$('#bcT').value]; upd(); };
    $('#bcSvg').onclick = () => svg && U.download('barcode.svg', svg, 'image/svg+xml');
    $('#bcPng').onclick = async () => { if (!svg) return; const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); U.download('barcode.png', await U.canvasBlob(c)); };
    el.addEventListener('input', upd); upd();
  } });

TB.utils = { ymd, dayDiff, isoWeek, parseDur, fmtDurS, fracStr, mixedStr, fracDec };
})();
