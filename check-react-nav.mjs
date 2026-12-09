import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {rollup} from '@rollup/wasm-node';import ts from 'typescript';import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
const root=process.cwd();
const bundle=await rollup({input:'components/ui/bottom-nav-bar.tsx',external:id=>!id.startsWith('.')&&!id.startsWith('@/')&&!path.isAbsolute(id),plugins:[{name:'test-source',resolveId(id,importer){const target=id.startsWith('@/')?path.resolve(root,id.slice(2)):id.startsWith('.')?path.resolve(path.dirname(importer),id):null;if(target)for(const extension of ['','.ts','.tsx','.json'])if(fs.existsSync(target+extension))return target+extension},transform(code,id){if(id.endsWith('.json'))return 'export default '+code;if(/\.tsx?$/.test(id))return ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText}}],onwarn(warn,handler){if(warn.code!=='MODULE_LEVEL_DIRECTIVE')handler(warn)}});
const {output}=await bundle.generate({format:'cjs',exports:'named'});await bundle.close();fs.mkdirSync('.checks',{recursive:true});fs.writeFileSync('.checks/nav.cjs',output[0].code);
const require=createRequire(import.meta.url),{BottomNavBar,navItems}=require('./.checks/nav.cjs');
assert.deepEqual(navItems.map(item=>item.path),['/','/about','/collections','/men','/women','/unisex']);
for(let index=0;index<navItems.length;index++){
 const html=renderToStaticMarkup(createElement(BottomNavBar,{activeIndex:index}));assert.equal((html.match(/<a /g)||[]).length,6);
 const active=html.match(/<a[^>]*class="dock-item is-active"[^>]*>/)?.[0];assert(active?.includes('aria-label="'+navItems[index].label+'"'));assert(active?.includes('aria-current="page"'));
}
console.log('Passed: shared React navbar renders six real URL links with the correct active page and accessible labels.');
