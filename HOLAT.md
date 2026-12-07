# Holat
> **2026-12-07** · F0: bot va darvozalar qurildi, Faza-1 yashil; jonli sinov 2 ta egasi qadamini kutmoqda. Varaqa — `CLAUDE.md`.

## Hozir
- Bot (`src/`): Instagram havolasi → gallery-dl bilan yuklash (rasm, video, karusel, reels, story) → videodan kadrlar (ffmpeg) →
  Claude tahlili (o'zbekcha sarlavha, xulosa, muhim bandlar, teglar, ishonch) → egasiga ko'rib chiqish → ✅ kanal / ✏️ matn / ❌ bekor.
- Erkin suhbat: istalgan matn → Claude (internet qidiruvi bilan), kontekst saqlanadi, `/yangi` — yangidan. Rasm/fayl ham tahlil qilinadi.
- Kanal ulash: kanaldagi postni botga forward qilish yoki botni kanalga admin qilib qo'shish.
- Darvozalar: `scripts/harness.mjs`, `scripts/himoya.mjs`, `.githooks/`, `.claude/settings.json`.
- Oxirgi yashil: `pnpm verify:tez` → sintaksis 17 fayl 0 xato · 49 test o'tdi · `harness v1 (hammasi): to'g'ri`.
- Jonli: `node src/index.js` → «Edith ishga tushdi: @EdithResearcherAssistantBot» (Telegram'ga ulandi). Kadr ajratish haqiqiy ffmpeg bilan — 4 kadr.

## Keyingi
1. Egasi: `claude setup-token` → `.env` ga `CLAUDE_CODE_OAUTH_TOKEN=` (CH-2).
2. Egasi: Instagram cookies.txt → `cookies/instagram.txt`, `.env` ga `INSTAGRAM_COOKIES=cookies/instagram.txt` (CH-3).
3. Egasi: `pnpm start` → botga `/start` → ID ni `.env` ga `EGASI_ID=` → qayta ishga tushirish → kanaldan post forward.
4. Jonli sinov (Faza-2): rasm post, karusel, reels — har biri kanalgacha (CH-4).
5. Render deploy (Docker: Node + Python/gallery-dl + ffmpeg + Claude CLI) — ruxsat bilan (CH-1).

## Qarorlar
1. 2026-12-07 — egasi: «avval noutbukda, tayyor bo'lganda Render» → lokal, keyin CH-1.
2. 2026-12-07 — egasi: «API olmasdan Claude obunamni ulab» → Claude Code CLI + `CLAUDE_CODE_OAUTH_TOKEN`.
3. 2026-12-07 — egasi: kanalga faqat tasdiq bilan → «✅ Kanalga» tugmasi.
4. 2026-12-07 — egasi: media + manba + qisqa o'zbekcha xulosa va qo'shimchalar; har qanday tur (rasm, karusel, reels).
5. 2026-12-07 — egasi: botdan faqat egasi foydalanadi → `EGASI_ID` filtri.

## Ochiq savollar (egasiga)
1. Instagram cookie uchun alohida (ikkinchi) Instagram hisob ishlatilsinmi? Tavsiya: ha — asosiy hisob bloklanish xavfidan chetda.
2. Reels ovozini matnga aylantirish (lokal Whisper, internetga yubormasdan) qo'shilsinmi? Tavsiya: ha, keyingi fazada (CH-5).

## Ochiq xavflar
- Avval suhbatga yozilgan bot tokeni almashtirildi (egasi tasdiqladi). Yangi token faqat `.env` da.
- Claude obunasini avtomatik bot orqali ishlatish — obuna limitiga bog'liq; Anthropic shartlari o'zgarsa API ga o'tish kerak bo'ladi (bitta modul: `src/claude.js`).
- Instagram cookie eskiradi (haftalar) — bot «cookie eskirgan» deb xabar beradi.
- Boshqalarning kontentini qayta joylash — mualliflik huquqi; har postga muallif va manba avtomatik qo'shiladi.
