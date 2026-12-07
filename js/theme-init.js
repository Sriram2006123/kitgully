/* Runs before the page draws, so dark mode doesn't flash. Kept in a file (not inline) so the security policy can block inline scripts. */
try { if ((localStorage.getItem('tb-theme') || '"dark"') === '"dark"') document.documentElement.classList.add('dark'); }
catch (e) { document.documentElement.classList.add('dark'); }
