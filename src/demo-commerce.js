// shortcut: browser-only demo accounts and orders; use server authentication and payment verification before real sales.
(() => {
  const key='ulka.demo.commerce.v1',sessionKey='ulka.demo.session.v1',bagKey='ulka.demo.bag.v1';
  const account=document.getElementById('account-dialog'),checkout=document.getElementById('checkout-dialog');
  const accountBody=document.getElementById('account-content'),checkoutBody=document.getElementById('checkout-content');
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=value=>'₹'+value.toLocaleString('en-IN');
  const mobile=value=>String(value).replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'');
  const input=(name,label,options='')=>`<label class="commerce-field">${label}<input name="${name}" ${options} required></label>`;
  function read(storage,name,fallback){try{return JSON.parse(storage.getItem(name))??fallback}catch{return fallback}}
  let db=read(localStorage,key,{users:[],orders:[]});
  if(!Array.isArray(db.users)||!Array.isArray(db.orders))db={users:[],orders:[]};
  let session=read(sessionStorage,sessionKey,null),pendingCheckout=false,authMode='signin',loginMode='password',otp=null,authRevision=0;
  let address=null,payment='upi',step='address',placedOrder=null,placing=false;
  const user=()=>db.users.find(u=>u.id===session)||null;
  function save(next){try{localStorage.setItem(key,JSON.stringify(next));db=next}catch{throw Error('Your browser could not save this demo. Enable site storage and try again.')}}
  function error(host,message){const el=host.querySelector('[data-commerce-error]');if(el){el.textContent=message;el.focus()}}
  const notice='<p class="commerce-demo">Demo only. Use sample details. Accounts, addresses and orders stay in this browser; no real payment or delivery.</p>';
  const failure='<p data-commerce-error role="alert" tabindex="-1"></p>';
  // Public sample credentials are intentionally shown in the demo sign-in screen.
  if(!db.users.some(u=>u.email==='demo@ulka.test')){
    let phone='9999999999';while(db.users.some(u=>u.mobile===phone))phone=String(Number(phone)-1);
    try{save({...db,users:[...db.users,{id:'ulka-public-demo-v1',name:'ULKA Demo',mobile:phone,location:'Visakhapatnam',email:'demo@ulka.test',salt:'ulka-public-demo-v1',passwordHash:'334d1567c900c12e9b0fdf5a486855e67e2267f9424485974838ecb950b1ca6d',addresses:[]}]})}catch{}
  }
  const normalizeName=value=>value.trim().replace(/\s+/g,' ').toLowerCase();

  function openDialog(dialog){for(const open of document.querySelectorAll('dialog[open]'))if(open!==dialog)open.close();if(!dialog.open)dialog.showModal()}
  const findUser=value=>db.users.find(u=>u.email===value.trim().toLowerCase()||u.mobile===mobile(value));
  async function passwordHash(password,salt){
    if(!crypto.subtle)throw Error('Demo sign-in needs a secure browser connection. Open the published HTTPS preview.');
    const encode=new TextEncoder(),material=await crypto.subtle.importKey('raw',encode.encode(password),'PBKDF2',false,['deriveBits']);
    const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encode.encode(salt),iterations:100000,hash:'SHA-256'},material,256);
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function renderAuth(){
    authRevision++;otp=null;
    const signup=authMode==='signup';
    accountBody.innerHTML=`${pendingCheckout?'<p class="commerce-intro">Sign in to continue to delivery and payment.</p>':''}${notice}<div class="commerce-tabs" role="group" aria-label="Account options"><button type="button" data-auth-view="signin" aria-pressed="${!signup}">Sign in</button><button type="button" data-auth-view="signup" aria-pressed="${signup}">Sign up</button></div>
      <form id="account-form">${signup?`${input('name','Full name','autocomplete="name" maxlength="80"')}${input('mobile','Mobile number','type="tel" inputmode="tel" autocomplete="tel-national" pattern="[6-9][0-9]{9}" maxlength="10" title="Enter a 10-digit Indian mobile number"')}${input('location','Location / city','autocomplete="address-level2" maxlength="80"')}${input('email','Email address','type="email" autocomplete="email" maxlength="120"')}${input('password','Create password','type="password" autocomplete="new-password" minlength="8" maxlength="128"')}<p class="commerce-hint">Use at least 8 characters. Choose a password you do not use elsewhere.</p>`:
      `<div class="commerce-tabs small-tabs" role="group" aria-label="Sign-in method"><button type="button" data-login-mode="password" aria-pressed="${loginMode==='password'}">Password</button><button type="button" data-login-mode="otp" aria-pressed="${loginMode==='otp'}">One-time code</button></div>${input('name','Full name','autocomplete="name" maxlength="80"')}${input('identifier','Email or mobile number','autocomplete="username" maxlength="120"')}${loginMode==='password'?input('password','Password','type="password" autocomplete="current-password" maxlength="128"'):'<p class="commerce-hint">Choose your registered email or mobile number. The demo code appears here instead of being sent.</p>'}`}
      ${failure}<button class="commerce-primary" type="submit">${signup?'Create demo account':loginMode==='password'?'Sign in':'Get demo OTP'}</button>
      ${!signup&&loginMode==='password'?'<button type="button" class="commerce-link" data-login-mode="otp">Forgot password? Use an OTP</button>':''}</form>${!signup?`<aside class="demo-login-details" aria-label="Demo login credentials"><h3>Try the demo account</h3><dl><dt>Name</dt><dd>${esc(db.users.find(u=>u.email==='demo@ulka.test')?.name||'ULKA Demo')}</dd><dt>Email</dt><dd>demo@ulka.test</dd><dt>Password</dt><dd><code>UlkaDemo123!</code></dd></dl><button type="button" class="commerce-secondary" data-use-demo>Use demo login</button><p>Sample account only. You can also sign up with your own demo details.</p></aside>`:''}`;
  }
  function renderProfile(){
    const u=user();if(!u){renderAuth();return}
    const orders=db.orders.filter(o=>o.userId===u.id).slice().reverse();
    accountBody.innerHTML=`${notice}<h3 class="commerce-welcome">Hello, ${esc(u.name)}</h3><dl class="account-details"><dt>Email</dt><dd>${esc(u.email)}</dd><dt>Mobile</dt><dd>${esc(u.mobile)}</dd><dt>Location</dt><dd>${esc(u.location)}</dd></dl><h3>Saved addresses</h3>${u.addresses?.length?u.addresses.map(a=>`<div class="saved-address">${addressText(a)}</div>`).join(''):'<p class="commerce-hint">Save your first delivery address during checkout.</p>'}<h3>Your demo orders</h3>${orders.length?orders.map(o=>`<button class="order-history-row" data-view-order="${esc(o.id)}"><span><strong>${esc(o.id)}</strong><small>${new Date(o.createdAt).toLocaleDateString('en-IN')} · ${o.items.reduce((n,i)=>n+i.qty,0)} items · ${esc(paymentName(o.payment))}</small></span><span>${money(o.total)}</span></button>`).join(''):'<p class="commerce-hint">Your placed orders will appear here.</p>'}<button type="button" class="commerce-link" data-signout>Sign out</button>${failure}`;
  }
  function openAccount(){pendingCheckout=false;user()?renderProfile():renderAuth();openDialog(account)}
  function finishLogin(u){
    sessionStorage.setItem(sessionKey,JSON.stringify(u.id));session=u.id;otp=null;
    if(pendingCheckout){account.close();pendingCheckout=false;startCheckout()}else renderProfile();
  }
  account.addEventListener('close',()=>{authRevision++;otp=null});
  account.addEventListener('click',event=>{
    const view=event.target.closest('[data-auth-view]'),mode=event.target.closest('[data-login-mode]');
    if(event.target.closest('[data-use-demo]')){authMode='signin';loginMode='password';renderAuth();const form=accountBody.querySelector('#account-form');form.elements.name.value=db.users.find(u=>u.email==='demo@ulka.test')?.name||'ULKA Demo';form.elements.identifier.value='demo@ulka.test';form.elements.password.value='UlkaDemo123!';form.querySelector('[type=submit]').focus()}
    if(view){authMode=view.dataset.authView;renderAuth()}
    if(mode){authMode='signin';loginMode=mode.dataset.loginMode;renderAuth()}
    if(event.target.closest('[data-signout]')){sessionStorage.removeItem(sessionKey);session=null;address=null;pendingCheckout=false;authMode='signin';renderAuth()}
    const order=event.target.closest('[data-view-order]');if(order){const found=db.orders.find(o=>o.id===order.dataset.viewOrder&&o.userId===user()?.id);if(found){placedOrder=found;renderConfirmation();openDialog(checkout)}}
  });
  account.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.target;if(!form.reportValidity())return;
    const data=Object.fromEntries(new FormData(form)),button=form.querySelector('[type=submit]'),request=++authRevision;
    button.disabled=true;
    try{
      if(form.id==='otp-form'){
        if(!otp||Date.now()>otp.expires)throw Error('This code has expired. Request a new OTP.');
        if(otp.attempts>=5)throw Error('Too many attempts. Request a new OTP.');
        otp.attempts++;
        if(data.code!==otp.code)throw Error('That code does not match. Try again.');
        const u=db.users.find(u=>u.id===otp.userId);if(!u)throw Error('This demo account is no longer available.');
        finishLogin(u);return;
      }
      if(authMode==='signup'){
        const name=data.name.trim(),location=data.location.trim(),email=data.email.trim().toLowerCase(),phone=mobile(data.mobile);
        if(!name||!location)throw Error('Enter your name and location.');
        if(!/^[6-9]\d{9}$/.test(phone))throw Error('Enter a valid 10-digit Indian mobile number.');
        if(findUser(email)||findUser(phone))throw Error('An account already uses that email or mobile. Please sign in.');
        const salt=crypto.randomUUID(),hash=await passwordHash(data.password,salt);if(request!==authRevision)return;
        const u={id:crypto.randomUUID(),name,location,email,mobile:phone,salt,passwordHash:hash,addresses:[]};
        save({...db,users:[...db.users,u]});finishLogin(u);return;
      }
      const u=findUser(data.identifier);if(!u)throw Error('No demo account found. Sign up first on this browser.');
      if(normalizeName(data.name)!==normalizeName(u.name))throw Error('Enter the full name used when this account was created.');
      if(loginMode==='password'){
        const hash=await passwordHash(data.password,u.salt);if(request!==authRevision)return;
        if(hash!==u.passwordHash)throw Error('The password is incorrect. Try again or use an OTP.');finishLogin(u);
      }else{
        const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
        otp={code,userId:u.id,expires:Date.now()+5*60*1000,attempts:0};
        const channel=data.identifier.includes('@')?'email':'mobile';
        accountBody.innerHTML=`${notice}<h3>Enter your one-time code</h3><p class="commerce-hint">Demo ${channel} verification for ${esc(channel==='email'?u.email:u.mobile)}.</p><p class="demo-otp">Demo OTP: <strong>${code}</strong><small>Valid for 5 minutes. No message was sent.</small></p><form id="otp-form">${input('code','6-digit code','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"')}${failure}<button type="submit" class="commerce-primary">Verify &amp; sign in</button><button type="button" class="commerce-link" data-login-mode="otp">Request a new OTP</button></form>`;
        accountBody.querySelector('input').focus();
      }
    }catch(e){error(accountBody,e.message)}finally{if(button.isConnected)button.disabled=false}
  });
  const paymentName=value=>({upi:'UPI',card:'Credit / debit card',cod:'Cash on delivery'}[value]||'UPI');
  const icon=(kind)=>kind==='card'?'<svg viewBox="0 0 36 26" fill="none" aria-hidden="true"><rect x="1" y="1" width="34" height="24" rx="3" stroke="currentColor" stroke-width="1.5"/><path d="M1 8h34M6 18h7" stroke="currentColor" stroke-width="2"/><circle cx="26" cy="18" r="3" fill="#b65340"/><circle cx="29" cy="18" r="3" fill="#cfa34e"/></svg>':kind==='upi'?'<svg viewBox="0 0 36 26" aria-hidden="true"><path d="m15 3 10 10-15 10z" fill="#cf763b"/><path d="m23 3 10 10-15 10z" fill="#548453"/></svg>':'<svg viewBox="0 0 36 26" fill="none" aria-hidden="true"><rect x="1" y="3" width="34" height="20" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M13 8h10m-10 4h10m-10-4c9 0 9 8 0 8l8 5" stroke="currentColor" stroke-width="1.5"/></svg>';
  const addressText=a=>`<strong>${esc(a.name)}</strong><span>${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}</span><span>${esc(a.mobile)}</span>`;
  const items=()=>window.ulkaBag.getItems();
  const total=()=>items().reduce((sum,item)=>sum+item.price*item.qty,0);
  function checkoutHead(){return `${notice}<ol class="checkout-progress" aria-label="Checkout progress">${['address','payment','review'].map((s,i)=>`<li${step===s?' aria-current="step"':''}>${['Delivery','Payment','Review'][i]}</li>`).join('')}</ol>`}
  function startCheckout(){
    if(!items().length)return;
    if(!user()){pendingCheckout=true;authMode='signin';renderAuth();openDialog(account);return}
    placedOrder=null;address=null;payment='upi';step='address';renderCheckout();openDialog(checkout);
  }
  function renderCheckout(){
    const u=user();if(!u){startCheckout();return}
    if(!items().length){checkoutBody.innerHTML='<h3>Your bag is empty</h3><p>Add a fragrance before checking out.</p><button class="commerce-primary" data-close>Continue exploring</button>';return}
    let content='';
    if(step==='address'){
      const a=address||u.addresses?.[0]||{name:u.name,mobile:u.mobile,city:u.location};
      content=`<h3>Delivery address</h3>${u.addresses?.length?`<label class="commerce-field">Saved addresses<select id="saved-address"><option value="new">Enter a new address</option>${u.addresses.map((saved,i)=>`<option value="${i}">${esc(saved.street)}, ${esc(saved.city)}</option>`).join('')}</select></label>`:''}<form id="delivery-form"><div class="commerce-form-grid">${input('name','Recipient name',`autocomplete="shipping name" maxlength="80" value="${esc(a.name)}"`)}${input('mobile','Mobile number',`type="tel" inputmode="tel" autocomplete="shipping tel-national" pattern="[6-9][0-9]{9}" maxlength="10" value="${esc(a.mobile)}"`)}</div>${input('street','House / flat, street and area',`autocomplete="shipping address-line1" maxlength="200" value="${esc(a.street)}"`)}<div class="commerce-form-grid">${input('city','City',`autocomplete="shipping address-level2" maxlength="80" value="${esc(a.city)}"`)}${input('state','State',`autocomplete="shipping address-level1" maxlength="80" value="${esc(a.state)}"`)}</div>${input('pincode','PIN code',`inputmode="numeric" autocomplete="shipping postal-code" pattern="[1-9][0-9]{5}" maxlength="6" value="${esc(a.pincode)}"`)}<label class="commerce-checkbox"><input type="checkbox" name="saveAddress" checked> Save this address to my demo account</label>${failure}<button type="submit" class="commerce-primary">Continue to payment</button></form>`;
    }else if(step==='payment'){
      content=`<h3>Choose payment method</h3><form id="payment-form"><fieldset class="payment-options"><legend class="sr-only">Payment method</legend>${['upi','card','cod'].map(method=>`<label class="payment-option"><input type="radio" name="payment" value="${method}"${payment===method?' checked':''} required><span class="payment-icon">${icon(method)}</span><span><strong>${paymentName(method)}</strong><small>${{upi:'Pay with a UPI app · demo',card:'Visa / Mastercard · demo card',cod:'Pay when delivered · demo'}[method]}</small></span></label>`).join('')}</fieldset><p class="payment-explanation" aria-live="polite">${paymentExplanation()}</p>${failure}<div class="commerce-actions"><button type="button" class="commerce-secondary" data-checkout-back="address">Back</button><button type="submit" class="commerce-primary">Review order</button></div></form>`;
    }else{
      content=`<h3>Review your order</h3>${orderItems(items())}<dl class="order-totals"><dt>Items subtotal</dt><dd>${money(total())}</dd><dt>Delivery (demo)</dt><dd>₹0</dd><dt>Total</dt><dd>${money(total())}</dd></dl><div class="review-block"><h4>Deliver to</h4>${addressText(address)}<button class="commerce-link" data-checkout-back="address">Edit address</button></div><div class="review-payment"><span class="payment-icon">${icon(payment)}</span><span>${paymentName(payment)}</span><button class="commerce-link" data-checkout-back="payment">Change</button></div>${failure}<button class="commerce-primary" id="place-demo-order">Place demo order · ${money(total())}</button><p class="commerce-hint">This confirms a demo order only. No charge and no shipment.</p>`;
    }
    checkoutBody.innerHTML=checkoutHead()+content;
    if(step==='address'&&u.addresses?.length){const index=u.addresses.findIndex(saved=>saved.street===((address||u.addresses[0]).street));checkoutBody.querySelector('#saved-address').value=index<0?'new':String(index)}
  }
  function paymentExplanation(){return {upi:'Simulated UPI payment. No UPI app will open and no money will be requested.',card:'Demo card •••• 4242. No real card number, CVV or bank details are needed.',cod:'Simulated cash on delivery. This demo does not create a real delivery.'}[payment]}
  function orderItems(list){return `<ul class="checkout-items">${list.map(item=>`<li><img src="${esc(window.ulkaAssets?.[item.image]||item.image)}" alt="${esc(item.name)}"><span><strong>${esc(item.name)}</strong><small>${esc(item.size)} ml · Qty ${item.qty}</small></span><span>${money((item.price??item.unitPrice)*item.qty)}</span></li>`).join('')}</ul>`}
  checkout.addEventListener('submit',event=>{
    event.preventDefault();const form=event.target;if(!form.reportValidity())return;
    try{
      const data=Object.fromEntries(new FormData(form));
      if(form.id==='delivery-form'){
        const next=Object.fromEntries(['name','mobile','street','city','state','pincode'].map(k=>[k,data[k].trim()]));
        if(Object.values(next).some(v=>!v))throw Error('Complete every address field.');
        if(!/^[6-9]\d{9}$/.test(next.mobile)||!/^[1-9]\d{5}$/.test(next.pincode))throw Error('Check the mobile number and PIN code.');
        if(data.saveAddress){const u=user();if(!u)throw Error('Please sign in again.');const addresses=[next,...(u.addresses||[]).filter(a=>!(a.street===next.street&&a.pincode===next.pincode))].slice(0,5);save({...db,users:db.users.map(p=>p.id===u.id?{...p,addresses}:p)})}
        address=next;step='payment';
      }else{if(!['upi','card','cod'].includes(data.payment))throw Error('Choose a payment method.');payment=data.payment;step='review'}
      renderCheckout();checkout.scrollTop=0;
    }catch(e){error(checkoutBody,e.message)}
  });
  checkout.addEventListener('change',event=>{
    if(event.target.name==='payment'){payment=event.target.value;checkoutBody.querySelector('.payment-explanation').textContent=paymentExplanation()}
    if(event.target.id==='saved-address'){
      const saved=user()?.addresses?.[Number(event.target.value)],form=checkoutBody.querySelector('#delivery-form');
      for(const name of ['name','mobile','street','city','state','pincode'])form.elements[name].value=saved?.[name]||(['name','mobile'].includes(name)?user()[name]:'');
    }
  });
  checkout.addEventListener('click',event=>{
    const back=event.target.closest('[data-checkout-back]');if(back){step=back.dataset.checkoutBack;renderCheckout();checkout.scrollTop=0}
    if(event.target.closest('[data-show-orders]')){renderProfile();openDialog(account)}
    if(!event.target.closest('#place-demo-order')||placing||placedOrder)return;
    placing=true;
    const button=event.target.closest('button');button.disabled=true;
    try{
      const u=user(),lineItems=items();if(!u)throw Error('Please sign in before placing your order.');
      if(!address||!lineItems.length)throw Error('Add a fragrance and choose a delivery address first.');
      const order={id:'ULKA-DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase(),userId:u.id,createdAt:new Date().toISOString(),items:lineItems,address:{...address},payment,total:total(),demo:true};
      save({...db,orders:[...db.orders,order]});placedOrder=order;window.ulkaBag.clear();renderConfirmation();checkout.scrollTop=0;
    }catch(e){error(checkoutBody,e.message);button.disabled=false}finally{placing=false}
  });
  function renderConfirmation(){
    const o=placedOrder;
    checkoutBody.innerHTML=`<div class="order-confirmation"><span class="confirmation-check" aria-hidden="true">✓</span><h3>Demo order placed</h3><p>Your demo order has been saved.</p><p class="order-reference">${esc(o.id)}</p></div>${notice}${orderItems(o.items)}<dl class="order-totals"><dt>Order total</dt><dd>${money(o.total)}</dd><dt>Payment</dt><dd>${esc(paymentName(o.payment))} · demo</dd></dl><div class="review-block"><h4>Delivery address</h4>${addressText(o.address)}</div><div class="commerce-actions"><button class="commerce-secondary" data-show-orders>View my orders</button><button class="commerce-primary" data-close>Continue exploring</button></div>`;
  }
  document.getElementById('account').onclick=openAccount;
  document.getElementById('checkout-start').onclick=startCheckout;
  document.addEventListener('ulka:bag',()=>{
    const hasItems=items().length>0;document.getElementById('checkout-start').disabled=!hasItems;
    try{localStorage.setItem(bagKey,JSON.stringify(items().map(({id,size,qty})=>({id,size,qty}))))}catch{}
    if(checkout.open&&!placedOrder)renderCheckout();
  });
  window.ulkaBag.restore(read(localStorage,bagKey,[]));
})();
