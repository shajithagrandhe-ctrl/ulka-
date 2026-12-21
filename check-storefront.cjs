const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('src/storefront.js','utf8');
assert(script);const nodes=new Map(),listeners={};
function node(selector){if(!nodes.has(selector))nodes.set(selector,{value:'50',textContent:'',innerHTML:'',attrs:{},classList:{add(){},remove(){},toggle(){return false}},setAttribute(key,value){this.attrs[key]=value},showModal(){this.open=true},close(){this.open=false},addEventListener(){}});return nodes.get(selector)}
const document={querySelector:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn),getElementById:node};
const ctx=vm.createContext({document,window:{ulkaPageConfig:{}},setTimeout:()=>1,clearTimeout(){},Set,localStorage:{getItem(){return null},setItem(){}}});vm.runInContext(script,ctx);
const read=expression=>vm.runInContext(expression,ctx);
const click=(selector,data)=>listeners.click.forEach(fn=>fn({target:{closest:query=>query===selector?{dataset:data}:null}}));
assert.equal(read('perfumes.length'),3);
assert.equal(read('perfumes.every(p=>p.category==="Unisex"&&p.price===1499&&p.originalPrice===1899)'),true);
assert.equal(read('cart.length'),0);
click('[data-add]',{add:'1'});assert.equal(read('cart[0].qty'),1);assert.equal(read('cart[0].price'),1499);
click('[data-add]',{add:'1'});assert.equal(read('cart[0].qty'),2);
click('[data-add]',{add:'2'});assert.equal(read('cart.reduce((n,p)=>n+p.price*p.qty,0)'),4497);
click('[data-qty]',{qty:'0',delta:'-1'});click('[data-qty]',{qty:'0',delta:'-1'});
assert.equal(read('cart.length'),1);assert.equal(read('cart[0].id'),2);
for(const [filter,count]of [['All',3],['Warm',1],['Fresh',1],['Playful',1]]){
 vm.runInContext('render('+JSON.stringify(filter)+')',ctx);
 assert.equal((node('#products').innerHTML.match(/<article/g)||[]).length,count);
 const html=node('#products').innerHTML;
 assert(html.includes('data-add=')&&html.includes('data-buy-now='));
}
node('#bag').onclick();assert.equal(node('#bag-dialog').open,true);
node('#account').onclick();assert.equal(node('#account-dialog').open,true);
console.log('Passed: 3 unisex perfumes (1499 vs 1899), filters, Add to bag + Buy now on cards, cart quantities and subtotals.');
