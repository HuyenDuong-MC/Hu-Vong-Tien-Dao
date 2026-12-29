/* js/hv-utils.js — Tiện ích dùng chung thuần (nạp sớm trước mọi module UI) */
(function (global) {
  "use strict";

  function escHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const HV_UTILS = Object.freeze({
    escHtml
  });

  global.HV_UTILS = HV_UTILS;
})(typeof window !== "undefined" ? window : globalThis);
