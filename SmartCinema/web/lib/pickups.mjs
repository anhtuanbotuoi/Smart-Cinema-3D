import {item} from './menu.mjs';
import {postFor} from './booths.mjs';

// A linked ticket can be topped up at multiple counters. Each purchase gets a
// separate, never-reused number. Inventory and revenue are posted only at sale.
export const counterNumber=no=>String(no).padStart(3,'0');
export function addPickup(d,order,level,before,now=Date.now()){
 if(order.buyer||order.demo||order.canceled)return;
 const items={};
 for(const [id,count] of Object.entries(order.food||{})){
   const qty=count-(before?.[id]||0);
   if(qty>0&&item(id)&&item(id).category!=='service')items[id]=qty;
 }
 if(!Object.keys(items).length)return;
 d.lastPickup=(d.lastPickup||0)+1;
 const n=Object.values(items).reduce((sum,v)=>sum+v,0);
 const p={no:d.lastPickup,level,items,started:now,readyAt:now+Math.min(14000,5000+1500*n)};
 (order.pickups??=[]).push(p);
 return p;
}
export const ready=(t,at=Date.now())=>at>=t.readyAt;
export const trayKind=t=>Object.keys(t.items).find(k=>item(k)?.category==='combo')||
 (Object.keys(t.items).some(k=>item(k)?.category==='snack')&&Object.keys(t.items).some(k=>item(k)?.category==='drink')?'combo':Object.keys(t.items)[0]);
export function openPickups(d,post){
 const list=[];
 for(const order of [...d.snackOrders||[],...d.orders]){
   if(order.canceled||order.demo||order.buyer||order.pending?.kind==='refund')continue;
   for(const p of order.pickups||[])if(!p.collected&&(!post||postFor('food',p.level)===post))list.push(p);
 }
 return list.sort((a,b)=>a.no-b.no);
}
// The server derives staff assignment and customer identity from its session.
// Passing an empty scope never authorizes a staff action.
export function updatePickup(d,{no,level,mode},{post,customer,local=false},now=Date.now()){
 const staff=mode==='prepare'||mode==='handOver';
 if(!Number.isSafeInteger(no)||no<1||![1,2,3].includes(level)||(!staff&&mode!=='collect'))throw Error('Phiếu nhận đồ không hợp lệ.');
 const o=[...d.snackOrders||[],...d.orders].find(o=>o.pickups?.some(t=>t.no===no));
 const p=o?.pickups?.find(t=>t.no===no);
 if(!p||o.buyer||o.demo||o.canceled||o.pending?.kind==='refund'||p.level!==level||
   (staff?post!==postFor('food',level):(!local&&(!customer||customer!==o.customer)))){
   throw Error('Không tìm thấy phiếu hợp lệ tại quầy này.');
 }
 if(p.collected)throw Error('Đơn đã được nhận.');
 if(mode==='prepare'){
   if(ready(p,now))throw Error('Đơn đã sẵn sàng.');
   p.readyAt=now;p.preparedByStaff=true;
 }else{
   if(!ready(p,now))throw Error('Đơn đang được chuẩn bị.');
   p.collected=now;p.handedByStaff=staff;
 }
 return p;
}
