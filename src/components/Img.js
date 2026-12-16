import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLocale } from '@site/src/components/locale';

export function Img({ src, ...rest }) {
  return <img src={useBaseUrl(`/img/${src}`)} loading="lazy" {...rest} />;
}

export function MissingImg({ src, alt, width, height, className, ...rest }) {
  const { words } = useLocale();
  return (
    <span {...rest} className={className ? `missing-img ${className}` : 'missing-img'} title={src} data-missing={src}>
      {alt ? `[${alt}]` : words.missingImg}
    </span>
  );
}
