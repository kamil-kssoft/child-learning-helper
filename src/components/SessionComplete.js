import { useT } from '../i18n/LocaleContext';
import './SessionComplete.css';

function SessionComplete({ onReplay, message }) {
  const t = useT();
  return (
    <div className="session-complete">
      <p className="session-complete-text" role="status">{message || t('session.finished')}</p>
      <button type="button" className="session-complete-replay" onClick={onReplay}>
        {t('session.replay')}
      </button>
    </div>
  );
}

export default SessionComplete;
