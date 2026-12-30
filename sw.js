// Dibutuhkan Chrome Android untuk menampilkan notifikasi
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => (list[0] ? list[0].focus() : self.clients.openWindow("/")))
  );
});
