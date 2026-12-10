# KitGully

**1000+ free online tools that run entirely in your browser.** No sign-up, no uploads: your files never leave your device.

Live site: **https://kitgully.pages.dev**

## What's inside

- **PDF:** merge, split, compress, sign, edit, rotate, organize, Word/PowerPoint/Excel to PDF, and more
- **Images:** compress, resize, crop, convert, background colour removal, watermark, GIF maker
- **LaTeX Editor:** real TeX Live (pdfLaTeX, BibTeX, TikZ, Beamer) compiled in the browser with WebAssembly, with autocomplete, clickable errors, templates and Overleaf ZIP import/export
- **Science:** 158 physics, electronics, chemistry and engineering solvers, graphing calculator, periodic table, molar mass
- **Text, Data, Developer, Design, Files, Utilities, Business, Social, Security, Media and Student tools** (CGPA calculator, attendance, marks)
- **Apps:** a Windows desktop app (Electron) and an Android app (Capacitor) that work offline

## How it's built

- Plain HTML, CSS and JavaScript: no framework, no server. Every tool runs client-side.
- Security: strict Content Security Policy with no inline scripts; A+ on SecurityHeaders and Mozilla Observatory.
- Hosted on Cloudflare Pages.
- Built with AI-assisted development (Claude Code): I planned the features, tested the tools and handled releases.

## Run it locally

```
node serve.js
```

Then open http://localhost:5173.

To build the deployable site (tool pages, sitemap and headers) into `toolbin-site/`:

```
node build.js
```

## Folders

| Folder | What it is |
|---|---|
| `js/`, `css/`, `index.html` | The website and all tools |
| `vendor/` | Third-party libraries (see the Credits page on the site) |
| `sandbox/` | Isolated pages for the code playgrounds and HEIC decoder |
| `latex-build/` | Script that bundles the LaTeX engine into `vendor/siglum/` |
| `desktop/` | Windows app (Electron) |
| `android-app/` | Android app (Capacitor) |
| `security-report/` | Security scan screenshots |

## Licences

Third-party libraries keep their own licences, listed on the site's Credits page (https://kitgully.pages.dev/#/credits).
