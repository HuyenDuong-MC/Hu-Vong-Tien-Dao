-- =============================================================================
-- Hư Võng Tiên Đạo — Catalog Patch v9.12.1 (Idempotent, Alchemy v2.1)
-- =============================================================================
-- Bổ sung 4 cuộn Tàn Phương Dị Đan giao dịch được (tan-phuong-*) vào public.item_catalog.
-- Khớp 100% schema & CHECK constraint của public.item_catalog và giá từ
-- ECONOMY_HELPERS.getItemValuation(). Chỉ INSERT/UPDATE public.item_catalog (0 DELETE/DDL).
-- =============================================================================

BEGIN;

INSERT INTO public.item_catalog (
  item_id, name, category, rarity, min_market_price, max_market_price, is_tradeable, is_soulbound
) VALUES
  ('tan-phuong-bang-tam-giai-doc', 'Tàn Phương: Băng Tâm Giải Độc Đan', 'consumable', 'Linh', 128, 1120, true, false),
  ('tan-phuong-ngu-tang-bo-khi', 'Tàn Phương: Ngũ Tạng Bổ Khí Cao', 'consumable', 'Thượng', 76, 665, true, false),
  ('tan-phuong-tang-khi-an-tuc', 'Tàn Phương: Tàng Khí Ẩn Tức Đan', 'consumable', 'Trung', 46, 403, true, false),
  ('tan-phuong-tinh-gioi-ho-dao', 'Tàn Phương: Tịnh Giới Hộ Đạo Đan', 'consumable', 'Thiên', 392, 3430, true, false)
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
