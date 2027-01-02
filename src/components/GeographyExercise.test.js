import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import {
  CAPITALS_PROGRESS,
  countryItems,
  getCapitalLabel,
  getCountryLabel,
  OUTLINES_PROGRESS,
} from '../config/countries';
import { loadProgress, markItemComplete } from '../utils/learningProgress';
import { setAudioUnlocked, setSoundEnabled } from '../utils/audioSettings';
import { speakText } from '../utils/speech';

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
  window.history.replaceState(null, '', '/menu');
  window.matchMedia = jest.fn(() => ({ matches: false }));
  window.scrollTo = jest.fn();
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

function open(path) {
  window.history.replaceState(null, '', path);
  act(() => root.render(<App />));
}

function tap(element) {
  expect(element).toBeTruthy();
  act(() => element.click());
}

function button(name) {
  return [...container.querySelectorAll('button')]
    .find((element) => (element.getAttribute('aria-label') || element.textContent.trim()) === name);
}

function choiceButtons() {
  return [...container.querySelectorAll('.geography-choice > button:first-child')];
}

function choiceLabels() {
  return choiceButtons().map((element) => element.textContent.trim());
}

test('menu opens capitals and outlines next to flags with learn and quiz counts', () => {
  setSoundEnabled(false);
  open('/menu');
  const flags = container.querySelector('a[href^="/flags"]');
  const capitals = container.querySelector('a[href^="/capitals"]');
  const outlines = container.querySelector('a[href^="/country-outlines"]');
  expect(flags.closest('.menu-section').querySelector('h2').textContent).toBe('Świat i zabawa');
  expect(capitals.closest('.menu-section')).toBe(flags.closest('.menu-section'));
  expect(outlines.closest('.menu-section')).toBe(flags.closest('.menu-section'));
  expect(capitals.textContent).toContain('Stolice');
  expect(outlines.textContent).toContain('Kontury krajów');
  expect(capitals.getAttribute('href')).toBe('/capitals?a=1&count=1&randomize=0');
  expect(outlines.getAttribute('href')).toBe('/country-outlines?a=1&count=1&randomize=0');
  expect(capitals.querySelector('[role=progressbar]').getAttribute('aria-valuemax')).toBe('58');
  expect(outlines.querySelector('[role=progressbar]').getAttribute('aria-valuemax')).toBe('58');

  localStorage.setItem('testMode', 'true');
  localStorage.setItem('quizCount', '4');
  localStorage.setItem('randomize', 'true');
  act(() => root.unmount());
  root = createRoot(container);
  open('/menu');
  expect(container.querySelector('a[href^="/capitals"]').getAttribute('href'))
    .toBe('/capitals?a=1&count=4&randomize=1');
  expect(container.querySelector('a[href^="/country-outlines"]').getAttribute('href'))
    .toBe('/country-outlines?a=1&count=4&randomize=1');
});

test('capitals learn shows the country and capital, saves progress, and resumes', () => {
  setSoundEnabled(false);
  open('/capitals?a=1&count=1&randomize=0');
  expect(container.querySelector('a[href="/menu"]').textContent).toContain('Menu');
  expect(container.textContent).toContain('Francja');
  expect(container.textContent).toContain('Paryż');
  expect(container.textContent).toContain('1 / 58');
  expect(choiceButtons()).toHaveLength(0);
  tap(container.querySelector('.geography-learn-card'));
  expect(loadProgress()[CAPITALS_PROGRESS]).toEqual(['FR']);
  expect(container.textContent).toContain('Hiszpania');
  expect(container.textContent).toContain('Madryt');

  act(() => root.unmount());
  root = createRoot(container);
  open('/capitals?a=1&count=1&randomize=0');
  expect(container.textContent).toContain('Hiszpania');
});

test('capitals quiz uses the menu count, retries, listens, and auto-advances', () => {
  jest.useFakeTimers();
  setSoundEnabled(true);
  setAudioUnlocked(true);
  open('/capitals?a=1&count=4&randomize=0');
  expect(container.textContent).toContain('Która stolica pasuje do kraju?');
  expect(container.querySelector('.geography-prompt').textContent).toContain('Francja');
  expect(choiceLabels()).toHaveLength(4);
  expect(choiceLabels()).toContain('Paryż');
  expect(container.querySelectorAll('.geography-choice .geography-listen')).toHaveLength(4);

  const spoken = () => speakText.mock.calls.map(([text]) => text);
  expect(spoken()[0]).toBe('Która stolica pasuje do kraju? Francja');
  tap(button('Posłuchaj'));
  expect(spoken().at(-1)).toBe('Która stolica pasuje do kraju? Francja');
  tap(button('Posłuchaj: Paryż'));
  expect(spoken().at(-1)).toBe('Paryż');

  const wrong = choiceButtons().find((element) => element.textContent.trim() !== 'Paryż');
  tap(wrong);
  expect(container.querySelector('.feedback-status').textContent).toContain('Spróbuj jeszcze raz!');
  expect(container.querySelector('.geography-prompt').textContent).toContain('Francja');
  expect(loadProgress()[CAPITALS_PROGRESS]).toBeUndefined();
  act(() => jest.advanceTimersByTime(800));
  tap(choiceButtons().find((element) => element.textContent.trim() === 'Paryż'));
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  expect(button('Dalej')).toBeUndefined();
  expect(loadProgress()[CAPITALS_PROGRESS]).toEqual(['FR']);
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.geography-prompt').textContent).toContain('Hiszpania');
  expect(container.textContent).not.toContain('Która stolica pasuje do kraju?');
  expect(spoken().at(-1)).toBe('Hiszpania');
  tap(button('Posłuchaj'));
  expect(spoken().at(-1)).toBe('Która stolica pasuje do kraju? Hiszpania');
});

test('outlines learn shows a large silhouette with the country name', () => {
  setSoundEnabled(false);
  open('/country-outlines?a=1&count=1&randomize=0');
  const outline = container.querySelector('.geography-outline');
  expect(outline.getAttribute('src')).toBe('/img/country-outlines/fr.svg');
  expect(outline.getAttribute('alt')).toBe('Kontur kraju');
  expect(container.textContent).toContain('Francja');
  tap(container.querySelector('.geography-learn-card'));
  expect(loadProgress()[OUTLINES_PROGRESS]).toEqual(['FR']);
  expect(container.querySelector('.geography-outline').getAttribute('src')).toBe('/img/country-outlines/es.svg');
});

test('outlines quiz reads the instruction only at the start and lets each name be played', () => {
  jest.useFakeTimers();
  setSoundEnabled(true);
  setAudioUnlocked(true);
  document.documentElement.scrollTop = 400;
  open('/country-outlines?a=1&count=4&randomize=0');
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(container.querySelector('.geography-outline').getAttribute('src')).toBe('/img/country-outlines/fr.svg');
  expect(choiceLabels()).toHaveLength(4);
  expect(choiceLabels()).toContain('Francja');
  expect(container.querySelectorAll('.geography-choice .geography-listen')).toHaveLength(4);
  const spoken = () => speakText.mock.calls.map(([text]) => text);
  expect(spoken()[0]).toBe('Który kraj ma ten kontur?');
  tap(button('Posłuchaj: Francja'));
  expect(spoken().at(-1)).toBe('Francja');

  tap(choiceButtons().find((element) => element.textContent.trim() !== 'Francja'));
  expect(container.querySelector('.feedback-status').textContent).toContain('Spróbuj jeszcze raz!');
  act(() => jest.advanceTimersByTime(800));
  tap(choiceButtons().find((element) => element.textContent.trim() === 'Francja'));
  expect(container.querySelector('.feedback-status').textContent).toContain('Brawo!');
  act(() => jest.advanceTimersByTime(1200));
  expect(container.querySelector('.geography-outline').getAttribute('src')).toBe('/img/country-outlines/es.svg');
  expect(container.textContent).not.toContain('Który kraj ma ten kontur?');
  expect(spoken().filter((text) => text === 'Który kraj ma ten kontur?')).toHaveLength(1);
  tap(button('Posłuchaj'));
  expect(spoken().at(-1)).toBe('Który kraj ma ten kontur?');
});

test('sound off hides listen buttons and progress stays separate from flags', () => {
  setSoundEnabled(false);
  open('/capitals?a=1&count=4&randomize=0');
  expect(container.querySelector('.listen-button')).toBeNull();
  expect(container.querySelector('.geography-listen')).toBeNull();
  expect(speakText).not.toHaveBeenCalled();
  tap(choiceButtons().find((element) => element.textContent.trim() === getCapitalLabel(countryItems[0], 'pl')));
  expect(loadProgress()[CAPITALS_PROGRESS]).toEqual(['FR']);
  expect(loadProgress().flags).toBeUndefined();
  expect(loadProgress()[OUTLINES_PROGRESS]).toBeUndefined();
});

test('a finished capitals session can be replayed without clearing progress', () => {
  jest.useFakeTimers();
  setSoundEnabled(false);
  countryItems.slice(0, -1).forEach((item) => markItemComplete(CAPITALS_PROGRESS, item.id));
  open('/capitals?a=1&count=2&randomize=0');
  expect(container.querySelector('.geography-prompt').textContent).toContain(getCountryLabel(countryItems.at(-1), 'pl'));
  tap(choiceButtons().find((element) => (
    element.textContent.trim() === getCapitalLabel(countryItems.at(-1), 'pl')
  )));
  act(() => jest.advanceTimersByTime(1200));
  expect(container.textContent).toContain('Koniec.');
  expect(loadProgress()[CAPITALS_PROGRESS]).toHaveLength(58);
  tap(button('Zagraj jeszcze raz'));
  expect(container.querySelector('.geography-prompt').textContent).toContain('Francja');
  expect(container.textContent).toContain('Która stolica pasuje do kraju?');
  expect(loadProgress()[CAPITALS_PROGRESS]).toHaveLength(58);
});
