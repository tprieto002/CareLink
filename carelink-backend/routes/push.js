/**
 * routes/push.js
 * Añadir a server.js:
 *   import pushRouter from './routes/push.js';
 *   app.use('/push', pushRouter);
 */

import { Router } from 'express';
import { pool } from "../db.js";
import webpush from 'web-push';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const router = Router();
// Configurar VAPID con las claves del .env
webpush.setVapidDetails(
  process.env.VAPID_EMAIL || 'mailto:teresapm2112@gmail.com',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);


// ─── GET /push/vapid-public-key ───────────────────────────────────────────────
router.get("/vapid-public-key", (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

// ─── POST /push/subscribe ─────────────────────────────────────────────────────
router.post("/subscribe", async (req, res) => {
  try {
    console.log("BODY /push/subscribe =", JSON.stringify(req.body, null, 2));

    const { userId, subscription } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "Falta userId" });
    }

    if (!subscription?.endpoint) {
      return res.status(400).json({ error: "Falta subscription.endpoint" });
    }

    const endpoint = subscription.endpoint;
    const p256dh = subscription.keys?.p256dh || null;
    const auth = subscription.keys?.auth || null;

    const result = await pool.query(
      `
  INSERT INTO push_subscriptions
    (user_id, endpoint, p256dh, auth)
  VALUES
    ($1, $2, $3, $4)
  ON CONFLICT (endpoint)
  DO UPDATE SET
    user_id = EXCLUDED.user_id,
    p256dh = EXCLUDED.p256dh,
    auth = EXCLUDED.auth
  RETURNING *
  `,
      [userId, endpoint, p256dh, auth]
    );
    console.log("SQL rowCount =", result.rowCount);
    console.log("SQL rows =", result.rows);

    return res.status(201).json({
      message: "Suscripción guardada correctamente",
      saved: result.rows[0],
    });
  } catch (error) {
    console.error("Error al guardar suscripción:", error);
    return res.status(500).json({
      error: "Error interno del servidor",
      detail: error.message,
    });
  }
});

// ─── DELETE /push/unsubscribe ─────────────────────────────────────────────────
router.delete("/unsubscribe", async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({ error: "Falta el endpoint" });
    }

    const result = await pool.query(
      `
      DELETE FROM push_subscriptions
      WHERE endpoint = $1
      RETURNING *;
      `,
      [endpoint]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Suscripción no encontrada" });
    }

    res.json({
      message: "Suscripción eliminada correctamente",
      deleted: result.rows[0]
    });
  } catch (error) {
    console.error("Error al eliminar suscripción:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// ─── POST /push/send ──────────────────────────────────────────────────────────
router.post("/send", async (req, res) => {
  try {
    const { userId, title, body, icon, url } = req.body;

    if (!userId || !title || !body) {
      return res.status(400).json({ error: "userId, title y body son obligatorios" });
    }

    const result = await pool.query(
      `
      SELECT endpoint, p256dh, auth
      FROM push_subscriptions
      WHERE user_id = $1;
      `,
      [userId]
    );

    const subscriptions = result.rows;

    if (subscriptions.length === 0) {
      return res.status(404).json({ error: "No hay suscripciones activas para ese usuario" });
    }

    const payload = JSON.stringify({
      title,
      body,
      icon: icon || "/icon-192.png",
      url: url || "/settings"
    });

    let sent = 0;
    let failed = 0;

    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth
              }
            },
            payload
          );
          sent++;
        } catch (err) {
          failed++;
          console.error("Push error:", err.message);

          /*if (err.statusCode === 404 || err.statusCode === 410) {
            await pool.query(
              `
              UPDATE push_subscriptions
              SET is_active = FALSE,
                  updated_at = NOW()
              WHERE endpoint = $1;
              `,
              [sub.endpoint]
            );
          }*/
        }
      })
    );

    res.json({ sent, failed });
  } catch (error) {
    console.error("Error enviando push:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});
export default router;
