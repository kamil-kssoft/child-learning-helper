import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  FIRST_READING_PROGRESS,
  getFirstUnfinishedRound,
  readingRounds,
} from '../config/firstReading';
import { useAudio } from '../hooks/useAudio';
import { useLearningProgress } from '../hooks/useLearningProgress';
import { useFeedback } from '../hooks/useFeedback';
import { useLocale, useT } from '../i18n/LocaleContext';
import { loadProgress } from '../utils/learningProgress';
import BackButton from './BackButton';
import Feedback from './Feedback';
import ProgressBar from './ProgressBar';
import SoundPermissionMessage from './SoundPermissionMessage';
import './FirstReading.css';

function Picture({ round }) {
  return <span className="reading-picture" role="img" aria-label={round.word}>{round.picture}</span>;
}

function ReadingCourse() {
  const t = useT();
  const { getCompletedCount, markComplete } = useLearningProgress();
  const completed = getCompletedCount(FIRST_READING_PROGRESS);
  const [index, setIndex] = useState(() =>
    getFirstUnfinishedRound(loadProgress()[FIRST_READING_PROGRESS] || [])
  );
  const [quiz, setQuiz] = useState(false);
  const [selection, setSelection] = useState(null);
  const [feedback, showFeedback] = useFeedback(index);
  const [unlocking, setUnlocking] = useState(false);
  const [cueFailed, setCueFailed] = useState(false);
  const speechRequest = useRef(null);
  const { speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue } = useAudio();
  const round = readingRounds[index];
  const listen = t('reading.listen');
  const instruction = !round
    ? t('reading.done')
    : quiz ? t(`reading.${round.mode || round.kind}`) : `${listen}.`;
  const cueSpeech = round && (quiz
    ? (round.mode === 'initial' ? round.word : round.mode === 'case' ? '' : round.speech)
    : [round.speech, round.word].filter(Boolean).join('. '));
  const prompt = cueSpeech ? `${instruction} ${cueSpeech}.` : instruction;
  const hasAudio = soundEnabled && audioUnlocked;
  const showTextCue = !hasAudio || cueFailed;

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
    if (hasAudio) speakReading(prompt, true);
    return () => {
      speechRequest.current?.controller.abort();
      speechRequest.current = null;
    };
  }, [hasAudio, prompt, speakReading]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  async function enableAudio() {
    setUnlocking(true);
    await unlockAudio();
    setUnlocking(false);
  }

  function choose(choice) {
    const correct = choice === round.answer;
    if (correct) markComplete(FIRST_READING_PROGRESS, round.id);
    setSelection({ correct, choice });
    showFeedback(correct ? 'success' : 'wrong');
    if (hasAudio) speakReading(t(correct ? 'feedback.success' : 'feedback.wrongSpeech'));
  }

  function goTo(nextIndex) {
    setIndex(nextIndex);
    setQuiz(false);
    setSelection(null);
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
      {soundEnabled && !audioUnlocked && (
        <button type="button" disabled={unlocking} onClick={enableAudio}>
          🔊 {t(unlocking ? 'unlock.loading' : 'unlock.aria')}
        </button>
      )}
      {soundEnabled && permissionIssue && (
        <SoundPermissionMessage issue={permissionIssue} onDismiss={clearPermissionIssue} />
      )}
      <p>{instruction}</p>
      {hasAudio && (
        <button type="button" onClick={() => speakReading(prompt, true)}>🔊 {listen}</button>
      )}
      {!round ? (
        <div className="reading-choices">
          <button type="button" onClick={() => goTo(0)}>🔁 {t('reading.repeat')}</button>
        </div>
      ) : !quiz ? (
        <>
          <div className="reading-card">
            <strong>{round.kind === 'letter' ? `${round.upper} ${round.lower}` : round.display}</strong>
            {round.picture && <><Picture round={round} /><span>{round.word}</span></>}
          </div>
          <button type="button" onClick={() => setQuiz(true)}>▶️ {t('reading.try')}</button>
        </>
      ) : (
        <>
          <div className="reading-card">
            {round.mode === 'initial' && <Picture round={round} />}
            {round.mode === 'case' && <strong>{round.upper}</strong>}
            {showTextCue && round.mode !== 'case' && <strong>{round.word || round.display}</strong>}
          </div>
          <div className="reading-choices">
            {round.choices.map((choice) => (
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
          {selection?.correct && (
            <button type="button" onClick={() => goTo(index + 1 < readingRounds.length ? index + 1 : -1)}>
              ➡️ {t('reading.next')}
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
