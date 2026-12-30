import {face} from './architecture.mjs';
// Each tree is a group of asymmetric crowns. Distant perimeter trees use
// fewer segments than the six street trees in front of the cinema.
export function canopy(g,x,y,z,r,k,near=false){
 const n=near?9:6;
 const crown=(a,b,c,w,h,index)=>{
   const noise=i=>Math.sin(6.28318*(i%n)/n*3+index*1.558+k*4.165);
   const pt=(i,rho,v)=>{
     const t=i%n*2*Math.PI/n+.17*index+.29*v;
     const radius=w*rho*(1+.145*noise(i));
     return [a+radius*Math.sin(t),b+h*(v+.083*noise(i)),c+radius*Math.cos(t)];
   };
   const greens=['#427a5b','#436e51','#377562','#427966','#517e58'];
   const t=greens[(Math.abs(k)+index)%greens.length];
   for(let i=0;i<n;i++){
     const lit=.86+.134*Math.cos(2*Math.PI*i/n)+.114*noise(i);
     const top=[a-.11*w,b+.99*h,c-.071*w],bottom=[a,b-.89*h,c];
     const l=pt(i,.86,-.33),m=pt(i+1,.86,-.33),u=pt(i,.911,.328),v=pt(i+1,.911,.328);
     face(g,l,m,bottom,bottom,t,lit*.71,.34);
     face(g,l,m,v,u,t,lit*.68,lit*1.03);
     face(g,u,v,top,top,t,lit,lit*1.28);
   }
 };
 crown(x,y,z,r*.94,r*.97,1);
 const count=near?6:2;
 for(let j=0;j<count;j++){
   const s=6.283*j/count+k*3.6309;
   crown(x+.667*r*Math.cos(s),y+(.61*Math.sin(j*2.43+k)-.09)*r,z+.639*r*Math.sin(s),r*(near?.55:.61),r*.64,2+j);
 }
}
export function forecourt(g){
 for(const s of [-1,1])for(const [k,x] of [8.55,17,26.5].entries()){
   canopy(g,s*x,4.46+.21*Math.sin(k+2*s),17.6,1.249+.061*k,16+k*s,true);
   for(let j=-2;j<=2;j++)canopy(g,s*x+.717*j,1.491,17.594,.531,21+j);
 }
}
