// Kichik doimiy ombor: kanal, suhbat sessiyasi, qoralamalar, joylangan postlar. JSON faylda, atomar yozish bilan.
import fs from 'node:fs';
import path from 'node:path';

const BOSH = () => ({ kanalId: null, sessiya: null, qoralamalar: {}, joylangan: {} });

export class Ombor {
  constructor(fayl) {
    this.fayl = fayl;
    this.d = BOSH();
    if (fs.existsSync(fayl)) {
      try {
        this.d = { ...BOSH(), ...JSON.parse(fs.readFileSync(fayl, 'utf8')) };
      } catch (e) {
        // Buzilgan faylni yo'qotmaymiz — chetga olib qo'yamiz
        fs.renameSync(fayl, `${fayl}.buzilgan-${Date.now()}`);
        console.error(`[ombor] ${fayl} o'qilmadi (${e.message}) — chetga olindi, yangisi boshlandi`);
      }
    }
  }

  saqla() {
    fs.mkdirSync(path.dirname(this.fayl), { recursive: true });
    const vaqtincha = `${this.fayl}.tmp`;
    fs.writeFileSync(vaqtincha, JSON.stringify(this.d, null, 2));
    fs.renameSync(vaqtincha, this.fayl);
  }

  get kanalId() {
    return this.d.kanalId;
  }
  set kanalId(v) {
    this.d.kanalId = v;
    this.saqla();
  }
  get sessiya() {
    return this.d.sessiya;
  }
  set sessiya(v) {
    this.d.sessiya = v;
    this.saqla();
  }

  qoralamaQosh(q) {
    this.d.qoralamalar[q.id] = q;
    this.saqla();
  }
  qoralama(id) {
    return this.d.qoralamalar[id] || null;
  }
  qoralamaYangila(id, ozgarish) {
    const q = this.d.qoralamalar[id];
    if (!q) return null;
    Object.assign(q, ozgarish);
    this.saqla();
    return q;
  }
  qoralamaOchir(id) {
    delete this.d.qoralamalar[id];
    this.saqla();
  }
  /** Berilgan yoshdan (ms) eski qoralamalarni qaytaradi va o'chiradi. */
  eskilarniOl(yosh, hozir = Date.now()) {
    const eski = Object.values(this.d.qoralamalar).filter((q) => hozir - q.yaratildi > yosh);
    for (const q of eski) delete this.d.qoralamalar[q.id];
    if (eski.length) this.saqla();
    return eski;
  }

  joylanganmi(havola) {
    return this.d.joylangan[havola] || null;
  }
  joylandi(havola, malumot) {
    this.d.joylangan[havola] = { ...malumot, sana: new Date().toISOString() };
    this.saqla();
  }
}
