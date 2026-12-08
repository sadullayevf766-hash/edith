// Ko'p matn o'rniga — bitta rasm-kartochka (egasi: «ko'p o'qish yoqmaydi», 2026-12-08).
// SVG quriladi va resvg bilan PNG ga aylantiriladi (brauzer kerak emas, Render bepul tarifida ham yengil).
// Emoji ishlatilmaydi — serverda emoji shrifti bo'lmasligi mumkin; belgilar rangli shakl bilan beriladi.
import { Resvg } from '@resvg/resvg-js';

export const ENI = 1080;
export const BOYI = 1350;
const SHRIFT = "'DejaVu Sans', 'Segoe UI', Arial, sans-serif";

export const XAVF_RANG = {
  past: { rang: '#22c55e', soz: 'XAVF PAST' },
  "o'rta": { rang: '#eab308', soz: "XAVF O'RTA" },
  yuqori: { rang: '#ef4444', soz: 'XAVF YUQORI' },
  "noma'lum": { rang: '#94a3b8', soz: "XAVF NOMA'LUM" },
};
export const ARZIYDI_RANG = {
  ha: { rang: '#22c55e', soz: 'ARZIYDI' },
  ehtimol: { rang: '#eab308', soz: 'EHTIMOL' },
  "yo'q": { rang: '#ef4444', soz: 'SHART EMAS' },
};

export function xml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Matnni so'z chegarasida qatorlarga bo'ladi; sig'maganining oxiriga «…». */
export function qatorla(matn, maksBelgi, maksQator) {
  const sozlar = String(matn || '').trim().split(/\s+/).filter(Boolean);
  const qatorlar = [];
  let joriy = '';
  for (const soz of sozlar) {
    const s = soz.length > maksBelgi ? soz.slice(0, maksBelgi - 1) + '…' : soz;
    if (!joriy) joriy = s;
    else if ((joriy + ' ' + s).length <= maksBelgi) joriy += ' ' + s;
    else {
      qatorlar.push(joriy);
      joriy = s;
    }
  }
  if (joriy) qatorlar.push(joriy);
  if (qatorlar.length <= maksQator) return qatorlar;
  const kesik = qatorlar.slice(0, maksQator);
  const oxirgi = kesik[maksQator - 1];
  kesik[maksQator - 1] = (oxirgi.length >= maksBelgi ? oxirgi.slice(0, maksBelgi - 1) : oxirgi).replace(/[\s,.;:]+$/, '') + '…';
  return kesik;
}

const matn = (x, y, qatorlar, { olcham, rang = '#e2e8f0', qalin = false, oraliq = 1.25 }) =>
  qatorlar
    .map((q, i) => `<text x="${x}" y="${y + i * Math.round(olcham * oraliq)}" font-family="${SHRIFT}" font-size="${olcham}" fill="${rang}"${qalin ? ' font-weight="bold"' : ''}>${xml(q)}</text>`)
    .join('');

/** Repo tekshiruvi natijasidan kartochka SVG si. `n` — repoNatijaniTozala() natijasi. */
export function repoKartaSvg(n) {
  const xavf = XAVF_RANG[n.xavf] || XAVF_RANG["noma'lum"];
  const arz = ARZIYDI_RANG[n.arziydimi] || ARZIYDI_RANG["yo'q"];
  const q = [];
  q.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${ENI}" height="${BOYI}" viewBox="0 0 ${ENI} ${BOYI}">`);
  q.push(`<rect width="${ENI}" height="${BOYI}" fill="#0f172a"/>`);
  q.push(`<rect x="0" y="0" width="${ENI}" height="14" fill="${xavf.rang}"/>`);
  // Muallif — kichik qatorda, repo nomi — katta; uzun nom «-», «_», «.» dan keyin bo'linadi
  const [egasi, ...qolgan] = String(n.repo || '').split('/');
  const repoNomi = qolgan.join('/') || egasi;
  q.push(matn(70, 110, [qolgan.length ? `REPO TEKSHIRUVI · ${egasi}` : 'REPO TEKSHIRUVI'].map((s) => qatorla(s, 52, 1)[0]), { olcham: 30, rang: '#94a3b8', qalin: true }));
  const katta = repoNomi.length <= 24;
  const nom = qatorla(repoNomi.replace(/([-_.])/g, '$1 '), katta ? 26 : 34, 2).map((s) => s.replace(/([-_.]) /g, '$1'));
  const nomOlcham = katta ? 58 : 46;
  q.push(matn(70, 190, nom, { olcham: nomOlcham, rang: '#f8fafc', qalin: true }));
  let y = 190 + nom.length * Math.round(nomOlcham * 1.25) + 40;

  // Ikki katta belgi: xavf va arziydimi
  const belgi = (x, b) =>
    `<rect x="${x}" y="${y}" width="455" height="150" rx="28" fill="${b.rang}" fill-opacity="0.16" stroke="${b.rang}" stroke-width="4"/>` +
    `<circle cx="${x + 70}" cy="${y + 75}" r="30" fill="${b.rang}"/>` +
    matn(x + 122, y + 92, [b.soz], { olcham: b.soz.length > 11 ? 36 : 44, rang: b.rang, qalin: true });
  q.push(belgi(70, xavf), belgi(555, arz));
  y += 150 + 80;

  const xulosa = qatorla(n.karta?.xulosa || n.nega || n.nima, 34, 2);
  q.push(matn(70, y, xulosa, { olcham: 46, rang: '#f1f5f9', qalin: true }));
  y += xulosa.length * 58 + 50;

  const bandlar = (n.karta?.bandlar?.length ? n.karta.bandlar : n.xavfSabablari).slice(0, 3);
  for (const b of bandlar) {
    const qq = qatorla(b, 38, 2);
    q.push(`<circle cx="88" cy="${y - 14}" r="10" fill="${xavf.rang}"/>`);
    q.push(matn(120, y, qq, { olcham: 38 }));
    y += qq.length * 48 + 34;
  }

  // Pastki chiplar: yulduz, sana, litsenziya
  const litsenziya = n.litsenziya && !/^(yo'q|yoq|none|no|-)$/i.test(n.litsenziya) ? n.litsenziya : n.litsenziya ? "litsenziya yo'q" : null;
  const chiplar = [n.yulduz !== null && n.yulduz !== undefined && `${n.yulduz} yulduz`, n.yangilanish, litsenziya].filter(Boolean).slice(0, 3);
  let x = 70;
  for (const c of chiplar) {
    const w = Math.round(String(c).length * 19 + 56);
    q.push(`<rect x="${x}" y="${BOYI - 170}" width="${w}" height="64" rx="32" fill="#1e293b"/>`);
    q.push(matn(x + 28, BOYI - 127, [c], { olcham: 30, rang: '#cbd5e1' }));
    x += w + 18;
  }
  q.push(matn(70, BOYI - 50, ['Edith · kod o\'qib tekshirildi, ishga tushirilmadi'], { olcham: 26, rang: '#64748b' }));
  q.push('</svg>');
  return q.join('');
}

/** SVG → PNG (Buffer). Tizim shriftlari ishlatiladi (Render obrazida — fonts-dejavu-core). */
export function pngYasa(svg) {
  const r = new Resvg(svg, { font: { loadSystemFonts: true, defaultFontFamily: 'DejaVu Sans' }, fitTo: { mode: 'original' } });
  return r.render().asPng();
}
