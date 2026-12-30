# Smart Cinema 3D · Nhóm 5

**Phạm Anh Tuấn và Lê Xuân Lực** · Lớp CNTT 18-07  
Giảng viên hướng dẫn Lê Trung Hiếu

[Trải nghiệm trên web](https://smart-cinema-3d-studio.kh-ng-gian-l-1704.chatgpt.site/#khu-ban-hang-1) · [Kịch bản thuyết trình](docs/thuyet-trinh.md) · [Thiết kế và cơ sở dữ liệu](docs/architecture.md)

Mở `Smart-Cinema-3D.code-workspace` trong VS Code và nhấn F5 để khởi động. Chạy `node tests/nhom5.mjs` để kiểm tra riêng ví dụ hai vé VIP, một combo và đối soát 299.000 đồng. Máy cần Node.js 24.

Bài mô phỏng vận hành rạp phim của lớp CNTT 18-07. Mọi giao dịch, điểm thành viên, thông số thiết bị và số dư đều là dữ liệu mô phỏng. Không nhập thông tin thẻ hoặc mật khẩu vào quầy.

## Chạy trong lớp

1. Giải nén toàn bộ tệp vào một thư mục. Máy cần Node.js 24 để chạy máy chủ cục bộ tích hợp SQLite.
2. Trên Windows, mở `Chay-Smart-Cinema.cmd`. Hoặc mở thư mục này bằng VS Code, chọn Terminal và chạy `node local.mjs`. Không cần cài thư viện để trình diễn.
3. Mở [Smart Cinema trên máy](http://127.0.0.1:8000/). Giữ cửa sổ chạy máy chủ trong suốt buổi trình bày. Nhấn Ctrl+C để dừng.
4. Khi không có Node, có thể chạy `python -m http.server 8000 --bind 127.0.0.1 --directory web` để thử chế độ một người lưu trên trình duyệt. Trên Windows có thể thay `python` bằng `py`.

## Khám phá rạp và các quầy

![Quầy bắp nước và quầy vé ở tầng một](web/assets/outlets.webp)

### Gọi món và nhận đồ

Quầy vé và quầy bắp nước cùng hướng ra hành lang phòng chiếu ở tầng 1 và hướng về dãy cửa kính ở tầng 2, 3. Trên bản đồ nhỏ, vạch đỏ đánh dấu mặt quầy vé, vạch vàng đánh dấu mặt quầy bắp nước. Chấm sáng là nơi khách đứng giao dịch. Chọn **Cả khu** để xem cả hai quầy.

1. Mở **Bắp nước** trên tầng muốn mua. Chọn **Mua bắp nước** hoặc trò chuyện với nhân viên ở ô **01**. Dùng dấu **+** để chọn món, kiểm tra giá rồi bấm **Xác nhận mua**.
2. Ghi nhớ số trên phiếu. Bảng tại quầy hiển thị **Đang làm** rồi chuyển sang **Mời nhận** sau 6,5 đến 14 giây mô phỏng. Mỗi lần mua thêm có số riêng. Đơn chỉ gồm dịch vụ dùng mã dịch vụ như trước.
3. Tại ô **02**, bấm **Nhận đồ**. Khi điều khiển nhân vật, nhấn **E** theo gợi ý để tới ô nhận, lấy khay và chọn **Cất khay** khi cần. Vào **Vé của tôi** để xem lại trạng thái hoặc tìm đường đến quầy.
4. Khi trực ca bắp nước, mở **Sổ ca** để xem các phiếu của tầng được giao. Chọn **Báo xong** nếu làm xong sớm, sau đó **Giao cho khách**. Trong rạp dùng chung, nhân viên và khách chỉ cần xác nhận giao nhận một lần. Việc nhận món không trừ thêm kho hoặc ghi thêm doanh thu. Đơn đã nhận món không được hoàn toàn bộ.

Khách đi lại trong cảnh minh họa quy trình xếp hàng. Họ không tự tạo giao dịch. Ở chế độ một người, dữ liệu lưu trên trình duyệt. Dùng cùng phòng mô phỏng trên máy chủ để đồng bộ nhiều người.

### Tham quan và vận hành

- Chọn **Tòa nhà** rồi bấm **Mặt tiền**, **Mặt sau** hoặc **Dãy phố**. Kéo để xoay, lăn chuột để thu phóng. Các góc nhìn nhanh dùng đường dẫn kết thúc bằng `#mat-tien`, `#mat-sau` và `#khu-pho`.
- Chọn **Quầy vé** hoặc **Bắp nước** trên thanh ảnh, sau đó chọn tầng 1, 2 hoặc 3. Bấm **Cả khu** để xem lối đi giữa hai quầy. Các góc xem có đường dẫn riêng như `#quay-ve-2`, `#bap-nuoc-3` và `#khu-ban-hang-1`.
- Giá và tình trạng món trên bốn bảng thực đơn lấy từ kho bắp nước. Bảng ở quầy vé hiển thị các khung giờ đang mở bán trong ngày đã chọn. Cụm quầy, máy móc, kệ và biển được dựng khi chạy web. Một số bề mặt dùng ảnh minh họa cho bao bì và đồ ăn.
- Khi điều khiển nhân vật, bấm **M** và chọn tên quầy theo tầng. Bấm **E** để qua cửa chính, đi thang máy và nói chuyện. Quầy vé và quầy bắp nước có trên cả ba tầng. Cổng soát vé cùng máy chấm công chung ở tầng 1.
- Trong **Ca & chấm công**, chọn đúng quầy và nhiệm vụ **Bán vé** hoặc **Bắp nước**. Nhân viên đã chấm công có thể chọn **Đến vị trí trực** trong Sổ ca. Quầy vé tầng 1 có cửa ở mặt sau. Các quầy còn lại có cửa bên.
- Trong **Báo cáo**, mục **Theo tầng bán** tách vé, bắp nước, dịch vụ và trò chơi. Nếu mua vé tại tầng 2 rồi mua thêm bắp tại tầng 3, mỗi phần doanh thu được ghi tại đúng nơi phát sinh. Đơn cũ thiếu thông tin tầng được xếp riêng. Kho nguyên liệu được dùng chung toàn rạp.
- Các mặt nhà, mái, cửa kính, cây và quầy mới do trình duyệt dựng thêm khi tải cảnh. Để trình diễn đầy đủ, hãy chạy trang web cùng thư mục tài nguyên.

## Trình bày trong 5 phút

- **Tham quan.** Bắt đầu ở phía ngoài. Nhấn Điều khiển nhân vật. Dùng W A S D để đi, kéo chuột để xoay, nhấn V để đổi góc nhìn, M để tìm đường và E để tương tác. Thử quầy vé, quầy bắp nước và phòng điều hành có cửa riêng. Thử thang máy và thang cuốn lên tầng 2.
- **Người xem.** Mua vé ở quầy trong sảnh. Chọn suất, ghế và đối tượng. Mở Vé của tôi để xem QR hoặc gửi yêu cầu đổi ghế, hoàn vé. Tại cổng hãy soát vé, đến đúng phòng và xếp hàng theo giờ mô phỏng. Nhấn E khi đến lượt. Có thể dùng đoạn mở đầu mô phỏng hoặc chọn video của bạn. Trailer bên ngoài cần mạng.
- **Trò chơi.** Đi đến khu chờ rồi tới máy. Mỗi lượt gắp gấu hoặc đấm lực trừ tiền ví đúng một lần. Chỉ tiền mua lượt vào doanh thu. Nạp ví thử không tạo doanh thu. Mở lại máy để chơi tiếp lượt đã trả phí.
- **Nhân viên.** Trong Sổ ca, chọn hồ sơ rồi tới bàn điều hành tầng 1 để chấm công. Làm việc tại vị trí đã phân công. Trở lại cùng bàn để đối chiếu tiền mặt, POS/QR và bàn giao.
- **Quản trị rạp.** Vào Kho phim để sửa poster và bật ưu tiên lên biển. Lịch chiếu hỗ trợ kéo thả hoặc chọn suất rồi chọn giờ. Vào Phòng & ghế để chỉnh sơ đồ, mở chế độ xem phòng và khóa ghế hỏng. Vào Ca & chấm công để phân phòng. Vào Đơn hàng để duyệt hoặc từ chối. Xem doanh thu ở Báo cáo và tải mô hình tại Studio 3D.

## Hai người dùng chung

- Trên trang công khai, chọn **Rạp chung** ở thanh trên. Trên cửa sổ hẹp, chọn biểu tượng hai người. Đăng nhập bằng ChatGPT. Chọn **Tạo rạp**. Mỗi tài khoản có thể sở hữu một rạp và vào rạp khác theo lời mời.
- Đóng bảng quản trị, mở lại Rạp chung, chọn vai trò và tạo mã mời. Với nhân viên cần chọn đúng hồ sơ. Mã chỉ dùng một lần, hết hạn sau 15 phút. Người kia đăng nhập trên trình duyệt của mình, mở Rạp chung rồi dán mã.
- Khi chạy `node local.mjs`, danh tính thử gắn với cookie trình duyệt trên chính máy này. Dùng một cửa sổ riêng tư làm người thứ hai. Ở chế độ này không cần tài khoản đám mây. Mô hình, ảnh có sẵn, cơ sở dữ liệu và báo cáo chạy ngoại tuyến. Không mở cổng ra mạng. Nếu xóa cookie, phiên làm việc thử sẽ đổi.
- Khi tải lại, chọn Rạp chung và Vào rạp để tiếp tục. Dữ liệu demo cũ vẫn ở trong trình duyệt. Chế độ chung bắt đầu với rạp 3 tầng, 18 phòng, 1.104 chỗ, 40 phim, lịch 3 ngày, 6 nhân viên, không gán doanh thu mẫu.
- Web đồng bộ nghiệp vụ theo chu kỳ 5 giây khi thẻ đang mở, kiểm tra giao dịch ngay khi lưu. Vị trí đi lại của nhân vật và hội thoại là riêng từng máy. Đồng hồ chiếu mô phỏng có thể tua. Giờ chấm công dùng giờ máy chủ theo Việt Nam trong rạp chung.

## Mã nguồn và kiểm thử

| Vị trí | Nội dung |
| --- | --- |
| `web/` | Giao diện và mô hình 3D, kho phim, sức chứa, lịch, ghế, nghiệp vụ |
| `server/` | API, phân quyền, SQLite, bộ tạo PDF |
| `app/`, `worker/` | Điểm vào của phiên bản web |
| `drizzle/` | Lược đồ D1 và SQLite đang sử dụng |
| `docs/architecture.md` | Sơ đồ quan hệ, các thao tác API, bảng quyền và kết quả kiểm thử |
| `docs/postgres.sql`, `docs/seed.sql` | Lược đồ quan hệ tham khảo và dữ liệu mẫu PostgreSQL |
| `pipeline/` | React, Three.js, Blender 4.x và mã xuất PDF |
| `web/studio/` | Cảnh Blender, 5 GLB, ba bản kết xuất và nguồn ảnh |

Chạy các lệnh sau từ thư mục gốc bằng Node 24.

```sh
node validate.mjs
node tests/api.mjs
node tests/local.mjs
node tests/outlets.mjs
node tests/retail.mjs
node tests/pickups.mjs
```

Kiểm tra PostgreSQL tùy chọn bằng `npm install --no-save @electric-sql/pglite` rồi `node tests/postgres.mjs`. Để biên dịch lại tài nguyên khi chỉnh sửa, chạy trong `pipeline`.

```sh
npm ci
npx esbuild Hall.jsx --bundle --minify --format=esm --outfile=../web/lib/hall-view.js
npx esbuild print.js --bundle --minify --format=esm --platform=browser --loader:.woff=dataurl --outfile=../server/pdf.mjs
```

Dùng `blender -b -P pipeline/build_cinema.py -- web/studio --render` từ thư mục gốc để dựng lại cảnh mẫu. Lệnh này sẽ ghi lại các mô hình và ảnh kết xuất trong thư mục đích.

Ảnh phim dùng để minh họa học tập. Nguồn và tham khảo kiến trúc được ghi trong `web/studio/nguon-poster.html`. Bản đóng gói không chứa dữ liệu cá nhân, thông tin triển khai riêng, tài khoản hay cơ sở dữ liệu đang sử dụng.
