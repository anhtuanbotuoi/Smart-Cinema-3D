// Tình huống thuyết trình của Nhóm 5. Chỉ sử dụng dữ liệu trong bộ nhớ.
import assert from 'node:assert/strict';
import {initData} from '../web/lib/transactions.mjs';
import * as C from '../web/lib/cinema.mjs';
import {summarize} from '../web/lib/reporting.mjs';
import {cleaningMinutes} from '../web/lib/policy.mjs';
const Calendar = globalThis.Date;
globalThis.Date=class extends Calendar {
  constructor(...a){super(...(a.length ? a : [Date.now()]));}
  static now(){return Calendar.parse('2026-12-30T09:00:00+07:00');}
};
try {
  const d=initData();
  d.orders=[];
  const day=C.dateKey(), s=d.shows.find(x=>x.day===day && x.room===1 && x.time==='14:00');
  assert.ok(s);
  const movie=C.filmBy(d,s.film);
  assert.equal(movie.title,'Mắt Biếc');
  console.log('1. Mắt Biếc · Phòng 01 · 14:00 · '+day);
  const o=C.purchase(d,s.id,['D3','D4'],{client:'adult'});
  o.saleLevel=1;
  assert.equal(o.amount,190000);
  assert.throws(()=>C.purchase(d,s.id,['D3']),/vừa được đặt/);
  assert.equal(C.availability(d,s.id).free.length,46);
  console.log('2. Hai vé VIP D3, D4 giá 190.000 đồng. Còn 46 ghế. Mua trùng bị từ chối.');
  C.addSnacks(d,o.code,{duo:1});
  C.checkIn(d,o.code);
  assert.throws(()=>C.checkIn(d,o.code),/đã được soát/);
  console.log('3. Đã thêm combo đôi và soát vé cho hai khách. Quét lại bị từ chối.');
  assert.throws(()=>C.setShow(d,{film:s.film,room:1,day,time:'14:30',price:75000}),/Trùng suất/);
  assert.equal(cleaningMinutes(d,1),15);
  assert.equal(movie.duration,117);
  console.log('4. Lịch 14:30 bị từ chối. Phim kết thúc lúc 15:57, dọn xong lúc 16:12.');
  const {tickets,food,money,entered}=summarize(d,day,'day',false).totals;
  assert.deepEqual([tickets,food,money,entered],[190000,109000,299000,2]);
  console.log('5. Đối soát thành công. Vé 190.000 + bắp nước 109.000 = 299.000 đồng.');
} finally {
  globalThis.Date=Calendar;
}
