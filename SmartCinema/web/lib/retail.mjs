import {pods,upperPods,terminalOffsets} from './booths.mjs';
import {rail} from './serviceLine.mjs';
import {shopAtlas} from './retailAtlas.mjs';

// Local x runs along the worktop, z points towards the guest. Both the upper
// and lower counters use this same joinery, mirrored with a true half turn.
const dark='#161517',steel='#a6a3a0',bronze='#bc854e',black='#222022',gold='#f1bf72',warm='#fff1bc',red='#ae2b24';
const rgb=new Map();
function tint(hex){
  if(!rgb.has(hex))rgb.set(hex,[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)));
  return rgb.get(hex);
}
const caches=new WeakMap();
let shared;
export function shopsAt(level,first,interview,content,redraw,supplied,framed=false,signal=null){
 if(!supplied&&typeof globalThis.document?.createElement!=='function')return null;
 const sheet=supplied||(shared??=shopAtlas(redraw));
 sheet.update(content,signal);
 if(!caches.has(sheet))caches.set(sheet,new Map());
 const key=[level||1,+!!first,+!!interview,+!!framed].join('/'),cache=caches.get(sheet);
 if(!cache.has(key))cache.set(key,shopMesh(sheet,level||1,first,interview,framed));
 return cache.get(key);
}
export function shopMesh(sheet,level,first=false,interview=false,framed=false){
 const positions=[],colors=[],uv=[],idx=[],faces=[];
 const {width:W,height:H}=sheet.canvas;
 let X=0,Z=0,dir=1;
 // Each face carries its own UV island. Plain colors share the renderer's
 // untextured slot. UV rectangles can crop packaging for individual bottles.
 function quad(a,b,c,d,finish,gain=1,lower=gain,crop){
   const slot=sheet.slots[finish],col=slot?[255,255,255]:tint(finish);
   if(!slot&&!finish.startsWith('#'))throw Error('Missing retail finish '+finish);
   const base=positions.length/3;
   let i=0;
   for(const p of [a,b,c,d]){
     positions.push(X+dir*p[0],p[1],Z+dir*p[2]);
     const value=i<2?gain:lower;
     colors.push(...col.map(v=>Math.max(0,Math.min(255,Math.round(v*value)))));
     if(slot){
       let u=+(i===1||i===2),v=+(i>=2);
       if(crop){u=crop[0]+u*crop[2];v=crop[1]+v*crop[3];}
       uv.push(Math.round((slot[0]+u*slot[2])*65535/W),Math.round((slot[1]+v*slot[3])*65535/H));
     }else uv.push(65535,65535);
     i++;
   }
   idx.push(base,base+1,base+2,base,base+2,base+3);
 }
 function front(x,y,z,w,h,t,g=1,b=g,crop){
   quad([x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z],t,g,b,crop);
 }
 function side(x,y,z,w,h,t,g=1,b=g){
   quad([x,y+h/2,z-w/2],[x,y+h/2,z+w/2],[x,y-h/2,z+w/2],[x,y-h/2,z-w/2],t,g,b);
 }
 function flat(x,y,z,w,d,t,g=1,b=g){
   quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],t,g,b);
 }
 function box(x,y,z,w,h,d,t,r=1){
   front(x,y,z+d/2,w,h,t,r,.77*r);front(x,y,z-d/2,-w,h,t,.89*r,.7*r);
   side(x-w/2,y,z,d,h,t,.77*r,.52*r);side(x+w/2,y,z,-d,h,t,.88*r,.56*r);
   flat(x,y+h/2,z,w,d,t,1.12*r,r);flat(x,y-h/2,z,w,d,t,.48*r,.61*r);
 }
 function cone(x,y,z,r0,r1,h,t,count=12,cap=true){
   const p=(k,r,Y)=>[x+r*Math.sin(k*2*Math.PI/count),Y,z+r*Math.cos(k*2*Math.PI/count)];
   for(let j=0;j<count;j++){
     const shade=.51+.48*Math.max(0,Math.cos((j+.5)*2*Math.PI/count+.47));
     const a=p(j,r1,y+h),b=p(j+1,r1,y+h);
     quad(a,b,p(j+1,r0,y),p(j,r0,y),Array.isArray(t)?t[j%t.length]:t,shade,shade*.84);
     if(cap&&j<count/2)quad(p(j,r1,y+h),p(j+1,r1,y+h),p(count-j-1,r1,y+h),p(count-j,r1,y+h),Array.isArray(t)?t[0]:t,1.05);
   }
 }
 function rod(x,y,z,r,h,t='steel'){
   cone(x,y,z,r,r,h,t,8);
 }
 function lamp(x,y,z,r){
   cone(x,y-.03,z,r,r*.81,.08,black,12);
   cone(x,y-.061,z,.72*r,.91*r,.042,warm,12);
   flat(x,y-.062,z,1.08*r,1.08*r,'#fffce9');
 }
 function kernel(x,y,z,r,i){
   const f=['#ffe493','#ffca57','#ffedba','#ffa736','#f5c363'][i%5];
   const a=[x-r,y,z],b=[x,y,z+r*.93],c=[x+r,y,z],d=[x,y,z-r],e=[x+r*.24,y+r*.92,z];
   quad(e,e,b,a,f,1.14,.87);quad(e,e,c,b,f,1.1,.69);
   quad(e,e,d,c,f,1,.62);quad(e,e,a,d,f,.98,.77);
 }
 function popcornTub(x,y,z,s=1){
   const r=.122*s;
   cone(x,y,z,r*.73,r,.242*s,['#ffedc8','#bd3028'],16);
   cone(x,y+.232*s,z,r,r*1.03,.014*s,'#fff3d6');
   cone(x,y+.247*s,z,r,.02,.044*s,'#ffcb6a',10,false);
   for(let j=0;j<24;j++){
     const a=j*2.4,l=r*Math.sqrt(j/25);
     kernel(x+l*Math.cos(a),y+(.292-j*.0017)*s,z+l*Math.sin(a),.027*s,j);
   }
 }
 function cup(x,y,z,stack=0){
   const h=.178+stack*.014;
   cone(x,y,z,.054,.079,h,['#e7d5b8','#b12522','#b12522'],12);
   if(stack){
     for(let k=0;k<stack;k++)cone(x,y+.178+k*.014,z,.08,.081,.008,'#f9dec0',10,false);
     cone(x,y+h,z,.074,.074,.002,'#6d4133',10);
   }else{
     cone(x,y+h,z,.081,.078,.018,'#f5f2e2',12);
     rod(x+.019,y+h+.01,z,.008,.112,'#c52e2a');
   }
 }
 function terminal(x,food){
   const y=1.251;
   box(x,y+.024,-.106,.412,.048,.316,dark);
   box(x,y+.132,-.145,.082,.204,.086,steel);
   box(x,y+.305,-.124,.516,.316,.06,black);
   front(x,y+.31,-.092,.479,.275,food?'pos0':'pos1');
   front(x,y+.31,-.156,-.479,.275,food?'pos0':'pos1');
   box(x,y+.028,-.384,.435,.044,.148,'#141417');
   for(let i=0;i<3;i++)flat(x,y+.052,-.425+.04*i,.365,.012,'#544f4b');
   const u=x+(x>0?-.394:.394);
   box(u,y+.078,-.094,.202,.154,.193,'#2b2a30');
   box(u,y+.155,-.085,.149,.009,.023,'#06060a');
   box(u,y+.196,-.085,.125,.083,.004,'#fff9e7');
   for(let k=0;k<4;k++)front(u,y+.174+.014*k,-.081,.092,.004,'#817265');
   const v=x+.099;
   box(v,y+.029,.16,.15,.058,.173,'#191c22');
   flat(v,y+.061,.128,.113,.063,'#75b4d6');
   for(let j=0;j<3;j++)for(let i=0;i<3;i++)flat(v+.039*(i-1),y+.062,.178+j*.022,.028,.015,j===2?['#f04336',gold,'#2abe79'][i]:'#737882');
 }
 function kiosk(x,i){
   // Recessed portrait touch display with a print slot and ticket collection tray.
   box(x,.747,.297,.915,1.083,.154,dark);
   box(x,.695,.381,.78,.754,.074,'panel');
   box(x,.911,.437,.41,.173,.07,black);
   front(x,.94,.474,.323,.041,'#040507');front(x,.97,.477,.321,.008,'#6beae3');
   box(x,.845,.49,.298,.01,.111,'#f2e9d6');
   box(x,.4,.417,.786,.032,.075,'brass');
   box(x,1.693,.063,.743,1.073,.151,'#25232a');
   front(x,1.692,.143,.657,.96,'touch');
   for(const k of [-1,1])box(x+k*.367,1.7,.06,.017,1.06,.163,'steel');
   box(x,1.092,.232,.468,.196,.189,dark);
   front(x,1.112,.329,.319,.041,'#070910');front(x,1.081,.33,.244,.008,'#36e7d7');
   front(x,.613,.423,.384,.256,'station'+i);
 }
 function dispenser(x){
   box(x,1.71,-.162,.838,.918,.504,'steel');
   front(x,1.711,.094,.827,.914,'fountain');
   box(x,2.073,.133,.866,.204,.219,red);front(x,2.073,.247,.866,.196,'fountain',1,1,[0,0,1,.22]);
   box(x,1.364,.17,.846,.115,.289,'steel');
   for(let i=0;i<14;i++)flat(x+(i-6.5)*.056,1.424,.185,.011,.17,'#484249');
   for(let i=0;i<5;i++){
     const a=x+(i-2)*.154;
     box(a,1.871,.163,.133,.174,.142,dark);
     front(a,1.872,.236,.103,.105,['#e12d22','#3fb64d','#ffd321','#f15d13','#25a0df'][i]);
     rod(a,1.716,.189,.038,.083,dark);
     box(a,1.625,.13,.025,.197,.022,steel);
   }
 }
 function popper(x){
   box(x,1.345,-.098,1.177,.19,.722,'steel');
   box(x,2.282,-.112,1.241,.186,.742,red);
   front(x,2.29,.267,1.188,.132,'brass',.83,.75);
   for(let j=-4;j<=4;j++)front(x+j*.115,2.289,.27,.07,.019,warm);
   for(const dx of [-.567,.567]){
     for(const dz of [-.438,.218])box(x+dx,1.81,dz,.033,.772,.043,'steel');
     side(x+dx,1.813,-.106,.614,.751,'popper',.68,.93);
   }
   front(x,1.811,-.421,1.11,.77,'popper');
   box(x,2.182,-.11,.96,.019,.154,warm);
   rod(x,2.093,-.082,.029,.127,steel);
   cone(x,1.924,-.082,.172,.202,.183,'steel',14);
   cone(x,2.089,-.082,.212,.194,.039,steel,14);
   rod(x+.263,1.98,-.068,.013,.208,steel);
   box(x+.209,1.995,-.076,.129,.03,.051,black);
   // Popcorn has a stepped volume behind the glass, with individual kernels on top.
   for(let i=0;i<12;i++){
     const a=x+(i-5.5)*.089,h=.142+.115*Math.sin(i*.305);
     box(a,1.413+h*.5,-.098,.096,h,.56,'#eda342');
     for(let j=0;j<6;j++){
       const n=(i*31+j*7)%19;
       kernel(a+Math.sin(i+j)*.013,1.423+h+n*.0014,-.335+j*.096,.063-n*.0008,n);
     }
   }
   front(x,1.542,.204,1.101,.242,'popper',1,1,[.02,.66,.96,.29]);
   for(const s of [-1,1]){
     box(x+s*.517,1.856,.254,.023,.22,.028,'steel');
     quad([x+s*.43,2.168,.228],[x+s*.452,2.168,.228],[x+s*.235,1.762,.228],[x+s*.224,1.762,.228],'#efc585',.86,.57);
   }
 }
 function fridge(x,z,w,h=1.84,y=.31){
   box(x,y+h/2,z-.24,w,h,.42,'#282629');
   front(x,y+h/2,z-.025,w-.053,h-.066,'cold',.94,.9);
   for(const s of [-1,1]){
     box(x+s*w*.48,y+h*.5,z+.017,.036,h,.138,'steel');
     front(x+s*w*.445,y+h*.5,z+.043,.013,h*.958,'#dbf9ff');
   }
   for(let j=1;j<4;j++)box(x,y+h*(1-j/4),z+.026,w-.075,.032,.135,steel);
   box(x+w*.385,y+h*.5,z+.119,.024,h*.362,.044,'steel');
   for(const k of [-1,1])box(x+w*.385,y+h*(.5+k*.176),z+.096,.021,.024,.068,steel);
 }
 function merchandising(x,w){
   // Two illuminated shelves with individual metal souvenir tumblers.
   box(x,.737,.228,w,.864,.071,'marble');
   front(x,.736,.266,w-.046,.801,'walnut',1.22,1.03);
   for(const s of [-1,1])box(x+s*w*.5,.74,.337,.026,.867,.194,'brass');
   const cups=['#da6039','#f9cc86','#417d81','#be3031','#e5b471'];
   for(let j=0;j<2;j++){
     const y=.349+.407*j;
     box(x,y,.341,w,.031,.198,'steel');
     box(x,y+.365,.357,w,.013,.124,warm);
     for(let i=-2;i<=2;i++){
       const u=x+i*w*.188,c=cups[(i+2+2*j)%5];
       cone(u,y+.018,.343,.063,.081,.229,c,10);
       front(u,y+.139,.422,.090,.124,'copper');
       cone(u,y+.247,.343,.088,.083,.019,'#eadaba',10);
       cone(u,y+.267,.343,.067,.036,.027,c,10);
       rod(u+.009,y+.29,.347,.007,.061,warm);
     }
   }
 }
 function displayCase(x,w,kind){
   box(x,.734,.266,w,.902,.11,black);
   front(x,.753,.327,w-.062,.793,kind,1,.95);
   for(const s of [-1,1])box(x+s*w*.493,.74,.354,.021,.863,.058,'brass');
   box(x,.71,.337,w-.06,.023,.052,bronze);
   box(x,1.147,.36,w-.05,.022,.051,warm);
   box(x,.343,.355,w-.025,.045,.065,'steel');
 }

 function queueRail(k){
   const z=rail.z,w=rail.to-rail.from;
   for(const edge of [rail.from,rail.to]){
     const x=k*edge;
     cone(x,.241,z,.21,.185,.018,'#2c2421',16);
     cone(x,.259,z,.175,.131,.042,'brass',16);
     cone(x,.301,z,.131,.063,.039,'brass',12);
     rod(x,.34,z,.032,.753,'brass');
     for(const y of [.34,.414,1.022,1.105])rod(x,y,z,.051,.025,'brass');
     rod(x,1.044,z,.067,.066,black);
     cone(x,1.127,z,.038,.071,.056,'brass',12);
     cone(x,1.183,z,.071,.039,.063,'brass',12);
     cone(x,1.246,z,.039,.001,.014,gold,10);
     if(edge===rail.from){
       rod(x,1.195,z,.019,.195,'brass');
       box(x,1.51,z,.439,.443,.053,bronze);
       front(x,1.51,z+.03,.415,.42,'lane'+(k>0?1:0));
       front(x,1.51,z-.03,-.415,.42,'lane'+(k>0?1:0));
     }
   }
   // Sagging velvet cord, warm highlight on the top strands.
   for(let j=0;j<14;j++){
     const points=i=>{
       const a=i/14,u=k*(rail.from+a*w),h=1.075-.193*4*a*(1-a);
       return [[u,h+.023,z-.014],[u,h+.022,z+.016],[u,h+.009,z+.026],[u,h-.016,z+.018],[u,h-.023,z-.015]];
     };
     const a=points(j),b=points(j+1);
     for(let l=0;l<4;l++)quad(a[l],b[l],b[l+1],a[l+1],['#e16054','#c42f30','#8b1323','#510f15'][l]);
   }
 }
 function fitOut(p){
   const food=p.key==='food',upper=level>1,span=p.right-p.left,half=span/2,depth=p.front-p.back;
   dir=p.dir;X=p.x;Z=p.z;
   const ox=dir*(p.door-X),oz=dir*(p.door-Z);
   const wood=food?'subway':'brick',sideDoor=upper||food;
   const near=dir;
   const sign=food?'snacks':'tickets',inner=span-.716;
   // Stone floor with local falloff from the downlights. Cover the base of both jambs.
   const reach=framed?18:dir<0?5.98:9.42-p.front;
   const rearRun=framed?14:0;
   const gapSide=upper?1.45:1.73;
   const outer=food?3.9:4.84;
   const left=(dir<0)===food?gapSide:outer;
   const right=(dir<0)===food?outer:gapSide;
   const width=span+left+right,mid=(right-left)*.5;
   const parts=4;
   for(let j=0;j<parts;j++){
     const u=mid+width*((j+.5)/parts-.5);
     const rows=Math.ceil(reach/3);
     for(let k=0;k<rows;k++){
       flat(u,.239,(k+.5)*reach/rows,width/parts,reach/rows,'terrazzo',k? .74:1,k?.73:.84);
     }
   }
   // Match the polished floor across the gap between the two counters.
   for(const [edge,size] of [[-half-left/2,left],[half+right/2,right]]){
     flat(edge,.239,-depth/2,size,depth,'terrazzo',.64,.83);
   }
   // Continue the concourse floor to the edge of the camera frustum.
   if(rearRun)for(let i=0;i<parts;i++){
     const u=mid+width*((i+.5)/parts-.5);
     for(let j=0;j<5;j++)flat(u,.239,-depth-(j+.5)*rearRun/5,width/parts,rearRun/5,'terrazzo',.77,.73);
   }
   // Brass threshold, shadows and a narrow inset light below the kickplate.
   flat(0,.242,.413,span-.21,.273,'#3a2922');
   flat(0,.244,.518,span-.37,.023,'#aa7954');
   for(const k of [-1,1]){
     flat(k*(half-.28),.244,reach*.45,.018,reach*.9,gold);
   }
   const deck=food&&!upper?.307:.218;
   box(0,deck-.059,-depth*.5,span,.118,depth,'marble');
   // A textured reveal wraps the windows looking into the building on the upper floors.
   if(upper&&dir<0&&first){
     for(let i=0;i<5;i++){
       const u=mid+width*(i-2)/5;
       front(u,2.674,-4.525,width/5,4.913,'walnut',.64,.44);
       box(u,2.817,-4.488,width/5-.14,3.566,.053,'panel');
       box(u,2.749,-4.446,width/5-.355,2.752,.033,'brick',.76);
       box(u,3.976,-4.393,width/5-.647,.044,.067,warm);
     }
   }
   // Local coordinates follow each staff door, including the back opening on T1.
   const makeWall=(a,b,v,cross=false)=>{
     if(b-a<.025)return;
     const size=b-a,c=(a+b)*.5;
     if(cross){
       box(v,2.329,c,.18,4.254,size,'walnut');
       side(v-Math.sign(v)*.093,2.325,c,size,4.23,wood,.78,.66);
       for(const y of [.349,4.18])box(v,y,c,.225,.205,size,black);
       box(v,4.309,c,.224,.038,size,'brass');
     }else{
       box(c,2.329,v,size,4.254,.18,'panel');
       const n=Math.ceil(size/2.86);
       for(let i=0;i<n;i++){
         front(a+size*(i+.5)/n,2.325,v+.096,size/n,4.233,wood);
         front(a+size*(i+.5)/n,2.325,v-.095,-size/n,4.233,'brick');
       }
       box(c,.333,v,size,.226,.214,dark);
     }
   };
   const gap=p.width/2;
   if(!interview){
     makeWall(-depth,0,-near*half,true);
     if(sideDoor){
       makeWall(-depth,oz-gap,near*half,true);makeWall(oz+gap,0,near*half,true);
       makeWall(-half,half,-depth);
     }else{
       makeWall(-depth,0,near*half,true);
       makeWall(-half,ox-gap,-depth);makeWall(ox+gap,half,-depth);
     }
     const frame=(a,y,t,w,h,d,f)=>sideDoor?box(near*(half+t),y,a,d,h,w,f):box(a,y,-depth-t,w,h,d,f);
     const opening=sideDoor?oz:ox;
     frame(opening,3.73,0,p.width,1.49,.18,'walnut');
     frame(opening,3.023,.017,p.width+.09,.081,.247,'brass');
     for(const k of [-1,1])frame(opening+k*(gap+.019),1.582,.024,.077,2.88,.234,'brass');
     // Poster lightboxes and an additional set of readable boards facing the concourse.
     const wid=sideDoor?inner:ox-gap+half-.47,mid=sideDoor?0:-half+.245+wid/2;
     const wallCount=sideDoor?4:2,wide=wid/wallCount;
     for(let i=0;i<wallCount;i++){
       const u=mid+(i-(wallCount-1)*.5)*wide;
       box(u,2.01,-depth-.133,wide-.071,wide*.59,.094,dark);
       front(u,2.01,-depth-.187,-(wide-.125),wide*.59-.069,(food?'menu':'show')+(wallCount-i-1));
       box(u,1.98-wide*.295,-depth-.148,wide-.09,.015,.107,bronze);
     }
     box(0,3.74,-depth-.184,span+.053,.859,.221,black);
     front(0,3.74,-depth-.304,-(span-.094),.82,sign);
     for(const h of [3.319,4.156])box(0,h,-depth-.264,span,.027,.17,'brass');
   }else{
     // In conversation the side cutaway leaves both faces clear.
     for(let i=-1;i<=1;i++)front(i*span/3,2.28,-depth,span/3,4.17,wood);
   }
   // Black granite worktop with softened nosing, gold reveals and fluted walnut.
   box(0,.699,-.126,span-.087,.942,.656,'walnut');
   box(0,.302,-.101,span-.056,.126,.713,'#241d1a');
   const bays=food?7:5;
   for(let i=0;i<bays;i++){
     const w=(span-.302)/bays,u=(i-(bays-1)*.5)*w;
     front(u,.752,.216,w-.014,.793,'oak');
     for(let k=-3;k<=3;k++)box(u+k*w/7,.753,.225,.012,.78,.039,'#53321e');
     box(u+w/2,.745,.23,.032,.846,.079,'brass');
   }
   box(0,1.177,-.11,span+.042,.082,.799,dark);
   box(0,1.228,-.11,span+.082,.046,.85,'marble');
   box(0,1.214,.321,span+.064,.014,.018,'brass');
   box(0,1.132,.259,span-.068,.018,.036,warm);
   box(0,.356,.253,span-.286,.017,.038,bronze);
   const rear=-depth+.125;
   if(food){
     // Preparation line along the back wall with actual clearance for the attendants.
     box(0,.751,rear+.203,span-.353,1.033,.394,'steel',.68);
     box(0,1.276,rear+.226,span-.306,.063,.479,'marble');
     for(let j=-2;j<=2;j++){
       const m=1.04*j;
       box(m,1.787,rear+.115,.971,.943,.24,'steel');
       if(!j){
         front(m,1.779,rear+.249,.927,.888,'panel');
         for(let k=0;k<4;k++)for(let n=0;n<2;n++){
           const u=m+(k-1.5)*.209,h=1.391+n*.409;
           cone(u,h,rear+.348,.06,.078,.273,['#faf0c9','#b03124','#ac2f29'],12);
           cone(u,h+.277,rear+.349,.083,.079,.019,'#f8e9c9',10);
         }
         for(let k=0;k<2;k++)box(m,1.359+k*.409,rear+.32,.936,.039,.244,bronze);
       }else front(m,1.779,rear+.249,.921,.881,j===1?'sweets':j===-1?'cold':'popper',.88,.81);
       for(const s of [-1,1])box(m+s*.442,1.796,rear+.256,.026,.884,.065,'steel');
       box(m,2.248,rear+.138,1,.067,.276,red);
     }
     for(const k of [-1,1])fridge(k*(half-1.02),rear+.483,1.451,1.946,.313);
     for(const k of [-1,1]){
       box(k*2.78,.767,.249,.387,.387,.047,bronze);
       front(k*2.78,.767,.278,.365,.365,'roundel');
     }
     if(!interview)for(const k of [-1,1])queueRail(k);
     // Countertop customer display between the two POS terminals.
     box(0,1.266,-.16,.395,.027,.217,'steel');
     rod(0,1.266,-.17,.033,.28,black);
     box(0,1.662,-.17,.891,.44,.062,black);
     front(0,1.662,-.131,.84,.392,'call');
     box(0,1.445,-.125,.907,.017,.037,bronze);
     displayCase(-1.342,1.139,'sweets');merchandising(1.342,1.139);
     displayCase(0,1.474,'cold');
     popper(-half+1.13);dispenser(half-1.031);
     for(let i=0;i<2;i++)terminal(i?1.86:-1.918,true);
     for(let i=0;i<4;i++)cup(half-2.173+i*.181,1.253,-.12,(i%3+2)*3);
     popcornTub(-half+1.974,1.254,.049,1.26);popcornTub(-half+2.244,1.253,-.187,.89);
     for(const k of [-1,1]){
       box(k*.627,1.257,.088,.463,.012,.328,'#342b26');
       box(k*.627,1.271,.24,.461,.018,.014,'#694938');
       cup(k*.728,1.264,.128,0);cup(k*.546,1.264,.039,0);
     }
   }else{
     terminalOffsets(p).forEach(kiosk);
     if(!upper){
       terminal(1.336,false);
       front(1.88,.753,.278,.499,.333,'station2');
     }else{
       for(const k of [-1,1])terminal(k*.882,false);
       front(0,.753,.278,.499,.333,'station2');
     }
     const backSpan=upper?span-.42:half+ox-gap-.431,u=-(span-backSpan-.4)/2;
     box(u,.751,rear+.138,backSpan,1.075,.278,'walnut');
     box(u,1.298,rear+.161,backSpan+.048,.067,.36,'marble');
     const n=upper?4:3;
     for(let i=0;i<n;i++){
       const xx=u+(i-(n-1)*.5)*(backSpan-.226)/n;
       box(xx,2.328,rear+.071,1.061,1.528,.129,black);
       front(xx,2.328,rear+.144,.988,1.454,'show'+i,1,1,[0,0,.359,1]);
       box(xx,3.099,rear+.106,1.069,.028,.194,warm);
       box(xx,.779,rear+.289,.75,.059,.043,'brass');
     }
   }
   // Individual digital LCDs below the marquee, on a suspended crossbar.
   const n=4,step=inner/n,screenH=food?1.021:.898,cy=interview?3.426:food?2.942:2.925;
   for(let i=0;i<n;i++){
     const u=(i-1.5)*step;
     box(u,interview?3.919:3.314,-.363,.064,1.014,.069,steel);
     box(u,cy,-.301,step-.022,screenH+.061,.132,black);
     front(u,cy,-.229,step-.083,screenH,(food?'menu':'show')+i);
     box(u,cy-screenH*.5-.025,-.239,step-.026,.016,.023,'#585252');
     front(u+step*.398,cy-screenH*.5-.023,-.221,.028,.009,'#9ee2bf');
   }
   if(interview)return;
   for(const k of [-1,1]){
     const v=k*(half-.111);
     box(v,2.02,.009,.45,3.64,.493,'walnut');
     front(v,1.91,.264,.43,3.31,'brick');
     for(const s of [-1,1])box(v+s*.201,1.906,.275,.031,3.324,.061,'brass');
     box(v,.419,.011,.483,.347,.548,'marble');
     box(v,.612,.289,.468,.045,.045,'brass');
     box(v,2.759,.292,.361,.428,.057,black);
     front(v,2.759,.324,.342,.385,k===1?'floor'+level:'roundel');
     rod(v,1.118,.316,.045,1.032,bronze);rod(v,1.158,.345,.035,.95,warm);
     for(const y of [1.139,2.122])cone(v,y,.321,.07,.066,.055,bronze,10);
   }
   // Theatre canopy, two returns, ribbed undercroft and recessed downlights.
   box(0,4.021,.123,span+.467,.906,1.146,'panel');
   box(0,4.054,.703,span+.382,.801,.08,'#322521');
   front(0,4.05,.751,span+.34,.783,sign);
   for(const y of [3.646,4.455])box(0,y,.131,span+.58,.044,1.302,'brass');
   box(0,4.56,.109,span+.475,.148,1.24,black);
   box(0,4.644,.114,span+.402,.034,1.16,bronze);
   const strip=food?11:9;
   for(let j=0;j<strip;j++){
     const w=(span+.444)/strip,m=(j+.5-strip/2)*w;
     front(m,3.553,.715,w+.002,.145,'tube');
   }
   for(let j=0;j<3;j++)flat((j-1)*span/3,3.558,.111,span/3,1.107,'light');
   for(let i=-3;i<=3;i++)lamp(i*span/8,3.519,.482,.065);
   for(const k of [-1,1]){
     box(k*(half+.197),4.048,.14,.095,.754,.99,black);
     side(k*(half+.247),4.048,.127,.679,.672,'roundel');
     box(k*inner*.383,3.727,-depth/2,.065,.086,depth,black);
   }
   // Keep an open roof in the map. At walking height the ceiling and exposed
   // rails continue across the counter, the return wall and the customer aisle.
   if(first||framed){
     const range=depth+reach+rearRun+.22;
     const v=(reach-depth-rearRun)/2;
     box(mid,5.226,v,width,.123,range,'panel');
     const panels=framed?10:5;
     for(let j=0;j<5;j++){
       const x=mid+width*(j-2)/5;
       for(let n=0;n<panels;n++){
         flat(x,5.159,reach-(n+.5)*range/panels,width/5,range/panels,'panel',.78,.86);
       }
       box(x,5.087,v,.087,.133,range,black);
     }
     const rails=framed?9:4;
     for(let j=0;j<rails;j++)box(mid,5.06,reach-(j+.5)*range/rails,width,.152,.132,black);
     for(const s of [-1,1]){
       rod(s*half*.8,4.638,.309,.016,.54,steel);
       rod(s*half*.8,4.407,-depth,.016,.732,steel);
     }
     for(let j=-2;j<=2;j++){
       lamp(j*span/5,4.939,1.628,.134);
       if(reach>4.45)lamp(j*span/5,4.948,4.134,.092);
       if(rearRun)lamp(j*span/5,4.94,-depth-1.75,.116);
     }
     box(0,4.561,-depth*.5-.266,span+.12,.192,depth-.35,black);
     for(let j=-1;j<=1;j++)flat(j*span/3,4.462,-depth*.5-.266,span/3,depth-.35,'light');
   }
 }
 for(const p of level>1?upperPods:pods.slice(0,2)){
   const start=idx.length;
   fitOut(p);
   faces.push({key:p.key,first:start,count:idx.length-start});
 }
 if(!interview){
   // The two stores share a wayfinding bridge suspended across the open aisle.
   const upper=level>1;
   const [ticket,snacks]=upper?upperPods:pods;
   X=(ticket.left+snacks.right)/2;Z=(ticket.z+snacks.z)/2;dir=ticket.dir;
   const width=upper?2.77:3.31;
   box(0,4.373,-.11,width,.173,.41,'panel');
   box(0,4.471,-.11,width,.032,.47,'brass');
   for(const k of [-1,1]){
     rod(k*.68,3.777,-.075,.015,.52,steel);
     lamp(k*.866,4.262,-.081,.072);
   }
   box(0,3.48,-.07,2.05,.647,.16,black);
   for(const y of [3.175,3.782])box(0,y,-.07,2.062,.025,.181,bronze);
   for(const s of [-1,1])front(0,3.484,-.07+s*.088,2.01*s,.572,'hall'+level);
 }
 return {sheet,positions:new Float32Array(positions),colors:new Uint8Array(colors),uv:new Uint16Array(uv),
  idx:new Uint32Array(idx),vCount:positions.length/3,groups:[{name:'base',start:0,end:idx.length}],faces};
}
