#!/usr/bin/env node
// Generates voice clips with macOS `say` + `afconvert` into public/audio/voice/ (mono AAC .m4a) and a manifest.
// Usage: node scripts/gen-voice.mjs [--voice "Samantha"] [--rate 170]
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public/audio/voice');
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : dflt;
};
const VOICE = arg('voice', 'Samantha');
const RATE = arg('rate', '165');
const BITRATE = 32000;

// Spelled phonetically: `say` reads "Do" as "doo" and "Sol" as "S.O.L.".
const SOLFEGE = { C: 'Doh', D: 'Ray', E: 'Mee', F: 'Fah', G: 'Sole', A: 'Lah', B: 'See' };

const PHRASES = {
  squawk: 'Squawk!',
  squawkWhichNote: 'Squawk! Which note is this?',
  iWantThisNote: 'I want this note!',
  yum: 'Yum!',
  crunchyYum: 'Crunchy! Yum!',
  yummyMore: 'Yummy! More!',
  hmmCountTheLines: 'Hmm… count the lines!',
  hmmNotThatOne: 'Hmm, not that one…',
  hmmTryAgain: 'Hmm, try again!',
  psstLookForTheGlow: 'Psst… look for the glow!',
  rightNote: 'Right note!',
  listen: 'Listen…',
  yourTurn: 'Your turn!',
  perfectEcho: 'Perfect echo!',
  singBack: 'Sing back what Kiki sang!',
  kikiWillSing: 'Kiki will sing three notes.',
  youCrossed: 'You crossed!',
  hopAcross: 'Play the notes to hop across!',
  picnicTime: 'Picnic time!',
  feedLeo: 'Feed Leo the lion!',
  feedKiki: 'Feed Kiki!',
  kikiIsFull: 'Kiki is full!',
  catchTheFruit: 'Catch each fruit before Momo grabs it!',
  meetTheClefs: 'Meet the clefs!',
  doIsTheHomeTree: 'Doh is the home tree.',
  middleDo: 'Middle Doh sits right between both clefs.',
  greatJob: 'Great job!',
  party: 'Party!',
  newSticker: 'New sticker!',
  peelMe: 'Peel me!',
  tapTheLetters: 'Tap the letters!',
  soundOn: 'Sound on for the best jungle!',
};

const clips = {};
for (const [id, text] of Object.entries(SOLFEGE)) clips[`note.solfege.${id}`] = text;
for (const id of Object.keys(SOLFEGE)) clips[`note.letter.${id}`] = `[[char LTRL]]${id}[[char NORM]]`;
for (const [key, text] of Object.entries(PHRASES)) clips[`say.${key}`] = text;

mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (f.endsWith('.m4a')) unlinkSync(join(outDir, f));
const tmp = mkdtempSync(join(tmpdir(), 'gen-voice-'));
const manifest = { voice: VOICE, clips: {} };
let total = 0;
try {
  for (const [clip, text] of Object.entries(clips)) {
    const file = `${clip}.m4a`;
    const aiff = join(tmp, `${clip}.aiff`);
    execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', aiff, '--data-format=BEI16@44100', text]);
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac@44100', '-b', String(BITRATE), '-c', '1', aiff, join(outDir, file)]);
    const size = statSync(join(outDir, file)).size;
    total += size;
    manifest.clips[clip] = { file, text: text.replace(/\[\[[^\]]*\]\]/g, '') };
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`${Object.keys(clips).length} clips, voice "${VOICE}", total ${(total / 1024).toFixed(1)} KB`);
if (total > 1.5 * 1024 * 1024) {
  console.error('Voice clips exceed 1.5 MB budget');
  process.exit(1);
}
