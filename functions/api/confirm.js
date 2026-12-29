import {sendEmail,nurtureEmails} from '../_emails.js';
// Second step of double opt-in. GET only shows a button, so mail scanners that
// open links cannot confirm for someone; the button POSTs.
const page=(title,body,status=200)=>new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'+title+'</title><link rel="stylesheet" href="/pro.css"></head><body><div class="hero"><div class="wrap center"><h1>'+title+'</h1>'+body+'</div></div></body></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
const bad=()=>page('This link has expired','<p><a class="btn" href="/optin">Ask for a new one</a></p>',400);
const token=request=>{const t=new URL(request.url).searchParams.get('t')||'';return /^[a-f0-9]{64}$/.test(t)?t:''};
export async function onRequestGet({request,env}){
  const t=token(request);
  if(!t||!env.NURTURE||!(await env.NURTURE.get('p:'+t)))return bad();
  return page('One tap to confirm','<form method="post" action="/api/confirm?t='+t+'"><button class="btn">YES, SEND MY FREE GUIDE</button></form>');
}
export async function onRequestPost({request,env,waitUntil}){
  const t=token(request);
  const email=t&&env.NURTURE?await env.NURTURE.get('p:'+t):null;
  if(!email)return bad();
  const site=env.SITE_URL||new URL(request.url).origin;
  const text='Here is your free guide: Your First AI Prompt, Step By Step.\n\n'+site+'/downloads/first-prompt-guide.pdf\n\nIt walks you through one everyday task, start to finish: ask the AI for help, then check the answer before you use it. It takes about ten minutes.\n\nIf you have a question, just reply to this email and I will help.\n\nD. James Wiley\nBoomer AI Boot Camp\n'+(env.BRAND_POSTAL||'Spokane, Washington');
  const g=await sendEmail(env,email,'Your free guide: Your First AI Prompt, Step By Step',text);
  if(!g.ok)return page('That did not send','<p>Please tap the link in your email again in a minute.</p>',502);
  await env.NURTURE.delete('p:'+t);
  // One drip per address: overwriting the KV entry would orphan the first batch.
  const key='n:'+email;
  if(!(await env.NURTURE.get(key).catch(()=>null))){
    const ids=[];
    for(const m of nurtureEmails(env,site,email)){
      const s=await sendEmail(env,email,m.subject,m.text,m.at);
      if(s.ok&&s.id)ids.push(s.id);
    }
    if(ids.length)waitUntil(env.NURTURE.put(key,JSON.stringify(ids),{expirationTtl:2764800}));
  }
  return page('You are in','<p>Your guide is on its way to your inbox.</p><p><a class="btn" href="/downloads/first-prompt-guide.pdf">DOWNLOAD THE FREE GUIDE (PDF)</a></p>');
}
