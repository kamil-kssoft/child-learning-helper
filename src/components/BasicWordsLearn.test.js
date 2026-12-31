import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { getBasicWordsForLevel, getLevelProgressKey } from '../config/basicWords';
import { setAudioUnlocked, setSoundEnabled } from '../utils/audioSettings';
import { loadProgress } from '../utils/learningProgress';
import { speakText } from '../utils/speech';

jest.mock('react-router-dom', () => {
  global.TextEncoder ??= require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('../utils/speech', () => ({ speakText: jest.fn() }));
jest.mock('./PwaInstallBanner', () => () => null);

const DIR = 'pl-to-en';
const words = getBasicWordsForLevel(1);

let root;
let container;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('appLocale', 'en');
  window.history.replaceState(null, '', `/basic-words?dir=${DIR}&level=1&randomize=0`);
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

const open = () => act(() => root.render(<App />));
const tapCard = () => act(() => container.querySelector('.basic-words-tile').click());
const source = () => container.querySelector('.basic-words-source').textContent;
const translationVisible = () => !container.querySelector('.basic-words-target-hidden');

test('one tap reveals the translation and the next one moves on, up to the end of the level', () => {
  setSoundEnabled(false);
  open();
  expect(source()).toBe(words[0].labels.pl);
  expect(translationVisible()).toBe(false);

  tapCard();
  expect(source()).toBe(words[0].labels.pl);
  expect(translationVisible()).toBe(true);
  expect(loadProgress()).toEqual({});

  tapCard();
  expect(source()).toBe(words[1].labels.pl);
  expect(translationVisible()).toBe(false);
  expect(loadProgress()[getLevelProgressKey(DIR, 1)]).toEqual([words[0].key]);

  for (let i = 1; i < words.length; i += 1) {
    tapCard();
    tapCard();
  }
  expect(container.querySelector('.session-complete')).not.toBeNull();
  act(() => container.querySelector('.session-complete-replay').click());
  expect(source()).toBe(words[0].labels.pl);
  expect(speakText).not.toHaveBeenCalled();
});

test('taps work while a word is being read and discard that reading', () => {
  setSoundEnabled(true);
  setAudioUnlocked(true);
  speakText.mockImplementation(() => new Promise(() => {}));
  open();
  act(() => jest.advanceTimersByTime(300));
  expect(speakText).toHaveBeenLastCalledWith(words[0].labels.pl, expect.objectContaining({ lang: 'pl-PL' }));
  const sourceSignal = speakText.mock.calls[0][1].signal;

  tapCard();
  expect(translationVisible()).toBe(true);
  expect(sourceSignal.aborted).toBe(true);
  act(() => jest.advanceTimersByTime(100));
  expect(speakText).toHaveBeenLastCalledWith(words[0].labels.en, expect.objectContaining({ lang: 'en-US' }));

  tapCard();
  expect(source()).toBe(words[1].labels.pl);
  expect(speakText.mock.calls[1][1].signal.aborted).toBe(true);
});
