// Service worker di «English»: l'app funziona anche senza rete.
// - Pagina, codice e contenuti: prima la rete, così gli aggiornamenti arrivano
//   subito; se la rete non risponde entro pochi secondi si usa la copia salvata
//   (che la risposta, se poi arriva, aggiorna per la volta dopo).
// - Icone, font e copertine d'avvio: prima la copia salvata.
// Il dominio è condiviso con altre app: si toccano solo le cache «inglese-».
const CACHE = 'inglese-v6';
const SHELL = ['./', './index.html', './splash.jpg', './oliver.jpg', './app.css', './app.js', './disegni.js', './giro.js', './casa.js', './pratica.js', './cultura.js',
  './tutor.js', './avvio.js', './manifest.json', './data/indice.json', './data/extra.json', './data/cultura.json',
  './fonts/inter.woff2', './fonts/caslon-700.woff2', './fonts/caslon-400i.woff2', './fonts/baloo-800.woff2', './icons/biscuit-192.png', './icons/biscuit-512.png', './icons/biscuit-apple-180.png'];
const ATTESA_RETE = 2500;
// dopo un'attesa andata a vuoto, per mezzo minuto si apre subito la copia salvata
const PAUSA_RETE_LENTA = 30000;
let reteLentaFinoA = 0;

const fresco = u => new Request(u, { cache: 'reload' });

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(fresco));
    // i moduli scritti finora: se uno non si scarica, l'installazione va avanti
    const idx = await (await c.match('./data/indice.json')).json();
    await Promise.all(idx.moduli.filter(m => m.file).map(m => c.add(fresco('./data/' + m.file)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('inglese-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const daSalvare = r => r.ok && !r.redirected;
const usabile = r => r.type === 'opaqueredirect' || (!r.redirected && r.status < 500);

function primaLaRete(e) {
  const req = e.request;
  const key = new URL(req.url);
  key.search = '';
  const dallaCache = () => caches.open(CACHE).then(c => c.match(key.href, { ignoreVary: true })
    .then(r => r || (req.mode === 'navigate' ? c.match('./index.html', { ignoreVary: true }) : undefined)));

  let salvataggio;
  const rete = fetch(req).then(r => {
    reteLentaFinoA = 0;
    if (daSalvare(r)) {
      const copy = r.clone();
      salvataggio = caches.open(CACHE).then(c => c.put(key.href, copy));
    }
    return r;
  });
  e.waitUntil(rete.then(() => salvataggio).catch(() => {}));

  return new Promise(resolve => {
    let fatto = false;
    const rispondi = r => { if (!fatto && r) { fatto = true; resolve(r); } return fatto; };
    const provaCache = () => dallaCache().then(rispondi, () => fatto);
    const timer = setTimeout(() => {
      if (!fatto) reteLentaFinoA = Date.now() + PAUSA_RETE_LENTA;
      provaCache();
    }, Date.now() < reteLentaFinoA ? 0 : ATTESA_RETE);
    rete.then(r => {
      clearTimeout(timer);
      if (usabile(r)) return rispondi(r);
      return provaCache().then(ok => ok || rispondi(r));
    }, () => {
      clearTimeout(timer);
      return provaCache().then(ok => ok || rispondi(Response.error()));
    });
  });
}

function primaLaCache(e, nome) {
  const req = e.request;
  return caches.open(nome).then(c => c.match(req, { ignoreVary: true }).then(hit => hit || fetch(req).then(r => {
    if (r.ok) e.waitUntil(c.put(req, r.clone()).catch(() => {}));
    return r;
  })));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/(icons|fonts|splash)\//.test(url.pathname)) { e.respondWith(primaLaCache(e, CACHE)); return; }
  e.respondWith(primaLaRete(e));
});
