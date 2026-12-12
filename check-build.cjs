const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['index.html','dist/index.html','ULKA-Homepage-Preview.html']){
 const html=fs.readFileSync(file,'utf8');
 for(const [,attrs,code]of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!attrs.includes('type="module"'))new vm.Script(code);
 assert.equal((html.match(/<main\b/g)||[]).length,1);for(const page of ['home','about','collections','men','women','unisex'])assert(html.includes('id="page-'+page+'"'));
}
const preview=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');assert(!/<script[^>]*src=/.test(preview));assert.equal((preview.match(/data:video\/mp4;base64,/g)||[]).length,1);assert(preview.includes('window.ulkaStandalone=true'));
const css=fs.readFileSync('src/routing.css','utf8');assert(css.includes('overflow-x:clip'));
console.log('Passed: source/built/offline script syntax, one live page outlet, six page templates, embedded assets and responsive overflow guard.');

const crypto=require('node:crypto');
for(const asset of JSON.parse(fs.readFileSync('fixtures/supplied-assets.json','utf8'))){
 const bytes=fs.readFileSync('public'+asset.path);assert.equal(bytes.length,asset.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),asset.sha256);
 assert.deepEqual(fs.readFileSync('dist'+asset.path),bytes);
 if(asset.path==='/videos/ulka-hero-clean.mp4')continue;
 const encoded='data:'+(asset.path.endsWith('.jpg')?'image/jpeg':'video/mp4')+';base64,'+bytes.toString('base64');assert(preview.includes(encoded));assert.equal(preview.split(encoded).length-1,1);
}
console.log('Passed: four exact original photos and archived hero video, unchanged original bytes, all production paths and one offline embedding per asset.');

const commerce=fs.readFileSync("src/demo-commerce.js","utf8").trim();for(const target of ["index.html","dist/index.html","ULKA-Homepage-Preview.html"]){const content=fs.readFileSync(target,"utf8");assert(content.includes(commerce),target+" must contain the current checkout source")}
