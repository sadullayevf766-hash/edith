import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { salomatlikniBoshla } from '../src/salomatlik.js';

// fetch o'rniga http.get: Windows dinamik porti ba'zan fetch taqiqlagan portga tushadi («bad port» — yolg'on qizil)
const ol = (port, yol, method = 'GET') =>
  new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: yol, method }, (res) => {
      let t = '';
      res.on('data', (c) => (t += c));
      res.on('end', () => resolve({ kod: res.statusCode, tana: t }));
    });
    req.on('error', reject);
    req.end();
  });

const jim = () => {
  const yozuv = { log: [], warn: [] };
  return { yozuv, jurnal: { log: (m) => yozuv.log.push(m), warn: (m) => yozuv.warn.push(m) } };
};

test('salomatlik: /health va / — 200 JSON holat bilan, HEAD tanasiz, boshqa yo\'l 404', async () => {
  const { jurnal, yozuv } = jim();
  const s = await salomatlikniBoshla({ port: 0, holat: () => ({ polling: true }), jurnal });
  try {
    const h = await ol(s.port, '/health');
    assert.equal(h.kod, 200);
    const j = JSON.parse(h.tana);
    assert.equal(j.ok, true);
    assert.equal(j.polling, true);
    assert.equal(typeof j.ishlayapti, 'number');
    assert.equal((await ol(s.port, '/?x=1')).kod, 200);
    const bosh = await ol(s.port, '/health', 'HEAD');
    assert.equal(bosh.kod, 200);
    assert.equal(bosh.tana, '');
    assert.equal((await ol(s.port, '/boshqa')).kod, 404);
    assert.equal((await ol(s.port, '/health', 'POST')).kod, 404);
    assert.match(yozuv.log[0], /^health: port \d+ \(\/health\)$/);
    assert.equal(await s.ping(), false, 'manzil yo\'q — ping yo\'q');
  } finally {
    await s.yop();
  }
});

test('salomatlik: ping tashqi manzilga /health qo\'shadi; yiqilsa bir marta ogohlantiradi, tiklansa aytadi', async () => {
  const { jurnal, yozuv } = jim();
  const chaqiruv = [];
  let javob = { ok: false, status: 503 };
  const fetchFn = async (url) => {
    chaqiruv.push(url);
    if (javob === 'tarmoq') throw new Error('ECONNRESET');
    return { ...javob, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  const s = await salomatlikniBoshla({ port: 0, pingManzil: 'https://edith.onrender.com/', oraliq: 600_000, jurnal, fetchFn });
  try {
    assert.match(yozuv.log[0], /ping 10 daqiqada bir/);
    assert.equal(await s.ping(), false);
    assert.equal(chaqiruv[0], 'https://edith.onrender.com/health');
    javob = 'tarmoq';
    assert.equal(await s.ping(), false);
    assert.equal(yozuv.warn.length, 1, 'ketma-ket xato — bitta ogohlantirish');
    assert.match(yozuv.warn[0], /HTTP 503/);
    javob = { ok: true, status: 200 };
    assert.equal(await s.ping(), true);
    assert.ok(yozuv.log.includes('health: ping yana ishlayapti'));
    assert.equal(await s.ping(), true);
    assert.equal(yozuv.log.filter((m) => m.includes('yana')).length, 1);
  } finally {
    await s.yop();
  }
});

test('salomatlik: port band bo\'lsa — xato qaytadi (jim o\'tmaydi)', async () => {
  const { jurnal } = jim();
  const a = await salomatlikniBoshla({ port: 0, jurnal });
  try {
    await assert.rejects(salomatlikniBoshla({ port: a.port, jurnal }), /EADDRINUSE/);
  } finally {
    await a.yop();
  }
});
