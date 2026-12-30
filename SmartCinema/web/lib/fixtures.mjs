import {solids} from './architecture.mjs';
import {decks,roomX,DOOR,templateRoom} from './layout.mjs';

// Wall-mounted equipment is solid geometry in the same depth buffer as the doors.
const navy='#0d1727',steel='#445770',aqua='#64f4ce',red='#ff5d6f',amber='#ffbd60';
const segments=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'];
function display(g,x,y,z,scale,sign=1){
 const tile=(a,b,w,h,c)=>g.plane(x+a*scale*sign,y+b*scale,z,w*scale,h*scale,c);
 function digits(str,offset,tint){
   let u=offset;
   for(const n of str){
     if(n===':'){
       for(const v of [-.083,.083])tile(u,v,.047,.047,tint);
       u+=.22;continue;
     }
     for(const k of segments[Number(n)]){
       const i='abcdefg'.indexOf(k);
       const a=[0,.103,.103,0,-.103,-.103,0][i],b=[.21,.105,-.105,-.21,-.105,.105,0][i];
       tile(u+a,b,a?.037:.187,a?.178:.037,tint);
     }
     u+=.32;
   }
 }
 return {tile,digits};
}
function gatePanel(g,id,r){
 const x=roomX(id)+3.17,z=DOOR+.65,y=2.57;
 const tint=r.pause?amber:r.free?aqua:red;
 g.box(x,y,z,2.36,1.58,.15,steel);
 g.plane(x,y,z+.079,2.27,1.49,navy,.57);
 const screen=display(g,x,y+.29,z+.09,.86);
 screen.tile(-1.08,0,.27,.20,r.power?r.color:steel);
 screen.tile(-.89,0,.06,.15,r.power?r.color:steel);
 if(r.show)screen.digits(r.show.time,-.55,r.pause?steel:'#d6ecff');
 const seats=display(g,x,y-.25,z+.09,.77);
 seats.tile(-1.15,.05,.25,.21,tint);
 seats.tile(-1.15,-.126,.38,.059,tint);
 for(const a of [-.98,-1.32])seats.tile(a,-.04,.053,.18,tint);
 seats.digits(String(r.free).padStart(2,'0'),-.69,tint);
 for(let i=0;i<10;i++)seats.tile(.01+i*.13,0,.08,.29,i<Math.round(r.free/r.capacity*10)?tint:'#313d55');
 g.plane(x,y-.64,z+.09,2.13,.041,tint);
 if(r.pause){
   for(let i=-5;i<=5;i++)g.quad(x+i*.186-.08,y+.532,z+.093,[.097,0,0],[.113,.12,0],g.color(amber,1));
 }
 if(r.staff)g.plane(x+1.03,y+.27,z+.09,.072,.29,aqua);
}
function operationsDesk(g,site){
 // All employees use the one time clock next to the three existing consoles.
 const x=11.12,z=7.10;
 g.box(x,1.11,z,.56,.07,.34,steel);
 g.box(x,1.35,z,.13,.47,.115,'#283343');
 g.box(x,1.59,z,.53,.64,.128,'#111d30');
 g.plane(x,1.65,z-.069,.451,.395,'#304763');
 const clock=display(g,x,1.654,z-.08,.5,-1);
 clock.digits(String(Math.min(site.onDuty,99)).padStart(2,'0'),-.16,aqua);
 for(const facing of [-1,1]){
   g.plane(x,1.335,z+.071*facing,.376,.039,aqua);
   g.plane(x,1.89,z+.071*facing,.432,.025,amber);
 }
 // Three rows match the physical order on the three floors.
 g.box(12.2,3.22,8.83,8.64,2.37,.20,'#1a2232');
 for(const dir of [-1,1]){
   const side=8.83+dir*.11;
   g.plane(12.2,4.34,side,8.41,.036,'#fd526a');
   for(let floor=0;floor<3;floor++)decks[floor].forEach((id,k)=>{
     const r=site.rooms[id],cx=12.2+dir*(k-2.5)*1.36,cy=2.52+.699*floor;
     const c=r.pause?amber:r.power?r.color:'#657286';
     g.plane(cx,cy,side,1.28,.618,navy);
     const f=display(g,cx,cy,side+.011*dir,.84,dir);
     f.digits(String(id).padStart(2,'0'),-.52,c);
     f.tile(.31,.126,.63,.061,c);
     f.tile(.31,-.015,.63,.057,r.staff?aqua:'#495471');
     for(let n=0;n<6;n++)f.tile(.047+.105*n,-.171,.077,.111,n<Math.round(6*r.free/r.capacity)?aqua:'#364254');
   });
 }
}
export function fixtures(batch,site,{level,room,lobby,interview}){
 if(!site||interview)return;
 const g=solids(batch),floor=level||1;
 if(lobby){
   if(floor===1)operationsDesk(g,site);
   for(const id of decks[floor-1])gatePanel(g,id,site.rooms[id]);
 }
 // Each floor reuses the same shell. Resolve the real room before toggling its projector.
 batch.projectors={};batch.replaced=new Set();
 for(const id of decks[floor-1]){
   const r=site.rooms[id];batch.projectors[templateRoom(id)]=r.power;
   if(room&&id!==room)continue;
   if(r.seating){
     const {xyz,rgb,tri}=r.seating,offset=batch.vCount;
     while(offset+xyz.length/3>=batch.capacity||batch.n+tri.length>=batch.idx.length)batch.grow();
     batch.positions.set(xyz,offset*3);batch.colors.set(rgb,offset*3);
     for(let i=0;i<tri.length;i++)batch.idx[batch.n++]=offset+tri[i];
     batch.vCount+=xyz.length/3;batch.replaced.add(templateRoom(id));
   }
   if(r.light==='default')continue;
   const center=roomX(id);
   for(const sign of [-1,1]){
     const x=center+sign*.809;
     const rows=r.capacity===40?5:r.capacity===48?6:7;
     for(let j=0;j<rows;j++){
       const z=DOOR-1.04-((7-rows)*.5+j)*1.46;
       g.box(x,.241+(rows-1-j)*.145,z,.058,.033,.98,r.color);
     }
     g.box(center+sign*4.75,3.94,DOOR-11.86,.037,.041,.155,r.color);
   }
   g.box(center,3.94,DOOR-11.86,9.5,.044,.077,r.color);
 }
}
