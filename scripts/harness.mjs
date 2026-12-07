#!/usr/bin/env node
// Harness darvozasi: sir, holat fayli, commit matni, tarix tekshiruvi.
// Har rejim oxirida bitta natija qatori: "harness v1 (<rejim>): to'g'ri|buzildi" — hook shu qatorga qaraydi.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const VERSIYA = 1;
const QATOR_CHEGARA = 300;
const HOLAT_KB = 25;
const CLAUDE_KB = 40;
const LOCK = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/;

// ---------------- Sir naqshlari ----------------
const ANIQ = [
  ['telegram-token', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
  ['anthropic-kalit', /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ['openai-kalit', /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/],
  ['github-token', /\b(?:ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['aws-kalit', /\bAKIA[0-9A-Z]{16}\b/],
  ['maxfiy-kalit', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
const NOMLI = /(?:token|secret|password|passwd|parol|api_key|apikey|access_key|private_key|kalit)\w*["']?\s*[:=]\s*["'`]?([^\s"'`,;)]{20,})/i;
const URL_TOKEN = /[?&](?:token|key|secret|api_key)=([^&\s"']{20,})/i;
const BAZA = /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis):\/\/[^:\s/@]+:([^@\s]+)@([^\s/:?]+)/i;
const QISQA_PAROL = /(?:password|passwd|parol|pass)["']?\s*[:=]\s*["']?([^\s"',;)]{8,})/i;
const LOKAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1|0\.0\.0\.0|db|postgres|host\.docker\.internal)$/i;

export function niqobla(s) {
  return s.length <= 6 ? '***' : s.slice(0, 4) + '…' + `(${s.length})`;
}

const sinovFayli = (f) => /(^|[\\/])(test|tests|__tests__)[\\/]|\.(test|spec)\.[cm]?[jt]s$/.test(f);
const ozgaruvchimi = (v) => /^(\$|\$\{|process\.env|env\.|os\.environ|<|\{\{|%)/.test(v) || /^(changeme|xxx+|\*+|parol|password)$/i.test(v);

/** @returns {{fayl:string, qator:number, tur:string, namuna:string}[]} */
export function sirTop(matn, fayl = '') {
  const topildi = [];
  const qatorlar = matn.split(/\r?\n/);
  qatorlar.forEach((q, i) => {
    for (const [tur, re] of ANIQ) {
      const m = q.match(re);
      if (m) topildi.push({ fayl, qator: i + 1, tur, namuna: niqobla(m[0]) });
    }
    if (q.includes('harness:sir-emas')) return;
    let m = q.match(URL_TOKEN);
    if (m && !ozgaruvchimi(m[1])) topildi.push({ fayl, qator: i + 1, tur: 'url-token', namuna: niqobla(m[1]) });
    m = q.match(NOMLI);
    if (m && /\d/.test(m[1]) && !ozgaruvchimi(m[1]) && !topildi.some((t) => t.qator === i + 1)) {
      topildi.push({ fayl, qator: i + 1, tur: 'nomli-qiymat', namuna: niqobla(m[1]) });
    }
    m = q.match(BAZA);
    if (m && !LOKAL.test(m[2]) && !ozgaruvchimi(m[1])) topildi.push({ fayl, qator: i + 1, tur: 'parolli-baza-manzili', namuna: niqobla(m[1]) });
    if (!sinovFayli(fayl)) {
      m = q.match(QISQA_PAROL);
      if (m && /[A-Za-z]/.test(m[1]) && /\d/.test(m[1]) && !ozgaruvchimi(m[1]) && !topildi.some((t) => t.qator === i + 1)) {
        topildi.push({ fayl, qator: i + 1, tur: 'parol', namuna: niqobla(m[1]) });
      }
    }
  });
  return topildi;
}

// ---------------- Yordamchilar ----------------
function git(args, opts = {}) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], ...opts });
}
function sozlama(ildiz) {
  const f = path.join(ildiz, 'harness.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
}
const ikkilik = (buf) => buf.subarray(0, 8000).includes(0);

export function hajmTekshir(nom, matn, s = {}) {
  const x = [];
  const bayt = Buffer.byteLength(matn);
  if (nom === (s.holat || 'HOLAT.md')) {
    const q = matn.split(/\r?\n/).length;
    if (q > (s.holatQator || QATOR_CHEGARA)) x.push(`${nom}: ${q} qator (chegara ${s.holatQator || QATOR_CHEGARA}) — eski bo'limni docs/arxiv/ ga ko'chiring`);
    if (bayt > (s.holatKB || HOLAT_KB) * 1024) x.push(`${nom}: ${(bayt / 1024).toFixed(1)} KB (chegara ${s.holatKB || HOLAT_KB} KB)`);
  }
  if (nom === 'CLAUDE.md' && bayt > (s.claudeKB || CLAUDE_KB) * 1024) x.push(`CLAUDE.md: ${(bayt / 1024).toFixed(1)} KB (chegara ${s.claudeKB || CLAUDE_KB} KB)`);
  return x;
}

export function kodmi(f, s = {}) {
  if (/\.md$/i.test(f) || LOCK.test(f)) return false;
  return !(s.kodEmas || []).some((n) => f === n || f.startsWith(n.replace(/\/?$/, '/')));
}

export function commitMatniTekshir(matn, s = {}) {
  const qatorlar = matn.split(/\r?\n/).filter((q) => !q.startsWith('#'));
  const sarlavha = (qatorlar[0] || '').trim();
  const x = [];
  if (/^(Merge|Revert) /.test(sarlavha)) return x;
  if (s.sarlavha !== 'erkin' && !/^[FC]\d+ · Faza-[12]: \S/.test(sarlavha)) {
    x.push(`sarlavha "F<n> · Faza-1: … " yoki "C<n> · Faza-2: …" shaklida emas: "${sarlavha}"`);
  }
  const tana = qatorlar.slice(1).join('\n');
  if (!/^O'zgardi: \S/m.test(tana)) x.push("tanada \"O'zgardi: …\" qatori yo'q");
  if (!/^Tekshirildi: .+→/m.test(tana)) x.push('tanada "Tekshirildi: <buyruq> → <natija>" qatori yo\'q');
  if (!/^Tekshirilmadi: \S/m.test(tana)) x.push('tanada "Tekshirilmadi: …" qatori yo\'q (yo\'q bo\'lsa «—»)');
  return x;
}

// ---------------- Rejimlar ----------------
function staged(ildiz) {
  const s = sozlama(ildiz);
  const x = [];
  const fayllar = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR'], { cwd: ildiz }).split('\n').filter(Boolean);
  for (const f of fayllar) {
    if (/(^|\/)\.env(\.[^/]*)?$/.test(f) && !/\.example$/.test(f)) {
      x.push(`${f}: sirli fayl commitga qo'shilgan — olib tashlang (git restore --staged ${f})`);
      continue;
    }
    const buf = execFileSync('git', ['show', `:${f}`], { cwd: ildiz, maxBuffer: 256 * 1024 * 1024 });
    if (ikkilik(buf)) continue;
    const matn = buf.toString('utf8');
    for (const t of sirTop(matn, f)) x.push(`SIR ${t.fayl}:${t.qator} (${t.tur}) ${t.namuna}`);
    x.push(...hajmTekshir(f, matn, s));
  }
  const holat = s.holat || 'HOLAT.md';
  if (fayllar.some((f) => kodmi(f, s)) && !fayllar.includes(holat)) {
    x.push(`kod o'zgardi, lekin ${holat} yangilanmagan — natija va keyingi qadamni yozing`);
  }
  return x;
}

function hammasi(ildiz) {
  const s = sozlama(ildiz);
  const x = [];
  const fayllar = git(['ls-files', '-co', '--exclude-standard'], { cwd: ildiz }).split('\n').filter(Boolean);
  for (const f of fayllar) {
    const yol = path.join(ildiz, f);
    if (!fs.existsSync(yol) || fs.statSync(yol).isDirectory()) continue;
    const buf = fs.readFileSync(yol);
    if (ikkilik(buf)) continue;
    const matn = buf.toString('utf8');
    for (const t of sirTop(matn, f)) x.push(`SIR ${t.fayl}:${t.qator} (${t.tur}) ${t.namuna}`);
    x.push(...hajmTekshir(f, matn, s));
  }
  if (fs.existsSync(path.join(ildiz, '.env'))) {
    try {
      git(['check-ignore', '-q', '.env'], { cwd: ildiz });
    } catch {
      x.push('.env git tomonidan e\'tiborsiz qoldirilmagan — .gitignore ga qo\'shing');
    }
  }
  if (!fs.existsSync(path.join(ildiz, s.holat || 'HOLAT.md'))) x.push(`${s.holat || 'HOLAT.md'} yo'q`);
  if (!fs.existsSync(path.join(ildiz, 'CLAUDE.md'))) x.push('CLAUDE.md yo\'q');
  return x;
}

function belgiYangila(ildiz, yashil) {
  let gitDir;
  try {
    gitDir = path.resolve(ildiz, git(['rev-parse', '--git-dir'], { cwd: ildiz }).trim());
  } catch {
    return;
  }
  const f = path.join(gitDir, 'harness-oxirgi-yashil');
  if (fs.existsSync(f)) {
    const oldin = Number(fs.readFileSync(f, 'utf8'));
    const kun = (Date.now() - oldin) / 86400000;
    if (kun > 7) console.log(`ogohlantirish: oxirgi yashil ${kun.toFixed(0)} kun oldin edi`);
  }
  if (yashil) fs.writeFileSync(f, String(Date.now()));
}

function tarix(ildiz, n) {
  const x = [];
  const log = git(['log', `-${n}`, '--format=%H%x1f%s%x1f%b%x1e'], { cwd: ildiz });
  const commitlar = log.split('\x1e').map((c) => c.trim()).filter(Boolean).map((c) => c.split('\x1f'));
  for (const [hash, sarlavha, tana = ''] of commitlar) {
    if (/^C\d+ · /.test(sarlavha)) break; // oxirgi chiqishgacha
    const qisqa = hash.slice(0, 8);
    const xato = commitMatniTekshir(`${sarlavha}\n\n${tana}`, sozlama(ildiz));
    if (xato.length) x.push(`${qisqa} "${sarlavha}": ${xato.join('; ')} — ehtimol --no-verify bilan`);
    if (/tez rejim/i.test(tana)) x.push(`${qisqa}: tez rejim — chiqishda to'liq tekshirilsin`);
  }
  return x;
}

function tarixSir(ildiz) {
  const x = [];
  const log = git(['log', '--all', '-p', '--no-color', '--format=commit %H'], { cwd: ildiz });
  let hash = '';
  let fayl = '';
  for (const q of log.split('\n')) {
    if (q.startsWith('commit ')) hash = q.slice(7, 15);
    else if (q.startsWith('+++ b/')) fayl = q.slice(6);
    else if (q.startsWith('+') && !q.startsWith('+++')) {
      for (const t of sirTop(q.slice(1), fayl)) x.push(`${hash} ${fayl} (${t.tur}) ${t.namuna}`);
    }
  }
  return x;
}

function natija(rejim, xatolar, ogoh = false) {
  for (const x of xatolar) console.log(`  ✗ ${x}`);
  const ok = ogoh || xatolar.length === 0;
  console.log(`harness v${VERSIYA} (${rejim}): ${ok ? "to'g'ri" : 'buzildi'}`);
  return ok ? 0 : 1;
}

export function ishga(argv, ildiz = process.cwd()) {
  const [rejim, arg] = argv;
  switch (rejim) {
    case '--staged':
      return natija('staged', staged(ildiz));
    case '--faqat-hujjat': {
      const f = git(['diff', '--cached', '--name-only'], { cwd: ildiz }).split('\n').filter(Boolean);
      const faqat = f.length > 0 && f.every((x) => /\.md$/i.test(x));
      console.log(`harness v${VERSIYA} (faqat-hujjat): ${faqat ? "to'g'ri" : 'buzildi'}`);
      return faqat ? 0 : 1;
    }
    case '--commit-msg': {
      if (!arg) return natija('commit-msg', ['commit matni fayli berilmadi']);
      let matn = fs.readFileSync(arg, 'utf8');
      if (process.env.HARNESS_TEZ === '1' && !/tez rejim/i.test(matn)) {
        matn = matn.replace(/^Tekshirilmadi: (.*)$/m, (_q, v) => `Tekshirilmadi: ${v === '—' ? '' : v + '; '}verify:tez — tez rejim (HARNESS_TEZ=1)`);
        fs.writeFileSync(arg, matn);
      }
      return natija('commit-msg', commitMatniTekshir(matn, sozlama(ildiz)));
    }
    case '--hammasi': {
      const x = hammasi(ildiz);
      belgiYangila(ildiz, x.length === 0);
      return natija('hammasi', x);
    }
    case '--tarix':
      return natija('tarix', tarix(ildiz, Number(arg) || 200), true);
    case '--tarix-sir': {
      const x = tarixSir(ildiz);
      if (x.length) console.log(`Tarixda ${x.length} ta ehtimoliy sir — kalitlarni almashtirish tavsiya etiladi (tarix qayta yozilmaydi).`);
      return natija('tarix-sir', x);
    }
    default:
      console.error('foydalanish: harness.mjs --staged | --faqat-hujjat | --commit-msg <fayl> | --hammasi | --tarix [N] | --tarix-sir');
      return natija(rejim || 'nomalum', ['noma\'lum rejim']);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = ishga(process.argv.slice(2));
}
