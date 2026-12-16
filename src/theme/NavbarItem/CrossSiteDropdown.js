import React, { useState } from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import DefaultNavbarItem from '@theme-original/NavbarItem/DefaultNavbarItem';
import navData from '@site/src/data/crossSiteNav.json';

export default function CrossSiteDropdown({ type: _type, site, isCurrent = false, ...props }) {
  const [open, setOpen] = useState(false);
  const { i18n } = useDocusaurusContext();
  const locale = i18n?.currentLocale === 'en' ? 'en' : 'ja';
  const labelOf = (item) => (locale === 'en' ? item.en : item.ja);
  const baseHref = (props.href || '').replace(/\/+$/, '');

  if (props.mobile) {
    return <DefaultNavbarItem {...props} />;
  }

  const renderLink = (item) => {
    const text = labelOf(item);
    if (item.externalUrl) {
      return (
        <a
          href={item.externalUrl + (locale === 'en' ? 'en/' : '')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setOpen(false)}
        >
          {text}
        </a>
      );
    }
    if (isCurrent) {
      return (
        <Link to={item.to} onClick={() => setOpen(false)}>
          {text}
        </Link>
      );
    }
    const href = item.to === '/' ? (baseHref ? baseHref + '/' : '/') : baseHref + item.to;
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
        {text}
      </a>
    );
  };

  let menuBody = null;
  if (site === 'members' || site === 'shop') {
    const entries = navData[site] || [];
    menuBody = entries.map((entry) => (
      <li
        key={entry.key || entry.ja}
        className={`pm-gnavi-shop-item${entry.items?.length ? ' has-children' : ''}`}
      >
        {entry.to ? (
          renderLink(entry)
        ) : (
          <>
            <span className="pm-gnavi-shop-label">{labelOf(entry)}</span>
            {entry.items?.length ? (
              <ul className="pm-gnavi-shop-sub">
                {entry.items.map((sub) => (
                  <li key={sub.to || sub.externalUrl}>{renderLink(sub)}</li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </li>
    ));
  } else {
    const entries = navData[site] || [];
    menuBody = entries.map((item) => (
      <li key={item.to || item.externalUrl} className="pm-gnavi-shop-item">
        {renderLink(item)}
      </li>
    ));
  }

  return (
    <div
      className={`navbar__item pm-gnavi-shop${open ? ' is-open' : ''}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <DefaultNavbarItem {...props} />
      <ul className="pm-gnavi-shop-menu">{menuBody}</ul>
    </div>
  );
}
