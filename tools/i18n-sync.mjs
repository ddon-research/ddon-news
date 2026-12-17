// Extracts all Japanese strings across docs/, sidebars, and frames into i18n/en/,
// pre-seeds from glossary + sibling repos, batches untranslated strings for translation,
// and applies translations back into Docusaurus en locale files.
// usage:
//   node tools/i18n-sync.mjs extract
//   node tools/i18n-sync.mjs apply
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const docsDir = path.join(root, 'docs');
const i18nEnDir = path.join(root, 'i18n', 'en');
const currentDocsDir = path.join(i18nEnDir, 'docusaurus-plugin-content-docs', 'current');
const currentJsonPath = path.join(i18nEnDir, 'docusaurus-plugin-content-docs', 'current.json');
const glossaryPath = path.join(i18nEnDir, 'glossary.tsv');
const translationsPath = path.join(i18nEnDir, 'translations.json');
const pendingDir = path.join(i18nEnDir, 'pending-batches');

const frameJaPath = path.join(root, 'src', 'data', 'frame.generated.json');
const frameEnPath = path.join(root, 'src', 'data', 'frame.en.generated.json');
const labelsEnPath = path.join(root, 'src', 'data', 'labels.en.generated.json');
const sidebarsPath = path.join(root, 'sidebars.generated.json');
const searchEnPath = path.join(root, 'static', 'search-index.en.json');

const SIBLING_TRANSLATIONS = [
  'D:/ddon-members/i18n/en/translations.json',
  'D:/ddon-shop/i18n/en/translations.json',
  'D:/ddon-manual/i18n/en/translations.json',
];
const MEMBERS_GLOSSARY = 'D:/ddon-members/i18n/en/glossary.tsv';

const HAS_JA = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u3005\uFF01-\uFF5E]/;
const TR_ATTRS = new Set(['alt', 'title', 'description', 'placeholder', 'aria-label']);

function trimPreserve(s) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  return { lead: m[1], core: m[2], trail: m[3] };
}

function formatJsxText(s) {
  const str = String(s);
  return /[{}`<>*_~\[\]]/.test(str) ? `{${JSON.stringify(str)}}` : str;
}

function walkFiles(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, out);
    else if (e.name.endsWith('.mdx')) out.push(p);
  }
  return out.sort();
}

function scanBalancedBraces(src, start) {
  let i = start + 1;
  let depth = 1;
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
    } else if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
    } else if (ch === '{') {
      depth++;
      i++;
    } else if (ch === '}') {
      depth--;
      i++;
    } else {
      i++;
    }
  }
  return i;
}

function processTag(tagSrc, onText, tr) {
  if (tagSrc.startsWith('</') || tagSrc.startsWith('<!--')) return tagSrc;
  let out = '';
  let i = 0;
  while (i < tagSrc.length && !/[\s/>]/.test(tagSrc[i])) {
    out += tagSrc[i++];
  }
  while (i < tagSrc.length) {
    const ch = tagSrc[i];
    if (/[\s/>]/.test(ch)) {
      out += ch;
      i++;
      continue;
    }
    if (ch === '{') {
      const end = scanBalancedBraces(tagSrc, i);
      out += tagSrc.slice(i, end);
      i = end;
      continue;
    }
    const nameStart = i;
    while (i < tagSrc.length && !/[\s=/>]/.test(tagSrc[i])) i++;
    const attrName = tagSrc.slice(nameStart, i);
    while (i < tagSrc.length && /\s/.test(tagSrc[i])) { out += tagSrc[i++]; }
    if (tagSrc[i] !== '=') {
      out += attrName;
      continue;
    }
    i++;
    while (i < tagSrc.length && /\s/.test(tagSrc[i])) i++;
    const vch = tagSrc[i];
    if (vch === '"' || vch === "'") {
      const q = vch;
      let j = i + 1;
      while (j < tagSrc.length) {
        if (tagSrc[j] === '\\') { j += 2; continue; }
        if (tagSrc[j] === q) break;
        j++;
      }
      const rawInner = tagSrc.slice(i + 1, j);
      let unescaped = rawInner;
      if (q === '"') {
        try { unescaped = JSON.parse('"' + rawInner.replace(/\r?\n/g, '\\n') + '"'); } catch {}
      } else {
        unescaped = rawInner.replace(/\\'/g, "'").replace(/\\\\/g, '\\');
      }
      if (TR_ATTRS.has(attrName.toLowerCase()) && HAS_JA.test(unescaped)) {
        const { lead, core, trail } = trimPreserve(unescaped);
        if (onText) onText(core);
        if (tr) {
          out += `${attrName}={${JSON.stringify(lead + tr(core) + trail)}}`;
        } else {
          out += `${attrName}=${q}${rawInner}${q}`;
        }
      } else {
        out += `${attrName}=${q}${rawInner}${q}`;
      }
      i = j + 1;
    } else if (vch === '{') {
      const end = scanBalancedBraces(tagSrc, i);
      const expr = tagSrc.slice(i, end);
      const mStr = /^\{\s*"((?:[^"\\]|\\.)*)"\s*\}$/.exec(expr);
      if (TR_ATTRS.has(attrName.toLowerCase()) && mStr) {
        let val = mStr[1];
        try { val = JSON.parse('"' + mStr[1] + '"'); } catch {}
        if (HAS_JA.test(val)) {
          const { lead, core, trail } = trimPreserve(val);
          if (onText) onText(core);
          out += `${attrName}=${tr ? `{${JSON.stringify(lead + tr(core) + trail)}}` : expr}`;
          i = end;
          continue;
        }
      }
      out += `${attrName}=${expr}`;
      i = end;
    } else {
      const valStart = i;
      while (i < tagSrc.length && !/[\s/>]/.test(tagSrc[i])) i++;
      out += `${attrName}=${tagSrc.slice(valStart, i)}`;
    }
  }
  return out;
}

function scanTagEnd(src, start) {
  if (src.startsWith('<!--', start)) {
    const end = src.indexOf('-->', start + 4);
    return end === -1 ? src.length : end + 3;
  }
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
    } else if (ch === '{') {
      i = scanBalancedBraces(src, i);
    } else if (ch === '>') {
      return i + 1;
    } else {
      i++;
    }
  }
  return src.length;
}

function processMdx(src, onText, tr) {
  let fm = '';
  let body = src;
  const fmMatch = /^(---\r?\n[\s\S]*?\r?\n---\r?\n)([\s\S]*)$/.exec(src);
  if (fmMatch) {
    fm = fmMatch[1];
    body = fmMatch[2];
    fm = fm.replace(/^title:\s*"((?:[^"\\]|\\.)*)"/m, (full, raw) => {
      let val = raw;
      try { val = JSON.parse('"' + raw + '"'); } catch {}
      if (!HAS_JA.test(val)) return full;
      const { lead, core, trail } = trimPreserve(val);
      if (onText) onText(core);
      return tr ? `title: ${JSON.stringify(lead + tr(core) + trail)}` : full;
    });
  }

  let out = '';
  let i = 0;
  let textStart = 0;
  const flushText = (end) => {
    if (end <= textStart) return;
    const raw = body.slice(textStart, end);
    if (HAS_JA.test(raw)) {
      const { lead, core, trail } = trimPreserve(raw);
      if (onText) onText(core);
      if (tr) {
        out += lead + formatJsxText(tr(core)) + trail;
      } else {
        out += raw;
      }
    } else {
      out += raw;
    }
  };

  while (i < body.length) {
    const ch = body[i];
    if (ch === '<') {
      flushText(i);
      const tagEnd = scanTagEnd(body, i);
      const tagSrc = body.slice(i, tagEnd);
      out += processTag(tagSrc, onText, tr);
      i = tagEnd;
      textStart = i;
    } else if (ch === '{') {
      flushText(i);
      const end = scanBalancedBraces(body, i);
      const expr = body.slice(i, end);
      if (!/^\{\s*\/\*/.test(expr)) {
        const mStr = /^\{\s*"((?:[^"\\]|\\.)*)"\s*\}$/.exec(expr);
        if (mStr) {
          let val = mStr[1];
          try { val = JSON.parse('"' + mStr[1] + '"'); } catch {}
          if (HAS_JA.test(val)) {
            const { lead, core, trail } = trimPreserve(val);
            if (onText) onText(core);
            out += tr ? `{${JSON.stringify(lead + tr(core) + trail)}}` : expr;
            i = end;
            textStart = i;
            continue;
          }
        }
      }
      out += expr;
      i = end;
      textStart = i;
    } else {
      i++;
    }
  }
  flushText(body.length);
  if (tr) {
    out = out
      .replace(/<\/span>\s*】/g, '</span> ]')
      .replace(/(\(\d+\))、\s*/g, '$1, ')
      .replace(
        /href="(https:\/\/ddon-research\.github\.io\/ddon-(?:members|manual|shop|starting|netcafe)\/)(?!en\/)([^"]*)"/g,
        'href="$1en/$2"'
      );
  }
  return fm + out;
}

function loadGlossary() {
  const map = new Map();
  for (const gp of [MEMBERS_GLOSSARY, glossaryPath]) {
    if (!fs.existsSync(gp)) continue;
    const lines = fs.readFileSync(gp, 'utf8').split(/\r?\n/).slice(1);
    for (const line of lines) {
      if (!line.trim()) continue;
      const [ja, en] = line.split('\t');
      if (ja && en && !map.has(ja.trim())) map.set(ja.trim(), en.trim());
    }
  }
  return map;
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      row.push(cur);
      cur = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else if (ch === '\n') {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.length || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

const CANON_GMD_PATHS = [
  'ui/00_message/common/area_list.gmd',
  'ui/00_message/common/stage_list.gmd',
  'ui/00_message/common/spot_name.gmd',
  'ui/00_message/common/item_name.gmd',
  'ui/00_message/common/job_name.gmd',
  'ui/00_message/master/',
  'ui/00_message/enemy/enemy_name.gmd',
  'ui/00_message/skill/',
];

function loadSiblingTranslations() {
  const map = new Map();
  // Authoritative D:\DDON-translation canonical proper-noun sources MUST take precedence over sibling translations.json!
  const gmdPath = 'D:/DDON-translation/English/gmd.csv';
  if (fs.existsSync(gmdPath)) {
    try {
      const rows = parseCsvRows(fs.readFileSync(gmdPath, 'utf8'));
      for (let r = 1; r < rows.length; r++) {
        const gmdFile = (rows[r][4] || '').replace(/\\/g, '/').trim();
        if (!CANON_GMD_PATHS.some((p) => gmdFile.startsWith(p))) continue;
        const ja = (rows[r][2] || '').replace(/\r?\n/g, ' ').trim();
        const en = (rows[r][3] || '').replace(/\r?\n/g, ' ').trim();
        if (
          ja && en && !HAS_JA.test(en) && ja !== en &&
          !/<[A-Z_ ]+>/.test(en) && !en.includes('Less common:') && !en.includes('|') &&
          en.length <= 100 && !map.has(ja)
        ) {
          map.set(ja, en);
        }
      }
    } catch {}
  }
  const skillsPath = 'D:/DDON-translation/Terms and references directory/Skills.csv';
  if (fs.existsSync(skillsPath)) {
    try {
      const rows = parseCsvRows(fs.readFileSync(skillsPath, 'utf8'));
      for (let r = 1; r < rows.length; r++) {
        const ja = (rows[r][1] || '').replace(/\r?\n/g, ' ').trim();
        const en = (rows[r][2] || '').replace(/\r?\n/g, ' ').trim();
        if (ja && en && !HAS_JA.test(en) && ja !== en && !map.has(ja)) {
          map.set(ja, en);
        }
      }
    } catch {}
  }
  for (const sp of SIBLING_TRANSLATIONS) {
    if (!fs.existsSync(sp)) continue;
    try {
      const obj = JSON.parse(fs.readFileSync(sp, 'utf8'));
      for (const [k, v] of Object.entries(obj)) {
        if (v && typeof v === 'string' && !map.has(k)) map.set(k, v);
      }
    } catch {}
  }
  return map;
}

function collectDataStrings(onText) {
  const frames = JSON.parse(fs.readFileSync(frameJaPath, 'utf8'));
  for (const f of Object.values(frames)) {
    if (f.sectionLabel && HAS_JA.test(f.sectionLabel)) onText(f.sectionLabel.trim());
    for (const c of f.crumbs || []) {
      if (c.label && HAS_JA.test(c.label)) onText(c.label.trim());
    }
  }

  const sidebars = JSON.parse(fs.readFileSync(sidebarsPath, 'utf8'));
  const walkSb = (x) => {
    if (!x) return;
    if (Array.isArray(x)) x.forEach(walkSb);
    else if (typeof x === 'object') {
      if (typeof x.label === 'string' && HAS_JA.test(x.label)) onText(x.label.trim());
      for (const v of Object.values(x)) walkSb(v);
    }
  };
  walkSb(sidebars);
}

const cmd = process.argv[2] || 'extract';
const existing = fs.existsSync(translationsPath)
  ? JSON.parse(fs.readFileSync(translationsPath, 'utf8'))
  : {};
const glossary = loadGlossary();
const siblingMap = loadSiblingTranslations();
const mdxFiles = walkFiles(docsDir);

if (cmd === 'extract') {
  const unique = new Set();
  const add = (s) => {
    const clean = String(s || '').trim();
    if (clean && HAS_JA.test(clean)) unique.add(clean);
  };
  collectDataStrings(add);
  for (const f of mdxFiles) {
    processMdx(fs.readFileSync(f, 'utf8'), add, null);
  }

  let preSeeded = 0;
  for (const s of unique) {
    if (!existing[s]) {
      const hit = glossary.get(s) || siblingMap.get(s);
      if (hit) {
        existing[s] = hit;
        preSeeded++;
      }
    }
  }
  fs.mkdirSync(i18nEnDir, { recursive: true });
  fs.writeFileSync(translationsPath, JSON.stringify(existing, null, 2) + '\n', 'utf8');

  const pending = [...unique].filter((s) => !existing[s]);
  if (fs.existsSync(pendingDir)) fs.rmSync(pendingDir, { recursive: true, force: true });
  fs.mkdirSync(pendingDir, { recursive: true });

  const batches = [];
  let cur = [];
  let curChars = 0;
  for (const s of pending) {
    if (cur.length > 0 && (cur.length >= 90 || curChars + s.length > 6500)) {
      batches.push(cur);
      cur = [];
      curChars = 0;
    }
    cur.push(s);
    curChars += s.length;
  }
  if (cur.length > 0) batches.push(cur);

  batches.forEach((b, idx) => {
    const obj = {};
    b.forEach((s, j) => { obj[`s${j}`] = s; });
    const name = `batch_${String(idx).padStart(4, '0')}.json`;
    fs.writeFileSync(path.join(pendingDir, name), JSON.stringify(obj, null, 2) + '\n', 'utf8');
  });

  const totalChars = pending.reduce((a, b) => a + b.length, 0);
  console.log(`extract: ${unique.size} unique strings across ${mdxFiles.length} mdx files`);
  console.log(`extract: already translated=${Object.keys(existing).length} (pre-seeded ${preSeeded} from glossary/siblings), pending=${pending.length} (${totalChars} chars) in ${batches.length} batches`);
} else if (cmd === 'apply') {
  const tr = (s) => {
    const clean = String(s || '').trim();
    return existing[clean] || glossary.get(clean) || siblingMap.get(clean) || s;
  };

  if (fs.existsSync(currentDocsDir)) fs.rmSync(currentDocsDir, { recursive: true, force: true });
  const searchEntries = [];

  for (const f of mdxFiles) {
    const rel = path.relative(docsDir, f).replace(/\\/g, '/');
    const docId = rel.replace(/\.mdx$/, '');
    const outPath = path.join(currentDocsDir, rel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const translated = processMdx(fs.readFileSync(f, 'utf8'), null, tr);
    fs.writeFileSync(outPath, translated, 'utf8');

    const titleM = /^title:\s*"((?:[^"\\]|\\.)*)"/m.exec(translated);
    let title = docId;
    if (titleM) {
      try { title = JSON.parse('"' + titleM[1] + '"'); } catch { title = titleM[1]; }
    }
    const bodyOnly = translated.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ');
    const plain = bodyOnly
      .replace(/\{\s*"((?:[^"\\]|\\.)*)"\s*\}/g, (_, r) => {
        try { return ' ' + JSON.parse('"' + r + '"') + ' '; } catch { return ' '; }
      })
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#123;|&#125;|&lt;|&gt;/g, (e) => ({ '&#123;': '{', '&#125;': '}', '&lt;': '<', '&gt;': '>' }[e] || e))
      .replace(/\s+/g, ' ')
      .trim();
    searchEntries.push({ id: docId, title, text: plain.slice(0, 6000) });
  }

  const sidebars = JSON.parse(fs.readFileSync(sidebarsPath, 'utf8'));
  const currentJson = {};
  const labelsEn = {};
  const walkSb = (x) => {
    if (!x) return;
    if (Array.isArray(x)) x.forEach(walkSb);
    else if (typeof x === 'object') {
      if (typeof x.label === 'string') {
        const translatedLabel = tr(x.label);
        const sbKey = x.key || x.label;
        if (x.type === 'category') currentJson[`sidebar.news.category.${sbKey}`] = { message: translatedLabel };
        else if (x.type === 'doc') currentJson[`sidebar.news.doc.${sbKey}`] = { message: translatedLabel };
        labelsEn[x.label] = translatedLabel;
      }
      for (const v of Object.values(x)) walkSb(v);
    }
  };
  walkSb(sidebars);
  fs.mkdirSync(path.dirname(currentJsonPath), { recursive: true });
  fs.writeFileSync(currentJsonPath, JSON.stringify(currentJson, null, 2) + '\n', 'utf8');
  fs.writeFileSync(labelsEnPath, JSON.stringify(labelsEn, null, 2) + '\n', 'utf8');

  const frames = JSON.parse(fs.readFileSync(frameJaPath, 'utf8'));
  const framesEn = {};
  for (const [k, f] of Object.entries(frames)) {
    framesEn[k] = {
      ...f,
      sectionLabel: f.sectionLabel ? tr(f.sectionLabel) : f.sectionLabel,
      crumbs: (f.crumbs || []).map((c) => ({ ...c, label: c.label ? tr(c.label) : c.label })),
    };
  }
  fs.writeFileSync(frameEnPath, JSON.stringify(framesEn, null, 2) + '\n', 'utf8');
  fs.writeFileSync(searchEnPath, JSON.stringify(searchEntries), 'utf8');

  const itemsCatalogPath = path.join(root, 'static', 'items-catalog.json');
  if (fs.existsSync(itemsCatalogPath)) {
    const itemsJa = JSON.parse(fs.readFileSync(itemsCatalogPath, 'utf8'));
    const itemsEn = itemsJa.map((it) => ({ ...it, name: tr(it.name) }));
    fs.writeFileSync(path.join(root, 'static', 'items-catalog.en.json'), JSON.stringify(itemsEn), 'utf8');
  }
  const ssCatalogPath = path.join(root, 'static', 'ss-catalog.json');
  if (fs.existsSync(ssCatalogPath)) {
    const ssJa = JSON.parse(fs.readFileSync(ssCatalogPath, 'utf8'));
    const ssEn = ssJa.map((it) => ({
      ...it,
      msg: it.msg ? tr(it.msg) : '',
      categories: (it.categories || []).map((c) => ({ ...c, label: c.label ? tr(c.label) : '' })),
    }));
    fs.writeFileSync(path.join(root, 'static', 'ss-catalog.en.json'), JSON.stringify(ssEn), 'utf8');
  }

  console.log(`apply: wrote ${mdxFiles.length} translated mdx files, current.json, frame.en.generated.json, labels.en.generated.json, search-index.en.json, items-catalog.en.json, ss-catalog.en.json`);
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
