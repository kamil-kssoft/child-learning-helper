import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  FIRST_READING_PROGRESS,
  getFirstUnfinishedRound,
  getReadingChoices,
  readingRounds,
} from '../config/firstReading';
import { useAudio } from '../hooks/useAudio';
import { useLearningProgress } from '../hooks/useLearningProgress';
import { useFeedback } from '../hooks/useFeedback';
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
import './FirstReading.css';

function Picture({ round }) {
  return <span className="reading-picture" role="img" aria-label={round.word}>{round.picture}</span>;
}

function requestedCount() {
  const parsed = parseInt(new URLSearchParams(window.location.search).get('count') || '1', 10);
  return Number.isFinite(parsed) ? parsed : 1;
}

function learnSpeech(round) {
  return `${[round.speech, round.word].filter(Boolean).join('. ')}.`;
}

function ReadingCourse() {
  const t = useT();
  const { getCompletedCount, markComplete } = useLearningProgress();
  const completed = getCompletedCount(FIRST_READING_PROGRESS);
  const count = requestedCount();
  const isQuizMode = count > 1;
  const [index, setIndex] = useState(() =>
    getFirstUnfinishedRound(loadProgress()[FIRST_READING_PROGRESS] || [])
  );
  const [selection, setSelection] = useState(null);
  const [feedback, showFeedback] = useFeedback(index);
  const [unlocking, setUnlocking] = useState(false);
  const [cueFailed, setCueFailed] = useState(false);
  const speechRequest = useRef(null);
  const { speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue } = useAudio();
  const round = readingRounds[index];
  const instruction = round ? t(`reading.${round.mode || round.kind}`) : t('reading.done');
  const cueSpeech = !round
    ? ''
    : isQuizMode
      ? (round.mode === 'initial' ? round.word : round.mode === 'case' ? '' : round.speech)
      : [round.speech, round.word].filter(Boolean).join('. ');
  const prompt = !round
    ? instruction
    : isQuizMode
      ? (cueSpeech ? `${instruction} ${cueSpeech}.` : instruction)
      : learnSpeech(round);
  const choices = round && isQuizMode ? getReadingChoices(round, count) : [];
  const hasAudio = soundEnabled && audioUnlocked;
  const showTextCue = !hasAudio || cueFailed;
  const needsUnlock = soundEnabled && !audioUnlocked;

  const speakReading = useCallback(async (text, isCue = false) => {
    const previous = speechRequest.current;
    if (!isCue && previous?.isCue) {
      // Feedback replaces the pending audio cue, so keep the prompt available as text.
      setCueFailed(true);
    }
    previous?.controller.abort();
    const controller = new AbortController();
    speechRequest.current = { controller, isCue };
    const result = await speak(text, undefined, { signal: controller.signal });
    if (controller.signal.aborted) return;
    speechRequest.current = null;
    if (isCue && result) {
      setCueFailed(!result.ok);
    }
  }, [speak]);

  useEffect(() => {
    setCueFailed(false);
  }, [index]);

  useEffect(() => {
    if (round && hasAudio) speakReading(prompt, true);
    return () => {
      speechRequest.current?.controller.abort();
      speechRequest.current = null;
    };
  }, [round, hasAudio, prompt, speakReading]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  async function enableAudio() {
    setUnlocking(true);
    await unlockAudio();
    setUnlocking(false);
  }

  function goTo(nextIndex) {
    setIndex(nextIndex);
    setSelection(null);
  }

  function advance() {
    goTo(index + 1 < readingRounds.length ? index + 1 : -1);
  }

  function learnAdvance() {
    if (!round) return;
    markComplete(FIRST_READING_PROGRESS, round.id);
    advance();
  }

  function choose(choice) {
    if (!round || selection?.correct) return;
    const correct = choice === round.answer;
    if (correct) markComplete(FIRST_READING_PROGRESS, round.id);
    setSelection({ correct, choice });
    showFeedback(correct ? 'success' : 'wrong', correct ? advance : undefined);
    if (soundEnabled) speakReading(t(correct ? 'feedback.success' : 'feedback.wrongSpeech'));
  }

  return (
    <main className="first-reading">
      <BackButton />
      <h1>{t('menu.item.firstReading')}</h1>
      <Feedback type={feedback} />
      <ProgressBar
        value={completed}
        max={readingRounds.length}
        label={t('progress.category', { completed, total: readingRounds.length })}
      />
      {needsUnlock && (
        <SoundUnlockBanner onUnlock={enableAudio} isUnlocking={unlocking} />
      )}
      {soundEnabled && permissionIssue && !needsUnlock && (
        <SoundPermissionMessage issue={permissionIssue} onDismiss={clearPermissionIssue} />
      )}
      {!round ? (
        <SessionComplete onReplay={() => goTo(0)} message={t('reading.done')} />
      ) : (
        <>
          {isQuizMode && <p>{instruction}</p>}
          {soundEnabled && (
            <ListenButton onClick={() => speakReading(prompt, true)} />
          )}
          {isQuizMode ? (
            <>
              <div className="reading-card">
                {round.mode === 'initial' && <Picture round={round} />}
                {round.mode === 'case' && <strong>{round.upper}</strong>}
                {showTextCue && round.mode !== 'case' && <strong>{round.word || round.display}</strong>}
              </div>
              <div className="reading-choices">
                {choices.map((choice) => (
                  <button
                    type="button"
                    key={choice}
                    disabled={selection?.correct}
                    className={selection?.choice === choice ? (selection.correct ? 'reading-correct' : 'reading-retry') : ''}
                    onClick={() => choose(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" className="reading-card reading-learn-card" onClick={learnAdvance}>
              <strong>{round.kind === 'letter' ? `${round.upper} ${round.lower}` : round.display}</strong>
              {round.picture && <><Picture round={round} /><span>{round.word}</span></>}
            </button>
          )}
        </>
      )}
    </main>
  );
}

export default function FirstReading() {
  const { locale } = useLocale();
  return locale === 'pl' ? <ReadingCourse /> : <Navigate to="/menu" replace />;
}
