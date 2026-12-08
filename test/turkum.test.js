// Soha/tur turkumlari, GitHub repo tekshiruvi va ularning bot oqimidagi o'rni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SOHALAR, TURLAR, kalitTop, turkumTavsifi } from '../src/turkum.js';
import { githubHavolalar, repoSorovi, repoNatijaniTozala, repoHisoboti, repoTekshir, repoQisqaIzoh, REPO_VOSITALARI } from '../src/repo.js';
import { xml, qatorla, repoKartaSvg, pngYasa, XAVF_RANG, ENI, BOYI } from '../src/karta.js';
import { argumentlar, RUXSAT_ETILGAN } from '../src/claude.js';
import { tahlilniTozala, tahlilSorovi } from '../src/tahlil.js';
import { postMatni } from '../src/post.js';
import { botYarat } from '../src/bot.js';
import { Ombor } from '../src/ombor.js';

test('turkum: kalit, teg va nom bo\'yicha topiladi; noma\'lum — boshqa', () => {
  assert.equal(kalitTop(SOHALAR, 'video'), 'video');
  assert.equal(kalitTop(SOHALAR, ' #Dizayn '), 'dizayn');
  assert.equal(kalitTop(TURLAR, 'claude_skill'), 'skill');
  assert.equal(kalitTop(TURLAR, 'Prompt'), 'prompt');
  assert.equal(kalitTop(TURLAR, 'kosmos'), 'boshqa');
  assert.equal(kalitTop(SOHALAR, undefined), 'boshqa');
  const t = turkumTavsifi();
  for (const k of [...Object.keys(SOHALAR), ...Object.keys(TURLAR)]) assert.ok(t.includes(`  ${k} — `), k);
  // teglar takrorlanmaydi — kanalda bo'lim sifatida qidiriladi
  const teglar = [...Object.values(SOHALAR), ...Object.values(TURLAR)].map((v) => v.teg);
  assert.equal(new Set(teglar).size, teglar.length);
});

test('repo: GitHub havolalari ajratiladi — takrorsiz, .git va tinish belgisiz, xizmat sahifalari emas', () => {
  const r = githubHavolalar('Qarang: https://github.com/heygen-com/hyperframes, github.com/Heygen-Com/HyperFrames.git va www.github.com/a/b.c). https://github.com/orgs/x https://github.com/topics/ai');
  assert.deepEqual(r.map((x) => x.toliq), ['heygen-com/hyperframes', 'a/b.c']);
  assert.equal(r[0].havola, 'https://github.com/heygen-com/hyperframes');
  assert.deepEqual(githubHavolalar(''), []);
  assert.deepEqual(githubHavolalar(null), []);
});

test('repo: so\'rov API, fayl ro\'yxati, xavf belgilari va JSON shaklini so\'raydi', () => {
  const s = repoSorovi({ toliq: 'a/b' }, 'Instagram reels');
  for (const k of ['api.github.com/repos/a/b', 'git/trees/HEAD', 'raw.githubusercontent.com/a/b', 'curl', 'postinstall', '.env', '"arziydimi"', 'Instagram reels']) {
    assert.ok(s.includes(k), k);
  }
  assert.ok(!repoSorovi({ toliq: 'a/b' }).includes('qayerda ko\'rgan'));
});

test('repo: natija tozalanadi — noto\'g\'ri qiymat, dalilsiz «past», yuqori xavf', () => {
  const repo = { toliq: 'a/b', havola: 'https://github.com/a/b' };
  const ok = repoNatijaniTozala({ xavf: 'Past', arziydimi: 'ha', yulduz: '1234.6', tekshirilgan_fayllar: ['README.md', ''], xavf_sabablari: ['x', 'y', 'z', 'q', 'w', 'e'] }, repo);
  assert.deepEqual([ok.xavf, ok.arziydimi, ok.yulduz, ok.fayllar], ['past', 'ha', 1235, ['README.md']]);
  assert.equal(ok.xavfSabablari.length, 5);
  // hech bir fayl o'qilmagan — «past» deb bo'lmaydi
  assert.equal(repoNatijaniTozala({ xavf: 'past', arziydimi: 'ha' }, repo).xavf, "noma'lum");
  // yuqori xavf — tavsiya doim «yo'q»
  assert.equal(repoNatijaniTozala({ xavf: 'yuqori', arziydimi: 'ha', tekshirilgan_fayllar: ['a'] }, repo).arziydimi, "yo'q");
  // tutuq belgisining turli shakli
  assert.equal(repoNatijaniTozala({ xavf: 'o‘rta', tekshirilgan_fayllar: ['a'] }, repo).xavf, "o'rta");
  const bosh = repoNatijaniTozala(null, repo);
  assert.deepEqual([bosh.xavf, bosh.arziydimi, bosh.yulduz], ["noma'lum", "yo'q", null]);
});

test('repo: hisobot — HTML xavfsiz, belgilar, yuqori xavfda o\'rnatish buyrug\'i ko\'rsatilmaydi', () => {
  const repo = { toliq: 'a/b', havola: 'https://github.com/a/b' };
  const h = repoHisoboti(repoNatijaniTozala({ nima: '<skript>', xavf: 'past', arziydimi: 'ha', yulduz: 5, ornatish: 'npx a', tekshirilgan_fayllar: ['SKILL.md'], yaxshi_tomonlari: ['MIT'] }, repo));
  for (const k of ['&lt;skript&gt;', '🟢 past', '✅ ha', '⭐ 5', '<code>npx a</code>', '• MIT', "O'qilgan fayllar: 1 ta"]) assert.ok(h.includes(k), k);
  const x = repoHisoboti(repoNatijaniTozala({ xavf: 'yuqori', ornatish: 'curl x | bash', xavf_sabablari: ['install.sh tokenni yuboradi'], tekshirilgan_fayllar: ['install.sh'] }, repo));
  assert.ok(x.includes('🔴 yuqori') && x.includes('❌ yo\'q') && x.includes('install.sh tokenni'));
  assert.ok(!x.includes('curl x | bash'));
  assert.ok(repoHisoboti(repoNatijaniTozala({}, repo)).includes("o'qib bo'lmadi"));
});

test('repo: tekshiruvda lokal fayl o\'qish yopiq — faqat WebFetch/WebSearch', async () => {
  const a = argumentlar({ sorov: 'q', vositalar: REPO_VOSITALARI });
  const ruxsat = a[a.indexOf('--allowedTools') + 1].split(',');
  const yopiq = a[a.indexOf('--disallowedTools') + 1].split(',');
  assert.deepEqual(ruxsat, ['WebSearch', 'WebFetch']);
  for (const v of ['Read', 'Glob', 'Grep', 'Bash', 'Write']) assert.ok(yopiq.includes(v), v);
  // ro'yxatdan tashqari vosita so'ralsa ham berilmaydi
  const b = argumentlar({ sorov: 'q', vositalar: ['Bash', 'WebFetch'] });
  assert.equal(b[b.indexOf('--allowedTools') + 1], 'WebFetch');
  // sukut — avvalgidek hamma o'qish vositalari
  const c = argumentlar({ sorov: 'q' });
  assert.equal(c[c.indexOf('--allowedTools') + 1], RUXSAT_ETILGAN.join(','));

  let olingan;
  const soraFn = async (o) => ((olingan = o), { matn: '{"xavf":"past","arziydimi":"ha","tekshirilgan_fayllar":["README.md"]}' });
  const n = await repoTekshir({ toliq: 'a/b', havola: 'https://github.com/a/b' }, { claude: 'c', ishPapka: '/bosh', soraFn });
  assert.equal(n.arziydimi, 'ha');
  assert.deepEqual(olingan.vositalar, REPO_VOSITALARI);
  assert.equal(olingan.cwd, '/bosh');
});

test('tahlil: soha, tur, repolar, havolalar, prompt tozalanadi; so\'rov turkumlarni so\'raydi', () => {
  const t = tahlilniTozala({
    soha: 'video',
    tur: 'Claude_skill',
    repolar: ['https://github.com/a/b', 'github.com/a/b', 'yolg\'on'],
    havolalar: [{ nom: 'Sayt', url: 'https://x.ai' }, { url: 'https://y.com/z' }, { nom: 'buzuq', url: 'javascript:alert(1)' }, { url: 'https://q.com/"><b>' }],
    prompt: 'cinematic shot',
  });
  assert.deepEqual([t.soha, t.tur, t.prompt], ['video', 'skill', 'cinematic shot']);
  assert.deepEqual(t.repolar, ['https://github.com/a/b']);
  assert.deepEqual(t.havolalar, [{ nom: 'Sayt', url: 'https://x.ai' }, { nom: 'y.com', url: 'https://y.com/z' }]);
  const bosh = tahlilniTozala(null, 'asl');
  assert.deepEqual([bosh.soha, bosh.tur, bosh.repolar, bosh.havolalar, bosh.prompt], ['boshqa', 'boshqa', [], [], '']);
  const s = tahlilSorovi({ havola: 'H' }, [], false);
  for (const k of ['"soha"', '"tur"', '"repolar"', '"havolalar"', '"prompt"', 'Comment LINK', 'skill — ']) assert.ok(s.includes(k), k);
});

test('post: soha va tur teglari birinchi, repo va havolalar, prompt yig\'iladigan blokda', () => {
  const m = postMatni(
    { havola: 'https://www.instagram.com/p/X/' },
    { sarlavha: 'S', soha: 'video', tur: 'skill', teglar: ['claude_skill', 'ai'], repolar: ['https://github.com/a/b'], havolalar: [{ nom: 'Sayt', url: 'https://x.ai' }], prompt: 'a <b>' },
  );
  assert.ok(m.endsWith('#video_animatsiya #claude_skill #ai'), m.slice(-60));
  for (const k of ['📦 <a href="https://github.com/a/b">a/b</a>', '🌐 <a href="https://x.ai">Sayt</a>', '<blockquote expandable>a &lt;b&gt;</blockquote>']) assert.ok(m.includes(k), k);
  // «boshqa» teg bo'lmaydi
  assert.ok(!postMatni({}, { soha: 'boshqa', tur: 'boshqa', teglar: ['x'] }).includes('#boshqa'));
});

test('karta: XML xavfsiz, qatorlarga bo\'linadi, rang va so\'z xavfga mos, haqiqiy PNG chiqadi', () => {
  assert.equal(xml('<a & "b">'), '&lt;a &amp; &quot;b&quot;&gt;');
  assert.deepEqual(qatorla('bir ikki uch tort besh', 9, 3), ['bir ikki', 'uch tort', 'besh']);
  assert.deepEqual(qatorla('bir ikki uch tort besh olti yetti', 9, 2), ['bir ikki', 'uch tort…']);
  assert.deepEqual(qatorla('juda-uzun-bitta-soz', 8, 1), ['juda-uz…']);
  assert.deepEqual(qatorla('', 10, 2), []);
  const repo = { toliq: 'egasi/super-claude-skills-pack-2026', havola: 'https://github.com/egasi/x' };
  const n = repoNatijaniTozala({ xavf: 'yuqori', yulduz: 12, litsenziya: "yo'q", tekshirilgan_fayllar: ['a'], karta: { xulosa: 'Tokenni <yuboradi>', bandlar: ['b1', 'b2', 'b3', 'b4'] } }, repo);
  assert.deepEqual(n.karta.bandlar, ['b1', 'b2', 'b3']);
  assert.ok(repoSorovi({ toliq: 'a/b' }).includes('"karta"'));
  const svg = repoKartaSvg(n);
  for (const k of [XAVF_RANG.yuqori.rang, 'XAVF YUQORI', 'SHART EMAS', 'Tokenni &lt;yuboradi&gt;', 'REPO TEKSHIRUVI · egasi', 'super-claude-', "litsenziya yo'q", '12 yulduz', 'b3']) assert.ok(svg.includes(k), k);
  assert.ok(!svg.includes('b4') && !svg.includes('<yuboradi>'));
  // karta matni bo'lmasa — «nega» va xavf sabablari ishlatiladi
  const eski = repoKartaSvg(repoNatijaniTozala({ xavf: 'past', arziydimi: 'ha', nega: 'Foydali vosita', xavf_sabablari: ['s1'], tekshirilgan_fayllar: ['a'] }, repo));
  for (const k of ['XAVF PAST', 'ARZIYDI', 'Foydali vosita', 's1']) assert.ok(eski.includes(k), k);
  // zaxira bandlar ham ko'pi bilan 3 ta (xavf sabablari 5 tagacha bo'ladi)
  const besh = repoKartaSvg(repoNatijaniTozala({ xavf: "o'rta", xavf_sabablari: ['z1', 'z2', 'z3', 'z4', 'z5'], tekshirilgan_fayllar: ['a'] }, repo));
  assert.ok(besh.includes('z3') && !besh.includes('z4'));
  // qisqa nom — katta shrift, uzun nom — kichikroq (sig'ishi uchun)
  const olcham = (svg, soz) => svg.match(new RegExp(`font-size="(\\d+)"[^>]*>${soz}`))?.[1];
  assert.equal(olcham(repoKartaSvg(repoNatijaniTozala({}, { toliq: 'a/qisqa', havola: 'h' })), 'qisqa'), '58');
  assert.equal(olcham(svg, 'super-claude-'), '46');
  const png = pngYasa(svg);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), ENI);
  assert.equal(png.readUInt32BE(20), BOYI);
});

test('repo: qisqa izoh bir qator, HTML xavfsiz', () => {
  const n = repoNatijaniTozala({ xavf: 'past', arziydimi: 'ha', tekshirilgan_fayllar: ['a'] }, { toliq: 'a/<b>', havola: 'https://github.com/a/b' });
  const iz = repoQisqaIzoh(n);
  assert.equal(iz.split('\n').length, 1);
  assert.ok(iz.includes('a/&lt;b&gt;') && iz.includes('🟢 past') && iz.includes('✅ ha'));
});

// ---- Bot oqimi ----
function botTayyorla(vositalar) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'edith-repo-'));
  const ombor = new Ombor(path.join(d, 'holat.json'));
  const s = { token: '1:x', egasiId: 7, kanalId: null, dataDir: d, cookies: null, python: 'p', claude: 'c', claudeVaqt: 1000, yuklashVaqt: 1000 };
  const bot = botYarat(s, ombor, vositalar);
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Edith', username: 'edith_bot' };
  const yuborilgan = [];
  bot.api.config.use(async (_prev, method, payload) => {
    yuborilgan.push({ method, payload });
    if (method === 'sendPhoto') return { ok: true, result: { message_id: 50, chat: { id: payload.chat_id }, photo: [{ file_id: 'F' }] } };
    return { ok: true, result: { message_id: yuborilgan.length, chat: { id: payload.chat_id } } };
  });
  return { bot, yuborilgan, d };
}
let uid = 1000;
const matnli = (text) => ({ update_id: uid++, message: { message_id: uid, date: 0, chat: { id: 7, type: 'private' }, from: { id: 7, is_bot: false, first_name: 'X' }, text } });
async function kutShart(shart, chegara = 5000) {
  const t0 = Date.now();
  while (!shart()) {
    if (Date.now() - t0 > chegara) throw new Error(`shart ${chegara} ms ichida bajarilmadi`);
    await new Promise((r) => setTimeout(r, 10));
  }
}
const tahrirlar = (y) => y.filter((x) => x.method === 'editMessageText').map((x) => x.payload.text);

test('bot: GitHub havolasi — repo tekshiriladi, xatosi qolganini to\'xtatmaydi, suhbatga ketmaydi', async () => {
  const tekshirilgan = [];
  let suhbat = false;
  const repoTekshir = async (r, o) => {
    tekshirilgan.push([r.toliq, o.ishPapka, o.kontekst]);
    if (r.nom === 'buzuq') throw new Error('Claude xato qaytardi');
    return repoNatijaniTozala({ xavf: "o'rta", arziydimi: 'ehtimol', tekshirilgan_fayllar: ['a'] }, r);
  };
  const kartaYasa = (n) => Buffer.from('PNG:' + n.repo);
  const { bot, yuborilgan, d } = botTayyorla({ repoTekshir, kartaYasa, sora: async () => ((suhbat = true), { matn: '' }) });
  await bot.handleUpdate(matnli('Shu xavfsizmi? https://github.com/x/buzuq https://github.com/x/yaxshi'));
  await kutShart(() => tahrirlar(yuborilgan).length === 1 && yuborilgan.some((y) => y.method === 'sendPhoto'));
  assert.match(tahrirlar(yuborilgan)[0], /x\/buzuq tekshirilmadi: Claude xato qaytardi/);
  // Muvaffaqiyatli repo — rasm-kartochka, bir qatorlik izoh, «Batafsil» va GitHub tugmalari; holat xabari o'chiriladi
  const rasm = yuborilgan.find((y) => y.method === 'sendPhoto');
  assert.match(rasm.payload.caption, /x\/yaxshi<\/a> — xavf 🟡 o'rta · arziydimi 🤔 ehtimol$/);
  assert.ok(!/Diqqat|Yaxshi tomonlari/.test(rasm.payload.caption), 'izohda uzun matn bo\'lmasin');
  const tugmalar = rasm.payload.reply_markup.inline_keyboard[0];
  assert.equal(tugmalar[0].text, '📖 Batafsil');
  assert.equal(tugmalar[1].url, 'https://github.com/x/yaxshi');
  await kutShart(() => yuborilgan.some((y) => y.method === 'deleteMessage'));
  // «Batafsil» — to'liq hisobot; noma'lum kalit — eskirgan
  const cb = (data) => ({ update_id: uid++, callback_query: { id: 'c', from: { id: 7, is_bot: false, first_name: 'X' }, chat_instance: 'i', data, message: { message_id: 9, date: 0, chat: { id: 7, type: 'private' } } } });
  await bot.handleUpdate(cb(tugmalar[0].callback_data));
  assert.ok(yuborilgan.some((y) => y.method === 'sendMessage' && /Repo tekshiruvi[\s\S]*x\/yaxshi[\s\S]*Xavf/.test(y.payload.text)));
  await bot.handleUpdate(cb('rb:deadbeef'));
  assert.ok(yuborilgan.some((y) => y.method === 'answerCallbackQuery' && /eskirgan/.test(y.payload.text || '')));
  assert.equal(suhbat, false);
  assert.equal(tekshirilgan[0][1], path.join(d, 'repo'));
  assert.match(tekshirilgan[0][2], /Shu xavfsizmi/);
});

test('bot: Instagram postidagi repolar ko\'rib chiqishdan keyin tekshiriladi; ko\'p bo\'lsa — chegaralanadi', async () => {
  const yukla = async (havola, o) => {
    fs.mkdirSync(o.papka, { recursive: true });
    const f = path.join(o.papka, '01.jpg');
    fs.writeFileSync(f, 'x');
    return { fayllar: [{ yol: f, tur: 'rasm', hajm: 1 }], muallif: 'syntaix', matn: 'repo: github.com/c/caption', havola };
  };
  const repolar = Array.from({ length: 6 }, (_, i) => `https://github.com/r/n${i}`);
  const tahlilQil = async () => tahlilniTozala({ sarlavha: 'S', xulosa: 'X', soha: 'video', tur: 'repo', repolar });
  const tekshirilgan = [];
  const repoTekshir = async (r, o) => (tekshirilgan.push([r.toliq, o.kontekst]), repoNatijaniTozala({}, r));
  // Kartochka chizilmasa — to'liq matn bilan (natija yo'qolmaydi)
  const kartaYasa = () => {
    throw new Error('shrift yo\'q');
  };
  const { bot, yuborilgan } = botTayyorla({ yukla, tahlilQil, repoTekshir, kartaYasa });
  await bot.handleUpdate(matnli('https://www.instagram.com/p/REPO/'));
  await kutShart(() => tekshirilgan.length === 5 && tahrirlar(yuborilgan).filter((t) => /Repo tekshiruvi/.test(t)).length === 5);
  const savol = yuborilgan.findIndex((y) => y.method === 'sendMessage' && y.payload.reply_markup);
  const birinchiRepo = yuborilgan.findIndex((y) => y.method === 'sendMessage' && /Repo tekshirilmoqda/.test(y.payload.text));
  assert.ok(savol >= 0 && savol < birinchiRepo, 'avval ko\'rib chiqish, keyin repo');
  assert.deepEqual(tekshirilgan.map((x) => x[0]), ['r/n0', 'r/n1', 'r/n2', 'r/n3', 'r/n4']);
  assert.equal(tekshirilgan[0][1], 'Instagram: https://www.instagram.com/p/REPO/');
  assert.ok(yuborilgan.some((y) => /Postda 7 ta repo bor — birinchi 5/.test(y.payload.text || '')));
  const post = yuborilgan.find((y) => y.method === 'sendPhoto');
  // Egasiga — o'zi uchun natija: teglar yo'q (ular faqat ixtiyoriy kanal postida), repo havolasi bor
  assert.ok(!post.payload.caption.includes('#'), post.payload.caption);
  assert.match(post.payload.caption, /📦 <a href="https:\/\/github.com\/r\/n0">r\/n0<\/a>/);
});
