# Hu-Vong-Tien-Dao
# ✦ HƯ VÕNG TIÊN ĐẠO ✦

> *"Một dự án web game do công ty trách nhiệm hữu hạn một mình tự biên tự diễn, tự code tự gánh."*

**Phiên bản hiện tại:** `v1.2.1` | **Trạng thái:** Đang phát triển & hoàn thiện  
**Tác giả:** `HuyenDuong` (`HuyenDuong-MC`)

---

## ◈ Tổng Quan Thiên Địa

**Hư Võng Tiên Đạo** là tựa game web kết hợp yếu tố tu luyện, khám phá địa mạch, ứng phó dị biến khu vực và các minigame tương tác trực tiếp trên trình duyệt — được xây dựng và tinh chỉnh liên tục ngay trên môi trường di động.

---

## ❖ Nhật Ký Cập Nhật

### `v1.2.1` — Ổn Định & Tinh Chỉnh
- **Xử lý xung đột:** Làm sạch triệt để các dấu xung đột gộp (`merge conflict`) sau khi đồng bộ nhánh `main`, giữ code vận hành mượt mà.
- **Đồng bộ môi trường:** Cấu hình chuẩn Git (`user.name`, `user.email`) và chuẩn hóa đường dẫn thư mục làm việc trên VSCodroid.
- **Giao diện bản đồ:** Nâng chiều cao khung **Bản Đồ Khu Vực** lên `360px` kèm thanh cuộn dọc, giúp xem và chọn khu vực gọn gàng hơn.

### `v1.2` — Mở Rộng Địa Mạch & Dị Biến
- **13 Khu Vực & Địa Mạch:** Mở rộng bản đồ lên 13 khu vực, mỗi nơi mang đặc trưng địa mạch riêng.
- **Dị Biến Khu Vực:** Kích hoạt biến cố ngay tại khu vực đang đứng; tự động cân bằng hoặc gỡ bỏ khi chuyển khu hoặc xử lý xong.
- **Minigame & Dấu Ấn Khu Vực:**
  - *Thăm Dò Địa Mạch:* Mở trước thông tin địa mạch khu vực.
  - *Trấn Áp Dị Biến:* Kích hoạt minigame xử lý dị biến trực tiếp.
  - *Dấu Ấn Khu Vực:* Ghi nhận thành tích chinh phục/khám phá từng vùng.
- **Cải tiến UI & Logic:** Chỉ hiển thị thẻ debuff khi đạt ngưỡng (`>= 20`), thu gọn khung bản đồ và vá lỗi tính sát thương bất thường.

### `v1.0` — Khởi Nguyên
- Đặt nền móng đầu tiên cho **Hư Võng Tiên Đạo**.

---

## ⚙ Ghi Chú Vận Hành
- Nếu chạy trên thiết bị Android với VSCodroid, nên đóng bớt các tiến trình nền/terminal dư thừa khi cảnh báo **phantom processes** xuất hiện để tránh hệ thống can thiệp ngang lúc đang sửa code[span_4](start_span)[span_4](end_span).
