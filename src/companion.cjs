// The live-call companion: awards, bingo and 2027 predictions. This is the interactive part,
// kept separate from the Wrapped on purpose.
const n=x=>Number(x).toLocaleString('en-US');

module.exports=function render(s,art){
  const c=s.chat,t=s.transcripts,ph=t.phrases,w=Object.fromEntries(c.combined.topWords);
  const last=c.tracker.at(-1);
  const tokens=(w.tokens||0)+(ph.tokens||0);
  const awards=[
    {cat:'Most Chaotic Demo',img:'dragon',win:'ATV World',why:`Eleven people pushed straight to main for an hour. Someone added a flying saucer, and twenty-nine seconds later chat asked, “omg why is the house on fire.” All ${last.green} deploys still went green.`},
    {cat:'Token Millionaire',img:'bot',win:'The DGX Spark that ran for a week',why:`“I ran txt2kg on a DGX Spark for a week. I have no idea what it cost but it kept my office nice and warm.” Tokens came up ${n(tokens)} times this year, typed or said.`},
    {cat:'Most Unexpected Build',img:'bird',win:'Birdy',why:`An app that listens for birds and quizzes you on the day’s calls. Its debut in chat: “i made a bird app.”`}
  ];
  const pool=[
    'Someone says “no decks”','“Can you see my screen?”','A new model dropped this week','Someone brings up tokens',
    '“Happy Friday!”','A cat or a dragon shows up','Someone pushes straight to main','“It works!”','The live demo breaks',
    'A DGX Spark or 5090 comes up','Someone mentions a 3D printer','Facilitator: “about 10 minutes remain”','A GitHub link in chat',
    'Someone’s agent has a name','NTD in chat','Someone says “slides” anyway','A GIF reply','Someone asks what it costs',
    '“You’re on mute”','We go down a rabbit hole'
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>ATV 2026 · Call companion</title>
<script>
  (() => {
    const param = new URLSearchParams(window.location.search).get("scoutTheme");
    const theme =
      param || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  })();
</script>
<style>
${require('./theme.cjs')}
*{box-sizing:border-box}
body{margin:0;background:var(--w-night);color:var(--w-cream);font:400 17px/1.45 "Segoe UI",Aptos,Calibri,-apple-system,BlinkMacSystemFont,sans-serif}
img{image-rendering:pixelated;display:block}
h1,h2,h3,p,ol,ul{margin:0;padding:0}
button,textarea{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:none;border-radius:10px}
button:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid var(--w-gold);outline-offset:3px}
header{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;padding:22px clamp(20px,5vw,72px);position:sticky;top:0;background:var(--w-night);z-index:2;border-bottom:2px solid color-mix(in srgb,var(--w-cream) 12%,transparent)}
.brand{display:flex;align-items:center;gap:14px}
.brand img{width:150px;height:auto}
.brand span{font:700 14px Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--w-gold)}
nav{display:flex;gap:6px;flex-wrap:wrap}
nav a{color:var(--w-cream);text-decoration:none;font-weight:700;padding:8px 14px;border-radius:10px}
nav a:hover{background:color-mix(in srgb,var(--w-cream) 12%,transparent)}
section{padding:clamp(44px,8vh,96px) clamp(20px,5vw,72px);scroll-margin-top:80px}
.kicker{font:700 14px Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--w-gold);display:flex;align-items:center;gap:10px;margin-bottom:14px}
.kicker::before{content:"";width:.6em;height:.6em;background:currentColor;transform:rotate(45deg)}
h2{font:900 clamp(40px,5.2vw,84px)/1 "Segoe UI",sans-serif;letter-spacing:-.045em}
.intro{font-size:clamp(18px,1.4vw,22px);max-width:56ch;margin-top:14px;opacity:.92}
.light{background:var(--w-cream);color:var(--w-ink)} .light .kicker{color:var(--w-wine)}
.gold{background:var(--w-gold);color:var(--w-ink)} .gold .kicker{color:var(--w-wine)}
.btn{background:var(--w-cream);color:var(--w-ink);font-weight:800;padding:12px 20px;box-shadow:0 4px 0 var(--w-wine)}
.btn:hover{background:var(--w-gold)} .btn:active{transform:translateY(3px);box-shadow:none}
.light .btn,.gold .btn{background:var(--w-ink);color:var(--w-cream);box-shadow:0 4px 0 var(--w-wine)}
.light .btn:hover,.gold .btn:hover{background:var(--w-wine)}
.link{font-weight:700;text-decoration:underline;text-underline-offset:5px;padding:8px 4px}
/* awards */
.awards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,2vw,28px);margin-top:36px}
.award{background:var(--w-wine);border-radius:16px;padding:24px;display:flex;flex-direction:column;gap:16px;min-height:420px}
.award h3{font:800 clamp(24px,2vw,32px)/1.1 "Segoe UI",sans-serif;letter-spacing:-.02em}
.award img{width:min(100%,220px);align-self:center;margin:auto 0}
.award .btn{align-self:flex-start}
.reveal{background:var(--w-cream);color:var(--w-ink);border-radius:10px;padding:18px}
.reveal b{display:block;font:900 clamp(24px,2.1vw,34px)/1.1 "Segoe UI",sans-serif;letter-spacing:-.03em;color:var(--w-wine);margin-bottom:8px}
.award.open img{width:min(70%,150px);margin:0}
.row{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-top:24px}
/* bingo */
.bingo-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,560px);gap:clamp(24px,4vw,64px);align-items:center}
#board{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:var(--w-ink);padding:10px;border-radius:16px;box-shadow:10px 10px 0 var(--w-wine)}
#board button{aspect-ratio:1.1;background:var(--w-cream);color:var(--w-ink);font:700 clamp(15px,1.25vw,20px)/1.2 "Segoe UI",sans-serif;padding:12px;position:relative;text-wrap:balance}
#board button:hover{background:color-mix(in srgb,var(--w-rose) 55%,var(--w-cream))}
#board button[aria-pressed="true"]{background:var(--w-rose)}
#board button[aria-pressed="true"]::after{content:"✓";position:absolute;top:6px;right:9px;font:900 16px Consolas,monospace}
#board button.free{background:var(--w-gold)}
#board button.win{background:var(--w-wine);color:var(--w-cream)}
#bingoStatus{font:800 clamp(22px,2vw,30px) "Segoe UI",sans-serif;color:var(--w-wine);min-height:1.4em;margin-top:22px}
/* predictions */
.pred{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:start;margin-top:30px}
label{display:block;font-weight:700;margin-bottom:8px}
textarea{width:100%;min-height:140px;resize:vertical;background:var(--w-cream);color:var(--w-ink);border:0;border-radius:10px;padding:14px 16px;font-size:18px;line-height:1.45}
textarea::placeholder{color:color-mix(in srgb,var(--w-ink) 60%,transparent)}
#wall h3{font:800 24px "Segoe UI",sans-serif;display:flex;justify-content:space-between;align-items:center;gap:12px}
#lines{list-style:none;margin-top:12px;display:grid;gap:8px;max-height:56vh;overflow:auto;padding-right:4px}
#lines li{background:var(--w-cream);color:var(--w-ink);border-radius:10px;padding:12px 10px 12px 16px;display:flex;align-items:center;gap:12px;justify-content:space-between}
#lines p{font-weight:600;overflow-wrap:anywhere}
#lines button{width:36px;height:36px;flex:none;font-weight:900}
#lines button:hover{background:var(--w-rose)}
#empty{opacity:.85;margin-top:12px}
#notice{min-height:1.4em;margin-top:12px;color:var(--w-gold);font-weight:700}
footer{padding:28px clamp(20px,5vw,72px);font:600 14px Consolas,monospace;opacity:.75}
@media (max-width:900px){.awards{grid-template-columns:1fr}.award{min-height:0}.bingo-wrap,.pred{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style>
</head>
<body>
<header>
  <div class="brand"><img src="${art.logo}" alt="ATV Wrapped 2026"><span>Call companion</span></div>
  <nav aria-label="Sections"><a href="#awards">Awards</a><a href="#bingo">Bingo</a><a href="#predictions">2027 predictions</a></nav>
</header>
<main>
<section id="awards">
  <p class="kicker">Our picks for 2026</p>
  <h2>ATV Awards</h2>
  <p class="intro">Read the category, give chat ten seconds to guess, then open the envelope.</p>
  <div class="awards">
${awards.map((a,i)=>`    <article class="award" id="award-${i}">
      <h3>${a.cat}</h3>
      <img src="${art[a.img]}" alt="">
      <button class="btn" type="button" aria-controls="reveal-${i}" aria-expanded="false">Open the envelope</button>
      <div class="reveal" id="reveal-${i}" hidden><b>${a.win}</b><p>${a.why}</p></div>
    </article>`).join('\n')}
  </div>
  <div class="row"><button class="link" id="resetAwards" type="button">Close all envelopes</button></div>
</section>

<section id="bingo" class="light">
  <div class="bingo-wrap">
    <div>
      <p class="kicker">Play along</p>
      <h2>ATV Bingo</h2>
      <p class="intro">Mark a square when it happens on the call. Three in a row, down or diagonally, wins. The middle square is free. We said “agents” ${n(ph.agents)} times on the transcripts we could read.</p>
      <p id="bingoStatus" role="status" aria-live="polite"></p>
      <div class="row"><button class="btn" id="newCard" type="button">New card</button><button class="link" id="clearMarks" type="button">Clear marks</button></div>
    </div>
    <div id="board" role="group" aria-label="Bingo card"></div>
  </div>
</section>

<section id="predictions" class="gold">
  <p class="kicker">2027 predictions</p>
  <h2>Calling it now.</h2>
  <p class="intro">What will someone demo at ATV next year? Collect guesses from chat, paste them here, then save the list so we can check it next December.</p>
  <div class="pred">
    <div>
      <label for="draft">One prediction per line</label>
      <textarea id="draft" placeholder="By March, the dragon reviews our pull requests."></textarea>
      <div class="row"><button class="btn" id="add" type="button">Add to the wall</button><button class="link" id="copyPrompt" type="button">Copy the chat prompt</button></div>
      <p id="notice" role="status" aria-live="polite"></p>
    </div>
    <div id="wall">
      <h3><span id="count">The wall</span><button class="link" id="save" type="button">Save as text</button></h3>
      <p id="empty">Nothing yet. First guess is yours.</p>
      <ol id="lines" aria-label="Predictions"></ol>
    </div>
  </div>
</section>
</main>
<footer>The wall is saved in this browser only. Nothing gets posted to Teams.</footer>
<script>
"use strict";
(()=>{
  const $=id=>document.getElementById(id);
  // Awards
  document.querySelectorAll(".award").forEach(card=>{
    const b=card.querySelector("button"),r=card.querySelector(".reveal");
    b.addEventListener("click",()=>{card.classList.add("open");r.hidden=false;b.hidden=true;b.setAttribute("aria-expanded","true")});
  });
  $("resetAwards").addEventListener("click",()=>document.querySelectorAll(".award").forEach(card=>{
    card.classList.remove("open");card.querySelector(".reveal").hidden=true;const b=card.querySelector("button");b.hidden=false;b.setAttribute("aria-expanded","false")}));

  // Bingo
  const POOL=${JSON.stringify(pool)};
  const FREE="Someone says “agents”";
  const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let card=[],marks=new Set();
  function deal(){
    const a=POOL.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    card=a.slice(0,8);card.splice(4,0,FREE);marks=new Set([4]);draw();
  }
  function draw(){
    const board=$("board");board.textContent="";
    const won=LINES.filter(l=>l.every(i=>marks.has(i)));const hot=new Set(won.flat());
    card.forEach((txt,i)=>{
      const b=document.createElement("button");b.type="button";b.textContent=txt;
      b.setAttribute("aria-pressed",String(marks.has(i)));
      if(i===4){b.classList.add("free");b.setAttribute("aria-label",txt+" (free square)")}
      if(hot.has(i))b.classList.add("win");
      b.addEventListener("click",()=>{if(i===4)return;marks.has(i)?marks.delete(i):marks.add(i);draw();$("board").children[i].focus()});
      board.append(b);
    });
    $("bingoStatus").textContent=won.length?(won.length>1?"Double bingo. Unmute and tell us.":"Bingo! Unmute and tell us which square got you."):"";
  }
  $("newCard").addEventListener("click",deal);
  $("clearMarks").addEventListener("click",()=>{marks=new Set([4]);draw()});
  deal();

  // Predictions
  const KEY="atv-2027-predictions";
  let items=[];
  try{items=JSON.parse(localStorage.getItem(KEY)||"[]")}catch{items=[]}
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(items))}catch{}};
  function list(){
    const ol=$("lines");ol.textContent="";
    items.forEach((txt,i)=>{
      const li=document.createElement("li"),p=document.createElement("p"),x=document.createElement("button");
      p.textContent=txt;x.type="button";x.textContent="×";x.setAttribute("aria-label","Remove: "+txt);
      x.addEventListener("click",()=>{items.splice(i,1);persist();list()});
      li.append(p,x);ol.append(li);
    });
    $("empty").hidden=items.length>0;
    $("count").textContent=items.length?items.length+(items.length===1?" prediction":" predictions"):"The wall";
  }
  $("add").addEventListener("click",()=>{
    const fresh=$("draft").value.split(/\\r?\\n/).map(s=>s.replace(/^\\s*[-*•\\d.)]+\\s*/,"").trim()).filter(Boolean);
    if(!fresh.length){$("notice").textContent="Type or paste a prediction first.";return}
    items.push(...fresh);persist();list();$("draft").value="";
    $("notice").textContent=fresh.length===1?"Added.":"Added "+fresh.length+".";
  });
  $("save").addEventListener("click",()=>{
    if(!items.length){$("notice").textContent="The wall is empty.";return}
    const text="ATV predictions for 2027 (collected "+new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})+")\\n\\n"+items.map((x,i)=>(i+1)+". "+x).join("\\n")+"\\n";
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));a.download="atv-2027-predictions.txt";document.body.append(a);a.click();a.remove();
    $("notice").textContent="Saved atv-2027-predictions.txt.";
  });
  $("copyPrompt").addEventListener("click",async()=>{
    const prompt="2027 predictions: what will someone demo at ATV next year? One line each. We’ll check in December.";
    try{await navigator.clipboard.writeText(prompt);$("notice").textContent="Copied. Paste it into the meeting chat."}
    catch{$("notice").textContent=prompt}
  });
  list();
})();
</script>
</body>
</html>
`;
};
