import {ticketFront,foodFront,orderSpot} from './booths.mjs';
// The player and their conversation partner stand on opposite sides of each counter.
export const counters={
 kiosk:{label:'Quầy vé',name:'Linh',id:19,pitch:.3,yaw:1.0},
 food:{label:'Quầy bắp nước',name:'Minh',id:25,pitch:.31,yaw:.76},
 gate:{label:'Cổng soát vé',name:'An',id:17,seller:[-.96,2.76],guest:[-1.16,4.1],pitch:.32,yaw:-1.04}
};
export const buyers=[
 {name:'Huy',id:14,count:2,pref:'tối',spot:'giữa',extra:{combo:1},want:'Mình muốn rủ bạn đi xem phim tối nay. Còn hai chỗ cạnh nhau ở giữa rạp không bạn?',more:'Có chứ, cho mình một combo để hai đứa ăn chung nhé.',end:'Hai ghế ngay cạnh nhau, đúng ý mình rồi. Cảm ơn bạn!'},
 {name:'Mai',id:6,count:3,pref:'gia đình',spot:'cuối',extra:{pop:1,drink:2},want:'Chị đi cùng hai bé, muốn tìm phim cả nhà cùng xem được. Còn ba chỗ ở phía sau không em?',more:'Chị lấy một bắp với hai nước riêng nhé. Hai bé thích tự cầm cốc.',end:'Các bé thích chỗ này lắm. Cảm ơn em đã chọn phim giúp chị!'},
 {name:'Tuấn',id:23,count:1,pref:'rẻ',spot:'lối đi',extra:{},want:'Cho mình một vé giá thấp nhất hôm nay, ngồi sát lối đi nhé. Mình đi một mình.',more:'Mình vừa ăn xong rồi, chỉ lấy vé thôi. Mình trả tiền mặt được chứ?',end:'Vừa túi tiền của mình. Cảm ơn bạn, để mình ra cổng nhé.'},
 {name:'Vy',id:8,count:2,pref:'tình cảm',spot:'cuối',extra:{drink:2},want:'Có phim tình cảm nào cho hai người không? Mình muốn ngồi xa màn hình một chút.',more:'Không lấy bắp đâu, cho mình hai nước ngọt thôi.',end:'Cảm ơn bạn, mình qua lấy nước rồi vào phòng luôn.'},
 {name:'Quân',id:11,count:4,pref:'hành động',spot:'giữa',extra:{combo:2},want:'Nhóm mình bốn người, muốn xem phim hành động. Có hàng nào bốn ghế liền nhau ở giữa không?',more:'Bọn mình lấy hai combo nhé. Hai phần bắp là vừa.',end:'Đủ bốn chỗ rồi. Cảm ơn bạn, cả nhóm đang chờ ngoài sảnh!'},
 {name:'Thảo',id:34,count:1,pref:'sớm',spot:'đầu',extra:{drink:1},want:'Mình có hẹn nên cần suất sớm nhất, một vé gần màn hình. Bạn xem giúp mình nhé.',more:'Cho mình thêm một nước thôi. Phim này dài bao lâu nhỉ?',end:'Vẫn kịp cuộc hẹn của mình, cảm ơn bạn!'},
 {name:'Bình',id:10,count:2,pref:'phiêu lưu',spot:'lối đi',extra:{pop:1},want:'Có suất phiêu lưu nào còn hai chỗ ngay lối đi không bạn? Bọn mình thích khám phá.',more:'Cho tụi mình thêm một phần bắp rang nhé, không cần nước.',end:'Tuyệt quá, chút nữa mình sẽ quay lại đón bạn.'},
 {name:'Ngân',id:26,count:3,pref:'chiều',spot:'giữa',extra:{},want:'Chiều nay ba chị em mình rảnh. Bạn tìm giúp một suất có ba ghế liền nhau ở giữa được không?',more:'Bọn mình chưa cần đồ ăn, lát nữa tự ghé quầy nha.',end:'Đúng giờ bọn mình rảnh rồi. Cảm ơn bạn!'}
];
export const snackBuyers=[
 {name:'Khánh',id:5,want:'Một bắp với một nước. Mình gọi riêng hay mua combo thì tiết kiệm hơn bạn?',bag:{combo:1},wrong:'Mình muốn cả bắp lẫn nước với giá thấp nhất. Bạn xem lại combo giúp mình nhé.',end:'Tiết kiệm được 10.000 ₫ rồi. Cảm ơn bạn!'},
 {name:'Lan',id:20,want:'Cho mình hai nước ngọt nhé. Bọn mình có bắp rồi.',bag:{drink:2},wrong:'Mình chỉ cần hai ly nước thôi, không lấy thêm bắp đâu.',end:'Hai ly vừa đủ. Cảm ơn bạn nha!'},
 {name:'Dũng',id:24,want:'Nhóm em bốn người muốn chia nhau hai phần bắp, uống hai ly nước. Lấy hai combo được không ạ?',bag:{combo:2},wrong:'Bọn em cần hai combo, nhờ anh chị kiểm tra lại số lượng.',end:'Em lấy đủ cả hai phần rồi. Cảm ơn ạ!'},
 {name:'Lê',id:31,want:'Mình có 50.000 ₫ và muốn ăn bắp trong lúc chờ bạn. Có món nào vừa tiền không?',bag:{pop:1},wrong:'Mình chỉ cần bắp, giá đừng vượt 50.000 ₫ nhé.',end:'Vậy là còn dư 5.000 ₫. Cảm ơn bạn!'},
 {name:'Trang',id:3,want:'Một combo cho mình, thêm một nước ngọt cho bạn mình nữa nhé.',bag:{combo:1,drink:1},wrong:'Cho mình một combo và một nước lẻ nữa nhé, tổng cộng hai ly.',end:'Đủ hai ly rồi. Chúc bạn làm việc vui vẻ!'},
 {name:'Nam',id:9,want:'Mình lấy hai bắp riêng, hôm nay không uống nước. Có kịp trước khi vào phim không?',bag:{pop:2},wrong:'Mình gọi hai phần bắp và không lấy nước nha.',end:'May quá, mình vừa kịp giờ chiếu!'}
];
snackBuyers.push(
 {name:"Hà",id:16,want:"Cho mình combo đôi có trà đào nhé, đừng đổi sang nước ngọt nha.",bag:{duo:1},wrong:"Mình muốn hai trà đào và bắp phô mai trong combo đôi.",end:"Vậy là hai đứa có trà đào rồi, cảm ơn bạn!"},
 {name:"Duy",id:42,want:"Cho anh gửi một ba lô và thuê một chăn, anh vừa đi xa tới.",bag:{locker:1,blanket:1},wrong:"Anh cần cả ngăn tủ gửi đồ lẫn chăn. Em thêm giúp anh nhé.",end:"Anh sẽ dùng mã này để nhận chăn và gửi đồ. Cảm ơn em nhé!"},
 {name:"Yến",id:22,want:"Có matcha latte không? Mình lấy hai ly và một bắp caramel nhé.",bag:{matcha:2,caramel:1},wrong:"Mình cần hai matcha và một bắp caramel, bạn xem lại giúp mình với.",end:"Đúng vị mình thích. Hẹn gặp lại!"},
 {name:"Minh Anh",id:28,want:"Mình đi cùng các bé. Cho mình một combo gia đình và mượn một đệm nâng ghế được không?",bag:{family:1,booster:1},wrong:"Nhờ bạn cho mình một combo gia đình và thêm đệm cho bé nữa nha.",end:"Cảm ơn, lát nữa mình sẽ trả đệm tại quầy."}
);
const upstairsStaff={
  2:{kiosk:{name:'Ngọc',id:36},food:{name:'Quân',id:35}},
  3:{kiosk:{name:'Huyền',id:28},food:{name:'Khôi',id:45}}
};
export function personAt(station,employee,turn,level=1){
 const c=counters[station],list=station==='food'?snackBuyers:buyers;
 if(!employee)return {name:c.name,id:c.id,...upstairsStaff[level]?.[station],staff:true};
 return {...list[turn%list.length],staff:false};
}
export function positionAt(key,seller,level=1){
 const q=key==='food'?foodFront(level):key==='kiosk'?ticketFront(level):null;
 if(q)return {...orderSpot(q,seller),y:key==='food'&&level===1&&seller?.31:.206,key};
 const c=counters[key],[x,z]=seller?c.seller:c.guest,[a,b]=seller?c.guest:c.seller;
 return {x,z,y:.206,dir:Math.atan2(a-x,z-b),key};
}
export function stageView(key,w,h,level=1){
 const c=counters[key],a=positionAt(key,true,level),b=positionAt(key,false,level);
 const vertical=w<=740&&h>w*.88;
 const viewWidth=vertical?w:w-Math.min(480,w*.46)-28,viewHeight=vertical?h*.39:h;
 return {x:(a.x+b.x)*.5,y:1.32,z:(a.z+b.z)*.5,yaw:key==='gate'?c.yaw:b.dir+(key==='kiosk'&&level>1?.651:c.yaw),pitch:c.pitch,
  scale:Math.min(viewWidth/(key==='food'?5.9:5.25),viewHeight/4.45,175),cx:viewWidth*.5,cy:viewHeight*.515,overview:0};
}
