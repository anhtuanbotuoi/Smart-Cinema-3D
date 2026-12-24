import {GAP,DOOR} from './layout.mjs';
import {append} from './building.mjs';
import {solids,face} from './architecture.mjs';
import {neighborhood,horizon} from './neighborhood.mjs';
import {road,cx,cz,perimeter,wrap,ring,crossings,bays,bayBy,trees,lamps,signals,roadDistance} from './grounds.mjs';

const asphalt='#354053',stone='#687487',ink='#1c293e',steel='#526379',pale='#dfebf2',amber='#ffcf67',mint='#5ef2c7';
const paint=['#ef5347','#6ba6e0','#efdcd3','#dcb74c','#80909e','#3dabb2','#bbbcd1','#ae4868','#3f639b'];
const lit='#ffe2aa',sgn=Math.sign;
function flat(g,x,z,y,dx,dz,w,c){
 const n=Math.hypot(dx,dz)||1,a=-dz*w/n,b=dx*w/n;
 g.quad(x-a/2,y,z-b/2,[dx,0,dz],[a,0,b],g.color(c,1));
}
function panel(g,x,z,y,w,d,c){
 g.quad(x-w/2,y,z-d/2,[w,0,0],[0,0,d],g.color(c,1));
}
// Road stripes, kerbs and sidewalks follow the same tangent as each car.
function ribbon(g,s,t,inner,outer,y,c){
 const a=ring(s,inner),b=ring(s,outer),v=ring(t,inner),w=ring(t,outer);
 face(g,[a.x,y,a.z],[v.x,y,v.z],[w.x,y,w.z],[b.x,y,b.z],c);
}
const font={0:[7,5,5,5,7],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],
 5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,1,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7],A:[2,5,7,5,5],B:[6,5,6,5,6],P:[7,5,7,4,4]};
function glyph(g,text,x,y,z,r,ground=false,t=pale){
 for(const [n,k] of [...text].entries())for(const [j,v] of font[k].entries())for(let u=0;u<3;u++){
   if(!(v&(4>>u)))continue;
   const dx=((n-(text.length-1)/2)*4+u-1)*r,dy=(2-j)*r;
   if(ground)panel(g,x+dx,z-dy,y,r*1.04,r*1.04,t);
   else g.plane(x+dx,y+dy,z,r*1.03,r*1.03,t);
 }
}
function tree(g,x,z,i){
 const {box}=g,h=2.9+(i%4)*.54;
 box(x,.27,z,1.98,.35,1.87,steel);
 box(x,.47,z,1.85,.12,1.73,'#346959');
 box(x,1.3,z,.31,2.2,.31,'#785651');
 for(let j=0;j<3;j++){
   const a=1.56-j*.24,y=1.23+j*h*.235;
   for(let n=0;n<7;n++){
     const u=n*2*Math.PI/7,v=(n+1)*2*Math.PI/7;
     const pt=(t,r,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];
     face(g,pt(u,a,y),pt(v,a,y),pt(v,a*.29,y+h*.45),pt(u,a*.29,y+h*.45),['#267264','#2b8573','#419479'][j],.61+Math.cos(u)*.14,1.04);
   }
 }
}
function streetLight(g,p){
 const {box}=g,{x,z,a}=p,ax=-Math.sin(a),az=Math.cos(a);
 box(x,.46,z,.32,.81,.32,ink);box(x,2.87,z,.118,5.51,.118,steel);
 box(x+ax*.57,5.55,z+az*.57,.19+Math.abs(ax),.113,.19+Math.abs(az),steel);
 box(x+ax*1.19,5.46,z+az*1.19,.62,.12,.63,lit);
 box(x+ax*1.19,5.59,z+az*1.19,.71,.12,.67,ink);
 box(x,1.25,z,.134,.09,.134,amber);
}
function roads(g){
 const {box}=g,segments=220,step=perimeter/segments;
 panel(g,cx,cz,.027,141.1,64.8+GAP,'#414e61');
 panel(g,cx,cz,.073,135,58.1+GAP,stone);
 // Narrow pavements along the two sides and behind the building.
 panel(g,-45.1,3.48-GAP/2,.114,3.32,37.15+GAP,'#8b93a1');
 panel(g,44.97,3.48-GAP/2,.114,3.39,37.15+GAP,'#8b93a1');
 panel(g,0,DOOR-15.15,.113,90,3.37,'#7b879b');
 for(let i=0;i<segments;i++){
   const s=i*step,t=s+step;
   ribbon(g,s,t,-3.56,3.56,.122,asphalt);
   for(const d of [-1,1]){
     ribbon(g,s,t,3.51*d,7.06*d,.127,i%2?'#788599':'#727f93');
     ribbon(g,s,t,3.51*d,3.78*d,.135,i%3?'#a3b1c3':'#d1d5d8');
     ribbon(g,s,t,7.06*d,(d>0?8.01:7.22)*d,.112,d>0?'#375b59':steel);
     ribbon(g,s,t,3.14*d,3.218*d,.134,'#d4dbe3');
   }
   if(!crossings.some(q=>Math.abs(s-q+step*.5)<3.5)){
      ribbon(g,s,t,-.135,-.045,.138,'#f1bd58');
      ribbon(g,s,t,.045,.135,.138,'#f1bd58');
   }
 }
 for(const s of crossings){
   for(let i=-5;i<=5;i++)ribbon(g,s-2.05,s+2.05,i*.59-.158,i*.59+.158,.144,'#f4f1e3');
   for(const d of [-1,1]){
     ribbon(g,s+3.13*d,s+3.4*d,3.12*d,.22*d,.15,pale);
     ribbon(g,s-2.03,s+2.03,d*3.57,d*4.03,.15,amber);
   }
 }
 for(let k=0;k<19;k++){
   const s=perimeter*(k+.55)/19;
   if(crossings.some(q=>Math.abs(s-q)<7))continue;
   for(const d of [-1,1]){
     const q=ring(s,1.69*d),dx=-Math.cos(q.a)*d,dz=-Math.sin(q.a)*d;
     flat(g,q.x-1.36*dx,q.z-1.36*dz,.148,dx*2.38,dz*2.38,.18,pale);
     for(const sign of [-1,1])flat(g,q.x+1.12*dx,q.z+1.12*dz,.149,-.86*dx+sign*.49*dz,-.86*dz-sign*.49*dx,.192,pale);
   }
 }
 // Paved walk from the ticket hall to the parking office.
 for(let i=0;i<28;i++){
   panel(g,2+i*1.99,22.02,.137,1.974,1.52,'#8792a2');
   panel(g,2+i*1.99,22.43,.142,1.98,.082,'#e1b577');
 }
 panel(g,0,22.16,.151,5.7,2.14,'#9e334a');
 for(const sign of [-1,1])panel(g,sign*2.8,22.16,.154,.063,2.14,amber);
 trees.forEach((p,i)=>tree(g,p.x,p.z,i));
 for(const p of lamps)streetLight(g,p);
 for(const {x,z} of signals){
   box(x,1.32,z,.109,2.54,.109,steel);
   box(x,2.48,z,.51,1.04,.51,ink);
   box(x,2.66,z,.54,.19,.54,'#ff5a55');
   box(x,2.29,z,.54,.19,.54,mint);
 }
}
function car(g,x,z,a,paint,kind='car',y=.148){
 const c=Math.cos(a),s=Math.sin(a),tall=kind==='van',length=tall?1.15:1;
 const pt=(u,v,w)=>[x+u*c*length-s*w,y+v,z+u*s*length+c*w];
 const shell=(base,top,t,lit=.92)=>{
   const corners=([u,v,w,h])=>[[u-.21,h,w],[v+.2,h,w],[v,h,w-.18],[v,h,-w+.18],[v+.2,h,-w],[u-.21,h,-w],[u,h,-w+.18],[u,h,w-.18]].map(q=>pt(...q));
   const l=corners(base),r=corners(top);
   for(let i=0;i<8;i++)face(g,l[i],l[(i+1)%8],r[(i+1)%8],r[i],t,.63,lit);
   if(t!==ink){
     face(g,r[0],r[1],r[4],r[5],t,1.09);
     face(g,r[1],r[2],r[3],r[4],t,1);
     face(g,r[5],r[6],r[7],r[0],t,1);
   }
 };
 shell([1.96,-1.98,.85,.19],[2.04,-2.04,.928,.76],paint,1.07);
 shell([2.04,-2.04,.928,.76],[1.97,-1.98,.87,.886],paint,1.22);
 const h=tall?1.72:1.385,b=tall?-1.82:-1.53,e=tall?-1.72:-1.07;
 shell([1.18,b,.829,.887],[.55,e,.74,h],'#2e506c',1.5);
 shell([.575,e-.022,.76,h],[.522,e,.735,h+.076],paint,1.1);
 for(const d of [-1,1]){
   const lamp=(u,dx,v,dy,w,t)=>face(g,pt(u,v,w),pt(dx,v,w),pt(dx,dy,w),pt(u,dy,w),t);
   lamp(-.45,-.365,.886,h,.789*d,ink);
   for(const r of [-1.34,1.34]){
     const hub=pt(r,.331,.954*d);
     for(let i=0;i<9;i++){
       const angle=i*2*Math.PI/9,next=angle+2*Math.PI/9;
       const rim=(theta,radius)=>pt(r+Math.sin(theta)*radius/length,.331+Math.cos(theta)*radius,.96*d);
       face(g,rim(angle,.325),rim(next,.325),rim(next,.159),rim(angle,.159),'#152031');
       face(g,rim(angle,.16),rim(next,.16),hub,hub,'#a3adbd',i%2?1:.73);
     }
   }
   for(const k of [-1,1]){
      const X=2.026*k;
      face(g,pt(X,.588,.29*d),pt(X,.588,.74*d),pt(X,.75,.74*d),pt(X,.75,.29*d),k===1?'#ffefbb':'#ff4155');
   }
   lamp(-.76,-.56,.683,.73,.936*d,pale);
   lamp(.32,.52,.683,.73,.936*d,pale);
 }
 face(g,pt(-2.04,.38,-.2),pt(-2.04,.38,.2),pt(-2.04,.545,.2),pt(-2.04,.545,-.2),pale);
}
function motorbike(g,x,z){
 const {box}=g;
 for(const d of [-1,1]){
   box(x+d*.714,.45,z,.473,.58,.195,ink);
   box(x+d*.714,.45,z,.217,.237,.212,steel);
 }
 box(x,.66,z,1.47,.37,.447,'#21d8b6');
 box(x-.29,.91,z,.896,.155,.466,ink);
 box(x+.651,.947,z,.241,.663,.326,'#23b9aa');
 box(x+.65,1.27,z,.106,.065,.855,ink);
 box(x+.778,1.122,z,.084,.16,.24,lit);
}
function parking(g){
 const {box}=g;
 panel(g,55.9,2.9,.146,18.99,34.08,'#465163');
 for(let i=0;i<11;i++){
   for(const x of [49.7,62.1])panel(g,x,-12.15+3*i,.157,5.45,.095,pale);
 }
 for(const b of bays){
   const d=b.x<55?1:-1;
   box(b.x-d*2.43,.238,b.z,.226,.151,1.61,amber);
   panel(g,b.x-d*2.65,b.z,.156,.089,2.92,pale);
   glyph(g,b.id,b.x+2.22*d,.16,b.z,.086,true,b.taken?'#ced8de':'#91f6cc');
   if(b.taken)car(g,b.x-.17*d,b.z,d===1?0:Math.PI,paint[(b.id.charCodeAt(0)+Number(b.id.slice(1))*7)%paint.length]);
 }
 for(let i=0;i<11;i++)panel(g,55.92,-11.15+2.92*i,.155,.123,1.57,'#f3d28a');
 for(let i=0;i<6;i++)panel(g,54.83+i*.52,18.91,.159,.272,1.24,pale);
 for(const z of [-10,1,13])for(const x of [46.86,64.86]){
   box(x,2.44,z,.123,4.61,.123,steel);
   box(x,4.71,z,2.08,.18,.49,lit);
   box(x,4.86,z,2.17,.152,.54,ink);
 }
 // Ticket booth, canopy, illuminated parking logo and barrier.
 box(60.32,1.32,20.33,1.94,2.43,1.56,ink);
 box(60.32,1.87,20.33,2.015,1.01,1.6,'#4983a4');
 for(const d of [-1,1]){
   box(60.32+d*.935,1.51,21.14,.086,2.67,.094,steel);
   box(60.32+d*.935,1.51,19.55,.086,2.67,.094,steel);
 }
 box(60.32,2.72,20.33,2.74,.25,2.25,'#1b65a6');
 box(60.32,2.58,20.33,2.76,.047,2.265,mint);
 box(60.32,1.27,21.19,2.12,.097,.368,amber);
 box(60.32,3.65,20.33,1.69,1.69,.2,'#2460bc');
 glyph(g,'P',60.32,3.65,20.441,.236);
 box(57.72,.75,20.24,.51,1.2,.481,amber);
 box(57.72,1.213,20.24,.517,.29,.494,ink);
 for(let i=0;i<12;i++)box(57.43-i*.395,1.08,20.24,.396,.156,.117,i%2?pale:'#dd3f54');
 box(52.74,.79,20.24,.197,1.32,.192,steel);
 box(52.74,1.48,20.24,.356,.275,.288,mint);
}
// The same pedestrian detector controls both directions and the signal lights.
const traffic=new WeakMap();
export function carsAt(state,time,p){
 const occupied=crossings.map(s=>{
   const q=ring(s);
   return !!p&&Math.abs((p.x-q.x)*Math.cos(q.a)+(p.z-q.z)*Math.sin(q.a))<5.8&&
      Math.abs((p.x-q.x)*Math.sin(q.a)-(p.z-q.z)*Math.cos(q.a))<7.1;
 });
 if(!state.cars){
    state.cars=Array.from({length:16},(_,i)=>{
      const direction=i<8?1:-1;
      let s=wrap(i%8*perimeter/8+(direction>0?7:22));
      for(const q of crossings)if(Math.min(wrap(q-s),wrap(s-q))<6)s=wrap(q-direction*6);
      return {direction,s,paint:paint[i%paint.length],kind:i%5===1?'van':'car'};
    });
    state.time=time;
 }
 let elapsed=Math.max(0,Math.min(.65,time-state.time));
 state.time=time;
 while(elapsed>0){
   const dt=Math.min(.05,elapsed);elapsed-=dt;
   for(const car of state.cars){
      const d=car.direction;
      let space=Infinity;
      for(let i=0;i<crossings.length;i++){
        if(!occupied[i])continue;
        const gap=wrap((crossings[i]-car.s)*d);
        if(gap>5.25)space=Math.min(space,gap-5.53);
      }
      for(const other of state.cars)if(other!==car&&other.direction===d)space=Math.min(space,wrap((other.s-car.s)*d)-5.57);
      const ds=dt*Math.max(0,Math.min(6.3,space*1.8));
      car.s=wrap(car.s+ds*d);
   }
 }
 return {cars:state.cars,occupied};
}
export function streetGeometry(batch,immersive){
 append(batch,'boulevard',roads);
 append(batch,'parking',parking);
 append(batch,'neighborhood',neighborhood);
 if(immersive)append(batch,'horizon',horizon);
}
export function drawTraffic(batch,pilot,time){
 const g=solids(batch);
 let state=traffic.get(batch);
 if(!state){state={};traffic.set(batch,state);}
 const {cars,occupied}=carsAt(state,time,pilot?.walker);
 for(const vehicle of cars){
   const {x,z,a}=ring(vehicle.s,-vehicle.direction*1.63);
   car(g,x,z,a+(vehicle.direction===1?0:Math.PI),vehicle.paint,vehicle.kind);
 }
 for(const [i,p] of signals.entries()){
   const use=occupied[Math.floor(i/2)];
   g.box(p.x,2.66,p.z,.56,.202,.56,use?'#ff5658':'#3d424b');
   g.box(p.x,2.29,p.z,.56,.202,.56,use?'#3d424b':mint);
 }
 const my=bayBy(pilot?.pass?.id);
 for(const b of bays){
   const d=b.x<55?1:-1;
   panel(g,b.x+2.6*d,b.z,.162,.11,1.92,b.taken?'#e67a72':b===my?amber:mint);
 }
 if(my){
   const d=my.x<55?1:-1;
   if(pilot.pass.type==='bike')motorbike(g,my.x,my.z);
   else car(g,my.x-.18*d,my.z,d===1?0:Math.PI,'#20ceaf');
   for(const dir of [-1,1])panel(g,my.x,my.z+1.446*dir,.161,5.45,.118,amber);
 }
}
