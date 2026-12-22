/*
 * js/flames-data.js — Danh Mục Dị Hỏa & Hỏa Chủng (v3.1.0)
 * Data-Driven: mỗi Dị Hỏa có tier, qualityBonus, taintCost { ghost, mut },
 * tribulationMult (lực Đan Lôi), burnRiskReduction (giảm nổ lò), source & cấu hình minigame chịu nhiệt.
 */
(function (global) {
  "use strict";

  const FLAMES_LIST = Object.freeze([
    Object.freeze({
      id: "u-minh-quy-hoa",
      name: "U Minh Quỷ Hỏa",
      tier: "Địa",
      tierIndex: 5,
      minFloor: 5,
      qualityBonus: 0.15,        // +15% tỷ lệ Đan Văn / Vượt Phẩm
      taintCost: Object.freeze({ ghost: 4, mut: 0 }), // Đan uống +4 Quỷ Hóa
      tribulationMult: 1.0,
      burnRiskReduction: 0.05,
      source: "Boss Tầng 5+ • Kỳ Ngộ U Trạch",
      color: "#818cf8",
      desc: "Quỷ hỏa xanh lạnh từ khe nứt U Minh. Luyện đan tăng +15% tỷ lệ Đan Văn (Vượt Phẩm), nhưng đan thành phẩm vương âm khí (+4 Quỷ Hóa khi dùng).",
      heatMinigame: Object.freeze({
        beatsRequired: 3,
        maxMisses: 3,
        speed: 0.78,
        sweetWidth: 0.22,
        missHpPct: 0.08,
        missOrgans: Object.freeze({ phe: 5, tam: 4 })
      })
    }),
    Object.freeze({
      id: "huyet-diem-thi-tam",
      name: "Huyết Diễm Thi Tâm",
      tier: "Thiên",
      tierIndex: 6,
      minFloor: 6,
      qualityBonus: 0.22,        // +22% chất lượng đan (Đan Văn & Thành Đan)
      taintCost: Object.freeze({ ghost: 2, mut: 2 }),
      tribulationMult: 1.15,     // +15% lực Đan Lôi
      burnRiskReduction: 0.08,
      source: "Boss Tầng 6+ • Kỳ Ngộ Huyết Tế",
      color: "#f87171",
      desc: "Ngọn huyết diễm ngưng từ tâm mạch cổ thi. Tăng mạnh +22% chất lượng đan nhưng kéo theo +15% lực Đan Lôi, đan uống +2 Quỷ Hóa & +2 Dị Hóa.",
      heatMinigame: Object.freeze({
        beatsRequired: 3,
        maxMisses: 3,
        speed: 0.90,
        sweetWidth: 0.19,
        missHpPct: 0.10,
        missOrgans: Object.freeze({ tam: 6, can: 5 })
      })
    }),
    Object.freeze({
      id: "hu-vong-lanh-hoa",
      name: "Hư Võng Lãnh Hỏa",
      tier: "Tiên",
      tierIndex: 7,
      minFloor: 7,
      qualityBonus: 0.14,
      taintCost: Object.freeze({ ghost: 0, mut: 5 }), // Đan uống +5 Dị Hóa
      tribulationMult: 1.05,
      burnRiskReduction: 0.20,   // -20% tỷ lệ Nổ Lò
      source: "Boss Tầng 7+ • Kỳ Ngộ Hư Không",
      color: "#38bdf8",
      desc: "Lãnh hỏa ngưng băng sinh ra từ vết nứt Hư Võng. Áp chế hỏa hầu giảm mạnh -20% tỷ lệ Nổ Lò, đan uống thấm dị lực (+5 Dị Hóa).",
      heatMinigame: Object.freeze({
        beatsRequired: 4,
        maxMisses: 3,
        speed: 1.02,
        sweetWidth: 0.17,
        missHpPct: 0.12,
        missOrgans: Object.freeze({ than: 6, tam: 6 })
      })
    }),
    Object.freeze({
      id: "chu-tuoc-tan-viem",
      name: "Chu Tước Tàn Viêm",
      tier: "Thần",
      tierIndex: 8,
      minFloor: 8,
      qualityBonus: 0.28,
      taintCost: Object.freeze({ ghost: 3, mut: 3 }),
      tribulationMult: 1.25,
      burnRiskReduction: 0.15,
      source: "Boss Tầng 8+ • Kỳ Ngộ Phần Thiên",
      color: "#fb923c",
      desc: "Tàn hỏa thần điểu Chu Tước rơi xuống nhân gian. +28% chất lượng đan, -15% Nổ Lò, +25% lực Đan Lôi, đan uống +3 Quỷ Hóa & +3 Dị Hóa.",
      heatMinigame: Object.freeze({
        beatsRequired: 4,
        maxMisses: 3,
        speed: 1.12,
        sweetWidth: 0.16,
        missHpPct: 0.14,
        missOrgans: Object.freeze({ tam: 7, phe: 6 })
      })
    }),
    Object.freeze({
      id: "hon-don-thanh-hoa",
      name: "Hỗn Độn Thánh Hỏa",
      tier: "Thánh",
      tierIndex: 9,
      minFloor: 9,
      qualityBonus: 0.35,
      taintCost: Object.freeze({ ghost: 4, mut: 4 }),
      tribulationMult: 1.35,
      burnRiskReduction: 0.25,
      source: "Boss Vượt Cấp Tầng 9 • Kỳ Ngộ Đại Kiếp",
      color: "#fde047",
      desc: "Thánh hỏa hỗn nguyên đốt cháy mọi tạp chất. +35% chất lượng đan, -25% Nổ Lò, +35% lực Đan Lôi, đan uống +4 Quỷ Hóa & +4 Dị Hóa.",
      heatMinigame: Object.freeze({
        beatsRequired: 5,
        maxMisses: 3,
        speed: 1.20,
        sweetWidth: 0.15,
        missHpPct: 0.15,
        missOrgans: Object.freeze({ tam: 8, can: 7, than: 6 })
      })
    })
  ]);

  const FLAMES_MAP = new Map(FLAMES_LIST.map((f) => [f.id, f]));

  const FLAMES_DATA = Object.freeze({
    version: "3.1.0",
    list: FLAMES_LIST,
    getAll: () => FLAMES_LIST,
    getById: (id) => (id ? FLAMES_MAP.get(String(id)) || null : null),
    getEligibleByFloor: (floor) => {
      const f = Math.max(1, Math.floor(Number(floor) || 1));
      return FLAMES_LIST.filter((x) => x.minFloor <= f);
    }
  });

  global.FLAMES_DATA = FLAMES_DATA;
})(typeof window !== "undefined" ? window : globalThis);
