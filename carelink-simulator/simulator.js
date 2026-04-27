import pg from "pg";
import dotenv from "dotenv";

dotenv.config();
const { Pool } = pg;

// Conexión a la base de datos
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false }  // ← añade esta línea
});

// Intervalos de generación por parámetro (en ms)
const intervals = {
  heart_rate: 60 * 1000,           // cada 1 minuto
  blood_pressure: 5 * 60 * 1000,   // cada 5 minutos
  glucose: 6 * 60 * 60 * 1000,     // cada 6 horas
  bmi: 24 * 60 * 60 * 1000,        // diario
  body_temperature: 60 * 60 * 1000, // cada hora
  respiratory_rate: 60 * 1000,      // cada minuto
  spo2: 60 * 1000                   // cada minuto
};

// Funciones adaptativas para cada parámetro
function generateHeartRate(age, activityLevel, lastValue) {
  let base = 70 - (age > 60 ? 5 : 0) + (activityLevel === "high" ? 10 : 0);
  if (lastValue) {
    // variación aleatoria -3 a +3 para no acumular
    base = lastValue + (Math.random() * 6 - 3);
  }
  return Math.round(Math.min(Math.max(base, 50), 110)); // rango 50-110 bpm
}

function generateBloodPressure(age, activityLevel, lastS, lastD) {
  let s = 120 + (age > 60 ? 10 : 0) + (activityLevel === "high" ? 5 : 0);
  let d = 80 + (age > 60 ? 5 : 0);
  if (lastS && lastD) {
    s = lastS + (Math.random() * 6 - 3);  // variación -3 a +3
    d = lastD + (Math.random() * 4 - 2);  // variación -2 a +2
  }
  // Limitar rangos normales
  s = Math.min(Math.max(s, 90), 160);
  d = Math.min(Math.max(d, 60), 100);
  return [Math.round(s), Math.round(d)];
}

/*function generateGlucose(lastValue) {
  let base = 90;
  if (lastValue) base = lastValue + (Math.random() * 10 - 5);
  return Math.round(base + Math.random() * 10);
}*/

function generateGlucose(lastValue) {
  let base = 90; // valor base
  if (lastValue !== undefined && lastValue !== null && !isNaN(lastValue)) {
    // Cambio pequeño aleatorio: -5 a +5
    base = Number(lastValue) + (Math.random() * 10 - 5);
  }
  // Limitar el rango a valores realistas (70-140 mg/dL)
  base = Math.min(Math.max(base, 70), 140);
  return Math.round(base);
}

function generateBMI(weight, height) {
  const hM = height / 100;
  return parseFloat((weight / (hM * hM)).toFixed(1));
}

/*function generateBodyTemperature(lastValue) {
  let base = 36.5 + Math.random() * 0.5;
  if (lastValue) base = lastValue + (Math.random() * 0.3 - 0.15);
  return parseFloat(base.toFixed(1));
}*/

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

// Función principal de generación de datos
async function generateDataForUser(user) {
  const { id, age, sex, activity_level, weight, height } = user;

  // Heart rate
  const lastHR = await pool.query(
    "SELECT value FROM heart_rate_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
    [id]
  );
  const hr = generateHeartRate(age, activity_level, lastHR.rows[0]?.value);
  await pool.query("INSERT INTO heart_rate_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, hr]);

  // Blood pressure
  const lastBP = await pool.query(
    "SELECT systolic, diastolic FROM blood_pressure_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
    [id]
  );
  const [systolic, diastolic] = generateBloodPressure(age, activity_level, lastBP.rows[0]?.systolic, lastBP.rows[0]?.diastolic);
  await pool.query(
    "INSERT INTO blood_pressure_measurements (user_id, measured_at, systolic, diastolic) VALUES ($1, NOW(), $2, $3)",
    [id, systolic, diastolic]
  );

  // Glucose
  const lastGl = await pool.query(
    "SELECT value FROM glucose_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
    [id]
  );
  const glucoseVal = generateGlucose(lastGl.rows[0]?.value);
  await pool.query("INSERT INTO glucose_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, glucoseVal]);

  // BMI (diario)
  const bmiVal = generateBMI(weight, height);
  await pool.query("INSERT INTO bmi_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, bmiVal]);

  // Body temperature
  const lastTemp = await pool.query(
    "SELECT value FROM body_temperature_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
    [id]
  );
  const tempVal = generateBodyTemperature(lastTemp.rows[0]?.value);
  await pool.query("INSERT INTO body_temperature_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, tempVal]);

  // Respiratory rate
  const lastRR = await pool.query(
    "SELECT value FROM respiratory_rate_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
    [id]
  );
  const rrVal = generateRespiratoryRate(age, lastRR.rows[0]?.value);
  await pool.query("INSERT INTO respiratory_rate_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, rrVal]);

  // SpO2
  const lastSpO2 = await pool.query(
    "SELECT value FROM spo2_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
    [id]
  );
  const spO2Val = generateSpO2(lastSpO2.rows[0]?.value);
  await pool.query("INSERT INTO spo2_measurements (user_id, measured_at, value) VALUES ($1, NOW(), $2)", [id, spO2Val]);
}

// Función para generar datos para todos los usuarios monitorizados
async function generateAll() {
  try {
    const res = await pool.query(
      "SELECT h.user_id AS id, h.age, h.sex, h.activity_level, h.weight, h.height FROM health_data h JOIN users u ON h.user_id=u.id WHERE u.role='monitorizado'"
    );
    const users = res.rows;
    for (const user of users) {
      await generateDataForUser(user);
    }
    console.log("Datos generados para todos los monitorizados:", new Date().toLocaleString());
  } catch (err) {
    console.error("Error generando datos:", err);
  }
}

// Ejecutar automáticamente cada minuto
setInterval(generateAll, 60 * 1000);
console.log("Simulador iniciado...");