"use strict";
const Wildlife14 = (() => {
  // 新しい個体ごとに固定IDを割り当てる。人数や画質でIDが変わらない。
  const names = [
    "雪崩の斥候 白牙の氷狼 吹雪の妖精 凍土の重兵",
    "星骸の狙撃兵 黒曜の猟獣 星雲の使い 彗核の番兵",
    "雲上の射手 天雷の獅子 浮雲の精 風圧の石騎士",
    "茨の狩人 苔むす山猫 木霊の雫 千根の巨木兵",
    "草原の野盗 風切り狐 朝露の精 草原の土人形",
    "流砂の射手 砂潜りジャッカル 砂丘の蜃霊 粘土の大将軍",
    "苔沼の吹矢兵 毒牙の水獣 泥泡スライム 葦原の泥兵",
    "火薬の弓兵 焦熱の山犬 炭火の精 黒鉄の炉兵",
    "月影の忍び 夜駆けの豹 満月の灯 妖石の将",
    "流氷の銛兵 潮騒の銀狼 氷泡の精 氷柱の衛士",
    "隕石採りの射手 星喰いの猟獣 遊星の魂 流星の鉄巨兵",
    "天光の弓士 暁の天狼 日暈の使徒 朝焼けの神像",
    "黄金樹の番人 樹皮の猟獣 琥珀の雫 年輪の老兵",
    "赤壁の投槍兵 錆砂の獣 赤砂の妖精 断層の戦士",
    "蓮葉の射手 翡翠の水狐 月映えの水精 蓮根の甲兵",
    "煤煙の砲手 溶岩の猟獣 火山灰の亡霊 鉄滓の槌兵",
    "桜吹雪の射手 宵闇の妖狐 紅枝垂の霊 桜石の武者",
  ].map((s) => s.split(" "));
  const palette = [
    0xbdfaff,
    0xa878ff,
    0xe8f2ff,
    0x72e877,
    0xedbd53,
    0xfc9634,
    0x6ad5a5,
    0xff5720,
    0xb983ff,
    ...rims12.map((r) => r.gem),
  ];
  function model(i, k) {
    const r = rims12[i - 9],
      zone = r?.zone ?? i,
      z = zones[zone];
    return {
      family14: i,
      zone,
      kind: k,
      role: ["archer", "wolf", "solo", "giant"][k],
      den: ["tribe", "pack", "solo", "giant"][k],
      rim: r?.id,
      name: names[i][k],
      weak: r?.weak ?? z.weak[k],
      resist: r?.el ?? z.resist[k],
      tint: palette[i],
    };
  }
  const cache = new Map();
  // 森と岩の配置は全画質で同じシード。周囲9区画だけを調べる。
  function free(x, z) {
    const a = Math.floor(x / 24),
      b = Math.floor(z / 24);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        let obstacles = colliderGrid.get(i + "," + j);
        if (!obstacles) continue;
        for (let [u, v, r] of obstacles) if ((u - x) ** 2 + (v - z) ** 2 < (2.85 + 1.95 * r) ** 2) return false;
      }
    return !pushOut(x, z, 2);
  }
  function plan(i) {
    if (cache.has(i)) return cache.get(i);
    let r = rims12[i - 9],
      z = zones[r?.zone ?? i],
      h = hubs[z.id],
      rng = seed(5711 + i * 731),
      out = [];
    for (let n = 0; n < 1800 && out.length < 32; n++) {
      let a = rng() * TAU,
        dist = 42 + Math.sqrt(rng()) * (r ? 225 : i === 4 ? 155 : 268),
        x = Math.round((r ? r.bx : h.x) + dist * cos(a)),
        b = Math.round((r ? r.bz : h.z) + dist * sin(a));
      if (
        biome(x, b) !== z.id ||
        regionGap < 7 ||
        !!r !== outerWeight(x, b) > 0.5 ||
        coast(x, b) < 24 ||
        ground(x, b) < 0.24 ||
        inTown(x, b, 20) ||
        road(x, b) < 2
      )
        continue;
      if (Math.hypot(x, b) < 65 || !free(x, b) || out.some((s) => Math.hypot(x - s.xx, b - s.zz) < 24)) continue;
      if (r && [[r.bx, r.bz], r.altar, r.cache].some(([u, v]) => Math.hypot(x - u, b - v) < 25)) continue;
      let u = unitsOf({ x, z: b }),
        k = out.length % 4;
      out.push({
        ...model(i, k),
        ...u,
        xx: x,
        zz: b,
        id: "m" + (300 + out.length + (r ? 32 : 0)),
        lv: r ? Wild.rimLevel(r, u.x, u.y, k) : Wild.level(u.x, u.y, k, 400, z.id),
      });
    }
    cache.set(i, out);
    return out;
  }
  let next = -1,
    marked = new Set();
  function populate14(z) {
    if (P.d >= 0) return;
    for (let i of [z.id, ...(rimByZone[z.id] ? [rimByZone[z.id].id + 9] : [])]) {
      for (let o of plan(i)) {
        const grp = groups.length;
        const e = makeFoe({
          ...o,
          grp,
          delay: 32000,
          speed: roleTable[o.role].speed * (o.kind === 1 ? 1.17 : 1),
          tough: o.kind === 3 ? 1.18 : 1,
        });
        groups.push([e]);
      }
    }
    next = -1;
    marked.clear();
    Range145.reset();
    Moon156.sync(true);
    tick(true);
  }
  // 画面外の場所は生成候補と共有HPのみ。各端末は自分の周辺だけをシミュレートする。
  function tick(force = false) {
    if (P.d >= 0 || (!force && clock < next)) return;
    next = clock + 300;
    Range145.update();
    const limit = low ? 12 : 22,
      range = (low ? 49 : 70) * U;
    let ranked = [];
    for (let e of enemies) {
      if (e.boss || e.raid || e.minion) continue;
      const d = distance(P, e);
      if (d < range + (marked.has(e) ? U * 5 : 0) && infoHP(e) > 0)
        ranked.push({
          e,
          weight: d - (e.moon156 ? 9*U : 0) - (marked.has(e) ? 60 : 0) - (e.mode === "wind" || e.mode === "chase" || e.dotTime > 0 ? 380 : 0),
        });
    }
    ranked.sort((a, b) => a.weight - b.weight);
    let live = new Set(ranked.slice(0, limit).map((s) => s.e));
    for (let e of marked)
      if (!live.has(e)) {
        cancelAttack(e);
        e.x = e.bx;
        e.y = e.by;
        e.mode = "idle";
        e.push = null;
        e.provoked = false;
        e.dotTime = 0;
        e.freeze = e.slow = e.brk = e.flash = 0;
      }
    for (let e of enemies) if (!e.raid && !e.boss && !e.minion) e.asleep14 = !live.has(e);
    marked = live;
  }
  function adorn(o, e) {
    const c = palette[e.family14],
      t = mat(c, null, { emissive: c, emissiveIntensity: 0.45 }),
      h = o.getObjectByName("head") || o;
    let cache = new Map();
    o.traverse((q) => {
      if (!q.isMesh || !q.material?.color) return;
      let m = q.material;
      if (!cache.has(m)) {
        let d = m.clone();
        d.color.lerp(new T.Color(c), 0.135);
        cache.set(m, d);
      }
      q.material = cache.get(m);
    });
    const k = e.kind,
      style = e.family14 % 4;
    // 角・背びれ・腕の飾りは関節のローカル座標で組み立てる。
    const base = e.zone,
      accent = mat(tinted(c, 0x13202d, 0.86));
    if (k === 1) {
      if ([0, 1, 2, 7].includes(base)) {
        for (let i = 0; i < 7; i++) {
          let a = i / 6,
            u = 0.58 - a * 0.93,
            v = 1.16 - 0.16 * a;
          for (let d of [-1, 1]) {
            let root = [d * 0.105, v - 0.09, u],
              tip = [d * (0.31 - a * 0.12), v + 0.27 - a * 0.17, u - 0.21];
            rod(o, accent, root, tip, 0.103, 0.004, 5);
            rod(o, t, [d * 0.12, v, u + 0.018], [tip[0] * 1.16, tip[1] + 0.075, tip[2] - 0.045], 0.075, 0.002, 5);
          }
        }
      }
      if ([3, 4, 8].includes(base))
        for (let d of [-1, 1]) {
          let last = [0, 0.82, -0.61];
          for (let i = 1; i <= 7; i++) {
            let a = i / 7,
              dest = [d * (0.52 * sin(a * 2.31)), 0.74 + 0.56 * a + 0.18 * a * a, -0.61 - 0.78 * a];
            rod(
              o,
              i > 5 ? t : accent,
              last,
              dest,
              0.038 + 0.089 * sin(((i - 1) * PI) / 7),
              i === 7 ? 0.006 : 0.038 + 0.089 * sin((i * PI) / 7),
              8,
            );
            last = dest;
          }
        }
      if ([5, 6].includes(base))
        for (let d of [-1, 1]) {
          for (let i = 0; i < 4; i++)
            rod(
              h,
              i === 0 ? t : gold,
              [0.17 * d, 0.05, 0.13 - i * 0.04],
              [d * (0.28 + i * 0.05), 0.16 - i * 0.052, -0.09 - i * 0.038],
              0.062,
              0.004,
              6,
            );
        }
    }
    if (k === 3)
      for (let d of [-1, 1]) {
        let arm = o.getObjectByName(d < 0 ? "armL" : "armR");
        if (!arm) continue;
        for (let j = 0; j < 5; j++) {
          let a = j * 1.25,
            x = 0.335 * cos(a),
            z = 0.335 * sin(a);
          rod(arm, accent, [d * 0.12 + x, -0.73, 0.1 + z], [d * 0.15 + x * 1.19, -1.2, 0.12 + z * 1.19], 0.14, 0.093, 6);
          part(arm, gems, t, d * 0.12 + x * 1.27, -0.88, 0.1 + z * 1.27, 0.042, 0.169, 0.042);
        }
        if (base === 7 && d === 1) {
          rod(arm, accent, [0.14, -1.04, -0.48], [0.14, -1.04, 1.26], 0.07, 0.07, 10);
          rod(arm, accent, [-0.49, -1.04, 1.13], [0.77, -1.04, 1.13], 0.36, 0.36, 8);
          for (let side of [-1, 1])
            for (let j = 0; j < 3; j++)
              Sculpt.halo(arm, j === 1 ? t : gold, 0.14 + side * (0.38 + j * 0.095), -1.04, 1.13, 0.365, 0.034, 16).rotation.y =
                PI / 2;
        }
      }
    if (k === 2 && [3, 6, 8].includes(base)) {
      for (let i = 0; i < 8; i++) {
        let a = (i * TAU) / 8;
        let petal = part(o, gems, i % 2 ? t : gold, 0.43 * cos(a), 1.06 + 0.43 * sin(a), -0.28, 0.083, 0.254, 0.053);
        petal.rotation.z = a - PI / 2;
      }
    }

    if (k === 2) {
      for (let j = 0; j < 3 + style; j++) {
        let ang = (j * TAU) / (3 + style);
        part(o, gems, t, 0.54 * cos(ang), 0.91 + 0.18 * sin(2 * ang), 0.54 * sin(ang), 0.085, 0.185, 0.085);
      }
      Sculpt.halo(o, gold, 0, 0.86, 0, 0.6, 0.024, 32).rotation.x = 1.35;
    } else
      for (let d of [-1, 1]) {
        for (let j = 0; j < 3 + style; j++) {
          let a = j * 0.069;
          if (k === 3) rod(o, j % 2 ? t : gold, [d * 0.51, 1.51, 0.21 - a], [d * (0.78 + a), 2.19 - j * 0.1, -a], 0.114, 0.006, 5);
          else if (k === 0)
            rod(h, j % 2 ? gold : t, [d * 0.087, 0.096, -0.05], [d * (0.124 + a), 0.34 - 0.64 * a, -0.113 - a], 0.028, 0.001, 4);
          else rod(h, j % 2 ? t : gold, [d * 0.085, 0.07, 0.12 - a], [d * (0.2 + a * 0.33), 0.21 + a, -0.13 - a], 0.04, 0.003, 4);
        }
        if (k === 3) Sculpt.halo(o, t, d * 0.72, 1.91, -0.02, 0.248, 0.036, 24);
      }
  }
  return { model, names, plan, free, tick, populate14, adorn, count: () => marked.size };
})();
