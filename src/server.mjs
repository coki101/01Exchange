import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { makeStore } from './store.mjs';
import { validateLink } from './defaults.mjs';
import { readTokenConfig, normalizeTokenConfig } from './token-config.mjs';
import { renderDashboard } from './dashboard.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const files=new Map([['/','public/index.html'],['/admin','public/admin.html'],['/style.css','public/style.css'],['/app.js','public/app.js'],['/dashboard-v3.js','public/app.js'],['/art-motion-v3.js','public/art-motion.js'],['/scene.js','public/scene.js'],['/admin.js','public/admin.js'],['/favicon.svg','public/favicon.svg'],['/vendor/three.module.js','node_modules/three/build/three.module.js'],['/art-motion.js','public/art-motion.js'],['/art/hero.webp','public/art/hero.webp'],['/art/website.webp','public/art/website.webp'],['/art/launchpad.webp','public/art/launchpad.webp'],['/art/trading.webp','public/art/trading.webp']]);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp'};
function send(res,status,value,extra={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra});res.end(JSON.stringify(value));}
async function body(req){let size=0;const parts=[];for await(const chunk of req){size+=chunk.length;if(size>8192)throw new Error('Request too large');parts.push(chunk);}try{return JSON.parse(Buffer.concat(parts).toString());}catch{throw new Error('Invalid JSON');}}
const digest=s=>createHash('sha256').update(s).digest();
export async function createApp({store,tokenConfig,adminPassword=process.env.ADMIN_PASSWORD||'',production=process.env.NODE_ENV==='production',origin=process.env.PUBLIC_ORIGIN||''}={}){
  const publicTokenConfig=tokenConfig===undefined?await readTokenConfig():normalizeTokenConfig(tokenConfig);
  store ||= await makeStore();
  const configured=adminPassword.length>=12;
  const sessions=new Map(), failures=new Map();
  const sessionId=req=>req.headers.cookie?.match(/(?:^|;\s*)o1_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  function auth(req){const key=sessionId(req);if(!key)return false;const expires=sessions.get(key);if(!expires||expires<Date.now()){sessions.delete(key);return false;}return true;}
  function cookie(id,maxAge){return 'o1_session='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+maxAge+(production?'; Secure':'');}
  const cleanup=setInterval(()=>{const now=Date.now();for(const [k,v] of sessions)if(v<now)sessions.delete(k);for(const [k,v] of failures)if(v.until<now)failures.delete(k);},60000);cleanup.unref();
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
    if(production)res.setHeader('Strict-Transport-Security','max-age=31536000');
    const method=req.method;
    try{
      const u=new URL(req.url,'http://localhost');
      if(u.pathname==='/health'&&method==='GET'){await store.health();return send(res,200,{status:'ok',database:store.backend});}
      if(u.pathname==='/api/config'&&method==='GET')return send(res,200,publicTokenConfig);
      if(u.pathname==='/api/links'&&method==='GET'){const rows=await store.list();return send(res,200,rows.map(({clicks,...l})=>l));}
      if(u.pathname.startsWith('/go/')&&method==='GET'){
        const id=u.pathname.slice(4);
        const url=await store.click(id);
        if(!url)return send(res,404,{error:'Link unavailable'});
        res.writeHead(302,{Location:url,'Cache-Control':'no-store'});return res.end();
      }
      if(u.pathname.startsWith('/api/admin/')){
        if(method!=='GET'){
          const expected=origin||(production?'https://':'http://')+req.headers.host;
          if(req.headers.origin!==expected||!req.headers['content-type']?.startsWith('application/json'))return send(res,403,{error:'Invalid origin or content type'});
        }
        if(u.pathname==='/api/admin/session'&&method==='GET')return send(res,200,{configured,authenticated:auth(req),database:store.backend});
        if(u.pathname==='/api/admin/login'&&method==='POST'){
          if(!configured)return send(res,503,{error:'Administrator access has not been configured.'});
          const now=Date.now(), remote=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',').at(-1).trim().slice(0,100);
          const f=failures.get(remote); const global=failures.get('*');
          if((f?.until>now&&f.count>=6)||(global?.until>now&&global.count>=50))return send(res,429,{error:'Too many attempts. Try again in 15 minutes.'});
          const {password}=await body(req);
          if(typeof password!=='string'||!timingSafeEqual(digest(password),digest(adminPassword))){
            failures.set(remote,{count:f?.until>now?f.count+1:1,until:f?.until>now?f.until:now+900000});
            failures.set('*',{count:global?.until>now?global.count+1:1,until:global?.until>now?global.until:now+900000});
            return send(res,401,{error:'Invalid password'});
          }
          failures.delete(remote);const id=randomBytes(32).toString('hex');sessions.set(id,now+28800000);
          return send(res,200,{authenticated:true},{'Set-Cookie':cookie(id,28800)});
        }
        if(!auth(req))return send(res,401,{error:'Authentication required'});
        if(u.pathname==='/api/admin/logout'&&method==='POST'){sessions.delete(sessionId(req));return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)});}
        if(u.pathname==='/api/admin/links'&&method==='GET')return send(res,200,await store.list(true));
        if(u.pathname==='/api/admin/links'&&method==='POST'){
          const l=validateLink(await body(req),randomUUID());await store.save(l);return send(res,201,l);
        }
        if(/^\/api\/admin\/links\/[a-z0-9-]+$/.test(u.pathname)&&method==='PUT'){
          const id=u.pathname.split('/').at(-1);
          if(!(await store.list(true)).some(l=>l.id===id))return send(res,404,{error:'Link not found'});
          const l=validateLink(await body(req),id);await store.save(l);return send(res,200,l);
        }
        return send(res,404,{error:'Unknown admin endpoint'});
      }
      if((method==='GET'||method==='HEAD')&&u.pathname==='/'){
        const [template,style,rows]=await Promise.all([readFile(resolve(root,'public/index.html'),'utf8'),readFile(resolve(root,'public/style.css'),'utf8'),store.list()]);
        const html=renderDashboard(template,style,rows,publicTokenConfig);
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, max-age=0, must-revalidate','Pragma':'no-cache','Expires':'0'});return res.end(method==='HEAD'?undefined:html);
      }
      if((method==='GET'||method==='HEAD')&&files.has(u.pathname)){
        const path=resolve(root,files.get(u.pathname));const data=await readFile(path);
        res.writeHead(200,{'Content-Type':types[extname(path)],'Cache-Control':['.html','.css','.js'].includes(extname(path))?'no-store, max-age=0, must-revalidate':'public, max-age=3600'});return res.end(method==='HEAD'?undefined:data);
      }
      return send(res,404,{error:'Not found'});
    }catch(error){if(res.headersSent)return res.end();const known=/Invalid|Enter a valid|Only HTTPS|Position must|Enabled must|Name or description|Request too large/.test(error.message);if(!known)console.error('Request failed:',error.code||error.name);return send(res,known?400:503,{error:known?error.message:'Service temporarily unavailable'});}
  });
  server.on('close',()=>{clearInterval(cleanup);void store.close();});
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  createApp().then(server=>{server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('o1.exchange listening'));for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));}).catch(e=>{console.error('Startup failed:',e.code||e.name);process.exit(1);});
}
