const fs=require('node:fs');let store=fs.readFileSync('src/storefront.js','utf8');
const start=store.indexOf('function render('),end=store.indexOf('function toast(');const original=store.slice(start,end);
const card=original.slice(original.indexOf('.map(p=>')+8,original.lastIndexOf(").join('')")).replace('src="hero.jpg"','src="${window.ulkaAssets?.[\'/hero.png\']||\'/hero.png\'}"');
const render=`function productCard(p){return ${card}}\nfunction render(filter='All'){
 const target=$('#products');if(!target)return;current=filter;
 const config=window.ulkaPageConfig||{};
 let items=perfumes.filter(p=>!config.category||p.category===config.category).filter(p=>filter==='All'||p.category===filter||p.collection===filter);
 if(config.featured)items=items.slice(0,3);
 const title=$('#collection-title');if(title)title.textContent=config.featured?'Featured fragrances':config.category?config.category+(config.category==='Unisex'?' collection':'’s collection'):filter==='All'?'The fragrance collection':filter+' collection';
 document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter||(filter==='All'&&config.category===b.dataset.filter))));
 target.innerHTML=items.length?items.map(productCard).join(''):'<p class="empty-collection">No fragrances match this filter. Choose All to explore this collection.</p>';
}\n`;
store=store.slice(0,start)+render+store.slice(end);
store=store.replace(/const f=e.target.closest\('\[data-filter\]'\);if\(f\)\{[\s\S]*?\}const a=/,'const a=');
store=store.replace(/\$\('#motion'\)\.onclick=[\s\S]*?;document.querySelectorAll\('dialog'\)/,"document.querySelectorAll('dialog')");
store=store.replace('render();updateBag();','updateBag();');
new(require('vm').Script)(store);fs.writeFileSync('src/storefront.js',store);console.log('Adapted shared product rendering; retained product data and cart actions');
