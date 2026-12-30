-- =============================================================================
-- Hư Võng Tiên Đạo — Catalog Patch Draft v9.10.1 (Idempotent, CHƯA CHẠY LIVE)
-- =============================================================================
-- Đồng bộ đủ 37 dòng item_catalog bị lệch rarity, name hoặc min/max_market_price
-- sau đợt vá độ hiếm & swap 18 tên chéo Thánh <-> Thần v9.10.1:
--   * 5 mục đổi rarity (Phàm -> Huyền): herb-quy-dien-hoa, seed-quy-dien-hoa,
--     vp-cuong-huyet-dan, vp-ho-mach-linh-dan, vp-tay-tuy-dan
--   * 32 mục đổi khung giá (16 Thánh: 4600->2800, 16 Thần: 2800->4600),
--     trong đó 18 mục array-indexed đồng bộ luôn cột `name` sau swap Thánh <-> Thần.
-- Lưu ý: Chỉ chạy thủ công trên Supabase SQL Editor sau khi rà soát.
-- =============================================================================

BEGIN;

UPDATE public.item_catalog SET name = 'Thái Cổ Thần Ma Diễn Đạo Kinh', rarity = 'Thần', min_market_price = 3036, max_market_price = 26565, updated_at = now() WHERE item_id = 'cp-chutu-than';
UPDATE public.item_catalog SET name = 'Vạn Pháp Quy Tông Thánh Điển', rarity = 'Thánh', min_market_price = 1848, max_market_price = 16170, updated_at = now() WHERE item_id = 'cp-chutu-thanh';
UPDATE public.item_catalog SET name = 'Chu Tước Thần Viêm Quyết', rarity = 'Thần', min_market_price = 3036, max_market_price = 26565, updated_at = now() WHERE item_id = 'cp-khonghoa-than';
UPDATE public.item_catalog SET name = 'Thánh Hỏa Luyện Thiên Lục', rarity = 'Thánh', min_market_price = 1848, max_market_price = 16170, updated_at = now() WHERE item_id = 'cp-khonghoa-thanh';
UPDATE public.item_catalog SET name = 'Thần Thức Trảm Tà Bí Thuật', rarity = 'Thần', min_market_price = 3036, max_market_price = 26565, updated_at = now() WHERE item_id = 'cp-phutro-than';
UPDATE public.item_catalog SET name = 'Bất Động Minh Vương Thánh Ấn', rarity = 'Thánh', min_market_price = 1848, max_market_price = 16170, updated_at = now() WHERE item_id = 'cp-phutro-thanh';
UPDATE public.item_catalog SET name = 'Thần Huyết Bất Hoại Đan', rarity = 'Thần', min_market_price = 2116, max_market_price = 18515, updated_at = now() WHERE item_id = 'dan-homenh-than';
UPDATE public.item_catalog SET name = 'Thánh Thể Tái Tạo Đan', rarity = 'Thánh', min_market_price = 1288, max_market_price = 11270, updated_at = now() WHERE item_id = 'dan-homenh-thanh';
UPDATE public.item_catalog SET name = 'Thần Thức Trấn Ma Đan', rarity = 'Thần', min_market_price = 2116, max_market_price = 18515, updated_at = now() WHERE item_id = 'dan-tinhhon-than';
UPDATE public.item_catalog SET name = 'Thánh Quang Tịnh Thế Đan', rarity = 'Thánh', min_market_price = 1288, max_market_price = 11270, updated_at = now() WHERE item_id = 'dan-tinhhon-thanh';
UPDATE public.item_catalog SET name = 'Thần Cương Ngộ Đạo Đan', rarity = 'Thần', min_market_price = 2116, max_market_price = 18515, updated_at = now() WHERE item_id = 'dan-tuvi-than';
UPDATE public.item_catalog SET name = 'Thánh Nguyên Vô Cực Đan', rarity = 'Thánh', min_market_price = 1288, max_market_price = 11270, updated_at = now() WHERE item_id = 'dan-tuvi-thanh';
UPDATE public.item_catalog SET name = 'Hạt Chu Tước Thần Viêm Thảo', rarity = 'Thần', min_market_price = 1325, max_market_price = 11592, updated_at = now() WHERE item_id = 'hat-than';
UPDATE public.item_catalog SET name = 'Hạt Bàn Đào Thánh Căn', rarity = 'Thánh', min_market_price = 806, max_market_price = 7056, updated_at = now() WHERE item_id = 'hat-thanh';
UPDATE public.item_catalog SET rarity = 'Huyền', min_market_price = 367, max_market_price = 3213, updated_at = now() WHERE item_id = 'herb-quy-dien-hoa';
UPDATE public.item_catalog SET name = 'Chu Tước Thần Hỏa Đỉnh', rarity = 'Thần', min_market_price = 3404, max_market_price = 29785, updated_at = now() WHERE item_id = 'lo-luyen-dan-than';
UPDATE public.item_catalog SET name = 'Càn Khôn Thánh Đan Lô', rarity = 'Thánh', min_market_price = 2072, max_market_price = 18130, updated_at = now() WHERE item_id = 'lo-luyen-dan-thanh';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 2852, max_market_price = 24955, updated_at = now() WHERE item_id = 'pb-an-kiem-de-chi-ton';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1736, max_market_price = 15190, updated_at = now() WHERE item_id = 'pb-giap-kiem-thanh-tran-vuc';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1736, max_market_price = 15190, updated_at = now() WHERE item_id = 'pb-lk-hon-thien-linh-bi';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1736, max_market_price = 15190, updated_at = now() WHERE item_id = 'pb-quy-di-tien-mat';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 2852, max_market_price = 24955, updated_at = now() WHERE item_id = 'pb-quy-phuc-sinh-thien-an';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1736, max_market_price = 15190, updated_at = now() WHERE item_id = 'pb-tang-vuc-thanh-cot-an';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1736, max_market_price = 15190, updated_at = now() WHERE item_id = 'pb-the-bat-hoai-thanh-giap';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 2852, max_market_price = 24955, updated_at = now() WHERE item_id = 'pb-the-vo-cuc-than-thap';
UPDATE public.item_catalog SET rarity = 'Huyền', min_market_price = 196, max_market_price = 1715, updated_at = now() WHERE item_id = 'seed-quy-dien-hoa';
UPDATE public.item_catalog SET name = 'Chu Tước Thần Viêm Thảo', rarity = 'Thần', min_market_price = 2300, max_market_price = 20125, updated_at = now() WHERE item_id = 'thao-than';
UPDATE public.item_catalog SET name = 'Bàn Đào Thánh Căn', rarity = 'Thánh', min_market_price = 1400, max_market_price = 12250, updated_at = now() WHERE item_id = 'thao-thanh';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1624, max_market_price = 14210, updated_at = now() WHERE item_id = 'vk-kiem-thai-hu-trao-phong';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 2668, max_market_price = 23345, updated_at = now() WHERE item_id = 'vk-kiem-vinh-hang-chao-nhat';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 2668, max_market_price = 23345, updated_at = now() WHERE item_id = 'vk-lk-hon-nguyen-ho-phap-ban';
UPDATE public.item_catalog SET rarity = 'Thánh', min_market_price = 1624, max_market_price = 14210, updated_at = now() WHERE item_id = 'vk-lk-thuong-khung-dan-dinh';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 2668, max_market_price = 23345, updated_at = now() WHERE item_id = 'vk-thien-ngoai-than-khuyet';
UPDATE public.item_catalog SET rarity = 'Huyền', min_market_price = 272, max_market_price = 2380, updated_at = now() WHERE item_id = 'vp-cuong-huyet-dan';
UPDATE public.item_catalog SET rarity = 'Huyền', min_market_price = 60, max_market_price = 525, updated_at = now() WHERE item_id = 'vp-ho-mach-linh-dan';
UPDATE public.item_catalog SET rarity = 'Huyền', min_market_price = 168, max_market_price = 1470, updated_at = now() WHERE item_id = 'vp-tay-tuy-dan';
UPDATE public.item_catalog SET rarity = 'Thần', min_market_price = 1840, max_market_price = 16100, updated_at = now() WHERE item_id = 'vp-thien-tang-huyen-tinh';

COMMIT;
