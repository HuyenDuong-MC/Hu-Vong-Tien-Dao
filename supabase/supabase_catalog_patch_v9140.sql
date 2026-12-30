-- =============================================================================
-- Hư Võng Tiên Đạo — Catalog Patch v9.14.0 (Idempotent, Gói 4.2 Tửu Đạo & Tửu Lâu)
-- =============================================================================
-- Bổ sung 10 vật phẩm mới (2 Men, 5 Rượu/Hủ Tửu, 2 Tửu Phương, 1 Khô Thịt)
-- vào public.item_catalog. Khớp 100% giá từ ECONOMY_HELPERS.getItemValuation().
-- Chỉ INSERT/UPDATE public.item_catalog (0 DELETE/DDL).
-- =============================================================================

BEGIN;

INSERT INTO public.item_catalog (
  item_id, name, category, rarity, min_market_price, max_market_price, is_tradeable, is_soulbound
) VALUES
  ('tuu-khuc-co', 'Tửu Khúc Cổ', 'material', 'Phàm', 14, 123, true, false),
  ('han-mo-khuc', 'Hàn Mộ Khúc', 'material', 'Trung', 46, 403, true, false),
  ('thanh-phong-me-tuu', 'Thanh Phong Mễ Tửu', 'consumable', 'Hạ', 26, 228, true, false),
  ('xich-hoa-thiet-tuu', 'Xích Hỏa Thiết Tửu', 'consumable', 'Trung', 46, 403, true, false),
  ('thanh-tam-vong-uu-tuu', 'Thanh Tâm Vong Ưu Tửu', 'consumable', 'Linh', 128, 1120, true, false),
  ('quy-dien-me-hon-tuu', 'Quỷ Diện Mê Hồn Tửu', 'consumable', 'Địa', 224, 1960, true, false),
  ('hu-tuu-chua', 'Hủ Tửu Chua', 'consumable', 'Phàm', 14, 123, true, false),
  ('tuu-phuong-xich-hoa', 'Tửu Phương: Xích Hỏa Thiết Tửu', 'consumable', 'Trung', 46, 403, true, false),
  ('tuu-phuong-quy-dien', 'Tửu Phương: Quỷ Diện Mê Hồn Tửu', 'consumable', 'Địa', 224, 1960, true, false),
  ('kho-thit-linh-thu', 'Khô Thịt Linh Thú', 'consumable', 'Phàm', 14, 123, true, false)
ON CONFLICT (item_id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  rarity = EXCLUDED.rarity,
  min_market_price = EXCLUDED.min_market_price,
  max_market_price = EXCLUDED.max_market_price,
  is_tradeable = EXCLUDED.is_tradeable,
  is_soulbound = EXCLUDED.is_soulbound,
  updated_at = now();

COMMIT;
