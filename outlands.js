"use strict";
// 内陸と同じ同期領域を使う。軽量モードでも出現順と敵IDは同じ。
const Outlands12 = (() => {
  const models = ["mage", "alpha", "solo", "giant"],
    dens = ["tribe", "pack", "solo", "giant"],
    fixtures = [],
    sites = [];
  function model(r, kind) {
    return {
      name: r.enemies[kind],
      zone: r.zone,
      rim: r.id,
      kind,
      role: models[kind],
      den: dens[kind],
      weak: r.weak,
      resist: r.el,
      tint: r.gem,
    };
  }
  function nodes(r) {
    if (sites[r.id]) return sites[r.id];
    const rand = seed(431250 + r.id),
      list = [];
    for (let i = 0; i < 1500 && list.length < 86; i++) {
      let [x, z] = i < 8 ? r.pos(38 * cos((i * PI) / 4), 38 * sin((i * PI) / 4)) : r.pos(rand() * 520 - 310, (rand() - 0.5) * 1050);
      if (inTown(x,z,18)||biome(x, z) !== r.zone || regionGap < 8 || outerWeight(x, z) < 0.54 || coast(x, z) < 18 || ground(x, z) < 0.05) continue;
      if (
        [[r.bx, r.bz], r.altar, r.cache].some(([a, b]) => Math.hypot(a - x, b - z) < 25) ||
        list.some((q) => Math.hypot(q.a - x, q.b - z) < 24)
      )
        continue;
      list.push({ a: x, b: z, kind: list.length % 4, ...unitsOf({ x, z }) });
    }
    return (sites[r.id] = list);
  }
  function spawn(z) {
    let r = rimByZone[z.id];
    if (!r || P.d >= 0) return;
    for (let { x, y, kind } of nodes(r)) {
      let grp = groups.length;
      groups.push([makeFoe({ ...model(r, kind), grp, x, y, lv: Wild.rimLevel(r, x, y, kind) })]);
    }
  }
  function drop(e) {
    const r = rims12[e.rim],
      n = e.kind === 3 ? 3 : 1;
    P.tokens12[r.id] += n;
    let msg = "　" + r.name + "の印 +" + n;
    if (Math.random() < (e.kind === 3 ? 0.135 : 0.048) * luck()) {
      let k = Math.random() < 0.26 ? 1 : 0;
      msg += "　" + obtain(randomGear(setList[32 + r.id * 3 + k], 2 + k));
    }
    return msg;
  }
  function discover() {
    if (P.d >= 0 || P.hp <= 0) return;
    const r = rimByZone[Z.id];
    if (!r || P.outer12.includes(r.id) || distance(P, r) > 8 * U) return;
    P.outer12.push(r.id);
    P.tokens12[r.id] += 4;
    if (P.pin && distance(P.pin, r) < U * 9) delete P.pin;
    sound("quest");
    toast(r.shrine + "を発見　印 +4");
    save();
  }
  function adorn(o, e) {
    const r = rims12[e.rim],
      tone = new T.Color(r.tone),
      variants = new Map();
    o.traverse((q) => {
      if (!q.isMesh || !q.material?.color) return;
      let m = q.material;
      if (!variants.has(m)) {
        let c = m.clone();
        c.color.lerp(tone, 0.33);
        variants.set(m, c);
      }
      q.material = variants.get(m);
    });
    const glow = mat(r.gem, null, { emissive: r.gem, emissiveIntensity: 0.48, roughness: 0.25 });
    const h = o.getObjectByName("head") || o;
    const n = 3 + (r.id % 3);
    if (e.kind < 2) {
      for (let s of [-1, 1])
        for (let i = 0; i < n; i++) {
          let a = i * 0.051;
          rod(
            h,
            i % 2 ? gold : glow,
            [s * 0.092, 0.04, -a],
            [s * (0.14 + a), 0.24 + 0.055 * i + 0.05 * (r.id % 2), -0.1 - a * 2],
            0.036,
            0.002,
            5,
          );
        }
    } else if (e.kind === 3) {
      for (let s of [-1, 1])
        for (let i = 0; i < n; i++)
          rod(
            o,
            i % 2 ? gold : glow,
            [s * 0.56, 1.46, 0.1 - i * 0.07],
            [s * (0.95 - i * 0.12), 2.05 + i * 0.19, -0.04 - i * 0.09],
            0.127,
            0.004,
            6,
          );
    } else {
      for (let i = 0; i < n; i++)
        Sculpt.halo(o, i % 2 ? glow : gold, 0, 0.82, 0, 0.55 + 0.08 * i, 0.022, 32).rotation.set(0.67, (i * PI) / n, 0.25);
    }
  }
  function grove(r, hue, ink, glow) {
    const rand = seed(1821 + r.id),
      branch = mat(0x412936, tex.rock);
    const petals = [0xb24266, 0xea779f, 0xfab1ca, 0xffd7e2].map((c) => mat(c, tex.rock, { emissive: c, emissiveIntensity: 0.18 }));
    // 道の両端を空け、静的な飾りはまとめて描画する。
    let grove = group(field, r.bx, ground(r.bx, r.bz), r.bz);
    for (let n = 0; n < 16; n++) {
      let a = (n * TAU) / 16 + 0.19,
        rad = 16 + rand() * 11,
        x = cos(a) * rad,
        z = sin(a) * rad;
      let X = x + r.bx,
        Z = z + r.bz,
        y = ground(X, Z) - grove.position.y;
      if (road(X, Z) < 3 || Math.abs(x) < 4 || Math.abs(z) < 4) continue;
      if (r.id === 7) {
        const fork = [x + rand() * 1.4 - 0.7, y + 2 + rand() * 1.7, z - 0.4];
        rod(grove, branch, [x, y - 0.45, z], fork, 0.34, 0.215, 7);
        for (let b = 0; b < 6; b++) {
          let ang = (b * PI) / 3 + rand(),
            k = 1.8 + rand(),
            c = [fork[0] + cos(ang) * k, fork[1] + 0.7 + rand() * 1.9, fork[2] + sin(ang) * k];
          rod(grove, branch, fork, c, 0.156, 0.032, 6);
          for (let j = 0; j < 5; j++) {
            let s = 0.88 + rand() * 0.89;
            part(
              grove,
              gems,
              petals[Math.min(3, j)],
              c[0] + rand() * 2 - 1,
              c[1] + j * 0.26,
              c[2] + rand() * 2 - 1,
              s,
              0.46 * s,
              s * 0.88,
            );
          }
        }
      } else if ([0, 1, 6].includes(r.id)) {
        for (let j = 0; j < 4; j++)
          rod(
            grove,
            j === 1 ? glow : j === 3 ? hue : ink,
            [x, y - 0.33, z],
            [x + rand() * 2.7 - 1.35, y + 0.6 + rand() * 3.4, z + rand() * 1.6 - 0.8],
            0.31 + rand() * 0.31,
            0.012,
            5,
          );
      } else if (r.id === 5) {
        for (let j = 0; j < 7; j++) {
          let q = (j * TAU) / 7;
          part(grove, gems, j % 2 ? glow : hue, x + cos(q) * 0.69, y + 0.39, z + sin(q) * 0.69, 0.31, 0.97, 0.16).rotation.set(
            0,
            -q,
            1.13,
          );
        }
      } else continue;
      addCollider(X, Z, 0.4);
    }
    if (r.id === 7)
      for (let side of [-1, 1])
        for (let n = 0; n < 6; n++) {
          let x = side * 4.5,
            z = 5 + n * 3.3,
            y = ground(x + r.bx, z + r.bz) - grove.position.y;
          rod(grove, ink, [x, y - 0.25, z], [x, y + 1.25, z], 0.208, 0.128, 6);
          box(grove, glow, x, y + 1.55, z, 0.42, 0.64, 0.42);
          for (let i of [-1, 1]) {
            box(grove, ink, x, y + 1.55 + i * 0.35, z, 0.67, 0.096, 0.67);
            for (let j of [-1, 1]) box(grove, ink, x + i * 0.21, y + 1.55, z + j * 0.21, 0.053, 0.71, 0.053);
          }
          rod(grove, ink, [x, y + 1.94, z], [x, y + 2.24, z], 0.58, 0.042, 4);
          addCollider(x + r.bx, z + r.bz, 0.22);
        }
    batch(grove);
    addLod(grove, 135, 37);
  }
  function setup() {
    for (let r of rims12) {
      let t = mat(r.gem, null, { emissive: r.gem, emissiveIntensity: 0.62, roughness: 0.3 }),
        ink = mat(r.ink, tex.rock),
        hue = mat(r.tone, tex.rock);
      let b = group(field, r.bx, ground(r.bx, r.bz), r.bz);
      if ([0, 1, 5, 6, 7].includes(r.id)) grove(r, hue, ink, t);
      const post = (x, z, h, rad = 0.41, m = ink) => {
        rod(b, m, [x, -0.3, z], [x, h, z], rad * 1.2, rad, 8);
        for (let y of [0.35, h * 0.7, h - 0.16]) rod(b, gold, [x, y, z], [x, y + 0.12, z], rad * 1.28, rad * 1.28, 8);
        addCollider(r.bx + x, r.bz + z, rad * 1.1);
      };
      const ring = (g, m, y, rad, width = 0.063) => Sculpt.halo(g, m, 0, y, 0, rad, width, 64);
      for (let j = 0; j < 3; j++)
        rod(b, j === 1 ? gold : ink, [0, -0.23 + 0.1 * j, 0], [0, -0.13 + 0.1 * j, 0], 6 - j * 0.29, 6 - j * 0.29, 48);
      for (let j of [2, 2.2, 4.6, 5.3]) ring(b, j === 2.2 ? t : gold, 0.088, j, 0.028).rotation.x = PI / 2;
      let alt = group(b, 0, 5.4, 0);
      for (let i = 0; i < 32; i++) {
        let a = (i * TAU) / 32;
        box(
          b,
          i % 4 === 0 ? t : gold,
          4.05 * sin(a),
          0.092,
          4.05 * cos(a),
          i % 4 === 0 ? 0.18 : 0.075,
          0.04,
          i % 4 === 0 ? 1 : 0.4,
        ).rotation.y = a;
      }
      if ([0, 3, 5, 6].includes(r.id)) {
        for (let i = 0; i < 12; i++) {
          const a = (i * TAU) / 12 + 0.18,
            x = 4.8 * sin(a),
            z = 4.8 * cos(a),
            k = i % 3 === 0 ? 1.35 : 1;
          const shard = (m, h, end, rad) => rod(b, m, [x, 0.08, z], [x * end, h * k, z * end], rad, 0.025, 6);
          if (r.id === 0) {
            shard(i % 3 ? hue : t, 5 + (i % 4), 1.4, 0.84);
            shard(t, 2.6, 1.55, 0.47);
          }
          if (r.id === 3) {
            const end = [x * 0.62, 6.3 * k, z * 0.62];
            rod(b, ink, [x, 0.05, z], end, 0.52, 0.21, 7);
            rod(b, gold, end, [x * 1.6, 10 * k, z * 1.6], 0.22, 0.035, 6);
            for (let l = 0; l < 4; l++)
              part(b, gems, l === 2 ? t : hue, x * (0.85 + l * 0.19), k * (11 - l * 0.48), z * (0.85 + l * 0.19), 2.5, 1.25, 2.4);
          }
          if (r.id === 5) {
            const petal = group(b, x, 0.1, z);
            petal.rotation.y = a;
            part(petal, gems, i % 3 ? hue : t, 0, 1.65, 1.3, 1.34, 2.8, 0.35).rotation.x = 0.74;
            part(petal, gems, ink, 0, 0.98, 2.32, 1.58, 2.7, 0.34).rotation.x = 1.13;
            batch(petal);
          }
          if (r.id === 6) {
            post(x, z, 2.6 * k, 0.58);
            shard(t, 4, 1.18, 0.46);
            shard(ink, 6, 1.45, 0.74);
          }
          if (r.id !== 6) addCollider(r.bx + x, r.bz + z, 0.54);
        }
        if (r.id === 6)
          for (let j = 0; j < 3; j++) ring(b, j === 1 ? t : gold, 3.1 + j * 0.36, 5 + j * 0.06, 0.116).rotation.x = PI / 2;
      } else if (r.id === 1 || r.id === 2) {
        for (let i = 0; i < 8; i++) {
          let a = ((i + 0.5) * PI) / 4;
          post(5 * sin(a), 5 * cos(a), r.id === 1 ? 2 + (i % 3) : 8, 0.47, hue);
        }
        if (r.id === 2) {
          for (let j = 0; j < 3; j++) ring(b, j === 1 ? ink : gold, 8 + j * 0.32, 5, 0.24).rotation.x = PI / 2;
          for (let i = 0; i < 24; i++) {
            let a = (i * TAU) / 24;
            rod(alt, gold, [2.4 * sin(a), 2.4 * cos(a), 0], [3.45 * sin(a), 3.45 * cos(a), 0], 0.165, 0.004, 5);
          }
        }
        for (let i = 0; i < 3; i++)
          ring(alt, i === 1 ? t : gold, 0, 2.15 + i * 0.16, 0.078).rotation.y = r.id === 1 ? (i * PI) / 3 : 0;
      } else {
        for (let x of [-4, 4]) {
          post(x, 0, 8.1, 0.62, hue);
          if (r.id === 4)
            for (let z of [-1, 1]) {
              rod(b, gold, [x, 0.6, z], [0, 4, z], 0.21, 0.097, 8);
              rod(b, gold, [0, 4, z], [x, 7.5, z], 0.097, 0.21, 8);
            }
          if (r.id === 7)
            for (let s of [-1, 1]) {
              let side = group(b, x * 1.45, 6.7, s * 0.63);
              rod(side, gold, [0, 0, 0], [0, -1, 0], 0.035);
              part(side, gems, t, 0, -1.48, 0, 0.34, 0.62, 0.34);
              batch(side);
            }
        }
        for (let [y, w, h, m] of [
          [6.8, 12, 0.48, hue],
          [8.1, 13, 0.6, ink],
          [8.48, 13.5, 0.15, gold],
          [8.76, 14, 0.36, ink],
        ])
          box(b, m, 0, y, 0, w, h, 1.3);
        if (r.id === 7) for (let s of [-1, 1]) box(b, ink, 7 * s, 9.05, 0, 3, 0.42, 1.5).rotation.z = s * 0.25;
      }
      for (let j = 0; j < 8; j++) {
        let a = (j * TAU) / 8;
        rod(alt, j % 2 ? gold : hue, [0, 1.46, 0], [0.852 * sin(a), 0, 0.852 * cos(a)], 0.043, 0.055, 6);
        rod(alt, j % 2 ? gold : hue, [0.852 * sin(a), 0, 0.852 * cos(a)], [0, -1.46, 0], 0.055, 0.043, 6);
      }
      rod(alt, t, [0, 1.4, 0], [0, 0, 0], 0.002, 0.815, 8);
      rod(alt, t, [0, 0, 0], [0, -1.4, 0], 0.815, 0.002, 8);
      for (let j = 0; j < 2; j++) ring(alt, gold, 0, 1.73 + j * 0.17, 0.053).rotation.set(0.32, (j * PI) / 2, 0.44);
      batch(b);
      batch(alt);
      addLod(b, 216, 19);
      fixtures.push({ r, b, alt });
      for (let [j, [x, z]] of [r.altar, r.cache].entries()) {
        let q = group(field, x, ground(x, z), z);
        rod(q, ink, [0, -0.3, 0], [0, 0.49, 0], 0.83, 0.67, 8);
        rod(q, gold, [0, 0.49, 0], [0, 0.58, 0], 0.7, 0.7, 8);
        if (j) box(q, hue, 0, 0.82, 0, 0.99, 0.47, 0.68);
        else {
          part(q, gems, t, 0, 1.48, 0, 0.33, 0.72, 0.33);
          ring(q, gold, 1.48, 0.92).rotation.y = r.id;
        }
        batch(q);
        addLod(q, 85, 4);
      }
    }
  }
  function draw(p, t) {
    for (let { r, b, alt } of fixtures)
      if (b.visible) {
        alt.rotation.y = t * 0.44;
        alt.position.y = 4.35 + 0.17 * sin(t * 1.63);
        if (b.position.distanceTo(p) < 104)
          tag(b.position, (P.outer12.includes(r.id) ? "✦ " : "◇ ") + r.shrine, "#ffe59e", 9.65, 15);
      }
  }
  return { spawn, nodes, drop, setup, draw, discover, adorn, model };
})();
