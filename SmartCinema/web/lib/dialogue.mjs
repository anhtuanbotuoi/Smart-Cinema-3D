import * as C from './cinema.mjs';
import {counterNumber} from './pickups.mjs';
import {counters,personAt} from './cast.mjs';
import {categories,snacks,basketText,fee,formatPrice,product,products,capacity,verifyBag} from './menu.mjs';
import {tiers,unitPrice,formatName} from './policy.mjs';
const {money,titleRoom,fmtDay,fold}=C;
const opt=(label,next,terms='',kind='')=>({label,next,terms,kind});
const main=(label,next,terms='')=>opt(label,next,terms,'main');
const confirm=(label,next)=>opt(label,next,'','commit');
const words=t=>fold(t).trim().split(/ +/).filter(Boolean);
const details=s=>titleRoom(s.room)+' · '+fmtDay(s.day)+' · '+s.time;
export const orderName=(d,o)=>C.filmBy(d,o.snapshot.film).title+' · '+details(o.snapshot)+' · Ghế '+o.seats.join(', ');
const sameCart=(a,b)=>snacks.every(v=>(a[v.id]||0)===(b[v.id]||0));
// The conversation only quotes live stock. A protected final reply is required to issue an order.
export class Conversation{
 constructor({read,change,onAction,station,employee,turn=0,ticket=null,level=1}){
   this.read=read;this.change=change;this.onAction=onAction;
   this.station=station;this.employee=employee;this.turn=turn;
   this.level=level;this.person=personAt(station,employee,turn,level);this.counter=counters[station];
   this.ticket=ticket;this.link=ticket&&!employee?ticket.code:'';
   this.messages=[];this.bag={};this.choices=[];this.places=[];this.count=1;
   this.grade='Thường';this.day=C.dateKey();this.request=crypto.randomUUID();
   if(employee&&station==='food'){
     const p=this.person;
     if(p.name==='Khánh'){
       const loose={pop:1,drink:1},combo=fee(p.bag,null,this.d),separate=fee(loose,null,this.d);
       if(separate<combo)p.bag=loose;
       p.end='Cảm ơn bạn đã so sánh giá giúp mình!';
     }
     if(p.name==='Lê'){
       p.want='Cho mình một phần bắp rang nhé.';p.wrong='Mình chỉ cần bắp rang thôi.';p.end='Cảm ơn bạn!';
     }
   }
   this.start();
 }
 get d(){return this.read();}
 get key(){return this.station+'-'+this.turn;}
 say(text,...options){
   if(text)this.messages.push({text,mine:false});
   this.choices=options.flat().filter(Boolean);this.hint='';
 }
 choose(i,text=''){
   const action=this.choices[i];if(!action||this.waiting)return;
   if(text&&action.kind==='commit'){this.hint='Bấm nút xác nhận để hoàn tất.';return;}
   this.messages.push({text:text||action.label,mine:true});this.hint='';
   const failed=e=>{
     this.messages.push({text:e.message,mine:false});
     this.choices=[main('Kiểm tra lại',()=>this.onAction('reset')),this.leave()];
   };
   try{
     const pending=action.next();
     if(pending?.then){
       this.waiting=true;
       return pending.catch(failed).finally(()=>{this.waiting=false;});
     }
   }catch(e){failed(e);}
 }
 type(raw){
   const value=fold(raw.trim()).trim();
   if(!value)return;
   const input=words(value);
   const results=this.choices.map((o,i)=>{
     const aliases=[o.label,...o.terms.split('|')].map(t=>fold(t).trim()).filter(Boolean);
     let score=0;
     for(const a of aliases){
       if(a===value)score=1000;
       else if((' '+value+' ').includes(' '+a+' '))score=Math.max(score,100+a.length);
       else{
         const keys=words(a),hits=keys.filter(x=>input.includes(x)&&!['cho','toi','minh','anh','va','co','la','em','a','muon'].includes(x));
         if(hits.length>=Math.min(2,keys.length)||hits.some(x=>x.length>=4))score=Math.max(score,hits.length*6+hits.length/keys.length);
       }
     }
     return {i,score};
   }).sort((a,b)=>b.score-a.score);
   if(!results[0]?.score||results[0].score===results[1]?.score){
     this.hint='Bạn thử nói rõ hơn hoặc chọn một câu trả lời bên dưới nhé.';return;
   }
   return this.choose(results[0].i,raw.trim());
 }
 leave(){return opt('Kết thúc trò chuyện',()=>this.onAction('close'),'tạm biệt|thoát|hủy','quiet');}
 next(){return opt('Mời khách tiếp theo',()=>this.onAction('next'),'khách khác|khách tiếp','main');}
 get total(){return (this.price?.total||0)+fee(this.bag,null,this.d);}
 get film(){return this.show&&C.filmBy(this.d,this.show.film);}
 get summary(){
   if(this.result)return [this.result.code,this.result.snapshot?orderName(this.d,this.result):basketText(this.result.food)];
   return [this.show&&this.film?.title+' · '+details(this.show),
    this.places.length?this.grade+' · '+this.places.join(', '):'',basketText(this.bag)].filter(Boolean);
 }
 start(){
   if(this.station==='gate')return this.gate();
   if(this.employee){
     const hello=this.station==='food'?'Chào bạn, hôm nay bạn muốn dùng gì ạ?':'Chào bạn, mình giúp bạn chọn suất nào ạ?';
     return this.say(this.turn%2?'Bạn ơi, cho mình hỏi một chút được không?':'Chào bạn, đến lượt mình rồi phải không?',
       main(hello,()=>this.requestOrder(),'chào|mời|xin chào'),
       opt('Bạn đã chọn món hay cần tư vấn thêm?',()=>this.requestOrder(),'tư vấn'),
       opt('Xin chờ một chút, mình đang kiểm tra quầy.',()=>this.say('Không sao, mình chờ được. Khi nào xong bạn gọi mình nhé!',main('Mình sẵn sàng rồi. Bạn cần gì ạ?',()=>this.requestOrder(),'sẵn sàng'),this.next())),
       this.next());
   }
   if(this.station==='food')return this.foodWelcome();
   return this.welcome();
 }
 welcome(text='Chào bạn, mình là '+this.person.name+'. Bạn muốn đặt vé hay cần mình tư vấn phim hôm nay?'){
   const pool=this.d.shows.filter(s=>!C.salePause(this.d,s)&&s.day===this.day);
   this.say(text,main('Mình muốn mua vé',()=>this.amount(),'vé|mua vé|đặt vé|mua|chào'),
    opt('Tư vấn phim cho mình',()=>this.advice(),'phim|gợi ý|tư vấn'),
    opt('Phòng VIP khác phòng thường thế nào?',()=>{
      const n=Math.min(...pool.map(s=>C.ticketPrice(this.d,s)));
      this.welcome((pool.length?'Vé hôm nay từ '+money(n)+'. ':'')+'Phòng thường có ghế đỏ. Mỗi tầng có hai phòng VIP, toàn bộ ghế là ghế bành bọc da màu mật ong, có tựa đầu, đệm chân và khay cốc. Mỗi ghế VIP phụ thu '+money(C.vipFee(this.d))+'. Bạn có thể xem thử từ ghế trên sơ đồ trước khi mua.');
    },'giá|vip|ghế|bao nhiêu'),
    opt('Mình muốn tự chọn trên sơ đồ',()=>this.onAction('book'),'sơ đồ|tự chọn'),
    opt('Quầy bắp nước ở đâu?',()=>this.say('Quầy bắp nước nằm ngay cạnh quầy vé ở tầng '+this.level+'. Bạn cũng có thể thuê chăn, gửi đồ hoặc mượn đệm cho trẻ em ở đó.',main('Dẫn mình tới quầy bắp nước',()=>this.onAction('go-food'),'dẫn đường'),opt('Mình muốn hỏi thêm',()=>this.welcome())),'bắp|nước|dịch vụ'),
    this.leave());
 }
 advice(){
   const titles=['hoạt hình','kinh dị','tình cảm','gia đình','phiêu lưu','hành động','hài','tâm lý','trinh thám','khoa học viễn tưởng','chiến tranh','âm nhạc'];
   this.say('Hôm nay bạn thích xem thể loại nào?',titles.map(t=>opt(t[0].toUpperCase()+t.slice(1),()=>{
     const f=this.d.films.find(v=>!v.archived&&(t!=='gia đình'||v.age==='P')&&fold(v.genre).includes(fold(t))&&this.available(1).some(s=>s.film===v.id));
     if(!f)return this.say('Thể loại này hiện chưa có suất trống. Bạn muốn đổi gu không?',main('Xem thể loại khác',()=>this.advice()),opt('Xem lịch chiếu',()=>this.onAction('book')));
     this.say('Mình gợi ý “'+f.title+'” ('+f.age+', '+f.duration+' phút). '+f.description,main('Mình chọn phim này',()=>this.amount(f.id),'chọn|đặt'),opt('Gợi ý phim khác',()=>this.advice(),'khác'),this.leave());
   })),opt('Quay lại',()=>this.welcome()));
 }
 amount(movie=null){
   this.movie=movie;
   this.say('Bạn đi mấy người? Mình sẽ tìm các ghế liền nhau, không bị ngăn bởi lối đi.',
    [1,2,3,4].map((n,i)=>opt(n+' vé',()=>{this.count=n;this.grade='Thường';this.films();},n+'|'+['một','hai','ba','bốn'][i]+'|'+n+' người')),
    opt('Nhóm đông hơn, để mình chọn trên sơ đồ',()=>this.onAction('book'),'nhóm|sơ đồ'));
 }
 available(n,grade='all'){
   return this.d.shows.filter(s=>!C.filmBy(this.d,s.film)?.archived&&s.day===this.day&&C.suggestSeats(this.d,s.id,n,grade).length===n);
 }
 films(){
   this.show=null;this.places=[];this.price=null;
   const pool=this.available(this.count);
   const movies=this.d.films.filter(f=>pool.some(s=>s.film===f.id));
   if(this.movie&&movies.some(f=>f.id===this.movie))return this.times(this.movie);
   this.say(movies.length?'Các phim này còn đủ '+this.count+' chỗ liền nhau ngày '+fmtDay(this.day)+'. Bạn chọn phim nào?':'Không còn cụm ghế phù hợp trong ngày này.',
    movies.map(f=>opt(f.title+' · '+f.age,()=>this.times(f.id),f.title)),
    opt(this.day===C.dateKey()?'Xem ngày mai':'Xem hôm nay',()=>{this.day=C.dateKey(this.day===C.dateKey()?1:0);this.movie=null;this.films();},this.day===C.dateKey()?'mai':'hôm nay'),
    opt('Đổi số vé',()=>this.amount(),'số vé'));
 }
 times(id){
   this.movie=id;this.places=[];this.show=null;this.price=null;const f=C.filmBy(this.d,id),pool=this.available(this.count).filter(s=>s.film===id);
   this.say('“'+f.title+'” dài '+f.duration+' phút. Suất ngày '+fmtDay(this.day)+' có giá dưới đây, đã tính theo hạng phòng. Bạn muốn xem lúc nào?',
     pool.map(s=>opt(s.time+' · '+titleRoom(s.room)+' · '+formatName(f)+' · từ '+money(C.ticketPrice(this.d,s)),()=>{this.show={...s};this.tiers();},s.time+'|'+parseInt(s.time)+' giờ|'+parseInt(s.time)+'h')),
     opt('Đổi phim hoặc ngày',()=>{this.movie=null;this.films();},'đổi phim|đổi ngày'));
 }
 pick(grade,pref='giữa'){return C.suggestSeats(this.d,this.show.id,this.count,grade,pref);}
 tiers(){
   const s=this.show;
   this.say('Đây là phòng '+C.category(s.room)+'. Mình báo giá mỗi ghế để bạn xác nhận nhé.',
    Object.values(tiers).slice(0,4).filter(t=>this.pick(t).length).map(t=>opt(t+' · '+money(unitPrice(this.d,s,Object.keys(tiers).find(k=>tiers[k]===t))),()=>{
      this.grade=t;const opts=[],seen=new Set();
      for(const p of t==='VIP'?['giữa','lối đi','cuối','đầu']:['cuối','đầu','lối đi','giữa']){
        const places=this.pick(t,p),key=places.join(', ');if(!places.length||seen.has(key))continue;
        seen.add(key);opts.push(opt('Ghế '+key+' · '+money(C.quote(this.d,s,places).total),()=>{this.select(places);this.addOn();},key+'|'+p));
      }
      this.say('Đây là các vị trí còn trống cho '+this.count+' vé '+t+'. Bạn muốn ngồi ghế nào?',opts,opt('Chọn lại',()=>this.tiers(),'đổi'),opt('Tự chọn ghế trên sơ đồ',()=>this.onAction('choose',s.id),'sơ đồ'));
    },t)),opt('Chọn lại giờ',()=>this.times(s.film),'giờ'));
 }
 select(places){this.places=places;this.price=C.quote(this.d,this.show,places);}
 addOn(){
   this.say('Mình đã chọn ghế '+this.places.join(', ')+' cho bạn. Bạn có muốn kèm bắp nước hay dùng dịch vụ của rạp không?',
     main('Mình chỉ lấy vé',()=>{this.bag={};this.pay();},'không|chỉ vé|chỉ lấy vé'),
     capacity(this.d,'combo')>0&&opt('Thêm một combo bắp và nước · '+formatPrice(product(this.d,'combo').price),()=>{this.bag={combo:1};this.pay();},'combo|bắp'),
     opt('Xem thực đơn và dịch vụ',()=>this.browse(),'thực đơn|đồ ăn|dịch vụ|đồ uống'),
     opt('Chọn lại ghế',()=>this.tiers(),'đổi ghế'));
 }
 foodWelcome(){
   this.say('Xin chào, mình là '+this.person.name+'. Hôm nay bạn muốn dùng món gì? Có thể mua riêng hoặc gắn vào vé của bạn.',
    main('Cho mình xem các combo',()=>this.browse('combo'),'combo|mua|chào'),
    opt('Mình muốn gọi nước',()=>this.browse('drink'),'nước|uống'),
    opt('Có món ăn gì?',()=>this.browse('snack'),'bắp|ăn'),
    opt('Mình muốn thuê chăn, gửi đồ hoặc cần hỗ trợ',()=>this.browse('service'),'dịch vụ|chăn|gửi đồ|hỗ trợ|đệm'),
    capacity(this.d,'duo')>0&&opt('Gợi ý combo cho hai người',()=>this.say('Combo đôi gồm bắp phô mai và hai trà đào. Giá '+formatPrice(product(this.d,'duo').price)+'.',main('Lấy một combo đôi nhé',()=>{this.bag={duo:1};this.cart();},'đồng ý|lấy'),opt('Mình xem các món khác',()=>this.browse())),'tiết kiệm|tư vấn'),
    opt('Mở thực đơn đầy đủ',()=>this.onAction('menu'),'thực đơn'));
 }
 browse(k=''){
   if(!k)return this.say('Bạn muốn xem nhóm nào trước?',Object.entries(categories).map(([cat,name])=>opt(name,()=>this.browse(cat),cat==='service'?'chăn|đệm|gửi đồ':'')),fee(this.bag,null,this.d)||basketText(this.bag)?main('Xem giỏ',()=>this.cart()):this.leave());
   const list=products(this.d).filter(v=>v.category===k&&capacity(this.d,v.id)>0);
   if(!list.length)return this.say('Nhóm này hiện hết hàng. Bạn muốn xem món khác không?',main('Chọn lại',()=>this.browse()),this.leave());
   this.say(k==='service'?'Bạn nhận phiếu sau khi xác nhận. Hãy đưa mã cho nhân viên ở quầy để nhận dịch vụ.':'Đây là '+categories[k].toLowerCase()+' của rạp. Bấm vào tên món để xem chi tiết nhé.',
     list.map(v=>opt(v.label+' · '+formatPrice(v.price),()=>{
       if(v.id==='help'&&!this.show&&!this.link)return this.say('Bạn cần vé để nhân viên dẫn đến đúng ghế. Hãy chọn vé trước nhé.',main('Mở vé của tôi',()=>this.onAction('orders')),opt('Quay lại',()=>this.browse(k)));
       this.say(v.label+' · '+v.desc+'. '+formatPrice(v.price)+'. Bạn cần bao nhiêu?', [1,2,3,4].filter(n=>n+(this.bag[v.id]||0)<=capacity(this.d,v.id)).map((n,i)=>opt('Lấy '+n,()=>{
         const total=(this.bag[v.id]||0)+n;if(total>10)return this.say('Mỗi đơn tối đa 10 phần mỗi món. Bạn muốn điều chỉnh không?',main('Xem giỏ',()=>this.cart()));
         this.bag[v.id]=total;this.cart();
       },n+'|'+['một','hai','ba','bốn'][i])),opt('Để mình xem món khác',()=>this.browse(k)));
     },v.label)),opt('Xem nhóm khác',()=>this.browse(),'khác'),this.bag&&basketText(this.bag)?main('Xem giỏ',()=>this.cart()):null);
 }
 cart(){
   this.say('Bạn đã chọn '+basketText(this.bag)+'. Mình thêm gì nữa không?',
     main('Đủ rồi, tính tiền giúp mình',()=>this.pay(),'tính tiền|đủ|thanh toán'),
     opt('Mình muốn gọi thêm',()=>this.browse(),'thêm'),
     opt('Chọn lại từ đầu',()=>{this.bag={};this.browse();},'chọn lại'),
     !this.show&&this.ticket?opt(this.link?'Tách thành đơn riêng':'Gắn vào vé '+this.ticket.code,()=>{this.link=this.link?'':this.ticket.code;this.cart();}):null,this.leave());
 }

 requestOrder(){
   const p=this.person;
   if(this.station==='food')return this.offerFood(p.want);
   this.count=p.count;
   const pool=this.available(p.count);
   if(!pool.length)return this.say('Hình như không còn đủ chỗ liền nhau. Để mình quay lại khi có thêm suất nhé!',this.next(),opt('Sang quầy bắp nước',()=>this.onAction('go-food')),this.leave());
   const cheapest=Math.min(...pool.map(s=>C.ticketPrice(this.d,s))),earliest=pool[0].time;
   const match=s=>p.pref==='gia đình'?C.filmBy(this.d,s.film).age==='P':p.pref==='tối'?s.time>='18:00':p.pref==='chiều'?s.time>='12:00'&&s.time<'18:00':p.pref==='rẻ'?C.ticketPrice(this.d,s)===cheapest:p.pref==='sớm'?s.time===earliest:fold(C.filmBy(this.d,s.film).genre).includes(fold(p.pref));
   const suitable=pool.filter(match),target=suitable[this.turn%Math.max(1,suitable.length)]||pool.find(s=>!['gia đình'].includes(p.pref)||C.filmBy(this.d,s.film).age==='P');
   if(!target)return this.say('Hôm nay không có suất nào hợp với các bé rồi. Chị sẽ quay lại sau.',this.next(),this.leave());
   const alt=pool.find(s=>!match(s)&&s.id!==target.id);
   const propose=s=>'Mời bạn xem '+C.filmBy(this.d,s.film).title+' · '+s.time+' · từ '+money(C.ticketPrice(this.d,s));
   const good=opt(propose(target),()=>{this.show={...target};this.offerGrade();},C.filmBy(this.d,target.film).title+'|'+target.time);
   const other=alt&&suitable.length?opt(propose(alt),()=>this.say('Suất ấy chưa đúng ý mình. Bạn thử tìm lại nhé. '+p.want,good,this.next()),C.filmBy(this.d,alt.film).title+'|'+alt.time):null;
   const help=opt('Bạn muốn ưu tiên điều gì nhất?',()=>this.say('Mình ưu tiên '+(suitable.length?'suất phù hợp với yêu cầu ban đầu':'suất còn đủ ghế')+'. Quan trọng là '+p.count+' chỗ '+(p.count>1?'cạnh nhau ':'')+'ở '+p.spot+'.',good,this.next()),'ưu tiên|yêu cầu');
   this.say(p.want+(suitable.length?'':' Nếu không còn thì mình xem suất khác phù hợp cũng được.'),this.turn%2?[good,other]:[other,good],help,this.next());
 }
 offerGrade(){
   const p=this.person,s=this.show,available=Object.values(tiers).slice(0,4).filter(t=>this.pick(t,p.spot).length);
   if(!available.length)return this.say('Vừa hết chỗ rồi. Bạn kiểm tra lại cho mình nhé.',main('Tìm lại suất',()=>this.requestOrder()),this.next());
   const wish=p.spot==='giữa'?'VIP':'Thường';
   const want=available.includes(wish)?wish:available[0];
   const list=available.map(t=>opt(t+' · '+money(unitPrice(this.d,s,Object.keys(tiers).find(k=>tiers[k]===t)))+'/vé',()=>{
     if(t!==want&&available.length>1){
       return this.say(want==='VIP'?'Mình muốn ghế VIP. Bạn chọn lại giúp mình nhé.':'Mình muốn ghế thường cho vừa túi tiền. Đổi lại được không?',list.filter(o=>o.label.startsWith(want)),this.next());
     }
     this.grade=t;const places=this.pick(t,p.spot);this.select(places);
     this.say('Được rồi. Ghế '+places.join(', ')+' ở '+titleRoom(s.room)+' đúng không? Vé hết bao nhiêu vậy?',
      main('Đúng rồi ạ, '+this.count+' vé hết '+money(this.total)+'. Bạn dùng thêm gì không?',()=>this.offerExtra(),'giá|đúng|bắp|combo'),
      opt('Để mình nhắc lại giờ chiếu',()=>this.say('Mình ghi lại '+s.time+' rồi. Mình lấy những ghế đó nhé.',main('Bạn muốn thêm bắp nước không?',()=>this.offerExtra(),'có|thêm'))),
      this.next());
   },t));
   this.say(available.length===1?'Mình chọn phòng '+want+' cho suất này nhé.':'Suất này hợp đấy. '+(want==='VIP'?'Mình muốn thử ghế VIP ở giữa, bạn báo giá nhé.':'Cho mình ghế thường nhé. Giá một vé là bao nhiêu?'),list,this.next());
 }
 offerExtra(){
   const p=this.person;
   try{verifyBag(this.d,p.extra);}catch{return this.say('Món mình cần vừa hết, mình chỉ mua vé thôi.',main('Tiếp tục với vé',()=>{this.bag={};this.pay();}),this.next());}
   const exact=basketText(p.extra);
   const right=main(exact?'Mình thêm '+exact+' nhé.':'Vâng, mình chỉ tính tiền vé.',()=>{this.bag={...p.extra};this.pay();},exact||'chỉ vé|không');
   const insist=opt(exact?'Mời bạn mua thêm combo gia đình.':'Bạn lấy thêm bắp rang nhé?',()=>this.say(exact?'Thôi, mình chỉ lấy '+exact+' như vừa nói nhé.':'Mình không dùng thêm gì đâu, cảm ơn bạn.',right));
   this.say(p.more,
     p.name==='Thảo'?main('Phim dài '+this.film.duration+' phút, mình thêm 1 nước ngọt nhé.',right.next,'nước|phút'):right,insist,this.next());
 }
 offerFood(text){
   const p=this.person;
   try{verifyBag(this.d,p.bag);}catch(e){return this.say(e.message,main('Xin lỗi khách và mời khách tiếp theo',this.next().next),this.leave());}
   const pick=bag=>opt('Mình chuẩn bị '+basketText(bag)+' · '+formatPrice(fee(bag,null,this.d)),()=>{
     if(!sameCart(p.bag,bag))return this.offerFood(p.wrong);
     this.bag={...p.bag};this.pay();
   },basketText(bag)+'|'+Object.keys(bag).map(id=>snacks.find(s=>s.id===id).label).join('|'));
   const wrong=p.bag.pop&&p.bag.drink?{combo:1}:{drink:1,pop:1};
   const good=pick(p.bag);
   this.say(text,this.turn%2?[good,pick(wrong)]:[pick(wrong),good],
     opt('Bạn có muốn nghe lại thành phần và giá không?',()=>this.say('Có, mình muốn '+basketText(p.bag)+'.',opt('Dạ, '+Object.keys(p.bag).map(id=>snacks.find(s=>s.id===id).desc).join(' · ')+'. Tổng '+formatPrice(fee(p.bag,null,this.d)),good.next),this.next()),'giá|thành phần'),this.next());
 }
 pay(){
   const t=this.total;this.quotedFood=fee(this.bag,null,this.d);
   if(this.employee){
     const cash=this.turn%2===0;
     if(!cash)return this.finalize('qr','Mình vừa quét mã chuyển '+money(t)+'. Bạn kiểm tra giúp mình nhé.');
     const given=Math.ceil((t+1)/50000)*50000,diff=given-t;
     const right=opt('Gửi lại bạn '+money(diff),()=>this.finalize('cash','Mình nhận đủ tiền thừa rồi. Cho mình xin '+(this.show?'vé':'phiếu')+' nhé!'),String(diff));
     const wrong=opt('Gửi lại bạn '+money(diff+10000),()=>this.say('Hình như bạn trả dư rồi. Mình đưa '+money(given)+', đơn là '+money(t)+'. Bạn tính lại nhé.',right));
     return this.say('Mình thanh toán tiền mặt. Đơn hết '+money(t)+', mình gửi bạn '+money(given)+'.',this.turn%4?[right,wrong]:[wrong,right],this.next());
   }
   if(!t)return this.finalize('free','Dịch vụ này miễn phí. Bạn xác nhận để mình lập phiếu nhé.');
   this.say('Tổng đơn của bạn là '+money(t)+'.'+(!this.show&&this.link?' Mình sẽ cộng đơn này vào vé '+this.link+'.':'')+' Bạn muốn trả theo cách nào?',
     main('Mình quét mã QR',()=>this.finalize('qr','Mã QR thanh toán chỉ dùng trong mô phỏng. Bạn kiểm tra đơn rồi xác nhận nhé.'),'qr|chuyển khoản'),
     opt('Mình trả tiền mặt',()=>this.finalize('cash','Mình nhận tiền tại quầy. Bạn kiểm tra lại đơn trước khi mình in phiếu nhé.'),'tiền mặt'),
     opt('Đổi món',()=>{this.bag={};this.browse();},'đổi món'),
     this.show?opt('Đổi ghế',()=>{this.bag={};this.tiers();},'ghế'):null,this.leave());
 }
 finalize(method,text){
   const label=this.employee?(this.show?'Xuất vé':'Giao đơn'):(this.total?'Xác nhận mua':'Nhận phiếu miễn phí');
   this.say(text,confirm(label+(this.total?' · '+money(this.total):''),()=>this.sell(method)),
    this.employee?opt('Kiểm tra yêu cầu ban đầu',()=>this.say(this.person.want,main('Đã kiểm tra, đúng đơn',()=>this.finalize(method,text)),this.next())):opt('Chọn lại',()=>this.pay()),this.leave());
 }
 sell(method){
   if(this.result)return;
   const values={show:this.show,places:this.places,bag:this.bag,link:this.link,buyer:this.employee?this.person.name:'',day:this.day,method,request:this.request,extraFee:this.price?.extra,expected:this.price?.total,quotedFood:this.quotedFood};
   const sale=this.change(d=>C.counterSale(d,values),{kind:'counter',values});
   if(sale?.then)return sale.then(o=>this.received(o));
   return this.received(sale);
 }
 received(order){
   this.result=order;this.onAction('issued',order);
   const note=order.services?.length?' Dùng mã này tại quầy dịch vụ để nhận hỗ trợ.':'';
   if(this.employee){
     this.say(this.person.end+' Mình đã nhận mã '+order.code+'.',this.next(),opt('Xem sổ ca',()=>this.onAction('shift')),opt('Đổi quầy',()=>this.onAction('map')),this.leave());return;
   }
   const slip=snacks.some(v=>v.category!=='service'&&this.bag[v.id])&&order.pickups?.at(-1);
   const pickup=slip?' Số nhận đồ của bạn là '+counterNumber(slip.no)+'. Khi bảng gọi số, bạn ghé ô 02 ở quầy bắp nước tầng '+slip.level+' nhé.':'';
   this.say((order.snapshot?'Vé '+order.code+' đã cập nhật. Ghế '+order.seats.join(', ')+' tại '+titleRoom(order.snapshot.room)+'.':'Đây là mã nhận đơn của bạn, '+order.code+'.')+note+(pickup||' Chúc bạn có một buổi xem phim vui vẻ!'),
     slip?main('Tới ô nhận đồ',()=>this.onAction('trackMeal',String(slip.no)),'nhận đồ|nhận món'):null,
     order.snapshot?main('Xem vé QR',()=>this.onAction('ticket',order.code),'vé|qr'):main('Xem phiếu của tôi',()=>this.onAction('orders'),'phiếu'),
     order.snapshot?opt(order.checked?'Tới cửa phòng':'Tới cổng soát vé',()=>this.onAction(order.checked?'go-chair':'go-gate'),'cổng|đi'):opt('Tới quầy vé',()=>this.onAction('go-kiosk')),
     this.leave());
 }
 gate(){
   if(this.employee){
     const list=this.d.orders.filter(o=>o.code&&!o.pending&&!o.checked&&!o.canceled&&o.snapshot.day===this.day);
     const order=list.find(o=>o.buyer)||list.find(o=>!o.demo)||list[0];
     if(!order)return this.say('Bạn ơi, mình chưa có vé. Quầy vé ở phía nào vậy?',main('Quầy vé ở bên trái sảnh, mình dẫn bạn đi nhé.',()=>this.onAction('go-kiosk')),this.leave());
     if(order.buyer)this.person.name=order.buyer;
     this.say('Chào bạn, đây là mã '+order.code+' của mình. Nhờ bạn kiểm tra giúp.',main('Cho mình xem vé của bạn nhé',()=>this.verify(order),'kiểm tra|vé'),opt('Bạn có thể đọc lại mã không?',()=>this.say('Mã của mình là '+order.code+'.',main('Kiểm tra mã',()=>this.verify(order)))),this.leave());return;
   }
   const o=this.ticket;
   if(!o)return this.say('Chào bạn, mình là An. Bạn đã có vé để vào phòng chưa?',main('Mở vé của tôi',()=>this.onAction('orders'),'có|vé'),opt('Mình chưa mua vé',()=>this.onAction('go-kiosk'),'chưa|mua'));
   if(o.checked)return this.say('Vé của bạn đã được soát rồi. Ghế '+o.seats.join(', ')+' ở '+titleRoom(o.snapshot.room)+'. Hãy xếp hàng tại cửa khi tới giờ nhé!',main('Dẫn mình đến cửa',()=>this.onAction('go-chair')),this.leave());
   this.say('Xin chào, bạn cho mình xem mã vé trước khi vào phòng nhé.',main('Đây là vé '+o.code,()=>this.verify(o),'vé|đây'),opt('Mình dùng vé khác',()=>this.onAction('orders'),'khác'),this.leave());
 }
 verify(o){
   this.say(orderName(this.d,o)+'. '+(this.employee?'Đúng vé của mình rồi, mình vào được chưa?':'Đúng suất bạn muốn vào chứ?'),
     confirm(this.employee?'Soát vé và mời khách vào':'Đúng rồi, quét vé giúp mình',()=>{
       const result=this.change(d=>{const order=C.checkIn(d,o.code);if(this.employee)order.scannedByStaff=true;return order;},{kind:'check',key:o.code,self:!this.employee});
       const done=order=>{this.result=order;
       this.onAction('checked',this.result);
       this.say(this.employee?'Cảm ơn, mình ra cửa xếp hàng đây!':'Mời bạn vào '+titleRoom(o.snapshot.room)+'. Bạn nhớ xếp hàng tại cửa rồi bấm E khi tới lượt nhé!',this.employee?this.next():main('Đi đến cửa',()=>this.onAction('go-chair')),this.leave());};
       return result?.then?result.then(done):done(result);
     }),this.leave());
 }
}
