import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { dailyScenes } from '../config/dailyScenes';
import { loadProgress } from '../utils/learningProgress';
import { setAudioUnlocked, setSoundEnabled } from '../utils/audioSettings';
import { speakText } from '../utils/speech';

jest.mock('react-router-dom', () => {
  global.TextEncoder ??= require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('../utils/speech', () => ({ speakText: jest.fn() }));
jest.mock('./PwaInstallBanner', () => () => null);

let root;
let container;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  setSoundEnabled(false);
  window.history.replaceState(null, '', '/daily-scenes');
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

function tap(element) {
  act(() => element.click());
}

test('daily scenes retry, auto-advance, save progress, and finish the set', () => {
  jest.useFakeTimers();
  act(() => root.render(<App />));
  expect(container.textContent).toContain(`1 / ${dailyScenes.length}`);
  const choices = () => [...container.querySelectorAll('.daily-choice')];
  tap(choices()[1]);
  expect(container.querySelector('.feedback-status').textContent).toContain('Spróbuj jeszcze raz!');
  expect(container.textContent).toContain('1 / 11');
  tap(choices()[0]);
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  expect(container.textContent).not.toContain('Dalej');
  expect(choices()[0].disabled).toBe(true);
  act(() => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 11');
  expect(loadProgress()['daily-scenes']).toEqual(['morning']);

  for (let i = 1; i < dailyScenes.length; i += 1) {
    const correctIndex = dailyScenes[i].options.findIndex((option) => option.correct);
    tap(choices()[correctIndex]);
    act(() => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
  tap([...container.querySelectorAll('button')].find((button) => button.textContent === 'Zagraj jeszcze raz'));
  expect(container.textContent).toContain('1 / 11');
});

test('daily scenes read each answer result only once', () => {
  setSoundEnabled(true);
  setAudioUnlocked(true);
  act(() => root.render(<App />));
  const [right, wrong] = container.querySelectorAll('.daily-choice');
  speakText.mockClear();
  tap(wrong);
  expect(speakText.mock.calls.map(([text]) => text)).toEqual(['Spróbuj jeszcze raz']);
  speakText.mockClear();
  tap(right);
  expect(speakText.mock.calls.map(([text]) => text)).toEqual(['Brawo!']);
});

test('daily scenes keep the advice visible and hide listen buttons when sound is off', () => {
  const advice = 'Możesz też porozmawiać o tym z opiekunem.';
  const listenButtons = () => [...container.querySelectorAll('button')].filter((button) => button.textContent.includes('🔊'));
  act(() => root.render(<App />));
  expect(container.textContent).toContain(advice);
  expect(listenButtons()).toHaveLength(0);
  tap(container.querySelector('.daily-choice'));
  expect(container.textContent).toContain(advice);

  act(() => root.unmount());
  setSoundEnabled(true);
  setAudioUnlocked(true);
  root = createRoot(container);
  act(() => root.render(<App />));
  expect(listenButtons()).toHaveLength(1 + dailyScenes[0].options.length);
});
