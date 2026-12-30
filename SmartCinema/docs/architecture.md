# Thiết kế và đối soát Smart Cinema 3D

## Các thành phần đang chạy

Ứng dụng chính dùng JavaScript theo mô-đun. Bộ xem phòng quản trị viết bằng React và Three.js. Một bộ xử lý lệnh trên máy chủ dùng chung nghiệp vụ với ứng dụng. Bản công khai chạy API trên Worker qua Vinext với D1. Bản độc lập dùng Node 24 và SQLite. Cả hai áp dụng cùng lược đồ, cùng điều kiện ghi và cùng kiểm tra quyền. Chế độ khách trên trình duyệt dùng bản sao riêng với vai trò tùy chọn.

```mermaid
erDiagram
  CINEMAS ||--o{ MEMBERS : grants
  CINEMAS ||--o{ INVITATIONS : creates
  CINEMAS ||--o{ POSTERS : stores
  CINEMAS ||--o{ JOURNAL : records
  CINEMAS {
    text id PK
    text owner UK
    text title
    text data
    int version
    text change_id UK
    text updated
  }
  MEMBERS {
    text cinema PK,FK
    text uid PK
    text alias
    text role
    text staff
    int active
  }
  INVITATIONS {
    text token PK
    text cinema FK
    text role
    text staff
    int expires
    text used
  }
  JOURNAL {
    text cinema PK,FK
    int seq PK
    text req
    text actor
    text role
    text action
    text detail
    text at
  }
  POSTERS {
    text cinema PK,FK
    text asset PK
    text picture
  }
```

`cinemas.data` lưu trạng thái rạp trong một giao dịch, gồm phim, suất, sơ đồ phòng, đơn, vật tư, ca, điểm, kính, thiết bị, trò chơi và 50 hoạt động gần nhất. Lịch sử đầy đủ nằm ở `journal`. Ảnh tải lên được tách khỏi bản ghi trạng thái. Không gửi trạng thái tùy ý lên để ghi đè. Trần ứng dụng là 1.720.000 byte cho bản ghi trạng thái mỗi rạp. Khi vượt trần, giao dịch bị từ chối an toàn. Đây là cấu hình dành cho lớp học.

## API

| Phương thức và đường dẫn | Mục đích |
| --- | --- |
| GET `/api/session` | Cho biết đã đăng nhập hay chưa và các rạp có quyền vào |
| POST `/api/create` | Tạo rạp từ tên và danh mục mẫu |
| POST `/api/invite`, `/api/join`, `/api/revoke` | Mời theo vai, nhận mã dùng một lần, thu hồi |
| GET `/api/team?space=…` | Xem nhóm và lời mời chưa hết hạn, chỉ chủ rạp |
| GET `/api/state?space=…&since=…&today=…` | Nhận dữ liệu đã lọc theo quyền hoặc tín hiệu chưa đổi |
| GET `/api/poster?space=…&asset=…` | Đọc ảnh đã tải lên trong đúng rạp |
| POST `/api/refresh` | Mở thêm ngày chiếu khi qua ngày Việt Nam |
| POST `/api/command` | Gửi một thao tác có tên, khóa và giá trị |
| GET `/api/report?space=…&day=2026-12-27&range=month&format=pdf` | Chọn ngày, tháng hoặc năm với `day`, `month`, `year` và định dạng `pdf`, `xlsx`, `csv` |
| GET `/api/audit?space=…&before=…` | 50 dòng nhật ký mỗi trang theo số thứ tự giảm dần |

Mỗi lệnh sửa có `req` là UUID duy nhất, `space` là rạp, `version` là số phiên bản vừa đọc và `command` chứa `kind` cùng các trường nghiệp vụ. Ngày dùng YYYY-MM-DD. Quyền lấy từ tài khoản liên kết tại máy chủ. Các lỗi thường gặp gồm 401 chưa đăng nhập, 403 thiếu quyền, 409 trùng thao tác hoặc sai phiên bản, 410 mã mời hết hiệu lực, 413 dữ liệu quá lớn và 422 sai điều kiện nghiệp vụ.

| Nghiệp vụ | Tên lệnh tiêu biểu |
| --- | --- |
| Phim, hợp đồng, hình ảnh | `film`, `confirmDelete` |
| Lịch, phòng, ghế | `show`, `auto`, `copy`, `move`, `status`, `special`, `pause`, `pauseShow`, `deleteShow`, `saveGrid`, `lock` |
| Kính và máy chiếu | `transfer`, `devices`, `light`, `togglePower` |
| Thực đơn, giá, ưu đãi | `raw`, `product`, `pack`, `packEnabled`, `rates`, `deal`, `disable` |
| Bán, soát, xử lý đơn | `buy`, `counter`, `bundle`, `check`, `serviceStep`, `request`, `moveSeats`, `refund`, `decline`, `rate` |
| Ca trực | `person`, `plan`, `removeShift`, `correct`, `punchIn`, `punchOut` |
| Trò chơi | `machine`, `pay`, `settle`, `add` |

## Quyền trong rạp chung

| Vai trò | Phạm vi |
| --- | --- |
| Chủ rạp | Quản lý thành viên, phim, hợp đồng, giá, ưu đãi, điều chỉnh công, nhật ký và toàn bộ quyền chi nhánh |
| Quản lý chi nhánh | Điều phối, lịch, ghế, giá máy trò chơi, ca làm, bán và soát vé, duyệt đơn, kho, báo cáo, nhập kính, thanh lý hoặc ghi mất |
| Bán vé hoặc bắp nước | Chấm công, phục vụ tại quầy được giao và bàn giao tiền ca |
| Soát vé hoặc trực phòng | Quét vé theo phạm vi phân công |
| Kỹ thuật | Thiết bị, đèn và giao nhận kính ở phòng được giao |
| Vệ sinh | Thu kính, ghi hỏng và xử lý UV |
| Người xem | Đặt, xem, tự soát vé mô phỏng của mình, gửi yêu cầu, mua món, tích điểm, đánh giá, chơi máy |

Nhân viên chỉ dùng hồ sơ được liên kết. Quyền nghiệp vụ mở sau khi chấm công và đóng khi hết ca hoặc bàn giao. Người chơi đi tới bàn chung trong mô hình để chấm công. Vị trí bàn là điều kiện của mô phỏng, không xác minh vị trí địa lý ngoài đời.

## Chống bán trùng và nhật ký

1. Máy chủ kiểm tra thành viên, ca và phòng. Máy chủ tính lại tiền từ danh mục, kiểm tra ghế, hợp đồng, tồn kho và điểm. Tài khoản không cấp quyền cho chính mình bằng trường trong biểu mẫu.
2. Chỉ lệnh có phiên bản hiện hành được ghi. Mỗi lần xử lý sinh dấu nhận diện riêng ở máy chủ. Các câu lệnh phụ và nhật ký chỉ chạy khi dấu này khớp.
3. D1 batch hoặc SQLite BEGIN IMMEDIATE ghi toàn bộ thay đổi trong một giao dịch. Ràng buộc duy nhất với mã yêu cầu chặn việc gửi lặp. Khi tranh chấp, khách nhận mã 409 và dữ liệu được đọc lại.
4. Hai trigger SQLite chặn cập nhật và xóa nhật ký. Đây là bảo vệ trong ứng dụng và lược đồ. Người có quyền thay đổi cấu trúc cơ sở dữ liệu vẫn có thẩm quyền riêng.
5. Tiền của nhà phát hành dùng tỷ lệ tại lúc mua, tính trên giá vé sau giảm. Bắp nước, dịch vụ và phí trò chơi được cộng riêng. Kính trong phòng được ước lượng từ lượt soát và số còn cho mượn, chưa có đầu đọc kính vật lý.

## Bản thiết kế PostgreSQL để mở rộng

`docs/postgres.sql` tách quan hệ theo một chi nhánh mỗi schema. Chạy trên cơ sở dữ liệu trống có btree_gist, sau đó nạp `docs/seed.sql`. Bộ mẫu rút gọn có 18 phòng, mỗi phòng 6 × 8 vị trí, 1 phim và 18 suất. Bản web dùng danh mục và sức chứa đầy đủ từ `web/lib/catalog.mjs`.

```mermaid
erDiagram
  FILMS ||--o{ EDITIONS : has
  EDITIONS ||--o{ LICENSES : permits
  LICENSES ||--o{ SCREENINGS : schedules
  HALLS ||--o{ SCREENINGS : hosts
  HALLS ||--o{ SEATS : has
  HALLS ||--o| PROJECTORS : uses
  SCREENINGS ||--o{ TICKETS : admits
  SEATS ||--o{ TICKETS : assigns
  SCREENINGS ||--o| GLASSES_LOG : reconciles
  RECEIPTS ||--o{ TICKETS : groups
  RECEIPTS ||--o{ APPROVALS : reviews
  RECEIPTS ||--o{ SALE_ITEMS : contains
  PRODUCTS ||--o{ SALE_ITEMS : sold
  PRODUCTS ||--o{ RECIPES : requires
  SUPPLIES ||--o{ RECIPES : consumed
  ACCOUNTS ||--o{ ARCADE_PLAYS : plays
  ACCOUNTS ||--o{ AUDIT_EVENTS : creates
  EMPLOYEES ||--o{ SHIFTS : works
  SHIFTS ||--o{ RECEIPTS : handles
  HALLS ||--o{ SHIFTS : assigns
```

Nâng cấp cho chi nhánh đông khách bằng cách chuyển từng nghiệp vụ sang giao dịch PostgreSQL, khóa đúng hàng tồn kho và ghế, lưu thanh toán, chi tiết vé và sự kiện cùng giao dịch. Lược đồ có ràng buộc chỉ một vé còn hiệu lực cho mỗi cặp suất và ghế, loại trừ giao nhau giữa các khoảng thời gian đã tính dọn phòng và UV. Chưa chuyển dịch vụ web sang PostgreSQL.

## Kiểm thử theo mức ưu tiên

| Ưu tiên | Tình huống và kết quả |
| --- | --- |
| P0 | Hai khách tranh cùng ghế. Một lần ghi thành công, một lần 409. Mở lại ghế qua duyệt hoàn. Quét QR lần hai bị từ chối. |
| P0 | Máy khách sửa vai trò và tổng tiền, thao tác ngoài phòng, tự hoàn, thanh lý sai quyền, lần trả kính quá số đã phát, tồn kho âm. Các giao dịch bị từ chối. |
| P0 | Chặn sửa và xóa nhật ký, từ chối dùng lại mã mời, thu hồi quyền truy cập. |
| P1 | Kiểm tra giao ngày theo UTC+7, ngày sai, khóa suất, lịch sao chép, hẹn giờ mở ghế, hoàn tồn nguyên liệu, ưu đãi và doanh thu máy chơi. |
| P1 | Kiểm tra lưu SQLite, mở lại, phân tách phiên, tệp CSV, Excel và PDF tiếng Việt. |
| P1 | Chạy thử lược đồ PostgreSQL qua PGlite với btree_gist. Suất 100 phút cộng 20 phút đệm từ chối mốc 119 phút, chấp nhận mốc 120 phút. |
| P2 | Kiểm tra 1.104 đường tới ghế, 18 phòng, 4.320 vị trí máy ảnh ngoài tòa nhà. Viewer GLB dùng InstancedMesh, giới hạn mật độ điểm ảnh 1,5 và chỉ vẽ lại khi cần. Cập nhật màu ghế giữ camera nếu ma trận không đổi. |

Chưa đo FPS trên điện thoại thật, chưa kiểm thử tải đồng thời quy mô lớn. Kiểm thử máy chủ dùng danh tính thử, không truy cập tài khoản cá nhân hoặc tiến hành thanh toán thật.

