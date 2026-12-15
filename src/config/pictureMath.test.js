import { createMathRound, MATH_LEVELS } from './pictureMath';

test.each(MATH_LEVELS)('all round types respect the $min–$max range', (level) => {
  const { min, max } = level;
  const inRange = (value) => {
    expect(value).toBeGreaterThanOrEqual(min);
    expect(value).toBeLessThanOrEqual(max);
  };
  const comparisons = new Set();
  for (let index = 0; index < 24; index += 1) {
    const round = createMathRound(level, index);
    expect(round.kind).toBe(['count', 'compare', 'add', 'subtract'][index % 4]);
    switch (round.kind) {
      case 'count':
        expect(new Set(round.options).size).toBe(3);
        round.options.forEach(inRange);
        expect(round.options).toContain(round.answer);
        break;
      case 'compare': {
        inRange(round.left);
        inRange(round.right);
        const leftWins = round.prompt === 'more' ? round.left > round.right : round.left < round.right;
        expect(round.answer).toBe(round.left === round.right ? 'equal' : leftWins ? 'left' : 'right');
        comparisons.add(`${round.prompt}:${round.answer}`);
        break;
      }
      default:
        inRange(round.start);
        inRange(round.answer);
        expect(round.amount).toBeGreaterThan(0);
        expect(round.answer).toBe(round.start + (round.kind === 'add' ? round.amount : -round.amount));
    }
  }
  expect(comparisons.size).toBe(6);
});

test('the 0–10 level includes both endpoints for sets and arithmetic results', () => {
  const random = jest.spyOn(Math, 'random').mockReturnValue(0);
  try {
    expect(createMathRound(MATH_LEVELS[1], 0).answer).toBe(0);
    expect(createMathRound(MATH_LEVELS[1], 3)).toMatchObject({ start: 1, amount: 1, answer: 0 });
    random.mockReturnValue(0.99);
    expect(createMathRound(MATH_LEVELS[1], 0).answer).toBe(10);
    expect(createMathRound(MATH_LEVELS[1], 2)).toMatchObject({ start: 9, amount: 1, answer: 10 });
  } finally {
    random.mockRestore();
  }
});
