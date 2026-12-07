/* "Buy me a coffee": shows a UPI payment popup with a QR code. Change UPI_ID / UPI_NAME to update it. */
(() => {
  const UPI_ID = '8143402350@ptyes';
  const UPI_NAME = 'KitGully';
  const link = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_NAME)}&cu=INR&tn=${encodeURIComponent('Coffee for KitGully')}`;
  const btn = document.getElementById('coffee');
  if (!btn) return;
  btn.setAttribute('href', link);

  let box;
  function close() { if (box) { box.remove(); box = null; document.removeEventListener('keydown', onKey); } }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function open() {
    close();
    let qr = '';
    try { qr = TB.qrSvg(TB.QR.encode(link, 'M'), 2, '#111', '#fff'); } catch (e) { qr = ''; }
    box = document.createElement('div');
    box.className = 'coffee-pop';
    box.innerHTML = `<div class="coffee-card" role="dialog" aria-modal="true" aria-label="Buy me a coffee">
      <button class="coffee-x" aria-label="Close">×</button>
      <h3>☕ Buy me a coffee</h3>
      <p>KitGully is free. If it helped you, you can send any amount by UPI.</p>
      <div class="coffee-qr">${qr}</div>
      <p class="coffee-hint">Scan with Paytm, Google Pay, PhonePe or any UPI app</p>
      <div class="coffee-id"><code>${UPI_ID}</code><button class="btn sm" data-copy>Copy</button></div>
      <a class="btn primary coffee-pay" href="${link}">Pay with a UPI app</a>
    </div>`;
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.coffee-x')) close(); });
    box.querySelector('[data-copy]').addEventListener('click', e => {
      const b = e.currentTarget;
      const done = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(UPI_ID).then(done, done); else done();
    });
    document.body.appendChild(box);
    document.addEventListener('keydown', onKey);
    box.querySelector('.coffee-x').focus();
  }
  btn.addEventListener('click', e => { e.preventDefault(); open(); });
})();
