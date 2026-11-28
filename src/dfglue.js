/* Minimal wasm-bindgen-style glue for DeepFilterNet3 (df_bg.wasm).
   Usage: const df = await DFGlue.create(wasmBytes, modelTarGzBytes, attenLimDb);
          const out = df.process(float32Frame480);  */
var DFGlue = (function () {
  var wasm, heap, heapNext;
  function resetHeap() { heap = new Array(128).fill(undefined); heap.push(undefined, null, true, false); heapNext = heap.length; }
  function add(o) { if (heapNext === heap.length) heap.push(heap.length + 1); var i = heapNext; heapNext = heap[i]; heap[i] = o; return i; }
  function get(i) { return heap[i]; }
  function drop(i) { if (i < 132) return; heap[i] = heapNext; heapNext = i; }
  function take(i) { var r = heap[i]; drop(i); return r; }
  function u8() { return new Uint8Array(wasm.memory.buffer); }
  var dec = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
  function str(ptr, len) { return dec.decode(u8().subarray(ptr >>> 0, (ptr >>> 0) + len)); }
  function guard(f) { return function () { try { return f.apply(this, arguments); } catch (e) { wasm.__wbindgen_exn_store(add(e)); } }; }

  function imports(variant) {
    var NewA = variant ? Float32Array : Uint8Array, NewB = variant ? Uint8Array : Float32Array;
    return { wbg: {
      __wbindgen_object_drop_ref: function (a) { take(a); },
      __wbg_crypto_566d7465cdbb6b7a: function (a) { return add(get(a).crypto); },
      __wbindgen_is_object: function (a) { var v = get(a); return typeof v === 'object' && v !== null ? 1 : 0; },
      __wbg_process_dc09a8c7d59982f6: function (a) { return add(get(a).process); },
      __wbg_versions_d98c6400c6ca2bd8: function (a) { return add(get(a).versions); },
      __wbg_node_caaf83d002149bd5: function (a) { return add(get(a).node); },
      __wbindgen_is_string: function (a) { return typeof get(a) === 'string' ? 1 : 0; },
      __wbg_require_94a9da52636aacbf: guard(function () { throw new Error('require is not available'); }),
      __wbindgen_is_function: function (a) { return typeof get(a) === 'function' ? 1 : 0; },
      __wbindgen_string_new: function (p, l) { return add(str(p, l)); },
      __wbg_msCrypto_0b84745e9245cdf6: function (a) { return add(get(a).msCrypto); },
      __wbg_randomFillSync_290977693942bf03: guard(function (a, b) { get(a).randomFillSync(take(b)); }),
      __wbg_getRandomValues_260cc23a41afad9a: guard(function (a, b) { get(a).getRandomValues(get(b)); }),
      __wbg_newnoargs_e258087cd0daa0ea: function (p, l) { return add(new Function(str(p, l))); },
      __wbg_new_63b92bc8671ed464: function (a) { return add(new NewA(get(a))); },
      __wbg_new_9efabd6b6d2ce46d: function (a) { return add(new NewB(get(a))); },
      __wbg_buffer_12d079cc21e14bdb: function (a) { return add(get(a).buffer); },
      __wbg_newwithbyteoffsetandlength_aa4a17c33a06e5cb: function (a, o, l) { return add(new NewA(get(a), o >>> 0, l >>> 0)); },
      __wbg_newwithlength_e9b4878cebadb3d3: function (l) { return add(new Uint8Array(l >>> 0)); },
      __wbg_set_a47bac70306a19a7: function (a, b, o) { get(a).set(get(b), o >>> 0); },
      __wbg_subarray_a1f73cd4b5b42fe1: function (a, s, e) { return add(get(a).subarray(s >>> 0, e >>> 0)); },
      __wbg_newwithbyteoffsetandlength_4a659d079a1650e0: function (a, o, l) { return add(new NewB(get(a), o >>> 0, l >>> 0)); },
      __wbg_self_ce0dbfc45cf2f5be: guard(function () { return add(self.self); }),
      __wbg_window_c6fb939a7f436783: guard(function () { return add(window.window); }),
      __wbg_globalThis_d1e6af4856ba331b: guard(function () { return add(globalThis.globalThis); }),
      __wbg_global_207b558942527489: guard(function () { return add(global.global); }),
      __wbindgen_is_undefined: function (a) { return get(a) === undefined ? 1 : 0; },
      __wbg_call_27c0f87801dedf93: guard(function (a, b) { return add(get(a).call(get(b))); }),
      __wbindgen_object_clone_ref: function (a) { return add(get(a)); },
      __wbg_call_b3ca7c6051f9bec1: guard(function (a, b, c) { return add(get(a).call(get(b), get(c))); }),
      __wbindgen_memory: function () { return add(wasm.memory); },
      __wbindgen_throw: function (p, l) { throw new Error(str(p, l)); }
    } };
  }

  var current = null;
  async function init(wasmBytes) {
    if (wasm) return;
    resetHeap();
    var res = await WebAssembly.instantiate(wasmBytes, imports(0));
    wasm = res.instance.exports;
  }
  function newState(modelBytes, attenDb) {
    if (current) { try { current.free(); } catch (e) {} current = null; }
    var mp = wasm.__wbindgen_malloc(modelBytes.length, 1);
    u8().set(modelBytes, mp);
    var st = wasm.df_create(mp, modelBytes.length, attenDb);
    if (!st) throw new Error('DeepFilterNet could not load its model');
    var frameLen = wasm.df_get_frame_length(st);
    current = {
      frameLength: frameLen,
      setAtten: function (db) { wasm.df_set_atten_lim(st, db); },
      setPostFilter: function (b) { wasm.df_set_post_filter_beta(st, b); },
      process: function (frame) {
        var p = wasm.__wbindgen_malloc(frame.length * 4, 4);
        new Float32Array(wasm.memory.buffer, p, frame.length).set(frame);
        var r = wasm.df_process_frame(st, p, frame.length);
        var out = take(r);
        return new Float32Array(out); // copy out of wasm memory
      },
      free: function () { wasm.__wbg_dfstate_free(st); }
    };
    return current;
  }
  return { init: init, newState: newState };
})();

