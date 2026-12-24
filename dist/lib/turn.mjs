// Radians per second. A large frame delay never becomes a sudden half-turn.
export const speeds=[
 {name:'Chậm',yaw:1.44,body:2.48,look:.0011},
 {name:'Vừa',yaw:2.12,body:3.56,look:.0018},
 {name:'Nhanh',yaw:3.16,body:5.18,look:.0026}
];
export const turnKey='smartcinema.turn.v1';
export function preferredTurn(){
 try{const i=Number(localStorage.getItem(turnKey));return speeds[i]?i:0;}catch{return 0;}
}
export const shortest=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
export function smoothTurn(from,to,dt,rate){
 const delta=shortest(to-from),t=Math.min(Math.max(0,dt),.145);
 if(Math.abs(delta)<.0015)return to;
 const amount=Math.min(rate*t,Math.abs(delta)*(1-Math.exp(-rate*3.65*t)));
 return from+Math.sign(delta)*amount;
}

// Use displacement in CSS pixels, independent of event frequency and frame
// rate. Fine drags retain subpixel precision. A zoomed lens needs less gain.
export function lookRate(device,level=0,zoom=1){
 const mouse=[.00245,.00365,.00525],touch=[.0038,.00525,.00695];
 const base=device==='touch'?touch[level]:device==='lock'?mouse[level]*.81:device==='mouse'?mouse[level]:speeds[level].look;
 return base/Math.max(1,Math.sqrt(zoom));
}
export function orbitRate(width,device,zoom){
 const sensitivity=device==='touch'?2.6:4.05;
 return Math.min(.007,Math.max(.003,sensitivity/Math.max(width,1)))/Math.max(1,Math.sqrt(zoom));
}
