// Yuklangan postni Claude yordamida tahlil qilish: qisqa o'zbekcha xulosa, sarlavha, teglar.
import path from 'node:path';
import { sora, jsonAjrat } from './claude.js';

export const TAHLIL_TIZIMI =
  'Sen Edith — egasining shaxsiy tadqiqotchi yordamchisisan. Egang Instagram\'dan foydali kontentni ' +
  'saqlab, o\'z Telegram kanaliga joylaydi. Kontentni chuqur tushun, kerak bo\'lsa internetdan tekshir, ' +
  'faktlarni o\'ylab topma. Javoblarni o\'zbek tilida, lotin alifbosida yoz.';

export function tahlilSorovi({ muallif, matn, havola, joy }, rasmlar, videoBor) {
  const fayllar = rasmlar.map((r) => `- ${r}`).join('\n') || '- (rasm yo\'q)';
  return [
    'Instagram postini tahlil qil.',
    '',
    `Havola: ${havola}`,
    `Muallif: ${muallif ? '@' + muallif : 'noma\'lum'}`,
    joy ? `Joy: ${joy}` : null,
    'Post matni (caption):',
    '"""',
    (matn || '(matn yo\'q)').slice(0, 4000),
    '"""',
    '',
    videoBor
      ? 'Postda video bor — quyida videodan olingan kadrlar va rasmlar. Ovozni eshita olmaysan, kadrlar va matnga tayan.'
      : 'Post rasmlari:',
    'Har bir faylni Read vositasi bilan ochib ko\'r:',
    fayllar,
    '',
    'Kerak bo\'lsa (masalan mahsulot, joy, odam, ilmiy da\'vo) WebSearch bilan qisqa tekshir.',
    '',
    'Javobni FAQAT shu JSON shaklida ber, boshqa hech narsa yozma:',
    '{',
    '  "sarlavha": "3-7 so\'zli qisqa sarlavha",',
    '  "xulosa": "2-4 jumlali qisqa o\'zbekcha xulosa: bu nima va nimasi foydali",',
    '  "muhim": ["ko\'pi bilan 4 ta qisqa band: asosiy fakt, maslahat, raqam yoki qadam"],',
    '  "teglar": ["3-6 ta mavzu tegi, lotin harflarida, # belgisiz, bo\'sh joysiz"],',
    '  "ishonch": "past | o\'rta | yuqori — kontentdagi da\'volarga ishonch",',
    '  "eslatma": "agar da\'vo shubhali yoki reklama bo\'lsa — bir jumla, aks holda bo\'sh satr"',
    '}',
  ]
    .filter((q) => q !== null)
    .join('\n');
}

/** Claude javobini tekshirib, xavfsiz shaklga keltiradi. */
export function tahlilniTozala(j, zaxiraMatn = '') {
  // Chegaradan oshsa — so'z chegarasida kesib, «…» qo'yiladi (so'z o'rtasida uzilmasin)
  const s = (v, max) => {
    if (typeof v !== 'string') return '';
    const t = v.trim();
    if (t.length <= max) return t;
    const kesik = t.slice(0, max - 1);
    const bosh = kesik.lastIndexOf(' ');
    return (bosh > max * 0.6 ? kesik.slice(0, bosh) : kesik).replace(/[\s,;:]+$/, '') + '…';
  };
  const r = j && typeof j === 'object' ? j : {};
  const teglar = (Array.isArray(r.teglar) ? r.teglar : [])
    .map((t) => String(t).replace(/^#/, '').replace(/[^\p{L}\p{N}_]/gu, ''))
    .filter(Boolean)
    .slice(0, 6);
  const muhim = (Array.isArray(r.muhim) ? r.muhim : []).map((m) => s(String(m), 260)).filter(Boolean).slice(0, 4);
  return {
    sarlavha: s(r.sarlavha, 120),
    xulosa: s(r.xulosa, 900) || s(zaxiraMatn, 900),
    muhim,
    teglar,
    ishonch: s(r.ishonch, 20),
    eslatma: s(r.eslatma, 300),
  };
}

/**
 * @param {{muallif, matn, havola, joy}} post
 * @param {string[]} rasmlar — tahlil uchun rasm/kadr yo'llari
 */
export async function tahlilQil(post, rasmlar, videoBor, { claude, model, vaqt, ishPapka, soraFn = sora }) {
  const nisbiy = rasmlar.slice(0, 12).map((r) => path.relative(ishPapka, r).replace(/\\/g, '/'));
  const { matn } = await soraFn({
    claude,
    model,
    vaqt,
    cwd: ishPapka,
    tizim: TAHLIL_TIZIMI,
    maksQadam: 25,
    sorov: tahlilSorovi(post, nisbiy, videoBor),
  });
  const j = jsonAjrat(matn);
  return tahlilniTozala(j, j ? '' : matn);
}
