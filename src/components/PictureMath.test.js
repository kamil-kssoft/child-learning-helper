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
  jest.useRealTimers();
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

const next = async () => {
  await act(async () => {
    jest.advanceTimersByTime(1200);
  });
};
const status = () => container.querySelector('.math-completed').textContent;
const feedback = () => container.querySelector('.feedback-status').textContent;

test('the Maths tile leads to touch rounds, supports retry, and keeps progress only until leaving', async () => {
  jest.useFakeTimers();
  await act(async () => root.render(<App />));
  const tile = container.querySelector('a[href="/math"]');
  expect(tile.textContent).toContain('Matematyka');
  expect(tile.previousElementSibling.getAttribute('href')).toBe('/counting?a=1&count=1&randomize=0');
  expect(tile.querySelector('[role="progressbar"]')).toBeNull();
  await click(tile);
  expect(status()).toContain('1 / 10');

  const prompt = container.querySelector('h2').textContent;
  await click(button('Posłuchaj polecenia'));
  expect(speakText).toHaveBeenLastCalledWith(prompt, { enabled: true, rate: 0.85, lang: 'pl-PL' });
  await click(button('3'));
  expect(feedback()).toContain('Spróbuj jeszcze raz!');
  expect(status()).toContain('1 / 10');
  expect(container.querySelector('h2').textContent).toBe(prompt);
  await click(button('1'));
  expect(feedback()).toContain('Brawo!');
  expect(status()).toContain('1 / 10');
  expect(button('1').disabled).toBe(true);
  expect([...container.querySelectorAll('button')].some((item) => item.textContent.trim() === 'Dalej')).toBe(false);

  await next();
  expect(feedback()).toBe('');
  await click(button('Tyle samo'));
  expect(feedback()).toContain('Spróbuj jeszcze raz!');
  await click(button('Lewy koszyk'));
  await next();

  await click(button('Sprawdź'));
  expect(feedback()).toContain('Spróbuj jeszcze raz!');
  await click(button('Przenieś jabłko do koszyka'));
  await click(button('Przenieś jabłko do koszyka'));
  await click(button('Sprawdź'));
  expect(feedback()).toContain('Spróbuj jeszcze raz!');
  await click(button('Przenieś jabłko z koszyka na talerz'));
  await click(button('Sprawdź'));
  expect(status()).toContain('3 / 10');
  await next();

  await click(button('Przenieś jabłko z koszyka na talerz'));
  await click(button('Sprawdź'));
  expect(status()).toContain('4 / 10');
  expect(loadProgress()).toEqual({});

  await click(container.querySelector('a[href="/menu"]'));
  await click(container.querySelector('a[href="/math"]'));
  expect(status()).toContain('1 / 10');
});

test('screen readers can count individual apples and get the contents of both comparison choices', async () => {
  random.mockReturnValue(0.3);
  window.history.replaceState(null, '', '/math');
  await act(async () => root.render(<App />));

  const basket = container.querySelector('[role="group"][aria-label="Koszyk"]');
  expect(basket).not.toBeNull();
  const apples = basket.querySelectorAll('[role="img"][aria-label="Jabłko"]');
  expect(apples).toHaveLength(2);
  apples.forEach((apple) => {
    expect(apple.closest('[aria-hidden="true"], [hidden]')).toBeNull();
  });

  jest.useFakeTimers();
  await click(button('2'));
  random.mockReturnValue(0);
  await next();

  for (const [name, count] of [['Lewy koszyk', 2], ['Prawy koszyk', 1]]) {
    const choice = button(name);
    expect(choice.closest('[aria-hidden="true"], [hidden]')).toBeNull();
    const description = document.getElementById(choice.getAttribute('aria-describedby'));
    expect(description?.textContent).toBe(`Liczba jabłek: ${count}`);
  }
});

test('the manual level includes zero and speech uses the saved sound settings', async () => {
  localStorage.setItem('soundEnabled', 'false');
  localStorage.setItem('speechRate', '1.2');
  window.history.replaceState(null, '', '/math');
  await act(async () => root.render(<App />));
  expect(container.querySelector('[aria-label="0"]')).toBeNull();
  await click(button('0–10'));
  expect(button('0–10').getAttribute('aria-pressed')).toBe('true');
  const emptyBasket = container.querySelector('[role="img"][aria-label="Pusty koszyk"]');
  expect(emptyBasket).not.toBeNull();
  expect(emptyBasket.closest('[aria-hidden="true"], [hidden]')).toBeNull();
  await click(button('Posłuchaj polecenia'));
  expect(speakText).toHaveBeenLastCalledWith(expect.any(String), { enabled: false, rate: 1.2, lang: 'pl-PL' });
  await click(button('0'));
  expect(status()).toContain('1 / 10');
});

test('each answer result is read only once', async () => {
  window.history.replaceState(null, '', '/math');
  await act(async () => root.render(<App />));
  const spoken = () => speakText.mock.calls.map(([text]) => text);
  speakText.mockClear();
  await click(button('3'));
  expect(spoken()).toEqual(['Spróbuj jeszcze raz']);
  speakText.mockClear();
  await click(button('1'));
  expect(spoken()).toEqual(['Brawo!']);
});
