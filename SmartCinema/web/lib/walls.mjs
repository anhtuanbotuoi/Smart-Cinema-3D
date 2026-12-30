import {podWalls,upperWalls,ticketFront} from './booths.mjs';
import {plots} from './district.mjs';
import {stationWalls,DOOR,hallWidth} from './layout.mjs';
import {rooms,roomX} from './cinema.mjs';

// Closed obstacles in floor coordinates [left, right, back, front] in metres.
// Wall faces include the raised acoustic panels and door trims.
export const outsideFront=10.17, outsideRear=DOOR-14.12;
const street=[
  [-43.1,43.1,outsideRear,9.84],
  [-43.1,-12.28,9.75,outsideFront],[12.28,43.1,9.75,outsideFront],
  [59.14,61.51,19.19,21.45]
];
for(const d of [-1,1])for(const x of [7.92,11.79])
  street.push([d*x-.26,d*x+.26,9.5,11.34]);
export const residences=plots.map(h=>h.obstacle);
export const cinemaWalls=street.slice();
street.push(...residences);
const enclosure=[
  [-43,43,DOOR-11,DOOR-8],[-43,43,9.36,10],
  [-44,-42.58,DOOR-14,10],[42.58,44,DOOR-14,10],
  [-43,-6.09,DOOR-14,DOOR+.588],[6.09,43,DOOR-14,DOOR+.588],...stationWalls
];
const lounge=[...enclosure,...upperWalls];
const ticket=ticketFront(1);
const lobby=[...enclosure,...podWalls,[-28.3,-19.7,4.055,4.335],[ticket.left,ticket.right,ticket.z-.32,ticket.z+.5]];
export const hallHalfWidth=n=>hallWidth(n)*.5;
const halls=rooms.map(({id})=>{
  const cx=roomX(id),side=hallHalfWidth(id)-.33;
  return [
    [-46,46,DOOR-15,DOOR-11.88],[-46,46,DOOR+.088,10],
    [-46,cx-side,DOOR-14,10],[cx+side,46,-14,10]
  ];
});
export function wallsOf(p){
  return p.inside?halls[p.inside-1]:p.outside?street:p.upper?lounge:lobby;
}

// Sweep the segment, not just its endpoint. Expanding each obstacle protects
// the complete near plane, including both corners on a wide monitor.
export function wallFraction(boxes,x,z,dx,dz,pad=0){
  let hit=1;
  for(const [left,right,back,front] of boxes){
    let lo=0,hi=hit;
    if(Math.abs(dx)<1e-9){
      if(x<left-pad||x>right+pad)continue;
    }else{
      const a=(left-pad-x)/dx,b=(right+pad-x)/dx;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
      if(lo>hi)continue;
    }
    if(Math.abs(dz)<1e-9){
      if(z<back-pad||z>front+pad)continue;
    }else{
      const a=(back-pad-z)/dz,b=(front+pad-z)/dz;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo<=hi)hit=lo;
  }
  return hit;
}
// Vertical body volumes give shoulders, hair and hats clearance. The test
// also checks height so that a high camera can pass above a seated patron.
export function peopleFraction(crowd,x,y,z,vx,vy,vz,pad=.18,ignore=null){
 const a=vx*vx+vz*vz;
 if(!a||!crowd)return 1;
 let hit=1;
 for(const person of crowd){
   if(ignore&&Math.hypot(ignore.x-person.x,ignore.z-person.z)<.04)continue;
   const dx=person.x-x,dz=person.z-z,r=.366+pad;
   const mid=(dx*vx+dz*vz)/a,perp=(dx*vz-dz*vx)**2/a;
   if(perp>r*r)continue;
   const half=Math.sqrt((r*r-perp)/a),start=Math.max(0,mid-half),end=Math.min(hit,mid+half);
   if(start>end)continue;
   const top=person.y+2.16-.36*(person.sit||0)+pad;
   if(y+vy*(vy>=0?start:end)>top)continue;
   hit=start;
 }
 return hit;
}
export function visibleFrom(p,cam,point,crowd){
  const x=cam.eye?.[0]??p.x,z=cam.eye?.[2]??p.z;
  if(wallFraction(wallsOf(p),x,z,point.x-x,point.z-z)!==1)return false;
  const y=cam.eye?.[1]??(p.y+1.64);
  return peopleFraction(crowd,x,y,z,point.x-x,point.y+1.7-y,point.z-z,-.09,point)===1;
}
export function lensNear(w,h,focal){
  return Math.min(.038,.104/Math.hypot(1,w/(2*focal),h/(2*focal)));
}
