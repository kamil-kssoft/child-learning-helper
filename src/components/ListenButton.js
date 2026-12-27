import { useT } from '../i18n/LocaleContext';

function ListenButton({ onClick, disabled = false, label }) {
  const t = useT();
  const text = label || t('listen');
  return (
    <button type="button" className="listen-button" aria-label={text} onClick={onClick} disabled={disabled}>
      <span aria-hidden="true">🔊</span> {text}
    </button>
  );
}

export default ListenButton;
