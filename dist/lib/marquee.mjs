import {face} from './architecture.mjs';
const copper='#cf8450',lit='#ffe6a2',bulb='#fff6cd',red='#ff3449',wine='#852137',metal='#202b40';
const mid=19.34,front=10.03;
// Circular emblems have real rims, visible from the sides and from the rear.
function wheel(g,x,y,z,r,d,t,n=32){
 const point=(i,f)=>[x+r*Math.sin(2*Math.PI*i/n),y+r*Math.cos(2*Math.PI*i/n),z+f*d/2];
 for(let k=0;k<n;k++){
   if(d>.025)face(g,point(k,-1),point(k+1,-1),point(k+1,1),point(k,1),t,.44+.21*Math.cos(2*Math.PI*k/n),.73);
   for(const f of [-1,1]){
     const p=[x,y,z+f*d/2];
     face(g,point(k,f),point(k+1,f),p,p,t,.932+.068*Math.cos(2*Math.PI*k/n),1);
   }
 }
}
function crest(g){
 const {box,plane}=g;
 box(0,17.97,front,34.1,.81,1.46,metal);
 for(const f of [-1,1]){
   // Stepped backlit crown and fan of gold wings.
   for(let i=0;i<3;i++){
     const h=3.6-i*.71,w=4.46-i*.67;
     box(f*(1.84+i*1.41),mid+.57-i*.49,front,w,h,.91-i*.09,wine);
     box(f*(1.84+i*1.41),mid+.57-i*.49+h/2,front,w,.132,.95-i*.09,lit);
   }
   for(let j=0;j<3;j++){
     const x=3.15,y=mid+.78-.807*j,len=7.37+j*3.06;
     box(f*(x+len/2),y,front,len,.71,.786,metal);
     box(f*(x+len/2),y+.067,front,len,.346,.863,j===1?red:copper);
     box(f*(x+len/2),y+.14,front,len+.16,.149,.924,j===1?'#ff8690':lit);
   }
   for(let k=0;k<13;k++){
     const x=f*(7.43+k*.742);
     plane(x,18.015,front+.757,.22,.219,bulb);
   }
 }
 // Oversized film reel, with five apertures, a centre spindle and an outer bezel.
 wheel(g,0,mid,front,3.68,1.16,metal,44);
 wheel(g,0,mid,front,3.56,1.22,copper,44);
 wheel(g,0,mid,front,3.48,1.272,lit,44);
 wheel(g,0,mid,front,3.31,1.32,wine,44);
 wheel(g,0,mid,front,3.13,1.35,red,40);
 wheel(g,0,mid,front,2.89,1.42,'#81162c',40);
 wheel(g,0,mid,front,2.65,1.553,'#ffcc70',40);
 wheel(g,0,mid,front,2.46,1.6,bulb,40);
 for(let i=0;i<5;i++){
   const a=i*Math.PI*.4,x=Math.sin(a)*1.614,y=mid+Math.cos(a)*1.614;
   wheel(g,x,y,front,.729,1.65,copper,16);
   wheel(g,x,y,front,.636,1.704,wine,16);
 }
 wheel(g,0,mid,front,.51,1.67,wine,16);
 wheel(g,0,mid,front,.264,1.72,lit,16);
}
export function marquee(g){
 const {box,plane,quad,color}=g;
 crest(g);
 // A continuous luminous cornice, including the two short wings.
 for(const f of [-1,1]){
   for(const [x,y,z,w] of [[21.86,17.48,10.862,12.15],[35.28,16.775,10.209,15.02]]){
     box(f*x,y,z,w,.349,.193,wine);
     box(f*x,y+.011,z+.085,w,.173,.101,red);
     box(f*x,y+.138,z+.092,w,.053,.103,lit);
   }
   // Vertical fluting, edge lights and contrasting finials.
   for(const x of [26.63,42.21]){
     box(f*x,12.35,10.307,.98,9.03,.73,metal);
     box(f*x,13.75,10.456,.72,8.05,.63,wine);
     for(let j=-1;j<=1;j++)plane(f*(x+j*.231),13.61+j*.323,10.79,.112,7.49,j?red:lit);
     box(f*x,17.808,10.491,.807,.179,.692,lit);
   }
   const side=f*42.979;
   for(const y of [11.81,16.67]){
     box(side,y,-5.79,.17,.146,31.75,y>13?red:copper);
     if(y>13)box(side,y+.136,-5.79,.15,.078,31.78,lit);
   }
   for(let j=0;j<8;j++){
     const z=8.16-j*4.04;
     box(side,10.51,z,.22,11.22,.458,'#394b64');
     box(side+f*.137,12.08,z,.086,7.94,.095,j%2?copper:lit);
   }
   for(const x of [13.16,14.21,24.66,25.68]){
     box(f*x,10.35,9.94,.118,2.09,.128,lit);
   }
   // Framing around the original sign, preserving its lettering and posters.
   for(let k=0;k<3;k++){
     const x=f*(12.46+.285*k),h=3.59-k*.82;
     box(x,8.22,10.594,.23,h,.34,metal);
     plane(x,8.22,10.784,.136,h-.12,k===1?lit:red);
   }
   // Warm accents in the deep blue roof-light panels.
   for(let i=0;i<8;i++){
     const x=f*(27.93+i*1.923);
     quad(x-.79,12.04,10.078,[1.59,0,0],[0,4.2,0],color('#97afbf',.42),color(i%2?'#779bb7':'#6492b3',1));
     plane(x,16.2,10.143,1.54,.121,i%2?lit:'#c9f7ff');
   }
 }
 box(0,10.206,10.431,24.78,.431,.31,metal);
 box(0,10.292,10.604,24.84,.126,.085,red);
 box(0,10.15,10.612,24.86,.067,.081,lit);
 for(let i=0;i<46;i++)plane((i-22.5)*.544,9.979,10.614,.142,.105,bulb);
 // Rear elevation and rooftop perimeter are visible when orbiting the model.
 for(let i=-10;i<=10;i++){
   box(i*4.068,10.14,-21.82,.458,12.73,.528,'#42516b');
   box(i*4.068,13.22,-22.12,.097,5.76,.08,i%2?copper:lit);
 }
 for(const [y,t] of [[11.85,copper],[16.64,red],[16.82,lit]])box(0,y,-22.149,86.16,.122,.154,t);
}
