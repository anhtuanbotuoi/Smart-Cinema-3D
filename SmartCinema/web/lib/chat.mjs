import {Conversation} from './dialogue.mjs';
import {counters,positionAt,personAt,stageView} from './cast.mjs';
import {camera,cpuRenderer} from '../engine.mjs';
import {Ensemble} from './people.mjs';
import {money} from './cinema.mjs';
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const dialog=document.getElementById('conversation');
const pick=id=>dialog.querySelector('#'+id);
let speak=false;
const synth=window.speechSynthesis;
const localVoice=()=>synth?.getVoices().find(v=>v.localService&&/^vi([-_]|$)/i.test(v.lang));
function narrate(line){
 if(!speak||!line||!synth)return;
 const voice=localVoice();
 if(!voice)return;
 synth.cancel();const part=new SpeechSynthesisUtterance(line.replaceAll('₫',' đồng'));
 part.voice=voice;part.lang=voice.lang;part.rate=1;synth.speak(part);
}
let portrait;
function face(person){
 if(!portrait){
   const blank={groups:[{name:'film',parts:[],start:0,end:0}],vCount:0};
   portrait={body:new Ensemble(),draw:cpuRenderer(blank,{data:[],width:1,height:1})};
 }
 const {body,draw}=portrait;
 body.begin();body.actor({...person,x:0,y:0,z:0,dir:Math.PI-.16},0,2);body.finish();
 const pixels=draw(camera(136,136,{x:0,y:1.619*body.size,z:0,yaw:0,pitch:.06,scale:146}),{actors:body,film:true});
 pick('face').getContext('2d').putImageData(new ImageData(pixels,136,136),0,0);
}
export function createChat({read,change,onAction,redraw}){
 let active=null,talkUntil=0,serial=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const turns={kiosk:0,food:0,gate:0};
 for(const o of read().orders){if(o.buyer)turns.kiosk++;if(o.scannedByStaff)turns.gate++;}
 turns.food=(read().snackOrders||[]).filter(o=>o.buyer).length;
 function end(){
   if(!active)return;
   if(speak)synth?.cancel();
   active=null;dialog.close();dialog.innerHTML='';
   document.body.classList.remove('conversing');redraw();
 }
 function dispatch(action,data){
   if(!active)return;
   const {station,employee,ticket,result}=active;
   if(action==='issued'||action==='checked'){
     if(employee)turns[station]++;
     onAction(action,data);return;
   }
   if(action==='next'||action==='reset'){
     if(action==='next'&&!result)turns[station]++;
     start(station,employee,ticket,active.level);return;
   }
   end();if(action!=='close')onAction(action,data);
 }
 function start(station,employee,ticket,level=1){
   if(!counters[station])return;
   active=new Conversation({read,change,onAction:dispatch,station,employee,turn:turns[station],ticket,level});
   const {counter,person}=active;
   document.body.classList.add('conversing');
   dialog.innerHTML=`<div id="pairTags" aria-hidden="true"><span id="selfTag">Bạn</span><span id="partnerTag">${esc(person.name)}</span></div>
    <div class="talkPane">
      <div class="chatHead"><canvas id="face" width="136" height="136" aria-hidden="true"></canvas>
       <div><h2 id="talkName">${esc(person.name)}</h2><p>${employee?'Khách hàng':'Nhân viên'} · ${counter.label} · Tầng ${level}</p></div>
       <button class="circle" id="speech" title="Đọc lời thoại" aria-label="Đọc lời thoại" aria-pressed="${speak}">${icon('voice')}</button>
       <button class="circle" id="leaveChat" aria-label="Đóng hội thoại">${icon('x')}</button>
      </div>
      <div id="history" role="log" aria-label="Lịch sử trò chuyện" aria-live="polite"></div>
      <div id="receipt" hidden></div>
      <div id="answers" role="group" aria-label="Chọn lời đáp"></div>
      <div id="textHint" role="status" hidden></div>
      <form id="replyForm"><input type="text" aria-label="Nhập câu trả lời" maxlength="150" id="replyText" autocomplete="off" placeholder="Nhập từ khóa hoặc chọn câu trên"><button type="submit">Gửi</button></form>
      <small class="chatFoot">Hội thoại mô phỏng · Không thu tiền thật</small>
    </div>`;
   if(!dialog.open)dialog.showModal();
   face(person);render(true);
 }
 function info(text=''){
   const hint=pick('textHint');hint.textContent=text;hint.hidden=!text;
 }
 function render(first=false){
   const a=active;if(!a)return;
   const log=pick('history'),count=log.childElementCount;
   for(const msg of a.messages.slice(count)){
     const p=document.createElement('p');p.className=msg.mine?'byMe':'byThem';p.textContent=msg.text;log.append(p);
   }
   const receipt=pick('receipt'),summary=a.summary;
   receipt.hidden=!summary.length;
   if(summary.length){
     const amount=a.result?.amount??a.total;
     receipt.innerHTML='<div><strong>'+(a.result?'Đã xác nhận':'Đơn đang chọn')+'</strong><b>'+money(amount)+'</b></div>'+summary.map(v=>'<p>'+esc(v)+'</p>').join('');
   }
   const replies=pick('answers');serial++;
   replies.innerHTML=a.choices.map((o,i)=>`<button data-option="${i}" data-serial="${serial}" class="answer ${o.kind}">${esc(o.label)}</button>`).join('');
   replies.scrollTop=0;info(a.hint);
   log.scrollTop=log.scrollHeight;
   if(first)pick('leaveChat').focus({preventScroll:true});
   if(count<a.messages.length){
     const last=a.messages.at(-1);
     talkUntil=performance.now()+Math.min(4900,700+last.text.length*36);
     if(!last.mine)narrate(last.text);
   }
   redraw();
 }
 async function answer(i,text){
   const current=active;if(!current)return;
   if(current.waiting)return;
   const r=text!==undefined?current.type(text):current.choose(i);
   if(r?.then)await r;
   if(current===active){pick('replyText').value='';render();}
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();end();});
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||!active)return;
   if(b.id==='leaveChat'){end();return;}
   if(b.id==='speech'){
     if(!localVoice()){info('Máy này chưa có giọng tiếng Việt ngoại tuyến. Bạn vẫn có thể dùng hội thoại bằng chữ.');return;}
     speak=!speak;b.setAttribute('aria-pressed',String(speak));info();
     if(speak)narrate(active.messages.at(-1)?.text);else synth.cancel();
   }else if(b.dataset.option!==undefined&&+b.dataset.serial===serial)answer(+b.dataset.option);
 });
 dialog.addEventListener('submit',e=>{e.preventDefault();const line=pick('replyText').value.trim();if(line)answer(0,line);});
 return {get open(){return !!active;},start,end,
   get moving(){return !!active&&!reduced.matches&&performance.now()<talkUntil+150;},
   camera(w,h){if(active)return stageView(active.station,w,h,active.level);},
   tags(view,pilot){
     if(!active)return;
     const label=(id,p)=>{const [x,y]=view.at(p.x,p.y+2.28,p.z),b=pick(id);b.style.left=x+'px';b.style.top=Math.max(32,y)+'px';};
     label('selfTag',pilot.walker);label('partnerTag',positionAt(active.station,!active.employee,active.level));
   },
   person(pilot){
     if(!pilot||pilot.admin||pilot.walker.seated||pilot.walker.sequence)return null;
     const station=active?.station||pilot.walker.current;
     if(!counters[station])return null;
     const p=positionAt(station,!pilot.employee,pilot.walker.level);
     if(!active&&Math.hypot(pilot.walker.x-p.x,pilot.walker.z-p.z)<.76)return null;
     const speaking=active&&!reduced.matches&&performance.now()<talkUntil;
     return {...p,...(active?.person||personAt(station,pilot.employee,turns[station],pilot.walker.level)),
        action:speaking?.4+.3*Math.sin(performance.now()*.006):.12,
        speaking:speaking?Math.abs(Math.sin(performance.now()*.021)):0};
   }
 };
}
