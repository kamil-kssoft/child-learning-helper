import { act } from 'react';
import { createRoot } from 'react-dom/client';
import Feedback from './Feedback';
import { useFeedback } from '../hooks/useFeedback';
import { useAudio } from '../hooks/useAudio';

jest.mock('../hooks/useAudio');

beforeEach(() => {
  useAudio.mockReturnValue({ soundEnabled: false, speak: jest.fn().mockResolvedValue({ ok: true }) });
});

test('reads the overlay label when sound is enabled', () => {
  const speak = jest.fn().mockResolvedValue({ ok: true });
  useAudio.mockReturnValue({ soundEnabled: true, speak });
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    act(() => root.render(<Feedback type="success" />));
    expect(speak).toHaveBeenCalledWith('Brawo!');
    act(() => root.render(<Feedback type="wrong" />));
    expect(speak).toHaveBeenCalledWith('Spróbuj jeszcze raz');
  } finally {
    act(() => root.unmount());
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});

test('shared feedback restarts on repeat and uses 800 ms for mistakes and 1200 ms for success', () => {
  jest.useFakeTimers();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  const root = createRoot(container);
  const onDone = jest.fn();
  function Exercise() {
    const [feedback, showFeedback] = useFeedback();
    return <>
      <button onClick={() => showFeedback('wrong')}>Wrong</button>
      <button onClick={() => showFeedback('success', onDone)}>Correct</button>
      <Feedback type={feedback} />
    </>;
  }
  try {
    act(() => root.render(<Exercise />));
    const [wrong, correct] = container.querySelectorAll('button');
    const status = () => container.querySelector('[role=status] .feedback-text')?.textContent || '';
    const tick = (ms) => act(() => jest.advanceTimersByTime(ms));
    act(() => wrong.click());
    tick(500);
    act(() => wrong.click());
    tick(799);
    expect(status()).toBe('Spróbuj jeszcze raz!');
    tick(1);
    expect(status()).toBe('');
    act(() => correct.click());
    tick(1199);
    expect(status()).toBe('Brawo!');
    expect(onDone).not.toHaveBeenCalled();
    tick(1);
    expect(status()).toBe('');
    expect(onDone).toHaveBeenCalledTimes(1);
    act(() => correct.click());
  } finally {
    act(() => root.unmount());
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('switching rounds clears feedback and cancels its pending completion', () => {
  jest.useFakeTimers();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  const root = createRoot(container);
  const onDone = jest.fn();
  function Exercise({ round }) {
    const [feedback, showFeedback] = useFeedback(round);
    return <>
      <button onClick={() => showFeedback('success', onDone)}>Correct</button>
      <Feedback type={feedback} />
    </>;
  }
  const status = () => container.querySelector('.feedback-status').textContent;
  try {
    act(() => root.render(<Exercise round={0} />));
    act(() => container.querySelector('button').click());
    expect(container.querySelector('.feedback-status .feedback-text')?.textContent).toBe('Brawo!');
    act(() => root.render(<Exercise round={1} />));
    expect(status()).toBe('');
    act(() => root.render(<Exercise round={0} />));
    expect(status()).toBe('');
    act(() => jest.advanceTimersByTime(1200));
    expect(onDone).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
