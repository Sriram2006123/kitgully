/* New high-value Image, Video, Audio & Social tools: HEIC/HEIF Converter, AVIF Converter, Image Upscaler, Video Compressor, Audio Noise Remover, Subtitle Generator, YouTube Transcript Extractor. */
'use strict';
(function () {
const stem = n => (n || 'file').replace(/\.[^.]+$/, '');

/* HEIC/HEIF decoding (100% local). heic2any needs eval, which the site's security policy blocks, so it runs in
   a sandboxed frame (sandbox/heic/) and the photo is passed to it by postMessage. Returns a heic2any-like function. */
const HEIC_SBX = new URL('../sandbox/heic/', document.currentScript.src).href;
let heicP;
function loadHeic2Any() {
  return heicP = heicP || new Promise((res, rej) => {
    const fr = document.createElement('iframe');
    fr.setAttribute('sandbox', 'allow-scripts'); fr.hidden = true; fr.title = 'HEIC decoder';
    const jobs = new Map(); let n = 0;
    const fail = msg => { heicP = null; removeEventListener('message', on); fr.remove(); rej(new Error(msg)); };
    const timer = setTimeout(() => fail('Could not load HEIC decoder library. Check your internet connection.'), 30000);
    function on(e) {
      if (e.source !== fr.contentWindow || !e.data) return;
      if (e.data.__kgReady) {
        clearTimeout(timer);
        if (!e.data.heic) return fail('Could not load HEIC decoder library. Check your internet connection.');
        res(opts => new Promise((ok, no) => { const id = ++n; jobs.set(id, { ok, no }); fr.contentWindow.postMessage({ __kgHeic: 1, id, blob: opts.blob, toType: opts.toType, quality: opts.quality }, '*'); }));
      } else if (e.data.__kgHeicDone && jobs.has(e.data.id)) {
        const j = jobs.get(e.data.id); jobs.delete(e.data.id);
        e.data.error ? j.no(new Error(e.data.error)) : j.ok(e.data.blob);
      }
    }
    addEventListener('message', on);
    fr.src = HEIC_SBX; document.body.appendChild(fr);
  });
}

/* ---------- 7. HEIC / HEIF Converter ---------- */
TB.add({ name: 'HEIC / HEIF Converter', slug: 'heic-heif-converter', cat: 'images', icon: 'image', pop: 6, tags: ['IMAGE', 'CONVERT'],
  desc: 'Convert iPhone HEIC and HEIF photos to JPG, PNG or WebP privately in your browser',
  render(el) {
    el.innerHTML = `<div id="hcDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>OUTPUT FORMAT</span><select class="inp" id="hcFmt"><option value="image/jpeg" selected>JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
        <label class="field"><span>QUALITY</span><input class="inp" type="number" id="hcQ" value="90" min="10" max="100" style="width:80px"></label>
        <button class="btn primary" id="hcRun" disabled>Convert</button>
      </div>
      <div class="note" id="hcSt">Drop one or more .heic / .heif files. Conversion runs 100% on your device.</div>
      <div id="hcOut" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let files = [], urls = [];
    TB.pdf.dropZone($('#hcDrop'), { multiple: true, accept: '.heic,.heif,image/heic,image/heif', label: 'Drop HEIC / HEIF photos here or click to choose', onFiles: fs => {
      files = fs; $('#hcDrop .drop').firstChild.textContent = `${fs.length} file${fs.length === 1 ? '' : 's'} selected`;
      $('#hcRun').disabled = false; $('#hcSt').className = 'note'; $('#hcSt').textContent = 'Ready to convert.';
    } });
    $('#hcRun').onclick = async () => {
      if (!files.length) return;
      $('#hcRun').disabled = true; urls.forEach(u => URL.revokeObjectURL(u)); urls = []; $('#hcOut').innerHTML = '';
      try {
        $('#hcSt').textContent = 'Loading HEIC decoder…';
        const heic2any = await loadHeic2Any();
        const fmt = $('#hcFmt').value, q = Math.min(1, Math.max(0.1, +$('#hcQ').value / 100)), ext = fmt.split('/')[1].replace('jpeg', 'jpg');
        for (let i = 0; i < files.length; i++) {
          const f = files[i]; $('#hcSt').textContent = `Converting ${i + 1} of ${files.length}: ${f.name}…`;
          let blob = await heic2any({ blob: f, toType: fmt === 'image/webp' ? 'image/png' : fmt, quality: q });
          if (Array.isArray(blob)) blob = blob[0];
          if (fmt === 'image/webp') {
            const img = new Image(), tmp = URL.createObjectURL(blob); img.src = tmp; await img.decode(); URL.revokeObjectURL(tmp);
            const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
            cv.getContext('2d').drawImage(img, 0, 0); blob = await U.canvasBlob(cv, 'image/webp', q);
          }
          const u = URL.createObjectURL(blob); urls.push(u);
          const name = stem(f.name) + '.' + ext;
          const card = document.createElement('div'); card.className = 'card'; card.style.padding = '10px';
          card.innerHTML = `<img src="${u}" style="width:100%;height:130px;object-fit:contain;border-radius:6px"><div style="margin-top:8px;font-size:13px;font-weight:600;word-break:break-all">${U.esc(name)}</div><div class="note" style="margin:2px 0 8px">${U.fmtBytes(blob.size)}</div><a class="btn sm primary" href="${u}" download="${U.esc(name)}">Download</a>`;
          $('#hcOut').appendChild(card);
        }
        $('#hcSt').textContent = `Converted ${files.length} file${files.length === 1 ? '' : 's'}!`;
      } catch (e) { $('#hcSt').className = 'note err'; $('#hcSt').textContent = 'Conversion failed: ' + (e.message || e); }
      $('#hcRun').disabled = false;
    };
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  } });

/* ---------- 8. AVIF Converter ---------- */
TB.add({ name: 'AVIF Converter', slug: 'avif-converter', cat: 'images', icon: 'image', pop: 9, tags: ['IMAGE', 'CONVERT'],
  desc: 'Convert AVIF images to PNG, JPG or WebP — or encode images to AVIF in supported browsers',
  render(el) {
    el.innerHTML = `<div id="avDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>CONVERT TO</span><select class="inp" id="avFmt"><option value="image/png" selected>PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/avif">AVIF (browser-dependent)</option></select></label>
        <label class="field"><span>QUALITY</span><input class="inp" type="number" id="avQ" value="90" min="10" max="100" style="width:80px"></label>
        <button class="btn primary" id="avRun" disabled>Convert</button>
      </div>
      <div class="note" id="avSt">Drop AVIF, PNG, JPG or WebP images. Runs 100% locally using your browser's native codecs.</div>
      <div id="avOut" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let files = [], urls = [];
    TB.pdf.dropZone($('#avDrop'), { multiple: true, accept: 'image/avif,.avif,image/*', label: 'Drop AVIF or other images here or click to choose', onFiles: fs => {
      files = fs; $('#avDrop .drop').firstChild.textContent = `${fs.length} image${fs.length === 1 ? '' : 's'} selected`;
      $('#avRun').disabled = false; $('#avSt').className = 'note'; $('#avSt').textContent = 'Ready to convert.';
    } });
    $('#avRun').onclick = async () => {
      $('#avRun').disabled = true; urls.forEach(u => URL.revokeObjectURL(u)); urls = []; $('#avOut').innerHTML = '';
      const fmt = $('#avFmt').value, q = Math.min(1, Math.max(0.1, +$('#avQ').value / 100)), ext = fmt.split('/')[1].replace('jpeg', 'jpg');
      try {
        for (const f of files) {
          const tmp = URL.createObjectURL(f), img = new Image(); img.src = tmp;
          await img.decode(); URL.revokeObjectURL(tmp);
          const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
          const ctx = cv.getContext('2d');
          if (fmt === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); }
          ctx.drawImage(img, 0, 0);
          const blob = await U.canvasBlob(cv, fmt, q);
          if (fmt === 'image/avif' && blob.type !== 'image/avif') throw new Error('Your browser does not support encoding AVIF yet. Try WebP or PNG instead.');
          const u = URL.createObjectURL(blob); urls.push(u);
          const name = stem(f.name) + '.' + ext;
          const card = document.createElement('div'); card.className = 'card'; card.style.padding = '10px';
          card.innerHTML = `<img src="${u}" style="width:100%;height:130px;object-fit:contain;border-radius:6px"><div style="margin-top:8px;font-size:13px;font-weight:600;word-break:break-all">${U.esc(name)}</div><div class="note" style="margin:2px 0 8px">${img.naturalWidth}×${img.naturalHeight} · ${U.fmtBytes(blob.size)}</div><a class="btn sm primary" href="${u}" download="${U.esc(name)}">Download</a>`;
          $('#avOut').appendChild(card);
        }
        $('#avSt').textContent = `Converted ${files.length} image${files.length === 1 ? '' : 's'}!`;
      } catch (e) { $('#avSt').className = 'note err'; $('#avSt').textContent = e.message; }
      $('#avRun').disabled = false;
    };
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  } });

/* ---------- 9. Image Upscaler ---------- */
TB.add({ name: 'Image Upscaler', slug: 'image-upscaler', cat: 'images', icon: 'image', pop: 7, tags: ['IMAGE', 'RESIZE'],
  desc: 'Upscale images 2×, 3× or 4× with multi-step interpolation and unsharp-mask sharpening',
  render(el) {
    el.innerHTML = `<div id="upDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>SCALE</span><select class="inp" id="upS"><option value="2" selected>2×</option><option value="3">3×</option><option value="4">4×</option></select></label>
        <label class="field"><span>SHARPEN (0–100)</span><input class="inp" type="number" id="upSh" value="35" min="0" max="100" style="width:90px"></label>
        <label class="field"><span>FORMAT</span><select class="inp" id="upFmt"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label>
        <button class="btn primary" id="upRun" disabled>Upscale & preview</button>
        <button class="btn" id="upDl" disabled>Download</button>
      </div>
      <div class="note" id="upSt">Drop an image to enlarge it cleanly with multi-pass smoothing and edge sharpening.</div>
      <div class="card" style="margin-top:12px;text-align:center"><canvas id="upCv" style="max-width:100%;max-height:460px;border-radius:var(--r)"></canvas></div>`;
    const $ = s => el.querySelector(s); let file = null, img = null;
    TB.pdf.dropZone($('#upDrop'), { accept: 'image/*', label: 'Drop an image to upscale or click to choose', onFiles: async fs => {
      file = fs[0]; const u = URL.createObjectURL(file); img = new Image(); img.src = u;
      try { await img.decode(); }
      catch { img = null; $('#upRun').disabled = true; $('#upSt').className = 'note err'; $('#upSt').textContent = `Could not read “${file.name}”. It may be damaged or in a format your browser can't open (try PNG, JPG or WebP).`; return; }
      finally { URL.revokeObjectURL(u); }
      $('#upRun').disabled = false; $('#upSt').className = 'note'; $('#upSt').textContent = `Loaded ${file.name} (${img.naturalWidth}×${img.naturalHeight})`;
    } });
    $('#upRun').onclick = async () => {
      if (!img) return;
      $('#upRun').disabled = true; $('#upDl').disabled = true;
      const scale = +$('#upS').value, sharp = (+$('#upSh').value || 0) / 100;
      const maxDim = 4096;
      const rawW = Math.round(img.naturalWidth * scale), rawH = Math.round(img.naturalHeight * scale);
      const cap = Math.min(1, maxDim / Math.max(rawW, rawH));
      const tw = Math.max(1, Math.round(rawW * cap)), th = Math.max(1, Math.round(rawH * cap));
      $('#upSt').className = 'note'; $('#upSt').textContent = `Upscaling to ${tw}×${th}…`;
      await U.delay(16);
      let cur = document.createElement('canvas'); cur.width = img.naturalWidth; cur.height = img.naturalHeight;
      cur.getContext('2d').drawImage(img, 0, 0);
      while (cur.width < tw || cur.height < th) {
        const nw = Math.min(tw, Math.round(cur.width * 1.5)), nh = Math.min(th, Math.round(cur.height * 1.5));
        const nxt = document.createElement('canvas'); nxt.width = nw; nxt.height = nh;
        const ctx = nxt.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(cur, 0, 0, nw, nh); cur = nxt;
        await U.delay(0);
      }
      const cv = $('#upCv'); cv.width = tw; cv.height = th;
      const ctx = cv.getContext('2d'); ctx.drawImage(cur, 0, 0);
      if (sharp > 0) {
        const id = ctx.getImageData(0, 0, tw, th), d = id.data, src = new Uint8ClampedArray(d);
        const w = tw, h = th, k = sharp * 0.85, chunk = 128;
        for (let y0 = 1; y0 < h - 1; y0 += chunk) {
          const y1 = Math.min(h - 1, y0 + chunk);
          for (let y = y0; y < y1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = (y * w + x) * 4;
              for (let c = 0; c < 3; c++) {
                const lap = 4 * src[i + c] - src[i - 4 + c] - src[i + 4 + c] - src[i - w * 4 + c] - src[i + w * 4 + c];
                d[i + c] = Math.min(255, Math.max(0, src[i + c] + k * lap));
              }
            }
          }
          $('#upSt').textContent = `Sharpening… ${Math.round(y1 / h * 100)}%`;
          await U.delay(0);
        }
        ctx.putImageData(id, 0, 0);
      }
      $('#upRun').disabled = false; $('#upDl').disabled = false;
      $('#upSt').textContent = `Upscaled ${img.naturalWidth}×${img.naturalHeight} → ${tw}×${th}${cap < 1 ? ' (capped at 4096px to keep your browser smooth)' : ` (${scale}×)`}.`;
    };
    $('#upDl').onclick = async () => {
      const fmt = $('#upFmt').value, ext = fmt.split('/')[1].replace('jpeg', 'jpg');
      U.download(`${stem(file?.name)}-${$('#upS').value}x.${ext}`, await U.canvasBlob($('#upCv'), fmt, 0.92));
    };
  } });

/* ---------- 10. Video Compressor ---------- */
TB.add({ name: 'Video Compressor', slug: 'video-compressor', cat: 'media', icon: 'play', pop: 5, tags: ['VIDEO', 'COMPRESS'],
  desc: 'Reduce video file size by lowering resolution and bitrate right in your browser',
  render(el) {
    el.innerHTML = `<div id="vcDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>MAX HEIGHT</span><select class="inp" id="vcH"><option value="1080">1080p</option><option value="720" selected>720p</option><option value="480">480p</option><option value="360">360p</option></select></label>
        <label class="field"><span>BITRATE (KBPS)</span><input class="inp" type="number" id="vcB" value="1200" min="200" max="10000" step="100" style="width:105px"></label>
        <button class="btn primary" id="vcRun" disabled>Compress video</button>
        <button class="btn" id="vcStop" disabled>Stop</button>
      </div>
      <div class="note" id="vcSt">Drop an MP4 or WebM video. Compresses locally via MediaRecorder (real-time playback speed).</div>
      <div id="vcOut" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let file = null, stopFn = null;
    TB.pdf.dropZone($('#vcDrop'), { accept: 'video/*', label: 'Drop a video file here or click to choose', onFiles: fs => {
      file = fs[0]; $('#vcDrop .drop').firstChild.textContent = `${file.name} (${U.fmtBytes(file.size)})`;
      $('#vcRun').disabled = false; $('#vcOut').innerHTML = ''; $('#vcSt').className = 'note'; $('#vcSt').textContent = 'Ready to compress.';
    } });
    $('#vcStop').onclick = () => stopFn && stopFn();
    $('#vcRun').onclick = async () => {
      if (!file) return;
      $('#vcRun').disabled = true; $('#vcStop').disabled = false; $('#vcOut').innerHTML = '';
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video'); vid.src = url; vid.muted = true; vid.playsInline = true;
      try {
        await new Promise((res, rej) => { vid.onloadedmetadata = res; vid.onerror = () => rej(new Error('Could not decode this video format.')); });
        const maxH = +$('#vcH').value, sc = Math.min(1, maxH / vid.videoHeight);
        const w = Math.max(2, Math.round(vid.videoWidth * sc / 2) * 2), h = Math.max(2, Math.round(vid.videoHeight * sc / 2) * 2);
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d');
        const stream = cv.captureStream(30);
        if (vid.captureStream) { const vs = vid.captureStream(); vs.getAudioTracks().forEach(t => stream.addTrack(t)); }
        const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: (+$('#vcB').value || 1200) * 1000 });
        const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        let raf = 0, stopped = false;
        const done = new Promise(res => rec.onstop = res);
        stopFn = () => { stopped = true; vid.pause(); if (rec.state !== 'inactive') rec.stop(); };
        rec.start(500); await vid.play();
        const tick = () => {
          if (stopped || vid.ended) { if (rec.state !== 'inactive') rec.stop(); return; }
          ctx.drawImage(vid, 0, 0, w, h);
          const pct = vid.duration ? Math.min(100, Math.round(vid.currentTime / vid.duration * 100)) : 0;
          $('#vcSt').textContent = `Compressing… ${pct}% (${w}×${h})`;
          raf = requestAnimationFrame(tick);
        };
        tick(); await done; cancelAnimationFrame(raf);
        const blob = new Blob(chunks, { type: 'video/webm' }), outUrl = URL.createObjectURL(blob);
        const saved = Math.round((1 - blob.size / file.size) * 100);
        $('#vcSt').textContent = `Done! ${U.fmtBytes(file.size)} → ${U.fmtBytes(blob.size)} (${saved >= 0 ? saved + '% smaller' : Math.abs(saved) + '% larger'}).`;
        $('#vcOut').innerHTML = `<video controls src="${outUrl}" style="width:100%;max-height:320px;border-radius:var(--r)"></video><div class="row" style="margin-top:10px"><a class="btn primary" href="${outUrl}" download="${U.esc(stem(file.name))}-compressed.webm">Download compressed WebM</a></div>`;
      } catch (e) { $('#vcSt').className = 'note err'; $('#vcSt').textContent = e.message; }
      finally { URL.revokeObjectURL(url); $('#vcRun').disabled = false; $('#vcStop').disabled = true; stopFn = null; }
    };
  } });

/* ---------- 11. Audio Noise Remover ---------- */
function encodeWav(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length;
  const ab = new ArrayBuffer(44 + len * ch * 2), v = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + len * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  ws(36, 'data'); v.setUint32(40, len * ch * 2, true);
  const chans = Array.from({ length: ch }, (_, i) => buf.getChannelData(i));
  let off = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, chans[c][i])); v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true); off += 2; }
  return new Blob([ab], { type: 'audio/wav' });
}
TB.add({ name: 'Audio Noise Remover', slug: 'audio-noise-remover', cat: 'media', icon: 'play', pop: 9, tags: ['AUDIO', 'CLEAN'],
  desc: 'Reduce background hum, hiss and room noise from audio recordings locally in your browser',
  render(el) {
    el.innerHTML = `<div id="anDrop"></div>
      <div class="opts" style="margin-top:12px">
        <label class="field"><span>HIGH-PASS (HZ)</span><input class="inp" type="number" id="anHp" value="90" min="20" max="500" style="width:90px"></label>
        <label class="field"><span>LOW-PASS (HZ)</span><input class="inp" type="number" id="anLp" value="7500" min="2000" max="18000" style="width:100px"></label>
        <label class="field"><span>NOISE GATE (DB)</span><input class="inp" type="number" id="anGt" value="-42" min="-70" max="-15" style="width:90px"></label>
        <label class="check"><input type="checkbox" id="anNorm" checked>Normalize volume</label>
        <button class="btn primary" id="anRun" disabled>Clean audio</button>
      </div>
      <div class="note" id="anSt">Drop a WAV, MP3, OGG or M4A recording. Filters rumble, high-frequency hiss, and quiet background noise.</div>
      <div id="anOut" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let file = null, outUrl = null;
    TB.pdf.dropZone($('#anDrop'), { accept: 'audio/*', label: 'Drop an audio file here or click to choose', onFiles: fs => {
      file = fs[0]; $('#anDrop .drop').firstChild.textContent = `${file.name} (${U.fmtBytes(file.size)})`;
      $('#anRun').disabled = false; $('#anSt').className = 'note'; $('#anSt').textContent = 'Ready to process.';
    } });
    $('#anRun').onclick = async () => {
      if (!file) return;
      $('#anRun').disabled = true; $('#anSt').textContent = 'Decoding & filtering audio…';
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        const ctx = new AC(), decoded = await ctx.decodeAudioData(await U.readFile(file, 'buffer'));
        await ctx.close();
        const off = new OfflineAudioContext(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
        const src = off.createBufferSource(); src.buffer = decoded;
        const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = +$('#anHp').value || 90;
        const lp = off.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = +$('#anLp').value || 7500;
        src.connect(hp); hp.connect(lp); lp.connect(off.destination); src.start();
        const rendered = await off.startRendering();
        const thresh = Math.pow(10, (+$('#anGt').value || -42) / 20);
        const win = Math.max(1, Math.round(rendered.sampleRate * 0.015));
        let peak = 0;
        for (let c = 0; c < rendered.numberOfChannels; c++) {
          const d = rendered.getChannelData(c);
          let env = 0;
          for (let i = 0; i < d.length; i++) {
            const a = Math.abs(d[i]);
            env = a > env ? env * 0.9 + a * 0.1 : env * (1 - 1 / win) + a / win;
            const gain = env < thresh ? Math.pow(env / thresh, 2) * 0.25 : 1;
            d[i] *= gain;
            if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
          }
        }
        if ($('#anNorm').checked && peak > 0.001) {
          const scale = 0.95 / peak;
          for (let c = 0; c < rendered.numberOfChannels; c++) { const d = rendered.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= scale; }
        }
        const wav = encodeWav(rendered);
        if (outUrl) URL.revokeObjectURL(outUrl); outUrl = URL.createObjectURL(wav);
        $('#anSt').textContent = `Cleaned ${rendered.duration.toFixed(1)}s audio (${U.fmtBytes(wav.size)} WAV).`;
        $('#anOut').innerHTML = `<audio controls src="${outUrl}" style="width:100%"></audio><div class="row" style="margin-top:10px"><a class="btn primary" href="${outUrl}" download="${U.esc(stem(file.name))}-cleaned.wav">Download cleaned WAV</a></div>`;
      } catch (e) { $('#anSt').className = 'note err'; $('#anSt').textContent = e.message; }
      $('#anRun').disabled = false;
    };
    return () => outUrl && URL.revokeObjectURL(outUrl);
  } });

/* ---------- 12. Subtitle Generator ---------- */
TB.add({ name: 'Subtitle Generator', slug: 'subtitle-generator', cat: 'media', icon: 'text', pop: 11, tags: ['VIDEO', 'SUBTITLES'],
  desc: 'Create and time-sync SRT and WebVTT subtitles with an optional video/audio player',
  render(el) {
    const fmtT = (s, vtt) => {
      s = Math.max(0, +s || 0);
      const h = String(Math.floor(s / 3600)).padStart(2, '0'), m = String(Math.floor(s % 3600 / 60)).padStart(2, '0');
      const sec = String(Math.floor(s % 60)).padStart(2, '0'), ms = String(Math.round((s % 1) * 1000)).padStart(3, '0');
      return `${h}:${m}:${sec}${vtt ? '.' : ','}${ms}`;
    };
    let cues = [{ start: 0, end: 3.5, text: 'Welcome to this video!' }, { start: 3.8, end: 7.2, text: 'Add or time your subtitles below.' }];
    el.innerHTML = `<div id="sgDrop"></div>
      <video id="sgVid" controls style="display:none;width:100%;max-height:260px;margin-top:10px;border-radius:var(--r)"></video>
      <div class="opts" style="margin-top:12px">
        <button class="btn" id="sgAdd">+ Add cue</button>
        <button class="btn" id="sgMark">Capture cue at video time</button>
        <button class="btn primary" id="sgSrt">Download .srt</button>
        <button class="btn" id="sgVtt">Download .vtt</button>
      </div>
      <div id="sgList" class="stack" style="margin-top:12px"></div>`;
    const $ = s => el.querySelector(s); let vUrl = null;
    TB.pdf.dropZone($('#sgDrop'), { accept: 'video/*,audio/*', label: 'Optional: drop a video or audio file to sync timestamps', onFiles: fs => {
      if (vUrl) URL.revokeObjectURL(vUrl); vUrl = URL.createObjectURL(fs[0]);
      $('#sgVid').src = vUrl; $('#sgVid').style.display = 'block';
    } });
    const draw = () => {
      $('#sgList').innerHTML = cues.map((c, i) => `<div class="card" data-i="${i}" style="padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <input class="inp mono" data-k="start" type="number" step="0.1" min="0" value="${c.start}" title="Start (seconds)" style="width:86px">
        <input class="inp mono" data-k="end" type="number" step="0.1" min="0" value="${c.end}" title="End (seconds)" style="width:86px">
        <input class="inp" data-k="text" value="${U.esc(c.text)}" placeholder="Subtitle text" style="flex:1;min-width:160px">
        <button class="btn sm" data-del="${i}">×</button></div>`).join('');
    };
    $('#sgList').addEventListener('input', e => { const r = e.target.closest('[data-i]'); if (!r) return; const k = e.target.dataset.k; cues[+r.dataset.i][k] = k === 'text' ? e.target.value : +e.target.value; });
    $('#sgList').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; cues.splice(+b.dataset.del, 1); draw(); });
    $('#sgAdd').onclick = () => { const last = cues[cues.length - 1]?.end || 0; cues.push({ start: +(last + 0.2).toFixed(1), end: +(last + 3.2).toFixed(1), text: '' }); draw(); };
    $('#sgMark').onclick = () => { const t = +($('#sgVid').currentTime || 0).toFixed(1); cues.push({ start: t, end: +(t + 3).toFixed(1), text: '' }); draw(); };
    const build = vtt => (vtt ? 'WEBVTT\n\n' : '') + cues.map((c, i) => `${vtt ? '' : (i + 1) + '\n'}${fmtT(c.start, vtt)} --> ${fmtT(c.end, vtt)}\n${c.text}\n`).join('\n');
    $('#sgSrt').onclick = () => U.download('subtitles.srt', build(false), 'text/plain');
    $('#sgVtt').onclick = () => U.download('subtitles.vtt', build(true), 'text/vtt');
    draw();
    return () => vUrl && URL.revokeObjectURL(vUrl);
  } });

/* ---------- 13. YouTube Transcript Extractor ---------- */
TB.add({ name: 'YouTube Transcript Extractor', slug: 'youtube-transcript-extractor', cat: 'social', icon: 'text', pop: 8, tags: ['YOUTUBE', 'TEXT'],
  desc: 'Clean, format and export YouTube transcripts (strip timestamps, merge paragraphs, download TXT/MD)',
  render(el) {
    el.innerHTML = `<div class="opts">
        <label class="field wide"><span>YOUTUBE URL (optional, for link & ID)</span><input class="inp" id="ytUrl" placeholder="https://www.youtube.com/watch?v=..."></label>
        <label class="check"><input type="checkbox" id="ytTs">Keep timestamps</label>
        <label class="check"><input type="checkbox" id="ytPara" checked>Merge into paragraphs</label>
      </div>
      <div class="note" id="ytTip">Browser security (CORS) prevents websites from fetching YouTube captions without a server. On YouTube, click <b>… More → Show transcript</b>, select & copy the transcript (or drop an .srt/.vtt caption file below), and paste it here to clean and export instantly.</div>
      <div class="panes" style="margin-top:10px">
        <div class="pane"><div class="pane-h"><span>RAW TRANSCRIPT OR SRT / VTT</span><button class="btn sm" id="ytSample">Sample</button></div>
          <textarea class="io" id="ytIn" rows="12" placeholder="Paste YouTube transcript here (e.g. 0:00 Welcome everyone…)"></textarea></div>
        <div class="pane"><div class="pane-h"><span>CLEANED TRANSCRIPT</span><span id="ytMeta"></span></div>
          <textarea class="io" id="ytOut" rows="12" readonly></textarea>
          <div class="row" style="margin-top:8px"><button class="btn primary" id="ytCp">Copy</button><button class="btn" id="ytTxt">Download .txt</button><button class="btn" id="ytMd">Download .md</button></div></div>
      </div>`;
    const $ = s => el.querySelector(s);
    const clean = () => {
      const raw = $('#ytIn').value, keepTs = $('#ytTs').checked, para = $('#ytPara').checked;
      const lines = raw.replace(/\r/g, '').split('\n').map(l => l.trim()).filter(l => l && l !== 'WEBVTT' && !/^\d+$/.test(l) && !/^\d{2}:\d{2}:\d{2}[.,]\d{3}\s*-->/.test(l));
      const out = []; let pendingTs = '';
      for (const l of lines) {
        if (/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(l)) { pendingTs = l; continue; }
        const m = l.match(/^(?:(\d{1,2}:\d{2}(?::\d{2})?)\s+)(.+)$/);
        const ts = m ? m[1] : pendingTs, txt = (m ? m[2] : l).replace(/<[^>]+>/g, '').trim();
        pendingTs = '';
        if (!txt) continue;
        out.push(keepTs && ts ? `[${ts}] ${txt}` : txt);
      }
      let res = '';
      if (para && !keepTs) {
        const chunks = [];
        for (let i = 0; i < out.length; i += 5) chunks.push(out.slice(i, i + 5).join(' ').replace(/\s+/g, ' '));
        res = chunks.join('\n\n');
      } else res = out.join('\n');
      $('#ytOut').value = res;
      const words = res.trim() ? res.trim().split(/\s+/).length : 0;
      $('#ytMeta').textContent = `${words} words · ~${Math.max(1, Math.ceil(words / 200))} min read`;
    };
    $('#ytSample').onclick = () => { $('#ytIn').value = '0:00\nWelcome back to the channel!\n0:04\nToday we are building fast browser-only tools.\n0:09\nEverything runs locally with zero server uploads.\n0:14\nLet us jump right into the demo.'; clean(); };
    ['#ytIn', '#ytTs', '#ytPara'].forEach(s => $(s).addEventListener('input', clean));
    $('#ytCp').onclick = () => U.copy($('#ytOut').value);
    $('#ytTxt').onclick = () => U.download('youtube-transcript.txt', $('#ytOut').value, 'text/plain');
    $('#ytMd').onclick = () => {
      const u = $('#ytUrl').value.trim();
      const md = `# YouTube Transcript\n${u ? `\nSource: ${u}\n` : ''}\n${$('#ytOut').value}\n`;
      U.download('youtube-transcript.md', md, 'text/markdown');
    };
  } });
})();
