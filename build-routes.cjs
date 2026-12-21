const fs=require('node:fs');
const routes=JSON.parse(fs.readFileSync('src/routes.json','utf8'));
const extraPaths=['/product','/product/nude-vanilla','/product/oeno-water','/product/candy-boo'];
const entry=fs.readFileSync('dist/index.html');
for(const route of [...routes,...extraPaths.map(path=>({path}))]){
  if(route.path==='/')continue;
  fs.mkdirSync('dist'+route.path,{recursive:true});
  fs.writeFileSync('dist'+route.path+'/index.html',entry);
}
console.log('Emitted direct-entry HTML for all '+(routes.length+extraPaths.length)+' URL routes');
