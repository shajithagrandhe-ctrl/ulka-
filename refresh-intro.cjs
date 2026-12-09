const fs=require('node:fs');
for(const file of ['src/preview-template.html','dist/index.html']){
 let html=fs.readFileSync(file,'utf8');
 for(const [marker,source] of [['data-ulka-intro-bootstrap','src/brand-intro-bootstrap.js'],['data-ulka-intro-controller','src/brand-intro.js']]){
  html=html.replace(new RegExp('<script '+marker+'>[\\s\\S]*?<\\/script>'),()=>'<script '+marker+'>\n'+fs.readFileSync(source,'utf8')+'\n</script>');
 }
 fs.writeFileSync(file,html);
}
fs.copyFileSync('src/brand-intro.css','dist/brand-intro.css');
