-- Hư Võng Tiên Đạo — Patch SQL v2.5.1 (Miễn Anti-Cheat cho Acc Admin & Acc Test)
-- An toàn tuyệt đối: dùng Guard Trigger, KHÔNG ghi đè hàm sync_player_save cũ.
-- Chạy 1 lần trong Supabase SQL Editor.

-- 1. Mở khóa ngay cho các tài khoản Admin / Acc Test hiện có
UPDATE public.profiles
SET is_banned = false,
    ban_reason = NULL
WHERE role = 'admin'
   OR COALESCE(exclude_from_leaderboard, false) = true;

-- 2. Guard Trigger trên public.profiles: chặn anti-cheat tự khóa acc Admin hoặc Acc Test
CREATE OR REPLACE FUNCTION public.guard_exempt_profiles_ban()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'admin' OR COALESCE(NEW.exclude_from_leaderboard, false) = true THEN
    NEW.is_banned := false;
    NEW.ban_reason := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_exempt_profiles_ban ON public.profiles;
CREATE TRIGGER trg_guard_exempt_profiles_ban
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_exempt_profiles_ban();

-- 3. Guard Trigger trên public.leaderboard: bỏ qua ghi BXH nếu acc đang bật Miễn BXH (Acc Test)
CREATE OR REPLACE FUNCTION public.guard_exempt_leaderboard_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exclude boolean := false;
BEGIN
  SELECT COALESCE(exclude_from_leaderboard, false)
  INTO v_exclude
  FROM public.profiles
  WHERE id = NEW.user_id;

  IF v_exclude THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_exempt_leaderboard_write ON public.leaderboard;
CREATE TRIGGER trg_guard_exempt_leaderboard_write
  BEFORE INSERT OR UPDATE ON public.leaderboard
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_exempt_leaderboard_write();

-- Dọn sạch bản ghi BXH cũ (nếu có) của các acc đang bật Miễn BXH
DELETE FROM public.leaderboard l
USING public.profiles p
WHERE l.user_id = p.id
  AND COALESCE(p.exclude_from_leaderboard, false) = true;

-- 4. Guard Trigger trên public.server_firsts (chỉ gắn nếu bảng có cột user_id):
--    tránh Acc Test cướp mốc Độc Bản của người chơi thật
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'server_firsts'
      AND column_name = 'user_id'
  ) THEN
    CREATE OR REPLACE FUNCTION public.guard_exempt_server_firsts_write()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $fn$
    DECLARE
      v_exclude boolean := false;
    BEGIN
      IF NEW.user_id IS NULL THEN
        RETURN NEW;
      END IF;
      SELECT COALESCE(exclude_from_leaderboard, false)
      INTO v_exclude
      FROM public.profiles
      WHERE id = NEW.user_id;

      IF v_exclude THEN
        RETURN NULL;
      END IF;
      RETURN NEW;
    END;
    $fn$;

    DROP TRIGGER IF EXISTS trg_guard_exempt_server_firsts_write ON public.server_firsts;
    CREATE TRIGGER trg_guard_exempt_server_firsts_write
      BEFORE INSERT OR UPDATE ON public.server_firsts
      FOR EACH ROW
      EXECUTE FUNCTION public.guard_exempt_server_firsts_write();
  END IF;
END $$;
