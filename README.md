# Edith

Shaxsiy tadqiqotchi Telegram bot: Instagram havolasini yuborasiz → yuklab oladi, tahlil qiladi, ko'rsatadi → «✅» bilan kanalga joylaydi. Istalgan savolga internetdan izlab javob beradi.

## Ishga tushirish (Windows)
1. `pnpm install` · `pip install gallery-dl` · ffmpeg (bor).
2. `.env` (namuna — `.env.example`): `EDITH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN` (`claude setup-token`), `INSTAGRAM_COOKIES`.
3. `pnpm start` → botga `/start` → ko'rsatilgan ID ni `.env` ga `EGASI_ID=` → qayta `pnpm start`.
4. Kanaldagi istalgan postni botga forward qiling — kanal ulanadi (`/kanal` bilan tekshiring).

Tekshiruv: `pnpm verify:tez`.
