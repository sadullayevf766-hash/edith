// Bot yordamchi funksiyalari va xulqi — soxta Telegram API bilan (tarmoqsiz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileIdOl, xabarHavolasi, mediaYubor, botYarat } from '../src/bot.js';
import { Ombor } from '../src/ombor.js';

test('fileIdOl: rasm (eng kattasi), video, animatsiya, hujjat, yo\'q', () => {
  assert.equal(fileIdOl({ photo: [{ file_id: 'k' }, { file_id: 'K' }] }), 'K');
  assert.equal(fileIdOl({ video: { file_id: 'v' } }), 'v');
  assert.equal(fileIdOl({ animation: { file_id: 'a' } }), 'a');
  assert.equal(fileIdOl({ document: { file_id: 'd' } }), 'd');
  assert.equal(fileIdOl({}), null);
});

test('xabarHavolasi: ommaviy, yopiq kanal, noma\'lum', () => {
  assert.equal(xabarHavolasi({ username: 'kanal' }, 5), 'https://t.me/kanal/5');
  assert.equal(xabarHavolasi({ id: -1001234 }, 7), 'https://t.me/c/1234/7');
  assert.equal(xabarHavolasi({ id: 99 }, 7), null);
});

function soxtaApi() {
  const chaqiruvlar = [];
  let n = 0;
  const xabar = (tur) => ({ message_id: ++n, chat: { id: -100, username: 'k' }, ...(tur === 'video' ? { video: { file_id: 'v' + n } } : { photo: [{ file_id: 'p' + n }] }) });
  return {
    chaqiruvlar,
    sendPhoto: async (c, f, o) => (chaqiruvlar.push(['photo', c, o.caption]), xabar('rasm')),
    sendVideo: async (c, f, o) => (chaqiruvlar.push(['video', c, o.caption]), xabar('video')),
    sendMediaGroup: async (c, media) => (chaqiruvlar.push(['group', c, media.length, media[0].caption]), media.map((m) => xabar(m.type === 'video' ? 'video' : 'rasm'))),
    sendMessage: async (c, t) => (chaqiruvlar.push(['msg', c, t]), { message_id: ++n, chat: { id: c } }),
  };
}

test('mediaYubor: bitta rasm izoh bilan', async () => {
  const api = soxtaApi();
  const r = await mediaYubor(api, 1, [{ yol: 'a.jpg', tur: 'rasm' }], 'izoh');
  assert.deepEqual(api.chaqiruvlar, [['photo', 1, 'izoh']]);
  assert.deepEqual(r.fileIdlar, ['p1']);
});

test('mediaYubor: bitta video file_id bilan qayta yuboriladi', async () => {
  const api = soxtaApi();
  await mediaYubor(api, 1, [{ yol: 'a.mp4', tur: 'video', fileId: 'eski' }], 'i');
  assert.equal(api.chaqiruvlar[0][0], 'video');
});

test('mediaYubor: 12 ta fayl — 2 guruh, izoh faqat birinchisida; uzun matn alohida', async () => {
  const api = soxtaApi();
  const fayllar = Array.from({ length: 12 }, (_, i) => ({ yol: `${i}.jpg`, tur: i % 3 ? 'rasm' : 'video' }));
  const r = await mediaYubor(api, 1, fayllar, 'qisqa');
  assert.deepEqual(api.chaqiruvlar.map((c) => c.slice(0, 4)), [['group', 1, 10, 'qisqa'], ['group', 1, 2, undefined]]);
  assert.equal(r.fileIdlar.length, 12);
  const api2 = soxtaApi();
  await mediaYubor(api2, 1, fayllar.slice(0, 2), 'u'.repeat(1500));
  assert.deepEqual(api2.chaqiruvlar.map((c) => c[0]), ['group', 'msg']);
  assert.equal(api2.chaqiruvlar[0][3], undefined);
});

test('mediaYubor: media yo\'q — faqat matn', async () => {
  const api = soxtaApi();
  const r = await mediaYubor(api, 1, [], 'faqat matn');
  assert.deepEqual(api.chaqiruvlar, [['msg', 1, 'faqat matn']]);
  assert.ok(r.birinchi);
});

// ---- Bot xulqi: soxta yangilanishlar bilan ----
function botTayyorla({ egasiId = 7, vositalar = {} } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'edith-bot-'));
  const ombor = new Ombor(path.join(d, 'holat.json'));
  const s = { token: '1:x', egasiId, kanalId: null, dataDir: d, cookies: null, python: 'p', claude: 'c', claudeVaqt: 1000, yuklashVaqt: 1000 };
  const bot = botYarat(s, ombor, vositalar);
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Edith', username: 'edith_bot' };
  const yuborilgan = [];
  bot.api.config.use(async (_prev, method, payload) => {
    yuborilgan.push({ method, payload });
    if (method === 'sendMediaGroup') return { ok: true, result: payload.media.map((m, i) => ({ message_id: 100 + i, chat: { id: payload.chat_id }, photo: [{ file_id: 'f' + i }] })) };
    if (method === 'getFile') return { ok: true, result: { file_id: payload.file_id, file_path: 'videos/' + payload.file_id + '.mp4' } };
    if (method === 'sendPhoto') return { ok: true, result: { message_id: 50, chat: { id: payload.chat_id, username: 'kanal' }, photo: [{ file_id: 'F' }] } };
    return { ok: true, result: { message_id: 1, chat: { id: payload.chat_id } } };
  });
  return { bot, ombor, yuborilgan, d };
}

let uid = 1;
const matnli = (from, text, qoshimcha = {}) => ({
  update_id: uid++,
  message: { message_id: uid, date: 0, chat: { id: from, type: 'private' }, from: { id: from, is_bot: false, first_name: 'X' }, text, ...qoshimcha },
});
const kut = (ms = 30) => new Promise((r) => setTimeout(r, ms));
// Navbatdagi ish tugashini belgilangan vaqt emas, shart bilan kutadi (band kompyuterda yolg'on qizil bo'lmasin)
async function kutShart(shart, chegara = 5000) {
  const t0 = Date.now();
  while (!shart()) {
    if (Date.now() - t0 > chegara) throw new Error(`shart ${chegara} ms ichida bajarilmadi`);
    await kut(10);
  }
}

test('bot: begonaga javob yo\'q; egasi yo\'q bo\'lsa /start ID ni aytadi', async () => {
  const { bot, yuborilgan } = botTayyorla();
  await bot.handleUpdate(matnli(999, 'salom'));
  assert.equal(yuborilgan.length, 0);
  const b2 = botTayyorla({ egasiId: null });
  await b2.bot.handleUpdate(matnli(555, '/start', { entities: [{ type: 'bot_command', offset: 0, length: 6 }] }));
  assert.match(b2.yuborilgan[0].payload.text, /EGASI_ID=555/);
  await b2.bot.handleUpdate(matnli(555, 'boshqa'));
  assert.equal(b2.yuborilgan.length, 1);
});

test('bot: kanaldan forward — kanal eslab qolinadi', async () => {
  const { bot, ombor, yuborilgan } = botTayyorla();
  await bot.handleUpdate(matnli(7, 'post', { forward_origin: { type: 'channel', chat: { id: -100555, title: 'Kanal', type: 'channel' }, message_id: 3, date: 0 } }));
  assert.equal(ombor.kanalId, -100555);
  assert.match(yuborilgan[0].payload.text, /Kanal eslab qolindi/);
});

test('bot: egasi kanalga admin qilsa — kanal ulanadi', async () => {
  const { bot, ombor } = botTayyorla();
  await bot.handleUpdate({
    update_id: uid++,
    my_chat_member: {
      chat: { id: -100777, type: 'channel', title: 'K' },
      from: { id: 7, is_bot: false, first_name: 'X' },
      date: 0,
      old_chat_member: { status: 'left', user: { id: 1 } },
      new_chat_member: { status: 'administrator', user: { id: 1 } },
    },
  });
  assert.equal(ombor.kanalId, -100777);
});

test('bot: oddiy savol — Claude suhbatiga ketadi, sessiya saqlanadi', async () => {
  let sorov;
  const sora = async (o) => ((sorov = o), { matn: 'javob', sessiya: 'S1' });
  const { bot, ombor, yuborilgan } = botTayyorla({ vositalar: { sora } });
  await bot.handleUpdate(matnli(7, 'Kvant kompyuter nima?'));
  await kutShart(() => yuborilgan.some((y) => y.method === 'sendMessage' && y.payload.text === 'javob'));
  assert.equal(sorov.sorov, 'Kvant kompyuter nima?');
  assert.equal(ombor.sessiya, 'S1');
  assert.ok(yuborilgan.some((y) => y.method === 'sendMessage' && y.payload.text === 'javob'));
});

test('bot: eski sessiya topilmasa — yangi sessiya bilan qayta uriniladi', async () => {
  let n = 0;
  const sora = async (o) => {
    n++;
    if (o.sessiya) throw Object.assign(new Error('x'), { tafsilot: 'No conversation found with session ID' });
    return { matn: 'ok', sessiya: 'S2' };
  };
  const { bot, ombor } = botTayyorla({ vositalar: { sora } });
  ombor.sessiya = 'eski';
  await bot.handleUpdate(matnli(7, 'savol'));
  await kutShart(() => ombor.sessiya === 'S2');
  assert.equal(n, 2);
  assert.equal(ombor.sessiya, 'S2');
});

test('bot: Instagram havolasi — yuklash, tahlil, ko\'rib chiqish, kanalga joylash', async () => {
  const yukla = async (havola, o) => {
    fs.mkdirSync(o.papka, { recursive: true });
    const f = path.join(o.papka, '01.jpg');
    fs.writeFileSync(f, 'x');
    return { fayllar: [{ yol: f, tur: 'rasm', hajm: 1 }], muallif: 'ali', matn: 'caption', havola };
  };
  const tahlilQil = async () => ({
    sarlavha: 'Sarlavha', xulosa: 'Xulosa', muhim: ['m1'], teglar: ['tag'], eslatma: '',
    foydasi: 'Reels tez yasaysiz', ishlatish: ['npx o\'rnat'], sizga: 'kerak', sizgaSabab: 'Sizda yo\'q', oxshashi: ['Remotion'],
  });
  const { bot, ombor, yuborilgan } = botTayyorla({ vositalar: { yukla, tahlilQil } });
  await bot.handleUpdate(matnli(7, 'https://www.instagram.com/p/ABC/?igsh=1'));
  await kutShart(() => yuborilgan.some((y) => y.method === 'sendMessage' && y.payload.reply_markup));
  // Asosiy natija — egasining o'zi uchun (qaror 12): kanal posti matni, teglar va «Kanalga joylaymi?» emas
  const egasiga = yuborilgan.find((y) => y.method === 'sendPhoto');
  for (const k of ['<b>Sarlavha</b>', 'Sizga: <b>🎯 kerak</b> — Sizda yo\'q', '💡 Reels tez yasaysiz', '🔁 Sizda bor: Remotion', 'Manba</a> · @ali']) assert.ok(egasiga.payload.caption.includes(k), k);
  assert.ok(!/#tag|npx/.test(egasiga.payload.caption), 'teglar va qadamlar qisqa izohda bo\'lmasin');
  const natija = yuborilgan.find((y) => y.method === 'sendMessage' && y.payload.reply_markup);
  assert.equal(natija.payload.text, '👆 Siz uchun tahlil.');
  const tugmalar = natija.payload.reply_markup.inline_keyboard;
  assert.deepEqual(tugmalar.map((q) => q.map((t) => t.text)), [['📖 Batafsil'], ['📤 Kanalga', '🗑 Kerak emas']]);
  const id = Object.keys(ombor.d.qoralamalar)[0];
  assert.ok(id);
  assert.match(ombor.qoralama(id).matn, /Sarlavha[\s\S]*@ali[\s\S]*#tag/);
  const cbq = (data) => ({ update_id: uid++, callback_query: { id: 'cb', from: { id: 7, is_bot: false, first_name: 'X' }, chat_instance: 'i', data, message: { message_id: 9, date: 0, chat: { id: 7, type: 'private' } } } });
  // «Batafsil» — xulosa, qanday ishlatiladi, muhim bandlar
  await bot.handleUpdate(cbq(tugmalar[0][0].callback_data));
  assert.match(yuborilgan.at(-1).payload.text, /Xulosa[\s\S]*Qanday ishlatiladi:\n1\. npx o'rnat[\s\S]*• m1/);
  // Hali hech narsa kanalga ketmagan; «📤 Kanalga» — avval kanal posti ko'rsatiladi, keyin tasdiq so'raladi
  assert.equal(yuborilgan.filter((y) => /Kanalga joylaymi/.test(y.payload.text || '')).length, 0);
  const oldin = yuborilgan.length;
  await bot.handleUpdate(cbq(`p:${id}`));
  const korish = yuborilgan.slice(oldin);
  assert.ok(korish.some((y) => y.method === 'sendPhoto' && /#tag/.test(y.payload.caption)), 'kanal posti ko\'rsatilmadi');
  const savol = korish.find((y) => y.method === 'sendMessage' && y.payload.reply_markup);
  assert.match(savol.payload.text, /Kanal hali ulanmagan[\s\S]*Kanalga joylaymi/);
  assert.equal(savol.payload.reply_markup.inline_keyboard[0][0].callback_data, `k:${id}`);

  ombor.kanalId = -100999;
  const papka = ombor.qoralama(id).papka;
  await bot.handleUpdate({
    update_id: uid++,
    callback_query: { id: 'cb', from: { id: 7, is_bot: false, first_name: 'X' }, chat_instance: 'i', data: `k:${id}`, message: { message_id: 9, date: 0, chat: { id: 7, type: 'private' } } },
  });
  const kanalga = yuborilgan.filter((y) => y.payload.chat_id === -100999);
  assert.equal(kanalga.length, 1);
  assert.equal(kanalga[0].payload.photo, 'F'); // ko'rib chiqishda olingan file_id qayta ishlatiladi
  assert.equal(ombor.qoralama(id), null);
  assert.ok(ombor.joylanganmi('https://www.instagram.com/p/ABC/'));
  assert.equal(fs.existsSync(papka), false);
});

test('bot: video tayyorlanadi va o\'lchami, muqovasi bilan yuboriladi', async () => {
  const yukla = async (havola, o) => {
    fs.mkdirSync(o.papka, { recursive: true });
    const f = path.join(o.papka, '01.mp4');
    fs.writeFileSync(f, 'x');
    return { fayllar: [{ yol: f, tur: 'video', hajm: 1 }], muallif: 'v', matn: 'm', havola };
  };
  let tayyorlangan = 0;
  const videoTayyorla = async (yol) => {
    tayyorlangan++;
    const muqova = yol + '.jpg';
    fs.writeFileSync(muqova, 'j');
    return { yol, eni: 1080, boyi: 1920, davom: 22, muqova, hajm: 5, ogirildi: true };
  };
  const kadrlarAjrat = async () => [];
  const tahlilQil = async () => ({ sarlavha: 'S', xulosa: 'X', muhim: [], teglar: [], eslatma: '' });
  const { bot, yuborilgan } = botTayyorla({ vositalar: { yukla, videoTayyorla, kadrlarAjrat, tahlilQil } });
  await bot.handleUpdate(matnli(7, 'https://www.instagram.com/reel/VID/'));
  await kutShart(() => yuborilgan.some((y) => y.method === 'sendMessage' && y.payload.reply_markup));
  assert.equal(tayyorlangan, 1);
  const v = yuborilgan.find((y) => y.method === 'sendVideo');
  assert.ok(v, 'sendVideo chaqirilmadi');
  assert.deepEqual([v.payload.width, v.payload.height, v.payload.duration, v.payload.supports_streaming], [1080, 1920, 22, true]);
  assert.ok(v.payload.thumbnail, 'muqova yo\'q');
});

test('bot: tahlil yiqilsa ham post yo\'qolmaydi; yuklash xatosi xabar qilinadi', async () => {
  const yukla = async (havola, o) => {
    if (havola.includes('YOQ')) throw Object.assign(new Error('Post topilmadi.'), { sabab: 'topilmadi' });
    fs.mkdirSync(o.papka, { recursive: true });
    return { fayllar: [], muallif: null, matn: 'asl matn', havola };
  };
  const tahlilQil = async () => {
    throw new Error('Claude\'ga kirish muddati tugagan');
  };
  const { bot, ombor, yuborilgan } = botTayyorla({ vositalar: { yukla, tahlilQil } });
  await bot.handleUpdate(matnli(7, 'https://instagram.com/reel/BOR/ https://instagram.com/p/YOQ/'));
  await kutShart(
    () => yuborilgan.some((y) => /Tahlil bo'lmadi/.test(y.payload.text || '')) && yuborilgan.some((y) => y.method === 'editMessageText' && /Post topilmadi/.test(y.payload.text)),
  );
  const q = Object.values(ombor.d.qoralamalar)[0];
  assert.match(q.matn, /asl matn/);
  assert.ok(yuborilgan.some((y) => /Tahlil bo'lmadi/.test(y.payload.text || '')));
  assert.ok(yuborilgan.some((y) => y.method === 'editMessageText' && /Post topilmadi/.test(y.payload.text)));
});

test('bot: matnni tahrirlash va bekor qilish', async () => {
  const { bot, ombor, yuborilgan } = botTayyorla();
  ombor.qoralamaQosh({ id: 'ab12', havola: 'H', post: { muallif: 'u', havola: 'H' }, tahlil: { teglar: ['t'] }, matn: 'eski', fayllar: [], papka: path.join(os.tmpdir(), 'yoq-papka'), yaratildi: Date.now() });
  const cb = (data) => ({ update_id: uid++, callback_query: { id: 'c', from: { id: 7, is_bot: false, first_name: 'X' }, chat_instance: 'i', data, message: { message_id: 9, date: 0, chat: { id: 7, type: 'private' } } } });
  await bot.handleUpdate(cb('t:ab12'));
  await bot.handleUpdate(matnli(7, 'Mening yangi matnim'));
  assert.match(ombor.qoralama('ab12').matn, /Mening yangi matnim[\s\S]*@u[\s\S]*#t/);
  await bot.handleUpdate(cb('b:ab12'));
  assert.equal(ombor.qoralama('ab12'), null);
  await bot.handleUpdate(cb('k:ab12'));
  assert.ok(yuborilgan.some((y) => y.method === 'answerCallbackQuery' && /endi yo'q/.test(y.payload.text || '')));
});

test('bot: profil havolasi — tushuntirish beriladi, suhbatga ketmaydi', async () => {
  let chaqirildi = false;
  const { bot, yuborilgan } = botTayyorla({ vositalar: { sora: async () => ((chaqirildi = true), { matn: '' }) } });
  await bot.handleUpdate(matnli(7, 'https://instagram.com/natgeo'));
  await kut();
  assert.equal(chaqirildi, false);
  assert.match(yuborilgan[0].payload.text, /profil havolasi/);
});

test('bot: to\'g\'ridan yuborilgan video — Telegram\'dan yuklanadi va Instagram posti kabi egasi uchun tahlil qilinadi', async () => {
  const olingan = [];
  const telegramFetch = async (url) => (olingan.push(url), { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode('mp4').buffer });
  let yuklaChaqirildi = 0;
  const yukla = async () => (yuklaChaqirildi++, { fayllar: [] });
  const tahlilda = [];
  const tahlilQil = async (post, rasmlar, videoBor) => (tahlilda.push({ post, rasmlar, videoBor }), { sarlavha: 'Video S', xulosa: 'X', muhim: [], teglar: [], eslatma: '' });
  const kadrlarAjrat = async (yol) => [yol + '.k1.jpg', yol + '.k2.jpg'];
  const videoTayyorla = async (yol) => ({ yol, eni: 720, boyi: 1280, davom: 9, muqova: null, hajm: 3 });
  const { bot, ombor, yuborilgan } = botTayyorla({ vositalar: { yukla, tahlilQil, kadrlarAjrat, videoTayyorla, telegramFetch } });

  await bot.handleUpdate(matnli(7, undefined, { video: { file_id: 'VID1', file_unique_id: 'u', width: 1, height: 1, duration: 9, file_size: 3 }, caption: 'bu skill' }));
  await kutShart(() => Object.keys(ombor.d.qoralamalar).length === 1 && yuborilgan.some((y) => y.method === 'sendVideo'));
  assert.equal(yuklaChaqirildi, 0, 'Instagram yuklovchisi chaqirilmasligi kerak');
  assert.deepEqual(olingan, ['https://api.telegram.org/file/bot1:x/videos/VID1.mp4']);
  const t = tahlilda[0];
  assert.equal(t.videoBor, true);
  assert.equal(t.post.havola, null);
  assert.equal(t.post.matn, 'bu skill');
  assert.equal(t.rasmlar.length, 2);
  assert.ok(fs.existsSync(t.post.fayllar[0].yol), 'video diskka saqlanmadi');
  const v = yuborilgan.find((y) => y.method === 'sendVideo');
  assert.match(v.payload.caption, /Video S/);
  assert.equal(Object.values(ombor.d.qoralamalar)[0].havola, null);
});

test('bot: video 20 MB dan katta — rad etiladi; dumaloq va hujjat-video ham olinadi; oddiy hujjat suhbatga ketadi', async () => {
  const olingan = [];
  const telegramFetch = async (url) => (olingan.push(url), { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(2) });
  const tahlilQil = async () => ({ sarlavha: 'S', xulosa: 'X', muhim: [], teglar: [], eslatma: '' });
  const kadrlarAjrat = async () => [];
  const videoTayyorla = async (yol) => ({ yol, eni: 1, boyi: 1, davom: 1, muqova: null, hajm: 2 });
  let suhbatSorovi = null;
  const sora = async (o) => ((suhbatSorovi = o.sorov), { matn: 'javob', sessiya: 's' });
  const { bot, ombor, yuborilgan } = botTayyorla({ vositalar: { tahlilQil, kadrlarAjrat, videoTayyorla, telegramFetch, sora } });

  await bot.handleUpdate(matnli(7, undefined, { video: { file_id: 'KATTA', file_unique_id: 'u', width: 1, height: 1, duration: 1, file_size: 21 * 1024 * 1024 } }));
  assert.ok(yuborilgan.some((y) => /20 MB dan katta/.test(y.payload.text || '')));
  assert.equal(olingan.length, 0);

  await bot.handleUpdate(matnli(7, undefined, { video_note: { file_id: 'DUM', file_unique_id: 'u', length: 1, duration: 1 } }));
  await bot.handleUpdate(matnli(7, undefined, { document: { file_id: 'HUJ', file_unique_id: 'u', file_name: 'klip.mov', mime_type: 'video/quicktime' } }));
  await kutShart(() => Object.keys(ombor.d.qoralamalar).length === 2);
  assert.ok(olingan.some((u) => u.includes('DUM')) && olingan.some((u) => u.includes('HUJ')));

  await bot.handleUpdate(matnli(7, undefined, { document: { file_id: 'PDF', file_unique_id: 'u', file_name: 'a.pdf', mime_type: 'application/pdf' }, caption: 'oqi' }));
  await kutShart(() => suhbatSorovi !== null);
  assert.match(suhbatSorovi, /oqi/);
  assert.match(suhbatSorovi, /fayllar\/\d+_a\.pdf/);
  assert.equal(Object.keys(ombor.d.qoralamalar).length, 2);
});
