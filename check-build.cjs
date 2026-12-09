const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['index.html','dist/index.html','ULKA-Homepage-Preview.html']){
 const html=fs.readFileSync(file,'utf8');
 for(const [,attrs,code]of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!attrs.includes('type="module"'))new vm.Script(code);
 assert.equal((html.match(/<main\b/g)||[]).length,1);for(const page of ['home','about','collections','men','women'])assert(html.includes('id="page-'+page+'"'));
}
const preview=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');assert(!/<script[^>]*src=/.test(preview));assert.equal((preview.match(/data:video\/mp4;base64,/g)||[]).length,2);assert(preview.includes('window.ulkaStandalone=true'));
const css=fs.readFileSync('src/routing.css','utf8');assert(css.includes('overflow-x:clip'));
console.log('Passed: source/built/offline script syntax, one live page outlet, five page templates, embedded assets and responsive overflow guard.');
