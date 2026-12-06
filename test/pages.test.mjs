import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import {diagnoseOfx} from '../src/doctor.mjs';
import {handleCheck} from '../docs/assets/checker-worker.js';
import sample from '../docs/assets/example.js';
const root=fileURLToPath(new URL('../',import.meta.url)),docs=join(root,'docs'),base='https://yangzihao-lab.github.io/ofx-qbo-doctor/';
const pages=['','ol-222/','financial-institution-intu-bid/','privacy/'];
test('served browser core and demo remain exact derivatives of their canonical sources',async()=>{
 assert.deepEqual(await readFile(join(docs,'assets/doctor.js')),await readFile(join(root,'src/doctor.mjs')));
 assert.equal(sample,await readFile(join(root,'examples/fictional.qbo'),'utf8'));
});
test('browser worker handles valid and corrupt files without network or raw-data echoes',()=>{
 const oldFetch=globalThis.fetch,oldSocket=globalThis.WebSocket;let networkCalls=0;
 const blocked=()=>{networkCalls++;throw new Error('Network must not be used by a local check');};
 globalThis.fetch=blocked;globalThis.WebSocket=blocked;
 try{
  const good=handleCheck({id:7,text:sample});assert.equal(good.id,7);assert.equal(good.ok,true);assert.deepEqual(good.result,diagnoseOfx(sample));
  const bad=handleCheck({id:8,text:sample.replace('Fictional deposit','&#1;')});assert.equal(bad.id,8);assert.equal(bad.result.passed,false);
  for(const secret of ['FICTIONAL-NOT-A-BANK-ACCOUNT','fictional-001','Fictional deposit','25.00'])assert(!JSON.stringify(good).includes(secret));
  assert.equal(networkCalls,0);
 }finally{globalThis.fetch=oldFetch;globalThis.WebSocket=oldSocket;}
});
test('browser request size/type/id failures remain bounded and do not reflect input',()=>{
 for(const request of [{id:0,text:sample},{id:-1,text:sample},{id:1,text:[]},{id:2,text:'x'.repeat(8*1024*1024+1)}]){
  const r=handleCheck(request);assert.equal(r.ok,false);assert(!JSON.stringify(r).includes('x'.repeat(100)));assert(!r.result);
 }
});
test('four project pages have unique canonical/title and all local links/assets resolve inside the publication root',async()=>{
 const titles=new Set();
 for(const route of pages){
  const p=join(docs,route,'index.html'),html=await readFile(p,'utf8');
  assert(html.includes('lang="en"'));assert(html.includes('href="'+base+route+'"'));assert(html.includes('name="robots" content="index,follow"'));
  const title=html.match(/<title>([^<]+)<\/title>/)[1];assert(!titles.has(title));titles.add(title);
  for(const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
   const value=m[1].replaceAll('&amp;','&');if(/^(?:https?:|#)/.test(value))continue;
   const path=resolve(dirname(p),value.split('#')[0]);assert(path.startsWith(docs+'/')||path===docs);
   const info=await stat(path);if(info.isDirectory())await stat(join(path,'index.html'));
  }
 }
 assert.equal(titles.size,4);
});
test('sitemap is the exact set of declared canonical documents, without query or private routes',async()=>{
 const xml=await readFile(join(docs,'sitemap.xml'),'utf8');
 const locs=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.deepEqual(locs,pages.map(p=>base+p));assert.equal(new Set(locs).size,4);
});
test('the upload-free page exposes no submission form or inline execution, with local-worker CSP',async()=>{
 const html=await readFile(join(docs,'index.html'),'utf8');
 assert(!/<form\b/i.test(html));assert(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html));
 assert(html.includes("connect-src 'none'")&&html.includes("form-action 'none'")&&html.includes("worker-src 'self'"));
 assert(html.includes('type="file"')&&html.includes('type="module"'));
});
