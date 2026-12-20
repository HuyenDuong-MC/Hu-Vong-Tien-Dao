/*
 * js/admin-config.js — Cấu hình kết nối Supabase cho trang Admin riêng (admin.html)
 * CHỈ DÙNG ANON KEY (publishable key). TUYỆT ĐỐI KHÔNG ĐẶT service_role KEY Ở ĐÂY!
 * Nếu bạn đã có file cấu hình chung window.HVTD_SUPABASE_CONFIG, trang sẽ tự nhận.
 */
window.HVTD_ADMIN_CONFIG = Object.assign({
  supabaseUrl: (window.HVTD_SUPABASE_CONFIG && window.HVTD_SUPABASE_CONFIG.url) || "https://tdesnfsomscgynbglkwt.supabase.co",
  supabaseAnonKey: (window.HVTD_SUPABASE_CONFIG && window.HVTD_SUPABASE_CONFIG.anonKey) || "sb_publishable_twI85gfFnOhXNvE88CXCyw_sUC5Dc0O"
}, window.HVTD_ADMIN_CONFIG || {});
