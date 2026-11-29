const MAP_SYSTEM = {
  zones: [
    {
      id: "vong-the-bien-gioi",
      name: "Vọng Thê Biên Giới",
      minFloor: 1,
      danger: "Thấp",
      desc: "Sương xám giăng lối, tàn hồn vất vưởng — phù hợp dò đường và tích lũy Tu Vi."
    },
    {
      id: "hu-anh-tram-lam",
      name: "Hư Ảnh Trẫm Lâm",
      minFloor: 1,
      danger: "Trung Bình",
      desc: "Rừng cổ thụ vặn vẹo, tiếng tụng kinh vọng ngược — nhiều biến cố và quái dị hóa."
    },
    {
      id: "quy-khoc-co-tran",
      name: "Quỷ Khốc Cổ Trận",
      minFloor: 2,
      danger: "Cao",
      desc: "Trận văn cổ xưa rỉ máu, quỷ khí đặc quánh — nguy cơ cao nhưng nhiều cơ hội."
    },
    {
      id: "vo-gian-hu-hai",
      name: "Vô Gián Hư Hải",
      minFloor: 3,
      danger: "Cực Nguy",
      desc: "Biển sương hư võng không đáy, nơi tu sĩ sa đọa và cường địch tụ hội."
    }
  ]
};

function getMapZones() {
  if (Array.isArray(MAP_SYSTEM.zones) && MAP_SYSTEM.zones.length > 0) {
    return MAP_SYSTEM.zones;
  }
  if (typeof EVENT_DATA !== "undefined" && Array.isArray(EVENT_DATA.zones) && EVENT_DATA.zones.length > 0) {
    return EVENT_DATA.zones;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.zones) || [];
}

function getCurrentMapZone(state = gameState) {
  const zones = getMapZones();
  const idx = Math.max(0, Math.min(zones.length - 1, Number(state?.zoneIndex || 0)));
  return zones[idx] || zones[0] || { id: "vong-the-bien-gioi", name: "Vọng Thê Biên Giới", minFloor: 1 };
}

function canEnterMapZone(zone, state = gameState) {
  if (!zone) return false;
  const reqFloor = Number(zone.minFloor || 1);
  const currentFloor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm().floor || 1) : 1;
  return currentFloor >= reqFloor;
}

function travelToMapZone(zoneId, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  const zones = getMapZones();
  const targetIndex = zones.findIndex((z) => z.id === zoneId || z.name === zoneId || String(z.id) === String(zoneId));
  if (targetIndex < 0) return false;

  const zone = zones[targetIndex];
  if (!canEnterMapZone(zone, state)) {
    if (logFn) {
      const currentFloor = typeof getCurrentRealm === "function" ? getCurrentRealm().floor : 1;
      logFn(`Chưa thể tới ${zone.name}: cần đạt Tầng ${zone.minFloor} (hiện tại Tầng ${currentFloor}).`);
    }
    return false;
  }

  state.zoneIndex = targetIndex;
  state.currentFoe = null;
  state.activeScenario = null;

  if (logFn) {
    logFn(`Bản đồ: đã di chuyển tới ${zone.name}. Bấm "Tiến Vào Ải" để bắt đầu khám phá.`);
  }
  if (typeof saveGameState === "function") {
    saveGameState(state);
  }
  return true;
}
