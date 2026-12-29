import {sendEmail} from '../_emails.js';
// Gate: while the preview is in test, guide emails go only to the site owner's
// addresses. Live sends to real leads need SEND_TO_LEADS=1 (his go).
const ALLOWED_TEST=env=>String(env.ALLOWED_TEST_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
export async function onRequestPost({request,env}){
  let email='';
  try{email=String((await request.json()).email||'').trim().toLowerCase()}catch(e){}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return Response.json({ok:false},{status:400});
  if(!env.RESEND_API_KEY)return Response.json({ok:true});
  const ok=env.SEND_TO_LEADS==='1'||ALLOWED_TEST(env).includes(email);
  // Uniform response: do not reveal which addresses get real sends.
  if(!ok)return Response.json({ok:true});
  // Double opt-in: nothing but the confirm link goes out until it is used.
  if(!env.NURTURE)return Response.json({ok:false},{status:500});
  if(await env.NURTURE.get('n:'+email))return Response.json({ok:true}); // already confirmed
  if(await env.NURTURE.get('pw:'+email))return Response.json({ok:true}); // just sent
  const site=env.SITE_URL||new URL(request.url).origin;
  const token=crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'');
  await env.NURTURE.put('p:'+token,email,{expirationTtl:604800});
  const text='Tap this link to confirm your email, and I will send your free guide:\n\n'+site+'/api/confirm?t='+token+'\n\nThe link works for 7 days. If you did not ask for it, ignore this email and nothing else will happen.\n\nD. James Wiley\nBoomer AI Boot Camp\n'+(env.BRAND_POSTAL||'Spokane, Washington');
  const g=await sendEmail(env,email,'Please confirm your email',text);
  if(g.ok)await env.NURTURE.put('pw:'+email,'1',{expirationTtl:120});
  return Response.json({ok:g.ok},{status:g.ok?200:500});
}
