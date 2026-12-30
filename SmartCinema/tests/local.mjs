import assert from 'node:assert/strict';
import {routes} from '../local.mjs';
import {database} from '../server/local-db.mjs';
import {Readable,Writable} from 'node:stream';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const folder=mkdtempSync(join(tmpdir(),'cinema-test-')),file=join(folder,'cinema.db');
let db=database(file),serve=routes(db),cookie='';
async function call(url,params,host='127.0.0.1:8000'){
 const req=Readable.from(params?[Buffer.from(JSON.stringify(params))]:[]);
 req.url=url;req.headers={cookie,host,origin:'http://127.0.0.1:8000','content-type':'application/json'};req.method=params?'POST':'GET';
 const chunks=[];const response=new Writable({write(b,_,done){chunks.push(b);done();}});
 response.setHeader=(name,val)=>{if(name==='Set-Cookie')cookie=val.split(';')[0];};response.writeHead=code=>{response.statusCode=code;};
 const finished=once(response,'finish');
 await serve(req,response);await finished;
 return [response.statusCode,Buffer.concat(chunks).toString()];
}
try{
 assert.match((await call('/'))[1],/Smart Cinema 3D/);
 assert.equal((await call('/lib/connection.mjs'))[0],200);
 assert.equal((await call('/api/session',null,'invalid.test'))[0],403);
 assert.equal((await call('/server/api.mjs'))[0],404);
 assert.equal((await call('/..%2Fserver%2Fapi.mjs'))[0],403);
 assert(JSON.parse((await call('/api/session'))[1]).offline);
 assert.equal((await call('/api/create',{title:'Rạp Thử'}))[0],201);
 db.storage.close();db=database(file);serve=routes(db);
 assert.equal(JSON.parse((await call('/api/session'))[1]).spaces[0].title,'Rạp Thử');
 cookie='';assert.equal(JSON.parse((await call('/api/session'))[1]).spaces.length,0);
 console.log('Local route adapter, assets, session isolation and persistent SQLite passed.');
}finally{db.storage.close();rmSync(folder,{recursive:true,force:true});}

