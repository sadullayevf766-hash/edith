// Videodan tahlil uchun bir nechta kadr (rasm) ajratib olish — ffmpeg orqali.
import fs from 'node:fs';
import path from 'node:path';
import { ishgaTushir } from './jarayon.js';

/** Video davomiyligi bo'yicha kadr vaqtlarini tanlaydi (boshi va oxiridan biroz chetda). */
export function kadrVaqtlari(davomiylik, soni = 4) {
  if (!Number.isFinite(davomiylik) || davomiylik <= 0) return [0];
  if (davomiylik < 2) return [davomiylik / 2];
  const n = Math.max(1, Math.min(soni, Math.floor(davomiylik)));
  const vaqtlar = [];
  for (let i = 0; i < n; i++) vaqtlar.push(Number(((davomiylik * (i + 0.5)) / n).toFixed(2)));
  return vaqtlar;
}

export async function davomiylikOl(video, { tushir = ishgaTushir } = {}) {
  const r = await tushir('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', video], {
    vaqt: 60_000,
  });
  const d = parseFloat(r.stdout.trim());
  return Number.isFinite(d) ? d : null;
}

/** @returns {Promise<string[]>} kadr fayllari yo'llari */
export async function kadrlarAjrat(video, papka, { soni = 4, tushir = ishgaTushir } = {}) {
  fs.mkdirSync(papka, { recursive: true });
  const asos = path.basename(video, path.extname(video));
  const davom = await davomiylikOl(video, { tushir });
  const natija = [];
  for (const [i, t] of kadrVaqtlari(davom, soni).entries()) {
    const chiq = path.join(papka, `${asos}_kadr${i + 1}.jpg`);
    const r = await tushir(
      'ffmpeg',
      ['-loglevel', 'error', '-y', '-ss', String(t), '-i', video, '-frames:v', '1', '-vf', 'scale=720:-2', '-q:v', '4', chiq],
      { vaqt: 60_000 },
    );
    if (r.kod === 0 && fs.existsSync(chiq)) natija.push(chiq);
  }
  return natija;
}
