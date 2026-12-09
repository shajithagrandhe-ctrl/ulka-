const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const boot=fs.readFileSync('src/brand-intro-bootstrap.js','utf8');
const controller=fs.readFileSync('src/brand-intro.js','utf8');
const markup='<template id="ulka-intro-template"><div id="ulka-brand-intro" class="ulka-brand-intro" aria-hidden="true"><video src="/videos/ulka-intro.mp4" autoplay muted playsinline preload="auto" tabindex="-1" disablepictureinpicture disableremoteplayback></video></div></template>';
for(const file of ['src/preview-template.html','index.html','dist/index.html']){
 let html=fs.readFileSync(file,'utf8');
 if(html.includes('id="ulka-intro-template"'))throw Error('Intro already integrated: use refresh-intro.cjs');
 const css=file.startsWith('dist/')?'./brand-intro.css':'/src/brand-intro.css';
 html=html.replace('</head>',`<link rel="stylesheet" href="${css}"><script data-ulka-intro-bootstrap>\n${boot}\n</script></head>`);
 html=html.replace('<body>','<body>'+markup);
 html=html.replace('<script data-hero-video>',`<script data-ulka-intro-controller>\n${controller}\n</script><script data-hero-video>`);
 html=html.replace(/<script data-hero-video>[\s\S]*?<\/script>/,()=>'<script data-hero-video>\n'+fs.readFileSync('src/hero-video.js','utf8')+'\n</script>');
 html=html.replace(/<script>\s*\/\/ The standalone preview[\s\S]*?<\/script>/,()=>'<script>\n'+fs.readFileSync('src/transitions.js','utf8')+'\n</script>');
 fs.writeFileSync(file,html);
}
fs.mkdirSync('dist/videos',{recursive:true});fs.copyFileSync('public/videos/ulka-intro.mp4','dist/videos/ulka-intro.mp4');
fs.copyFileSync('src/brand-intro.css','dist/brand-intro.css');
// Mirror the single startup guard in the retained production bundle; no unrelated rebuild.
const dir='dist/assets';let html=fs.readFileSync('dist/index.html','utf8');
const entry=html.match(/src="\.\/assets\/([^\"]+\.js)"/)[1];
let bundle=fs.readFileSync(path.join(dir,entry),'utf8');
const before='window.ulkaNavigate=c,c(()=>{}),';
if(bundle.split(before).length!==2)throw Error('Cannot safely identify the existing initial-splash call');
bundle=bundle.replace(before,'window.ulkaNavigate=c,window.ulkaIntroOwnsEntry||c(()=>{}),');
const output='index-intro-'+crypto.createHash('sha256').update(bundle).digest('hex').slice(0,12)+'.js';
fs.writeFileSync(path.join(dir,output),bundle);html=html.replace(entry,output);fs.writeFileSync('dist/index.html',html);
fs.unlinkSync(path.join(dir,entry));
console.log('Intro integrated; existing navigation preserved; production entry '+output);
