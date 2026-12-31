import { animalItems, clothesItems, fruitItems, instrumentItems, vehicleItems } from './content';
import { shuffleArray } from '../utils/arrayUtils';

export const gameModes = [
  { id: 'memory', icon: '🃏' },
  { id: 'picture-to-word', icon: '🖼️➡️🔊', needsSound: true },
  { id: 'word-to-picture', icon: '🔊➡️🖼️', needsSound: true },
  { id: 'odd-one-out', icon: '🔍' },
  { id: 'size', icon: '•➡️●' },
];

// Prefer familiar categories with clear boundaries; avoid pairs of categories
// with overlapping concepts, such as fruits and vegetables or vehicles and sports.
const groups = Object.fromEntries(Object.entries({
  animals: animalItems,
  clothes: clothesItems,
  fruits: fruitItems,
  instruments: instrumentItems,
  vehicles: vehicleItems,
}).map(([category, items]) => [
  category,
  items.map((item) => ({ ...item, category })),
]));
const allPictures = Object.values(groups).flat();
const ROUND_COUNT = 10;

// Prominent colours in common emoji designs and familiar secondary groupings.
// Each trait can single out a picture either by being present or by being absent.
const oddOneOutTraits = [
  '🍎 🍓 🍉 🍒 🚗 🚂 🚒 🎸 🥁 🪗', // red
  '🍌 🍐 🚌 🎺 🎷', // yellow or gold
  '🍐 🍉', // green
  '👕 👖 🧥 👗 🧢 🚢 ✈️ 🚁 🚲', // blue
  '🍇 👗', // purple
  '🍊 🧥 🎻', // orange
  '🎸 🎻 🥁 🪈', // brown
  '👟 ✈️ 🚢 🎹 🪗', // white
  '👕 🧥 👗', // worn on the upper body
  '🧦 👟', // worn on the feet
  '✈️ 🚁', // flies
  '🚗 🚌 🚂 🚲 🚒', // rolls on wheels
  '🎸 🎻', // strings
  '🪈 🎺 🎷 🪗', // reed or wind
].map((trait) => new Set(trait.split(' ')));

function isUnambiguous(target, others) {
  return oddOneOutTraits.every((trait) => {
    const matches = others.filter(({ value }) => trait.has(value)).length;
    const total = matches + Number(trait.has(target.value));
    if (total === 1) return matches === 0;
    if (total === 3) return matches === 3;
    return true;
  });
}

function buildOddOneOutOptions() {
  // Keep the visual format consistent (emoji only) and enumerate triples
  // before sampling so unlucky random draws cannot leave a round incomplete.
  const emojiGroups = Object.entries(groups).filter(([category]) => category !== 'animals');
  const triples = emojiGroups.flatMap(([, items]) => items.flatMap((first, i) => {
    const remaining = items.slice(i + 1);
    return remaining.flatMap((second, j) =>
      remaining.slice(j + 1).map((third) => [first, second, third]));
  }));

  return new Map(emojiGroups.flatMap(([, items]) => items).flatMap((target) => {
    const choices = triples.filter((others) =>
      others[0].category !== target.category && isUnambiguous(target, others));
    return choices.length ? [[target, choices]] : [];
  }));
}

const oddOneOutOptions = buildOddOneOutOptions();

export const MEMORY_BOARDS = [
  { id: 'small', pairs: 6 },
  { id: 'large', pairs: 8 },
];

// Long enough to memorise both pictures before a missed pair turns back over.
export const MEMORY_PEEK_MS = 1500;

export function buildMemoryDeck(pairCount = MEMORY_BOARDS[0].pairs) {
  const pictures = shuffleArray(allPictures).slice(0, pairCount);
  return shuffleArray([...pictures, ...pictures]);
}

function chooseOptions(target, others) {
  const options = shuffleArray([target, ...others]);
  return { target, options, correctIndex: options.indexOf(target) };
}

export function buildGameRounds(mode) {
  const pool = mode === 'odd-one-out' ? [...oddOneOutOptions.keys()] : allPictures;
  return shuffleArray(pool).slice(0, ROUND_COUNT).map((target) => {
    if (mode === 'size') {
      return {
        target,
        options: shuffleArray([0.3, 0.5, 0.75, 1].map((scale) => ({ item: target, scale }))),
      };
    }

    if (mode === 'odd-one-out') {
      const choices = oddOneOutOptions.get(target);
      return chooseOptions(target, choices[Math.floor(Math.random() * choices.length)]);
    }

    const others = shuffleArray(groups[target.category].filter((item) => item !== target)).slice(0, 3);
    return chooseOptions(target, others);
  });
}
