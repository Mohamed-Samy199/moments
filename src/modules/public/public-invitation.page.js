import { Router } from 'express';
import { getPublishedInvitationBySlug } from '../invitations/invitations.service.js';

const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const THEMES = {
  elegant_romantic: {bg:'#140b10',card:'#2a1120',text:'#f7ead9',muted:'#d8bfa5',accent:'#c9a24b',btn:'#c9a24b',btnText:'#2a1120'},
  minimal_modern: {bg:'#e9e0d5',card:'#f7f2ec',text:'#2b2118',muted:'#6b5d4f',accent:'#8a6a4f',btn:'#2b2118',btnText:'#fff'},
  birthday_celebration: {bg:'#ffd9a8',card:'#fff7fa',text:'#5b2140',muted:'#8a4a68',accent:'#c2416b',btn:'#c2416b',btnText:'#fff'},
};
export function renderInvitationPage(event) {
  const t = THEMES[event.templateId] || THEMES.elegant_romantic;
  const date = event.eventDate ? new Date(event.eventDate).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}) : '';
  const cover = event.coverImagePath ? `<img class="cover" src="${esc(event.coverImagePath)}" alt="">` : '';
  const maps = event.mapsUrl ? `<a class="btn" href="${esc(event.mapsUrl)}" target="_blank" rel="noopener">📍 الموقع على الخريطة</a>` : '';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(event.title)} — Moments</title><meta property="og:title" content="${esc(event.title)}"><meta property="og:description" content="${esc(event.description||'دعوة مناسبة')}">${event.coverImagePath?`<meta property="og:image" content="${esc(event.coverImagePath)}">`:''}
<style>body{margin:0;font-family:system-ui;background:${t.bg};color:${t.text};display:flex;justify-content:center;padding:24px 16px}.card{max-width:520px;width:100%;background:${t.card};border-radius:28px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.12);text-align:center}.cover{width:100%;height:280px;object-fit:cover}.body{padding:32px 24px 40px}.hosts{color:${t.accent};letter-spacing:1px}h1{font-size:34px;margin:10px 0}.meta{color:${t.muted};line-height:1.9}.btn{display:inline-block;margin-top:20px;background:${t.btn};color:${t.btnText};padding:14px 28px;border-radius:999px;text-decoration:none}.brand{margin-top:28px;color:${t.accent};font-size:13px}</style></head>
<body><main class="card">${cover}<div class="body"><div class="hosts">${esc(event.hostNames||'')}</div><h1>${esc(event.title)}</h1>
<p class="meta">${esc(event.description||'')}</p><p class="meta">📅 ${esc(date)}${event.eventTime?` — ${esc(event.eventTime)}`:''}<br>${event.venueName?`🏛️ ${esc(event.venueName)}<br>`:''}${esc(event.venueAddress||'')}</p>
${maps}<div class="brand">Moments ✨</div></div></main></body></html>`;
}
const router = Router();
router.get('/i/:publicSlug', async (req,res,next)=>{
  try { const {event} = await getPublishedInvitationBySlug(req.params.publicSlug);
    res.type('html').send(renderInvitationPage(event));
  } catch(e){ if(e.statusCode===404||e.status===404) return res.status(404).type('html').send('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><body style="font-family:system-ui;text-align:center;padding:60px"><h1>الدعوة غير متاحة</h1><p>الرابط غير صحيح أو الدعوة غير منشورة.</p></body></html>'); next(e); }
});
export default router;
