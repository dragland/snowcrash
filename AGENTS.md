# Snow Crash
One offline HTML page, WebGL2 and WebAudio, no libraries. It is used on a phone over the home network, and on a TV with `#endless`.

- `src.html` page, programs, session, quality · `engine.js` the grain and how a world is shown · `worlds.js` Temple and Acid · `sound.js` one body of noise · `lines.json` + `voice/` the spoken lines · `STORYBOARD.md` why each program is shaped as it is; keep it in step with `PROG`.
- **`python3 build.py` publishes** when `serve.py` is running: it writes `site/index.html`, which the network sees at once. `python3 build.py some/path.html` makes a private copy; work on that.
- `telemetry.log` holds what each device really managed. Read it before judging speed on a phone, because a desktop GPU hides the cost.

## Checks
`uv run checks/run.py [page]` takes about four minutes, exits non-zero on a failure, and leaves pictures of every screen to look at. Run `cost.py` (GPU ms at phone shape), `stills.py` (same visit, any build, side by side) and `words.py` (after recording) by hand.
- `#same` `#low` `#high` on the address pin every roll of the dice, with both coin flips off. A `!` at the end (`#!`, `#same!`) turns them on. `__sc` is the handle for checks.
- Headless Chromium draws on the real GPU only with the flags in `lib.py`, which are for Linux. Set `CHROME` to the browser's path if it is not called `chromium` or `google-chrome`. There is one GPU, so run nothing beside a check that measures time.
- `checks/walk.js` has a hand copy of the Temple's `map()` and checks that the camera stays out of the stone. Change both together.

## Decided
- No warnings, consent screens, explanations or debug text, on the page or in replies about it.
- No figures or beings, and no face but the one eye, never past half. Atmosphere only.
- Nothing cross-fades and nothing is drawn on top: one thing turns into the next.
- Live, never pre-rendered. Black and white grain, with yellow the one colour that pops.
- In Acid everything is a property of the one surface, and the camera hardly moves.
