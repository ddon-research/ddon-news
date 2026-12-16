import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import frameJa from '@site/src/data/frame.generated.json';
import frameEn from '@site/src/data/frame.en.generated.json';
import labelsEn from '@site/src/data/labels.en.generated.json';

const WORDS = {
  ja: {
    siteName: 'レスタニアニュース',
    membersSite: 'メンバーサイト',
    title: 'レスタニアニュース',
    keyword: 'キーワードを入力',
    search: '検索',
    hits: (q, n) => `「${q}」: ${n}件`,
    close: '閉じる',
    prev: '前のページ',
    next: '次のページ',
    pageTop: 'ページトップへ',
    missingImg: '[未アーカイブ画像]',
    missingPage: (p) => `アーカイブ未収録ページ: ${p}`,
    capturedLabel: 'Archive.org キャプチャ: ',
    allCaptures: '全履歴',
    snsHead: 'SNSやRSSでも運営情報を配信しています',
    twitterLabel: '公式Twitterアカウント',
    facebookLabel: '公式Facebookアカウント',
    offlineSearchNotice:
      '※条件絞り込み検索はサービス稼働当時のサーバーAPI（動的検索）を使用していたため、アーカイブ版では左メニューのカテゴリ・一覧およびサイドバー検索をご利用ください。',
  },
  en: {
    siteName: 'Lestania News',
    membersSite: 'Members Site',
    title: 'Lestania News',
    keyword: 'Enter keyword',
    search: 'Search',
    hits: (q, n) => `"${q}": ${n} found`,
    close: 'Close',
    prev: 'Previous Page',
    next: 'Next Page',
    pageTop: 'Back to top',
    missingImg: '[Image not archived]',
    missingPage: (p) => `Page not archived: ${p}`,
    capturedLabel: 'Archived capture: ',
    allCaptures: 'All captures',
    snsHead: 'Also delivering updates via SNS and RSS',
    twitterLabel: 'Official Twitter Account',
    facebookLabel: 'Official Facebook Account',
    offlineSearchNotice:
      'Note: Filtered database search relied on the original live server API and is unavailable in the static archive. Please use the left sidebar search or pre-rendered category lists instead.',
  },
};

export function useLocale() {
  const { i18n } = useDocusaurusContext();
  const locale = i18n.currentLocale === 'en' ? 'en' : 'ja';
  const trLabel = (s) => (locale === 'en' ? labelsEn[s] || s : s);
  return {
    locale,
    words: WORDS[locale],
    frames: locale === 'en' ? frameEn : frameJa,
    trLabel,
  };
}
