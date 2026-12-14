import { buildQuizRound } from '../utils/arrayUtils';

export const MATH_LEVELS = [
  { min: 1, max: 5 },
  { min: 0, max: 10 },
];

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function createMathRound({ min, max }, index) {
  switch (index % 4) {
    case 0: {
      const answer = randomBetween(min, max);
      const values = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return { kind: 'count', answer, options: buildQuizRound(values, answer, 3).items };
    }
    case 1: {
      const comparison = Math.floor(index / 4);
      const prompt = comparison % 2 === 0 ? 'more' : 'fewer';
      const answer = ['left', 'right', 'equal'][comparison % 3];
      if (answer === 'equal') {
        const size = randomBetween(min, max);
        return { kind: 'compare', prompt, answer, left: size, right: size };
      }
      const small = randomBetween(min, max - 1);
      const large = randomBetween(small + 1, max);
      const leftIsLarger = (answer === 'left') === (prompt === 'more');
      return { kind: 'compare', prompt, answer, left: leftIsLarger ? large : small, right: leftIsLarger ? small : large };
    }
    case 2: {
      const start = randomBetween(min, max - 1);
      const answer = randomBetween(start + 1, max);
      return { kind: 'add', start, answer, amount: answer - start };
    }
    default: {
      const start = randomBetween(min + 1, max);
      const answer = randomBetween(min, start - 1);
      return { kind: 'subtract', start, answer, amount: start - answer };
    }
  }
}
