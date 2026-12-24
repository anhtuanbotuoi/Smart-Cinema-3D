import {DOOR} from './layout.mjs';
import {outsideFront,outsideRear} from './walls.mjs';
// The drive, kerbs and cars all use one rounded rectangular centre line (metres).
export const road={left:-50.5,right:72.5,back:DOOR-20.6,front:27.2,r:9,half:3.48};
const {left,right,back,front,r}=road;
export const cx=(left+right)/2,cz=(back+front)/2;
const width=right-left-2*r,height=front-back-2*r,arc=r*Math.PI/2;
export const perimeter=2*(width+height)+4*arc;
export const wrap=s=>(s%perimeter+perimeter)%perimeter;
export function ring(s,d=0){
  s=wrap(s);
  const straight=(x,z,a)=>({x:x+d*Math.sin(a),z:z-d*Math.cos(a),a});
  const corner=(x,z,a)=>({x:x+(r+d)*Math.sin(a),z:z-(r+d)*Math.cos(a),a});
  if(s<width)return straight(left+r+s,back,0);
  if((s-=width)<arc)return corner(right-r,back+r,s/r);
  if((s-=arc)<height)return straight(right,back+r+s,Math.PI/2);
  if((s-=height)<arc)return corner(right-r,front-r,Math.PI/2+s/r);
  if((s-=arc)<width)return straight(right-r-s,front,Math.PI);
  if((s-=width)<arc)return corner(left+r,front-r,Math.PI+s/r);
  if((s-=arc)<height)return straight(left,front-r-s,1.5*Math.PI);
  return corner(left+r,back+r,1.5*Math.PI+(s-height)/r);
}
export const crossings=[-left-r,width+arc+height/2,width+height+2*arc+right-r,2*width+3*arc+1.5*height];
export function roadDistance(x,z){
 const a=Math.abs(x-cx)-width/2,b=Math.abs(z-cz)-height/2;
 return Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b))-r;
}
export const outsideAt=(x,z)=>z>9.45||Math.abs(x)>43.38||z<DOOR-13.52;
export const bays=Array.from({length:20},(_,i)=>{
 const col=i>=10,n=i%10;
 return {id:(col?'B':'A')+String(n+1).padStart(2,'0'),x:col?62.1:49.7,z:-10.65+3*n,walkX:col?58.42:53.38,
   taken:[0,2,3,6,8,11,13,14,17,19].includes(i)};
});
export const bayBy=id=>bays.find(v=>v.id===id);
export const carStop=bay=>({key:'car',x:bay.walkX,z:bay.z,label:'Xe của bạn · '+bay.id,px:bay.x,pz:bay.z,py:2.6});
export const lotKey='smartcinema.parking.v1';
export function readPass(value){
 try{
   const obj=JSON.parse(value),b=bayBy(obj?.id);
   return b&&!b.taken&&/^[A-Z0-9]{4}$/.test(obj.serial)&&['car','bike'].includes(obj.type)
    ?{id:b.id,type:obj.type,serial:obj.serial}:null;
 }catch{return null;}
}
export const outdoorStops=[
 {key:'parking',label:'Bãi đỗ xe',x:58.47,z:21.63,px:60.38,pz:20.37,py:4.3},
 {key:'rear',label:'Đường sau rạp',x:0,z:DOOR-15.39,px:0,pz:DOOR-15.39,py:1.3},
 {key:'west',label:'Đường phía tây',x:-45.21,z:cz,px:-45.21,pz:cz,py:1.5},
 {key:'east',label:'Đường phía đông',x:66.94,z:cz,px:66.94,pz:cz,py:1.5}
];
export const gatePosition=outdoorStops[0];
export const atParking=p=>Math.hypot(p.x-gatePosition.x,p.z-gatePosition.z)<2.65;
export const atCar=(p,pass)=>{
 const b=bayBy(pass?.id);
 return b&&Math.hypot(p.x-b.walkX,p.z-b.z)<1.75;
};
export const trees=[];
for(let s=1;s<perimeter;s+=8.6){
 const p=ring(s,7.61);
 if(Math.abs(p.x)>3.9&&Math.abs(p.z-cz)>3.9)trees.push(p);
}
export const lamps=[];
for(let s=5;s<perimeter;s+=14.2){
 const p=ring(s,3.98);
 if(Math.abs(p.x)>3.9&&Math.abs(p.z-cz)>3.9)lamps.push(p);
}
export const signals=crossings.flatMap(s=>[ring(s-2.96,-4),ring(s+2.96,4)]);
export const porchLimit=10.18;
export function outdoorWalk(x,z){
 const d=roadDistance(x,z);
 if(d>6.98||Math.abs(x)<43.88&&z<(Math.abs(x)<11.92?porchLimit:outsideFront+.33)&&z>outsideRear-.34)return false;
 // Cross the carriageway only on the four pedestrian crossings.
 if(Math.abs(d)<3.81)return Math.abs(x)<2.1||Math.abs(z-cz)<2.1;
 if(d>3.8&&lamps.some(a=>(x-a.x)**2+(z-a.z)**2<.305))return false;
 if(Math.abs(d)<4.8&&signals.some(a=>(x-a.x)**2+(z-a.z)**2<.28))return false;
 if(x>46.5&&x<65.45){
   if(z> -12.58&&z<18.06&&(x<52.79||x>59.04))return false;
   if(z>19.06&&z<21.58&&x>59.01&&x<61.64)return false;
   if(z>19.68&&z<20.72&&x>52.44&&x<58.14)return false;
 }
 return true;
}
export function streetTour(p,routeTo){
 // Clockwise from the main crossing, loop around the cinema and the car park.
 const pts=[[0,22.17],[-44.7,21.64],[-45.12,cz],[-44.8,DOOR-15.07],[0,DOOR-15.26],[65.8,DOOR-14.72],[66.9,cz],[66.19,21.62],[58.47,21.63],[0,22.17],[0,10.89]];
 const path=[];
 for(const [x,z] of pts){
   const part=routeTo(path.at(-1)||p,{x,z},p.access);
   if(!part)return null;
   path.push(...part);
 }
 return path;
}
