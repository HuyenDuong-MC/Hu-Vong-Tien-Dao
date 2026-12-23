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
function getZone(zoneId){
var id=String(zoneId||"vong-the-bien-gioi");
var zones=typeof global.getMapZones==="function"?global.getMapZones():[];
var meta=zones.find(function(z){return z&&z.id===id;});
var ents=BASE_ENTITIES.map(function(e){var c={id:e.id,kind:e.kind,name:e.name,x:e.x,y:e.y,hint:e.hint};if(e.minTaint!=null)c.minTaint=e.minTaint;if(e.kind==="foe"&&meta)c.name="Dị Ảnh • "+meta.name;return c;});
return{id:id,name:meta?meta.name:"Vọng Thê Biên Giới",w:BASE_GRID[0].length,h:BASE_GRID.length,grid:BASE_GRID,spawn:{x:8,y:8,facing:"up"},palette:PALETTES[id]||PALETTES["default"],entities:ents};
}
global.PIXEL_MAP_DATA={TILE_SIZE:TS,CHAR_TO_ID:CHAR_TO_ID,SOLID:SOLID,PALETTES:PALETTES,getZone:getZone};
})(typeof window!=="undefined"?window:globalThis);
