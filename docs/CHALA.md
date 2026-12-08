# Chala ishlar

| ID | Nima chala | Qayerdan | Kim / qaysi faza yopadi | Holat |
|---|---|---|---|---|
| CH-1 | Render deploy: fayllar tayyor (F6, F7 bepul web); Render'da ishga tushdi (`edith-bqif.onrender.com/health` ok); qolgani — jonli oqim havola → ✅ → kanal, reels vaqti va xotira | F0 · egasi qarori 1, 7, 8 | egasi ruxsati bilan | ochiq · egasi |
| CH-2 | Claude CLI kirishi eskirgan; `.env` ga token o'rniga brauzer kodi qo'yilgan (`401 Invalid bearer token`) | F0, F1 · o'lchov | egasi | yopildi F3 (jonli tahlil 35 s) |
| CH-3 | Instagram kirishsiz bloklaydi (`NotFoundError`) — cookies.txt kerak | F0 · o'lchov | egasi | yopildi F1 (Yukla Bot cookie) |
| CH-4 | Faza-2 jonli sinov qolgani: rasm post, karusel kanalga, story, ✏️ tahrir, savol-javob, rasm/fayl tahlili (reels → kanal — o'tdi F5) | F0 | egasi bilan | ochiq |
| CH-5 | Reels ovozini matnga aylantirish yo'q — tahlil faqat kadr va caption bo'yicha | F0 | taklif, egasi qarori | ochiq · egasi |
| CH-6 | 50 MB dan katta video yuborilmaydi (Bot API chegarasi) — siqish yo'q | F0 | taklif | ochiq |
| CH-8 | Beqaror test — sababi topildi (2026-12-08, F10 jurnali): `Ombor.saqla` da Windows `renameSync` → `EPERM` (`.tmp` fayl band); yakka 3/3 yashil. 2026-12-08 F12: commit hookida «bot: matnni tahrirlash» yiqildi — yakka 3/3, to'liq to'plam 5/5 yashil. Bot ham Windows'da ishlaydi — xuddi shu xato tugma bosilganda chiqishi mumkin | F3, F4, F10 | taklif: rename'ga qisqa qayta urinish (alohida ish) | ochiq |
| CH-9 | Docker obrazi lokal yig'ilmagan — bu kompyuterda Docker yo'q; vositalar tekshiruvi Dockerfile ichida (biri yo'q bo'lsa build yiqiladi) | F6 | birinchi Render build jurnali | yopildi — Render build o'tdi, jurnalda gallery-dl 1.32.22, ffmpeg/ffprobe 5.1.9 (2026-12-07) |
| CH-10 | Soha/tur teglari, topilgan havolalar va postdagi repo tekshiruvi bot orqali jonli sinalmagan (Instagram karusel → ko'rib chiqish → repo hisoboti) | F8 | egasi bilan | ochiq |
| CH-12 | Kartochka Render'da sinalmagan (obraz Docker'siz yig'ilmaydi; `fonts-dejavu-core` qo'shildi, build tekshiradi); qoralama posti hali matn — kartochka faqat repo uchun; video/animatsiya ko'rinishi — taklif | F9 | egasi bilan jonli; video — egasi qarori | ochiq |
| CH-11 | Kanaldagi 299 eski postga teg qo'yilmagan (katalog — faqat hujjat); takror to'plamlar (#277–288, #289–296) o'chirilmagan | F8 · katalog | egasi qarori (kanalga yozish) | ochiq · egasi |
| CH-13 | Deploy almashinuvida ikki nusxa 409 bilan yiqilib qayta turadi (har deployda ~20 s) — 409 da jarayon o'lmasin, qayta urinsin | F7–F9 · Render jurnali | taklif | ochiq |
| CH-14 | Repo namunalari Telegram'da jonli ko'rilmagan (albom: kartochka + rasm/video, ostida tugmalar); Render'da yuklash va GIF → MP4 sinalmagan | F10 | egasi bilan jonli; deploy — ruxsat bilan | ochiq |
| CH-15 | `src/profil.js` (kanalda bor skill'lar ro'yxati) katalogdan qo'lda nusxa — kanalga yangi skill qo'shilsa ro'yxat eskiradi (test faqat «ro'yxatdagi nom katalogda bor»ni tekshiradi) | F10 | katalog yangilanganda; taklif — kanal postlaridan avtomatik | ochiq |
| CH-16 | F11: post tahlili yangi maydonlar (foydasi, ishlatish, sizga, oxshashi) bilan haqiqiy Claude'da sinalmagan; Telegram'da «Siz uchun tahlil» va «📤 Kanalga» oqimi jonli ko'rilmagan | F11 | egasi bilan jonli | ochiq |
| CH-17 | Loyiha `CLAUDE.md` F11 ga moslanmagan (dizayn namunasi: post natijasi — egasi uchun qisqa izoh + «📖 Batafsil»; «Kanalga» — ixtiyoriy) | F11 | asosiy sessiya | yopildi F12 |
| CH-18 | F12: Telegram'ga to'g'ridan yuborilgan video jonli sinalmagan (Render'da yuklash, kadr, tahlil); 20 MB dan katta video — Bot API yuklab ololmaydi | F12 | egasi bilan jonli; katta video — taklif (Instagram havolasi yoki siqib yuborish) | ochiq |
| CH-7 | Qamrov 100% va mutatsiya katalogi darvozalar uchun avtomat emas (4 ta qo'lda mutatsiya — ushlandi) | F0 · standart 10-bo'lim | C1 | ochiq |
