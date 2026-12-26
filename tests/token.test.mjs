import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {normalizeTokenConfig} from '../src/token-config.mjs';
import {makeStore} from '../src/store.mjs';
import {createApp} from '../src/server.mjs';
const fixture='0x'+'ab'.repeat(20);
test('CA validation: blank, complete EVM and Solana formats, invalid inputs',()=>{
 assert.deepEqual(normalizeTokenConfig({contractAddress:''}),{status:'unconfigured',contractAddress:null});
 assert.equal(normalizeTokenConfig({contractAddress:fixture}).contractAddress,fixture);
 assert.equal(normalizeTokenConfig({contractAddress:'1'.repeat(32)}).status,'configured');
 for(const x of ['abc','0x1234','1'.repeat(44),'https://example.com','<script>alert(1)</script>'])assert.throws(()=>normalizeTokenConfig({contractAddress:x}));
});
test('Backend returns exact configured address without exposing admin credentials',async()=>{
 const store=await makeStore({file:':memory:'});const app=await createApp({store,tokenConfig:{contractAddress:fixture},adminPassword:'only-for-tests-long'});
 app.listen(0,'127.0.0.1');await once(app,'listening');
 try{
  const origin='http://127.0.0.1:'+app.address().port;
  const r=await fetch(origin+'/api/config');
  assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),{contractAddress:fixture,status:'configured'});
  const html=await (await fetch(origin+'/')).text();assert.match(html,/id="contract-address"/);assert.match(html,/id="copy-ca"/);assert.ok(html.includes(fixture));assert.ok(!html.includes('only-for-tests-long'));
 }finally{await new Promise(r=>app.close(r));}
});
