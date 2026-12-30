-- =============================================================================
-- Hư Võng Tiên Đạo — Supabase Security Hotfix v9.8.1 (Lô 9H)
-- =============================================================================
-- Cơ sở đối chiếu pre-flight READ ONLY trên project thực tế (Postgres 17):
--   * public.sync_config: required_save_epoch='v3.1.3-hell-wipe', enforce_epoch=true,
--     max_initial_tier=9, max_tier_jump_per_min=4, max_tier_jump_per_sync=9.
--   * public.leaderboard: 14 dòng sống (luyen-khi: 10, kiem-tu: 2, luyen-the: 1, quy-tu: 1),
--     0 dòng lệch branch; combat_power thực tế: 1.176 .. 16.707 (max realmScore 501).
--   * public.player_saves: 14 dòng, max pg_column_size = 8.477 bytes (avg 4.882 bytes).
--   * public.title_rules: PK là title_id; song song 2 cặp cột required_branch/req_branch
--     và requires_dao_gui/req_daogui (VD: tam_to_vong_nga có requires_dao_gui=false,
--     req_daogui=true; tuu_kiem_tien có required_branch='kiem-tu', req_branch=NULL).
--   * Security Advisors: 20 hàm SECURITY DEFINER đang bật EXECUTE cho anon,
--     2 hàm helper thiếu search_path, auth_leaked_password_protection đang tắt.
--
-- HƯỚNG DẪN CHẠY:
--   1. Kiểm tra kỹ từng phần bên dưới trước khi dán vào Supabase SQL Editor.
--   2. Toàn bộ script bọc trong BEGIN ... COMMIT (atomic: lỗi bất kỳ -> rollback hết).
--   3. Cuối file có block ROLLBACK NHANH (trong comment) để hoàn tác quyền/hàm nếu cần.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. P0/P2: Cố định search_path cho 2 hàm helper kinh tế thuần (không chạm bảng)
--    (Khắc phục Supabase Advisor 0011_function_search_path_mutable)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._econ_is_soulbound(p_item_id text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $function$
  SELECT COALESCE(p_item_id, '') = ''
      OR p_item_id LIKE 'sm-%'
      OR p_item_id IN (
        'pb-dai-thien-luc-dao-quy',
        'pb-mat-na-dong-tien-tam-truc-loa',
        'vk-tam-to-xuong-song-kiem',
        'vp-huyet-hoan',
        'hoang-kim-quy-hap'
      );
$function$;

CREATE OR REPLACE FUNCTION public._econ_remove_one_item(p_inv jsonb, p_item_id text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
DECLARE
  v_out jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_removed boolean := false;
BEGIN
  IF p_inv IS NULL OR jsonb_typeof(p_inv) <> 'array' THEN
    RETURN NULL;
  END IF;
  FOR v_elem IN SELECT * FROM jsonb_array_elements(p_inv)
  LOOP
    IF NOT v_removed AND v_elem #>> '{}' = p_item_id THEN
      v_removed := true;
    ELSE
      v_out := v_out || jsonb_build_array(v_elem);
    END IF;
  END LOOP;
  IF NOT v_removed THEN
    RETURN NULL;
  END IF;
  RETURN v_out;
END;
$function$;

-- -----------------------------------------------------------------------------
-- 2. P0: Bảng public.item_catalog (nguồn chuẩn server cho Vạn Bảo Lâu & P2P)
--    Seed đầy đủ 293 vật phẩm từ js/items.js + alchemy-data.js + herb-data.js
--    + crafting.js + content-pack-v23/v28.js + manuals-system.js + economy-config.js.
--    LƯU Ý: Khi thêm vật phẩm mới vào client, cần UPSERT bổ sung vào bảng này.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.item_catalog (
  item_id text PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  category text NOT NULL CHECK (
    category IN ('consumable','pill','herb','seed','material','weapon','artifact','manual','furnace','sm')
  ),
  rarity text NOT NULL CHECK (char_length(rarity) BETWEEN 1 AND 40),
  min_market_price integer NOT NULL CHECK (min_market_price >= 5),
  max_market_price integer NOT NULL CHECK (max_market_price >= min_market_price AND max_market_price <= 50000000),
  is_tradeable boolean NOT NULL DEFAULT true,
  is_soulbound boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.item_catalog ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.item_catalog FROM PUBLIC, anon, authenticated;

INSERT INTO public.item_catalog (
  item_id, name, category, rarity, min_market_price, max_market_price, is_tradeable, is_soulbound
) VALUES
  ('cau-loi-phu', 'Cầu Lôi Phù', 'consumable', 'Địa', 224, 1960, true, false),
  ('cp-chutu-bat-hu', 'Bất Hủ Đạo Nguyên Chân Kinh', 'manual', 'Bất Hủ', 21120, 184800, true, false),
  ('cp-chutu-de', 'Hư Võng Thiên Đế Kinh', 'manual', 'Đế', 5016, 43890, true, false),
  ('cp-chutu-dia', 'Hậu Thổ Trấn Nguyên Quyết', 'manual', 'Địa', 370, 3234, true, false),
  ('cp-chutu-ha', 'Dẫn Khí Nhập Môn Quyết', 'manual', 'Hạ', 43, 375, true, false),
  ('cp-chutu-linh', 'Ngũ Hành Thông Mạch Điển', 'manual', 'Linh', 211, 1848, true, false),
  ('cp-chutu-sieu-thoat', 'Siêu Thoát Hư Võng Đại Đạo Kinh', 'manual', 'Siêu Thoát', 64680, 565950, true, false),
  ('cp-chutu-te-dao', 'Tế Đạo Quy Khư Chú', 'manual', 'Tế Đạo', 8250, 72188, true, false),
  ('cp-chutu-than', 'Thái Cổ Thần Ma Diễn Đạo Kinh', 'manual', 'Thần', 1848, 16170, true, false),
  ('cp-chutu-thanh', 'Vạn Pháp Quy Tông Thánh Điển', 'manual', 'Thánh', 3036, 26565, true, false),
  ('cp-chutu-thien', 'Cửu Tiêu Ngự Lôi Tâm Pháp', 'manual', 'Thiên', 647, 5660, true, false),
  ('cp-chutu-thuong', 'Huyền Linh Tụ Khí Kinh', 'manual', 'Thượng', 126, 1099, true, false),
  ('cp-chutu-tien', 'Thái Thanh Tiên Khí Lục', 'manual', 'Tiên', 1109, 9702, true, false),
  ('cp-chutu-trung', 'Thanh Phong Dưỡng Nguyên Công', 'manual', 'Trung', 76, 665, true, false),
  ('cp-chutu-truong-sinh', 'Trường Sinh Bất Lão Tiên Quyết', 'manual', 'Trường Sinh', 13200, 115500, true, false),
  ('cp-khonghoa-bat-hu', 'Bất Hủ Minh Diễm Chân Kinh', 'manual', 'Bất Hủ', 21120, 184800, true, false),
  ('cp-khonghoa-de', 'Phần Thiên Đế Viêm Kinh', 'manual', 'Đế', 5016, 43890, true, false),
  ('cp-khonghoa-dia', 'Địa Tâm Dung Nham Quyết', 'manual', 'Địa', 370, 3234, true, false),
  ('cp-khonghoa-ha', 'Phàm Hỏa Dẫn Đan Quyết', 'manual', 'Hạ', 43, 375, true, false),
  ('cp-khonghoa-linh', 'Linh Diễm Đan Tâm Quyết', 'manual', 'Linh', 211, 1848, true, false),
  ('cp-khonghoa-sieu-thoat', 'Hỗn Độn Siêu Thoát Luyện Đan Đạo', 'manual', 'Siêu Thoát', 64680, 565950, true, false),
  ('cp-khonghoa-te-dao', 'Tế Hỏa Phần Đạo Chú', 'manual', 'Tế Đạo', 8250, 72188, true, false),
  ('cp-khonghoa-than', 'Chu Tước Thần Viêm Quyết', 'manual', 'Thần', 1848, 16170, true, false),
  ('cp-khonghoa-thanh', 'Thánh Hỏa Luyện Thiên Lục', 'manual', 'Thánh', 3036, 26565, true, false),
  ('cp-khonghoa-thien', 'Thiên Cương Ly Hỏa Kinh', 'manual', 'Thiên', 647, 5660, true, false),
  ('cp-khonghoa-thuong', 'Tam Muội Dẫn Hỏa Lục', 'manual', 'Thượng', 126, 1099, true, false),
  ('cp-khonghoa-tien', 'Cửu Chuyển Tiên Hỏa Điển', 'manual', 'Tiên', 1109, 9702, true, false),
  ('cp-khonghoa-trung', 'Xích Thán Khống Viêm Thuật', 'manual', 'Trung', 76, 665, true, false),
  ('cp-khonghoa-truong-sinh', 'Trường Sinh Đan Hỏa Quyết', 'manual', 'Trường Sinh', 13200, 115500, true, false),
  ('cp-phutro-bat-hu', 'Bất Hủ Kim Thần Hộ Đạo Ấn', 'manual', 'Bất Hủ', 21120, 184800, true, false),
  ('cp-phutro-de', 'Hư Không Đế Bộ', 'manual', 'Đế', 5016, 43890, true, false),
  ('cp-phutro-dia', 'Độn Địa Tàng Hình Kinh', 'manual', 'Địa', 370, 3234, true, false),
  ('cp-phutro-ha', 'Lăng Ba Toái Bộ', 'manual', 'Hạ', 43, 375, true, false),
  ('cp-phutro-linh', 'Linh Mục Phá Vọng Thuật', 'manual', 'Linh', 211, 1848, true, false),
  ('cp-phutro-sieu-thoat', 'Siêu Thoát Vô Tướng Thân Pháp', 'manual', 'Siêu Thoát', 64680, 565950, true, false),
  ('cp-phutro-te-dao', 'Tế Đạo Tịnh Thế Bí Lục', 'manual', 'Tế Đạo', 8250, 72188, true, false),
  ('cp-phutro-than', 'Thần Thức Trảm Tà Bí Thuật', 'manual', 'Thần', 1848, 16170, true, false),
  ('cp-phutro-thanh', 'Bất Động Minh Vương Thánh Ấn', 'manual', 'Thánh', 3036, 26565, true, false),
  ('cp-phutro-thien', 'Thiên Cương Hộ Tâm Ấn', 'manual', 'Thiên', 647, 5660, true, false),
  ('cp-phutro-thuong', 'Ảo Ảnh Trục Nguyệt Bộ', 'manual', 'Thượng', 126, 1099, true, false),
  ('cp-phutro-tien', 'Súc Địa Thành Thốn Tiên Bộ', 'manual', 'Tiên', 1109, 9702, true, false),
  ('cp-phutro-trung', 'Thanh Tâm Phá Chướng Quyết', 'manual', 'Trung', 76, 665, true, false),
  ('cp-phutro-truong-sinh', 'Trường Sinh Du Thần Pháp', 'manual', 'Trường Sinh', 13200, 115500, true, false),
  ('dai-duong-tang-dan', 'Đại Dưỡng Tạng Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('dan-homenh-de', 'Đế Huyết Hồi Sinh Đan', 'pill', 'Đế', 3496, 30590, true, false),
  ('dan-homenh-dia', 'Địa Long Tục Cốt Đan', 'pill', 'Địa', 258, 2254, true, false),
  ('dan-homenh-ha', 'Hoạt Huyết Hạ Đan', 'pill', 'Hạ', 30, 263, true, false),
  ('dan-homenh-linh', 'Hồi Xuân Linh Đan', 'pill', 'Linh', 147, 1288, true, false),
  ('dan-homenh-pham', 'Chỉ Huyết Phàm Hoàn', 'pill', 'Phàm', 16, 140, true, false),
  ('dan-homenh-sieu-thoat', 'Siêu Thoát Bất Tử Đan', 'pill', 'Siêu Thoát', 45080, 394450, true, false),
  ('dan-homenh-te-dao', 'Tế Đạo Niết Bàn Đan', 'pill', 'Tế Đạo', 5750, 50313, true, false),
  ('dan-homenh-than', 'Thần Huyết Bất Hoại Đan', 'pill', 'Thần', 1288, 11270, true, false),
  ('dan-homenh-thanh', 'Thánh Thể Tái Tạo Đan', 'pill', 'Thánh', 2116, 18515, true, false),
  ('dan-homenh-thien', 'Thiên Tâm Hộ Mệnh Đan', 'pill', 'Thiên', 451, 3945, true, false),
  ('dan-homenh-thuong', 'Cửu Hoa Thượng Đan', 'pill', 'Thượng', 87, 763, true, false),
  ('dan-homenh-tien', 'Tiên Lộ Hoàn Hồn Đan', 'pill', 'Tiên', 773, 6762, true, false),
  ('dan-homenh-trung', 'Sinh Cơ Trung Đan', 'pill', 'Trung', 53, 462, true, false),
  ('dan-homenh-truong-sinh', 'Trường Sinh Tạo Hóa Đan', 'pill', 'Trường Sinh', 9200, 80500, true, false),
  ('dan-tinhhon-de', 'Đế Ấn Khu Tà Đan', 'pill', 'Đế', 3496, 30590, true, false),
  ('dan-tinhhon-dia', 'Địa Tịnh Trấn Sát Đan', 'pill', 'Địa', 258, 2254, true, false),
  ('dan-tinhhon-ha', 'Thanh Tâm Hạ Đan', 'pill', 'Hạ', 30, 263, true, false),
  ('dan-tinhhon-linh', 'Băng Tâm Linh Đan', 'pill', 'Linh', 147, 1288, true, false),
  ('dan-tinhhon-pham', 'An Thần Phàm Hoàn', 'pill', 'Phàm', 16, 140, true, false),
  ('dan-tinhhon-sieu-thoat', 'Siêu Thoát Vô Cấu Đan', 'pill', 'Siêu Thoát', 45080, 394450, true, false),
  ('dan-tinhhon-te-dao', 'Tế Đạo Tịnh Nguyên Đan', 'pill', 'Tế Đạo', 5750, 50313, true, false),
  ('dan-tinhhon-than', 'Thần Thức Trấn Ma Đan', 'pill', 'Thần', 1288, 11270, true, false),
  ('dan-tinhhon-thanh', 'Thánh Quang Tịnh Thế Đan', 'pill', 'Thánh', 2116, 18515, true, false),
  ('dan-tinhhon-thien', 'Thiên Thanh Phá Vọng Đan', 'pill', 'Thiên', 451, 3945, true, false),
  ('dan-tinhhon-thuong', 'Định Hồn Thượng Đan', 'pill', 'Thượng', 87, 763, true, false),
  ('dan-tinhhon-tien', 'Tiên Tâm Tẩy Trần Đan', 'pill', 'Tiên', 773, 6762, true, false),
  ('dan-tinhhon-trung', 'Tịnh Ý Trung Đan', 'pill', 'Trung', 53, 462, true, false),
  ('dan-tinhhon-truong-sinh', 'Trường Sinh Minh Kính Đan', 'pill', 'Trường Sinh', 9200, 80500, true, false),
  ('dan-tuvi-de', 'Thiên Đế Đạo Quả Đan', 'pill', 'Đế', 3496, 30590, true, false),
  ('dan-tuvi-dia', 'Địa Mạch Tụ Nguyên Đan', 'pill', 'Địa', 258, 2254, true, false),
  ('dan-tuvi-ha', 'Ngưng Linh Hạ Đan', 'pill', 'Hạ', 30, 263, true, false),
  ('dan-tuvi-linh', 'Hóa Linh Linh Đan', 'pill', 'Linh', 147, 1288, true, false),
  ('dan-tuvi-pham', 'Tụ Khí Phàm Đan', 'pill', 'Phàm', 16, 140, true, false),
  ('dan-tuvi-sieu-thoat', 'Siêu Thoát Hỗn Độn Đan', 'pill', 'Siêu Thoát', 45080, 394450, true, false),
  ('dan-tuvi-te-dao', 'Tế Đạo Quy Nguyên Đan', 'pill', 'Tế Đạo', 5750, 50313, true, false),
  ('dan-tuvi-than', 'Thần Cương Ngộ Đạo Đan', 'pill', 'Thần', 1288, 11270, true, false),
  ('dan-tuvi-thanh', 'Thánh Nguyên Vô Cực Đan', 'pill', 'Thánh', 2116, 18515, true, false),
  ('dan-tuvi-thien', 'Thiên Nguyên Phá Cảnh Đan', 'pill', 'Thiên', 451, 3945, true, false),
  ('dan-tuvi-thuong', 'Bồi Nguyên Thượng Đan', 'pill', 'Thượng', 87, 763, true, false),
  ('dan-tuvi-tien', 'Thái Ất Tiên Nguyên Đan', 'pill', 'Tiên', 773, 6762, true, false),
  ('dan-tuvi-trung', 'Thanh Nguyên Trung Đan', 'pill', 'Trung', 53, 462, true, false),
  ('dan-tuvi-truong-sinh', 'Trường Sinh Bất Lão Đan', 'pill', 'Trường Sinh', 9200, 80500, true, false),
  ('hat-bat-hu-thanh-duoc', 'Hạt Vạn Kiếp Bất Hủ Thánh Linh Quả', 'seed', 'Bất Hủ Thánh Dược', 18432, 161280, true, false),
  ('hat-bat-tu-tien-duoc', 'Hạt Thái Cổ Bất Tử Phượng Huyết Thảo', 'seed', 'Bất Tử Tiên Dược', 12096, 105840, true, false),
  ('hat-de', 'Hạt Hư Võng Đế Tâm Liên', 'seed', 'Đế', 2189, 19152, true, false),
  ('hat-dia', 'Hạt Địa Mạch Kim Liên', 'seed', 'Địa', 161, 1411, true, false),
  ('hat-ha', 'Hạt Tụ Linh Chi', 'seed', 'Hạ', 19, 165, true, false),
  ('hat-linh', 'Hạt Tử Linh Chu Quả', 'seed', 'Linh', 92, 805, true, false),
  ('hat-pham', 'Hạt Thanh Khí Thảo', 'seed', 'Phàm', 10, 88, true, false),
  ('hat-sieu-thoat', 'Hạt Hỗn Độn Siêu Thoát Đạo Hoa', 'seed', 'Siêu Thoát', 28224, 246960, true, false),
  ('hat-te-dao', 'Hạt Tế Đạo Quy Khư Hoa', 'seed', 'Tế Đạo', 3600, 31500, true, false),
  ('hat-than', 'Hạt Chu Tước Thần Viêm Thảo', 'seed', 'Thần', 806, 7056, true, false),
  ('hat-thanh', 'Hạt Bàn Đào Thánh Căn', 'seed', 'Thánh', 1325, 11592, true, false),
  ('hat-thien', 'Hạt Cửu Tiêu Thiên Lộ Hoa', 'seed', 'Thiên', 282, 2471, true, false),
  ('hat-thuong', 'Hạt Bạch Ngọc Tham', 'seed', 'Thượng', 55, 480, true, false),
  ('hat-tien', 'Hạt Thái Thanh Tiên Quả', 'seed', 'Tiên', 484, 4235, true, false),
  ('hat-trung', 'Hạt Huyền Nguyệt Diệp', 'seed', 'Trung', 33, 291, true, false),
  ('hat-truong-sinh', 'Hạt Trường Sinh Cổ Đằng', 'seed', 'Trường Sinh', 5760, 50400, true, false),
  ('hat-truong-sinh-tien-duoc', 'Hạt Cửu Chuyển Trường Sinh Tiên Liên', 'seed', 'Trường Sinh Tiên Dược', 8064, 70560, true, false),
  ('herb-huyet-linh-chi', 'Huyết Linh Chi', 'material', 'Linh', 173, 1512, true, false),
  ('herb-quy-dien-hoa', 'Quỷ Diện Hoa', 'material', 'Phàm', 19, 165, true, false),
  ('herb-thanh-tam-thao', 'Thanh Tâm Thảo', 'material', 'Phàm', 19, 165, true, false),
  ('ho-than-dan', 'Hộ Thần Trấn U Đan', 'consumable', 'Phàm', 26, 228, true, false),
  ('hoang-kim-quy-hap', 'Hoàng Kim Quỷ Hạp', 'material', 'Phàm', 19, 165, false, true),
  ('lo-luyen-dan-de', 'Hư Võng Thiên Đế Đỉnh', 'furnace', 'Đế', 5624, 49210, true, false),
  ('lo-luyen-dan-dia', 'Địa Tâm Huyền Thiết Lô', 'furnace', 'Địa', 414, 3626, true, false),
  ('lo-luyen-dan-ha', 'Thanh Đồng Đan Lô', 'furnace', 'Hạ', 48, 420, true, false),
  ('lo-luyen-dan-linh', 'Thanh Mộc Linh Viêm Đỉnh', 'furnace', 'Linh', 237, 2072, true, false),
  ('lo-luyen-dan-pham', 'Thổ Đỉnh Luyện Đan', 'furnace', 'Phàm', 26, 228, true, false),
  ('lo-luyen-dan-sieu-thoat', 'Siêu Thoát Hỗn Nguyên Đỉnh', 'furnace', 'Siêu Thoát', 72520, 634550, true, false),
  ('lo-luyen-dan-te-dao', 'Tế Đạo Huyết Hồn Lô', 'furnace', 'Tế Đạo', 9250, 80938, true, false),
  ('lo-luyen-dan-than', 'Chu Tước Thần Hỏa Đỉnh', 'furnace', 'Thần', 2072, 18130, true, false),
  ('lo-luyen-dan-thanh', 'Càn Khôn Thánh Đan Lô', 'furnace', 'Thánh', 3404, 29785, true, false),
  ('lo-luyen-dan-thien', 'Thiên Cương Cửu Long Đỉnh', 'furnace', 'Thiên', 725, 6346, true, false),
  ('lo-luyen-dan-thuong', 'Bạch Ngọc Tụ Linh Lô', 'furnace', 'Thượng', 141, 1232, true, false),
  ('lo-luyen-dan-tien', 'Thái Ất Tiên Khí Đan Lô', 'furnace', 'Tiên', 1243, 10878, true, false),
  ('lo-luyen-dan-trung', 'Xích Thiết Huyền Đỉnh', 'furnace', 'Trung', 85, 746, true, false),
  ('lo-luyen-dan-truong-sinh', 'Trường Sinh Tạo Hóa Đỉnh', 'furnace', 'Trường Sinh', 14800, 129500, true, false),
  ('mat-an-ky-vuc-chu', 'Mảnh Ấn Ký Vực Chủ', 'sm', 'Thiên', 392, 3430, false, false),
  ('mat-cuc-am-hon', 'Cực Âm Hồn', 'material', 'Thiên', 529, 4631, true, false),
  ('mat-dia-long-le', 'Địa Long Lệ', 'material', 'Thiên', 529, 4631, true, false),
  ('mat-hu-vong-hach', 'Hư Võng Hạch', 'material', 'Thiên', 529, 4631, true, false),
  ('mat-me-vong-tinh', 'Mê Võng Tinh', 'material', 'Địa', 302, 2646, true, false),
  ('mat-na-dong-tien-shard', 'Mảnh Mặt Nạ Đồng Tiền', 'material', 'Thiên', 529, 4631, true, false),
  ('mat-nhan-can-thao', 'Nhân Căn Thảo', 'material', 'Địa', 302, 2646, true, false),
  ('mat-thien-chi-tinh', 'Thiên Chi Tinh', 'material', 'Thiên', 529, 4631, true, false),
  ('mat-thien-loi-dich', 'Thiên Lôi Dịch', 'material', 'Thiên', 529, 4631, true, false),
  ('mat-tran-ma-thuy', 'Trấn Ma Thủy', 'material', 'Địa', 302, 2646, true, false),
  ('pb-an-kiem-de-chi-ton', 'Kiếm Đế Chí Tôn Ấn', 'artifact', 'Thần', 1736, 15190, true, false),
  ('pb-bach-cot-quy-ngoc', 'Bạch Cốt U Quỷ Ngọc', 'artifact', 'Hạ', 40, 354, true, false),
  ('pb-boi-pha-van-huyen-ngoc', 'Phá Vân Huyền Ngọc Bội', 'artifact', 'Thượng', 118, 1033, true, false),
  ('pb-co-thien-tang-tinh-chau', 'Cổ Thiên Táng Tinh Châu', 'artifact', 'Thiên', 608, 5317, true, false),
  ('pb-cuu-tieu-linh-chau', 'Cửu Tiêu Tụ Linh Châu', 'artifact', 'Linh', 198, 1736, true, false),
  ('pb-dai-thien-luc-dao-quy', 'Đại Thiên Lục', 'artifact', 'Tiên', 1042, 9114, false, true),
  ('pb-di-thai-hu-lo', 'Dị Thai Hư Võng Lô', 'artifact', 'Địa', 347, 3038, true, false),
  ('pb-giap-han-thiet-ho-tam', 'Hàn Thiết Hộ Tâm Giáp', 'artifact', 'Trung', 71, 623, true, false),
  ('pb-giap-kiem-thanh-tran-vuc', 'Kiếm Thánh Trấn Vực Giáp', 'artifact', 'Thánh', 2852, 24955, true, false),
  ('pb-giap-liet-diem-kiem', 'Liệt Diễm Kiếm Giáp', 'artifact', 'Linh', 198, 1736, true, false),
  ('pb-giap-thien-kiem-chien', 'Thiên Kiếm Chiến Giáp', 'artifact', 'Thiên', 608, 5317, true, false),
  ('pb-hoan-doan-nguyet', 'Đoạn Nguyệt Kiếm Hoàn', 'artifact', 'Địa', 347, 3038, true, false),
  ('pb-kiem-boi-tu-linh', 'Tụ Linh Kiếm Bội', 'artifact', 'Hạ', 40, 354, true, false),
  ('pb-kiem-y-thanh-phong', 'Thanh Phong Kiếm Y', 'artifact', 'Phàm', 22, 189, true, false),
  ('pb-kim-cang-bo-de-thap', 'Kim Cang Bồ Đề Tháp', 'artifact', 'Linh', 198, 1736, true, false),
  ('pb-lk-dao-van-thien-khuong', 'Đạo Vận Thiên Khương', 'artifact', 'Tiên', 1042, 9114, true, false),
  ('pb-lk-ho-mach-la-ban', 'Hộ Mạch La Bàn', 'artifact', 'Hạ', 40, 354, true, false),
  ('pb-lk-hon-thien-linh-bi', 'Hỗn Thiên Linh Bi', 'artifact', 'Thánh', 2852, 24955, true, false),
  ('pb-lk-huyen-mach-ho-phu', 'Huyền Mạch Hộ Phù', 'artifact', 'Linh', 198, 1736, true, false),
  ('pb-lk-linh-tuc-ngoc-bai', 'Linh Tức Ngọc Bài', 'artifact', 'Phàm', 22, 189, true, false),
  ('pb-lk-thai-so-ngoc-huan', 'Thái Sơ Ngọc Hoàn', 'artifact', 'Thiên', 608, 5317, true, false),
  ('pb-lk-thien-khung-linh-thuan', 'Thiên Khung Linh Thuẫn', 'artifact', 'Siêu Thoát', 60760, 531650, true, false),
  ('pb-lk-tinh-tam-ngoc-thap', 'Tịnh Tâm Ngọc Tháp', 'artifact', 'Thượng', 118, 1033, true, false),
  ('pb-lk-tu-khi-chau', 'Tụ Khí Châu', 'artifact', 'Trung', 71, 623, true, false),
  ('pb-lk-van-khi-linh-ngoc', 'Vạn Khí Linh Ngọc', 'artifact', 'Địa', 347, 3038, true, false),
  ('pb-mat-na-dong-tien-tam-truc-loa', 'Mặt Nạ Đồng Tiền & Tâm Trục Loa', 'artifact', 'Thiên', 608, 5317, false, true),
  ('pb-ngoc-gian-tran-tam', 'Trấn Hồn Cổ Ngọc Giản', 'artifact', 'Phàm', 22, 189, true, false),
  ('pb-quan-tien-kiem-ngoc', 'Tiên Kiếm Ngọc Quan', 'artifact', 'Tiên', 1042, 9114, true, false),
  ('pb-quy-bat-am-dang', 'Bát Âm Trấn Hồn Đăng', 'artifact', 'Trung', 71, 623, true, false),
  ('pb-quy-di-tien-mat', 'Đạo Quỷ Dị Tiên Diện', 'artifact', 'Thánh', 2852, 24955, true, false),
  ('pb-quy-hon-ha-chau', 'Hồn Hà Luân Chuyển Châu', 'artifact', 'Tiên', 1042, 9114, true, false),
  ('pb-quy-minh-tam-thach', 'Minh Tâm Hộ Hồn Thạch', 'artifact', 'Thượng', 118, 1033, true, false),
  ('pb-quy-phuc-sinh-linh-chuong', 'Phúc Sinh Linh Chướng', 'artifact', 'Thiên', 608, 5317, true, false),
  ('pb-quy-phuc-sinh-thien-an', 'Phúc Sinh Thiên Linh Dị Ấn', 'artifact', 'Thần', 1736, 15190, true, false),
  ('pb-quy-thien-thi-an', 'Thiên Thi Cấm Hồn Ấn', 'artifact', 'Linh', 198, 1736, true, false),
  ('pb-quy-u-linh-khien', 'U Linh Hộ Tâm Khiên', 'artifact', 'Địa', 347, 3038, true, false),
  ('pb-sieu-thoat-hu-nguyen-luan', 'Siêu Thoát Hư Nguyên Luân', 'artifact', 'Siêu Thoát', 60760, 531650, true, false),
  ('pb-tang-vuc-thanh-cot-an', 'Táng Vực Thánh Cốt Ấn', 'artifact', 'Thánh', 2852, 24955, true, false),
  ('pb-the-bach-luyen-ho-tam', 'Bách Luyện Hộ Tâm Giáp', 'artifact', 'Trung', 71, 623, true, false),
  ('pb-the-bat-hoai-thanh-giap', 'Bất Hoại Thánh Thể Giáp', 'artifact', 'Thánh', 2852, 24955, true, false),
  ('pb-the-huyet-ngoc-ho', 'Huyết Ngọc Hộ Tâm Bài', 'artifact', 'Hạ', 40, 354, true, false),
  ('pb-the-kim-thach-giap', 'Kim Thạch Bất Hoại Giáp', 'artifact', 'Thượng', 118, 1033, true, false),
  ('pb-the-luyen-hu-cot-chau', 'Luyện Hư Cốt Tủy Châu', 'artifact', 'Tiên', 1042, 9114, true, false),
  ('pb-the-tran-vuc-thien-gia', 'Trấn Vực Thiên Giáp', 'artifact', 'Thiên', 608, 5317, true, false),
  ('pb-the-van-can-thap', 'Vạn Cân Trấn Mạch Tháp', 'artifact', 'Địa', 347, 3038, true, false),
  ('pb-the-vo-cuc-than-thap', 'Vô Cực Kim Thân Thần Tháp', 'artifact', 'Thần', 1736, 15190, true, false),
  ('pb-thien-khuyet-ho-tam', 'Thiên Khuyết Hộ Tâm Phù', 'artifact', 'Trung', 71, 623, true, false),
  ('pb-u-minh-phan', 'U Minh Dẫn Hồn Phiên', 'artifact', 'Phàm', 22, 189, true, false),
  ('seed-huyet-linh-chi', 'Hạt Huyết Linh Chi', 'seed', 'Linh', 30, 263, true, false),
  ('seed-nhan-can-thao', 'Hạt Nhân Căn Thảo', 'seed', 'Địa', 161, 1411, true, false),
  ('seed-quy-dien-hoa', 'Hạt Quỷ Diện Hoa', 'seed', 'Phàm', 10, 88, true, false),
  ('seed-thanh-tam-thao', 'Hạt Thanh Tâm Thảo', 'seed', 'Phàm', 10, 88, true, false),
  ('sm-am-ngam', 'SM: Âm Ngâm Vọng Thê', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-ba-the-thiet-quyen', 'SM: Bá Thể Thiết Quyền', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-bach-quy-da-hanh', 'SM: Bách Quỷ Dạ Hành Chú', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-bach-quy-da-hanh-thien', 'SM: Bách Quỷ Dạ Hành', 'sm', 'Thiên', 392, 3430, false, true),
  ('sm-bat-hoai-chien-hong', 'SM: Bất Hoại Chiến Hống', 'sm', 'Thiên', 392, 3430, false, true),
  ('sm-huyet-sat-tran-nhuc', 'SM: Huyết Sát Trấn Nhục Công', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-kiem-khi-hoa-hong', 'SM: Kiếm Ý Hóa Hình', 'sm', 'Thiên', 392, 3430, false, true),
  ('sm-linh-tran-bao-pha', 'SM: Linh Trận Bạo Phá', 'sm', 'Thiên', 392, 3430, false, true),
  ('sm-nguc-loi-kiem-quyet', 'SM: Ngự Lôi Kiếm Quyết', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-quy-trao', 'SM: Quỷ Trảo Xé Hồn', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-thanh-tieu-phong-trao', 'SM: Thanh Tiêu Phong Trảo', 'sm', 'Phàm', 14, 123, false, true),
  ('sm-u-hon-thuc-phach', 'SM: U Hồn Thực Phách Thuật', 'sm', 'Phàm', 14, 123, false, true),
  ('thanh-tam-dan', 'Thanh Tâm Hộ Linh Đan', 'consumable', 'Phàm', 22, 193, true, false),
  ('thao-bat-hu-thanh-duoc', 'Vạn Kiếp Bất Hủ Thánh Linh Quả', 'herb', 'Bất Hủ Thánh Dược', 32000, 280000, true, false),
  ('thao-bat-tu-tien-duoc', 'Thái Cổ Bất Tử Phượng Huyết Thảo', 'herb', 'Bất Tử Tiên Dược', 21000, 183750, true, false),
  ('thao-de', 'Hư Võng Đế Tâm Liên', 'herb', 'Đế', 3800, 33250, true, false),
  ('thao-dia', 'Địa Mạch Kim Liên', 'herb', 'Địa', 280, 2450, true, false),
  ('thao-ha', 'Tụ Linh Chi', 'herb', 'Hạ', 32, 284, true, false),
  ('thao-linh', 'Tử Linh Chu Quả', 'herb', 'Linh', 160, 1400, true, false),
  ('thao-pham', 'Thanh Khí Thảo', 'herb', 'Phàm', 18, 154, true, false),
  ('thao-sieu-thoat', 'Hỗn Độn Siêu Thoát Đạo Hoa', 'herb', 'Siêu Thoát', 49000, 428750, true, false),
  ('thao-te-dao', 'Tế Đạo Quy Khư Hoa', 'herb', 'Tế Đạo', 6250, 54688, true, false),
  ('thao-than', 'Chu Tước Thần Viêm Thảo', 'herb', 'Thần', 1400, 12250, true, false),
  ('thao-thanh', 'Bàn Đào Thánh Căn', 'herb', 'Thánh', 2300, 20125, true, false),
  ('thao-thien', 'Cửu Tiêu Thiên Lộ Hoa', 'herb', 'Thiên', 490, 4288, true, false),
  ('thao-thuong', 'Bạch Ngọc Tham', 'herb', 'Thượng', 95, 833, true, false),
  ('thao-tien', 'Thái Thanh Tiên Quả', 'herb', 'Tiên', 840, 7350, true, false),
  ('thao-trung', 'Huyền Nguyệt Diệp', 'herb', 'Trung', 58, 504, true, false),
  ('thao-truong-sinh', 'Trường Sinh Cổ Đằng', 'herb', 'Trường Sinh', 10000, 87500, true, false),
  ('thao-truong-sinh-tien-duoc', 'Cửu Chuyển Trường Sinh Tiên Liên', 'herb', 'Trường Sinh Tiên Dược', 14000, 122500, true, false),
  ('tieu-duong-tang-dan', 'Tiểu Dưỡng Tạng Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('tran-ma-phu', 'Hư Võng Trấn Ma Phù', 'consumable', 'Phàm', 14, 123, true, false),
  ('vk-huyen-thiet-trong-chuy', 'Huyền Thiết Trấn Nhục Chùy', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-huyet-lan-kiem', 'Huyết Lân Phán Quyết Kiếm', 'weapon', 'Địa', 325, 2842, true, false),
  ('vk-huyet-nguyet-tang-hon', 'Huyết Nguyệt Táng Hồn Đao', 'weapon', 'Thượng', 110, 966, true, false),
  ('vk-kiem-cuu-tieu-ngung-suong', 'Cửu Tiêu Ngưng Sương Kiếm', 'weapon', 'Tiên', 974, 8526, true, false),
  ('vk-kiem-han-suong-pha-van', 'Hàn Sương Phá Vân Kiếm', 'weapon', 'Trung', 67, 585, true, false),
  ('vk-kiem-liet-diem-trong', 'Liệt Diễm Trọng Kiếm', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-kiem-luu-van-thiet', 'Lưu Vân Thiết Kiếm', 'weapon', 'Hạ', 38, 329, true, false),
  ('vk-kiem-tam-lang-nhap-hai', 'Tam Lãng Nhập Hải Kiếm', 'weapon', 'Thượng', 110, 966, true, false),
  ('vk-kiem-thai-hu-trao-phong', 'Thái Hư Trạo Phong Kiếm', 'weapon', 'Thánh', 2668, 23345, true, false),
  ('vk-kiem-thanh-minh-ngoc', 'Thanh Minh Ngọc Kiếm', 'weapon', 'Hạ', 38, 329, true, false),
  ('vk-kiem-thanh-phong-linh', 'Thanh Phong Linh Kiếm', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-kiem-thien-dao-vo-song', 'Thiên Đạo Vô Song Kiếm', 'weapon', 'Siêu Thoát', 56840, 497350, true, false),
  ('vk-kiem-tich-suong-phong', 'Tích Sương Phong Kiếm', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-kiem-truc-anh-hoai-phong', 'Trúc Ảnh Hoài Phong Kiếm', 'weapon', 'Thượng', 110, 966, true, false),
  ('vk-kiem-u-minh-phan-khai', 'U Minh Phán Khai Kiếm', 'weapon', 'Địa', 325, 2842, true, false),
  ('vk-kiem-vinh-hang-chao-nhat', 'Vĩnh Hằng Chiêu Nhật Kiếm', 'weapon', 'Thần', 1624, 14210, true, false),
  ('vk-kiem-vong-nguyet-doan-hon', 'Vọng Nguyệt Đoạn Hồn Kiếm', 'weapon', 'Thiên', 568, 4974, true, false),
  ('vk-kiem-xich-tieu-tram-ma', 'Xích Tiêu Trảm Ma Kiếm', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-lk-cuu-mach-tu-khi-dinh', 'Cửu Mạch Tụ Khí Đỉnh', 'weapon', 'Địa', 325, 2842, true, false),
  ('vk-lk-dao-thong-thien-linh-an', 'Đạo Thông Thiên Linh Ấn', 'weapon', 'Siêu Thoát', 56840, 497350, true, false),
  ('vk-lk-duong-linh-ho-phap-ban', 'Dương Linh Hộ Pháp Bàn', 'weapon', 'Trung', 67, 585, true, false),
  ('vk-lk-ho-phap-linh-ban', 'Hộ Pháp Linh Bàn', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-lk-hon-nguyen-ho-phap-ban', 'Hỗn Nguyên Hộ Pháp Bàn', 'weapon', 'Thần', 1624, 14210, true, false),
  ('vk-lk-huyen-am-ngoc-gian', 'Huyền Âm Ngọc Giản', 'weapon', 'Hạ', 38, 329, true, false),
  ('vk-lk-huyen-tieu-ho-phap-an', 'Huyền Tiêu Hộ Pháp Ấn', 'weapon', 'Thiên', 568, 4974, true, false),
  ('vk-lk-ngung-khieu-dan-lo', 'Ngưng Khiếu Đan Lô', 'weapon', 'Thượng', 110, 966, true, false),
  ('vk-lk-thai-thanh-linh-tran', 'Thái Thanh Linh Trượng', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-lk-thanh-van-linh-tran', 'Thanh Vân Linh Trượng', 'weapon', 'Hạ', 38, 329, true, false),
  ('vk-lk-thong-huyen-la-phap-ban', 'Thông Huyền La Pháp Bàn', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-lk-thuong-khung-dan-dinh', 'Thương Khung Đan Đỉnh', 'weapon', 'Thánh', 2668, 23345, true, false),
  ('vk-lk-tu-khi-an', 'Tụ Khí Ấn', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-lk-van-tuong-linh-gian', 'Vạn Tượng Linh Giản', 'weapon', 'Tiên', 974, 8526, true, false),
  ('vk-lk-xich-minh-linh-an', 'Xích Minh Linh Ấn', 'weapon', 'Thượng', 110, 966, true, false),
  ('vk-minh-ha-cot-dao', 'Minh Hà Tế Hồn Đao', 'weapon', 'Trung', 67, 585, true, false),
  ('vk-quy-bat-hoang-cot-thuong', 'Bát Hoang Bạch Cốt Thương', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-quy-phuc-sinh-thien-phien', 'Phúc Sinh Thiên Mệnh Phiên', 'weapon', 'Siêu Thoát', 56840, 497350, true, false),
  ('vk-quy-thieu-menh-phien', 'Thiếu Mệnh Chiêu Hồn Phiên', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-tam-to-xuong-song-kiem', 'Tâm Tố Xương Sống Kiếm', 'weapon', 'Tiên', 974, 8526, false, true),
  ('vk-tang-vuc-bach-thiet', 'Táng Vực Bạch Thiết Kích', 'weapon', 'Hạ', 38, 329, true, false),
  ('vk-thai-at-ngoc-kiem', 'Thái Ất Dẫn Linh Kiếm', 'weapon', 'Linh', 186, 1624, true, false),
  ('vk-thanh-phong-dao', 'Thanh Phong Trấn Ma Đao', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-the-bat-hoang-tran-ky', 'Bát Hoang Trấn Thể Kích', 'weapon', 'Thiên', 568, 4974, true, false),
  ('vk-the-huyet-ha-song-chuy', 'Huyết Hà Song Chùy', 'weapon', 'Trung', 67, 585, true, false),
  ('vk-the-kim-than-vo-cuc', 'Kim Thân Vô Cực Trấn Sơn Chùy', 'weapon', 'Siêu Thoát', 56840, 497350, true, false),
  ('vk-the-thiet-cot-quyen', 'Thiết Cốt Phá Sơn Quyền', 'weapon', 'Phàm', 20, 179, true, false),
  ('vk-thien-ngoai-than-khuyet', 'Thiên Ngoại Thần Khuyết Thương', 'weapon', 'Thần', 1624, 14210, true, false),
  ('vk-vo-gian-tram-nguyet', 'Vô Gián Trảm Nguyệt Kiếm', 'weapon', 'Tiên', 974, 8526, true, false),
  ('vk-vong-xuyen-trien-thuong', 'Vong Xuyên Đoạt Mệnh Thương', 'weapon', 'Địa', 325, 2842, true, false),
  ('vp-cuong-huyet-dan', 'VP: Cuồng Huyết Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-cuu-chuyen-ho-dao-dan', 'VP: Cửu Chuyển Hộ Đạo Đan', 'consumable', 'Tiên', 672, 5880, true, false),
  ('vp-cuu-menh-huyet-ngoc', 'VP: Cửu Mệnh Huyết Ngọc', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-dao-tam-thanh-tuy', 'VP: Đạo Tâm Thanh Tủy Hoàn', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-dinh-than-quy-nguyen-huong', 'VP: Định Thần Quy Nguyên Hương', 'consumable', 'Thiên', 392, 3430, true, false),
  ('vp-ho-mach-linh-dan', 'VP: Hộ Mạch Linh Đan', 'consumable', 'Phàm', 60, 525, true, false),
  ('vp-ho-tam-ngoc-bich', 'VP: Hộ Tâm Ngọc Bích', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-hoang-tuyen-chieu-linh-phu', 'VP: Hoàng Tuyền Chiêu Linh Phù', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-hoi-xuan-linh-tieu', 'VP: Hồi Xuân Linh Tiêu', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-hon-dang-dan-dan', 'VP: Hồn Đăng Dẫn Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-huyen-cot-hoan-dan', 'VP: Huyền Cốt Hoàn Nguyên Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-huyen-giap-phu', 'VP: Huyền Giáp Phù', 'consumable', 'Địa', 66, 578, true, false),
  ('vp-huyet-hoan', 'VP: Huyết Thiềm Hoàn', 'consumable', 'Phàm', 14, 123, false, true),
  ('vp-kim-than-ho-mach-cao', 'VP: Kim Thân Hộ Mạch Cao', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-loi-dan-pha-cam-phu', 'VP: Lôi Đan Phá Cấm Phù', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-minh-hon-ngung-thach', 'VP: Minh Hồn Ngưng Thạch', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-nhuc-than-ban-nhuoc-dan', 'VP: Nhục Thân Bát Nhã Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-pha-giap-thu-loi-phu', 'VP: Phá Giáp Thư Lôi Phù', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-pha-hu-loi-sat-phu', 'VP: Phá Hư Lôi Sát Phù', 'consumable', 'Thiên', 392, 3430, true, false),
  ('vp-quy-am-tinh-hon-dan', 'VP: Quỷ Âm Tĩnh Hồn Đan', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-tay-tuy-dan', 'VP: Tẩy Tủy Đan', 'consumable', 'Phàm', 168, 1470, true, false),
  ('vp-thanh-hu-tinh-tang-dan', 'VP: Thanh Hư Tịnh Tạng Đan', 'consumable', 'Thiên', 392, 3430, true, false),
  ('vp-thanh-minh-dan-lo', 'VP: Thanh Minh Đan Lộ', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-thanh-tam-phu', 'VP: Thanh Tâm Phù', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-thien-lo-giai-doc-hoan', 'VP: Thiên Lộ Giải Độc Hoàn', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-thien-tang-huyen-tinh', 'VP: Thiên Táng Huyền Tinh', 'consumable', 'Thần', 1120, 9800, true, false),
  ('vp-tinh-tam-huong', 'VP: Tịnh Tâm Hương', 'consumable', 'Địa', 74, 648, true, false),
  ('vp-tinh-the-linh-lo', 'VP: Tịnh Thế Linh Lộ', 'consumable', 'Tiên', 672, 5880, true, false),
  ('vp-tinh-tran-ngoc-lo', 'VP: Tịnh Trần Ngọc Lộ', 'consumable', 'Phàm', 14, 123, true, false),
  ('vp-tu-linh-ngoc-dich', 'VP: Tụ Linh Ngọc Dịch', 'consumable', 'Phàm', 14, 123, true, false)
ON CONFLICT (item_id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  rarity = EXCLUDED.rarity,
  min_market_price = EXCLUDED.min_market_price,
  max_market_price = EXCLUDED.max_market_price,
  is_tradeable = EXCLUDED.is_tradeable,
  is_soulbound = EXCLUDED.is_soulbound,
  updated_at = now();

-- -----------------------------------------------------------------------------
-- 3. P0: Ràng buộc whitelist branch trên public.leaderboard
--    Pre-flight đã xác nhận 14/14 dòng live hợp lệ (0 dòng lệch).
--    Đổi default cột branch từ 'pham_nhan' -> 'luyen-khi' để không vi phạm CHECK.
-- -----------------------------------------------------------------------------
ALTER TABLE public.leaderboard
  ALTER COLUMN branch SET DEFAULT 'luyen-khi';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.leaderboard'::regclass
      AND conname = 'leaderboard_branch_check'
  ) THEN
    ALTER TABLE public.leaderboard
      ADD CONSTRAINT leaderboard_branch_check
      CHECK (branch IN ('luyen-khi', 'luyen-the', 'quy-tu', 'kiem-tu')) NOT VALID;
    ALTER TABLE public.leaderboard
      VALIDATE CONSTRAINT leaderboard_branch_check;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. P0: Hardening sync_player_save(jsonb, int, int)
--    - Chặn payload > 256 KB (262144 bytes) trả PAYLOAD_TOO_LARGE (không auto-ban).
--    - Kiểm chuỗi số <= 18 ký tự & từ chối số thập phân (101.5) -> INVALID_PAYLOAD + log.
--    - Whitelist branch IN ('luyen-khi','luyen-the','quy-tu','kiem-tu').
--    - Chặn ghi player_saves khi is_banned = true (trả status = 'BANNED').
--    - Khi auto-ban gian lận rõ ràng: dọn leaderboard + fallen_leaderboard.
--      (server_firsts & user_titles giữ mặc định để admin đối soát khiếu nại;
--       nếu muốn thu hồi toàn diện, admin xử lý thủ công hoặc bỏ comment bên dưới.)
--    - Bỏ sàn GREATEST(v_max_tier_jump_per_min, ...) trong v_allowed_jump:
--      tính thuần (GREATEST(v_elapsed_sec, 0) / 60.0) * v_max_tier_jump_per_min.
--      Với sync_config hiện tại (max_tier_jump_per_min=4) và v_min_sync_sec=15s,
--      ngay mốc 15s trần đã là (15/60)*4 = 1.0 tầng (đột phá +1 hợp lệ luôn qua;
--      nếu sau này muốn thêm grace +1 tầng cho rev <= 2 khi tăng tốc early-game,
--      có thể cộng thêm CASE WHEN v_existing.revision <= 2 THEN 1 ELSE 0 END).
--    - Kiểm delta combatPower hợp lý (trả POWER_JUMP_BLOCKED + log, không auto-ban).
--    - Sửa COALESCE(v_existing.last_sync_at, to_timestamp(0)) tránh kẹt RATE_LIMITED.
--    - Bắt unique_violation ở nhánh insert đầu trả CONFLICT sạch.
--    - Vá lọc title_rules: is_active, NOT is_manual_only, COALESCE(required_branch, req_branch),
--      (COALESCE(requires_dao_gui, false) OR COALESCE(req_daogui, false)).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_player_save(
  p_save_data jsonb,
  p_save_version integer,
  p_expected_revision integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_existing public.player_saves%ROWTYPE;
  v_cfg public.sync_config%ROWTYPE;

  v_min_sync_sec CONSTANT int := 15;
  v_max_payload_bytes CONSTANT int := 262144;         -- 256 KB (live max hiện ~8.5 KB)
  v_max_power_ceiling CONSTANT bigint := 50000000;    -- 50M (T9 thực tế ~140k-500k)
  v_max_initial_power CONSTANT bigint := 100000;      -- T1 thực tế <= 10k, chừa 10x biên an toàn

  v_max_initial_tier int := 9;
  v_max_tier_jump_per_min numeric := 4;
  v_max_tier_jump_per_sync int := 9;
  v_allowed_jump numeric := 1;

  v_client_epoch text := '';
  v_raw_rs text;
  v_raw_cp text;
  v_raw_prev_rs text;
  v_raw_prev_cp text;
  v_realm_score bigint := 0;
  v_combat_power bigint := 0;
  v_branch text := 'luyen-khi';
  v_is_daogui boolean := false;

  v_prev_realm bigint := 0;
  v_prev_power bigint := 0;
  v_power_delta bigint := 0;
  v_allowed_power_delta numeric := 25000;
  v_cur_tier bigint := 0;
  v_prev_tier bigint := 0;
  v_elapsed_sec numeric := 0;
  v_new_revision int := 1;

  v_flag_cheat boolean := false;
  v_ban_reason text := NULL;

  v_rule record;
  v_claimed_milestone text;
  v_new_titles text[] := ARRAY[]::text[];
  v_new_firsts text[] := ARRAY[]::text[];
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('status', 'UNAUTHORIZED');
  END IF;

  IF p_save_data IS NULL OR jsonb_typeof(p_save_data) <> 'object' THEN
    RETURN jsonb_build_object('status', 'INVALID_PAYLOAD', 'reason', 'Payload phải là JSON object.');
  END IF;

  -- Chặn payload quá lớn trước khi giải nén các trường (không auto-ban)
  IF pg_column_size(p_save_data) > v_max_payload_bytes THEN
    INSERT INTO public.sync_security_logs (user_id, event_type, detail)
    VALUES (
      v_uid,
      'PAYLOAD_TOO_LARGE',
      format('save_data vượt ngưỡng (%s bytes > %s bytes)', pg_column_size(p_save_data), v_max_payload_bytes)
    );
    RETURN jsonb_build_object(
      'status', 'PAYLOAD_TOO_LARGE',
      'max_bytes', v_max_payload_bytes,
      'actual_bytes', pg_column_size(p_save_data)
    );
  END IF;

  v_client_epoch := left(COALESCE(
    NULLIF(TRIM(p_save_data->>'saveEpoch'), ''),
    NULLIF(TRIM(p_save_data->>'save_epoch'), ''),
    ''
  ), 64);

  -- Parse số nguyên an toàn: chặn thập phân (101.5) & chuỗi > 18 ký tự trước cast ::bigint
  v_raw_rs := NULLIF(TRIM(COALESCE(p_save_data->>'realmScore', '')), '');
  IF v_raw_rs IS NOT NULL THEN
    IF v_raw_rs !~ '^-?[0-9]+$' OR length(ltrim(v_raw_rs, '-')) > 18 THEN
      INSERT INTO public.sync_security_logs (user_id, event_type, detail, client_epoch)
      VALUES (v_uid, 'INVALID_PAYLOAD', format('realmScore sai định dạng: %s', left(v_raw_rs, 64)), v_client_epoch);
      RETURN jsonb_build_object('status', 'INVALID_PAYLOAD', 'reason', 'Định dạng realmScore không hợp lệ.');
    END IF;
    v_realm_score := v_raw_rs::bigint;
  END IF;

  v_raw_cp := NULLIF(TRIM(COALESCE(p_save_data->>'combatPower', '')), '');
  IF v_raw_cp IS NOT NULL THEN
    IF v_raw_cp !~ '^-?[0-9]+$' OR length(ltrim(v_raw_cp, '-')) > 18 THEN
      INSERT INTO public.sync_security_logs (user_id, event_type, detail, client_epoch)
      VALUES (v_uid, 'INVALID_PAYLOAD', format('combatPower sai định dạng: %s', left(v_raw_cp, 64)), v_client_epoch);
      RETURN jsonb_build_object('status', 'INVALID_PAYLOAD', 'reason', 'Định dạng combatPower không hợp lệ.');
    END IF;
    v_combat_power := v_raw_cp::bigint;
  END IF;

  -- Whitelist nhánh tu luyện
  v_branch := COALESCE(NULLIF(TRIM(p_save_data->>'branch'), ''), 'luyen-khi');
  IF v_branch NOT IN ('luyen-khi', 'luyen-the', 'quy-tu', 'kiem-tu') THEN
    INSERT INTO public.sync_security_logs (user_id, event_type, detail, next_realm_score, client_epoch)
    VALUES (v_uid, 'INVALID_PAYLOAD', format('branch không hợp lệ: %s', left(v_branch, 64)), v_realm_score, v_client_epoch);
    RETURN jsonb_build_object('status', 'INVALID_PAYLOAD', 'reason', 'Hệ tu luyện không hợp lệ.');
  END IF;

  IF jsonb_typeof(p_save_data->'isDaoGui') = 'boolean' THEN
    v_is_daogui := (p_save_data->>'isDaoGui')::boolean;
  END IF;

  -- Đọc cấu hình sync & kiểm tra SAVE_EPOCH
  SELECT * INTO v_cfg FROM public.sync_config WHERE id = 1;
  IF FOUND THEN
    v_max_initial_tier := COALESCE(v_cfg.max_initial_tier, 9);
    v_max_tier_jump_per_min := COALESCE(v_cfg.max_tier_jump_per_min, 4);
    v_max_tier_jump_per_sync := COALESCE(v_cfg.max_tier_jump_per_sync, 9);

    IF COALESCE(v_cfg.enforce_epoch, false) AND COALESCE(v_cfg.required_save_epoch, '') <> '' THEN
      IF v_client_epoch <> v_cfg.required_save_epoch THEN
        INSERT INTO public.sync_security_logs (user_id, event_type, detail, next_realm_score, client_epoch)
        VALUES (v_uid, 'EPOCH_MISMATCH', 'Lệch hoặc thiếu saveEpoch', v_realm_score, v_client_epoch);

        RETURN jsonb_build_object(
          'status', 'EPOCH_MISMATCH',
          'required_save_epoch', v_cfg.required_save_epoch
        );
      END IF;
    END IF;
  END IF;

  -- Khóa dòng profile để đồng bộ tuần tự theo user và kiểm tra trạng thái ban
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.profiles (id, dao_hao)
    VALUES (v_uid, 'Đạo Hữu #' || UPPER(SUBSTR(REPLACE(v_uid::text, '-', ''), 1, 6)))
    ON CONFLICT (id) DO NOTHING;
    SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid FOR UPDATE;
  END IF;

  -- Chặn hoàn toàn ghi player_saves nếu tài khoản đã bị khóa
  IF COALESCE(v_profile.is_banned, false) THEN
    DELETE FROM public.leaderboard WHERE user_id = v_uid;
    DELETE FROM public.fallen_leaderboard WHERE user_id = v_uid;
    RETURN jsonb_build_object(
      'status', 'BANNED',
      'reason', COALESCE(NULLIF(trim(v_profile.ban_reason), ''), 'Tài khoản đang bị khóa.')
    );
  END IF;

  -- Kiểm gian lận rõ ràng (chỉ số âm hoặc vượt trần cứng / mốc cảnh giới bất khả thi)
  IF v_realm_score < 0
     OR v_combat_power < 0
     OR v_combat_power > v_max_power_ceiling
     OR (v_realm_score <> 0 AND (
          v_realm_score < 101 OR v_realm_score > 909
          OR (v_realm_score % 100) < 1 OR (v_realm_score % 100) > 9
        )) THEN
    v_flag_cheat := true;
    v_ban_reason := format('Vượt ngưỡng chỉ số cho phép (rs=%s, cp=%s)', v_realm_score, v_combat_power);
  END IF;

  IF v_realm_score >= 101 THEN
    v_cur_tier := ((v_realm_score / 100) - 1) * 9 + (v_realm_score % 100);
  END IF;

  IF v_flag_cheat THEN
    -- Tôn trọng guard_exempt_profiles_ban: không tự khóa admin/acc test
    IF v_profile.role <> 'admin' AND NOT COALESCE(v_profile.exclude_from_leaderboard, false) THEN
      UPDATE public.profiles
      SET is_banned = true,
          ban_reason = v_ban_reason,
          banned_at = now()
      WHERE id = v_uid;
      DELETE FROM public.leaderboard WHERE user_id = v_uid;
      DELETE FROM public.fallen_leaderboard WHERE user_id = v_uid;
      -- Ghi chú vận hành: giữ lại server_firsts & user_titles để admin đối soát khiếu nại;
      -- nếu muốn thu hồi tự động khi ban, mở 2 dòng dưới:
      DELETE FROM public.server_firsts WHERE user_id = v_uid;
      -- DELETE FROM public.user_titles WHERE user_id = v_uid;
    END IF;

    INSERT INTO public.sync_security_logs (user_id, event_type, detail, next_realm_score, client_epoch)
    VALUES (v_uid, 'CHEAT_DETECTED', v_ban_reason, v_realm_score, v_client_epoch);

    RETURN jsonb_build_object('status', 'CHEAT_DETECTED', 'reason', v_ban_reason);
  END IF;

  SELECT * INTO v_existing FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;

  IF FOUND THEN
    IF p_expected_revision IS DISTINCT FROM v_existing.revision THEN
      RETURN jsonb_build_object(
        'status', 'CONFLICT',
        'server_revision', v_existing.revision,
        'server_save_data', v_existing.save_data,
        'server_save_version', v_existing.save_version,
        'last_sync_at', v_existing.last_sync_at
      );
    END IF;

    -- Dùng to_timestamp(0) khi last_sync_at IS NULL để tránh kẹt RATE_LIMITED vĩnh viễn
    v_elapsed_sec := EXTRACT(EPOCH FROM (now() - COALESCE(v_existing.last_sync_at, to_timestamp(0))));
    IF v_elapsed_sec < v_min_sync_sec THEN
      RETURN jsonb_build_object('status', 'RATE_LIMITED', 'retry_after_sec', CEIL(v_min_sync_sec - v_elapsed_sec));
    END IF;

    v_raw_prev_rs := NULLIF(TRIM(COALESCE(v_existing.save_data->>'realmScore', '')), '');
    IF v_raw_prev_rs ~ '^-?[0-9]+$' AND length(ltrim(v_raw_prev_rs, '-')) <= 18 THEN
      v_prev_realm := v_raw_prev_rs::bigint;
      IF v_prev_realm >= 101 THEN
        v_prev_tier := ((v_prev_realm / 100) - 1) * 9 + (v_prev_realm % 100);
      END IF;
    END IF;

    v_raw_prev_cp := NULLIF(TRIM(COALESCE(v_existing.save_data->>'combatPower', '')), '');
    IF v_raw_prev_cp ~ '^-?[0-9]+$' AND length(ltrim(v_raw_prev_cp, '-')) <= 18 THEN
      v_prev_power := GREATEST(0, v_raw_prev_cp::bigint);
    END IF;

    -- Tính thuần tốc độ nhảy tầng theo thời gian thực (đã bỏ sàn GREATEST(v_max_tier_jump_per_min, ...))
    IF (v_cur_tier - v_prev_tier) > 0 THEN
      v_allowed_jump := LEAST(
        v_max_tier_jump_per_sync::numeric,
        (GREATEST(v_elapsed_sec, 0) / 60.0) * v_max_tier_jump_per_min
      );

      IF (v_cur_tier - v_prev_tier) > v_allowed_jump THEN
        INSERT INTO public.sync_security_logs (
          user_id, event_type, detail, prev_realm_score, next_realm_score, elapsed_sec, client_epoch
        ) VALUES (
          v_uid,
          'REALM_JUMP_BLOCKED',
          format('Nhảy +%s tầng trong %ss (trần %s)', (v_cur_tier - v_prev_tier), ROUND(v_elapsed_sec), ROUND(v_allowed_jump, 2)),
          v_prev_realm,
          v_realm_score,
          ROUND(v_elapsed_sec),
          v_client_epoch
        );

        RETURN jsonb_build_object(
          'status', 'REALM_JUMP_BLOCKED',
          'reason', format('Nhảy cảnh giới bất thường (+%s tầng trong %ss)', (v_cur_tier - v_prev_tier), ROUND(v_elapsed_sec)),
          'server_revision', v_existing.revision
        );
      END IF;
    END IF;

    -- Kiểm delta combatPower hợp lý (chặn & log, không auto-ban để tránh oan khi đeo đồ/phát thưởng)
    v_power_delta := v_combat_power - v_prev_power;
    IF v_power_delta > 0 THEN
      v_allowed_power_delta := GREATEST(
        25000::numeric,
        CEIL(v_prev_power * 1.5),
        (GREATEST(v_elapsed_sec, 0) / 60.0) * 15000.0 + GREATEST(0, v_cur_tier - v_prev_tier) * 25000.0
      );
      IF v_power_delta > v_allowed_power_delta THEN
        INSERT INTO public.sync_security_logs (
          user_id, event_type, detail, prev_realm_score, next_realm_score, elapsed_sec, client_epoch
        ) VALUES (
          v_uid,
          'POWER_JUMP_BLOCKED',
          format('Nhảy Lực Chiến +%s (%s -> %s) trong %ss (trần +%s)', v_power_delta, v_prev_power, v_combat_power, ROUND(v_elapsed_sec), ROUND(v_allowed_power_delta)),
          v_prev_realm,
          v_realm_score,
          ROUND(v_elapsed_sec),
          v_client_epoch
        );
        RETURN jsonb_build_object(
          'status', 'POWER_JUMP_BLOCKED',
          'reason', format('Lực chiến tăng bất thường (+%s trong %ss)', v_power_delta, ROUND(v_elapsed_sec)),
          'server_revision', v_existing.revision
        );
      END IF;
    END IF;

    v_new_revision := v_existing.revision + 1;
    UPDATE public.player_saves
    SET save_data = p_save_data,
        save_version = COALESCE(p_save_version, 1),
        revision = v_new_revision,
        last_sync_at = now(),
        updated_at = now()
    WHERE user_id = v_uid;
  ELSE
    IF v_cur_tier > v_max_initial_tier THEN
      INSERT INTO public.sync_security_logs (
        user_id, event_type, detail, prev_realm_score, next_realm_score, client_epoch
      ) VALUES (
        v_uid,
        'INITIAL_REALM_BLOCKED',
        format('Save đầu tiên vượt ngưỡng (tier %s > %s)', v_cur_tier, v_max_initial_tier),
        0,
        v_realm_score,
        v_client_epoch
      );

      RETURN jsonb_build_object(
        'status', 'REALM_JUMP_BLOCKED',
        'reason', format('Cảnh giới khởi tạo vượt ngưỡng cho phép (realmScore %s)', v_realm_score)
      );
    END IF;

    IF v_combat_power > v_max_initial_power THEN
      INSERT INTO public.sync_security_logs (
        user_id, event_type, detail, prev_realm_score, next_realm_score, client_epoch
      ) VALUES (
        v_uid,
        'INITIAL_POWER_BLOCKED',
        format('Save đầu tiên vượt ngưỡng Lực Chiến (%s > %s)', v_combat_power, v_max_initial_power),
        0,
        v_realm_score,
        v_client_epoch
      );

      RETURN jsonb_build_object(
        'status', 'POWER_JUMP_BLOCKED',
        'reason', format('Lực chiến khởi tạo vượt ngưỡng cho phép (%s)', v_combat_power)
      );
    END IF;

    -- Bắt unique_violation phòng trường hợp 2 request khởi tạo chạy song song
    BEGIN
      v_new_revision := 1;
      INSERT INTO public.player_saves (user_id, save_data, save_version, revision, last_sync_at, updated_at)
      VALUES (v_uid, p_save_data, COALESCE(p_save_version, 1), v_new_revision, now(), now());
    EXCEPTION WHEN unique_violation THEN
      SELECT * INTO v_existing FROM public.player_saves WHERE user_id = v_uid;
      RETURN jsonb_build_object(
        'status', 'CONFLICT',
        'server_revision', COALESCE(v_existing.revision, 1),
        'server_save_data', v_existing.save_data,
        'server_save_version', v_existing.save_version,
        'last_sync_at', v_existing.last_sync_at
      );
    END;
  END IF;

  IF NOT COALESCE(v_profile.is_banned, false) THEN
    INSERT INTO public.leaderboard (user_id, dao_hao, branch, realm_score, combat_power, updated_at)
    VALUES (v_uid, v_profile.dao_hao, v_branch, v_realm_score, v_combat_power, now())
    ON CONFLICT (user_id) DO UPDATE SET
      dao_hao = EXCLUDED.dao_hao,
      branch = EXCLUDED.branch,
      realm_score = EXCLUDED.realm_score,
      combat_power = EXCLUDED.combat_power,
      updated_at = now();

    FOR v_rule IN
      SELECT r.*
      FROM public.title_rules r
      WHERE COALESCE(r.is_active, true) = true
        AND COALESCE(r.is_manual_only, false) = false
        AND (
          COALESCE(NULLIF(trim(r.required_branch), ''), NULLIF(trim(r.req_branch), '')) IS NULL
          OR COALESCE(NULLIF(trim(r.required_branch), ''), NULLIF(trim(r.req_branch), '')) = v_branch
        )
        AND (
          (COALESCE(r.requires_dao_gui, false) OR COALESCE(r.req_daogui, false)) = false
          OR v_is_daogui = true
        )
        AND v_realm_score >= COALESCE(r.min_realm_score, 0)
        AND v_combat_power >= COALESCE(r.min_combat_power, 0)
        AND NOT EXISTS (
          SELECT 1 FROM public.user_titles ut
          WHERE ut.user_id = v_uid AND ut.title_id = r.title_id
        )
    LOOP
      IF COALESCE(v_rule.is_server_first, false) THEN
        v_claimed_milestone := NULL;
        INSERT INTO public.server_firsts (milestone_id, user_id, dao_hao, branch, realm_score, achieved_at)
        VALUES (v_rule.title_id, v_uid, v_profile.dao_hao, v_branch, v_realm_score, now())
        ON CONFLICT (milestone_id) DO NOTHING
        RETURNING milestone_id INTO v_claimed_milestone;

        IF v_claimed_milestone IS NOT NULL THEN
          INSERT INTO public.user_titles (user_id, title_id)
          VALUES (v_uid, v_rule.title_id)
          ON CONFLICT DO NOTHING;
          v_new_titles := array_append(v_new_titles, v_rule.title_id);
          v_new_firsts := array_append(v_new_firsts, v_rule.title_id);
        END IF;
      ELSE
        INSERT INTO public.user_titles (user_id, title_id)
        VALUES (v_uid, v_rule.title_id)
        ON CONFLICT DO NOTHING;
        v_new_titles := array_append(v_new_titles, v_rule.title_id);
      END IF;
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'status', 'OK',
    'revision', v_new_revision,
    'synced_at', now(),
    'unlocked_titles', to_jsonb(v_new_titles),
    'server_firsts_claimed', to_jsonb(v_new_firsts)
  );
END;
$function$;

-- -----------------------------------------------------------------------------
-- 5. P0/P1: Hardening market_list_item, trade_create_offer, mail_claim_all,
--    market_cancel_listing (giữ nguyên signature để tương thích 100% client)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.market_list_item(
  p_item_id text,
  p_item_name text,
  p_item_category text,
  p_item_rarity text,
  p_price integer,
  p_min_price integer DEFAULT 10,
  p_max_price integer DEFAULT 500000
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_prof public.profiles%ROWTYPE;
  v_cat public.item_catalog%ROWTYPE;
  v_save public.player_saves%ROWTYPE;
  v_sd jsonb;
  v_inv jsonb;
  v_new_inv jsonb;
  v_lt integer;
  v_fee integer;
  v_active_count integer;
  v_realm_idx integer;
  v_new_rev integer;
  v_listing_id uuid;
  v_clean_id text := trim(COALESCE(p_item_id, ''));
BEGIN
  v_prof := public._econ_assert_trader(v_uid);
  PERFORM public._econ_expire_stale();

  IF v_clean_id = '' OR char_length(v_clean_id) > 80 THEN
    RAISE EXCEPTION 'Mã vật phẩm không hợp lệ.';
  END IF;
  IF p_item_name IS NOT NULL AND char_length(trim(p_item_name)) > 80 THEN
    RAISE EXCEPTION 'Tên vật phẩm vượt quá giới hạn ký tự.';
  END IF;

  -- Tra cứu danh mục chuẩn phía server (bỏ qua min/max/name/category/rarity do client gửi)
  SELECT * INTO v_cat FROM public.item_catalog WHERE item_id = v_clean_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vật phẩm không tồn tại trong danh mục Vạn Bảo Lâu.';
  END IF;
  IF NOT v_cat.is_tradeable OR v_cat.is_soulbound OR public._econ_is_soulbound(v_clean_id) THEN
    RAISE EXCEPTION 'Vật phẩm này bị khóa linh hồn (Soulbound) hoặc không được phép giao dịch.';
  END IF;

  IF p_price IS NULL OR p_price < v_cat.min_market_price OR p_price > v_cat.max_market_price THEN
    RAISE EXCEPTION 'Giá bán nằm ngoài khung biên độ chuẩn (% – % Linh Thạch).',
      v_cat.min_market_price, v_cat.max_market_price;
  END IF;

  SELECT count(*) INTO v_active_count
  FROM public.market_listings
  WHERE seller_id = v_uid AND status = 'active';
  IF v_active_count >= 5 THEN
    RAISE EXCEPTION 'Mỗi tu sĩ chỉ được mở tối đa 5 tin đăng bán cùng lúc.';
  END IF;

  SELECT * INTO v_save FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;
  IF NOT FOUND OR v_save.save_data IS NULL THEN
    RAISE EXCEPTION 'Chưa có bản lưu Cloud — hãy đồng bộ nhân vật trước.';
  END IF;

  v_sd := v_save.save_data;
  IF COALESCE((v_sd->>'isDead')::boolean, false) OR NOT COALESCE((v_sd->>'started')::boolean, false) THEN
    RAISE EXCEPTION 'Nhân vật cần đang sống mới có thể đăng bán.';
  END IF;

  v_realm_idx := COALESCE((v_sd->>'realmIndex')::integer, 0);
  IF v_realm_idx < 9 THEN
    RAISE EXCEPTION 'Vạn Bảo Lâu mở khóa từ Tầng 2 trở lên.';
  END IF;

  IF COALESCE(v_sd->'equipped'->>'weapon', '') = v_clean_id
     OR COALESCE(v_sd->'equipped'->>'artifact', '') = v_clean_id
     OR COALESCE(v_sd->>'equippedFurnace', '') = v_clean_id THEN
    RAISE EXCEPTION 'Hãy tháo trang bị/lò đan này trước khi mang lên Vạn Bảo Lâu.';
  END IF;

  v_inv := COALESCE(v_sd->'inventory', '[]'::jsonb);
  v_new_inv := public._econ_remove_one_item(v_inv, v_clean_id);
  IF v_new_inv IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy vật phẩm trong bản lưu Cloud (hãy Đồng Bộ rồi thử lại).';
  END IF;

  v_fee := GREATEST(1, floor(p_price * 0.02)::integer);
  v_lt := GREATEST(0, COALESCE((v_sd->>'linhThach')::integer, 0));
  IF v_lt < v_fee THEN
    RAISE EXCEPTION 'Không đủ % Linh Thạch trả phí đăng sàn (2%%).', v_fee;
  END IF;

  v_sd := jsonb_set(v_sd, '{inventory}', v_new_inv, true);
  v_sd := jsonb_set(v_sd, '{linhThach}', to_jsonb(v_lt - v_fee), true);
  v_new_rev := COALESCE(v_save.revision, 0) + 1;

  UPDATE public.player_saves
  SET save_data = v_sd, revision = v_new_rev, last_sync_at = now()
  WHERE user_id = v_uid;

  INSERT INTO public.market_listings (
    seller_id, seller_dao_hao, item_id, item_name, item_category, item_rarity, price, fee_paid
  ) VALUES (
    v_uid,
    COALESCE(NULLIF(trim(v_prof.dao_hao), ''), 'Vô Danh Đạo Nhân'),
    v_cat.item_id,
    v_cat.name,
    v_cat.category,
    v_cat.rarity,
    p_price,
    v_fee
  )
  RETURNING id INTO v_listing_id;

  RETURN jsonb_build_object(
    'ok', true,
    'listing_id', v_listing_id,
    'fee_paid', v_fee,
    'revision', v_new_rev,
    'save_data', v_sd
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.trade_create_offer(
  p_recipient_dao_hao text,
  p_item_id text,
  p_item_name text,
  p_item_rarity text,
  p_asking_price integer DEFAULT 0,
  p_note text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_sender public.profiles%ROWTYPE;
  v_recipient public.profiles%ROWTYPE;
  v_cat public.item_catalog%ROWTYPE;
  v_save public.player_saves%ROWTYPE;
  v_sd jsonb;
  v_new_inv jsonb;
  v_pending_cnt integer;
  v_new_rev integer;
  v_offer_id uuid;
  v_clean_id text := trim(COALESCE(p_item_id, ''));
BEGIN
  v_sender := public._econ_assert_trader(v_uid);
  PERFORM public._econ_expire_stale();

  IF v_clean_id = '' OR char_length(v_clean_id) > 80 THEN
    RAISE EXCEPTION 'Mã vật phẩm không hợp lệ.';
  END IF;
  IF p_item_name IS NOT NULL AND char_length(trim(p_item_name)) > 80 THEN
    RAISE EXCEPTION 'Tên vật phẩm vượt quá giới hạn ký tự.';
  END IF;

  SELECT * INTO v_cat FROM public.item_catalog WHERE item_id = v_clean_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vật phẩm không tồn tại trong danh mục giao dịch.';
  END IF;
  IF NOT v_cat.is_tradeable OR v_cat.is_soulbound OR public._econ_is_soulbound(v_clean_id) THEN
    RAISE EXCEPTION 'Vật phẩm khóa linh hồn (Soulbound), không thể giao dịch P2P.';
  END IF;
  IF COALESCE(p_asking_price, 0) < 0 OR COALESCE(p_asking_price, 0) > 50000000 THEN
    RAISE EXCEPTION 'Giá yêu cầu không hợp lệ.';
  END IF;

  SELECT * INTO v_recipient
  FROM public.profiles
  WHERE lower(trim(COALESCE(dao_hao, ''))) = lower(trim(COALESCE(p_recipient_dao_hao, '')))
  LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy đạo hữu có Đạo Hiệu "%".', left(COALESCE(p_recipient_dao_hao, ''), 40);
  END IF;
  IF v_recipient.id = v_uid THEN
    RAISE EXCEPTION 'Không thể tự gửi phiếu giao dịch cho chính mình.';
  END IF;
  IF COALESCE(v_recipient.is_banned, false) OR v_recipient.role = 'admin' OR COALESCE(v_recipient.exclude_from_leaderboard, false) THEN
    RAISE EXCEPTION 'Người nhận không đủ điều kiện nhận giao dịch P2P.';
  END IF;

  SELECT count(*) INTO v_pending_cnt FROM public.trade_offers WHERE sender_id = v_uid AND status = 'pending';
  IF v_pending_cnt >= 5 THEN
    RAISE EXCEPTION 'Tối đa 5 phiếu giao dịch đang chờ cùng lúc.';
  END IF;

  SELECT * INTO v_save FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;
  IF NOT FOUND OR v_save.save_data IS NULL THEN
    RAISE EXCEPTION 'Chưa có bản lưu Cloud.';
  END IF;

  v_sd := v_save.save_data;
  IF COALESCE((v_sd->>'isDead')::boolean, false) OR COALESCE((v_sd->>'realmIndex')::integer, 0) < 9 THEN
    RAISE EXCEPTION 'Cần đang sống và đạt Tầng 2 trở lên mới có thể gửi phiếu P2P.';
  END IF;
  IF COALESCE(v_sd->'equipped'->>'weapon', '') = v_clean_id
     OR COALESCE(v_sd->'equipped'->>'artifact', '') = v_clean_id
     OR COALESCE(v_sd->>'equippedFurnace', '') = v_clean_id THEN
    RAISE EXCEPTION 'Hãy tháo trang bị/lò đan trước khi gửi phiếu giao dịch.';
  END IF;

  v_new_inv := public._econ_remove_one_item(COALESCE(v_sd->'inventory', '[]'::jsonb), v_clean_id);
  IF v_new_inv IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy vật phẩm trong bản lưu Cloud.';
  END IF;

  v_sd := jsonb_set(v_sd, '{inventory}', v_new_inv, true);
  v_new_rev := COALESCE(v_save.revision, 0) + 1;

  UPDATE public.player_saves
  SET save_data = v_sd, revision = v_new_rev, last_sync_at = now()
  WHERE user_id = v_uid;

  INSERT INTO public.trade_offers (
    sender_id, sender_dao_hao, recipient_id, recipient_dao_hao,
    item_id, item_name, item_rarity, asking_price, note
  ) VALUES (
    v_uid,
    COALESCE(NULLIF(trim(v_sender.dao_hao), ''), 'Vô Danh Đạo Nhân'),
    v_recipient.id,
    COALESCE(NULLIF(trim(v_recipient.dao_hao), ''), left(trim(p_recipient_dao_hao), 40)),
    v_cat.item_id,
    v_cat.name,
    v_cat.rarity,
    COALESCE(p_asking_price, 0),
    left(trim(COALESCE(p_note, '')), 120)
  )
  RETURNING id INTO v_offer_id;

  RETURN jsonb_build_object(
    'ok', true,
    'offer_id', v_offer_id,
    'recipient_dao_hao', v_recipient.dao_hao,
    'revision', v_new_rev,
    'save_data', v_sd
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.mail_claim_all()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_banned boolean := false;
  v_save public.player_saves%ROWTYPE;
  v_sd jsonb;
  v_inv jsonb;
  v_lt integer;
  v_add_lt integer := 0;
  v_add_items jsonb := '[]'::jsonb;
  v_cnt integer := 0;
  v_new_rev integer;
  r record;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

  SELECT COALESCE(is_banned, false) INTO v_banned FROM public.profiles WHERE id = v_uid;
  IF COALESCE(v_banned, false) THEN
    RAISE EXCEPTION 'Tài khoản đang bị khóa, không thể nhận Hòm Thư.';
  END IF;

  SELECT * INTO v_save FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;
  IF NOT FOUND OR v_save.save_data IS NULL THEN
    RAISE EXCEPTION 'Chưa có bản lưu Cloud — hãy đồng bộ nhân vật trước.';
  END IF;

  v_sd := v_save.save_data;
  IF COALESCE((v_sd->>'isDead')::boolean, false) OR NOT COALESCE((v_sd->>'started')::boolean, false) THEN
    RAISE EXCEPTION 'Hãy tạo nhân vật mới & đang sống trước khi rút Hòm Thư.';
  END IF;

  FOR r IN
    SELECT id, linh_thach, items
    FROM public.player_mail
    WHERE user_id = v_uid AND claimed = false
    FOR UPDATE
  LOOP
    v_cnt := v_cnt + 1;
    v_add_lt := v_add_lt + GREATEST(0, COALESCE(r.linh_thach, 0));
    IF r.items IS NOT NULL AND jsonb_typeof(r.items) = 'array' THEN
      v_add_items := v_add_items || r.items;
    END IF;
    UPDATE public.player_mail SET claimed = true, claimed_at = now() WHERE id = r.id;
  END LOOP;

  IF v_cnt = 0 THEN
    RETURN jsonb_build_object('ok', true, 'claimed_count', 0, 'total_linh_thach', 0, 'total_items', 0);
  END IF;

  v_lt := GREATEST(0, COALESCE((v_sd->>'linhThach')::integer, 0)) + v_add_lt;
  v_inv := COALESCE(v_sd->'inventory', '[]'::jsonb) || v_add_items;
  v_sd := jsonb_set(v_sd, '{linhThach}', to_jsonb(v_lt), true);
  v_sd := jsonb_set(v_sd, '{inventory}', v_inv, true);
  v_new_rev := COALESCE(v_save.revision, 0) + 1;

  UPDATE public.player_saves
  SET save_data = v_sd, revision = v_new_rev, last_sync_at = now()
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'claimed_count', v_cnt,
    'total_linh_thach', v_add_lt,
    'total_items', jsonb_array_length(v_add_items),
    'revision', v_new_rev,
    'save_data', v_sd
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.market_cancel_listing(p_listing_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_banned boolean := false;
  v_listing public.market_listings%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

  SELECT COALESCE(is_banned, false) INTO v_banned FROM public.profiles WHERE id = v_uid;
  IF COALESCE(v_banned, false) THEN
    RAISE EXCEPTION 'Tài khoản đang bị khóa, không thể hủy tin đăng.';
  END IF;

  SELECT * INTO v_listing FROM public.market_listings WHERE id = p_listing_id FOR UPDATE;
  IF NOT FOUND OR v_listing.seller_id <> v_uid OR v_listing.status <> 'active' THEN
    RAISE EXCEPTION 'Tin đăng không tồn tại hoặc đã hoàn tất.';
  END IF;

  UPDATE public.market_listings
  SET status = 'cancelled', resolved_at = now()
  WHERE id = v_listing.id;

  INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
  VALUES (
    v_uid,
    'Vạn Bảo Lâu',
    'Hủy đăng bán: ' || v_listing.item_name,
    format('Đã rút [%s] khỏi Vạn Bảo Lâu và gửi vào Hòm Thư.', v_listing.item_name),
    0,
    jsonb_build_array(v_listing.item_id)
  );

  RETURN jsonb_build_object('ok', true, 'item_name', v_listing.item_name);
END;
$function$;

-- -----------------------------------------------------------------------------
-- 6. P1: Sửa lỗi 42703 (realm_index / branch_id không tồn tại trên leaderboard)
--    trong mark_player_dead_leaderboard(text) và sync_leaderboard_alive_guard()
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mark_player_dead_leaderboard(p_reason text DEFAULT 'Tọa hóa'::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_reason text := left(COALESCE(NULLIF(trim(p_reason), ''), 'Tọa hóa'), 160);
  v_prof public.profiles%ROWTYPE;
  v_lb public.leaderboard%ROWTYPE;
  v_save public.player_saves%ROWTYPE;
  v_realm_idx integer := 0;
  v_branch text := 'luyen-khi';
  v_dao_hao text := 'Vô Danh Đạo Nhân';
  v_raw_idx text;
  v_rev integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED');
  END IF;

  SELECT * INTO v_prof FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_lb FROM public.leaderboard WHERE user_id = v_uid;
  SELECT * INTO v_save FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;

  IF v_lb.user_id IS NOT NULL THEN
    v_dao_hao := COALESCE(NULLIF(trim(v_lb.dao_hao), ''), NULLIF(trim(v_prof.dao_hao), ''), 'Vô Danh Đạo Nhân');
    v_branch := COALESCE(NULLIF(trim(v_lb.branch), ''), 'luyen-khi');
    IF COALESCE(v_lb.realm_score, 0) >= 101 THEN
      v_realm_idx := GREATEST(0, LEAST(80, (((v_lb.realm_score / 100) - 1) * 9 + ((v_lb.realm_score % 100) - 1))::integer));
    END IF;
  END IF;

  -- Ưu tiên realmIndex / branchId chính xác từ player_saves nếu có
  IF v_save.save_data IS NOT NULL THEN
    v_raw_idx := NULLIF(TRIM(COALESCE(v_save.save_data->>'realmIndex', '')), '');
    IF v_raw_idx ~ '^[0-9]{1,3}$' THEN
      v_realm_idx := GREATEST(0, LEAST(80, v_raw_idx::integer));
    END IF;
    IF v_lb.user_id IS NULL THEN
      v_branch := COALESCE(
        NULLIF(TRIM(v_save.save_data->>'branch'), ''),
        NULLIF(TRIM(v_save.save_data->>'branchId'), ''),
        'luyen-khi'
      );
      v_dao_hao := COALESCE(NULLIF(trim(v_prof.dao_hao), ''), 'Vô Danh Đạo Nhân');
    END IF;
  END IF;

  IF v_branch NOT IN ('luyen-khi', 'luyen-the', 'quy-tu', 'kiem-tu') THEN
    v_branch := 'luyen-khi';
  END IF;

  -- Chỉ ghi Bia Mộ khi có mặt trên bảng xếp hạng và không bị khóa / không phải acc test
  IF v_lb.user_id IS NOT NULL
     AND NOT COALESCE(v_prof.is_banned, false)
     AND NOT COALESCE(v_prof.exclude_from_leaderboard, false) THEN
    INSERT INTO public.fallen_leaderboard (user_id, dao_hao, realm_index, branch_id, death_reason, died_at)
    VALUES (v_uid, v_dao_hao, v_realm_idx, v_branch, v_reason, now())
    ON CONFLICT (user_id) DO UPDATE
      SET dao_hao = EXCLUDED.dao_hao,
          realm_index = EXCLUDED.realm_index,
          branch_id = EXCLUDED.branch_id,
          death_reason = EXCLUDED.death_reason,
          died_at = EXCLUDED.died_at;
  END IF;

  DELETE FROM public.leaderboard WHERE user_id = v_uid;

  IF v_save.user_id IS NOT NULL THEN
    UPDATE public.player_saves
    SET save_data = jsonb_set(
          jsonb_set(COALESCE(save_data, '{}'::jsonb), '{isDead}', 'true'::jsonb, true),
          '{deathReason}', to_jsonb(v_reason), true
        ),
        revision = COALESCE(revision, 0) + 1,
        last_sync_at = now()
    WHERE user_id = v_uid
    RETURNING revision INTO v_rev;
  END IF;

  RETURN jsonb_build_object('ok', true, 'revision', COALESCE(v_rev, 0));
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_leaderboard_alive_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_realm_idx integer := 0;
  v_branch text := COALESCE(NULLIF(trim(NEW.branch), ''), 'luyen-khi');
  v_banned boolean := false;
  v_exclude boolean := false;
BEGIN
  IF COALESCE(NEW.is_dead, false) THEN
    SELECT COALESCE(is_banned, false), COALESCE(exclude_from_leaderboard, false)
      INTO v_banned, v_exclude
      FROM public.profiles
      WHERE id = NEW.user_id;

    IF COALESCE(NEW.realm_score, 0) >= 101 THEN
      v_realm_idx := GREATEST(0, LEAST(80, (((NEW.realm_score / 100) - 1) * 9 + ((NEW.realm_score % 100) - 1))::integer));
    END IF;
    IF v_branch NOT IN ('luyen-khi', 'luyen-the', 'quy-tu', 'kiem-tu') THEN
      v_branch := 'luyen-khi';
    END IF;

    IF NOT COALESCE(v_banned, false) AND NOT COALESCE(v_exclude, false) THEN
      INSERT INTO public.fallen_leaderboard (user_id, dao_hao, realm_index, branch_id, death_reason, died_at)
      VALUES (
        NEW.user_id,
        COALESCE(NULLIF(trim(NEW.dao_hao), ''), 'Vô Danh'),
        v_realm_idx,
        v_branch,
        left(COALESCE(NULLIF(trim(NEW.death_reason), ''), 'Tọa hóa'), 160),
        COALESCE(NEW.died_at, now())
      )
      ON CONFLICT (user_id) DO UPDATE
        SET dao_hao = EXCLUDED.dao_hao,
            realm_index = EXCLUDED.realm_index,
            branch_id = EXCLUDED.branch_id,
            death_reason = EXCLUDED.death_reason,
            died_at = EXCLUDED.died_at;
    END IF;

    DELETE FROM public.leaderboard WHERE user_id = NEW.user_id;
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$function$;

-- -----------------------------------------------------------------------------
-- 7. P1: Lọc tài khoản bị khóa/test ở get_fallen_leaderboard & get_leaderboard,
--    lọc is_active & mask metadata danh hiệu bí mật (is_secret) ở get_public_titles
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_fallen_leaderboard(p_limit integer DEFAULT 40)
RETURNS TABLE(
  user_id uuid,
  dao_hao text,
  realm_index integer,
  branch_id text,
  death_reason text,
  died_at timestamp with time zone
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT
    f.user_id,
    COALESCE(NULLIF(trim(f.dao_hao), ''), 'Vô Danh Đạo Nhân') AS dao_hao,
    COALESCE(f.realm_index, 0) AS realm_index,
    COALESCE(NULLIF(trim(f.branch_id), ''), 'luyen-khi') AS branch_id,
    COALESCE(NULLIF(trim(f.death_reason), ''), 'Tọa hóa giữa hư võng') AS death_reason,
    f.died_at
  FROM public.fallen_leaderboard f
  INNER JOIN public.profiles p ON p.id = f.user_id
  WHERE COALESCE(p.is_banned, false) = false
    AND COALESCE(p.exclude_from_leaderboard, false) = false
  ORDER BY f.died_at DESC NULLS LAST
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 40), 100));
$function$;

CREATE OR REPLACE FUNCTION public.get_leaderboard(
  p_sort_by text DEFAULT 'realm_score'::text,
  p_branch_filter text DEFAULT NULL::text,
  p_limit integer DEFAULT 50
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_safe_limit int := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_sort text := CASE WHEN p_sort_by = 'combat_power' THEN 'combat_power' ELSE 'realm_score' END;
  v_top jsonb;
  v_me jsonb := NULL;
BEGIN
  WITH ranked AS (
    SELECT l.user_id, l.dao_hao, l.branch, l.realm_score, l.combat_power, l.equipped_title_id, l.updated_at,
           ROW_NUMBER() OVER (
             ORDER BY
               CASE WHEN v_sort = 'combat_power' THEN l.combat_power ELSE l.realm_score END DESC,
               CASE WHEN v_sort = 'combat_power' THEN l.realm_score ELSE l.combat_power END DESC,
               l.updated_at ASC
           ) AS rank_pos
    FROM public.leaderboard l
    INNER JOIN public.profiles p ON p.id = l.user_id
    WHERE COALESCE(p.is_banned, false) = false
      AND COALESCE(p.exclude_from_leaderboard, false) = false
      AND (p_branch_filter IS NULL OR l.branch = p_branch_filter)
  )
  SELECT
    COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'rank', r.rank_pos, 'user_id', r.user_id, 'dao_hao', r.dao_hao, 'branch', r.branch,
      'realm_score', r.realm_score, 'combat_power', r.combat_power, 'equipped_title_id', r.equipped_title_id
    ) ORDER BY r.rank_pos ASC) FROM ranked r WHERE r.rank_pos <= v_safe_limit), '[]'::jsonb),
    (SELECT jsonb_build_object(
      'rank', r.rank_pos, 'user_id', r.user_id, 'dao_hao', r.dao_hao, 'branch', r.branch,
      'realm_score', r.realm_score, 'combat_power', r.combat_power, 'equipped_title_id', r.equipped_title_id
    ) FROM ranked r WHERE v_uid IS NOT NULL AND r.user_id = v_uid LIMIT 1)
  INTO v_top, v_me;

  RETURN jsonb_build_object('sort_by', v_sort, 'branch', p_branch_filter, 'top', v_top, 'me', v_me);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_public_titles()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
  WITH owned AS (
    SELECT ut.title_id
    FROM public.user_titles ut
    WHERE auth.uid() IS NOT NULL AND ut.user_id = auth.uid()
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', r.title_id,
      'name', NULLIF(trim(r.name), ''),
      'desc', CASE
        WHEN COALESCE(r.is_secret, false) AND o.title_id IS NULL
          THEN 'Danh hiệu ẩn — điều kiện mở khóa được giữ bí mật.'
        ELSE NULLIF(trim(r.description), '')
      END,
      'rarity', NULLIF(trim(r.rarity), ''),
      'color', NULLIF(trim(r.color), ''),
      'bg', NULLIF(trim(r.bg), ''),
      'border', NULLIF(trim(r.border), ''),
      'secret', COALESCE(r.is_secret, false),
      'is_manual_only', COALESCE(r.is_manual_only, false),
      'is_active', COALESCE(r.is_active, true),
      'min_realm_score', CASE
        WHEN COALESCE(r.is_secret, false) AND o.title_id IS NULL THEN NULL
        ELSE COALESCE(r.min_realm_score, 0)
      END,
      'min_combat_power', CASE
        WHEN COALESCE(r.is_secret, false) AND o.title_id IS NULL THEN NULL
        ELSE COALESCE(r.min_combat_power, 0)
      END,
      'required_branch', CASE
        WHEN COALESCE(r.is_secret, false) AND o.title_id IS NULL THEN NULL
        ELSE COALESCE(NULLIF(trim(r.required_branch), ''), NULLIF(trim(r.req_branch), ''))
      END,
      'requires_dao_gui', CASE
        WHEN COALESCE(r.is_secret, false) AND o.title_id IS NULL THEN false
        ELSE (COALESCE(r.requires_dao_gui, false) OR COALESCE(r.req_daogui, false))
      END
    ) ORDER BY r.updated_at DESC NULLS LAST, r.title_id ASC
  ), '[]'::jsonb)
  FROM public.title_rules r
  LEFT JOIN owned o ON o.title_id = r.title_id
  WHERE COALESCE(r.is_active, true) = true;
$function$;

-- -----------------------------------------------------------------------------
-- 8. P0/P1: Khóa quyền EXECUTE trên toàn bộ hàm nội bộ, trigger & RPC đăng nhập
--    * Các RPC SECURITY DEFINER nội bộ (market_*, trade_*, admin_*) chạy với
--      quyền owner (postgres) nên vẫn gọi _econ_assert_trader / _econ_expire_stale /
--      is_hvtd_admin bình thường sau khi thu hồi từ PUBLIC, anon, authenticated.
-- -----------------------------------------------------------------------------

-- 8a. P0 + Helper nội bộ + 5 Trigger SECURITY DEFINER: chặn tuyệt đối gọi trực tiếp
REVOKE ALL ON FUNCTION public._econ_assert_trader(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._econ_expire_stale() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._econ_is_soulbound(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._econ_remove_one_item(jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_hvtd_admin(uuid) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.guard_exempt_leaderboard_write() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_exempt_profiles_ban() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_exempt_server_firsts_write() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_leaderboard_alive_guard() FROM PUBLIC, anon, authenticated;

-- 8b. 9 RPC nghiệp vụ yêu cầu đăng nhập: chặn PUBLIC & anon, chỉ cấp authenticated
REVOKE ALL ON FUNCTION public.mail_claim_all() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mail_claim_all() TO authenticated;

REVOKE ALL ON FUNCTION public.market_buy_listing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.market_buy_listing(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.market_cancel_listing(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.market_cancel_listing(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.market_get_overview(text, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.market_get_overview(text, text, text, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.market_list_item(text, text, text, text, integer, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.market_list_item(text, text, text, text, integer, integer, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.redeem_giftcode(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_giftcode(text) TO authenticated;

REVOKE ALL ON FUNCTION public.trade_create_offer(text, text, text, text, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trade_create_offer(text, text, text, text, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.trade_respond_offer(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trade_respond_offer(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.mark_player_dead_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_player_dead_leaderboard(text) TO authenticated;

REVOKE ALL ON FUNCTION public.sync_player_save(jsonb, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_player_save(jsonb, integer, integer) TO authenticated;

-- 8c. Các RPC đọc công khai (UI Thiên Bảng / Bia Mộ / Danh Hiệu đọc cả trước đăng nhập)
REVOKE ALL ON FUNCTION public.get_leaderboard(text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text, text, integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_fallen_leaderboard(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_fallen_leaderboard(integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_public_titles() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_titles() TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 9. P2: Siết RLS & tối ưu InitPlan ((select auth.uid())) dựa trên audit client
--    Audit client (js/cloud-service.js, js/market-service.js, js/admin-dashboard.js):
--    - leaderboard: client CHỈ gọi RPC get_leaderboard -> khóa đọc trực tiếp anon.
--    - fallen_leaderboard: client gọi RPC get_fallen_leaderboard -> khóa đọc trực tiếp anon.
--    - user_titles: client CHỈ .from('user_titles').eq('user_id', uid) -> chỉ cho đọc dòng của chính mình.
--    - server_firsts: client .from('server_firsts').select('milestone_id, dao_hao, branch, realm_score, achieved_at')
--      (KHÔNG select user_id) -> dùng column-level GRANT để ẩn hoàn toàn cột user_id khỏi anon/authenticated.
--    - title_rules: chỉ cho đọc công khai các danh hiệu active & không bí mật (secret đi qua get_public_titles()).
-- -----------------------------------------------------------------------------

-- 9a. leaderboard: chỉ cho user tự đọc dòng của mình (BXH chung đi qua RPC get_leaderboard)
DROP POLICY IF EXISTS leaderboard_select_public ON public.leaderboard;
DROP POLICY IF EXISTS leaderboard_select_own ON public.leaderboard;
CREATE POLICY leaderboard_select_own ON public.leaderboard
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- 9b. fallen_leaderboard: chỉ cho user tự đọc dòng của mình (Bia Mộ chung đi qua RPC get_fallen_leaderboard)
DROP POLICY IF EXISTS fallen_leaderboard_public_read ON public.fallen_leaderboard;
DROP POLICY IF EXISTS fallen_leaderboard_select_own ON public.fallen_leaderboard;
CREATE POLICY fallen_leaderboard_select_own ON public.fallen_leaderboard
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- 9c. user_titles: chặn anon/người lạ quét toàn bộ danh hiệu + user_id của mọi người chơi
DROP POLICY IF EXISTS user_titles_select_public ON public.user_titles;
DROP POLICY IF EXISTS user_titles_select_own ON public.user_titles;
CREATE POLICY user_titles_select_own ON public.user_titles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- 9d. server_firsts: ẩn cột user_id khỏi REST API, giữ nguyên query client 5 cột công khai
REVOKE SELECT ON TABLE public.server_firsts FROM anon, authenticated;
GRANT SELECT (milestone_id, dao_hao, branch, realm_score, achieved_at)
  ON TABLE public.server_firsts TO anon, authenticated;
DROP POLICY IF EXISTS server_firsts_select_public ON public.server_firsts;
CREATE POLICY server_firsts_select_public ON public.server_firsts
  FOR SELECT TO anon, authenticated
  USING (true);

-- 9e. title_rules: không để lộ danh hiệu bí mật (is_secret = true) qua đọc bảng trực tiếp
DROP POLICY IF EXISTS title_rules_select_active ON public.title_rules;
CREATE POLICY title_rules_select_active ON public.title_rules
  FOR SELECT TO anon, authenticated
  USING (COALESCE(is_active, true) = true AND COALESCE(is_secret, false) = false);

-- 9f. Tối ưu (select auth.uid()) cho toàn bộ RLS policy còn lại
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS saves_select_own ON public.player_saves;
CREATE POLICY saves_select_own ON public.player_saves
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS read_own_mail ON public.player_mail;
CREATE POLICY read_own_mail ON public.player_mail
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS read_active_or_own_listings ON public.market_listings;
CREATE POLICY read_active_or_own_listings ON public.market_listings
  FOR SELECT TO authenticated
  USING (
    status = 'active'
    OR seller_id = (select auth.uid())
    OR buyer_id = (select auth.uid())
  );

DROP POLICY IF EXISTS read_own_trade_offers ON public.trade_offers;
CREATE POLICY read_own_trade_offers ON public.trade_offers
  FOR SELECT TO authenticated
  USING (
    sender_id = (select auth.uid())
    OR recipient_id = (select auth.uid())
  );

COMMIT;

-- =============================================================================
-- LƯU Ý THỦ CÔNG SAU KHI CHẠY MIGRATION (Supabase Dashboard):
--   * Bật "Leaked Password Protection" (HaveIBeenPwned):
--     Supabase Dashboard -> Authentication -> Sign In / Providers (hoặc Settings)
--     -> Password Security -> Enable "Prevent use of leaked passwords".
--   * Chạy lại Security Advisors sau khi áp migration để xác nhận sạch cảnh báo
--     0011_function_search_path_mutable, 0028_anon_security_definer_function_executable
--     (chỉ còn 3 RPC đọc công khai chủ đích) và auth_leaked_password_protection.
-- =============================================================================

/* =============================================================================
   ROLLBACK NHANH (chỉ chạy thủ công từng đoạn nếu cần hoàn tác khẩn cấp)
   =============================================================================
BEGIN;
-- Khôi phục quyền đọc bảng public cũ (không khuyến nghị trừ khi debug sự cố client cũ):
GRANT SELECT ON TABLE public.server_firsts TO anon, authenticated;
DROP POLICY IF EXISTS leaderboard_select_own ON public.leaderboard;
CREATE POLICY leaderboard_select_public ON public.leaderboard
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = leaderboard.user_id AND p.is_banned = false));
DROP POLICY IF EXISTS fallen_leaderboard_select_own ON public.fallen_leaderboard;
CREATE POLICY fallen_leaderboard_public_read ON public.fallen_leaderboard
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = fallen_leaderboard.user_id AND p.is_banned = false AND p.exclude_from_leaderboard = false));
DROP POLICY IF EXISTS user_titles_select_own ON public.user_titles;
CREATE POLICY user_titles_select_public ON public.user_titles
  FOR SELECT TO anon, authenticated
  USING (true);
ALTER TABLE public.leaderboard DROP CONSTRAINT IF EXISTS leaderboard_branch_check;
COMMIT;
============================================================================= */
