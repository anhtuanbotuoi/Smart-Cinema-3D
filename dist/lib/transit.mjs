import {decks,stations,widen} from './layout.mjs';
import {seatCamera} from '../engine.mjs';
import {solids} from './architecture.mjs';

const navy='#152135',frame='#34435b',gold='#dea664',lamp='#ffdfa3',led='#91f5eb';
const limit=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{const x=limit(t);return x*x*(3-2*x);};
export const travelTime=s=>s.kind==='lift'?6.6:s.kind==='stairs'?8.4:7.6;
const signs=s=>s.from&&s.to?[s.from,s.to]:s.up?[1,2]:[2,1];
const height=4.8,run=9.6,tread=.4;
const distance=s=>-1.2+(run+2.4)*limit(s.t/travelTime(s));
const surface=(s,d)=>height*(s.up?limit(d/run):1-limit(d/run));

export function rideLens(w,h,s){
 const t=s.t,wide=Math.min(.92,Math.max(.53,w/h*.57));
 if(s.kind==='lift'){
   const u=smooth((t-1.54)/3.04),depart=smooth((t-5.72)/.98);
   const z=1.455-.211*smooth(t/.93)-1.239*depart;
   const y=1.665+.046*Math.sin(2*Math.PI*u)*(s.up?1:-1)+.012*Math.sin(10*t)*depart;
   return seatCamera(w,h,[.055*Math.sin(1.3*t),y,z],[.19*Math.sin(1.23*t),1.58+.117*Math.sin(Math.PI*u),-2.13],0,0,1,{near:.032,focal:wide*h*.89});
 }
 const d=distance(s),y=surface(s,d)+1.645+(s.kind==='stairs'?.027*Math.sin(d*Math.PI*5):0);
 const slope=surface(s,d+2)-surface(s,d);
 return seatCamera(w,h,[0,y,-d],[.12*Math.sin(.83*t),y+slope-.702,-d-2],0,0,1,{near:.038,focal:h*wide});
}
function arrow(g,x,y,z,up,ink,r=.17){
 const {quad,color}=g,dy=up?r:-r;
 for(const a of [-1,1]){
   quad(x,y+dy*.55,z,[a*r,-dy,0],[0,r*.31,0],color(ink,1));
 }
}
function shadow(g,x,y,z){
 for(const [w,colour] of [[.67,'#57586a'],[.51,'#414756']]){
   g.box(x,y+.002/w,z,w,.003,.61*w,colour);
 }
}
function landing(g,level,y,z,middle=false){
 const {plane,box,digit}=g,c=level===1?lamp:led;
 const [start,end]=decks[level-1].slice(2,4);
 plane(0,y+2.35,z,22,5.4,'#384862',.5);
 for(let j=-13;j<=13;j++){
   plane(j*.73,y+2.45,z+.016,.694,4.67,j%2?'#42516e':'#4c5e7a',.47);
   plane(j*.73,y+1.29,z+.023,.634,.036,c);
 }
 for(const dir of [-1,1]){
   const x=dir*(middle?2.77:3.43);
   for(const k of [-1,1]){
     box(x+k*.705,y+1.61,z+.09,1.401,3.22,.114,'#852c48');
     plane(x+k*.705,y+1.61,z+.152,1.26,2.97,'#ac3a4d',.48);
     plane(x+k*.137,y+1.56,z+.164,.047,1.27,lamp);
     plane(x+k*1.48,y+1.58,z+.095,.046,3.07,c);
   }
   plane(x,y+3.53,z+.131,3.18,.713,navy);
   digit(Math.floor((dir<0?start:end)/10),x-.168,y+3.53,z+.145,c);
   digit((dir<0?start:end)%10,x+.168,y+3.53,z+.145,c);
 }
 plane(0,y+2.57,z+.09,1.062,.798,navy);
 digit(level,0,y+2.57,z+.104,c);
 plane(0,y+4.34,z+.036,20,.059,lamp);
 box(0,y-.12,z+2.52,21,.24,5.06,level===2?'#96a8b4':'#b28f79');
 for(let k=-10;k<=10;k++)box(k,y+.002,z+2.52,.009,.003,5.01,frame);
}
function cabin(batch,s,detail){
 const g=solids(batch),{box,plane,quad,color,digit}=g;
 const t=s.t,open=1-smooth((t-.46)/1.08)+smooth((t-4.72)/1.1);
 const [from,to]=signs(s),level=t>3.58?to:from;
 const lit=t>1.47&&t<4.85;
 const rise=smooth((t-1.54)/3.04)*(s.up?1:-1);
 // The deck is fixed in cabin space. The old landing moves out of
 // sight through the side windows as the next level approaches.
 box(0,5.68,-5.1,19,.2,7,frame);
 plane(0,3,-7.12,20,7,navy);
 landing(g,level,0,-7.07,true);
 batch.actor({x:(level===2?1:-1)*(.88+.23*Math.sin(t)),y:0,z:-5.05,id:level===2?3:16,dir:3.02,action:.31},t,detail);
 const body=batch.vCount;
 box(0,-.07,0,4.26,.14,4.53,'#535970');
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    box(i*.817,.003,j*.857,.808,.004,.847,(i+j)%2?'#89919e':'#949ba7');
 }
 for(const side of [-1,1]){
   box(1.78*side,.013,0,.036,.015,4.23,gold);
   box(0,.013,side*1.83,3.56,.015,.026,gold);
 }
 box(0,3.295,0,4.27,.14,4.71,'#202b3e');
 for(let i=-1;i<=1;i++){
   box(i*1.27,3.203,0,1.182,.042,4.08,frame);
   box(i*1.27,3.17,0,1.059,.034,3.94,'#fff0cc');
   for(const z of [-1.21,-.38,.38,1.21])box(i*1.27,3.145,z,1.07,.014,.016,gold);
 }
 box(0,1.632,2.147,4.23,3.27,.13,navy);
 for(const side of [-1,1]){
   // Walnut corner posts with a brass reveal, handrail and a glass slit.
   box(side*2.09,1.6,0,.156,3.29,4.29,'#27354c');
   for(let i=-11;i<=11;i++){
     box(side*1.982,1.613,i*.178,.038,3.115,.153,i%2?'#985a3d':'#b97a50');
   }
   box(side*1.94,1.603,-.49,.052,2.84,2.043,gold);
   box(side*1.91,1.603,-.49,.048,2.747,1.965,'#374967');
   for(let i=-8;i<=8;i++){
     const y=1.55+i*.775-rise*height;
     if(y<.315||y>2.89)continue;
     box(side*1.88,y,-.49,.025,.039,1.94,i%3?led:lamp);
   }
   for(const z of [-1.78,1.57])box(side*1.954,1.65,z,.091,3.11,.071,lamp);
   for(const z of [-1.63,.66,1.46])box(side*1.859,.934,z,.241,.077,.063,gold);
   box(side*1.739,.944,-.06,.073,.083,3.71,lamp);
   box(side*1.751,.882,-.06,.072,.055,3.71,gold);
   box(side*1.578,1.62,-2.08,.94,3.3,.23,'#334057');
   for(let i=0;i<6;i++){
     plane(side*(1.64+i*.064),1.613,-1.954,.048,3.18,i%2?'#c5814d':'#a66846',.63);
   }
   box(side*1.111,1.411,-1.953,.081,2.822,.071,gold);
   plane(side*1.111,1.421,-1.913,.034,2.669,lamp);
   // Sliding brushed metal leaves, recessed strips and centre seals.
   const x=side*(.551+1.1*open);
   box(x,1.379,-2.102,1.108,2.766,.075,'#778599');
   for(let i=0;i<8;i++){
     const a=x+side*(i-3.5)*.137;
     quad(a-.069,.049,-2.06,[.138,0,0],[0,2.675,0],color('#758299',.78+.1*Math.cos(i*.87)),color('#c7d2de',.86+.1*Math.cos(i*.87)));
   }
   plane(x-side*.542,1.38,-2.052,.029,2.74,navy);
   for(const y of [.21,2.48])plane(x,y,-2.041,1.082,.025,'#e3cc9e');
   for(let i=0;i<4;i++)plane(x,1.375+i*.039,-2.037,.943,.009,'#6c7d92');
 }
 box(0,3.023,-2.031,2.35,.552,.234,frame);
 plane(0,3.015,-1.891,1.12,.525,'#101c2d');
 digit(level,.151,3.015,-1.883,led);
 arrow(g,-.234,3.01,-1.881,s.up,lit?lamp:led,.124);
 plane(0,2.764,-1.89,2.16,.029,lamp);
 box(0,.027,-2.122,2.29,.041,.22,'#ccd1d9');
 for(let j=0;j<3;j++)box(0,.05,-2.17+j*.058,2.28,.009,.014,frame);
 plane(1.388,1.604,-1.948,.396,1.86,gold);
 plane(1.388,1.604,-1.938,.353,1.8,navy);
 for(let i=1;i<=3;i++){
   const y=.47+i*.567;
   plane(1.388,y,-1.93,.305,.509,(lit?to:level)===i?'#317a83':'#38445b');
   digit(i,1.388,y,-1.915,(lit?to:level)===i?lamp:'#b8c2cf');
 }
 widen(g,body,0,1.14);
 for(const [x,z,id,dir] of [[-1.17,-.918,13,2.19],[1.21,-.598,10,-1.87]]){
    shadow(g,x,.011,z);
    batch.actor({x,y:.013,z,id,dir:dir+.081*Math.sin(t*1.34+id),action:.21+.14*Math.sin(t*2.6+id),speaking:id===13&&t>2&&t<4?.62:0},t,2);
 }
}

function escalator(batch,s,detail){
 const g=solids(batch),{quad,box,plane,color}=g;
 const t=s.t,d=distance(s),[from,to]=signs(s);
 const y0=surface(s,0),y1=surface(s,run);
 // A continuous enclosed atrium. The city panorama and the opposite bank
 // of moving steps give a sense of the actual change of height.
 box(1.07,-.42,-5,18,.36,24,'#34475d');
 box(1.07,10.28,-5,18,.32,24,'#182334');
 plane(0,4.91,-14.6,19,11,navy);
 for(let i=-4;i<=5;i++){
   box(i*1.51,10.07,-5,.064,.065,22,i%2?lamp:led);
   box(i*1.51,10.01,-5,.23,.07,22,frame);
 }
 landing(g,to,y1,-14.57);
 box(0,y0-.153,2.47,17,.31,4.96,'#8691a5');
 for(const side of [-1,1]){
   const x=side*6.31+1.03;
   quad(x,-.62,-15.25,[0,0,23],[0,11.41,0],color('#ef9a69',1),color('#35436d',1));
   for(let i=-13;i<=5;i++){
     const a=x-side*.39,h=2.36+1.19*Math.cos(6*i+side)+1.74*Math.sin(i*2.2+side);
     box(a,h*.5,i,.25,h+1,.96,i%2?'#253957':'#313c63');
     for(let k=0;k<h*2;k++)for(let m=0;m<3;m++){
       if((m*7+i*3+k)%4===0)continue;
       box(a-side*.137,.51+.432*k,i-.275+.265*m,.018,.168,.119,(k+i)%3?'#e5b884':'#8ec2dc');
     }
   }
   for(let i=-6;i<=2;i++){
     const a=x-side*.697;
     box(a,4.91,i*2.35,.27,10.4,.13,navy);
     box(a-side*.151,5.02,i*2.35,.031,9.97,.052,lamp);
   }
   for(const y of [.6,2.9,5.21,7.53,9.83])box(x-side*.78,y,-5,.16,.098,22,frame);
 }
 for(let i=0;i<5;i++){
   const z=-13.93+i*.948;
   box(0,y1+.005,z,10,.006,.009,'#585464');
 }
 if(s.kind==='stairs'){fixedStairs(batch,g,s,d,detail);return;}
 const start=batch.vCount;
 for(const x of [0,2.09]){
   // Each lane moves by whole treads. The passenger and camera travel
   // with the same phase, including the flat sections at either end.
   const phase=(x===0?d:-d)%tread;
   for(let i=-5;i<=30;i++){
      const u=i*tread+phase;
      if(u< -1.59||u>run+1.58)continue;
      const y=surface(s,u);
      box(x,y-.153,-u,1.802,.302,.408,'#424e64');
      for(let k=-12;k<=12;k++)box(x+k*.066,y,-u,.027,.016,.324,'#717e8e');
      box(x,y+.012,-u+.171,1.78,.018,.046,'#ffce63');
   }
 }
 for(const x of [-.976,1.047,3.064]){
    for(const [a,b] of [[-1.7,0],[0,run],[run,run+1.51]]){
       const ya=surface(s,a),yb=surface(s,b),path=[0,yb-ya,a-b];
       for(const [h,H,thick,tone] of [[-.48,.741,.154,'#465064'],[.259,.682,.087,'#6395ad'],[.941,.046,.143,led],[.985,.109,.154,'#17243b'],[1.095,.014,.143,'#995131']]){
         for(const sign of [-1,1])quad(x+sign*thick*.5,ya+h,-a,path,[0,H,0],color(tone,.72),color(tone,.99));
         quad(x-thick*.5,ya+h+H,-a,[thick,0,0],path,color(tone,.82),color(tone,1.14));
       }
    }
    box(x,y1+.406,-run-1.51,.169,1.372,.074,frame);
    for(let k=0;k<=12;k++)box(x,surface(s,k*.8)+.58,-k*.8,.103,.736,.023,'#c1d6e8');
 }
 widen(g,start,0,1.1);
 const passenger=(x,u,id,dir,walk=0)=>{
   const y=surface(s,u)+.018;
   shadow(g,x,y,-u);
   batch.actor({x,y,z:-u,id,dir,walk,step:5.5*t,action:.172},t,detail);
 };
 const end=smooth((d-run+2.8)/3.6);
 passenger(-.37-1.26*end,Math.min(13.62,d+2.8),6,.091-.62*end,d+2.8>run?.7:0);
 for(const n of [0,1,2,3]){
   const u=run-d+4*n-3.6;
   if(u>-.991&&u<10.78)passenger(2.4,u,[2,9,23,14][n],3.18);
 }
 passenger(2.52,12.59,8,-1.35);
 passenger(1.45,12.37,11,1.48);
}
export function drawRide(batch,s,detail=1){
 batch.begin();
 batch.section={ride:true};
 if(s.kind==='lift')cabin(batch,s,detail);
 else escalator(batch,s,detail);
 return batch.finish();
}

// The two stations share the same opening next to the lift. Both can be
// approached on foot. Boarding always requires the explicit action.
export function escalatorEntry(g,upper,cut){
 const {box,plane}=g,x=stations[1].x,y=.206;
 box(x,.213,8.29,1.702,.104,2.042,navy);
 box(x,.265,7.4,1.464,.044,.211,frame);
 box(x,.293,7.333,1.41,.025,.052,lamp);
 for(let i=0;i<8;i++){
   const z=7.572+.214*i,h=.278+(cut?.024:upper?.049:.139)*i;
   box(x,h-.08,z,1.476,.16,.219,'#4a586d');
   box(x,h,z-.095,1.469,.022,.027,'#ffca66');
 }
 for(const dir of [-1,1]){
    for(let i=0;i<8;i++){
      const z=7.413+.244*i,h=(cut?.236:1.05)+(cut?.024:upper?.052:.141)*i;
      box(x+dir*.764,y+h*.5,z,.136,h,.249,'#487187');
      box(x+dir*.764,y+h,z,.148,.068,.26,led);
      box(x+dir*.764,y+h+.068,z,.167,.075,.26,navy);
    }
 }
 if(cut)return;
 box(x,1.615,9.238,1.72,3.014,.187,navy);
 for(const side of [-1,1])box(x+side*.809,1.775,8.47,.082,3.133,1.62,frame);
 box(x,3.073,8.323,1.744,.362,1.979,frame);
 for(const d of [-1,1])plane(x+.568*d,3.046,7.32,.379,.032,lamp);
 arrow(g,x,3.043,7.318,!upper,led,.186);
 for(let i=0;i<3;i++)arrow(g,x,1.691+i*.323,9.127,!upper,led,.175);
}

function fixedStairs(batch,g,s,d,detail){
 const {box,quad,color}=g;
 for(let i=-2;i<26;i++){
   const u=tread*(i+.5),y=surface(s,u);
   box(0,y-.223,-u,2.97,.443,tread+.003,'#48536b');
   box(0,y-.032,-u,2.94,.063,tread+.005,i%2?'#a39c93':'#aaa299');
   box(0,y+.004,-u+.162,2.89,.014,.037,gold);
   for(const k of [-1,1])box(1.22*k,y-.092,-u+.203,.277,.022,.012,lamp);
 }
 for(const k of [-1,1]){
   const x=1.436*k;
   for(let i=-1;i<=13;i++){
     const u=i*.8;
     box(x,surface(s,u)+.439,-u,.062,1.27,.066,gold);
   }
   for(const [a,b] of [[-.8,0],[0,run],[run,run+.8]]){
     const y=surface(s,a),v=[0,surface(s,b)-y,a-b];
     for(const [h,H,w,c] of [[-.45,.63,.113,frame],[.997,.084,.135,'#ae6c41'],[.969,.03,.099,lamp]]){
       for(const side of [-1,1])quad(x+side*w*.5,y+h,-a,v,[0,H,0],color(c,.7),color(c,1));
       quad(x-w*.5,y+h+H,-a,[w,0,0],v,color(c,1.22));
     }
   }
 }
 for(const [x,u,id,dir] of [[1.02,run-d,23,Math.PI],[-.928,d+3.16,10,0]]){
   if(u<-.62)continue;
   const y=surface(s,u)+.025;
   shadow(g,x,y,-u);
   batch.actor({x,y,z:-u,id,dir,walk:.73,step:7.53*s.t+id,action:.12},s.t,detail);
 }
}
export function stairsEntry(g,level,cut){
 const {box,plane}=g,x=stations[2].x;
 box(x,.227,8.26,3.16,.111,2.02,frame);
 for(let i=0;i<8;i++){
    const z=7.39+i*.245,h=.276+(cut?.021:level===3?.052:.146)*i;
    box(x,h-.078,z,2.94,.163,.249,'#9c9289');
    box(x,h,z-.106,2.939,.025,.037,lamp);
    for(const k of [-1,1]){
      box(x+k*1.437,h+(cut?.066:.476),z,.066,cut?.135:1.032,.051,gold);
      box(x+k*1.437,h+(cut?.142:.964),z,.128,.074,.251,'#b37249');
    }
 }
 if(cut)return;
 box(x,1.684,9.27,3.154,3.12,.091,navy);
 box(x,3.072,8.29,3.16,.392,2.03,frame);
 for(const k of [-1,1]){
   box(x+k*1.523,1.65,8.285,.11,3.19,2.028,frame);
   box(x+k*1.523,1.674,7.25,.032,2.78,.029,lamp);
   plane(x+k*.934,3.05,7.264,.809,.036,gold);
 }
 for(let i=0;i<4;i++){
   const a=x+.24-i*.151;
   plane(a,2.934+i*.077,7.252,.16,.031,lamp);
   plane(a-.073,2.973+i*.077,7.251,.027,.093,lamp);
 }
 arrow(g,x-.286,3.055,7.254,level<3,led,.103);
}
