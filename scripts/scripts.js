// Avisa al CSS que hay JavaScript (el menú móvil solo se colapsa si puede reabrirse)
// y que scripts.js arrancó (assets/boot.js ya lo marca antes del primer pintado)
document.documentElement.classList.add("js", "js-ready");

document.addEventListener("DOMContentLoaded", () => {
  // =========================================================
  // CONTENIDO EDITABLE DESDE EL PANEL ADMIN (servicios, planes y portafolio)
  // Se lee de /api/site. Si la API no responde, queda el contenido de respaldo.
  // =========================================================
  const esc = (v) =>
    String(v == null ? "" : v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );

  const servicePanel = document.getElementById("service-panel");
  const serviceTabsBar = document.querySelector(".service-tabs");
  const plansGrid = document.getElementById("plans-grid");
  const filterBar = document.getElementById("filter-bar");
  const portfolioGrid = document.getElementById("portfolio-grid");
  const interestSelect = document.getElementById("service-interest");

  // =========================================================
  // 0. MENÚ MÓVIL (todas las páginas)
  // =========================================================
  const navBar = document.querySelector(".apple-navbar");
  const navToggle = document.querySelector(".nav-toggle");
  if (navBar && navToggle) {
    const setNav = (open, returnFocus) => {
      navBar.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      if (!open && returnFocus) navToggle.focus();
    };
    const isOpen = () => navToggle.getAttribute("aria-expanded") === "true";
    navToggle.addEventListener("click", () => setNav(!isOpen()));
    // Escape cierra el menú y devuelve el foco al botón
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) setNav(false, true);
    });
    // Un clic fuera de la barra también lo cierra
    document.addEventListener("click", (e) => {
      if (isOpen() && !navBar.contains(e.target)) setNav(false);
    });
    // Al pasar a escritorio el menú vuelve a su estado normal
    window
      .matchMedia("(max-width: 860px)")
      .addEventListener("change", () => setNav(false));
  }

  // =========================================================
  // SKELETON LOADERS: forma del contenido mientras llega /api/site
  // (si la API falla se restaura el contenido de respaldo del HTML)
  // =========================================================
  const skLine = (w) =>
    `<span class="skeleton sk-line sk-w-${w}" aria-hidden="true"></span>`;
  const skRepeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");

  const SKELETON = {
    tabs: skRepeat(
      5,
      () => `<span class="skeleton skeleton-pill sk-tab" aria-hidden="true"></span>`,
    ),
    panel: `
      <div class="service-organized-grid" aria-hidden="true">
        <div class="service-intro-col">
          ${skLine(40)}
          <span class="skeleton sk-title sk-w-80"></span>
          ${skLine(100)}${skLine(100)}${skLine(90)}${skLine(70)}
          <div class="sk-row">
            <span class="skeleton skeleton-pill sk-btn"></span>
            ${skLine(30).replace("sk-line", "sk-line sk-inline")}
          </div>
        </div>
        <div class="service-deliverables-card">
          ${skLine(50)}
          ${skRepeat(6, (i) => skLine(i % 2 ? 80 : 100))}
        </div>
      </div>`,
    plans: skRepeat(
      4,
      () => `
      <article class="project-card sk-card sk-card-plan" aria-hidden="true">
        <span class="skeleton skeleton-pill sk-badge"></span>
        <span class="skeleton sk-title sk-w-60"></span>
        ${skLine(100)}${skLine(90)}${skLine(70)}
        <div style="height: 1rem"></div>
        ${skRepeat(6, (i) => skLine(i % 2 ? 80 : 100))}
        <span class="skeleton sk-line sk-price sk-w-40"></span>
        <span class="skeleton skeleton-pill sk-btn sk-w-100"></span>
      </article>`,
    ),
    filters: skRepeat(
      6,
      () => `<span class="skeleton skeleton-pill sk-filter" aria-hidden="true"></span>`,
    ),
    portfolio: skRepeat(
      6,
      () => `
      <article class="project-card sk-card sk-card-brand" aria-hidden="true">
        <span class="skeleton skeleton-pill sk-badge"></span>
        <span class="skeleton sk-title sk-w-70"></span>
        ${skLine(100)}${skLine(90)}${skLine(60)}
        <div class="sk-metrics">
          <span class="skeleton sk-chip"></span>
          <span class="skeleton sk-chip"></span>
          <span class="skeleton sk-chip"></span>
        </div>
      </article>`,
    ),
  };

  const loading = [];
  const startLoading = (el, html) => {
    if (!el) return;
    loading.push({ el, saved: el.innerHTML });
    el.setAttribute("aria-busy", "true");
    el.classList.add("is-loading");
    el.innerHTML = html;
  };
  const stopLoading = (restoreFallback) =>
    loading.forEach(({ el, saved }) => {
      el.removeAttribute("aria-busy");
      el.classList.remove("is-loading");
      el.classList.add("is-ready");
      if (restoreFallback) el.innerHTML = saved;
    });

  // Solo se pide /api/site en las páginas que muestran ese contenido
  // (servicios, planes y portafolio); en las demás no hace falta
  const needsSite = !!(
    servicePanel ||
    plansGrid ||
    interestSelect ||
    (filterBar && portfolioGrid)
  );
  let siteReady = Promise.resolve(null);
  if (needsSite) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    siteReady = fetch("/api/site", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .finally(() => clearTimeout(timer));

    // Mientras llega el contenido se muestran los skeleton loaders
    startLoading(serviceTabsBar, SKELETON.tabs);
    startLoading(servicePanel, SKELETON.panel);
    startLoading(plansGrid, SKELETON.plans);
    startLoading(filterBar, SKELETON.filters);
    startLoading(portfolioGrid, SKELETON.portfolio);
  }

  // =========================================================
  // 1. PESTAÑAS INTERACTIVAS DE LOS SERVICIOS (servicios.html)
  // =========================================================
  const FALLBACK_SERVICES = {
    redes: {
      eyebrow: "COMUNICACIÓN Y COMUNIDAD",
      title: "Gestión de redes sociales",
      description:
        "Tu marca tiene algo que decir. Hagamos que las personas quieran escucharla. Diseñamos estrategias de comunicación digital que combinan planificación, creatividad y contenido visual para construir una presencia coherente y fortalecer la relación entre las marcas y sus comunidades.",
      deliverables: [
        "Estrategia y planificación de contenidos",
        "Conceptualización creativa y diseño de piezas visuales",
        "Programación y gestión de publicaciones",
        "Seguimiento de indicadores y recomendaciones de mejora",
        "Creación y adaptación de contenido para redes sociales",
        "Redacción de textos y llamados a la acción",
        "Manejo de pauta digital en Meta Ads",
      ],
      kpiValue: "360°",
      kpiLabel: "Presencia coherente y conexión real con tu comunidad",
    },
    ux: {
      eyebrow: "EXPERIENCIAS QUE TRANSFORMAN",
      title: "Diseño UX/UI",
      description:
        "Una página web o una aplicación no debería ser solamente atractiva. Debe ayudar a las personas a encontrar lo que necesitan, comprender qué hacer y completar sus objetivos con facilidad. En Impaktux conectamos diseño, estructura y experiencia de usuario para crear productos digitales intuitivos y coherentes con la identidad de cada marca.",
      deliverables: [
        "Investigación y definición de necesidades de usuario",
        "Arquitectura de información",
        "Diseño de flujos y wireframes",
        "Diseño de interfaces para web y aplicaciones móviles",
        "Sistemas de diseño y componentes visuales",
        "Validación de usabilidad y ajustes según el alcance",
      ],
      kpiValue: "UX/UI",
      kpiLabel: "Productos digitales intuitivos orientados a conversión",
    },
    marca: {
      eyebrow: "VISUALES QUE IMPACTAN",
      title: "Diseño gráfico",
      description:
        "No diseñamos solamente cómo se ve una marca. Construimos cómo se reconoce. Una marca sólida necesita una identidad que exprese su personalidad, transmita sus valores y mantenga coherencia en cada punto de contacto. Transformamos ideas de negocio en sistemas de identidad visual con propósito, carácter y posibilidades de crecimiento.",
      deliverables: [
        "Exploración y diagnóstico de marca",
        "Conceptualización y dirección creativa",
        "Diseño de logotipo y sus versiones",
        "Definición de paleta cromática y tipografías",
        "Diseño de identidad para marcas, empresas y eventos",
        "Creación de manuales y lineamientos de marca",
      ],
      kpiValue: "100%",
      kpiLabel: "Coherencia visual en cada punto de contacto",
    },
    eventos: {
      eyebrow: "ACTIVACIONES QUE MARCAN",
      title: "Organización de eventos",
      description:
        "Un evento es mucho más que una fecha en el calendario, es una oportunidad para conectar personas, comunicar una idea y convertir una marca en una experiencia tangible. Combinamos planeación, creatividad y coordinación para desarrollar experiencias presenciales y digitales alineadas con los objetivos de cada organización.",
      deliverables: [
        "Conceptualización y diseño de la experiencia",
        "Planeación y coordinación del evento",
        "Diseño de identidad gráfica y materiales de comunicación",
        "Coordinación de proveedores y recursos contratados",
        "Organización de cronogramas y necesidades operativas",
        "Acompañamiento durante la ejecución, según el alcance",
        "Evaluación posterior y recomendaciones",
      ],
      kpiValue: "BTL",
      kpiLabel: "Experiencias presenciales y digitales memorables",
    },
    automatizacion: {
      eyebrow: "PROCESOS COMERCIALES ORGANIZADOS",
      title: "Sistemas automatizados",
      description:
        "Menos tareas repetitivas. Más tiempo para hacer crecer tu negocio. Cuando la información está dispersa y el seguimiento depende exclusivamente de tareas manuales, las oportunidades comerciales pueden perderse. Implementamos soluciones de CRM y automatización para organizar contactos, estructurar procesos y facilitar el seguimiento de las oportunidades de venta.",
      deliverables: [
        "Diagnóstico y mapeo de procesos comerciales",
        "Selección y configuración de herramientas CRM",
        "Organización de contactos y etapas de venta",
        "Automatización de tareas y recordatorios",
        "Configuración de flujos de seguimiento comercial",
        "Integración de herramientas compatibles, según el proyecto",
        "Capacitación y documentación para los equipos",
      ],
      kpiValue: "CRM",
      kpiLabel: "Seguimiento estructurado de cada oportunidad comercial",
    },
  };

  const FALLBACK_LIST = Object.entries(FALLBACK_SERVICES).map(([id, s]) => ({
    id,
    ...s,
  }));

  function renderServices(list) {
    if (!servicePanel || !serviceTabsBar) return;
    if (!list.length) {
      serviceTabsBar.innerHTML = "";
      servicePanel.innerHTML = "";
      return;
    }
    // Ids seguros para enlazar cada pestaña con su panel (aria-labelledby)
    const tabId = (id) => "tab-" + String(id).replace(/[^\w-]/g, "-");
    serviceTabsBar.setAttribute("role", "tablist");
    serviceTabsBar.setAttribute("aria-label", "Servicios");
    servicePanel.setAttribute("role", "tabpanel");
    servicePanel.tabIndex = 0;
    serviceTabsBar.innerHTML = list
      .map(
        (s, i) =>
          `<button type="button" class="tab-btn${i === 0 ? " active" : ""}" data-service="${esc(s.id)}" role="tab" id="${esc(tabId(s.id))}" aria-selected="${i === 0}" aria-controls="service-panel" tabindex="${i === 0 ? 0 : -1}">${esc(s.title)}</button>`,
      )
      .join("");

    const show = (id) => {
      const item = list.find((s) => s.id === id) || list[0];
      servicePanel.setAttribute("aria-labelledby", tabId(item.id));
      servicePanel.innerHTML = `
      <div class="service-organized-grid">
        <div class="service-intro-col">
          ${item.eyebrow ? `<span class="stage-eyebrow">${esc(item.eyebrow)}</span>` : ""}
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.description)}</p>
          <div class="service-actions">
            <a href="contacto.html" class="btn btn-coral">Solicitar cotización</a>
            <a href="#planes" class="btn-service-link">Ver planes →</a>
          </div>
        </div>

        <div class="service-deliverables-card">
          <div class="deliverables-header">
            <h4>Lo que entregamos</h4>
          </div>
          <ul class="service-list">
            ${(item.deliverables || []).map((d) => `<li>${esc(d)}</li>`).join("")}
          </ul>
        </div>
      </div>
    `;
    };

    // Selecciona una pestaña: estado visual + estado para lectores de pantalla
    const selectTab = (btn, moveFocus) => {
      serviceTabsBar.querySelectorAll(".tab-btn").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (moveFocus) btn.focus();
      show(btn.dataset.service);
    };

    serviceTabsBar.onclick = (e) => {
      const btn = e.target.closest(".tab-btn");
      if (btn) selectTab(btn, false);
    };

    // Teclado: flechas, Inicio y Fin cambian de pestaña (patrón WAI-ARIA)
    serviceTabsBar.onkeydown = (e) => {
      const tabs = [...serviceTabsBar.querySelectorAll(".tab-btn")];
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown")
        next = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      selectTab(tabs[next], true);
    };
    show(list[0].id);
  }

  // =========================================================
  // 1b. PLANES (servicios.html)
  // =========================================================
  function renderPlans(list) {
    if (!plansGrid) return;
    plansGrid.innerHTML = list
      .map(
        (p) => `
      <article class="project-card" style="display: flex; flex-direction: column; justify-content: space-between;${p.destacado ? " border-color: var(--emotion-coral);" : ""}">
        <div>
          ${p.badge ? `<div class="project-badge"${p.destacado ? ' style="background: rgba(255, 107, 95, 0.14); color: var(--coral-text);"' : ""}>${esc(p.badge)}</div>` : ""}
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.description)}</p>
          <ul class="service-list" style="margin-bottom: 1.5rem">
            ${(p.features || []).map((f) => `<li style="color: var(--impact-ink)">${esc(f)}</li>`).join("")}
          </ul>
        </div>
        <div style="border-top: 1px solid rgba(21, 19, 43, 0.08); padding-top: 1rem">
          ${p.price ? `<strong style="display: block; font-size: 1.15rem; margin-bottom: 0.75rem">${esc(p.price)}</strong>` : ""}
          <a href="contacto.html" class="btn btn-coral btn-block">${esc(p.cta || "Elegir " + p.name)}</a>
        </div>
      </article>`,
      )
      .join("");
  }

  // =========================================================
  // 2. PORTAFOLIO Y FILTROS (portafolio.html)
  // =========================================================
  function renderPortfolio(pf) {
    if (!portfolioGrid || !filterBar || !pf) return;
    const cats = pf.categorias || [];
    const marcas = pf.marcas || [];
    const used = cats.filter((c) => marcas.some((m) => m.category === c.id));

    filterBar.innerHTML =
      `<button type="button" class="filter-btn active" data-filter="todos" aria-pressed="true">Todos</button>` +
      used
        .map(
          (c) =>
            `<button type="button" class="filter-btn" data-filter="${esc(c.id)}" aria-pressed="false">${esc(c.label)}</button>`,
        )
        .join("");

    portfolioGrid.innerHTML = marcas
      .map(
        (m) => `
      <article class="project-card" data-category="${esc(m.category)}">
        ${m.badge ? `<div class="project-badge">${esc(m.badge)}</div>` : ""}
        <h3>${esc(m.name)}</h3>
        <p>${esc(m.description)}</p>
        ${(m.metrics || []).length ? `<div class="project-metrics">${m.metrics.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      </article>`,
      )
      .join("");
  }

  // Filtros (funcionan con el contenido de respaldo y con el de la API)
  if (filterBar && portfolioGrid) {
    filterBar.setAttribute("role", "group");
    filterBar.setAttribute("aria-label", "Filtrar por categoría");

    // Aviso para lectores de pantalla: cuántos proyectos quedan visibles
    const filterStatus = document.createElement("p");
    filterStatus.className = "sr-only";
    filterStatus.setAttribute("role", "status");
    filterBar.insertAdjacentElement("afterend", filterStatus);

    filterBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      filterBar.querySelectorAll(".filter-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      const filter = btn.dataset.filter;
      let visibles = 0;
      portfolioGrid
        .querySelectorAll(".project-card[data-category]")
        .forEach((card) => {
          const show = filter === "todos" || card.dataset.category === filter;
          card.style.display = show ? "block" : "none";
          if (show) visibles++;
        });
      filterStatus.textContent =
        visibles === 1
          ? "Mostrando 1 proyecto"
          : `Mostrando ${visibles} proyectos`;
    });
  }

  // Opciones del select «¿Qué solución te interesa?»: salen del mismo contenido
  // que se edita en el admin, así nombres y precios nunca quedan desfasados
  const renderInterestOptions = (site) => {
    const servicios = (site.servicios || []).filter((s) => s.title);
    const planes = (site.planes || []).filter((p) => p.name);
    if (!servicios.length && !planes.length) return;
    const keep = interestSelect.value;
    const opt = (v) => `<option value="${esc(v)}">${esc(v)}</option>`;
    interestSelect.innerHTML =
      `<option value="" disabled>Elige una opción</option>` +
      (servicios.length
        ? `<optgroup label="Servicios">${servicios.map((s) => opt(s.title)).join("")}</optgroup>`
        : "") +
      (planes.length
        ? `<optgroup label="Planes">${planes
            .map((p) => opt(p.price ? `${p.name} (${p.price})` : p.name))
            .join("")}</optgroup>`
        : "");
    const stillThere = [...interestSelect.options].some((o) => o.value === keep);
    interestSelect.value = stillThere ? keep : "";
  };

  siteReady.then((site) => {
    // Con datos: se reemplaza el skeleton. Sin datos (API caída): vuelve el contenido de respaldo
    stopLoading(!site);
    if (interestSelect && site) renderInterestOptions(site);
    if (servicePanel)
      renderServices(site ? site.servicios || [] : FALLBACK_LIST);
    if (site) {
      renderPlans(site.planes || []);
      renderPortfolio(site.portafolio);
    }
  });

  // =========================================================
  // 4. FORMULARIO DE CONTACTO (contacto.html)
  // =========================================================
  // =========================================================
  // 4. FORMULARIO DE CONTACTO -> REDIRECCIÓN A WHATSAPP
  // =========================================================
  const contactForm = document.getElementById("contact-form");
  const formFeedback = document.getElementById("form-feedback");
  const WHATSAPP_NUMBER = "573102010967";

  if (contactForm && formFeedback) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const name = document.getElementById("name").value.trim();
      const company = document.getElementById("company").value.trim();
      const service = document.getElementById("service-interest").value;
      const goal = document.getElementById("goal").value;
      const message = document.getElementById("message").value.trim();

      const textLines = [
        `Hola *Impaktux*, quiero solicitar una cotización:`,
        ``,
        `• *Nombre:* ${name}`,
        `• *Marca / Empresa:* ${company}`,
        `• *Interés:* ${service}`,
        `• *Objetivo:* ${goal}`,
        message ? `• *Detalles:* ${message}` : null,
      ].filter(Boolean);

      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(textLines.join("\n"))}`;

      formFeedback.textContent =
        "✓ Abriendo WhatsApp con tu solicitud lista...";
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    });
  }
});
