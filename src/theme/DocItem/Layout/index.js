import React, { useEffect, useRef } from 'react';
import Link from '@docusaurus/Link';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import ContentVisibility from '@theme/ContentVisibility';
import DocItemContent from '@theme/DocItem/Content';
import PageTopButton from '@site/src/components/PageTopButton';
import { useLocale } from '@site/src/components/locale';
import dates from '@site/src/data/dates.generated.json';

function PageDates({ id }) {
  const { words } = useLocale();
  const d = dates[id];
  const orig = d?.origPath || '';
  const archiveHistoryUrl = 'https://web.archive.org/web/*/https://members.dd-on.jp/lestanianews/' + orig.replace(/^lestanianews\//, '');
  if (!d || !d.captured) return null;
  return (
    <p className="pm-dates">
      {words.capturedLabel}
      {d.url ? (
        <a href={d.url} target="_blank" rel="noopener noreferrer">
          {d.captured}
        </a>
      ) : (
        d.captured
      )}
      {' ('}
      <a href={archiveHistoryUrl} target="_blank" rel="noopener noreferrer">
        {words.allCaptures}
      </a>
      {')'}
    </p>
  );
}

export default function DocItemLayout({ children }) {
  const { metadata } = useDoc();
  const { frames, words } = useLocale();
  const frame = frames[metadata.id];
  const titleClass = frame?.titleClass || 'title_news';
  const articleRef = useRef(null);

  const prevLink = metadata.previous ? { to: metadata.previous.permalink, label: metadata.previous.title } : null;
  const nextLink = metadata.next ? { to: metadata.next.permalink, label: metadata.next.title } : null;

  useEffect(() => {
    const root = articleRef.current;
    if (!root) return undefined;
    const cleanups = [];

    const showOfflineNotice = (anchor) => {
      let note = anchor.parentElement?.querySelector(':scope > .news-offline-note');
      if (!note) {
        note = document.createElement('p');
        note.className = 'news-offline-note';
        anchor.insertAdjacentElement('afterend', note);
      }
      note.textContent = words.offlineSearchNotice;
      note.style.display = 'block';
    };

    const forms = [...root.querySelectorAll('form[data-offline-search="true"]')];
    for (const form of forms) {
      const onSubmit = (e) => {
        e.preventDefault();
        showOfflineNotice(form);
      };
      form.addEventListener('submit', onSubmit);
      cleanups.push(() => form.removeEventListener('submit', onSubmit));

      const btns = [...form.querySelectorAll('._patrs_form_seachBtn, ._parts_form_seachBtn, .news-static-action')];
      for (const btn of btns) {
        const onClick = (e) => {
          e.preventDefault();
          showOfflineNotice(form);
        };
        btn.addEventListener('click', onClick);
        cleanups.push(() => btn.removeEventListener('click', onClick));
      }
    }

    const moreActions = [
      ...root.querySelectorAll('._parts_ui_moreBtn .news-static-action, .seachResult_foot ._parts_ui_btn .news-static-action'),
    ];
    for (const btn of moreActions) {
      const box = btn.closest('._parts_ui_moreBtn, .seachResult_foot') || btn;
      const onClick = (e) => {
        e.preventDefault();
        showOfflineNotice(box);
      };
      btn.addEventListener('click', onClick);
      cleanups.push(() => btn.removeEventListener('click', onClick));
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [metadata.id, words]);

  return (
    <>
      <div className="pm-panel">
        <div className="pm-panel-head">
          <p className={`pm-panel-title ${titleClass}`}>{frame?.sectionLabel || words.siteName}</p>
        </div>
        <div className="pm-main">
          <ContentVisibility metadata={metadata} />
          <article ref={articleRef}>
            <DocItemContent>{children}</DocItemContent>
          </article>
        </div>
        <footer className="pm-panel-footer">
          <div className="pm-pager">
            <div className="prevBtn">{prevLink && <Link to={prevLink.to} title={prevLink.label}>{words.prev}</Link>}</div>
            <div className="nextBtn">{nextLink && <Link to={nextLink.to} title={nextLink.label}>{words.next}</Link>}</div>
          </div>
          <div className="pm-meta">
            <PageDates id={metadata.id} />
          </div>
        </footer>
      </div>
      <PageTopButton />
    </>
  );
}
