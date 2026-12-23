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
    let linhThachApplied = false;

    const liveState =
      global.gameState && typeof global.gameState === "object"
        ? global.gameState
        : (typeof gameState !== "undefined" && gameState && typeof gameState === "object" ? gameState : state);

    if (liveState && typeof liveState === "object") {
      const rawAttr = Number(reward.freeAttrPoints);
      if (Number.isFinite(rawAttr) && rawAttr > 0) {
        const pts = Math.floor(rawAttr);
        liveState.freeAttrPoints = (Number(liveState.freeAttrPoints) || 0) + pts;
        summary.push(`+${pts} điểm thuộc tính`);
      }
      const rawXp = Number(reward.xp);
      if (Number.isFinite(rawXp) && rawXp > 0) {
        const xpGain = Math.floor(rawXp);
        liveState.xp = (Number(liveState.xp) || 0) + xpGain;
        summary.push(`+${xpGain} Tu Vi`);
      }
      const rawLt = Number(reward.linhThach ?? reward.linh_thach);
      if (Number.isFinite(rawLt) && rawLt > 0) {
        const ltGain = Math.floor(rawLt);
        if (typeof global.ECONOMY_HELPERS !== "undefined" && typeof global.ECONOMY_HELPERS.addLinhThach === "function") {
          global.ECONOMY_HELPERS.addLinhThach(liveState, ltGain);
        } else {
          const curLt = Number(liveState.linhThach);
          liveState.linhThach = (Number.isFinite(curLt) && curLt > 0 ? Math.floor(curLt) : 0) + ltGain;
        }
        linhThachApplied = true;
        summary.push(`+${ltGain.toLocaleString("vi-VN")} Linh Thạch`);
      }
      if (Array.isArray(reward.items) && reward.items.length) {
        if (!Array.isArray(liveState.inventory)) liveState.inventory = [];
        reward.items.forEach((id) => { if (typeof id === "string" && id) liveState.inventory.push(id); });
        summary.push(`${reward.items.length} vật phẩm`);
      }
      const titleId = typeof reward.titleId === "string" ? reward.titleId.trim() : "";
      if (titleId) {
        if (!Array.isArray(liveState.unlockedTitles)) liveState.unlockedTitles = [];
        if (!liveState.unlockedTitles.includes(titleId)) {
          liveState.unlockedTitles.push(titleId);
        }
        summary.push(`Danh hiệu [${titleId}]`);
      }
      if (typeof global.saveGameState === "function") global.saveGameState(liveState);
      if (typeof global.render === "function") global.render();
    }

    if (typeof logFn === "function") {
      logFn(`[Giftcode • ${data.code}] ${data.title}${summary.length ? `: nhận ${summary.join(", ")}.` : "."}`);
    }
    return { ok: true, data, summary, linhThachApplied, _linhThachApplied: linhThachApplied };
  }

  global.HVTD_GIFTCODE = { redeem };
})(typeof window !== "undefined" ? window : globalThis);
