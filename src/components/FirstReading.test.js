import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { FIRST_READING_PROGRESS, readingRounds } from '../config/firstReading';
import { getCompletedCount, loadProgress, markItemComplete } from '../utils/learningProgress';
import { setAudioUnlocked, setSoundEnabled } from '../utils/audioSettings';
import { speakText } from '../utils/speech';
import FirstReading from './FirstReading';

jest.mock('react-router-dom', () => ({ Link: () => null, Navigate: () => null }), { virtual: true });
jest.mock('../utils/speech', () => ({ speakText: jest.fn() }));

let container;
let root;

function mount() {
  root = createRoot(container);
  act(() => root.render(<FirstReading />));
}

function tap(text) {
  const button = [...container.querySelectorAll('button')]
    .find((element) => element.textContent.trim() === text);
  expect(button).toBeDefined();
  act(() => button.click());
}

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  speakText.mockClear();
  container = document.createElement('div');
  document.body.appendChild(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

it('allows retry without advancing, saves only correct taps, and resumes on return', () => {
  setSoundEnabled(false);
  mount();
  expect(container.textContent).toContain('A a');
  tap('▶️ Zagraj');
  tap('O');
  expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj jeszcze raz!');
  expect(getCompletedCount(FIRST_READING_PROGRESS)).toBe(0);

  tap('A');
  expect(container.querySelector('[role=status]').textContent).toContain('Brawo!');
  expect(loadProgress()[FIRST_READING_PROGRESS]).toEqual(['letter:A']);
  expect(container.querySelector('[role=progressbar]').getAttribute('aria-valuenow')).toBe('1');
  tap('➡️ Dalej');
  expect(container.textContent).toContain('O o');
  expect(speakText).not.toHaveBeenCalled();

  act(() => root.unmount());
  mount();
  expect(container.textContent).toContain('O o');
});

it('announces and replays Polish cues for a letter and a syllable', () => {
  setAudioUnlocked(true);
  const lastSpeech = () => speakText.mock.calls[speakText.mock.calls.length - 1];
  mount();
  expect(lastSpeech()).toEqual(['Posłuchaj. a. ananas.', expect.objectContaining({ lang: 'pl-PL' })]);
  tap('▶️ Zagraj');
  tap('🔊 Posłuchaj');
  expect(lastSpeech()[0]).toBe('Wybierz pierwszą literę. ananas.');

  act(() => root.unmount());
  for (const { id, kind } of readingRounds) {
    if (kind === 'letter') markItemComplete(FIRST_READING_PROGRESS, id);
  }
  mount();
  expect(lastSpeech()[0]).toBe('Posłuchaj. ma.');
  tap('▶️ Zagraj');
  expect(lastSpeech()[0]).toBe('Wybierz sylabę. ma.');
  tap('ma');
  expect(loadProgress()[FIRST_READING_PROGRESS]).toContain('syllable:ma');
});

it('can be replayed after completion without resetting stored progress', () => {
  setSoundEnabled(false);
  for (const { id } of readingRounds) markItemComplete(FIRST_READING_PROGRESS, id);
  mount();
  expect(container.textContent).toContain('Wszystkie zadania ukończone');
  tap('🔁 Zagraj jeszcze raz');
  expect(container.textContent).toContain('A a');
  expect(getCompletedCount(FIRST_READING_PROGRESS)).toBe(readingRounds.length);
});
