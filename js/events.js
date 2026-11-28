const EVENT_DATA = {
  zones: [
    { id: "vong-the", name: "Vọng Thê Biên Giới", minFloor: 1 },
    { id: "am-trach", name: "U Minh Cổ Trạch", minFloor: 2 },
    { id: "hu-vong-tam", name: "Hư Võng Hạch Tâm", minFloor: 3 },
    { id: "di-tich-co-thien", name: "Cổ Thiên Di Tích", minFloor: 4 }
  ],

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
  ]
};
