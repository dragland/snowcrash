# Snow Crash

Static that turns into places. One offline HTML page, drawn live on the GPU and scored live in the browser, with no libraries and nothing pre-rendered. Named after the Neal Stephenson novel.

- **Crash.** A countdown, an eye, a fall.
- **Temple.** A carved machine that never reaches its bottom.
- **Acid.** One evening on thick water.
- **Lock-in**, **Come down**, **Sleep.** Two minutes to focus, four to unclench, twelve to drift off.
- **Endless.** Temple and water by turns with no voice, for a TV. Add `#endless` to the address to start there.
- **Lab.** Every dial.

No two visits are the same. Crash strobes if you hold the screen at "Hold on."; you can turn that off in Settings.

## Run

You need Python 3, Node and a browser with WebGL2.

```bash
python3 build.py                    # writes site/index.html
python3 serve.py 127.0.0.1 53317    # then open http://localhost:53317
```

The built page is one file and also opens straight from disk. To reach it from a phone, give `serve.py` your computer's network address. Served over plain http, the page sends that server its frame times and a description of the device (browser, screen size, audio state). The server keeps them with the device's address in `telemetry.log`, which never leaves your computer.

## Change

`AGENTS.md` maps the code. `STORYBOARD.md` says why each program has its shape. The checks need [uv](https://docs.astral.sh/uv/), Chromium and a real GPU:

```bash
uv run checks/run.py
```

`voice.py` records the spoken lines in `lines.json`; its header has the commands.

## Credits

- The waves follow afl_ext's [Very fast procedural ocean](https://www.shadertoy.com/view/MdXyzX) (MIT).
- The voices are synthetic: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) and [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) (both Apache 2.0).

Code: MIT, see `LICENSE`.
