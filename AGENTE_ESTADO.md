# AGENTE_ESTADO — Hilo del proyecto (léeme primero al retomar)

> Si retomas en una conversación nueva, sube este archivo + la carpeta del proyecto y di: "continúa con la Fase 2 de AGENTE_ESTADO.md".
> Última actualización: 19-nov-2026 · Fase 1 completada · Fase 2 (HeyGen) implementada, probada solo contra un servidor simulado.

## 1. Qué se pidió (palabras del cliente, Impaktux)

- Login de administrador para la página web (HTML/CSS/JS).
- Agente de IA que: (a) genera el prompt, (b) busca la mejor opción de promocionar, (c) pasa el prompt a una app generadora de video (con el rostro del dueño o del equipo), (d) genera el prompt para crear un **influencer en Instagram**.
- Regla del influencer: si el emprendimiento quiere un **animal representativo**, se hace con el animal; si no, es una **persona**.
- Por ahora: avances, no el agente completo. No perder el hilo.

## 2. Decisiones técnicas (y por qué)

| Decisión                                                                                                                            | Motivo                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend Node.js **sin dependencias** (`server.js`)                                                                                  | Un login solo en JS del navegador no es seguro. Node 18+ trae `fetch` y `crypto`; no hay `npm install`.                                                         |
| Login: scrypt + cookie firmada HttpOnly/SameSite=Strict, 8 h, 5 intentos/15 min por IP                                              | Las claves y la contraseña nunca llegan al navegador.                                                                                                           |
| Claves (Gemini, HeyGen) solo en `.env` (ignorado por git)                                                                           | Seguridad.                                                                                                                                                      |
| LLM: Gemini, **modelo elegido automáticamente** (lista los modelos Flash de la clave con `ListModels`; `GEMINI_MODEL` vacío = auto) | Los manuales usan `gemini-2.5-flash` y `2.0-flash`, que Google ya retiró (error 404 en nov-2026). Reintenta 503 y salta al siguiente modelo si hay 404/429/403. |
| Regla animal/persona **forzada en código** (`agent.js`), no solo en el prompt                                                       | Un LLM puede ignorar una instrucción; el código no.                                                                                                             |
| Skill del agente en `agent/skill_marketing.txt`                                                                                     | Editable sin tocar código (patrón "skill" del Informe_Agente de Ollama).                                                                                        |
| Modo demo sin `GEMINI_API_KEY`                                                                                                      | Permite probar toda la interfaz sin gastar cuota.                                                                                                               |

## 3. Qué aprendimos de los manuales (carpeta AGENTES)

- **Manual_InfluencerBot / Presentación / Informe**: LLM (Gemini/Groq/Ollama) + contexto del negocio -> guion + caption + hashtags -> HeyGen -> Instagram.
- **Manual_Agentes_n8n_Felipe_v2**: Agente 2 = HeyGen `POST v2/video/generate` (1080x1920, subtítulos) + espera 10 s + `GET v1/video_status.get` en bucle hasta `completed` -> `data.video_url`. Agente 1 = sube a Cloudinary y publica con Graph API v23.0 (`/media` con `REELS`, luego `/media_publish`).
- **Manual de producción (Energy and Making)**: avatar HeyGen clonado de una persona real (video <=15 s, expresivo; "Copy Avatar Look ID" = `avatar_id`).
- **Dulcinet / Camilo / Panadería / Parrado**: variantes con D-ID, Flowise, Groq, BotPress, Make, OpenRouter. No se usan por ahora.
- Límites gratuitos: Gemini 250 gen/día; HeyGen 3 videos/mes con marca de agua; Instagram API 25 publicaciones/día; el token de Instagram expira cada 60 días; Meta exige URL pública del video.

## 4. Estado actual

### Hecho (Fase 1) — probado en local con curl en modo demo

- [x] `server.js`: sitio + login/logout + sesión + rutas protegidas + límite de intentos + lista blanca de archivos (`.env`, `server.js`, `agent/` no se sirven).
- [x] `admin/login.html`, `admin/panel.html`, `admin/panel.js`, `admin/admin.css` con la marca.
- [x] `agent/agent.js`: brief -> (investigación opcional con Google Search, `USE_SEARCH=true`) -> plan JSON: diagnóstico, opciones puntuadas, recomendada, personaje, **prompt_influencer**, **prompt_video**, guion, caption, hashtags, ajustes HeyGen.
- [x] Historial de planes en `data/plans/*.json`.
- [x] `scripts/setup.js` crea el `.env`.
- [x] **Fase 2 · HeyGen**: `agent/heygen.js` (`POST /v2/video/generate` 1080x1920 con subtítulos + `GET /v1/video_status.get`), rutas `/api/agent/video/:id` y tarjeta "Generar video en HeyGen" en el panel (pide `avatar_id` y `voice_id`, consulta cada 10 s). **Falta probar con `HEYGEN_API_KEY` real.**

### NO probado

- [ ] Llamada real a Gemini (el entorno de pruebas no tenía internet). Probar primero con una clave real; si el JSON viene con formato raro, ajustar `skill_marketing.txt`.
- [ ] `USE_SEARCH=true` (herramienta `google_search`).
- [ ] Revisión visual del panel en navegador.

## 5. Próximos pasos (Fase 2 en adelante)

1. ~~Enviar el prompt a HeyGen~~ HECHO, falta prueba real (`agent/heygen.js`): crear video con `avatar_id`/`voice_id` (mismos endpoints del manual n8n), polling hasta `completed`, guardar `video_url` en el plan. Botón "Generar video" en el panel. Requiere `HEYGEN_API_KEY` (la API puede no estar en plan gratuito; plan B: copiar el prompt a la web de HeyGen, como hace la Presentación).
2. **Avatares por cliente**: guardar `avatar_id` y `voice_id` por emprendimiento (dueño / equipo / mascota) en `data/clients.json`; consentimiento por escrito para clonar rostros.
3. **Imagen base del influencer**: conectar `prompt_influencer` a un generador de imágenes (animal o persona) y guardar la imagen de referencia para mantener consistencia.
4. **Publicar en Instagram**: subir MP4 a Cloudinary + Graph API (`/media` REELS -> `/media_publish`), con aprobación manual del admin antes de publicar. Recordatorio de renovar el token cada 60 días.
5. **Programación** (como el Agente 1 del manual n8n): cola de temas con estado y horario.
6. Más cuentas de admin / roles, y contraseña con cambio desde el panel.
7. Producción: HTTPS (proxy), `Secure` en la cookie, copias de `data/`.

## 6. Cómo correrlo

```
node scripts/setup.js     # una sola vez: usuario, contraseña y (opcional) GEMINI_API_KEY
node server.js            # http://localhost:3000   ·   admin: /admin
```

Live Server NO sirve para el admin (no ejecuta Node): usa `node server.js`.

## 7. Bitácora

- 19-nov-2026: la primera prueba real dio `Gemini 404` (modelo retirado). Se cambió a selección automática de modelo. Falta confirmar con la clave real del cliente cuál modelo quedó activo y que el JSON salga bien.
