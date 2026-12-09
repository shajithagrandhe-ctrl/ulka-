const fs=require('node:fs');
for(const file of ['src/preview-template.html','dist/index.html']){
 const html=fs.readFileSync(file,'utf8').replace(/<script data-hero-video>[\s\S]*?<\/script>/,()=>'<script data-hero-video>\n'+fs.readFileSync('src/hero-video.js','utf8')+'\n</script>');
 fs.writeFileSync(file,html);
}
fs.copyFileSync('src/hero-video.css','dist/hero-video.css');
