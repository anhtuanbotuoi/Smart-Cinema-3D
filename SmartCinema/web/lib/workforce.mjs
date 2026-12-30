import {upperDestinations} from './booths.mjs';
import {dateKey,fold,titleRoom,rooms,logAction} from './cinema.mjs';

// Timesheets use local device time. The film simulation has a separate, adjustable clock.
export const staffRoles=['Trực phòng','Kỹ thuật','Vệ sinh','Soát vé','Bán vé','Bắp nước'];
export const positions={desk:'Bàn điều hành',gate:'Cổng soát vé',food:'Quầy bắp nước · Tầng 1',kiosk:'Quầy vé · Tầng 1',
 ...Object.fromEntries(upperDestinations.map(q=>[q.key,q.label]))};
export const postName=post=>Object.hasOwn(positions,post)?positions[post]:titleRoom(Number(post));
export const staffFor=(d,id)=>d.staff?.find(p=>p.id===id);
export const nameOf=(d,id)=>staffFor(d,id)?.name||'Chưa chọn nhân viên';
export const shiftsOn=(d,day)=>(d.shifts||[]).filter(s=>s.day===day).sort((a,b)=>a.start.localeCompare(b.start)||a.employee.localeCompare(b.employee));
export const inProgress=s=>!!s?.inAt&&!s.outAt;
export const onDuty=(d,id)=>d.shifts?.find(s=>s.employee===id&&inProgress(s));
const check=(ok,message)=>{if(!ok)throw Error(message);};
const validDate=day=>/^\d{4}-\d\d-\d\d$/.test(day)&&!isNaN(Date.parse(day))&&dateKey(0,new Date(day+'T12:00+07:00'))===day;
const validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const startOf=s=>new Date(s.day+'T'+s.start+'+07:00').getTime();
const endOf=s=>new Date(s.day+'T'+s.end+'+07:00').getTime();
export const hourMinute=n=>n?new Date(n).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hour12:false}):'—';
export function workingTime(s,now=Date.now()){
 const start=s.inAt,end=s.outAt;
 return {
   status:end?'Đã tan ca':start?'Đang làm':now>=endOf(s)?'Vắng mặt':now>=startOf(s)?'Chưa vào ca':'Sắp tới',
   late:start?Math.max(0,Math.floor((start-startOf(s))/60000)):0,
   early:end?Math.max(0,Math.floor((endOf(s)-end)/60000)):0,
   minutes:start?Math.max(0,Math.floor(((end||now)-start)/60000)):0
 };
}
export const durationText=n=>Math.floor(n/60)+' giờ '+(n%60)+' phút';
export function createStaff(d,name){
 const label=name.trim().replace(/\s+/g,' ');
 check(fold(label)&&label.length<=48,'Nhập tên nhân viên từ 1 đến 48 ký tự.');
 const list=(d.staff??=[]);
 const person={id:'NV'+String(list.length+1).padStart(2,'0'),name:label};
 list.push(person);
 logAction(d,'Thêm nhân viên',person.id+' · '+person.name);
 return person;
}
export function shiftBy(d,id){
 const s=d.shifts?.find(v=>v.id===id);
 check(s,'Ca này không còn tồn tại.');
 return s;
}
function describe(d,s){
 return [s.employee,nameOf(d,s.employee),postName(s.post),s.day,s.start+'–'+s.end].join(' · ');
}
export function scheduleShift(d,{id,employee,day,post,role,start,end}){
 const existing=id?shiftBy(d,id):null;
 check(!existing?.inAt,'Không sửa phân công sau khi vào ca.');
 check(staffFor(d,employee)&&staffRoles.includes(role),'Chọn nhân viên và vị trí hợp lệ.');
 check(Object.hasOwn(positions,post)||rooms.some(r=>String(r.id)===String(post)),'Chọn phòng hoặc quầy làm việc.');
 check(validDate(day)&&validTime(start)&&validTime(end)&&end>start,'Ca làm phải kết thúc sau giờ bắt đầu trong cùng ngày.');
 check(!shiftsOn(d,day).some(s=>s.employee===employee&&s.id!==id&&s.start<end&&start<s.end),'Nhân viên đã có ca trùng giờ. Hãy chọn giờ hoặc nhân viên khác.');
 const s={id:id||crypto.randomUUID(),employee,day,post:String(post),role,start,end};
 if(existing)Object.assign(existing,s);else (d.shifts??=[]).push(s);
 logAction(d,existing?'Sửa ca':'Phân ca',describe(d,s));return s;
}
export function removeShift(d,id){
 const s=shiftBy(d,id);
 check(!s.inAt,'Không thể hủy ca có dữ liệu chấm công.');
 d.shifts=d.shifts.filter(v=>v.id!==id);logAction(d,'Hủy ca',describe(d,s));
}
function clockIsFree(d,s,start,end){
 check(!d.shifts.some(other=>other.id!==s.id&&other.employee===s.employee&&other.inAt&&
   start<(other.outAt||Infinity)&&other.inAt<end),'Trùng với giờ làm đã ghi nhận. Kiểm tra ca trước.');
}
export function punch(d,id,employee,mode,station,now=Date.now()){
 check(station==='desk','Hãy đến máy chấm công chung ở bàn điều hành tầng 1.');
 const s=shiftBy(d,id);
 check(s.employee===employee,'Ca làm thuộc về một nhân viên khác.');
 if(mode==='in'){
   check(!s.inAt,'Đã ghi nhận vào ca.');
   check(!onDuty(d,employee),'Hãy tan ca trước khi vào ca tiếp theo.');
   check(s.day===dateKey(0,new Date(now)),'Bạn chỉ có thể vào ca của hôm nay.');
   check(now<endOf(s),'Ca đã kết thúc. Quản trị có thể điều chỉnh bảng công.');
   clockIsFree(d,s,now,Infinity);
   s.inAt=now;
 }else{
   check(mode==='out'&&inProgress(s),'Ca chưa bắt đầu hoặc đã kết thúc.');
   check(now>=s.inAt,'Giờ tan ca không thể trước giờ vào.');
   s.outAt=now;
 }
 const what=mode==='in'?'Vào ca':'Tan ca';
 logAction(d,what,describe(d,s)+' · '+hourMinute(now)+' tại bàn điều hành');
 return s;
}
export function correctTime(d,id,{start,end,reason},now=Date.now()){
 const s=shiftBy(d,id);
 check(reason?.trim().length>=3&&reason.length<=160,'Ghi lý do điều chỉnh bảng công.');
 check(validTime(start)&&validTime(end),'Nhập đủ giờ vào và giờ ra.');
 const a=new Date(s.day+'T'+start+'+07:00').getTime(),b=new Date(s.day+'T'+end+'+07:00').getTime();
 check(b>=a&&b<=now,'Giờ tan ca phải sau hoặc bằng giờ vào và không vượt giờ hiện tại.');
 clockIsFree(d,s,a,b);
 const detail=describe(d,s)+' · '+hourMinute(s.inAt)+' – '+hourMinute(s.outAt)+' thành '+start+' – '+end+' · '+reason.trim();
 s.inAt=a;s.outAt=b;s.correction=reason.trim();
 logAction(d,'Điều chỉnh bảng công',detail);
}
// Populate only the first opening. No time punches are pre-filled.
export function initRoster(d){
 if(Array.isArray(d.staff))return;
 d.staff=['Linh','Minh','An','Hà','Nam','Vy'].map((name,i)=>({name,id:'NV0'+(i+1)}));
 d.shifts=d.staff.map((p,i)=>({id:crypto.randomUUID(),employee:p.id,day:dateKey(),
   post:['kiosk','food','gate','1','7','13'][i],role:['Bán vé','Bắp nước','Soát vé','Trực phòng','Kỹ thuật','Trực phòng'][i],
   start:'08:00',end:'23:59',example:true}));
}
export function timesheet(d,shifts){
 const rows=[['Ngày','Mã NV','Họ tên','Phòng hoặc quầy','Nhiệm vụ','Bắt đầu','Kết thúc','Vào ca','Tan ca','Trạng thái','Phút làm','Phút trễ','Phút về sớm','Lý do sửa']];
 for(const s of shifts){
   const t=workingTime(s);
   rows.push([s.day,s.employee,nameOf(d,s.employee),postName(s.post),s.role,s.start,s.end,
     s.inAt?dateKey(0,new Date(s.inAt))+' '+hourMinute(s.inAt):'',
     s.outAt?dateKey(0,new Date(s.outAt))+' '+hourMinute(s.outAt):'',
     t.status,t.minutes,t.late,t.early,s.correction||'']);
 }
 return rows;
}
