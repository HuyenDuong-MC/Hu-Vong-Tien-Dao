const MAP_SYSTEM = {
  zones: [
    {
      id: "vong-the-bien-gioi",
      name: "Vọng Thê Biên Giới",
      minFloor: 1,
      danger: "Thấp",
      foePower: 0.9,
      trait: {
        name: "Biên Mù Dẫn Khí",
        summary: "+15% Tu Vi khi thắng • Ít ô nhiễm",
        xpMult: 1.15,
        ghostOnWin: 0,
        mutOnWin: 0,
        lootChanceMult: 1.0,
        hallucinationExtraChance: 0
      },
      desc: "Sương xám giăng lối, tàn hồn vất vưởng — phù hợp dò đường và tích lũy Tu Vi."
    },
    {
      id: "hu-anh-tram-lam",
      name: "Hư Ảnh Trẫm Lâm",
      minFloor: 1,
      danger: "Trung Bình",
      foePower: 0.98,
      trait: {
        name: "Cổ Lâm Dị Ảnh",
        summary: "+18% rơi đồ • +8% cơ hội ảo giác",
        xpMult: 1.05,
        ghostOnWin: 2,
        mutOnWin: 2,
        lootChanceMult: 1.18,
        hallucinationExtraChance: 0.08
      },
      desc: "Rừng cổ thụ vặn vẹo, tiếng tụng kinh vọng ngược — nhiều biến cố và quái dị hóa."
    },
    {
      id: "u-minh-co-trach",
      name: "U Minh Cổ Trạch",
      minFloor: 1,
      danger: "Trung Bình",
      foePower: 1.04,
      trait: {
        name: "Đầm Lầy U Mịch",
        summary: "+15% rơi đồ • +3 Quỷ Hóa khi thắng",
        xpMult: 1.12,
        ghostOnWin: 3,
        mutOnWin: 1,
        lootChanceMult: 1.15,
        hallucinationExtraChance: 0.08
      },
      desc: "Đầm lầy cổ u tịch bốc hơi lạnh âm ti, bọt khí quỷ dị nổi lên từng đợt."
    },
    {
      id: "quy-khoc-co-tran",
      name: "Quỷ Khốc Cổ Trận",
      minFloor: 2,
      danger: "Cao",
      foePower: 1.08,
      trait: {
        name: "Quỷ Khốc Trận Vận",
        summary: "+25% Tu Vi khi thắng • +5 Quỷ Hóa khi thắng",
        xpMult: 1.25,
        ghostOnWin: 5,
        mutOnWin: 1,
        lootChanceMult: 1.15,
        hallucinationExtraChance: 0.12
      },
      desc: "Trận văn cổ xưa rỉ máu, quỷ khí đặc quánh — nguy cơ cao nhưng nhiều cơ hội."
    },
    {
      id: "hu-vong-hach-tam",
      name: "Hư Võng Hạch Tâm",
      minFloor: 3,
      danger: "Cao",
      foePower: 1.12,
      trait: {
        name: "Hạch Tâm Hư Lực",
        summary: "+25% Tu Vi & +15% rơi đồ • +3 Dị Hóa khi thắng",
        xpMult: 1.25,
        ghostOnWin: 2,
        mutOnWin: 3,
        lootChanceMult: 1.15,
        hallucinationExtraChance: 0.12
      },
      desc: "Vùng lõi sương mù nơi quy tắc hư võng vận hành dày đặc nhất."
    },
    {
      id: "huyet-nguyet-te-dan",
      name: "Huyết Nguyệt Tế Đàn",
      minFloor: 3,
      danger: "Cao",
      foePower: 1.15,
      trait: {
        name: "Huyết Nguyệt Tế Khí",
        summary: "+22% rơi đồ • +4 Quỷ Hóa & +3 Dị Hóa khi thắng",
        xpMult: 1.2,
        ghostOnWin: 4,
        mutOnWin: 3,
        lootChanceMult: 1.22,
        hallucinationExtraChance: 0.14
      },
      desc: "Tế đàn cổ nhuốm sắc đỏ trăng khuyết, dư huyết quỷ tu tụ hội quanh bệ đá."
    },
    {
      id: "co-thien-di-tich",
      name: "Cổ Thiên Di Tích",
      minFloor: 4,
      danger: "Rất Cao",
      foePower: 1.18,
      trait: {
        name: "Di Tích Tàn Văn",
        summary: "+28% Tu Vi & +20% rơi đồ • +10% ảo giác",
        xpMult: 1.28,
        ghostOnWin: 2,
        mutOnWin: 4,
        lootChanceMult: 1.2,
        hallucinationExtraChance: 0.1
      },
      desc: "Đoạn tường thành cổ thiên sụp đổ, khắc đầy cấm chế lẫn đạo vận tàn dư."
    },
    {
      id: "suong-xam-co-thanh",
      name: "Sương Xám Cổ Thành",
      minFloor: 4,
      danger: "Rất Cao",
      foePower: 1.2,
      trait: {
        name: "Cổ Thành Mê Vụ",
        summary: "+25% rơi đồ • +4 Quỷ Hóa & +4 Dị Hóa khi thắng",
        xpMult: 1.24,
        ghostOnWin: 4,
        mutOnWin: 4,
        lootChanceMult: 1.25,
        hallucinationExtraChance: 0.15
      },
      desc: "Thành quách hoang phế chìm trong sương xám, ngõ cụt nào cũng ẩn tàng dị biến."
    },
    {
      id: "vo-gian-hu-hai",
      name: "Vô Gián Hư Hải",
      minFloor: 5,
      danger: "Cực Nguy",
      foePower: 1.22,
      trait: {
        name: "Hư Hải Trọc Triều",
        summary: "+35% Tu Vi & +30% rơi đồ • +4 Quỷ Hóa & +5 Dị Hóa khi thắng",
        xpMult: 1.35,
        ghostOnWin: 4,
        mutOnWin: 5,
        lootChanceMult: 1.3,
        hallucinationExtraChance: 0.18
      },
      desc: "Biển sương hư võng không đáy, nơi tu sĩ sa đọa và cường địch tụ hội."
    },
    {
      id: "hoang-tuyen-do-khau",
      name: "Hoàng Tuyền Độ Khẩu",
      minFloor: 6,
      danger: "Cực Nguy",
      foePower: 1.25,
      trait: {
        name: "Hoàng Tuyền Dẫn Hồn",
        summary: "+40% Tu Vi • +6 Quỷ Hóa & +4 Dị Hóa khi thắng",
        xpMult: 1.4,
        ghostOnWin: 6,
        mutOnWin: 4,
        lootChanceMult: 1.25,
        hallucinationExtraChance: 0.18
      },
      desc: "Bến đò vàng đục nối liền ranh giới sinh tử, thuyền cô độc trôi giữa âm phong."
    },
    {
      id: "thi-son-huyet-hai",
      name: "Thi Sơn Huyết Hải",
      minFloor: 7,
      danger: "Cực Nguy",
      foePower: 1.27,
      trait: {
        name: "Thi Huyết Dị Uẩn",
        summary: "+35% rơi đồ • +5 Quỷ Hóa & +7 Dị Hóa khi thắng",
        xpMult: 1.38,
        ghostOnWin: 5,
        mutOnWin: 7,
        lootChanceMult: 1.35,
        hallucinationExtraChance: 0.2
      },
      desc: "Núi xương biển máu cuộn trào oán niệm, sát khí và dị hóa đan xen tầng tầng."
    },
    {
      id: "phuc-to-than-mieu",
      name: "Phục Tô Thần Miếu",
      minFloor: 8,
      danger: "Thượng Cổ Nguy",
      foePower: 1.29,
      trait: {
        name: "Cổ Tổ Uy Áp",
        summary: "+45% Tu Vi & +30% rơi đồ • +6 Quỷ Hóa & +6 Dị Hóa khi thắng",
        xpMult: 1.45,
        ghostOnWin: 6,
        mutOnWin: 6,
        lootChanceMult: 1.3,
        hallucinationExtraChance: 0.2
      },
      desc: "Thần miếu cổ xưa thờ phụng tồn tại khó lường, uy áp khiến đạo tâm dao động."
    },
    {
      id: "vo-thuong-hu-dien",
      name: "Vô Thượng Hư Điện",
      minFloor: 9,
      danger: "Tuyệt Cảnh",
      foePower: 1.3,
      trait: {
        name: "Vô Thượng Dị Mạch",
        summary: "+55% Tu Vi & +40% rơi đồ • +7 Quỷ Hóa & +7 Dị Hóa khi thắng",
        xpMult: 1.55,
        ghostOnWin: 7,
        mutOnWin: 7,
        lootChanceMult: 1.4,
        hallucinationExtraChance: 0.24
      },
      desc: "Đỉnh cao Hư Võng chi Địa — nơi địa mạch vặn xoắn cực hạn cùng cơ duyên vô thượng."
    },
    {
      id: "thien-ngoai-tang-vuc",
      name: "Thiên Ngoại Táng Vực",
      minFloor: 7,
      danger: "Tuyệt Cảnh",
      foePower: 1.34,
      origin: "Thiên Ngoại Táng Vực",
      trait: {
        name: "Táng Vực Thiên Nguyên",
        summary: "+48% Tu Vi & +45% rơi đồ • +6 Quỷ Hóa, +8 Dị Hóa khi thắng",
        xpMult: 1.48,
        ghostOnWin: 6,
        mutOnWin: 8,
        lootChanceMult: 1.45,
        hallucinationExtraChance: 0.24
      },
      desc: "Vùng trời ngoài Hư Võng, nơi cổ chiến trường bị chôn vùi dưới thiên thạch và tàn niệm."
    }
  ],

  mutationThresholds: {
    minor: 50,
    severe: 80
  }
};

const _mpF=(v,d=0)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
function getMapZones() {
  return Array.isArray(MAP_SYSTEM.zones) ? MAP_SYSTEM.zones : [];
}

function getCurrentMapZone(state = typeof gameState !== "undefined" ? gameState : null) {
  const zones = getMapZones();
  const idx = zones.length ? Math.max(0, Math.min(zones.length - 1, Math.floor(_mpF(state?.zoneIndex, 0)))) : 0;
  return zones[idx] || zones[0] || { id: "vong-the-bien-gioi", name: "Vọng Thê Biên Giới", minFloor: 1, foePower: 0.9 };
}

function getLeylineAdvancement(zone) {
  const floor = Math.max(1, Math.floor(_mpF(zone?.minFloor, 1)));
  const rank = Math.max(0, Math.min(3, floor - 6));
  return {
    rank,
    label: rank ? `Thăng Cấp Địa Mạch • Tầng ${floor}` : "Địa Mạch Cơ Bản",
    xpBonus: rank * 0.05,
    lootBonus: rank * 0.05,
    pressureMult: 1 + rank * 0.03,
    taintMult: 1 + rank * 0.1
  };
}

function getActiveTurnBuffSummary(state = typeof gameState !== "undefined" ? gameState : null) {
  const turn = Math.max(1, Math.floor(_mpF(state?.stageTurn, 1)));
  const buff = state?.leylineScoutBuff || null;
  if (!buff) {
    return {
      stageTurn: turn,
      hasBuff: false,
      label: `Lượt ải #${turn} • Không có buff lượt ải`
    };
  }
  return {
    stageTurn: turn,
    hasBuff: true,
    label: `Lượt ải #${turn} • ${buff.label} (hết khi sang lượt ải mới)`
  };
}

function clearStageTurnBuffs(state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null, reason = "kết thúc lượt ải") {
  if (!state) return false;
  const hadBuff = Boolean(state.leylineScoutBuff);
  state.leylineScoutBuff = null;
  state.leylineScoutDoneForEntry = false;
  state.stageTurn = Math.max(1, Math.floor(_mpF(state.stageTurn, 1))) + 1;
  if (hadBuff && typeof logFn === "function") {
    logFn(`[Lượt ải #${state.stageTurn}] Buff thăm dò lượt trước đã hết hạn (${reason}).`);
  }
  return hadBuff;
}

function getMapZoneAdvisory(zoneOrId, state = typeof gameState !== "undefined" ? gameState : null) {
  const zones = getMapZones();
  const zone =
    typeof zoneOrId === "object" && zoneOrId
      ? zoneOrId
      : zones.find((z) => z.id === zoneOrId || z.name === zoneOrId) || getCurrentMapZone(state);
  const inCombat = Boolean(state && state.currentFoe && Number(state.currentFoe.hp || 0) > 0);
  const currentFloor = typeof getCurrentRealm === "function" ? Math.max(1, _mpF(getCurrentRealm()?.floor, 1)) : 1;
  const reqFloor = Math.max(1, _mpF(zone?.minFloor, 1));
  const power = Math.max(0.1, _mpF(zone?.foePower, 1));
  const taintPeak = Math.max(_mpF(state?.ghostTaint, 0), _mpF(state?.mutTaint, 0));

  let riskLevel = "Ổn Định";
  if (power >= 1.24 || taintPeak >= 70 || currentFloor < reqFloor) {
    riskLevel = "Cực Nguy";
  } else if (power >= 1.12 || taintPeak >= 45) {
    riskLevel = "Áp Lực Cao";
  } else if (power >= 0.98 || taintPeak >= 20) {
    riskLevel = "Cảnh Giác";
  }

  return {
    zoneId: zone?.id || "vong-the-bien-gioi",
    zoneName: zone?.name || "Vọng Thê Biên Giới",
    inCombat,
    canTravel: !inCombat && currentFloor >= reqFloor,
    lockReason: inCombat
      ? `Đang giao chiến với ${state.currentFoe?.name || "địch"} — không thể đổi khu (hãy dùng Rút Lui).`
      : currentFloor < reqFloor
        ? `Cần đạt Tầng ${reqFloor} (hiện tại Tầng ${currentFloor}).`
        : "",
    riskLevel,
    foePower: power,
    minFloor: reqFloor
  };
}

function getZoneSealInfo(zoneOrId, state = typeof gameState !== "undefined" ? gameState : null) {
  const zones = getMapZones();
  const zone =
    typeof zoneOrId === "object" && zoneOrId
      ? zoneOrId
      : zones.find((z) => z.id === zoneOrId) || zones[Math.max(0, Math.floor(_mpF(state?.zoneIndex, 0)))] || zones[0];
  const zoneId = zone?.id || "vong-the-bien-gioi";
  const wins = state?.zoneConquests && Object.prototype.hasOwnProperty.call(state.zoneConquests, zoneId) ? Math.max(0, Math.floor(_mpF(state.zoneConquests[zoneId], 0))) : 0;
  const rank = wins >= 10 ? 3 : wins >= 5 ? 2 : wins >= 2 ? 1 : 0;
  const titles = ["Chưa Khắc Dấu", "Sơ Khắc Ấn (II)", "Khai Minh Ấn (V)", "Trấn Vực Ấn (X)"];
  return {
    zoneId,
    wins,
    rank,
    title: titles[rank],
    xpBonusMult: rank * 0.04,
    lootBonusMult: rank * 0.05
  };
}

function recordZoneVictory(zoneOrIndex, state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state) return null;
  const zones = getMapZones();
  const zone =
    typeof zoneOrIndex === "object" && zoneOrIndex
      ? zoneOrIndex
      : zones[Number(zoneOrIndex ?? state.zoneIndex ?? 0)] || getCurrentMapZone(state);
  if (!zone?.id) return null;

  if (!state.zoneConquests || typeof state.zoneConquests !== "object" || Array.isArray(state.zoneConquests)) {
    state.zoneConquests = {};
  }
  const prevWins = Object.prototype.hasOwnProperty.call(state.zoneConquests, zone.id) ? Math.max(0, Math.floor(_mpF(state.zoneConquests[zone.id], 0))) : 0;
  const nextWins = prevWins + 1;
  state.zoneConquests[zone.id] = nextWins;

  const milestones = { 2: "Sơ Khắc Ấn (II)", 5: "Khai Minh Ấn (V)", 10: "Trấn Vực Ấn (X)" };
  if (milestones[nextWins] && typeof logFn === "function") {
    logFn(`[Dấu Ấn Khu Vực] Chinh phục ${zone.name} ${nextWins} lần — mở khóa ${milestones[nextWins]}!`);
  }
  return getZoneSealInfo(zone, state);
}

function getZoneMutation(zoneOrIndex, state = typeof gameState !== "undefined" ? gameState : null) {
  const zones = getMapZones();
  const zone =
    typeof zoneOrIndex === "object" && zoneOrIndex
      ? zoneOrIndex
      : zones[Math.max(0, Math.floor(_mpF(zoneOrIndex ?? state?.zoneIndex, 0)))] || getCurrentMapZone(state);
  const baseTrait = zone?.trait || {
    name: "Thường Địa Mạch",
    summary: "Cân bằng",
    xpMult: 1,
    ghostOnWin: 0,
    mutOnWin: 0,
    lootChanceMult: 1,
    hallucinationExtraChance: 0
  };
  const advancement = getLeylineAdvancement(zone);
  const applyAdvancementPressure = (mutation) => ({
    ...mutation,
    foeAtkMult: Number(mutation.foeAtkMult || 1) * advancement.pressureMult,
    ghostOnWin: mutation.ghostOnWin > 0 ? Math.ceil(mutation.ghostOnWin * advancement.taintMult) + advancement.rank : 0,
    mutOnWin: mutation.mutOnWin > 0 ? Math.ceil(mutation.mutOnWin * advancement.taintMult) + advancement.rank : 0
  });

  if (!state) {
    return applyAdvancementPressure({
      active: false,
      type: "none",
      tier: "none",
      name: "Ổn Định",
      summary: baseTrait.summary,
      foeAtkMult: 1,
      xpMult: baseTrait.xpMult || 1,
      lootChanceMult: baseTrait.lootChanceMult || 1,
      ghostOnWin: baseTrait.ghostOnWin || 0,
      mutOnWin: baseTrait.mutOnWin || 0,
      hallucinationExtraChance: baseTrait.hallucinationExtraChance || 0,
      lowSanityDisorder: false
    });
  }

  const minorTh = MAP_SYSTEM.mutationThresholds?.minor ?? 50;
  const severeTh = MAP_SYSTEM.mutationThresholds?.severe ?? 80;
  const ghost = Math.max(0, Math.min(100, _mpF(state.ghostTaint, 0)));
  const mut = Math.max(0, Math.min(100, _mpF(state.mutTaint, 0)));

  const ghostTier = ghost >= severeTh ? "severe" : ghost >= minorTh ? "minor" : "none";
  const mutTier = mut >= severeTh ? "severe" : mut >= minorTh ? "minor" : "none";

  let type = "none";
  let tier = "none";
  if (ghostTier !== "none" && mutTier !== "none") {
    if (ghost >= mut) {
      type = "ghost_tide";
      tier = ghostTier;
    } else {
      type = "eldritch_warp";
      tier = mutTier;
    }
  } else if (ghostTier !== "none") {
    type = "ghost_tide";
    tier = ghostTier;
  } else if (mutTier !== "none") {
    type = "eldritch_warp";
    tier = mutTier;
  }

  if (type === "none") {
    return applyAdvancementPressure({
      active: false,
      type: "none",
      tier: "none",
      name: "Bình Ổn",
      summary: baseTrait.summary,
      foeAtkMult: 1,
      xpMult: baseTrait.xpMult || 1,
      lootChanceMult: baseTrait.lootChanceMult || 1,
      ghostOnWin: baseTrait.ghostOnWin || 0,
      mutOnWin: baseTrait.mutOnWin || 0,
      hallucinationExtraChance: baseTrait.hallucinationExtraChance || 0,
      lowSanityDisorder: false
    });
  }

  const isSevere = tier === "severe";
  const tierLabel = isSevere ? "Cuồng Bạo" : "Sơ Kỳ";
  const sanity = Math.max(0, _mpF(state.sanity, 0));
  const maxSanity = Math.max(1, _mpF(state.maxSanity, 100));
  const lowSanityDisorder = sanity / maxSanity <= 0.4;

  if (type === "ghost_tide") {
    const atkMult = isSevere ? 1.24 : 1.12;
    const xpBonus = isSevere ? 0.28 : 0.14;
    const extraGhost = isSevere ? 6 : 3;
    return applyAdvancementPressure({
      active: true,
      type,
      tier,
      tierLabel,
      name: `Quỷ Triều Dị Biến (${tierLabel})`,
      summary: `Công địch +${Math.round((atkMult - 1) * 100)}%, +${Math.round(xpBonus * 100)}% Tu Vi, +${extraGhost} Quỷ Hóa sau trận${lowSanityDisorder ? " • Minh Tâm thấp dễ nhiễu loạn" : ""}`,
      foeAtkMult: atkMult,
      xpMult: (baseTrait.xpMult || 1) + xpBonus,
      lootChanceMult: baseTrait.lootChanceMult || 1,
      ghostOnWin: (baseTrait.ghostOnWin || 0) + extraGhost,
      mutOnWin: baseTrait.mutOnWin || 0,
      hallucinationExtraChance: (baseTrait.hallucinationExtraChance || 0) + (lowSanityDisorder ? 0.22 : 0.08),
      lowSanityDisorder
    });
  }

  const lootBonus = isSevere ? 0.35 : 0.18;
  const extraMut = isSevere ? 6 : 3;
  const warpXpBonus = isSevere ? 0.18 : 0.08;
  return applyAdvancementPressure({
    active: true,
    type,
    tier,
    tierLabel,
    name: `Hư Dị Biến Đổi (${tierLabel})`,
    summary: `Rơi đồ +${Math.round(lootBonus * 100)}%, +${Math.round(warpXpBonus * 100)}% Tu Vi, nhưng +${extraMut} Dị Hóa & tăng rủi ro dị biến`,
    foeAtkMult: isSevere ? 1.12 : 1.05,
    xpMult: (baseTrait.xpMult || 1) + warpXpBonus,
    lootChanceMult: (baseTrait.lootChanceMult || 1) + lootBonus,
    ghostOnWin: baseTrait.ghostOnWin || 0,
    mutOnWin: (baseTrait.mutOnWin || 0) + extraMut,
    hallucinationExtraChance: (baseTrait.hallucinationExtraChance || 0) + (isSevere ? 0.2 : 0.1),
    lowSanityDisorder
  });
}

function syncZoneMutationState(state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || !state.started || state.isDead || Number(state.hp) <= 0) return null;
  const zone = getCurrentMapZone(state);
  const mut = getZoneMutation(zone, state);
  const prevSig = state.activeZoneMutationSig || "none";
  const nextSig = mut.active ? `${zone.id}:${mut.type}:${mut.tier}` : "none";

  state.activeZoneMutation = mut.active
    ? {
        zoneId: zone.id,
        zoneName: zone.name,
        type: mut.type,
        tier: mut.tier,
        name: mut.name,
        summary: mut.summary
      }
    : null;
  state.activeZoneMutationSig = nextSig;

  if (nextSig !== prevSig) {
    if (mut.active) {
      if (typeof logFn === "function") {
        logFn(`[Dị Biến Khu Vực] ${zone.name} kích hoạt ${mut.name} — ${mut.summary}.`);
      }
      if (
        mut.tier === "severe" &&
        !state.isDead &&
        Number(state.hp) > 0 &&
        state.nguyenAnhChoice !== "pending" &&
        !state.activeMinigame &&
        !state.activeTribulation &&
        !state.currentFoe && !state.secretRealm &&
        typeof triggerMutationSuppressionMinigame === "function"
      ) {
        triggerMutationSuppressionMinigame(mut, zone, state, logFn);
      }
    } else if (prevSig !== "none" && typeof logFn === "function") {
      logFn(`[Dị Biến Khu Vực] Chỉ số hạ hoặc đổi khu — trạng thái Dị Biến tại ${zone.name} đã tự cân bằng trở lại.`);
    }
  }
  return mut;
}

function getZoneTrait(zoneOrIndex, state = typeof gameState !== "undefined" ? gameState : null) {
  const zones = getMapZones();
  let zone = zoneOrIndex;
  if (typeof zoneOrIndex === "number" || typeof zoneOrIndex === "string") {
    const idx =
      typeof zoneOrIndex === "number"
        ? zoneOrIndex
        : zones.findIndex((z) => z.id === zoneOrIndex || z.name === zoneOrIndex);
    zone = zones[idx] || getCurrentMapZone(state);
  }
  if (!zone) zone = getCurrentMapZone(state);

  const base = zone.trait || {
    name: "Thường Địa Mạch",
    summary: "Cân bằng",
    xpMult: 1,
    ghostOnWin: 0,
    mutOnWin: 0,
    lootChanceMult: 1,
    hallucinationExtraChance: 0
  };

  const mut = getZoneMutation(zone, state);
  const seal = getZoneSealInfo(zone, state);
  const advancement = getLeylineAdvancement(zone);

  return {
    ...base,
    xpMult: Number(((base.xpMult || 1) + (mut.active ? mut.xpMult - (base.xpMult || 1) : 0) + seal.xpBonusMult + advancement.xpBonus).toFixed(3)),
    lootChanceMult: Number(((base.lootChanceMult || 1) + (mut.active ? mut.lootChanceMult - (base.lootChanceMult || 1) : 0) + seal.lootBonusMult + advancement.lootBonus).toFixed(3)),
    ghostOnWin: mut.ghostOnWin ?? base.ghostOnWin ?? 0,
    mutOnWin: mut.mutOnWin ?? base.mutOnWin ?? 0,
    foeAtkMult: mut.foeAtkMult || 1,
    hallucinationExtraChance: mut.hallucinationExtraChance ?? base.hallucinationExtraChance ?? 0,
    leylineRank: advancement.rank,
    leylineLabel: advancement.label,
    leylinePressurePct: Math.round((advancement.pressureMult - 1) * 100),
    leylineTaintPct: Math.round((advancement.taintMult - 1) * 100),
    leylineTaintFlat: advancement.rank,
    leylineXpPct: Math.round(advancement.xpBonus * 100),
    leylineLootPct: Math.round(advancement.lootBonus * 100),
    mutation: mut,
    seal
  };
}

function canEnterMapZone(zone, state = typeof gameState !== "undefined" ? gameState : null) {
  if (!zone) return false;
  const reqFloor = Number(zone.minFloor || 1);
  const currentFloor = typeof getCurrentRealm === "function" ? Math.max(1, _mpF(getCurrentRealm()?.floor, 1)) : 1;
  return currentFloor >= reqFloor;
}

function travelToMapZone(zoneId, state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || state.isDead || Number(state.hp) <= 0) return false;
  if (state.nguyenAnhChoice === "pending" || state.activeTribulation || state.secretRealm) return false;
  const zones = getMapZones();
  const targetIndex = zones.findIndex((z) => z.id === zoneId || z.name === zoneId || String(z.id) === String(zoneId));
  if (targetIndex < 0) return false;

  const zone = zones[targetIndex];
  if (state && state.currentFoe && Number(state.currentFoe.hp || 0) > 0) {
    if (typeof logFn === "function") {
      logFn(`Đang giao chiến với ${state.currentFoe?.name || "địch"} — không thể đổi khu (kể cả khu hiện tại), hãy dùng Rút Lui!`);
    }
    return false;
  }

  if (!canEnterMapZone(zone, state)) {
    if (typeof logFn === "function") {
      const currentFloor = typeof getCurrentRealm === "function" ? Math.max(1, _mpF(getCurrentRealm()?.floor, 1)) : 1;
      logFn(`Chưa thể tới ${zone.name}: cần đạt Tầng ${zone.minFloor} (hiện tại Tầng ${currentFloor}).`);
    }
    return false;
  }

  const hadMutationBefore = Boolean(state.activeZoneMutation);
  const previousZoneIndex = Math.max(0, Math.floor(_mpF(state.zoneIndex, 0)));
  state.zoneIndex = targetIndex;
  if (targetIndex !== previousZoneIndex && typeof clearDaoGuiTemporaryState === "function") {
    clearDaoGuiTemporaryState(state);
  }
  state.currentFoe = null;
  if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.cleanupAll === "function") {
    DIFFICULTY_SYSTEM.cleanupAll();
  }
  if (typeof LOI_MINIGAME !== "undefined" && typeof LOI_MINIGAME.cancel === "function") {
    LOI_MINIGAME.cancel();
  }
  if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
    MUSIC_PLAYER.syncCombatBgm(state);
  }
  state.activeScenario = null;
  state.activeMinigame = null;
  state.leylineScoutBuff = null;
  state.leylineScoutDoneForEntry = false;
  state.kiemKhi = 0;
  if (typeof resetBranchResources === "function") resetBranchResources(state);

  const tr = getZoneTrait(zone, state);
  if (typeof logFn === "function") {
    const clearedMsg = hadMutationBefore ? " (Dị Biến khu cũ đã gỡ khi đổi khu)" : "";
    logFn(`Bản đồ: đã di chuyển tới ${zone.name} • Nguồn: ${zone.origin || zone.name}${clearedMsg} [Địa mạch: ${tr.name} — ${tr.summary}].`);
  }
  syncZoneMutationState(state, logFn);
  if (typeof WEATHER_SYSTEM !== "undefined") {
    if (typeof WEATHER_SYSTEM.onZoneChange === "function") WEATHER_SYSTEM.onZoneChange(state, zone, logFn);
  }
  if (typeof saveGameState === "function") {
    saveGameState(state);
  }
  return true;
}

function createLeylineScoutMinigame(zone, state = typeof gameState !== "undefined" ? gameState : null) {
  const z = zone || getCurrentMapZone(state);
  const mut = getZoneMutation(z, state);
  const turn = Math.max(1, Math.floor(_mpF(state?.stageTurn, 1)));
  const rhythmHint = mut.active
    ? `Địa mạch đang ${mut.name} — nhịp linh khí dao động mạnh!`
    : `Địa mạch ${z.name} đang lưu chuyển — chọn hướng dẫn khí cho Lượt ải #${turn} trước khi tiến vào ải.`;

  return {
    id: "leyline-scout",
    kind: "leyline_scout",
    zoneId: z.id,
    title: `Minigame: Thăm Dò Địa Mạch • ${z.name} (Lượt #${turn})`,
    desc: `${rhythmHint} (Hiệu lực chỉ trong Lượt ải #${turn} và tự hết khi sang lượt mới)`,
    choices: [
      {
        id: "guide-calm",
        label: "1. Dẫn Khí Tĩnh Tâm",
        hint: "Lượt ải này giảm mức tăng Quỷ/Dị Hóa (x0.55), đổi lại -15% Tu Vi khởi đầu"
      },
      {
        id: "probe-leyline",
        label: "2. Dò Thám Địa Mạch",
        hint: "Lượt ải này +22% tỉ lệ rơi đồ & +10 Tu Vi thăm dò"
      },
      {
        id: "resonance-risk",
        label: "3. Cộng Hưởng Mạo Hiểm",
        hint: "Lượt ải này căn nhịp chuẩn (Trí Tuệ/May Mắn cao): +28 Tu Vi & +25% rơi đồ; trượt: -6 Minh Tâm & +3 Quỷ/Dị Hóa (x1.1)"
      }
    ]
  };
}

function triggerMutationSuppressionMinigame(mut, zone, state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || state.isDead || Number(state.hp) <= 0 || !mut || mut.tier !== "severe") return false;
  if (state.nguyenAnhChoice === "pending" || state.activeMinigame || state.activeTribulation || state.currentFoe || state.secretRealm) return false;
  const z = zone || getCurrentMapZone(state);
  state.activeMinigame = {
    id: "mutation-suppression",
    kind: "mutation_suppression",
    zoneId: z.id,
    title: `Minigame: Trấn Áp ${mut.name}`,
    desc: `${mut.name} bùng phát cuồng bạo tại ${z.name}! Chọn 1 thủ pháp trấn áp nhanh trước khi bước tiếp:`,
    choices: [
      {
        id: "seal-taint",
        label: "1. Tụ Tâm Ấn Kìm Ô Nhiễm",
        hint: "-12 Quỷ Hóa & -12 Dị Hóa, +8 Minh Tâm (an toàn)"
      },
      {
        id: "extract-essence",
        label: "2. Hấp Thu Dị Lực Phản Kích",
        hint: "+35 Tu Vi & cơ hội rơi đồ; đổi lại +6 Quỷ Hóa/Dị Hóa & -10 Minh Tâm"
      },
      {
        id: "draw-back",
        label: "3. Lùi Nửa Bước Điều Khí",
        hint: "-6 Quỷ Hóa & -6 Dị Hóa, +10 Tu Vi"
      }
    ]
  };
  if (typeof logFn === "function") {
    logFn(`[Trấn Áp Dị Biến] ${mut.name} đạt ngưỡng Cuồng Bạo — mở minigame trấn áp!`);
  }
  return true;
}

function resolveMapMinigameChoice(choiceId, state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || state.isDead || Number(state.hp) <= 0 || !state.activeMinigame) return false;
  const mg = state.activeMinigame;
  const _okMs=["seal-taint","extract-essence","draw-back"],_okLs=["guide-calm","probe-leyline","resonance-risk"];
  if (mg.kind === "mutation_suppression" ? !_okMs.includes(choiceId) : (mg.kind === "leyline_scout" ? !_okLs.includes(choiceId) : true)) return false;
  const zone = getCurrentMapZone(state);
  state.activeMinigame = null;

  if (mg.kind === "mutation_suppression") {
    if (choiceId === "seal-taint") {
      state.ghostTaint = Math.min(100, Math.max(0, _mpF(state.ghostTaint, 0) - 12));
      state.mutTaint = Math.min(100, Math.max(0, _mpF(state.mutTaint, 0) - 12));
      state.sanity = Math.max(0, Math.min(Math.max(1, _mpF(state.maxSanity, 100)), Math.max(0, _mpF(state.sanity, 0)) + 8));
      if (typeof logFn === "function") logFn(`[Trấn Áp] Tụ Tâm Ấn thành công: -12 Quỷ Hóa, -12 Dị Hóa, +8 Minh Tâm.`);
    } else if (choiceId === "extract-essence") {
      state.xp = Math.max(0, _mpF(state.xp, 0)) + 35;
      state.ghostTaint = Math.max(0, Math.min(100, _mpF(state.ghostTaint, 0) + 6));
      state.mutTaint = Math.max(0, Math.min(100, _mpF(state.mutTaint, 0) + 6));
      state.sanity = Math.max(0, Math.min(Math.max(1, _mpF(state.maxSanity, 100)), _mpF(state.sanity, 0) - 10));
      state.exposedToSpiritOrGhost = true;
      if (typeof logFn === "function") logFn(`[Trấn Áp] Hấp thu dư lực dị biến: +35 Tu Vi, nhưng +6 Quỷ/Dị Hóa và -10 Minh Tâm.`);
      if (typeof rollLootFromFoe === "function" && Math.random() < 0.65) {
        rollLootFromFoe({ name: `${zone.name} Dị Triều`, kind: "Boss" }, state, logFn);
      }
    } else {
      state.ghostTaint = Math.min(100, Math.max(0, _mpF(state.ghostTaint, 0) - 6));
      state.mutTaint = Math.min(100, Math.max(0, _mpF(state.mutTaint, 0) - 6));
      state.xp = Math.max(0, _mpF(state.xp, 0)) + 10;
      if (typeof logFn === "function") logFn(`[Trấn Áp] Lùi nửa bước điều khí: -6 Quỷ/Dị Hóa, +10 Tu Vi.`);
    }
    if (typeof syncZoneMutationState === "function") syncZoneMutationState(state, logFn);
    if (typeof syncTaintThresholds === "function") syncTaintThresholds();
    return true;
  }

  if (mg.kind === "leyline_scout") {
    state.leylineScoutDoneForEntry = true;
    const turn = Math.max(1, Math.floor(_mpF(state.stageTurn, 1)));
    if (choiceId === "guide-calm") {
      state.leylineScoutBuff = {
        mode: "guide-calm",
        stageTurn: turn,
        taintGainMult: 0.55,
        xpMultBonus: -0.15,
        lootMultBonus: 0,
        label: `Dẫn Khí Tĩnh Tâm (Lượt #${turn}: ô nhiễm x0.55, -15% Tu Vi)`
      };
      if (typeof logFn === "function") logFn(`[Thăm Dò Địa Mạch] Lượt #${turn} chọn Dẫn Khí Tĩnh Tâm: mức tăng Quỷ/Dị Hóa x0.55, -15% Tu Vi.`);
    } else if (choiceId === "probe-leyline") {
      state.xp = Math.max(0, _mpF(state.xp, 0)) + 10;
      state.leylineScoutBuff = {
        mode: "probe-leyline",
        stageTurn: turn,
        taintGainMult: 1.0,
        xpMultBonus: 0.05,
        lootMultBonus: 0.22,
        label: `Dò Thám Địa Mạch (Lượt #${turn}: +22% rơi đồ, +5% Tu Vi)`
      };
      if (typeof logFn === "function") logFn(`[Thăm Dò Địa Mạch] Lượt #${turn} dò thám thành công: +10 Tu Vi, +22% rơi đồ & +5% Tu Vi ở lượt này.`);
    } else {
      const edge = ((_mpF(state.attrs?.triTue, 10) + _mpF(state.attrs?.mayMan, 10)) - 20) * 0.015;
      const hit = Math.random() < Math.max(0.25, Math.min(0.85, 0.55 + edge));
      if (hit) {
        state.xp = Math.max(0, _mpF(state.xp, 0)) + 28;
        state.leylineScoutBuff = {
          mode: "resonance-hit",
          stageTurn: turn,
          taintGainMult: 1.0,
          xpMultBonus: 0.15,
          lootMultBonus: 0.25,
          label: `Cộng Hưởng Chuẩn (Lượt #${turn}: +15% Tu Vi & +25% rơi đồ)`
        };
        if (typeof logFn === "function") logFn(`[Thăm Dò Địa Mạch] Lượt #${turn} cộng hưởng chuẩn xác! +28 Tu Vi, +15% Tu Vi & +25% rơi đồ ở lượt này.`);
      } else {
        state.sanity = Math.max(0, Math.min(Math.max(1, _mpF(state.maxSanity, 100)), _mpF(state.sanity, 0) - 6));
        const _sc=typeof ELDRITCH_RULES_SYSTEM!=="undefined"&&typeof ELDRITCH_RULES_SYSTEM.scaleTaintGain==="function"?x=>Math.max(0,_mpF(ELDRITCH_RULES_SYSTEM.scaleTaintGain(state,x),x)):x=>x;
        const gLoss=_sc(3),mLoss=_sc(3);
        state.ghostTaint = Math.max(0, Math.min(100, _mpF(state.ghostTaint, 0) + gLoss));
        state.mutTaint = Math.max(0, Math.min(100, _mpF(state.mutTaint, 0) + mLoss));
        state.exposedToSpiritOrGhost = true;
        state.leylineScoutBuff = {
          mode: "resonance-miss",
          stageTurn: turn,
          taintGainMult: 1.1,
          xpMultBonus: 0,
          lootMultBonus: 0,
          label: `Cộng Hưởng Lệch Nhịp (Lượt #${turn}: ô nhiễm x1.1)`
        };
        if (typeof logFn === "function") logFn(`[Thăm Dò Địa Mạch] Lượt #${turn} lệch nhịp (-6 Minh Tâm, +${gLoss} Quỷ Hóa, +${mLoss} Dị Hóa) — vẫn tiến vào ải.`);
      }
    }

    if (!state.isDead && !(Number(state.hp) <= 0) && !state.activeScenario && typeof createStageEntryScenario === "function") {
      state.activeScenario = createStageEntryScenario(zone);
      if (typeof logFn === "function") logFn(`Tiến vào khu vực ${zone.name} (Lượt #${turn}) — chọn Đi tiếp hoặc Nhìn quanh.`);
    }
    if (typeof syncTaintThresholds === "function") syncTaintThresholds();
    return true;
  }

  return false;
}
