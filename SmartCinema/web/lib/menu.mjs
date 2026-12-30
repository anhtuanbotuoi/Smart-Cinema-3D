export const categories={combo:'Combo',drink:'Nước uống',snack:'Đồ ăn',service:'Dịch vụ'};
const menu=[
 ['combo','Combo bắp và nước',60000,'combo','1 bắp rang, 1 nước ngọt','#eb5357'],
 ['duo','Combo đôi',109000,'combo','1 bắp phô mai, 2 trà đào','#fd994b'],
 ['family','Combo gia đình',179000,'combo','2 bắp rang, 2 nước ngọt, 2 nước suối, 1 khoai tây','#f5bb47'],
 ['friends','Combo hội bạn',229000,'combo','2 bắp phô mai, 4 trà vải, 1 nachos','#ad8aff'],
 ['light','Combo thanh mát',69000,'combo','1 khoai tây, 1 nước cam','#6ad1ad'],
 ['movie','Combo no bụng',99000,'combo','1 hot dog, 1 bắp rang, 1 nước ngọt','#f26b45'],
 ['drink','Nước ngọt',25000,'drink','Cola đá mát lạnh · 500 ml','#ce5645'],
 ['water','Nước suối',15000,'drink','Chai 500 ml','#69bdfe'],
 ['peach','Trà đào',35000,'drink','Đào miếng, trà đen · 500 ml','#faa34e'],
 ['lychee','Trà vải',35000,'drink','Vải, trà nhài · 500 ml','#ec91b7'],
 ['milk','Trà sữa trân châu',39000,'drink','Trà sữa đường đen · 500 ml','#ce976c'],
 ['orange','Nước cam',39000,'drink','Cam ép · 350 ml','#ffa935'],
 ['lemon','Soda chanh',32000,'drink','Chanh tươi, bạc hà · 500 ml','#9aca60'],
 ['coffee','Cà phê sữa đá',32000,'drink','Cà phê phin · 350 ml','#b67a50'],
 ['matcha','Matcha latte',42000,'drink','Trà xanh sữa · 500 ml','#89c27e'],
 ['cocoa','Ca cao nóng',35000,'drink','Ca cao sữa · 300 ml','#c18262'],
 ['pop','Bắp rang',45000,'snack','Bắp bơ truyền thống','#ffcc70'],
 ['cheese','Bắp phô mai',55000,'snack','Bắp vị phô mai cheddar','#ffad46'],
 ['caramel','Bắp caramel',55000,'snack','Bắp phủ caramel giòn','#dc9059'],
 ['chips','Khoai tây chiên',35000,'snack','Khoai tây, tương cà','#efbb59'],
 ['hotdog','Hot dog',39000,'snack','Bánh mì, xúc xích, sốt mù tạt','#ff9865'],
 ['nachos','Nachos phô mai',45000,'snack','Bánh ngô và sốt phô mai','#ffcb53'],
 ['blanket','Thuê chăn',20000,'service','Chăn cá nhân · Trả sau buổi chiếu','#b598f4'],
 ['locker','Gửi đồ',15000,'service','Một ngăn tủ · Nhận lại đồ khi ra về','#7db8ee'],
 ['booster','Mượn đệm ghế',0,'service','Đệm nâng cho trẻ em · Trả sau phim','#7de2ca'],
 ['help','Hỗ trợ vào phòng',0,'service','Nhân viên hướng dẫn đến ghế theo vé','#7ddae1']
];
export const snacks=menu.map(([id,label,price,category,desc,color])=>({id,label,price,category,desc,color}));
export const item=id=>snacks.find(it=>it.id===id);
export const basketText=bag=>snacks.filter(v=>bag?.[v.id]).map(v=>bag[v.id]+' × '+v.label).join(' · ');
// Stock counts finished products, so a combo and its ingredients are separate SKUs.
export function product(d,id){
 const v=item(id);
 if(!v)throw Error('Không tìm thấy mặt hàng.');
 const state=d?.inventory?.[id],stock=v.category==='service'?null:state?.stock??30;
 const paused=!!state?.paused;
 return {...v,stock,paused,price:state?.price??v.price,threshold:state?.threshold??5,
   available:!paused&&stock!==0,low:stock!==null&&stock<=(state?.threshold??5)};
}
export const products=d=>snacks.map(v=>product(d,v.id));
export const fee=(bag,category,d)=>snacks.reduce((sum,v)=>sum+((!category||v.category===category)&&bag?.[v.id]?product(d,v.id).price*bag[v.id]:0),0);
export const ingredients={limited:['Ly 3D giới hạn',50],corn:['Hạt bắp (g)',10000],cups:['Ly',300],straws:['Ống hút',300],syrup:['Syrup (ml)',5000]};
export const supplies=(d,id)=>d?.materials?.[id]??ingredients[id][1];
export function recipe(id){
 const v=item(id);
 if(!v||v.category==='service')return {};
 const portions={combo:[1,1],duo:[1,2],family:[2,2],friends:[2,4],light:[0,1],movie:[1,1]};
 const [corn,cups]=portions[id]||[+['pop','cheese','caramel'].includes(id),+(v.category==='drink'&&id!=='water')];
 return {corn:corn*60,cups,straws:cups,syrup:cups*20};
}
export function materialNeeds(bag){
 const needs={};
 for(const [id,count] of Object.entries(bag)){
   for(const [key,qty] of Object.entries(recipe(id)))if(count&&qty)needs[key]=(needs[key]||0)+qty*count;
 }
 return needs;
}
export function capacity(d,id){
 const v=product(d,id);
 return Math.min(v.paused?0:v.stock??Infinity,...Object.entries(recipe(id)).filter(([,n])=>n).map(([k,n])=>Math.floor(supplies(d,k)/n)));
}
export function verifyBag(d,bag){
 for(const [id,count] of Object.entries(materialNeeds(bag)))if(count>supplies(d,id))throw Error('Kho thiếu '+ingredients[id][0]+'. Vui lòng chọn món khác.');
 for(const [id,count] of Object.entries(bag)){
   if(!count)continue;
   const v=product(d,id);
   if(v.paused)throw Error(v.label+' đang tạm ngừng bán.');
   if(v.stock!==null&&v.stock<count)throw Error(v.label+' chỉ còn '+v.stock+' phần. Vui lòng chọn lại.');
 }
}
export function takeStock(d,order,bag){
 verifyBag(d,bag);
 for(const [id,n] of Object.entries(materialNeeds(bag))){
   (d.materials??={})[id]=supplies(d,id)-n;
   (order.usedMaterials??={})[id]=(order.usedMaterials[id]||0)+n;
 }
 for(const [id,count] of Object.entries(bag)){
   if(!count)continue;
   const v=product(d,id);
   if(v.stock===null)continue;
   const entry=((d.inventory??={})[id]??={});
   entry.stock=v.stock-count;
   // Only restore deductions made after inventory tracking was introduced.
   (order.deductions??={})[id]=(order.deductions[id]||0)+count;
 }
}
export function returnStock(d,order){
 for(const [id,count] of Object.entries(order.deductions||{})){
   const v=product(d,id);
   d.inventory[id].stock=v.stock+count;
 }
 for(const [id,count] of Object.entries(order.usedMaterials||{}))d.materials[id]+=count;
 delete order.usedMaterials;delete order.deductions;
}
export const formatPrice=n=>n?n.toLocaleString('vi-VN')+' ₫':'Miễn phí';
export const serviceStates=['Chờ nhận','Đang sử dụng','Đã hoàn tất'];
export const labelOf=(kind,step)=>step===2?'Đã hoàn tất':kind==='help'?'Chờ hỗ trợ':serviceStates[step];
export function visual(v){
 const {id,category:k,color:c}=v;
 const pop='<path d="M9 26H49L43 58H15Z" fill="#fc5b60"/><path d="M18 28L22 57H26L25 28M33 28L32 57H36L40 28" fill="#fff3dc"/><path d="M8 27Q3 19 12 17Q10 9 20 12Q25 1 32 11Q44 7 43 16Q53 19 49 27Z" fill="#ffe69c"/><path d="M16 22l5 -4m7 2 2 -3m8 6 4 -2" stroke="#f6b651" fill="none"/>';
 const cup='<path d="M33 27L39 6H49" fill="none" stroke="#f4f5fb" stroke-width="4"/><path d="M14 18H49L44 58H19Z" fill="'+c+'"/><path d="M22 27L25 48" stroke="#fff" stroke-opacity=".46" stroke-width="4"/><rect x="11" y="16" width="41" height="6" rx="3" fill="#f7f2e9"/><path d="M16 24H48" stroke="#162136" stroke-opacity=".2"/>';
 const symbols={blanket:'M10 43L24 16L56 19L43 46L14 46Q7 46 10 52Q11 56 19 55L47 55L56 34M21 47L34 17M30 47L43 18',locker:'M12 8H52V57H12ZM21 18H43M21 24H43M21 35V42',booster:'M12 22Q32 13 52 22L58 42Q32 52 6 42ZM7 43V49Q32 59 57 49V43M21 28L43 36M43 28L21 36',help:'M11 50L28 34L40 46L54 31M30 21A8 8 0 1 0 14 21A8 8 0 1 0 30 21M40 17H54M47 10V24',hotdog:'M10 44Q-1 32 24 22L45 12Q59 5 58 23L55 36L23 55Q10 60 10 44ZM10 45L57 18M18 34L29 35L32 24L42 25L45 18',chips:'M12 27L18 56H47L52 27ZM19 33L13 12M26 32L23 9M33 32V12M40 32L43 8M46 31L51 16',nachos:'M6 40L22 12L39 43ZM29 40L51 11L57 48L18 55Z'};
 const shape=symbols[id]?'<path d="'+symbols[id]+'" fill="'+c+'" fill-opacity=".17" stroke="'+c+'" stroke-width="3.5"/>':k==='combo'?'<g transform="translate(22 2) scale(.8)">'+cup+'</g><g transform="translate(-3 9) scale(.85)">'+pop+'</g>':k==='drink'?cup:pop;
 return '<svg class="menuArt" aria-hidden="true" viewBox="0 0 64 64" style="background:'+c+'1c"><g stroke-linecap="round" stroke-linejoin="round">'+shape+'</g></svg>';
}
