import {foodFront} from './booths.mjs';
export {foodFront};

// Local x runs from the register to the pickup window. The upper floors face
// the opposite direction. Planning the queue once keeps its collision bounds,
// equipment, hands and pedestrians in the same frame of reference.
export const rail={from:2.17,to:3.84,z:2.12};
export function ropeBlocks(x,z,level){
 if(x< -29||x> -19)return false;
 const a=foodFront(level),u=Math.abs(x-a.x),v=(z-a.z)*a.dir;
 return u>rail.from-.28&&u<rail.to+.28&&Math.abs(v-rail.z)<.31;
}
export function nearWindow(p){
 if(!p||p.current!=='food'||p.inside||p.outside||p.to)return false;
 const a=foodFront(p.level),v=(p.z-a.z)*a.dir;
 return v>=.54&&v<2.32&&Math.abs(p.x-a.x)<3.85;
}
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const cycle=6.6,rotation=Math.PI/2;
// The same clock drives the next customer stepping up and the previous one
// leaving. People never create real sales, consume stock or reserve tickets.
export function serviceLine(t,level,density=1){
 const front=foodFront(level),phase=t+level*.73;
 const frame=Math.floor(phase/cycle),now=phase-frame*cycle,out=[];
 const project=(x,z,dir)=>({x:front.x+front.dir*x,z:front.z+front.dir*z,dir:dir+(front.dir<0?Math.PI:0),y:.244});
 const arrive=1.12,depart=5.25;
 for(let n=-1;n<=3;n++){
   const id=frame-n;
   if(density===0&&id%3!==0||density===1&&(id%3+3)%3===1)continue;
   const u=now+cycle*n;
   let x,z,angle,walk=0,action=0,holding=false;
   // Wait to the left, step forward to pay, then move along the granite.
   if(u< -cycle+3.1){
     x=-7.12+(u+cycle)*1.37;z=1.36;angle=rotation;walk=1;
   }else if(u<0){
     x=-2.873;z=1.36;angle=rotation-.82*smooth((u+3.5)/.5)+.82*smooth((u+.39)/.39);
   }else if(u<arrive){
     const k=u/arrive;
     x=-2.873+1.514*k;z=1.36-.37*smooth(k);angle=rotation*(1-smooth((k-.53)/.47));walk=1;
   }else if(u<depart){
     x=-1.359;z=.99;angle=rotation*smooth((u-depart+.37)/.37);
     action=smooth((u-arrive)/.45)*(1-smooth((u-depart+.86)/.45))*.98;
   }else if(u<7.48){
     const k=(u-depart)/2.23;
     x=-1.359+2.616*k;z=.99+.247*Math.sin(k*Math.PI);
     angle=rotation*(1-smooth((k-.8)/.2));walk=1;
   }else if(u<9.68){
     x=1.257;z=.99;angle=rotation*smooth((u-9.1)/.58);holding=u>8.9;
     action=.85*smooth((u-8.2)/.52);
   }else{
     x=1.257+(u-9.68)*1.35;z=.99+.34*smooth((u-9.68)/.97);angle=rotation;
     holding=true;walk=1;
   }
   if(x>6.4||x< -6.6)continue;
   const number=(((id%9)+9)%9);
   const carry=holding?(number%3===2?'drink':number%3?'duo':'combo'):'';
   out.push({...project(x,z,angle),walk,action,step:x*4.61,carry,id:83+number*7+number%2+((number%3)===2?1:0),queue:true});
 }
 const active=now>arrive&&now<depart&&out.some(q=>q.action&&!q.carry&&Math.abs(q.x-(front.x-front.dir*1.359))<.1);
 const gives=out.some(q=>!q.carry&&Math.abs(q.x-(front.x+front.dir*1.257))<.07);
 const servers=[-1,1].map((k,i)=>{
   const attend=i?gives:active;
   const mix=attend?1:0,reach=attend?.63+.12*Math.cos(t*5):.15;
   const p=project(k*(.868+Math.sin(t*.92+k)*.072),-.887+.054*Math.sin(t*1.5+k),Math.PI+k*(.06+.13*Math.sin(t*1.8)));
   return {...p,y:level>1?.224:.31,id:30+3*i+(level-1)*8,staff:true,action:reach,serving:true,speaking:mix*Math.abs(Math.cos(t*8.3))};
 });
 return {guests:out,servers,gives};
}
