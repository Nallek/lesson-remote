// Keeps a copy of the phone page on the phone, so scanning the QR code also works when the phone cannot reach the website.
// With a connection the newest page is shown at once; when the website
// does not answer within 1.5 seconds, the copy is. It fetches this one page and nothing else, and it stores nothing else.
const PAGE = self.registration.scope, STORE = 'lesson-remote';
async function newest() {
  const r = await fetch(PAGE, { cache: 'no-cache', redirect: 'error', credentials: 'omit' });
  if (!r.ok || !(await r.clone().text()).includes('<title>Lesson Remote</title>')) throw new Error('not our page');
  await (await caches.open(STORE)).put(PAGE, r.clone());
  return r;
}
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(newest()); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate' || new URL(e.request.url).pathname !== new URL(PAGE).pathname) return;
  const net = newest(); e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const kept = await caches.match(PAGE);
    return kept ? Promise.race([net.catch(() => kept), new Promise((done) => setTimeout(done, 1500, kept))]) : net;
  })());
});
