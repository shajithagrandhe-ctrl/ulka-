// Client-side commerce, auth, Buy Now, WhatsApp dispatch preview, and Query logging.
// Structured in localStorage so future database, Razorpay, Ekart/Shiprocket & Admin Dashboard integrate cleanly.
(() => {
  const key='ulka.demo.commerce.v1',sessionKey='ulka.demo.session.v1',bagKey='ulka.demo.bag.v1',queryKey='ulka.demo.queries.v1';
  const account=document.getElementById('account-dialog'),checkout=document.getElementById('checkout-dialog'),queryDialog=document.getElementById('query-dialog');
  const accountBody=document.getElementById('account-content'),checkoutBody=document.getElementById('checkout-content'),queryBody=document.getElementById('query-content');
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=value=>'₹'+Number(value||0).toLocaleString('en-IN');
  const mobile=value=>String(value||'').replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'');
  const asset=path=>window.ulkaAssets?.[path]||path;
  const input=(name,label,options='',required=true)=>`<label class="commerce-field">${label}<input name="${name}" ${options}${required?' required':''}></label>`;
  function read(storage,name,fallback){try{return JSON.parse(storage.getItem(name))??fallback}catch{return fallback}}
  let db=read(localStorage,key,{users:[],orders:[]});
  if(!Array.isArray(db.users)||!Array.isArray(db.orders))db={users:[],orders:[]};
  let queries=read(localStorage,queryKey,[]);
  if(!Array.isArray(queries))queries=[];

  let session=read(sessionStorage,sessionKey,null),pendingCheckout=false,authMode='signin',loginMode='password',otp=null,authRevision=0,showProfileAddressForm=false;
  let mode='bag',buyNowItem=null,buyNowPhone='',buyNowOtp=null,address=null,payment='upi',step='address',placedOrder=null,placing=false,showAddressEdit=false;

  const user=()=>db.users.find(u=>u.id===session)||null;
  function save(next){try{localStorage.setItem(key,JSON.stringify(next));db=next}catch{throw Error('Your browser could not save changes. Enable site storage and try again.')}}
  function saveQueries(next){try{localStorage.setItem(queryKey,JSON.stringify(next));queries=next}catch{throw Error('Could not save your query. Enable site storage and try again.')}}
  function error(host,message){const el=host?.querySelector('[data-commerce-error]');if(el){el.textContent=message;el.focus()}}
  const notice='<p class="commerce-demo">Preview store · Razorpay &amp; database integration will be connected before live launch. All data is saved locally in your browser.</p>';
  const failure='<p data-commerce-error role="alert" tabindex="-1"></p>';

  // Seed default demo user with default address if missing.
  if(!db.users.some(u=>u.email==='demo@ulka.test')){
    let phone='9999999999';while(db.users.some(u=>u.mobile===phone))phone=String(Number(phone)-1);
    try{save({...db,users:[...db.users,{id:'ulka-public-demo-v1',name:'ULKA Demo',mobile:phone,location:'Visakhapatnam',email:'demo@ulka.test',salt:'ulka-public-demo-v1',passwordHash:'334d1567c900c12e9b0fdf5a486855e67e2267f9424485974838ecb950b1ca6d',addresses:[{name:'ULKA Demo',mobile:phone,street:'101 Beach Road',city:'Visakhapatnam',state:'Andhra Pradesh',pincode:'530001'}]}]})}catch{}
  }

  function openDialog(dialog){for(const open of document.querySelectorAll('dialog[open]'))if(open!==dialog)open.close();if(dialog&&!dialog.open)dialog.showModal()}
  const findUser=value=>{
    const trimmed=String(value||'').trim().toLowerCase(),phone=mobile(value);
    return db.users.find(u=>u.email===trimmed||(phone&&u.mobile===phone));
  };
  async function passwordHash(password,salt){
    if(!crypto.subtle)throw Error('Sign-in needs a secure browser connection (HTTPS or localhost).');
    const encode=new TextEncoder(),material=await crypto.subtle.importKey('raw',encode.encode(password),'PBKDF2',false,['deriveBits']);
    const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:encode.encode(salt),iterations:100000,hash:'SHA-256'},material,256);
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  }

  function renderAuth(){
    authRevision++;otp=null;
    const signup=authMode==='signup';
    accountBody.innerHTML=`${pendingCheckout?'<p class="commerce-intro">Sign in to continue to your default delivery address and payment.</p>':''}${notice}<div class="commerce-tabs" role="group" aria-label="Account options"><button type="button" data-auth-view="signin" aria-pressed="${!signup}">Sign in</button><button type="button" data-auth-view="signup" aria-pressed="${signup}">Sign up</button></div>
      <form id="account-form">${signup?`${input('name','Full name','autocomplete="name" maxlength="80"')}<div class="commerce-form-grid">${input('mobile','Mobile number','type="tel" inputmode="tel" autocomplete="tel-national" pattern="[6-9][0-9]{9}" maxlength="10" title="Enter a 10-digit Indian mobile number"')}${input('email','Email address','type="email" autocomplete="email" maxlength="120"')}</div>${input('password','Create password','type="password" autocomplete="new-password" minlength="8" maxlength="128"')}<h4 style="margin-top:8px">Default delivery address</h4>${input('street','House / flat, street and area','autocomplete="shipping address-line1" maxlength="200"')}<div class="commerce-form-grid">${input('city','City','autocomplete="shipping address-level2" maxlength="80"')}${input('state','State','autocomplete="shipping address-level1" maxlength="80"')}</div>${input('pincode','PIN code','inputmode="numeric" autocomplete="shipping postal-code" pattern="[1-9][0-9]{5}" maxlength="6"')}<p class="commerce-hint">Fill your details once during sign up. Your default address will apply automatically on future sign-ins.</p>`:
      `<div class="commerce-tabs small-tabs" role="group" aria-label="Sign-in method"><button type="button" data-login-mode="password" aria-pressed="${loginMode==='password'}">Password</button><button type="button" data-login-mode="otp" aria-pressed="${loginMode==='otp'}">One-time code</button></div>${input('identifier','Mobile number or email','autocomplete="username" maxlength="120"')}${loginMode==='password'?input('password','Password','type="password" autocomplete="current-password" maxlength="128"'):'<p class="commerce-hint">Enter your registered mobile number or email. Demo OTP will appear here.</p>'}`}
      ${failure}<button class="commerce-primary" type="submit">${signup?'Create account':'Sign in'+(loginMode==='otp'&&!signup?' with OTP':'')}</button>
      ${!signup&&loginMode==='password'?'<button type="button" class="commerce-link" data-login-mode="otp">Sign in with OTP instead</button>':''}</form>${!signup?`<aside class="demo-login-details" aria-label="Demo login credentials"><h3>Try the demo account</h3><dl><dt>Email</dt><dd>demo@ulka.test</dd><dt>Password</dt><dd><code>UlkaDemo123!</code></dd></dl><button type="button" class="commerce-secondary" data-use-demo>Use demo login</button></aside>`:''}`;
  }

  function renderProfile(){
    const u=user();if(!u){renderAuth();return}
    const orders=db.orders.filter(o=>o.userId===u.id).slice().reverse();
    const defaultAddr=u.addresses?.[0];
    const addrDraft=defaultAddr||{name:u.name,mobile:u.mobile,street:'',city:u.location||'',state:'',pincode:''};
    accountBody.innerHTML=`${notice}<h3 class="commerce-welcome">Hello, ${esc(u.name)}</h3><dl class="account-details"><dt>Email</dt><dd>${esc(u.email)}</dd><dt>Mobile</dt><dd>${esc(u.mobile)}</dd><dt>Location</dt><dd>${esc(u.location||defaultAddr?.city||'')}</dd></dl>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><h3>Default delivery address</h3><button type="button" class="commerce-link" data-toggle-profile-address>${showProfileAddressForm?'Cancel':defaultAddr?'Change address':'Add address'}</button></div>
    ${showProfileAddressForm?`<form id="profile-address-form"><div class="commerce-form-grid">${input('name','Recipient name',`maxlength="80" value="${esc(addrDraft.name)}"`)}${input('mobile','Mobile number',`type="tel" pattern="[6-9][0-9]{9}" maxlength="10" value="${esc(addrDraft.mobile)}"`)}</div>${input('street','House / flat, street and area',`maxlength="200" value="${esc(addrDraft.street)}"`)}<div class="commerce-form-grid">${input('city','City',`maxlength="80" value="${esc(addrDraft.city)}"`)}${input('state','State',`maxlength="80" value="${esc(addrDraft.state)}"`)}</div>${input('pincode','PIN code',`pattern="[1-9][0-9]{5}" maxlength="6" value="${esc(addrDraft.pincode)}"`)}<button type="submit" class="commerce-primary">Save default address</button></form>`:
    (u.addresses?.length?u.addresses.map((a,i)=>`<div class="saved-address">${i===0?'<small style="font-weight:600;text-transform:uppercase;letter-spacing:.08em">Default</small>':''}${addressText(a)}</div>`).join(''):'<p class="commerce-hint">No default address saved yet. Add one above or at checkout.</p>')}
    <h3>Your orders</h3>${orders.length?orders.map(o=>`<button class="order-history-row" data-view-order="${esc(o.id)}"><span><strong>${esc(o.id)}</strong><small>${new Date(o.createdAt).toLocaleDateString('en-IN')} · ${o.items.reduce((n,i)=>n+i.qty,0)} items · Tracking: ${esc(o.trackingId||'Pending dispatch')}</small></span><span>${money(o.total)}</span></button>`).join(''):'<p class="commerce-hint">Your placed orders will appear here.</p>'}<button type="button" class="commerce-link" data-signout>Sign out</button>${failure}`;
  }

  function openAccount(){pendingCheckout=false;showProfileAddressForm=false;user()?renderProfile():renderAuth();openDialog(account)}
  function finishLogin(u){
    sessionStorage.setItem(sessionKey,JSON.stringify(u.id));session=u.id;otp=null;showProfileAddressForm=false;
    if(pendingCheckout){account.close();pendingCheckout=false;startCheckout()}else renderProfile();
  }
  account.addEventListener('close',()=>{authRevision++;otp=null;showProfileAddressForm=false});
  account.addEventListener('click',event=>{
    const view=event.target.closest('[data-auth-view]'),modeBtn=event.target.closest('[data-login-mode]');
    if(event.target.closest('[data-use-demo]')){authMode='signin';loginMode='password';renderAuth();const form=accountBody.querySelector('#account-form');form.elements.identifier.value='demo@ulka.test';form.elements.password.value='UlkaDemo123!';form.querySelector('[type=submit]').focus()}
    if(view){authMode=view.dataset.authView;renderAuth()}
    if(modeBtn){authMode='signin';loginMode=modeBtn.dataset.loginMode;renderAuth()}
    if(event.target.closest('[data-toggle-profile-address]')){showProfileAddressForm=!showProfileAddressForm;renderProfile()}
    if(event.target.closest('[data-signout]')){sessionStorage.removeItem(sessionKey);session=null;address=null;pendingCheckout=false;authMode='signin';showProfileAddressForm=false;renderAuth()}
    const order=event.target.closest('[data-view-order]');if(order){const found=db.orders.find(o=>o.id===order.dataset.viewOrder&&(o.userId===user()?.id));if(found){placedOrder=found;renderConfirmation();openDialog(checkout)}}
  });
  account.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.target;if(!form.reportValidity())return;
    const data=Object.fromEntries(new FormData(form)),button=form.querySelector('[type=submit]'),request=++authRevision;
    button.disabled=true;
    try{
      if(form.id==='profile-address-form'){
        const u=user();if(!u)throw Error('Please sign in again.');
        const next=Object.fromEntries(['name','mobile','street','city','state','pincode'].map(k=>[k,data[k].trim()]));
        if(Object.values(next).some(v=>!v))throw Error('Complete every address field.');
        if(!/^[6-9]\d{9}$/.test(mobile(next.mobile))||!/^[1-9]\d{5}$/.test(next.pincode))throw Error('Check the 10-digit mobile number and 6-digit PIN code.');
        next.mobile=mobile(next.mobile);
        const addresses=[next,...(u.addresses||[]).filter(a=>!(a.street===next.street&&a.pincode===next.pincode))].slice(0,5);
        save({...db,users:db.users.map(p=>p.id===u.id?{...p,location:next.city,addresses}:p)});
        showProfileAddressForm=false;renderProfile();window.ulkaToast?.('Default delivery address updated.');return;
      }
      if(form.id==='otp-form'){
        if(!otp||Date.now()>otp.expires)throw Error('This code has expired. Request a new OTP.');
        if(otp.attempts>=5)throw Error('Too many attempts. Request a new OTP.');
        otp.attempts++;
        if(data.code!==otp.code)throw Error('That code does not match. Try again.');
        const u=db.users.find(u=>u.id===otp.userId);if(!u)throw Error('This account is no longer available.');
        finishLogin(u);return;
      }
      if(authMode==='signup'){
        const name=data.name.trim(),email=data.email.trim().toLowerCase(),phone=mobile(data.mobile);
        const addr={name,mobile:phone,street:data.street.trim(),city:data.city.trim(),state:data.state.trim(),pincode:data.pincode.trim()};
        if(!name||!addr.street||!addr.city||!addr.state)throw Error('Complete your full name and default address.');
        if(!/^[6-9]\d{9}$/.test(phone)||!/^[1-9]\d{5}$/.test(addr.pincode))throw Error('Enter a valid 10-digit Indian mobile number and 6-digit PIN code.');
        if(findUser(email)||findUser(phone))throw Error('An account already uses that email or mobile. Please sign in.');
        const salt=crypto.randomUUID(),hash=await passwordHash(data.password,salt);if(request!==authRevision)return;
        const u={id:crypto.randomUUID(),name,location:addr.city,email,mobile:phone,salt,passwordHash:hash,addresses:[addr]};
        save({...db,users:[...db.users,u]});finishLogin(u);return;
      }
      const u=findUser(data.identifier);if(!u)throw Error('No account found for that mobile or email. Sign up first.');
      if(loginMode==='password'){
        const hash=await passwordHash(data.password,u.salt);if(request!==authRevision)return;
        if(hash!==u.passwordHash)throw Error('The password is incorrect. Try again or sign in with OTP.');finishLogin(u);
      }else{
        const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
        otp={code,userId:u.id,expires:Date.now()+5*60*1000,attempts:0};
        const channel=data.identifier.includes('@')?'email':'mobile';
        accountBody.innerHTML=`${notice}<h3>Enter one-time code</h3><p class="commerce-hint">${channel==='email'?'Email':'Mobile'} OTP verification for ${esc(channel==='email'?u.email:u.mobile)}.</p><p class="demo-otp">Demo OTP: <strong>${code}</strong><small>Valid for 5 minutes.</small></p><form id="otp-form">${input('code','6-digit OTP','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"')}${failure}<button type="submit" class="commerce-primary">Verify &amp; sign in</button><button type="button" class="commerce-link" data-login-mode="otp">Request a new OTP</button></form>`;
        accountBody.querySelector('input').focus();
      }
    }catch(e){error(accountBody,e.message)}finally{if(button?.isConnected)button.disabled=false}
  });

  const paymentName=value=>({upi:'UPI',card:'Credit / debit card',cod:'Cash on delivery'}[value]||'UPI');
  const icon=(kind)=>kind==='card'?'<svg viewBox="0 0 36 26" fill="none" aria-hidden="true"><rect x="1" y="1" width="34" height="24" rx="3" stroke="currentColor" stroke-width="1.5"/><path d="M1 8h34M6 18h7" stroke="currentColor" stroke-width="2"/></svg>':kind==='upi'?'<svg viewBox="0 0 36 26" aria-hidden="true"><path d="m15 3 10 10-15 10z" fill="#000"/><path d="m23 3 10 10-15 10z" fill="#737373"/></svg>':'<svg viewBox="0 0 36 26" fill="none" aria-hidden="true"><rect x="1" y="3" width="34" height="20" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M13 8h10m-10 4h10m-10-4c9 0 9 8 0 8l8 5" stroke="currentColor" stroke-width="1.5"/></svg>';
  const addressText=a=>`<strong>${esc(a.name)}</strong><span>${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}</span><span>Mobile: ${esc(a.mobile)}</span>`;
  const activeItems=()=>mode==='buynow'&&buyNowItem?[buyNowItem]:window.ulkaBag.getItems();
  const activeTotal=()=>activeItems().reduce((sum,item)=>sum+item.price*item.qty,0);

  function whatsappOrderUrl(order){
    const targetPhone=mobile(order.customerMobile||order.address?.mobile||'');
    const itemLines=order.items.map(i=>`- ${i.name} (${i.size} ml) x ${i.qty} = ${money(i.price*i.qty)}`).join('\n');
    const addr=order.address?.street?`${order.address.street}, ${order.address.city}, ${order.address.state} ${order.address.pincode}`:'Express delivery';
    const text=[
      `Hello ${order.address?.name||'Customer'}, thank you for ordering from ULKA Beyond Fashion!`,
      `Order ID: ${order.id}`,
      `Tracking ID: ${order.trackingId||'Pending dispatch (Ekart / Shiprocket)'}`,
      `Items:\n${itemLines}`,
      `Total: ${money(order.total)}`,
      `Payment: ${paymentName(order.payment)}`,
      `Delivery Address: ${addr}`
    ].join('\n');
    return `https://wa.me/91${targetPhone}?text=${encodeURIComponent(text)}`;
  }

  function orderItems(list){
    return `<ul class="checkout-items">${list.map(item=>`<li>
      <div class="checkout-pack-thumbs">
       <img src="${esc(asset(item.image))}" alt="${esc(item.name)} bottle">
       ${item.boxImage?`<img src="${esc(asset(item.boxImage))}" alt="${esc(item.name)} box">`:''}
      </div>
      <span><strong>${esc(item.name)}</strong><small>${esc(item.size)} ml · Qty ${item.qty} · Bottle + Box Pack</small></span>
      <span>${money(item.price*item.qty)}</span>
    </li>`).join('')}</ul>`;
  }

  function checkoutHead(){
    const labels=mode==='buynow'?['Mobile','OTP','Payment']:['Delivery','Payment','Review'];
    const keys=mode==='buynow'?['buynow-mobile','buynow-otp','payment']:['address','payment','review'];
    return `${notice}<ol class="checkout-progress" aria-label="Checkout progress">${keys.map((s,i)=>`<li${step===s?' aria-current="step"':''}>${labels[i]}</li>`).join('')}</ol>`;
  }

  function startBuyNow(item){
    if(!item)return;
    mode='buynow';buyNowItem={...item};placedOrder=null;placing=false;
    const u=user();
    buyNowPhone=u?.mobile||'';
    address=u?.addresses?.[0]?{...u.addresses[0]}:null;
    buyNowOtp=null;payment='upi';step='buynow-mobile';
    showAddressEdit=false;
    renderCheckout();openDialog(checkout);
  }
  window.ulkaStartBuyNow=startBuyNow;

  function startCheckout(){
    mode='bag';buyNowItem=null;
    if(!activeItems().length)return;
    if(!user()){pendingCheckout=true;authMode='signin';renderAuth();openDialog(account);return}
    const u=user();
    placedOrder=null;address=u?.addresses?.[0]?{...u.addresses[0]}:null;
    showAddressEdit=!address;payment='upi';step='address';
    renderCheckout();openDialog(checkout);
  }

  function renderCheckout(){
    const list=activeItems();
    if(!list.length&&!placedOrder){checkoutBody.innerHTML='<h3>Your bag is empty</h3><p>Add a fragrance before checking out.</p><button class="commerce-primary" data-close>Continue exploring</button>';return}
    let content='';

    if(mode==='buynow'){
      if(step==='buynow-mobile'){
        content=`<h3>Instant Buy Now</h3>${orderItems(list)}<form id="buynow-mobile-form">${input('mobile','Enter your 10-digit mobile number',`type="tel" inputmode="tel" autocomplete="tel-national" pattern="[6-9][0-9]{9}" maxlength="10" value="${esc(buyNowPhone)}"`)}<p class="commerce-hint">We verify with OTP and send your Order ID &amp; Tracking ID to this WhatsApp number.</p>${failure}<button type="submit" class="commerce-primary">Send OTP</button></form>`;
      }else if(step==='buynow-otp'){
        const u=user(),saved=address||u?.addresses?.[0];
        content=`<h3>Verify Mobile OTP</h3><p class="demo-otp">Demo OTP for ${esc(buyNowPhone)}: <strong>${buyNowOtp?.code||''}</strong><small>Valid for 5 minutes.</small></p>
        <form id="buynow-otp-form">
          ${input('code','Enter 6-digit OTP','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"')}
          ${saved&&!showAddressEdit?`<div class="saved-address"><strong>Default delivery address</strong>${addressText(saved)}<button type="button" class="commerce-link" data-toggle-checkout-address>Change address</button></div>`:
          `<h4>Delivery address</h4>${input('name','Recipient name',`maxlength="80" value="${esc(saved?.name||u?.name||'')}"`)}${input('street','House / flat, street and area',`maxlength="200" value="${esc(saved?.street||'')}"`)}<div class="commerce-form-grid">${input('city','City',`maxlength="80" value="${esc(saved?.city||'')}"`)}${input('state','State',`maxlength="80" value="${esc(saved?.state||'')}"`)}</div>${input('pincode','PIN code',`pattern="[1-9][0-9]{5}" maxlength="6" value="${esc(saved?.pincode||'')}"`)}`}
          ${failure}
          <div class="commerce-actions"><button type="button" class="commerce-secondary" data-checkout-back="buynow-mobile">Back</button><button type="submit" class="commerce-primary">Verify OTP &amp; continue</button></div>
        </form>`;
      }else if(step==='payment'){
        content=`<h3>Payment &amp; Confirm</h3>${orderItems(list)}<dl class="order-totals"><dt>Total</dt><dd>${money(activeTotal())}</dd></dl><div class="review-block"><h4>Deliver to (${esc(buyNowPhone)})</h4>${addressText(address)}</div>
        <form id="payment-form"><fieldset class="payment-options"><legend class="sr-only">Payment method</legend>${['upi','card','cod'].map(method=>`<label class="payment-option"><input type="radio" name="payment" value="${method}"${payment===method?' checked':''} required><span class="payment-icon">${icon(method)}</span><span><strong>${paymentName(method)}</strong><small>${{upi:'Razorpay UPI · demo ready',card:'Razorpay Card · demo ready',cod:'Cash on delivery · Ekart / Shiprocket'}[method]}</small></span></label>`).join('')}</fieldset><p class="payment-explanation" aria-live="polite">${paymentExplanation()}</p>${failure}<div class="commerce-actions"><button type="button" class="commerce-secondary" data-checkout-back="buynow-otp">Back</button><button type="button" id="place-demo-order" class="commerce-primary">Place order · ${money(activeTotal())}</button></div></form>`;
      }
      checkoutBody.innerHTML=checkoutHead()+content;
      return;
    }

    // Bag checkout flow (requires signed-in account, defaults to saved default address cleanly)
    const u=user();if(!u){startCheckout();return}
    if(step==='address'){
      const saved=address||u.addresses?.[0];
      if(saved&&!showAddressEdit){
        content=`<h3>Delivery address</h3><div class="saved-address"><small style="font-weight:600;text-transform:uppercase;letter-spacing:.08em">Default account address</small>${addressText(saved)}</div><div class="commerce-actions"><button type="button" class="commerce-secondary" data-toggle-checkout-address>Change address</button><button type="button" class="commerce-primary" id="use-default-address">Continue with this address</button></div>`;
      }else{
        const a=saved||{name:u.name,mobile:u.mobile,street:'',city:u.location||'',state:'',pincode:''};
        content=`<h3>Delivery address</h3>${u.addresses?.length?`<label class="commerce-field">Saved addresses<select id="saved-address"><option value="new">Enter a new address</option>${u.addresses.map((s,i)=>`<option value="${i}">${esc(s.street)}, ${esc(s.city)}</option>`).join('')}</select></label>`:''}<form id="delivery-form"><div class="commerce-form-grid">${input('name','Recipient name',`autocomplete="shipping name" maxlength="80" value="${esc(a.name)}"`)}${input('mobile','Mobile number',`type="tel" inputmode="tel" autocomplete="shipping tel-national" pattern="[6-9][0-9]{9}" maxlength="10" value="${esc(a.mobile)}"`)}</div>${input('street','House / flat, street and area',`autocomplete="shipping address-line1" maxlength="200" value="${esc(a.street)}"`)}<div class="commerce-form-grid">${input('city','City',`autocomplete="shipping address-level2" maxlength="80" value="${esc(a.city)}"`)}${input('state','State',`autocomplete="shipping address-level1" maxlength="80" value="${esc(a.state)}"`)}</div>${input('pincode','PIN code',`inputmode="numeric" autocomplete="shipping postal-code" pattern="[1-9][0-9]{5}" maxlength="6" value="${esc(a.pincode)}"`)}<label class="commerce-checkbox"><input type="checkbox" name="saveAddress" checked> Set as my default delivery address</label>${failure}<button type="submit" class="commerce-primary">Continue to payment</button></form>`;
      }
    }else if(step==='payment'){
      content=`<h3>Choose payment method</h3><form id="payment-form"><fieldset class="payment-options"><legend class="sr-only">Payment method</legend>${['upi','card','cod'].map(method=>`<label class="payment-option"><input type="radio" name="payment" value="${method}"${payment===method?' checked':''} required><span class="payment-icon">${icon(method)}</span><span><strong>${paymentName(method)}</strong><small>${{upi:'Razorpay UPI · demo ready',card:'Razorpay Card · demo ready',cod:'Cash on delivery · Ekart / Shiprocket'}[method]}</small></span></label>`).join('')}</fieldset><p class="payment-explanation" aria-live="polite">${paymentExplanation()}</p>${failure}<div class="commerce-actions"><button type="button" class="commerce-secondary" data-checkout-back="address">Back</button><button type="submit" class="commerce-primary">Review order</button></div></form>`;
    }else{
      content=`<h3>Review your order</h3>${orderItems(list)}<dl class="order-totals"><dt>Items subtotal</dt><dd>${money(activeTotal())}</dd><dt>Delivery (Ekart / Shiprocket)</dt><dd>₹0</dd><dt>Total</dt><dd>${money(activeTotal())}</dd></dl><div class="review-block"><h4>Deliver to</h4>${addressText(address)}<button type="button" class="commerce-link" data-checkout-back="address">Change address</button></div><div class="review-payment"><span class="payment-icon">${icon(payment)}</span><span>${paymentName(payment)}</span><button type="button" class="commerce-link" data-checkout-back="payment">Change</button></div>${failure}<button type="button" class="commerce-primary" id="place-demo-order">Place order · ${money(activeTotal())}</button>`;
    }
    checkoutBody.innerHTML=checkoutHead()+content;
  }

  function paymentExplanation(){return {upi:'Demo UPI payment (Razorpay checkout integration will connect at launch).',card:'Demo Card payment (Razorpay checkout integration will connect at launch).',cod:'Cash on delivery via Ekart / Shiprocket. Tracking ID will be attached upon dispatch.'}[payment]}

  function commitOrder(){
    if(placing||placedOrder)return;
    placing=true;
    try{
      const u=user(),lineItems=activeItems();
      if(!address||!lineItems.length)throw Error('Add a fragrance and delivery address first.');
      const custPhone=mobile(mode==='buynow'?buyNowPhone:address.mobile);
      const order={
        id:'ULKA-ORD-'+crypto.randomUUID().slice(0,8).toUpperCase(),
        userId:u?.id||null,
        customerMobile:custPhone,
        createdAt:new Date().toISOString(),
        courier:'',
        trackingId:'',
        items:lineItems,
        address:{...address},
        payment,
        paymentStatus:'demo-pending',
        total:activeTotal(),
        demo:true
      };
      save({...db,orders:[...db.orders,order]});
      placedOrder=order;
      if(mode==='bag')window.ulkaBag.clear();
      renderConfirmation();
      checkout.scrollTop=0;
      const waUrl=whatsappOrderUrl(order);
      try{window.open?.(waUrl,'_blank','noopener,noreferrer')}catch{}
    }catch(e){error(checkoutBody,e.message)}finally{placing=false}
  }

  checkout.addEventListener('submit',event=>{
    event.preventDefault();const form=event.target;if(!form.reportValidity())return;
    try{
      const data=Object.fromEntries(new FormData(form));
      if(form.id==='buynow-mobile-form'){
        const ph=mobile(data.mobile);
        if(!/^[6-9]\d{9}$/.test(ph))throw Error('Enter a valid 10-digit Indian mobile number.');
        buyNowPhone=ph;
        const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
        buyNowOtp={code,expires:Date.now()+5*60*1000,attempts:0};
        step='buynow-otp';renderCheckout();checkoutBody.querySelector('input[name=code]')?.focus();return;
      }
      if(form.id==='buynow-otp-form'){
        if(!buyNowOtp||Date.now()>buyNowOtp.expires)throw Error('OTP expired. Go back to request a new code.');
        if(buyNowOtp.attempts>=5)throw Error('Too many OTP attempts.');
        buyNowOtp.attempts++;
        if(data.code!==buyNowOtp.code)throw Error('That OTP does not match. Check the demo code above.');
        if(!address||showAddressEdit){
          const next={name:data.name.trim(),mobile:buyNowPhone,street:data.street.trim(),city:data.city.trim(),state:data.state.trim(),pincode:data.pincode.trim()};
          if(Object.values(next).some(v=>!v))throw Error('Complete your delivery address fields.');
          if(!/^[1-9]\d{5}$/.test(next.pincode))throw Error('Enter a valid 6-digit PIN code.');
          address=next;
        }
        step='payment';renderCheckout();checkout.scrollTop=0;return;
      }
      if(form.id==='delivery-form'){
        const next=Object.fromEntries(['name','mobile','street','city','state','pincode'].map(k=>[k,data[k].trim()]));
        if(Object.values(next).some(v=>!v))throw Error('Complete every address field.');
        if(!/^[6-9]\d{9}$/.test(mobile(next.mobile))||!/^[1-9]\d{5}$/.test(next.pincode))throw Error('Check the mobile number and PIN code.');
        next.mobile=mobile(next.mobile);
        if(data.saveAddress){const u=user();if(!u)throw Error('Please sign in again.');const addresses=[next,...(u.addresses||[]).filter(a=>!(a.street===next.street&&a.pincode===next.pincode))].slice(0,5);save({...db,users:db.users.map(p=>p.id===u.id?{...p,addresses}:p)})}
        address=next;showAddressEdit=false;step='payment';
      }else if(form.id==='payment-form'){
        if(!['upi','card','cod'].includes(data.payment))throw Error('Choose a payment method.');
        payment=data.payment;step='review';
      }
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
    if(event.target.closest('#use-default-address')){step='payment';renderCheckout();checkout.scrollTop=0;return}
    if(event.target.closest('[data-toggle-checkout-address]')){showAddressEdit=!showAddressEdit;renderCheckout();return}
    const back=event.target.closest('[data-checkout-back]');
    if(back){step=back.dataset.checkoutBack;showAddressEdit=step==='address'&&!user()?.addresses?.length;renderCheckout();checkout.scrollTop=0;return}
    if(event.target.closest('[data-show-orders]')){renderProfile();openDialog(account);return}
    if(event.target.closest('#place-demo-order'))commitOrder();
  });

  function renderConfirmation(){
    const o=placedOrder,waUrl=whatsappOrderUrl(o);
    checkoutBody.innerHTML=`<div class="order-confirmation"><span class="confirmation-check" aria-hidden="true">✓</span><h3>Order placed</h3><p>Your order is recorded. WhatsApp dispatch details are ready below.</p><p class="order-reference">${esc(o.id)}</p></div>
    <div class="order-tracking-box"><strong>Order &amp; Logistics Details</strong><div>Order ID: <strong>${esc(o.id)}</strong></div><div>Tracking ID: <strong>${esc(o.trackingId||'Pending dispatch (Ekart / Shiprocket)')}</strong></div><div>WhatsApp Recipient: <strong>+91 ${esc(mobile(o.customerMobile||o.address?.mobile))}</strong></div></div>
    ${orderItems(o.items)}
    <dl class="order-totals"><dt>Order total</dt><dd>${money(o.total)}</dd><dt>Payment</dt><dd>${esc(paymentName(o.payment))}</dd></dl>
    <div class="review-block"><h4>Delivery address</h4>${addressText(o.address)}</div>
    <div class="commerce-actions">
     <a class="commerce-primary" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer">Send to WhatsApp</a>
     ${user()?'<button type="button" class="commerce-secondary" data-show-orders>View orders</button>':''}
     <button type="button" class="commerce-secondary" data-close>Done</button>
    </div>`;
  }

  // Persistent Query Tab -> Dialog & Local Storage for Future Admin Dashboard
  function renderQueryDialog(){
    if(!queryBody)return;
    const u=user();
    const recent=queries.slice().reverse().slice(0,5);
    queryBody.innerHTML=`<p class="commerce-demo">Have a question about sizing, orders, or Ekart/Shiprocket tracking? Submit your issue here — all queries are logged for the ULKA Admin Dashboard.</p>
    <form id="query-form">
     <div class="commerce-form-grid">${input('name','Your name',`maxlength="80" value="${esc(u?.name||'')}"`)}${input('contact','Mobile number or email',`maxlength="120" value="${esc(u?.mobile||u?.email||'')}"`)}</div>
     <div class="commerce-form-grid">${input('orderId','Order ID (optional)',`maxlength="40" placeholder="ULKA-ORD-..."`,false)}<label class="commerce-field">Topic<select name="category"><option value="Order & Tracking">Order &amp; Tracking</option><option value="Product Inquiry">Product Inquiry</option><option value="Payment / Checkout">Payment / Checkout</option><option value="Other">Other</option></select></label></div>
     <label class="commerce-field">Your query / issue<textarea name="message" rows="4" maxlength="800" placeholder="Describe your query..." required></textarea></label>
     ${failure}
     <button type="submit" class="commerce-primary">Submit query</button>
    </form>
    ${recent.length?`<div style="margin-top:24px;padding-top:18px;border-top:1px solid #e5e5e5"><h4>Submitted queries (${queries.length} total logged)</h4>${recent.map(q=>`<div class="review-card" style="margin-bottom:10px;padding:12px"><div class="review-card-top"><strong>${esc(q.id)} · ${esc(q.category)}</strong><small>${esc(q.status)}</small></div><p style="margin:4px 0">${esc(q.message)}</p><small>${esc(q.name)} · ${new Date(q.createdAt).toLocaleString('en-IN')}</small></div>`).join('')}</div>`:''}`;
  }

  if(queryDialog){
    queryDialog.addEventListener('submit',event=>{
      event.preventDefault();const form=event.target;if(!form.reportValidity())return;
      try{
        const data=Object.fromEntries(new FormData(form));
        const entry={
          id:'ULKA-QRY-'+crypto.randomUUID().slice(0,6).toUpperCase(),
          createdAt:new Date().toISOString(),
          status:'open',
          name:data.name.trim(),
          contact:data.contact.trim(),
          orderId:String(data.orderId||'').trim(),
          category:data.category,
          message:data.message.trim()
        };
        if(!entry.name||!entry.contact||!entry.message)throw Error('Enter your name, contact and message.');
        saveQueries([...queries,entry]);
        window.ulkaQueries=queries;
        renderQueryDialog();
        window.ulkaToast?.('Query logged ('+entry.id+') for Admin review.');
      }catch(e){error(queryBody,e.message)}
    });
  }

  document.addEventListener('click',event=>{
    if(event.target.closest('[data-open-query]')){
      const util=document.getElementById('utility-menu');if(util)util.hidden=true;
      renderQueryDialog();openDialog(queryDialog);
    }
  });

  window.ulkaQueries=queries;
  window.ulkaOrders=()=>db.orders;
  document.getElementById('account').onclick=openAccount;
  document.getElementById('checkout-start').onclick=startCheckout;
  document.addEventListener('ulka:bag',()=>{
    const bagItems=window.ulkaBag.getItems();
    const hasItems=bagItems.length>0;document.getElementById('checkout-start').disabled=!hasItems;
    try{localStorage.setItem(bagKey,JSON.stringify(bagItems.map(({id,size,qty})=>({id,size,qty}))))}catch{}
    if(checkout.open&&mode==='bag'&&!placedOrder)renderCheckout();
  });
  window.ulkaBag.restore(read(localStorage,bagKey,[]));
})();
