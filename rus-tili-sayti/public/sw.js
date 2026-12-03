// Oddiy service worker: ilova o'rnatilishi uchun va sahifalar oflayn ochilishi uchun.
// Internet bor bo'lsa, doim yangi sahifa olinadi (eski nusxa ko'rsatilmaydi).
const CACHE = "rus-tili-v5";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/"]).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("push", (event) => {
  let data = { title: "Rus tili", body: "Yangilik bor!", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // JSON bo'lmasa standart matndan foydalanamiz
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((list) => {
      for (const client of list) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  const immutable =
    url.pathname.startsWith("/_next/static/") || /^\/(icon-|apple-icon|favicon)/.test(url.pathname);
  if (immutable) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(
          (hit) =>
            hit ||
            caches.match("/").then(
              (home) =>
                home ||
                new Response(
                  "<!doctype html><html lang='uz'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><body style='font-family:sans-serif;text-align:center;padding:40px 20px;background:#f8fafc;color:#1e293b'><h2>📡 Internet aloqasi yo'q</h2><p>Iltimos, internetni yoqing va sahifani yangilang.</p><button onclick='location.reload()' style='margin-top:16px;padding:12px 24px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:bold;font-size:16px'>Qayta urinish</button></body></html>",
                  { headers: { "Content-Type": "text/html; charset=utf-8" } }
                )
            )
        )
      )
  );
});
