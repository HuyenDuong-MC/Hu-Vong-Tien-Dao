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
"huyet-nguyet-te-dan":{g0:"#241619",g1:"#311c21",p0:"#4a2830",p1:"#361d24",w0:"#160c0f",w1:"#5d323b",tr:"#2b151a",wa:"#290f16",fo:"#c1707c",ac:"#ff5e6c"},
"hoang-tuyen-do-khau":{g0:"#221f17",g1:"#2e291d",p0:"#433b28",p1:"#332c1f",w0:"#15120d",w1:"#544930",tr:"#282315",wa:"#3a2d15",fo:"#b8a472",ac:"#e6c36b"},
"vo-gian-hu-hai":{g0:"#181a24",g1:"#202330",p0:"#31364a",p1:"#25293a",w0:"#0d0e16",w1:"#404660",tr:"#1a1e2e",wa:"#101424",fo:"#8790b8",ac:"#9d8cff"},
"thi-son-huyet-hai":{g0:"#251416",g1:"#331a1d",p0:"#4a2529",p1:"#371b1f",w0:"#170b0d",w1:"#5e2f34",tr:"#2b1215",wa:"#330d11",fo:"#bf6d73",ac:"#ff5454"}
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
layoutVersion:1,
worldAspect:16/9,
worldSize:{w:1600,h:900},
layers:{
ground:"assets/maps/hanh-tran-bien-gioi/ground.png",
structures:"assets/maps/hanh-tran-bien-gioi/structures.png"
},
spawn:{nx:0.51,ny:0.61,facing:"up"},
palette:PALETTES["vong-the-bien-gioi"],
entities:[
{id:"city_gate",kind:"city_gate",name:"Cổng Thành Hành Trấn",nx:0.655,ny:0.44,radius:0.085,hint:"Chạm hoặc bấm E để mở danh sách khu vực"}
],
walkableBridge:[[0.43,0.68],[0.52,0.74],[0.41,0.91],[0.32,0.85]],
colliders:[
{id:"wall-top-left",kind:"wall",pts:[[0,0],[0.60,0],[0.60,0.39],[0.50,0.39],[0.34,0.25],[0.22,0.16],[0,0.08]]},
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
function getZone(zoneId){
var id=String(zoneId||SAFE_HUB_ID);
if(id===SAFE_HUB_ID)return SAFE_HUB_MAP;
var zones=typeof global.getMapZones==="function"?global.getMapZones():[];
var meta=zones.find(function(z){return z&&z.id===id;});
var ents=BASE_ENTITIES.map(function(e){var c={id:e.id,kind:e.kind,name:e.name,x:e.x,y:e.y,hint:e.hint};if(e.minTaint!=null)c.minTaint=e.minTaint;if(e.kind==="foe"&&meta)c.name="Dị Ảnh • "+meta.name;return c;});
return{id:id,name:meta?meta.name:"Vọng Thê Biên Giới",w:BASE_GRID[0].length,h:BASE_GRID.length,grid:BASE_GRID,spawn:{x:8,y:8,facing:"up"},palette:PALETTES[id]||PALETTES["default"],entities:ents};
}
function isSafeHub(zoneId){return String(zoneId||"")===SAFE_HUB_ID;}
global.PIXEL_MAP_DATA={TILE_SIZE:TS,SAFE_HUB_ID:SAFE_HUB_ID,SAFE_HUB_MAP:SAFE_HUB_MAP,isSafeHub:isSafeHub,CHAR_TO_ID:CHAR_TO_ID,SOLID:SOLID,PALETTES:PALETTES,getZone:getZone};
})(typeof window!=="undefined"?window:globalThis);
