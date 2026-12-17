// @ts-check
// The DDON Lestania News preservation (members.dd-on.jp/lestanianews/).
import { themes as prismThemes } from 'prism-react-renderer';

const baseUrl = process.env.DDON_NEWS_BASE_URL || '/ddon-news/';
const english = process.env.DOCUSAURUS_CURRENT_LOCALE === 'en';
const membersHref = 'https://ddon-research.github.io/ddon-members/' + (english ? 'en/' : '');
const manualHref = 'https://ddon-research.github.io/ddon-manual/' + (english ? 'en/' : '');
const shopHref = 'https://ddon-research.github.io/ddon-shop/' + (english ? 'en/' : '');
const startingHref = 'https://ddon-research.github.io/ddon-starting/' + (english ? 'en/' : '');
const mediaHref = 'https://ddon-research.github.io/ddon-media/?lang=' + (english ? 'en' : 'ja');

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: english
    ? "Lestania News | Dragon's Dogma Online (DDON) Official Members Site: COG"
    : 'レスタニアニュース｜ドラゴンズドグマ オンライン(DDON) 公式メンバーサイト：COG',
  tagline: "Dragon's Dogma Online Lestania News (preserved)",
  favicon: 'favicon.ico',
  url: 'https://ddon-research.github.io',
  baseUrl,
  organizationName: 'ddon-research',
  projectName: 'ddon-news',
  trailingSlash: false,
  onBrokenLinks: 'throw',
  baseUrlIssueBanner: false,
  onBrokenAnchors: 'warn',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    localeConfigs: {
      ja: { label: '日本語', htmlLang: 'ja' },
      en: { label: 'English', htmlLang: 'en' },
    },
  },
  headTags: english
    ? []
    : [
        {
          tagName: 'script',
          attributes: { type: 'text/javascript' },
          innerHTML:
            "(function(){try{var p=localStorage.getItem('ddon-locale');if(p==='ja')return;if(p!=='en'){var l=(navigator.languages&&navigator.languages[0])||navigator.language||'';if(/^ja\\b/i.test(l))return;}var b=" +
            JSON.stringify(baseUrl) +
            ",q=location.pathname;if(q===b.slice(0,-1))q=b;if(q.indexOf(b)!==0)return;var r=q.slice(b.length);if(r==='en'||r.indexOf('en/')===0)return;location.replace(b+'en/'+r+location.search+location.hash);}catch(e){}})();",
        },
      ],
  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl: undefined,
          showLastUpdateTime: false,
          breadcrumbs: false,
        },
        blog: false,
        theme: { customCss: ['./src/css/news.generated.css', './src/css/custom.css'] },
        sitemap: false,
      }),
    ],
  ],
  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: { defaultMode: 'light', disableSwitch: true, respectPrefersColorScheme: false },
      navbar: {
        items: [
          { type: 'custom-membersDropdown', href: membersHref, label: english ? 'Members Site' : 'メンバーサイト', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-newsDropdown', to: '/', isCurrent: true, label: english ? 'Lestania News' : 'レスタニアニュース', position: 'left', className: 'gnavi-tab gnavi-current', activeBaseRegex: '.*' },
          { type: 'custom-manualPlatformDropdown', href: manualHref, label: english ? 'Play Manual' : 'プレイマニュアル', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-shopDropdown', href: shopHref, label: english ? 'Shop & Goods' : 'ショップ＆グッズ', position: 'left', className: 'gnavi-tab' },
          { type: 'custom-startingDropdown', href: startingHref, label: english ? 'Starting Guide' : 'ゲームの始め方', position: 'left', className: 'gnavi-tab' },
          { href: mediaHref, label: english ? 'Media' : 'メディア', position: 'left', className: 'gnavi-tab' },
          { type: 'localeDropdown', position: 'right', className: 'gnavi-tab gnavi-simple' },
          { type: 'html', position: 'right', value: '<a class="gnavi-tab gnavi-simple" href="https://ddon-research.github.io/ddon-members/info/special/app_companion/top" target="_blank" rel="noopener noreferrer">' + (english ? 'Official App' : '公式アプリ') + '</a>' },
        ],
      },
      prism: { theme: prismThemes.github },
    }),
};

export default config;
