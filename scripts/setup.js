// Crea o ACTUALIZA el .env: usuario y contraseña del admin (hash scrypt) y claves.
// Conserva las demás variables que ya tengas (GEMINI_API_KEY, HEYGEN_API_KEY, ...).  Uso: node scripts/setup.js
const rl = require("readline").createInterface({
  input: process.stdin,
  output: process.stdout,
});
const lines = rl[Symbol.asyncIterator]();
const crypto = require("crypto"),
  fs = require("fs"),
  path = require("path");
const q = async (t) => {
  process.stdout.write(t);
  const l = await lines.next();
  return l.done ? "" : l.value;
};
const f = path.join(__dirname, "..", ".env");
(async () => {
  const env = {};
  try {
    for (const l of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = l.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/);
      if (m) env[m[1]] = m[2].trim();
    }
  } catch {}
  const nuevo = !env.ADMIN_PASSWORD_HASH;
  const user =
    (await q(`Usuario admin [${env.ADMIN_USER || "admin"}]: `)).trim() ||
    env.ADMIN_USER ||
    "admin";
  const pw = await q(
    nuevo
      ? "Contraseña (mínimo 10 caracteres): "
      : "Contraseña NUEVA (Enter = conservar la actual): ",
  );
  if (pw && pw.length < 10) {
    console.log("Muy corta. No se guardó nada.");
    process.exit(1);
  }
  if (nuevo && !pw) {
    console.log("Debes escribir una contraseña.");
    process.exit(1);
  }
  const gk = (
    await q(
      `GEMINI_API_KEY (Enter = ${env.GEMINI_API_KEY ? "conservar la actual" : "modo demo"}): `,
    )
  ).trim();
  rl.close();
  if (pw) {
    const salt = crypto.randomBytes(16);
    env.ADMIN_PASSWORD_HASH = `scrypt$${salt.toString("hex")}$${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
  }
  env.ADMIN_USER = user;
  if (gk) env.GEMINI_API_KEY = gk;
  env.SESSION_SECRET = crypto.randomBytes(32).toString("hex"); // nuevo: cierra las sesiones abiertas
  const base = {
    PORT: "3000",
    GEMINI_API_KEY: "",
    GEMINI_MODEL: "",
    USE_SEARCH: "false",
    HEYGEN_API_KEY: "",
  };
  const out = { ...base, ...env };
  fs.writeFileSync(
    f,
    Object.entries(out)
      .map(([k, v]) => `${k}=${v}`)
      .join("\n") + "\n",
  );
  console.log(
    "Listo: .env actualizado. Reinicia el servidor (Ctrl+C y node server.js).",
  );
})();
