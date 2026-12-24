import {DOOR,QUEUE,roomFloor,roomLight} from './layout.mjs';
import {hallHalfWidth} from './walls.mjs';
import {paintGuide,overShoulder} from './wayfinding.mjs';
import {streetGeometry,drawTraffic} from './streets.mjs';
import {buildingGeometry} from './building.mjs';
import {DECK,giveWay} from './walking.mjs';
import {positionAt} from './cast.mjs';
import {entranceGeometry,coveredRooms} from './architecture.mjs';
import {seatPosition,roomX} from './cinema.mjs';
const sin=Math.sin,cos=Math.cos,TAU=2*Math.PI,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const colors=['#28c9d7','#ffb035','#af78ed','#90c87d','#fc7753','#3499f1','#e268ab','#d5dcea','#f19328','#7dc6fa'];
const skins=['#f2b78c','#ab674c','#efc4a4','#ce906c','#fbd5b7','#935a42'];
const hairs=['#382837','#342429','#312632','#87482b','#21212b','#523429','#ac7034'];
const pants=['#2b4772','#38435a','#35415c','#405889','#262e48','#67546a'];
const palette=new Map();
function rgb(hex){
 if(!palette.has(hex))palette.set(hex,[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)));
 return palette.get(hex);
}
const circles={};
for(let g=4;g<=12;g++)circles[g]=Array.from({length:g},(_,n)=>[cos(n*TAU/g),sin(n*TAU/g)]);
// The characters are modelled as articulated, tapered solids in the same coordinates as the auditorium.
export class Ensemble{
 constructor(){
   this.capacity=64000;this.vCount=0;this.n=0;
   this.positions=new Float32Array(this.capacity*3);this.colors=new Uint8Array(this.capacity*3);
   this.idx=new Uint32Array(this.capacity*6);this.uv=new Uint16Array(this.capacity*2);this.uv.fill(65535);
   this.groups=[{name:'base',start:0,end:0}];
 }
 grow(){
  this.capacity*=2;
  for(const k of ['positions','colors','idx','uv']){
   const a=this[k];this[k]=new a.constructor(a.length*2);if(k==='uv')this[k].fill(65535);this[k].set(a);
  }
 }
 begin(){this.crowd=[];this.vCount=0;this.n=0;this.fixed=null;this.section=null;return this;}
 freeze(signature){
   this.fixed={name:'base',first:0,last:this.vCount,start:0,end:this.n,signature};
 }
 finish(){this.groups[0].end=this.n;return this;}
 // Close the architectural cutaway when the viewer sits down inside a room.
 roomShell(room){
   const center=roomX(room),side=hallHalfWidth(room)-.25;
   const quad=(origin,u,v,a,b=a)=>{
     const k=this.vCount;
     if(k+4>=this.capacity)this.grow();
     for(let i=0;i<4;i++){
       const l=(i===1||i===2),r=(i>=2),at=this.vCount*3;
       for(let j=0;j<3;j++)this.positions[at+j]=origin[j]+(j===2?DOOR:0)+(l?u[j]:0)+(r?v[j]:0);
       this.colors.set(rgb(r?b:a),at);this.vCount++;
     }
     this.idx.set([k,k+1,k+2,k,k+2,k+3],this.n);this.n+=6;
   };
   const x0=center-side-.08,span=2*side+.16;
   // A continuous inner shell closes the seams in the modular GLB panels.
   quad([x0,-.02,-12.8],[span,0,0],[0,0,13.45],'#333244');
   quad([x0,-.05,-12.72],[span,0,0],[0,5.6,0],'#202333','#0d1020');
   quad([x0,5.49,-12.8],[span,0,0],[0,0,14],'#171928','#0a0d16');

   const glow=roomLight(room);
   for(const dir of [-1,1]){
     const x=center+dir*side;
     quad([x,-.05,-12.78],[0,0,13.55],[0,5.6,0],'#252838','#0e1019');
     for(let i=0;i<6;i++){
       const z=-12.4+2.1*i;
       quad([x-dir*.04,1.61,z],[0,0,1.7],[0,3.24,0],'#363a52','#171a28');
       quad([x-dir*.07,2.65,z+.05],[0,0,.038],[0,1.82,0],glow);
     }
     for(let i=0;i<4;i++){
       const z=-11.8+3.16*i;
       quad([center+dir*4.1,5.485,z],[.3,0,0],[0,0,.13],'#827d8d');
       quad([center+dir*4.1,5.48,z+.026],[.3,0,0],[0,0,.078],'#fff2d8');
     }
   }
 }
 // A ring profile contains vertical position, horizontal radius, depth and optional forward and lateral offsets.
 form(x,y,z,rings,tint,seg=this.segments,constant=false){
   if(this.vCount+rings.length*seg>=this.capacity)this.grow();
   const C=rgb(tint),S=this.size,cs=this.cs,ss=this.ss,p=this.positions,c=this.colors,I=this.idx;
   for(let j=0;j<rings.length;j++){
     const R=rings[j],v=y+R[0],rx=R[1],rz=R[2]??rx,d=z+(R[3]||0),off=this.vCount;
     const prev=rings[j?j-1:j],next=rings[Math.min(rings.length-1,j+1)];
     const dy=next[0]-prev[0],dr=prev[1]-next[1],length=Math.hypot(dy,dr)||1;
     for(let i=0;i<seg;i++){
       const [a,b]=circles[seg][i],u=x+(R[4]||0)+rx*a,w=d+b*rz,at=(this.vCount++)*3;
       p[at]=this.X+S*(cs*u+ss*w);p[at+1]=this.Y+S*v;p[at+2]=this.Z+S*(ss*u-cs*w);
       const light=constant?1:clamp(.83+.19*dr/length+.24*dy/length*((-.54*cs+.85*ss)*a+(-.54*ss-.85*cs)*b),.48,1.12);
       c[at]=Math.min(255,C[0]*light);c[at+1]=Math.min(255,C[1]*light);c[at+2]=Math.min(255,C[2]*light+2);
       if(j){
         const l=off+i,h=off+(i+1)%seg;
         I[this.n++]=l-seg;I[this.n++]=l;I[this.n++]=h;I[this.n++]=h;I[this.n++]=h-seg;I[this.n++]=l-seg;
       }
     }
   }
 }
 oval(x,y,z,w,h,d,clr,seg=this.segments){
   this.form(x,y,z,[[-h,0,0],[-h*.62,w*.8,d*.8],[h*.14,w,d],[h*.7,w*.74,d*.74],[h,0,0]],clr,seg);
 }
 actor({x,y,z,dir=0,id=0,walk=0,step=0,sit=0,stride=0,staff=false,me=false,style=null,action=0,still=false,speaking=0},time,detail=1){
   this.crowd?.push({x,y,z,sit,id});
   if(me&&style&&!staff)id=style.id;
   this.X=x;this.Y=y;this.Z=z;this.cs=cos(dir);this.ss=sin(dir);
   this.size=me?1.05:.97+(id*7%11)*.011;
   const hair=hairs[(id*11+2)%hairs.length],skin=skins[(id*7+3)%skins.length],
     outfit=staff?'#fa334e':me?style?.tint||'#17f0c7':colors[(id*3+1)%colors.length],
     leg=staff?'#262942':pants[id%pants.length],s=sit;
   this.segments=detail>1?10:detail>0?7:5;
   const rhythm=time*2.6+id*1.463,stepHeight=.047*walk*Math.abs(sin(step)),rest=still?0:.012*sin(rhythm);
   const hip=.865+stepHeight-.297*s,shoulder=hip+.5+rest,head=shoulder+.343-.075*s;
   const fac=1-s,forward=cos(stride),sideways=sin(stride);
   if(s<.6){
     this.form(0,.012,0,[[0,.37,.26],[.0002,0,0]],'#393849',10,true);
     if(me){
       this.form(0,.052,0,[[0,.56,.56],[0,.46,.46]],'#24ffd1',12,true);
     }
   }
   const small=this.segments<7;
   for(const side of [-1,1]){
     const x=side*.111,phase=side*sin(step)*walk,lift=Math.max(0,side*cos(step))*walk;
     const shoe=.075+.105*lift*fac+.06*s,knee=.461+.097*s+.072*lift*fac;
     const footZ=.316*phase*fac*forward+.405*s,kneeZ=(.148*phase*forward+.12*lift)*fac+.39*s;
     const stepX=.158*sideways*phase*fac+side*.076*Math.abs(sideways)*walk;
     this.form(x,0,0,[[shoe,.084,.09,footZ,stepX],[knee,.094,.095,kneeZ,stepX*.55],[hip+.04,.112,.12,0],[hip+.084,0,0,0]],leg,small?5:7);
     this.form(x+stepX,shoe,footZ,[[-.069,0,0,.045],[-.057,.097,.16,.055],[-.022,.098,.161,.055]],'#eee9df',6);
     this.form(x+stepX,shoe,footZ,[[-.021,.095,.16,.055],[.043,.096,.128,.034],[.084,.078,.09,0],[.09,0,0]],staff?'#242434':id%2?'#e9e9ef':'#272d45',6);
   }
   this.form(0,hip,0,[[-.08,.135,.12],[.025,.214,.14],[.12,.245,.158]],leg);
   this.form(0,hip,0,[[.018,.205,.149],[.065,.237,.166],[.24,.226,.166],[shoulder-hip-.025,.273,.175],[shoulder-hip+.044,.224,.158],[shoulder-hip+.102,.104,.105]],outfit);
   this.form(0,shoulder+.055,0,[[0,.098,.096],[.145,.11,.116]],skin);
   if(staff||me||detail>1){
     this.form(0,shoulder,0,[[.052,.18,.146],[.086,.131,.123],[.1,.113,.111]],staff?'#fff8ec':'#dae7fa',8);
     if(staff)this.form(.122,shoulder-.123,.157,[[0,.068,.013],[.074,.068,.013],[.076,0,0]],'#fff2df',6);
   }
   if((id%4===2||me)&&s<.2&&!staff){
     this.oval(0,shoulder-.20,-.187,.19,.245,.118,me?'#344768':'#263249',8);
     this.oval(0,shoulder-.29,-.274,.145,.092,.06,me?'#12c9af':'#536887',7);
   }
   for(const side of [-1,1]){
     const theta=sin(step)*side*walk*forward,actively=side===1?action:0;
     const ez=-.141*theta+.065*s+.12*actively,hz=-.248*theta+.074+.25*s+.35*actively;
     const ey=shoulder-.259+.03*s,hy=shoulder-.504+.227*s+.345*actively+.04*walk;
     const dx=side*(.287+.023*walk);
     this.form(side*.26,shoulder,0,[[-.189,.079,.087,ez*.66],[-.112,.10,.097,ez*.32],[-.036,.096,.097],[.045,.064,.067],[.062,0,0]],outfit,6);
     this.form(dx,0,0,[[hy,.057,.068,hz],[ey,.067,.075,ez],[shoulder-.152,.07,.079,ez*.6]],skin,6);
     this.oval(dx,hy-.026,hz,.072,.087,.078,skin,5);
     if(actively>.6)this.form(dx,hy+.038,hz+.039,[[0,.062,.024],[.165,.058,.02,.04],[.167,0,0,.04]],'#213145',5);
   }
   const faceZ=.016+s*.066;
   this.form(0,head,faceZ,[[-.246,0,0,.04],[-.2,.164,.172,.042],[-.091,.222,.211,.029],[.083,.241,.224],[.184,.19,.185],[.232,0,0]],skin);
   this.form(0,head,faceZ,[[-.137,.197,.148,-.072],[.045,.247,.231,-.014],[.15,.251,.246,-.014],[.246,.185,.196,-.019],[.293,.085,.092],[.296,0,0]],hair);
   const capped=staff||(me&&s<.7);
   if(id%3===1&&!capped){
      this.oval(0,head+.213,faceZ-.198,.134,.145,.126,hair);
      this.oval(0,head+.087,faceZ-.237,.092,.13,.098,hair);
   }else if(id%3===2&&!capped){
      this.oval(0,head-.054,faceZ-.138,.252,.287,.136,hair);
   }
   if(!small){
     if(!capped)this.oval(-.094,head+.133,faceZ+.181,.16,.078,.077,hair,7);
     for(const side of [-1,1]){
       this.oval(side*.211,head-.057,faceZ,.051,.069,.05,skin,5);
       this.oval(side*.091,head-.042,faceZ+.213,.025,.036,.025,'#252332',6);
     }
     this.oval(0,head-.13,faceZ+.215,.049,.011+.018*speaking,.012,'#883f40',6);
   }
   if(capped){
     const cap=staff?'#eb2942':style?.tint||'#39f8d9';
     this.form(0,head+.093,faceZ,[[0,.272,.278],[.09,.27,.278],[.164,.214,.227],[.218,.115,.118],[.231,0,0]],cap);
     this.oval(0,head+.096,faceZ+.221,.213,.025,.157,cap);
   }
 }
}
const mod=(a,b)=>((a%b)+b)%b;
// Route points are (x,z,feet elevation,dwell in seconds,turn while waiting,action).
function track(points,speed){
 let seconds=0,len=0,segments=[],heading=0;
 for(let j=0;j<points.length;j++){
  const p=points[j],q=points[j+1];
  if(p[3]){segments.push({p,q:p,t0:seconds,t1:seconds+p[3],dir:p[4]??heading,len,d:0,action:p[5]});seconds+=p[3];}
  if(q){
    const d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);if(d<1e-5)continue;
    const t=d/speed;heading=Math.atan2(q[0]-p[0],p[1]-q[1]);
    segments.push({p,q,t0:seconds,t1:seconds+t,dir:heading,len,d});len+=d;seconds+=t;
  }
 }
 return {seconds,segments};
}
function sample(route,t){
 const list=route.segments;
 const a=list.find(seg=>seg.t1>t)||list.at(-1),s=clamp((t-a.t0)/(a.t1-a.t0),0,1);
 const {p,q}=a,step=(a.len+s*a.d)*TAU/1.29;
 let dir=a.dir;
 const next=list[list.indexOf(a)+1];
 if(next){
   const k=1-clamp((a.t1-t)/.17,0,1);
   dir+=Math.atan2(sin(next.dir-dir),cos(next.dir-dir))*k;
 }
 return {x:p[0]+(q[0]-p[0])*s,z:p[1]+(q[1]-p[1])*s,y:p[2]+(q[2]-p[2])*s,dir,
  step,walk:a.d?Math.min(1,a.d/.5):0,action:a.action==='tap'?Math.sin(s*Math.PI)**.5:0,
  sit:a.action==='sit'?clamp((t-a.t0)/.48,0,1):0};
}
const floor=.206;
function hallPath(room,seat){
 const pos=seatPosition(room,seat),cx=roomX(room),A=seatPosition(room,'A1');
 const path=[[cx,QUEUE,floor],[cx,DOOR+.21,floor],[cx,A.z+.575,A.y]];
 for(let k=0;k<=seat.charCodeAt(0)-65;k++){
    const p=seatPosition(room,String.fromCharCode(65+k)+'1');
    path.push([cx,p.z-.385,p.y],[cx,p.z-.60,p.y]);
 }
 path.push([pos.x,pos.z-.82,pos.y],[pos.x,pos.z-.067,pos.y],[pos.x,pos.z-.067,pos.y,1.15,0,'sit']);return path;
}
export function journeyPath(room,seat){
 const first=track([[-10.93,7.99,floor,1,0,'tap'],[-9.75,7.84,floor],[-9.08,5.75,floor],[-3.9,5.16,floor],[-1.18,4.9,floor],[-1.02,3.83,.205,.4,0,'tap']],2.25);
 const second=track([[-1.02,3.83,.205],[-1.05,2.18,floor],...hallPath(room,seat)],2.16);
 return {first,second,room,seat};
}
export function traveller(journey){
 const t=journey.elapsed,first=journey.phase===0;
 const path=first?journey.route.first:journey.route.second;
 return {...sample(path,Math.min(t,path.seconds)),id:100,me:true};
}
function createExtras(){
 const list=[];
 function loop(points,speed,phase){list.push({r:track(points,speed),phase});}
 for(let i=0;i<3;i++){
   const k=-15+i*2.05;
   loop([[-8.36-i*.26,6.26,floor],[-8.64,8.55,floor],[k,8.89,floor],[k,8.03,floor,4.3+i*.5,0,'tap'],[k+.92,8.05,floor],[k+1,5.27,floor],[-5.4,5.22,floor],[-1.31,4.24,.215,1.6,0,'tap'],[-1.18,2.24,floor],[-1,1.32,floor],[-11.8,1.24,floor],[-12.05,1.05,floor,2.4,0]],1.28+i*.11,[.39,.26,.62][i]);
 }
 loop([[1.21,8.84,floor],[1.13,7.1,floor],[1.72,4.04,.215,2.1,0,'tap'],[1.7,1.59,floor],[12.05,1.52,floor],[12.05,.96,floor,2,0]],1.35,.34);
 loop([[11.73,1.1,floor],[11.71,2.46,floor],[5.57,2.42,floor],[6.63,5.47,floor],[2.49,6.04,floor]],1.25,.25);
 loop([[.12,1.17,floor],[0,1.41,floor],[-4.26,1.59,floor],[-4.59,4.81,.217],[-.74,8.93,floor]],1.18,.55);
 loop([[-6.15,6.19,floor],[-3.86,6.23,floor,2.4,1.6],[-1,4.2,.216,1.2,0,'tap'],[-1,1.36,.212],[0,1.36,floor],[0,1.12,floor]],1.13,.47);
 loop([[2.71,6.72,floor],[2.61,5.64,floor],[1.67,4.32,.211,4,0,'tap'],[1.58,1.72,floor],[-.13,1.54,floor],[-.13,1.12,floor]],1.07,.37);
 return list;
}
const extras=createExtras(),cache=new Map();
export function renderPeople(batch,{guests=[],inspection=0,picking=0,pilot,doors,partner,interview,view,time,people,density,occupants,journey,close,pointOfView,detail,controlled,reserved,playerTime,outside=false}){
 batch.begin();
 const nearby=(x,z)=>{
   if(guests.some(q=>Math.hypot(q.x-x,q.z-z)<.78))return true;
   if(partner&&Math.hypot(x-partner.x,z-partner.z)<1.07)return true;
   if(controlled&&p?.inside&&Math.hypot(x-controlled.x,z-controlled.z)<.62)return true;
   if(first&&p&&!pointOfView){
      const dx=x-p.x,dz=z-p.z;
      if(dx*dx+dz*dz>37*37||dx*sin(p.gaze)-dz*cos(p.gaze)<(pilot.behind?-8.9:-1.65))return true;
   }
   if(!view||pointOfView)return false;
   const [u,v]=view.at(x,1.6,z),gap=Math.hypot(view.x[0],view.x[2]);
   return u< -gap||u>view.w+gap||v< -2*gap||v>view.h+2.5*gap;
 };
 const admission=pilot?.admission,p=pilot?.walker,first=!!pointOfView||(pilot?.immersive||pilot?.first)&&!interview;
 const drawPatron=(q,t,d)=>{
   const pose=interview||!controlled?q:giveWay(p,q,batch.crowd);
   if(pose)batch.actor(pose,t,d);
 };
 const level=pilot&&!outside&&!interview?pilot.walker.level:inspection;
 const streets=outside||pilot?.doorOpen>0;
 if(streets)streetGeometry(batch,first);
 const doorway=admission?.crossing?.room||(admission?.open>0&&admission?.line?.room);
 const room=picking||pointOfView?.room||doorway||p?.inside;
 // The plan and cutaway can inspect every room. In walking mode only the
 // occupied room or the one whose door is opening is submitted for drawing.
 const walkingView=!!p&&p.mode!=='all'&&!interview&&!pointOfView;
 if(walkingView||pointOfView||picking){
    batch.section={hall:room||0,streetOnly:outside,insideOnly:!!(picking||pointOfView||p?.inside&&!doorway)};
 }
 if(doors&&!close&&(!room||p?.upper||!!doorway))buildingGeometry(batch,{pilot,first,outside,interview,level});
 if(first&&room)batch.roomShell(room);
 if(pointOfView)entranceGeometry(batch,{room,first:true,lobby:false});
 if(walkingView&&!first&&(!p.inside||doorway)&&!outside){
   // The bird's-eye walk views keep the lobby open with the halls covered.
   coveredRooms(batch,level,admission?.crossing?.room);
 }
 if(!outside&&!close&&!interview&&!pointOfView&&doors){
   entranceGeometry(batch,{first,room,level,walking:!!p||!!inspection,aperture:admission?.line?.room||admission?.crossing?.room,open:admission?.open||0,lobby:!room||!!doorway});
 }
 // Keep architecture and the moving crowd in separate draw ranges for software rendering.
 batch.freeze([batch.vCount,batch.n,level,room,outside,first,doors,close,interview,p?.inside,p?.upper,
   pilot?.doorOpen,admission?.line?.room,admission?.crossing?.room,admission?.open].join(':'));
 if(streets)drawTraffic(batch,pilot,time);
 if(pilot?.guide&&!interview)paintGuide(batch,pilot);
 if(level&&(!p?.inside||doorway)&&!pointOfView&&!picking){
   if(people)for(const [x,z,id] of [[-3.2,DOOR-3.18,24],[-4.1,DOOR-3.18,30],[3.6,DOOR-3.18,38]]){
      batch.actor({x,z,y:DECK+.05,dir:Math.PI,sit:1,id},time,detail);
   }

 }
 if(doors&&level<2&&!outside&&!interview&&(!room||doorway)&&!pilot?.employee&&partner?.key!=='kiosk'){
   const seller=positionAt('kiosk',true);
   if(!nearby(seller.x,seller.z))drawPatron({...seller,staff:true,id:19,action:.14},time,detail);
 }
 if(admission?.line)for(const q of admission.guests()){
   // Wait until the player has stepped back to the end of the line.
   if(!p||Math.hypot(q.x-p.x,q.z-p.z)>.76)batch.actor(q,playerTime,2);
 }

 if(people&&outside){
   for(let i=0;i<[3,6,9][density];i++){
      const x=(i%2?-1:1)*(4.3+(i%5)*4.68),z=12.9+(i%3)*1.3;
      const v=sin(time*.41+i*1.7),u=x+1.48*v;
      if(!nearby(u,z))drawPatron({x:u,y:.157,z,dir:cos(time*.41+i*1.7)>0?1.57:-1.57,id:41+i,step:v*7.2,walk:.66},time,detail);
   }
 }
 if(people&&!outside&&!interview){
   const fixed=[
    [-8.16,5.9,-1.97,12,true],[-3.29,2.89,2.93,17,true],[3.48,3.12,-2.28,3,true],
    [9.3,6.38,Math.PI,24,true,1],[15.1,6.38,Math.PI,22,true,1],
    [7.72,5.51,-1.48,8],[6.74,5.57,1.61,10],[-6.39,5.92,1.59,2],[-5.28,5.93,-1.57,7],[-10.08,4,1.38,9,true]
   ];
   if(level<2&&!close&&!pointOfView&&(!p?.inside||doorway)){
     for(const [x,z,id,staff,sit] of [[-25.17,5.25,30,true,false],[-22.8,5.19,33,true,false],[20.45,7.57,14,false,true],[27.74,7.57,8,false,true]]){
       if(!nearby(x,z))drawPatron({x,z,y:staff?.30:.274,dir:staff?Math.PI:0,sit:+sit,id,staff,action:.34},time,detail);
     }
     const count=[5,9,10][density];
     for(let i=0;i<count;i++){
       const [x,z,dir,id,staff,sit]=fixed[i];
       if(nearby(x,z))continue;
       drawPatron({x,z,y:sit?.20:floor,dir,id,staff,sit:sit||0,action:sit?.55:staff?.3+.3*sin(time*2+id):.1},time,detail);
     }
     for(let i=0;i<[2,5,8][density];i++){
       if(journey&&[0,1,2,5,6].includes(i))continue;
       const {r,phase}=extras[i],q=sample(r,mod(time+phase*r.seconds,r.seconds));
       if(nearby(q.x,q.z))continue;
       drawPatron({...q,id:i+31},time,detail);
     }
   }
   const walking=new Set();
   for(const o of occupants){
     if(level&&roomFloor(o.room)!==level||(first||walkingView)&&!pointOfView&&o.room!==room)continue;
     if((pointOfView||picking)&&o.room!==room)continue;
     if(reserved&&o.room===reserved.room&&o.seat===reserved.seat)continue;
     const key=o.room+'-'+o.seat;
     if((journey&&journey.route.room===o.room&&journey.route.seat===o.seat)||(pointOfView&&pointOfView.seat===o.seat))continue;
     const p=seatPosition(o.room,o.seat);
     if(!cache.has(key))cache.set(key,track(hallPath(o.room,o.seat),1.22));
     const path=cache.get(key);
     let guest={...p,z:p.z-.067,sit:1,dir:0};
     if(!doors&&!close&&!pointOfView&&!journey&&!controlled&&!walking.has(o.room)&&!o.mine&&density){
       walking.add(o.room);
       const t=mod(time+o.room*9.83,density===1?32:20);
       if(t<path.seconds)guest=sample(path,t);
       else if(t>=(density===1?32:20)-path.seconds){
         const a=sample(path,(density===1?32:20)-t);
         guest={...a,dir:a.sit>0?0:a.dir+Math.PI,step:-a.step};
       }
     }
     if(nearby(guest.x,guest.z))continue;
     batch.actor({...guest,id:o.id,me:o.mine},time,detail);
   }
 }
 for(const guest of guests)batch.actor(guest,time,detail);
 if(partner&&!pointOfView)batch.actor(partner,playerTime??time,2);
 if(pilot&&!interview&&!pointOfView){
   // Resolve against the poses actually submitted for this frame, before
   // deciding whether the camera has enough distance to show our avatar.
   pilot.crowd=batch.crowd.slice();
   if(pilot.behind&&pilot.lensFrame){
     const {w,h,dt}=pilot.lensFrame;
     pilot.lens=overShoulder(p,w,h,pilot,dt);
   }
 }
 const hideAvatar=!!pointOfView||(pilot?.first||pilot?.behind&&pilot?.lens?.hideBody)&&!interview;
 if(controlled&&!hideAvatar)batch.actor(controlled,playerTime??time,2);
 if(journey&&!pointOfView)batch.actor(traveller(journey),time,2);
 return batch.finish();
}
