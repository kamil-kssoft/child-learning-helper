import { getItemLabel } from './content';
import { buildMemoryDeck, buildGameRounds } from './games';

test('Memory uses six different pictures, each on exactly two cards', () => {
  const deck = buildMemoryDeck();
  expect(deck).toHaveLength(12);
  const values = deck.map((item) => item.value);
  const unique = new Set(values);
  expect(unique.size).toBe(6);
  unique.forEach((value) => expect(values.filter((v) => v === value)).toHaveLength(2));
});

test.each(['picture-to-word', 'word-to-picture', 'odd-one-out', 'pattern', 'size'])(
  '%s has ten different tasks with four choices each',
  (mode) => {
    const rounds = buildGameRounds(mode);
    expect(rounds).toHaveLength(10);
    expect(new Set(rounds.map(({ target }) => target.value)).size).toBe(10);
    rounds.forEach(({ options }) => expect(options).toHaveLength(4));
  }
);

test.each(['picture-to-word', 'word-to-picture'])('%s has distinct pictures and names', (mode) => {
  buildGameRounds(mode).forEach(({ target, options, correctIndex }) => {
    expect(options[correctIndex]).toBe(target);
    expect(new Set(options.map(({ value }) => value)).size).toBe(4);
    ['pl', 'en', 'it'].forEach((locale) => {
      expect(new Set(options.map((item) => getItemLabel(item, locale))).size).toBe(4);
    });
  });
});

test('odd-one-out has one picture from outside the shared category', () => {
  buildGameRounds('odd-one-out').forEach(({ target, options, correctIndex }) => {
    expect(new Set(options.map(({ value }) => value)).size).toBe(4);
    expect(options[correctIndex]).toBe(target);
    const others = options.filter((item) => item !== target);
    expect(new Set(others.map(({ category }) => category)).size).toBe(1);
    expect(others[0].category).not.toBe(target.category);
  });
});

test('odd-one-out rejects a banana as a second answer among red pictures', () => {
  let draw = 0;
  // In the unfiltered generator these swaps put 🚒 first, choose fruits,
  // and move 🍒 next to 🍎 and 🍌 at the front of the fruit group.
  const random = jest.spyOn(Math, 'random').mockImplementation(() => {
    const index = draw++;
    return index === 0 || index === 32 ? 0 : index === 33 ? 0.3 : 0.999;
  });
  try {
    const rounds = buildGameRounds('odd-one-out');
    expect(rounds).toHaveLength(10);
    const fireTruck = rounds.find(({ target }) => target.value === '🚒');
    const red = ['🍎', '🍒', '🍓', '🚒'];
    const nonRed = fireTruck.options.filter(({ value }) => !red.includes(value));
    expect(nonRed).not.toHaveLength(1);
  } finally {
    random.mockRestore();
  }
});

test('pattern shows two full repeats and only one valid continuation', () => {
  buildGameRounds('pattern').forEach(({ sequence, options, correctIndex }) => {
    const [a, b] = sequence;
    expect(a).not.toBe(b);
    expect(sequence).toEqual([a, b, a, b]);
    expect(options[correctIndex]).toBe(a);
    expect(new Set(options.map(({ value }) => value)).size).toBe(4);
  });
});

test('size ordering uses the same picture and four clearly distinct sizes', () => {
  buildGameRounds('size').forEach(({ target, options }) => {
    options.forEach(({ item }) => expect(item).toBe(target));
    const sizes = options.map(({ scale }) => scale).sort((a, b) => a - b);
    expect(sizes).toEqual([0.3, 0.5, 0.75, 1]);
  });
});
