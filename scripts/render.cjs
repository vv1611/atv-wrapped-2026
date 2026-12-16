// Exports atv-wrapped-2026.pdf and poster.png, and writes review screenshots to renders/ (gitignored).
// Needs Microsoft Edge and playwright-core:  npm install --no-save playwright-core
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),OUT=path.join(ROOT,'renders');
fs.mkdirSync(OUT,{recursive:true});
const page=f=>pathToFileURL(path.join(ROOT,f)).href;
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true});
  try{
    const errors=[];
    // PDF: one 1600x900 page per card.
    const pdf=await b.newPage({viewport:{width:1600,height:900},colorScheme:'light'});
    pdf.on('pageerror',e=>errors.push(e.message));
    await pdf.goto(page('index.html'));await pdf.emulateMedia({media:'print'});
    await pdf.pdf({path:path.join(ROOT,'atv-wrapped-2026.pdf'),width:'1600px',height:'900px',printBackground:true});
    // Poster: the summary card at 1200x1200.
    const sq=await b.newPage({viewport:{width:1200,height:1200},colorScheme:'light'});
    await sq.goto(page('index.html'));
    await sq.locator('#summary').screenshot({path:path.join(ROOT,'poster.png')});
    // Review shots: every card on desktop, phone and dark mode.
    for(const [name,vp,scheme] of [['desktop',{width:1440,height:900},'light'],['phone',{width:390,height:844},'light'],['dark',{width:1280,height:800},'dark']]){
      const p=await b.newPage({viewport:vp,colorScheme:scheme,deviceScaleFactor:1});
      p.on('pageerror',e=>errors.push(name+': '+e.message));
      await p.goto(page('index.html'));
      const cards=await p.locator('section.card').all();
      for(let i=0;i<cards.length;i++){await cards[i].scrollIntoViewIfNeeded();await cards[i].screenshot({path:path.join(OUT,`${name}-${String(i+1).padStart(2,'0')}.png`)})}
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('section.card')].map((c,i)=>({i:i+1,h:Math.round(c.getBoundingClientRect().height),wide:c.scrollWidth>c.clientWidth+1})).filter(x=>x.wide||x.h>innerHeight*1.02));
      console.log(name,'cards',cards.length,'oversized',JSON.stringify(overflow));
    }
    const comp=await b.newPage({viewport:{width:1440,height:900},colorScheme:'light'});
    comp.on('pageerror',e=>errors.push('companion: '+e.message));
    await comp.goto(page('call-companion.html'));
    await comp.screenshot({path:path.join(OUT,'companion-full.png'),fullPage:true});
    console.log('errors',JSON.stringify(errors));
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
