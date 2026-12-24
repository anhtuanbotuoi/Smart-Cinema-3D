// Metres. The front entrance and service counters stay at their original
// coordinates. Only the bank of auditoria and rear facade move back.
export const GAP=8, DOOR=-GAP, LIMIT=DOOR+.9, QUEUE=DOOR+2.14;
export const levels=[1,2,3];
// Left to right. Keep existing tickets on their original floor. Each column
// reuses a structural shell in the GLB, never another room's inventory.
export const decks=[[10,4,1,3,11,2],[6,8,9,12,5,7],[13,14,15,16,17,18]];
export const slotsX=[-36.6,-24.1,-12.05,12.05,24.1,36.6];
export const templates=[6,4,1,3,5,7];
const plan=[];
decks.forEach((ids,i)=>ids.forEach((id,k)=>plan[id]={level:i+1,column:k,x:slotsX[k],shell:templates[k]}));
export const roomFloor=id=>plan[id]?.level||1;
export const roomX=id=>plan[id]?.x??0;
export const templateRoom=id=>plan[id]?.shell??0;
export const hallWidth=id=>Math.abs(roomX(id))===12.05?11.55:12.5;
export const roomAt=(x,level=1)=>{
 if(Math.abs(x)<6.24||Math.abs(x)>42.89)return 0;
 const index=x< -30.35?0:x>30.35?5:x< -17.825?1:x>17.825?4:x<0?2:3;
 return decks[level-1]?.[index]||0;
};
export const stations=[
 {key:'lift',label:'Thang máy',x:5.59,z:6.24,px:5.59,pz:7.62,py:3.05,width:3.12},
 {key:'escalator',label:'Thang cuốn',x:3.04,z:6.2,px:3.04,pz:7.55,py:2.9,width:1.92},
 {key:'stairs',label:'Thang bộ',x:-3.99,z:6.18,px:-3.99,pz:7.49,py:2.96,width:3.16}
];
export const isStation=k=>stations.some(n=>n.key===k);
export const stationWalls=stations.map(({x,width})=>[x-width*.5-.018,x+width*.5+.018,7.23,9.33]);
export const blocksStation=(x,z)=>z>7.04&&stationWalls.some(([a,b])=>x>a-.31&&x<b+.31);
export function stationAt(p){
 let found,near=1.55;
 for(const n of stations){
   const d=Math.hypot(n.x-p.x,n.z-p.z);
   if(d<near){found=n;near=d;}
 }
 return found;
}
export function widen(g,from,center,scale){
 const b=g.batch;
 for(let i=from*3;i<b.vCount*3;i+=3)b.positions[i]=center+(b.positions[i]-center)*scale;
}
export function moveBank(b,start){
 for(let i=start*3+2;i<b.vCount*3;i+=3)b.positions[i]+=DOOR;
}

export const vipRoom=id=>hallWidth(id)<12;
export const category=id=>vipRoom(id)?'VIP':'Thường';
const neon=['#b598ff','#ff9570','#7fdbff','#62edc8','#ff98c2','#60efff','#f7cb72','#ff99a9','#95f7bc','#67c8ff','#ffc796','#ce89ff','#ffb28b','#b598ff','#61e3ff','#f7afca','#8bffd9','#ffdc83'];
export const roomLight=id=>vipRoom(id)?'#ffce6a':neon[id-1];
