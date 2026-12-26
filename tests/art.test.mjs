import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../src/server.mjs';
import {makeStore} from '../src/store.mjs';
test('All four original WebP graphics are served with valid binary MIME and the new motion module',async()=>{
 const app=await createApp({store:await makeStore({file:':memory:'})});
 app.listen(0,'127.0.0.1');await once(app,'listening');
 try{
  const base='http://127.0.0.1:'+app.address().port;
  for(const name of ['hero','website','launchpad','trading']){
   const response=await fetch(base+'/art/'+name+'.webp');assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/webp');
   const data=Buffer.from(await response.arrayBuffer());assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length>10000);
  }
  const html=await(await fetch(base+'/')).text();assert.match(html,/art\/hero.webp/);assert.match(html,/art\/website.webp/);assert.match(html,/art\/launchpad.webp/);assert.match(html,/art\/trading.webp/);assert.doesNotMatch(html,/hero-scene|Loading products|Loading community/);assert.match(html,/<style>/);assert.match(html,/dashboard-v3.js/);
  const response=await fetch(base+'/dashboard-v3.js');assert.match(response.headers.get('cache-control'),/no-store/);const js=await response.text();assert.match(js,/art-motion-v3.js/);assert.doesNotMatch(js,/initScenes|replaceChildren/);
  assert.equal((await fetch(base+'/art-motion-v3.js')).status,200);
 }finally{await new Promise(r=>app.close(r));}
});

test('Hero artwork is composited into the shared hero background instead of a separate rectangular panel',async()=>{
 const app=await createApp({store:await makeStore({file:':memory:'})});
 app.listen(0,'127.0.0.1');await once(app,'listening');
 try{
  const html=await(await fetch('http://127.0.0.1:'+app.address().port+'/')).text();
  assert.match(html,/\.hero-art\.art-motion\{position:absolute;[^}]*background:transparent;mix-blend-mode:screen/);
  assert.match(html,/mask-composite:intersect/);
  assert.match(html,/mask-image:linear-gradient\(90deg,transparent 0%/);
  assert.match(html,/class="cinematic-art hero-image"/);
  assert.doesNotMatch(html,/\.hero-art\.art-motion\{[^}]*background:#080e15/);
 }finally{await new Promise(r=>app.close(r));}
});
