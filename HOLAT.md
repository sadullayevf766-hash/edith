# Holat
> **2026-12-07 kech** · Edith ishlaydi: havola → yuklash → video → Claude tahlili → ✅ → kanal (egasi tasdiqladi, reels kanalga chiqdi).
> F6: Render fayllari tayyor (Faza-1) — deploy egasi tanlovi va ruxsatini kutadi (CH-1). Varaqa — `CLAUDE.md`.

## Topshiriq (yangi sessiya uchun)
- **Qilindi:** F0–F5 — bot, darvozalar, Instagram yuklash, VP9 → H.264, Claude CLI tahlili, kanalga post (egasi). F6 — `Dockerfile`,
  `.dockerignore`, `deploy/render-start.sh`, `render.yaml` (worker, starter, 1 GB disk `/data`), `docs/RENDER.md` (egasi uchun).
- **To'xtadi:** fayllar commitlangan, push va Render'da hech narsa qilinmagan. Docker bu kompyuterda yo'q — obraz yig'ilmagan (CH-9).
- **Keyingi qadam:** egasi disk variantini tanlaydi → push (ruxsat bilan) → `docs/RENDER.md` 3–6-qadamlar → lokal botni to'xtatish → jonli sinov.
- **Ochiq xavf:** starter 512 MB — uzun video + Claude birga xotiraga sig'maslik ehtimoli (taxmin, o'lchanmagan); bitta token — bitta nusxa (409).
- **Oxirgi commit:** `git log --oneline -1` (F6).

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
  Keyin: token `.env` ga ichida bo'sh joy bilan tushgan (terminal ikki qatorga bo'lgan) — bo'sh joy olib tashlandi, shakl ok.
  Jonli tahlil (reels `De-RxvXoqPW`, 4 kadr + caption): 35,0 s — sarlavha, xulosa, 4 band, 6 teg, ishonch «o'rta», eslatma bor.
- Kanal «Fayzulla | AI Producer» — forward orqali ulandi (`data/holat.json` → kanalId -100…).
- Egasi sinovi (F5): reels `DgmIOCLsYWC` → ko'rib chiqish → ✅ → kanalga chiqdi (egasi: «Ha, kanalga chiqdi»; `data/holat.json`:
  joylangan, xabar 317, qoralama 0, ish papkalari 0 — tozalangan).
- Egasi sinovi (F4): 2 havola → «gallery-dl o'rnatilmagan» — gallery-dl faqat sandbox'ga o'rnatilgan edi; egasi terminalida
  `pip install --user gallery-dl` → `1.32.22`, qayta tekshiruv «gallery-dl BOR». Ishga tushishda muhit tekshiruvi qo'shildi.
- Jonli: `node src/index.js` → «Edith ishga tushdi: @EdithResearcherAssistantBot» (Telegram'ga ulandi). Kadr ajratish haqiqiy ffmpeg bilan — 4 kadr.

## Keyingi
1. Qolgan jonli sinovlar (CH-4): rasm post, karusel kanalga, story, «✏️ Matn» tahriri, oddiy savol-javob, rasm/fayl tahlili.
2. Bot qayta ishga tushganda muhit tekshiruvi qatorlari chiqishini ko'rish (gallery-dl, ffmpeg, ffprobe).
3. Render deploy — fayllar tayyor (F6); egasi: disk tanlovi, push ruxsati, Render panelida `docs/RENDER.md` bo'yicha (CH-1, CH-9).

## Qarorlar
1. 2026-12-07 — egasi: «avval noutbukda, tayyor bo'lganda Render» → lokal, keyin CH-1.
2. 2026-12-07 — egasi: «API olmasdan Claude obunamni ulab» → Claude Code CLI + `CLAUDE_CODE_OAUTH_TOKEN`.
3. 2026-12-07 — egasi: kanalga faqat tasdiq bilan → «✅ Kanalga» tugmasi.
4. 2026-12-07 — egasi: media + manba + qisqa o'zbekcha xulosa va qo'shimchalar; har qanday tur (rasm, karusel, reels).
5. 2026-12-07 — egasi: botdan faqat egasi foydalanadi → `EGASI_ID` filtri.
6. 2026-12-07 — egasi: «Yukla Bot loyihasidan olsang bo'ladi» → `D:/yukla bot/cookies.txt` → `cookies/instagram.txt` (nusxa, md5 teng).

## Ochiq savollar (egasiga)
1. Reels ovozini matnga aylantirish (lokal Whisper, internetga yubormasdan) qo'shilsinmi? Tavsiya: ha, keyingi fazada (CH-5).
2. Render: disk bilan (≈ $7,25/oy, holat saqlanadi, 409 yo'q) yoki disksiz (≈ $7/oy, faqat `KANAL_ID`)? Tavsiya: disk bilan —
   `render.yaml` shunday yozilgan. Narxlar taxmin (render.com bu muhitdan ochilmadi) — Render panelida tekshiriladi.

## Ochiq xavflar
- Avval suhbatga yozilgan bot tokeni almashtirildi (egasi tasdiqladi). Yangi token faqat `.env` da.
- Claude obunasini avtomatik bot orqali ishlatish — obuna limitiga bog'liq; Anthropic shartlari o'zgarsa API ga o'tish kerak bo'ladi (bitta modul: `src/claude.js`).
- Instagram cookie eskiradi (haftalar) — bot «cookie eskirgan» deb xabar beradi.
- Bitta Instagram hisobi (cookie) ikki botda — Yukla Bot va Edith. Bir vaqtda ko'p so'rov hisobni qulflashi mumkin (Yukla Bot
  2026-11-20 da `checkpoint_required` bo'lgan). Yukla'da cookie yangilansa — Edith'ga ham nusxa kerak.
- Boshqalarning kontentini qayta joylash — mualliflik huquqi; har postga muallif va manba avtomatik qo'shiladi.
