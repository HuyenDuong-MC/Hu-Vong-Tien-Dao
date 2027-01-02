(function(global){
"use strict";
var TS=32;
var CHAR_TO_ID={".":0,"p":1,"#":2,"T":3,"~":4,"L":5,"G":6,"A":7,"B":8};
var SOLID={0:false,1:false,2:true,3:true,4:true,5:false,6:false,7:true,8:false};
var BASE_GRID=[
"##################",
"#T..A..pGpp..A..T#",
"#...p..pppp..p...#",
"#..ppp..p...ppp..#",
"#T.p.B..L...B.p.T#",
"#..pppppppppppp..#",
"#~~.p..p..p..p.~~#",
"#~~.p..p..p..p.~~#",
"#...ppp...ppp....#",
"#T..A..ppp..A...T#",
"#...B...p...B....#",
"##################"
];
var PALETTES={
"default":{g0:"#1c2228",g1:"#262e36",p0:"#353e47",p1:"#283038",w0:"#11161b",w1:"#3c4650",tr:"#1b2520",wa:"#131e24",fo:"#8b9baa",ac:"#7fd1c9"},
"vong-the-bien-gioi":{g0:"#1b2126",g1:"#242c33",p0:"#39424b",p1:"#2a323a",w0:"#101419",w1:"#434f5a",tr:"#1e2724",wa:"#162229",fo:"#90a2b0",ac:"#7fd1c9"},
"hu-anh-tram-lam":{g0:"#17201b",g1:"#212c24",p0:"#2d3a30",p1:"#232e26",w0:"#0e1410",w1:"#364638",tr:"#15261b",wa:"#13201e",fo:"#7f998a",ac:"#9ee0a8"},
"u-minh-co-trach":{g0:"#171e20",g1:"#1f282a",p0:"#2f3b3b",p1:"#242f30",w0:"#0e1315",w1:"#3a4848",tr:"#1a2422",wa:"#101b1c",fo:"#7b9391",ac:"#67c9b0"},
"quy-khoc-co-tran":{g0:"#20171a",g1:"#2b1e23",p0:"#422b32",p1:"#302026",w0:"#140d10",w1:"#52353d",tr:"#28171c",wa:"#1f1116",fo:"#a57a83",ac:"#e05b70"},
"suong-xam-co-thanh":{g0:"#1c2024",g1:"#262c31",p0:"#3b4248",p1:"#2c3238",w0:"#111519",w1:"#475058",tr:"#1d2522",wa:"#151e24",fo:"#9aa5ae",ac:"#8ec7c2"},
"co-thien-di-tich":{g0:"#1b1e22",g1:"#252a30",p0:"#3a4046",p1:"#2b3036",w0:"#111418",w1:"#4b525a",tr:"#1f2622",wa:"#141c24",fo:"#9ba6ac",ac:"#d8b97c"},
"huyet-nguyet-te-dan":{g0:"#241619",g1:"#311c21",p0:"#4a2830",p1:"#361d24",w0:"#160c0f",w1:"#5d323b",tr:"#2b151a",wa:"#290f16",fo:"#c1707c",ac:"#ff5e6c"},
"hoang-tuyen-do-khau":{g0:"#221f17",g1:"#2e291d",p0:"#433b28",p1:"#332c1f",w0:"#15120d",w1:"#544930",tr:"#282315",wa:"#3a2d15",fo:"#b8a472",ac:"#e6c36b"},
"vo-gian-hu-hai":{g0:"#181a24",g1:"#202330",p0:"#31364a",p1:"#25293a",w0:"#0d0e16",w1:"#404660",tr:"#1a1e2e",wa:"#101424",fo:"#8790b8",ac:"#9d8cff"},
"thi-son-huyet-hai":{g0:"#251416",g1:"#331a1d",p0:"#4a2529",p1:"#371b1f",w0:"#170b0d",w1:"#5e2f34",tr:"#2b1215",wa:"#330d11",fo:"#bf6d73",ac:"#ff5454"},
"phuc-to-than-mieu":{g0:"#1b211e",g1:"#242d29",p0:"#39433d",p1:"#2a322e",w0:"#101513",w1:"#47534c",tr:"#1b2620",wa:"#13201e",fo:"#8ea096",ac:"#84ccb6"},
"hu-vong-hach-tam":{g0:"#1b2124",g1:"#252d31",p0:"#3a4348",p1:"#2c3439",w0:"#101518",w1:"#4a545a",tr:"#1c2624",wa:"#141f22",fo:"#91a3a8",ac:"#7ec8c0"},
"vo-thuong-hu-dien":{g0:"#1c2023",g1:"#272c30",p0:"#3d4347",p1:"#2e3338",w0:"#111417",w1:"#4e555b",tr:"#202624",wa:"#172026",fo:"#9ea8ae",ac:"#b8c6cc"},
"thien-ngoai-tang-vuc":{g0:"#1c2123",g1:"#262d30",p0:"#3b4246",p1:"#2c3236",w0:"#111517",w1:"#4c5459",tr:"#1f2523",wa:"#162024",fo:"#9aa6aa",ac:"#b4c4c8"}
};
var BASE_ENTITIES=[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",x:8,y:1,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",x:8,y:4,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",x:4,y:5,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",x:13,y:5,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Tàn Hồn Biên Giới",x:12,y:8,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",x:2,y:2,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",x:15,y:10,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",x:3,y:9,minTaint:50,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
];
var SAFE_HUB_ID="hanh-tran-bien-gioi";
var SAFE_HUB_MAP={
id:SAFE_HUB_ID,
name:"Hành Trấn Biên Giới",
safeHub:true,
chaosTier:0,
isLayered:true,
structuresAbove:false,
layoutVersion:1,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/hanh-tran-bien-gioi/ground.webp",
structures:"assets/maps/hanh-tran-bien-gioi/structures.webp"
},
spawn:{nx:0.51,ny:0.61,facing:"up"},
palette:PALETTES["vong-the-bien-gioi"],
entities:[
{id:"city_gate",kind:"city_gate",name:"Cổng Thành Hành Trấn",nx:0.655,ny:0.44,radius:0.085,hint:"Chạm hoặc bấm E để mở danh sách khu vực"},
{id:"portal_hau_tran",kind:"town_portal",name:"Ngõ Sang Hậu Trấn",targetSubZoneId:"hau-tran",nx:0.29,ny:0.27,radius:0.075,hint:"Vào khu phố cổ phía sau (Vạn Bảo Lâu, Tửu Lâu, Dược Phố)"}
],
walkableBridge:[[0.43,0.68],[0.52,0.74],[0.41,0.91],[0.32,0.85]],
colliders:[
{id:"wall-top-left",kind:"wall",pts:[[0,0],[0.60,0],[0.60,0.39],[0.50,0.39],[0.36,0.25],[0.26,0.13],[0,0.06]]},
{id:"gate-arch",kind:"wall",pts:[[0.60,0],[0.72,0],[0.72,0.41],[0.60,0.39]]},
{id:"wall-top-right",kind:"wall",pts:[[0.72,0],[1,0],[1,0.58],[0.88,0.58],[0.72,0.51]]},
{id:"wall-bottom-right",kind:"wall",pts:[[0.76,0.82],[1,0.58],[1,1],[0.76,1]]},
{id:"ruin-wall-upper",kind:"wall",pts:[[0.18,0.27],[0.32,0.35],[0.32,0.42],[0.25,0.47],[0.18,0.36]]},
{id:"ruin-wall-lower",kind:"wall",pts:[[0,0.46],[0.20,0.57],[0.20,0.64],[0,0.57]]},
{id:"tower-left",kind:"tower",pts:[[0.21,0.57],[0.41,0.58],[0.41,0.68],[0.21,0.65]]},
{id:"tower-right",kind:"tower",pts:[[0.55,0.71],[0.77,0.77],[0.77,0.88],[0.55,0.80]]},
{id:"moat-left",kind:"water",pts:[[0,0.61],[0.44,0.75],[0.36,0.86],[0,0.77]]},
{id:"moat-right",kind:"water",pts:[[0.50,0.81],[0.83,0.95],[0.80,1],[0.42,1],[0.43,0.90]]}
],
lights:[
{x:0.655,y:0.435,r:0.085,color:"95,245,220",alpha:0.32,kind:"gate"},
{x:0.600,y:0.305,r:0.042,color:"110,245,215",alpha:0.26,kind:"lantern"},
{x:0.726,y:0.365,r:0.042,color:"110,245,215",alpha:0.26,kind:"lantern"},
{x:0.432,y:0.605,r:0.045,color:"110,245,215",alpha:0.24,kind:"lantern"},
{x:0.527,y:0.672,r:0.045,color:"110,245,215",alpha:0.24,kind:"lantern"},
{x:0.292,y:0.805,r:0.042,color:"110,245,215",alpha:0.22,kind:"lantern"},
{x:0.428,y:0.905,r:0.042,color:"110,245,215",alpha:0.22,kind:"lantern"},
{x:0.553,y:0.415,r:0.055,color:"255,158,72",alpha:0.28,kind:"brazier"},
{x:0.711,y:0.485,r:0.055,color:"255,158,72",alpha:0.28,kind:"brazier"}
]
};
var LAYERED_ZONE_CONFIGS={
"vong-the-bien-gioi":{
id:"vong-the-bien-gioi",
name:"Vọng Thê Biên Giới",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/vong-the-bien-gioi/ground.webp",
structures:"assets/maps/vong-the-bien-gioi/structures.webp"
},
spawn:{nx:0.76,ny:0.65,facing:"up"},
palette:PALETTES["vong-the-bien-gioi"],
fog:{color:"172,190,198",alpha:0.09},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.53,ny:0.85,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.75,ny:0.52,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.30,ny:0.86,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.34,ny:0.44,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Vọng Thê Biên Giới",nx:0.60,ny:0.59,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.18,ny:0.37,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.83,ny:0.42,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.48,ny:0.58,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"vt-sky-north",kind:"wall",pts:[[0,0],[1,0],[1,0.20],[0,0.20]]},
{id:"vt-chasm-mid",kind:"water",pts:[[0.44,0.34],[0.62,0.34],[0.61,0.52],[0.45,0.52]]},
{id:"vt-chasm-south",kind:"water",pts:[[0.10,0.56],[0.46,0.58],[0.47,0.77],[0.09,0.76]]},
{id:"vt-cliff-east",kind:"wall",pts:[[0.89,0.20],[1,0.20],[1,1],[0.80,1],[0.81,0.77],[0.89,0.74]]},
{id:"vt-west-edge",kind:"wall",pts:[[0,0.20],[0.10,0.20],[0.10,1],[0,1]]},
{id:"vt-tents-nw",kind:"wall",pts:[[0.15,0.21],[0.41,0.21],[0.41,0.33],[0.15,0.32]]},
{id:"vt-bottom-ridge",kind:"wall",pts:[[0.10,0.94],[0.79,0.94],[0.79,1],[0.10,1]]}
],
lights:[
{x:0.308,y:0.325,r:0.048,color:"255,152,66",alpha:0.26,kind:"brazier"},
{x:0.391,y:0.535,r:0.046,color:"255,152,66",alpha:0.24,kind:"brazier"},
{x:0.445,y:0.485,r:0.044,color:"255,152,66",alpha:0.22,kind:"brazier"},
{x:0.238,y:0.725,r:0.036,color:"255,176,92",alpha:0.20,kind:"lantern"},
{x:0.334,y:0.865,r:0.036,color:"255,176,92",alpha:0.20,kind:"lantern"},
{x:0.530,y:0.840,r:0.065,color:"110,225,212",alpha:0.20,kind:"gate"}
]
},
"hu-anh-tram-lam":{
id:"hu-anh-tram-lam",
name:"Hư Ảnh Trầm Lâm",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/hu-anh-tram-lam/ground.webp",
structures:"assets/maps/hu-anh-tram-lam/structures.webp"
},
spawn:{nx:0.51,ny:0.57,facing:"up"},
palette:PALETTES["hu-anh-tram-lam"],
fog:{color:"146,184,168",alpha:0.10},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.70,ny:0.39,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.51,ny:0.47,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.31,ny:0.39,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.25,ny:0.82,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Hư Ảnh Trầm Lâm",nx:0.78,ny:0.34,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.77,ny:0.81,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.23,ny:0.35,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.64,ny:0.69,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"ha-forest-north",kind:"wall",pts:[[0,0],[1,0],[1,0.22],[0,0.22]]},
{id:"ha-shrine-nw",kind:"wall",pts:[[0,0.22],[0.27,0.22],[0.27,0.31],[0.16,0.31],[0.16,0.66],[0,0.66]]},
{id:"ha-phonebooth",kind:"wall",pts:[[0,0.66],[0.18,0.66],[0.18,0.85],[0,0.85]]},
{id:"ha-stream-west",kind:"water",pts:[[0.16,0.47],[0.41,0.49],[0.38,0.63],[0.16,0.62]]},
{id:"ha-stream-north",kind:"water",pts:[[0.41,0.22],[0.60,0.22],[0.59,0.41],[0.42,0.40]]},
{id:"ha-stream-south",kind:"water",pts:[[0.38,0.77],[0.61,0.76],[0.61,1],[0.36,1]]},
{id:"ha-stream-east",kind:"water",pts:[[0.69,0.47],[1,0.47],[1,0.72],[0.69,0.70]]},
{id:"ha-forest-east",kind:"wall",pts:[[0.90,0.22],[1,0.22],[1,1],[0.90,1]]}
],
lights:[
{x:0.573,y:0.438,r:0.046,color:"168,238,184",alpha:0.26,kind:"lantern"},
{x:0.258,y:0.865,r:0.044,color:"196,238,162",alpha:0.24,kind:"lantern"},
{x:0.855,y:0.425,r:0.080,color:"105,228,206",alpha:0.24,kind:"gate"},
{x:0.700,y:0.385,r:0.060,color:"120,226,204",alpha:0.18,kind:"gate"}
]
},
"u-minh-co-trach":{
id:"u-minh-co-trach",
name:"U Minh Cổ Trạch",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/u-minh-co-trach/ground.webp",
structures:"assets/maps/u-minh-co-trach/structures.webp"
},
spawn:{nx:0.38,ny:0.68,facing:"up"},
palette:PALETTES["u-minh-co-trach"],
fog:{color:"142,178,176",alpha:0.10},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.56,ny:0.57,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.67,ny:0.44,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.23,ny:0.78,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.80,ny:0.33,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • U Minh Cổ Trạch",nx:0.52,ny:0.33,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.16,ny:0.48,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.74,ny:0.83,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.28,ny:0.51,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"um-mansion-north",kind:"wall",pts:[[0.22,0],[0.64,0],[0.64,0.28],[0.22,0.28]]},
{id:"um-marsh-nw",kind:"water",pts:[[0,0],[0.22,0],[0.22,0.35],[0,0.35]]},
{id:"um-canal-mid",kind:"water",pts:[[0.28,0.29],[0.49,0.29],[0.49,0.44],[0.28,0.44]]},
{id:"um-house-sw",kind:"wall",pts:[[0.20,0.58],[0.31,0.58],[0.31,0.70],[0.20,0.70]]},
{id:"um-house-center",kind:"wall",pts:[[0.41,0.45],[0.52,0.45],[0.52,0.55],[0.41,0.55]]},
{id:"um-house-south",kind:"wall",pts:[[0.46,0.65],[0.57,0.65],[0.57,0.76],[0.46,0.76]]},
{id:"um-marsh-south",kind:"water",pts:[[0.33,0.81],[0.64,0.81],[0.64,1],[0.33,1]]},
{id:"um-marsh-east",kind:"water",pts:[[0.66,0.49],[1,0.49],[1,0.73],[0.66,0.72]]},
{id:"um-pavilion-ne",kind:"wall",pts:[[0.86,0],[1,0],[1,0.48],[0.86,0.48]]}
],
lights:[
{x:0.309,y:0.772,r:0.042,color:"235,92,74",alpha:0.26,kind:"lantern"},
{x:0.802,y:0.185,r:0.044,color:"235,92,74",alpha:0.24,kind:"lantern"},
{x:0.908,y:0.205,r:0.044,color:"235,92,74",alpha:0.24,kind:"lantern"},
{x:0.560,y:0.565,r:0.068,color:"105,212,196",alpha:0.20,kind:"gate"}
]
},
"quy-khoc-co-tran":{
id:"quy-khoc-co-tran",
name:"Quỷ Khốc Cổ Trận",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/quy-khoc-co-tran/ground.webp",
structures:"assets/maps/quy-khoc-co-tran/structures.webp"
},
spawn:{nx:0.50,ny:0.52,facing:"up"},
palette:PALETTES["quy-khoc-co-tran"],
fog:{color:"168,148,154",alpha:0.10},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.25,ny:0.77,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.51,ny:0.45,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.37,ny:0.64,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.78,ny:0.24,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Quỷ Khốc Cổ Trận",nx:0.62,ny:0.51,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.13,ny:0.24,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.76,ny:0.68,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.41,ny:0.36,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"qk-sky-north",kind:"wall",pts:[[0,0],[1,0],[1,0.16],[0,0.16]]},
{id:"qk-cliff-west",kind:"wall",pts:[[0,0.16],[0.04,0.16],[0.04,0.34],[0.18,0.34],[0.18,0.44],[0.11,0.52],[0.11,0.64],[0,0.64]]},
{id:"qk-guardhouse-sw",kind:"wall",pts:[[0,0.64],[0.19,0.64],[0.19,0.86],[0,0.86]]},
{id:"qk-cliff-south",kind:"wall",pts:[[0.36,0.85],[0.86,0.78],[1,0.68],[1,1],[0.34,1]]},
{id:"qk-overpass-mid",kind:"wall",pts:[[0.43,0.16],[0.55,0.16],[0.60,0.39],[0.52,0.41],[0.47,0.31],[0.42,0.23]]},
{id:"qk-overpass-east",kind:"wall",pts:[[0.67,0.45],[0.81,0.39],[1,0.39],[1,0.57],[0.82,0.57],[0.67,0.57]]},
{id:"qk-puddle-west",kind:"water",pts:[[0.24,0.46],[0.38,0.47],[0.37,0.56],[0.24,0.55]]},
{id:"qk-puddle-south",kind:"water",pts:[[0.52,0.66],[0.65,0.66],[0.65,0.77],[0.53,0.77]]},
{id:"qk-pillar-nw",kind:"wall",pts:[[0.22,0.28],[0.28,0.28],[0.28,0.39],[0.22,0.39]]},
{id:"qk-pillar-w",kind:"wall",pts:[[0.18,0.48],[0.23,0.48],[0.23,0.60],[0.18,0.60]]},
{id:"qk-pillar-sw",kind:"wall",pts:[[0.42,0.71],[0.48,0.71],[0.48,0.84],[0.42,0.84]]},
{id:"qk-pillar-se",kind:"wall",pts:[[0.81,0.58],[0.88,0.58],[0.88,0.68],[0.81,0.68]]},
{id:"qk-altar-ne-edge",kind:"wall",pts:[[0.89,0.16],[1,0.16],[1,0.39],[0.89,0.39]]}
],
lights:[
{x:0.668,y:0.268,r:0.044,color:"255,152,72",alpha:0.24,kind:"brazier"},
{x:0.775,y:0.348,r:0.044,color:"255,152,72",alpha:0.24,kind:"brazier"},
{x:0.525,y:0.835,r:0.042,color:"255,148,78",alpha:0.22,kind:"brazier"},
{x:0.250,y:0.765,r:0.068,color:"224,96,118",alpha:0.20,kind:"gate"}
]
},
"suong-xam-co-thanh":{
id:"suong-xam-co-thanh",
name:"Sương Xám Cổ Thành",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/suong-xam-co-thanh/ground.webp",
structures:"assets/maps/suong-xam-co-thanh/structures.webp"
},
spawn:{nx:0.54,ny:0.58,facing:"up"},
palette:PALETTES["suong-xam-co-thanh"],
fog:{color:"168,180,186",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.50,ny:0.80,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.45,ny:0.46,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.65,ny:0.52,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.21,ny:0.72,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Sương Xám Cổ Thành",nx:0.37,ny:0.32,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.81,ny:0.40,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.19,ny:0.58,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.41,ny:0.65,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"sx-north-wall",kind:"wall",pts:[[0,0],[1,0],[1,0.26],[0.42,0.26],[0.42,0.28],[0.34,0.28],[0.34,0.26],[0,0.26]]},
{id:"sx-apartments-mid",kind:"wall",pts:[[0.42,0.26],[0.88,0.26],[0.88,0.35],[0.66,0.45],[0.57,0.48],[0.50,0.42],[0.42,0.34]]},
{id:"sx-houses-nw",kind:"wall",pts:[[0,0.26],[0.31,0.26],[0.31,0.42],[0.22,0.52],[0,0.52]]},
{id:"sx-house-mid-left",kind:"wall",pts:[[0.24,0.40],[0.41,0.40],[0.41,0.61],[0.25,0.62]]},
{id:"sx-house-sw",kind:"wall",pts:[[0,0.52],[0.15,0.52],[0.15,0.72],[0,0.72]]},
{id:"sx-wall-sw",kind:"wall",pts:[[0.08,0.84],[0.45,0.84],[0.45,1],[0.08,1]]},
{id:"sx-wall-se-rubble",kind:"wall",pts:[[0.55,0.75],[0.78,0.64],[1,0.52],[1,1],[0.55,1]]},
{id:"sx-ruin-east",kind:"wall",pts:[[0.73,0.48],[0.92,0.44],[0.96,0.55],[0.75,0.64]]},
{id:"sx-house-far-east",kind:"wall",pts:[[0.89,0.31],[1,0.31],[1,0.52],[0.91,0.46]]}
],
lights:[
{x:0.228,y:0.415,r:0.036,color:"245,108,82",alpha:0.24,kind:"lantern"},
{x:0.418,y:0.455,r:0.036,color:"245,108,82",alpha:0.22,kind:"lantern"},
{x:0.612,y:0.365,r:0.036,color:"245,108,82",alpha:0.22,kind:"lantern"},
{x:0.889,y:0.425,r:0.038,color:"245,108,82",alpha:0.24,kind:"lantern"},
{x:0.500,y:0.790,r:0.068,color:"142,199,194",alpha:0.20,kind:"gate"}
]
},
"co-thien-di-tich":{
id:"co-thien-di-tich",
name:"Cổ Thiên Di Tích",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/co-thien-di-tich/ground.webp",
structures:"assets/maps/co-thien-di-tich/structures.webp"
},
spawn:{nx:0.50,ny:0.47,facing:"up"},
palette:PALETTES["co-thien-di-tich"],
fog:{color:"172,188,192",alpha:0.10},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.16,ny:0.76,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.50,ny:0.39,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.37,ny:0.52,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.70,ny:0.27,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Cổ Thiên Di Tích",nx:0.62,ny:0.47,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.80,ny:0.74,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.27,ny:0.70,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.54,ny:0.56,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"ct-sky-nw",kind:"wall",pts:[[0,0],[0.68,0],[0.68,0.24],[0.58,0.31],[0.42,0.31],[0.28,0.39],[0,0.39]]},
{id:"ct-armillary",kind:"wall",pts:[[0.25,0.12],[0.43,0.12],[0.43,0.39],[0.25,0.39]]},
{id:"ct-cliff-west",kind:"wall",pts:[[0,0.39],[0.29,0.39],[0.29,0.58],[0.15,0.62],[0,0.62]]},
{id:"ct-pavilion-ne",kind:"wall",pts:[[0.68,0],[1,0],[1,0.32],[0.76,0.32],[0.70,0.23],[0.68,0.18]]},
{id:"ct-overpass-east",kind:"wall",pts:[[0.71,0.32],[1,0.32],[1,0.66],[0.78,0.66],[0.70,0.55],[0.70,0.38]]},
{id:"ct-abyss-south",kind:"water",pts:[[0.23,0.82],[0.40,0.67],[0.61,0.67],[0.72,0.79],[0.72,1],[0.20,1]]},
{id:"ct-edge-se",kind:"wall",pts:[[0.89,0.66],[1,0.66],[1,1],[0.72,1],[0.72,0.84],[0.89,0.82]]},
{id:"ct-cliff-sw",kind:"wall",pts:[[0,0.78],[0.09,0.78],[0.09,1],[0,1]]}
],
lights:[
{x:0.345,y:0.220,r:0.072,color:"224,186,104",alpha:0.22,kind:"lantern"},
{x:0.500,y:0.460,r:0.075,color:"148,214,202",alpha:0.16,kind:"gate"},
{x:0.688,y:0.165,r:0.038,color:"245,108,82",alpha:0.22,kind:"lantern"},
{x:0.160,y:0.755,r:0.065,color:"168,218,198",alpha:0.20,kind:"gate"}
]
},
"hoang-tuyen-do-khau":{
id:"hoang-tuyen-do-khau",
name:"Hoàng Tuyền Độ Khẩu",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/hoang-tuyen-do-khau/ground.webp",
structures:"assets/maps/hoang-tuyen-do-khau/structures.webp"
},
spawn:{nx:0.34,ny:0.68,facing:"up"},
palette:PALETTES["hoang-tuyen-do-khau"],
fog:{color:"152,168,162",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.13,ny:0.80,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.66,ny:0.46,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.44,ny:0.72,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.88,ny:0.24,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Hoàng Tuyền Độ Khẩu",nx:0.26,ny:0.46,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.53,ny:0.27,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.74,ny:0.42,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.25,ny:0.74,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"ht-river-north",kind:"water",pts:[[0,0],[0.70,0],[0.70,0.22],[0.54,0.22],[0.45,0.16],[0.40,0.21],[0.46,0.29],[0.38,0.34],[0.15,0.31],[0.09,0.38],[0,0.38]]},
{id:"ht-river-between-piers",kind:"water",pts:[[0.22,0.34],[0.40,0.22],[0.56,0.36],[0.40,0.46]]},
{id:"ht-river-sw",kind:"water",pts:[[0,0.38],[0.10,0.38],[0.31,0.58],[0.22,0.68],[0,0.68]]},
{id:"ht-pavilion-kiosk",kind:"wall",pts:[[0.40,0.47],[0.58,0.47],[0.65,0.60],[0.65,0.72],[0.52,0.72],[0.40,0.62]]},
{id:"ht-drain-river-south",kind:"water",pts:[[0.38,0.82],[0.76,0.64],[0.88,0.76],[1,0.76],[1,1],[0.32,1]]},
{id:"ht-asphalt-se",kind:"wall",pts:[[0.74,0.54],[1,0.54],[1,0.78],[0.74,0.68]]},
{id:"ht-willow-sw",kind:"wall",pts:[[0.28,0.84],[0.43,0.84],[0.43,1],[0.28,1]]},
{id:"ht-graves-north",kind:"wall",pts:[[0.70,0],[0.96,0],[0.96,0.14],[0.84,0.20],[0.70,0.26]]},
{id:"ht-graves-east",kind:"wall",pts:[[0.85,0.35],[1,0.28],[1,0.54],[0.82,0.54]]}
],
lights:[
{x:0.410,y:0.482,r:0.036,color:"242,96,74",alpha:0.24,kind:"lantern"},
{x:0.568,y:0.515,r:0.036,color:"242,96,74",alpha:0.24,kind:"lantern"},
{x:0.504,y:0.635,r:0.038,color:"242,96,74",alpha:0.24,kind:"lantern"},
{x:0.130,y:0.795,r:0.068,color:"230,195,107",alpha:0.20,kind:"gate"}
]
},
"huyet-nguyet-te-dan":{
id:"huyet-nguyet-te-dan",
name:"Huyết Nguyệt Tế Đàn",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/huyet-nguyet-te-dan/ground.webp",
structures:"assets/maps/huyet-nguyet-te-dan/structures.webp"
},
spawn:{nx:0.51,ny:0.58,facing:"up"},
palette:PALETTES["huyet-nguyet-te-dan"],
fog:{color:"168,118,124",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.27,ny:0.76,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.51,ny:0.49,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.36,ny:0.65,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.74,ny:0.33,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Huyết Nguyệt Tế Đàn",nx:0.61,ny:0.58,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.21,ny:0.31,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.78,ny:0.56,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.44,ny:0.67,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"hn-sky-nw",kind:"wall",pts:[[0,0],[0.36,0],[0.36,0.22],[0.19,0.22],[0.07,0.32],[0.07,0.62],[0,0.62]]},
{id:"hn-cliff-west-below-deck",kind:"wall",pts:[[0.07,0.39],[0.24,0.39],[0.24,0.52],[0.15,0.62],[0.07,0.62]]},
{id:"hn-overpass-north",kind:"wall",pts:[[0.36,0],[0.69,0],[0.69,0.28],[0.62,0.33],[0.36,0.33]]},
{id:"hn-temple-apt-ne",kind:"wall",pts:[[0.69,0],[1,0],[1,0.42],[0.85,0.42],[0.81,0.27],[0.69,0.27]]},
{id:"hn-cliff-east",kind:"wall",pts:[[0.85,0.42],[1,0.42],[1,1],[0.74,1],[0.76,0.78],[0.86,0.68]]},
{id:"hn-shack-sw",kind:"wall",pts:[[0,0.62],[0.19,0.62],[0.19,0.88],[0,0.88]]},
{id:"hn-cliff-south",kind:"wall",pts:[[0.35,0.88],[0.76,0.86],[0.76,1],[0.34,1]]},
{id:"hn-pillar-nw",kind:"wall",pts:[[0.31,0.47],[0.35,0.47],[0.35,0.55],[0.31,0.55]]},
{id:"hn-pillar-n1",kind:"wall",pts:[[0.41,0.37],[0.47,0.37],[0.47,0.45],[0.41,0.45]]},
{id:"hn-pillar-n2",kind:"wall",pts:[[0.57,0.37],[0.64,0.37],[0.64,0.44],[0.57,0.44]]},
{id:"hn-pillar-e",kind:"wall",pts:[[0.71,0.49],[0.75,0.49],[0.75,0.57],[0.71,0.57]]},
{id:"hn-pillar-se",kind:"wall",pts:[[0.68,0.64],[0.74,0.64],[0.74,0.73],[0.68,0.73]]},
{id:"hn-pillar-s2",kind:"wall",pts:[[0.58,0.73],[0.62,0.73],[0.62,0.81],[0.58,0.81]]},
{id:"hn-pillar-s1",kind:"wall",pts:[[0.39,0.73],[0.45,0.73],[0.45,0.81],[0.39,0.81]]}
],
lights:[
{x:0.700,y:0.220,r:0.042,color:"232,76,84",alpha:0.24,kind:"lantern"},
{x:0.425,y:0.420,r:0.040,color:"220,88,78",alpha:0.20,kind:"brazier"},
{x:0.625,y:0.405,r:0.040,color:"220,88,78",alpha:0.20,kind:"brazier"},
{x:0.402,y:0.765,r:0.040,color:"220,88,78",alpha:0.20,kind:"brazier"},
{x:0.690,y:0.710,r:0.040,color:"220,88,78",alpha:0.20,kind:"brazier"},
{x:0.270,y:0.755,r:0.068,color:"216,86,98",alpha:0.20,kind:"gate"}
]
},
"thi-son-huyet-hai":{
id:"thi-son-huyet-hai",
name:"Thi Sơn Huyết Hải",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/thi-son-huyet-hai/ground.webp",
structures:"assets/maps/thi-son-huyet-hai/structures.webp"
},
spawn:{nx:0.49,ny:0.56,facing:"up"},
palette:PALETTES["thi-son-huyet-hai"],
fog:{color:"162,108,112",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.21,ny:0.82,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.49,ny:0.48,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.37,ny:0.61,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.85,ny:0.23,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Thi Sơn Huyết Hải",nx:0.59,ny:0.54,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.47,ny:0.26,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.63,ny:0.71,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.27,ny:0.44,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"ts-marsh-nw",kind:"water",pts:[[0,0],[0.33,0],[0.33,0.17],[0.19,0.24],[0.14,0.34],[0,0.34]]},
{id:"ts-apt-north",kind:"wall",pts:[[0.33,0],[0.54,0],[0.54,0.22],[0.33,0.24]]},
{id:"ts-marsh-ne-top",kind:"water",pts:[[0.54,0],[0.81,0],[0.81,0.18],[0.68,0.22],[0.60,0.18],[0.54,0.18]]},
{id:"ts-shrine-ne",kind:"wall",pts:[[0.81,0],[1,0],[1,0.28],[0.91,0.28],[0.91,0.18],[0.81,0.18]]},
{id:"ts-marsh-center-north",kind:"water",pts:[[0.31,0.31],[0.66,0.29],[0.66,0.40],[0.56,0.44],[0.36,0.44],[0.29,0.37]]},
{id:"ts-marsh-west",kind:"water",pts:[[0,0.44],[0.19,0.44],[0.29,0.54],[0.29,0.70],[0.14,0.70],[0,0.70]]},
{id:"ts-busstop-sw",kind:"wall",pts:[[0.28,0.79],[0.37,0.79],[0.37,0.92],[0.28,0.92]]},
{id:"ts-marsh-south",kind:"water",pts:[[0.37,0.77],[0.64,0.77],[0.71,0.72],[0.71,0.82],[1,0.82],[1,1],[0.37,1]]},
{id:"ts-marsh-east",kind:"water",pts:[[0.71,0.44],[1,0.36],[1,0.82],[0.70,0.73],[0.66,0.61],[0.71,0.52]]},
{id:"ts-trees-sw",kind:"wall",pts:[[0,0.70],[0.11,0.70],[0.11,1],[0,1]]}
],
lights:[
{x:0.865,y:0.145,r:0.044,color:"226,82,78",alpha:0.22,kind:"lantern"},
{x:0.520,y:0.495,r:0.048,color:"210,78,76",alpha:0.18,kind:"brazier"},
{x:0.210,y:0.815,r:0.068,color:"218,84,84",alpha:0.20,kind:"gate"}
]
},
"phuc-to-than-mieu":{
id:"phuc-to-than-mieu",
name:"Phục Tô Thần Miếu",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/phuc-to-than-mieu/ground.webp",
structures:"assets/maps/phuc-to-than-mieu/structures.webp"
},
spawn:{nx:0.50,ny:0.60,facing:"up"},
palette:PALETTES["phuc-to-than-mieu"],
fog:{color:"148,162,154",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.50,ny:0.83,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.50,ny:0.47,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.37,ny:0.62,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.81,ny:0.56,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Phục Tô Thần Miếu",nx:0.63,ny:0.60,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.19,ny:0.58,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.74,ny:0.86,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.41,ny:0.69,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"pt-hall-north",kind:"wall",pts:[[0.33,0],[0.67,0],[0.67,0.42],[0.33,0.42]]},
{id:"pt-apt-nw",kind:"wall",pts:[[0,0],[0.33,0],[0.33,0.44],[0.21,0.46],[0.12,0.54],[0,0.54]]},
{id:"pt-wall-ne",kind:"wall",pts:[[0.67,0],[1,0],[1,0.56],[0.88,0.56],[0.82,0.44],[0.67,0.44]]},
{id:"pt-corridor-sw",kind:"wall",pts:[[0,0.54],[0.13,0.54],[0.13,0.80],[0,0.80]]},
{id:"pt-kiosk-se",kind:"wall",pts:[[0.88,0.56],[1,0.56],[1,0.80],[0.86,0.80]]},
{id:"pt-wall-sw",kind:"wall",pts:[[0,0.80],[0.42,0.80],[0.42,1],[0,1]]},
{id:"pt-wall-se-mid",kind:"wall",pts:[[0.58,0.80],[0.69,0.80],[0.69,1],[0.58,1]]},
{id:"pt-wall-se-far",kind:"wall",pts:[[0.80,0.80],[1,0.80],[1,1],[0.80,1]]},
{id:"pt-puddle-nw",kind:"water",pts:[[0.26,0.52],[0.35,0.52],[0.35,0.59],[0.26,0.59]]},
{id:"pt-puddle-sw",kind:"water",pts:[[0.22,0.70],[0.32,0.70],[0.32,0.78],[0.22,0.78]]},
{id:"pt-puddle-se",kind:"water",pts:[[0.69,0.68],[0.81,0.68],[0.81,0.78],[0.69,0.78]]},
{id:"pt-burner-left",kind:"wall",pts:[[0.36,0.48],[0.42,0.48],[0.42,0.53],[0.36,0.53]]},
{id:"pt-burner-right",kind:"wall",pts:[[0.59,0.48],[0.65,0.48],[0.65,0.53],[0.59,0.53]]}
],
lights:[
{x:0.395,y:0.338,r:0.036,color:"236,92,76",alpha:0.24,kind:"lantern"},
{x:0.443,y:0.338,r:0.036,color:"236,92,76",alpha:0.24,kind:"lantern"},
{x:0.556,y:0.338,r:0.036,color:"236,92,76",alpha:0.24,kind:"lantern"},
{x:0.605,y:0.338,r:0.036,color:"236,92,76",alpha:0.24,kind:"lantern"},
{x:0.500,y:0.825,r:0.068,color:"132,204,182",alpha:0.20,kind:"gate"}
]
},
"vo-gian-hu-hai":{
id:"vo-gian-hu-hai",
name:"Vô Gián Hư Hải",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/vo-gian-hu-hai/ground.webp",
structures:"assets/maps/vo-gian-hu-hai/structures.webp"
},
spawn:{nx:0.50,ny:0.52,facing:"up"},
palette:PALETTES["vo-gian-hu-hai"],
fog:{color:"140,164,162",alpha:0.12},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.19,ny:0.79,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.50,ny:0.45,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.39,ny:0.55,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.74,ny:0.31,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Vô Gián Hư Hải",nx:0.60,ny:0.52,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.31,ny:0.39,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.67,ny:0.74,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.32,ny:0.68,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"vg-sea-north",kind:"water",pts:[[0,0],[0.71,0],[0.71,0.29],[0.57,0.36],[0.41,0.36],[0.30,0.32],[0.24,0.37],[0,0.37]]},
{id:"vg-sea-west",kind:"water",pts:[[0,0.37],[0.26,0.37],[0.34,0.47],[0.33,0.61],[0.21,0.65],[0.09,0.72],[0,0.72]]},
{id:"vg-pavilion-ne",kind:"wall",pts:[[0.71,0],[1,0],[1,0.38],[0.83,0.38],[0.81,0.23],[0.71,0.23]]},
{id:"vg-sea-east",kind:"water",pts:[[0.74,0.38],[1,0.38],[1,1],[0.76,1],[0.76,0.66],[0.67,0.58],[0.67,0.46],[0.74,0.42]]},
{id:"vg-sea-south",kind:"water",pts:[[0.34,0.74],[0.42,0.66],[0.57,0.66],[0.62,0.76],[0.58,0.85],[0.76,0.85],[0.76,1],[0.33,1]]},
{id:"vg-cliff-sw",kind:"wall",pts:[[0,0.72],[0.06,0.72],[0.06,1],[0,1]]}
],
lights:[
{x:0.748,y:0.162,r:0.036,color:"236,92,78",alpha:0.24,kind:"lantern"},
{x:0.858,y:0.140,r:0.036,color:"236,92,78",alpha:0.24,kind:"lantern"},
{x:0.500,y:0.520,r:0.074,color:"138,196,192",alpha:0.18,kind:"gate"},
{x:0.190,y:0.785,r:0.068,color:"152,188,208",alpha:0.20,kind:"gate"}
]
},
"hu-vong-hach-tam":{
id:"hu-vong-hach-tam",
name:"Hư Võng Hạch Tâm",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/hu-vong-hach-tam/ground.webp",
structures:"assets/maps/hu-vong-hach-tam/structures.webp"
},
spawn:{nx:0.35,ny:0.64,facing:"up"},
palette:PALETTES["hu-vong-hach-tam"],
fog:{color:"146,166,170",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.21,ny:0.80,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.50,ny:0.36,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.30,ny:0.53,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.74,ny:0.24,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Hư Võng Hạch Tâm",nx:0.68,ny:0.51,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.35,ny:0.39,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.53,ny:0.72,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.64,ny:0.65,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"hv-edge-nw",kind:"wall",pts:[[0,0],[0.38,0],[0.38,0.29],[0.27,0.34],[0.21,0.44],[0.15,0.52],[0,0.52]]},
{id:"hv-edge-north",kind:"wall",pts:[[0.38,0],[0.67,0],[0.67,0.25],[0.58,0.27],[0.42,0.27],[0.38,0.25]]},
{id:"hv-edge-ne",kind:"wall",pts:[[0.67,0],[1,0],[1,0.28],[0.85,0.28],[0.85,0.14],[0.67,0.14]]},
{id:"hv-altar-slab",kind:"wall",pts:[[0.73,0.14],[0.82,0.14],[0.82,0.21],[0.73,0.21]]},
{id:"hv-edge-east",kind:"wall",pts:[[0.85,0.28],[1,0.28],[1,1],[0.69,1],[0.75,0.78],[0.84,0.62],[0.85,0.46],[0.79,0.34]]},
{id:"hv-edge-south",kind:"wall",pts:[[0.31,0.82],[0.44,0.84],[0.69,0.82],[0.69,1],[0.31,1]]},
{id:"hv-kiosk-sw",kind:"wall",pts:[[0,0.52],[0.16,0.52],[0.16,0.88],[0,0.88]]},
{id:"hv-core-pit",kind:"water",pts:[[0.44,0.44],[0.56,0.44],[0.60,0.49],[0.60,0.56],[0.55,0.61],[0.45,0.61],[0.40,0.56],[0.40,0.49]]},
{id:"hv-obelisk-nw",kind:"wall",pts:[[0.20,0.33],[0.25,0.33],[0.25,0.42],[0.20,0.42]]},
{id:"hv-obelisk-n1",kind:"wall",pts:[[0.36,0.24],[0.41,0.24],[0.41,0.30],[0.36,0.30]]},
{id:"hv-obelisk-n2",kind:"wall",pts:[[0.55,0.22],[0.60,0.22],[0.60,0.29],[0.55,0.29]]},
{id:"hv-obelisk-e",kind:"wall",pts:[[0.79,0.52],[0.84,0.52],[0.84,0.62],[0.79,0.62]]},
{id:"hv-obelisk-se",kind:"wall",pts:[[0.64,0.74],[0.69,0.74],[0.69,0.83],[0.64,0.83]]},
{id:"hv-obelisk-sw",kind:"wall",pts:[[0.39,0.76],[0.45,0.76],[0.45,0.85],[0.39,0.85]]},
{id:"hv-brazier-w",kind:"wall",pts:[[0.20,0.45],[0.24,0.45],[0.24,0.51],[0.20,0.51]]},
{id:"hv-brazier-sw",kind:"wall",pts:[[0.34,0.76],[0.38,0.76],[0.38,0.82],[0.34,0.82]]}
],
lights:[
{x:0.500,y:0.520,r:0.078,color:"118,204,196",alpha:0.18,kind:"gate"},
{x:0.770,y:0.195,r:0.056,color:"216,104,92",alpha:0.16,kind:"brazier"},
{x:0.245,y:0.680,r:0.068,color:"126,198,194",alpha:0.20,kind:"gate"}
]
},
"vo-thuong-hu-dien":{
id:"vo-thuong-hu-dien",
name:"Vô Thượng Hư Điện",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/vo-thuong-hu-dien/ground.webp",
structures:"assets/maps/vo-thuong-hu-dien/structures.webp"
},
spawn:{nx:0.50,ny:0.64,facing:"up"},
palette:PALETTES["vo-thuong-hu-dien"],
fog:{color:"168,176,180",alpha:0.10},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.50,ny:0.85,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.50,ny:0.38,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.29,ny:0.72,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.80,ny:0.50,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Vô Thượng Hư Điện",nx:0.50,ny:0.53,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.20,ny:0.50,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.71,ny:0.72,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.36,ny:0.59,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"vd-hall-north",kind:"wall",pts:[[0.34,0],[0.66,0],[0.66,0.35],[0.34,0.35]]},
{id:"vd-apt-nw",kind:"wall",pts:[[0,0],[0.34,0],[0.34,0.36],[0.26,0.36],[0.14,0.52],[0,0.52]]},
{id:"vd-apt-ne",kind:"wall",pts:[[0.66,0],[1,0],[1,0.52],[0.86,0.52],[0.74,0.36],[0.66,0.36]]},
{id:"vd-cliff-sw",kind:"wall",pts:[[0,0.52],[0.14,0.52],[0.14,0.68],[0.21,0.75],[0.21,0.85],[0.41,0.85],[0.41,1],[0,1]]},
{id:"vd-cliff-se",kind:"wall",pts:[[0.86,0.52],[1,0.52],[1,1],[0.59,1],[0.59,0.85],[0.79,0.85],[0.79,0.75],[0.86,0.68]]},
{id:"vd-terrace-rail-l",kind:"wall",pts:[[0.33,0.42],[0.44,0.42],[0.44,0.49],[0.33,0.49]]},
{id:"vd-terrace-rail-r",kind:"wall",pts:[[0.56,0.42],[0.67,0.42],[0.67,0.49],[0.56,0.49]]}
],
lights:[
{x:0.412,y:0.305,r:0.036,color:"224,96,82",alpha:0.22,kind:"lantern"},
{x:0.588,y:0.305,r:0.036,color:"224,96,82",alpha:0.22,kind:"lantern"},
{x:0.500,y:0.375,r:0.068,color:"186,198,204",alpha:0.18,kind:"gate"},
{x:0.500,y:0.835,r:0.068,color:"172,192,202",alpha:0.20,kind:"gate"}
]
},
"thien-ngoai-tang-vuc":{
id:"thien-ngoai-tang-vuc",
name:"Thiên Ngoại Táng Vực",
isLayered:true,
structuresAbove:true,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/thien-ngoai-tang-vuc/ground.webp",
structures:"assets/maps/thien-ngoai-tang-vuc/structures.webp"
},
spawn:{nx:0.52,ny:0.52,facing:"up"},
palette:PALETTES["thien-ngoai-tang-vuc"],
fog:{color:"164,174,178",alpha:0.11},
entities:[
{id:"portal-main",kind:"portal",name:"Cổng Trận Pháp",nx:0.22,ny:0.80,radius:0.065,hint:"Mở danh sách đổi khu"},
{id:"bia-dia-mach",kind:"leyline",name:"Bia Địa Mạch",nx:0.53,ny:0.46,radius:0.06,hint:"Thăm dò địa mạch lượt này"},
{id:"thuong-nhan",kind:"shop",name:"Thương Nhân Sương Xám",nx:0.44,ny:0.56,radius:0.058,hint:"Ghé Thương Hội NPC"},
{id:"duoc-vien",kind:"garden",name:"Dược Lư Cổ",nx:0.79,ny:0.29,radius:0.058,hint:"Ghé Động Phủ / Dược Viên"},
{id:"tan-hon",kind:"foe",name:"Dị Ảnh • Thiên Ngoại Táng Vực",nx:0.60,ny:0.53,radius:0.062,hint:"Chạm để vào ải giao chiến"},
{id:"mach-an-1",kind:"hidden",name:"Mạch Ẩn Tụ Linh",nx:0.26,ny:0.27,radius:0.055,hint:"Dò mạch ẩn nhận cơ duyên"},
{id:"mach-an-2",kind:"hidden",name:"Tàn Ấn Cổ Bia",nx:0.36,ny:0.68,radius:0.055,hint:"Dò tàn ấn tìm linh vật"},
{id:"quy-rinh",kind:"ghost",name:"Bóng Quỷ Dị Rình Rập",nx:0.49,ny:0.59,minTaint:50,radius:0.06,hint:"Quỷ dị trỗi dậy khi ô nhiễm >= 50"}
],
colliders:[
{id:"tn-sky-nw",kind:"wall",pts:[[0,0],[0.36,0],[0.36,0.20],[0.21,0.20],[0.15,0.28],[0.15,0.40],[0,0.40]]},
{id:"tn-sky-north",kind:"wall",pts:[[0.36,0],[0.74,0],[0.74,0.30],[0.64,0.38],[0.60,0.42],[0.45,0.42],[0.35,0.30],[0.36,0.22]]},
{id:"tn-pavilion-ne",kind:"wall",pts:[[0.74,0],[1,0],[1,0.32],[0.88,0.32],[0.88,0.26],[0.77,0.26],[0.74,0.20]]},
{id:"tn-abyss-west",kind:"water",pts:[[0,0.40],[0.27,0.40],[0.35,0.46],[0.36,0.58],[0.27,0.65],[0.14,0.65],[0,0.65]]},
{id:"tn-busstop-sw",kind:"wall",pts:[[0,0.65],[0.15,0.65],[0.15,0.88],[0,0.88]]},
{id:"tn-abyss-south",kind:"water",pts:[[0.35,0.75],[0.46,0.64],[0.64,0.63],[0.71,0.55],[0.76,0.55],[0.76,1],[0.35,1]]},
{id:"tn-abyss-east",kind:"water",pts:[[0.75,0.38],[0.89,0.32],[1,0.32],[1,1],[0.76,1],[0.76,0.55],[0.72,0.45]]},
{id:"tn-tomb-e",kind:"wall",pts:[[0.68,0.46],[0.74,0.46],[0.74,0.55],[0.68,0.55]]}
],
lights:[
{x:0.825,y:0.205,r:0.056,color:"216,138,104",alpha:0.18,kind:"lantern"},
{x:0.520,y:0.520,r:0.072,color:"168,188,194",alpha:0.16,kind:"gate"},
{x:0.220,y:0.760,r:0.068,color:"168,188,196",alpha:0.20,kind:"gate"}
]
}
};
function getZone(zoneId){
var id=String(zoneId||SAFE_HUB_ID);
if(id===SAFE_HUB_ID)return SAFE_HUB_MAP;
if(LAYERED_ZONE_CONFIGS[id])return LAYERED_ZONE_CONFIGS[id];
var zones=typeof global.getMapZones==="function"?global.getMapZones():[];
var meta=zones.find(function(z){return z&&z.id===id;});
var ents=BASE_ENTITIES.map(function(e){var c={id:e.id,kind:e.kind,name:e.name,x:e.x,y:e.y,hint:e.hint};if(e.minTaint!=null)c.minTaint=e.minTaint;if(e.kind==="foe"&&meta)c.name="Dị Ảnh • "+meta.name;return c;});
return{id:id,name:meta?meta.name:"Vọng Thê Biên Giới",w:BASE_GRID[0].length,h:BASE_GRID.length,grid:BASE_GRID,spawn:{x:8,y:8,facing:"up"},palette:PALETTES[id]||PALETTES["default"],entities:ents};
}
function isSafeHub(zoneId){return String(zoneId||"")===SAFE_HUB_ID;}
function _hash32(str){
var h=2166136261>>>0,s=String(str);
for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
h^=h>>>13;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>16;
return h>>>0;
}
function _det01(seed,cx,cy,salt){
return _hash32("wc9g2|"+Math.trunc(Number(seed)||1)+"|"+Math.trunc(cx)+"|"+Math.trunc(cy)+"|"+String(salt||""))/4294967296;
}
// Hàm băm cạnh đối xứng (không phụ thuộc thứ tự A->B hay B->A)
function edgeHash(worldSeed,x1,y1,x2,y2,channel){
var ax=Math.trunc(Number(x1)||0),ay=Math.trunc(Number(y1)||0);
var bx=Math.trunc(Number(x2)||0),by=Math.trunc(Number(y2)||0);
if(ax>bx||(ax===bx&&ay>by)){var tx=ax,ty=ay;ax=bx;ay=by;bx=tx;by=ty;}
var s="edge9g2|"+Math.trunc(Number(worldSeed)||1)+"|"+ax+","+ay+"|"+bx+","+by+"|"+String(channel||"path");
return _hash32(s)/4294967296;
}
function _distPtSeg(px,py,ax,ay,bx,by){
var dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
if(l2<=1e-9)return Math.hypot(px-ax,py-ay);
var t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l2));
return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}
function _segIntersect(ax,ay,bx,by,cx,cy,dx,dy){
var rX=bx-ax,rY=by-ay,sX=dx-cx,sY=dy-cy;
var denom=rX*sY-rY*sX;
if(Math.abs(denom)<1e-8)return null;
var qpX=cx-ax,qpY=cy-ay;
var t=(qpX*sY-qpY*sX)/denom;
var u=(qpX*rY-qpY*rX)/denom;
if(t>=0&&t<=1&&u>=0&&u<=1)return{x:ax+t*rX,y:ay+t*rY,t:t,u:u};
return null;
}
function _boxPoly(cx,cy,hw,hh){
return[
[Number((cx-hw).toFixed(4)),Number((cy-hh).toFixed(4))],
[Number((cx+hw).toFixed(4)),Number((cy-hh).toFixed(4))],
[Number((cx+hw).toFixed(4)),Number((cy+hh).toFixed(4))],
[Number((cx-hw).toFixed(4)),Number((cy+hh).toFixed(4))]
];
}
function _boxesOverlap(a,b,pad){
var p=pad||0;
return !(a.cx+a.hw+p<=b.cx-b.hw||b.cx+b.hw+p<=a.cx-a.hw||a.cy+a.hh+p<=b.cy-b.hh||b.cy+b.hh+p<=a.cy-a.hh);
}
function _pickWeighted(weightsObj,r){
var keys=Object.keys(weightsObj||{}),tot=0;
for(var i=0;i<keys.length;i++)tot+=Math.max(0,Number(weightsObj[keys[i]])||0);
if(tot<=0)return"da-reu";
var acc=0,target=r*tot;
for(var j=0;j<keys.length;j++){
acc+=Math.max(0,Number(weightsObj[keys[j]])||0);
if(target<=acc)return keys[j];
}
return keys[0];
}
function buildWildChunkLayout(worldSeed,cx,cy,biomeId,exitEdgesOpt,hasDomainPortal,worldSizeOpt){
var wcd=global.WILD_CHUNK_DATA||(typeof require==="function"?(function(){try{return require("./wild-chunk-data.js");}catch(_){return null;}})():null);
var rd=global.OUTER_RING_DATA||(typeof require==="function"?(function(){try{return require("./outer-ring-data.js");}catch(_){return null;}})():null);
var seed=Math.trunc(Number(worldSeed)||1);
var x=Math.trunc(Number(cx)||0),y=Math.trunc(Number(cy)||0);
var key=x+","+y;
var R=(rd&&rd.RING_CONFIG&&rd.RING_CONFIG.radius)||6;
var exitEdges=exitEdgesOpt||{N:y>-R,S:y<R,W:x>-R,E:x<R};
var edgeMargin=(wcd&&wcd.EDGE_MARGIN)||0.12;
var worldW=(worldSizeOpt&&Number(worldSizeOpt.w)>0)?Number(worldSizeOpt.w):1600;
var worldH=(worldSizeOpt&&Number(worldSizeOpt.h)>0)?Number(worldSizeOpt.h):900;
var biomeCfg=wcd?wcd.getBiomeConfig(biomeId):{id:biomeId||"vong-the-bien-gioi",clusterId:"ash_earth",tintHex:"#202830",fogWeight:0.5,riverWeight:0.45,mudWeight:0.4,propWeights:{"da-reu":3,"cay-kho":3,"bia-nut":2}};
var cluster=wcd?wcd.getClusterForBiome(biomeId):{id:"ash_earth",hasCustomGroundTile:false,tileUrl:null,baseHex:"#1b2126",grainHex:"#273038",pathHex:"#363f47",pathEdgeHex:"#262e35",waterHex:"#15232b",waterBankHex:"#26363e",mudHex:"#202728",gravelHex:"#313940"};
var ringTier=wcd?wcd.getRingTier(x,y):{id:"outer_edge",maxProps:8,maxRidges:1,riverMult:0.8,fogMult:0.8};
var bleedSrc=wcd?wcd.getBleedForCoord(x,y):null;
var archList=(wcd&&wcd.ARCHETYPES)||[{id:"crossroad",centerClear:0.14,featurePool:["cong-lang-nat","den-dau"]}];
var archetype=archList[Math.floor(_det01(seed,x,y,"arch")*archList.length)]||archList[0];
var propDefs=(wcd&&wcd.PROP_DEFS)||WILD_PROP_SPRITES;
var structLimits=(wcd&&wcd.STRUCTURE_LIMITS)||{majorIds:[],wallId:"",maxPerMajorType:1,majorChanceByCluster:{},maxMajorByCluster:{},rareSecondMajorChanceByCluster:{},archetypeLimits:{},minorCaps:{},minorCapsByArchetype:{},minStructureSpacingPx:0};

// 1) Khớp biên 2 chiều kênh "path" & "river" bằng edgeHash đối xứng
var isLm=function(nx,ny){return Boolean(rd&&typeof rd.getLandmarkAt==="function"&&rd.getLandmarkAt(nx,ny));};
var isSafe=function(nx,ny){return nx===0&&ny===0;};
var dirs=[
{k:"N",dx:0,dy:-1,pt:function(t){return[t,0];}},
{k:"S",dx:0,dy:1,pt:function(t){return[t,1];}},
{k:"W",dx:-1,dy:0,pt:function(t){return[0,t];}},
{k:"E",dx:1,dy:0,pt:function(t){return[1,t];}}
];
var pathEdges={N:null,S:null,W:null,E:null};
var riverEdges={N:null,S:null,W:null,E:null};
var riverEdgeList=[];
for(var di=0;di<dirs.length;di++){
var D=dirs[di];
if(!exitEdges[D.k])continue;
var nx=x+D.dx,ny=y+D.dy;
var pT=(isLm(x,y)||isLm(nx,ny))?0.5:Number((0.40+edgeHash(seed,x,y,nx,ny,"path")*0.20).toFixed(4));
pathEdges[D.k]=pT;
if(!isSafe(x,y)&&!isSafe(nx,ny)&&!isLm(nx,ny)){
var rRoll=edgeHash(seed,x,y,nx,ny,"river");
if(rRoll<0.28){
var rT=Number((0.26+edgeHash(seed,x,y,nx,ny,"riverPos")*0.48).toFixed(4));
riverEdges[D.k]=rT;
riverEdgeList.push({k:D.k,t:rT,pt:D.pt(rT)});
}
}
}

// 2) Dựng hành lang lối mòn (paths) nối tâm hub với mọi cạnh "path" mở
var hubX=Number((0.46+_det01(seed,x,y,"hubX")*0.08).toFixed(4));
var hubY=Number((0.46+_det01(seed,x,y,"hubY")*0.08).toFixed(4));
var paths=[];
for(var pi=0;pi<dirs.length;pi++){
var Pd=dirs[pi];
if(pathEdges[Pd.k]==null)continue;
var ep=Pd.pt(pathEdges[Pd.k]);
var midX=Number(((ep[0]+hubX)*0.5+(_det01(seed,x,y,"pmx_"+Pd.k)-0.5)*0.06).toFixed(4));
var midY=Number(((ep[1]+hubY)*0.5+(_det01(seed,x,y,"pmy_"+Pd.k)-0.5)*0.06).toFixed(4));
paths.push({dir:Pd.k,pts:[ep,[midX,midY],[hubX,hubY]]});
}

// 3) Dựng địa hình sông / nước nông / vũng lầy / sỏi (terrainZones)
var terrainZones=[];
if(riverEdgeList.length>=2){
var a=riverEdgeList[0].pt,b=riverEdgeList[1].pt;
var ctrlX=Number((0.36+_det01(seed,x,y,"rcx")*0.28).toFixed(4));
var ctrlY=Number((0.36+_det01(seed,x,y,"rcy")*0.28).toFixed(4));
var rPts=[];
for(var s=0;s<=6;s++){
var u=s/6,iu=1-u;
var qx=iu*iu*a[0]+2*iu*u*ctrlX+u*u*b[0];
var qy=iu*iu*a[1]+2*iu*u*ctrlY+u*u*b[1];
rPts.push([Number(qx.toFixed(4)),Number(qy.toFixed(4))]);
}
terrainZones.push({id:"riv-"+key+"-0",kind:"river",width:Number((0.068+_det01(seed,x,y,"rw")*0.022).toFixed(4)),pts:rPts});
// Nếu có cạnh sông thứ 3, nối nhánh vào tâm sông
if(riverEdgeList.length>=3){
var cPt=riverEdgeList[2].pt;
terrainZones.push({id:"riv-"+key+"-1",kind:"river",width:0.062,pts:[cPt,[Number(((cPt[0]+ctrlX)*0.5).toFixed(4)),Number(((cPt[1]+ctrlY)*0.5).toFixed(4))],[ctrlX,ctrlY]]});
}
}else if(riverEdgeList.length===1){
var s0=riverEdgeList[0].pt;
var endX=Number((0.30+_det01(seed,x,y,"rex")*0.40).toFixed(4));
var endY=Number((0.30+_det01(seed,x,y,"rey")*0.40).toFixed(4));
var mX=Number(((s0[0]+endX)*0.5+(_det01(seed,x,y,"rmx")-0.5)*0.10).toFixed(4));
var mY=Number(((s0[1]+endY)*0.5+(_det01(seed,x,y,"rmy")-0.5)*0.10).toFixed(4));
terrainZones.push({id:"riv-"+key+"-0",kind:"river",width:0.066,pts:[s0,[mX,mY],[endX,endY]]});
terrainZones.push({id:"shw-"+key+"-0",kind:"shallow_water",cx:endX,cy:endY,rx:0.082,ry:0.064});
}else{
// Không có sông xuyên biên: sinh vũng nước nông / bùn lầy tự nhiên theo biome & vành đai
var swRoll=_det01(seed,x,y,"swRoll");
if(swRoll<(biomeCfg.riverWeight||0.45)*(ringTier.riverMult||0.9)*0.85){
var swx=Number((0.26+_det01(seed,x,y,"swx")*0.48).toFixed(4));
var swy=Number((0.26+_det01(seed,x,y,"swy")*0.48).toFixed(4));
terrainZones.push({id:"shw-"+key+"-0",kind:"shallow_water",cx:swx,cy:swy,rx:Number((0.075+_det01(seed,x,y,"swrx")*0.035).toFixed(4)),ry:Number((0.055+_det01(seed,x,y,"swry")*0.028).toFixed(4))});
}
}
// Thêm vũng bùn (mud) & mảng sỏi (gravel)
var mudRoll=_det01(seed,x,y,"mudRoll");
if(mudRoll<(biomeCfg.mudWeight||0.4)){
var mx=Number((0.24+_det01(seed,x,y,"mudx")*0.52).toFixed(4));
var my=Number((0.24+_det01(seed,x,y,"mudy")*0.52).toFixed(4));
terrainZones.push({id:"mud-"+key+"-0",kind:"mud",cx:mx,cy:my,rx:0.070,ry:0.048});
}
var gravCount=1+Math.floor(_det01(seed,x,y,"gravN")*2);
for(var gi=0;gi<gravCount;gi++){
terrainZones.push({
id:"grv-"+key+"-"+gi,
kind:"gravel",
cx:Number((0.18+_det01(seed,x,y,"gx_"+gi)*0.64).toFixed(4)),
cy:Number((0.18+_det01(seed,x,y,"gy_"+gi)*0.64).toFixed(4)),
rx:Number((0.055+_det01(seed,x,y,"grx_"+gi)*0.04).toFixed(4)),
ry:Number((0.036+_det01(seed,x,y,"gry_"+gi)*0.025).toFixed(4))
});
}

// 4) Tự đặt cầu gỗ mục (cau-go-muc) hoặc đá nhảy (da-nhay) tại mọi giao điểm path x (river/shallow_water/mud)
var crossings=[];
var addCrossing=function(ix,iy,slug,angle){
var cxCl=Math.max(edgeMargin+0.04,Math.min(1-edgeMargin-0.04,ix));
var cyCl=Math.max(edgeMargin+0.04,Math.min(1-edgeMargin-0.04,iy));
for(var ci=0;ci<crossings.length;ci++){
if(Math.hypot(crossings[ci].nx-cxCl,crossings[ci].ny-cyCl)<0.11)return;
}
crossings.push({
id:"crs-"+key+"-"+crossings.length,
slug:slug,
kind:slug,
layer:"ground_crossing",
nx:Number(cxCl.toFixed(4)),
ny:Number(cyCl.toFixed(4)),
rx:slug==="cau-go-muc"?0.072:0.062,
ry:slug==="cau-go-muc"?0.058:0.046,
angle:Number((angle||0).toFixed(3)),
scale:1
});
};
for(var zi=0;zi<terrainZones.length;zi++){
var tz=terrainZones[zi];
if(tz.kind==="river"&&Array.isArray(tz.pts)){
for(var pa=0;pa<paths.length;pa++){
var pPts=paths[pa].pts;
for(var ps=0;ps<pPts.length-1;ps++){
for(var rs=0;rs<tz.pts.length-1;rs++){
var hit=_segIntersect(pPts[ps][0],pPts[ps][1],pPts[ps+1][0],pPts[ps+1][1],tz.pts[rs][0],tz.pts[rs][1],tz.pts[rs+1][0],tz.pts[rs+1][1]);
if(hit){
var pdx=pPts[ps+1][0]-pPts[ps][0],pdy=pPts[ps+1][1]-pPts[ps][1];
var slug=(tz.width>=0.068)?"cau-go-muc":"da-nhay";
addCrossing(hit.x,hit.y,slug,Math.atan2(pdy,pdx));
}
}
}
}
}else if(tz.kind==="shallow_water"||tz.kind==="mud"){
for(var pb=0;pb<paths.length;pb++){
var bPts=paths[pb].pts;
for(var bs=0;bs<bPts.length-1;bs++){
var dMin=_distPtSeg(tz.cx,tz.cy,bPts[bs][0],bPts[bs][1],bPts[bs+1][0],bPts[bs+1][1]);
if(dMin<=Math.max(tz.rx,tz.ry)*0.95){
var bdx=bPts[bs+1][0]-bPts[bs][0],bdy=bPts[bs+1][1]-bPts[bs][1];
addCrossing(tz.cx,tz.cy,"da-nhay",Math.atan2(bdy,bdx));
}
}
}
}
}

// 5) Đặt props đứng & collider chân đế thật + áp trần mật độ công trình data-driven từ STRUCTURE_LIMITS
var props=[];
var colliders=[];
var colBoxes=[];
var poiAnchors=[];
var majorIds=Array.isArray(structLimits.majorIds)?structLimits.majorIds:[];
var wallId=typeof structLimits.wallId==="string"?structLimits.wallId:"";
var maxPerMajorType=Math.max(0,Math.floor(Number(structLimits.maxPerMajorType)||0));
var minSpacingPx=Math.max(0,Number(structLimits.minStructureSpacingPx)||0);
var archLim=(structLimits.archetypeLimits&&structLimits.archetypeLimits[archetype.id])||{maxMajor:0,maxWall:0,allow:[]};
var allowMajorList=Array.isArray(archLim.allow)?archLim.allow:[];
var clusterId=cluster.id||"ash_earth";
var clusterMajorChance=(structLimits.majorChanceByCluster&&Number.isFinite(Number(structLimits.majorChanceByCluster[clusterId])))
  ?Number(structLimits.majorChanceByCluster[clusterId]):0;
var clusterMaxMajor=(structLimits.maxMajorByCluster&&Number.isFinite(Number(structLimits.maxMajorByCluster[clusterId])))
  ?Math.max(0,Math.floor(Number(structLimits.maxMajorByCluster[clusterId]))):0;
var rareSecondChance=(structLimits.rareSecondMajorChanceByCluster&&Number.isFinite(Number(structLimits.rareSecondMajorChanceByCluster[clusterId])))
  ?Number(structLimits.rareSecondMajorChanceByCluster[clusterId]):0;
var chunkMaxMajor=0;
if(archLim.maxMajor>0&&allowMajorList.length>0&&_det01(seed,x,y,"structMajor")<clusterMajorChance){
chunkMaxMajor=Math.min(Math.floor(Number(archLim.maxMajor)||0),clusterMaxMajor);
if(clusterMaxMajor>chunkMaxMajor&&allowMajorList.length>=2&&rareSecondChance>0&&_det01(seed,x,y,"structMajor2")<rareSecondChance){
chunkMaxMajor=Math.min(clusterMaxMajor,allowMajorList.length);
}
}
var chunkMaxWall=Math.max(0,Math.floor(Number(archLim.maxWall)||0));
var effectiveMinorCaps=Object.assign({},structLimits.minorCaps||{});
var archMinors=structLimits.minorCapsByArchetype&&structLimits.minorCapsByArchetype[archetype.id];
if(archMinors)Object.assign(effectiveMinorCaps,archMinors);

var majorCount=0;
var wallCount=0;
var perTypeCount={};
var placedStructures=[];
var isMajorSlug=function(slug){return majorIds.indexOf(slug)!==-1;};
var isWallSlug=function(slug){return Boolean(wallId&&slug===wallId);};
var isSpacedStruct=function(slug){return isMajorSlug(slug)||isWallSlug(slug);};
var canPassStructureCaps=function(slug){
if(isMajorSlug(slug)){
if(allowMajorList.indexOf(slug)===-1)return false;
if(majorCount>=chunkMaxMajor)return false;
if((perTypeCount[slug]||0)>=maxPerMajorType)return false;
return true;
}
if(isWallSlug(slug))return wallCount<chunkMaxWall;
if(Object.prototype.hasOwnProperty.call(effectiveMinorCaps,slug)){
return (perTypeCount[slug]||0)<effectiveMinorCaps[slug];
}
return true;
};
var violatesStructureSpacing=function(slug,pnx,pny){
if(!isSpacedStruct(slug)||!(minSpacingPx>0))return false;
for(var si=0;si<placedStructures.length;si++){
var st=placedStructures[si];
if(Math.hypot((pnx-st.nx)*worldW,(pny-st.ny)*worldH)<minSpacingPx)return true;
}
return false;
};
var nearPath=function(px,py,clearance){
for(var a=0;a<paths.length;a++){
var pts=paths[a].pts;
for(var s=0;s<pts.length-1;s++){
if(_distPtSeg(px,py,pts[s][0],pts[s][1],pts[s+1][0],pts[s+1][1])<clearance)return true;
}
}
return false;
};
var nearWater=function(px,py,pad){
for(var zi2=0;zi2<terrainZones.length;zi2++){
var tz2=terrainZones[zi2];
if(tz2.kind==="river"&&Array.isArray(tz2.pts)){
for(var s2=0;s2<tz2.pts.length-1;s2++){
if(_distPtSeg(px,py,tz2.pts[s2][0],tz2.pts[s2][1],tz2.pts[s2+1][0],tz2.pts[s2+1][1])<(tz2.width||0.07)*0.75+(pad||0.02))return true;
}
}else if(tz2.kind==="shallow_water"){
if(Math.hypot((px-tz2.cx)/Math.max(0.01,tz2.rx),(py-tz2.cy)/Math.max(0.01,tz2.ry))<1.05+(pad||0))return true;
}
}
return false;
};
var tryPlaceProp=function(slug,pnx,pny,scale,allowOnPath){
var def=propDefs[slug];
if(!def)return false;
if(!canPassStructureCaps(slug))return false;
if(violatesStructureSpacing(slug,pnx,pny))return false;
var sc=Number((scale||1).toFixed(2));
var cols=Array.isArray(def.colliders)?def.colliders:[];
// Kiểm soát tâm spawn & cổng Bí Cảnh
if(Math.hypot(pnx-0.5,pny-0.5)<0.105)return false;
if(hasDomainPortal&&Math.hypot(pnx-0.50,pny-0.36)<0.12)return false;
// Không đè lên cầu / đá nhảy
for(var ci=0;ci<crossings.length;ci++){
if(Math.hypot(pnx-crossings[ci].nx,pny-crossings[ci].ny)<0.11)return false;
}
// Không đặt prop đứng giữa lòng sông (trừ bui-lau ven bờ)
if(slug!=="bui-lau"&&nearWater(pnx,pny,0.018))return false;
// Xây & kiểm mọi box collider của prop
var candBoxes=[];
for(var k=0;k<cols.length;k++){
var c=cols[k];
var bx=pnx+c.dx*sc,by=pny+c.dy*sc,bhw=c.hw*sc,bhh=c.hh*sc;
// Bất biến chống kẹt góc: toàn bộ đỉnh collider phải nằm trong [0.12, 0.88]
if(bx-bhw<edgeMargin||bx+bhw>1-edgeMargin||by-bhh<edgeMargin||by+bhh>1-edgeMargin)return false;
// Không chặn lối mòn (trừ cong-lang-nat đặt 2 trụ 2 bên lối mòn dọc, tâm vòm trống)
if(!allowOnPath&&nearPath(bx,by,0.055+Math.max(bhw,bhh)))return false;
if(allowOnPath&&slug==="cong-lang-nat"){
if(Math.hypot(bx-0.5,by-0.5)<0.075)return false;
}
var box={cx:bx,cy:by,hw:bhw,hh:bhh,part:c.part||"base"};
for(var eb=0;eb<colBoxes.length;eb++){
if(_boxesOverlap(box,colBoxes[eb],0.014))return false;
}
candBoxes.push(box);
}
if(cols.length===0){
if(pnx<edgeMargin||pnx>1-edgeMargin||pny<edgeMargin||pny>1-edgeMargin)return false;
}
var pid="wp-"+key+"-"+props.length;
props.push({
id:pid,
slug:slug,
kind:slug,
layer:def.layer||"standing",
nx:Number(pnx.toFixed(4)),
ny:Number(pny.toFixed(4)),
scale:sc
});
perTypeCount[slug]=(perTypeCount[slug]||0)+1;
if(isMajorSlug(slug)){
majorCount++;
placedStructures.push({slug:slug,nx:pnx,ny:pny});
}else if(isWallSlug(slug)){
wallCount++;
placedStructures.push({slug:slug,nx:pnx,ny:pny});
}
for(var cb=0;cb<candBoxes.length;cb++){
colBoxes.push(candBoxes[cb]);
colliders.push({
id:"pc-"+pid+"-"+cb,
kind:"wall",
propId:pid,
slug:slug,
part:candBoxes[cb].part,
pts:_boxPoly(candBoxes[cb].cx,candBoxes[cb].cy,candBoxes[cb].hw,candBoxes[cb].hh)
});
}
if(slug==="mieu-do"||slug==="bia-nut"||slug==="den-dau"||slug==="choi-gac-do"||slug==="cong-lang-nat"){
poiAnchors.push({id:"poi-"+pid,slug:slug,kind:slug,nx:Number(pnx.toFixed(4)),ny:Number(pny.toFixed(4))});
}
return true;
};

// 5a) Đặt công trình đặc trưng theo Archetype (chỉ đặt khi vượt roll majorChanceByCluster & STRUCTURE_LIMITS)
if(archetype.id==="crossroad"){
if(pathEdges.N!=null&&!hasDomainPortal){
tryPlaceProp("cong-lang-nat",pathEdges.N,0.28,1.0,true);
}else if(pathEdges.S!=null){
tryPlaceProp("cong-lang-nat",pathEdges.S,0.72,1.0,true);
}
}else if(archetype.id==="shrine_stele"){
var sx=(_det01(seed,x,y,"shrSide")<0.5)?0.28:0.72;
var sy=(_det01(seed,x,y,"shrY")<0.5)?0.30:0.70;
if(tryPlaceProp("mieu-do",sx,sy,1.0,false)){
tryPlaceProp("den-dau",sx+(sx<0.5?0.09:-0.09),sy+0.03,0.95,false);
}
}else if(archetype.id==="ruined_wall"){
var wx=(_det01(seed,x,y,"wtSide")<0.5)?0.26:0.74;
var wy=(_det01(seed,x,y,"wtY")<0.5)?0.30:0.72;
tryPlaceProp("choi-gac-do",wx,wy,1.0,false);
// Roll hiếm (chỉ ruin_brick nâng chunkMaxMajor = 2): thử đặt thêm cong-lang-nat cách xa >= minStructureSpacingPx
if(chunkMaxMajor>=2&&majorCount<chunkMaxMajor){
var gatePlaced=false;
if(pathEdges.N!=null&&!hasDomainPortal)gatePlaced=tryPlaceProp("cong-lang-nat",pathEdges.N,0.28,1.0,true);
if(!gatePlaced&&pathEdges.S!=null)tryPlaceProp("cong-lang-nat",pathEdges.S,0.72,1.0,true);
}
tryPlaceProp("tuong-gay",1-wx,wy,1.0,false);
}

// 5b) Đặt cụm gờ đá (go-da) ở các góc thoáng theo vành đai (thay thế hoàn toàn 2 lục giác tối cũ)
var maxRidges=ringTier.maxRidges||1;
var quadAnchors=[[0.24,0.25],[0.76,0.25],[0.24,0.75],[0.76,0.75]];
var placedRidges=0;
for(var rq=0;rq<quadAnchors.length&&placedRidges<maxRidges;rq++){
if(_det01(seed,x,y,"ridgePick_"+rq)>0.58)continue;
var rx0=quadAnchors[rq][0]+(_det01(seed,x,y,"rdx_"+rq)-0.5)*0.12;
var ry0=quadAnchors[rq][1]+(_det01(seed,x,y,"rdy_"+rq)-0.5)*0.10;
if(tryPlaceProp("go-da",rx0,ry0,0.92+_det01(seed,x,y,"rsc_"+rq)*0.18,false)){
placedRidges++;
}
}

// 5c) Đổ prop tự nhiên theo trọng số biome + boost bleedSource
// Loại bỏ thẳng khi chạm trần STRUCTURE_LIMITS hoặc vi phạm minStructureSpacingPx — KHÔNG bù đầy bằng go-da/cay-kho
var mergedWeights=Object.assign({},biomeCfg.propWeights||{});
if(bleedSrc&&Array.isArray(bleedSrc.boostProps)){
for(var bi=0;bi<bleedSrc.boostProps.length;bi++){
var bp=bleedSrc.boostProps[bi];
mergedWeights[bp]=(mergedWeights[bp]||1)+(isSpacedStruct(bp)?1:2.5);
}
}
var targetProps=ringTier.maxProps||8;
var slotBudget=Math.max(0,targetProps-props.length);
for(var slot=0;slot<slotBudget&&props.length<targetProps;slot++){
var slug=_pickWeighted(mergedWeights,_det01(seed,x,y,"pw_"+slot));
if(!canPassStructureCaps(slug))continue;
var maxTries=isSpacedStruct(slug)?1:2;
for(var tr2=0;tr2<maxTries;tr2++){
var pnx=edgeMargin+0.03+_det01(seed,x,y,"px_"+slot+"_"+tr2)*(1-2*(edgeMargin+0.03));
var pny=edgeMargin+0.03+_det01(seed,x,y,"py_"+slot+"_"+tr2)*(1-2*(edgeMargin+0.03));
var sc=0.88+_det01(seed,x,y,"ps_"+slot+"_"+tr2)*0.24;
if(tryPlaceProp(slug,pnx,pny,sc,false))break;
}
}

// 5d) Thêm 1–2 mist_pool mềm ở biome nhiều sương (không collider)
if((biomeCfg.fogWeight||0.5)*(ringTier.fogMult||0.8)>0.52){
props.push({
id:"wp-"+key+"-mist0",
kind:"mist_pool",
slug:"mist_pool",
layer:"ground_fx",
nx:Number((0.24+_det01(seed,x,y,"mpx")*0.52).toFixed(4)),
ny:Number((0.24+_det01(seed,x,y,"mpy")*0.52).toFixed(4)),
scale:Number((0.9+_det01(seed,x,y,"mps")*0.4).toFixed(2))
});
}

return{
groundCluster:cluster,
biomeConfig:biomeCfg,
ringTier:ringTier,
bleedTag:bleedSrc?bleedSrc.bleedTag:null,
bleedSource:bleedSrc,
archetype:archetype,
pathEdges:pathEdges,
riverEdges:riverEdges,
paths:paths,
terrainZones:terrainZones,
crossings:crossings,
poiAnchors:poiAnchors,
props:props,
colliders:colliders
};
}
function getChunkZone(worldSeed,cx,cy){
var gen=global.OUTER_RING_GEN;
if(!gen||typeof gen.generateChunk!=="function")return getZone(SAFE_HUB_ID);
var chunk=gen.generateChunk(worldSeed,cx,cy);
if(!chunk)return null;
if(chunk.isLandmark){
var base=getZone(chunk.zoneId);
var cloned=Object.assign({},base,{
outerCoord:{cx:chunk.cx,cy:chunk.cy},
exitEdges:chunk.exitEdges,
isWildChunk:false,
minFloor:chunk.minFloor||0,
chunkData:chunk
});
return cloned;
}
var ents=[];
if(Array.isArray(chunk.mobSpawns)){
for(var i=0;i<chunk.mobSpawns.length;i++)ents.push(Object.assign({},chunk.mobSpawns[i]));
}
if(Array.isArray(chunk.pois)){
for(var j=0;j<chunk.pois.length;j++)ents.push(Object.assign({},chunk.pois[j]));
}
if(chunk.linhDiCandidate){
ents.push(Object.assign({},chunk.linhDiCandidate));
}
var hasDomPortal=false;
if(global.DOMAIN_MAP_DATA&&typeof global.DOMAIN_MAP_DATA.getDomainPortalAt==="function"){
var dom=global.DOMAIN_MAP_DATA.getDomainPortalAt(chunk.cx,chunk.cy);
if(dom){
hasDomPortal=true;
ents.push({
id:"domain_portal:"+dom.id,
kind:"domain_portal",
domainId:dom.id,
name:dom.portalName||("Cổng "+dom.name),
warning:dom.portalWarning||"",
nx:0.50,
ny:0.36,
radius:0.072,
hint:"Bí Cảnh: "+dom.name
});
}
}
var layout=buildWildChunkLayout(worldSeed,chunk.cx,chunk.cy,chunk.biomeId,chunk.exitEdges,hasDomPortal,chunk.worldSize);
var wcd2=global.WILD_CHUNK_DATA||(typeof require==="function"?(function(){try{return require("./wild-chunk-data.js");}catch(_){return null;}})():null);
var wildTpl=(wcd2&&typeof wcd2.selectWildTemplate==="function")
  ?wcd2.selectWildTemplate(worldSeed,chunk.cx,chunk.cy,layout.groundCluster,layout.ringTier)
  :null;
var wildZone={
id:"wild:"+chunk.key,
name:chunk.name,
isLayered:true,
isWildChunk:true,
structuresAbove:false,
layoutVersion:2,
worldAspect:16/9,
worldSize:{w:chunk.worldSize.w,h:chunk.worldSize.h},
spawn:{nx:0.5,ny:0.5,facing:"up"},
palette:chunk.palette,
secondaryPalette:chunk.secondaryPalette||null,
biomeId:chunk.biomeId,
secondaryBiomeId:chunk.secondaryBiomeId||null,
blendWeight:chunk.blendWeight||0,
fog:chunk.fog,
outerCoord:{cx:chunk.cx,cy:chunk.cy},
exitEdges:chunk.exitEdges,
minFloor:chunk.minFloor||1,
groundCluster:layout.groundCluster,
ringTier:layout.ringTier,
bleedTag:layout.bleedTag,
bleedSource:layout.bleedSource,
archetype:layout.archetype,
wildTemplate:wildTpl,
pathEdges:layout.pathEdges,
riverEdges:layout.riverEdges,
paths:layout.paths,
terrainZones:layout.terrainZones,
crossings:layout.crossings,
poiAnchors:layout.poiAnchors,
props:layout.props,
colliders:layout.colliders,
entities:ents,
lights:[],
chunkData:chunk
};
var mcdWild=global.MAP_COLLISION_DATA||(typeof require==="function"?(function(){try{return require("./map-collision-data.js");}catch(_){return null;}})():null);
if(mcdWild&&typeof mcdWild.setRuntimeGrid==="function"&&wcd2){
var rtGrid=null;
if(wildTpl&&wildTpl.hasArt&&wildTpl.template&&wildTpl.template.rle&&typeof mcdWild.decodeGrid==="function"){
rtGrid=mcdWild.decodeGrid(wildTpl.template.rle);
if(wildTpl.flipX&&typeof wcd2.mirrorGridX==="function")rtGrid=wcd2.mirrorGridX(rtGrid);
}else if(typeof wcd2.rasterizeWildChunkToGrid==="function"){
rtGrid=wcd2.rasterizeWildChunkToGrid(wildZone);
}
if(rtGrid){
mcdWild.setRuntimeGrid(wildZone.id,rtGrid,{
spawn:wildZone.spawn,
portals:(wildTpl&&wildTpl.hasArt&&wildTpl.template&&Array.isArray(wildTpl.template.portals))?wildTpl.template.portals:[]
});
if(Array.isArray(wildZone.poiAnchors)&&typeof mcdWild.getCellAtWorld==="function"&&typeof mcdWild.findNearestWalkable==="function"){
var wwW=wildZone.worldSize.w||1600,whW=wildZone.worldSize.h||900;
for(var pai=0;pai<wildZone.poiAnchors.length;pai++){
var pa=wildZone.poiAnchors[pai];
if(!pa||(pa.slug!=="den-dau"&&pa.slug!=="bia-nut"))continue;
var pCode=mcdWild.getCellAtWorld(wildZone.id,pa.nx*wwW,pa.ny*whW);
if(pCode===1||pCode===2){
var safePt=mcdWild.findNearestWalkable(wildZone.id,pa.nx*wwW,pa.ny*whW);
if(safePt){pa.nx=Number(safePt.nx.toFixed(4));pa.ny=Number(safePt.ny.toFixed(4));}
}
}
}
}
}
return wildZone;
}
var WILD_PROP_SPRITES=(global.WILD_CHUNK_DATA&&global.WILD_CHUNK_DATA.PROP_DEFS)?global.WILD_CHUNK_DATA.PROP_DEFS:{
"cay-kho":{slug:"cay-kho",url:"assets/props/cay-kho.webp",hasCustomAsset:true,h:118,anchorX:0.5,anchorY:0.94,shRx:26,shRy:8},
"da-reu":{slug:"da-reu",url:"assets/props/da-reu.webp",hasCustomAsset:true,h:76,anchorX:0.5,anchorY:0.93,shRx:28,shRy:9},
"bia-nut":{slug:"bia-nut",url:"assets/props/bia-nut.webp",hasCustomAsset:true,h:96,anchorX:0.5,anchorY:0.94,shRx:22,shRy:7},
"den-dau":{slug:"den-dau",url:"assets/props/den-dau.webp",hasCustomAsset:true,h:90,anchorX:0.5,anchorY:0.95,shRx:16,shRy:6,halo:true},
"mieu-do":{slug:"mieu-do",url:"assets/props/mieu-do.webp",hasCustomAsset:true,h:126,anchorX:0.5,anchorY:0.93,shRx:38,shRy:12},
"tuong-gay":{slug:"tuong-gay",url:"assets/props/tuong-gay.webp",hasCustomAsset:true,h:84,anchorX:0.5,anchorY:0.94,shRx:44,shRy:10},
"bui-lau":{slug:"bui-lau",url:"assets/props/bui-lau.webp",hasCustomAsset:true,h:74,anchorX:0.5,anchorY:0.92,shRx:24,shRy:7,sway:true},
"cau-go-muc":{slug:"cau-go-muc",url:"assets/props/cau-go-muc.webp",hasCustomAsset:true,layer:"ground_crossing",h:98,anchorX:0.5,anchorY:0.5,shRx:0,shRy:0},
"da-nhay":{slug:"da-nhay",url:"assets/props/da-nhay.webp",hasCustomAsset:true,layer:"ground_crossing",h:70,anchorX:0.5,anchorY:0.5,shRx:0,shRy:0},
"go-da":{slug:"go-da",url:"assets/props/go-da.webp",hasCustomAsset:true,h:112,anchorX:0.5,anchorY:0.93,shRx:52,shRy:14},
"choi-gac-do":{slug:"choi-gac-do",url:"assets/props/choi-gac-do.webp",hasCustomAsset:true,h:164,anchorX:0.5,anchorY:0.95,shRx:42,shRy:12},
"cong-lang-nat":{slug:"cong-lang-nat",url:"assets/props/cong-lang-nat.webp",hasCustomAsset:true,h:158,anchorX:0.5,anchorY:0.94,shRx:56,shRy:12}
};
var WILD_PROP_SLUGS=Object.keys(WILD_PROP_SPRITES);
function resolveWildPropSprite(prop,idx){
if(!prop)return null;
var k=String(prop.slug||prop.kind||"");
if(WILD_PROP_SPRITES[k])return WILD_PROP_SPRITES[k];
if(k==="dead_tree")return WILD_PROP_SPRITES["cay-kho"];
if(k==="moss_rock")return WILD_PROP_SPRITES["da-reu"];
if(k==="cracked_stele")return WILD_PROP_SPRITES["bia-nut"];
if(k==="ruined_lantern")return WILD_PROP_SPRITES["den-dau"];
if(k==="blood_reed")return WILD_PROP_SPRITES["bui-lau"];
if(k==="bone_pile"||k==="ash_mound")return WILD_PROP_SPRITES[(idx%2===0)?"mieu-do":"tuong-gay"];
if(k==="mist_pool"||k==="void_rift")return null;
return WILD_PROP_SPRITES[WILD_PROP_SLUGS[Math.abs(Math.floor(Number(idx)||0))%WILD_PROP_SLUGS.length]];
}
function getSpecialDomainZone(domainId){
if(global.DOMAIN_MAP_DATA&&typeof global.DOMAIN_MAP_DATA.buildDomainZoneConfig==="function"){
return global.DOMAIN_MAP_DATA.buildDomainZoneConfig(domainId);
}
return null;
}
function getTownSubZone(subZoneId){
if(global.TOWN_DATA&&typeof global.TOWN_DATA.getSubZone==="function"){
return global.TOWN_DATA.getSubZone(subZoneId);
}
return null;
}
var EXPORTED_PMD={TILE_SIZE:TS,SAFE_HUB_ID:SAFE_HUB_ID,SAFE_HUB_MAP:SAFE_HUB_MAP,LAYERED_ZONE_CONFIGS:LAYERED_ZONE_CONFIGS,WILD_PROP_SPRITES:WILD_PROP_SPRITES,resolveWildPropSprite:resolveWildPropSprite,isSafeHub:isSafeHub,edgeHash:edgeHash,buildWildChunkLayout:buildWildChunkLayout,CHAR_TO_ID:CHAR_TO_ID,SOLID:SOLID,PALETTES:PALETTES,getZone:getZone,getChunkZone:getChunkZone,getSpecialDomainZone:getSpecialDomainZone,getTownSubZone:getTownSubZone};
global.PIXEL_MAP_DATA=EXPORTED_PMD;
if(typeof module!=="undefined"&&module.exports)module.exports=EXPORTED_PMD;
})(typeof window!=="undefined"?window:globalThis);
