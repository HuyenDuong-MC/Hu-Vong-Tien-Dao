# Hu-Vong-Tien-Dao
# ✦ HƯ VÕNG TIÊN ĐẠO ✦

> *"Một dự án web game do công ty trách nhiệm hữu hạn một mình tự biên tự diễn, tự code tự gánh."*

**Phiên bản hiện tại:** `v1.2.2` | **Trạng thái:** Đang phát triển & hoàn thiện  
**Tác giả:** `HuyenDuong` (`HuyenDuong-MC`)

---

## ◈ Tổng Quan Thiên Địa

**Hư Võng Tiên Đạo** là tựa game web kết hợp yếu tố tu luyện, khám phá địa mạch, ứng phó dị biến khu vực và các minigame tương tác trực tiếp trên trình duyệt — được xây dựng và tinh chỉnh liên tục ngay trên môi trường di động.

---

## ❖ Nhật Ký Cập Nhật
## Update Log — v1.2.2

### 1. Giao Diện & Lượt Ải (`ui.js`)
* Hiển thị số Lượt ải (`#stageTurn`) hiện tại và trạng thái buff thăm dò địa mạch (`getActiveTurnBuffSummary`) trên thanh khu vực và bảng trạng thái ải.
* Giữ đồng bộ các tab Vượt Ải, Túi Đồ, Nhân Vật, banner tử vong (`renderDeathRestartBanner`) và trạng thái khóa nút khi đang có minigame hoặc hiệu ứng thôn phệ.

### 2. Cơ Chế Lượt Ải, Thăm Dò & Dị Biến (`map.js`, `engine.js`, `state.js`)
* Quản lý `stageTurn` theo từng lượt ải; buff từ minigame Thăm Dò Địa Mạch có hiệu lực trong lượt hiện tại và tự reset khi sang lượt ải mới.
* Hỗ trợ Dị Biến khu vực theo Quỷ Hóa / Dị Hóa, Dấu Ấn chinh phục khu vực (`zoneConquests`) và minigame trấn áp dị biến ngưỡng cao.

### 3. Ô Nhiễm, Chiến Đấu & Rơi Đồ (`eldritch.js`, `eldritch-rules.js`, `monsters.js`, `loot.js`)
* Đồng bộ ngưỡng Quỷ Hóa / Dị Hóa, hệ số sát thương nhận vào, tỷ lệ hồi phục và cơ chế phản phệ / thôn phệ.
* Rơi chiến lợi phẩm dựa trên bậc quái/boss, chỉ số May Mắn, đặc tính khu vực và buff lượt ải.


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

## ⚙ Ghi Chú 
- Đây vẫn là bản closer beta , chưa công khai rộng rãi nên vẫn còn nhiều "Lỗi" 
- Nếu phát hiện hãy báo cho admin ! 
