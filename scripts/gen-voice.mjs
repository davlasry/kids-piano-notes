// Generates voice clips per language with macOS `say` + `afconvert` into public/audio/voice/<lang>/ (mono AAC .m4a) plus a manifest each.
// Usage: node scripts/gen-voice.mjs [--lang he] [--rate 165]
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : dflt;
};
const RATE = arg('rate', '165');
const BITRATE = 32000;
const LETTER_VOICE = 'Samantha';

const LANGS = {
  en: {
    voice: 'Samantha',
    // Spelled phonetically: `say` reads "Do" as "doo" and "Sol" as "S.O.L.".
    solfege: { C: 'Doh', D: 'Ray', E: 'Mee', F: 'Fah', G: 'Sole', A: 'Lah', B: 'See' },
    phrases: {
      squawkWhichNote: 'Squawk! Which note is this?',
      yummyMore: 'Yummy! More!',
      hmmTryAgain: 'Hmm, try again!',
      listen: 'Listen…',
      yourTurn: 'Your turn!',
      perfectEcho: 'Perfect echo!',
      kikiWillSing: 'Kiki will sing. Listen, then play it back!',
      hopAcross: 'Play the notes to hop across!',
      picnicTime: 'Picnic time! Play the chord!',
      feedLeo: 'Feed Leo! Tap the key for this note.',
      feedKiki: 'Feed Kiki! Which note is on the lines?',
      kikiIsFull: 'Kiki is full!',
      catchTheFruit: 'Catch each fruit before Momo grabs it!',
      meetTheClefs: 'Meet the clefs!',
      doIsTheHomeTree: 'Doh is the home tree.',
      middleDo: 'Middle Doh sits right between both clefs.',
      greatJob: 'Great job!',
      newSticker: 'New sticker!',
      peelMe: 'Peel me!',
      tapTheLetters: 'Tap the letters!',
      welcome: 'Piano Jungle! Press the big button to play.',
      pickLevel: 'Press the big orange button to play!',
      stickerBook: 'Your sticker book!',
    },
  },
  // Niqqud pins the vowels: bare פה reads "po", not the note "fa".
  he: {
    voice: 'Carmit',
    solfege: { C: 'דוֹ', D: 'רֵה', E: 'מִי', F: 'פָה', G: 'סוֹל', A: 'לָה', B: 'סִי' },
    phrases: {
      squawkWhichNote: 'סקוואק! איזה תו זה?',
      yummyMore: 'יאמי! עוד!',
      hmmTryAgain: 'הממ, נסו שוב!',
      listen: 'הקשיבו…',
      yourTurn: 'תורכם!',
      perfectEcho: 'הד מושלם!',
      kikiWillSing: 'קיקי ישיר. הקשיבו, ואז נגנו בחזרה!',
      hopAcross: 'נגנו את התווים כדי לקפוץ על האבנים!',
      picnicTime: 'פיקניק! נגנו את האקורד!',
      feedLeo: 'האכילו את ליאו! לחצו על הקליד של התו.',
      feedKiki: 'האכילו את קיקי! איזה תו על הקווים?',
      kikiIsFull: 'קיקי שבע!',
      catchTheFruit: 'תפסו כל פרי לפני שמומו לוקח אותו!',
      meetTheClefs: 'בואו נכיר את המפתחות!',
      doIsTheHomeTree: 'דוֹ הוא עץ הבית.',
      middleDo: 'דוֹ האמצעי יושב בדיוק בין שני המפתחות.',
      greatJob: 'כל הכבוד!',
      newSticker: 'מדבקה חדשה!',
      peelMe: 'קלפו אותי!',
      tapTheLetters: 'לחצו על האותיות!',
      welcome: 'ג׳ונגל הפסנתר! לחצו על הכפתור הגדול כדי לשחק.',
      pickLevel: 'לחצו על הכפתור הכתום הגדול כדי לשחק!',
      stickerBook: 'אלבום המדבקות שלכם!',
    },
  },
  fr: {
    voice: 'Thomas',
    solfege: { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' },
    phrases: {
      squawkWhichNote: 'Croâ ! C’est quelle note ?',
      yummyMore: 'Miam ! Encore !',
      hmmTryAgain: 'Hmm, essaie encore !',
      listen: 'Écoute…',
      yourTurn: 'À toi !',
      perfectEcho: 'Écho parfait !',
      kikiWillSing: 'Kiki va chanter. Écoute, puis rejoue !',
      hopAcross: 'Joue les notes pour sauter sur les pierres !',
      picnicTime: 'Pique-nique ! Joue l’accord !',
      feedLeo: 'Nourris Léo ! Touche la touche de cette note.',
      feedKiki: 'Nourris Kiki ! Quelle note est sur les lignes ?',
      kikiIsFull: 'Kiki n’a plus faim !',
      catchTheFruit: 'Attrape chaque fruit avant Momo !',
      meetTheClefs: 'Voici les clés !',
      doIsTheHomeTree: 'Do, c’est l’arbre maison.',
      middleDo: 'Le do du milieu est pile entre les deux clés.',
      greatJob: 'Bravo !',
      newSticker: 'Nouvel autocollant !',
      peelMe: 'Décolle-moi !',
      tapTheLetters: 'Touche les lettres !',
      welcome: 'Piano Jungle ! Appuie sur le gros bouton pour jouer.',
      pickLevel: 'Appuie sur le gros bouton orange pour jouer !',
      stickerBook: 'Ton album d’autocollants !',
    },
  },
};

function generate(lang, cfg) {
  const outDir = join(root, 'public/audio/voice', lang);
  const clips = {};
  for (const [id, text] of Object.entries(cfg.solfege)) clips[`note.solfege.${id}`] = [cfg.voice, text];
  for (const id of Object.keys(cfg.solfege)) clips[`note.letter.${id}`] = [LETTER_VOICE, `[[char LTRL]]${id}[[char NORM]]`];
  for (const [key, text] of Object.entries(cfg.phrases)) clips[`say.${key}`] = [cfg.voice, text];

  mkdirSync(outDir, { recursive: true });
  for (const f of readdirSync(outDir)) if (f.endsWith('.m4a')) unlinkSync(join(outDir, f));
  const tmp = mkdtempSync(join(tmpdir(), 'gen-voice-'));
  const manifest = { voice: cfg.voice, clips: {} };
  let total = 0;
  try {
    for (const [clip, [voice, text]] of Object.entries(clips)) {
      const file = `${clip}.m4a`;
      const aiff = join(tmp, `${clip}.aiff`);
      execFileSync('say', ['-v', voice, '-r', RATE, '-o', aiff, '--data-format=BEI16@44100', text]);
      execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac@44100', '-b', String(BITRATE), '-c', '1', aiff, join(outDir, file)]);
      total += statSync(join(outDir, file)).size;
      manifest.clips[clip] = { file, text: text.replace(/\[\[[^\]]*\]\]/g, '') };
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`${lang}: ${Object.keys(clips).length} clips, voice "${cfg.voice}", total ${(total / 1024).toFixed(1)} KB`);
  if (total > 1.5 * 1024 * 1024) {
    console.error(`${lang}: voice clips exceed 1.5 MB budget`);
    process.exit(1);
  }
}

const only = arg('lang', null);
for (const [lang, cfg] of Object.entries(LANGS)) if (!only || only === lang) generate(lang, cfg);
