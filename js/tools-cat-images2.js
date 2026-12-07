/* More image tools: editors, effects, mockups, viewers and generators. Builds on helpers exported by tools-images.js. */
'use strict';
(function () {
const I = TB.img, T = o => TB.add(Object.assign({ cat: 'images', icon: 'image', tags: ['IMAGE'] }, o));
const { clamp, c255, pixels, lumaArr, conv3, blurCanvas, roundRect, wrapLines, GRADS, hexToRgb } = I;
const imgTool = I.tool;
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const copy = s => { const c = cv(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); return c; };
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

/* ---------------- shared effects ---------------- */
const FX = {
  grayscale: c => pixels(c, d => { for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; }),
  sepia: (c, s = 1) => pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = r + (c255(r * .393 + g * .769 + b * .189) - r) * s; d[i + 1] = g + (c255(r * .349 + g * .686 + b * .168) - g) * s; d[i + 2] = b + (c255(r * .272 + g * .534 + b * .131) - b) * s; } }),
  invert: c => pixels(c, d => { for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } }),
  solarize: (c, t = 128) => pixels(c, d => { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) if (d[i + k] > t) d[i + k] = 255 - d[i + k]; }),
  gamma: (c, g = 1, ch = 'rgb') => { const lut = new Uint8ClampedArray(256).map((_, i) => 255 * Math.pow(i / 255, 1 / g)); return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { if (ch.includes('r')) d[i] = lut[d[i]]; if (ch.includes('g')) d[i + 1] = lut[d[i + 1]]; if (ch.includes('b')) d[i + 2] = lut[d[i + 2]]; } }); },
  posterize: (c, n = 4) => { const s = 255 / (n - 1); return pixels(c, d => { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] / s) * s; }); },
  threshold: (c, t = 128) => pixels(c, d => { for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) >= t ? 255 : 0; }),
  duotone: (c, a = '#1d2671', b = '#ffd84d') => { const A = hexToRgb(a), B = hexToRgb(b); return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const t = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; for (let k = 0; k < 3; k++) d[i + k] = A[k] + (B[k] - A[k]) * t; } }); },
  hue: (c, deg = 90) => { const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); const m = [.213 + co * .787 - si * .213, .715 - co * .715 - si * .715, .072 - co * .072 + si * .928, .213 - co * .213 + si * .143, .715 + co * .285 + si * .14, .072 - co * .072 - si * .283, .213 - co * .213 - si * .787, .715 - co * .715 + si * .715, .072 + co * .928 + si * .072]; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = m[0] * r + m[1] * g + m[2] * b; d[i + 1] = m[3] * r + m[4] * g + m[5] * b; d[i + 2] = m[6] * r + m[7] * g + m[8] * b; } }); },
  emboss: c => pixels(c, (d, w, h) => { const g = lumaArr(d), o = conv3(g, w, h, [-2, -1, 0, -1, 1, 1, 0, 1, 2]); for (let i = 0; i < o.length; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = c255(o[i] * 0.5 + 128 - g[i] * 0.5); }),
  edges: (c, inv = false) => pixels(c, (d, w, h) => { const g = lumaArr(d), gx = conv3(g, w, h, [-1, 0, 1, -2, 0, 2, -1, 0, 1]), gy = conv3(g, w, h, [-1, -2, -1, 0, 0, 0, 1, 2, 1]); for (let i = 0; i < g.length; i++) { const m = c255(Math.hypot(gx[i], gy[i])); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = inv ? 255 - m : m; } }),
  sketch: c => { const g = FX.grayscale(copy(c)), b = blurCanvas(FX.invert(copy(g)), Math.max(2, c.width / 150)); const G = g.getContext('2d').getImageData(0, 0, c.width, c.height), B = b.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < G.data.length; i += 4) { const v = Math.min(255, G.data[i] * 255 / Math.max(1, 255 - B[i])); G.data[i] = G.data[i + 1] = G.data[i + 2] = v; } c.getContext('2d').putImageData(G, 0, 0); return c; },
  pixelate: (c, size = 12) => { size = Math.max(2, size | 0); const s = cv(Math.ceil(c.width / size), Math.ceil(c.height / size)); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height); x.drawImage(s, 0, 0, c.width, c.height); return c; },
  vignette: (c, amt = 0.6) => { const x = c.getContext('2d'), w = c.width, h = c.height, g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${amt})`); x.fillStyle = g; x.fillRect(0, 0, w, h); return c; },
  grain: (c, amt = 30, seed = 7) => { let s = seed; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; return pixels(c, d => { for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt * 2; d[i] = c255(d[i] + n); d[i + 1] = c255(d[i + 1] + n); d[i + 2] = c255(d[i + 2] + n); } }); },
  sharpen: (c, a = 1) => pixels(c, (d, w, h) => { const ch = [0, 1, 2].map(k => { const s = new Float32Array(w * h); for (let i = 0; i < s.length; i++) s[i] = d[i * 4 + k]; return conv3(s, w, h, [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0]); }); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) d[i * 4 + k] = c255(ch[k][i]); }),
  halftone: (c, { dot = 8, angle = 45, ink = '#111111', bg = '#ffffff', color = false } = {}) => {
    const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data, o = cv(w, h), x = o.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const layers = color ? [['#00ffff', 15, 0], ['#ff00ff', 75, 1], ['#ffff00', 0, 2], ['#000000', 45, 3]] : [[ink, angle, -1]];
    if (color) x.globalCompositeOperation = 'multiply';
    for (const [col, ang, ch] of layers) {
      const a = ang * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), R = Math.hypot(w, h); x.fillStyle = col;
      for (let gy = -R; gy < R; gy += dot) for (let gx = -R; gx < R; gx += dot) {
        const px = w / 2 + gx * co - gy * si, py = h / 2 + gx * si + gy * co; if (px < -dot || py < -dot || px > w + dot || py > h + dot) continue;
        const sx = clamp(px | 0, 0, w - 1), sy = clamp(py | 0, 0, h - 1), k = (sy * w + sx) * 4, r = src[k], g = src[k + 1], b = src[k + 2];
        let v; if (ch < 0) v = 1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255; else { const K = 1 - Math.max(r, g, b) / 255; v = ch === 3 ? K : K >= 1 ? 0 : (1 - [r, g, b][ch] / 255 - K) / (1 - K); }
        if (v <= 0.02) continue; x.beginPath(); x.arc(px, py, dot * 0.5 * Math.sqrt(v) * 1.15, 0, 7); x.fill();
      }
    }
    return o;
  },
  glitch: (c, amt = 0.5) => { const w = c.width, h = c.height, o = copy(c), x = o.getContext('2d'), sh = Math.round(w * 0.012 * amt * 4); x.globalCompositeOperation = 'lighter'; x.clearRect(0, 0, w, h); const ch = (col, dx) => { const t = copy(c), tx = t.getContext('2d'); tx.globalCompositeOperation = 'multiply'; tx.fillStyle = col; tx.fillRect(0, 0, w, h); x.drawImage(t, dx, 0); }; ch('#ff0000', -sh); ch('#00ff00', 0); ch('#0000ff', sh); x.globalCompositeOperation = 'source-over'; let s = 11; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 6 + amt * 14; i++) { const y = r() * h, hh = r() * h * 0.05 + 2, dx = (r() - 0.5) * w * 0.1 * amt; x.drawImage(o, 0, y, w, hh, dx, y, w, hh); } return o; },
  scanlines: (c, amt = 0.35) => { const x = c.getContext('2d'), gap = Math.max(2, Math.round(c.height / 300)); x.fillStyle = `rgba(0,0,0,${amt})`; for (let y = 0; y < c.height; y += gap * 2) x.fillRect(0, y, c.width, gap); return c; },
  wave: (c, amt = 10) => { const o = cv(c.width, c.height), x = o.getContext('2d'), A = c.height * amt / 400, L = c.width / 4; for (let X = 0; X < c.width; X++) x.drawImage(c, X, 0, 1, c.height, X, Math.sin(X / L * Math.PI * 2) * A, 1, c.height); return o; },
  oil: (c, r = 3) => pixels(c, (d, w, h) => { const s = d.slice(), L = 20; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const cnt = new Uint16Array(L), R = new Uint32Array(L), G = new Uint32Array(L), B = new Uint32Array(L); for (let dy = -r; dy <= r; dy++) { const yy = clamp(y + dy, 0, h - 1); for (let dx = -r; dx <= r; dx++) { const k = (yy * w + clamp(x + dx, 0, w - 1)) * 4, l = ((s[k] + s[k + 1] + s[k + 2]) / 3 * (L - 1) / 255) | 0; cnt[l]++; R[l] += s[k]; G[l] += s[k + 1]; B[l] += s[k + 2]; } } let m = 0; for (let l = 1; l < L; l++) if (cnt[l] > cnt[m]) m = l; const k = (y * w + x) * 4; d[k] = R[m] / cnt[m]; d[k + 1] = G[m] / cnt[m]; d[k + 2] = B[m] / cnt[m]; } }),
};
const filterDraw = (src, css) => { const o = cv(src.width, src.height), x = o.getContext('2d'); x.filter = css; x.drawImage(src, 0, 0); x.filter = 'none'; return o; };
const tintLayer = (c, col, alpha, mode = 'source-over') => { const x = c.getContext('2d'); x.save(); x.globalCompositeOperation = mode; x.globalAlpha = alpha; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.restore(); return c; };
TB.img.fx = FX;

/* film-look presets: CSS filter + optional overlay */
const PRESETS = {
  none: ['Original', 'none'],
  noir: ['Noir', 'grayscale(1) contrast(1.35) brightness(0.95)', c => FX.vignette(c, 0.45)],
  warm: ['Warm', 'saturate(1.15) contrast(1.05)', c => tintLayer(c, '#ff9a3c', 0.14, 'soft-light')],
  cool: ['Cool', 'saturate(1.05) contrast(1.05)', c => tintLayer(c, '#3c8cff', 0.16, 'soft-light')],
  matte: ['Matte', 'contrast(0.85) saturate(0.85) brightness(1.06)', c => tintLayer(c, '#20202a', 0.12, 'lighten')],
  vintage: ['Vintage', 'sepia(0.45) contrast(0.9) saturate(0.8) brightness(1.05)', c => FX.vignette(tintLayer(c, '#f4d9a0', 0.12, 'multiply'), 0.35)],
  fade: ['Faded', 'contrast(0.78) brightness(1.1) saturate(0.7)'],
  vivid: ['Vivid', 'saturate(1.6) contrast(1.15)'],
  chrome: ['Chrome', 'contrast(1.25) saturate(1.25) brightness(1.02)'],
  dramatic: ['Dramatic', 'contrast(1.5) saturate(0.85) brightness(0.9)', c => FX.vignette(c, 0.55)],
  film: ['Film', 'contrast(1.1) saturate(1.1) sepia(0.12)', c => FX.grain(tintLayer(c, '#0a6b5c', 0.08, 'screen'), 18)],
  polaroid: ['Instant', 'contrast(0.95) brightness(1.08) saturate(1.2) sepia(0.15)', c => tintLayer(c, '#ff7ac6', 0.06, 'screen')],
  lomo: ['Lomo', 'saturate(1.5) contrast(1.35)', c => FX.vignette(c, 0.7)],
  mono: ['Silver', 'grayscale(1) contrast(1.1) brightness(1.05)'],
  sunset: ['Golden hour', 'saturate(1.2) brightness(1.04)', c => tintLayer(c, '#ff6a00', 0.18, 'overlay')],
};
const applyPreset = (src, key, strength = 1) => {
  const p = PRESETS[key]; if (!p || key === 'none') return copy(src);
  let o = filterDraw(src, p[1]); if (p[2]) o = p[2](o) || o;
  if (strength < 1) { const m = copy(src), x = m.getContext('2d'); x.globalAlpha = strength; x.drawImage(o, 0, 0); return m; }
  return o;
};

imgTool({ name: 'Image Filters', desc: 'One-click film looks like Noir, Warm, Matte, Vintage and Lomo', icon: 'contrast', pop: 14, suffix: '-filtered', zipName: 'filtered-images',
  options: [{ id: 'p', label: 'Look', type: 'select', options: Object.entries(PRESETS).filter(([k]) => k !== 'none').map(([k, v]) => [k, v[0]]), value: 'warm' }, { id: 's', label: 'Strength %', type: 'range', value: 100, min: 0, max: 100 }],
  process: (c, v) => applyPreset(c, v.p, v.s / 100) });

const EFFECTS = [
  ['grayscale', 'Grayscale'], ['sepia', 'Sepia'], ['invert', 'Invert'], ['duotone', 'Duotone'], ['posterize', 'Posterize'], ['threshold', 'Black & white threshold'], ['emboss', 'Emboss'], ['edges', 'Edge detect'], ['sketch', 'Pencil sketch'], ['halftone', 'Halftone dots'], ['pixelate', 'Pixelate'],
  ['solarize', 'Solarize'], ['vignette', 'Vignette'], ['grain', 'Film grain'], ['blur', 'Blur'], ['sharpen', 'Sharpen'], ['gamma', 'Gamma'], ['hue', 'Hue rotate'], ['glitch', 'Glitch'], ['scanlines', 'Scanlines'], ['wave', 'Wave distort'], ['oil', 'Oil paint'],
];
function runEffect(c, e, s) { // s = strength 0..100
  const t = s / 100;
  switch (e) {
    case 'grayscale': { const g = FX.grayscale(copy(c)), x = c.getContext('2d'); x.globalAlpha = t; x.drawImage(g, 0, 0); return c; }
    case 'sepia': return FX.sepia(c, t);
    case 'invert': { const g = FX.invert(copy(c)), x = c.getContext('2d'); x.globalAlpha = t; x.drawImage(g, 0, 0); return c; }
    case 'duotone': return FX.duotone(c);
    case 'posterize': return FX.posterize(c, Math.round(2 + (1 - t) * 10));
    case 'threshold': return FX.threshold(c, 40 + t * 175);
    case 'emboss': return FX.emboss(c);
    case 'edges': return FX.edges(c, t > 0.5);
    case 'sketch': return FX.sketch(c);
    case 'halftone': return FX.halftone(c, { dot: Math.max(3, Math.round(Math.min(c.width, c.height) / 120 * (0.5 + t * 2))) });
    case 'pixelate': return FX.pixelate(c, Math.max(2, Math.round(Math.min(c.width, c.height) / 100 * (0.5 + t * 4))));
    case 'solarize': return FX.solarize(c, 255 - t * 200);
    case 'vignette': return FX.vignette(c, t);
    case 'grain': return FX.grain(c, t * 80);
    case 'blur': return blurCanvas(c, t * Math.max(c.width, c.height) / 80);
    case 'sharpen': return FX.sharpen(c, t * 1.5);
    case 'gamma': return FX.gamma(c, 0.3 + t * 2.2);
    case 'hue': return FX.hue(c, t * 360);
    case 'glitch': return FX.glitch(c, t);
    case 'scanlines': return FX.scanlines(c, t * 0.7);
    case 'wave': return FX.wave(c, t * 25);
    case 'oil': { const big = c.width * c.height > 1.2e6; if (big) { const s2 = Math.sqrt(1.2e6 / (c.width * c.height)), sm = cv(c.width * s2, c.height * s2); sm.getContext('2d').drawImage(c, 0, 0, sm.width, sm.height); FX.oil(sm, Math.max(1, Math.round(t * 5))); const x = c.getContext('2d'); x.drawImage(sm, 0, 0, c.width, c.height); return c; } return FX.oil(c, Math.max(1, Math.round(t * 5))); }
  }
  return c;
}
imgTool({ name: 'Image Effects', desc: `${EFFECTS.length} effects in one place: halftone, sketch, glitch, emboss, oil paint and more`, icon: 'contrast', pop: 15, suffix: '-effect', zipName: 'effect-images',
  options: [{ id: 'e', label: 'Effect', type: 'select', options: EFFECTS, value: 'halftone' }, { id: 's', label: 'Strength %', type: 'range', value: 60, min: 0, max: 100 }],
  process: (c, v) => runEffect(c, v.e, v.s) });

imgTool({ name: 'Halftone Generator', desc: 'Comic and print-style dot screens, single ink or CMYK colour', icon: 'grid', pop: 40, suffix: '-halftone', zipName: 'halftone',
  options: [{ id: 'mode', label: 'Mode', type: 'select', options: [['mono', 'Single ink'], ['cmyk', 'CMYK colour']], value: 'mono' }, { id: 'dot', label: 'Dot size (px)', type: 'range', value: 8, min: 3, max: 40 }, { id: 'ang', label: 'Angle °', type: 'range', value: 45, min: 0, max: 90, show: v => v.mode === 'mono' }, { id: 'ink', label: 'Ink', type: 'color', value: '#111111', show: v => v.mode === 'mono' }, { id: 'bg', label: 'Paper', type: 'color', value: '#fff8e7' }],
  process: (c, v) => FX.halftone(c, { dot: +v.dot, angle: +v.ang, ink: v.ink, bg: v.bg, color: v.mode === 'cmyk' }) });

imgTool({ name: 'Solarize Image', desc: 'Partly inverted, surreal darkroom tones', icon: 'contrast', pop: 60, suffix: '-solarized', zipName: 'solarized',
  options: [{ id: 't', label: 'Threshold', type: 'range', value: 128, min: 0, max: 255 }], process: (c, v) => FX.solarize(c, +v.t) });

imgTool({ name: 'Gamma Correction', desc: 'Brighten or darken the midtones without clipping highlights', icon: 'contrast', pop: 55, suffix: '-gamma', zipName: 'gamma',
  options: [{ id: 'g', label: 'Gamma (×100)', type: 'range', value: 140, min: 20, max: 300 }, { id: 'ch', label: 'Channels', type: 'select', options: [['rgb', 'All'], ['r', 'Red only'], ['g', 'Green only'], ['b', 'Blue only']], value: 'rgb' }],
  process: (c, v) => ({ canvas: FX.gamma(c, v.g / 100, v.ch), note: `Gamma ${(v.g / 100).toFixed(2)}: values above 1 brighten midtones, below 1 darken them.` }) });

/* ---------------- region tools (blur / pixelate / box parts of an image) ---------------- */
function regionTool(o) {
  let rects = [], drag = null;
  imgTool({ name: o.name, desc: o.desc, icon: o.icon || 'eraser', pop: o.pop, suffix: o.suffix, multiple: false, hint: 'Drag on the ORIGINAL image to mark each area. Use Undo to remove the last one.',
    options: [{ id: 'm', label: 'Hide with', type: 'select', options: [['pixel', 'Pixelate'], ['blur', 'Blur'], ['box', 'Solid box']], value: o.mode }, { id: 'k', label: 'Strength', type: 'range', value: 60, min: 10, max: 100 }, { id: 'col', label: 'Box colour', type: 'color', value: '#000000', show: v => v.m === 'box' }],
    onLoad: () => { rects = []; },
    process(c, v) {
      const x = c.getContext('2d'), all = drag && drag.cur ? [...rects, drag.cur] : rects;
      for (const r of all) {
        const X = Math.round(Math.min(r[0], r[2])), Y = Math.round(Math.min(r[1], r[3])), W = Math.round(Math.abs(r[2] - r[0])), H = Math.round(Math.abs(r[3] - r[1])); if (W < 2 || H < 2) continue;
        if (v.m === 'box') { x.fillStyle = v.col; x.fillRect(X, Y, W, H); continue; }
        const part = cv(W, H); part.getContext('2d').drawImage(c, X, Y, W, H, 0, 0, W, H);
        const k = v.k / 100, base = Math.max(W, H);
        const out = v.m === 'pixel' ? FX.pixelate(part, Math.max(3, base * k / 6)) : blurCanvas(part, Math.max(2, base * k / 10));
        x.drawImage(out, X, Y);
      }
      return { canvas: c, note: rects.length ? `${rects.length} area${rects.length > 1 ? 's' : ''} hidden. The hidden pixels are replaced, not just covered, in the saved image.` : 'Drag on the original image to choose an area to hide.' };
    },
    setup(api) {
      const box = api.$('#imA'); box.classList.add('pick'); box.style.touchAction = 'none';
      api.$('#imGo').insertAdjacentHTML('afterend', '<button class="btn" id="rgUndo">Undo area</button><button class="btn" id="rgClear">Clear all</button>');
      api.$('#rgUndo').onclick = () => { rects.pop(); api.rerender(0); };
      api.$('#rgClear').onclick = () => { rects = []; api.rerender(0); };
      box.addEventListener('pointerdown', e => { if (!api.item || e.target.tagName !== 'CANVAS') return; e.preventDefault(); box.setPointerCapture(e.pointerId); const [px, py] = api.toSrc(e); drag = { cur: [px, py, px, py] }; });
      box.addEventListener('pointermove', e => { if (!drag) return; const [px, py] = api.toSrc(e); drag.cur[2] = px; drag.cur[3] = py; api.rerender(30); });
      box.addEventListener('pointerup', () => { if (!drag) return; const r = drag.cur; drag = null; if (Math.abs(r[2] - r[0]) > 3 && Math.abs(r[3] - r[1]) > 3) rects.push(r); api.rerender(0); });
    } });
}
regionTool({ name: 'Blur and Redact Image', desc: 'Hide faces, names, plates and numbers by blurring, pixelating or boxing just those areas', pop: 13, suffix: '-redacted', mode: 'blur' });
regionTool({ name: 'Pixelate Part of Image', desc: 'Pixelate only the areas you select, like faces or screens', pop: 30, suffix: '-pixelated', mode: 'pixel', icon: 'grid' });

/* ---------------- captions and text ---------------- */
const FONTS = [['Inter, Arial, sans-serif', 'Sans'], ['Georgia, "Times New Roman", serif', 'Serif'], ['Impact, "Arial Black", sans-serif', 'Impact'], ['"Courier New", monospace', 'Mono'], ['"Comic Sans MS", "Comic Neue", cursive', 'Comic'], ['"Segoe Script", "Brush Script MT", cursive', 'Script']];
imgTool({ name: 'Add Caption to Image', desc: 'A clean caption bar above or below a picture', icon: 'text', pop: 22, suffix: '-caption', zipName: 'captioned',
  options: [{ id: 't', label: 'Caption', type: 'textarea', value: 'Sunset over the bay, 2026', rows: 2, wide: true }, { id: 'pos', label: 'Position', type: 'select', options: [['below', 'Below image'], ['above', 'Above image'], ['over', 'Over the bottom']], value: 'below' }, { id: 'font', label: 'Font', type: 'select', options: FONTS, value: FONTS[0][0] }, { id: 'size', label: 'Text size %', type: 'range', value: 5, min: 2, max: 14 }, { id: 'align', label: 'Align', type: 'select', options: [['center', 'Centre'], ['left', 'Left'], ['right', 'Right']], value: 'center' }, { id: 'bar', label: 'Bar colour', type: 'color', value: '#ffffff' }, { id: 'col', label: 'Text colour', type: 'color', value: '#111111' }],
  process(c, v) {
    const w = c.width, fs = Math.max(10, w * v.size / 100), pad = fs * 0.8, t = cv(1, 1).getContext('2d'); t.font = `600 ${fs}px ${v.font}`;
    const lines = wrapLines(t, v.t, w - pad * 2), bh = lines.length * fs * 1.25 + pad * 2, over = v.pos === 'over';
    const o = cv(w, over ? c.height : c.height + bh), x = o.getContext('2d'), by = v.pos === 'above' ? 0 : over ? c.height - bh : c.height;
    x.drawImage(c, 0, v.pos === 'above' ? bh : 0);
    const [r, g, b] = hexToRgb(v.bar); x.fillStyle = over ? `rgba(${r},${g},${b},0.82)` : v.bar; x.fillRect(0, by, w, bh);
    x.font = t.font; x.fillStyle = v.col; x.textAlign = v.align; x.textBaseline = 'top';
    const tx = v.align === 'left' ? pad : v.align === 'right' ? w - pad : w / 2;
    lines.forEach((l, i) => x.fillText(l, tx, by + pad + i * fs * 1.25)); return o;
  } });

imgTool({ name: 'Add Text to Image', desc: 'Place styled text with outline and shadow anywhere on a photo: click to position it', icon: 'text', pop: 11, suffix: '-text', multiple: false, hint: 'Click the ORIGINAL image to move the text there.',
  options: [{ id: 't', label: 'Text', type: 'textarea', value: 'Hello world', rows: 2, wide: true }, { id: 'font', label: 'Font', type: 'select', options: FONTS, value: FONTS[2][0] }, { id: 'size', label: 'Size %', type: 'range', value: 10, min: 2, max: 40 }, { id: 'bold', label: 'Bold', type: 'check', value: true }, { id: 'col', label: 'Colour', type: 'color', value: '#ffffff' }, { id: 'ow', label: 'Outline', type: 'range', value: 12, min: 0, max: 40 }, { id: 'oc', label: 'Outline colour', type: 'color', value: '#000000' }, { id: 'sh', label: 'Shadow', type: 'check', value: true }, { id: 'rot', label: 'Rotate °', type: 'range', value: 0, min: -45, max: 45 }, { id: 'align', label: 'Align', type: 'select', options: [['center', 'Centre'], ['left', 'Left'], ['right', 'Right']], value: 'center' }, { id: 'px', label: 'X %', type: 'range', value: 50, min: 0, max: 100 }, { id: 'py', label: 'Y %', type: 'range', value: 85, min: 0, max: 100 }],
  process(c, v) {
    const x = c.getContext('2d'), fs = Math.max(8, Math.min(c.width, c.height) * v.size / 100), lh = fs * 1.15; x.font = `${v.bold ? 800 : 400} ${fs}px ${v.font}`;
    const lines = String(v.t).split('\n'); x.save(); x.translate(c.width * v.px / 100, c.height * v.py / 100); x.rotate(v.rot * Math.PI / 180); x.textAlign = v.align; x.textBaseline = 'middle'; x.lineJoin = 'round';
    lines.forEach((l, i) => { const y = (i - (lines.length - 1) / 2) * lh; if (v.sh) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = fs / 5; x.shadowOffsetY = fs / 14; } if (v.ow > 0) { x.lineWidth = fs * v.ow / 100; x.strokeStyle = v.oc; x.strokeText(l, 0, y); x.shadowColor = 'transparent'; } x.fillStyle = v.col; x.fillText(l, 0, y); x.shadowColor = 'transparent'; });
    x.restore(); return c;
  },
  setup(api) { api.$('#imA').classList.add('pick'); api.$('#imA').addEventListener('click', e => { if (!api.item || e.target.tagName !== 'CANVAS') return; const [px, py] = api.toSrc(e), c = api.item.canvas; api.set({ px: Math.round(px / c.width * 100), py: Math.round(py / c.height * 100) }); api.rerender(0); }); } });

/* ---------------- signature extractor ---------------- */
imgTool({ name: 'Signature Extractor', desc: 'Lift a handwritten signature off paper as a clean transparent PNG', icon: 'doc', pop: 24, suffix: '-signature', fmts: ['png'], defFmt: 'png', multiple: false,
  options: [{ id: 't', label: 'Sensitivity', type: 'range', value: 55, min: 5, max: 95 }, { id: 'ink', label: 'Ink', type: 'select', options: [['keep', 'Keep original colour'], ['black', 'Black'], ['blue', 'Blue'], ['custom', 'Custom']], value: 'keep' }, { id: 'col', label: 'Ink colour', type: 'color', value: '#1a2b8c', show: v => v.ink === 'custom' }, { id: 'trim', label: 'Trim to signature', type: 'check', value: true }, { id: 'smooth', label: 'Smooth edges', type: 'check', value: true }],
  process(c, v) {
    const w = c.width, h = c.height, id = c.getContext('2d').getImageData(0, 0, w, h), d = id.data;
    // estimate paper brightness from a blurred copy so shadows and uneven light don't count as ink
    const bg = blurCanvas(copy(c), Math.max(8, Math.min(w, h) / 25)).getContext('2d').getImageData(0, 0, w, h).data;
    const t = v.t / 100, ink = v.ink === 'black' ? [17, 17, 17] : v.ink === 'blue' ? [26, 43, 140] : v.ink === 'custom' ? hexToRgb(v.col) : null;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4, L = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2], P = Math.max(40, 0.299 * bg[k] + 0.587 * bg[k + 1] + 0.114 * bg[k + 2]);
      const dark = 1 - L / P, lo = 0.35 * (1 - t) + 0.02, hi = lo + (v.smooth ? 0.25 : 0.01), a = clamp((dark - lo) / (hi - lo), 0, 1);
      d[k + 3] = Math.round(a * 255); if (ink && a > 0) { d[k] = ink[0]; d[k + 1] = ink[1]; d[k + 2] = ink[2]; }
      if (a > 0.3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    c.getContext('2d').putImageData(id, 0, 0);
    if (x1 < 0) return { canvas: c, note: 'No ink found. Raise the sensitivity.' };
    if (!v.trim) return c;
    const m = 6, o = cv(x1 - x0 + 1 + m * 2, y1 - y0 + 1 + m * 2); o.getContext('2d').drawImage(c, x0 - m, y0 - m, o.width, o.height, 0, 0, o.width, o.height);
    return { canvas: o, note: `Signature ${o.width}×${o.height} px with a transparent background.` };
  } });

/* ---------------- frames and mockups ---------------- */
const BGS = [...Object.keys(GRADS).map(k => [k, k[0].toUpperCase() + k.slice(1)]), ['solid', 'Solid colour'], ['none', 'Transparent']];
const bgOpts = (def = 'sky') => [{ id: 'bgk', label: 'Background', type: 'select', options: BGS, value: def }, { id: 'bg', label: 'Colour', type: 'color', value: '#eef0f5', show: v => v.bgk === 'solid' }, { id: 'pad', label: 'Padding %', type: 'range', value: 8, min: 0, max: 25 }, { id: 'shadow', label: 'Shadow', type: 'check', value: true }];
function stage(W, H, v) {
  const o = cv(W, H), x = o.getContext('2d');
  if (v.bgk === 'solid') { x.fillStyle = v.bg; x.fillRect(0, 0, W, H); }
  else if (v.bgk !== 'none') { const g = x.createLinearGradient(0, 0, W, H), cs = GRADS[v.bgk]; cs.forEach((col, i) => g.addColorStop(i / (cs.length - 1), col)); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  return [o, x];
}
const shadowOn = (x, s, v) => { if (v.shadow) { x.shadowColor = 'rgba(0,0,0,.32)'; x.shadowBlur = 50 * s; x.shadowOffsetY = 20 * s; } };
const pads = (w, h, v) => Math.round(Math.max(w, h) * v.pad / 100);

imgTool({ name: 'Browser Mockup', desc: 'Put a screenshot inside a clean browser window with tabs and an address bar', icon: 'globe', pop: 26, suffix: '-browser', fmts: ['png', 'jpg', 'webp'], defFmt: 'png',
  options: [{ id: 'url', label: 'Address', type: 'text', value: 'kitgully.app', width: 200 }, { id: 'theme', label: 'Theme', type: 'select', options: [['light', 'Light'], ['dark', 'Dark']], value: 'light' }, ...bgOpts('sky')],
  process(c, v) {
    const s = Math.max(0.5, c.width / 1280), bar = Math.round(76 * s), p = pads(c.width, c.height, v), W = c.width + p * 2, H = c.height + bar + p * 2, [o, x] = stage(W, H, v), r = 12 * s, dark = v.theme === 'dark';
    x.save(); shadowOn(x, s, v); roundRect(x, p, p, c.width, c.height + bar, r); x.fillStyle = dark ? '#202124' : '#fff'; x.fill(); x.restore();
    x.save(); roundRect(x, p, p, c.width, c.height + bar, r); x.clip();
    x.fillStyle = dark ? '#35363a' : '#e8eaed'; x.fillRect(p, p, c.width, bar);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(p + 22 * s + i * 20 * s, p + 19 * s, 6 * s, 0, 7); x.fill(); });
    x.fillStyle = dark ? '#202124' : '#fff'; roundRect(x, p + 90 * s, p + 8 * s, Math.min(240 * s, c.width * 0.4), 30 * s, 8 * s); x.fill();
    x.fillStyle = dark ? '#ddd' : '#333'; x.font = `${13 * s}px Inter, Arial, sans-serif`; x.textBaseline = 'middle'; x.fillText((v.url || '').replace(/^https?:\/\//, '').split('/')[0].slice(0, 28), p + 104 * s, p + 23 * s);
    x.fillStyle = dark ? '#202124' : '#fff'; x.fillRect(p, p + 38 * s, c.width, bar - 38 * s);
    x.fillStyle = dark ? '#35363a' : '#f1f3f4'; roundRect(x, p + 80 * s, p + 44 * s, c.width - 100 * s, 26 * s, 13 * s); x.fill();
    x.fillStyle = dark ? '#bbb' : '#555'; x.font = `${12.5 * s}px Inter, Arial, sans-serif`; x.fillText('🔒 ' + (v.url || ''), p + 94 * s, p + 57 * s);
    x.strokeStyle = dark ? '#999' : '#777'; x.lineWidth = 1.6 * s; [[22, '‹'], [46, '›']].forEach(([dx, ch]) => { x.fillStyle = dark ? '#aaa' : '#666'; x.font = `${20 * s}px Arial`; x.fillText(ch, p + dx * s, p + 56 * s); });
    x.drawImage(c, p, p + bar); x.restore(); return o;
  } });

imgTool({ name: 'Windows Window Frame', desc: 'A screenshot in a Windows-style window with title bar and buttons', icon: 'image', pop: 45, suffix: '-window', fmts: ['png', 'jpg', 'webp'], defFmt: 'png',
  options: [{ id: 'title', label: 'Title', type: 'text', value: 'My App', width: 180 }, { id: 'theme', label: 'Theme', type: 'select', options: [['light', 'Light'], ['dark', 'Dark']], value: 'light' }, { id: 'accent', label: 'Accent line', type: 'color', value: '#0067c0' }, ...bgOpts('ocean')],
  process(c, v) {
    const s = Math.max(0.5, c.width / 1280), bar = Math.round(34 * s), p = pads(c.width, c.height, v), W = c.width + p * 2, H = c.height + bar + p * 2, [o, x] = stage(W, H, v), dark = v.theme === 'dark', r = 8 * s;
    x.save(); shadowOn(x, s, v); roundRect(x, p, p, c.width, c.height + bar, r); x.fillStyle = dark ? '#202020' : '#f3f3f3'; x.fill(); x.restore();
    x.save(); roundRect(x, p, p, c.width, c.height + bar, r); x.clip();
    x.fillStyle = dark ? '#202020' : '#f3f3f3'; x.fillRect(p, p, c.width, bar); x.fillStyle = v.accent; x.fillRect(p, p, c.width, 2 * s);
    x.fillStyle = dark ? '#fff' : '#1b1b1b'; x.font = `${12.5 * s}px "Segoe UI", Inter, Arial, sans-serif`; x.textBaseline = 'middle'; x.fillText(v.title, p + 14 * s, p + bar / 2);
    const bw = 46 * s, bx = p + c.width - bw * 3; x.strokeStyle = dark ? '#fff' : '#1b1b1b'; x.lineWidth = 1 * s;
    x.beginPath(); x.moveTo(bx + bw / 2 - 5 * s, p + bar / 2); x.lineTo(bx + bw / 2 + 5 * s, p + bar / 2); x.stroke();
    x.strokeRect(bx + bw * 1.5 - 5 * s, p + bar / 2 - 5 * s, 10 * s, 10 * s);
    x.fillStyle = '#c42b1c'; x.fillRect(bx + bw * 2, p, bw, bar); x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(bx + bw * 2.5 - 5 * s, p + bar / 2 - 5 * s); x.lineTo(bx + bw * 2.5 + 5 * s, p + bar / 2 + 5 * s); x.moveTo(bx + bw * 2.5 + 5 * s, p + bar / 2 - 5 * s); x.lineTo(bx + bw * 2.5 - 5 * s, p + bar / 2 + 5 * s); x.stroke();
    x.drawImage(c, p, p + bar); x.restore(); return o;
  } });

const coverDraw = (x, img, X, Y, W, H, fit = 'cover') => { const s = fit === 'cover' ? Math.max(W / img.width, H / img.height) : Math.min(W / img.width, H / img.height), w = img.width * s, h = img.height * s; x.drawImage(img, X + (W - w) / 2, Y + (H - h) / 2, w, h); };
imgTool({ name: 'Phone Mockup', desc: 'Show a screenshot inside a modern phone frame', icon: 'image', pop: 25, suffix: '-phone', fmts: ['png', 'jpg', 'webp'], defFmt: 'png',
  options: [{ id: 'body', label: 'Phone colour', type: 'select', options: [['#1c1c1e', 'Black'], ['#e3e4e6', 'Silver'], ['#3b4b63', 'Blue'], ['#f2d3c3', 'Rose']], value: '#1c1c1e' }, { id: 'fit', label: 'Screenshot', type: 'select', options: [['cover', 'Fill the screen'], ['contain', 'Fit inside']], value: 'cover' }, { id: 'island', label: 'Camera island', type: 'check', value: true }, ...bgOpts('peach')],
  process(c, v) {
    const SW = 1170, SH = 2532, sc = 0.5, sw = SW * sc, sh = SH * sc, bz = 26, PW = sw + bz * 2, PH = sh + bz * 2, p = Math.round(PH * v.pad / 100), [o, x] = stage(PW + p * 2, PH + p * 2, v);
    x.save(); shadowOn(x, 1.4, v); roundRect(x, p, p, PW, PH, 92); x.fillStyle = v.body; x.fill(); x.restore();
    x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.15)'; roundRect(x, p + 2, p + 2, PW - 4, PH - 4, 90); x.stroke();
    x.save(); roundRect(x, p + bz, p + bz, sw, sh, 68); x.clip(); x.fillStyle = '#000'; x.fillRect(p + bz, p + bz, sw, sh); coverDraw(x, c, p + bz, p + bz, sw, sh, v.fit); x.restore();
    if (v.island) { x.fillStyle = '#000'; roundRect(x, p + PW / 2 - 62, p + bz + 18, 124, 36, 18); x.fill(); }
    return o;
  } });

imgTool({ name: 'Laptop Mockup', desc: 'Show a screenshot on a laptop screen', icon: 'image', pop: 27, suffix: '-laptop', fmts: ['png', 'jpg', 'webp'], defFmt: 'png',
  options: [{ id: 'body', label: 'Laptop colour', type: 'select', options: [['#2b2b2e', 'Space grey'], ['#d9dadc', 'Silver'], ['#1a1d24', 'Midnight']], value: '#d9dadc' }, { id: 'fit', label: 'Screenshot', type: 'select', options: [['cover', 'Fill the screen'], ['contain', 'Fit inside']], value: 'cover' }, ...bgOpts('mint')],
  process(c, v) {
    const sw = 1280, sh = 800, bz = 22, top = 30, LW = sw + bz * 2, LH = sh + bz + top, baseW = LW * 1.16, baseH = 30, p = Math.round(baseW * v.pad / 100), W = baseW + p * 2, H = LH + baseH + p * 2, [o, x] = stage(W, H, v), lx = (W - LW) / 2, ly = p;
    x.save(); shadowOn(x, 1.5, v); roundRect(x, lx, ly, LW, LH, 26); x.fillStyle = '#111'; x.fill(); x.restore();
    x.fillStyle = '#000'; x.fillRect(lx + bz, ly + top, sw, sh); x.save(); x.beginPath(); x.rect(lx + bz, ly + top, sw, sh); x.clip(); coverDraw(x, c, lx + bz, ly + top, sw, sh, v.fit); x.restore();
    x.fillStyle = '#333'; x.beginPath(); x.arc(lx + LW / 2, ly + top / 2, 5, 0, 7); x.fill();
    const bx = (W - baseW) / 2, by = ly + LH; x.save(); shadowOn(x, 1, v);
    const g = x.createLinearGradient(0, by, 0, by + baseH); g.addColorStop(0, v.body); g.addColorStop(1, '#8a8b8e'); x.fillStyle = g;
    x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + baseW, by); x.lineTo(bx + baseW - 30, by + baseH); x.quadraticCurveTo(bx + baseW / 2, by + baseH + 6, bx + 30, by + baseH); x.closePath(); x.fill(); x.restore();
    x.fillStyle = 'rgba(0,0,0,.18)'; roundRect(x, bx + baseW / 2 - 90, by, 180, 9, 5); x.fill();
    return o;
  } });

/* ---------------- annotation editor (Photo Editor + Screenshot Studio) ---------------- */
function annotEditor(el, cfg) {
  const ADJ = [['br', 'Brightness', 100, 0, 200], ['ct', 'Contrast', 100, 0, 200], ['sa', 'Saturation', 100, 0, 200], ['wa', 'Warmth', 0, -100, 100], ['bl', 'Blur', 0, 0, 20], ['hu', 'Hue', 0, -180, 180]];
  el.innerHTML = `<div id="peIn"></div><div id="peUI" hidden>
    <div class="pe-bar" id="peTools">
      ${[['move', 'Select'], ['pen', 'Draw'], ['arrow', 'Arrow'], ['rect', 'Box'], ['ellipse', 'Circle'], ['text', 'Text'], ['hl', 'Highlight'], ['blur', 'Blur area'], ['num', 'Number'], ...(cfg.crop ? [['crop', 'Crop']] : [])].map(([k, l]) => `<button class="chip" data-tool="${k}">${l}</button>`).join('')}
      <span class="pe-sep"></span><label class="pe-col">Colour <input type="color" id="peCol" value="#ff3b30"></label><label class="pe-col">Size <input type="range" id="peSz" min="1" max="40" value="6"></label><input class="inp" id="peTxt" value="Note" placeholder="Text for the Text tool" style="width:150px">
      <span class="pe-sep"></span><button class="btn sm" id="peUndo">Undo</button><button class="btn sm" id="peRedo">Redo</button><button class="btn sm" id="peDel">Delete selected</button>
    </div>
    <div class="pe-wrap"><div class="pe-stage" id="peStage"><canvas id="peCv"></canvas></div>
      <div class="pe-side">
        ${cfg.photo ? `<div class="lbl2">TRANSFORM</div><div class="row"><button class="btn sm" data-x="rl">⟲ 90°</button><button class="btn sm" data-x="rr">⟳ 90°</button><button class="btn sm" data-x="fh">⇋ Flip</button><button class="btn sm" data-x="fv">⇵ Flip</button></div>
        <div class="row" id="peCropRow" hidden><select class="inp" id="peRatio"><option value="0">Free</option><option value="1">1:1</option><option value="1.3333">4:3</option><option value="1.7778">16:9</option><option value="0.8">4:5</option><option value="0.5625">9:16</option></select><button class="btn sm primary" id="peCropGo">Apply crop</button></div>
        <div class="lbl2">ADJUST</div>${ADJ.map(([k, l, d, a, b]) => `<label class="pe-rng"><span>${l} <b id="peV${k}">${d}</b></span><input type="range" data-adj="${k}" min="${a}" max="${b}" value="${d}"></label>`).join('')}
        <div class="lbl2">FILTER</div><select class="inp" id="peFx">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p[0]}</option>`).join('')}</select>
        <div class="row" style="margin-top:6px"><button class="btn sm" id="peReset">Reset adjustments</button></div>` : ''}
        ${cfg.sideHTML || ''}
        <div class="lbl2">LAYERS</div><div id="peLayers" class="pe-layers"></div>
        <div class="lbl2">EXPORT</div><div class="row"><select class="inp" id="peFmt"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WebP</option></select><button class="btn primary" id="peSave">Download</button></div><div class="note" id="peN"></div>
      </div></div></div>`;
  const $ = s => el.querySelector(s), view = $('#peCv'), vx = view.getContext('2d');
  const S = { base: null, name: 'image', items: [], adj: {}, fx: 'none', tool: 'arrow', sel: -1, crop: null, hist: [], fut: [] };
  ADJ.forEach(([k, , d]) => S.adj[k] = d);
  const snap = () => JSON.stringify({ items: S.items, adj: S.adj, fx: S.fx });
  const push = () => { S.hist.push({ s: snap(), base: S.base }); if (S.hist.length > 60) S.hist.shift(); S.fut = []; };
  const restore = h => { const o = JSON.parse(h.s); S.items = o.items; S.adj = o.adj; S.fx = o.fx; S.base = h.base; syncSide(); draw(); };
  const cssFilter = () => { const a = S.adj; return `brightness(${a.br}%) contrast(${a.ct}%) saturate(${a.sa}%) hue-rotate(${a.hu}deg)${a.bl ? ` blur(${a.bl * Math.max(1, S.base.width / 1000)}px)` : ''}`; };
  function baseImage() { // photo with adjustments + filter (no annotations)
    let c = S.base; if (!cfg.photo) return c;
    c = filterDraw(c, cssFilter()); if (S.adj.wa) tintLayer(c, S.adj.wa > 0 ? '#ff8a00' : '#0080ff', Math.abs(S.adj.wa) / 400, 'soft-light');
    if (S.fx !== 'none') c = applyPreset(c, S.fx); return c;
  }
  function paintItem(x, it, src) {
    x.save(); x.strokeStyle = x.fillStyle = it.c; x.lineWidth = it.w; x.lineCap = x.lineJoin = 'round';
    const [a, b, c2, d] = it.p || [];
    if (it.t === 'pen') { x.beginPath(); it.pts.forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.stroke(); }
    else if (it.t === 'rect') { x.strokeRect(Math.min(a, c2), Math.min(b, d), Math.abs(c2 - a), Math.abs(d - b)); }
    else if (it.t === 'ellipse') { x.beginPath(); x.ellipse((a + c2) / 2, (b + d) / 2, Math.abs(c2 - a) / 2, Math.abs(d - b) / 2, 0, 0, 7); x.stroke(); }
    else if (it.t === 'hl') { x.globalAlpha = 0.38; x.globalCompositeOperation = 'multiply'; x.fillRect(Math.min(a, c2), Math.min(b, d), Math.abs(c2 - a), Math.abs(d - b)); }
    else if (it.t === 'arrow') { const ang = Math.atan2(d - b, c2 - a), hl = Math.max(12, it.w * 4); x.beginPath(); x.moveTo(a, b); x.lineTo(c2 - Math.cos(ang) * hl * 0.6, d - Math.sin(ang) * hl * 0.6); x.stroke(); x.beginPath(); x.moveTo(c2, d); x.lineTo(c2 - hl * Math.cos(ang - 0.45), d - hl * Math.sin(ang - 0.45)); x.lineTo(c2 - hl * Math.cos(ang + 0.45), d - hl * Math.sin(ang + 0.45)); x.closePath(); x.fill(); }
    else if (it.t === 'blur') { const X = Math.min(a, c2) | 0, Y = Math.min(b, d) | 0, W = Math.abs(c2 - a) | 0, H = Math.abs(d - b) | 0; if (W > 2 && H > 2) { const part = cv(W, H); part.getContext('2d').drawImage(src, X, Y, W, H, 0, 0, W, H); x.drawImage(FX.pixelate(part, Math.max(4, Math.max(W, H) / 12)), X, Y); } }
    else if (it.t === 'text') { const fs = it.w * 5 + 10; x.font = `700 ${fs}px Inter, Arial, sans-serif`; x.textBaseline = 'top'; x.lineWidth = fs / 6; x.strokeStyle = 'rgba(0,0,0,.55)'; it.s.split('\n').forEach((l, i) => { x.strokeText(l, a, b + i * fs * 1.2); x.fillText(l, a, b + i * fs * 1.2); }); }
    else if (it.t === 'num') { const r = it.w * 2 + 12; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `800 ${r * 1.15}px Inter, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.n, a, b + 1); }
    x.restore();
  }
  const bbox = it => { if (it.t === 'pen') { const xs = it.pts.map(p => p[0]), ys = it.pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; } if (it.t === 'text') { const fs = it.w * 5 + 10, L = it.s.split('\n'); return [it.p[0], it.p[1], it.p[0] + Math.max(...L.map(l => l.length)) * fs * 0.6, it.p[1] + L.length * fs * 1.2]; } if (it.t === 'num') { const r = it.w * 2 + 12; return [it.p[0] - r, it.p[1] - r, it.p[0] + r, it.p[1] + r]; } const [a, b, c, d] = it.p; return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; };
  function composite() { const b = baseImage(), o = copy(b), x = o.getContext('2d'); S.items.forEach(it => paintItem(x, it, b)); return cfg.frame ? cfg.frame(o, vals()) : o; }
  const vals = () => { const v = {}; el.querySelectorAll('[data-opt]').forEach(f => v[f.dataset.opt] = f.type === 'checkbox' ? f.checked : f.value); return v; };
  function draw() {
    if (!S.base) return; const b = baseImage(); view.width = b.width; view.height = b.height; vx.drawImage(b, 0, 0); S.items.forEach(it => paintItem(vx, it, b));
    if (S.sel >= 0 && S.items[S.sel]) { const [a, c, d, e] = bbox(S.items[S.sel]); vx.save(); vx.setLineDash([8, 6]); vx.lineWidth = Math.max(2, b.width / 500); vx.strokeStyle = '#00a2ff'; vx.strokeRect(a - 6, c - 6, d - a + 12, e - c + 12); vx.restore(); }
    if (S.crop) { const [a, c, d, e] = S.crop, X = Math.min(a, d), Y = Math.min(c, e), W = Math.abs(d - a), H = Math.abs(e - c); vx.save(); vx.fillStyle = 'rgba(0,0,0,.5)'; vx.fillRect(0, 0, b.width, Y); vx.fillRect(0, Y + H, b.width, b.height - Y - H); vx.fillRect(0, Y, X, H); vx.fillRect(X + W, Y, b.width - X - W, H); vx.strokeStyle = '#fff'; vx.lineWidth = Math.max(2, b.width / 400); vx.strokeRect(X, Y, W, H); vx.restore(); }
    $('#peLayers').innerHTML = S.items.length ? S.items.map((it, i) => `<button class="${i === S.sel ? 'on' : ''}" data-l="${i}">${i + 1}. ${({ pen: 'Drawing', arrow: 'Arrow', rect: 'Box', ellipse: 'Circle', text: 'Text: ' + U.esc(it.s.slice(0, 14)), hl: 'Highlight', blur: 'Blurred area', num: 'Number ' + it.n })[it.t]}</button>`).reverse().join('') : '<span class="note" style="margin:0">Annotations you add appear here.</span>';
    if (cfg.onDraw) cfg.onDraw();
  }
  const pt = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) * view.width / r.width, (e.clientY - r.top) * view.height / r.height]; };
  const hit = ([X, Y]) => { for (let i = S.items.length - 1; i >= 0; i--) { const [a, b, c, d] = bbox(S.items[i]); if (X >= a - 10 && X <= c + 10 && Y >= b - 10 && Y <= d + 10) return i; } return -1; };
  let drag = null;
  view.addEventListener('pointerdown', e => {
    if (!S.base) return; e.preventDefault(); view.setPointerCapture(e.pointerId); const p = pt(e), col = $('#peCol').value, w = +$('#peSz').value * Math.max(1, S.base.width / 1200);
    if (S.tool === 'move') { S.sel = hit(p); if (S.sel >= 0) { push(); drag = { move: true, last: p }; } draw(); return; }
    if (S.tool === 'crop') { S.crop = [...p, ...p]; drag = { crop: true }; return; }
    if (S.tool === 'text') { const s = $('#peTxt').value.trim(); if (s) { push(); S.items.push({ t: 'text', p: p, c: col, w: +$('#peSz').value * Math.max(1, S.base.width / 1200), s }); S.sel = S.items.length - 1; draw(); } return; }
    if (S.tool === 'num') { push(); S.items.push({ t: 'num', p, c: col, w, n: S.items.filter(i => i.t === 'num').length + 1 }); draw(); return; }
    push(); const it = S.tool === 'pen' ? { t: 'pen', pts: [p], c: col, w } : { t: S.tool, p: [...p, ...p], c: S.tool === 'hl' ? (col === '#ff3b30' ? '#ffe600' : col) : col, w }; S.items.push(it); drag = { it }; S.sel = -1;
  });
  view.addEventListener('pointermove', e => {
    if (!drag) return; const p = pt(e);
    if (drag.crop) { S.crop[2] = p[0]; S.crop[3] = p[1]; const r = +($('#peRatio') || { value: 0 }).value; if (r) { const w = S.crop[2] - S.crop[0], h = Math.abs(w) / r; S.crop[3] = S.crop[1] + Math.sign(p[1] - S.crop[1] || 1) * h; } draw(); return; }
    if (drag.move) { const it = S.items[S.sel], dx = p[0] - drag.last[0], dy = p[1] - drag.last[1]; drag.last = p; if (it.pts) it.pts.forEach(q => { q[0] += dx; q[1] += dy; }); else { it.p[0] += dx; it.p[1] += dy; if (it.p.length > 2) { it.p[2] += dx; it.p[3] += dy; } } draw(); return; }
    if (drag.it.t === 'pen') drag.it.pts.push(p); else { drag.it.p[2] = p[0]; drag.it.p[3] = p[1]; } draw();
  });
  view.addEventListener('pointerup', () => { if (drag && drag.it && drag.it.t !== 'pen') { const [a, b, c, d] = drag.it.p; if (Math.hypot(c - a, d - b) < 4) { S.items.pop(); S.hist.pop(); } } drag = null; draw(); });
  $('#peTools').onclick = e => { const b = e.target.closest('[data-tool]'); if (!b) return; S.tool = b.dataset.tool; el.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); view.style.cursor = S.tool === 'move' ? 'move' : 'crosshair'; if ($('#peCropRow')) $('#peCropRow').hidden = S.tool !== 'crop'; if (S.tool !== 'crop') S.crop = null; draw(); };
  $('#peUndo').onclick = () => { if (!S.hist.length) return; S.fut.push({ s: snap(), base: S.base }); restore(S.hist.pop()); };
  $('#peRedo').onclick = () => { if (!S.fut.length) return; S.hist.push({ s: snap(), base: S.base }); restore(S.fut.pop()); };
  $('#peDel').onclick = () => { if (S.sel < 0) return; push(); S.items.splice(S.sel, 1); S.sel = -1; draw(); };
  $('#peLayers').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { S.sel = +b.dataset.l; draw(); } };
  document.addEventListener('keydown', onKey);
  function onKey(e) { if (!S.base || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('#peRedo') : $('#peUndo')).click(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel >= 0) { e.preventDefault(); $('#peDel').click(); } }
  const syncSide = () => { if (!cfg.photo) return; el.querySelectorAll('[data-adj]').forEach(r => { r.value = S.adj[r.dataset.adj]; $('#peV' + r.dataset.adj).textContent = r.value; }); $('#peFx').value = S.fx; };
  if (cfg.photo) {
    el.querySelectorAll('[data-adj]').forEach(r => { r.addEventListener('pointerdown', push); r.oninput = () => { S.adj[r.dataset.adj] = +r.value; $('#peV' + r.dataset.adj).textContent = r.value; draw(); }; });
    $('#peFx').onchange = () => { push(); S.fx = $('#peFx').value; draw(); };
    $('#peReset').onclick = () => { push(); ADJ.forEach(([k, , d]) => S.adj[k] = d); S.fx = 'none'; syncSide(); draw(); };
    const xform = (fn, swap) => { push(); const b = S.base, o = cv(swap ? b.height : b.width, swap ? b.width : b.height), x = o.getContext('2d'); fn(x, b, o); S.base = o; const W = b.width, H = b.height; S.items.forEach(it => { const m = ([X, Y]) => fn.map ? fn.map(X, Y, W, H) : [X, Y]; if (it.pts) it.pts = it.pts.map(m); else { const a = m(it.p.slice(0, 2)); const c = it.p.length > 2 ? m(it.p.slice(2)) : []; it.p = [...a, ...c]; } }); draw(); };
    const ops = {
      rr: Object.assign((x, b, o) => { x.translate(o.width, 0); x.rotate(Math.PI / 2); x.drawImage(b, 0, 0); }, { map: (X, Y, W, H) => [H - Y, X] }),
      rl: Object.assign((x, b, o) => { x.translate(0, o.height); x.rotate(-Math.PI / 2); x.drawImage(b, 0, 0); }, { map: (X, Y, W) => [Y, W - X] }),
      fh: Object.assign((x, b) => { x.translate(b.width, 0); x.scale(-1, 1); x.drawImage(b, 0, 0); }, { map: (X, Y, W) => [W - X, Y] }),
      fv: Object.assign((x, b) => { x.translate(0, b.height); x.scale(1, -1); x.drawImage(b, 0, 0); }, { map: (X, Y, W, H) => [X, H - Y] }),
    };
    el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (S.base) xform(ops[b.dataset.x], /r[lr]/.test(b.dataset.x)); });
    $('#peCropGo').onclick = () => {
      if (!S.crop) return; const [a, b, c, d] = S.crop, X = Math.max(0, Math.round(Math.min(a, c))), Y = Math.max(0, Math.round(Math.min(b, d))), W = Math.min(S.base.width - X, Math.round(Math.abs(c - a))), H = Math.min(S.base.height - Y, Math.round(Math.abs(d - b)));
      if (W < 4 || H < 4) return; push(); const o = cv(W, H); o.getContext('2d').drawImage(S.base, X, Y, W, H, 0, 0, W, H); S.base = o;
      S.items.forEach(it => { if (it.pts) it.pts.forEach(q => { q[0] -= X; q[1] -= Y; }); else { it.p[0] -= X; it.p[1] -= Y; if (it.p.length > 2) { it.p[2] -= X; it.p[3] -= Y; } } }); S.crop = null; draw();
    };
  }
  el.querySelectorAll('[data-opt]').forEach(f => f.addEventListener('input', draw));
  $('#peSave').onclick = async () => {
    if (!S.base) return; const out = composite(), fmt = $('#peFmt').value;
    const blob = await I.encode(fmt === 'jpg' ? I.flatten(out) : out, fmt, { q: 92 }); U.download(I.stem(S.name) + (cfg.suffix || '-edited') + '.' + fmt, blob);
    $('#peN').textContent = `Saved ${out.width}×${out.height} ${fmt.toUpperCase()} · ${U.fmtBytes(blob.size)}`;
  };
  I.drop($('#peIn'), { onFiles: async fs => { const got = await I.loadAll(fs.slice(0, 1), m => { $('#peN').textContent = m; }); if (!got.length) return; S.base = copy(got[0].canvas); S.name = got[0].name; S.items = []; S.hist = []; S.fut = []; $('#peIn .drop').firstChild.textContent = `${got[0].name} · ${S.base.width}×${S.base.height} (click to change)`; $('#peUI').hidden = false; el.querySelector(`[data-tool="${cfg.photo ? 'pen' : 'arrow'}"]`).click(); } });
  return { S, draw, composite, $, cleanup: () => document.removeEventListener('keydown', onKey) };
}
T({ name: 'Photo Editor', desc: 'Crop, rotate, adjust, filter and annotate photos with undo and layers', icon: 'image', pop: 1, tags: ['IMAGE', 'EDITOR'],
  render(el) { const ed = annotEditor(el, { photo: true, crop: true, suffix: '-edited' }); return ed.cleanup; } });

T({ name: 'Screenshot Studio', desc: 'Annotate screenshots with arrows, boxes, text and blur, then frame them on a background', icon: 'image', pop: 3, tags: ['IMAGE', 'EDITOR'],
  render(el) {
    const side = `<div class="lbl2">FRAME</div>
      <label class="pe-rng"><span>Background</span><select class="inp" data-opt="bgk">${BGS.map(([k, l]) => `<option value="${k}" ${k === 'grape' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="pe-rng"><span>Solid colour</span><input type="color" data-opt="bg" value="#eef0f5"></label>
      <label class="pe-rng"><span>Padding %</span><input type="range" data-opt="pad" min="0" max="25" value="7"></label>
      <label class="pe-rng"><span>Corner radius</span><input type="range" data-opt="r" min="0" max="40" value="12"></label>
      <label class="pe-rng"><span>Window</span><select class="inp" data-opt="frame"><option value="mac">macOS light</option><option value="macd">macOS dark</option><option value="none">None</option></select></label>
      <label class="check"><input type="checkbox" data-opt="shadow" checked>Shadow</label>
      <div class="note">Preview of the framed result:</div><div class="imbox" id="ssPrev" style="max-height:220px"></div>`;
    const frame = (c, v) => {
      const s = Math.max(1, c.width / 1200), bar = v.frame === 'none' ? 0 : Math.round(30 * s), p = Math.round(Math.max(c.width, c.height) * v.pad / 100), W = c.width + p * 2, H = c.height + bar + p * 2, [o, x] = stage(W, H, v), r = v.r * s;
      x.save(); shadowOn(x, s, v); roundRect(x, p, p, c.width, c.height + bar, r); x.fillStyle = v.frame === 'macd' ? '#1f1f24' : '#fff'; x.fill(); x.restore();
      x.save(); roundRect(x, p, p, c.width, c.height + bar, r); x.clip();
      if (bar) { x.fillStyle = v.frame === 'macd' ? '#2b2b31' : '#ececf0'; x.fillRect(p, p, c.width, bar); ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(p + bar * 0.6 + i * bar * 0.65, p + bar / 2, bar * 0.2, 0, 7); x.fill(); }); }
      x.drawImage(c, p, p + bar); x.restore(); return o;
    };
    let t = null;
    const ed = annotEditor(el, { sideHTML: side, frame, suffix: '-studio', onDraw: () => { clearTimeout(t); t = setTimeout(() => { const o = ed.composite(); o.style.cssText = 'max-width:100%;max-height:210px'; el.querySelector('#ssPrev').replaceChildren(o); }, 250); } });
    return () => { clearTimeout(t); ed.cleanup(); };
  } });

/* ---------------- viewer ---------------- */
T({ name: 'Image Viewer', desc: 'Zoom, pan, rotate and flip through images with the keyboard', icon: 'image', pop: 35,
  render(el) {
    el.innerHTML = `<div id="ivIn"></div><div id="ivUI" hidden><div class="row" style="margin:12px 0"><button class="btn sm" id="ivPrev">◀ Prev</button><button class="btn sm" id="ivNext">Next ▶</button><button class="btn sm" id="ivFit">Fit</button><button class="btn sm" id="iv100">100%</button><button class="btn sm" id="ivZi">＋</button><button class="btn sm" id="ivZo">－</button><button class="btn sm" id="ivRot">⟳ Rotate</button><button class="btn sm" id="ivFlip">⇋ Flip</button><button class="btn sm" id="ivBg">Background</button><button class="btn sm" id="ivFs">Full screen</button><span class="note" id="ivN" style="margin:0"></span></div>
      <div class="iv-stage" id="ivSt"><canvas id="ivCv"></canvas></div><div class="note">Keys: ← → next/previous · + − zoom · 0 fit · 1 actual size · R rotate · F flip · drag to pan · scroll to zoom</div><div class="iv-strip" id="ivStrip"></div></div>`;
    const $ = s => el.querySelector(s), st = $('#ivSt'), c = $('#ivCv'), x = c.getContext('2d'); let items = [], i = 0, z = 1, ox = 0, oy = 0, rot = 0, flip = false, bgI = 0, drag = null;
    const BG = ['var(--surface-2)', '#000', '#fff', 'repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0/20px 20px'];
    const img = () => items[i].canvas;
    const fit = () => { const w = st.clientWidth, h = st.clientHeight, [iw, ih] = rot % 180 ? [img().height, img().width] : [img().width, img().height]; z = Math.min(w / iw, h / ih, 1); ox = oy = 0; draw(); };
    const draw = () => { if (!items.length) return; const w = st.clientWidth, h = st.clientHeight, dpr = window.devicePixelRatio || 1; c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px'; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = z < 3; x.translate(w / 2 + ox, h / 2 + oy); x.rotate(rot * Math.PI / 180); x.scale(flip ? -z : z, z); x.drawImage(img(), -img().width / 2, -img().height / 2); $('#ivN').textContent = `${i + 1} / ${items.length} · ${items[i].name} · ${img().width}×${img().height} · ${Math.round(z * 100)}%`; el.querySelectorAll('#ivStrip button').forEach((b, k) => b.classList.toggle('on', k === i)); };
    const go = d => { if (!items.length) return; i = (i + d + items.length) % items.length; rot = 0; flip = false; fit(); };
    const zoom = (f, cx = 0, cy = 0) => { const nz = clamp(z * f, 0.02, 40); ox = cx - (cx - ox) * nz / z; oy = cy - (cy - oy) * nz / z; z = nz; draw(); };
    I.drop($('#ivIn'), { multiple: true, onFiles: async fs => { items = await I.loadAll(fs, m => {}); if (!items.length) return; i = 0; $('#ivUI').hidden = false; $('#ivIn .drop').firstChild.textContent = `${items.length} image${items.length > 1 ? 's' : ''} (click to change)`; $('#ivStrip').innerHTML = items.map((it, k) => `<button data-k="${k}" title="${U.esc(it.name)}"></button>`).join(''); el.querySelectorAll('#ivStrip button').forEach((b, k) => { const t = cv(80, 60), tx = t.getContext('2d'); coverDraw(tx, items[k].canvas, 0, 0, 80, 60, 'contain'); b.appendChild(t); }); requestAnimationFrame(fit); } });
    $('#ivStrip').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { i = +b.dataset.k; rot = 0; flip = false; fit(); } };
    $('#ivPrev').onclick = () => go(-1); $('#ivNext').onclick = () => go(1); $('#ivFit').onclick = fit; $('#iv100').onclick = () => { z = 1; ox = oy = 0; draw(); };
    $('#ivZi').onclick = () => zoom(1.25); $('#ivZo').onclick = () => zoom(0.8); $('#ivRot').onclick = () => { rot = (rot + 90) % 360; fit(); }; $('#ivFlip').onclick = () => { flip = !flip; draw(); };
    $('#ivBg').onclick = () => { bgI = (bgI + 1) % BG.length; st.style.background = BG[bgI]; }; $('#ivFs').onclick = () => { st.requestFullscreen?.().then(() => setTimeout(fit, 100)); };
    st.addEventListener('wheel', e => { if (!items.length) return; e.preventDefault(); const r = st.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 0.87, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }, { passive: false });
    st.addEventListener('pointerdown', e => { drag = [e.clientX - ox, e.clientY - oy]; st.setPointerCapture(e.pointerId); });
    st.addEventListener('pointermove', e => { if (drag) { ox = e.clientX - drag[0]; oy = e.clientY - drag[1]; draw(); } });
    st.addEventListener('pointerup', () => drag = null);
    const key = e => { if (!items.length || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; const k = e.key; if (k === 'ArrowRight') go(1); else if (k === 'ArrowLeft') go(-1); else if (k === '+' || k === '=') zoom(1.25); else if (k === '-') zoom(0.8); else if (k === '0') fit(); else if (k === '1') { z = 1; ox = oy = 0; draw(); } else if (k.toLowerCase() === 'r') $('#ivRot').click(); else if (k.toLowerCase() === 'f') $('#ivFlip').click(); else return; e.preventDefault(); };
    document.addEventListener('keydown', key); const ro = new ResizeObserver(() => items.length && draw()); ro.observe(st);
    return () => { document.removeEventListener('keydown', key); ro.disconnect(); };
  } });

/* ---------------- contact sheet ---------------- */
T({ name: 'Contact Sheet', desc: 'Lay out many images in a captioned grid on one page', icon: 'grid', pop: 38,
  render(el) {
    el.innerHTML = `<div id="csIn"></div><div class="opts" style="margin-top:14px" id="csO">
      <label class="field"><span>COLUMNS</span><input class="inp" type="number" id="csC" value="4" min="1" max="12" style="width:70px"></label>
      <label class="field"><span>TILE WIDTH (PX)</span><input class="inp" type="number" id="csW" value="300" min="60" max="1200" style="width:90px"></label>
      <label class="field"><span>TILE SHAPE</span><select class="inp" id="csR"><option value="0">Keep each image's shape</option><option value="1">Square</option><option value="0.75">4:3</option><option value="1.5">2:3 portrait</option></select></label>
      <label class="field"><span>GAP</span><input class="inp" type="number" id="csG" value="16" min="0" max="100" style="width:70px"></label>
      <label class="field"><span>BACKGROUND</span><input type="color" id="csB" value="#ffffff"></label>
      <label class="field wide"><span>TITLE (OPTIONAL)</span><input class="inp" id="csT" placeholder="e.g. Trip to Goa, March 2026"></label>
      <label class="check"><input type="checkbox" id="csN" checked>Captions (file names)</label><label class="check"><input type="checkbox" id="csI">Number tiles</label>
      <label class="field"><span>SAVE AS</span><select class="inp" id="csF"><option value="jpg">JPG</option><option value="png">PNG</option></select></label></div>
      <div class="row" style="margin:12px 0"><button class="btn primary" id="csGo" disabled>Download sheet</button><span class="note" id="csNo" style="margin:0"></span></div><div class="imbox" id="csP"></div>`;
    const $ = s => el.querySelector(s); let items = [], out = null, t = null;
    const build = () => {
      if (!items.length) return; const cols = clamp(+$('#csC').value || 4, 1, 12), tw = clamp(+$('#csW').value || 300, 60, 1200), gap = clamp(+$('#csG').value || 0, 0, 100), ratio = +$('#csR').value, cap = $('#csN').checked, num = $('#csI').checked, title = $('#csT').value.trim();
      const fs = Math.max(11, tw / 18), capH = cap || num ? fs * 1.8 : 0, titleH = title ? fs * 3 : 0;
      const th = it => ratio ? tw * ratio : tw * it.canvas.height / it.canvas.width;
      const rows = []; for (let k = 0; k < items.length; k += cols) rows.push(items.slice(k, k + cols));
      const rowH = rows.map(r => Math.max(...r.map(th)) + capH), W = cols * tw + (cols + 1) * gap, H = titleH + rowH.reduce((a, b) => a + b, 0) + (rows.length + 1) * gap;
      if (W * H > 60e6) { $('#csNo').textContent = 'That sheet would be too large; use a smaller tile width or more columns.'; return; }
      out = cv(W, H); const x = out.getContext('2d'); x.fillStyle = $('#csB').value; x.fillRect(0, 0, W, H);
      const dark = (() => { const [r, g, b] = hexToRgb($('#csB').value); return 0.299 * r + 0.587 * g + 0.114 * b < 128; })();
      x.fillStyle = dark ? '#eee' : '#222'; x.textBaseline = 'middle';
      if (title) { x.font = `800 ${fs * 1.6}px Inter, Arial, sans-serif`; x.textAlign = 'center'; x.fillText(title, W / 2, gap + titleH / 2); }
      let y = gap + titleH, n = 0;
      rows.forEach((r, ri) => { r.forEach((it, ci) => { const X = gap + ci * (tw + gap), h = th(it); if (ratio) { x.save(); x.beginPath(); x.rect(X, y, tw, h); x.clip(); coverDraw(x, it.canvas, X, y, tw, h, 'cover'); x.restore(); } else x.drawImage(it.canvas, X, y, tw, h); n++;
        if (cap || num) { x.font = `500 ${fs}px Inter, Arial, sans-serif`; x.textAlign = 'center'; let s = (num ? n + '. ' : '') + (cap ? it.name : ''); while (x.measureText(s).width > tw && s.length > 4) s = s.slice(0, -2); x.fillText(s, X + tw / 2, y + rowH[ri] - capH / 2); } });
        y += rowH[ri] + gap; });
      out.style.cssText = 'max-width:100%'; $('#csP').replaceChildren(out); $('#csGo').disabled = false; $('#csNo').textContent = `${items.length} images · ${W}×${H} px`;
    };
    I.drop($('#csIn'), { multiple: true, onFiles: async fs => { const got = await I.loadAll(fs, m => $('#csNo').textContent = m); items.push(...got); $('#csIn .drop').firstChild.textContent = `${items.length} images (click to add more)`; build(); } });
    $('#csO').addEventListener('input', () => { clearTimeout(t); t = setTimeout(build, 200); });
    $('#csGo').onclick = async () => { const f = $('#csF').value; U.download('contact-sheet.' + f, await I.encode(out, f, { q: 90 })); };
    return () => clearTimeout(t);
  } });

/* ---------------- wallpaper / background generator ---------------- */
T({ name: 'Background Generator', desc: 'Wallpapers and backgrounds: mesh, gradients, blobs, waves, dots and noise at any size', icon: 'palette', pop: 28, tags: ['IMAGE', 'DESIGN'],
  render(el) {
    const SZ = [['1920x1080', 'Desktop 1920×1080'], ['2560x1440', 'QHD 2560×1440'], ['3840x2160', '4K 3840×2160'], ['1170x2532', 'Phone 1170×2532'], ['1080x1920', 'Story 1080×1920'], ['1080x1080', 'Square 1080'], ['1500x500', 'X header 1500×500'], ['1584x396', 'LinkedIn banner'], ['custom', 'Custom…']];
    el.innerHTML = `<div class="opts">
      <label class="field"><span>SIZE</span><select class="inp" id="bgS">${SZ.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      <label class="field" id="bgCW" hidden><span>W × H</span><span class="row" style="gap:4px"><input class="inp" type="number" id="bgW" value="1600" style="width:80px">×<input class="inp" type="number" id="bgH" value="900" style="width:80px"></span></label>
      <label class="field"><span>STYLE</span><select class="inp" id="bgY"><option value="mesh">Mesh blur</option><option value="linear">Linear gradient</option><option value="radial">Radial glow</option><option value="blobs">Blobs</option><option value="waves">Layered waves</option><option value="dots">Dot grid</option><option value="grid">Line grid</option><option value="stripes">Stripes</option><option value="noise">Noise grain</option><option value="aurora">Aurora</option></select></label>
      <label class="field"><span>COLOURS</span><span class="row" style="gap:4px"><input type="color" id="bgC1" value="#6a5cff"><input type="color" id="bgC2" value="#ff6fb5"><input type="color" id="bgC3" value="#ffd36e"><input type="color" id="bgC4" value="#0f1020"></span></label>
      <label class="field"><span>GRAIN</span><input type="range" id="bgG" min="0" max="60" value="12"></label>
      <label class="field"><span>SAVE AS</span><select class="inp" id="bgF"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WebP</option></select></label></div>
      <div class="row" style="margin:12px 0"><button class="btn" id="bgR">🎲 Shuffle</button><button class="btn" id="bgP">Random colours</button><button class="btn primary" id="bgD">Download</button><span class="note" id="bgN" style="margin:0"></span></div><div class="imbox" id="bgV"></div>`;
    const $ = s => el.querySelector(s); let seed = 1, out = null, t = null;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const size = () => { const v = $('#bgS').value; $('#bgCW').hidden = v !== 'custom'; return v === 'custom' ? [clamp(+$('#bgW').value || 1600, 16, 8000), clamp(+$('#bgH').value || 900, 16, 8000)] : v.split('x').map(Number); };
    const gen = (W, H, s0) => {
      seed = s0; const o = cv(W, H), x = o.getContext('2d'), C = ['#bgC1', '#bgC2', '#bgC3', '#bgC4'].map(k => $(k).value), st = $('#bgY').value, m = Math.max(W, H);
      x.fillStyle = C[3]; x.fillRect(0, 0, W, H);
      if (st === 'mesh' || st === 'aurora') { for (let k = 0; k < (st === 'mesh' ? 7 : 5); k++) { const cx = rnd() * W, cy = st === 'aurora' ? H * (0.2 + rnd() * 0.4) : rnd() * H, r = m * (0.3 + rnd() * 0.45), g = x.createRadialGradient(cx, cy, 0, cx, cy, r), col = C[k % 3]; g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.globalAlpha = 0.85; x.fillStyle = g; if (st === 'aurora') { x.save(); x.translate(cx, cy); x.scale(2.2, 0.45); x.translate(-cx, -cy); x.fillRect(0, 0, W * 2, H * 2); x.restore(); } else x.fillRect(0, 0, W, H); } x.globalAlpha = 1; }
      else if (st === 'linear') { const a = rnd() * Math.PI * 2, g = x.createLinearGradient(W / 2 - Math.cos(a) * m / 2, H / 2 - Math.sin(a) * m / 2, W / 2 + Math.cos(a) * m / 2, H / 2 + Math.sin(a) * m / 2); g.addColorStop(0, C[0]); g.addColorStop(0.5, C[1]); g.addColorStop(1, C[2]); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      else if (st === 'radial') { const g = x.createRadialGradient(W * (0.3 + rnd() * 0.4), H * (0.3 + rnd() * 0.4), 0, W / 2, H / 2, m * 0.8); g.addColorStop(0, C[0]); g.addColorStop(0.45, C[1]); g.addColorStop(1, C[3]); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      else if (st === 'blobs') { for (let k = 0; k < 6; k++) { const cx = rnd() * W, cy = rnd() * H, r = m * (0.12 + rnd() * 0.22), n = 8; x.fillStyle = C[k % 3]; x.globalAlpha = 0.9; x.beginPath(); const pts = Array.from({ length: n }, (_, j) => { const a = j / n * Math.PI * 2, rr = r * (0.7 + rnd() * 0.5); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }); pts.forEach((p, j) => { const q = pts[(j + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!j) x.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2); x.quadraticCurveTo(p[0], p[1], mx, my); }); x.fill(); } x.globalAlpha = 1; blurCanvas(o, m / 60); }
      else if (st === 'waves') { for (let k = 0; k < 5; k++) { const base = H * (0.35 + k * 0.14), amp = H * (0.04 + rnd() * 0.06), fr = 1 + rnd() * 2, ph = rnd() * 7; x.fillStyle = C[k % 3]; x.globalAlpha = 0.55 + k * 0.1; x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += W / 100) x.lineTo(X, base + Math.sin(X / W * Math.PI * 2 * fr + ph) * amp); x.lineTo(W, H); x.fill(); } x.globalAlpha = 1; }
      else if (st === 'dots' || st === 'grid' || st === 'stripes') { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, C[3]); g.addColorStop(1, C[0]); x.fillStyle = g; x.fillRect(0, 0, W, H); const sp = m / (24 + rnd() * 30); x.fillStyle = x.strokeStyle = C[2]; x.globalAlpha = 0.5; x.lineWidth = Math.max(1, sp / 16);
        if (st === 'dots') { for (let yy = sp / 2; yy < H; yy += sp) for (let xx = sp / 2; xx < W; xx += sp) { x.beginPath(); x.arc(xx, yy, sp / 9, 0, 7); x.fill(); } }
        else if (st === 'grid') { x.beginPath(); for (let xx = 0; xx < W; xx += sp) { x.moveTo(xx, 0); x.lineTo(xx, H); } for (let yy = 0; yy < H; yy += sp) { x.moveTo(0, yy); x.lineTo(W, yy); } x.stroke(); }
        else { x.save(); x.translate(W / 2, H / 2); x.rotate(-Math.PI / 4); for (let k = -m; k < m; k += sp) x.fillRect(k, -m, sp / 2.5, m * 2); x.restore(); } x.globalAlpha = 1; }
      else if (st === 'noise') { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); FX.grain(o, 50, s0); }
      const gr = +$('#bgG').value; if (gr) FX.grain(o, gr, s0 + 3);
      return o;
    };
    const render = () => { const [W, H] = size(), sc = Math.min(1, 900 / Math.max(W, H)), p = gen(Math.round(W * sc), Math.round(H * sc), seed0); p.style.cssText = 'max-width:100%;max-height:420px'; $('#bgV').replaceChildren(p); $('#bgN').textContent = `${W}×${H} px`; };
    let seed0 = 12345;
    el.querySelector('.opts').addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 120); });
    $('#bgR').onclick = () => { seed0 = (Math.random() * 1e9) | 0; render(); };
    $('#bgP').onclick = () => { const h = Math.random() * 360; ['#bgC1', '#bgC2', '#bgC3'].forEach((k, i) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = `hsl(${(h + i * (60 + Math.random() * 60)) % 360} ${65 + Math.random() * 30}% ${55 + Math.random() * 15}%)`; $(k).value = c.fillStyle; }); render(); };
    $('#bgD').onclick = async () => { const [W, H] = size(); $('#bgN').textContent = 'Rendering…'; await new Promise(r => setTimeout(r, 30)); out = gen(W, H, seed0); const f = $('#bgF').value; U.download(`background-${W}x${H}.${f}`, await I.encode(out, f, { q: 92 })); $('#bgN').textContent = `Saved ${W}×${H}`; };
    render(); return () => clearTimeout(t);
  } });

/* ---------------- GIF frame extractor (own GIF decoder) ---------------- */
function decodeGif(u8) {
  const td = new TextDecoder(); if (td.decode(u8.subarray(0, 3)) !== 'GIF') throw new Error('This is not a GIF file');
  let p = 6; const W = u8[p] | u8[p + 1] << 8, H = u8[p + 2] | u8[p + 3] << 8, f = u8[p + 4], bgI = u8[p + 5]; p += 7;
  let gct = null; if (f & 0x80) { const n = 2 << (f & 7); gct = u8.subarray(p, p + n * 3); p += n * 3; }
  const frames = [], canvasData = new Uint8ClampedArray(W * H * 4); let gce = { delay: 10, disp: 0, ti: -1 }, prevSnap = null;
  const sub = () => { const parts = []; let len = 0; while (p < u8.length) { const n = u8[p++]; if (!n) break; parts.push(u8.subarray(p, p + n)); len += n; p += n; } const o = new Uint8Array(len); let k = 0; parts.forEach(s => { o.set(s, k); k += s.length; }); return o; };
  while (p < u8.length) {
    const b = u8[p++];
    if (b === 0x3B) break;
    if (b === 0x21) { const lab = u8[p++]; if (lab === 0xF9) { const blk = sub(); gce = { disp: (blk[0] >> 2) & 7, delay: (blk[1] | blk[2] << 8) || 10, ti: blk[0] & 1 ? blk[3] : -1 }; } else sub(); continue; }
    if (b !== 0x2C) throw new Error('Damaged GIF (unexpected block)');
    const fx = u8[p] | u8[p + 1] << 8, fy = u8[p + 2] | u8[p + 3] << 8, fw = u8[p + 4] | u8[p + 5] << 8, fh = u8[p + 6] | u8[p + 7] << 8, ff = u8[p + 8]; p += 9;
    let ct = gct; if (ff & 0x80) { const n = 2 << (ff & 7); ct = u8.subarray(p, p + n * 3); p += n * 3; }
    const interlaced = ff & 0x40, minCode = u8[p++], data = sub();
    // LZW decode
    const npix = fw * fh, idx = new Uint8Array(npix); let clear = 1 << minCode, eoi = clear + 1, size = minCode + 1, mask = (1 << size) - 1, next = clear + 2, old = -1, op = 0, bits = 0, cur = 0, dp = 0;
    const pre = new Int16Array(4096), suf = new Uint8Array(4096), stk = new Uint8Array(4097); for (let i = 0; i < clear; i++) suf[i] = i;
    let first = 0;
    while (op < npix) {
      while (bits < size && dp < data.length) { cur |= data[dp++] << bits; bits += 8; } if (bits < size) break;
      const code = cur & mask; cur >>>= size; bits -= size;
      if (code === clear) { size = minCode + 1; mask = (1 << size) - 1; next = clear + 2; old = -1; continue; }
      if (code === eoi) break;
      if (old === -1) { idx[op++] = suf[code]; old = first = code; continue; }
      let c = code, sp = 0; if (code >= next) { stk[sp++] = first; c = old; }
      while (c >= clear) { stk[sp++] = suf[c]; c = pre[c]; } first = suf[c]; stk[sp++] = first;
      while (sp && op < npix) idx[op++] = stk[--sp];
      if (next < 4096) { pre[next] = old; suf[next] = first; next++; if (next > mask && size < 12) { size++; mask = (1 << size) - 1; } }
      old = code;
    }
    if (gce.disp === 3) prevSnap = canvasData.slice();
    const rowOf = r => { if (!interlaced) return r; const p1 = Math.ceil(fh / 8), p2 = Math.ceil((fh - 4) / 8), p3 = Math.ceil((fh - 2) / 4); return r < p1 ? r * 8 : r < p1 + p2 ? (r - p1) * 8 + 4 : r < p1 + p2 + p3 ? (r - p1 - p2) * 4 + 2 : (r - p1 - p2 - p3) * 2 + 1; };
    for (let r = 0; r < fh; r++) { const yy = fy + rowOf(r); if (yy >= H) continue; for (let c2 = 0; c2 < fw; c2++) { const xx = fx + c2; if (xx >= W) continue; const ci = idx[r * fw + c2]; if (ci === gce.ti || !ct) continue; const k = (yy * W + xx) * 4; canvasData[k] = ct[ci * 3]; canvasData[k + 1] = ct[ci * 3 + 1]; canvasData[k + 2] = ct[ci * 3 + 2]; canvasData[k + 3] = 255; } }
    frames.push({ data: canvasData.slice(), delay: gce.delay * 10 });
    if (gce.disp === 2) { for (let r = fy; r < Math.min(H, fy + fh); r++) canvasData.fill(0, (r * W + fx) * 4, (r * W + Math.min(W, fx + fw)) * 4); }
    else if (gce.disp === 3 && prevSnap) canvasData.set(prevSnap);
    gce = { delay: 10, disp: 0, ti: -1 };
  }
  return { width: W, height: H, frames };
}
TB.img.decodeGif = decodeGif;
T({ name: 'GIF Frame Extractor', desc: 'Split an animated GIF into individual PNG frames, with timings', icon: 'image', pop: 32,
  render(el) {
    el.innerHTML = `<div id="gfIn"></div><div class="row" style="margin:12px 0"><button class="btn primary" id="gfZ" disabled>Download all frames (.zip)</button><label class="check"><input type="checkbox" id="gfE">Only every</label><input class="inp" type="number" id="gfN" value="2" min="2" style="width:60px"><span class="note" style="margin:0">th frame</span><span class="note" id="gfNo" style="margin:0"></span></div><div class="gf-grid" id="gfG"></div>`;
    const $ = s => el.querySelector(s); let G = null, name = 'gif';
    const frameCanvas = f => { const c = cv(G.width, G.height); c.getContext('2d').putImageData(new ImageData(f.data, G.width, G.height), 0, 0); return c; };
    TB.pdf.dropZone($('#gfIn'), { accept: 'image/gif,.gif', label: 'Drop an animated GIF here or click to choose', onFiles: async fs => {
      try { $('#gfNo').textContent = 'Decoding…'; name = I.stem(fs[0].name); G = decodeGif(await U.readFile(fs[0], 'buffer'));
        const total = G.frames.reduce((a, f) => a + f.delay, 0);
        $('#gfNo').textContent = `${G.frames.length} frames · ${G.width}×${G.height} · ${(total / 1000).toFixed(2)} s`; $('#gfZ').disabled = false; $('#gfIn .drop').firstChild.textContent = fs[0].name + ' (click to change)';
        $('#gfG').innerHTML = ''; G.frames.slice(0, 300).forEach((f, i) => { const fig = document.createElement('figure'), c = frameCanvas(f); c.title = 'Click to download this frame'; fig.appendChild(c); fig.insertAdjacentHTML('beforeend', `<figcaption>#${i + 1} · ${f.delay} ms</figcaption>`); c.onclick = async () => U.download(`${name}-frame-${String(i + 1).padStart(3, '0')}.png`, await I.encode(c, 'png')); $('#gfG').appendChild(fig); });
        if (G.frames.length > 300) $('#gfG').insertAdjacentHTML('beforeend', `<div class="note">Showing the first 300 frames; the ZIP has all ${G.frames.length}.</div>`);
      } catch (e) { $('#gfNo').textContent = e.message; $('#gfZ').disabled = true; }
    } });
    $('#gfZ').onclick = async () => { const every = $('#gfE').checked ? Math.max(2, +$('#gfN').value | 0) : 1, files = []; for (let i = 0; i < G.frames.length; i += every) { $('#gfNo').textContent = `Saving frame ${i + 1}…`; files.push({ name: `${name}-frame-${String(i + 1).padStart(3, '0')}.png`, data: new Uint8Array(await (await I.encode(frameCanvas(G.frames[i]), 'png')).arrayBuffer()) }); } U.download(name + '-frames.zip', U.zip(files)); $('#gfNo').textContent = `Saved ${files.length} frames`; };
  } });

/* ---------------- webcam photo ---------------- */
T({ name: 'Webcam Photo', desc: 'Take photos with your camera, with a countdown, mirror and burst', icon: 'image', pop: 36, tags: ['IMAGE', 'CAMERA'],
  render(el) {
    el.innerHTML = `<div class="opts"><label class="field"><span>CAMERA</span><select class="inp" id="wpD"><option value="">Default camera</option></select></label>
      <label class="field"><span>COUNTDOWN</span><select class="inp" id="wpT"><option value="0">None</option><option value="3" selected>3 s</option><option value="5">5 s</option><option value="10">10 s</option></select></label>
      <label class="field"><span>SHOTS</span><select class="inp" id="wpB"><option value="1">1</option><option value="3">3 (burst)</option><option value="5">5 (burst)</option></select></label>
      <label class="field"><span>LOOK</span><select class="inp" id="wpL">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p[0]}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="wpM" checked>Mirror</label><button class="btn primary" id="wpGo">Start camera</button><button class="btn" id="wpSnap" disabled>📸 Take photo</button></div>
      <div class="wp-stage"><video id="wpV" playsinline muted></video><div class="wp-count" id="wpC"></div><div class="wp-flash" id="wpF"></div></div><div class="note" id="wpN">Photos stay on your device. Your browser will ask for camera permission.</div>
      <div class="row" style="margin:8px 0"><button class="btn" id="wpZ" hidden>Download all (.zip)</button></div><div class="gf-grid" id="wpG"></div>`;
    const $ = s => el.querySelector(s), v = $('#wpV'); let stream = null, shots = [], busy = false;
    const stop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; };
    const start = async () => {
      stop(); try { const id = $('#wpD').value; stream = await navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id }, width: { ideal: 1920 } } : { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); v.srcObject = stream; await v.play(); $('#wpSnap').disabled = false; $('#wpGo').textContent = 'Restart camera';
        const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); const cur = $('#wpD').value; $('#wpD').innerHTML = '<option value="">Default camera</option>' + devs.map((d, i) => `<option value="${d.deviceId}">${U.esc(d.label || 'Camera ' + (i + 1))}</option>`).join(''); $('#wpD').value = cur;
        $('#wpN').textContent = `Camera on · ${v.videoWidth}×${v.videoHeight}`; }
      catch (e) { $('#wpN').textContent = e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow it in your browser’s address bar and try again.' : 'Could not start the camera: ' + e.message; }
    };
    const grab = () => { const c = cv(v.videoWidth, v.videoHeight), x = c.getContext('2d'); if ($('#wpM').checked) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0); return applyPreset(c, $('#wpL').value); };
    const add = c => { const i = shots.push(c); const fig = document.createElement('figure'), t = cv(240, 240 * c.height / c.width); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); fig.appendChild(t); fig.insertAdjacentHTML('beforeend', `<figcaption>Photo ${i} · <a href="#" data-d="${i - 1}">Download</a></figcaption>`); $('#wpG').prepend(fig); $('#wpZ').hidden = shots.length < 2; };
    $('#wpGo').onclick = start; $('#wpD').onchange = () => stream && start();
    $('#wpM').onchange = () => v.style.transform = $('#wpM').checked ? 'scaleX(-1)' : ''; v.style.transform = 'scaleX(-1)';
    $('#wpL').onchange = () => { const p = PRESETS[$('#wpL').value]; v.style.filter = p ? p[1] : 'none'; };
    $('#wpSnap').onclick = async () => { if (busy || !stream) return; busy = true; const n = +$('#wpB').value; for (let k = +$('#wpT').value; k > 0; k--) { $('#wpC').textContent = k; await new Promise(r => setTimeout(r, 1000)); } $('#wpC').textContent = ''; for (let s = 0; s < n; s++) { $('#wpF').classList.remove('on'); void $('#wpF').offsetWidth; $('#wpF').classList.add('on'); add(grab()); if (s < n - 1) await new Promise(r => setTimeout(r, 450)); } busy = false; };
    $('#wpG').onclick = async e => { const a = e.target.closest('[data-d]'); if (!a) return; e.preventDefault(); U.download(`photo-${+a.dataset.d + 1}.jpg`, await I.encode(I.flatten(shots[+a.dataset.d]), 'jpg', { q: 92 })); };
    $('#wpZ').onclick = async () => { const files = []; for (let i = 0; i < shots.length; i++) files.push({ name: `photo-${i + 1}.jpg`, data: new Uint8Array(await (await I.encode(I.flatten(shots[i]), 'jpg', { q: 92 })).arrayBuffer()) }); U.download('webcam-photos.zip', U.zip(files)); };
    return stop;
  } });
})();
