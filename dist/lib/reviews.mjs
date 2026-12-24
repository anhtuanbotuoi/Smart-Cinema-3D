import {films} from './catalog.mjs';

// Original role-play lines inspired by the synopses in the cinema's catalogue.
const pairs=[
 [1,'Cảnh trong khoang máy bay làm mình nín thở luôn!','Căng thật, mà vài đoạn đánh nhau mình khó theo kịp.'],
 [2,'Xem xong mình cứ nghĩ mãi về cuộc sống dưới địa đạo.','Mình muốn được biết thêm về từng người trong đội.'],
 [3,'Cảnh làng Đo Đo đẹp thật. Nhạc vừa lên là mình thấy nhớ quê.','Còn mình cứ sốt ruột vì chuyện tình này kéo dài quá.'],
 [4,'Hai bạn dế đi cùng nhau hài ghê, cả hàng ghế mình cười suốt.','Có đoạn chuyển cảnh nhanh quá, mình chưa kịp nhìn kỹ khu xóm.'],
 [5,'Lúc hai anh em gặp nhau trong căn nhà cũ, mình xúc động thật.','Mình muốn phim kể kỹ hơn về bí mật của gia đình.'],
 [6,'Xem chuyện năm anh em chăm mẹ xong chỉ muốn gọi về nhà thôi.','Mình thấy vài đoạn nhấn vào nỗi khổ của mẹ hơi nhiều.'],
 [7,'Những người lính trẻ ở Thành cổ làm mình nhớ mãi.','Mình tiếc vì chưa có thêm thời gian để hiểu từng người.'],
 [8,'Mình thích cách Mai đắn đo trước khi yêu thêm lần nữa.','Mình thì thấy vài cuộc cãi vã kéo dài quá.'],
 [1009,'Cả nhà phải sống với thân phận mới mà buồn cười ghê!','Mình lại thấy hơi nhiều trò đùa, ít thời gian cho câu chuyện chính.'],
 [1010,'Xem hai quái vật cùng chiến đấu trên màn hình lớn đã thật!','Đã mắt, nhưng tới đoạn con người nói chuyện mình lại mất hứng.'],
 [1011,'Vụ án giữa trời tuyết có không khí bí ẩn ghê.','Manh mối dồn dập quá, mình bỏ lỡ mất vài chỗ.'],
 [1012,'Mấy cảnh hai cha con bất đồng làm mình thấy nhà mình trong đó.','Mình thấy có đoạn lớn tiếng hơi lâu, xem khá mệt.'],
 [1013,'Cái làng trong phim cứ làm mình nghi hết người này đến người khác!','Mình lại thấy đoạn giải thích vụ án hơi vội.'],
 [1014,'Chưa bao giờ mình hồi hộp vì một trận bóng rổ như thế!','Đang xem bóng hay mà cứ về quá khứ, mình hơi mất nhịp.'],
 [1015,'Mình thích nhất lúc cậu bạn bắt đầu tin con rồng.','Cảnh bay đẹp, nhưng mình đoán được gần hết diễn biến rồi.'],
 [1016,'Hai cộng sự tung hứng duyên thật, mình cười mãi!','Mình thích thành phố đó hơn vụ án, vụ này hơi rối.'],
 [1017,'Những lúc hai mẹ con ở bên nhau làm mình nghẹn luôn.','Có đoạn buồn này nối đoạn buồn khác, mình muốn phim nhẹ đi một chút.'],
 [1018,'Không ngờ chuyện cổ tích quen thế mà lên phim lại rợn vậy.','Mình thấy vài cảnh đáng sợ quá, lấn cả chuyện hai chị em.'],
 [1019,'Cảnh chạy đua với thời gian trên tàu làm mình quên cả ăn bắp!','Nhịp nhanh quá, mình không kịp hiểu vài quyết định của cả đội.'],
 [1020,'Nhóm người lạ cãi nhau rồi hợp tác nhìn vui ghê.','Mình nghĩ có vài người trong đội vẫn chưa có đất diễn.'],
 [1021,'Mình thích đoạn cậu con theo đuổi giấc mơ đứng trên sân khấu.','Mình thấy hai cha con tranh luận hơi nhiều lần về cùng một chuyện.'],
 [1022,'Tài làm mọi thứ vì gia đình nên mình cứ mong cậu ấy thoát nạn.','Mình vẫn thấy vài lựa chọn của Tài thiếu thuyết phục.'],
 [1023,'Quán bánh canh trong phim sống động ghê, xem xong đói luôn.','Mình thấy mấy cuộc cãi vã trong nhà hơi ồn.'],
 [1024,'Chỉ đi bộ thôi mà càng xem mình càng hồi hộp.','Đoạn giữa cứ lặp lại, có lúc mình thấy hơi chán.'],
 [1025,'Khủng long trên màn chiếu rộng nhìn choáng ngợp thật!','Mình lại muốn biết thêm về mấy người trong đoàn thám hiểm.'],
 [1026,'Cái ý tưởng không cảm thấy đau tạo ra nhiều cảnh hài ghê.','Cười thì có cười, nhưng nhiều đoạn đánh nhau mình thấy hơi quá tay.'],
 [1027,'Bác tài với nhà ngoại giao khác nhau vậy mà phối hợp ăn ý ghê!','Mình thấy hành trình giải cứu có vài khúc hơi dài.'],
 [1028,'Cách phim kể về sự cô đơn trong hôn nhân làm mình ám ảnh.','Nhiều chi tiết ẩn dụ quá, có đoạn mình chẳng biết hiểu thế nào.'],
 [1029,'Xem chuyện cả nhà quanh tô phở xong thèm phở ghê!','Mình lại muốn phim nói sâu hơn về mâu thuẫn giữa hai thế hệ.'],
 [1030,'Đánh nhau trên chuyến tàu đêm, màu sắc và âm thanh mê thật!','Mấy đoạn giải thích trong lúc chiến đấu làm mình hơi mất hứng.'],
 [1031,'Năm người đi chung mà người nào cũng có tính riêng, vui ghê!','Vài miếng hài mình đoán được từ trước mất rồi.'],
 [1032,'Những cảnh sa mạc rộng quá, xem ở rạp đúng là đáng tiền.','Hình ảnh đẹp nhưng nhịp chậm, nhiều tên riêng khó nhớ quá.'],
 [1033,'Cái cảm giác thích bạn thân mà không dám nói được diễn rất thật.','Mình thấy hai người cứ vòng vo mãi, hơi sốt ruột.'],
 [1034,'Mình thích nghe nhạc cùng những câu chuyện tình trong phim.','Mạch thời gian đổi qua lại làm mình hơi khó theo dõi.'],
 [1035,'Tình bạn của ba người làm mình nhớ thời đi học quá.','Mình thấy đoạn hiểu lầm kéo dài hơn cần thiết.'],
 [1036,'Mỗi lần mở một cánh cửa, mình lại háo hức xem quá khứ của họ.','Mình thấy vài lần quay về quá khứ hơi giống nhau.'],
 [1037,'Những lúc hai bạn đổi cuộc sống cho nhau vừa đáng yêu vừa buồn cười!','Tới khúc các mốc thời gian đan vào nhau thì mình hơi rối.'],
 [1038,'Chưa cần thấy gì, cứ nghe tiếng động ở ngôi mộ là mình đã thấy lạnh gáy.','Nửa sau phim mình thấy bớt đáng sợ hơn lúc đầu.'],
 [1039,'Không khí trong xưởng nhuộm khiến mình căng thẳng suốt.','Mình muốn phim giải thích thêm về chuyện xảy ra trong quá khứ.'],
 [1040,'Mình thích cách phim dùng câu chuyện truyền miệng ở vùng núi.','Mình thấy nhạc báo trước mấy cảnh hù dọa rõ quá.']
];
const topics=new Map(pairs.map(([id,...lines])=>[films.find(f=>f.id===id)?.title,lines]));
const endings=[
 ['Thế cậu có rủ bạn đi xem nữa không?','Mình sẽ rủ, nhưng chắc phải dặn trước vài chỗ.'],
 ['Ra khỏi rạp rồi mà mình vẫn muốn xem lại.','Mình xem một lần là đủ. Lần sau để mình chọn phim nhé!'],
 ['Chắc tại mình thích kiểu kể chuyện này.','Ừ, hai đứa mình khác gu thật.'],
 ['Mình thì thấy đáng tiền vé.','Phần âm thanh trong rạp hay, cái đó mình đồng ý.'],
 ['Thế mà lúc đèn bật lên mình còn chưa muốn về.','Giờ đi ăn đi, mình kể cậu nghe đoạn mình thích nhất.']
];
export function reviewPair(title,group,cycle){
 const lines=topics.get(title);
 if(!lines||(group+cycle)%3===2&&cycle>0)return null;
 return [...lines,...endings[(group+cycle)%endings.length]];
}
export function remember(threads,visible,venue){
 for(const q of visible||[]){
   const speaker=q.speaker;
   if(!speaker?.thread)continue;
   const {film,thread,number}=speaker,place=venue;
   const key=[place,film,thread[0].name,thread[0].body].join('|');
   const existing=threads.find(r=>r.key===key);
   if(existing){existing.number=number;continue;}
   threads.unshift({key,film,thread,number,place});
   if(threads.length>12)threads.pop();
 }
}
export function conversationsPanel(threads,escape){
 const intro='<p class="note">Lời thoại mô phỏng của khách bạn vừa gặp. Chọn tên phim để đọc cả cuộc trò chuyện.</p>';
 if(!threads.length)return '<p class="empty">Chưa có cuộc trò chuyện nào. Hãy bật “Khách trò chuyện” và đến gần một nhóm khách ở sân trước hoặc trong sảnh.</p>';
 return intro+threads.map(({thread,film,place,number},i)=>{
   const chat=thread.map(({name,body,positive},n)=>`<div class="chatLine ${n%2?'other':''}"><div>
      <b>${escape(name)}</b>${n<2?'<small>'+(positive?'Thích phim':'Góp ý')+'</small>':''}
      <p>${escape(body)}</p></div></div>`).join('');
   return `<details class="guestThread" ${i===0?'open':''}><summary>
      <div><strong>${escape(film)}</strong><small>${escape(thread[0].name)} và ${escape(thread[1].name)} · ${escape(place)}</small></div>
      <span aria-hidden="true">⌄</span></summary>${chat}</details>`;
 }).join('');
}
