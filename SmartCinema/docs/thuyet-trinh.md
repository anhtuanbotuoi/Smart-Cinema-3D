# Smart Cinema 3D · Kịch bản thuyết trình

**Nhóm 5 · Lớp CNTT 18-07**  
Phạm Anh Tuấn và Lê Xuân Lực  
Giảng viên hướng dẫn Lê Trung Hiếu

Dự kiến 5–7 phút, chưa gồm video. Mở sẵn [khu bán hàng](https://smart-cinema-3d-studio.kh-ng-gian-l-1704.chatgpt.site/#khu-ban-hang-1) hoặc dùng [bản chạy trên máy](http://127.0.0.1:8000/#khu-ban-hang-1) sau khi khởi động máy chủ.

Phần mô phỏng dùng ngày thường, hai khách người lớn và không có mã giảm giá. Để kiểm tra đúng ví dụ độc lập với lịch trên web, chạy `node tests/nhom5.mjs`. Lệnh này dùng bản sao dữ liệu trong bộ nhớ và không tác động đến doanh thu của rạp đang mở.

## 1. Smart Cinema 3D

Phạm Anh Tuấn mở đầu. Kính chào thầy Lê Trung Hiếu và các bạn lớp CNTT 18-07. Chúng em là Phạm Anh Tuấn và Lê Xuân Lực, đại diện Nhóm 5.

Hôm nay, nhóm mời cả lớp theo dõi một lượt mua hai vé phim. Hãy để ý xem thao tác của người xem thay đổi dữ liệu của nhân viên và quản lý như thế nào.

*Đối chiếu với mã nguồn và bản chạy thử*  
README.md, mục Trình bày trong 5 phút. Cảnh vào rạp trong mô hình của Nhóm 5.

## 2. Một lượt mua vé qua ba vai trò

Phạm Anh Tuấn chỉ lối vào trên hình. Mỗi tầng có sáu phòng và có cả quầy vé lẫn quầy bắp nước.

Trong chế độ Rạp chung, hai máy có thể dùng chung dữ liệu bán vé. Mỗi người tự điều khiển nhân vật trên máy của mình.

*Đối chiếu với mã nguồn và bản chạy thử*  
README.md, mục Hai người dùng chung. web/lib/layout.mjs, danh sách phòng theo tầng. web/lib/catalog.mjs, số hàng và cột ghế.

## 3. Hai ghế liền nhau cho suất 14 giờ

Phạm Anh Tuấn đóng vai khách. Cho mình hai vé Mắt Biếc lúc hai giờ chiều, ngồi cạnh nhau được không ạ?

Trên sơ đồ, D3 và D4 ở cùng một bên lối đi. Sau khi mua, hai ghế này biến mất khỏi danh sách ghế trống của suất 14 giờ.

Đây là giá trong kịch bản ngày thường, không có mã giảm giá. Thay đổi ngày hoặc loại ghế có thể làm thay đổi số tiền.

*Đối chiếu với mã nguồn và bản chạy thử*  
Kịch bản minh họa trong tests/nhom5.mjs. web/lib/cinema.mjs, purchase và availability. web/lib/policy.mjs, ticketQuote.

## 4. Dịch vụ trong lúc chờ phim

Phạm Anh Tuấn giải thích rằng hai bạn trong ví dụ chỉ mua combo đôi. Phí trò chơi không nằm trong đơn này.

Có thể minh họa thêm bằng cách mở lại máy khi lượt chơi chưa kết thúc. Nạp ví chỉ thay đổi số dư. Rạp ghi doanh thu khi khách trả tiền cho lượt chơi.

*Đối chiếu với mã nguồn và bản chạy thử*  
web/lib/menu.mjs, gói duo. web/lib/arcade.mjs, games và pay. README.md, mục Gọi món và nhận đồ.

## 5. Một mã vé chỉ dùng được một lần

Phạm Anh Tuấn mở mục Vé của tôi. Thử dùng cùng một mã hai lần để lớp thấy thông báo từ chối.

Qua cổng và vào phòng là hai thao tác riêng. Khi đến giờ và tới lượt, người chơi nhấn E để vào phòng.

*Đối chiếu với mã nguồn và bản chạy thử*  
tests/nhom5.mjs, kiểm tra soát vé hai lần. web/lib/cinema.mjs, checkIn. web/lib/control.mjs, điều khiển tại cửa.

## 6. Góc nhìn bên trong phòng chiếu

Phạm Anh Tuấn chỉ vị trí lối đi và ký hiệu trên tựa ghế. Đây là hai phòng khác nhau trong mô hình.

Chuyển lời. Vừa rồi là trải nghiệm của người xem. Sau đây, bạn Lê Xuân Lực sẽ giới thiệu công việc của nhân viên và quản lý.

*Đối chiếu với mã nguồn và bản chạy thử*  
web/lib/catalog.mjs, cấu hình phòng 01 và 02. web/lib/seating.mjs, kiểu ghế. web/lib/experience.mjs, góc nhìn tại ghế.

## 7. Ca trực bắt đầu ở bàn điều hành

Lê Xuân Lực tiếp lời. Nếu em trực ở phòng 01, em vẫn bắt đầu ca tại bàn điều hành tầng một.

Trong Rạp chung, hệ thống kiểm tra cả hồ sơ liên kết và ca đang mở. Chỉ nhân viên có quyền phù hợp mới được thực hiện nghiệp vụ ở vị trí đó.

*Đối chiếu với mã nguồn và bản chạy thử*  
docs/architecture.md, mục Quyền trong rạp chung. web/lib/workforce.mjs, quản lý ca và vị trí làm việc.

## 8. Vì sao rạp từ chối suất 14 giờ 30?

Lê Xuân Lực mở Lịch chiếu, chọn phòng 01 rồi thử đặt suất mới lúc 14 giờ 30. Lịch hiện tại đã chiếm khung giờ này.

Mốc 16 giờ 12 là giờ sớm nhất sau khi dọn xong. Một phim dài vẫn có thể vướng suất 18 giờ, nên hệ thống cần kiểm tra cả hai phía.

Nếu ghế hỏng, quản lý cũng có thể khóa riêng ghế đó để khách không đặt nhầm.

*Đối chiếu với mã nguồn và bản chạy thử*  
tests/nhom5.mjs, tình huống xếp lịch trùng. web/lib/cinema.mjs, setShow. web/lib/policy.mjs, cleaningMinutes.

## 9. Khi hai khách cùng đặt một ghế

Lê Xuân Lực giải thích cách kiểm thử. Hai tài khoản thử gửi yêu cầu mua cùng hai ghế một lúc. Một yêu cầu thành công, yêu cầu còn lại không tạo thêm đơn.

Bản chạy tại lớp dùng Node.js và SQLite. Bản web dùng Worker và D1. Cả hai kiểm tra quyền và phiên bản dữ liệu ở máy chủ.

Kết quả trên là một ca kiểm thử cục bộ. Nhóm chưa dùng kết quả này để suy ra sức chịu tải của rạp thật.

*Đối chiếu với mã nguồn và bản chạy thử*  
tests/api.mjs, phép thử hai người mua đồng thời. docs/architecture.md, mục Chống bán trùng và nhật ký.

## 10. Đối soát đơn hàng của hai khách

Lê Xuân Lực cộng 190.000 đồng tiền vé với 109.000 đồng tiền combo. Tổng trên báo cáo là 299.000 đồng, không có phí trò chơi.

Khi cùng một mã vé được quét lần hai, cả số lượt vào lẫn số tiền đều giữ nguyên. Báo cáo có thể xuất dưới dạng Excel, CSV hoặc PDF.

Kết quả chỉ phản ánh đơn mô phỏng đã tách khỏi dữ liệu có sẵn, không phải doanh thu thực tế của một rạp.

*Đối chiếu với mã nguồn và bản chạy thử*  
tests/nhom5.mjs và web/lib/reporting.mjs, hàm summarize. docs/architecture.md, GET /api/report.

## 11. Mời thầy và các bạn trải nghiệm

Lê Xuân Lực mời lớp quét mã để mở thẳng khu bán hàng. Có thể thử điều khiển nhân vật rồi chọn Quầy vé trên bản đồ.

Nhóm 5 xin cảm ơn thầy Lê Trung Hiếu và các bạn lớp CNTT 18-07 đã lắng nghe. Nhóm xin nhận câu hỏi và góp ý.

*Đối chiếu với mã nguồn và bản chạy thử*  
Bản chạy thử của Nhóm 5. https://smart-cinema-3d-studio.kh-ng-gian-l-1704.chatgpt.site/#khu-ban-hang-1

## Nếu thầy hỏi

- **Có thể mua hai lần cùng một ghế không?** Máy chủ kiểm tra phiên bản dữ liệu tại thời điểm ghi. Với hai yêu cầu đồng thời trong bài thử, một đơn được ghi, đơn kia nhận mã xung đột 409. Mở `tests/api.mjs` để xem phép thử.
- **Tại sao chọn 16 giờ 12?** Suất bắt đầu lúc 14 giờ, kéo dài 117 phút và cần 15 phút dọn phòng. Cần kiểm tra thêm giờ chiếu của suất kế tiếp trước khi lưu.
- **Dữ liệu có phải doanh thu của rạp thật không?** Tất cả giao dịch đều là mô phỏng. Khi mua một gói combo, hệ thống tách số tiền bắp nước khỏi số tiền vé.
- **Khi mất mạng thì làm thế nào?** Dùng Node.js 24 và chạy `node local.mjs`. Mô hình, logic đặt ghế và cơ sở dữ liệu cục bộ có trong bộ mã nguồn. Nội dung nhúng từ bên ngoài như trailer cần mạng.

