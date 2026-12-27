import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { buildGameRounds, buildMemoryDeck, gameModes, MEMORY_BOARDS } from '../config/games';
import { getItemLabel } from '../config/content';
import { useAudio } from '../hooks/useAudio';
import { useFeedback } from '../hooks/useFeedback';
import { useLocale, useT } from '../i18n/LocaleContext';
import { ISSUE_BLOCKED } from '../utils/audioPermissions';
import { getSoundEnabled } from '../utils/audioSettings';
import BackButton from './BackButton';
import Feedback from './Feedback';
import SoundPermissionMessage from './SoundPermissionMessage';
import SoundUnlockBanner from './SoundUnlockBanner';
import './Games.css';

function speechAvailable() {
  return Boolean(window.speechSynthesis) && typeof SpeechSynthesisUtterance !== 'undefined';
}

function Picture({ item, scale = 1 }) {
  const picture = item.category === 'animals'
    ? <img src={`/img/${item.value}`} alt="" draggable="false" />
    : item.value;
  return <span className="games-picture" aria-hidden="true">
    <span className="games-picture-size" style={{ '--picture-scale': scale }}>{picture}</span>
  </span>;
}

function Action({ icon, label, onClick, disabled }) {
  return <button type="button" className="games-action" aria-label={label} onClick={onClick} disabled={disabled}>
    <span aria-hidden="true">{icon}</span> {label}
  </button>;
}

function GameInstruction({ text, audio, onListen, busy }) {
  const t = useT();
  return <div className="games-instruction">
    <p>{text}</p>
    {audio.soundEnabled && speechAvailable() && <Action icon="🔊" label={t('games.listen')}
      disabled={busy} onClick={onListen || (() => audio.speak(text))} />}
  </div>;
}

function Replay({ onReplay }) {
  const t = useT();
  return <>
    <p className="games-finished" role="status">🎉 {t('games.finished')}</p>
    <Action icon="🔄" label={t('games.replay')} onClick={onReplay} />
  </>;
}

function Memory({ audio }) {
  const t = useT();
  const [board, setBoard] = useState(MEMORY_BOARDS[0]);
  const [round, setRound] = useState(0);

  return <>
    <div className="games-memory-sizes" role="group" aria-label={t('games.memory.board')}>
      {MEMORY_BOARDS.map((option) => (
        <button key={option.id} type="button" className="games-action" aria-pressed={option.id === board.id}
          onClick={() => {
            if (option.id === board.id) return;
            setBoard(option);
            setRound((value) => value + 1);
          }}>
          {t(`games.memory.board.${option.id}`)}
        </button>
      ))}
    </div>
    <MemoryBoard key={`${board.id}-${round}`} pairCount={board.pairs} audio={audio}
      onReplay={() => setRound((value) => value + 1)} />
  </>;
}

function MemoryBoard({ pairCount, audio, onReplay }) {
  const { locale, t } = useLocale();
  const [deck] = useState(() => buildMemoryDeck(pairCount));
  const [matched, setMatched] = useState([]);
  const [open, setOpen] = useState([]);
  const [feedback, showFeedback] = useFeedback();
  const done = matched.length === deck.length;
  const { speak, soundEnabled, audioUnlocked } = audio;

  useEffect(() => {
    if (soundEnabled && audioUnlocked) {
      speak(t('games.memory.instruction'));
    }
  }, [speak, soundEnabled, audioUnlocked, t]);

  function flip(index) {
    if (open.length === 0) {
      setOpen([index]);
      return;
    }

    const pair = [open[0], index];
    const same = deck[pair[0]] === deck[index];
    if (same) {
      const nextMatched = [...matched, ...pair];
      setMatched(nextMatched);
      setOpen([]);
      if (nextMatched.length === deck.length) showFeedback('success');
    } else {
      setOpen(pair);
    }
  }

  function hideCards() {
    setOpen([]);
  }

  return <>
    <Feedback type={feedback} />
    <GameInstruction text={t('games.memory.instruction')} audio={audio} />
    <div className="games-hint" aria-hidden="true">🃏 🃏 → 🐾 🐾 ✓</div>
    <div className="games-memory">
      {deck.map((item, index) => {
        const paired = matched.includes(index);
        const visible = paired || open.includes(index);
        return <button type="button" key={index} className="games-tile" data-correct={paired}
          aria-label={visible ? getItemLabel(item, locale) : t('games.card', { number: index + 1 })}
          disabled={visible || open.length === 2} onClick={() => flip(index)}>
          {visible ? <Picture item={item} /> : <span aria-hidden="true">❔</span>}
        </button>;
      })}
    </div>
    {done && <Replay onReplay={onReplay} />}
    {open.length === 2 && <Action icon="↩️" label={t('games.hideCards')} onClick={hideCards} />}
  </>;
}

function QuizGame({ mode, audio, onReplay }) {
  const [rounds] = useState(() => buildGameRounds(mode.id));
  const [index, setIndex] = useState(0);
  const t = useT();
  if (index >= rounds.length) return <Replay onReplay={onReplay} />;

  return <>
    <p className="games-counter" aria-label={t('games.task', { current: index + 1, total: rounds.length })}>
      {index + 1} / {rounds.length}
    </p>
    <QuizRound key={index} round={rounds[index]} mode={mode} audio={audio}
      firstRound={index === 0} onNext={() => setIndex(index + 1)} />
  </>;
}

function QuizRound({ round, mode, audio, onNext, firstRound }) {
  const { locale, t } = useLocale();
  const [outcome, setOutcome] = useState('');
  const [chosen, setChosen] = useState(null);
  const [ordered, setOrdered] = useState([]);
  const skipSpokenPrompt = mode.id === 'picture-to-word' && !firstRound;
  const [promptState, setPromptState] = useState(() => (skipSpokenPrompt ? 'ready' : 'pending'));
  const [feedback, showFeedback] = useFeedback();
  const speechRequest = useRef(null);
  const { speak, soundEnabled, audioUnlocked } = audio;
  const { id, needsSound } = mode;
  const nameChoices = id === 'picture-to-word';
  const wordToPicture = id === 'word-to-picture';
  const autoAdvance = true;
  const sorting = id === 'size';
  const done = outcome === 'success';
  const instruction = t(`games.${id}.instruction`);
  const targetLabel = getItemLabel(round.target, locale);
  const prompt = wordToPicture
    ? (firstRound ? `${instruction} ${targetLabel}.` : targetLabel)
    : (nameChoices && !firstRound ? '' : instruction);
  const locked = done || (needsSound && promptState !== 'ready');

  const listen = useCallback(async (text, isPrompt) => {
    speechRequest.current?.abort();
    const request = new AbortController();
    speechRequest.current = request;
    if (isPrompt) setPromptState('pending');

    let result;
    try {
      result = await speak(text, { requireCompletion: isPrompt, timeoutMs: 10000 }, { signal: request.signal });
    } catch {
      // Treat a rejected prompt like any other TTS failure.
    }
    if (request.signal.aborted) return;
    speechRequest.current = null;
    if (isPrompt) setPromptState(result?.ok && getSoundEnabled() ? 'ready' : 'failed');
  }, [speak]);

  useEffect(() => {
    if (!needsSound) {
      const skipOddOneOutRepeat = id === 'odd-one-out' && !firstRound;
      if (soundEnabled && audioUnlocked && !skipOddOneOutRepeat) speak(instruction);
      return undefined;
    }
    if (!prompt) {
      setPromptState('ready');
      return undefined;
    }
    listen(prompt, true);
    return () => {
      if (!speechRequest.current) return;
      speechRequest.current.abort();
      speechRequest.current = null;
      window.speechSynthesis?.cancel?.();
    };
  }, [listen, needsSound, prompt, instruction, speak, soundEnabled, audioUnlocked, id, firstRound]);

  function choose(index) {
    setChosen(index);
    const correct = sorting
      ? round.options[index].scale === Math.min(...round.options.filter((_, i) => !ordered.includes(i)).map(({ scale }) => scale))
      : index === round.correctIndex;
    if (sorting && correct) setOrdered([...ordered, index]);
    const finished = correct && (!sorting || ordered.length + 1 === round.options.length);
    setOutcome(finished ? 'success' : correct ? 'step' : 'wrong');
    if (finished || !correct) {
      showFeedback(finished ? 'success' : 'wrong', finished && autoAdvance ? onNext : undefined);
    }
    if (!needsSound && !finished && correct && soundEnabled && speechAvailable()) {
      speak(t('games.step'));
    }
  }

  return <>
    <Feedback type={feedback} />
    <GameInstruction text={instruction} audio={audio}
      busy={needsSound && promptState === 'pending'} onListen={needsSound ? () => listen(prompt || instruction, true) : undefined} />
    {needsSound && promptState === 'failed' && <SoundPermissionMessage issue={audio.permissionIssue || ISSUE_BLOCKED} />}
    {nameChoices && <div className="games-prompt-picture" role="img" aria-label={getItemLabel(round.target, locale)}>
      <Picture item={round.target} />
    </div>}
    {id === 'odd-one-out' && <div className="games-hint" aria-hidden="true">● ● ● <strong>◆</strong> 👈</div>}
    {sorting && <>
      <div className="games-hint" aria-hidden="true">• ⟶ ●</div>
      <div className="games-size-slots" aria-hidden="true">
        {round.options.map((_, i) => {
          const option = round.options[ordered[i]];
          return <div key={i}>{option ? <Picture item={option.item} scale={option.scale} /> : '·'}</div>;
        })}
      </div>
    </>}
    <div className="games-choices">
      {round.options.map((option, index) => {
        const label = getItemLabel(sorting ? option.item : option, locale);
        const placed = ordered.includes(index);
        const correct = sorting ? placed : chosen === index && done;
        const retry = chosen === index && outcome === 'wrong';
        return nameChoices ? <div className="games-name-choice" key={index} data-correct={correct} data-retry={retry}>
          <button type="button" className="games-tile" aria-label={`${t('games.choose')}: ${label}`}
            onClick={() => choose(index)} disabled={locked}>
            <small>{label}</small>
          </button>
          <button type="button" className="games-action" aria-label={`${t('games.listen')}: ${label}`}
            onClick={() => listen(label, false)} disabled={locked}>🔊</button>
        </div> : <button type="button" key={index} className="games-tile"
          data-correct={correct} data-retry={retry} disabled={locked || placed}
          aria-label={sorting ? t('games.size.option', { label, size: option.scale * 100 }) : label}
          onClick={() => choose(index)}>
          {!placed && <Picture item={sorting ? option.item : option} scale={sorting ? option.scale : 1} />}
          {placed && <span aria-hidden="true">✓</span>}
        </button>;
      })}
    </div>
    {sorting && <p className="games-status" role="status">{outcome === 'step' && t('games.step')}</p>}
  </>;
}

function Game({ mode }) {
  const t = useT();
  const audio = useAudio();
  const [play, setPlay] = useState(0);
  const [unlocking, setUnlocking] = useState(false);
  const onReplay = () => setPlay(play + 1);
  const blocked = mode.needsSound && (!audio.soundEnabled || !speechAvailable());

  return <>
    <BackButton parentTo="/games" parentLabel={t('back.games')} parentAria={t('back.gamesAria')} />
    <h1><span aria-hidden="true">{mode.icon} </span>{t(`games.${mode.id}.title`)}</h1>
    {audio.soundEnabled && !audio.audioUnlocked && !blocked && (
      <SoundUnlockBanner isUnlocking={unlocking} onUnlock={async () => {
        setUnlocking(true);
        await audio.unlockAudio();
        setUnlocking(false);
      }} />
    )}
    {blocked ? <>
      <p role="status">🔇 {t('games.needsSound')}</p>
      <Link to="/sound" className="games-link">🔊 {t('menu.soundSettings')}</Link>
    </> : mode.id === 'memory'
      ? <Memory audio={audio} />
      : <QuizGame key={play} mode={mode} audio={audio} onReplay={onReplay} />}
  </>;
}

export default function Games() {
  const { mode } = useParams();
  const t = useT();
  const game = gameModes.find(({ id }) => id === mode);
  return <main className="games">
    {game ? <Game key={game.id} mode={game} /> : <>
      <BackButton />
      <h1>🎲 {t('games.title')}</h1>
      <div className="games-picker">
        {gameModes.map(({ id, icon }) => <Link className="menu-item" key={id} to={`/games/${id}`}>
          <span className="menu-icon" aria-hidden="true">{icon}</span>
          {t(`games.${id}.title`)}
        </Link>)}
      </div>
    </>}
  </main>;
}
