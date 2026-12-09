const fs=require('node:fs');
const html=fs.readFileSync('src/preview-template.html','utf8');
if(fs.existsSync('src/layout.html'))throw Error('Migration already complete');
fs.mkdirSync('src/pages',{recursive:true});fs.mkdirSync('src/shared',{recursive:true});
const main=html.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
const hero=main.slice(0,main.indexOf('<div class="note">'));
const note=main.match(/<div class="note">[\s\S]*?<\/div>/)[0];
const discover=main.match(/<section id="discover">[\s\S]*?<\/section>/)[0];
const collection=main.match(/<section class="collection"[\s\S]*?<\/section>/)[0];
const story=main.match(/<section class="story"[\s\S]*?<\/section>/)[0];
let header=html.match(/<header[\s\S]*?<\/header>/)[0];
const nav=header.match(/<nav[\s\S]*?<\/nav>/)[0];
const icons={};for(const [name,index] of Object.entries({home:0,about:6,collections:5,men:2,women:3})){
 const tag=nav.match(new RegExp('<(?:a|button)\\b[^>]*class="dock-item[^>]*data-nav-index="'+index+'"[\\s\\S]*?<svg[\\s\\S]*?<\\/svg>'))[0];icons[name]=tag.match(/<svg[\s\S]*?<\/svg>/)[0];
}
fs.writeFileSync('src/shared/nav-icons.json',JSON.stringify(icons,null,2));
header=header.replace(/<nav[\s\S]*?<\/nav>/,'<!--PRIMARY_NAV-->');
function links(s){return s.replace(/<a\b[^>]*>/g,tag=>{const href=tag.match(/href="([^"]*)"/)?.[1],filter=tag.match(/data-filter="([^"]*)"/)?.[1];if(!href?.startsWith('#'))return tag;let path='/';if(href==='#story')path='/about';if(href==='#collection'||href==='#discover'){path='/collections';if(filter==='Men')path='/men';else if(filter==='Women')path='/women';else if(filter==='Unisex')path='/collections?category=Unisex';else if(filter==='Celestial'||filter==='Oud')path='/collections?collection='+filter}return tag.replace('href="'+href+'"','href="'+path+'"')})}
const catalog=collection.replace('<h2 id="collection-title">','<h1 id="collection-title">').replace('collection</h2>','collection</h1>');
fs.writeFileSync('src/shared/catalog.html',links(catalog));
const featured=collection.replace(/<div class="filters"[\s\S]*?<\/div>/,'').replace('The fragrance collection','Featured fragrances');
fs.writeFileSync('src/pages/home.html',links(hero+note+featured+'<section class="home-highlight"><h2>More than a fragrance.<br>A feeling.</h2><a href="/about" class="pill dark">Our story</a></section>'));
fs.writeFileSync('src/pages/about.html',links('<section class="about-introduction"><h1>Beyond Fashion</h1><p>An intimate expression of who you are.<br>Find the fragrance that feels like you.</p></section>'+story));
fs.writeFileSync('src/pages/collections.html',links(discover)+'<!--CATALOG-->');
fs.writeFileSync('src/pages/men.html','<!--CATALOG-->');
fs.writeFileSync('src/pages/women.html','<!--CATALOG-->');
let head=html.match(/<head>([\s\S]*?)<\/head>/)[1].replace(/<style>[\s\S]*?<\/style>/g,'').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'');
head=head.replace(/<link[^>]*href="\/src\/[^>]*>/g,'');
const footer=html.match(/<footer>[\s\S]*?<\/footer>/)[0];
const dialogs=html.slice(html.indexOf('<dialog id="bag-dialog">'),html.indexOf('<script>',html.indexOf('<dialog id="bag-dialog">')));
const intro=html.match(/<template id="ulka-intro-template">[\s\S]*?<\/template>/)[0];
fs.writeFileSync('src/layout.html','<!doctype html><html lang="en"><head>'+head+'<!--HEAD--></head><body>'+intro+links(header)+'<main id="main-content" tabindex="-1"></main>'+links(footer)+dialogs+'<!--PAGES--><!--SCRIPTS--></body></html>');
const store=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.trim().startsWith('const perfumes='));
fs.writeFileSync('src/storefront.js',store);
console.log('Extracted existing sections into route pages and shared layout/catalog/store logic');
