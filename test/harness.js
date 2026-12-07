/* Smoke-test harness for every Toolbin tool. Not deployed. Load in the page, then call TBTEST.run(). */
(() => {
  // MessageChannel-based sleep: not throttled when the page is in the background (setTimeout chains are).
  const mc = new MessageChannel(), q = []; mc.port1.onmessage = () => { const f = q.shift(); f && f(); };
  const tick = () => new Promise(r => { q.push(r); mc.port2.postMessage(0); });
  const sleep = async ms => { if (document.hidden) ms = Math.max(ms, 1100); const end = performance.now() + ms; while (performance.now() < end) await tick(); };
  const R = window.TBTEST = { results: [], errors: [], done: false, progress: 0, downloads: [] };
  let cur = null;
  const log = (kind, msg) => { const c = cur || window.__tbCur; if (c) c.issues.push(kind + ': ' + String(msg).slice(0, 300)); };
  window.addEventListener('error', e => log('uncaught', e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
  window.addEventListener('unhandledrejection', e => log('rejection', e.reason && (e.reason.stack || e.reason.message) || e.reason));
  const ce = console.error; console.error = (...a) => { log('console', a.map(x => x && x.message || x).join(' ')); ce.apply(console, a); };
  // neutralise side effects
  window.alert = m => log('alert', m); window.confirm = () => true; window.prompt = () => null;
  window.open = () => null; window.print = () => { if (cur) cur.dl.push('print'); };
  U.download = (name, data) => { R.downloads.push(name); if (cur) cur.dl.push(name); };
  const aclick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download || /^blob:|^data:/.test(this.href)) { if (cur) cur.dl.push(this.download || 'anchor'); return; } return aclick.call(this); };
  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('test: denied', 'NotAllowedError'));
    navigator.mediaDevices.getDisplayMedia = () => Promise.reject(new DOMException('test: denied', 'NotAllowedError'));
  }
  try { navigator.clipboard.writeText = () => Promise.resolve(); } catch {}
  const errNote = body => [...body.querySelectorAll('.note.err, .err')].map(n => n.textContent.trim()).filter(Boolean);

  async function testTransform(t, body, rec) {
    const inp = body.querySelector('.io.in'), out = body.querySelector('.io.out');
    const read = () => t.html ? out.innerHTML.trim() : out.value.trim();
    const settle = async () => { await sleep(250); for (let k = 0; k < 15 && !read() && !errNote(body).length; k++) await sleep(200); };
    await settle();
    if (inp && !inp.value) { inp.value = 'Hello World 123\nsecond line, test@example.com https://example.com'; inp.dispatchEvent(new Event('input')); await settle(); }
    if (t.noInput) { body.querySelector('[data-a=gen]')?.click(); await settle(); }
    rec.out = read().slice(0, 80);
    errNote(body).forEach(m => log('errnote(default)', m));
    if (!read() && !errNote(body).length) log('empty', 'no output with sample/default input');
    // vary each option
    for (const o of (t.options || [])) {
      const f = body.querySelector('#o-' + o.id); if (!f) continue;
      const variants = o.type === 'select' ? [...f.options].map(x => x.value).slice(0, o.id === 'cur' ? 2 : 8) : o.type === 'check' ? [!f.checked, f.checked] : null;
      if (!variants) continue;
      const orig = o.type === 'check' ? f.checked : f.value;
      for (const v of variants) {
        if (o.type === 'check') f.checked = v; else f.value = v;
        f.dispatchEvent(new Event('change'));
        await sleep(t.async ? 500 : 180);
        errNote(body).forEach(m => log(`errnote(${o.id}=${v})`, m));
      }
      if (o.type === 'check') f.checked = orig; else f.value = orig;
      f.dispatchEvent(new Event('change'));
    }
  }

  async function clickAll(body, rec) {
    const btns = [...body.querySelectorAll('button, .btn, [data-a]')].filter(b => !b.closest('label') && b.offsetParent !== null);
    for (const b of btns.slice(0, 25)) {
      if (!document.body.contains(b) || b.disabled) continue;
      try { b.click(); } catch (e) { log('click', (b.textContent || '').trim() + ': ' + e.message); }
      await sleep(120);
    }
    // touch inputs / selects
    for (const f of [...body.querySelectorAll('input:not([type=file]), select, textarea')].slice(0, 30)) {
      try { f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { log('input', e.message); }
    }
    await sleep(300);
  }

  R.run = async (from = 0, to = TB.tools.length, opts = {}) => {
    R.done = false;
    const list = TB.tools.slice(from, to);
    for (let i = 0; i < list.length; i++) {
      const t = list[i]; R.progress = from + i;
      cur = { slug: t.slug, kind: t.kind || 'render', issues: [], dl: [] };
      try { localStorage.setItem('tbtest-cur', (from + i) + ' ' + t.slug); } catch {}
      try {
        location.hash = '#/t/' + t.slug; await sleep(350);
        const body = document.querySelector('#toolBody');
        if (!body) { log('nobody', 'no #toolBody'); }
        else {
          errNote(body).filter(m => /failed to load/i.test(m)).forEach(m => log('load', m));
          if (t.kind === 'transform') await testTransform(t, body, cur);
          else if (t.kind === 'reference') { if (!body.querySelectorAll('#refBody tr').length) log('empty', 'reference has no rows'); }
          else { await sleep(300); if (!body.innerHTML.trim()) log('empty', 'render produced nothing'); if (!opts.noClick) await clickAll(body, cur); }
        }
      } catch (e) { log('harness', e.stack || e.message); }
      R.results.push(cur);
      if (cur.issues.length) try { const k = 'tbtest-bad'; const a = JSON.parse(localStorage.getItem(k) || '[]'); a.push(cur); localStorage.setItem(k, JSON.stringify(a)); } catch {}
    }
    cur = null; R.done = true;
  };
  R.bad = () => R.results.filter(r => r.issues.length);
})();
