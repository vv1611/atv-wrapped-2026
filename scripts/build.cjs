// Builds index.html (the Wrapped) and call-companion.html from data/stats.json and the pixel art in assets/.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
const stats=JSON.parse(fs.readFileSync(path.join(ROOT,'data','stats.json'),'utf8'));
const art={};
for(const f of fs.readdirSync(path.join(ROOT,'assets')).filter(f=>f.endsWith('.png')))
  art[path.basename(f,'.png')]='data:image/png;base64,'+fs.readFileSync(path.join(ROOT,'assets',f)).toString('base64');
const wrapped=require('../src/wrapped.cjs')(stats,art);
const companion=require('../src/companion.cjs')(stats,art);
fs.writeFileSync(path.join(ROOT,'index.html'),wrapped);
fs.writeFileSync(path.join(ROOT,'call-companion.html'),companion);
console.log('index.html',Math.round(wrapped.length/1024)+'KB','call-companion.html',Math.round(companion.length/1024)+'KB');
