// Repo namunalari (rasm/GIF/video/sayt) va «sizga kerakmi» bahosi — soxta fetch va soxta Telegram API bilan (tarmoqsiz).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dns from 'node:dns';
import {
  xavfsizManzil, ichkiIpmi, xavfsizLookup, faylTuri, namunaYukla, namunalarniTayyorla, sahifaXostimi, NamunaXatosi, MAKS_YONALISH,
} from '../src/namuna.js';
import { repoSorovi, repoNatijaniTozala, repoHisoboti, namunalarniTozala } from '../src/repo.js';
import { EGASI_PROFILI, KANALDA_BOR } from '../src/profil.js';
import { repoKartaSvg, pngYasa, namunaQatori, SIZGA_RANG, PASTKI_CHEGARA, BOYI } from '../src/karta.js';
import { botYarat, tugmaNomi } from '../src/bot.js';
import { Ombor } from '../src/ombor.js';

const REPO = { toliq: 'a/b', havola: 'https://github.com/a/b' };
const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(2000, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000)]);
const GIF = Buffer.concat([Buffer.from('GIF89a', 'latin1'), Buffer.alloc(2000)]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom', 'latin1'), Buffer.alloc(2000)]);
const HTML = Buffer.from('<!doctype html><html>' + 'x'.repeat(2000));
const vaqtinchalik = () => fs.mkdtempSync(path.join(os.tmpdir(), 'edith-namuna-'));

/** Soxta fetch: url → javob (yoki funksiya). Chaqirilgan manzillar yoziladi. */
function soxtaFetch(jadval) {
  const chaqirilgan = [];
  const olish = async (url, o) => {
    chaqirilgan.push(url);
    const j = jadval[url];
    if (!j) return new Response('yo\'q', { status: 404 });
    return typeof j === 'function' ? j(o) : j();
  };
  return { olish, chaqirilgan };
}
const javob = (buf, tur, qoshimcha = {}) => () => new Response(buf, { status: 200, headers: { 'content-type': tur, ...qoshimcha } });
const yonaltir = (manzil) => () => new Response(null, { status: 302, headers: { location: manzil } });

test('namuna: manzil — faqat https, login/port/IP/ichki nomsiz', () => {
  assert.equal(xavfsizManzil(' https://raw.githubusercontent.com/a/b/HEAD/demo.gif '), 'https://raw.githubusercontent.com/a/b/HEAD/demo.gif');
  assert.equal(xavfsizManzil('https://x.com:443/a'), 'https://x.com/a');
  for (const yomon of [
    'http://x.com/a.png', 'javascript:alert(1)', 'file:///etc/passwd', 'ftp://x.com/a', 'https://u:p@x.com/a', 'https://x.com:8443/a',
    'https://127.0.0.1/a.png', 'https://[::1]/a', 'https://169.254.169.254/latest', 'https://localhost/a', 'https://intranet/a',
    'https://srv.internal/a', 'https://printer.local/a', 'https://2130706433/a', 'https://x.com/' + 'a'.repeat(1000), '', null, 'yo\'q',
  ]) assert.equal(xavfsizManzil(yomon), null, String(yomon).slice(0, 40));
  assert.ok(sahifaXostimi('https://www.youtube.com/watch?v=1') && sahifaXostimi('https://youtu.be/1') && sahifaXostimi('https://x.com/a/status/1'));
  assert.ok(!sahifaXostimi('https://github.com/a/b') && !sahifaXostimi('yo\'q'));
});

test('namuna: ichki IP — taqiqlanadi, tashqisi — yo\'q', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:10.0.0.1', 'buzuq']) {
    assert.equal(ichkiIpmi(ip), true, ip);
  }
  for (const ip of ['140.82.112.3', '8.8.8.8', '185.199.108.133', '2606:4700::1', '::ffff:8.8.8.8']) assert.equal(ichkiIpmi(ip), false, ip);
});

test('namuna: DNS javobida ichki manzil bo\'lsa — ulanmaydi (DNS rebinding)', async (t) => {
  const jadval = { 'yomon.com': [{ address: '93.184.216.34', family: 4 }, { address: '127.0.0.1', family: 4 }], 'yaxshi.com': [{ address: '93.184.216.34', family: 4 }] };
  t.mock.method(dns, 'lookup', (xost, o, cb) => cb(null, jadval[xost]));
  const sora = (xost, opts) => new Promise((res) => (opts ? xavfsizLookup(xost, opts, (...a) => res(a)) : xavfsizLookup(xost, (...a) => res(a))));
  const [xato] = await sora('yomon.com', {});
  assert.equal(xato.code, 'EICHKI');
  assert.deepEqual(await sora('yaxshi.com'), [null, '93.184.216.34', 4]);
  // Node yangi versiyalari `all: true` bilan so'raydi — ro'yxat qaytadi
  assert.deepEqual(await sora('yaxshi.com', { all: true }), [null, jadval['yaxshi.com']]);
});

test('namuna: fayl turi boshidan aniqlanadi — HEIC, SVG, HTML emas', () => {
  assert.deepEqual(faylTuri(PNG), { tur: 'rasm', ext: '.png' });
  assert.deepEqual(faylTuri(JPG), { tur: 'rasm', ext: '.jpg' });
  assert.deepEqual(faylTuri(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')), { tur: 'rasm', ext: '.webp' });
  assert.deepEqual(faylTuri(GIF), { tur: 'gif', ext: '.gif' });
  assert.deepEqual(faylTuri(MP4), { tur: 'video', ext: '.mp4' });
  assert.deepEqual(faylTuri(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0])), { tur: 'video', ext: '.webm' });
  assert.equal(faylTuri(Buffer.from('\0\0\0\x18ftypheic\0\0', 'latin1')), null);
  assert.equal(faylTuri(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')), null);
  assert.equal(faylTuri(HTML), null);
  assert.equal(faylTuri(Buffer.alloc(0)), null);
});

test('namuna: yuklash — yo\'naltirish qayta tekshiriladi, tur, hajm va holat', async () => {
  const d = vaqtinchalik();
  const u = 'https://github.com/user-attachments/assets/1';
  const s3 = 'https://objects.githubusercontent.com/1.png';
  const { olish, chaqirilgan } = soxtaFetch({ [u]: yonaltir(s3), [s3]: javob(PNG, 'image/png') });
  const f = await namunaYukla(u, path.join(d, 'n1'), { olish });
  assert.deepEqual([f.tur, f.hajm, path.basename(f.yol), f.url], ['rasm', PNG.length, 'n1.png', s3]);
  assert.deepEqual(fs.readFileSync(f.yol), PNG);
  assert.deepEqual(chaqirilgan, [u, s3]);

  const xato = async (jadval, url, o = {}) => {
    try {
      await namunaYukla(url, path.join(d, 'x'), { olish: soxtaFetch(jadval).olish, ...o });
    } catch (e) {
      assert.ok(e instanceof NamunaXatosi, e.message);
      return e.sabab;
    }
    assert.fail('xato kutilgan edi: ' + url);
  };
  const a = 'https://a.com/x';
  // yo'naltirish http ga yoki ichki IP ga — so'rov yuborilmaydi
  assert.equal(await xato({ [a]: yonaltir('http://a.com/y.png') }, a), 'manzil');
  assert.equal(await xato({ [a]: yonaltir('https://127.0.0.1/y.png') }, a), 'manzil');
  // nisbiy yo'naltirish — o'sha xostga
  const { olish: o2, chaqirilgan: c2 } = soxtaFetch({ [a]: yonaltir('/y.gif'), 'https://a.com/y.gif': javob(GIF, 'image/gif') });
  assert.equal((await namunaYukla(a, path.join(d, 'g'), { olish: o2 })).tur, 'gif');
  assert.deepEqual(c2, [a, 'https://a.com/y.gif']);
  // cheksiz yo'naltirish
  const aylana = { 'https://a.com/1': yonaltir('https://a.com/2'), 'https://a.com/2': yonaltir('https://a.com/1') };
  assert.equal(await xato(aylana, 'https://a.com/1'), 'yonalish');
  const { olish: o3, chaqirilgan: c3 } = soxtaFetch(aylana);
  await assert.rejects(namunaYukla('https://a.com/1', path.join(d, 'y'), { olish: o3 }));
  assert.equal(c3.length, MAKS_YONALISH + 1);
  assert.equal(await xato({}, a), 'holat');
  assert.equal(await xato({ [a]: javob(HTML, 'text/html') }, a), 'tur');
  assert.equal(await xato({ [a]: javob(PNG, 'image/svg+xml') }, a), 'tur');
  // sarlavha «rasm» desa ham ichi HTML — fayl boshi hal qiladi
  assert.equal(await xato({ [a]: javob(HTML, 'application/octet-stream') }, a), 'tur');
  assert.equal(await xato({ [a]: javob(PNG, 'image/png', { 'content-length': String(30 * 1024 * 1024) }) }, a), 'hajm');
  // content-length aytilmagan katta oqim — chegarada uziladi
  assert.equal(await xato({ [a]: javob(Buffer.alloc(5000, 1), 'video/mp4') }, a, { maksHajm: 4000 }), 'hajm');
  assert.equal(await xato({ [a]: javob(PNG.subarray(0, 500), 'image/png') }, a), 'kichik');
  const katta = Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)]);
  assert.equal(await xato({ [a]: javob(katta, 'image/png') }, a), 'hajm');
  // javob bermaydigan server — vaqt chegarasi
  const osilgan = { [a]: (o) => new Promise((_, rad) => o.signal.addEventListener('abort', () => rad(new Error('abort')))) };
  // vaqt chegarasi ishlamasa test osilib qolmasin — 2 s da aniq yiqilsin
  let qorovul;
  const osildi = new Promise((r) => (qorovul = setTimeout(() => r('osilib qoldi'), 2000)));
  assert.equal(await Promise.race([xato(osilgan, a, { vaqt: 50 }), osildi]), 'vaqt');
  clearTimeout(qorovul);
  assert.equal(await xato({ [a]: () => Promise.reject(new Error('ECONNRESET')) }, a), 'tarmoq');
  assert.equal(await xato({}, 'http://a.com/x.png'), 'manzil');
});

test('namuna: tayyorlash — sayt tugma, GIF videoga, bittasi yiqilsa qolgani davom etadi, ≤ 4', async () => {
  const d = vaqtinchalik();
  const { olish, chaqirilgan } = soxtaFetch({
    'https://a.com/1.png': javob(PNG, 'image/png'),
    'https://a.com/2.gif': javob(GIF, 'image/gif'),
    'https://a.com/4.mp4': javob(MP4, 'video/mp4'),
    'https://a.com/5.png': javob(PNG, 'image/png'),
  });
  const ogirilgan = [];
  const videoTayyorla = async (yol) => {
    ogirilgan.push(path.basename(yol));
    const chiq = yol + '.h264.mp4';
    fs.writeFileSync(chiq, 'mp4');
    return { yol: chiq, eni: 640, boyi: 360, davom: 3, muqova: null };
  };
  const r = await namunalarniTayyorla(
    [
      { tur: 'rasm', url: 'https://a.com/1.png', izoh: 'natija' },
      { tur: 'gif', url: 'https://a.com/2.gif', izoh: 'animatsiya' },
      { tur: 'sayt', url: 'https://demo.a.com', izoh: 'demo' },
      { tur: 'rasm', url: 'https://a.com/3.png', izoh: 'yo\'q' },
      { tur: 'video', url: 'https://a.com/4.mp4', izoh: 'beshinchi emas' },
      { tur: 'rasm', url: 'https://a.com/5.png', izoh: 'ortiqcha' },
    ],
    d,
    { olish, videoTayyorla },
  );
  assert.deepEqual(r.media.map((m) => [m.tur, m.izoh]), [['rasm', 'natija'], ['video', 'animatsiya']]);
  assert.deepEqual([r.media[1].eni, r.media[1].boyi], [640, 360]);
  assert.deepEqual(r.tugmalar, [{ izoh: 'demo', url: 'https://demo.a.com' }]);
  assert.equal(r.xatolar.length, 1);
  assert.match(r.xatolar[0], /a\.com\/3\.png: HTTP 404/);
  assert.deepEqual(ogirilgan, ['namuna-2.gif']);
  // sayt yuklanmaydi; 4 tadan keyingisi umuman so'ralmaydi
  assert.deepEqual(chaqirilgan, ['https://a.com/1.png', 'https://a.com/2.gif', 'https://a.com/3.png']);
  // GIF o'girilmasa (ffmpeg yo'q) — yuborilmaydi, xato sifatida sanaladi
  const r2 = await namunalarniTayyorla([{ tur: 'gif', url: 'https://a.com/2.gif', izoh: '' }], d, { olish, videoTayyorla: async (yol) => ({ yol }) });
  assert.deepEqual([r2.media.length, r2.xatolar.length], [0, 1]);
});

test('repo: namunalar tozalanadi — xavfsiz https, ma\'lum tur, YouTube video → sayt, takrorsiz, ≤ 4', () => {
  const t = namunalarniTozala([
    { tur: 'Rasm', url: 'https://raw.githubusercontent.com/a/b/HEAD/x.png', izoh: 'i'.repeat(100) },
    { tur: 'video', url: 'https://www.youtube.com/watch?v=1', izoh: 'demo' },
    { tur: 'rasm', url: 'https://raw.githubusercontent.com/a/b/HEAD/x.png', izoh: 'takror' },
    { tur: 'rasm', url: 'http://a.com/x.png' },
    { tur: 'rasm', url: 'https://10.0.0.1/x.png' },
    { tur: 'skript', url: 'https://a.com/x.sh' },
    { tur: 'gif', url: 'javascript:alert(1)' },
    'satr',
    null,
    { tur: 'gif', url: 'https://a.com/1.gif' },
    { tur: 'sayt', url: 'https://a.github.io/' },
    { tur: 'video', url: 'https://a.com/5.mp4' },
  ]);
  assert.deepEqual(t.map((x) => [x.tur, x.url]), [
    ['rasm', 'https://raw.githubusercontent.com/a/b/HEAD/x.png'],
    ['sayt', 'https://www.youtube.com/watch?v=1'],
    ['gif', 'https://a.com/1.gif'],
    ['sayt', 'https://a.github.io/'],
  ]);
  assert.ok(t[0].izoh.length <= 60 && t[0].izoh.endsWith('…'));
  assert.deepEqual(namunalarniTozala('yo\'q'), []);
  assert.deepEqual(repoNatijaniTozala({}, REPO).namunalar, []);
});

test('repo: «sizga kerakmi» — qiymat tozalanadi, so\'rov profil va namunalarni so\'raydi', () => {
  const n = repoNatijaniTozala({ sizga: 'Kerak', sizga_sabab: 'Kanalda yo\'q', oxshashi: ['HyperFrames', 'Remotion', 'Manim', 'GSAP'] }, REPO);
  assert.deepEqual([n.sizga, n.sizgaSabab, n.oxshashi], ['kerak', 'Kanalda yo\'q', ['HyperFrames', 'Remotion', 'Manim']]);
  assert.equal(repoNatijaniTozala({ sizga: 'shart emas' }, REPO).sizga, 'shart emas');
  assert.equal(repoNatijaniTozala({ sizga: 'albatta' }, REPO).sizga, null);
  const s = repoSorovi({ toliq: 'a/b' });
  for (const k of ['"sizga"', '"sizga_sabab"', '"oxshashi"', '"namunalar"', 'raw.githubusercontent.com/a/b/HEAD/', 'user-attachments', 'YouTube', 'o\'ylab topma', 'HyperFrames', 'Remotion', 'Manim', 'GSAP', 'AI video']) {
    assert.ok(s.includes(k), k);
  }
  const h = repoHisoboti(repoNatijaniTozala({ sizga: 'ehtimol', sizga_sabab: '<b>', oxshashi: ['Remotion'], namunalar: [{ tur: 'gif', url: 'https://a.com/1.gif?a=1&b="2"', izoh: 'demo <x>' }] }, REPO));
  for (const k of ['Sizga: <b>🤔 ehtimol</b> — &lt;b&gt;', "Kanalda o'xshashi bor: Remotion", '<a href="https://a.com/1.gif?a=1&amp;b=%222%22">demo &lt;x&gt;</a>']) assert.ok(h.includes(k), k);
  assert.ok(!repoHisoboti(repoNatijaniTozala({}, REPO)).includes('Sizga'));
});

test('profil: kanaldagi har nom katalogda bor; profil faqat src/ ichida (obrazga tushadi)', () => {
  const katalog = fs.readFileSync(new URL('../docs/KANAL-KATALOG.md', import.meta.url), 'utf8').toLowerCase();
  for (const nom of KANALDA_BOR) assert.ok(katalog.includes(nom.toLowerCase()), nom);
  for (const k of ['AI video', 'Claude Code skill', 'prompt', ...KANALDA_BOR]) assert.ok(EGASI_PROFILI.includes(k), k);
  const docker = fs.readFileSync(new URL('../Dockerfile', import.meta.url), 'utf8');
  assert.match(docker, /^COPY src \.\/src$/m);
  assert.ok(!/COPY docs/.test(docker), 'katalog obrazga ko\'chirilmaydi');
});

test('karta: «Sizga» qatori, o\'xshashi, namuna holati; uzun matn pastki qatorlar ustiga chiqmaydi', () => {
  assert.equal(namunaQatori(undefined), null);
  assert.deepEqual(namunaQatori({ media: 2, xato: 1, tugma: 0 }).matn, 'NAMUNALAR: 2 TA — PASTDA · 1 tasi yuklanmadi');
  assert.equal(namunaQatori({ media: 0, xato: 0, tugma: 1 }).matn, 'Namuna: demo havolasi tugmada');
  assert.equal(namunaQatori({ media: 0, xato: 2, tugma: 0 }).matn, 'Namuna topilmadi · 2 tasi yuklanmadi');
  assert.equal(namunaQatori({ media: 0, xato: 0, tugma: 0 }).matn, 'Namuna topilmadi');

  const n = repoNatijaniTozala({ xavf: 'past', arziydimi: 'ha', sizga: 'kerak', sizga_sabab: 'Reels uchun tayyor uslub', oxshashi: ['HyperFrames', 'Remotion'], tekshirilgan_fayllar: ['a'] }, REPO);
  const svg = repoKartaSvg(n, { namuna: { media: 3, xato: 0, tugma: 1 } });
  for (const k of ['SIZGA: KERAK', SIZGA_RANG.kerak.rang, 'Reels uchun tayyor uslub', "O'xshashi bor: HyperFrames, Remotion", 'NAMUNALAR: 3 TA — PASTDA']) assert.ok(svg.includes(k), k);
  // baholanmagan — jim emas; namuna holati berilmasa — qator yo'q
  const bosh = repoKartaSvg(repoNatijaniTozala({}, REPO));
  assert.ok(bosh.includes('SIZGA: BAHOLANMADI') && !bosh.includes('NAMUN') && !bosh.includes("O'xshashi"));
  assert.ok(repoKartaSvg(n, { namuna: { media: 0, xato: 0, tugma: 0 } }).includes('Namuna topilmadi'));

  // eng uzun holat: 2 qatorli nom, 2 qatorli xulosa va sabab, o'xshashi, 3 ta 2 qatorli band
  const uzun = 'juda uzun so\'zlar bilan yozilgan matn '.repeat(4);
  const u = repoNatijaniTozala(
    { xavf: "o'rta", arziydimi: 'ehtimol', sizga: 'ehtimol', sizga_sabab: uzun, oxshashi: ['HyperFrames', 'Remotion', 'Manim'], tekshirilgan_fayllar: ['a'], karta: { xulosa: uzun, bandlar: [uzun, uzun, uzun] } },
    { toliq: 'egasi/super-claude-skills-pack-2026-edition', havola: 'h' },
  );
  const usvg = repoKartaSvg(u, { namuna: { media: 1, xato: 0, tugma: 0 } });
  const pastki = new Set([BOYI - 200, BOYI - 127, BOYI - 50]);
  const ylar = [...usvg.matchAll(/<text x="\d+" y="(\d+)"/g)].map((m) => Number(m[1])).filter((y) => !pastki.has(y));
  assert.ok(ylar.length > 10);
  assert.ok(Math.max(...ylar) <= PASTKI_CHEGARA, `eng pastki matn ${Math.max(...ylar)} > ${PASTKI_CHEGARA}`);
  assert.ok(usvg.includes('NAMUNALAR: 1 TA'));
  const png = pngYasa(usvg);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
});

test('bot: tugma nomi xizmat bo\'yicha', () => {
  assert.equal(tugmaNomi('https://www.youtube.com/watch?v=1'), '▶️ YouTube');
  assert.equal(tugmaNomi('https://youtu.be/1'), '▶️ YouTube');
  assert.equal(tugmaNomi('https://x.com/a/status/1'), '▶️ X');
  assert.equal(tugmaNomi('https://vimeo.com/1'), '▶️ Vimeo');
  assert.equal(tugmaNomi('https://a.github.io'), '🌐 Demo');
  assert.equal(tugmaNomi('buzuq'), '🌐 Demo');
});

// ---- Bot oqimi: repo → namunalar → albom + tugmalar ----
function botTayyorla(vositalar, { albomXato = false } = {}) {
  const d = vaqtinchalik();
  const ombor = new Ombor(path.join(d, 'holat.json'));
  const s = { token: '1:x', egasiId: 7, kanalId: null, dataDir: d, cookies: null, python: 'p', claude: 'c', claudeVaqt: 1000, yuklashVaqt: 1000 };
  const bot = botYarat(s, ombor, vositalar);
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Edith', username: 'edith_bot' };
  const yuborilgan = [];
  bot.api.config.use(async (_prev, method, payload) => {
    yuborilgan.push({ method, payload });
    if (method === 'sendMediaGroup') {
      if (albomXato) return { ok: false, error_code: 400, description: 'Bad Request: wrong file identifier' };
      return { ok: true, result: payload.media.map((m, i) => ({ message_id: 60 + i, chat: { id: payload.chat_id }, photo: [{ file_id: 'f' + i }] })) };
    }
    if (method === 'sendPhoto') return { ok: true, result: { message_id: 50, chat: { id: payload.chat_id }, photo: [{ file_id: 'F' }] } };
    return { ok: true, result: { message_id: yuborilgan.length, chat: { id: payload.chat_id } } };
  });
  return { bot, yuborilgan, d };
}
let uid = 5000;
const matnli = (text) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: 7, type: 'private' }, from: { id: 7, is_bot: false, first_name: 'X' }, text } });
async function kutShart(shart, chegara = 5000) {
  const t0 = Date.now();
  while (!shart()) {
    if (Date.now() - t0 > chegara) throw new Error(`shart ${chegara} ms ichida bajarilmadi`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
const repoIshPapkalari = (d) => (fs.existsSync(path.join(d, 'ish')) ? fs.readdirSync(path.join(d, 'ish')).filter((x) => x.startsWith('repo-')) : []);

const NAMUNALI = {
  xavf: 'past', arziydimi: 'ha', sizga: 'kerak', tekshirilgan_fayllar: ['README.md'],
  namunalar: [
    { tur: 'rasm', url: 'https://a.com/1.png', izoh: 'natija' },
    { tur: 'rasm', url: 'https://a.com/yoq.png', izoh: 'yo\'q' },
    { tur: 'video', url: 'https://youtu.be/1', izoh: 'demo video' },
    { tur: 'rasm', url: 'https://127.0.0.1/ichki.png', izoh: 'ichki' },
  ],
};

test('bot: repo namunalari — kartochka va rasm bitta albomda, tugmalar ostida, yuklanmagani kartochkada aytiladi', async () => {
  const kartaChaqiruv = [];
  const kartaYasa = (n, o) => (kartaChaqiruv.push(o), Buffer.from('PNG'));
  const { olish, chaqirilgan } = soxtaFetch({ 'https://a.com/1.png': javob(PNG, 'image/png') });
  const repoTekshir = async (r) => repoNatijaniTozala(NAMUNALI, r);
  const { bot, yuborilgan, d } = botTayyorla({ repoTekshir, kartaYasa, namunaOlish: olish });
  await bot.handleUpdate(matnli('https://github.com/x/skill'));
  await kutShart(() => yuborilgan.some((y) => y.method === 'deleteMessage'));
  // ichki manzil Claude javobidan tozalanadi — umuman so'ralmaydi; YouTube — yuklanmaydi
  assert.deepEqual(chaqirilgan, ['https://a.com/1.png', 'https://a.com/yoq.png']);
  assert.deepEqual(kartaChaqiruv, [{ namuna: { media: 1, xato: 1, tugma: 1 } }]);
  const albom = yuborilgan.find((y) => y.method === 'sendMediaGroup');
  assert.deepEqual(albom.payload.media.map((m) => m.type), ['photo', 'photo']);
  assert.ok(!yuborilgan.some((y) => y.method === 'sendPhoto'));
  const ostki = yuborilgan.find((y) => y.method === 'sendMessage' && y.payload.reply_markup);
  assert.ok(yuborilgan.indexOf(ostki) > yuborilgan.indexOf(albom));
  assert.match(ostki.payload.text, /x\/skill<\/a> — xavf/);
  const tugmalar = ostki.payload.reply_markup.inline_keyboard;
  assert.deepEqual(tugmalar.map((q) => q.map((t) => t.text)), [['📖 Batafsil', 'GitHub'], ['▶️ YouTube']]);
  assert.equal(tugmalar[1][0].url, 'https://youtu.be/1');
  assert.ok(yuborilgan.some((y) => y.method === 'editMessageText' && /Namunalar yuklanmoqda/.test(y.payload.text)));
  // «Batafsil» — namunalar ro'yxati va yuklanmaganlar soni
  const cb = { update_id: uid++, callback_query: { id: 'c', from: { id: 7, is_bot: false, first_name: 'X' }, chat_instance: 'i', data: tugmalar[0][0].callback_data, message: { message_id: 9, date: 0, chat: { id: 7, type: 'private' } } } };
  await bot.handleUpdate(cb);
  const toliq = yuborilgan.at(-1).payload.text;
  for (const k of ['Sizga: <b>🎯 kerak</b>', '🎬 Namunalar:', 'href="https://a.com/1.png"', "Yuklab bo'lmagan namunalar: 1 ta"]) assert.ok(toliq.includes(k), k);
  // vaqtinchalik namuna fayllari o'chiriladi
  assert.deepEqual(repoIshPapkalari(d), []);
});

test('bot: Telegram albomni rad etsa — kartochka qayta chiziladi va yolg\'iz yuboriladi; namunasiz repo — «topilmadi»', async () => {
  const kartaChaqiruv = [];
  const kartaYasa = (n, o) => (kartaChaqiruv.push([n.repo, o]), Buffer.from('PNG'));
  const { olish } = soxtaFetch({ 'https://a.com/1.png': javob(PNG, 'image/png') });
  const repoTekshir = async (r) => repoNatijaniTozala(r.nom === 'bosh' ? { xavf: 'past', tekshirilgan_fayllar: ['a'] } : NAMUNALI, r);
  const { bot, yuborilgan, d } = botTayyorla({ repoTekshir, kartaYasa, namunaOlish: olish }, { albomXato: true });
  await bot.handleUpdate(matnli('https://github.com/x/skill https://github.com/x/bosh'));
  await kutShart(() => yuborilgan.filter((y) => y.method === 'sendPhoto').length === 2);
  assert.deepEqual(kartaChaqiruv, [
    ['x/skill', { namuna: { media: 1, xato: 1, tugma: 1 } }],
    ['x/skill', { namuna: { media: 0, xato: 2, tugma: 1 } }],
    ['x/bosh', { namuna: { media: 0, xato: 0, tugma: 0 } }],
  ]);
  const rasmlar = yuborilgan.filter((y) => y.method === 'sendPhoto');
  assert.deepEqual(rasmlar[0].payload.reply_markup.inline_keyboard.map((q) => q.length), [2, 1]);
  assert.deepEqual(rasmlar[1].payload.reply_markup.inline_keyboard.map((q) => q.length), [2]);
  // namunasiz repoda yuklash bosqichi umuman bo'lmaydi
  assert.equal(yuborilgan.filter((y) => y.method === 'editMessageText' && /Namunalar yuklanmoqda: x\/bosh/.test(y.payload.text)).length, 0);
  await kutShart(() => repoIshPapkalari(d).length === 0);
});
