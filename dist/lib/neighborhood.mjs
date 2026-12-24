import {plots,block} from './district.mjs';
import {face} from './architecture.mjs';

// Quiet, cool materials keep the lit cinema at the centre of the streetscape.
const walls=['#728697','#8c7571','#617d84','#7a8193','#788691','#68768d','#948776','#668482','#786c78'];
const roofs=['#794952','#34485f','#496277','#554659','#3e5666','#804f50','#404966','#465970'];
const trim='#a0a1a4',iron='#2b374a',glass='#2e445e',shade='#28384b';
function flat(g,x,y,z,w,d,t){
 g.quad(x-w/2,y,z-d/2,[w,0,0],[0,0,d],g.color(t,1));
}
function pane(g,x,y,z,w,h,code){
 const {plane}=g,day=code%7;
 const glow=day<3?['#e5af7b','#e7c699','#9fb9c9'][day]:day===5?'#537394':glass;
 const f=Math.sign(z);
 plane(x,y,z,w+.19,h+.2,iron);
 plane(x,y,z+f*.017,w,h,glow,day<3?.73:.61);
 plane(x,y,z+f*.029,.068,h,iron);
 if(f>0){
   plane(x,y+.27*h,z+.033,w,.066,iron);
   plane(x,y-.5*h-.112,z+.019,w+.4,.115,trim);
   if(day<2)plane(x-w*.39,y,z+.026,w*.16,h,'#be9168',.65);
 }
}
function roof(g,h,skin){
 const {box,plane}=g,{id,width:w,depth:d,eaves:y,kind}=h;
 const slate=roofs[(id*5+1)%roofs.length],a=w/2+.32,z=.31,b=-d-.31;
 box(0,y-.106,-d/2,w+.55,.21,d+.51,iron);
 if(kind==='terrace'||kind==='balcony'){
   box(0,y+.09,-d/2,w+.31,.194,d+.27,skin);
   flat(g,0,y+.194,-d/2,w-.39,d-.39,'#465569');
   box(.21*w,y+.515,-.72*d,2.2,.64,1.92,'#626f80');
   box(.21*w,y+.874,-.72*d,2.41,.11,2.12,iron);
   for(let i=0;i<3;i++)flat(g,-w*.22,y+.224,-.35*d-i*.73,2.55,.65,'#283e58');
   if(kind==='terrace'){
     box(0,y+.405,.046,w*.62,.55,.26,skin);
     box(0,y+.716,.046,w*.66,.095,.31,trim);
   }
   return;
 }
 const ridge=y+(kind==='hip'?1.91:2.18),r=kind==='hip'?d*.26:0;
 const nose=[0,ridge,z-r],tail=[0,ridge,b+r];
 for(const side of [-1,1]){
   face(g,[a*side,y,z],[a*side,y,b],tail,nose,slate,side===1?.82:.68,side===1?1.19:1);
   if(kind==='hip')continue;
   for(const k of [.25,.5,.75]){
     const x=a*side*(1-k);
     g.quad(x,y+(ridge-y)*k+.014,z,[0,0,b-z],[-side*.042,.018,0],g.color(slate,.58));
   }
 }
 if(kind==='hip'){
   face(g,[-a,y,z],[a,y,z],nose,nose,slate,.79,1.1);
   face(g,[-a,y,b],[a,y,b],tail,tail,slate,.72,1);
 }else{
   for(const [edge,point,f] of [[z,nose,1],[b,tail,-1]]){
     face(g,[-a,y,edge],[a,y,edge],point,point,skin,.96,.65);
     for(const side of [-1,1])g.quad(a*side,y,edge+f*.022,[-side*a,ridge-y,0],[0,-.185,0],g.color(trim,.95));
     const vent=edge+f*.024;
     plane(0,y+.74,vent,.85,.72,iron);
     for(let i=-1;i<=1;i++)plane(0,y+.74+i*.16,vent+f*.02,.69,.065,skin);
   }
 }
 box(0,ridge-.014,-d/2,.17,.115,d+.68-2*r,slate);
 box(.24*w,y+.97,-.68*d,.86,1.98,.77,'#635864');
 box(.24*w,y+2,-.68*d,1,.155,.92,iron);
}
function home(g,h){
 const {box,plane,quad,color,batch}=g;
 const {id,x,z,c,s,width:w,depth:d,floors,eaves:y,kind}=h;
 const start=batch.vCount,skin=walls[(id*7+3)%walls.length],door=id%3===1?-w*.28:0;
 // Shallow cast shadow, front path, steps and stone socle.
 flat(g,.13,.087,-d/2-.33,w+1.46,d+1.69,shade);
 flat(g,door,.098,2.33,2.08,4.74,'#758194');
 box(0,.26,-d/2,w+.22,.446,d+.23,'#465267');
 box(0,(y+.38)/2,-d/2,w,y-.38,d,skin);
 for(const f of [-1,1]){
   plane(f*(w*.5-.144),(y+.4)/2,.015,.217,y-.39,trim,.72);
   // Flush side windows, including the return walls on the corner lots.
   for(let row=0;row<floors;row++)for(const q of [.25,.72]){
     const lit=(row+id+Math.floor(q*5))%4===1;
     quad(f*(w/2+.021),1.16+row*2.92,-d*q-.66,[0,0,1.32],[0,1.35,0],color(lit?'#dba676':iron,.68),color(lit?'#dcb783':glass,.91));
   }
 }
 for(let n=0;n<floors;n++){
   const center=n*2.92+1.99;
   if(n)box(0,center-1.53,-d/2,w+.124,.133,d+.147,'#868e98');
   for(let k=-1;k<=1;k++){
     const pos=k*w*.28,key=id*11+5*k+n*3+12;
     if(n||Math.abs(pos-door)>.1)pane(g,pos,center,.027,w*.178,1.53,key);
     if(k)pane(g,pos*.91,center,-d-.021,1.44,1.27,key+1);
   }
   if(!n)continue;
   if(kind==='balcony'||(kind==='gable'&&id%2)){
     box(0,center-1.439,.494,w*.74,.153,1.11,'#818896');
     box(0,center-.62,.98,w*.73,.105,.1,iron);
     for(let j=-5;j<=5;j++)plane(j*w*.071,center-1,1,.064,.78,iron);
     for(const f of [-1,1])box(f*w*.353,center-.62,.524,.095,.09,1,iron);
     plane(0,center-1.23,1.012,w*.73,.21,iron);
   }else if(kind==='terrace'){
     plane(0,center+1.015,.055,w*.85,.11,trim);
   }
 }
 box(door,.227,.59,1.95,.259,1.11,'#767e8d');
 box(door,.372,.347,1.79,.18,.72,'#97999e');
 plane(door,1.63,.053,1.65,2.49,iron);
 plane(door,1.57,.067,1.34,2.23,id%2?'#704653':'#355668');
 plane(door,2.04,.084,.96,.88,id%5?'#8597a6':'#d7ae79',.54);
 plane(door+.5,1.46,.094,.115,.19,'#ebbf84');
 plane(door,2.94,.061,.54,.148,'#ffd399');
 if(kind==='terrace'||(floors===1&&id%2)){
   const stripe=w*.9/11;
   for(let j=-5;j<=5;j++){
     const t=j%2?(id%2?'#805160':'#377573'):'#b7ab99';
     quad((j-.5)*stripe,3.16,.04,[stripe,0,0],[0,-.365,1.14],color(t,.98),color(t,.78));
     plane(j*stripe,2.698,1.182,stripe,.203,t,.76);
   }
 }else box(door,3.1,.455,2.18,.105,.93,iron);
 roof(g,h,skin);
 // A planted sill beside the entry. Nothing extends into the public footpath.
 const tx=door<0?w*.25:-w*.26;
 box(tx,.407,.58,2.27,.646,.87,'#465569');
 box(tx,.927,.58,2.03,.52,.77,id%2?'#356158':'#315a5d');
 for(let k=start*3;k<batch.vCount*3;k+=3){
   const a=batch.positions[k],b=batch.positions[k+2];
   batch.positions[k]=x+c*a+s*b;batch.positions[k+2]=z-s*a+c*b;
 }
}

function grove(g,x,z,height,i){
 const {box}=g;
 box(x,.65,z,.265,1.28,.265,'#584c4b');
 for(let j=0;j<2;j++){
   const f=j?1.21:1.65,y=.84+j*height*.325;
   for(let k=0;k<6;k++){
     const point=(a,r,h)=>[x+r*Math.sin(Math.PI*a/3),h,z+r*Math.cos(Math.PI*a/3)];
     face(g,point(k,f,y),point(k+1,f,y),point(k+1,f*.35,y+height*.52),point(k,f*.35,y+height*.52),i%2?'#2f645d':'#2b595c',.6+.05*k,1+.04*k);
   }
   flat(g,x,y+height*.52,z,f*.52,f*.56,i%2?'#38726b':'#396666');
 }
}
function plinth(g){
 const {left:l,right:r,back:b,front:f,cut:q}=block;
 const edge=[[l+q,b],[r-q,b],[r,b+q],[r,f-q],[r-q,f],[l+q,f],[l,f-q],[l,b+q]];
 for(let i=0;i<edge.length;i++){
   const [x,z]=edge[i],[u,v]=edge[(i+1)%edge.length];
   face(g,[x,-1,z],[u,-1,v],[u,-.18,v],[x,-.18,z],'#354156',.5,1.08);
   face(g,[x,-.08,z],[u,-.08,v],[u,.012,v],[x,.012,z],'#425062');
   face(g,[x,.012,z],[u,.012,v],[11,.012,-.7],[11,.012,-.7],'#304b51');
   face(g,[x,-.18,z],[u,-.18,v],[u,-.08,v],[x,-.08,z],'#566783');
 }
 // Sidewalks connect the courtyards to the perimeter footpath.
 for(const f of [-1,1]){
   const z=-.7+38.76*f;
   flat(g,11,.058,z,134.5,5.88,'#546172');
   flat(g,11,.068,z-2*f,134.5,.11,'#858b93');
   flat(g,11+72.46*f,.058,-.7,5.77,62.6,'#536073');
   flat(g,11+70.47*f,.069,-.7,.14,62.6,'#838a93');
   for(let k=-3;k<=3;k++)flat(g,11+k*20.5,.073,z,.059,5.76,'#3c4b5d');
   for(let k=-3;k<=3;k++)flat(g,11+72.46*f,.073,-.7+k*9.78,5.68,.058,'#3c4b5d');
   for(const d of [-1,1]){
     const x=11+f*73.8,u=-.7+d*38.8;
     flat(g,x,.084,u,11.6,12.66,'#284346');
     for(const [i,[a,b,h]] of [[-1,-2,4.65],[2.75,-3.2,5.62],[2.76,1.2,4.72],[-1.48,3.36,3.57],[-6.11,-3.77,3.33]].entries())
       grove(g,x+a*f,u+b*d,h,i);
   }
 }
}
function square(g){
 const {box}=g;
 // A low, open forecourt opposite the entrance. Keep the shoulder camera
 // free to retract at the spawn point, even at the widest field of view.
 flat(g,0,.09,42,42.6,13.14,'#515e71');
 for(let i=-6;i<=6;i++)flat(g,i*3.25,.105,42,3.19,12.83,i%2?'#596778':'#616f80');
 for(const d of [-1,1]){
   for(const k of [0,1,2]){
     const z=37.7+k*4.22;
     box(d*18.4,.342,z,4.52,.548,3.81,'#354159');
     box(d*18.4,.699,z,4.21,.372,3.55,'#31655c');
     grove(g,d*(18+k%2),z,3.38+.75*(k%2),k);
   }
   for(const k of [-1,1]){
     const x=13.85*d,z=42+3.32*k;
     box(x,.42,z,.89,.6,3.8,'#364258');
     for(let i=-1;i<=1;i++)box(x+.312*i,.74,z,.251,.112,3.92,'#a5775c');
     box(x+.417*d,1.027,z,.154,.56,3.86,'#986e59');
     box(x-.1*d,.6,z+k*2.45,.35,1,.35,iron);
     box(x-.1*d,1.12,z+k*2.45,.33,.254,.33,'#efcba0');
   }
 }
 // Sunken reflecting pool on the far edge, with two planted ends.
 box(0,.242,45.71,21.8,.33,4.32,'#323e53');
 box(0,.416,45.71,21.56,.051,4,'#8793a2');
 flat(g,0,.45,45.71,20.84,3.49,'#256372');
 for(let i=0;i<14;i++)flat(g,Math.sin(i*2)*8.59,.465,44.29+i*.214,1.11+i%3*.62,.05,i%3?'#428694':'#79aaaf');
 for(const f of [-1,1])box(f*11.39,.457,45.71,1.32,.762,4.27,'#37665b');
 // A green backdrop to the pedestrian crossing.
 box(0,.38,49,40.32,.738,1.14,'#294e50');
 for(let k=-4;k<=4;k++)grove(g,k*3.87,48.86,2.3+(Math.abs(k)%3)*.69,k);
}
export function neighborhood(g){
 plinth(g);
 for(const plot of plots)home(g,plot);
 square(g);
}
// Only a walking camera sees beyond the edge of the architectural model.
export function horizon(g){
 flat(g,11,-.21,-.7,347,322,'#293f53');
 for(const f of [-1,1]){
   for(let i=0;i<20;i++){
     const x=11+(i-9.5)*11.41,z=-.7+f*(79.7+(i%3)*6.52),h=5+Math.sin(i*4.3+f)**2*12;
     g.box(x,h/2-1,z,11.4,h,10,i%2?'#29374c':'#243344');
     if(i%4)for(let r=0;r<3;r++)g.plane(x,h-2-r*1.74,z-f*5.04,8.52,.51,'#435169');
   }
   for(let i=0;i<13;i++){
     const h=6+(i*2.81%11);
     g.box(11+f*(112+i%3*3),h/2-1,-.7+(i-6)*11.73,10,h,11.72,i%3?'#273649':'#31415a');
   }
 }
}
