import webpush from "web-push";
import { pool } from "../db.js";
import { clasificar } from "../health-classifier/classifier.js";

const lastNotifiedLevel = {};

function debeNotificar(pacienteId, metrica, nivelActual) {
    const ultimoNivel = lastNotifiedLevel[pacienteId]?.[metrica];
    if (!ultimoNivel) return true;
    return ultimoNivel !== nivelActual;
}

function actualizarCache(pacienteId, metrica, nivel) {
    if (!lastNotifiedLevel[pacienteId]) lastNotifiedLevel[pacienteId] = {};
    lastNotifiedLevel[pacienteId][metrica] = nivel;
}

// IMPORTANTE: las claves deben coincidir exactamente con los nombres de métrica
// que usa el clasificador: presion_sistolica, presion_diastolica, frecuencia_respiratoria
const NOTIF_TEXTS = {
    temperatura: {
        moderado: {
            title: "🌡️ Tienes un poco de fiebre",
            body: "Bebe agua fresca cada 30 minutos, descansa en cama y abrígate si tienes frío. Puedes mojarte la frente con un paño húmedo y fresco.",
        },
        critico: {
            title: "⚠️ Fiebre muy alta",
            body: "Túmbate, quítate ropa de abrigo y aplica paños frescos en frente, cuello y muñecas. Bebe agua poco a poco. Avisa a alguien de confianza.",
        },
    },
    glucosa: {
        moderado: {
            title: "🍬 El azúcar en sangre está algo alto",
            body: "Bebe un vaso de agua, evita dulces y pan blanco por ahora. Da un paseo suave de 10 minutos si te encuentras bien. Anótalo para comentarlo con tu médico.",
        },
        critico: {
            title: "⚠️ El azúcar está muy alto",
            body: "Bebe agua abundante, evita cualquier alimento dulce y siéntate. No hagas esfuerzos. Avisa a alguien de confianza y quédate acompañado/a.",
        },
    },
    presion_sistolica: {
        moderado: {
            title: "💓 La presión arterial está algo alta",
            body: "Siéntate tranquilo/a y descansa 10 minutos. Evita el café, el tabaco y los esfuerzos. Respira despacio: toma aire 4 segundos, suéltalo 6 segundos.",
        },
        critico: {
            title: "⚠️ La presión arterial está muy alta",
            body: "Siéntate o túmbate, no hagas ningún esfuerzo. Respira despacio y con calma. Afloja ropa ajustada y quédate quieto/a. Avisa a alguien cercano.",
        },
    },
    presion_diastolica: {
        moderado: {
            title: "💓 La presión arterial está algo alta",
            body: "Descansa en un lugar tranquilo y silencioso. Bebe agua, evita el estrés y respira con calma. Anótalo para comentarlo con tu médico.",
        },
        critico: {
            title: "⚠️ La presión arterial está muy alta",
            body: "Túmbate con la cabeza ligeramente elevada. No hagas esfuerzos ni te levantes de golpe. Respira despacio y avisa a alguien de confianza.",
        },
    },
    pulsaciones: {
        moderado: {
            title: "❤️ El corazón late más rápido de lo normal",
            body: "Siéntate, cierra los ojos y respira despacio. Evita el café, el té y las prisas. Bebe agua fresca. Si tienes mareos, apóyate en algo seguro.",
        },
        critico: {
            title: "⚠️ El corazón late muy rápido o muy lento",
            body: "Siéntate o túmbate inmediatamente. No hagas ningún esfuerzo. Respira muy despacio y con calma. Avisa a alguien cercano para que esté contigo.",
        },
    },
    bmi: {
        moderado: {
            title: "⚖️ Tu peso merece atención",
            body: "Intenta caminar 20 minutos cada día. Come más verduras, frutas y legumbres, y reduce los fritos y dulces. Pequeños cambios hacen una gran diferencia.",
        },
        critico: {
            title: "⚖️ Tu peso está afectando tu salud",
            body: "Empieza con paseos cortos cada día aunque sean 10 minutos. Reduce las porciones grandes y evita comer entre horas. Cada pequeño paso cuenta.",
        },
    },
    oxigeno: {
        moderado: {
            title: "🫁 El oxígeno en sangre está algo bajo",
            body: "Siéntate erguido/a y abre una ventana para ventilar. Respira despacio y profundo llenando bien los pulmones. Evita esfuerzos hasta que mejore.",
        },
        critico: {
            title: "⚠️ El oxígeno en sangre está muy bajo",
            body: "Siéntate muy erguido/a o ponte de pie apoyado/a. Abre ventanas, respira profundo y despacio. No hagas esfuerzos y avisa a alguien de confianza.",
        },
    },
    frecuencia_respiratoria: {
        moderado: {
            title: "🌬️ Estás respirando más rápido de lo normal",
            body: "Para lo que estés haciendo y siéntate. Respira despacio: 4 segundos tomando aire por la nariz, 6 segundos soltándolo por la boca. Repítelo 5 veces.",
        },
        critico: {
            title: "⚠️ Tienes dificultad para respirar",
            body: "Siéntate erguido/a, inclínate ligeramente hacia delante y apoya los brazos en las rodillas. Respira despacio. Afloja ropa ajustada. Avisa a alguien cercano.",
        },
    },
};

function buildPayload(metrica, nivel, clasificacion, pacienteId) {
    const texts = NOTIF_TEXTS[metrica]?.[nivel] ?? {
        title: nivel === "critico" ? "Alerta de salud" : "Aviso de salud",
        body: clasificacion.descripcion,
    };

    return JSON.stringify({
        title: texts.title,
        body: texts.body,
        icon: "/icon-192.png",
        badge: "/badge-72.png",
        url: "/settings",
        tag: `health-${pacienteId}-${metrica}`,
        requireInteraction: nivel === "critico",
        data: {
            pacienteId,
            metrica,
            nivel,
            descripcion: clasificacion.descripcion,
            recomendacion: clasificacion.recomendacion,
            url: "/settings",
        },
        timestamp: Date.now(),
    });
}

async function enviarPushAUsuario(userId, payload) {
    const result = await pool.query(
        `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1`,
        [userId]
    );

    const subscriptions = result.rows;

    if (!subscriptions.length) {
        console.warn(`[healthMonitor] No hay suscripciones push para userId=${userId}`);
        return { sent: 0, failed: 0, removed: 0 };
    }

    let sent = 0;
    let failed = 0;
    let removed = 0;

    await Promise.allSettled(
        subscriptions.map(async (sub) => {
            try {
                await webpush.sendNotification(
                    {
                        endpoint: sub.endpoint,
                        keys: {
                            p256dh: sub.p256dh,
                            auth: sub.auth,
                        },
                    },
                    payload
                );
                sent++;
            } catch (err) {
                failed++;
                console.error("[healthMonitor] Push error:", err.statusCode, err.message);

                if (err.statusCode === 404 || err.statusCode === 410) {
                    removed++;
                    await pool.query(
                        `DELETE FROM push_subscriptions WHERE endpoint = $1`,
                        [sub.endpoint]
                    );
                    console.log(`[healthMonitor] Suscripción expirada eliminada: ${sub.endpoint}`);
                }
            }
        })
    );

    return { sent, failed, removed };
}

export async function evaluarYNotificar(pacienteId, medicion) {
    const { metrica, actividad, edad, genero, value } = medicion;

    let clasificacion;
    try {
        clasificacion = clasificar({
            metrica,
            actividad,
            edad,
            genero,
            value,
        });
    } catch (err) {
        console.error("[healthMonitor] Error al clasificar:", err.message);
        return { clasificacion: null, notificado: false, error: err.message };
    }

    const { nivel } = clasificacion;

    // No notificar si el valor está en rango normal
    if (nivel === "leve") {
        actualizarCache(pacienteId, metrica, nivel);
        return { clasificacion, notificado: false, motivo: "nivel_normal" };
    }

    if (!debeNotificar(pacienteId, metrica, nivel)) {
        console.log(`[healthMonitor] Paciente ${pacienteId} | ${metrica}: nivel "${nivel}" repetido, notificación omitida`);
        return { clasificacion, notificado: false, motivo: "nivel_repetido" };
    }

    const payload = buildPayload(metrica, nivel, clasificacion, pacienteId);
    const pushResult = await enviarPushAUsuario(Number(pacienteId), payload);

    if (pushResult.sent > 0) {
        actualizarCache(pacienteId, metrica, nivel);
    }

    console.log(
        `[healthMonitor] Paciente ${pacienteId} | ${metrica}: ${nivel} | Push:`,
        pushResult
    );

    return {
        clasificacion,
        notificado: pushResult.sent > 0,
        pushResult,
    };
}

export async function evaluarPerfilYNotificar(pacienteId, perfil, mediciones) {
    const resultados = {};

    for (const [metrica, value] of Object.entries(mediciones)) {
        resultados[metrica] = await evaluarYNotificar(Number(pacienteId), {
            ...perfil,
            metrica,
            value: Number(value),
        });
    }

    return resultados;
}

export function resetearCachePaciente(pacienteId) {
    delete lastNotifiedLevel[pacienteId];
}