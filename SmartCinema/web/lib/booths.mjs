// Bounds used by the renderer, walk grid and camera. All dimensions in metres.
// back/front are the physical z bounds. The sign of dir determines which
// side serves customers. A half turn reverses local x and z together.
function fitCounter(p){
 return {...p,x:(p.left+p.right)*.5,z:p.dir>0?p.front:p.back,rearZ:p.dir>0?p.back:p.front};
}
export const pods=[
 fitCounter({key:'kiosk',dir:-1,left:-16.19,right:-9.36,back:4.68,front:7.32,door:-14.69,width:1.56,label:'QUẦY VÉ',glow:'#ffe69d',clad:'#763643',sign:'TICKETS'}),
 fitCounter({key:'food',dir:-1,left:-28.63,right:-19.65,back:3.57,front:6.48,side:true,door:5.16,width:1.54,label:'BẮP NƯỚC',glow:'#ffe195',clad:'#933b31',sign:'POPCORN'}),
 {key:'desk',left:7.48,right:17.12,back:4.27,front:9.08,door:11.15,width:2.14,label:'ĐIỀU HÀNH',glow:'#88f8de',clad:'#25455a',sign:'CONTROL'}
];
export const podWalls=[];
for(const p of pods){
 const {left:l,right:r,back:b,front:f,door:d,width:w,side}=p;
 const wall=(x,x2,z,z2)=>podWalls.push([x-.107,x2+.107,z-.107,z2+.107]);
 wall(l,l,b,f);
 const edge=side?f:(p.z??f);
 wall(l,r,edge,edge);
 if(side){
    wall(r,r,b,d-w/2);wall(r,r,d+w/2,f);wall(l,r,b,b);
 }else{
    const rear=p.rearZ??b;
    wall(r,r,b,f);wall(l,d-w/2,rear,rear);wall(d+w/2,r,rear,rear);
 }
}
export function blockedByPod(x,z,staff){
 if(x< -29.12||x>17.59||z<3.14||z>9.49)return false;
 // Closed staff doors sit just outside the wall. Keep guests clear of both leaves.
 if(!staff&&pods.some(p=>p.key!=='desk'&&x>p.left-.36&&x<p.right+.36&&z>p.back-.36&&z<p.front+.36))return true;
 return podWalls.some(([l,r,b,f])=>x>l-.264&&x<r+.264&&z>b-.264&&z<f+.264);
}
export function aperture(p,w){
 if(!w||w.upper||w.outside||w.inside||!w.admin&&p.key!=='desk')return 0;
 const span=Math.abs((p.side?w.z:w.x)-p.door),gap=Math.abs((p.side?w.x:w.z)-(p.side?p.right:(p.rearZ??p.back)));
 return Math.min(1,Math.max(0,(1.85-gap)*1.25),Math.max(0,(p.width/2+.96-span)*1.68));
}


// Routing can address a specific floor. Interaction keys stay stable so all
// stations share the existing sales, stock and dialogue workflows.
export const baseKey=key=>typeof key==='string'?key.replace(/^(kiosk|food)[123]$/,'$1'):key;
export const isCounter=key=>key==='food'||key==='kiosk';
export const postFor=(key,level)=>isCounter(key)&&level>1?key+level:key;
// Both upstairs storefronts face the glass. Staff enter from the east side.
export const upperPods=[
 {key:'kiosk',left:-16.46,right:-8.74,dir:1,back:.74,front:4.8,door:3.12,label:'QUẦY VÉ',sign:'TICKETS',glow:'#86faeb'},
 {key:'food',left:-28.64,right:-19.36,dir:1,back:.74,front:4.8,door:3.12,label:'BẮP NƯỚC',sign:'POPCORN',glow:'#ffce7c'}
].map(p=>fitCounter({...p,side:true,width:1.62}));
export const ticketFront=level=>(level>1?upperPods:pods)[0];
// Local x coordinates of the two self-service machines. Window 03 is staffed.
export const terminalOffsets=p=>p.side?[-1,1].map(k=>k*((p.right-p.left)/2-1.04)):[-2.225,-.175];
export const foodFront=level=>(level>1?upperPods:pods)[1];
export function orderSpot(p,staff=false){
 const food=p.key==='food',dist=staff?(food?-1.45:-1.34):1.42;
 const facing=staff?-p.dir:p.dir;
 const offset=food?-1.19:p.side?0:1.88;
 return {x:p.x+offset*p.dir,z:p.z+dist*p.dir,dir:facing>0?0:Math.PI};
}
export const upperDestinations=[2,3].flatMap(level=>upperPods.map(p=>({
 key:postFor(p.key,level),label:(p.key==='food'?'Bắp nước':'Quầy vé')+' · Tầng '+level,
 level,...orderSpot(p),px:p.x,py:4.15,pz:p.z+.27*p.dir
})));
export function atCounter(q,x,z){
 if(x<q.left||x>q.right)return false;
 const v=(z-q.z)*q.dir;
 return v>q.back-q.front&&v<2.46;
}
export function upperStation(x,z){
 return upperPods.find(q=>atCounter(q,x,z))?.key;
}
export const upperWalls=upperPods.flatMap(({left:l,right:r,back:b,front:f,door:d,width:w,dir})=>[
 [l-.12,r+.12,b-(dir<0?.32:.14),b+(dir<0?.59:.14)],
 [l-.12,r+.12,f-(dir>0?.59:.14),f+(dir>0?.32:.14)],
 [l-.12,l+.12,b,f],[r-.12,r+.12,b,d-w/2],[r-.12,r+.12,d+w/2,f]
]);
// The upper floors have benches by the glass except along the two customer queues.
export function windowBench(x,z){
 return z>7.452&&Math.abs(x)>8.25&&(x<upperPods[1].left+.2||x>upperPods[0].right+.4);
}
export function upperBlocked(x,z,staff){
 if(z<.1||x< -29.1||x> -8.3)return false;
 if(!staff)return upperPods.some(p=>x>p.left-.4&&x<p.right+.4&&z>p.back-(p.dir<0?.6:.4)&&z<p.front+(p.dir>0?.6:.4));
 return upperWalls.some(([l,r,b,f])=>x>l-.26&&x<r+.26&&z>b-.26&&z<f+.26);
}
export function upperAperture(q,p){
 if(!p?.upper||!p.admin||p.inside)return 0;
 return Math.max(0,Math.min(1,(1.96-Math.abs(p.x-q.right))*1.28,(1.85-Math.abs(p.z-q.door))*1.54));
}

