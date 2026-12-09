const fs=require('node:fs');
let html=fs.readFileSync('dist/index.html','utf8');
html=html.replace(/<script>\s*\/\/ The standalone preview[\s\S]*?<\/script>/,'<script>\n'+fs.readFileSync('src/transitions.js','utf8')+'\n</script>');
fs.writeFileSync('dist/index.html',html);
