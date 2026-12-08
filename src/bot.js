// Edith Telegram boti: Instagram havolasi → yuklash → egasi uchun tahlil (asosiy) → ixtiyoriy: ko'rib chiqish → kanal.
// Boshqa har qanday xabar → Claude bilan erkin suhbat va tadqiqot (internet qidiruvi bilan).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Bot, InlineKeyboard, InputFile, InputMediaBuilder } from 'grammy';
import { havolalarniTop } from './havola.js';
import { yukla as yuklaAsl } from './yuklash.js';
import { kadrlarAjrat as kadrlarAsl } from './kadr.js';
import { videoTayyorla as videoAsl } from './video.js';
import { tahlilQil as tahlilAsl, tahlilniTozala } from './tahlil.js';
import { sora as soraAsl } from './claude.js';
import { githubHavolalar, repoTekshir as repoAsl, repoHisoboti, repoQisqaIzoh } from './repo.js';
import { repoKartaSvg, pngYasa } from './karta.js';
import { namunalarniTayyorla } from './namuna.js';
import { postMatni, egasiMatni, izohniBol, matnniBol, guruhla, html } from './post.js';
import { Navbat } from './navbat.js';
import { claudeTokenHolati } from './sozlama.js';

export const YUKLASH_CHEGARASI = 50 * 1024 * 1024; // Bot API orqali yuborish chegarasi
export const TELEGRAM_OLISH_CHEGARASI = 20 * 1024 * 1024; // Bot API orqali faylni yuklab olish chegarasi (getFile)
const QORALAMA_YOSHI = 3 * 24 * 3600 * 1000;
export const REPO_CHEGARASI = 5; // bitta postdan ko'pi bilan shuncha repo tekshiriladi (har biri bir necha daqiqa)

export const SUHBAT_TIZIMI =
  'Sen Edith — egangning shaxsiy tadqiqotchi yordamchisisan. Erkin fikrlaysan: savolni chuqur tushun, ' +
  'kerak bo\'lsa WebSearch va WebFetch bilan internetdan izla, manbalarni solishtir, faktni taxmindan ajrat ' +
  'va manba havolalarini ko\'rsat. Bilmasang — bilmayman de. Javob Telegram uchun: qisqa xatboshilar, ' +
  'Markdown jadvallar va sarlavhalarsiz. Til — o\'zbek (lotin), egang boshqa tilda yozsa o\'sha tilda.';

const yordamMatni = () =>
  [
    '<b>Edith</b> — shaxsiy tadqiqotchingiz.',
    '',
    '📥 <b>Instagram havolasini yuboring</b> (post, karusel, reels, story) — siz uchun tahlil qilaman: bu nima, ' +
      'qanday foydasi bor, qanday ishlatiladi, sizga kerakmi. Xohlasangiz «📤 Kanalga» bilan kanalga ham joylayman.',
    '💬 <b>Istalgan savol yozing</b> — internetdan izlab, tahlil qilib javob beraman.',
    "🔒 <b>GitHub havolasini yuboring</b> (skill, plagin, dastur) — kodini o'qib, xavfsizmi va foydalanishga arziydimi aytaman. " +
      "Instagram postida repo bo'lsa — buni o'zim qilaman.",
    '🎬 <b>Videoni o\'zini yuboring</b> (≤ 20 MB, izoh ixtiyoriy) — Instagram posti kabi siz uchun tahlil qilaman.',
    '🖼 <b>Rasm yoki fayl yuboring</b> (izoh bilan) — ichini tahlil qilaman.',
    '',
    '/yangi — yangi suhbat (eski kontekst unutiladi)',
    '/kanal — kanal holati',
    '/holat — navbat va sozlamalar',
  ].join('\n');

/** Bitta media elementining Telegram'dagi file_id sini qaytaradi. */
export function fileIdOl(xabar) {
  if (xabar.photo?.length) return xabar.photo[xabar.photo.length - 1].file_id;
  if (xabar.video) return xabar.video.file_id;
  if (xabar.animation) return xabar.animation.file_id;
  if (xabar.document) return xabar.document.file_id;
  return null;
}

/** Kanal xabariga havola (ommaviy kanalda — t.me/<nom>/<id>, yopiqda — t.me/c/<id>/<id>). */
export function xabarHavolasi(chat, xabarId) {
  if (chat?.username) return `https://t.me/${chat.username}/${xabarId}`;
  const id = String(chat?.id ?? '');
  if (id.startsWith('-100')) return `https://t.me/c/${id.slice(4)}/${xabarId}`;
  return null;
}

/**
 * Media fayllarni (va kerak bo'lsa alohida matnni) chatga yuboradi.
 * @returns {Promise<{fileIdlar: string[], birinchi: any}>}
 */
export async function mediaYubor(api, chatId, fayllar, matn) {
  const { izoh, alohida } = izohniBol(matn);
  const manba = (f) => f.fileId || new InputFile(f.yol);
  // Video o'lchami va muqovasi — Telegram videoni to'g'ri nisbatda ko'rsatishi uchun (file_id bilan qayta yuborishda kerak emas)
  const videoO = (f) => {
    const o = { supports_streaming: true };
    if (f.fileId) return o;
    if (f.eni && f.boyi) Object.assign(o, { width: f.eni, height: f.boyi });
    if (f.davom) o.duration = f.davom;
    if (f.muqova) o.thumbnail = new InputFile(f.muqova);
    return o;
  };
  const fileIdlar = [];
  let birinchi = null;
  if (fayllar.length === 1) {
    const f = fayllar[0];
    const o = { caption: izoh || undefined, parse_mode: 'HTML' };
    const x = f.tur === 'video' ? await api.sendVideo(chatId, manba(f), { ...o, ...videoO(f) }) : await api.sendPhoto(chatId, manba(f), o);
    fileIdlar.push(fileIdOl(x));
    birinchi = x;
  } else if (fayllar.length > 1) {
    for (const [gi, guruh] of guruhla(fayllar).entries()) {
      const media = guruh.map((f, i) => {
        const o = gi === 0 && i === 0 && izoh ? { caption: izoh, parse_mode: 'HTML' } : {};
        return f.tur === 'video' ? InputMediaBuilder.video(manba(f), { ...o, ...videoO(f) }) : InputMediaBuilder.photo(manba(f), o);
      });
      const xlar = await api.sendMediaGroup(chatId, media);
      for (const x of xlar) fileIdlar.push(fileIdOl(x));
      if (!birinchi) birinchi = xlar[0];
    }
  }
  if (alohida || !fayllar.length) {
    const x = await api.sendMessage(chatId, alohida || matn, { parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
    if (!birinchi) birinchi = x;
  }
  return { fileIdlar, birinchi };
}

/** Namuna sahifasi tugmasining nomi (xizmat bo'yicha). */
export function tugmaNomi(url) {
  let xost = '';
  try {
    xost = new URL(url).hostname.toLowerCase();
  } catch {
    /* noto'g'ri manzil — umumiy nom */
  }
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(xost)) return '▶️ YouTube';
  if (/(^|\.)(x\.com|twitter\.com)$/.test(xost)) return '▶️ X';
  if (/(^|\.)vimeo\.com$/.test(xost)) return '▶️ Vimeo';
  return '🌐 Demo';
}

/** Yuklangan namuna → albom elementi (video o'lchami va muqovasi bilan). */
function namunaMedia(f) {
  if (f.tur !== 'video') return InputMediaBuilder.photo(new InputFile(f.yol));
  const o = { supports_streaming: true };
  if (f.eni && f.boyi) Object.assign(o, { width: f.eni, height: f.boyi });
  if (f.davom) o.duration = f.davom;
  if (f.muqova) o.thumbnail = new InputFile(f.muqova);
  return InputMediaBuilder.video(new InputFile(f.yol), o);
}

function papkaniOchir(papka) {
  try {
    fs.rmSync(papka, { recursive: true, force: true });
  } catch (e) {
    console.error(`[tozalash] ${papka}: ${e.message}`);
  }
}

/**
 * @param {ReturnType<import('./sozlama.js').sozlamaOl>} s
 * @param {import('./ombor.js').Ombor} ombor
 * @param {{yukla?, kadrlarAjrat?, tahlilQil?, sora?}} [vositalar] — sinov uchun almashtirish
 */
export function botYarat(s, ombor, vositalar = {}) {
  const yukla = vositalar.yukla || yuklaAsl;
  const kadrlarAjrat = vositalar.kadrlarAjrat || kadrlarAsl;
  const tahlilQil = vositalar.tahlilQil || tahlilAsl;
  const sora = vositalar.sora || soraAsl;
  const videoTayyorla = vositalar.videoTayyorla || videoAsl;
  const repoTekshir = vositalar.repoTekshir || repoAsl;
  const kartaYasa = vositalar.kartaYasa || ((n, o) => pngYasa(repoKartaSvg(n, o)));
  const namunaOlish = vositalar.namunaOlish; // sinovda soxta fetch; yo'q bo'lsa — xavfsiz https (src/namuna.js)
  const telegramFetch = vositalar.telegramFetch || ((url) => fetch(url)); // Telegram fayl serveri (sinovda soxta)
  const batafsil = new Map(); // hisobotId → to'liq hisobot («📖 Batafsil» tugmasi uchun; qayta ishga tushganda unutiladi)

  const bot = new Bot(s.token);
  const postNavbat = new Navbat();
  const suhbatNavbat = new Navbat();
  const repoNavbat = new Navbat();
  const ishDir = path.join(s.dataDir, 'ish');
  const suhbatDir = path.join(s.dataDir, 'suhbat');
  fs.mkdirSync(path.join(suhbatDir, 'fayllar'), { recursive: true });
  const repoDir = path.join(s.dataDir, 'repo'); // bo'sh papka — repo tekshiruvida Claude'ning ish joyi
  fs.mkdirSync(repoDir, { recursive: true });
  let tahrirKutilmoqda = null; // qoralama id

  const kanal = () => ombor.kanalId || s.kanalId;

  // ---- Faqat egasi ----
  bot.use(async (ctx, keyingi) => {
    // Kanalga qo'shilganda egasi qo'shgan bo'lsa — kanalni o'zi eslab qoladi
    if (ctx.myChatMember) {
      const m = ctx.myChatMember;
      if (s.egasiId && m.from.id === s.egasiId && m.chat.type === 'channel' && m.new_chat_member.status === 'administrator') {
        ombor.kanalId = m.chat.id;
        await ctx.api.sendMessage(s.egasiId, `✅ Kanal ulandi: <b>${html(m.chat.title)}</b>`, { parse_mode: 'HTML' });
      }
      return;
    }
    const kim = ctx.from?.id;
    if (!kim || ctx.chat?.type !== 'private') return;
    if (!s.egasiId) {
      if (ctx.message?.text?.startsWith('/start')) {
        await ctx.reply(
          `Sizning Telegram ID: <code>${kim}</code>\n\n.env fayliga <code>EGASI_ID=${kim}</code> qatorini qo'shib, botni qayta ishga tushiring. Shundan keyin bot faqat sizga xizmat qiladi.`,
          { parse_mode: 'HTML' },
        );
      }
      return;
    }
    if (kim !== s.egasiId) return; // begonalarga javob yo'q
    return keyingi();
  });

  bot.command(['start', 'yordam', 'help'], (ctx) => ctx.reply(yordamMatni(), { parse_mode: 'HTML' }));

  bot.command('yangi', async (ctx) => {
    ombor.sessiya = null;
    tahrirKutilmoqda = null;
    await ctx.reply('🆕 Yangi suhbat boshlandi.');
  });

  bot.command('kanal', async (ctx) => {
    const k = kanal();
    if (!k) {
      return ctx.reply(
        'Kanal hali ulanmagan. Ikki yo\'l:\n1) Kanalingizdagi istalgan postni menga forward qiling, yoki\n2) Meni kanalga admin qilib qayta qo\'shing.',
      );
    }
    try {
      const c = await ctx.api.getChat(k);
      const men = await ctx.api.getChatMember(k, ctx.me.id);
      const yoza = men.status === 'administrator' && men.can_post_messages !== false;
      await ctx.reply(`📢 Kanal: <b>${html(c.title)}</b>\nPost yozish huquqi: ${yoza ? '✅ bor' : '❌ yo\'q'}`, { parse_mode: 'HTML' });
    } catch (e) {
      await ctx.reply(`❌ Kanalga ulanib bo'lmadi: ${e.description || e.message}`);
    }
  });

  bot.command('holat', async (ctx) => {
    const q = Object.keys(ombor.d.qoralamalar).length;
    await ctx.reply(
      [
        `📥 Post navbatida: ${postNavbat.kutmoqda}`,
        `💬 Suhbat navbatida: ${suhbatNavbat.kutmoqda}`,
        `🔒 Repo tekshiruvi navbatida: ${repoNavbat.kutmoqda}`,
        `📝 Ko'rib chiqilmagan qoralamalar: ${q}`,
        `📢 Kanal: ${kanal() ? 'ulangan' : 'ulanmagan'}`,
        `🍪 Instagram cookie: ${s.cookies && fs.existsSync(s.cookies) ? 'bor' : 'yo\'q'}`,
        `🧠 Suhbat konteksti: ${ombor.sessiya ? 'davom etmoqda' : 'yangi'}`,
        `🔑 Claude tokeni: ${{ ok: 'bor', yoq: ".env da yo'q", 'shakl-xato': "❌ noto'g'ri shaklda" }[claudeTokenHolati()]}`,
      ].join('\n'),
    );
  });

  // ---- Instagram postini qayta ishlash ----
  // `olish` berilsa (Telegram'ga to'g'ridan yuborilgan video) — Instagram'dan yuklash o'rniga shu ishlatiladi
  async function postniIshla(chatId, h, olish = null) {
    const nom = h.havola || h.nom;
    const holat = await bot.api.sendMessage(chatId, `⏳ Navbatda: ${nom}`, { link_preview_options: { is_disabled: true } });
    const yangila = (m) => bot.api.editMessageText(chatId, holat.message_id, m, { link_preview_options: { is_disabled: true } }).catch(() => {});
    const id = crypto.randomBytes(4).toString('hex');
    const papka = path.join(ishDir, id);
    try {
      await yangila(`📥 Yuklanmoqda: ${nom}`);
      const post = olish
        ? await olish(path.join(papka, 'media'))
        : await yukla(h.havola, { python: s.python, cookies: s.cookies, papka: path.join(papka, 'media'), vaqt: s.yuklashVaqt });

      const videolar = post.fayllar.filter((f) => f.tur === 'video');
      if (videolar.length) {
        await yangila(`🎞 Video tayyorlanmoqda (${videolar.length} ta)…`);
        for (const f of videolar) {
          const v = await videoTayyorla(f.yol);
          Object.assign(f, { yol: v.yol, hajm: v.hajm, eni: v.eni, boyi: v.boyi, davom: v.davom, muqova: v.muqova });
        }
      }
      await yangila(`🧠 Tahlil qilinmoqda (${post.fayllar.length} ta fayl)…`);
      const rasmlar = [];
      for (const f of post.fayllar) {
        if (f.tur === 'rasm') rasmlar.push(f.yol);
        else rasmlar.push(...(await kadrlarAjrat(f.yol, path.join(papka, 'kadrlar'), { soni: post.fayllar.length > 3 ? 2 : 4 })));
      }
      const videoBor = post.fayllar.some((f) => f.tur === 'video');
      let tahlil;
      let tahlilXatosi = null;
      try {
        tahlil = await tahlilQil(post, rasmlar, videoBor, { claude: s.claude, model: s.claudeModel, vaqt: s.claudeVaqt, ishPapka: papka });
      } catch (e) {
        // Tahlil yiqilsa ham post yo'qolmaydi — asl matn bilan ko'rib chiqishga beriladi
        tahlilXatosi = e.message;
        tahlil = tahlilniTozala(null, post.matn);
      }

      const yuboriladi = post.fayllar.filter((f) => f.hajm <= YUKLASH_CHEGARASI);
      const kattalar = post.fayllar.length - yuboriladi.length;
      const matn = postMatni(post, tahlil); // faqat ixtiyoriy kanal posti uchun
      const egasi = egasiMatni(post, tahlil); // asosiy natija — egasining o'zi uchun (qaror 12)

      const { fileIdlar } = await mediaYubor(bot.api, chatId, yuboriladi, egasi.qisqa);
      yuboriladi.forEach((f, i) => (f.fileId = fileIdlar[i] || null));

      ombor.qoralamaQosh({ id, havola: h.havola, post: { muallif: post.muallif, havola: post.havola, matn: post.matn }, tahlil, matn, fayllar: yuboriladi, papka, yaratildi: Date.now() });
      await bot.api.deleteMessage(chatId, holat.message_id).catch(() => {});
      await natijaYubor(chatId, id, { tahlilXatosi, kattalar, toliq: egasi.toliq });
      // Postdagi GitHub repolar — alohida navbatda tekshiriladi (keyingi postni kutdirmaydi)
      const repolar = githubHavolalar([...(tahlil.repolar || []), post.matn || ''].join(' '));
      repolarniNavbatga(chatId, repolar, h.havola ? `Instagram: ${h.havola}` : `Telegram: ${nom}`);
    } catch (e) {
      console.error(`[post] ${nom}:`, e.message, e.tafsilot ? `\n${String(e.tafsilot).slice(0, 1500)}` : '');
      await yangila(`❌ ${nom}\n${e.message}`);
      papkaniOchir(papka);
    }
  }

  function repolarniNavbatga(chatId, repolar, kontekst) {
    const tanlangan = repolar.slice(0, REPO_CHEGARASI);
    if (repolar.length > tanlangan.length) {
      bot.api.sendMessage(chatId, `ℹ️ Postda ${repolar.length} ta repo bor — birinchi ${tanlangan.length} tasi tekshiriladi. Qolganini havolasini yuborib tekshirtirishingiz mumkin.`).catch(() => {});
    }
    for (const r of tanlangan) repoNavbat.qosh(() => reponiIshla(chatId, r, kontekst));
  }

  async function reponiIshla(chatId, repo, kontekst) {
    const holat = await bot.api.sendMessage(chatId, `🔒 Repo tekshirilmoqda: ${repo.toliq}…`, { link_preview_options: { is_disabled: true } });
    const papka = path.join(ishDir, `repo-${crypto.randomBytes(4).toString('hex')}`);
    try {
      const n = await repoTekshir(repo, { claude: s.claude, model: s.claudeModel, vaqt: s.claudeVaqt, ishPapka: repoDir, kontekst });
      // Namunalar (rasm, GIF, video) — bot kodi yuklaydi, Claude emas; bittasi yiqilsa qolgani davom etadi
      let nm = { media: [], tugmalar: [], xatolar: [] };
      if (n.namunalar.length) {
        await bot.api.editMessageText(chatId, holat.message_id, `🎬 Namunalar yuklanmoqda: ${repo.toliq}…`).catch(() => {});
        try {
          nm = await namunalarniTayyorla(n.namunalar, papka, { olish: namunaOlish, videoTayyorla });
        } catch (e) {
          nm = { media: [], tugmalar: [], xatolar: [e.message] };
        }
        if (nm.xatolar.length) console.error(`[namuna] ${repo.toliq}:`, nm.xatolar.join(' | '));
      }
      let toliq = repoHisoboti(n);
      if (nm.xatolar.length) toliq += `\n\n<i>Yuklab bo'lmagan namunalar: ${nm.xatolar.length} ta.</i>`;
      const holatOl = (media) => ({ media, xato: nm.xatolar.length + (nm.media.length - media), tugma: nm.tugmalar.length });
      let png;
      try {
        png = kartaYasa(n, { namuna: holatOl(nm.media.length) });
      } catch (e) {
        // Rasm chizilmasa ham natija yo'qolmaydi — to'liq matn bilan
        console.error(`[karta] ${repo.toliq}:`, e.message);
        return await bot.api.editMessageText(chatId, holat.message_id, toliq, { parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
      }
      const hisobotId = crypto.randomBytes(4).toString('hex');
      batafsil.set(hisobotId, toliq);
      if (batafsil.size > 100) batafsil.delete(batafsil.keys().next().value);
      const kb = new InlineKeyboard().text('📖 Batafsil', `rb:${hisobotId}`).url('GitHub', n.havola);
      if (nm.tugmalar.length) kb.row();
      for (const t of nm.tugmalar.slice(0, 2)) kb.url(tugmaNomi(t.url), t.url);
      const izoh = repoQisqaIzoh(n);
      let guruhBordi = false;
      if (nm.media.length) {
        // Kartochka + namunalar bitta albomda; albomga tugma qo'yib bo'lmaydi — tugmalar ostidagi bir qatorlik xabarda
        try {
          const media = [InputMediaBuilder.photo(new InputFile(png, 'repo.png')), ...nm.media.map(namunaMedia)];
          await bot.api.sendMediaGroup(chatId, media);
          await bot.api.sendMessage(chatId, izoh, { parse_mode: 'HTML', reply_markup: kb, link_preview_options: { is_disabled: true } });
          guruhBordi = true;
        } catch (e) {
          // Telegram namunani rad etsa — kartochka yolg'on «pastda» demasin: qayta chiziladi, yolg'iz yuboriladi
          console.error(`[namuna] ${repo.toliq}: albom yuborilmadi:`, e.description || e.message);
          png = kartaYasa(n, { namuna: holatOl(0) });
        }
      }
      if (!guruhBordi) await bot.api.sendPhoto(chatId, new InputFile(png, 'repo.png'), { caption: izoh, parse_mode: 'HTML', reply_markup: kb });
      await bot.api.deleteMessage(chatId, holat.message_id).catch(() => {});
    } catch (e) {
      // Bitta repo xatosi qolganlarini to'xtatmaydi
      console.error(`[repo] ${repo.toliq}:`, e.message, e.tafsilot ? String(e.tafsilot).slice(0, 800) : '');
      await bot.api.editMessageText(chatId, holat.message_id, `❌ ${repo.toliq} tekshirilmadi: ${e.message}`).catch(() => {});
    } finally {
      papkaniOchir(papka);
    }
  }

  function batafsilSaqla(matn) {
    const hisobotId = crypto.randomBytes(4).toString('hex');
    batafsil.set(hisobotId, matn);
    if (batafsil.size > 100) batafsil.delete(batafsil.keys().next().value);
    return hisobotId;
  }

  /** Post tahlilidan keyin egasiga: bir qator + «📖 Batafsil», ixtiyoriy «📤 Kanalga» va «🗑». */
  async function natijaYubor(chatId, id, { tahlilXatosi = null, kattalar = 0, toliq = '' } = {}) {
    const ogoh = [];
    if (tahlilXatosi) ogoh.push(`⚠️ Tahlil bo'lmadi: ${tahlilXatosi}`);
    if (kattalar) ogoh.push(`⚠️ ${kattalar} ta fayl 50 MB dan katta — yuborib bo'lmadi.`);
    const kb = new InlineKeyboard();
    if (toliq) kb.text('📖 Batafsil', `rb:${batafsilSaqla(toliq)}`).row();
    kb.text('📤 Kanalga', `p:${id}`).text('🗑 Kerak emas', `b:${id}`);
    await bot.api.sendMessage(chatId, [...ogoh, '👆 Siz uchun tahlil.'].join('\n'), { reply_markup: kb });
  }

  async function savolYubor(chatId, id, { tahlilXatosi = null, kattalar = 0 } = {}) {
    const q = ombor.qoralama(id);
    const ogoh = [];
    const oldin = ombor.joylanganmi(q.havola);
    if (oldin) ogoh.push(`⚠️ Bu post ${oldin.sana.slice(0, 10)} da kanalga joylangan.`);
    if (tahlilXatosi) ogoh.push(`⚠️ Tahlil bo'lmadi: ${tahlilXatosi}`);
    if (kattalar) ogoh.push(`⚠️ ${kattalar} ta fayl 50 MB dan katta — Telegram bot orqali yuborib bo'lmaydi, tashlab ketildi.`);
    if (!q.fayllar.length) ogoh.push('⚠️ Yuboriladigan media yo\'q — faqat matn joylanadi.');
    if (!kanal()) ogoh.push('⚠️ Kanal hali ulanmagan — /kanal');
    const kb = new InlineKeyboard().text('✅ Kanalga', `k:${id}`).text('✏️ Matn', `t:${id}`).text('❌ Bekor', `b:${id}`);
    await bot.api.sendMessage(chatId, [...ogoh, 'Kanalga joylaymi?'].join('\n'), { reply_markup: kb });
  }

  bot.callbackQuery(/^rb:([0-9a-f]+)$/, async (ctx) => {
    const matn = batafsil.get(ctx.match[1]);
    if (!matn) return ctx.answerCallbackQuery({ text: 'Bu hisobot eskirgan — havolani qayta yuboring.', show_alert: true });
    await ctx.answerCallbackQuery();
    await ctx.reply(matn, { parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  });

  bot.callbackQuery(/^([ktbp]):([0-9a-f]+)$/, async (ctx) => {
    const [, amal, id] = ctx.match;
    const q = ombor.qoralama(id);
    if (!q) {
      await ctx.answerCallbackQuery({ text: 'Bu qoralama endi yo\'q.' });
      return ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => {});
    }
    if (amal === 'b') {
      ombor.qoralamaOchir(id);
      papkaniOchir(q.papka);
      if (tahrirKutilmoqda === id) tahrirKutilmoqda = null;
      await ctx.answerCallbackQuery({ text: 'Bekor qilindi' });
      return ctx.editMessageText('❌ Bekor qilindi.');
    }
    if (amal === 'p') {
      // Ixtiyoriy kanal: avval kanalga chiqadigan post ko'rsatiladi, joylash — faqat «✅ Kanalga» bilan
      await ctx.answerCallbackQuery();
      await mediaYubor(ctx.api, ctx.chat.id, q.fayllar, q.matn);
      return savolYubor(ctx.chat.id, id);
    }
    if (amal === 't') {
      tahrirKutilmoqda = id;
      await ctx.answerCallbackQuery();
      return ctx.reply('✏️ Yangi matnni yuboring (sarlavha va xulosa). Muallif, manba va teglar o\'zi qo\'shiladi. Bekor qilish — /yangi');
    }
    // amal === 'k'
    const k = kanal();
    if (!k) {
      await ctx.answerCallbackQuery({ text: 'Kanal ulanmagan', show_alert: true });
      return ctx.reply('Kanal ulanmagan: kanaldagi istalgan postni menga forward qiling yoki /kanal ni ko\'ring.');
    }
    await ctx.answerCallbackQuery({ text: 'Joylanmoqda…' });
    try {
      const { birinchi } = await mediaYubor(ctx.api, k, q.fayllar, q.matn);
      const link = birinchi ? xabarHavolasi(birinchi.chat, birinchi.message_id) : null;
      ombor.joylandi(q.havola, { kanal: k, xabar: birinchi?.message_id ?? null });
      ombor.qoralamaOchir(id);
      papkaniOchir(q.papka);
      await ctx.editMessageText(link ? `✅ Kanalga joylandi: ${link}` : '✅ Kanalga joylandi.');
    } catch (e) {
      console.error('[kanal]', e);
      await ctx.reply(`❌ Kanalga joylab bo'lmadi: ${e.description || e.message}\nBot kanalda admin va «post yozish» huquqi borligini tekshiring.`);
    }
  });

  async function tahrirniQollash(ctx, id, matn) {
    tahrirKutilmoqda = null;
    const q = ombor.qoralama(id);
    if (!q) return ctx.reply('Bu qoralama endi yo\'q.');
    const tahlil = { ...q.tahlil, sarlavha: '', xulosa: matn.trim(), muhim: [], eslatma: '' };
    const yangiMatn = postMatni(q.post, tahlil);
    ombor.qoralamaYangila(id, { tahlil, matn: yangiMatn });
    await mediaYubor(ctx.api, ctx.chat.id, q.fayllar, yangiMatn);
    await savolYubor(ctx.chat.id, id);
  }

  // ---- Erkin suhbat va tadqiqot ----
  async function suhbat(ctx, sorov) {
    const chatId = ctx.chat.id;
    const yozmoqda = setInterval(() => bot.api.sendChatAction(chatId, 'typing').catch(() => {}), 4500);
    bot.api.sendChatAction(chatId, 'typing').catch(() => {});
    try {
      let javob;
      try {
        javob = await sora({ claude: s.claude, model: s.claudeModel, vaqt: s.claudeVaqt, cwd: suhbatDir, sessiya: ombor.sessiya, tizim: SUHBAT_TIZIMI, sorov });
      } catch (e) {
        // Eski sessiya topilmasa — yangisini boshlab bir marta qayta urinamiz
        if (!ombor.sessiya || !/session|resume|conversation/i.test(e.tafsilot || e.message)) throw e;
        ombor.sessiya = null;
        javob = await sora({ claude: s.claude, model: s.claudeModel, vaqt: s.claudeVaqt, cwd: suhbatDir, tizim: SUHBAT_TIZIMI, sorov });
      }
      if (javob.sessiya) ombor.sessiya = javob.sessiya;
      for (const bolak of matnniBol(javob.matn || '(bo\'sh javob)')) {
        await bot.api.sendMessage(chatId, bolak, { link_preview_options: { is_disabled: true } });
      }
    } catch (e) {
      console.error('[suhbat]', e.message, e.tafsilot ? String(e.tafsilot).slice(0, 800) : '');
      await bot.api.sendMessage(chatId, `❌ ${e.message}`);
    } finally {
      clearInterval(yozmoqda);
    }
  }

  /** Telegram fayl serveridan yuklab, `papka` ga saqlaydi va to'liq yo'lini qaytaradi (Bot API: ≤ 20 MB). */
  async function telegramdanYukla(fileId, papka, nom) {
    const f = await bot.api.getFile(fileId);
    const javob = await telegramFetch(`https://api.telegram.org/file/bot${s.token}/${f.file_path}`);
    if (!javob.ok) throw new Error(`Faylni olib bo'lmadi (${javob.status})`);
    fs.mkdirSync(papka, { recursive: true });
    const yol = path.join(papka, `${Date.now()}_${(nom || path.basename(f.file_path)).replace(/[^\w.\-]+/g, '_')}`);
    fs.writeFileSync(yol, Buffer.from(await javob.arrayBuffer()));
    return yol;
  }

  async function faylniSaqla(ctx, fileId, nom) {
    const yol = await telegramdanYukla(fileId, path.join(suhbatDir, 'fayllar'), nom);
    return `fayllar/${path.basename(yol)}`;
  }

  // Kanaldan forward qilingan istalgan post — kanalni ulaydi (boshqa ishlovchilardan oldin)
  bot.on('message', async (ctx, keyingi) => {
    const o = ctx.message.forward_origin;
    if (o?.type !== 'channel') return keyingi();
    ombor.kanalId = o.chat.id;
    return ctx.reply(`📢 Kanal eslab qolindi: <b>${html(o.chat.title)}</b>. Tekshirish — /kanal`, { parse_mode: 'HTML' });
  });

  // To'g'ridan yuborilgan video (oddiy, dumaloq, GIF yoki video-fayl) — Instagram posti kabi egasi uchun tahlil qilinadi
  bot.on(['message:video', 'message:video_note', 'message:animation', 'message:document'], async (ctx, keyingi) => {
    const m = ctx.message;
    const v = m.video || m.video_note || m.animation || (m.document?.mime_type?.startsWith('video/') ? m.document : null);
    if (!v) return keyingi();
    if (v.file_size && v.file_size > TELEGRAM_OLISH_CHEGARASI) {
      return ctx.reply('❌ Video 20 MB dan katta — Telegram bot uni yuklab ololmaydi. Kichikroq qilib yoki Instagram havolasini yuboring.');
    }
    const h = { havola: null, nom: `🎬 ${v.file_name || (m.video_note ? 'dumaloq video' : 'video')}` };
    postNavbat.qosh(() =>
      postniIshla(ctx.chat.id, h, async (papka) => {
        const yol = await telegramdanYukla(v.file_id, papka, v.file_name || 'video.mp4');
        return { muallif: null, havola: null, matn: m.caption || '', fayllar: [{ yol, tur: 'video', hajm: fs.statSync(yol).size }] };
      }),
    );
  });

  bot.on(['message:photo', 'message:document'], async (ctx) => {
    const m = ctx.message;
    const fid = m.photo ? m.photo[m.photo.length - 1].file_id : m.document.file_id;
    const hajm = m.photo ? m.photo[m.photo.length - 1].file_size : m.document.file_size;
    if (hajm && hajm > 20 * 1024 * 1024) return ctx.reply('❌ Fayl 20 MB dan katta — Telegram bot uni yuklab ololmaydi.');
    let nisbiy;
    try {
      nisbiy = await faylniSaqla(ctx, fid, m.document?.file_name);
    } catch (e) {
      return ctx.reply(`❌ ${e.message}`);
    }
    const sorov = `${m.caption || 'Bu faylni ko\'rib chiq va nima ekanini, muhim jihatlarini tahlil qil.'}\n\nFayl (Read bilan och): ${nisbiy}`;
    suhbatNavbat.qosh(() => suhbat(ctx, sorov));
  });

  bot.on('message:text', async (ctx) => {
    const m = ctx.message;
    if (tahrirKutilmoqda) return tahrirniQollash(ctx, tahrirKutilmoqda, m.text);
    const havolalar = havolalarniTop(m.text).filter((h) => h.tur !== 'boshqa');
    if (havolalar.length) {
      for (const h of havolalar) postNavbat.qosh(() => postniIshla(ctx.chat.id, h));
      return;
    }
    const repolar = githubHavolalar(m.text);
    if (repolar.length) return repolarniNavbatga(ctx.chat.id, repolar, m.text);
    if (havolalarniTop(m.text).length) {
      return ctx.reply('Bu Instagram profil havolasi shekilli. Menga aniq post, reels yoki story havolasini yuboring.');
    }
    suhbatNavbat.qosh(() => suhbat(ctx, m.text));
  });

  bot.catch((x) => console.error('[bot]', x.error));

  /** Eski (ko'rib chiqilmagan) qoralamalarni va ularning fayllarini tozalaydi. */
  bot.eskilarniTozala = () => {
    for (const q of ombor.eskilarniOl(QORALAMA_YOSHI)) papkaniOchir(q.papka);
  };
  return bot;
}
