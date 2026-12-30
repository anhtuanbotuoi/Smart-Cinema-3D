import assert from 'node:assert/strict';
import {Pilot} from '../web/lib/control.mjs';
import {positionAt,stageView} from '../web/lib/cast.mjs';
import {upperPods,upperDestinations,upperAperture,postFor,foodFront,ticketFront,atCounter,aperture,terminalOffsets} from '../web/lib/booths.mjs';
import {allowed,SKY,SKY_STAFF,destination,routeTo,nodes} from '../web/lib/walking.mjs';
import {wallsOf,wallFraction} from '../web/lib/walls.mjs';
import {Ensemble,renderPeople,journeyPath} from '../web/lib/people.mjs';
globalThis.window=new EventTarget();
globalThis.document=new EventTarget();
const seen=[];
function pilotFor(role){
 return new Pilot({admin:role==='admin',employee:role==='staff',start:'street',profile:0,active:()=>true,
   notify:message=>{throw Error(message);},redraw:()=>{},send:action=>seen.push(action)});
}
for(const level of [1,2,3]){
 const q=ticketFront(level),upper=level>1,access=upper?SKY:0;
 const buyer=positionAt('kiosk',false,level),staff=positionAt('kiosk',true,level);
 const stop=destination(postFor('kiosk',level));
 assert.equal(q.dir,upper?1:-1);
 assert.equal(q.dir,foodFront(level).dir);
 assert.equal(stop.x,buyer.x);assert.equal(stop.z,buyer.z);
 assert.equal(Math.cos(stop.dir),q.dir);
 assert.equal(Math.cos(staff.dir),-q.dir);
 assert(allowed(buyer.x,buyer.z,access));
 assert(allowed(staff.x,staff.z,upper?SKY_STAFF:-1));
 assert(!allowed(staff.x,staff.z,access));
 assert(!atCounter(q,q.x,q.rearZ-.5*q.dir));
 assert(atCounter(q,buyer.x,buyer.z));
 assert(routeTo(positionAt('food',false,level),stop,access));
 assert(wallFraction(wallsOf({upper}),buyer.x,buyer.z,0,-4*q.dir,.04)<.45);
 assert.equal(wallFraction(wallsOf({upper}),buyer.x,buyer.z,0,1.5*q.dir,.04),1);
 for(const u of terminalOffsets(q)){
   const x=q.x+q.dir*u;
   assert(allowed(x,buyer.z,access)&&atCounter(q,x,buyer.z));
   assert(!allowed(x,q.z+.28*q.dir,access));
 }
 if(!upper){
   assert(allowed(q.door,q.rearZ,-1));
   assert(!allowed(q.door,q.rearZ,0));
   assert.equal(aperture(q,{x:q.door,z:q.rearZ,admin:true}),1);
   assert.equal(aperture(q,{x:q.door,z:q.z,admin:true}),0);
   assert(routeTo(destination('lobby'),staff,-1));
   const {first}=journeyPath(1,'A1');
   assert.deepEqual(first.segments[0].p.slice(0,2),[buyer.x,buyer.z]);
   assert.equal(first.segments[0].dir,buyer.dir);
 }
}
for(const q of upperPods){
 assert(!allowed(q.x,q.back,SKY));
 assert(!allowed(q.x,q.back,SKY_STAFF));
 assert(!allowed(q.right,q.door,SKY));
 assert(allowed(q.right,q.door,SKY_STAFF));
 const employee=positionAt(q.key,true,2),guest=positionAt(q.key,false,2);
 assert(!allowed(employee.x,employee.z,SKY));
 assert(allowed(employee.x,employee.z,SKY_STAFF));
 assert(allowed(guest.x,guest.z,SKY));
 assert(!allowed(q.x,q.front,SKY_STAFF));
 assert.equal(upperAperture(q,{upper:true,x:q.right,z:q.door,admin:true}),1);
 assert.equal(upperAperture(q,{upper:true,x:q.right,z:q.door,admin:false}),0);
 assert(wallFraction(wallsOf({upper:true}),guest.x,guest.z,0,-4*q.dir,.04)<.45);
 assert.equal(wallFraction(wallsOf({upper:true}),guest.x,guest.z,0,1.5*q.dir,.04),1);
 for(const level of [2,3]){
   const stop=destination(postFor(q.key,level));
   assert.equal(stop.level,level);
   for(const n of nodes.filter(v=>v.level===level&&v.room)){
     assert(routeTo(n,stop,SKY));
     assert(routeTo(n,positionAt(q.key,true,level),SKY_STAFF));
   }
   assert(Number.isFinite(stageView(q.key,1280,720,level).yaw));
 }
}
for(const role of ['viewer','staff','admin']){
 const driver=pilotFor(role),p=driver.walker;
 const move=cmd=>{
   driver.command(cmd);
   for(let j=0;j<700&&driver.moving;j++){
     driver.joystickStep(.077);
     if(p.upper&&!driver.busy)assert(allowed(p.x,p.z,p.access),role+' '+cmd+' '+[p.x,p.z]);
   }
   assert(!driver.moving,role+' failed to settle on '+cmd+' at '+[p.x,p.z]);
 };
 move('go-kiosk2');assert(p.atDoor&&p.outside);
 move('use');assert.equal(p.current,'lift');assert.equal(p.level,1);
 for(const level of [2,3]){
   if(level===3){move('go-kiosk3');assert.equal(p.current,'lift');}
   assert.equal(driver.prompt[1],'Lên tầng '+level);
   move('use');assert.equal(p.level,level);
   for(const key of ['kiosk','food']){
     if(key==='food')move('go-food');
     assert.equal(p.current,key);assert.equal(p.level,level);
     const spot=positionAt(key,role==='staff',level);
     assert(Math.hypot(p.x-spot.x,p.z-spot.z)<.1);
     assert.equal(driver.prompt[0],role==='admin'?(key==='food'?'stock':'schedule'):'talk');
     if(role==='viewer')assert.equal(driver.prompt[3],key==='kiosk'?'book':'food');
     const mesh=renderPeople(new Ensemble(),{pilot:driver,doors:true,people:true,density:1,time:0,occupants:[],detail:1,controlled:p.body});
     assert(mesh.vCount>1000);
     move('use');assert.equal(seen.pop(),role==='admin'?(key==='food'?'stock':'schedule'):'talk');
   }
   move('go-kiosk');assert.equal(p.current,'kiosk');assert.equal(p.level,level);
 }
 move('go-food1');assert.equal(p.current,'lift');
 move('use');assert.equal(p.level,1);assert.equal(p.current,'food');
 move('go-kiosk');assert.equal(p.current,'kiosk');
 const ticket=positionAt('kiosk',role==='staff');
 assert(Math.hypot(p.x-ticket.x,p.z-ticket.z)<.1);
 assert.equal(driver.prompt[0],role==='admin'?'schedule':'talk');
 driver.destroy();
}
assert.equal(upperDestinations.length,4);
console.log('All six counters passed. All 12 upper halls, manual entry, lift, staff doors, camera barriers and all three roles verified.');
