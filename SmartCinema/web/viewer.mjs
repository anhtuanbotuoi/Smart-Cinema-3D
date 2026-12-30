import {pods,upperPods,upperStation,foodFront} from './lib/booths.mjs';
import {orbitRate} from './lib/turn.mjs';
import {bindMouseLook} from './lib/mouse.mjs';
import {block} from './lib/district.mjs';
import {DOOR,levels,vipRoom} from './lib/layout.mjs';
import {rooms,roomX,titleRoom} from './lib/cinema.mjs';
const count=rooms.length,facility=count+1;
import {roomAt,roomFloor} from './lib/walking.mjs';
import {createExperience} from './lib/experience.mjs';
import {readCinema,gpuRenderer,cpuRenderer,camera,counterCamera} from './engine.mjs';
const $=id=>document.getElementById(id);
const stage=$('stage'),viewport=$('scene'),floor=$('ground'),ctx=floor.getContext('2d');
let canvas=$('cinema');
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const zones=[
  {name:'Toàn cảnh rạp',label:'Toàn cảnh',pic:'total',x:0,y:1.35,z:-5.75,yaw:.224,pitch:.728,width:94,height:40.5},
  ...rooms.map(({id,rows,cols})=>({
    name:titleRoom(id),pic:'cin'+id,x:roomX(id),y:1.55,z:DOOR-6.14,
    yaw:-Math.sign(roomX(id))*(cols===8?.245:.15),pitch:.694,
    width:cols===8?17:17.8,height:14.89,rows,cols
  })),
  {name:'Quầy vé',pic:'kiosk',x:-12.7,y:2.2,z:6.1,yaw:-.21,pitch:.301,width:12.5,height:7.1,desc:'Nhân viên bán vé và 2 máy tự phục vụ'},
  {name:'Cổng soát vé',pic:'gates',x:.7,y:.88,z:3.05,yaw:.52,pitch:.46,width:12,height:7.7,desc:'Khu kiểm tra mã QR'},
  {name:'Phòng điều hành',label:'Điều hành',pic:'dispatch',x:12.2,y:1.9,z:6.43,yaw:2.88,pitch:.664,width:14.4,height:8.55,desc:'Lịch chiếu, lượng khách và doanh thu'},
  {name:'Quầy bắp nước',label:'Bắp nước',pic:'food',x:-24,y:2,z:5.35,yaw:-.25,pitch:.34,width:12.5,height:7.55,desc:'Bắp rang, nước ngọt và combo'},
  {name:'Khu chờ',pic:'lounge',x:27.2,y:1.28,z:5.93,yaw:3.02,pitch:.699,width:20.9,height:11.2,desc:'Ghế chờ · Máy gắp gấu · Máy đấm'}
];
const counterAt=i=>i===facility?upperPods[0]:i===facility+3?upperPods[1]:null;
function viewZone(i){
  if(!counterAt(i))return zones[i];
  const upper=state.level>1,food=i===facility+3;
  const p=(upper?upperPods:pods)[Number(food)];
  const focus=state.shopWide?foodFront(state.level):p;
  const yaw=focus.dir<0?Math.PI:0;
  if(state.shopWide&&!state.plan)return {...zones[i],name:'Khu bán hàng',x:upper?-18.6:-19.12,y:2.27,z:upper?4.8:4.09,
    yaw:yaw-.025,pitch:-.022,distance:upper?14.8:10.45,width:24.6,height:6.81};
  return {...zones[i],x:p.x,y:2.39,z:state.plan?(p.front+p.back)/2+.85*p.dir:p.z,
    yaw:yaw-.11,pitch:-.067,width:food?12.28:10.6,height:5.9};
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const exterior={name:'Tòa nhà Smart Cinema',pic:'front',x:10,y:4.15,z:-.7,yaw:.158,pitch:.49,width:185,height:76};
const exteriorViews={
 'toan-canh':{...exterior,label:'Toàn cảnh'},
 'mat-tien':{label:'Mặt tiền',x:0,y:8.2,z:9.04,yaw:-.079,pitch:.256,width:98,height:36},
 'mat-sau':{label:'Mặt sau',x:0,y:7.18,z:-14.06,yaw:Math.PI+.263,pitch:.459,width:118,height:48},
 'khu-pho':{label:'Dãy phố',x:84.82,y:3.55,z:.2,yaw:-1.843,pitch:.475,width:62,height:25}
};
const state={shopWide:false,view:'toan-canh',level:1,zone:0,exterior:true,plan:false,film:true,auto:false,tour:false,ready:false,immersive:false};
let render=null,isCpu=false,w=0,h=0,layout,pose,transition=null,view=null,framePending=false,last=0,refineTimer=0,dragged=false;
let tourSince=0,tourStep=0,tourTimer=0;
const rail=$('rail'),tiles=[],markers=[];
const buttons=['mainAction','myOrders','quickChat','visitPark','outside','perspective','plan','project','rotate','zoomIn','zoomOut','reset','tour'];
const interactive=on=>{
  for(const k of buttons)$(k).disabled=!on;
  if(on)$('rotate').disabled=state.plan;
  for(const tile of tiles)tile.disabled=!on;
};
function prepareNavigation(){
 for(let i=0;i<zones.length;i++){
   const z=zones[i],b=document.createElement('button');
   b.className='tile'+(z.rows&&vipRoom(i)?' vipTile':'');b.innerHTML='<img src="./assets/'+z.pic+'.webp" draggable="false" alt=""><span>'+(z.label||z.name)+'</span><i></i>';
   b.setAttribute('aria-label',z.name);b.setAttribute('aria-current',String(!i));
   b.onclick=()=>{manual();state.exterior=false;select(i)};rail.appendChild(b);tiles.push(b);
   if(i===0)continue;
   const marker=document.createElement('div');marker.className='pin'+(z.rows&&vipRoom(i)?' vipMarker':'');
   const btn=document.createElement('button');btn.setAttribute('aria-label','Xem '+z.name);
   btn.innerHTML='<span>'+z.name+'</span>';
   btn.onclick=()=>{manual();select(i)};
   marker.appendChild(btn);$('pins').appendChild(marker);
   markers.push({marker,btn,i,point:[z.x,i<=count?4.10:1.68,i<=count?DOOR-12.74:z.z]});
 }
}
function updateInfo(){
  experience.updateZone();
  const i=state.zone,z=viewZone(i);$('name').textContent=state.exterior?'Tòa nhà rạp phim':z.name;
  const part=(ic,s)=>'<span>'+icon(ic)+s+'</span>';
  $('info').innerHTML=!i?part('grid','3 tầng')+'<i></i>'+part('screen','18 phòng chiếu')+'<i></i>'+part('seats','1.104 ghế'):
    z.rows?part('grid',z.rows+' hàng × '+z.cols+' cột')+'<i></i>'+part('seats',(z.rows*z.cols)+' ghế'):part('pin',z.desc);
  if(state.exterior){
    const links=Object.entries(exteriorViews).map(([key,v])=>'<button type="button" data-angle="'+key+'" aria-pressed="'+(state.view===key)+'">'+v.label+'</button>').join('');
    $('info').innerHTML='<div class="levelButtons" role="group" aria-label="Góc quan sát ngoài rạp">'+links+'</div><span class="outsideCount">3 tầng · 18 phòng · 1.104 ghế</span>';
  }
  if(!state.exterior&&(!i||counterAt(i))){
    const halls=zones.filter((v,n)=>v.rows&&roomFloor(n)===state.level);
    const control=levels.map(n=>'<button type="button" data-floor="'+n+'" aria-pressed="'+(state.level===n)+'">Tầng '+n+'</button>').join('');
    const views=[['kiosk','Quầy vé'],['food','Bắp nước'],['both','Cả khu']];
    const focus=state.shopWide?'both':i===facility?'kiosk':'food';
    const shopAngles='<div class="levelButtons shopAngles" role="group" aria-label="Góc nhìn khu bán hàng">'+views.map(([key,name])=>'<button type="button" data-shop="'+key+'" aria-pressed="'+(focus===key)+'">'+name+'</button>').join('')+'</div>';
    $('info').innerHTML='<div class="levelButtons" role="group" aria-label="Chọn tầng">'+control+'</div>'+(i&&!state.plan?shopAngles:i?part('pin',i===facility?'Bán vé':'Bắp, nước và combo'):part('screen','2 VIP · 4 thường')+'<i></i>'+part('seats',halls.reduce((a,v)=>a+v.rows*v.cols,0)+' ghế'));
  }else if(i&&z.rows)$('info').insertAdjacentHTML('afterbegin',part('grid','Tầng '+state.level)+'<i></i>');
  stage.classList.toggle('closeup',i!==0);
  stage.classList.toggle('plan-view',state.plan);
  tiles.forEach((el,k)=>el.setAttribute('aria-current',String(k===i&&!state.exterior)));
  const t=tiles[i];rail.scrollTo({left:t.offsetLeft-rail.offsetLeft-(rail.clientWidth-t.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  $('outside').setAttribute('aria-pressed',String(state.exterior));$('perspective').setAttribute('aria-pressed',String(!state.exterior&&!state.plan));$('plan').setAttribute('aria-pressed',String(state.plan));
  $('dragLabel').textContent=state.plan?'Kéo để di chuyển':'Kéo để xoay';
  $('mobileHints').textContent=(state.plan?'Kéo để di chuyển':'Kéo để xoay')+' · Chụm hai ngón để thu phóng';
  $('rotate').disabled=state.plan||!state.ready;
}
function measure(){
  const r=stage.getBoundingClientRect(),bottom=document.querySelector('.bottom').getBoundingClientRect(),tools=$('tools').getBoundingClientRect();
  w=Math.round(r.width);h=Math.round(r.height);
  const phone=tools.width>tools.height*1.8&&innerWidth<=760&&innerHeight>530;
  const short=h<495&&!phone,clear=state.immersive;
  const lower=phone?tools.top-r.top-11:clear?h-16:bottom.top-r.top-6;
  const upper=phone&&!clear?(h<580?115:140):short?18:40;
  const full=phone?w*.965:w-2*(w-tools.left+r.left+9);
  layout={phone,short,lower,upper,full:Math.max(w*.66,full),clear};
}
function preset(i=state.zone){
  const detailView=i===0&&state.exterior&&state.view!=='toan-canh';
  const z=i===0&&state.exterior?exteriorViews[state.view]:viewZone(i),{phone,short,clear,lower,upper,full}=layout;
  let px=w*.5,py,fitX=z.width,fitY=z.height,yaw=z.yaw,pitch=z.pitch;
  let top=upper,base=lower;
  if(state.plan){
    yaw=0;pitch=Math.PI/2;
    fitX=!i?88.2:z.rows?13.77:[8.2,10.25,11.5,10.5,12.5][i-facility];
    fitY=!i?33.8:z.rows?14.8:[5.7,5.3,5.2,6.5,6.65][i-facility];
    if(!phone)top=clear?12:22;
  }else if(i===0){
    if(detailView){
      if(phone){fitX=state.view==='khu-pho'?38:state.view==='mat-tien'?62:86;top+=21;}
      else if(short)top+=28;
    }else if(phone){yaw=state.exterior?.255:.62;pitch=state.exterior?.48:.86;fitX=state.exterior?190:88;fitY=state.exterior?86:56;top+=30;}
    else if(short){yaw=.19;pitch=state.exterior?.279:.52;fitY=state.exterior?64:32;top+=15;}
  }else if(!phone){
    top=clear?16:24;
  }
  if(counterAt(i)&&!state.plan&&!clear){
    top=phone?Math.max(upper,155):short?48:Math.min(152,h*.17);
    if(!phone)px=w*.526;
  }
  if(i===0&&!state.plan&&!phone&&!short&&!clear)top+=state.exterior?47:51;
  if(clear&&!phone)top=24;
  py=(top+base)/2;
  let scale=Math.min(full/fitX,Math.max(54,base-top)/fitY);
  if(i!==0&&phone&&!state.plan)scale=Math.min((w*.995)/(fitX*.85),(base-top)/fitY);
  if(counterAt(i)&&phone&&!state.plan)scale=Math.min(w*.969/(fitX*.91),(base-top)/fitY);
  if(i===0&&phone&&!state.plan)py+=12;
  if(i===0&&state.plan&&!phone&&!clear){
    const title=document.querySelector('.heading').getBoundingClientRect();
    const start=title.right+18,end=w-(w-full)/2;
    const space=end-start;
    if((w<920&&!short)||space*.66<.72*(base-top)){
      top=title.bottom-stage.getBoundingClientRect().top+16;
      py=(top+base)/2;
      scale=Math.min(full/fitX,(base-top)/fitY);
    }else {
      scale=Math.min(scale,space/fitX);
      px=Math.max(w*.5,start+scale*fitX/2);
    }
  }
  return {x:z.x,y:z.y,z:z.z,yaw,pitch,scale,distance:z.distance||7.62,cx:px,cy:py,overview:!state.plan&&!i&&!detailView?1:0};
}
function moveTo(to,animate=true){
  const from=pose;
  if(!from||!animate||reduced.matches||!state.ready){pose=to;transition=null;invalidate();return;}
  const dp=to.yaw-from.yaw;
  to.yaw=from.yaw+Math.atan2(Math.sin(dp),Math.cos(dp));
  transition={from:{distance:7.62,...from},to,start:performance.now(),duration:state.tour?1120:680};
  invalidate();
}
function select(i,animate=true,wide=false){
  const entering=counterAt(i)&&!counterAt(state.zone)&&!state.plan;
  state.shopWide=!!counterAt(i)&&wide;
  if(i){state.exterior=false;state.level=i<=count?roomFloor(i):counterAt(i)?state.level:1;}
  state.zone=i;updateInfo();
  const dest=preset();
  if(entering&&animate)pose={...dest,scale:dest.scale*.92,yaw:dest.yaw-.066};
  moveTo(dest,animate);
}
function resize(){
  if(!stage.clientWidth||!stage.clientHeight)return;
  const old=presetSafe(),prev=pose;measure();const next=preset();transition=null;
  if(old&&prev&&state.ready){
    next.scale*=prev.scale/old.scale;
    next.x=prev.x;next.z=prev.z;next.y=prev.y;next.yaw=prev.yaw;next.pitch=prev.pitch;
  }
  pose=next;
  const poster=$('initial');poster.style.width=(pose.scale*185)+'px';poster.style.top=pose.cy+'px';
  invalidate();
}
function presetSafe(){return layout?preset():null;}
function updatePins(cam){
  const show=!experience.special&&!state.exterior&&state.ready&&state.zone===0&&!transition&&($('helpDialog').open===false);
  $('pins').hidden=!show;
  if(!show)return;
  const {phone,short,lower,clear}=layout;
  const stem=(phone||short)?13:(h<730?16:25);
  const placed=[];
  const topMargin=phone&&!clear?132:3;
  const heading=document.querySelector('.heading').getBoundingClientRect();
  const limit=heading.bottom-stage.getBoundingClientRect().top;
  for(const item of markers){
    const {marker,btn,i,point}=item;
    if(i>count?(!state.plan||state.level!==1&&!counterAt(i)):roomFloor(i)!==state.level){marker.hidden=true;continue;}
    const booth=counterAt(i)&&(state.level>1?upperPods:pods)[Number(i===facility+3)];
    let [x,y]=booth?cam.at(booth.x,2,booth.z-.69*booth.dir):cam.at(...point);
    if(state.plan&&i<=count)[x,y]=cam.at(point[0],1,DOOR-8.7);
    const mid=state.plan&&i>count;
    const line=mid?8:stem;
    const label=((phone&&w<420)||(short&&w<920))&&i>count?['Vé','QR','Điều hành','Bắp','Chờ'][i-facility]:zones[i].name;
    if(btn.firstChild.textContent!==label)btn.firstChild.textContent=label;
    const wide=(phone||short)?(i>count?72:92):126;
    const bound={left:x-wide/2,right:x+wide/2,top:y-line-(phone||short?25:32),bottom:y+8};
    const overlap=placed.some(b=>b.left<bound.right+4&&b.right>bound.left-4&&b.top<bound.bottom&&b.bottom>bound.top-4);
    const occluded=!clear&&bound.left<heading.right+6&&bound.top<limit+3;
    marker.hidden=overlap||occluded||bound.left<1||bound.right>w-(phone?2:68)||bound.top<topMargin||bound.bottom>lower;
    if(!marker.hidden){
      placed.push(bound);marker.style.setProperty('--stem',line+'px');marker.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y-line)+'px,0)';
    }
  }
}
function drawFloor(cam){
  const ratio=Math.min(1.5,devicePixelRatio||1),wid=Math.round(w*ratio),ht=Math.round(h*ratio);
  if(floor.width!==wid||floor.height!==ht){floor.width=wid;floor.height=ht;}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  const coord=(x,z)=>cam.at(x,-1.03,z);
  // Fine architectural grid aligned with the current model orientation.
  const gap=pose.scale<11?4:pose.scale>68?1:2;
  const span=clamp(2*Math.ceil(Math.max(w,h)*2/pose.scale),45,180);
  const centerX=Math.round(pose.x/gap)*gap,centerZ=Math.round(pose.z/gap)*gap;
  const lines=()=>{
    ctx.beginPath();
    for(let k=-span;k<=span;k+=gap){
      const v=Math.round(k/gap)*gap;
      ctx.moveTo(...coord(centerX+v,centerZ-span));ctx.lineTo(...coord(centerX+v,centerZ+span));
      ctx.moveTo(...coord(centerX-span,centerZ+v));ctx.lineTo(...coord(centerX+span,centerZ+v));
    }
    ctx.strokeStyle='rgba(151,163,202,.115)';ctx.lineWidth=.8;ctx.stroke();
  };
  lines();
  const fade=ctx.createRadialGradient(w*.5,pose.cy,0,w*.5,pose.cy,Math.max(w,h)*.68);
  fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(.52,'rgba(0,0,0,.88)');fade.addColorStop(1,'rgba(0,0,0,.03)');
  ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';
  const path=new Path2D();
  const endZ=9.75;
  if(state.exterior){
    const {left:a,right:b,back:c,front:d,cut:r}=block;
    path.moveTo(...coord(a+r,c));
    for(const [x,z] of [[b-r,c],[b,c+r],[b,d-r],[b-r,d],[a+r,d],[a,d-r],[a,c+r]])path.lineTo(...coord(x,z));
  }else{
  path.moveTo(...coord(-41.5,DOOR-13.35));
  path.lineTo(...coord(41.5,DOOR-13.35));
  path.quadraticCurveTo(...coord(43.2,DOOR-13.35),...coord(43.2,DOOR-10.6));
  path.lineTo(...coord(43.2,endZ-2));
  path.quadraticCurveTo(...coord(43.2,endZ),...coord(41.5,endZ));
  path.lineTo(...coord(-41.5,endZ));
  path.quadraticCurveTo(...coord(-43.2,endZ),...coord(-43.2,endZ-2));
  path.lineTo(...coord(-43.2,DOOR-10.6));
  path.quadraticCurveTo(...coord(-43.2,DOOR-13.35),...coord(-41.5,DOOR-13.35));
  }
  path.closePath();
  ctx.save();ctx.fillStyle='rgba(1,2,8,.52)';ctx.shadowColor='#010207';ctx.shadowBlur=Math.min(64,pose.scale*1.4)*ratio;ctx.shadowOffsetY=Math.min(35,pose.scale*.76)*ratio;ctx.fill(path);
  ctx.shadowBlur=pose.scale*.37*ratio;ctx.shadowOffsetY=pose.scale*.17*ratio;ctx.fillStyle='rgba(0,0,0,.22)';ctx.fill(path);ctx.restore();
}
function invalidate(){
  if(!framePending){framePending=true;requestAnimationFrame(drawFrame);}
}
// Keep the full auditorium in frame as its long axis rotates towards the viewer.
function fittedScale(p){
  const {yaw,pitch,scale,overview}=p;
  if(!overview)return scale;
  const sy=Math.abs(Math.sin(yaw)),cy=Math.abs(Math.cos(yaw));
  const spanY=((state.exterior?169:86.6)*sy+(state.exterior?103:23.8)*cy)*Math.sin(pitch)+(state.exterior?12:5.05)*Math.cos(pitch);
  const limit=state.exterior?(layout.phone?87:layout.short?63:76):layout.phone?49:layout.short?24:35.2;
  return scale*(1-overview+overview*Math.min(1,limit/spanY));
}
let idleTimer,floorKey,markerKey,slowFrames=0,limited=false,downgrade=null;
function drawFrame(now){
  framePending=false;if(!pose||!w||!h)return;
  clearTimeout(idleTimer);
  // Keep navigation responsive on software WebGL and low power hardware.
  const elapsed=now-last;
  if(!limited&&last&&elapsed<1050&&experience.animated&&!document.hidden){
    slowFrames=elapsed>82?slowFrames+1:Math.max(0,slowFrames-1);
    if(slowFrames>=3)limited=true;
  }
  if(downgrade&&limited&&last&&experience.animated&&!document.hidden){
    slowFrames=elapsed>180&&elapsed<1500?slowFrames+1:Math.max(0,slowFrames-1);
    if(slowFrames>=9)downgrade();
  }
  const dt=Math.max(0,Math.min(!document.hidden&&(experience.intro||experience.playing)?480:180,elapsed));last=now;
  const sim=experience,fx=sim.special;
  sim.step(dt*.001);
  const looking=mouseLook.update(now);
  const active=!!transition||state.auto||dragged||state.tour||looking;
  if(transition){
    const {from,to,duration,start}=transition;
    const t=clamp((now-start)/duration,0,1),s=t*t*(3-2*t);
    for(const k of Object.keys(to))pose[k]=from[k]+(to[k]-from[k])*s;
    if(t===1)transition=null;
  }else if(state.auto&&!document.hidden){pose.yaw+=dt*.00031;}
  if(state.tour&&!document.hidden){
    const t=Math.min(1,(now-tourSince)/5200);
    if(!transition&&!reduced.matches&&state.zone!==0)pose.yaw+=dt*.000071;
    tiles[state.zone].style.setProperty('--time',t);
  }
  const local=sim.frame(w,h,dt*.001);
  if(local)pose=local;
  const fitted=fittedScale(pose);
  view=camera(w,h,{...pose,scale:fitted});
  const key=[w,h,...view.matrix].join(',');
  floor.style.visibility=fx?'hidden':'visible';
  if(!fx&&key!==floorKey){drawFloor(view);floorKey=key;}
  const marker=[fx,state.exterior,state.level,key,state.ready,state.zone,state.plan,!!transition,$('helpDialog').open].join('|');
  if(marker!==markerKey){updatePins(view);markerKey=marker;}
  stage.classList.toggle('outdoorWalk',!!sim.first&&sim.outside);
  stage.classList.toggle('zoomed',!fx&&!state.zone&&pose.scale>preset().scale*1.04);
  if(render){
    const moving=active||sim.tracking||!!sim.intro;
    // On software renderers, prioritize input latency during a mouse turn.
    const turning=looking||dragged;
    const r=isCpu?(turning?Math.min(1,586/w,650/h):moving?Math.min(1,760/w,852/h):Math.min(1.35,1540/w,1440/h)):limited?Math.min(1,(moving?780:1320)/w,(moving?876:1376)/h):Math.min(2,devicePixelRatio||1,2900/w);
    const W=Math.max(1,Math.round(w*r)),H=Math.max(1,Math.round(h*r));
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    const detail=sim.first||sim.pov||fitted>64?2:fitted<17?0:1;
    const inspection=fx||state.exterior?0:state.level;
    const showcase=!fx&&!state.exterior&&!state.plan&&!!counterAt(state.zone);
    const shopCut=showcase&&pose.pitch<.245;
    const actors=sim.actorBatch((limited||isCpu)&&moving?Math.min(1,detail):detail,view,inspection,shopCut);
    const frame={...pose,cx:pose.cx*r,cy:pose.cy*r,scale:fitted*r};
    const cam=sim.pov||sim.first?sim.eye(W,H):showcase?counterCamera(W,H,frame):camera(W,H,frame);
    const building=fx?sim.outside:state.exterior;
    render(cam,{shopCut,film:state.film,upper:sim.upper||inspection>1,lower:inspection===1||fx&&!sim.upper&&!building,facade:inspection===1&&(state.zone<=count||state.plan),building,street:building||sim.playing,actors,intro:sim.intro});
  }
  if(fx)sim.overlay(view,pose);
  if(state.auto||transition||state.tour||(sim.playing&&sim.tracking&&sim.animated))invalidate();
  else if(sim.animated)idleTimer=setTimeout(invalidate,isCpu?45:14);
  else if(active&&isCpu&&!dragged){clearTimeout(refineTimer);refineTimer=setTimeout(invalidate,looking?125:60);}
}
function setSpin(value){
  state.auto=value;$('rotate').setAttribute('aria-pressed',String(value));$('rotate').dataset.tip=value?'Dừng xoay':'Xoay tự động';invalidate();
}
function stopTour(){
  clearTimeout(tourTimer);state.tour=false;stage.classList.remove('touring');
  $('tour').setAttribute('aria-pressed','false');$('tour').innerHTML=icon('play')+'<span>Tham quan</span>';
}
function manual(){if(state.tour)stopTour();if(state.auto)setSpin(false);}
function tourNext(){
  const order=[facility,facility+3,facility+1,...levels.flatMap(n=>rooms.filter(r=>roomFloor(r.id)===n).map(r=>r.id)),facility+4,facility+2,0];
  if(!state.tour)return;
  if(tourStep>=order.length){stopTour();invalidate();return;}
  const i=order[tourStep++];tourSince=performance.now();select(i);
  tourTimer=setTimeout(tourNext,i===0?1450:5200);
}
function startTour(){
  if(state.tour){stopTour();invalidate();return;}
  setSpin(false);state.plan=false;state.tour=true;stage.classList.add('touring');
  $('tour').setAttribute('aria-pressed','true');$('tour').innerHTML=icon('stop')+'<span>Dừng</span>';
  tourStep=0;tourNext();
}
function mode(plan){
  manual();state.exterior=false;state.plan=plan;select(0);
}
function zoom(factor){
  if(experience.special){experience.zoom(factor);return;}
  if(!state.ready)return;manual();transition=null;
  const first=preset(0).scale,s=preset().scale;
  pose.scale=clamp(pose.scale*factor,first*.52,Math.max(s*4.8,first*10));
  invalidate();
}
function home(){manual();moveTo(preset());}
function pan(dx,dy){
  if(experience.special)return;
  const p=pose,scale=fittedScale(p),px=dx/scale,py=dy/(scale*Math.max(.24,Math.sin(p.pitch)));
  p.x=clamp(p.x-(px*Math.cos(p.yaw)+py*Math.sin(p.yaw)),state.exterior?block.left:-43.15,state.exterior?block.right:43.15);
  p.z=clamp(p.z-(-px*Math.sin(p.yaw)+py*Math.cos(p.yaw)),state.exterior?block.back:DOOR-13.5,state.exterior?block.front:21);
}
const contacts=new Map();
let pinch=0,midpoint=[],origin=null;
viewport.addEventListener('pointerdown',e=>{
  if(mouseLook.locked()){e.preventDefault();mouseLook.release();return;}
  if(!state.ready||e.button>2||(experience.special&&!experience.pov&&!experience.playing))return;
  e.preventDefault();viewport.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId,[e.clientX,e.clientY]);
  if(contacts.size===1){
    origin={x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey,moved:false,rate:orbitRate(w,e.pointerType,pose.scale/preset().scale)};
  }else if(contacts.size===2){
    const [a,b]=[...contacts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);
    midpoint=[(a[0]+b[0])/2,(a[1]+b[1])/2];origin.moved=true;
  }
  viewport.classList.add('dragging');
});
viewport.addEventListener('pointermove',e=>{
  if(!contacts.has(e.pointerId)||!origin)return;
  const v=contacts.get(e.pointerId),dx=e.clientX-v[0],dy=e.clientY-v[1];
  if(!origin.moved&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<(e.pointerType==='touch'?5:2))return;
  if(!dx&&!dy)return;
  origin.moved=true;dragged=true;manual();transition=null;
  contacts.set(e.pointerId,[e.clientX,e.clientY]);
  if(contacts.size>=2){
    const [a,b]=[...contacts.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(pinch>0&&dist>0)zoom(dist/pinch);
    pan(mid[0]-midpoint[0],mid[1]-midpoint[1]);pinch=dist;midpoint=mid;
  }else if(experience.playing||experience.pov){
    experience.look(dx,dy,e.pointerType==='touch'?'touch':'mouse');
  }else if(origin.pan||state.plan)pan(dx,dy);
  else {
    pose.yaw-=dx*origin.rate;
    pose.pitch=clamp(pose.pitch+dy*origin.rate*.68,counterAt(state.zone)?-.16:.12,Math.PI*.493);
  }
  invalidate();
});
function pick(e){
  if(experience.playing){
    const bounds=stage.getBoundingClientRect();
    experience.tap(e.clientX-bounds.left,e.clientY-bounds.top,pose);return;
  }
  if(experience.special||!view||state.zone!==0||transition||!state.ready)return;
  if(state.exterior){$('playNow').click();return;}
  const rect=stage.getBoundingClientRect(),q=pose;
  const dx=e.clientX-rect.left-q.cx,dy=e.clientY-rect.top-q.cy;
  const targetY=state.plan?0:.9;
  const sc=fittedScale(q),da=dx/sc,db=(dy/sc+(targetY-q.y)*Math.cos(q.pitch))/Math.sin(q.pitch);
  const X=q.x+Math.cos(q.yaw)*da+Math.sin(q.yaw)*db,Z=q.z-Math.sin(q.yaw)*da+Math.cos(q.yaw)*db;
  let zone=0;
  if(Math.abs(X)<=43&&Z<DOOR+.56&&Z>DOOR-13.6)zone=roomAt(X,state.level);
  else if(state.level>1){
    const q=upperStation(X,Z);
    if(q)zone=q==='food'?facility+3:facility;
  }
  else if(Z>=.1&&Z<=9.7&&Math.abs(X)<30.5)zone=facility+(X<-18?3:X>18?4:X< -8?0:X>7.3?2:1);
  if(zone&&(counterAt(zone)||(zone>count?1:roomFloor(zone))===state.level)){manual();select(zone);}
}
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  viewport.addEventListener(type,e=>{
    if(!contacts.has(e.pointerId))return;
    contacts.delete(e.pointerId);
    if(contacts.size===0){
      if(type==='pointerup'&&origin&&!origin.pan&&!origin.moved)pick(e);
      dragged=false;origin=null;viewport.classList.remove('dragging');invalidate();
    }
  });
}
window.addEventListener('blur',()=>{
  contacts.clear();dragged=false;origin=null;viewport.classList.remove('dragging');invalidate();
});
viewport.addEventListener('contextmenu',e=>e.preventDefault());
viewport.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode?16:1)*.0014,-.42,.42)));},{passive:false});
$('info').onclick=e=>{
  const angle=e.target.closest('button')?.dataset.angle;
  if(state.exterior&&Object.hasOwn(exteriorViews,angle)){
    manual();state.view=angle;select(0);
    $('info').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});return;
  }
  const shop=e.target.closest('button')?.dataset.shop;
  if(shop&&counterAt(state.zone)){
    manual();select(shop==='both'?state.zone:shop==='food'?facility+3:facility,true,shop==='both');
    $('info').querySelector('.shopAngles [aria-pressed="true"]')?.focus({preventScroll:true});return;
  }
  const n=Number(e.target.closest('button')?.dataset.floor);
  if(!levels.includes(n)||n===state.level)return;
  const reverse=(n===1)!==(state.level===1);
  manual();state.level=n;updateInfo();
  if(counterAt(state.zone))moveTo(preset(),!reverse);
  invalidate();
  $('info').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
};
$('outside').onclick=()=>{manual();state.plan=false;state.exterior=true;state.view='toan-canh';select(0);};$('perspective').onclick=()=>mode(false);$('plan').onclick=()=>mode(true);
$('tour').onclick=startTour;$('zoomIn').onclick=()=>zoom(1.23);$('zoomOut').onclick=()=>zoom(1/1.23);
$('rotate').onclick=()=>{stopTour();setSpin(!state.auto);};$('reset').onclick=home;
$('project').onclick=()=>{
  state.film=!state.film;const text=state.film?'Tắt máy chiếu':'Bật máy chiếu';
  $('project').setAttribute('aria-pressed',String(state.film));$('project').dataset.tip=text;$('project').setAttribute('aria-label',text);invalidate();
};
const dialog=$('helpDialog');
$('guide').onclick=()=>{manual();dialog.showModal();invalidate();};
$('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',invalidate);
function syncFull(){
 const on=!!document.fullscreenElement||state.immersive;
 $('full').innerHTML=icon(on?'collapse':'expand');
 const tip=on?'Thoát toàn màn hình':'Toàn màn hình';
 $('full').dataset.tip=tip+' (F)';$('full').setAttribute('aria-label',tip);resize();
}
function focusView(on){
 state.immersive=on;document.body.classList.toggle('immersive',on);syncFull();
}
async function fullScreen(){
  if(state.immersive){focusView(false);return;}
  try{
    if(document.fullscreenElement){await document.exitFullscreen();}
    else if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();}
    else focusView(true);
  }catch{focusView(true);}
}
$('full').onclick=fullScreen;document.addEventListener('fullscreenchange',syncFull);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.tour)stopTour();if(!document.hidden){last=performance.now();invalidate();}});
document.addEventListener('keydown',e=>{
  if(dialog.open||experience.dialog||e.altKey||e.ctrlKey||e.metaKey||!state.ready)return;
  if(e.target.id==='seekVideo'&&e.key!=='Escape')return;
  if(experience.playing){experience.key(e);return;}
  if(experience.special){
    if(e.key==='Escape')experience.back();
    else if(experience.pov){
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        experience.look((e.key==='ArrowLeft'?1:e.key==='ArrowRight'?-1:0)*28,(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*23);
      }
      if(e.key==='+'||e.key==='=')experience.zoom(1.18);
      if(e.key==='-')experience.zoom(.85);
    }
    return;
  }
  if(e.key==='Escape'){
    if(state.immersive)focusView(false);else if(state.tour||state.auto)manual();else select(0);return;
  }
  if(e.key.toLowerCase()==='f'){fullScreen();return;}
  if(e.key==='0'){home();return;}
  if(e.key==='='||e.key==='+'){e.preventDefault();zoom(1.2);return;}
  if(e.key==='-'){e.preventDefault();zoom(1/1.2);return;}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    if(rail.contains(document.activeElement)){
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();tiles[clamp(tiles.indexOf(document.activeElement)+(e.key==='ArrowLeft'?-1:1),0,zones.length-1)].focus();}
      return;
    }
    e.preventDefault();manual();transition=null;
    const dx=(e.key==='ArrowLeft'?1:e.key==='ArrowRight'?-1:0),dy=(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0);
    if(state.plan||e.shiftKey)pan(dx*30,dy*30);
    else{pose.yaw+=dx*.1;pose.pitch=clamp(pose.pitch+dy*.08,counterAt(state.zone)?-.16:.12,1.55);}
    invalidate();
  }
});
function useCpu(data,img){
  const temp=document.createElement('canvas');temp.width=img.width;temp.height=img.height;
  const painter=temp.getContext('2d');painter.drawImage(img,0,0);
  const sw=cpuRenderer(data,painter.getImageData(0,0,img.width,img.height));
  const next=document.createElement('canvas');next.id='cinema';next.setAttribute('aria-hidden','true');
  canvas.replaceWith(next);canvas=next;
  const output=canvas.getContext('2d');isCpu=true;
  render=(cam,opts)=>{const pixels=sw(cam,opts);output.putImageData(new ImageData(pixels,cam.w,cam.h),0,0);};
  invalidate();
}
async function loadScene(){
  const archive=$('packedScene');
  if(archive&&typeof DecompressionStream==='function'){
    try{
      const compressed=await fetch(archive.href);
      if(compressed.ok&&compressed.body){
        const plain=compressed.body.pipeThrough(new DecompressionStream('gzip'));
        return readCinema(await new Response(plain).arrayBuffer());
      }
    }catch{
      // A browser or cache may not support the compressed response. Use the original.
    }
  }
  const response=await fetch('./assets/cinema.glb');
  if(!response.ok)throw new Error('Không thể tải dữ liệu rạp.');
  return readCinema(await response.arrayBuffer());
}
async function load(){
  const model=await loadScene();
  const url=URL.createObjectURL(new Blob([model.texture],{type:'image/jpeg'}));
  const img=new Image();img.src=url;
  try{await img.decode();}finally{URL.revokeObjectURL(url);}
  try{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true,powerPreference:'high-performance'});
    if(!gl)throw new Error('WebGL 2');
    render=gpuRenderer(gl,model,img);
    downgrade=()=>{downgrade=null;useCpu(model,img);};
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();downgrade?.();},{once:true});
  }catch{useCpu(model,img);}
  state.ready=true;interactive(true);$('playNow').disabled=false;$('loading').hidden=true;stage.classList.add('ready');invalidate();
}
const experience=createExperience({
  manual,ready:()=>state.ready,zone:()=>state.zone,selectedFloor:()=>state.exterior?1:state.level,
  inspectFood:level=>{manual();state.level=level;state.plan=false;select(facility+3,false);},exterior:()=>state.exterior,redraw:invalidate,
  go:i=>{
    manual();state.plan=false;transition=null;dragged=false;origin=null;contacts.clear();viewport.classList.remove('dragging');
    if(i===-1){state.exterior=true;i=0;}else state.exterior=false;
    measure();select(i,false);
  },lightsOn:()=>state.film,project:()=>$('project').onclick()
});
const mouseLook=bindMouseLook(viewport,experience,invalidate);
prepareNavigation();interactive(false);resize();updateInfo();
// Share a viewpoint without starting a transaction or moving an avatar.
function openView(){
  if(experience.special||experience.dialog)return;
  const key=location.hash.slice(1);
  if(Object.hasOwn(exteriorViews,key)){
    manual();state.exterior=true;state.view=key;state.plan=false;select(0,false);
    return;
  }
  const shop=/^(quay-ve|bap-nuoc|khu-ban-hang)-([123])$/.exec(key);
  if(shop){
    manual();state.plan=false;state.level=Number(shop[2]);select(shop[1]==='quay-ve'?facility:facility+3,false,shop[1]==='khu-ban-hang');
  }
}
window.addEventListener('hashchange',openView);
openView();
new ResizeObserver(resize).observe(stage);window.addEventListener('resize',resize);
document.fonts.ready.then(resize);
$('retry').onclick=()=>location.reload();
load().catch(error=>{console.error(error);$('loading').hidden=true;$('error').hidden=false;});
