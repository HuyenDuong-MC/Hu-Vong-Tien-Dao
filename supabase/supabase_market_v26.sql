-- Hư Võng Tiên Đạo — Patch SQL v2.6.0
-- Hệ Thống Chợ Online (Vạn Bảo Lâu), Phiếu Giao Dịch P2P, Hòm Thư Ký Gửi & Admin Mail
-- Chạy 1 lần trên Supabase SQL Editor. An toàn 100% schema & save cũ.

CREATE TABLE IF NOT EXISTS public.market_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_dao_hao text NOT NULL,
  item_id text NOT NULL,
  item_name text NOT NULL,
  item_category text NOT NULL DEFAULT 'consumable',
  item_rarity text NOT NULL DEFAULT 'Phàm',
  price integer NOT NULL CHECK (price > 0 AND price <= 50000000),
  fee_paid integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'cancelled', 'expired')),
  buyer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_market_listings_active ON public.market_listings (status, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_market_listings_seller ON public.market_listings (seller_id, status);

CREATE TABLE IF NOT EXISTS public.trade_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_dao_hao text NOT NULL,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_dao_hao text NOT NULL,
  item_id text NOT NULL,
  item_name text NOT NULL,
  item_rarity text NOT NULL DEFAULT 'Phàm',
  asking_price integer NOT NULL DEFAULT 0 CHECK (asking_price >= 0 AND asking_price <= 50000000),
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_trade_offers_recipient ON public.trade_offers (recipient_id, status);
CREATE INDEX IF NOT EXISTS idx_trade_offers_sender ON public.trade_offers (sender_id, status);

CREATE TABLE IF NOT EXISTS public.player_mail (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_label text NOT NULL DEFAULT 'Vạn Bảo Lâu',
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  linh_thach integer NOT NULL DEFAULT 0 CHECK (linh_thach >= 0),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_player_mail_user ON public.player_mail (user_id, claimed, created_at DESC);

ALTER TABLE public.market_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_mail ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_active_or_own_listings" ON public.market_listings;
CREATE POLICY "read_active_or_own_listings"
  ON public.market_listings FOR SELECT TO authenticated
  USING (status = 'active' OR seller_id = auth.uid() OR buyer_id = auth.uid());

DROP POLICY IF EXISTS "read_own_trade_offers" ON public.trade_offers;
CREATE POLICY "read_own_trade_offers"
  ON public.trade_offers FOR SELECT TO authenticated
  USING (sender_id = auth.uid() OR recipient_id = auth.uid());

DROP POLICY IF EXISTS "read_own_mail" ON public.player_mail;
CREATE POLICY "read_own_mail"
  ON public.player_mail FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public._econ_remove_one_item(p_inv jsonb, p_item_id text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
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
$$;

CREATE OR REPLACE FUNCTION public._econ_is_soulbound(p_item_id text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(p_item_id, '') = ''
    OR p_item_id LIKE 'sm-%'
    OR p_item_id IN (
      'pb-dai-thien-luc-dao-quy',
      'pb-mat-na-dong-tien-tam-truc-loa',
      'vk-tam-to-xuong-song-kiem',
      'vp-huyet-hoan',
      'hoang-kim-quy-hap'
    );
$$;

CREATE OR REPLACE FUNCTION public._econ_assert_trader(p_uid uuid)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof public.profiles%ROWTYPE;
BEGIN
  IF p_uid IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập tài khoản.';
  END IF;
  SELECT * INTO v_prof FROM public.profiles WHERE id = p_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Chưa có hồ sơ tu sĩ trên server.';
  END IF;
  IF COALESCE(v_prof.is_banned, false) THEN
    RAISE EXCEPTION 'Tài khoản đang bị khóa, không thể giao dịch.';
  END IF;
  IF v_prof.role = 'admin' OR COALESCE(v_prof.exclude_from_leaderboard, false) THEN
    RAISE EXCEPTION 'Tài khoản Admin / Acc Test bị khóa khỏi Chợ Online & P2P để bảo vệ kinh tế server.';
  END IF;
  RETURN v_prof;
END;
$$;

CREATE OR REPLACE FUNCTION public._econ_expire_stale()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT id, seller_id, item_id, item_name
    FROM public.market_listings
    WHERE status = 'active' AND expires_at <= now()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.market_listings
    SET status = 'expired', resolved_at = now()
    WHERE id = r.id;

    INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
    VALUES (
      r.seller_id,
      'Vạn Bảo Lâu',
      'Hoàn trả vật phẩm hết hạn đăng bán',
      format('Vật phẩm [%s] đã hết hạn 48 giờ chưa có người mua và được hoàn về Hòm Thư.', r.item_name),
      0,
      jsonb_build_array(r.item_id)
    );
  END LOOP;

  FOR r IN
    SELECT id, sender_id, recipient_dao_hao, item_id, item_name
    FROM public.trade_offers
    WHERE status = 'pending' AND expires_at <= now()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.trade_offers
    SET status = 'expired', resolved_at = now()
    WHERE id = r.id;

    INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
    VALUES (
      r.sender_id,
      'Phiếu Giao Dịch P2P',
      'Hoàn trả phiếu giao dịch hết hạn',
      format('Phiếu gửi tới %s cho [%s] quá 24 giờ chưa phản hồi và đã hoàn về Hòm Thư.', r.recipient_dao_hao, r.item_name),
      0,
      jsonb_build_array(r.item_id)
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.market_get_overview(
  p_category text DEFAULT 'all',
  p_rarity text DEFAULT 'all',
  p_sort text DEFAULT 'newest',
  p_limit integer DEFAULT 40
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_listings jsonb;
  v_my_listings jsonb;
  v_offers_in jsonb;
  v_offers_out jsonb;
  v_mail jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  PERFORM public._econ_expire_stale();

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_listings
  FROM (
    SELECT id, seller_id, seller_dao_hao, item_id, item_name, item_category, item_rarity, price, created_at, expires_at
    FROM public.market_listings
    WHERE status = 'active'
      AND (COALESCE(p_category, 'all') = 'all' OR item_category = p_category)
      AND (COALESCE(p_rarity, 'all') = 'all' OR item_rarity = p_rarity)
    ORDER BY
      CASE WHEN p_sort = 'price_asc' THEN price END ASC NULLS LAST,
      CASE WHEN p_sort = 'price_desc' THEN price END DESC NULLS LAST,
      created_at DESC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 40), 60))
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_my_listings
  FROM (
    SELECT id, item_id, item_name, item_category, item_rarity, price, status, created_at, expires_at
    FROM public.market_listings
    WHERE seller_id = v_uid AND status = 'active'
    ORDER BY created_at DESC
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_offers_in
  FROM (
    SELECT id, sender_id, sender_dao_hao, item_id, item_name, item_rarity, asking_price, note, created_at, expires_at
    FROM public.trade_offers
    WHERE recipient_id = v_uid AND status = 'pending'
    ORDER BY created_at DESC
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_offers_out
  FROM (
    SELECT id, recipient_id, recipient_dao_hao, item_id, item_name, item_rarity, asking_price, note, created_at, expires_at
    FROM public.trade_offers
    WHERE sender_id = v_uid AND status = 'pending'
    ORDER BY created_at DESC
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_mail
  FROM (
    SELECT id, sender_label, title, body, linh_thach, items, created_at
    FROM public.player_mail
    WHERE user_id = v_uid AND claimed = false
    ORDER BY created_at DESC
    LIMIT 50
  ) t;

  RETURN jsonb_build_object(
    'listings', v_listings,
    'my_listings', v_my_listings,
    'offers_in', v_offers_in,
    'offers_out', v_offers_out,
    'mail', v_mail
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.market_get_overview(text, text, text, integer) TO authenticated;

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
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prof public.profiles%ROWTYPE;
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
BEGIN
  v_prof := public._econ_assert_trader(v_uid);
  PERFORM public._econ_expire_stale();

  IF public._econ_is_soulbound(p_item_id) THEN
    RAISE EXCEPTION 'Vật phẩm này bị khóa linh hồn (Soulbound), không thể đăng bán.';
  END IF;
  IF p_price < GREATEST(5, COALESCE(p_min_price, 5)) OR p_price > LEAST(50000000, COALESCE(p_max_price, 50000000)) THEN
    RAISE EXCEPTION 'Giá bán nằm ngoài khung biên độ cho phép (% – % Linh Thạch).', p_min_price, p_max_price;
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

  IF COALESCE(v_sd->'equipped'->>'weapon', '') = p_item_id OR COALESCE(v_sd->'equipped'->>'artifact', '') = p_item_id THEN
    RAISE EXCEPTION 'Hãy tháo trang bị này trước khi mang lên Vạn Bảo Lâu.';
  END IF;

  v_inv := COALESCE(v_sd->'inventory', '[]'::jsonb);
  v_new_inv := public._econ_remove_one_item(v_inv, p_item_id);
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
    p_item_id,
    COALESCE(NULLIF(trim(p_item_name), ''), p_item_id),
    COALESCE(NULLIF(trim(p_item_category), ''), 'consumable'),
    COALESCE(NULLIF(trim(p_item_rarity), ''), 'Phàm'),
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
$$;
GRANT EXECUTE ON FUNCTION public.market_list_item(text, text, text, text, integer, integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.market_buy_listing(p_listing_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_buyer_prof public.profiles%ROWTYPE;
  v_listing public.market_listings%ROWTYPE;
  v_save public.player_saves%ROWTYPE;
  v_sd jsonb;
  v_lt integer;
  v_realm_idx integer;
  v_seller_net integer;
  v_new_rev integer;
BEGIN
  v_buyer_prof := public._econ_assert_trader(v_uid);
  PERFORM public._econ_expire_stale();

  SELECT * INTO v_listing FROM public.market_listings WHERE id = p_listing_id FOR UPDATE;
  IF NOT FOUND OR v_listing.status <> 'active' OR v_listing.expires_at <= now() THEN
    RAISE EXCEPTION 'Vật phẩm đã có người mua hoặc đã hết hạn.';
  END IF;
  IF v_listing.seller_id = v_uid THEN
    RAISE EXCEPTION 'Không thể tự mua vật phẩm do chính mình đăng bán.';
  END IF;

  SELECT * INTO v_save FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;
  IF NOT FOUND OR v_save.save_data IS NULL THEN
    RAISE EXCEPTION 'Chưa có bản lưu Cloud.';
  END IF;

  v_sd := v_save.save_data;
  IF COALESCE((v_sd->>'isDead')::boolean, false) OR NOT COALESCE((v_sd->>'started')::boolean, false) THEN
    RAISE EXCEPTION 'Nhân vật cần đang sống mới có thể giao dịch.';
  END IF;

  v_realm_idx := COALESCE((v_sd->>'realmIndex')::integer, 0);
  IF v_realm_idx < 9 THEN
    RAISE EXCEPTION 'Vạn Bảo Lâu mở khóa từ Tầng 2 trở lên.';
  END IF;

  v_lt := GREATEST(0, COALESCE((v_sd->>'linhThach')::integer, 0));
  IF v_lt < v_listing.price THEN
    RAISE EXCEPTION 'Không đủ Linh Thạch (cần %, hiện có %).', v_listing.price, v_lt;
  END IF;

  v_sd := jsonb_set(v_sd, '{linhThach}', to_jsonb(v_lt - v_listing.price), true);
  v_new_rev := COALESCE(v_save.revision, 0) + 1;

  UPDATE public.player_saves
  SET save_data = v_sd, revision = v_new_rev, last_sync_at = now()
  WHERE user_id = v_uid;

  UPDATE public.market_listings
  SET status = 'sold', buyer_id = v_uid, resolved_at = now()
  WHERE id = v_listing.id;

  v_seller_net := GREATEST(1, floor(v_listing.price * 0.90)::integer);

  INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
  VALUES (
    v_uid,
    'Vạn Bảo Lâu',
    'Mua thành công: ' || v_listing.item_name,
    format('Đã mua [%s] từ %s với giá %s Linh Thạch.', v_listing.item_name, v_listing.seller_dao_hao, v_listing.price),
    0,
    jsonb_build_array(v_listing.item_id)
  );

  INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
  VALUES (
    v_listing.seller_id,
    'Vạn Bảo Lâu',
    'Bán thành công: ' || v_listing.item_name,
    format('%s đã mua [%s] giá %s Linh Thạch (trừ 10%% thuế sàn → nhận %s Linh Thạch).',
      COALESCE(NULLIF(trim(v_buyer_prof.dao_hao), ''), 'Đạo Hữu'),
      v_listing.item_name, v_listing.price, v_seller_net),
    v_seller_net,
    '[]'::jsonb
  );

  RETURN jsonb_build_object(
    'ok', true,
    'item_name', v_listing.item_name,
    'price', v_listing.price,
    'revision', v_new_rev,
    'save_data', v_sd
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.market_buy_listing(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.market_cancel_listing(p_listing_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_listing public.market_listings%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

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
$$;
GRANT EXECUTE ON FUNCTION public.market_cancel_listing(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.trade_create_offer(
  p_recipient_dao_hao text,
  p_item_id text,
  p_item_name text,
  p_item_rarity text,
  p_asking_price integer DEFAULT 0,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sender public.profiles%ROWTYPE;
  v_recipient public.profiles%ROWTYPE;
  v_save public.player_saves%ROWTYPE;
  v_sd jsonb;
  v_new_inv jsonb;
  v_pending_cnt integer;
  v_new_rev integer;
  v_offer_id uuid;
BEGIN
  v_sender := public._econ_assert_trader(v_uid);
  PERFORM public._econ_expire_stale();

  IF public._econ_is_soulbound(p_item_id) THEN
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
    RAISE EXCEPTION 'Không tìm thấy đạo hữu có Đạo Hiệu "%".', p_recipient_dao_hao;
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
  IF COALESCE(v_sd->'equipped'->>'weapon', '') = p_item_id OR COALESCE(v_sd->'equipped'->>'artifact', '') = p_item_id THEN
    RAISE EXCEPTION 'Hãy tháo trang bị trước khi gửi phiếu giao dịch.';
  END IF;

  v_new_inv := public._econ_remove_one_item(COALESCE(v_sd->'inventory', '[]'::jsonb), p_item_id);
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
    COALESCE(NULLIF(trim(v_recipient.dao_hao), ''), p_recipient_dao_hao),
    p_item_id,
    COALESCE(NULLIF(trim(p_item_name), ''), p_item_id),
    COALESCE(NULLIF(trim(p_item_rarity), ''), 'Phàm'),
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
$$;
GRANT EXECUTE ON FUNCTION public.trade_create_offer(text, text, text, text, integer, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.trade_respond_offer(
  p_offer_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_offer public.trade_offers%ROWTYPE;
  v_save public.player_saves%ROWTYPE;
  v_sd jsonb;
  v_lt integer;
  v_net integer;
  v_new_rev integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  PERFORM public._econ_expire_stale();

  SELECT * INTO v_offer FROM public.trade_offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND OR v_offer.status <> 'pending' OR v_offer.expires_at <= now() THEN
    RAISE EXCEPTION 'Phiếu giao dịch không tồn tại hoặc đã hết hạn.';
  END IF;

  IF p_action = 'cancel' THEN
    IF v_offer.sender_id <> v_uid THEN RAISE EXCEPTION 'Chỉ người gửi mới được hủy phiếu.'; END IF;
    UPDATE public.trade_offers SET status = 'cancelled', resolved_at = now() WHERE id = v_offer.id;
    INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
    VALUES (
      v_uid, 'Phiếu Giao Dịch P2P', 'Đã hủy phiếu: ' || v_offer.item_name,
      format('Hoàn trả [%s] về Hòm Thư.', v_offer.item_name), 0, jsonb_build_array(v_offer.item_id)
    );
    RETURN jsonb_build_object('ok', true, 'action', 'cancelled');
  END IF;

  IF p_action = 'decline' THEN
    IF v_offer.recipient_id <> v_uid THEN RAISE EXCEPTION 'Chỉ người nhận mới được từ chối phiếu.'; END IF;
    UPDATE public.trade_offers SET status = 'declined', resolved_at = now() WHERE id = v_offer.id;
    INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
    VALUES (
      v_offer.sender_id, 'Phiếu Giao Dịch P2P', 'Phiếu bị từ chối: ' || v_offer.item_name,
      format('%s đã từ chối phiếu giao dịch [%s] — vật phẩm được hoàn về Hòm Thư.', v_offer.recipient_dao_hao, v_offer.item_name),
      0, jsonb_build_array(v_offer.item_id)
    );
    RETURN jsonb_build_object('ok', true, 'action', 'declined');
  END IF;

  IF p_action = 'accept' THEN
    IF v_offer.recipient_id <> v_uid THEN RAISE EXCEPTION 'Chỉ người nhận mới được chấp nhận phiếu.'; END IF;
    PERFORM public._econ_assert_trader(v_uid);

    SELECT * INTO v_save FROM public.player_saves WHERE user_id = v_uid FOR UPDATE;
    IF NOT FOUND OR v_save.save_data IS NULL THEN RAISE EXCEPTION 'Chưa có bản lưu Cloud.'; END IF;

    v_sd := v_save.save_data;
    IF COALESCE((v_sd->>'isDead')::boolean, false) OR COALESCE((v_sd->>'realmIndex')::integer, 0) < 9 THEN
      RAISE EXCEPTION 'Cần đang sống và đạt Tầng 2 trở lên mới có thể nhận phiếu P2P.';
    END IF;

    v_lt := GREATEST(0, COALESCE((v_sd->>'linhThach')::integer, 0));
    IF v_lt < v_offer.asking_price THEN
      RAISE EXCEPTION 'Không đủ % Linh Thạch để thanh toán phiếu này.', v_offer.asking_price;
    END IF;

    v_sd := jsonb_set(v_sd, '{linhThach}', to_jsonb(v_lt - v_offer.asking_price), true);
    v_new_rev := COALESCE(v_save.revision, 0) + 1;

    UPDATE public.player_saves
    SET save_data = v_sd, revision = v_new_rev, last_sync_at = now()
    WHERE user_id = v_uid;

    UPDATE public.trade_offers SET status = 'accepted', resolved_at = now() WHERE id = v_offer.id;

    INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
    VALUES (
      v_uid, 'Phiếu Giao Dịch P2P', 'Nhận vật phẩm: ' || v_offer.item_name,
      format('Hoàn tất giao dịch [%s] với %s (%s Linh Thạch).', v_offer.item_name, v_offer.sender_dao_hao, v_offer.asking_price),
      0, jsonb_build_array(v_offer.item_id)
    );

    IF v_offer.asking_price > 0 THEN
      v_net := GREATEST(1, floor(v_offer.asking_price * 0.90)::integer);
      INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
      VALUES (
        v_offer.sender_id, 'Phiếu Giao Dịch P2P', 'Thanh toán thành công: ' || v_offer.item_name,
        format('%s đã nhận [%s] giá %s Linh Thạch (trừ 10%% thuế → nhận %s Linh Thạch).',
          v_offer.recipient_dao_hao, v_offer.item_name, v_offer.asking_price, v_net),
        v_net, '[]'::jsonb
      );
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'action', 'accepted',
      'revision', v_new_rev,
      'save_data', v_sd
    );
  END IF;

  RAISE EXCEPTION 'Hành động không hợp lệ.';
END;
$$;
GRANT EXECUTE ON FUNCTION public.trade_respond_offer(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.mail_claim_all()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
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
$$;
GRANT EXECUTE ON FUNCTION public.mail_claim_all() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_send_mail(
  p_target_id uuid,
  p_title text,
  p_body text DEFAULT '',
  p_linh_thach integer DEFAULT 0,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_is_admin boolean;
  v_mail_id uuid;
  v_items jsonb := CASE WHEN p_items IS NOT NULL AND jsonb_typeof(p_items) = 'array' THEN p_items ELSE '[]'::jsonb END;
  v_lt integer := GREATEST(0, COALESCE(p_linh_thach, 0));
BEGIN
  SELECT (role = 'admin') INTO v_is_admin FROM public.profiles WHERE id = v_admin;
  IF NOT COALESCE(v_is_admin, false) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF p_target_id IS NULL THEN
    RAISE EXCEPTION 'Thiếu UUID người nhận.';
  END IF;
  IF v_lt = 0 AND jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'Thư cần đính kèm ít nhất Linh Thạch hoặc 1 vật phẩm.';
  END IF;

  INSERT INTO public.player_mail (user_id, sender_label, title, body, linh_thach, items)
  VALUES (
    p_target_id,
    'Thiên Cơ Các (Đạo Chủ)',
    COALESCE(NULLIF(trim(p_title), ''), 'Thư Đền Bù Từ Thiên Cơ Các'),
    COALESCE(trim(p_body), ''),
    v_lt,
    v_items
  )
  RETURNING id INTO v_mail_id;

  INSERT INTO public.admin_audit_logs (admin_id, action, target_user_id, payload)
  VALUES (v_admin, 'send_mail', p_target_id, jsonb_build_object(
    'mail_id', v_mail_id, 'title', p_title, 'linh_thach', v_lt, 'items', v_items
  ));

  RETURN jsonb_build_object('ok', true, 'mail_id', v_mail_id);
END;
$$;
GRANT EXECUTE ON FUNCTION public.admin_send_mail(uuid, text, text, integer, jsonb) TO authenticated;
