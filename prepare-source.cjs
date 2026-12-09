const fs=require('node:fs');
const h=fs.readFileSync('dist/index.html','utf8');
fs.mkdirSync('src',{recursive:true});fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('src/styles.css','@import "tailwindcss";\n'+h.match(/<style>([\s\S]*?)<\/style>/)[1]);
fs.copyFileSync('dist/hero.jpg','public/hero.png');
