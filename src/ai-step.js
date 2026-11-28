  /* Step 2a: AI noise removal (DeepFilterNet3 in WebAssembly, fully offline). Edits x in place.
     The model answers 3 frames (30 ms) late, so each result is written back 3 frames earlier;
     that spot has already been read, so in-place is safe. */
  var aiPromise = null;
  function b64ToBytes(id) {
    var bin = atob($(id).textContent.trim()), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function gunzip(bytes) {
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  function loadAI() {
    if (!aiPromise) {
      aiPromise = (async function () {
        if (typeof DecompressionStream === 'undefined' || typeof WebAssembly === 'undefined') throw new Error('browser too old for the AI model');
        await DFGlue.init(await gunzip(b64ToBytes('df-wasm')));
        $('df-wasm').textContent = '';
        return b64ToBytes('df-model');
      })().catch(function (e) { aiPromise = null; throw e; });
    }
    return aiPromise;
  }
  async function aiDenoise(x, veryNoisy, tick) {
    await tick(0);
    var model = await loadAI();
    await tick(0);
    var df = DFGlue.newState(model, veryNoisy ? 70 : 40); // maximum cut in dB
    var F = df.frameLength, len = x.length;
    if (F !== 480) throw new Error('unexpected AI frame size ' + F);
    var D = 3 * F, inBuf = new Float32Array(F), frame = 0;
    for (var p = 0; p < len + D; p += F, frame++) {
      var n = Math.min(F, Math.max(0, len - p));
      inBuf.fill(0);
      if (n > 0) inBuf.set(x.subarray(p, p + n));
      var out = df.process(inBuf), dst = p - D;
      for (var j = 0; j < F; j++) { var o = dst + j; if (o >= 0 && o < len) x[o] = out[j]; }
      if (frame % 100 === 99) await tick(Math.min(1, p / (len + D)));
    }
  }

