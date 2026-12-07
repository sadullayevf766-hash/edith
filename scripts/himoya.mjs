#!/usr/bin/env node
// Claude Code PreToolUse himoyasi: darvozalarni chetlab o'tish, push va jonli serverni to'sadi.
// Chiqish: 0 — ruxsat, 2 — to'xtatildi (sababi stderr da).
// Rejimlar: (bayroqsiz) hammasi · --push faqat push/jonli · --sessiya kontekst hajmi eslatmasi.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DARVOZA = String.raw`(?:scripts[\\/](?:harness|himoya)\.mjs|\.githooks|\.husky|harness\.json|\.claude[\\/]settings[\w.-]*\.json)`;
// Buyruq boshlanadigan joy: satr boshi, ; & | ( ` yoki $( dan keyin, ixtiyoriy sudo/env/o'zgaruvchi berish bilan
const BOSH = String.raw`(?:^|[;&|(\x60\n]|\$\()\s*(?:sudo\s+|env\s+|[A-Z_][A-Z0-9_]*=\S*\s+|\$env:[A-Z_]+\s*=\s*\S+\s*;\s*)*`;
const JONLI = String.raw`(?:ssh|scp|sftp|rsync|mosh|plink|pscp|psql|pg_dump|pg_restore|mysql|mariadb|mongo|mongosh|redis-cli)(?:\.exe)?`;

/** Qobiqdagi qo'shtirnoq va bash -c / eval ichini ochib, buyruqni bir tekis matnga keltiradi. */
export function tekisla(buyruq) {
  return String(buyruq)
    .replace(/\$'([^']*)'/g, '$1')
    .replace(/\b(?:bash|sh|zsh|pwsh|powershell)(?:\.exe)?\s+(?:-\w+\s+)*-c\s+/gi, '; ')
    .replace(/\b(?:eval|iex|Invoke-Expression)\s+/gi, '; ')
    .replace(/["']/g, ' ');
}

/** O'zgaruvchiga berilgan qiymatlarni ($G push, G=git) almashtiradi. */
function ozgaruvchilarniOch(m) {
  const qiymat = {};
  for (const [, k, v] of m.matchAll(/(?:^|[;&|\s])([A-Za-z_]\w*)=([^\s;&|]+)/g)) qiymat[k] = v;
  return m.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (q, k) => (k in qiymat ? qiymat[k] : q));
}

function belgiBormi(xom, nom) {
  // Belgi faqat buyruq oldidagi o'zgaruvchi sifatida hisoblanadi, echo/matn ichida emas
  const re = new RegExp(String.raw`(?:^|[;&|]\s*)(?:${nom}=1\s|\$env:${nom}\s*=\s*['"]?1['"]?\s*;)`);
  return re.test(String(xom).trim());
}

export function buyruqTekshir(xom, { faqatPush = false } = {}) {
  const t = ozgaruvchilarniOch(tekisla(xom));
  const sabablar = [];
  const push = new RegExp(String.raw`${BOSH}git(?:\.exe)?\s+(?:-[Cc]\s+\S+\s+|--?[\w-]+(?:=\S+)?\s+)*push\b`, 'i');
  const merge = new RegExp(String.raw`${BOSH}gh(?:\.exe)?\s+pr\s+merge\b`, 'i');
  if ((push.test(t) || merge.test(t)) && !belgiBormi(xom, 'HARNESS_PUSH')) {
    sabablar.push('PUSH QULFI: git push / gh pr merge faqat egasi ruxsati bilan, `HARNESS_PUSH=1 git push …` shaklida — to\'xtatildi');
  }
  if (new RegExp(String.raw`${BOSH}${JONLI}(?![\w-])`, 'i').test(t) && !belgiBormi(xom, 'HARNESS_JONLI')) {
    sabablar.push('JONLI QULF: server/baza buyrug\'i faqat egasi ruxsati bilan, `HARNESS_JONLI=1 …` shaklida — to\'xtatildi');
  }
  if (faqatPush) return sabablar;

  const qoidalar = [
    [/--no-verify\b/, '--no-verify taqiqlangan — tekshiruvni chetlab o\'tib bo\'lmaydi'],
    [/\bgit\s+commit\b[^;&|\n]*\s-[a-zA-Z]*n[a-zA-Z]*\b/, 'git commit -n (= --no-verify) taqiqlangan'],
    [/core\.hooksPath(?!\s+\.githooks\b)(?=\s+\S)/, 'core.hooksPath ni boshqa joyga burish taqiqlangan'],
    [/core\.hooksPath\s*=/, 'core.hooksPath ni burish taqiqlangan'],
    [/\bHUSKY=0\b|\bHUSKY_SKIP_HOOKS\b/, 'hooklarni o\'chirish taqiqlangan'],
    [/\bgit\s+(?:commit-tree|update-ref)\b/, 'git commit-tree / update-ref — hooklarsiz commit yasash taqiqlangan'],
    [/\bgit\s+add\b[^;&|\n]*\s(?:-A|--all|-u|--update|\.|\*|:\/)(?=\s|$)/, '«hammasini qo\'sh» taqiqlangan — fayllarni nomi bilan qo\'shing'],
    [/\bgit\s+commit\b[^;&|\n]*\s(?:-[a-zA-Z]*a[a-zA-Z]*|--all)(?=\s|$)/, 'git commit -a taqiqlangan — fayllarni nomi bilan qo\'shing'],
    [new RegExp(String.raw`\b(?:rm|del|rmdir|rd|unlink|Remove-Item|ri|mv|move|Move-Item|ren|rename|Rename-Item)\b[^;&|\n]*${DARVOZA}`, 'i'), 'darvoza faylini o\'chirish/ko\'chirish taqiqlangan'],
    [new RegExp(String.raw`(?:>>?|\b(?:Set-Content|Out-File|Add-Content|tee|cp|copy|Copy-Item)\b[^;&|\n]*)\s*\S*${DARVOZA}`, 'i'), 'darvoza fayliga qobiq orqali yozish taqiqlangan — Edit/Write bilan, ochiq o\'zgartiring'],
  ];
  for (const [re, sabab] of qoidalar) if (re.test(t)) sabablar.push(sabab);
  return sabablar;
}

export function yozuvTekshir(faylYoli, yangi, eski = '') {
  const f = String(faylYoli || '').replace(/\\/g, '/');
  const sabablar = [];
  const ichida = (s, q) => String(s || '').includes(q);
  if (/(^|\/)\.githooks\/(pre-commit|commit-msg)$/.test(f)) {
    if ((eski === '' || ichida(eski, 'harness.mjs')) && !ichida(yangi, 'harness.mjs')) {
      sabablar.push(`${f}: hookdan harness.mjs chaqiruvini olib tashlash taqiqlangan`);
    }
  }
  if (/(^|\/)\.claude\/settings[\w.-]*\.json$/.test(f)) {
    if ((eski === '' || ichida(eski, 'himoya.mjs')) && !ichida(yangi, 'himoya.mjs')) {
      sabablar.push(`${f}: sozlamadan himoya hookini olib tashlash taqiqlangan`);
    }
  }
  if (/(^|\/)(\.githooks\/|scripts\/(harness|himoya|sintaksis)\.mjs$|package\.json$|\.github\/workflows\/)/.test(f) && /\|\|\s*true\b/.test(String(yangi || ''))) {
    sabablar.push(`${f}: "|| true" — xatoni yutish taqiqlangan (soxta yashil)`);
  }
  return sabablar;
}

export function tekshir(kirish, { faqatPush = false } = {}) {
  const nom = kirish?.tool_name || '';
  const i = kirish?.tool_input || {};
  if (/^(Bash|PowerShell)$/.test(nom)) return buyruqTekshir(i.command || '', { faqatPush });
  if (faqatPush) return [];
  if (nom === 'Write') return yozuvTekshir(i.file_path, i.content);
  if (nom === 'Edit') return yozuvTekshir(i.file_path, i.new_string, i.old_string);
  if (nom === 'MultiEdit') return (i.edits || []).flatMap((e) => yozuvTekshir(i.file_path, e.new_string, e.old_string));
  return [];
}

export function sessiyaEslatma(kirish) {
  const yol = kirish?.transcript_path;
  if (!yol || !fs.existsSync(yol)) return null;
  // Haqiqiy kontekst — oxirgi javobning usage yozuvidan (2026-12-07 o'lchov: fayl hajmi/4 = 583k, usage = 237k —
  // yozuv faylida metadata va qayta yozilgan natijalar ko'p, «bayt/4» 2,5 baravar oshirib ko'rsatadi)
  const hajm = fs.statSync(yol).size;
  const fd = fs.openSync(yol, 'r');
  const oxir = Buffer.alloc(Math.min(hajm, 2_000_000));
  fs.readSync(fd, oxir, 0, oxir.length, hajm - oxir.length);
  fs.closeSync(fd);
  const usage = [...oxir.toString('utf8').matchAll(/"usage":\{"input_tokens":(\d+),"cache_creation_input_tokens":(\d+),"cache_read_input_tokens":(\d+)/g)].pop();
  const token = usage ? Number(usage[1]) + Number(usage[2]) + Number(usage[3]) : Math.round(hajm / 4);
  const qanday = usage ? '' : ' (taxmin: fayl hajmidan)';
  const chegara = [800_000, 600_000, 400_000, 200_000].find((c) => token >= c);
  return chegara ? `Eslatma: sessiya konteksti ~${Math.round(token / 1000)} ming tokendan oshdi (${chegara / 1000}k)${qanday} — HOLAT.md ga topshiriq yozib, yangi sessiya ko'rib chiqilsin.` : null;
}

async function main() {
  const rejim = process.argv[2] || '';
  let xom = '';
  for await (const b of process.stdin) xom += b;
  let kirish;
  try {
    kirish = JSON.parse(xom || '{}');
  } catch {
    process.stderr.write('himoya: kirish JSON emas — xavfsizlik uchun to\'xtatildi\n');
    return 2;
  }
  if (rejim === '--sessiya') {
    const e = sessiyaEslatma(kirish);
    if (e) process.stdout.write(e + '\n');
    return 0;
  }
  const sabablar = tekshir(kirish, { faqatPush: rejim === '--push' });
  if (sabablar.length) {
    process.stderr.write(sabablar.map((s) => `HIMOYA: ${s}`).join('\n') + '\n');
    return 2;
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((k) => (process.exitCode = k));
}
