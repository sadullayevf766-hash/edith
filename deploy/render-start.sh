#!/bin/sh
# Render'da ishga tushirish. Render "Secret Files" /etc/secrets ichida faqat o'qiladi, gallery-dl esa cookie faylini
# yangilab yozadi — shuning uchun cookie yoziladigan DATA_DIR ga nusxalanadi (har ishga tushishda Secret File'dan yangidan).
set -eu
D="${DATA_DIR:-/data}"
C="${INSTAGRAM_COOKIES:-$D/cookies/instagram.txt}"
mkdir -p "$D" "$(dirname "$C")"
if [ -f /etc/secrets/instagram.txt ]; then
  cp /etc/secrets/instagram.txt "$C"
  chmod 600 "$C"
  echo "secret file: instagram.txt nusxalandi"
else
  echo "secret file yo'q: /etc/secrets/instagram.txt — Instagram cookie'siz ishlaydi (ko'p postlar yuklanmaydi)"
fi
exec node src/index.js
