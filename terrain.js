"use strict";
// 島の形。1 m = 25 目盛り。原点は草原の村で、8つの地域がいびつな輪になって囲む。
const U = 25,
  SPAN = 93000,
  ox = SPAN / 2,
  oz = SPAN / 2,
  lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, t) {
  t = clamp((t - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
const rng = seed(141004),
  noiseBank = Float32Array.from({ length: 65536 }, rng);
function noise(x, z) {
  let i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  let a = (i + j * 263) & 65535;
  return lerp(
    lerp(noiseBank[a], noiseBank[(a + 1) & 65535], u),
    lerp(noiseBank[(a + 263) & 65535], noiseBank[(a + 264) & 65535], u),
    v,
  );
}
const wave = (x, z) => noise(x, z) * 2 - 1;
const wx = (x) => (x - ox) / U,
  wz = (y) => (y - oz) / U;
// 方角ごとの海岸までの距離。大きなうねりと小さな入り江を重ねる。
function reachOf(u, v) {
  return (
    508 +
    24 * (u * v * 1.2 + (u * u - v * v) * 0.8) +
    62 * wave(u * 1.7 + 9, v * 1.7 + 9) +
    38 * wave(u * 4.6 + 31, v * 4.6 + 7) +
    10 * wave(u * 14 + 60, v * 14 + 20)
  );
}
// 海岸線からの距離（m）。陸側が正。
function coast(x, z) {
  let r = Math.hypot(x, z) || 0.001;
  return r < 300 ? 762 - r : outerEdge(x / r, z / r) - r + 6 * wave(x * 0.047, z * 0.047);
}
const hubs = [-137, -93, -47, -177, 0, -3, 141, 93, 44].map((deg, i) => {
  if (i === 4) return { x: 0, z: 0 };
  let a = (deg * Math.PI) / 180,
    u = Math.cos(a),
    v = Math.sin(a),
    r = reachOf(u, v) * [0.62, 0.59, 0.6, 0.63, 0, 0.6, 0.61, 0.62, 0.6][i];
  return { x: Math.round(u * r), z: Math.round(v * r) };
});
zones.forEach((z, i) => {
  z.x = hubs[i].x * U + ox - home.x;
  z.y = hubs[i].z * U + oz - home.y;
});
abysses.forEach((a) => {
  a.x = zones[a.gate].x;
  a.y = zones[a.gate].y;
});
// 旧海岸の外へ道を延ばす。内陸の町と遺跡は移動させない。
const harbors144=[];
for(const [i,name] of ["氷帆港 イーサ","星鉄市 ヴェガ","雲上都 アルカ","翠梢郷 セルヴァ","琥珀商都 アズル","蓮灯郷 スイレン","熔炉城 イグナ","月白京 ヨイナ"].entries()){
 const zone=[0,1,2,3,5,6,7,8][i],h=hubs[zone],d=Math.hypot(h.x,h.z),u=h.x/d,v=h.z/d;
 const length=outerEdge(u,v)-168;
 const id="haven"+i,style=towns.find(t=>t.zone===zone).style;
 const t={id,zone,port:i,name,style,x:Math.round(u*length),z:Math.round(v*length),r:27,note:"外縁の交易都市。地元の銘品と魔導書が並ぶ。",build:rowTown("smith","armor","shop","trade","inn","tome","jewel","home")};
 towns.push(t);harbors144.push(t);
 const people=[
 ["smith","鍛冶師","smith","この国の武器には土地の力が宿る。"],
 ["armor","甲冑師","captain","旅の疲れをものともしない、地元の銘品だよ。"],
 ["shop","道具商","shop","再臨の鐘なら一つで三度、倒した主を呼び戻せます。"],
 ["trade","交易商","miner","鉱脈に光る鋏を見たかい？　鉱晶サソリが魔鉱石を抱え込んでいるよ。"],
 ["inn","宿の主人","woman2","長い旅路だったね。休んでいくかい？"],
 ["tome","書庫番","mage","この地の属性に合わせて魔導書を選んだよ。"],
 ["jewel","宝飾師","kimono","護符もひとつずつ手作りです。"],
 ["","旅の狩人","hunter","魔物を倒せば、この地方の特産物が直接バッグに入るぞ。"]];
 people.forEach(([svc,title,look,msg],j)=>roster.push([id,id+"_"+j,title+" "+["ラウ","エル","ネネ","ジン","マリ","ロウ","スイ","カイ"][(i+j)%8],look,t.build[j][1],j<4?-7.7:7.7,j<4?0:Math.PI,svc,[msg]]));
}
// 町の中心と向き。大通りは、村から続く街道の方向にそろえる。
for (let t of towns) {
  let h = hubs[t.zone];
  t.cx = t.x ?? h.x;
  t.cz = t.z ?? h.z;
  t.r ??= 25;
  t.ry = t.zone === 4 ? 0 : -Math.atan2(h.z, h.x);
  t.flat = t.big ? 47 : 27;
}
function townAt(t, u, v) {
  let c = Math.cos(t.ry),
    s = Math.sin(t.ry);
  return { x: t.cx + u * c + v * s, z: t.cz - u * s + v * c };
}
const unitsOf = ({ x, z }) => ({ x: x * U + ox, y: z * U + oz });
// 住人の一覧。座標はワールドの目盛り。
const folk = roster.map(([town, id, name, look, u, v, f, shop, lines, path]) => {
  let t = townOf(town);
  return {
    id,
    town: t,
    name,
    look,
    u,
    v,
    face: f + t.ry,
    shop,
    lines,
    path,
    ...unitsOf(townAt(t, u, v)),
  };
});
const folkById = Object.fromEntries(folk.map((n) => [n.id, n]));
// 建物の当たり判定。町ごとにまとめ、向きのついた四角形で持つ。
const blocks = [];
for (let t of towns)
  for (let [kind, u, v, f, w, d, floors] of t.build) {
    let p = townAt(t, u, v),
      b = {
        town: t,
        kind,
        x: p.x,
        z: p.z,
        ry: f + t.ry,
        w,
        d,
        floors,
        hw: w / 2 + 0.24,
        hd: d / 2 + 0.24,
      };
    b.c = Math.cos(b.ry);
    b.s = Math.sin(b.ry);
    blocks.push(b);
    (t.blocks ??= []).push(b);
  }
const inTown = (x, z, pad = 0) => towns.find((t) => (x - t.cx) ** 2 + (z - t.cz) ** 2 < (t.r + pad) ** 2);
// 点を建物の外へ出す。中に入っていなければ null。
function pushOut(x, z, pad = 0) {
  let t = inTown(x, z, 8);
  if (!t) return null;
  let moved = null;
  for (let b of t.blocks) {
    let dx = x - b.x,
      dz = z - b.z,
      u = dx * b.c - dz * b.s,
      v = dx * b.s + dz * b.c,
      hw = b.hw + pad,
      hd = b.hd + pad;
    if (Math.abs(u) >= hw || Math.abs(v) >= hd) continue;
    if (hw - Math.abs(u) < hd - Math.abs(v)) u = u > 0 ? hw : -hw;
    else v = v > 0 ? hd : -hd;
    x = b.x + u * b.c + v * b.s;
    z = b.z - u * b.s + v * b.c;
    moved = { x, z };
  }
  return moved;
}
const hubAt = (p) => ({ x: Z.x + p.x, y: Z.y + p.y });
// 聖堂と深淵の入口。まわりの地面を平らにする。
const gates = [
  ...hubs.map((h) => ({ x: h.x + 75, z: h.z - 60 })),
  ...abysses.map((a) => ({
    x: hubs[a.gate].x + (abyssGate.x - home.x) / U,
    z: hubs[a.gate].z + (abyssGate.y - home.y) / U,
  })),
];
// 最初のゴブリンの野営地も平らにしておく。
const flats = [...gates, { x: 30, z: 14 }];
// 境目は乱れた曲線。regionGap は隣の地域までのおよその距離（m）。
let regionGap = 0;
function biome(x, z) {
  let u = x + 34 * wave(x * 0.016 + 5, z * 0.016) + 8 * wave(x * 0.07, z * 0.07),
    v = z + 34 * wave(x * 0.016, z * 0.016 + 40) + 8 * wave(x * 0.07 + 9, z * 0.07),
    best = 1e9,
    next = 1e9,
    id = 4;
  for (let i = 0; i < 9; i++) {
    let d = Math.hypot(u - hubs[i].x, v - hubs[i].z);
    if (d < best) {
      next = best;
      best = d;
      id = i;
    } else if (d < next) next = d;
  }
  regionGap = (next - best) / 2;
  return id;
}
const zoneIndex = (p) => biome(wx(p.x), wz(p.y));
// v12 内陸と同じ連続した地形。魔物の同期は接する地方と同じチャンネル。
const rims12 = [
  [
    0,
    "青氷の峡湾",
    54,
    "氷晶の尖塔",
    "凍傷",
    0x68becf,
    0x5ffeff,
    0x14334e,
    "氷葬の司祭 砕氷牙 霧氷の灯 氷河の門衛",
    "霧氷 砕波 銀嶺",
    3,
    1,
    11,
  ],
  [
    1,
    "宵星の隕石原",
    79,
    "砕けた天球儀",
    "呪い",
    0x916697,
    0xf28aff,
    0x412259,
    "星読みの亡者 彗星狼 星屑の残響 隕鉄の監視者",
    "星詠 隕鉄 虚天",
    8,
    7,
    12,
  ],
  [
    2,
    "黎明の雲海",
    96,
    "日輪の神殿",
    "感電",
    0xeee3b6,
    0xffdc75,
    0x5e78b4,
    "曙光の導師 雷翼獣 光輪の精 雲海の審判者",
    "曙光 天翔 日輪",
    7,
    8,
    22,
  ],
  [
    3,
    "琥珀の樹海",
    15,
    "琥珀の大樹",
    "",
    0xadb551,
    0xffbc42,
    0x284733,
    "樹液の祈祷師 金葉の山犬 蜜灯の精 琥珀の古老",
    "木漏日 金葉 樹海王",
    5,
    1,
    14,
  ],
  [
    5,
    "紅砂の大峡谷",
    36,
    "砂時計の門",
    "",
    0xd07846,
    0xff8744,
    0x54201d,
    "蜃気楼の呪師 赤砂の猟犬 砂塵の鬼火 赤壁の巨人",
    "砂塵 陽炎 赤壁",
    6,
    2,
    25,
  ],
  [
    6,
    "蓮月の水鏡",
    26,
    "水上の蓮座",
    "毒",
    0x55bca9,
    0x63ffbf,
    0x173e50,
    "蓮の巫士 水走りの獣 夜光水母 青銅の蓮守",
    "水鏡 蓮華 深碧",
    2,
    4,
    17,
  ],
  [
    7,
    "灰燼の溶岩台地",
    68,
    "灰燼の炉",
    "火傷",
    0x8e4540,
    0xff5727,
    0x301729,
    "灰燼の唱士 熔鉄の番犬 火の粉の残霊 噴炎の鍛冶巨人",
    "熾火 熔鋼 灰燼王",
    1,
    3,
    27,
  ],
  [
    8,
    "夜桜の幽谷",
    90,
    "月蝕の鳥居",
    "呪い",
    0xbc7da8,
    0xff9dcb,
    0x45204c,
    "桜影の陰陽師 朧の黒犬 花霞の魂 宵桜の武神",
    "夜桜 朧影 月詠",
    8,
    7,
    19,
  ],
].map(([zone, name, lv, shrine, ail, tone, gem, ink, enemies, sets, el, weak, look], id) => {
  const h = hubs[zone],
    l = Math.hypot(h.x, h.z),
    u = h.x / l,
    v = h.z / l;
  const length = Math.round(outerEdge(u, v) - 545);
  const pos = (along, side = 0) => [Math.round(u * (length + along) - side * v), Math.round(v * (length + along) + side * u)];
  const [bx, bz] = pos(0);
  return {
    id,
    zone,
    name,
    lv,
    shrine,
    ail,
    tone,
    gem,
    ink,
    enemies: enemies.split(" "),
    sets: sets.split(" "),
    el,
    weak,
    look,
    color: "#" + tone.toString(16).padStart(6, "0"),
    u,
    v,
    length,
    bx,
    bz,
    pos,
    ...unitsOf({ x: bx, z: bz }),
    cache: pos(55, 34),
    altar: pos(-79, -42),
  };
});
for(const t of harbors144)t.difficulty=Math.min(100,rims12[t.port].lv+6);
const rimByZone = Object.fromEntries(rims12.map((r) => [r.zone, r]));
function outerEdge(u, v) {
  return 1510 + (reachOf(u, v) - 508) * 1.38;
}
function outerWeight(x, z) {
  let l = Math.hypot(x, z);
  return l < 565 ? 0 : smooth(-48, 44, l - 1.51 * reachOf(x / l, z / l));
}
function rimAt12(p) {
  if (!p || p.d >= 0) return null;
  let x = wx(p.x),
    z = wz(p.y);
  return outerWeight(x, z) > 0.5 ? rimByZone[biome(x, z)] || null : null;
}
// 地域ごとの地形。中心の遺跡と調査地点を平らにし、海岸は元の砂浜につなぐ。
function highland12(x, z, id, h) {
  let blend = outerWeight(x, z),
    r = rimByZone[id];
  if (!blend || !r) return h;
  let u = x * r.u + z * r.v - r.length,
    v = z * r.u - x * r.v;
  let n = wave(x * 0.017, z * 0.017),
    q = wave(x * 0.006 + 3, z * 0.006),
    a = Math.abs(v + 17 * n);
  let y;
  switch (id) {
    case 0:
      y = 5 + h * 0.35 + smooth(12, 83, a) * (30 + 14 * n) + 5 * q;
      break;
    case 1:
      y = 4 + h * 0.6 + 10 * (1 - Math.abs(q)) ** 4 + 13 * Math.abs(n);
      break;
    case 2:
      y = 13 + h * 0.7 + 20 * smooth(22, 110, a) + 18 * q;
      break;
    case 3:
      y = 3 + h * 0.5 + 10 * (1 + q) + 3 * n;
      break;
    case 5:
      y = 3 + h * 0.22 + Math.round(smooth(14, 94, a + 14 * q) * 7) * 4.3 + 4 * n;
      break;
    case 6:
      y = 0.38 + h * 0.095 + 1.8 * q + 0.64 * n;
      break;
    case 7:
      y = 4 + h * 0.39 + 20 * smooth(2, 90, Math.abs(u + n * 25)) + 10 * q;
      break;
    default:
      y = 2 + h * 0.42 + 13 * (1 + wave(x * 0.009, z * 0.009)) + 10 * smooth(12, 95, a);
  }
  let d = Math.min(Math.hypot(u, v), Math.hypot(u - 55, v - 34), Math.hypot(u + 79, v + 42));
  const plateau = id === 6 ? 0.7 : id === 2 ? 17 : 6;
  return lerp(h, lerp(plateau, Math.max(-0.43, y), smooth(13, 42, d)), blend);
}

const beacons = hubs.flatMap(({ x, z }, id) => {
  if (id === 4) return [];
  const r = Math.hypot(x, z),
    u = x / r,
    v = z / r;
  let length = Math.round(reachOf(u, v) * 1.245);
  let bx = Math.round(u * length),
    bz = Math.round(v * length);
  let name = ["氷灯の岬", "星砂の台地", "風待ちの高原", "古樹の環", "", "琥珀の丘", "蛍火の岸", "熔岩の峰", "月鏡の岬"][id];
  return [{ id, name, bx, bz, length, x: ox + bx * U, y: oz + bz * U }];
});
for (let b of beacons) flats.push({ x: b.bx, z: b.bz });

function cove(x, z) {
  if (x < -70 || x > 130 || z < -120 || z > 45) return 40;
  return (
    Math.hypot((x - 31) * 0.66, z + 35) - 32 + Math.sin(x * 0.18) * 1.6 + Math.sin(z * 0.31) * 1.6 + noise(x * 0.2, z * 0.2) * 0.4
  );
}
// [地域, 中心からの位置, 半径, 高さ]。高さが負なら湖や沼になる。
const reliefs = [
  [0, -78, -52, 74, 56],
  [0, 18, -118, 60, 40],
  [0, -60, 70, 46, 24],
  [1, -80, 40, 60, 26],
  [1, 70, 55, 44, 20],
  [2, 92, 62, 66, 44],
  [2, -72, -62, 56, 34],
  [3, -70, 66, 58, 24],
  [3, 60, 70, 40, -7],
  [5, -60, -80, 60, 18],
  [5, 92, 72, 54, 22],
  [6, 2, -62, 62, -8],
  [6, -78, 30, 58, -8],
  [6, 74, 44, 50, -7],
  [7, -14, 92, 88, 62],
  [7, 92, 36, 44, 22],
  [8, 84, 74, 64, 34],
  [8, -82, 4, 44, -8],
  [8, 10, 100, 60, 30],
  [4, 94, -89, 47, 34],
  [4, 125, -49, 36, 19],
  [0, -7, -180, 65, 60],
  [1, 92, -32, 44, 32],
  [2, 14, -87, 45, 48],
  [3, 6, -104, 49, 23],
  [5, -26, 92, 43, 29],
  [7, -92, 69, 55, 38],
  [8, -52, -90, 41, 34],
  [4, -74, 96, 46, 22],
  [4, -104, -66, 44, 20],
].map(([i, x, z, r, h]) => [hubs[i].x + x, hubs[i].z + z, r, h]);
const crater = { x: hubs[7].x - 14, z: hubs[7].z + 92 };
for (let b of beacons) {
  let u = b.bx / b.length,
    v = b.bz / b.length;
  for (let d of [-1, 1]) {
    let h = d < 0 ? [55, 33, 48, 29, 0, 32, 21, 63, 45][b.id] : [25, 30, 27, -9, 0, 28, -8, 26, -9][b.id];
    reliefs.push([b.bx - 82 * u + 94 * d * v, b.bz - 82 * v - 94 * d * u, 73, h]);
  }
}

const capital = townOf("astria");
// v15.2 建物の四隅と玄関まで整地。地形メッシュ・移動・足IKで同じ面を使う。
for(const t of towns){
  t.base152=t.id==="mirte"?.69:t.big?1.7:t.port!=null?(t.zone===2?16:t.zone===6?2:7):2.1;
  t.pad152=Math.max(t.flat,...t.blocks.map(b=>Math.hypot(b.x-t.cx,b.z-t.cz)+Math.hypot(b.hw,b.hd)+3));
}
// 読み込み中に全頂点から全都市を調べず、整地範囲と重なる区画だけを見る。
const foundations152=new Map();
for(const t of towns){
  const r=t.pad152+11;
  for(let ix=(t.cx-r)>>6;ix<=((t.cx+r)>>6);ix++)
    for(let iz=(t.cz-r)>>6;iz<=((t.cz+r)>>6);iz++){
      const key=ix+iz*1024;
      if(!foundations152.has(key))foundations152.set(key,[]);
      foundations152.get(key).push(t);
    }
}
function ground(x,z){
  const plots=foundations152.get((x>>6)+(z>>6)*1024);
  if(!plots)return naturalGround152(x,z);
  for(const t of plots){
    const dx=x-t.cx,dz=z-t.cz,extent=t.pad152+10;
    if(Math.abs(dx)>extent||Math.abs(dz)>extent)continue;
    let d=Math.hypot(dx,dz)-t.pad152;
    if(t.id==="mirte"){
      // 湖岸と桟橋は残し、村では区画の外へなだらかにつなぐ。
      if(d>8||z< -6)continue;
      d=Infinity;
      for(const b of t.blocks){
        const a=x-b.x,c=z-b.z;
        d=Math.min(d,Math.max(Math.abs(a*b.c-c*b.s)-b.hw,Math.abs(a*b.s+c*b.c)-b.hd)-2.25);
      }
    }
    if(d<=0)return t.base152;
    const blend=t.id==="mirte"?5:10;
    if(d<blend)return lerp(t.base152,naturalGround152(x,z),smooth(0,blend,d));
  }
  return naturalGround152(x,z);
}
function naturalGround152(x, z) {
  let c = coast(x, z);
  if (c < -24) return -2.6;
  let d = 1e9,
    arc = 1e9,
    hub = 4;
  for (let i = 0; i < 9; i++) {
    let q = (x - hubs[i].x) ** 2 + (z - hubs[i].z) ** 2;
    if (q < d) {
      d = q;
      hub = i;
    }
  }
  for (let g of flats) {
    let q = (x - g.x) ** 2 + (z - g.z) ** 2;
    if (q < arc) arc = q;
  }
  d = Math.sqrt(d);
  arc = Math.sqrt(arc);
  let ridge =
    noise(x * 0.018 + 4, z * 0.018) * 13 +
    noise(x * 0.053, z * 0.053) * 4 +
    noise(x * 0.137, z * 0.137) * 1.2 +
    0.25 * noise(x * 0.42, z * 0.42);
  let hill = ridge * smooth(9, 47, d) * (0.3 + 0.7 * smooth(1, 23, arc)),
    peak = 0,
    dip = 0;
  for (let [a, b, r, h] of reliefs) {
    let u = x - a,
      v = z - b;
    if (u > r || u < -r || v > r || v < -r) continue;
    let m = smooth(r, r * 0.12, Math.hypot(u, v) + 7 * wave(x * 0.06, z * 0.06));
    if (h > 0) peak = Math.max(peak, m * h);
    else dip = Math.max(dip, m);
  }
  // 風食でできた尾根と砂岩の段丘。拠点、入口、海岸には重ねない。
  if (peak > 0) {
    let edge = smooth(2, 26, peak),
      scar = Math.abs(wave(x * 0.085, z * 0.085));
    peak += edge * ((0.36 - scar) * 9 + 2 * wave(x * 0.21, z * 0.21));
    if (hub === 5 || hub === 1) peak -= edge * Math.sin(peak * 1.25) * 0.73;
    peak *= smooth(9, 32, arc) * smooth(15, 36, d);
  }
  if (hub === 5)
    hill += smooth(15, 52, d) * smooth(6, 25, arc) * (1 + Math.cos(x * 0.36 + z * 0.13 + 3 * noise(x * 0.04, z * 0.06))) * 1.32;
  if (peak > 20 && hub === 7) peak -= smooth(20, 4, Math.hypot(x - crater.x, z - crater.z)) * 17;
  let shore = cove(x, z);
  let lowland = 0.36 + Math.min(2, Math.max(0, shore) * 0.08) + 0.18 * noise(x * 0.29, z * 0.29) + 0.055 * noise(x * 1.1, z * 1.1);
  let h = lerp(0.1 + Math.max(-0.86, shore * 0.24), lowland + hill + peak, smooth(-1, 16, shore));
  if (dip) h = lerp(h, -0.9 + 0.9 * noise(x * 0.11, z * 0.11), dip);
  if (hub === 4) {
    if (d < 18) h = lerp(h, 0.69, smooth(18, 8, d));
    let q = Math.hypot(x - capital.cx, z - capital.cz);
    if (q < 74) h = lerp(h, 1.7, smooth(74, 46, q));
  } else if (d < 50)
    // 町の敷地は平らにして、家の土台と石畳を水平にそろえる。
    h = lerp(h, 2.1 + noise(x * 0.1, z * 0.1) * 0.31 * smooth(26, 40, d), smooth(50, 26, d));
  if (arc < 18) h = lerp(h, hub === 4 ? 0.95 : 2.1 + noise(x * 0.1, z * 0.1) * 0.31, smooth(18, 5, arc));
  let high=highland12(x,z,hub,h);
  if(x*x+z*z>1000000){
    for(const t of harbors144){
     const d=(t.cx-x)**2+(t.cz-z)**2;
     if(d<76*76){high=lerp(t.zone===2?16:t.zone===6?2:7,high,smooth(30,76,Math.sqrt(d)));break}
    }
  }
  return lerp(-2.2,high,smooth(-4,27,c));
}
// 村から各地域へ続く道までの距離（m）。
function road(x, z) {
  let r = Math.hypot(x, z),
    best = 99;
  for (let i = 0; i < 9; i++) {
    let h = hubs[i];
    if (i !== 4) {
      let len = Math.hypot(h.x, h.z),
        u = h.x / len,
        v = h.z / len,
        along = x * u + z * v;
      if (along > -2 && along < (rimByZone[i]?.length + 377 || reachOf(u, v) * 1.245) + 5) {
        let bend = 9 * Math.sin(along * 0.026 + i * 1.9) * smooth(6, 60, along) * smooth(len, len - 60, along);
        best = Math.min(best, Math.abs(z * u - x * v + bend));
      }
    }
    // 中心から聖堂の入口まで
    let a = x - h.x,
      b = z - h.z,
      k = clamp((a * 75 - b * 60) / 9225, 0, 1);
    if (i !== 4 || k > 0.5) best = Math.min(best, Math.hypot(a - 75 * k, b + 60 * k) + (1 + Math.sin(k * 19)) * 0.8);
  }
  // 王都の北門へ続く枝道
  if (x > 34 && x < 60 && z > 34 && z < 64) best = Math.min(best, Math.abs(x - 50 + (61 - z) * 0.16));
  return r < 4 ? Math.min(best, r) : best;
}
function turf(x, z, h) {
  let grass =
    smooth(0.1, 5.7, cove(x, z) + noise(x * 0.56, z * 0.56) * 3 - 1) *
    smooth(1.45, 3.5, road(x, z) + noise(x * 0.65, z * 0.65) * 1.35) *
    smooth(12, 30, coast(x, z) + noise(x * 0.2, z * 0.2) * 9);
  grass *= smooth(0, 0.5, h);
  for (let t of towns) {
    if (t.id === "mirte") continue;
    let q = Math.hypot(x - t.cx, z - t.cz);
    if (q < t.r + 6) {
      let v = Math.abs((x - t.cx) * Math.sin(t.ry) + (z - t.cz) * Math.cos(t.ry));
      grass *= t.big ? smooth(t.r, t.r + 6, q) : Math.max(smooth(t.r - 3, t.r + 5, q), 0.75 * smooth(6, 11, v));
      break;
    }
  }
  let id = biome(x, z);
  if ([7, 5, 1].includes(id)) grass *= lerp(1, 0.05, smooth(0, 10, regionGap));
  return grass;
}
// 桟橋の先の石段。天面の座標は描画と左右の接地判定で共有する。
const shoreSteps = Array.from({ length: 6 }, (_, i) => [-0.8, -15.12 - 0.48 * i, 2.19, 0.48, 0.73 - i * 0.133]);
function walkHeight(x, z) {
  if (z < -14.87 && z > -17.8 && Math.abs(x + 0.8) < 1.1)
    for (let [cx, cz, w, l, top] of shoreSteps) if (Math.abs(x - cx) <= w * 0.5 && Math.abs(z - cz) <= l * 0.5 + 0.0001) return top;
  if (x > -1.92 && x < 0.32 && z < -3.8 && z > -14.88) return 0.866;
  let ix = Math.floor(x),
    iz = Math.floor(z),
    u = x - ix,
    v = z - iz;
  let p = ground(ix + 1, iz),
    q = ground(ix, iz + 1);
  return u + v <= 1
    ? (1 - u - v) * ground(ix, iz) + u * p + v * q
    : (u + v - 1) * ground(ix + 1, iz + 1) + (1 - u) * q + (1 - v) * p;
}
// 歩ける範囲は浅瀬まで。海に入ると陸へ押し戻す。
function keepAshore(p) {
  let x = wx(p.x),
    z = wz(p.y),
    c = coast(x, z);
  if (c >= 9) return;
  let r = Math.hypot(x, z),
    k = (r - (9 - c)) / r;
  p.x = x * k * U + ox;
  p.y = z * k * U + oz;
}
// 地域ごとの縄張り。部族は野営地、群れは徘徊、単体は離れて暮らす。
// 全員の端末で同じ配置になるよう、固定の乱数だけで決める。
const habitat = {};
function territory(zone) {
  if (habitat[zone.id]) return habitat[zone.id];
  let r = seed(zone.id * 888 + 149),
    list = [];
  const free = (x, y, gap) => {
    let a = wx(zone.x + x),
      b = wz(zone.y + y);
    return (
      Math.hypot(x - home.x, y - home.y) > (zone.id === 4 ? 700 : 1000) &&
      !inTown(a, b, 14) &&
      Math.hypot(x - dungeon.x, y - dungeon.y) > 320 &&
      Math.hypot(x - abyssGate.x, y - abyssGate.y) > 320 &&
      biome(a, b) === zone.id &&
      regionGap > 22 &&
      coast(a, b) > 40 &&
      ground(a, b) > 0.3 &&
      list.every((o) => Math.hypot(o.x - x, o.y - y) > gap)
    );
  };
  if (zone.id === 4)
    list.push(
      { kind: "tribe", x: 3450, y: 2600, n: 3, lv: 1 },
      { kind: "pack", x: 2240, y: 3260, n: 3, lv: 1 },
      { kind: "solo", x: 3100, y: 3080, n: 1, lv: 1 },
      { kind: "solo", x: 1950, y: 2450, n: 1, lv: 1 },
      { kind: "solo", x: 2800, y: 3350, n: 1, lv: 2 },
    );
  for (let [kind, count, gap] of [
    ["tribe", 8, 900],
    ["pack", 11, 680],
    ["giant", 5, 620],
    ["solo", 20, 380],
  ])
    for (let i = 0, tries = 0; i < count && tries < 500; tries++) {
      let x = home.x + (r() - 0.5) * 11000,
        y = home.y + (r() - 0.5) * 11000,
        n = r();
      r(); // 旧版と同じ縄張りの並びを保つ。レベルは出現時に決める。
      if (!free(x, y, gap)) continue;

      list.push({
        kind,
        x: Math.round(x),
        y: Math.round(y),
        n: kind === "tribe" || kind === "pack" ? 4 + Math.floor(n * 2) : 1,
      });
      i++;
    }
  const farCamp = beacons.find((b) => b.id === zone.id);
  if (farCamp) {
    // 内側の出現順を維持しつつ、旧海岸の外側にも群れを置く。
    let u = farCamp.bx / farCamp.length,
      v = farCamp.bz / farCamp.length;
    for (let [kind, total] of [
      ["tribe", 5],
      ["pack", 7],
      ["giant", 5],
      ["solo", 12],
    ]) {
      for (let t = 0; t < 550 && total; t++) {
        let along = 280 + r() * (farCamp.length - 200),
          off = (r() - 0.5) * along * 0.76;
        let x = Math.round(ox + (u * along - v * off) * U - zone.x),
          y = Math.round(oz + (v * along + u * off) * U - zone.y);
        if (Math.hypot(zone.x + x - farCamp.x, zone.y + y - farCamp.y) < 500 || !free(x, y, 760)) continue;
        list.push({
          kind,
          x,
          y,
          n: kind === "tribe" || kind === "pack" ? 4 : 1,
        });
        r();
        total--;
      }
    }
  }
  return (habitat[zone.id] = list);
}
