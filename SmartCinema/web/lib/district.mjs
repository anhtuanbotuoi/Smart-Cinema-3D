// The local front of each home faces +Z. The building and the camera
// obstacle use the same quarter turn and the same street-side origin.
export const plots=[];
export const block={left:-73.5,right:95.5,back:-52,front:50.6,cut:8};
function row(side,positions,c,s){
 positions.forEach((along,i)=>{
   const id=plots.length;
   const frontage=side==='front';
   const setback=[.42,.06,.85,.18,.63][(id*3+i)%5];
   const x=c?along:(s===1?-63.1:85.1)-s*setback;
   const z=s?along:(c===1?-41.2:39.8)-c*setback;
   const width=[8.28,7.48,8.04,8.54,7.28,7.84,8.62][id%7];
   const depth=[7.24,7.92,6.82,7.44][(3*id)%4];
   const kind=['gable','balcony','hip','terrace','gable','hip','balcony'][(id+i+(s?3:0))%7];
   const sloped=kind==='gable'||kind==='hip';
   const floors=frontage?(sloped?1:2):(sloped?2:((id+i)%3?3:2));
   const eaves=.42+floors*2.92,top=eaves+(sloped?2.3:1.12);
   const radius=width/2+.49;
   const center=-(depth+.44-1.32)/2,len=(depth+.44+1.32)/2;
   const dx=c?radius:len,dz=s?radius:len;
   const obstacle=[x+s*center-dx,x+s*center+dx,z+c*center-dz,z+c*center+dz];
   plots.push({id,side,x,z,c,s,width,depth,kind,floors,eaves,top,obstacle});
 });
}
row('back',Array.from({length:13},(_,i)=>-49.6+i*10.1),1,0);
const sides=[-26.45,-16.18,-5.91,4.36,14.63,24.9];
row('west',sides,0,1);
row('east',sides,0,-1);
// Leave a clear view of the marquee across the pedestrian crossing.
row('front',[-48,-37.2,-26.4,26.4,37.2,48,58.8,69.6],-1,0);
