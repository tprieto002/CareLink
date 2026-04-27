import React, { useEffect, useState } from "react";

/*const parameters = [
    { key: "glucose", label: "Glucosa", unit: "mg/dL" },
    { key: "heartRate", label: "Frecuencia Cardíaca", unit: "bpm" },
    { key: "spo2", label: "Oxígeno", unit: "%" },
    { key: "bloodPressure", label: "Presión Arterial", unit: "mmHg" },
    { key: "bmi", label: "IMC", unit: "" },
    { key: "temperature", label: "Temperatura", unit: "°C" },
    { key: "respiratoryRate", label: "Frecuencia Respiratoria", unit: "rpm" },
  ];*/
const parameters = [
  { key: "glucose", label: "Glucosa", unit: "mg/dL", emoji: "🩸", ranges: { low: 70, high: 140 } },
  { key: "heartRate", label: "Frecuencia Cardíaca", unit: "bpm", emoji: "❤️", ranges: { low: 60, high: 100 } },
  { key: "spo2", label: "Oxígeno", unit: "%", emoji: "💨", ranges: { low: 95, high: 100 } },
  { key: "bloodPressure", label: "Presión Arterial", unit: "mmHg", emoji: "🩺", ranges: { low: 90, high: 140 } },
  { key: "bmi", label: "IMC", unit: "", emoji: "⚖️", ranges: { low: 18.5, high: 24.9 } },
  { key: "temperature", label: "Temperatura", unit: "°C", emoji: "🌡️", ranges: { low: 36, high: 37.5 } },
  { key: "respiratoryRate", label: "Frecuencia Respiratoria", unit: "rpm", emoji: "🫁", ranges: { low: 12, high: 20 } },
];

export default function RealTime() {
  const patientId = localStorage.getItem("patientId"); // usuario logueado
  const [latestValues, setLatestValues] = useState({});

  const formatTime = (isoString) => {
    if (!isoString) return "–";
    const d = new Date(isoString);
    return d.toLocaleString([], { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  };

  // Función para calcular color según valor y rango
  /*const getColor = (value, param) => {
    if (value === "–") return "#ccc";
    const low = param.ranges.low;
    const high = param.ranges.high;*/
  const getColor = (value, param) => {
    if (value === "–" || !param.ranges) return "#ccc";
    const { low, high } = param.ranges;

    if (param.key === "bloodPressure") {
      // usamos sistólica para color
      const systolic = value.split("/")[0];
      if (systolic < low) return "#00bfff";
      if (systolic > high) return "#ff4d4f";
      return "#19d29b";
    } else {
      if (value < low) return "#00bfff";
      if (value > high) return "#ff4d4f";
      return "#19d29b";
    }
  };

  useEffect(() => {
    if (!patientId) return;

    const fetchData = async () => {
      try {
        const res = await fetch(`https://localhost:3000/users/${patientId}/measurements/latest`);
        if (!res.ok) throw new Error("Error en el fetch");
        const data = await res.json();
        setLatestValues(data);
      } catch (error) {
        console.error("Error obteniendo valores en tiempo real:", error);
      }
    };

    fetchData(); // llamada inicial
    const interval = setInterval(fetchData, 10000); // actualizar cada 10s
    return () => clearInterval(interval);
  }, [patientId]);

  return (
    <div style={{ padding: "20px", color: "white" }}>
      <h2 style={{ marginBottom: "20px" }}>Parámetros en Tiempo Real ⏱️</h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "20px",
        }}
      >
        {parameters.map((param) => {
          const valueObj = latestValues[param.key];
          let displayValue = "–";
          let lastMeasured = null;

          if (valueObj) {
            if (param.key === "bloodPressure") {
              displayValue = `${valueObj.systolic ?? "–"}/${valueObj.diastolic ?? "–"}`;
              lastMeasured = valueObj.measured_at;
            } else {
              displayValue = valueObj.value ?? "–";
              lastMeasured = valueObj.measured_at;
            }
          }

          const color = getColor(displayValue, param);

          return (
            <div
              key={param.key}
              style={{
                background: "#1e1e2f",
                borderRadius: "20px",
                padding: "15px",
                textAlign: "center",
                boxShadow: `0 5px 15px ${color}55`,
                border: `2px solid ${color}`,
                transition: "0.3s",
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: "10px" }}>{param.emoji}</div>
              <h4 style={{ marginBottom: "8px" }}>{param.label}</h4>
              <span style={{ fontSize: "1.5rem", fontWeight: "bold", color }}>{displayValue} {param.unit}</span>
              <div style={{ marginTop: "8px", fontSize: "0.8rem", color: "#ccc" }}>
                Última medida: {formatTime(lastMeasured)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
