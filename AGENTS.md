# Snow Crash
One offline HTML page, WebGL2 and WebAudio, no libraries. It is used on a phone over the home network, and on a TV with `#endless`.

- `src.html` page, programs, session, quality · `engine.js` the grain and how a world is shown · `worlds.js` Temple and Acid · `sound.js` one body of noise · `lines.json` + `voice/` the spoken lines, recorded by `voice.py`.
- **A push to `main` is a release**: the Pages workflow builds the page and puts it on snowcrash.davy.computer. It runs no checks, because they need a real GPU, so run them first.
- **`./build.py` publishes to the home network** when `serve.py` is running: it writes `site/index.html`, which the network sees at once. `./build.py some/path.html` makes a private copy; work on that.
- `telemetry.log` holds what each device really managed. Read it before judging speed on a phone, because a desktop GPU hides the cost.

## Checks
`uv run checks/run.py [page]` takes about four minutes, exits non-zero on a failure, and leaves pictures of every screen to look at. Run `cost.py` (GPU ms at phone shape), `stills.py` (same visit, any build, side by side) and `words.py` (after recording) by hand.
- `#same` `#low` `#high` on the address pin every roll of the dice, with both coin flips off. A `!` at the end (`#!`, `#same!`) turns them on. `__sc` is the handle for checks.
- Headless Chromium draws on the real GPU only with the flags in `lib.py`, which are for Linux. Set `CHROME` to the browser's path if it is not called `chromium` or `google-chrome`. There is one GPU, so run nothing beside a check that measures time.

## Decided
- No warnings, consent screens, explanations or debug text, on the page or in replies about it.
- No figures or beings, and no face but the one eye, never past half. Atmosphere only.
- Nothing cross-fades and nothing is drawn on top: one thing turns into the next.
- Live, never pre-rendered. The grain is black and white, at most faintly warm or cool, with yellow the one colour that pops. Full colour belongs to the places.
- The menu is only the static. Pointing at a program changes how it moves (`HINT`) and never shows a colour or a place, so the worlds stay a surprise.
- A place arrives by moving the grain first, then lending it its light, then closing the surface between grains. Leaving is the same, backwards.
- In Acid everything is a property of the one surface, and the camera hardly moves. Rain, dots and a separate floor light were tried and clash with it.

## Programs
The timelines are `PROG` in `src.html`. What each is for:
- **Crash**: watched, then falling, then one. Company on the breath, dread when everything stops, the eye, the drop, no words in the fall. When the world stops, the motion you still see is your own; that needs the long fall before it. The pupil opening into the Temple changes no words.
- **Temple**: finding it, letting go, seeing what it is. Its peak, "Let go.", is in the middle because both ends are crossings. On the way down the carving turns out to be running circuitry.
- **Acid**: carried, held, night. The flower is only more of what the water already was.
- **Lock-in**: scattered to one thing. It has no task on purpose: nothing shows that a minute of tapping helps.
- **Come down**: it carries your weight. Tighten on the breath in, let go on the breath out, three times.
- **Sleep**: it falls asleep first. "You don't have to sleep" is there because trying to sleep keeps you awake.
- **Endless**: the same evenings, slower, with nobody in them: no words, no heartbeat.

## Script
- Every line is true of what is on the screen as it is said. None explains or says how to work the page. Only Sleep names the body.
- Something happens by 20 s. Before a peak: slow down, go quiet, one short line, then the drop. Nobody speaks during a drop, and words thin out towards the end.
- When the voice counts a breathing pace in, it does so on the breath itself, once or twice, then stops. "Breathe in. Breathe out." comes first; after that, "In. Out."
- Every stage's timing moves a little between visits, so nobody can learn it. What belongs together shares one `wait`: the countdown and the breath, tighten and hold and let go, "Let go." and the drop.
