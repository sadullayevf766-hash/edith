# Edith'ni Render'ga joylash — qadamma-qadam

> Bot kompyuteringiz o'chiq bo'lsa ham ishlashi uchun Render serverida yuradi. Fayllar tayyor: `Dockerfile`, `render.yaml`,
> `deploy/render-start.sh`. Quyidagi ishlar Render saytida, sizning hisobingizda qilinadi.

## 0. Avval tanlang: disk kerakmi?

| Variant | Oyiga (taxmin) | Nima saqlanadi | Kamchiligi |
|---|---|---|---|
| **1. Disk bilan (tavsiya)** | ≈ $7 + $0,25 | kanal, kutilayotgan qoralamalar, suhbat davomi — qayta ishga tushganda ham | deploy paytida bot ~1 daqiqa o'chadi |
| 2. Disksiz | ≈ $7 | faqat `KANAL_ID` (panelda yozilgani) | har deployda qoralamalar va suhbat davomi o'chadi; deploy paytida ikki nusxa bir lahza ustma-ust tushib, jurnalda `409` chiqishi mumkin (o'zi o'tadi) |

Narxlar — Render «Starter» worker (512 MB xotira) va 1 GB disk; aniq narxni Render to'lov sahifasida ko'ring.
Bepul variant yo'q: Render bepul rejasi faqat sayt (web) uchun, u 15 daqiqada uxlab qoladi — bot uchun yaramaydi.
2-variantni tanlasangiz — `render.yaml` dagi `disk:` bo'limini (4 qator) o'chirish kerak, Claude'ga ayting.

## 1. Kerakli narsalarni tayyorlab qo'ying

1. **Bot tokeni** — `.env` faylidagi `EDITH_TOKEN` qiymati.
2. **Telegram ID** — `.env` dagi `EGASI_ID`.
3. **Kanal ID** — kompyuterdagi botni bir marta ishga tushirsangiz, terminalda `kanal: -100…` qatori chiqadi; shu raqam.
4. **Claude tokeni** — `.env` dagi `CLAUDE_CODE_OAUTH_TOKEN` (`sk-ant-oat01-…`). Bo'sh joysiz, bitta qatorda.
5. **Instagram cookie** — `cookies/instagram.txt` fayli (kompyuterda, `D:\Edith\cookies\`).

Bularni hech kimga yubormang va chatga yozmang — faqat Render paneliga qo'yasiz.

## 2. Kodni GitHub'ga chiqarish

Render kodni GitHub'dan oladi. Claude'ga «Edith'ni GitHub'ga push qil» deng — u sizdan ruxsat so'rab chiqaradi.
Repo yopiq (private) bo'lsa — Render'ni GitHub hisobingizga ulash kerak (3-qadamda Render o'zi so'raydi).

## 3. Render'da xizmat yaratish

1. [dashboard.render.com](https://dashboard.render.com) → kirish.
2. **New +** → **Blueprint** → Edith repozitoriyasini tanlang → **Connect**.
3. Render `render.yaml` ni o'qib, `edith` (Background Worker) ni ko'rsatadi va qiymatlarni so'raydi:
   - `EDITH_TOKEN` — bot tokeni
   - `EGASI_ID` — Telegram ID
   - `KANAL_ID` — kanal ID (`-100…`)
   - `CLAUDE_CODE_OAUTH_TOKEN` — Claude tokeni
   - `CLAUDE_MODEL` — bo'sh qoldiring
4. **Apply** — hozircha bosmang, avval 4-qadam.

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
| `Out of memory` / qayta-qayta ishga tushish | 512 MB yetmadi (uzun video + Claude birga) | Settings → Instance Type → Standard (≈ $25/oy) |

## Keyin

- **Cookie eskirsa** (bot «cookie eskirgan» desa): yangi `instagram.txt` ni Secret Files'da almashtirib → Manual Deploy.
  Yukla Bot bilan bir hisob — u yerda yangilasangiz, bu yerda ham almashtiring.
- **Claude tokeni** — `claude setup-token` bergan token taxminan bir yil amal qiladi; tugasa — Environment'da yangilang.
- **Kod o'zgarsa** — avtomatik deploy o'chiq: Claude push qilgach, Render'da **Manual Deploy** bosiladi.
- **Kompyuterda yana ishlatmoqchi bo'lsangiz** — avval Render'da xizmatni **Suspend** qiling, keyin `pnpm start`.
