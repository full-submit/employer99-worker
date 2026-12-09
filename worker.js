// Employer99 worker v26. Bindings: DB (KV). Secrets: BOT_TOKEN, WEBHOOK_SECRET. Optional: CHANNEL_ID
import {DEBUG,LAUNCH,CHANNEL,POOL_DROP} from './debug.js';
// Also set secret OWNER_ID (your Telegram user id)
const APP='https://employer99.balandinoalex.workers.dev';
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type,X-Init-Data','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
const TOPICS=['Telegram apps','Facebook apps','Discord apps','Websites'];
const EXPIRE=3*864e5; // posts last 3 days
const COST=1,REWARD=2,AD=3,MAX_ADS=3;
const json=(d,s=200)=>Response.json(d,{status:s,headers:H});
const get=(e,k,d)=>e.DB.get(k,'json').then(v=>v??d);
const put=(e,k,v,o)=>e.DB.put(k,JSON.stringify(v),o);
const score=u=>(u.paid||0)+(u.staked?Math.round(100*(u.paid||0)/u.staked):0);
const save=(e,u)=>put(e,'v2:u:'+u.id,u,{metadata:{id:u.id,n:u.name,p:u.points,t:u.tasks,g:u.got||0,s:score(u),paid:u.paid||0,st:u.staked||0}});
const clean=(s,n)=>String(s||'').trim().slice(0,n);
const hmac=async(key,msg)=>{const k=await crypto.subtle.importKey('raw',key,{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(msg)))};
async function auth(req,e){
  const q=new URLSearchParams(req.headers.get('X-Init-Data')||''),hash=q.get('hash');q.delete('hash');
  const str=[...q].map(([k,v])=>k+'='+v).sort().join('\n');
  const key=await hmac(new TextEncoder().encode('WebAppData'),e.BOT_TOKEN);
  const hex=[...await hmac(key,str)].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(hex!==hash||Date.now()/1000-q.get('auth_date')>86400)return null;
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
2. Feed: read posts, tap Read more, do a task, find the secret code for each task and Submit it. Then send the code string to the poster. When they approve you get the points.
3. Post: tap + to write a title, paragraphs and tasks. Risk points, set points and a secret code per paragraph, then Publish. Posts expire after 3 days.
4. Points: you start with 5. Finish 10 tasks to unlock an ad for +3 (3 a day).
5. Votes: use ‹ › to open Votes. On Fridays pick up to 3 topics, 1 point each.
6. Perks: 3 points buys 2 extra vote boxes.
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
  if(!e.WEBHOOK_SECRET||req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==e.WEBHOOK_SECRET)return json({},403);
  const x=await req.json(),m=x.message,c=x.channel_post;
  if(m?.chat.type==='private'&&m.text){
    const hit=m.text.match(TAG);
    if(/^\/(start|guide)/.test(m.text)){
      await put(e,'v2:sub:'+m.chat.id,1);
      await say(e,m.chat.id,await e.DB.get('v2:guide')||GUIDE);
    }else if(hit&&hit[1].toLowerCase().startsWith('t')&&String(m.from.id)===e.OWNER_ID)await tagged(e,ctx,m.text);
  }
  if(c&&c.chat.username?.toLowerCase()===CHANNEL){
    const raw=(c.text||c.caption||'').trim();
    if(TAG.test(raw))await tagged(e,ctx,raw);
    else{
      const link=`\nhttps://t.me/${c.chat.username}/${c.message_id}`;
      ctx.waitUntil(broadcast(e,'🔔 New post in '+c.chat.title+link));
    }
  }
  return json({ok:true});
}
const OPTS=['Build it','Make money','Grow members'];
const GROUPS=Object.fromEntries(['Facebook app','Telegram bot','Discord bot','WhatsApp bot','Websites','Terminal'].map(g=>[g,OPTS]));
const SUBS=Object.entries(GROUPS).flatMap(([g,a])=>a.map(s=>g+': '+s));
const fri=()=>{const d=new Date();d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+2)%7));return d.toISOString().slice(0,10)};
const isOpen=()=>DEBUG||new Date().getUTCDay()===5;
async function votesDoc(e){let v=await get(e,'v2:votes2',{round:'',picks:{}});if(v.round!==fri()&&isOpen())v={round:fri(),picks:{}};return v}
async function roundInfo(e,u,id){
  const v=await votesDoc(e),open=isOpen(),n={};
  Object.values(v.picks).flat().forEach(s=>n[s]=(n[s]||0)+1);
  return{open,cap:3+(u.extra||0),mine:v.picks[id]||[],groups:GROUPS,top:open&&!DEBUG?null:Object.entries(n).sort((a,b)=>b[1]-a[1]).slice(0,5)};
}
async function loadPosts(e){
  const all=await get(e,'v2:posts',[]),now=Date.now();
  all.forEach(p=>p.at||(p.at=now));
  const live=all.filter(p=>now-p.at<EXPIRE),gone=all.filter(p=>now-p.at>=EXPIRE);
  if(gone.length){
    await put(e,'v2:posts',live);
    const add=gone.reduce((a,p)=>a+(p.pool||0),0); // unclaimed points feed the prize pool
    if(add)await put(e,'v2:prize',(await get(e,'v2:prize',0))+add);
  }
  return live;
}
function rankOf(u,posts,id){
  const others=posts.filter(p=>p.by!==id).flatMap(p=>p.blocks.filter(x=>x.task).map(x=>[p.id,x.k]));
  const d=others.filter(([a,b])=>u.prog?.[a]?.[b]).length;
  const pct=others.length?Math.round(100*d/others.length):100;
  const base=pct<50?0:(pct>=80&&u.points>=20?2:1);
  const pen=Math.min(2,Math.floor((Date.now()-(u.lastPost||u.at||Date.now()))/EXPIRE));
  const lvl=Math.max(0,base-pen),active=posts.filter(p=>p.by===id).length;
  const max=base===0?0:base===1?1:Math.min(5,Math.max(1,Math.floor(u.points/10)));
  return{pct,color:['red','green','blue'][lvl],canPost:active<max,max,active,base};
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
      u={id,name,points:5,tasks:0,done:[],day:'',ads:0,last:0,at:Date.now()};await save(e,u);
      if(e.OWNER_ID)ctx.waitUntil(tg(e,'sendMessage',{chat_id:e.OWNER_ID,text:'New member: '+name}));
    }
    u.at||(u.at=Date.now());
    const posts=await loadPosts(e);
    const fail=m=>json({error:m},400);
    const members=(await e.DB.list({prefix:'v2:u:'})).keys.map(k=>k.metadata).filter(Boolean);
    const count=Math.max(members.length,1);
    let live=DEBUG||!!await e.DB.get('v2:live');
    if(!live&&count>=LAUNCH){
      live=true;await e.DB.put('v2:live','1');
      ctx.waitUntil(tg(e,'sendMessage',{chat_id:'@'+CHANNEL,text:'🚀 Employer99 is live now!'}));
    }
    if(path==='/state'){
      return json({live,count:DEBUG?LAUNCH:count,need:LAUNCH,user:u,posts:posts.map(p=>p.by===id?p:{...p,blocks:p.blocks.map(({code,...r})=>r)}),inbox:await get(e,'v2:inbox:'+id,[]),prize:await get(e,'v2:prize',0),drop:POOL_DROP,adNeed:DEBUG?0:10,rank:rankOf(u,posts,id),members,round:await roundInfo(e,u,id),test:DEBUG});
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
    if(path==='/survey'){
      const a=b.a;
      if(!Array.isArray(a)||a.length!==5||a.some(n=>![0,1,2].includes(n)))return fail('Answer all 5 questions');
      u.survey=a;await save(e,u);return json({ok:true});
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
      if(!old){const r=rankOf(u,posts,id);
        if(r.base===0)return fail('Red rank: finish 50% of tasks to post ('+r.pct+'% now)');
        if(!r.canPost)return fail('Post limit for your rank reached ('+r.max+')');}
      const stake=Math.max(0,Math.floor(+b.risk||0));
      if(stake>u.points)return fail('Not enough points');
      const blocks=(b.blocks||[]).slice(0,5).map((x,i)=>{const task=clean(x.task,200);return{k:old?.blocks[i]?.k||crypto.randomUUID().slice(0,8),text:clean(x.text,600),task,pts:task?Math.min(10,Math.max(1,Math.floor(+x.pts||1))):0,code:task?(old?.blocks[i]?.code||crypto.randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()):''}}).filter(x=>x.text||x.task);
      const need=blocks.reduce((a,x)=>a+x.pts,0);
      if(need>(old?.pool||0)+stake)return fail('Risk at least '+need+' points to cover the tasks');
      const p={id:old?.id||crypto.randomUUID(),by:id,author:u.name,title:clean(b.title,80),intro:clean(b.intro,600),guide:old?.guide||'',pool:(old?.pool||0)+stake,at:old?.at||Date.now(),paid:old?.paid||0,blocks};
      if(!p.title||!p.intro)return fail('Add a title and a paragraph');
      const i=posts.indexOf(old);
      if(old)posts[i]=p;else posts.unshift(p);
      await put(e,'v2:posts',posts.slice(0,100));
      if(!old)u.lastPost=Date.now();
      u.points-=stake;u.staked=(u.staked||0)+stake;
      u.tasks=Math.max(0,u.tasks+blocks.filter(x=>x.task).length-(old?old.blocks.filter(x=>x.task).length:0));
      await save(e,u);
    }else if(path==='/code'){
      const p=posts.find(p=>p.id===b.id),x=p?.blocks.find(x=>x.k===b.k&&x.task);
      if(!x?.code)return fail('Task not found');
      if(p.by===id)return fail('You cannot complete your own task');
      if(String(b.code||'').trim().toUpperCase()!==x.code)return fail('Wrong code');
      u.prog=u.prog||{};
      for(const q in u.prog)if(!posts.some(r=>r.id===q))delete u.prog[q];
      if(!u.prog[p.id]?.[x.k])u.tc=(u.tc||0)+1;
      (u.prog[p.id]=u.prog[p.id]||{})[x.k]=x.code;await save(e,u);
    }else if(path==='/proof'){
      const p=posts.find(p=>p.id===b.id),tasks=p?.blocks.filter(x=>x.task)||[],g=u.prog?.[b.id]||{};
      if(!p||p.by===id||!tasks.length||tasks.some(x=>!g[x.k]))return fail('Finish every code first');
      const box=await get(e,'v2:inbox:'+p.by,[]);
      if(box.some(m=>m.pid===p.id&&m.from===id&&m.status!=='rejected'))return fail('Proof already sent');
      box.unshift({id:crypto.randomUUID().slice(0,8),pid:p.id,title:p.title,from:id,name:u.name,proof:tasks.map(x=>g[x.k]).join('-'),pts:tasks.reduce((a,x)=>a+x.pts,0),status:'pending',at:Date.now()});
      await put(e,'v2:inbox:'+p.by,box.slice(0,50));
      ctx.waitUntil(tg(e,'sendMessage',{chat_id:p.by,text:`📬 ${u.name} sent a secret code string for "${p.title}". Open Employer99 to approve.`}));
    }else if(path==='/approve'||path==='/reject'){
      const box=await get(e,'v2:inbox:'+id,[]),m=box.find(m=>m.id===b.mid&&m.status==='pending');
      if(!m)return fail('Message not found');
      if(path==='/approve'){
        const p=posts.find(p=>p.id===m.pid),to=await get(e,'v2:u:'+m.from);
        if(!p||!to)return fail('This post has expired');
        const give=Math.min(m.pts,p.pool||0);
        if(give<1)return fail('The pool is empty');
        p.pool-=give;p.paid=(p.paid||0)+give;u.paid=(u.paid||0)+give;u.got=(u.got||0)+1;
        to.points+=give;to.done=[...to.done,p.id];m.status='approved';
        await put(e,'v2:posts',posts);await save(e,to);await save(e,u);
      }else m.status='rejected';
      await put(e,'v2:inbox:'+id,box);
    }else if(path==='/ad'){
      const day=new Date().toISOString().slice(0,10);
      if(u.day!==day){u.day=day;u.ads=0}
      if((u.tc||0)<(DEBUG?0:10))return fail('Complete 10 tasks to unlock an ad');
      if(u.ads>=MAX_ADS)return fail('Daily ad limit reached');
      if(Date.now()-u.last<60000)return fail('Wait one minute');
      u.ads++;u.last=Date.now();u.points+=AD;u.tc=Math.max(0,(u.tc||0)-10);await save(e,u);
    }else if(path==='/perk'){
      if(u.points<3)return fail('The pack costs 3 points');
      u.points-=3;u.extra=(u.extra||0)+2;await save(e,u);
    }else if(path==='/vote'){
      if(!isOpen())return fail('Voting opens on Friday');
      const v=await votesDoc(e),picks=[...new Set(b.picks||[])],cap=3+(u.extra||0);
      if(v.picks[id]&&!DEBUG)return fail('You already voted this round');
      if(!picks.length||picks.length>cap||picks.some(x=>!SUBS.includes(x)))return fail('Pick up to '+cap+' topics');
      if(u.points<picks.length)return fail('Each vote costs 1 point');
      u.points-=picks.length;u.extra=0;v.picks[id]=picks;
      await save(e,u);await put(e,'v2:votes2',v);
    }else return json({error:'Not found'},404);
    return json({ok:true});
  }catch(err){return json({error:'Server error'},500)}
}};
