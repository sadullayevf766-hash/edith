// Videoni Telegram uchun tayyorlash: o'lchamni o'qish (ffprobe), kerak bo'lsa H.264 ga o'girish, muqova rasm.
// Sabab (2026-12-07 o'lchov, Yukla Bot 2026-11-08 o'lchovi bilan bir xil): Instagram reels va karusel videolarini
// VP9 kodekda beradi — Telegram VP9 MP4 ning eni/bo'yini o'qiy olmaydi, video kvadrat yoki cho'zilgan ko'rinadi.
// Chegaralar Yukla Bot serverida o'lchangan: 30 kadr/s, qisqa tomoni 1080, bitreyt asl × 1,8 (≥ 1200 kbit/s).
import fs from 'node:fs';
import path from 'node:path';
import { ishgaTushir } from './jarayon.js';

const MB = 1024 * 1024;
export const MAQSAD_HAJM = 48 * MB; // Telegram chegarasi 50 MB, zaxira bilan
export const MAKS_KBPS = 6000;
export const MIN_KBPS = 1200;
export const AUDIO_KBPS = 128;
export const MAKS_FPS = 30;
export const MAKS_QISQA_TOMON = 1080;
const juft = (n) => Math.max(2, Math.round(n / 2) * 2);

export function nisbat(s) {
  const m = /^(\d+(?:\.\d+)?)(?:[/:](\d+))?$/.exec(String(s ?? ''));
  if (!m) return 0;
  const d = m[2] === undefined ? 1 : Number(m[2]);
  const r = Number(m[1]) / d;
  return d > 0 && Number.isFinite(r) && r > 0 ? r : 0;
}

/** ffprobe JSON → kerakli ma'lumot (burilish hisobga olingan ekran o'lchami bilan). */
export function malumotOqi(j) {
  const v = (j.streams || []).find((s) => s.codec_type === 'video');
  if (!v) return null;
  const a = (j.streams || []).find((s) => s.codec_type === 'audio');
  let burilish = 0;
  for (const sd of v.side_data_list || []) if (Number.isFinite(Number(sd.rotation))) burilish = Number(sd.rotation);
  if (!burilish && Number.isFinite(Number(v.tags?.rotate))) burilish = Number(v.tags.rotate);
  burilish = ((Math.round(burilish / 90) * 90) % 360 + 360) % 360;
  const sar = nisbat(v.sample_aspect_ratio) || 1;
  let eni = Math.round(v.width * sar);
  let boyi = v.height;
  if (burilish === 90 || burilish === 270) [eni, boyi] = [boyi, eni];
  const davom = Number(j.format?.duration) || Number(v.duration) || 0;
  return {
    vkodek: v.codec_name,
    pikselFormat: v.pix_fmt,
    kodEni: v.width,
    kodBoyi: v.height,
    sar,
    burilish,
    eni: juft(eni),
    boyi: juft(boyi),
    fps: nisbat(v.avg_frame_rate) || nisbat(v.r_frame_rate),
    davom,
    kbps: Number(v.bit_rate) ? Math.round(Number(v.bit_rate) / 1000) : Number(j.format?.bit_rate) ? Math.round(Number(j.format.bit_rate) / 1000) : 0,
    akodek: a?.codec_name || null,
  };
}

export function ogirishKerakmi(m) {
  return (
    m.vkodek !== 'h264' ||
    !['yuv420p', 'yuvj420p'].includes(m.pikselFormat) ||
    m.burilish !== 0 ||
    Math.abs(m.sar - 1) > 0.001 ||
    m.kodEni % 2 !== 0 ||
    m.kodBoyi % 2 !== 0
  );
}

export function chiqishOlchami(m) {
  const q = Math.min(m.eni, m.boyi);
  if (q <= MAKS_QISQA_TOMON) return { eni: m.eni, boyi: m.boyi };
  const k = MAKS_QISQA_TOMON / q;
  return { eni: juft(m.eni * k), boyi: juft(m.boyi * k) };
}

/** Bitreyt: asl sifatdan keraksiz oshmasin va natija 48 MB ga sig'sin. */
export function videoKbps(davom, aslKbps = 0) {
  let chegara = MAKS_KBPS;
  if (aslKbps > 0) chegara = Math.min(chegara, Math.max(MIN_KBPS, Math.round(aslKbps * 1.8)));
  if (!(davom > 0)) return chegara;
  const byudjet = Math.floor(((MAQSAD_HAJM * 8) / davom / 1000 - AUDIO_KBPS) * 0.95);
  return Math.max(200, Math.min(chegara, byudjet));
}

export function ogirishArgumentlari(kirish, chiqish, m) {
  const kbps = videoKbps(m.davom, m.kbps);
  const o = chiqishOlchami(m);
  const filtr = [`scale=${o.eni}:${o.boyi}`, 'setsar=1'];
  if (m.fps > MAKS_FPS + 0.5) filtr.push(`fps=${MAKS_FPS}`);
  const a = ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', kirish, '-map', '0:v:0'];
  if (m.akodek) a.push('-map', '0:a:0');
  a.push('-vf', filtr.join(','), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-profile:v', 'high', '-pix_fmt', 'yuv420p');
  a.push('-maxrate', `${kbps}k`, '-bufsize', `${kbps * 2}k`);
  if (m.akodek) a.push(...(['aac', 'mp3'].includes(m.akodek) ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', `${AUDIO_KBPS}k`]));
  a.push('-movflags', '+faststart', '-map_metadata', '-1', chiqish);
  return a;
}

export function muqovaArgumentlari(kirish, chiqish, davom) {
  const t = davom > 0 ? Math.min(1, davom / 10) : 0;
  return ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-ss', t.toFixed(2), '-i', kirish, '-frames:v', '1',
    '-vf', 'scale=320:320:force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1', '-q:v', '5', chiqish];
}

/**
 * @returns {Promise<{yol: string, eni: number, boyi: number, davom: number, muqova: string|null, hajm: number, ogirildi: boolean}>}
 */
export async function videoTayyorla(video, { tushir = ishgaTushir, vaqt = 600_000 } = {}) {
  const p = await tushir('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', video], { vaqt: 60_000 });
  let m = null;
  try {
    m = malumotOqi(JSON.parse(p.stdout || '{}'));
  } catch {
    m = null;
  }
  if (!m) return { yol: video, eni: 0, boyi: 0, davom: 0, muqova: null, hajm: fs.statSync(video).size, ogirildi: false };
  let yol = video;
  let ogirildi = false;
  if (ogirishKerakmi(m)) {
    const chiqish = path.join(path.dirname(video), `${path.basename(video, path.extname(video))}.h264.mp4`);
    const r = await tushir('ffmpeg', ogirishArgumentlari(video, chiqish, m), { vaqt });
    if (r.kod === 0 && fs.existsSync(chiqish) && fs.statSync(chiqish).size > 0) {
      yol = chiqish;
      ogirildi = true;
    } else {
      console.error(`[video] o'girish yiqildi (${path.basename(video)}): ${String(r.stderr).slice(-300)}`);
    }
  }
  const o = ogirildi ? chiqishOlchami(m) : { eni: m.eni, boyi: m.boyi };
  const muqova = path.join(path.dirname(video), `${path.basename(video, path.extname(video))}.muqova.jpg`);
  const mr = await tushir('ffmpeg', muqovaArgumentlari(yol, muqova, m.davom), { vaqt: 60_000 });
  return {
    yol,
    eni: o.eni,
    boyi: o.boyi,
    davom: Math.round(m.davom),
    muqova: mr.kod === 0 && fs.existsSync(muqova) ? muqova : null,
    hajm: fs.statSync(yol).size,
    ogirildi,
  };
}
