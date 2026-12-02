import {sendEmail,nurtureEmails} from '../_emails.js';
// Gate: while the preview is in test, guide emails go only to the site owner's
// addresses. Live sends to real leads need SEND_TO_LEADS=1 (his go).
const ALLOWED_TEST=env=>String(env.ALLOWED_TEST_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
export async function onRequestPost({request,env,waitUntil}){
  let email='';
  try{email=String((await request.json()).email||'').trim().toLowerCase()}catch(e){}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return Response.json({ok:false},{status:400});
  if(!env.RESEND_API_KEY)return Response.json({ok:true});
  const ok=env.SEND_TO_LEADS==='1'||ALLOWED_TEST(env).includes(email);
  // Uniform response: do not reveal which addresses get real sends.
  if(!ok)return Response.json({ok:true});
  const site=env.SITE_URL||new URL(request.url).origin;
  const link=site+'/downloads/first-prompt-guide.pdf';
  const text='Here is your free guide: Your First AI Prompt, Step By Step.\n\n'+link+'\n\nIt walks you through one everyday task, start to finish: ask the AI for help, then check the answer before you use it. It takes about ten minutes.\n\nIf you have a question, just reply to this email and I will help.\n\nD. James Wiley\nBoomer AI Boot Camp\n'+(env.BRAND_POSTAL||'Spokane, Washington')+'';
  const g=await sendEmail(env,email,'Your free guide: Your First AI Prompt, Step By Step',text);
  // Schedule the nurture drip. Skip if this address already has one queued:
  // a re-opt-in must not stack a second drip, because overwriting the KV
  // entry would orphan the first batch (no way to cancel it on purchase).
  if(env.NURTURE){
    const key='n:'+email;
    const existing=await env.NURTURE.get(key).catch(()=>null);
    if(!existing){
      const ids=[];
      for(const m of nurtureEmails(site,email)){
        const s=await sendEmail(env,email,m.subject,m.text,m.at);
        if(s.ok&&s.id)ids.push(s.id);
      }
      // TTL must outlive the longest scheduled email (day 30) so a purchase
      // can still cancel the tail of the drip.
      if(ids.length)waitUntil(env.NURTURE.put(key,JSON.stringify(ids),{expirationTtl:2764800}));
    }
  }
  return Response.json({ok:g.ok},{status:g.ok?200:500});
}
