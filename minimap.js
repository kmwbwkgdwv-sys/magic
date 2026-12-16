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
          t = zones[id].ground,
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
  for (let e of enemies)
    if (distance(e, P) < reach * 1.1 && alive(e))
      dot(
        e,
        e.boss ? 8 : e.role === "giant" || e.role === "chief" ? 5.5 : 3.6,
        e.mode === "idle" && !e.awake
          ? { tribe: "#ff8d6b", pack: "#ffb54d", giant: "#d58bff" }[e.den] ||
              "#ffe0c2"
          : "#ff3d2e",
      );
  if (P.d < 0) {
    for (let b of beacons)
      dot(b, 6, P.beacons.includes(b.id) ? "#97ffe6" : "#ffda77", "gem");
    if (Z.id === 4) for (let v of village) dot(hubAt(v), 4.6, "#ffe08a", "box");
    dot(hubAt(dungeon), 6, "#7de7ff", "gem");
    for (let a of abysses)
      if (a.gate === Z.id) dot(hubAt(abyssGate), 7, "#d778ff", "gem");
  } else {
    dot(crypt.exit, 5, "#7de7ff", "gem");
    if (P.chests[Z.id]) dot(crypt.chest, 6, "#ffd75e", "box");
  }
  for (let a of activePeers()) if (a.d === P.d) dot(a, 5, "#5dffd8");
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
  for (let p of activePeers()) man(p, "#5dffd8", 8);
  man(P, "#ffffff", 11);
}

// 島の標高から生成した陰影図。読み込めない環境では簡易地図を使う。
const reliefImage = new Image();
reliefImage.onload = () => {
  chartPen.drawImage(reliefImage, 0, 0, CHART, CHART);
  chartRow = CHART;
  if ($("atlas")) drawAtlas();
};
reliefImage.src = "relief.webp";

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
    for (let z of zones)
      for (let q of territory(z)) {
        if (!["tribe", "giant"].includes(q.kind)) continue;
        const x = (q.x + z.x) * f,
          y = (q.y + z.y) * f;
        c.fillStyle = q.kind === "tribe" ? "#ffbb79" : "#fc8ecc";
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
        zones[zoneIndex(q)].name +
        "　" +
        Math.ceil(distance(origin, q) / U) +
        " m</b>" +
        button("unpin", "ピンを外す", "wide")
      : "<p>地図の陸地をタップして、目的地にピンを立てます。地域名で転移先を選べます。</p>") +
    "<p>星灯台　" +
    P.beacons.length +
    " / 8<br>◇ を押すと道案内、✦ は転移。6 m以内で開放。</p>" +
    Frontier.list() +
    button("dens", opt.dens ? "魔物の分布を隠す" : "魔物の分布を表示", "wide") +
    (opt.dens
      ? '<small><span style="color:#ffbb79">▲ 野営地</span>　<span style="color:#fc8ecc">▲ 大型の魔物</span></small>'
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
