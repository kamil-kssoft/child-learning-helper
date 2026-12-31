import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { speakText } from '../utils/speech';
import { colorItems, getItemLabel } from '../config/content';
import { loadProgress } from '../utils/learningProgress';
import { setAudioUnlocked, setSoundEnabled } from '../utils/audioSettings';

jest.mock('react-router-dom', () => {
  global.TextEncoder ??= require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('../utils/speech', () => ({ speakText: jest.fn(async () => ({ ok: true })) }));
jest.mock('./PwaInstallBanner', () => () => null);

let root;
let container;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  speakText.mockClear();
  window.history.replaceState(null, '', '/colors?a=1&count=1&randomize=0');
  window.matchMedia = jest.fn(() => ({ matches: false }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

function tiles() {
  return [...container.querySelectorAll('.base-item-tile')];
}

function tap(element) {
  act(() => element.click());
}

function colorKey(value) {
  const hex = String(value || '').trim().toLowerCase();
  if (hex.startsWith('#')) {
    const raw = hex.slice(1);
    return [
      parseInt(raw.slice(0, 2), 16),
      parseInt(raw.slice(2, 4), 16),
      parseInt(raw.slice(4, 6), 16),
    ].join(',');
  }
  const rgb = hex.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return rgb ? `${rgb[1]},${rgb[2]},${rgb[3]}` : hex;
}

function tileForLabel(label) {
  const hex = colorItems.find((item) => getItemLabel(item, 'pl') === label.toLowerCase())?.value;
  return tiles().find((tile) => colorKey(tile.style.backgroundColor) === colorKey(hex));
}

test('learn mode ends the category session and can be replayed', () => {
  setSoundEnabled(false);
  act(() => root.render(<App />));
  expect(container.querySelector('a[href="/menu"]').textContent).toContain('Menu');
  expect(container.textContent).toContain('1 / 9');
  for (let i = 0; i < 9; i += 1) tap(tiles()[0]);
  expect(container.textContent).toContain('Koniec.');
  expect(loadProgress().colors).toHaveLength(9);
  tap([...container.querySelectorAll('button')].find((button) => button.textContent === 'Zagraj jeszcze raz'));
  expect(container.textContent).toContain('1 / 9');
  expect(tiles()).toHaveLength(1);
});

test('quiz mode repeats the prompt, retries, auto-advances, and ends the session', () => {
  jest.useFakeTimers();
  setSoundEnabled(true);
  setAudioUnlocked(true);
  window.history.replaceState(null, '', '/colors?a=1&count=2&randomize=0');
  act(() => root.render(<App />));
  const prompt = container.querySelector('.quiz-prompt').textContent;
  expect(prompt).toBeTruthy();
  const listen = [...container.querySelectorAll('button')].find((button) => button.textContent.includes('Posłuchaj'));
  expect(listen).toBeDefined();
  tap(listen);
  expect(speakText).toHaveBeenCalledWith(prompt, expect.objectContaining({ lang: 'pl-PL' }));

  const right = tileForLabel(prompt);
  const wrong = tiles().find((tile) => tile !== right);
  tap(wrong);
  expect(container.querySelector('.feedback-status').textContent).toContain('Spróbuj jeszcze raz!');
  expect(container.querySelector('.quiz-prompt').textContent).toBe(prompt);
  act(() => jest.advanceTimersByTime(800));
  tap(right);
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  expect(container.textContent).not.toContain('Dalej');
  act(() => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 9');

  for (let round = 2; round <= 9; round += 1) {
    const label = container.querySelector('.quiz-prompt strong').textContent;
    tap(tileForLabel(label));
    expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
    act(() => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
});

test('quiz mode reads each answer result only once', () => {
  jest.useFakeTimers();
  setSoundEnabled(true);
  setAudioUnlocked(true);
  window.history.replaceState(null, '', '/colors?a=1&count=2&randomize=0');
  act(() => root.render(<App />));
  const right = tileForLabel(container.querySelector('.quiz-prompt').textContent);
  const spoken = (label) => speakText.mock.calls.filter(([text]) => text === label);
  tap(tiles().find((tile) => tile !== right));
  expect(spoken('Spróbuj jeszcze raz')).toHaveLength(1);
  act(() => jest.advanceTimersByTime(800));
  tap(right);
  expect(spoken('Brawo!')).toHaveLength(1);
});
