import React, { useEffect } from 'react';
import Navbar from '@theme-original/Navbar';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLocation } from '@docusaurus/router';
import { useLocale } from '@site/src/components/locale';

function Crumbs() {
  const base = useBaseUrl('/');
  const { pathname } = useLocation();
  const { frames, words } = useLocale();
  const id = pathname.startsWith(base) ? pathname.slice(base.length).replace(/\/$/, '') : '';
  const frame = frames[id] || frames[id || 'index'];
  const trail = frame?.crumbs || [];
  return (
    <div className="pm-crumbs">
      <ol>
        <li>
          <a href={`https://ddon-research.github.io/ddon-members/${words.siteName === 'Lestania News' ? 'en/' : ''}`} target="_blank" rel="noopener noreferrer">
            {words.membersSite}
          </a>
        </li>
        <li>{trail.length ? <Link to="/">{words.siteName}</Link> : <span>{words.siteName}</span>}</li>
        {trail.map((t, i) => {
          const isLast = i === trail.length - 1;
          return (
            <li key={i}>
              {!isLast && t.id ? <Link to={`/${t.id}`}>{t.label}</Link> : <span>{t.label}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function NavbarWrapper(props) {
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target?.closest?.('.navbar a[lang]');
      if (!a) return;
      const lang = a.getAttribute('lang');
      if (lang === 'ja' || lang === 'en') {
        try {
          localStorage.setItem('ddon-locale', lang);
          localStorage.setItem('ddon-members-locale', lang);
        } catch {}
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return (
    <div className="pm-header-wrap">
      <Navbar {...props} />
      <Crumbs />
    </div>
  );
}
