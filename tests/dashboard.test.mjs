import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../src/server.mjs';
import {makeStore} from '../src/store.mjs';
import {links} from '../src/defaults.mjs';
test('SSR includes all current links, their actual image files, and no stale scripts; disabled links remain hidden',async()=>{
 const store=await makeStore({file:':memory:'});
 await store.save({...links[1],enabled:false});
 await store.save({...links[0],name:'<script>alert(1)</script>',description:'Example & description'});
 const app=await createApp({store,tokenConfig:{contractAddress:''}});
 app.listen(0,'127.0.0.1');await once(app,'listening');
 try{
  const base='http://127.0.0.1:'+app.address().port;const r=await fetch(base+'/');
  assert.match(r.headers.get('cache-control'),/no-store/);
  const html=await r.text();
  assert.match(html,/src="\/art\/website.webp"/);assert.match(html,/src="\/art\/trading.webp"/);
  assert.doesNotMatch(html,/href="\/go\/launchpad"/);assert.doesNotMatch(html,/src="\/art\/launchpad.webp"/);
  assert.match(html,/href="\/go\/telegram"/);assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.ok(!html.includes('<script>alert(1)</script>'));assert.match(html,/Example &amp; description/);
  assert.match(html,/id="copy-ca"[^>]+disabled/);assert.doesNotMatch(html,/<!-- (?:PRODUCT_CARDS|COMMUNITY_CARDS|CA_)/);
 }finally{await new Promise(r=>app.close(r));}
});
