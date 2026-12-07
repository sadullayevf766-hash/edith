// Barcha .js/.mjs fayllarni `node --check` bilan tekshiradi (sintaksis xatosi bo'lsa — qizil).
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const papkalar = ['src', 'scripts', 'test'];
const fayllar = [];
const yur = (d) => {
  for (const n of readdirSync(d)) {
    const y = join(d, n);
    if (statSync(y).isDirectory()) yur(y);
    else if (/\.(m?js)$/.test(n)) fayllar.push(y);
  }
};
for (const p of papkalar) yur(p);
let xato = 0;
for (const f of fayllar) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) {
    xato++;
    console.error(`✗ ${f}\n${r.stderr}`);
  }
}
if (fayllar.length === 0) {
  console.error('sintaksis: tekshiriladigan fayl topilmadi — bu xato');
  process.exit(1);
}
console.log(`sintaksis: ${fayllar.length} fayl, ${xato} xato`);
process.exit(xato ? 1 : 0);
