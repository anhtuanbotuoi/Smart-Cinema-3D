import {roomLight} from './layout.mjs';
// Original short opening credit. The image occupies a single 1152×256 row of the GLB atlas.
export function opening(film,room){
 const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=256;
 const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 const accent=roomLight(room);
 const glow=g.createRadialGradient(576,126,6,576,126,496);
 glow.addColorStop(0,accent+'55');glow.addColorStop(.56,accent+'1c');glow.addColorStop(1,accent+'00');
 const stars=Array.from({length:540},(_,i)=>{
    const a=i*2.39996;
    return [Math.cos(a)*620,Math.sin(a)*325,((i+1)*.41421356)%1];
 });
 const state={canvas,time:0,room,paused:false,ended:false,step};
 function step(dt){
   if(state.paused||state.ended)return false;
   const t=state.time=Math.min(16,state.time+dt);
   g.globalAlpha=1;g.fillStyle='#030617';g.fillRect(0,0,1152,256);
   g.fillStyle=glow;g.fillRect(0,0,1152,256);
   g.save();g.translate(576,128);g.rotate(Math.sin(.5*t)*.09);
   // Perspective projection of a moving star field. The streak length follows the camera speed.
   const flight=.12*t+1.2/(1+Math.exp(-(t-3.4)*4));
   g.strokeStyle='#f3faff';g.lineCap='round';
   for(const [x,y,start] of stars){
      const z=.12+5*((start-flight%1+1)%1),sx=x/z,sy=y/z;
      if(Math.abs(sx)>610||Math.abs(sy)>185)continue;
      g.globalAlpha=Math.min(1,.99/z)*.82;g.lineWidth=.6+1.2/z;
      const tail=1+(.022+.24*Math.exp(-Math.pow((t-3.35)*2,2)))/z;
      g.beginPath();g.moveTo(sx,sy);g.lineTo(sx*tail,sy*tail);g.stroke();
   }
   g.restore();g.globalAlpha=1;g.textAlign='center';g.textBaseline='middle';
   function label(text,y,size,color,opacity=1,width=997){
     g.globalAlpha=Math.max(0,Math.min(1,opacity));g.fillStyle=color;g.font='700 '+size+'px Inter, sans-serif';
     g.shadowColor='#070716';g.shadowBlur=10;g.fillText(text,576,y,width);g.shadowBlur=0;
   }
   if(t<3){
     const frac=t%1;
     g.strokeStyle=accent;g.lineWidth=5;g.beginPath();g.arc(576,128,85,-Math.PI/2,2*Math.PI*frac-Math.PI/2);g.stroke();
     label(String(3-Math.floor(t)),133,100-10*frac,'white',1-frac*.48);
   }else if(t<7){
     const a=Math.min((t-3)*2,7-t);
     label('SMART CINEMA',115,58+(t-3)*2,'white',a);label('P H Ò N G    0 '+room,184,20,'#e8edf9',a);
   }else{
     const a=Math.min((t-7)*1.3,16.6-t);
     label(film.title,115,65+4*Math.sin(t*.4),'white',a);
     label(film.genre+'    ·    '+film.duration+' phút    ·    '+film.age,188,24,'#e9eaff',a);
   }
   g.globalAlpha=1;
   if(t>=16){state.ended=true;return true;}
   return false;
 }
 step(0);return state;
}
