import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { nisbat, malumotOqi, ogirishKerakmi, chiqishOlchami, videoKbps, ogirishArgumentlari, videoTayyorla, MIN_KBPS, MAKS_KBPS } from '../src/video.js';

const probe = (v, a = { codec_type: 'audio', codec_name: 'opus' }, format = { duration: '20', bit_rate: '2000000' }) => ({
  streams: [{ codec_type: 'video', codec_name: 'vp9', width: 1080, height: 1920, pix_fmt: 'yuv420p', avg_frame_rate: '30/1', sample_aspect_ratio: '1:1', ...v }, ...(a ? [a] : [])],
  format,
});

test('video: nisbat o\'qish', () => {
  assert.equal(nisbat('30000/1001').toFixed(2), '29.97');
  assert.equal(nisbat('16:9').toFixed(3), '1.778');
  assert.equal(nisbat('0/0'), 0);
  assert.equal(nisbat(''), 0);
  assert.equal(nisbat('25'), 25);
});

test('video: ffprobe ma\'lumoti — burilish, SAR, audio, bitreyt', () => {
  const m = malumotOqi(probe({}));
  assert.deepEqual([m.vkodek, m.eni, m.boyi, m.davom, m.kbps, m.akodek, m.fps], ['vp9', 1080, 1920, 20, 2000, 'opus', 30]);
  const b = malumotOqi(probe({ side_data_list: [{ rotation: -90 }] }));
  assert.deepEqual([b.burilish, b.eni, b.boyi], [270, 1920, 1080]);
  assert.equal(malumotOqi(probe({ tags: { rotate: '90' } })).burilish, 90);
  assert.equal(malumotOqi(probe({ sample_aspect_ratio: '2:1', width: 640, height: 480 })).eni, 1280);
  assert.equal(malumotOqi(probe({ bit_rate: '900000' })).kbps, 900);
  assert.equal(malumotOqi(probe({}, null, {})).akodek, null);
  assert.equal(malumotOqi({ streams: [] }), null);
});

test('video: o\'girish kerakmi', () => {
  const asos = { vkodek: 'h264', pikselFormat: 'yuv420p', burilish: 0, sar: 1, kodEni: 1080, kodBoyi: 1920 };
  assert.equal(ogirishKerakmi(asos), false);
  assert.equal(ogirishKerakmi({ ...asos, vkodek: 'vp9' }), true);
  assert.equal(ogirishKerakmi({ ...asos, pikselFormat: 'yuv444p' }), true);
  assert.equal(ogirishKerakmi({ ...asos, burilish: 90 }), true);
  assert.equal(ogirishKerakmi({ ...asos, sar: 1.5 }), true);
  assert.equal(ogirishKerakmi({ ...asos, kodEni: 1081 }), true);
});

test('video: chiqish o\'lchami, bitreyt va argumentlar', () => {
  assert.deepEqual(chiqishOlchami({ eni: 1440, boyi: 2560 }), { eni: 1080, boyi: 1920 });
  assert.deepEqual(chiqishOlchami({ eni: 720, boyi: 1280 }), { eni: 720, boyi: 1280 });
  assert.equal(videoKbps(0), MAKS_KBPS);
  assert.equal(videoKbps(20, 300), MIN_KBPS);
  assert.equal(videoKbps(20, 2000), 3600);
  assert.ok(videoKbps(600, 5000) < 650); // 10 daqiqa — 48 MB ga sig'ishi uchun
  const a = ogirishArgumentlari('k.mp4', 'c.mp4', { davom: 20, kbps: 2000, eni: 1440, boyi: 2560, fps: 60, akodek: 'opus' });
  const s = a.join(' ');
  for (const k of ['libx264', 'scale=1080:1920', 'fps=30', '-c:a aac', '+faststart', '-maxrate 3600k']) assert.ok(s.includes(k), k);
  assert.ok(ogirishArgumentlari('k', 'c', { davom: 5, eni: 720, boyi: 1280, fps: 30, akodek: 'aac' }).join(' ').includes('-c:a copy'));
  assert.ok(!ogirishArgumentlari('k', 'c', { davom: 5, eni: 720, boyi: 1280, fps: 30, akodek: null }).includes('0:a:0'));
});

test('video: ffprobe ishlamasa — asl fayl qaytadi; o\'girish yiqilsa — asl fayl', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'edith-v-'));
  const f = path.join(d, 'a.mp4');
  fs.writeFileSync(f, 'xx');
  const yomon = await videoTayyorla(f, { tushir: async () => ({ kod: 1, stdout: 'json emas', stderr: '' }) });
  assert.deepEqual([yomon.yol, yomon.ogirildi], [f, false]);
  const tushir = async (dastur) => (dastur === 'ffprobe' ? { kod: 0, stdout: JSON.stringify(probe({})), stderr: '' } : { kod: 1, stdout: '', stderr: 'xato' });
  const r = await videoTayyorla(f, { tushir });
  assert.deepEqual([r.yol, r.ogirildi, r.eni, r.boyi, r.muqova], [f, false, 1080, 1920, null]);
});

const ffmpegBor = spawnSync('ffmpeg', ['-version']).status === 0;

test('video: haqiqiy ffmpeg — VP9 → H.264, o\'lcham, muqova', { skip: ffmpegBor ? false : 'ffmpeg yo\'q' }, async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'edith-v-'));
  const f = path.join(d, 'vp9.mp4');
  const g = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=2:size=360x640:rate=60', '-c:v', 'libvpx-vp9', '-b:v', '300k', f]);
  assert.equal(g.status, 0, String(g.stderr));
  const r = await videoTayyorla(f);
  assert.equal(r.ogirildi, true);
  assert.deepEqual([r.eni, r.boyi, r.davom], [360, 640, 2]);
  assert.ok(r.muqova && fs.existsSync(r.muqova));
  const p = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,avg_frame_rate', '-of', 'csv=p=0', r.yol], { encoding: 'utf8' });
  assert.equal(p.stdout.trim(), 'h264,30/1');
});
