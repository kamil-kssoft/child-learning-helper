import { useEffect, useId, useState } from 'react';
import { createMathRound, MATH_LEVELS } from '../config/pictureMath';
import { SESSION_ROUNDS } from '../config/session';
import { useAudio } from '../hooks/useAudio';
import { useFeedback } from '../hooks/useFeedback';
import { useT } from '../i18n/LocaleContext';
import BackButton from './BackButton';
import Feedback from './Feedback';
import ListenButton from './ListenButton';
import SessionComplete from './SessionComplete';
import SoundPermissionMessage from './SoundPermissionMessage';
import SoundUnlockBanner from './SoundUnlockBanner';
import './ListenButton.css';
import './PictureMath.css';

function Apples({ count, onMove, moveLabel, disabled, appleLabel }) {
  return (
    <span className="math-apples">
      {Array.from({ length: count }, (_, i) => onMove ? (
        <button type="button" className="math-apple" key={i} onClick={onMove} disabled={disabled} aria-label={moveLabel}>
          <span aria-hidden="true">🍎</span>
        </button>
      ) : (
        <span key={i} role={appleLabel ? 'img' : undefined} aria-label={appleLabel} aria-hidden={!appleLabel}>
          🍎
        </span>
      ))}
    </span>
  );
}

function Basket({ count, decorative = false }) {
  const t = useT();
  return (
    <span
      className="math-basket"
      aria-hidden={decorative}
      role={decorative ? undefined : count === 0 ? 'img' : 'group'}
      aria-label={decorative ? undefined : t(count === 0 ? 'math.emptyBasket' : 'math.basket')}
    >
      <span aria-hidden="true">🧺</span>
      <Apples count={count} appleLabel={decorative ? undefined : t('math.apple')} />
    </span>
  );
}

function BasketChoice({ count, label, disabled, onClick }) {
  const t = useT();
  const descriptionId = useId();
  return (
    <button type="button" disabled={disabled} aria-label={label} aria-describedby={descriptionId} onClick={onClick}>
      <Basket count={count} decorative />
      <span id={descriptionId} hidden>{t('math.appleCount', { count })}</span>
    </button>
  );
}

function promptFor(t, round) {
  return t(`math.prompt.${round.prompt || round.kind}`, { amount: round.amount });
}

function PictureMath() {
  const t = useT();
  const {
    speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue,
  } = useAudio();
  const [level, setLevel] = useState(MATH_LEVELS[0]);
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(() => createMathRound(MATH_LEVELS[0], 0));
  const [basket, setBasket] = useState(0);
  const [feedback, showFeedback] = useFeedback(round);
  const [completed, setCompleted] = useState(0);
  const [solved, setSolved] = useState(false);
  const [finished, setFinished] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const prompt = promptFor(t, round);

  function startRound(nextLevel, nextIndex) {
    const nextRound = createMathRound(nextLevel, nextIndex);
    setLevel(nextLevel);
    setIndex(nextIndex);
    setRound(nextRound);
    setBasket(nextRound.start ?? 0);
    setSolved(false);
    setFinished(false);
  }

  function replay() {
    setCompleted(0);
    startRound(level, 0);
  }

  useEffect(() => {
    if (!finished && soundEnabled && audioUnlocked) speak(prompt);
  }, [finished, prompt, round, speak, soundEnabled, audioUnlocked]);

  function check(answer) {
    if (solved || finished) return;
    const correct = answer === round.answer;
    if (correct) {
      const nextCompleted = completed + 1;
      setSolved(true);
      setCompleted(nextCompleted);
      showFeedback('success', () => {
        if (nextCompleted >= SESSION_ROUNDS) {
          setFinished(true);
          setSolved(false);
          return;
        }
        startRound(level, index + 1);
      });
    } else {
      showFeedback('wrong');
    }
    speak(t(correct ? 'feedback.success' : 'feedback.wrongSpeech'));
  }

  function moveApple(change) {
    setBasket((count) => count + change);
  }

  // Apples are moved between two trays, so any move can also be undone by touch.
  const totalApples = round.kind === 'add' ? level.max : round.start;
  const basketMinimum = round.kind === 'add' ? round.start : level.min;
  const arithmetic = round.kind === 'add' || round.kind === 'subtract';

  return (
    <main className="picture-math">
      <BackButton />
      <h1>{t('menu.item.math')}</h1>
      {soundEnabled && !audioUnlocked && (
        <SoundUnlockBanner isUnlocking={unlocking} onUnlock={async () => {
          setUnlocking(true);
          await unlockAudio();
          setUnlocking(false);
        }} />
      )}
      <div className="math-controls" role="group" aria-label={t('math.level')}>
        {MATH_LEVELS.map((option) => (
          <button type="button" key={option.max} aria-pressed={option === level} onClick={() => {
            if (option !== level) {
              setCompleted(0);
              startRound(option, 0);
            }
          }}>
            {option.min}–{option.max}
          </button>
        ))}
      </div>

      {finished ? (
        <SessionComplete onReplay={replay} />
      ) : (
        <>
      <h2>{prompt}</h2>
      <ListenButton label={t('math.listen')} onClick={() => speak(prompt)} />
      {soundEnabled && (
        <SoundPermissionMessage issue={permissionIssue} onDismiss={clearPermissionIssue} />
      )}

      {round.kind === 'count' && (
        <>
          <Basket count={round.answer} />
          <div className="math-choices">
            {round.options.map((option) => (
              <button type="button" key={option} disabled={solved} aria-label={String(option)} onClick={() => check(option)}>
                <strong aria-hidden="true">{option}</strong>
                <span className="math-dots" aria-hidden="true">
                  {Array.from({ length: option }, (_, i) => <span key={i} />)}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {round.kind === 'compare' && (
        <div className="math-choices math-compare">
          <BasketChoice count={round.left} label={t('math.left')} disabled={solved} onClick={() => check('left')} />
          <BasketChoice count={round.right} label={t('math.right')} disabled={solved} onClick={() => check('right')} />
          <button type="button" disabled={solved} aria-label={t('math.equal')} onClick={() => check('equal')}>
            <strong aria-hidden="true">=</strong>
          </button>
        </div>
      )}

      {arithmetic && (
        <>
          <div className="math-operation" aria-hidden="true">
            <strong>{round.kind === 'add' ? '+' : '−'}</strong>
            <Apples count={round.amount} />
          </div>
          <div className="math-trays">
            <section className="math-tray" aria-label={t('math.plate')}>
              <span aria-hidden="true">🍽️</span>
              <Apples count={totalApples - basket} onMove={() => moveApple(1)} moveLabel={t('math.toBasket')} disabled={solved} />
            </section>
            <span className="math-arrow" aria-hidden="true">{round.kind === 'add' ? '➡️' : '⬅️'}</span>
            <section className="math-tray math-tray-basket" aria-label={t('math.basket')}>
              <span aria-hidden="true">🧺</span>
              <Apples count={basket} onMove={() => moveApple(-1)} moveLabel={t('math.fromBasket')} disabled={solved || basket <= basketMinimum} />
            </section>
          </div>
          {!solved && (
            <button type="button" className="math-check" aria-label={t('math.check')} onClick={() => check(basket)}>
              <span aria-hidden="true">✓</span> {t('math.check')}
            </button>
          )}
        </>
      )}

      <p className="math-completed" role="status">{t('progress.session', { current: Math.min(solved ? completed : completed + 1, SESSION_ROUNDS), total: SESSION_ROUNDS })}</p>
      <Feedback type={feedback} />
        </>
      )}
    </main>
  );
}

export default PictureMath;
