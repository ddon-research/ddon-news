import React, { useEffect, useMemo, useState } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLocale } from '@site/src/components/locale';

const LIMIT = 15;

function snippet(text, at, length) {
  const from = Math.max(0, at - 20);
  return (from > 0 ? '…' : '') + text.slice(from, at + length + 40) + '…';
}

export default function SearchBox() {
  const { locale, words } = useLocale();
  const indexUrl = useBaseUrl(locale === 'en' ? '/search-index.en.json' : '/search-index.json');
  const [index, setIndex] = useState(null);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setIndex(null);
  }, [indexUrl]);

  useEffect(() => {
    if (!query || index) return;
    fetch(indexUrl)
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => setIndex([]));
  }, [query, index, indexUrl]);

  const hits = useMemo(() => {
    if (!query || !index) return [];
    const q = query.toLowerCase();
    const out = [];
    for (const page of index) {
      const inTitle = page.title.toLowerCase().includes(q);
      const at = page.text.toLowerCase().indexOf(q);
      if (inTitle || at >= 0) out.push({ ...page, inTitle, at });
    }
    return out.sort((a, b) => Number(b.inTitle) - Number(a.inTitle));
  }, [query, index]);

  return (
    <form
      className="pm-searchbox"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        setQuery(input.trim());
      }}
    >
      <div className="text-wrap">
        <input type="search" placeholder={words.keyword} value={input} onChange={(e) => setInput(e.target.value)} />
      </div>
      <button type="submit" className="_parts_ui_btn pm-search-button">
        <span className="ui_btn_inr">
          <span className="ui_btn_center">{words.search}</span>
        </span>
        <span className="ui_btn_right" />
        <span className="ui_btn_left" />
      </button>
      {query && index && (
        <div className="pm-search-results">
          <p>
            {words.hits(query, hits.length)}
            <button type="button" onClick={() => setQuery('')} aria-label={words.close}>
              ×
            </button>
          </p>
          <ul>
            {hits.slice(0, LIMIT).map((h) => (
              <li key={h.id}>
                <Link to={h.id === 'index' ? '/' : `/${h.id}`} onClick={() => setQuery('')}>
                  {h.title}
                </Link>
                {h.at >= 0 && <span>{snippet(h.text, h.at, query.length)}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
