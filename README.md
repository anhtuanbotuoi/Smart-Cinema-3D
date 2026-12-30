# Smart Cinema 3D · Nhóm 5

**Phạm Anh Tuấn và Lê Xuân Lực** · Lớp CNTT 18-07  
Giảng viên hướng dẫn Lê Trung Hiếu

[Trải nghiệm trên web](https://smart-cinema-3d-studio.kh-ng-gian-l-1704.chatgpt.site/#khu-ban-hang-1) · [Tải trọn bộ mã nguồn dạng ZIP](https://github.com/anhtuanbotuoi/Smart-Cinema-3D/raw/refs/heads/main/Smart-Cinema-3D-Nhom-5.zip) · [Mở mã nguồn](SmartCinema/) · [Kịch bản thuyết trình](SmartCinema/docs/thuyet-trinh.md)

Mô phỏng rạp phim 3D trên trình duyệt với 3 tầng, 18 phòng chiếu và 1.104 ghế. Bạn có thể đi từ vỉa hè vào rạp, mua vé, chọn combo, kiểm vé hoặc chuyển sang vai nhân viên và quản trị viên.

## Chạy bản mới với Node.js 24

1. Tải và giải nén tệp `Smart-Cinema-3D-Nhom-5.zip` ở trên.
2. Mở thư mục `SmartCinema` trong VS Code hoặc chạy `Chay-Smart-Cinema.cmd` trên Windows. Trong Terminal có thể chạy `node local.mjs`. Không cần cài thêm thư viện để trình diễn.
3. Mở [rạp trên máy](http://127.0.0.1:8000/). Giữ cửa sổ máy chủ mở trong suốt buổi trình bày. Nhấn Ctrl+C để dừng.

Trong thư mục `SmartCinema`, chạy `node tests/nhom5.mjs` để kiểm tra tình huống mua hai ghế VIP D3 và D4, thêm combo đôi, soát vé và đối soát **299.000 đồng**. Đây là giao dịch mô phỏng. Kịch bản cho hai người trình bày nằm tại `docs/thuyet-trinh.md`.

![Toàn cảnh Smart Cinema](dist/assets/overview.webp)

## Chạy bản tĩnh cũ trong thư mục dist

Mở thư mục dự án trong VS Code. Với Python 3, chạy lệnh sau trong Terminal.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Mở [rạp phim trên máy](http://127.0.0.1:8000/). Trên Windows, có thể dùng `py` thay cho `python`. Nếu dùng Live Server, mở `dist/index.html` bằng tiện ích này.

## Điều khiển

| Thao tác | Phím |
| --- | --- |
| Di chuyển và chạy | W A S D và Shift |
| Tương tác | E |
| Đổi góc nhìn | V |
| Nhìn tự do ở góc Theo vai hoặc Tầm mắt | L, nhấn Esc để thả chuột |
| Đổi tốc độ xoay | R |
| Bản đồ và hướng dẫn đường | M và G |

## Kiểm tra bản tĩnh cũ

Chạy `node validate.mjs` từ thư mục gốc với Node.js 22. Toàn bộ web tĩnh nằm trong `dist/`. Dữ liệu mô phỏng lưu tại trình duyệt. Việc xem trailer trực tuyến cần kết nối mạng.

Mô hình được chia thành 22 phần từ `cinema.glb.0` đến `cinema.glb.21`. Web tự tải và ghép các phần theo thứ tự khi khởi động.
