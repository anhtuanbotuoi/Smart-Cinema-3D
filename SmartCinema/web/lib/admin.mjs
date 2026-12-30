import {applyForm} from './transactions.mjs';
import {games as machines,cabinet,setMachine} from './arcade.mjs';
import * as C from './cinema.mjs';
import * as O from './operations.mjs';
import * as P from './policy.mjs';
import * as W from './workforce.mjs';
import {summarize,excel,printReport} from './reporting.mjs';
import {decks,roomFloor} from './layout.mjs';
import {categories,ingredients,supplies,visual,product,products,capacity,basketText} from './menu.mjs';
const {money,fmtDay,titleRoom,dateKey,logAction}=C;
const {must}=P;
export const pages={
 stats:['Tổng quan','admin'],reports:['Báo cáo','grid'],schedule:['Lịch chiếu','screen'],movies:['Kho phim','play'],
 halls:['Phòng & ghế','seats'],optics:['Thiết bị 3D','projector'],ledger:['Đơn hàng','ticket'],scan:['Soát vé','scan'],
 prices:['Bảng giá','price'],deals:['Ưu đãi','gift'],stock:['Kho & combo','cup'],team:['Ca & chấm công','staff'],
 games:['Khu trò chơi','control'],studio:['Studio 3D','cube'],shift:['Sổ ca','people'],logs:['Nhật ký','rotateIcon']
};
const extraIcons={price:'M3 12V3h9l10 10-9 9z M8 8h.1',gift:'M3 12h18V7H3z M5 12v9h14v-9 M12 7v14 M12 7C0 7 8-3 12 7 16-3 24 7 12 7',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2'};
const icon=k=>extraIcons[k]?`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${extraIcons[k]}"/></svg>`:`<svg aria-hidden="true"><use href="#${k}"/></svg>`;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cat=(xs,fn)=>xs.map(fn).join('');
const opt=(v,t,cur)=>`<option value="${e(v)}" ${String(cur)===String(v)?'selected':''}>${e(t)}</option>`;
const field=(l,content,cls='')=>`<label class="${cls}">${l}${content}</label>`;
const input=(l,n,v='',type='text',more='required',cls='')=>field(l,`<input name="${n}" type="${type}" value="${e(v)}" ${more}>`,cls);
const number=(l,n,v,min=0,max=5000000)=>input(l,n,v,'number',`min="${min}" max="${max}" required`);
const selector=(n,choices,cur,attr='')=>`<select name="${n}" ${attr}>${cat(Array.isArray(choices)?choices.map(s=>[s,s]):Object.entries(choices),([k,t])=>opt(k,t,cur))}</select>`;
const select=(l,n,list,value)=>field(l,selector(n,list,value));
const btn=(a,label,key='',cls='soft',attr='')=>`<button type="button" data-act="${a}" data-key="${e(key)}" class="${cls}" ${attr}>${label}</button>`;
const op=(a,label,key='',cls='soft',attr='')=>btn('op-'+a,label,key,cls,attr);
const go=(page,label,cls)=>btn(page,label||pages[page][0],'',cls);
const submit=(label,style='primary')=>`<button class="${style}" type="submit">${label}</button>`;
const form=(name,content,action,fields='fields',key='')=>`<form class="${fields}" data-form="op-${name}" data-ref="${e(key)}">${content}<div class="wide line end">${action}</div></form>`;
const block=(title,inner,side='',cls='')=>`<section class="panel ${cls}"><div class="line between panelTitle"><h3>${title}</h3>${side}</div>${inner}</section>`;
const row=(title,small,right='',cls='')=>`<div class="record ${cls}"><div class="grow"><strong>${title}</strong><div class="sub">${small}</div></div><div class="line">${right}</div></div>`;
const hint=t=>`<p class="note">${t}</p>`;
const pill=(t,tone='')=>`<span class="tag ${tone}">${e(t)}</span>`;
const grid=(a,b,cls='')=>`<div class="split ${cls}"><div>${a}</div><div>${b}</div></div>`;
const segments=(id,values,cur)=>`<div class="segments">${cat(Object.entries(values),([k,v])=>op(id,v,k,'soft',`aria-pressed="${String(cur)===k}"`))}</div>`;
const table=(rows,max=Infinity)=>`<div class="tableFrame"><table>${cat(rows.slice(0,max),(record,i)=>`<tr>${cat(record,t=>i?`<td>${e(t)}</td>`:`<th>${e(t)}</th>`)}</tr>`)}</table></div>`;
const kpis=items=>`<div class="kpis">${cat(items,([iconId,label,value,detail])=>`<div><span>${icon(iconId)}${label}</span><strong>${value}</strong><small>${detail}</small></div>`)}</div>`;
const places=Object.fromEntries(C.rooms.map(r=>[r.id,'T'+roomFloor(r.id)+' · '+r.name]));
const group={...places,...W.positions};
const roomOptions=(n,cur,options=places)=>selector(n,options,cur,`aria-label="Chọn phòng" data-pick="${n}"`);
const deviceRoles={admin:'Quản lý cấp cao',branch:'Quản lý chi nhánh',tech:'Kỹ thuật viên',gate:'Soát vé',clean:'Vệ sinh',sales:'Bán hàng'};
const showName=(d,s)=>s.time+' · '+C.filmBy(d,s.film).title+' · '+C.titleRoom(s.room);
const glassOptions={issue:'Cho mượn',return:'Nhận lại vào khu UV',broken:'Nhận kính hỏng',loss:'Ghi nhận mất',sell:'Phát kính một lần kèm vé'};
const kioskOptions={clean:'Hoàn tất khử khuẩn UV',buy:'Nhập kính tái sử dụng',addSingle:'Nhập kính một lần',retire:'Thanh lý kính hỏng'};
const countBy=(items,test)=>items.filter(test).length;
const roleKey=p=>p==='newFilm'?'movies':['editShow','remove'].includes(p)?'schedule':p;
export function createOffice(ctx){
 const {state,open,change,note,route,desk,setDay}=ctx;
 const ui={room:1,floor:1,tab:'control',brush:'vip',person:'',shift:'',post:'',teamMember:'',adjust:'',ledger:'',film:null,
   type:'all',orderSearch:'',range:'day',samples:true,category:'combo',sku:'',glassShow:'',picked:'',clock:''};
 const d=()=>state().d,day=()=>state().day,role=()=>state().role,page=()=>state().page;
 const roleCan=p=>P.can(role(),roleKey(p));
 const machine=()=>state().atDesk;
 const rerender=(msg='',keep=true,target=page())=>{open(target,keep);if(msg)note(msg);};
 const room=()=>ui.room;
 const daySummary=()=>summarize(d(),day(),page()==='stats'?'day':ui.range,ui.samples);
 function setRoom(id,tab='control'){
   must(C.rooms[id-1],'Không tìm thấy phòng.');
   ui.room=id;ui.floor=roomFloor(id);ui.tab=tab;ui.grid=null;
 }
 function resetDraft(){ui.grid=null;ui.shift='';ui.adjust='';ui.ledger='';ui.film=null;ui.picked='';}
 function shell(p,main,local){
   const section=roleKey(p);
   const title={editShow:'Thông tin suất chiếu',remove:'Xóa suất chiếu',newFilm:ui.film?'Chỉnh sửa phim':'Thêm phim'}[p]||pages[section][0];
   const dated=['stats','schedule','scan','team','reports','ledger','halls','prices','optics','games'].includes(p);
   const nav=cat(Object.entries(pages).filter(([k])=>roleCan(k)),([k,[label,i]])=>
    btn(k,icon(i)+'<span>'+label+'</span>','','sideLink',`aria-pressed="${k===section}"`));
   return `<aside class="sideOffice"><div class="wordmark"><img src="./assets/logo.svg" alt="">Smart Cinema <b>3D</b></div><nav aria-label="Điều hành rạp">${nav}</nav>
    <div class="sideBase">${op('walk',icon('control')+'Đến bàn điều hành','desk')}<small>${state().remote?e(state().remote.title)+' · Đồng bộ':local?'Mô phỏng trên trình duyệt này':'Bộ nhớ tạm · Tải lại sẽ mất dữ liệu'}</small></div></aside>
    <section class="officeMain"><div class="deskHead"><div><small>${e(deviceRoles[role()])} · ${state().remote?e(state().remote.title):'Mô phỏng'}</small><h2 id="deskTitle">${title}</h2></div>
    <div class="line">${dated?`<input class="opDate" type="date" data-pick="opDate" aria-label="Ngày làm việc" value="${day()}">`:''}
    ${btn('closeDesk',icon('x'),'','circle','aria-label="Đóng quản trị"')}</div></div>
    <div id="notice" role="status" hidden></div><div id="deskContent" tabindex="-1">${main}</div></section>`;
 }
 function dashboard(){
   const s=daySummary(),t=s.totals,D=d();
   const roomList=C.report(D,day()).screens;
   const low=products(D).filter(v=>v.stock!==null&&capacity(D,v.id)<=v.threshold);
   const active=W.shiftsOn(D,day()).filter(W.inProgress);
   const stop=roomList.filter(r=>C.roomPause(D,r.id,day()));
   const charts=s.films.slice(0,5),pending=D.orders.filter(o=>o.pending).length;
   const bars=cat(charts,(f,i)=>`<div class="filmMetric"><span>${e(f.title)}</span><b>${f.count} vé</b><div><i style="width:${f.count/charts[0].count*100}%"></i></div></div>`);
   const pie=`<div class="dist"><div class="ring" style="--a:${100*t.tickets/(t.money||1)}%;--b:${100*(t.tickets+t.food)/(t.money||1)}%;--c:${100*(t.tickets+t.food+t.services)/(t.money||1)}%;${!t.money?'background:#394051':''}"><div><b>${t.count}</b>vé</div></div><div>${cat([['Vé xem phim',t.tickets],['Bắp nước',t.food],['Dịch vụ',t.services],['Trò chơi',t.arcade]],([l,n])=>`<div class="legend"><i></i>${l}<b>${money(n)}</b></div>`)}</div></div>`;
   return `<div class="line between toolLine">${state().remote?pill(deviceRoles[role()],'green'):segments('mode',{'admin':'Cấp cao','branch':'Chi nhánh'},role())}${op('walk',icon('control')+'Điều hành trong 3D','desk','primary')}</div>`+
     (pending?block('Đang chờ xử lý',row(pending+' yêu cầu của khách','Đổi ghế hoặc hoàn tiền · Mọi ngày',go('ledger','Xem yêu cầu','primary'))):'')+
     kpis([['price','Doanh thu',money(t.money),t.samples?t.samples+' vé mẫu trong báo cáo':'Sau hủy đơn'],['ticket','Vé đã bán',t.count,t.entered+' vé đã soát'],['seats','Lấp đầy',+(100*t.count/(s.capacity||1)).toFixed(1)+'%',s.shows+' suất chiếu'],['staff','Đang làm',active.length,W.shiftsOn(D,day()).length+' ca theo lịch']])+
     grid(block('Doanh thu theo nguồn',pie,go('reports','Chi tiết','plain')),block('Phim bán nhiều vé nhất',bars||hint('Chưa có vé bán trong ngày.')))+
     block('Điều hành 3 tầng',`<div class="floorLinks">${cat(decks,(ids,i)=>`<div><h4>Tầng ${i+1}</h4><div>${cat(ids,id=>{
       const status=state().site.rooms[id];
       return op('room',`<b>${String(id).padStart(2,'0')}</b><small>${status.pause?'Dừng bán':C.category(id)}</small>`,id,'roomKey '+(status.pause?'stopped':C.vipRoom(id)?'vip':''),`aria-label="${titleRoom(id)}"`);
     })}</div></div>`)}</div>`,go('halls','Quản lý phòng','plain'))+
     `<div class="line">${go('halls',stop.length+' phòng ngừng bán')+go('stock',low.length+' món sắp hết')+go('team','Phân ca')+go('schedule','Xếp lịch')+btn('export','Xuất CSV')}</div>`;
 }
 function reports(){
   const s=daySummary(),t=s.totals,max=Math.max(1,...s.periods.map(v=>v.tickets+v.food+v.services+(v.arcade||0)));
   const bars=cat(s.periods,p=>`<div class="reportBar"><span>${e(p.label)}</span><div>${cat(['tickets','food','services','arcade'],k=>`<i style="width:${(p[k]||0)*100/max}%" title="${money(p[k]||0)}"></i>`)}</div><strong>${money(p.tickets+p.food+p.services+(p.arcade||0))}</strong></div>`);
   return `<div class="line between toolLine">${segments('range',{day:'Ngày',month:'Tháng',year:'Năm'},ui.range)}<div class="line">${(state().remote?'':op('samples',ui.samples?'Ẩn vé mẫu':'Hiện vé mẫu'))+btn('export','CSV')+op('xlsx',icon('download')+'Excel')+op('pdf',state().remote?'Tải PDF':'In / Lưu PDF','','primary')}</div></div>`+
    kpis([['price','Tổng thu',money(t.money),s.prefix],['ticket','Vé',money(t.tickets),t.count+' vé'],['cup','Bắp nước',money(t.food),money(t.services)+' dịch vụ'],['projector','Kính mất',s.lost+' / '+s.issued,+(100*s.lost/(s.issued||1)).toFixed(1)+'% số kính cho mượn']])+
    block('Doanh thu · '+s.prefix,`<div class="chartKeys"><span>Vé</span><span>Bắp nước</span><span>Dịch vụ</span><span>Trò chơi · ${money(t.arcade)}</span></div>${bars||hint('Chưa có giao dịch.') }`+hint('Tính theo ngày chiếu hoặc ngày mua đơn lẻ, không gồm đơn hủy. '+t.samples+' vé mẫu. Chia nhà phát hành '+money(t.share)+' trên tiền vé sau giảm.'))+
    cat(Object.entries(s.tables).slice(2),([label,rows])=>`<details class="panel"><summary>${label} · ${rows.length-1}</summary>${table(rows)}</details>`);
 }
 function games(){
   const list=(d().games||[]).filter(g=>g.day===day());
   const total=a=>a.reduce((n,g)=>n+g.amount,0);
   return kpis([['control','Doanh thu trò chơi',money(total(list)),list.length+' lượt mua'],...Object.entries(machines).map(([k,a])=>{const items=list.filter(g=>g.kind===k);return ['price',a.name,money(total(items)),items.length+' lượt'];}),['gift','Gắp trúng',list.filter(g=>g.result?.startsWith('Gắp trúng')).length,'Quà mô phỏng']])+
    block('Máy tại khu chờ',hint('Chỉnh giá cho lượt mới. Khách đã trả tiền có thể hoàn thành lượt cũ. Nạp ví không làm tăng doanh thu.')+
    [1,2,3].map(n=>'<h4>Tầng '+n+'</h4>'+cat(Object.entries(machines),([k,a])=>{
      const m=cabinet(d(),k,n);
      return form('machine',number(a.name+' · ₫ / lượt','price',m.price,1000,1000000)+select('Trạng thái','closed',{0:'Hoạt động',1:'Bảo trì'},+m.closed),submit('Lưu'),'line machineRate',k+'/'+n);
    })).join(''),op('walk','Đến khu trò chơi','arcade'))+
    block('Lượt chơi đã thu tiền',table(daySummary().tables['Khu trò chơi']),go('reports','Báo cáo'));
 }
 function studio(){
   return block('Mặt cắt rạp chiếu',`<div class="renderGrid">${cat([['ao','Ánh sáng đen trắng'],['anaglyph','Viền đỏ – xanh'],['color','Màu hoàn chỉnh']],([key,label])=>`<a target="_blank" href="./studio/${key}.png"><img src="./studio/${key}.png" alt="">${label}</a>`)}</div>`)+
    block('Mô hình và mã nguồn',`<div class="assetLinks">${cat(['hall.glb','recliner.glb','uv.glb','projector.glb','counter.glb','Cinema.blend','build_cinema.py','manifest.json',...(location.hostname==='127.0.0.1'||location.hostname==='localhost'?[]:['SmartCinema.zip'])],name=>`<a download href="./studio/${name}">${icon('download')}${name}</a>`)}</div>`)+
    block('Ý tưởng thiết kế','<a href="./assets/concept.png" target="_blank"><img alt="Ba phương án ánh sáng" src="./assets/concept.png" style="width:100%"></a>');
 }
 function films(){
   const D=d();
   if(ui.film!==null)return filmForm();
   const all=D.films.filter(f=>!f.archived);
   return `<div class="line between toolLine"><input type="search" data-lookup="films" placeholder="Tìm tên, thể loại, đạo diễn" aria-label="Tìm trong kho phim">${op('film',icon('plus')+'Thêm phim',0,'primary')}</div>`+
    block('Biển quảng cáo',`<div class="previewAds">${cat(state().site.boards?.list||[],f=>op('film',poster(f)+'<small>'+e(f.title)+'</small>',f.id))}</div>`,btn('gallery','Xem biển phim'))+block('Kho phim · '+all.length,cat(all,f=>`<div class="filmManage" data-find="${e(C.fold([f.title,f.genre,f.director,f.cast].join(' ')))}">
       ${poster(f)}${row(e(f.title)+' '+pill(f.age),e(P.formatName(f))+' · '+f.duration+' phút · '+e(f.genre)+'<br>'+e(f.distributor||'Chưa nhập nhà phát hành')+' · '+(f.share||0)+'% '+(f.until?pill('Hết hạn '+f.until,f.until<=dateKey(14)?'gold':'green'):''),
       op('film','Sửa',f.id)+btn('filmShow','Xếp lịch',f.id))}</div>`))+'<p hidden class="notFound">Không tìm thấy phim.</p>';
 }
 function filmForm(){
    const f=C.filmBy(d(),ui.film)||{};
    const text=(label,name,max=100)=>input(label,name,f[name],'text','maxlength="'+max+'"');
    return block(f.title?e(f.title):'Thông tin phim',form('film',
      input('Tên phim','title',f.title,'text','required maxlength="72"','wide')+input('Thể loại','genre',f.genre,'text','required maxlength="140"')+
      number('Thời lượng (phút)','duration',f.duration||100,10,360)+text('Đạo diễn','director')+text('Diễn viên','cast',400)+
      select('Định dạng','format',P.formats,f.format)+select('Ngôn ngữ','language',P.languages,f.language)+
      select('Giới hạn tuổi','age',[...new Set(['P','K','T13','T16','T18','C13','C16','C18',f.age||'P'])],f.age)+
      input('Trailer YouTube (link hoặc ID)','trailer',f.clips?.[0]?.id,'text','maxlength="280"')+input('Đường dẫn ảnh poster (HTTPS)','poster',/^(data:|\/api\/poster)/.test(f.poster)?'':f.poster,'url','maxlength="800"','wide')+
      field('Ảnh từ máy','<input type="file" id="uploadPoster" accept="image/png,image/jpeg,image/webp"><input type="hidden" name="uploaded" value="'+e(/^(data:|\/api\/poster)/.test(f.poster)?f.poster:'')+'"><span id="photoProof">'+poster(f)+'</span>')+
      select('Quảng cáo trên biển','ad',{auto:'Theo lịch chiếu',featured:'Ưu tiên lên biển',hidden:'Ẩn khỏi biển'},f.featured?'featured':f.hideAd?'hidden':'auto')+
      field('Tóm tắt',`<textarea name="description" rows="2" maxlength="600">${e(f.description)}</textarea>`,'wide')+
      '<h3 class="wide">Bản quyền và hợp đồng</h3>'+text('Nhà phát hành','distributor')+input('Chia sẻ tiền vé (%)','share',f.share||0,'number','required min="0" max="100" step="0.01"')+
      input('Hiệu lực từ','from',f.from,'date','')+input('Hết hạn sau ngày','until',f.until,'date','')+
      '<small class="wide">Ngày để trống không giới hạn thời gian. Hết hợp đồng sẽ chặn bán vé và xếp suất mới.</small>',
      op('filmBack','Hủy')+submit('Lưu phim')),f.id?op('confirmDelete','Xóa khỏi kho',f.id,'plain danger'):'');
 }


 function schedule(){
   const D=d(),list=state().shown,ids=C.rooms.filter(r=>state().matchesRoom({room:r.id})).map(r=>r.id);
   const times=[...new Set([...C.slots,...list.map(v=>v.time),ui.clock].filter(Boolean))].sort();
   const move=ui.picked&&C.showBy(D,ui.picked);
   const timetable=`<div class="tableFrame timetable"><table><thead><tr><th>Phòng</th>${cat(times,t=>'<th>'+t+'</th>')}</tr></thead><tbody>${cat(ids,id=>`<tr><th>${op('room',String(id).padStart(2,'0')+' · '+C.category(id),id,'plain')}</th>${cat(times,t=>{
     const s=list.find(s=>s.room===id&&s.time===t);
     const locked=s&&(s.special||C.sold(D,s.id).length);
     const cell=s?op('pickShow',`<strong>${e(C.filmBy(D,s.film).title)}</strong><small>${C.salePause(D,s)?'Dừng bán':locked?'Đã bán':C.filmBy(D,s.film).duration+' phút'}</small>`,s.id,'slotCell '+(ui.picked===s.id?'picked':locked?'booked':''),`draggable="${!locked}"`):op('drop',move?'Chuyển đến':icon('plus'),id+'/'+t,'freeCell',`aria-label="${move?'Chuyển tới':'Thêm suất'} phòng ${id} lúc ${t}"`);
     return `<td data-drop="${id}/${t}">${cell}</td>`;
    })}</tr>`)}</tbody></table></div>`;
   return `<div class="line between toolLine">${state().roomFilter}<div class="line">${btn('auto','Tự xếp lịch')+btn('newShow',icon('plus')+'Thêm suất','','primary')}</div></div>`+
    block('Lịch theo phòng · '+list.length+' suất',
       hint('Kéo suất chưa bán sang ô trống, hoặc chọn suất rồi chạm vào giờ mới. Giờ dọn phòng được kiểm tra riêng cho từng phòng.')+
       (move?`<div class="line between movingShow"><b>${e(showName(D,move))}</b>${op('clearShow','Bỏ chọn')+btn('editShow','Sửa',move.id)}</div>`:'')+timetable,
       `<div class="line"><label>Thêm cột giờ</label><input type="time" aria-label="Thêm cột giờ" data-pick="slot" value="${e(ui.clock)}"></div>`)+
    '<details class="panel"><summary>Sao chép lịch sang các ngày trong tuần</summary>'+form('copy',
      input('Từ ngày','from',dateKey(1,new Date(day()+'T12:00+07:00')),'date')+input('Đến ngày','to',dateKey(7,new Date(day()+'T12:00+07:00')),'date')+
      '<div class="wide line">'+cat([1,2,3,4,5,6,0],n=>'<label class="checkLine"><input type="checkbox" name="dow'+n+'" '+(n>0&&n<6?'checked':'')+'>'+(n?'T'+(n+1):'CN')+'</label>')+'</div>'+hint('Sao chép các suất đang bán của phòng đang lọc. Toàn bộ thao tác sẽ dừng nếu trùng lịch.'),submit('Sao chép'))+'</details>'+
    block('Chi tiết suất chiếu',cat(list,s=>{
      const a=C.availability(D,s.id),pause=C.salePause(D,s);
      return row(e(showName(D,s))+' '+(pause?pill(pause,'gold'):''),e(P.formatName(C.filmBy(D,s.film)))+' · Từ '+money(C.ticketPrice(D,s))+' · '+a.sold.length+' đã bán · '+a.locked.length+' khóa',
        op('special',s.special?'Mở khóa':'Khóa',s.id)+form('status',selector('status',C.statusLabels,s.status||'published','aria-label="Trạng thái suất"'),submit('Đặt','soft'),'line',s.id)+(!s.special&&!a.sold.length?btn('editShow','Sửa',s.id,'plain'):'')+op('pauseShow',s.paused?'Bán lại':'Dừng bán',s.id,'soft',C.roomPause(D,s.room,day())?'disabled':'')+btn('manageSeats',icon('seats')+'Ghế 3D',s.id));
    })||hint('Chưa có suất. Chọn Tự xếp lịch để bổ sung các khung giờ trống.'));
 }
 function matrixView(r){
   const D=d(),cfg=D.config?.[r.id],codes=C.seatsOf(r.id);
   if(!ui.grid||ui.grid.id!==r.id||ui.grid.version!==D.version){
     ui.grid={id:r.id,version:D.version,matrix:Object.fromEntries(codes.map(q=>[q,P.typeOf(D,r.id,q)])),faults:P.liveFaults(D,r.id),minutes:{},duration:0};
   }
   const {matrix,faults}=ui.grid;
   const used=new Set(D.orders.filter(o=>o.snapshot.room===r.id&&!o.canceled&&o.snapshot.day>=dateKey()).flatMap(o=>o.seats));
   const order=Array.from({length:r.rows},(_,i)=>codes.slice(i*r.cols,(i+1)*r.cols)).reverse();
   const types={...P.tiers,'Bảo trì':'Bảo trì','Hỏng':'Hỏng'};
   return block('Sơ đồ ghế · '+r.rows+' × '+r.cols,
     hint('Chọn loại rồi tô từng vị trí. Ghế đã có vé hiển thị viền trắng và không thể sửa. Dùng “Lối trống” để thu gọn sơ đồ, tô lại để thêm ghế. Ghế đôi tính theo từng chỗ.')+
     segments('brush',types,ui.brush)+
     (['Bảo trì','Hỏng'].includes(ui.brush)?'<div class="line"><b>Mở bán lại</b>'+segments('duration',{0:'Mở thủ công',15:'Sau 15 phút',30:'Sau 30 phút',60:'Sau 1 giờ',120:'Sau 2 giờ'},ui.grid.duration)+'</div>':'')+
     `<div class="matrixWrap"><div class="matrix" style="--cols:${r.cols}"><div>Màn chiếu</div>${cat(order.flat(),q=>op('paint',q,q,'sq '+(faults[q]?'fault':matrix[q]),`title="${faults[q]||P.tiers[matrix[q]]}" aria-label="${q} ${faults[q]||P.tiers[matrix[q]]}" ${used.has(q)?'disabled':''}`))}</div></div>
     ${Object.keys(faults).map(q=>pill(q+' · '+faults[q]+' · '+(q in ui.grid.minutes?(ui.grid.minutes[q]?'sau '+ui.grid.minutes[q]+' phút':'thủ công'):cfg?.reopen?.[q]?'đến '+W.hourMinute(cfg.reopen[q]):'thủ công'),'gold')).join(' ')}
     <div class="line between"><b>${countBy(codes,q=>matrix[q]!=='off'&&!faults[q])} ghế hoạt động</b><div class="line">${op('resetGrid','Hoàn tác')+op('saveGrid','Lưu sơ đồ','','primary')}</div></div>`);
 }
 function techView(r){
   const D=d(),v=D.config?.[r.id]||{},hours=P.lampHours(D,r.id);
   return block('Thông số kỹ thuật',form('devices',
    select('Màn chiếu','screen',['Silver Screen','Màn trắng','IMAX','Màn cong'],v.screen)+select('Âm thanh','sound',['Dolby Atmos','Dolby 7.1','DTS:X','Stereo'],v.sound)+
    number('Điều hòa (kW)','ac',v.ac??24,1,1000)+number('Dọn phòng (phút)','cleaning',v.cleaning??15,5,90)+number('Khử khuẩn UV (phút)','uv',v.uv??0,0,90)+
    input('Giờ bóng đèn','hours',hours.toFixed(2),'number','min="0" step="0.01" required')+number('Mốc bảo trì (giờ)','interval',v.interval??2000,1,50000)+
    input('Ngày bảo trì tới','service',v.service,'date','')+select('Bộ lọc phân cực 3D','polarizer',['Bình thường','Cần kiểm tra','Cần thay thế'],v.polarizer)+
    '<small class="wide">Giờ đèn mô phỏng tăng theo thời gian máy được đặt ở trạng thái bật. Khi thay bóng, đặt số giờ về 0.</small>',submit('Lưu thiết bị')));
 }
 function viewer(r,s){
   const all=d().shows.filter(t=>t.room===r.id&&t.day===day()&&t.status!=='cancelled');
   const live=all.find(t=>{
     const at=Date.parse(t.day+'T'+t.time+':00+07:00');
     return t.status!=='draft'&&at<=Date.now()&&at+C.filmBy(d(),t.film).duration*60000>Date.now();
   });
   const a=all.find(t=>t.id===ui.liveShow)||live||s.show;
   return block('Phòng '+r.id+' · '+C.category(r.id),
    '<div id="hallView" data-room="'+r.id+'" data-show="'+(a?.id||'')+'"></div>'+hint('Kéo để xoay, cuộn để phóng to. Chạm ghế hoặc tủ kính để xem chi tiết.'),
    selector('viewerShow',Object.fromEntries(all.map(t=>[t.id,t.time+' · '+C.filmBy(d(),t.film).title])),a?.id,'aria-label="Suất trực tiếp" data-pick="liveShow"'));
 }
 function halls(){
   const D=d(),r=C.rooms[room()-1],s=state().site.rooms[r.id],paused=C.roomPause(D,r.id,day());
   const config=D.config?.[r.id],shifts=W.shiftsOn(D,day()).filter(a=>+a.post===r.id);
   const avail=D.shows.filter(t=>t.room===r.id&&t.day===day());
   const admin=roleCan('schedule');
   const choose=admin?segments('floor',{1:'Tầng 1',2:'Tầng 2',3:'Tầng 3'},ui.floor):'';
   const strip=admin?`<div class="hallStrip">${cat(decks[ui.floor-1],id=>op('room',`<img src="./assets/cin${id}.webp" alt=""><span>${C.rooms[id-1].name}</span><small>${C.roomPause(D,id,day())?'Ngừng bán':C.category(id)}</small>`,id,'hallThumb',`aria-pressed="${r.id===id}"`))}</div>`:'';
   const controls=block('Phòng '+String(r.id).padStart(2,'0')+' · '+C.category(r.id),
    row('Máy chiếu',s.power?'Đang bật':'Đang tắt',op('togglePower',icon('projector')+(s.power?'Tắt máy':'Bật máy')))+
    '<h4>Đèn viền trong phòng</h4>'+segments('light',O.lights,s.light)+
    (admin?'<h4>Bán vé ngày '+fmtDay(day())+'</h4>'+form('pause',selector('reason',{'':'Đang mở bán',...Object.fromEntries(O.reasons.map(v=>[v,v]))},paused,'aria-label="Tình trạng phòng"'),submit('Áp dụng'),'line')+hint('Ngừng bán giữ nguyên các vé đã mua. Biển báo ngoài cửa sẽ chuyển màu cam.'):'')+
    hint('Màn hình '+e(config?.screen||'Silver Screen')+' · '+e(config?.sound||'Dolby Atmos')+' · '+(config?.ac??24)+' kW · '+P.cleaningMinutes(D,r.id)+' phút dọn.'),
    !state().inHall?op('walk','Tới cửa 3D','hall'+r.id):btn('closeDesk','Xem trong phòng'));
   const profile=block('Trực phòng',cat(shifts,t=>row(e(W.nameOf(D,t.employee))+' '+pill(W.workingTime(t).status,W.inProgress(t)?'green':''),t.start+'–'+t.end+' · '+e(t.role)))||hint('Chưa có phân công cho ngày này.'),admin?op('assign','Phân ca',r.id):'');
   return `<div class="line between toolLine">${choose}${admin&&!state().playing?op('view',icon('cube')+'Xem phòng 3D',r.id):''}</div>`+strip+
    `<div class="toolLine">${segments('hallTab',{control:'Điều khiển',viewer:'Phòng 3D trực tiếp',...(admin?{grid:'Sơ đồ ghế'}:{}),tech:'Kỹ thuật'},ui.tab)}</div>`+
    (ui.tab==='viewer'?viewer(r,s):ui.tab==='grid'?matrixView(r):ui.tab==='tech'?techView(r):grid(controls,profile+block('Suất trong ngày',cat(avail,t=>row(t.time+' · '+e(C.filmBy(D,t.film).title),C.salePause(D,t)||C.availability(D,t.id).free.length+' ghế trống',admin?btn('manageSeats','Ghế 3D',t.id):''))||hint('Chưa xếp suất.'),admin?btn('manageRoom','Xếp lịch',r.id):'')));
 }
 function optics(){
    const D=d(),g=P.glasses(D),all=Object.values(D.lenses||{}),total=k=>all.reduce((n,v)=>n+v[k],0);
    const options=D.shows.filter(s=>s.day===day()&&P.threeD(C.filmBy(D,s.film))&&(!state().scope||s.room===state().scope));
    const s=options.find(t=>t.id===ui.glassShow)||options[0],v=s&&P.glassesFor(D,s.id);
    const reminders=options.map(s=>{
      const info=P.glassesFor(D,s.id),left=P.outstanding(info),n=C.availability(D,s.id).sold.length-info.issued-info.single;
      const start=Date.parse(s.day+'T'+s.time+':00+07:00'),end=start+C.filmBy(D,s.film).duration*60000;
      const text=left&&Date.now()>=end?'Cần thu '+left+' kính':n>0&&start-Date.now()<=30*60000&&Date.now()<end?'Cần phát '+n+' kính':'';
      return text?row(pill(text,'gold'),e(showName(D,s)),op('lensSlot','Mở suất',s.id)):'';
    }).filter(Boolean);
    const maintenance=C.rooms.filter(r=>!state().scope||state().scope===r.id).map(r=>{
     const cfg=D.config?.[r.id]||{},n=P.lampHours(D,r.id),limit=cfg.interval||2000,alert=n>=limit||cfg.service&&cfg.service<=dateKey()||cfg.polarizer&&cfg.polarizer!=='Bình thường';
     return {r,cfg,n,limit,alert};
    }).sort((a,b)=>Number(!!b.alert)-Number(!!a.alert));
    const lensForms=grid(block('Kính theo suất 3D',s?`<select aria-label="Suất chiếu 3D" class="fullWidth" data-pick="glassShow">${cat(options,a=>opt(a.id,showName(D,a),s.id))}</select>`+
      hint(C.availability(D,s.id).sold.length+' vé · '+v.single+' kính một lần · Đã phát ở cổng '+P.lensSplit(D,s.id).gate+' · Trong phòng '+P.lensSplit(D,s.id).hall+' · Trả tốt '+v.returned+' · Hỏng '+v.broken+' · Mất '+v.lost)+
      form('transfer',select('Thao tác','action',role()==='clean'?{return:'Thu về UV',broken:'Nhận kính hỏng'}:role()==='tech'?Object.fromEntries(Object.entries(glassOptions).filter(([k])=>k!=='loss')):glassOptions)+number('Số kính','quantity',1,1),submit('Ghi nhận'),'fields',s.id):
      hint('Không có suất 3D phù hợp. Gắn định dạng 3D cho phim chưa bán, rồi đặt lịch và bán vé trước khi phát kính.')),
    block('Kho kính chung',hint('Kính một lần còn '+g.single+' · Đã thanh lý '+g.retired+' · Ghi mất '+total('lost'))+
      form('transfer',select('Quy trình','action',['clean','tech'].includes(role())?{clean:'Hoàn tất khử khuẩn UV'}:kioskOptions)+number('Số kính','quantity',1,1),submit('Cập nhật kho'))));
    return kpis([['eye','Kính sạch',g.clean,'Sẵn sàng cho mượn'],['people','Đang mượn',all.reduce((n,t)=>n+P.outstanding(t),0),'Tất cả phòng'],['rotateIcon','Đang xử lý UV',g.uv,'Chưa nhập lại kho sạch'],['help','Kính hỏng',g.bad,'Chờ thanh lý']])+(reminders.length?block('Nhắc phát và thu kính',reminders.join('')):'')+lensForms+
      (roleCan('halls')?block('Bảo trì máy chiếu',cat(maintenance,({r,cfg,n,limit,alert})=>row(r.name+' '+pill(alert?'Cần kiểm tra':'Bình thường',alert?'gold':'green'),n.toFixed(1)+' / '+limit+' giờ · Bộ lọc '+e(cfg.polarizer||'bình thường')+' · '+e(cfg.service||'Chưa đặt lịch'),op('technical','Thiết bị',r.id)))):'');
 }


 function filteredTeam(){
   return W.shiftsOn(d(),day()).filter(s=>(!ui.post||s.post===ui.post)&&(!ui.teamMember||s.employee===ui.teamMember));
 }
 const peopleList=()=>Object.fromEntries(d().staff.map(p=>[p.id,p.id+' · '+p.name]));
 function team(){
   const D=d(),shifts=filteredTeam(),late=countBy(shifts,s=>W.workingTime(s).late>0);
   const peak=[5,6,0].includes(new Date(day()+'T12:00').getDay());
   const evening=D.shows.filter(s=>s.day===day()&&s.time>='18:00'&&!C.salePause(D,s));
   const uncovered=[...new Set(evening.filter(s=>!W.shiftsOn(D,day()).some(a=>+a.post===s.room&&a.start<=s.time&&a.end>s.time)).map(s=>s.room))];
   const list=cat(shifts,s=>{
     const t=W.workingTime(s);
     return row(e(W.nameOf(D,s.employee))+' '+pill(s.employee)+' '+pill(t.status,W.inProgress(s)?'green':s.outAt?'':'gold')+(s.example?' '+pill('Ca mẫu'):''),
        e(W.postName(s.post))+' · '+e(s.role)+' · '+s.start+'–'+s.end+'<br>Vào '+W.hourMinute(s.inAt)+' · Ra '+W.hourMinute(s.outAt)+' · '+W.durationText(t.minutes)+(t.late?' · Trễ '+t.late+' phút':'')+(t.early?' · Về sớm '+t.early+' phút':'')+(s.correction?'<br>Điều chỉnh · '+e(s.correction):'')+(s.handover?'<br>Bàn giao · '+e(s.handover):''),
        (!s.inAt?op('editShift','Sửa',s.id)+op('removeShift','Hủy ca',s.id,'plain danger'):'')+(role()==='admin'&&s.day<=dateKey()?op('correct','Sửa công',s.id):''));
   });
   const editing=ui.shift&&D.shifts.find(a=>a.id===ui.shift);
   const correction=ui.adjust&&D.shifts.find(a=>a.id===ui.adjust);
   const assign=form('plan',select('Nhân viên','employee',peopleList(),editing?.employee||ui.person)+select('Phòng hoặc quầy','post',group,editing?.post||ui.post||'1')+
     select('Nhiệm vụ và quyền','role',W.staffRoles,editing?.role)+input('Ngày','day',editing?.day||day(),'date')+
     input('Bắt đầu','start',editing?.start||(peak?'17:00':'08:00'),'time')+input('Kết thúc','end',editing?.end||(peak?'23:59':'16:00'),'time'),
     (editing?op('resetShift','Hủy sửa'):'')+submit(editing?'Cập nhật ca':'Phân ca'),'fields',editing?.id);
   const fix=correction?block('Sửa công · '+e(W.nameOf(D,correction.employee)),form('correct',input('Giờ vào','start',W.hourMinute(correction.inAt),'time')+
       input('Giờ tan ca','end',W.hourMinute(correction.outAt),'time')+input('Lý do','reason','','text','required maxlength="160" minlength="3"','wide'),op('resetShift','Hủy')+submit('Ghi điều chỉnh'),'fields',correction.id)):'';
   return grid(fix+block(editing?'Chỉnh ca':'Phân công ngày '+fmtDay(day()),assign)+block('Thêm nhân viên',form('person',input('Họ tên','name','','text','required maxlength="48"'),submit('Thêm'),'line')),
     block(peak?'Cao điểm tối cuối tuần':'Điều phối suất tối',hint(evening.length+' suất sau 18h · '+uncovered.length+' phòng chưa đủ ca trực lúc mở suất. Chọn phòng để phân ca.')+
       `<div class="line">${cat(uncovered,id=>op('assign',C.rooms[id-1].name,id,'soft'))}</div>`)+
      block('Máy chấm công chung',hint('Chọn Nhân viên, mở Sổ ca và đi đến bàn điều hành tầng 1. Giờ Việt Nam được tính riêng với đồng hồ phim. Rạp chung ghi giờ máy chủ. Nhân viên đã vào ca có thể đi tới phòng được giao.')+
      hint('Cấp cao quản lý toàn rạp. Chi nhánh điều phối ca và bán hàng. Kỹ thuật vận hành máy chiếu. Vệ sinh thu kính và xử lý UV. Nhân viên bán hoặc soát vé làm việc tại vị trí được giao.')))+
     block('Bảng công · '+shifts.length+' ca',`<div class="line">${roomOptions('post',ui.post,{'':'Mọi phòng và quầy',...group})}${selector('teamMember',{'':'Mọi nhân viên',...peopleList()},ui.teamMember,'aria-label="Lọc nhân viên" data-pick="teamMember"')}</div>`+
     hint(countBy(shifts,W.inProgress)+' đang làm · '+late+' đi muộn · '+W.durationText(shifts.reduce((n,s)=>n+W.workingTime(s).minutes,0)))+(list||hint('Chưa có ca trùng bộ lọc.')),
     op('attendanceExport',icon('download')+'Bảng công'));
 }
 function timecard(){
   const D=d(),me=state().staffId,today=dateKey(),active=W.onDuty(D,me);
   const shifts=D.shifts.filter(s=>s.employee===me&&(s.day===today||W.inProgress(s))).sort((a,b)=>a.start.localeCompare(b.start));
   const station=machine();
   const receipts=C.soldAtCounter(D,today()).filter(o=>active&&o.shift===active.id);
   const sum=method=>receipts.reduce((n,t)=>n+((t.method==='cash')===method?t.amount:0),0);
   const pick=state().remote?pill(me+' · '+W.nameOf(D,me)):selector('employee',peopleList(),me,'data-pick="who" aria-label="Nhân viên mô phỏng"');
   return block('Máy chấm công chung',`<div class="line between">${pick}${pill(station?'Đã tới máy':'Bàn điều hành · Tầng 1',station?'green':'gold')}</div>`+
     hint('Giờ Việt Nam · '+new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+(state().remote?' · Tài khoản được phân công':' · Tài khoản mô phỏng'))+
     (station?'':op('walk',icon('pin')+'Đi tới máy chấm công','desk','primary'))+
     (cat(shifts,s=>{
       const t=W.workingTime(s);
       return row(e(W.postName(s.post))+' · '+e(s.role)+' '+pill(t.status,s.outAt?'':W.inProgress(s)?'green':'gold'),
        s.start+'–'+s.end+' · Vào '+W.hourMinute(s.inAt)+' · Ra '+W.hourMinute(s.outAt)+' · '+W.durationText(t.minutes)+(s.handover?'<br>Bàn giao · '+e(s.handover):''),
        station&&!active&&!s.inAt&&t.status!=='Vắng mặt'?op('punchIn','Vào ca',s.id,'primary'):'');
     })||hint('Hôm nay chưa có ca. Quản trị có thể thêm ca trong mục Ca & chấm công.'))+
     (active?`<div class="line">${op('walk',icon('pin')+'Đến vị trí trực',Number(active.post)?'hall'+active.post:['kiosk','food'].includes(active.post)?active.post+'1':active.post)+
        (roleCan('halls')?go('halls','Thiết bị phòng'):'')+(roleCan('optics')?go('optics','Kính 3D'):'')+(roleCan('scan')?go('scan','Soát vé'):'')}</div>`+
       (station?form('punchOut',number('Tiền mặt (₫)','cash',sum(true),0,999999999)+number('POS / QR (₫)','pos',sum(false),0,999999999)+'<label class="checkLine"><input type="checkbox" name="reconcile" required>Đã đối chiếu tiền và vé</label><label class="checkLine"><input type="checkbox" name="kit" required>Đã kiểm thiết bị và kính</label>'+input('Bàn giao ca (việc còn lại, kính, tiền quầy…)','handover','','text','maxlength="320" required','wide'),submit('Bàn giao và tan ca'),'fields',active.id):''):'')+
       '<details><summary>Lịch làm và lịch sử của tôi</summary>'+table(W.timesheet(D,D.shifts.filter(s=>s.employee===me)))+'</details>');
 }
 function ledger(){
    const D=d(),o=ui.ledger&&O.findReceipt(D,ui.ledger);
    if(o){
      const s=o.snapshot,a=s&&C.availability(D,o.show);
      const options=s?o.seats.map((q,i)=>select('Thay '+q,'seat'+i,Object.fromEntries([...o.seats,...a.free].filter(c=>P.typeOf(D,s.room,c)===P.typeOf(D,s.room,q)).map(x=>[x,x])),q)).join(''):'';
      return block(o.code,row(s?e(showName(D,s)):e(o.pack||'Đơn bắp nước'),(s?'Ghế '+o.seats.join(', ')+' · ':'')+basketText(o.food)+' · '+money(o.amount),o.canceled?pill('Đã hủy'):o.checked?pill('Đã soát','green'):pill('Chưa soát','gold'))+
        hint([o.buyer||'Người xem',o.demo?'Đơn mẫu':'',o.refund||''].filter(Boolean).map(e).join(' · ')),op('ledgerBack','Về danh sách'))+
        (o.pending?block(o.pending.kind==='move'?'Khách xin đổi ghế':'Khách xin hoàn vé',hint(e(o.pending.reason))+
          form('decline',input('Lý do nếu từ chối','reason','','text','required minlength="3" maxlength="160"','wide'),submit('Từ chối yêu cầu','soft danger'),'fields',o.code)):'')+
        (O.canRequest(o)?grid(!O.canRefund(o)?hint('Đã nhận món, không hoàn toàn bộ đơn.'):o.pending?.kind==='move'?'':block('Duyệt hoàn toàn bộ đơn',hint('Hoàn '+money(o.amount)+', trả lại ghế, vật tư và điều chỉnh điểm. Chỉ quản lý được duyệt.')+
          form('refund',input('Lý do hoàn','reason',o.pending?.reason||'','text','required minlength="3" maxlength="160"','wide'),submit('Xác nhận duyệt hoàn','soft danger'),'fields',o.code)),
        s&&o.pending?.kind!=='refund'?block('Duyệt đổi ghế',hint('Đổi trong cùng suất và cùng hạng, giữ mã vé và số tiền.')+form('moveSeats',options,submit('Duyệt đổi ghế'),'fields',o.code)):''):hint('Không hoàn vé mẫu, đơn đã hủy, đã soát hoặc đã sử dụng dịch vụ.'));
    }
    const pending=D.orders.filter(t=>t.pending);
    const list=O.ordersOn(D,day()).filter(o=>ui.type==='all'||(ui.type==='canceled'?o.canceled:!o.canceled&&(ui.type==='pending'?o.snapshot&&!o.checked:ui.type==='checked'?o.checked:ui.type==='counter'?o.buyer:!o.snapshot)));
    return `<div class="line between toolLine"><input type="search" data-lookup="orders" aria-label="Tìm đơn" placeholder="Mã, phim, khách…" value="${e(ui.orderSearch)}">${selector('type',{all:'Tất cả',pending:'Chưa soát',checked:'Đã soát',counter:'Bán tại quầy',food:'Bắp nước lẻ',canceled:'Đã hủy'},ui.type,'data-pick="type" aria-label="Trạng thái"')}</div>`+
      (pending.length?block('Chờ duyệt · Mọi ngày',cat(pending,t=>row(pill(t.pending.kind==='move'?'Đổi ghế':'Hoàn vé','gold')+' '+e(t.code),e(showName(D,t.snapshot))+' · '+e(t.pending.reason),op('receipt','Xử lý',t.code,'primary')))):'')+
      block('Đơn hàng · '+list.length,cat(list,t=>{
        const title=t.snapshot?showName(D,t.snapshot):t.pack||'Bắp nước và dịch vụ';
        const search=C.fold([t.code,title,t.buyer].join(' '));
        return `<div data-find="${e(search)}" ${search.includes(C.fold(ui.orderSearch))?'':'hidden'}>${row(e(title)+' '+(t.demo?pill('Mẫu'):''),t.code+' · '+e(t.buyer||'Người xem')+' · '+(t.canceled?'Đã hủy':t.checked?'Đã soát':t.snapshot?'Ghế '+t.seats.join(', '):basketText(t.food)),`<b>${money(t.amount)}</b>`+op('receipt','Chi tiết',t.code))}</div>`;
      })||hint('Không có đơn nào.'))+'<p hidden class="notFound">Không thấy đơn phù hợp.</p>';
 }
 function prices(){
   const D=d(),p=P.policy(D);
   return block('Giá vé và phụ thu (₫)',form('rates',
    number('Giá gốc suất mới','base',D.base,1000)+number('Cộng vào giá gốc suất tự xếp từ 18h','extra',D.extra)+
    number('VIP','vip',C.vipFee(D),0,1000000)+number('Sweetbox / chỗ','couple',p.couple)+number('Ghế tiếp cận','access',p.access)+
    number('Cuối tuần (Thứ 7, Chủ nhật)','weekend',p.weekend)+number('Ngày lễ thay cho cuối tuần','holiday',p.holiday)+
    input('Ngày lễ (YYYY-MM-DD, cách nhau bằng dấu phẩy)','holidays',p.holidays,'text','placeholder="2027-01-01, 2027-04-30"','wide')+
    cat(P.formats.slice(1),(f,i)=>number(f,'format'+(i+1),p['format'+(i+1)]))+number('Lồng tiếng','dubbing',p.dubbing)+
    input('Bắt đầu giờ vàng','from',p.from,'time')+input('Kết thúc giờ vàng','to',p.to,'time')+number('Phụ thu giờ vàng','peak',p.peak)+
    number('Giảm HSSV (%)','student',p.student,0,100)+number('Giảm người cao tuổi (%)','senior',p.senior,0,100)+
    `<label class="checkLine wide"><input name="apply" type="checkbox"> Cập nhật cả giá gốc của suất chưa bán ngày ${fmtDay(day())}</label><small class="wide">Phụ thu áp dụng cho các lần mua sau. Vé đã bán giữ nguyên giá. Phụ thu giờ vàng được cộng thêm vào giá gốc của suất.</small>`,submit('Lưu bảng giá')));
 }
 function deals(){
   const D=d(),types={percent:'Giảm theo %',fixed:'Giảm số tiền',gift:'Mua 2 tặng 1'};
   return grid(block('Tạo voucher',form('deal',input('Mã ưu đãi','code','','text','maxlength="20" required')+select('Hình thức','kind',types)+number('Mức giảm (% hoặc ₫)','value',10)+input('Ngày chiếu cuối','until','','date','')+'<small class="wide">Mua 2 tặng 1 tự giảm ghế giá thấp nhất cho mỗi 3 vé. Bỏ qua ô mức giảm.</small>',submit('Tạo mã')))+
    block('Điểm thành viên',hint('Nhập mã thành viên khi xác nhận đặt vé. Mỗi 10.000 ₫ tiền vé tích 1 điểm. Một điểm đổi 1.000 ₫ ở lần mua sau.')+
    (cat(Object.entries(D.points||{}),([k,n])=>row(e(k),'Số dư',pill(n+' điểm','green')))||hint('Chưa có thành viên.'))),
    block('Ưu đãi',cat(D.vouchers||[],v=>row(e(v.code),types[v.kind]+(v.kind==='gift'?'':v.kind==='fixed'?' · '+money(v.value):' · '+v.value+'%')+(v.until?' · Đến '+v.until:''),op('disable',v.disabled?'Bật':'Tắt',v.code)))||hint('Chưa có mã ưu đãi.')));
 }
 function stock(){
   const D=d(),sku=ui.sku&&product(D,ui.sku);
   const bundle=ui.category==='bundles';
   const materials=ui.category==='raw';
   const opts=Object.fromEntries(products(D).filter(t=>t.category!=='service'&&t.category!=='combo').map(t=>[t.id,t.label]));
   const top=`<div class="toolLine">${segments('category',{...categories,raw:'Nguyên liệu',bundles:'Combo phim'},ui.category)}</div>`;
   if(materials)return top+block('Kiểm kê kho nguyên liệu',hint('Định mức mô phỏng cho mỗi bắp là 60 g. Mỗi đồ uống pha chế dùng 1 ly, 1 ống hút và 20 ml syrup.')+
     form('raw',cat(Object.entries(ingredients),([id,[label]])=>number(label,id,supplies(D,id),0,999999)),submit('Lưu tồn kho')));
   if(bundle)return top+grid(block('Combo theo phim',form('pack',input('Tên combo','name','','text','required maxlength="70"','wide')+
     select('Phim','film',Object.fromEntries(D.films.filter(f=>!f.archived).map(f=>[f.id,f.title])))+number('Giá bán (₫)','price',69000,1000)+
     select('Món thứ nhất','a',opts,'pop')+number('Số lượng','qa',1,1,5)+select('Món thứ hai','b',opts,'drink')+number('Số lượng','qb',1,1,5)+number('Ly 3D giới hạn','cups',1,0,12),submit('Tạo combo'))),
     block('Thực đơn theo phim',cat(D.bundles||[],b=>row(e(b.name)+' · '+money(b.price),e(C.filmBy(D,b.film)?.title)+' · '+basketText(b.items),op('packEnabled',b.active?'Ngừng bán':'Mở lại',b.id)))||hint('Chưa có combo theo phim.')));
   if(sku)return top+block(e(sku.label),form('product',number('Giá (₫)','price',sku.price)+
     (sku.stock===null?'':number('Số lượng trong kho','stock',sku.stock,0,999999)+number('Ngưỡng báo sắp hết','threshold',sku.threshold,0,999999))+
     `<label class="checkLine"><input name="paused" type="checkbox" ${sku.paused?'checked':''}>Tạm ngừng bán</label>`,
     op('category','Quay lại',ui.category)+submit('Lưu thay đổi'),'fields',sku.id));
   return top+block(categories[ui.category],cat(products(D).filter(v=>v.category===ui.category),v=>`<div class="sku">${visual(v)}${row(v.label+' '+(v.paused?pill('Ngừng bán','gold'):capacity(D,v.id)<=v.threshold?pill('Sắp hết','gold'):''),money(v.price)+' · '+(v.stock===null?'Dịch vụ':'Tồn '+v.stock+' · Đủ nguyên liệu bán '+capacity(D,v.id)),op('sku','Điều chỉnh',v.id))}</div>`));
 }


 function activity(){
   const actions=d().activity||[];
   return block('Lịch sử thao tác',hint(state().remote?'Hiển thị 50 sự kiện gần nhất. Xuất CSV để xem toàn bộ lịch sử, người thực hiện và thay đổi trước / sau.':'Sự kiện được lưu trên trình duyệt. Mở Rạp chung để dùng nhật ký máy chủ.')+
    cat(actions,a=>row(e(a.action)+' '+pill(a.actor||'Hệ thống'),e(a.detail)+(a.diff?.length?'<details><summary>Trước và sau</summary>'+table([['Trường','Trước','Sau'],...a.diff])+'</details>':''),'<small>'+new Date(a.at).toLocaleString('vi-VN')+'</small>'))+
    (!actions.length?hint('Chưa có thao tác nào được ghi.'):''),
    op('exportLog','Xuất CSV'));
 }
 function render(p){
   const f={studio,games,stats:dashboard,reports,schedule,movies:films,halls,optics,ledger,prices,deals,stock,team,logs:activity}[p];
   if(!f)return null;
   must(roleCan(p),'Vai trò này không được phép mở mục đã chọn.');
   if(state().scope&&p==='halls'&&state().scope!==room())setRoom(state().scope);
   return f();
 }
 const actions={
   games:'machine',stats:'mode',reports:'samples range xlsx pdf',movies:'film filmBack confirmDelete',schedule:'status copy pickShow clearShow drop pauseShow special',
   halls:'room view technical tab hallTab togglePower light devices',team:'assign plan correct removeShift resetShift editShift person attendanceExport',
   ledger:'receipt ledgerBack moveSeats refund decline',stock:'category sku packEnabled raw product pack',
   prices:'rates',deals:'deal disable',optics:'transfer lensSlot',logs:'exportLog'
 };
 function checkAction(k){
   if(['punchIn','punchOut','who'].includes(k)){
     must(state().employee,'Hãy vào vai nhân viên.');return;
   }
   if(k==='walk')return;
   if(['saveGrid','paint','brush','duration','resetGrid','pause','floor'].includes(k))must(roleCan('schedule'),'Chỉ quản lý được chỉnh phòng.');
   else{
     const section=Object.keys(actions).find(p=>actions[p].split(' ').includes(k));
     must(section&&roleCan(section),'Vai trò này không được thực hiện thao tác đó.');
   }
   if(['correct','removeShift'].includes(k))must(role()==='admin'||k!=='correct','Cần quản lý cấp cao.');
   if(state().scope&&['devices','light','togglePower'].includes(k))must(room()===state().scope,'Chỉ thao tác trên phòng được giao.');
 }
 async function dragMove(id,target){
   must(page()==='schedule'&&roleCan('schedule'),'Hãy mở lịch chiếu.');
   const [r,time]=target.split('/'),s=C.showBy(d(),id);
   if(!s||s.day!==day())throw Error('Vui lòng chọn lại suất.');
   if(+r===s.room&&s.time===time)return;
   await change(v=>{C.setShow(v,{...s,time,room:+r,auto:false});logAction(v,'Di chuyển suất',showName(v,s)+' đến '+C.titleRoom(+r)+' · '+time);},{kind:'move',key:id,day:day(),room:+r,time});
   ui.picked='';rerender('Đã chuyển suất đến '+C.titleRoom(+r)+' lúc '+time+'.');
 }
 async function action(k,key){
   checkAction(k);
   switch(k){
    case 'walk':return route(key);
    case 'view':return ctx.inspect(+key);
    case 'mode':if(state().remote)return;ctx.mode(key);return rerender('Đang mô phỏng vai '+deviceRoles[key]+'.');
    case 'lensSlot':ui.glassShow=key;break;
    case 'range':ui.range=key;break;
    case 'samples':ui.samples=!ui.samples;break;
    case 'xlsx':if(state().remote)return ctx.team.report('xlsx',day(),page()==='stats'?'day':ui.range);return excel('SmartCinema-'+daySummary().prefix,daySummary().tables);
    case 'pdf':if(state().remote)return ctx.team.report('pdf',day(),page()==='stats'?'day':ui.range);return printReport(daySummary(),desk);
    case 'exportLog':if(state().remote){
      const entries=await ctx.team.history();
      return O.exportTable('Nhat-ky-'+day(),[['STT','Giờ Việt Nam','Tài khoản','Quyền','Tác vụ','Trường','Trước','Sau'],...entries.flatMap(r=>(r.detail.length?r.detail:[['',null,null]]).map(([p,a,b])=>[r.seq,new Date(r.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),r.actor,r.role,r.action,p,JSON.stringify(a),JSON.stringify(b)]))]);
    }return O.exportTable('Nhat-ky-'+day(),[['Thời điểm','Vai trò','Tác vụ','Chi tiết'],...(d().activity||[]).map(a=>[new Date(a.at).toLocaleString('vi-VN'),a.actor,a.action,a.detail])]);
    case 'film':ui.film=+key;return rerender('',false);
    case 'filmBack':ui.film=null;return rerender('',false);
    case 'confirmDelete':{
      const n=d().shows.filter(s=>s.day>=dateKey()&&s.film===+key).length;
      if(!confirm('Xóa '+C.filmBy(d(),+key).title+' khỏi kho? Còn '+n+' suất trong lịch. Chỉ xóa được khi mọi suất đã hủy và mở khóa.'))return;
      await change(v=>O.deleteMovie(v,+key),{kind:k,key});ui.film=null;return rerender('Đã xóa phim khỏi kho.',false);
    }
    case 'pickShow':{
      const s=C.showBy(d(),key);
      must(!C.sold(d(),key).length&&!s.special,'Không di chuyển suất đã bán vé hoặc suất đặc biệt.');
      ui.picked=ui.picked===key?'':key;break;
    }
    case 'clearShow':ui.picked='';break;
    case 'drop':if(ui.picked)return dragMove(ui.picked,key);return ctx.addAt(key);
    case 'pauseShow':await change(v=>O.switchShow(v,key),{kind:k,key});break;
    case 'special':await change(v=>{
      const s=C.showBy(v,key);s.special=!s.special;logAction(v,s.special?'Khóa suất đặc biệt':'Mở khóa suất',showName(v,s));
    },{kind:k,key});ui.picked='';break;
    case 'room':case 'technical':
      must(!state().scope||state().scope===+key,'Không phải phòng được phân công.');
      setRoom(+key,k==='room'?'control':'tech');return open('halls');
    case 'floor':setRoom(decks[+key-1][0]);break;
    case 'hallTab':must(key!=='grid'||roleCan('schedule'),'Chỉ quản lý được chỉnh ghế.');ui.tab=key;ui.grid=null;break;
    case 'light':await change(v=>O.setDevices(v,room(),{light:key}),{kind:k,key,room:room()});break;
    case 'togglePower':await change(v=>O.setDevices(v,room(),{power:!O.devices(v,room()).power}),{kind:k,room:room()});break;
    case 'brush':ui.brush=key;break;
    case 'duration':ui.grid.duration=+key;break;
    case 'paint':{
       const g=ui.grid;
       if(ui.brush in P.tiers){g.matrix[key]=ui.brush;delete g.faults[key];delete g.minutes[key];}
       else if(g.matrix[key]!=='off'){g.faults[key]=ui.brush;g.minutes[key]=g.duration;}
       else throw Error('Hãy tạo ghế trước khi đánh dấu bảo trì.');
       break;
    }
    case 'resetGrid':ui.grid=null;break;
    case 'saveGrid':await change(v=>{
      must(ui.grid.version===v.version,'Sơ đồ đã thay đổi, hãy mở lại.');
      P.setMatrix(v,room(),ui.grid.matrix,ui.grid.faults,dateKey(),ui.grid.minutes);
      logAction(v,'Sơ đồ ghế',titleRoom(room())+' · '+P.closedSeats(v,room()).length+' vị trí không bán');
    },{kind:k,room:room(),...ui.grid});return rerender('Đã cập nhật sơ đồ 3D và toàn bộ suất của phòng.');
    case 'assign':ui.post=key;ui.teamMember='';ui.shift='';ui.adjust='';return open('team');
    case 'resetShift':ui.adjust=ui.shift='';break;
    case 'editShift':case 'correct':ui.shift=k==='editShift'?key:'';ui.adjust=k==='correct'?key:'';return rerender('',false);
    case 'removeShift':if(!confirm('Hủy ca chưa chấm công này?'))return;await change(v=>W.removeShift(v,key),{kind:k,key});ui.shift='';break;
    case 'attendanceExport':return excel('Bang-cong-'+day(),{'Bảng công':W.timesheet(d(),filteredTeam())});
    case 'punchIn':await change(v=>W.punch(v,key,state().staffId,'in',machine()?'desk':''),{kind:k,key,atDesk:machine()});return rerender('Đã chấm công vào ca. Bạn có thể đi tới vị trí trực.');
    case 'receipt':ui.ledger=key;return rerender('',false);
    case 'ledgerBack':ui.ledger='';break;
    case 'disable':await change(v=>{const voucher=v.vouchers.find(t=>t.code===key);voucher.disabled=!voucher.disabled;logAction(v,voucher.disabled?'Tắt ưu đãi':'Bật ưu đãi',key);},{kind:k,key});break;
    case 'category':ui.category=key;ui.sku='';return rerender('',false);
    case 'sku':ui.sku=key;return rerender('',false);
    case 'packEnabled':await change(v=>{const b=v.bundles.find(b=>b.id===key);b.active=!b.active;logAction(v,'Tình trạng combo',b.name+' · '+(b.active?'Bán':'Dừng'));},{kind:k,key});break;
   }
   rerender();
 }
 async function commit(k,key,a){
   checkAction(k);
   const cmd={kind:k,key,values:a,film:ui.film,day:day(),room:room(),filter:state().filter,atDesk:machine()};
   const {message,person}=await change(v=>applyForm(v,cmd,state()),cmd);
   if(k==='film')ui.film=null;
   if(k==='person')ui.person=person;
   if(k==='plan'){ui.shift='';ui.post='';ui.teamMember='';setDay(a.day);}
   if(k==='correct')ui.adjust='';
   if(k==='product')ui.sku='';
   if(['decline','refund'].includes(k))ui.ledger='';
   rerender(message,false);
 }
 let drag='';
 desk.addEventListener('dragstart',ev=>{
   const b=ev.target.closest('[draggable=true][data-act="op-pickShow"]');
   if(!b)return;
   drag=b.dataset.key;ev.dataTransfer.setData('text/plain',drag);ev.dataTransfer.effectAllowed='move';
 });
 desk.addEventListener('dragover',ev=>{
   if(!drag)return;
   const to=ev.target.closest('[data-drop]');
   if(to){ev.preventDefault();to.classList.add('dropHere');}
 });
 desk.addEventListener('dragleave',ev=>ev.target.closest('[data-drop]')?.classList.remove('dropHere'));
 desk.addEventListener('dragend',()=>{drag='';desk.querySelectorAll('.dropHere').forEach(t=>t.classList.remove('dropHere'));});
 desk.addEventListener('drop',ev=>{
   const cell=ev.target.closest('[data-drop]');if(!drag||!cell)return;
   ev.preventDefault();cell.classList.remove('dropHere');
   dragMove(drag,cell.dataset.drop).catch(err=>note(err.message));drag='';
 });
 desk.addEventListener('change',ev=>{
   const k=ev.target.dataset.pick,value=ev.target.value;if(!k)return;
   try{
     if(k==='who'){ctx.assignStaff(value);setDay(dateKey());}
     else if(k==='opDate'){
       if(!value||value.length!==10)return;
       setDay(value);resetDraft();
     }else if(k==='slot')ui.clock=value;
     else if(['type','post','teamMember','glassShow','liveShow'].includes(k))ui[k]=value;
     else return;
     rerender('',k!=='opDate');
   }catch(err){note(err.message);}
 });
 desk.addEventListener('input',ev=>{
   if(!ev.target.dataset.lookup)return;
   if(ev.target.dataset.lookup==='orders')ui.orderSearch=ev.target.value;
   const matches=C.fold(ev.target.value);
   desk.querySelectorAll('[data-find]').forEach(a=>{a.hidden=!a.dataset.find.includes(matches);});
   const none=desk.querySelector('.notFound');if(none)none.hidden=!!desk.querySelector('[data-find]:not([hidden])');
 });
 return {samples:()=>ui.samples,range:()=>page()==='stats'?'day':ui.range,shell,render,action,commit,setRoom,timecard,roleCan,resetDraft};
}
export function poster(f){
 return f.poster||f.art?`<img class="filmPoster" src="${e(f.poster||f.art)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:`<span class="filmPlaceholder">${icon('screen')}</span>`;
}
