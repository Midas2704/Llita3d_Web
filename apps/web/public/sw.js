// Service worker mínimo, solo para notificaciones push (sin cache offline:
// no intercepta `fetch`, así que no afecta el comportamiento normal del sitio).

self.addEventListener("push", (event) => {
  let datos = { titulo: "Llita.3D", cuerpo: "Tienes una notificación nueva.", url: "/mi-cuenta" };
  if (event.data) {
    try {
      datos = { ...datos, ...event.data.json() };
    } catch {
      datos.cuerpo = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(datos.titulo, {
      body: datos.cuerpo,
      icon: "/logo-icon.jpg",
      data: { url: datos.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/mi-cuenta";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.endsWith(url) && "focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    }),
  );
});
