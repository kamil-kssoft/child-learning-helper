import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLocale } from '../i18n/LocaleContext';
import { dailyScenes, weekScenes, isCorrect } from '../config/dailyScenes';
import { useLearningProgress } from '../hooks/useLearningProgress';
import { useAudio } from '../hooks/useAudio';
import { useFeedback } from '../hooks/useFeedback';
import BackButton from './BackButton';
import Feedback from './Feedback';
import ListenButton from './ListenButton';
import SessionComplete from './SessionComplete';
import SoundUnlockBanner from './SoundUnlockBanner';
import SoundPermissionMessage from './SoundPermissionMessage';
import './ListenButton.css';
import './DailyScenes.css';

const messages = {
  pl: { listen: 'Posłuchaj', choose: 'Wybieram', advice: 'Możesz też porozmawiać o tym z opiekunem.', title: 'Codzienne scenki', week: 'Dni tygodnia — dodatkowy zestaw' },
  en: { listen: 'Listen', choose: 'Choose', advice: 'You can also talk about this with your caregiver.', title: 'Everyday scenes', week: 'Days of the week — extra set' },
  it: { listen: 'Ascolta', choose: 'Scelgo', advice: 'Puoi anche parlarne con chi si prende cura di te.', title: 'Scene quotidiane', week: 'Giorni della settimana — attività extra' },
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
  const [finished, setFinished] = useState(false);
  const [feedback, showFeedback] = useFeedback(finished ? 'done' : index);
  const [unlocking, setUnlocking] = useState(false);
  const { markComplete } = useLearningProgress();
  const {
    speak, soundEnabled, audioUnlocked, unlockAudio, permissionIssue, clearPermissionIssue,
  } = useAudio();
  const scene = scenes[index];
  const question = scene?.question[locale];

  useEffect(() => {
    if (!finished && question && soundEnabled && audioUnlocked) {
      speak(question);
    }
  }, [finished, question, speak, soundEnabled, audioUnlocked]);

  const select = (optionIndex) => {
    if (solved || finished) return;
    const correct = isCorrect(scene, optionIndex);
    if (correct) markComplete(week ? 'daily-week' : 'daily-scenes', scene.id);
    setSolved(correct);
    showFeedback(correct ? 'success' : 'wrong', correct ? () => {
      if (index + 1 >= scenes.length) {
        setFinished(true);
        setSolved(false);
        return;
      }
      setIndex(index + 1);
      setSolved(false);
    } : undefined);
    speak(correct ? `${t('feedback.success')} ${m.advice}` : t('feedback.wrongSpeech'));
  };

  const replay = () => {
    setIndex(0);
    setSolved(false);
    setFinished(false);
  };

  return <main className="daily-scenes">
    <BackButton />
    <Feedback type={feedback} />
    {soundEnabled && !audioUnlocked && <SoundUnlockBanner isUnlocking={unlocking} onUnlock={async () => {
      setUnlocking(true);
      await unlockAudio();
      setUnlocking(false);
    }} />}
    {soundEnabled && permissionIssue && audioUnlocked && <SoundPermissionMessage issue={permissionIssue} onDismiss={clearPermissionIssue} />}
    <h1>{week ? m.week : m.title}</h1>
    {finished ? (
      <SessionComplete onReplay={replay} />
    ) : (
      <>
        <p className="daily-counter">{t('progress.session', { current: index + 1, total: scenes.length })}</p>
        <div className="daily-picture" aria-hidden="true">{scene.picture}</div>
        <p>{question}</p>
        <ListenButton label={m.listen} onClick={() => speak(question)} />
        <div className="daily-options">
          {scene.options.map((option, i) => <div className="daily-option" key={i}>
            <button type="button" className="daily-choice" disabled={solved} onClick={() => select(i)} aria-label={`${m.choose}: ${option.label[locale]}`}>
              <span aria-hidden="true">{option.picture}</span><small>{option.label[locale]}</small>
            </button>
            <button type="button" onClick={() => speak(option.label[locale])} aria-label={`${m.listen}: ${option.label[locale]}`}>🔊</button>
          </div>)}
        </div>
        {solved && <p>{m.advice}</p>}
      </>
    )}
  </main>;
}

export default DailyScenes;
