import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildCountrySequence,
  buildQuizRound,
  CAPITALS_PROGRESS,
  getCapitalLabel,
  getCountryLabel,
  getFirstUnfinishedCountry,
  OUTLINES_PROGRESS,
} from '../config/countries';
import { useAudio } from '../hooks/useAudio';
import { useFeedback } from '../hooks/useFeedback';
import { useLearningProgress } from '../hooks/useLearningProgress';
import { useLocale, useT } from '../i18n/LocaleContext';
import { loadProgress } from '../utils/learningProgress';
import BackButton from './BackButton';
import Feedback from './Feedback';
import ListenButton from './ListenButton';
import ProgressBar from './ProgressBar';
import SessionComplete from './SessionComplete';
import SoundPermissionMessage from './SoundPermissionMessage';
import SoundUnlockBanner from './SoundUnlockBanner';
import './ListenButton.css';
import './ProgressBar.css';
import './GeographyExercise.css';

function requestedCount() {
  const parsed = parseInt(new URLSearchParams(window.location.search).get('count') || '1', 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

function requestedRandomize() {
  return new URLSearchParams(window.location.search).get('randomize') === '1';
}

function GeographyExercise({ mode }) {
  const t = useT();
  const { locale } = useLocale();
  const isCapitals = mode === 'capitals';
  const progressKey = isCapitals ? CAPITALS_PROGRESS : OUTLINES_PROGRESS;
  const quizKind = isCapitals ? 'capital' : 'country';
  const count = requestedCount();
  const isQuizMode = count > 1;
  const choiceCount = Math.max(2, Math.min(count, 6));
  const { markComplete } = useLearningProgress();
  const {
    speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue,
  } = useAudio();

  const [sequence] = useState(() => buildCountrySequence(requestedRandomize()));
  const [index, setIndex] = useState(() =>
    getFirstUnfinishedCountry(sequence, loadProgress()[progressKey] || [])
  );
  const [startIndex, setStartIndex] = useState(index);
  const [solved, setSolved] = useState(false);
  const [finished, setFinished] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [feedback, showFeedback] = useFeedback(finished ? 'done' : index);

  const country = finished ? null : sequence[index];
  const countryLabel = getCountryLabel(country, locale);
  const capitalLabel = getCapitalLabel(country, locale);
  const instruction = t(isCapitals ? 'geography.capitals.instruction' : 'geography.outlines.instruction');
  const title = t(isCapitals ? 'menu.item.capitals' : 'menu.item.outlines');
  const roundContent = !country
    ? ''
    : isQuizMode
      ? (isCapitals ? countryLabel : '')
      : (isCapitals ? `${countryLabel}. ${capitalLabel}.` : countryLabel);
  const fullPrompt = [isQuizMode ? instruction : '', roundContent].filter(Boolean).join(' ');
  const spokenPrompt = !country
    ? ''
    : (!isQuizMode || index === startIndex ? fullPrompt : roundContent);
  const round = useMemo(
    () => (country && isQuizMode ? buildQuizRound(country, choiceCount, quizKind, locale) : null),
    [country, isQuizMode, choiceCount, quizKind, locale]
  );
  const needsUnlock = soundEnabled && !audioUnlocked;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!finished && spokenPrompt && soundEnabled && audioUnlocked) speak(spokenPrompt);
  }, [finished, spokenPrompt, soundEnabled, audioUnlocked, speak, index]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const answerLabel = useCallback((item) => (
    isCapitals ? getCapitalLabel(item, locale) : getCountryLabel(item, locale)
  ), [isCapitals, locale]);

  function goTo(nextIndex) {
    setSolved(false);
    if (nextIndex >= sequence.length) {
      setFinished(true);
      return;
    }
    setIndex(nextIndex);
  }

  function replay() {
    setStartIndex(0);
    setFinished(false);
    setSolved(false);
    setIndex(0);
  }

  function completeCurrent() {
    if (!country) return;
    markComplete(progressKey, country.id);
  }

  function learnAdvance() {
    if (!country || finished) return;
    completeCurrent();
    goTo(index + 1);
  }

  function choose(option) {
    if (!round || solved || finished) return;
    const correct = option.id === country.id;
    if (correct) {
      setSolved(true);
      completeCurrent();
      showFeedback('success', () => goTo(index + 1));
    } else {
      showFeedback('wrong');
    }
  }

  async function enableAudio() {
    setUnlocking(true);
    await unlockAudio();
    setUnlocking(false);
  }

  return (
    <main className="geography">
      <BackButton />
      <h1>{title}</h1>
      <Feedback type={feedback} />
      {needsUnlock && (
        <SoundUnlockBanner onUnlock={enableAudio} isUnlocking={unlocking} />
      )}
      {soundEnabled && permissionIssue && !needsUnlock && (
        <SoundPermissionMessage issue={permissionIssue} onDismiss={clearPermissionIssue} />
      )}
      {finished ? (
        <SessionComplete onReplay={replay} />
      ) : (
        <>
          {isQuizMode && index === startIndex && <h2>{instruction}</h2>}
          {soundEnabled && fullPrompt && (
            <ListenButton onClick={() => speak(fullPrompt)} />
          )}
          <ProgressBar
            className="session-progress"
            value={index + 1}
            max={sequence.length}
            showLabel
            label={t('progress.session', { current: index + 1, total: sequence.length })}
          />
          {isQuizMode ? (
            <>
              <div className="geography-prompt">
                {isCapitals ? (
                  <strong>{countryLabel}</strong>
                ) : (
                  <img
                    className="geography-outline"
                    src={`/img/${country.outline}`}
                    alt={t('geography.outlineAlt')}
                  />
                )}
              </div>
              <div className="geography-choices">
                {round.options.map((option) => {
                  const label = answerLabel(option);
                  return (
                    <div className="geography-choice" key={option.id}>
                      <button
                        type="button"
                        disabled={solved}
                        data-correct={solved && option.id === country.id}
                        onClick={() => choose(option)}
                      >
                        {label}
                      </button>
                      {soundEnabled && (
                        <button
                          type="button"
                          className="geography-listen"
                          aria-label={t('geography.listen', { name: label })}
                          onClick={() => speak(label)}
                        >
                          <span aria-hidden="true">🔊</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <button type="button" className="geography-learn-card" onClick={learnAdvance}>
              {isCapitals ? (
                <>
                  <strong>{countryLabel}</strong>
                  <span>{capitalLabel}</span>
                </>
              ) : (
                <>
                  <img
                    className="geography-outline"
                    src={`/img/${country.outline}`}
                    alt={t('geography.outlineAlt')}
                  />
                  <strong>{countryLabel}</strong>
                </>
              )}
            </button>
          )}
        </>
      )}
    </main>
  );
}

export default GeographyExercise;
