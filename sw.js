// Dibutuhkan Chrome Android untuk menampilkan notifikasi
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => (list[0] ? list[0].focus() : self.clients.openWindow("/")))
  );
});

// Notifikasi dari server, muncul walaupun website/Chrome sedang tidak dibuka
self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.judul || "Info Gempa", {
    body: d.isi, icon: "/logo.png", tag: "gempa", renotify: true,
    vibrate: [400, 200, 400, 200, 400], requireInteraction: true,
  }));
});
