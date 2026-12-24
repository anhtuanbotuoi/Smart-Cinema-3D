import {DOOR} from './layout.mjs';
import {visibleFrom} from './walls.mjs';
import {reviewPair} from './reviews.mjs';
import {DECK,SKY,routeTo,floorAt,giveWay} from './walking.mjs';
// Original dialogue for the simulated patrons. These are not audience ratings.
const conversations=[
 ['Vừa xem “@” xong, mình vẫn còn ngân nga nhạc phim!','Nhạc hay thật, nhưng đoạn giữa hơi dài, mình cứ nhìn đồng hồ.','Đoạn kết làm mình quên luôn thời gian.','Mình thì thích phần mở đầu hơn.'],
 ['“@” quay đẹp ghê, cảnh nào cũng muốn dừng lại xem.','Ừ, nhưng mấy câu thoại nghe hơi gượng.','Mình thích cách họ kể chuyện bằng hình ảnh.','Giá mà phần kết cũng chỉn chu như phần hình.'],
 ['Mình thích “@” lắm. Xem xong vẫn còn nghĩ về nhân vật chính.','Còn mình thấy vai phụ hay hơn, tiếc là xuất hiện ít quá.','Có phần sau chắc mình mua vé tiếp!','Để xem họ có kể thêm về vai phụ không đã.'],
 ['Cái kết của “@” bất ngờ thật đấy!','Mình lại đoán ra từ nửa phim rồi.','Thế mà lúc đèn sáng mình vẫn chưa muốn về.','Mình muốn họ giải thích thêm một chút.'],
 ['“@” diễn tự nhiên ghê. Có đoạn mình suýt khóc.','Mình thấy mấy đoạn đó hơi cố lấy nước mắt.','Nhưng ánh mắt của diễn viên chính rất thật mà.','Ừ, riêng diễn viên thì mình công nhận.'],
 ['Vừa ra khỏi phòng mà mình muốn xem lại “@” luôn.','Mình thấy một lần là đủ, mạch phim hơi rối.','Xem lần hai sẽ nhận ra nhiều chi tiết nhỏ đấy.','Chắc phải nhờ cậu kể lại đoạn cuối thôi.'],
 ['Âm thanh của “@” đã thật, nghe rõ từng chi tiết!','Vài đoạn nhạc to quá, mình không nghe rõ lời thoại.','Thế cảnh mở màn thì sao? Mình mê đoạn đó.','Mở màn hay, giá mà cả phim giữ được nhịp ấy.'],
 ['“@” cuốn đến mức mình quên ăn bắp luôn!','Mình lại thấy phần đầu hơi chậm.','Nhưng từ đoạn giữa thì khó rời mắt, đúng không?','Ừ, đoạn sau hay hơn hẳn!']
];
const names=[['Hà','Phúc'],['Quỳnh','Minh'],['Dũng','Vy'],['Ngọc','Khoa'],['Nam','Hân'],['Hải','Thảo'],['Lâm','Trâm'],['Huy','Nhi'],['Phương','Kiên'],['Linh','An']];
const routes={
 street:[[[4.6,14.3],[11.7,14.2]], [[-5.1,19.75],[-17.8,19.8]], [[-10,32.7],[-2.8,32.85]], [[14,22.15],[36,22.21]], [[54.38,16.81],[54.38,-8.7]], [[-44.9,13],[-45,-10]], [[-32,DOOR-15.2],[11,DOOR-15.2]], [[-4.25,12.6],[-24,12.9]], [[65.8,-9],[66.5,18]], [[-34,22],[-15,22]]],
 lobby:[[[-6.42,-2.98],[7.48,-3.24]],[[-8.61,5.26],[-3.25,5.26]], [[3.46,1.64],[14.55,1.57]], [[-15.1,4.61],[-9.73,4.65]], [[7.58,4.42],[18.23,4.04]], [[-35.7,-4.41],[-17.3,-4.04]], [[17.41,-2.8],[37.8,-2.22]], [[-4.13,1.5],[-14.7,1.63]]],
 sky:[[[3.72,-1.02],[6.77,-.98]],[[1.07,3.42],[-5.7,3.53]], [[9.1,-4.51],[25.72,-3.53]], [[-20.73,-3.51],[-36.8,-3.17]], [[36.37,-3.18],[27.7,-2.22]], [[-2.85,-4.24],[2.15,-4.85]]]
};
const cache=new Map();
function track(group,i){
 const key=group+i;
 if(cache.has(key))return cache.get(key);
 const [start,end]=routes[group][i].map(([x,z])=>({x,z}));
 const path=routeTo(start,end,group==='sky'?SKY:0)||[];
 const points=[start,...path],lines=[];let length=0;
 for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k],size=Math.hypot(b.x-a.x,b.z-a.z);
    lines.push({a,b,size,from:length});length+=size;
 }
 const route={length,at(d){
   const l=lines.find(q=>q.from+q.size>=d)||lines.at(-1);
   const ratio=(d-l.from)/l.size;
   return {x:l.a.x+(l.b.x-l.a.x)*ratio,z:l.a.z+(l.b.z-l.a.z)*ratio,dir:Math.atan2(l.b.x-l.a.x,l.a.z-l.b.z)};
 }};
 cache.set(key,route);return route;
}
export function exchanges(i,cycle,title){
 const text=reviewPair(title,i,cycle)||conversations[(i*3+cycle+conversations.length)%conversations.length];
 return text.map((v,n)=>({film:title,name:names[i%names.length][n%2],positive:n%2===0,body:v.replace('@',()=>title)}));
}
export function visitors(time,p,density,titles,preferred=''){
 if(!p||p.inside||p.seated||!titles.length)return [];
 const group=p.upper?'sky':p.outside?'street':'lobby';
 const people=[];
 const count=Math.min(routes[group].length,[3,routes[group].length-1,routes[group].length][density]||5);
 const lineTime=5.35;
 for(let i=0;i<count;i++){
   const route=track(group,i);
   if(route.length<1.65)continue;
   const u=time+3.61*i,period=(route.length-1.48)/(.94+.14*(i%4))+8.2;
   const phase=u%period,dir=Math.floor(u/period)%2;
   const progress=Math.max(0,(phase-8.2)/(period-8.2));
   const x=(dir?1-progress:progress)*(route.length-1.48);
   const speaker=Math.floor(u/lineTime)%4,cycle=Math.floor(u/(4*lineTime));
   const film=(i%2===0&&preferred)||titles[(i+cycle)%titles.length];
   const idx=(i+(group==='lobby'?3:group==='sky'?5:0))%names.length;
   const thread=exchanges(idx,cycle,film),line=thread[speaker];
   const friends=[];
   for(let k=0;k<2;k++){
     const a=giveWay(p,route.at(x+1.48*k),friends),still=phase<8.2,talking=k===speaker%2;
     if(!a)continue;
     const y=p.upper?DECK:floorAt(a.x,a.z);
     friends.push({...a,y,dir:a.dir+(still?k*Math.PI:dir*Math.PI),walk:still?0:.72,step:u*5.65+k,
          id:64+2*idx+k,speaking:talking?.6+.33*Math.sin(13*u):0,action:talking?.32+.22*Math.sin(2.3*u):.06,
          line:talking?line:null,film,group:i,thread,number:speaker});
   }
   if(friends.length===2&&!friends.some(a=>people.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<.72)))people.push(...friends);
 }
 return people;
}
function project(view,p){
 if(!view.focal)return view.at(p.x,p.y+2.15,p.z);
 const a=[p.x-view.eye[0],p.y+2.15-view.eye[1],p.z-view.eye[2]];
 const dot=v=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2],d=dot(view.z);
 if(d<view.near+.25)return [-500,-500];
 return [view.w*.5+dot(view.x)*view.focal/d,view.h*.5+dot(view.y)*view.focal/d];
}
export function showBubbles(el,group,p,view,crowd){
 const w=view.w,h=view.h;
 if(!group?.length||p.mode==='all'||h<350){el.hidden=true;return;}
 const small=w<700,boxW=Math.min(small?189:245,w*.53);
 const choices=[];
 for(const speaker of group){
   if(!speaker.line||!visibleFrom(p,view,speaker,crowd))continue;
   const [x,y]=project(view,speaker);
   const d=Math.hypot(speaker.x-p.x,speaker.z-p.z);
   if(d>(view.focal?26:17)||x<28||x>w-28||y<(small?209:183)||y>h-114)continue;
   if(!view.focal&&Math.abs(x-w*.5)<85&&Math.abs(y-h*.48)<96)continue;
   choices.push({x,y,speaker,d});
 }
 choices.sort((a,b)=>a.d-b.d);
 const taken=[];
 const [headX,headY]=project(view,p),[footX,footY]=project(view,{...p,y:p.y-2.15});
 const radius=Math.min(140,Math.max(44,.34*Math.abs(footY-headY)));
 const lo=Math.min(headX,footX)-radius,hi=Math.max(headX,footX)+radius;
 for(const {x,y,speaker} of choices){
   let left=Math.max(12,Math.min(w-boxW-12,x-boxW/2));
   // Keep the player's head and torso clear. Re-anchor the bubble on
   // the speaker's side if the normal centred placement would cover them.
   if(y>headY-42&&y-154<footY+9&&left<hi&&left+boxW>lo){
     left=x<headX?lo-boxW:hi;
     if(left<12||left+boxW>w-12||x<left-11||x>left+boxW+11)continue;
   }
   if(taken.some(q=>Math.abs(q.left-left)<boxW+14&&Math.abs(q.y-y)<126))continue;
   const slot=el.children[taken.length],{line}=speaker;
   if(slot.last!==line.body+line.name+speaker.film){
     slot.classList.toggle('warm',!line.positive);
     slot.querySelector('b').textContent=line.name;
     slot.querySelector('small').textContent=speaker.number>1?'Đáp lời':line.positive?'Thích phim':'Góp ý';
     const em=slot.querySelector('em');
     em.textContent=line.body.includes(speaker.film)?'':speaker.film;
     em.classList.toggle('fullTitle',em.textContent.length>(small?10:17));
     slot.querySelector('span').textContent=line.body;
     slot.last=line.body+line.name+speaker.film;
   }
   slot.hidden=false;slot.style.width=boxW+'px';
   slot.style.left=left+'px';slot.style.top=y+'px';
   slot.style.setProperty('--tail',Math.min(boxW-15,Math.max(15,x-left))+'px');
   taken.push({left,y,speaker});
   if(taken.length>=(small?1:2))break;
 }
 el.hidden=taken.length===0;
 for(let i=taken.length;i<el.children.length;i++)el.children[i].hidden=true;
 return taken;
}
