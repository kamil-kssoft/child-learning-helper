import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useParams } from 'react-router-dom';
import { useAudio } from '../hooks/useAudio';
import { buildGameRounds } from '../config/games';
import Games from './Games';

// CRA's Jest resolver does not support the router's package exports.
jest.mock('react-router-dom', () => ({
  useParams: jest.fn(),
  Link: ({ to, ...props }) => <a href={to} {...props} />,
}), { virtual: true });
jest.mock('../hooks/useAudio');

let container;
let root;
let audio;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.spyOn(Math, 'random').mockReturnValue(0.999);
  audio = { soundEnabled: false, speak: jest.fn().mockResolvedValue({ ok: true }) };
  useAudio.mockReturnValue(audio);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  jest.restoreAllMocks();
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

function openGame(mode) {
  useParams.mockReturnValue({ mode });
  act(() => root.render(<Games />));
}

function button(name) {
  return [...container.querySelectorAll('button')].find((element) => element.getAttribute('aria-label') === name);
}

function tap(element) {
  act(() => element.click());
}

test('the game picker links to all six modes', () => {
  openGame();
  expect([...container.querySelectorAll('.games-picker a')].map((link) => link.getAttribute('href')))
    .toEqual(['memory', 'picture-to-word', 'word-to-picture', 'odd-one-out', 'pattern', 'size']
      .map((mode) => `/games/${mode}`));
});

test.each(['picture-to-word', 'word-to-picture'])('%s blocks answers when sound is off', (mode) => {
  openGame(mode);
  expect(container.textContent).toContain('Ta zabawa potrzebuje dźwięku');
  expect(container.querySelector('button')).toBeNull();
  expect(audio.speak).not.toHaveBeenCalled();
});

test.each(['picture-to-word', 'word-to-picture'])('%s requires a browser speech API', (mode) => {
  audio.soundEnabled = true;
  openGame(mode);
  expect(container.textContent).toContain('Ta zabawa potrzebuje dźwięku');
  expect(container.querySelector('button')).toBeNull();
});

test('a failed prompt blocks answers until the child can hear it', async () => {
  audio.soundEnabled = true;
  window.speechSynthesis = {};
  window.SpeechSynthesisUtterance = function Utterance() {};
  audio.speak.mockResolvedValueOnce({ ok: false, issue: 'blocked' });
  openGame('word-to-picture');
  const answer = button('kaczuszka');
  expect(answer.disabled).toBe(true);
  await act(async () => button('Posłuchaj').click());
  expect(answer.disabled).toBe(true);
  await act(async () => button('Posłuchaj').click());
  expect(answer.disabled).toBe(false);
  expect(audio.speak).toHaveBeenLastCalledWith(expect.stringContaining('kaczuszka'), expect.any(Object));
});

test('picture-to-word lets a child hear a choice before confirming it', async () => {
  audio.soundEnabled = true;
  window.speechSynthesis = {};
  window.SpeechSynthesisUtterance = function Utterance() {};
  openGame('picture-to-word');
  await act(async () => button('Posłuchaj').click());
  const choose = button('Wybieram: kaczuszka');
  expect(choose.disabled).toBe(true);
  await act(async () => button('Posłuchaj: kaczuszka').click());
  expect(audio.speak).toHaveBeenLastCalledWith('kaczuszka', expect.any(Object));
  tap(choose);
  expect(container.textContent).toContain('Brawo!');
});

function useRealGameAudio() {
  useAudio.mockImplementation(jest.requireActual('../hooks/useAudio').useAudio);
  localStorage.setItem('soundEnabled', 'true');
  window.SpeechSynthesisUtterance = function Utterance() {};
  window.speechSynthesis = {
    cancel: jest.fn(),
    getVoices: () => [{ lang: 'pl-PL' }],
    speak: jest.fn((utterance) => {
      utterance.onstart();
      utterance.onend();
    }),
  };
}

test.each(['picture-to-word', 'word-to-picture'])('%s does not unlock before a sound-off event arrives', async (mode) => {
  useRealGameAudio();
  openGame(mode);
  const listen = button('Posłuchaj');
  const choices = () => [...container.querySelectorAll('.games-choices button')];
  expect(choices().length).toBeGreaterThan(0);
  expect(choices().every(({ disabled }) => disabled)).toBe(true);

  localStorage.setItem('soundEnabled', 'false');
  await act(async () => listen.click());

  expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  expect(choices().every(({ disabled }) => disabled)).toBe(true);
});

test.each(['picture-to-word', 'word-to-picture'])('%s blocks an open round when another tab disables sound', async (mode) => {
  useRealGameAudio();
  openGame(mode);
  jest.useFakeTimers('legacy');
  try {
    await act(async () => {
      button('Posłuchaj').click();
      await Promise.resolve();
      jest.advanceTimersByTime(0);
    });
  } finally {
    jest.useRealTimers();
  }
  expect(container.querySelector('.games-choices button:not(:disabled)')).not.toBeNull();

  act(() => {
    localStorage.setItem('soundEnabled', 'false');
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'soundEnabled', oldValue: 'true', newValue: 'false', storageArea: localStorage,
    }));
  });
  expect(container.textContent).toContain('Ta zabawa potrzebuje dźwięku');
  expect(container.querySelector('.games-choices')).toBeNull();
});

test('Memory allows a missed pair to be turned back over and a finished board to be replayed', () => {
  openGame('memory');
  const cards = [...container.querySelectorAll('.games-memory button')];
  expect(cards).toHaveLength(12);
  tap(cards[0]);
  tap(cards[1]);
  expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj');
  tap(button('Zakryj karty'));
  expect(cards[0].textContent).toBe('❔');

  for (let i = 0; i < 6; i += 1) {
    tap(cards[i]);
    tap(cards[i + 6]);
  }
  tap(button('Zagraj jeszcze raz'));
  expect([...container.querySelectorAll('.games-memory button')].map((card) => card.textContent))
    .toEqual(Array(12).fill('❔'));
  expect(audio.speak).not.toHaveBeenCalled();
});

test('ten silent tasks allow retries and replay without updating category progress', () => {
  localStorage.setItem('learningProgress', '{"vehicles":["🚗"]}');
  openGame('odd-one-out');
  buildGameRounds('odd-one-out').forEach(({ target, options }) => {
    const wrong = options.find((item) => item !== target);
    tap(button(wrong.labels.pl));
    expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj');
    tap(button(target.labels.pl));
    tap(button('Dalej'));
  });
  tap(button('Zagraj jeszcze raz'));
  expect(container.textContent).toContain('1 / 10');
  expect(localStorage.getItem('learningProgress')).toBe('{"vehicles":["🚗"]}');
  expect(audio.speak).not.toHaveBeenCalled();
});

test('size ordering only accepts the smallest remaining picture at each step', () => {
  openGame('size');
  const choice = (size) => button(`kaczuszka, rozmiar ${size}%`);
  tap(choice(100));
  expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj');
  expect(button('Dalej')).toBeUndefined();
  [30, 50, 75, 100].forEach((size) => {
    tap(choice(size));
    expect(choice(size).disabled).toBe(true);
  });
  tap(button('Dalej'));
  expect(container.textContent).toContain('2 / 10');
});
