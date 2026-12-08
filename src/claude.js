// Claude bilan ishlash — Claude Code CLI orqali (sizning Claude obunangiz bilan, API kalitsiz).
// Kirish: kompyuterda `claude setup-token` bergan tokenni .env dagi CLAUDE_CODE_OAUTH_TOKEN ga qo'yiladi.
import { ishgaTushir } from './jarayon.js';

export class ClaudeXatosi extends Error {
  constructor(sabab, xabar, tafsilot = '') {
    super(xabar);
    this.sabab = sabab;
    this.tafsilot = tafsilot;
  }
}

// Claude faqat o'qiy va qidira oladi: buyruq bajarish va fayl yozish yopiq.
export const RUXSAT_ETILGAN = ['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch'];
export const TAQIQLANGAN = ['Bash', 'PowerShell', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Agent', 'Task'];

/**
 * `vositalar` — shu chaqiruv uchun ruxsat (faqat RUXSAT_ETILGAN ichidan; qolganlari ham yopiladi).
 * Masalan repo tekshiruvida lokal fayl o'qish yopiq: ['WebFetch', 'WebSearch'].
 */
export function argumentlar({ sorov, sessiya, model, maksQadam = 30, tizim, vositalar = RUXSAT_ETILGAN }) {
  const ruxsat = RUXSAT_ETILGAN.filter((v) => vositalar.includes(v));
  const yopiq = [...TAQIQLANGAN, ...RUXSAT_ETILGAN.filter((v) => !ruxsat.includes(v))];
  const a = [
    '-p',
    sorov,
    '--output-format',
    'json',
    '--max-turns',
    String(maksQadam),
    '--allowedTools',
    ruxsat.join(','),
    '--disallowedTools',
    yopiq.join(','),
  ];
  if (tizim) a.push('--append-system-prompt', tizim);
  if (model) a.push('--model', model);
  if (sessiya) a.push('--resume', sessiya);
  return a;
}

/** CLI chiqishini (JSON) tahlil qiladi. */
export function javobniOqi(r) {
  if (r.vaqtTugadi) throw new ClaudeXatosi('vaqt', 'Claude juda uzoq o\'yladi, to\'xtatildi.', r.stderr);
  let j;
  try {
    // Ba'zan oldida ogohlantirish qatorlari bo'ladi — oxirgi JSON obyektini olamiz
    const bosh = r.stdout.indexOf('{');
    j = JSON.parse(r.stdout.slice(bosh));
  } catch {
    throw new ClaudeXatosi('format', 'Claude javobini o\'qib bo\'lmadi.', (r.stderr || '') + r.stdout.slice(0, 500));
  }
  if (j.is_error) {
    const matn = String(j.result || j.error || '');
    if (/authenticat|OAuth|log ?in|401|invalid.*token/i.test(matn)) {
      throw new ClaudeXatosi(
        'kirish',
        'Claude\'ga kirish muddati tugagan. Kompyuterda `claude setup-token` ni yurgizib, tokenni .env dagi CLAUDE_CODE_OAUTH_TOKEN ga qo\'ying.',
        matn,
      );
    }
    if (/limit|quota|usage|rate/i.test(matn)) {
      throw new ClaudeXatosi('limit', 'Claude obunasi limitiga yetdi — biroz keyin qayta urinib ko\'ring.', matn);
    }
    throw new ClaudeXatosi('xato', 'Claude xato qaytardi: ' + matn.slice(0, 200), matn);
  }
  return { matn: String(j.result || '').trim(), sessiya: j.session_id || null };
}

/**
 * @param {{claude: string, sorov: string, cwd: string, sessiya?: string|null, model?: string|null, vaqt?: number, tizim?: string, maksQadam?: number, vositalar?: string[], tushir?: Function}} o
 */
export async function sora({ claude, sorov, cwd, sessiya = null, model = null, vaqt = 600_000, tizim, maksQadam, vositalar, tushir = ishgaTushir }) {
  const env = { ...process.env };
  // Bot ichidan ishga tushganda Claude o'z sozlamalari va hooklari bilan aralashmasin
  delete env.CLAUDECODE;
  delete env.CLAUDE_CODE_ENTRYPOINT;
  const r = await tushir(claude, argumentlar({ sorov, sessiya, model, tizim, maksQadam, vositalar }), { cwd, env, vaqt });
  return javobniOqi(r);
}

/** Matn ichidan birinchi JSON obyektini ajratib oladi (```json ... ``` bo'lsa ham). */
export function jsonAjrat(matn) {
  const blok = matn.match(/```(?:json)?\s*([\s\S]*?)```/);
  const nomzod = blok ? blok[1] : matn;
  const bosh = nomzod.indexOf('{');
  const oxir = nomzod.lastIndexOf('}');
  if (bosh < 0 || oxir <= bosh) return null;
  try {
    return JSON.parse(nomzod.slice(bosh, oxir + 1));
  } catch {
    return null;
  }
}
