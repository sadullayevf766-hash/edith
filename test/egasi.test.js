// Egasi qarori 12 (2026-12-08): tahlil kanal uchun emas — egasining o'zi foydalanishi uchun.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAHLIL_TIZIMI, tahlilSorovi, tahlilniTozala } from '../src/tahlil.js';
import { egasiMatni, postMatni } from '../src/post.js';
import { SIZDA_BOR } from '../src/profil.js';

test('tahlil: tizim va so\'rov egasining o\'zi uchun — kanal posti emas, profil bilan solishtiradi', () => {
  assert.ok(!/kanal/i.test(TAHLIL_TIZIMI.replace(/Kanal o'quvchisi uchun post yozmaysan/, '')), 'tizimda kanal maqsad bo\'lmasin');
  assert.match(TAHLIL_TIZIMI, /O'ZI ishlatish uchun/);
  assert.match(TAHLIL_TIZIMI, /Kanal o'quvchisi uchun post yozmaysan/);
  const s = tahlilSorovi({ havola: 'H' }, [], false);
  for (const k of ['"foydasi"', '"ishlatish"', '"sizga"', '"sizga_sabab"', '"oxshashi"', 'SIZGA KERAKMI', ...SIZDA_BOR.slice(0, 5)]) assert.ok(s.includes(k), k);
  assert.ok(!/kanal/i.test(s.replace(/Kanal o'quvchisi/g, '')), 'so\'rovda kanal maqsadi bo\'lmasin');
});

test('tahlil: egasi maydonlari tozalanadi', () => {
  const t = tahlilniTozala({ foydasi: 'f'.repeat(300), ishlatish: ['a', '', 'b', 'c', 'd'], sizga: ' Shart emas ', sizga_sabab: 'takror', oxshashi: ['A', 'B', 'C', 'D'] });
  assert.ok(t.foydasi.length <= 200 && t.foydasi.endsWith('…'));
  assert.deepEqual([t.ishlatish, t.sizga, t.sizgaSabab, t.oxshashi], [['a', 'b', 'c'], 'shart emas', 'takror', ['A', 'B', 'C']]);
  assert.equal(tahlilniTozala({ sizga: 'albatta' }).sizga, null);
  const bosh = tahlilniTozala(null, 'asl');
  assert.deepEqual([bosh.foydasi, bosh.ishlatish, bosh.sizga, bosh.oxshashi], ['', [], null, []]);
});

test('egasi matni: qisqa izoh — nima, sizgami, foydasi, havolalar; batafsil — qadamlar; teglar yo\'q', () => {
  const t = {
    sarlavha: 'S <x>', xulosa: 'Xulosa', muhim: ['m1'], teglar: ['tag'], eslatma: 'reklama', prompt: 'p',
    foydasi: 'F', ishlatish: ['q1', 'q2'], sizga: 'ehtimol', sizgaSabab: 'qisman', oxshashi: ['Remotion'],
    soha: 'video', tur: 'skill', repolar: ['https://github.com/a/b'], havolalar: [{ nom: 'Sayt', url: 'https://x.ai' }],
  };
  const { qisqa, toliq } = egasiMatni({ havola: 'https://www.instagram.com/p/X/', muallif: 'ali' }, t);
  for (const k of ['<b>S &lt;x&gt;</b>', 'Sizga: <b>🤔 ehtimol</b> — qisman', '💡 F', '🔁 Sizda bor: Remotion', '📦 <a href="https://github.com/a/b">a/b</a>', '🌐 <a href="https://x.ai">Sayt</a>', '>Manba</a> · @ali']) {
    assert.ok(qisqa.includes(k), k);
  }
  for (const yoq of ['#', 'Xulosa', 'q1', 'm1', 'reklama']) assert.ok(!qisqa.includes(yoq), yoq);
  for (const k of ['Xulosa', '▶️ Qanday ishlatiladi:\n1. q1\n2. q2', '• m1', '<blockquote expandable>p</blockquote>', '⚠️ <i>reklama</i>', 'a/b']) assert.ok(toliq.includes(k), k);
  // foydasi bo'lmasa — xulosa; faqat sarlavha bo'lsa — «Batafsil» kerak emas
  assert.ok(egasiMatni({}, { sarlavha: 'S', xulosa: 'X' }).qisqa.includes('💡 X'));
  assert.equal(egasiMatni({}, { sarlavha: 'S' }).toliq, '');
  // kanal posti avvalgidek teglar bilan (ixtiyoriy «📤 Kanalga» uchun)
  assert.match(postMatni({}, t), /#video_animatsiya #claude_skill #tag$/);
});

test('tahlil: havolasiz (Telegram\'ga to\'g\'ridan yuborilgan) video — so\'rov buni aytadi, «undefined» yo\'q', () => {
  const s = tahlilSorovi({ muallif: null, matn: 'izoh', havola: null }, ['k1.jpg'], true);
  assert.match(s, /to'g'ridan yuborgan videoni/);
  assert.match(s, /Havola: yo'q/);
  assert.doesNotMatch(s, /undefined|null|Instagram postini/);
  const i = tahlilSorovi({ muallif: 'a', matn: 'm', havola: 'https://instagram.com/p/X/' }, [], false);
  assert.match(i, /Instagram postini tahlil qil/);
  assert.match(i, /Havola: https:\/\/instagram\.com\/p\/X\//);
});
