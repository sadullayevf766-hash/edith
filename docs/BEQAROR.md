# Beqaror testlar

Hozir yo'q — bittasi topildi va tuzatildi (2026-12-07).

| Test | Belgisi | Sabab | CH |
|---|---|---|---|
| test/bot.test.js (qaysi biri — yozib olinmagan) | 1/6 yurishda `fail 1` | belgilangan `kut(80)` | tuzatildi 2026-12-07: `kutShart`; keyin 3/3 yashil |
| `test/bot.test.js` «matnni tahrirlash va bekor qilish» (CH-8 dagi noma'lum test shu bo'lishi mumkin) | to'liq to'plamda `EPERM: operation not permitted, rename '…holat.json.tmp' -> '…holat.json'` (`Ombor.saqla`, `src/ombor.js:26`) | Windows: yangi yozilgan `.tmp` faylni boshqa jarayon (taxmin — antivirus/indekslovchi) ushlab turadi, `renameSync` qayta urinmaydi. 2026-12-08 F10: yakka 3/3 yashil | ochiq · CH-8 (tuzatish: rename EPERM/EBUSY da qisqa qayta urinish) |
