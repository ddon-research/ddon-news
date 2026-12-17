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
      '※ワールドクエストの毎週の配信一覧は当時のサーバーAPIで動的に配信されていたため、静的アーカイブには収録されていません（右記「ワールドクエスト」以外のアイテム検索・ギャラリー並び替え等はクライアント側で動作します）。',
    filteredItemsSummary: (shown, total) => `アーカイブ収録アイテム ${total}件中 ${shown}件を表示`,
    noFilteredItems: '指定したランク条件に一致するアーカイブ収録アイテムはありません。',
    allItemsShown: (n) => `このカテゴリのアーカイブ収録アイテム全${n}件を表示しています。`,
    allScreenshotsShown: (n) => `アーカイブ収録のスクリーンショット全${n}件を表示しています。`,
    noFilteredScreenshots: '指定したカテゴリに一致するアーカイブ収録スクリーンショットはありません。',
    rewardQuestApiNote:
      '※報酬に対応する毎週のワールドクエスト逆引きAPIデータはアーカイブ未収録ですが、対象カテゴリ内の収録アイテム一覧を以下に表示しています。各アイテムをクリックすると詳細ページへ移動します。',
    rewardCategoryLink: (label) => `▶「${label}」アイテム一覧ページを開く`,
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
      'Note: Live weekly World Quest listings were served dynamically by Capcom’s server API and were not captured in web archives. (Item rank filtering, MORE pagination, and screenshot gallery sorting/filtering work locally below.)',
    filteredItemsSummary: (shown, total) => `Showing ${shown} of ${total} archived items`,
    noFilteredItems: 'No archived items in this category match the selected Item Rank range.',
    allItemsShown: (n) => `Showing all ${n} archived items in this category.`,
    allScreenshotsShown: (n) => `Showing all ${n} archived screenshots in this gallery.`,
    noFilteredScreenshots: 'No archived screenshots match the selected category.',
    rewardQuestApiNote:
      'Note: Per-quest drop tables came from Capcom’s live weekly API and were not archived; archived items in the selected category are listed below (click any item for its detail page).',
    rewardCategoryLink: (label) => `Open "${label}" Item List Page`,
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
