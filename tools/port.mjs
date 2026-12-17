// Ports the archived DDON Lestania News pages (archive/lestanianews/** and archive/img_host/ss/**)
// to Docusaurus MDX docs (docs/**, sidebars.generated.json, src/data/*.generated.json, static/img/**).
// Run: node tools/port.mjs (or via npm run port).
import fs from 'node:fs';
import path from 'node:path';
import posixpath from 'node:path/posix';
import zlib from 'node:zlib';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const archRoot = path.join(root, 'archive');
const recoverRoot = path.join(root, 'recovered');
const newsRoot = path.join(archRoot, 'lestanianews');
const imgHostRoot = path.join(archRoot, 'img_host');
const docsDir = path.join(root, 'docs');
const staticDir = path.join(root, 'static');
const staticImg = path.join(staticDir, 'img');
const baseUrl = (process.env.DDON_NEWS_BASE_URL || '/ddon-news/').replace(/\/?$/, '/');

const membersWebBase = 'https://ddon-research.github.io/ddon-members/';
const manualWebBase = 'https://ddon-research.github.io/ddon-manual/';
const shopWebBase = 'https://ddon-research.github.io/ddon-shop/';
const startingWebBase = 'https://ddon-research.github.io/ddon-starting/';

const report = { pages: [], missingImages: new Map(), missingPages: new Map(), external: new Map() };
const note = (map, key, page) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(page);
};

const readMaybeGzBuf = (p) => {
  const b = fs.readFileSync(p);
  return b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b;
};
const readMaybeGz = (p) => readMaybeGzBuf(p).toString('utf8');

// ---- tree helpers -------------------------------------------------------------------------
const attr = (n, name) => n?.attrs?.find((a) => a.name === name)?.value;
const hasClass = (n, c) => (attr(n, 'class') || '').split(/\s+/).includes(c);
function* walk(n) {
  yield n;
  for (const c of n.childNodes || []) yield* walk(c);
  if (n.content) yield* walk(n.content);
}
const find = (n, pred) => {
  for (const x of walk(n)) if (pred(x)) return x;
  return null;
};
const textOf = (n) => (n ? [...walk(n)].filter((x) => x.nodeName === '#text').map((x) => x.value).join('') : '');

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

// ---- discover valid archived (+ recovered) pages -----------------------------------------
const recNewsRoot = path.join(recoverRoot, 'lestanianews');
const rawEntries = [];
const seenRel = new Set();
for (const p of walkFiles(newsRoot)) {
  if (!p.endsWith('.html')) continue;
  const rel = path.relative(newsRoot, p).replace(/\\/g, '/');
  seenRel.add(rel);
  rawEntries.push({ rel, abs: p, label: 'archive' });
}
for (const p of walkFiles(recNewsRoot)) {
  if (!p.endsWith('.html')) continue;
  const rel = path.relative(recNewsRoot, p).replace(/\\/g, '/');
  if (!seenRel.has(rel)) {
    seenRel.add(rel);
    rawEntries.push({ rel, abs: p, label: 'recovered' });
  }
}
rawEntries.sort((a, b) => a.rel.localeCompare(b.rel));

const pages = [];
const skipped404 = [];
for (const { rel, abs, label } of rawEntries) {
  const html = readMaybeGz(abs);
  const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(html);
  const titleText = (titleMatch?.[1] || '').trim();
  if (rel === 'index.html' || !html.includes('id="MainClm"') || /お探しのページが存在しません/.test(titleText)) {
    skipped404.push(rel);
    continue;
  }
  const docId = rel === 'top/index.html' ? 'index' : rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
  const slug = docId === 'index' ? '/' : '/' + docId;
  pages.push({ rel, docId, slug, html, label });
}

const allDocIds = new Set(pages.map((p) => p.docId));

// ---- resolve links & images ---------------------------------------------------------------
function resolveStartingUrl(u) {
  const m = /^(?:https?:)?\/\/www\.dd-on\.jp(?::80)?(\/[^?#]*)?([?#].*)?$/i.exec((u || '').trim());
  if (!m) return null;
  const p = m[1] || '/';
  const tail = m[2] || '';
  const frag = tail.includes('#') ? '#' + tail.split('#')[1] : '';
  if (p === '/' || p === '/index.html') return startingWebBase + frag;
  const sm = /^\/starting(?:\/(index|ps4|ps3|win|netcafe)(?:\.html)?)?\/?$/i.exec(p);
  if (sm) {
    const sub = sm[1] && sm[1].toLowerCase() !== 'index' ? 'starting/' + sm[1].toLowerCase() : 'starting';
    return startingWebBase + sub + frag;
  }
  return null;
}

const urlDirOf = (rel) => {
  const noIdx = rel.endsWith('/index.html') ? rel.slice(0, -'/index.html'.length) : rel;
  const d = posixpath.dirname('/lestanianews/' + noIdx);
  return d === '/' ? '/' : d + '/';
};

function resolveLink(href, fromRel) {
  if (!href) return { kind: 'none' };
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('javascript:')) return { kind: 'ui-js' };
  if (trimmed === '#') return { kind: 'none' };
  if (trimmed.startsWith('#')) return { kind: 'anchor', to: trimmed };
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('mailto:')) {
    const m = /^https?:\/\/members\.dd-on\.jp(?::80)?(\/[^?#]*)?(?:[?#].*)?$/i.exec(trimmed);
    if (m) {
      const hashPart = trimmed.includes('#') ? '#' + trimmed.split('#')[1] : '';
      return resolveLink((m[1] || '/') + hashPart, fromRel);
    }
    const st = resolveStartingUrl(trimmed);
    if (st) return { kind: 'external', to: st };
    if (/^https?:\/\/twitter\.com\/DDO_official_JP/i.test(trimmed)) {
      return { kind: 'external', to: 'https://web.archive.org/web/*/https://twitter.com/DDO_official_JP' };
    }
    if (/^https?:\/\/www\.facebook\.com\/ddo\.capcom/i.test(trimmed)) {
      return { kind: 'external', to: 'https://web.archive.org/web/*/https://www.facebook.com/ddo.capcom' };
    }
    return { kind: 'external', to: trimmed };
  }

  const [rawPath, frag] = trimmed.split('#');
  const hashStr = frag ? '#' + frag : '';
  const cleanPath = rawPath.split('?')[0];
  const resolved = cleanPath.startsWith('/') ? posixpath.normalize(cleanPath) : posixpath.resolve(urlDirOf(fromRel), cleanPath);

  if (resolved === '/lestanianews' || resolved === '/lestanianews/' || resolved === '/lestanianews/top' || resolved === '/lestanianews/top/') {
    return { kind: 'page', to: '/' + hashStr, docId: 'index' };
  }
  if (resolved.startsWith('/lestanianews/')) {
    const id = resolved.slice('/lestanianews/'.length).replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
    if (allDocIds.has(id)) return { kind: 'page', to: '/' + id + hashStr, docId: id };
    return { kind: 'missing', raw: resolved + hashStr };
  }
  if (resolved === '/' || resolved === '/index.html') {
    return { kind: 'external', to: membersWebBase + hashStr };
  }
  if (resolved.startsWith('/info/') || resolved.startsWith('/support/')) {
    const id = resolved.slice(1).replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
    return { kind: 'external', to: membersWebBase + id + hashStr };
  }
  if (resolved.startsWith('/manual/')) {
    const sub = resolved.slice('/manual/'.length).replace(/\.html$/, '');
    return { kind: 'external', to: manualWebBase + (sub === 'index' ? '' : sub) + hashStr };
  }
  if (resolved.startsWith('/shop/')) {
    const id = resolved.slice('/shop/'.length).replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
    return { kind: 'external', to: shopWebBase + (id === 'top' ? '' : id) + hashStr };
  }
  return { kind: 'missing', raw: resolved + hashStr };
}

function resolveArchiveAsset(src, fromRel) {
  if (!src || src.startsWith('data:')) return null;
  let clean = src.split('?')[0].split('#')[0].trim();
  const ssMatch = /^https?:\/\/img\.dd-on\.jp\/(ss\/.+)$/i.exec(clean);
  if (ssMatch) {
    const rel = ssMatch[1].replace(/^\/+/, '');
    const disk = path.join(imgHostRoot, rel);
    if (fs.existsSync(disk) && fs.statSync(disk).isFile()) {
      return { rel, disk };
    }
    return { missing: clean };
  }
  if (/^https?:\/\/members\.dd-on\.jp(\/.*)$/i.test(clean)) clean = RegExp.$1;
  if (/^(?:https?:)?\/\//i.test(clean)) return { missing: clean };

  const baseDir = fromRel.startsWith('/') ? posixpath.dirname(fromRel) : urlDirOf(fromRel);
  const rel = (clean.startsWith('/') ? posixpath.normalize(clean) : posixpath.resolve(baseDir, clean)).replace(/^\/+/, '');
  const disk = path.join(archRoot, rel);
  if (fs.existsSync(disk) && fs.statSync(disk).isFile()) {
    return { rel, disk };
  }
  const rec = path.join(recoverRoot, rel);
  if (fs.existsSync(rec) && fs.statSync(rec).isFile()) {
    return { rel, disk: rec };
  }
  return { missing: '/' + rel };
}

const copiedImg = new Set();
function copyWebImage({ rel, disk }) {
  if (copiedImg.has(rel)) return;
  copiedImg.add(rel);
  const out = path.join(staticImg, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, readMaybeGzBuf(disk));
}

// ---- style & HTML -> JSX serialization ----------------------------------------------------
const CSS_PROP_MAP = new Map([['float', 'cssFloat']]);
const camelProp = (p) => CSS_PROP_MAP.get(p.toLowerCase()) || p.toLowerCase().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function parseStyleAttr(s) {
  const obj = {};
  for (const decl of s.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim();
    const val = decl.slice(i + 1).trim();
    if (!prop || !val || val.includes('expression(')) continue;
    obj[camelProp(prop)] = val;
  }
  return obj;
}

const ATTR_MAP = new Map([
  ['class', 'className'],
  ['for', 'htmlFor'],
  ['colspan', 'colSpan'],
  ['rowspan', 'rowSpan'],
  ['tabindex', 'tabIndex'],
  ['cellpadding', 'cellPadding'],
  ['cellspacing', 'cellSpacing'],
  ['frameborder', 'frameBorder'],
  ['maxlength', 'maxLength'],
  ['readonly', 'readOnly'],
  ['autocomplete', 'autoComplete'],
  ['usemap', 'useMap'],
  ['accesskey', 'accessKey'],
  ['value', 'defaultValue'],
]);
const BOOL_ATTRS = new Set(['disabled', 'readOnly', 'multiple', 'required']);
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'wbr', 'meta', 'link', 'col', 'area', 'base', 'embed', 'source', 'track']);
const SKIP_TAGS = new Set(['script', 'style', 'noscript']);
const BAD_TEXT = /[{}<>&*_~`\[\]]|\r|\n/;

function jsxText(s) {
  const normalized = s.replace(/\u00a0/g, ' ').replace(/\r?\n[ \t]*/g, ' ');
  if (!normalized) return '';
  if (!BAD_TEXT.test(normalized) && !/\s$/.test(normalized) && !/^\s/.test(normalized)) return normalized;
  return BAD_TEXT.test(normalized) ? `{${JSON.stringify(normalized)}}` : normalized;
}

const jsxAttrVal = (v) => (/[\\"\r\n]/.test(v) ? `{${JSON.stringify(v)}}` : JSON.stringify(v));

function serializeAttr(name, value, tag) {
  if (/^on[a-z]+$/i.test(name)) return null;
  if (tag === 'input' && name.toLowerCase() === 'checked') return 'defaultChecked={true}';
  if (tag === 'option' && name.toLowerCase() === 'selected') return null;
  if (tag === 'form' && name.toLowerCase() === 'action') return null;
  if (name.toLowerCase() === 'value' && tag !== 'input' && tag !== 'option') return `defaultValue=${jsxAttrVal(value)}`;
  if (name.toLowerCase() === 'value' && tag === 'input') return `defaultValue=${jsxAttrVal(value)}`;
  if (name.toLowerCase() === 'value' && tag === 'option') return `value=${jsxAttrVal(value)}`;
  if (name.toLowerCase() === 'style') {
    const obj = parseStyleAttr(value);
    return Object.keys(obj).length ? `style={${JSON.stringify(obj)}}` : null;
  }
  const prop = ATTR_MAP.get(name.toLowerCase()) || name;
  if (!/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(prop)) return null;
  if (BOOL_ATTRS.has(prop)) return prop;
  if ((prop === 'colSpan' || prop === 'rowSpan' || prop === 'tabIndex') && /^\d+$/.test(value.trim())) {
    return `${prop}={${Number(value.trim())}}`;
  }
  return `${prop}=${jsxAttrVal(value)}`;
}

function serializeChildren(n, ctx) {
  return (n.childNodes || []).map((c) => serializeNode(c, ctx)).join('');
}

function serializeNode(n, ctx) {
  if (!n) return '';
  if (n.nodeName === '#comment') return '';
  if (n.nodeName === '#text') return jsxText(n.value);
  const tag = n.tagName;
  if (!tag || SKIP_TAGS.has(tag)) return '';
  if (tag === 'div' && (hasClass(n, 'informationSNS') || attr(n, 'id') === 'js-supportTitle')) return '';

  // Cleanly flatten <option><span>1</span></option> and replace broken img URLs if any
  if (tag === 'option') {
    const valAttr = attr(n, 'value');
    const txt = textOf(n).replace(/\s+/g, ' ').trim();
    return valAttr !== undefined ? `<option value=${JSON.stringify(valAttr)}>${jsxText(txt)}</option>` : `<option>${jsxText(txt)}</option>`;
  }

  if (tag === 'select') {
    const props = [];
    for (const a of n.attrs || []) {
      const p = serializeAttr(a.name, a.value, tag);
      if (p) props.push(p);
    }
    let defVal = null;
    for (const opt of walk(n)) {
      if (opt.tagName === 'option' && opt.attrs?.some((a) => a.name.toLowerCase() === 'selected')) {
        defVal = attr(opt, 'value') ?? textOf(opt).trim();
        break;
      }
    }
    if (defVal !== null) props.push(`defaultValue=${JSON.stringify(defVal)}`);
    const head = props.length ? `<select ${props.join(' ')}>` : '<select>';
    return `${head}${serializeChildren(n, ctx)}</select>`;
  }

  if (tag === 'img') {
    const raw = attr(n, 'src') || '';
    const r = resolveArchiveAsset(raw, ctx.fromRel);
    if (!r || r.missing) {
      const missingRef = String(r?.missing || raw).replace(/^https?:\/\//i, '');
      note(report.missingImages, missingRef, ctx.fromRel);
      return `<MissingImg src=${JSON.stringify(missingRef)} alt=${JSON.stringify(attr(n, 'alt') || '')} />`;
    }
    copyWebImage(r);
    const props = [`src=${JSON.stringify(r.rel)}`];
    for (const a of n.attrs || []) {
      if (a.name === 'src' || a.name === 'alt') continue;
      if ((a.name === 'width' || a.name === 'height') && a.value === '') continue;
      const p = serializeAttr(a.name, a.value, tag);
      if (p) props.push(p);
    }
    props.push(`alt=${JSON.stringify(attr(n, 'alt') ?? '')}`);
    return `<Img ${props.join(' ')} />`;
  }

  if (tag === 'a') {
    const rawHref = attr(n, 'href') || '';
    const res = resolveLink(rawHref, ctx.fromRel);
    const inner = serializeChildren(n, ctx);
    const extra = [];
    for (const a of n.attrs || []) {
      if (['href', 'target', 'rel'].includes(a.name.toLowerCase())) continue;
      const p = serializeAttr(a.name, a.value, tag);
      if (p) extra.push(p);
    }
    const extraStr = extra.length ? ' ' + extra.join(' ') : '';
    if (attr(n, 'id') === 'searchBackBtn' && ctx.backToListUrl) {
      return `<Link to=${JSON.stringify(ctx.backToListUrl)}${extraStr}>${inner}</Link>`;
    }
    if (res.kind === 'page') return `<Link to=${JSON.stringify(res.to)}${extraStr}>${inner}</Link>`;
    if (res.kind === 'anchor') return `<a href=${JSON.stringify(res.to)}${extraStr}>${inner}</a>`;
    if (res.kind === 'external') {
      note(report.external, res.to, ctx.fromRel);
      return `<a href=${JSON.stringify(res.to)}${extraStr} target="_blank" rel="noopener noreferrer">${inner}</a>`;
    }
    if (res.kind === 'missing') {
      note(report.missingPages, res.raw, ctx.fromRel);
      return `<MissingLink href=${JSON.stringify(res.raw)}${extraStr}>${inner}</MissingLink>`;
    }
    if (res.kind === 'ui-js' || res.kind === 'none') {
      const clsIdx = extra.findIndex((p) => p.startsWith('className='));
      if (clsIdx >= 0) {
        const prevCls = extra[clsIdx].slice('className='.length).replace(/^\{|\}$/g, '');
        let merged = 'news-static-action';
        try {
          const v = JSON.parse(prevCls);
          if (v) merged = `news-static-action ${v}`;
        } catch {
          merged = 'news-static-action';
        }
        const rest = extra.filter((_, idx) => idx !== clsIdx);
        const restStr = rest.length ? ' ' + rest.join(' ') : '';
        return `<span className=${JSON.stringify(merged)}${restStr}>${inner}</span>`;
      }
      return `<span className="news-static-action"${extraStr}>${inner}</span>`;
    }
  }

  const props = [];
  for (const a of n.attrs || []) {
    const p = serializeAttr(a.name, a.value, tag);
    if (p) props.push(p);
  }
  if (tag === 'form') {
    props.push('data-offline-search="true"');
  }
  const head = props.length ? `<${tag}${props.length ? ' ' + props.join(' ') : ''}` : `<${tag}`;
  if (VOID_TAGS.has(tag)) return `${head} />`;
  return `${head}>${serializeChildren(n, ctx)}</${tag}>`;
}

// ---- copy frame images & generate src/css/news.generated.css -------------------------------
if (fs.existsSync(docsDir)) fs.rmSync(docsDir, { recursive: true, force: true });
if (fs.existsSync(staticImg)) fs.rmSync(staticImg, { recursive: true, force: true });
fs.mkdirSync(docsDir, { recursive: true });
fs.mkdirSync(staticImg, { recursive: true });

fs.copyFileSync(path.join(archRoot, 'favicon.ico'), path.join(staticDir, 'favicon.ico'));

const FRAME_IMAGES = [
  '/common/img/bg/common.jpg',
  '/common/img/parts/_parts_ui_globalnavi_bg2.png',
  '/common/img/parts/_parts_ui_globalnavi_border.png',
  '/common/img/parts/_parts_ui_globalnavi_pankuzu_arrow.png',
  '/common/img/parts/_parts_border.gif',
  '/common/img/parts/_deco_lightingHead2.jpg',
  '/common/img/parts/_deco_lightingHead.jpg',
  '/common/img/parts/_parts_ui_btn.png',
  '/common/img/parts/_parts_leftMenu_over.jpg',
  '/common/img/parts/_parts_ui_pageTop_m@2x.png',
  '/common/img/parts/_parts_ui_title@2x.png',
  '/common/img/parts/_parts_ui_breadcrumb_prev.png',
  '/common/img/parts/_parts_ui_breadcrumb_next.png',
  '/common/img/parts/_parts_infoTitle.jpg',
  '/common/img/parts/_parts_ui_moreBtn.jpg',
  '/common/img/icon/icon-sns2.png',
  '/lestanianews/img/parts/_parts_leftClm_head.jpg',
  '/lestanianews/img/parts/_parts_ui_title.png',
  '/lestanianews/img/parts/_parts_ui_title@2x.png',
  '/lestanianews/img/parts/head_image.jpg',
  '/lestanianews/img/parts/item_image.jpg',
];
for (const u of FRAME_IMAGES) {
  const r = resolveArchiveAsset(u, '/');
  if (!r || r.missing) throw new Error(`missing frame image: ${u}`);
  copyWebImage(r);
}

function rewriteCssUrls(cssText, fromRel) {
  return cssText.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g, (_, u) => {
    const r = resolveArchiveAsset(u, fromRel);
    if (!r || r.missing) {
      note(report.missingImages, r?.missing || u, fromRel);
      return 'none';
    }
    copyWebImage(r);
    return `url(/img/${r.rel})`;
  });
}

const partsCssRaw = readMaybeGz(path.join(archRoot, 'common', 'css', 'parts.css'));
const sliceBetween = (txt, startMarker, endMarker) => {
  const m = txt.indexOf(startMarker);
  if (m < 0) return '';
  const i = Math.max(0, txt.lastIndexOf('/*', m));
  const e = endMarker ? txt.indexOf(endMarker, m) : -1;
  const j = e >= 0 ? Math.max(i, txt.lastIndexOf('/*', e)) : txt.length;
  return txt.slice(i, j > i ? j : txt.length);
};

const partsSubset = [
  sliceBetween(partsCssRaw, '$_parts_infoTitle', '$_parts_ui_prBanner'),
  sliceBetween(partsCssRaw, '$_parts_informationArticle', '$_parts_infomationGroundMission'),
  sliceBetween(partsCssRaw, '$_parts_icon_element', '$parts_ui_g_stoene_acqLogList'),
  sliceBetween(partsCssRaw, '$_parts_ui_good', '$_parts_ui_alertWindow'),
  sliceBetween(partsCssRaw, '$_parts_ui_noteIcon', '$_parts_ui_globalnavi'),
  sliceBetween(partsCssRaw, '$_parts_ui_locationPanel', '$_parts_ui_bugPanel'),
  sliceBetween(partsCssRaw, '$_parts_ui_arisenPanel', '$_parts_ui_breadcrumb'),
  sliceBetween(partsCssRaw, '$_deco_lightingHead', '$_parts_ui_pageTop'),
  sliceBetween(partsCssRaw, '$_parts_ui_xlBtn', '$_parts_windowTitle'),
  sliceBetween(partsCssRaw, '$_parts_ui_title001', '$_parts_spMenu_overlay'),
  sliceBetween(partsCssRaw, '$_parts_form_jobSelect', '$_parts_character_plofileBox'),
]
  .join('\n')
  .replace(/\.isRetroBrowser\s+[^{]+\{[^}]+\}/g, '');

const newsLayoutRaw = readMaybeGz(path.join(newsRoot, 'css', 'lestanianews.layout.css'));
const newsCss = [
  '/* Generated by tools/port.mjs from archive/common/css/parts.css and archive/lestanianews/css/lestanianews.layout.css. */',
  rewriteCssUrls(partsSubset, '/common/css/parts.css'),
  rewriteCssUrls(newsLayoutRaw, '/lestanianews/css/lestanianews.layout.css'),
].join('\n');
fs.mkdirSync(path.join(root, 'src', 'css'), { recursive: true });
fs.writeFileSync(path.join(root, 'src', 'css', 'news.generated.css'), newsCss);

// ---- port all 1,023 pages & collect metadata --------------------------------------------
const dates = {};
const frames = {};
const searchItems = [];

const sourceList = {};
for (const sourcesPath of [path.join(archRoot, 'SOURCES.tsv'), path.join(recoverRoot, 'SOURCES-CC.tsv')]) {
  if (!fs.existsSync(sourcesPath)) continue;
  for (const line of fs.readFileSync(sourcesPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('path\t')) continue;
    const cols = line.split('\t');
    const key = cols[0].replace(/\\/g, '/');
    if (cols.length >= 3 && !sourceList[key]) sourceList[key] = { url: cols[1] || null, ts: cols[2] };
  }
}

const fmtDate = (ts) => (ts && /^\d{8}/.test(ts) ? `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}` : null);

const WEAPON_LABELS = [
  ['handsword', '片手剣'],
  ['shield', '盾'],
  ['largesword', '大剣'],
  ['largeshield', '大盾'],
  ['rod', 'ロッド'],
  ['dagger', 'ダガー'],
  ['bow', '弓'],
  ['gauntlet', '魔道篭手'],
  ['magicbow', '魔道弓'],
  ['staff', '杖'],
  ['largestaff', '大杖'],
  ['spear', '精霊槍'],
  ['magicsword', '魔道剣'],
];
const ARMOR_LABELS = [
  ['head', '頭防具'],
  ['bodyarmor', '胴アーマー'],
  ['bodyware', '胴ウェア'],
  ['arm', '腕防具'],
  ['legsarmor', '脚アーマー'],
  ['legsware', '脚ウェア'],
  ['overware', 'オーバーウェア'],
  ['jewelry', 'ジュエリー'],
  ['lantern', 'ランタン'],
  ['allparts', '一式装備'],
];
const MATERIAL_LABELS = [
  ['metal', '金属'],
  ['ore', '鉱石'],
  ['sandmaterial', '砂材'],
  ['cloth', '布'],
  ['thread', '糸'],
  ['hair', '毛'],
  ['skin', '皮'],
  ['bone', '骨'],
  ['fang', '牙'],
  ['corner', '角'],
  ['feather', '羽'],
  ['gem', '宝石'],
  ['grass', '草'],
  ['mushroom', 'キノコ'],
  ['wood', '木材'],
  ['liquid', '液体'],
  ['scroll', '巻物'],
  ['meat', '肉'],
  ['etc', 'その他'],
  ['crestweapon', 'クレスト：武器'],
  ['crestarmor', 'クレスト：防具'],
  ['refineweapon', '精錬材：武器'],
  ['refinewarmor', '精錬材：防具'],
  ['dyes', '染料'],
  ['jewel', '鑑定ジュエリー'],
  ['local', '地域素材'],
  ['specialmaterial', '特質材'],
  ['flair', 'ポーンの閃き'],
];
const catLabelMap = new Map([
  ...WEAPON_LABELS.map(([k, v]) => [`item/weapon/${k}`, v]),
  ...ARMOR_LABELS.map(([k, v]) => [`item/armor/${k}`, v]),
  ...MATERIAL_LABELS.map(([k, v]) => [`item/material/${k}`, v]),
  ['item/useitem', '使用アイテム'],
  ['quest/list', '一覧で探す'],
  ['quest/reward', '報酬から探す'],
  ['ss/gallery', 'ギャラリー'],
  ['index', 'トップ'],
]);

const weaponDetailDocs = [];
const armorDetailDocs = [];
const materialDetailDocs = [];
const useitemDetailDocs = [];
const ssDetailDocs = [];
const ssProfileDocs = [];
const searchIndex = [];
const itemsCatalog = [];
const ssCatalog = [];

const detailParentFor = (docId, rootNode) => {
  if (!docId.includes('/detail/')) return null;
  const catText = textOf(find(rootNode, (n) => hasClass(n, 'category_name'))).trim();
  const regText = textOf(find(rootNode, (n) => hasClass(n, 'region_name'))).trim().split(/[:：]/)[0].trim();
  if (docId.startsWith('item/weapon/detail/')) {
    const label = catText || regText;
    const hit = WEAPON_LABELS.find(([, l]) => l === label);
    return { groupLabel: '武器', parentLabel: hit?.[1], parentId: hit ? `item/weapon/${hit[0]}` : null, backUrl: hit ? `/item/weapon/${hit[0]}` : '/item/weapon/handsword' };
  }
  if (docId.startsWith('item/armor/detail/')) {
    const label = regText || catText;
    const hit = ARMOR_LABELS.find(([, l]) => l === label);
    return { groupLabel: '防具', parentLabel: hit?.[1], parentId: hit ? `item/armor/${hit[0]}` : null, backUrl: hit ? `/item/armor/${hit[0]}` : '/item/armor/head' };
  }
  if (docId.startsWith('item/material/detail/')) {
    const label = catText || regText;
    const hit = MATERIAL_LABELS.find(([, l]) => l === label);
    return { groupLabel: '素材', parentLabel: hit?.[1], parentId: hit ? `item/material/${hit[0]}` : null, backUrl: hit ? `/item/material/${hit[0]}` : '/item/material/metal' };
  }
  if (docId.startsWith('item/useitem/detail/')) {
    return { groupLabel: null, parentLabel: '使用アイテム', parentId: 'item/useitem', backUrl: '/item/useitem' };
  }
  return null;
};

for (const p of pages) {
  const doc = parse(p.html);
  const rawTitle = textOf(find(doc, (n) => n.tagName === 'title')).replace(/\s+/g, ' ').trim();
  let pageTitle = rawTitle.replace(/｜ドラゴンズドグマ オンライン.*$/, '').trim() || 'レスタニアニュース';

  const mainClm = find(doc, (n) => n.tagName === 'div' && attr(n, 'id') === 'MainClm');
  if (!mainClm) throw new Error(`Missing #MainClm in ${p.rel}`);
  const mainBox = find(mainClm, (n) => n.tagName === 'div' && hasClass(n, '_parts_box'));
  const contentNode = mainBox || mainClm;
  const detailParent = detailParentFor(p.docId, contentNode);
  const jsxBody = serializeNode(contentNode, { fromRel: `lestanianews/${p.rel}`, backToListUrl: detailParent?.backUrl || null });

  const outPath = path.join(docsDir, p.docId + '.mdx');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    [
      '---',
      `id: ${JSON.stringify(posixpath.basename(p.docId))}`,
      `title: ${JSON.stringify(pageTitle)}`,
      `slug: ${JSON.stringify(p.slug)}`,
      'hide_title: true',
      'custom_edit_url: null',
      '---',
      '',
      `{/* Ported from ${p.label}/lestanianews/${p.rel} by tools/port.mjs */}`,
      '',
      '<div className="contents">',
      jsxBody,
      '</div>',
      '',
    ].join('\n'),
    'utf8'
  );

  // Capture date metadata
  const srcKey = `lestanianews/${p.rel}`;
  const sm = sourceList[srcKey];
  dates[p.docId] = {
    origPath: srcKey.replace(/\/index\.html$/, ''),
    captured: sm ? fmtDate(sm.ts) : null,
    url: sm ? sm.url : null,
  };

  // Determine frame header & breadcrumbs
  let sectionLabel = 'レスタニアニュース';
  let titleClass = 'title_news';
  const crumbs = [];
  if (p.docId === 'ss/gallery' || p.docId.startsWith('ss/')) {
    sectionLabel = 'スクリーンショット';
    titleClass = 'title_ss';
    if (p.docId === 'ss/gallery') {
      crumbs.push({ label: 'スクリーンショット' }, { label: 'ギャラリー' });
    } else {
      const arisenName = textOf(find(mainClm, (n) => hasClass(n, 'arisen_name'))).replace(/\s+/g, ' ').trim();
      const msgText = textOf(find(mainClm, (n) => hasClass(n, 'msg'))).replace(/\s+/g, ' ').trim();
      pageTitle = p.docId.startsWith('ss/detail/')
        ? (arisenName ? (msgText ? `${arisenName}: ${msgText.slice(0, 40)}` : arisenName) : pageTitle)
        : (arisenName || pageTitle);
      crumbs.push({ label: 'スクリーンショット' }, { label: 'ギャラリー', id: 'ss/gallery' }, { label: pageTitle });
    }
  } else if (p.docId.startsWith('item/')) {
    sectionLabel = 'アイテム';
    titleClass = 'title_item';
    if (detailParent) {
      crumbs.push({ label: 'アイテム' });
      if (detailParent.groupLabel) crumbs.push({ label: detailParent.groupLabel });
      if (detailParent.parentId) crumbs.push({ label: detailParent.parentLabel, id: detailParent.parentId });
      crumbs.push({ label: pageTitle });
    } else if (p.docId.startsWith('item/weapon/')) {
      crumbs.push({ label: 'アイテム' }, { label: '武器' }, { label: catLabelMap.get(p.docId) || pageTitle });
    } else if (p.docId.startsWith('item/armor/')) {
      crumbs.push({ label: 'アイテム' }, { label: '防具' }, { label: catLabelMap.get(p.docId) || pageTitle });
    } else if (p.docId.startsWith('item/material/')) {
      crumbs.push({ label: 'アイテム' }, { label: '素材' }, { label: catLabelMap.get(p.docId) || pageTitle });
    } else if (p.docId === 'item/useitem') {
      crumbs.push({ label: 'アイテム' }, { label: '使用アイテム' });
    }
  } else if (p.docId.startsWith('quest/')) {
    sectionLabel = 'ワールドクエスト';
    titleClass = 'title_worldQuest';
    crumbs.push({ label: 'ワールドクエスト' }, { label: catLabelMap.get(p.docId) || pageTitle });
  }

  frames[p.docId] = { sectionLabel, titleClass, crumbs };

  const itemEntry = { id: p.docId, label: catLabelMap.get(p.docId) || pageTitle, key: p.docId };
  if (p.docId.startsWith('item/weapon/detail/')) weaponDetailDocs.push({ type: 'doc', ...itemEntry });
  else if (p.docId.startsWith('item/armor/detail/')) armorDetailDocs.push({ type: 'doc', ...itemEntry });
  else if (p.docId.startsWith('item/material/detail/')) materialDetailDocs.push({ type: 'doc', ...itemEntry });
  else if (p.docId.startsWith('item/useitem/detail/')) useitemDetailDocs.push({ type: 'doc', ...itemEntry });
  else if (p.docId.startsWith('ss/detail/')) ssDetailDocs.push({ type: 'doc', ...itemEntry });
  else if (p.docId.startsWith('ss/') && p.docId !== 'ss/gallery') ssProfileDocs.push({ type: 'doc', ...itemEntry });

  if (detailParent && p.docId.startsWith('item/')) {
    const rankEl = find(contentNode, (n) => hasClass(n, 'exObi'));
    const rm = /\d+/.exec(textOf(rankEl));
    const iconBox = find(contentNode, (n) => hasClass(n, 'detail_itemIcon'));
    let bg = null;
    let icon = null;
    if (iconBox) {
      const imgs = [...walk(iconBox)].filter((n) => n.tagName === 'img');
      const r0 = imgs[0] ? resolveArchiveAsset(attr(imgs[0], 'src'), `lestanianews/${p.rel}`) : null;
      const r1 = imgs[1] ? resolveArchiveAsset(attr(imgs[1], 'src'), `lestanianews/${p.rel}`) : null;
      if (r0 && !r0.missing) {
        copyWebImage(r0);
        bg = r0.rel;
      }
      if (r1 && !r1.missing) {
        copyWebImage(r1);
        icon = r1.rel;
      }
    }
    itemsCatalog.push({
      id: p.docId,
      listId: detailParent.parentId,
      name: pageTitle,
      rank: rm ? Number(rm[0]) : 0,
      bg,
      icon,
    });
  } else if (p.docId.startsWith('ss/detail/')) {
    const ssId = p.docId.split('/').pop();
    const msg = textOf(find(contentNode, (n) => hasClass(n, 'msg'))).replace(/\s+/g, ' ').trim();
    const date = textOf(find(contentNode, (n) => hasClass(n, 'date'))).replace(/\s+/g, ' ').trim();
    const arisenName = textOf(find(contentNode, (n) => hasClass(n, 'arisen_name'))).replace(/\s+/g, ' ').trim();
    const galBtn = find(contentNode, (n) => hasClass(n, 'galleryBtn'));
    const galLink = galBtn ? find(galBtn, (x) => x.tagName === 'a') : null;
    const galRes = galLink ? resolveLink(attr(galLink, 'href'), `lestanianews/${p.rel}`) : null;
    const profileId = galRes?.kind === 'page' ? galRes.docId : null;
    const goodEl = find(contentNode, (n) => hasClass(n, 'number') && String(attr(n, 'id') || '').includes('goodcount'));
    const goodCount = Number(textOf(goodEl).trim()) || 0;
    const catBox = find(contentNode, (n) => attr(n, 'id') === 'js-cat_tag');
    const categories = [];
    if (catBox) {
      for (const a of walk(catBox)) {
        if (a.tagName !== 'a') continue;
        categories.push({ id: String(attr(a, 'data-category') || ''), label: textOf(a).replace(/\s+/g, ' ').trim() });
      }
    }
    const detailImgBox = find(contentNode, (n) => hasClass(n, '_parts_ui_screenshot_detail_image'));
    const detailImg = detailImgBox ? find(detailImgBox, (x) => x.tagName === 'img') : null;
    const rImg = detailImg ? resolveArchiveAsset(attr(detailImg, 'src'), `lestanianews/${p.rel}`) : null;
    if (rImg && !rImg.missing) copyWebImage(rImg);
    ssCatalog.push({
      id: p.docId,
      ssId,
      msg,
      date,
      arisenName,
      profileId,
      goodCount,
      categories,
      img: rImg && !rImg.missing ? rImg.rel : null,
      missingImg: rImg?.missing ? String(rImg.missing).replace(/^https?:\/\//i, '') : null,
    });
  }

  searchItems.push({
    id: p.docId,
    label: catLabelMap.get(p.docId) || pageTitle,
    sub: crumbs.map((c) => c.label).join(' / '),
  });
  searchIndex.push({
    id: p.docId,
    title: catLabelMap.get(p.docId) ? `${pageTitle} (${catLabelMap.get(p.docId)})` : pageTitle,
    text: textOf(contentNode).replace(/\s+/g, ' ').trim().slice(0, 6000),
  });
  report.pages.push(p.docId);
}

// ---- sidebars.generated.json --------------------------------------------------------------
const sidebar = [
  {
    type: 'category',
    label: 'レスタニアニュース',
    collapsible: true,
    collapsed: false,
    className: 'section sprite-head title_news',
    items: [{ type: 'doc', id: 'index', label: 'トップ' }],
  },
  {
    type: 'category',
    label: 'スクリーンショット',
    collapsible: true,
    collapsed: false,
    className: 'section sprite-head title_ss',
    items: [
      { type: 'doc', id: 'ss/gallery', label: 'ギャラリー' },
      ...(ssProfileDocs.length
        ? [
            {
              type: 'category',
              label: '覚者ギャラリー',
              collapsible: true,
              collapsed: true,
              items: ssProfileDocs,
            },
          ]
        : []),
    ],
  },
  {
    type: 'category',
    label: 'アイテム',
    collapsible: true,
    collapsed: false,
    className: 'section sprite-head title_item',
    items: [
      {
        type: 'category',
        label: '武器',
        collapsible: true,
        collapsed: true,
        items: WEAPON_LABELS.filter(([k]) => allDocIds.has(`item/weapon/${k}`)).map(([k, v]) => ({
          type: 'doc',
          id: `item/weapon/${k}`,
          label: v,
        })),
      },
      {
        type: 'category',
        label: '防具',
        collapsible: true,
        collapsed: true,
        items: ARMOR_LABELS.filter(([k]) => allDocIds.has(`item/armor/${k}`)).map(([k, v]) => ({
          type: 'doc',
          id: `item/armor/${k}`,
          label: v,
        })),
      },
      {
        type: 'category',
        label: '素材',
        collapsible: true,
        collapsed: true,
        items: MATERIAL_LABELS.filter(([k]) => allDocIds.has(`item/material/${k}`)).map(([k, v]) => ({
          type: 'doc',
          id: `item/material/${k}`,
          label: v,
        })),
      },
      ...(allDocIds.has('item/useitem') ? [{ type: 'doc', id: 'item/useitem', label: '使用アイテム' }] : []),
    ],
  },
  {
    type: 'category',
    label: 'ワールドクエスト',
    collapsible: true,
    collapsed: false,
    className: 'section sprite-head title_worldQuest',
    items: [
      ...(allDocIds.has('quest/list') ? [{ type: 'doc', id: 'quest/list', label: '一覧で探す' }] : []),
      ...(allDocIds.has('quest/reward') ? [{ type: 'doc', id: 'quest/reward', label: '報酬から探す' }] : []),
    ],
  },
];

const hiddenGroups = [
  ['武器詳細', weaponDetailDocs],
  ['防具詳細', armorDetailDocs],
  ['素材詳細', materialDetailDocs],
  ['使用アイテム詳細', useitemDetailDocs],
  ['スクリーンショット詳細', ssDetailDocs],
];
for (const [label, items] of hiddenGroups) {
  if (items.length) {
    sidebar.push({
      type: 'category',
      label,
      collapsible: true,
      collapsed: true,
      className: 'hidden-sidebar-group',
      items,
    });
  }
}

fs.writeFileSync(path.join(root, 'sidebars.generated.json'), JSON.stringify({ news: sidebar }, null, 2) + '\n', 'utf8');
fs.mkdirSync(path.join(root, 'src', 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'src', 'data', 'dates.generated.json'), JSON.stringify(dates, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(root, 'src', 'data', 'frame.generated.json'), JSON.stringify(frames, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(root, 'src', 'data', 'search.generated.json'), JSON.stringify(searchItems, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(staticDir, 'search-index.json'), JSON.stringify(searchIndex), 'utf8');
if (!fs.existsSync(path.join(staticDir, 'search-index.en.json'))) {
  fs.writeFileSync(path.join(staticDir, 'search-index.en.json'), JSON.stringify(searchIndex), 'utf8');
}
itemsCatalog.sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name, 'ja'));
ssCatalog.sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(path.join(staticDir, 'items-catalog.json'), JSON.stringify(itemsCatalog), 'utf8');
fs.writeFileSync(path.join(staticDir, 'ss-catalog.json'), JSON.stringify(ssCatalog), 'utf8');
if (!fs.existsSync(path.join(staticDir, 'items-catalog.en.json'))) {
  fs.writeFileSync(path.join(staticDir, 'items-catalog.en.json'), JSON.stringify(itemsCatalog), 'utf8');
}
if (!fs.existsSync(path.join(staticDir, 'ss-catalog.en.json'))) {
  fs.writeFileSync(path.join(staticDir, 'ss-catalog.en.json'), JSON.stringify(ssCatalog), 'utf8');
}

console.log(
  `port: ${report.pages.length} pages ported (skipped ${skipped404.length} 404 stubs), ${copiedImg.size} images copied, ${report.missingImages.size} missing image refs, ${report.missingPages.size} uncaptured internal links`
);
