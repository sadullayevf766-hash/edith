# Edith'ni Render'ga joylash — qadamma-qadam

> Bot kompyuteringiz o'chiq bo'lsa ham ishlashi uchun Render serverida yuradi. Fayllar tayyor: `Dockerfile`, `render.yaml`,
> `deploy/render-start.sh`. Quyidagi ishlar Render saytida, sizning hisobingizda qilinadi.

## 0. Hozir — bepul sinov

`render.yaml` hozir **bepul** variantda (egasi, 2026-12-07: «bepul holatda ham ishlasa shunda davom etamiz»):

- Bepul xizmat 15 daqiqa hech kim kirmasa uxlab qoladi. Edith o'z manziliga 10 daqiqada bir «salom» yuboradi — uxlamaydi
  (Yukla Bot'da shu usul ishlayapti).
- **Bepul soat chegarasi:** Render bitta hisobga oyiga 750 bepul soat beradi. Yukla Bot ham bepul va doim uyg'oq (~744 soat).
  Ikkalasi birga ~1 490 soat — oy o'rtasida Render **ikkala** botni ham oy oxirigacha to'xtatadi. Sinov uchun yetadi, doimiy
  ishlash uchun — pullik variant (pastda).
- Xotira 512 MB, protsessor juda sust: video o'girish va Claude javobi kompyuterdagidan ancha sekin bo'ladi.
- Disk yo'q: har qayta ishga tushishda kutilayotgan qoralamalar, suhbat davomi va «joylangan» ro'yxati o'chadi. Kanal
  `KANAL_ID` dan olinadi, shuning uchun uni albatta kiriting.

**Pullik variant (keyin, kerak bo'lsa):** Background Worker «Starter» ≈ $7/oy + 1 GB disk ≈ $0,25/oy — uxlamaydi, holat
saqlanadi, Yukla Bot soatlarini yemaydi. Narxlar taxmin — Render to'lov sahifasida ko'ring. O'tish kerak bo'lsa Claude'ga ayting.

## 1. Kerakli narsalarni tayyorlab qo'ying

1. **Bot tokeni** — `.env` faylidagi `EDITH_TOKEN` qiymati.
2. **Telegram ID** — `.env` dagi `EGASI_ID`.
3. **Kanal ID** — kompyuterdagi botni bir marta ishga tushirsangiz, terminalda `kanal: -100…` qatori chiqadi; shu raqam.
4. **Claude tokeni** — `.env` dagi `CLAUDE_CODE_OAUTH_TOKEN` (`sk-ant-oat01-…`). Bo'sh joysiz, bitta qatorda.
5. **Instagram cookie** — `cookies/instagram.txt` fayli (kompyuterda, `D:\Edith\cookies\`).

Bularni hech kimga yubormang va chatga yozmang — faqat Render paneliga qo'yasiz.

## 2. Kodni GitHub'ga chiqarish

Render kodni GitHub'dan oladi: `github.com/sadullayevf766-hash/edith` (private). Claude ruxsatingiz bilan push qiladi.

Render'da repo ro'yxatida `edith` chiqmasa — Render'ning GitHub ilovasiga shu repo'ga ruxsat berilmagan. Public qilishdan
xavfsizroq yo'l: [github.com/settings/installations](https://github.com/settings/installations) → **Render** → **Configure** →
**Repository access** → `edith` ni qo'shing → **Save**. Baribir public qilsangiz — deploy tugagach darrov private'ga qaytaring.

## 3. Render'da xizmat yaratish

1. [dashboard.render.com](https://dashboard.render.com) → kirish.
2. **New +** → **Blueprint** → Edith repozitoriyasini tanlang → **Connect**.
3. Render `render.yaml` ni o'qib, `edith` (Web Service, Free) ni ko'rsatadi va qiymatlarni so'raydi:
   - `EDITH_TOKEN` — bot tokeni
   - `EGASI_ID` — Telegram ID
   - `KANAL_ID` — kanal ID (`-100…`) — bepulda majburiy
   - `CLAUDE_CODE_OAUTH_TOKEN` — Claude tokeni
4. **Apply** — hozircha bosmang, avval 4-qadam.

(Blueprint'ni Claude ham yaratib berishi mumkin — unda Render sizga havola beradi, qiymatlarni o'sha sahifada kiritasiz.)

## 4. Kompyuterdagi botni to'xtating — muhim

Bitta bot tokeni bilan faqat **bitta** nusxa ishlay oladi. Kompyuterda `pnpm start` ochiq terminal bo'lsa — o'sha oynada
**Ctrl + C** bosing va «Edith to'xtatilmoqda…» chiqqanini ko'ring. Aks holda ikkalasi ham xato beradi (`409 Conflict`).
Keyin **Apply** bosing.

## 5. Instagram cookie'ni qo'shish

1. Render → `edith` xizmati → **Environment** → **Secret Files** → **Add Secret File**.
2. Nom (Filename): `instagram.txt` — aynan shunday.
3. Mazmun (Contents): `cookies/instagram.txt` faylini Bloknot bilan oching, hammasini nusxalab qo'ying → **Save**.
4. **Manual Deploy** → **Deploy latest commit** (cookie faqat qayta ishga tushganda o'qiladi).

## 6. Ishlayotganini tekshirish

Render → `edith` → **Logs**. Quyidagilar chiqishi kerak:

```
secret file: instagram.txt nusxalandi
health: port 10000 (/health), ping 10 daqiqada bir
Edith ishga tushdi: @EdithResearcherAssistantBot
  instagram cookie: bor
  gallery-dl: 1.32.22
  ffmpeg: ffmpeg version …
  ffprobe: ffprobe version …
```

Keyin botga bitta Instagram havolasini yuboring → ko'rib chiqish keladi → «✅ Kanalga» → kanalda post.

| Jurnalda | Ma'nosi | Nima qilish |
|---|---|---|
| `409 Conflict` | boshqa nusxa ishlayapti | kompyuterdagi botni to'xtating (4-qadam) |
| `secret file yo'q` | cookie qo'shilmagan | 5-qadam |
| `⚠️ CLAUDE_CODE_OAUTH_TOKEN noto'g'ri shaklda` | token xato ko'chirilgan | Environment → qiymatni qayta qo'ying |
| `health: ping yiqildi` | o'ziga «salom» yetmadi — 15 daqiqadan keyin uxlashi mumkin | bir martalik bo'lsa — kutiladi; takrorlansa Claude'ga ayting |
| `Out of memory` / qayta-qayta ishga tushish | 512 MB yetmadi (uzun video + Claude birga) | pullik reja (0-bo'lim) |
| Xizmat «Suspended», sabab — free hours | oylik 750 bepul soat tugadi (Yukla Bot bilan birga) | oy boshida o'zi qaytadi yoki pullik reja |

## Keyin

- **Cookie eskirsa** (bot «cookie eskirgan» desa): yangi `instagram.txt` ni Secret Files'da almashtirib → Manual Deploy.
  Yukla Bot bilan bir hisob — u yerda yangilasangiz, bu yerda ham almashtiring.
- **Claude tokeni** — `claude setup-token` bergan token taxminan bir yil amal qiladi; tugasa — Environment'da yangilang.
- **Kod o'zgarsa** — avtomatik deploy o'chiq: Claude push qilgach, Render'da **Manual Deploy** bosiladi.
- **Kompyuterda yana ishlatmoqchi bo'lsangiz** — avval Render'da xizmatni **Suspend** qiling, keyin `pnpm start`.
