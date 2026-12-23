import { CLOCK_LEVELS, createClockRound, formatClockTime, getClockAngles, getClockTimeWords } from './clocks';

test('the 12-hour dial moves the hour hand between hours and pads digital minutes', () => {
  expect(getClockAngles(12 * 60)).toEqual({ hour: 0, minute: 0 });
  expect(getClockAngles(3 * 60 + 45)).toEqual({ hour: 112.5, minute: 270 });
  expect(formatClockTime(65)).toBe('1:05');
  expect(formatClockTime(0)).toBe('12:00');
});

test.each([
  ['pl', 'trzecia czterdzieści pięć', 'pierwsza pięć', 'dwunasta'],
  ['en', 'three forty-five', 'one oh five', 'twelve o’clock'],
  ['it', 'le tre e quarantacinque', 'l’una e cinque', 'le dodici'],
])('uses literal clock words in %s', (locale, quarter, five, full) => {
  expect(getClockTimeWords(225, locale)).toBe(quarter);
  expect(getClockTimeWords(65, locale)).toBe(five);
  expect(getClockTimeWords(0, locale)).toBe(full);
});

test.each(['clock-to-text', 'text-to-clock'])(
  'each level keeps a fixed %s direction and distinct choices without repeating the previous target',
  (direction) => {
    expect(CLOCK_LEVELS.map(({ step }) => step)).toEqual([60, 30, 15, 5]);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    try {
      CLOCK_LEVELS.forEach((level) => {
        const first = createClockRound(level, undefined, direction);
        expect(first.direction).toBe(direction);
        expect(first.options[first.correctIndex]).toBe(first.target);
        expect(new Set(first.options).size).toBe(4);
        expect(first.options.every((time) => time >= 0 && time < 720 && time % level.step === 0)).toBe(true);
        const second = createClockRound(level, first.target, direction);
        expect(second.direction).toBe(direction);
        expect(second.target).not.toBe(first.target);
      });
    } finally {
      jest.restoreAllMocks();
    }
  },
);
