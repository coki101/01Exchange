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
  const html=await(await fetch(base+'/')).text();assert.match(html,/art\/hero.webp/);assert.doesNotMatch(html,/hero-scene/);
  const js=await(await fetch(base+'/app.js')).text();assert.match(js,/art-motion.js/);assert.doesNotMatch(js,/initScenes/);
  assert.equal((await fetch(base+'/art-motion.js')).status,200);
 }finally{await new Promise(r=>app.close(r));}
});
