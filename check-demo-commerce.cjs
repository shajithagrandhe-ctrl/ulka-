const fs=require('node:fs'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {JSDOM,VirtualConsole}=require('jsdom');
const errors=[],log=new VirtualConsole();log.on('jsdomError',e=>errors.push(e.message));
function load(storage={}){return new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://ulka.test/collections',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:log,beforeParse(w){
 w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};w.HTMLMediaElement.prototype.pause=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 Object.defineProperty(w.crypto,'subtle',{value:webcrypto.subtle});w.TextEncoder=TextEncoder;
 for(const [key,value]of Object.entries(storage))w.localStorage.setItem(key,value);
}})}
const pause=()=>new Promise(r=>setTimeout(r,20));
async function until(fn){for(let n=0;n<150;n++){if(fn())return;await pause()}throw Error('Timed out waiting for demo flow')}
(async()=>{
 let dom=load(),w=dom.window,d=w.document;
 const click=s=>{const e=d.querySelector(s);assert(e,'Missing '+s);e.click()};
 const fill=(s,values)=>{const f=d.querySelector(s);for(const [key,value]of Object.entries({...(values.identifier?{name:"Asha Demo"}:{}),...values}))f.elements[key].value=value;return f};
 const submit=s=>d.querySelector(s).requestSubmit();
 const account=()=>d.querySelector('#account-dialog'),checkout=()=>d.querySelector('#checkout-dialog');
 const fail=()=>d.querySelector('#account-content [data-commerce-error]')?.textContent;
 assert(!d.querySelector('#discover,.categories'));assert.equal(d.querySelectorAll('main .product').length,30);
 assert(d.querySelector('#checkout-start').disabled);
 click('#account');assert(d.querySelector('.demo-login-details').textContent.includes('demo@ulka.test'));
 click('[data-use-demo]');assert.equal(d.querySelector('#account-form').elements.name.value,'ULKA Demo');submit('#account-form');await until(()=>d.querySelector('[data-signout]'));
 assert(d.querySelector('#account-content').textContent.includes('Hello, ULKA Demo'));click('[data-signout]');click('#account-dialog [data-close]');

 click('[data-product-open="7"]');click('[data-product-qty="1"]');click('[data-product-qty="1"]');
 assert.equal(d.querySelector('#detail-quantity').value,'3');click('#product-dialog [data-add]');assert.equal(d.querySelector('#bag-count').textContent,'3');
 click('[data-qty="0"][data-delta="-1"]');assert.equal(d.querySelector('#bag-count').textContent,'2');click('[data-qty="0"][data-delta="1"]');
 click('#product-dialog [data-close]');click('[data-product-open="8"]');click('#product-dialog [data-add]');click('#product-dialog [data-close]');
 click('#bag');click('#checkout-start');assert(account().open);assert(!checkout().open);
 click('[data-auth-view="signup"]');assert(!d.querySelector('#account-form').checkValidity());
 const signup={name:'Asha Demo',mobile:'9876543210',location:'Vizag',email:'asha@example.test',password:'DemoOnly!42'};
 fill('#account-form',signup);submit('#account-form');await until(()=>checkout().open);
 const stored=JSON.parse(w.localStorage.getItem('ulka.demo.commerce.v1'));assert.equal(stored.users.length,2);assert(!JSON.stringify(stored).includes(signup.password));assert.equal(stored.users.find(u=>u.email===signup.email).passwordHash.length,64);
 const address={name:'Asha Demo',mobile:'9876543210',street:'Flat 4, Demo Street',city:'Visakhapatnam',state:'Andhra Pradesh',pincode:'530001'};
 fill('#delivery-form',address);submit('#delivery-form');assert(d.querySelector('#payment-form'));assert.equal(d.querySelectorAll('.payment-option svg').length,3);
 assert(!d.querySelector('[autocomplete="cc-number"],[name="cvv"]'),'Never collect real payment credentials in demo');
 submit('#payment-form');assert(d.querySelector('#place-demo-order'));assert(d.querySelector('.order-totals').textContent.includes('6,296'));
 assert.equal(JSON.parse(w.localStorage.getItem('ulka.demo.commerce.v1')).orders.length,0);
 click('[data-checkout-back="address"]');assert.equal(d.querySelector('#delivery-form').elements.street.value,address.street);submit('#delivery-form');submit('#payment-form');
 // A failed save must preserve the bag and leave the order unconfirmed.
 const setItem=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(){throw Error('Storage blocked')};click('#place-demo-order');
 assert.equal(d.querySelector('#bag-count').textContent,'4');assert(d.querySelector('#checkout-content [data-commerce-error]').textContent.includes('could not save'));
 w.Storage.prototype.setItem=setItem;click('#place-demo-order');assert(d.querySelector('.order-reference').textContent.startsWith('ULKA-DEMO-'));assert.equal(d.querySelector('#bag-count').textContent,'0');
 assert(d.querySelector('#checkout-start').disabled);assert.equal(JSON.parse(w.localStorage.getItem('ulka.demo.commerce.v1')).orders.length,1);
 const reference=d.querySelector('.order-reference').textContent;click('[data-show-orders]');assert(account().open);assert(d.querySelector('#account-content').textContent.includes(reference));
 assert(d.querySelector('.saved-address').textContent.includes(address.street));click('[data-signout]');
 fill('#account-form',{identifier:signup.email,password:'Wrong123'});submit('#account-form');await until(()=>fail());assert(fail().includes('incorrect'));
 fill('#account-form',{name:'Wrong Person',identifier:signup.email,password:signup.password});submit('#account-form');await until(()=>fail()?.includes('full name'));
 fill('#account-form',{identifier:signup.mobile,password:signup.password});submit('#account-form');await until(()=>d.querySelector('[data-signout]'));click('[data-signout]');
 // Recovery through mobile OTP: reject a wrong code, then accept the current one.
 click('[data-login-mode="otp"]');fill('#account-form',{identifier:signup.mobile});submit('#account-form');await until(()=>d.querySelector('#otp-form'));
 const code=d.querySelector('.demo-otp strong').textContent;fill('#otp-form',{code:code==='000000'?'111111':'000000'});submit('#otp-form');await until(()=>fail()?.includes('does not match'));
 fill('#otp-form',{code});submit('#otp-form');await until(()=>d.querySelector('[data-signout]'));click('[data-signout]');
 // Email OTP expires; requesting another code restores the flow.
 click('[data-login-mode="otp"]');fill('#account-form',{identifier:signup.email});submit('#account-form');await until(()=>d.querySelector('#otp-form'));
 const realNow=w.Date.now;w.Date.now=()=>realNow()+301000;fill('#otp-form',{code:d.querySelector('.demo-otp strong').textContent});submit('#otp-form');await until(()=>fail()?.includes('expired'));w.Date.now=realNow;
 click('[data-login-mode="otp"]');fill('#account-form',{identifier:signup.email});submit('#account-form');await until(()=>d.querySelector('#otp-form'));fill('#otp-form',{code:d.querySelector('.demo-otp strong').textContent});submit('#otp-form');await until(()=>d.querySelector('[data-signout]'));
 click('#account-dialog [data-close]');
 // Card and COD orders reuse the stored address and retain their chosen method.
 for(const method of ['card','cod']){
  click('main [data-product-open="7"]');click('#product-dialog [data-add]');click('#product-dialog [data-close]');click('#bag');click('#checkout-start');
  assert.equal(d.querySelector('#delivery-form').elements.street.value,address.street);submit('#delivery-form');click(`[name="payment"][value="${method}"]`);submit('#payment-form');click('#place-demo-order');
  assert(d.querySelector('.order-confirmation').textContent.includes('Demo order placed'));const orders=JSON.parse(w.localStorage.getItem('ulka.demo.commerce.v1')).orders;assert.equal(orders.at(-1).payment,method);click('#checkout-dialog [data-close]');
 }
 // Persisted bag quantities survive a refresh; tampered prices are recalculated.
 w.ulkaBag.restore([{id:7,size:'100',qty:2,price:1},{id:7,size:'100',qty:2},{id:7,size:'500',qty:2},{id:99,size:'100',qty:2}]);
 assert.equal(w.ulkaBag.getItems().length,1);assert.equal(w.ulkaBag.getItems()[0].price,1499);
 const snapshot=Object.fromEntries(Object.keys(w.localStorage).map(k=>[k,w.localStorage.getItem(k)]));dom.window.close();
 dom=load(snapshot);w=dom.window;d=w.document;assert.equal(d.querySelector('#bag-count').textContent,'2');
 click('#account');assert(d.querySelector('#account-form'),'Refresh requires sign-in in a new session');
 click('[data-auth-view="signup"]');fill('#account-form',signup);submit('#account-form');await until(()=>fail()?.includes('already uses'));

 w.ulkaRouter.navigate('/about');assert(d.querySelector('#about-story-title'));assert(d.querySelector('#about-preview-title'));
 const photos=[...d.querySelectorAll('main img')];assert.equal(new Set(photos.map(img=>img.getAttribute('src'))).size,3);for(const img of photos){assert(fs.existsSync('public'+new URL(img.src).pathname));assert(!img.src.endsWith('/hero.png'))}
 click('main [data-product-open="8"]');assert(d.querySelector('#product-dialog[open]'));assert.equal(d.querySelector('#product-dialog h2').textContent,'Candy Boo');
 assert.deepEqual(errors,[]);dom.window.close();
 console.log('Passed: direct catalogue, quantity controls/persistence, hashed demo credentials, duplicate/invalid login, password and email/mobile OTP recovery/expiry, saved addresses, all 3 payment modes, money totals, save-failure recovery, order confirmation/history and bag clearing.');
})().catch(e=>{console.error(e);process.exitCode=1});
