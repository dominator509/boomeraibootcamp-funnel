import {stripe} from '../_lib.js';
export async function onRequestPost({request,env}){
  let b={};try{b=await request.json()}catch(e){}
  const offer=b.offer==='downsell'?'downsell':'upsell';
  const amount=offer==='downsell'?env.AMOUNT_DOWNSELL:env.AMOUNT_UPSELL;
  if(!/^cs_(test|live)_/.test(b.session||''))return Response.json({ok:false},{status:400});
  const s=await stripe(env,'GET','checkout/sessions/'+encodeURIComponent(b.session)+'?expand[]=payment_intent');
  if(s.payment_status!=='paid'||!s.customer||!s.payment_intent)return Response.json({ok:false},{status:400});
  // One-click is only valid in the minutes right after checkout. The session
  // id travels in email as the access link; without this window, anyone
  // holding an old link could trigger a charge on the buyer's saved card.
  if(!s.created||Math.abs(Date.now()/1000-s.created)>1800)return Response.json({ok:false,expired:true},{status:400});
  const prior=await stripe(env,'GET','payment_intents?customer='+s.customer+'&limit=20');
  if((prior.data||[]).some(p=>p.status==='succeeded'&&p.metadata&&p.metadata.offer===offer))return Response.json({ok:true,already:true});
  const pm=s.payment_intent.payment_method;
  // Idempotency-Key: a retried request can never create a second charge.
  const pi=await stripe(env,'POST','payment_intents',{amount:String(amount),currency:'usd',customer:s.customer,payment_method:pm,off_session:'true',confirm:'true',statement_descriptor_suffix:'BOOMER AI','metadata[offer]':offer,'metadata[session]':b.session},null,'pi_'+b.session+'_'+offer);
  return Response.json({ok:pi.status==='succeeded'},{status:pi.status==='succeeded'?200:402});
}
