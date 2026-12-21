const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['index.html','dist/index.html','ULKA-Homepage-Preview.html']){
 const html=fs.readFileSync(file,'utf8');
 for(const [,attrs,code]of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!attrs.includes('type="module"'))new vm.Script(code);
 assert.equal((html.match(/<main\b/g)||[]).length,1);
 for(const page of ['home','about','collections','unisex','product'])assert(html.includes('id="page-'+page+'"'),file+' missing page-'+page);
 assert(!html.includes('id="page-men"')&&!html.includes('id="page-women"'),file+' must not contain retired men/women pages');
}
const preview=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');
assert(!/<script[^>]*src=/.test(preview));
assert.equal((preview.match(/data:video\/mp4;base64,/g)||[]).length,1);
assert(preview.includes('window.ulkaStandalone=true'));
assert(fs.readFileSync('src/routing.css','utf8').includes('overflow-x:clip'));
for(const name of ['nude-vanilla-bottle.jpg','nude-vanilla-box.jpg','oeno-water-bottle.jpg','oeno-water-box.jpg','candy-boo-bottle.jpg','candy-boo-box.jpg']){
 const bytes=fs.readFileSync('public/products/'+name);
 assert.deepEqual(fs.readFileSync('dist/products/'+name),bytes,name+' must match in dist');
 const encoded='data:image/jpeg;base64,'+bytes.toString('base64');
 assert(preview.includes(encoded),name+' must be embedded in offline preview');
 assert.equal(preview.split(encoded).length-1,1,name+' must be embedded once');
}
const commerce=fs.readFileSync('src/demo-commerce.js','utf8').trim();
for(const target of ['index.html','dist/index.html','ULKA-Homepage-Preview.html']){
 assert(fs.readFileSync(target,'utf8').includes(commerce),target+' must contain current commerce source');
}
console.log('Passed: build, 5 templates (home/about/collections/unisex/product), 6 staged product photos, offline preview, and commerce sync.');
