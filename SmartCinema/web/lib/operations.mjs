import * as P from './policy.mjs';
import {auditoriumChairs} from './seating.mjs';
import * as C from './cinema.mjs';
import {roomLight} from './layout.mjs';
import {product,returnStock} from './menu.mjs';
import {shiftsOn,inProgress} from './workforce.mjs';
function check(ok,msg){if(!ok)throw Error(msg);}
function between(n,low,high){return Number.isInteger(n)&&n>=low&&n<=high;}
export const lights={default:'Nguyên bản',ocean:'Xanh biển',rose:'Hồng',amber:'Hổ phách',mint:'Xanh ngọc',dim:'Ánh sáng dịu'};
const swatches={ocean:'#59b5ff',rose:'#ff618f',amber:'#ffc368',mint:'#57f6c7',dim:'#656985'};
export function devices(d,room){
 const state=d.devices?.[room],light=state?.light||'default';
 return {power:state?.power!==false,light,color:swatches[light]||roomLight(room)};
}
export function setDevices(d,room,changes){
 check(C.rooms[room-1]&&Number.isInteger(room),'Phòng chiếu không hợp lệ.');
 const {power,light}={...devices(d,room),...changes};
 check(typeof power==='boolean'&&Object.hasOwn(lights,light),'Kiểm tra thiết lập phòng.');
 const cfg=((d.config??={})[room]??={});
 cfg.hours=P.lampHours(d,room);cfg.since=Date.now();
 (d.devices??={})[room]={power,light};
 C.logAction(d,'Thiết bị',C.titleRoom(room)+' · Máy chiếu '+(power?'bật':'tắt')+' · Đèn '+lights[light].toLowerCase());
}
export const reasons=['Vệ sinh phòng','Bảo trì thiết bị','Kiểm tra ghế','Sự kiện riêng'];
export function setPause(d,room,day,reason){
 check(C.rooms[room-1]&&Number.isInteger(room)&&(!reason||reasons.includes(reason)),'Chọn phòng và lý do hợp lệ.');
 const block=((d.roomPauses??={})[day]??={});
 if(reason)block[room]=reason;else delete block[room];
 C.logAction(d,reason?'Dừng bán theo phòng':'Mở lại phòng',[C.titleRoom(room),day,reason].filter(Boolean).join(' · '));
}
export function switchShow(d,id){
 const s=C.showBy(d,id);check(s,'Suất đã thay đổi.');
 check(!C.roomPause(d,s.room,s.day),'Hãy mở bán lại phòng trước.');
 s.paused=!s.paused;
 C.logAction(d,s.paused?'Dừng bán suất':'Mở bán suất',[C.titleRoom(s.room),s.day,s.time].join(' · '));
 return s.paused;
}
const chairCache=new Map();
export function venueStatus(d,day,active={}){
 const shifts=shiftsOn(d,day);
 const data={version:d.version,signature:Object.values(active).join(','),day,rooms:{},onDuty:shifts.filter(inProgress).length};
 for(const r of C.rooms){
   const shows=d.shows.filter(s=>s.status!=='cancelled'&&s.day===day&&s.room===r.id);
   const s=shows.find(s=>s.id===active[r.id])||shows.find(s=>C.sold(d,s.id).some(o=>o.checked))||shows[0];
   const count=s?C.availability(d,s.id).free.length:0;
   const pause=C.roomPause(d,r.id,day)||(s?C.salePause(d,s):'Chưa xếp lịch');
   const staff=shifts.filter(v=>Number(v.post)===r.id&&inProgress(v)).length;
   data.rooms[r.id]={...devices(d,r.id),pause,staff,show:s,free:pause?0:count,capacity:r.rows*r.cols};
   const config=d.config?.[r.id];
   if(config?.matrix){
     const faults=P.liveFaults(d,r.id),key=JSON.stringify([config.matrix,faults]);
     if(chairCache.get(r.id)?.key!==key)chairCache.set(r.id,{key,geometry:auditoriumChairs(r.id,config.matrix,faults)});
     data.rooms[r.id].seating=chairCache.get(r.id).geometry;
   }
 }
 return data;
}
export function changeProduct(d,id,values){
 const v=product(d,id),{price,stock,threshold,paused}=values;
 check(between(price,0,5000000),'Giá từ 0 đến 5.000.000 ₫.');
 const next={price,paused:!!paused};
 if(v.stock!==null){
   check(between(stock,0,999999)&&between(threshold,0,999999),'Số lượng và mức cảnh báo cần là số nguyên không âm.');
   Object.assign(next,{stock,threshold});
 }
 (d.inventory??={})[id]=next;
 C.logAction(d,'Thực đơn',v.label+' · '+C.money(price)+(v.stock===null?'':' · Tồn '+v.stock+' thành '+stock)+(paused?' · Tạm ngừng':' · Mở bán'));
}
export function changePrices(d,day,{base,extra,vip,apply}){
 check(between(base,1000,5000000)&&between(extra,0,5000000-base),'Giá cơ bản cộng phụ thu tối không được vượt 5.000.000 ₫.');
 C.setVipFee(d,vip);d.base=base;d.extra=extra;
 let count=0;
 if(apply)for(const s of d.shows){
   if(s.day!==day||C.sold(d,s.id).length)continue;
   s.price=base+(s.time>='18:00'?extra:0);count++;
 }
 C.logAction(d,'Bảng giá',C.money(base)+' · Buổi tối +'+C.money(extra)+' · VIP +'+C.money(vip)+' · '+count+' suất cập nhật ngày '+day);
 return count;
}
export function ordersOn(d,day){
 return [...d.orders,...(d.snackOrders||[])].filter(o=>(o.snapshot?.day||o.day)===day).sort((a,b)=>b.created-a.created);
}
export function findReceipt(d,code){
 const o=[...d.orders,...(d.snackOrders||[])].find(v=>v.code===code);
 check(o,'Không tìm thấy đơn hàng.');return o;
}
export const canRequest=o=>!o.canceled&&!o.checked&&!o.demo&&!o.services?.some(t=>t.step>0);
export const canRefund=o=>canRequest(o)&&!o.pickups?.some(t=>t.collected);
export function refund(d,code,reason){
 const o=findReceipt(d,code);
 check(canRefund(o),'Đơn mẫu, đã hủy, đã soát hoặc đã nhận món hay dịch vụ không thể hoàn.');
 check(reason?.trim().length>=3&&reason.length<=160,'Ghi lý do hoàn đơn.');
 P.ensureReturnable(d,o);P.adjustPoints(d,o,-1);returnStock(d,o);
 o.canceled=true;o.canceledAt=Date.now();o.refund=reason.trim();
 C.logAction(d,'Hoàn đơn',code+' · '+C.money(o.amount)+' · '+o.refund);
}
export function moveSeats(d,code,seats){
 const o=C.orderFor(d,code);
 check(!o.checked&&!o.canceled&&!o.demo,'Vé không thể đổi ghế.');
 const s=C.showBy(d,o.show);check(s&&!C.salePause(d,s),'Suất đang tạm ngừng bán.');
 const allowed=new Set([...C.availability(d,o.show).free,...o.seats]);
 check(seats.length===o.seats.length&&new Set(seats).size===seats.length&&seats.every(x=>allowed.has(x)),'Hãy chọn đủ ghế còn trống trong cùng suất.');
 check(seats.some(x=>!o.seats.includes(x)),'Bạn chưa thay đổi ghế.');
 check(seats.every((q,i)=>P.typeOf(d,s.room,q)===P.typeOf(d,s.room,o.seats[i])),'Chỉ đổi sang ghế cùng hạng, theo đúng thứ tự trong vé.');
 if(o.pricing?.lines)o.pricing.lines.forEach((l,i)=>{l.q=seats[i];});
 C.logAction(d,'Đổi ghế',code+' · '+o.seats.join(', ')+' thành '+seats.join(', '));
 o.seats=[...seats];
 if(o.pricing){
  o.pricing.vip=seats.filter(q=>P.typeOf(d,s.room,q)==='vip');o.pricing.regular=seats.filter(q=>!o.pricing.vip.includes(q));
 }
}
export function exportTable(title,rows){
 const safe=x=>'"'+String(x??'').replace(/^[\s]*[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
 const b=new Blob(['\uFEFF'+rows.map(row=>row.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=title+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}

export function saveMovie(d,id,v){
 const old=id?C.filmBy(d,id):null;
 check(!id||old&&!old.archived,'Không tìm thấy phim.');
 const title=v.title.trim(),genre=v.genre.trim(),duration=+v.duration;
 check(title&&title.length<=72&&genre&&genre.length<=140&&P.num(duration,10,360),'Nhập tên, thể loại và thời lượng 10–360 phút.');
 check(!d.films.some(f=>f.id!==id&&!f.archived&&C.fold(f.title)===C.fold(title)),'Tên phim đã có trong kho.');
 check(P.formats.includes(v.format)&&P.languages.includes(v.language),'Định dạng hoặc ngôn ngữ không hợp lệ.');
 check(['P','K','T13','T16','T18','C13','C16','C18'].includes(v.age),'Giới hạn tuổi không hợp lệ.');
 check([v.from,v.until].every(t=>!t||/^\d{4}-\d\d-\d\d$/.test(t)&&!isNaN(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t)&&(!v.from||!v.until||v.from<=v.until),'Thời hạn hợp đồng không hợp lệ.');
 check(Number.isFinite(+v.share)&&+v.share>=0&&+v.share<=100,'Tỷ lệ từ 0 đến 100%.');
 let trailer=v.trailer?.trim()||'';
 if(trailer){
   trailer=trailer.match(/^(?:https:\/\/(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/)))?([\w-]{11})(?:[?&].*)?$/)?.[1];
   check(trailer,'Nhập mã hoặc đường dẫn trailer YouTube.');
 }
 const poster=v.poster?.trim()||'';
 if(poster)check(/^https:\/\//i.test(poster)&&new URL(poster).protocol==='https:','Poster cần đường dẫn ảnh HTTPS.');
 const saved=poster||v.uploaded||'';
 if(!poster&&saved&&!(saved.startsWith('/api/poster?')&&old?.poster===saved))check(/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(saved)&&saved.length<=250000,'Ảnh không hợp lệ.');
 const movie={title,genre,duration,poster:saved,featured:v.ad==='featured',hideAd:v.ad==='hidden',age:v.age,description:v.description.trim(),director:v.director.trim(),cast:v.cast.trim(),
   language:v.language,format:v.format,distributor:v.distributor.trim(),from:v.from,until:v.until,share:+v.share,
   clips:trailer?(old?.clips?.[0]?.id===trailer?old.clips:[{id:trailer,channel:'YouTube'}]):[]};
 if(old){
   for(const s of d.shows.filter(s=>s.film===id&&s.day>=C.dateKey())){
     const sold=C.sold(d,s.id).length;
     check(!sold||P.validRights(movie,s.day)&&title===old.title&&v.format===(old.format||'2D')&&v.language===(old.language||P.languages[0])&&v.age===old.age,'Phim đã bán vé. Giữ tên, giới hạn tuổi, định dạng, ngôn ngữ và thời hạn của vé đã bán.');
     if(duration!==old.duration)checkWindow(d,s,duration,P.cleaningMinutes(d,s.room));
   }
   Object.assign(old,movie);
 }else id=C.createFilm(d,movie);
 C.logAction(d,old?'Sửa phim':'Thêm phim',title+' · '+P.formatName(movie));return id;
}
export function deleteMovie(d,id){
 const f=C.filmBy(d,id);check(f&&!f.archived,'Phim không còn trong kho.');
 const future=d.shows.filter(s=>s.film===id&&s.day>=C.dateKey());
 check(!future.some(s=>s.status!=='cancelled'||s.special),'Phim đang có lịch chiếu. Hãy hủy hoặc xóa các suất trước.');
 const ids=new Set(future.map(s=>s.id));
 d.shows=d.shows.filter(s=>!ids.has(s.id));f.archived=true;
 C.logAction(d,'Xóa khỏi kho',f.title+' · '+ids.size+' suất chưa bán');
}
function checkWindow(d,s,duration,clean){
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
 const end=minutes(s.time)+duration+clean;
 if(s.status==='cancelled')return;
 const conflict=d.shows.find(t=>t.status!=='cancelled'&&t.day===s.day&&s.room===t.room&&t.time>s.time&&minutes(t.time)<end);
 check(!conflict&&end<=1440,C.titleRoom(s.room)+' · '+C.fmtDay(s.day)+' · '+s.time+' không đủ thời gian dọn trước '+(conflict?.time||'nửa đêm')+'.');
}
export function configure(d,room,v){
 const clean=+v.cleaning+(+v.uv||0);
 check(P.num(+v.cleaning,5,90)&&P.num(+v.uv||0,0,90)&&P.num(+v.ac,1,1000)&&Number.isFinite(+v.hours)&&+v.hours>=0&&P.num(+v.interval,1,50000),'Kiểm tra thời gian dọn, máy lạnh và số giờ bóng đèn.');
 for(const s of d.shows.filter(s=>s.room===room&&s.day>=C.dateKey()))checkWindow(d,s,C.filmBy(d,s.film).duration,clean);
 const cfg=((d.config??={})[room]??={});
 Object.assign(cfg,{cleaning:+v.cleaning,uv:+v.uv||0,screen:v.screen,sound:v.sound,ac:+v.ac,hours:+v.hours,interval:+v.interval,service:v.service,polarizer:v.polarizer,since:Date.now()});
 C.logAction(d,'Cấu hình phòng',C.titleRoom(room)+' · '+v.screen+' · '+v.sound+' · '+clean+' phút dọn');
}
export function saveVoucher(d,v){
 const code=v.code.trim().toUpperCase(),kind=v.kind,value=kind==='gift'?0:+v.value;
 check(/^[A-Z0-9-]{3,20}$/.test(code),'Mã dài 3–20 ký tự A–Z, số hoặc dấu gạch ngang.');
 check(['percent','fixed','gift'].includes(kind)&&(kind==='gift'||P.num(value,1,kind==='percent'?100:5000000)),'Kiểm tra mức giảm giá.');
 check(!(d.vouchers||[]).some(c=>c.code===code),'Mã này đã tồn tại.');
 (d.vouchers??=[]).push({code,kind,value,until:v.until});
 C.logAction(d,'Tạo ưu đãi',code);
}
export function orderPack(d,id){
 const pack=d.bundles?.find(b=>b.id===id&&b.active);
 check(pack,'Combo đã ngừng bán.');
 if(pack.cups)check((d.materials?.limited??50)>=pack.cups,'Đã hết ly 3D phiên bản giới hạn.');
 const o=C.counterSale(d,{bag:pack.items});
 if(pack.cups){
   (d.materials??={}).limited=(d.materials.limited??50)-pack.cups;
   (o.usedMaterials??={}).limited=pack.cups;
 }
 o.foodAmount=o.amount=pack.price;o.pack=pack.name;
 return o;
}
