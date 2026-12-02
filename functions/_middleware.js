import {readToken} from './_lib.js';
const GATED=[/^\/course(\.html)?$/,/^\/lesson-[\d-]+(\.html)?$/,/^\/certificate(\.html)?$/,/^\/downloads\/(course-kit|practice-workbook|week-one-workbook|prompt-cards)\.pdf$/,/^\/audio\/lesson-[\d-]+\.mp3$/,/^\/video\/lesson-[\d-]+\.(mp4|vtt)$/];
export async function onRequest(ctx){
  const url=new URL(ctx.request.url);
  let path;try{path=decodeURIComponent(url.pathname).replace(/\/+/g,'/')}catch(e){return new Response('bad request',{status:400})}
  if(GATED.some(r=>r.test(path))){
    const t=await readToken(ctx.env,ctx.request);
    if(!t)return Response.redirect(url.origin+'/sales.html',302);
    if(/week-one-workbook/.test(path)&&!/[ud]/.test(t.flags))return Response.redirect(url.origin+'/sales.html',302);
    if(/practice-workbook/.test(path)&&!/u/.test(t.flags))return Response.redirect(url.origin+'/sales.html',302);
    if(/prompt-cards/.test(path)&&!/b/.test(t.flags))return Response.redirect(url.origin+'/sales.html',302);
  }
  const r=await ctx.next();
  const h=new Headers(r.headers);h.set('X-Robots-Tag','noindex');
  h.set('X-Frame-Options','DENY');h.set('Content-Security-Policy',"frame-ancestors 'none'");
  if(/^\/video\/lesson-[\d-]+\.mp4$/.test(path)&&r.status===200){
    h.set('Accept-Ranges','bytes');h.set('Content-Type','video/mp4');
    const rg=(ctx.request.headers.get('range')||'').match(/^bytes=(\d*)-(\d*)$/);
    if(rg&&(rg[1]||rg[2])){
      const buf=await r.arrayBuffer();const n=buf.byteLength;
      let a=rg[1]?parseInt(rg[1],10):n-parseInt(rg[2],10),b=rg[1]&&rg[2]?parseInt(rg[2],10):n-1;
      if(a<0)a=0;if(b>=n)b=n-1;
      if(a>b||a>=n){h.set('Content-Range','bytes */'+n);return new Response(null,{status:416,headers:h});}
      h.set('Content-Range','bytes '+a+'-'+b+'/'+n);h.set('Content-Length',String(b-a+1));h.set('Cache-Control','private, no-store');
      return new Response(buf.slice(a,b+1),{status:206,headers:h});
    }
  }
  if(GATED.some(x=>x.test(path)))h.set('Cache-Control','private, no-store');
  return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});
}
