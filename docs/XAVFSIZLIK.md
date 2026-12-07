# Xavfsizlik

## Qamrov (muhim qismlar)
egasi filtri · Claude vositalari · Telegram fayl yuklash · sirlar (`.env`, cookie)

## Tasdiqlangan
— (C1 da ovchi/tasdiqlovchi agentlar o'tkaziladi)

## Tekshirish kerak
- Claude `Read` vositasi diskdagi istalgan faylni o'qiy oladi; promptga kirgan begona caption (prompt injection) Claude'dan `.env` ni o'qib, javobga chiqarishni so'rashi mumkin → javob faqat egasiga boradi, kanalga emas (✅ talab qilinadi). Qattiqlashtirish: Claude'ni alohida papkada, `.env` siz ishga tushirish — C1.

## Rad etilgan
—

## Kutubxona auditi
`pnpm audit --prod --audit-level=high` — C1 da.
