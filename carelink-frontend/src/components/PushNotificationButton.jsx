import { useState } from "react";
import { usePushNotifications } from "../hooks/usePushNotifications";

const isDev = import.meta.env.DEV;

export default function PushNotificationButton({
  userId,
  onSubscribed,
  onUnsubscribed,
  showTestButton = isDev,
}) {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    error,
    subscribe,
    unsubscribe,
    sendTest,
  } = usePushNotifications();

  const [testStatus, setTestStatus] = useState(null);

  async function handleSubscribe() {
    try {
      const sub = await subscribe(userId);
      onSubscribed?.(sub);
    } catch { }
  }

  async function handleUnsubscribe() {
    try {
      await unsubscribe();
      onUnsubscribed?.();
    } catch { }
  }

  async function handleSendTest() {
    setTestStatus("sending");
    try {
      await sendTest(userId);
      setTestStatus("sent");
      setTimeout(() => setTestStatus(null), 3000);
    } catch {
      setTestStatus("error");
      setTimeout(() => setTestStatus(null), 3000);
    }
  }

  if (!isSupported) {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.badge, ...styles.badgeUnsupported }}>
          <span style={styles.icon}>⚠</span>
          <span>Tu navegador no soporta notificaciones push</span>
        </div>
      </div>
    );
  }

  if (permission === "denied") {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.badge, ...styles.badgeDenied }}>
          <span style={styles.icon}>🔕</span>
          <span>Notificaciones bloqueadas en el navegador</span>
        </div>
        <p style={styles.hint}>
          Para activarlas: haz clic en el candado de la barra de direcciones →
          Notificaciones → Permitir
        </p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div
        style={{
          ...styles.badge,
          ...(isSubscribed ? styles.badgeActive : styles.badgeInactive),
        }}
      >
        <span style={styles.icon}>{isSubscribed ? "🔔" : "🔕"}</span>
        <span>
          {isSubscribed
            ? "Notificaciones push activadas"
            : "Notificaciones push desactivadas"}
        </span>
      </div>

      {isSubscribed ? (
        <button
          onClick={handleUnsubscribe}
          disabled={isLoading}
          style={{ ...styles.button, ...styles.buttonDanger }}
        >
          {isLoading ? <Spinner /> : "Desactivar notificaciones"}
        </button>
      ) : (
        <button
          onClick={handleSubscribe}
          disabled={isLoading}
          style={{ ...styles.button, ...styles.buttonPrimary }}
        >
          {isLoading ? <Spinner /> : "Activar notificaciones"}
        </button>
      )}

      {showTestButton && isSubscribed && (
        <button
          onClick={handleSendTest}
          disabled={testStatus === "sending"}
          style={{ ...styles.button, ...styles.buttonSecondary }}
        >
          {testStatus === "sending" && <Spinner />}
          {testStatus === "sent" && "✓ Enviada"}
          {testStatus === "error" && "✗ Error"}
          {!testStatus && "Enviar notificación de prueba"}
        </button>
      )}

      {error && (
        <div style={styles.error}>
          <strong>Error:</strong> {error}
        </div>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <span style={styles.spinner} aria-hidden="true">
      ⟳
    </span>
  );
}

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    maxWidth: "360px",
  },
  badge: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 14px",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 500,
  },
  badgeActive: {
    backgroundColor: "#dcfce7",
    color: "#166534",
  },
  badgeInactive: {
    backgroundColor: "#f3f4f6",
    color: "#374151",
  },
  badgeUnsupported: {
    backgroundColor: "#fef9c3",
    color: "#854d0e",
  },
  badgeDenied: {
    backgroundColor: "#fee2e2",
    color: "#991b1b",
  },
  button: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "10px 20px",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: 600,
    transition: "opacity 0.2s",
  },
  buttonPrimary: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
  },
  buttonDanger: {
    backgroundColor: "#dc2626",
    color: "#ffffff",
  },
  buttonSecondary: {
    backgroundColor: "#f3f4f6",
    color: "#1f2937",
    border: "1px solid #d1d5db",
  },
  error: {
    padding: "10px 14px",
    backgroundColor: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
    fontSize: "13px",
  },
  hint: {
    fontSize: "12px",
    color: "#6b7280",
    margin: 0,
  },
  icon: {
    fontSize: "16px",
  },
  spinner: {
    display: "inline-block",
    fontSize: "16px",
  },
};