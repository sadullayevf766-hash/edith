// Edith — ishga tushirish nuqtasi.
import fs from 'node:fs';
import path from 'node:path';
import { envYukla, sozlamaOl } from './sozlama.js';
import { Ombor } from './ombor.js';
import { botYarat } from './bot.js';

envYukla();
const s = sozlamaOl();
fs.mkdirSync(s.dataDir, { recursive: true });
const ombor = new Ombor(path.join(s.dataDir, 'holat.json'));
const bot = botYarat(s, ombor);
bot.eskilarniTozala();
setInterval(() => bot.eskilarniTozala(), 6 * 3600 * 1000).unref();

const toxta = () => {
  console.log('Edith to\'xtatilmoqda…');
  bot.stop().finally(() => process.exit(0));
};
process.once('SIGINT', toxta);
process.once('SIGTERM', toxta);

await bot.start({
  allowed_updates: ['message', 'callback_query', 'my_chat_member'],
  onStart: (me) => {
    console.log(`Edith ishga tushdi: @${me.username}`);
    console.log(`  egasi: ${s.egasiId ?? 'YO\'Q — botga /start yuboring, ID ni .env ga EGASI_ID= qilib yozing'}`);
    console.log(`  kanal: ${ombor.kanalId || s.kanalId || 'ulanmagan'}`);
    console.log(`  instagram cookie: ${s.cookies && fs.existsSync(s.cookies) ? 'bor' : 'YO\'Q'}`);
    console.log(`  python: ${s.python}`);
    console.log(`  claude: ${s.claude}`);
  },
});
