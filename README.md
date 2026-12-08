# Quản lý nhà trọ — cấu trúc thư mục

- `index.html` — khung trang, nạp CSS + các file JS bên dưới
- `css/style.css` — giao diện
- `js/core/` — cấu hình, tiện ích, trạng thái, điều hướng, đăng nhập & đồng bộ Firebase, sao lưu
- `js/home/` — Trang chủ
- `js/rooms/` — Số tầng, số phòng
- `js/people/` — Khách thuê (đang lưu trú / đã rời đi), nhập Excel
- `js/contracts/` — Hợp đồng (lập mới, kết thúc, thanh lý)
- `js/bills/` — Nhập số điện & chốt số (tab "Nhập số"), tính tiền
- `js/invoices/` — Hóa đơn (xem, chụp ảnh, ZIP, Zalo)
- `js/paid/` — Tab Đã thu tiền
- `js/revenue/` — Doanh thu
- `js/settings/` — Cài đặt, tài khoản

Dữ liệu trên Firestore (collection `data`): `core` (cài đặt), `rooms` (tầng + phòng), `people` (khách đang ở),
`people_left` (khách đã rời), `contracts` (hợp đồng), `bills_YYYY` (hóa đơn theo năm).
