/*
 * js/asset-manifest.js — Bản Đồ Tài Nguyên Ảnh & Fallback An Toàn (v3.1.0)
 * Quản lý đường dẫn ảnh theo nhóm (flames, ...) kèm onerror fallback sang biểu tượng CSS/emoji,
 * tránh hiện ảnh vỡ khi chưa bổ sung file ảnh tĩnh.
 */
(function (global) {
  "use strict";

  const GROUPS = Object.freeze({
    flames: Object.freeze({
      "u-minh-quy-hoa": {
        path: "assets/flames/u-minh-quy-hoa.webp",
        available: false,
        emoji: "👻",
        color: "#818cf8",
        bg: "rgba(49, 46, 129, 0.45)",
        label: "U Minh Quỷ Hỏa"
      },
      "huyet-diem-thi-tam": {
        path: "assets/flames/huyet-diem-thi-tam.webp",
        available: false,
        emoji: "◆",
        color: "#f87171",
        bg: "rgba(153, 27, 27, 0.48)",
        label: "Huyết Diễm Thi Tâm"
      },
      "hu-vong-lanh-hoa": {
        path: "assets/flames/hu-vong-lanh-hoa.webp",
        available: false,
        emoji: "❄️",
        color: "#38bdf8",
        bg: "rgba(12, 74, 110, 0.48)",
        label: "Hư Võng Lãnh Hỏa"
      },
      "chu-tuoc-tan-viem": {
        path: "assets/flames/chu-tuoc-tan-viem.webp",
        available: false,
        emoji: "🔥",
        color: "#fb923c",
        bg: "rgba(154, 52, 18, 0.48)",
        label: "Chu Tước Tàn Viêm"
      },
      "hon-don-thanh-hoa": {
        path: "assets/flames/hon-don-thanh-hoa.webp",
        available: false,
        emoji: "✴️",
        color: "#fde047",
        bg: "rgba(133, 77, 14, 0.52)",
        label: "Hỗn Độn Thánh Hỏa"
      }
    })
  });

  function esc(v) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") {
      return global.HV_UTILS.escHtml(v);
    }
    return String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function getEntry(group, key) {
    const g = GROUPS[group];
    return (g && key && g[key]) ? g[key] : null;
  }

  function getPath(group, key) {
    const entry = getEntry(group, key);
    return (entry && entry.available !== false) ? entry.path : "";
  }

  function renderIconHtml(group, key, opts = {}) {
    const entry = getEntry(group, key) || {
      path: "",
      available: false,
      emoji: "🔥",
      color: "#fb923c",
      bg: "rgba(154, 52, 18, 0.4)",
      label: String(key || "")
    };
    const size = Math.max(18, Math.floor(Number(opts.size) || 28));
    const cls = opts.className ? ` ${esc(opts.className)}` : "";
    const fallbackStyle = `width:${size}px;height:${size}px;color:${entry.color};background:${entry.bg};border:1px solid ${entry.color};`;
    const hasImg = Boolean(entry.path && entry.available !== false);
    const imgHtml = hasImg
      ? `<img class="hv-asset-img" src="${esc(entry.path)}" alt="${esc(entry.label)}" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';" />`
      : "";
    const fbDisplay = hasImg ? "display:none;" : "display:inline-flex;";
    return `<span class="hv-asset-thumb${cls}" style="width:${size}px;height:${size}px;">${imgHtml}<span class="hv-asset-fallback" style="${fbDisplay}${fallbackStyle}" aria-hidden="true">${entry.emoji}</span></span>`;
  }

  const ASSET_MANIFEST = Object.freeze({
    version: "3.1.0",
    groups: GROUPS,
    getEntry,
    getPath,
    renderIconHtml
  });

  global.ASSET_MANIFEST = ASSET_MANIFEST;
})(typeof window !== "undefined" ? window : globalThis);
