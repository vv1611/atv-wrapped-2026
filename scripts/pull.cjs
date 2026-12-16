// Pulls a year of ATV data with the Work IQ CLI (`workiq mcp`) into data/raw/ (gitignored).
//   node scripts/pull.cjs            everything
//   node scripts/pull.cjs roster     just the member lists
// Needs: config.json (copy config.example.json), Work IQ signed in, and access to both meeting chats.
// Transcripts only download for calls you were allowed to see; the rest are listed but skipped.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const ROOT=path.join(__dirname,'..'),RAW=path.join(ROOT,'data','raw');
const cfg=JSON.parse(fs.readFileSync(path.join(ROOT,'config.json'),'utf8'));
for(const d of ['chats','vtt'])fs.mkdirSync(path.join(RAW,d),{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

class Mcp{
  constructor(){
    this.p=spawn(cfg.workiq||'workiq',['mcp'],{shell:process.platform==='win32',windowsHide:true});
    this.buf='';this.id=1;this.wait=new Map();
    this.p.stdout.on('data',d=>{this.buf+=d;let i;while((i=this.buf.indexOf('\n'))>=0){const line=this.buf.slice(0,i).trim();this.buf=this.buf.slice(i+1);let m;try{m=JSON.parse(line)}catch{continue}const f=this.wait.get(m.id);if(f){this.wait.delete(m.id);f(m)}}});
  }
  call(method,params,ms=120000){const id=this.id++;return new Promise(res=>{const t=setTimeout(()=>{this.wait.delete(id);res({timeout:true})},ms);this.wait.set(id,m=>{clearTimeout(t);res(m)});this.p.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')})}
  async init(){await this.call('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'atv-wrapped',version:'1'}});this.p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');return this}
  async fetch(urls){const r=await this.call('tools/call',{name:'fetch',arguments:{entityUrls:urls}});return r.timeout?urls.map(()=>null):((r.result&&r.result.structuredContent&&r.result.structuredContent.results)||[])}
  async blob(p){const r=await this.call('tools/call',{name:'fetch_blob',arguments:{path:p}});return r.timeout?null:r.result&&r.result.structuredContent}
  close(){this.p.stdin.end();this.p.kill()}
}

async function pageAll(m,url){
  const out=[];let next=url,tries=0;
  while(next){
    const [r]=await m.fetch([next]);
    if(!r||r.statusCode!==200){if(++tries>6)throw new Error('failed: '+next.slice(0,120));await sleep(1500*tries);continue}
    tries=0;out.push(...(r.data.value||[]));next=r.data['@odata.nextLink']||null;
  }
  return out;
}

async function roster(m){
  const ids={capturedOn:new Date().toISOString().slice(0,10)};
  for(const [k,s] of Object.entries(cfg.series)){
    const members=await pageAll(m,`/me/chats/${s.thread}/members`);
    ids[k]=[...new Set(members.map(x=>x.userId).filter(Boolean))];
    console.log('roster',k,ids[k].length);
  }
  fs.writeFileSync(path.join(RAW,'roster-ids.json'),JSON.stringify(ids));
}

async function transcripts(m){
  const list=await pageAll(m,`/me/onlineMeetings/getAllTranscripts(meetingOrganizerUserId='${cfg.organizerUserId}',startDateTime=${cfg.start},endDateTime=${cfg.end})`);
  fs.writeFileSync(path.join(RAW,'transcripts-list.json'),JSON.stringify(list));
  const ours=list.map(t=>({t,th:Buffer.from(t.meetingId,'base64').toString()})).map(x=>({...x,series:Object.keys(cfg.series).find(k=>x.th.includes(cfg.series[k].thread))})).filter(x=>x.series);
  let ok=0,denied=0;
  for(const {t,series} of ours){
    const file=path.join(RAW,'vtt',`${series}-${t.createdDateTime.slice(0,19).replace(/:/g,'')}.vtt`);
    if(fs.existsSync(file)){ok++;continue}
    const r=await m.blob(`/me/onlineMeetings/${t.meetingId}/transcripts/${t.id}/content?$format=text/vtt`);
    if(r&&r.statusCode===200&&r.base64Content){fs.writeFileSync(file,Buffer.from(r.base64Content,'base64'));fs.writeFileSync(file+'.json',JSON.stringify({created:t.createdDateTime,end:t.endDateTime,series}));ok++}
    else denied++;
  }
  console.log('transcripts listed',ours.length,'downloaded',ok,'skipped',denied);
}

async function chats(m){
  const wins=[];for(let a=Date.parse(cfg.start);a<Date.parse(cfg.end);a+=14*864e5)wins.push([new Date(a),new Date(Math.min(a+14*864e5,Date.parse(cfg.end)))]);
  const iso=d=>d.toISOString().replace('.000','');
  const chains=[];
  for(const [k,s] of Object.entries(cfg.series))wins.forEach(([a,b],i)=>chains.push({tag:`${k}-${String(i+1).padStart(2,'0')}`,n:0,url:`/me/chats/${s.thread}/messages?$top=50&$orderby=lastModifiedDateTime desc&$filter=lastModifiedDateTime gt ${iso(a)} and lastModifiedDateTime lt ${iso(b)}`}));
  let total=0;
  while(chains.some(c=>c.url)){
    const live=chains.filter(c=>c.url);
    for(let i=0;i<live.length;i+=5){
      const group=live.slice(i,i+5),res=await m.fetch(group.map(c=>c.url));
      group.forEach((c,j)=>{const r=res[j];if(!r||r.statusCode!==200)return;c.n++;total+=r.data.value.length;
        fs.writeFileSync(path.join(RAW,'chats',`${c.tag}-${String(c.n).padStart(3,'0')}.json`),JSON.stringify(r.data.value));c.url=r.data['@odata.nextLink']||null});
    }
    console.log('chat pages so far',chains.reduce((s,c)=>s+c.n,0),'messages',total,'windows left',chains.filter(c=>c.url).length);
  }
}

(async()=>{
  const m=await new Mcp().init();
  try{
    const what=process.argv[2]||'all';
    if(what==='all'||what==='roster')await roster(m);
    if(what==='all'||what==='transcripts')await transcripts(m);
    if(what==='all'||what==='chats')await chats(m);
  }finally{m.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
