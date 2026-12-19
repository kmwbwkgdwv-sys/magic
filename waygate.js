"use strict";
// v13 町の転移陣。転移はここからだけできる。
// 一度訪れた町の転移陣へ、魔石を払って飛ぶ。遠いほど上位の魔石が多く要る。
const Waygate = (() => {
  const gates = [];
  const fixtures = [];
  const R = 2.6; // 陣の半径（m）
  // 町の中で、建物や住人にかからない平らな場所を、中心に近い順に探す。
  function place(t) {
    let people = folk.filter((n) => n.town === t),
      entry = townAt(t, ...(t.big ? [0, -33] : t.id === "mirte" ? [0, 0] : [0, 1.5]));
    for (let r = t.big ? 13 : 7; r < t.r - 4; r += 1.5)
      for (let k = 0; k < 24; k++) {
        let a = (k * TAU) / 24 + r * 0.37,
          u = Math.cos(a) * r,
          v = Math.sin(a) * r,
          p = townAt(t, u, v);
        if (pushOut(p.x, p.z, R + 0.9)) continue;
        if (people.some((n) => Math.hypot(wx(n.x) - p.x, wz(n.y) - p.z) < R + 1.6)) continue;
        if (beacons.some((b) => Math.hypot(b.bx - p.x, b.bz - p.z) < 9)) continue;
        if (Math.hypot(entry.x - p.x, entry.z - p.z) < 7) continue;
        return p;
      }
    return townAt(t, 0, t.big ? -26 : -6);
  }
  function init() {
    if (gates.length) return;
    for (let t of towns) {
      let p = place(t),
        q = unitsOf(p);
      gates.push({ town: t, wx: p.x, wz: p.z, x: q.x, y: q.y });
    }
  }
  // 地面に描く魔法陣。
  let disc = null;
  function sigil() {
    if (disc) return disc;
    let cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    let c = cv.getContext("2d");
    c.translate(128, 128);
    c.strokeStyle = "#fff";
    c.lineWidth = 5;
    for (let r of [120, 104, 62]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.stroke();
    }
    c.lineWidth = 3;
    for (let n of [3, 4]) {
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        let a = (i * TAU) / n - Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0),
          x = Math.cos(a) * 104,
          y = Math.sin(a) * 104;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
    c.font = "bold 15px serif";
    c.fillStyle = "#fff";
    for (let i = 0; i < 16; i++) {
      c.save();
      c.rotate((i * TAU) / 16);
      c.fillText("✦◇✧"[i % 3], -6, -108);
      c.restore();
    }
    disc = new T.CanvasTexture(cv);
    return disc;
  }
  function setup() {
    init();
    for (let g of gates) {
      let base = group(field, g.wx, ground(g.wx, g.wz), g.wz);
      rod(base, stone, [0, -0.35, 0], [0, 0.1, 0], R + 0.35, R + 0.5, 36);
      Sculpt.halo(base, gold, 0, 0.12, 0, R + 0.18, 0.06, 56).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        let a = (i + 0.5) * (TAU / 4),
          x = Math.cos(a) * (R + 0.15),
          z = Math.sin(a) * (R + 0.15);
        rod(base, stone, [x, 0.05, z], [x, 1.25, z], 0.2, 0.15, 8);
        part(base, gems, mat(0x7fe8ff, null, { emissive: 0x58d8ff, emissiveIntensity: 0.9 }), x, 1.45, z, 0.17, 0.3, 0.17);
      }
      batch(base);
      addLod(base, 230, 6);
      let glow = new T.Mesh(
        new T.PlaneGeometry(R * 2, R * 2),
        new T.MeshBasicMaterial({ map: sigil(), color: 0x8fe9ff, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.14;
      base.add(glow);
      let pillar = new T.Mesh(
        new T.CylinderGeometry(R * 0.82, R * 0.95, 4.2, 28, 1, true),
        new T.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }),
      );
      pillar.position.y = 2.2;
      base.add(pillar);
      fixtures.push({ base, glow, pillar, g });
    }
  }
  function draw(p, t) {
    for (let { base, glow, pillar, g } of fixtures) {
      if (!base.visible) continue;
      glow.rotation.z = t * 0.35;
      glow.material.opacity = 0.62 + 0.22 * Math.sin(t * 2.4);
      let d = base.position.distanceTo(p),
        near = d < R + 0.6;
      pillar.material.opacity = (near ? 0.2 : 0.08) + 0.04 * Math.sin(t * 3);
      if (d < 46) tag(base.position, "◎ 転移陣", "#a6ecff", 3.2, 14);
    }
  }
  const spots = () =>
    gates
      .filter((g) => g.town.zone === Z.id || distance(g, P) < 500)
      .map((g) => ({ x: g.x, y: g.y, name: "転移陣　" + g.town.name.split(" ").pop(), act: "waygate", reach: (R + 1) * U }));
  const here = () => (P && P.d < 0 ? gates.find((g) => distance(g, P) < (R + 1) * U) : null);
  // 距離に応じた料金。450 m ごとに魔石の等級が1つ上がり、その中で2〜4個。
  function fee(a, b) {
    let m = Math.hypot(a.wx - b.wx, a.wz - b.wz),
      tier = Math.min(4, Math.floor(m / 450)),
      n = 2 + Math.min(2, Math.floor((m % 450) / 150));
    return { m, tier, n };
  }
  // 支払える組み合わせ。上位の石は同じ数、下位の石は1段階ごとに4倍（工房の合成と同じ比率）。
  function options(cost) {
    let out = [];
    for (let t = 0; t < FieldCore.tiers.length; t++) {
      let n = t >= cost.tier ? cost.n : cost.n * 4 ** (cost.tier - t);
      if (n > 999) continue;
      out.push({ t, n, ok: (P.stones[t] || 0) >= n });
    }
    // 推奨の石を先頭に、持っているものを優先して並べる。
    return out.sort((a, b) => (b.t === cost.tier) - (a.t === cost.tier) || b.ok - a.ok || Math.abs(a.t - cost.tier) - Math.abs(b.t - cost.tier)).slice(0, 3);
  }
  const stoneChip = (t, n) =>
    '<b style="color:' + FieldCore.tiers[t].color + '">' + FieldCore.tiers[t].name + "</b> ×" + n;
  function page() {
    let g = here();
    if (!g) return "<p>転移陣の上で使えます。</p>";
    let own =
      FieldCore.tiers
        .map((t, i) => (P.stones[i] ? '<span style="color:' + t.color + '">' + t.name + " " + P.stones[i] + "</span>" : ""))
        .filter(Boolean)
        .join("　") || "魔石を持っていません";
    let rows = towns
      .filter((t) => t !== g.town)
      .map((t) => {
        let to = gates.find((q) => q.town === t),
          known = P.towns.includes(t.id);
        if (!known) return row("<b>まだ訪れていない町</b>" + sub(zones[t.zone].name + "　歩いて訪れると行き先に加わります"), "");
        let cost = fee(g, to);
        return row(
          "<b>" + t.name + "</b>" + sub(Math.round(cost.m) + " m　必要 " + stoneChip(cost.tier, cost.n)),
          options(cost)
            .map((o) => button("tp13:" + t.id + ":" + o.t, FieldCore.tiers[o.t].name.replace("の魔石", "").replace("魔石", "") + " ×" + o.n, o.t === cost.tier ? "gold" : "", !o.ok))
            .join(""),
        );
      })
      .join("");
    let altar = P.echo9?.claims?.includes(1)
      ? row("<b>星蝕の祭壇</b>" + sub("必要 " + stoneChip(2, 3)), button("altar13", "祭壇へ", "gold", (P.stones[2] || 0) < 3))
      : "";
    return (
      "<p><b>" +
      g.town.name +
      "の転移陣</b>　魔石を使い、訪れたことのある町の転移陣へ移ります。遠い町ほど上位の魔石が必要です（450 m ごとに1段階）。下位の魔石は1段階につき4倍で代わりにできます。</p>" +
      '<p class="stones13">所持　' +
      own +
      "</p>" +
      rows +
      altar
    );
  }
  function jump(id, tier) {
    let g = here(),
      t = townOf(id),
      to = gates.find((q) => q.town === t);
    if (!g || !to || to === g || !P.towns.includes(id)) return;
    let cost = fee(g, to),
      o = options(cost).find((o) => o.t === +tier) || { t: +tier, n: +tier >= cost.tier ? cost.n : cost.n * 4 ** (cost.tier - +tier) };
    if (!(+tier >= 0) || (P.stones[o.t] || 0) < o.n) return toast("魔石が足りません");
    P.stones[o.t] -= o.n;
    burst(P, "#8fe9ff", 40, 3);
    sound("clear");
    moveTo(t.zone, to.x - zones[t.zone].x, to.y - zones[t.zone].y);
    // 町の中心を向いて陣の上に立つ。柱の間からカメラが見るよう、向きは東西南北にそろえる。
    let c = unitsOf({ x: t.cx, z: t.cz }),
      a = Math.round(Math.atan2(c.y - to.y, c.x - to.x) / (Math.PI / 2)) * (Math.PI / 2);
    hero.angle = cameraYaw = a;
    Stride.init();
    visitTown();
    burst(P, "#8fe9ff", 40, 3);
    toast(t.name + "へ転移した　" + FieldCore.tiers[o.t].name + " −" + o.n);
    save();
  }
  function altar() {
    if (!here()) return toast("転移陣の上で使えます");
    if ((P.stones[2] || 0) < 3) return toast("蒼の魔石が3個必要です");
    P.stones[2] -= 3;
    sound("clear");
    moveTo(12, crypt.entry.x, crypt.entry.y, true);
  }
  // 画面の登録は、すべてのファイルを読み込んだあとに行う（この部品は描画の準備より先に読み込む）。
  addEventListener("DOMContentLoaded", () => {
    Object.assign(pages, { waygate: page });
    Object.assign(headings, { waygate: "転移陣" });
    Object.assign(deeds, {
      tp13: (id, tier) => (jump(id, tier), true),
      altar13: () => (altar(), true),
    });
  });
  // 地図と小地図の印。
  function mark(c, f) {
    for (let g of gates) {
      let x = g.x * f,
        y = g.y * f;
      c.strokeStyle = "#0a1220";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x, y, 9, 0, TAU);
      c.stroke();
      c.strokeStyle = "#9fe8ff";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(x, y, 9, 0, TAU);
      c.arc(x, y, 4, 0, TAU);
      c.stroke();
    }
  }
  return { setup, draw, spots, here, page, fee, list: () => (init(), gates), mark, altar, init };
})();
