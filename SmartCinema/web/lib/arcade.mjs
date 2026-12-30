import {dateKey,logAction,money} from './cinema.mjs';
import {solids} from './architecture.mjs';
import {must,num} from './policy.mjs';
export const games={claw:{name:'Gắp gấu',price:10000},punch:{name:'Máy đấm',price:5000}};
export const cabinet=(d,k,l)=>({price:games[k].price,closed:false,...d.machines?.[k+l]});
export const credit=d=>d.wallet??100000;
export const plays=d=>d.games||[];
export const unfinished=d=>plays(d).find(g=>g.result===null);
export function setMachine(d,k,l,price,closed){
 must(Object.hasOwn(games,k)&&num(l,1,3)&&num(price,1000,1000000),'Kiểm tra tầng, máy và giá mỗi lượt.');
 (d.machines??={})[k+l]={price,closed};
 logAction(d,'Cấu hình máy',games[k].name+' · Tầng '+l+' · '+money(price)+(closed?' · Bảo trì':' · Mở'));
}
export function addCredit(d,value){
 must([20000,50000,100000].includes(value)&&credit(d)+value<=1000000,'Số dư tối đa 1 triệu đồng.');
 d.wallet=credit(d)+value;
 logAction(d,'Nạp ví trò chơi mô phỏng',money(value));
}
export function pay(d,k,level,expected,id){
 must(Object.hasOwn(games,k)&&num(level,1,3)&&id&&!plays(d).some(g=>g.code===id),'Mã lượt chơi không hợp lệ hoặc đã dùng.');
 must(!unfinished(d),'Bạn có một lượt đang chơi. Hãy tiếp tục lượt này.');
 const m=cabinet(d,k,level);
 must(!m.closed&&m.price===expected&&num(m.price,1000,1000000),'Máy đang bảo trì hoặc vừa thay đổi giá. Vui lòng kiểm tra lại.');
 must(credit(d)>=m.price,'Ví trò chơi không đủ tiền. Hãy nạp thêm tiền mô phỏng.');
 const receipt={code:id,day:dateKey(),at:Date.now(),level,kind:k,pack:games[k].name,amount:m.price,result:null,target:[15,32,50,68,85][Math.floor(Math.random()*5)]};
 d.wallet=credit(d)-m.price;(d.games??=[]).unshift(receipt);
 logAction(d,'Thu phí trò chơi',receipt.code+' · '+receipt.pack+' · Tầng '+level+' · '+money(receipt.amount));
 return receipt;
}
export function settle(d,id,value){
 const g=unfinished(d);
 must(g&&g.code===id&&Number.isFinite(value)&&value>=0&&value<=100,'Lượt chơi đã kết thúc hoặc không hợp lệ.');
 g.result=g.kind==='claw'?(Math.abs(g.target-value)<7?'Gắp trúng gấu!':'Trượt mất rồi!'):Math.round(999-Math.min(999,Math.abs(50-value)*19.98))+' điểm';
 g.finished=Date.now();g.stop=value;
 logAction(d,'Kết quả trò chơi',id+' · '+g.result);
 return g;
}
export function cabinets(b,level,states={}){
 const {box,digit}=solids(b),z=4.85,h=level>1?.21:.16;
 for(const [i,x] of [31.88,34.06].entries()){
   const k=i?'punch':'claw',dark='#172238',c=states[k+(level||1)]?.closed?'#71757e':i?'#ff543e':'#f65eae';
   box(x,h+.11,z,1.9,.23,1.1,dark);box(x,h+.24,z,1.89,.056,1.11,c);
   box(x,h+1.51,z+.45,1.8,2.58,.16,dark);
   box(x,h+2.69,z,1.91,.42,1.21,c);
   box(x,h+2.7,z-.62,1.69,.29,.04,dark);
   for(let j=-4;j<=4;j++)box(x+j*.17,h+2.7,z-.65,.091,j%2?.084:.16,.035,'#fff5b0');
   if(!i){
     box(x,h+.592,z,1.86,.69,1.08,c);box(x,h+.52,z-.55,.76,.4,.06,dark);
     box(x,h+.9,z-.58,1.73,.134,.38,'#ffe2f5');
     for(const v of [-1,1]){box(x+v*.85,h+1.71,z-.43,.088,1.55,.12,'#8ff9ff');box(x+v*.85,h+1.71,z+.31,.095,1.55,.15,c);}
     box(x-.27,h+.998,z-.65,.07,.17,.06,dark);box(x-.27,h+1.1,z-.65,.14,.12,.14,c);box(x+.23,h+1.01,z-.65,.18,.09,.16,'#4fc4fc');
     box(x+.21,h+2.26,z,.038,.51,.04,'#ffdf81');
     for(const v of [-1,1]){box(x+.21+v*.08,h+2.04,z,.17,.07,.085,'#cee8ff');box(x+.21+v*.15,h+1.95,z,.07,.22,.1,'#cee8ff');}
     for(let j=0;j<4;j++){
       const m=x-.61+j*.407,y=h+1.29+.084*(j%2),s=['#ffc160','#9bdcff','#ffadcb','#81efbd'][j];
       box(m,y-.2,z,.32,.35,.23,s);box(m,y+.06,z,.36,.29,.31,s);
       for(const v of [-1,1]){box(m+v*.123,y+.215,z,.1,.109,.12,s);box(m+v*.065,y+.075,z-.164,.04,.04,.018,dark);}
       box(m,y,z-.166,.1,.06,.043,'#fff6d8');
     }
   }else{
     box(x,h+.72,z+.14,1.07,1.14,.69,c);box(x,h+.74,z-.22,.79,.69,.09,dark);
     for(let j=-1;j<2;j++)digit(0,x+j*.248,h+.75,z-.28,'#ffe16d');
     box(x,h+2.31,z-.278,.139,.354,.14,'#d5dbdf');
     for(const [a,w] of [[2.12,.34],[1.99,.54],[1.79,.69],[1.62,.55],[1.51,.34]])box(x,h+a,z-.28,w,.195,w,a===1.79?c:'#ac2837');
     for(const v of [-1,1])box(x+v*.79,h+1.325,z+.25,.097,2.24,.14,c);
   }
 }
}
const bear=(x,y,c)=>`<g transform="translate(${x} ${y})"><g fill="${c}"><circle cx="-15" cy="-18" r="8"/><circle cx="15" cy="-18" r="8"/><ellipse cy="16" rx="20" ry="18"/><rect x="-28" y="7" width="56" height="15" rx="8"/><circle cy="-6" r="22"/></g><ellipse cy="0" rx="11" ry="8" fill="#fff0d0"/><g fill="#361f30"><circle cx="-9" cy="-9" r="2.6"/><circle cx="9" cy="-9" r="2.6"/><ellipse cy="-3" rx="4" ry="3"/></g></g>`;
function scene(k,target=50){
 return `<svg class="machineArt ${k}" viewBox="0 0 390 209" aria-hidden="true"><rect x="10" y="8" width="370" height="193" rx="16" fill="#101930" stroke="currentColor" stroke-width="3"/>
 <path d="M23 27H367M26 190H364" stroke="currentColor" stroke-width="4"/>
 ${k==='claw'?`<path d="M${target*3.9-22} 128h44l-22 12z" fill="#fff5ad"/>${[15,32,50,68,85].map((x,i)=>bear(x*3.9,160,['#ff9bca','#7adaff','#ffbf5a','#b396f5','#8be1b4'][i])).join('')}
 <g id="gripper" transform="translate(195 0)" fill="none" stroke="#edfcff" stroke-width="6" stroke-linecap="round"><path d="M0 -68V70 M-19 101L-25 87L0 70L25 87L19 101"/><rect x="-15" y="18" width="30" height="19" rx="5" fill="#ce457d" stroke-width="2"/></g>`:
 `<path d="M195 28v32" stroke="#c3c2c9" stroke-width="14"/><g id="bag"><rect x="155" y="47" rx="34" width="80" height="96" fill="#f5533f"/><path d="M164 90v17q0 22 19 26" stroke="#b33133" fill="none" stroke-width="8"/><path d="M218 65l6 15" stroke="#ffafa0" stroke-width="7" stroke-linecap="round"/><path d="M155 89h80" stroke="#221e3f" stroke-width="12"/></g>
 <path d="M39 168H351" stroke="#df674b" stroke-width="13"/><path d="M168 168H222" stroke="#44e7b6" stroke-width="13"/><path id="needle" d="M195 154v28" stroke="white" stroke-width="6"/>`}</svg>`;
}

export function amusement({desk,data,change,open,note,floor}){
 let last='',nonce='',pos=50,frame=0,stopping=false;
 function render(){
   const d=data(),level=floor(),g=unfinished(d)||plays(d).find(v=>v.code===last);
   nonce='GC-'+crypto.randomUUID().slice(0,10).toUpperCase();
   const history=plays(d).slice(0,12).map(t=>`<div class="gameBill"><span>${t.pack} · T${t.level}<small>${t.code} · ${t.result||'Đang chơi'}</small></span><b>−${money(t.amount)}</b></div>`).join('');
   const machines=Object.entries(games).map(([k,a])=>{
      const m=cabinet(d,k,level);
      return `<section>${scene(k)}<h3>${a.name}</h3><p>${k==='claw'?'Nhấn gắp khi càng máy ở ngay trên gấu có mũi tên.':'Canh kim vào giữa vùng xanh rồi nhấn đấm. Tối đa 999 điểm.'}</p>
      <button type="button" class="primary" data-act="game-pay" data-key="${k}:${m.price}:${nonce}" ${m.closed||m.price>credit(d)?'disabled':''}>${m.closed?'Đang bảo trì':(m.price>credit(d)?'Thiếu tiền · ':'Trả ')+money(m.price)+' / lượt'}</button></section>`;
   }).join('');
   return `<div class="gameWrap"><div class="line between"><h3>Phòng chờ · Tầng ${g?.level||level}</h3><strong>Ví trò chơi · ${money(credit(d))}</strong></div>
    ${g?`<section class="gameLive" data-game="${g.code}">${scene(g.kind,g.target)}
      ${g.result?`<h3 role="status">${g.result}</h3><button class="primary" data-act="game-list">Chọn lượt tiếp theo</button>`:
       `<p>${g.kind==='claw'?'Căn càng gắp vào chú gấu có mũi tên.':'Canh đúng tâm vạch xanh.'}</p><button class="primary" id="hitGame" data-act="game-stop" data-key="${g.code}">${g.kind==='claw'?'Gắp ngay':'Đấm ngay'}</button>`}
       <small>${g.code} · Đã trả ${money(g.amount)} · ${g.result?'Đã hoàn tất':'Đóng bảng vẫn giữ lượt'}</small></section>`:
    `<div class="gameGrid">${machines}</div><details><summary>Nạp ví mô phỏng</summary><div class="line">${[20000,50000,100000].map(v=>`<button class="soft" data-act="game-add" data-key="${v}">+ ${money(v)}</button>`).join('')}</div></details>`}
    <p class="note">Ví riêng cho trò chơi. Rạp chỉ ghi doanh thu khi bạn trả tiền mua lượt. Tiền và quà đều là mô phỏng.</p>
    ${history?`<details><summary>Lịch sử chơi · ${plays(d).length} lượt</summary>${history}</details>`:''}</div>`;
 }
 function animate(){
   cancelAnimationFrame(frame);
   const g=unfinished(data()),item=desk.querySelector('#gripper, #needle');
   if(!g||!item||!desk.querySelector('#hitGame'))return;
   stopping=false;
   const start=performance.now();
   function tick(t){
     if(!item.isConnected||!desk.open||stopping)return;
     const a=(t-start)/(g.kind==='claw'?1800:920);
     pos=100*(1-Math.abs(1-a%2));
     item.setAttribute('transform',g.kind==='claw'?'translate('+(39+pos*3.12)+' 0)':'translate('+((pos-50)*3.12)+' 0)');
     frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
   desk.querySelector('#hitGame').focus({preventScroll:true});
 }
 async function action(k,key){
   if(k==='list')last='';
   if(k==='add')await change(v=>addCredit(v,+key),{kind:'add',amount:+key});
   if(k==='pay'){
     const [kind,amount,id]=key.split(':');
     must(id===nonce,'Hãy chọn lại lượt chơi.');
     await change(v=>pay(v,kind,floor(),+amount,id),{kind:'pay',machine:kind,level:floor(),amount:+amount,key:id});last='';
   }
   if(k==='stop'){
     if(stopping)return;
     const game=unfinished(data());
     must(game&&game.code===key,'Lượt đã kết thúc.');
     const hit=game.kind==='claw'?10+pos*.8:pos;
     stopping=true;
     try{await change(v=>settle(v,key,hit),{kind:'settle',key,hit});}
     catch(err){stopping=false;throw err;}
     last=key;
     const node=desk.querySelector('.gameLive');node?.classList.add('hit');
     setTimeout(()=>{if(node?.isConnected&&desk.open)open('arcade');},540);
     return;
   }
   open('arcade');
 }
 return {render,action,animate,reset:()=>{last='';}};
}
