// Instagram postini (rasm, video, karusel, reels, story) gallery-dl orqali yuklab olish.
import fs from 'node:fs';
import path from 'node:path';
import { ishgaTushir } from './jarayon.js';

const RASM = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic']);
const VIDEO = new Set(['.mp4', '.mov', '.webm', '.m4v']);

export class YuklashXatosi extends Error {
  constructor(sabab, xabar, tafsilot = '') {
    super(xabar);
    this.sabab = sabab;
    this.tafsilot = tafsilot;
  }
}

/** gallery-dl stderr matnidan foydalanuvchiga tushunarli sabab chiqaradi. */
export function xatoniTarjima(stderr, cookiesBor) {
  const s = stderr || '';
  if (/login|log in|401|redirect|authenticat|challenge|checkpoint/i.test(s)) {
    return new YuklashXatosi(
      'kirish',
      cookiesBor
        ? 'Instagram kirishni rad etdi — cookie fayli eskirgan bo\'lishi mumkin, yangisini qo\'ying.'
        : 'Instagram kirishni talab qilyapti — INSTAGRAM_COOKIES fayli kerak.',
      s,
    );
  }
  // Instagram mavjud bo'lmagan post uchun ham, qulflangan (checkpoint) hisob uchun ham "400 Bad Request" beradi
  // (Yukla Bot o'lchovi, 2026-11-04 va 2026-11-20)
  if (/400 Bad Request/i.test(s) && cookiesBor) {
    return new YuklashXatosi(
      'topilmadi',
      'Post topilmadi yoki Instagram hisobi qulflangan (checkpoint). Instagram ilovasida cookie egasi hisobga kirib tekshiring.',
      s,
    );
  }
  if (/NotFound|not be found|404|does not exist/i.test(s)) {
    return new YuklashXatosi(
      'topilmadi',
      cookiesBor
        ? 'Post topilmadi: o\'chirilgan yoki yopiq hisob bo\'lishi mumkin.'
        : 'Post topilmadi. Instagram kirishsiz so\'rovlarni bloklaydi — INSTAGRAM_COOKIES fayli kerak.',
      s,
    );
  }
  if (/429|rate.?limit|too many/i.test(s)) {
    return new YuklashXatosi('cheklov', 'Instagram vaqtincha cheklov qo\'ydi (juda ko\'p so\'rov). Bir oz kutib qayta urining.', s);
  }
  return new YuklashXatosi('nomalum', 'Yuklab bo\'lmadi.', s);
}

/** Papkadagi media fayllar va ularning metadata (.json) larini o'qiydi. */
export function natijaniOqi(papka) {
  const nomlar = fs.readdirSync(papka).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const fayllar = [];
  let meta = null;
  for (const nom of nomlar) {
    const ext = path.extname(nom).toLowerCase();
    if (!RASM.has(ext) && !VIDEO.has(ext)) continue;
    if (/\.(muqova\.jpg|h264\.mp4)$/i.test(nom)) continue; // video.js yasagan yordamchi fayllar — post mediasi emas
    const yol = path.join(papka, nom);
    const metaYol = yol + '.json';
    let m = null;
    if (fs.existsSync(metaYol)) {
      try {
        m = JSON.parse(fs.readFileSync(metaYol, 'utf8'));
      } catch {
        m = null;
      }
    }
    if (!meta && m) meta = m;
    fayllar.push({ yol, tur: VIDEO.has(ext) ? 'video' : 'rasm', hajm: fs.statSync(yol).size });
  }
  return { fayllar, meta };
}

/** Metadata ichidan kerakli maydonlarni oladi (gallery-dl instagram maydonlari). */
export function metaQisqa(meta, havola) {
  const m = meta || {};
  const username = m.username || m.owner?.username || null;
  return {
    muallif: username,
    muallifIsmi: m.fullname || m.full_name || null,
    matn: m.description || m.caption || '',
    havola: m.post_url || havola,
    sana: m.date || m.post_date || null,
    teglar: Array.isArray(m.tags) ? m.tags : [],
    joy: m.location_slug || m.location?.name || null,
  };
}

/**
 * @param {string} havola Instagram havolasi (tozalangan)
 * @param {{python: string, cookies: string|null, papka: string, vaqt?: number, tushir?: typeof ishgaTushir}} o
 */
export async function yukla(havola, { python, cookies, papka, vaqt = 300_000, tushir = ishgaTushir }) {
  fs.mkdirSync(papka, { recursive: true });
  const cookiesBor = Boolean(cookies && fs.existsSync(cookies));
  const arg = ['-m', 'gallery_dl', '--write-metadata', '-D', papka, '-f', '{num:>02}_{media_id}.{extension}'];
  if (cookiesBor) arg.push('--cookies', cookies);
  arg.push(havola);
  const r = await tushir(python, arg, { vaqt, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  if (r.vaqtTugadi) throw new YuklashXatosi('vaqt', 'Yuklash juda uzoq cho\'zildi, to\'xtatildi.', r.stderr);
  if (/No module named gallery_dl/i.test(r.stderr)) {
    throw new YuklashXatosi('dastur', 'gallery-dl o\'rnatilmagan (pip install gallery-dl).', r.stderr);
  }
  const { fayllar, meta } = natijaniOqi(papka);
  if (!fayllar.length) throw xatoniTarjima(r.stderr + '\n' + r.stdout, cookiesBor);
  return { fayllar, ...metaQisqa(meta, havola) };
}
