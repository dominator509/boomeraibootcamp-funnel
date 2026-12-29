// Shared Resend helpers + follow-up sequences. Pro format: two subject variants
// (picked deterministically per address), hidden preview text, one CTA, plain
// voice, compliant footer (postal address + reply-to-stop) on marketing sends.
import {LEAD_DRIP,BUYER_WEEKS} from './_year.js';
const FROM='Boomer AI Boot Camp <hello@boomeraibootcamp.com>';
const REPLY='hello@boomeraibootcamp.com';
const SIG=env=> '\n\nD. James Wiley\nBoomer AI Boot Camp\n'+(env.BRAND_POSTAL||'Spokane, Washington');
const LEAD_FOOT='\n\nYou are getting this because you asked for my free AI guide. To stop these emails, reply with the word stop and I will remove you.';
const BUYER_FOOT='\n\nYou are getting this because you bought Boomer AI Boot Camp. Questions? Just reply.';

function pick(to,a,b){let h=0;for(const c of to)h=(h+c.charCodeAt(0))%997;return h%2?b:a;}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;');}
export async function sendEmail(env,to,subject,text,scheduledAt,preview){
  const body={from:FROM,reply_to:REPLY,to:[to],subject,text};
  if(scheduledAt)body.scheduled_at=scheduledAt;
  if(preview)body.html='<div style="display:none;max-height:0;overflow:hidden">'+esc(preview)+'</div>'+esc(text).replace(/\n/g,'<br>');
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  return {ok:r.ok,id:j.id};
}
export async function cancelEmail(env,id){
  // The sending key is restricted to sends, so cancellation uses its own key.
  const k=env.RESEND_CANCEL_KEY||env.RESEND_API_KEY;
  const r=await fetch('https://api.resend.com/emails/'+id+'/cancel',{method:'POST',headers:{Authorization:'Bearer '+k}});
  return r.ok;
}
const inDays=n=>new Date(Date.now()+n*86400000).toISOString();

// Lead drip, days 1-30 after opt-in. Cancels on purchase (IDs in KV).
// Weeks 5-52 live in _year.js (LEAD_WEEKLY) for the weekly letter.
export function nurtureEmails(env,site,to){
  const sales=site+'/sales',taster=site+'/taster-1';
  const first=[
    {d:1,a:'Am I too old to learn this?',b:'The question I hear most, answered',p:'Straight answer inside, no hype.',
     t:'That is the question I hear most, so let me answer it straight.\n\nNo. I built this class for people in their 60s, 70s and 80s, and most of the people I made it for had never opened an AI app before.\n\nThe course moves slowly on purpose. Every lesson is a short video where you watch me do one small thing, then you do the same thing on your own screen. Plain words, no rush, and you can replay any lesson as many times as you like.\n\nSee how the class works: '+sales},
    {d:3,a:'Watch a full lesson before you decide',b:'Four real lessons, free, no sign-up',p:'Same pace, same plain words as the course.',
     t:'Reading about the class only tells you so much. So watch a lesson instead.\n\nI put four complete lessons on the site, free, with no sign-up: '+taster+'\n\nThat is the real course: the same pace, the same plain words, the same kind of everyday task.\n\nIf it feels right, the full class is 66 short lessons for $49, covered by a 30-day guarantee: '+sales},
    {d:5,a:'How the 30-day guarantee works',b:'What if it is not right for me?',p:'Every cent back, one email, no forms.',
     t:'A fair question: what if the class is not right for me?\n\nHere is the whole policy. Buy the class, try it, and if it is not right for you, email me within 30 days. I refund every cent, including any add-ons you picked up. No forms, no phone calls, no explaining yourself.\n\nI can offer that because the class works when you take it one lesson at a time.\n\nTake a look: '+sales+'\n\nAny other question on your mind? Reply to this email and I will answer it myself.'},
  ];
  const all=first.concat(LEAD_DRIP.map(m=>({d:m.d,a:m.a,b:m.b,p:m.p,t:m.t.replace('{sales}',sales).replace('{taster}',taster)})));
  return all.map(m=>({at:inDays(m.d),subject:pick(to,m.a,m.b),preview:m.p,text:m.t+SIG(env)+LEAD_FOOT}));
}

// Buyer onboarding, days 1-24 after purchase. {link} is their access link.
// Months 2-12 live in _year.js (BUYER_MONTHLY) for the monthly letter.
export function buyerEmails(env,site,sessionId,to){
  const link=site+'/api/access?s='+encodeURIComponent(sessionId);
  const first=[
    {d:1,a:'Lesson 1.1 takes nine minutes',b:'Nine minutes tonight, that is all',p:'Watch one, do one, reply if stuck.',
     t:'Welcome aboard again. Tonight, give the course nine minutes.\n\nOpen your lessons here: '+link+'\n\nWatch Lesson 1.1. It shows you one real task, start to finish: asking an AI to help with an everyday email, then checking the answer before you use it.\n\nThen try it once yourself. The exact words to type are right there in the lesson.\n\nIf anything gets in your way, reply and tell me where you got stuck. I read every note.'},
    {d:3,a:'The one habit that keeps you safe',b:'Ask, read, check. The check is the skill',p:'Three questions before you use any answer.',
     t:'By now you have seen the pattern in every lesson: ask, then check.\n\nThe checking is the part that protects you. AI is a helpful assistant that sometimes gets things wrong with total confidence. A wrong dinner plan costs you a shrug. A wrong answer about a bank message costs real money.\n\nSo before you use any answer, ask yourself three things. Is it right? Is it clear? Would I act on it?\n\nLessons 2.1 to 2.5 build this habit step by step: '+link},
    {d:7,a:'One week in: how is it going?',b:'A check-in, plus your guarantee in plain words',p:'Reply and tell me your most useful lesson.',
     t:'You joined Boomer AI Boot Camp a week ago.\n\nIf you have finished the first two sections, you have done the hard part: you have an AI helping with real tasks, and you know how to check its work.\n\nIf life got busy, no problem. Your lessons do not expire. Pick up at Lesson 1.1 any evening: '+link+'\n\nOne reminder: your 30-day guarantee is still running. If the course is not right for you, reply within 30 days of your purchase and I will refund you in full.\n\nWhat has been the most useful lesson so far? Hit reply and tell me. It helps me make the next ones better.'},
  ];
  const all=first.concat(BUYER_WEEKS.map(m=>({d:m.w*7-4,a:m.a,b:m.b,p:m.p,t:m.t.replace(/\{link\}/g,link)})));
  return all.map(m=>({at:inDays(m.d),subject:pick(to,m.a,m.b),preview:m.p,text:m.t+SIG(env)+BUYER_FOOT}));
}
