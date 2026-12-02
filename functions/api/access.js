import {stripe,makeToken} from '../_lib.js';
export async function onRequestGet({request,env}){
  const u=new URL(request.url);const sid=u.searchParams.get('s')||'';
  if(!/^cs_(test|live)_/.test(sid))return Response.redirect(u.origin+'/sales.html',302);
  const s=await stripe(env,'GET','checkout/sessions/'+encodeURIComponent(sid)+'?expand[]=line_items');
  if(s.payment_status!=='paid')return Response.redirect(u.origin+'/sales.html',302);
  const email=(s.customer_details&&s.customer_details.email)||'buyer';
  let flags='';
  if(s.metadata&&s.metadata.bump==='1')flags+='b';
  if(s.customer){const l=await stripe(env,'GET','payment_intents?customer='+s.customer+'&limit=20');
    for(const pi of(l.data||[])){if(pi.status==='succeeded'&&pi.metadata){if(pi.metadata.offer==='upsell')flags+='u';if(pi.metadata.offer==='downsell')flags+='d';}}}
  const tok=await makeToken(env,email,flags);
  return new Response(null,{status:302,headers:{Location:u.origin+'/course.html','Set-Cookie':'bc_access='+tok+'; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax'}});
}
