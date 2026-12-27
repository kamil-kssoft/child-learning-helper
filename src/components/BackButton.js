import { Link } from 'react-router-dom';
import { useT } from '../i18n/LocaleContext';
import './BackButton.css';

function BackButton({ parentTo, parentLabel, parentAria }) {
  const t = useT();
  return (
    <nav className="back-nav" aria-label={t('back.nav')}>
      <Link to="/menu" className="back-button" aria-label={t('back.aria')}>
        {t('back.menu')}
      </Link>
      {parentTo && (
        <Link to={parentTo} className="back-button back-button-parent" aria-label={parentAria || parentLabel}>
          {parentLabel}
        </Link>
      )}
    </nav>
  );
}

export default BackButton;
