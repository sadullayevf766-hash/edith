// Matnlar (Telegram HTML): egasining o'zi uchun natija (asosiy) va ixtiyoriy kanal posti.
import { SOHALAR, TURLAR } from './turkum.js';

export const IZOH_CHEGARASI = 1024; // Telegram media izohi chegarasi
export const XABAR_CHEGARASI = 4096;

export function html(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * @param {{muallif, havola}} post
 * @param {{sarlavha, xulosa, muhim, teglar, eslatma}} t
 */
export function postMatni(post, t) {
  const qismlar = [];
  if (t.sarlavha) qismlar.push(`<b>${html(t.sarlavha)}</b>`);
  if (t.xulosa) qismlar.push(html(t.xulosa));
  if (t.muhim?.length) qismlar.push(t.muhim.map((m) => `• ${html(m)}`).join('\n'));
  if (t.prompt) qismlar.push(`📝 Prompt:\n<blockquote expandable>${html(t.prompt)}</blockquote>`);
  if (t.eslatma) qismlar.push(`⚠️ <i>${html(t.eslatma)}</i>`);
  // «Comment LINK» o'rniga — topilgan haqiqiy havolalar
  const havolalar = havolaQatorlari(t);
  if (havolalar.length) qismlar.push(havolalar.join('\n'));
  const manba = [];
  if (post.muallif) {
    manba.push(`👤 <a href="https://www.instagram.com/${encodeURIComponent(post.muallif)}/">@${html(post.muallif)}</a>`);
  }
  if (post.havola) manba.push(`🔗 <a href="${html(post.havola)}">Manba</a>`);
  if (manba.length) qismlar.push(manba.join(' · '));
  // Birinchi ikki teg — soha va tur (kanalda shu teg bo'yicha qidirib, bo'lim sifatida ko'rish mumkin)
  const turkum = (royxat, k) => (k && k !== 'boshqa' ? royxat[k]?.teg : null); // «boshqa» teg qilinmaydi
  const teglar = [...new Set([turkum(SOHALAR, t.soha), turkum(TURLAR, t.tur), ...(t.teglar || [])].filter(Boolean))];
  if (teglar.length) qismlar.push(teglar.map((x) => '#' + html(x)).join(' '));
  return qismlar.join('\n\n');
}

export const SIZGA_BELGI = { kerak: '🎯 kerak', ehtimol: '🤔 ehtimol', 'shart emas': '💤 shart emas' };

const havolaQatorlari = (t) => [
  ...(t.repolar || []).map((u) => `📦 <a href="${html(u)}">${html(u.replace(/^https:\/\/github\.com\//, ''))}</a>`),
  ...(t.havolalar || []).map((h) => `🌐 <a href="${html(h.url)}">${html(h.nom)}</a>`),
];

/**
 * Egasining O'ZI uchun natija (kanal posti emas — egasi qarori 12, 2026-12-08).
 * `qisqa` — media izohi: nima, sizga kerakmi, foydasi, havolalar. `toliq` — «📖 Batafsil» tugmasida.
 * @returns {{qisqa: string, toliq: string}}
 */
export function egasiMatni(post, t) {
  const q = [];
  if (t.sarlavha) q.push(`<b>${html(t.sarlavha)}</b>`);
  if (t.sizga) q.push(`Sizga: <b>${SIZGA_BELGI[t.sizga]}</b>${t.sizgaSabab ? ' — ' + html(t.sizgaSabab) : ''}`);
  const foyda = t.foydasi || t.xulosa;
  if (foyda) q.push(`💡 ${html(foyda)}`);
  if (t.oxshashi?.length) q.push(`🔁 Sizda bor: ${t.oxshashi.map(html).join(', ')}`);
  const havolalar = havolaQatorlari(t);
  if (havolalar.length) q.push(havolalar.slice(0, 4).join('\n'));
  if (post.havola) q.push(`🔗 <a href="${html(post.havola)}">Manba</a>${post.muallif ? ' · @' + html(post.muallif) : ''}`);

  const b = [];
  if (t.sarlavha) b.push(`<b>${html(t.sarlavha)}</b>`);
  if (t.xulosa) b.push(html(t.xulosa));
  if (t.ishlatish?.length) b.push('▶️ Qanday ishlatiladi:\n' + t.ishlatish.map((x, i) => `${i + 1}. ${html(x)}`).join('\n'));
  if (t.muhim?.length) b.push(t.muhim.map((m) => `• ${html(m)}`).join('\n'));
  if (t.prompt) b.push(`📝 Prompt:\n<blockquote expandable>${html(t.prompt)}</blockquote>`);
  if (t.eslatma) b.push(`⚠️ <i>${html(t.eslatma)}</i>`);
  if (havolalar.length) b.push(havolalar.join('\n'));
  return { qisqa: q.join('\n\n'), toliq: b.length > 1 ? b.join('\n\n') : '' };
}

/** HTML teglarini hisobga olmagan holda ko'rinadigan uzunlik. */
export function korinadiganUzunlik(h) {
  return h
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&').length;
}

/**
 * Matn media izohiga sig'adimi? Sig'masa — media izohsiz, matn alohida xabar bo'lib ketadi.
 * @returns {{izoh: string|null, alohida: string|null}}
 */
export function izohniBol(matn, chegara = IZOH_CHEGARASI) {
  if (korinadiganUzunlik(matn) <= chegara) return { izoh: matn, alohida: null };
  return { izoh: null, alohida: matn };
}

/** Uzun matnni Telegram chegarasiga bo'lib beradi (qator chegaralarida). */
export function matnniBol(matn, chegara = XABAR_CHEGARASI) {
  const natija = [];
  let qoldiq = String(matn || '');
  while (qoldiq.length > chegara) {
    let kesish = qoldiq.lastIndexOf('\n', chegara);
    if (kesish < chegara * 0.5) kesish = qoldiq.lastIndexOf(' ', chegara);
    if (kesish <= 0) kesish = chegara;
    natija.push(qoldiq.slice(0, kesish));
    qoldiq = qoldiq.slice(kesish).replace(/^\s+/, '');
  }
  if (qoldiq) natija.push(qoldiq);
  return natija;
}

/** Media fayllarni Telegram media guruhlariga (≤10 ta) bo'ladi. */
export function guruhla(fayllar, hajm = 10) {
  const g = [];
  for (let i = 0; i < fayllar.length; i += hajm) g.push(fayllar.slice(i, i + hajm));
  return g;
}
