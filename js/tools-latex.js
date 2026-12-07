/* LaTeX Editor: real TeX Live (pdfLaTeX / XeLaTeX + BibTeX) compiled in the browser with WebAssembly.
   Engine: @siglum/engine (MIT), bundled into /vendor/siglum by latex-build/build.mjs.
   The TeX programs and packages are downloaded once from packages.siglum.org and then cached in the browser;
   the user's own files never leave the device. */
'use strict';
(function () {
const base = new URL('..', (document.currentScript && document.currentScript.src) || document.baseURI).href;
const KEY = 'kg-latex-project';
const TEXT_EXT = /\.(tex|bib|bst|sty|cls|cfg|def|clo|txt|md|bbl|ltx|dtx|ins|csv|dat|lua|tikz|pgf|latexmkrc)$/i;
const isText = n => TEXT_EXT.test(n) || !/\.[^./]+$/.test(n);

/* ---------- engine (shared across visits so it stays warm) ---------- */
let compilerP = null, statusFn = () => {};
const engLog = []; // engine messages, shown under the TeX log
function engine() {
  return compilerP = compilerP || (async () => {
    const { SiglumCompiler, resolveRuntime } = await import(base + 'vendor/siglum/siglum.js');
    statusFn('Finding the TeX Live release…');
    const rt = await resolveRuntime();
    const c = new SiglumCompiler({ ...rt, workerUrl: base + 'vendor/siglum/worker.js', xzwasmUrl: base + 'vendor/siglum/xzwasm.js',
      onLog: m => { const s = String(m).trim(); engLog.push(s); if (engLog.length > 400) engLog.splice(0, 100); if (/^(Fetch(ing|ed)|Loading WASM|Running BibTeX|Preloading|Compiler initialized|\[TEXLIVE\] Fetching|Downloaded|Pass \d|Compil)/.test(s)) statusFn(s.replace(/\s*via https?:\S+/, '').replace(/^\[TEXLIVE\] /, '').slice(0, 90)); } });
    await c.init();
    return c;
  })().catch(e => { compilerP = null; throw e; });
}

/* ---------- templates (our own starter documents) ---------- */
const TPL = {
  article: { name: 'Article', files: { 'main.tex': String.raw`\documentclass[11pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath,amssymb}
\usepackage{graphicx}
\usepackage{hyperref}

\title{My First Document}
\author{Your Name}
\date{\today}

\begin{document}
\maketitle

\section{Introduction}\label{sec:intro}
Welcome to the KitGully \LaTeX{} editor. Everything is compiled by a real
TeX engine running inside your browser, so your files stay on your device.

\section{Some maths}
The quadratic formula is shown in Equation~\eqref{eq:quad}:
\begin{equation}\label{eq:quad}
  x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
\end{equation}
See Section~\ref{sec:intro} for the introduction.

\begin{itemize}
  \item Press \textbf{Ctrl+Enter} to compile.
  \item Type a backslash to get command suggestions.
\end{itemize}

\end{document}
` } },
  paper: { name: 'Research paper + BibTeX', files: { 'main.tex': String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[margin=2.5cm]{geometry}
\usepackage{amsmath}
\usepackage{booktabs}
\usepackage{hyperref}

\title{A Short Study of Something Interesting}
\author{First Author \and Second Author}
\date{}

\begin{document}
\maketitle

\begin{abstract}
This template shows a paper layout with a table, a numbered equation and
references managed with Bib\TeX{}. Replace the text with your own work.
\end{abstract}

\section{Introduction}
Classic results in this area are described by Knuth~\cite{knuth1984} and
Lamport~\cite{lamport1994}.

\section{Method}
We measure the score $s$ as
\begin{equation}\label{eq:score}
  s = \frac{1}{n}\sum_{i=1}^{n} x_i .
\end{equation}

\section{Results}
Table~\ref{tab:res} lists the results computed with Equation~\eqref{eq:score}.
\begin{table}[h]
  \centering
  \begin{tabular}{lrr}
    \toprule
    Method & Score & Time (s) \\
    \midrule
    Baseline & 0.71 & 12.0 \\
    Ours     & 0.84 & 9.5 \\
    \bottomrule
  \end{tabular}
  \caption{Example results.}\label{tab:res}
\end{table}

\bibliographystyle{plain}
\bibliography{refs}
\end{document}
`, 'refs.bib': `@book{knuth1984,
  author    = {Donald E. Knuth},
  title     = {The {\\TeX}book},
  publisher = {Addison-Wesley},
  year      = {1984}
}

@book{lamport1994,
  author    = {Leslie Lamport},
  title     = {{\\LaTeX}: A Document Preparation System},
  publisher = {Addison-Wesley},
  edition   = {2},
  year      = {1994}
}
` } },
  slides: { name: 'Slides (Beamer)', files: { 'main.tex': String.raw`\documentclass{beamer}
\usetheme{Madrid}
\title{My Presentation}
\author{Your Name}
\date{\today}

\begin{document}

\begin{frame}
  \titlepage
\end{frame}

\begin{frame}{Outline}
  \tableofcontents
\end{frame}

\section{Idea}
\begin{frame}{The idea}
  \begin{itemize}
    \item<1-> First point
    \item<2-> Second point appears on click
    \item<3-> Third point
  \end{itemize}
\end{frame}

\section{Maths}
\begin{frame}{A formula}
  \begin{block}{Euler's identity}
    \[ e^{i\pi} + 1 = 0 \]
  \end{block}
\end{frame}

\end{document}
` } },
  cv: { name: 'CV / Resume', files: { 'main.tex': String.raw`\documentclass[10pt]{article}
\usepackage[margin=1.8cm]{geometry}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage[hidelinks]{hyperref}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\titleformat{\section}{\large\bfseries\uppercase}{}{0pt}{}[\titlerule]
\titlespacing{\section}{0pt}{12pt}{6pt}
\newcommand{\entry}[4]{\textbf{#1} \hfill #2\\ \textit{#3} \hfill #4\par\smallskip}

\begin{document}
{\LARGE\bfseries Your Name}\par\medskip
City, Country \;|\; you@example.com \;|\; +00 00000 00000 \;|\; \href{https://example.com}{example.com}

\section{Summary}
One or two lines about what you do and what you are looking for.

\section{Experience}
\entry{Job Title}{2023 -- Present}{Company Name}{City}
\begin{itemize}[leftmargin=*,itemsep=1pt]
  \item Achievement with a number, e.g. cut load time by 40\%.
  \item Another result you are proud of.
\end{itemize}

\section{Education}
\entry{Degree Name}{2019 -- 2023}{University Name}{CGPA 8.5/10}

\section{Skills}
\textbf{Languages:} Python, JavaScript, C \\
\textbf{Tools:} Git, Linux, \LaTeX

\end{document}
` } },
  letter: { name: 'Letter', files: { 'main.tex': String.raw`\documentclass[11pt]{letter}
\usepackage[margin=2.5cm]{geometry}
\signature{Your Name}
\address{Your Street 1 \\ Your City \\ PIN 000000}

\begin{document}
\begin{letter}{The Manager \\ Company Name \\ Their City}
\opening{Dear Sir or Madam,}

I am writing to ask about \ldots. Write the body of your letter here.

Thank you for your time.

\closing{Yours faithfully,}
\end{letter}
\end{document}
` } },
  tikz: { name: 'TikZ drawing', files: { 'main.tex': String.raw`\documentclass[border=10pt]{standalone}
\usepackage{tikz}
\usetikzlibrary{arrows.meta,positioning}

\begin{document}
\begin{tikzpicture}[box/.style={draw,rounded corners,minimum width=2.4cm,minimum height=9mm,fill=blue!8},
                    >={Stealth}]
  \node[box] (in) {Input};
  \node[box, right=1.5cm of in] (work) {Process};
  \node[box, right=1.5cm of work] (out) {Output};
  \draw[->, thick] (in) -- (work);
  \draw[->, thick] (work) -- (out);
  \draw[->, dashed] (out.south) to[bend left=30] node[below] {feedback} (in.south);
\end{tikzpicture}
\end{document}
` } },
  homework: { name: 'Maths homework', files: { 'main.tex': String.raw`\documentclass[12pt]{article}
\usepackage[margin=2cm]{geometry}
\usepackage{amsmath,amssymb,amsthm}
\newtheorem*{solution}{Solution}

\begin{document}
\textbf{Course name} \hfill \textbf{Assignment 1} \\
Your Name \hfill \today
\hrule\bigskip

\paragraph{Problem 1.} Show that $\displaystyle\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$.

\begin{solution}
By induction on $n$. For $n=1$ both sides equal $1$. Assume it holds for $n$; then
\begin{align*}
  \sum_{k=1}^{n+1} k &= \frac{n(n+1)}{2} + (n+1) \\
                     &= \frac{(n+1)(n+2)}{2}. \qedhere
\end{align*}
\end{solution}

\paragraph{Problem 2.} Solve $\begin{pmatrix} 2 & 1 \\ 1 & 3 \end{pmatrix}\mathbf{x} = \begin{pmatrix} 3 \\ 5 \end{pmatrix}$.

\end{document}
` } },
};

/* ---------- autocomplete words ---------- */
const CMDS = ('documentclass usepackage begin end section subsection subsubsection paragraph chapter part title author date maketitle tableofcontents listoffigures listoftables ' +
  'label ref eqref pageref autoref cref cite citep citet nocite bibliography bibliographystyle printbibliography addbibresource footnote caption centering includegraphics input include ' +
  'textbf textit texttt textsc textsf emph underline uline small large Large LARGE huge Huge tiny scriptsize footnotesize normalsize ' +
  'newpage clearpage pagebreak linebreak newline hfill vfill hspace vspace smallskip medskip bigskip noindent par item ' +
  'frac dfrac tfrac sqrt sum prod int iint oint lim infty partial nabla cdot cdots ldots dots times div pm mp leq geq neq approx equiv sim propto in notin subset subseteq cup cap forall exists ' +
  'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega ' +
  'mathbb mathbf mathcal mathrm mathit mathsf boldsymbol text left right big Big bigg Bigg overline underbrace overbrace hat bar vec dot ddot tilde widehat ' +
  'rightarrow leftarrow Rightarrow Leftarrow leftrightarrow Leftrightarrow mapsto to implies iff quad qquad ' +
  'newcommand renewcommand newenvironment DeclareMathOperator setlength addtocounter setcounter today LaTeX TeX href url hline toprule midrule bottomrule multicolumn multirow ' +
  'frametitle titlepage pause usetheme usecolortheme draw node fill path coordinate usetikzlibrary tikzset foreach color textcolor colorbox definecolor appendix thanks and').split(' ');
const ENVS = 'document equation equation* align align* gather multline split cases itemize enumerate description figure figure* table table* tabular tabularx center flushleft flushright abstract quote quotation verbatim minipage frame block theorem lemma proof definition corollary example remark matrix pmatrix bmatrix vmatrix tikzpicture thebibliography array columns column letter solution'.split(' ');

function render(el) {
  el.innerHTML = `<div class="opts tx-bar">
      <label class="field"><span>TEMPLATE</span><select class="inp" id="txTpl"><option value="">Start from…</option>${Object.entries(TPL).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}</select></label>
      <label class="field"><span>ENGINE</span><select class="inp" id="txEng"><option value="pdflatex">pdfLaTeX</option><option value="xelatex">XeLaTeX (beta)</option></select></label>
      <button class="btn primary" id="txGo">Compile ▶</button>
      <button class="btn" id="txDl" disabled>Download PDF</button>
      <label class="check"><input type="checkbox" id="txAuto">Auto-compile</label>
      <span class="tx-sp"></span>
      <label class="btn sm">Import ZIP<input type="file" hidden accept=".zip,application/zip" id="txZip"></label>
      <button class="btn sm" id="txExp">Export ZIP</button>
    </div>
    <div class="tx-wrap">
      <aside class="tx-files"><div class="pane-h"><span>FILES</span><div class="pane-acts"><button class="btn sm" id="txNew" title="New file">+ New</button><label class="btn sm" title="Add images, .bib or other files">+ Add<input type="file" hidden multiple id="txAdd"></label></div></div><ul id="txList"></ul><p class="note tx-mainnote">★ = main file (compiled). Click ★ to change it.</p></aside>
      <div class="tx-edpane"><div class="pane-h"><span id="txCur" style="text-transform:none;font-family:var(--font-mono)">main.tex</span><span class="note" style="margin:0">Ctrl+Enter to compile</span></div>
        <div class="tx-ed"><pre class="tx-gut" id="txGut" aria-hidden="true">1</pre><textarea id="txSrc" spellcheck="false" wrap="off" autocapitalize="off" autocomplete="off" aria-label="LaTeX source"></textarea><ul class="tx-ac" id="txAc" hidden></ul></div>
        <div class="tx-bin" id="txBin" hidden></div></div>
      <div class="tx-out"><div class="pane-h"><span>PDF PREVIEW</span><span class="note tx-status" id="txSt" style="margin:0">Ready</span></div>
        <div class="tx-probs" id="txProbs" hidden></div>
        <div class="tx-pages" id="txPages"><div class="tx-empty">Press <b>Compile ▶</b> to see your PDF here.<br><small>The first compile downloads the TeX engine (about 40 MB). After that it is cached in your browser and starts quickly, even offline.</small></div></div></div>
    </div>
    <details class="tx-logbox"><summary>Full TeX log</summary><pre class="console" id="txLog"></pre></details>
    <p class="note">Real TeX Live 2026 (pdfLaTeX, XeLaTeX, BibTeX, TikZ) running as WebAssembly in your browser. Your documents are never uploaded: only the free TeX programs and any packages your document needs are downloaded, and then cached. Projects are saved in this browser automatically.</p>`;
  const $ = s => el.querySelector(s);
  const src = $('#txSrc'), gut = $('#txGut'), ac = $('#txAc');
  let files = new Map(), cur = 'main.tex', main = 'main.tex', pdfBytes = null, busy = false, again = false, autoT = 0, saveT = 0, dead = false;

  /* ----- project storage ----- */
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const out = { main, cur, engine: $('#txEng').value, files: {} }; let bin = 0;
      for (const [n, v] of files) { if (typeof v === 'string') out.files[n] = v; else if ((bin += v.length) < 2.5e6) out.files[n] = { b64: b64(v) }; }
      try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { try { for (const n in out.files) if (typeof out.files[n] !== 'string') delete out.files[n]; localStorage.setItem(KEY, JSON.stringify(out)); } catch { } }
    }, 400);
  }
  function load() {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!p || !p.files || !Object.keys(p.files).length) return false;
      files = new Map(Object.entries(p.files).map(([n, v]) => [n, typeof v === 'string' ? v : unb64(v.b64)]));
      main = files.has(p.main) ? p.main : [...files.keys()][0]; cur = files.has(p.cur) ? p.cur : main;
      if (p.engine) $('#txEng').value = p.engine; return true;
    } catch { return false; }
  }
  function useTemplate(k) { files = new Map(Object.entries(TPL[k].files)); main = cur = 'main.tex'; $('#txEng').value = 'pdflatex'; open(cur); save(); }

  /* ----- file list ----- */
  function drawList() {
    const names = [...files.keys()].sort((a, b) => (a === main ? -1 : b === main ? 1 : a.localeCompare(b)));
    $('#txList').innerHTML = names.map(n => `<li class="${n === cur ? 'on' : ''}" data-f="${U.esc(n)}"><button class="tx-star ${n === main ? 'on' : ''}" data-main="${U.esc(n)}" title="${n === main ? 'Main file' : 'Make this the main file'}"${/\.tex$/i.test(n) ? '' : ' disabled'}>★</button><span class="tx-fn" title="${U.esc(n)}">${U.esc(n)}</span><button class="tx-x" data-ren="${U.esc(n)}" title="Rename">✎</button><button class="tx-x" data-del="${U.esc(n)}" title="Delete">×</button></li>`).join('');
  }
  function open(n) {
    cur = n; const v = files.get(n); $('#txCur').textContent = n;
    if (typeof v === 'string') { $('.tx-ed', el).hidden = false; $('#txBin').hidden = true; src.value = v; src.scrollTop = 0; lines(); }
    else { $('.tx-ed', el).hidden = true; const b = $('#txBin'); b.hidden = false; const img = /\.(png|jpe?g|gif|svg|webp)$/i.test(n); b.innerHTML = `<p><b>${U.esc(n)}</b> (${U.fmtBytes(v.length)})</p>${img ? `<img alt="" src="${URL.createObjectURL(new Blob([v], { type: /svg$/i.test(n) ? 'image/svg+xml' : 'image/' + n.split('.').pop().replace('jpg', 'jpeg') }))}">` : '<p class="note">Binary file. Use it from your document, for example with \\includegraphics.</p>'}`; }
    drawList(); hideAc();
  }
  $('#txList').onclick = e => {
    const t = e.target, del = t.closest('[data-del]'), ren = t.closest('[data-ren]'), mn = t.closest('[data-main]'), li = t.closest('[data-f]');
    if (del) { const n = del.dataset.del; if (files.size < 2) return toast('A project needs at least one file'); if (!confirm(`Delete ${n}?`)) return; files.delete(n); if (main === n) main = [...files.keys()].find(x => /\.tex$/i.test(x)) || [...files.keys()][0]; open(cur === n ? main : cur); save(); return; }
    if (ren) { const n = ren.dataset.ren, nn = (prompt('New name (folders allowed, e.g. chapters/intro.tex):', n) || '').trim().replace(/^\/+/, ''); if (!nn || nn === n) return; if (files.has(nn)) return toast('A file with that name already exists'); files.set(nn, files.get(n)); files.delete(n); if (main === n) main = nn; if (cur === n) cur = nn; open(cur); save(); return; }
    if (mn) { main = mn.dataset.main; drawList(); save(); toast(main + ' is now the main file'); return; }
    if (li) open(li.dataset.f);
  };
  $('#txNew').onclick = () => { const n = (prompt('File name, e.g. chapter1.tex or refs.bib:', 'chapter1.tex') || '').trim().replace(/^\/+/, ''); if (!n) return; if (files.has(n)) return open(n); files.set(n, /\.bib$/i.test(n) ? '' : /\.tex$/i.test(n) ? `% ${n}\n% Include it from ${main} with \\input{${n.replace(/\.tex$/i, '')}}\n` : ''); open(n); save(); };
  $('#txAdd').onchange = async e => { for (const f of e.target.files) { const u8 = new Uint8Array(await f.arrayBuffer()); files.set(f.name, isText(f.name) ? new TextDecoder().decode(u8) : u8); } if (e.target.files[0]) open(e.target.files[0].name); e.target.value = ''; save(); };

  /* ----- ZIP import/export (works with Overleaf downloads) ----- */
  $('#txZip').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const z = await TB.office.unzip(new Uint8Array(await f.arrayBuffer()));
      const names = [...z.files.keys()].filter(n => !n.endsWith('/') && !/(^|\/)(__MACOSX|\.DS_Store)/.test(n));
      if (!names.length) throw new Error('The ZIP is empty');
      const top = names.every(n => n.includes('/') && n.split('/')[0] === names[0].split('/')[0]) ? names[0].split('/')[0].length + 1 : 0;
      const nf = new Map();
      for (const n of names) { const d = await z.get(n), k = n.slice(top); nf.set(k, isText(k) ? new TextDecoder().decode(d) : d); }
      files = nf;
      const tex = [...files.keys()].filter(n => /\.tex$/i.test(n));
      main = tex.find(n => /(^|\/)main\.tex$/i.test(n) && /\\documentclass/.test(files.get(n))) || tex.find(n => /\\documentclass/.test(files.get(n))) || tex[0] || [...files.keys()][0];
      open(main); save(); toast(`Imported ${files.size} files. Main file: ${main}`);
    } catch (er) { toast('Could not open the ZIP: ' + er.message); }
  };
  $('#txExp').onclick = () => {
    const enc = new TextEncoder(), list = [...files].map(([name, v]) => ({ name, data: typeof v === 'string' ? enc.encode(v) : v }));
    if (pdfBytes) list.push({ name: main.replace(/\.tex$/i, '') + '.pdf', data: pdfBytes });
    U.download('latex-project.zip', U.zip(list));
  };

  /* ----- editor: line numbers, keys ----- */
  function lines() { const n = src.value.split('\n').length; if (gut.childElementCount !== n) gut.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); gut.scrollTop = src.scrollTop; }
  src.addEventListener('scroll', () => { gut.scrollTop = src.scrollTop; hideAc(); });
  src.addEventListener('input', () => {
    files.set(cur, src.value); lines(); save(); suggest();
    if ($('#txAuto').checked) { clearTimeout(autoT); autoT = setTimeout(compile, 1500); }
  });
  function insert(text, selFrom, selTo) {
    src.focus();
    if (!document.execCommand('insertText', false, text)) { const s = src.selectionStart; src.setRangeText(text, s, src.selectionEnd, 'end'); src.dispatchEvent(new Event('input')); }
    if (selFrom != null) { const end = src.selectionStart; src.setSelectionRange(end - text.length + selFrom, end - text.length + (selTo ?? selFrom)); }
  }
  src.addEventListener('keydown', e => {
    if (!ac.hidden) {
      const items = [...ac.children], i = items.findIndex(x => x.classList.contains('on'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; items.forEach((x, k) => x.classList.toggle('on', k === j)); items[j].scrollIntoView({ block: 'nearest' }); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(items[Math.max(0, i)]); return; }
      if (e.key === 'Escape') { e.preventDefault(); hideAc(); return; }
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key === 's')) { e.preventDefault(); compile(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert('  '); }
  });
  src.addEventListener('blur', () => setTimeout(hideAc, 150));

  /* ----- autocomplete: commands, environments, labels, citations ----- */
  let acCtx = null;
  const labels = () => { const s = new Set(); for (const [n, v] of files) if (typeof v === 'string' && /\.tex$/i.test(n)) for (const m of v.matchAll(/\\label\{([^}]+)\}/g)) s.add(m[1]); return [...s]; };
  const cites = () => { const s = new Set(); for (const [n, v] of files) if (typeof v === 'string') { if (/\.bib$/i.test(n)) for (const m of v.matchAll(/@\w+\s*\{\s*([^,\s]+)\s*,/g)) { if (!/^(string|preamble|comment)$/i.test(m[0].slice(1).split(/\s|\{/)[0])) s.add(m[1]); } else for (const m of v.matchAll(/\\bibitem(?:\[[^\]]*\])?\{([^}]+)\}/g)) s.add(m[1]); } return [...s]; };
  function suggest() {
    const pos = src.selectionStart, before = src.value.slice(Math.max(0, pos - 200), pos); let m, list = [], kind;
    if ((m = before.match(/\\(?:ref|eqref|pageref|autoref|cref|Cref|nameref|vref)\{([^{}]*)$/))) { kind = 'label'; list = labels(); }
    else if ((m = before.match(/\\(?:cite|citep|citet|parencite|textcite|autocite|nocite)(?:\[[^\]]*\])*\{(?:[^{}]*,\s*)?([^{},]*)$/))) { kind = 'cite'; list = cites(); }
    else if ((m = before.match(/\\(?:begin|end)\{([^{}]*)$/))) { kind = 'env'; list = ENVS; }
    else if ((m = before.match(/\\([a-zA-Z]+)$/))) { kind = 'cmd'; list = CMDS; }
    if (!kind) return hideAc();
    const q = m[1], ql = q.toLowerCase();
    const hits = list.filter(w => w.toLowerCase().startsWith(ql) && w !== q).concat(kind !== 'cmd' ? list.filter(w => !w.toLowerCase().startsWith(ql) && w.toLowerCase().includes(ql)) : []).slice(0, 12);
    if (!hits.length) return hideAc();
    acCtx = { kind, q, envBegin: kind === 'env' && /\\begin\{[^{}]*$/.test(before) };
    ac.innerHTML = hits.map((w, i) => `<li class="${i ? '' : 'on'}" data-w="${U.esc(w)}"><b>${kind === 'cmd' ? '\\' : ''}${U.esc(w)}</b><small>${{ label: 'label', cite: 'citation', env: 'environment', cmd: '' }[kind]}</small></li>`).join('');
    // place the list under the caret (editor is monospace and does not wrap)
    const cs = getComputedStyle(src), lh = parseFloat(cs.lineHeight) || 20.8, ctx = document.createElement('canvas').getContext('2d'); ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
    const pre = src.value.slice(0, pos), row = pre.split('\n').length - 1, col = pre.length - pre.lastIndexOf('\n') - 1 - q.length - (kind === 'cmd' ? 1 : 0);
    const x = parseFloat(cs.paddingLeft) + ctx.measureText('m'.repeat(col)).width - src.scrollLeft + src.offsetLeft, y = parseFloat(cs.paddingTop) + (row + 1) * lh - src.scrollTop + src.offsetTop;
    ac.style.left = Math.max(0, Math.min(x, src.offsetLeft + src.clientWidth - 240)) + 'px'; ac.style.top = Math.min(y + 2, src.offsetTop + src.clientHeight - 40) + 'px'; ac.hidden = false;
  }
  function hideAc() { ac.hidden = true; acCtx = null; }
  function pick(li) {
    if (!li || !acCtx) return; const w = li.dataset.w, rest = w.slice(acCtx.q.length);
    if (!w.toLowerCase().startsWith(acCtx.q.toLowerCase())) { src.setSelectionRange(src.selectionStart - acCtx.q.length, src.selectionStart); insert(w); }
    else insert(rest);
    if (acCtx && acCtx.kind === 'env' && acCtx.envBegin) {
      const after = src.value.slice(src.selectionStart);
      if (after.startsWith('}')) src.setSelectionRange(src.selectionStart + 1, src.selectionStart + 1); else insert('}');
      const ind = (src.value.slice(0, src.selectionStart).split('\n').pop().match(/^\s*/) || [''])[0];
      insert(`\n${ind}  \n${ind}\\end{${w}}`); const p = src.selectionStart - (`\n${ind}\\end{${w}}`).length; src.setSelectionRange(p, p);
    } else if (acCtx && (acCtx.kind === 'label' || acCtx.kind === 'cite') && src.value[src.selectionStart] !== '}') insert('}');
    hideAc();
  }
  ac.addEventListener('mousedown', e => { e.preventDefault(); pick(e.target.closest('li')); });

  /* ----- compiling ----- */
  const setSt = (m, cls) => { if (dead) return; const s = $('#txSt'); s.textContent = m; s.className = 'note tx-status ' + (cls || ''); };
  async function compile() {
    if (busy) { again = true; return; }
    if (!files.has(main) || typeof files.get(main) !== 'string') return toast('Choose a .tex main file (click its ★)');
    busy = true; engLog.length = 0; $('#txGo').disabled = true; statusFn = m => setSt(m, 'busy'); const t0 = performance.now();
    setSt(compilerP ? 'Compiling…' : 'Loading the TeX engine… (first time only: about 40 MB)', 'busy');
    try {
      const c = await engine(); setSt('Compiling…', 'busy');
      const additionalFiles = {}; for (const [n, v] of files) if (n !== main) additionalFiles[n] = v;
      const r = await c.compile(files.get(main), { engine: $('#txEng').value, mainFile: main, additionalFiles });
      if (dead) return;
      $('#txLog').textContent = (r.log || r.error || '') + '\n\n===== Engine messages =====\n' + engLog.join('\n');
      const probs = problems(r.log || '');
      if (r.success && r.pdf) {
        pdfBytes = r.pdf; $('#txDl').disabled = false;
        setSt(`Done in ${((performance.now() - t0) / 1000).toFixed(1)} s${probs.filter(p => p.err).length ? '' : probs.length ? ` · ${probs.length} warning${probs.length > 1 ? 's' : ''}` : ''}`, 'ok');
        showProbs(probs); await showPdf(r.pdf);
      } else {
        if ($('#txEng').value === 'xelatex' && /cannot read font names/.test(engLog.join('\n'))) probs.unshift({ err: true, msg: 'XeLaTeX could not start its font system. XeLaTeX support is still in beta and is not working in this version of the TeX engine. Please switch the engine to pdfLaTeX (most documents work with it; remove \\usepackage{fontspec} if you use it).' });
        else if (!probs.some(p => p.err)) probs.unshift({ err: true, msg: r.error || 'Compilation failed. See the full TeX log below.' });
        setSt('Compilation failed: see the errors above the preview', 'bad'); showProbs(probs);
      }
    } catch (e) {
      setSt('Error: ' + (e.message || e), 'bad');
      if (/fetch|network|Failed to/i.test(e.message || '')) toast('Could not download the TeX engine. Check your internet connection (needed only the first time).');
    } finally {
      busy = false; statusFn = () => {}; if (!dead) $('#txGo').disabled = false;
      if (again && !dead) { again = false; compile(); }
    }
  }
  $('#txGo').onclick = compile;
  $('#txDl').onclick = () => pdfBytes && U.download(main.split('/').pop().replace(/\.tex$/i, '') + '.pdf', new Blob([pdfBytes], { type: 'application/pdf' }));

  /* errors and warnings from the TeX log, with the file and line they belong to */
  function problems(log) {
    const L = log.split('\n'), out = [], seen = new Set();
    const known = [...files.keys()], fileAt = idx => { // last project file opened before this point in the log
      const txt = L.slice(0, idx + 1).join('\n'); let best = main, bi = -1;
      for (const n of known) { const re = new RegExp('\\((?:\\./)?' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\s)]|$)', 'g'); let mm; while ((mm = re.exec(txt))) if (mm.index > bi) { bi = mm.index; best = n; } }
      return best;
    };
    for (let i = 0; i < L.length; i++) {
      const s = L[i];
      // file:line:error style ("/main.tex:21: Undefined control sequence.") — the engine turns this on
      const fl = s.match(/^(?:\.?\/)?([^\s:()][^:()]*\.(?:tex|sty|cls|bib|bbl|ltx|aux)):(\d+): (.+)/);
      if (fl) {
        const file = files.has(fl[1]) ? fl[1] : main, line = files.has(fl[1]) ? +fl[2] : null, msg = fl[3].replace(/^\/bin\/busytex \(file [^)]*\): /, '').trim(), k = msg + line + file;
        if (seen.has(k) || (/^==> Fatal error|^Emergency stop/.test(msg) && out.some(p => p.err))) continue; seen.add(k);
        out.push({ err: true, msg, file, line }); continue;
      }
      if (/^!\s?\S/.test(s)) {
        let msg = s.replace(/^!\s?/, '').replace(/^\/bin\/busytex \(file [^)]*\): /, '').trim(), line = null;
        for (let j = i + 1; j < Math.min(L.length, i + 30); j++) { const m = L[j].match(/^l\.(\d+)\s?(.*)/); if (m) { line = +m[1]; break; } }
        const file = fileAt(i), k = msg + line + file; if (seen.has(k)) continue; seen.add(k);
        if (/^==> Fatal error|^Emergency stop/.test(msg) && out.some(p => p.err)) continue;
        out.push({ err: true, msg, file, line });
      } else {
        let m = /Shell escape feature is not enabled/.test(s) ? null : s.match(/^(?:LaTeX|Package \w+|Class \w+) Warning: (.*)/);
        if (m) {
          let msg = m[1]; for (let j = i + 1; j < L.length && L[j].trim() && !/^(\(|LaTeX|Package|Class|!)/.test(L[j]) && j < i + 4; j++) msg += ' ' + L[j].replace(/^\(\w+\)\s*/, '').trim();
          const lm = msg.match(/on input line (\d+)/); const k = msg; if (seen.has(k)) continue; seen.add(k);
          out.push({ err: false, msg: msg.replace(/\s+/g, ' ').trim(), file: fileAt(i), line: lm ? +lm[1] : null });
        } else if ((m = s.match(/^(Overfull|Underfull) \\[hv]box .*? (?:in paragraph )?at lines? (\d+)/))) out.push({ err: false, box: true, msg: s.replace(/\s+/g, ' ').trim(), file: fileAt(i), line: +m[2] });
      }
    }
    return out.filter(p => !p.box).concat(out.filter(p => p.box)).slice(0, 40);
  }
  function showProbs(list) {
    const box = $('#txProbs'); if (!list.length) { box.hidden = true; return; }
    const errs = list.filter(p => p.err).length;
    box.hidden = false;
    box.innerHTML = `<div class="tx-ph"><b>${errs ? `${errs} error${errs > 1 ? 's' : ''}` : ''}${errs && list.length > errs ? ', ' : ''}${list.length > errs ? `${list.length - errs} warning${list.length - errs > 1 ? 's' : ''}` : ''}</b><button class="btn sm" data-hide>Hide</button></div>` +
      list.map((p, i) => `<button class="tx-p ${p.err ? 'e' : p.box ? 'b' : 'w'}" data-p="${i}"${p.line ? '' : ' disabled'}><span>${p.err ? 'Error' : 'Warning'}</span>${p.line ? `<i>${U.esc(p.file)}:${p.line}</i>` : ''}${U.esc(p.msg)}</button>`).join('');
    box.onclick = e => { if (e.target.closest('[data-hide]')) { box.hidden = true; return; } const b = e.target.closest('[data-p]'); if (b) jump(list[+b.dataset.p]); };
  }
  function jump(p) {
    if (!p || !p.line) return;
    if (files.has(p.file) && typeof files.get(p.file) === 'string' && p.file !== cur) open(p.file);
    const L = src.value.split('\n'), ln = Math.min(p.line, L.length), start = L.slice(0, ln - 1).reduce((a, s) => a + s.length + 1, 0);
    src.focus(); src.setSelectionRange(start, start + (L[ln - 1] || '').length);
    const lh = parseFloat(getComputedStyle(src).lineHeight) || 20.8; src.scrollTop = Math.max(0, (ln - 5) * lh);
  }

  /* PDF preview drawn with pdf.js (works in every browser and in the apps) */
  async function showPdf(bytes) {
    const box = $('#txPages'), keep = box.scrollTop;
    try {
      const doc = await TB.pdf.openJs(bytes), frag = document.createDocumentFragment(), w = Math.max(200, box.clientWidth - 24), dpr = Math.min(2, devicePixelRatio || 1);
      for (let i = 1; i <= Math.min(doc.numPages, 150); i++) {
        const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: w / v0.width * dpr });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.style.width = w + 'px';
        await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; frag.append(cv);
      }
      if (doc.numPages > 150) { const p = document.createElement('p'); p.className = 'note'; p.textContent = `Showing 150 of ${doc.numPages} pages. Download the PDF to see all of it.`; frag.append(p); }
      TB.pdf.closeJs(doc); if (dead) return;
      box.replaceChildren(frag); box.scrollTop = keep;
    } catch (e) { box.innerHTML = `<div class="tx-empty">The PDF was made but could not be previewed (${U.esc(e.message)}). Use Download PDF.</div>`; }
  }

  /* ----- start ----- */
  $('#txTpl').onchange = e => { const k = e.target.value; e.target.value = ''; if (!k) return; if (files.size && !confirm(`Replace the current project with the “${TPL[k].name}” template? Export it as a ZIP first if you want to keep it.`)) return; useTemplate(k); };
  $('#txEng').onchange = save;
  if (load()) open(cur); else useTemplate('article');
  return () => { dead = true; clearTimeout(autoT); statusFn = () => {}; };
}

TB.add({ name: 'LaTeX Editor', slug: 'latex-editor', cat: 'text', icon: 'doc', pop: 9, tags: ['LATEX', 'PDF'],
  desc: 'Write LaTeX and compile it to PDF with real TeX Live, right in your browser',
  keywords: 'latex tex overleaf alternative pdflatex xelatex bibtex tikz beamer offline editor compiler',
  render });
})();
