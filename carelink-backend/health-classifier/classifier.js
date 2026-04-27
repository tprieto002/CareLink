/**
 * Inputs:
 *   - actividad: "sedentario" | "moderado" | "activo"
 *   - edad:      number (años)
 *   - genero:    "hombre" | "mujer"
 *   - value:     number (the measurement)
 */

/**
 * Returns the age group key for lookup tables.
 * Groups: "18-39" | "40-64" | "65+"
 */
function ageGroup(edad) {
  if (edad >= 18 && edad <= 39) return "18-39";
  if (edad >= 40 && edad <= 64) return "40-64";
  if (edad >= 65) return "65+";
  throw new Error(`Edad fuera de rango soportado: ${edad}. Debe ser ≥ 18.`);
}

/**
 * Core range evaluator.
 * Ranges are defined as:  { leve: [min, max], moderado: [min, max] }
 * Anything outside both ranges is "critico".
 *
 * For "moderado" the upper boundary is exclusive-by-convention when the
 * document uses ≥ for "critico". We follow the exact numeric thresholds
 * from the document.
 */
function classify(value, leveRange, moderadoRange) {
  const [leveMin, leveMax] = leveRange;
  const [modMin, modMax] = moderadoRange;

  if (value >= leveMin && value <= leveMax) return "leve";
  if (value >= modMin && value <= modMax) return "moderado";
  return "critico";
}

/**
 * Builds a standardised response object.
 */
function result(nivel, descripcion, recomendacion) {
  const emojis = { leve: "✅", moderado: "⚠️", critico: "🚨" };
  return { nivel, emoji: emojis[nivel], descripcion, recomendacion };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. TEMPERATURA CORPORAL  (°C)
// ─────────────────────────────────────────────────────────────────────────────
const TEMPERATURA_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [36.0, 37.5], moderado: [37.6, 38.5] },
      mujer: { leve: [36.0, 37.5], moderado: [37.6, 38.5] },
    },
    "40-64": {
      hombre: { leve: [36.0, 37.4], moderado: [37.5, 38.3] },
      mujer: { leve: [36.0, 37.4], moderado: [37.5, 38.3] },
    },
    "65+": {
      hombre: { leve: [35.8, 37.3], moderado: [37.4, 38.0] },
      mujer: { leve: [35.8, 37.3], moderado: [37.4, 38.0] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [36.0, 37.5], moderado: [37.6, 38.7] },
      mujer: { leve: [36.0, 37.5], moderado: [37.6, 38.7] },
    },
    "40-64": {
      hombre: { leve: [36.0, 37.4], moderado: [37.5, 38.5] },
      mujer: { leve: [36.0, 37.4], moderado: [37.5, 38.5] },
    },
    "65+": {
      hombre: { leve: [35.8, 37.3], moderado: [37.4, 38.2] },
      mujer: { leve: [35.8, 37.3], moderado: [37.4, 38.2] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [36.0, 37.8], moderado: [37.9, 39.0] },
      mujer: { leve: [36.0, 37.8], moderado: [37.9, 39.0] },
    },
    "40-64": {
      hombre: { leve: [36.0, 37.6], moderado: [37.7, 38.8] },
      mujer: { leve: [36.0, 37.6], moderado: [37.7, 38.8] },
    },
    "65+": {
      hombre: { leve: [35.8, 37.4], moderado: [37.5, 38.5] },
      mujer: { leve: [35.8, 37.4], moderado: [37.5, 38.5] },
    },
  },
};

function clasificarTemperatura({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = TEMPERATURA_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "Temperatura normal",
    moderado: "Posible fiebre o sobrecarga térmica – requiere monitorización",
    critico: "Temperatura crítica (hipertermia >umbral o hipotermia <35°C) – evaluación médica urgente",
  };
  const recomendaciones = {
    leve: "Sin acción requerida. Mantener hidratación y condiciones normales.",
    moderado: "Reposo, hidratación y monitoreo continuo. Consultar médico si persiste.",
    critico: "Acudir a urgencias o llamar servicios médicos de inmediato.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. GLUCOSA EN SANGRE  (mg/dL, en ayunas)
// ─────────────────────────────────────────────────────────────────────────────
const GLUCOSA_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [70, 95], moderado: [96, 110] },
      mujer: { leve: [70, 95], moderado: [96, 110] },
    },
    "40-64": {
      hombre: { leve: [70, 100], moderado: [101, 125] },
      mujer: { leve: [70, 100], moderado: [101, 125] },
    },
    "65+": {
      hombre: { leve: [80, 110], moderado: [111, 130] },
      mujer: { leve: [80, 110], moderado: [111, 130] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [70, 100], moderado: [101, 115] },
      mujer: { leve: [70, 100], moderado: [101, 115] },
    },
    "40-64": {
      hombre: { leve: [70, 105], moderado: [106, 125] },
      mujer: { leve: [70, 105], moderado: [106, 125] },
    },
    "65+": {
      hombre: { leve: [80, 115], moderado: [116, 135] },
      mujer: { leve: [80, 115], moderado: [116, 135] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [70, 105], moderado: [106, 120] },
      mujer: { leve: [70, 105], moderado: [106, 120] },
    },
    "40-64": {
      hombre: { leve: [70, 110], moderado: [111, 130] },
      mujer: { leve: [70, 110], moderado: [111, 130] },
    },
    "65+": {
      hombre: { leve: [80, 120], moderado: [121, 140] },
      mujer: { leve: [80, 120], moderado: [121, 140] },
    },
  },
};

function clasificarGlucosa({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = GLUCOSA_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "Glucosa en rango normal",
    moderado: "Glucosa elevada – riesgo de prediabetes o alteración glucémica",
    critico: "Glucosa crítica (hiperglucemia ≥umbral o hipoglucemia <70 mg/dL) – evaluación médica urgente",
  };
  const recomendaciones = {
    leve: "Mantener dieta equilibrada y actividad física regular.",
    moderado: "Ajustar hábitos alimenticios, reducir carbohidratos refinados y consultar médico.",
    critico: "Buscar atención médica inmediata. En hipoglucemia, administrar glucosa rápida si es posible.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. PRESIÓN SANGUÍNEA SISTÓLICA  (mmHg)
// ─────────────────────────────────────────────────────────────────────────────
const PRESION_SISTOLICA_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [90, 120], moderado: [121, 139] },
      mujer: { leve: [90, 115], moderado: [116, 134] },
    },
    "40-64": {
      hombre: { leve: [90, 125], moderado: [126, 145] },
      mujer: { leve: [90, 120], moderado: [121, 140] },
    },
    "65+": {
      hombre: { leve: [100, 130], moderado: [131, 150] },
      mujer: { leve: [100, 130], moderado: [131, 150] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [90, 120], moderado: [121, 135] },
      mujer: { leve: [90, 115], moderado: [116, 130] },
    },
    "40-64": {
      hombre: { leve: [90, 125], moderado: [126, 140] },
      mujer: { leve: [90, 120], moderado: [121, 135] },
    },
    "65+": {
      hombre: { leve: [100, 130], moderado: [131, 145] },
      mujer: { leve: [100, 130], moderado: [131, 145] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [90, 125], moderado: [126, 138] },
      mujer: { leve: [90, 120], moderado: [121, 130] },
    },
    "40-64": {
      hombre: { leve: [90, 130], moderado: [131, 145] },
      mujer: { leve: [90, 125], moderado: [126, 140] },
    },
    "65+": {
      hombre: { leve: [100, 135], moderado: [136, 150] },
      mujer: { leve: [100, 135], moderado: [136, 150] },
    },
  },
};

function clasificarPresionSistolica({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = PRESION_SISTOLICA_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "Presión sistólica normal",
    moderado: "Prehipertensión o presión ligeramente elevada – requiere monitorización",
    critico: "Hipertensión severa o presión muy baja (<90 mmHg) – evaluación médica urgente",
  };
  const recomendaciones = {
    leve: "Mantener estilo de vida saludable y revisiones periódicas.",
    moderado: "Reducir consumo de sal, controlar estrés y consultar médico.",
    critico: "Acudir a urgencias. Evitar esfuerzo físico hasta evaluación médica.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. PRESIÓN SANGUÍNEA DIASTÓLICA  (mmHg)
// ─────────────────────────────────────────────────────────────────────────────
const PRESION_DIASTOLICA_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [60, 80], moderado: [81, 89] },
      mujer: { leve: [60, 78], moderado: [79, 87] },
    },
    "40-64": {
      hombre: { leve: [65, 85], moderado: [86, 94] },
      mujer: { leve: [65, 83], moderado: [84, 92] },
    },
    "65+": {
      hombre: { leve: [65, 85], moderado: [86, 95] },
      mujer: { leve: [65, 85], moderado: [86, 95] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [60, 80], moderado: [81, 88] },
      mujer: { leve: [60, 78], moderado: [79, 86] },
    },
    "40-64": {
      hombre: { leve: [65, 85], moderado: [86, 92] },
      mujer: { leve: [65, 83], moderado: [84, 90] },
    },
    "65+": {
      hombre: { leve: [65, 85], moderado: [86, 94] },
      mujer: { leve: [65, 85], moderado: [86, 94] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [60, 82], moderado: [83, 90] },
      mujer: { leve: [60, 80], moderado: [81, 88] },
    },
    "40-64": {
      hombre: { leve: [65, 88], moderado: [89, 95] },
      mujer: { leve: [65, 85], moderado: [86, 92] },
    },
    "65+": {
      hombre: { leve: [65, 88], moderado: [89, 96] },
      mujer: { leve: [65, 88], moderado: [89, 96] },
    },
  },
};

function clasificarPresionDiastolica({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = PRESION_DIASTOLICA_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "Presión diastólica normal",
    moderado: "Prehipertensión diastólica – vigilar evolución",
    critico: "Presión diastólica crítica (≥umbral o <60 mmHg) – evaluación médica urgente",
  };
  const recomendaciones = {
    leve: "Mantener hábitos saludables.",
    moderado: "Reducir estrés, sal y alcohol. Seguimiento médico recomendado.",
    critico: "Consulta o urgencias médicas de inmediato.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. PULSACIONES / FRECUENCIA CARDÍACA  (bpm, en reposo)
// ─────────────────────────────────────────────────────────────────────────────
const PULSACIONES_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [60, 80], moderado: [81, 90] },
      mujer: { leve: [65, 85], moderado: [86, 95] },
    },
    "40-64": {
      hombre: { leve: [65, 85], moderado: [86, 95] },
      mujer: { leve: [70, 90], moderado: [91, 100] },
    },
    "65+": {
      hombre: { leve: [70, 90], moderado: [91, 100] },
      mujer: { leve: [70, 92], moderado: [93, 105] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [55, 75], moderado: [76, 85] },
      mujer: { leve: [60, 78], moderado: [79, 88] },
    },
    "40-64": {
      hombre: { leve: [60, 78], moderado: [79, 88] },
      mujer: { leve: [65, 82], moderado: [83, 92] },
    },
    "65+": {
      hombre: { leve: [65, 85], moderado: [86, 95] },
      mujer: { leve: [65, 85], moderado: [86, 98] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [50, 65], moderado: [66, 75] },
      mujer: { leve: [55, 70], moderado: [71, 80] },
    },
    "40-64": {
      hombre: { leve: [55, 70], moderado: [71, 80] },
      mujer: { leve: [60, 75], moderado: [76, 85] },
    },
    "65+": {
      hombre: { leve: [60, 75], moderado: [76, 85] },
      mujer: { leve: [60, 75], moderado: [76, 88] },
    },
  },
};

function clasificarPulsaciones({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = PULSACIONES_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "Frecuencia cardíaca en reposo normal",
    moderado: "Frecuencia cardíaca elevada – posible fatiga, estrés o sedentarismo",
    critico: "Taquicardia o bradicardia severa – evaluación médica urgente",
  };
  const recomendaciones = {
    leve: "Mantener actividad física adecuada y descanso suficiente.",
    moderado: "Revisar niveles de estrés, sueño e hidratación. Consultar si persiste.",
    critico: "Consulta médica urgente. No realizar ejercicio intenso hasta evaluación.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. BMI – ÍNDICE DE MASA CORPORAL  (kg/m²)
// ─────────────────────────────────────────────────────────────────────────────
const BMI_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [18.5, 24.9], moderado: [25.0, 29.9] },
      mujer: { leve: [18.5, 24.9], moderado: [25.0, 29.9] },
    },
    "40-64": {
      hombre: { leve: [18.5, 24.9], moderado: [25.0, 29.9] },
      mujer: { leve: [18.5, 24.9], moderado: [25.0, 29.9] },
    },
    "65+": {
      hombre: { leve: [20.0, 26.9], moderado: [27.0, 29.9] },
      mujer: { leve: [20.0, 26.9], moderado: [27.0, 29.9] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [18.0, 24.9], moderado: [25.0, 27.9] },
      mujer: { leve: [18.0, 24.9], moderado: [25.0, 27.9] },
    },
    "40-64": {
      hombre: { leve: [18.0, 25.9], moderado: [26.0, 28.9] },
      mujer: { leve: [18.0, 25.9], moderado: [26.0, 28.9] },
    },
    "65+": {
      hombre: { leve: [20.0, 26.9], moderado: [27.0, 29.9] },
      mujer: { leve: [20.0, 26.9], moderado: [27.0, 29.9] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [18.0, 24.9], moderado: [25.0, 26.9] },
      mujer: { leve: [18.0, 24.9], moderado: [25.0, 26.9] },
    },
    "40-64": {
      hombre: { leve: [18.0, 25.9], moderado: [26.0, 27.9] },
      mujer: { leve: [18.0, 25.9], moderado: [26.0, 27.9] },
    },
    "65+": {
      hombre: { leve: [20.0, 26.9], moderado: [27.0, 29.9] },
      mujer: { leve: [20.0, 26.9], moderado: [27.0, 29.9] },
    },
  },
};

function clasificarBMI({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = BMI_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "IMC en rango óptimo/normal",
    moderado: "Sobrepeso leve – riesgo metabólico moderado",
    critico: "Obesidad (≥30) o bajo peso severo (<18/20) – riesgo para la salud",
  };
  const recomendaciones = {
    leve: "Mantener dieta equilibrada y ejercicio regular.",
    moderado: "Ajustar alimentación y aumentar actividad física. Consultar nutricionista.",
    critico: "Evaluación médica y nutricional necesaria. Puede requerir intervención especializada.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. NIVEL DE OXÍGENO EN SANGRE  (SpO2 %)
// ─────────────────────────────────────────────────────────────────────────────
// Note: for O2 a HIGHER value is better; thresholds are upper-bounded for
// "moderado" and "critico" is below those values.
// We re-use custom logic since the direction is inverted.

const OXIGENO_THRESHOLDS = {
  sedentario: {
    "18-39": {
      hombre: { leveMin: 95, modMin: 92 },  // leve: 95-100, mod: 92-94, crit: ≤91
      mujer: { leveMin: 95, modMin: 92 },
    },
    "40-64": {
      hombre: { leveMin: 94, modMin: 90 },  // leve: 94-100, mod: 90-93, crit: ≤89
      mujer: { leveMin: 94, modMin: 90 },
    },
    "65+": {
      hombre: { leveMin: 93, modMin: 88 },  // leve: 93-100, mod: 88-92, crit: ≤87
      mujer: { leveMin: 93, modMin: 88 },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leveMin: 95, modMin: 93 },  // leve: 95-100, mod: 93-94, crit: ≤92
      mujer: { leveMin: 95, modMin: 93 },
    },
    "40-64": {
      hombre: { leveMin: 94, modMin: 91 },  // leve: 94-100, mod: 91-93, crit: ≤90
      mujer: { leveMin: 94, modMin: 91 },
    },
    "65+": {
      hombre: { leveMin: 93, modMin: 89 },  // leve: 93-100, mod: 89-92, crit: ≤88
      mujer: { leveMin: 93, modMin: 89 },
    },
  },
  activo: {
    "18-39": {
      hombre: { leveMin: 96, modMin: 94 },  // leve: 96-100, mod: 94-95, crit: ≤93
      mujer: { leveMin: 96, modMin: 94 },
    },
    "40-64": {
      hombre: { leveMin: 95, modMin: 92 },  // leve: 95-100, mod: 92-94, crit: ≤91
      mujer: { leveMin: 95, modMin: 92 },
    },
    "65+": {
      hombre: { leveMin: 94, modMin: 90 },  // leve: 94-100, mod: 90-93, crit: ≤89
      mujer: { leveMin: 94, modMin: 90 },
    },
  },
};

function clasificarOxigeno({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const t = OXIGENO_THRESHOLDS[actividad][ag][genero];

  let nivel;
  if (value >= t.leveMin && value <= 100) nivel = "leve";
  else if (value >= t.modMin && value < t.leveMin) nivel = "moderado";
  else nivel = "critico";

  const descripciones = {
    leve: "Saturación de oxígeno en rango óptimo/normal",
    moderado: "Saturación levemente baja – monitorizar",
    critico: "Hipoxemia – saturación crítica, riesgo de hipoxia tisular",
  };
  const recomendaciones = {
    leve: "Sin acción requerida. Mantener actividad física adecuada.",
    moderado: "Descanso, evaluar causas (altitud, esfuerzo). Consultar si no mejora.",
    critico: "Oxigenoterapia y atención médica urgente. No demorar.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. FRECUENCIA RESPIRATORIA  (rpm, en reposo)
// ─────────────────────────────────────────────────────────────────────────────
const RESPIRATORIA_RANGES = {
  sedentario: {
    "18-39": {
      hombre: { leve: [12, 18], moderado: [19, 22] },
      mujer: { leve: [12, 20], moderado: [21, 24] },
    },
    "40-64": {
      hombre: { leve: [12, 20], moderado: [21, 24] },
      mujer: { leve: [12, 22], moderado: [23, 26] },
    },
    "65+": {
      hombre: { leve: [14, 22], moderado: [23, 26] },
      mujer: { leve: [14, 22], moderado: [23, 28] },
    },
  },
  moderado: {
    "18-39": {
      hombre: { leve: [10, 16], moderado: [17, 20] },
      mujer: { leve: [10, 18], moderado: [19, 22] },
    },
    "40-64": {
      hombre: { leve: [10, 18], moderado: [19, 22] },
      mujer: { leve: [12, 20], moderado: [21, 24] },
    },
    "65+": {
      hombre: { leve: [12, 20], moderado: [21, 24] },
      mujer: { leve: [12, 22], moderado: [23, 26] },
    },
  },
  activo: {
    "18-39": {
      hombre: { leve: [10, 14], moderado: [15, 18] },
      mujer: { leve: [10, 16], moderado: [17, 20] },
    },
    "40-64": {
      hombre: { leve: [10, 16], moderado: [17, 20] },
      mujer: { leve: [10, 18], moderado: [19, 22] },
    },
    "65+": {
      hombre: { leve: [12, 18], moderado: [19, 22] },
      mujer: { leve: [12, 20], moderado: [21, 24] },
    },
  },
};

function clasificarFrecuenciaRespiratoria({ actividad, edad, genero, value }) {
  const ag = ageGroup(edad);
  const r = RESPIRATORIA_RANGES[actividad][ag][genero];
  const nivel = classify(value, r.leve, r.moderado);

  const descripciones = {
    leve: "Frecuencia respiratoria normal",
    moderado: "Frecuencia respiratoria ligeramente elevada – vigilar",
    critico: "Taquipnea o bradipnea anómala – evaluación médica urgente",
  };
  const recomendaciones = {
    leve: "Sin acción requerida.",
    moderado: "Descanso, técnicas de respiración y monitoreo. Consultar si persiste.",
    critico: "Atención médica urgente. Puede indicar insuficiencia respiratoria.",
  };

  return result(nivel, descripciones[nivel], recomendaciones[nivel]);
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN CLASSIFIER  — entrada unificada
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Classifies a single health metric.
 *
 * @param {Object} params
 * @param {string} params.metrica        - One of: "temperatura" | "glucosa" |
 *                                        "presion_sistolica" | "presion_diastolica" |
 *                                        "pulsaciones" | "bmi" | "oxigeno" |
 *                                        "frecuencia_respiratoria"
 * @param {string} params.actividad      - "sedentario" | "moderado" | "activo"
 * @param {number} params.edad           - Age in years (≥ 18)
 * @param {string} params.genero         - "hombre" | "mujer"
 * @param {number} params.value          - Numeric measurement
 *
 * @returns {{ nivel: string, emoji: string, descripcion: string, recomendacion: string }}
 */
function clasificar(params) {
  const { metrica, actividad, edad, genero, value } = params;

  // Validate common inputs
  const actividades = ["sedentario", "moderado", "activo"];
  const generos = ["hombre", "mujer"];

  if (!actividades.includes(actividad))
    throw new Error(`actividad inválida: "${actividad}". Use: ${actividades.join(", ")}`);
  if (!generos.includes(genero))
    throw new Error(`genero inválido: "${genero}". Use: ${generos.join(", ")}`);
  if (typeof value !== "number" || isNaN(value))
    throw new Error("value debe ser un número.");

  const map = {
    temperatura: clasificarTemperatura,
    glucosa: clasificarGlucosa,
    presion_sistolica: clasificarPresionSistolica,
    presion_diastolica: clasificarPresionDiastolica,
    pulsaciones: clasificarPulsaciones,
    bmi: clasificarBMI,
    oxigeno: clasificarOxigeno,
    frecuencia_respiratoria: clasificarFrecuenciaRespiratoria,
  };

  if (!map[metrica])
    throw new Error(`metrica inválida: "${metrica}". Opciones: ${Object.keys(map).join(", ")}`);

  return map[metrica]({ actividad, edad, genero, value });
}

/**
 * Classifies multiple metrics at once.
 *
 * @param {Object} perfil - { actividad, edad, genero }
 * @param {Object} mediciones - e.g. { temperatura: 37.2, glucosa: 98, ... }
 * @returns {Object} - Same keys as mediciones, each mapped to a classification result
 */
function clasificarPerfil(perfil, mediciones) {
  const resultados = {};
  for (const [metrica, value] of Object.entries(mediciones)) {
    try {
      resultados[metrica] = clasificar({ ...perfil, metrica, value });
    } catch (err) {
      resultados[metrica] = { error: err.message };
    }
  }
  return resultados;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────
/*module.exports = {
  clasificar,
  clasificarPerfil,
  // Individual classifiers (optional direct access)
  clasificarTemperatura,
  clasificarGlucosa,
  clasificarPresionSistolica,
  clasificarPresionDiastolica,
  clasificarPulsaciones,
  clasificarBMI,
  clasificarOxigeno,
  clasificarFrecuenciaRespiratoria,
};*/

export {
  clasificar,
  clasificarPerfil,
  clasificarTemperatura,
  clasificarGlucosa,
  clasificarPresionSistolica,
  clasificarPresionDiastolica,
  clasificarPulsaciones,
  clasificarBMI,
  clasificarOxigeno,
  clasificarFrecuenciaRespiratoria,
};