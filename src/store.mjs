import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import pg from 'pg';
import { links } from './defaults.mjs';
const schema = `CREATE TABLE IF NOT EXISTS o1_links (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, url TEXT NOT NULL,
 category TEXT NOT NULL, position INTEGER NOT NULL, enabled INTEGER NOT NULL, clicks INTEGER NOT NULL DEFAULT 0
);`;
const seed = 'INSERT INTO o1_links (id,name,description,url,category,position,enabled) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING';
const values = l => [l.id,l.name,l.description,l.url,l.category,l.position,l.enabled?1:0];
const normalize = r => ({...r,enabled:Boolean(r.enabled),clicks:Number(r.clicks)});
export async function makeStore({ databaseUrl=process.env.DATABASE_URL, file=process.env.SQLITE_PATH||'data/o1.sqlite' }={}) {
  let db, pool;
  const isPostgres=!!databaseUrl;
  if(isPostgres) {
    pool=new pg.Pool({connectionString:databaseUrl,max:4,connectionTimeoutMillis:10000,idleTimeoutMillis:30000});
    pool.on('error',()=>console.error('Database pool connection interrupted'));
  } else {
    if(file!==':memory:') mkdirSync(dirname(file),{recursive:true});
    db=new DatabaseSync(file);
    db.exec('PRAGMA journal_mode=WAL;');
  }
  const sql=(q)=>{let i=0;return q.replace(/\?/g,()=>'$'+(++i));};
  async function all(q,a=[]){return isPostgres?(await pool.query(sql(q),a)).rows:db.prepare(q).all(...a);}
  async function run(q,a=[]){return isPostgres?pool.query(sql(q),a):db.prepare(q).run(...a);}
  // Seed is idempotent and existing edited/disabled links are preserved.
  if(isPostgres) await pool.query(schema); else db.exec(schema);
  for (const l of links) await run(seed,values(l));
  return {
    backend:isPostgres?'postgresql':'sqlite',
    async health(){await all('SELECT 1 AS ok');},
    async list(includeDisabled=false){return (await all('SELECT * FROM o1_links'+(includeDisabled?'':' WHERE enabled=1')+' ORDER BY position,id')).map(normalize);},
    async get(id){const [r]=await all('SELECT * FROM o1_links WHERE id=? AND enabled=1',[id]); return r?normalize(r):null;},
    async click(id){const [r]=await all('UPDATE o1_links SET clicks=clicks+1 WHERE id=? AND enabled=1 RETURNING url',[id]);return r?.url||null;},
    async save(l){await run('INSERT INTO o1_links (id,name,description,url,category,position,enabled) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,description=excluded.description,url=excluded.url,category=excluded.category,position=excluded.position,enabled=excluded.enabled',values(l));},
    async close(){if(pool)await pool.end(); else db.close();}
  };
}
