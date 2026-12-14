import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { buildGameRounds, buildMemoryDeck, gameModes } from '../config/games';
import { getItemLabel } from '../config/content';
import { useAudio } from '../hooks/useAudio';
import { useLocale, useT } from '../i18n/LocaleContext';
import { ISSUE_BLOCKED } from '../utils/audioPermissions';
import BackButton from './BackButton';
import SoundPermissionMessage from './SoundPermissionMessage';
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

function GameFeedback({ feedback }) {
  const t = useT();
  return <div className="games-status" role="status">
    {feedback && <>
      <span aria-hidden="true">{feedback === 'success' ? '⭐ ' : '💛 '}</span>
      {t(`games.${feedback}`)}
    </>}
  </div>;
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

function Memory({ audio, onReplay }) {
  const { locale, t } = useLocale();
  const [deck] = useState(buildMemoryDeck);
  const [matched, setMatched] = useState([]);
  const [open, setOpen] = useState([]);
  const [feedback, setFeedback] = useState('');
  const done = matched.length === deck.length;

  function flip(index) {
    if (open.length === 0) {
      setOpen([index]);
      setFeedback('');
      return;
    }

    const pair = [open[0], index];
    const same = deck[pair[0]] === deck[index];
    const result = same ? 'success' : 'retry';
    setFeedback(result);
    if (audio.soundEnabled && speechAvailable()) audio.speak(t(`games.${result}`));
    if (same) {
      setMatched([...matched, ...pair]);
      setOpen([]);
    } else {
      setOpen(pair);
    }
  }

  return <>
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
    {done ? <Replay onReplay={onReplay} /> : <GameFeedback feedback={feedback} />}
    {open.length === 2 && <Action icon="↩️" label={t('games.hideCards')} onClick={() => {
      setOpen([]);
      setFeedback('');
    }} />}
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
      onNext={() => setIndex(index + 1)} />
  </>;
}

function QuizRound({ round, mode, audio, onNext }) {
  const { locale, t } = useLocale();
  const [feedback, setFeedback] = useState('');
  const [chosen, setChosen] = useState(null);
  const [ordered, setOrdered] = useState([]);
  const [heardPrompt, setHeardPrompt] = useState(false);
  const [heardOption, setHeardOption] = useState(null);
  const [busy, setBusy] = useState(false);
  const [speechFailed, setSpeechFailed] = useState(false);
  const { id, needsSound } = mode;
  const nameChoices = id === 'picture-to-word';
  const sorting = id === 'size';
  const done = feedback === 'success';
  const instruction = t(`games.${id}.instruction`);
  const locked = done || (needsSound && (!heardPrompt || busy));

  async function listen(index = null) {
    const label = getItemLabel(round.target, locale);
    const prompt = id === 'word-to-picture' ? `${instruction} ${label}.` : instruction;
    setBusy(true);
    setHeardOption(null);
    const result = await audio.speak(index === null ? prompt : getItemLabel(round.options[index], locale), {
      requireCompletion: true,
      timeoutMs: 10000,
    });
    setSpeechFailed(!result?.ok);
    setHeardPrompt(Boolean(result?.ok));
    if (result?.ok) setHeardOption(index);
    setBusy(false);
  }

  function choose(index) {
    setChosen(index);
    const correct = sorting
      ? round.options[index].scale === Math.min(...round.options.filter((_, i) => !ordered.includes(i)).map(({ scale }) => scale))
      : index === round.correctIndex;
    if (sorting && correct) setOrdered([...ordered, index]);
    const finished = correct && (!sorting || ordered.length + 1 === round.options.length);
    const result = finished ? 'success' : correct ? 'step' : 'retry';
    setFeedback(result);
    if (!needsSound && audio.soundEnabled && speechAvailable()) audio.speak(t(`games.${result}`));
  }

  return <>
    <GameInstruction text={instruction} audio={audio} busy={busy} onListen={needsSound ? () => listen() : undefined} />
    {needsSound && speechFailed && <SoundPermissionMessage issue={audio.permissionIssue || ISSUE_BLOCKED} />}
    {nameChoices && <div className="games-prompt-picture" role="img" aria-label={getItemLabel(round.target, locale)}>
      <Picture item={round.target} />
    </div>}
    {id === 'odd-one-out' && <div className="games-hint" aria-hidden="true">● ● ● <strong>◆</strong> 👈</div>}
    {round.sequence && <div className="games-sequence" role="img" aria-label={
      `${round.sequence.map((item) => getItemLabel(item, locale)).join(', ')} … ?`
    }>
      {round.sequence.map((item, i) => <Picture key={i} item={item} />)}
      <span aria-hidden="true">❔</span>
    </div>}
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
        const retry = chosen === index && feedback === 'retry';
        return nameChoices ? <div className="games-name-choice" key={index} data-correct={correct} data-retry={retry}>
          <button type="button" className="games-tile" aria-label={`${t('games.listen')}: ${label}`}
            onClick={() => listen(index)} disabled={locked}>
            <span aria-hidden="true">🔊</span> <small>{label}</small>
          </button>
          <button type="button" className="games-action" aria-label={`${t('games.choose')}: ${label}`}
            onClick={() => choose(index)} disabled={locked || heardOption !== index}>✓</button>
        </div> : <button type="button" key={index} className="games-tile"
          data-correct={correct} data-retry={retry} disabled={locked || placed}
          aria-label={sorting ? t('games.size.option', { label, size: option.scale * 100 }) : label}
          onClick={() => choose(index)}>
          {!placed && <Picture item={sorting ? option.item : option} scale={sorting ? option.scale : 1} />}
          {placed && <span aria-hidden="true">✓</span>}
        </button>;
      })}
    </div>
    <GameFeedback feedback={feedback} />
    {done && <Action icon="➡️" label={t('games.next')} onClick={onNext} />}
  </>;
}

function Game({ mode }) {
  const t = useT();
  const audio = useAudio();
  const [play, setPlay] = useState(0);
  const onReplay = () => setPlay(play + 1);
  const blocked = mode.needsSound && (!audio.soundEnabled || !speechAvailable());

  return <>
    <Link to="/games" className="games-link">← 🎲 {t('games.title')}</Link>
    <h1><span aria-hidden="true">{mode.icon} </span>{t(`games.${mode.id}.title`)}</h1>
    {blocked ? <>
      <p role="status">🔇 {t('games.needsSound')}</p>
      <Link to="/sound" className="games-link">🔊 {t('menu.soundSettings')}</Link>
    </> : mode.id === 'memory'
      ? <Memory key={play} audio={audio} onReplay={onReplay} />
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
