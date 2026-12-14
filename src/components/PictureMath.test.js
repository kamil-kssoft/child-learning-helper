import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { TextDecoder, TextEncoder } from 'util';
import { speakText } from '../utils/speech';
import { loadProgress } from '../utils/learningProgress';

// CRA's Jest resolver cannot load the react-router-dom v7 re-export package.
jest.mock('react-router-dom', () => jest.requireActual('react-router'), { virtual: true });

jest.mock('../utils/speech', () => ({
  speakText: jest.fn(async () => ({ ok: true })),
}));

let root;
let container;
let random;
let App;

beforeAll(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
  App = require('../App').default;
});

afterAll(() => {
  delete global.IS_REACT_ACT_ENVIRONMENT;
  delete global.TextEncoder;
  delete global.TextDecoder;
});

beforeEach(() => {
  localStorage.clear();
  speakText.mockClear();
  random = jest.spyOn(Math, 'random').mockReturnValue(0);
  window.history.replaceState(null, '', '/menu');
  window.matchMedia = jest.fn(() => ({ matches: false }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  random.mockRestore();
});

function button(name) {
  const match = [...container.querySelectorAll('button')].find((item) =>
    item.getAttribute('aria-label') === name || item.textContent.trim() === name
  );
  expect(match).toBeDefined();
  return match;
}

async function click(element) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  });
}

const next = () => click(button('Dalej'));
const status = () => container.querySelector('[role="status"]').textContent;

test('the Maths tile leads to touch rounds, supports retry, and keeps progress only until leaving', async () => {
  await act(async () => root.render(<App />));
  const tile = container.querySelector('a[href="/math"]');
  expect(tile.textContent).toContain('Matematyka');
  expect(tile.previousElementSibling.getAttribute('href')).toBe('/counting?a=1&count=1&randomize=0');
  expect(tile.querySelector('[role="progressbar"]')).toBeNull();
  await click(tile);
  expect(status()).toContain('Rozwiązane zadania: 0');

  const prompt = container.querySelector('h2').textContent;
  await click(button('Posłuchaj polecenia'));
  expect(speakText).toHaveBeenLastCalledWith(prompt, { enabled: true, rate: 0.85, lang: 'pl-PL' });
  await click(button('3'));
  expect(status()).toContain('Spróbuj jeszcze raz!');
  expect(status()).toContain('Rozwiązane zadania: 0');
  expect(container.querySelector('h2').textContent).toBe(prompt);
  await click(button('1'));
  expect(status()).toContain('Rozwiązane zadania: 1');
  expect(button('1').disabled).toBe(true);

  await next();
  await click(button('Tyle samo'));
  expect(status()).toContain('Spróbuj jeszcze raz!');
  await click(button('Lewy koszyk'));
  await next();

  await click(button('Sprawdź'));
  expect(status()).toContain('Spróbuj jeszcze raz!');
  await click(button('Przenieś jabłko do koszyka'));
  await click(button('Przenieś jabłko do koszyka'));
  await click(button('Sprawdź'));
  expect(status()).toContain('Spróbuj jeszcze raz!');
  await click(button('Przenieś jabłko z koszyka na talerz'));
  await click(button('Sprawdź'));
  expect(status()).toContain('Rozwiązane zadania: 3');
  await next();

  await click(button('Przenieś jabłko z koszyka na talerz'));
  await click(button('Sprawdź'));
  expect(status()).toContain('Rozwiązane zadania: 4');
  expect(loadProgress()).toEqual({});

  await click(container.querySelector('a[href="/menu"]'));
  await click(container.querySelector('a[href="/math"]'));
  expect(status()).toContain('Rozwiązane zadania: 0');
});

test('the manual level includes zero and speech uses the saved sound settings', async () => {
  localStorage.setItem('soundEnabled', 'false');
  localStorage.setItem('speechRate', '1.2');
  window.history.replaceState(null, '', '/math');
  await act(async () => root.render(<App />));
  expect(container.querySelector('[aria-label="0"]')).toBeNull();
  await click(button('0–10'));
  expect(button('0–10').getAttribute('aria-pressed')).toBe('true');
  await click(button('Posłuchaj polecenia'));
  expect(speakText).toHaveBeenLastCalledWith(expect.any(String), { enabled: false, rate: 1.2, lang: 'pl-PL' });
  await click(button('0'));
  expect(status()).toContain('Rozwiązane zadania: 1');
});
