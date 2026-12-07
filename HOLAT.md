# Holat
> **2026-12-07 kech** · F1: Instagram yuklash jonli ishladi (cookie — Yukla Bot'dan), VP9 → H.264 o'girish qo'shildi;
> Claude tahlili jonli sinalmagan — `.env` dagi qiymat token emas (CH-2). Varaqa — `CLAUDE.md`.

## Hozir
- Bot (`src/`): Instagram havolasi → gallery-dl bilan yuklash (rasm, video, karusel, reels, story) → videodan kadrlar (ffmpeg) →
  Claude tahlili (o'zbekcha sarlavha, xulosa, muhim bandlar, teglar, ishonch) → egasiga ko'rib chiqish → ✅ kanal / ✏️ matn / ❌ bekor.
- Erkin suhbat: istalgan matn → Claude (internet qidiruvi bilan), kontekst saqlanadi, `/yangi` — yangidan. Rasm/fayl ham tahlil qilinadi.
- Kanal ulash: kanaldagi postni botga forward qilish yoki botni kanalga admin qilib qo'shish.
- Darvozalar: `scripts/harness.mjs`, `scripts/himoya.mjs`, `.githooks/`, `.claude/settings.json`.
- Video (`src/video.js`): Instagram videolari VP9 — H.264 + AAC ga o'giriladi, o'lcham va muqova bilan yuboriladi.
- Oxirgi yashil: `pnpm verify:tez` → sintaksis 20 fayl 0 xato · 56 test o'tdi · `harness v1 (hammasi): to'g'ri`.
- Jonli (2026-12-07): karusel `Df68uJLCHBX` 9 video 26 s, reels `De-RxvXoqPW` 1 video 11 s (cookie bilan, muallif va caption bor);
  ffprobe — hammasi vp9; o'girish: reels 1080x1920 15,5 s → h264+aac 4,3 MB; egasining chatiga yuborildi: reels 5,8 s, karusel 9,0 s.
- Claude jonli: `401 Invalid bearer token` — `.env` dagi qiymat 92 belgi, `sk-ant-oat01-` bilan boshlanmaydi (brauzer kodi).
  Egasi `setup-token` ni tugatdi (terminal: «token created successfully»), lekin token `.env` ga hali ko'chirilmagan (tekshirildi).
- Kanal «Fayzulla | AI Producer»: bot admin, lekin qo'shilgan paytda bot ishlamagan — kanal ID si kelmagan (getUpdates: faqat /kanal xabari).
- Jonli: `node src/index.js` → «Edith ishga tushdi: @EdithResearcherAssistantBot» (Telegram'ga ulandi). Kadr ajratish haqiqiy ffmpeg bilan — 4 kadr.

## Keyingi
1. Egasi: terminalda `claude setup-token` → brauzer kodini **terminalga** qo'yish → chiqqan `sk-ant-oat01-…` tokenni `.env` ga (CH-2).
2. Egasi: `pnpm start` ishlab turganda kanaldagi istalgan postni botga forward (kanal ulanadi), `/kanal` bilan tekshirish.
3. Jonli sinov (Faza-2): rasm post, karusel, reels — Claude tahlili bilan, kanalgacha (CH-4).
4. Render deploy (Docker: Node + Python/gallery-dl + ffmpeg + Claude CLI) — ruxsat bilan (CH-1).

## Qarorlar
1. 2026-12-07 — egasi: «avval noutbukda, tayyor bo'lganda Render» → lokal, keyin CH-1.
2. 2026-12-07 — egasi: «API olmasdan Claude obunamni ulab» → Claude Code CLI + `CLAUDE_CODE_OAUTH_TOKEN`.
3. 2026-12-07 — egasi: kanalga faqat tasdiq bilan → «✅ Kanalga» tugmasi.
4. 2026-12-07 — egasi: media + manba + qisqa o'zbekcha xulosa va qo'shimchalar; har qanday tur (rasm, karusel, reels).
5. 2026-12-07 — egasi: botdan faqat egasi foydalanadi → `EGASI_ID` filtri.
6. 2026-12-07 — egasi: «Yukla Bot loyihasidan olsang bo'ladi» → `D:/yukla bot/cookies.txt` → `cookies/instagram.txt` (nusxa, md5 teng).

## Ochiq savollar (egasiga)
1. Reels ovozini matnga aylantirish (lokal Whisper, internetga yubormasdan) qo'shilsinmi? Tavsiya: ha, keyingi fazada (CH-5).

## Ochiq xavflar
- Avval suhbatga yozilgan bot tokeni almashtirildi (egasi tasdiqladi). Yangi token faqat `.env` da.
- Claude obunasini avtomatik bot orqali ishlatish — obuna limitiga bog'liq; Anthropic shartlari o'zgarsa API ga o'tish kerak bo'ladi (bitta modul: `src/claude.js`).
- Instagram cookie eskiradi (haftalar) — bot «cookie eskirgan» deb xabar beradi.
- Bitta Instagram hisobi (cookie) ikki botda — Yukla Bot va Edith. Bir vaqtda ko'p so'rov hisobni qulflashi mumkin (Yukla Bot
  2026-11-20 da `checkpoint_required` bo'lgan). Yukla'da cookie yangilansa — Edith'ga ham nusxa kerak.
- Boshqalarning kontentini qayta joylash — mualliflik huquqi; har postga muallif va manba avtomatik qo'shiladi.
