# Chala ishlar

| ID | Nima chala | Qayerdan | Kim / qaysi faza yopadi | Holat |
|---|---|---|---|---|
| CH-1 | Render deploy: Dockerfile (Node 24 + Python gallery-dl + ffmpeg + Claude CLI), `.env` qiymatlari Render'da, doimiy disk `data/` | F0 · egasi qarori 1 | keyingi faza, egasi ruxsati bilan | ochiq |
| CH-2 | Claude CLI kirishi eskirgan; `.env` ga token o'rniga brauzer kodi qo'yilgan (`401 Invalid bearer token`) | F0, F1 · o'lchov | egasi | yopildi F3 (jonli tahlil 35 s) |
| CH-3 | Instagram kirishsiz bloklaydi (`NotFoundError`) — cookies.txt kerak | F0 · o'lchov | egasi | yopildi F1 (Yukla Bot cookie) |
| CH-4 | Faza-2 jonli sinov: Claude tahlili, rasm post, story, kanalga post, tahrirlash, suhbat (yuklash+video+Telegram — o'tdi F1) | F0 | CH-2 dan keyin | ochiq |
| CH-5 | Reels ovozini matnga aylantirish yo'q — tahlil faqat kadr va caption bo'yicha | F0 | taklif, egasi qarori | ochiq · egasi |
| CH-6 | 50 MB dan katta video yuborilmaydi (Bot API chegarasi) — siqish yo'q | F0 | taklif | ochiq |
| CH-8 | Beqaror test (noma'lum) — 2 marta birinchi yurishda yiqildi, jurnal saqlanmagan | F3, F4 | yiqilsa — jurnal bilan aniqlash | ochiq |
| CH-7 | Qamrov 100% va mutatsiya katalogi darvozalar uchun avtomat emas (4 ta qo'lda mutatsiya — ushlandi) | F0 · standart 10-bo'lim | C1 | ochiq |
