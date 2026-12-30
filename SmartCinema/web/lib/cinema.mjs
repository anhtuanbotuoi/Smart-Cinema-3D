import {films,rooms,previous} from './catalog.mjs';
export {rooms};
import {ticketQuote,typeOf,tiers,seatCodes,closedSeats,adjustPoints,unitPrice,validRights,cleaningMinutes,ensureReturnable} from './policy.mjs';
import {roomX,templateRoom,DOOR,vipRoom,category} from './layout.mjs';
export {roomX,templateRoom,vipRoom,category};
export const rowPitch=1.46;
import {snacks,fee,item,verifyBag,takeStock,returnStock} from './menu.mjs';
export {snacks};
export const vipFee=d=>d.vipFee??20000;
export function setVipFee(d,n){
 ensure(Number.isInteger(n)&&n>=0&&n<=1000000,'Phụ thu VIP từ 0 đến 1.000.000 ₫.');
 d.vipFee=n;
}
export const isVIP=vipRoom;
export const tier=category;
export function ticketPrice(d,s){
 const types=new Set(Object.values(d.config?.[s.room]?.matrix||{}));
 types.delete('off');
 if(!types.size)types.add(vipRoom(s.room)?'vip':'regular');
 return Math.min(...[...types].map(t=>unitPrice(d,s,t)));
}
// Historical orders retain the tiers and amounts that were actually sold.
export const soldVIP=o=>o.pricing?.vip?.length??o.seats.filter(q=>{
 const first=Math.floor((rooms[o.snapshot.room-1].rows-1)*.5);
 return [first,first+1].includes(q.charCodeAt(0)-65);
}).length;
export const quote=ticketQuote;
export function breakdown(price){
 if(price?.lines)return price.lines.map(l=>l.q+' · '+tiers[l.type]+' '+money(l.value)).join(' / ')+(price.subtotal>price.total?' · Giảm '+money(price.subtotal-price.total):'');
 if(!price)return '';
 return [price.regular.length&&'Thường '+price.regular.join(', ')+' × '+money(price.base),price.vip.length&&'VIP '+price.vip.join(', ')+' × '+money(price.base+price.extra)].filter(Boolean).join(' · ');
}
function recordServices(order,counts){
 for(const v of snacks.filter(s=>s.category==='service'&&counts[s.id]>0)){
   (order.services??=[]).push({id:uuid(),kind:v.id,qty:counts[v.id],step:0});
 }
}
export function serviceStep(d,code,id,step){
 const order=[...d.orders,...(d.snackOrders||[])].find(o=>o.code===code&&!o.canceled);
 const s=order?.services?.find(x=>x.id===id);
 ensure(s&&s.step===step&&step<2,'Phiếu đã thay đổi. Hãy kiểm tra lại.');
 s.step=s.kind==='help'?2:step+1;
 return s;
}
export function snackTotal(counts,d){
 ensure(Object.keys(counts).every(id=>item(id)&&Number.isInteger(counts[id])),'Món hoặc số lượng không hợp lệ.');
 const cart=snacks.map(({id})=>Number(counts[id]||0));
 ensure(cart.some(n=>n>0)&&cart.every(n=>Number.isInteger(n)&&n>=0&&n<=10),'Chọn từ 1 đến 10 phần mỗi món.');
 verifyBag(d,counts);
 return fee(counts,null,d);
}
export function addSnacks(d,code,counts){
 const order=orderFor(d,code);
 ensure(!order.demo&&!order.canceled&&!order.pending,'Vui lòng chọn vé còn hiệu lực.');
 const total=snackTotal(counts,d);
 const cart=snacks.map(({id})=>Number(counts[id]||0));
 ensure(!order.buyer,'Đây là vé của khách tại quầy.');
 takeStock(d,order,counts);
 recordServices(order,counts);
 const serviceFee=fee(counts,'service',d);
 order.serviceAmount=(order.serviceAmount||0)+serviceFee;
 order.food=order.food||{};order.foodAmount=(order.foodAmount||0)+total-serviceFee;order.amount+=total;
 for(const [i,v] of snacks.entries())order.food[v.id]=(order.food[v.id]||0)+cart[i];
 return total;
}

export const slots=['10:00','14:00','18:00','21:00'];
export function dateKey(plus=0,base=new Date()){
  const d=new Date(new Date(base).getTime()+7*3600000);d.setUTCDate(d.getUTCDate()+plus);
  return d.toISOString().slice(0,10);
}
export const fmtDay=day=>day.slice(8)+'/'+day.slice(5,7);
export const money=n=>Number(n).toLocaleString('vi-VN')+' ₫';
export const titleRoom=id=>rooms[id-1].name+' · '+category(id);
export const statusLabels={published:'Đang bán',draft:'Bản nháp',soldout:'Hết vé',cancelled:'Đã hủy'};
export const roomPause=(d,room,day)=>d.roomPauses?.[day]?.[room]||'';
export const salePause=(d,s)=>roomPause(d,s.room,s.day)||(s.status&&s.status!=='published'?statusLabels[s.status]:s.paused?'Suất tạm ngừng bán':!validRights(filmBy(d,s.film),s.day)?'Ngoài thời hạn chiếu':'');
export function logAction(d,action,detail){
 (d.activity??=[]).unshift({at:Date.now(),action,detail});
 if(d.activity.length>1000)d.activity.length=1000;
}
export const seatsOf=seatCodes;
export function seatPosition(room,seat){
  const row=seat.charCodeAt(0)-65,col=Number(seat.slice(1))-1,{rows,cols}=rooms[room-1],cx=roomX(room);
  const side=col<cols/2?-1:1,index=side<0?cols/2-1-col:col-cols/2;
  return {x:cx+side*(1.34+index*(cols===10?1.01:1.105)),y:.22+(rows-1-row)*.145,z:DOOR-1.04-((7-rows)*.5+row)*rowPitch};
}
export const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
function ensure(check,error){if(!check)throw new Error(error);}
export function filmBy(d,id){return d.films.find(f=>f.id===id)}
export function showBy(d,id){return d.shows.find(s=>s.id===id)}
export function sold(d,id){return d.orders.filter(o=>o.show===id&&!o.canceled);}
export function availability(d,id){
 const s=showBy(d,id);if(!s)return {sold:[],locked:[],free:[]};
 const taken=sold(d,id).flatMap(t=>t.seats),locked=[...new Set([...s.locked,...closedSeats(d,s.room)])];
 return {sold:taken,locked,free:seatsOf(s.room).filter(n=>!taken.includes(n)&&!locked.includes(n))};
}
function uuid(){return crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase();}
function compare(a,b){return a.day.localeCompare(b.day)||a.time.localeCompare(b.time)||a.room-b.room;}
export function orderFor(d,code){
  const o=d.orders.find(o=>o.code===String(code).trim().toUpperCase());ensure(o,'Không tìm thấy mã vé trong rạp.');return o;
}
export function setShow(d,{film,room,day,time,price,auto=false,id}){
  const movie=filmBy(d,film),existing=showBy(d,id);
  ensure(movie&&rooms.some(r=>r.id===room),'Phim hoặc phòng không hợp lệ.');
  ensure(/^\d{4}-\d\d-\d\d$/.test(day)&&!isNaN(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(time),'Kiểm tra ngày và giờ chiếu.');
  ensure(!id||existing,'Suất này không còn tồn tại.');
  ensure(!existing?.special,'Suất đặc biệt đang khóa.');
  ensure(!existing||!sold(d,id).length,'Suất đã bán vé nên không thể chỉnh sửa.');
  ensure(!existing||!existing.locked.length||existing.room===room,'Hãy mở khóa ghế trước khi đổi phòng.');
  ensure(Number.isInteger(price)&&price>=1000&&price<=5000000,'Giá vé cần nằm trong khoảng 1.000–5.000.000 ₫.');
  ensure(validRights(movie,day),'Phim đã ngừng phát hành hoặc ngoài hạn hợp đồng.');
  const gap=cleaningMinutes(d,room);
  const start=mins(time),end=start+movie.duration+gap;
  ensure(end<=1440,'Suất chiếu và '+gap+' phút dọn phòng cần kết thúc trong ngày.');
  const collision=d.shows.find(s=>s.status!=='cancelled'&&s.id!==id&&s.day===day&&s.room===room&&mins(s.time)<end&&start<mins(s.time)+filmBy(d,s.film).duration+gap);
  ensure(!collision,'Trùng suất '+collision?.time+' hoặc chưa đủ '+gap+' phút dọn phòng / khử khuẩn.');
  const item={id:id||uuid(),room,film,day,time,price,auto,locked:existing?.locked||[]};
  if(existing?.paused)item.paused=true;if(existing?.status)item.status=existing.status;
  if(existing)d.shows[d.shows.indexOf(existing)]=item;else d.shows.push(item);
  d.shows.sort(compare);return item;
}
export function removeShow(d,id){
 const s=showBy(d,id);ensure(s,'Không còn suất này.');ensure(!s.special,'Suất đặc biệt đang khóa.');ensure(!sold(d,id).length,'Không thể xóa suất đã bán vé.');
 d.shows=d.shows.filter(s=>s.id!==id);
}
export function createFilm(d,f){
  ensure(f.title.trim()&&f.genre.trim()&&f.title.length<=72&&f.genre.length<=140,'Nhập tên phim và thể loại.');
  ensure(Number.isInteger(f.duration)&&f.duration>=10&&f.duration<=360,'Thời lượng hợp lệ từ 10 đến 360 phút.');
  ensure(!d.films.some(v=>!v.archived&&fold(v.title)===fold(f.title)),'Tên phim đã có trong danh mục.');
  const id=1+Math.max(0,...d.films.map(v=>v.id));d.films.push({...f,title:f.title.trim(),genre:f.genre.trim(),id,rating:0,theme:['space','cloud','train'][id%3],description:f.description?.trim()||''});
  return id;
}
export function suggestSeats(d,id,count=1,grade="all",preference="giữa"){
 const s=showBy(d,id);if(!s||salePause(d,s))return [];
 const room=rooms[s.room-1],free=new Set(availability(d,id).free);
 let best=[],lowest=Infinity;
 for(let r=0;r<room.rows;r++){

   for(let j=0;j<=room.cols-count;j++){
     if(j<room.cols/2&&j+count>room.cols/2)continue;
     const list=Array.from({length:count},(_,a)=>String.fromCharCode(65+r)+(a+j+1));
     if(list.every(v=>free.has(v)&&(grade==='all'||tiers[typeOf(d,s.room,v)]===grade))){
       const focus=preference==='đầu'?room.rows-1:preference==='cuối'?0:(room.rows-1)*.47;
       const beside=j===room.cols/2||j+count===room.cols/2;
       const score=Math.abs(r-focus)+.82*Math.abs(j+(count-1)*.5-(room.cols-1)*.5)+(preference==='lối đi'&&!beside?10:0);
       if(score<lowest){best=list;lowest=score;}
     }
   }
 }
 return best;
}
export function blockSeats(d,id,seats,locked){
 const s=showBy(d,id);ensure(s&&seats.length,'Chọn ít nhất một ghế.');
 const a=availability(d,id);ensure(seats.every(n=>locked?a.free.includes(n):s.locked.includes(n)),'Một ghế đã bán hoặc trạng thái vừa thay đổi.');
 s.locked=locked?[...new Set([...s.locked,...seats])]:s.locked.filter(n=>!seats.includes(n));
}
export function purchase(d,id,places,options={}){
 const s=showBy(d,id);ensure(s,'Suất đã thay đổi. Vui lòng chọn lại.');
 ensure(!salePause(d,s),'Suất chiếu đang tạm ngừng bán. Hãy chọn suất khác.');
 const current=availability(d,id);ensure(places.length>0&&places.length<=8&&new Set(places).size===places.length,'Vui lòng chọn từ 1 đến 8 ghế khác nhau.');
 ensure(places.every(n=>current.free.includes(n)),'Có ghế vừa được đặt hoặc bị khóa. Hãy chọn lại.');
 ensure(!options.price||s.price===options.price,'Giá vé đã thay đổi. Hãy chọn suất lại.');
 const pricing=quote(d,s,places,options);
 ensure(options.expected===undefined||options.expected===pricing.total,'Giá vé đã thay đổi. Hãy kiểm tra lại.');
 ensure(!pricing.vip.length||options.extra===undefined||options.extra===pricing.extra,'Phụ thu VIP đã thay đổi. Hãy kiểm tra lại.');
 if(options.demo){pricing.extra=0;pricing.total=places.length*s.price;delete pricing.lines;}
 const order={show:id,code:'SC-'+uuid(),seats:[...places],pricing,amount:pricing.total,created:Date.now(),checked:options.checked||false,demo:!!options.demo,canceled:false,snapshot:{room:s.room,day:s.day,time:s.time,film:s.film}};
 const f=filmBy(d,s.film);
 order.snapshot.distributor=f.distributor||'';order.snapshot.share=f.share||0;order.snapshot.format=f.format||'2D';
 adjustPoints(d,order,1);
 d.orders.unshift(order);if(!order.demo)logAction(d,'Bán vé',order.code+' · '+titleRoom(s.room)+' · '+money(order.amount));return order;
}
export function checkIn(d,code){
 const o=orderFor(d,code);ensure(!o.canceled,'Vé đã hủy.');ensure(!o.pending,'Vé đang chờ duyệt. Hãy xử lý yêu cầu trước khi soát.');ensure(!o.checked,'Vé này đã được soát trước đó.');
 ensure(showBy(d,o.show),'Không tìm thấy suất chiếu.');o.checked=true;o.checkedAt=Date.now();logAction(d,'Soát vé',o.code+' · '+titleRoom(o.snapshot.room));return o;
}
export function cancelOrder(d,code){
 const o=orderFor(d,code);ensure(!o.canceled&&!o.checked&&!o.demo&&!o.buyer&&!o.services?.some(s=>s.step>0),'Chỉ có thể hủy vé của bạn trước khi soát.');
 ensureReturnable(d,o);adjustPoints(d,o,-1);returnStock(d,o);logAction(d,'Khách hủy vé',o.code+' · '+money(o.amount));o.canceled=true;o.canceledAt=Date.now();return o;
}
export function review(d,code,score){
 const o=orderFor(d,code);ensure(o.checked&&!o.canceled&&!o.demo,'Hãy vào rạp trước khi đánh giá.');ensure(Number.isInteger(score)&&score>=1&&score<=5,'Điểm đánh giá từ 1 đến 5.');
 d.stars[o.snapshot.film]=score;
}
// Counter sales share the cinema's inventory. All checks run before the ticket is issued.
export function counterSale(d,{show,places=[],bag={},link='',buyer='',day=dateKey(),method='qr',request,extraFee,quotedFood,expected}){
 ensure(!request||![...d.orders,...d.snackOrders||[]].some(o=>o.request===request),'Đơn này đã được thanh toán.');
 const hasItems=Object.values(bag).some(Boolean);
 const extra=hasItems?snackTotal(bag,d):0;
 ensure(quotedFood===undefined||quotedFood===extra,'Giá thực đơn vừa thay đổi. Vui lòng kiểm tra lại.');
 ensure(!bag.help||show||link,'Dịch vụ hướng dẫn vào phòng cần gắn với vé.');
 const meta={buyer,method,request,created:Date.now()};
 if(show){
   const current=showBy(d,show.id);
   ensure(current&&current.room===show.room&&current.film===show.film&&current.day===show.day&&current.time===show.time&&current.price===show.price,'Suất chiếu hoặc giá đã thay đổi. Hãy chọn lại.');
   const order=purchase(d,show.id,places,{price:show.price,extra:extraFee,expected});
   if(hasItems)addSnacks(d,order.code,bag);
   return Object.assign(order,meta);
 }
 ensure(hasItems,'Bạn chưa chọn món.');
 if(link){
   const order=orderFor(d,link);
   ensure(!buyer&&!order.buyer&&!order.demo&&!order.canceled,'Vé không thể nhận thêm món.');
   ensure(!request||!order.additions?.includes(request),'Đơn này đã được thanh toán.');
   addSnacks(d,link,bag);if(request)(order.additions??=[]).push(request);return order;
 }
 const serviceAmount=fee(bag,'service',d);
 const item={...meta,code:'BN-'+uuid(),day,amount:extra,foodAmount:extra-serviceAmount,serviceAmount,food:{...bag}};
 takeStock(d,item,bag);
 recordServices(item,bag);
 (d.snackOrders??=[]).unshift(item);
 return item;
}
export const soldAtCounter=(d,day)=>[...d.orders,...d.snackOrders||[]].filter(o=>o.buyer&&!o.canceled&&(o.snapshot?.day||o.day)===day).sort((a,b)=>b.created-a.created);
export function report(d,day){
 const orders=d.orders.filter(o=>!o.canceled&&o.snapshot.day===day);
 const sum=f=>orders.reduce((n,o)=>n+f(o),0);
 const screens=rooms.map(r=>{
  const shows=d.shows.filter(s=>s.room===r.id&&s.day===day&&s.status!=='cancelled');
  const cap=shows.reduce((a,s)=>a+r.rows*r.cols-availability(d,s.id).locked.length,0);
  const count=sum(o=>o.snapshot.room===r.id?o.seats.length:0);
  return {...r,cap,count,shows:shows.length,rate:cap?Math.round(1000*count/cap)/10:0};
 });
 const items=(d.snackOrders||[]).filter(o=>!o.canceled&&o.day===day);
 const separate=items.reduce((n,o)=>n+o.amount,0);
 const services=sum(o=>o.serviceAmount||0)+items.reduce((n,o)=>n+o.serviceAmount,0);
 const vip=sum(soldVIP);
 const arcade=(d.games||[]).filter(g=>g.day===day).reduce((a,g)=>a+g.amount,0);
 return {arcade,revenue:sum(o=>o.amount)+separate+arcade,food:sum(o=>o.foodAmount||0)+items.reduce((n,o)=>n+o.foodAmount,0),services,vip,tickets:sum(o=>o.seats.length),entered:sum(o=>o.checked?o.seats.length:0),examples:sum(o=>o.demo?o.seats.length:0),screens};
}
// TF-IDF over the local film descriptions. Genres carry more weight than plot words.
export function recommendations(d,text=''){
 const terms=s=>fold(s).split(' ').filter(Boolean);
 const docs=d.films.map(f=>terms(f.title+' '+f.genre+' '+f.genre+' '+f.description));
 const input=terms(text);
 if(!input.length){
   for(const f of d.films){
     const stars=d.stars[f.id];
     if(stars>=4||(!stars&&d.orders.some(o=>!o.demo&&!o.canceled&&o.snapshot.film===f.id)))input.push(...terms(f.genre));
   }
 }
 const vocab=[...new Set(docs.flat())];
 const idfs=vocab.map(t=>1+Math.log((docs.length+1)/(1+docs.filter(a=>a.includes(t)).length)));
 function vec(tokens){
    const count=new Map();for(const s of tokens)count.set(s,(count.get(s)||0)+1);
    const values=vocab.map((s,i)=>(count.get(s)||0)*idfs[i]);const n=Math.hypot(...values)||1;return values.map(x=>x/n);
 }
 const q=vec(input);
 return d.films.map((f,i)=>{
    const v=vec(docs[i]),similarity=v.reduce((t,x,j)=>t+x*q[j],0);
    return {...f,score:similarity+f.rating*.004+(d.stars[f.id]||0)*.004-(d.stars[f.id]&&d.stars[f.id]<3?.3:0)};
 }).sort((a,b)=>b.score-a.score);
}
export function fillDay(d,day){
 const popular=d.films.filter(f=>validRights(f,day)).map(f=>({f,n:d.orders.filter(o=>!o.canceled&&o.snapshot.film===f.id).reduce((t,o)=>t+o.seats.length,0)}));
 const existing=f=>d.shows.filter(s=>s.day===day&&s.film===f.id).length;
 let n=0;
 for(const time of slots)for(const room of [2,4,5,1,3,6,7,8,9,...rooms.slice(9).map(r=>r.id)]){
    if(roomPause(d,room,day))continue;
    const rank=o=>.55*Math.log1p(o.n)+.1*o.f.rating-1.8*existing(o.f);
    popular.sort((a,b)=>rank(b)-rank(a)||a.f.id-b.f.id);
    for(const {f} of popular){
      try{setShow(d,{film:f.id,room,day,time,auto:true,price:(time<'18:00'?d.base:d.base+d.extra)});n++;break;}catch(err){if(!/Trùng suất|kết thúc trong ngày/.test(err.message))throw err;}
    }
 }
 return n;
}
// Two alternating programmes cover the whole collection while keeping each day varied.
const daily=[1,4,7,2,5,3,8,9,10,11,12,13,14,33,34,6,15,17,24,38,16,18,19,20,21,22,23,25,26,27,28,29,30,31,32,35,36,37,39,40];
function slotFilm(d,day,i,room){
 const diff=Math.round((Date.parse(day)-Date.parse(d.anchor||day))/86400000);
 const half=Math.abs(diff)%2;
 // Keep the old programme for 01–09, then rotate through the same film library.
 const slot=daily[room>10?(i*5+room-11+10+20*half)%daily.length:room<6?20*half+i*5+room-1:20*(1-half)+i*5+room-6];
 return films[slot-1].id;
}
export function seedDay(d,day,sample=false,extension=false){
 if(!extension&&d.days.includes(day))return;
 if(!extension)d.days.push(day);
 for(let i=0;i<4;i++)for(let r=extension?4:1;r<=rooms.length;r++){
   let item;
   const id=slotFilm(d,day,i,r);
   const candidate=filmBy(d,id);
   if(!validRights(candidate,day))continue;
   try{item=setShow(d,{room:r,day,time:slots[i],film:id,price:i>=2?d.base+d.extra:d.base});}
   catch(e){if(/Trùng suất|kết thúc trong ngày/.test(e.message))continue;throw e;}
   if(sample&&i===0&&r<4&&!salePause(d,item)){
     const groups=[[],[['D3','D4'],['C6','C7'],['B2','B3'],['E7']], [['D7','D8'],['E3','E4'],['B8','B9'],['C4','C5'],['F2','F3']], [['B3','B4'],['C6','C7'],['D2','D3']]][r];
     groups.forEach((g,j)=>{if(g.every(q=>availability(d,item.id).free.includes(q)))purchase(d,item.id,g,{demo:true,checked:j!==groups.length-1});});
   }
 }
}
export function newData(){
 const d={schema:3,decks:3,balcony:true,wings:true,catalog:3,anchor:dateKey(),expanded:true,version:0,days:[],films:structuredClone(films),shows:[],orders:[],stars:{},base:75000,extra:10000};
 for(let n=0;n<3;n++)seedDay(d,dateKey(n),n===0);
 return d;
}

// Preserve existing tickets, films, blocked chairs and manually edited showtimes.
export function upgrade(d){
 if(d.catalog!==3){
   d.anchor=d.anchor||dateKey();
   const oldSlots=d.shows.filter(s=>{const i=slots.indexOf(s.time);return i>=0&&!s.auto&&!s.locked.length&&s.film===1+((i+(s.room-1)*3)%8)&&s.price===(i>=2?d.base+d.extra:d.base)&&!d.orders.some(o=>!o.demo&&o.show===s.id);});
   // Preserve a booked or tightly spaced show under its original film ID in the archive.
   for(const fresh of films.slice(8))if(!filmBy(d,fresh.id))d.films.push({...fresh});
   for(const fresh of films.slice(0,8)){
     const old=filmBy(d,fresh.id);
     if(!old||old.title!==previous[fresh.id-1])continue;
     const keep=d.shows.filter(s=>s.film===old.id&&(
       d.orders.some(o=>!o.demo&&o.show===s.id)||
       mins(s.time)+fresh.duration+15>1440||
       d.shows.some(a=>a.day===s.day&&a.room===s.room&&a.time>s.time&&mins(a.time)<mins(s.time)+fresh.duration+15)));
     if(keep.length){
       const id=1+Math.max(...d.films.map(v=>v.id));
       d.films.push({...old,id,archived:true});
       for(const s of keep){s.film=id;for(const o of d.orders)if(o.show===s.id)o.snapshot.film=id;}
       if(d.stars[old.id])d.stars[id]=d.stars[old.id];
     }
     delete d.stars[old.id];
     Object.assign(old,fresh);
   }
   for(const s of oldSlots){
     const next=slotFilm(d,s.day,slots.indexOf(s.time),s.room);
     if(d.shows.some(a=>a.day===s.day&&a.room===s.room&&a.time>s.time&&mins(a.time)<mins(s.time)+filmBy(d,next).duration+15))continue;
     s.film=next;
     for(const o of d.orders)if(o.show===s.id)o.snapshot.film=next;
   }
   d.catalog=3;d.version++;
 }
 if(!d.expanded){
   for(const day of d.days){
     if(d.shows.some(s=>s.day===day)&&!d.shows.some(s=>s.room>=4&&s.day===day))seedDay(d,day,false,true);
   }
   d.expanded=true;d.version++;
 }
 if(!d.wings||!d.balcony||d.decks!==3){
   for(const day of d.days){
     if(!d.shows.some(s=>s.day===day))continue;
     for(const room of [...(d.wings?[]:[6,7]),...(d.balcony?[]:[8,9]),...(d.decks===3?[]:rooms.slice(9).map(r=>r.id))]){
       if(d.shows.some(s=>s.day===day&&s.room===room))continue;
       slots.forEach((time,i)=>setShow(d,{day,room,time,film:slotFilm(d,day,i,room),price:d.base+(i>=2?d.extra:0)}));
     }
   }
   d.decks=3;d.wings=d.balcony=true;d.version++;
 }
 return d;
}
