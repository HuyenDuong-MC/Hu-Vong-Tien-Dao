# Hu-Vong-Tien-Dao
# ✦ HƯ VÕNG TIÊN ĐẠO ✦

> *"Một dự án web game do công ty trách nhiệm hữu hạn một mình tự biên tự diễn, tự code tự gánh."*

**Phiên bản hiện tại:** `v1.4.0` | **Trạng thái:** Đang phát triển & hoàn thiện

**Tác giả:** `HuyenDuong` (`HuyenDuong-MC`)

---

## ◈ Tổng Quan Thiên Địa

**Hư Võng Tiên Đạo** là tựa game web kết hợp yếu tố tu luyện, khám phá địa mạch, ứng phó dị biến khu vực và các minigame tương tác trực tiếp trên trình duyệt — được xây dựng và tinh chỉnh liên tục ngay trên môi trường di động.

---

## ❖ Nhật Ký Cập Nhật

## v1.4.0 - Mở Rộng Bản Đồ, Quái/Boss & Hệ 11 Độ Hiếm
- Bản đồ, Quái & Boss mới: Mở thêm khu vực mới cùng nhóm quái mới và Boss trấn ải riêng biệt, nối liền mạch tiến trình vượt ải và reset sạch khi làm lại từ đầu.
- Vũ khí & Vật phẩm mới: Bổ sung thêm vũ khí và vật phẩm rơi từ map/quái/boss mới, gắn đầy đủ tag nguồn gốc đồng nhất từ map, quái, boss đến trang bị.
- Hệ 11 bậc độ hiếm & 3 cụm màu: Chuẩn hóa độ hiếm Phàm → Hạ → Trung → Thượng → Linh → Địa → Thiên → Tiên → Thánh → Thần → Siêu Thoát, phân 3 cụm màu trực quan (Phàm–Thượng, Linh–Thiên, Tiên–Siêu Thoát), giữ nguyên mác độ hiếm + tag nguồn gốc ngay cả khi đang đeo, và thêm ghi chú rõ ràng khi chạm mốc Siêu Thoát.
- Cân bằng & Cơ chế: Giữ vững hệ 81 bậc, trần thuộc tính 550, thưởng đột phá +1 / +3, May Mắn tối đa +25%, kèm cơ chế/minigame mở rộng cho nhịp chiến đấu và săn đồ.

## HƯ VÕNG TIÊN ĐẠO — BIG UPDATE v1.2.3

Bản v1.2.3 mang tới nâng cấp toàn diện hơn cho trải nghiệm ở tab Hồ Sơ cùng quái/boss và vật phẩm mới, giúp thao tác gọn tay và giữ nhịp đi ải căng thẳng, cuốn hút hơn.

1. Bố cục Hồ Sơ 2 cột (2-column layout)
* Chỉ Số Thuộc Tính: Chuyển từ danh sách dài một cột sang lưới 2 cột cân đối (Khí Huyết, Căn Cốt, Linh Lực, Trí Tuệ, Sức Mạnh, Minh Tâm, Tốc Độ, May Mắn), dễ bao quát toàn bộ nền tảng nhân vật trên màn hình dọc mà không cần cuộn nhiều.
* Trang Bị Đang Dùng: Dàn ngang 2 cột rõ ràng cho hai ô Vũ Khí và Pháp Bảo, giữ kích thước và khoảng cách đồng đều.

2. Nhận diện nhanh, hiển thị chỉ số & tháo đồ tức thì
* Huy hiệu loại & phẩm chất: Gắn badge phân biệt nhanh loại trang bị (Vũ Khí / Pháp Bảo) kèm phẩm chất ngay trên góc thẻ để liếc mắt là nhận ra khi cầm nhiều đồ.
* Badge chỉ số cộng thêm: Bóc tách và hiển thị rõ chỉ số cộng thêm của món đang dùng ngay trên thẻ để tiện cân nhắc giữ đồ hay đổi món.
* Nút Tháo nhanh: Thêm nút Tháo trực tiếp trên trang bị đang mang, xử lý cập nhật trạng thái/nhật ký và vẽ lại giao diện ngay lập tức.

3. Quái / Boss & Vật Phẩm mới
* Quái / Boss mới: Bổ sung thêm mục tiêu đối đầu mới  với kiểu tấn công và nhịp áp lực riêng, tăng thử thách khi khám phá và chiến đấu.
* Vật phẩm mới: Thêm vật phẩm mới  hỗ trợ xoay tua tình huống, trụ vững hoặc bứt phá trước các biến cố.

4. Ổn định luồng chạy & đồng bộ bản chính
* Sắp xếp lại thứ tự nạp script/CSS trong index.html, móc nối sau vòng render() và gộp hoàn chỉnh từ bản test sang bản chính trước khi đẩy lên GitHub cho v1.2.3.

Lên v1.2.3 rồi — vào game trải nghiệm giao diện mới, thử đồ mới và chạm trán quái mới thôi!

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
- Khi đóng gói ZIP phát hành, loại trừ thư mục `.git/` và `node_modules/`.
