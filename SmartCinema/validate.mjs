import {DOOR,LIMIT,QUEUE,roomFloor,decks,levels,stations,vipRoom,roomAt} from './web/lib/layout.mjs';
import fs from "node:fs";
import assert from "node:assert/strict";
import {readCinema,camera,cpuRenderer} from "./web/engine.mjs";
const dir='web/';
const files=['lib/district.mjs','lib/neighborhood.mjs','lib/marquee.mjs','lib/mouse.mjs','lib/layout.mjs','assets/stairs.webp',...Array.from({length:9},(_,n)=>'assets/cin'+(10+n)+'.webp'),'lib/seating.mjs','lib/walls.mjs','lib/transit.mjs','assets/cin8.webp','assets/cin9.webp','assets/escalator.webp','lib/reviews.mjs','lib/visitors.mjs','lib/grounds.mjs','lib/parking.mjs','lib/streets.mjs','lib/turn.mjs','lib/wayfinding.mjs','street.css','assets/parking.webp','assets/side.webp','assets/rear.webp','lib/building.mjs','assets/sky.webp','assets/lift.webp','assets/cin6.webp','assets/cin7.webp','lib/architecture.mjs','lib/admission.mjs','lib/cast.mjs','lib/menu.mjs','lib/dialogue.mjs','lib/chat.mjs','counter.css','index.html','cinema.css','viewer.mjs','engine.mjs','assets/cinema.glb','assets/regular.woff','assets/bold.woff','assets/Inter-OFL.txt','assets/logo.svg','assets/overview.webp','assets/total.webp','assets/cin1.webp','assets/cin2.webp','assets/cin3.webp','assets/kiosk.webp','assets/gates.webp','assets/dispatch.webp','assets/cin4.webp','assets/cin5.webp','assets/food.webp','assets/lounge.webp','assets/front.webp','assets/door.webp','lib/walking.mjs','lib/control.mjs','player.css'];
for (const name of files)assert.ok(fs.statSync(dir+name).size>200,name);
const html=fs.readFileSync(dir+'index.html','utf8'),js=fs.readFileSync(dir+'viewer.mjs','utf8');
assert.ok(!html.includes("iframe"));
assert.ok(!/(localhost|127\.0\.0\.1|cinema-test)/.test(html+js));
// The hosted entry adds a compressed asset preload. Offline uses the original GLB.
const hostedRoute=fs.readFileSync('app/route.ts','utf8');
for(const elem of js.matchAll(/\$\('([a-zA-Z0-9]+)'\)/g)){
 const source=elem[1]==='packedScene'?hostedRoute:html;
 assert.ok(source.includes('id="'+elem[1]+'"'),elem[1]);
}
const f=fs.readFileSync(dir+'assets/cinema.glb');
const data=readCinema(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength));
assert.equal(data.idx.length/3,165690);assert.ok(data.idx.every(i=>i<data.vCount));
assert.equal(data.texture[0],255);assert.equal(data.texture[1],216);
assert.equal(data.groups.length,6);
const software=cpuRenderer(data,{width:1,height:1,data:new Uint8Array([255,255,255,255])});
const img=camera(800,500,{x:0,y:1,z:-5.6,scale:10.7,yaw:.28,pitch:.61});
const raw=software(img,{film:true,facade:true});
const count=raw.reduce((n,v,i)=>n+((i%4===3&&v===255)?1:0),0);
assert.ok(count>155000&&count<214000,count);
const still=Buffer.from(raw);
const original=software(img,{film:false,facade:true});
assert.ok(Buffer.compare(still,Buffer.from(original))!==0);
console.log("Smart Cinema 3D: asset checks and projection passed.",data.vCount,"vertices,",count,"visible pixels.");

// The simulation is a local demo. Run all operations against an independent fixture.
import * as C from './web/lib/cinema.mjs';
import {Ensemble,journeyPath,traveller,renderPeople} from './web/lib/people.mjs';
import {seatCamera} from './web/engine.mjs';
import {qrMatrix} from './web/lib/qr.mjs';
for(const file of ['lib/cinema.mjs','lib/catalog.mjs','lib/people.mjs','lib/experience.mjs','lib/intro.mjs','lib/qr.mjs','lib/qr-license.txt','experience.css'])assert.ok(fs.statSync(dir+file).size>250);
const sim=C.newData(),today=C.dateKey(),r=C.report(sim,today);
assert.equal(r.entered,18);assert.equal(r.tickets,23);assert.equal(r.revenue,1725000);
assert.equal(sim.shows.length,216);assert.equal(sim.films.length,40);
const seats=C.rooms.flatMap(room=>C.seatsOf(room.id).map(q=>[room.id,q]));
assert.equal(seats.length,1104);
const all=[];
for(const [room,q] of seats){
  const route=journeyPath(room,q),p=C.seatPosition(room,q);
  assert.ok(route.first.seconds>4&&route.second.seconds>1);
  const gate=traveller({elapsed:route.first.seconds,phase:0,route});
  const start=traveller({elapsed:0,phase:1,route});
  assert.ok(Math.abs(gate.x-start.x)+Math.abs(gate.y-start.y)+Math.abs(gate.z-start.z)<1e-6);
  const end=traveller({elapsed:route.second.seconds,phase:1,route});
  assert.equal(end.sit,1);assert.ok(Math.abs(end.x-p.x)+Math.abs(end.y-p.y)+Math.abs(end.z-p.z)<.1);
  const pov=seatCamera(960,600,[p.x,p.y+1.69,p.z-.23],[C.roomX(room),2.18,DOOR-12]);
  assert.ok(pov.matrix.every(Number.isFinite));
  all.push({room,seat:q,mine:false,id:all.length+1});
}
const s=sim.shows[0],available=C.availability(sim,s.id).free.length;
assert.equal(available,41);
const pair=C.suggestSeats(sim,s.id,2);assert.deepEqual(pair,['C3','C4']);
C.blockSeats(sim,s.id,pair,true);
assert.equal(C.availability(sim,s.id).free.length,available-2);
assert.throws(()=>C.purchase(sim,s.id,pair),/khóa/);
C.blockSeats(sim,s.id,pair,false);
assert.throws(()=>C.purchase(sim,s.id,['C1','C1']),/khác nhau/);
assert.throws(()=>C.purchase(sim,s.id,pair,{price:1000}),/thay đổi/);
const order=C.purchase(sim,s.id,pair,{price:s.price});
assert.equal(order.amount,190000);
const upgraded=structuredClone(sim);
delete upgraded.expanded;
upgraded.shows=upgraded.shows.filter(q=>q.room<=3);
C.upgrade(upgraded);
assert.deepEqual(upgraded.orders,sim.orders);
assert.equal(upgraded.shows.length,216);
assert.deepEqual(C.upgrade(structuredClone(upgraded)),upgraded);
const wing=upgraded.shows.find(s=>s.room===4&&s.day===today&&s.time==='10:00');
const sample=C.purchase(upgraded,wing.id,['B5']);
assert.throws(()=>C.addSnacks(upgraded,sample.code,{pop:50}));
assert.throws(()=>C.addSnacks(upgraded,sample.code,{}));
assert.equal(C.addSnacks(upgraded,sample.code,{combo:1}),60000);
assert.equal(sample.amount,135000);
assert.equal(C.report(upgraded,today).food,60000);
assert.equal(C.report(upgraded,today).revenue,2050000);
C.cancelOrder(upgraded,sample.code);
assert.throws(()=>C.addSnacks(upgraded,sample.code,{combo:1}));
assert.equal(C.report(upgraded,today).revenue,1915000);
assert.equal(C.report(upgraded,today).food,0);
const qr=qrMatrix(order.code);assert.equal(qr.length,25);assert.ok(qr.every(a=>a.length===25&&a.every(b=>typeof b==='boolean')));
assert.throws(()=>C.purchase(sim,s.id,pair),/đặt/);assert.throws(()=>C.blockSeats(sim,s.id,pair,true),/đã bán/);
assert.throws(()=>C.review(sim,order.code,4),/vào rạp/);
assert.equal(C.report(sim,today).tickets,25);
assert.throws(()=>C.removeShow(sim,s.id),/đã bán/);
C.checkIn(sim,order.code.toLowerCase());assert.equal(C.report(sim,today).entered,20);
assert.throws(()=>C.checkIn(sim,order.code),/trước đó/);
assert.throws(()=>C.cancelOrder(sim,order.code),/trước khi/);
C.review(sim,order.code,5);assert.equal(sim.stars[s.film],5);
const other=C.purchase(sim,s.id,['A1']);C.cancelOrder(sim,other.code);
assert.equal(C.report(sim,today).revenue,1915000);
assert.ok(C.availability(sim,s.id).free.includes('A1'));assert.throws(()=>C.checkIn(sim,other.code),/hủy/);
assert.equal(C.recommendations(sim,'de men cuoc phieu luu')[0].id,4);
const day4=C.dateKey(3);assert.equal(C.fillDay(sim,day4),72);assert.equal(C.fillDay(sim,day4),0);
const day5=C.dateKey(4);
const movie=C.createFilm(sim,{title:'Bầu trời mới',duration:94,description:'Phiêu lưu',genre:'Hoạt hình',age:'P'});
const a=C.setShow(sim,{room:2,day:day5,time:'10:00',film:movie,price:85000});
assert.throws(()=>C.setShow(sim,{room:2,day:day5,time:'11:48',film:movie,price:70000}),/Trùng suất/);
const b=C.setShow(sim,{room:2,day:day5,time:'11:49',film:movie,price:70000});
C.setShow(sim,{...b,time:'14:15'});C.removeShow(sim,b.id);assert.equal(C.showBy(sim,b.id),undefined);
assert.equal(C.showBy(sim,a.id).film,movie);
const group=new Ensemble();
const dense=renderPeople(group,{people:true,occupants:all,density:2,detail:2,time:10});
assert.ok(dense.n>100000&&dense.idx.subarray(0,dense.n).every(i=>i<dense.vCount));
assert.ok(dense.positions.subarray(0,dense.vCount*3).every(Number.isFinite));
const testActors=opts=>renderPeople(group,{people:true,occupants:all.filter(o=>o.room===1&&o.seat==='E3'),density:1,detail:1,time:.9,...opts});
const withPeople=Buffer.from(software(img,{film:true,facade:true,actors:testActors({})}));
assert.notEqual(Buffer.compare(withPeople,still),0);
assert.equal(Buffer.compare(Buffer.from(software(img,{film:true,facade:true,actors:testActors({people:false})})),still),0);
const sampleCam=seatCamera(384,192,[-13,2.3,DOOR-4],[-12.05,2.18,DOOR-12]);
const atlas=cpuRenderer(data,{width:1152,height:2608,data:new Uint8ClampedArray(1152*2608*4).fill(255)});
const frame=new Uint8ClampedArray(1152*256*4);
const intro={canvas:{getContext(){return {getImageData(){return {data:frame};}};}},room:1};
const args={film:true,facade:false,actors:testActors({pointOfView:{room:1,seat:'C4'}})};
const before=Buffer.from(atlas(sampleCam,args));
assert.notEqual(Buffer.compare(before,Buffer.from(atlas(sampleCam,{...args,intro}))),0);
assert.equal(Buffer.compare(before,Buffer.from(atlas(sampleCam,args))),0);
console.log('Roles, orders, showtimes, ratings, QR codes, all 1104 routes, group animation and in-seat projection passed.');

// Walk each path in both directions, including crossing the front door.
import {Walker,allowed,nodes,center} from './web/lib/walking.mjs';
function finishMovement(p,dt=.045){
 for(let j=0;j<Math.ceil(45/dt)&&p.moving;j++)p.update(dt);
 assert.ok(!p.blocked&&!p.moving,'Could not reach destination');
}
for(const a of nodes)for(const b of nodes){
 const p=new Walker(false,a.key);
 if((a.level||1)!==(b.level||1)&&!['lift','escalator','stairs','arcade'].includes(b.key)){assert.ok(!p.navigate(b));continue;}
 if((a.key==='street')!==(b.key==='street')&&b.key!=='street'&&b.key!=='lobby'){
   assert.ok(!p.navigate(b));continue;
 }
 assert.ok(p.navigate(b),a.key+' -> '+b.key);
 finishMovement(p,.18);
 assert.ok(Math.hypot(p.x-b.x,p.z-b.z)<.05,a.key+' -> '+b.key);
}
for(const room of C.rooms){
 const x=center(room.id);
 assert.ok(!allowed(x,DOOR-.4,0));
 assert.ok(allowed(x,DOOR-.4,room.id));
 assert.ok(allowed(x,DOOR-.4,-1));
 assert.ok(!allowed(x,DOOR-.4,decks[roomFloor(room.id)-1].find(n=>n!==room.id)));
}
import {ShowClock,Admission,gates} from './web/lib/admission.mjs';
for(const [room,seat] of seats){
 const p=new Walker(false,'gate');
 p.setTicket(room,seat,false);
 assert.equal(p.target,null);
 p.setTicket(room,seat,true);
 assert.ok(!p.navigate(p.target));
 const portal=nodes.find(v=>v.room===room);
 if(roomFloor(room)>1){assert.ok(!p.navigate(portal));assert.ok(p.navigate(destination('lift')));finishMovement(p);p.changeFloor('lift',roomFloor(room));}
 assert.ok(p.navigate(portal));finishMovement(p,.28);
 const clock=new ShowClock(today),line=new Admission(clock);
 const o={checked:true,snapshot:{room,day:today,time:'10:00'},show:'X',code:'F'};
 assert.ok(!line.join(p,o));clock.wait(o.snapshot);
 assert.ok(!line.join(p,{...o,checked:false}));
 assert.ok(!line.join(p,{...o,snapshot:{...o.snapshot,room:room%7+1}}));
 assert.ok(line.join(p,o));assert.ok(!line.enter(p,o));
 for(let i=0;i<45;i++)line.step(.22,p,o);
 assert.ok(line.ready);assert.equal(p.inside,0);assert.ok(p.z>=LIMIT);
 assert.ok(line.enter(p,o));
 for(let i=0;i<15;i++)line.step(.22,p,o);
 assert.equal(p.inside,room);
 assert.ok(p.navigate(p.target));
 finishMovement(p,room%2?.048:.35);
 assert.ok(p.sitDown());
 finishMovement(p);
 assert.ok(p.seated);
 p.stand();
 finishMovement(p);
 assert.ok(p.current==='chair'&&!p.navigate(nodes[0]));
 assert.ok(p.navigate({x:center(room),z:DOOR-.68}));finishMovement(p);
 assert.ok(line.cross(p,room,true));
 for(let i=0;i<15;i++)line.step(.22,p,o);
 assert.equal(p.inside,0);
 clock.now=gates(o.snapshot).close;
 assert.ok(!line.join(p,o));
 if(roomFloor(room)>1){assert.ok(p.upper);assert.ok(p.navigate(destination('lift')));finishMovement(p);p.changeFloor('lift',1);}
 assert.ok(p.navigate(nodes[0]));
 finishMovement(p,.14);
 assert.equal(p.current,'kiosk');
}
const lounge=new Walker(false,'rest');
lounge.rest();finishMovement(lounge);assert.ok(lounge.seated&&lounge.resting);
lounge.stand();finishMovement(lounge);assert.ok(!lounge.seated);
console.log('Passed lobby routes, eighteen admission zones, all 1104 seats, lounge, food sales and saved ticket migration.');

import {stamp,fitFrame} from './web/lib/projection.mjs';
assert.equal(stamp(NaN),'--:--');
assert.equal(stamp(70.8),'01:10');assert.equal(stamp(7209.9),'2:00:09');
assert.ok(html.includes('id="localVideo"')&&html.includes('id="playNow"'));
for(const {id} of C.rooms){
 for(const [w,h] of [[1280,720],[600,1000],[1920,300]]){
  const [x,y,width,height]=fitFrame(id,w,h);
  assert.ok(x>=0&&y>=0&&Math.abs(2*x+width-1152)<.01&&Math.abs(2*y+height-256)<.01);
  const screen=(vipRoom(id)?9.87:10.82)/2.68;
  assert.ok(Math.abs(screen*(width/1152)/(height/256)-w/h)<.0001);
 }
 const p=C.seatPosition(id,'B5');
 const cameraInHall=seatCamera(360,248,[p.x,p.y+1.69,p.z-.23],[C.roomX(id),2.18,DOOR-12]);
 const opts={film:true,facade:false,upper:roomFloor(id)>1,lower:roomFloor(id)===1};
 const unlit=Buffer.from(atlas(cameraInHall,opts));
 assert.notEqual(Buffer.compare(unlit,Buffer.from(atlas(cameraInHall,{...opts,intro:{...intro,room:id}}))),0);
 assert.equal(Buffer.compare(unlit,Buffer.from(atlas(cameraInHall,opts))),0);
}
console.log('All eighteen screen textures, local movie framing, playback time, and projector reset passed.');


import {Conversation} from './web/lib/dialogue.mjs';
import {buyers,snackBuyers,counters,positionAt} from './web/lib/cast.mjs';
import {categories} from './web/lib/menu.mjs';
import {previous} from './web/lib/catalog.mjs';
assert.equal(seats.filter(([room,q])=>C.isVIP(room,q)).length,264);
const fresh=C.newData(),allMovies=fresh.films;
assert.equal(new Set(fresh.shows.slice(0,72).map(s=>s.film)).size,40);
assert.equal(new Set(allMovies.flatMap(f=>f.genre.split(', '))).size,31);
for(const genre of ['Kinh dị','Tình cảm','Hoạt hình'])assert.equal(allMovies.filter(f=>f.genre.includes(genre)).length,7);
assert.equal(new Set(allMovies.flatMap(f=>f.clips.map(c=>c.id))).size,64);
for(const f of allMovies)assert.ok(f.clips.length>0&&f.clips.every(c=>/^[\w-]{11}$/.test(c.id)));
assert.deepEqual(Object.keys(categories).map(k=>C.snacks.filter(i=>i.category===k).length),[6,10,6,4]);
for(const key of Object.keys(counters)){
  const staff=new Walker(true,'kiosk');
  assert.ok(staff.navigate(positionAt(key,true)));finishMovement(staff);assert.equal(staff.current,key);
}
const makeConversation=(station,employee,turn,ticket=null)=>new Conversation({station,employee,turn,ticket,read:()=>fresh,change:fn=>fn(fresh),onAction:()=>{}});
const select=(chat,label)=>{
 const i=chat.choices.findIndex(c=>label.test(c.label));
 assert.ok(i>=0,chat.choices.map(c=>c.label).join('|')+' wanted '+label);chat.choose(i);
};
const customer=makeConversation('kiosk',false,0);
customer.type('Mình muốn mua vé');
select(customer,/^2 vé/);customer.choose(0);customer.choose(0);select(customer,/^VIP/);
customer.choose(0);customer.choose(0);customer.choose(0);
assert.equal(customer.choices[0].kind,'commit');
customer.type('Xác nhận mua');assert.ok(!customer.result);
customer.choose(0);assert.equal(customer.result.amount,190000);
const guest=customer.result;
const originalRevenue=C.report(fresh,today).revenue;
assert.throws(()=>C.counterSale(fresh,{request:guest.request,bag:{drink:1}}));
const firstOrder=C.counterSale(fresh,{link:guest.code,bag:{blanket:1,drink:2,help:1}});
const t=firstOrder.services.find(x=>x.kind==='blanket');
assert.equal(C.serviceStep(fresh,firstOrder.code,t.id,0).step,1);
assert.throws(()=>C.cancelOrder(fresh,firstOrder.code));
assert.throws(()=>C.serviceStep(fresh,firstOrder.code,t.id,0));
assert.equal(C.serviceStep(fresh,firstOrder.code,t.id,1).step,2);
assert.equal(C.report(fresh,today).revenue-originalRevenue,firstOrder.serviceAmount+firstOrder.foodAmount);
const gateChat=makeConversation('gate',false,0,guest);gateChat.choose(0);gateChat.choose(0);
assert.ok(guest.checked);
for(const station of ['food','kiosk']){
 const list=station==='food'?snackBuyers:buyers;
 for(let i=0;i<list.length;i++){
   const c=makeConversation(station,true,i);c.choose(0);
   if(station==='food')c.choose(i%2?0:1);
   else{
     select(c,/ưu tiên/);c.choose(0);select(c,vipRoom(c.show.room)?/^VIP/:/^Thường/);
     c.choose(0);c.choose(0);
   }
   if(i%2===0){c.choose(0);if(c.choices[0].kind!=='commit')c.choose(0);}
   assert.equal(c.choices[0].kind,'commit',c.messages.at(-1).text);
   c.choose(0);assert.ok(c.result&&c.result.buyer===list[i].name,c.messages.at(-1).text);
 }
}
assert.equal(C.soldAtCounter(fresh,today).length,buyers.length+snackBuyers.length);
const agent=makeConversation('gate',true,0);agent.choose(0);agent.choose(0);assert.ok(agent.result?.scannedByStaff);
const old=C.newData();
old.films=old.films.slice(0,8).map((f,i)=>({...f,title:previous[i],duration:95}));
delete old.decks;delete old.catalog;delete old.wings;delete old.balcony;old.shows=old.shows.filter(s=>s.room<6);
for(const s of old.shows){s.film=1+((C.slots.indexOf(s.time)+(s.room-1)*3)%8);for(const o of C.sold(old,s.id))o.snapshot.film=s.film;}
const legacyTicket=C.purchase(old,old.shows[0].id,['A1']);
C.upgrade(old);
assert.equal(old.shows.length,216);assert.equal(C.filmBy(old,legacyTicket.snapshot.film).title,previous[0]);assert.equal(old.films.filter(f=>!f.archived).length,40);
assert.deepEqual(C.upgrade(structuredClone(old)),old);
for(const room of C.rooms){
 const staff=new Walker(true,'hall'+room.id),line=new Admission(new ShowClock());
 staff.update(1,0,-1);assert.ok(staff.z>=LIMIT);
 assert.ok(line.cross(staff,room.id,false));line.step(2.6,staff);
 staff.update(1,0,1);assert.ok(staff.z<DOOR);
 assert.ok(line.cross(staff,room.id,true));line.step(2.6,staff);assert.equal(staff.inside,0);
 const array=renderPeople(new Ensemble(),{pilot:{walker:staff,first:true,admission:line},doors:true,people:false,occupants:[],detail:1,time:0});
 assert.ok(array.positions.subarray(0,array.vCount*3).every(Number.isFinite));
}
console.log('Verified trailer IDs, genres, 18 counter scenarios, services, manual doors, role routes and legacy data.');

// Regression tests for the street, the manual front door and all floors.
import {remember,conversationsPanel,reviewPair} from './web/lib/reviews.mjs';
import {films as programFilms} from './web/lib/catalog.mjs';
import {bays,readPass,atCar,ring,crossings,outdoorWalk,wrap} from './web/lib/grounds.mjs';
import {parkingDesk} from './web/lib/parking.mjs';
import {carsAt} from './web/lib/streets.mjs';
import {shortest,smoothTurn,speeds} from './web/lib/turn.mjs';
import {visitors,exchanges} from './web/lib/visitors.mjs';
import {overShoulder,atEye} from './web/lib/wayfinding.mjs';
import {wallFraction,wallsOf,visibleFrom,peopleFraction} from './web/lib/walls.mjs';
import {rideLens,drawRide,travelTime} from './web/lib/transit.mjs';
import {giveWay} from './web/lib/walking.mjs';
import {Pilot} from './web/lib/control.mjs';
import {pointOnFloor,DECK,SKY,SKY_STAFF,destination,floorAt} from './web/lib/walking.mjs';
{
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 const make=(role='viewer')=>new Pilot({admin:role==='admin',employee:role==='staff',start:'street',profile:0,
   active:()=>true,send:k=>{calls.push(k);},redraw:()=>{},notify:msg=>{throw Error(msg);}});
 const calls=[];
 function advance(pilot,n=250){
   for(let j=0;j<n&&pilot.moving;j++){
     pilot.joystickStep(.09);
     assert.ok(pilot.prompt.length>=3);
   }
   assert.ok(!pilot.moving,'did not settle at '+pilot.walker.to);
 }
 for(const mode of ['first','follow','near','wide','all']){
   const driver=make(),p=driver.walker;
   p.mode=mode;
   const prev=p.viewAngle;
   driver.look(260,31,'mouse');
   const yaw=p.viewAngle;
   assert.ok(yaw-prev>.49&&yaw-prev<.8&&p.tilt>.05);
   for(let n=0;n<12;n++)driver.joystickStep(.033);
   assert.equal(p.viewAngle,yaw,'drag continued after release');
   for(let n=0;n<130;n++)driver.look(-2,0,'mouse');
   assert.ok(Math.abs(prev-p.viewAngle)<1e-8);
   const a=p.camera(1280,720);
   assert.ok(a.scale>1&&Number.isFinite(a.pitch));
   driver.destroy();
 }
 {
   const driver=make(),p=driver.walker;
   driver.look(80,0,'lock');
   const begin=p.gaze;
   driver.joy=[0,-1];driver.joystickStep(.078);
   driver.look(40,-20,'lock');driver.joystickStep(.078);
   driver.release();
   assert.ok(p.gaze>begin&&p.x>0&&p.z<32.8);
   assert.ok(Math.abs(lookRate('mouse',2)-lookRate('mouse',0))>.002);
   assert.ok(orbitRate(1280,'mouse',1)<.005&&orbitRate(1280,'mouse',1)>orbitRate(1280,'mouse',4));
   driver.destroy();
 }
 for(const role of ['viewer','staff','admin']){
   const driver=make(role),p=driver.walker;
   assert.ok(p.outside&&p.z>32&&p.dir===0);
   driver.command('go-kiosk');advance(driver);
   assert.ok(p.outside&&p.atDoor&&driver.prompt[0]==='openFront');
   for(let t=0;t<25;t++)driver.joystickStep(.08);
   assert.ok(p.outside);
   driver.command('use');driver.joystickStep(.4);
   assert.ok(driver.doorOpen>0&&p.outside);
   advance(driver);assert.ok(!p.outside&&p.current==='kiosk'&&driver.doorOpen===0);
   if(role!=='admin'){assert.equal(driver.prompt[0],'talk');driver.command('use');assert.equal(calls.pop(),'talk');}
   driver.command('go-lift');advance(driver);
   assert.equal(p.current,'lift');driver.command('use');advance(driver);
   assert.ok(p.upper&&p.access===(role==='viewer'?SKY:SKY_STAFF)&&p.y===DECK);
   driver.command('go-view');advance(driver);
   assert.equal(p.current,'view');assert.ok(!p.navigate(destination('hall1')));
   driver.command('go-lift');advance(driver);driver.command('use');advance(driver);
   assert.ok(!p.upper&&p.access===(role==='viewer'?0:-1));
   driver.command('go-street');advance(driver);
   assert.ok(p.atDoor&&!p.outside);
   driver.command('use');advance(driver);
   assert.ok(p.outside&&!p.atDoor);
   driver.destroy();
 }
 for(const mode of ['wide','near','first','all','follow']){
   for(const [code,sx,sz] of [['KeyA',-1,0],['KeyD',1,0],['KeyW',0,-1],['KeyS',0,1],['ArrowDown',0,1]]){
     const driver=make(),p=driver.walker;driver.command('view-'+mode);p.z=14.2;
     p.gaze=p.dir=mode==='all'?0:.47;
     const yaw=p.viewAngle,c=Math.cos(yaw),d=Math.sin(yaw);
     // Interrupt even a pending half turn from a previously cancelled route.
     driver.follow=p.gaze+Math.PI;
     driver.key({code,preventDefault(){}});
     for(let i=0;i<40;i++)driver.joystickStep(.016);
     driver.releaseKey({code});advance(driver);
     const dx=p.x, dz=p.z-14.2;
     assert.ok(dx*(sx*c-sz*d)+dz*(sx*d+sz*c)>1.9,mode+' '+code);
     assert.ok(Math.abs(shortest(p.viewAngle-yaw))<1e-6);
     assert.ok(Math.abs(shortest(p.dir-yaw))<.29);
     driver.joy=[-sx,-sz];for(let i=0;i<8;i++)driver.joystickStep(.08);
     driver.release();advance(driver);
     assert.ok(Math.hypot(p.x,p.z-14.2)<.17&&Math.abs(shortest(p.viewAngle-yaw))<1e-6);
     driver.destroy();
   }
 }
 {
   const driver=make(),p=driver.walker;
   driver.look(100,0);advance(driver);
   assert.ok(Math.abs(p.gaze-.11)<.001);
   driver.joy=[0,-1];driver.look(-150,0);
   for(let j=0;j<27;j++)driver.joystickStep(.045);
   driver.release();advance(driver);
   assert.ok(Math.abs(p.gaze+.055)<.001&&p.z<30);
   const yaw=p.gaze;
   assert.ok(p.navigate({x:p.x,z:p.z+2},'point'));advance(driver);
   assert.ok(Math.abs(yaw-p.gaze)<1e-6&&Math.abs(shortest(p.dir-yaw))<.32);
   for(let j=0;j<12;j++){driver.look(500,0);advance(driver);}
   assert.ok(Math.abs(shortest(p.gaze-yaw-6.6))<1e-5);
   driver.destroy();
 }
 const stop=make();
 stop.joy=[0,-1];for(let i=0;i<210;i++)stop.joystickStep(.04);
 assert.ok(stop.walker.outside&&stop.walker.atDoor);
 stop.release();stop.command('use');advance(stop);assert.ok(!stop.walker.outside);
 stop.destroy();
 const p=new Walker();
 for(const upper of [false,true]){
   if(upper)p.changeFloor();
   for(const a of [-3,-1.44,-.52,0,.73,Math.PI/2,2.51]){
      p.gaze=a;
      const c=p.camera(1000,600),v=camera(1000,600,c),x=p.x+1.25,z=p.z-1.8;
      const q=pointOnFloor(c,...v.at(x,p.upper?DECK:floorAt(x,z),z));
      assert.ok(Math.hypot(q.x-x,q.z-z)<.001);
   }
 }
 {
   const driver=make(),w=driver.walker,desk=parkingDesk();
   assert.equal(w.turnLevel,0);assert.equal(w.mode,'follow');
   driver.command('ambient');assert.ok(!driver.chatOn);driver.command('ambient');
   assert.equal(bays.length,20);
   assert.throws(()=>desk.act('pickBay','A02',driver));
   driver.command('go-parking');advance(driver,450);
   assert.equal(driver.prompt[0],'park');
   assert.throws(()=>desk.act('leaveVehicle','A01',driver));
   desk.act('pickType','bike',driver);
   desk.act('pickBay','A02',driver);desk.act('leaveVehicle','A02',driver);
   assert.ok(desk.pass&&driver.pass.id==='A02'&&driver.pass.type==='bike');
   assert.deepEqual(readPass(JSON.stringify(driver.pass)),desk.pass);
   assert.equal(readPass(JSON.stringify({...driver.pass,id:'A01'})),null);
   assert.throws(()=>desk.act('takeVehicle',desk.pass.serial,driver));
   driver.command('go-car');advance(driver);
   assert.ok(atCar(w,desk.pass));assert.equal(driver.prompt[0],'park');
   desk.act('takeVehicle',desk.pass.serial,driver);assert.equal(driver.pass,null);
   driver.command('go-lobby');advance(driver,500);assert.ok(w.outside&&w.atDoor);
   driver.destroy();
 }
 {
   const driver=make(),w=driver.walker;
   driver.command('go-tour');advance(driver,1500);
   assert.ok(w.outside&&w.atDoor);driver.destroy();
 }
 {
   const driver=make(),w=driver.walker;
   const visit={code:'VISIT',show:'T',snapshot:{room:7,day:today,time:'10:00'},seats:['D5'],checked:true};
   driver.sync(visit,'Mùi Phở','D5');
   function walk(cmd,expected){
     driver.command(cmd);advance(driver,500);
     assert.equal(driver.prompt[0],expected,cmd+' at '+w.current+' → '+driver.prompt.join(' / '));
   }
   walk('go-chair','openFront');walk('use','ride');assert.equal(w.level,1);
   walk('use','wait');assert.equal(w.level,2);assert.equal(w.current,'hall7');
   driver.admission.clock.wait(visit.snapshot);
   walk('use','enterHall');walk('use','go-chair');assert.equal(w.inside,7);
   walk('use','sit');walk('use','eyes');walk('stand','sit');
   walk('approachExit','go-chair');walk('leaveHall','queue');
   assert.ok(w.upper&&w.access===SKY);
   walk('go-parking','ride');walk('use','openFront');
   assert.ok(w.atDoor&&!w.outside&&w.level===1);
   walk('use','park');assert.ok(w.outside);driver.destroy();
 }
 // Manual boarding on every leg, including a two-stage stair trip.
 for(const {key} of stations){
   const driver=make(),w=driver.walker;
   const move=cmd=>{driver.command(cmd);advance(driver,580);};
   move('go-hall16');move('use');assert.equal(w.current,'lift');
   if(key!=='lift')move('go-'+key);
   assert.equal(w.level,1);assert.equal(w.current,key);
   for(const level of key==='lift'?[3]:[2,3]){
     assert.equal(driver.prompt[1],'Lên tầng '+level);
     move('use');assert.equal(w.level,level);
   }
   assert.equal(w.current,'hall16');
   move('go-kiosk1');if(key!=='lift')move('go-'+key);
   for(const level of key==='lift'?[1]:[2,1]){
     assert.equal(driver.prompt[1],'Xuống tầng '+level);
     move('use');assert.equal(w.level,level);
   }
   assert.equal(w.current,'kiosk');driver.destroy();
 }
 for(const room of [8,9]){
   const driver=make(),w=driver.walker;
   const order={code:'TEST'+room,show:'S'+room,snapshot:{room,day:today,time:'10:00'},seats:['D4'],checked:true};
   driver.sync(order,'Tử Chiến Trên Không','D4');
   const move=cmd=>{driver.command(cmd);advance(driver,550);};
   move('go-chair');move('use');assert.equal(w.current,'lift');
   move('go-escalator');assert.equal(w.current,'escalator');assert.equal(driver.prompt[0],'rideEsc');
   driver.joystickStep(.5);assert.ok(!w.upper&&!driver.busy);
   driver.command('use');driver.joystickStep(3.2);
   assert.ok(driver.riding&&!w.upper);advance(driver);
   assert.equal(w.current,'hall'+room);assert.ok(w.upper);
   driver.admission.clock.wait(order.snapshot);move('use');move('use');
   assert.equal(w.inside,room);move('go-chair');move('sit');assert.ok(w.seated);
   move('stand');move('approachExit');move('leaveHall');assert.equal(w.level,2);
   move('go-escalator');driver.command('rideEsc');assert.ok(driver.riding);
   if(room===8)driver.command('skipRide');
   advance(driver);assert.equal(w.current,'escalator');assert.equal(w.level,1);
   driver.destroy();
 }
 delete globalThis.window;delete globalThis.document;
 console.log('Verified all three roles, manual entry and exit, box office, lift, all floors and heading-relative controls.');
}

{
 assert.ok(smoothTurn(0,Math.PI,2,speeds[0].yaw)<.28);
 assert.ok(smoothTurn(3.1,-3.1,.02,speeds[0].yaw)>3.1);
 for(const s of crossings){
   const q=ring(s),v=ring(s+7);
   assert.ok(outdoorWalk(q.x,q.z)&&!outdoorWalk(v.x,v.z));
   const traffic={cars:[{s:wrap(s-12),direction:1}],time:0};
   for(let i=0;i<50;i++)carsAt(traffic,i/10,q);
   assert.ok(Math.abs(wrap(s-traffic.cars[0].s)-5.53)<.01);
   const before=traffic.cars[0].s;
   carsAt(traffic,5.3,null);assert.ok(wrap(traffic.cars[0].s-before)>1);
 }
 for(const film of programFilms)assert.ok(reviewPair(film.title,0,0)?.length===4,film.title);
 const w=new Walker(false,'street'),dialogue=exchanges(0,0,'Mùi Phở');
 assert.ok(dialogue[0].film==='Mùi Phở'&&dialogue[0].body.includes('tô phở')&&dialogue[0].positive&&!dialogue[1].positive);
 for(const venue of ['street','lobby','sky']){
   const at=time=>visitors(time,w,2,['Mùi Phở','A'],'B');
   const group=at(1),reply=at(6);
   assert.ok(group.length>=6&&group.length%2===0,venue+' group count '+group.length);
   assert.ok(group.filter(g=>g.group%2===0).every(g=>g.film==='B'));
   const first=group.find(q=>q.line&&q.group===0),next=reply.find(q=>q.line&&q.group===0);
   assert.ok(first&&first.line.positive&&next&&!next.line.positive&&first.id!==next.id,venue);
   const threads=[];
   remember(threads,[{speaker:first},{speaker:next}],venue);
   assert.equal(threads.length,1);assert.equal(threads[0].number,1);
   assert.ok(conversationsPanel(threads,s=>s).includes(next.line.body));
   assert.ok(at(9).some(q=>q.walk>0));
   for(let time=0;time<100;time+=.71)for(const q of at(time)){
     assert.ok(allowed(q.x,q.z,w.access),'invalid visitor position '+venue+' '+JSON.stringify(q));
   }
   if(venue==='street'){w.x=0;w.z=7;}else if(venue==='lobby')w.changeFloor();
 }
 console.log('Verified guided return trip to Cinema 07, parking, road loop, crossings, turn rates and alternating guest conversations.');
}

// Verify lens clearance for a full rotation across the public walk areas.
{
 const w=new Walker(false,'lobby'),b=new Ensemble();
 const scenarios=[[0,10.53,0],[-43.92,-3,0],[0,DOOR-14.62,0],[42.19,.855,0],[-42.18,8.9,0],
   [0,.842,0],[5,7.01,0],[2.77,7.016,0],[0,8.98,0],[-3.63,DOOR-7.55,-1],[17.15,LIMIT,-1],
   ...C.rooms.flatMap(({id})=>[[center(id),DOOR-.137,id],[center(id)+4.8,DOOR-11.2,id]])];
 for(const [x,z,r] of scenarios){
   Object.assign(w,{x,z,inside:Math.max(0,r),upper:r<0,y:r===-1?DECK:floorAt(x,z),mode:'follow'});
   for(const [W,H] of [[3840,896],[480,920]]){
     for(let i=0;i<36;i++){
       w.gaze=i*Math.PI/18;
       const lens=overShoulder(w,W,H),[ex,,ez]=lens.eye;
       assert.equal(wallFraction(wallsOf(w),x,z,ex-x,ez-z,.108),1,'lens obstructed at '+[x,z,r,i]);
       assert.ok(lens.near*Math.hypot(1,W/(2*lens.focal),H/(2*lens.focal))<=.105);
       if(Math.hypot(ex-x,ez-z)<.67)assert.ok(lens.hideBody);
     }
   }
 }
 w.place('street');w.gaze=0;w.mode='follow';
 const free=overShoulder(w,960,600);
 const guest={x:w.x+(free.eye[0]-w.x)*.2,z:w.z+(free.eye[2]-w.z)*.2,y:w.y,id:6,dir:1};
 const drive={walker:w,behind:true,immersive:true,lensFrame:{w:960,h:600,dt:.05},admission:{}};
 const renderWith=guests=>renderPeople(b,{pilot:drive,guests,controlled:w.body,time:0,people:false,detail:1,doors:true,occupants:[],outside:true});
 renderWith([guest]);assert.ok(drive.lens.hideBody);
 const blocked=drive.arm;assert.ok(blocked<1.2&&drive.crowd.length===1);
 const [xx,yy,zz]=drive.lens.eye;
 assert.ok(Math.hypot(xx-guest.x,zz-guest.z)>.54);
 renderWith([]);assert.ok(drive.arm>blocked&&drive.arm<blocked+.3&&drive.extending);
 assert.ok(giveWay(w,{...guest,x:w.x,z:w.z}).z!==undefined);
 for(const z of [0,.17,.461,.861,1.06]){
   const q=giveWay(w,{x:w.x+.01,y:w.y,z:w.z-z});
   assert.ok(q&&Math.hypot(w.x-q.x,w.z-q.z)>.99);
 }
 w.place('lobby');w.x=2.7;w.z=5.45;w.gaze=0;
 const eye=atEye(w,850,600),friend={x:w.x,y:w.y,z:2};
 assert.ok(visibleFrom(w,eye,friend,[]));
 assert.ok(!visibleFrom(w,eye,friend,[{...friend,z:3.7}]));
 assert.ok(!visibleFrom(w,eye,{...friend,x:13,z:DOOR-5},[]));
 assert.ok(peopleFraction([{...friend,z:3.7}],w.x,w.y+1.64,w.z,0,0,-4)<1);
 for(const kind of ['lift','escalator','stairs'])for(const up of [false,true]){
   const state={kind,up,t:0},W=256,H=160;
   let first;
   for(const ratio of [.02,.5,.95]){
     state.t=ratio*travelTime(state);
     const lens=rideLens(W,H,state),actors=drawRide(b,state);
     assert.ok(actors.section.ride&&actors.crowd.length>=2);
     for(const q of actors.crowd)assert.ok(Math.hypot(q.x-lens.eye[0],q.z-lens.eye[2])>.68);
     const frame=software(lens,{actors,film:true,lower:true});
     let gaps=0;for(let j=3;j<frame.length;j+=4)if(!frame[j])gaps++;
     assert.ok(gaps===0,'holes on '+[kind,ratio,up,gaps]);
     if(!first)first=Buffer.from(frame);else assert.ok(!first.equals(Buffer.from(frame)));
   }
 }
 const legacy=C.newData();delete legacy.decks;delete legacy.balcony;
 legacy.shows=legacy.shows.filter(s=>s.room<=7);
 const saved=structuredClone(legacy.shows);
 C.upgrade(legacy);assert.deepEqual(legacy.shows.filter(s=>s.room<=7),saved);
 assert.equal(legacy.shows.length,216);assert.deepEqual(C.upgrade(structuredClone(legacy)),legacy);
 console.log('Verified both directions of three rides, guided seats in halls 08/09, passenger clearance, full camera sweeps and preserved schedules.');
}

{
 const batch=new Ensemble();
 for(const room of [1,4,8,9]){
    const twoLevels=[1,4,8,9].map((id,i)=>({room:id,id:i+1,seat:'D4'}));
    const crowd=renderPeople(batch,{time:1,doors:false,close:true,picking:room,people:true,detail:2,occupants:twoLevels});
    assert.equal(crowd.crowd.length,1);
    assert.equal(crowd.crowd[0].id,twoLevels.find(q=>q.room===room).id);
    assert.equal(crowd.section.hall,room);
 }
 for(const {id,cols,rows} of C.rooms){
    const seats=C.seatsOf(id);
    for(const [W,H] of [[375,489],[1312,548],[1920,731]]){
      const scale=Math.min((W-15)/(cols+(cols===8?2.8:2.3)),H/(rows*1.35+.55),92);
      const cam=camera(W,H,{x:C.roomX(id),y:1.05+(rows-1)*.0725,z:DOOR-1.04-3*C.rowPitch,yaw:0,pitch:1.11,scale});
      const points=[],size=Math.min(44,scale*.79);
      for(const seat of seats){
         const p=C.seatPosition(id,seat),[x,y]=cam.at(p.x,p.y+.83,p.z+.12);
         assert.ok(Math.min(x,y,W-x,H-y)>=size/2);
         assert.ok(points.every(q=>Math.hypot(q.x-x,q.y-y)>size));
         points.push({x,y});
      }
    }
 }
 console.log('Verified seat picker bounds, spacing and isolation between stacked halls.');
}

import {entranceGeometry} from './web/lib/architecture.mjs';
assert.equal(new Set(decks.flat()).size,18);
for(const level of levels){
 const halls=decks[level-1];
 assert.equal(halls.length,6);
 assert.equal(halls.filter(vipRoom).length,2);
 const group=new Ensemble();group.begin();
 entranceGeometry(group,{walking:true,level,lobby:true,first:false,open:0});
 const walls=Array.from({length:group.vCount},(_,i)=>Array.from(group.positions.slice(i*3,i*3+3)));
 for(const room of halls){
   const cx=C.roomX(room),category=C.category(room);
   assert.equal(roomAt(cx,level),room);
   for(const side of [-1,1]){
      assert.ok(walls.some(([x,y,z])=>Math.abs(z-DOOR)<.64&&y>=5.45&&(x-cx)*side>5.5&&(x-cx)*side<6.46));
      assert.ok(walls.some(([x,y,z])=>Math.abs(z-DOOR)<.64&&y>=5.45&&Math.abs(x-cx-1.613*side)<.055));
   }
   const show=fresh.shows.find(s=>s.room===room);
   const [q]=C.suggestSeats(fresh,show.id,1,category);
   assert.ok(q);
   assert.equal(C.quote(fresh,show,[q]).total,show.price+(vipRoom(room)?20000:0));
   assert.equal(C.ticketPrice(fresh,show),C.quote(fresh,show,[q]).total);
   assert.deepEqual(C.suggestSeats(fresh,show.id,1,vipRoom(room)?'Thường':'VIP'),[]);
   assert.ok(C.seatsOf(room).every(q=>C.tier(room,q)===category));
 }
 const access=level===1?0:SKY;
 for(let x=-42;x<=42;x+=.25)for(let z=LIMIT+.1;z<=-.62;z+=.2)
   assert.ok(allowed(x,z,access),'Narrow point at '+[level,x,z]);
 for(const stop of stations)assert.ok(!allowed(stop.x,8.18,access));
}
// v7 data has 9 halls. Preserve old ticket totals, tiers and locked seats.
{
 const d=C.newData();d.shows=d.shows.filter(s=>s.room<=9);delete d.decks;
 const s=d.shows.find(s=>s.room===5);C.blockSeats(d,s.id,['A1'],true);
 const order=C.purchase(d,s.id,['D2']);order.pricing={base:75000,extra:20000,regular:[],vip:['D2'],total:95000};order.amount=95000;
 const before=structuredClone(d);C.upgrade(d);
 assert.deepEqual(d.shows.filter(s=>s.room<=9),before.shows);assert.deepEqual(d.orders,before.orders);
 assert.equal(C.soldVIP(order),1);assert.equal(d.shows.length,216);
 assert.deepEqual(C.upgrade(structuredClone(d)),d);
}
console.log('18 door assemblies, continuous circulation space, separate room prices, 3-level routes and existing tickets verified.');

import {roomLight} from './web/lib/layout.mjs';
// Exercise the actual room shell and actor batch used by "Xem từ ghế".
// Isolated projector tests cannot detect missing per-room lighting.
for(const {id} of C.rooms){
 assert.match(roomLight(id),/^#[0-9a-f]{6}$/i);
 const batch=new Ensemble();
 for(const seat of ['A1','C4',C.seatsOf(id).at(-1)]){
   const p=C.seatPosition(id,seat),eye=[p.x,p.y+1.69,p.z-.23];
   const lens=seatCamera(248,162,eye,[C.roomX(id),2.18,DOOR-12]);
   const actors=renderPeople(batch,{pointOfView:{room:id,seat},picking:id,close:true,doors:false,people:true,time:0,occupants:[],detail:2,density:1});
   assert.equal(actors.section.hall,id);
   const image=software(lens,{film:true,actors,upper:roomFloor(id)>1,lower:roomFloor(id)===1});
   let gaps=0;for(let j=3;j<image.length;j+=4)if(!image[j])gaps++;
   assert.equal(gaps,0,'Seat camera leaks in '+[id,seat]);
 }
}
console.log('Verified actual seat cameras and interior lighting in all 18 halls.');

import {lookRate,orbitRate} from './web/lib/turn.mjs';
import {block,plots} from './web/lib/district.mjs';
import {neighborhood} from './web/lib/neighborhood.mjs';
import {roadDistance,perimeter} from './web/lib/grounds.mjs';
import {solids} from './web/lib/architecture.mjs';
{
 assert.equal(plots.length,33);
 assert.equal(new Set(plots.map(h=>h.side)).size,4);
 const w=new Walker(false,'street');
 for(const h of plots){
   const [a,b,c,d]=h.obstacle;
   assert.ok(a>=block.left&&b<=block.right&&c>=block.back&&d<=block.front);
   assert.ok(h.top<11&&Math.hypot(h.s,h.c)===1);
   assert.ok(roadDistance(h.x,h.z)>11.6&&wallsOf(w).includes(h.obstacle));
   if(h.side==='front')assert.ok(a>20||b< -20);
   for(const t of plots.slice(h.id+1)){
     const [x,y,z,u]=t.obstacle;
     assert.ok(b<=x||a>=y||d<=z||c>=u,'overlap '+[h.id,t.id]);
   }
 }
 const m=new Ensemble();neighborhood(solids(m));
 assert.ok(m.vCount>5000&&m.vCount<55000);
 assert.ok(m.positions.subarray(0,3*m.vCount).every(Number.isFinite));
 assert.ok(m.idx.subarray(0,m.n).every(n=>n<m.vCount));
 for(let n=0;n<120;n++){
   const {x,z}=ring(perimeter*n/120,6.8);
   Object.assign(w,{x,z,y:floorAt(x,z),zoom:.68,mode:'follow'});
   for(let j=0;j<36;j++){
     w.gaze=Math.PI*j/18;
     const {eye:[a,,b]}=overShoulder(w,1440,810);
     assert.equal(wallFraction(wallsOf(w),x,z,a-x,b-z,.108),1);
   }
 }
 console.log('33 houses, clear entrance, 4320 perimeter camera positions, continuous and drag look verified.');
}

import {bindMouseLook} from './web/lib/mouse.mjs';
{
 const w=new Walker(false,'street');
 const initial=overShoulder(w,1440,810);
 for(let i=1;i<=90;i++){
   w.gaze=i*Math.PI/45;
   assert.equal(overShoulder(w,1440,810).focal,initial.focal);
 }
 const doc=globalThis.document=new EventTarget();
 globalThis.window=new EventTarget();
 const scene={},turns=[];
 const sim={playing:true,first:true,dialog:false,look:(...motion)=>turns.push(motion),notify:()=>{}};
 const send=(type,props)=>doc.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props));
 const toggle=()=>send('keydown',{code:'KeyL',key:'l'});
 doc.body={classList:{toggle:()=>{}}};
 const state=bindMouseLook(scene,sim,()=>{});
 toggle();assert.ok(state.locked());
 send('mousemove',{clientX:78,clientY:30,movementX:4,movementY:8});
 send('mousemove',{clientX:93,clientY:22,movementX:1,movementY:2});
 assert.deepEqual(turns.pop(),[15,-8,'lock']);
 send('keydown',{key:'Escape',code:'Escape'});assert.ok(!state.locked());
 doc.exitPointerLock=()=>{doc.pointerLockElement=null;send('pointerlockchange');};
 scene.requestPointerLock=()=>{doc.pointerLockElement=scene;send('pointerlockchange');};
 toggle();assert.ok(state.locked());
 send('mousemove',{clientX:93,clientY:22,movementX:48,movementY:-12});
 assert.deepEqual(turns.pop(),[48,-12,'lock']);
 sim.dialog=true;state.update(0);assert.ok(!state.locked());
 sim.dialog=false;toggle();assert.ok(state.locked());
 window.dispatchEvent(new Event('blur'));assert.ok(!state.locked());
 console.log('Stable focal length, pointer lock, window-only mouse look, Esc, dialog and focus release verified.');
}
