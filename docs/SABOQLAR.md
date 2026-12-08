# Saboqlar

| Sana | Nima bo'ldi | Nega | Qoida |
|---|---|---|---|
| 2026-12-07 | `node --test test/` — «Cannot find module» | Node 24 papkani argument sifatida qabul qilmaydi | test glob bilan: `node --test "test/*.test.js"` |
| 2026-12-07 | heredoc ichidagi node skriptida `\b`, `\w` regex yo'qoldi | heredoc/`node -` `\` ni yeydi (global 12-bo'lim) | regex tahriri — Edit yoki faylga yozilgan skript |
| 2026-12-07 | Instagram kirishsiz `NotFoundError` | Instagram anonim so'rovlarni bloklaydi | yuklash cookie bilan; xato matni foydalanuvchiga tushunarli |
| 2026-12-07 | `.env` dagi Claude tokeni — `401 Invalid bearer token` | `setup-token` brauzerda bergan kod tokenning o'zi emas: kod terminalga qo'yiladi, token keyin chiqadi | token `sk-ant-oat01-` bilan boshlanadi — shakl tekshiriladi |
| 2026-12-07 | Instagram videolari Telegram'da noto'g'ri o'lchamda chiqishi mumkin edi | Instagram faqat VP9 beradi (ffprobe: 10/10 vp9) | video doim ffprobe → kerak bo'lsa H.264 (`src/video.js`) |
| 2026-12-07 | Sinovda reels 1 o'rniga 2 fayl yuborildi | papkadagi `.muqova.jpg` media deb sanaldi | yordamchi fayllar (`.muqova.jpg`, `.h264.mp4`) media ro'yxatidan chiqariladi |
| 2026-12-07 | himoya `--sessiya` «~478k token» dedi | fayl hajmi/4 — yozuv faylida metadata ko'p; haqiqiy `usage` = 237k | kontekst oxirgi `usage` dan o'qiladi, yo'q bo'lsa «taxmin» deb yoziladi |
| 2026-12-07 | Tekshiruv skriptim «/kanal yuborgan — egasi emas» dedi | sed ichida regex `\s`, `\d` yeyildi — skript yolg'on edi; EGASI_ID to'g'ri (10 raqam, to'liq mos) | regexli skript — faylga Write bilan; g'alati natija — boshqa usulda qayta o'lchanadi |
| 2026-12-07 | `setup-token` tokeni terminalda chiqdi, lekin `.env` ga ko'chirilmadi | token faqat terminalda bir marta ko'rinadi | bot ishga tushganda va `/holat` da token shakli tekshiriladi |
| 2026-12-07 | Bot testi 6 yurishdan 1 tasida yiqildi | belgilangan kutish (80–120 ms) band kompyuterda yetmaydi | navbatdagi ish — shart bilan kutiladi (`kutShart`, 5 s chegara) |
| 2026-12-07 | To'g'ri token ham «noto'g'ri shaklda» chiqdi | terminal tokenni ikki qatorga bo'lgan — nusxada ichida bo'sh joy | `envYukla` tokendagi bo'sh joyni o'zi olib tashlaydi |
| 2026-12-07 | Tahlil bandi so'z o'rtasida uzildi («…, N») | 200 belgida qattiq kesilgan | so'z chegarasida kesib «…» qo'yiladi, band chegarasi 260 |
| 2026-12-07 | Botda «gallery-dl o'rnatilmagan», mening sinovlarimda esa bor edi | Claude buyruqlari sandbox'da: loyihadan tashqariga (`AppDataRoaming`) o'rnatish faqat sandbox ko'rinishiga tushgan; egasi terminalida `No module named gallery_dl` | tizimga o'rnatish — egasining terminalida (run_in_terminal); bot ishga tushishda dasturlarni tekshiradi (`src/muhit.js`) |
| 2026-12-08 | Darvoza `const kalit = crypto.randomBytes(4)…` ni sir deb ushladi (yolg'on trevoga) | sir naqshi: nomida «kalit», qiymati ≥ 20 belgi va raqamli — kod ifodasi ham tushadi | sir bo'lmagan o'zgaruvchiga «kalit/token/secret» nomi berilmaydi (`hisobotId`); naqshni ifodadan ajratish — C1 da ko'rib chiqiladi <!-- harness:sir-emas --> |
