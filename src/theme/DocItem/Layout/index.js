import React, { useEffect, useRef } from 'react';
import Link from '@docusaurus/Link';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import ContentVisibility from '@theme/ContentVisibility';
import DocItemContent from '@theme/DocItem/Content';
import PageTopButton from '@site/src/components/PageTopButton';
import { useLocale } from '@site/src/components/locale';
import dates from '@site/src/data/dates.generated.json';

const WEAPON_VALUE_TO_ID = {
  1: 'item/weapon/handsword',
  2: 'item/weapon/shield',
  3: 'item/weapon/largesword',
  4: 'item/weapon/largeshield',
  5: 'item/weapon/rod',
  6: 'item/weapon/dagger',
  7: 'item/weapon/bow',
  8: 'item/weapon/gauntlet',
  9: 'item/weapon/magicbow',
  11: 'item/weapon/staff',
  12: 'item/weapon/largestaff',
  13: 'item/weapon/spear',
  15: 'item/weapon/magicsword',
};

const ARMOR_VALUE_TO_ID = {
  3: 'item/armor/head',
  4: 'item/armor/bodyarmor',
  5: 'item/armor/bodyware',
  6: 'item/armor/arm',
  7: 'item/armor/legsarmor',
  8: 'item/armor/legsware',
  9: 'item/armor/overware',
  10: 'item/armor/jewelry',
  11: 'item/armor/lantern',
  12: 'item/armor/allparts',
};

const MATERIAL_VALUE_TO_ID = {
  1: 'item/material/metal',
  2: 'item/material/ore',
  3: 'item/material/sandmaterial',
  4: 'item/material/cloth',
  5: 'item/material/thread',
  6: 'item/material/hair',
  7: 'item/material/skin',
  8: 'item/material/bone',
  9: 'item/material/fang',
  10: 'item/material/corner',
  12: 'item/material/feather',
  13: 'item/material/gem',
  14: 'item/material/grass',
  17: 'item/material/mushroom',
  18: 'item/material/wood',
  19: 'item/material/liquid',
  20: 'item/material/scroll',
  22: 'item/material/meat',
  23: 'item/material/etc',
  24: 'item/material/crestweapon',
  25: 'item/material/crestarmor',
  26: 'item/material/refineweapon',
  27: 'item/material/refinewarmor',
  28: 'item/material/dyes',
  29: 'item/material/jewel',
  30: 'item/material/local',
  31: 'item/material/specialmaterial',
  32: 'item/material/flair',
};

const catalogCache = {};
async function loadCatalog(url) {
  if (!catalogCache[url]) {
    catalogCache[url] = fetch(url)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []);
  }
  return catalogCache[url];
}

function setStatusAfter(anchor, cls, text) {
  let el = anchor.parentElement?.querySelector(`:scope > .${cls}`);
  if (!text) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('p');
    el.className = cls;
    anchor.insertAdjacentElement('afterend', el);
  }
  el.textContent = text;
  el.style.display = 'block';
}

function buildItemPanelNode(item, baseUrl, docPrefix, missingImgLabel) {
  const panel = document.createElement('div');
  panel.className = '_parts_ui_itemPanel';
  const a = document.createElement('a');
  a.href = `${docPrefix}${item.id}`;

  const ul = document.createElement('ul');
  const liIcon = document.createElement('li');
  liIcon.className = 'item_icon';
  if (item.bg) {
    const imgBg = document.createElement('img');
    imgBg.src = `${baseUrl}img/${item.bg}`;
    imgBg.width = 50;
    imgBg.height = 50;
    imgBg.alt = '';
    liIcon.appendChild(imgBg);
  }
  if (item.icon) {
    const imgIc = document.createElement('img');
    imgIc.src = `${baseUrl}img/${item.icon}`;
    imgIc.width = 50;
    imgIc.height = 50;
    imgIc.alt = '';
    liIcon.appendChild(imgIc);
  } else {
    const miss = document.createElement('span');
    miss.className = 'missing-img';
    miss.textContent = missingImgLabel;
    liIcon.appendChild(miss);
  }

  const liName = document.createElement('li');
  liName.className = 'item_name';
  const pName = document.createElement('p');
  pName.textContent = item.name;
  liName.appendChild(pName);

  const liLv = document.createElement('li');
  liLv.className = 'item_lv';
  const lvDiv = document.createElement('div');
  lvDiv.className = 'item_lv_rank';
  lvDiv.textContent = `Item Rank：${item.rank}`;
  liLv.appendChild(lvDiv);

  ul.appendChild(liIcon);
  ul.appendChild(liName);
  ul.appendChild(liLv);
  a.appendChild(ul);
  panel.appendChild(a);
  return panel;
}

function buildScreenshotCardNode(entry, baseUrl, docPrefix, missingImgLabel) {
  const wrap = document.createElement('div');
  wrap.className = 'screenshot_List_harf';
  const inr = document.createElement('div');
  inr.className = 'screenshot_List_harf_inr';

  const imgDiv = document.createElement('div');
  imgDiv.className = 'screenshot_image';
  const aImg = document.createElement('a');
  aImg.href = `${docPrefix}${entry.id}`;
  if (entry.img) {
    const img = document.createElement('img');
    img.src = `${baseUrl}img/${entry.img}`;
    img.alt = entry.msg || '';
    aImg.appendChild(img);
  } else {
    const sp = document.createElement('span');
    sp.className = 'missing-img';
    sp.textContent = missingImgLabel;
    aImg.appendChild(sp);
  }
  imgDiv.appendChild(aImg);

  const mes = document.createElement('div');
  mes.className = 'screenshot_List_mes';
  const aMes = document.createElement('a');
  aMes.href = `${docPrefix}${entry.id}`;
  const back = document.createElement('div');
  back.className = 'back';
  const txtDiv = document.createElement('div');
  txtDiv.className = 'screenshot_List_text';
  const pMsg = document.createElement('p');
  pMsg.className = 'msg';
  const spMsg = document.createElement('span');
  spMsg.textContent = entry.msg || '';
  pMsg.appendChild(spMsg);
  const pDate = document.createElement('p');
  pDate.className = 'date';
  pDate.textContent = entry.date || '';
  txtDiv.appendChild(pMsg);
  txtDiv.appendChild(pDate);

  const arisenDiv = document.createElement('div');
  arisenDiv.className = 'screenshot_List_arisen';
  const dl = document.createElement('dl');
  const dt = document.createElement('dt');
  const blankImg = document.createElement('img');
  blankImg.src = `${baseUrl}img/common/img/icon/character_blank.jpg`;
  blankImg.width = 35;
  blankImg.height = 35;
  blankImg.alt = '';
  dt.appendChild(blankImg);
  const dd = document.createElement('dd');
  dd.textContent = entry.arisenName || '';
  dl.appendChild(dt);
  dl.appendChild(dd);
  arisenDiv.appendChild(dl);

  aMes.appendChild(back);
  aMes.appendChild(txtDiv);
  aMes.appendChild(arisenDiv);

  const goodBox = document.createElement('div');
  goodBox.className = '_parts_ui_good sm';
  const huki = document.createElement('div');
  huki.className = 'hukidashi';
  const numDiv = document.createElement('div');
  numDiv.className = 'number';
  numDiv.id = `gallary_${entry.ssId}_goodcount`;
  numDiv.textContent = String(entry.goodCount || 0);
  const tri = document.createElement('div');
  tri.className = 'triangle';
  huki.appendChild(numDiv);
  huki.appendChild(tri);
  const goodBtn = document.createElement('div');
  goodBtn.className = 'good_btn';
  const goodLbl = document.createElement('span');
  goodLbl.className = 'news-static-action';
  goodLbl.textContent = 'GOOD!!';
  goodBtn.appendChild(goodLbl);
  goodBox.appendChild(huki);
  goodBox.appendChild(goodBtn);

  mes.appendChild(aMes);
  mes.appendChild(goodBox);
  inr.appendChild(imgDiv);
  inr.appendChild(mes);
  wrap.appendChild(inr);
  return wrap;
}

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
  const { siteConfig } = useDocusaurusContext();
  const { locale, frames, words } = useLocale();
  const frame = frames[metadata.id];
  const titleClass = frame?.titleClass || 'title_news';
  const articleRef = useRef(null);

  const prevLink = metadata.previous ? { to: metadata.previous.permalink, label: metadata.previous.title } : null;
  const nextLink = metadata.next ? { to: metadata.next.permalink, label: metadata.next.title } : null;

  useEffect(() => {
    const root = articleRef.current;
    if (!root) return undefined;
    let cancelled = false;
    const cleanups = [];
    const rawBase = siteConfig.baseUrl || '/ddon-news/';
    const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const docPrefix = locale === 'en' && !baseUrl.endsWith('/en/') ? `${baseUrl}en/` : baseUrl;
    const itemsUrl = locale === 'en' ? `${baseUrl}items-catalog.en.json` : `${baseUrl}items-catalog.json`;
    const ssUrl = locale === 'en' ? `${baseUrl}ss-catalog.en.json` : `${baseUrl}ss-catalog.json`;

    // 1) Item category list: rank filter + MORE pagination from archived items-catalog
    const itemBox = root.querySelector('#item_seach');
    if (itemBox && itemBox.querySelector('.seachResult_body')) {
      const form = itemBox.querySelector('form[name="form_regist"]');
      const lowSel = itemBox.querySelector('#itemRank_low');
      const upSel = itemBox.querySelector('#itemRank_up');
      const resultBody = itemBox.querySelector('.seachResult_body');
      const resultFoot = itemBox.querySelector('.seachResult_foot');
      const moreWrap = resultFoot?.querySelector('._parts_ui_moreBtn');
      const moreBtn = moreWrap?.querySelector('.news-static-action, a');
      const countHeading = [...itemBox.querySelectorAll('h3.purpose')].find((h) => h.textContent);

      // Snapshot original pre-rendered DOM panels so unarchived detail links remain intact
      const domRecords = [...resultBody.querySelectorAll('._parts_ui_itemPanel')].map((el, idx) => {
        const href = el.querySelector('a')?.getAttribute('href') || '';
        const idMatch = /(item\/[^?#]+?)(?:\/)?(?:[?#]|$)/.exec(href);
        const rankText = el.querySelector('.item_lv_rank')?.textContent || '';
        const rm = /\d+/.exec(rankText);
        return {
          key: idMatch ? idMatch[1] : `__dom_${idx}`,
          rank: rm ? Number(rm[0]) : 0,
          name: (el.querySelector('.item_name')?.textContent || '').trim(),
          node: el.cloneNode(true),
        };
      });

      let allRecords = [...domRecords];
      let catalogLoaded = false;
      let displayLimit = domRecords.length || 20;

      const ensureItemRecords = async () => {
        if (catalogLoaded) return;
        const catalog = await loadCatalog(itemsUrl);
        if (cancelled) return;
        catalogLoaded = true;
        const seen = new Set(domRecords.map((r) => r.key));
        for (const entry of catalog) {
          if (entry.listId !== metadata.id || seen.has(entry.id)) continue;
          seen.add(entry.id);
          allRecords.push({
            key: entry.id,
            rank: entry.rank || 0,
            name: entry.name || '',
            entry,
          });
        }
        allRecords.sort((a, b) => b.rank - a.rank);
      };

      const renderItems = (fromUserAction) => {
        const low = Number(lowSel?.value || 0);
        const up = Number(upSel?.value || 0);
        const isFiltered = low > 0 || up > 0;
        const filtered = allRecords.filter((rec) => {
          if (low > 0 && rec.rank < low) return false;
          if (up > 0 && rec.rank > up) return false;
          return true;
        });

        const visible = isFiltered ? filtered : filtered.slice(0, displayLimit);
        resultBody.innerHTML = '';
        for (const rec of visible) {
          const el = rec.node
            ? rec.node.cloneNode(true)
            : buildItemPanelNode(rec.entry, baseUrl, docPrefix, words.missingImg);
          resultBody.appendChild(el);
        }

        if (fromUserAction && countHeading) {
          countHeading.textContent = words.filteredItemsSummary(visible.length, filtered.length);
        }

        if (moreWrap && resultFoot) {
          if (filtered.length === 0) {
            moreWrap.style.display = 'none';
            setStatusAfter(resultFoot, 'news-filter-status', words.noFilteredItems);
          } else if (visible.length >= filtered.length) {
            moreWrap.style.display = 'none';
            setStatusAfter(resultFoot, 'news-filter-status', fromUserAction ? words.allItemsShown(filtered.length) : '');
          } else {
            moreWrap.style.display = '';
            setStatusAfter(resultFoot, 'news-filter-status', '');
          }
        }
      };

      if (form) {
        const onSubmit = async (e) => {
          e.preventDefault();
          await ensureItemRecords();
          if (cancelled) return;
          renderItems(true);
        };
        form.addEventListener('submit', onSubmit);
        cleanups.push(() => form.removeEventListener('submit', onSubmit));
      }

      if (moreBtn) {
        const onMore = async (e) => {
          e.preventDefault();
          await ensureItemRecords();
          if (cancelled) return;
          displayLimit += 20;
          renderItems(true);
        };
        moreBtn.addEventListener('click', onMore);
        cleanups.push(() => moreBtn.removeEventListener('click', onMore));
      }

      // If catalog already adds items beyond the 20 pre-rendered panels, MORE is ready silently
      return () => {
        cancelled = true;
        for (const fn of cleanups) fn();
      };
    }

    // 2) Screenshot Gallery (#gallery on ss/gallery and ss/<hash>)
    const galleryBox = root.querySelector('#gallery');
    const grid = galleryBox?.querySelector('#grid-content');
    if (galleryBox && grid) {
      const form = galleryBox.querySelector('form[name="myForm"]');
      const catSelect = galleryBox.querySelector('#category_list');
      const recentLi = galleryBox.querySelector('.mypage-recent');
      const popularLi = galleryBox.querySelector('.mypage-popular');
      const moreWrap = galleryBox.querySelector('._parts_ui_moreBtn');
      const moreBtn = moreWrap?.querySelector('.news-static-action, a');
      const countHeading = [...galleryBox.querySelectorAll('h3.purpose')].find((h) => h.textContent);
      const isProfilePage = metadata.id !== 'ss/gallery' && metadata.id.startsWith('ss/');

      const parseDomCard = (card, idx) => {
        const link = card.querySelector('a[href*="/ss/detail/"]');
        const href = link?.getAttribute('href') || '';
        const sm = /\/ss\/detail\/(\d+)/.exec(href);
        const goodEl = card.querySelector('.number[id*="goodcount"]');
        const gm = !sm && goodEl ? /^gallary_(\d+)_goodcount$/.exec(goodEl.id) : null;
        const ssId = sm?.[1] || gm?.[1] || `__dom_${idx}`;
        const date = (card.querySelector('.date')?.textContent || '').trim();
        const goodCount = Number((goodEl?.textContent || '0').trim()) || 0;
        const msg = (card.querySelector('.msg')?.textContent || '').trim();
        return { ssId, date, goodCount, msg, catIds: [], catLabels: [], node: card.cloneNode(true) };
      };

      const domCards = [...grid.querySelectorAll('.screenshot_List_harf')].map(parseDomCard);
      const bySsId = new Map(domCards.map((c) => [c.ssId, c]));
      let catalogLoaded = false;
      let sortMode = 'recent';
      let showAllArchived = false;

      const ensureSsCatalog = async () => {
        if (catalogLoaded) return;
        const catalog = await loadCatalog(ssUrl);
        if (cancelled) return;
        catalogLoaded = true;
        for (const entry of catalog) {
          const catIds = (entry.categories || []).map((c) => String(c.id));
          const catLabels = (entry.categories || []).map((c) => String(c.label || '').toLowerCase());
          const existing = bySsId.get(entry.ssId);
          if (existing) {
            existing.catIds = catIds;
            existing.catLabels = catLabels;
            if (!existing.date && entry.date) existing.date = entry.date;
          } else if (!isProfilePage || entry.profileId === metadata.id) {
            bySsId.set(entry.ssId, {
              ssId: entry.ssId,
              date: entry.date || '',
              goodCount: entry.goodCount || 0,
              msg: entry.msg || '',
              catIds,
              catLabels,
              entry,
            });
          }
        }
      };

      const setSortActive = (mode) => {
        sortMode = mode;
        const rSpan = recentLi?.querySelector('.news-static-action, span, a');
        const pSpan = popularLi?.querySelector('.news-static-action, span, a');
        if (rSpan) rSpan.classList.toggle('active', mode === 'recent');
        if (pSpan) pSpan.classList.toggle('active', mode === 'popular');
      };

      const renderGallery = (fromUserAction) => {
        const selectedCatId = String(catSelect?.value || '0');
        const selectedCatLabel = (catSelect?.selectedOptions?.[0]?.textContent || '').trim().toLowerCase();
        const pool = showAllArchived || selectedCatId !== '0'
          ? [...bySsId.values()]
          : domCards.map((c) => bySsId.get(c.ssId) || c);

        const filtered = pool.filter((item) => {
          if (selectedCatId === '0') return true;
          if (item.catIds && item.catIds.includes(selectedCatId)) return true;
          if (selectedCatLabel && item.catLabels?.some((l) => l === selectedCatLabel)) return true;
          if (selectedCatLabel && item.msg?.toLowerCase().includes(selectedCatLabel)) return true;
          return false;
        });

        filtered.sort((a, b) => {
          if (sortMode === 'popular') return (b.goodCount - a.goodCount) || b.date.localeCompare(a.date);
          return b.date.localeCompare(a.date);
        });

        const arrival = grid.querySelector('#arrival');
        grid.innerHTML = '';
        for (const item of filtered) {
          const el = item.node
            ? item.node.cloneNode(true)
            : buildScreenshotCardNode(item.entry, baseUrl, docPrefix, words.missingImg);
          grid.appendChild(el);
        }
        if (arrival) grid.appendChild(arrival);

        if (fromUserAction && countHeading) {
          countHeading.textContent = words.filteredItemsSummary(filtered.length, [...bySsId.values()].length);
        }

        if (moreWrap) {
          const hasHiddenExtra = !showAllArchived && [...bySsId.values()].some((it) => !it.node);
          if (filtered.length === 0) {
            setStatusAfter(moreWrap, 'news-filter-status', words.noFilteredScreenshots);
          } else if (selectedCatId === '0' && hasHiddenExtra) {
            moreWrap.style.display = '';
            setStatusAfter(moreWrap, 'news-filter-status', '');
          } else {
            moreWrap.style.display = 'none';
            setStatusAfter(moreWrap, 'news-filter-status', fromUserAction ? words.allScreenshotsShown(filtered.length) : '');
          }
        }
      };

      // Fix missing active class on initial SSR tab if needed
      if (recentLi?.querySelector('.news-static-action')) {
        recentLi.querySelector('.news-static-action').classList.add('active');
      }

      if (form) {
        const onSubmit = async (e) => {
          e.preventDefault();
          await ensureSsCatalog();
          if (cancelled) return;
          renderGallery(true);
        };
        form.addEventListener('submit', onSubmit);
        cleanups.push(() => form.removeEventListener('submit', onSubmit));
      }

      if (catSelect) {
        const onCatChange = async () => {
          await ensureSsCatalog();
          if (cancelled) return;
          renderGallery(true);
        };
        catSelect.addEventListener('change', onCatChange);
        cleanups.push(() => catSelect.removeEventListener('change', onCatChange));
      }

      if (recentLi) {
        const onRecent = async (e) => {
          e.preventDefault();
          setSortActive('recent');
          await ensureSsCatalog();
          if (cancelled) return;
          renderGallery(true);
        };
        recentLi.addEventListener('click', onRecent);
        cleanups.push(() => recentLi.removeEventListener('click', onRecent));
      }

      if (popularLi) {
        const onPopular = async (e) => {
          e.preventDefault();
          setSortActive('popular');
          await ensureSsCatalog();
          if (cancelled) return;
          renderGallery(true);
        };
        popularLi.addEventListener('click', onPopular);
        cleanups.push(() => popularLi.removeEventListener('click', onPopular));
      }

      if (moreBtn) {
        const onMore = async (e) => {
          e.preventDefault();
          await ensureSsCatalog();
          if (cancelled) return;
          showAllArchived = true;
          renderGallery(true);
        };
        moreBtn.addEventListener('click', onMore);
        cleanups.push(() => moreBtn.removeEventListener('click', onMore));
      }

      return () => {
        cancelled = true;
        for (const fn of cleanups) fn();
      };
    }

    // 3) World Quest Reward Search (#questSeachItemForm on quest/reward)
    const rewardForm = root.querySelector('#questSeachItemForm');
    if (rewardForm) {
      const catSel = rewardForm.querySelector('#category');
      const weapRow = rewardForm.querySelector('#js-weapon');
      const armRow = rewardForm.querySelector('#js-armor');
      const matRow = rewardForm.querySelector('#js-material');
      const weapSel = rewardForm.querySelector('#weapon');
      const armSel = rewardForm.querySelector('#armor');
      const matSel = rewardForm.querySelector('#material');
      const submitBtn = rewardForm.querySelector('#submit ._patrs_form_seachBtn, #submit input[type="submit"]');
      const itemListUl = root.querySelector('#js-questSeachItemList');
      const itemArea = root.querySelector('#itemArea');
      const itemNote = itemArea?.querySelector('.itemSeacNote');
      const questArea = root.querySelector('#questArea');

      const syncSubPulls = () => {
        const v = catSel?.value || '0';
        if (weapRow) weapRow.style.display = v === 'weapon' ? 'block' : 'none';
        if (armRow) armRow.style.display = v === 'armor' ? 'block' : 'none';
        if (matRow) matRow.style.display = v === 'material' ? 'block' : 'none';
      };

      const selectedTarget = () => {
        const v = catSel?.value || '0';
        if (v === 'weapon') {
          const id = WEAPON_VALUE_TO_ID[Number(weapSel?.value)] || null;
          const label = weapSel?.selectedOptions?.[0]?.textContent?.trim() || '';
          return id ? { listIds: [id], linkId: id, label } : { prefix: 'item/weapon/', label: catSel?.selectedOptions?.[0]?.textContent?.trim() || '' };
        }
        if (v === 'armor') {
          const id = ARMOR_VALUE_TO_ID[Number(armSel?.value)] || null;
          const label = armSel?.selectedOptions?.[0]?.textContent?.trim() || '';
          return id ? { listIds: [id], linkId: id, label } : { prefix: 'item/armor/', label: catSel?.selectedOptions?.[0]?.textContent?.trim() || '' };
        }
        if (v === 'material') {
          const id = MATERIAL_VALUE_TO_ID[Number(matSel?.value)] || null;
          const label = matSel?.selectedOptions?.[0]?.textContent?.trim() || '';
          return id ? { listIds: [id], linkId: id, label } : { prefix: 'item/material/', label: catSel?.selectedOptions?.[0]?.textContent?.trim() || '' };
        }
        if (v === 'useitem') {
          const label = catSel?.selectedOptions?.[0]?.textContent?.trim() || '';
          return { listIds: ['item/useitem'], linkId: 'item/useitem', label };
        }
        return null;
      };

      const runRewardLookup = async () => {
        const target = selectedTarget();
        const catalog = await loadCatalog(itemsUrl);
        if (cancelled) return;
        const matches = target
          ? catalog.filter((it) => (target.listIds ? target.listIds.includes(it.listId) : it.listId.startsWith(target.prefix)))
          : catalog;

        if (itemListUl) {
          itemListUl.innerHTML = '';
          for (const it of matches.slice(0, 60)) {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = `${docPrefix}${it.id}`;
            a.title = `${it.name} (IR ${it.rank})`;
            const dl = document.createElement('dl');
            const dt = document.createElement('dt');
            dt.className = '_parts_ui_itemIcon';
            if (it.icon) {
              const img = document.createElement('img');
              img.src = `${baseUrl}img/${it.icon}`;
              img.width = 40;
              img.height = 40;
              img.alt = '';
              dt.appendChild(img);
            } else if (it.bg) {
              const img = document.createElement('img');
              img.src = `${baseUrl}img/${it.bg}`;
              img.width = 40;
              img.height = 40;
              img.alt = '';
              dt.appendChild(img);
            }
            const dd = document.createElement('dd');
            dd.textContent = it.name;
            dl.appendChild(dt);
            dl.appendChild(dd);
            a.appendChild(dl);
            li.appendChild(a);
            itemListUl.appendChild(li);
          }
        }
        if (itemNote) {
          itemNote.textContent = matches.length
            ? words.filteredItemsSummary(Math.min(matches.length, 60), matches.length)
            : words.noFilteredItems;
        }
        if (itemArea) {
          const oldLink = itemArea.querySelector(':scope > .news-reward-catlink');
          if (oldLink) oldLink.remove();
          if (target?.linkId) {
            const p = document.createElement('p');
            p.className = 'news-reward-catlink';
            const a = document.createElement('a');
            a.href = `${docPrefix}${target.linkId}`;
            a.textContent = words.rewardCategoryLink(target.label);
            p.appendChild(a);
            itemArea.appendChild(p);
          }
        }
        if (questArea) {
          questArea.textContent = words.rewardQuestApiNote;
        }
      };

      syncSubPulls();
      for (const el of [catSel, weapSel, armSel, matSel].filter(Boolean)) {
        const onChange = () => {
          syncSubPulls();
          runRewardLookup();
        };
        el.addEventListener('change', onChange);
        cleanups.push(() => el.removeEventListener('change', onChange));
      }
      const onSubmit = (e) => {
        e.preventDefault();
        runRewardLookup();
      };
      rewardForm.addEventListener('submit', onSubmit);
      cleanups.push(() => rewardForm.removeEventListener('submit', onSubmit));
      if (submitBtn) {
        submitBtn.addEventListener('click', onSubmit);
        cleanups.push(() => submitBtn.removeEventListener('click', onSubmit));
      }

      return () => {
        cancelled = true;
        for (const fn of cleanups) fn();
      };
    }

    // 4) World Quest List (#questSeachListForm on quest/list — live weekly API unarchived)
    const questListForm = root.querySelector('#questSeachListForm');
    if (questListForm) {
      const onQuestNotice = (e) => {
        e.preventDefault();
        setStatusAfter(questListForm, 'news-offline-note', words.offlineSearchNotice);
      };
      questListForm.addEventListener('submit', onQuestNotice);
      cleanups.push(() => questListForm.removeEventListener('submit', onQuestNotice));
      for (const btn of questListForm.querySelectorAll('._patrs_form_seachBtn, select')) {
        const ev = btn.tagName === 'SELECT' ? 'change' : 'click';
        btn.addEventListener(ev, onQuestNotice);
        cleanups.push(() => btn.removeEventListener(ev, onQuestNotice));
      }
    }

    return () => {
      cancelled = true;
      for (const fn of cleanups) fn();
    };
  }, [metadata.id, locale, siteConfig.baseUrl, words]);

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
