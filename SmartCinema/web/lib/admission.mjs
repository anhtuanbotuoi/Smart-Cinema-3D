import {DOOR,QUEUE} from './layout.mjs';

import {dateKey,fmtDay,roomX} from './cinema.mjs';
import {floorAt,roomFloor,skyAccess} from './walking.mjs';

const minute=60000, pad=n=>String(n).padStart(2,'0');
const format=t=>{const date=new Date(t+7*3600000);return pad(date.getUTCHours())+':'+pad(date.getUTCMinutes());};
export function gates(s){
 const t=new Date(s.day+'T'+s.time+':00+07:00').getTime();
 return {open:t-15*minute,close:t+16*minute};
}
export const windowLabel=s=>format(gates(s).open)+' – '+format(gates(s).close-minute);
export class ShowClock{
 constructor(base=dateKey()){this.restart(base);}
 restart(day=dateKey()){this.real=false;this.now=new Date(day+'T09:30:00+07:00').getTime();}
 sync(){this.real=true;this.now=Date.now();}
 step(dt){if(this.real)this.now=Date.now();else this.now+=dt*1000;}
 get label(){return fmtDay(dateKey(0,new Date(this.now)))+' · '+format(this.now);}
 state(s){const w=gates(s);return this.now<w.open?'early':this.now>=w.close?'late':'open';}
 wait(s){if(this.state(s)==='early'){this.real=false;this.now=gates(s).open;}}
}
// A separate line belongs to one showing and one ticket. It only delivers the
// walker to the threshold. Crossing requires another user action.
const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
export class Admission{
 constructor(clock){this.clock=clock;this.line=null;this.crossing=null;this.open=0;}
 canQueue(p,o){
   return !!(o?.checked&&!o.canceled&&p.target?.room===o.snapshot.room&&
     p.current==='hall'+o.snapshot.room&&this.clock.state(o.snapshot)==='open'&&!p.seated&&!p.sequence);
 }
 join(p,o){
   if(this.line||this.crossing||!this.canQueue(p,o))return false;
   const room=o.snapshot.room;
   p.stop();this.line={room,show:o.show,code:o.code,x:p.x,z:p.z,t:0,n:3};
   return true;
 }
 cancel(){this.line=null;this.open=0;}
 get remaining(){return this.line?Math.max(0,this.line.n-Math.floor(Math.max(0,this.line.t-1.25)/2.4)):0;}
 get ready(){return !!this.line&&this.remaining===0;}
 enter(p,o){
   if(!this.ready||this.line.code!==o?.code||this.line.show!==o.show||!this.canQueue(p,o))return false;
   return this.cross(p,this.line.room,false);
 }
 cross(p,room,out){
   if(this.crossing||p.seated||p.sequence||!room||p.level!==roomFloor(room))return false;
   if(out?(!p.inside||p.inside!==room||p.z<DOOR-1.04):(p.inside||p.current!=='hall'+room||!p.admin&&!this.ready))return false;
   this.cancel();p.stop();p.reach=1;
   this.crossing={x:p.x,z:p.z,room,out,t:0};
   return true;
 }
 step(dt,p,o){
   this.clock.step(dt);
   const a=this.line,c=this.crossing;
   if(a&&(!o||o.code!==a.code||a.show!==o.show||o.canceled||!o.checked||this.clock.state(o.snapshot)!=='open')){
     this.cancel();return false;
   }
   if(!a&&!c)return false;
   const before=[p.x,p.z];
   p.time+=dt;p.reach=Math.max(0,p.reach-dt*1.75);
   if(c){
     c.t+=dt;
     const u=ease((c.t-.46)/1.63);
     this.open=ease(c.t/.58)*(1-ease((c.t-1.92)/.62));
     p.x=c.x+(roomX(c.room)-c.x)*ease(c.t/.69);
     p.z=c.z+((c.out?QUEUE:DOOR-.7)-c.z)*u;
     p.turn(c.out?Math.PI:0,dt);
     if(c.t>=2.54){
       this.crossing=null;this.open=0;p.inside=c.out?0:c.room;p.dir=c.out?Math.PI:0;
       p.deck=roomFloor(c.room);p.upper=c.out&&p.deck>1;p.access=p.upper?skyAccess(p.admin):p.admin?-1:p.inside;
     }
   }else{
     a.t+=dt;
     const t=(a.t-1.25)/2.4,n=Math.floor(t),u=t-n;
     const advance=Math.max(0,Math.min(a.n,n+ease((u-.25)/.66)));
     const x=roomX(a.room)+.9*(a.n-advance);
     p.x=a.x+(x-a.x)*ease(a.t/1.25);p.z=a.z+(QUEUE-a.z)*ease(a.t/1.25);
     p.turn(a.t<1.05?Math.atan2(x-a.x,a.z-QUEUE):advance<a.n-.17?-Math.PI/2:0,dt);
     this.open=t>=0&&t<a.n?ease(u/.18)*(1-ease((u-.73)/.24)):0;
   }
   const moved=Math.hypot(p.x-before[0],p.z-before[1]);
   p.y=floorAt(p.x,p.z);p.walk=Math.min(1,moved/Math.max(dt*1.25,.001));p.step+=moved*4.49;
   return true;
 }
 guests(){
   const a=this.line;if(!a)return [];
   const phase=(a.t-1.25)/2.4,n=Math.floor(phase),u=phase-n,group=[];
   for(let i=0;i<a.n;i++){
     if(i<n)continue;
     const front=i===n,progress=front?ease((u-.13)/.72):0;
     if(progress>=1)continue;
     const x=roomX(a.room)+(phase<0?i:front?0:i-n-ease((u-.25)/.66))*.9,z=QUEUE-progress*3.7;
     group.push({id:44+i,x,z,y:floorAt(x,z),dir:x-roomX(a.room)<.2?0:-Math.PI/2,
       walk:phase<0?0:front?+(u>.13&&u<.85):+(u>.25&&u<.91),step:a.t*7.7+i});
   }
   return group;
 }
}
