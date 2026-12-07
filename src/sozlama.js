// Sozlamalar: .env dan o'qiladi. Sirlar faqat .env da (git'ga tushmaydi).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const ILDIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** .env faylini o'qib process.env ga qo'yadi (mavjud qiymatlar ustidan yozilmaydi). */
export function envYukla(fayl = path.join(ILDIZ, '.env')) {
  if (!fs.existsSync(fayl)) return false;
  for (const qator of fs.readFileSync(fayl, 'utf8').split(/\r?\n/)) {
    const m = qator.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let qiymat = m[2];
    if (/^(['"]).*\1$/.test(qiymat)) qiymat = qiymat.slice(1, -1);
    // Token terminaldan ikki qatorga bo'lingan holda nusxalanadi — ichidagi bo'sh joy olib tashlanadi (2026-12-07 o'lchov)
    if (m[1] === 'CLAUDE_CODE_OAUTH_TOKEN') qiymat = qiymat.replace(/\s+/g, '');
    if (process.env[m[1]] === undefined) process.env[m[1]] = qiymat;
  }
  return true;
}

/** Tizimda gallery-dl ni ishga tushiradigan Python yo'lini topadi. */
export function pythonTop(env = process.env) {
  if (env.PYTHON) return env.PYTHON;
  const lad = env.LOCALAPPDATA;
  if (lad) {
    const papka = path.join(lad, 'Python');
    if (fs.existsSync(papka)) {
      const yadro = fs.readdirSync(papka).filter((n) => n.startsWith('pythoncore-')).sort().reverse();
      for (const n of yadro) {
        const exe = path.join(papka, n, 'python.exe');
        if (fs.existsSync(exe)) return exe;
      }
    }
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

/** Claude CLI yo'lini topadi. */
export function claudeTop(env = process.env) {
  if (env.CLAUDE_BIN) return env.CLAUDE_BIN;
  const lokal = path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'claude.exe' : 'claude');
  return fs.existsSync(lokal) ? lokal : 'claude';
}

/**
 * Claude tokeni shakli: `claude setup-token` beradigan token `sk-ant-oat` bilan boshlanadi.
 * O'lchangan (2026-12-07): `.env` ga brauzer kodi qo'yilgan — CLI `401 Invalid bearer token` bergan.
 * @returns {'yoq'|'shakl-xato'|'ok'}
 */
export function claudeTokenHolati(env = process.env) {
  const t = (env.CLAUDE_CODE_OAUTH_TOKEN || '').trim();
  if (!t) return 'yoq';
  return /^sk-ant-oat\d*-[\w-]{20,}$/.test(t) ? 'ok' : 'shakl-xato';
}

export function sozlamaOl(env = process.env) {
  const token = env.EDITH_TOKEN || env.BOT_TOKEN;
  if (!token) throw new Error('EDITH_TOKEN .env faylida yo\'q');
  const dataDir = path.resolve(ILDIZ, env.DATA_DIR || 'data');
  const cookies = env.INSTAGRAM_COOKIES ? path.resolve(ILDIZ, env.INSTAGRAM_COOKIES) : null;
  return {
    token,
    egasiId: env.EGASI_ID ? Number(env.EGASI_ID) : null,
    kanalId: env.KANAL_ID || null,
    dataDir,
    cookies,
    python: pythonTop(env),
    claude: claudeTop(env),
    claudeModel: env.CLAUDE_MODEL || null,
    claudeVaqt: Number(env.CLAUDE_VAQT_SONIYA || 600) * 1000,
    yuklashVaqt: Number(env.YUKLASH_VAQT_SONIYA || 300) * 1000,
    // Render web service PORT beradi → /health ochiladi; ping — o'z tashqi manziliga (bepul reja uxlab qolmasin)
    port: env.PORT ? Number(env.PORT) : null,
    pingManzil: env.KEEPALIVE_URL === '0' ? null : env.KEEPALIVE_URL || env.RENDER_EXTERNAL_URL || null,
  };
}
