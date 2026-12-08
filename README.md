# Edith

Shaxsiy tadqiqotchi Telegram bot: Instagram havolasini yuborasiz → yuklab oladi, tahlil qiladi, ko'rsatadi → «✅» bilan kanalga joylaydi. Istalgan savolga internetdan izlab javob beradi.
Har postga soha va tur tegini qo'yadi (`src/turkum.js`). GitHub havolasi yoki postdagi repolarni kodini o'qib tekshiradi: xavfi va foydalanishga arziydimi.
Kanaldagi eski postlar katalogi — `docs/KANAL-KATALOG.md`.

## Ishga tushirish (Windows)
1. `pnpm install` · `pip install gallery-dl` · ffmpeg (bor).
2. `.env` (namuna — `.env.example`): `EDITH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN` (`claude setup-token`), `INSTAGRAM_COOKIES`.
3. `pnpm start` → botga `/start` → ko'rsatilgan ID ni `.env` ga `EGASI_ID=` → qayta `pnpm start`.
4. Kanaldagi istalgan postni botga forward qiling — kanal ulanadi (`/kanal` bilan tekshiring).

Tekshiruv: `pnpm verify:tez`.
