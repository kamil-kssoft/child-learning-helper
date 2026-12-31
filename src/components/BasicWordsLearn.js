import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useLocale, useT } from '../i18n/LocaleContext';
import {
  WORDS_PER_LEVEL,
  getBasicWordsForLevel,
  getSourceLabel,
  getTargetLabel,
  getSpeechLangForDir,
  isValidBasicWordsDir,
  getLevelProgressKey,
} from '../config/basicWords';
import { shuffleArray } from '../utils/arrayUtils';
import { useLearningProgress } from '../hooks/useLearningProgress';
import BackButton from './BackButton';
import ListenButton from './ListenButton';
import ProgressBar from './ProgressBar';
import SessionComplete from './SessionComplete';
import SoundPermissionMessage from './SoundPermissionMessage';
import SoundUnlockBanner from './SoundUnlockBanner';
import { useAudio } from '../hooks/useAudio';
import './BaseItem.css';
import './ProgressBar.css';
import './BasicWords.css';
import './ListenButton.css';

function buildWordOrder(levelItems, randomize) {
  const list = [...levelItems];
  return randomize ? shuffleArray(list) : list;
}

function BasicWordsLearn() {
  const t = useT();
  const { locale } = useLocale();
  const [searchParams] = useSearchParams();
  const dir = searchParams.get('dir') || '';
  const level = parseInt(searchParams.get('level') || '0', 10);
  const randomize = searchParams.get('randomize') === '1';

  const levelItems = useMemo(() => getBasicWordsForLevel(level), [level]);
  const [wordOrder, setWordOrder] = useState(() => buildWordOrder(levelItems, randomize));
  const [wordIndex, setWordIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);

  const { markComplete } = useLearningProgress();
  const progressKey = useMemo(() => getLevelProgressKey(dir, level), [dir, level]);
  const speechRequest = useRef(null);

  const {
    speak,
    soundEnabled,
    unlockAudio,
    audioUnlocked,
    permissionIssue,
    clearPermissionIssue,
  } = useAudio();

  const needsUnlock = soundEnabled && !audioUnlocked;
  const currentItem = wordOrder[wordIndex];
  const visibleSide = revealed ? 'target' : 'source';
  const levelsPath = `/basic-words?dir=${dir}&randomize=${randomize ? 1 : 0}`;
  const sessionCurrent = wordIndex + 1;
  const sessionTotal = WORDS_PER_LEVEL;

  const sessionProgressClass = [
    'session-progress',
    soundEnabled && permissionIssue ? 'session-progress-below-alert' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const speakSide = useCallback(async (side) => {
    speechRequest.current?.abort();
    const controller = new AbortController();
    speechRequest.current = controller;
    setIsSpeaking(true);
    await speak(
      side === 'source' ? getSourceLabel(currentItem, dir) : getTargetLabel(currentItem, dir),
      { lang: getSpeechLangForDir(dir, side) },
      { signal: controller.signal }
    );
    if (controller.signal.aborted) return;
    speechRequest.current = null;
    setIsSpeaking(false);
  }, [currentItem, dir, speak]);

  useEffect(() => {
    setWordOrder(buildWordOrder(levelItems, randomize));
    setWordIndex(0);
    setRevealed(false);
    setSessionFinished(false);
  }, [levelItems, randomize, dir, level]);

  useEffect(() => {
    if (sessionFinished || !currentItem || !soundEnabled || !audioUnlocked) return undefined;

    const timer = setTimeout(() => speakSide(visibleSide), revealed ? 100 : 300);
    return () => {
      clearTimeout(timer);
      speechRequest.current?.abort();
      speechRequest.current = null;
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
    };
  }, [sessionFinished, currentItem, revealed, visibleSide, soundEnabled, audioUnlocked, speakSide]);

  const replaySession = useCallback(() => {
    setWordOrder(buildWordOrder(levelItems, randomize));
    setWordIndex(0);
    setRevealed(false);
    setSessionFinished(false);
  }, [levelItems, randomize]);

  const advanceWord = useCallback(() => {
    const nextIndex = wordIndex + 1;
    if (nextIndex >= wordOrder.length) {
      setSessionFinished(true);
      return;
    }
    setWordIndex(nextIndex);
    setRevealed(false);
  }, [wordIndex, wordOrder.length]);

  const handleTileClick = useCallback(() => {
    if (!currentItem || sessionFinished) return;

    if (!revealed) {
      setRevealed(true);
      return;
    }

    markComplete(progressKey, currentItem.key);
    advanceWord();
  }, [currentItem, sessionFinished, revealed, markComplete, progressKey, advanceWord]);

  const handleUnlockAudio = useCallback(async () => {
    setIsUnlocking(true);
    await unlockAudio();
    setIsUnlocking(false);
  }, [unlockAudio]);

  if (locale === 'pl' || !isValidBasicWordsDir(dir, locale)) {
    return <Navigate to="/menu" replace />;
  }

  if (level < 1 || level > 5 || levelItems.length === 0) {
    return <Navigate to={`/basic-words?dir=${dir}&randomize=${randomize ? 1 : 0}`} replace />;
  }

  const tileWaiting = soundEnabled && isSpeaking;

  return (
    <div className="basic-words-container">
      <BackButton
        parentTo={levelsPath}
        parentLabel={t('back.levels')}
        parentAria={t('back.levelsAria')}
      />

      {needsUnlock && (
        <SoundUnlockBanner onUnlock={handleUnlockAudio} isUnlocking={isUnlocking} />
      )}

      {soundEnabled && permissionIssue && !needsUnlock && (
        <div className="sound-permission-banner">
          <SoundPermissionMessage
            issue={permissionIssue}
            onDismiss={clearPermissionIssue}
          />
        </div>
      )}

      {sessionFinished ? (
        <SessionComplete onReplay={replaySession} />
      ) : (
        <>
          {soundEnabled && <ListenButton onClick={() => speakSide(visibleSide)} />}

          <ProgressBar
            className={sessionProgressClass}
            value={sessionCurrent}
            max={sessionTotal}
            showLabel
            label={t('progress.session', { current: sessionCurrent, total: sessionTotal })}
          />

          <div className="basic-words-tiles">
            <div
              onClick={handleTileClick}
              className={`basic-words-tile base-item-tile ${tileWaiting ? 'tile-waiting' : ''}`}
            >
              <span className="basic-words-source">
                {getSourceLabel(currentItem, dir)}
              </span>
              <span
                className={`basic-words-target ${revealed ? '' : 'basic-words-target-hidden'}`}
              >
                {getTargetLabel(currentItem, dir)}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default BasicWordsLearn;
