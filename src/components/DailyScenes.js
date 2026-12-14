import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLocale } from '../i18n/LocaleContext';
import { dailyScenes, weekScenes, isCorrect } from '../config/dailyScenes';
import { useLearningProgress } from '../hooks/useLearningProgress';
import { useAudio } from '../hooks/useAudio';
import BackButton from './BackButton';
import SoundUnlockBanner from './SoundUnlockBanner';
import SoundPermissionMessage from './SoundPermissionMessage';
import './DailyScenes.css';

const messages = {
  pl: { listen: 'Posłuchaj', choose: 'Wybieram', next: 'Dalej', good: 'Dobrze! Możesz też porozmawiać o tym z opiekunem.', retry: 'Spróbuj jeszcze raz, spokojnie.', title: 'Codzienne scenki', week: 'Dni tygodnia — dodatkowy zestaw' },
  en: { listen: 'Listen', choose: 'Choose', next: 'Next', good: 'Well done! You can also talk about this with your caregiver.', retry: 'Take your time and try again.', title: 'Everyday scenes', week: 'Days of the week — extra set' },
  it: { listen: 'Ascolta', choose: 'Scelgo', next: 'Avanti', good: 'Ben fatto! Puoi anche parlarne con chi si prende cura di te.', retry: 'Con calma, riprova.', title: 'Scene quotidiane', week: 'Giorni della settimana — attività extra' },
};

function DailyScenes() {
  const [params] = useSearchParams();
  const week = params.get('set') === 'week';
  return <SceneSet key={week ? 'week' : 'daily'} week={week} />;
}

function SceneSet({ week }) {
  const { locale } = useLocale();
  const m = messages[locale] || messages.pl;
  const scenes = week ? weekScenes : dailyScenes;
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const { markComplete } = useLearningProgress();
  const audio = useAudio();
  const scene = scenes[index];

  const select = (optionIndex) => {
    const correct = isCorrect(scene, optionIndex);
    if (correct) markComplete(week ? 'daily-week' : 'daily-scenes', scene.id);
    const message = correct ? m.good : m.retry;
    setFeedback(correct ? 'good' : 'retry');
    audio.speak(message);
  };

  return <main className="daily-scenes">
    <BackButton />
    {audio.soundEnabled && !audio.audioUnlocked && <SoundUnlockBanner isUnlocking={unlocking} onUnlock={async () => {
      setUnlocking(true);
      await audio.unlockAudio();
      setUnlocking(false);
    }} />}
    {audio.soundEnabled && audio.permissionIssue && audio.audioUnlocked && <SoundPermissionMessage issue={audio.permissionIssue} onDismiss={audio.clearPermissionIssue} />}
    <h1>{week ? m.week : m.title}</h1>
    <div className="daily-picture" aria-hidden="true">{scene.picture}</div>
    <p>{scene.question[locale]}</p>
    <button type="button" onClick={() => audio.speak(scene.question[locale])}>🔊 {m.listen}</button>
    <div className="daily-options">
      {scene.options.map((option, i) => <div className="daily-option" key={i}>
        <button type="button" className="daily-choice" onClick={() => select(i)} aria-label={`${m.choose}: ${option.label[locale]}`}>
          <span aria-hidden="true">{option.picture}</span><small>{option.label[locale]}</small>
        </button>
        <button type="button" onClick={() => audio.speak(option.label[locale])} aria-label={`${m.listen}: ${option.label[locale]}`}>🔊</button>
      </div>)}
    </div>
    {feedback && <p role="status">{m[feedback]}</p>}
    {feedback === 'good' && <button type="button" onClick={() => { setIndex((index + 1) % scenes.length); setFeedback(''); }}>➡️ {m.next}</button>}
  </main>;
}

export default DailyScenes;
