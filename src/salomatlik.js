// Bepul Render web service uchun: port ochiladi (/health), xizmat 15 daqiqa kiruvchi so'rovsiz uxlab qolmasligi uchun
// o'zining tashqi manziliga (RENDER_EXTERNAL_URL) 10 daqiqada bir so'rov yuboriladi. Bot long polling bilan ishlashda davom etadi.
// Namuna: Yukla Bot `src/health.js` — o'sha usul Render bepul rejasida ishlab turibdi (2026-12-05 dan).
import http from 'node:http';

/**
 * @param {{port: number, pingManzil?: string|null, oraliq?: number, holat?: () => object,
 *   jurnal?: {log: Function, warn: Function}, fetchFn?: typeof fetch}} o
 * @returns {Promise<{port: number, ping: () => Promise<boolean>, yop: () => Promise<void>}>}
 */
export async function salomatlikniBoshla({ port, pingManzil = null, oraliq = 10 * 60_000, holat = () => ({}), jurnal = console, fetchFn = fetch }) {
  const boshlandi = Date.now();
  const server = http.createServer((req, res) => {
    const yol = (req.url || '/').split('?')[0];
    if ((req.method === 'GET' || req.method === 'HEAD') && (yol === '/' || yol === '/health')) {
      const tana = JSON.stringify({ ok: true, ishlayapti: Math.round((Date.now() - boshlandi) / 1000), ...holat() });
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : tana);
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('topilmadi');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => {
      server.off('error', reject);
      resolve();
    });
  });
  const haqiqiyPort = server.address().port;
  const manzil = pingManzil ? `${pingManzil.replace(/\/+$/, '')}/health` : null;
  jurnal.log(`health: port ${haqiqiyPort} (/health)${manzil ? `, ping ${Math.round(oraliq / 60000)} daqiqada bir` : ''}`);

  let yiqilgan = false;
  const ping = async () => {
    if (!manzil) return false;
    try {
      const r = await fetchFn(manzil, { signal: AbortSignal.timeout(30_000) });
      await r.arrayBuffer().catch(() => {});
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (yiqilgan) jurnal.log('health: ping yana ishlayapti');
      yiqilgan = false;
      return true;
    } catch (e) {
      // Bir xil xato jurnalni to'ldirmasin — faqat birinchi marta yoziladi
      if (!yiqilgan) jurnal.warn(`health: ping yiqildi (${manzil}): ${e.message}`);
      yiqilgan = true;
      return false;
    }
  };
  const taymer = manzil ? setInterval(ping, oraliq) : null;
  taymer?.unref();

  return {
    port: haqiqiyPort,
    ping,
    yop: () =>
      new Promise((resolve) => {
        if (taymer) clearInterval(taymer);
        server.close(() => resolve());
        server.closeAllConnections?.();
      }),
  };
}
