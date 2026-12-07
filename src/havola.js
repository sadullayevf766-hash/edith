// Matndan Instagram havolalarini ajratish va turini aniqlash.

const NAQSH = /https?:\/\/(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/[^\s<>"')]+/gi;

/**
 * @param {string} matn
 * @returns {{havola: string, tur: 'post'|'reel'|'tv'|'story'|'boshqa', kod: string|null}[]}
 */
export function havolalarniTop(matn) {
  if (!matn) return [];
  const natija = [];
  const korilgan = new Set();
  for (const xom of matn.match(NAQSH) || []) {
    const h = tozala(xom);
    if (!h || korilgan.has(h.havola)) continue;
    korilgan.add(h.havola);
    natija.push(h);
  }
  return natija;
}

/** Kuzatuv parametrlarini (igsh, utm) olib tashlaydi, turini aniqlaydi. */
export function tozala(xom) {
  let url;
  try {
    url = new URL(xom.replace(/[.,!?;:]+$/, ''));
  } catch {
    return null;
  }
  url.hostname = 'www.instagram.com';
  url.search = '';
  url.hash = '';
  const qism = url.pathname.split('/').filter(Boolean);
  let tur = 'boshqa';
  let kod = null;
  // /<username>/p/<kod> ham uchraydi — foydalanuvchi nomini tashlab yuboramiz
  const i = qism.findIndex((q) => ['p', 'reel', 'reels', 'tv', 'stories'].includes(q));
  if (i >= 0) {
    const q = qism[i];
    if (q === 'p') tur = 'post';
    else if (q === 'reel' || q === 'reels') tur = 'reel';
    else if (q === 'tv') tur = 'tv';
    else tur = 'story';
    if (tur === 'story') {
      kod = qism[i + 2] || null;
      url.pathname = '/' + qism.slice(i, i + 3).join('/') + '/';
    } else {
      kod = qism[i + 1] || null;
      if (!kod) return null;
      url.pathname = `/${tur === 'post' ? 'p' : tur === 'reel' ? 'reel' : 'tv'}/${kod}/`;
    }
  } else {
    url.pathname = '/' + qism.join('/') + (qism.length ? '/' : '');
  }
  return { havola: url.toString(), tur, kod };
}
