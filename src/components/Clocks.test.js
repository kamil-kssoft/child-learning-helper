import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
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
  ['analog', 'Krótka wskazówka wskazuje 12. Długa wskazówka wskazuje 12.',
    'Krótka wskazówka wskazuje 1. Długa wskazówka wskazuje 12.'],
  ['digital', 'Zegar cyfrowy: 12:00', 'Zegar cyfrowy: 1:00'],
])('the %s category is accessible from the menu and allows untimed, silent rounds without progress', (kind, firstLabel, nextLabel) => {
  jest.useFakeTimers();
  random.mockReturnValue(0);
  localStorage.setItem('soundEnabled', 'false');
  open('/menu');
  const link = container.querySelector(`a[href="/clocks/${kind}"]`);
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
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.feedback-status').textContent).toBe('');
  expect(button('dwunasta').disabled).toBe(true);
  tap(button('Dalej'));
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toBe(nextLabel);
  expect(localStorage.getItem('learningProgress')).toBeNull();
  expect(speakText).not.toHaveBeenCalled();
});

test('text-to-clock shows four clocks and optional TTS failure does not block choosing', async () => {
  jest.useFakeTimers();
  random.mockReturnValue(0.999);
  open('/clocks/analog');
  tap(button('Co 5 minut'));
  expect(button('Co 5 minut').getAttribute('aria-pressed')).toBe('true');
  expect(container.querySelectorAll('.clock-choices svg')).toHaveLength(4);
  const time = container.querySelector('.clock-prompt strong').textContent;
  expect(time).toBe('jedenasta pięćdziesiąt pięć');
  expect(speakText).not.toHaveBeenCalled();
  const answer = button('Krótka wskazówka jest między 11 a 12. Długa wskazówka wskazuje 11.');
  expect(answer.disabled).toBe(false);
  await act(async () => button(`Posłuchaj: ${time}`).click());
  expect(speakText).toHaveBeenCalledWith(time, expect.objectContaining({ lang: 'pl-PL' }));
  expect(answer.disabled).toBe(false);
  tap(answer);
  expect(container.querySelector('.feedback-status .feedback-text')?.textContent).toBe('Brawo!');
  tap(button('Dalej'));
  expect(container.querySelector('.feedback-status').textContent).toBe('');
});

test.each([
  ['en', 'Short hand is between 12 and 1. Long hand points to 3.'],
  ['it', 'La lancetta corta è tra 12 e 1. La lancetta lunga indica 3.'],
])('the analog prompt describes the hands in %s, including across 12', (locale, label) => {
  localStorage.setItem('appLocale', locale);
  random.mockReturnValue(0);
  open('/clocks/analog');
  const quarters = container.querySelectorAll('.clock-levels button')[2];
  tap(quarters);
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toBe(label);
});
