import React, { useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useLocation } from '@docusaurus/router';

export default function PageTopButton() {
  const { i18n } = useDocusaurusContext();
  const locale = i18n?.currentLocale === 'en' ? 'en' : 'ja';
  const { pathname, hash } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const check = () => {
      const y = window.scrollY || window.pageYOffset || document.documentElement?.scrollTop || 0;
      setVisible(y > 150);
    };
    check();
    const raf = requestAnimationFrame(check);
    const t1 = setTimeout(check, 150);
    const t2 = setTimeout(check, 500);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('hashchange', check);
    window.addEventListener('resize', check);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('scroll', check);
      window.removeEventListener('hashchange', check);
      window.removeEventListener('resize', check);
    };
  }, [pathname, hash]);

  return (
    <div id="pageTopBtn" className={visible ? 'is-visible' : undefined}>
      <button
        type="button"
        className="pm-pagetop"
        aria-label={locale === 'ja' ? 'ページTOPへ戻る' : 'Back to top'}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />
    </div>
  );
}
