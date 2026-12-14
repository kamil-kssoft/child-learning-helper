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

const letterRounds = letters.map((letter, index) => {
  const count = index < 8 ? 2 : 3;
  const caseMatch = letter.mode === 'case';
  const answer = caseMatch ? letter.lower : letter.upper;
  const pool = letters.slice(0, Math.max(count, index + 1))
    .filter((entry) => caseMatch || entry.mode === 'initial')
    .map((entry) => caseMatch ? entry.lower : entry.upper);
  return {
    ...letter,
    id: `letter:${letter.upper}`,
    kind: 'letter',
    speech: getLetterLabel(letter.upper, 'pl'),
    answer,
    choices: makeChoices(answer, pool, count, index),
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
  ...syllables.map((speech, index) => ({
    id: `syllable:${speech}`,
    kind: 'syllable',
    speech,
    display: speech,
    answer: speech,
    choices: makeChoices(speech, syllables.slice(0, Math.max(3, index + 1)), 3, index),
  })),
  ...words.map(({ speech, display }, i) => ({
    id: `word:${speech}`,
    kind: 'word',
    speech,
    display,
    answer: speech,
    choices: makeChoices(speech, words.map((word) => word.speech), 3, i),
  })),
];

export function getFirstUnfinishedRound(completed) {
  return readingRounds.findIndex(({ id }) => !completed.includes(id));
}
