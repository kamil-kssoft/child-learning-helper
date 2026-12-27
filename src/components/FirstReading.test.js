import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { FIRST_READING_PATH, FIRST_READING_PROGRESS, readingRounds } from '../config/firstReading';
import { ISSUE_BLOCKED } from '../utils/audioPermissions';
import { getCompletedCount, loadProgress, markItemComplete } from '../utils/learningProgress';
import { setAudioUnlocked, setSoundEnabled } from '../utils/audioSettings';
import { speakText } from '../utils/speech';
import FirstReading from './FirstReading';

jest.mock('react-router-dom', () => {
  // CRA's Jest does not resolve React Router 7's DOM re-export package.
  global.TextEncoder ??= require('util').TextEncoder;
  return jest.requireActual('react-router');
}, { virtual: true });
jest.mock('../utils/speech', () => ({
  ...jest.requireActual('../utils/speech'),
  speakText: jest.fn(),
}));
jest.mock('./PwaInstallBanner', () => () => null);

let container;
let root;

function mount(element = <MemoryRouter><FirstReading /></MemoryRouter>) {
  root = createRoot(container);
  act(() => root.render(element));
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
  speakText.mockReset();
  window.history.replaceState(null, '', '/menu');
  container = document.createElement('div');
  document.body.appendChild(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

it('allows retry without advancing, saves only correct taps, and resumes on return', () => {
  jest.useFakeTimers();
  setSoundEnabled(false);
  mount();
  expect(container.textContent).not.toContain('Zagraj');
  expect(container.textContent).toContain('Wybierz pierwszą literę.');
  expect(container.querySelector('.reading-card').textContent).toContain('ananas');
  tap('O');
  expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj jeszcze raz!');
  expect(getCompletedCount(FIRST_READING_PROGRESS)).toBe(0);

  tap('A');
  expect(container.querySelector('[role=status]').textContent).toContain('Brawo!');
  expect(loadProgress()[FIRST_READING_PROGRESS]).toEqual(['letter:A']);
  expect(container.querySelector('[role=progressbar]').getAttribute('aria-valuenow')).toBe('1');
  expect(container.textContent).not.toContain('Dalej');
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.feedback-status').textContent).toBe('');
  expect(container.textContent).toContain('oko');
  expect(speakText).not.toHaveBeenCalled();

  act(() => root.unmount());
  mount();
  expect(container.textContent).toContain('oko');
  expect(container.textContent).toContain('Wybierz pierwszą literę.');
});

it('announces and replays Polish cues for a letter and a syllable', () => {
  setAudioUnlocked(true);
  const lastSpeech = () => speakText.mock.calls[speakText.mock.calls.length - 1];
  mount();
  expect(lastSpeech()).toEqual(['Wybierz pierwszą literę. ananas.', expect.objectContaining({ lang: 'pl-PL' })]);
  tap('🔊 Posłuchaj');
  expect(lastSpeech()[0]).toBe('Wybierz pierwszą literę. ananas.');

  act(() => root.unmount());
  for (const { id, kind } of readingRounds) {
    if (kind === 'letter') markItemComplete(FIRST_READING_PROGRESS, id);
  }
  mount();
  expect(lastSpeech()[0]).toBe('Wybierz sylabę. ma.');
  tap('ma');
  expect(loadProgress()[FIRST_READING_PROGRESS]).toContain('syllable:ma');
});

it('can be replayed after completion without resetting stored progress', () => {
  setSoundEnabled(false);
  for (const { id } of readingRounds) markItemComplete(FIRST_READING_PROGRESS, id);
  mount();
  expect(container.textContent).toContain('Wszystkie zadania ukończone');
  tap('Zagraj jeszcze raz');
  expect(container.textContent).toContain('Wybierz pierwszą literę.');
  expect(container.textContent).toContain('ananas');
  expect(getCompletedCount(FIRST_READING_PROGRESS)).toBe(readingRounds.length);
});

it.each([
  ['syllable:ma', 'ma', 'la'],
  ['word:mama', 'ma–ma', 'mapa'],
])('keeps the text cue for %s after dismissing the audio error', async (id, cue, wrongAnswer) => {
  setAudioUnlocked(true);
  speakText.mockResolvedValue({ ok: false, issue: ISSUE_BLOCKED });
  for (const round of readingRounds.slice(0, readingRounds.findIndex((round) => round.id === id))) {
    markItemComplete(FIRST_READING_PROGRESS, round.id);
  }
  mount();
  await act(async () => {});
  expect(container.querySelector('.reading-card').textContent).toBe(cue);

  const alert = container.querySelector('[role=alert]');
  expect(alert).not.toBeNull();
  act(() => alert.querySelector('button').click());
  expect(container.querySelector('[role=alert]')).toBeNull();
  expect(container.querySelector('.reading-card').textContent).toBe(cue);

  speakText.mockResolvedValue({ ok: true, issue: null });
  await act(async () => tap(wrongAnswer));
  expect(container.querySelector('.reading-card').textContent).toBe(cue);
  await act(async () => tap('🔊 Posłuchaj'));
  expect(container.querySelector('.reading-card').textContent).toBe('');
});

it.each([
  ['syllable:ma', 'ma', 'la'],
  ['word:mama', 'ma–ma', 'mapa'],
])('shows the text cue for %s when a quick wrong answer interrupts delayed audio', async (id, cue, wrongAnswer) => {
  setAudioUnlocked(true);
  speakText.mockResolvedValue({ ok: true, issue: null });
  for (const round of readingRounds.slice(0, readingRounds.findIndex((round) => round.id === id))) {
    markItemComplete(FIRST_READING_PROGRESS, round.id);
  }
  let failCue;
  speakText.mockImplementationOnce(() => new Promise((resolve) => {
    failCue = () => resolve({ ok: false, issue: ISSUE_BLOCKED });
  }));
  await act(async () => mount());
  const textCue = () => container.querySelector('.reading-card').textContent;
  expect(textCue()).toBe('');

  await act(async () => tap(wrongAnswer));
  expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj jeszcze raz!');
  expect(textCue()).toBe(cue);

  await act(async () => failCue());
  expect(textCue()).toBe(cue);

  await act(async () => tap('🔊 Posłuchaj'));
  expect(textCue()).toBe('');
  await act(async () => tap(wrongAnswer));
  expect(textCue()).toBe('');
});

it('does not speak a queued cue after returning to the menu before voices load', async () => {
  jest.useFakeTimers('legacy');
  setAudioUnlocked(true);
  const originalUtterance = global.SpeechSynthesisUtterance;
  global.SpeechSynthesisUtterance = function (text) { this.text = text; };
  const synth = new EventTarget();
  Object.assign(synth, {
    getVoices: jest.fn(() => []),
    cancel: jest.fn(),
    speak: jest.fn(),
  });
  window.speechSynthesis = synth;
  speakText.mockImplementation(jest.requireActual('../utils/speech').speakText);
  window.history.replaceState(null, '', FIRST_READING_PATH);

  try {
    mount(<App />);
    expect(synth.getVoices).toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();
    synth.cancel.mockClear();
    act(() => container.querySelector('a[href="/menu"]').click());
    expect(container.querySelector('.menu-container')).not.toBeNull();
    expect(synth.cancel).toHaveBeenCalled();

    await act(async () => {
      synth.getVoices.mockReturnValue([{ lang: 'pl-PL' }]);
      synth.dispatchEvent(new Event('voiceschanged'));
      await Promise.resolve();
      jest.runOnlyPendingTimers();
    });
    expect(synth.speak).not.toHaveBeenCalled();
  } finally {
    delete window.speechSynthesis;
    global.SpeechSynthesisUtterance = originalUtterance;
  }
});

it('links the Polish course alongside both A–Z exercises and shows their independent progress', () => {
  setSoundEnabled(false);
  localStorage.setItem('testMode', 'true');
  localStorage.setItem('randomize', 'true');
  markItemComplete('learn:A-Z', 'A');
  markItemComplete('learn:a-z', 'a');
  markItemComplete('learn:a-z', 'b');
  mount(<App />);

  const courseLink = () => container.querySelector(`a[href="${FIRST_READING_PATH}"]`);
  const expectProgress = (link, completed, total) => {
    expect(link).not.toBeNull();
    const progress = link.querySelector('[role=progressbar]');
    expect(progress.getAttribute('aria-valuenow')).toBe(String(completed));
    expect(progress.getAttribute('aria-valuemax')).toBe(String(total));
  };
  expectProgress(courseLink(), 0, readingRounds.length);
  act(() => courseLink().click());
  expect(container.textContent).toContain('Wybierz pierwszą literę.');
  tap('A');
  act(() => container.querySelector('a[href="/menu"]').click());

  expectProgress(courseLink(), 1, readingRounds.length);
  expectProgress(container.querySelector('a[href="/learn?start=A&stop=Z&count=2&randomize=1"]'), 1, 26);
  expectProgress(container.querySelector('a[href="/learn?start=a&stop=z&count=2&randomize=1"]'), 2, 26);
});
