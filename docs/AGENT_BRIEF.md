# Agent brief (read first)

You are one of several implementors working IN PARALLEL in the same checkout. Orchestrator integrates.

## Ground truth
- Product: PLAN.md, feel: DELIGHT.md.
- Visual ground truth: `design/project/*.dc.html` (390×844 phone boards, direction C2/C3 "Paper Jungle").
  These boards are already code: inline SVG paths, colors, sizes, keyframes, synth sounds. PORT THEM LITERALLY.
  Copy SVG path data, colors, font sizes/weights, paddings, radii, shadows, keyframe curves and durations exactly.
  Do not "improve" or restyle. If the board and PLAN disagree on looks, the board wins.
- Board ↔ feature: JTitle=title, JMap=map, JReward=session reward, JStickers=sticker book, JungleHome=legacy home (cards/animal style ref),
  JunglePlay=Feed Leo (find key), JStaff=Feed Kiki (read staff), JEcho=Parrot echo, JClefs=Meet the clefs,
  JBridge=Frog bridge, JRain=Fruit parade (static mock — animate per PLAN), JPicnic=Chord picnic, FXKit=motion & sound kit.

## See the reference vs your work
- Reference server (already running, do not stop it): `http://localhost:5199/<Board>.dc.html` renders a board.
- Your own dev server: `npx vite --port <your port> --strictPort --bypass-lock` (port given in your task). Kill it when done.
- App deep links: `?route=play&mode=<ModeId>&level=0`, `?route=map`, `?route=title`, `?route=reward`, `?route=stickers`, `?route=settings`.
  Component previews: add `src/dev/pages/<Name>.tsx` (default export) → `?dev=<Name>`.
- Screenshot: `node scripts/shot.mjs <url> <out.png> [w=390] [h=844] [waitMs=800]` (uses installed Chrome, 2x DPR).
  Save shots in your scratchpad, then Read the PNGs to compare side by side. Iterate until they match.
- Do NOT use the in-app browser pane or Claude in Chrome (shared with other agents).

## Rules
- Node: prefix commands with `eval "$(fnm env)" &&`.
- Never run `npm install`; never edit package.json, vite.config.ts, tsconfig.json. Need a package/config change? Say so in your final report.
- Never run git commit/stash/checkout/reset. The orchestrator commits.
- Touch only the files/folders your task owns. Shared contracts (`src/*/types.ts`, `src/core/notes.ts`) are read-only unless your task owns them; if a contract is wrong, work around it and report.
- TypeScript strict. `npx tsc -b` must pass for your files (errors in files you don't own: ignore, mention).
- Tests: Vitest, colocated `*.test.ts(x)`. Run `npx vitest run <your paths>`.
- Comments only for non-obvious why; 1–2 lines max.
- Animate only transform/opacity. Every infinite ambient animation element gets class `amb` (global CSS disables them under reduced motion).
- Keyframes: put them in a CSS file in your own folder, prefixed with your area (e.g. `staff-wobble`), because boards define same-named keyframes differently.
- Touch targets ≥ 48px. No red X / fail states. No reading required to play.
- Final report: files created, what matches the board, any deviations + why, contract problems, anything unverified.

## Building blocks (Phase A, done — import, don't rebuild)
- `src/ui` (barrel): Keyboard, Staff (+ staffY, staffNoteX, STAFF_PRESETS), Stage, JungleTop, ScreenHeader, Card, IconButton, CtaButton, PillButton, PillToggle, ProgressDots, SpeechBubble, NoteTag, Chip, StarIcon, icons, `uiAnim` strings. Open `?dev=Kit`. Keyboard: pass `subNotation="hidden"` to get JStaff's empty 2nd label row.
- `src/characters`: Kiki, Leo, Ella, Momo, Frog, `Character`, `AnimalAvatar`, `ANIMALS`, critters (Butterfly, Firefly, Dragonfly, Ants, LilyPad, KikiFlying). Props: state/lookX/lookY/size/pulse/onClick. Open `?dev=Characters`.
- `src/fx`: `useFx().emit(event, {pitch, color, at, target, step, animal})` — the ONLY way to play SFX/feedback sounds and particles. Visual-only component motion: `src/fx/tokens.ts` variants + `motionSafe(v, useReducedMotion())`. `LeafWipe`, `ReduceMotionSync`. Open `?dev=FxKit`.
- `src/audio`: `audio.playNote/playChord/playSequence/voice('say.…'|'note.solfege.C')/music(track)`. Prompts/melodies the kid must hear (Kiki singing, chord preview) call audio directly; feedback goes through fx. Voice ids: public/audio/voice/manifest.json. Never import 'tone' directly.
- `src/core`: levels.ts (LEVELS, getLevel, keyLabels), rounds.ts (makeRounds, judge, nextExpected, promptPitches), scoring.ts (starsForMisses, shouldHint), journey.ts (JOURNEY, MODE_INFO, currentStop, isStopUnlocked…), songs, chords, stickers.
- `src/state/store.ts`: `useGameStore` { settings, progress, actions: { recordSession({mode, level, misses}) → SessionResult, setNotation, setSetting, markUnlockCelebrated, resetProgress } }. Nav: `useNav().go(route)`.
- Mode screen ends a session with: `const result = actions.recordSession(...)` then `go({ name: 'reward', result })`. Back button → `go({ name: 'map' })`.
- E2E: write `tests/e2e/<area>.spec.ts`; run against YOUR dev server: `PW_BASE_URL=http://localhost:<port> npx playwright test tests/e2e/<area>.spec.ts`.
