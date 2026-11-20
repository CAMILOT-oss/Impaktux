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
  });
});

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
// 2. GESTIÓN DE CONTENIDO Y CONTROL DE VERSIONES
// =========================================================
const VERSIONS_KEY = "impaktux_site_versions";

function getVersions() {
  try {
    return (
      JSON.parse(localStorage.getItem(VERSIONS_KEY)) || [
        {
          id: "v1.0",
          date: "2026-11-20 09:00",
          summary: "Versión inicial publicada de Impaktux",
          status: "Activa",
          data: {
            title:
              "Estrategia, creatividad y tecnología que generan impacto real.",
            sub: "Conectamos marketing 360°, diseño UX/UI y automatización con IA para escalar marcas en Colombia.",
            cta: "Solicitar cotización",
            wa: "+57 300 000 0000",
          },
        },
      ]
    );
  } catch {
    return [];
  }
}

function renderVersions() {
  const tbody = document.getElementById("versions-tbody");
  if (!tbody) return;
  const list = getVersions();
  tbody.innerHTML = list
    .map(
      (v, idx) => `
      <tr>
        <td><strong>${v.id}</strong></td>
        <td>${v.date}</td>
        <td>${v.summary}</td>
        <td><span class="session-badge">${v.status}</span></td>
        <td>
          <button type="button" class="btn-mini" onclick="restoreVersion(${idx})">Restaurar</button>
        </td>
      </tr>
    `,
    )
    .join("");
}

window.restoreVersion = function (index) {
  const v = getVersions()[index];
  if (!v) return;
  document.getElementById("cms-hero-title").value = v.data.title;
  document.getElementById("cms-hero-sub").value = v.data.sub;
  document.getElementById("cms-cta-text").value = v.data.cta;
  document.getElementById("cms-whatsapp").value = v.data.wa;
  document.getElementById("cms-status").textContent =
    `✓ Versión ${v.id} cargada en el editor de Contenido.`;
};

const contentForm = document.getElementById("content-form");
if (contentForm) {
  contentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const versions = getVersions().map((v) => ({ ...v, status: "Respaldo" }));
    const nextNum = `v1.${versions.length}`;
    versions.unshift({
      id: nextNum,
      date: new Date().toLocaleString("es-CO"),
      summary: `Actualización Hero: "${document.getElementById("cms-hero-title").value.slice(0, 38)}..."`,
      status: "Activa",
      data: {
        title: document.getElementById("cms-hero-title").value,
        sub: document.getElementById("cms-hero-sub").value,
        cta: document.getElementById("cms-cta-text").value,
        wa: document.getElementById("cms-whatsapp").value,
      },
    });
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(versions));
    renderVersions();
    document.getElementById("cms-status").textContent =
      `✓ Guardado como ${nextNum} en Versiones.`;
  });
}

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
    videoToolSelect.value = "HeyGen (Avatar & Lip-Sync)";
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
        <span class="chat-item-title">[${c.network || "IG"}] ${c.title}</span>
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
  document.getElementById("agent-brief-form").reset();
  updateFormatOptions();
  animalDetailGroup.classList.add("hidden");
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
      subjectLine = `@dueno_${biz.toLowerCase().replace(/\s+/g, "")} (rostro real del dueño/a de ${biz})`;
    } else if (mode === "persona-nosotras") {
      subjectLine = `@impaktux_host (presentadora del equipo Impaktux)`;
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

    const newEntry = {
      id: Date.now(),
      badge:
        requestedFormat === "gemini-auto"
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

// Enviar a n8n (incluye red social, formato y prompt)
async function postToN8n(action, payload) {
  const url = webhookInput ? webhookInput.value.trim() : "";
  const feedback = document.getElementById("n8n-feedback");
  if (!url) {
    feedback.textContent =
      "Pega arriba la URL de tu Webhook de n8n para enviar este contenido automáticamente.";
    return;
  }
  feedback.textContent = `Enviando flujo de ${payload.network || "contenido"} a n8n...`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        timestamp: new Date().toISOString(),
        ...payload,
      }),
    });
    const data = await res.json().catch(() => ({}));
    feedback.textContent =
      data.message ||
      `✓ Flujo de ${payload.network || "contenido"} ejecutado en n8n.`;
  } catch {
    feedback.textContent =
      "No se pudo conectar con n8n (verifica que el flujo esté activo y tenga CORS habilitado).";
  }
}

document.getElementById("send-n8n-btn")?.addEventListener("click", () => {
  if (!activeChat) return;
  postToN8n("generate_social_asset", activeChat);
});

document.getElementById("sync-content-n8n")?.addEventListener("click", () => {
  const latest = getVersions()[0];
  postToN8n("publish_site_content", latest);
});

function renderLibrary() {
  const grid = document.getElementById("library-grid");
  const chats = getChats();
  if (!grid) return;
  grid.innerHTML = chats.length
    ? chats
        .map(
          (c) => `
        <div class="editor-card">
          <span class="agent-tag">${c.badge || c.network}</span>
          <h4>${c.title}</h4>
          <p style="font-size:0.82rem;color:#666;margin:0.4rem 0 0.8rem;">${c.prompt.slice(0, 150)}...</p>
          <small style="color:#888;">${c.createdAt}</small>
        </div>
      `,
        )
        .join("")
    : `<p>Aún no hay contenido guardado en la biblioteca.</p>`;
}

renderChatHistory();
