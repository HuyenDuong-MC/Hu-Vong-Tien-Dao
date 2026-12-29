# CHANGELOG — Hư Võng Tiên Đạo

## [v9.9.0 — Lô 9H + 9I + 9J: Bảo Mật Supabase, Vá Toàn Bộ P0/P1/P2 Client & Dọn Nền] (2026-12-29)

### 1. Lô 9H — Bảo mật Supabase (`supabase/supabase_security_hotfix_v981.sql`)
- Khóa triệt để lỗ hổng `SECURITY DEFINER` / `anon` execute: `REVOKE ALL FROM PUBLIC, anon, authenticated` cho `_econ_assert_trader`, `_econ_expire_stale`, `_econ_is_soulbound`, `_econ_remove_one_item`, `is_hvtd_admin` và đủ 5 hàm trigger `SECURITY DEFINER`; giới hạn 10 RPC nghiệp vụ chỉ cho `authenticated`.
- Gia cố `sync_player_save`: bỏ sàn `GREATEST(...)` trong tốc độ nhảy bậc, thêm ngưỡng kích thước 256 KB (`PAYLOAD_TOO_LARGE` không auto-ban), kiểm độ dài & định dạng chuỗi số (`<= 18` ký tự, chặn số thập phân thành `INVALID_PAYLOAD`), kiểm delta `combatPower` hợp lý, whitelist `branch` + `CHECK` constraint trên `leaderboard`, chặn ghi khi `is_banned`, dọn `fallen_leaderboard` khi auto-ban, xử lý `last_sync_at IS NULL` & `unique_violation`, sửa lọc cột `title_rules` (`is_manual_only`, `required_branch`/`req_branch`, `requires_dao_gui`/`req_daogui`).
- Tạo bảng chuẩn `public.item_catalog` (seed 293 vật phẩm từ nguồn game) giúp `market_list_item` & `trade_create_offer` tự xác thực giá trần/sàn & metadata phía server; thêm kiểm `is_banned` cho `mail_claim_all` & `market_cancel_listing`.
- Vá lỗi cột `42703` trong `mark_player_dead_leaderboard` & `sync_leaderboard_alive_guard`; lọc `is_banned` & `exclude_from_leaderboard` trong `get_fallen_leaderboard` / `get_leaderboard`; lọc `is_active` và ẩn metadata `is_secret` trong `get_public_titles`; tối ưu toàn bộ RLS policy dùng `(select auth.uid())` và ẩn `user_id` khỏi `anon`.
- Di chuyển `supabase_market_v26.sql` và `supabase_admin_exempt_v251.sql` vào `supabase/`.

### 2. Lô 9I — Vá 5 P0 + 10 P1 phía Client
- **P0:** Chặn dùng vật phẩm hiệu ứng vĩnh viễn (`xpGain`, `freeAttrPoints`, `organHeal`, `worldDecayReduce`, `resetAllocatedAttrs`, `summonWeather`) khi đang *Tỷ Thí Hư Ảnh*; giữ `save_epoch` an toàn trên RAM & save cũ trùng epoch (tuyệt đối không xóa `sb-*`); khôi phục Minh Tâm kháng Ô Nhiễm (`ELDRITCH_RULES_SYSTEM._attrWrapped === true`); nối `performLinhDiAction` qua `ORGAN_SYSTEM.addDamage()`; nâng `WILD_POIS_CAP` lên `169` (đủ trọn lưới `13×13`).
- **P1:** Sửa truy cập lexical `NGU_QUY_SYSTEM` (`pixel-map-engine.js`) & `WEATHER_SYSTEM` (`garden-system.js`); thêm cooldown 10 phút hồi Minh Tâm Tỷ Thí (`sparringSanityCooldownUntil`) & chặn tự tỷ thí; tách clone trong `buildSyncPayload()` sạch biến tạm không đột biến `gameState`; nối `linh-dien-engine.js` với `WORLD_DECAY.getDecay()`, `ECONOMY_HELPERS`, `syncTaintThresholds()`; đóng lỗ hổng F5 né `Oán Thi Miếu Hoang` bằng `pendingShrineAmbush`; dùng `getStateSafe()` trong `difficulty-system.js`; dọn 5 `videoUrl` `.mp4` thiếu gây 404 ở T6–T9; sửa dòng 309 `js/ngu-quy.js` dùng `computeBasicAttackPower(gameState)`; đồng bộ `?v=9.9.0`.

### 3. Lô 9J — Deploy Hygiene, Tài Nguyên, `hv-utils.js`, P2 & Tự Kiểm
- Thêm `.vercelignore` & cập nhật `.git/info/exclude`; xóa 13 ảnh PNG thừa không tham chiếu và chuyển `assets/maps/hanh-tran-bien-gioi/{ground,structures}.png` sang `.webp` (giảm ~3.51 MB dung lượng `assets/`).
- Tập trung `HV_UTILS.escHtml` vào `js/hv-utils.js`, gộp các bản copy rời rạc và xác nhận toàn bộ dữ liệu server trong `innerHTML` đều được escape.
- Áp dụng P2 #16–#20: dùng `ECONOMY_HELPERS` trong `performLinhDiAction`, thay toàn bộ glyph dễ lỗi Android (`⛩`, `🪷`, `🪨`, `🪦`, `🪞`, `🥷`, `🩸`) sang ký tự BMP (`◈`, `✦`, `❖`, `◆`), thêm `visibilitychange` & `destroy()` cho `weather.js`, giới hạn `featheredGroundCache <= 8` & giải phóng buffer canvas khi evict, chỉnh thứ tự clamp `dangGiaiShield` và hợp nhất `sanitizeLoadedState` cho cả local & cloud fallback.
- Bổ sung `tests/smoke.js` (0 npm deps), `scripts/bump-version.js`, cập nhật `README.md` & `CHANGELOG.md`.

---

## [v4.0 → v9.8 — Tổng Hợp Chuỗi Lô Nâng Cấp Bản Đồ 2D, Thủy Mặc & Vòng Ngoài]
- **v4.x – v7.x (Thủy Mặc v3, HUD 2D, Linh Điền & Động Phủ):** Thiết kế lại giao diện tông mực–giấy cũ (`theme-thuymac-v3.css`), bổ sung Linh Điền trồng linh thảo tự vận hành (`linh-dien-data/engine.js`), hoàn thiện Dị Hỏa, Luyện Đan & bố cục ngang 2–3 cột tối ưu di động.
- **v8.x (Suy Tàn Thế Giới, Võ Đài Chiến Đấu & Ngự Quỷ):** Tích hợp `world-decay.js`, nâng cấp Võ Đài chiến đấu 2D (`combat-stage.js`) và mở rộng hệ thống Độ Kiếp/Cutscene Hybrid T6–T9 (`thang-cap-hybrid-core.js`, `thang-cap-luyen-khi-high.js`).
- **v9.0 – v9.8 (Bản Đồ 2D Toàn Màn Hình, Vòng Ngoài `13×13` & 3 Bí Cảnh):** Ra mắt Safe Hub `Hành Trấn Biên Giới`, bản đồ thủ tục Vòng Ngoài `R = 6` (`outer-ring-gen.js`, `wild-chunk-data.js`), thời tiết cục bộ & Hắc Triều (`weather-engine.js`), 3 Bí Cảnh Đặc Biệt (`domain-map-data.js`), hệ thống Ẩn Thân / Trú Mưa Miếu Đổ / Dẫn Hồn Đăng (`pixel-map-engine.js`, `pixel-map-renderer.js`) và bộ HUD 2D không `backdrop-filter: blur`.

---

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
