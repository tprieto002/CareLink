import express from "express";
import { pool } from "../db.js"; // tu conexión a la base de datos


const router = express.Router();


// Ruta para verificar si existe un usuario por username
router.get("/check", async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.status(400).json({ exists: false, error: "Falta el username" });
  }

  try {
    const result = await pool.query(
      "SELECT id FROM users WHERE username = $1",
      [username]
    );

    if (result.rowCount > 0) {
      res.json({ exists: true, userId: result.rows[0].id });
    } else {
      res.json({ exists: false });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ exists: false, error: "Error al verificar usuario" });
  }
});

router.get("/monitorizados", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, h.age
      FROM users u
      JOIN health_data h ON u.id = h.user_id
      WHERE u.role = 'monitorizado'
    `);

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error obteniendo monitorizados" });
  }
});

// Ruta para obtener medidas de un usuario según tipo
router.get("/:id/measurements", async (req, res) => {
  const userId = req.params.id;
  const type = req.query.type; // glucose, heartRate, spo2, etc.

  try {
    let query = "";
    if (type === "bloodPressure") {
      query = "SELECT * FROM blood_pressure_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else if (type === "glucose") {
      query = "SELECT * FROM glucose_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else if (type === "heartRate") {
      query = "SELECT * FROM heart_rate_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else if (type === "spo2") {
      query = "SELECT * FROM spo2_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else if (type === "bmi") {
      query = "SELECT * FROM bmi_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else if (type === "temperature") {
      query = "SELECT * FROM body_temperature_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else if (type === "respiratoryRate") {
      query = "SELECT * FROM respiratory_rate_measurements WHERE user_id = $1 ORDER BY measured_at";
    } else {
      return res.status(400).json({ error: "Tipo de medida inválido" });
    }

    const { rows } = await pool.query(query, [userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener las medidas" });
  }
});

// Dentro de tu router (users.js)
import bcrypt from "bcrypt";

// Ruta de login
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, error: "Faltan datos" });
  }

  try {
    const result = await pool.query(
      "SELECT id, username, password, role FROM users WHERE username=$1",
      [username]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ success: false, error: "Usuario no encontrado" });
    }

    const user = result.rows[0];

    // Comparar la contraseña usando bcrypt
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, error: "Contraseña incorrecta" });
    }

    // Login exitoso
    res.json({
      success: true,
      userId: user.id,
      username: user.username,
      role: user.role,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Error en el servidor" });
  }
});

// users.js o router de usuarios
router.get("/:id/measurements/latest", async (req, res) => {
  const userId = req.params.id;

  try {
    const result = {};

    // Glucosa
    const glucose = await pool.query(
      "SELECT * FROM glucose_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    /*result.glucose = glucose.rows[0]
      ? { value: glucose.rows[0].glucose_value, measured_at: glucose.rows[0].measured_at }
      : null;*/
    result.glucose = glucose.rows[0]
      ? { value: glucose.rows[0].value, measured_at: glucose.rows[0].measured_at }
      : null;

    // Presión arterial
    const bp = await pool.query(
      "SELECT * FROM blood_pressure_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    result.bloodPressure = bp.rows[0]
      ? { systolic: bp.rows[0].systolic, diastolic: bp.rows[0].diastolic, measured_at: bp.rows[0].measured_at }
      : null;

    // Frecuencia cardíaca
    const hr = await pool.query(
      "SELECT * FROM heart_rate_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    /*result.heartRate = hr.rows[0]
      ? { value: hr.rows[0].heart_rate, measured_at: hr.rows[0].measured_at }
      : null;*/
    result.heartRate = hr.rows[0]
      ? { value: hr.rows[0].value, measured_at: hr.rows[0].measured_at }
      : null;

    // SpO2
    const spo2 = await pool.query(
      "SELECT * FROM spo2_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    /*result.spo2 = spo2.rows[0]
      ? { value: spo2.rows[0].spo2, measured_at: spo2.rows[0].measured_at }
      : null;*/
    result.spo2 = spo2.rows[0]
      ? { value: spo2.rows[0].value, measured_at: spo2.rows[0].measured_at }
      : null;

    // IMC
    const bmi = await pool.query(
      "SELECT * FROM bmi_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    /*result.bmi = bmi.rows[0]
      ? { value: bmi.rows[0].bmi, measured_at: bmi.rows[0].measured_at }
      : null;*/
    result.bmi = bmi.rows[0]
      ? { value: bmi.rows[0].value, measured_at: bmi.rows[0].measured_at }
      : null;

    // Temperatura corporal
    const temp = await pool.query(
      "SELECT * FROM body_temperature_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    /*result.temperature = temp.rows[0]
      ? { value: temp.rows[0].temperature, measured_at: temp.rows[0].measured_at }
      : null;*/
    result.temperature = temp.rows[0]
      ? { value: temp.rows[0].value, measured_at: temp.rows[0].measured_at }
      : null;

    // Frecuencia respiratoria
    const rr = await pool.query(
      "SELECT * FROM respiratory_rate_measurements WHERE user_id=$1 ORDER BY measured_at DESC LIMIT 1",
      [userId]
    );
    /*result.respiratoryRate = rr.rows[0]
      ? { value: rr.rows[0].respiratory_rate, measured_at: rr.rows[0].measured_at }
      : null;*/
    result.respiratoryRate = rr.rows[0]
      ? { value: rr.rows[0].value, measured_at: rr.rows[0].measured_at }
      : null;

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error obteniendo últimas medidas" });
  }
});

export default router;
