"use strict";
// Servidor sin dependencias: sitio multipágina + login admin + API del agente. Uso: node server.js
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const zlib = require("zlib");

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

// Contenido editable del sitio (servicios, planes y portafolio)
const SITE_FILE = path.join(ROOT, "data", "site.json");
const VERSIONS_FILE = path.join(ROOT, "data", "versions.json");

function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJSON(file, data) {
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
const str = (v, max) =>
  String(v == null ? "" : v)
    .trim()
    .slice(0, max);
const lines = (v, max = 30) =>
  (Array.isArray(v) ? v : [])
    .map((x) => str(x, 300))
    .filter(Boolean)
    .slice(0, max);
const cleanId = (v, prefix, i) =>
  /^[\w-]{1,40}$/.test(String(v || ""))
    ? String(v)
    : prefix + Date.now().toString(36) + i;

// Valida y limpia el contenido que llega desde el panel
function cleanSite(input) {
  const s = input && typeof input === "object" ? input : {};
  const list = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);

  const servicios = list(s.servicios, 12).map((x, i) => {
    const title = str(x.title, 80);
    if (!title) throw bad(`El servicio #${i + 1} necesita un nombre.`);
    return {
      id: cleanId(x.id, "s", i),
      title,
      eyebrow: str(x.eyebrow, 80),
      description: str(x.description, 1200),
      deliverables: lines(x.deliverables),
      kpiValue: str(x.kpiValue, 20),
      kpiLabel: str(x.kpiLabel, 120),
    };
  });

  const planes = list(s.planes, 12).map((x, i) => {
    const name = str(x.name, 60);
    if (!name) throw bad(`El plan #${i + 1} necesita un nombre.`);
    return {
      id: cleanId(x.id, "p", i),
      name,
      badge: str(x.badge, 60),
      description: str(x.description, 600),
      features: lines(x.features),
      price: str(x.price, 60),
      cta: str(x.cta, 60),
      destacado: x.destacado === true,
    };
  });

  const pf =
    s.portafolio && typeof s.portafolio === "object" ? s.portafolio : {};
  const categorias = list(pf.categorias, 12).map((x, i) => {
    const label = str(x.label, 40);
    if (!label) throw bad(`La categoría #${i + 1} necesita un nombre.`);
    return { id: cleanId(x.id, "c", i), label };
  });
  const catIds = new Set(categorias.map((c) => c.id));
  const marcas = list(pf.marcas, 100).map((x, i) => {
    const name = str(x.name, 100);
    if (!name) throw bad(`La marca #${i + 1} necesita un nombre.`);
    return {
      id: cleanId(x.id, "m", i),
      category: catIds.has(x.category) ? x.category : categorias[0]?.id || "",
      badge: str(x.badge, 60),
      name,
      description: str(x.description, 700),
      metrics: lines(x.metrics, 4),
    };
  });

  return { servicios, planes, portafolio: { categorias, marcas } };
}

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

// decodeURIComponent lanza error con texto mal formado (%E0%A4%A): nunca debe tumbar el servidor
const safeDecode = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
};

// Sesiones cerradas (logout): una cookie robada deja de servir al cerrar sesión
const revoked = new Map();

function session(req) {
  const c = (req.headers.cookie || "")
    .split(/;\s*/)
    .find((x) => x.startsWith("sid="));
  if (!c) return null;
  const v = safeDecode(c.slice(4));
  if (v === null || revoked.has(v)) return null;
  const i = v.lastIndexOf(".");
  if (i < 0) return null;
  const p = v.slice(0, i);
  if (!same(sign(p), v)) return null;
  try {
    const s = JSON.parse(Buffer.from(p, "base64url"));
    return s.exp > Date.now() ? { ...s, tok: v } : null;
  } catch {
    return null;
  }
}

// ¿La conexión del visitante es HTTPS? (directa o detrás de un proxy como Render, Nginx, etc.)
const isHttps = (req) =>
  !!req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";

// La cookie lleva Secure cuando la conexión es HTTPS (en localhost sigue funcionando)
const cookie = (v, age, secure) =>
  `sid=${encodeURIComponent(v)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure ? "; Secure" : ""}`;

// IP del visitante. Detrás de un proxy, pon TRUST_PROXY=1 en .env para usar la IP real
// (último valor de X-Forwarded-For, el que agrega tu proxy); sin proxy NO lo actives.
const clientIp = (req) =>
  E.TRUST_PROXY === "1"
    ? (req.headers["x-forwarded-for"] || "").split(",").pop().trim() ||
      req.socket.remoteAddress
    : req.socket.remoteAddress;

// Límite de intentos de login por IP (máx 5 en 15 minutos)
const tries = new Map();
function limited(ip) {
  const t = (tries.get(ip) || []).filter((x) => Date.now() - x < 15 * 60e3);
  if (t.length) tries.set(ip, t);
  else tries.delete(ip);
  return t.length >= 5;
}
function failedLogin(ip) {
  const t = tries.get(ip) || [];
  t.push(Date.now());
  tries.set(ip, t);
}

// Política de contenido: solo se ejecutan scripts propios; fuentes de Google permitidas
const CSP_BASE =
  "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; " +
  "base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const CSP_PUBLIC = CSP_BASE + "; script-src 'self'; connect-src 'self'";
// El admin puede llamar al webhook de n8n (URL que tú configuras)
const CSP_ADMIN =
  CSP_BASE +
  "; connect-src 'self' https: http://localhost:* http://127.0.0.1:*";

// login.html tiene un script en la página: se autoriza solo ese (por su huella SHA-256)
const hashCache = new Map();
function inlineScriptHashes(file) {
  try {
    const m = fs.statSync(file).mtimeMs;
    const c = hashCache.get(file);
    if (c && c.m === m) return c.h;
    const html = fs.readFileSync(file, "utf8");
    const h = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
      (x) =>
        // el navegador normaliza los saltos de línea (CRLF -> LF) antes de calcular la huella
        `'sha256-${crypto.createHash("sha256").update(x[1].replace(/\r\n?/g, "\n")).digest("base64")}'`,
    );
    hashCache.set(file, { m, h });
    return h;
  } catch {
    return [];
  }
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

const GZIP_EXT = new Set([".html", ".css", ".js", ".svg"]);
const gzCache = new Map();

// Lista blanca de archivos públicos (incluye todas las páginas independientes y scripts/scripts.js)
const PUBLIC =
  /^\/((index|servicios|portafolio|nosotros|contacto)\.html|styles\.css|scripts\/scripts\.js|assets\/[\w./-]+|admin\/login\.html|admin\/admin\.css)?$/;

// Compresión gzip: solo si el navegador la acepta (Accept-Encoding)
const acceptsGzip = (req) =>
  /\bgzip\b/.test((req && req.headers["accept-encoding"]) || "");

// ¿El navegador ya tiene esta versión? (cabecera If-None-Match vs ETag)
const notModified = (req, etag) => {
  const inm = req.headers["if-none-match"];
  if (!inm) return false;
  const strip = (t) => t.trim().replace(/^W\//, "");
  return inm
    .split(",")
    .some((t) => t.trim() === "*" || strip(t) === strip(etag));
};

const json = (res, code, o, hd = {}) => {
  const data = Buffer.from(JSON.stringify(o));
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...hd,
  };
  if (data.length > 1024 && acceptsGzip(res.req)) {
    const z = zlib.gzipSync(data);
    res.writeHead(code, {
      ...headers,
      "Content-Encoding": "gzip",
      Vary: "Accept-Encoding",
      "Content-Length": z.length,
    });
    return res.end(z);
  }
  res.writeHead(code, headers);
  res.end(data);
};

const body = (req, max = 1e5) =>
  new Promise((ok, no) => {
    let d = "";
    req.on("data", (c) => {
      d += c;
      if (d.length > max) {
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
    let me = null;

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=()",
    );
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    if (isHttps(req))
      res.setHeader("Strict-Transport-Security", "max-age=31536000");

    try {
      // Una URL o cookie mal formada responde 400; nunca debe tumbar el servidor
      let url;
      try {
        url = new URL(req.url, "http://x");
      } catch {
        throw bad("Solicitud inválida");
      }
      let p = safeDecode(url.pathname);
      if (p === null) throw bad("Solicitud inválida");
      me = session(req);

      res.setHeader(
        "Content-Security-Policy",
        p.startsWith("/admin")
          ? CSP_ADMIN +
              "; script-src 'self' " +
              (p === "/admin/login.html"
                ? inlineScriptHashes(
                    path.join(ROOT, "admin", "login.html"),
                  ).join(" ")
                : "")
          : CSP_PUBLIC,
      );

      // RUTAS API
      if (p.startsWith("/api/")) {
        if (
          req.method === "POST" &&
          !(req.headers["content-type"] || "").includes("application/json")
        ) {
          return json(res, 415, { error: "Content-Type inválido" });
        }

        if (p === "/api/login" && req.method === "POST") {
          const ip = clientIp(req);
          if (limited(ip)) {
            return json(res, 429, {
              error: "Demasiados intentos. Espera 15 minutos.",
            });
          }
          const b = (await body(req)) || {};
          const ok =
            same(String(b.user || ""), E.ADMIN_USER || "admin") &
            checkPass(String(b.password || ""));
          if (!ok) {
            failedLogin(ip);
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
          tries.delete(ip);
          return json(
            res,
            200,
            { ok: true },
            { "Set-Cookie": cookie(tok, 8 * 3600, isHttps(req)) },
          );
        }

        if (p === "/api/logout" && req.method === "POST") {
          if (me) {
            revoked.set(me.tok, me.exp);
            for (const [k, exp] of revoked)
              if (exp < Date.now()) revoked.delete(k);
          }
          return json(
            res,
            200,
            { ok: true },
            { "Set-Cookie": cookie("", 0, isHttps(req)) },
          );
        }

        // Contenido público del sitio: lo leen servicios.html y portafolio.html
        if (p === "/api/site" && req.method === "GET") {
          const site = readJSON(SITE_FILE, null);
          if (!site) return json(res, 404, { error: "Sin contenido" });
          const etag = `W/"${crypto
            .createHash("sha1")
            .update(JSON.stringify(site))
            .digest("base64url")}"`;
          const cacheHd = {
            ETag: etag,
            "Cache-Control": "no-cache",
            Vary: "Accept-Encoding",
          };
          if (notModified(req, etag)) {
            res.writeHead(304, cacheHd);
            return res.end();
          }
          return json(res, 200, site, cacheHd);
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

        // Guardar contenido del sitio (publica al instante y crea una versión)
        if (p === "/api/admin/site" && req.method === "POST") {
          const b = await body(req, 5e5);
          const site = cleanSite(b.site);
          const versions = readJSON(VERSIONS_FILE, []);
          const n =
            versions.reduce(
              (m, v) => Math.max(m, +String(v.id).slice(1) || 0),
              0,
            ) + 1;
          const note = str(b.note, 120);
          versions.unshift({
            id: "v" + n,
            date: new Date().toISOString(),
            summary:
              note ||
              `${site.servicios.length} servicios · ${site.planes.length} planes · ${site.portafolio.marcas.length} marcas`,
            data: site,
          });
          writeJSON(VERSIONS_FILE, versions.slice(0, 30));
          writeJSON(SITE_FILE, site);
          return json(res, 200, { ok: true, version: "v" + n, site });
        }

        if (p === "/api/admin/versions" && req.method === "GET") {
          return json(
            res,
            200,
            readJSON(VERSIONS_FILE, []).map(({ id, date, summary }) => ({
              id,
              date,
              summary,
            })),
          );
        }

        const vm = p.match(/^\/api\/admin\/versions\/(v\d+)$/);
        if (vm && req.method === "GET") {
          const v = readJSON(VERSIONS_FILE, []).find((x) => x.id === vm[1]);
          return v ? json(res, 200, v) : json(res, 404, { error: "No existe" });
        }

        // Borrar una versión guardada (no cambia el contenido publicado)
        if (vm && req.method === "DELETE") {
          const versions = readJSON(VERSIONS_FILE, []);
          if (!versions.some((x) => x.id === vm[1]))
            return json(res, 404, { error: "No existe" });
          writeJSON(
            VERSIONS_FILE,
            versions.filter((x) => x.id !== vm[1]),
          );
          return json(res, 200, { ok: true });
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

      if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405, { Allow: "GET, HEAD" });
        return res.end("Método no permitido");
      }
      // Nunca "..", barras invertidas, bytes nulos ni archivos que empiezan con punto
      if (
        p.includes("\0") ||
        p.includes("\\") ||
        p.split("/").some((seg) => seg === ".." || seg.startsWith("."))
      ) {
        res.writeHead(404);
        return res.end("No encontrado");
      }

      if (
        !(
          PUBLIC.test(p) ||
          (isAdminPage && /^\/admin\/[\w.-]+\.(html|js|css)$/.test(p))
        )
      ) {
        res.writeHead(404);
        return res.end("No encontrado");
      }

      const f = path.resolve(ROOT, "." + p);
      let st = null;
      try {
        st = fs.statSync(f);
      } catch {}
      // Debe quedar dentro de la carpeta del proyecto, ser un archivo y de un tipo conocido
      if (
        !f.startsWith(ROOT + path.sep) ||
        !st ||
        !st.isFile() ||
        !MIME[path.extname(f)]
      ) {
        res.writeHead(404);
        return res.end("No encontrado");
      }

      const ext = path.extname(f);
      const headers = {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Cache-Control": isAdminPage ? "no-store" : "no-cache",
      };
      if (GZIP_EXT.has(ext)) headers.Vary = "Accept-Encoding";

      // Caché: las páginas públicas llevan ETag y el navegador solo pregunta si
      // cambiaron (304, sin descargar de nuevo). Las imágenes de /assets se
      // guardan 1 hora. El admin sigue sin caché (no-store).
      if (!isAdminPage) {
        const etag = `W/"${st.size.toString(16)}-${Math.round(st.mtimeMs).toString(16)}"`;
        headers.ETag = etag;
        if (p.startsWith("/assets/"))
          headers["Cache-Control"] = "public, max-age=3600";
        if (notModified(req, etag)) {
          res.writeHead(304, headers);
          return res.end();
        }
      }

      // Texto (html, css, js, svg): se envía comprimido y se guarda en memoria
      // hasta que el archivo cambie
      if (GZIP_EXT.has(ext)) {
        if (acceptsGzip(req)) {
          const mtime = st.mtimeMs;
          let c = gzCache.get(f);
          if (!c || c.mtime !== mtime) {
            c = { mtime, buf: zlib.gzipSync(fs.readFileSync(f), { level: 9 }) };
            gzCache.set(f, c);
          }
          res.writeHead(200, {
            ...headers,
            "Content-Encoding": "gzip",
            "Content-Length": c.buf.length,
          });
          return res.end(c.buf);
        }
      }

      res.writeHead(200, headers);
      fs.createReadStream(f)
        .on("error", () => res.destroy())
        .pipe(res);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error("Error:", e);
      if (res.headersSent) return res.end();
      // Los errores internos solo se detallan al admin con sesión iniciada
      json(res, status, {
        error:
          status < 500 || me ? e.message || "Error interno" : "Error interno",
      });
    }
  })
  .listen(PORT, () =>
    console.log(
      `✅ Sitio: http://localhost:${PORT}   Admin: http://localhost:${PORT}/admin`,
    ),
  );

// Red de seguridad: un error inesperado se registra, pero el sitio sigue funcionando
process.on("uncaughtException", (e) => console.error("uncaughtException:", e));
process.on("unhandledRejection", (e) =>
  console.error("unhandledRejection:", e),
);
