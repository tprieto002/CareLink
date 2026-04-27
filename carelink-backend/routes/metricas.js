import { Router } from "express";
import { evaluarPerfilYNotificar } from "../services/healthMonitor.js";
import { pool } from "../db.js";

const router = Router();

// POST /metricas
// Solo guarda la métrica en BD. El dbMetricMonitor la procesará en el siguiente ciclo.
router.post("/", async (req, res) => {
    const { pacienteId, metrica, value, actividad, edad, genero } = req.body;

    console.log("[POST /metricas] BODY =", req.body);

    if (!pacienteId || !metrica || value === undefined || !actividad || !edad || !genero) {
        return res.status(400).json({
            error: "pacienteId, metrica, value, actividad, edad y genero son obligatorios.",
        });
    }

    try {
        const insertResult = await pool.query(
            `INSERT INTO metricas (pacienteid, metrica, value, actividad, edad, genero, createdat)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
            [Number(pacienteId), metrica, Number(value), actividad, Number(edad), genero]
        );

        // La clasificación y notificación push se delegan al dbMetricMonitor (background).
        return res.status(201).json({
            guardado: true,
            registro: insertResult.rows[0],
        });
    } catch (err) {
        console.error("[metricas]", err);
        return res.status(500).json({
            error: "Error interno.",
            detail: err.message,
        });
    }
});

// POST /metricas/perfil
// Guarda múltiples métricas y lanza clasificación+push de forma síncrona.
router.post("/perfil", async (req, res) => {
    const { pacienteId, actividad, edad, genero, mediciones } = req.body;

    console.log("[POST /metricas/perfil] BODY =", req.body);

    if (!pacienteId || !mediciones || !actividad || !edad || !genero) {
        return res.status(400).json({
            error: "pacienteId, mediciones, actividad, edad y genero son obligatorios.",
        });
    }

    try {
        for (const [metrica, value] of Object.entries(mediciones)) {
            await pool.query(
                `INSERT INTO metricas (pacienteid, metrica, value, actividad, edad, genero, createdat)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
                [Number(pacienteId), metrica, Number(value), actividad, Number(edad), genero]
            );
        }

        const resultados = await evaluarPerfilYNotificar(
            Number(pacienteId),
            { actividad, edad: Number(edad), genero },
            mediciones
        );

        return res.status(201).json({
            guardado: true,
            resultados,
        });
    } catch (err) {
        console.error("[metricas/perfil]", err);
        return res.status(500).json({
            error: "Error interno.",
            detail: err.message,
        });
    }
});

export default router;
