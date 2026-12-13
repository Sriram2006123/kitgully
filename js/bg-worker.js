/* Background remover worker: runs the cut-out model off the main thread so the page stays usable.
   The photo stays in this browser. Only the engine (jsDelivr) and the model (Hugging Face) are downloaded. */
'use strict';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
/* pinned versions, checked by SHA-256 before use. Both models are Apache 2.0. */
const MODELS = {
  best: { url: 'https://huggingface.co/onnx-community/ormbg-ONNX/resolve/034e2d884afbab897e10e78fc5bb566b29533fd6/onnx/model_quantized.onnx', size: 44315205, sha: 'ffbcae62a7b675d616e64cb392ee028786c4cf74f83596590fba13733ef00171', mean: 0, std: 1 },
  fast: { url: 'https://huggingface.co/Xenova/modnet/resolve/fa2fa546052fba4c08921230a26cc69a333fca12/onnx/model.onnx', size: 25888640, sha: '07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9', mean: 0.5, std: 0.5 },
};
const sessions = {};
const say = text => postMessage({ note: text });

async function modelBytes(m) {
  const cache = self.caches ? await caches.open('kitgully-models').catch(() => null) : null;
  const hit = cache && await cache.match(m.url);
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  let r;
  try { r = await fetch(m.url); } catch { r = null; }
  if (!r || !r.ok) throw new Error('Could not download the AI model. Check your internet connection and try again.');
  const out = new Uint8Array(m.size), reader = r.body.getReader(); let n = 0, shown = -1;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    if (n + value.length > m.size) throw new Error('The AI model download was not the expected file.');
    out.set(value, n); n += value.length;
    const pct = Math.floor(n / m.size * 100); if (pct !== shown) say(`Downloading the AI model (first time only): ${shown = pct}%`);
  }
  const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', out))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (n !== m.size || sha !== m.sha) throw new Error('The AI model download was incomplete. Please try again.');
  if (cache) await cache.put(m.url, new Response(out)).catch(() => {});
  return out;
}
function session(key) {
  return sessions[key] = sessions[key] || (async () => {
    if (!self.ort) {
      try { importScripts(ORT + 'ort.wasm.min.js'); } catch { throw new Error('Could not download the AI engine. Check your internet connection and try again.'); }
      ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1;
    }
    const bytes = await modelBytes(MODELS[key]); say('Starting the AI model…');
    return ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
  })().catch(e => { delete sessions[key]; throw e; });
}
/* pixels: RGBA, already resized for the model. Replies with one opacity byte per pixel. */
async function cut({ id, key, w, h, pixels }) {
  const s = await session(key), { mean, std } = MODELS[key], n = w * h, f = new Float32Array(n * 3);
  say(key === 'best' ? 'Finding the subject… this can take 10 to 60 seconds.' : 'Finding the person…');
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) f[c * n + i] = (pixels[i * 4 + c] / 255 - mean) / std;
  const out = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, h, w]) }))[s.outputNames[0]].data, mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = Math.round(Math.min(1, Math.max(0, out[i])) * 255);
  postMessage({ id, mask }, [mask.buffer]);
}
let queue = Promise.resolve();
onmessage = e => { queue = queue.then(() => cut(e.data)).catch(err => postMessage({ id: e.data.id, error: err.message })); };
