// Patch cho js/items.js: chuẩn hóa ID vk-huyen-thiet-trong-chuy
const NORMALIZED_THIET_CHUY_ID = "vk-huyen-thiet-trong-chuy";

if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.equipment)) {
  ITEM_DATA.equipment = ITEM_DATA.equipment.map((eq) => {
    if (!eq || typeof eq !== "object") return eq;
    if (eq.id === "vk-huyen-thiet-trong-chuỳ") {
      return {
        ...eq,
        id: NORMALIZED_THIET_CHUY_ID,
        rarity: eq.rarity || "Linh Phẩm"
      };
    }
    return eq;
  });
}
