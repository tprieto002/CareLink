import express from "express";
import { pool } from "../db.js";
import bcrypt from "bcrypt";

const router = express.Router();

router.post("/", async (req, res) => {
  const {
    username, password, role,
    name, surname, phone, email,
    age, height, weight, sex, activityLevel,
    linkedUsers = [] // array opcional de ids de usuarios a vincular
  } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ error: "Faltan datos obligatorios" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1️⃣ Hashear contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // 2️⃣ Insertar usuario
    const userResult = await client.query(
      "INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id",
      [username, hashedPassword, role]
    );
    const userId = userResult.rows[0].id;

    // 3️⃣ Insertar datos personales
    await client.query(
      "INSERT INTO personal_data (user_id, name, surname, phone, email) VALUES ($1,$2,$3,$4,$5)",
      [userId, name, surname, phone, email]
    );

    // 4️⃣ Insertar datos de salud solo si es monitorizado
    if (role === "monitorizado") {
      await client.query(
        `INSERT INTO health_data (user_id, age, height, weight, sex, activity_level)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [userId, age, height, weight, sex, activityLevel]
      );
    }

    // 5️⃣ Insertar vínculos opcionales si se proporcionaron
    if (linkedUsers && linkedUsers.length > 0) {
      for (const linkedId of linkedUsers) {
        // Validar que el usuario existe y tiene rol correcto
        const check = await client.query(
          "SELECT id FROM users WHERE id = $1 AND role = $2",
          [linkedId, role === "monitorizado" ? "observador" : "monitorizado"]
        );

        if (check.rows.length === 0) {
          await client.query("ROLLBACK");
          return res.status(400).json({ error: `Usuario con id ${linkedId} no existe o rol incorrecto.` });
        }

        // Insertar vínculo en tabla relationships
        await client.query(
          "INSERT INTO relationships (observer_id, monitored_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
          [
            role === "monitorizado" ? linkedId : userId,
            role === "observador" ? linkedId : userId
          ]
        );
      }
    }


    await client.query("COMMIT");

    res.json({ success: true });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Error al registrar usuario" });
  } finally {
    client.release();
  }
});

export default router;
