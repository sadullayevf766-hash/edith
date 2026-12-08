// Kanal posti matnini tuzish (Telegram HTML formati).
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
  const havolalar = [
    ...(t.repolar || []).map((u) => `📦 <a href="${html(u)}">${html(u.replace(/^https:\/\/github\.com\//, ''))}</a>`),
    ...(t.havolalar || []).map((h) => `🌐 <a href="${html(h.url)}">${html(h.nom)}</a>`),
  ];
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
