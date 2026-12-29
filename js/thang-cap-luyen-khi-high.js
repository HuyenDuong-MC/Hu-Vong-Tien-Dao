/*
 * js/thang-cap-luyen-khi-high.js — 9 Cảnh Thăng Cấp Hybrid Nhánh Luyện Khí T5–T9 & Đạo Quỷ T6–T9 (v2.7.0)
 * Kiến trúc Data-Driven chạy trực tiếp trên lõi THANG_CAP_HYBRID (WebGL + GPU Particles 12 Linh Căn + Minigame + Dynamic Title):
 *  - T5 Nguyên Anh (`nguyen-anh`): phản chiếu đúng 6 phẩm Kim Đan từ T4 ở vỏ đan nứt vỡ -> hóa Nguyên Anh sơ sinh
 *  - T6 Hóa Thần (`hoa-than`) & Đạo Quỷ (`dao-quy-hoa-than`): Pháp Tướng Thanh Ngọc / Quỷ Tướng Khai Nhãn Chu Sa
 *  - T7 Luyện Hư (`luyen-hu`) & Đạo Quỷ (`dao-quy-luyen-hu`): Xé Hư Quy Nguyên / Hư Võng Thôn Phệ + Xúc Tu Hắc Mực
 *  - T8 Đại Thừa (`dai-thua`) & Đạo Quỷ (`dao-quy-dai-thua`): Cửu Chuyển Đạo Văn / Phúc Sinh Huyết Nguyệt & Tế Đàn
 *  - T9 Độ Kiếp (`do-kiep`) & Đạo Quỷ (`dao-quy-do-kiep`): Cửu Trọng Thiên Lôi & Quang Môn / Nghịch Thiên Xé Kiếp & Mặt Nạ Đạo Quỷ
 *  - Kèm LUYEN_KHI_CUTSCENE_PREVIEW cho tài khoản Admin xem thử đủ 12 cảnh Luyện Khí + 12 Linh Căn
 */
(function (global) {
  "use strict";
  const CORE = global.THANG_CAP_HYBRID;
  if (!CORE) return;

  // 17 huyệt đạo căn chuẩn theo tỉ lệ 9:16 của model gốc 14776.webp (Đan Điền yTop ≈ 0.585 -> uv.y ≈ 0.415)
  const STD_ACUPOINTS = [
    [0.500, 0.320, 0], [0.500, 0.372, 0], [0.265, 0.555, 0], [0.735, 0.555, 0], [0.325, 0.605, 0], [0.675, 0.605, 0],
    [0.500, 0.435, 1], [0.402, 0.458, 1], [0.598, 0.458, 1], [0.395, 0.620, 1], [0.605, 0.620, 1],
    [0.500, 0.505, 2], [0.352, 0.520, 2], [0.648, 0.520, 2], [0.500, 0.585, 2],
    [0.335, 0.548, 3], [0.665, 0.548, 3]
  ];
  // Biến thể thấp hơn cho Nguyên Anh MP4 (Đan Điền yTop ≈ 0.640 -> uv.y ≈ 0.360)
  const NGUYEN_ANH_ACUPOINTS = STD_ACUPOINTS.map(([x, y, w]) => [x, Number((y + 0.055).toFixed(3)), w]);
  // Biến thể ngồi thấp hơn cho Hóa Thần & Luyện Hư MP4 (Đan Điền yTop ≈ 0.670 -> uv.y ≈ 0.330)
  const LOW_SEAT_ACUPOINTS = STD_ACUPOINTS.map(([x, y, w]) => [x, Number((y + 0.080).toFixed(3)), w]);

  function rgbStr(arr, alpha) {
    const r = Math.round((arr[0] || 0) * 255);
    const g = Math.round((arr[1] || 0) * 255);
    const b = Math.round((arr[2] || 0) * 255);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  // -------------------------------------------------------------------------
  // BỘ DỰNG NỀN NGHỆ THUẬT 2K PROCEDURAL (khi chưa có ảnh riêng trong assets/cutscenes)
  // -------------------------------------------------------------------------
  function drawProceduralBackdrop(ctx, w, h, cfg) {
    const pal = cfg.backdrop || {};
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, pal.top || "#071020");
    bg.addColorStop(0.42, pal.mid || "#0a1728");
    bg.addColorStop(0.74, pal.low || "#060d18");
    bg.addColorStop(1.0, "#04070d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Hào quang trung tâm sau lưng tu sĩ
    const cy = h * 0.41;
    const rad = ctx.createRadialGradient(w * 0.5, cy, w * 0.04, w * 0.5, cy, w * 0.62);
    rad.addColorStop(0.0, pal.halo0 || "rgba(92,225,230,0.42)");
    rad.addColorStop(0.45, pal.halo1 || "rgba(246,207,107,0.16)");
    rad.addColorStop(1.0, "rgba(4,7,13,0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h * 0.80);

    // Mây / sương tầng trời phía trên
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const mx = w * (0.12 + i * 0.16);
      const my = h * (0.11 + (i % 2) * 0.05);
      const cg = ctx.createRadialGradient(mx, my, 12, mx, my, w * 0.24);
      cg.addColorStop(0, pal.cloud || "rgba(56,189,248,0.12)");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, w, h * 0.35);
    }
    ctx.restore();

    // Đài Bát Quái dưới chân tu sĩ (khớp tọa độ baguaArt {0.5, 0.275} -> y = 1 - 0.275 = 0.725)
    const bx = w * 0.50;
    const by = h * 0.725;
    ctx.save();
    const altarGrad = ctx.createRadialGradient(bx, by, 10, bx, by, w * 0.46);
    altarGrad.addColorStop(0, pal.altar0 || "rgba(246,207,107,0.30)");
    altarGrad.addColorStop(0.6, pal.altar1 || "rgba(56,189,248,0.10)");
    altarGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = altarGrad;
    ctx.beginPath();
    ctx.ellipse(bx, by, w * 0.45, h * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pal.ring || "rgba(246,207,107,0.45)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(bx, by, w * 0.42, h * 0.102, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.ringInner || "rgba(92,225,230,0.42)";
    ctx.beginPath();
    ctx.ellipse(bx, by, w * 0.31, h * 0.072, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 8 vạch Bát Quái trên đài
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * w * 0.31, by + Math.sin(a) * h * 0.072);
      ctx.lineTo(bx + Math.cos(a) * w * 0.42, by + Math.sin(a) * h * 0.102);
      ctx.stroke();
    }
    ctx.restore();

    // Bóng tu sĩ ngồi thiền (từ assets/nguoi-thien.webp nếu tải xong)
    if (cfg.figImg) {
      const fw = w * 0.60;
      const fh = fw * (cfg.figImg.naturalHeight / Math.max(1, cfg.figImg.naturalWidth));
      const fx = (w - fw) * 0.5;
      const fy = h * 0.545 - fh * 0.44;
      ctx.save();
      ctx.shadowColor = pal.figGlow || "rgba(246,207,107,0.85)";
      ctx.shadowBlur = 32;
      ctx.drawImage(cfg.figImg, fx, fy, fw, fh);
      ctx.restore();
    }

    // Dải tối sạch 25% đáy để Tiêu Đề Ánh Kim nổi bật tuyệt đối
    const bot = ctx.createLinearGradient(0, h * 0.70, 0, h);
    bot.addColorStop(0.0, "rgba(4,7,13,0)");
    bot.addColorStop(0.38, "rgba(4,7,13,0.82)");
    bot.addColorStop(1.0, "rgba(4,7,13,0.98)");
    ctx.fillStyle = bot;
    ctx.fillRect(0, h * 0.70, w, h * 0.30);
  }

  // Vẽ hình bóng Nguyên Anh sơ sinh ngồi thiền tỏa hào quang
  function drawNascentSoulSilhouette(ctx, cx, cy, s, coreCol, glowCol, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = s * 0.8;
    ctx.fillStyle = coreCol;

    // Đầu
    ctx.beginPath();
    ctx.arc(0, -s * 0.44, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    // Vòng hào quang sau đầu Nguyên Anh
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = Math.max(1.8, s * 0.045);
    ctx.beginPath();
    ctx.arc(0, -s * 0.44, s * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    // Thân + tư thế xếp bằng
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.quadraticCurveTo(s * 0.34, -s * 0.05, s * 0.46, s * 0.38);
    ctx.quadraticCurveTo(0, s * 0.52, -s * 0.46, s * 0.38);
    ctx.quadraticCurveTo(-s * 0.34, -s * 0.05, 0, -s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Vẽ vòng bát quái / đạo văn xoay 2D sắc nét
  function drawDaoRing(ctx, cx, cy, r, sides, rot, color, lineW, alpha, dashed) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    if (dashed) ctx.setLineDash([r * 0.12, r * 0.07]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (sides >= 3) {
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = (Math.PI * 2 * i) / sides;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 1. TẦNG 5: NGUYÊN ANH — PHÁ ĐAN KHAI ANH (Phản chiếu 6 Phẩm Kim Đan từ T4!)
  // =========================================================================
  const NGUYEN_ANH_SHELL_COLORS = {
    "default":   { shell: "#f6cf6b", crack: "#fff8d6", soul: "#fef08a", glow: "#f59e0b", tag: "Kim Đan Chuẩn phá vỏ" },
    "nhan-dao":  { shell: "#fde047", crack: "#fefce8", soul: "#fef08a", glow: "#eab308", tag: "Nhân Đạo Kim Đan phá vỏ" },
    "dia-dao":   { shell: "#f59e0b", crack: "#fef3c7", soul: "#fde68a", glow: "#d97706", tag: "Địa Đạo Kim Đan phá vỏ" },
    "thien-dao": { shell: "#fef08a", crack: "#ffffff", soul: "#ffffff", glow: "#38bdf8", tag: "Thiên Đạo Kim Đan phá vỏ" },
    "quy-di":    { shell: "#9f1239", crack: "#fb7185", soul: "#fecdd3", glow: "#e11d48", tag: "Quỷ Dị Kim Đan phá vỏ" },
    "me-vong":   { shell: "#0e7490", crack: "#22d3ee", soul: "#f43f5e", glow: "#22d3ee", tag: "Mê Võng Kim Đan phá vỏ" }
  };

  const NGUYEN_ANH_GRADES = {};
  Object.keys(NGUYEN_ANH_SHELL_COLORS).forEach((gid) => {
    const info = NGUYEN_ANH_SHELL_COLORS[gid];
    const isDark = gid === "quy-di" || gid === "me-vong";
    NGUYEN_ANH_GRADES[gid] = {
      superTitle: "PHÁ ĐAN THÀNH ANH",
      title: "Nguyên Anh",
      subtitle: `${info.tag} — Nguyên Anh sơ sinh ngự Đan Điền.`,
      titleColors: isDark ? ["#ffe4e6", "#fb7185", "#9f1239"] : ["#ffffff", "#7dd3fc", "#f59e0b"],
      titleGlow: isDark ? "rgba(225,29,72,0.88)" : "rgba(56,189,248,0.88)",
      eclipseMode: gid === "quy-di",
      glitchMode: gid === "me-vong",
      heavenBeam: gid === "thien-dao",
      bellBaseHz: isDark ? 69.3 : 87.31
    };
  });

  CORE.registerScene("nguyen-anh", {
    videoUrl: "assets/cutscenes/nguyen-anh.mp4",
    fallbackArtUrl: "assets/cutscenes/nguyen-anh-fallback-art.webp",
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 8.8,
    climaxT: 5.45,
    skipAllowT: 7.05,
    bellBaseHz: 87.31,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.360 },
    dantianArt: { x: 0.500, y: 0.450 },
    baguaVid:   { x: 0.500, y: 0.165 },
    baguaArt:   { x: 0.500, y: 0.270 },
    vortex:     { x: 0.500, y: 0.900 },
    pillar: true,
    particleScale: 1.25,
    taintVariant: true,
    taintThreshold: 40,
    defaultRewardMaxBonus: 6,
    defaultRewardCoreBonus: 6,
    defaultPerfectCoreBonus: 10,
    gradeStyles: NGUYEN_ANH_GRADES,
    minigame: {
      type: "multi-parry",
      start: 1.00,
      end: 5.05,
      waves: [1.85, 3.05, 4.25],
      approachDur: 1.00,
      parryWindow: 0.31,
      minHits: 2,
      passLabel: "PHÁ ĐAN KHAI ANH",
      perfectLabel: "VIÊN MÃN NGUYÊN ANH (3/3)",
      hitToastPrefix: "✦ Phá Đan xung lực",
      missWaveToast: "Lệch nhịp phá đan!",
      failToastPrefix: "Vỏ Đan chưa vỡ",
      failToastSuffix: "Nguyên Anh chấn động",
      hintText: "✦ Phá Đan Khai Anh • Chạm đúng 3 nhịp xung lực làm nứt vỏ Kim Đan! ✦"
    },
    acupoints: NGUYEN_ANH_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      const sh = NGUYEN_ANH_SHELL_COLORS[env.gradeId] || NGUYEN_ANH_SHELL_COLORS["default"];
      const dark = env.gradeId === "quy-di" || env.gradeId === "me-vong";
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: dark ? "#14060d" : "#071326",
          mid: dark ? "#1c0a16" : "#0c2238",
          halo0: dark ? "rgba(225,29,72,0.38)" : "rgba(56,189,248,0.38)",
          halo1: dark ? "rgba(168,85,247,0.18)" : "rgba(250,204,21,0.20)",
          figGlow: sh.glow,
          ring: dark ? "rgba(251,113,133,0.48)" : "rgba(250,204,21,0.48)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const sh = NGUYEN_ANH_SHELL_COLORS[env.gradeId] || NGUYEN_ANH_SHELL_COLORS["default"];
      const pre = Math.min(1, env.t / env.climaxT);
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 1.1) : 0;
      const rCore = w * 0.088;

      if (!env.useVideo && after < 0.85) {
        // Vỏ Kim Đan rạn nứt dần theo tiến độ -> vỡ thành mảnh khi climax (chỉ vẽ khi chạy fallback ảnh tĩnh)
        const crackProg = Math.min(1, Math.max(0, (pre - 0.18) / 0.82));
        const shardSpread = after * w * 0.24;
        const shellAlpha = 1 - after * 1.15;
        if (shellAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = shellAlpha;
          for (let i = 0; i < 6; i++) {
            const a0 = (Math.PI * 2 * i) / 6;
            const a1 = a0 + Math.PI / 3;
            const am = (a0 + a1) * 0.5;
            const sx = env.cxCore + Math.cos(am) * shardSpread;
            const sy = env.cyCore + Math.sin(am) * shardSpread;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.arc(sx, sy, rCore, a0 + 0.04 * crackProg, a1 - 0.04 * crackProg);
            ctx.closePath();
            ctx.fillStyle = sh.shell;
            ctx.fill();
            ctx.strokeStyle = sh.crack;
            ctx.lineWidth = Math.max(2, w * 0.005 * (0.4 + crackProg));
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Vòng đạo ấn xoay quanh Nguyên Anh (chỉ vẽ bóng 2D khi dùng fallback; khi có video MP4 giữ vòng quang mảnh)
      if (after > 0.05) {
        const riseY = env.cyCore - after * h * 0.028 + Math.sin(env.runTime * 3.2) * h * 0.006;
        drawDaoRing(ctx, env.cxCore, riseY, w * 0.135, 6, env.runTime * 0.7, sh.glow, Math.max(2, w * 0.004), after * (env.useVideo ? 0.55 : 0.75), true);
        if (!env.useVideo) {
          drawNascentSoulSilhouette(ctx, env.cxCore, riseY, w * 0.115 * (0.7 + 0.3 * after), sh.soul, sh.glow, after);
        }
      }
    }
  });

  // =========================================================================
  // 2. TẦNG 6 CHÍNH ĐẠO: HÓA THẦN — PHÁP TƯỚNG XUẤT KHIẾU
  // =========================================================================
  CORE.registerScene("hoa-than", {
    videoUrl: "assets/cutscenes/hoa-than.mp4",
    fallbackArtUrl: "assets/cutscenes/hoa-than-fallback-art.webp",
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 8.8,
    climaxT: 5.55,
    skipAllowT: 7.10,
    bellBaseHz: 77.78,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.330 },
    dantianArt: { x: 0.500, y: 0.330 },
    baguaVid:   { x: 0.500, y: 0.165 },
    baguaArt:   { x: 0.500, y: 0.145 },
    pillar: true,
    particleScale: 1.28,
    taintVariant: true,
    taintThreshold: 45,
    defaultRewardMaxBonus: 8,
    defaultRewardCoreBonus: 8,
    defaultPerfectCoreBonus: 12,
    gradeStyles: {
      default: {
        superTitle: "NGUYÊN THẦN XUẤT KHIẾU",
        title: "Hóa Thần",
        subtitle: "Pháp tướng thông linh, thần thức bao phủ thiên địa.",
        titleColors: ["#ffffff", "#6ee7b7", "#f6cf6b"],
        titleGlow: "rgba(45, 212, 191, 0.90)",
        heavenBeam: true,
        bellBaseHz: 77.78
      }
    },
    minigame: {
      type: "hold-release",
      start: 1.25,
      end: 5.15,
      pressureRate: 0.50,
      pressureSweetMin: 0.76,
      pressureSweetMax: 0.92,
      passLabel: "XUẤT KHIẾU NGƯNG THẦN",
      overpressureToast: "Thần thức quá tải • Pháp Tướng nhiễu loạn!",
      underchargeToast: "Nguyên Thần chưa tụ đủ • Xuất khiếu thất bại",
      hintText: "✦ Nhấn giữ dẫn Nguyên Thần xuất khiếu • Thả tay vùng vàng (76–92%)! ✦"
    },
    acupoints: LOW_SEAT_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#061622",
          mid: "#0a2433",
          halo0: "rgba(45,212,191,0.42)",
          halo1: "rgba(246,207,107,0.22)",
          figGlow: "rgba(94,234,212,0.92)",
          ring: "rgba(94,234,212,0.52)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.95) : 0;
      const charge = env.holding ? env.holdPressure : 0;
      const auraAlpha = Math.max(charge * 0.55, after * 0.88);
      const figY = h * 0.34;
      // Tinh đồ pháp tướng khổng lồ sau lưng tu sĩ
      drawDaoRing(ctx, w * 0.5, figY, w * 0.31, 8, env.runTime * 0.35, "rgba(94,234,212,0.75)", Math.max(2, w * 0.004), auraAlpha * 0.8, false);
      drawDaoRing(ctx, w * 0.5, figY, w * 0.24, 6, -env.runTime * 0.55, "rgba(253,224,71,0.78)", Math.max(1.8, w * 0.0036), auraAlpha * 0.85, true);
      if (!env.useVideo && auraAlpha > 0.06) {
        drawNascentSoulSilhouette(ctx, w * 0.5, figY - after * h * 0.03, w * 0.27, "rgba(204,251,241,0.34)", "#2dd4bf", auraAlpha * 0.9);
      }
    }
  });

  // =========================================================================
  // 3. TẦNG 6 ĐẠO QUỶ: HÓA THẦN — QUỶ TƯỚNG KHAI NHÃN
  // =========================================================================
  CORE.registerScene("dao-quy-hoa-than", {
    isDaoQuyScene: true,
    videoUrl: "", // planned: assets/cutscenes/dao-quy-hoa-than.mp4
    fallbackArtUrl: "", // planned: assets/cutscenes/dao-quy-hoa-than-fallback-art.webp
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 8.8,
    climaxT: 5.55,
    skipAllowT: 7.10,
    bellBaseHz: 61.74,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.415 },
    dantianArt: { x: 0.500, y: 0.415 },
    baguaVid:   { x: 0.500, y: 0.275 },
    baguaArt:   { x: 0.500, y: 0.275 },
    pillar: false,
    eclipseMode: true,
    particleScale: 1.30,
    defaultRewardMaxBonus: 8,
    defaultRewardCoreBonus: 8,
    defaultPerfectCoreBonus: 12,
    gradeStyles: {
      default: {
        superTitle: "ĐẠO QUỶ • QUỶ TƯỚNG KHAI NHÃN",
        title: "Hóa Thần (Dị Hóa)",
        subtitle: "Pháp tướng rạn nứt máu mực, đồng tử chu sa mở giữa hư không.",
        titleColors: ["#ffe4e6", "#fb7185", "#881337"],
        titleGlow: "rgba(225, 29, 72, 0.94)",
        overrideColors: true,
        sec: [0.92, 0.14, 0.24],
        pri: [0.58, 0.08, 0.32],
        tintAmt: 0.94,
        warmShift: 0.38,
        eclipseMode: true,
        forceEldritch: "quy-di-dan",
        eldritchCol: [0.95, 0.12, 0.22],
        bellBaseHz: 61.74
      }
    },
    minigame: {
      type: "hold-release",
      start: 1.25,
      end: 5.15,
      pressureRate: 0.54,
      pressureSweetMin: 0.75,
      pressureSweetMax: 0.91,
      passLabel: "QUỶ TƯỚNG KHAI NHÃN",
      overpressureToast: "Quỷ khí phản phệ • Pháp Tướng cuồng loạn!",
      underchargeToast: "Huyết khí chưa đủ • Quỷ Tướng chưa khai nhãn",
      hintText: "◆ Nhấn giữ ép Quỷ Tướng hiện hình • Thả tay vùng vàng (75–91%)! ◆"
    },
    acupoints: STD_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#140408",
          mid: "#220710",
          halo0: "rgba(225,29,72,0.44)",
          halo1: "rgba(127,29,29,0.24)",
          figGlow: "rgba(244,63,94,0.92)",
          ring: "rgba(248,113,113,0.52)",
          ringInner: "rgba(159,18,57,0.55)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.85) : 0;
      const openAmt = Math.max(env.holding ? env.holdPressure * 0.45 : 0, after);
      const ex = w * 0.5, ey = h * 0.23;

      // Vòng ấn ngược chu sa xoay nghịch chiều
      drawDaoRing(ctx, ex, ey, w * 0.22, 6, -env.runTime * 0.9, "rgba(248,113,113,0.72)", Math.max(2, w * 0.004), 0.3 + openAmt * 0.65, true);

      // Đồng tử dọc Chu Sa mở ra trên đỉnh pháp tướng (tự ẩn khi video MP4 đã có Quỷ Tướng thật)
      if (!env.useVideo && openAmt > 0.05) {
        const ew = w * 0.24;
        const eh = w * 0.095 * openAmt;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.beginPath();
        ctx.moveTo(-ew, 0);
        ctx.quadraticCurveTo(0, -eh * 1.45, ew, 0);
        ctx.quadraticCurveTo(0, eh * 1.45, -ew, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(18, 2, 6, 0.92)";
        ctx.shadowColor = "#e11d48";
        ctx.shadowBlur = 24;
        ctx.fill();
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = Math.max(2.2, w * 0.005);
        ctx.stroke();

        // Tròng mắt đỏ + con ngươi dọc đen
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(eh * 0.82, w * 0.052), 0, Math.PI * 2);
        ctx.fillStyle = "#dc2626";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.011, Math.min(eh * 0.78, w * 0.048), 0, 0, Math.PI * 2);
        ctx.fillStyle = "#050102";
        ctx.fill();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 4. TẦNG 7 CHÍNH ĐẠO: LUYỆN HƯ — XÉ HƯ QUY NGUYÊN
  // =========================================================================
  CORE.registerScene("luyen-hu", {
    videoUrl: "assets/cutscenes/luyen-hu.mp4",
    fallbackArtUrl: "assets/cutscenes/luyen-hu-fallback-art.webp",
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 8.9,
    climaxT: 5.55,
    skipAllowT: 7.15,
    bellBaseHz: 73.42,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.330 },
    dantianArt: { x: 0.500, y: 0.330 },
    baguaVid:   { x: 0.500, y: 0.165 },
    baguaArt:   { x: 0.500, y: 0.165 },
    vortex:     { x: 0.500, y: 0.905 },
    pillar: true,
    voidRiftMode: true,
    particleScale: 1.32,
    taintVariant: true,
    taintThreshold: 45,
    defaultRewardMaxBonus: 10,
    defaultRewardCoreBonus: 10,
    defaultPerfectCoreBonus: 15,
    gradeStyles: {
      default: {
        superTitle: "XÉ HƯ QUY NGUYÊN",
        title: "Luyện Hư",
        subtitle: "Bẻ cong giới bích, luyện hóa hư không quy về nhất niệm.",
        titleColors: ["#f0f9ff", "#7dd3fc", "#818cf8"],
        titleGlow: "rgba(99, 102, 241, 0.92)",
        voidRiftMode: true,
        bellBaseHz: 73.42
      }
    },
    minigame: {
      type: "multi-parry",
      start: 0.95,
      end: 5.10,
      waves: [1.85, 3.05, 4.25],
      approachDur: 0.98,
      parryWindow: 0.28,
      minHits: 2,
      passLabel: "ĐỊNH HƯ ĐẠO ẤN",
      perfectLabel: "HƯ KHÔNG VIÊN MÃN (3/3)",
      hitToastPrefix: "❖ Khóa Hư Đạo Ấn",
      missWaveToast: "Lệch nhịp khóa ấn!",
      failToastPrefix: "Đạo Ấn chưa vững",
      failToastSuffix: "Hư Không phản chấn",
      hintText: "❖ Khe nứt Hư Không mở rộng • Chạm đúng 3 nhịp khóa Đạo Ấn (≥2/3)! ❖"
    },
    acupoints: LOW_SEAT_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#080b20",
          mid: "#111638",
          halo0: "rgba(129,140,248,0.44)",
          halo1: "rgba(56,189,248,0.22)",
          figGlow: "rgba(125,211,252,0.92)",
          ring: "rgba(129,140,248,0.56)",
          ringInner: "rgba(56,189,248,0.52)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.85) : 0;
      const rScale = 0.72 + after * 0.35;
      // 2 vòng đạo ấn lồng ngược nén không gian
      drawDaoRing(ctx, env.cxCore, env.cyCore, w * 0.25 * rScale, 8, env.runTime * 0.85, "rgba(125,211,252,0.78)", Math.max(2, w * 0.0042), 0.45 + after * 0.45, false);
      drawDaoRing(ctx, env.cxCore, env.cyCore, w * 0.19 * rScale, 4, -env.runTime * 1.15, "rgba(196,181,253,0.82)", Math.max(2, w * 0.004), 0.45 + after * 0.45, true);

      // Vết xé hư không dọc bầu trời
      if (after > 0.02) {
        ctx.save();
        ctx.globalAlpha = after * 0.9;
        ctx.strokeStyle = "#e0f2fe";
        ctx.shadowColor = "#6366f1";
        ctx.shadowBlur = 24;
        ctx.lineWidth = Math.max(2.5, w * 0.008 * after);
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.08);
        ctx.lineTo(w * 0.47, h * 0.22);
        ctx.lineTo(w * 0.53, h * 0.35);
        ctx.lineTo(w * 0.5, h * 0.48);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 5. TẦNG 7 ĐẠO QUỶ: LUYỆN HƯ — HƯ VÕNG THÔN PHỆ
  // =========================================================================
  CORE.registerScene("dao-quy-luyen-hu", {
    isDaoQuyScene: true,
    videoUrl: "", // planned: assets/cutscenes/dao-quy-luyen-hu.mp4
    fallbackArtUrl: "", // planned: assets/cutscenes/dao-quy-luyen-hu-fallback-art.webp
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 8.9,
    climaxT: 5.55,
    skipAllowT: 7.15,
    bellBaseHz: 58.27,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.415 },
    dantianArt: { x: 0.500, y: 0.415 },
    baguaVid:   { x: 0.500, y: 0.275 },
    baguaArt:   { x: 0.500, y: 0.275 },
    vortex:     { x: 0.500, y: 0.905 },
    pillar: false,
    voidRiftMode: true,
    glitchMode: true,
    particleScale: 1.34,
    defaultRewardMaxBonus: 10,
    defaultRewardCoreBonus: 10,
    defaultPerfectCoreBonus: 15,
    gradeStyles: {
      default: {
        superTitle: "ĐẠO QUỶ • HƯ VÕNG THÔN PHỆ",
        title: "Luyện Hư (Hư Võng)",
        subtitle: "Thực tại rạn vỡ, hắc mực kéo vạn tượng chìm vào Hư Võng.",
        titleColors: ["#ffe4e6", "#22d3ee", "#e11d48"],
        titleGlow: "rgba(244, 63, 94, 0.95)",
        overrideColors: true,
        sec: [0.95, 0.18, 0.32],
        pri: [0.13, 0.83, 0.93],
        tintAmt: 0.94,
        warmShift: 0.36,
        glitchMode: true,
        voidRiftMode: true,
        forceEldritch: "me-vong",
        eldritchCol: [0.96, 0.20, 0.34],
        bellBaseHz: 58.27
      }
    },
    minigame: {
      type: "multi-parry",
      start: 0.95,
      end: 5.10,
      waves: [1.80, 3.00, 4.20],
      approachDur: 0.95,
      parryWindow: 0.27,
      minHits: 2,
      passLabel: "CƯỠNG NUỐT HƯ VÕNG",
      perfectLabel: "THÔN PHỆ TOÀN PHẦN (3/3)",
      hitToastPrefix: "◆ Thôn Phệ Hư Võng",
      missWaveToast: "Trúng ảo ảnh Hư Võng!",
      failToastPrefix: "Cưỡng nuốt bất thành",
      failToastSuffix: "Hư Võng cắn trả",
      hintText: "◆ Hư Võng nhiễu loạn • Bỏ qua vòng giả đỏ, khóa đúng 3 vòng lam thật! ◆"
    },
    acupoints: STD_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#0d040c",
          mid: "#1b0718",
          halo0: "rgba(244,63,94,0.40)",
          halo1: "rgba(34,211,238,0.18)",
          figGlow: "rgba(244,63,94,0.92)",
          ring: "rgba(34,211,238,0.45)",
          ringInner: "rgba(244,63,94,0.55)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const prog = Math.min(1, env.t / env.climaxT);
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.85) : 0;
      // 8 xúc tu hắc mực uốn lượn từ mép màn hình vươn về tâm
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + Math.sin(env.runTime * 1.1 + i) * 0.14;
        const sx = env.cxCore + Math.cos(ang) * w * 0.62;
        const sy = env.cyCore + Math.sin(ang) * h * 0.42;
        const reach = 0.35 + prog * 0.48 + after * 0.12;
        const ex = sx + (env.cxCore - sx) * reach;
        const ey = sy + (env.cyCore - sy) * reach;
        const mx = (sx + ex) * 0.5 + Math.cos(ang + 1.57) * w * 0.08 * Math.sin(env.runTime * 2.6 + i);
        const my = (sy + ey) * 0.5 + Math.sin(ang + 1.57) * w * 0.08 * Math.cos(env.runTime * 2.2 + i);

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.strokeStyle = i % 2 === 0 ? "rgba(12, 3, 10, 0.88)" : "rgba(159, 18, 57, 0.72)";
        ctx.lineWidth = Math.max(4, w * 0.015 * (1 - reach * 0.35));
        ctx.shadowColor = "#e11d48";
        ctx.shadowBlur = 14;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  // =========================================================================
  // 6. TẦNG 8 CHÍNH ĐẠO: ĐẠI THỪA — THIÊN ĐỊA CỘNG HƯỞNG
  // =========================================================================
  CORE.registerScene("dai-thua", {
    videoUrl: "assets/cutscenes/dai-thua.mp4",
    fallbackArtUrl: "assets/cutscenes/dai-thua-fallback-art.webp",
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 9.0,
    climaxT: 5.65,
    skipAllowT: 7.20,
    bellBaseHz: 69.30,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.420 },
    dantianArt: { x: 0.500, y: 0.419 },
    baguaVid:   { x: 0.500, y: 0.240 },
    baguaArt:   { x: 0.500, y: 0.235 },
    pillar: true,
    particleScale: 1.35,
    taintVariant: true,
    taintThreshold: 50,
    defaultRewardMaxBonus: 12,
    defaultRewardCoreBonus: 12,
    defaultPerfectCoreBonus: 18,
    gradeStyles: {
      default: {
        superTitle: "THIÊN ĐỊA CỘNG HƯỞNG",
        title: "Đại Thừa",
        subtitle: "Cửu chuyển đạo văn viên mãn, chỉ cách tiên môn nửa bước.",
        titleColors: ["#ffffff", "#fef08a", "#d97706"],
        titleGlow: "rgba(250, 204, 21, 0.96)",
        heavenBeam: true,
        bellBaseHz: 69.30
      }
    },
    minigame: {
      type: "hold-release",
      start: 1.20,
      end: 5.20,
      pressureRate: 0.56,
      pressureSweetMin: 0.78,
      pressureSweetMax: 0.92,
      passLabel: "THIÊN ĐỊA HỢP NHẤT",
      overpressureToast: "Thiên địa phản chấn • Đạo Văn tản mát!",
      underchargeToast: "Cộng hưởng chưa đủ • Chưa hợp Thiên Địa",
      hintText: "✦ Nhấn giữ dẫn Cửu Chuyển Đạo Văn • Thả tay vùng vàng (78–92%)! ✦"
    },
    acupoints: STD_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#101228",
          mid: "#1b1c36",
          halo0: "rgba(254,240,138,0.46)",
          halo1: "rgba(245,158,11,0.24)",
          cloud: "rgba(253,224,71,0.16)",
          figGlow: "rgba(254,240,138,0.95)",
          ring: "rgba(250,204,21,0.62)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.9) : 0;
      const pwr = Math.max(env.holding ? env.holdPressure * 0.7 : 0.25, after);
      // Cửu Chuyển Đạo Văn — 3 vòng đồng tâm khắc 9 ấn quang xoay đều
      drawDaoRing(ctx, w * 0.5, h * 0.38, w * 0.34, 9, env.runTime * 0.42, "rgba(254,240,138,0.82)", Math.max(2, w * 0.0045), pwr * 0.85, false);
      drawDaoRing(ctx, w * 0.5, h * 0.38, w * 0.26, 9, -env.runTime * 0.62, "rgba(251,191,36,0.75)", Math.max(1.8, w * 0.0036), pwr * 0.85, true);
      if (after > 0.04) {
        // 9 điểm sao đạo văn tỏa sáng
        ctx.save();
        ctx.globalAlpha = after * 0.95;
        ctx.fillStyle = "#fffbeb";
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 18;
        for (let i = 0; i < 9; i++) {
          const a = env.runTime * 0.42 + (Math.PI * 2 * i) / 9;
          const sx = w * 0.5 + Math.cos(a) * w * 0.34;
          const sy = h * 0.38 + Math.sin(a) * w * 0.34;
          ctx.beginPath();
          ctx.arc(sx, sy, w * 0.011, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 7. TẦNG 8 ĐẠO QUỶ: ĐẠI THỪA — PHÚC SINH CHIẾU ẢNH
  // =========================================================================
  CORE.registerScene("dao-quy-dai-thua", {
    isDaoQuyScene: true,
    videoUrl: "", // planned: assets/cutscenes/dao-quy-dai-thua.mp4
    fallbackArtUrl: "", // planned: assets/cutscenes/dao-quy-dai-thua-fallback-art.webp
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 9.0,
    climaxT: 5.65,
    skipAllowT: 7.20,
    bellBaseHz: 55.00,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.415 },
    dantianArt: { x: 0.500, y: 0.415 },
    baguaVid:   { x: 0.500, y: 0.275 },
    baguaArt:   { x: 0.500, y: 0.275 },
    pillar: false,
    bloodMoonMode: true,
    eclipseMode: true,
    particleScale: 1.36,
    defaultRewardMaxBonus: 12,
    defaultRewardCoreBonus: 12,
    defaultPerfectCoreBonus: 18,
    gradeStyles: {
      default: {
        superTitle: "ĐẠO QUỶ • PHÚC SINH CHIẾU ẢNH",
        title: "Đại Thừa (Phúc Sinh)",
        subtitle: "Huyết Nguyệt treo cao, phù chú ngược xoay chuyển thế gian.",
        titleColors: ["#ffe4e6", "#f87171", "#7f1d1d"],
        titleGlow: "rgba(220, 38, 38, 0.96)",
        overrideColors: true,
        sec: [0.96, 0.16, 0.22],
        pri: [0.76, 0.10, 0.18],
        tintAmt: 0.96,
        warmShift: 0.42,
        bloodMoonMode: true,
        eclipseMode: true,
        forceEldritch: "quy-di-dan",
        eldritchCol: [0.96, 0.12, 0.20],
        bellBaseHz: 55.00
      }
    },
    minigame: {
      type: "hold-release",
      start: 1.20,
      end: 5.20,
      pressureRate: 0.58,
      pressureSweetMin: 0.78,
      pressureSweetMax: 0.92,
      passLabel: "HIẾN TẾ PHÚC SINH",
      overpressureToast: "Huyết tế quá ngưỡng • Tế đàn vỡ nát!",
      underchargeToast: "Huyết khí chưa đầy • Phúc Sinh chưa ứng",
      hintText: "◆ Huyết Nguyệt soi chiếu • Giữ nén tế đàn, thả tay vùng vàng (78–92%)! ◆"
    },
    acupoints: STD_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#1c0307",
          mid: "#2d070e",
          halo0: "rgba(220,38,38,0.48)",
          halo1: "rgba(153,27,27,0.26)",
          cloud: "rgba(220,38,38,0.16)",
          figGlow: "rgba(248,113,113,0.95)",
          ring: "rgba(248,113,113,0.58)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.9) : 0;
      const my = h * 0.23;
      // Vòng phù chú ngược xoay quanh Huyết Nguyệt
      drawDaoRing(ctx, w * 0.5, my, w * 0.24, 5, -env.runTime * 0.75, "rgba(252,165,165,0.82)", Math.max(2, w * 0.0045), 0.38 + after * 0.55, true);
      // 4 lá phù chu sa rủ xuống quanh tế đàn sau climax
      if (after > 0.05) {
        ctx.save();
        ctx.globalAlpha = after * 0.85;
        [-0.32, -0.18, 0.18, 0.32].forEach((ox, idx) => {
          const tx = w * (0.5 + ox);
          const ty = h * (0.14 + (idx % 2) * 0.05) + Math.sin(env.runTime * 2.2 + idx) * h * 0.01;
          const tw = w * 0.042, th = h * 0.13;
          ctx.fillStyle = "rgba(153, 27, 27, 0.82)";
          ctx.strokeStyle = "#fca5a5";
          ctx.lineWidth = 1.6;
          ctx.fillRect(tx - tw * 0.5, ty, tw, th);
          ctx.strokeRect(tx - tw * 0.5, ty, tw, th);
        });
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 8. TẦNG 9 CHÍNH ĐẠO: ĐỘ KIẾP — CỬU TRỌNG THIÊN LÔI & QUANG MÔN PHI THĂNG
  // =========================================================================
  CORE.registerScene("do-kiep", {
    videoUrl: "", // planned: assets/cutscenes/do-kiep.mp4
    fallbackArtUrl: "", // planned: assets/cutscenes/do-kiep-fallback-art.webp
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 9.4,
    climaxT: 5.95,
    skipAllowT: 7.45,
    bellBaseHz: 82.41,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.415 },
    dantianArt: { x: 0.500, y: 0.415 },
    baguaVid:   { x: 0.500, y: 0.275 },
    baguaArt:   { x: 0.500, y: 0.275 },
    vortex:     { x: 0.500, y: 0.915 },
    pillar: true,
    particleScale: 1.40,
    taintVariant: true,
    taintThreshold: 55,
    defaultRewardMaxBonus: 15,
    defaultRewardCoreBonus: 15,
    defaultPerfectCoreBonus: 24,
    gradeStyles: {
      default: {
        superTitle: "CỬU TRỌNG THIÊN LÔI",
        title: "Độ Kiếp",
        subtitle: "Phá mây kiếp, mở Quang Môn — đạo quả siêu phàm nhập thánh.",
        titleColors: ["#ffffff", "#fef08a", "#38bdf8"],
        titleGlow: "rgba(254, 240, 138, 0.98)",
        heavenBeam: true,
        dragonBolts: true,
        bellBaseHz: 82.41
      }
    },
    minigame: {
      type: "multi-parry",
      start: 0.85,
      end: 5.55,
      waves: [1.65, 2.75, 3.85, 4.95],
      approachDur: 0.90,
      parryWindow: 0.27,
      minHits: 3,
      passLabel: "CỬU TRỌNG ĐỘ KIẾP",
      perfectLabel: "VIÊN MÃN PHI THĂNG (4/4)",
      hitToastPrefix: "⚡ Chắn Thiên Lôi",
      missWaveToast: "Trúng Lôi Kiếp!",
      failToastPrefix: "Độ Kiếp chấn thương",
      failToastSuffix: "Thiên Lôi xuyên giáp",
      hintText: "⚡ Cửu Trọng Thiên Lôi • Chạm đúng nhịp chắn 4 đợt Lôi Kiếp (≥3/4)! ⚡"
    },
    acupoints: STD_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#081428",
          mid: "#112545",
          halo0: "rgba(254,240,138,0.48)",
          halo1: "rgba(56,189,248,0.28)",
          cloud: "rgba(186,230,253,0.20)",
          figGlow: "rgba(255,255,255,0.95)",
          ring: "rgba(254,240,138,0.68)",
          ringInner: "rgba(125,211,252,0.62)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 1.0) : 0;
      if (after > 0.04) {
        // Quang Môn Phi Thăng mở toang phía trên đỉnh đầu tu sĩ
        const gx = w * 0.5, gy = h * 0.21;
        const gw = w * 0.26 * after;
        const gh = h * 0.21 * after;
        ctx.save();
        ctx.globalAlpha = after * 0.92;
        const grad = ctx.createRadialGradient(gx, gy, gw * 0.08, gx, gy, gw * 1.15);
        grad.addColorStop(0, "rgba(255,255,255,0.95)");
        grad.addColorStop(0.55, "rgba(254,240,138,0.62)");
        grad.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(gx, gy, gw, gh * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2 trụ cổng thiên môn ánh kim
        ctx.strokeStyle = "#fef08a";
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 22;
        ctx.lineWidth = Math.max(3, w * 0.008);
        ctx.beginPath();
        ctx.moveTo(gx - gw * 0.85, gy + gh * 0.45);
        ctx.lineTo(gx - gw * 0.85, gy - gh * 0.42);
        ctx.quadraticCurveTo(gx, gy - gh * 0.85, gx + gw * 0.85, gy - gh * 0.42);
        ctx.lineTo(gx + gw * 0.85, gy + gh * 0.45);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 9. TẦNG 9 ĐẠO QUỶ: ĐỘ KIẾP — NGHỊCH THIÊN PHÁ KIẾP
  // =========================================================================
  CORE.registerScene("dao-quy-do-kiep", {
    isDaoQuyScene: true,
    videoUrl: "", // planned: assets/cutscenes/dao-quy-do-kiep.mp4
    fallbackArtUrl: "", // planned: assets/cutscenes/dao-quy-do-kiep-fallback-art.webp
    fallbackTitleUrl: null,
    dynamicTitle: true,
    videoDur: 9.4,
    climaxT: 5.95,
    skipAllowT: 7.45,
    bellBaseHz: 51.91,
    artBottomFallback: 0.0,
    camPullDy: 0.0,
    baguaPullDy: 0.0,
    dantianVid: { x: 0.500, y: 0.415 },
    dantianArt: { x: 0.500, y: 0.415 },
    baguaVid:   { x: 0.500, y: 0.275 },
    baguaArt:   { x: 0.500, y: 0.275 },
    vortex:     { x: 0.500, y: 0.915 },
    pillar: false,
    bloodMoonMode: true,
    glitchMode: true,
    eclipseMode: true,
    particleScale: 1.42,
    defaultRewardMaxBonus: 15,
    defaultRewardCoreBonus: 15,
    defaultPerfectCoreBonus: 24,
    gradeStyles: {
      default: {
        superTitle: "ĐẠO QUỶ • NGHỊCH THIÊN PHÁ KIẾP",
        title: "Độ Kiếp (Nghịch Thiên)",
        subtitle: "Xé toạc thiên lôi bằng huyết sát, nhuộm đỏ cửa Thiên Môn.",
        titleColors: ["#ffffff", "#fb7185", "#9f1239"],
        titleGlow: "rgba(225, 29, 72, 0.98)",
        overrideColors: true,
        sec: [0.96, 0.14, 0.24],
        pri: [0.22, 0.82, 0.95],
        tintAmt: 0.96,
        warmShift: 0.40,
        bloodMoonMode: true,
        eclipseMode: true,
        glitchMode: true,
        dragonBolts: true,
        forceEldritch: "me-vong",
        eldritchCol: [0.98, 0.14, 0.24],
        bellBaseHz: 51.91
      }
    },
    minigame: {
      type: "multi-parry",
      start: 0.85,
      end: 5.55,
      waves: [1.60, 2.70, 3.80, 4.90],
      approachDur: 0.88,
      parryWindow: 0.26,
      minHits: 3,
      passLabel: "NGHỊCH THIÊN PHÁ KIẾP",
      perfectLabel: "TRẢM KIẾP VÔ ĐỊCH (4/4)",
      hitToastPrefix: "◆ Xé Rách Sát Lôi",
      missWaveToast: "Trúng Sát Lôi phản phệ!",
      failToastPrefix: "Phá Kiếp chưa trọn",
      failToastSuffix: "Sát Lôi xung kích",
      hintText: "◆ Nghịch Thiên Phá Kiếp • Xé rách 4 đợt Sát Lôi (bỏ qua bóng mờ đỏ, ≥3/4)! ◆"
    },
    acupoints: STD_ACUPOINTS,
    buildProceduralArt(ctx, w, h, env) {
      drawProceduralBackdrop(ctx, w, h, {
        figImg: env.figImg,
        backdrop: {
          top: "#180206",
          mid: "#2b050d",
          halo0: "rgba(225,29,72,0.52)",
          halo1: "rgba(136,19,55,0.28)",
          cloud: "rgba(225,29,72,0.22)",
          figGlow: "rgba(251,113,133,0.96)",
          ring: "rgba(251,113,133,0.62)",
          ringInner: "rgba(34,211,238,0.45)"
        }
      });
    },
    customOverlay2D(ctx, w, h, env) {
      const after = env.t >= env.climaxT ? Math.min(1, (env.t - env.climaxT) / 0.9) : 0;
      if (after > 0.04) {
        // Vết chém huyết sát chữ X xé rách bầu trời + Bóng Mặt Nạ Đạo Quỷ
        ctx.save();
        ctx.globalAlpha = after * 0.92;
        ctx.strokeStyle = "#fda4af";
        ctx.shadowColor = "#e11d48";
        ctx.shadowBlur = 26;
        ctx.lineWidth = Math.max(3, w * 0.011 * (1.2 - after * 0.3));
        ctx.beginPath();
        ctx.moveTo(w * 0.14, h * 0.12);
        ctx.lineTo(w * 0.86, h * 0.42);
        ctx.moveTo(w * 0.86, h * 0.12);
        ctx.lineTo(w * 0.14, h * 0.42);
        ctx.stroke();

        // Mặt Nạ Đạo Quỷ tối giản hiện giữa Thiên Môn đỏ (chỉ vẽ khi dùng fallback)
        if (env.useVideo) { ctx.restore(); return; }
        const mx = w * 0.5, my = h * 0.24, mr = w * 0.115 * after;
        ctx.fillStyle = "rgba(18, 3, 7, 0.85)";
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = Math.max(2, w * 0.0045);
        ctx.beginPath();
        ctx.ellipse(mx, my, mr * 0.82, mr * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Hai khe mắt phát sáng chu sa
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.ellipse(mx - mr * 0.30, my - mr * 0.12, mr * 0.17, mr * 0.06, 0.2, 0, Math.PI * 2);
        ctx.ellipse(mx + mr * 0.30, my - mr * 0.12, mr * 0.17, mr * 0.06, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 10. BẢNG XEM TRƯỚC NHANH ĐỦ 12 CẢNH LUYỆN KHÍ (CHỈ HIỆN CHO ADMIN)
  // =========================================================================
  const PREVIEW_CATALOG = [
    { key: "luyen-khi",        label: "T2 • Luyện Khí (Thông Huyệt)",         floor: 2, daoQuy: false },
    { key: "truc-co",          label: "T3 • Trúc Cơ (Ngưng Dịch Đúc Đài)",    floor: 3, daoQuy: false },
    { key: "kim-dan",          label: "T4 • Kim Đan (6 Phẩm • Hộ Đan)",       floor: 4, daoQuy: false, usesGrade: true },
    { key: "nguyen-anh",       label: "T5 • Nguyên Anh (Phá Đan Khai Anh)",   floor: 5, daoQuy: false, usesGrade: true },
    { key: "hoa-than",         label: "T6 • Hóa Thần (Chính Đạo)",            floor: 6, daoQuy: false },
    { key: "dao-quy-hoa-than", label: "T6 • Hóa Thần (Đạo Quỷ • Khai Nhãn)",  floor: 6, daoQuy: true  },
    { key: "luyen-hu",         label: "T7 • Luyện Hư (Chính Đạo)",            floor: 7, daoQuy: false },
    { key: "dao-quy-luyen-hu", label: "T7 • Luyện Hư (Đạo Quỷ • Hư Võng)",    floor: 7, daoQuy: true  },
    { key: "dai-thua",         label: "T8 • Đại Thừa (Chính Đạo)",            floor: 8, daoQuy: false },
    { key: "dao-quy-dai-thua", label: "T8 • Đại Thừa (Đạo Quỷ • Phúc Sinh)",  floor: 8, daoQuy: true  },
    { key: "do-kiep",          label: "T9 • Độ Kiếp (Chính Đạo • Cửu Lôi)",   floor: 9, daoQuy: false },
    { key: "dao-quy-do-kiep",  label: "T9 • Độ Kiếp (Đạo Quỷ • Nghịch Thiên)",floor: 9, daoQuy: true  }
  ];

  const PREVIEW_GRADES = [
    { id: "default",   label: "Kim Đan Chuẩn" },
    { id: "nhan-dao",  label: "Nhân Đạo" },
    { id: "dia-dao",   label: "Địa Đạo" },
    { id: "thien-dao", label: "Thiên Đạo" },
    { id: "quy-di",    label: "Quỷ Dị" },
    { id: "me-vong",   label: "Mê Võng" }
  ];

  function openPreviewModal() {
    if (typeof document === "undefined") return;
    let modal = document.getElementById("hv-lk-preview-modal");
    if (modal) modal.remove();

    modal = document.createElement("div");
    modal.id = "hv-lk-preview-modal";
    modal.className = "hv-trib-overlay";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");

    const elemOpts = (CORE.ELEMENTS || []).map((e) => `<option value="${e.id}">${e.name}</option>`).join("");
    const gradeOpts = PREVIEW_GRADES.map((g) => `<option value="${g.id}">${g.label}</option>`).join("");
    const sceneBtns = PREVIEW_CATALOG.map((sc) => `
      <button type="button" class="option-btn ${sc.daoQuy ? "hv-prev-dq" : ""}" data-prev-key="${sc.key}">
        <strong>${sc.label}</strong>
      </button>
    `).join("");

    modal.innerHTML = `
      <div class="hv-trib-card">
        <div class="collapsible-header-row">
          <span class="hv-trib-kicker">🎬 XEM TRƯỚC 12 CẢNH LUYỆN KHÍ (ADMIN)</span>
          <button type="button" class="collapse-toggle-btn" data-prev-close="1">Đóng ✕</button>
        </div>
        <div class="hv-mkt-filters" style="margin:6px 0">
          <select id="hv-prev-elem" class="hv-mkt-input">${elemOpts}</select>
          <select id="hv-prev-grade" class="hv-mkt-input">${gradeOpts}</select>
        </div>
        <p class="cloud-muted" style="margin:0 0 6px;">Chế độ xem thử — KHÔNG cộng chỉ số hay sửa Save. Chọn Linh Căn &amp; Phẩm Kim Đan (cho T4/T5) rồi bấm từng cảnh:</p>
        <div class="option-list" style="max-height:58dvh;overflow-y:auto">${sceneBtns}</div>
      </div>
    `;

    modal.addEventListener("click", (ev) => {
      if (ev.target === modal || ev.target.closest("[data-prev-close]")) {
        modal.remove();
        return;
      }
      const btn = ev.target.closest("[data-prev-key]");
      if (!btn) return;
      const key = btn.dataset.prevKey;
      const elemId = modal.querySelector("#hv-prev-elem")?.value || "nguyen-ban";
      const gradeId = modal.querySelector("#hv-prev-grade")?.value || "default";
      CORE.play(key, {
        elementId: elemId,
        danGrade: gradeId,
        previewOnly: true,
        ghostTaint: 0,
        mutTaint: 0
      });
    });

    document.body.appendChild(modal);
  }

  global.LUYEN_KHI_CUTSCENE_PREVIEW = {
    catalog: PREVIEW_CATALOG,
    openModal: openPreviewModal
  };
})(typeof window !== "undefined" ? window : globalThis);
