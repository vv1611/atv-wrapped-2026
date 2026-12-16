// Renders the stats-only Wrapped. No interactive elements: just cards, numbers and art.
const n=x=>Number(x).toLocaleString('en-US');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const day=d=>{const [y,m,dd]=d.split('-');return `${MONTHS[+m-1]} ${+dd}`};

function contributionGrid(daily,from,to){
  const start=new Date(from+'T12:00:00Z'),end=new Date(to+'T12:00:00Z');
  const max=Math.max(...Object.values(daily));
  const level=v=>!v?0:v<max*0.08?1:v<max*0.2?2:v<max*0.4?3:4;
  const cells=[];const lead=start.getUTCDay();
  for(let i=0;i<lead;i++)cells.push('<i class="g-x"></i>');
  for(let t=start.getTime();t<=end.getTime();t+=864e5){
    const d=new Date(t).toISOString().slice(0,10),v=daily[d]||0;
    cells.push(`<i class="g${level(v)}" title="${day(d)}: ${n(v)}"></i>`);
  }
  const months=MONTHS.map((m,i)=>{const first=new Date(Date.UTC(2026,i,1,12));const col=Math.floor((lead+(first-start)/864e5)/7);return `<b style="grid-column:${col+1}">${m}</b>`}).join('');
  return `<div class="graph" aria-hidden="true"><div class="g-months">${months}</div><div class="g-cells">${cells.join('')}</div></div>`;
}

function weekHeat(weekHour){
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const max=Math.max(...Object.values(weekHour));
  const lv=v=>!v?0:v<max*0.02?1:v<max*0.06?2:v<max*0.2?3:4;
  const rows=days.map(d=>`<b>${d}</b>`+Array.from({length:24},(_,h)=>{const v=weekHour[`${d} ${String(h).padStart(2,'0')}`]||0;return `<i class="g${lv(v)}"></i>`}).join('')).join('');
  const hours=['','12a','','','','','','6a','','','','','','12p','','','','','','6p','','','','',''].map(h=>`<em>${h}</em>`).join('');
  return `<div class="heat" aria-hidden="true">${rows}<span></span>${hours.slice(9)}</div>`;
}

function bars(rows,unit=''){
  const max=Math.max(...rows.map(r=>r[1]));
  return `<ol class="bars">${rows.map(([k,v])=>`<li><span class="bk">${k}</span><span class="bt"><i style="width:${(v/max*100).toFixed(1)}%"></i></span><span class="bv">${n(v)}${unit}</span></li>`).join('')}</ol>`;
}

module.exports=function render(s,art){
  const c=s.chat,cb=c.combined,p=s.people,t=s.transcripts,ph=t.phrases;
  const hf=c.bySeries.hf,cc=c.bySeries.cc;
  const outside=Math.round(100-c.duringCallsPct);
  const rx=cb.topReactions.filter(r=>r[0]!=='custom');
  const custom=(cb.topReactions.find(r=>r[0]==='custom')||[0,0])[1];
  const w=Object.fromEntries(cb.topWords);
  const tr=c.tracker,last=tr.at(-1),tenBefore=tr.find(x=>x.time==='10:50')||tr[tr.length-3];
  const linesLate=last.lines-tenBefore.lines;
  const days=349, tue10=cb.weekHour['Tue 10'];
  const quiet=cb.quietestWeekHours[0];
  const quietLabel={Mon:'Monday',Tue:'Tuesday',Wed:'Wednesday',Thu:'Thursday',Fri:'Friday',Sat:'Saturday',Sun:'Sunday'}[quiet[0].slice(0,3)]+' at '+(+quiet[0].slice(4)===0?'midnight':(+quiet[0].slice(4))%12+((+quiet[0].slice(4))<12?' a.m.':' p.m.'));
  const gatsby=Math.round(t.words/47094);
  const silent=cb.silentDays.map(d=>d==='2026-01-01'?'New Year’s Day':day(d));
  const longest=t.longest[0],second=t.longest[1];
  const domains=cb.topDomains.filter(d=>!/safelinks|sharepoint|teams\.microsoft/.test(d[0]));
  const yt=(domains.find(d=>d[0]==='youtube.com')||[0,0])[1];
  const aka=(domains.find(d=>d[0]==='aka.ms')||[0,0])[1];
  const gh=(domains.find(d=>d[0]==='github.com')||[0,0])[1];
  const fac=(c.apps.find(a=>a[0]==='Facilitator')||[0,0])[1];
  const mr=c.mostReacted;const laugh=mr.breakdown[0];
  const busiest=cb.topDays[0];
  const img=(k,cls,alt='')=>`<img class="${cls}" src="${art[k]}" alt="${esc(alt)}">`;

  const cards=[
`<section class="card c-night cover">
  ${img('sky','sky')}
  <div class="cover-in">
    <p class="kicker">All the Vibes · 2026</p>
    <h1>${img('logo','logo','ATV Wrapped 2026')}</h1>
    <p class="lede">We said no decks. So here are the numbers.</p>
    <p class="small">Jan 1 to Dec 15 · both meeting chats · ${t.listed} transcribed calls</p>
  </div>
  ${img('dragon','art art-cover')}
</section>`,

`<section class="card c-cream">
  <div class="copy">
    <p class="kicker">Roll call · ${day(p.capturedOn)}</p>
    <p class="big">${n(p.members)}</p>
    <p class="line">people in our two chats.</p>
    <p class="aside">${n(p.inBoth)} are in both. ${n(p.hfOnly)} only turn up for Tuesday’s Hack&nbsp;&amp;&nbsp;Furious. ${n(p.ccOnly)} only for Friday’s Community Call.</p>
  </div>
  ${img('cats','art art-big')}
  <p class="foot">Teams rosters for both meeting chats on ${day(p.capturedOn)}</p>
</section>`,

`<section class="card c-night wide graph-card">
  <div class="copy">
    <p class="kicker">The chat never closed</p>
    <p class="big">${cb.activeDays}<span class="of"> of ${days}</span></p>
    <p class="line">days had at least one post.</p>
    <p class="aside">The only quiet days were ${silent.slice(0,-1).join(', ')} and ${silent.at(-1)}. Someone has posted every day since. That’s ${n(cb.currentStreak)} in a row.</p>
  </div>
  <figure class="viz">${contributionGrid(cb.days,s.scope.from,s.scope.to)}<figcaption><span>fewer</span><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i><span>more posts</span></figcaption></figure>
  <p class="foot">Posts per day across both chats, Pacific time</p>
</section>`,

`<section class="card c-wine">
  <div class="copy">
    <p class="kicker">Posts</p>
    <p class="big">${n(c.posts)}</p>
    <p class="line">posts from ${n(c.posters)} people.</p>
    <p class="aside">Hack&nbsp;&amp;&nbsp;Furious: ${n(hf.posts)}. Community Call: ${n(cc.posts)}. ${n(c.postersInBoth)} people posted in both.</p>
  </div>
  ${img('bird','art art-big')}
  <p class="foot">Messages from people. Bots, system notices and ${n(c.deleted)} deleted posts aren’t counted.</p>
</section>`,

`<section class="card c-gold wide">
  <div class="copy">
    <p class="kicker">When we talk</p>
    <p class="big">${outside}%</p>
    <p class="line">of posts landed when no call was running.</p>
    <p class="aside">Tuesday at 10 a.m. is still ATV o’clock: ${n(tue10)} posts in that hour of the week. The quietest hour was ${quietLabel}, with ${n(quiet[1])} post all year.</p>
  </div>
  <figure class="viz">${weekHeat(cb.weekHour)}</figure>
  <p class="foot">Calls counted as Tue 10 a.m.–noon and Fri 8–10 a.m. Pacific, to allow for overruns</p>
</section>`,

`<section class="card c-night">
  <div class="copy">
    <p class="kicker">The quiet majority</p>
    <p class="big">${Math.round(p.neverPostedPct)}%</p>
    <p class="line">of members haven’t posted this year.</p>
    <p class="aside">That’s ${n(p.neverPosted)} people. But ${n(cb.reactors)} people left a reaction, so plenty of you are reading along. Hi.</p>
  </div>
  ${img('cats','art art-peek')}
  <p class="foot">Members on ${day(p.capturedOn)} compared with everyone who posted this year</p>
</section>`,

`<section class="card c-cream">
  <div class="copy">
    <p class="kicker">The regulars</p>
    <p class="big">${c.halfOfPostsFrom}</p>
    <p class="line">people wrote more than half of everything.</p>
    <p class="aside">The top 10 wrote ${Math.round(c.top10Share)}%. ${n(c.postedOnce)} people posted exactly once. Those count too.</p>
  </div>
  <div class="stackwrap" aria-hidden="true">
    <div class="stack"><i style="flex:${c.top3Share}"></i><i style="flex:${(c.top10Share-c.top3Share).toFixed(1)}"></i><i style="flex:${(100-c.top10Share).toFixed(1)}"></i></div>
    <ul class="legend"><li style="flex:${c.top3Share}"><b>${Math.round(c.top3Share)}%</b>top 3</li><li style="flex:${(c.top10Share-c.top3Share).toFixed(1)}"><b>${Math.round(c.top10Share-c.top3Share)}%</b>next 7</li><li style="flex:${(100-c.top10Share).toFixed(1)}"><b>${100-Math.round(c.top3Share)-Math.round(c.top10Share-c.top3Share)}%</b>the other ${n(c.posters-10)}</li></ul>
  </div>
  <p class="foot">Share of ${n(c.posts)} posts by poster. No names, on purpose.</p>
</section>`,

`<section class="card c-wine wide">
  <div class="copy">
    <p class="kicker">Top reactions</p>
    <p class="big">${n(cb.reactions)}</p>
    <p class="line">reactions. 👍 won by ${n(rx[0][1]-rx[1][1])}.</p>
    <p class="aside">Plus ${n(custom)} custom ones we can’t show here.</p>
  </div>
  <div class="viz">${bars(rx.slice(0,5))}</div>
  <p class="foot">Every reaction on every post in both chats</p>
</section>`,

`<section class="card c-night">
  <div class="copy">
    <p class="kicker">Out loud</p>
    <p class="big">${t.readHours}</p>
    <p class="line">hours of calls on transcript, ${day(t.readRange[0])} to ${day(t.readRange[1])}.</p>
    <p class="aside">${n(t.words)} words, or about ${gatsby} copies of <i>The Great Gatsby</i>. ${t.speakers} different voices: ${Math.round(t.avgSpeakers)} on a typical call, ${t.mostSpeakers.speakers} on ${day(t.mostSpeakers.date)}.</p>
  </div>
  ${img('bot','art art-big')}
  <p class="foot">${t.read} Teams transcripts we could read: ${t.readBySeries.hf} Tuesdays and ${t.readBySeries.cc} Fridays</p>
</section>`,

`<section class="card c-gold topics">
  <div class="copy">
    <p class="kicker">Top topics</p>
    <p class="big-ish">Agents, by a mile.</p>
    <div class="charts">
      <div><p class="chart-h">Typed in chat</p><ol class="rank">
        <li><span>Agents</span><b>${n(w.agents)}</b></li><li><span>Models</span><b>${n(w.models)}</b></li><li><span>Claude</span><b>${n(w.claude)}</b></li><li><span>GPT &amp; Codex</span><b>${n(w.gpt)}</b></li><li><span>Copilot</span><b>${n(w.copilot)}</b></li></ol></div>
      <div><p class="chart-h">Said on calls</p><ol class="rank">
        <li><span>Agents</span><b>${n(ph.agents)}</b></li><li><span>Skills</span><b>${n(ph.skills)}</b></li><li><span>Copilot</span><b>${n(ph.copilot)}</b></li><li><span>Tokens</span><b>${n(ph.tokens)}</b></li><li><span>Prompts</span><b>${n(ph.prompts)}</b></li></ol></div>
    </div>
    <p class="aside">Also said out loud: “like,” ${n(ph.like)} times. We’re not counting that one.</p>
  </div>
  <p class="foot">Simple word matches. Claude includes Opus, Sonnet and Haiku. GPT includes Codex and OpenAI.</p>
</section>`,

`<section class="card c-cream">
  <div class="copy">
    <p class="kicker">The house rule</p>
    <p class="big">${ph.nextSlide}</p>
    <p class="line">times anyone said “next slide.”</p>
    <p class="aside">“Slides” came up ${ph.slides} times on transcript. “Deck” or “PowerPoint,” ${ph.deck}. Nobody ever needed the next one.</p>
  </div>
  <div class="slide" aria-hidden="true"><span>Next slide</span><s></s></div>
  <p class="foot">${t.read} transcripts, ${day(t.readRange[0])}–${day(t.readRange[1])}</p>
</section>`,

`<section class="card c-wine wide">
  <div class="copy">
    <p class="kicker">The classics</p>
    <p class="big-ish">We’ve mostly figured out the mute button.</p>
  </div>
  <ul class="tally">
    <li><q>You’re on mute</q><b>${ph.onMute}</b></li>
    <li><q>Can you see my screen?</q><b>${ph.seeScreen}</b></li>
    <li><q>Happy Friday</q><b>${ph.happyFriday}<small> said · ${w.happyFriday} typed</small></b></li>
    <li><q>Oh my god</q><b>${ph.ohMyGod}</b></li>
    <li><q>It works</q><b>${ph.itWorks}</b></li>
    <li><q>Sorry</q><b>${ph.sorry}</b></li>
    <li><q>Thank you</q><b>${ph.thanks}</b></li>
  </ul>
  <p class="foot">Out loud: ${t.read} transcripts, Aug–Dec. Typed: both chats, all year.</p>
</section>`,

`<section class="card c-night">
  <div class="copy">
    <p class="kicker">Longest call</p>
    <p class="big">${longest.min}<span class="of"> min</span></p>
    <p class="line">Hack&nbsp;&amp;&nbsp;Furious on ${day(longest.date)}. It was booked for 60.</p>
    <p class="aside">Teams transcribed ${t.listed} ATV calls this year, ${t.listedHours} hours in all. Runner-up: ${second.min} minutes on ${day(second.date)}.</p>
  </div>
  <div class="timebar" aria-hidden="true"><p>Booked</p><i style="width:${(60/longest.min*100).toFixed(1)}%"></i><p>Actual</p><i class="hot" style="width:100%"></i></div>
  <p class="foot">Teams transcript records for ${t.listed} calls, ${day(t.firstListed)}–${day(t.readRange[1])}</p>
</section>`,

`<section class="card c-gold wide">
  <div class="copy">
    <p class="kicker">${day(last.date)} · ATV World</p>
    <p class="big">${last.sinceStart}</p>
    <p class="line">commits in one call. ${last.green} of ${last.green} deploys green.</p>
    <p class="aside">${last.builders} builders, all pushing straight to main. ${n(last.lines)} lines of TypeScript by the end, ${n(linesLate)} of them in the last ten minutes. Someone added a flying saucer. Twenty-nine seconds later, chat asked: “omg why is the house on fire.”</p>
  </div>
  <figure class="viz steps" aria-hidden="true">${tr.map(x=>`<div><b>${x.sinceStart}</b><i style="height:${(x.sinceStart/last.sinceStart*100).toFixed(1)}%"></i><em>${x.time}</em></div>`).join('')}</figure>
  <p class="foot">Commits since the call started, Central time, from the live ATV World tracker posts in the Community Call chat</p>
</section>`,

`<section class="card c-cream">
  <div class="copy full">
    <p class="kicker">Deep cuts</p>
    <div class="cuts">
      <p><b>${n(c.longestPostChars)}</b> characters in the longest post of the year. It was mostly an install log.</p>
      <p><b>${n(c.deleted)}</b> deleted posts. We’ll never know.</p>
      <p><b>${n(cb.gifs)}</b> GIFs.</p>
      <p><b>${n(gh)}</b> GitHub links, then aka.ms (${n(aka)}) and YouTube (${n(yt)}).</p>
      <p><b>${n(cb.late)}</b> posts between midnight and 5 a.m.</p>
      <p><b>${n(fac)}</b> posts from the Facilitator bot. ${c.timeCheckins} were to tell us how much time was left.</p>
      <p><b>${mr.reactions}</b> reactions on the year’s top post: “Wish me luck?” ${laugh[1]} of them were ${laugh[0]}.</p>
      <p><b>1,000</b> members on Jul 28. Someone built a unicorn page to celebrate.</p>
      <p><b>${n(busiest[1])}</b> posts on ${day(busiest[0])}, the busiest day of the year.</p>
    </div>
  </div>
  <p class="foot">Both chats, Jan 1–Dec 15</p>
</section>`,

`<section class="card c-wine summary" id="summary">
  <div class="sum-head">${img('logo','logo-sm','ATV Wrapped 2026')}<p class="kicker">All the Vibes · 2026</p></div>
  <dl class="tiles">
    <div><dt>People</dt><dd>${n(p.members)}</dd></div>
    <div><dt>Posts</dt><dd>${n(c.posts)}</dd></div>
    <div><dt>Reactions</dt><dd>${n(cb.reactions)}</dd></div>
    <div><dt>Days with a post</dt><dd>${cb.activeDays}/${days}</dd></div>
    <div><dt>Hours on transcript</dt><dd>${t.listedHours}</dd></div>
    <div><dt>Top word</dt><dd>agents</dd></div>
    <div><dt>Top reaction</dt><dd>${rx[0][0]}</dd></div>
    <div><dt>Longest call</dt><dd>${longest.min} min</dd></div>
  </dl>
  <p class="signoff">See you Tuesday.</p>
  ${img('dragon','art art-sum')}
</section>`,

`<section class="card c-cream method">
  <div class="copy full">
    <p class="kicker">How we counted</p>
    <ul>
      <li><b>Chats.</b> Every message in the Hack&nbsp;&amp;&nbsp;Furious and Community Call meeting chats from Jan 1 to Dec 15, 2026, Pacific time. ${n(c.posts)} posts from people. Bots, system notices and deleted posts are left out.</li>
      <li><b>People.</b> Teams rosters for both chats on ${day(p.capturedOn)}. “Haven’t posted” compares today’s members with everyone who posted this year.</li>
      <li><b>Transcripts.</b> Teams lists ${t.listed} transcribed ATV calls (${t.listedBySeries.hf} Tuesdays, ${t.listedBySeries.cc} Fridays) from ${day(t.firstListed)}. Hours and the longest call come from those records. We could read ${t.read} of them (${day(t.readRange[0])}–${day(t.readRange[1])}); the earlier ones were access-restricted. Word and phrase counts come from those ${t.read}. Teams cleans up filler, so “um” is undercounted.</li>
      <li><b>Words.</b> Simple, case-insensitive matches. Plurals count.</li>
      <li><b>ATV World.</b> From the live tracker posts on ${day(last.date)}.</li>
      <li><b>No names.</b> Nothing here identifies anyone. The repo holds only the totals.</li>
    </ul>
  </div>
</section>`
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>ATV Wrapped 2026 · All the Vibes</title>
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
html{scroll-snap-type:y mandatory;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--w-night);color:var(--w-cream);font:400 16px/1.4 "Segoe UI",Aptos,Calibri,-apple-system,BlinkMacSystemFont,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
img{image-rendering:pixelated;display:block}
h1,p,ol,ul,dl,dd,figure{margin:0;padding:0}
.card{position:relative;min-height:100svh;padding:clamp(28px,6vw,104px) clamp(24px,7vw,128px) clamp(64px,9vh,104px);display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);align-items:center;gap:clamp(24px,4vw,72px);scroll-snap-align:start;overflow:hidden}
.c-night{background:var(--w-night);color:var(--w-cream)} .c-wine{background:var(--w-wine);color:var(--w-cream)}
.c-gold{background:var(--w-gold);color:var(--w-ink)} .c-cream{background:var(--w-cream);color:var(--w-ink)}
.kicker{font:700 clamp(12px,1.05vw,18px)/1.2 Consolas,"Courier New",monospace;letter-spacing:.12em;text-transform:uppercase;margin-bottom:clamp(14px,2.4vh,28px);display:flex;align-items:center;gap:12px}
.kicker::before{content:"";width:.6em;height:.6em;background:currentColor;transform:rotate(45deg);flex:none}
.c-night .kicker,.c-wine .kicker{color:var(--w-gold)} .c-gold .kicker,.c-cream .kicker{color:var(--w-wine)}
.big{font:900 clamp(88px,min(13vw,24vh),260px)/.9 "Segoe UI",sans-serif;letter-spacing:-.055em;margin-left:-.04em;font-variant-numeric:tabular-nums;white-space:nowrap}
.big .of{font-size:.36em;letter-spacing:-.03em;font-weight:800;margin-left:.12em}
.c-night .big,.c-wine .big{color:var(--w-gold)} .c-cream .big,.c-gold .big{color:var(--w-wine)}
.big-ish{font:900 clamp(44px,min(5.6vw,10vh),104px)/1 "Segoe UI",sans-serif;letter-spacing:-.04em;max-width:15ch;text-wrap:balance}
.line{font:700 clamp(24px,min(2.6vw,4.6vh),46px)/1.18 "Segoe UI",sans-serif;letter-spacing:-.025em;margin-top:clamp(10px,1.6vh,20px);max-width:22ch;text-wrap:balance}
.aside{font-size:clamp(17px,min(1.45vw,2.7vh),26px);line-height:1.45;margin-top:clamp(16px,2.6vh,30px);max-width:38ch;text-wrap:pretty;opacity:.92}
.small{font:600 clamp(13px,1.05vw,18px) Consolas,monospace;letter-spacing:.04em;margin-top:18px;opacity:.85}
.foot{position:absolute;left:clamp(24px,7vw,128px);right:clamp(24px,7vw,128px);bottom:clamp(20px,3.4vh,40px);font:600 clamp(11px,.85vw,15px)/1.35 Consolas,monospace;letter-spacing:.03em;opacity:.7}
.art{width:min(100%,62vh);justify-self:center;align-self:center}
.art-big{width:min(100%,64vh)}
.art-peek{width:min(90%,56vh);align-self:end;margin-bottom:-6vh}
.art-corner{position:absolute;right:clamp(16px,3vw,48px);top:clamp(16px,4vh,48px);width:clamp(84px,9vw,150px);grid-column:auto}
.copy.full{grid-column:1/-1}
/* cover */
.cover{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.cover .sky{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:72% 50%}
.cover-in{position:relative}
.logo{width:min(100%,640px);height:auto}
.lede{font:700 clamp(22px,2.1vw,38px)/1.2 "Segoe UI",sans-serif;letter-spacing:-.02em;margin-top:clamp(18px,3vh,36px)}
.art-cover{position:relative;width:min(100%,66vh)}
/* contribution graph + heatmap */
.viz{min-width:0}
.graph{--cell:clamp(6px,min(.95vw,1.6vh),15px);display:grid;gap:6px;overflow:hidden}
.g-months{display:grid;grid-template-columns:repeat(51,var(--cell));column-gap:2px;font:700 clamp(10px,.8vw,13px) Consolas,monospace;opacity:.8}
.g-months b{white-space:nowrap;font-weight:700}
.g-cells{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,var(--cell));grid-auto-columns:var(--cell);gap:2px}
.g-cells i,.heat i,figcaption i{display:block;width:100%;aspect-ratio:1}
.g-x{visibility:hidden}
.g0{background:color-mix(in srgb,currentColor 10%,transparent)}
.g1{background:color-mix(in srgb,var(--w-rose) 55%,transparent)} .g2{background:var(--w-rose)} .g3{background:color-mix(in srgb,var(--w-gold) 70%,var(--w-rose))} .g4{background:var(--w-gold)}
.c-gold .g1{background:color-mix(in srgb,var(--w-wine) 25%,transparent)} .c-gold .g2{background:color-mix(in srgb,var(--w-wine) 50%,transparent)} .c-gold .g3{background:color-mix(in srgb,var(--w-wine) 78%,transparent)} .c-gold .g4{background:var(--w-wine)}
figcaption{display:flex;align-items:center;gap:5px;margin-top:14px;font:600 clamp(11px,.85vw,14px) Consolas,monospace;opacity:.85}
figcaption i{width:clamp(9px,.9vw,14px)}
figcaption span:first-child{margin-right:4px} figcaption span:last-child{margin-left:4px}
.heat{display:grid;grid-template-columns:auto repeat(24,minmax(0,1fr));gap:3px;align-items:center;font:700 clamp(10px,.85vw,14px) Consolas,monospace;max-width:640px}
.heat b{font-weight:700;padding-right:8px}
.heat em{font-style:normal;opacity:.8;white-space:nowrap}
/* bars */
.bars{list-style:none;display:grid;gap:clamp(10px,1.8vh,18px);max-width:560px;width:100%}
.bars li{display:grid;grid-template-columns:2.2em 1fr auto;align-items:center;gap:14px;font:700 clamp(16px,1.4vw,24px) Consolas,monospace}
.bk{font-size:1.35em;line-height:1}
.bt{height:clamp(18px,2.6vh,30px);background:color-mix(in srgb,var(--w-cream) 14%,transparent)}
.bt i{display:block;height:100%;background:var(--w-gold);box-shadow:inset 0 -5px 0 color-mix(in srgb,var(--w-ink) 18%,transparent)}
.bars li:first-child .bt i{background:var(--w-cream)}
.bv{min-width:4.4ch;text-align:right;font-variant-numeric:tabular-nums}
/* regulars */
.stackwrap{width:100%;align-self:center}
.stack{display:flex;height:clamp(110px,20vh,200px);width:100%;gap:4px}
.stack i{display:block;background:var(--w-wine)} .stack i:nth-child(2){background:color-mix(in srgb,var(--w-wine) 55%,var(--w-cream))} .stack i:nth-child(3){background:color-mix(in srgb,var(--w-wine) 16%,var(--w-cream))}
.legend{list-style:none;display:flex;gap:4px;margin-top:10px}
.legend li{font:600 clamp(13px,1.05vw,17px)/1.3 Consolas,monospace}
.legend b{display:block;font:900 clamp(22px,2.2vw,38px)/1.1 "Segoe UI",sans-serif;color:var(--w-wine)}
/* topics */
.charts{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,4vw,72px);margin-top:clamp(18px,3.4vh,40px);max-width:1040px}
.chart-h{font:700 clamp(12px,1vw,17px) Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;margin-bottom:12px;color:var(--w-wine)}
.rank{list-style:none;counter-reset:r;display:grid;gap:clamp(6px,1.1vh,12px)}
.rank li{counter-increment:r;display:flex;align-items:baseline;gap:14px;font:800 clamp(20px,min(2.2vw,4vh),40px)/1.1 "Segoe UI",sans-serif;letter-spacing:-.02em;border-bottom:2px solid color-mix(in srgb,var(--w-ink) 14%,transparent);padding-bottom:6px}
.rank li::before{content:counter(r);font:700 .62em Consolas,monospace;color:var(--w-wine);width:1.2em}
.rank b{margin-left:auto;font:700 .66em Consolas,monospace;font-variant-numeric:tabular-nums}
.topics .copy{grid-column:1/-1}
/* contribution graph spans the card */
.graph-card{grid-template-columns:1fr;align-content:center}
.graph-card .graph{--cell:min(21px,calc((100vw - 2 * clamp(24px,7vw,128px) - 100px) / 51))}
/* house rule */
.slide{justify-self:center;width:min(100%,520px);aspect-ratio:16/10;background:var(--w-ink);color:var(--w-cream);display:grid;place-items:center;position:relative;box-shadow:12px 12px 0 var(--w-wine)}
.slide span{font:800 clamp(26px,3vw,52px) "Segoe UI",sans-serif;letter-spacing:-.03em}
.slide s{position:absolute;inset:12% 6%;background:linear-gradient(to top right,transparent calc(50% - 4px),var(--w-wine) calc(50% - 4px),var(--w-wine) calc(50% + 4px),transparent calc(50% + 4px))}
/* tally */
.tally{list-style:none;display:grid;gap:0;width:100%;max-width:640px;justify-self:end}
.tally li{display:flex;align-items:baseline;gap:16px;padding:clamp(9px,1.5vh,16px) 0;border-bottom:2px dashed color-mix(in srgb,var(--w-cream) 30%,transparent)}
.tally q{font:700 clamp(18px,min(1.7vw,3.2vh),30px)/1.2 "Segoe UI",sans-serif;quotes:"“" "”"}
.tally b{margin-left:auto;font:900 clamp(26px,min(2.8vw,5vh),50px)/1 "Segoe UI",sans-serif;color:var(--w-gold);white-space:nowrap;font-variant-numeric:tabular-nums}
.tally small{font:700 .38em Consolas,monospace;color:var(--w-cream);margin-left:6px;letter-spacing:.02em}
/* longest call */
.timebar{width:100%;max-width:620px;display:grid;gap:10px}
.timebar p{font:700 clamp(12px,1vw,17px) Consolas,monospace;letter-spacing:.1em;text-transform:uppercase}
.timebar i{display:block;height:clamp(34px,6vh,64px);background:color-mix(in srgb,var(--w-cream) 70%,transparent)}
.timebar i.hot{background:var(--w-gold);margin-bottom:6px}
/* ATV World steps */
.steps{display:grid;grid-template-columns:repeat(${tr.length},1fr);gap:6px;align-items:end;height:clamp(220px,46vh,460px);max-width:640px;width:100%;position:relative;padding-bottom:30px}
.steps div{height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;position:relative}
.steps b{font:800 clamp(13px,1.2vw,20px) Consolas,monospace}
.steps i{display:block;width:100%;background:var(--w-wine);box-shadow:inset 0 5px 0 color-mix(in srgb,var(--w-cream) 45%,transparent)}
.steps div:last-child i{background:var(--w-night)}
.steps em{position:absolute;bottom:-26px;font:700 clamp(10px,.8vw,13px) Consolas,monospace;font-style:normal;white-space:nowrap}
.steps figcaption{position:absolute;bottom:-58px;left:0;margin:0}
/* deep cuts */
.cuts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,3vh,34px) clamp(20px,3vw,56px);margin-top:8px}
.cuts p{font-size:clamp(16px,min(1.3vw,2.5vh),23px);line-height:1.35;border-top:3px solid var(--w-wine);padding-top:12px;text-wrap:pretty}
.cuts b{display:block;font:900 clamp(34px,min(3.6vw,6.4vh),66px)/1 "Segoe UI",sans-serif;letter-spacing:-.04em;color:var(--w-wine);margin-bottom:6px}
/* summary */
.summary{grid-template-columns:1fr;align-content:center;justify-items:start;gap:clamp(18px,3vh,36px)}
.sum-head{display:flex;align-items:end;gap:28px;flex-wrap:wrap}
.sum-head .kicker{margin:0 0 6px}
.logo-sm{width:clamp(220px,26vw,420px);height:auto}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,2vw,28px);width:min(100%,1180px);position:relative;z-index:1}
.tiles div{border-top:3px solid var(--w-gold);padding-top:12px}
.tiles dt{font:700 clamp(11px,.95vw,16px) Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.85}
.tiles dd{font:900 clamp(34px,min(4.2vw,7.4vh),80px)/1.05 "Segoe UI",sans-serif;letter-spacing:-.04em;color:var(--w-gold);margin-top:6px;font-variant-numeric:tabular-nums}
.signoff{font:800 clamp(24px,2.4vw,42px) "Segoe UI",sans-serif;letter-spacing:-.02em}
.art-sum{position:absolute;right:clamp(10px,3vw,60px);bottom:clamp(10px,3vh,40px);width:clamp(170px,20vw,340px);opacity:.95}
/* method */
.method ul{list-style:none;display:grid;gap:14px;max-width:980px;margin-top:6px}
.method li{font-size:clamp(15px,min(1.2vw,2.3vh),21px);line-height:1.5;padding-left:20px;position:relative}
.method li::before{content:"";position:absolute;left:0;top:.62em;width:8px;height:8px;background:var(--w-wine)}
@media (max-width:820px),(max-aspect-ratio:1/1){
  .card{grid-template-columns:1fr;align-content:center;gap:28px;padding-bottom:96px}
  .big{font-size:clamp(72px,21vw,180px)}
  .cover .sky{object-position:3% 100%}
  .art,.art-big{width:min(78%,40vh);justify-self:center}
  .art-peek{margin-bottom:0}
  .art-cover{width:min(70%,36vh);justify-self:end}
  .charts{grid-template-columns:1fr;gap:22px}
  .cuts{grid-template-columns:1fr 1fr}
  .tiles{grid-template-columns:1fr 1fr}
  .tally{justify-self:stretch}
  .art-sum{width:clamp(110px,26vw,180px);opacity:.5}
  .graph{--cell:clamp(4px,1.45vw,9px)}
  .heat{gap:2px}
  .steps{height:clamp(200px,34vh,320px)}
}
@media (max-width:460px){.cuts{grid-template-columns:1fr}.cuts p:nth-child(n+7){display:none}}
@media print{
  @page{size:1600px 900px;margin:0}
  html{scroll-snap-type:none}
  .card{height:900px;min-height:0;break-after:page;page-break-after:always}
}
</style>
</head>
<body>
<main>
${cards.join('\n')}
</main>
</body>
</html>
`;
};
