const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const errors=[],consoleLog=new VirtualConsole();consoleLog.on('jsdomError',error=>errors.push(error.message));
const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://ulka.test/collections',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:consoleLog,beforeParse(w){
 w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};
 w.HTMLMediaElement.prototype.pause=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
}});
const w=dom.window,d=w.document,dialog=d.querySelector('#product-dialog');
const click=selector=>{const node=d.querySelector(selector);assert(node,'Missing '+selector);node.click()};
assert.equal(d.querySelectorAll('main .product').length,14);
for(let id=1;id<=14;id++){
 click(`main [data-product-open="${id}"]`);assert(dialog.open);
 const card=d.querySelector(`main [data-product-id="${id}"]`),detail=dialog.querySelector('[data-product-id]');
 assert.equal(detail.dataset.productId,String(id));assert.equal(detail.querySelector('h2').textContent,card.querySelector('h3').textContent);
 click('#product-dialog [data-add]');assert.equal(detail.querySelector('[data-add]').textContent,'Added to bag');assert.equal(card.querySelector('[data-add]').textContent,'Added to bag');
 click('#product-dialog [data-close]');assert(!dialog.open);
}
assert.equal(d.getElementById('bag-count').textContent,'14');
for(const selector of ['main [data-product-id="8"] .product-details','main [data-product-id="8"] .product-info > p','main [data-product-id="8"] .product-photo img']){
 click(selector);assert(dialog.open,'Every product presentation entry opens the same popup');assert.equal(dialog.querySelector('h2').textContent,'Candy Boo');click('#product-dialog [data-close]');
}
click('main [data-like="8"]');assert(!dialog.open,'Saving a fragrance must not open its preview');
assert(!d.querySelector('main details.product-description'),'Details must open in the popup rather than expand inside the grid');
click('main [data-product-open="1"]');const size=dialog.querySelector('[data-size]');size.value='100';size.dispatchEvent(new w.Event('change',{bubbles:true}));
assert.equal(d.querySelector('main [data-size="1"]').value,'100');assert.equal(dialog.querySelector('[data-add]').textContent,'Add to bag');
assert.equal(dialog.querySelector('.detail-price').textContent,'₹1,699','The detail price must match the chosen size');
click('#product-dialog [data-add]');assert.equal(dialog.querySelector('[data-add]').textContent,'Added to bag');assert.equal(d.querySelector('main [data-add="1"]').textContent,'Added to bag');
assert.equal(d.getElementById('bag-count').textContent,'15');
w.ulkaRouter.navigate('/about');assert(!dialog.open,'Navigation must close the preview');
w.ulkaRouter.navigate('/');assert(!d.querySelector('.hero #motion'),'Remove the marked hero button');assert(!d.getElementById('motion').hidden,'Retain a menu motion control');
assert(!d.querySelector('main .note'),'Remove the marked design-preview announcement bar');
assert.equal(d.querySelectorAll('#concept-products .product').length,4);
for(const name of ['candy-boo-bottle','rose-atelier','emerald-dusk','blue-nocturne','amber-form']){
 const image=fs.readFileSync('public/products/'+name+'.png');assert.equal(image.toString('ascii',1,4),'PNG');assert(image.readUInt32BE(16)>=1000&&image.readUInt32BE(20)>=1200);
 assert.deepEqual(fs.readFileSync('dist/products/'+name+'.png'),image);
}
assert(d.querySelector('main [data-product-id="8"] img').src.endsWith('/candy-boo-bottle.png'));
for(const [id,name] of [[7,'oeno-water'],[9,'classico']])assert(d.querySelector(`main [data-product-id="${id}"] img`).src.endsWith('/'+name+'.jpg'));
assert.deepEqual(errors,[]);dom.window.close();
console.log('Passed: all 14 tap-to-open previews, matching images/titles, modal/cart size synchronization, add feedback, navigation cleanup, 5 generated image assets and preserved supplied bottles.');
