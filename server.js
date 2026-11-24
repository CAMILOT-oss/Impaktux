"use strict";
// Servidor sin dependencias: sitio multipágina + login admin + API del agente. Uso: node server.js
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;

// Cargar variables desde .env
try {
  for (const l of fs
    .readFileSync(path.join(ROOT, ".env"), "utf8")
    .split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {}

const E = process.env;
const PORT = +E.PORT || 3000;
const SECRET = E.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

if (!E.SESSION_SECRET) {
  console.warn(
    "⚠ Sin SESSION_SECRET: las sesiones se cierran al reiniciar. Corre: node scripts/setup.js",
  );
}
if (!E.ADMIN_PASSWORD_HASH) {
  console.warn(
    "⚠ Sin ADMIN_PASSWORD_HASH: nadie podrá entrar. Corre: node scripts/setup.js",
  );
}

const { generarPlan } = require("./agent/agent");
const PLANS = path.join(ROOT, "data", "plans");
fs.mkdirSync(PLANS, { recursive: true });

// Funciones de seguridad y sesión
const h = (s) => crypto.createHash("sha256").update(s).digest();
const same = (a, b) => crypto.timingSafeEqual(h(a), h(b));

function checkPass(pw) {
  const [t, salt, hex] = (E.ADMIN_PASSWORD_HASH || "").split("$");
  if (t !== "scrypt" || !hex) return false;
  const d = crypto.scryptSync(pw, Buffer.from(salt, "hex"), 64);
  const hb = Buffer.from(hex, "hex");
  return d.length === hb.length && crypto.timingSafeEqual(d, hb);
}

const sign = (p) =>
  p + "." + crypto.createHmac("sha256", SECRET).update(p).digest("base64url");

function session(req) {
  const c = (req.headers.cookie || "")
    .split(/;\s*/)
    .find((x) => x.startsWith("sid="));
  if (!c) return null;
  const v = decodeURIComponent(c.slice(4));
  const i = v.lastIndexOf(".");
  if (i < 0) return null;
  const p = v.slice(0, i);
  if (!same(sign(p), v)) return null;
  try {
    const s = JSON.parse(Buffer.from(p, "base64url"));
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

const cookie = (v, age) =>
  `sid=${encodeURIComponent(v)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;

// Límite de intentos de login por IP (máx 5 en 15 minutos)
const tries = new Map();
function limited(ip) {
  const t = (tries.get(ip) || []).filter((x) => Date.now() - x < 15 * 60e3);
  tries.set(ip, t);
  return t.length >= 5;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

// Lista blanca de archivos públicos (incluye todas las páginas independientes y scripts/scripts.js)
const PUBLIC =
  /^\/((index|servicios|portafolio|nosotros|contacto)\.html|styles\.css|scripts\/scripts\.js|assets\/[\w./-]+|admin\/login\.html|admin\/admin\.css)?$/;

const json = (res, code, o, hd = {}) => {
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...hd,
  });
  res.end(JSON.stringify(o));
};

const body = (req) =>
  new Promise((ok, no) => {
    let d = "";
    req.on("data", (c) => {
      d += c;
      if (d.length > 1e5) {
        no(Object.assign(new Error("Muy grande"), { status: 413 }));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        ok(JSON.parse(d || "{}"));
      } catch {
        no(Object.assign(new Error("JSON inválido"), { status: 400 }));
      }
    });
  });

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    let p = decodeURIComponent(url.pathname);
    const me = session(req);

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");

    try {
      // RUTAS API
      if (p.startsWith("/api/")) {
        if (
          req.method === "POST" &&
          !(req.headers["content-type"] || "").includes("application/json")
        ) {
          return json(res, 415, { error: "Content-Type inválido" });
        }

        if (p === "/api/login" && req.method === "POST") {
          const ip = req.socket.remoteAddress;
          if (limited(ip)) {
            return json(res, 429, {
              error: "Demasiados intentos. Espera 15 minutos.",
            });
          }
          const b = await body(req);
          const ok =
            same(String(b.user || ""), E.ADMIN_USER || "admin") &
            checkPass(String(b.password || ""));
          if (!ok) {
            tries.get(ip).push(Date.now());
            return json(res, 401, {
              error: "Usuario o contraseña incorrectos.",
            });
          }
          const tok = sign(
            Buffer.from(
              JSON.stringify({
                u: E.ADMIN_USER || "admin",
                exp: Date.now() + 8 * 3600e3,
              }),
            ).toString("base64url"),
          );
          return json(
            res,
            200,
            { ok: true },
            { "Set-Cookie": cookie(tok, 8 * 3600) },
          );
        }

        if (p === "/api/logout" && req.method === "POST") {
          return json(res, 200, { ok: true }, { "Set-Cookie": cookie("", 0) });
        }

        if (!me) {
          return json(res, 401, { error: "No autorizado" });
        }

        if (p === "/api/me") {
          return json(res, 200, {
            user: me.u,
            modo: E.GEMINI_API_KEY ? "gemini" : "demo",
          });
        }

        if (p === "/api/agent/plan" && req.method === "POST") {
          const plan = await generarPlan(await body(req));
          const id =
            Date.now() +
            "-" +
            plan.meta.brief.nombre
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .slice(0, 30);
          fs.writeFileSync(
            path.join(PLANS, id + ".json"),
            JSON.stringify(plan, null, 2),
          );
          return json(res, 200, { id, plan });
        }

        if (p === "/api/agent/history") {
          const history = fs
            .readdirSync(PLANS)
            .filter((f) => f.endsWith(".json"))
            .sort()
            .reverse()
            .slice(0, 30)
            .map((f) => {
              const m = JSON.parse(fs.readFileSync(path.join(PLANS, f))).meta;
              return {
                id: f.slice(0, -5),
                nombre: m.brief.nombre,
                modo: m.modo,
                creado: m.creado,
              };
            });
          return json(res, 200, history);
        }

        const g = p.match(/^\/api\/agent\/plan\/([\w-]+)$/);
        if (g) {
          try {
            return json(res, 200, {
              id: g[1],
              plan: JSON.parse(
                fs.readFileSync(path.join(PLANS, g[1] + ".json")),
              ),
            });
          } catch {
            return json(res, 404, { error: "No existe" });
          }
        }

        return json(res, 404, { error: "No encontrado" });
      }

      // RUTAS ADMIN PROTEGIDAS
      if (p === "/admin" || p === "/admin/") {
        res.writeHead(302, {
          Location: me ? "/admin/panel.html" : "/admin/login.html",
        });
        return res.end();
      }

      const isAdminPage = p.startsWith("/admin/") && !PUBLIC.test(p);
      if (isAdminPage && !me) {
        res.writeHead(302, { Location: "/admin/login.html" });
        return res.end();
      }

      // ARCHIVOS ESTÁTICOS PÚBLICOS
      if (p === "/") p = "/index.html";

      if (
        !(
          PUBLIC.test(p) ||
          (isAdminPage && /^\/admin\/[\w.-]+\.(html|js|css)$/.test(p))
        )
      ) {
        res.writeHead(404);
        return res.end("No encontrado");
      }

      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) {
        res.writeHead(404);
        return res.end("No encontrado");
      }

      res.writeHead(200, {
        "Content-Type": MIME[path.extname(f)] || "application/octet-stream",
        "Cache-Control": isAdminPage ? "no-store" : "no-cache",
      });
      fs.createReadStream(f).pipe(res);
    } catch (e) {
      json(res, e.status || 500, { error: e.message || "Error interno" });
    }
  })
  .listen(PORT, () =>
    console.log(
      `✅ Sitio: http://localhost:${PORT}   Admin: http://localhost:${PORT}/admin`,
    ),
  );
