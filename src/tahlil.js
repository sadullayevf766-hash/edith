// Yuklangan postni Claude yordamida tahlil qilish: qisqa o'zbekcha xulosa, sarlavha, teglar.
import path from 'node:path';
import { sora, jsonAjrat } from './claude.js';
import { SOHALAR, TURLAR, kalitTop, turkumTavsifi } from './turkum.js';
import { githubHavolalar } from './repo.js';
import { EGASI_PROFILI } from './profil.js';

const SIZGA_QIYMAT = ['kerak', 'ehtimol', 'shart emas'];

// Egasi qarori 12 (2026-12-08): tahlil kanal uchun emas — egasining O'ZI foydalanishi uchun.
export const TAHLIL_TIZIMI =
  'Sen Edith — egasining shaxsiy tadqiqotchi yordamchisisan. Egang Instagram\'da foydali narsa (skill, vosita, ' +
  'prompt, uslub, qo\'llanma) topsa, uni O\'ZI ishlatish uchun senga yuboradi — sinab ko\'rishga har doim vaqti yo\'q. ' +
  'Vazifang: bu nima, unga qanday foydasi bor, qanday ishlatiladi va unga umuman kerakmi — qisqa va aniq ayt. ' +
  'Kanal o\'quvchisi uchun post yozmaysan. Kontentni chuqur tushun, kerak bo\'lsa internetdan tekshir, ' +
  'faktlarni o\'ylab topma. Javoblarni o\'zbek tilida, lotin alifbosida yoz.';

export function tahlilSorovi({ muallif, matn, havola, joy }, rasmlar, videoBor) {
  const fayllar = rasmlar.map((r) => `- ${r}`).join('\n') || '- (rasm yo\'q)';
  return [
    havola ? 'Instagram postini tahlil qil.' : 'Egang senga Telegram\'da to\'g\'ridan yuborgan videoni tahlil qil (havola yo\'q).',
    '',
    havola ? `Havola: ${havola}` : 'Havola: yo\'q — manbani videodagi yozuv, logotip yoki nomlardan aniqlashga urin',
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
    'Avval kontentning SOHA va TURini aniqla, keyin turiga qarab ishla:',
    turkumTavsifi(),
    '- skill / repo: rasmlarda yoki matnda ko\'rsatilgan har bir GitHub repo (masalan «github.com/egasi/nom» yoki faqat nomi) —',
    '  aniq manzilini top (kerak bo\'lsa WebSearch), "repolar" ga yoz. Postda bir nechta repo bo\'lsa — hammasi (ko\'pi bilan 10).',
    '- vosita: rasmiy sayt havolasi, bepulmi yoki pullik (narxi), nima qiladi.',
    '- prompt: prompt matni ko\'rinsa — uni aynan ko\'chirib "prompt" ga yoz; qaysi model uchun ekanini ayt.',
    '- uslub: uslub nomi va uni qanday olish (model, prompt kalit so\'zlari).',
    '- qollanma: asosiy qadamlarni "muhim" ga yoz.',
    '- «Comment LINK», «DM qilaman» kabi chaqiriqlar o\'rniga haqiqiy havolani topib "havolalar" ga qo\'y.',
    '',
    'SIZGA KERAKMI — egasining profili bilan solishtir:',
    EGASI_PROFILI,
    'Egasida xuddi shu ishni qiladigan narsa bo\'lsa — "oxshashi" ga nomini yoz, "sizga_sabab" da farqini ayt.',
    '"kerak" — yo\'nalishiga aniq mos va unda o\'rnini bosadigani yo\'q; "ehtimol" — mos, lekin o\'xshashi bor yoki',
    'qisman foydali; "shart emas" — yo\'nalishiga mos emas, takror yoki reklama.',
    '',
    'Javobni FAQAT shu JSON shaklida ber, boshqa hech narsa yozma:',
    '{',
    '  "sarlavha": "3-7 so\'zli qisqa sarlavha",',
    '  "xulosa": "2-4 jumlali qisqa o\'zbekcha xulosa: bu nima",',
    '  "foydasi": "bitta jumla, ko\'pi bilan 120 belgi: egasiga aniq nima beradi (u nima qila oladi)",',
    '  "ishlatish": ["qanday ishlatiladi — ko\'pi bilan 3 ta qisqa qadam (o\'rnatish, buyruq, prompt)"],',
    '  "sizga": "kerak | ehtimol | shart emas",',
    '  "sizga_sabab": "bitta qisqa jumla, ko\'pi bilan 70 belgi",',
    '  "oxshashi": ["egasida bor o\'xshash narsa nomi, ko\'pi bilan 3 ta; yo\'q bo\'lsa bo\'sh"],',
    '  "muhim": ["ko\'pi bilan 4 ta qisqa band: asosiy fakt, maslahat, raqam yoki qadam"],',
    '  "teglar": ["3-6 ta mavzu tegi, lotin harflarida, # belgisiz, bo\'sh joysiz"],',
    '  "ishonch": "past | o\'rta | yuqori — kontentdagi da\'volarga ishonch",',
    '  "eslatma": "agar da\'vo shubhali yoki reklama bo\'lsa — bir jumla, aks holda bo\'sh satr",',
    '  "soha": "yuqoridagi soha kaliti",',
    '  "tur": "yuqoridagi tur kaliti",',
    '  "repolar": ["https://github.com/egasi/nom — topilgan GitHub repolar, bo\'lmasa bo\'sh ro\'yxat"],',
    '  "havolalar": [{"nom": "qisqa nom", "url": "https://… — rasmiy sayt yoki manba, ko\'pi bilan 5 ta"}],',
    '  "prompt": "prompt matni (faqat tur=prompt bo\'lsa va matn ko\'rinsa), aks holda bo\'sh satr"',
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
    soha: kalitTop(SOHALAR, r.soha),
    tur: kalitTop(TURLAR, r.tur),
    repolar: githubHavolalar((Array.isArray(r.repolar) ? r.repolar : []).join(' ')).slice(0, 10).map((x) => x.havola),
    havolalar: (Array.isArray(r.havolalar) ? r.havolalar : [])
      .filter((h) => h && typeof h.url === 'string' && /^https?:\/\/[^\s<>"]+$/.test(h.url.trim()))
      .map((h) => ({ nom: s(String(h.nom || ''), 60) || new URL(h.url.trim()).hostname, url: h.url.trim() }))
      .slice(0, 5),
    prompt: s(r.prompt, 1500),
    foydasi: s(r.foydasi, 200),
    ishlatish: (Array.isArray(r.ishlatish) ? r.ishlatish : []).map((x) => s(String(x), 200)).filter(Boolean).slice(0, 3),
    sizga: SIZGA_QIYMAT.find((v) => v === String(r.sizga ?? '').trim().toLowerCase()) || null,
    sizgaSabab: s(r.sizga_sabab, 120),
    oxshashi: (Array.isArray(r.oxshashi) ? r.oxshashi : []).map((x) => s(String(x), 40)).filter(Boolean).slice(0, 3),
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
    maksQadam: 40, // repolar va havolalarni izlash uchun qadam ko'proq kerak
    sorov: tahlilSorovi(post, nisbiy, videoBor),
  });
  const j = jsonAjrat(matn);
  return tahlilniTozala(j, j ? '' : matn);
}
