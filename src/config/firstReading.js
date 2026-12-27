import { getLetterLabel } from './content';

export const FIRST_READING_PATH = '/first-reading';
export const FIRST_READING_PROGRESS = 'first-reading';

// Familiar letters first, then less frequent letters and the loan letters.
// Use case matching where the picture cannot cue a distinct initial sound.
const letters = [
  ['A', '🍍', 'ananas'],
  ['O', '👁️', 'oko'],
  ['M', '🐭', 'mysz'],
  ['T', '🐯', 'tygrys'],
  ['L', '🦁', 'lew'],
  ['K', '🐱', 'kot'],
  ['S', '🦉', 'sowa'],
  ['D', '🏠', 'dom'],
  ['B', '🍌', 'banan'],
  ['P', '🍅', 'pomidor'],
  ['E', '🖥️', 'ekran'],
  ['I', '🪡', 'igła'],
  ['U', '👂', 'ucho'],
  ['N', '👃', 'nos'],
  ['R', '🚲', 'rower'],
  ['F', '🦭', 'foka'],
  ['G', '🍐', 'gruszka'],
  ['H', '🚁', 'helikopter'],
  ['J', '🍎', 'jabłko'],
  ['C', '🍋', 'cytryna'],
  ['W', '🌋', 'wulkan'],
  ['Z', '🦓', 'zebra'],
  ['Y', '🐟', 'ryby', 'case'],
  ['Ł', '🥄', 'łyżka'],
  ['Ć', '🤸', 'ćwiczenia'],
  ['Ś', '🐌', 'ślimak'],
  ['Ż', '🐸', 'żaba'],
  ['Ź', '🐴', 'źrebak'],
  ['Ó', '8️⃣', 'ósemka', 'case'],
  ['Ą', '🐍', 'wąż', 'case'],
  ['Ę', '✋', 'ręka', 'case'],
  ['Ń', '🐘', 'słoń', 'case'],
  ['Q', '❓', 'quiz', 'case'],
  ['V', '🚐', 'van', 'case'],
  ['X', '🚕', 'taxi', 'case'],
].map(([upper, picture, word, mode = 'initial']) => ({
  upper, lower: upper.toLowerCase(), picture, word, mode,
}));

function makeChoices(answer, pool, count, position) {
  const choices = pool.filter((entry) => entry !== answer).slice(-(count - 1));
  choices.splice(position % count, 0, answer);
  return choices;
}

const letterRounds = letters.map((letter) => {
  const caseMatch = letter.mode === 'case';
  return {
    ...letter,
    id: `letter:${letter.upper}`,
    kind: 'letter',
    speech: getLetterLabel(letter.upper, 'pl'),
    answer: caseMatch ? letter.lower : letter.upper,
  };
});

const syllables = ['ma', 'la', 'ta', 'pa', 'mu', 'to', 'no', 'mi', 'ko', 'ry'];
const words = [
  { speech: 'mama', display: 'ma–ma' },
  { speech: 'mapa', display: 'ma–pa' },
  { speech: 'lato', display: 'la–to' },
];

export const readingRounds = [
  ...letterRounds,
  ...syllables.map((speech) => ({
    id: `syllable:${speech}`,
    kind: 'syllable',
    speech,
    display: speech,
    answer: speech,
  })),
  ...words.map(({ speech, display }) => ({
    id: `word:${speech}`,
    kind: 'word',
    speech,
    display,
    answer: speech,
  })),
];

function choicePool(round, index, requestedCount) {
  if (round.kind === 'letter') {
    const caseMatch = round.mode === 'case';
    const matching = letters.filter((entry) => caseMatch || entry.mode === 'initial');
    const seen = letters.slice(0, index + 1)
      .filter((entry) => caseMatch || entry.mode === 'initial');
    const poolSize = Math.min(matching.length, Math.max(requestedCount, seen.length, 2));
    return matching.slice(0, poolSize).map((entry) => (caseMatch ? entry.lower : entry.upper));
  }
  if (round.kind === 'syllable') {
    const syllableIndex = index - letterRounds.length;
    const poolSize = Math.min(syllables.length, Math.max(requestedCount, syllableIndex + 1, 2));
    return syllables.slice(0, poolSize);
  }
  return words.map((word) => word.speech);
}

export function getReadingChoices(round, requestedCount) {
  const index = readingRounds.findIndex(({ id }) => id === round.id);
  const pool = choicePool(round, index, requestedCount);
  const count = Math.min(Math.max(requestedCount, 2), pool.length);
  return makeChoices(round.answer, pool, count, index);
}

export function getFirstUnfinishedRound(completed) {
  return readingRounds.findIndex(({ id }) => !completed.includes(id));
}
