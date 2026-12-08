// Kanal kontentining ikki o'qi: SOHA (nima haqida) va TUR (qanday narsa).
// Ro'yxat kanaldagi 299 postdan chiqarilgan (2026-12-08); tahlil, post teglari va kanal katalogi shu ro'yxatdan foydalanadi.

export const SOHALAR = {
  video: { nom: 'Video va animatsiya', emoji: '🎬', teg: 'video_animatsiya' },
  dizayn: { nom: 'Rasm va dizayn', emoji: '🎨', teg: 'dizayn' },
  uchd: { nom: '3D', emoji: '🧊', teg: '3d' },
  ovoz: { nom: 'Ovoz va musiqa', emoji: '🎵', teg: 'ovoz_musiqa' },
  kod: { nom: 'Dasturlash va avtomatlashtirish', emoji: '💻', teg: 'dasturlash' },
  biznes: { nom: 'Biznes va samaradorlik', emoji: '💼', teg: 'biznes' },
  talim: { nom: "Ta'lim", emoji: '🎓', teg: 'talim' },
  umumiy: { nom: 'Umumiy AI (bir nechta soha)', emoji: '🤖', teg: 'umumiy_ai' },
  boshqa: { nom: 'Boshqa', emoji: '📌', teg: 'boshqa' },
};

export const TURLAR = {
  skill: { nom: 'Claude skill / plagin / MCP', emoji: '🧩', teg: 'claude_skill' },
  repo: { nom: 'Ochiq kodli dastur (GitHub)', emoji: '📦', teg: 'github' },
  prompt: { nom: 'Prompt', emoji: '📝', teg: 'prompt' },
  vosita: { nom: 'AI vosita / servis', emoji: '🛠', teg: 'ai_vosita' },
  uslub: { nom: 'Uslub namunasi', emoji: '🖼', teg: 'uslub' },
  qollanma: { nom: "Qo'llanma / dars", emoji: '📚', teg: 'qollanma' },
  goya: { nom: "Qo'llash g'oyasi", emoji: '💡', teg: 'goya' },
  yangilik: { nom: 'Yangilik / trend', emoji: '📰', teg: 'yangilik' },
  boshqa: { nom: 'Boshqa', emoji: '📌', teg: 'boshqa_tur' },
};

/** Claude bergan qiymatni ro'yxatdagi kalitga keltiradi; tanilmasa — «boshqa». */
export function kalitTop(royxat, qiymat) {
  const q = String(qiymat ?? '').trim().toLowerCase().replace(/^#/, '');
  if (royxat[q]) return q;
  for (const [k, v] of Object.entries(royxat)) if (q && (v.teg === q || v.nom.toLowerCase() === q)) return k;
  return 'boshqa';
}

/** Soha va tur haqida Claude'ga beriladigan tushuntirish (so'rov ichida). */
export function turkumTavsifi() {
  const qator = (r) => Object.entries(r).map(([k, v]) => `  ${k} — ${v.nom}`).join('\n');
  return `Sohalar (bittasini tanla):\n${qator(SOHALAR)}\nTurlar (bittasini tanla):\n${qator(TURLAR)}`;
}
