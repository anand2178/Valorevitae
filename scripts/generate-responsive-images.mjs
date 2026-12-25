import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const HD_DIR = path.join(ROOT, 'public/assets/hd');
const RESP_DIR = path.join(ROOT, 'public/assets/resp');

const HERO_FILES = new Set([
  'hd_hero_slide_1.webp',
  'hd_hero_slide_2.webp',
  'hd_hero_slide_3.webp',
  'hd_hero_slide_4.webp',
]);

function collectReferencedHdFiles() {
  const refs = new Set();
  const scanDirs = [path.join(ROOT, 'src'), path.join(ROOT, 'scripts')];
  const regex = /\/assets\/hd\/([A-Za-z0-9._-]+\.webp)/g;

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|js|mjs|html|css)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        let m;
        while ((m = regex.exec(text)) !== null) {
          refs.add(m[1]);
        }
      }
    }
  };

  for (const d of scanDirs) {
    if (fs.existsSync(d)) walk(d);
  }
  const indexPath = path.join(ROOT, 'index.html');
  if (fs.existsSync(indexPath)) {
    const text = fs.readFileSync(indexPath, 'utf8');
    let m;
    while ((m = regex.exec(text)) !== null) {
      refs.add(m[1]);
    }
  }
  return Array.from(refs).sort();
}

function main() {
  fs.mkdirSync(RESP_DIR, { recursive: true });
  const files = collectReferencedHdFiles();
  let generated = 0;
  let totalOrigBytes = 0;
  let totalRespBytes = 0;

  for (const file of files) {
    const src = path.join(HD_DIR, file);
    if (!fs.existsSync(src)) continue;
    const base = file.replace(/\.webp$/i, '');
    const origSize = fs.statSync(src).size;
    totalOrigBytes += origSize;

    const specs = HERO_FILES.has(file)
      ? [
          { width: 640, quality: 72 },
          { width: 1024, quality: 76 },
          { width: 1376, quality: 78 },
        ]
      : [
          { width: 480, quality: 75 },
          { width: 880, quality: 78 },
        ];

    for (const { width, quality } of specs) {
      const out = path.join(RESP_DIR, `${base}-${width}.webp`);
      execFileSync(
        'convert',
        [
          src,
          '-strip',
          '-resize',
          `${width}x>`,
          '-quality',
          String(quality),
          '-define',
          'webp:method=4',
          out,
        ],
        { stdio: 'pipe' }
      );
      totalRespBytes += fs.statSync(out).size;
      generated += 1;
    }
  }

  console.log(
    `Generated ${generated} responsive WebP variants from ${files.length} HD images ` +
      `(source total: ${(totalOrigBytes / 1024 / 1024).toFixed(2)} MB -> ` +
      `resp total: ${(totalRespBytes / 1024 / 1024).toFixed(2)} MB).`
  );
}

main();
