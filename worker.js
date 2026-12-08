// Employer99 worker v26. Bindings: DB (KV). Secrets: BOT_TOKEN, WEBHOOK_SECRET. Optional: CHANNEL_ID
import {DEBUG,LAUNCH,CHANNEL} from './debug.js';
// Also set secret OWNER_ID (your Telegram user id)
const APP='https://employer99.balandinoalex.workers.dev';
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type,X-Init-Data','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
const TOPICS=['Telegram apps','Facebook apps','Discord apps','Websites'];
const COST=1,REWARD=2,AD=3,MAX_ADS=3;
const json=(d,s=200)=>Response.json(d,{status:s,headers:H});
const get=(e,k,d)=>e.DB.get(k,'json').then(v=>v??d);
const put=(e,k,v,o)=>e.DB.put(k,JSON.stringify(v),o);
const save=(e,u)=>put(e,'v2:u:'+u.id,u,{metadata:{id:u.id,n:u.name,p:u.points,t:u.tasks}});
const clean=(s,n)=>String(s||'').trim().slice(0,n);
const hmac=async(key,msg)=>{const k=await crypto.subtle.importKey('raw',key,{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(msg)))};
async function auth(req,e){
  const q=new URLSearchParams(req.headers.get('X-Init-Data')||''),hash=q.get('hash');q.delete('hash');
  const str=[...q].map(([k,v])=>k+'='+v).sort().join('\n');
  const key=await hmac(new TextEncoder().encode('WebAppData'),e.BOT_TOKEN);
  const hex=[...await hmac(key,str)].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(hex!==hash||Date.now()/1000-Number(q.get('auth_date'))>86400)return null;
  return JSON.parse(q.get('user'));
}
async function claim(e,name,id){
  const k='v2:n:'+name.toLowerCase(),o=await e.DB.get(k);
  if(o&&o!==id)return false;
  await e.DB.put(k,id);return true;
}
const tg=(e,m,b)=>fetch(`https://api.telegram.org/bot${e.BOT_TOKEN}/${m}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
const GUIDE=`👋 Welcome to Employer99!
Before you open the mini app: we are onboarding new members for launch. Here is your guide.

1. Start: subscribe with your email on the first screen. If we are not live yet, check back soon.
2. Feed: read posts, tap Read more, do a task, tick the box and Submit. It costs 1 point and gives back 2.
3. Post: tap + to write a title, paragraphs and tasks, then Publish.
4. Points: you start with 5. Watch an ad for +3 (3 a day).
5. Votes: use �� › to open Votes. You get 2 votes, 1 point each.
6. Perks: 3 points buys 2 extra votes.
7. Leaderboard: see the top 10 by points.
8. Members: ☰ shows profiles, with Task / No task sorting.
9. Settings: ⚙️ in Members. Rename (5 points), background, typewriter and glow name.`;
const TAG=/^#(tguide|rguide|tupdates|updates|tannouncements|announcements|anncoments)\b\s*/i;
const say=(e,id,text)=>tg(e,'sendMessage',{chat_id:id,text:text.slice(0,4096)});
// free plan limits requests per run: first 45 bot users only
const broadcast=async(e,text)=>{
  const l=await e.DB.list({prefix:'v2:sub:',limit:45});
  await Promise.allSettled(l.keys.map(k=>say(e,k.name.slice(7),text)));
};
async function tagged(e,ctx,raw){
  const hit=raw.match(TAG),tag=hit[1].toLowerCase(),body=raw.slice(hit[0].length).trim();
  if(!body)return;
  const test=tag.startsWith('t'),kind=tag.includes('guide')?'':tag.includes('updates')?'🆕 Update\n\n':'📣 Announcement\n\n';
  if(test){if(e.OWNER_ID)await say(e,e.OWNER_ID,'TEST (only you)\n\n'+kind+body);return}
  if(tag==='rguide')await e.DB.put('v2:guide',body);
  ctx.waitUntil(broadcast(e,kind+body));
}
async function webhook(req,e,ctx){
  if(!e.WEBHOOK_SECRET||req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==e.WEBHOOK_SECRET){
    console.warn('Telegram webhook rejected: missing or mismatched secret');
    return json({},403);
  }
  let x;
  try{x=await req.json()}catch(err){console.error('Telegram webhook JSON parse failed',err);return json({error:'Invalid JSON'},400)}
  const m=x.message,c=x.channel_post;
  console.log('Telegram webhook update',JSON.stringify({update_id:x.update_id,has_message:!!m,has_channel_post:!!c,private_chat:m?.chat?.type==='private',message_text:m?.text,channel_username:c?.chat?.username,channel_id:c?.chat?.id,message_id:c?.message_id,sender_id:m?.from?.id}));
  if(m?.chat.type==='private'&&m.text){
    const hit=m.text.match(TAG);
    if(/^\/(start|guide)/.test(m.text)){
      await put(e,'v2:sub:'+m.chat.id,1);
      await say(e,m.chat.id,await e.DB.get('v2:guide')||GUIDE);
    }else if(hit&&hit[1].toLowerCase().startsWith('t')&&String(m.from.id)===e.OWNER_ID){
      console.log('Owner test tag received',JSON.stringify({sender_id:m.from.id,tag:hit[1],text:m.text.slice(0,200)}));
      await tagged(e,ctx,m.text);
    }else if(hit){console.warn('Tagged owner command ignored: sender is not OWNER_ID')}
  }
  if(c&&c.chat.username?.toLowerCase()===CHANNEL){
    console.log('Matching channel post received',JSON.stringify({channel:c.chat.username,message_id:c.message_id,text:(c.text||c.caption||'').slice(0,200)}));
    const raw=(c.text||c.caption||'').trim();
    if(TAG.test(raw))await tagged(e,ctx,raw);
    else{
      const link=`\nhttps://t.me/${c.chat.username}/${c.message_id}`;
      ctx.waitUntil(broadcast(e,'🔔 New post in '+c.chat.title+link));
    }
  }else if(c){console.warn('Channel post ignored: channel username mismatch',JSON.stringify({received:c.chat?.username,configured:CHANNEL}))}
  return json({ok:true});
}
export default{async fetch(req,e,ctx){
  if(req.method==='OPTIONS')return new Response(null,{headers:H});
  const path=new URL(req.url).pathname;
  try{
    if(path==='/webhook')return await webhook(req,e,ctx);
    const t=await auth(req,e);
    if(!t)return json({error:'Open Employer99 inside Telegram'},401);
    const id=String(t.id),b=req.method==='POST'?await req.json():{};
    let u=await get(e,'v2:u:'+id);
    if(!u){
      let name=clean(t.username||t.first_name,24)||'Builder';
      if(!await claim(e,name,id)){name+='_'+id;await claim(e,name,id)}
      u={id,name,points:5,tasks:0,done:[],day:'',ads:0,last:0};await save(e,u);
      if(e.OWNER_ID)ctx.waitUntil(tg(e,'sendMessage',{chat_id:e.OWNER_ID,text:'New member: '+name}));
    }
    const posts=await get(e,'v2:posts',[]),votes=await get(e,'v2:votes',{});
    const fail=m=>json({error:m},400);
    const members=(await e.DB.list({prefix:'v2:u:'})).keys.map(k=>k.metadata).filter(Boolean);
    const count=Math.max(members.length,1);
    let live=DEBUG||!!await e.DB.get('v2:live');
    if(!live&&count>=LAUNCH){
      live=true;await e.DB.put('v2:live','1');
      ctx.waitUntil(tg(e,'sendMessage',{chat_id:'@'+CHANNEL,text:'🚀 Employer99 is live now!'}));
    }
    if(path==='/state'){
      return json({live,count:DEBUG?LAUNCH:count,need:LAUNCH,user:u,posts,members,votes:TOPICS.map(n=>({n,c:(votes[n]||[]).length,mine:(votes[n]||[]).includes(id)}))});
    }
    if(path==='/subscribe'){
      const email=clean(b.email,120).toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return fail('Enter a valid email');
      const first=!u.email;u.email=email;await save(e,u);
      if(first){
        const who=t.username?'@'+t.username:u.name;
        const subs=(await e.DB.list({prefix:'v2:sub:',limit:40})).keys.map(k=>k.name.slice(7)).filter(c=>c!==id);
        ctx.waitUntil(Promise.allSettled([
          tg(e,'sendMessage',{chat_id:'@'+CHANNEL,text:`🎉 New subscriber: ${who}`}),
          ...subs.map(c=>tg(e,'sendMessage',{chat_id:c,text:`👋 ${who} just subscribed. Welcome them!`}))
        ]));
      }
      return json({ok:true});
    }
    if(!live)return fail('Waiting for members to join');
    if(path==='/rename'){
      if(u.points<5)return fail('Renaming costs 5 points');
      const name=clean(b.name,24);
      if(name.length<3)return fail('Use at least 3 characters');
      if(!await claim(e,name,id))return fail('That username is taken');
      if(name.toLowerCase()!==u.name.toLowerCase())await e.DB.delete('v2:n:'+u.name.toLowerCase());
      u.name=name;u.points-=5;await save(e,u);
    }else if(path==='/post'){
      const old=posts.find(p=>p.id===b.id&&p.by===id);
      const blocks=(b.blocks||[]).slice(0,5).map((x,i)=>({k:old?.blocks[i]?.k||crypto.randomUUID().slice(0,8),text:clean(x.text,600),task:clean(x.task,200)})).filter(x=>x.text||x.task);
      const p={id:old?.id||crypto.randomUUID(),by:id,author:u.name,title:clean(b.title,80),intro:clean(b.intro,600),guide:clean(b.guide,3000),blocks};
      if(!p.title||!p.intro)return fail('Add a title and a paragraph');
      const i=posts.indexOf(old);
      if(old)posts[i]=p;else posts.unshift(p);
      await put(e,'v2:posts',posts.slice(0,100));
      u.tasks=Math.max(0,u.tasks+blocks.filter(x=>x.task).length-(old?old.blocks.filter(x=>x.task).length:0));
      await save(e,u);
    }else if(path==='/submit'){
      const p=posts.find(p=>p.id===b.id),x=p?.blocks.find(x=>x.k===b.k&&x.task),key=b.id+':'+b.k;
      if(!x)return fail('Task not found');
      if(p.by===id)return fail('You cannot complete your own task');
      if(u.done.includes(key))return fail('Already completed');
      if(u.points<COST)return fail('Watch an ad to get points');
      u.points+=REWARD-COST;u.done.push(key);await save(e,u);
    }else if(path==='/ad'){
      const day=new Date().toISOString().slice(0,10);
      if(u.day!==day){u.day=day;u.ads=0}
      if(u.ads>=MAX_ADS)return fail('Daily ad limit reached');
      if(Date.now()-u.last<60000)return fail('Wait one minute');
      u.ads++;u.last=Date.now();u.points+=AD;await save(e,u);
    }else if(path==='/perk'){
      if(u.points<3)return fail('The pack costs 3 points');
      u.points-=3;u.extra=(u.extra||0)+2;await save(e,u);
    }else if(path==='/vote'){
      if(!TOPICS.includes(b.topic))return fail('Unknown topic');
      const v=votes[b.topic]||[];
      if(v.includes(id))return fail('Already voted for this');
      if(Object.values(votes).filter(a=>a.includes(id)).length<2){
        if(u.points<1)return fail('A vote costs 1 point');
        u.points--;
      }else if(u.extra>0)u.extra--;
      else return fail('No votes left. Get a vote pack in Perks');
      await save(e,u);votes[b.topic]=[...v,id];
      await put(e,'v2:votes',votes);
    }else return json({error:'Not found'},404);
    return json({ok:true});
  }catch(err){console.error('Employer99 Worker exception',err?.stack||String(err));return json({error:'Server error'},500)}
}};
