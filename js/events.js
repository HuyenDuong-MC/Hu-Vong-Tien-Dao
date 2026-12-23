const EVENT_DATA = {
  zoneIntros: {
    "vong-the-bien-gioi":
      "Sương xám giăng kín biên giới, tàn hồn vất vưởng theo bước chân ngươi. Ngươi chọn thẳng tiến sâu vào ải hay dừng lại nhìn quanh dò xét?",
    "hu-anh-tram-lam":
      "Rừng cổ thụ vặn vẹo, tiếng tụng kinh vọng ngược từ tán lá. Bóng cây dịch chuyển mỗi khi ngươi không nhìn thẳng vào chúng.",
    "u-minh-co-trach":
      "Đầm lầy cổ u tịch bốc hơi lạnh âm ti, từng chùm bọt khí vỡ ra mang theo mùi bùn mục lẫn linh khí quái dị.",
    "quy-khoc-co-tran":
      "Trận văn cổ rỉ máu dưới chân, tiếng khóc vọng lên từ từng đường khắc. Quỷ khí đặc đến mức có thể nếm được trên đầu lưỡi.",
    "hu-vong-hach-tam":
      "Lõi sương mù cuộn xoáy như mắt bão hư võng, nơi ranh giới thật giả bị bẻ cong từng nhịp thở.",
    "huyet-nguyet-te-dan":
      "Tế đàn đá cổ nhuốm sắc đỏ trăng khuyết, dư huyết quỷ tu tụ hội quanh bệ thờ vẫn còn hơi ấm quỷ dị.",
    "co-thien-di-tich":
      "Tường thành cổ thiên sụp đổ giữa mây mù, khắc đầy tàn văn cấm chế lẫn đạo vận thất truyền.",
    "suong-xam-co-thanh":
      "Thành quách hoang phế chìm sâu trong sương xám, mỗi dãy phố đổ nát đều giấu bóng hình dị biến.",
    "vo-gian-hu-hai":
      "Biển sương hư võng không đáy, sóng vỗ không thành tiếng. Tu sĩ sa đọa và cường địch tụ hội nơi đây, chờ kẻ lạc đường.",
    "hoang-tuyen-do-khau":
      "Bến đò vàng đục nối liền ranh giới sinh tử, thuyền cô độc lặng lẽ trôi giữa âm phong gào thét.",
    "thi-son-huyet-hai":
      "Núi xương biển máu cuộn trào oán niệm ngàn năm, huyết khí đặc quánh đan xen dị hóa từng lớp.",
    "phuc-to-than-mieu":
      "Thần miếu cổ xưa thờ phụng tồn tại khó lường, uy áp trầm mặc khiến đạo tâm dễ dao động ngay từ bước đầu.",
    "vo-thuong-hu-dien":
      "Đỉnh cao Hư Võng chi Địa — nơi địa mạch vặn xoắn cực hạn cùng cơ duyên vô thượng đang chờ kẻ dám bước tới."
  },

  scenarios: [
    {
      id: "nga-re-hu-anh",
      title: "Ngã Rẽ Hư Ảnh Trùng Điệp",
      desc: "Hai lối mòn dẫn vào sương xám: lối bên trái vang tiếng tụng kinh méo mó, lối bên phải có dấu chân rỉ máu.",
      step: 1,
      options: [
        { label: "Giao chiến với bóng đen chặn lối", type: "fight", nextStep: 2 },
        { label: "Đi vòng qua vách đá trơn trượt", type: "detour", nextStep: 2 },
        { label: "Ẩn nấp quan sát quy luật sương mù", type: "hide", nextStep: 2 },
        { label: "Thăm dò dấu vết bằng thần thức", type: "probe", nextStep: 2 },
        { label: "Dùng VP/SM linh dị mở đường máu", type: "eldritch", nextStep: 2 }
      ]
    },
    {
      id: "tham-uyen-sat-co",
      title: "Thâm Uyên Sát Cơ Hiện Hình",
      desc: "Áp lực linh dị dồn ép tứ phía. Mỗi bước tiến đều có thể mở ra đại cơ duyên hoặc chôn vùi tại chỗ.",
      step: 2,
      options: [
        { label: "Dốc toàn lực giao chiến phá vây", type: "fight", nextStep: 3 },
        { label: "Đi vòng sâu vào khe nứt nguy hiểm", type: "detour", nextStep: 3 },
        { label: "Ẩn nấp nín thở chờ sát khí lắng", type: "hide", nextStep: 3 },
        { label: "Thăm dò cổ trận giữa tâm bão", type: "probe", nextStep: 3 },
        { label: "Cưỡng ép dùng SM linh dị đổi bạo kích", type: "eldritch", nextStep: 3 }
      ]
    },
    {
      id: "chung-cuoc-hu-vong",
      title: "Ngưỡng Cửa Phần Thưởng Hay Tử Lộ",
      desc: "Cổ quang lóe lên trước mặt. Chỉ một quyết định cuối cùng sẽ định đoạt đại lợi hay cái chết bất thình lình.",
      step: 3,
      options: [
        { label: "Quyết chiến đoạt bảo vật trấn giữ", type: "fight", isFinale: true },
        { label: "Đi vòng trộm lấy lõi linh khí", type: "detour", isFinale: true },
        { label: "Ẩn nấp chờ thời cơ hốt trọn", type: "hide", isFinale: true },
        { label: "Thăm dò cấm chế bằng logic trận pháp", type: "probe", isFinale: true },
        { label: "Tế tâm thần dùng SM linh dị đoạt tạo hóa", type: "eldritch", isFinale: true }
      ]
    }
  ],

  minigame: {
    id: "tran-hon-pha-cam",
    title: "Minigame: Trấn Hồn / Phá Cấm Tức Thời",
    desc: "Cấm chế hư võng siết chặt thức hải và đạo đồ! Chọn nhanh 1 trong 3 cửa trước khi sát cơ giáng xuống:",
    choices: [
      {
        id: "guard-mind",
        label: "1. Giữ Tâm Trấn Hồn",
        hint: "+12 Minh Tâm • -5 Quỷ Hóa • +12 Tu Vi (rủi ro thấp)"
      },
      {
        id: "borrow-ghost",
        label: "2. Mượn Quỷ Lực Phá Cấm",
        hint: "+32 Tu Vi • Cơ hội rơi đồ • +10 Quỷ Hóa, +6 Dị Hóa, -8 Minh Tâm"
      },
      {
        id: "retreat-safe",
        label: "3. Rút Lui Bảo Toàn",
        hint: "Thoát ngã rẽ an toàn • +6 Tu Vi • -4 Minh Tâm (không tăng ô nhiễm)"
      }
    ]
  },

  daoguiAltar: {
    id: "te-dan-huyet-nhuc",
    step: typeof DAOGUI_CONFIG !== "undefined" && DAOGUI_CONFIG?.altar ? DAOGUI_CONFIG.altar.step : undefined,
    title: "Tế Đàn Huyết Nhục",
    desc: "Một tà điển cổ nằm giữa tế đàn, trang giấy thấm máu vẫn còn hơi ấm. Ngươi có thể nhặt lấy hoặc bỏ qua.",
    options: [
      { label: "Lại gần nhặt", action: "take" },
      { label: "Bỏ qua", action: "ignore" }
    ]
  }
};

function createDaoguiAltarScenario() {
  if (typeof EVENT_DATA === "undefined" || !EVENT_DATA.daoguiAltar) return null;
  const event = EVENT_DATA.daoguiAltar;
  return {
    id: event.id,
    kind: "daogui-altar",
    step: event.step,
    title: event.title,
    desc: event.desc,
    options: (event.options || []).map((option) => ({ ...option }))
  };
}
