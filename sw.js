/* Tilavet çevrimdışı çalışma. Aynı alan adındaki başka uygulamaların önbelleğine dokunmaz: yalnızca "tilavet-" adlarını yönetir. */
const KABUK = 'tilavet-kabuk-1', SES = 'tilavet-ses-1', YAZI = 'tilavet-yazi-1';
const DOSYALAR = ['./', 'stil.css', 'veri.js', 'cizim.js', 'app.js', 'hat.woff2', 'sureler.json', 'indeks.json', 'ses/dizin.json', 'manifest.webmanifest', 'ikon/192.png',
  ...Array.from({length: 9}, (_, i) => `metin/${i + 1}.json`)];
const kok = new URL('./', self.location).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(KABUK)).addAll(DOSYALAR.map(d => new Request(d, {cache: 'reload'})));
  const h = 'ses/harfler.json', s = await caches.open(SES); if (!await s.match(h)) await s.add(h);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tilavet-') && ![KABUK, SES, YAZI].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

const once = async (ad, req, e) => { const c = await caches.open(ad), v = await c.match(req); if (v) return v;
  const r = await fetch(req); if (r.status === 200) e.waitUntil(c.put(req, r.clone()).catch(() => {})); return r; };
/* önce ağ; dört saniyede gelmezse kayıtlı kopya */
const agOnce = async (req, e) => { const c = await caches.open(KABUK), anahtar = req.mode === 'navigate' ? kok : req.url.split('?')[0];
  const ag = fetch(req.mode === 'navigate' ? req : new Request(req, {cache: 'no-cache'})).then(async r => { if (r.status === 200) await c.put(anahtar, r.clone()).catch(() => {}); return r; });
  e.waitUntil(ag.catch(() => {}));
  const kopya = await c.match(anahtar); if (!kopya) return ag;
  return Promise.race([ag.then(r => r.ok ? r : kopya).catch(() => kopya), new Promise(t => setTimeout(t, 4000, kopya))]); };

self.addEventListener('fetch', e => { const r = e.request, u = r.url; if (r.method !== 'GET') return;
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) e.respondWith(once(YAZI, new Request(u, {mode: 'cors', credentials: 'omit'}), e));
  else if (!u.startsWith(kok)) return;
  else if (u.startsWith(kok + 'ses/') && !u.includes('dizin.json')) e.respondWith(once(SES, r, e));
  else e.respondWith(agOnce(r, e)); });
