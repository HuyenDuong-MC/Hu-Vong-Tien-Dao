-- =============================================================================
-- Hư Võng Tiên Đạo — Catalog Patch v9.10.0 (Idempotent)
-- =============================================================================
-- Bổ sung bản ghi item_catalog cho thần thông phẩm Thiên vừa tách ID khỏi L1719:
--   * L1719: sm-bach-quy-da-hanh       (Phàm, SM: Bách Quỷ Dạ Hành Chú)
--   * L2024: sm-bach-quy-da-hanh-thien (Thiên, SM: Bách Quỷ Dạ Hành)
-- Lưu ý: Chạy thủ công trên Supabase SQL Editor khi cần đồng bộ live.
-- =============================================================================

BEGIN;

INSERT INTO public.item_catalog (
  item_id,
  name,
  category,
  rarity,
  min_market_price,
  max_market_price,
  is_tradeable,
  is_soulbound
)
VALUES
  ('sm-bach-quy-da-hanh-thien', 'SM: Bách Quỷ Dạ Hành', 'sm', 'Thiên', 392, 3430, false, true)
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
