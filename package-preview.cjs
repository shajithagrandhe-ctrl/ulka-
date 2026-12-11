const fs=require('node:fs'),path=require('node:path');
let html=fs.readFileSync('dist/index.html','utf8');
const assets={};const photos=fs.readdirSync('public/products').filter(name=>/\.(jpg|png)$/.test(name)).map(name=>['/products/'+name,name.endsWith('.png')?'image/png':'image/jpeg']);for(const [url,mime]of [...photos,...fs.readdirSync('public/campaign').filter(name=>/\.(jpg|png)$/.test(name)).map(name=>['/campaign/'+name,name.endsWith('.png')?'image/png':'image/jpeg']),['/hero.png','image/png'],['/videos/ulka-intro.mp4','video/mp4']])assets[url]='data:'+mime+';base64,'+fs.readFileSync(path.join('public',url.slice(1))).toString('base64');
html=html.replace(/<link[^>]*href="\/?(?:\.\/)?([^"]+\.css)"[^>]*>/g,(match,file)=>file.startsWith('http')?match:'<style>'+fs.readFileSync(path.join('dist',file),'utf8')+'</style>');
html=html.replace(/<script[^>]*src="\/?(?:\.\/)?([^"]+\.js)"[^>]*><\/script>/g,(_,file)=>'<script type="module">'+fs.readFileSync(path.join('dist',file),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
html=html.replace('<head>','<head><script>window.ulkaStandalone=true;window.ulkaAssets='+JSON.stringify(assets)+';</script>');
for(const [,attrs,script]of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(!attrs.includes('type="module"'))new(require('node:vm').Script)(script);
fs.writeFileSync('ULKA-Homepage-Preview.html',html);
console.log('Packaged offline preview with hash navigation and each original asset embedded once');
