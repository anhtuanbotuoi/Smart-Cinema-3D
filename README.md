# Smart Cinema 3D

**[Mở bản chạy thử Smart Cinema 3D](https://smart-cinema-3d-studio.kh-ng-gian-l-1704.chatgpt.site)**

Mô phỏng rạp phim 3D trên trình duyệt với 3 tầng, 18 phòng chiếu và 1.104 ghế. Bạn có thể đi từ vỉa hè vào rạp, mua vé, chọn combo, kiểm vé hoặc chuyển sang vai nhân viên và quản trị viên.

![Toàn cảnh Smart Cinema](dist/assets/overview.webp)

## Chạy trên máy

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

## Kiểm tra

Chạy `node validate.mjs` từ thư mục gốc với Node.js 22. Toàn bộ web tĩnh nằm trong `dist/`. Dữ liệu mô phỏng lưu tại trình duyệt. Việc xem trailer trực tuyến cần kết nối mạng.

Mô hình được chia thành 22 phần từ `cinema.glb.0` đến `cinema.glb.21`. Web tự tải và ghép các phần theo thứ tự khi khởi động.
