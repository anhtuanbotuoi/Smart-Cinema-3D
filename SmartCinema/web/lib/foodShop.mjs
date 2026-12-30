import {visual,products,fee,capacity,categories,formatPrice,basketText} from './menu.mjs';
const photos=['combo','duo','family','friends','light','movie','pop','cheese','caramel','chips','hotdog','nachos'];
const drinks=['drink','water','peach','lychee','milk','orange','lemon','coffee','matcha','cocoa'];
export function menuPhoto(v){
 const cold=drinks.includes(v.id),index=(cold?drinks:photos).indexOf(v.id);
 if(index<0)return visual(v);
 const cols=cold?5:4,rows=cold?2:3;
 return `<span class="realProduct${cold?' iced':''}" aria-hidden="true" style="background-position:${(index%cols)*100/(cols-1)}% ${Math.floor(index/cols)*100/(rows-1)}%"></span>`;
}
export function foodShop({d,basket,code,shelf,level,option,button,primary,ic,escapeText,processing}){
 const valid=d.orders.filter(o=>!o.demo&&!o.buyer&&!o.canceled&&!o.pending);
 const stock=products(d),total=fee(basket,null,d),selected=stock.filter(v=>basket[v.id]);
 const n=selected.reduce((sum,v)=>sum+basket[v.id],0);
 const qty=v=>basket[v.id]||0;
 const left=v=>Math.max(0,Math.min(10,capacity(d,v.id)));
 const action=(v,plus)=>button(plus?'more':'less',ic(plus?'plus':'minus'),v.id,'portion',`aria-label="${plus?'Thêm':'Bớt'} ${v.label}" ${(processing||(plus?qty(v)>=left(v):!qty(v)))?'disabled':''}`);
 const cards=stock.filter(v=>v.category===shelf&&v.active!==false).map(v=>{
   const paused=!left(v),blocked=v.id==='help'&&!code;
   return `<article class="foodTile${qty(v)?' picked':''}${paused?' unavailable':''}">
     <div class="dishArt">${menuPhoto(v)}${paused?`<b>${v.paused?'Tạm ngừng':'Hết món'}</b>`:''}</div>
     <div class="dishText"><h3>${v.label}</h3><p>${v.desc}</p></div>
     <div class="priceLine"><strong>${formatPrice(v.price)}</strong>
       ${blocked?button('book','Cần vé','','plain'):qty(v)?
        `<div class="portions">${action(v,false)}<b>${qty(v)}</b>${action(v,true)}</div>`:action(v,true)}
     </div>
   </article>`;
 }).join('');
 const specials=shelf==='combo'?(d.bundles||[]).filter(b=>b.active).map(b=>`<div class="order specialMeal"><div><b>${escapeText(b.name)}</b><p class="sub">${basketText(b.items)} · ${b.cups||0} ly 3D</p></div>${primary('bundle','Mua riêng · '+formatPrice(b.price),b.id,processing)}</div>`).join(''):'';
 return `<div class="market">
  <section class="displayMenu"><div class="categories">${Object.entries(categories).map(([id,name])=>button('shelf',name,id,'foodCat',`aria-pressed="${id===shelf}"`)).join('')}</div>
    ${specials}<div class="foodGrid">${cards}</div>
  </section>
  <aside class="foodBill">
   <div class="billTitle"><h3>Đơn của bạn</h3><span>${n} món</span></div>
   <label class="chooseTicket">Hình thức mua<select id="snackTicket">${option('','Mua riêng, không cần vé',code)}${valid.map(o=>option(o.code,d.films.find(f=>f.id===o.snapshot.film)?.title+' · '+o.snapshot.time+' · '+o.seats.join(', '),code)).join('')}</select></label>
   <div class="billLines">${selected.map(v=>`<div class="billItem"><b>${qty(v)}×</b><div>${v.label}<strong>${formatPrice(qty(v)*v.price)}</strong></div>${button('removeMeal',ic('x'),v.id,'billDelete',`aria-label="Xóa ${v.label}"`)}</div>`).join('')||
      `<div class="billIntro">${ic('cup')}<p>Chọn món bạn thích bằng nút <strong>+</strong></p></div>`}</div>
   <div class="billBottom"><div class="billSum"><span>Tổng cộng</span><strong>${total?formatPrice(total):n?'Miễn phí':'0 ₫'}</strong></div>
   ${primary('snackBuy',processing?'Đang ghi đơn…':total?'Xác nhận mua':n?'Nhận phiếu':'Xác nhận mua',code,!n||processing)}
   <div class="billLocation">${ic('pin')}<span>${selected.length&&selected.every(v=>v.category==='service')?'Quầy dịch vụ':'Ô 02 · Nhận đồ'} · Tầng ${level}</span></div></div>
  </aside>
 </div>`;
}
