# Edith — Render (yoki istalgan Docker xosti) uchun obraz.
# Ichida: Node 24 · Python 3 + gallery-dl (venv) · ffmpeg/ffprobe (libx264) · Claude Code CLI (npm).
# Har vosita yig'ish paytida tekshiriladi — bittasi yo'q bo'lsa build yiqiladi (Render jurnalida ko'rinadi).
FROM node:24-bookworm-slim

ARG PNPM_VERSION=10.33.0
# gallery-dl 1.32.22 — egasi kompyuterida Instagram bilan jonli ishlagan versiya (2026-12-07, F4)
ARG GALLERY_DL_VERSION=1.32.22
# Claude Code 2.1.311 — egasi kompyuterida jonli tahlil bergan versiya (2026-12-07, F3)
ARG CLAUDE_CODE_VERSION=2.1.311

RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg ca-certificates python3 python3-venv fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

RUN set -eu; \
    python3 -m venv /opt/gdl; \
    /opt/gdl/bin/pip install --no-cache-dir "gallery-dl==${GALLERY_DL_VERSION}"; \
    /opt/gdl/bin/pip check; \
    /opt/gdl/bin/python -m gallery_dl --version; \
    ffmpeg -hide_banner -encoders | grep -q libx264; \
    ffprobe -version | head -1; \
    test -f /usr/share/fonts/truetype/dejavu/DejaVuSans.ttf

RUN set -eu; \
    npm install -g --no-fund --no-audit "@anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}"; \
    npm cache clean --force; \
    claude --version

WORKDIR /app
COPY package.json pnpm-lock.yaml ./
# --ignore-scripts: "prepare" (git hooklari) obrazda kerak emas, git ham yo'q
RUN npx -y pnpm@${PNPM_VERSION} install --prod --frozen-lockfile --ignore-scripts
COPY src ./src
COPY deploy/render-start.sh ./deploy/render-start.sh

RUN mkdir -p /data && chown node:node /data
USER node

# DATA_DIR — holat.json, suhbat va ish papkalari. INSTAGRAM_COOKIES — start skripti Secret File'dan shu yerga nusxalaydi.
# DISABLE_AUTOUPDATER — Claude CLI obraz ichida o'zini yangilamasin (versiya yuqorida qat'iy).
ENV NODE_ENV=production \
    DATA_DIR=/data \
    INSTAGRAM_COOKIES=/data/cookies/instagram.txt \
    PYTHON=/opt/gdl/bin/python \
    CLAUDE_BIN=claude \
    DISABLE_AUTOUPDATER=1

CMD ["sh", "deploy/render-start.sh"]
