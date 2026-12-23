/*
 * js/admin-config.js — Cấu hình kết nối Supabase cho trang Admin riêng (admin.html)
 * CHỈ DÙNG ANON KEY (publishable key). TUYỆT ĐỐI KHÔNG ĐẶT service_role KEY Ở ĐÂY!
 * Tự động đồng bộ từ SUPABASE_CONFIG (js/supabase-config.js) hoặc window.HVTD_SUPABASE_CONFIG.
 */
(function (global) {
  "use strict";
  const baseCfg =
    (typeof SUPABASE_CONFIG !== "undefined" && SUPABASE_CONFIG) ||
    global.SUPABASE_CONFIG ||
    global.HVTD_SUPABASE_CONFIG ||
    {};

  global.HVTD_ADMIN_CONFIG = Object.assign({
    supabaseUrl: baseCfg.url || "https://tdesnfsomscgynbglkwt.supabase.co",
    supabaseAnonKey: baseCfg.publishableKey || baseCfg.anonKey || "sb_publishable_twI85gfFnOhXNvE88CXCyw_sUC5Dc0O"
  }, global.HVTD_ADMIN_CONFIG || {});
})(typeof window !== "undefined" ? window : globalThis);
