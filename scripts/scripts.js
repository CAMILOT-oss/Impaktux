document.addEventListener("DOMContentLoaded", () => {
  // =========================================================
  // 1. PESTAÑAS INTERACTIVAS DE LOS 5 SERVICIOS (servicios.html)
  // =========================================================
  const SERVICES_DATA = {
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

  const servicePanel = document.getElementById("service-panel");
  const serviceTabs = document.querySelectorAll(".tab-btn");

  function renderService(key) {
    if (!servicePanel) return;
    const item = SERVICES_DATA[key] || SERVICES_DATA.redes;
    servicePanel.innerHTML = `
      <div class="service-organized-grid">
        <div class="service-intro-col">
          <span class="stage-eyebrow">${item.eyebrow}</span>
          <h3>${item.title}</h3>
          <p>${item.description}</p>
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
            ${item.deliverables.map((d) => `<li>${d}</li>`).join("")}
          </ul>
        </div>
      </div>
    `;
  }

  if (serviceTabs.length > 0 && servicePanel) {
    renderService("redes");
    serviceTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        serviceTabs.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderService(btn.dataset.service);
      });
    });
  }

  // =========================================================
  // 2. FILTROS DE PORTAFOLIO (portafolio.html)
  // =========================================================
  const filterBtns = document.querySelectorAll(".filter-btn");
  const projectCards = document.querySelectorAll(
    ".project-card[data-category]",
  );

  if (filterBtns.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const filter = btn.dataset.filter;

        projectCards.forEach((card) => {
          const match = filter === "todos" || card.dataset.category === filter;
          card.style.display = match ? "block" : "none";
        });
      });
    });
  }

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
