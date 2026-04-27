import { useState, useEffect, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "https://localhost:3000";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const hasServiceWorker = "serviceWorker" in navigator;
    const hasPushManager = "PushManager" in window;
    const hasNotification = "Notification" in window;
    const isSecure = window.isSecureContext;

    const supported =
      hasServiceWorker &&
      hasPushManager &&
      hasNotification &&
      isSecure;

    setIsSupported(supported);

    if (hasNotification) {
      setPermission(Notification.permission);
    }

    if (!supported) return;

    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((sub) => {
        if (sub) {
          setSubscription(sub);
          setIsSubscribed(true);
        }
      })
      .catch((err) => {
        console.error("[Push] Error comprobando suscripción:", err);
      });
  }, []);

  const registerServiceWorker = useCallback(async () => {
    if (!("serviceWorker" in navigator)) {
      throw new Error("Service Workers no soportados");
    }

    const registration = await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });

    await navigator.serviceWorker.ready;
    return registration;
  }, []);

  const getVapidPublicKey = useCallback(async () => {
    const res = await fetch(`${API_BASE}/push/vapid-public-key`);
    if (!res.ok) {
      throw new Error("No se pudo obtener la clave VAPID del servidor");
    }

    const data = await res.json();
    return data.publicKey;
  }, []);

  const subscribe = useCallback(
    async (userId) => {
      setIsLoading(true);
      setError(null);

      try {
        if (!userId) {
          throw new Error("Falta userId para registrar la suscripción");
        }

        const perm = await Notification.requestPermission();
        setPermission(perm);

        if (perm !== "granted") {
          throw new Error("Permiso de notificaciones denegado por el usuario");
        }

        const registration = await registerServiceWorker();
        const vapidPublicKey = await getVapidPublicKey();

        const existingSub = await registration.pushManager.getSubscription();
        const sub =
          existingSub ||
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
          }));

        const res = await fetch(`${API_BASE}/push/subscribe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: Number(userId),
            subscription: sub.toJSON(),
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Error al guardar la suscripción en el servidor");
        }

        setSubscription(sub);
        setIsSubscribed(true);
        return sub;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [registerServiceWorker, getVapidPublicKey]
  );

  const unsubscribe = useCallback(async () => {
    if (!subscription) return;

    setIsLoading(true);
    setError(null);

    try {
      const endpoint = subscription.endpoint;

      await subscription.unsubscribe();

      const res = await fetch(`${API_BASE}/push/unsubscribe`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });

      if (!res.ok) {
        throw new Error("Error al eliminar la suscripción en el servidor");
      }

      setSubscription(null);
      setIsSubscribed(false);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [subscription]);

  const sendTest = useCallback(async (userId, customData = {}) => {
    const res = await fetch(`${API_BASE}/push/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: Number(userId),
        title: customData.title || "Hola desde CareLink",
        body: customData.body || "Las notificaciones push están funcionando correctamente.",
        icon: customData.icon || "/icon-192.png",
        url: customData.url || "/settings",
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Error al enviar notificación de prueba");
    }

    return res.json();
  }, []);

  return {
    isSupported,
    permission,
    isSubscribed,
    subscription,
    isLoading,
    error,
    subscribe,
    unsubscribe,
    sendTest,
  };
}