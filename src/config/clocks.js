import { shuffleArray } from '../utils/arrayUtils';

export const CLOCK_LEVELS = [
  { id: 'hours', step: 60 },
  { id: 'halves', step: 30 },
  { id: 'quarters', step: 15 },
  { id: 'fiveMinutes', step: 5 },
];

export const CLOCK_DIRECTIONS = ['clock-to-text', 'text-to-clock'];

export const CLOCK_MENU_ITEMS = [
  { kind: 'analog', direction: 'clock-to-text', icon: '🕒➡️📝', path: '/clocks/analog/clock-to-text' },
  { kind: 'analog', direction: 'text-to-clock', icon: '📝➡️🕒', path: '/clocks/analog/text-to-clock' },
  { kind: 'digital', direction: 'clock-to-text', icon: '🔢➡️📝', path: '/clocks/digital/clock-to-text' },
  { kind: 'digital', direction: 'text-to-clock', icon: '📝➡️🔢', path: '/clocks/digital/text-to-clock' },
];

const hours = {
  pl: ['dwunasta', 'pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta', 'szósta',
    'siódma', 'ósma', 'dziewiąta', 'dziesiąta', 'jedenasta'],
  en: ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'],
  it: ['le dodici', 'l’una', 'le due', 'le tre', 'le quattro', 'le cinque', 'le sei',
    'le sette', 'le otto', 'le nove', 'le dieci', 'le undici'],
};

const minutes = {
  pl: ['pięć', 'dziesięć', 'piętnaście', 'dwadzieścia', 'dwadzieścia pięć', 'trzydzieści',
    'trzydzieści pięć', 'czterdzieści', 'czterdzieści pięć', 'pięćdziesiąt', 'pięćdziesiąt pięć'],
  en: ['oh five', 'ten', 'fifteen', 'twenty', 'twenty-five', 'thirty',
    'thirty-five', 'forty', 'forty-five', 'fifty', 'fifty-five'],
  it: ['cinque', 'dieci', 'quindici', 'venti', 'venticinque', 'trenta',
    'trentacinque', 'quaranta', 'quarantacinque', 'cinquanta', 'cinquantacinque'],
};

// A time is represented by minutes since twelve on a single 12-hour dial.
const hourOf = (time) => Math.floor(time / 60) % 12;

export function formatClockTime(time) {
  return `${hourOf(time) || 12}:${String(time % 60).padStart(2, '0')}`;
}

export function getClockAngles(time) {
  return { hour: (time % 720) / 2, minute: (time % 60) * 6 };
}

export function getClockTimeWords(time, locale) {
  const lang = hours[locale] ? locale : 'pl';
  const hour = hours[lang][hourOf(time)];
  const minute = time % 60;
  if (!minute) return lang === 'en' ? `${hour} o’clock` : hour;
  return `${hour}${lang === 'it' ? ' e ' : ' '}${minutes[lang][minute / 5 - 1]}`;
}

export function createClockRound(level, previousTarget, direction) {
  const pool = Array.from({ length: 720 / level.step }, (_, i) => i * level.step);
  const targets = pool.filter((time) => time !== previousTarget);
  const target = targets[Math.floor(Math.random() * targets.length)];
  const distractors = shuffleArray(pool.filter((time) => time !== target)).slice(0, 3);
  const options = shuffleArray([target, ...distractors]);
  return { target, direction, options, correctIndex: options.indexOf(target) };
}
