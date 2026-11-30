// =========================================================
// 1. NAVEGACIÓN DE PESTAÑAS (CONTENIDO | VERSIONES | AGENTE)
// =========================================================
document.querySelectorAll(".main-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".main-tab")
      .forEach((b) => b.classList.remove("active"));
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.add("hidden"));
    btn.classList.add("active");
    document
      .getElementById(`tab-${btn.dataset.tab}`)
      .classList.remove("hidden");
    // Recuerda la última pestaña para volver a abrirla al recargar
    try {
      localStorage.setItem("impaktux_admin_tab", btn.dataset.tab);
    } catch {}
  });
});

// Al cargar, abre la última pestaña que se estaba usando
try {
  const savedTab = localStorage.getItem("impaktux_admin_tab");
  if (["contenido", "versiones", "agente"].includes(savedTab))
    document.querySelector(`.main-tab[data-tab="${savedTab}"]`)?.click();
} catch {}

document.querySelectorAll(".sub-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".sub-tab")
      .forEach((b) => b.classList.remove("active"));
    document
      .querySelectorAll(".subtab-panel")
      .forEach((p) => p.classList.add("hidden"));
    btn.classList.add("active");
    document
      .getElementById(`subtab-${btn.dataset.subtab}`)
      .classList.remove("hidden");
    if (btn.dataset.subtab === "biblioteca") renderLibrary();
  });
});

const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/admin/login.html";
  });
}

// =========================================================
// 2. GESTIÓN DE CONTENIDO (servicios, planes y portafolio) Y VERSIONES
//    Todo se guarda en el servidor (data/site.json) y se publica en la página.
// =========================================================
const esc = (v) =>
  String(v == null ? "" : v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const cmsStatus = document.getElementById("cms-status");
const setCmsStatus = (msg, error = false) => {
  if (!cmsStatus) return;
  cmsStatus.textContent = msg;
  cmsStatus.style.color = error ? "#c0362c" : "";
};

let site = {
  servicios: [],
  planes: [],
  portafolio: { categorias: [], marcas: [] },
};
let savedSnapshot = "";
const openItems = new Set();
const uid = (p) =>
  p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const slug = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);

// Definición de los campos de cada tipo de elemento
const SCHEMA = {
  servicios: {
    get: () => site.servicios,
    name: (x) => x.title || "Nuevo servicio",
    blank: () => ({
      id: uid("s"),
      title: "",
      eyebrow: "",
      description: "",
      deliverables: [],
    }),
    fields: [
      { k: "title", l: "Nombre del servicio (texto de la pestaña)", t: "text" },
      {
        k: "eyebrow",
        l: "Etiqueta superior (ej. COMUNICACIÓN Y COMUNIDAD)",
        t: "text",
      },
      { k: "description", l: "Descripción", t: "area", rows: 4 },
      {
        k: "deliverables",
        l: "Lo que entregamos (uno por línea)",
        t: "lines",
        rows: 6,
      },
    ],
  },
  planes: {
    get: () => site.planes,
    name: (x) => x.name || "Nuevo plan",
    blank: () => ({
      id: uid("p"),
      name: "",
      badge: "",
      description: "",
      features: [],
      price: "",
      cta: "",
      destacado: false,
    }),
    fields: [
      { k: "name", l: "Nombre del plan (ej. PLAN SPARK)", t: "text" },
      { k: "badge", l: "Etiqueta (ej. IDEAL PARA EMPEZAR)", t: "text" },
      { k: "description", l: "Descripción", t: "area", rows: 3 },
      { k: "features", l: "Qué incluye (uno por línea)", t: "lines", rows: 6 },
      { k: "price", l: "Precio (ej. $1.800.000 COP/mes)", t: "text" },
      { k: "cta", l: "Texto del botón (ej. Elegir Plan Spark)", t: "text" },
      {
        k: "destacado",
        l: "Plan destacado (borde y etiqueta en coral)",
        t: "check",
      },
    ],
  },
  marcas: {
    get: () => site.portafolio.marcas,
    name: (x) => x.name || "Nueva marca",
    blank: () => ({
      id: uid("m"),
      category: site.portafolio.categorias[0]?.id || "",
      badge: "",
      name: "",
      description: "",
      metrics: [],
    }),
    fields: [
      { k: "name", l: "Nombre de la marca", t: "text" },
      { k: "category", l: "Categoría", t: "category" },
      { k: "badge", l: "Etiqueta (ej. GESTIÓN REDES SOCIALES)", t: "text" },
      { k: "description", l: "Qué hicimos con esta marca", t: "area", rows: 4 },
      {
        k: "metrics",
        l: "Resultados / datos destacados (uno por línea, máx. 4)",
        t: "lines",
        rows: 3,
      },
    ],
  },
  categorias: {
    get: () => site.portafolio.categorias,
  },
};

function fieldHTML(f, item) {
  const id = `${item.id}-${f.k}`;
  if (f.t === "check") {
    return `<label class="cms-check"><input type="checkbox" data-k="${f.k}" ${item[f.k] ? "checked" : ""}> ${esc(f.l)}</label>`;
  }
  let input;
  if (f.t === "area") {
    input = `<textarea id="${id}" data-k="${f.k}" rows="${f.rows || 3}">${esc(item[f.k])}</textarea>`;
  } else if (f.t === "lines") {
    input = `<textarea id="${id}" data-k="${f.k}" data-lines="1" rows="${f.rows || 4}">${esc((item[f.k] || []).join("\n"))}</textarea>`;
  } else if (f.t === "category") {
    const cats = site.portafolio.categorias;
    input = `<select id="${id}" data-k="${f.k}">${cats
      .map(
        (c) =>
          `<option value="${esc(c.id)}" ${c.id === item[f.k] ? "selected" : ""}>${esc(c.label)}</option>`,
      )
      .join("")}</select>`;
  } else {
    input = `<input type="text" id="${id}" data-k="${f.k}" value="${esc(item[f.k])}">`;
  }
  return `<div class="form-group"><label for="${id}">${esc(f.l)}</label>${input}</div>`;
}

function renderList(type) {
  const box = document.getElementById(`cms-list-${type}`);
  if (!box) return;
  const sc = SCHEMA[type];
  const items = sc.get();
  if (!items.length) {
    box.innerHTML = `<p class="cms-empty">Aún no hay elementos. Usa el botón "+ Nuevo" para crear el primero.</p>`;
    return;
  }
  box.innerHTML = items
    .map(
      (it, i) => `
    <details class="cms-item" data-list="${type}" data-id="${esc(it.id)}" ${openItems.has(it.id) ? "open" : ""}>
      <summary>
        <span class="cms-item-title">${esc(sc.name(it))}</span>
        <span class="cms-item-actions">
          <button type="button" class="cms-icon" data-act="up" title="Subir" ${i === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="cms-icon" data-act="down" title="Bajar" ${i === items.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="cms-icon cms-del" data-act="del" title="Eliminar">Eliminar</button>
        </span>
      </summary>
      <div class="cms-item-body">${sc.fields.map((f) => fieldHTML(f, it)).join("")}</div>
    </details>`,
    )
    .join("");
}

function renderCategories() {
  const box = document.getElementById("cms-list-categorias");
  if (!box) return;
  const cats = site.portafolio.categorias;
  box.innerHTML = cats.length
    ? cats
        .map(
          (c) => `
      <div class="cms-cat" data-list="categorias" data-id="${esc(c.id)}">
        <input type="text" data-k="label" value="${esc(c.label)}" placeholder="Nombre de la categoría">
        <button type="button" class="cms-icon cms-del" data-act="del" title="Eliminar">Eliminar</button>
      </div>`,
        )
        .join("")
    : `<p class="cms-empty">Crea al menos una categoría para poder agregar marcas.</p>`;
}

function renderAll() {
  renderCategories();
  ["servicios", "planes", "marcas"].forEach(renderList);
}

async function loadSite() {
  try {
    const r = await fetch("/api/site");
    if (r.ok) {
      const d = await r.json();
      site = {
        servicios: d.servicios || [],
        planes: d.planes || [],
        portafolio: {
          categorias: d.portafolio?.categorias || [],
          marcas: d.portafolio?.marcas || [],
        },
      };
    }
  } catch {}
  savedSnapshot = JSON.stringify(site);
  renderAll();
}

// --- Sub-pestañas del editor (Servicios | Planes | Portafolio)
document.querySelectorAll(".cms-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".cms-tab")
      .forEach((b) => b.classList.toggle("active", b === btn));
    document
      .querySelectorAll(".cms-panel")
      .forEach((p) =>
        p.classList.toggle("hidden", p.id !== `cms-${btn.dataset.cms}`),
      );
  });
});

// --- Edición de campos (delegación de eventos)
const contentTab = document.getElementById("tab-contenido");
if (contentTab) {
  const findItem = (el) => {
    const host = el.closest("[data-list]");
    if (!host) return null;
    const list = SCHEMA[host.dataset.list].get();
    return {
      host,
      type: host.dataset.list,
      list,
      item: list.find((x) => x.id === host.dataset.id),
    };
  };

  const onField = (e) => {
    const el = e.target.closest("[data-k]");
    if (!el) return;
    const found = findItem(el);
    if (!found || !found.item) return;
    const k = el.dataset.k;
    if (el.type === "checkbox") found.item[k] = el.checked;
    else if (el.dataset.lines)
      found.item[k] = el.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    else found.item[k] = el.value;

    // Actualiza el título visible de la tarjeta mientras se escribe
    if (found.type !== "categorias") {
      const t = found.host.querySelector(".cms-item-title");
      if (t) t.textContent = SCHEMA[found.type].name(found.item);
    } else if (k === "label") {
      renderListsDependingOnCategories(true);
    }
  };
  contentTab.addEventListener("input", onField);
  contentTab.addEventListener("change", onField);

  // Mantiene actualizado el selector de categorías de las marcas
  function renderListsDependingOnCategories(keepFocus) {
    if (!keepFocus) return renderList("marcas");
    document
      .querySelectorAll('#cms-list-marcas select[data-k="category"]')
      .forEach((sel) => {
        const cur = sel.value;
        sel.innerHTML = site.portafolio.categorias
          .map(
            (c) =>
              `<option value="${esc(c.id)}" ${c.id === cur ? "selected" : ""}>${esc(c.label)}</option>`,
          )
          .join("");
      });
  }

  contentTab.addEventListener("click", (e) => {
    // Agregar
    const add = e.target.closest("[data-add]");
    if (add) {
      const type = add.dataset.add;
      if (type === "categorias") {
        const cats = site.portafolio.categorias;
        cats.push({ id: uid("c"), label: "Nueva categoría" });
        renderCategories();
        renderListsDependingOnCategories(true);
        contentTab
          .querySelector("#cms-list-categorias .cms-cat:last-child input")
          ?.select();
        return;
      }
      if (type === "marcas" && !site.portafolio.categorias.length) {
        return setCmsStatus(
          "Primero crea una categoría para poder agregar marcas.",
          true,
        );
      }
      const item = SCHEMA[type].blank();
      SCHEMA[type].get().push(item);
      openItems.add(item.id);
      renderList(type);
      document
        .querySelector(`#cms-list-${type} .cms-item:last-child`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // Subir / Bajar / Eliminar
    const act = e.target.closest("[data-act]");
    if (!act) return;
    e.preventDefault(); // evita que el botón abra/cierre la tarjeta
    const found = findItem(act);
    if (!found || !found.item) return;
    const i = found.list.indexOf(found.item);

    if (act.dataset.act === "del") {
      if (found.type === "categorias") {
        const n = site.portafolio.marcas.filter(
          (m) => m.category === found.item.id,
        ).length;
        if (n) {
          return setCmsStatus(
            `No se puede eliminar "${found.item.label}": tiene ${n} marca(s). Muévelas a otra categoría primero.`,
            true,
          );
        }
      } else if (
        !confirm(`¿Eliminar "${SCHEMA[found.type].name(found.item)}"?`)
      ) {
        return;
      }
      found.list.splice(i, 1);
    } else {
      const j = act.dataset.act === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= found.list.length) return;
      [found.list[i], found.list[j]] = [found.list[j], found.list[i]];
    }
    if (found.type === "categorias") {
      renderCategories();
      renderListsDependingOnCategories(true);
    } else {
      renderList(found.type);
    }
  });

  // Recuerda qué tarjetas están abiertas
  contentTab.addEventListener(
    "toggle",
    (e) => {
      const d = e.target;
      if (d.classList?.contains("cms-item")) {
        d.open ? openItems.add(d.dataset.id) : openItems.delete(d.dataset.id);
      }
    },
    true,
  );
}

// --- Guardar y publicar
document.getElementById("cms-save")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  setCmsStatus("Guardando...");
  try {
    const r = await fetch("/api/admin/site", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site,
        note: document.getElementById("cms-note").value,
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) {
      return setCmsStatus(
        "Tu sesión expiró. Vuelve a iniciar sesión (no pierdas esta pestaña).",
        true,
      );
    }
    if (!r.ok) return setCmsStatus(d.error || "No se pudo guardar.", true);
    site = d.site;
    savedSnapshot = JSON.stringify(site);
    document.getElementById("cms-note").value = "";
    renderAll();
    renderVersions();
    setCmsStatus(`✓ Publicado en la página y guardado como ${d.version}.`);
  } catch {
    setCmsStatus("No se pudo conectar con el servidor.", true);
  } finally {
    btn.disabled = false;
  }
});

document.getElementById("cms-reload")?.addEventListener("click", async () => {
  if (
    JSON.stringify(site) !== savedSnapshot &&
    !confirm("¿Descartar los cambios sin guardar?")
  )
    return;
  await loadSite();
  setCmsStatus("Cambios descartados.");
});

window.addEventListener("beforeunload", (e) => {
  if (savedSnapshot && JSON.stringify(site) !== savedSnapshot)
    e.preventDefault();
});

// --- Versiones
async function renderVersions() {
  const tbody = document.getElementById("versions-tbody");
  if (!tbody) return;
  let list = [];
  try {
    const r = await fetch("/api/admin/versions");
    if (r.ok) list = await r.json();
  } catch {}
  tbody.innerHTML = list.length
    ? list
        .map(
          (v, idx) => `
      <tr>
        <td><strong>${esc(v.id)}</strong></td>
        <td>${esc(new Date(v.date).toLocaleString("es-CO"))}</td>
        <td>${esc(v.summary)}</td>
        <td><span class="session-badge">${idx === 0 ? "Activa" : "Respaldo"}</span></td>
        <td>${
          idx === 0
            ? ""
            : `<button type="button" class="btn-mini" data-version-action="restore" data-id="${esc(v.id)}">Restaurar</button>
          <button type="button" class="btn-mini" style="margin-left:0.4rem;color:#c0392b;border-color:#c0392b;" data-version-action="delete" data-id="${esc(v.id)}">Borrar</button>`
        }</td>
      </tr>`,
        )
        .join("")
    : `<tr><td colspan="5">Aún no hay versiones guardadas.</td></tr>`;
}

// Botones de la tabla de versiones (sin atributos onclick: la política de seguridad los bloquea)
document.getElementById("versions-tbody")?.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-version-action]");
  if (!b) return;
  if (b.dataset.versionAction === "restore") restoreVersion(b.dataset.id);
  else if (b.dataset.versionAction === "delete") deleteVersion(b.dataset.id);
});

// Borrar una versión guardada (pide confirmación; no cambia lo publicado)
window.deleteVersion = async function (id) {
  if (!confirm(`¿Estás seguro de borrar la versión "${id}"?`)) return;
  try {
    const r = await fetch(`/api/admin/versions/${id}`, { method: "DELETE" });
    if (!r.ok) throw new Error();
    await renderVersions();
  } catch {
    alert("No se pudo borrar esa versión.");
  }
};

// Carga una versión en el editor (no se publica hasta que presiones Guardar)
window.restoreVersion = async function (id) {
  try {
    const r = await fetch(`/api/admin/versions/${id}`);
    if (!r.ok) throw new Error();
    const v = await r.json();
    site = {
      servicios: v.data.servicios || [],
      planes: v.data.planes || [],
      portafolio: {
        categorias: v.data.portafolio?.categorias || [],
        marcas: v.data.portafolio?.marcas || [],
      },
    };
    renderAll();
    document.querySelector('.main-tab[data-tab="contenido"]')?.click();
    setCmsStatus(
      `✓ Versión ${id} cargada en el editor. Presiona "Guardar y publicar" para aplicarla en la página.`,
    );
  } catch {
    alert("No se pudo cargar esa versión.");
  }
};

loadSite();
renderVersions();

// =========================================================
// 3. AGENTE DE CONTENIDO MULTIRRED (IG, FB, TIKTOK, X, LINKEDIN)
// =========================================================
const CHATS_KEY = "impaktux_agent_chats_v3";
const WEBHOOK_KEY = "impaktux_n8n_url";
const STYLE_KEY = "impaktux_brand_style";

const socialNetworkSelect = document.getElementById("social-network");
const contentFormatSelect = document.getElementById("content-format");
const avatarModeSelect = document.getElementById("avatar-mode");
const videoToolSelect = document.getElementById("video-tool");
const animalDetailGroup = document.getElementById("animal-detail-group");
const personDetailGroup = document.getElementById("person-detail-group");
const webhookInput = document.getElementById("n8n-webhook-input");
const brandVoiceInput = document.getElementById("brand-voice");

if (webhookInput) {
  webhookInput.value = localStorage.getItem(WEBHOOK_KEY) || "";
  webhookInput.addEventListener("change", () => {
    localStorage.setItem(WEBHOOK_KEY, webhookInput.value.trim());
  });
}

if (brandVoiceInput && localStorage.getItem(STYLE_KEY)) {
  brandVoiceInput.value = localStorage.getItem(STYLE_KEY);
}

document.getElementById("save-style-btn")?.addEventListener("click", () => {
  localStorage.setItem(STYLE_KEY, brandVoiceInput.value);
  document.getElementById("style-status").textContent = " ✓ Estilo guardado.";
});

if (avatarModeSelect) {
  avatarModeSelect.addEventListener("change", () => {
    animalDetailGroup.classList.toggle(
      "hidden",
      avatarModeSelect.value !== "animal",
    );
    if (personDetailGroup)
      personDetailGroup.classList.toggle(
        "hidden",
        !["persona-dueno", "persona-nosotras"].includes(avatarModeSelect.value),
      );
  });
}

// Formatos nativos dinámicos según la red social elegida
const FORMAT_OPTIONS_BY_NETWORK = {
  Instagram: [
    {
      value: "gemini-auto",
      label: "✨ Que Gemini recomiende qué hacer en Instagram",
    },
    { value: "reel-video", label: "🎬 Reel vertical 9:16 con Influencer IA" },
    {
      value: "carrusel",
      label: "📑 Carrusel educativo / comercial (6 slides 4:5)",
    },
    {
      value: "post-ig",
      label: "🖼️ Post único de Instagram (Imagen 4:5 + Copy)",
    },
  ],
  Facebook: [
    {
      value: "gemini-auto",
      label: "✨ Que Gemini recomiende qué hacer en Facebook",
    },
    { value: "reel-video", label: "🎬 Facebook Reel / Video comercial" },
    { value: "carrusel", label: "📑 Secuencia / Álbum comercial (5 tarjetas)" },
    {
      value: "post-ig",
      label: "🖼️ Post con imagen y enlace directo a WhatsApp",
    },
  ],
  TikTok: [
    {
      value: "gemini-auto",
      label: "✨ Que Gemini recomiende qué hacer en TikTok",
    },
    {
      value: "reel-video",
      label: "🎬 Video TikTok 9:16 (Hook + Storytelling UGC)",
    },
    {
      value: "carrusel",
      label: "📑 Carrusel TikTok Photo Mode (6 pantallas 9:16)",
    },
  ],
  X: [
    { value: "gemini-auto", label: "✨ Que Gemini recomiende qué hacer en X" },
    {
      value: "carrusel",
      label: "🧵 Hilo estratégico en X (5 tweets conectados)",
    },
    {
      value: "post-ig",
      label: "✍️ Post único corto (< 280 caracteres + visual 16:9)",
    },
    {
      value: "reel-video",
      label: "🎬 Video corto 16:9 con subtítulos quemados",
    },
  ],
  LinkedIn: [
    {
      value: "gemini-auto",
      label: "✨ Que Gemini recomiende qué hacer en LinkedIn",
    },
    {
      value: "carrusel",
      label: "📄 Carrusel Documento PDF (6 láminas ejecutivas)",
    },
    { value: "post-ig", label: "💼 Post B2B de autoridad + Pieza gráfica 4:5" },
    { value: "reel-video", label: "🎥 Video ejecutivo / Caso de éxito" },
  ],
};

function syncRecommendedTool() {
  if (!contentFormatSelect || !videoToolSelect) return;
  const fmt = contentFormatSelect.value;
  if (fmt === "carrusel" || fmt === "post-ig") {
    videoToolSelect.value = "Nano Banana / Midjourney (Carrusel y Post)";
  } else if (fmt === "reel-video") {
    videoToolSelect.value = "Google Flow (Veo 3.1 · gratis)";
  }
}

function updateFormatOptions() {
  if (!socialNetworkSelect || !contentFormatSelect) return;
  const network = socialNetworkSelect.value;
  const options =
    FORMAT_OPTIONS_BY_NETWORK[network] || FORMAT_OPTIONS_BY_NETWORK.Instagram;

  contentFormatSelect.innerHTML = options
    .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
    .join("");
  syncRecommendedTool();
}

if (socialNetworkSelect) {
  socialNetworkSelect.addEventListener("change", updateFormatOptions);
  updateFormatOptions();
}

if (contentFormatSelect) {
  contentFormatSelect.addEventListener("change", syncRecommendedTool);
}

// Reglas nativas por red social para generación de prompts y copies
const NETWORK_SPECS = {
  Instagram: {
    aspectVideo: "Vertical 9:16 (1080x1920)",
    aspectImage: "Vertical 4:5 (1080x1350)",
    cta: "Escríbenos al link de nuestra bio o comenta 'INFO' para enviarte detalles por DM.",
    toneHint:
      "Visual, estético, cercano y orientado a guardados y mensajes directos.",
    carouselLabel: "Carrusel de Instagram (6 Slides 4:5)",
  },
  Facebook: {
    aspectVideo: "Vertical 9:16 o Cuadrado 4:5 (1080x1350)",
    aspectImage: "Horizontal 1200x630 o Cuadrado 1080x1080",
    cta: "Haz clic en el enlace de esta publicación o escríbenos directo a nuestro WhatsApp.",
    toneHint:
      "Explicativo, confiable, comunitario y pensado para compartir y generar clics.",
    carouselLabel: "Secuencia / Álbum comercial de Facebook (5 tarjetas)",
  },
  TikTok: {
    aspectVideo: "Vertical 9:16 (1080x1920) ritmo rápido",
    aspectImage: "Carrusel Photo Mode 9:16 (1080x1920)",
    cta: "Ve al enlace de nuestro perfil ahora antes de que se agote.",
    toneHint:
      "Nativo UGC, gancho ultra rápido en los primeros 2 segundos, lenguaje directo y espontáneo.",
    carouselLabel: "Carrusel TikTok Photo Mode (6 pantallas 9:16)",
  },
  X: {
    aspectVideo:
      "Horizontal 16:9 o Cuadrado 1:1 (máx. 30s con subtítulos quemados)",
    aspectImage: "Horizontal 16:9 (1600x900) infográfico/editorial",
    cta: "Responde este post o entra al enlace fijado para agendar hoy mismo.",
    toneHint:
      "Conciso, directo, con opinión clara y sin relleno (máx. 280 caracteres por post).",
    carouselLabel: "Hilo estratégico en X / Twitter (5 tweets conectados)",
  },
  LinkedIn: {
    aspectVideo: "Vertical 4:5 u Horizontal 16:9 profesional",
    aspectImage: "Vertical 4:5 (1080x1350) / Documento PDF",
    cta: "Comenta 'ESTRATEGIA' o envíanos un mensaje directo para agendar una reunión.",
    toneHint:
      "Consultivo, profesional, orientado a autoridad de marca, métricas y resultados B2B.",
    carouselLabel: "Carrusel Documento PDF de LinkedIn (6 láminas ejecutivas)",
  },
};

// Recomendación inteligente de Gemini según red social + objetivo
function resolveBestFormat(network, sector, instruction) {
  const text = `${sector} ${instruction}`.toLowerCase();

  if (network === "TikTok") {
    return {
      chosen: "reel-video",
      reason:
        "En TikTok el algoritmo prioriza el video vertical 9:16 hablado a cámara con retención en los primeros 2 segundos.",
    };
  }
  if (network === "X") {
    if (
      text.includes("paso") ||
      text.includes("errores") ||
      text.includes("tips") ||
      text.includes("guía") ||
      text.includes("cómo")
    ) {
      return {
        chosen: "carrusel",
        reason:
          "En X (Twitter), desglosar consejos o pasos en un Hilo estratégico multiplica los reposts y guardados.",
      };
    }
    return {
      chosen: "post-ig",
      reason:
        "En X (Twitter), un post directo de menos de 280 caracteres con una pieza visual 16:9 genera conversación inmediata.",
    };
  }
  if (network === "LinkedIn") {
    return {
      chosen: "carrusel",
      reason:
        "En LinkedIn, los carruseles tipo documento PDF son el formato con mayor alcance orgánico y percepción de autoridad.",
    };
  }
  if (network === "Facebook") {
    if (
      text.includes("descuento") ||
      text.includes("hoy") ||
      text.includes("promo") ||
      text.includes("envío gratis") ||
      text.includes("2x1")
    ) {
      return {
        chosen: "post-ig",
        reason:
          "En Facebook, las ofertas puntuales con imagen clara y enlace directo facilitan la conversión inmediata hacia WhatsApp.",
      };
    }
    return {
      chosen: "reel-video",
      reason:
        "En Facebook Reels, los videos cortos con rostro humano generan mayor distribución fuera de tus seguidores actuales.",
    };
  }

  // Instagram por defecto
  if (
    text.includes("paso") ||
    text.includes("guía") ||
    text.includes("errores") ||
    text.includes("tips") ||
    text.includes("beneficios")
  ) {
    return {
      chosen: "carrusel",
      reason:
        "En Instagram, el contenido educativo o comparativo en Carrusel maximiza los guardados y el tiempo de lectura.",
    };
  }
  if (
    text.includes("descuento") ||
    text.includes("hoy") ||
    text.includes("promo") ||
    text.includes("lanzamiento") ||
    text.includes("envío gratis")
  ) {
    return {
      chosen: "post-ig",
      reason:
        "En Instagram, una pieza gráfica única 4:5 comunica una promoción puntual en 2 segundos sin fricción.",
    };
  }
  return {
    chosen: "reel-video",
    reason:
      "En Instagram, un Reel con rostro humano o mascota representativa logra hasta 3x más alcance orgánico.",
  };
}

function getChats() {
  try {
    return JSON.parse(localStorage.getItem(CHATS_KEY)) || [];
  } catch {
    return [];
  }
}

let activeChat = null;

function renderChatHistory() {
  const listEl = document.getElementById("chat-history-list");
  const chats = getChats();
  if (!listEl) return;

  if (chats.length === 0) {
    listEl.innerHTML = `<p style="font-size:0.8rem;color:#7a748e;">Sin conversaciones aún.</p>`;
    return;
  }

  listEl.innerHTML = chats
    .map(
      (c, idx) => `
      <div class="chat-item ${activeChat && activeChat.id === c.id ? "active" : ""}" data-idx="${idx}">
        <span class="chat-item-title">[${esc(c.network || "IG")}] ${esc(c.title)}</span>
        <button type="button" class="chat-del-btn" data-del="${idx}">Borrar</button>
      </div>
    `,
    )
    .join("");

  listEl.querySelectorAll(".chat-item").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.dataset.del !== undefined) return;
      selectChat(chats[Number(el.dataset.idx)]);
    });
  });

  listEl.querySelectorAll(".chat-del-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const updated = getChats();
      updated.splice(Number(btn.dataset.del), 1);
      localStorage.setItem(CHATS_KEY, JSON.stringify(updated));
      renderChatHistory();
    });
  });
}

function selectChat(chat) {
  activeChat = chat;
  document.getElementById("res-badge").textContent =
    chat.badge || `Agente · ${chat.network}`;
  document.getElementById("res-title").textContent = chat.title;
  document.getElementById("res-subtitle").textContent = chat.subtitle;
  document.getElementById("res-prompt-body").textContent = chat.prompt;
  renderChatHistory();
}

document.getElementById("new-chat-btn")?.addEventListener("click", () => {
  activeChat = null;
  // El formulario incluye la URL del webhook: se conserva al reiniciar la conversación
  const savedWebhook = webhookInput ? webhookInput.value : "";
  document.getElementById("agent-brief-form").reset();
  if (webhookInput) webhookInput.value = savedWebhook;
  updateFormatOptions();
  animalDetailGroup.classList.add("hidden");
  if (personDetailGroup) personDetailGroup.classList.add("hidden");
  document.getElementById("res-badge").textContent = "Agente Impaktux";
  document.getElementById("res-title").textContent = "Nueva conversación lista";
  document.getElementById("res-subtitle").textContent =
    "Elige la red social y completa los datos arriba.";
  document.getElementById("res-prompt-body").textContent = "";
  renderChatHistory();
});

document
  .getElementById("agent-brief-form")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const biz = document.getElementById("biz-name").value.trim();
    const sector = document.getElementById("biz-sector").value.trim();
    const network = socialNetworkSelect.value;
    const requestedFormat = contentFormatSelect.value;
    const mode = avatarModeSelect.value;
    const tool = videoToolSelect.value;
    const animalDesc = document.getElementById("animal-desc").value.trim();
    const personName =
      document.getElementById("person-name")?.value.trim() || "";
    const instruction = document
      .getElementById("user-instruction")
      .value.trim();
    const styleRule = brandVoiceInput ? brandVoiceInput.value.trim() : "";

    const netSpec = NETWORK_SPECS[network] || NETWORK_SPECS.Instagram;

    // Determinar formato final (manual o recomendado por Gemini según la red)
    let finalFormat = requestedFormat;
    let geminiRecommendationNote = "";

    if (requestedFormat === "gemini-auto") {
      const decision = resolveBestFormat(network, sector, instruction);
      finalFormat = decision.chosen;
      geminiRecommendationNote =
        `✨ RECOMENDACIÓN DE GEMINI PARA ${network.toUpperCase()}:\n` +
        `Formato óptimo: ${
          finalFormat === "reel-video"
            ? `VIDEO / REEL (${netSpec.aspectVideo})`
            : finalFormat === "carrusel"
              ? netSpec.carouselLabel.toUpperCase()
              : `POST ÚNICO (${netSpec.aspectImage})`
        }\n` +
        `Enfoque de red: ${netSpec.toneHint}\n` +
        `Por qué funciona: ${decision.reason}\n` +
        `--------------------------------------------------\n\n`;
    }

    // Regla Persona vs Animal representativo
    let subjectLine = "";
    if (mode === "animal") {
      subjectLine = `@${biz.toLowerCase().replace(/\s+/g, "")}_mascota (${animalDesc || "animal representativo de la empresa"}), mascota oficial de ${biz}`;
    } else if (mode === "persona-dueno") {
      subjectLine = `@dueno_${biz.toLowerCase().replace(/\s+/g, "")} (rostro real del dueño/a de ${biz}${personName ? ": " + personName : ""}, con imagen de referencia)`;
    } else if (mode === "persona-nosotras") {
      subjectLine = `@impaktux_host (presentadora del equipo Impaktux${personName ? ": " + personName : ""}, con imagen de referencia)`;
    } else {
      subjectLine = `@creator_${biz.toLowerCase().replace(/\s+/g, "")} (influencer humano fotorealista)`;
    }

    let title = "";
    let subtitle = "";
    let generatedOutput = "";

    if (finalFormat === "carrusel") {
      title = `${netSpec.carouselLabel} — ${biz}`;
      subtitle = `Red: ${network} · Estructura paso a paso + Prompt visual`;

      if (network === "X") {
        generatedOutput =
          `${geminiRecommendationNote}` +
          `[HILO ESTRATÉGICO EN X / TWITTER — 5 TWEETS CONECTADOS]\n` +
          `• TWEET 1 (Gancho < 260 chars): La mayoría comete el mismo error al buscar ${sector}. Aquí te explico cómo en ${biz} lo resolvemos sin rodeos 🧵👇\n` +
          `• TWEET 2 (El Problema): Cuando eliges sin criterio terminas perdiendo tiempo y presupuesto. El detalle clave está en la ejecución.\n` +
          `• TWEET 3 (Diferencial ${biz}): Nuestro enfoque en ${biz}: ${instruction}.\n` +
          `• TWEET 4 (Prueba / Valor): Resultados medibles, atención directa y calidad comprobada desde el primer día.\n` +
          `• TWEET 5 (Cierre CTA): Si quieres dar el siguiente paso hoy mismo: ${netSpec.cta} #${biz.replace(/\s+/g, "")}\n\n` +
          `[PROMPT VISUAL PARA IMAGEN DE PORTADA DEL HILO — 16:9]\n` +
          `Gráfico editorial limpio y minimalista en formato horizontal 16:9 para X (Twitter) de "${biz}" (${sector}), protagonista: ${subjectLine}, tipografía moderna de alto contraste, estilo ejecutivo.`;
      } else {
        generatedOutput =
          `${geminiRecommendationNote}` +
          `[ESTRUCTURA PARA ${network.toUpperCase()} — ${netSpec.carouselLabel}]\n` +
          `• SLIDE 1 (Portada Gancho): Titular grande de alto impacto sobre ${sector}: "Lo que nadie te dice antes de elegir ${sector}" + visual de ${subjectLine}.\n` +
          `• SLIDE 2 (El Problema): Situación común que frena los resultados de tus clientes.\n` +
          `• SLIDE 3 (La Solución ${biz}): Cómo ${biz} lo resuelve con enfoque práctico.\n` +
          `• SLIDE 4 (Oferta / Diferencial): ${instruction}.\n` +
          `• SLIDE 5 (Cierre CTA): "${netSpec.cta}"\n\n` +
          `[PROMPT VISUAL PARA GENERADOR DE IMÁGENES]\n` +
          `Diseño editorial moderno para ${network} (${netSpec.aspectImage}) de "${biz}" (${sector}), protagonista: ${subjectLine}, tipografía limpia de alto contraste, estilo de agencia.\n\n` +
          `[COPY PARA PUBLICAR EN ${network.toUpperCase()}]\n` +
          `Descubre cómo mejorar tu experiencia en ${sector} con ${biz}: ${instruction}.\n👉 ${netSpec.cta}\n#${biz.replace(/\s+/g, "")} #Colombia`;
      }
    } else if (finalFormat === "post-ig") {
      title = `Post Único en ${network} — ${biz}`;
      subtitle = `Formato ${netSpec.aspectImage} · Pieza gráfica + Copy adaptado`;
      const shortXNote =
        network === "X" ? " (Versión optimizada < 260 caracteres para X)" : "";
      generatedOutput =
        `${geminiRecommendationNote}` +
        `[PROMPT VISUAL PARA POST EN ${network.toUpperCase()} — ${netSpec.aspectImage}]\n` +
        `Fotografía publicitaria comercial para "${biz}" (${sector}). Protagonista: ${subjectLine} presentando el producto/servicio con expresión cercana y segura. Iluminación natural cálida, composición limpia con espacio para titular breve: "${instruction.slice(0, 45)}". Estética moderna, 8K.\n\n` +
        `[COPY PARA ${network.toUpperCase()}${shortXNote}]\n` +
        (network === "X"
          ? `En ${biz} hacemos ${sector} sin rodeos: ${instruction}. 🚀\n${netSpec.cta}\n#${biz.replace(/\s+/g, "")} #Colombia`
          : `✨ ${instruction}\nEn ${biz} cuidamos cada detalle en ${sector} para darte resultados reales.\n📲 ${netSpec.cta}\n#${biz.replace(/\s+/g, "")} #EmprendimientoColombia`);
    } else {
      title = `Video / Reel para ${network} (${tool.split("/")[0].trim()}) — ${biz}`;
      subtitle = `${netSpec.aspectVideo} · Influencer (${mode === "animal" ? "Animal" : "Persona"})`;
      generatedOutput =
        `${geminiRecommendationNote}` +
        `[PROMPT PARA APP DE VIDEO (${tool}) — ${netSpec.aspectVideo}]\n` +
        `${subjectLine} es el protagonista en este video para ${biz} en ${network}, conserva su rostro/diseño y vestuario en todas las escenas.\n` +
        `Escena 1 (0-3s Hook): El protagonista aparece en un espacio luminoso de ${biz} (${sector}), mira a cámara con energía cercana y lanza el gancho.\n` +
        `Escena 2 (3-11s Desarrollo): Primer plano dinámico mostrando el diferencial: ${instruction}, movimiento fluido y subtítulos dinámicos.\n` +
        `Escena 3 (11-15s Cierre): Gesto de confianza, sonríe y señala el llamado a la acción.\n\n` +
        `[GUION HABLADO]\n` +
        `"¿Buscas lo mejor en ${sector}? En ${biz} tenemos para ti: ${instruction}. ${netSpec.cta}"\n\n` +
        `[DESCRIPCIÓN / CAPTION EN ${network.toUpperCase()}]\n` +
        `${instruction} 🚀 ${netSpec.cta}\n#${biz.replace(/\s+/g, "")} #Colombia`;
    }

    generatedOutput += `\n\n[Estilo aplicado: ${styleRule}]`;

    // Gemini vía n8n: si hay URL de webhook se usa su respuesta; si falla, se queda el borrador local
    const n8nUrl = webhookInput ? webhookInput.value.trim() : "";
    let remote = null;
    if (n8nUrl) {
      remote = await askAgentN8n(n8nUrl, {
        marca: biz,
        producto: sector,
        red: network,
        formato_solicitado: requestedFormat,
        protagonista: mode,
        animal: animalDesc,
        nombre_persona: personName,
        herramienta: tool,
        objetivo: instruction,
        estilo: styleRule,
      });
    }
    if (remote) {
      title = remote.title || title;
      subtitle = remote.subtitle || subtitle;
      generatedOutput = remote.prompt || generatedOutput;
      finalFormat = remote.format || finalFormat;
    }

    const newEntry = {
      id: Date.now(),
      badge: remote
        ? remote.badge || `🤖 Gemini · n8n · ${network}`
        : requestedFormat === "gemini-auto"
          ? `✨ Gemini · ${network}`
          : `Agente · ${network}`,
      network,
      title,
      subtitle,
      format: finalFormat,
      tool,
      biz,
      sector,
      mode,
      prompt: generatedOutput,
      createdAt: new Date().toLocaleString("es-CO"),
    };

    const chats = getChats();
    chats.unshift(newEntry);
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats.slice(0, 25)));
    selectChat(newEntry);

    // Enviar también la red social elegida a tu backend /api/agent/plan (Gemini)
    if (n8nUrl) return;
    try {
      const apiRes = await fetch("/api/agent/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: biz,
          sector,
          redSocial: network,
          formato: finalFormat,
          recomendarGemini: requestedFormat === "gemini-auto",
          protagonista: mode,
          objetivo: instruction,
        }),
      });
      if (apiRes.ok) {
        document.getElementById("n8n-feedback").textContent =
          `✓ Guardado para ${network} y sincronizado con el servidor.`;
      }
    } catch {
      // Continúa sin interrumpir
    }
  });

// Copiar prompt
document.getElementById("copy-prompt-btn")?.addEventListener("click", () => {
  const txt = document.getElementById("res-prompt-body").textContent;
  if (!txt) return;
  navigator.clipboard.writeText(txt);
  const btn = document.getElementById("copy-prompt-btn");
  btn.textContent = "¡Copiado!";
  setTimeout(() => (btn.textContent = "Copiar todo"), 1500);
});

// Ejecutar el agente en n8n (Gemini). Devuelve la respuesta o null si algo falla.
async function askAgentN8n(url, brief) {
  const feedback = document.getElementById("n8n-feedback");
  const submitBtn = document.querySelector(
    "#agent-brief-form button[type='submit']",
  );
  const label = submitBtn ? submitBtn.textContent : "";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 180000);
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Consultando a Gemini…";
  }
  if (feedback)
    feedback.textContent =
      "🤖 Consultando a Gemini en n8n… (puede tardar hasta 3 minutos)";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "generate_content",
        timestamp: new Date().toISOString(),
        brief,
      }),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok)
      throw new Error(data.error || data.message || `HTTP ${res.status}`);
    if (feedback)
      feedback.textContent = `✓ Gemini respondió vía n8n${data.model ? " (" + data.model + ")" : ""}.`;
    return data;
  } catch (e) {
    const msg =
      e.name === "AbortError" ? "n8n tardó más de 3 minutos" : e.message;
    if (feedback)
      feedback.textContent = `⚠ No se pudo usar Gemini vía n8n: ${msg}. Se muestra el borrador local.`;
    return null;
  } finally {
    clearTimeout(timer);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  }
}

function renderLibrary() {
  const grid = document.getElementById("library-grid");
  const chats = getChats();
  if (!grid) return;
  grid.innerHTML = chats.length
    ? chats
        .map(
          (c) => `
        <div class="editor-card">
          <span class="agent-tag">${esc(c.badge || c.network)}</span>
          <h4>${esc(c.title)}</h4>
          <p style="font-size:0.82rem;color:#666;margin:0.4rem 0 0.8rem;">${esc(c.prompt.slice(0, 150))}...</p>
          <small style="color:#888;">${esc(c.createdAt)}</small>
        </div>
      `,
        )
        .join("")
    : `<p>Aún no hay contenido guardado en la biblioteca.</p>`;
}

renderChatHistory();
