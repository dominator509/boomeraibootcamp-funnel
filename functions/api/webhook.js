import {sign} from '../_lib.js';
import {sendEmail,cancelEmail,buyerEmails} from '../_emails.js';
const ALLOWED_TEST=env=>String(env.ALLOWED_TEST_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
function tseq(a,b){if(typeof a!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
async function verify(env,raw,hdr){
  const m={};(hdr||'').split(',').forEach(p=>{const i=p.indexOf('=');if(i>0)(m[p.slice(0,i)]=m[p.slice(0,i)]||[]).push(p.slice(i+1));});
  if(!m.t||!m.v1||!env.STRIPE_WEBHOOK_SECRET)return false;
  if(Math.abs(Date.now()/1000-Number(m.t[0]))>600)return false;
  const exp=await sign(env.STRIPE_WEBHOOK_SECRET,m.t[0]+'.'+raw);
  return m.v1.some(v=>tseq(v,exp));
}
export async function onRequestPost({request,env,waitUntil}){
  const raw=await request.text();
  if(!(await verify(env,raw,request.headers.get('stripe-signature'))))return new Response('bad signature',{status:400});
  let ev;try{ev=JSON.parse(raw)}catch(e){return new Response('bad',{status:400})}
  if(ev.type!=='checkout.session.completed')return new Response('ignored',{status:200});
  const s=ev.data.object;
  // Shared Stripe account: only act on sessions this funnel created.
  if(!s.metadata||s.metadata.site!=='bootcamp')return new Response('ignored',{status:200});
  // Stripe retries webhooks; process each event at most once. The marker is
  // written only after the sends succeed, so a failed run can be retried.
  if(env.NURTURE&&await env.NURTURE.get('e:'+ev.id).catch(()=>null))return new Response('dup',{status:200});
  const email=s.customer_details&&s.customer_details.email;
  if(!email||s.payment_status!=='paid'||!env.RESEND_API_KEY)return new Response('skipped',{status:200});
  // Gate: test-mode sessions only go to the DSW address; live sessions only when SEND_TO_BUYERS=1.
  const ok=s.livemode?env.SEND_TO_BUYERS==='1':ALLOWED_TEST(env).includes(email.toLowerCase());
  if(!ok)return new Response('held',{status:200});
  const site=env.SITE_URL||new URL(request.url).origin;
  const link=site+'/api/access?s='+encodeURIComponent(s.id);
  const text='Thank you for joining Boomer AI Boot Camp.\n\nYou can start right away. This link opens your lessons, and it works any time you want to come back:\n'+link+'\n\nKeep this email handy. If you have a question, just reply and I will help.\n\nYou are covered by our 30-day guarantee. If the course is not right for you, email us within 30 days for a full refund.\n\nD. James Wiley\nBoomer AI Boot Camp\n'+(env.BRAND_POSTAL||'Spokane, Washington')+'';
  const r=await sendEmail(env,email,'Your Boomer AI Boot Camp course is ready',text);
  // Stop any nurture emails still queued for this address: they just bought.
  let cancelled=0;
  if(env.NURTURE){
    const key='n:'+email.toLowerCase();
    const ids=await env.NURTURE.get(key,{type:'json'}).catch(()=>null);
    if(Array.isArray(ids)){
      for(const id of ids)if(await cancelEmail(env,id))cancelled++;
      waitUntil(env.NURTURE.delete(key));
    }
  }
  // Queue the buyer onboarding sequence (days 1-24, six emails).
  let scheduled=0;
  for(const m of buyerEmails(env,site,s.id,email)){
    const q=await sendEmail(env,email,m.subject,m.text,m.at);
    if(q.ok)scheduled++;
  }
  if(env.NURTURE&&r.ok)waitUntil(env.NURTURE.put('e:'+ev.id,'1',{expirationTtl:2592000}));
  return new Response(r.ok?('sent scheduled='+scheduled+' cancelled='+cancelled):'send failed',{status:r.ok?200:500});
}
