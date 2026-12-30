import {plots} from './district.mjs';
import {materialLibrary} from './materials.mjs';
const shopLot=h=>h.kind==='terrace'||(h.side!=='front'&&h.id%4===2);
const pitched=h=>h.kind==='gable'||h.kind==='hip';
const skin=h=>h.id%5===0?'brick':'render'+((h.id*3+1)%4);
const slate='#222c3b',edge='#687381',bronze='#bc8658',warm='#ffdc95';
function rotatePoint(h,x,y,z){
 return [h.x+h.c*x+h.s*z,y,h.z-h.s*x+h.c*z];
}
// Panels share metre coordinates with the walls, not with the camera.
// Thin offsets keep reveals in front of cladding, glass behind the frame.
function exteriorMesh(){
 const sheet=materialLibrary(),xyz=[],rgb=[],uv=[],idx=[];
 const {width,height}=sheet.canvas;
 function panel(id,corners,amount=1){
   const [x,y,w]=sheet.slots[id],k=xyz.length/3;
   for(let i=0;i<4;i++){
     xyz.push(...corners[i]);
     const n=Math.min(255,Math.round(255*(typeof amount==='number'?amount:amount[i])));
     rgb.push(n,n,n);
     uv.push(65535*(x+(i===1||i===2?w:0))/width,65535*(y+(i>1?w:0))/height);
   }
   idx.push(k,k+1,k+2,k,k+2,k+3);
 }
 for(const h of plots){
   const {width:w,depth:d,floors,eaves:y,id}=h;
   const at=(x,v,z)=>rotatePoint(h,x,v,z);
   const front=(t,x,v,z,a,b,light)=>panel(t,[at(x-a/2,v+b/2,z),at(x+a/2,v+b/2,z),at(x+a/2,v-b/2,z),at(x-a/2,v-b/2,z)],light);
   const side=(t,s,x,v,z,a,b,light)=>panel(t,[at(x,v+b/2,z+s*a/2),at(x,v+b/2,z-s*a/2),at(x,v-b/2,z-s*a/2),at(x,v-b/2,z+s*a/2)],light);
   const top=(t,x,v,z,a,b,light)=>panel(t,[at(x-a/2,v,z-b/2),at(x+a/2,v,z-b/2),at(x+a/2,v,z+b/2),at(x-a/2,v,z+b/2)],light);
   const door=id%3===1?-w*.28:0,finish=skin(h);
   const glass=k=>'window'+((k+id*29)%6);
   for(let n=0;n<floors;n++){
     const cy=1.99+n*2.92,b=cy-.112;
     front(finish,0,b,.009,w,2.915,.91);
     front(finish,0,b,-d-.009,w,2.915,.81);
     if(n===0&&shopLot(h)){
       const mainX=door?1.07:0;
       if(door)front('shop'+id%4,mainX,1.765,.132,w-.56-2.03,2.61);
       else for(const s of [-1,1])front('shop'+id%4,s*w*.302,1.78,.128,w*.348,2.58);
     }
     for(let k=-1;k<=1;k++){
       const u=k*w*.28;
       if((n||Math.abs(u-door)>.1)&&!(n===0&&shopLot(h))){
         front(glass(5*(k+1)+3*n),u,cy,.052,w*.177,1.529);
       }
       if(k)front(glass(k+3*n+13),u*.91,cy,-d-.063,1.443,1.282,.87);
     }
     for(const s of [-1,1]){
       side(finish,s,s*(w/2+.008),b,-d/2,d,2.915,s===1?.71:.59);
       for(const q of [.25,.72]){
         side(glass(Math.round(9*q)+n*3+9),s,s*(w/2+.045),cy-.14,-d*q,1.37,1.479,.85);
       }
     }
     if(n===0&&id%2===0)front('fan',-w*.32,2.81,-d-.248,1.008,.72,.84);
   }
   if(pitched(h)){
     const z=.31,end=-d-.31,a=w*.5+.32;
     const r=h.kind==='hip'?d*.26:0,peak=y+(r?1.91:2.18)+.039;
     const t='roof'+(id*5+1)%3;
     for(const s of [-1,1]){
       panel(t,[at(0,peak,z-r),at(0,peak,end+r),at(a*s,y+.031,end),at(a*s,y+.031,z)],s>0?.95:.72);
     }
     if(r)for(const s of [-1,1]){
       const base=s>0?z:end,tip=at(0,peak,base-r*s);
       panel(t,[tip,tip,at(a,y+.031,base),at(-a,y+.031,base)],s>0?.8:.69);
     }
   }else{
     top('terrace',0,y+.211,-d/2,w-.37,d-.37);
     top('solar',-w*.22,y+.254,-.35*d-.73,2.59,2.17);
     top('fan',.21*w,y+.938,-.72*d,1.76,1.76);
   }
 }
 const at=(x,y,z)=>[x,y,z];
 const wall=(t,x,y,z,w,h,s=1,k=1)=>panel(t,[[x-s*w/2,y+h/2,z],[x+s*w/2,y+h/2,z],[x+s*w/2,y-h/2,z],[x-s*w/2,y-h/2,z]],k);
 const side=(t,x,y,z,w,h,k=1)=>{const s=Math.sign(x);panel(t,[[x,y+h/2,z+s*w/2],[x,y+h/2,z-s*w/2],[x,y-h/2,z-s*w/2],[x,y-h/2,z+s*w/2]],k);};
 const ground=(t,x,y,z,w,d,k=1)=>panel(t,[at(x-w/2,y,z-d/2),at(x+w/2,y,z-d/2),at(x+w/2,y,z+d/2),at(x-w/2,y,z+d/2)],k);
 // A glazed lobby, deep canopy and the bronze fins of the two wings.
 for(const s of [-1,1]){
   for(const x of [4.145,8.145,11.135])wall('lobby',s*x,2.491,9.398,x>10?1.96:3.96,4.587,1,.94);
   ground('canopy',s*6.5,4.91,11.32,12.92,3.09);
   for(const x of [13.61,22.09])wall('glazing'+(s===1?1:0),s*x,14.45,9.978,8.474,4.499);
   wall('glazing1',s*4.5,14.46,9.978,8.681,4.483);
   for(let j=0;j<2;j++){
     const x=s*(30.826+j*7.69);
     wall('glazing'+(j+1),x,14.226,10.152,7.64,4.592);
     wall('bronze',x,10.355,10.149,7.64,2.761,1,.79);
   }
   for(const x of [31.67,40.93])wall('bronze',s*x,4.65,10.16,1.697,8.89);
   wall('stone',s*36.32,4.68,10.145,7.678,8.96);
   wall('glazing2',s*36.32,4.57,10.19,6.85,4.611);
   wall(s===1?'sound':'format',s*36.32,7.723,10.255,6.93,1.443);
   for(let j=0;j<8;j++){
     const z=7.638-j*3.899;
     side('cladding',s*43.065,6.033,z,3.887,11.725,s===1?.91:.81);
     side('stone',s*43.079,1.02,z,3.896,1.751,.81);
     side(j%4===2?'louver':'glazing'+(j%3),s*43.069,14.132,z,3.9,4.412,.82);
     if(j===1||j===6){
        side('firedoor',s*43.131,1.498,z,2.265,2.72);
        side('exit',s*43.142,3.196,z,1.9,.522);
     }else side('louver',s*43.086,4.95,z,2.547,1.09,.73);
   }
   for(let j=0;j<4;j++)ground('solar',s*(7+j*9.58),17.342,-14.2,6.919,3.96,.89);
   for(let i=0;i<3;i++)ground('fan',s*(7.93+3.321*i),18.33,-4.033,2.961,2.963,.86);
   for(let i=0;i<5;i++)ground('terraceWalk',s*(6.8+8.01*i),.136,15.386,7.991,11.49);
   for(let j=0;j<3;j++)ground('solar',s*37.492,17.063,7.93-j*2.64,7.781,2.47,.9);
 }
 for(let j=-10;j<10;j++){
   const x=(j+.5)*4.068;
   wall('cladding',x,6.118,-22.136,4.05,11.997,-1,.84);
   wall('stone',x,1.041,-22.149,4.054,1.784,-1,.78);
   wall(j%4?'glazing1':'louver',x,14.261,-22.142,4.051,4.311,-1,.76);
   if([1,8].includes(Math.floor(Math.abs(j+.5)))){
     wall('firedoor',x,1.503,-22.215,2.431,2.73,-1);
     wall('exit',x,3.178,-22.222,2.04,.472,-1);
   }else if(j%2)wall('louver',x,4.414,-22.191,2.7,1.19,-1);
 }
 wall('name',0,8.145,-22.463,18.687,2.841,-1);
 // Roof membrane, condenser grilles and the tiled apron below the marquee.
 for(const s of [-1,1])for(let j=0;j<2;j++)for(let i=0;i<2;i++)
   ground('fan',s*(30.38+2.367*j),17.712,6.322-2.383*i,2.026,2.02);
 for(const y of [0,1])for(let i=0;i<10;i++)ground('asphalt',-36.25+i*10.52,.124,y?27.2:-28.6,10.51,6.25);
 return {sheet,positions:new Float32Array(xyz),uv:new Uint16Array(uv),colors:new Uint8Array(rgb),idx:new Uint32Array(idx),vCount:xyz.length/3,groups:[{name:'base',start:0,end:idx.length}]};
}
let loaded;
export function districtMaterials(){
 if(typeof document==='undefined'||!document.createElement)return null;
 return loaded??=exteriorMesh();
}

// Projecting ledges, roof parapets, exterior shutters and planted balconies
// cast visible silhouettes when the viewer passes the house on foot.
export function streetDetails(g){
 const {box,plane}=g;
 for(const h of plots){
   const {width:w,depth:d,floors,eaves:y,id}=h,start=g.batch.vCount;
   const dark=id%3?'#313f50':'#584439';
   for(let n=0;n<floors;n++){
     const cy=1.99+n*2.92;
     for(const s of [-1,1]){
       const u=s*w*.28*.91;
       box(u,cy+.733,-d-.134,1.833,.083,.316,dark);
       box(u,cy-.72,-d-.085,1.621,.086,.224,edge);
     }
     if(n>0&&h.kind==='terrace'){
       box(0,cy-.955,.294,w*.79,.25,.57,dark);
       for(let k=-4;k<=4;k++)plane(w*.078*k,cy-.748,.587,w*.079,.221+.106*Math.sin(k*3.7+id),'#31564b');
       for(const k of [-1,1])box(k*w*.396,cy,.312,.151,2.612,.592,dark);
     }else if(n>0&&h.kind==='balcony'){
       const x=(id%2?1:-1)*w*.29;
       box(x,cy-.931,.874,1.001,.259,.335,'#935943');
       for(let i=0;i<5;i++)plane(x-.4+i*.2,cy-.703,1.038,.22,.247+.132*Math.sin(i*1.21),'#376954');
       plane(-x,cy+1.14,1.01,1.08,.05,warm);
     }
   }
   if(id%2===0)box(-w*.32,2.816,-d-.128,1.04,.784,.23,'#69737f');
   if(id%3!==1){
     box(w*.428,y*.49,-d-.06,.111,y-.21,.096,'#384457');
     box(0,.635,-d-.059,w-.511,.38,.126,dark);
   }
   if(shopLot(h)){
     box(0,3.075,.39,w-.231,.151,.826,dark);
     box(0,2.985,.727,w-.346,.036,.067,warm);
     for(const s of [-1,1])box((w/2-.18)*s,1.643,.139,.199,2.897,.29,dark);
   }
   if(!pitched(h)){
      for(const s of [-1,1]){
        box(0,y+.345,-d/2+s*d*.494,w+.09,.266,.154,edge);
        box((w/2-.018)*s,y+.345,-d/2,.167,.266,d,edge);
      }
      if(id%3===1){
        for(let j=0;j<6;j++)box(-w*.21,y+.745,-d+.68+j*.215,2.98,.108,.126,'#835a44');
        for(const x of [-w*.21-1.281,-w*.21+1.281])box(x,y+.51,-d+.817,.15,.56,.146,dark);
      }
   }
   const p=g.batch.positions;
   for(let a=start*3;a<g.batch.vCount*3;a+=3){
     const u=p[a],b=p[a+2];
     p[a]=h.x+h.c*u+h.s*b;p[a+2]=h.z-h.s*u+h.c*b;
   }
 }
}
export function cinemaDetails(g){
 const {box,plane}=g;
 const line='#efbf7e',dark='#1a2332';
 for(const s of [-1,1]){
   const u=s*36.32;
   box(u,4.607,10.066,11.357,9.017,.133,slate);
   box(u,1.193,10.197,7.499,1.991,.221,'#263144');
   for(let j=-2;j<=2;j++)box(u+j*1.51,4.529,10.245,.091,4.816,.153,bronze);
   for(const y of [2.151,6.913,8.672]){
     box(u,y,10.22,7.422,.142,.33,dark);
     box(u,y+.017,10.392,7.22,.035,.03,line);
   }
   for(let j=0;j<8;j++){
     const x=s*(27.93+j*1.923);
     box(x-.914*s,14.222,10.207,.066,4.423,.156,bronze);
   }
   for(let n=0;n<4;n++){
     const x=s*(3.151+n*2.207);
     box(x,4.778,11.475,.066,.246,2.79,dark);
     box(x,4.855,12.33,.391,.055,.395,warm);
   }
   for(let n=0;n<6;n++){
     const x=s*(14.184+n*2.287);
     box(x,11.72,10.059,.052,.829,1.085,bronze);
   }
   for(const y of [9.04,11.812,16.762])box(s*34.56,y,10.291,15.021,.073,.178,line);
   // Corner returns and roof equipment.
   for(const z of [-21.39,9.432])box(s*42.69,8.311,z,.863,16.422,.719,slate);
   box(s*37.492,16.98,5.29,7.831,.15,7.86,dark);
   box(s*31.565,17.317,5.128,4.999,.753,4.976,'#617084');
   for(let j=0;j<9;j++)plane(s*31.565,17.039+j*.067,7.628,4.796,.041,dark);
   for(const z of [-21.209,-8.883,1.377,9.528])box(s*34.992,16.993,z,15.639,.238,.198,edge);
   for(const x of [27.34,42.46])box(s*x,16.99,-5.75,.183,.276,30.68,edge);
   for(let j=0;j<8;j++){
     const z=7.638-j*3.899;
     box(s*43.031,6.298,z+1.935,.244,12.402,.164,slate);
     if(j===1||j===6){
       box(s*43.341,3.554,z,.752,.106,3.057,dark);
       box(s*43.479,3.495,z,.32,.046,2.161,warm);
     }
   }
   for(const y of [.556,6.892,11.825,16.608])box(s*43.118,y,-5.79,.136,.108,31.66,y>11?bronze:edge);
 }
 for(let i=-10;i<=10;i++){
   const x=i*4.068;
   box(x,8.492,-22.16,.19,16.526,.149,dark);
   box(x,12.136,-22.261,.06,8.384,.067,i%2?bronze:line);
 }
 for(const y of [.552,6.17,11.74,16.543])box(0,y,-22.226,85.802,.179,.157,y>11?bronze:edge);
 box(0,8.136,-22.31,19.122,3.1,.241,dark);
 for(const m of [-8.5,-1.5,1.5,8.5]){
   const x=m*4.068;
   box(x,3.734,-22.613,3.365,.161,1.089,slate);
   box(x,3.637,-22.784,2.571,.041,.19,warm);
   for(const s of [-1,1])box(x+s*1.304,1.632,-22.261,.131,3.074,.194,dark);
 }
}
