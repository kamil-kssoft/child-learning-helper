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

function taskOf(round) {
  return round?.mode || round?.kind;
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
  const [startIndex, setStartIndex] = useState(index);
  const [selection, setSelection] = useState(null);
  const [feedback, showFeedback] = useFeedback(index);
  const [unlocking, setUnlocking] = useState(false);
  const [cueFailed, setCueFailed] = useState(false);
  const speechRequest = useRef(null);
  const { speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue } = useAudio();
  const round = readingRounds[index];
  const instruction = round ? t(`reading.${taskOf(round)}`) : t('reading.done');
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
  const instructionIsNew = index === startIndex || taskOf(readingRounds[index - 1]) !== taskOf(round);
  const spokenPrompt = !isQuizMode || instructionIsNew ? prompt : (cueSpeech && `${cueSpeech}.`);
  const choices = round && isQuizMode ? getReadingChoices(round, count) : [];
  const hasAudio = soundEnabled && audioUnlocked;
  const showTextCue = !hasAudio || cueFailed;
  const needsUnlock = soundEnabled && !audioUnlocked;

  const speakCue = useCallback(async (text) => {
    speechRequest.current?.abort();
    const controller = new AbortController();
    speechRequest.current = controller;
    const result = await speak(text, undefined, { signal: controller.signal });
    if (controller.signal.aborted) return;
    speechRequest.current = null;
    if (result) setCueFailed(!result.ok);
  }, [speak]);

  useEffect(() => {
    setCueFailed(false);
  }, [index]);

  useEffect(() => {
    if (round && hasAudio && spokenPrompt) speakCue(spokenPrompt);
    return () => {
      speechRequest.current?.abort();
      speechRequest.current = null;
    };
  }, [round, hasAudio, spokenPrompt, speakCue]);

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

  function replay() {
    setStartIndex(0);
    goTo(0);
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
    if (speechRequest.current) {
      // Feedback replaces the pending audio cue, so keep the prompt available as text.
      speechRequest.current.abort();
      speechRequest.current = null;
      setCueFailed(true);
    }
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
        <SessionComplete onReplay={replay} message={t('reading.done')} />
      ) : (
        <>
          {isQuizMode && <p>{instruction}</p>}
          {soundEnabled && (
            <ListenButton onClick={() => speakCue(prompt)} />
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
