import {dateKey} from './cinema.mjs';
const dialog=document.getElementById('groupRoom'),badge=document.getElementById('cooperate');
const labels={admin:'Chủ rạp',branch:'Quản lý chi nhánh',staff:'Nhân viên',guest:'Người xem'};
const e=v=>String(v??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
async function call(path,body){
 const response=await fetch('/api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...body,req:crypto.randomUUID()}),signal:AbortSignal.timeout(22000)}:{cache:'no-store',signal:AbortSignal.timeout(18000)});
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Dùng địa chỉ web của rạp để mở chức năng này.');
 const data=await response.json();
 if(!response.ok)throw Object.assign(Error(data.error||'Chưa mở được rạp.'),{status:response.status});
 return data;
}
export function workspace({read,receive,notify,prepare,ready}){
 let current=null,busy=false,polling=false,today='',missed=false,step=0;
 const link=(id,params={})=>id+'?'+new URLSearchParams({space:current.id,...params});
 const label=()=>{
   badge.dataset.live=current?'yes':'no';
   badge.querySelector('span').textContent=current?missed?'Mất kết nối':'Đã kết nối':'Rạp chung';
   badge.title=current?current.title+' · '+labels[current.me.role]:'Rạp chung';
   badge.setAttribute('aria-label',badge.title);
 };
 function accept(payload,refresh=false){
   if(payload.unchanged)return;
   if(refresh&&payload.state.version<read().version)return;
   current.me=payload.me;
   receive(payload.state,current,refresh);
 }
 function leave(){
   step++;current=null;missed=false;label();dialog.close();receive(null,null,false);
 }
 async function enter(space){
   const payload=await call('state?space='+space.id);
   const first={...space,me:payload.me};current=first;
   today=dateKey();missed=false;
   if(!payload.state.days.includes(today)||!payload.state.days.includes(dateKey(2))){
     try{Object.assign(payload,await call('refresh',{space:space.id,version:payload.state.version}));}
     catch{today='';}
   }
   label();dialog.close();accept(payload);notify('Đang dùng '+space.title+' · '+labels[current.me.role]);
 }
 async function poll(force=false){
   if(!current||!force&&(busy||polling||document.hidden))return;
   const was=current,epoch=step;polling=true;
   try{
     const version=read().version;
     let res=today!==dateKey()?await call('refresh',{space:was.id,version}):await call(link('state',force?{}:{since:version,today}));
     if(was!==current||epoch!==step||!force&&busy)return;
     today=dateKey();missed=false;label();
     if(!res.unchanged&&res.state.version>read().version)accept(res,true);
   }catch(err){
     if(was!==current)return;
     if([401,403].includes(err.status)){leave();notify('Đã trở lại rạp trên máy. '+err.message);}
     else{missed=true;label();}
   }finally{polling=false;}
 }
 async function send(command,path='command'){
   if(!current||busy)throw Error('Đang đồng bộ. Vui lòng đợi xác nhận.');
   busy=true;step++;
   try{
     const res=await call(path,{space:current.id,version:read().version,...(path==='command'?{command}:command)});
     missed=false;accept(res,'write');label();return res.result;
   }catch(err){
     if(err.status===409||!err.status||err.status===401||err.status===403)await poll(true);
     throw err.status?err:Error('Chưa nhận được xác nhận. Kiểm tra đơn trước khi thử lại.');
   }finally{busy=false;}
 }
 function frame(main){
   dialog.innerHTML=`<div class="grTitle"><div><small>SMART CINEMA 3D</small><h2 id="groupTitle">Rạp chung</h2></div><button type="button" data-team="close" class="circle" aria-label="Đóng"><svg><use href="#x"/></svg></button></div><div class="grBody"><p class="grError" role="alert" hidden></p>${main}</div>`;
 }
 function message(err){
   const el=dialog.querySelector('.grError');if(el){el.textContent=err.message;el.hidden=false;el.scrollIntoView({block:'nearest'});}
 }
 async function spaces(){
   prepare();frame('<p>Đang kiểm tra kết nối…</p>');if(!dialog.open)dialog.showModal();
   let session;
   try{session=await call('session');}catch{frame('<h3>Bản chạy trên máy</h3><p>Kết nối máy chủ để quản lý cùng nhóm. Bản này vẫn cho phép tham quan, đặt vé, chấm công và xem doanh thu trên thiết bị.</p><button class="primary" data-team="close">Về rạp</button>');return;}
   if(!session.signedIn){
     frame(`<section class="grHero"><svg><use href="#people"/></svg><h3>Cả nhóm cùng vận hành một rạp</h3><p>Người xem đặt vé, nhân viên vào ca và quản lý theo dõi doanh thu trên cùng một dữ liệu.</p><a href="/signin-with-chatgpt?return_to=%2F%3Frap%3Dchung" target="_top" class="primary">Đăng nhập bằng ChatGPT</a></section>
     <section><h3>Tiếp tục trên máy này</h3><p>Bạn có thể thử cả ba vai ngay. Các giao dịch trên máy được lưu riêng.</p><button class="soft" data-team="close">Trở lại mô hình 3D</button></section>`);return;
   }
   let panel='',personal=current?`<section class="grHero"><small>ĐANG KẾT NỐI</small><h3>${e(current.title)}</h3><p>${labels[current.me.role]} · ${e(current.me.staff||current.me.alias)} · Lần cập nhật ${read().version}</p><button class="soft" data-team="local">Về rạp trên máy</button></section>`:'';
   if(current?.me.role==='admin'){
     const res=await call(link('team'));
     const available=read().staff.filter(p=>!res.members.some(m=>m.staff===p.id));
     panel=`<section><h3>Mời thành viên</h3><p>Mã dùng một lần, hết hạn sau 15 phút. Chỉ đưa mã cho người được giao quyền.</p>
       <form data-job="invite"><select name="role" aria-label="Vai trò"><option value="guest">Người xem</option><option value="staff">Nhân viên theo ca</option><option value="branch">Quản lý chi nhánh</option></select>
       <select name="staff" hidden aria-label="Hồ sơ nhân viên">${available.map(p=>`<option value="${p.id}">${p.id} · ${e(p.name)}</option>`).join('')}</select>
       <button class="primary">Tạo mã mời</button></form><div id="inviteResult" role="status"></div></section>
       <section><h3>Thành viên · ${res.members.length}</h3>${res.members.map(m=>`<div class="grRow"><div><b>${labels[m.role]}</b><p>${e(m.staff?m.staff+' · '+read().staff.find(p=>p.id===m.staff)?.name:m.alias)}</p></div>${m.role==='admin'?'':`<button class="soft" data-team="revoke" data-alias="${e(m.alias)}">Thu hồi</button>`}</div>`).join('')}</section>`;
   }
   const other=session.spaces.filter(s=>s.id!==current?.id);
   frame(personal+panel+(other.length?`<section><h3>Rạp của bạn</h3>${other.map(s=>`<div class="grRow"><div><b>${e(s.title)}</b><p>${labels[s.role]} ${e(s.staff||'')}</p></div><button data-team="enter" data-id="${s.id}" class="primary">Vào rạp</button></div>`).join('')}</section>`:'')+
   `<section><h3>Tham gia bằng mã mời</h3><form data-job="join"><input name="token" required maxlength="40" autocomplete="off" placeholder="Dán mã do chủ rạp cung cấp" aria-label="Mã mời"><button class="soft">Tham gia</button></form></section>`+
   (!session.spaces.some(s=>s.role==='admin')?`<section><h3>Tạo rạp cho nhóm</h3><p>Khởi tạo 18 phòng, lịch chiếu 3 ngày và 6 hồ sơ nhân viên. Đơn hàng trên máy vẫn lưu riêng.</p><form data-job="create"><input name="title" value="Smart Cinema · Nhóm 5" required minlength="2" maxlength="56" aria-label="Tên rạp"><button class="primary">Tạo rạp</button></form></section>`:'')+
   `<p>Chỉ dùng số liệu mô phỏng. Khi tải lại trang, chọn Rạp chung để vào lại.</p>${session.offline?'<p>Đang chạy bản SQLite trên máy. Mở cửa sổ riêng tư để thử vai thứ hai.</p>':'<a class="grExit" href="/signout-with-chatgpt?return_to=%2F" target="_top">Đăng xuất</a>'}`);
   dialog.spaces=session.spaces;
 }
 dialog.addEventListener('change',ev=>{if(ev.target.name==='role'){const staff=dialog.querySelector('[name=staff]');staff.hidden=ev.target.value!=='staff';staff.required=!staff.hidden;}});
 dialog.addEventListener('submit',async ev=>{
   ev.preventDefault();
   const f=ev.target,btn=f.querySelector('button'),job=f.dataset.job,args=Object.fromEntries(new FormData(f));btn.disabled=true;
   try{
     if(job==='invite'){
       const {token,expires}=await send(args,job);
       dialog.querySelector('#inviteResult').innerHTML=`<p>Mã cho ${labels[args.role]} · hết hạn ${new Date(expires).toLocaleTimeString('vi-VN')}</p><div class="grRow"><input readonly aria-label="Mã vừa tạo" value="${e(token)}"><button class="soft" data-team="copy">Sao chép</button></div>`;
     }else{
       if(args.token)args.token=args.token.trim();
       const {id}=await call(job,args),session=await call('session');
       await enter(session.spaces.find(s=>s.id===id));
     }
   }catch(err){message(err);}finally{btn.disabled=false;}
 });
 dialog.addEventListener('click',async ev=>{
   const b=ev.target.closest('[data-team]');if(!b||busy)return;
   b.disabled=true;
   try{
    switch(b.dataset.team){
     case 'close':dialog.close();break;
     case 'local':leave();break;
     case 'enter':await enter(dialog.spaces.find(s=>s.id===b.dataset.id));break;
     case 'revoke':if(confirm('Thu hồi quyền truy cập của thành viên này?')){await send({alias:b.dataset.alias},'revoke');await spaces();}break;
     case 'copy':{
       const input=dialog.querySelector('#inviteResult input');input.select();
       try{await navigator.clipboard.writeText(input.value);b.textContent='Đã chép';}catch{b.textContent='Nhấn Ctrl+C';}break;
     }
    }
   }catch(err){message(err);}finally{b.disabled=false;}
 });
 badge.onclick=()=>{if(ready()&&!busy)spaces().catch(message);};
 if(new URL(location.href).searchParams.get('rap')==='chung'){
   const check=setInterval(()=>{if(ready()){clearInterval(check);history.replaceState(null,'','/');badge.click();}},300);
 }
 setInterval(()=>poll(),5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
 return {get current(){return current;},get open(){return dialog.open;},send,spaces,
   async report(format,day,range){
     const res=await fetch('/api/'+link('report',{format,day,range}));
     if(!res.ok)throw Error('Không tạo được tệp đối soát. Kiểm tra quyền và kết nối.');
     const a=document.createElement('a');a.href=URL.createObjectURL(await res.blob());a.download='SmartCinema-'+day.slice(0,range==='year'?4:range==='month'?7:10)+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
   },
   async history(){
     let before='',all=[];
     for(;;){
       const {logs}=await call(link('audit',{before}));all.push(...logs);
       if(logs.length<50)break;before=logs.at(-1).seq;
     }
     return all;
   }
 };
}
