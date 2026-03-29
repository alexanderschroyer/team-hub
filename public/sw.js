/* global self, clients */
self.addEventListener("push", function (event) {
  let payload = { title: "Team hub", body: "", url: "/gallery" };
  try {
    if (event.data) payload = event.data.json();
  } catch {
    /* ignore */
  }
  const url = typeof payload.url === "string" ? payload.url : "/gallery";
  event.waitUntil(
    self.registration.showNotification(payload.title || "Team hub", {
      body: payload.body || "",
      data: { url },
      tag: typeof payload.tag === "string" ? payload.tag : "team-chat",
    }),
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const raw = event.notification.data && event.notification.data.url;
  const path = typeof raw === "string" && raw.startsWith("/") ? raw : "/gallery";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const c = clientList[i];
        if (c.url.indexOf(self.location.origin) >= 0 && "focus" in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow(self.location.origin + path);
    }),
  );
});
