#!/usr/bin/env python3
"""Build the offline AI version of Audio Cleaner.

usage: python3 build.py BASE_AudioCleaner.html MODEL_DIR OUTPUT.html

BASE_AudioCleaner.html  the original (no-AI) Audio Cleaner page
MODEL_DIR               folder holding pkg/df_bg.wasm and models/DeepFilterNet3_onnx.tar.gz
                        (public/model/v2 inside the "noise" repo)
"""
import base64, gzip, sys

base_html, model_dir, out = sys.argv[1:4]
src = open(base_html, encoding='utf-8').read()
wasm_gz = gzip.compress(open(model_dir + '/pkg/df_bg.wasm', 'rb').read(), 9, mtime=0)
model = open(model_dir + '/models/DeepFilterNet3_onnx.tar.gz', 'rb').read()
b64 = lambda b: base64.b64encode(b).decode('ascii')
here = __file__.rsplit('/', 1)[0] if '/' in __file__ else '.'
glue = open(here + '/src/dfglue.js', encoding='utf-8').read().rstrip('\n')
ai = open(here + '/src/ai-step.js', encoding='utf-8').read()

head = ('<!-- AI noise removal: DeepFilterNet3 by Hendrik Schröter (MIT / Apache-2.0), compiled to WebAssembly.\n'
        '     The wasm module and model below are embedded so the page works fully offline. -->\n'
        '<script id="dfglue">\n' + glue + '\n</script>\n'
        '<script type="text/plain" id="df-wasm">' + b64(wasm_gz) + '</script>\n'
        '<script type="text/plain" id="df-model">' + b64(model) + '</script>\n\n')

def swap(text, old, new):
    assert text.count(old) == 1, 'expected exactly one match for: ' + old[:50]
    return text.replace(old, new)

src = swap(src, '<script id="app">', head + '<script id="app">')
src = swap(src, '  async function clean(file, veryNoisy) {', ai + '  async function clean(file, veryNoisy) {')
src = swap(src, "    await DSP.denoise(x, veryNoisy, stage('Removing noise and echo…', 0.1, 0.5));\n",
'''    var aiOk = true;
    try { await aiDenoise(x, veryNoisy, stage('Removing noise with the AI voice cleaner…', 0.1, 0.42)); }
    catch (e) {
      console.error(e); aiOk = false;
      notes.push('The advanced AI noise removal couldn’t run in this browser, so the standard method was used instead.');
    }
    await DSP.denoise(x, aiOk ? false : veryNoisy, aiOk ? stage('Removing echo…', 0.42, 0.5) : stage('Removing noise and echo…', 0.1, 0.5));
''')
src = swap(src, '<footer>Your recording stays on this computer. No internet needed.</footer>',
           '<footer>Your recording stays on this computer. No internet needed.<br>Noise removal by DeepFilterNet3.</footer>')
open(out, 'w', encoding='utf-8').write(src)
print('wrote', out, round(len(src) / 1e6, 1), 'MB')
