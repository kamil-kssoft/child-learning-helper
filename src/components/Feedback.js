import { useEffect } from 'react';
import { useAudio } from '../hooks/useAudio';
import { useT } from '../i18n/LocaleContext';
import './Feedback.css';

function Feedback({ type }) {
  const t = useT();
  const { soundEnabled, speak } = useAudio();
  const success = type === 'success';

  useEffect(() => {
    if (!type || !soundEnabled) return;
    speak(t(success ? 'feedback.success' : 'feedback.wrongSpeech'));
  }, [type, success, soundEnabled, speak, t]);
  return <div role="status" className="feedback-status">
    {type && (
      <div className={`feedback-overlay feedback-${type}`}>
        <div className="feedback-content">
          <span className="feedback-emoji" aria-hidden="true">{success ? '⭐' : '🤔'}</span>
          <span className="feedback-text">{t(`feedback.${type}`)}</span>
        </div>
        {success && (
          <div className="confetti-container" aria-hidden="true">
            {Array.from({ length: 20 }, (_, i) => (
              <div key={i} className="confetti-piece" style={{ '--i': i }} />
            ))}
          </div>
        )}
      </div>
    )}
  </div>;
}

export default Feedback;
