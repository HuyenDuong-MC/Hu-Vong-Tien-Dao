-- =============================================================================
-- Hư Võng Tiên Đạo — Catalog Patch Draft v9.11.0 (Idempotent, CHƯA CHẠY LIVE)
-- =============================================================================
-- Bổ sung đủ 22 item_id mới của Gói 3.1 vào public.item_catalog:
--   * 10 Linh thảo Phụ Dược (category = 'herb')
--   * 12 Đan đặc dụng / Dị đan (category = 'pill')
-- Khớp 100% schema public.item_catalog trong supabase_security_hotfix_v981.sql
-- và khung giá min/max_market_price từ ECONOMY_HELPERS.getItemValuation().
-- Lưu ý: Chỉ chạy thủ công trên Supabase SQL Editor sau khi rà soát.
-- =============================================================================

BEGIN;

INSERT INTO public.item_catalog (
  item_id, name, category, rarity, min_market_price, max_market_price, is_tradeable, is_soulbound
) VALUES
  -- 10 Linh thảo Phụ Dược
  ('phu-duoc-xich-duong-thao', 'Xích Dương Thảo', 'herb', 'Hạ', 32, 284, true, false),
  ('phu-duoc-hoa-cot-sam', 'Hỏa Cốt Sâm', 'herb', 'Linh', 160, 1400, true, false),
  ('phu-duoc-bach-suong-diep', 'Bạch Sương Diệp', 'herb', 'Hạ', 32, 284, true, false),
  ('phu-duoc-han-tuy-lien', 'Hàn Tủy Liên', 'herb', 'Linh', 160, 1400, true, false),
  ('phu-duoc-huyen-bang-hoa', 'Huyền Băng Hoa', 'herb', 'Địa', 280, 2450, true, false),
  ('phu-duoc-co-mo-thao', 'Cổ Mộ Thảo', 'herb', 'Trung', 58, 504, true, false),
  ('phu-duoc-hon-anh-chi', 'Hồn Ảnh Chi', 'herb', 'Địa', 280, 2450, true, false),
  ('phu-duoc-xich-doc-dang', 'Xích Độc Đằng', 'herb', 'Trung', 58, 504, true, false),
  ('phu-duoc-muc-nhan-qua', 'Mục Nhãn Quả', 'herb', 'Thượng', 95, 833, true, false),
  ('phu-duoc-tich-tan-huong', 'Tích Tàn Hương Thảo', 'herb', 'Thiên', 490, 4288, true, false),
  -- 12 Đan đặc dụng / Dị đan
  ('dan-phe-tap-duoc', 'Phế Đan Hỗn Tạp', 'pill', 'Phàm', 16, 140, true, false),
  ('dan-thanh-doc-ha', 'Tẩy Độc Thảo Hoàn', 'pill', 'Hạ', 30, 263, true, false),
  ('dan-thanh-doc-linh', 'Băng Tâm Giải Độc Đan', 'pill', 'Linh', 147, 1288, true, false),
  ('dan-pha-canh-truc-co', 'Trúc Cơ Phá Chướng Đan', 'pill', 'Trung', 53, 462, true, false),
  ('dan-pha-canh-kim-dan', 'Ngưng Đan Phá Cảnh Đan', 'pill', 'Linh', 147, 1288, true, false),
  ('dan-pha-canh-nguyen-anh', 'Toái Đan Hóa Anh Đan', 'pill', 'Địa', 258, 2254, true, false),
  ('dan-di-bao-nguyen', 'Bạo Nguyên Huyết Đan', 'pill', 'Thượng', 87, 763, true, false),
  ('dan-di-tang-khi', 'Tàng Khí Ẩn Tức Đan', 'pill', 'Trung', 53, 462, true, false),
  ('dan-di-am-sat-quy', 'Âm Sát Quỷ Hoàn', 'pill', 'Linh', 147, 1288, true, false),
  ('dan-di-ho-tang', 'Ngũ Tạng Bổ Khí Cao', 'pill', 'Thượng', 87, 763, true, false),
  ('dan-di-tu-tinh-thien', 'Tịnh Giới Hộ Đạo Đan', 'pill', 'Thiên', 451, 3945, true, false),
  ('dan-di-doc-bien', 'Độc Biến Nghịch Cốt Đan', 'pill', 'Địa', 258, 2254, true, false)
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
