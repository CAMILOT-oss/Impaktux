"use strict";
// Agente estratega Impaktux · Fase 1: brief -> investigación (opcional) -> plan + prompts.
// Fase pendiente: enviar prompt_video a HeyGen (ver AGENTE_ESTADO.md).
const fs = require("fs"),
  path = require("path");
const SKILL = fs.readFileSync(
  path.join(__dirname, "skill_marketing.txt"),
  "utf8",
);
const E = process.env,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const API = () => E.GEMINI_BASE || "https://generativelanguage.googleapis.com";
const log = (...x) => console.log("[agente]", ...x);
const TIMEOUT = () => +E.GEMINI_TIMEOUT_MS || 60000; // por intento; si se pasa, prueba el siguiente modelo
let cache = null; // modelos disponibles para esta clave (Google retira modelos con frecuencia)
async function modelos() {
  if (!cache)
    try {
      const r = await fetch(API() + "/v1beta/models?pageSize=200", {
        headers: { "x-goog-api-key": E.GEMINI_API_KEY },
        signal: AbortSignal.timeout(15000),
      });
      const j = await r.json();
      if (!r.ok)
        log(
          `No pude listar modelos (${r.status}): ${(j.error?.message || "").slice(0, 160)}`,
        );
      const v = (n) =>
        parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
      cache = (j.models || [])
        .filter((m) =>
          (m.supportedGenerationMethods || []).includes("generateContent"),
        )
        .map((m) => m.name.replace("models/", ""))
        .filter(
          (n) =>
            /flash/.test(n) &&
            !/tts|image|live|audio|embed|omni|veo|exp|robotics|computer/.test(
              n,
            ),
        )
        .sort((a, b) => v(b) - v(a) || /lite/.test(a) - /lite/.test(b));
      if (r.ok)
        log(
          "Modelos Flash disponibles:",
          cache.slice(0, 5).join(", ") || "(ninguno)",
        );
      else cache = null;
    } catch (e) {
      log("Error al listar modelos:", e.message);
      cache = null;
    }
  return [...new Set([E.GEMINI_MODEL, ...(cache || [])].filter(Boolean))].slice(
    0,
    5,
  );
}

async function gemini(body) {
  const lista = await modelos();
  let ultimo = "No hay modelos Flash disponibles para tu clave.";
  for (const m of lista)
    for (let i = 0; i < 3; i++) {
      const t0 = Date.now();
      log(`Probando ${m} (intento ${i + 1})…`);
      let r;
      try {
        r = await fetch(`${API()}/v1beta/models/${m}:generateContent`, {
          method: "POST",
          signal: AbortSignal.timeout(TIMEOUT()),
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": E.GEMINI_API_KEY,
          },
          body: JSON.stringify(body),
        });
      } catch (e) {
        ultimo = `${m}: ${e.name === "TimeoutError" ? "sin respuesta en " + TIMEOUT() / 1000 + " s" : e.message}`;
        log("✗", ultimo);
        break;
      }
      const seg = ((Date.now() - t0) / 1000).toFixed(1);
      if (r.ok) {
        const j = await r.json();
        log(`✓ ${m} respondió en ${seg} s`);
        return (j.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || "")
          .join("");
      }
      const msg = (await r.json().catch(() => ({}))).error?.message || "";
      ultimo = `Gemini ${r.status} (${m}): ${msg.slice(0, 160)}`;
      log("✗", ultimo, `(${seg} s)`);
      if (r.status === 503) {
        await sleep(2000 * (i + 1));
        continue;
      } // sobrecarga: reintenta
      if ([404, 429, 403].includes(r.status)) break; // modelo retirado o sin cupo: prueba el siguiente
      throw new Error(ultimo);
    }
  throw new Error(ultimo);
}

function cleanBrief(b = {}) {
  const s = (v, n = 600) =>
    String(v ?? "")
      .trim()
      .slice(0, n);
  const brief = {
    nombre: s(b.nombre, 80),
    sector: s(b.sector, 80),
    descripcion: s(b.descripcion),
    publico: s(b.publico, 300),
    ciudad: s(b.ciudad, 80),
    tono: s(b.tono, 80) || "cercano",
    presupuesto: s(b.presupuesto, 80),
    mascota: b.mascota === "animal" ? "animal" : "persona",
    animal: s(b.animal, 60),
    rostro: ["dueno", "equipo", "generado"].includes(b.rostro)
      ? b.rostro
      : "generado",
  };
  if (!brief.nombre || !brief.sector || !brief.descripcion)
    throw Object.assign(new Error("Faltan nombre, sector o descripción."), {
      status: 400,
    });
  return brief;
}

function demo(b) {
  // Modo demostración (sin GEMINI_API_KEY): permite probar toda la interfaz.
  const an = b.mascota === "animal",
    animal = b.animal || "zorro";
  const quien = an
    ? `un ${animal} animado, mascota de ${b.nombre}`
    : "una persona ficticia de 28 años, cercana y segura";
  return {
    diagnostico: `[DEMO] ${b.nombre} (${b.sector}) necesita visibilidad y confianza en ${b.ciudad || "su ciudad"}. Activa GEMINI_API_KEY para un análisis real.`,
    opciones: [
      {
        canal: "Instagram",
        formato: "Reel con influencer virtual",
        puntaje: 9,
        por_que: "Alcance orgánico alto y costo bajo.",
      },
      {
        canal: "Instagram",
        formato: "Carrusel educativo",
        puntaje: 7,
        por_que: "Genera guardados y autoridad.",
      },
      {
        canal: "Meta Ads",
        formato: "Anuncio de video 9:16",
        puntaje: 7,
        por_que: "Escala lo que ya funciona.",
      },
      {
        canal: "Instagram",
        formato: "Historias con encuesta",
        puntaje: 6,
        por_que: "Conversación diaria con la comunidad.",
      },
    ],
    recomendada: "Reel con influencer virtual",
    personaje: {
      tipo: "persona",
      nombre_sugerido: an
        ? `${animal[0].toUpperCase() + animal.slice(1)} ${b.nombre}`
        : "Sofi",
      descripcion: quien,
      razon: an
        ? "El negocio pidió un animal representativo."
        : "Una persona genera cercanía.",
    },
    prompt_influencer: `Retrato vertical 9:16 de ${quien}, estilo fotográfico editorial, luz cálida suave, fondo de ${b.sector}, paleta de la marca ${b.nombre}, expresión amable, consistente para serie de Reels.`,
    prompt_video: `Video 9:16, 30 s. ${quien} habla a cámara con tono ${b.tono}. Guion: ver campo guion.`,
    guion: `¿Sabías que ${b.nombre} puede cambiar cómo conectas con tu cliente? Te cuento en 30 segundos... Escríbenos hoy.`,
    caption: `Conoce ${b.nombre}. Escríbenos y empecemos.`,
    hashtags: [
      "#" + b.nombre.replace(/\W/g, ""),
      "#emprendimiento",
      "#colombia",
    ],
    heygen: {
      formato: "9:16",
      duracion_seg: 30,
      avatar_fuente: an ? "mascota" : b.rostro,
      notas: "Modo demo.",
    },
  };
}

async function generarPlan(input) {
  const brief = cleanBrief(input);
  let plan,
    modo = "demo";
  if (E.GEMINI_API_KEY) {
    let investigacion = "";
    if (E.USE_SEARCH === "true")
      // Paso 1: investigación con Google Search (tendencias y competencia)
      investigacion = await gemini({
        tools: [{ google_search: {} }],
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Investiga brevemente en la web: tendencias de Instagram y competidores para "${brief.sector}" en ${brief.ciudad || "Colombia"}. Resume en 8 viñetas.`,
              },
            ],
          },
        ],
      });
    // Paso 2: plan estructurado (JSON)
    const txt = await gemini({
      systemInstruction: { parts: [{ text: SKILL }] },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `BRIEF:\n${JSON.stringify(brief)}\n\nINVESTIGACIÓN:\n${investigacion || "No disponible."}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.8,
      },
    });
    plan = JSON.parse(txt.replace(/^```json|```$/g, "").trim());
    modo = "gemini";
  } else plan = demo(brief);
  // Regla de negocio (forzada en código, no solo en el prompt): animal solo si el cliente lo pide; si no, persona.
  plan.personaje = {
    ...(plan.personaje || {}),
    tipo: brief.mascota === "animal" ? "animal" : "persona",
  };
  plan.meta = { creado: new Date().toISOString(), modo, brief };
  return plan;
}
module.exports = { generarPlan };
