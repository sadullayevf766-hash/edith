// Ishga tushishda tashqi dasturlar borligini tekshirish: gallery-dl (Python moduli), ffmpeg, ffprobe.
// Sabab (2026-12-07 o'lchov): gallery-dl boshqa muhitga o'rnatilgan edi — bot faqat birinchi havolada «o'rnatilmagan» dedi.
import { ishgaTushir } from './jarayon.js';

/** @returns {Promise<{nom: string, bor: boolean, versiya: string|null, maslahat: string}[]>} */
export async function muhitniTekshir({ python }, { tushir = ishgaTushir } = {}) {
  const tekshiruvlar = [
    { nom: 'gallery-dl', dastur: python, arg: ['-m', 'gallery_dl', '--version'], maslahat: `"${python}" -m pip install --user gallery-dl` },
    { nom: 'ffmpeg', dastur: 'ffmpeg', arg: ['-version'], maslahat: 'winget install Gyan.FFmpeg' },
    { nom: 'ffprobe', dastur: 'ffprobe', arg: ['-version'], maslahat: 'winget install Gyan.FFmpeg' },
  ];
  const natija = [];
  for (const t of tekshiruvlar) {
    let r;
    try {
      r = await tushir(t.dastur, t.arg, { vaqt: 30_000 });
    } catch {
      r = { kod: -1, stdout: '', stderr: '' };
    }
    const bor = r.kod === 0;
    natija.push({ nom: t.nom, bor, versiya: bor ? (r.stdout.trim().split(/\r?\n/)[0] || '').slice(0, 60) : null, maslahat: t.maslahat });
  }
  return natija;
}
