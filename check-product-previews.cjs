const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const errors=[],log=new VirtualConsole();log.on('jsdomError',error=>errors.push(error.message));
const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://ulka.test/collections',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:log,beforeParse(w){
 w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};w.HTMLMediaElement.prototype.pause=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
}});
const w=dom.window,d=w.document;
const click=selector=>{const node=d.querySelector(selector);assert(node,'Missing '+selector);node.click()};
assert.equal(d.querySelectorAll('main .product').length,3);
assert.equal(w.ulkaProducts.length,3);
assert.equal(new Set(w.ulkaProducts.map(p=>p.image)).size,3);
assert.equal(new Set(w.ulkaProducts.map(p=>p.boxImage)).size,3);

for(const id of [1,2,3]){
 click(`main [data-product-open="${id}"]`);
 const page=d.querySelector('#product-page-root [data-product-id]');
 assert.equal(page.dataset.productId,String(id));
 assert(page.querySelector('.price-original').textContent.includes('1,899'));
 assert(page.querySelector('.price-current').textContent.includes('1,499'));
 const thumbs=page.querySelectorAll('.product-gallery-thumb');assert.equal(thumbs.length,2);
 thumbs[1].click();assert(page.querySelector('#product-main-image').src.includes('-box.jpg'));
 assert.equal(d.querySelectorAll('.remaining-products-grid .product').length,2);
 w.ulkaRouter.navigate('/collections');
}

assert.equal(w.ulkaHeroSlides.length,3);
for(const slide of w.ulkaHeroSlides){assert(fs.existsSync('public'+slide.src));assert(w.ulkaProducts.some(p=>p.id===slide.productId));}
assert.equal(w.ulkaShowcaseSlides.length,3);
for(const slide of w.ulkaShowcaseSlides){assert(fs.existsSync('public'+slide.src));assert(w.ulkaProducts.some(p=>p.id===slide.productId));}
assert.deepEqual(errors,[]);dom.window.close();
console.log('Passed: 3 unique bottles & box images, product pages, image switching, remaining 2 products, OrbitSlider & ColourWash slides.');
