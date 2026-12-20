/*
 * js/giftcode-client.js — Module gọn để người chơi nhập Giftcode từ game chính
 * Gọi: await HVTD_GIFTCODE.redeem(supabaseClient, "HUVONGBETA", gameState, addLog)
 */
(function (global) {
  "use strict";

  async function redeem(supabaseClient, rawCode, state, logFn) {
    if (!supabaseClient) return { ok: false, error: "Chưa kết nối máy chủ." };
    const code = String(rawCode || "").trim().toUpperCase();
    if (!code) return { ok: false, error: "Vui lòng nhập mã Giftcode." };

    const { data, error } = await supabaseClient.rpc("redeem_giftcode", { p_code: code });
    if (error) return { ok: false, error: error.message };
    if (!data || !data.ok) return { ok: false, error: (data && data.error) || "Không thể nhận mã." };

    const reward = data.reward_payload || {};
    const summary = [];

    if (state && typeof state === "object") {
      if (Number(reward.freeAttrPoints) > 0) {
        const pts = Math.floor(Number(reward.freeAttrPoints));
        state.freeAttrPoints = (Number(state.freeAttrPoints) || 0) + pts;
        summary.push(`+${pts} điểm thuộc tính`);
      }
      if (Number(reward.xp) > 0) {
        const xpGain = Math.floor(Number(reward.xp));
        state.xp = (Number(state.xp) || 0) + xpGain;
        summary.push(`+${xpGain} Tu Vi`);
      }
      if (Array.isArray(reward.items) && reward.items.length) {
        if (!Array.isArray(state.inventory)) state.inventory = [];
        reward.items.forEach((id) => { if (typeof id === "string" && id) state.inventory.push(id); });
        summary.push(`${reward.items.length} vật phẩm`);
      }
      if (reward.titleId) {
        summary.push(`Danh hiệu [${reward.titleId}]`);
      }
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      if (typeof global.render === "function") global.render();
    }

    if (typeof logFn === "function") {
      logFn(`[Giftcode • ${data.code}] ${data.title}${summary.length ? `: nhận ${summary.join(", ")}.` : "."}`);
    }
    return { ok: true, data, summary };
  }

  global.HVTD_GIFTCODE = { redeem };
})(typeof window !== "undefined" ? window : globalThis);
