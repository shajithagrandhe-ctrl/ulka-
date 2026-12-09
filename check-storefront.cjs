const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('src/storefront.js','utf8');
assert(script);const nodes=new Map(),listeners={};
function node(selector){if(!nodes.has(selector))nodes.set(selector,{value:'50',textContent:'',innerHTML:'',attrs:{},classList:{add(){},remove(){},toggle(){return false}},setAttribute(key,value){this.attrs[key]=value},showModal(){this.open=true},close(){this.open=false},addEventListener(){}});return nodes.get(selector)}
const document={querySelector:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>listeners[name]=fn};
const ctx=vm.createContext({document,window:{ulkaPageConfig:{}},setTimeout:()=>1,clearTimeout(){},Set});vm.runInContext(script,ctx);
const read=expression=>vm.runInContext(expression,ctx);
const click=(selector,data)=>listeners.click({target:{closest:query=>query===selector?{dataset:data}:null}});
assert.equal(read('perfumes.length'),6);assert.equal(read('cart.length'),0);
click('[data-add]',{add:'1'});assert.equal(read('cart[0].qty'),1);assert.equal(read('cart[0].price'),1499);
click('[data-add]',{add:'1'});assert.equal(read('cart[0].qty'),2);
node('[data-size="1"]').value='100';click('[data-add]',{add:'1'});assert.equal(read('cart.length'),2);assert.equal(read('cart[1].price'),1699);assert.equal(read('cart.reduce((n,p)=>n+p.price*p.qty,0)'),4697);
click('[data-qty]',{qty:'0',delta:'-1'});click('[data-qty]',{qty:'0',delta:'-1'});assert.equal(read('cart.length'),1);assert.equal(read('cart[0].size'),'100');assert.equal(read('cart.reduce((n,p)=>n+p.price*p.qty,0)'),1699);
for(const [filter,count]of [['All',6],['Men',2],['Women',2],['Unisex',2],['Celestial',3],['Oud',3]]){vm.runInContext('render('+JSON.stringify(filter)+')',ctx);assert.equal((node('#products').innerHTML.match(/<article/g)||[]).length,count)}
node('#bag').onclick();assert.equal(node('#bag-dialog').open,true);node('#account').onclick();assert.equal(node('#account-dialog').open,true);
console.log('Passed: six demo products, all category/collection filters, adding both sizes, cart quantities/removal/subtotals, bag and account dialog actions.');
