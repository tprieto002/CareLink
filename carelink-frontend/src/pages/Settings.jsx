import PushNotificationButton from "../components/PushNotificationButton";

function Settings() {
  const userId = localStorage.getItem("patientId") || "30";

  return (
    <div>
      <h2>Ajustes</h2>

      <div style={{ marginTop: "24px" }}>
        <h3>Notificaciones</h3>
        <PushNotificationButton
          userId={userId}
          onSubscribed={(sub) => console.log("Suscrito", sub)}
          onUnsubscribed={() => console.log("Desuscrito")}
        />
      </div>
    </div>
  );
}

export default Settings;