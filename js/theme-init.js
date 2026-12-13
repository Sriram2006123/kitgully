/* Apply the saved choice before the first paint. */
try {
  document.documentElement.classList.toggle('dark', localStorage.getItem('tb-theme') !== '"light"');
} catch { document.documentElement.classList.add('dark'); }
