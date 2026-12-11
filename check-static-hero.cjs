const fs=require('node:fs'),assert=require('node:assert/strict');
const home=fs.readFileSync('src/pages/home.html','utf8');
assert(home.includes('/campaign/ulka-three-bottles.jpg'));assert(!home.includes('<video'));assert(!home.includes('id="motion"'));assert(!home.includes('class="note"'));
const order=['campaign-hero','featured-collection','gender-editorial','colour-story'].map(x=>home.indexOf(x));assert(order.every(x=>x>=0));assert.deepEqual([...order].sort((a,b)=>a-b),order);
assert(fs.statSync('public/campaign/ulka-three-bottles.jpg').size>100000);
const preview=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');assert.equal((preview.match(/data:video\/mp4;base64,/g)||[]).length,1);
assert(preview.includes('"/campaign/ulka-three-bottles.jpg":"data:image/jpeg;base64,'));assert(!preview.includes('"/videos/ulka-hero-clean.mp4":"data:video'));
console.log('Passed: static banner, approved Home order and offline campaign images; intro is the only embedded video.');

const built=fs.readFileSync("dist/index.html","utf8"),cssPath=built.match(/href="(\/assets\/app-[^"]+\.css)"/)[1],css=fs.readFileSync("dist"+cssPath,"utf8");assert(/width:\s*clamp\(220px,\s*25vw,\s*380px\)/.test(css),"Build must retain responsive arbitrary values");assert(/clip-path:\s*inset\(0 -0?\.3em\)/.test(css),"Build must retain caption clipping");
