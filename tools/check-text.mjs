// Checks that ported Lestania News MDX pages in build/ preserve all archived HTML text.
// usage: node tools/check-text.mjs [<build dir>]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const newsRoot = path.join(root, 'archive', 'lestanianews');
const buildDir = path.resolve(root, process.argv[2] || 'build');

const readMaybeGz = (p) => {
  const b = fs.readFileSync(p);
  return (b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b).toString('utf8');
};

const attr = (n, name) => n?.attrs?.find((a) => a.name === name)?.value;
const hasClass = (n, c) => (attr(n, 'class') || '').split(/\s+/).includes(c);
function* walk(n) {
  yield n;
  for (const c of n.childNodes || []) yield* walk(c);
}
const find = (n, pred) => {
  for (const x of walk(n)) if (pred(x)) return x;
  return null;
};

const norm = (s) => s.replace(/\s+/g, '');

function textFromNode(n) {
  if (!n) return '';
  if (n.nodeName === '#text') return n.value;
  if (n.nodeName === '#comment') return '';
  const tag = n.tagName;
  if (tag === 'script' || tag === 'style' || tag === 'noscript') return '';
  if (tag === 'div' && (hasClass(n, 'informationSNS') || attr(n, 'id') === 'js-supportTitle')) return '';
  if (hasClass(n, 'missing-img')) return '';
  return (n.childNodes || []).map(textFromNode).join('');
}

function walkHtml(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkHtml(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const files = walkHtml(newsRoot).map((p) => path.relative(newsRoot, p).replace(/\\/g, '/')).sort();
const failures = [];
let checked = 0;

for (const rel of files) {
  const rawHtml = readMaybeGz(path.join(newsRoot, rel));
  const titleText = (/<title>([\s\S]*?)<\/title>/i.exec(rawHtml)?.[1] || '').trim();
  if (rel === 'index.html' || !rawHtml.includes('id="MainClm"') || /お探しのページが存在しません/.test(titleText)) continue;

  const docId = rel === 'top/index.html' ? 'index' : rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
  const builtHtml = path.join(buildDir, docId + '.html');
  if (!fs.existsSync(builtHtml)) {
    failures.push(`${rel}: missing built file ${path.relative(root, builtHtml)}`);
    continue;
  }

  const archDoc = parse(rawHtml);
  const mainClm = find(archDoc, (x) => x.tagName === 'div' && attr(x, 'id') === 'MainClm');
  const mainBox = find(mainClm, (x) => x.tagName === 'div' && hasClass(x, '_parts_box'));
  const want = norm(textFromNode(mainBox || mainClm));
  if (!want) continue;

  const builtDoc = parse(fs.readFileSync(builtHtml, 'utf8'));
  const builtRoot = find(builtDoc, (x) => hasClass(x, 'contents'));
  const got = norm(textFromNode(builtRoot));
  checked++;
  if (want !== got && !got.includes(want)) {
    let i = 0;
    while (i < want.length && i < got.length && want[i] === got[i]) i++;
    failures.push(`${rel}: text mismatch at ${i} (want=${want.length}, got=${got.length}):\n  want: ${want.slice(Math.max(0, i - 15), i + 35)}\n  got : ${got.slice(Math.max(0, i - 15), i + 35)}`);
  }
}

if (failures.length) {
  console.error(`check-text: ${failures.length} failure(s):`);
  for (const f of failures.slice(0, 15)) console.error('  ' + f);
  process.exit(1);
}
console.log(`check-text: ok (${checked} archived pages preserve their text)`);
