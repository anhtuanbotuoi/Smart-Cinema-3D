import {ropeBlocks} from './serviceLine.mjs';
import {windowBench,ticketFront,terminalOffsets,foodFront,atCounter,orderSpot,blockedByPod,upperBlocked,upperStation,upperDestinations,isCounter} from './booths.mjs';
import {DOOR,LIMIT,QUEUE,roomFloor,roomAt,category,stationAt,stations,blocksStation} from './layout.mjs';
export {roomFloor,roomAt};
// Walkable space uses the same metre coordinates and stepped floors as cinema.glb.
import {rooms,seatPosition,roomX,rowPitch} from './cinema.mjs';
import {outdoorStops,outsideAt,outdoorWalk,atParking,porchLimit} from './grounds.mjs';
import {wallFraction,wallsOf,cinemaWalls,residences} from './walls.mjs';
import {speeds,preferredTurn,smoothTurn} from './turn.mjs';
const pi=Math.PI;
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
export const center=roomX;
// Each floor uses local heights. This keeps screen, aisle and seat coordinates
// identical in the theatre, in the seat picker and in the projection view.
export const DECK=.206, SKY=-2, SKY_STAFF=-3;
export const skyAccess=staff=>staff?SKY_STAFF:SKY;
export const skySeats=[-3.55,3.55];
export const upperStops=[
 {key:'view',label:'Cửa sổ toàn cảnh',x:0,z:DOOR-6.45,px:0,pz:DOOR-7.26,py:2.1},...stations
];
const approaches=[
 {key:'porch',label:'cửa chính',x:0,z:10.89},
 {key:'foyer',label:'cửa ra sân',x:0,z:8.22}
];
const concession=foodFront(1);
const boxOffice=ticketFront(1),buyer=orderSpot(boxOffice),cashier=orderSpot(boxOffice,true);
const machines=terminalOffsets(boxOffice).map(u=>boxOffice.x+u*boxOffice.dir);
export const nodes=[
 {key:'kiosk',label:'Quầy vé',...buyer,px:buyer.x,pz:boxOffice.z+.27*boxOffice.dir,py:3.92},
 ...stations,
 {key:'gate',label:'Cổng soát vé',x:-1.16,z:4.1,px:0,pz:2.95,py:1.88},
 {key:'desk',label:'Điều hành',x:11.15,z:5.85,px:12.2,pz:7.4,py:2.18},
 {key:'food',label:'Bắp nước',...orderSpot(concession),px:concession.x,pz:concession.z+.27*concession.dir,py:4.15},
 {key:'arcade',label:'Khu trò chơi',x:32.98,z:2.88,px:32.98,pz:4.7,py:2.82},
 {key:'rest',label:'Khu chờ',x:22.56,z:6.39,px:24.1,pz:7.74,py:1.95},
 {key:'street',label:'Sân trước',x:0,z:32.8,px:0,pz:10.36,py:2.1},
 {key:'lobby',label:'Sảnh chính',x:.73,z:6.43,px:.55,pz:8.75,py:.6},
 ...rooms.map(r=>({key:'hall'+r.id,room:r.id,label:r.name+' · '+category(r.id),level:roomFloor(r.id),x:center(r.id),z:QUEUE,px:center(r.id),pz:DOOR+.28,py:3.91}))
];
const stops=[...nodes,...outdoorStops,...approaches,upperStops[0],...upperDestinations,
 ...nodes.filter(n=>isCounter(n.key)).map(n=>({...n,level:1,key:n.key+'1',label:n.label+' · Tầng 1'}))];
export const destination=key=>stops.find(n=>n.key===key);
export function localStop(key,level){
 const n=level>1&&isCounter(key)?destination(key+level):null;
 return n?{...n,key}:destination(key);
}
export function rowTarget(room,seat){
 const p=seatPosition(room,seat);
 return {x:center(room),z:p.z-.44,px:p.x,py:p.y+1.55,pz:p.z,key:'chair',room,label:'Ghế '+seat};
}
export function obstacle(x,z){
 // Player radius is included in the extents. Leave the actual spaces between readers open.
 if(z>9.66){
   const u=Math.abs(x);
   if(z<11.7&&(Math.abs(u-7.92)<.62||Math.abs(u-11.79)<.61))return true;
   if(z>16.3&&z<18.93&&[8.55,17,26.5].some(v=>Math.abs(v-u)<2.66))return true;
   if(z>15.66&&z<17.68&&[12.8,21.96].some(v=>Math.abs(v-u)<2.02))return true;
   if(z>11.09&&z<20.05&&Math.abs(u-3.2)<.45)return true;
   return false;
 }
 if(gameBlock(x,z))return true;
 if(Math.abs(x)>30.1){
   const dx=Math.abs(x);
   if(z>7.28||Math.hypot(dx-32.5,z-5.85)<.86||Math.hypot(dx-40.7,z-5.85)<.86)return true;
 }
 if(z>8.96&&Math.abs(x)>1.69)return true;
 if(x<concession.right+.31&&x>concession.left-.28&&z>concession.back-.62&&z<concession.front+.56)return true;
 if(x>19.08&&x<29&&z>6.88)return true;
 if([20.95,24.1,27.25].some(v=>Math.hypot(x-v,z-5.77)<.98))return true;
 if((z>3.72&&z<6.15)&&(Math.abs(x+18.95)<.83||Math.abs(x+29.22)<.83||Math.abs(x-19)<.8||Math.abs(x-29.17)<.8))return true;
 if(blocksStation(x,z))return true;
 if(x>boxOffice.left-.27&&x<boxOffice.right+.27){
   const depth=(z-boxOffice.z)*boxOffice.dir;
   if(depth>-.78&&depth<.64)return true;
   if(depth>=.64&&depth<.84&&machines.some(k=>Math.abs(x-k)<.75))return true;
 }
 if(z>2.03&&z<3.86&&[-2.6,0,2.6].some(k=>x>k-.59&&x<k+1.34))return true;
 if(Math.abs(x-4.6)<.62&&z>2.42&&z<3.75)return true;
 if(x>7.08&&x<17.55&&z>8.44||x>16.6&&x<17.55&&z>4.4)return true;
 if(z>6.60&&z<8.34&&x>7.73&&x<16.7)return true;
 if(z>5.56&&z<7&&[9.3,12.2,15.1].some(k=>Math.abs(x-k)<.67))return true;
 if((x+7.15)**2+(z-7.7)**2<.69||(x-7.63)**2+(z-7.7)**2<.5)return true;
 if(z>-.58&&z<1.41&&(Math.abs(x+16.6)<.82||Math.abs(x-16.7)<.82))return true;
 return false;
}
export function canVisitWindow(x,z){
 return Math.abs(x)<5.73&&z>=DOOR-7.58&&
   !skySeats.some(c=>Math.abs(x-c)<1.74&&z>DOOR-4.89&&z<DOOR-1.71)&&
   !(Math.abs(x)>4.32&&z<DOOR-5.87);
}
// Access is the room of the checked ticket, 0 for the lobby, or -1 for a staff member.
const gameBlock=(x,z)=>x>30.62&&x<35.34&&z>3.86&&z<5.77;
export function allowed(x,z,access){
 if(ropeBlocks(x,z,access===SKY||access===SKY_STAFF?2:1))return false;
 if(access===SKY||access===SKY_STAFF)return !upperBlocked(x,z,access===SKY_STAFF)&&!gameBlock(x,z)&&!windowBench(x,z)&&Math.abs(x)<=42.16&&z<=8.91&&!blocksStation(x,z)&&(z>=LIMIT||canVisitWindow(x,z));
 if(outsideAt(x,z)){
   if(z>9.45&&z<porchLimit&&Math.abs(x)<1.68)return true;
   return outdoorWalk(x,z)&&!(z>9.66&&Math.abs(x)<43.5&&obstacle(x,z));
 }
 if(x< -42.21||x>42.21||z<DOOR-11.25)return false;
 if(z<LIMIT&&Math.abs(x)<6.25)return canVisitWindow(x,z);
 if(z>=LIMIT){
   if(blockedByPod(x,z,access===-1))return false;
   if(access===-1&&z>4.83&&z<5.35&&x>-20.02&&x<-17.8)return true;
   if(access===-1&&z>=4.88&&z<=5.32&&x> -28.54&&x< -19.23)return true;
   if(access===-1&&z>5.25&&z<7.13&&x> -19.72&&x< -19.17)return true;
   return !obstacle(x,z);
 }
 const room=roomAt(x,roomFloor(access));
 if(!room||access!==-1&&access!==room)return false;
 const offset=Math.abs(x-center(room));
 if(z<=DOOR-10.69)return offset<(rooms[room-1].cols===10?5.48:5);
 const start=seatPosition(room,'A1').z+.74;
 return offset<(z>start?1.08:.591);
}
export function floorAt(x,z){
 if(outsideAt(x,z)||z>9.42)return .166;
 if(x< -19.6&&x> -28.47&&z>4.43&&z<5.72)return .31;
 if(z>=DOOR+.4||Math.abs(x)<6.25)return x>=7.45&&x<16.8&&z>=4.85&&z<=8.85?.272:.206;
 const room=roomAt(x),r=rooms[room-1],first=seatPosition(room,'A1');
 const start=first.z+.61;
 if(z>start)return .206+(first.y-.206)*clamp((DOOR+.4-z)/(DOOR+.4-start),0,1);
 const n=clamp((start-z)/rowPitch-.4,0,r.rows-1);
 return first.y-n*.145;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function clear(a,b,access){
 const n=Math.max(1,Math.ceil(dist(a,b)/.072));
 for(let k=1;k<=n;k++){
   const s=k/n,x=a.x+(b.x-a.x)*s,z=a.z+(b.z-a.z)*s;
   if(!allowed(x,z,access))return false;
   if(Math.min(s,1-s)*n>.9&&(!allowed(x-.04,z,access)||!allowed(x+.04,z,access)||!allowed(x,z-.04,access)||!allowed(x,z+.04,access)))return false;
 }
 return true;
}
// The persistent grid is only a search aid. Exact geometry checks handle corners and movement.
const grids=new Map(),cols=575,rows=334,size=cols*rows;
const world=i=>({x:(i%cols-240)/4,z:(Math.floor(i/cols)-164)/4});
function gridFor(access){
 if(grids.has(access))return grids.get(access);
 const grid=new Uint8Array(size);
 for(let i=0;i<size;i++){const p=world(i);grid[i]=+(allowed(p.x,p.z,access)&&allowed(p.x-.055,p.z,access)&&allowed(p.x+.055,p.z,access)&&allowed(p.x,p.z-.055,access)&&allowed(p.x,p.z+.055,access));}
 grids.set(access,grid);return grid;
}
function nearest(p,grid,access){
 const u=Math.round(p.x*4+240),v=Math.round(p.z*4+164);
 let best=-1,score=Infinity;
 for(let y=v-2;y<=v+2;y++)for(let x=u-2;x<=u+2;x++){
   const i=x+y*cols;if(!grid[i])continue;
   const q=world(i),d=dist(p,q);
   if(d<score&&clear(p,q,access)){score=d;best=i;}
 }
 return best;
}
export function routeTo(start,goal,access){
 if(!allowed(goal.x,goal.z,access))return null;
 if(clear(start,goal,access))return [goal];
 const grid=gridFor(access),a=nearest(start,grid,access),b=nearest(goal,grid,access);
 if(a<0||b<0)return null;
 const prev=new Int32Array(size).fill(-1),queue=new Int32Array(size);
 let end=1;queue[0]=a;prev[a]=a;
 for(let head=0;head<end&&prev[b]<0;head++){
   const i=queue[head];
   for(const j of [i-1,i+1,i-cols,i+cols]){
     if(prev[j]!==-1||!grid[j])continue;
     prev[j]=i;queue[end++]=j;
   }
 }
 if(prev[b]===-1)return null;
 const steps=[goal];for(let j=b;j!==a;j=prev[j])steps.push(world(j));
 steps.push(world(a));steps.reverse();
 const path=[];let pos=start;
 for(let j=0;j<steps.length;){
   let far=steps.length-1;
   while(far>j&&!clear(pos,steps[far],access))far--;
   if(!clear(pos,steps[far],access))return null;
   pos=steps[far];path.push(pos);j=far+1;
 }
 return path;
}
// Patrons step to a clear side of the player. Try the two sides first
// when approaching head-on, then a free point along the surrounding arc.
export function giveWay(p,q,occupied=[]){
 if(!p||p.inside)return q;
 if(q.sit)return Math.hypot(p.x-q.x,p.z-q.z)<.68?null:q;
 const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
 if(d>=1.04)return q;
 const vx=Math.cos(p.gaze),vz=Math.sin(p.gaze);
 const along=dx*vz-dz*vx;
 const side=(dx*vx+dz*vz)<0?-1:1;
 const shift=Math.sqrt(Math.max(0,1.04*1.04-along*along));
 const tangent=sign=>Math.atan2(along*vz+sign*shift*vx,-along*vx+sign*shift*vz);
 const angle=tangent(side),access=p.upper?SKY:0;
 for(const a of [angle,tangent(-side),Math.atan2(dx,dz),angle+.77,angle-.77,angle+1.57,angle-1.57,angle+2.35,angle-2.35,angle+Math.PI]){
   const x=p.x+1.04*Math.sin(a),z=p.z+1.04*Math.cos(a);
   if(!allowed(x,z,access)||(!p.upper&&outsideAt(x,z)!==p.outside)||occupied.some(v=>Math.hypot(x-v.x,z-v.z)<.74))continue;
   return {...q,x,z,y:p.upper?DECK:floorAt(x,z)};
 }
 return null;
}
export function spotAt(p,target){
 const {x,z}=p;
 if(p.inside){
   if(target&&dist(p,target)<.92)return 'chair';
   return 'inside'+p.inside;
 }
 if(!p.upper&&outsideAt(x,z))return atParking(p)?'parking':'street';
 const stop=stationAt(p);
 if(stop)return stop.key;
 const r=roomAt(x,p.level);
 if(r&&z<QUEUE+.96&&Math.abs(x-center(r))<2.7)return 'hall'+r;
 if(dist(p,upperStops[0])<1.47)return 'view';
 if(x>29.9&&x<36.1&&z>1.2&&z<5.86)return 'arcade';
 if(p.upper)return upperStation(x,z)||'sky';
 if(atCounter(concession,x,z))return 'food';
 if(x>18.15&&x<30&&z>3.28)return 'rest';
 if(atCounter(boxOffice,x,z))return 'kiosk';
 if(z>=4.35&&x>7.33&&x<18)return 'desk';
 if(z>=2.05&&z<=5.29&&x>=-3.92&&x<=5.41)return 'gate';
 return '';
}
export function pointOnFloor(camera,sx,sy){
 const dx=(sx-camera.cx)/camera.scale,syaw=Math.sin(camera.yaw||0),cyaw=Math.cos(camera.yaw||0);
 let x=camera.x,z=camera.z;
 for(let n=0;n<4;n++){
    const y=camera.upper?DECK:floorAt(x,z);
    const dz=((sy-camera.cy)/camera.scale+Math.cos(camera.pitch)*(y-camera.y))/Math.sin(camera.pitch);
    x=camera.x+cyaw*dx+syaw*dz;z=camera.z-syaw*dx+cyaw*dz;
 }
 return {x,z};
}
export class Walker{
 constructor(admin=false,start='street'){
   this.mapAngle=0;this.turnLevel=preferredTurn();this.inside=0;this.gaze=0;this.tilt=.05;this.admin=admin;this.access=admin?-1:0;this.dir=0;this.time=0;this.step=0;this.walk=0;
   this.sit=0;this.reach=0;this.zoom=1;this.mode='wide';this.path=[];this.sequence=null;
   this.target=null;this.seated=false;this.blocked='';this.place(start);
 }
 place(key){
   this.inside=0;this.stride=0;
   const spot=destination(key)||destination('street');
   this.deck=spot.level||1;this.upper=this.deck>1;this.freeLook=false;this.access=this.upper?skyAccess(this.admin):this.admin?-1:0;
   this.x=spot.x;this.z=spot.z;this.y=this.upper?DECK:floorAt(this.x,this.z);
   this.heading=this.gaze=this.dir=spot.dir??(['desk','lift','escalator','stairs'].includes(key)?pi:0);this.sit=this.walk=0;
   this.seated=false;this.resting=false;this.sequence=null;this.stop();
 }
 get level(){return this.inside?roomFloor(this.inside):this.upper?this.deck===3?3:2:1;}
 get outside(){return !this.upper&&outsideAt(this.x,this.z);}
 get atDoor(){return !this.upper&&Math.abs(this.x)<1.68&&this.z>=7.96&&this.z<=11.67;}
 changeFloor(kind='lift',target=this.level===1?2:this.level-1){
   if(![1,2,3].includes(target)||target===this.level)return;
   const upper=target>1;
   this.place(kind);this.deck=target;this.upper=upper;this.access=upper?skyAccess(this.admin):this.admin?-1:0;
   this.y=upper?DECK:floorAt(this.x,this.z);this.heading=this.gaze=this.dir=0;this.tilt=.045;
 }
 setTicket(room,seat,checked){
   this.access=this.upper?skyAccess(this.admin):this.admin?-1:this.inside;
   if(this.target?.seat!==seat||this.target?.room!==room||!checked){
     if(this.inside&&(room!==this.inside||!checked))return;
     this.stop();this.target=!this.admin&&checked?{...rowTarget(room,seat),seat}:null;
   }
 }
 get current(){return spotAt(this,this.target);}
 // Give the seller and guest their own sight lines at the counter. Free
 // look and the first-person camera stay aligned with the actual heading.
 get counterFrame(){
   if(this.mode==='all'||this.mode==='follow'||this.mode==='first'||this.upper||this.freeLook)return 0;
   const r=Math.min(dist(this,buyer),dist(this,cashier));
   const t=clamp((2.08-r)/1.88,0,1);
   return t*t*(3-2*t)*clamp((Math.abs(Math.cos(this.gaze-.101))-.42)/.55,0,1);
 }
 get viewAngle(){
   if(this.mode==='all')return this.mapAngle;
   if(this.mode==='follow'&&!this.upper&&!this.freeLook){
     const r=Math.min(dist(this,buyer),dist(this,cashier));
     return this.gaze+.32*clamp((2-r)/1.75,0,1);
   }
   return this.gaze+.55*this.counterFrame;
 }
 holdView(){
   if(!this.freeLook&&this.mode!=='all')this.gaze=this.viewAngle;
   this.freeLook=true;
 }
 get moving(){return !!(this.path.length||this.sequence||this.walk>.02||this.reach>.005);}
 get body(){return {x:this.x,z:this.z,y:this.y,dir:this.dir,step:this.step,walk:this.walk,sit:this.sit,stride:this.sequence?0:this.stride,
   action:this.reach>0?Math.sin(pi*this.reach):0,me:true,staff:this.admin,id:this.admin?117:100,style:this.style};}
 stop(){this.path=[];this.to='';this.blocked='';this.arrived='';}
 navigate(goal,key=goal.key||'point'){
   if(this.sequence||this.seated)return false;
   if(key.startsWith('hall')&&roomFloor(key.slice(4))!==this.level)return false;
   if(this.upper&&!isCounter(key)&&!['lift','escalator','stairs','view','point','arcade'].includes(key)&&!key.startsWith('hall'))return false;
   if(!this.upper&&!this.outside&&(this.inside?(goal.z>DOOR-.13||roomAt(goal.x,this.level)!==this.inside):goal.z<LIMIT&&!canVisitWindow(goal.x,goal.z)))return false;
   if(!this.upper&&this.outside!==outsideAt(goal.x,goal.z)&&!['lobby','street'].includes(key))return false;
   const path=routeTo(this,goal,this.access);if(!path)return false;
   this.stop();this.path=path;this.to=key;return true;
 }
 sitDown(){
   if(this.current!=='chair'||!this.target||this.sequence||this.seated)return false;
   const {room,seat}=this.target,q=seatPosition(room,seat);
   this.stop();
   const mid=center(room);
   this.sequence={elapsed:0,duration:.35+Math.abs(q.x-mid)/2.45+.85,back:false,
    from:{x:this.x,z:this.z,y:this.y},q,mid};
   return true;
 }
 rest(){
   if(this.current!=='rest'||this.sequence||this.seated)return;
   if(dist(this,destination('rest'))>.11){
     this.navigate(destination('rest'),'toSofa');return;
   }
   this.stop();this.sequence={lounge:true,back:false,elapsed:0,duration:1.37};
 }
 stand(){
   if(this.resting){
     this.resting=false;this.seated=false;this.sequence={lounge:true,back:true,elapsed:0,duration:1.37};return;
   }
   if(!this.seated||!this.target)return;
   const {room,seat}=this.target,q=seatPosition(room,seat),mid=center(room);
   this.sequence={elapsed:0,duration:.35+Math.abs(q.x-mid)/2.45+.85,back:true,
     from:{x:mid,z:q.z-.44,y:floorAt(mid,q.z-.44)},q,mid};
   this.seated=false;this.stop();
 }
 turn(dir,dt){
   this.dir=smoothTurn(this.dir,dir,dt,speeds[this.turnLevel].body);
 }
 animateSeat(dt){
   const s=this.sequence,{duration,mid,q,from,back}=s;
   s.elapsed=Math.min(duration,s.elapsed+dt);
   const t=back?duration-s.elapsed:s.elapsed;
   if(s.lounge){
      const f=clamp(t/.47,0,1),g=clamp((t-.47)/.48,0,1),h=clamp((t-.95)/.42,0,1);
      this.x=22.56+f*1.02;this.z=6.39+g*1.16;this.sit=h*h*(3-2*h);this.y=.22+.091*h;
      this.turn(t<.44?pi/2:t<.75?pi:0,dt);this.step+=dt*9;this.walk=h?0:.7;
      if(s.elapsed>=duration){this.sequence=null;this.seated=this.resting=!back;this.dir=0;this.walk=0;}
      return;
   }
   const r=clamp(t/.35,0,1),u=clamp((t-.35)/(duration-1.2),0,1),v=clamp((t-duration+.85)/.38,0,1);
   const x=from.x+(mid-from.x)*r+(q.x-mid)*u,z=from.z+(q.z-.82-from.z)*r+.753*v;
   const len=Math.hypot(x-this.x,z-this.z);
   this.walk=Math.min(1,len/(dt*1.8||1));
   this.step+=len*2*pi/1.29;
   this.turn(v>0||len<.001?0:Math.atan2(x-this.x,this.z-z),dt);
   this.x=x;this.z=z;this.y=from.y+(q.y-from.y)*r;
   const a=clamp((t-duration+.47)/.47,0,1);this.sit=a*a*(3-2*a);
   if(s.elapsed===duration){
      this.sequence=null;this.seated=!back;this.sit=back?0:1;this.walk=0;this.dir=0;
   }
 }
 update(dt,dx=0,dz=0,fast=false){
   if(!dt)return;
   this.time+=dt;this.reach=Math.max(0,this.reach-dt*1.8);
   if(this.sequence){this.animateSeat(dt);return;}
   if(this.seated)return;
   const manual=Math.hypot(dx,dz)>.05;
   const free=manual||this.to==='point';
   if(free)this.holdView();
   if(manual)this.stop();
   const accepts=(x,z)=>{
     if(!allowed(x,z,this.access))return false;
     if(this.upper)return true;
     if(this.inside)return z<=DOOR-.13&&roomAt(x,this.level)===this.inside;
     if(!manual&&['lobby','street'].includes(this.to))return z>=LIMIT||outsideAt(x,z);
     if(this.outside)return outsideAt(x,z)&&!(z>9.45&&z<porchLimit&&Math.abs(x)<2);
     return (z>=LIMIT||canVisitWindow(x,z))&&z<=8.99&&!outsideAt(x,z);
   };
   const n=Math.max(1,Math.ceil(dt/.02)),t=dt/n;
   let total=0;
   for(let k=0;k<n;k++){
     const waypoint=this.path[0],px=this.x,pz=this.z;
     if(!manual&&!waypoint)break;
     let vx=manual?dx:waypoint.x-px,vz=manual?dz:waypoint.z-pz;
     const mag=Math.hypot(vx,vz);
     const length=manual?Math.min(1,mag)*(fast?5.45:3.26)*t:Math.min(mag,3.65*t);
     vx=vx/(mag||1)*length;vz=vz/(mag||1)*length;
     if(accepts(px+vx,pz+vz)){
       this.x+=vx;this.z+=vz;
     }else{
       if(accepts(px+vx,pz))this.x+=vx;
       if(accepts(this.x,pz+vz))this.z+=vz;
       if(waypoint){this.stop();this.blocked='obstacle';break;}
       if(!this.outside&&vz<0&&pz>DOOR&&pz<LIMIT+.2)this.blocked='hall';
     }
     const moved=Math.hypot(this.x-px,this.z-pz);
     if(moved>1e-6){
       this.heading=Math.atan2(this.x-px,pz-this.z);
       if(free){
         // Keep the nearer facing direction. A step backwards reverses
         // the gait without rotating the body or the view through 180°.
         let facing=this.viewAngle;
         if(Math.cos(facing-this.dir)<0)facing+=pi;
         this.turn(facing+.24*Math.sin(this.heading-facing),t);
         this.stride=this.heading-this.dir;
       }else{
         this.stride=0;this.freeLook=false;this.turn(this.heading,t);
       }
       total+=moved;
     }
     if(waypoint&&dist(this,waypoint)<.0001){
       this.path.shift();
       if(!this.path.length){
         const key=this.to;this.stop();this.arrived=key;
         if(key==='toSofa')this.rest();
         else if(['desk','foyer','lift','escalator','stairs'].includes(key))this.heading=pi;
         else if(key!=='point')this.heading=waypoint.dir??localStop(key,this.level)?.dir??0;
       }
     }
   }
   this.y=this.upper?DECK:floorAt(this.x,this.z);this.step+=total*2*pi/(fast?1.67:1.4);
   this.walk+=(Math.min(1,total/(dt*2.8))-this.walk)*Math.min(1,dt*15);
   if(this.walk<.02)this.walk=0;
 }
 camera(w,h){
   const short=h<525,portrait=w<h*.9;
   const outside=this.outside;
   if(this.mode==='all'){
     // The floor map has its own angle. Rotating it never turns the avatar.
     const yaw=-this.mapAngle,s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw));
     const depth=outside?105:38,width=outside?174:89.5;
     const pitch=clamp(1.17+this.tilt-.045,.85,1.53);
     const span=(s*width+c*depth)*Math.sin(pitch)+(outside?17:5)*Math.cos(pitch);
     const scale=Math.min(w/(width*c+depth*s),Math.max(98,h-(short?100:194))/span);
     return {x:outside?11:0,y:outside?4.4:this.upper?DECK+1:1.4,z:outside?-.7:-5.5,yaw,pitch,scale,cx:w/2,cy:h*.49,upper:this.upper,overview:0};
   }
   const wide=this.mode==='wide',street=outside?(wide?54:27):0;
   const span=portrait?(outside?wide?31:13:wide?14.6:8.15):(outside?street:wide?25:14.7);
   const scale=Math.min(w/span,h/(outside?wide?29:16.25:wide?15.6:short?8.1:9.25),135)*this.zoom*(1+(wide?.38:.14)*this.counterFrame);
   let pitch=outside?wide?.287:.34:this.inside?wide?.81:.665:wide?.63:.53;
   const sx=-Math.sin(this.viewAngle),sz=Math.cos(this.viewAngle);
   // Rise above the wall behind the player. Keep the wall intact and
   // change elevation only, never yaw, when the avatar backs up to it.
   pitch=clamp(pitch+this.tilt-.045,outside?.145:.26,1.5);
   const clear=(boxes,height)=>{
     const d=wallFraction(boxes,this.x,this.z,sx*60,sz*60,.14)*60;
     if(d<60)pitch=Math.max(pitch,Math.min(1.554,Math.atan2(height,Math.max(0,d-.13))));
   };
   if(outside){
     clear(cinemaWalls,18.38);
     clear(residences,10.36);
   }else clear(wallsOf(this),5.66-this.y);
   return {x:this.x,y:this.y+.92,z:this.z,yaw:-this.viewAngle,street:false,upper:this.upper,pitch:pitch-(wide?.205:.108)*this.counterFrame,scale,cx:w/2,cy:h*(outside?portrait?.61:.69:portrait?.49:.51),overview:0};
 }
}
