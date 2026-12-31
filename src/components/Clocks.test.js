import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { setAudioUnlocked } from '../utils/audioSettings';
import { speakText } from '../utils/speech';

jest.mock('react-router-dom', () => {
  global.TextEncoder ??= require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('../utils/speech', () => ({ speakText: jest.fn(async () => ({ ok: false, issue: 'blocked' })) }));
jest.mock('./PwaInstallBanner', () => () => null);

let root;
let container;
let random;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  speakText.mockClear();
  random = jest.spyOn(Math, 'random');
  container = document.createElement('div');
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

function open(path) {
  window.history.replaceState(null, '', path);
  act(() => root.render(<App />));
}

function button(name) {
  return [...container.querySelectorAll('button')]
    .find((element) => (element.getAttribute('aria-label') || element.textContent.trim()) === name);
}

function tap(element) {
  act(() => element.click());
}

test.each([
  ['analog', 'clock-to-text', 'Krótka wskazówka wskazuje 12. Długa wskazówka wskazuje 12.',
    'Krótka wskazówka wskazuje 1. Długa wskazówka wskazuje 12.'],
  ['digital', 'clock-to-text', 'Zegar cyfrowy: 12:00', 'Zegar cyfrowy: 1:00'],
])('the %s clock-to-text route is reachable from the menu and stays silent when sound is off', (kind, direction, firstLabel, nextLabel) => {
  jest.useFakeTimers();
  random.mockReturnValue(0);
  localStorage.setItem('soundEnabled', 'false');
  open('/menu');
  const path = `/clocks/${kind}/${direction}`;
  const link = container.querySelector(`a[href="${path}"]`);
  expect(link.closest('.menu-section').querySelector('h2').textContent).toBe('Rozpoznawanie godzin');
  expect(link.querySelector('[role=progressbar]')).toBeNull();
  act(() => link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toBe(firstLabel);
  expect(container.querySelector('.clock-listen')).toBeNull();
  tap(button('druga'));
  expect(container.querySelector('.feedback-status').textContent).toContain('Spróbuj jeszcze raz!');
  expect(button('Dalej')).toBeUndefined();
  tap(button('dwunasta'));
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  expect(button('Dalej')).toBeUndefined();
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.feedback-status').textContent).toBe('');
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toBe(nextLabel);
  expect(localStorage.getItem('learningProgress')).toBeNull();
  expect(speakText).not.toHaveBeenCalled();
});

test('text-to-clock keeps four clocks on a fixed route and optional TTS failure does not block choosing', async () => {
  jest.useFakeTimers();
  random.mockReturnValue(0);
  localStorage.setItem('soundEnabled', 'true');
  speakText.mockResolvedValueOnce({ ok: false, issue: 'blocked' });
  open('/clocks/analog/text-to-clock');
  expect(container.querySelectorAll('.clock-choices svg')).toHaveLength(4);
  const time = container.querySelector('.clock-prompt strong').textContent;
  expect(time).toBe('dwunasta');
  const correctLabel = 'Krótka wskazówka wskazuje 12. Długa wskazówka wskazuje 12.';
  const choiceButtons = [...container.querySelectorAll('.clock-choices button')];
  const correct = choiceButtons.find((element) => element.getAttribute('aria-label') === correctLabel);
  const wrong = choiceButtons.find((element) => element.getAttribute('aria-label') !== correctLabel);
  expect(correct.disabled).toBe(false);
  tap(wrong);
  expect(speakText).toHaveBeenCalledWith('Spróbuj jeszcze raz', expect.objectContaining({ lang: 'pl-PL' }));
  expect(correct.disabled).toBe(false);
  await act(async () => button(`Posłuchaj: ${time}`).click());
  expect(speakText).toHaveBeenCalledWith(time, expect.objectContaining({ lang: 'pl-PL' }));
  expect(choiceButtons.every((element) => !element.disabled)).toBe(true);
  tap(correct);
  expect(container.querySelector('.feedback-status .feedback-text')?.textContent).toBe('Brawo!');
  expect(speakText).toHaveBeenCalledWith('Brawo!', expect.objectContaining({ lang: 'pl-PL' }));
  expect(button('Dalej')).toBeUndefined();
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.feedback-status').textContent).toBe('');
});

test('unsupported clock routes return to the menu', () => {
  open('/clocks/analog');
  expect(container.querySelector('.menu-title').textContent).toBe('🌈 Zabawa w naukę');
  open('/clocks/digital');
  expect(container.querySelector('.menu-title').textContent).toBe('🌈 Zabawa w naukę');
});

test.each([
  ['en', 'Short hand is between 12 and 1. Long hand points to 3.'],
  ['it', 'La lancetta corta è tra 12 e 1. La lancetta lunga indica 3.'],
])('the analog prompt describes the hands in %s, including across 12', (locale, label) => {
  localStorage.setItem('appLocale', locale);
  random.mockReturnValue(0);
  open('/clocks/analog/clock-to-text');
  const quarters = container.querySelectorAll('.clock-levels button')[2];
  tap(quarters);
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toBe(label);
});

test('clocks finish after ten rounds and can be replayed', () => {
  jest.useFakeTimers();
  random.mockReturnValue(0);
  localStorage.setItem('soundEnabled', 'false');
  open('/clocks/analog/clock-to-text');
  expect(container.querySelector('.clock-counter').textContent).toBe('1 / 10');
  for (let round = 0; round < 10; round += 1) {
    tap(button(round % 2 === 0 ? 'dwunasta' : 'pierwsza'));
    expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
    act(() => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  expect(container.querySelector('.clock-counter').textContent).toBe('1 / 10');
});

test.each([
  ['clock-to-text', 'Które słowa pasują do godziny na zegarze?', '', ''],
  ['text-to-clock', 'Który zegar pokazuje tę godzinę?', 'dwunasta', 'pierwsza'],
])('%s reads the instruction only at the start of a session, and Listen repeats all of it', (direction, instruction, first, second) => {
  jest.useFakeTimers();
  random.mockReturnValue(0);
  setAudioUnlocked(true);
  const spoken = () => speakText.mock.calls.map(([text]) => text);
  const full = (time) => [instruction, time].filter(Boolean).join(' ');
  open(`/clocks/digital/${direction}`);
  expect(spoken()).toEqual([full(first)]);

  speakText.mockClear();
  tap(button(direction === 'clock-to-text' ? 'dwunasta' : 'Zegar cyfrowy: 12:00'));
  act(() => jest.advanceTimersByTime(1200));
  expect(spoken()).toEqual(['Brawo!', second].filter(Boolean));
  tap(button('Posłuchaj'));
  expect(spoken().at(-1)).toBe(full(second));

  speakText.mockClear();
  tap(button('Połówki'));
  expect(spoken()).toHaveLength(1);
  expect(spoken()[0]).toContain(instruction);
});
