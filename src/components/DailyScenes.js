import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLocale } from '../i18n/LocaleContext';
import { dailyScenes, weekScenes, isCorrect } from '../config/dailyScenes';
import { useLearningProgress } from '../hooks/useLearningProgress';
import { useAudio } from '../hooks/useAudio';
import { useFeedback } from '../hooks/useFeedback';
import BackButton from './BackButton';
import Feedback from './Feedback';
import SoundUnlockBanner from './SoundUnlockBanner';
import SoundPermissionMessage from './SoundPermissionMessage';
import './DailyScenes.css';

const messages = {
  pl: { listen: 'Posłuchaj', choose: 'Wybieram', next: 'Dalej', advice: 'Możesz też porozmawiać o tym z opiekunem.', title: 'Codzienne scenki', week: 'Dni tygodnia — dodatkowy zestaw' },
  en: { listen: 'Listen', choose: 'Choose', next: 'Next', advice: 'You can also talk about this with your caregiver.', title: 'Everyday scenes', week: 'Days of the week — extra set' },
  it: { listen: 'Ascolta', choose: 'Scelgo', next: 'Avanti', advice: 'Puoi anche parlarne con chi si prende cura di te.', title: 'Scene quotidiane', week: 'Giorni della settimana — attività extra' },
};

function DailyScenes() {
  const [params] = useSearchParams();
  const week = params.get('set') === 'week';
  return <SceneSet key={week ? 'week' : 'daily'} week={week} />;
}

function SceneSet({ week }) {
  const { locale, t } = useLocale();
  const m = messages[locale] || messages.pl;
  const scenes = week ? weekScenes : dailyScenes;
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [feedback, showFeedback] = useFeedback(index);
  const [unlocking, setUnlocking] = useState(false);
  const { markComplete } = useLearningProgress();
  const audio = useAudio();
  const scene = scenes[index];

  const select = (optionIndex) => {
    const correct = isCorrect(scene, optionIndex);
    if (correct) markComplete(week ? 'daily-week' : 'daily-scenes', scene.id);
    setSolved(correct);
    showFeedback(correct ? 'success' : 'wrong');
    audio.speak(correct ? `${t('feedback.success')} ${m.advice}` : t('feedback.wrongSpeech'));
  };

  return <main className="daily-scenes">
    <BackButton />
    <Feedback type={feedback} />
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
    {solved && <>
      <p>{m.advice}</p>
      <button type="button" onClick={() => { setIndex((index + 1) % scenes.length); setSolved(false); }}>➡️ {m.next}</button>
    </>}
  </main>;
}

export default DailyScenes;
