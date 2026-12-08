# v1.8 Đợt 1 — Suy Tàn / Ô Nhiễm Thế Giới / Hắc Triều

Chép đè các file này vào repo (giữ nguyên đường dẫn):

- js/world-decay.js   (MỚI)
- js/state.js         (+ hacTrieu: null)
- js/engine.js        (hook: chết, mỗi lượt đi ải, scale quái)
- js/eldritch-rules.js(hook: chết)
- js/ui.js            (+ 1 dòng render)
- index.html          (+ script world-decay.js, + khối Suy Tàn)
- style.css           (+ CSS cuối file)

Chỉnh cân bằng: WORLD_DECAY_CONFIG đầu file js/world-decay.js.
Thử nhanh: mở console trình duyệt, gõ WORLD_DECAY.setDecay(60).
