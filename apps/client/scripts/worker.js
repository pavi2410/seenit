// The export step supplies the cache name and files for this exact Expo build.
const { name, files } = self.seenItBuild;
const assets = new Set(files);
const routes =
  /^\/(?:find|mine|discover|queue|calendar|library|preferences|(?:actor|title)\/[^/]+)?\/?$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(name)
      .then((cache) => cache.addAll(files.map((file) => new Request(file, { cache: "reload" })))),
  );
});

// Wait for the previous app's windows to close before retiring its lazy chunks.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (key) => key.startsWith("seenit-shell-") && key !== name,
      );
      await Promise.all(old.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache provider traffic, account responses or arbitrary navigations.
  const navigation = request.mode === "navigate" && routes.test(url.pathname);
  const path = navigation ? "/index.html" : url.pathname;
  if (!assets.has(path)) return;
  event.respondWith(
    caches.open(name).then(async (cache) => (await cache.match(path)) ?? fetch(request)),
  );
});
