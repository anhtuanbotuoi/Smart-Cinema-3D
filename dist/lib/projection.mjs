import {hallWidth} from './layout.mjs';
// Decode an explicitly selected local file into the screen texture, in this tab only.
export function stamp(t){
 if(!Number.isFinite(t)||t<0)return '--:--';
 const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=Math.floor(t%60);
 return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
export function fitFrame(room,w,h){
 // Coordinates in the projector atlas are wider than the physical screen.
 const ratio=(hallWidth(room)<12?9.87:10.82)/2.68;
 const width=1152*Math.min(1,(w/h)/ratio),height=256*Math.min(1,ratio/(w/h));
 return [(1152-width)*.5,(256-height)*.5,width,height];
}
export function localFilm(file,room,refresh,redraw,fail){
 const canvas=document.createElement('canvas');
 canvas.width=1152;canvas.height=256;
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 ctx.fillStyle='black';ctx.fillRect(0,0,1152,256);
 const video=document.createElement('video');
 video.playsInline=true;video.preload='auto';video.loop=false;
 const url=URL.createObjectURL(file);
 let closed=false;
 const changed=()=>{if(!closed){refresh();redraw();}};
 const repaint=()=>{if(!closed)redraw();};
 const error=()=>{if(!closed)fail('Không đọc được video. Thử một tệp MP4 hoặc WebM mà trình duyệt hỗ trợ.');};
 function play(){
   if(closed)return;
   video.play().catch(e=>{
     if(closed||e.name==='AbortError')return;
     if(e.name==='NotAllowedError'){changed();return;}
     error();
   });
 }
 const result={
  canvas,room,local:true,name:file.name,
  get time(){return video.currentTime;},
  get duration(){return video.duration;},
  get muted(){return video.muted;},
  get paused(){return video.paused;},
  get ended(){return video.ended;},
  start(){
    video.onloadedmetadata=()=>{if(!video.videoWidth)error();else changed();};
    video.onloadeddata=video.onseeked=video.ontimeupdate=repaint;
    video.onpause=video.onplay=video.onended=changed;
    video.onerror=error;
    video.src=url;play();
  },
  pause(){video.pause();},
  toggle(){if(video.ended)video.currentTime=0;if(video.paused)play();else video.pause();},
  mute(){video.muted=!video.muted;changed();},
  seek(t){if(Number.isFinite(t)&&Number.isFinite(video.duration))video.currentTime=Math.max(0,Math.min(video.duration,t));},
  step(){
    if(!closed&&video.readyState>=2&&video.videoWidth&&video.videoHeight){
      ctx.drawImage(video,...fitFrame(room,video.videoWidth,video.videoHeight));
    }
    return false;
  },
  dispose(){
    if(closed)return;
    closed=true;
    video.pause();video.removeAttribute('src');video.load();
    URL.revokeObjectURL(url);
  }
 };
 return result;
}
