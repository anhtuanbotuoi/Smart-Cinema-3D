import {games as machines,cabinet,setMachine} from './arcade.mjs';
import * as C from './cinema.mjs';
import * as O from './operations.mjs';
import * as P from './policy.mjs';
import * as W from './workforce.mjs';
import {categories,ingredients,supplies,visual,product,products,capacity,basketText} from './menu.mjs';
const {money,fmtDay,titleRoom,dateKey,logAction}=C;
const {must}=P;
const showName=(d,s)=>s.time+' · '+C.filmBy(d,s.film).title+' · '+C.titleRoom(s.room);
const glassOptions={issue:'Cho mượn',return:'Nhận lại vào khu UV',broken:'Nhận kính hỏng',loss:'Ghi nhận mất',sell:'Phát kính một lần kèm vé'};
const kioskOptions={clean:'Hoàn tất khử khuẩn UV',buy:'Nhập kính tái sử dụng',addSingle:'Nhập kính một lần',retire:'Thanh lý kính hỏng'};
import {art} from './posters.mjs';
export function initData(d=C.newData()){
  for(let i=0;i<3;i++){
    const day=C.dateKey(i);
    if(!d.days.includes(day)){
      if(d.shows.some(s=>s.day===day))d.days.push(day);
      else C.seedDay(d,day,i===0);
    }
  }
  W.initRoster(d);d.prices??=P.policy(d);
  d.config??={};
  for(const r of C.rooms){const cfg=(d.config[r.id]??={});cfg.since??=Date.now();}
  for(const f of d.films){
    f.art=art[f.id];
    if(!f.format&&!d.orders.some(o=>!o.canceled&&o.snapshot.film===f.id)){
      f.format=({1009:'RealD 3D',1010:'IMAX 3D',1016:'RealD 3D',1025:'4DX 3D'})[f.id]||'2D';
      f.language=[1009,1016].includes(f.id)?'Lồng tiếng':P.languages[0];
    }
  }
  return d;
}

export function requestApproval(d,key,kind,reason){
 const o=C.orderFor(d,key);
 must((kind==='move'?O.canRequest(o):O.canRefund(o))&&!o.buyer&&!o.pending,'Phiếu không còn đủ điều kiện hoặc đang chờ xử lý.');
 must(['refund','move'].includes(kind)&&typeof reason==='string'&&reason.trim().length>=3&&reason.length<=160,'Hãy ghi yêu cầu từ 3 tới 160 ký tự.');
 o.pending={kind,reason:reason.trim(),at:Date.now()};
 delete o.decision;
 logAction(d,kind==='move'?'Yêu cầu đổi ghế':'Yêu cầu hoàn vé',key+' · '+reason.trim());
}
function finishRequest(d,key,kind,reason=''){
 const o=O.findReceipt(d,key);
 if(!o.pending)return;
 must(kind==='rejected'||o.pending.kind===kind,'Cần giải quyết đúng yêu cầu của khách.');
 o.decision={kind,reason,at:Date.now()};delete o.pending;
}
export function applyForm(v,command,{role,scope,staffId}){
 const {key='',kind:k,values:a,room,day,atDesk,filter=0}=command;
 const matchesRoom=s=>!filter||(filter<0?C.vipRoom(s.room)===(filter===-1):s.room===filter);
 let message='Đã lưu thay đổi.',person='';
    switch(k){
     case 'status':{
       let s=C.showBy(v,key);
       must(s&&!s.special&&Object.hasOwn(C.statusLabels,a.status),'Kiểm tra trạng thái hoặc mở khóa suất đặc biệt.');
       must(!C.sold(v,key).length||['published','soldout'].includes(a.status),'Suất có vé đang dùng, cần hoàn vé trước.');
       if(s.status==='cancelled'&&a.status!=='cancelled')s=C.setShow(v,s);
       s.status=a.status;s.paused=false;logAction(v,'Trạng thái suất',showName(v,s)+' · '+C.statusLabels[s.status]);break;
     }
     case 'copy':{
       const from=new Date(a.from+'T12:00+07:00'),days=1+(Date.parse(a.to)-Date.parse(a.from))/86400000;
       must(P.num(days,1,31),'Chọn khoảng từ 1 đến 31 ngày.');
       const source=v.shows.filter(s=>s.day===day&&matchesRoom(s)&&!C.salePause(v,s)&&!s.special);
       let n=0;
       for(let i=0;i<days;i++){
         const date=dateKey(i,from);if(date===day||!a['dow'+new Date(date+'T12:00Z').getUTCDay()])continue;
         for(const s of source){
           try{C.setShow(v,{film:s.film,day:date,price:s.price,room:s.room,time:s.time});n++;}
           catch(err){throw Error(fmtDay(date)+' · '+titleRoom(s.room)+' · '+err.message);}
         }
         if(!v.days.includes(date))v.days.push(date);
       }
       must(n,'Không có suất hoặc ngày phù hợp.');
       message='Đã sao chép '+n+' suất.';logAction(v,'Sao chép lịch',message);break;
     }
     case 'machine':{const [m,n]=key.split('/');setMachine(v,m,+n,+a.price,a.closed==='1');break;}
     case 'film':O.saveMovie(v,command.film,a);break;
     case 'pause':O.setPause(v,room,day,a.reason);break;
     case 'devices':O.configure(v,room,a);break;
     case 'plan':{
       const item=W.scheduleShift(v,{...a,id:key});message='Đã lưu ca cho '+W.nameOf(v,item.employee)+' tại '+W.postName(item.post)+'.';break;
     }
     case 'person':person=W.createStaff(v,a.name).id;break;
     case 'correct':W.correctTime(v,key,a);break;
     case 'punchOut':{
       must(a.handover.trim(),'Ghi nội dung bàn giao trước khi tan ca.');
       const s=W.punch(v,key,staffId,'out',atDesk?'desk':'');
       must(a.reconcile&&a.kit&&P.num(+a.cash,0,999999999)&&P.num(+a.pos,0,999999999),'Kiểm tra tiền và xác nhận bàn giao.');
       s.cash=+a.cash;s.pos=+a.pos;s.handover=a.handover.trim()+' · Tiền mặt '+money(s.cash)+' · POS/QR '+money(s.pos);logAction(v,'Bàn giao · '+s.employee,s.handover);
       message='Đã bàn giao và chấm công tan ca.';break;
     }
     case 'rates':{
       must(a.from<a.to,'Kiểm tra khung giờ vàng.');
       const p=P.policy(v);
       for(const k of Object.keys(p)){
         if(typeof p[k]==='number'){p[k]=Number(a[k]);must(P.num(p[k],0,['student','senior'].includes(k)?100:5000000),'Mức giá không hợp lệ.');}
         else p[k]=a[k].trim();
       }
       must(!p.holidays||p.holidays.split(/[,\s]+/).every(t=>/^\d{4}-\d\d-\d\d$/.test(t)&&!isNaN(Date.parse(t))),'Ngày lễ cần dùng định dạng YYYY-MM-DD.');
       O.changePrices(v,day,{base:+a.base,extra:+a.extra,vip:+a.vip,apply:a.apply});v.prices=p;break;
     }
     case 'decline':{ const o=C.orderFor(v,key);must(o.pending&&a.reason?.trim().length>=3,'Bạn cần ghi lý do từ chối.');finishRequest(v,key,'rejected',a.reason.trim());logAction(v,'Từ chối yêu cầu',key+' · '+a.reason);break;}
     case 'deal':O.saveVoucher(v,a);break;
     case 'transfer':{
       if(['loss','retire','addSingle','buy'].includes(a.action))must(['admin','branch'].includes(role),'Cần quản lý duyệt nhập, thanh lý hoặc ghi mất kính.');
       if(role==='clean')must(['clean','return','broken'].includes(a.action),'Chỉ được thu và vệ sinh kính.');
       if(key&&scope)must(C.showBy(v,key)?.room===scope,'Chỉ thao tác trên phòng được giao.');
       P.transferGlasses(v,a.action,+a.quantity,key);
       logAction(v,glassOptions[a.action]||kioskOptions[a.action],a.quantity+' kính'+(key?' · '+showName(v,C.showBy(v,key)):''));
       break;
     }
     case 'product':O.changeProduct(v,key,{price:+a.price,stock:+a.stock,threshold:+a.threshold,paused:!!a.paused});break;
     case 'raw':{
       v.materials={};
       for(const key of Object.keys(ingredients)){
          must(P.num(+a[key],0,999999),'Kiểm tra số lượng.');v.materials[key]=+a[key];
       }
       logAction(v,'Kiểm kê nguyên liệu',Object.values(v.materials).join(' · '));break;
     }
     case 'pack':{
       must(a.name.length<=80&&P.num(+a.cups,0,12)&&P.num(+a.qa,1,10)&&P.num(+a.qb,1,10)&&[a.a,a.b].every(x=>products(v).some(t=>t.id===x&&t.category!=='service'))&&a.name.trim()&&a.a!==a.b&&C.filmBy(v,+a.film)&&P.num(+a.price,1000,5000000),'Nhập tên, chọn phim và hai món khác nhau.');
       (v.bundles??=[]).push({name:a.name.trim(),price:+a.price,cups:+a.cups,id:crypto.randomUUID(),film:+a.film,items:{[a.a]:+a.qa,[a.b]:+a.qb},active:true});
       logAction(v,'Tạo combo',a.name+' · '+money(a.price));break;
     }
     case 'refund':O.refund(v,key,a.reason);finishRequest(v,key,'refund');message='Đã duyệt hoàn đơn '+key+'.';break;
     case 'moveSeats':O.moveSeats(v,key,C.orderFor(v,key).seats.map((_,i)=>a['seat'+i]));finishRequest(v,key,'move');message='Đã duyệt đổi ghế. Mã vé giữ nguyên.';break;
     default:throw Error('Biểu mẫu không hợp lệ.');
    }

 return {message,person};
}
