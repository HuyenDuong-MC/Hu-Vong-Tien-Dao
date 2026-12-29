# Hu-Vong-Tien-Dao
# ✦ HƯ VÕNG TIÊN ĐẠO ✦

> *"Một dự án web game do công ty trách nhiệm hữu hạn một mình tự biên tự diễn, tự code tự gánh."*

**Phiên bản hiện tại:** `v9.9.0` | **Trạng thái:** Đang phát triển & hoàn thiện

**Tác giả:** `HuyenDuong` (`HuyenDuong-MC`)

---

## ◈ Tổng Quan Thiên Địa

**Hư Võng Tiên Đạo** là web game tu tiên quái đàm thuần tĩnh (Vanilla HTML/CSS/JS, 0 bundler / 0 runtime npm deps) kết hợp bản đồ 2D Vòng Ngoài `13×13` (`R = 6`) + Safe Hub `Hành Trấn Biên Giới` + 3 Bí Cảnh Đặc Biệt, hệ thống 160 Tâm Pháp Chủ Tu 2 lớp, Đúc Lò & Luyện Đan, Linh Điền, Ngũ Tạng Hư Tổn, Ngự Quỷ và tầng Cloud/Chợ/BXH vận hành trên **Supabase** + **Vercel**.

---

## ❖ Kiến Trúc & Vận Hành (`v9.9.0`)

- **Ứng dụng người chơi (`index.html`):** Nạp `js/hv-utils.js` (helper chung `HV_UTILS.escHtml`) đầu tiên, tiếp nối bởi lớp dữ liệu (`data.js`, `items.js`, `outer-ring-*.js`, `wild-chunk-data.js`, `pixel-map-data.js`...), lõi mô phỏng (`state.js`, `engine.js`, `pixel-map-engine.js`, `pixel-map-renderer.js`, `attr-system.js`, `mind-methods-system.js`, `linh-dien-engine.js`, `difficulty-system.js`, `sparring.js`...) và tầng Cloud/Chợ (`cloud-service.js`, `cloud-ui.js`, `market-service.js`, `market-ui.js`). Các module cutscene (`thang-cap-*.js`, `quy-nhan-*.js`) nạp lazy qua `HV_FX_SCRIPTS`.
- **Bảng Quản Trị (`admin.html` + `js/admin-dashboard.js`):** Quản lý hồ sơ tu sĩ, danh hiệu, Giftcode, gửi thư đính kèm vật phẩm và xem trước cutscene thăng cấp (chỉ dành cho tài khoản đạt `is_hvtd_admin()` phía Supabase, toàn bộ thao tác đi qua RPC).
- **Cơ sở dữ liệu (`supabase/`):** Lưu trữ toàn bộ SQL migration & hotfix bảo mật (bao gồm `supabase/supabase_security_hotfix_v981.sql`, `supabase_market_v26.sql`, `supabase_admin_exempt_v251.sql`).
- **Chạy local & Smoke Test (0 npm deps):**
  ```bash
  # Phục vụ tĩnh local
  python3 -m http.server 4173
  # Kiểm cú pháp & logic lõi thuần Node
  node tests/smoke.js
  ```
- **Quy tắc chống cache `?v=`:** Mọi file `.js`/`.css` chỉnh sửa đều cần nâng đồng bộ query `?v=` trong `index.html`, `admin.html` và `HV_FX_SCRIPTS` (`js/state.js`). Dùng script sẵn có:
  ```bash
  node scripts/bump-version.js --version=9.9.0
  ```
- **Deploy Hygiene (`.vercelignore`):** Tự động loại trừ `supabase/`, `*.sql`, `tests/`, `scripts/`, `playwright-report/`, `test-results/`, `graphify-out/`, `.graphify/` khỏi gói deploy Vercel để giữ gọn production và không công khai mã nguồn migration SQL.

---

## ❖ Nhật Ký Cập Nhật (xem thêm `CHANGELOG.md` cho mốc v3.1.3 → v9.9.0)

## V1.9.2 — Hoàn thiện CSS tab Hồ Sơ, gọn cột trái & hỗ trợ toàn màn hình

- **Bổ sung đầy đủ CSS còn thiếu cho tab Hồ Sơ (`profile-2col-layout.css`, `js/profile-ui.js`):** Tạo style cho `.profile-hero-card`, `.profile-hero-top`, `.profile-hero-title`, `.profile-hero-sub`, `.profile-pill` (có trạng thái `.is-dead`), `.profile-meta-grid` (2 cột gọn cho Linh Căn & Tính Trạng), `.profile-foundation-card` / `.profile-foundation-line` (lưới ngang gọn nhãn trái / nội dung phải), cùng `.equip-slots-grid`, `.equip-slot-head`, `.equip-tag`, `.equip-name`, `.equip-empty-text`, `.equip-action-btn`, `.stat-bonus`, `.branch-resource-profile`.
- **Sửa gãy dòng đầu cột trái (`landscape-ui.css`):** Đặt `.hv-col-left .stats-top-row` xếp dọc gọn (nhãn `CHỈ SỐ NV` trên 1 hàng, chip tài nguyên nhánh như `Đạo Tâm Nhánh | 80 / 80` trải rộng 100% không còn gãy dòng `80 / 80`) và thu gọn padding hộp `Tu Vi`.
- **Hỗ trợ ẩn thanh địa chỉ Chrome (`index.html`, `manifest.json`, `landscape-ui.css`, `js/ui.js`):** Gắn `<link rel="manifest" href="manifest.json" />` (đồng bộ màu `#07090f`, icon `192×192` & `180×180`, `display: fullscreen`, `orientation: landscape`) và thêm nút toàn màn hình `⛶` (`#btn-fullscreen`) trên Top Bar (có thử khóa xoay ngang an toàn). Ẩn chữ trạng thái `Đang bật/Tắt` ở màn ngang thấp để Top Bar luôn gọn 1 hàng.

## V1.9.1 — Vá lỗi nghiêm trọng UI màn ngang & tối ưu hiển thị

- **Vá lỗi gốc `js/profile-2col-layout.js` (toàn bộ 5 tab hiện cùng lúc trong `.hv-center-scroll`):** `findAttrContainer()` trước đây quét toàn bộ DOM (`div, ul, section`) nên bắt nhầm `.hv-center-scroll` (vì nhiều tab con đều nhắc tới chữ *Khí Huyết*, *Minh Tâm*, *May Mắn*), ép `.nv-grid-2col` (`grid 2 cột !important`) lên khung chính và `.nv-attr-cell` (`display: flex !important`) lên cả `#profile-header-box` lẫn 5 tab — làm tất cả tab bung song song, bóp nát bản đồ/minigame/kho đồ thành cột hẹp dọc. Đã khóa `findAttrContainer()` chỉ tìm `#profile-stats-box .profile-stat-grid` / `#pane-profile .profile-stat-grid` / `#attr-list`, giới hạn `findOrCreateEquipGrid()` & `hideDuplicateLegacyUnequipButtons()` trong `#pane-profile`, và thay `MutationObserver` bằng hàm đồng bộ an toàn không còn race condition.
- **Vá chồng chữ ở bảng Thuộc Tính (`profile-2col-layout.css`, `js/profile-2col-layout.js`):** Tinh gọn padding/cỡ chữ `.nv-attr-cell` và `.profile-attr-row`, thêm `flex-shrink: 0` cho số chỉ số và nút `+` để không bao giờ đè lên nhãn tiếng Việt.
- **Tinh chỉnh `landscape-ui.css` & `js/ui.js`:**
  - Nâng ngưỡng bật 3 cột lên `(min-width: 780px), (orientation: landscape) and (min-width: 700px)`, giữ cột phải ẩn + tab Nhật Kí hiện khi dưới `700px` để không bị cắt cột trên màn ngang nhỏ.
  - Thêm `position: relative; z-index: 40` cho `.hv-topbar`, chuyển dropdown Hộp Bát Thanh sang `position: fixed` (nằm gọn dưới `#init-modal` `z-index: 50`, không tràn mép trái màn hẹp), ẩn `.music-track-label` dưới `860px`.
  - Chừa vùng `env(safe-area-inset-*)` trên màn có lỗ camera/tai thỏ, đặt `html { background: #040508 }`, thu dòng phụ `Tu Vi` xuống dưới tên để `0 / 300` không gãy dòng, giữ `Chiến đấu` trên 1 hàng trong bộ lọc Nhật Kí, và chuyển `.stage-action-grid` sang `repeat(auto-fit, minmax(84px, 1fr))`.
- **Vá tạm dừng nền thời tiết (`js/weather.js`):** Sửa `isOverlayBlocking()` kiểm tra đúng `#tcfx-stage.show` và `#quy-nhan-overlay` (bỏ `offsetParent` vốn luôn `null` với phần tử `fixed`).
- **Tối ưu minigame Hứng Lôi Dịch (`js/weather-minigame.js`):** Đổi con trỏ từ `style.left` sang `transform: translateX(...)` để mượt 60 FPS không gây tính lại layout.
- Sửa lỗi gõ tên `Life's a struggle .mp3` trong `assets/audio/README.md`.

## V1.8.22 — Giao Diện Màn Ngang 3 Cột, Phẩm Kim Đan UI, Quick-Use & Minigame Hứng Lôi Dịch

- **Giao diện màn ngang 3 cột (`landscape-ui.css`, `index.html`, `js/ui.js`):**
  - Tự thích ứng: điện thoại xoay ngang / tablet / PC mở bố cục 3 cột (`100dvh`) gồm thanh Top Bar mỏng (icon Quỷ Nhãn, Đạo Hiệu, Khu vực, Weather Badge, Hộp Bát Thanh + Âm thanh gọn), cột trái Sinh Mệnh & Ngũ Tạng Hư Tổn dạng 5 ô 1 hàng, cột giữa không gian chơi chính, và cột phải **Nhật Kí Trực Tiếp** có 4 nút lọc + phân màu tự động. Cầm dọc tự thu về 1 cột gọn kèm gợi ý xoay ngang ẩn được.
  - Màn Nhập Đạo (`#init-modal`) dàn 2 cột vừa khung ngang; cảnh thăng cấp (`js/thang-cap-fx.js`) giữ tỷ lệ `contain` trên màn ngang không cắt chữ và đồng bộ tắt tiếng với `audio-sync.js`.
- **Bảng Điều Kiện & Huy Hiệu Phẩm Kim Đan (`js/profile-ui.js`):** Hiển thị đầy đủ 4 phẩm Kim Đan (Quỷ Dị, Thiên Đạo, Địa Đạo, Nhân Đạo) với dấu đạt/chưa đạt từ `getKimDanRequirements`, gợi ý nguồn rơi từng vật phẩm, và huy hiệu phẩm Kim Đan đã thành.
- **Thanh 3 Ô Dùng Nhanh (`#quick-use-dock`):** Nằm ngay trên thanh hành động Vượt Ải, tự gợi ý vật phẩm tiêu hao trong kho và cho phép tùy chọn gán ô (`⚙`).
- **Minigame Hứng Lôi Dịch (`js/weather-minigame.js`):** Thanh nhịp ngang chạy mượt 60 FPS xuất hiện khi có thời tiết `⛈️ Lôi Vũ` (hồi chiêu 3 lượt). Chạm trúng vùng sáng để hấp thu Tu Vi và ngưng tụ trực tiếp `[Thiên Lôi Dịch]` ở Tầng 2–3; hụt nhịp mất 5% khí huyết (không gây tử vong).
- Sửa lỗi `item.canUse` khi mở Kho Đồ lúc đang giữ vật liệu Kim Đan.

## V1.8.21 — Hệ Thống Thời Tiết & Nguồn Rơi Thiên Lôi Dịch

- Thêm `js/weather.js` với 5 loại thời tiết (Âm Trầm, Lôi Vũ, Huyết Vụ, Sương Xám, Hư Không Tĩnh Mịch) theo trọng số riêng của 14 vùng bản đồ, lưu trong `gameState.weather`, kèm hiệu ứng nền Canvas 2D siêu nhẹ.
- Hợp lý hóa nguồn rơi `Thiên Lôi Dịch`: chỉ ngưng tụ/rơi khi đang có thời tiết `⛈️ Lôi Vũ` (22% Hạch Tâm Hư Vệ, 6% quái tầng 2–3), kèm cộng hưởng thời tiết cho các vật phẩm Kim Đan khác và công thức chế **Cầu Lôi Phù** (`crafting.js`).

## V1.8.20 — Nguồn vật phẩm Kim Đan

- Sáu vật phẩm thăng phẩm Kim Đan giờ có nguồn (bảng `KIM_DAN_MATERIAL_DROPS` trong `kim-dan-pham.js`, hàm `rollKimDanMaterials` gọi từ `rollLootFromFoe`).
  Chỉ rơi cho nhánh Luyện Khí khi CHƯA lên Kim Đan; mỗi món chỉ cần 1 nên đã có thì không rơi thêm; May Mắn cộng thêm tỉ lệ.
  - Nhân Căn Thảo: Cổ Mộc Dị Thức (Dị Thú • Rừng Cổ) 10%.
  - Địa Long Lệ 15%, Thiên Chi Tinh 10%, Thiên Lôi Dịch 10%: Hạch Tâm Hư Vệ (chỉ xuất hiện ở đại cảnh 3). Thiên Chi Tinh còn rơi 3% từ Huyết Tế Dị Tu.
  - Cực Âm Hồn: U Trạch Quỷ Ảnh 6%, Quỷ Khốc Âm Sát 5%.
  - Trấn Ma Thủy: chế tạo, tiêu hao 3 vật phẩm thường (công thức `tran-ma-thuy` trong `crafting.js`).
  - Chỉ dùng quái gặp được ở đại cảnh 1 đến 3. Các quái "thiên" thật (Thiên Khuyết Trấn Linh, Cổ Thiên Cấm Vệ) chỉ xuất hiện từ đại cảnh 5 nên không thể là nguồn trước khi lên Kim Đan.
- 6 vật phẩm Kim Đan được bảo vệ, không bị lấy làm nguyên liệu khi chế các món khác.

## V1.8.19 — Gemini v2 (cảnh giàu hơn)

- `js/thang-cap-scenes-gemini.js` thay bằng bản Gemini làm lại (12 cảnh, quầng sáng nhiều lớp, vòng quay, hạt bắn, đa giác,
  cột sáng Thiên Đạo kèm vòng xanh...). Chạy ~22 đến 26 ms/khung khi giả lập CPU chậm 6 lần, không lỗi.
- Lớp nền chung của lõi nay **mặc định TẮT** (cảnh đã đủ dày). Bật lại: `THANG_CAP_FX.setBase(true)`.

## V1.8.18 — Cảnh thăng cấp do Gemini làm (12 cảnh)

- `js/thang-cap-scenes-gemini.js`: 12 cảnh đăng ký qua `THANG_CAP_FX.registerScene` (Luyện Khí, Trúc Cơ, 6 phẩm Kim Đan,
  Đạo Quỷ, Quỷ Tu, Luyện Thể, Kiếm Tu). Cột sáng `fx.beam` chỉ còn ở Thiên Đạo (trước đó cảnh nào cũng có).
- Lõi: `window.THANG_CAP_FX` đã gắn để file ngoài tìm thấy; `fx.helpers.sprites/drawFigure` chấp nhận cả khóa cảnh
  (`thien-dao`, `default`, ...) lẫn khóa nhánh.
- **Lớp nền chung** (đàn vệt linh khí, vòng đôi, tia sáng) tự vẽ dưới cảnh ngoài để giữ diện mạo "bản trước".
  Tắt: `THANG_CAP_FX.setBase(false)` hoặc đặt `base: false` trong cảnh.
- Tên cảnh giới dài (hơn 11 ký tự) tự thu nhỏ chữ để không tràn.

## V1.8.17 — Khe cắm cảnh thăng cấp

- `THANG_CAP_FX.registerScene(key, { duration, flashAt, init(st), frame(fx, st, e, dt) })`: cho phép cảnh viết ngoài
  (ví dụ do Gemini làm) thay cảnh có sẵn; lõi vẫn lo màn hình, chữ, âm thanh, rung, tự hạ độ phân giải.
  Cảnh nào không đăng ký thì dùng cảnh có sẵn. `THANG_CAP_FX.hasScene(key)` để kiểm tra.
  Khóa cảnh: `luyen-khi`, `truc-co`, `dao-quy`, `quy-tu`, `luyen-the`, `kiem-tu`, `kim-dan:default|nhan-dao|dia-dao|thien-dao|quy-di|me-vong`.
  Tiện ích cho cảnh ngoài: `fx.helpers` (drawFigure, drawStreaks, sprites, hex, easing, seeded, themes, audio).

## V1.8.16 — Thăng phẩm Kim Đan

- **`js/kim-dan-pham.js` (mới):** khi đột phá Trúc Cơ ➜ Kim Đan (nhánh Luyện Khí), đủ điều kiện của một phẩm thì thăng phẩm
  đó và phải trải lôi kiếp (mất % khí huyết tối đa, ghi nhật ký từng kiếp, tiêu hao vật phẩm yêu cầu); không đủ = Kim Đan Chuẩn.
  - Nhân Đạo: Căn Cốt ≥ 50, May Mắn ≥ 45, linh căn Trung phẩm trở lên, có Nhân Căn Thảo. Không có lôi kiếp.
  - Địa Đạo: Căn Cốt trên 65, May Mắn ≥ 55, linh căn Thượng phẩm trở lên, có Địa Long Lệ. 3 lôi kiếp, mỗi kiếp -6%.
  - Thiên Đạo: Căn Cốt ≥ 70, May Mắn ≥ 60, linh căn Tiên phẩm trở lên, có Thiên Chi Tinh + Thiên Lôi Dịch.
    4 lôi kiếp -5% mỗi kiếp, rồi 1 long kiếp -10% đến -35% (ngẫu nhiên).
  - Quỷ Dị: Quỷ Hóa 45 đến 60, Quỷ Dị Linh Căn từ Thiên phẩm trở lên, có Cực Âm Hồn + Trấn Ma Thủy.
    6 kiếp lôi -2% mỗi kiếp, 2 sát lôi đầu -10% mỗi kiếp, sát lôi cuối -15%.
  - Mê Võng: tạm chưa có điều kiện. Ưu tiên khi đủ nhiều phẩm: Quỷ Dị > Thiên Đạo > Địa Đạo > Nhân Đạo.
  - % máu tính theo khí huyết tối đa; lôi kiếp không giết người (tối thiểu còn 1) — đổi ở `KIM_DAN_KIEP_CAN_KILL`.
- `items.js`: thêm 6 vật phẩm Kim Đan (Nhân Căn Thảo, Địa Long Lệ, Thiên Chi Tinh, Thiên Lôi Dịch, Cực Âm Hồn, Trấn Ma Thủy).
  Hiện chưa có nguồn rơi; thêm vào bảng rơi / chế tạo khi muốn người chơi nhặt được.
- `gameState.kimDanGrade` lưu phẩm đã thành. Hàm `getKimDanRequirements(state, phẩm)` trả danh sách điều kiện đạt/chưa đạt (dùng cho UI sau này).

## V1.8.15 — Cảnh thăng cấp lõi gọn (diện mạo mới)

- `js/thang-cap-fx.js` viết lại theo lõi gọn đã thử mượt trên điện thoại: chiếu dọc toàn màn hình, người ngồi thiền
  (`assets/nguoi-thien.webp`), hàng trăm vệt linh khí hội tụ về đan điền, vòng đôi + tia sáng khi bùng nổ, khối chữ
  "ĐỘT PHÁ THÀNH CÔNG / tên cảnh giới / Đại cảnh giới • Tầng N / cũ ➜ mới / Tiên đồ ...". Tự hạ độ phân giải nếu máy chậm.
  Đếm FPS để thử: `THANG_CAP_FX.debug(true)` trong console.
- **Chỉ chiếu LẦN ĐẦU mỗi đại cảnh** (Phàm Thai ➜ Luyện Khí, Luyện Khí ➜ Trúc Cơ, ...). Các đại cảnh đã chiếu lưu ở
  `gameState.thangCapSeen` (có trong save), lên tiểu cảnh không chiếu.
- Ánh xạ cảnh theo nhánh thật của game: Luyện Khí đại cảnh 2 = Luyện Khí, 3 = Trúc Cơ, từ 4 = Kim Đan; Luyện Khí đã
  hấp thu Dị Hóa = Đạo Quỷ; Luyện Thể / Quỷ Tu / Kiếm Tu dùng chủ đề riêng ở mọi đại cảnh.
- **Phẩm Kim Đan:** `resolveKimDanGrade(state, realm)` trong `engine.js` hiện luôn trả `"default"` (Kim Đan Chuẩn).
  Khi có điều kiện thăng phẩm, hàm này trả `nhan-dao | dia-dao | thien-dao | quy-di | me-vong`; không đủ thì giữ chuẩn.
  Alias `quy-di-huyet`, `quy-di-kiep` vẫn được hỗ trợ.

## V1.8.14 — Bỏ hoa sen ở cảnh Luyện Khí

- Cảnh thăng cấp Luyện Khí không còn hiệu ứng hoa sen lúc bùng nổ (để dành cho cảnh giới sau). Chỉ còn vòng sáng, tia và sóng.

## V1.8.13 — Cảnh thăng cấp Luyện Khí làm lại

- Nhánh **Luyện Khí**: người ngồi thiền hiện ra, đan điền sáng dần và đập nhanh dần, kinh mạch sáng lên, hạt linh khí
  có vệt hội tụ về đan điền, rồi bùng nổ; hiện "Cảnh giới cũ ➜ cảnh giới mới" và dòng **"Tiên đồ đã mở."**
  (từ đại cảnh 3 trở đi là "Tiên đồ lại mở thêm một bậc."). Cảnh dài ~6,4 giây (chạm sau ~2,2 giây để bỏ qua).
- `performBreakthrough()` truyền thêm `fromName` (cảnh giới cũ). Các nhánh khác giữ nguyên.

## V1.8.12 — Logo và favicon

- Logo mới (`assets/logo-hu-vong.webp`, chữ Hán 虛網仙道) hiện ở đầu màn khởi tạo đạo đồ.
- Favicon / icon trình duyệt là con mắt đỏ Quỷ Nhãn (`assets/favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png`), thêm `theme-color`.

## V1.8.11 — Cảnh thăng cấp (đại cảnh)

- **`js/thang-cap-fx.js` (mới):** đột phá thành công lên **đại cảnh giới mới** thì chiếu cảnh toàn màn hình ~4,4 giây
  (chạm sau 1,6 giây để bỏ qua). Lên tiểu cảnh không chiếu. Đại cảnh càng cao hiệu ứng càng mạnh.
- Không khí theo nhánh: Luyện Khí = linh khí vàng, hoa sen; **Luyện Khí đã hấp thu Dị Hóa (Đạo Quỷ)** = gân đỏ, tim đập,
  mắt dọc mở ra, chữ nhiễu; Quỷ Tu = hồn quỷ xanh tím, xích khóa; Luyện Thể = đồng nóng chảy, chấn động, đá vỡ;
  Kiếm Tu = kiếm quang hội tụ rồi chém chéo.
- Nối vào `performBreakthrough()` trong `engine.js` (chỉ khi đột phá thành công và `floor` tăng).

## V1.8.10 — Quỷ Nhãn toàn màn hình + cảnh Phục Tô + gỡ Admin

- **Đã xóa admin panel** (`admin.html`, `js/admin.js`, `js/live-admin-sync.js`). Các mục v1.8.7/v1.8.8 bên dưới về
  admin chỉ còn là lịch sử. Phần chống mất save (khóa `..._backup`, `..._corrupt` trong localStorage) vẫn giữ.
- **Cảnh đoán sai / đoán đúng:** chọn quy luật của Quỷ Nhãn thì chiếu cảnh toàn màn hình ~3 giây (chạm sau 1,5 giây để
  bỏ qua) rồi mới xử lý kết quả: sai = mắt phụ bung ra, vỡ; đúng = mắt khép lại.

- **`js/quy-nhan-overlay.js` (mới):** gặp Quỷ Nhãn thì hiệu ứng hiện **toàn màn hình** ~3 giây (chạm để bỏ qua),
  rồi mờ xuống làm nền ám khí (không chặn thao tác, chữ vẫn đọc được). Canvas nhỏ trong khung sự kiện không còn dùng.
- **Phục Tô chạm 100%:** chiếu cảnh sống lại toàn màn hình (6 mắt phụ, vỡ mạnh, không thao tác được; chạm để bỏ qua sau
  ~3 giây), xong mới hiện log tử vong. Chỉ áp dụng cho quỷ có `hasFx` (hiện là Quỷ Nhãn); quỷ khác chết ngay như cũ.
- Sửa: mức xâm thực của hiệu ứng không còn cộng dồn qua các lần chạy.

## V1.8.9 — Quỷ Nhãn: mắt phụ mở theo vết nứt (có QUY_NHAN_FX.tune để chỉnh thông số)

- **`js/quy-nhan-fx.js`:** mắt phụ không còn xoay quanh mắt chính. Chúng nằm cố định trên các vết nứt bất đối xứng
  tỏa như ngôi sao từ tâm; vết nứt lan ra, rỉ máu, rồi từng mắt hé ra theo thứ tự (mắt giữa mở trước).
- Mắt giữa chớp theo nhịp; tròng mắt (cả mắt giữa lẫn mắt phụ) nhìn ngó bất quy tắc nhưng chậm rãi.
- Mắt phụ có nhiều kiểu (mắt đồng tử dọc, mắt vân tròn, mắt hẹp, mắt lim dim); khói đỏ nhạt ở viền mắt.
- Mặc định (đã chỉnh qua bảng thử): gặp mặt = chưa có mắt phụ, đoán sai = 4 mắt phụ, Phục Tô = 6 mắt phụ (phase "revival"), đoán đúng = khép lại hết.
- `style.css`: khung canvas Quỷ Nhãn cao 300px (trước là 150px) để đủ chỗ cho mắt phụ.

## V1.8.8 — Đồng bộ Admin ↔ Game + chống mất save

- **`js/live-admin-sync.js`:** game tự nạp lại save ngay khi admin.html (tab khác, cùng trình duyệt)
  đổi dữ liệu — không cần reload, và tab game cũ không còn tự lưu đè lên chỉnh sửa của admin.
- **Backup chống mất save:** nếu save ván đã bắt đầu sắp bị ghi đè bằng ván trống, bản cũ được giữ
  ở khóa `tu_tien_hu_vong_save_v1_backup`. Nạp save lỗi thì giữ bản gốc ở `..._corrupt` thay vì
  âm thầm reset. Admin có nút "Khôi phục save backup".

## V1.8.7 — Admin Test Tool

- **File riêng `admin.html` + `js/admin.js`** — KHÔNG public, chỉ mở khi cần test. Đọc/ghi
  thẳng vào cùng `localStorage` với game thật (index.html), nên sửa gì ở đây rồi mở lại trang
  game thật là thấy ngay, không cần gõ lệnh console thủ công nữa.
- Chỉnh được: branchId, Ngã Rẽ Nguyên Anh, HP/Minh Tâm/Quỷ Hóa/Dị Hóa, Suy Tàn Thế Giới (lưu
  riêng, không mất khi Xóa Save), 5 tạng Ngũ Tạng Hư Tổn, Ngự Quỷ (giam ngay bỏ qua luật, chỉnh
  % Sống Lại từng con, thả quỷ), thêm/bớt vật phẩm trong Kho Đồ.
- **Xuất/Nạp file save .json** — tải save về máy, nạp lại từ file cũ. Dùng được để giữ 1 bản
  backup, hoặc chuyển save qua máy khác thủ công (không phải tài khoản thật, chỉ là file).
- **Xóa Save (Làm Lại)** — xóa đúng save ván chơi, KHÔNG đụng vào Suy Tàn Thế Giới (đúng cơ chế
  gốc: Suy Tàn tồn tại ngoài vòng đời nhân vật).
- admin.html chỉ nạp các file xử lý dữ liệu (data/state/engine...), không nạp ui.js hay các
  file âm thanh/giao diện — nên không ảnh hưởng gì tới game thật.

## V1.8.6 — Quỷ Nhãn: quỷ dị mới + hiệu ứng hình ảnh riêng

- **Quỷ Nhãn** (cấp C, chế ngự được): quy luật là dò theo CHUYỂN ĐỘNG chứ không phải ánh nhìn
  — đứng im tuyệt đối thì nó mù, cử động dù chỉ chút ít cũng bị phát hiện.
- **Hiệu ứng hình ảnh riêng:** 1 con mắt đỏ vẽ bằng canvas (mạch máu, tròng mắt, mí mắt, Quỷ
  Vực mờ ảo quanh nó) hiện ra ngay trong khung lựa chọn khi chạm trán Quỷ Nhãn — trích từ bản
  demo người chơi tự làm, bỏ hết phần bảng điều khiển/FPS, chỉ giữ phần vẽ.
  - *Còn thiếu:* hiệu ứng "vỡ ấn" khi chọn sai và "khép mắt" khi chọn đúng chưa chạy được —
    cần thêm cơ chế trễ hình (giữ màn hình lại vài trăm ms) mà khung game hiện chưa có, nên
    hiệu ứng chỉ chạy trong lúc đang chọn, dừng ngay khi đã chọn xong. Để dành đợt sau.
- Các quỷ dị khác không có hiệu ứng riêng (`hasFx` không khai báo) vẫn thuần văn bản như cũ,
  không ảnh hưởng hiệu năng.

## V1.8.5 — Ngự Quỷ: thật sự phải tìm quy luật (đúng nguyên tác)

- **Bỏ roll xác suất ngầm.** Trước đây gặp quỷ dị cấp C là vào combat rồi bấm 1 nút có 70%
  thành công ngầm — không đúng tinh thần "tìm quy luật" của nguyên tác.
- **Giờ:** chạm trán quỷ dị cấp C KHÔNG vào combat ngay. Hiện ra 1 mô tả MƠ HỒ (không nói
  thẳng quy luật) kèm 2-3 lựa chọn hành động, người chơi phải tự đoán.
  - **Chọn đúng:** tự động chế ngự thành công (nếu còn vật phẩm Hoàng Kim Quỷ Hạp và còn ô
    trống), không cần đánh. Thiếu vật phẩm/hết ô thì quỷ biến mất, không có gì xảy ra.
  - **Chọn sai:** bị phạt nặng (15% Khí Huyết hiện tại + 12 Minh Tâm), rồi rơi vào đánh tay đôi
    bình thường — không còn cơ hội giam trong lần chạm trán đó nữa.
  - Quy luật thật chỉ hiện ra SAU khi đã chọn (để giải thích kết quả). KHÔNG được ghi nhớ cho
    lần sau — mỗi lần chạm trán cùng loại quỷ dị vẫn phải tự đoán lại từ đầu, giữ đúng cảm giác
    bất an của quái đàm.
- Quỷ dị không chế ngự được (B/A/S) không đổi: vẫn 50% né / 50% buộc chạm trán như cũ.

## V1.8.4 — Sửa lại đúng ý nghĩa Ngũ Tạng Hư Tổn

- **Ngũ Tạng Hư Tổn là cơ chế CHUNG cho mọi nhánh** (tăng độ khó chung), không phải thứ gắn
  riêng cho Đại Thiên Lục — panel hiện cho mọi nhánh, không ẩn theo trang bị nữa.
- **Đại Thiên Lục dùng Ngũ Tạng Hư Tổn làm điều kiện MỞ KHÓA cuối cùng** (không phải bị chặn
  khi quá cao như bản trước): Trí Nhuận Ngũ Hành cần trung bình 5 tạng đã hao tổn ≥50% mới
  dùng được; Thương Khương Đăng Giai cần ≥80%. Dùng xong vẫn tốn thêm hư tổn như cũ (Trí Nhuận:
  Tâm+Thận; Đăng Giải: Can+Phế). Hiến Tế (tier cơ bản) không bị ràng buộc ngưỡng này.
  - *Còn thiếu:* nguồn gây hư tổn CHUNG cho mọi nhánh (hiện vẫn chỉ tăng qua Đại Thiên Lục,
    nên nhánh không phải Đạo Quỷ chưa có gì làm panel này nhúc nhích).
- **Đại Thiên Lục xác nhận lại:** chỉ nhánh Luyện Khí + đã chọn "hấp thu Dị Hóa" ở Ngã Rẽ
  Nguyên Anh mới trang bị được (branchOnly + requiresNguyenAnhAbsorb, có từ trước, không đổi).

## V1.8.3 — Ngự Quỷ (nhánh Quỷ Tu)

- **Cơ chế (tham khảo Thần Bí Phục Tô / Khủng Bố Sống Lại):** tìm quy luật của quỷ dị để chế
  ngự — chỉ quỷ dị cấp C mới chế ngự được, cấp B/A/S không bao giờ giam được. Gặp loại không
  chế ngự được khi đi ải: 50% né qua, 50% buộc chạm trán.
- **Giam & SM:** chế ngự bằng nút Thi Triển Quy Luật (tốn Hoàng Kim Quỷ Hạp + 5% Khí Huyết,
  70% thành công). Tối đa 5 ô Ngự Quỷ, mỗi quỷ giam có 1 chiêu SM chủ động riêng trong combat
  (tốn Khí Huyết + Quỷ Hóa mỗi lần dùng).
- **Tử Cơ:** mỗi quỷ giam có thanh Sống Lại 0-100%, CHỈ TĂNG không giảm. Giam càng nhiều quỷ
  thì Sống Lại mỗi con tăng càng chậm khi dùng SM (cân bằng lẫn nhau); chạm 100% thì chết thẳng,
  không có đường lui.
- **Hiển thị:** Hồ Sơ có panel riêng, mỗi quỷ giam hiện thành thẻ: tên, huy hiệu cấp (C/B/A/S),
  quy luật, mô tả SM, thanh Sống Lại — cảnh báo khi ≥80%.
- **Độc quyền Quỷ Tu:** toàn bộ cơ chế trên chỉ kích hoạt khi branchId là Quỷ Tu, không có
  đường nào để nhánh khác chạm được vào Ngự Quỷ.
  - *Còn thiếu:* quái riêng/bản đồ riêng cho Quỷ Tu, SM đa dạng hơn cho từng loại quỷ.

## V1.8.2 — Hư Tổn Nội Tạng

- 5 tạng Tâm/Can/Tỳ/Phế/Thận (0-100%, không tự hồi, reset khi chết/Làm Lại). Dùng Đại Thiên Lục
  (Hiến Tế, Trí Nhuận Ngũ Hành, Thương Khương Đăng Giải) làm hao tổn tạng tương ứng; tạng nào
  ≥90% thì chặn chiêu đó lại, ≥100% ("Suy Kiệt") thì toàn thân giảm sát thương ra/tăng sát
  thương nhận. Hồi bằng Tiểu/Đại Dưỡng Tạng Đan.
- Mục đích: là điều kiện/cái giá phải trả khi vận dụng Đại Thiên Lục, không phải tính năng rời.

## V1.8.1 — Suy Tàn Thế Giới

- Thanh Suy Tàn Thế Giới 0-100%, lưu RIÊNG khỏi save ván chơi (không mất khi chết/Làm Lại),
  tăng 5% mỗi lần chết.
- Ô Nhiễm Thế Giới: quái mạnh dần theo Suy Tàn (+30% HP/công ở 100%), từ 20% trở lên mỗi lượt
  đi ải có thể bị thấm thêm Quỷ Hóa/Dị Hóa.
- Hắc Triều: biến cố định kỳ (quái +15-20% chỉ số, Minh Tâm bị bào mòn, ô nhiễm dễ bám hơn).
- **Bảo toàn khung lõi:** Giữ nguyên 2 ô trang bị (Vũ Khí / Pháp Bảo), trần chỉ số 550, May Mắn
  [0, 550] (+25% tối đa), 11 bậc độ hiếm (3 cụm màu), khóa branchOnly, lưu/tải/reset, không cộng
  dồn ghostTaint / mutTaint và giữ nguyên 5 file nhạc trong assets/audio/ (gồm "Hộp Bát Âm .mp3").

## Kế hoạch V1.8 — Đợt 4-5 *(CHƯA triển khai trong code)*

- **Đợt 4:** Hoàn thiện nhánh Thể Tu và Kiếm Tu, chế tạo pháp bảo/trang bị, rework hệ thống kho
  đồ, Chợ.
- **Đợt 5 — UI/UX:** hình ảnh trang bị/pháp bảo, hình ảnh chiến đấu, hình ảnh map, hình ảnh
  quái, hiệu ứng chiêu thức.
- Lây nhiễm vùng đất / bào mòn linh khí theo từng khu vực riêng biệt (hiện Ô Nhiễm Thế Giới
  mới chỉ tác động toàn cục, chưa chia theo vùng), Bảng Cheat Admin quét toàn bộ item và điều
  khiển nhanh cảnh giới/chỉ số/tài nguyên để test — cả hai ý này từng ghi trong bản v1.7 cũ
  nhưng chưa có trong code.

## V1.6 — Thiên Đạo Ô Nhiễm: Quỷ Dị Đại Kiếp

- **Cốt truyện & Đại kiếp:** Xác lập Phúc Sinh Thiên là nguồn gốc ô nhiễm sinh ra Quỷ Hóa và Dị Hóa trên hệ 81 bậc, đẩy các nhánh vào trạng thái giằng co và đánh đổi khắc nghiệt.
- **Nhánh tu luyện & Ngã rẽ Nguyên Anh:**
  * Quỷ Tu (`quy-tu`): Lối Ngự Quỷ Giả dùng chung thanh màu tím, gắn với Quỷ Hóa, tâm cảnh và rủi ro phản phệ.
  * Luyện Thể (`luyen-the`): Rèn nhục thân & gánh ô nhiễm gốc Phúc Sinh Thiên qua thanh màu tím, cân bằng sức chịu đựng và dị biến.
  * Luyện Khí (`luyen-khi`): Thêm ngã rẽ tại Nguyên Anh — chọn "Tu tiếp" hoặc "Thử hấp thu SM của Dị Hóa" (thành công mở đường Đạo Quỷ; thất bại reset/làm lại).
  * Giữ nguyên trạng thái khóa của Cổ Tu (Cổ Sư) chờ collab Cổ Giới Online.
- **Vật phẩm Đạo Quỷ (3 món đầu):**
  * Đại Thiên Lục: Nhặt tại tế đàn huyết nhục (tầng 7+, Dị Hóa > 50); hỗ trợ hiến tế máu, Trí Nhuận Ngũ Hành (HP < 50%) và Thương Khương Đăng Giai (HP < 30%, Dị Hóa > 50, tốn 50 Minh Tâm, kéo dài 2 phút thời gian thực, khóa rút lui, tích lũy 10 lần miễn đại giá mỗi 30 phút).
  * Mặt Nạ Đồng Tiền: Săn Phù Tang Quỷ (tầng 6–7) lấy 2 mảnh tàn khuyết ghép thành bản hoàn chỉnh; cộng chỉ số/Minh Tâm, hồi Minh Tâm mỗi 15s và khấu trừ Dị Hóa theo lượt.
  * Tâm Tố Xương Sống Kiếm: Mở khi Đại Thiên Lục đạt Đăng Giai lần 5 và máu < 75%; đánh đổi máu/Minh Tâm tối đa (bù lại bằng cộng điểm chỉ số) để lấy hồi máu theo ngưỡng < 50% HP, làm choáng 25% và dị biến 40%.
- **Bảo toàn khung lõi:** Giữ nguyên 2 ô trang bị (Vũ Khí / Pháp Bảo), 81 bậc, thưởng +1 / +3, trần 550, 11 bậc độ hiếm (3 cụm màu), khóa branchOnly, lưu/tải/reset, không cộng dồn ghostTaint / mutTaint và giữ nguyên 5 file âm thanh trong assets/audio/ (kể cả "Hộp Bát Âm .mp3").

## v1.5 - Đại Tu Tam Pháp
- Minh Hồn / Ngự Quỷ: Quỷ Tu tích Minh Hồn khi Đánh Thường và hạ địch; Ngự Quỷ tiêu hao toàn bộ để tăng sát thương, đổi lại tăng Quỷ Hóa và hao Minh Tâm. Quỷ Hóa càng cao, sức mạnh càng lớn nhưng phản phệ vẫn theo nguyên ngưỡng.
- Huyết Khí / Kim Thân: Luyện Thể tích Huyết Khí khi Đánh Thường và chịu đòn; Kim Thân tiêu hao toàn bộ để công kích, đồng thời tạo Kim Thân Kháng Tà trong 2 lượt, giảm sát thương nhận vào và giảm một nửa ô nhiễm nhận được. Tịnh Tâm chỉ tẩy được 70% Quỷ Hóa / Dị Hóa.
- Ngã Rẽ Nguyên Anh: Luyện Khí vừa vào Nguyên Anh Hạ được chọn một lần duy nhất giữa Tu tiếp hoặc thử hấp thu SM của Dị Hóa. Dị Hóa dưới 45: 0%; từ 45 đến 60: tăng tuyến tính 20% → 50%; từ 60 đến 75: tăng tuyến tính 50% → 90%; từ 75 trở lên tối đa 90%. Thành công thì mở dùng Đạo Quỷ / Dị Hóa vật phẩm và thần thông; thất bại dẫn tới tử vong và luồng Làm Lại Từ Đầu.
- Hộp thoại ngay trong Hồ Sơ: Ngã Rẽ Nguyên Anh hiện thẳng trong thẻ Chỉ Số NV, ngay dưới thanh Tu Vi, kèm Dị Hóa hiện tại, tỉ lệ thành công và cảnh báo hậu quả, gọn vừa màn hình điện thoại. Đang ở tab khác thì game đưa về Hồ Sơ để không bỏ lỡ. Lựa chọn được lưu qua tải lại, save cũ đã qua Nguyên Anh tự coi như đã Tu tiếp.
- Trang bị độc quyền: Mỗi nhánh Quỷ Tu và Luyện Thể có 5 vũ khí cùng 10 Pháp Bảo riêng, gắn đúng nhánh, nguồn Phúc Sinh Thiên và được phân vào các bậc loot tương ứng.
- Âm thanh đồng bộ: Gạt công tắc Âm thanh là tắt hoặc bật cả tiếng hiệu ứng lẫn nhạc Hộp Bát Thanh trong một lần chạm. Nút Tắt tiếng / Bật tiếng của trình phát nhạc và công tắc luôn đồng bộ hai chiều, lưu lại sau khi tải lại trang. Bật tiếng chỉ mở âm, nhạc vẫn bắt đầu bằng nút Phát; người chơi cũ giữ nguyên thiết lập âm thanh đã có.
- Giữ vững nền tảng: Hệ 81 bậc, thưởng đột phá +1 / +3, trần thuộc tính 550, May Mắn trong [0, 550] và thưởng rơi đồ tối đa +25%, 11 bậc độ hiếm với 3 cụm màu, hai ô trang bị, Kiếm Tu cùng Chân Khí / Kiếm Khí, ngưỡng Quỷ Hóa / Dị Hóa, Thăng Cấp Địa Mạch, nhạc nền và luồng lưu / tải / làm lại từ đầu vẫn được giữ; save cũ tiếp tục tải được, Cổ Tu / Cổ Sư vẫn là chỗ giữ cho cộng tác tương lai.

## v1.4.5 - Class Update: Kiếm Tu Giáng Thế
- Nhánh Chủ Tu mới: Kiếm Tu: Nhánh thứ tư dành cho người chơi thích sát thương cao và tốc độ vượt trội, đổi lại Khí Huyết mỏng và thủ yếu. Chọn hoặc đổi nhánh ngay ở màn Nhập Đạo, chỉ số được tính lại sạch từ gốc, điểm đã cộng và trang bị.
- Danh hiệu theo cảnh giới: Giữ nguyên hệ 81 bậc. Kiếm Tu đi qua Nhất Chuyển → Nhị Chuyển → Tam Chuyển → Tứ Chuyển → Ngũ Chuyển → Lục Chuyển → Kiếm Tiên → Kiếm Thánh → Kiếm Đế. Hồ sơ và thanh trạng thái chỉ hiện danh hiệu gọn (ví dụ "Kiếm Tiên • Thượng"), không làm tràn khung chữ trên mobile.
- Kiếm Khí & Xuất Kiếm: Mỗi lần Đánh Thường tích thêm Kiếm Khí. Với Kiếm Tu, Phá Tà trở thành Xuất Kiếm: xả toàn bộ Kiếm Khí để tăng sát thương. Kiếm Khí reset sau mỗi trận (khi hạ mục tiêu), và cũng mất khi tử vong, làm lại, rút lui thành công hoặc đổi khu. Không thêm nút chiến đấu mới.
- Giá của Xuất Kiếm: Từ Nhất đến Tứ Chuyển, mỗi lần xả tốn 2 Khí Huyết. Từ Ngũ Chuyển trở lên, Xuất Kiếm không còn tốn máu.
- Kiếm Ý có tác dụng: Điểm Kiếm Ý (thanh tím cạnh tên nhánh) giờ ảnh hưởng thật cho Kiếm Tu. Kiếm Ý càng đầy, Xuất Kiếm càng mạnh (tối đa +15% sát thương) và Khí Huyết tối đa tăng nhẹ (tối đa +1%). Mỗi lần Xuất Kiếm hao 10 Kiếm Ý; hồi lại bằng Dưỡng Khí (+5), Tĩnh Tâm (+8) hoặc khi đột phá thành công.
- Nội tại Kiếm Tâm: Kiếm Tu chịu mức tăng Quỷ Hóa / Dị Hóa thấp hơn (x0,8), nhưng càng lên cao quái càng mạnh nên vẫn cần canh hai thanh ô nhiễm.
- 5 Kiếm Chuyên Thuộc: Thanh Phong Linh Kiếm, Hàn Sương Phá Vân Kiếm, Liệt Diễm Trọng Kiếm, Vọng Nguyệt Đoạn Hồn Kiếm, Thiên Đạo Vô Song Kiếm. Chỉ Kiếm Tu mới nhặt và dùng được, trải từ bậc Phàm tới Siêu Thoát.
- 10 Giáp & Phụ Kiện: Từ Thanh Phong Kiếm Y tới Kiếm Đế Chí Tôn Ấn, nằm trong ô Pháp Bảo, rơi ở các bậc độ hiếm từ Phàm tới Thần để Kiếm Tu có đồ phù hợp ở từng giai đoạn. Giáp tăng Khí Huyết/Căn Cốt, phụ kiện tăng Tốc Độ/Trí Tuệ/Minh Tâm/May Mắn. Giữ đủ nhãn nguồn, tag vai trò, badge đang trang bị và ghi chú Siêu Thoát.
- Sửa lỗi cộng dồn ô nhiễm: Quay tính trạng gây Quỷ Hóa/Dị Hóa rồi đổi nhánh nhiều lần không còn làm ô nhiễm tăng chồng.
- Sửa chảy máu Dị Hóa: Khi Dị Hóa từ 45 trở lên, Khí Huyết không còn tự giảm theo thời gian thực lúc đứng yên.
- Sửa buff rơi đồ: Buff "+22% / +25% rơi đồ" từ minigame Thăm Dò Địa Mạch nay thật sự tăng tỉ lệ rơi trang bị.
- An toàn tên nhân vật: Tên Đạo Hiệu được xử lý an toàn khi hiển thị trên hồ sơ.
- Giữ vững nền tảng: Hệ 81 bậc, thưởng đột phá +1 / +3, trần thuộc tính 550, May Mắn cộng rơi đồ tối đa +25%, hệ 11 bậc độ hiếm với 3 cụm màu, Quỷ Hóa / Dị Hóa, Thăng Cấp Địa Mạch, nhạc nền và luồng lưu / tải / làm lại từ đầu đều giữ nguyên, save cũ vẫn tải được.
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
