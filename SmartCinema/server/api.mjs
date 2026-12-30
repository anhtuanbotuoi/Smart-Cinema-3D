import {openPickups} from '../web/lib/pickups.mjs';
import {handles} from '../web/lib/sales.mjs';
import {initData} from '../web/lib/transactions.mjs';
import {dateKey,logAction,seedDay} from '../web/lib/cinema.mjs';
import {apply,permitted,validDay,access} from './commands.mjs';
import {summarize,workbook} from '../web/lib/reporting.mjs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(v,status=200)=>Response.json(v,{headers,status});
const uuid=()=>crypto.randomUUID();
const newAlias=()=>'TV-'+uuid().replaceAll('-','').slice(0,12).toUpperCase();
const validId=t=>typeof t==='string'&&/^[0-9a-f-]{36}$/.test(t);
function need(ok,msg,status=422){if(!ok)throw Object.assign(Error(msg),{status});}
const conflict='Một máy khác vừa cập nhật rạp. Hãy kiểm tra dữ liệu mới và xác nhận lại.';
const bytes=s=>new TextEncoder().encode(s).byteLength;
const csv=rows=>'\uFEFF'+rows.map(r=>r.map(s=>'"'+String(s??'').replace(/^\s*[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
const download=(raw,mime,file)=>new Response(raw,{headers:{...headers,'Content-Type':mime,'Content-Disposition':'attachment; filename="'+file+'"'}});
const manager=m=>m.role==='admin'||m.role==='branch';
function view(d,m){
 const ctx=access(d,m),shared=manager(m),x=structuredClone(d);
 x.wallet=x.wallets?.[m.alias]??100000;delete x.wallets;
 if(m.role!=='admin')x.activity=[];
 if(!shared){
   // Counter staff need the items on their floor, not the ticket or guest details.
   if(ctx.role==='sales'&&ctx.shift?.post)x.prepQueue=openPickups(d,ctx.shift.post);
   x.games=x.games?.filter(g=>g.customer===m.alias);
   x.staff=x.staff.filter(s=>s.id===m.staff);
   x.shifts=x.shifts.filter(s=>s.employee===m.staff);
   x.orders=x.orders.map(o=>{
     if(o.customer===m.alias||ctx.role==='gate'&&(!ctx.scope||ctx.scope===o.snapshot.room)||o.cashier===m.staff&&!!m.staff||o.services?.some(t=>handles(ctx.shift?.post,t)))return o;
     const {show,seats,checked,canceled,snapshot:{room,day,time,film}}=o;
     return {show,seats,checked,canceled,snapshot:{room,day,time,film},demo:true,code:'',amount:0};
   });
   x.snackOrders=x.snackOrders?.filter(o=>o.customer===m.alias||!!m.staff&&o.cashier===m.staff||o.services?.some(t=>handles(ctx.shift?.post,t)));
   for(const f of x.films)for(const k of ['share','distributor','from','until'])delete f[k];
   x.points={[m.alias]:x.points?.[m.alias]||0};
 }
 for(const o of [...x.orders,...x.snackOrders||[]]){
   if(o.customer&&o.customer!==m.alias&&!o.buyer)o.buyer='Khách thành viên';
   if(!shared&&o.customer!==m.alias){
     delete o.pricing;delete o.pending;delete o.decision;delete o.customer;delete o.request;
     if(o.snapshot){delete o.snapshot.share;delete o.snapshot.distributor;}
   }
 }
 return {state:x,me:{alias:m.alias,role:m.role,staff:m.staff,scope:ctx.scope,access:ctx.role}};
}
// Only the application actor alias enters the append-only journal. Ignore ordering
// changes in sorted arrays, and record the actual changed fields for each ID.
function delta(old,next){
 const changes=[];
 const entity=a=>a?.code||a?.id||a?.employee;
 function diff(a,b,path){
   if(a===b)return;
   if(a&&b&&typeof a==='object'&&typeof b==='object'){
     if(Array.isArray(a)&&Array.isArray(b)&&[...a,...b].every(entity)){
       a=Object.fromEntries(a.map(x=>[entity(x),x]));b=Object.fromEntries(b.map(x=>[entity(x),x]));
     }
     for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],path+'.'+k);
   }else changes.push([path,a??null,b??null]);
 }
 for(const k of new Set([...Object.keys(old),...Object.keys(next)]))if(!['activity','version'].includes(k))diff(old[k],next[k],k);
 return changes;
}
function responseState(d,m,result){
 return json({...view(d,m),result});
}
const names={move:'Di chuyển suất',lock:'Khóa / mở ghế',show:'Lưu suất chiếu',auto:'Xếp lịch tự động',deleteShow:'Xóa suất',saveGrid:'Sơ đồ ghế',disable:'Trạng thái voucher',packEnabled:'Trạng thái combo',rate:'Đánh giá phim',serviceStep:'Xử lý dịch vụ',counter:'Thu tiền tại quầy',vip:'Giá VIP'};
async function run(r,db,uid){
 const url=new URL(r.url),path=url.pathname.replace(/\/$/,''),q=url.searchParams;
 if(!uid)return path==='/api/session'?json({signedIn:false,spaces:[]}):json({error:'Đăng nhập để dùng rạp chung.'},401);
 const sql=(s,...a)=>a.length?db.prepare(s).bind(...a):db.prepare(s);
 const one=(s,...a)=>sql(s,...a).first();
 const rows=async(s,...a)=>(await sql(s,...a).all()).results;
 if(path==='/api/session')return json({signedIn:true,spaces:await rows('SELECT c.id,c.title,m.role,m.alias,m.staff FROM members m JOIN cinemas c ON c.id=m.cinema WHERE m.uid=? AND m.active=1 ORDER BY c.updated DESC',uid)});
 const post=r.method==='POST';
 let body={};
 if(post){
   permitted(!r.headers.get('sec-fetch-site')||['same-origin','none'].includes(r.headers.get('sec-fetch-site')));
   need(r.headers.get('content-type')?.split(';')[0]==='application/json','Yêu cầu JSON.',415);
   need(Number(r.headers.get('content-length')||0)<310000,'Dữ liệu quá lớn.',413);
   const raw=await r.text();need(bytes(raw)<310000,'Dữ liệu quá lớn.',413);
   try{body=JSON.parse(raw);}catch{need(false,'JSON không hợp lệ.',400);}
   need(body&&Object.getPrototypeOf(body)===Object.prototype,'Kiểm tra nội dung.',400);
 }
 const now=Date.now(),at=new Date(now).toISOString();
 if(post&&path==='/api/create'){
   const id=uuid(),title=String(body.title||'').trim(),alias=newAlias();
   need(title.length>=2&&title.length<=56,'Nhập tên rạp từ 2 tới 56 ký tự.');
   need(!await one('SELECT 1 FROM cinemas WHERE owner=?',uid),'Bạn đã tạo rạp chung.',409);
   const d=initData();d.orders=[];d.activity=[];
   logAction(d,'Tạo rạp',title);d.activity[0].actor=alias;
   await db.batch([
     sql('INSERT INTO cinemas(id,title,owner,data,updated) VALUES(?,?,?,?,?)',id,title,uid,JSON.stringify(d),at),
     sql("INSERT INTO members(cinema,uid,alias,role) VALUES(?,?,?,'admin')",id,uid,alias),
     sql("INSERT INTO journal VALUES(?,0,?,?,'admin','Tạo rạp',?,?)",id,uuid(),alias,JSON.stringify([['title',null,title]]),at)
   ]);
   return json({id},201);
 }
 const joining=post&&path==='/api/join';
 let inv;
 if(joining){
   need(validId(body.token),'Kiểm tra mã mời.');
   inv=await one('SELECT cinema,role,staff FROM invitations WHERE token=? AND used IS NULL AND expires>?',body.token,now);
   need(inv,'Mã mời đã dùng hoặc đã hết hạn.',410);
 }
 const id=inv?.cinema||(post?body.space:q.get('space'));
 need(validId(id),'Mã rạp không hợp lệ.',400);
 const m=await one('SELECT alias,role,staff FROM members WHERE cinema=? AND uid=? AND active=1',id,uid);
 if(joining)need(!m,'Tài khoản đang là thành viên của rạp.',409);
 else permitted(m,'Bạn chưa tham gia rạp hoặc đã bị thu hồi quyền.');
 if(path==='/api/team'){
   permitted(m.role==='admin');
   return json({members:await rows('SELECT alias,role,staff FROM members WHERE cinema=? AND active=1',id),
      pending:await rows('SELECT role,staff,expires FROM invitations WHERE cinema=? AND used IS NULL AND expires>?',id,now)});
 }
 if(path==='/api/audit'){
   permitted(m.role==='admin');
   const before=Number(q.get('before')||2147483647);need(Number.isSafeInteger(before),'Số trang không hợp lệ.');
   const logs=await rows('SELECT seq,actor,role,action,detail,at FROM journal WHERE cinema=? AND seq<? ORDER BY seq DESC LIMIT 50',id,before);
   return json({logs:logs.map(x=>({...x,detail:JSON.parse(x.detail)}))});
 }
 if(path==='/api/poster'){
   const asset=q.get('asset');need(validId(asset),'Mã ảnh không hợp lệ.');
   const row=await one('SELECT picture FROM posters WHERE cinema=? AND asset=?',id,asset);
   need(row,'Không tìm thấy ảnh.',404);
   return new Response(Uint8Array.from(atob(row.picture.split(',')[1]),c=>c.charCodeAt(0)),{headers:{...headers,'Content-Type':'image/jpeg'}});
 }
 if(!post&&path==='/api/state'&&q.has('since')){
   const meta=await one('SELECT version FROM cinemas WHERE id=?',id);
   if(String(meta.version)===q.get('since')&&q.get('today')===dateKey())return json({unchanged:true});
 }
 const row=joining?
    await one('SELECT data,version FROM cinemas WHERE id=? AND EXISTS (SELECT 1 FROM invitations WHERE cinema=? AND token=? AND used IS NULL AND expires>?)',id,id,body.token,now):
    await one('SELECT data,version FROM cinemas WHERE id=? AND EXISTS (SELECT 1 FROM members WHERE cinema=? AND uid=? AND alias=? AND active=1)',id,id,uid,m.alias);
 permitted(row,'Lời mời hoặc quyền truy cập không còn hiệu lực.');
 const d=JSON.parse(row.data),prev=d.activity[0];
 if(!post&&path==='/api/state')return responseState(d,m);
 if(!post&&path==='/api/report'){
   permitted(manager(m));
   const day=q.get('day')||dateKey(),range=q.get('range')||'day',fmt=q.get('format')||'csv';
   need(validDay(day)&&['day','month','year'].includes(range),'Kỳ báo cáo không hợp lệ.');
   const report=summarize(d,day,range,false),name='SmartCinema-'+report.prefix;
   if(fmt==='xlsx')return download(workbook(report.tables),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',name+'.xlsx');
   if(fmt==='pdf'){
     const {pdf}=await import('./pdf.mjs');
     return download(await pdf(report),'application/pdf',name+'.pdf');
   }
   need(fmt==='csv','Kiểu tệp không hợp lệ.');
   return download(csv(Object.entries(report.tables).flatMap(([name,rows])=>[[name],...rows,[]])),'text/csv;charset=utf-8',name+'.csv');
 }
 need(post&&['/api/command','/api/invite','/api/revoke','/api/join','/api/refresh'].includes(path),'Không tìm thấy đường dẫn.',404);
 const req=body.req,stamp=uuid();
 need(validId(req),'Cần mã thao tác hợp lệ.');
 need(joining||row.version===body.version,conflict,409);
 const subject=m||{...inv,alias:newAlias()},actor=subject.alias,role=access(d,subject).role;
 const guard='EXISTS (SELECT 1 FROM cinemas WHERE id=? AND change_id=?)';
 const extras=[],audit=[];
 const after=(s,...args)=>extras.push(sql(s+' AND '+guard,...args,id,stamp));
 let result,kind;
 if(joining){
   if(inv.staff)need(!await one('SELECT 1 FROM members WHERE cinema=? AND staff=? AND active=1',id,inv.staff),'Nhân viên đã được liên kết.',409);
   after('UPDATE invitations SET used=? WHERE token=? AND used IS NULL',actor,body.token);
   extras.push(sql(`INSERT INTO members(cinema,uid,alias,role,staff)
    SELECT ?,?,?,?,? WHERE ${guard} ON CONFLICT(cinema,uid) DO UPDATE SET alias=excluded.alias,role=excluded.role,staff=excluded.staff,active=1`,id,uid,actor,inv.role,inv.staff,id,stamp));
   audit.push(['members.'+actor,null,[inv.role,inv.staff]]);
   logAction(d,'Tham gia rạp',actor);result={id};
 }else if(path==='/api/invite'){
   permitted(m.role==='admin');
   const role=body.role,staff=role==='staff'?body.staff:null;
   need(['branch','staff','guest'].includes(role)&&(!staff&&role!=='staff'||d.staff.some(p=>p.id===staff)),'Chọn vai trò và nhân viên.');
   if(staff)need(!await one('SELECT 1 FROM members WHERE cinema=? AND staff=? AND active=1',id,staff),'Nhân viên đã được liên kết.');
   const expires=now+15*60*1000,token=uuid();
   if(staff)after('UPDATE invitations SET expires=0 WHERE cinema=? AND staff=? AND used IS NULL',id,staff);
   extras.push(sql('INSERT INTO invitations(token,cinema,role,staff,expires) SELECT ?,?,?,?,? WHERE '+guard,token,id,role,staff,expires,id,stamp));
   audit.push(['invitations',null,{role,staff,expires}]);
   logAction(d,'Tạo mã mời',staff||role);result={token,expires};
 }else if(path==='/api/revoke'){
   permitted(m.role==='admin'&&typeof body.alias==='string'&&body.alias!==actor);
   const member=await one('SELECT role,staff FROM members WHERE cinema=? AND alias=? AND active=1',id,body.alias);
   need(member&&member.role!=='admin','Thành viên không hợp lệ.');
   after('UPDATE members SET active=0 WHERE cinema=? AND alias=?',id,body.alias);
   audit.push(['members.'+body.alias,member,null]);logAction(d,'Thu hồi quyền',body.alias);
 }else if(path==='/api/refresh'){
   let count=0;
   for(let i=0;i<3;i++)if(!d.days.includes(dateKey(i))){seedDay(d,dateKey(i));count++;}
   if(!count)return responseState(d,m);
   logAction(d,'Mở lịch ngày mới',dateKey());
 }else{
   const c=body.command;need(c&&typeof c.kind==='string','Thiếu thao tác.');
   kind=c.kind;
   try{result=apply(d,c,m);}
   catch(e){if(e.status)throw e;need(false,e instanceof TypeError||e instanceof RangeError?'Kiểm tra trường dữ liệu.':e.message);}
   if(kind==='film'){
     for(const f of d.films)if(f.poster?.startsWith('data:image/jpeg;')){
       const asset=uuid();
       extras.push(sql('INSERT INTO posters SELECT ?,?,? WHERE '+guard,id,asset,f.poster,id,stamp));
       f.poster='/api/poster?space='+id+'&asset='+asset;
     }
   }
 }
 if(d.activity[0]===prev)logAction(d,names[kind]||'Cập nhật rạp',String(body.command?.key||kind||''));
 const diff=[...audit,...delta(JSON.parse(row.data),d)];
 const detail=JSON.stringify(diff);
 need(bytes(detail)<1700000,'Thay đổi quá lớn. Hãy chia nhỏ theo ngày.');
 for(const e of d.activity){
   if(e===prev)break;
   e.actor=actor+(subject.staff?' · '+subject.staff:'');
   e.diff=diff.slice(0,8).map(([p,a,b])=>[p,...[a,b].map(v=>(v==null?'—':typeof v==='object'?JSON.stringify(v):String(v)).slice(0,90))]);
 }
 d.activity.length=Math.min(d.activity.length,50);d.version=row.version+1;
 const raw=JSON.stringify(d);need(bytes(raw)<1720000,'Rạp mô phỏng đã đầy bộ nhớ. Vui lòng xuất dữ liệu và liên hệ quản trị.',413);
 const batch=[
   sql('UPDATE cinemas SET version=version+1,data=?,change_id=?,updated=? WHERE id=? AND version=?',raw,stamp,at,id,row.version),
   ...extras,
   sql('INSERT INTO journal SELECT ?,?,?,?,?,?,?,? WHERE '+guard,id,d.version,req,actor,role,d.activity[0].action,detail,at,id,stamp)
 ];
 const receipts=await db.batch(batch);
 need(receipts[0].meta.changes===1,conflict,409);
 return joining?json({id}):responseState(d,m,result);
}
export const handle=(r,db)=>dispatch(r,db,r.headers.get('oai-authenticated-user-id'));
export async function dispatch(r,db,uid){
 try{return await run(r,db,uid);}
 catch(e){
   if(e.status)return json({error:e.message},e.status);
   if(/UNIQUE constraint failed/i.test(e.message))return json({error:'Thao tác trùng hoặc đã có người xử lý.'},409);
   console.error('cinema-api',e.name);
   return json({error:'Không thể cập nhật rạp. Hãy tải lại dữ liệu.'},500);
 }
}
