// Surprise Magique : toujours la version en ligne d’abord, le cache seulement sans connexion.
const CACHE = 'surprise-magique-v2'; // augmentez ce numéro si vous changez les icônes
const FICHIERS = ['./', 'manifest.webmanifest', 'icon-v2-192.png', 'icon-v2-512.png', 'icon-v2-maskable-512.png', 'apple-touch-icon-v2.png'];
const A_LA_DEMANDE = ['feu_artifice_15_secondes.mp3']; // gardés après la première utilisation
const POLICES = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('surprise-magique-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (POLICES.includes(url.origin)) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const garde = await c.match(req);
      if (garde) return garde;
      const rep = await fetch(req);
      c.put(req, rep.clone());
      return rep;
    }));
    return;
  }
  // Compteur, avis, etc. : jamais mis en cache.
  const base = new URL('./', self.location).pathname;
  if (url.origin !== location.origin || !url.pathname.startsWith(base)) return;
  // La partie après # (la surprise) n’arrive jamais ici : elle n’est pas enregistrée.
  const nom = url.pathname.slice(base.length);
  const cle = req.mode === 'navigate' && (nom === '' || nom === 'index.html') ? './' : (FICHIERS.includes(nom) || A_LA_DEMANDE.includes(nom) ? nom : null);
  if (!cle) return;
  e.respondWith(fetch(req.url, { cache: 'no-cache' })
    .then(async rep => {
      if (rep.status === 200) await (await caches.open(CACHE)).put(cle, rep.clone());
      return rep;
    })
    .catch(async () => (await caches.match(cle)) || Response.error()));
});
