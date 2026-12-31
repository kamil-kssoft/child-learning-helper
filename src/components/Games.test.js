import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useParams } from 'react-router-dom';
import { useAudio } from '../hooks/useAudio';
import { buildGameRounds, MEMORY_PEEK_MS } from '../config/games';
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
  jest.useRealTimers();
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

function openGame(mode) {
  useParams.mockReturnValue({ mode });
  act(() => root.render(<Games />));
}

function button(name) {
  return [...container.querySelectorAll('button')].find((element) =>
    element.getAttribute('aria-label') === name || element.textContent.trim() === name);
}

function tap(element) {
  act(() => element.click());
}

test('the game picker links to all five modes', () => {
  openGame();
  expect(container.querySelector('a[href="/menu"]')).not.toBeNull();
  expect([...container.querySelectorAll('.games-picker a')].map((link) => link.getAttribute('href')))
    .toEqual(['memory', 'picture-to-word', 'word-to-picture', 'odd-one-out', 'size']
      .map((mode) => `/games/${mode}`));
});

test('a game keeps menu and the games list in the navigation', () => {
  openGame('odd-one-out');
  expect(container.querySelector('a[href="/menu"]').textContent).toContain('Menu');
  expect(container.querySelector('a[href="/games"]').textContent).toContain('Zabawy');
});

test('an unknown game mode shows the picker again', () => {
  openGame('pattern');
  expect(container.querySelector('.games-picker')).not.toBeNull();
  expect(container.querySelector('h1').textContent).toContain('Zabawy');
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

test.each(['picture-to-word', 'word-to-picture'])('%s keeps answers locked after a failed automatic prompt until replay succeeds', async (mode) => {
  audio.soundEnabled = true;
  window.speechSynthesis = {};
  window.SpeechSynthesisUtterance = function Utterance() {};
  audio.speak.mockResolvedValueOnce({ ok: false, issue: 'blocked' });
  await act(async () => openGame(mode));
  const answer = button(mode === 'picture-to-word' ? 'Wybieram: kaczuszka' : 'kaczuszka');
  expect(audio.speak).toHaveBeenCalledTimes(1);
  expect(answer.disabled).toBe(true);
  expect(container.querySelector('[role=alert]')).not.toBeNull();
  await act(async () => button('Posłuchaj').click());
  expect(answer.disabled).toBe(false);
});

function enableGameSpeech() {
  audio.soundEnabled = true;
  window.speechSynthesis = {};
  window.SpeechSynthesisUtterance = function Utterance() {};
}

test('picture-to-word reads the instruction on entry and skips it after the next round', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  let finish;
  audio.speak.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  openGame('picture-to-word');
  const rounds = buildGameRounds('picture-to-word');
  const firstWord = rounds[0].target.labels.pl;
  const secondWord = rounds[1].target.labels.pl;
  const answer = (label) => button(`Wybieram: ${label}`);
  expect(audio.speak.mock.calls[0][0]).toBe('Spójrz na obrazek i wybierz pasujące słowo.');
  expect(answer(firstWord).disabled).toBe(true);
  expect(audio.speak.mock.calls[0][1].requireCompletion).toBe(true);
  await act(async () => finish({ ok: true }));
  expect(answer(firstWord).disabled).toBe(false);
  tap(answer(firstWord));
  expect(container.textContent).toContain('Brawo!');
  expect(button('Dalej')).toBeUndefined();
  expect(container.textContent).toContain('1 / 10');
  await act(async () => jest.advanceTimersByTime(1199));
  expect(container.textContent).toContain('1 / 10');
  await act(async () => jest.advanceTimersByTime(1));
  expect(container.textContent).toContain('2 / 10');
  expect(audio.speak.mock.calls.map(([text]) => text)).toEqual([
    'Spójrz na obrazek i wybierz pasujące słowo.',
    'Brawo!',
  ]);
  expect(answer(secondWord).disabled).toBe(false);
  await act(async () => button('Posłuchaj').click());
  expect(audio.speak.mock.calls.at(-1)[0]).toBe('Spójrz na obrazek i wybierz pasujące słowo.');
});

test('picture-to-word keeps a wrong answer on the same round and still advances after a later success', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  await act(async () => openGame('picture-to-word'));
  const rounds = buildGameRounds('picture-to-word');
  const first = rounds[0];
  const wrong = first.options.find((item) => item !== first.target);
  tap(button(`Wybieram: ${wrong.labels.pl}`));
  expect(container.textContent).toContain('Spróbuj');
  expect(container.textContent).toContain('1 / 10');
  expect(button('Dalej')).toBeUndefined();
  await act(async () => jest.advanceTimersByTime(800));
  tap(button(`Wybieram: ${first.target.labels.pl}`));
  expect(container.textContent).toContain('Brawo!');
  await act(async () => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
});

test('picture-to-word reads the instruction again after replaying the game', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  await act(async () => openGame('picture-to-word'));
  for (const { target } of buildGameRounds('picture-to-word')) {
    await act(async () => {});
    tap(button(`Wybieram: ${target.labels.pl}`));
    await act(async () => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  await act(async () => {});
  expect(audio.speak.mock.calls.at(-1)[0]).toBe('Spójrz na obrazek i wybierz pasujące słowo.');
});

test('word-to-picture reads the tap instruction on entry and only the word after the next round', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  let finish;
  audio.speak.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  openGame('word-to-picture');
  const rounds = buildGameRounds('word-to-picture');
  const firstWord = rounds[0].target.labels.pl;
  const secondWord = rounds[1].target.labels.pl;
  expect(audio.speak.mock.calls[0][0]).toBe(`Dotknij tego obrazka: ${firstWord}.`);
  expect(button(firstWord).disabled).toBe(true);
  await act(async () => finish({ ok: true }));
  tap(button(firstWord));
  expect(container.textContent).toContain('Brawo!');
  expect(button('Dalej')).toBeUndefined();
  expect(container.textContent).toContain('1 / 10');
  await act(async () => jest.advanceTimersByTime(1199));
  expect(container.textContent).toContain('1 / 10');
  await act(async () => jest.advanceTimersByTime(1));
  expect(container.textContent).toContain('2 / 10');
  expect(audio.speak.mock.calls.map(([text]) => text)).toEqual([
    `Dotknij tego obrazka: ${firstWord}.`,
    'Brawo!',
    secondWord,
  ]);
  expect(button(secondWord).disabled).toBe(true);
  await act(async () => finish({ ok: true }));
  expect(button(secondWord).disabled).toBe(false);
  await act(async () => button('Posłuchaj').click());
  expect(audio.speak.mock.calls.at(-1)[0]).toBe(`Dotknij tego obrazka: ${secondWord}.`);
});

test('word-to-picture keeps a wrong answer on the same round and still advances after a later success', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  await act(async () => openGame('word-to-picture'));
  const rounds = buildGameRounds('word-to-picture');
  const first = rounds[0];
  const wrong = first.options.find((item) => item !== first.target);
  tap(button(wrong.labels.pl));
  expect(container.textContent).toContain('Spróbuj');
  expect(container.textContent).toContain('1 / 10');
  expect(button('Dalej')).toBeUndefined();
  await act(async () => jest.advanceTimersByTime(800));
  tap(button(first.target.labels.pl));
  expect(container.textContent).toContain('Brawo!');
  await act(async () => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
});

test('word-to-picture reads the tap instruction again after replaying the game', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  await act(async () => openGame('word-to-picture'));
  for (const { target } of buildGameRounds('word-to-picture')) {
    await act(async () => {});
    tap(button(target.labels.pl));
    await act(async () => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  await act(async () => {});
  const replayWord = buildGameRounds('word-to-picture')[0].target.labels.pl;
  expect(audio.speak.mock.calls.at(-1)[0]).toBe(`Dotknij tego obrazka: ${replayWord}.`);
});

test('picture-to-word option playback is separate and a failure does not lock choosing', async () => {
  audio.soundEnabled = true;
  window.speechSynthesis = {};
  window.SpeechSynthesisUtterance = function Utterance() {};
  await act(async () => openGame('picture-to-word'));
  const choose = button('Wybieram: kaczuszka');
  expect(choose.disabled).toBe(false);
  audio.speak.mockResolvedValueOnce({ ok: false, issue: 'blocked' });
  await act(async () => button('Posłuchaj: kaczuszka').click());
  expect(audio.speak.mock.calls[1][0]).toBe('kaczuszka');
  expect(choose.disabled).toBe(false);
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
  const choices = () => [...container.querySelectorAll('.games-choices button')];
  openGame(mode);
  expect(choices().every(({ disabled }) => disabled)).toBe(true);
  const started = new Promise((resolve) => {
    window.speechSynthesis.speak.mockImplementation(resolve);
  });
  const utterance = await started;
  utterance.onstart();
  localStorage.setItem('soundEnabled', 'false');
  await act(async () => utterance.onend());

  expect(choices().every(({ disabled }) => disabled)).toBe(true);
});

test.each(['picture-to-word', 'word-to-picture'])('%s blocks an open round when another tab disables sound', async (mode) => {
  useRealGameAudio();
  jest.useFakeTimers('legacy');
  try {
    openGame(mode);
    await act(async () => {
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

test('leaving a sound game aborts the pending prompt', async () => {
  audio.soundEnabled = true;
  window.speechSynthesis = { cancel: jest.fn() };
  window.SpeechSynthesisUtterance = function Utterance() {};
  let finish;
  audio.speak.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  openGame('word-to-picture');
  const { signal } = audio.speak.mock.calls[0][2];
  openGame();
  expect(signal.aborted).toBe(true);
  expect(window.speechSynthesis.cancel).toHaveBeenCalled();
  await act(async () => finish({ ok: true }));
  expect(container.querySelector('.games-picker')).not.toBeNull();
});

test('Memory hides Brawo and Spróbuj after each pair and shows Brawo only after the whole board', () => {
  jest.useFakeTimers();
  openGame('memory');
  const cards = [...container.querySelectorAll('.games-memory button')];
  const feedback = container.querySelector('.feedback-status');

  tap(cards[0]);
  tap(cards[1]);
  expect(feedback.textContent).toBe('');
  expect(container.textContent).not.toContain('Spróbuj');
  act(() => jest.advanceTimersByTime(MEMORY_PEEK_MS));
  expect(feedback.textContent).toBe('');

  tap(cards[0]);
  tap(cards[6]);
  expect(feedback.textContent).toBe('');
  expect(container.textContent).not.toContain('Brawo!');
  tap(cards[1]);
  expect(feedback.textContent).toBe('');

  for (let i = 1; i < 6; i += 1) {
    tap(cards[i]);
    tap(cards[i + 6]);
    if (i < 5) expect(feedback.textContent).toBe('');
  }
  expect(feedback.textContent).toContain('Brawo!');
});

test('Memory turns a missed pair back over by itself and replays a finished board', () => {
  jest.useFakeTimers();
  openGame('memory');
  const cards = [...container.querySelectorAll('.games-memory button')];
  expect(cards).toHaveLength(12);
  tap(cards[0]);
  tap(cards[1]);
  expect(container.querySelector('.feedback-status').textContent).toBe('');
  act(() => jest.advanceTimersByTime(MEMORY_PEEK_MS - 1));
  expect(cards[0].textContent).not.toBe('❔');
  expect(cards[2].disabled).toBe(true);
  act(() => jest.advanceTimersByTime(1));
  expect(cards[0].textContent).toBe('❔');
  expect(cards[1].textContent).toBe('❔');
  expect(cards[2].disabled).toBe(false);

  for (let i = 0; i < 6; i += 1) {
    tap(cards[i]);
    tap(cards[i + 6]);
  }
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  expect(button('Zagraj jeszcze raz')).toBeUndefined();
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.session-complete').textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  expect([...container.querySelectorAll('.games-memory button')].map((card) => card.textContent))
    .toEqual(Array(12).fill('❔'));
  expect(audio.speak).not.toHaveBeenCalled();
});

test('Memory can switch to a larger board and starts a fresh game', () => {
  jest.useFakeTimers();
  openGame('memory');
  expect(container.querySelectorAll('.games-memory button')).toHaveLength(12);
  expect(button('Mniejsza plansza').getAttribute('aria-pressed')).toBe('true');

  tap([...container.querySelectorAll('.games-memory button')][0]);
  tap(button('Większa plansza'));
  const cards = [...container.querySelectorAll('.games-memory button')];
  expect(cards).toHaveLength(16);
  expect(cards.map((card) => card.textContent)).toEqual(Array(16).fill('❔'));
  expect(button('Większa plansza').getAttribute('aria-pressed')).toBe('true');

  for (let i = 0; i < 8; i += 1) {
    tap(cards[i]);
    tap(cards[i + 8]);
  }
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  expect(button('Zagraj jeszcze raz')).toBeUndefined();
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.session-complete').textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  expect([...container.querySelectorAll('.games-memory button')]).toHaveLength(16);
  expect(button('Większa plansza').getAttribute('aria-pressed')).toBe('true');
});

test('ten silent tasks allow retries and replay without updating category progress', () => {
  jest.useFakeTimers();
  localStorage.setItem('learningProgress', '{"vehicles":["🚗"]}');
  openGame('odd-one-out');
  expect(container.querySelector('a[href="/menu"]')).not.toBeNull();
  expect(container.querySelector('a[href="/games"]')).not.toBeNull();
  buildGameRounds('odd-one-out').forEach(({ target, options }) => {
    const wrong = options.find((item) => item !== target);
    tap(button(wrong.labels.pl));
    expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj');
    tap(button(target.labels.pl));
    expect(button('Dalej')).toBeUndefined();
    act(() => jest.advanceTimersByTime(1200));
  });
  tap(button('Zagraj jeszcze raz'));
  expect(container.textContent).toContain('1 / 10');
  expect(localStorage.getItem('learningProgress')).toBe('{"vehicles":["🚗"]}');
  expect(audio.speak).not.toHaveBeenCalled();
});

test('odd-one-out reads the instruction on entry and skips it after the next round', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  audio.audioUnlocked = true;
  await act(async () => openGame('odd-one-out'));
  const rounds = buildGameRounds('odd-one-out');
  expect(audio.speak.mock.calls[0][0]).toBe('Wskaż obrazek, który nie pasuje do reszty.');
  tap(button(rounds[0].target.labels.pl));
  expect(container.textContent).toContain('Brawo!');
  expect(button('Dalej')).toBeUndefined();
  expect(container.textContent).toContain('1 / 10');
  await act(async () => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
  expect(audio.speak.mock.calls.map(([text]) => text)).toEqual([
    'Wskaż obrazek, który nie pasuje do reszty.',
    'Brawo!',
  ]);
  await act(async () => button('Posłuchaj').click());
  expect(audio.speak.mock.calls.at(-1)[0]).toBe('Wskaż obrazek, który nie pasuje do reszty.');
});

test('odd-one-out keeps a wrong answer on the same round and still advances after a later success', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  audio.audioUnlocked = true;
  await act(async () => openGame('odd-one-out'));
  const first = buildGameRounds('odd-one-out')[0];
  const wrong = first.options.find((item) => item !== first.target);
  tap(button(wrong.labels.pl));
  expect(container.textContent).toContain('Spróbuj');
  expect(container.textContent).toContain('1 / 10');
  expect(button('Dalej')).toBeUndefined();
  await act(async () => jest.advanceTimersByTime(800));
  tap(button(first.target.labels.pl));
  expect(container.textContent).toContain('Brawo!');
  await act(async () => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
  expect(audio.speak.mock.calls.map(([text]) => text)).toEqual([
    'Wskaż obrazek, który nie pasuje do reszty.',
    'Spróbuj jeszcze raz',
    'Brawo!',
  ]);
});

test('odd-one-out reads the instruction again after replaying the game', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  audio.audioUnlocked = true;
  await act(async () => openGame('odd-one-out'));
  for (const { target } of buildGameRounds('odd-one-out')) {
    tap(button(target.labels.pl));
    await act(async () => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  await act(async () => {});
  expect(audio.speak.mock.calls.at(-1)[0]).toBe('Wskaż obrazek, który nie pasuje do reszty.');
});

test('size ordering only accepts the smallest remaining picture at each step', () => {
  jest.useFakeTimers();
  openGame('size');
  const choice = (size) => button(`kaczuszka, rozmiar ${size}%`);
  tap(choice(100));
  expect(container.querySelector('[role=status]').textContent).toContain('Spróbuj');
  expect(button('Dalej')).toBeUndefined();
  [30, 50, 75, 100].forEach((size) => {
    tap(choice(size));
    expect(choice(size).disabled).toBe(true);
  });
  act(() => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
});

function solveSizeRound(label) {
  [30, 50, 75, 100].forEach((size) => tap(button(`${label}, rozmiar ${size}%`)));
}

test('size reads the instruction on entry and skips it after the next round', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  audio.audioUnlocked = true;
  await act(async () => openGame('size'));
  const rounds = buildGameRounds('size');
  expect(audio.speak.mock.calls[0][0]).toBe('Dotykaj obrazków od najmniejszego do największego.');
  solveSizeRound(rounds[0].target.labels.pl);
  expect(container.textContent).toContain('Brawo!');
  expect(button('Dalej')).toBeUndefined();
  expect(container.textContent).toContain('1 / 10');
  await act(async () => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
  expect(audio.speak.mock.calls.map(([text]) => text)).toEqual([
    'Dotykaj obrazków od najmniejszego do największego.',
    'Dobrze, wybierz następny.',
    'Dobrze, wybierz następny.',
    'Dobrze, wybierz następny.',
    'Brawo!',
  ]);
  await act(async () => button('Posłuchaj').click());
  expect(audio.speak.mock.calls.at(-1)[0]).toBe('Dotykaj obrazków od najmniejszego do największego.');
});

test('size keeps a wrong answer on the same round and still advances after a later success', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  audio.audioUnlocked = true;
  await act(async () => openGame('size'));
  const first = buildGameRounds('size')[0];
  tap(button(`${first.target.labels.pl}, rozmiar 100%`));
  expect(container.textContent).toContain('Spróbuj');
  expect(container.textContent).toContain('1 / 10');
  expect(button('Dalej')).toBeUndefined();
  await act(async () => jest.advanceTimersByTime(800));
  solveSizeRound(first.target.labels.pl);
  expect(container.textContent).toContain('Brawo!');
  await act(async () => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('2 / 10');
  expect(audio.speak.mock.calls.map(([text]) => text)).toEqual([
    'Dotykaj obrazków od najmniejszego do największego.',
    'Spróbuj jeszcze raz',
    'Dobrze, wybierz następny.',
    'Dobrze, wybierz następny.',
    'Dobrze, wybierz następny.',
    'Brawo!',
  ]);
});

test('size reads the instruction again after replaying the game', async () => {
  jest.useFakeTimers();
  enableGameSpeech();
  audio.audioUnlocked = true;
  await act(async () => openGame('size'));
  for (const { target } of buildGameRounds('size')) {
    solveSizeRound(target.labels.pl);
    await act(async () => jest.advanceTimersByTime(1200));
  }
  expect(container.textContent).toContain('Koniec.');
  tap(button('Zagraj jeszcze raz'));
  await act(async () => {});
  expect(audio.speak.mock.calls.at(-1)[0]).toBe('Dotykaj obrazków od najmniejszego do największego.');
});
