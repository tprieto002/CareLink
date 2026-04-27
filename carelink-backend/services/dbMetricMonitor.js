import { pool } from "../db.js";
import { evaluarYNotificar } from "./healthMonitor.js";

let running = false;
let timer = null;

// ─── Mapeos ───────────────────────────────────────────────────────────────────

const ACTIVITY_MAP = {
    low: "sedentario",
    medium: "moderado",
    high: "activo",
};

const SEX_MAP = {
    male: "hombre",
    female: "mujer",
};

// Último id procesado por tabla (persiste en memoria mientras el servidor corra)
const lastProcessedId = {
    body_temperature_measurements: 0,
    glucose_measurements: 0,
    blood_pressure_measurements: 0,
    heart_rate_measurements: 0,
    bmi_measurements: 0,
    spo2_measurements: 0,
    respiratory_rate_measurements: 0,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function obtenerPerfilPaciente(userId) {
    const result = await pool.query(
        `SELECT age, sex, activity_level FROM health_data WHERE user_id = $1 LIMIT 1`,
        [userId]
    );
    if (!result.rows.length) return null;
    const { age, sex, activity_level } = result.rows[0];
    return {
        edad: Number(age),
        genero: SEX_MAP[sex] ?? "hombre",
        actividad: ACTIVITY_MAP[activity_level] ?? "sedentario",
    };
}

async function insertarEnMetricas(userId, metrica, value, perfil) {
    await pool.query(
        `INSERT INTO metricas (pacienteid, metrica, value, actividad, edad, genero, createdat, procesada)
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), FALSE)`,
        [userId, metrica, value, perfil.actividad, perfil.edad, perfil.genero]
    );
}

// ─── Procesadores por tabla ───────────────────────────────────────────────────

async function procesarTablaSimple(tabla, metrica) {
    const result = await pool.query(
        `SELECT id, user_id, value FROM ${tabla}
         WHERE id > $1
         ORDER BY id ASC
         LIMIT 50`,
        [lastProcessedId[tabla]]
    );

    if (!result.rows.length) return;

    for (const row of result.rows) {
        try {
            const perfil = await obtenerPerfilPaciente(row.user_id);
            if (!perfil) {
                console.warn(`[dbMetricMonitor] Sin health_data para user_id=${row.user_id}, omitiendo`);
                lastProcessedId[tabla] = row.id;
                continue;
            }

            await insertarEnMetricas(row.user_id, metrica, Number(row.value), perfil);

            const resultado = await evaluarYNotificar(Number(row.user_id), {
                metrica,
                value: Number(row.value),
                ...perfil,
            });

            await pool.query(
                `UPDATE metricas SET procesada = TRUE, procesada_at = NOW()
                 WHERE pacienteid = $1 AND metrica = $2 AND procesada = FALSE`,
                [row.user_id, metrica]
            );

            console.log(
                `[dbMetricMonitor] ${tabla} | user=${row.user_id} | ${metrica}=${row.value} | nivel=${resultado.clasificacion?.nivel} | notificado=${resultado.notificado}`
            );

            lastProcessedId[tabla] = row.id;
        } catch (err) {
            console.error(`[dbMetricMonitor] Error en ${tabla} id=${row.id}:`, err.message);
            lastProcessedId[tabla] = row.id;
        }
    }
}

async function procesarPresion() {
    const tabla = "blood_pressure_measurements";
    const result = await pool.query(
        `SELECT id, user_id, systolic, diastolic FROM ${tabla}
         WHERE id > $1
         ORDER BY id ASC
         LIMIT 50`,
        [lastProcessedId[tabla]]
    );

    if (!result.rows.length) return;

    for (const row of result.rows) {
        try {
            const perfil = await obtenerPerfilPaciente(row.user_id);
            if (!perfil) {
                console.warn(`[dbMetricMonitor] Sin health_data para user_id=${row.user_id}, omitiendo`);
                lastProcessedId[tabla] = row.id;
                continue;
            }

            // Procesar sistólica
            await insertarEnMetricas(row.user_id, "presion_sistolica", row.systolic, perfil);
            const resSistolica = await evaluarYNotificar(Number(row.user_id), {
                metrica: "presion_sistolica",
                value: Number(row.systolic),
                ...perfil,
            });
            await pool.query(
                `UPDATE metricas SET procesada = TRUE, procesada_at = NOW()
                 WHERE pacienteid = $1 AND metrica = 'presion_sistolica' AND procesada = FALSE`,
                [row.user_id]
            );
            console.log(
                `[dbMetricMonitor] blood_pressure | user=${row.user_id} | sistolica=${row.systolic} | nivel=${resSistolica.clasificacion?.nivel} | notificado=${resSistolica.notificado}`
            );

            // Procesar diastólica
            await insertarEnMetricas(row.user_id, "presion_diastolica", row.diastolic, perfil);
            const resDiastolica = await evaluarYNotificar(Number(row.user_id), {
                metrica: "presion_diastolica",
                value: Number(row.diastolic),
                ...perfil,
            });
            await pool.query(
                `UPDATE metricas SET procesada = TRUE, procesada_at = NOW()
                 WHERE pacienteid = $1 AND metrica = 'presion_diastolica' AND procesada = FALSE`,
                [row.user_id]
            );
            console.log(
                `[dbMetricMonitor] blood_pressure | user=${row.user_id} | diastolica=${row.diastolic} | nivel=${resDiastolica.clasificacion?.nivel} | notificado=${resDiastolica.notificado}`
            );

            lastProcessedId[tabla] = row.id;
        } catch (err) {
            console.error(`[dbMetricMonitor] Error en ${tabla} id=${row.id}:`, err.message);
            lastProcessedId[tabla] = row.id;
        }
    }
}

// ─── Inicializar lastProcessedId desde BD al arrancar ────────────────────────
// Para no reprocesar datos antiguos al reiniciar el servidor

async function inicializarLastProcessedIds() {
    const tablas = Object.keys(lastProcessedId);
    for (const tabla of tablas) {
        try {
            const result = await pool.query(`SELECT MAX(id) as max_id FROM ${tabla}`);
            lastProcessedId[tabla] = Number(result.rows[0].max_id ?? 0);
        } catch (err) {
            console.error(`[dbMetricMonitor] Error inicializando lastProcessedId para ${tabla}:`, err.message);
        }
    }
    console.log("[dbMetricMonitor] IDs iniciales:", lastProcessedId);
}

// ─── Monitor principal ────────────────────────────────────────────────────────

export async function iniciarDBMetricMonitor(intervalMs = 15000) {
    if (timer) {
        console.log("[dbMetricMonitor] Ya estaba iniciado");
        return timer;
    }

    console.log(`[dbMetricMonitor] Monitor iniciado cada ${intervalMs} ms`);

    await inicializarLastProcessedIds();

    const ejecutar = async () => {
        if (running) {
            console.log("[dbMetricMonitor] Ciclo anterior aún en ejecución, se omite esta vuelta");
            return;
        }

        running = true;

        try {
            await procesarTablaSimple("body_temperature_measurements", "temperatura");
            await procesarTablaSimple("glucose_measurements", "glucosa");
            await procesarPresion();
            await procesarTablaSimple("heart_rate_measurements", "pulsaciones");
            await procesarTablaSimple("bmi_measurements", "bmi");
            await procesarTablaSimple("spo2_measurements", "oxigeno");
            await procesarTablaSimple("respiratory_rate_measurements", "frecuencia_respiratoria");
        } catch (err) {
            console.error("[dbMetricMonitor] Error en ciclo:", err.message);
        } finally {
            running = false;
        }
    };

    ejecutar();
    timer = setInterval(ejecutar, intervalMs);
    return timer;
}

export function detenerDBMetricMonitor() {
    if (timer) {
        clearInterval(timer);
        timer = null;
        console.log("[dbMetricMonitor] Monitor detenido");
    }
}
