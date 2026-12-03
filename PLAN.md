# Kids Piano Notes — Implementation Plan

Mobile-first PWA game. Age 6. Learn piano notes (Do Re Mi ⇄ C D E) + basic chords.
Design canvas (3 directions): https://claude.ai/artifact/Kj2DEcLpyMUJvzLynsshqb
Chosen direction: **C Paper Jungle** (see "C2" rows on canvas). Theme layer still keeps it swappable.
Feel (motion, sound, celebration): **[DELIGHT.md](DELIGHT.md)** + canvas row "C3 · Delight pass".

## Delight (summary — full spec in DELIGHT.md)
- Every tap → picture + sound (+ Android buzz) < 50 ms. One event table drives all feedback
- Characters always alive: breathe, blink, eyes follow tapped key. SVG + CSS keyframes (decided); Rive only later, per animal, if needed
- Correct: note fills color, spark burst, chime, star flies to progress dot. Wrong: wobble + soft "hmm?", glow hint after 2 misses
- Session end only: confetti, 3 stars stamp in, sticker peel. Title screen letters play notes
- Sound layers: voice > piano > SFX > music (music ducks). SFX tuned to C pentatonic
- Reduce motion + sound/music/haptics toggles in parent settings. 60 fps on 2019 mid Android

## Visual direction (C2 Paper Jungle)
- Paper-cut layers: cream ground #F4EEDC, greens #CFE8B8 / #8CC77A / #4E9A5E / #2F6B45, ink #1F3B2A, CTA orange #FF8A3D
- Cards: #FFFDF6, offset "paper" shadow (`0 3px 0` + soft blur), slight rotation (±1–3°)
- Font: Nunito 700–900; music glyphs Noto Music (𝄞 𝄢)
- Cast = modes: Leo lion (find key), Kiki parrot (staff + echo), Ella elephant (listen/low notes), Momo monkey (chords + fruit parade), frog (melody bridge)
- Clef stories: Sol clef = snail curling round Sol line; Fa clef = two dots hugging Fa line; middle Do = "home tree" between clefs
- Key labels fade by level: both → one notation → color dot only → hidden

## Product rules (all directions)
- 1 note = 1 color everywhere: Do/C #FF5A5F · Re/D #FF9F1C · Mi/E #FFD23F · Fa/F #3DDC84 · Sol/G #2EC4B6 · La/A #4D96FF · Si/B #9B5DE5
- Notation setting: `solfege` | `letters` | `both` | `hidden` (hidden = later levels)
- Audio first: every key tap plays real piano sample; prompt also spoken
- No reading required to play. Icons + voice. Touch targets ≥ 48px, keys ≥ 44px wide
- No fail states, no timers in level 1. Wrong = gentle wobble + replay, never red X
- Session ≈ 5 rounds → reward (sticker/monster/planet). Short, ends on win
- Offline after first load. No accounts, no ads, no tracking. Progress in localStorage

## Game modes (in unlock order)
1. **Feed Leo / Find the key** — see name (+hear) → tap key. C4–B4 white keys
2. **Parrot echo / Listen** — Kiki sings 1→3 notes → kid repeats. Level 1: 3 big color pads; later full keyboard
3. **Meet the clefs** — short animated lesson (Sol clef, Fa clef, middle Do). Unlocks staff modes
4. **Feed Kiki / Read the staff** — treble (C4–B4) then bass (C3–B3) note → tap key. Clef toggle once both unlocked
5. **Frog bridge / Read a melody** — 4–6 note tune on staff (Mary had a little lamb, Twinkle, Frère Jacques) → each correct key = 1 hop
6. **Fruit parade / Reading speed** — notes scroll toward catch line; tap before Momo grabs. Speed up only after 5-in-a-row; miss = fruit rolls back, no game over
7. **Chord picnic** — chord shown stacked on staff ("snowman of notes") + seats on blanket; tap 3 keys. C, F, G (keyboard C4–D5, 9 keys), Am later. Then hear chord → pick; then happy (major) vs sad (minor)
8. Stretch: **Real piano** — mic pitch detection (single notes only) + Web MIDI where supported (not iOS)
Backlog ideas: high-or-low (elephant vs bird), clef sort (drag), missing note in ladder, free-play jungle with record/replay, daily 3-min "snack" mix.
Rewards: sticker book (animals, notes, clefs), not points.

Progression: each mode has levels (subset of notes: Do Re Mi → +Fa Sol → all 7). 3 stars per level. Next mode unlocks at N stars.

## Stack
- Vite + React 19 + TypeScript (strict)
- `vite-plugin-pwa` (Workbox, precache audio + fonts, installable manifest, iOS meta tags)
- Audio: Tone.js `Sampler` + Salamander Grand Piano samples (CC-BY 3.0, credit in About), C3–C6 subset, mp3+ogg; unlock AudioContext on first tap (iOS)
- Voice prompts: pre-generated audio clips per note/phrase (EN first, i18n-ready); no runtime TTS (offline + iOS unreliable)
- State: Zustand + `persist` (localStorage), versioned schema
- Animation: Motion (framer-motion) for pops/wobbles/layout/page transitions, CSS keyframes for idle loops, confetti via canvas-confetti
- Characters: inline SVG React components, layered parts (body, head, eyes, beak/mouth) animated with CSS keyframes + Motion; state via a `state` prop. Rive (`@rive-app/react-canvas`) is a later per-animal upgrade, not v1
- SFX + music: recorded/CC0 clips (m4a + ogg), decoded to AudioBuffers on unlock, played through Tone.js with ducking bus
- Staff rendering: hand-made SVG `Staff` (treble | bass, ledger lines, single note, chord stack, scrolling sequence). No VexFlow — range is C3–D5 only
- Keyboard component: configurable range (7 keys C4–B4, 9 keys C4–D5 for chords, C3–B3 for bass), label mode prop
- Mic pitch (stretch): `pitchy` (McLeod) on AudioWorklet/AnalyserNode
- Tests: Vitest (logic), Playwright (mobile viewport e2e), Lighthouse PWA check in CI
- Deploy: GitHub Pages or Vercel from `main`; GitHub Actions CI

## Architecture
```
src/
  core/        notes.ts (ids, colors, names, midi), chords.ts, levels.ts, scoring.ts  — pure, tested
  audio/       engine.ts (sampler, play note/chord, unlock), voice.ts, sfx.ts, music.ts (loops + ducking), haptics.ts
  fx/          events.ts (GameEvent → anim + sound + haptic), useFx.ts, Burst, StarFly, Confetti, LeafWipe, motion tokens
  characters/  SVG component per animal, `state` prop (idle/look/talk/happy/hmm/eat/celebrate/sleep), shared keyframes
  input/       touch keyboard events, mic.ts, midi.ts (stretch) → unified `onNotePlayed(noteId)`
  state/       store.ts (settings, progress, rewards), migrations.ts
  theme/       tokens.ts + per-direction skin (colors, fonts, character components)
  ui/          Keyboard, Staff, NoteBadge, NotationToggle, ProgressDots, RewardModal, Button
  modes/       FindKey/, Echo/, ClefLesson/, ReadStaff/, FrogBridge/, FruitParade/, ChordPicnic/  — each: useRound() hook + Screen
  screens/     Title, Map, Settings (parent gate), Reward (session end), StickerBook
  pwa/         manifest, icons, update prompt
```
Contract between modes and core: `Round { prompt: NoteId|ChordId, choices: NoteId[], expected: NoteId[] }` + `judge(input) → 'correct'|'partial'|'wrong'`.
Contract between modes and feel: modes call `fx.emit(GameEvent, { at, color, target })` only; never animate or play SFX directly.

## Team: orchestrator + sub-agents
Orchestrator owns: repo scaffold, `core/` types contract, integration, merges, final QA. Sub-agents own disjoint folders; each ships a PR with tests.

| WP | Owner | Scope (files) | Depends on | Done when |
|---|---|---|---|---|
| 0 | Orchestrator | Scaffold Vite/TS/lint/Vitest/Playwright/CI, `core/notes.ts` + types contract | — | `npm run build/test` green in CI |
| 1 | Agent Audio | `audio/*`, sample assets, voice clip list + generation script | 0 | note/chord plays < 50ms latency on iOS Safari + Android Chrome, works offline |
| 2 | Agent UI-Kit | `ui/*`, `theme/*` (chosen direction) | 0 + direction pick | Storybook-lite page renders all components at 360–430px |
| 3 | Agent Game-Logic | `core/levels.ts`, `scoring.ts`, `chords.ts`, `state/*` | 0 | unit tests: level gen, unlocks, persist + migration |
| 4a | Agent Modes-Notes | `modes/FindKey`, `Echo`, `ClefLesson`, `ReadStaff` | 1, 2, 3 | each mode playable end-to-end, e2e test per mode |
| 4b | Agent Modes-Reading | `modes/FrogBridge`, `FruitParade` | 1, 2, 3 | same |
| 4c | Agent Modes-Chords | `modes/ChordPicnic` | 1, 2, 3 | same |
| 5 | Agent Shell+PWA | `screens/*`, routing, `pwa/*`, parent gate settings | 2, 3 | installable, offline, Lighthouse PWA pass |
| 6 | Agent QA | Playwright suites, device matrix checklist, a11y (contrast, labels) | 4, 5 | report + fixed blockers |
| 2b | Agent FX/Delight | `fx/*`, `audio/sfx.ts`, `audio/music.ts`, `audio/haptics.ts`, SFX/music assets | 1, 2 | every GameEvent in table, kit board reproduced in Storybook-lite, 60 fps on Moto G7-class, reduced-motion e2e green |
| 2c | Agent Characters | `characters/*` (SVG + CSS) | 2 | 5 animals with all 8 states, match mock boards, ≤ 15 KB SVG per animal, reduced-motion safe |
| 7 | Agent Mic/MIDI (stretch) | `input/mic.ts`, `input/midi.ts` | 1, 4 | detects C4–B4 from real piano ≥ 90% in quiet room |

Parallelism: WP1/2/3 parallel after WP0. WP2b/2c start once WP1/2 land, parallel with WP4/5. WP6 last. WP7 optional.

## Milestones
- M1: Title + jungle map + Feed Leo + sound + core FX (press, correct, wrong, star, session party, sticker peel) + offline PWA (WP0–5 minimal, 2b core)
- M2: Parrot echo, Meet the clefs, Feed Kiki (treble then bass), sticker book
- M3: Frog bridge + Fruit parade
- M4: Chord picnic (C F G → Am, major vs minor)
- M5: Real piano via mic / MIDI

## Risks
- iOS: AudioContext unlock, silent switch mutes Web Audio, PWA storage eviction → keep progress small, warn parent
- Sample size: keep precache < 10 MB (only needed octave range)
- Mic pitch on phone speakers/room noise → stretch only, single notes only
- Overstimulation: too much motion distracts from the staff → calm budget + party only at session end (DELIGHT.md)
- Low-end Android jank from particles → transform/opacity only, pooled nodes, perf budget in CI
- SVG+CSS characters look stiffer than a pro rig → keep squash/stretch + eye tracking; revisit Rive per animal after M2 if kids don't engage

## Unresolved questions
- Voice language(s): English, Hebrew, French? Solfège "Si" vs "Ti"?
- Bass clef in v1 (M2) or later? Grand staff (both at once) ever?
- Songs for Frog bridge: which ones the kids know?
- Multiple kid profiles?
- Parent gate needed (settings behind "hold 3s" / simple math)?
- Hosting: GitHub Pages vs Vercel?
- Real piano at home → prioritize mic mode earlier?
- Who records voice? Music on by default? Haptics on by default?
- Working title "Piano Jungle" ok?

## Steps
1. Answer open questions
2. WP0 scaffold + core contract (orchestrator)
3. WP1, WP2, WP3 in parallel
4. WP4, WP5, WP2b, WP2c in parallel → M1 release
5. Iterate M2, M3 with same agents
6. WP6 QA pass per milestone; WP7 if time
