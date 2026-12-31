import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import {
  CLOCK_MENU_ITEMS, CLOCK_LEVELS, createClockRound, formatClockTime, getClockAngles, getClockTimeWords,
} from '../config/clocks';
import { SESSION_ROUNDS } from '../config/session';
import { useAudio } from '../hooks/useAudio';
import { useFeedback } from '../hooks/useFeedback';
import { useLocale } from '../i18n/LocaleContext';
import BackButton from './BackButton';
import Feedback from './Feedback';
import ListenButton from './ListenButton';
import SessionComplete from './SessionComplete';
import SoundPermissionMessage from './SoundPermissionMessage';
import SoundUnlockBanner from './SoundUnlockBanner';
import './ListenButton.css';
import './Clocks.css';

function ClockFace({ kind, time }) {
  if (kind === 'digital') return <span className="clock-digital" aria-hidden="true">{formatClockTime(time)}</span>;
  const { hour, minute } = getClockAngles(time);
  return <svg className="clock-analog" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <circle cx="60" cy="60" r="58" fill="white" stroke="currentColor" strokeWidth="2" />
    {Array.from({ length: 60 }, (_, i) => (
      <line key={i} x1="60" x2="60" y1="5" y2={i % 5 === 0 ? 11 : 8}
        transform={`rotate(${i * 6} 60 60)`} stroke="currentColor" />
    ))}
    {Array.from({ length: 12 }, (_, i) => {
      const angle = i * Math.PI / 6;
      return <text key={i} x={60 + Math.sin(angle) * 39} y={60 - Math.cos(angle) * 39}
        textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize="12">{i || 12}</text>;
    })}
    <line x1="60" x2="60" y1="60" y2="35" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
      transform={`rotate(${hour} 60 60)`} />
    <line x1="60" x2="60" y1="60" y2="22" stroke="#6741aa" strokeWidth="2.5" strokeLinecap="round"
      transform={`rotate(${minute} 60 60)`} />
    <circle cx="60" cy="60" r="3" fill="currentColor" />
  </svg>;
}

function isClockRoute(kind, direction) {
  return CLOCK_MENU_ITEMS.some((item) => item.kind === kind && item.direction === direction);
}

function ClockExercise({ kind, direction }) {
  const { locale, t } = useLocale();
  const {
    speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue,
  } = useAudio();
  const [level, setLevel] = useState(CLOCK_LEVELS[0]);
  const [round, setRound] = useState(() => ({
    ...createClockRound(CLOCK_LEVELS[0], undefined, direction),
    first: true,
  }));
  const [solved, setSolved] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [finished, setFinished] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [feedback, showFeedback] = useFeedback(finished ? 'done' : round);
  const fromClock = direction === 'clock-to-text';
  const words = (time) => getClockTimeWords(time, locale);
  const prompt = t(`clocks.prompt.${direction}`);
  const roundContent = fromClock ? '' : words(round.target);
  const fullPrompt = [prompt, roundContent].filter(Boolean).join(' ');
  const spokenPrompt = round.first ? fullPrompt : roundContent;
  function faceLabel(time) {
    if (kind === 'digital') return t('clocks.digital.face', { time: formatClockTime(time) });

    // The dial numbers are spaced 30° apart, starting with 12 at 0°.
    const { hour, minute } = getClockAngles(time);
    const hourPosition = hour / 30;
    const hourIndex = Math.floor(hourPosition);
    return t(Number.isInteger(hourPosition) ? 'clocks.analog.face' : 'clocks.analog.faceBetween', {
      hourMark: hourIndex || 12,
      nextHourMark: (hourIndex + 1) % 12 || 12,
      minuteMark: minute / 30 || 12,
    });
  }

  function startRound(nextLevel, resetSession = false) {
    setLevel(nextLevel);
    setRound({ ...createClockRound(nextLevel, round.target, direction), first: resetSession });
    setSolved(false);
    if (resetSession) {
      setCompleted(0);
      setFinished(false);
    }
  }

  function replay() {
    startRound(level, true);
  }

  useEffect(() => {
    if (!finished && spokenPrompt && soundEnabled && audioUnlocked) speak(spokenPrompt);
  }, [finished, round, spokenPrompt, speak, soundEnabled, audioUnlocked]);

  function choose(index) {
    if (solved || finished) return;
    const correct = index === round.correctIndex;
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
        startRound(level);
      });
    } else {
      showFeedback('wrong');
    }
  }

  function listen(time) {
    return soundEnabled && (
      <button type="button" className="clock-listen" aria-label={t('clocks.listen', { time: words(time) })}
        onClick={() => speak(words(time))}>
        <span aria-hidden="true">🔊</span>
      </button>
    );
  }

  return <main className="clocks">
    <BackButton />
    <h1>{t(`clocks.${kind}.${direction}.title`)}</h1>
    {soundEnabled && !audioUnlocked && (
      <SoundUnlockBanner isUnlocking={unlocking} onUnlock={async () => {
        setUnlocking(true);
        await unlockAudio();
        setUnlocking(false);
      }} />
    )}
    <div className="clock-levels" role="group" aria-label={t('clocks.level')}>
      {CLOCK_LEVELS.map((option) => (
        <button key={option.id} type="button" aria-pressed={option === level} onClick={() => {
          if (option !== level) startRound(option, true);
        }}>{t(`clocks.level.${option.id}`)}</button>
      ))}
    </div>
    {finished ? (
      <SessionComplete onReplay={replay} />
    ) : (
      <>
    <h2>{prompt}</h2>
    {soundEnabled && <ListenButton onClick={() => speak(fullPrompt)} />}
    <p className="clock-counter">{t('progress.session', { current: Math.min(solved ? completed : completed + 1, SESSION_ROUNDS), total: SESSION_ROUNDS })}</p>
    <div className="clock-prompt">
      {fromClock ? (
        <span role="img" aria-label={faceLabel(round.target)}><ClockFace kind={kind} time={round.target} /></span>
      ) : <><strong>{words(round.target)}</strong>{listen(round.target)}</>}
    </div>
    {soundEnabled && <SoundPermissionMessage issue={permissionIssue} onDismiss={clearPermissionIssue} />}
    <div className="clock-choices">
      {round.options.map((time, index) => (
        <div className="clock-choice" key={time}>
          <button type="button" disabled={solved} data-correct={solved && index === round.correctIndex}
            aria-label={fromClock ? undefined : faceLabel(time)} onClick={() => choose(index)}>
            {fromClock ? words(time) : <ClockFace kind={kind} time={time} />}
          </button>
          {fromClock && listen(time)}
        </div>
      ))}
    </div>
    <Feedback type={feedback} />
      </>
    )}
  </main>;
}

export default function Clocks() {
  const { kind, direction } = useParams();
  return isClockRoute(kind, direction)
    ? <ClockExercise key={`${kind}-${direction}`} kind={kind} direction={direction} />
    : <Navigate to="/menu" replace />;
}