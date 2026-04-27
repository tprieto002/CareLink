import React from "react";
import ParameterChart from "../components/charts/ParameterChart";

export default function Dashboard() {
  const patientId = 5; // Puedes poner dinámico según el login

  return (
    <div style={{ padding: "20px" }}>
      <h1 style={{ color: "white" }}>Dashboard de Evolución</h1>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
          gap: "20px",
        }}
      >
        <ParameterChart patientId={patientId} type="glucose" title="Glucosa" color="#00c6ff" />
        <ParameterChart patientId={patientId} type="heartRate" title="Frecuencia Cardíaca" color="#ff6b6b" />
        <ParameterChart patientId={patientId} type="spo2" title="Oxígeno" color="#00ffb3" />
        <ParameterChart patientId={patientId} type="bloodPressure" title="Presión Arterial" color="#ffa500" />
        <ParameterChart patientId={patientId} type="bmi" title="IMC" color="#6a5acd" />
        <ParameterChart patientId={patientId} type="temperature" title="Temperatura" color="#ff4500" />
        <ParameterChart patientId={patientId} type="respiratoryRate" title="Frecuencia Respiratoria" color="#1e90ff" />
      </div>
    </div>
  );
}