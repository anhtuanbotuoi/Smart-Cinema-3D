import {vipRoom} from './layout.mjs';
import {rooms} from './catalog.mjs';
export const formats=['2D','RealD 3D','IMAX 3D','4DX 3D'];
export const languages=['Phụ đề','Lồng tiếng','Tiếng Việt'];
export const tiers={regular:'Thường',vip:'VIP',couple:'Đôi / Sweetbox',access:'Tiếp cận',off:'Lối trống'};
export const clients={adult:'Người lớn',student:'Học sinh / Sinh viên',senior:'Người cao tuổi'};
export const formatName=f=>(f?.format||formats[0])+' · '+(f?.language||languages[0]);
export const validRights=(f,day)=>!!f&&!f.archived&&(!f.from||day>=f.from)&&(!f.until||day<=f.until);
export const threeD=f=>formats.slice(1).includes(f?.format);
export const typeOf=(d,r,q)=>d.config?.[r]?.matrix?.[q]||(vipRoom(r)?'vip':'regular');
export const num=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
export function must(test,message){if(!test)throw Error(message);}
export const policy=d=>({weekend:10000,holiday:20000,holidays:'',peak:0,from:'18:00',to:'21:00',
  couple:30000,access:0,student:15,senior:20,format1:25000,format2:50000,format3:70000,dubbing:5000,
  ...d.prices});
export function priceBase(d,s){
 const p=policy(d),f=d.films.find(f=>f.id===s.film),weekday=new Date(s.day+'T12:00').getDay();
 const format=p['format'+formats.indexOf(f?.format)]||0;
 const dateFee=!d.prices?0:p.holidays.split(/[,\s]+/).includes(s.day)?p.holiday:[0,6].includes(weekday)?p.weekend:0;
 return s.price+format+dateFee+(f?.language==='Lồng tiếng'?p.dubbing:0)+(s.time>=p.from&&s.time<p.to?p.peak:0);
}
export function unitPrice(d,s,type){
 return priceBase(d,s)+(type==='vip'?d.vipFee??20000:type==='couple'||type==='access'?policy(d)[type]:0);
}
export function ticketQuote(d,s,seats,{client='adult',coupon='',member='',redeem=0}={}){
 must(Object.hasOwn(clients,client),'Chọn đối tượng hợp lệ.');
 const p=policy(d),base=priceBase(d,s),vip=seats.filter(q=>typeOf(d,s.room,q)==='vip');
 const lines=seats.map(q=>({q,type:typeOf(d,s.room,q),value:unitPrice(d,s,typeOf(d,s.room,q))}));
 const sum=lines.reduce((t,l)=>t+l.value,0);
 const clientDiscount=client==='adult'?0:Math.round(sum*p[client]/100);
 const code=coupon.trim().toUpperCase();
 let discount=0;
 if(code){
   const v=d.vouchers?.find(v=>v.code===code);
   must(v&&!v.disabled&&(!v.until||s.day<=v.until),'Mã không tồn tại, đang tắt hoặc hết hạn vào ngày chiếu.');
   if(v.kind==='gift'){
     must(lines.length>=3,'Mua 2 tặng 1 cần chọn từ 3 ghế.');
     const sorted=lines.map(a=>a.value).sort((a,b)=>a-b);
     discount=Math.round(sorted.slice(0,Math.floor(lines.length/3)).reduce((a,b)=>a+b,0)*(1-clientDiscount/sum));
   }else discount=v.kind==='percent'?Math.round((sum-clientDiscount)*v.value/100):v.value;
   discount=Math.min(discount,sum-clientDiscount);
 }
 const key=member.trim().toUpperCase();
 must(!key||/^[A-Z0-9-]{3,20}$/.test(key),'Mã thành viên cần 3–20 ký tự A–Z, số hoặc dấu gạch ngang.');
 must(num(redeem,0,100000)&&redeem<=(key?d.points?.[key]||0:0)&&redeem*1000<=sum-clientDiscount-discount,'Số điểm dùng vượt số dư hoặc giá vé.');
 const total=sum-clientDiscount-discount-redeem*1000;
 return {vip,regular:seats.filter(q=>!vip.includes(q)),lines,base,extra:d.vipFee??20000,subtotal:sum,total,client,clientDiscount,coupon:code,discount,member:key,redeem,earned:key?Math.floor(total/10000):0};
}
export function adjustPoints(d,order,sign){
 const p=order.pricing;
 if(!p?.member)return;
 const points=d.points??={};
 const next=(points[p.member]||0)+(p.earned-p.redeem)*sign;
 must(next>=0,'Điểm thưởng của vé đã được sử dụng. Hãy hoàn lại giao dịch dùng điểm trước.');
 points[p.member]=next;
}
export const seatCodes=id=>{
 const {rows,cols}=rooms[id-1];
 return Array.from({length:rows*cols},(_,i)=>String.fromCharCode(65+Math.floor(i/cols))+(i%cols+1));
};
export function liveFaults(d,r,now=Date.now()){
 const cfg=d.config?.[r];
 return Object.fromEntries(Object.entries(cfg?.faults||{}).filter(([q])=>!cfg.reopen?.[q]||cfg.reopen[q]>now));
}
export function closedSeats(d,r){
 const faults=liveFaults(d,r);
 return seatCodes(r).filter(q=>typeOf(d,r,q)==='off'||faults[q]);
}
export function setMatrix(d,room,matrix,faults,today,minutes={}){
 const codes=seatCodes(room);
 must(codes.some(q=>matrix[q]!=='off'),'Phòng cần ít nhất một ghế.');
 for(const q of codes){
   must(Object.hasOwn(tiers,matrix[q])&&(!faults[q]||['Hỏng','Bảo trì'].includes(faults[q])),'Kiểu ghế không hợp lệ.');
   if(matrix[q]!==typeOf(d,room,q)||faults[q]){
     must(!d.orders.some(o=>!o.canceled&&o.snapshot.room===room&&o.snapshot.day>=today&&o.seats.includes(q)),'Ghế '+q+' có vé đã bán. Không thể thay đổi hoặc khóa.');
   }
 }
 const cfg=((d.config??={})[room]??={});
 const now=Date.now(),previous=liveFaults(d,room,now),reopen={};
 for(const q of codes){
   if(!faults[q]||matrix[q]==='off')continue;
   if(Object.hasOwn(minutes,q)){
     must([0,15,30,60,120].includes(minutes[q]),'Thời hạn bảo trì không hợp lệ.');
     if(minutes[q])reopen[q]=now+minutes[q]*60000;
   }else if(previous[q]===faults[q]&&cfg.reopen?.[q])reopen[q]=cfg.reopen[q];
 }
 cfg.reopen=reopen;
 cfg.matrix=Object.fromEntries(codes.map(q=>[q,matrix[q]]));
 cfg.faults=Object.fromEntries(codes.filter(q=>faults[q]&&matrix[q]!=='off').map(q=>[q,faults[q]]));
}
export const glasses=d=>({clean:120,uv:0,bad:0,retired:0,single:100,issued:0,...d.glasses});
export const glassesFor=(d,id)=>({issued:0,returned:0,broken:0,lost:0,single:0,...d.lenses?.[id]});
export const outstanding=g=>g.issued-g.returned-g.broken-g.lost;
export function lensSplit(d,id){
 const g=glassesFor(d,id),checked=d.orders.filter(o=>o.show===id&&o.checked&&!o.canceled).reduce((n,o)=>n+o.seats.length,0);
 const hall=Math.max(0,Math.min(g.issued,checked)-g.returned-g.lost-g.broken);
 return {hall,gate:outstanding(g)-hall};
}
export function transferGlasses(d,action,quantity,id){
 const pool=glasses(d),q=quantity,g=glassesFor(d,id);
 must(num(q,1,100000),'Nhập số kính nguyên dương.');
 const show=d.shows.find(s=>s.id===id);
 if(['issue','return','broken','loss','sell'].includes(action)){
   must(show&&show.status!=='cancelled'&&threeD(d.films.find(f=>f.id===show.film)),'Chọn suất chiếu 3D.');
   const sold=d.orders.filter(o=>o.show===id&&!o.canceled).reduce((n,o)=>n+o.seats.length,0);
   if(action==='issue'||action==='sell'){
     must(q+g.issued+g.single<=sold,'Số kính phát không được vượt số vé đã bán của suất.');
     if(action==='issue'){pool.clean-=q;g.issued+=q;}
     else{pool.single-=q;pool.issued+=q;g.single+=q;}
   }else{
     must(q<=outstanding(g),'Số kính vượt lượng đang cho mượn của suất.');
     if(action==='return'){g.returned+=q;pool.uv+=q;}
     if(action==='broken'){g.broken+=q;pool.bad+=q;}
     if(action==='loss')g.lost+=q;
   }
 }else if(action==='clean'){pool.uv-=q;pool.clean+=q;}
 else if(action==='retire'){pool.bad-=q;pool.retired+=q;}
 else if(action==='buy')pool.clean+=q;
 else if(action==='addSingle')pool.single+=q;
 else throw Error('Thao tác kính không hợp lệ.');
 must(Object.values(pool).every(n=>n>=0),'Kho không đủ kính ở trạng thái này.');
 d.glasses=pool;if(show)(d.lenses??={})[id]=g;
}
export function ensureReturnable(d,o){
 must(!o.pickups?.some(p=>p.collected),'Đã nhận món, không thể hoàn toàn bộ đơn.');
 if(!o.snapshot)return;
 const g=glassesFor(d,o.show);
 const remaining=d.orders.filter(a=>a.show===o.show&&a.code!==o.code&&!a.canceled).reduce((n,a)=>n+a.seats.length,0);
 must(remaining>=g.issued+g.single,'Đã phát kính theo vé. Không thể hủy đơn này.');
}
export const cleaningMinutes=(d,room)=>(d.config?.[room]?.cleaning??15)+(d.config?.[room]?.uv??0);
export const formatRate=(d,room)=>d.config?.[room]?.hours??0;
export function lampHours(d,room,now=Date.now()){
 const cfg=d.config?.[room];
 return formatRate(d,room)+(cfg?.since&&d.devices?.[room]?.power!==false?Math.max(0,now-cfg.since)/3600000:0);
}
export const department={
 admin:['stats','schedule','halls','movies','ledger','scan','prices','stock','team','shift','logs','optics','deals','reports','games','studio'],
 branch:['stats','schedule','halls','ledger','scan','stock','team','shift','optics','reports','games','studio'],
 sales:['shift'],gate:['shift','scan'],tech:['shift','halls','optics'],clean:['shift','optics'],guest:[]
};
export const accessFor=role=>({'Trực phòng':'gate','Kỹ thuật':'tech','Vệ sinh':'clean','Soát vé':'gate','Bán vé':'sales','Bắp nước':'sales'}[role]||'guest');
export const can=(role,page)=>!!department[role]?.includes(page);
