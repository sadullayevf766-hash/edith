# Qamrov

| Bo'lim | Holat | Faza | Tekshiruv | Qolib ketgan narsa |
|---|---|---|---|---|
| Havola ajratish | qurilgan | Faza-1 | `test/modullar.test.js` havola | — |
| Instagram yuklash (gallery-dl) | qurilgan | Faza-2 (karusel 9 video, reels) | test + jonli skript | rasm post, story — CH-4 |
| Video o'girish (VP9 → H.264) | qurilgan | Faza-2 (haqiqiy reels, Telegram'ga yuborildi) | `test/video.test.js` (haqiqiy ffmpeg) | — |
| Videodan kadr | qurilgan | Faza-2 (lokal ffmpeg, 4 kadr) | test + jonli skript | — |
| Claude suhbati | qurilgan · sinalmagan jonli | Faza-1 | soxta `sora` bilan test | CH-4 |
| Post matni / media guruh | qurilgan | Faza-1 | test (1, 12 fayl, uzun matn) | 50 MB+ — CH-6 |
| Bot oqimi (egasi, kanal, ✅/✏️/❌) | qurilgan | Faza-2 (reels → ✅ → kanal, egasi) | `test/bot.test.js` + jonli | ✏️, ❌, rasm post — CH-4 |
| Telegram'ga yuborilgan video (video, dumaloq, GIF, video-hujjat) | qurilgan | Faza-1 | `test/bot.test.js` (soxta getFile va fayl serveri) + mutatsiya 6/6 | jonli — CH-18 |
| Claude tahlili | qurilgan | Faza-2 (reels, 35 s) | jonli skript + kanal posti | — |
| Bot ishga tushishi | qurilgan | Faza-2 (Telegram'ga ulandi) | `node src/index.js` | — |
| Darvozalar | qurilgan | Faza-1 | `test/darvoza.test.js` (haqiqiy git repo, hooklar) | qamrov/mutatsiya — CH-7 |
| Deploy (Render, bepul web) | yarim — `Dockerfile`, `render.yaml`, `docs/RENDER.md` (F6, F7) | Faza-1 | start skripti sinovi, `pnpm install --prod` toza papkada; obraz yig'ilmagan (Docker yo'q) | CH-1, CH-9 |
| Soha va tur (turkum, teglar) | qurilgan | Faza-1 | `test/turkum.test.js` | jonli Instagram postida — CH-10 |
| Repo kartochkasi (rasm + «Batafsil») | qurilgan | Faza-1 (lokal haqiqiy PNG, jonli Claude matni bilan) | `test/turkum.test.js` (haqiqiy resvg PNG) + mutatsiya 9/9 | Render'da shrift bilan — CH-12 |
| Egasi uchun tahlil (foydasi, ishlatish, sizga; kanal — ixtiyoriy «📤») | qurilgan | Faza-1 | `test/egasi.test.js`, `test/bot.test.js` + mutatsiya 13/13 | jonli Claude va Telegram — CH-16 |
| Repo namunalari (rasm/GIF/video → albom, sayt/YouTube → tugma) | qurilgan | Faza-1 (jonli Claude + haqiqiy https yuklash lokal) | `test/namuna.test.js` (soxta fetch, soxta Telegram, DNS mock) + mutatsiya 25/25 | Telegram'da albom jonli ko'rilmagan, Render — CH-14 |
| «Sizga kerakmi» bahosi va o'xshashi (`src/profil.js`) | qurilgan | Faza-1 (jonli Claude javobi) | `test/namuna.test.js` (profil ↔ katalog, so'rov, kartochka) | profil katalog bilan qo'lda yangilanadi — CH-15 |
| Repo tekshiruvi (GitHub, xavf va foyda) | qurilgan | Faza-2 (haqiqiy Claude CLI, 2 repo) | `test/turkum.test.js` + mutatsiya 9/9 + jonli skript | bot orqali jonli — CH-10 |
| Kanal katalogi (299 post) | qurilgan | — (hujjat) | `docs/KANAL-KATALOG.md`, yig'indi 299 | eski postlarga teg — CH-11 |
| `/health` va ping (bepul uyg'oq) | qurilgan | Faza-1 | `test/salomatlik.test.js` (haqiqiy HTTP server, soxta fetch) | jonli Render'da — CH-1 |
