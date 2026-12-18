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

test.each(['analog', 'digital'])('the %s category is accessible from the menu and allows untimed, silent rounds without progress', (kind) => {
  jest.useFakeTimers();
  random.mockReturnValue(0);
  localStorage.setItem('soundEnabled', 'false');
  open('/menu');
  const link = container.querySelector(`a[href="/clocks/${kind}"]`);
  expect(link.closest('.menu-section').querySelector('h2').textContent).toBe('Rozpoznawanie godzin');
  expect(link.querySelector('[role=progressbar]')).toBeNull();
  act(() => link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toContain('12:00');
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
  expect(container.querySelector('.clock-prompt [role=img]').getAttribute('aria-label')).toContain('1:00');
  expect(localStorage.getItem('learningProgress')).toBeNull();
  expect(speakText).not.toHaveBeenCalled();
});

test('text-to-clock shows four clocks and optional TTS failure does not block choosing', async () => {
  random.mockReturnValue(0.999);
  open('/clocks/analog');
  tap(button('Co 5 minut'));
  expect(button('Co 5 minut').getAttribute('aria-pressed')).toBe('true');
  expect(container.querySelectorAll('.clock-choices svg')).toHaveLength(4);
  const time = container.querySelector('.clock-prompt strong').textContent;
  expect(time).toBe('jedenasta pięćdziesiąt pięć');
  expect(speakText).not.toHaveBeenCalled();
  const answer = button('Zegar analogowy: 11:55');
  expect(answer.disabled).toBe(false);
  await act(async () => button(`Posłuchaj: ${time}`).click());
  expect(speakText).toHaveBeenCalledWith(time, expect.objectContaining({ lang: 'pl-PL' }));
  expect(answer.disabled).toBe(false);
  tap(answer);
  expect(button('Dalej')).toBeDefined();
});
