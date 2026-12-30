// Loopback-only class demo. Never import from a deployed route or bind to a LAN.
import {createServer} from 'node:http';
import {mkdirSync,createReadStream,statSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
import {database} from './server/local-db.mjs';
import {dispatch} from './server/api.mjs';

const root=fileURLToPath(new URL('web/',import.meta.url));
const local=fileURLToPath(new URL('.local-data/',import.meta.url));
const address='127.0.0.1:8000',origin='http://'+address;
const types={css:'text/css',html:'text/html',mjs:'text/javascript',js:'text/javascript',json:'application/json',woff:'font/woff',jpg:'image/jpeg',svg:'image/svg+xml',png:'image/png',webp:'image/webp',glb:'model/gltf-binary',zip:'application/zip',txt:'text/plain',py:'text/plain'};
export function routes(db){
 return async function localRoute(req,res){
  const fail=(code=400)=>{res.writeHead(code);res.end();};
  try{
   if(req.headers.host!==address||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'&&req.method!=='GET')return fail(403);
   if(!['GET','HEAD','POST'].includes(req.method))return fail(405);
   const url=new URL(req.url,origin);
   if(url.origin!==origin)return fail(403);
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('X-Frame-Options','DENY');
   if(url.pathname.startsWith('/api/')){
    let token=req.headers.cookie?.match(/(?:^|;\s*)CinemaDemo=([a-f0-9-]{36})(?:;|$)/)?.[1];
    if(!token){token=crypto.randomUUID();res.setHeader('Set-Cookie','CinemaDemo='+token+'; HttpOnly; SameSite=Strict; Max-Age=31536000; Path=/');}
    let size=0;const parts=[];
    if(req.method==='POST'){
      if(req.headers.origin!==origin)return fail(403);
      for await(const buf of req){size+=buf.length;if(size>=310000)return fail(413);parts.push(buf);}
    }
    const input=new Request(url,{method:req.method,headers:{'content-type':req.headers['content-type']||''},body:req.method==='POST'?Buffer.concat(parts):undefined});
    const answer=await dispatch(input,db,'offline:'+token);
    res.writeHead(answer.status,Object.fromEntries(answer.headers));
    if(url.pathname==='/api/session'&&answer.ok)res.end(JSON.stringify({...await answer.json(),offline:true}));
    else res.end(Buffer.from(await answer.arrayBuffer()));
    return;
   }
   const path=resolve(root,decodeURIComponent(url.pathname.slice(1))||'index.html');
   if(!path.startsWith(root)||path.slice(root.length-1).includes(sep+'.')||path.includes('\0')||req.method==='POST')return fail(403);
   const target=path;
   if(!existsSync(target)||!statSync(target).isFile())return fail(404);
   const suffix=extname(target).slice(1);
   res.writeHead(200,{'Content-Type':types[suffix]||'application/octet-stream','Content-Length':statSync(target).size});
   if(req.method==='HEAD')return res.end();
   createReadStream(target).on('error',()=>res.destroy()).pipe(res);
  }catch(err){
   if(!res.headersSent)fail(400);else res.destroy();
  }
 };
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 mkdirSync(local,{recursive:true});
 const db=database(resolve(local,'cinema.sqlite'));
 const server=createServer(routes(db));
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Cổng 8000 đang có ứng dụng khác dùng. Hãy đóng ứng dụng đó hoặc dùng cửa sổ Smart Cinema đang mở.':e.message);process.exitCode=1;});
 server.listen(8000,'127.0.0.1',()=>console.log('Smart Cinema 3D   '+origin+'/   |   Ctrl+C để tắt.'));
}
