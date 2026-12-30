// Free look is opt-in. In an embedded view that doesn't offer pointer lock,
// leave the cursor visible and use only motion inside the window.
export function bindMouseLook(scene,experience,wake){
 let waiting=false,bounded=false,lastMotion=-Infinity,previous=null;
 const native=()=>document.pointerLockElement===scene;
 const locked=()=>native()||bounded;
 const canLook=()=>experience.playing&&experience.first&&!experience.dialog&&!document.hidden;
 function display(){
   document.body.classList.toggle('mouseLook',locked());
   if(locked())experience.notify('Rê chuột để nhìn quanh · Esc để thả chuột');
   wake();
 }
 function release(){
   waiting=false;
   if(native())document.exitPointerLock();
   if(bounded){bounded=false;display();}
 }
 function changed(){
   const requested=waiting;
   waiting=bounded=false;
   if(native()&&(!canLook()||!requested)){release();return;}
   display();
 }
 function windowLook(){
   if(!waiting)return;
   waiting=false;
   if(canLook()){bounded=true;display();}
 }
 function toggle(){
   if(locked()||waiting){release();return;}
   if(!canLook())return;
   waiting=true;
   if(!scene.requestPointerLock){windowLook();return;}
   try{
     const result=scene.requestPointerLock();
     result?.catch(windowLook);
   }catch{windowLook();}
 }
 document.addEventListener('pointerlockchange',changed);
 document.addEventListener('pointerlockerror',windowLook);
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
   if((e.code==='KeyL'&&canLook())||(e.key==='Escape'&&locked())){
     e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggle();
   }else if(locked()&&['KeyM','KeyV','KeyE'].includes(e.code))release();
 },true);
 document.addEventListener('mousemove',e=>{
   const x=e.clientX,y=e.clientY;
   const dx=bounded&&previous?x-previous.x:e.movementX;
   const dy=bounded&&previous?y-previous.y:e.movementY;
   previous={x,y};
   if(!locked()||!canLook()||(!dx&&!dy))return;
   // Reject a cursor warp on lock, not deliberate travel across a window.
   if(native()&&(Math.abs(dx)>450||Math.abs(dy)>450))return;
   experience.look(dx,dy,'lock');
   lastMotion=performance.now();
   wake();
 });
 document.addEventListener('click',e=>{
   if(e.target.closest?.('#mouseLookToggle')){e.preventDefault();toggle();}
 });
 document.addEventListener('mouseleave',()=>{previous=null;if(bounded)release();});
 window.addEventListener('blur',()=>{previous=null;release();});
 document.addEventListener('visibilitychange',release);
 return {locked,release,update(now){
   if(locked()&&!canLook())release();
   return locked()&&now-lastMotion<110;
 }};
}
