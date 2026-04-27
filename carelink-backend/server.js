import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import registerRouter from "./routes/register.js";
import usersRouter from "./routes/users.js";
import pushRouter from "./routes/push.js";
import metricasRouter from "./routes/metricas.js";
import { iniciarDBMetricMonitor } from "./services/dbMetricMonitor.js";

// ─── Simulador integrado ───────────────────────────────────────────────────────
import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
});

function generateHeartRate(age, activityLevel, lastValue) {
  let base = 70 - (age > 60 ? 5 : 0) + (activityLevel === "high" ? 10 : 0);
  if (lastValue) base = lastValue + (Math.random() * 6 - 3);
  return Math.round(Math.min(Math.max(base, 50), 110));
}

function generateBloodPressure(age, activityLevel, lastS, lastD) {
  let s = 120 + (age > 60 ? 10 : 0) + (activityLevel === "high" ? 5 : 0);
  let d = 80 + (age > 60 ? 5 : 0);
  if (lastS && lastD) {
    s = lastS + (Math.random() * 6 - 3);
    d = lastD + (Math.random() * 4 - 2);
  }
  return [Math.round(Math.min(Math.max(s, 90), 160)), Math.round(Math.min(Math.max(d, 60), 100))];
}

function generateGlucose(lastValue) {
  let base = 90;
  if (lastValue !== undefined && lastValue !== null && !isNaN(lastValue)) {
    base = Number(lastValue) + (Math.random() * 10 - 5);
  }
  return Math.round(Math.min(Math.max(base, 70), 140));
}

function generateBMI(weight, height) {
  const hM = height / 100;
  return parseFloat((weight / (hM * hM)).toFixed(1));
}

function generateBodyTemperature(lastValue) {
  let base = 36.5 + Math.random() * 0.5;
  if (lastValue !== undefined && lastValue !== null) {
    base = Number(lastValue) + (Math.random() * 0.3 - 0.15);
  }
  return Number(base.toFixed(1));
}

function generateRespiratoryRate(age, lastValue) {
  let base = 16 - (age > 60 ? 2 : 0);
  if (lastValue) base = lastValue + (Math.random() * 2 - 1);
  return Math.round(base + Math.random() * 2);
}

function generateSpO2(lastValue) {
  let base = 97;
  if (lastValue) base = lastValue + (Math.random() * 2 - 1);
  return Math.min(100, Math.round(base));
}

async function generateDataForUser(user) {
  const { id, age, sex, activity_level, weight, height } = user;

  const lastHR = await pool.query("SELECT value FROM heart_rate_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1", [id]);
  const hr = generateHeartRate(age, activity_level, lastHR.rows[0]?.value);
  await pool.query("INSERT INTO heart_rate_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, hr]);

  const lastBP = await pool.query("SELECT systolic, diastolic FROM blood_pressure_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1", [id]);
  const [systolic, diastolic] = generateBloodPressure(age, activity_level, lastBP.rows[0]?.systolic, lastBP.rows[0]?.diastolic);
  await pool.query("INSERT INTO blood_pressure_measurements (user_id, measured_at, systolic, diastolic) VALUES ($1, NOW(), $2, $3)", [id, systolic, diastolic]);

  const lastGl = await pool.query("SELECT value FROM glucose_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1", [id]);
  await pool.query("INSERT INTO glucose_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, generateGlucose(lastGl.rows[0]?.value)]);

  await pool.query("INSERT INTO bmi_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, generateBMI(weight, height)]);

  const lastTemp = await pool.query("SELECT value FROM body_temperature_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1", [id]);
  await pool.query("INSERT INTO body_temperature_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, generateBodyTemperature(lastTemp.rows[0]?.value)]);

  const lastRR = await pool.query("SELECT value FROM respiratory_rate_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1", [id]);
  await pool.query("INSERT INTO respiratory_rate_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, generateRespiratoryRate(age, lastRR.rows[0]?.value)]);

  const lastSpO2 = await pool.query("SELECT value FROM spo2_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1", [id]);
  await pool.query("INSERT INTO spo2_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, generateSpO2(lastSpO2.rows[0]?.value)]);
}

async function generateAll() {
  try {
    const res = await pool.query(
      "SELECT h.user_id AS id, h.age, h.sex, h.activity_level, h.weight, h.height FROM health_data h JOIN users u ON h.user_id=u.id WHERE u.role='monitorizado'"
    );
    for (const user of res.rows) {
      await generateDataForUser(user);
    }
    console.log("✅ Datos simulados generados:", new Date().toLocaleString());
  } catch (err) {
    console.error("❌ Error generando datos:", err);
  }
}
// ─── Fin simulador ─────────────────────────────────────────────────────────────

dotenv.config();

const app = express();

// En producción usa la URL de Render, en local permite localhost
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "https://localhost:5173",
  "http://localhost:5173",
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

app.use(express.json());

app.use("/register", registerRouter);
app.use("/users", usersRouter);
app.use("/push", pushRouter);
app.use("/metricas", metricasRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3000;

// En producción Render gestiona HTTPS — el servidor escucha en HTTP normal
app.listen(PORT, async () => {
  console.log(`✅ Backend corriendo en puerto ${PORT}`);
  await iniciarDBMetricMonitor(15000);

  // Arrancar simulador integrado
  setInterval(generateAll, 60 * 1000);
  console.log("✅ Simulador integrado iniciado");
});