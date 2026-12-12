// Portable equivalent for environments that disallow native Rollup/esbuild/oxide binaries.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {rollup} from '@rollup/wasm-node';
import {nodeResolve} from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import ts from 'typescript';
import {compile} from 'tailwindcss';
import {minify} from 'terser';
const require=createRequire(import.meta.url),root=process.cwd();
export function sourcePlugins(){return [
 {name:'ulka-alias',resolveId(id){if(id.startsWith('@/')){const target=path.resolve(root,id.slice(2));for(const extension of ['','.ts','.tsx','.js','.json'])if(fs.existsSync(target+extension))return target+extension}}},
 nodeResolve({browser:true,extensions:['.mjs','.js','.json','.ts','.tsx']}),
 {name:'production-environment',transform(code){return code.includes('process.env.NODE_ENV')?{code:code.replaceAll('process.env.NODE_ENV','"production"'),map:null}:null}},
 commonjs(),json(),
 {name:'ulka-typescript',transform(code,id){if(!/\.tsx?$/.test(id)||id.includes('node_modules'))return;return {code:ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText,map:null}}}
]}
const bundle=await rollup({input:'src/main.tsx',plugins:sourcePlugins(),onwarn(warn,handler){if(warn.code!=='MODULE_LEVEL_DIRECTIVE')handler(warn)}});
const {output}=await bundle.generate({format:'es'});await bundle.close();
const minimized=await minify(output[0].code,{module:true,format:{comments:/^!/},compress:{passes:1}});
const js=minimized.code;
const styles=['styles','navigation','hero-navigation','hero-video','brand-intro','routing','redesign','commerce'].map(name=>fs.readFileSync('src/'+name+'.css','utf8')).join('\n');
const candidates=new Set();
function scan(directory){for(const name of fs.readdirSync(directory)){const file=path.join(directory,name);if(fs.statSync(file).isDirectory())scan(file);else if(/\.(?:tsx?|js|html)$/.test(name))for(const token of fs.readFileSync(file,'utf8').match(/[A-Za-z0-9_!:@/.\[\]%#(),&*+=~\-]+/g)||[])candidates.add(token)}}
scan('src');scan('components');
const compiled=await compile(styles,{base:root,loadStylesheet:async(id,base)=>{const file=id==='tailwindcss'?require.resolve('tailwindcss/index.css'):path.resolve(base,id);return {content:fs.readFileSync(file,'utf8'),base:path.dirname(file)}}});
const css=compiled.build([...candidates]);
const hash=text=>crypto.createHash('sha256').update(text).digest('hex').slice(0,12);
fs.mkdirSync('dist/assets',{recursive:true});fs.cpSync('public','dist',{recursive:true});
const jsFile='assets/app-'+hash(js)+'.js',cssFile='assets/app-'+hash(css)+'.css';
fs.writeFileSync('dist/'+jsFile,js);fs.writeFileSync('dist/'+cssFile,css);
let html=fs.readFileSync('index.html','utf8').replace(/<link[^>]+href="\/src\/[^>]*>/g,'');
html=html.replace('</head>','<link rel="stylesheet" href="/'+cssFile+'"></head>');
html=html.replace('<script type="module" src="/src/main.tsx"></script>','<script type="module" src="/'+jsFile+'"></script>');
fs.writeFileSync('dist/index.html',html);
console.log('Portable source build passed: '+jsFile+' ('+Buffer.byteLength(js)+' bytes), '+cssFile);
