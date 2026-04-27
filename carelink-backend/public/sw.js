/**
 * sw.js  —  Service Worker para Web Push Notifications
 *
 * Este archivo debe estar en la raíz del dominio frontend.
 * En Vite: copiarlo a /public/sw.js  (se sirve como /sw.js)
 *
 * NO usar import/export aquí — los Service Workers usan scripts clásicos.
 */

const CACHE_NAME = 'carelink';

// ─── Instalación ──────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando Service Worker...');
  // Activar inmediatamente sin esperar a que se cierren pestañas abiertas
  self.skipWaiting();
});

// ─── Activación ───────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Service Worker activado');
  // Tomar control de todas las pestañas abiertas de inmediato
  event.waitUntil(clients.claim());
});

// ─── Recepción de Push ────────────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  console.log('[SW] Notificación push recibida');

  let data = {
    title: 'CareLink',
    body:  'Tienes una nueva notificación',
    icon:  '/icon-192.png',
    badge: '/badge-72.png',
    url:   '/',
  };

  // El payload viene como JSON string desde el backend
  if (event.data) {
    try {
      data = { ...data, ...JSON.parse(event.data.text()) };
    } catch (e) {
      // Si no es JSON, usar el texto como body
      data.body = event.data.text();
    }
  }

  const options = {
    body:    data.body,
    icon:    data.icon,
    badge:   data.badge,
    // data se pasa al evento notificationclick para saber a qué URL navegar
    data:    { url: data.url, timestamp: data.timestamp || Date.now() },
    // Agrupa notificaciones del mismo tipo para no saturar
    tag:     data.tag || 'carelink-notification',
    // Reemplaza la notificación anterior con el mismo tag en vez de apilar
    renotify: true,
    // Acciones opcionales (botones en la notificación)
    actions: data.actions || [],
    // Mantener la notificación hasta que el usuario la cierre
    requireInteraction: data.requireInteraction || false,
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// ─── Click en la notificación ─────────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notificación clickada:', event.notification.tag);

  const targetUrl = event.notification.data?.url || '/';
  event.notification.close();

  // Manejar clicks en acciones personalizadas
  if (event.action) {
    console.log('[SW] Acción clickada:', event.action);
    // Aquí puedes añadir lógica por acción
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Si ya hay una pestaña abierta con la app, enfocarla y navegar
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.focus();
          client.navigate(targetUrl);
          return;
        }
      }
      // Si no hay ninguna pestaña abierta, abrir una nueva
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// ─── Cierre de notificación (sin click) ──────────────────────────────────────
self.addEventListener('notificationclose', (event) => {
  console.log('[SW] Notificación cerrada sin click:', event.notification.tag);
  // Aquí podrías registrar analíticas de engagement
});

// ─── Push subscription change ─────────────────────────────────────────────────
// El navegador puede rotar las claves automáticamente
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.registration.pushManager
      .subscribe(event.oldSubscription.options)
      .then(async (newSubscription) => {
        //const userId = "30";
        await fetch("https://localhost:3000/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: Number(userId),
            subscription: newSubscription.toJSON(),
          }),
        });
      })
  );
});
