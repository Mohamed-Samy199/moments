import { Router } from 'express';
import { getPublishedInvitationBySlug } from '../invitations/invitations.service.js';

const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const THEMES = {
  elegant_romantic: {bg:'#140b10',card:'#2a1120',text:'#f7ead9',muted:'#d8bfa5',accent:'#c9a24b',btn:'#c9a24b',btnText:'#2a1120'},
  minimal_modern: {bg:'#e9e0d5',card:'#f7f2ec',text:'#2b2118',muted:'#6b5d4f',accent:'#8a6a4f',btn:'#2b2118',btnText:'#fff'},
  birthday_celebration: {bg:'#ffd9a8',card:'#fff7fa',text:'#5b2140',muted:'#8a4a68',accent:'#c2416b',btn:'#c2416b',btnText:'#fff'},
};

// Plain HTML form (no JavaScript, so the strict helmet CSP stays intact);
// it posts urlencoded to the public RSVP endpoint, which answers form
// submissions with renderRsvpThanksPage below.
function renderRsvpForm(publicSlug) {
  return `<form class="rsvp" method="post" action="/api/public/invitations/${esc(publicSlug)}/rsvps">
<h2>تأكيد الحضور</h2>
<label>الاسم<input name="guestName" required maxlength="100" autocomplete="name" placeholder="اسمك"></label>
<label>هل ستحضر؟<select name="status"><option value="attending">سأحضر</option><option value="maybe">ربما</option><option value="declined">لن أستطيع الحضور</option></select></label>
<label>عدد الحضور<input name="guestsCount" type="number" min="1" max="20" value="1" inputmode="numeric"></label>
<label>رقم الهاتف (اختياري)<input name="phone" type="tel" maxlength="30" autocomplete="tel" dir="ltr" placeholder="+20 ..."></label>
<label>رسالة (اختياري)<textarea name="message" maxlength="500" rows="3" placeholder="كلمة لأصحاب المناسبة"></textarea></label>
<button class="btn" type="submit">إرسال التأكيد</button>
</form>`;
}
export function renderRsvpThanksPage(publicSlug) {
  const t = THEMES.elegant_romantic;
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>تم استلام تأكيدك — Moments</title>
<style>body{margin:0;font-family:system-ui;background:${t.bg};color:${t.text};display:flex;justify-content:center;padding:24px 16px}.card{max-width:520px;width:100%;background:${t.card};border-radius:28px;box-shadow:0 20px 50px rgba(0,0,0,.12);text-align:center;padding:48px 24px}.btn{display:inline-block;margin-top:20px;background:${t.btn};color:${t.btnText};padding:14px 28px;border-radius:999px;text-decoration:none}.brand{margin-top:28px;color:${t.accent};font-size:13px}.rsvp{margin-top:36px;text-align:right}.rsvp h2{text-align:center;color:${t.accent}}.rsvp label{display:block;font-size:14px;color:${t.muted};margin-bottom:14px}.rsvp input,.rsvp select,.rsvp textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px;border-radius:12px;border:1px solid ${t.muted};background:transparent;color:${t.text};font:inherit}.rsvp option{color:#222}.rsvp button.btn{display:block;width:100%;border:0;cursor:pointer;font:inherit}</style></head>
<body><main class="card"><h1>شكرًا لك 🎉</h1><p>تم استلام تأكيد حضورك بنجاح.</p>
<a class="btn" href="/i/${esc(publicSlug)}">العودة إلى الدعوة</a><div class="brand">Moments ✨</div></main></body></html>`;
}
export function renderInvitationPage(event, publicSlug) {
  const t = THEMES[event.templateId] || THEMES.elegant_romantic;
  const date = event.eventDate ? new Date(event.eventDate).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}) : '';
  const cover = event.coverImagePath ? `<img class="cover" src="${esc(event.coverImagePath)}" alt="">` : '';
  const maps = event.mapsUrl ? `<a class="btn" href="${esc(event.mapsUrl)}" target="_blank" rel="noopener">📍 الموقع على الخريطة</a>` : '';
  const rsvp = publicSlug ? renderRsvpForm(publicSlug) : '';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(event.title)} — Moments</title><meta property="og:title" content="${esc(event.title)}"><meta property="og:description" content="${esc(event.description||'دعوة مناسبة')}">${event.coverImagePath?`<meta property="og:image" content="${esc(event.coverImagePath)}">`:''}
<style>body{margin:0;font-family:system-ui;background:${t.bg};color:${t.text};display:flex;justify-content:center;padding:24px 16px}.card{max-width:520px;width:100%;background:${t.card};border-radius:28px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.12);text-align:center}.cover{width:100%;height:280px;object-fit:cover}.body{padding:32px 24px 40px}.hosts{color:${t.accent};letter-spacing:1px}h1{font-size:34px;margin:10px 0}.meta{color:${t.muted};line-height:1.9}.btn{display:inline-block;margin-top:20px;background:${t.btn};color:${t.btnText};padding:14px 28px;border-radius:999px;text-decoration:none}.brand{margin-top:28px;color:${t.accent};font-size:13px}.rsvp{margin-top:36px;text-align:right}.rsvp h2{text-align:center;color:${t.accent}}.rsvp label{display:block;font-size:14px;color:${t.muted};margin-bottom:14px}.rsvp input,.rsvp select,.rsvp textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px;border-radius:12px;border:1px solid ${t.muted};background:transparent;color:${t.text};font:inherit}.rsvp option{color:#222}.rsvp button.btn{display:block;width:100%;border:0;cursor:pointer;font:inherit}</style></head>
<body><main class="card">${cover}<div class="body"><div class="hosts">${esc(event.hostNames||'')}</div><h1>${esc(event.title)}</h1>
<p class="meta">${esc(event.description||'')}</p><p class="meta">📅 ${esc(date)}${event.eventTime?` — ${esc(event.eventTime)}`:''}<br>${event.venueName?`🏛️ ${esc(event.venueName)}<br>`:''}${esc(event.venueAddress||'')}</p>
${maps}${rsvp}<div class="brand">Moments ✨</div></div></main></body></html>`;
}
const router = Router();
router.get('/i/:publicSlug', async (req,res,next)=>{
  try { const {event, invitation} = await getPublishedInvitationBySlug(req.params.publicSlug);
    res.type('html').send(renderInvitationPage(event, invitation.publicSlug));
  } catch(e){ if(e.statusCode===404||e.status===404) return res.status(404).type('html').send('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><body style="font-family:system-ui;text-align:center;padding:60px"><h1>الدعوة غير متاحة</h1><p>الرابط غير صحيح أو الدعوة غير منشورة.</p></body></html>'); next(e); }
});
export default router;
