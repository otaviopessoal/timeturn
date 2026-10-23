// Push-only service worker for TIME TURN reminders. No caching.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const VIBRATE = { high: [300, 100, 300, 100, 300, 100, 300], medium: [200, 100, 200], low: [150], checkin: [100, 60, 100] };

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { title: "TIME TURN", body: event.data && event.data.text() }; }
  const level = d.level || "medium";
  event.waitUntil(
    self.registration.showNotification(d.title || "TIME TURN", {
      body: d.body || "",
      tag: d.tag,
      icon: "/apple-touch-icon.png",
      badge: "/favicon.png",
      vibrate: VIBRATE[level] || VIBRATE.medium,
      requireInteraction: level === "high",
      renotify: true,
      silent: false,
      data: { url: "/routine" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if ("focus" in c) return c.focus();
      return self.clients.openWindow((event.notification.data && event.notification.data.url) || "/");
    }),
  );
});
