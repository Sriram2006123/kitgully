/* Student category: CGPA, percentage conversions, target CGPA, attendance and marks. */
'use strict';
(function () {
const T = o => TB.add(Object.assign({ cat: 'student', icon: 'grad', tags: ['STUDENT'] }, o));
const C = o => T(Object.assign({ noInput: true, html: true, rerun: 'Calculate' }, o));
const n = (label, id, value, extra = {}) => Object.assign({ id, label, type: 'number', value, step: 'any', width: 120 }, extra);
const f2 = v => isFinite(v) ? (Math.round(v * 100) / 100).toFixed(2) : '—';
const num = (v, d = 2) => isFinite(v) ? String(+(+v).toFixed(d)) : '—';
const big = (v, sub) => `<div class="big-out">${v}</div>${sub ? `<div class="note" style="margin:2px 0 12px">${sub}</div>` : ''}`;
const kv = rows => U.kv(rows.filter(Boolean).map(r => [r[0], String(r[1])]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('tb-' + k)) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('tb-' + k, JSON.stringify(v)); } catch {} };
const need = (v, what) => { if (!isFinite(v)) throw new Error('Enter ' + what); return v; };

/* UGC / AICTE 10-point marks bands (used by the marks tool) */
const SCALES = { ugc: { grades: [['O', 10, 90], ['A+', 9, 80], ['A', 8, 70], ['B+', 7, 60], ['B', 6, 50], ['C', 5, 45], ['P', 4, 40], ['F', 0, 0]] } };
const fromMarks = (sc, m) => sc.grades.find(g => g[2] >= 0 && m >= g[2]) || sc.grades[sc.grades.length - 1];

/* percentage formulas (most common published rules) */
const FORM = [
  ['x10', 'CGPA × 10 (Anna University and many others)', c => c * 10, p => p / 10],
  ['x95', 'CGPA × 9.5 (CBSE and many universities)', c => c * 9.5, p => p / 9.5],
  ['aicte', '(CGPA − 0.75) × 10 (AICTE / VTU)', c => (c - 0.75) * 10, p => p / 10 + 0.75],
  ['mu', '7.1 × CGPA + 11 (Mumbai University)', c => 7.1 * c + 11, p => (p - 11) / 7.1],
  ['gpa4', 'GPA ÷ 4 × 100 (4.0 scale)', c => c / 4 * 100, p => p / 100 * 4],
];
const FORM_NOTE = '<div class="note">Universities use different formulas. Use the one printed on your mark sheet or your university website; employers and admissions usually ask for that one.</div>';

/* ---------- CGPA ---------- */
T({ name: 'CGPA Calculator', desc: 'Overall CGPA from each semester’s SGPA, credit-weighted or simple average', pop: 2,
  render(el) {
    let st = load('cgpa', { rows: [{ s: 8.2, c: 22 }, { s: 7.9, c: 24 }, { s: 8.6, c: 23 }, { s: 8.4, c: 22 }] });
    el.innerHTML = `<div class="gp-grid"><div><div class="gp-rows cg" id="cgR"></div>
      <div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn" id="cgAdd">+ Add semester</button><button class="btn" id="cgClr">Clear all</button></div>
      <div class="note">Leave credits empty for a simple average of SGPAs. Fill them in for the credit-weighted CGPA most universities use.</div></div>
      <div class="card gp-res" id="cgOut"></div></div>`;
    const $ = s => el.querySelector(s);
    const rowsHTML = () => { $('#cgR').innerHTML = `<div class="gp-row gp-head"><span>Semester</span><span>SGPA</span><span>Credits</span><span></span></div>` + st.rows.map((r, i) => `<div class="gp-row" data-i="${i}"><span class="gp-sem">Sem ${i + 1}</span>
      <input class="inp" data-k="s" type="number" min="0" max="10" step="any" value="${r.s ?? ''}" placeholder="0–10"><input class="inp" data-k="c" type="number" min="0" step="any" value="${r.c ?? ''}" placeholder="optional"><button class="icon-btn" data-del title="Remove">×</button></div>`).join(''); };
    const calc = () => {
      const v = st.rows.map((r, i) => ({ i, s: parseFloat(r.s), c: parseFloat(r.c) })).filter(r => isFinite(r.s));
      const out = $('#cgOut');
      if (!v.length) { out.innerHTML = '<div class="note" style="margin:0">Enter at least one semester SGPA.</div>'; return; }
      if (v.some(r => r.s < 0 || r.s > 10)) { out.innerHTML = '<div class="note" style="margin:0;color:var(--bad)">SGPA must be between 0 and 10.</div>'; return; }
      const weighted = v.every(r => r.c > 0), C = weighted ? v.reduce((a, r) => a + r.c, 0) : v.length;
      const g = weighted ? v.reduce((a, r) => a + r.s * r.c, 0) / C : v.reduce((a, r) => a + r.s, 0) / v.length;
      const best = v.reduce((a, r) => r.s > a.s ? r : a), worst = v.reduce((a, r) => r.s < a.s ? r : a);
      out.innerHTML = `<div class="lbl2">Your CGPA</div><div class="gp-big">${f2(g)}<small> / 10</small></div><div class="gp-bar"><span style="width:${Math.min(100, g * 10)}%"></span></div>
        <div class="gp-chart">${v.map(r => `<div title="Sem ${r.i + 1}: ${r.s}"><span style="height:${r.s * 10}%"></span><small>S${r.i + 1}</small></div>`).join('')}</div>
        ${kv([['Method', weighted ? `Credit-weighted (${num(C)} credits)` : 'Simple average (no credits entered)'], ['Semesters', v.length], ['Best semester', `Sem ${best.i + 1} · ${best.s}`], ['Lowest semester', `Sem ${worst.i + 1} · ${worst.s}`],
          ['Percentage (×9.5)', num(g * 9.5) + '%'], ['Percentage (×10)', num(g * 10) + '%'], ['Percentage ((CGPA−0.75)×10)', num((g - 0.75) * 10) + '%']])}
        <div class="note">Need a target? Try the <a href="#/t/target-cgpa-calculator" style="color:var(--accent);font-weight:700">Target CGPA Calculator</a>.</div>`;
      save('cgpa', st);
    };
    rowsHTML(); calc();
    $('#cgR').addEventListener('input', e => { const row = e.target.closest('.gp-row[data-i]'); if (!row) return; st.rows[+row.dataset.i][e.target.dataset.k] = e.target.value; calc(); });
    $('#cgR').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (!d) return; st.rows.splice(+d.closest('.gp-row').dataset.i, 1); rowsHTML(); calc(); });
    $('#cgAdd').onclick = () => { st.rows.push({ s: '', c: '' }); rowsHTML(); calc(); const ins = el.querySelectorAll('.gp-row[data-i] [data-k=s]'); ins[ins.length - 1].focus(); };
    $('#cgClr').onclick = () => { st.rows = [{ s: '', c: '' }]; rowsHTML(); calc(); };
  } });

/* ---------- conversions ---------- */
const formOpt = { id: 'f', label: 'Formula', type: 'select', value: 'x95', options: FORM.map(f => [f[0], f[1]]).concat([['custom', 'Custom: multiplier and offset']]) };
C({ name: 'CGPA to Percentage Converter', desc: 'Convert CGPA or GPA to percentage with CBSE, AICTE/VTU, Mumbai University and other formulas', pop: 3,
  options: [n('CGPA', 'c', 8.2), formOpt, n('Custom multiplier', 'm', 9.5), n('Custom offset', 'k', 0)],
  run(_, o) {
    const c = need(o.c, 'your CGPA'); if (c < 0 || c > 10) throw new Error('CGPA must be between 0 and 10');
    const f = FORM.find(x => x[0] === o.f), p = f ? f[2](c) : c * o.m + o.k;
    return { html: big(num(p) + '%', f ? f[1] : `CGPA × ${o.m} + ${o.k}`) + U.table(['Formula', 'Percentage'], FORM.map(x => [x[1], x[0] === 'gpa4' && c > 4 ? 'n/a (above 4)' : num(x[2](c)) + '%'])) + FORM_NOTE };
  } });
C({ name: 'Percentage to CGPA Converter', desc: 'Turn a percentage back into CGPA or GPA using common university formulas', pop: 4,
  options: [n('Percentage', 'p', 78), formOpt, n('Custom multiplier', 'm', 9.5), n('Custom offset', 'k', 0)],
  run(_, o) {
    const p = need(o.p, 'your percentage'); if (p < 0 || p > 100) throw new Error('Percentage must be between 0 and 100');
    const f = FORM.find(x => x[0] === o.f), c = f ? f[3](p) : (p - o.k) / o.m;
    return { html: big(f2(c), f ? f[1] : `(% − ${o.k}) ÷ ${o.m}`) + U.table(['Formula', 'CGPA'], FORM.map(x => [x[1], f2(x[3](p))])) + FORM_NOTE };
  } });

/* ---------- target ---------- */
C({ name: 'Target CGPA Calculator', desc: 'The SGPA you need in the remaining semesters to reach your target CGPA', pop: 5,
  options: [n('Current CGPA', 'cur', 7.6), n('Semesters completed', 'done', 4), n('Target CGPA', 'tgt', 8.0), n('Semesters remaining', 'rem', 4), n('Credits per semester (optional)', 'cps', '')],
  run(_, o) {
    const cur = need(o.cur, 'your current CGPA'), done = need(o.done, 'semesters completed'), tgt = need(o.tgt, 'your target'), rem = need(o.rem, 'semesters remaining');
    if (!(rem > 0)) throw new Error('Semesters remaining must be at least 1');
    if ([cur, tgt].some(x => x < 0 || x > 10)) throw new Error('CGPA values must be between 0 and 10');
    const req = (tgt * (done + rem) - cur * done) / rem, maxEnd = (cur * done + 10 * rem) / (done + rem);
    let head;
    if (req <= 0) head = big('Already there', `Even 0 in the remaining semesters keeps you at ${f2((cur * done) / (done + rem))} or above … but don't test it!`);
    else if (req > 10) head = big('Not reachable', `You'd need ${f2(req)} per semester. The best you can finish with is ${f2(maxEnd)} (all 10s).`);
    else head = big(f2(req), `average SGPA needed in each of your ${rem} remaining semester${rem > 1 ? 's' : ''}`);
    const rows = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(s => [num(s), f2((cur * done + s * rem) / (done + rem))]);
    return { html: head + kv([['Current CGPA', `${f2(cur)} after ${done} semester${done == 1 ? '' : 's'}`], ['Target', f2(tgt)], ['Highest possible final CGPA', f2(maxEnd)], ['Difficulty', req <= 0 ? 'Done' : req > 10 ? 'Not possible' : req >= 9 ? 'Very hard' : req >= 8 ? 'Hard' : req >= 7 ? 'Achievable' : 'Comfortable']])
      + `<div class="lbl2" style="margin:16px 0 6px">If you average this SGPA from now on</div>` + U.table(['SGPA each semester', 'Final CGPA'], rows)
      + `<div class="note">Assumes every semester has equal credits${o.cps ? ` (${o.cps})` : ''}. For uneven credits, use the CGPA Calculator with your expected SGPAs.</div>` };
  } });

/* ---------- attendance ---------- */
C({ name: 'Attendance Calculator', desc: 'Your attendance %, how many classes you can skip, or how many you must attend to reach 75%', icon: 'clock', pop: 6,
  options: [n('Classes attended', 'a', 42), n('Total classes held', 't', 60), n('Required attendance %', 'r', 75)],
  run(_, o) {
    const a = need(o.a, 'classes attended'), t = need(o.t, 'total classes'), r = need(o.r, 'the required %') / 100;
    if (!(t > 0) || a < 0 || a > t) throw new Error('Attended must be between 0 and the total classes held');
    if (!(r > 0 && r < 1)) throw new Error('Required % must be between 1 and 99');
    const cur = a / t * 100;
    let head, extra;
    if (a / t >= r) { const y = Math.floor(a / r - t + 1e-9); head = big(`${num(cur)}%`, `You're above ${o.r}%.`); extra = [['Classes you can skip', y > 0 ? `${y} in a row and stay at ${o.r}%+` : 'None: missing the next class drops you below']]; }
    else { const x = Math.ceil((r * t - a) / (1 - r) - 1e-9); head = big(`${num(cur)}%`, `You're below ${o.r}%.`); extra = [['Classes you must attend', `${x} in a row to reach ${o.r}%`], ['Attendance after that', num((a + x) / (t + x) * 100) + '%']]; }
    const nxt = [1, 2, 3, 5, 10].map(k => [k, num((a + k) / (t + k) * 100) + '%', num(a / (t + k) * 100) + '%']);
    return { html: head + kv([['Attended', `${a} of ${t}`], ...extra]) + `<div class="lbl2" style="margin:16px 0 6px">Next few classes</div>` + U.table(['Next classes', 'If you attend all', 'If you miss all'], nxt) };
  } });

/* ---------- marks ---------- */
C({ name: 'Marks Percentage Calculator', desc: 'Total, percentage, grade and CGPA equivalent from your subject marks', icon: 'text', pop: 7,
  options: [{ id: 'm', label: 'Marks, one subject per line (e.g. Maths 86/100 or just 86)', type: 'textarea', full: true, rows: 6, value: 'Maths 86/100\nPhysics 74/100\nChemistry 81/100\nEnglish 69/80\nComputer 47/50' }, n('Default max marks', 'mx', 100)],
  run(_, o) {
    const rows = []; let got = 0, max = 0;
    String(o.m || '').split(/\n/).map(l => l.trim()).filter(Boolean).forEach((l, i) => {
      const m = l.match(/(-?\d+(?:\.\d+)?)\s*(?:\/|out of|of)\s*(\d+(?:\.\d+)?)\s*$/i) || l.match(/(-?\d+(?:\.\d+)?)\s*$/);
      if (!m) return;
      const g = +m[1], mx = m[2] ? +m[2] : (o.mx || 100), name = l.slice(0, m.index).replace(/[:\-–]+\s*$/, '').trim() || 'Subject ' + (i + 1);
      if (!(mx > 0) || g < 0 || g > mx) throw new Error(`Check “${l}”: marks must be between 0 and the maximum`);
      got += g; max += mx; rows.push([name, `${num(g)} / ${num(mx)}`, num(g / mx * 100) + '%', fromMarks(SCALES.ugc, g / mx * 100)[0]]);
    });
    if (!max) throw new Error('Enter at least one mark, e.g. “Maths 86/100”');
    const p = got / max * 100, gr = fromMarks(SCALES.ugc, p);
    return { html: big(num(p) + '%', `${num(got)} out of ${num(max)}`) + kv([['Grade (UGC 10-point bands)', `${gr[0]} · ${gr[1]} points`], ['CGPA equivalent (÷9.5)', f2(p / 9.5)], ['CGPA equivalent (÷10)', f2(p / 10)]]) + U.table(['Subject', 'Marks', '%', 'Grade'], rows) };
  } });
})();
