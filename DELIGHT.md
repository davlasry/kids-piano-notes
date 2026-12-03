# Delight spec — motion, sound, celebration

How the game should *feel*. Companion to [PLAN.md](PLAN.md).
Mocks: design canvas, row **C3 · Delight pass** (https://claude.ai/artifact/Kj2DEcLpyMUJvzLynsshqb). Open boards in Play with sound on.

## Principles
1. Every tap answers in < 50 ms: picture + sound (+ buzz on Android).
2. One game event = one animation + one sound + one haptic. Defined once in an event table, never ad hoc in modes.
3. Small joy per note, big party only at session end. Keeps celebrations meaningful.
4. No failure feedback. Wrong = wobble + soft "hmm?". After 2 misses the right key glows. Never red, never X, never buzzer.
5. The world is alive. Every character breathes and blinks. Foreground leaves sway. Kiki's eyes follow the key you tap.
6. Calm budget. Max 2 ambient loops per screen area. Nothing flashes > 3×/s (WCAG 2.3.1). Confetti ≤ 40 pieces.
7. Reduce motion = OS setting or in-app toggle. Loops stop, pops become 150 ms fades, confetti becomes a static glow.

## Motion tokens
| Token | Value | Use |
|---|---|---|
| `dur.press` | 90 ms down / 180 ms up | keys, pads, buttons |
| `dur.pop` | 240 ms | correct note, bubble, badge |
| `dur.wobble` | 420 ms | wrong answer, locked stop |
| `dur.hop` | 520 ms | frog hop, animal drop-in |
| `dur.starFly` | 700 ms | star → progress dot |
| `dur.screen` | 360 ms | leaf-wipe transition |
| `dur.party` | 1.6 s | confetti, fanfare |
| `dur.idle` | breathe 3 s, blink 3–6 s random, sway 4–6 s | ambient loops |
| `ease.snappy` | `cubic-bezier(.2,.8,.3,1)` | press, sparks, exits |
| `ease.bouncy` | `cubic-bezier(.3,1.6,.5,1)` | pops, stamps, arrivals |
| `ease.gentle` | `ease-in-out` | idle loops |

Squash & stretch on anything that lands: 1.25×0.75 on impact, 0.9×1.15 in the air.

## Event table
| Event | Visual | Sound | Haptic |
|---|---|---|---|
| Key / pad tap | key dips 6 px, lights in note color | piano sample of that note | 8 ms |
| Correct note | note head fills color + pop, 10-spark burst, name tag "Sol!" pops | note, then sparkle chime (+1 oct, 120 ms later) | 15 ms |
| Wrong note | key wobbles, character tilts head, bubble "Hmm… count the lines!" | the note pressed, then soft two-tone "hmm?" | none |
| Hint (2nd miss) | right key bottom glows, pulsing 1.2 s | none | none |
| New prompt | note drops onto staff with squash, bubble pops | pop | none |
| Feed | mouth chomps ×2, 8 crumbs | chomp + voice "Yum!" | 20 ms |
| Hop (melody) | frog arcs to stone, stone sinks, splash ring | boing up + splash | 10 ms |
| Chord complete | friends drop in one by one, then jump together, hearts float | 3-note strum, sustained | 20 ms |
| Star earned | star flies from note to next progress dot, dot bumps | ding, pitch rises per dot | none |
| Session end | dim, 30–40 confetti, card pops, 3 stars stamp in | fanfare + 3 rising dings | [30, 40, 30] |
| Sticker peel | backing peels off, sticker bounces in, shine sweep | peel rip + sparkle | 25 ms |
| Level unlock (map) | lock wobbles, bursts, stop pops in, double pulse ring | pop + mini fanfare | 25 ms |
| New animal unlocked | animal walks onto map, waves | animal call + fanfare | 25 ms |
| Locked stop tap | wobble | soft "clunk" | none |
| Character tap (idle) | chirp bounce, notes float from mouth | animal call | 8 ms |
| Screen change | two paper leaves sweep in/out | whoosh | none |
| Toggle (Do Re Mi ⇄ C D E, clef) | pill slides, labels flip | pop | none |

## Characters
- Style: paper-cut. Flat fills, 2–3 tones per animal, offset paper shadow, ink #1F3B2A eyes. Subtle paper-grain overlay (≈4 % noise).
- Rig (decided: **SVG + CSS first**): one inline SVG React component per animal, split into parts (body, head, eyes, pupils, beak/mouth, wings/arms) so each part animates on its own. Same technique as the mocks.
- States via a `state` prop: `idle` (breathe + random blink), `look` (pupils translate toward `lookX`), `talk` (mouth open/close on voice amplitude), `happy`, `hmm` (head tilt), `eat`, `celebrate`, `sleep`.
- Budget: ≤ 15 KB SVG per animal. Only `transform`/`opacity` animate.
- Later, optional: swap a single animal to Rive after M2 if it feels stiff. Same `state` prop, so modes don't change.

## Sound design
Layers and mix (relative to voice):

| Layer | Level | Notes |
|---|---|---|
| Voice | 0 dB | prompts, note names, catchphrases |
| Piano | −3 dB | Salamander samples C3–C6 |
| SFX | −9 dB | short, dry |
| Music | −18 dB | ducks a further −8 dB under voice and notes (80 ms attack, 400 ms release) |

- SFX are tuned to C major pentatonic so they never clash with the piano. Sparkle is pitched one octave above the note just played.
- Music: 3 loops (map, games, party). Marimba/kalimba + shaker, 90 BPM, C major, 60–90 s, seamless. On at low volume; parent can turn it off.
- Voice: warm actor, per-character catchphrases ("Yummy!", "Squawk!", "Hmm, try again!") + every note name in both notations.
- Formats: AAC `.m4a` (iOS) + `.ogg`, mono, 44.1 kHz. All SFX decoded to AudioBuffers on audio unlock → play latency < 20 ms.
- iOS silent switch mutes Web Audio: title screen shows a speaker hint ("Sound on for the best jungle").

SFX list (mocks synthesize these; app uses recorded or CC0 library sounds, e.g. Kenney, re-pitched to key):

| Name | Character | Length |
|---|---|---|
| `sparkle` | 5-note rising glass chime | 0.4 s |
| `hmm` | soft two-tone descending hum | 0.5 s |
| `pop` | wooden bubble pop | 0.12 s |
| `chomp` | two crunchy bites | 0.25 s |
| `hop` | rubbery boing up | 0.25 s |
| `splash` | small water plip | 0.4 s |
| `ding` | bell, pitch per progress step | 0.7 s |
| `peel` | sticker rip | 0.35 s |
| `whoosh` | paper leaf swish | 0.45 s |
| `clunk` | muted wooden knock | 0.2 s |
| `fanfare` | piano C–E–G–C + chord | 1.2 s |
| `call.*` | lion purr-roar, parrot chirp, elephant toot, monkey ooh-ooh, frog ribbit | 0.3–0.6 s |

## Haptics
`navigator.vibrate` on Android only (iOS Safari has no API; no fallback). Patterns in the event table. Off switch in parent settings.

## Ambient life
- Map: leaves sway, 2 butterflies, fireflies, path dashes march, current stop bobs with a double pulse ring, Play button breathes.
- Game screens: one swaying leaf + at most one critter, so the eye stays on the staff.
- Title: letters bob and each plays its note when tapped, parrot fly-by, Leo peeks from a bush.

## Transitions
- Leaf wipe between screens (360 ms).
- Shared element: the animal on a map card morphs into the game header (Motion `layoutId`).
- Reward card and buttons enter after the party settles (1.6 s), so the kid watches first.

## Implementation
- `src/fx/events.ts`: one table `GameEvent → { anim, sound, haptic }`. Modes emit events; they never call animation or audio code directly.
- `src/fx/`: `useFx()` → `fx.emit(event, { at, color, target })`. Helpers: `burst`, `starTo`, `confetti`, `wobble`, `pop`.
- Tools: Motion (pop, wobble, layout, page transitions), CSS keyframes (idle loops, characters), canvas-confetti (party, `disableForReducedMotion: true`).
- Animate only `transform` and `opacity`. ≤ 30 animating nodes at once. Spark/confetti DOM nodes are pooled.
- Perf budget: 60 fps on a 2019 mid-range Android (Moto G7 class). Lighthouse performance ≥ 90.
- Settings (parent gate): Sound effects, Music, Haptics, Reduce motion (defaults to OS).
- Tests: every `GameEvent` has a table entry (unit); reduced-motion emulation leaves no infinite animation (Playwright); visual snapshot of reward screen.

## Mock boards
| Board | Shows |
|---|---|
| C3 · Motion & sound kit | 9 tappable effect cards, timing, easing, sound palette, house rules |
| C3 · Title screen | tappable note letters, fly-by, peek, breathing Play |
| C3 · Session reward | sunburst, confetti, star stamps, sticker peel |
| C2 · Jungle map | ambient life, tappable stops (done/current/locked), animal calls |
| C2 · Feed Kiki | full loop: drop-in note, sparks, star fly, hint glow, wobble, end party |
| C2 · Frog bridge | hop arc, splash, song playback, victory jumps |
| C2 · Parrot echo | Kiki sings with flying notes, pads light, slots fill |
| C2 · Chord picnic | friends drop in, strum, group jump, hearts, ants |

Not yet upgraded: Meet the clefs, Fruit parade, Sticker book. They follow the same kit.

## Unresolved questions
- Who records voice, and in which languages?
- Music on by default, or off until a parent turns it on?
- Working title "Piano Jungle" on the title screen: keep?
- Haptics on by default?
