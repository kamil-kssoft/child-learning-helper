import { animalItems, clothesItems, fruitItems, instrumentItems, vehicleItems } from './content';
import { shuffleArray } from '../utils/arrayUtils';

export const gameModes = [
  { id: 'memory', icon: '🃏' },
  { id: 'picture-to-word', icon: '🖼️➡️🔊', needsSound: true },
  { id: 'word-to-picture', icon: '🔊➡️🖼️', needsSound: true },
  { id: 'odd-one-out', icon: '🔍' },
  { id: 'pattern', icon: '🔁' },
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

export function buildMemoryDeck() {
  const pictures = shuffleArray(allPictures).slice(0, 6);
  return shuffleArray([...pictures, ...pictures]);
}

function chooseOptions(target, others) {
  const options = shuffleArray([target, ...others]);
  return { target, options, correctIndex: options.indexOf(target) };
}

export function buildGameRounds(mode) {
  const pool = mode === 'odd-one-out' ? allPictures.filter(({ category }) => category !== 'animals') : allPictures;
  return shuffleArray(pool).slice(0, ROUND_COUNT).map((target) => {
    if (mode === 'size') {
      return {
        target,
        options: shuffleArray([0.3, 0.5, 0.75, 1].map((scale) => ({ item: target, scale }))),
      };
    }

    if (mode === 'odd-one-out') {
      // Keep all four pictures in the same visual format: a photo among emoji
      // (or vice versa) would give a clue unrelated to the category.
      const candidates = Object.keys(groups).filter((key) => key !== 'animals' && key !== target.category);
      const [category] = shuffleArray(candidates);
      return chooseOptions(target, shuffleArray(groups[category]).slice(0, 3));
    }

    const others = shuffleArray(groups[target.category].filter((item) => item !== target)).slice(0, 3);
    const round = chooseOptions(target, others);
    if (mode === 'pattern') {
      const [b] = others;
      return { ...round, sequence: [target, b, target, b] };
    }
    return round;
  });
}
