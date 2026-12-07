// Builds the LaTeX engine files for KitGully's LaTeX Editor into ../vendor/siglum/
// Run: cd latex-build; npm install; node build.mjs
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';

const OUT = path.resolve('..', 'vendor', 'siglum');
const ENG = path.resolve('node_modules', '@siglum', 'engine');
fs.mkdirSync(OUT, { recursive: true });

await build({
  entryPoints: [path.join(ENG, 'src', 'index.js')],
  bundle: true, format: 'esm', minify: true, target: 'es2020',
  outfile: path.join(OUT, 'siglum.js'),
  legalComments: 'eof', logLevel: 'info',
  // BLAKE3 is only a speed-up for local cache keys; the engine falls back to its built-in hash when it can't load.
  plugins: [{ name: 'no-blake3', setup(b) {
    b.onResolve({ filter: /^blake3-wasm/ }, a => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'throw new Error("blake3 not bundled")', loader: 'js' }));
  } }],
});
// Patch: TeX prints "! pdfTeX error: ... Font X at 600 not found" (with a space after "!"), which the engine's
// missing-font detector did not match, so it never fetched the font package and the compile failed.
let worker = fs.readFileSync(path.join(ENG, 'src', 'worker.js'), 'utf8');
const before = worker;
worker = worker.split('/!pdfTeX error:').join('/! ?pdfTeX error:');
if (worker === before) console.warn('WARNING: pdfTeX font patch did not apply (engine changed?)');
// Patch: EC/TS1 Computer Modern fonts (ecrm1000, tcrm1095 …) have their metrics in a preloaded bundle but their
// Type 1 outlines and map entries live in the deferred "cm-super" bundle. Send those fonts to cm-super so the retry
// loads it (otherwise any document using T1 encoding or text symbols like bullets failed with "Font … not found").
const b2 = worker;
worker = worker.replace("const baseName = fontName.replace(/\\.(pfb|tfm)$/i, '');",
  "const baseName = fontName.replace(/\\.(pfb|tfm)$/i, '');\n    if (/^(ec|tc)[a-z]{2}\\d{4}$/.test(baseName) && bundleRegistry?.has('cm-super')) return 'cm-super';");
if (worker === b2) console.warn('WARNING: cm-super font patch did not apply (engine changed?)');
fs.writeFileSync(path.join(OUT, 'worker.js'), worker);
fs.copyFileSync(path.resolve('node_modules', 'xzwasm', 'dist', 'package', 'xzwasm.min.js'), path.join(OUT, 'xzwasm.js'));
const ver = JSON.parse(fs.readFileSync(path.join(ENG, 'package.json'), 'utf8')).version;
fs.writeFileSync(path.join(OUT, 'LICENSE.txt'),
  `@siglum/engine ${ver} - MIT License - https://github.com/SiglumProject/siglum\n` +
  `xzwasm - MIT License - https://github.com/SteveSanderson/xzwasm\n` +
  `blake3-wasm - MIT License\n` +
  `The TeX engine (BusyTeX / TeX Live) is downloaded at run time from packages.siglum.org and is covered by its own free licences (GPL/LPPL).\n`);
console.log('Engine files written to', OUT);
