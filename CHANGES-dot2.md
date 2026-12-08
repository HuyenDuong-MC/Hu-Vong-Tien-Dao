# v1.8 Đợt 2 — Hệ Thống Hư Tổn Nội Tạng

Chép đè (đã gồm cả Đợt 1 — nếu đã áp Đợt 1 rồi thì chỉ cần các dòng MỚI dưới đây):

- js/organ-damage.js   (MỚI)
- js/state.js          (+ organDamage, organCollapsedFlags)
- js/engine.js         (gate + cost 3 hành động Đại Thiên Lục: Hiến Tế, Trí Nhuận Ngũ Hành,
                         Thương Khương Đăng Giải; + hệ số sát thương ra/vào khi tạng Suy Kiệt;
                         + hỗ trợ effect.organHeal cho vật phẩm)
- js/items.js           (+ 2 đan dược mới: Tiểu/Đại Dưỡng Tạng Đan)
- js/loot.js            (+ 2 đan dược trên vào commonPool)
- js/ui.js              (+ 1 dòng render)
- index.html            (+ script organ-damage.js, + khối Ngũ Tạng Hư Tổn, + 2 script Đợt 1)
- style.css             (+ CSS cuối file, gồm cả Đợt 1)

## Cơ chế
- 5 tạng Tâm/Can/Tỳ/Phế/Thận, 0–100, KHÔNG tự hồi, reset về 0 khi chết/Làm Lại.
- Dùng Đại Thiên Lục (Hiến Tế 5%, nâng 15%, Trí Nhuận Ngũ Hành, Thương Khương Đăng Giải) ->
  cộng dồn hư tổn vào tạng tương ứng (xem ORGAN_CONFIG.costs trong organ-damage.js).
- Tạng nào >= 90 thì CHẶN hành động liên quan cho tới khi dùng đan dược.
- Tạng chạm 100% ("Suy Kiệt") thì toàn thân giảm 15% sát thương ra và +15% sát thương nhận
  MỖI tạng suy kiệt, cho tới khi dùng đan dược hạ xuống dưới 80.
- Tiểu Dưỡng Tạng Đan (-15 cả 5 tạng) và Đại Dưỡng Tạng Đan (-40 cả 5 tạng), rơi ngẫu nhiên
  trong commonPool như các đan dược khác.

Chỉnh cân bằng: ORGAN_CONFIG trong đầu file js/organ-damage.js.
Thử nhanh console: ORGAN_SYSTEM.getAll(gameState)
