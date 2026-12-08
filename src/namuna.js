// Repo namunalari (rasm, GIF, video) — skill nima qila olishini ko'rsatish uchun.
// URL ni Claude repo matnidan topadi — u BEGONA va ishonchsiz. Shuning uchun yuklashni faqat bot kodi qiladi va:
//  - faqat https, standart port, login/parolsiz, IP-manzilsiz, ichki tarmoqqa emas (DNS javobi ham tekshiriladi);
//  - har yo'naltirish (redirect) qaytadan tekshiriladi, ko'pi bilan 4 ta;
//  - kontent turi rasm/video, fayl boshi (magic bytes) rasm/GIF/video bo'lishi shart, hajm ≤ 20 MB, vaqt chegarasi;
//  - fayl faqat saqlanadi va Telegram'ga yuboriladi — hech qachon ochilmaydi/ishga tushirilmaydi
//    (GIF va video faqat ffmpeg bilan H.264 ga o'giriladi — xuddi Instagram videolaridek).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import dns from 'node:dns';
import https from 'node:https';

export const NAMUNA_CHEGARASI = 4;
export const MAKS_HAJM = 20 * 1024 * 1024;
export const MIN_HAJM = 1024; // nishon (badge) va 1×1 piksel kabi bo'sh rasmlar emas
export const RASM_MAKS = 10 * 1024 * 1024; // Telegram sendPhoto chegarasi
export const YUKLASH_VAQTI = 30_000;
export const MAKS_YONALISH = 4;
export const NAMUNA_TURLARI = ['rasm', 'gif', 'video', 'sayt'];

// Yuklab bo'lmaydigan (sahifa) video xizmatlari — tugma bo'ladi
const SAHIFA_XOSTLAR = /(^|\.)(youtube\.com|youtu\.be|x\.com|twitter\.com|vimeo\.com|loom\.com|instagram\.com|tiktok\.com)$/i;

// Ichki va maxsus manzillar (SSRF: begona URL orqali serverning o'z tarmog'iga so'rov yubortirmaslik)
const TAQIQ = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) TAQIQ.addSubnet(a, n, 'ipv4');
for (const [a, n] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2001:db8::', 32]]) TAQIQ.addSubnet(a, n, 'ipv6');

/** IP ichki/maxsus tarmoqdami (IPv4-mapped IPv6 ham). Noto'g'ri manzil — taqiqlangan deb olinadi. */
export function ichkiIpmi(ip) {
  // IPv4-mapped IPv6 (::ffff:127.0.0.1, ::ffff:7f00:1) — BlockList o'zi IPv4 qoidalari bilan tekshiradi (o'lchangan)
  const s = String(ip || '');
  const tur = net.isIP(s);
  if (tur === 4) return TAQIQ.check(s, 'ipv4');
  if (tur === 6) return TAQIQ.check(s, 'ipv6');
  return true;
}

/** Manzil yuklashga yaroqlimi: https, 443, login yo'q, IP emas, localhost/ichki nom emas. Yaroqli bo'lsa — toza href. */
export function xavfsizManzil(url) {
  let u;
  try {
    u = new URL(String(url || '').trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
  const xost = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!xost.includes('.') || net.isIP(xost.replace(/^\[|\]$/g, '')) || /(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(xost)) return null;
  if (u.href.length > 1000) return null;
  return u.href;
}

export const sahifaXostimi = (url) => {
  try {
    return SAHIFA_XOSTLAR.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

/** DNS javobidagi har manzil tashqi bo'lishi shart (https.request uchun `lookup`). */
export function xavfsizLookup(xost, opts, cb) {
  if (typeof opts === 'function') [cb, opts] = [opts, {}];
  dns.lookup(xost, { ...opts, all: true }, (err, manzillar) => {
    if (err) return cb(err);
    const yomon = manzillar.find((m) => ichkiIpmi(m.address));
    if (yomon || !manzillar.length) return cb(Object.assign(new Error(`ichki manzil: ${xost}`), { code: 'EICHKI' }));
    if (opts.all) return cb(null, manzillar);
    cb(null, manzillar[0].address, manzillar[0].family);
  });
}

/** Haqiqiy so'rov: Node https, xavfsiz DNS, yo'naltirishga o'zi ergashmaydi. fetch'ga o'xshash javob qaytaradi. */
export function httpsOl(url, { signal } = {}) {
  return new Promise((resolve, reject) => {
    const so = https.get(url, { lookup: xavfsizLookup, signal, headers: { 'user-agent': 'Edith-bot', accept: 'image/*,video/*' } }, (res) =>
      resolve({ status: res.statusCode, headers: { get: (n) => res.headers[String(n).toLowerCase()] ?? null }, body: res }),
    );
    so.on('error', reject);
  });
}

export class NamunaXatosi extends Error {
  constructor(sabab, xabar) {
    super(xabar);
    this.sabab = sabab;
  }
}

/** Fayl boshidan turini aniqlaydi (kontent turi sarlavhasiga ishonilmaydi). */
export function faylTuri(b) {
  if (b.length >= 8 && b.readUInt32BE(0) === 0x89504e47) return { tur: 'rasm', ext: '.png' };
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { tur: 'rasm', ext: '.jpg' };
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { tur: 'rasm', ext: '.webp' };
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.toString('latin1', 0, 6))) return { tur: 'gif', ext: '.gif' };
  // ftyp — MP4/MOV; lekin HEIC/AVIF rasmlari ham ftyp bilan boshlanadi (Telegram ularni o'ynatmaydi)
  if (b.length >= 12 && b.toString('latin1', 4, 8) === 'ftyp') return /^(avi[fs]|hei[cx]|mif1|msf1)$/.test(b.toString('latin1', 8, 12)) ? null : { tur: 'video', ext: '.mp4' };
  if (b.length >= 4 && b.readUInt32BE(0) === 0x1a45dfa3) return { tur: 'video', ext: '.webm' };
  return null;
}

const ruxsatTur = (ct) => !ct || (/^(image|video)\//i.test(ct) && !/svg/i.test(ct)) ||/^(application|binary)\/octet-stream/i.test(ct);

/**
 * Bitta namunani yuklaydi. @returns {Promise<{yol, tur: 'rasm'|'gif'|'video', hajm, url}>}
 * @param {{olish?: Function, maksHajm?: number, vaqt?: number}} o — `olish` sinovda soxta fetch bilan almashtiriladi
 */
export async function namunaYukla(url, faylYol, { olish = httpsOl, maksHajm = MAKS_HAJM, vaqt = YUKLASH_VAQTI } = {}) {
  const tm = new AbortController();
  const taymer = setTimeout(() => tm.abort(), vaqt);
  try {
    let joriy = url;
    for (let i = 0; ; i++) {
      const toza = xavfsizManzil(joriy);
      if (!toza) throw new NamunaXatosi('manzil', `xavfsiz manzil emas: ${String(joriy).slice(0, 100)}`);
      let r;
      try {
        r = await olish(toza, { signal: tm.signal });
      } catch (e) {
        throw new NamunaXatosi(tm.signal.aborted ? 'vaqt' : 'tarmoq', tm.signal.aborted ? 'vaqt tugadi' : e.message);
      }
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        r.body?.destroy?.();
        if (i >= MAKS_YONALISH) throw new NamunaXatosi('yonalish', 'yo\'naltirish juda ko\'p');
        joriy = new URL(r.headers.get('location'), toza).href;
        continue;
      }
      if (r.status !== 200) throw new NamunaXatosi('holat', `HTTP ${r.status}`);
      const ct = String(r.headers.get('content-type') || '');
      if (!ruxsatTur(ct)) throw new NamunaXatosi('tur', `rasm/video emas: ${ct.slice(0, 50)}`);
      const uzunlik = Number(r.headers.get('content-length'));
      if (uzunlik > maksHajm) throw new NamunaXatosi('hajm', `juda katta: ${Math.round(uzunlik / 1048576)} MB`);
      const bolaklar = [];
      let hajm = 0;
      try {
        for await (const b of r.body) {
          hajm += b.length;
          if (hajm > maksHajm) {
            tm.abort();
            throw new NamunaXatosi('hajm', `${Math.round(maksHajm / 1048576)} MB dan katta`);
          }
          bolaklar.push(Buffer.from(b));
        }
      } catch (e) {
        if (e instanceof NamunaXatosi) throw e;
        throw new NamunaXatosi(tm.signal.aborted ? 'vaqt' : 'tarmoq', tm.signal.aborted ? 'vaqt tugadi' : e.message);
      }
      const buf = Buffer.concat(bolaklar);
      if (buf.length < MIN_HAJM) throw new NamunaXatosi('kichik', 'fayl juda kichik');
      const t = faylTuri(buf);
      if (!t) throw new NamunaXatosi('tur', 'fayl rasm, GIF yoki video emas');
      if (t.tur === 'rasm' && buf.length > RASM_MAKS) throw new NamunaXatosi('hajm', 'rasm 10 MB dan katta');
      const yol = faylYol + t.ext;
      fs.mkdirSync(path.dirname(yol), { recursive: true });
      fs.writeFileSync(yol, buf);
      return { yol, tur: t.tur, hajm: buf.length, url: toza };
    } // for
  } finally {
    clearTimeout(taymer);
  }
}

/**
 * Claude topgan namunalarni ikkiga ajratadi: yuklanadigan media va tugma bo'ladigan sahifalar.
 * Yuklanganlari Telegram uchun tayyorlanadi (GIF/video → H.264). Bittasi yiqilsa — qolganlari davom etadi.
 * @returns {Promise<{media: Array<{yol, tur: 'rasm'|'video', izoh, url, eni?, boyi?, davom?, muqova?}>, tugmalar: Array<{izoh, url}>, xatolar: string[]}>}
 */
export async function namunalarniTayyorla(namunalar, papka, { olish, videoTayyorla, vaqt } = {}) {
  const media = [];
  const tugmalar = [];
  const xatolar = [];
  for (const [i, n] of (namunalar || []).slice(0, NAMUNA_CHEGARASI).entries()) {
    if (n.tur === 'sayt') {
      tugmalar.push({ izoh: n.izoh, url: n.url });
      continue;
    }
    try {
      const f = await namunaYukla(n.url, path.join(papka, `namuna-${i + 1}`), { olish, vaqt });
      if (f.tur === 'rasm') {
        media.push({ yol: f.yol, tur: 'rasm', izoh: n.izoh, url: n.url });
        continue;
      }
      // GIF va video — Telegram o'ynata oladigan H.264 MP4 ga
      const v = videoTayyorla ? await videoTayyorla(f.yol) : { yol: f.yol };
      if (f.tur === 'gif' && v.yol === f.yol) {
        throw new NamunaXatosi('ogirish', 'GIF videoga o\'girilmadi');
      }
      const hajm = fs.statSync(v.yol).size;
      if (hajm > 48 * 1024 * 1024) throw new NamunaXatosi('hajm', 'video 48 MB dan katta');
      media.push({ yol: v.yol, tur: 'video', izoh: n.izoh, url: n.url, eni: v.eni, boyi: v.boyi, davom: v.davom, muqova: v.muqova });
    } catch (e) {
      xatolar.push(`${n.url.slice(0, 80)}: ${e.message}`);
    }
  }
  return { media, tugmalar, xatolar };
}
