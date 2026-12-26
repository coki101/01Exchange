import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.mjs';
import { makeStore } from '../src/store.mjs';
import { links } from '../src/defaults.mjs';
const password='QA-only-strong-password';
async function open(store,adminPassword=password){
 const server=await createApp({store,adminPassword,production:false});server.listen(0,'127.0.0.1');await once(server,'listening');const origin='http://127.0.0.1:'+server.address().port;
 const request=(path,opts={})=>fetch(origin+path,{redirect:'manual',...opts});
 const post=(path,value,cookie='',method='POST',customOrigin=origin)=>request(path,{method,headers:{'content-type':'application/json',origin:customOrigin,cookie},body:JSON.stringify(value)});
 const close=()=>new Promise(r=>server.close(r));
 return {request,post,close};
}
test('Public pages, real six links, redirects, recording and security headers',async()=>{
 const app=await open(await makeStore({file:':memory:'}));try{
 const r=await app.request('/');assert.equal(r.status,200);assert.ok(r.headers.get('content-security-policy').includes("script-src 'self'"));assert.match(await r.text(),/Onchain Everything/);
 for(const p of ['/style.css','/app.js','/scene.js','/vendor/three.module.js','/admin','/admin.js','/favicon.svg'])assert.equal((await app.request(p)).status,200,p);
 const live=await (await app.request('/api/links')).json();assert.deepEqual(live.map(l=>[l.id,l.url]),links.map(l=>[l.id,l.url]));
 assert.equal(live.some(l=>'clicks' in l),false);
 for(const l of links){const res=await app.request('/go/'+l.id);assert.equal(res.status,302);assert.equal(res.headers.get('location'),l.url);}
 assert.equal((await app.request('/go/missing')).status,404);
 assert.equal((await app.request('/api/admin/links')).status,401);
 const login=await app.post('/api/admin/login',{password});assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];assert.match(login.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
 const admin=await (await app.request('/api/admin/links',{headers:{cookie}})).json();assert.deepEqual(admin.map(l=>l.clicks),[1,1,1,1,1,1]);
 assert.equal((await app.post('/api/admin/logout',{},cookie)).status,200);
 assert.equal((await app.request('/api/admin/links',{headers:{cookie}})).status,401);
 assert.equal((await app.request('/health')).status,200);
 }finally{await app.close();}
});
test('Admin validates URLs and origin; edits persist across restart; hidden links do not redirect',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'o1-qa-'));const file=join(dir,'test.sqlite');let app=await open(await makeStore({file}));
 try{
 assert.equal((await app.post('/api/admin/login',{password:'invalid'})).status,401);
 assert.equal((await app.post('/api/admin/login',{password},'','POST','https://foreign.example')).status,403);
 const login=await app.post('/api/admin/login',{password});const cookie=login.headers.get('set-cookie').split(';')[0];
 const newLink={name:'Docs',url:'https://docs.o1.exchange/',description:'Docs',position:6,category:'product',enabled:true};
 assert.equal((await app.post('/api/admin/links',{...newLink,url:'javascript:alert(1)'},cookie)).status,400);
 assert.equal((await app.post('/api/admin/links',newLink,'','POST')).status,401);
 const created=await app.post('/api/admin/links',newLink,cookie);assert.equal(created.status,201);const data=await created.json();
 const edit=await app.post('/api/admin/links/telegram',{...links[5],enabled:false},cookie,'PUT');assert.equal(edit.status,200);
 assert.equal((await app.request('/go/telegram')).status,404);
 await app.close();app=await open(await makeStore({file}));
 const after=await (await app.request('/api/links')).json();assert.ok(after.find(l=>l.id===data.id));assert.ok(!after.find(l=>l.id==='telegram'));
 }finally{await app.close();await rm(dir,{recursive:true,force:true});}
});
test('No default administrator credential',async()=>{const app=await open(await makeStore({file:':memory:'}),'');try{assert.equal((await (await app.request('/api/admin/session')).json()).configured,false);assert.equal((await app.post('/api/admin/login',{password})).status,503);}finally{await app.close();}});
