# v1.8 Đợt 3 (lõi) — Ngự Quỷ (nhánh Quỷ Tu)

Gồm cả Đợt 1 + 2 + 3. Nếu đã áp Đợt 1/2 rồi thì chỉ cần các dòng MỚI:

- js/ngu-quy.js        (MỚI — toàn bộ cơ chế)
- js/state.js          (+ nguQuy: null, + sanitize khi load)
- js/engine.js         (hook maybeTriggerEncounter vào exploreStage, trước tế đàn Đại Thiên Lục)
- js/items.js          (+ Hoàng Kim Quỷ Hạp — vật chứa để giam quỷ)
- js/loot.js           (+ hoang-kim-quy-hap vào commonPool)
- js/ui.js             (+ render panel, + 2 loại nút chủ động trong combat)
- index.html           (+ script ngu-quy.js, + khối "Ngự Quỷ")
- style.css            (+ CSS cuối file)

## Cơ chế (tham khảo Thần Bí Phục Tô / Khủng Bố Sống Lại)
- Chỉ nhánh Quỷ Tu mới gặp quỷ dị (22% mỗi lượt vào ải thay vì gặp quái thường/biến cố).
- Quỷ dị cấp C mới chế ngự được; B/A/S không bao giờ giam được.
  - Gặp loại không chế ngự được: 50% né qua được, 50% buộc chạm trán.
- Chế ngự: nút "Thi Triển Quy Luật" trong combat, tốn 1 Hoàng Kim Quỷ Hạp + 5% Khí Huyết hiện
  tại, 70% thành công (thất bại vẫn mất vật phẩm + HP).
- Tối đa 5 ô Ngự Quỷ. Mỗi quỷ giam có 1 nút SM riêng trong combat (chủ động), gây sát thương
  theo smDmgMult của nó, tốn 4% Khí Huyết hiện tại + 6 Quỷ Hóa mỗi lần dùng.
- Thanh Sống Lại (Phục Tô) của mỗi quỷ 0-100%, CHỈ TĂNG. Tử Cơ: giam càng nhiều quỷ thì mỗi
  lần dùng SM, Sống Lại tăng càng chậm (chia đều, tối thiểu +3%/lần). Giam 1 quỷ mà spam SM là
  tự sát nhanh — đúng tinh thần nguyên tác.
- Quỷ nào Sống Lại chạm 100% → người chơi chết thẳng (không cứu được).
- nguQuy reset mỗi khi chết/Làm Lại (thân xác mới, không giữ qua các đời như Suy Tàn Thế Giới).

## Nội dung khởi điểm (QUY_DI_POOL trong js/ngu-quy.js, dễ thêm quỷ dị mới)
- Bóng Treo Cổ Nhân (C, chế ngự được)
- Gương Mặt Không Miệng (C, chế ngự được)
- Quỷ Sai Đợi Đèn (B, KHÔNG chế ngự được)
- Hắc Giáp Tuần Dạ (A, KHÔNG chế ngự được)

## Còn thiếu (để đợt sau)
- Quái riêng/map riêng cho Quỷ Tu (hiện quỷ dị chỉ xuất hiện như 1 kiểu chạm trán đặc biệt,
  chưa có bản đồ/khu vực độc lập).
- SM linh dị: hiện mỗi quỷ chỉ có 1 chiêu SM cố định (smDmgMult, có thể gắn "stun" flag chưa
  dùng tới). Muốn đa dạng hơn (buff/debuff/hiệu ứng riêng) thì làm tiếp ở đợt sau.
- Chưa có UI giải thích quy luật rõ ràng ngoài dòng log — có thể cần một bảng tra cứu riêng.

Chỉnh cân bằng: NGU_QUY_CONFIG đầu file js/ngu-quy.js.
Thử nhanh console: gameState.branchId = "quy-tu"; NGU_QUY_SYSTEM.maybeTriggerEncounter(gameState, console.log)
