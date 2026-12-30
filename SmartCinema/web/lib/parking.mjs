import {bays,bayBy,lotKey,readPass,atCar,atParking} from './grounds.mjs';
const vehicle={bike:'Xe máy',car:'Ô tô'};
export function parkingDesk(){
 let pass=null,choice='',type='car',persistent=true;
 try{pass=readPass(localStorage.getItem(lotKey));}catch{persistent=false;}
 const sync=p=>{if(p){p.pass=pass;p.last='';p.updatePrompts();}};
 function save(next,p){
   if(persistent){
     try{
       const current=readPass(localStorage.getItem(lotKey));
       if((current?.serial||'')!==(pass?.serial||'')){
         pass=current;sync(p);throw new Error('Thẻ xe đã thay đổi ở thẻ khác. Hãy mở lại bãi xe.');
       }
       if(next)localStorage.setItem(lotKey,JSON.stringify(next));else localStorage.removeItem(lotKey);
     }catch(e){if(e.message.startsWith('Thẻ xe'))throw e;persistent=false;}
   }
   pass=next;sync(p);
 }
 return {
   get pass(){return pass;},
   sync,
   update(value,p){pass=readPass(value);choice='';sync(p);},
   html(p,button,primary){
     const count=bays.filter(b=>!b.taken&&b.id!==pass?.id).length;
     const byCar=atCar(p.walker,pass);
     const row=list=>list.map(b=>button('pickBay',b.id,b.id,'bay'+(pass?.id===b.id?' mine':choice===b.id?' chosen':b.taken?' taken':''),
       'aria-label="Ô '+b.id+(b.taken?' đã có xe':pass?.id===b.id?' của bạn':' trống')+'" '+(b.taken||pass?'disabled':'aria-pressed="'+(choice===b.id)+'"'))).join('');
     return `<div class="lotHead"><b class="parkSign">P</b><div><b>Bãi phía đông</b><p>Cạnh lối vào tầng 1</p></div><strong>${count} / 20 ô trống</strong></div>
       ${pass?`<div class="parkPass"><div><small>THẺ XE · SC${pass.serial}</small><h3>${vehicle[pass.type]} · Hàng ${pass.id[0]}</h3></div><b>${pass.id}</b></div>`:
       `<div class="vehiclePick">${Object.entries(vehicle).map(([id,n])=>button('pickType',n,id,'soft','aria-pressed="'+(type===id)+'"')).join('')}</div>`}
       <div class="bayMap"><div>${row(bays.slice(0,10))}</div><p>← &nbsp; Lối xe chạy &nbsp; →</p><div>${row(bays.slice(10))}</div></div>
       <div class="bayLegend"><span>Trống</span><span>Có xe</span><span>${pass?'Xe của bạn':'Đang chọn'}</span></div>
       <p class="note">${pass?byCar?'Bạn đang ở cạnh xe. Xác nhận lấy xe để trả lại ô đỗ.':'Bạn có thể tìm lại xe trong Bản đồ. Khi đến cạnh xe, nhấn E để lấy xe.':'Chọn ô trống rồi xác nhận gửi xe. Mỗi người chơi giữ một thẻ xe miễn phí.'}${persistent?'':' Thẻ chỉ giữ đến khi bạn tải lại.'}</p>
       <div class="line end">${pass?(button('route','Tới cửa chính','lobby')+(byCar?primary('takeVehicle','Xác nhận lấy xe',pass.serial):primary('route','Tìm xe · '+pass.id,'car'))):primary('leaveVehicle',choice?'Gửi xe · '+choice:'Chọn một ô trống',choice,!choice)}</div>`;
   },
   act(action,k,p){
     if(!p||!p.walker.outside||(!atParking(p.walker)&&!atCar(p.walker,pass)))throw Error('Hãy đến bãi đỗ xe bên phải rạp.');
     if(action==='pickType'&&Object.hasOwn(vehicle,k))type=k;
     if(action==='pickBay'&&!pass&&bayBy(k)&&!bayBy(k).taken)choice=k;
     if(action==='leaveVehicle'){
       const bay=bayBy(k);
       if(!atParking(p.walker)||pass||!bay||bay.taken||choice!==k)throw Error('Hãy chọn một ô đang trống tại bốt giữ xe.');
       const serial=crypto.getRandomValues(new Uint16Array(1))[0].toString(16).toUpperCase().padStart(4,'0');
       save({id:k,type,serial},p);choice='';return 'Đã gửi xe ở ô '+k+'.';
     }
     if(action==='takeVehicle'){
       if(!atCar(p.walker,pass)||pass.serial!==k)throw Error('Hãy đến đúng ô ghi trên thẻ xe.');
       save(null,p);choice='';return 'Đã lấy xe và trả lại ô đỗ.';
     }
   }
 };
}
