// Ishlarni ketma-ket bajaruvchi navbat: bitta ish xato bersa, keyingilari to'xtamaydi.
export class Navbat {
  constructor() {
    this.oxirgi = Promise.resolve();
    this.kutmoqda = 0;
  }

  /** @template T @param {() => Promise<T>} ish @returns {Promise<T>} */
  qosh(ish) {
    this.kutmoqda++;
    const natija = this.oxirgi.then(ish);
    this.oxirgi = natija
      .catch(() => {})
      .finally(() => {
        this.kutmoqda--;
      });
    return natija;
  }
}
