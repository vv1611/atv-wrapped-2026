// Turns raw Teams exports into the aggregate numbers used by the Wrapped.
// Input (gitignored):  data/raw/chats/*.json, data/raw/vtt/*.vtt(+.json), data/raw/transcripts-list.json, data/raw/roster-ids.json
// Output (committed):  data/stats.json — counts only. No names, user IDs or message text.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),RAW=path.join(ROOT,'data','raw');
const cfg=JSON.parse(fs.readFileSync(path.join(ROOT,'config.json'),'utf8'));
const START=Date.parse(cfg.start),END=Date.parse(cfg.end),TZ=cfg.timeZone;
const SERIES=cfg.series; // { hf:{thread, meeting:{day:'Tue',from:10,to:12}}, cc:{...} }

const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',weekday:'short'});
function pt(iso){const o={};for(const p of fmt.formatToParts(new Date(iso)))o[p.type]=p.value;return{date:`${o.year}-${o.month}-${o.day}`,month:o.month,hour:+o.hour,wd:o.weekday,hm:`${o.hour}:${o.minute}`}}
const ent={nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'"};
const plain=h=>String(h||'').replace(/<emoji[^>]*alt="([^"]*)"[^>]*>(?:<\/emoji>)?/gi,' $1 ').replace(/<(br|\/p|\/div|\/li)[^>]*>/gi,'\n').replace(/<[^>]+>/g,' ')
  .replace(/&(#?\w+);/g,(m,k)=>ent[k]??(k[0]==='#'?String.fromCodePoint(+k.slice(1).replace(/^x/,'0x')):m)).replace(/[ \t]+/g,' ').trim();
const inc=(o,k,n=1)=>{o[k]=(o[k]||0)+n};
const top=(o,n=10)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n);
const pct=(a,b)=>b?Math.round(a/b*1000)/10:0;

// ---------- chat ----------
const byId=new Map();
for(const f of fs.readdirSync(path.join(RAW,'chats')).filter(f=>f.endsWith('.json'))){
  for(const m of JSON.parse(fs.readFileSync(path.join(RAW,'chats',f),'utf8'))){
    const key=Object.keys(SERIES).find(k=>m.chatId===SERIES[k].thread);
    if(key)byId.set(m.id,{...m,series:key});
  }
}
const inRange=[...byId.values()].filter(m=>{const t=Date.parse(m.createdDateTime);return t>=START&&t<END});
const posts=inRange.filter(m=>m.messageType==='message'&&m.from&&m.from.user&&!m.deletedDateTime)
  .map(m=>({...m,txt:plain(m.body&&m.body.content),html:String(m.body&&m.body.content||''),p:pt(m.createdDateTime)}));
const deleted=inRange.filter(m=>m.messageType==='message'&&m.deletedDateTime).length;
const apps=inRange.filter(m=>m.messageType==='message'&&m.from&&m.from.application&&!m.deletedDateTime);

const chatWords={
  agents:/\bagent(s|ic)?\b/gi, models:/\bmodels?\b/gi, claude:/\b(claude|opus|sonnet|haiku)\b/gi, gpt:/\b(gpt[-\s]?\d*(\.\d+)?|codex|chatgpt|openai)\b/gi,
  copilot:/\bcopilot\b/gi, skills:/\bskills?\b/gi, tokens:/\btokens?\b/gi, mcp:/\bmcp\b/gi, gemini:/\bgemini\b/gi, vibe:/\bvib(e|es|ing|ed)\b/gi,
  lol:/\blol\b/gi, omg:/\bomg\b/gi, ntd:/\bntd\b/gi, hackathon:/\bhackathon\b/gi, kittens:/\b(kittens?|cats?)\b/gi, dragon:/\bdragons?\b/gi,
  printer:/\b(3d print\w*|printer|bambu)\b/gi, coffee:/\bcoffee\b/gi, pizza:/\bpizza\b/gi, happyFriday:/happy friday/gi, robot:/\brobots?\b/gi
};
function chatStats(list){
  const s={posts:list.length,posters:new Set(list.map(m=>m.from.user.id)).size,reactions:0,reactors:new Set(),weekend:0,late:0,links:0,gifs:0,images:0,code:0,questions:0,edited:0,longest:0,rx:{},days:{},months:{},weekHour:{},domains:{},words:{}};
  for(const m of list){
    inc(s.days,m.p.date);inc(s.months,m.p.month);inc(s.weekHour,`${m.p.wd} ${String(m.p.hour).padStart(2,'0')}`);
    if(m.p.wd==='Sat'||m.p.wd==='Sun')s.weekend++;
    if(m.p.hour<5)s.late++;
    const urls=[...m.html.matchAll(/href="(https?:\/\/[^"]+)"/gi)].map(x=>x[1]).concat([...m.txt.matchAll(/https?:\/\/[^\s<>"]+/gi)].map(x=>x[0]));
    if(urls.length)s.links++;
    for(const u of new Set(urls)){try{inc(s.domains,new URL(u).hostname.replace(/^www\./,'').replace(/^youtu\.be$/,'youtube.com'))}catch{}}
    if(/giphy\.com|\.gif\b/i.test(m.html))s.gifs++;
    if(/<img\b/i.test(m.html)&&!/giphy\.com/i.test(m.html))s.images++;
    if(/<codeblock|<pre\b|<code\b/i.test(m.html))s.code++;
    if(/\?/.test(m.txt.replace(/https?:\/\/\S+/g,'')))s.questions++;
    if(m.lastEditedDateTime)s.edited++;
    if(m.txt.length>s.longest)s.longest=m.txt.length;
    for(const [k,re] of Object.entries(chatWords)){const n=(m.txt.match(re)||[]).length;if(n)inc(s.words,k,n)}
    for(const r of m.reactions||[]){s.reactions++;inc(s.rx,r.reactionType==='custom'?'custom':r.reactionType);if(r.user&&r.user.user)s.reactors.add(r.user.user.id)}
  }
  s.reactors=s.reactors.size;
  const dates=Object.keys(s.days).sort();
  s.activeDays=dates.length;
  s.silentDays=[];for(let t=START+12*36e5;t<END;t+=864e5){const d=pt(new Date(t).toISOString()).date;if(!s.days[d])s.silentDays.push(d)}
  let streak=0,cur=0,prev=null;for(const d of dates){const t=Date.parse(d+'T12:00:00Z');cur=prev&&t-prev===864e5?cur+1:1;streak=Math.max(streak,cur);prev=t}
  s.longestStreak=streak;
  let run=0;for(let t=Date.parse(pt(new Date(END-1).toISOString()).date+'T12:00:00Z');s.days[new Date(t).toISOString().slice(0,10)];t-=864e5)run++;
  s.currentStreak=run;
  const times=list.map(m=>Date.parse(m.createdDateTime)).sort((a,b)=>a-b);let gap=0;for(let i=1;i<times.length;i++)gap=Math.max(gap,times[i]-times[i-1]);
  s.longestQuietHours=Math.round(gap/36e5*10)/10;
  s.topDays=top(s.days,5);s.topReactions=top(s.rx,6);s.topDomains=top(s.domains,8);s.topWords=top(s.words,30);
  s.quietestWeekHours=Object.entries(s.weekHour).sort((a,b)=>a[1]-b[1]).slice(0,3);
  delete s.rx;delete s.domains;delete s.words;
  return s;
}
const bySeries=Object.fromEntries(Object.keys(SERIES).map(k=>[k,chatStats(posts.filter(m=>m.series===k))]));
const combined=chatStats(posts);
const per={};for(const m of posts)inc(per,m.from.user.id);
const counts=Object.values(per).sort((a,b)=>b-a);
let acc=0,half=0;for(const c of counts){acc+=c;half++;if(acc>=posts.length/2)break}
const during=m=>{const w=SERIES[m.series].meeting;return m.p.wd===w.day&&m.p.hour>=w.from&&m.p.hour<w.to};
const ranked=posts.map(m=>({n:(m.reactions||[]).length,m})).sort((a,b)=>b.n-a.n);
const best=ranked[0];
const roster=(()=>{const f=path.join(RAW,'roster-ids.json');if(!fs.existsSync(f))return null;const j=JSON.parse(fs.readFileSync(f,'utf8'));return{hf:new Set(j.hf),cc:new Set(j.cc),all:new Set([...j.hf,...j.cc]),capturedOn:j.capturedOn}})();
const posterIds=new Set(posts.map(m=>m.from.user.id));
const postedMembers=roster?[...posterIds].filter(x=>roster.all.has(x)).length:null;
const longestPost=posts.reduce((a,b)=>b.txt.length>a.txt.length?b:a);

// Live build tracker posts ("ATV World stats · 10:55 CT ...").
const tracker=posts.filter(m=>/ATV World stats/i.test(m.txt)).map(m=>{
  const g=re=>{const x=m.txt.match(re);return x?+x[1].replace(/,/g,''):null};
  return{date:m.p.date,time:(m.txt.match(/·\s*(\d{1,2}:\d{2})\s*CT/)||[])[1],sinceStart:g(/(\d+) since the call started/),total:g(/(\d+) total from/),builders:g(/total from (\d+) builders/),green:g(/(\d+)\/\d+ deploys green/),lines:g(/([\d,]+) lines of TypeScript/)};
}).filter(x=>x.sinceStart!=null).sort((a,b)=>a.date===b.date?(a.time<b.time?-1:1):(a.date<b.date?-1:1));

// ---------- transcripts ----------
const list=JSON.parse(fs.readFileSync(path.join(RAW,'transcripts-list.json'),'utf8'))
  .map(t=>({t,th:Buffer.from(t.meetingId,'base64').toString()}))
  .map(({t,th})=>({series:Object.keys(SERIES).find(k=>th.includes(SERIES[k].thread)),start:t.createdDateTime,min:(Date.parse(t.endDateTime)-Date.parse(t.createdDateTime))/6e4}))
  .filter(x=>x.series&&Date.parse(x.start)>=START&&Date.parse(x.start)<END);
const phrases={
  agents:/\bagent(s|ic)?\b/g, skills:/\bskills?\b/g, copilot:/\bco-?pilot\b/g, tokens:/\btokens?\b/g, prompts:/\bprompts?\b/g,
  claude:/\b(claude|opus|sonnet)\b/g, gpt:/\b(gpt|codex|chatgpt|openai)\b/g, mcp:/\bmcp\b/g, demo:/\bdemo(s|ed|ing)?\b/g, hackathon:/\bhackathon\b/g,
  like:/\blike\b/g, yeah:/\byeah\b/g, iThink:/\bi think\b/g, okay:/\b(okay|ok)\b/g, cool:/\bcool\b/g, awesome:/\bawesome\b/g, sorry:/\bsorry\b/g,
  basically:/\bbasically\b/g, thanks:/\b(thank you|thanks)\b/g, ohMyGod:/oh my (god|gosh)/g, happyFriday:/happy friday/g,
  slides:/\bslides?\b/g, deck:/\b(decks?|powerpoint|power point)\b/g, nextSlide:/next slide/g,
  seeScreen:/can (you|everyone|everybody|y'?all|you guys|you all|people) see my screen/g, shareScreen:/share (my )?screen/g, onMute:/(you'?re|you are|you were) (still )?on mute/g,
  itWorks:/\bit (works|worked)\b/g, broke:/\b(broke|broken|breaks)\b/g, production:/\bproduction\b/g, vibeCoding:/vibe[- ]?cod\w*/g,
  contextWindow:/context window/g, hallucinate:/\bhallucinat\w*/g, dragon:/\bdragons?\b/g, cats:/\b(cats?|kittens?)\b/g, coffee:/\bcoffee\b/g, rabbitHole:/rabbit hole/g
};
const tx={files:0,seconds:0,words:0,speakers:new Set(),sessions:[],ph:{}};
const vdir=path.join(RAW,'vtt');
for(const f of fs.existsSync(vdir)?fs.readdirSync(vdir).filter(f=>f.endsWith('.vtt')):[]){
  const raw=fs.readFileSync(path.join(vdir,f),'utf8').replace(/^\uFEFF/,'');
  const info=JSON.parse(fs.readFileSync(path.join(vdir,f+'.json'),'utf8'));
  let end=0,words=0;const who=new Set(),lines=[];
  for(const block of raw.split(/\r?\n\r?\n/)){
    const tm=block.match(/(\d+):(\d\d):(\d\d)\.\d+\s*-->\s*(\d+):(\d\d):(\d\d)\.\d+/);if(!tm)continue;
    end=Math.max(end,(+tm[4])*3600+(+tm[5])*60+(+tm[6]));
    for(const v of block.slice(block.indexOf(tm[0])+tm[0].length).matchAll(/<v ([^>]+)>([\s\S]*?)(?:<\/v>|$)/g)){
      who.add(v[1].trim());tx.speakers.add(v[1].trim());
      const t=v[2].replace(/<[^>]+>/g,' ').trim();lines.push(t);words+=t.split(/\s+/).filter(Boolean).length;
    }
  }
  const lower=lines.join(' ').toLowerCase().replace(/’/g,"'");
  for(const [k,re] of Object.entries(phrases)){const n=(lower.match(re)||[]).length;if(n)inc(tx.ph,k,n)}
  tx.files++;tx.seconds+=end;tx.words+=words;
  tx.sessions.push({series:info.series,date:pt(info.created).date,min:Math.round(end/60),words,speakers:who.size});
}
const S=tx.sessions,avg=(a,k)=>a.length?Math.round(a.reduce((s,x)=>s+x[k],0)/a.length*10)/10:0;

const out={
  scope:{from:cfg.start.slice(0,10),to:new Date(END-864e5).toISOString().slice(0,10),timeZone:TZ,generated:new Date().toISOString().slice(0,10)},
  people:roster?{capturedOn:roster.capturedOn,members:roster.all.size,hf:roster.hf.size,cc:roster.cc.size,inBoth:[...roster.hf].filter(x=>roster.cc.has(x)).length,
    hfOnly:[...roster.hf].filter(x=>!roster.cc.has(x)).length,ccOnly:[...roster.cc].filter(x=>!roster.hf.has(x)).length,
    postedThisYear:postedMembers,neverPosted:roster.all.size-postedMembers,neverPostedPct:pct(roster.all.size-postedMembers,roster.all.size)}:null,
  chat:{
    posts:posts.length,posters:posterIds.size,deleted,appPosts:apps.length,
    apps:top(apps.reduce((o,m)=>(inc(o,m.from.application.displayName||'app'),o),{}),5),
    timeCheckins:apps.filter(m=>/midpoint|minutes remain|that.s a wrap/i.test(plain(m.body.content))).length,
    postersInBoth:[...new Set(posts.filter(m=>m.series==='hf').map(m=>m.from.user.id))].filter(x=>new Set(posts.filter(m=>m.series==='cc').map(m=>m.from.user.id)).has(x)).length,
    halfOfPostsFrom:half,top3Share:pct(counts.slice(0,3).reduce((a,b)=>a+b,0),posts.length),top10Share:pct(counts.slice(0,10).reduce((a,b)=>a+b,0),posts.length),postedOnce:counts.filter(c=>c===1).length,
    duringCallsPct:pct(posts.filter(during).length,posts.length),
    longestPostChars:longestPost.txt.length,longestPostDate:longestPost.p.date,
    mostReacted:best?{date:best.m.p.date,series:best.m.series,reactions:best.n,breakdown:top((best.m.reactions||[]).reduce((o,r)=>(inc(o,r.reactionType),o),{}),3)}:null,
    combined,bySeries,tracker
  },
  transcripts:{
    listed:list.length,listedBySeries:Object.fromEntries(Object.keys(SERIES).map(k=>[k,list.filter(x=>x.series===k).length])),
    listedHours:Math.round(list.reduce((s,x)=>s+x.min,0)/6)/10,firstListed:list.map(x=>x.start).sort()[0]?.slice(0,10),
    longest:list.slice().sort((a,b)=>b.min-a.min).slice(0,3).map(x=>({series:x.series,date:pt(x.start).date,min:Math.round(x.min)})),
    read:tx.files,readBySeries:Object.fromEntries(Object.keys(SERIES).map(k=>[k,S.filter(x=>x.series===k).length])),readRange:[S.map(x=>x.date).sort()[0],S.map(x=>x.date).sort().at(-1)],readHours:Math.round(tx.seconds/360)/10,
    words:tx.words,wordsPerMinute:Math.round(tx.words/(tx.seconds/60)),speakers:tx.speakers.size,avgSpeakers:avg(S,'speakers'),
    mostSpeakers:S.slice().sort((a,b)=>b.speakers-a.speakers)[0],
    phrases:Object.fromEntries(Object.keys(phrases).map(k=>[k,tx.ph[k]||0]))
  }
};
fs.writeFileSync(path.join(ROOT,'data','stats.json'),JSON.stringify(out,null,1));
console.log('wrote data/stats.json',JSON.stringify({posts:out.chat.posts,posters:out.chat.posters,reactions:out.chat.combined.reactions,transcripts:out.transcripts.read,words:out.transcripts.words}));
