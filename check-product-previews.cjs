const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {JSDOM,VirtualConsole}=require('jsdom');
const errors=[],log=new VirtualConsole();log.on('jsdomError',error=>errors.push(error.message));
const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://ulka.test/collections',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:log,beforeParse(w){
 w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};w.HTMLMediaElement.prototype.pause=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
}});
const w=dom.window,d=w.document,dialog=d.querySelector('#product-dialog');
const click=selector=>{const node=d.querySelector(selector);assert(node,'Missing '+selector);node.click()};
assert.equal(d.querySelectorAll('main .product').length,30);
assert.equal(new Set(w.ulkaProducts.map(p=>p.displayImage||p.image)).size,30);
for(let id=1;id<=30;id++){
 const card=d.querySelector(`main [data-product-id="${id}"]`);assert(!card.querySelector('select,[data-add]'),'Catalogue has image/name/price only');
 click(`main [data-product-open="${id}"]`);assert(dialog.open);const detail=dialog.querySelector('[data-product-id]');
 assert.equal(detail.dataset.productId,String(id));assert.equal(detail.querySelector('h2').textContent,card.querySelector('h3').textContent);
 assert.equal(detail.querySelector('img').src,card.querySelector('img').src);assert(fs.existsSync('public'+new URL(card.querySelector('img').src).pathname));
 click('#product-dialog [data-add]');assert.equal(detail.querySelector('[data-add]').textContent,'Added to bag');click('#product-dialog [data-close]');assert(!dialog.open);
}
assert.equal(d.getElementById('bag-count').textContent,'30');click('main [data-like="8"]');assert(!dialog.open);assert.equal(d.querySelector('main [data-like="8"]').getAttribute('aria-pressed'),'true');
click('main [data-product-open="1"]');const size=dialog.querySelector('[data-size]');size.value='100';size.dispatchEvent(new w.Event('change',{bubbles:true}));
assert.equal(dialog.querySelector('[data-add]').textContent,'Add to bag');assert.equal(dialog.querySelector('.detail-price').textContent,'₹1,699');
click('#product-dialog [data-add]');assert.equal(dialog.querySelector('[data-add]').textContent,'Added to bag');assert.equal(d.getElementById('bag-count').textContent,'31');
click('#product-dialog [data-close]');click('main [data-product-open="1"]');assert.equal(dialog.querySelector('[data-size]').value,'100');
click('[data-qty="30"][data-delta="-1"]');assert.equal(dialog.querySelector('[data-add]').textContent,'Add to bag');
w.ulkaRouter.navigate('/about');assert(!dialog.open);w.ulkaRouter.navigate('/');assert(!d.querySelector('.hero #motion,main video,main .note'));assert(d.getElementById('motion').hidden);
assert.deepEqual([...d.querySelectorAll('main .product')].map(x=>Number(x.dataset.productId)),[7,8,9]);assert.equal(w.ulkaShowcaseSlides.length,8);
for(const slide of w.ulkaShowcaseSlides){assert(fs.existsSync('public'+slide.src));assert(slide.colour.startsWith('linear-gradient'));assert(w.ulkaProducts.some(p=>p.id===slide.productId));}
assert(d.querySelector('.gender-women[href="/women"]'));assert(d.querySelector('.gender-men[href="/men"]'));assert(d.querySelector('main [data-product-id="8"] img').src.endsWith('/candy-boo-bottle.png'));
for(const [file,hash]of Object.entries(JSON.parse(fs.readFileSync('fixtures/redesign-splash.json','utf8'))))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,file+' splash changed');
assert.deepEqual(errors,[]);dom.window.close();console.log('Passed: 30 unique photos, all popup/cart flows, size/removal feedback, 3 featured products, category links, 8 showcase photos and unchanged splash files.');
