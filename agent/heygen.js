'use strict';
// Fase 2: envía el guion a HeyGen y consulta el estado (mismos endpoints del manual n8n de Felipe Garzón).
const E = process.env;
const base = () => E.HEYGEN_BASE || 'https://api.heygen.com';
const hd = () => { if (!E.HEYGEN_API_KEY) throw Object.assign(new Error('Falta HEYGEN_API_KEY en el .env. Mientras tanto copia el prompt y pégalo en app.heygen.com.'), { status: 400 }); return { 'X-Api-Key': E.HEYGEN_API_KEY, 'Content-Type': 'application/json' }; };

async function crearVideo({ avatar_id, voice_id, texto }) {
  if (!avatar_id || !voice_id || !texto) throw Object.assign(new Error('Faltan avatar_id, voice_id o guion.'), { status: 400 });
  const r = await fetch(base() + '/v2/video/generate', { method: 'POST', headers: hd(), body: JSON.stringify({
    caption: true, dimension: { width: 1080, height: 1920 }, // 9:16 para Reels, con subtítulos
    video_inputs: [{ character: { type: 'avatar', avatar_id, avatar_style: 'normal' }, voice: { type: 'text', input_text: texto.slice(0, 1500), voice_id } }] }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.data?.video_id) throw Object.assign(new Error('HeyGen: ' + (j.error?.message || j.message || r.status)), { status: 502 });
  return j.data.video_id;
}
async function estado(video_id) {
  const r = await fetch(base() + '/v1/video_status.get?video_id=' + encodeURIComponent(video_id), { headers: hd() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('HeyGen: ' + (j.message || r.status)), { status: 502 });
  return { status: j.data?.status, video_url: j.data?.video_url || null, error: j.data?.error || null };
}
module.exports = { crearVideo, estado };
