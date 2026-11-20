// Prueba tu clave de Gemini y muestra qué modelo responde y en cuánto tiempo.  Uso: node scripts/probar-gemini.js
const fs = require("fs"),
  path = require("path");
try {
  for (const l of fs
    .readFileSync(path.join(__dirname, "..", ".env"), "utf8")
    .split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) process.env[m[1]] = m[2];
  }
} catch {
  console.log("No encuentro el .env (corre primero node scripts/setup.js)");
  process.exit(1);
}
const E = process.env,
  API = E.GEMINI_BASE || "https://generativelanguage.googleapis.com";
(async () => {
  if (!E.GEMINI_API_KEY)
    return console.log("✗ GEMINI_API_KEY está vacía en el .env (modo demo).");
  console.log(
    `Clave: ${E.GEMINI_API_KEY.slice(0, 4)}… (${E.GEMINI_API_KEY.length} caracteres)`,
  );
  let nombres = [];
  try {
    const r = await fetch(API + "/v1beta/models?pageSize=200", {
        headers: { "x-goog-api-key": E.GEMINI_API_KEY },
        signal: AbortSignal.timeout(15000),
      }),
      j = await r.json();
    if (!r.ok)
      return console.log(
        `✗ Google rechazó la clave (${r.status}): ${j.error?.message || ""}`,
      );
    nombres = (j.models || [])
      .filter((m) =>
        (m.supportedGenerationMethods || []).includes("generateContent"),
      )
      .map((m) => m.name.replace("models/", ""))
      .filter(
        (n) =>
          /flash/.test(n) && !/tts|image|live|audio|embed|omni|veo|exp/.test(n),
      );
    console.log(
      "✓ La clave es válida. Modelos Flash:",
      nombres.join(", ") || "(ninguno)",
    );
  } catch (e) {
    return console.log(
      "✗ No se pudo conectar con Google:",
      e.message,
      "\n  Revisa internet, VPN, antivirus o firewall.",
    );
  }
  for (const m of [E.GEMINI_MODEL, ...nombres].filter(Boolean).slice(0, 4)) {
    const t0 = Date.now();
    try {
      const r = await fetch(`${API}/v1beta/models/${m}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(60000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": E.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: "Responde solo con la palabra OK" }],
            },
          ],
        }),
      });
      const j = await r.json(),
        seg = ((Date.now() - t0) / 1000).toFixed(1);
      if (r.ok)
        return console.log(
          `✓ ${m} respondió "${(j.candidates?.[0]?.content?.parts?.[0]?.text || "").trim()}" en ${seg} s. Este modelo sirve.`,
        );
      console.log(
        `✗ ${m}: ${r.status} ${(j.error?.message || "").slice(0, 140)} (${seg} s)`,
      );
    } catch (e) {
      console.log(
        `✗ ${m}: ${e.name === "TimeoutError" ? "sin respuesta en 60 s" : e.message}`,
      );
    }
  }
  console.log("Ningún modelo respondió. Copia estas líneas y envíamelas.");
})();
