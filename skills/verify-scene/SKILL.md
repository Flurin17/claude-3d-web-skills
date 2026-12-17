---
name: verify-scene
description: Run, screenshot, play through and test a web page or app (UI, 3D/WebGL scenes, copy, audio, game or puzzle logic) and critique what you see before calling a change done. Use after every change to UI, 3D, copy, audio or interaction logic, before committing, and whenever asked to "check", "test" or "run" a page or scene.
---

# Verifying a page or scene

Never report a change as done from reading code. Run it, look at it, use it.

[`scripts/shot.mjs`](scripts/shot.mjs) next to this file takes screenshots in headless Chromium with
software WebGL and prints console errors, page errors and failed requests. Run it from the project
folder so it finds the project's Playwright (`npm i -D playwright && npx playwright install chromium`
if it's missing). Copy it into the project's `scripts/` if you'll use it often.

## 1. Static checks

Run the project's own checks: typecheck (`npx tsc --noEmit`), lint, and the production build before a
commit or hand-off. Fix everything you introduced.

## 2. Dev server

Check whether the dev server is already running (`ss -ltnp | grep <port>`) and reuse it. Otherwise
start it in the background on a fixed port, bound to `127.0.0.1`, and wait until it answers:

```bash
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:<port>/
```

Next.js 16 and later: start it with `--hostname 127.0.0.1`. Without it, the dev client is blocked for
`127.0.0.1` and screenshots come out black.

## 3. Screenshots of every state

```bash
node <skill-dir>/scripts/shot.mjs http://127.0.0.1:<port>/ shots/home.png --wait 3000
node <skill-dir>/scripts/shot.mjs http://127.0.0.1:<port>/ shots/home-phone.png --size 390x844
node <skill-dir>/scripts/shot.mjs http://127.0.0.1:<port>/ shots/story.png --scroll "#story"
node <skill-dir>/scripts/shot.mjs http://127.0.0.1:<port>/ shots/full.png --full
node <skill-dir>/scripts/shot.mjs http://127.0.0.1:<port>/ shots/still.png --reduced
```

Cover:

- every screen, stage or section you touched, plus the ones next to it;
- interaction states (hover, open, playing, wrong answer, success, empty, error), using `--click` or a
  small Playwright script of your own;
- desktop (1512×945) and phone (390×844) if the page supports phones;
- reduced motion when motion changed (`--reduced`).

3D needs 3–6 s of `--wait` under SwiftShader. If a state can't be reached with the script, write a
small Playwright script for it in the project's `scripts/`.

The script exits with code 2 when the page logged errors. The target is zero console errors and page
errors, WebGL warnings included.

## 4. Look and critique

Open **every** PNG and look at it. Check it against the project's brief and design rules (its
`CLAUDE.md`, design doc or style guide):

- Is the one big idea of the screen obvious? Is the 3D crafted, lit and in frame?
- Typography: hierarchy, line length, legibility against the background, nothing clipped or
  overlapping. Any horizontal overflow (the script reports it)?
- Copy: language, spelling conventions, tone, no typos.
- The project's house rules for visuals.

Write down concrete flaws ("headline wraps into the canvas at 390px", "lamp is cut off at the top"),
fix them, and screenshot again. Visual work gets at least two rounds.

## 5. Use it end to end

Drive the real flow with Playwright: click through, type input (valid and invalid), play media, scroll
to the end. Check that progress advances, survives a reload if it should be saved, and ends
correctly. Run it at least once from a clean state (`--clear-storage`, no debug query params). Never
print secrets or hidden solutions while testing.

## 6. Audio, if touched

The files exist and play. Their durations match any subtitles or cues. If you have a speech-to-text
tool, transcribe the result and compare it with the script.

## 7. Report

Say what you ran, what you looked at (name the screenshots), what you fixed, and what you could not
verify (for example real GPU performance, sound in a real browser, phone hardware).
