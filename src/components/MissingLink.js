import React from 'react';
import { useLocale } from '@site/src/components/locale';

export default function MissingLink({ page, href, children }) {
  const { words } = useLocale();
  const target = page || href || '';
  return (
    <span className="missing-link" title={words.missingPage(target)}>
      {children}
    </span>
  );
}
