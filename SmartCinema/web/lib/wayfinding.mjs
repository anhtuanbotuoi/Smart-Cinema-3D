import {wallFraction,wallsOf,lensNear,peopleFraction} from './walls.mjs';
import {seatCamera} from '../engine.mjs';
import {destination,localStop,routeTo,DECK,floorAt} from './walking.mjs';
import {atCar,atParking} from './grounds.mjs';
import {solids} from './architecture.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Pull the camera in immediately at a wall. Ease it back only after the
// line from the player's head to the camera has become clear again.
export function overShoulder(p,w,h,pilot=null,dt=0){
 const out=p.outside?1:0;
 const zoom=clamp(p.zoom,.68,1.55);
 // Frame the entrance from the pavement. Keep focal length independent of
 // gaze so turning the mouse in place never zooms the whole street.
 const porch=out*clamp((24-Math.abs(p.x))/13,0,1)*clamp((p.z-9.45)/2,0,1);
 const plaza=porch*clamp((p.z-19)/11,0,1);
 const factor=out?clamp(.594*w/h,.64,.94-.245*plaza):clamp(.49*w/h,.56,.79),focal=factor*h;
 const distance=(out?5.56+1.67*porch+plaza:4.22)/zoom;
 const elevation=out?2.39:2.67-.48*p.sit;
 const tilt=Math.atan2(elevation,distance)-Math.atan(((h<510?.201:.292)+plaza*(h<510?.08:0))/factor)+clamp(p.tilt-.05,-.36,.5);
 const off=Math.min(1.16,distance*w/focal*.119)*(p.seated?.35:1);
 const a=p.viewAngle;
 const dx=Math.sin(a),dz=-Math.cos(a);
 const vx=-dx*distance-dz*off,vz=-dz*distance+dx*off;
 const length=Math.hypot(vx,vz);
 const passing=!!(pilot?.transit?.kind==='front'||pilot?.admission?.crossing);
 const head=1.64-.51*p.sit;
 const wall=wallFraction(wallsOf(p),p.x,p.z,vx,vz,.16);
 const body=peopleFraction(pilot?.crowd,p.x,p.y+head,p.z,vx,elevation-head,vz);
 const limit=passing?0:Math.min(wall,body)*length;
 let reach=limit;
 if(pilot){
   const before=pilot.arm??limit;
   if(before<limit){
     const t=clamp(dt,0,.12);
     reach=Math.min(limit,before+Math.min(5.7*t,(limit-before)*(1-Math.exp(-9*t))));
     if(limit-reach<.012)reach=limit;
   }
   pilot.arm=reach;
   pilot.extending=reach<limit;
 }
 const t=clamp((reach-.42)/1.55,0,1),ease=t*t*(3-2*t);
 const k=reach/length*ease;

 const eye=[p.x+vx*k,p.y+head+(elevation-head)*k,p.z+vz*k];
 const aim=[eye[0]+dx,eye[1],eye[2]+dz];
 const pitch=p.tilt+(tilt-p.tilt)*ease;
 const cam=seatCamera(w,h,eye,aim,0,pitch,1,{near:lensNear(w,h,focal),focal,far:184});
 // In tight corners, transition to eye level instead of drawing the inside of a head.
 cam.hideBody=reach<1.88;
 return cam;
}
export function atEye(p,w,h){
 const y=p.y+1.64-.51*p.sit+.028*Math.sin(2*p.step)*p.walk;
 const pos=[p.x,y,p.z],aim=[p.x+Math.sin(p.gaze),y,p.z-Math.cos(p.gaze)];
 const zoom=p.zoom*(w<h?1.13:p.outside?1.04:.93);
 const cam=seatCamera(w,h,pos,aim,0,p.tilt,zoom,{near:lensNear(w,h,.53*w*zoom)});
 cam.hideBody=true;
 return cam;
}
// Projection and pointer picking use the same pose even when the renderer
// reduces its resolution on a slow device. Never advance the camera twice.
export function resizedLens(cam,w,h){
 return {...cam,w,h,origin:[w/2,h/2],focal:cam.focal*h/cam.h};
}
// Invert the same projection for tapping pavement or an auditorium aisle.
export function groundHit(cam,p,sx,sy){
 const u=(sx-cam.origin[0])/cam.focal,v=(sy-cam.origin[1])/cam.focal;
 const dir=cam.z.map((z,i)=>z+cam.x[i]*u+cam.y[i]*v);
 if(dir[1]>=-.009)return null;
 let {x,z}=p;
 for(let i=0;i<4;i++){
   const d=((p.upper?DECK:floorAt(x,z))-cam.eye[1])/dir[1];
   if(d<cam.near||d>113)return null;
   x=cam.eye[0]+d*dir[0];z=cam.eye[2]+d*dir[2];
 }
 return {x,z};
}
export function routeHint(pilot){
 const p=pilot.walker;
 if(!pilot.guide||p.seated||p.sequence||pilot.busy||pilot.admission?.line||pilot.admission?.crossing)return null;
 let path=p.path,goal=path.at(-1),key=p.to;
 if(!goal){
   if(p.outside){
     if(p.atDoor||atParking(p)||atCar(p,pilot.pass))return null;
     key='porch';
   }else if(p.upper){
     if(p.current===pilot.goal)return null;
     key=pilot.goal;
   }else{
     if(p.inside&&!p.target||p.current===pilot.goal||p.current==='lift')return null;
     key=pilot.goal;
   }
   goal=key==='chair'?p.target:localStop(key,p.level);
   if(!goal||dist(p,goal)<.88)return null;
   const prev=pilot.hintCache;
   if(!prev||prev.key!==key||prev.access!==p.access||dist(p,prev)>.41||dist(goal,prev.goal)>.01){
      pilot.hintCache={x:p.x,z:p.z,key,access:p.access,goal,path:routeTo(p,goal,p.access)};
   }
   path=pilot.hintCache.path;
   if(!path?.length)return null;
 }
 const label=({porch:'Cửa chính',foyer:'Lối ra',exitDoor:'Cửa phòng',point:'Điểm đã chọn',toSofa:'Ghế nghỉ',tour:'Vòng quanh rạp'})[key]||goal.label||destination(key)?.label||'Điểm đến';
 const points=[p,...path],len=path.reduce((n,q,i)=>n+dist(q,points[i]),0);
 const first=path.find(q=>dist(q,p)>.36)||goal;
 return {points,label,len,angle:Math.atan2(first.x-p.x,p.z-first.z)-p.viewAngle};
}
export function paintGuide(b,pilot){
 const p=pilot.walker,g=solids(b),way=pilot.hint;
 if(way){
   let toNext=.81+(way.len%1.37);
   for(let i=1;i<way.points.length;i++){
     const a=way.points[i-1],v=way.points[i],l=dist(a,v);
     if(l<.001)continue;
     const dx=(v.x-a.x)/l,dz=(v.z-a.z)/l;
     for(;toNext<l;toNext+=1.37){
       const x=a.x+dx*toNext,z=a.z+dz*toNext;
       if(Math.hypot(x-p.x,z-p.z)>34&&p.mode!=='all')continue;
       const y=(p.upper?DECK:floorAt(x,z))+(p.inside?.129:.047);
       for(const sign of [-1,1])for(const [r,c,k] of [[.15,'#135756',0],[.096,'#72ffe0',.008]]){
         const u=[-dx*.29+sign*dz*.253,0,-dz*.29-sign*dx*.253];
         g.quad(x+dx*.17,y+k,z+dz*.17,u,[-dx*r,0,-dz*r],g.color(c,1),g.color(c,.92));
       }
     }
     toNext-=l;
   }
 }
 if(pilot.guide&&p.inside&&p.target&&!p.seated&&!p.sequence&&!pilot.admission.crossing){
   const {px:x,py:y,pz:z}=p.target;
   for(const d of [-1,1]){
     g.box(x+d*.377,y-.461,z,.038,.728,.08,'#36e6bd');
     g.box(x,y-.46+.36*d,z,.79,.04,.08,'#36e6bd');
     g.box(x+d*.382,y-.826,z-.29,.046,.03,.6,'#4afad7');
     g.quad(x,y+.099,z,[.208*d,.24,0],[0,.097,0],g.color('#76ffe0',1));
   }
 }
}
export function outdoorMap(){
 return `<svg class="outsidePlan" viewBox="-60 -38 142 76" aria-hidden="true">
   <rect x="-50.5" y="-28.6" width="123" height="55.8" rx="9" stroke="#53637a" fill="#213146" stroke-width="7"/>
   <rect x="-50.5" y="-28.6" width="123" height="55.8" rx="9" stroke="#ffd378" stroke-width=".64" stroke-dasharray="3 1.3" fill="none"/>
   <rect x="-43.3" y="-21.4" width="86.6" height="31" rx="1.7" fill="#44536a"/>
   <rect x="-3" y="9.7" width="6" height="13.2" fill="#c04556"/>
   <rect x="46.5" y="-13.4" width="19" height="31.4" fill="#395967"/>
   <path d="M-2 23V31M0 23V31M2 23V31" stroke="#dee8f2" stroke-width="1"/>
   <path d="M47 -11H53M47 -6H53M47 -1H53M47 4H53M47 9H53M47 14H53M59 -11H65M59 -6H65M59 -1H65M59 4H65M59 9H65M59 14H65" stroke="#95c1c3"/>
   <text x="-22" y="1" fill="#e8eff9" style="font:600 6px Arial">SMART CINEMA</text>
   <polyline class="streetLine" points="" stroke="#73ffdb" stroke-width=".94" fill="none" stroke-dasharray="1.9 1.1"/>
 </svg>`;
}
