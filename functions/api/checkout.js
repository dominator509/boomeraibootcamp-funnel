import {stripe} from '../_lib.js';
export async function onRequestPost({request,env}){
  let b={};try{b=await request.json()}catch(e){}
  const p={mode:'payment','line_items[0][price]':env.PRICE_COURSE,'line_items[0][quantity]':'1','payment_intent_data[setup_future_usage]':'off_session',customer_creation:'always',success_url:env.SITE_URL+'/upsell.html?s={CHECKOUT_SESSION_ID}',cancel_url:env.SITE_URL+'/checkout.html','metadata[bump]':b.bump?'1':'0','metadata[site]':'bootcamp','payment_intent_data[statement_descriptor_suffix]':'BOOMER AI','branding_settings[display_name]':'Boomer AI Boot Camp'};
  if(b.bump){p['line_items[1][price]']=env.PRICE_BUMP;p['line_items[1][quantity]']='1';}
  const s=await stripe(env,'POST','checkout/sessions',p,'2025-09-30.clover');
  return Response.json(s.url?{url:s.url}:{error:'stripe'},{status:s.url?200:500});
}
