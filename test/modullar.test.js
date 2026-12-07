import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { havolalarniTop, tozala } from '../src/havola.js';
import { xatoniTarjima, natijaniOqi, metaQisqa, yukla } from '../src/yuklash.js';
import { kadrVaqtlari } from '../src/kadr.js';
import { argumentlar, javobniOqi, jsonAjrat, sora, TAQIQLANGAN } from '../src/claude.js';
import { tahlilniTozala, tahlilSorovi, tahlilQil } from '../src/tahlil.js';
import { postMatni, izohniBol, matnniBol, guruhla, html, korinadiganUzunlik } from '../src/post.js';
import { Ombor } from '../src/ombor.js';
import { Navbat } from '../src/navbat.js';
import { envYukla, sozlamaOl, claudeTokenHolati } from '../src/sozlama.js';

const vaqtinchalik = () => fs.mkdtempSync(path.join(os.tmpdir(), 'edith-test-'));

test('havola: post, reel, story, kuzatuv parametrlari tozalanadi', () => {
  const r = havolalarniTop(
    'Qara https://www.instagram.com/reel/ABC123/?igsh=xyz va https://instagram.com/p/DEF456?utm_source=ig_web. ' +
      'yana https://www.instagram.com/stories/natgeo/3456789/ hamda https://instagram.com/reel/ABC123/',
  );
  assert.deepEqual(
    r.map((x) => [x.tur, x.kod, x.havola]),
    [
      ['reel', 'ABC123', 'https://www.instagram.com/reel/ABC123/'],
      ['post', 'DEF456', 'https://www.instagram.com/p/DEF456/'],
      ['story', '3456789', 'https://www.instagram.com/stories/natgeo/3456789/'],
    ],
  );
});

test('havola: foydalanuvchi nomi bilan post, reels, tv, profil, bo\'sh va noto\'g\'ri', () => {
  assert.equal(tozala('https://www.instagram.com/natgeo/p/XYZ/').havola, 'https://www.instagram.com/p/XYZ/');
  assert.equal(tozala('https://m.instagram.com/reels/R1').tur, 'reel');
  assert.equal(tozala('https://instagr.am/tv/T1/').havola, 'https://www.instagram.com/tv/T1/');
  assert.equal(tozala('https://instagram.com/natgeo').tur, 'boshqa');
  assert.equal(tozala('https://instagram.com/p/'), null);
  assert.equal(tozala('http://['), null);
  assert.deepEqual(havolalarniTop(''), []);
  assert.deepEqual(havolalarniTop('havola yo\'q'), []);
});

test('yuklash: xato sabablari tarjimasi', () => {
  assert.equal(xatoniTarjima('HttpError: 401 Unauthorized', false).sabab, 'kirish');
  assert.match(xatoniTarjima('redirect to login page', true).message, /eskirgan/);
  assert.equal(xatoniTarjima('NotFoundError: Requested user could not be found', false).sabab, 'topilmadi');
  assert.match(xatoniTarjima('NotFoundError', true).message, /yopiq/);
  assert.equal(xatoniTarjima('429 Too Many Requests', true).sabab, 'cheklov');
  assert.match(xatoniTarjima("HttpError: '400 Bad Request' for 'https://www.instagram.com/api/v1/media/1/info/'", true).message, /qulflangan/);
  assert.doesNotMatch(xatoniTarjima('400 Bad Request', false).message, /qulflangan/);
  assert.equal(xatoniTarjima('', true).sabab, 'nomalum');
});

test('yuklash: papkadagi media va metadata o\'qiladi, tartib sonli', () => {
  const d = vaqtinchalik();
  fs.writeFileSync(path.join(d, '10_9.jpg'), 'x');
  fs.writeFileSync(path.join(d, '02_5.mp4'), 'yy');
  fs.writeFileSync(path.join(d, '02_5.mp4.json'), JSON.stringify({ username: 'ali', description: 'salom', post_url: 'u', tags: ['a'] }));
  fs.writeFileSync(path.join(d, '01_1.jpg'), 'z');
  fs.writeFileSync(path.join(d, '01_1.jpg.json'), '{buzuq');
  fs.writeFileSync(path.join(d, 'izoh.txt'), 'e');
  fs.writeFileSync(path.join(d, '02_5.muqova.jpg'), 'm');
  fs.writeFileSync(path.join(d, '02_5.h264.mp4'), 'h');
  const { fayllar, meta } = natijaniOqi(d);
  assert.deepEqual(fayllar.map((f) => [path.basename(f.yol), f.tur]), [['01_1.jpg', 'rasm'], ['02_5.mp4', 'video'], ['10_9.jpg', 'rasm']]);
  assert.equal(meta.username, 'ali');
  const q = metaQisqa(meta, 'zaxira');
  assert.deepEqual([q.muallif, q.matn, q.havola, q.teglar], ['ali', 'salom', 'u', ['a']]);
  assert.equal(metaQisqa(null, 'h').havola, 'h');
  assert.equal(metaQisqa({ owner: { username: 'o' }, caption: 'c' }, 'h').muallif, 'o');
});

test('yuklash: gallery-dl to\'g\'ri argumentlar bilan chaqiriladi, natija qaytadi', async () => {
  const d = vaqtinchalik();
  const cookies = path.join(d, 'c.txt');
  fs.writeFileSync(cookies, '#');
  let chaqiruv;
  const tushir = async (dastur, arg) => {
    chaqiruv = { dastur, arg };
    const papka = arg[arg.indexOf('-D') + 1];
    fs.writeFileSync(path.join(papka, '01_1.jpg'), 'x');
    fs.writeFileSync(path.join(papka, '01_1.jpg.json'), JSON.stringify({ username: 'u', description: 'd' }));
    return { kod: 0, stdout: '', stderr: '', vaqtTugadi: false };
  };
  const r = await yukla('https://www.instagram.com/p/X/', { python: 'py', cookies, papka: path.join(d, 'm'), tushir });
  assert.equal(chaqiruv.dastur, 'py');
  assert.ok(chaqiruv.arg.includes('--cookies') && chaqiruv.arg.includes(cookies));
  assert.equal(chaqiruv.arg.at(-1), 'https://www.instagram.com/p/X/');
  assert.equal(r.fayllar.length, 1);
  assert.equal(r.muallif, 'u');
});

test('yuklash: fayl yo\'q — xato; vaqt tugadi; gallery-dl o\'rnatilmagan; cookie yo\'q bo\'lsa uzatilmaydi', async () => {
  const d = vaqtinchalik();
  let arg;
  const bosh = async (_d, a) => ((arg = a), { kod: 1, stdout: '', stderr: 'NotFoundError', vaqtTugadi: false });
  await assert.rejects(yukla('h', { python: 'p', cookies: path.join(d, 'yoq.txt'), papka: path.join(d, 'a'), tushir: bosh }), { sabab: 'topilmadi' });
  assert.ok(!arg.includes('--cookies'));
  const vaqt = async () => ({ kod: null, stdout: '', stderr: '', vaqtTugadi: true });
  await assert.rejects(yukla('h', { python: 'p', cookies: null, papka: path.join(d, 'b'), tushir: vaqt }), { sabab: 'vaqt' });
  const modul = async () => ({ kod: 1, stdout: '', stderr: 'No module named gallery_dl', vaqtTugadi: false });
  await assert.rejects(yukla('h', { python: 'p', cookies: null, papka: path.join(d, 'c'), tushir: modul }), { sabab: 'dastur' });
});

test('kadr: vaqtlar video bo\'ylab teng taqsimlanadi', () => {
  assert.deepEqual(kadrVaqtlari(null), [0]);
  assert.deepEqual(kadrVaqtlari(1), [0.5]);
  assert.deepEqual(kadrVaqtlari(8, 4), [1, 3, 5, 7]);
  assert.deepEqual(kadrVaqtlari(3, 4), [0.5, 1.5, 2.5]);
});

test('claude: argumentlar — xavfli vositalar yopiq, sessiya va model uzatiladi', () => {
  const a = argumentlar({ sorov: 'S', sessiya: 'ses', model: 'opus', tizim: 'T' });
  assert.equal(a[a.indexOf('-p') + 1], 'S');
  assert.equal(a[a.indexOf('--resume') + 1], 'ses');
  assert.equal(a[a.indexOf('--model') + 1], 'opus');
  assert.equal(a[a.indexOf('--append-system-prompt') + 1], 'T');
  const taqiq = a[a.indexOf('--disallowedTools') + 1].split(',');
  for (const v of ['Bash', 'Write', 'Edit', 'PowerShell']) assert.ok(taqiq.includes(v), v);
  assert.ok(!a[a.indexOf('--allowedTools') + 1].includes('Bash'));
  assert.ok(!argumentlar({ sorov: 'x' }).includes('--resume'));
  assert.ok(TAQIQLANGAN.length >= 6);
});

test('claude: javob o\'qish — muvaffaqiyat, kirish, limit, boshqa xato, buzuq, vaqt', () => {
  const ok = javobniOqi({ stdout: 'ogoh\n{"is_error":false,"result":" salom ","session_id":"s1"}', stderr: '' });
  assert.deepEqual(ok, { matn: 'salom', sessiya: 's1' });
  const r = (j) => ({ stdout: JSON.stringify(j), stderr: '' });
  assert.throws(() => javobniOqi(r({ is_error: true, result: 'Failed to authenticate: OAuth session expired' })), { sabab: 'kirish' });
  assert.throws(() => javobniOqi(r({ is_error: true, result: 'Claude usage limit reached' })), { sabab: 'limit' });
  assert.throws(() => javobniOqi(r({ is_error: true, result: 'boshqa' })), { sabab: 'xato' });
  assert.throws(() => javobniOqi({ stdout: 'json emas', stderr: '' }), { sabab: 'format' });
  assert.throws(() => javobniOqi({ stdout: '', stderr: '', vaqtTugadi: true }), { sabab: 'vaqt' });
});

test('claude: sora CLI ni chaqiradi va ichki Claude o\'zgaruvchilarini olib tashlaydi', async () => {
  process.env.CLAUDECODE = '1';
  let berilgan;
  const tushir = async (dastur, arg, o) => {
    berilgan = { dastur, arg, o };
    return { stdout: '{"is_error":false,"result":"ok","session_id":"z"}', stderr: '' };
  };
  const j = await sora({ claude: 'cl', sorov: 'q', cwd: '/x', tushir });
  assert.equal(j.matn, 'ok');
  assert.equal(berilgan.dastur, 'cl');
  assert.equal(berilgan.o.cwd, '/x');
  assert.equal(berilgan.o.env.CLAUDECODE, undefined);
  delete process.env.CLAUDECODE;
});

test('claude: matndan JSON ajratish', () => {
  assert.deepEqual(jsonAjrat('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(jsonAjrat('Mana: {"b":2} tamom'), { b: 2 });
  assert.equal(jsonAjrat('json yo\'q'), null);
  assert.equal(jsonAjrat('{buzuq}'), null);
});

test('tahlil: javob tozalanadi, chegaralanadi, zaxira matn ishlaydi', () => {
  const t = tahlilniTozala({ sarlavha: ' S ', xulosa: 'X', muhim: ['a', '', 'b', 'c', 'd', 'e'], teglar: ['#Ilm fan', 'AI!', 'x', 'y', 'z', 'q', 'w'], eslatma: 5 });
  assert.equal(t.sarlavha, 'S');
  assert.deepEqual(t.muhim, ['a', 'b', 'c', 'd']);
  assert.deepEqual(t.teglar, ['Ilmfan', 'AI', 'x', 'y', 'z', 'q']);
  assert.equal(t.eslatma, '');
  assert.equal(tahlilniTozala(null, 'asl matn').xulosa, 'asl matn');
  const uzun = tahlilniTozala({ muhim: ['so\'z '.repeat(80)] }).muhim[0];
  assert.ok(uzun.length <= 260 && uzun.endsWith('so\'z…'), uzun.slice(-10));
  assert.ok(tahlilniTozala({ sarlavha: 'x'.repeat(200) }).sarlavha.endsWith('…'));
});

test('tahlil: so\'rov fayllar va matnni o\'z ichiga oladi; tahlilQil nisbiy yo\'l beradi', async () => {
  const s = tahlilSorovi({ muallif: 'ali', matn: 'caption', havola: 'H', joy: 'Toshkent' }, ['media/01.jpg'], true);
  for (const k of ['@ali', 'caption', 'media/01.jpg', 'Toshkent', 'kadrlar', '"sarlavha"']) assert.ok(s.includes(k), k);
  assert.ok(tahlilSorovi({ havola: 'H' }, [], false).includes('noma\'lum'));
  let olingan;
  const soraFn = async (o) => ((olingan = o), { matn: '```json\n{"sarlavha":"T","xulosa":"X"}\n```' });
  const ish = path.join(os.tmpdir(), 'ish');
  const t = await tahlilQil({ havola: 'H' }, [path.join(ish, 'media', 'a.jpg')], false, { claude: 'c', ishPapka: ish, soraFn });
  assert.equal(t.sarlavha, 'T');
  assert.ok(olingan.sorov.includes('media/a.jpg'));
  assert.equal(olingan.cwd, ish);
});

test('post: matn tuziladi, HTML xavfsiz, manba va teglar bor', () => {
  const m = postMatni(
    { muallif: 'a_b', havola: 'https://www.instagram.com/p/X/' },
    { sarlavha: '<S>', xulosa: 'X & Y', muhim: ['m1'], teglar: ['t1'], eslatma: 'E' },
  );
  assert.ok(m.startsWith('<b>&lt;S&gt;</b>'));
  for (const k of ['X &amp; Y', '• m1', '⚠️ <i>E</i>', '@a_b', 'href="https://www.instagram.com/p/X/"', '#t1']) assert.ok(m.includes(k), k);
  assert.equal(postMatni({}, { muhim: [], teglar: [] }), '');
  assert.equal(html(null), '');
});

test('post: izoh chegarasi, matnni bo\'lish, guruhlash', () => {
  assert.equal(korinadiganUzunlik('<b>a&amp;</b>'), 2);
  assert.deepEqual(izohniBol('qisqa'), { izoh: 'qisqa', alohida: null });
  const uzun = 'a'.repeat(1100);
  assert.deepEqual(izohniBol(uzun), { izoh: null, alohida: uzun });
  const bolaklar = matnniBol('x'.repeat(30) + '\n' + 'y'.repeat(30), 40);
  assert.deepEqual(bolaklar, ['x'.repeat(30), 'y'.repeat(30)]);
  assert.deepEqual(matnniBol('z'.repeat(50), 20), ['z'.repeat(20), 'z'.repeat(20), 'z'.repeat(10)]);
  assert.deepEqual(matnniBol('so\'z '.repeat(10), 12).every((b) => b.length <= 12), true);
  assert.deepEqual(matnniBol(''), []);
  assert.deepEqual(guruhla([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});

test('ombor: saqlash, qayta o\'qish, qoralamalar, eski tozalash, buzilgan fayl', () => {
  const d = vaqtinchalik();
  const f = path.join(d, 'h.json');
  const o = new Ombor(f);
  o.kanalId = -100;
  o.sessiya = 's';
  o.qoralamaQosh({ id: 'a', yaratildi: 0 });
  o.qoralamaQosh({ id: 'b', yaratildi: 1000 });
  o.qoralamaYangila('b', { matn: 'm' });
  assert.equal(o.qoralamaYangila('yoq', {}), null);
  o.joylandi('H', { kanal: -100 });
  const o2 = new Ombor(f);
  assert.equal(o2.kanalId, -100);
  assert.equal(o2.sessiya, 's');
  assert.equal(o2.qoralama('b').matn, 'm');
  assert.ok(o2.joylanganmi('H').sana);
  assert.deepEqual(o2.eskilarniOl(500, 1000).map((q) => q.id), ['a']);
  assert.equal(o2.qoralama('a'), null);
  o2.qoralamaOchir('b');
  assert.equal(new Ombor(f).qoralama('b'), null);
  fs.writeFileSync(f, '{buzuq');
  const o3 = new Ombor(f);
  assert.equal(o3.kanalId, null);
  assert.ok(fs.readdirSync(d).some((n) => n.startsWith('h.json.buzilgan-')));
});

test('navbat: ketma-ket bajaradi, xato keyingisini to\'xtatmaydi', async () => {
  const n = new Navbat();
  const tartib = [];
  const kut = (ms) => new Promise((r) => setTimeout(r, ms));
  const a = n.qosh(async () => (await kut(20), tartib.push('a')));
  const b = n.qosh(async () => {
    tartib.push('b');
    throw new Error('x');
  });
  const c = n.qosh(async () => tartib.push('c'));
  await a;
  await assert.rejects(b);
  await c;
  assert.deepEqual(tartib, ['a', 'b', 'c']);
  await kut(5);
  assert.equal(n.kutmoqda, 0);
});

test('sozlama: .env o\'qiladi, mavjud qiymat ustidan yozilmaydi; token majburiy', () => {
  const d = vaqtinchalik();
  const f = path.join(d, '.env');
  fs.writeFileSync(f, '# izoh\nEDITH_T1="qiymat"\nEDITH_T2 = boshqa \nnotogri qator\nCLAUDE_CODE_OAUTH_TOKEN=sk-ant-oat01-abc def  ghi\n');
  const oldingiToken = process.env.CLAUDE_CODE_OAUTH_TOKEN;
  delete process.env.CLAUDE_CODE_OAUTH_TOKEN;
  process.env.EDITH_T2 = 'oldingi';
  assert.equal(envYukla(f), true);
  assert.equal(process.env.EDITH_T1, 'qiymat');
  assert.equal(process.env.EDITH_T2, 'oldingi');
  assert.equal(process.env.CLAUDE_CODE_OAUTH_TOKEN, 'sk-ant-oat01-abcdefghi');
  if (oldingiToken === undefined) delete process.env.CLAUDE_CODE_OAUTH_TOKEN;
  else process.env.CLAUDE_CODE_OAUTH_TOKEN = oldingiToken;
  assert.equal(envYukla(path.join(d, 'yoq')), false);
  delete process.env.EDITH_T1;
  delete process.env.EDITH_T2;
  assert.throws(() => sozlamaOl({}), /EDITH_TOKEN/);
  const s = sozlamaOl({ EDITH_TOKEN: 't', EGASI_ID: '42', PYTHON: 'p', CLAUDE_BIN: 'c', INSTAGRAM_COOKIES: 'k.txt' });
  assert.deepEqual([s.egasiId, s.python, s.claude, path.basename(s.cookies)], [42, 'p', 'c', 'k.txt']);
  assert.equal(sozlamaOl({ EDITH_TOKEN: 't' }).egasiId, null);
  // Render: PORT bo'lsa /health; ping manzili — KEEPALIVE_URL, bo'lmasa RENDER_EXTERNAL_URL; KEEPALIVE_URL=0 — o'chiq
  const lokal = sozlamaOl({ EDITH_TOKEN: 't' });
  assert.deepEqual([lokal.port, lokal.pingManzil], [null, null]);
  const r = sozlamaOl({ EDITH_TOKEN: 't', PORT: '10000', RENDER_EXTERNAL_URL: 'https://edith.onrender.com' });
  assert.deepEqual([r.port, r.pingManzil], [10000, 'https://edith.onrender.com']);
  assert.equal(sozlamaOl({ EDITH_TOKEN: 't', RENDER_EXTERNAL_URL: 'https://a', KEEPALIVE_URL: 'https://b' }).pingManzil, 'https://b');
  assert.equal(sozlamaOl({ EDITH_TOKEN: 't', RENDER_EXTERNAL_URL: 'https://a', KEEPALIVE_URL: '0' }).pingManzil, null);
  assert.equal(claudeTokenHolati({}), 'yoq');
  assert.equal(claudeTokenHolati({ CLAUDE_CODE_OAUTH_TOKEN: 'brauzer-kodi-namuna#holat' }), 'shakl-xato');
  assert.equal(claudeTokenHolati({ CLAUDE_CODE_OAUTH_TOKEN: ' sk-ant-oat01-' + 'a'.repeat(90) + ' ' }), 'ok');
});

test('muhit: dasturlar borligi tekshiriladi, yo\'g\'iga maslahat beriladi', async () => {
  const { muhitniTekshir } = await import('../src/muhit.js');
  const tushir = async (dastur, arg) => {
    if (arg.includes('gallery_dl')) return { kod: 1, stdout: '', stderr: 'No module named gallery_dl' };
    if (dastur === 'ffprobe') throw new Error('ENOENT');
    return { kod: 0, stdout: 'ffmpeg version 8.1\nqolgan', stderr: '' };
  };
  const r = await muhitniTekshir({ python: 'py.exe' }, { tushir });
  assert.deepEqual(r.map((d) => [d.nom, d.bor]), [['gallery-dl', false], ['ffmpeg', true], ['ffprobe', false]]);
  assert.match(r[0].maslahat, /py\.exe" -m pip install --user gallery-dl/);
  assert.equal(r[1].versiya, 'ffmpeg version 8.1');
});
