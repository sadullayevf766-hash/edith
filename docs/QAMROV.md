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
| Claude tahlili | qurilgan | Faza-2 (reels, 35 s) | jonli skript + kanal posti | — |
| Bot ishga tushishi | qurilgan | Faza-2 (Telegram'ga ulandi) | `node src/index.js` | — |
| Darvozalar | qurilgan | Faza-1 | `test/darvoza.test.js` (haqiqiy git repo, hooklar) | qamrov/mutatsiya — CH-7 |
| Deploy (Render, bepul web) | yarim — `Dockerfile`, `render.yaml`, `docs/RENDER.md` (F6, F7) | Faza-1 | start skripti sinovi, `pnpm install --prod` toza papkada; obraz yig'ilmagan (Docker yo'q) | CH-1, CH-9 |
| `/health` va ping (bepul uyg'oq) | qurilgan | Faza-1 | `test/salomatlik.test.js` (haqiqiy HTTP server, soxta fetch) | jonli Render'da — CH-1 |
