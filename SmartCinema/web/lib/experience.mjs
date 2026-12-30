import {upperDestinations,baseKey,isCounter,postFor} from './booths.mjs';
import {saleContext,handles} from './sales.mjs';
import {workspace} from './connection.mjs';
import {initData,requestApproval} from './transactions.mjs';
import {createOffice,pages,poster} from './admin.mjs';
import * as P from './policy.mjs';
import * as W from './workforce.mjs';
import * as O from './operations.mjs';
import {capacity} from './menu.mjs';
import {foodShop} from './foodShop.mjs';
import {openPickups,ready as made,counterNumber,trayKind,updatePickup} from './pickups.mjs';
import {nearWindow,foodFront} from './serviceLine.mjs';
import {counterContent} from './retailAtlas.mjs';
import {boardDesign} from './billboards.mjs';
import {art} from './posters.mjs';
import {amusement} from './arcade.mjs';
import {summarize} from './reporting.mjs';
import {DOOR,levels,stations,decks,isStation} from './layout.mjs';
import {rideLens,drawRide} from './transit.mjs';
import {createChat} from './chat.mjs';
import {counters} from './cast.mjs';
import {basketText,visual,item,labelOf} from './menu.mjs';
import {Pilot,looks} from './control.mjs';
import {ShowClock,windowLabel} from './admission.mjs';
import {remember,conversationsPanel} from './reviews.mjs';
import {visitors,showBubbles} from './visitors.mjs';
import {parkingDesk} from './parking.mjs';
import {lotKey,outdoorStops} from './grounds.mjs';
import {atEye,resizedLens} from './wayfinding.mjs';
import {nodes,roomAt,upperStops,roomFloor} from './walking.mjs';
import * as C from './cinema.mjs';
const facility=C.rooms.length+1;
import {Ensemble,renderPeople} from './people.mjs';
import {seatCamera} from '../engine.mjs';
import {qrMatrix} from './qr.mjs';
import {localFilm,stamp} from './projection.mjs';
import {opening} from './intro.mjs';

const el=id=>document.getElementById(id);
const escapeText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const button=(action,label,key='',style='soft',extra='')=>`<button type="button" class="${style}" data-act="${action}" data-key="${escapeText(key)}" ${extra}>${label}</button>`;
const primary=(action,label,key='',disabled=false)=>button(action,label,key,'primary',disabled?'disabled':'');
const option=(value,label,current)=>`<option value="${escapeText(value)}" ${String(value)===String(current)?'selected':''}>${escapeText(label)}</option>`;
const empty=text=>`<p class="empty">${text}</p>`;
const tag=(value,style='')=>`<span class="tag ${style}">${escapeText(value)}</span>`;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY='smartcinema.sim.v3';
const desk=el('desk'),hud=el('experience');
const today=()=>C.dateKey();
let toastTimer;
function note(message){
  const t=desk.open?el('notice'):el('toast');
  clearTimeout(toastTimer);t.textContent=message;t.hidden=false;
  toastTimer=setTimeout(()=>t.hidden=true,4200);
}
function qr(canvas,code){
  const rows=qrMatrix(code),u=8;canvas.width=canvas.height=(rows.length+8)*u;
  const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#090b12';
  rows.forEach((r,y)=>r.forEach((b,x)=>{if(b)c.fillRect((x+4)*u,(y+4)*u,u,u);}));
}
function read(){
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d?.schema===3&&d.shows&&d.orders)return d;}catch{}
  return null;
}
function loadData(){
  const d=C.upgrade(read()||C.newData());
  return initData(d);
}
const info=s=>`Tầng ${roomFloor(s.room)} · ${C.titleRoom(s.room)} · ${s.time} · ${C.fmtDay(s.day)}`;
const menu=pages;
const reasons={request:'Yêu cầu hỗ trợ vé',gallery:'Phim trên biển',arcade:'Khu trò chơi',reviews:'Chuyện ở rạp',park:'Bãi đỗ xe',clock:'Đồng hồ rạp',shift:'Sổ ca nhân viên',food:'Bắp nước và dịch vụ',map:'Bản đồ rạp',avatar:'Nhân vật của bạn',orders:'Vé của tôi',book:'Lịch chiếu',ticket:'Vé điện tử',payment:'Xác nhận đặt vé',sim:'Nhân vật 3D',newFilm:'Thêm phim',editShow:'Thông tin suất chiếu',void:'Hủy vé',remove:'Xóa suất chiếu'};
const badge=o=>o.canceled?tag('Đã hủy','muted'):o.checked?tag('Đã soát','green'):tag('Chưa soát','gold');

export function createExperience({manual,go,redraw,ready,inspectFood,zone,selectedFloor=()=>1,exterior,project,lightsOn}){
  const batch=new Ensemble(),lot=parkingDesk();
  let d=loadData(),local=true,admin=false,employee=false,page='',day=today(),filter=0,query='',smart=false;
  let remote=null;
  let site,staffId=d.staff[0].id,adminMode='admin',draftSlot=null,priceOpts={},due=0,cleanupView;
  const activeShift=()=>employee&&W.onDuty(d,staffId);
  const role=()=>admin?adminMode:employee?(remote?.me.access||P.accessFor(activeShift()?.role)):'guest';
  let seat=null,pov=null,speed=1,people=true,density=1,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const threads=[];
  let venue='',arrival=0;
  let groups=[],clock=0,active={},occupants=[],lastKey='',code='',scanResult='',editId='',lastAction=0;
  const movie=id=>escapeText(C.filmBy(d,id)?.title||'Phim');
  const show=id=>{const s=C.showBy(d,id);if(!s)throw Error('Suất đã thay đổi. Vui lòng chọn lại.');return s;};
  const ticket=key=>C.orderFor(d,key);
  let genre='',allDates=true,limit=6,shelf='combo';
  const conversation=createChat({read:()=>d,change,onAction:chatAction,redraw});
  const matchesRoom=s=>!filter||(filter<0?C.vipRoom(s.room)===(filter===-1):s.room===filter);
  const shown=()=>d.shows.filter(s=>s.day===day&&matchesRoom(s));
  const special=()=>!!(seat||pov||pilot);
  let nextOpen=Infinity,processing=false,carried='',chosen=0,ordersInPrep=[],pickupTimer,slipKey='';
  function refresh(){
    const now=Date.now();
    reloadMeals();
    nextOpen=Math.min(Infinity,...Object.values(d.config||{}).flatMap(v=>Object.values(v.reopen||{})).filter(t=>t>now));
    const boards=boardDesign(d,day,redraw,site?.boards);
    site={...O.venueStatus(d,day,active),boards,retail:counterContent(d,day,boards),redraw,machines:d.machines};
    const ids=C.rooms.map(r=>{
      const pool=d.shows.filter(s=>s.room===r.id&&s.day===day);
      return pool.find(s=>s.id===active[r.id])||pool.find(s=>C.sold(d,s.id).some(t=>t.checked))||pool[0];
    });
    occupants=[];
    for(const s of ids)if(s){
      for(const o of C.sold(d,s.id))if(o.checked){
        for(const q of o.seats)occupants.push({room:s.room,seat:q,id:q.charCodeAt(0)*7+Number(q.slice(1))+s.room*5,mine:!o.demo});
      }
    }
  }
  function save(){
    if(remote)return;
    try{localStorage.setItem(KEY,JSON.stringify(d));}catch{local=false;}
  }
  function change(fn,command){
    if(['buy','counter','bundle'].includes(command?.kind))command.level=pilot?.walker.level||selectedFloor();
    if(remote){
      if(!command)throw Error('Thao tác này chỉ dùng trong rạp trên máy.');
      return team.send(command);
    }
    const current=local?read():null;
    const copy=current&&current.version>=d.version?current:structuredClone(d);
    if(copy.version>d.version)d=structuredClone(copy);
    const actor=employee?staffId+' · '+W.nameOf(copy,staffId):admin?adminMode:'Khách';
    const before=copy.activity?.[0];
    const sale=saleContext(copy,command);
    if(sale&&employee&&W.onDuty(copy,staffId)?.post!==sale.post)throw Error('Vui lòng vào đúng ca và quầy bán.');
    const result=fn(copy);
    if(sale)sale.stamp(result);
    if(employee&&result?.code&&result.buyer&&!result.cashier){result.cashier=staffId;result.shift=activeShift()?.id;}
    const fields=Object.keys(copy).filter(k=>!['activity','version'].includes(k)&&JSON.stringify(d[k])!==JSON.stringify(copy[k]));
    if(before===copy.activity?.[0])C.logAction(copy,'Cập nhật '+(menu[page]?.[0]||reasons[page]||'rạp'),fields.join(', '));
    const changes=[];
    function diff(a,b,path){
      if(a===b||changes.length>=10)return;
      if(typeof b==='object'&&b&&typeof a==='object'&&a){
        for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],path+'.'+k);
      }else if(!path.endsWith('.poster'))changes.push([path,String(a??'—').slice(0,64),String(b??'—').slice(0,64)]);
    }
    for(const k of fields)diff(d[k],copy[k],k);
    for(const entry of copy.activity){if(entry===before)break;entry.actor=actor;entry.diff=changes;}
    copy.version++;d=copy;save();refresh();redraw();return result;
  }
  save();refresh();
  function focusShow(s){
    day=s.day;active[s.room]=s.id;refresh();redraw();
  }
  function updateZone(){
    const z=zone(),b=el('zoneAction');
    el('showPosters').hidden=!!z;el('goArcade').hidden=!!z;
    el('quickChat').hidden=admin||!!z;el('visitPark').hidden=!!z||!exterior();
    el('quickChat').innerHTML=ic('chat')+(employee?'Tiếp khách':'Gặp nhân viên');
    b.hidden=!z;
    if(employee){b.innerHTML=ic('staff')+([facility,facility+1,facility+3].includes(z)?'Tiếp khách':'Vào ca');return;}
    b.innerHTML=z===facility+3?ic('cup')+(admin?'Doanh thu':'Mua bắp nước'):z===facility+4?ic('control')+'Tới khu trò chơi':z===facility+2?ic('admin')+(admin?'Mở báo cáo':'Chuyển sang quản trị'):z===facility+1?ic('scan')+(admin?'Soát vé':'Dùng vé của tôi'):admin?ic('grid')+'Quản lý suất':ic('ticket')+('Tới quầy vé');
  }
  function setRole(value,staff=false){
    if(remote&&((value&&!['admin','branch'].includes(remote.me.role))||(staff&&remote.me.role!=='staff')||(!staff&&!value&&remote.me.role==='staff')))throw Error('Vai trò đã được phân quyền trong rạp chung.');
    admin=value;employee=staff;adminMode=remote?.me.role==='branch'?'branch':'admin';office.resetDraft();
    el('staffRole').setAttribute('aria-pressed',String(staff));
    el('guestRole').setAttribute('aria-pressed',String(!value&&!staff));
    el('adminRole').setAttribute('aria-pressed',String(value));
    el('myOrders').dataset.act=value?'scan':'orders';
    el('myOrders').innerHTML=value?ic('scan')+'Soát vé':ic('ticket')+'Vé của tôi';
    el('mainAction').dataset.act=value?'stats':'book';
    el('mainAction').innerHTML=value?ic('admin')+'Quản lý':ic('ticket')+'Tới quầy vé';
    if(staff){
      el('myOrders').dataset.act='shift';el('myOrders').innerHTML=ic('staff')+'Sổ ca';
      el('mainAction').dataset.act='staff';el('mainAction').innerHTML=ic('control')+'Vào ca';
    }
    carried='';chosen=0;reloadMeals();
    filter=0;updateZone();
  }
  let pilot=null,profile=0;
  const playing=()=>!!pilot&&!seat&&!pov;
  const showClock=new ShowClock();
  const team=workspace({read:()=>d,ready,notify:note,prepare:()=>{manual();pilot?.release();},receive:receiveSpace});
  function receiveSpace(snapshot,group,updated){
    remote=group;
    if(!updated){
      close();stopLocal();removePlayer();active={};seat=pov=null;code=scanResult='';basket={};day=today();filter=0;priceOpts={};draftSlot=null;editId='';
      d=snapshot||loadData();staffId=group?.me.staff||d.staff[0]?.id||'';
      el('guestRole').hidden=group?.me.role==='staff';
      el('staffRole').hidden=!!group&&group.me.role!=='staff';
      el('adminRole').hidden=!!group&&!['admin','branch'].includes(group.me.role);
      setRole(['admin','branch'].includes(group?.me.role),group?.me.role==='staff');
      refresh();resetScene(-1);redraw();
      if(admin)open('stats');else if(employee){launchPlayer();open('shift');}
      return;
    }
    d=snapshot;
    for(const k in active)if(!C.showBy(d,active[k]))delete active[k];
    refresh();
    if(updated===true){
      if(pilot&&!employee&&!admin)syncPilot();
      if(playing())pilot.updatePrompts();
      if(seat){
        const s=C.showBy(d,seat.id),a=C.availability(d,seat.id);
        if(!s||seat.signature!==[s.film,s.room,s.day,s.time].join('|')||!admin&&C.salePause(d,s)){
          close();resetScene(0);open(admin?'schedule':'book');note('Lịch đã thay đổi. Chọn lại suất.');
        }else{
          const count=seat.selected.length;
          seat.selected=seat.selected.filter(q=>a.free.includes(q)||admin&&a.locked.includes(q));
          if(count!==seat.selected.length){close();pov=null;note('Ghế vừa được đặt hoặc bị khóa. Chọn lại ghế trống.');}
          updateHud();
        }
       }else if(desk.open&&page==='halls'&&cleanupView?.update&&el('hallView')&&C.showBy(d,el('hallView').dataset.show)){
        cleanupView.update(hallData(el('hallView')));
      }else if(desk.open&&page&&!['newFilm','editShow','food','request','arcade','clock','avatar','sim'].includes(page)){
        if(!desk.querySelector('form:focus-within,input:focus,textarea:focus,select:focus')&&!desk.querySelector('.matrixWrap')){
          try{open(page,true);}catch{close();}
        }else note('Rạp vừa cập nhật. Mở lại mục này để xem bản mới.');
      }
    }
    redraw();
  }
  const office=createOffice({team,state:()=>({d,day,page,filter,remote,role:role(),site,employee,staffId,scope:+activeShift()?.post||0,
    atDesk:!!(playing()&&pilot.walker.current==='desk'&&!pilot.busy&&!pilot.walker.path.length&&!pilot.walker.upper),
    inHall:pilot?.walker.inside,playing:playing(),get shown(){return shown()},matchesRoom,get roomFilter(){return roomsSelect()}}),
    open,change,note,route:key=>guideTo(key),desk,setDay:key=>{day=key;refresh();redraw();},mode:k=>{if(!remote)adminMode=k;},assignStaff:id=>{if(!remote)staffId=id;},
    inspect:id=>{close();go(id)},addAt:key=>{const [r,time]=key.split('/');editId='';draftSlot={room:+r,time,day,price:d.base,film:d.films.find(f=>!f.archived)?.id};open('editShow');}});
  const games=amusement({desk,data:()=>d,change,open,note,floor:()=>pilot?.walker.level||1});
  const first=()=>playing()&&(pilot.riding||pilot.immersive)&&!conversation.open;
  // Through the open glass doors, a first-person view needs the lit lobby
  // and its occupants before the avatar crosses the threshold.
  const showShell=()=>playing()?pilot.walker.outside&&!(pilot.immersive&&pilot.doorOpen>0):!special()&&exterior();
  const currentTicket=()=>d.orders.find(o=>o.code===pilot?.code&&!o.canceled&&!o.demo&&!o.buyer);
  function syncPilot(o=currentTicket(),q){
     if(!pilot)return;
     if(!admin&&!employee&&o)focusShow(show(o.show));
     pilot.sync(o,o?C.filmBy(d,o.snapshot.film).title:'',q);
  }
  // Keep the real-time restriction up to date with reduced motion enabled.
  setInterval(()=>{
    if(nextOpen<=Date.now()&&!document.hidden){
      refresh();redraw();
      if(seat)updateHud();
      if(el('hallView')&&cleanupView?.update)cleanupView.update(hallData(el('hallView')));
      if(desk.open&&page==='halls'&&el('deskContent').querySelector('.matrixWrap'))note('Có ghế đã hết hạn bảo trì. Nhấn Hoàn tác để tải lại sơ đồ.');
    }
    if(showClock.real&&playing()&&!document.hidden&&!desk.open&&!conversation.open)redraw();
  },1000);
  function removePlayer(){
    pilot?.destroy();pilot=null;venue='';
  }
  function launchPlayer(o=null,q=''){
    manual();close();seat=pov=null;
    if(pilot&&(pilot.admin!==admin||pilot.employee!==employee))removePlayer();
    if(!pilot){
      const start='street';
      pilot=new Pilot({admin,employee,start,clock:showClock,send:atStation,notify:note,redraw,active:()=>playing()&&!team.open&&!desk.open&&!conversation.open,profile});
      pilot.foodPrompt=foodPrompt;
      lot.sync(pilot);
      if(!admin&&!employee&&!o)o=d.orders.find(v=>!v.demo&&!v.buyer&&!v.canceled&&!v.checked&&v.snapshot.day>=today())||null;
    }
    syncPilot(o||currentTicket(),q);
    updateHud();go(0);
  }
  function guideTo(key,talk=false){
    if(!playing())launchPlayer();else close();
    if(pilot.walker.resting){note('Hãy đứng lên trước khi tới quầy.');return;}
    if(pilot.walker.inside){note('Hãy ra sảnh qua cửa phòng trước.');return;}
    if(talk&&pilot.walker.current===key){pilot.command('talk');return;}
    pilot.command('go-'+key);
    if(talk)pilot.talkAt=baseKey(key);
  }
  function atBoxOffice(){
    const p=pilot?.walker;
    return !!p&&!p.outside&&!p.inside&&!pilot.busy&&p.current==='kiosk'&&!p.path.length;
  }
  function chatAction(action,record){
    if(action==='issued'||action==='checked'){
      if(action==='issued'&&record.pickups?.length&&!employee)chosen=record.pickups.at(-1).no;
      if(record.snapshot){
        focusShow(show(record.show));
        if(!employee)syncPilot(record);
      }
      pilot?.updatePrompts();redraw();return;
    }
    if(action==='close'){redraw();return;}
    if(action==='menu'){act('snacks',pilot?.code||'');return;}
    if(action==='map'){open('map');return;}
    if(action.startsWith('go-')){pilot?.command(action);return;}
    act(action,record||'');
  }
  function atStation(cmd){
    const p=pilot.walker;
    switch(cmd){
      case 'arcade':act('arcade');return;
      case 'stock':if(admin)open('stock');return;
      case 'powerState':return lightsOn();
      case 'talk':if(!admin&&counters[p.current]&&!p.seated&&!p.sequence){
        if(employee&&activeShift()?.post!==postFor(p.current,p.level)){open('shift');note('Hãy chấm công và đến đúng quầy được phân công.');return;}
        pilot.release();pilot.align(p.current);
        conversation.start(p.current,employee,currentTicket(),p.level);
      }return;
      case 'shift':if(employee)open('shift');return;
      case 'exit':{if(p.inside){note('Hãy đứng lên và mở cửa ra sảnh trước khi thoát điều khiển.');return;}const outside=p.outside;removePlayer();resetScene(outside?-1:0);return;}
      case 'map':case 'clock':case 'avatar':case 'park':open(cmd);return;
      case 'food':act('snacks',pilot.code);return;
      case 'approachTray':walkToTray();return;
      case 'collectTray':if(nextTray(p.level))act('collect',String(nextTray(p.level).no));return;
      case 'putAway':carried='';pilot.updatePrompts();redraw();note('Đã cất khay.');return;
      case 'manage':if(admin)open('stats');return;
      case 'manageRoom':if(!admin)return;
        office.setRoom(p.inside||roomAt(p.x,p.level)||1);open('halls');return;
      case 'project':
        if(admin){project();note(lightsOn()?'Đã bật máy chiếu.':'Đã tắt máy chiếu.');}return;
      case 'eyes':if(p.seated&&currentTicket()?.checked)preview();return;
      case 'ticket':if(currentTicket()){code=pilot.code;open('ticket');}else open('orders');return;
      case 'check':{
        if(admin||p.current!=='gate')return;
        const current=currentTicket();if(!current||current.checked){open('orders');return;}
        Promise.resolve(change(v=>C.checkIn(v,current.code),{kind:'check',self:true,key:current.code})).then(checked=>{
          if(!pilot)return;syncPilot(checked);pilot.updatePrompts();note('Đã soát vé · '+C.titleRoom(checked.snapshot.room)+' · Ghế '+pilot.selectedSeat);
        }).catch(e=>note(e.message));return;
      }
      case 'book':case 'orders':case 'schedule':case 'movies':case 'scan':act(cmd,'');return;
    }
  }
  function mapPanel(){
    const p=pilot.walker,disabled=p.seated||!!p.sequence||!!pilot.admission.line||!!pilot.admission.crossing;
    const level=p.outside?'Ngoài trời':'Tầng '+p.level;
    const place=n=>{
      const k=n.key,img=n.room?'cin'+n.room:({kiosk:'kiosk',gate:'gates',food:'food',rest:'lounge',arcade:'lounge',street:'front',lobby:'door',lift:'lift',escalator:'escalator',stairs:'stairs',view:'sky',parking:'parking',car:'parking',east:'side',west:'side',rear:'rear'})[baseKey(k)]||'dispatch';
      return button('route',`<img src="./assets/${img}.webp" alt=""><span>${n.label}</span>`,k,'place'+(n.room&&C.vipRoom(n.room)?' vipPlace':'')+(baseKey(k)===pilot.goal&&(!n.level||n.level===p.level)?' goal':''),disabled||p.inside?'disabled':'');
    };
    const places=(list,style='')=>'<div class="places '+style+'">'+list.map(place).join('')+'</div>';
    const exteriorList=[outdoorStops[0],nodes.find(n=>n.key==='street'),...outdoorStops.slice(1)];
    const connections=`<h3 class="routeGroup">Di chuyển giữa các tầng</h3>${places([stations[2],stations[1],stations[0]],'floorRooms')}`;
    const floors=levels.map(n=>{
      const list=decks[n-1].map(id=>nodes.find(v=>v.room===id));
      const services=n===1?nodes.filter(q=>!q.room&&q.key!=='street'&&q.key!=='arcade'&&!isStation(q.key)).map(q=>isCounter(q.key)?{...q,key:q.key+'1',level:1,label:q.label+' · Tầng 1'}:q):upperDestinations.filter(q=>q.level===n);
      return `<h3 class="routeGroup">Tầng ${n} · ${n===1?'Sảnh chính':'Sảnh kính'} · 2 VIP, 4 thường</h3>${places(list,'floorRooms')}${services.length?places(services,'floorRooms'):''}`;
    });
    const street=`<h3 class="routeGroup">Đường quanh rạp</h3>${places(exteriorList)}`;
    return `<div class="routeHeader"><b>${level}</b>${button('toggleGuide',pilot.guide?'Tắt mũi tên':'Bật mũi tên') }
       ${p.outside&&!disabled?button('route','Đi một vòng quanh rạp','tour'):''}
       ${lot.pass&&!disabled&&!p.inside?primary('route','Tìm xe · '+lot.pass.id,'car'):''}</div>
      <p class="mapNote">${disabled?'Đứng lên hoặc rời hàng trước khi chọn điểm đến.':p.inside?'Đến cửa và bấm Mở cửa ra sảnh để ra khỏi phòng.':p.outside?'Chọn nơi muốn đến. Qua đường ở vạch trắng và nhấn E tại cửa chính hoặc thang.':'Chọn điểm đến bất kỳ. Chọn phòng để được dẫn tới đúng tầng. Nhấn E tại thang máy, thang cuốn hoặc thang bộ.'}</p>
      ${p.target&&!disabled?`<div class="line end">${primary('route',ic('seats')+(p.inside?'Tới ghế '+pilot.selectedSeat:'Tới cửa '+C.titleRoom(p.target.room)+' · Tầng '+roomFloor(p.target.room)),'chair')}</div>`:''}
      ${!disabled&&!p.inside?'<div class="line">'+primary('route','Trò chơi · Gắp gấu & máy đấm','arcade')+button('gallery','Xem biển phim')+'</div>':''}
      ${p.outside?connections+floors.join('')+street:connections+floors[p.level-1]+(p.upper?places([upperStops[0]]):'')+floors.filter((_,i)=>i!==p.level-1).join('')+street}
      <p class="note">V đổi góc nhìn · R đổi tốc độ xoay · G bật hoặc tắt chỉ đường.</p>`;
  }
  function avatarPanel(){
    return `<div class="roleChoice">
      ${button('switchPlayer',ic('viewer')+'Người xem','guest','soft',`aria-pressed="${!admin&&!employee}"`)
      }${button('switchPlayer',ic('staff')+'Nhân viên','staff','soft',`aria-pressed="${employee}"`)}
      ${button('switchPlayer',ic('admin')+'Quản trị rạp','admin','soft',`aria-pressed="${admin}"`)}
      </div>
      <p class="note">${employee?'Tiếp khách ở quầy vé, bán bắp nước, xử lý phiếu dịch vụ hoặc kiểm tra vé tại cổng.':admin?'Đi đến bàn điều hành để quản lý phim, đến cổng để soát vé hoặc vào từng phòng để quản lý ghế.':'Quét vé ở cổng rồi đến đúng cửa phòng. Bạn cần xếp hàng và bấm E khi tới lượt.'}</p>
      ${admin||employee?'<h3>Đồng phục nhân viên</h3>':`<h3>Chọn diện mạo</h3><div class="looks">${looks.map((v,i)=>button('look',`<i style="background:${v.tint}"></i>${v.name}`,i,'soft',`aria-pressed="${i===profile}"`)).join('')}</div>`}
      <p class="note">Dùng W A S D hoặc phím mũi tên để đi, giữ Shift để chạy. Nhấn E để tương tác, M để mở bản đồ. Trên điện thoại, kéo cần bên trái hoặc chạm xuống sàn.</p>
      <div class="line end">${button('sim',ic('people')+'Khách trong rạp')+primary('closeDesk','Tiếp tục')}</div>`;
  }
  function dateStrip(){
    const days=[0,1,2,3,4].map(i=>C.dateKey(i));
    if(!days.includes(day))days.push(day);
    return `<div class="days">${page==='book'?button('allDays','Mọi ngày','','day',`aria-pressed="${allDates}"`):''}${days.map((dt,i)=>button('date',i===0?'Hôm nay':i===1?'Ngày mai':C.fmtDay(dt),dt,'day',`aria-pressed="${dt===day&&(page!=='book'||!allDates)}"`)).join('')}</div>`;
  }
  function roomsSelect(){
    return `<select aria-label="Lọc phòng chiếu" id="roomFilter">${option(0,'Tất cả phòng',filter)+option(-1,'Chỉ phòng VIP',filter)+option(-2,'Chỉ phòng thường',filter)}${levels.map(n=>`<optgroup label="Tầng ${n}">${C.rooms.filter(r=>roomFloor(r.id)===n).map(r=>option(r.id,C.titleRoom(r.id),filter)).join('')}</optgroup>`).join('')}</select>`;
  }

  const trailers=el('trailers');
  const validClips=f=>(f?.clips||[]).filter(c=>/^[a-zA-Z0-9_-]{11}$/.test(c.id));
  function watch(key){
    const [id,index=0]=key.split('/').map(Number),f=C.filmBy(d,id);
    const tracks=validClips(f),track=tracks[index];
    if(!track)throw Error('Chưa có video cho phim này.');
    pilot?.release();
    if(pov&&!lightsOn())project();
    trailers.innerHTML=`<header><div><h2 id="trailerTitle">${movie(id)}</h2><small>${escapeText(track.channel)} · Đoạn giới thiệu ${index+1} / ${tracks.length}</small></div>
      ${button('closeTrailer',ic('back')+(pov?'Về ghế':'Trở về'))}</header>
      <div id="screenPlayer"></div><footer><div class="line">${tracks.length>1?tracks.map((t,i)=>button('trailer','Đoạn '+(i+1),id+'/'+i,'day',`aria-pressed="${i===index}"`)).join(''):''}</div>
      <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${track.id}">Mở trên YouTube ↗</a></footer>
      <p class="sub">Nếu video bị chặn hoặc không phát, hãy mở trên YouTube.</p>
      ${pov&&playingFromSeat()?`<div class="line backup">${button('backup','Chiếu mở đầu','intro')+button('backup','Video từ máy','local')}</div>`:''}`;
    if(!trailers.open)trailers.showModal();
    const frame=document.createElement('iframe');
    frame.title='Trailer · '+f.title;frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src='https://www.youtube-nocookie.com/embed/'+track.id+'?playsinline=1&autoplay=1&rel=0';
    el('screenPlayer').append(frame);redraw();
  }
  trailers.addEventListener('close',()=>{trailers.replaceChildren();redraw();});
  const genres=f=>f.genre.split(/,\s*/).map(t=>t.trim()).filter(Boolean);
  function movieList(){
    const pool=allDates?d.shows.filter(s=>s.day>=today()&&matchesRoom(s)):shown(),q=C.fold(query);
    const films=(smart?C.recommendations(d,query):d.films).filter(f=>
      !f.archived&&(!genre||genres(f).includes(genre))&&pool.some(s=>s.film===f.id&&!['draft','cancelled'].includes(s.status))&&(smart||!q||C.fold([f.title,f.description,f.genre].join(' ')).includes(q)));
    return (smart?' <p class="note">Xếp theo độ khớp với từ khóa, thể loại yêu thích và đánh giá của bạn.</p>':'')+
    `<div class="sub">${films.length} phim · ${genre?escapeText(genre):'Mọi thể loại'} · Giá mỗi vé đã tính theo hạng phòng</div>`+
     (films.slice(0,limit).map((f,n)=>{
      const ss=pool.filter(s=>s.film===f.id&&!['draft','cancelled'].includes(s.status));
      return `<article class="filmRow">${poster(f)}
        <div class="movieHeading"><h3>${escapeText(f.title)}</h3>${tag(f.age)}${f.rating?tag('★ '+f.rating.toFixed(1),'gold'):''}${smart&&!n?tag('Gợi ý đầu tiên','green'):''}</div>
        <div class="sub">${escapeText(P.formatName(f))} · ${escapeText(f.genre)} · ${f.duration} phút ${f.year?' · '+escapeText(f.year):''}</div>
        ${f.description?`<p class="summary">${escapeText(f.description)}</p>`:''}
        <div class="filmLinks">${validClips(f).length?button('trailer',ic('play')+'Xem trailer',f.id,'plain'):''}
          ${/^https:\/\/www\.cgv\.vn\/default\/[\w.-]+\.html$/.test(f.source)?`<a href="${escapeText(f.source)}" target="_blank" rel="noopener">Thông tin CGV ↗</a>`:''}</div>
        <div class="times">${ss.map(s=>{
          const stop=C.salePause(d,s),count=stop?0:C.availability(d,s.id).free.length;
          return button('choose',`<b>${s.time}</b> ${allDates?C.fmtDay(s.day)+' · ':''}T${roomFloor(s.room)} · ${C.titleRoom(s.room)} <small>${C.money(C.ticketPrice(d,s))} · ${count?count+' ghế trống':escapeText(stop||'Hết ghế')}</small>`,s.id,C.vipRoom(s.room)?'time vipTime':'time',count?'':'disabled');
        }).join('')}</div>
      </article>`;
     }).join('')||empty(pool.length?'Không có phim phù hợp. Thử thể loại hoặc từ khóa khác.':'Chưa có suất cho ngày và phòng này. Hãy chọn ngày khác hoặc xếp lịch ở vai Quản trị rạp.'))+
     (films.length>limit?button('moreFilms','Xem thêm phim · Còn '+(films.length-limit)):'');
  }
  function book(){
    const all=[...new Set(d.films.filter(f=>!f.archived).flatMap(genres))].sort((a,b)=>a.localeCompare(b,'vi'));
    const quick=['','Hoạt hình','Kinh dị','Tình cảm'];
    return dateStrip()+`<div class="line filters"><input id="search" aria-label="Tìm phim" type="search" placeholder="Tên phim, thể loại hoặc chủ đề…" maxlength="80" value="${escapeText(query)}">${roomsSelect()}${button('smart',ic('stars')+'Gợi ý AI','','soft',`aria-pressed="${smart}"`)}</div>
    <div class="genreBar">${quick.map(v=>button('genre',v||'Tất cả',v,'day',`aria-pressed="${genre===v}"`)).join('')}
     <select id="genre" aria-label="Thể loại phim">${option('','Thể loại khác',genre)}${all.map(v=>option(v,v,genre)).join('')}</select></div>
    <section id="results">${movieList()}</section>`;
  }
  function orderCard(o,gate=false){
    return `<article class="order"><div><div class="movieHeading"><h3>${movie(o.snapshot.film)}</h3>${badge(o)}${o.pending?tag('Chờ duyệt','gold'):''}${o.demo?tag('Mẫu'):o.buyer?tag(o.buyer):''}</div>
      <div class="sub">${info(o.snapshot)} · Ghế ${o.seats.join(', ')}</div>
      <div class="sub"><code>${o.code}</code> · ${C.money(o.amount)}</div></div>
      ${gate?(o.checked?'':button('scanThis','Soát vé',o.code)):button('ticket','Xem vé',o.code)}</article>`;
  }
  function orders(){
    const mine=d.orders.filter(o=>!o.demo&&!o.buyer),items=(d.snackOrders||[]).filter(o=>!o.buyer);
    return `<div class="line between"><span class="sub">${mine.length} vé nhóm và vé lẻ</span>${button('snacks',ic('cup')+'Thực đơn')+primary('book',ic('ticket')+'Tới quầy vé')}</div>`+(mine.map(o=>orderCard(o)).join('')||empty('Chưa có vé. Hãy chọn phim và ghế để bắt đầu chuyến đi 3D.'))+
    (items.length?'<h3>Bắp nước và dịch vụ</h3>'+items.map(menuOrder).join(''):'');
  }
  function detail(){
    const o=ticket(code),s=o.snapshot,stars=d.stars[s.film];
    return `<article class="pass">
      <div class="movieHeading">${badge(o)}<strong>${C.money(o.amount)}</strong></div>
      <h3>${movie(s.film)}</h3><p>${info(s)}</p><p>Ghế <strong>${o.seats.join(', ')}</strong></p>
      <p class="sub">${C.breakdown(o.pricing)||'Giữ nguyên giá vé đã mua'}</p>
      ${o.food?`<p class="sub">${basketText(o.food)} · ${C.money((o.foodAmount||0)+(o.serviceAmount||0))}</p>`:''}${serviceRows(o)}${trayRows(o)}
      <div class="stub">${!o.canceled?'<canvas id="qr" aria-label="Mã QR của vé"></canvas>':''}
      <div><code>${o.code}</code><p class="sub">Vé mô phỏng · ${o.seats.length} người</p></div></div>
      </article>
      ${o.checked?`<div class="line between"><b>Đánh giá phim</b><div class="stars">${[1,2,3,4,5].map(i=>button('rate','★',i,i<=stars?'lit':'',`aria-label="${i} sao"`)).join('')}</div></div>`:''}
      ${o.seats.length>1&&!o.canceled?`<label class="pickMine">Ghế của nhân vật<select id="mySeat">${o.seats.map(q=>option(q,q,pilot?.code===code?pilot.selectedSeat:o.seats[0])).join('')}</select></label>`:''}
      <div class="line between passLinks">${button('orders','Vé của tôi','','plain')+(!o.canceled?button('snacks',ic('cup')+'Bắp nước',code,'plain'):'')+(O.canRequest(o)&&!o.pending?button('request',O.canRefund(o)?'Đổi ghế / hoàn vé':'Đổi ghế',code,'plain'):'')}</div>
      ${o.pending?`<p class="note">Đang chờ quản lý duyệt ${o.pending.kind==='move'?'đổi ghế':'hoàn vé'} · ${escapeText(o.pending.reason)}. Ghế được giữ, tạm dừng soát vé.</p>`:o.decision?`<p class="note">${o.decision.kind==='rejected'?'Quản lý từ chối · '+escapeText(o.decision.reason):o.decision.kind==='move'?'Đã đổi ghế. Dùng mã QR hiện tại.':'Đã hoàn vé.'}</p>`:''}
      ${!o.canceled&&!o.pending?`<p class="note">Quét vé ở cổng rồi đến cửa ${C.titleRoom(s.room)}. Bạn cần xếp hàng trong khoảng ${windowLabel(s)} theo đồng hồ mô phỏng. Nhấn E khi đến lượt vào phòng.</p><div class="line ticketActions">${primary('playerTicket',ic('control')+'Điều khiển nhân vật',code)}</div>`:''}`;
  }
  function checkout(){
    const s=show(seat.id);
    const options=Object.entries(P.clients).map(([k,t])=>option(k,t,'adult')).join('');
    due=C.quote(d,s,seat.selected).total;
    return `<article class="pass"><h3>${movie(s.film)}</h3><p>${info(s)}</p>
    <div class="fields" id="offer"><label>Đối tượng<select name="client">${options}</select></label><label>Voucher<input name="coupon" maxlength="30" placeholder="Mã giảm giá"></label>
    <label>Mã thành viên<input name="member" placeholder="VD. TV001" maxlength="20" ${remote?'readonly value="'+escapeText(remote.me.alias)+'"':''}></label><label>Điểm đổi · 1 điểm = 1.000 ₫<input name="redeem" value="0" type="number" min="0"></label></div>
    <div id="bill">${C.breakdown(C.quote(d,s,seat.selected))}<br><strong>${C.money(due)}</strong></div></article>
    <p class="note">Mô phỏng đặt vé QR. Mỗi 10.000 ₫ tích 1 điểm khi nhập mã thành viên.</p>
    <div class="line end">${button('revise','Chọn lại ghế')}${primary('buy','Xác nhận đặt vé')}</div>`;
  }
  function calculate(){
    const vals=Object.fromEntries([...el('offer').querySelectorAll('[name]')].map(n=>[n.name,n.value]));
    priceOpts={...vals,redeem:+vals.redeem};const buy=desk.querySelector('[data-act="buy"]');
    try{
      const cost=C.quote(d,show(seat.id),seat.selected,priceOpts);due=cost.total;
      el('bill').innerHTML=C.breakdown(cost)+'<br><strong>'+C.money(due)+'</strong>'+(cost.member?'<br>Đang có '+(d.points?.[cost.member]||0)+' điểm · Nhận thêm '+cost.earned+' điểm':'');
      buy.disabled=false;
    }catch(err){el('bill').textContent=err.message;buy.disabled=true;}
  }
  function scan(){
    const list=d.orders.filter(o=>o.code&&!o.canceled&&o.snapshot.day===day&&(!+activeShift()?.post||o.snapshot.room===+activeShift().post));
    const recent=scanResult?ticket(scanResult):null;
    return `<form class="line scanForm" data-form="validate"><input name="code" placeholder="Nhập mã SC-… trên vé" aria-label="Mã vé" required maxlength="30" autocomplete="off"><button class="primary">${ic('scan')}Soát mã</button></form>
      <label class="readQR">Quét mã từ camera hoặc ảnh vé<input type="file" accept="image/*" id="scanPhoto" capture="environment"></label>
      ${d.shows.some(s=>s.day===day&&P.threeD(C.filmBy(d,s.film)))&&office.roleCan('optics')?'<div class="line">Suất 3D cần phát kính trước khi vào và thu kính khi ra.'+button('optics','Quản lý kính')+'</div>':''}
      ${recent?`<p class="success">Đã soát ${recent.code} · ${info(recent.snapshot)} · Ghế ${recent.seats.join(', ')}</p>`:''}
      <p class="note">Nhập mã từ vé mô phỏng hoặc soát trực tiếp trong danh sách. Mỗi mã chỉ dùng được một lần.</p>
      ${dateStrip()}<h3>${list.filter(o=>!o.checked).length} đơn chờ soát</h3>
      ${list.sort((a,b)=>a.checked-b.checked||a.demo-b.demo).map(o=>orderCard(o,true)).join('')||empty('Ngày này chưa có vé.') }`;
  }
  let chosenFilm=1;
  function showForm(){
    const v=editId?show(editId):draftSlot||{film:chosenFilm,room:filter>0?filter:filter===-2?2:1,time:'10:00',day,price:d.base};
    return `<form class="fields" data-form="show">
      <label class="wide">Phim<select name="film">${d.films.filter(f=>!f.archived||v.film===f.id).map(f=>option(f.id,f.title+' · '+f.duration+' phút',v.film)).join('')}</select></label>
      <label>Phòng chiếu<select name="room">${C.rooms.map(r=>option(r.id,'Tầng '+roomFloor(r.id)+' · '+C.titleRoom(r.id),v.room)).join('')}</select></label>
      <label>Ngày chiếu<input type="date" name="day" value="${v.day}" required></label>
      <label>Giờ bắt đầu<input required name="time" type="time" value="${v.time}"></label>
      <label>Giá gốc trước phụ thu VIP (₫)<input required name="price" type="number" min="1000" max="5000000" value="${v.price}"></label>
      <div class="line end wide">${editId?button('remove','Xóa suất',editId,'plain danger'):''}${button('schedule','Quay lại')}<button class="primary">Lưu suất</button></div></form>`;
  }
  function sim(){
    const opts=(title,list,action,val)=>`<div class="simContent"><h3>${title}</h3><div class="line">${list.map(([k,v])=>button(action,v,k,'soft',`aria-pressed="${k===val}"`)).join('')}</div></div>`;
    return `<div class="castArt"><img src="./assets/gates.webp" alt=""><div><h3>Khách và nhân viên</h3><p class="sub">Khách mô phỏng di chuyển trong sảnh và phòng chiếu. Số người ngồi theo vé đã soát của suất đang xem.</p></div></div>`+
      opts('Hiển thị',[[1,'Hiện nhân vật'],[0,'Ẩn nhân vật']],'people',+people)+
      opts('Lượng khách ở sảnh',[[0,'Vắng'],[1,'Vừa'],[2,'Đông']],'density',density)+
      opts('Tốc độ di chuyển',[[0,'Tạm dừng'],[.5,'0,5×'],[1,'1×'],[2,'2×']],'speed',paused?0:speed)+
      `<div class="line end">${pilot?primary('closeDesk','Xong'):button('closeDesk','Xong')+primary('playNow',ic('control')+'Điều khiển nhân vật')}</div>`;
  }
  let basket={};
  const serviceRows=(order,canHandle=false)=>(order.services||[]).map(t=>{
    const v=item(t.kind);
    const action=t.step===1?(t.kind==='locker'?'Trả đồ':'Nhận lại'):t.kind==='help'?'Đã hướng dẫn':t.kind==='locker'?'Nhận gửi đồ':'Bàn giao';
    return `<div class="serviceRow">${visual(v)}<div class="grow"><b>${t.qty} × ${v.label}</b><div class="sub">${labelOf(t.kind,t.step)} · ${order.code} · Tầng ${t.level||1}</div></div>
    ${canHandle&&(!employee||handles(activeShift()?.post,t))&&t.step<2?button('serviceStep',action,order.code+'/'+t.id+'/'+t.step):''}</div>`;
  }).join('');
  function shiftPanel(){
    const sales=C.soldAtCounter(d,today()).filter(o=>!employee||o.cashier===staffId),total=sales.reduce((n,o)=>n+o.amount,0);
    const tasks=[...d.orders,...(d.snackOrders||[])].filter(o=>!o.canceled&&o.services?.some(t=>!employee||handles(activeShift()?.post,t)));
    const waiting=tasks.filter(o=>o.services.some(t=>t.step!==2&&(!employee||handles(activeShift()?.post,t))));
    const checks=d.orders.filter(o=>o.scannedByStaff&&o.snapshot.day===today()).reduce((n,o)=>n+o.seats.length,0);
    return `<div class="numbers"><div><span>Doanh số hôm nay</span><b>${C.money(total)}</b></div><div><span>Đơn đã bán</span><b>${sales.length}</b></div><div><span>Đã soát vé</span><b>${checks}</b></div></div>
      <div class="line shiftRoutes">${employee?Object.keys(counters).filter(k=>baseKey(activeShift()?.post)===k).map(k=>button('shiftGo',ic(k==='food'?'cup':k==='gate'?'scan':'ticket')+W.postName(activeShift().post),isCounter(k)&&activeShift().post===k?k+'1':activeShift().post)).join(''):button('stats','Về báo cáo')}</div>
      ${employee&&baseKey(activeShift()?.post)==='food'?'<h3>Phiếu bắp nước · '+ordersInPrep.length+'</h3>'+(ordersInPrep.map(p=>trayLine(p,true)).join('')||empty('Đã giao hết đơn tại quầy này.')):''}
      <h3>Phiếu dịch vụ đang xử lý · ${waiting.length}</h3>
      ${waiting.map(o=>serviceRows(o,true)).join('')||empty('Không có phiếu chờ xử lý.')}
      <h3>Đơn đã giao tại quầy hôm nay</h3>
      ${sales.map(o=>`<div class="order"><div><b>${escapeText(o.buyer)} · ${o.code} · Tầng ${o.saleLevel||1}</b>
      <p class="sub">${o.snapshot?movie(o.snapshot.film)+' · '+o.snapshot.time+' · '+(C.breakdown(o.pricing)||o.seats.join(', ')):''}</p>
      <p class="sub">${basketText(o.food)}</p></div><b>${C.money(o.amount)}</b></div>`).join('')||empty('Đến quầy vé hoặc bắp nước, nhấn E để đón vị khách đầu tiên.')}
      <p class="note">Doanh số tính theo ngày chiếu với vé và ngày mua với đơn lẻ. Chỉ tính những đơn bạn bán trong vai nhân viên.</p>
      ${tasks.length?`<details><summary>Lịch sử phiếu dịch vụ</summary>${tasks.map(o=>serviceRows(o)).join('')}</details>`:''}`;
  }
  function menuOrder(o){
    return `<article class="pass"><div class="movieHeading"><h3>${o.code}</h3><b>${C.money(o.amount)}</b></div>
      <p class="sub">${C.fmtDay(o.day)} · Tầng ${o.saleLevel||1} · ${basketText(o.food)}</p>${serviceRows(o)}${trayRows(o)}</article>`;
  }
  function reloadMeals(){
    const post=activeShift()?.post;
    ordersInPrep=employee?(baseKey(post)==='food'?(remote?d.prepQueue||[]:openPickups(d,post)):[]):admin?[]:openPickups(d);
    clearTimeout(pickupTimer);
    const at=Date.now(),next=Math.min(...ordersInPrep.filter(p=>!made(p,at)).map(p=>p.readyAt));
    if(next<Infinity)pickupTimer=setTimeout(()=>{
      reloadMeals();
      if(desk.open&&['orders','ticket','shift'].includes(page))open(page,true);
      if(playing())pilot.updatePrompts();
      redraw();
    },Math.max(40,next-at+40));
  }
  function nextTray(level){
    const pool=ordersInPrep.filter(p=>p.level===level);
    return pool.find(p=>p.no===chosen)||pool.find(p=>made(p))||pool[0];
  }
  function trayRows(o){
    if(o.canceled||o.pending?.kind==='refund'||admin||employee||o.buyer)return '';
    return (o.pickups||[]).map(p=>trayLine(p,false)).join('');
  }
  function trayLine(p,staff){
    const status=p.collected?'Đã nhận':made(p)?'Mời nhận':'Đang chuẩn bị';
    const type=staff?(made(p)?'handOver':'prepare'):'trackMeal';
    const label=staff?(made(p)?'Giao cho khách':'Báo xong'):'Tới ô 02';
    return `<div class="trayLine${made(p)?' isReady':''}"><strong>${counterNumber(p.no)}</strong>
     <div class="grow"><b>${status} · Tầng ${p.level}</b><p class="sub">${basketText(p.items)}</p></div>
     ${p.collected?'':button(type,label,p.no)}</div>`;
  }
  function atTray(p){
    const q=foodFront(p.level);
    return nearWindow(p)&&Math.abs((p.x-q.x)*q.dir-1.23)<.84;
  }
  function foodPrompt(){
    const p=pilot.walker,t=nextTray(p.level);
    if(!t)return carried?['talk','Trò chuyện','Đã nhận món · Bạn đang cầm khay','putAway','Cất khay']:null;
    const notice='Đơn '+counterNumber(t.no)+' · '+(made(t)?'Mời nhận tại ô 02':'Đang chuẩn bị');
    if(!atTray(p))return ['approachTray','Tới ô 02',notice,'food','Thực đơn'];
    return made(t)?['collectTray','Nhận đồ',notice,'food','Thực đơn']:['orders','Xem phiếu',notice,'talk','Trò chuyện'];
  }
  function walkToTray(){
    const p=pilot.walker,q=foodFront(p.level);
    if(!p.navigate({key:'food',x:q.x+1.24*q.dir,z:q.z+1.18*q.dir}))note('Hãy đi tới ô 02 bên phải quầy bắp nước.');
    else{pilot.talkAt='';pilot.pending='';pilot.updatePrompts();redraw();}
  }
  function syncSlip(level){
    const panel=el('callSlip'),p=nextTray(level);
    site.counterCall=p?{no:p.no,ready:made(p),kind:trayKind(p)}:null;
    const visible=p&&!special()&&!employee&&!admin&&zone()===facility+3;
    const key=visible?[p.no,p.level,made(p),processing].join('/'):'';
    if(slipKey===key)return;
    slipKey=key;panel.hidden=!visible;
    if(!visible){panel.innerHTML='';return;}
    panel.className=made(p)?'isReady':'';
    panel.innerHTML=`<strong>${counterNumber(p.no)}</strong><div><b>${made(p)?'Mời nhận đồ':'Đang chuẩn bị'}</b><span>Ô 02 · Tầng ${level}</span></div>
      ${made(p)?primary('collect','Nhận đồ',p.no,processing):button('orders','Xem phiếu')}`;
  }
  function trackMeal(no){
    const t=ordersInPrep.find(p=>p.no===no);
    if(!t)throw Error('Phiếu không còn chờ nhận.');
    chosen=no;
    if(playing()){
      close();
      if(pilot.walker.current==='food'&&pilot.walker.level===t.level){
        if(!atTray(pilot.walker))walkToTray();
        pilot.updatePrompts();redraw();
      }else guideTo('food'+t.level);
    }else{
      close();
      if(!special())inspectFood(t.level);
      else note('Nhận đồ tại ô 02 · Tầng '+t.level);
    }
  }
  async function serveMeal(mode,no){
    if(processing)return;
    const t=ordersInPrep.find(p=>p.no===no);
    if(!t)throw Error('Phiếu đã thay đổi. Hãy kiểm tra lại.');
    const level=t.level,staff=mode!=='collect';
    if(staff&&(!employee||!handles(activeShift()?.post,t)))throw Error('Cần trực đúng quầy.');
    if(!staff&&(admin||employee||(playing()?level!==pilot.walker.level||!atTray(pilot.walker):special()||zone()!==facility+3||selectedFloor()!==level)))throw Error('Mời tới ô 02 ở tầng '+level+'.');
    const cmd={kind:'pickup',no,level,mode};
    processing=true;
    try{
      const actual=await change(v=>{
         const post=employee?W.onDuty(v,staffId)?.post:null;
         const slip=updatePickup(v,cmd,{local:true,post});
         C.logAction(v,staff?(mode==='prepare'?'Chuẩn bị xong':'Giao món'):'Nhận món','Số '+counterNumber(no)+' · Tầng '+level);
         return slip;
      },cmd);
      chosen=0;
      if(staff){if(page==='shift')open('shift',true);}
      else if(playing()){carried=trayKind(actual);pilot.updatePrompts();}
      note((staff?(mode==='prepare'?'Đã gọi số ':'Đã giao đơn '):'Đã nhận đơn ')+counterNumber(no)+' · '+basketText(actual.items));
    }finally{processing=false;redraw();}
  }
  async function buyMeal(action,key){
    if(processing||page!=='food')return;
    const bundle=action==='bundle',old=chosen,bag={...basket},level=pilot?.walker.level||selectedFloor();
    const values=bundle?null:{link:key,bag,quotedFood:C.snackTotal(bag,d)};
    processing=true;
    try{
      open('food',true);
      const o=bundle?await change(v=>O.orderPack(v,key),{kind:'bundle',key}):
        await change(v=>C.counterSale(v,values),{kind:'counter',values});
      basket={};code=o.code;
      if(pilot&&!bundle&&key&&key===pilot.code)syncPilot();
      const last=o.pickups?.at(-1);
      if(last&&(bundle||Object.entries(bag).some(([id,n])=>n>0&&item(id)?.category!=='service'))){
        if(page==='food')trackMeal(last.no);
        else chosen=last.no;
        note('Đã đặt đơn '+counterNumber(last.no)+' · Nhận tại ô 02, tầng '+level);
      }else{
        chosen=old;if(page==='food')open(o.snapshot?'ticket':'orders');
        note('Đã ghi nhận đơn '+code);
      }
    }finally{processing=false;if(page==='food')open('food',true);redraw();}
  }
  function concessions(){
    if(!d.orders.some(o=>o.code===code&&!o.demo&&!o.buyer&&!o.canceled&&!o.pending))code='';
    if(!code)delete basket.help;
    return foodShop({d,basket,code,shelf,level:pilot?.walker.level||selectedFloor(),option,button,primary,ic,escapeText,processing});
  }
  function hallData(node){
    const room=+node.dataset.room,r=C.rooms[room-1],s=C.showBy(d,node.dataset.show);
    const start=s?Date.parse(s.day+'T'+s.time+':00+07:00'):Infinity;
    const a=C.availability(d,s?.id),glasses=P.glasses(d);
    const closed=new Set(P.closedSeats(d,room));
    const seats=C.seatsOf(room).filter(q=>P.typeOf(d,room,q)!=='off').map(q=>({q,type:P.tiers[P.typeOf(d,room,q)],status:a.sold.includes(q)?'Đã đặt':a.locked.includes(q)||closed.has(q)?'Khóa':'Trống'}));
    return {...r,seats,uv:glasses.uv,clean:glasses.clean,power:site.rooms[room].power&&!['draft','cancelled'].includes(s?.status),start,end:start+(C.filmBy(d,s?.film)?.duration||0)*60000};
  }
  async function initViewer(node){
    try{
      const {mount}=await import('./hall-view.js');
      if(node.isConnected&&desk.open)cleanupView=mount(node,hallData(node));
    }catch(err){node.textContent='Chưa tải được phòng. Mở Sơ đồ ghế để xem chi tiết.';}
  }
  function gallery(){
    return `<div class="line between"><p class="note">Suất chiếu · ${C.fmtDay(day)} · ${site.boards?.list.length||0} phim trên biển</p>${admin?button('movies','Quản lý poster'):primary('book','Tới quầy vé')}</div>
     <div class="adGrid">${(site.boards?.list||[]).map(f=>`<article>${poster(f)}<div><h3>${escapeText(f.title)}</h3><small>${escapeText(f.age)} · ${escapeText(P.formatName(f))}</small><p>${d.shows.filter(s=>s.film===f.id&&s.day===day&&!C.salePause(d,s)).map(s=>s.time).sort().slice(0,4).join(' · ')||'Sắp chiếu'}</p>${validClips(f).length?button('trailer',ic('play')+'Trailer',f.id):''}</div></article>`).join('')}</div>
     <a class="sources" href="./studio/nguon-poster.html" target="_blank" rel="noopener">Nguồn ảnh phim ↗</a>`;
  }
  function content(){
    const built=office.render(page);if(built!==null)return built;
    switch(page){
      case 'arcade':return games.render();
      case 'gallery':return gallery();
      case 'clock':{
        const ticket=currentTicket(),s=ticket?.snapshot;
        return `<p class="note">${showClock.real?'Giờ trên thiết bị':'Giờ mô phỏng'} · ${showClock.label}</p>
        ${s?`<h3>${movie(s.film)}</h3><p>${info(s)} · Vào phòng từ ${windowLabel(s)}</p>`:''}
        <p>Đồng hồ mô phỏng bắt đầu lúc 09:30. Với suất chiếu muộn hơn, đến cửa và chọn chờ tới giờ mở. Khi dùng giờ trên thiết bị, bạn phải đợi tới khung giờ thật.</p>
        <div class="line">${button('clockSet','Bắt đầu lại lúc 09:30','demo')+button('clockSet','Dùng giờ trên thiết bị','real')}</div>
        <p class="sub">Thay đổi đồng hồ không xóa vé. Bạn vẫn cần soát vé và xếp hàng.</p>`;
      }
      case 'food':return concessions();
      case 'shift':return employee?office.timecard()+(activeShift()?shiftPanel():''):shiftPanel();
      case 'book':return book();
      case 'orders':return orders();
      case 'ticket':return detail();
      case 'payment':return checkout();
      case 'editShow':return showForm();
      case 'scan':return scan();
      case 'sim':return sim();
      case 'avatar':return avatarPanel();
      case 'reviews':return conversationsPanel(threads,escapeText);
      case 'map':return mapPanel();
      case 'park':return lot.html(pilot,button,primary);
      case 'request':return `<form data-form="request" class="fields">
        <p class="note wide">Vé ${escapeText(code)} · Ghế ${ticket(code).seats.join(', ')}. Vẫn giữ ghế trong lúc chờ duyệt. Không thể soát vé khi có yêu cầu đang chờ.</p>
        <label class="wide">Nội dung<select name="kind"><option value="move">Đổi ghế cùng hạng</option>${O.canRefund(ticket(code))?'<option value="refund">Hoàn toàn bộ đơn</option>':''}</select></label>
        <label class="wide">Lý do hoặc ghế mong muốn<input name="reason" required minlength="3" maxlength="160" placeholder="Ví dụ, xin đổi sang ghế D5 và D6"></label>
        <div class="wide line end">${button('ticket','Quay lại',code)}<button class="primary" type="submit">Gửi quản lý</button></div></form>`;
      case 'void':return `<p class="note">Giải phóng ghế ${ticket(code).seats.join(', ')} và trừ ${C.money(ticket(code).amount)} khỏi doanh thu mô phỏng?</p><div class="line end">${button('ticket','Giữ vé',code)+primary('cancelTicket','Xác nhận hủy',code)}</div>`;
      case 'remove':return `<p class="note">Xóa suất ${movie(show(editId).film)} · ${info(show(editId))}?</p><div class="line end">${button('editShow','Quay lại',editId)+primary('deleteShow','Xóa suất',editId)}</div>`;
    }
  }
  function open(name,keep=false){
    if((menu[name]||['editShow','remove'].includes(name))&&!(employee&&name==='shift')&&!office.roleCan(name))throw Error('Vai trò hiện tại chưa được phân quyền.');
    cleanupView?.();cleanupView=null;
    manual();pilot?.release();el('toast').hidden=true;
    const oldPage=page;page=name;
    let main;
    try{main=content();}catch(err){page=oldPage;throw err;}
    const manage=(!!menu[page]||['remove','editShow'].includes(page))&&!(employee&&page==='shift'),y=keep?el('deskContent')?.scrollTop||0:0;
    if(manage){
      desk.className='office';desk.innerHTML=office.shell(page,main,local);
    }else{
    desk.className=['arcade','gallery','book','orders','map','shift','food','park'].includes(page)?'large':'';
    if(page==='food')desk.classList.add('foodDesk');
    desk.innerHTML=`<div class="deskHead"><h2 id="deskTitle">${reasons[page]}${page==='food'?'<small>Tầng '+(pilot?.walker.level||selectedFloor())+'</small>':''}</h2>${button('closeDesk',ic('x'),'','circle','aria-label="Đóng"')}</div>
     <div id="notice" role="status" hidden></div><div id="deskContent">${main}</div>
     <div class="deskFoot"><i></i>Mô phỏng · ${remote?escapeText(remote.title)+' · '+escapeText(remote.me.alias):local?'Dữ liệu lưu trên trình duyệt này':'Bộ nhớ tạm, dữ liệu sẽ mất khi tải lại'}</div>`;
    }
    if(remote)for(const form of desk.querySelectorAll('form'))form.dataset.version=d.version;
    if(!desk.open)desk.showModal();
    if(page==='arcade')games.animate();
    if(el('hallView'))initViewer(el('hallView'));
    if(manage)desk.querySelector('.sideLink[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    if(page==='payment'&&remote)calculate();
    if(el('qr'))qr(el('qr'),code);
    el('deskContent').scrollTop=y;redraw();
  }
  function close(){cleanupView?.();cleanupView=null;if(desk.open)desk.close();page='';redraw();}
  desk.addEventListener('cancel',e=>{e.preventDefault();close();});
  desk.addEventListener('click',e=>{if(e.target===desk){const r=desk.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});

  // The seat labels use the exact coordinates and camera transform of the 3D chairs.
  function updateHud(){
    document.body.classList.toggle('activity',special());
    hud.hidden=!special();
    hud.className=pov?'eyes':seat?'picking':pilot?'playing':'';
    lastKey='';
    if(!special()){hud.innerHTML='';return;}
    if(playing()){pilot.render(hud);return;}
    if(pov){
      const p=pov,filmId=seat?show(seat.id).film:currentTicket()?.snapshot.film;
      if(p.intro){
        const intro=p.intro;
        if(intro.local){
          const canSeek=Number.isFinite(intro.duration)&&intro.duration>0;
          hud.innerHTML=`<div class="hudTop"><div><h2 class="fileTitle">${escapeText(intro.name)}</h2><p>Video trên máy · ${C.titleRoom(p.room)} · Ghế ${p.seat}</p></div>${button('stopFilm',ic('back')+'Quay lại')}</div>
          <div class="hudBottom centered videoControls">
            <div class="videoTime"><span id="timeline">${stamp(intro.time)}</span>
            <input aria-label="Tua video" id="seekVideo" type="range" min="0" max="${canSeek?intro.duration:1}" value="${intro.time}" step="0.1" ${canSeek?'':'disabled'}><span>${stamp(intro.duration)}</span></div>
            ${primary('pauseFilm',intro.ended?'Chiếu lại':intro.paused?'Phát':'Tạm dừng')+button('sound',intro.muted?'Bật tiếng':'Tắt tiếng')+button('finish','Kết thúc')}
          </div>`;
          return;
        }
        hud.innerHTML=`<div class="hudTop"><div><h2>${movie(currentTicket().snapshot.film)}</h2><p>Đoạn mở đầu mô phỏng · ${C.titleRoom(p.room)} · Ghế ${p.seat}</p></div>${button('stopFilm',ic('back')+'Quay lại')}</div>
        <div class="hudBottom centered"><span id="timeline">${Math.floor(intro.time)} / 16 s</span>${button('pauseFilm',intro.ended?'Chiếu lại':intro.paused?'Tiếp tục':'Tạm dừng')}${primary('finish','Kết thúc')}</div>`;
        return;
      }
      hud.innerHTML=`<div class="hudTop"><div><h2>${C.titleRoom(p.room)} · Ghế ${p.seat}</h2><p>Kéo để nhìn quanh · Cuộn để thu phóng</p></div>${button('povBack',ic('back')+'Quay lại')}</div>
        <div class="hudBottom line centered">${button('hideCrowd',ic('people')+(p.crowd?'Ẩn khách':'Hiện khách'))+button('centerEye',ic('recenter'),'','soft','aria-label="Nhìn thẳng"')+button('power',ic('projector')+(lightsOn()?'Tắt máy chiếu':'Bật máy chiếu'))}
        ${seat&&!admin?primary('payment','Đặt vé'):playingFromSeat()?(validClips(C.filmBy(d,filmId)).length?primary('trailer',ic('play')+'Xem trailer',filmId):'')+button('startFilm','Chiếu mở đầu')+button('localMovie',ic('screen')+'Video từ máy')+button('finish','Kết thúc'):''}</div>`;
    }else if(seat){
      const s=show(seat.id),a=C.availability(d,s.id);
      const n=seat.selected.length,isUnlock=seat.selected.some(x=>a.locked.includes(x));
      const label=admin?'Quản lý ghế':'Chọn ghế';
      hud.innerHTML=`<div class="hudTop"><div><h2>${label} · ${movie(s.film)}</h2><p>${info(s)} · ${C.money(C.ticketPrice(d,s))}/vé${C.vipRoom(s.room)?' (gồm '+C.money(C.vipFee(d))+' phụ thu)':''}</p></div>${button('seatsBack',ic('back')+'Lịch chiếu')}</div>
        <div id="mapLegend"><span class="${C.vipRoom(s.room)?'goldLegend':''}">${C.vipRoom(s.room)?'Ghế ngả VIP':'Ghế thường'}</span><span>Đang chọn</span><span>Đã bán</span><span>Khóa</span></div>
        <div id="markers">${seatsButtons(s,a)}</div>
        <div class="hudBottom">
        ${admin?'':`<div class="line suggestion"><select id="count" aria-label="Số ghế liền nhau">${Array.from({length:C.rooms[s.room-1].cols/2},(_,i)=>option(i+1,(i+1)+' ghế',seat.count)).join('')}</select>${button('suggest',ic('stars')+'Gợi ý ghế')}</div>`}
        <div class="selection"><b>${n?(n<6?seat.selected.join(', '):n+' ghế'):'Chưa chọn ghế'}</b><span>${admin?(n?(isUnlock?'Ghế đang khóa':'Ghế còn trống'):'Chọn ghế trống hoặc ghế khóa'):C.money(C.quote(d,s,seat.selected).total)}</span></div>
        <div class="line">${button('eyes',ic('eye')+'Xem từ ghế','','soft',n?'':'disabled')+primary(admin?'lock':'payment',admin?(isUnlock?'Mở khóa':'Khóa ghế'):'Đặt vé','',!n)}</div></div>`;
    }
  }
  function seatsButtons(s,a){
    return C.seatsOf(s.room).map(q=>{
      const kind=P.typeOf(d,s.room,q),sold=a.sold.includes(q),locked=a.locked.includes(q),on=seat.selected.includes(q);
      return button('seat',q,q,'seat '+'type-'+kind+' '+(kind==='vip'?'vipSeat ':'')+(on?'chosen':sold?'sold':locked?'locked':''),`title="${P.tiers[kind]} · ${C.money(C.quote(d,s,[q]).total)}" aria-label="Ghế ${q}, ${P.tiers[kind]}${sold?', đã bán':locked?', khóa':''}" aria-pressed="${on}" ${P.closedSeats(d,s.room).includes(q)||sold||locked&&!admin?'disabled':''}`);
    }).join('');
  }
  function resetScene(i=zone()){
    seat=pov=null;updateHud();go(i);
  }
  function choose(id){
    const s=show(id);if(!admin&&C.salePause(d,s))throw Error(C.salePause(d,s));focusShow(s);
    seat={id,selected:[],count:1,grade:"all",extra:C.vipFee(d),price:s.price,signature:[s.film,s.room,s.day,s.time].join('|')};
    pov=null;close();updateHud();go(s.room);
  }
  function toggleSeat(q){
    const a=C.availability(d,seat.id),v=seat.selected;
    if(v.includes(q))v.splice(v.indexOf(q),1);
    else{
      if(a.sold.includes(q)||(!admin&&a.locked.includes(q)))throw Error('Không thể chọn ghế này.');
      if(v.length&&admin&&a.locked.includes(q)!==a.locked.includes(v[0]))throw Error('Chọn các ghế cùng trạng thái để khóa hoặc mở khóa.');
      if(!admin&&v.length>=8)throw Error('Bạn có thể chọn tối đa 8 ghế một lần.');
      v.push(q);
    }
    const focus=document.activeElement?.dataset?.key;
    updateHud();redraw();
    if(focus)hud.querySelector('.seat[data-key="'+q+'"]')?.focus({preventScroll:true});
  }
  function playingFromSeat(){return !!(pilot?.walker.seated&&!seat);}
  function preview(){
    const {room,seat:q}=playingFromSeat()?pilot.walker.target:{room:show(seat.id).room,seat:seat.selected.at(-1)};
    if(!q)throw Error('Hãy chọn ghế trước.');
    const p=C.seatPosition(room,q);
    pov={room,seat:q,eye:[p.x,p.y+1.69,p.z-.23],target:[C.roomX(room),2.18,DOOR-12],yaw:0,tilt:0,zoom:1,crowd:people};
    updateHud();redraw();
  }
  function step(dt){
    if(document.hidden||desk.open||trailers.open||el('helpDialog').open)return;
    if(pov?.intro){
      if(pov.intro.step(dt))updateHud();
      if(pov.intro.local){
        el('timeline').textContent=stamp(pov.intro.time);
        const seek=el('seekVideo');
        if(!seek.matches(':active')&&!seek.disabled)seek.value=pov.intro.time;
      }else el('timeline').textContent=Math.floor(pov.intro.time)+' / 16 s';
    }else if(!paused&&people)clock+=dt*speed;
    if(playing()&&!team.open&&!conversation.open)pilot.joystickStep(dt);
  }
  function frame(w,h,dt=0){
    if(pov)return null;
    if(conversation.open)return conversation.camera(w,h);
    if(playing()){
      const p=pilot.walker;
      if(pilot.riding){
        pilot.lens=rideLens(w,h,pilot.transit);groups=[];
        return p.camera(w,h);
      }
      const titles=C.rooms.filter(r=>p.outside||roomFloor(r.id)===p.level).map(r=>d.shows.find(s=>s.id===active[r.id])||d.shows.find(s=>s.room===r.id&&s.day===day)||d.shows.find(s=>s.room===r.id)).filter(Boolean).map(s=>C.filmBy(d,s.film)?.title).filter(Boolean);
      const place=p.inside?'Trong phòng':p.outside?'Ngoài rạp':p.upper?'Sảnh kính · Tầng '+p.level:'Sảnh chính · Tầng 1';
      if(venue!==place||pilot.busy){arrival=clock;venue=place;}
      groups=people&&!pilot.busy&&!pilot.admission.line&&!pilot.admission.crossing?visitors(clock-arrival,p,density,titles,pilot.order?.checked?pilot.name:''):[];
      if(pilot.behind)pilot.lensFrame={w,h,dt};
      else{
        pilot.arm=null;pilot.extending=false;
        pilot.lens=pilot.first?atEye(pilot.walker,w,h):null;
      }
      return pilot.walker.camera(w,h);
    }
    if(seat){
      const r=show(seat.id).room,room=C.rooms[r-1];
      const y0=el('mapLegend').getBoundingClientRect().bottom-hud.getBoundingClientRect().top+5;
      const y1=h-hud.querySelector('.hudBottom').offsetHeight-(h<470?9:24);
      const scale=Math.max(12,Math.min((w-15)/(room.cols+(room.cols===8?2.8:2.3)),(y1-y0)/(room.rows*1.35+.55),92));
      return {x:C.roomX(r),y:1.05+(room.rows-1)*.0725,z:DOOR-1.04-3*C.rowPitch,yaw:0,pitch:1.11,scale,cx:w/2,cy:(y0+y1)/2,overview:0};
    }
    return null;
  }
  function overlay(view,pose){
    if(pov)return;
    if(conversation.open){conversation.tags(view,pilot);return;}
    if(playing()){
      if(pilot.riding){pilot.bubbles.hidden=true;return;}
      pilot.overlay(view,pose,view.w,view.h);
      const p=pilot.walker;
      const eye=pilot.lens||view;
      const visible=showBubbles(pilot.bubbles,pilot.chatOn?groups:[],p,eye,pilot.crowd);
      remember(threads,visible,venue);
      return;
    }
    if(seat){
      const key=[pose.cx,pose.cy,pose.scale].join();
      if(key===lastKey)return;lastKey=key;
      const size=Math.max(13,Math.min(44,pose.scale*.79)),map=el('markers');
      map.style.setProperty('--seatSize',size+'px');
      const s=show(seat.id);
      for(const b of map.children){
        const p=C.seatPosition(s.room,b.dataset.key);
        const [x,y]=view.at(p.x,p.y+.83,p.z+.12);
        b.style.left=(x-size/2)+'px';b.style.top=(y-size/2)+'px';
      }
    }
  }
  function actorBatch(detail,view,inspection=0,shopCut=false){
    syncSlip(playing()?pilot.walker.level:inspection);
    if(playing()&&pilot.riding)return drawRide(batch,pilot.transit,detail);
    let audience=occupants;
    if(pilot?.walker.inside&&pilot.order&&pilot.walker.inside===pilot.order.snapshot.room){
      const room=pilot.walker.inside,free=C.availability(d,pilot.order.show).free;
      const seats=free.filter(q=>Number(q[1])>1&&['B','C','D','E','F'].includes(q[0]));
      const extras=[.25,.7,.92].map((v,i)=>({seat:seats[Math.floor(v*seats.length)],id:44+i,room})).filter((t,i,a)=>t.seat&&a.findIndex(k=>k.seat===t.seat)===i);
      audience=occupants.concat(extras);
    }
    return renderPeople(batch,{site,inspection,shopCut,picking:seat?show(seat.id).room:0,guests:playing()&&!conversation.open?groups:[],view:first()?null:view,pilot:playing()?pilot:null,doors:!seat,time:clock,people:pov?pov.crowd:people,density,occupants:audience,close:!!seat,pointOfView:pov,detail,
      partner:playing()?conversation.person(pilot):null,interview:conversation.open,
      controlled:playing()?{...pilot.body,carry:!conversation.open&&!pilot.walker.seated&&!pilot.walker.sequence?carried:''}:null,reserved:playing()?pilot.walker.target:null,playerTime:pilot?.walker.time,outside:showShell()});
  }
  function download(){
    const records=d.orders.filter(o=>!o.canceled&&o.snapshot.day===day);
    const field=x=>'"'+String(x).replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"';
    const lines=[['Mã vé','Ngày','Giờ','Phòng','Phim','Ghế','Số vé','Doanh thu (VND)','Bắp nước (VND)','Đã soát','Vé mẫu'],...records.map(o=>[o.code,day,o.snapshot.time,C.titleRoom(o.snapshot.room),C.filmBy(d,o.snapshot.film).title,o.seats.join(' '),o.seats.length,o.amount,o.foodAmount||0,o.checked?'Có':'Chưa',o.demo?'Có':'Không'])];
    lines[0].push('Ghế VIP','Ghế thường','Dịch vụ (VND)','Khách tại quầy');
    records.forEach((o,i)=>{const count=C.soldVIP(o);lines[i+1].push(count,o.seats.length-count,o.serviceAmount||0,o.buyer||'');});
    for(const o of d.snackOrders||[])if(o.day===day&&!o.canceled)lines.push([o.code,day,'','','Đơn lẻ','',0,o.amount,o.foodAmount,'','Không',0,0,o.serviceAmount||0,o.buyer||'']);
    for(const g of d.games||[])if(g.day===day)lines.push([g.code,day,'','Tầng '+g.level,g.pack,'',0,g.amount,0,'','Không',0,0,0,'']);
    const blob=new Blob(['\uFEFF'+lines.map(row=>row.map(field).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='SmartCinema-'+day+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  async function validate(key){
    const o=await change(v=>{const a=C.orderFor(v,key);if(+activeShift()?.post&&+activeShift().post!==a.snapshot.room)throw Error('Vé khác phòng trực.');return C.checkIn(v,key);},{kind:'check',key});
    focusShow(show(o.show));scanResult=o.code;open('scan');
  }
  function stopLocal(){
    if(pov?.intro?.local){pov.intro.dispose();pov.intro=null;}
  }
  el('localVideo').addEventListener('change',ev=>{
    const file=ev.target.files?.[0];ev.target.value='';
    if(!file||!pov||pov.intro||!playingFromSeat())return;
    if(!file.size||(file.type&&!file.type.startsWith('video/')&&!/\.(mp4|webm|m4v|mov|ogv)$/i.test(file.name))){note('Hãy chọn tệp video hợp lệ.');return;}
    if(!lightsOn())project();
    pov.yaw=pov.tilt=0;pov.zoom=1.18;
    const film=localFilm(file,pov.room,()=>{if(pov?.intro===film)updateHud();},redraw,msg=>{
      if(pov?.intro===film){act('stopFilm');note(msg);}
    });
    pov.intro=film;updateHud();redraw();film.start();
  });
  hud.addEventListener('input',ev=>{if(ev.target.id==='seekVideo'&&pov?.intro?.local)pov.intro.seek(ev.target.valueAsNumber);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pov?.intro?.local)pov.intro.pause();});
  window.addEventListener('pagehide',()=>{if(pov?.intro?.local){stopLocal();updateHud();redraw();}});
  function act(action,key){return runAction(action,key).catch(err=>note(err.message));}
  async function runAction(action,key){
    if(!ready()){note('Mô hình đang tải. Vui lòng thử lại sau giây lát.');return;}
    if(action.startsWith('op-'))return office.action(action.slice(3),key);
    if(action.startsWith('game-')&&page==='arcade'&&!admin&&!employee)return games.action(action.slice(5),key);
    if(menu[action]&&action!=='shift'){
      if(!office.roleCan(action))throw Error('Bạn chưa có quyền thực hiện tác vụ này.');
      if(action==='schedule')filter=0;
      if(action==='scan')scanResult='';
      if(action==='movies')office.resetDraft();
      return open(action);
    }
    if(['auto','newShow','manageSeats','manageRoom','lock','remove','deleteShow','editShow','filmShow'].includes(action)&&!office.roleCan('schedule'))return;
    if(action==='scanThis'&&!office.roleCan('scan')||action==='export'&&!office.roleCan('reports'))return;
    switch(action){
      case 'clockSet':if(playing()&&page==='clock'&&!pilot.walker.inside&&!pilot.admission.line&&!pilot.admission.crossing){
        if(key==='real')showClock.sync();else showClock.restart();
        close();pilot.updatePrompts();redraw();
      }break;
      case 'closeDesk':close();break;
      case 'gallery':open('gallery');break;
      case 'arcadeRoute':if(admin)open('games');else if(employee)open('shift');else if(playing()&&['rest','arcade'].includes(pilot.walker.current))open('arcade');else guideTo('arcade');break;
      case 'arcade':if(admin)open('games');else if(employee)open('shift');else if(playing()&&['rest','arcade'].includes(pilot.walker.current)){games.reset();open('arcade');}else guideTo('arcade');break;
      case 'playNow':launchPlayer();break;
      case 'visitPark':guideTo('parking');break;
      case 'reviews':if(playing())open('reviews');break;
      case 'toggleGuide':pilot.command('guide');open('map',true);break;
      case 'pickType':case 'pickBay':case 'leaveVehicle':case 'takeVehicle':{
        const message=lot.act(action,key,pilot);
        if(action==='takeVehicle')close();else open('park',true);
        if(message)note(message);redraw();break;
      }
      case 'staff':setRole(false,true);launchPlayer();open('shift');break;
      case 'quickChat':{
        if(admin)return;
        const k=zone()===facility+3?'food':zone()===facility+1?'gate':'kiosk';
        guideTo(postFor(k,selectedFloor()),true);break;
      }
      case 'shift':if(employee||admin)open('shift');break;
      case 'shiftGo':if(employee){
        guideTo(key,true);
      }break;
      case 'serviceStep':if(employee&&baseKey(activeShift()?.post)==='food'||admin){
        const [ref,id,step]=key.split('/');
        await change(v=>{
          const task=[...v.orders,...v.snackOrders||[]].find(o=>o.code===ref)?.services?.find(t=>t.id===id);
          if(employee&&!handles(W.onDuty(v,staffId)?.post,task))throw Error('Phiếu thuộc quầy khác.');
          return C.serviceStep(v,ref,id,+step);
        },{kind:'serviceStep',key:ref,id,step:+step});open('shift',true);note('Đã cập nhật phiếu '+ref+'.');
      }break;
      case 'removeMeal':if(!processing){delete basket[key];open('food',true);}break;
      case 'shelf':shelf=key;open('food');break;
      case 'snacks':shelf='combo';basket={};code=key||pilot?.code||'';open('food');break;
      case 'more':case 'less':
        if(processing)break;
        basket[key]=clamp((basket[key]||0)+(action==='more'?1:-1),0,action==='more'?Math.min(10,capacity(d,key)):10);
        open('food',true);break;
      case 'trackMeal':trackMeal(+key);break;
      case 'prepare':case 'handOver':case 'collect':await serveMeal(action,+key);break;
      case 'bundle':case 'snackBuy':await buyMeal(action,key);break;
      case 'playerTicket':{
        if(pilot?.admission.line||pilot?.admission.crossing)throw Error('Hãy rời hàng trước khi đổi vé.');
        const o=ticket(key);if(o.canceled)throw Error('Vé đã hủy.');
        if(pilot?.walker.inside&&(pilot.code!==key||pilot.walker.seated&&el('mySeat')&&el('mySeat').value!==pilot.selectedSeat))throw Error('Hãy đứng lên và ra sảnh trước khi đổi vé hoặc ghế.');
        launchPlayer(o,el('mySeat')?.value);break;
      }
      case 'drive':if(playing()&&!desk.open)pilot.command(key);break;
      case 'route':if(pilot){close();pilot.command('go-'+key);}break;
      case 'look':{
        if(!looks[+key])return;
        profile=+key;pilot.profile=profile;pilot.walker.style=looks[profile];updateHud();open('avatar');break;
      }
      case 'switchPlayer':{
        if(pilot.walker.inside||pilot.admission.crossing)throw Error('Hãy mở cửa ra sảnh trước khi đổi vai.');
        const next=key==='admin',staff=key==='staff';
        if(next!==admin||staff!==employee){setRole(next,staff);removePlayer();launchPlayer();}
        else close();
        break;
      }
      case 'revise':close();pov=null;updateHud();redraw();break;
      case 'guest':if(admin||employee){setRole(false);go(-1);}else launchPlayer();break;
      case 'admin':setRole(true);open('stats');break;
      case 'zone':{
        const z=zone();
        if(employee){if([facility,facility+1,facility+3].includes(z))act('quickChat');else launchPlayer();break;}
        if(z===facility+3){admin?open('stats'):act('snacks','');}
        else if(z===facility+4){act('arcadeRoute');}
        else if(z===facility+2){setRole(true);open('stats');}
        else if(z===facility+1){scanResult='';open(admin?'scan':'orders');}
        else if(!admin)guideTo(postFor('kiosk',selectedFloor()));
        else {filter=z<facility?z:0;query='';allDates=true;genre='';limit=6;open('schedule');}
        break;
      }
      case 'trailer':watch(key);break;
      case 'closeTrailer':trailers.close();break;
      case 'backup':trailers.close();act(key==='intro'?'startFilm':'localMovie','');break;
      case 'genre':genre=key;limit=6;open('book');break;
      case 'allDays':allDates=true;limit=6;open('book');break;
      case 'moreFilms':limit+=8;open('book',true);break;
      case 'book':if(!atBoxOffice()){guideTo(postFor('kiosk',pilot?.walker.level||selectedFloor()));break;}
        pilot.align('kiosk');genre='';allDates=true;limit=6;filter=0;query='';smart=false;open('book');break;
      case 'orders':case 'sim':open(action);break;
      case 'date':if(page==='book'){allDates=false;limit=6;}day=key;scanResult='';refresh();open(page);break;
      case 'smart':smart=!smart;open('book');break;
      case 'choose':case 'manageSeats':choose(key);break;
      case 'seatsBack':{const r=show(seat.id).room;resetScene(r);open(admin?'schedule':'book');break;}
      case 'seat':toggleSeat(key);break;
      case 'suggest':{
        const q=C.suggestSeats(d,seat.id,seat.count,seat.grade);
        if(!q.length)throw Error('Không còn nhóm ghế liền nhau phù hợp. Hãy chọn ít ghế hơn.');
        seat.selected=q;updateHud();redraw();break;
      }
      case 'lock':{
        const lock=!show(seat.id).locked.includes(seat.selected[0]);
        await change(v=>C.blockSeats(v,seat.id,seat.selected,lock),{kind:'lock',key:seat.id,seats:seat.selected,lock});
        seat.selected=[];updateHud();redraw();note(lock?'Đã khóa ghế.':'Đã mở khóa ghế.');break;
      }
      case 'eyes':preview();break;
      case 'localMovie':if(pov&&!pov.intro&&playingFromSeat())el('localVideo').click();break;
      case 'sound':if(pov?.intro?.local)pov.intro.mute();break;
      case 'startFilm':{
        if(!lightsOn())project();
        pov.yaw=pov.tilt=0;pov.zoom=.86;
        pov.intro=opening(C.filmBy(d,currentTicket().snapshot.film),pov.room);
        updateHud();redraw();break;
      }
      case 'pauseFilm':
        if(pov.intro.local){pov.intro.toggle();break;}
        if(pov.intro.ended){act('startFilm');break;}
        pov.intro.paused=!pov.intro.paused;updateHud();redraw();break;
      case 'stopFilm':stopLocal();pov.intro=null;pov.zoom=1;updateHud();redraw();break;
      case 'povBack':pov=null;updateHud();redraw();break;
      case 'hideCrowd':pov.crowd=!pov.crowd;updateHud();redraw();break;
      case 'power':project();updateHud();break;
      case 'centerEye':pov.yaw=pov.tilt=0;pov.zoom=1;redraw();break;
      case 'payment':priceOpts={};open('payment');break;
      case 'buy':{
        if(!atBoxOffice())throw Error('Hãy tới quầy vé ở một trong ba tầng để mua vé.');
        const o=await change(v=>{
          const s=C.showBy(v,seat.id);
          if(!s||[s.film,s.room,s.day,s.time].join('|')!==seat.signature)throw Error('Suất chiếu vừa thay đổi. Vui lòng chọn lại.');
          return C.purchase(v,seat.id,seat.selected,{price:seat.price,extra:seat.extra,...priceOpts,expected:due});
        },{kind:'buy',key:seat.id,seats:seat.selected,signature:seat.signature,values:{price:seat.price,extra:seat.extra,...priceOpts,expected:due}});
        code=o.code;syncPilot(o);resetScene(o.snapshot.room);open('ticket');break;
      }
      case 'ticket':code=key;open('ticket');break;
      case 'request':code=key;open('request');break;
      case 'void':open('void');break;
      case 'cancelTicket':if(remote)throw Error('Cần gửi yêu cầu cho quản lý.');change(v=>C.cancelOrder(v,key));syncPilot();if(playing())pilot.updatePrompts();open('orders');note('Đã hủy vé, ghế đã được mở lại.');break;
      case 'rate':await change(v=>C.review(v,code,+key),{kind:'rate',key:code,score:+key});open('ticket',true);note('Đã lưu đánh giá '+key+' sao.');break;

      case 'finish':{
        stopLocal();
        if(playingFromSeat()){code=pilot.code;pov=null;updateHud();redraw();open('ticket');}
        else if(pilot)atStation('exit');else resetScene();
        break;
      }
      case 'manageRoom':filter=+key;open('schedule');break;
      case 'schedule':filter=0;open('schedule');break;
      case 'scan':scanResult='';open('scan');break;
      case 'scanThis':await validate(key);break;
      case 'auto':{
        const n=await change(v=>{if(!v.days.includes(day))v.days.push(day);return C.fillDay(v,day);},{kind:'auto',day});
        filter=0;open('schedule');note(n?'Đã thêm '+n+' suất chiếu.':'Các khung giờ tự động đều đã kín.');break;
      }
      case 'newShow':case 'filmShow':draftSlot=null;chosenFilm=+key||1;editId='';open('editShow');break;
      case 'editShow':editId=key;open('editShow');break;
      case 'remove':open('remove');break;
      case 'deleteShow':await change(v=>C.removeShow(v,key),{kind:'deleteShow',key});open('schedule');note('Đã xóa suất.');break;
      case 'export':if(remote)return team.report('csv',day,office.range());
        if(page==='reports'){
          const data=summarize(d,day,office.range(),office.samples());
          O.exportTable('SmartCinema-'+data.prefix,Object.entries(data.tables).flatMap(([name,rows])=>[[name],...rows,[]]));
        }else download();break;
      case 'people':people=!!+key;open('sim');break;
      case 'density':people=true;density=+key;open('sim');break;
      case 'speed':paused=!+key;if(!paused)speed=+key;open('sim');break;
    }
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('button[data-act]');
    if(!b||b.disabled)return;
    const name=b.dataset.act;
    if(performance.now()-lastAction<220&&name==='buy')return;
    if(name==='buy')lastAction=performance.now();
    const run=()=>{if(!b.isConnected)return;try{return act(name,b.dataset.key||'');}catch(err){note(err.message);}};
    if(navigator.locks&&['buy','snackBuy','bundle','collect','handOver','prepare','game-pay','game-stop','scanThis','cancelTicket','lock','op-saveGrid','op-punchIn','game-add'].includes(name))navigator.locks.request(KEY,run);else run();
  });
  desk.addEventListener('input',e=>{
    if(e.target.closest('#offer'))calculate();
    if(e.target.id==='search'){limit=6;query=e.target.value;el('results').innerHTML=movieList();}
  });
  async function readPicture(input){
    const file=input.files[0];if(!file)return;
    const qr=input.id==='scanPhoto',limit=qr?1350:480;
    if(file.size>12000000||!file.type.startsWith('image/'))throw Error('Chọn ảnh dung lượng dưới 12 MB.');
    const submit=input.form?.querySelector('[type=submit]');if(submit)submit.disabled=true;
    try{
      const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),g=canvas.getContext('2d');
      if(!input.isConnected){bitmap.close();return;}
      const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      if(qr){
        if(!office.roleCan('scan'))return;
        if(!window.jsQR)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.onload=resolve;s.onerror=()=>reject(Error('Không nạp được bộ đọc QR.'));s.src='./lib/jsQR.js';document.head.append(s);});
        const found=window.jsQR(g.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
        if(!found?.data)throw Error('Không đọc được mã. Hãy chụp rõ cả bốn góc hoặc nhập mã vé.');
        if(input.isConnected&&page==='scan'&&office.roleCan('scan'))await validate(found.data);
      }else{
        const url=canvas.toDataURL('image/jpeg',.79);input.form.elements.uploaded.value=url;input.form.elements.poster.value='';
        el('photoProof').innerHTML=poster({poster:url});
      }
    }finally{if(submit)submit.disabled=false;input.value='';}
  }
  document.addEventListener('change',e=>{
    if(['uploadPoster','scanPhoto'].includes(e.target.id))readPicture(e.target).catch(err=>note(err.message));
    if(e.target.id==='snackTicket'){code=e.target.value;if(!code)delete basket.help;open('food',true);}
    if(e.target.id==='roomFilter'){filter=Number(e.target.value);open(page);}
    if(e.target.id==='genre')act('genre',e.target.value);
    if(e.target.id==='count'&&seat)seat.count=+e.target.value;
  });
  desk.addEventListener('submit',async e=>{
    e.preventDefault();
    const values=Object.fromEntries(new FormData(e.target));
    try{
      const k=e.target.dataset.form;
      if(remote&&k!=='validate'&&Number(e.target.dataset.version)!==d.version)throw Error('Dữ liệu vừa thay đổi. Mở lại biểu mẫu trước khi lưu.');
      if(k==='request'){
        await change(v=>requestApproval(v,code,values.kind,values.reason),{kind:'request',key:code,values});
        open('ticket');note('Đã gửi quản lý. Ghế vẫn được giữ cho đến khi duyệt.');return;
      }
      if(k?.startsWith('op-'))return await office.commit(k.slice(3),e.target.dataset.ref,values);
      if(k==='validate'?!office.roleCan('scan'):!office.roleCan('schedule'))throw Error('Thiếu quyền thao tác.');
      switch(k){
        case 'vip':await change(v=>C.setVipFee(v,+values.vip),{kind:'vip',key:values.vip});open('stats',true);note('Đã cập nhật phụ thu VIP.');break;
        case 'show':{
          const updated=await change(v=>{
            if(!v.days.includes(values.day))v.days.push(values.day);
            return C.setShow(v,{...values,id:editId||undefined,film:+values.film,room:+values.room,price:+values.price});
          },{kind:'show',values,key:editId});
          focusShow(updated);filter=0;open('schedule');note('Đã lưu suất chiếu.');break;
        }
        case 'film':change(v=>C.createFilm(v,{...values,duration:+values.duration}));open('movies');note('Đã thêm phim vào danh mục.');break;
        case 'validate':await validate(values.code);break;
      }
    }catch(err){note(err.message);}
  });
  window.addEventListener('storage',e=>{
    if(e.key===lotKey){lot.update(e.newValue,pilot);if(page==='park'||page==='map')open(page,true);redraw();return;}
    if(remote||e.key!==KEY||!local)return;
    const incoming=read();if(!incoming||incoming.version<=d.version)return;
    d=incoming;refresh();if(pilot){if(!employee&&!admin)syncPilot();if(playing())pilot.updatePrompts();}
    if(seat){close();resetScene(0);open(admin?'schedule':'book');note('Dữ liệu đã thay đổi ở thẻ khác. Chọn lại suất để cập nhật ghế.');}
    else if(page==='halls'&&cleanupView?.update&&el('hallView')&&C.showBy(d,el('hallView').dataset.show))cleanupView.update(hallData(el('hallView')));
    else if(page&&!['newFilm','editShow'].includes(page))open(page,true);
    redraw();
  });
  return {
    get intro(){return pov?.intro;},get special(){return special();},get dialog(){return team.open||desk.open||conversation.open||trailers.open;},get pov(){return !!pov;},
    notify:note,get seating(){return !!seat&&!pov;},get tracking(){return playing()&&pilot.moving;},
    get animated(){if(trailers.open)return false;if(conversation.open)return !document.hidden&&conversation.moving;if(pov?.intro)return !document.hidden&&!desk.open&&!pov.intro.paused&&!pov.intro.ended;
      return !document.hidden&&!desk.open&&!el('helpDialog').open&&!pov&&!seat&&((people&&!paused)||playing()&&pilot.moving);},
    step,frame,overlay,actorBatch,updateZone,
    get upper(){return seat?roomFloor(show(seat.id).room)>1:pov?roomFloor(pov.room)>1:playing()&&pilot.walker.level>1;},get outside(){return showShell();},get playing(){return playing();},key(e){if(playing())pilot.key(e);},
    tap(x,y,pose){if(playing())pilot.tap(x,y,pose);},
    get first(){return first();},
    eye(w,h){
      if(first())return resizedLens(pilot.lens,w,h);
      return seatCamera(w,h,pov.eye,pov.target,pov.yaw,pov.tilt,pov.zoom);},
    look(dx,dy,device){if(playing()&&!conversation.open)pilot.look(dx,dy,device);else if(pov){pov.yaw=clamp(pov.yaw-dx*.002,-1.18,1.18);pov.tilt=clamp(pov.tilt+dy*.002,-.54,.6);redraw();}},
    zoom(f){if(playing())pilot.zoom(f);else if(pov){pov.zoom=clamp(pov.zoom*f,.7,2.1);redraw();}},
    back(){if(special())act(pov?.intro?'stopFilm':pov?'povBack':seat?'seatsBack':'finish');}
  };
}
