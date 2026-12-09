const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const name='watermark-removed-gemini_generated_video_43667efd.mp4';
const original=path.resolve('..','imports','video',name);
const bytes=fs.readFileSync(original);
fs.copyFileSync(original,path.join('public',name));fs.copyFileSync(original,path.join('dist',name));
const helper=fs.readFileSync('src/hero-video.js','utf8');
function patch(html,image,cssHref){
  if(html.includes('id="hero-video"'))throw new Error('Hero already integrated; do not duplicate the player');
  html=html.replace(/(<div class="hero">)(<img[^>]+class="hero-photo"[^>]*>)/,(_,open,poster)=>open+poster+`<video id="hero-video" class="hero-video" src="${name}" poster="${image}" autoplay muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1" disablepictureinpicture disableremoteplayback></video><div class="hero-video-scrim" aria-hidden="true"></div>`);
  if(!html.includes('id="hero-video"'))throw new Error('Existing hero not found');
  html=html.replace('</head>',`<link rel="stylesheet" href="${cssHref}"></head>`);
  return html.replace('</body>',`<script data-hero-video>\n${helper}\n</script></body>`);
}
for(const [file,image,css]of[['src/preview-template.html','hero.jpg','/src/hero-video.css'],['index.html','hero.png','/src/hero-video.css'],['dist/index.html','hero.png','./hero-video.css']]){
  fs.writeFileSync(file,patch(fs.readFileSync(file,'utf8'),image,css));
}
fs.copyFileSync('src/hero-video.css','dist/hero-video.css');
console.log('Integrated exact supplied MP4, SHA256 '+crypto.createHash('sha256').update(bytes).digest('hex'));
