import {marquee} from './marquee.mjs';
import {stations,widen,DOOR,GAP} from './layout.mjs';
import {escalatorEntry,stairsEntry} from './transit.mjs';
// Coordinates and lighting match the baked ground floor.
import {solids} from './architecture.mjs';
import {DECK,skySeats} from './walking.mjs';
const brass='#dda56b',metal='#333e55',midnight='#1b2334',cream='#ffe8b3',ice='#99f4fe';
const alphabet={
 A:[14,17,17,31,17,17,17],E:[31,16,16,30,16,16,31],G:[14,17,16,23,17,17,14],
 I:[31,4,4,4,4,4,31],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],Q:[14,17,17,17,21,18,13],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],
 3:[30,1,1,14,1,1,30],2:[14,17,1,2,4,8,31],1:[4,12,4,4,4,4,14]
};
function word({plane},text,x,y,z,h,t,reverse=false){
 const a=h/7,step=reverse?-a:a,chars=Array.from(text);
 chars.forEach((letter,k)=>{
   const l=letter.normalize('NFD')[0],cx=x+(k-(chars.length-1)/2)*step*6.7;
   if(!alphabet[l])return;
   alphabet[l].forEach((row,j)=>{
     let start=0;
     for(let i=0;i<=5;i++){
       if(i<5&&row&(16>>i))continue;
       if(i>start)plane(cx+(start+i-5)*step/2,y+(3-j)*a,z,(i-start+.04)*a,a*1.045,t);
       start=i+1;
     }
   });
   if(letter==='É'){plane(cx+step*.45,y+a*4.14,z,a*1.35,a*.86,t);plane(cx+step*1.3,y+a*4.97,z,a*1.22,a*.82,t);}
   if(letter==='Ầ'){
     for(const d of [-1,1])plane(cx+step*d,y+a*4.1,z,1.6*a,.83*a,t);
     plane(cx,y+a*4.95,z,1.15*a,.83*a,t);plane(cx-2.3*step,y+a*5.2,z,a,1.35*a,t);
   }
 });
}
function shrub(g,x,y,z,r){
 const {box}=g;
 box(x,y+.24*r,z,.84*r,.48*r,.84*r,'#51596a');
 box(x,y+.47*r,z,.87*r,.045*r,.87*r,brass);
 box(x,y+.75*r,z,.12*r,.6*r,.12*r,'#927256');
 for(let k=0;k<3;k++){
   const a=(.85-k*.18)*r;
   box(x,y+(1+k*.36)*r,z,a,.61*r,a,['#298472','#42a383','#65b988'][k]);
 }
}
function elevation(g){
 const {box,quad,plane,color}=g;
 box(0,10.16,6.16,54.5,2.94,6.89,'#202a3c');
 box(0,11.58,.75,55.6,.84,19.25,'#364156');
 box(0,11.64,.73,55.72,.098,19.4,cream);
 box(0,12.07,.77,54.79,.24,18.83,midnight);
 box(0,14.52,.75,54,4.87,18.21,'#406080');
 for(const side of [-1,1]){
   for(let j=0;j<17;j++)box(side*(13.05+j*.77),10.21,9.67,.095,2.26,.18,j%3?metal:brass);
   for(let i=0;i<9;i++){
     const z=-7.36+(i+.5)*1.86;
     box(side*27.07,14.55,z,.13,4.86,1.79,i%3?'#385c79':'#557999');
     box(side*27.17,14.55,z-.905,.16,4.9,.09,metal);
   }
   box(side*27.17,15.94,1.14,.16,.085,17.5,brass);
   box(side*27.17,13.02,1.14,.16,.085,17.5,metal);
   for(const c of [9.04,26.58]){
     box(side*c,14.58,9.96,.56,4.99,.67,midnight);
     box(side*c,14.58,10.32,.09,4.97,.045,brass);
   }
 }
 for(let i=0;i<30;i++){
   const x=(i-14.5)*1.8,central=Math.abs(x)<8.95;
   const pane=central?['#8fa7bf','#76abc6','#9cc6d4'][i%3]:['#6490b1','#4c81a6','#558aad','#6c91b1','#4a7d9f'][i%5];
   plane(x,14.55,9.892,1.78,4.94,pane,.35);
   plane(x,16.69,9.931,1.74,.47,'#202c45');
   plane(x,16.37,9.938,1.54,.063,central?cream:ice);
   if(i%5!==0)plane(x,15.15,9.943,.032,2.45,'#829bb5');
   if((i+1)%3){
     const a=x-.64+(i%3)*.34;
     plane(a,15.93,9.943,.018,.79,'#313649');
     plane(a,15.56,9.945,.48,.14,cream);
   }
   for(let j=0;j<3;j++){
     const h=.49+Math.abs(Math.sin(3.7*i+j*6.92))*.86;
     plane(x-.58+j*.58,12.8+h*.5,9.941,.57,h,j%2?'#344d63':'#3f617a',.53);
   }
   quad(x-.78,14.3,9.957,[.18,0,0],[1.28,1.95,0],color(pane,1.02),color(pane,1.19));
   box(x-.9,14.51,9.999,.085,4.99,.14,metal);
 }
 for(const y of [12.86,15.89])box(0,y,10.01,54.03,.086,.155,'#344258');
 box(0,16.98,.91,55.65,.38,19.51,'#44516d');
 box(0,17.08,.91,55.72,.088,19.58,'#ffd9a5');
 box(0,17.35,.91,55.84,.4,19.79,'#222d43');
 box(0,17.63,.96,54.66,.23,18.55,'#2d3547');
 for(const x of [-22,-17,-12,-7,0,7,12,17,22])box(x,17.754,1,.044,.022,18.39,midnight);
 for(const z of [-4.2,.9,6])box(0,17.754,z,54.52,.022,.044,midnight);
 for(const d of [-1,1]){
   box(d*11.23,18,-4.03,10.8,.53,4.4,'#424b5c');
   for(let i=0;i<9;i++)box(d*11.23,18.28,-5.91+i*.45,10.46,.05,.31,'#232d40');
 }
 box(0,12.1,10.32,15.4,1.32,.72,midnight);
 for(const y of [11.51,12.69])plane(0,y,10.689,15,.036,brass);
 word(g,'SKY LOUNGE',0,12.1,10.7,.73,cream);
 for(const sign of [-1,1])for(let i=0;i<3;i++)plane(sign*(4.96+i*.34),12.1,10.7,.115,.31+.14*i,ice);
}
function doorway(g,open,fromInside){
 const {box,plane,quad,color}=g,z=9.71;
 for(const d of [-1,1]){
    box(2.11*d,2.36,z,.16,4.39,.24,brass);
    const x=d*(1.025+open*2.12);
    plane(x,2.35,z,2.05,4.36,'#466987',.36);
    for(const s of [-1,1]){
      const f=z+s*.041;
      plane(x,1.65,f,1.99,.172,'#809eb4');
      plane(x,1.68,f,1.99,.04,ice);
      quad(x-.89,2.22,f,[.16,0,0],[1.48,2.12,0],color('#466987',.87),color('#6392bb',1));
      for(const v of [-.98,.98])plane(x+v,2.35,f,.083,4.32,'#788698');
      plane(x,4.46,f,2.06,.085,brass);
      plane(x,.24,f,2.06,.11,brass);
      box(x-d*.82,1.44,f,.047,.82,.059,cream);
    }
 }
 box(0,4.67,z,4.42,.34,.33,midnight);
 if(fromInside)word(g,'EXIT',0,4.66,z-.17,.185,ice,true);
 else plane(0,4.66,z+.18,3.96,.055,ice);
}
function boxOffice(g,interview){
 const {box,plane}=g,x=-10.9,z=7.24;
 box(x,.64,z,2.03,.88,.71,'#883045');
 box(x,.27,z,2.1,.14,.78,midnight);
 for(let i=-10;i<=10;i++)box(x+i*.095,.67,z+.37,.059,.7,.028,i%2?'#c46f55':'#de8b66');
 box(x,.99,z,2.12,.038,.83,cream);
 box(x,1.08,z,2.25,.12,.93,'#30384c');
 box(x,1.15,z,2.28,.033,.96,'#a58465');
 box(x,.69,z+.41,.936,.43,.073,'#23283a');
 word(g,'VÉ',x,.66,z+.45,.223,cream);
 // Ticket printer, receipt, point-of-sale display and card reader.
 box(x-.78,1.255,z,.29,.185,.27,'#242e42');
 box(x-.78,1.36,z+.08,.19,.018,.22,'#fffbde');
 box(x+.49,1.26,z,.069,.21,.093,metal);
 box(x+.49,1.46,z,.51,.33,.072,'#151d2b');
 plane(x+.49,1.46,z+.039,.461,.27,'#275171',.7);
 plane(x+.49,1.56,z+.044,.396,.016,ice);
 for(let i=0;i<3;i++)plane(x+.46,1.387+i*.044,z+.044,.265,.012,'#96b2c6');
 box(x+.1,1.197,z+.283,.23,.056,.266,midnight);
 box(x+.1,1.231,z+.29,.17,.018,.18,'#67c5c7');
 if(!interview){
   for(const i of [-1,1])box(x+1.04*i,2.21,z-.21,.052,2.18,.057,brass);
   box(x,3.27,z-.21,2.49,.63,.27,'#a5273c');
   for(const y of [2.99,3.55])box(x,y,z-.21,2.5,.031,.28,cream);
   for(const i of [-1,1]){
      word(g,'QUẦY VÉ',x,3.239,z-.21+i*.142,.327,'#fff3d4',i<0);
      for(const d of [-1,1])plane(x+d*1.07,3.265,z-.21+i*.145,.065,.067,cream);
   }
 }
}
function lift(g,level,cut){
 const {box,plane}=g,y=DECK,x=stations[0].x,z=7.43;
 if(cut){
   box(x,y+.058,8.29,2.72,.115,1.76,midnight);
   box(x,y+.135,8.29,2.49,.04,1.59,metal);
   box(x,y+.154,7.51,2.44,.035,.04,ice);
   for(const side of [-1,1])box(x+side*1.28,y+.18,8.29,.08,.23,1.72,brass);
   return;
 }
 box(x,y+1.45,8.29,2.72,2.89,1.76,midnight);
 for(const d of [-1,1]){
    box(x+d*1.18,y+1.42,z,.285,2.83,.24,metal);
    box(x+d*.5,y+1.31,z,.959,2.58,.155,'#91a1b5');
    box(x+d*.91,y+1.31,z-.084,.029,2.56,.019,'#cdd2ce');
    box(x+d*1.047,y+1.31,z-.119,.044,2.59,.024,brass);
    box(x+d*1.19,y+1.26,z-.133,.19,.258,.043,midnight);
    plane(x+d*1.19,y+1.26,z-.16,.069,.073,ice);
    // Lamp on the far face of the cabin.
    box(x+d*.97,y+1.47,9.18,.042,2.76,.034,brass);
 }
 box(x,y+2.62,z-.124,2.15,.048,.046,cream);
 box(x,y+2.855,z-.04,2.73,.37,.208,metal);
 word(g,'T'+level,x,y+2.855,z-.15,.241,ice,true);
 word(g,'T'+level,x,y+2.7,9.201,.25,ice);
}
function concourse(g,first,level){
 const {box,plane,quad,color,digit}=g,Y=DECK,top=5.46;
 const accent=[null,'#ffca7c','#83efe7','#e3a4ff'][level],rug=[null,'#863349','#71394e','#594073'][level];
 const width=85.6,front=level>1?9.66:.72,depth=front-DOOR;
 // Keep the circulation strip completely clear across the six thresholds.
 box(0,Y-.173,DOOR+depth/2,width,.346,depth,'#4b576e');
 for(let i=-21;i<=21;i++)box(i*2,Y+.003,DOOR+depth/2,.021,.006,depth,'#38445b');
 for(let z=DOOR+1;z<front;z+=2)box(0,Y+.003,z,width,.006,.019,'#38445b');
 for(const k of [-1,1]){
   const mid=21.45*k;
   box(mid,Y+.014,DOOR+3.57,42.55,.019,6.03,rug);
   for(const z of [.72,.865,6.28,6.43]){
     box(mid,Y+.027,DOOR+z,42.47,.016,.041,brass);
   }
   for(const z of [1.08,6.06]){
     for(let i=0;i<29;i++){
       const a=k*(i*1.44+.73);
       for(const sign of [-1,1])quad(a,Y+.028,DOOR+z-.093,[.102*sign,0,.093],[.153,0,0],color('#c57b66',1));
     }
   }
   for(const x of [12.05,24.1,36.6]){
     for(const d of [-1,1]){
       const edge=k*x+d*1.79;
       box(edge,Y+.029,DOOR+1.85,.06,.015,2.32,cream);
       box(edge+d*.093,Y+.029,DOOR+1.87,.022,.015,2.31,brass);
     }
     box(k*x,Y+.031,DOOR+3.01,3.64,.012,.042,brass);
   }
   if(!first){
     box(k*42.76,2.77,DOOR+4.04,.168,5.54,8.82,metal);
     box(k*42.76,5.55,DOOR+4.04,.174,.048,8.82,accent);
   }
   if(first){
     box(k*42.73,2.79,DOOR+depth/2,.14,5.48,depth,metal);
     for(let z=DOOR+.94;z<front;z+=1.8){
       box(k*42.62,2.77,z,.094,4.84,1.67,'#39465e');
       box(k*42.55,2.77,z,.028,3.92,.047,accent);
     }
   }
 }
 if(first){
   box(0,top+.04,DOOR+depth/2,width,.1,depth+.04,'#232a41');
   for(let z=DOOR+1.7;z<front;z+=3.05){
     box(0,top-.052,z,width,.09,.29,'#192238');
     for(let i=-14;i<=14;i++)box(i*2.91,top-.101,z,2.69,.034,.114,i%4===0?accent:cream);
   }
   if(level>1){
     plane(0,2.77,9.61,width,5.54,'#4d627f',.43);
     for(let i=-21;i<=21;i++)box(i*2,2.79,9.54,.09,5.56,.127,metal);
     for(const h of [.57,4.82])box(0,h,9.47,width,.06,.057,brass);
   }
 }
 if(level>1){
   // Window benches face the corridor. Only the last two metres at each
   // end of the glass facade are furnished, leaving both walking lanes open.
   for(const d of [-1,1]){
     for(let i=0;i<5;i++){
       const x=(11.12+6.68*i)*d,z=8.47;
       const color=level===3?'#995277':'#347c88';
       box(x,Y+.014,z,5.93,.026,2.27,'#28344c');
       box(x,Y+.25,z,4.53,.445,.95,'#263042');
       box(x,Y+.76,z+.393,4.49,.954,.251,color);
       for(let j=-2;j<=2;j++)box(x+j*.865,Y+.508,z-.06,.845,.134,.816,color);
       for(const k of [-1,1])box(x+k*2.22,Y+.41,z,.125,.76,.979,brass);
       shrub(g,x+d*3.26,Y,8.51,.885);
       if(first){
          plane(x,2.86,9.454,4.93,2.48,midnight);
          plane(x,2.86,9.44,4.77,2.315,i%2?'#543b57':'#29536a');
          for(let h=0;h<25;h++){
            const a=.24+1.46*Math.abs(Math.cos(h*.34+i*4)*Math.sin(h*.21));
            plane(x+(h-12)*.18,1.8+a/2,9.411,.163,a,'#172642');
          }
          plane(x,1.776,9.4,4.774,.032,accent);
       }
     }
   }
 }
 // Recess the sitting area behind the building line, away from the carpet.
 box(0,Y-.165,DOOR-4.15,12.56,.33,8.54,'#45536a');
 for(let i=-3;i<=3;i++)box(i*2,Y+.005,DOOR-4.05,.025,.01,8.12,metal);
 const far=DOOR-8.33;
 plane(0,2.93,far,12.51,5.87,level===3?'#976b95':'#536a9f',.4);
 for(let i=-10;i<=10;i++){
   const h=.98+1.33*(1+Math.sin(i*2.13+level));
   plane(i*.59,h/2,far+.033,.568,h,'#202c4e',.68);
   for(let j=0;j<h*3-1;j++)for(const d of [-1,1])if((i+j+d)%3)
     plane(i*.59+d*.121,.24+j*.3,far+.044,.103,.095,(j+i)%2?'#ffc58b':'#89c7dd');
 }
 for(let i=-3;i<=3;i++)box(2*i,2.81,far+.19,.084,5.52,.137,midnight);
 box(0,.44,far+.22,12.54,.65,.26,metal);
 box(0,1.32,far+.29,12.54,.058,.084,brass);
 box(0,5.09,far+.29,12.54,.051,.082,accent);
 for(const k of [-1,1]){
   box(k*6.19,2.78,DOOR-4.03,.19,5.57,8.74,'#333852');
   for(let i=0;i<8;i++)box(k*6.073,2.84,DOOR-.61-i,.061,4.73,.098,brass);
   shrub(g,5.14*k,Y,DOOR-6.84,1.12);
 }
 if(first)box(0,top+.014,DOOR-4.1,12.49,.16,8.58,'#1f273f');
 box(0,4.83,DOOR+.265,12.38,1.39,.408,midnight);
 plane(0,4.18,DOOR+.499,12.26,.047,accent);
 word(g,'TẦNG '+level,0,4.81,DOOR+.49,.432,cream);

 for(const x of skySeats){
   const z=DOOR-3.22,c=level===3?'#885c86':'#247379';
   box(x,.443,z,2.8,.4,1.044,c);box(x,.92,z-.492,2.86,.853,.19,c);
   for(let i=-1;i<=1;i++)box(x+i*.861,.688,z,.826,.107,.857,level===3?'#c68cb4':'#459d9b');
   for(const d of [-1,1])box(x+d*1.34,.662,z,.151,.428,1.03,brass);
 }
}
// Reuse the solid components across frames. Only moving doors and people
// have to be reconstructed during a walk.
const geometry=new Map();
export function append(b,key,make){
 let mesh=geometry.get(key);
 if(!mesh){
    const source=new b.constructor();
    make(solids(source));
    mesh={count:source.vCount,xyz:source.positions.slice(0,3*source.vCount),rgb:source.colors.slice(0,3*source.vCount),tri:source.idx.slice(0,source.n)};
    geometry.set(key,mesh);
 }
 const k=b.vCount;
 while(b.capacity<=k+mesh.count)b.grow();
 b.positions.set(mesh.xyz,3*k);b.colors.set(mesh.rgb,3*k);
 for(let i=0;i<mesh.tri.length;i++)b.idx[b.n++]=k+mesh.tri[i];
 b.vCount+=mesh.count;
}
export function buildingGeometry(b,{pilot,first,outside,interview,level=0}){
 const p=pilot?.walker,floor=p?.level||level||1;
 if(!outside&&!interview){
   const a=p?.viewAngle||0;
   const mask=stations.map(({x,width})=>{
     if(!p||first)return false;
     const dx=x-p.x,dz=8.29-p.z;
     const depth=dz*Math.cos(a)-dx*Math.sin(a),lateral=dx*Math.cos(a)+dz*Math.sin(a);
     return Math.abs(lateral)<width/2+.58&&depth>.52&&depth<(p.mode==='all'?2.45:5.88);
   });
   append(b,'station'+floor+mask.join(),g=>{
     let i=g.batch.vCount;lift(g,floor,mask[0]);widen(g,i,stations[0].x,stations[0].width/2.72);
     i=g.batch.vCount;escalatorEntry(g,floor===3,mask[1]);widen(g,i,stations[1].x,stations[1].width/1.744);
     stairsEntry(g,floor,mask[2]);
   });
   append(b,'concourse'+first+floor,g=>concourse(g,first,floor));
   if(floor>1)return;
 }
 if(outside){
   append(b,'shell',g=>{
     elevation(g);
     marquee(g);
     // Extend the rear roof and wrap the side wings around all three decks.
     g.box(0,9.75,DOOR-2.08,85.46,13.42,22.99,'#303d55');
     g.box(0,16.63,DOOR-2.08,85.82,.36,23.12,metal);
     g.box(0,16.84,DOOR-2.08,85.83,.061,23.13,'#38455c');
     g.box(0,16.9,DOOR-13.55,85.83,.11,.126,brass);
     for(let j=-10;j<=10;j++)g.box(j*4.07,16.884,DOOR-2.08,.053,.032,22.95,midnight);
     for(const side of [-1,1]){
       for(let n=0;n<4;n++){
         const x=side*(7+n*9.58);
         g.box(x,17.04,DOOR-6.2,7.32,.324,4.49,'#526078');
         for(let j=-3;j<=3;j++)g.box(x,17.26,DOOR-6.2+j*.574,6.92,.14,.469,'#1d2b44');
       }
     }
     for(const k of [-1,1]){
       g.box(k*34.69,12.42,5.51,15.76,8.78,8.92,metal);
       for(let j=0;j<8;j++){
         const x=k*(27.93+j*1.923);
         g.box(x,13.14,10.005,1.78,6.91,.12,j%2?'#43627b':'#385975');
         g.box(x,13.16,10.083,.067,6.88,.04,brass);
       }
       for(const y of [11.83,16.62])g.box(k*34.92,y,10.12,15.73,.089,.113,cream);
       g.box(k*34.77,16.71,5.52,16.09,.31,9.26,midnight);
     }
   });
   if(p)append(b,'solidBuilding',g=>g.box(0,4.56,-2.42-GAP/2,85.51,9.19,23.05+GAP,'#272e40'));
 }
 if(!outside||first){
    append(b,'boxoffice'+interview,g=>boxOffice(g,interview));
 }
 if((outside||first||pilot?.busy)&&!interview)doorway(solids(b),pilot?.doorOpen||0,!outside);
}
