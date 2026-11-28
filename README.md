# Audio Cleaner

A single-file, fully offline voice/audio cleaner. Drop in a recording, get back a cleaned MP3.
Nothing is uploaded; everything runs in the browser.

## What it does
1. **AI noise removal**: DeepFilterNet3 (WebAssembly) removes background noise.
2. Echo removal, volume leveling, de-essing, voice EQ/compression, loudness normalising.
3. Exports MP3 (WAV if the MP3 encoder fails).

If the AI step can't run (very old browser), it falls back to the built-in spectral method and says so.

## Use it
Open `AudioCleaner.html` (about 14 MB) in a current Chrome or Safari 16.4+. No internet needed.
The finished file is not stored in this repo's source folders because of its size; upload it
here with *Add file → Upload files*, or build it yourself (below).

To use it on a phone, host it: make the repo public, then Settings → Pages → deploy from `main`.

## Build it yourself
You need three inputs:
- the original no-AI `AudioCleaner.html`
- a folder containing `pkg/df_bg.wasm` and `models/DeepFilterNet3_onnx.tar.gz`
  (the `public/model/v2` folder of the "noise" repo, which ships DeepFilterNet3)
- Python 3

```
python3 build.py AudioCleaner_original.html path/to/model/v2 AudioCleaner.html
```

## Layout
- `src/dfglue.js`: small wasm-bindgen-style wrapper around `df_bg.wasm` (no npm needed)
- `src/ai-step.js`: the AI denoise step (frame loop, 30 ms delay compensation)
- `build.py`: embeds wasm and model as base64 and patches them into the page

## Notes
- Strength: 40 dB maximum cut normally, 70 dB with "Very noisy recording" (`aiDenoise` in `src/ai-step.js`).
- Memory: audio is held at 48 kHz in RAM (about 11 MB per minute), so split very long recordings on phones.
- Credit: DeepFilterNet by Hendrik Schröter (MIT / Apache-2.0); MP3 encoding by lamejs (LGPL).
