# CHANGELOG — Hư Võng Tiên Đạo

## [v3.1.3 — Đại Cập Nhật Địa Ngục & Reset Save] (2026-12-22)

### 1. Hệ thống 160 Tâm Pháp, Thông Thạo 5 mốc & Cổng Đột Phá 2 lớp
- Ra mắt trọn bộ **160 Tâm Pháp Chủ Tu** (`role: "chu-tu"`, 10 bậc `Hạ → Thánh` × 4 nhánh cố định `Luyện Khí`, `Thể Tu`, `Quỷ Tu`, `Kiếm Tu` × 4 hướng build/bậc), giữ nguyên hệ thống Công Pháp Khống Hỏa / Phụ Trợ cũ.
- Bổ sung **5 mốc Thông Thạo** (`Sơ Nhập 40%` → `Tiểu Thành 65%` → `Đại Thành 85%` → `Viên Mãn 100%` → `Đăng Phong 110%`), tích lũy qua thực chiến (có suy giảm nếu farm lệch tầng), bế quan tính lười theo timestamp, hấp thụ bản trùng và ghép **3 Tàn Quyển cùng bậc** cam kết đúng nhánh.
- Thiết lập **Cổng Đột Phá 2 lớp tuần tự**: Lớp #1 yêu cầu Tâm Pháp đúng nhánh đạt bậc tương ứng và mốc Viên Mãn (≥ 80%), sau đó mới xét Lớp #2 (Tu Vi & Độ Kiếp).
- Thêm 2 cơ chế mở rộng: **Nhịp Đốn Ngộ** (`deltaTime` 3 giây phá bình cảnh cận Viên Mãn / hạ Boss) và **Kế Thừa 15%** thông thạo cùng nhánh (đúng 1 lần/bộ).
- Chuẩn hóa nguồn rơi (`MIND_DROP_RULES`: Quái Thường 0%, Tinh Anh 6%/22%, Boss Thường 25%/55%, Boss Ẩn 85%/100%, trọng số 55% đúng nhánh), túi Bí Kíp `mindMethodItems` (`[Học]` / `[Hấp thụ +Thông Thạo]` / `[Giữ lại bán Chợ]`) và Quầy Tâm Pháp Shop NPC khóa trần `Hạ → Địa` (slot 0 luôn có bộ Hạ đúng nhánh giá mềm; `Huyền → Thánh` không bán NPC).

### 2. Nguồn Drop Nguyên Liệu Lò, Source Hint & Vá hiển thị Trần Phẩm Lò
- Kiểm toán và nối nguồn drop data-driven (`FURNACE_MATERIAL_DROP_CONFIG`) cho toàn bộ **9 nguyên liệu Đúc Lò Cực Ác**:
  - Sơ cấp (`mat-nhan-can-thao`, `mat-dia-long-le`): Quái Thường 14–16% + Shop NPC.
  - Trung cấp (`mat-tran-ma-thuy`, `mat-cuc-am-hon`, `mat-thien-chi-tinh`, `mat-thien-loi-dich`): Tinh Anh 22–26% + Boss Thường 40%.
  - Hiếm / Lõi Lò cao cấp (`mat-hu-vong-hach`, `mat-me-vong-tinh`, `mat-an-ky-vuc-chu`): chỉ rơi Boss Thường 28–32% + Boss Ẩn 75–85%, không bán Shop NPC.
- Gắn trường `sourceHint` hiển thị trực tiếp dưới từng nguyên liệu trên UI Đúc Lò.
- Vá hiểu nhầm trùng tên cảnh giới `Bất Hủ` (T9 Thể Tu) với phẩm cấp Lò: thêm dòng **Trần Lò hiện tại: Phẩm [X] (Bậc [N])** ở đầu giao diện Lò (Bất Hủ T9 Thể Tu mở trần tối đa Phẩm `Tế Đạo` · Bậc 12), gắn `Phẩm · Bậc` + `Yêu cầu cảnh giới theo nhánh` + ổ khóa đỏ trên thẻ vượt trần và bắn toast giải thích rõ khi bấm trang bị.

### 3. Độ Khó Toàn Game (5 trụ cột, Adaptive Scaling, 3 cơ chế kỹ năng)
- Ra mắt 3 mức độ khó (`Thường`, `Địa Ngục` mặc định, `Vô Gian Địa Ngục`) tách riêng Data (`js/difficulty-config.js`) – Logic (`js/difficulty-system.js`) – UI (`js/difficulty-ui.js`).
- **Adaptive Soft-Scaling có trần** theo tầng (20% Quái Thường / 35% Tinh Anh / 50% Boss / 60% Boss Ẩn phần vượt chuẩn) kết hợp **5 Từ Tố** (`Phản Chấn`, `Hút Hồn`, `Thiêu Mạch`, `Phá Giáp`, `Cuồng Nộ`), **Uy Áp** (-35% ST gây / +45% ST nhận / 20% trượt), **Trọng Thương Ngũ Tạng** (3 phút -30% chỉ số + mất 12%/25% Tu Vi dư khi thua trận), **Bất Ổn Kinh Mạch** (≥70% giảm 35% tốc tu, 100% nổ Tẩu Hỏa Nhập Ma), **Đan Độc & Nhờn Dược** (≥70% giảm 60% hiệu lực, ≥100% Độc Phát), **Hao Mòn Lò** (từ bậc Địa+), **Chướng Khí Tầng T3+** và **Huyết Nguyệt** (5 phút mỗi 30 phút thực: quái +50% ATK, ×2 Tàn Quyển & Lõi Lò hiếm).
- Thêm **3 cơ chế kỹ năng `deltaTime`** (dọn sạch listener/RAF khi xong hoặc đổi tab): **Sát Chiêu Boss [Phá Chiêu]** (1.5–2.0s), **Nhịp Điều Hỏa** (Luyện Đan bậc Địa+), và **Đa Trọng Lôi Kiếp** (3–9 đạo lôi với 3 Thế Thủ: `Ngạnh Kháng`, `Hóa Khí`, `Nghịch Kiếp`).

### 4. Kiểm toán & Vá lỗi Đan Dược không có tác dụng
- Kiểm toán toàn bộ danh mục đan dược và vá triệt để các nhóm bị tiêu hao nhưng thiếu tác dụng thực tế hoặc mất buff khi tải lại:
  - Nhóm Trị Thương / Điều Tạng (`Tiểu/Đại Dưỡng Tạng Đan`, `Hộ Mạch Linh Đan`, `Thanh Hư Tịnh Tạng Đan`, 14 bậc `Hộ Mệnh Đan`): hóa giải `injuryUntil` + hồi `% HP` bổ trợ.
  - Nhóm Giải Độc / Thanh Tâm (`Thanh Tâm Hộ Linh Đan`, `Hộ Thần Trấn U Đan`, `Thiên Lộ Giải Độc Hoàn`, `Thanh Minh Đan Lộ`, `Tịnh Trần Ngọc Lộ`, `Tịnh Tâm Hương`, `Đạo Tâm Thanh Tủy Hoàn`, 14 bậc `Tịnh Hồn Đan`): xả `pillToxicity`, giảm `meridianInstability`, cấp buff kháng Chướng Khí và miễn tự tích Đan Độc.
  - Nhóm Đan Buff (`Cuồng Huyết Đan`, `Cửu Chuyển Hộ Đạo Đan`, `Huyền Cốt Hoàn Nguyên Đan`, `Kim Thân Hộ Mạch Cao`, `Nhục Thân Bát Nhã Đan`, `Tụ Linh Ngọc Dịch`, `Hồn Đăng Dẫn Đan`, 14 bậc `Tu Vi Đan`): lưu chuẩn vào `activePillBuffs` đọc trực tiếp trong vòng tính chỉ số chiến đấu / tu luyện / đột phá; `Phá Hư Lôi Sát Phù` vô hiệu hóa cả Từ Tố quái.
  - Luôn ghi log & hiện toast nêu rõ chính xác hiệu lực thực tế áp dụng (bao gồm cảnh báo Nhờn Dược khi bị giảm 60%).

### 5. Thông báo Reset Save toàn máy chủ (giữ nguyên tài khoản)
- Kích hoạt cờ đồng bộ phiên bản lưu trữ `SAVE_EPOCH = "v3.1.3-hell-wipe"` trên client để tự động dọn sạch dữ liệu save cục bộ cũ (chống "Save Ma" đồng bộ ngược sau khi wipe dữ liệu nhân vật máy chủ).
- **Giữ nguyên 100% tài khoản đăng nhập** (tuyệt đối không xóa khóa xác thực `sb-*` của Supabase Auth) để người chơi vào lại ngay ván mới của kỷ nguyên Địa Ngục.
