// A local SQLite implementation of the same atomic batch contract used by the Site.
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
const migrations=new URL('../drizzle/',import.meta.url);
export function database(file=':memory:'){
 const storage=new DatabaseSync(file);
 storage.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY)');
 for(const script of readdirSync(migrations).filter(s=>s.endsWith('.sql')).sort()){
   if(storage.prepare('SELECT 1 FROM local_migrations WHERE name=?').get(script))continue;
   storage.exec('BEGIN IMMEDIATE');
   try{
     storage.exec(readFileSync(new URL(script,migrations),'utf8'));
     storage.prepare('INSERT INTO local_migrations VALUES(?)').run(script);
     storage.exec('COMMIT');
   }catch(e){storage.exec('ROLLBACK');throw e;}
 }
 class Statement{
   constructor(query){this.st=storage.prepare(query);this.values=[];}
   bind(...args){this.values=args;return this;}
   async first(){return this.st.get(...this.values);}
   async all(){return {results:this.st.all(...this.values)};}
 }
 return {storage,prepare:s=>new Statement(s),async batch(stmts){
   storage.exec('BEGIN IMMEDIATE');
   try{
     const result=stmts.map(({st,values})=>({meta:{changes:st.run(...values).changes}}));
     storage.exec('COMMIT');return result;
   }catch(e){storage.exec('ROLLBACK');throw e;}
 }};
}

