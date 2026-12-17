// Fails when the built site names an absolute URL outside itself.
// usage: node tools/check-external.mjs <build dir> [<site prefix>]
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || 'build';
const SITE = [process.argv[3] || 'https://ddon-research.github.io/ddon-news'];
const ORIGIN = 'https://ddon-research.github.io';
const NOT_REQUESTS = [
  /^https?:\/\/www\.w3\.org\//,
  /^https:\/\/react\.dev\/errors\//,
  /^https:\/\/reactjs\.org\/docs\/error-decoder\.html/,
  /^https:\/\/webplatform\.github\.io\/docs\/$/,
  /^https:\/\/schema\.org$/,
  /^https:\/\/web\.archive\.org\/web\/(?:\d{14}|\*)\/https?:\/\/members\.dd-on\.jp(?::80)?\/lestanianews\//,
  /^https:\/\/web\.archive\.org\/web\/\*\/https:\/\/(?:twitter\.com\/DDO_official_JP|www\.facebook\.com\/ddo\.capcom)$/,
  /^https:\/\/ddon-research\.github\.io\/ddon-(?:members|manual|shop|starting|netcafe|media)(?:\/|$)/,
  /^https:\/\/docusaurus\.io\/docs\/docusaurus\.config\.js\/#baseUrl$/,
];

const URL_IN_HTML = /(?:href|src|srcset|action|content|poster|data)\s*=\s*["']([^"']*)["']/gi;
const URL_IN_CSS = /url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/gi;
const URL_LITERAL = /["'`]((?:https?:)?\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}[^"'`\s]*)["'`]/g;

const absolute = (u) => /^(?:https?:)?\/\//i.test(u.trim());
const inSite = (u) => u === ORIGIN || SITE.some((s) => u === s || u.startsWith(s + '/'));
const allowed = (u) => inSite(u) || NOT_REQUESTS.some((r) => r.test(u));

const found = [];
function check(file, url) {
  for (const part of url.split(',')) {
    const u = part.trim().split(/\s+/)[0];
    if (u && absolute(u) && !allowed(u)) found.push(`${path.relative(dir, file)}: ${u}`);
  }
}

function scan(p) {
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const f = path.join(p, e.name);
    if (e.isDirectory()) scan(f);
    else if (/\.html?$/i.test(e.name)) {
      const t = fs.readFileSync(f, 'utf8');
      for (const m of t.matchAll(URL_IN_HTML)) check(f, m[1]);
      for (const m of t.matchAll(URL_IN_CSS)) check(f, m[1] || m[2]);
      for (const s of t.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) for (const m of s[1].matchAll(URL_LITERAL)) check(f, m[1]);
    } else if (/\.css$/i.test(e.name)) {
      for (const m of fs.readFileSync(f, 'utf8').matchAll(URL_IN_CSS)) check(f, m[1] || m[2]);
    } else if (/\.(m?js|json|xml|txt)$/i.test(e.name)) {
      for (const m of fs.readFileSync(f, 'utf8').matchAll(URL_LITERAL)) check(f, m[1]);
    }
  }
}

if (!fs.existsSync(dir)) {
  console.error(`check-external: ${dir} does not exist`);
  process.exit(2);
}
scan(dir);
if (found.length) {
  console.error(`check-external: ${found.length} external URL(s):`);
  for (const f of [...new Set(found)].sort()) console.error('  ' + f);
  process.exit(1);
}
console.log(`check-external: ok (${dir}: no absolute URL outside ${SITE.join(', ')})`);
