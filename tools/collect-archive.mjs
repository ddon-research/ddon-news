// Copies the Wayback captures needed for Lestania News (members.dd-on.jp/lestanianews/*
// and img.dd-on.jp/ss/*) from D:\ddon-web-archive\site\ into D:\ddon-news\archive\.
// Preserves byte-exact captures and writes a filtered archive/SOURCES.tsv.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const MEMBERS_SRC = process.env.DDON_MEMBERS_ARCHIVE_SRC || 'D:\\ddon-web-archive\\site\\members.dd-on.jp';
const IMG_SRC = process.env.DDON_IMG_ARCHIVE_SRC || 'D:\\ddon-web-archive\\site\\img.dd-on.jp';
const DST = path.join(ROOT, 'archive');

function readMaybeGz(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
    return zlib.gunzipSync(buf).toString('utf8');
  }
  return buf.toString('utf8');
}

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

const parseSourcesTsv = (tsvPath) => {
  const map = new Map();
  if (!fs.existsSync(tsvPath)) return map;
  for (const line of fs.readFileSync(tsvPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('path\t')) continue;
    const cols = line.split('\t');
    if (cols.length >= 4) {
      map.set(cols[0].replace(/\\/g, '/'), { url: cols[1], ts: cols[2], status: cols[3] });
    }
  }
  return map;
};

const memberSources = parseSourcesTsv(path.join(MEMBERS_SRC, 'SOURCES.tsv'));
const imgSources = parseSourcesTsv(path.join(IMG_SRC, 'SOURCES.tsv'));

const filesToCopy = new Map(); // dstRel -> { srcAbs, meta }
const addFile = (srcAbs, dstRel, meta = null) => {
  if (!fs.existsSync(srcAbs) || !fs.statSync(srcAbs).isFile()) return false;
  if (!filesToCopy.has(dstRel)) filesToCopy.set(dstRel, { srcAbs, meta });
  return true;
};

const addDirMembers = (relDir) => {
  for (const f of walkFiles(path.join(MEMBERS_SRC, relDir))) {
    const rel = path.relative(MEMBERS_SRC, f).replace(/\\/g, '/');
    addFile(f, rel, memberSources.get(rel) || null);
  }
};

// 1. lestanianews/** + common/** + favicon.ico
addFile(path.join(MEMBERS_SRC, 'favicon.ico'), 'favicon.ico', memberSources.get('favicon.ico') || null);
addDirMembers('lestanianews');
for (const d of ['common/css', 'common/img/bg', 'common/img/parts', 'common/img/icon']) {
  addDirMembers(d);
}

// Recover any soft-404 lestanianews HTML from _versions/lestanianews if non-404 version exists
const verNewsRoot = path.join(MEMBERS_SRC, '_versions/lestanianews');
if (fs.existsSync(verNewsRoot)) {
  const candidates = new Map();
  for (const f of walkFiles(verNewsRoot)) {
    const bn = path.basename(f);
    if (!bn.startsWith('index.html@')) continue;
    const ts = bn.split('@')[1];
    const relDir = path.relative(verNewsRoot, path.dirname(f)).replace(/\\/g, '/');
    const dstRel = `lestanianews/${relDir}/index.html`;
    const cur = filesToCopy.get(dstRel);
    if (cur) {
      const curTxt = readMaybeGz(cur.srcAbs);
      if (curTxt.includes('id="MainClm"') && !curTxt.includes('お探しのページが存在しません')) continue;
    }
    const candTxt = readMaybeGz(f);
    if (!candTxt.includes('id="MainClm"') || candTxt.includes('お探しのページが存在しません')) continue;
    if (!candidates.has(dstRel)) candidates.set(dstRel, []);
    candidates.get(dstRel).push({ ts, abs: f, rel: path.relative(MEMBERS_SRC, f).replace(/\\/g, '/') });
  }
  for (const [dstRel, list] of candidates) {
    list.sort((a, b) => b.ts.localeCompare(a.ts));
    const best = list[0];
    filesToCopy.set(dstRel, { srcAbs: best.abs, meta: memberSources.get(best.rel) || { url: `https://web.archive.org/web/${best.ts}/https://members.dd-on.jp/${dstRel.replace(/\/index\.html$/, '')}`, ts: best.ts, status: 'ok' } });
    console.log('recovered from _versions:', dstRel);
  }
}

// 2. Scan queued text files (HTML/CSS) for referenced /common/img/* and https://img.dd-on.jp/ss/*
const referencedLocal = new Set();
const referencedSs = new Set();
for (const [dstRel, { srcAbs }] of filesToCopy) {
  if (!/\.(html?|css)$/i.test(dstRel)) continue;
  const txt = readMaybeGz(srcAbs);
  for (const m of txt.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    const raw = (m[1] || m[2] || '').split('?')[0].split('#')[0].trim();
    if (!raw || raw.startsWith('data:') || raw.startsWith('javascript:')) continue;
    if (/^https?:\/\/img\.dd-on\.jp\/(ss\/.+)$/i.test(raw)) {
      referencedSs.add(RegExp.$1);
    } else if (/^https?:\/\/members\.dd-on\.jp(\/(?:common|lestanianews)\/.+)$/i.test(raw)) {
      referencedLocal.add(RegExp.$1.slice(1));
    } else if (/^\/(common|lestanianews)\//.test(raw)) {
      referencedLocal.add(raw.slice(1));
    } else if (!/^(?:https?:)?\/\//i.test(raw) && /\.(png|jpg|jpeg|gif|svg|css)$/i.test(raw)) {
      const baseDir = path.posix.dirname(dstRel);
      const resolved = path.posix.normalize(path.posix.join(baseDir, raw));
      if (!resolved.startsWith('..')) referencedLocal.add(resolved);
    }
  }
}

for (const rel of referencedLocal) {
  addFile(path.join(MEMBERS_SRC, rel), rel, memberSources.get(rel) || null);
}

// Copy all ss/* captures from img.dd-on.jp (including referenced ones)
for (const f of walkFiles(path.join(IMG_SRC, 'ss'))) {
  const rel = path.relative(IMG_SRC, f).replace(/\\/g, '/');
  addFile(f, `img_host/${rel}`, imgSources.get(rel) || null);
}

if (fs.existsSync(DST)) fs.rmSync(DST, { recursive: true, force: true });
const tsvLines = ['path\tsnapshot_url\ttimestamp\tstatus'];
for (const [dstRel, { srcAbs, meta }] of [...filesToCopy.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const dstAbs = path.join(DST, dstRel);
  fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
  fs.copyFileSync(srcAbs, dstAbs);
  if (meta && meta.url) {
    tsvLines.push(`${dstRel}\t${meta.url}\t${meta.ts || ''}\t${meta.status || 'ok'}`);
  }
}
fs.writeFileSync(path.join(DST, 'SOURCES.tsv'), tsvLines.join('\n') + '\n', 'utf8');
console.log(`collect-archive: copied ${filesToCopy.size} files to archive/ (${tsvLines.length - 1} SOURCES.tsv entries, ${referencedSs.size} ss image refs)`);
