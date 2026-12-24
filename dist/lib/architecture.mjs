import {roomFloor,moveBank,vipRoom,roomLight} from './layout.mjs';
import {hallHalfWidth} from './walls.mjs';

import {rooms,roomX,rowPitch} from './cinema.mjs';
const colours=new Map();
function color(value,gain){
 const key=value+gain;
 if(!colours.has(key))colours.set(key,[1,3,5].map(i=>Math.min(255,Math.round(parseInt(value.slice(i,i+2),16)*gain))));
 return colours.get(key);
}
const digits=['abcefd','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'];

export function face(g,a,b,c,d,t,m=1,n=m){
 const k=g.batch.vCount,B=g.batch;
 if(k+4>=B.capacity)B.grow();
 for(const [i,p] of [a,b,c,d].entries()){
   const j=B.vCount++*3;
   B.positions.set(p,j);B.colors.set(g.color(t,i>1?n:m),j);
 }
 B.idx.set([k,k+1,k+2,k,k+2,k+3],B.n);B.n+=6;
}

export function solids(b){
 const quad=(x,y,z,u,v,c,c2=c)=>{
   const k=b.vCount;if(k+4>=b.capacity)b.grow();
   for(let i=0;i<4;i++){
     const j=b.vCount++*3,h=i===1||i===2,t=i>1;
     b.positions[j]=x+(h?u[0]:0)+(t?v[0]:0);
     b.positions[j+1]=y+(h?u[1]:0)+(t?v[1]:0);
     b.positions[j+2]=z+(h?u[2]:0)+(t?v[2]:0);
     b.colors.set(t?c2:c,j);
   }
   b.idx.set([k,k+1,k+2,k,k+2,k+3],b.n);b.n+=6;
 };
 const plane=(x,y,z,w,h,t,g=1)=>quad(x-w/2,y-h/2,z,[w,0,0],[0,h,0],color(t,g),color(t,1));
 const box=(x,y,z,w,h,d,t)=>{
   const c=color(t,.55),v=color(t,1.15),a=x-w/2,f=y-h/2;
   plane(x,y,z+d/2,w,h,t,.76);plane(x,y,z-d/2,w,h,t,.69);
   for(const l of [a,a+w])quad(l,f,z-d/2,[0,0,d],[0,h,0],c,color(t,.84));
   for(const l of [f,f+h])quad(a,l,z-d/2,[w,0,0],[0,0,d],l===f?c:v);
 };
 const digit=(num,x,y,z,t)=>{
   for(const letter of digits[num]){
     const i='abcdefg'.indexOf(letter);
     const a=[0,.104,.104,0,-.104,-.104,0][i],d=[.204,.1,-.1,-.204,-.1,.1,0][i];
     plane(x+a,y+d,z,a?.038:.181,a?.172:.038,t);
   }
 };
 return {batch:b,plane,quad,box,digit,color};
}
// Geometry shares the actors' depth buffer, so both the crowd and the camera
// pass between the actual sliding leaves rather than through a painted door.
export function entranceGeometry(b,{first,room,aperture,open,walking=false,lobby,level=0}){
 const {plane,quad,box,digit}=solids(b);
 if(first&&lobby&&level<2){
   // Return the lobby wall around the front door. The door slides outside
   // the wall, so its jambs also have to cover the depth of the recess.
   for(const d of [-1,1])box(d*2.072,2.51,9.56,.116,4.77,.4,'#273348');
   box(0,5.023,9.57,4.28,.94,.44,'#242d40');
   box(0,.123,9.58,4.23,.148,.53,'#5a6272');
   box(0,.094,4.92,85.52,.13,9.54,'#53596b');
   // Solid back panels keep the ticket signs readable only from the front.
   for(const x of [-15,-12.95]){
     box(x,1.8,7.48,.72,.195,.235,'#1c2133');
     plane(x,1.31,6.954,.636,.76,'#222c42',.75);
     plane(x,1.65,6.949,.545,.02,'#79ead8');
     for(let i=0;i<6;i++)plane(x,1.05+i*.045,6.947,.465,.018,'#090f1d');
     plane(x,1.46,6.948,.226,.039,'#7694ac');
   }
   quad(-42.8,5.46,.38,[85.6,0,0],[0,0,9.1],color('#2b3348',1),color('#131b2f',1));
   for(const j of [-1,1]){
     const x=j*42.65;
     quad(x,.17,.34,[0,0,9.14],[0,5.35,0],color('#4a5261',1),color('#1d2333',1));
     plane(j*22.43,2.78,9.41,40.75,5.38,'#333d52',.6);
     for(let i=0;i<25;i++){
       const a=(i*1.62+2.71)*j;
       plane(a,2.61,9.38,1.44,4.65,'#455576',.38);
       plane(a,4.49,9.37,1.35,.035,'#ffe0b3');
     }
   }
   plane(0,5.08,9.4,4.12,.88,'#121c2a');
   for(const z of [1.67,4.3,7.87]){
     for(let i=-20;i<=20;i++)quad(i*2.07-.89,5.438,z,[1.78,0,0],[0,0,.085],color(z===4.3?'#8ef2ff':'#ffdfb3',1));
   }
 }
 const startBank=b.vCount;
 for(const r of rooms){
   if(roomFloor(r.id)!==(level||roomFloor(room)))continue;
   const id=r.id,x=roomX(id),vip=vipRoom(id),led=roomLight(id),shift=id===aperture?open:0;
   if(!lobby&&id!==room&&room)continue;
   // Dimensions are shared by the moving door panels, wall mask, frame
   // and sill. Both faces stay sealed even from a very oblique angle.
   const wide=hallHalfWidth(id),half=1.57,base=.17,top=3.78;
   const gap=shift*(half+.075),h=top-base,mid=(top+base)*.5;
   if(first||walking){
     for(const side of [-1,1]){
       const end=wide+.06;
       plane(x+side*(end+gap)*.5,mid,.312,end-gap+.012,h+.036,'#272234');
       // A solid partition reaches right up to the lintel. Panels and
       // illuminated strips on its corridor face follow the hall colour.
       const panelSpan=wide-half;
       const cx=x+side*(half+panelSpan*.5);
       box(cx,2.78,.32,panelSpan+.064,5.56,.28,'#292e40');
       for(let k=0;k<7;k++){
         const a=x+side*(half+.22+(k+.5)*(panelSpan-.22)/7);
         box(a,2.61,.49,(panelSpan-.22)/7-.043,4.73,.12,vip?(k%2?'#4b3447':'#5c4152'):(k%2?'#393d53':'#41465e'));
         plane(a,1.48,.561,.475,.034,led);
       }
       box(cx,.265,.492,panelSpan-.01,.274,.173,'#181f33');
       plane(cx,.42,.59,panelSpan-.12,.039,'#ffcf8f');
       box(cx,5.197,.449,panelSpan+.01,.637,.19,'#232d42');
       box(x+side*(wide-.088),2.76,.371,.173,5.51,.419,'#222b41');
       plane(x+side*(wide-.088),2.717,.586,.029,4.26,led);
       plane(cx,4.78,.56,panelSpan-.12,.045,'#ffcf8f');
     }
     box(x,(5.6+top)/2,.292,2*half+.086,5.63-top,.31,'#1d2334');
     box(x,.092,.38,2*half+.24,.214,.89,'#424a5c');
     box(x,5.508,.339,2*wide+.011,.16,.501,'#394258');
     plane(x,5.39,.553,2*wide-.07,.027,led);
     if(!first&&!lobby){
       for(const sign of [-1,1]){
         box(x+sign*(wide-.086),2.75,-6.33,.176,5.5,13.13,'#2a3249');
         box(x+sign*(wide-.185),4.94,-6.33,.031,.049,12.78,led);
       }
       box(x,2.73,-12.824,2*wide,5.46,.16,'#252d44');
     }
   }
   for(const side of [-1,1]){
     const ax=x+side*(half+.094),px=x+side*(half*.5+gap);
     box(ax,mid,.345,.188,h+.025,.38,'#202938');
     plane(ax,mid,.547,.045,h-.047,led);
     plane(ax,mid,.151,.038,h-.047,led);
     box(px,mid,.315,half+.012,h+.014,.122,'#47263b');
     for(const k of [1,-1]){
       const z=.315+k*.068;
       plane(px,mid,z,half-.107,h-.16,vip?'#755137':'#a33146',.47);
       for(let j=0;j<4;j++)plane(px,.719+.826*j,z+.006*k,half-.236,.765,vip?'#61422e':'#742336',.59);
       plane(px-side*(half*.5-.048),mid,z+.016*k,.034,h-.061,'#eac998');
       for(const l of [-1,1])plane(px+l*.569,mid,z+.018*k,.018,h-.39,'#c7824a');
       plane(px,2.703,z+.022*k,.54,.55,'#d9ad71');
       plane(px,2.703,z+.024*k,.477,.49,'#182838',.45);
       plane(px,2.703,z+.027*k,.101,.103,led);
       box(px-side*.471,1.59,z+.063*k,.062,1.21,.062,'#ffe1b1');
       plane(px,.39,z+.034*k,1.28,.04,'#d29963');
     }
   }
   box(x,top+.34,.325,3.63,.691,.456,'#141924');
   for(const z of [.559,-12.46]){
     if(z<0)plane(x,top+.34,z-.02,1.57,.539,'#171b29');
     digit(Math.floor(id/10),x-.17,top+.34,z,led);digit(id%10,x+.17,top+.34,z,led);
   }
   for(const sign of [-1,1]){
     plane(x+sign*1.051,top+.35,.563,1.05,.027,led);
     plane(x+sign*1.051,top+.28,.563,1.05,.013,led);
   }
   if(vip){
     // Backlit brass VIP lettering flanked by two gold caps.
     box(x,4.981,.535,2.18,.66,.121,'#322632');
     for(const d of [-1,1])plane(x+d*.824,4.982,.614,.248,.039,led);
     const stroke=(a,b,u,v)=>quad(x+a,4.98+b,.617,[u,v,0],[.068,0,0],color(led,1.12));
     stroke(-.576,.183,.139,-.367);stroke(-.437,-.184,.136,.367);
     stroke(-.078,-.181,0,.365);stroke(.167,-.181,0,.365);stroke(.47,.008,0,.185);
     for(const y of [5.141,4.986])plane(x+.35,y,.618,.356,.063,led);
     for(const d of [-1,1])plane(x+d*1.819,2.07,.61,.066,3.46,led);
   }
   plane(x,top,.576,3.43,.047,led);
   plane(x,top+.3,.086,1.43,.21,'#44d6aa');
   if((first||walking)&&id===room){
     const start=-.43-(7-r.rows)*rowPitch/2,landing=.22+(r.rows-1)*.145;
     for(let i=0;i<5;i++){
       const z=.41+(start-.41)*i/5,h=.203+(landing-.203)*(i+1)/5;
       box(x,h-.035,z+(start-.41)*.1,2.05,.072,(.41-start)/5,'#414255');
       for(const j of [-1,1])box(x+j*.892,h,z,.177,.019,.04,'#ffc67b');
     }
   }
 }
 moveBank(b,startBank);
}

// Only closed auditoria receive an opaque roof in the elevated walk views.
// The front edge stops behind the track of the two moving door leaves.
export function coveredRooms(batch,level,openRoom=0){
 const {box}=solids(batch),startBank=batch.vCount;
 for(const r of rooms){
   if(roomFloor(r.id)!==level||r.id===openRoom)continue;
   const x=roomX(r.id),w=hallHalfWidth(r.id)*2;
   box(x,2.745,-6.374,w+.043,5.51,13.038,'#272e43');
   box(x,5.508,-6.367,w-.13,.142,13.036,'#364156');
   box(x,5.591,-.329,w-.91,.031,.059,roomLight(r.id));
   for(const side of [-1,1]){
     box(x+side*(w/2-.317),5.591,-6.453,.053,.029,12.31,'#53637c');
     box(x+side*(w/2-.079),5.538,-6.421,.159,.173,13.131,'#212a3e');
   }
 }
 moveBank(batch,startBank);
}
