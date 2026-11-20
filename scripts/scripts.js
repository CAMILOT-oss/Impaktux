// =========================================================
// 1. SERVICIOS 360° (Portafolio Impaktux)
// =========================================================
const servicesData = {
  redes: {
    tag: "COMUNICACIÓN Y COMUNIDAD",
    title: "Gestión de Redes Sociales",
    description:
      "Tu marca tiene algo que decir; hagamos que las personas quieran escucharla. Combinamos planificación, creatividad y diseño visual para construir una presencia coherente y fortalecer la relación con tu comunidad.",
    deliverables: [
      "Estrategia y planificación de contenidos",
      "Conceptualización creativa y diseño de piezas visuales",
      "Programación y gestión de publicaciones",
      "Redacción de textos y llamados a la acción con intención",
      "Manejo de pauta digital en Meta Ads",
      "Seguimiento de indicadores y recomendaciones de mejora",
    ],
  },
  uxui: {
    tag: "EXPERIENCIAS DIGITALES INTUITIVAS",
    title: "Diseño UX/UI Web y Móvil",
    description:
      "Una página web o aplicación no debería ser solamente atractiva: debe ayudar a las personas a encontrar lo que necesitan, comprender qué hacer y completar sus objetivos con facilidad.",
    deliverables: [
      "Investigación y definición de necesidades de usuario",
      "Arquitectura de información y diseño de flujos",
      "Wireframes y prototipos interactivos",
      "Diseño de interfaces para web y aplicaciones móviles",
      "Sistemas de diseño y componentes visuales coherentes",
      "Validación de usabilidad y ajustes según alcance",
    ],
  },
  grafico: {
    tag: "SISTEMAS DE IDENTIDAD VISUAL",
    title: "Diseño Gráfico y Branding",
    description:
      "No diseñamos solamente cómo se ve una marca: construimos cómo se reconoce. Transformamos ideas de negocio en sistemas de identidad visual con propósito, carácter y posibilidades de crecimiento.",
    deliverables: [
      "Exploración y diagnóstico de marca",
      "Conceptualización y dirección creativa",
      "Diseño de logotipo y versiones responsivas",
      "Definición de paleta cromática y tipografías",
      "Diseño de identidad para marcas, empresas y eventos",
      "Creación de manuales y lineamientos de marca",
    ],
  },
  eventos: {
    tag: "EXPERIENCIAS PRESENCIALES Y DIGITALES",
    title: "Organización de Eventos",
    description:
      "Un evento es mucho más que una fecha en el calendario: es una oportunidad para conectar personas, comunicar una idea y convertir una marca en una experiencia tangible.",
    deliverables: [
      "Conceptualización y diseño de la experiencia",
      "Planeación, cronogramas y coordinación operativa",
      "Diseño de identidad gráfica y materiales de comunicación",
      "Coordinación de proveedores y recursos contratados",
      "Acompañamiento presencial durante la ejecución",
      "Evaluación posterior y recomendaciones",
    ],
  },
  automatizacion: {
    tag: "CRM Y FLUJOS COMERCIALES (HIGHLEVEL)",
    title: "Sistemas Automatizados",
    description:
      "Menos tareas repetitivas y más tiempo para hacer crecer tu negocio. Implementamos soluciones de CRM y automatización para organizar contactos y evitar que se pierdan oportunidades comerciales.",
    deliverables: [
      "Diagnóstico y mapeo de procesos comerciales",
      "Selección y configuración de herramientas CRM (GoHighLevel)",
      "Organización de contactos y etapas del embudo de venta",
      "Automatización de tareas, mensajes y recordatorios",
      "Integración de herramientas compatibles según proyecto",
      "Capacitación y documentación para tus equipos",
    ],
  },
};

const servicePanel = document.getElementById("service-panel");
const tabButtons = document.querySelectorAll(".tab-btn");

function renderService(key) {
  const data = servicesData[key];
  if (!data || !servicePanel) return;

  servicePanel.innerHTML = `
    <div>
      <span class="label-tag">${data.tag}</span>
      <h3>${data.title}</h3>
      <p>${data.description}</p>
      <a href="#contacto" class="btn btn-coral select-service-cta">Solicitar cotización</a>
    </div>
    <div class="deliverables-box">
      <h4>Lo que entregamos</h4>
      <ul class="deliverables-list">
        ${data.deliverables.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    </div>
  `;
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderService(btn.dataset.service);
  });
});

renderService("redes");

// =========================================================
// 2. ARTÍCULOS DEL BLOG (Modal Interactivo)
// =========================================================
const blogArticles = [
  {
    category: "ESTRATEGIA 360°",
    title:
      "Por qué tener miles de impresiones no garantiza ventas (y cómo solucionarlo)",
    content: [
      "Muchas marcas invierten tiempo y presupuesto publicando todos los días en redes sociales, logrando alcance y likes, pero sin ver un impacto proporcional en sus ventas.",
      "El problema ocurre cuando se trata la comunicación como piezas sueltas y no como un sistema. Si un usuario hace clic en un anuncio o perfil, pero llega a un enlace confuso o a un chat sin respuesta rápida, la oportunidad se pierde.",
      "En Impaktux conectamos tres piezas clave: contenido con propósito, una experiencia web UX/UI clara que resuelva dudas al instante y un flujo comercial automatizado para dar seguimiento oportuno.",
    ],
  },
  {
    category: "DISEÑO UX/UI",
    title:
      "UX que convierte: 4 errores que frenan a tus clientes en tu página web",
    content: [
      "Una página web moderna no debe obligar al visitante a adivinar qué haces. En los primeros 5 segundos debe quedar claro qué problema resuelves, para quién y cuál es el siguiente paso.",
      "Los errores más frecuentes en PyMEs son: menús saturados, falta de jerarquía visual, ausencia de casos reales que respalden la promesa y formularios largos que generan fricción.",
      "Diseñar con enfoque UX significa guiar la mirada con contraste, ritmo tipográfico y llamados a la acción concretos.",
    ],
  },
  {
    category: "AUTOMATIZACIÓN & CRM",
    title:
      "Deja de perder cotizaciones en WhatsApp: cómo organizar tu embudo comercial",
    content: [
      "Cuando el seguimiento comercial depende de mensajes sueltos en el celular o notas manuales, decenas de clientes potenciales quedan sin respuesta después del primer contacto.",
      "Con herramientas CRM como GoHighLevel organizamos cada prospecto por etapa (nuevo lead, cotización enviada, en seguimiento, cerrado), activando recordatorios automáticos y respuestas inmediatas.",
      "Así tu equipo comercial dedica su energía a cerrar negocios mientras el sistema mantiene ordenada toda la operación.",
    ],
  },
];

const blogModal = document.getElementById("blog-modal");
const modalClose = document.getElementById("modal-close");
const modalCta = document.getElementById("modal-cta");

document.querySelectorAll(".blog-read-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const article = blogArticles[Number(btn.dataset.article)];
    if (!article || !blogModal) return;

    document.getElementById("modal-category").textContent = article.category;
    document.getElementById("modal-title").textContent = article.title;
    document.getElementById("modal-body").innerHTML = article.content
      .map((p) => `<p>${p}</p>`)
      .join("");

    blogModal.classList.add("open");
    blogModal.setAttribute("aria-hidden", "false");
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

if (modalCta && blogModal) {
  modalCta.addEventListener("click", () => blogModal.classList.remove("open"));
}

// =========================================================
// 3. FILTRO DE PORTAFOLIO & PRE-SELECCIÓN DE COTIZACIÓN
// =========================================================
const filterButtons = document.querySelectorAll(".filter-btn");
const caseCards = document.querySelectorAll(".case-card");

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const filter = btn.dataset.filter;
    caseCards.forEach((card) => {
      card.classList.toggle(
        "hidden",
        filter !== "all" && card.dataset.category !== filter,
      );
    });
  });
});

document.querySelectorAll(".select-plan-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const select = document.getElementById("interes");
    const chosen = btn.dataset.plan;
    if (!select || !chosen) return;

    const exists = Array.from(select.options).some((o) => o.value === chosen);
    if (!exists) {
      const opt = new Option(chosen, chosen);
      select.add(opt);
    }
    select.value = chosen;
  });
});

// =========================================================
// 4. FORMULARIO DE COTIZACIÓN -> WHATSAPP
// =========================================================
const contactForm = document.getElementById("contact-form");
const formFeedback = document.getElementById("form-feedback");

if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const empresa = document.getElementById("empresa").value.trim();
    const email = document.getElementById("email").value.trim();
    const etapa = document.getElementById("etapa").value;
    const interes = document.getElementById("interes").value;
    const mensaje = document.getElementById("mensaje").value.trim();

    const text =
      `Hola Impaktux, solicito una cotización personalizada:\n` +
      `• Nombre: ${nombre}\n` +
      `• Empresa: ${empresa} (${etapa})\n` +
      `• Correo: ${email}\n` +
      `• Solución de interés: ${interes}\n` +
      (mensaje ? `• Reto principal: ${mensaje}` : "");

    const url = `https://wa.me/573102010967?text=${encodeURIComponent(text)}`;
    formFeedback.textContent =
      "Abriendo WhatsApp con los datos de tu cotización...";
    window.open(url, "_blank", "noopener");
  });
}

// =========================================================
// 5. INTERACCIONES MODERNAS (Cursor Glow, Tilt 3D, Scroll Progress)
// =========================================================
const cursorGlow = document.getElementById("cursor-glow");
const scrollProgress = document.getElementById("scroll-progress");
const navbar = document.getElementById("navbar");
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

window.addEventListener("mousemove", (e) => {
  if (cursorGlow) {
    cursorGlow.style.left = `${e.clientX}px`;
    cursorGlow.style.top = `${e.clientY}px`;
  }
});

window.addEventListener("scroll", () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  if (scrollProgress && docHeight > 0) {
    scrollProgress.style.width = `${(scrollTop / docHeight) * 100}%`;
  }
  if (navbar) {
    navbar.classList.toggle("scrolled", scrollTop > 40);
  }
});

document.querySelectorAll(".tilt-card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
});

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", isOpen);
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("open"));
  });
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

document
  .querySelectorAll(".reveal")
  .forEach((el) => revealObserver.observe(el));
