# Toolbin: copyright, patent and trademark audit

Checked on 4 December 2026 against the code in this folder and the live site (619 tools).
This is a technical review, not legal advice. For a sale or serious income, have an IP lawyer confirm it.

## Summary

| Area | Risk | Action needed |
|---|---|---|
| The name "Toolbin" | 🔴 **High** | Two other sites already use the same name for the same kind of service |
| Unlock PDF tool | 🟠 Medium | Add an "I have the right to unlock this file" confirmation |
| Missing legal pages | 🟠 Medium | Add Terms (disclaimer) and Open-source credits pages |
| Open-source libraries | 🟢 Low | Licences are all permissive and present; credit them on the site |
| Own code, design, text | 🟢 Low | Nothing copied from other sites or projects was found |
| Fonts, icons, images | 🟢 Low | Free licences or self-made |
| Patents | 🟢 Low | No patented codec is encoded by Toolbin itself; one decoder (HEIC) via a library |
| Brand names in tool names | 🟢 Low | Descriptive use only, no logos; add a "not affiliated" line |

---

## 1. The name "Toolbin" (🔴 high → ✅ resolved 4 Dec 2026: renamed to **KitGully**)

> A first rename to "KitNook" was dropped because kitnook.pages.dev turned out to be another free tools site. "KitGully" was then checked against web search, .com, .in, pages.dev, vercel.app, netlify.app, github.io, GitHub and npm, and nothing was found. The site now runs at kitgully.pages.dev. Still to do by the owner: buy kitgully.com or .in when possible, and confirm on IP India's public trademark search before filing.

Found by web search and by opening the sites:

- **toolbin.dev**, "Toolbin, the Online Developer Toolbox": 295 tools, "100% client-side, no data sent", free, no sign-up, 6 languages. This is **the same concept under the same name**.
- **toolbin.eu**, "toolbin, Free Online Tools. No Sign-Up. No Tracking.": 27 tools.
- Seagate also has an unrelated GitHub repository called "ToolBin" (drive diagnostics).

No registered "Toolbin" trademark turned up in the search, but these sites may still have **prior-use rights**: passing-off in India, common-law rights elsewhere. They also hold the toolbin.dev and toolbin.eu domains, while this site is on `toolbin-8nd.pages.dev`.

What this means:
- If one of them registers the trademark, they could ask you to stop using the name.
- You probably **can't register "Toolbin" yourself** without a dispute, and you can't get a matching domain.
- People searching "toolbin" on Google will find the other sites, and buyers will see this as a brand problem.

**Recommendation:** rename **before** buying a domain or filing a trademark. Pick a name that has no similar tool site, a free .com or .in domain and no Indian trademark (check on IP India public search). The name appears in the logo, titles, build.js `SITE`, the footer and the meta tags, so the change is quick in code.

## 2. Open-source libraries (🟢 low)

| Library | Where | Licence | Notice present |
|---|---|---|---|
| pdf-lib | vendor/pdf-lib.min.js | MIT (bundles tslib, Apache-2.0) | ✅ vendor/pdf-lib-LICENSE.md |
| PDF.js 6.5.438 | vendor/pdfjs | Apache-2.0 | ✅ LICENSE |
| ↳ CMaps | vendor/pdfjs/cmaps | Adobe BSD-3-Clause | ✅ |
| ↳ ICC profile | vendor/pdfjs/iccs | CC0 | ✅ |
| ↳ Foxit fonts | vendor/pdfjs/standard_fonts | BSD (PDFium) | ✅ LICENSE_FOXIT |
| ↳ Liberation fonts | vendor/pdfjs/standard_fonts | GPL-2.0 with font exception | ✅ LICENSE_LIBERATION (fine unmodified) |
| ↳ JBIG2, OpenJPEG, QCMS, QuickJS (wasm) | vendor/pdfjs/wasm | BSD / MIT / Apache | ✅ all 8 licence files |
| Tesseract.js 5 (OCR) | loaded from jsDelivr | Apache-2.0 | n/a, not redistributed by Toolbin |
| heic2any 0.0.4 | loaded from jsDelivr | MIT (bundles libheif/libde265, LGPL-3.0) | n/a, loaded unmodified from the CDN |

- **No GPL/AGPL code** is mixed into Toolbin's own files. A search for copyright headers, "licensed under" and "adapted from" in `js/` found nothing copied in. The only hit was the EXIF field name "Copyright".
- **To do:** add a public "Open-source credits" page listing these. Apache-2.0 and MIT ask for attribution. Keeping it in the files is the minimum; showing it on the site is the clean way.

## 3. Your own code, design and text (🟢 low)

- Code, layout, wording and tool descriptions were written for this project. The design was deliberately changed so it doesn't resemble Jellykit.
- **AI authorship:** most of the code was written by AI assistants. Copyright offices (US, and likely India) protect only human authorship, so the raw code may have **limited copyright protection**. Your selection, arrangement, design decisions and direction still count. Keep the project history (these chat sessions, PROJECT_CONTEXT.md) as evidence of your creative direction.
- This doesn't create a risk of infringing anyone; it only limits how strongly you can stop others copying you.

## 4. Fonts, icons, images and sample content (🟢 low)

- **Fonts:** Plus Jakarta Sans and JetBrains Mono from Google Fonts, under the SIL Open Font License, free for commercial use. The Meme Generator uses the visitor's own installed Impact font; Toolbin doesn't distribute it.
- **Icons:** simple hand-written SVG shapes in `js/lib.js`, in the common Feather/Lucide style (MIT/ISC). No brand logos.
- **Images:** the only image file is `favicon.svg` (your own). The Meme Generator has **no built-in meme templates** and uses the visitor's own picture.
- **Sample text:** placeholders and test data only. A YouTube video ID is used as a sample link (a link, not content).

## 5. Tools that need care

| Tool | Finding | Risk | Fix |
|---|---|---|---|
| **Unlock PDF** | Removes passwords, and its note says PDFs that only restrict printing or copying can be unlocked **with the password box empty**. Removing protection to infringe copyright is an offence under India's Copyright Act s.65A and the US DMCA s.1201. | 🟠 | Add a required checkbox: "I own this PDF or have permission to remove its protection." Mention it in the Terms. (Smallpdf and iLovePDF use the same approach.) |
| YouTube Thumbnail Downloader | Shows public thumbnail images from YouTube's image server. Thumbnails are the creator's copyright. | 🟢 | One-line note: "Thumbnails belong to the video's creator; ask before reusing them." |
| YouTube Transcript Extractor | Only formats text the user pastes in; no scraping. | 🟢 | None |
| Word/Excel/PowerPoint, YouTube, WhatsApp, X, Instagram tools | Brand names used only to describe what a tool works with; no logos. | 🟢 | Add "not affiliated with or endorsed by these companies" to the Terms |
| QR Code Generator | "QR Code" is a registered trademark of DENSO WAVE, which asks for credit. | 🟢 | Add "QR Code is a registered trademark of DENSO WAVE INCORPORATED" to the Terms or credits |
| Mock data, Credit Card Validator, password tools | Fake data, a Luhn check, and generation done locally. No scraping, cracking or DRM tools found. | 🟢 | None |

No video/music downloaders, watermark removers, fake ID generators or password crackers were found among the 619 tools.

## 6. Patents (🟢 low)

- **Software patents:** India excludes software "as such" (Patents Act s.3(k)). Toolbin's features are well known and offered by many sites, so there is nothing new to patent, and they are unlikely targets.
- **File formats:**
  - **PDF:** ISO 32000, with Adobe's royalty-free patent licence for implementations.
  - **DOCX, XLSX, PPTX:** Microsoft's Open Specification Promise.
  - **GIF:** the LZW patents expired around 2004.
  - **PNG, JPEG, WebP:** royalty-free, and encoded by the browser.
- **Audio and video:** recording and compression use the browser's built-in MediaRecorder with **VP8, VP9 and Opus**, which are royalty-free. Any MP4 or H.264 encoding is done by the browser, whose maker holds the licence.
- **HEIC (iPhone photos):** decoding uses heic2any (libde265, an HEVC decoder) from jsDelivr. HEVC is covered by patent pools. Free decoders like this are widely used and rarely pursued, but this is the only patent-encumbered piece on the site. If you ever make serious money from the site, you could drop HEIC or ask a lawyer.
- **AVIF:** AV1 is royalty-free (Alliance for Open Media).

## 7. Action list

> **Update 4 Dec 2026:** items 1–5 are done. The site is renamed to KitGully, Unlock PDF has a required rights checkbox, there are Terms of Use (`#/terms`) and Credits (`#/credits`) pages with the DENSO WAVE notice, and the YouTube Thumbnail Downloader has the creator note. Item 6 (IP India search and trademark filing) is left for the owner.

1. **Decide on the name** (rename recommended) before buying a domain or filing a trademark.
2. Add an **"I have the right to unlock this file"** checkbox to Unlock PDF.
3. Add a **Terms page**: tools are provided as-is; users are responsible for the files they process and must have the rights to them; no affiliation with the brands mentioned; QR Code trademark notice.
4. Add an **Open-source credits page** (table in section 2, plus fonts and the icon style).
5. Add the creator note to YouTube Thumbnail Downloader.
6. After renaming, **file a trademark** for the new name (IP India, about ₹4,500 per class for individuals and startups).

Sources: [toolbin.dev](https://toolbin.dev/en), [toolbin.eu](https://toolbin.eu/), [Seagate ToolBin](https://github.com/Seagate/ToolBin), [TOOL BIN MAN (USPTO 5482173, via Justia)](https://trademarks.justia.com/873/71/tool-bin-87371142.html)
