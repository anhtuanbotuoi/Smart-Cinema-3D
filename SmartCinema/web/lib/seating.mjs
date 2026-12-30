import {seatsOf,seatPosition,roomX,isVIP} from './cinema.mjs';
import {solids} from './architecture.mjs';

// Static per-room furniture. Dimensions are in metres and use the same seat
// centres as picking, reservations, aisle paths and the sitting animation.
export function auditoriumChairs(room,matrix={},faults={}){
 const batch={
  vCount:0,n:0,capacity:48000,positions:new Float32Array(144000),colors:new Uint8Array(144000),idx:new Uint32Array(288000),
  grow(){
   for(const k of ['positions','colors','idx']){
     const a=this[k];this[k]=new a.constructor(a.length*2);this[k].set(a);
   }
   this.capacity*=2;
  }
 };
 const {box,quad,plane,color,digit}=solids(batch),dark='#242331',bronze='#bc7e3d',gold='#ffe589',trim='#ffd28a';
 const block=(x,y,z,w,h,d,tone,bevel=.047,lean=0)=>{
   const a=w/2,b=h/2,r=Math.min(a*.65,b*.72,bevel);
   const poly=[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]];
   for(let i=0;i<8;i++){
     const [x0,y0]=poly[i],[x1,y1]=poly[(i+1)%8],u=[x1-x0,y1-y0,(y1-y0)*lean];
     const tint=[.39,.58,.71,.94,1.09,.96,.77,.59][i];
     quad(x+x0,y+y0,z+y0*lean-d/2,u,[0,0,d],color(tone,tint),color(tone,tint*.94));
   }
   for(const dir of [-1,1]){
     const face=z+dir*d/2;
     for(let i=0;i<4;i++){
       const [ax,ay]=poly[i*2],[bx,by]=poly[i*2+1],[cx,cy]=poly[(i*2+2)%8];
       const tri=(lx,ly,rx,ry)=>{
         const k=batch.vCount;if(k+3>=batch.capacity)batch.grow();
         for(const [u,v] of [[0,0],[lx,ly],[rx,ry]]){
           batch.positions.set([x+u,y+v,face+lean*v],3*batch.vCount);
           const gain=(dir===1?.74:.87)+v/b*.092;
           batch.colors.set(color(tone,gain),3*batch.vCount++);
         }
         batch.idx.set([k,k+1,k+2],batch.n);batch.n+=3;
       };
       tri(ax,ay,bx,by);tri(bx,by,cx,cy);
     }
   }
 };
 for(const code of seatsOf(room)){
   const {x,y,z}=seatPosition(room,code),kind=matrix[code],vip=kind?kind==='vip':isVIP(room,code);
   if(kind==='off')continue;
   if(faults[code]){
     box(x,y+1.28,z+.29,.77,.13,.12,'#ffb12b');
     for(let i=-2;i<=2;i++)box(x+i*.141,y+1.28,z+.29,.057,.134,.127,'#282533');
   }
   if(kind==='access'){
     box(x,y+.046,z,.943,.069,1.04,'#247ba6');
     for(const sign of [-1,1])box(x+sign*.44,y+.083,z,.036,.012,.96,'#b2edff');
     box(x,y+.224,z+.445,.914,.344,.043,'#255d90');
     box(x,y+.229,z+.471,.52,.073,.024,'#e9faff');
     box(x,y+.229,z+.471,.068,.262,.023,'#e9faff');
     continue;
   }
   if(kind==='couple'){
     box(x,y+.237,z,.955,.39,.79,'#452039');
     block(x,y+.493,z-.099,.989,.20,.683,'#f175a1');
     block(x,y+.901,z+.233,.99,1.01,.186,'#952e66',.069,.096);
     block(x,y+.917,z+.112,.83,.76,.145,'#cc4e84',.078,.095);
     block(x,y+1.266,z+.012,.711,.263,.198,'#ff98b9',.055,.08);
     continue;
   }
   if(!vip){
     box(x,y+.215,z,.465,.39,.365,dark);
     box(x,y+.386,z-.076,.738,.117,.576,'#5d1828');
     block(x,y+.48,z-.076,.718,.144,.522,'#db3948');
     block(x,y+.795,z+.207,.736,.813,.139,'#a6203b',.109,.105);
     block(x,y+.874,z+.137,.676,.597,.127,'#e73c4c',.089,.105);
     for(const s of [-1,1]){
       box(x+s*.378,y+.451,z-.04,.055,.413,.262,dark);
       box(x+s*.378,y+.669,z-.023,.096,.069,.544,'#383443');
     }
   }else{
     // A wider, high-backed two-tone recliner, head pillow, footrest and cup.
     box(x,y+.229,z-.019,.873,.413,.805,'#231f2d');
     box(x,y+.197,z-.467,.72,.27,.166,bronze);
     block(x,y+.28,z-.502,.762,.245,.223,'#bb7330');
     box(x,y+.408,z-.087,.756,.112,.687,'#8a4927');
     block(x,y+.502,z-.104,.754,.175,.656,'#ffba57');
     block(x,y+.921,z+.277,.886,1.023,.175,'#49334a',.112,.12);
     block(x,y+.942,z+.18,.789,.944,.148,'#df9442',.089,.12);
     block(x,y+.906,z+.107,.627,.604,.121,'#f5b75a',.066,.12);
     block(x,y+1.29,z+.145,.7,.278,.231,'#ffce78',.065,.13);
     for(const s of [-1,1]){
       box(x+s*.408,y+.56,z-.093,.156,.428,.782,'#443043');
       box(x+s*.408,y+.779,z-.088,.165,.065,.791,trim);
       box(x+s*.408,y+.82,z-.034,.156,.059,.629,'#68402e');
       box(x+s*.367,y+.946,z+.171,.076,.591,.218,'#eca24b');
       box(x+s*.399,y+1.072,z+.376,.022,.489,.036,bronze);
     }
     box(x+.408,y+.827,z-.371,.141,.036,.147,gold);
     box(x+.408,y+.849,z-.371,.103,.018,.109,'#1a1925');
     block(x,y+1.282,z+.414,.605,.219,.055,bronze,.033);
     plane(x,y+1.282,z+.445,.567,.186,'#332638');
     for(const side of [-1,1]){
       const f=z+(side===1?.45:.015),c=side===1?gold:'#57341f';
       const strip=(a,b,u,v)=>quad(x+a*side,y+1.277+b,f,[u*side,v,0],[.024*side,0,0],color(c,1));
       strip(-.18,.064,.046,-.124);strip(-.134,-.06,.045,.124);strip(-.028,-.06,0,.124);
       strip(.061,-.06,0,.124);strip(.06,.044,.076,0);strip(.06,-.006,.076,0);strip(.135,-.008,0,.075);
       plane(x+.105*side,y+1.334,f,.091,.019,c);
       plane(x+.105*side,y+1.279,f,.091,.019,c);
     }
   }
 }
 const xyz=batch.positions.slice(0,batch.vCount*3),tri=batch.idx.slice(0,batch.n);
 const rgb=batch.colors.slice(0,batch.vCount*3),st=new Uint16Array(batch.vCount*2).fill(65535);
 return {xyz,tri,rgb,st,min:[roomX(room)-6,.08,-12.6],max:[roomX(room)+6,4.46,.05]};
}
