document.addEventListener("DOMContentLoaded", () => {
  // =========================================================
  // CONTENIDO EDITABLE DESDE EL PANEL ADMIN (servicios, planes y portafolio)
  // Se lee de /api/site. Si la API no responde, queda el contenido de respaldo.
  // =========================================================
  const esc = (v) =>
    String(v == null ? "" : v).replace(
      /[&<>"']/g,
      (c) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  const servicePanel = document.getElementById("service-panel");
  const serviceTabsBar = document.querySelector(".service-tabs");
  const plansGrid = document.getElementById("plans-grid");
  const filterBar = document.getElementById("filter-bar");
  const portfolioGrid = document.getElementById("portfolio-grid");

  // Oculta el contenido de respaldo mientras llega el contenido real (evita parpadeos)
  const hideable = [plansGrid, filterBar, portfolioGrid].filter(Boolean);
  hideable.forEach((el) => (el.style.visibility = "hidden"));
  const showAll = () => hideable.forEach((el) => (el.style.visibility = ""));

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  const siteReady = fetch("/api/site", { signal: ctrl.signal })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => clearTimeout(timer));

  // =========================================================
  // 1. PESTAÑAS INTERACTIVAS DE LOS SERVICIOS (servicios.html)
  // =========================================================
  const FALLBACK_SERVICES = {
    redes: {
      eyebrow: "COMUNICACIÓN Y COMUNIDAD",
      title: "Gestión Redes Sociales",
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
      title: "Diseño Gráfico",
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
      title: "Organización de Eventos",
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
      title: "Sistemas Automatizados",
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
    serviceTabsBar.innerHTML = list
      .map(
        (s, i) =>
          `<button type="button" class="tab-btn${i === 0 ? " active" : ""}" data-service="${esc(s.id)}" role="tab">${esc(s.title)}</button>`,
      )
      .join("");

    const show = (id) => {
      const item = list.find((s) => s.id === id) || list[0];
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

    serviceTabsBar.onclick = (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      serviceTabsBar
        .querySelectorAll(".tab-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      show(btn.dataset.service);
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
          ${p.badge ? `<div class="project-badge"${p.destacado ? ' style="background: rgba(255, 107, 95, 0.14); color: var(--emotion-coral);"' : ""}>${esc(p.badge)}</div>` : ""}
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
      `<button type="button" class="filter-btn active" data-filter="todos">Todos</button>` +
      used
        .map(
          (c) =>
            `<button type="button" class="filter-btn" data-filter="${esc(c.id)}">${esc(c.label)}</button>`,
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
    filterBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      filterBar
        .querySelectorAll(".filter-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      const filter = btn.dataset.filter;
      portfolioGrid.querySelectorAll(".project-card[data-category]").forEach((card) => {
        card.style.display =
          filter === "todos" || card.dataset.category === filter ? "block" : "none";
      });
    });
  }

  siteReady.then((site) => {
    if (servicePanel) renderServices(site ? site.servicios || [] : FALLBACK_LIST);
    if (site) {
      renderPlans(site.planes || []);
      renderPortfolio(site.portafolio);
    }
    showAll();
  });

  // =========================================================
  // 3. MODAL DE ARTÍCULOS DEL BLOG (blog.html)
  // =========================================================
  const ARTICLES = {
    impresiones: {
      tag: "ESTRATEGIA 360°",
      title:
        "Por qué una marca no crece solo por buenas redes (y cómo coordinar tu sistema)",
      body: `<p style="margin:1rem 0;">Tu negocio es un sistema. Publicar contenido atractivo es el primer paso, pero si no existe coherencia entre tu identidad visual, tu experiencia digital y tu seguimiento comercial, las oportunidades se diluyen.</p>
             <p>Cuando conectas Marca, Comunidad, Experiencia Digital y CRM alrededor de un mismo objetivo, cada acción suma al crecimiento real del negocio.</p>`,
    },
    ux: {
      tag: "DISEÑO UX/UI",
      title:
        "UX que convierte: 4 errores que frenan a tus clientes en tu página web",
      body: `<p style="margin:1rem 0;">1. Mensajes poco claros que no explican el valor de la marca en los primeros segundos.<br>2. Arquitectura desordenada que dificulta encontrar servicios o productos.<br>3. Formularios de contacto extensos o escondidos.<br>4. Interfaces no adaptadas a navegación móvil.</p>
             <p>Diseñar pensando en la facilidad de uso del cliente transforma visitas en conversaciones comerciales.</p>`,
    },
    whatsapp: {
      tag: "SISTEMAS & CRM",
      title:
        "Deja de perder oportunidades por información dispersa: cómo estructurar tu CRM",
      body: `<p style="margin:1rem 0;">Cuando los prospectos llegan por distintos canales y el seguimiento depende solo de recordatorios manuales, muchas cotizaciones quedan sin respuesta oportuna.</p>
             <p>Un sistema CRM bien configurado organiza cada contacto por etapa de venta, programa recordatorios y brinda visibilidad completa al equipo comercial.</p>`,
    },
  };

  const blogModal = document.getElementById("blog-modal");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  document.querySelectorAll(".blog-read-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const art = ARTICLES[btn.dataset.article];
      if (!art || !blogModal || !modalBody) return;
      modalBody.innerHTML = `
        <span class="blog-tag">${art.tag}</span>
        <h2 style="font-size:1.5rem;margin-bottom:0.5rem;">${art.title}</h2>
        ${art.body}
      `;
      blogModal.classList.add("open");
    });
  });

  if (modalClose && blogModal) {
    modalClose.addEventListener("click", () =>
      blogModal.classList.remove("open"),
    );
    blogModal.addEventListener("click", (e) => {
      if (e.target === blogModal) blogModal.classList.remove("open");
    });
  }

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
