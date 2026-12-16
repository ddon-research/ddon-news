// Extracts and recovers missing 64x64 item/equipment icons for ddon-news from the Season 3.4 PC client
// (`D:\DDON_03040008\nativePC` by default) using `ddon-client-explorer.exe`.
// Writes into `recovered/` and documents provenance in `recovered/SOURCES.md`. Never modifies `archive/`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')),
  '..',
);
const archRoot = path.join(root, 'archive');
const newsRoot = path.join(archRoot, 'lestanianews');
const recoveredRoot = path.join(root, 'recovered');

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : fallback;
}

const explorer = getArg(
  '--explorer',
  process.env.DDON_EXPLORER ||
    'D:\\ddon-client-explorer\\target\\release\\ddon-client-explorer.exe',
);
const clientDir = getArg(
  '--client',
  process.env.DDON_CLIENT_DIR || 'D:\\DDON_03040008\\nativePC',
);
const clientBuild = getArg('--client-build', '03040008');

function run(cmdArgs) {
  return execFileSync(explorer, cmdArgs, {
    encoding: 'utf8',
    env: { ...process.env, DDON_CLIENT_DIR: clientDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, out);
    else if (e.isFile()) out.push(p);
  }
  return out;
}

function collectMissingNewsItems() {
  const missing = new Map(); // filename -> { rel, itemName, alt, samplePage }
  const htmlFiles = walkFiles(newsRoot).filter((f) => f.endsWith('.html'));

  for (const fp of htmlFiles) {
    const html = fs.readFileSync(fp, 'utf8');
    const relPage = path.relative(newsRoot, fp).replace(/\\/g, '/');

    // Match `<img ... src="/common/img/item/item/<hash>.png" ...>` plus surrounding name/alt context.
    for (const m of html.matchAll(/<img\b([^>]*src="\/common\/img\/item\/item\/([0-9a-f]{32}\.png)"[^>]*)>/gi)) {
      const attrs = m[1];
      const fileName = m[2];
      const diskPath = path.join(archRoot, 'common', 'img', 'item', 'item', fileName);
      if (fs.existsSync(diskPath)) continue;

      const altMatch = /\balt="([^"]*)"/i.exec(attrs);
      const alt = altMatch ? altMatch[1].trim() : '';

      const after = html.slice(m.index + m[0].length, m.index + m[0].length + 280);
      const nameMatch =
        /<div\s+class="item_name"[^>]*>(?:<[^>]+>)*([^<]+)/i.exec(after) ||
        /^[^<]*<\/div>\s*([^<\n]+)/i.exec(after) ||
        /<a[^>]+>([^<]{2,40})<\/a>/i.exec(after);
      const pageTitleMatch = /<h2[^>]*>([^<]+)<\/h2>/i.exec(html);

      const candidateName = nameMatch
        ? nameMatch[1].trim()
        : pageTitleMatch && relPage.includes('/detail/')
          ? pageTitleMatch[1].trim()
          : '';

      if (!missing.has(fileName)) {
        missing.set(fileName, {
          fileName,
          rel: `common/img/item/item/${fileName}`,
          itemName: candidateName,
          alt,
          samplePage: relPage,
        });
      } else {
        const cur = missing.get(fileName);
        if (!cur.itemName && candidateName) cur.itemName = candidateName;
        if (!cur.alt || /^\d+$/.test(cur.alt)) {
          if (alt && !/^\d+$/.test(alt)) cur.alt = alt;
        }
      }
    }
  }
  return [...missing.values()].sort((a, b) => a.fileName.localeCompare(b.fileName));
}

function scanEquipTable(buf, msgCount, anchorNid, anchorIconNo, stride, label) {
  const pat = Buffer.alloc(4);
  pat.writeUInt32LE(anchorNid, 0);
  let seed = -1;
  let pos = 0;
  while ((pos = buf.indexOf(pat, pos)) !== -1) {
    if (
      pos + 12 <= buf.length &&
      buf.readUInt16LE(pos + 6) === anchorIconNo &&
      (buf.readUInt16LE(pos + 4) & 0xff00) === 0
    ) {
      seed = pos;
      break;
    }
    pos += 1;
  }
  if (seed < 0) {
    throw new Error(`Could not locate S3.4 ${label} table anchor (nid=${anchorNid}, icon=${anchorIconNo})`);
  }

  let start = seed;
  while (start - stride >= 0) {
    const nid = buf.readUInt32LE(start - stride);
    const flag = buf.readUInt16LE(start - stride + 4);
    const icon = buf.readUInt16LE(start - stride + 6);
    if (nid > 0 && nid < msgCount && icon < 10000 && (flag & 0xff00) === 0) start -= stride;
    else break;
  }
  let end = seed;
  while (end + stride + 12 <= buf.length) {
    const nid = buf.readUInt32LE(end + stride);
    const flag = buf.readUInt16LE(end + stride + 4);
    const icon = buf.readUInt16LE(end + stride + 6);
    if (nid > 0 && nid < msgCount && icon < 10000 && (flag & 0xff00) === 0) end += stride;
    else break;
  }

  const map = new Map();
  for (let p = start; p <= end; p += stride) {
    const nid = buf.readUInt32LE(p);
    const iconNo = buf.readUInt16LE(p + 6);
    if (!map.has(nid)) map.set(nid, iconNo);
  }
  return map;
}

// Finds material/consumable iiXXXXXX icon ID from S3.4 itemlist.ipa (v68) 29-byte item rows:
// record layout around `nid`: `[pos-4..pos-1] = hdr (e.g. 00 01 00 02 / 00 03 00 02)`, `[pos..pos+3] = nid`,
// `[pos+5..pos+6] = u16LE iconNo` (`ui/00_common/Item/ii{iconNo}.arc`).
function findMaterialIcon(ipaBuf, nids, msgCount) {
  for (const nid of nids) {
    const pat = Buffer.alloc(4);
    pat.writeUInt32LE(nid, 0);
    let pos = 0;
    while ((pos = ipaBuf.indexOf(pat, pos)) !== -1) {
      if (pos >= 4 && pos + 33 <= ipaBuf.length) {
        const hdrByte0 = ipaBuf[pos - 4];
        const hdrByte2 = ipaBuf[pos - 2];
        const hdrByte3 = ipaBuf[pos - 1];
        const nextNid = ipaBuf.readUInt32LE(pos + 29);
        const prevNid = pos >= 29 ? ipaBuf.readUInt32LE(pos - 29) : 0;
        const neighborValid =
          (nextNid > 0 && nextNid < msgCount && ipaBuf[pos + 29 - 1] <= 5) ||
          (prevNid > 0 && prevNid < msgCount && ipaBuf[pos - 1] <= 5);
        if (hdrByte0 === 0 && hdrByte2 === 0 && hdrByte3 <= 5 && neighborValid) {
          const iconNo = ipaBuf.readUInt16LE(pos + 5);
          if (iconNo > 0 && iconNo < 3000) return { nid, iconNo };
        }
      }
      pos += 1;
    }
  }
  return null;
}

function buildTexNameToArcMap() {
  const out = run(['find', 'icon_']);
  const map = new Map();
  for (const line of out.split(/\r?\n/)) {
    const m = /^(\S+\.arc)\t\S+\/([^/\s]+)\.tex\t/i.exec(line);
    if (m) map.set(m[2], m[1]);
  }
  return map;
}

function main() {
  if (!fs.existsSync(explorer)) throw new Error(`ddon-client-explorer not found: ${explorer}`);
  if (!fs.existsSync(clientDir)) throw new Error(`Client dir not found: ${clientDir}`);

  const missingItems = collectMissingNewsItems();
  console.log(`Missing item icons detected in archive/lestanianews: ${missingItems.length}`);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ddon-news-items-'));
  try {
    const guiDir = path.join(tmp, 'gui_cmn');
    const baseDir = path.join(tmp, 'base');
    const jsonDir = path.join(tmp, 'json');
    const texDir = path.join(tmp, 'tex');
    const pngDir = path.join(tmp, 'png');
    fs.mkdirSync(pngDir, { recursive: true });

    console.log('Extracting ui/gui_cmn.arc and base.arc...');
    run(['extract', '--client-build', clientBuild, path.join(clientDir, 'rom', 'ui', 'gui_cmn.arc'), guiDir]);
    run(['extract', '--client-build', clientBuild, path.join(clientDir, 'rom', 'base.arc'), baseDir]);

    const itemNameGmd = path.join(guiDir, 'gui_cmn', 'ui', '00_message', 'common', 'item_name.gmd');
    run(['export', '--to', 'json', '--out', jsonDir, itemNameGmd]);

    const gmdJson = JSON.parse(fs.readFileSync(path.join(jsonDir, 'item_name.gmd.json'), 'utf8'));
    const messages = gmdJson.data.class.gui_message.V10302.messages;
    const ipaBuf = fs.readFileSync(path.join(baseDir, 'base', 'etc', 'itemlist.ipa'));

    const exactIds = new Map();
    messages.forEach((msg, idx) => {
      if (!exactIds.has(msg)) exactIds.set(msg, []);
      exactIds.get(msg).push(idx);
    });

    const wpnMap = scanEquipTable(ipaBuf, messages.length, 6850, 826, 22, 'weapons');
    const armMap = scanEquipTable(ipaBuf, messages.length, 20893, 1967, 19, 'armors');
    const equipIconMap = new Map([...wpnMap, ...armMap]);
    const texNameMap = buildTexNameToArcMap();

    const matched = [];
    const unresolved = [];

    for (const item of missingItems) {
      let iconNo = null;
      let arcRel = null;
      let how = '';

      if (item.alt && texNameMap.has(item.alt)) {
        arcRel = texNameMap.get(item.alt);
        how = `direct texture match (\`${item.alt}\`)`;
      } else {
        const nids = exactIds.get(item.itemName) || [];
        const eqNid = nids.find((n) => equipIconMap.has(n));
        if (eqNid !== undefined) {
          iconNo = equipIconMap.get(eqNid);
          arcRel = `ui/00_common/Item/ii${String(iconNo).padStart(6, '0')}.arc`;
          how = `equip table (` + `nid=${eqNid} -> ii${String(iconNo).padStart(6, '0')})`;
        } else {
          const mat = findMaterialIcon(ipaBuf, nids, messages.length);
          if (mat) {
            iconNo = mat.iconNo;
            arcRel = `ui/00_common/Item/ii${String(iconNo).padStart(6, '0')}.arc`;
            how = `itemlist 29B row (nid=${mat.nid}, u16[+5]=${iconNo} -> ii${String(iconNo).padStart(6, '0')})`;
          }
        }
      }

      if (!arcRel) {
        unresolved.push(item);
        continue;
      }

      const arcDisk = path.join(clientDir, 'rom', ...arcRel.split('/'));
      if (!fs.existsSync(arcDisk)) {
        unresolved.push(item);
        continue;
      }

      const subOut = path.join(texDir, item.fileName.replace(/\.png$/, ''));
      run(['extract', '--client-build', clientBuild, arcDisk, subOut]);
      const texFile = walkFiles(subOut).find((f) => f.endsWith('.tex'));
      if (!texFile) {
        unresolved.push(item);
        continue;
      }
      run(['texture', '--to', 'png', '--out', pngDir, texFile]);
      const srcPng = path.join(pngDir, `${path.basename(texFile, '.tex')}.png`);
      const dstPng = path.join(recoveredRoot, item.rel);
      fs.mkdirSync(path.dirname(dstPng), { recursive: true });
      fs.copyFileSync(srcPng, dstPng);
      matched.push({
        ...item,
        texBase: path.basename(texFile, '.tex'),
        arcRel,
        how,
      });
    }

    const lines = [
      '# Recovered Assets Provenance (`ddon-news`)',
      '',
      'All assets below were extracted from the official Season 3.4 PC game client',
      `(\`${clientDir}\`, build \`${clientBuild}\`) via \`ddon-client-explorer.exe\`.`,
      'Generated by `tools/extract-client-items.mjs`; `archive/` is left untouched.',
      '',
      `## Recovered Item & Equipment Icons (${matched.length}/${missingItems.length})`,
      '',
      '| Recovered File | Item Name | Client Archive & Texture | Resolution Method |',
      '|---|---|---|---|',
    ];
    for (const m of matched) {
      lines.push(
        `| \`${m.rel}\` | ${m.itemName || '(unknown)'} | \`${m.arcRel}\` -> \`${m.texBase}.tex\` | ${m.how} |`,
      );
    }
    if (unresolved.length) {
      lines.push('', `## Unresolved (${unresolved.length})`, '');
      for (const u of unresolved) {
        lines.push(`- \`${u.rel}\` (${u.itemName || u.alt || u.samplePage})`);
      }
    }
    lines.push('');

    fs.mkdirSync(recoveredRoot, { recursive: true });
    fs.writeFileSync(path.join(recoveredRoot, 'SOURCES.md'), lines.join('\n'), 'utf8');

    console.log(`Recovered ${matched.length}/${missingItems.length} item icons into recovered/`);
    if (unresolved.length) {
      console.log('Unresolved:', unresolved.map((u) => `${u.fileName} (${u.itemName})`));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main();
