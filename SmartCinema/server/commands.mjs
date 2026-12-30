import {updatePickup,counterNumber} from '../web/lib/pickups.mjs';
import {saleContext,handles} from '../web/lib/sales.mjs';
import * as C from '../web/lib/cinema.mjs';
import * as W from '../web/lib/workforce.mjs';
import * as O from '../web/lib/operations.mjs';
import * as P from '../web/lib/policy.mjs';
import * as A from '../web/lib/arcade.mjs';
import {applyForm,requestApproval} from '../web/lib/transactions.mjs';

const {must}=P;
export function permitted(ok,msg='Tài khoản không có quyền thực hiện thao tác này.'){
 if(!ok)throw Object.assign(Error(msg),{status:403});
}
export const validDay=t=>typeof t==='string'&&/^\d{4}-\d\d-\d\d$/.test(t)&&!isNaN(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t;
export function access(d,m){
 const duty=m.staff&&W.onDuty(d,m.staff);
 const post=duty?.day===C.dateKey()&&Date.now()<Date.parse(duty.day+'T'+duty.end+':00+07:00')?duty:null;
 return {role:m.role==='staff'?(post?P.accessFor(post.role):'idle'):m.role,scope:+post?.post||0,staffId:m.staff,shift:post};
}
const sections={
 schedule:'status copy pause show auto deleteShow move lock special pauseShow saveGrid',
 halls:'devices light togglePower',team:'plan person removeShift',movies:'film confirmDelete',
 prices:'rates vip',deals:'deal disable',games:'machine',optics:'transfer',
 stock:'product raw pack packEnabled',ledger:'refund moveSeats decline'
};
const byKind=new Map(Object.entries(sections).flatMap(([k,s])=>s.split(' ').map(t=>[t,k])));
const forms='status copy machine film pause devices plan person correct punchOut rates deal transfer product raw pack refund moveSeats decline'.split(' ');
function checkStrings(a){
 must(a&&Object.getPrototypeOf(a)===Object.prototype&&Object.entries(a).every(([k,x])=>
   k.length<60&&typeof x==='string'&&x.length<=(k==='uploaded'?250000:1100)),'Dữ liệu biểu mẫu không hợp lệ.');
}
export function apply(d,c,m){
 const ctx=access(d,m),{role,scope,staffId,shift}=ctx;
 const {kind:k,key='',values:a={},room:r,day=C.dateKey()}=c;
 must(typeof k==='string'&&typeof key==='string'&&key.length<100&&validDay(day),'Thao tác, khóa hoặc ngày không hợp lệ.');
 if(byKind.has(k))permitted(P.can(role,byKind.get(k)));
 if(k==='correct')permitted(role==='admin');
 if(k==='punchIn'||k==='punchOut')permitted(m.role==='staff'&&staffId&&c.atDesk===true,'Hãy tới bàn điều hành bằng đúng tài khoản nhân viên.');
 if(['devices','light','togglePower','saveGrid','pause'].includes(k)){
   must(P.num(r,1,C.rooms.length),'Phòng không hợp lệ.');permitted(!scope||r===scope,'Chỉ được thao tác tại phòng trực.');
 }
 if(forms.includes(k)){
   checkStrings(a);
   if(k==='transfer'&&['buy','addSingle','retire','loss'].includes(a.action))permitted(['admin','branch'].includes(role));
   if(k==='transfer'&&role==='clean')permitted(['return','broken','clean'].includes(a.action));
   if(k==='transfer'&&key&&scope)permitted(C.showBy(d,key)?.room===scope);
   if(k==='copy')must(validDay(a.from)&&validDay(a.to),'Chọn ngày hợp lệ.');
   if(k==='rates')must([a.from,a.to].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),'Khung giờ không hợp lệ.');
   if(k==='devices')must(!a.service||validDay(a.service),'Ngày bảo trì không hợp lệ.');
   if(k==='deal')must(!a.until||validDay(a.until),'Ngày hết hạn không hợp lệ.');
   if(k==='film')must(!c.film||Number.isInteger(c.film),'Mã phim không hợp lệ.');
   return applyForm(d,{...c,day},ctx);
 }
 const own=id=>{const o=C.orderFor(d,id);permitted(o.customer===m.alias&&!o.buyer);return o;};
 const sale=saleContext(d,c);
 const sell=o=>{
   sale.stamp(o);
   if(m.role==='staff'){o.cashier=staffId;o.shift=shift.id;o.buyer||='Khách tại quầy';}
   else o.customer=m.alias;
   if(!o.snapshot)C.logAction(d,'Bán tại quầy',o.code+' · '+C.money(o.amount));
   return o;
 };
 const guest=()=>permitted(m.role!=='staff');
 switch(k){
   case 'show':{
    checkStrings(a);
    const s=C.setShow(d,{id:key||undefined,film:+a.film,day:a.day,time:a.time,room:+a.room,price:+a.price});
    if(!d.days.includes(s.day))d.days.push(s.day);return s;
   }
   case 'auto':if(!d.days.includes(day))d.days.push(day);return C.fillDay(d,day);
   case 'deleteShow':return C.removeShow(d,key);
   case 'move':{const s=C.showBy(d,key);must(s&&s.day===day,'Suất vừa thay đổi.');return C.setShow(d,{...s,room:r,time:c.time,auto:false});}
   case 'pauseShow':return O.switchShow(d,key);
   case 'special':{const s=C.showBy(d,key);must(s,'Không tìm thấy suất.');s.special=!s.special;C.logAction(d,s.special?'Khóa suất đặc biệt':'Mở khóa suất',key);return;}
   case 'lock':must(Array.isArray(c.seats)&&typeof c.lock==='boolean','Kiểm tra ghế.');return C.blockSeats(d,key,c.seats,c.lock);
   case 'saveGrid':must(c.version===d.version,'Sơ đồ đã thay đổi. Mở lại phòng.');return P.setMatrix(d,r,c.matrix,c.faults,C.dateKey(),c.minutes);
   case 'light':return O.setDevices(d,r,{light:key});
   case 'togglePower':return O.setDevices(d,r,{power:!O.devices(d,r).power});
   case 'confirmDelete':return O.deleteMovie(d,+key);
   case 'removeShift':return W.removeShift(d,key);
   case 'punchIn':W.punch(d,key,staffId,'in','desk');return;
   case 'vip':return C.setVipFee(d,+key);
   case 'disable':{const v=d.vouchers.find(t=>t.code===key);v.disabled=!v.disabled;return;}
   case 'packEnabled':{const b=d.bundles.find(t=>t.id===key);b.active=!b.active;return;}
   case 'pickup':{
     if(c.mode==='collect')guest();
     else permitted(m.role==='staff'&&role==='sales'&&handles(shift?.post,c),'Hãy trực đúng quầy bắp nước.');
     const p=updatePickup(d,c,{customer:m.alias,post:shift?.post});
     C.logAction(d,c.mode==='prepare'?'Chuẩn bị xong':c.mode==='handOver'?'Giao món':'Nhận món','Số '+counterNumber(p.no)+' · Tầng '+p.level);
     return p;
   }
   case 'serviceStep':{
     const task=[...d.orders,...d.snackOrders||[]].find(o=>o.code===key)?.services?.find(t=>t.id===c.id);
     permitted(handles(shift?.post,task)||P.can(role,'ledger'));C.serviceStep(d,key,c.id,c.step);return;
   }
   case 'check':{
     const o=C.orderFor(d,key);
     if(m.role==='guest'||c.self)own(key);
     else permitted(P.can(role,'scan')&&(!scope||o.snapshot.room===scope));
     if(staffId)o.scannedByStaff=true;
     return C.checkIn(d,key);
   }
   case 'request':guest();own(key);return requestApproval(d,key,a.kind,a.reason);
   case 'rate':guest();own(key);C.review(d,key,c.score);return;
   case 'buy':{
     guest();const s=C.showBy(d,key);
     must(s&&[s.film,s.room,s.day,s.time].join('|')===c.signature,'Suất đã thay đổi.');
     must(Array.isArray(c.seats)&&Number.isInteger(a.expected),'Kiểm tra số ghế và giá.');
     const member=a.member?.trim().toUpperCase()||'';
     if(member)permitted(member===m.alias,'Dùng mã tích điểm trên tài khoản của bạn.');
     const {price,extra,client,coupon,redeem,expected}=a;
     return sell(C.purchase(d,key,c.seats,{price,extra,client,coupon,member,redeem,expected}));
   }
   case 'counter':{
     const {show,places,bag={},link='',method='qr',request,extraFee,expected,quotedFood}=a;
     must(!request||typeof request==='string'&&request.length<=64,'Mã đơn không hợp lệ.');
     must(['cash','qr','free'].includes(method)&&(!show||Array.isArray(places)),'Kiểm tra phương thức thanh toán.');
     if(link)own(link);
     if(m.role==='staff')permitted(role==='sales'&&shift?.post===sale.post&&!link,'Vui lòng vào đúng ca và quầy bán.');
     const buyer=staffId?String(a.buyer||'Khách').slice(0,48).replace(/[<>&"]/g,''):'';
     const o=C.counterSale(d,{show,places,bag,link,buyer,method,request,extraFee,expected,quotedFood});
     must(method!=='free'||!o.amount,'Đơn hàng này cần thanh toán.');
     return sell(o);
   }
   case 'bundle':guest();return sell(O.orderPack(d,key));
   case 'add':case 'pay':case 'settle':{
     guest();
     const rows=d.games||[];
     d.games=rows.filter(g=>g.customer===m.alias);
     const wallets=(d.wallets??={});
     d.wallet=wallets[m.alias]??100000;
     if(k==='pay'){
       must(/^GC-[0-9A-F-]{10}$/.test(key)&&!rows.some(g=>g.code===key),'Mã lượt đã dùng hoặc không hợp lệ.');
       A.pay(d,c.machine,c.level,c.amount,key).customer=m.alias;
     }else if(k==='settle')A.settle(d,key,c.hit);
     else A.addCredit(d,c.amount);
     wallets[m.alias]=d.wallet;delete d.wallet;
     d.games=d.games.concat(rows.filter(g=>g.customer!==m.alias)).sort((a,b)=>b.at-a.at);
     return;
   }
   default:throw Error('Thao tác không hỗ trợ.');
 }
}
