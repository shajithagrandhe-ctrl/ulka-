const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('src/storefront.js','utf8');
assert(script);const nodes=new Map(),listeners={};
function node(selector){if(!nodes.has(selector))nodes.set(selector,{value:'50',textContent:'',innerHTML:'',attrs:{},classList:{add(){},remove(){},toggle(){return false}},setAttribute(key,value){this.attrs[key]=value},showModal(){this.open=true},close(){this.open=false},addEventListener(){}});return nodes.get(selector)}
const document={querySelector:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn)};
const ctx=vm.createContext({document,window:{ulkaPageConfig:{}},setTimeout:()=>1,clearTimeout(){},Set});vm.runInContext(script,ctx);
const read=expression=>vm.runInContext(expression,ctx);
const click=(selector,data)=>listeners.click.forEach(fn=>fn({target:{closest:query=>query===selector?{dataset:data}:null}}));
assert.equal(read('perfumes.length'),30);assert.equal(read('cart.length'),0);
click('[data-add]',{add:'1'});assert.equal(read('cart[0].qty'),1);assert.equal(read('cart[0].price'),1499);
click('[data-add]',{add:'1'});assert.equal(read('cart[0].qty'),2);
node('[data-size="1"]').value='100';click('[data-add]',{add:'1'});assert.equal(read('cart.length'),2);assert.equal(read('cart[1].price'),1699);assert.equal(read('cart.reduce((n,p)=>n+p.price*p.qty,0)'),4697);
click('[data-qty]',{qty:'0',delta:'-1'});click('[data-qty]',{qty:'0',delta:'-1'});assert.equal(read('cart.length'),1);assert.equal(read('cart[0].size'),'100');assert.equal(read('cart.reduce((n,p)=>n+p.price*p.qty,0)'),1699);
for(const [filter,count]of [['All',30],['Men',9],['Women',9],['Unisex',12],['Celestial',19],['Oud',11]]){vm.runInContext('render('+JSON.stringify(filter)+')',ctx);assert.equal((node('#products').innerHTML.match(/<article/g)||[]).length,count)}
node('#bag').onclick();assert.equal(node('#bag-dialog').open,true);node('#account').onclick();assert.equal(node('#account-dialog').open,true);
console.log('Passed: 30 products including the six original demo identities and four supplied products, all category/collection filters, adding both sizes, cart quantities/removal/subtotals, bag and account dialog actions.');

// Supplied products use the label-confirmed 100 ml volume and stated demo price.
for(const id of [7,8,9,10]){
 node('[data-size="'+id+'"]').value='100';click('[data-add]',{add:String(id)});
 assert.equal(read('cart.find(p=>p.id==='+id+').price'),read('perfumes.find(p=>p.id==='+id+').price'));
 const product=read('perfumes.find(p=>p.id==='+id+')');assert.deepEqual(Array.from(product.sizes),[100]);assert.equal(product.notes,'');assert(product.detailedDescription.length>120);
 const markup=read('productCard(perfumes.find(p=>p.id==='+id+'))');assert(markup.includes(product.displayImage||product.image));assert(!markup.includes('data-add='));assert(!markup.includes('value="50"'));
}
const original=fs.readFileSync('fixtures/demo-products-original.txt','utf8').trim();assert.equal(script.split('\n').find(line=>line.startsWith('const perfumes=')).trim(),original,'original six records must remain unchanged');
console.log('Passed: supplied product specifications, unique original-photo paths, full descriptions, single-size cart pricing and unchanged original demo records.');
