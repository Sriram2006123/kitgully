# KitGully: project context (read this first)

**Brand name: KitGully.** Always write "KitGully" in user-facing text. On 4 Dec 2026 the site was renamed from "Toolbin" (toolbin.dev and toolbin.eu already run the same kind of site under that name) and briefly "KitNook" (kitnook.pages.dev is another tools site). See LEGAL_AUDIT.md. The folder, the `toolbin-site` build folder and the `tb-` localStorage keys keep the old name on purpose. If a custom domain is bought, update `SITE` in build.js, og:url in index.html, the sample URLs in js/tools-new-seo.js and js/tools-cat-pdf2.js, and `redirect-old-site/_redirects`.

KitGully is a free online tools website (619 tools) that runs 100% in the browser: no server, no uploads. There is no build step for development; `node build.js` only prepares the deploy folder. Plain HTML + CSS + vanilla JavaScript.

- **Live site:** https://kitgully.pages.dev (Cloudflare Pages, project name **`kitgully`**)
- **Old address:** https://toolbin-8nd.pages.dev (project `toolbin`) now only 301-redirects every path to kitgully.pages.dev. It serves the tiny `redirect-old-site/` folder. **Never deploy the real site to the `toolbin` project again.**
- **Buy me a coffee:** removed from the site on 5 Dec 2026 at the owner's request. `js/coffee.js` is kept but no longer loaded; re-add `<script src="js/coffee.js">` and the `#coffee` button in index.html to bring it back.

## Folder layout

| Path | What it is |
|---|---|
| `index.html` | The only page. Header (`.topnav`), category bar (`#catNav`), `#crumbs`, `#view` (page content), `#footSlot`. Loads every script in order. |
| `css/style.css` | Whole design system. Light by default, dark via `html.dark`. Indigo accent, `--grad` gradient, category colour vars (`--blue`, `--coral`, `--sky`…). Home page styles are under "HOME v2". |
| `js/lib.js` | Shared helpers: `TB.add` (register a tool), `U` utilities (`U.esc`, `U.copy`, `U.download`, `U.table`, `U.kv`, `U.toCSV`), `ico(name)` icons from `ICONS`, `toast()`. |
| `js/app.js` | Router and pages. `CATS` = categories (id, name, color, icon, blurb, feat, pop). Routes: `#/` home, `#/c/<cat>`, `#/t/<tool-slug>`, `#/recent`, `#/favorites`, `#/settings`, `#/privacy`, `#/contact`. `renderHome()` builds the animated home page (hero "stage", marquee, bento grid, playground, privacy section). |
| `js/tools-*.js`, `js/tools-cat-*.js` | The tools, one file per theme/category. |
| `js/tools-cat-student.js` | Student tools: CGPA Calculator, CGPA↔Percentage, Target CGPA, Attendance (75%), Marks Percentage. |
| `js/tools-cat-images2.js` | Effects, mockups, photo editor, screenshot studio, GIF frames, webcam. |
| `js/tools-cat-pdf2.js`, `js/tools-cat-pdf3.js` | PDF viewer/compare/page tools; PDF editor, annotator, redaction, password protect/unlock. |
| `vendor/` | pdf-lib and pdf.js (needed by PDF tools). |
| `test/harness.js`, `test/files.js` | In-browser test harness (not deployed). |
| `build.js` | Builds `toolbin-site/`: copies the app, then writes a real page per tool (`/t/<slug>/`) and category (`/c/<id>/`) with its own title, description and canonical URL, plus `sitemap.xml` and `robots.txt`. Needed for Google to index each tool (it treats all `#/…` URLs as one page). |
| `toolbin-site/` | Generated deploy folder. Never edit it by hand. |
| `css/bold-redesign.css` | Bold dark-first design layer, linked after style.css (live, approved). Aurora, glass cards, glows, footer wordmark. |
| `js/fx.js` | Visual effects: aurora blobs, scroll progress bar, page transitions, cursor glow and 3D card tilt (skipped on touch and reduced motion). Dark is the default theme (js/theme-init.js in the head plus `store.get('theme','dark')` in app.js). |
| `_headers` | Cloudflare security headers. build.js copies it into toolbin-site. securityheaders.com **A+**, Mozilla Observatory **A+ (125/100)**. The main CSP blocks inline scripts and eval: **never add `<script>…</script>` blocks, `onclick=` attributes, `eval`/`new Function`, or scripts from new hosts** (only 'self' and cdn.jsdelivr.net). Use `data-click="id"` (app.js clicks that element) or addEventListener. If a new tool needs a new outside service or device feature, add it here. |
| `sandbox/` | Pages with a relaxed CSP for code that must run freely: `sandbox/run/` (HTML/CSS/JS and JavaScript Playgrounds) and `sandbox/heic/` (heic2any needs eval). Loaded in `sandbox="allow-scripts"` iframes and talked to by postMessage; the `/sandbox/*` rule in _headers adds the CSP `sandbox` directive so they never share the site's origin. |
| `desktop/` | Windows app (Electron). See desktop/README.md. Rebuild it after website changes: `node build.js`, then `npx electron-builder --win` in desktop/. Installer and portable exe land in desktop/dist. |
| `android-app/` | Android app (Capacitor). See android-app/README.md. **Never lose `kitgully-release.jks` and `keystore.properties`** (signing key for updates). |
| `security-report/` | Security scan screenshots (Sucuri, Google Safe Browsing, VirusTotal, SSL Labs, headers) and the privacy test page. Not deployed. |

**DEPLOY WARNING:** never deploy by copying files into `toolbin-site` by hand. That deletes the 619 tool pages, sitemap and `_headers`, and breaks every `/t/<slug>/` link. Always run `node build.js` first, then wrangler.

## How a tool is added

```js
TB.add({ name: 'My Tool', desc: 'Short description', cat: 'utilities', icon: 'wrench', tags: ['MATH'],
  noInput: true, html: true, rerun: 'Calculate',
  options: [{ id: 'x', label: 'Value', type: 'number', value: 5 }],
  run(input, o) { return { html: '<div class="big-out">' + o.x * 2 + '</div>' }; } });
```
Or a fully custom UI: `TB.add({ name, desc, cat, render(el) { el.innerHTML = '…'; } })`.
The slug comes from the name (`My Tool` → `#/t/my-tool`). New category = add an entry to `CATS` in `js/app.js` and a colour var in `css/style.css`.

## Run locally

Any static server from the project folder, e.g. `npx serve .` or `python -m http.server 5173`, then open http://localhost:5173.

## Test (in the browser console on localhost)

```js
const s=document.createElement('script'); s.src='/test/harness.js'; document.body.appendChild(s);
// then: TBTEST.run(0, TB.tools.length)   → results in TBTEST.results (issues listed per tool)
```
Messages like "Enter a password" or "No column called …" are expected validation, not bugs.

## Deploy (Cloudflare Pages)

```powershell
node build.js
npx --yes wrangler@latest pages deploy toolbin-site --project-name kitgully --branch main --commit-dirty=true
```
Always run `node build.js` first: copying files by hand would drop the per-tool pages and sitemap. Needs `npx wrangler login` once on a new computer. Don't use `--force` on deploys. It was needed once, only to create the `kitgully` project, because newer wrangler sends new projects to Workers. After deploying, a page can briefly show a stale copy; a fresh reload fixes it.

**Paths:** tool pages live at `/t/<slug>/`, so never build file URLs from `document.baseURI`. Use the script's own URL, as `js/tools-pdf.js` does with `document.currentScript.src`. The router in `js/app.js` reads the hash first, then falls back to `/t/…` or `/c/…` in the path.

## Status (3 Dec 2026, evening)

Live with 618 tools (Antigravity added 23, including OCR, PDF to Word/Excel, HEIC/AVIF, resume and invoice tools). Checks done on this version:
- All 618 tool pages plus the category and info pages opened on a phone-size screen: no errors, no broken links, no sideways scrolling.
- No tool uploads files. The only code that contacts the internet: the HTTP Client (sends the request the user builds), and the OCR and HEIC tools, which download their libraries from jsDelivr.
- Broken PDFs and images fed to all 65 PDF/OCR/image-converter tools all get a clear "Could not read…" message (fixed: OCR, Image Upscaler, and the Protect/Change-password and front/back-scan tools).
- Large files: 2×300-page PDF merge, 24 MP photo and 200k-row CSV ran without long freezes. Word Counter freezes about 4 s on 5 MB of text (fine at normal sizes); text tools now wait longer before re-running on huge input.
- Every tool has a unique name, address and meta description.
## Open items / owner's wishes

- Design must stay original (not like Jellykit's neo-brutalist look) and give a premium first impression.
- Contact page has no contact details yet (ask the owner).
- An old Cloudflare **Worker** named `toolbin` (workers.dev) is a leftover; owner hasn't decided whether to delete it.
- Google Translate widget was removed on 4 Dec 2026 for the A+ security grade (it needed inline scripts and Google's script on every page).

## LaTeX Editor (added 2026-12-06)
- Tool: js/tools-latex.js (slug latex-editor, Text category). Engine: @siglum/engine 0.2.2 (MIT) bundled by latex-build/build.mjs into vendor/siglum/ (siglum.js, worker.js, xzwasm.js). build.mjs patches worker.js (font-detection fixes) - rerun it after upgrading the engine and check for WARNING lines.
- TeX Live programs and packages come from packages.siglum.org at run time and are cached in the browser (OPFS / Cache Storage).
- _headers has a /vendor/siglum/* rule: the worker alone may run blob: scripts. Main page CSP unchanged.
- XeLaTeX is labelled beta: it fails upstream with 'internal error; cannot read font names'. pdfLaTeX, BibTeX, TikZ, Beamer work.
- The desktop/Android apps were NOT rebuilt with it; the Electron main.js CSP would also need the worker rule.

