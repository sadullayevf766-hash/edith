# Edith — loyiha qoidalari

## A. LOYIHA VARAQASI

| Maydon | Qiymat |
|---|---|
| **Xato bo'lsa nima yo'qoladi** | obro' (kanalga noto'g'ri/begona post) · bot tokeni va Claude tokeni (sir) · Instagram hisobi (cookie, bloklanish xavfi) |
| **Hajmi** | o'rtacha — Telegram bot, tashqi tizimlar (Instagram, Claude CLI), pul yo'q |
| **Tekshiruv buyrug'i** | to'liq — `pnpm verify` (chiqishda) · tez — `pnpm verify:tez` (commitda, ~15 s) |
| **Ichida nima bor** | sintaksis (`node --check` hamma fayl) · `node --test` (modullar, bot xulqi soxta API bilan, darvozalar haqiqiy git repoda) · oxirida `node scripts/harness.mjs --hammasi` |
| **Tekshiruv qayerda avtomat yuguradi** | commit — `.githooks/`; agent — `.claude/settings.json` → `scripts/himoya.mjs`; push qulfi — loyiha hooki (global yo'q); CI — yo'q |
| **Runtime tekshiruvi qanday** | `pnpm start` → botga Instagram havolasi yoki videoning o'zi → egasi uchun tahlil (qisqa izoh + «📖 Batafsil»); ixtiyoriy «📤 Kanalga» → ko'rib chiqish → «✅» → kanalda post; savol yozib javob olish |
| **Holat fayli** | `HOLAT.md` (≤300 qator, ≤25 KB); saboqlar — `docs/SABOQLAR.md` |
| **Qamrov jadvali** | `docs/QAMROV.md` |
| **Chala ishlar** | `docs/CHALA.md` |
| **Dizayn namunasi** | bot xabarlari qisqa, emoji + 1 qator, o'zbekcha lotin; natija — rasm-kartochka (`src/karta.js`, 1080×1350, to'q fon, xavf rangi), batafsil matn faqat «📖 Batafsil» tugmasida (egasi: «ko'p o'qish yoqmaydi», 2026-12-08); post/video natijasi — egasining o'zi uchun (nima · sizga kerakmi · foydasi), kanal posti emas (qaror 12) |
| **Xavfli amallar** | kanalga post (faqat egasi «✅» bilan) · Render deploy · `git push` · `.env` va cookie fayli |
| **Xavfsizlik — muhim qismlar** | egasi filtri (`EGASI_ID`) · Claude vositalari (faqat o'qish/qidiruv, Bash/Write yopiq; repo tekshiruvida faqat internet) · fayl yuklash (Telegram → `data/suhbat/fayllar`) · sirlar |
| **Kutubxona auditi** | `pnpm audit --prod --audit-level=high` — chiqishda |
| **Jonli serverlar** | hozircha yo'q (lokal); Render worker `edith` tayyorlangan, hali yaratilmagan — `docs/RENDER.md`, CH-1 |
| **Kuzatuv va kim javob beradi** | hozircha konsol jurnali; xatolar egasiga botda xabar bo'lib keladi — egasi o'zi |
| **Beqaror testlar** | yo'q (`docs/BEQAROR.md`) |
| **Deploy qachon** | (b) tayyor bo'lganda, ruxsat bilan — Render (egasi, 2026-12-07) |
| **Commit sarlavhasi** | `F<n> · Faza-…` |
| **Oxirgi yashil sana** | 2026-12-07 — `pnpm verify:tez` → 56 test o'tdi, harness to'g'ri |

## C. EDITH QOIDALARI
- **Manbalar:** nima quriladi — egasi suhbati (2026-12-07) va `HOLAT.md` → «Qarorlar». Zid kelsa — egasidan so'raladi.
- **Claude — faqat CLI orqali, obuna bilan** (`claude -p`, `CLAUDE_CODE_OAUTH_TOKEN`); API kalit ishlatilmaydi (egasi qarori 2).
- **Claude vositalari:** faqat `Read, Glob, Grep, WebSearch, WebFetch`; `Bash/Write/Edit` doim yopiq (`src/claude.js`, test bor).
- **Repo tekshiruvi** (`src/repo.js`) — faqat `WebFetch, WebSearch`; `Read/Glob/Grep` ham yopiq (begona kod matni — prompt injection). Kod yuklab olinmaydi va ishga tushirilmaydi; bitta postdan ≤ 5 repo.
- **Repo namunalari** (`src/namuna.js`) — URL begona (repo matnidan): yuklashni faqat bot kodi qiladi — https, ichki IP/DNS yo'q, tur fayl boshidan, ≤ 20 MB, 30 s; fayl hech qachon ishga tushirilmaydi. Egasi profili — `src/profil.js` (katalogdan nusxa).
- **Soha va tur** — yagona ro'yxat `src/turkum.js` (tahlil, post teglari, `docs/KANAL-KATALOG.md`); yangi soha/tur faqat shu yerga qo'shiladi.
- **Kanalga hech narsa tasdiqsiz chiqmaydi** — faqat «✅ Kanalga» tugmasi bilan.
- **Bitta post xatosi navbatni to'xtatmaydi**; tahlil yiqilsa — asl matn bilan qoralama baribir beriladi.
- **Instagram** — faqat egasi yuborgan havola yuklanadi (avtomatik kezish yo'q — hisob bloklanadi).
- **Sinov:** tashqi dasturlar (`gallery-dl`, `ffmpeg`, `claude`) testda `tushir`/`sora` almashtirgichi bilan; Telegram — `bot.api.config.use` soxta javob.
