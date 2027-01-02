import fs from 'fs';
import path from 'path';
import { flagItems } from './content';
import {
  buildCountrySequence,
  buildQuizRound,
  CAPITALS_PROGRESS,
  countryItems,
  getCapitalLabel,
  getCountryLabel,
  getFirstUnfinishedCountry,
  OUTLINES_PROGRESS,
} from './countries';

const locales = ['pl', 'en', 'it'];

test('countries follow the flags list without the European Union', () => {
  const flags = flagItems.filter((item) => item.value !== '🇪🇺');
  expect(countryItems).toHaveLength(58);
  expect(countryItems.map((item) => item.flag)).toEqual(flags.map((item) => item.value));
  expect(countryItems.map((item) => item.labels.pl)).toEqual(flags.map((item) => item.labels.pl));
  expect(new Set(countryItems.map((item) => item.id)).size).toBe(58);
  expect(CAPITALS_PROGRESS).toBe('capitals');
  expect(OUTLINES_PROGRESS).toBe('country-outlines');
});

test('every country has locale labels, a capital and a local outline file', () => {
  countryItems.forEach((item) => {
    locales.forEach((locale) => {
      expect(getCountryLabel(item, locale)).toBeTruthy();
      expect(getCapitalLabel(item, locale)).toBeTruthy();
    });
    const outlinePath = path.join(__dirname, '../../public/img', item.outline);
    expect(item.outline).toBe(`country-outlines/${item.id.toLowerCase()}.svg`);
    expect(fs.existsSync(outlinePath)).toBe(true);
    const svg = fs.readFileSync(outlinePath, 'utf8');
    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
  });
});

test('special capitals stay on the agreed quiz answers', () => {
  const byId = Object.fromEntries(countryItems.map((item) => [item.id, item]));
  expect(getCapitalLabel(byId.NL, 'pl')).toBe('Amsterdam');
  expect(getCapitalLabel(byId.ZA, 'pl')).toBe('Pretoria');
  expect(getCapitalLabel(byId.US, 'pl')).toBe('Waszyngton');
  expect(getCapitalLabel(byId.GB, 'pl')).toBe('Londyn');
  expect(getCapitalLabel(byId.US, 'en')).toBe('Washington');
  expect(getCapitalLabel(byId.GB, 'en')).toBe('London');
});

test('capital names stay unique in each locale', () => {
  locales.forEach((locale) => {
    const capitals = countryItems.map((item) => getCapitalLabel(item, locale));
    expect(new Set(capitals).size).toBe(capitals.length);
    const names = countryItems.map((item) => getCountryLabel(item, locale));
    expect(new Set(names).size).toBe(names.length);
  });
});

test.each([2, 4, 6])('a quiz round keeps the target and %s unique choices', (count) => {
  const target = countryItems[15];
  const capitalRound = buildQuizRound(target, count, 'capital', 'pl');
  const outlineRound = buildQuizRound(target, count, 'country', 'pl');
  [capitalRound, outlineRound].forEach((round) => {
    expect(round.target).toBe(target);
    expect(round.options).toHaveLength(count);
    expect(round.options[round.correctIndex]).toBe(target);
    expect(new Set(round.options.map((item) => item.id)).size).toBe(count);
  });
  expect(new Set(capitalRound.options.map((item) => getCapitalLabel(item, 'pl'))).size).toBe(count);
  expect(new Set(outlineRound.options.map((item) => getCountryLabel(item, 'pl'))).size).toBe(count);
});

test('learn and quiz sequences can resume at the first unfinished country', () => {
  const ordered = buildCountrySequence(false);
  expect(ordered.map((item) => item.id)).toEqual(countryItems.map((item) => item.id));
  expect(getFirstUnfinishedCountry(ordered, [])).toBe(0);
  expect(getFirstUnfinishedCountry(ordered, ['FR', 'ES'])).toBe(2);
  expect(getFirstUnfinishedCountry(ordered, countryItems.map((item) => item.id))).toBe(0);

  jest.spyOn(Math, 'random').mockReturnValue(0);
  const shuffled = buildCountrySequence(true);
  expect(shuffled).toHaveLength(58);
  expect(new Set(shuffled.map((item) => item.id)).size).toBe(58);
  expect(shuffled.map((item) => item.id)).not.toEqual(countryItems.map((item) => item.id));
  Math.random.mockRestore();
});
