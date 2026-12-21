"use strict";
// 右上のミニマップと、押して開く全体マップ。
const CHART = 1200,
  chart = document.createElement("canvas");
chart.width = chart.height = CHART;
const chartPen = chart.getContext("2d");
let chartRow = 0;
// 地形の絵は数ミリ秒ずつ描き進め、画面を止めない。
function chartWorld(ms) {
  if (chartRow >= CHART || !reliefImage.complete) return;
  let end = performance.now() + ms,
    img = chartPen.createImageData(CHART, 1),
    size = SPAN / U / CHART;
  while (chartRow < CHART && performance.now() < end) {
    for (let i = 0; i < CHART; i++) {
      let x = (i - CHART / 2) * size,
        z = (chartRow - CHART / 2) * size,
        c = coast(x, z),
        h = c < -30 ? -9 : ground(x, z),
        rgb;
      if (h < 0) {
        let k = clamp(1 + (c < 12 ? c : 12) / 46, 0, 1);
        rgb = [18 + 34 * k, 52 + 74 * k, 92 + 66 * k];
      } else {
        let id = biome(x, z),
          gap = regionGap,
          t = outerWeight(x,z)>.5&&rimByZone[id]?rimByZone[id].color:zones[id].ground,
          slope =
            c < -20 ? 0 : clamp((h - ground(x - 3, z - 3)) * 0.085, -0.3, 0.3),
          l = 0.86 + slope + Math.min(h, 60) / 190;
        rgb = [1, 3, 5].map((k) => parseInt(t.substr(k, 2), 16));
        let sand = smooth(30, 12, c),
          way = smooth(3.4, 1.6, road(x, z));
        rgb = rgb.map(
          (v, k) =>
            lerp(
              lerp(v, [222, 203, 160][k], sand * 0.75),
              [232, 214, 168][k],
              way * 0.8,
            ) *
            l *
            (gap < 1.6 ? 0.8 : 1),
        );
      }
      img.data.set([...rgb, 255], i * 4);
    }
    chartPen.putImageData(img, 0, chartRow++);
  }
  if (chartRow >= CHART) paintTowns();
}
// 地図に町の石畳と屋根を描き足す。
function paintTowns() {
  let c = chartPen,
    k = CHART / (SPAN / U);
  const roofs = { royal: "#3f6790", ice: "#7f9db2", waste: "#6d4a78", sky: "#e3bd63", forest: "#4d7a3c", desert: "#2f8f98", swamp: "#9c8a52", lava: "#5b3a40", moon: "#544888", grass: "#a2452a" };
  c.save();
  for (let t of towns) {
    c.save();
    c.translate(CHART / 2 + t.cx * k, CHART / 2 + t.cz * k);
    c.rotate(-t.ry);
    if (t.big) {
      c.fillStyle = "#d8cfbd";
      c.strokeStyle = "#5a5560";
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, 0, t.r * k, 0, TAU);
      c.fill();
      c.stroke();
    } else if (t.id !== "mirte") {
      c.fillStyle = "#e2d3ae";
      c.fillRect(-23 * k, -2.4 * k, 46 * k, 4.8 * k);
      c.beginPath();
      c.arc(0, 0, 8 * k, 0, TAU);
      c.fill();
    }
    c.fillStyle = roofs[t.style];
    c.strokeStyle = "#2a2230";
    c.lineWidth = 0.7;
    for (let [, u, v, f, w, d] of t.build) {
      c.save();
      c.translate(u * k, v * k);
      c.rotate(-f);
      c.fillRect((-w / 2) * k, (-d / 2) * k, w * k, d * k);
      c.strokeRect((-w / 2) * k, (-d / 2) * k, w * k, d * k);
      c.restore();
    }
    c.restore();
  }
  c.restore();
}
const chartAt = (p) => [(p.x / SPAN) * CHART, (p.y / SPAN) * CHART];
const mini = $("mini"),
  miniPen = mini.getContext("2d");
function drawMini() {
  let c = miniPen,
    s = mini.width,
    mid = s / 2,
    reach = P.d >= 0 ? 560 : 1500,
    k = mid / reach;
  c.save();
  c.clearRect(0, 0, s, s);
  c.beginPath();
  c.arc(mid, mid, mid - 2, 0, TAU);
  c.clip();
  c.fillStyle = P.d >= 0 ? "#0c0d1c" : "#17406b";
  c.fillRect(0, 0, s, s);
  const at = (p) => [mid + (p.x - P.x) * k, mid + (p.y - P.y) * k];
  if (P.d >= 0) {
    c.fillStyle = "#4a4560";
    for (let [a, b, d, e] of crypt.rooms) {
      let [x, y] = at({ x: a, y: b });
      c.fillRect(x, y, (d - a) * k, (e - b) * k);
    }
  } else {
    let [x, y] = at({ x: 0, y: 0 });
    c.imageSmoothingEnabled = true;
    c.drawImage(chart, x, y, SPAN * k, SPAN * k);
  }
  const dot = (p, r, col, shape) => {
    let [x, y] = at(p);
    c.fillStyle = col;
    c.beginPath();
    if (shape === "box") c.rect(x - r, y - r, r * 2, r * 2);
    else if (shape === "gem") {
      c.moveTo(x, y - r * 1.4);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r * 1.4);
      c.lineTo(x - r, y);
      c.closePath();
    } else c.arc(x, y, r, 0, TAU);
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "#0a1220";
    c.stroke();
  };
  if(P.d<0)for(let r of rims12)if(distance(P,r)<reach*1.05)dot(r,6,P.outer12.includes(r.id)?'#ffdf93':'#fff','gem');
  for (let e of enemies)
    if (!e.asleep14 && distance(e, P) < reach * 1.1 && alive(e))
      dot(
        e,
        e.moon156 ? 6 : e.boss ? 8 : e.role === "giant" || e.role === "chief" ? 5.5 : 3.6,
        e.moon156 ? "#6ef4ff" : e.mode === "idle" && !e.awake
          ? { tribe: "#ff8d6b", pack: "#ffb54d", giant: "#d58bff" }[e.den] ||
              "#ffe0c2"
          : "#ff3d2e",
        e.moon156 ? "gem" : "",
      );
  if (P.d < 0) {
    for (let b of beacons)
      dot(b, 6, P.beacons.includes(b.id) ? "#97ffe6" : "#ffda77", "gem");
    for (let n of Town.visitors(reach * 1.05)) {
      let m = Saga.mark(n.id);
      dot(n, m === "！" || m === "？" ? 5.6 : 3.1, m === "！" ? "#ffe22e" : m === "？" ? "#7dffa8" : "#f3d9a6", m ? "gem" : "");
    }
    for (let t of towns) {
      let q = unitsOf({ x: t.cx, z: t.cz });
      if (distance(q, P) < reach * 1.3) dot(q, 5, "#ffe08a", "box");
    }
    for (let g of Waygate.list()) if (distance(g, P) < reach * 1.2) dot(g, 4.6, "#9fe8ff");
    dot(hubAt(dungeon), 6, "#7de7ff", "gem");
    for (let a of abysses)
      if (a.gate === Z.id) dot(hubAt(abyssGate), 7, "#d778ff", "gem");
  } else {
    dot(crypt.exit, 5, "#7de7ff", "gem");
    if (P.chests[Z.id]) dot(crypt.chest, 6, "#ffd75e", "box");
  }
  for (let a of Crew.members()) if (a.d === P.d) dot(a, a.pa && a.pa === Crew.id() ? 6.5 : 5, a.pa && a.pa === Crew.id() ? "#ffd36e" : "#5dffd8");
  let goal = objective();
  if (goal) {
    let [x, y] = at(goal),
      d = Math.hypot(x - mid, y - mid),
      m = mid - 14;
    if (d > m) {
      x = mid + ((x - mid) / d) * m;
      y = mid + ((y - mid) / d) * m;
    }
    c.strokeStyle = "#ffdf70";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, 7.5, 0, TAU);
    c.stroke();
  }
  // 視界と自分の向き
  c.translate(mid, mid);
  c.rotate(cameraYaw);
  c.fillStyle = "#ffffff2a";
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, mid * 0.62, -0.5, 0.5);
  c.fill();
  c.rotate(hero.angle - cameraYaw);
  c.fillStyle = "#fff";
  c.strokeStyle = "#122033";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(11, 0);
  c.lineTo(-7, 7);
  c.lineTo(-3, 0);
  c.lineTo(-7, -7);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}
function drawAtlas() {
  let a = $("atlas");
  if (!a) return;
  chartWorld(60);
  let c = a.getContext("2d"),
    s = a.width,
    f = s / SPAN;
  c.fillStyle = "#123a60";
  c.fillRect(0, 0, s, s);
  c.drawImage(chart, 0, 0, s, s);
  a.onclick = markIsland;
  chartMarks(c, f, s);
  paintRoute(c, f);
  const gem = (x, y, r, col) => {
    c.fillStyle = col;
    c.strokeStyle = "#0a1220";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y - r * 1.4);
    c.lineTo(x + r, y);
    c.lineTo(x, y + r * 1.4);
    c.lineTo(x - r, y);
    c.closePath();
    c.fill();
    c.stroke();
  };
  for (let z of zones)
    gem((z.x + dungeon.x) * f, (z.y + dungeon.y) * f, 8, "#7de7ff");
  for(let r of rims12)gem(r.x*f,r.y*f,12,P.outer12.includes(r.id)?"#ffda8c":r.color);
  for (let z of abysses)
    gem((z.x + abyssGate.x) * f, (z.y + abyssGate.y) * f, 11, "#d778ff");
  const man = (p, col, r) => {
    let q = p.d >= 0 ? gateOf(realms[p.d]) : p;
    c.fillStyle = col;
    c.strokeStyle = "#0a1220";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(q.x * f, q.y * f, r, 0, TAU);
    c.fill();
    c.stroke();
  };
  Waygate.mark(c, f);
  // 表示中の地方に依存しない固定の生息地点。地域を越えて探索目標を選べる。
  if(opt.dens && P.d < 0 && Moon156.night()){
    c.save();
    c.strokeStyle="#091936";c.fillStyle="#a2fffc";c.lineWidth=2;c.font="bold 17px Georgia";
    for (const e of enemies) if(e.moon156 && alive(e)){
      c.strokeText("☾",e.bx*f-6,e.by*f+6);c.fillText("☾",e.bx*f-6,e.by*f+6);
    }
    c.restore();
  }
  if(opt.dens)for(const z of zones)for(const e of Expanse144.sites(z)){
    if(e.crystal144)gem(e.x*f,e.y*f,4.8,"#4eedff");
  }
  for (let p of Crew.members()) man(p, p.pa && p.pa === Crew.id() ? "#ffd36e" : "#5dffd8", 8);
  Atlas13.me(c, f);
}

// 島の標高から生成した陰影図。読み込めない環境では簡易地図を使う。
const reliefImage = new Image();
reliefImage.onload = () => {
  chartPen.drawImage(reliefImage, 0, 0, CHART, CHART);
  chartRow = CHART;
  paintTowns();
  if ($("atlas")) drawAtlas();
};
reliefImage.src = "relief.webp?v=14.4";

function chartMarks(c, f, s) {
  c.save();
  c.textAlign = "center";
  c.font = "bold 31px Georgia";
  c.fillStyle = "#ffe9b7";
  c.fillText("N", s - 85, 58);
  c.translate(s - 85, 111);
  for (let j = 0; j < 8; j++) {
    c.rotate(PI / 4);
    let r = j % 2 ? 22 : 42;
    c.fillStyle = j % 2 ? "#95b3bc" : "#f9e6b4";
    c.beginPath();
    c.moveTo(-6, 0);
    c.lineTo(0, -r);
    c.lineTo(6, 0);
    c.fill();
  }
  c.restore();
  c.save();
  c.lineWidth = 3;
  c.strokeStyle = "#ffe7b7";
  c.fillStyle = "#ffe7b7";
  c.font = "24px Georgia";
  c.fillText("100 m", 43, s - 63);
  c.strokeRect(34, s - 48, 100 * U * f, 8);
  c.fillRect(34, s - 48, 50 * U * f, 8);
  if (opt.dens) {
    Wild.paint(c,f);
    for(let r of rims12)for(let n of Outlands12.nodes(r)){
      if(n.kind!==3)continue;
      c.fillStyle=Wild.color(Wild.rimLevel(r,n.x,n.y,n.kind));
      c.strokeStyle="#1f2535";c.lineWidth=1.5;
      c.beginPath();c.arc(n.x*f,n.y*f,4.6,0,TAU);c.fill();c.stroke();
    }

    for (let z of zones)
      for (let q of territory(z)) {
        if (!["tribe", "giant"].includes(q.kind)) continue;
        const x = (q.x + z.x) * f,
          y = (q.y + z.y) * f;
        c.fillStyle = Wild.color(Wild.level(z.x+q.x,z.y+q.y,0,territory(z).indexOf(q),z.id));
        c.strokeStyle = "#3e2633";
        c.beginPath();
        c.moveTo(x, y - 9);
        c.lineTo(x + 8, y + 7);
        c.lineTo(x - 8, y + 7);
        c.closePath();
        c.stroke();
        c.fill();
      }
  }
  c.restore();
}
function waypointPanel() {
  const q = P.pin;
  const origin = P.d < 0 ? P : gateOf(realms[P.d]);
  return (
    '<div class="route"><h3>探索ガイド</h3>' +
    (q
      ? "<b>⚑ " +
        (rimAt12(q)||zones[zoneIndex(q)]).name +
        "　" +
        Math.ceil(distance(origin, q) / U) +
        " m</b>" + (opt.dens?Wild.hint(q):"")+
        button("unpin", "ピンを外す", "wide")
      : "<p>地図の陸地をタップして、目的地にピンを立てます。地域名で情報を見られます。</p>") +
    "<p>星灯台　" +
    P.beacons.length +
    " / 8<br>押すと道案内。6 m以内で開放。</p>" +
    Frontier.list() +
    button("dens", opt.dens ? "魔物の分布を隠す" : "魔物の分布を表示", "wide") +
    (opt.dens
      ? '<small><span style="color:#ff8766">赤は危険地帯</span>　<span style="color:#67ffdf">緑は低め</span><br><span style="color:#4eedff">◆ 鉱晶サソリ</span><br><span style="color:#a2fffc">☾ 夜行種の巣（夜・現在の地方）</span><br>● 外縁の巨獣　▲ 内陸の野営地・巨獣（先頭の魔物の魔石の色）</small>'
      : "") +
    "</div>"
  );
}
function markIsland(e) {
  let b = e.currentTarget.getBoundingClientRect();
  let x = ((e.clientX - b.left) * SPAN) / b.width,
    y = ((e.clientY - b.top) * SPAN) / b.height;
  if (coast(wx(x), wz(y)) < 10 || ground(wx(x), wz(y)) < 0)
    return toast("陸地を選んでください");
  P.pin = { x, y };
  dirty = true;
  save();
  show("map", true);
}
function paintRoute(c, f) {
  if (!P.pin) return;
  let q = P.d < 0 ? P : gateOf(realms[P.d]),
    x = P.pin.x * f,
    y = P.pin.y * f;
  c.save();
  c.lineWidth = 5;
  c.strokeStyle = "#ffefb2";
  c.setLineDash([12, 9]);
  c.beginPath();
  c.moveTo(q.x * f, q.y * f);
  c.lineTo(x, y);
  c.stroke();
  c.setLineDash([]);
  c.strokeStyle = "#0b1933";
  c.fillStyle = "#ffe175";
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x - 15, y - 33);
  c.arc(x, y - 33, 15, PI, TAU);
  c.closePath();
  c.stroke();
  c.fill();
  c.restore();
}
