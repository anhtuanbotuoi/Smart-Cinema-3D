import {addPickup} from './pickups.mjs';
import {postFor} from './booths.mjs';

// Keep till location independent of the auditorium. Adding a drink to a
// ticket bought on a different floor must not move that ticket's revenue.
export function saleContext(d,c){
 if(!['counter','buy','bundle'].includes(c?.kind))return null;
 const level=c.level===undefined?1:c.level;
 if(![1,2,3].includes(level))throw Error('Tầng bán hàng không hợp lệ.');
 const a=c.values||{},ticket=c.kind==='buy'||c.kind==='counter'&&!!a.show;
 const post=postFor(ticket?'kiosk':'food',level);
 const linked=c.kind==='counter'&&!ticket&&a.link;
 const before=linked&&d.orders.find(o=>o.code===linked);
 const previous={...before?.food};
 const food=before?.foodAmount||0,services=before?.serviceAmount||0,n=before?.services?.length||0;
 return {post,stamp(o){
   if(!linked){o.saleLevel=level;o.post=post;}
   const amount=(o.foodAmount||0)-food,service=(o.serviceAmount||0)-services;
   if(amount||service)(o.extrasByFloor??=[]).push({level,food:amount,services:service});
   for(const t of o.services?.slice(n)||[])t.level=level;
   addPickup(d,o,level,previous);
   return o;
 }};
}
export const handles=(post,task)=>!!task&&post===postFor('food',task.level||1);

