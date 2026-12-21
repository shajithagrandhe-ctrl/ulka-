const fs=require('node:fs'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const {JSDOM,VirtualConsole}=require('jsdom');
const errors=[],log=new VirtualConsole();log.on('jsdomError',e=>errors.push(e.message));
function load(storage={}){return new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://ulka.test/collections',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:log,beforeParse(w){
 w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};w.HTMLMediaElement.prototype.pause=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 w.open=(url)=>{w.__openedUrls.push(url);return null};w.__openedUrls=[];
 Object.defineProperty(w.crypto,'subtle',{value:webcrypto.subtle});w.TextEncoder=TextEncoder;
 for(const [key,value]of Object.entries(storage))w.localStorage.setItem(key,value);
}})}
const pause=()=>new Promise(r=>setTimeout(r,20));
async function until(fn){for(let n=0;n<150;n++){if(fn())return;await pause()}throw Error('Timed out waiting for commerce flow')}
(async()=>{
 let dom=load(),w=dom.window,d=w.document;
 const click=s=>{const e=d.querySelector(s);assert(e,'Missing '+s);e.click()};
 const fill=(s,values)=>{const f=d.querySelector(s);for(const [key,value]of Object.entries(values))f.elements[key].value=value;return f};
 const submit=s=>d.querySelector(s).requestSubmit();
 const account=()=>d.querySelector('#account-dialog'),checkout=()=>d.querySelector('#checkout-dialog');

 // 1. Product page review persistence
 click('main [data-product-open="1"]');
 fill('#product-review-form',{author:'Riya',rating:'5',comment:'Creamy vanilla and lasts all day.'});
 submit('#product-review-form');
 assert(d.querySelector('.reviews-list').textContent.includes('Creamy vanilla'));
 assert.equal(JSON.parse(w.localStorage.getItem('ulka.demo.reviews.v1')).length,1);

 // 2. Persistent Query Tab saved for Admin Dashboard
 click('#query-tab');
 assert(d.querySelector('#query-dialog[open]'));
 fill('#query-form',{name:'Riya',contact:'9876543210',orderId:'ULKA-ORD-TEST',message:'Need Ekart tracking update.'});
 submit('#query-form');
 const savedQueries=JSON.parse(w.localStorage.getItem('ulka.demo.queries.v1'));
 assert.equal(savedQueries.length,1);assert.equal(savedQueries[0].status,'open');
 click('#query-dialog [data-close]');

 // 3. Sign up collects details & default address once
 click('#account');click('[data-auth-view="signup"]');
 const signup={name:'Asha Demo',mobile:'9876543210',email:'asha@example.test',password:'DemoOnly!42',street:'Flat 4, Beach Road',city:'Visakhapatnam',state:'Andhra Pradesh',pincode:'530001'};
 fill('#account-form',signup);submit('#account-form');await until(()=>d.querySelector('[data-signout]'));
 assert(d.querySelector('.saved-address').textContent.includes('Flat 4, Beach Road'));
 click('[data-signout]');

 // 4. Sign in via mobile OTP & update default address
 click('[data-login-mode="otp"]');fill('#account-form',{identifier:signup.mobile});submit('#account-form');
 await until(()=>d.querySelector('#otp-form'));
 const otpCode=d.querySelector('.demo-otp strong').textContent;
 fill('#otp-form',{code:otpCode});submit('#otp-form');await until(()=>d.querySelector('[data-signout]'));
 click('[data-toggle-profile-address]');
 fill('#profile-address-form',{city:'Hyderabad',street:'Road 12, Banjara Hills',pincode:'500034'});
 submit('#profile-address-form');
 assert(d.querySelector('.saved-address').textContent.includes('Banjara Hills'));
 click('#account-dialog [data-close]');

 // 5. Fast Buy Now flow: Buy now -> Mobile No -> OTP -> Payment -> WhatsApp + blank Tracking ID + Bottle & Box images
 click('main [data-buy-now="1"]');
 assert(checkout().open);
 fill('#buynow-mobile-form',{mobile:'9876543210'});submit('#buynow-mobile-form');
 await until(()=>d.querySelector('#buynow-otp-form'));
 const buyOtp=d.querySelector('#buynow-otp-form')&&d.querySelector('.demo-otp strong').textContent;
 fill('#buynow-otp-form',{code:buyOtp});submit('#buynow-otp-form');
 assert(d.querySelector('#place-demo-order'));
 click('#place-demo-order');
 const ref=d.querySelector('.order-reference').textContent;
 assert(ref.startsWith('ULKA-ORD-'));
 assert(d.querySelector('.order-tracking-box').textContent.includes('Pending dispatch'));
 assert.equal(d.querySelectorAll('.checkout-pack-thumbs img').length,2,'Order stores both bottle and box images');
 assert(w.__openedUrls.at(-1)?.startsWith('https://wa.me/919876543210?text='));
 const orders=JSON.parse(w.localStorage.getItem('ulka.demo.commerce.v1')).orders;
 assert.equal(orders.length,1);assert.equal(orders[0].trackingId,'');assert.equal(orders[0].items[0].boxImage,'/products/nude-vanilla-box.jpg');

 assert.deepEqual(errors,[]);dom.window.close();
 console.log('Passed: reviews, query tab, signup with default address, OTP signin, address change, Buy Now -> Mobile -> OTP -> Payment -> WhatsApp + Ekart/Shiprocket ready order.');
})().catch(e=>{console.error(e);process.exitCode=1});
