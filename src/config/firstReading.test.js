import { getLetterLabel } from './content';
import { readingRounds, getFirstUnfinishedRound, getReadingChoices } from './firstReading';

const letters = readingRounds.filter(({ kind }) => kind === 'letter');

it('covers the 32 Polish letters in both cases plus Q, V and X', () => {
  const expected = [...'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻQVX'];
  expect(letters.map(({ upper }) => upper).sort()).toEqual(expected.sort());
  for (const { upper, lower, speech } of letters) {
    expect(lower).toBe(upper.toLowerCase());
    expect(speech).toBe(getLetterLabel(lower, 'pl'));
  }
  expect(['ą', 'ć', 'ę', 'ł', 'ń', 'ó', 'ś', 'ź', 'ż'].map(
    (letter) => getLetterLabel(letter, 'pl')
  )).toEqual(['ą', 'cie', 'ę', 'eł', 'eń', 'o z kreską', 'eś', 'ziet', 'żet']);
});

it('uses illustrated examples without treating a medial letter or a loan spelling as an initial sound', () => {
  for (const round of letters) {
    expect(round.picture).toBeTruthy();
    expect(round.word).toContain(round.lower);
    if (round.mode === 'initial') {
      expect(round.word.startsWith(round.lower)).toBe(true);
    }
  }
  expect(letters.filter(({ mode }) => mode === 'case').map(({ upper }) => upper))
    .toEqual(expect.arrayContaining([...'ĄĘŃÓQVX']));
});

it('moves from simple letter choices to syllables and then words with unique answers', () => {
  const syllables = readingRounds.filter(({ kind }) => kind === 'syllable');
  const words = readingRounds.filter(({ kind }) => kind === 'word');
  expect(syllables.length).toBeGreaterThanOrEqual(10);
  expect(words).toContainEqual(expect.objectContaining({ answer: 'mama', display: 'ma–ma' }));
  expect(readingRounds).toEqual([...letters, ...syllables, ...words]);
  expect(new Set(readingRounds.map(({ id }) => id)).size).toBe(readingRounds.length);
  for (const { answer, speech } of readingRounds) {
    expect(speech).toBeTruthy();
    expect(answer).toBeTruthy();
  }
});

it('builds quiz choices from the requested count and caps them at the available pool', () => {
  expect(getReadingChoices(readingRounds[0], 2)).toHaveLength(2);
  expect(getReadingChoices(readingRounds[0], 4)).toHaveLength(4);
  expect(getReadingChoices(readingRounds[0], 6)).toHaveLength(6);
  expect(getReadingChoices(readingRounds.at(-1), 6)).toHaveLength(3);

  for (const round of readingRounds) {
    for (const requested of [2, 4, 6]) {
      const choices = getReadingChoices(round, requested);
      expect(choices.filter((choice) => choice === round.answer)).toHaveLength(1);
      expect(new Set(choices).size).toBe(choices.length);
      expect(choices.length).toBeGreaterThanOrEqual(2);
      expect(choices.length).toBeLessThanOrEqual(requested);
    }
  }
});

it('resumes at the first unanswered round and does not count unrelated old progress', () => {
  const [first, second, third] = readingRounds;
  expect(getFirstUnfinishedRound([])).toBe(0);
  expect(getFirstUnfinishedRound([third.id, first.id, 'A'])).toBe(1);
  expect(getFirstUnfinishedRound(readingRounds.map(({ id }) => id))).toBe(-1);
  expect(getFirstUnfinishedRound([first.id, second.id])).toBe(2);
});
