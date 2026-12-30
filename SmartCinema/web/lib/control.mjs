import {DOOR,LIMIT,levels,stations,isStation} from './layout.mjs';
import {travelTime} from './transit.mjs';
import {positionAt,counters,personAt} from './cast.mjs';
import {Admission,ShowClock,windowLabel} from './admission.mjs';
import {baseKey,isCounter,upperStation,postFor,foodFront,ticketFront,atCounter,orderSpot} from './booths.mjs';
import {Walker,nodes,destination,localStop,roomAt,pointOnFloor,allowed,center,DECK,floorAt} from './walking.mjs';
import {turnKey,speeds,smoothTurn,shortest,lookRate} from './turn.mjs';
import {routeHint,groundHit,outdoorMap} from './wayfinding.mjs';
import {outsideAt,outdoorStops,carStop,bayBy,atParking,atCar,streetTour,roadDistance} from './grounds.mjs';
import {routeTo,roomFloor} from './walking.mjs';
import {titleRoom,rooms,isVIP,rowPitch,seatPosition} from './cinema.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const keyMap={KeyA:[-1,0],KeyW:[0,-1],KeyS:[0,1],KeyD:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0]};
const directions={a:'KeyA',w:'KeyW',s:'KeyS',d:'KeyD',e:'KeyE',m:'KeyM'};
const keyOf=e=>keyMap[e.code]?e.code:directions[e.key?.toLowerCase()]||e.code;
const iconFor=k=>k==='stairs'?'stairs':k==='escalator'?'escalator':k==='lift'?'lift':k==='kiosk'?'ticket':k==='desk'?'admin':k==='gate'?'scan':k==='food'?'cup':k==='street'||k==='lobby'?'pin':k==='chair'||k==='rest'?'seats':'screen';
const action=(cmd,txt,cls='soft',aria='')=>`<button type="button" class="${cls}" data-act="drive" data-key="${cmd}" ${aria?'aria-label="'+aria+'" title="'+aria+'"':''}>${txt}</button>`;
export const looks=[
 {name:'Xanh ngọc',tint:'#18e5be',id:100},
 {name:'Xanh dương',tint:'#5c9fff',id:105},
 {name:'Vàng cam',tint:'#ffaf3b',id:107},
 {name:'Tím',tint:'#c79dff',id:109}
];
const avatar=admin=>admin?'Quản trị rạp':'Người xem';
const clip=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function mapDrawing(){
 const halls=rooms.map(({id,rows,cols})=>{
   const c=center(id),w=cols===10?11.95:11.29;
   const banks=Array.from({length:rows},(_,i)=>{
     const z=seatPosition(id,String.fromCharCode(65+i)+'1').z;
     return [-1,1].map(dir=>`<rect x="${c+(dir<0?-cols/2-.94:.94)}" y="${z-.39}" width="${cols/2}" height="${rowPitch*.58}" rx=".16" fill="${isVIP(id,i)?'#dfae5a':'#ae526a'}"/>`).join('');
   }).join('');
   return `<g class="deck${roomFloor(id)}"><rect x="${c-w/2}" y="${DOOR-12.81}" width="${w}" height="12.91" rx=".37" fill="#343d53"/>
      <rect x="${c-w/2+.5}" y="${DOOR-12.1}" width="${w-1}" height=".5" fill="#959fb8" rx=".16"/>
      ${banks}<rect x="${c-1.57}" y="${DOOR-.16}" width="3.14" height=".39" fill="#99f4fe"/></g>`;
 }).join('');
 return `<svg class="miniPlan" viewBox="-44 -21.3 88 42.8" aria-hidden="true">
 <rect x="-43.8" y="-21.25" width="87.6" height="30.9" fill="#273042" rx=".6"/>
 ${halls}<path d="M-43 4H43" stroke="#414c63" stroke-width=".3"/>
 ${[1,2,3].flatMap(level=>[foodFront(level),ticketFront(level)].map(q=>{
   return `<g class="deck${level}"><rect x="${q.left}" y="${q.back}" width="${q.right-q.left}" height="${q.front-q.back}" fill="#634639" rx=".35"/>
   <path d="M${q.left} ${q.z}H${q.right}" stroke="${q.key==='kiosk'?'#ff6777':'#ffc679'}" stroke-width=".83"/>
   <circle cx="${orderSpot(q).x}" cy="${orderSpot(q).z}" r=".63" fill="#ffeed2"/></g>`;
 })).join('')}
 <g class="deck1"><path d="M-2.6 2.4V3.4M0 2.4V3.4M2.6 2.4V3.4" stroke="#929db3" stroke-width=".82"/>
 <path d="M8.2 7.38H16" stroke="#a5795c" stroke-width="1.6"/>
 <rect x="-43.8" y="10" width="87.6" height="11.2" rx=".6" fill="#353645"/><rect x="-2.4" y="9.6" width="4.8" height="11.5" fill="#834053"/>
 </g>
 <rect x="-6" y="-16.1" width="12" height="8.3" fill="#314b63"/><path d="M-5.9 -15.94H5.9" stroke="#9bedff" stroke-width=".41"/>
 <path d="M-5.55 8.4H-2.42M2.08 8.4H4M4.06 8.4H7.15" stroke="#80d6d7" stroke-width="1.4"/>
 <polyline class="navLine" stroke="#71efcf" stroke-width=".34" stroke-linecap="round" stroke-dasharray=".57 .78" fill="none"/>
 </svg>`;
}
const nodeButtons=nodes.map(n=>n.key==='street'?action('go-lobby',icon('pin')+'<span>Lối vào</span>','worldPin','Tới cửa chính'):action('go-'+n.key,icon(iconFor(n.key))+'<span>'+n.label+'</span>','worldPin','Tới '+n.label)).join('');
export class Pilot{
 constructor({admin,employee,start,send,notify,redraw,active,profile,clock=new ShowClock()}){
   this.admission=new Admission(clock);
   this.walker=new Walker(admin||employee,start);this.admin=admin;this.employee=employee;this.guide=true;this.chatOn=true;
   if(this.walker.outside)this.walker.mode='follow';
   if(employee&&counters[baseKey(start)]){
     const seller=positionAt(baseKey(start),true,this.walker.level);
     Object.assign(this.walker,seller,{gaze:seller.dir,heading:seller.dir});
   }
   this.send=send;
   this.notify=notify;this.redraw=redraw;this.active=active;this.profile=profile;
   this.keys=new Set();this.joy=[0,0];this.code='';this.order=null;this.selectedSeat='';
   this.name='';this.last='';this.targetKey='';this.hud=null;
   this.walker.style=looks[this.profile];
   this.releaseKey=e=>{if(this.keys.delete(keyOf(e))){this.redraw();}};
   this.clear=()=>this.release();
   window.addEventListener('blur',this.clear);
   document.addEventListener('visibilitychange',this.clear);
   document.addEventListener('keyup',this.releaseKey);
 }
 destroy(){
   this.release();
   window.removeEventListener('blur',this.clear);
   document.removeEventListener('visibilitychange',this.clear);
   document.removeEventListener('keyup',this.releaseKey);
   this.hud=null;
 }
 release(){
   this.keys.clear();this.joy=[0,0];this.pointer=null;
   if(this.handle)this.handle.style.transform='';
 }
 sync(order,name='',seat=''){
   const o=this.admin||this.employee||order?.canceled?null:order;
   if(this.admission.line&&this.code!==o?.code)this.admission.cancel();
   this.order=o||null;this.name=name;this.code=o?.code||'';
   const q=o?.seats.includes(seat)?seat:o?.seats.includes(this.selectedSeat)?this.selectedSeat:o?.seats[0];
   this.selectedSeat=q||'';
   this.walker.setTicket(o?.snapshot.room,q,!!o?.checked);
   this.last='';
 }
 get moving(){return !!(this.extending||this.busy||this.follow!=null||this.admission.crossing||this.admission.line&&!this.admission.ready||this.keys.size||this.pointer!=null||this.walker.moving);}
 get body(){return this.walker.body;}
 get goal(){
   const p=this.walker,o=this.order;
   if(p.outside)return 'lobby';
   if(p.inside)return p.target?'chair':'';
   if(o?.checked)return roomFloor(o.snapshot.room)===p.level?'hall'+o.snapshot.room:'lift';
   if(p.upper)return o||this.admin?'lift':'kiosk';
   return this.employee?'kiosk':this.admin?'desk':o?'gate':'kiosk';
 }
 get home(){return this.walker.target||localStop(this.goal,this.walker.level);}
 render(hud){
    this.hud=hud;this.release();this.last='';
    const a=this.admin,e=this.employee;
    hud.style.setProperty('--uniform',a||e?'#ff515d':looks[this.profile].tint);
    hud.innerHTML=`<div class="playerHeader">
       ${action('avatar',icon(e?'staff':a?'admin':'viewer')+'<span>'+(e?'Nhân viên':avatar(a))+'<small id="where"></small></span><i></i>','profileSwitch','Đổi nhân vật')}
       <div class="navTools">
       ${e?action('shift',icon('staff')+'<span>Sổ ca</span>','soft','Sổ ca') : action(a?'manage':'orders',icon(a?'admin':'ticket')+'<span>'+(a?'Quản lý':'Vé của tôi')+'</span>','soft',a?'Quản lý rạp':'Vé của tôi')}
       ${action('map',icon('map')+'<span>Bản đồ</span>','soft','Bản đồ rạp')}
       ${action('exit',icon('x'),'soft leave','Thoát điều khiển')}</div>
     </div>
     <div class="liftRide" hidden></div><div id="views" aria-label="Góc nhìn nhân vật">${[['follow','Theo vai'],['first','Tầm mắt'],['near','Gần'],['wide','Rộng'],['all','Toàn cảnh']].map(([k,t])=>action('view-'+k,t,'lens',t)).join('')}</div>
     <div id="ambientChat" hidden>${[0,1].map(()=>'<div class="remark" hidden><div><b></b><small></small><em></em></div><span></span></div>').join('')}</div>
     <div id="ambientTools"><button type="button" id="ambientToggle" aria-label="Khách trò chuyện" data-act="drive" data-key="ambient" aria-pressed="true" title="Hiện hoặc ẩn lời thoại của khách (H)">${icon('chat')}<span>Khách trò chuyện</span></button>
     <button type="button" id="readGuests" data-act="reviews" aria-label="Đọc hội thoại" title="Đọc lại hội thoại của khách"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H3zM21 4h-6a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h6z"/></svg><span>Đọc lại</span></button></div>
     <button type="button" id="turnSpeed"  data-act="drive" data-key="turnSpeed" title="Đổi độ nhạy khi xoay chuột (R)">${icon('rotateIcon')}<span></span></button>
     <button type="button" id="navGuide" data-act="drive" data-key="guide" title="Bật hoặc tắt mũi tên chỉ đường (G)"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1 18 18 10 14 2 18Z" fill="currentColor" stroke="none"/></svg><span></span></button>
     <div id="tripStrip"></div><button id="showClock" type="button" data-act="drive" data-key="clock" title="Chọn đồng hồ mô phỏng hoặc thời gian thực"></button><i id="reticle" hidden></i>
     <div id="worldPins">${nodeButtons}${action('go-chair',icon('seats')+'<span></span>','worldPin focusSeat','Tới ghế đã đặt')}</div>
     <div id="avatarTip">Bạn</div><div id="pointRing" hidden></div>
     <div id="gamePad"><div id="joystick" role="group" aria-label="Cần di chuyển nhân vật"><i></i><b></b></div>
       <div class="moveGuide"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Di chuyển<br><kbd>Shift</kbd> Chạy<button type="button" id="mouseLookToggle" title="Nhìn quanh bằng cách rê chuột. Nhấn Esc để thả chuột."><kbd>L</kbd> Nhìn tự do</button></div>
     </div>
     <div class="useBar"><div id="interactText" role="status"></div><div class="line" id="interactButtons"></div></div>
     <div class="navigator">
       <div><span>${icon('map')}Bản đồ</span><kbd>M</kbd></div>
       <div class="outsideBoard">${outdoorMap()}${action('go-lobby',icon('pin'),'outerPin entrancePin','Dẫn đường đến cửa chính')}${action('go-parking','P','outerPin parkPin','Dẫn đường đến bãi đỗ xe')}<i class="streetSpot"></i></div>
       <div class="mapBoard">${mapDrawing()}
       ${nodes.map(n=>action('go-'+n.key,n.room?String(n.room).padStart(2,'0'):icon(iconFor(n.key)),'mapPin pin-'+n.key,'Dẫn đường đến '+n.label)).join('')}<i aria-hidden="true" class="playerSpot"></i></div>
     </div>`;
    this.bubbles=hud.querySelector('#ambientChat');this.navGuide=hud.querySelector('#navGuide');this.navArrow=this.navGuide.querySelector('svg');this.navName=this.navGuide.querySelector('span');
    this.streetSpot=hud.querySelector('.streetSpot');this.streetLine=hud.querySelector('.streetLine');
    this.pad=hud.querySelector('#joystick');this.handle=this.pad.querySelector('b');
    this.markers=[...hud.querySelectorAll('.worldPin')];this.dot=hud.querySelector('.playerSpot');this.line=hud.querySelector('.navLine');
    this.label=hud.querySelector('#avatarTip');this.destPin=hud.querySelector('#pointRing');this.message=hud.querySelector('#interactText');
    this.controls=hud.querySelector('#interactButtons');
    this.bindPad();this.updatePrompts();this.updateView();
 }
 bindPad(){
   const pad=this.pad;
   const move=e=>{
     if(this.pointer!==e.pointerId)return;
     e.preventDefault();
     const r=pad.getBoundingClientRect(),radius=r.width*.37,dx=e.clientX-(r.left+r.width/2),dz=e.clientY-(r.top+r.height/2);
     const s=Math.max(radius,Math.hypot(dx,dz));
     this.joy=[dx/s,dz/s];this.handle.style.transform='translate('+(dx*radius/s)+'px,'+(dz*radius/s)+'px)';
     this.redraw();
   };
   pad.addEventListener('pointerdown',e=>{
      if(this.pointer!=null||!this.active()||this.busy||this.admission.line||this.admission.crossing)return;
      this.pointer=e.pointerId;pad.setPointerCapture(e.pointerId);this.afterLift='';this.afterDoor='';this.pending='';this.talkAt='';this.walker.stop();move(e);
   });
   pad.addEventListener('pointermove',move);
   for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>{
     if(e.pointerId!==this.pointer)return;
     this.pointer=null;this.joy=[0,0];this.handle.style.transform='';this.redraw();
   });
 }
 key(e){
   if(!this.active()||this.busy||e.ctrlKey||e.metaKey||e.altKey)return;
   const k=keyOf(e);
   if(keyMap[k]||k==='ShiftLeft'||k==='ShiftRight'){
      e.preventDefault();
      if(!e.repeat){
        this.keys.add(k);
        if(keyMap[k]){
          this.walker.stop();this.afterLift='';this.afterDoor='';this.pending='';this.talkAt='';
          if(this.walker.seated)this.walker.stand();
          // A short key tap should move even between two slow software frames.
          else if(!this.walker.sequence&&!this.admission.line&&!this.admission.crossing){
            const p=this.walker;
            p.update(.047,...this.adjust(...this.vector()),e.shiftKey);
          }
        }
        this.redraw();
      }
      return;
   }
   if(e.repeat)return;
   if(k==='KeyH'){e.preventDefault();this.command('ambient');return;}
   if(k==='KeyR'||k==='KeyG'){e.preventDefault();this.command(k==='KeyR'?'turnSpeed':'guide');return;}
   if(k==='KeyV'){e.preventDefault();this.command('view-'+({near:'wide',wide:'all',all:'follow',follow:'first',first:'near'}[this.walker.mode]));return;}
   if(k==='KeyE'||k==='KeyM'||k==='Escape'||k==='Equal'||k==='Minus'){
      e.preventDefault();
      try{
        if(k==='KeyE')this.command('use');
        else if(k==='KeyM')this.command('map');
        else if(k==='Escape')this.command(this.walker.path.length?'stop':'exit');
        else this.zoom(k==='Equal'?1.16:.86);
      }catch(err){this.notify(err.message);}
   }
 }
 updateView(){
   if(this.hud){
     this.hud.classList.toggle('upstairs',this.walker.level>1);
     this.hud.dataset.deck=this.walker.level;
     this.hud.querySelectorAll('.mapPin').forEach(b=>{
       const n=destination(b.dataset.key.slice(3));if(!n)return;
       b.hidden=n.room?n.level!==this.walker.level:this.walker.level>1&&!isStation(n.key)&&!isCounter(n.key);
       if(n.room){b.style.left=((n.x+44)*100/88)+'%';b.classList.toggle('vipPin',isVIP(n.room,0));}
     });
     this.hud.querySelector('#ambientToggle').setAttribute('aria-pressed',String(this.chatOn));
     this.hud.classList.toggle('firstPerson',this.immersive);
     this.hud.classList.toggle('shoulder',this.behind);
     this.hud.querySelector('#turnSpeed span').textContent='Xoay '+speeds[this.walker.turnLevel].name.toLowerCase();
     this.hud.querySelector('#reticle').hidden=!this.first;
   }
   this.hud?.querySelectorAll('.lens').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.key==='view-'+this.walker.mode)));
 }
 zoom(f){
   if(this.riding)return;
   const p=this.walker;
   if(p.mode==='all'){if(f<=1)return;p.mode='wide';p.zoom=.65;this.updateView();}
   p.zoom=clamp(p.zoom*f,.51,1.85);this.redraw();
 }
 align(key){
   const p=this.walker;
   if(!counters[key])return;
   const target=positionAt(key,this.employee,p.level);
   p.stop();p.x=target.x;p.y=target.y;p.z=target.z;p.freeLook=false;p.gaze=p.heading=p.dir=target.dir;this.follow=null;
 }
 get first(){return this.walker.mode==='first';}
 get behind(){return this.walker.mode==='follow';}
 get immersive(){return this.first||this.behind;}
 vector(){
   let [x,z]=this.joy;
   for(const k of this.keys)if(keyMap[k]){x+=keyMap[k][0];z+=keyMap[k][1];}
   return [x,z];
 }
 adjust(x,z){
   if(Math.hypot(x,z)<=.05)return [0,0];
   // Manual input cancels any turn left over from route guidance.
   // Only camera drags change the reference direction while walking.
   this.follow=null;
   this.walker.holdView();
   const a=this.walker.viewAngle;
   const c=Math.cos(a),s=Math.sin(a);
   return [x*c-z*s,z*c+x*s];
 }
 look(dx,dy,device){
   if(this.busy||this.admission.crossing)return;
   const p=this.walker,rate=lookRate(device,p.turnLevel,p.zoom);
   // Mouse motion is already continuous. Apply it once and reserve the
   // time-based easing for autonomous turns on a guided walk.
   if(p.mode==='all'){
     p.mapAngle+=dx*rate;
     p.tilt=clamp(p.tilt+dy*rate*.66,-.275,.405);
   }else{
     p.holdView();
     this.follow=null;
     this.routeLook=p.to||null;
     p.gaze+=dx*rate;
     const low=this.first?-1.12:this.behind?-.31:-.22;
     const high=this.first?1.08:this.behind?.55:1.24;
     p.tilt=clamp(p.tilt+dy*rate*.72,low,high);
   }
   this.redraw();
 }
 track(dt){
   const p=this.walker,a=this.follow;
   if(a==null)return;
   p.gaze=smoothTurn(p.gaze,a,dt,speeds[p.turnLevel].yaw);
   if(!p.path.length&&!p.sequence&&!p.seated)p.turn(a,dt);
   if(Math.abs(shortest(a-p.gaze))<.002){
      p.gaze=a;this.follow=null;
   }
 }
 get busy(){return !!this.transit;}
 get riding(){return isStation(this.transit?.kind);}
 get doorOpen(){return this.transit?.kind==='front'?this.transit.open:0;}
 requestedFloor(k){
   const p=this.walker,goal=this.afterLift;
   const next=goal?destination(goal)?.level||1:this.order?.checked?roomFloor(this.order.snapshot.room):0;
   const wanted=next&&next!==p.level?next:p.level===1?2:1;
   return k==='lift'?wanted:p.level+Math.sign(wanted-p.level);
 }
 beginPassage(kind,target=this.requestedFloor(kind)){
   const p=this.walker;
   if(this.busy||p.seated||p.sequence||p.inside)return;
   const transport=isStation(kind);
   if(transport?p.current!==kind:!p.atDoor)return;
   this.release();p.stop();this.follow=null;this.routeLook=null;
   if(transport&&(!levels.includes(target)||target===p.level||kind!=='lift'&&Math.abs(target-p.level)>1))return;
   this.transit={kind,t:0,x:p.x,z:p.z,into:p.outside,from:p.level,to:target,up:target>p.level,open:0};
   if(transport){
     this.arm=this.behind?0:null;this.extending=false;
     if(this.hud){
       const cover=this.hud.querySelector('.liftRide');
       cover.innerHTML=icon(iconFor(kind))+'<strong>'+destination(kind).label+'</strong><span>'+('Tầng '+p.level+' → Tầng '+target)+'</span>'+action('skipRide','Bỏ qua','soft');
       cover.hidden=false;this.hud.classList.add('riding');
     }
   }
   this.updatePrompts();this.redraw();
 }
 stepPassage(dt){
   const p=this.walker,s=this.transit;
   const smooth=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};
   s.t+=dt;p.time+=dt;
   if(this.riding){
     if(s.t<travelTime(s))return;
     p.changeFloor(s.kind,s.to);
     if(this.hud){
        this.hud.querySelector('.liftRide').hidden=true;
        this.hud.classList.remove('riding');
     }
     this.transit=null;this.crowd=[];this.updateView();
     const next=this.afterLift;this.afterLift='';
     if(next){
       const target=destination(next)?.level||1;
       if(target===p.level)this.command('go-'+next);
       else this.afterLift=next;
     }
   }else{
     const px=p.x,pz=p.z;
     s.open=smooth(s.t/.52)*smooth((2.36-s.t)/.47);
     const u=smooth((s.t-.41)/1.53);
     p.x=s.x*(1-smooth(s.t/.67));p.z=s.z+((s.into?6.55:12.55)-s.z)*u;
     p.y=floorAt(p.x,p.z);this.follow=p.heading=s.into?0:Math.PI;this.track(dt);
     const d=Math.hypot(p.x-px,p.z-pz);
     p.walk=clamp(d/(dt*2.5||1),0,1);p.step+=d*4.52;
     if(s.t<2.36)return;
     this.transit=null;
     const next=this.afterDoor;this.afterDoor='';
     if(next)this.command('go-'+next);
   }
   this.last='';this.updatePrompts();this.redraw();
 }
 joystickStep(dt){
   const p=this.walker,a=this.admission,nav=!!p.to||!!p.sequence;
   if(a.step(dt,p,this.order)){
     if(!a.ready||a.crossing){this.follow=p.dir;if(this.first)p.tilt=a.line?.08:.04;}
     else if(!p.freeLook)this.follow=0;
     this.track(dt);
     this.updatePrompts();return;
   }
   if(this.busy){this.stepPassage(dt);this.updatePrompts();return;}
   let [x,z]=this.adjust(...this.vector());
   if(p.seated&&Math.hypot(x,z)>.1)p.stand();
   const free=Math.hypot(x,z)>.05||p.to==='point';
   if(free)this.follow=null;
   p.update(dt,x,z,this.keys.has('ShiftLeft')||this.keys.has('ShiftRight'));
   if(nav&&!free){
     if(this.routeLook&&(p.to||p.arrived)===this.routeLook){this.follow=null;p.holdView();}
     else this.follow=p.sequence||p.seated?p.dir:p.heading;
   }
   if(!p.to)this.routeLook=null;
   if(!p.to&&!p.arrived)this.pending='';
   if(p.blocked==='obstacle'){this.notify('Lối đi bị chắn. Chọn điểm đến khác.');p.blocked='';}
   if(p.arrived){
      const k=p.arrived;
      if(k==='chair'&&p.current==='chair')p.heading=p.target.seat.slice(1)>roomsHalf(p.target.room)?Math.PI/2:-Math.PI/2;
      if(k==='exitDoor')p.heading=Math.PI;
      if(k==='parking')p.heading=.93;
      if(k==='car')p.heading=p.x<55?-Math.PI/2:Math.PI/2;
      if(k==='rear')p.heading=Math.PI;
      if(k==='west'||k==='east')p.heading=k==='west'?Math.PI/2:-Math.PI/2;
      if(counters[k])p.heading=positionAt(k,this.employee,p.level).dir;
      if(k!=='point')this.follow=p.heading;
      p.arrived='';
      if((this.pending===k||this.talkAt===k)&&counters[k]){this.pending='';this.talkAt='';this.send('talk');}
   }
   this.track(dt);this.updatePrompts();
 }
 get location(){
   const p=this.walker,k=p.current;
   if(p.outside){
     if(atParking(p)||p.x>46&&p.x<66&&p.z> -13.3&&p.z<21)return 'Bãi đỗ xe';
     if(Math.abs(roadDistance(p.x,p.z))<3.8)return 'Vạch qua đường';
     if(p.z<DOOR-13.5)return 'Sau rạp';
     if(Math.abs(p.x)>43.4)return 'Vỉa hè';
     return p.z>30.7?'Đối diện rạp':'Sân trước';
   }
   if(p.inside)return 'Tầng '+p.level+' · '+titleRoom(p.inside);
   if(p.upper)return 'Tầng '+p.level+' · '+(destination(k)?.label||'Sảnh kính');
   if(Math.abs(p.x)>30.35&&p.z>2&&p.z<9.45)return 'Sảnh mở rộng';
   if(p.z<LIMIT)return 'Sảnh kính · Tầng 1';
   return destination(k)?.label||'Sảnh chính';
 }
 // Never apply a purchase or a check-in just from navigating to the marker.
 get prompt(){
   const p=this.walker,o=this.order,k=p.current;
   if(this.busy)return ['','',this.riding?'Đang đi '+destination(this.transit.kind).label.toLowerCase()+'…':this.transit.into?'Đang vào sảnh chính…':'Đang ra sân…'];
   if(p.sequence)return ['','',p.sequence.lounge?'Khu chờ':p.sequence.back?'Đang trở lại lối đi…':'Đang vào ghế '+this.selectedSeat+'…'];
   if(p.to){
     const name=p.to==='tour'?'điểm tiếp theo quanh rạp':p.to==='car'?'ô '+(this.pass?.id||'đỗ xe'):p.to==='exitDoor'?'cửa ra':p.to==='toSofa'?'ghế nghỉ':p.to==='point'?'điểm đã chọn':p.to==='chair'?p.target.label:destination(p.to).label;
     return ['stop','Dừng lại','Đang đến '+name];
   }
   if(p.resting)return ['stand','Đứng lên','Đang nghỉ ở khu chờ','arcade','Trò chơi'];
   if(k==='arcade')return ['arcade',this.admin?'Quản lý máy':'Chọn trò chơi','Tầng '+p.level+' · Gắp gấu & máy đấm','map','Bản đồ'];
   if(isStation(k)){
     const target=this.requestedFloor(k),label=n=>(n>p.level?'Lên tầng ':'Xuống tầng ')+n;
     const ride=k==='stairs'?'climb':k==='lift'?'ride':'rideEsc';
     const other=levels.find(n=>n!==p.level&&n!==target&&(k==='lift'||Math.abs(n-p.level)===1));
     const note=destination(k).label+' · '+(destination(this.afterLift)?.label||'Tầng '+p.level);
     if(!this.afterLift&&o?.checked&&roomFloor(o.snapshot.room)===p.level&&!other)
       return ['go-chair','Tới cửa phòng','Tầng '+p.level+' · '+titleRoom(o.snapshot.room),ride,label(target)];
     return [ride,label(target),note,...(other?['floor-'+other,label(other)]:['go-lift','Thang máy'])];
   }
   if(p.upper&&!p.inside&&!isCounter(k)&&!k.startsWith('hall')&&!this.admission.line&&!this.admission.crossing){
     if(o?.checked)return ['go-chair',roomFloor(o.snapshot.room)===p.level?'Tới cửa phòng':'Đến thang máy','Tầng '+roomFloor(o.snapshot.room)+' · '+titleRoom(o.snapshot.room),'map','Bản đồ'];
     return k==='view'?['go-lift','Về thang máy','Tầng '+p.level+' · Cửa sổ toàn cảnh',this.first?'view-wide':'view-first',this.first?'Góc rộng':'Tầm mắt']:o&&!this.admin?['go-gate','Tới cổng soát vé','Tầng '+p.level+' · Sảnh kính','go-food','Bắp nước']:['go-kiosk','Tới quầy vé','Tầng '+p.level+' · Sảnh kính','go-food','Bắp nước'];
   }
   if(p.seated)return ['eyes','Xem từ ghế','Bạn đang ngồi ghế '+this.selectedSeat,'stand','Đứng lên'];

   const a=this.admission;
   if(a.crossing)return ['','',a.crossing.out?'Đang ra sảnh…':'Đang mở cửa '+titleRoom(a.crossing.room)+'…'];
   if(a.line)return a.ready?['enterHall','Mở cửa vào phòng','Đến lượt bạn · '+titleRoom(a.line.room),'leaveLine','Rời hàng']:
      ['leaveLine','Rời hàng','Xếp hàng · Còn '+a.remaining+' khách phía trước'];
   if(p.inside){
     const near=p.z>=DOOR-1.04;
     const exit=near?['leaveHall','Mở cửa ra sảnh']:['approachExit','Tới cửa ra'];
     if(this.admin)return ['manageRoom','Suất và ghế',titleRoom(p.inside),...exit];
     if(this.employee)return [...exit,titleRoom(p.inside)+' · Nhân viên','shift','Sổ ca'];
     if(k==='chair')return ['sit','Ngồi ghế '+this.selectedSeat,titleRoom(p.inside)+' · Đã đến đúng hàng',...exit];
     if(p.target)return ['go-chair','Tới ghế '+this.selectedSeat,'Lối giữa · '+titleRoom(p.inside),...exit];
     return [...exit,titleRoom(p.inside)];
   }
   if(k.startsWith('hall')){
     const id=roomAt(p.x,p.level);
     if(this.admin||this.employee)return ['openStaff','Mở cửa vào phòng',titleRoom(id)+' · Cửa nhân viên',...(this.admin?['project',this.send('powerState')?'Tắt máy chiếu':'Bật máy chiếu']:['shift','Sổ ca'])];
     if(o?.checked&&id===o.snapshot.room){
       const s=o.snapshot,status=a.clock.state(s),info=titleRoom(id)+' · '+windowLabel(s);
       if(status==='early'&&a.clock.real)return ['clock','Đổi đồng hồ',info+' · Chưa mở cửa','ticket','Xem vé'];
       if(status==='early')return ['wait','Chờ tới '+windowLabel(s).slice(0,5),info+' · Chưa mở cửa','ticket','Xem vé'];
       if(status==='late')return ['orders','Đổi vé','Đã hết giờ vào phòng · '+windowLabel(s),'clock','Đổi đồng hồ'];
       return ['queue','Xếp hàng',info+' · Đang nhận khách','ticket','Xem vé'];
     }
   }
   if(p.outside&&atCar(p,this.pass))return ['park','Lấy xe','Xe của bạn · Ô '+this.pass.id,'go-lobby','Tới cửa chính'];
   if(p.outside&&atParking(p))return ['park',this.pass?'Xem thẻ xe':'Gửi xe',this.pass?'Xe đang đỗ ở ô '+this.pass.id:'Bãi đỗ xe · 20 ô',this.pass?'go-car':'go-lobby',this.pass?'Tìm xe':'Tới cửa chính'];
   if(p.atDoor)return p.outside?['openFront','Mở cửa vào sảnh',this.afterDoor?'Đi tiếp đến '+destination(this.afterDoor).label:'Cửa chính · Tầng 1','map','Bản đồ']:['openFront','Mở cửa ra sân',this.afterDoor?'Đi tiếp đến '+(this.afterDoor==='car'?'xe của bạn':destination(this.afterDoor)?.label||'bãi đỗ xe'):'Sảnh chính · Lối ra','go-kiosk','Tới quầy vé'];
   if(p.outside&&this.pass&&!this.order)return ['go-lobby','Tới cửa chính','Thẻ xe · '+this.pass.id,'go-car','Tìm xe'];
   if(p.outside&&p.x>42&&p.z<24)return ['go-parking','Tới bãi xe','Bãi đỗ xe · Phía đông','go-lobby','Tới cửa chính'];
   if(p.outside)return ['go-lobby','Tới cửa chính',this.location+' · Smart Cinema',...(this.admin?['go-desk','Điều hành']:this.order?['go-'+(this.order.checked?'hall'+this.order.snapshot.room:'gate'),this.order.checked?'Tới phòng':'Soát vé']:['go-kiosk','Tới quầy vé'])];

   if(this.employee){
     if(counters[k])return ['talk',k==='gate'?'Soát vé':'Tiếp khách',counters[k].label+' · Tầng '+p.level+' · Nhân viên','shift','Sổ ca'];
     if(k==='desk')return ['shift','Chấm công','Bàn điều hành · Tầng 1','go-kiosk','Quầy vé'];
     return ['go-kiosk','Về quầy vé',this.location+' · Nhân viên','go-food','Bắp nước'];
   }
   if(!this.admin){
     if(k==='kiosk'&&!o)return ['talk','Trò chuyện',personAt(k,false,0,p.level).name+' · Quầy vé tầng '+p.level,'book','Tự đặt vé'];
     if(k==='food'&&this.foodPrompt){
       const offer=this.foodPrompt();if(offer)return offer;
     }
     if(k==='food')return ['talk','Trò chuyện',personAt(k,false,0,p.level).name+' · Bắp nước tầng '+p.level,'food','Thực đơn'];
     if(k==='gate'&&!o)return ['talk','Hỏi nhân viên','An · Soát vé','go-kiosk','Quầy vé'];
     if(k==='gate'&&o&&!o.checked)return ['check','Quét vé',o.code+' · '+o.seats.length+' ghế','talk','Trò chuyện'];
     if(k==='kiosk'&&o)return [o.checked?'go-chair':'go-gate',o.checked?(roomFloor(o.snapshot.room)!==p.level?'Tới thang máy':'Tới cửa phòng'):'Tới cổng soát vé',titleRoom(o.snapshot.room)+' · Ghế '+this.selectedSeat,'talk','Trò chuyện'];
   }
   if(k==='food')return this.admin?['stock','Kho & combo','Quầy bắp nước','go-desk','Về bàn']:['food','Mua bắp nước','Quầy bắp nước','go-'+this.goal,'Tiếp tục'];
   if(k==='rest')return this.admin?['schedule','Xem lịch','Khu chờ','manage','Báo cáo']:['arcade','Chơi tại khu chờ','Gắp gấu & máy đấm','rest','Ngồi nghỉ'];
   if(this.admin){
     if(k==='desk')return ['manage','Quản lý rạp','Bàn điều hành','schedule','Lịch chiếu'];
     if(k==='gate')return ['scan','Soát vé','Cổng soát vé','go-desk','Về bàn'];
     if(k==='kiosk')return ['schedule','Lịch chiếu','Quầy vé','movies','Kho phim'];
     if(k.startsWith('hall')||k.startsWith('inside'))return ['manageRoom','Suất và ghế',this.location,'project',this.send('powerState')?'Tắt máy chiếu':'Bật máy chiếu'];
     return ['go-desk','Tới bàn điều hành','Chọn điểm đến hoặc tự di chuyển','go-gate','Tới cổng'];
   }
   if(k==='gate'&&o&&!o.checked)return ['check','Quét vé',o.code+' · '+o.seats.length+' ghế','orders','Đổi vé'];
   if(k==='chair'&&p.target)return ['sit','Ngồi ghế '+this.selectedSeat,titleRoom(p.target.room)+' · Đã đến đúng hàng'];
   if(k==='desk')return ['avatar','Đổi vai','Khu vực dành cho quản trị rạp','go-'+this.goal,'Tới '+this.home.label.toLowerCase()];
   if(k.startsWith('hall')&&!o)return ['go-kiosk','Tới quầy vé',this.location,'map','Bản đồ'];
   if(!o)return ['go-kiosk','Tới quầy vé',k==='gate'?'Cần có vé trước khi qua cổng':'Sảnh chính · Tầng 1','go-lift','Thang máy'];
   const alt=k==='kiosk'?['book','Mua thêm']:['ticket','Xem vé'];
   if(!o.checked)return ['go-gate','Tới cổng soát vé',k.startsWith('hall')?'Cần quét vé trước khi vào phòng':'Đã có vé · '+titleRoom(o.snapshot.room),...alt];
   const wrong=k.startsWith('hall')&&Number(k.slice(4))!==p.target.room;
   return ['go-chair',this.goal==='lift'?'Tới thang máy':'Tới cửa phòng',(wrong?'Vé dành cho ':p.inside?'Đi theo lối giữa · ':'Đã soát vé · ')+titleRoom(p.target.room),...alt];
 }
 updatePrompts(){
   if(!this.hud||!this.hud.classList.contains('playing'))return;
   const [k,text,info,alt,second]=this.prompt;
   const clock=this.hud.querySelector('#showClock'),label=(this.admission.clock.real?'Giờ máy · ':'Giờ mô phỏng · ')+this.admission.clock.label;
   if(clock.textContent!==label)clock.textContent=label;
   const id=[k,text,info,alt,second,this.code,this.selectedSeat,this.location,this.order?.checked].join('|');
   if(id===this.last)return;
   this.last=id;
   this.hud.querySelector('#where').textContent=this.location;
   const strip=this.hud.querySelector('#tripStrip');
   strip.innerHTML=this.order?action('ticket',icon('ticket')+'<span>'+clip(this.name)+'</span><b>'+this.order.snapshot.time+' · '+titleRoom(this.order.snapshot.room)+' · '+this.selectedSeat+'</b>','tripChip','Mở vé đang dùng'):'';
   this.message.textContent=info;
   this.controls.innerHTML=(k?action('use','<kbd>E</kbd>'+text,'primary',text):'')+(alt?action(alt,second,'soft'):'')+(this.walker.current==='kiosk'&&this.order&&alt==='talk'?action('book','Mua thêm','soft'):'');
   this.hud.querySelectorAll('.mapPin').forEach(b=>b.classList.toggle('on',b.dataset.key==='go-'+(this.goal==='chair'?'hall'+this.walker.target.room:this.goal)));
 }
 overlay(view,pose,w,h){
   const p=this.walker,[x,y]=view.at(p.x,p.y+2.42-.35*p.sit,p.z);
   this.label.style.left=x+'px';this.label.style.top=(y-4)+'px';this.label.classList.toggle('tiny',p.mode==='all');
   this.dot.style.left=((p.x+44)*100/88)+'%';this.dot.style.top=((p.z+21.3)*100/42.8)+'%';
   this.hud.classList.toggle('onStreet',p.outside);
   this.streetSpot.style.left=((p.x+60)*100/142)+'%';this.streetSpot.style.top=((p.z+38)*100/76)+'%';
   const hint=this.hint=routeHint(this);
   (p.outside?this.streetLine:this.line).setAttribute('points',hint?hint.points.map(q=>q.x+','+q.z).join(' '):'');
   this.navGuide.hidden=this.guide&&!hint;
   this.navGuide.setAttribute('aria-pressed',String(this.guide));
   this.navArrow.style.transform='rotate('+(hint?.angle||0)+'rad)';
   const navText=hint?hint.label+' · '+Math.ceil(hint.len)+' m':'Bật chỉ đường';
   if(this.navName.textContent!==navText)this.navName.textContent=navText;
   this.destPin.hidden=!p.path.length;
   if(p.path.length){
      const end=p.path.at(-1),[tx,ty]=view.at(end.x,p.upper?DECK+.1:.27,end.z);
      this.destPin.style.left=tx+'px';this.destPin.style.top=ty+'px';
   }
   const boxes=[];
   const top=h<500?55:this.order?123:92;
   for(let i=0;i<this.markers.length;i++){
      const ref=nodes[i]||p.target,b=this.markers[i];
      const node=p.upper&&isCounter(ref?.key)?localStop(ref.key,p.level):ref;
      // The real illuminated door sign takes over at close range.
      if((p.counterFrame>.1&&node?.key==='kiosk')||
         (node?.room&&node.key!=='chair'&&Math.hypot(p.x-node.x,p.z-node.z)<3.4)){
         b.hidden=true;continue;
      }
      if(!node||this.busy||p.upper&&!node.room&&!isStation(node.key)&&!isCounter(node.key)&&node.key!=='arcade'||node.room&&node.key!=='chair'&&roomFloor(node.room)!==p.level||p.seated||p.sequence||this.admission.line||this.admission.crossing||(p.inside&&node.key!=='chair')||(!p.inside&&node.key==='chair')||node.key==='lobby'||(p.outside&&node.key!=='street')||(!p.outside&&node.key==='street')){b.hidden=true;continue;}
      if(node.key==='chair')b.querySelector('span').textContent=node.label;
      const [u,v]=view.at(node.px,node.py,node.pz);
      const edge=w<540?64:80;
      const hidden=u<edge||u>w-edge||v<top+30||v>h-(h<500?75:145)||
       (Math.abs(u-x)<edge+26&&v>y-41&&v<h*.68)||boxes.some(([a,b])=>Math.abs(u-a)<edge*1.9&&Math.abs(v-b)<50);
      b.hidden=hidden;
      if(!hidden){
        boxes.push([u,v]);b.style.left=u+'px';b.style.top=v+'px';
        b.classList.toggle('recommended',node.key===this.goal);
      }
   }
 }
 tap(x,y,pose){
    const p=this.walker;if(this.busy||p.sequence||p.seated||this.admission.line||this.admission.crossing)return;
    if(this.first){this.notify('Kéo để nhìn quanh. Dùng cần di chuyển hoặc W A S D.');return;}
    const q=this.behind&&this.lens?groundHit(this.lens,p,x,y):pointOnFloor(pose,x,y);
    if(!q){this.notify('Hãy chạm vào mặt đường hoặc lối đi.');return;}
    this.afterLift='';this.afterDoor='';this.pending='';this.talkAt='';
    const station=stations.find(n=>Math.abs(q.x-n.x)<=n.width*.5+.02);
    if(!p.outside&&!p.inside&&station&&q.z>6.75&&q.z<9.57){this.command('go-'+station.key);return;}
    if(!p.outside&&!p.inside&&q.x>30&&q.x<36&&q.z>2){this.command('go-arcade');return;}
    if(p.upper){
      const counter=upperStation(q.x,q.z);
      if(counter)this.command('go-'+counter);
      else if(q.z<LIMIT&&roomAt(q.x,p.level))this.command('go-hall'+roomAt(q.x,p.level));
      else if(!p.navigate(q,'point'))this.notify('Hãy chọn lối đi trong sảnh kính.');
      this.redraw();return;
    }
    if(p.outside){
      if(!outsideAt(q.x,q.z)){this.command('go-lobby');return;}
      if(q.x>46.35&&q.x<65.7&&q.z<21.7&&q.z> -13.38&&!allowed(q.x,q.z,p.access)){
        const b=bayBy(this.pass?.id);
        this.command(b&&Math.hypot(q.x-b.x,q.z-b.z)<2.92?'go-car':'go-parking');return;
      }
      if(!p.navigate(q,'point'))this.notify(Math.abs(roadDistance(q.x,q.z))<3.85?'Hãy qua đường ở vạch trắng.':'Hãy chọn một điểm trên vỉa hè.');
      this.redraw();return;
    }
    if(!p.outside&&!p.inside&&q.z>9){this.command('go-street');return;}
    if(p.target&&Math.hypot(q.x-p.target.px,q.z-p.target.pz)<1.25){this.command('go-chair');return;}
    if(!allowed(q.x,q.z,p.access)){
       if(q.z<LIMIT&&roomAt(q.x,p.level)){
         const r=roomAt(q.x,p.level);
         this.command(p.target?.room===r?'go-chair':'go-hall'+r);return;
       }
       if(atCounter(foodFront(1),q.x,q.z))this.command('go-food');
       else if(q.x>18&&q.z>3)this.command('go-rest');
       else if(atCounter(ticketFront(1),q.x,q.z))this.command('go-kiosk');
       else if(q.x>7&&q.z>4)this.command('go-desk');
       else if(Math.abs(q.x)<5.3&&q.z<5.3)this.command('go-gate');
       else this.notify('Hãy chọn một điểm trên lối đi.');
       return;
    }
    if(!p.navigate(q,'point'))this.notify('Điểm này đang bị chắn.');
    this.redraw();
 }
 command(cmd){
    const p=this.walker;
    if(this.riding){
      if(cmd==='skipRide'){this.transit.t=travelTime(this.transit);this.stepPassage(0);}
      return;
    }
    if(cmd==='use')cmd=this.prompt[0];
    if(cmd==='ambient'){
      this.chatOn=!this.chatOn;this.updateView();this.redraw();return;
    }
    if(cmd==='turnSpeed'){
       p.turnLevel=(p.turnLevel+1)%speeds.length;
       try{localStorage.setItem(turnKey,String(p.turnLevel));}catch{}
       this.updateView();this.notify('Tốc độ xoay · '+speeds[p.turnLevel].name);this.redraw();return;
    }
    if(cmd==='guide'){this.guide=!this.guide;this.redraw();return;}
    if(!cmd||this.busy)return;
    if(cmd==='openFront'){this.beginPassage('front');return;}
    if(cmd.startsWith('floor-')&&isStation(p.current)){this.afterLift='';this.beginPassage(p.current,Number(cmd.slice(6)));return;}
    if(cmd==='climb'){this.beginPassage('stairs');return;}
    if(cmd==='rideEsc'){this.beginPassage('escalator');return;}
    if(cmd==='ride'){this.beginPassage('lift');return;}
    if(cmd.startsWith('view-')){
      this.follow=null;this.routeLook=null;p.mode=cmd.slice(5);p.mapAngle=0;p.tilt=.045;p.zoom=1;this.updateView();this.updatePrompts();this.redraw();return;
    }
    const a=this.admission;
    if(a.crossing)return;
    if(a.line&&!['enterHall','leaveLine'].includes(cmd)){this.notify('Hãy rời hàng trước khi di chuyển.');return;}
    if(cmd==='clock'&&(p.inside||p.seated||p.sequence)){this.notify('Chỉ có thể chỉnh giờ ở ngoài phòng chiếu.');return;}
    if(cmd==='leaveLine'){a.cancel();p.walk=0;}
    else if(cmd==='wait'&&this.order?.checked&&p.current==='hall'+this.order.snapshot.room){
      a.clock.wait(this.order.snapshot);this.notify('Đã đến giờ mở cửa. Hãy xếp hàng.');
    }
    else if(cmd==='queue'){
      this.release();
      if(!a.join(p,this.order))this.notify('Kiểm tra vé, phòng chiếu và khung giờ.');
      else if(!this.immersive){p.mode='near';p.zoom=1;this.updateView();}
    }
    else if(['enterHall','openStaff','leaveHall'].includes(cmd)){
      const ok=cmd==='leaveHall'?a.cross(p,p.inside,true):cmd==='openStaff'&&p.admin?a.cross(p,roomAt(p.x,p.level),false):a.enter(p,this.order);
      if(!ok){this.notify('Chưa thể qua cửa. Hãy kiểm tra giờ và lượt của bạn.');return;}
      this.release();this.routeLook=null;if(!this.behind)p.mode='first';p.zoom=1;p.tilt=.045;this.updateView();
    }
    else if(cmd==='approachExit'&&p.inside){
      p.navigate({x:center(p.inside),z:DOOR-.68,key:'exitDoor'});
    }
    else if(cmd==='talk'&&counters[p.current]&&!this.admin){
      const target=positionAt(p.current,this.employee,p.level);
      if(Math.hypot(p.x-target.x,p.z-target.z)>.39){
        if(p.navigate(target))this.pending=target.key;
        else this.notify('Bạn hãy đứng gần lối vào quầy hơn.');
      }else{this.align(target.key);this.release();this.send('talk');}
    }
    else if(cmd==='stop'){this.afterLift='';this.afterDoor='';this.pending='';this.talkAt='';this.follow=null;p.stop();}
    else if(cmd==='stand')p.stand();
    else if(cmd==='sit')p.sitDown();
    else if(cmd==='rest')p.rest();
    else if(cmd.startsWith('go-')){
      let k=postFor(cmd.slice(3),p.level);
      if(baseKey(k)!==this.talkAt)this.talkAt='';
      if(k==='chair'&&p.target&&!p.inside)k='hall'+p.target.room;
      if(p.inside&&k!=='chair'){this.notify('Hãy đến cửa và bấm Mở cửa ra sảnh trước.');return;}
      if(p.seated||p.sequence){this.notify('Đứng lên trước khi chọn điểm đến khác.');return;}
      if(!isStation(k))this.afterLift='';
      const toLevel=k==='view'||k==='arcade'?p.level:destination(k)?.level||1;
      if(!p.outside&&!p.inside&&!isStation(k)&&toLevel!==p.level){
         this.afterLift=k;k='lift';
      }
      this.release();this.pending='';this.afterDoor='';
      // Stop at the glass doors even when the route starts from a shortcut.
      const outdoor=['street','car','tour',...outdoorStops.map(q=>q.key)].includes(k);
      if(k==='car'&&!bayBy(this.pass?.id)){this.notify('Bạn chưa gửi xe.');return;}
      if(k==='tour'&&p.outside){
        const path=streetTour(p,routeTo);
        if(path){p.stop();p.path=path;p.to='tour';}
        else this.notify('Hãy bắt đầu ở vỉa hè đối diện rạp.');
        this.updatePrompts();this.redraw();return;
      }
      if(p.outside&&!outdoor){
        if(k!=='lobby'&&destination(k))this.afterDoor=k;
        k='porch';
      }else if(!p.outside&&outdoor){
        if(k!=='street')this.afterDoor=k;
        k='foyer';
      }
      k=baseKey(k);
      const node=k==='chair'?p.target:k==='car'?carStop(bayBy(this.pass.id)):(this.employee&&counters[k]?positionAt(k,true,p.level):localStop(k,p.level));
      if(!node)return;
      if(p.current===k&&k.startsWith('hall')){this.notify('Bạn đã ở cửa '+node.label+'.');return;}
      if(k==='arcade'&&p.current===k){this.send('arcade');return;}
      if(k===p.current&&['kiosk','gate','desk','food','rest'].includes(k)){
        if(!this.admin&&counters[k]){this.command('talk');return;}
        if(this.employee){this.command(k==='desk'?'shift':'map');return;}
        this.command(k==='food'||k==='rest'?'use':k==='kiosk'?(this.admin?'schedule':'book'):k==='desk'?(this.admin?'manage':'avatar'):this.admin?'scan':this.order&&!this.order.checked?'ticket':'orders');
        return;
      }
      if(!p.navigate(node))this.notify('Hãy chọn lối đi gần nhất rồi thử lại.');
    }else{
      this.release();p.stop();p.reach=1;this.send(cmd);
    }
    this.updatePrompts();this.redraw();
 }
}
function roomsHalf(room){return rooms[room-1].cols/2;}
