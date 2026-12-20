"use strict";
// 町の建物、石畳、城壁と、そこで暮らす人々の描画。設計図は realm.js にある。
const Town = (() => {
  const E = {};
  let people = new Map(),
    protos = new Map();
  // 箱の各面に、実寸に合わせた模様を貼る。k は模様1枚分の長さ（m）。
  function slab(p, m, x, y, z, w, h, d, k = 2.6) {
    let g = new T.BoxGeometry(w, h, d),
      uv = g.attributes.uv,
      size = [
        [d, h],
        [d, h],
        [w, d],
        [w, d],
        [w, h],
        [w, h],
      ];
    for (let i = 0; i < 24; i++) {
      let [a, b] = size[i >> 2];
      uv.setXY(i, (uv.getX(i) * a) / k, (uv.getY(i) * b) / k);
    }
    return mesh(p, g, m, x, y, z);
  }
  // 切妻屋根の三角の壁
  function wedge(p, m, y, w, rise, d) {
    let a = w / 2,
      b = d / 2,
      f = [
        [b, 1],
        [-b, -1],
      ],
      pts = [],
      nor = [],
      uv = [];
    for (let [x, s] of [
      [a, 1],
      [-a, -1],
    ]) {
      let tri = [
        [x, 0, -b * s],
        [x, rise, 0],
        [x, 0, b * s],
      ];
      for (let q of tri) {
        pts.push(...q);
        nor.push(s, 0, 0);
        uv.push(q[2] / 2.6, q[1] / 2.6);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    let o = mesh(p, g, m, 0, y, 0);
    return o;
  }
  function gable(p, s, w, d, y, rise, over = 0.42, rows = 5) {
    let run = d / 2,
      a = Math.atan2(rise, run),
      len = Math.hypot(run, rise) + over / cos(a);
    for (let j of [-1, 1]) {
      let mid = len / 2,
        r = slab(
          p,
          s.roof,
          0,
          y + rise - mid * sin(a) + 0.09,
          j * mid * cos(a),
          w + over * 2,
          0.15,
          len,
          2.2,
        );
      r.rotation.x = j * a;
      for (let i = 1; i <= rows; i++) {
        let q = (len * i) / rows,
          lip = box(
            p,
            i === rows ? s.beam : s.roofDark,
            0,
            y + rise - q * sin(a) + 0.15,
            j * q * cos(a),
            w + over * 2 + 0.05,
            0.07,
            0.1,
          );
        lip.rotation.x = j * a;
      }
      for (let e of [-1, 1]) {
        let edge = box(
          p,
          s.beam,
          e * (w / 2 + over),
          y + rise - mid * sin(a) + 0.07,
          j * mid * cos(a),
          0.12,
          0.24,
          len + 0.05,
        );
        edge.rotation.x = j * a;
      }
    }
    box(p, s.beam, 0, y + rise + 0.18, 0, w + over * 2 + 0.16, 0.18, 0.22);
    wedge(p, s.wall, y, w - 0.06, rise, d);
    if (s.snow)
      for (let j of [-1, 1]) {
        let cap = slab(
          p,
          s.snow,
          0,
          y + rise - len * 0.36 * sin(a) + 0.2,
          j * len * 0.36 * cos(a),
          w + over * 1.6,
          0.13,
          len * 0.68,
          3,
        );
        cap.rotation.x = j * a;
      }
  }
  // 反りのある寄棟。月の里の塔屋根にも使う。
  function pagoda(p, s, w, d, y, rise, over = 0.8) {
    const rows = 7,
      pts = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= rows; i++) {
      let t = i / rows,
        k = 1 - t,
        up = rise * (1 - Math.pow(k, 1.7)),
        a = (w / 2 + over) * k + 0.12 * t * w,
        b = (d / 2 + over) * k + 0.02;
      for (let q = 0; q <= 16; q++) {
        let e = Math.floor(q / 4) % 4,
          f = (q % 4) / 4,
          c = [
            [-a, b],
            [a, b],
            [a, -b],
            [-a, -b],
            [-a, b],
          ],
          u = c[e],
          v = c[e + 1],
          corner = Math.pow(Math.abs(f - 0.5) * 2, 3);
        pts.push(
          lerp(u[0], v[0], f),
          up + 0.34 * corner * k * k,
          lerp(u[1], v[1], f),
        );
        uv.push(q / 2.4, t * 2);
        if (i && q) {
          let h = i * 17 + q;
          idx.push(h - 18, h - 17, h, h - 18, h, h - 1);
        }
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(p, g, s.roof, 0, y, 0);
    box(p, s.trim, 0, y + rise, 0, w * 0.3, 0.16, 0.2);
    for (let j of [-1, 1])
      rod(
        p,
        s.trim,
        [j * w * 0.15, y + rise, 0],
        [j * w * 0.22, y + rise + 0.4, 0],
        0.09,
        0.02,
      );
  }
  function pane(p, s, x, y, z, w, h, side = 1, shut = true) {
    box(p, dark, x, y, z, w + 0.2, h + 0.2, 0.1);
    box(p, s.glow || windows, x, y, z + 0.045 * side, w, h, 0.06);
    for (let i of [-0.5, 0, 0.5])
      box(p, s.beam, x + i * w, y, z + 0.09 * side, 0.06, h, 0.05);
    for (let i of [-0.5, 0, 0.5])
      box(p, s.beam, x, y + i * h, z + 0.09 * side, w + 0.08, 0.06, 0.05);
    box(p, s.trim, x, y - h / 2 - 0.12, z + 0.13 * side, w + 0.36, 0.09, 0.22);
    if (shut)
      for (let d of [-1, 1])
        box(
          p,
          s.door,
          x + d * (w / 2 + 0.24),
          y,
          z + 0.07 * side,
          0.32,
          h + 0.1,
          0.07,
        );
  }
  function doorway(p, s, x, z, w = 1.15, h = 2.1) {
    box(p, s.trim, x, h / 2 + 0.06, z, w + 0.34, h + 0.2, 0.16);
    box(p, s.door, x, h / 2, z + 0.06, w, h, 0.16);
    for (let i = -1; i < 2; i++)
      box(p, s.beam, x + i * w * 0.3, h / 2, z + 0.15, 0.035, h - 0.1, 0.03);
    for (let y of [0.5, h - 0.45])
      box(p, metal, x, y, z + 0.16, w - 0.06, 0.07, 0.03);
    oval(p, gold, x + w * 0.34, h * 0.48, z + 0.19, 0.05, 0.05, 0.05);
    slab(p, s.stone, x, 0.08, z + 0.52, w + 0.7, 0.16, 0.9, 1.6);
  }
  // 店の看板の絵
  function emblem(p, kind) {
    const pick = {
      smith() {
        rod(p, steel, [-0.22, -0.2, 0], [0.24, 0.22, 0], 0.045, 0.01, 4);
        rod(p, gold, [-0.2, -0.04, 0], [-0.05, -0.2, 0], 0.025);
      },
      armor() {
        oval(p, steel, 0, 0, 0, 0.19, 0.22, 0.05);
        rod(p, gold, [0, -0.2, 0.05], [0, 0.2, 0.05], 0.02);
        rod(p, gold, [-0.17, 0.05, 0.05], [0.17, 0.05, 0.05], 0.02);
      },
      tome() {
        box(p, E.red, 0, 0, 0, 0.42, 0.3, 0.05);
        box(p, rawhide, 0, 0, 0.03, 0.36, 0.24, 0.03);
        box(p, gold, 0, 0, 0.05, 0.03, 0.3, 0.03);
      },
      inn() {
        Sculpt.halo(p, gold, 0, 0, 0, 0.16, 0.045, 18);
        oval(p, dark, 0.09, 0.06, 0.02, 0.12, 0.12, 0.05);
      },
      tavern() {
        rod(p, wood, [-0.03, -0.17, 0], [-0.03, 0.14, 0], 0.13, 0.13, 12);
        oval(p, rawhide, -0.03, 0.17, 0, 0.14, 0.07, 0.1);
        Sculpt.halo(p, gold, 0.13, -0.02, 0, 0.08, 0.022, 14);
      },
      kitchen() {
        oval(p, rawhide, 0, 0, 0, 0.23, 0.12, 0.08);
        for (let i of [-1, 0, 1])
          rod(p, leather, [i * 0.09 - 0.04, -0.05, 0.07], [i * 0.09 + 0.04, 0.08, 0.07], 0.014);
      },
      jewel() {
        part(p, gems, lightGlass, 0, 0, 0, 0.16, 0.2, 0.08);
        Sculpt.halo(p, gold, 0, 0, 0, 0.23, 0.02, 20);
      },
      tailor() {
        rod(p, E.red, [0, -0.13, 0], [0, 0.13, 0], 0.11, 0.11, 12);
        for (let y of [-0.17, 0.17]) rod(p, wood, [0, y - 0.03, 0], [0, y + 0.03, 0], 0.15, 0.15, 12);
        rod(p, steel, [0.16, -0.24, 0.05], [0.24, 0.24, 0.05], 0.012);
      },
      trade() {
        rod(p, gold, [0, -0.22, 0], [0, 0.2, 0], 0.02);
        rod(p, gold, [-0.22, 0.14, 0], [0.22, 0.14, 0], 0.018);
        for (let d of [-1, 1]) oval(p, gold, d * 0.2, -0.04, 0, 0.1, 0.035, 0.06);
      },
      guild() {
        for (let i = 0; i < 5; i++) {
          let a = (i * TAU) / 5 + HALF;
          Sculpt.drop(p, gold, cos(a) * 0.12, sin(a) * 0.12, 0, 0.06, 0.15, 0.04).rotation.z = a - HALF;
        }
      },
      raid() {
        oval(p, E.blue, 0, 0.02, 0, 0.18, 0.23, 0.05);
        rod(p, steel, [0, -0.22, 0.05], [0, 0.24, 0.05], 0.03, 0.006, 4);
      },
      auction() {
        for (let i = 0; i < 3; i++)
          rod(p, gold, [(i - 1) * 0.2, i === 1 ? 0.08 : -0.08, -0.02], [(i - 1) * 0.2, i === 1 ? 0.08 : -0.08, 0.04], 0.14, 0.14, 14);
      },
      job() {
        Sculpt.halo(p, gold, 0, 0, 0, 0.2, 0.024, 22);
        part(p, gems, lightGlass, 0, 0, 0, 0.1, 0.16, 0.05);
      },
      potion() {
        oval(p, lightGlass, 0, -0.06, 0, 0.17, 0.17, 0.06);
        rod(p, rawhide, [0, 0.06, 0], [0, 0.22, 0], 0.05);
        rod(p, gold, [0, 0.13, 0], [0, 0.17, 0], 0.085);
        rod(p, gold, [-0.09, -0.06, 0.065], [0.09, -0.06, 0.065], 0.022);
        rod(p, gold, [0, -0.15, 0.065], [0, 0.03, 0.065], 0.022);
      },
      shop() {
        oval(p, lightGlass, 0, -0.06, 0, 0.15, 0.15, 0.06);
        rod(p, rawhide, [0, 0.06, 0], [0, 0.22, 0], 0.05);
      },
    };
    pick.smith2 = pick.smith;
    pick.cathedral2 = pick.job;
    pick[kind]?.();
  }
  function sign(p, s, kind, x, y, z) {
    rod(p, s.beam, [x, y + 0.42, z - 0.5], [x, y + 0.42, z + 0.62], 0.04);
    for (let d of [-1, 1])
      rod(p, metal, [x, y + 0.42, z + 0.12 + d * 0.36], [x, y + 0.3, z + 0.12 + d * 0.36], 0.012);
    // 通りの両側から読めるよう、看板は通りに向けて垂直に下げる
    for (let d of [-1, 1]) {
      let g = group(p, x + d * 0.05, y, z + 0.12);
      g.rotation.y = d * HALF;
      box(g, s.door, 0, 0, -0.03, 0.96, 0.62, 0.05);
      for (let e of [-1, 1]) {
        box(g, gold, 0, e * 0.31, 0, 0.99, 0.035, 0.05);
        box(g, gold, e * 0.48, 0, 0, 0.035, 0.63, 0.05);
      }
      let f = group(g, 0, 0, 0.04);
      emblem(f, kind);
      lift(p, g);
    }
  }
  function awning(p, x, y, z, w, colors) {
    let n = Math.max(4, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) {
      let o = box(p, colors[i % 2], x + ((i + 0.5) / n - 0.5) * w, y, z + 0.52, w / n, 0.05, 1.16);
      o.rotation.x = 0.36;
      box(p, colors[i % 2], x + ((i + 0.5) / n - 0.5) * w, y - 0.3, z + 1.06, w / n, 0.2, 0.035);
    }
    for (let d of [-1, 1])
      rod(p, wood, [x + d * w * 0.48, 0, z + 1.04], [x + d * w * 0.48, y - 0.2, z + 1.04], 0.045);
  }
  function barrel(p, x, z, y = 0) {
    rod(p, wood, [x, y, z], [x, y + 0.42, z], 0.25, 0.31, 12);
    rod(p, wood, [x, y + 0.42, z], [x, y + 0.84, z], 0.31, 0.25, 12);
    for (let h of [0.1, 0.4, 0.7]) rod(p, metal, [x, y + h, z], [x, y + h + 0.06, z], 0.315, 0.315, 12);
  }
  function crate(p, x, z, k = 0.6, ry = 0, y = 0) {
    let o = box(p, wood, x, y + k / 2, z, k, k, k);
    o.rotation.y = ry;
    for (let e of [-0.42, 0.42]) {
      let b = box(p, bark, x, y + k * (0.5 + e), z, k * 1.05, k * 0.1, k * 1.05);
      b.rotation.y = ry;
    }
  }
  function lamp(p, x, z, h = 2.9, s = null) {
    rod(p, metal, [x, 0, z], [x, 0.36, z], 0.17, 0.08, 8);
    rod(p, metal, [x, 0.3, z], [x, h, z], 0.05, 0.04, 8);
    box(p, s?.glow || windows, x, h + 0.22, z, 0.2, 0.32, 0.2);
    for (let d of [0.04, 0.42]) box(p, metal, x, h + d, z, 0.3, 0.05, 0.3);
    rod(p, metal, [x, h + 0.44, z], [x, h + 0.68, z], 0.2, 0.02, 4);
  }
  function flowers(p, x, z, w, d, r) {
    box(p, E.brick, x, 0.13, z, w, 0.26, d);
    for (let i = 0; i < w * d * 16; i++) {
      let a = x + (r() - 0.5) * (w - 0.2),
        b = z + (r() - 0.5) * (d - 0.2),
        h = 0.2 + r() * 0.26;
      rod(p, E.leaf, [a, 0.2, b], [a + (r() - 0.5) * 0.08, 0.24 + h, b], 0.03, 0.01, 4);
      Sculpt.drop(p, E.petals[Math.floor(r() * 4)], a, 0.26 + h, b, 0.06, 0.05, 0.06);
    }
  }
  function stall(p, x, z, ry, colors, goods, r) {
    let g = group(p, x, 0, z);
    g.rotation.y = ry;
    slab(g, wood, 0, 0.82, 0, 2.3, 0.09, 1, 1.4);
    for (let a of [-1, 1])
      for (let b of [-1, 1]) rod(g, bark, [a * 1.06, 0, b * 0.42], [a * 1.06, b < 0 ? 2.5 : 2.1, b * 0.42], 0.045);
    for (let i = 0; i < 6; i++) {
      let o = box(g, colors[i % 2], ((i + 0.5) / 6 - 0.5) * 2.6, 2.34, 0.02, 2.6 / 6, 0.05, 1.5);
      o.rotation.x = 0.28;
    }
    for (let i = 0; i < 16; i++) {
      let a = -0.95 + (i % 8) * 0.27,
        b = i < 8 ? -0.2 : 0.2;
      if (goods === "fruit") oval(g, E.petals[(i >> 1) % 4], a, 0.94, b, 0.1, 0.09, 0.1);
      else if (goods === "pots") rod(g, i % 3 ? E.brick : E.blue, [a, 0.86, b], [a, 1.06 + r() * 0.12, b], 0.09, 0.05, 8);
      else Sculpt.drop(g, i % 2 ? lightGlass : gold, a, 0.98, b, 0.06, 0.1, 0.06);
    }
    box(g, colors[0], 0, 0.55, 0.5, 2.3, 0.5, 0.04);
    lift(p, g);
  }
  function banner(p, x, z, h, m, ry = 0) {
    let g = group(p, x, 0, z);
    g.rotation.y = ry;
    rod(g, wood, [0, 0, 0], [0, h, 0], 0.07, 0.05);
    rod(g, gold, [-0.05, h - 0.2, 0], [0.95, h - 0.2, 0], 0.03);
    oval(g, gold, 0, h + 0.08, 0, 0.1, 0.12, 0.1);
    box(g, m, 0.48, h - 1.18, 0, 0.82, 1.9, 0.035);
    for (let e of [-1, 1]) box(g, gold, 0.48 + e * 0.4, h - 1.18, 0, 0.04, 1.9, 0.05);
    Sculpt.drop(g, gold, 0.48, h - 1.1, 0, 0.2, 0.36, 0.05);
    lift(p, g);
  }
  function well(p, x, z, s) {
    for (let i = 0; i < 12; i++) {
      let a = (i * TAU) / 12;
      let o = slab(p, s.stone, x + cos(a) * 0.92, 0.42, z + sin(a) * 0.92, 0.28, 0.84, 0.5, 1.2);
      o.rotation.y = -a;
    }
    rod(p, E.water, [x, 0.5, z], [x, 0.56, z], 0.84, 0.84, 16);
    for (let d of [-1, 1]) rod(p, s.beam, [x + d * 0.96, 0, z], [x + d * 0.96, 2.2, z], 0.07);
    rod(p, s.beam, [x - 0.96, 1.9, z], [x + 0.96, 1.9, z], 0.06);
    rod(p, s.roof, [x, 2.15, z], [x, 2.95, z], 1.35, 0.06, 4);
    rod(p, rawhide, [x, 1.9, z], [x, 1.1, z], 0.014);
    rod(p, wood, [x, 0.84, z], [x, 1.12, z], 0.12, 0.15, 10);
    return 1.2;
  }
  // 屋根と壁の組み合わせで、地域ごとに違う家を建てる。
  function cottage(p, s, b) {
    let { w, d, kind } = b,
      floors = b.floors || 1,
      base = s.lift || 0,
      hw = 2.75,
      y = base;
    const shop = kind !== "home";
    if (base) {
      for (let a of [-1, 0, 1])
        for (let e of [-1, 1])
          rod(p, s.beam, [a * w * 0.45, -1, e * d * 0.42], [a * w * 0.45, base, e * d * 0.42], 0.13);
      slab(p, s.beam, 0, base - 0.06, 0.5, w + 0.5, 0.14, d + 1.3, 1.2);
      for (let i = 0; i < 4; i++) box(p, s.beam, 0, base - 0.14 - i * 0.2, d / 2 + 1.3 + i * 0.28, 1.5, 0.08, 0.34);
    } else slab(p, s.stone, 0, 0.12, 0, w + 0.24, 0.72, d + 0.24, 2.2);
    let house = group(p, 0, y, 0);
    for (let f = 0; f < floors; f++) {
      let grow = s.jetty && f ? 0.28 : 0,
        ww = w + grow,
        dd = d + grow,
        yy = f * hw + 0.3;
      slab(house, f && s.upper ? s.upper : s.wall, 0, yy + hw / 2, 0, ww, hw, dd, s.wallK || 2.8);
      if (s.timber) {
        for (let a = 0; a <= 4; a++)
          for (let e of [-1, 1])
            box(house, s.beam, (a / 4 - 0.5) * ww, yy + hw / 2, e * (dd / 2 + 0.02), 0.15, hw, 0.12);
        for (let e of [-1, 1]) {
          for (let q of [0.06, hw - 0.06]) box(house, s.beam, 0, yy + q, e * (dd / 2 + 0.03), ww + 0.16, 0.16, 0.13);
          if (f)
            for (let a of [-1, 1]) {
              let o = box(house, s.beam, a * ww * 0.375, yy + hw * 0.5, e * (dd / 2 + 0.025), 0.12, hw * 1.02, 0.1);
              o.rotation.z = a * 0.46;
            }
          for (let q = 0; q < 3; q++)
            box(house, s.beam, e * (ww / 2 + 0.02), yy + hw / 2, (q / 2 - 0.5) * dd, 0.12, hw, 0.15);
        }
      } else {
        for (let a of [-1, 1])
          for (let e of [-1, 1])
            slab(house, s.trim, a * ww * 0.5, yy + hw / 2, e * dd * 0.5, 0.34, hw, 0.34, 1.6);
        box(house, s.trim, 0, yy + hw - 0.06, 0, ww + 0.2, 0.16, dd + 0.2);
      }
      for (let a of [-1, 1]) {
        if (f === 0) {
          pane(house, s, a * w * 0.32, yy + 1.42, dd / 2 + 0.05, 0.86, 1.02, 1, !shop);
        } else pane(house, s, a * ww * 0.27, yy + 1.42, dd / 2 + 0.05, 0.8, 1.1);
        pane(house, s, a * ww * 0.25, yy + 1.42, -dd / 2 - 0.05, 0.74, 0.96, -1, false);
      }
      if (f) pane(house, s, 0, yy + 1.42, dd / 2 + 0.05, 0.66, 1.1, 1, false);
    }
    let front = group(house, 0, 0.06, 0);
    doorway(front, s, 0, d / 2 + 0.04);
    lift(house, front);
    let top = floors * hw + 0.3,
      grow = s.jetty && floors > 1 ? 0.28 : 0,
      ww = w + grow,
      dd = d + grow;
    if (s.form === "flat") {
      slab(house, s.trim, 0, top + 0.1, 0, ww + 0.36, 0.22, dd + 0.36, 2);
      for (let e of [-1, 1]) {
        slab(house, s.wall, 0, top + 0.46, e * (dd / 2 + 0.02), ww + 0.2, 0.6, 0.26, 2);
        slab(house, s.wall, e * (ww / 2 + 0.02), top + 0.46, 0, 0.26, 0.6, dd + 0.2, 2);
        for (let i = -2; i <= 2; i++) box(house, s.trim, i * ww * 0.22, top + 0.83, e * (dd / 2 + 0.02), 0.42, 0.18, 0.32);
      }
      if (shop || (b.x * 7) % 2 > 1) {
        rod(house, s.trim, [0, top + 0.2, 0], [0, top + 0.95, 0], 1.45, 1.4, 18);
        part(house, ball, s.roof, 0, top + 0.95, 0, 1.45, 1.3, 1.45);
        rod(house, gold, [0, top + 2.15, 0], [0, top + 2.9, 0], 0.06, 0.02);
        oval(house, gold, 0, top + 2.4, 0, 0.13, 0.13, 0.13);
      }
      for (let e of [-1, 1])
        for (let i = 0; i < 4; i++)
          rod(house, s.beam, [(i / 3 - 0.5) * ww * 0.8, top - 0.16, e * dd * 0.46], [(i / 3 - 0.5) * ww * 0.8, top - 0.16, e * (dd * 0.5 + 0.34)], 0.07);
    } else if (s.form === "dome") {
      slab(house, s.trim, 0, top + 0.12, 0, ww + 0.5, 0.26, dd + 0.5, 2);
      let r = Math.min(ww, dd) * 0.44;
      rod(house, s.wall, [0, top + 0.2, 0], [0, top + 0.9, 0], r, r * 0.97, 22);
      part(house, ball, s.roof, 0, top + 0.9, 0, r, r * 0.92, r);
      rod(house, gold, [0, top + 0.82 + r * 0.9, 0], [0, top + 1.9 + r * 0.9, 0], 0.07, 0.015);
      for (let a of [-1, 1])
        for (let e of [-1, 1]) {
          rod(house, s.trim, [a * ww * 0.46, top + 0.2, e * dd * 0.44], [a * ww * 0.46, top + 1.1, e * dd * 0.44], 0.2, 0.15, 8);
          oval(house, gold, a * ww * 0.46, top + 1.2, e * dd * 0.44, 0.15, 0.19, 0.15);
        }
      for (let a of [-1, 1]) {
        rod(house, s.trim, [a * w * 0.16, 0.1, d / 2 + 0.9], [a * w * 0.16, 2.7, d / 2 + 0.9], 0.15, 0.12, 12);
        box(house, s.trim, a * w * 0.16, 2.72, d / 2 + 0.9, 0.4, 0.14, 0.4);
      }
      box(house, s.trim, 0, 2.86, d / 2 + 0.6, w * 0.45, 0.2, 1.2);
    } else if (s.form === "tent") {
      rod(house, s.roof, [0, top - 0.1, 0], [0, top + 2.7, 0], Math.hypot(ww, dd) * 0.52, 0.16, 10);
      rod(house, gold, [0, top + 2.6, 0], [0, top + 3.3, 0], 0.05, 0.02);
      part(house, gems, s.glow || lightGlass, 0, top + 3.45, 0, 0.16, 0.28, 0.16);
      for (let i = 0; i < 10; i++) {
        let a = (i * TAU) / 10,
          r = Math.hypot(ww, dd) * 0.52;
        rod(house, s.beam, [cos(a) * r, top - 0.06, sin(a) * r], [0, top + 2.72, 0], 0.045, 0.03, 4);
      }
    } else if (s.form === "pagoda") {
      pagoda(house, s, ww, dd, top, 1.9);
      for (let a of [-1, 1]) {
        rod(house, E.red, [a * w * 0.42, 2.5, d / 2 + 0.55], [a * w * 0.42, 2.02, d / 2 + 0.55], 0.2, 0.2, 12);
        box(house, windows, a * w * 0.42, 2.26, d / 2 + 0.55, 0.3, 0.3, 0.3);
      }
    } else gable(house, s, ww, dd, top, s.rise * (dd / 4.6) || 2.2);
    if (s.chimney !== false && s.form !== "dome" && s.form !== "tent") {
      slab(house, s.stone, -ww * 0.3, top + 1.25, -dd * 0.2, 0.62, 2.7, 0.66, 1.2);
      box(house, s.trim, -ww * 0.3, top + 2.6, -dd * 0.2, 0.78, 0.14, 0.82);
      if (s.ember) box(house, windows, -ww * 0.3, top + 2.68, -dd * 0.2, 0.4, 0.1, 0.42);
    }
    if (shop) {
      awning(house, 0, 2.52, d / 2 + 0.04, w * 0.94, s.cloth);
      sign(house, s, kind, w * 0.5 + 0.02, 3.02, d / 2 + 0.16);
      barrel(house, -w * 0.5 - 0.1, d / 2 + 0.36, -base);
      crate(house, w * 0.5 - 0.1, d / 2 + 0.5, 0.56, 0.3, -base);
    } else {
      crate(house, w * 0.42, d / 2 + 0.4, 0.46, 0.2, -base);
      for (let i = 0; i < 5; i++)
        rod(house, bark, [-w * 0.44 + (i % 3) * 0.2, 0.12 - base + (i > 2 ? 0.2 : 0), d / 2 + 0.2], [-w * 0.44 + (i % 3) * 0.2, 0.12 - base + (i > 2 ? 0.2 : 0), d / 2 + 0.9], 0.1);
    }
    lift(p, house);
  }
  function battlement(p, m, w, d, y, step = 1.1) {
    for (let e of [-1, 1]) {
      for (let i = 0, n = Math.round(w / step); i <= n; i++) box(p, m, (i / n - 0.5) * w, y, (e * d) / 2, 0.6, 0.62, 0.36);
      for (let i = 1, n = Math.round(d / step); i < n; i++) box(p, m, (e * w) / 2, y, (i / n - 0.5) * d, 0.36, 0.62, 0.6);
    }
  }
  function turret(p, s, x, z, r, h, cone, y = -0.6) {
    rod(p, s.stone, [x, y, z], [x, h, z], r * 1.08, r, 14);
    for (let k of [0.34, 0.72]) rod(p, s.trim, [x, h * k, z], [x, h * k + 0.24, z], r * 1.1, r * 1.1, 14);
    rod(p, s.trim, [x, h - 0.1, z], [x, h + 0.5, z], r * 1.06, r * 1.26, 14);
    rod(p, s.roof, [x, h + 0.5, z], [x, h + 0.5 + cone, z], r * 1.3, 0.05, 14);
    rod(p, gold, [x, h + cone + 0.3, z], [x, h + cone + 1.5, z], 0.07, 0.02);
    for (let i = 0; i < 5; i++) {
      let a = (i * TAU) / 5 + 0.4,
        o = box(p, windows, x + sin(a) * r * 1.0, h * 0.86, z + cos(a) * r * 1.0, r * 0.26, 0.9, 0.12);
      o.rotation.y = a;
    }
  }
  function castle(p, s, b) {
    slab(p, s.stone, 0, 0.5, 0, 18, 1.8, 11, 3);
    slab(p, s.stone, 0, 6, -0.4, 15, 10.4, 8.6, 3.2);
    battlement(p, s.trim, 15, 8.6, 11.5);
    box(p, s.trim, 0, 11.1, -0.4, 15.4, 0.3, 9);
    box(p, s.trim, 0, 4.6, 4.0, 15.1, 0.24, 0.3);
    slab(p, s.stone, 0, 12, -1.4, 8, 14, 6.4, 3.2);
    gable(p, { ...s, wall: s.stone }, 8, 6.6, 19, 4.6, 0.4, 7);
    for (let d of [-1, 1]) {
      turret(p, s, d * 8.1, 4.2, 1.5, 11.5, 4.8);
      turret(p, s, d * 8.1, -4.6, 1.7, 17, 6);
      turret(p, s, d * 3.9, 1.5, 1.15, 20.5, 5);
      for (let i = 0; i < 2; i++) {
        pane(p, s, d * (2.9 + i * 2.1), 8, 4.0, 0.9, 2.5, 1, false);
        pane(p, s, d * (2.9 + i * 2.1), 3, 4.0, 0.8, 1.5, 1, false);
      }
      let cloth2 = box(p, E.red, d * 1.9, 7.6, 4.14, 0.95, 4.6, 0.06);
      box(p, gold, d * 1.9, 5.3, 4.17, 0.95, 0.12, 0.08);
      Sculpt.drop(p, gold, d * 1.9, 7.9, 4.2, 0.28, 0.6, 0.06);
    }
    turret(p, s, 0, -3.4, 2.1, 27, 8);
    // 正門と階段
    box(p, s.trim, 0, 2.7, 4.2, 3.3, 4.1, 0.5);
    rod(p, s.trim, [0, 4.5, 3.95], [0, 4.5, 4.46], 1.65, 1.65, 20);
    box(p, s.door, 0, 2.5, 4.44, 2.4, 3.7, 0.12);
    rod(p, s.door, [0, 4.3, 4.4], [0, 4.3, 4.52], 1.2, 1.2, 20);
    for (let i = -2; i <= 2; i++) box(p, gold, i * 0.5, 2.9, 4.53, 0.05, 4, 0.04);
    for (let i = 0; i < 5; i++) slab(p, s.stone, 0, 1.2 - i * 0.26, 5.2 + i * 0.42, 5.4 + i * 0.3, 0.3, 0.6, 2);
    // バラ窓
    Sculpt.halo(p, gold, 0, 14.6, 1.86, 1.3, 0.12, 30);
    part(p, ball, lightGlass, 0, 14.6, 1.78, 1.2, 1.2, 0.1);
    for (let i = 0; i < 6; i++) {
      let a = (i * PI) / 6;
      box(p, gold, 0, 14.6, 1.9, 0.07, 2.4, 0.07).rotation.z = a;
    }
  }
  function cathedral(p, s, b) {
    let { w, d } = b;
    slab(p, s.stone, 0, 0.3, 0, w + 0.8, 1, d + 0.8, 2.6);
    slab(p, s.upper || s.wall, 0, 4.4, -0.4, w * 0.72, 8, d * 0.94, 3);
    gable2(p, s, w * 0.74, d * 0.94, 8.3, 4.2);
    for (let e of [-1, 1]) {
      slab(p, s.upper || s.wall, e * w * 0.42, 2.5, -0.4, w * 0.18, 4.4, d * 0.9, 3);
      let r = slab(p, s.roof, e * w * 0.43, 4.9, -0.4, w * 0.26, 0.16, d * 0.92, 2);
      r.rotation.z = -e * 0.5;
      for (let i = 0; i < 4; i++) {
        let z = (i / 3 - 0.5) * d * 0.72 - 0.4;
        let q = box(p, i % 2 ? lightGlass : windows, e * (w * 0.51 + 0.02), 2.6, z, 0.08, 2.2, 0.8);
        box(p, s.trim, e * (w * 0.51 + 0.05), 2.6, z, 0.06, 2.2, 0.08);
        slab(p, s.trim, e * (w * 0.53), 2.4, z + d * 0.12, 0.5, 4.8, 0.4, 1.6);
        Sculpt.drop(p, gold, e * (w * 0.53), 5, z + d * 0.12, 0.12, 0.4, 0.12);
      }
      turret(p, s, e * w * 0.39, d * 0.42, 1.05, 11, 5.4);
    }
    let z = d * 0.47 - 0.35;
    box(p, s.trim, 0, 2.5, z, 2.9, 4.2, 0.4);
    Sculpt.drop(p, s.trim, 0, 4.6, z, 1.45, 1.5, 0.22);
    doorway(p, s, 0, z + 0.2, 1.9, 3.2);
    part(p, ball, lightGlass, 0, 7.4, z, 1.15, 1.15, 0.1);
    Sculpt.halo(p, gold, 0, 7.4, z + 0.06, 1.2, 0.11, 30);
    for (let i = 0; i < 8; i++) {
      let a = (i * PI) / 4;
      Sculpt.drop(p, gold, cos(a) * 0.6, 7.4 + sin(a) * 0.6, z + 0.1, 0.12, 0.34, 0.05).rotation.z = a - HALF;
    }
    rod(p, gold, [0, 12.5, z - 0.3], [0, 14.2, z - 0.3], 0.08, 0.04);
    Sculpt.halo(p, gold, 0, 14.6, z - 0.3, 0.42, 0.06, 20);
  }
  // 妻側を正面にした屋根
  function gable2(p, s, w, d, y, rise) {
    let g = group(p);
    g.rotation.y = HALF;
    gable(g, { ...s, wall: s.upper || s.wall }, d, w, y, rise, 0.4, 6);
    lift(p, g);
  }
  function fountain(p, x, z, s) {
    for (let [r, h, y] of [
      [3.1, 0.5, 0],
      [2.7, 0.32, 0.42],
    ])
      rod(p, s.stone, [x, y, z], [x, y + h, z], r, r * 0.97, 26);
    rod(p, E.water, [x, 0.7, z], [x, 0.76, z], 2.45, 2.45, 26);
    rod(p, s.trim, [x, 0.5, z], [x, 2.2, z], 0.5, 0.3, 12);
    rod(p, s.stone, [x, 2.1, z], [x, 2.4, z], 0.4, 1.25, 20);
    rod(p, E.water, [x, 2.38, z], [x, 2.43, z], 1.1, 1.1, 20);
    rod(p, gold, [x, 2.4, z], [x, 3.2, z], 0.12, 0.07);
    part(p, gems, lightGlass, x, 3.75, z, 0.34, 0.66, 0.34);
    for (let i = 0; i < 8; i++) {
      let a = (i * TAU) / 8;
      Sculpt.sweep(p, E.spray, [
        [x + cos(a) * 1.1, 2.4, z + sin(a) * 1.1, 0.05],
        [x + cos(a) * 1.5, 2.34, z + sin(a) * 1.5, 0.06],
        [x + cos(a) * 1.8, 1.7, z + sin(a) * 1.8, 0.06],
        [x + cos(a) * 1.96, 0.78, z + sin(a) * 1.96, 0.04],
      ], 5);
    }
  }
  function rampart(t, s, sectors) {
    const R = t.r,
      gap = 5.2 / R,
      side = Math.asin(-3 / R),
      north = -HALF,
      arcs = [
        [north + gap, side - gap],
        [side + gap, PI - side - gap],
        [PI - side + gap, TAU - HALF - gap],
      ];
    const spot = (a) => ({ x: cos(a) * R, z: sin(a) * R });
    for (let [a0, a1] of arcs) {
      let n = Math.round(((a1 - a0) * R) / 6.4);
      for (let i = 0; i < n; i++) {
        let a = a0 + ((a1 - a0) * (i + 0.5)) / n,
          q = spot(a),
          len = ((a1 - a0) * R) / n + 0.2,
          p = sectors(q.x, q.z),
          g = group(p, q.x, 0, q.z);
        g.rotation.y = -a - HALF;
        slab(g, s.stone, 0, 2.6, 0, len, 7, 1.5, 3.2);
        box(g, s.trim, 0, 6.1, 0, len, 0.26, 1.8);
        for (let e of [-1, 1])
          for (let k = 0; k < 4; k++)
            if (e < 0 || k % 3 === 0) box(g, s.stone, ((k + 0.5) / 4 - 0.5) * len, 6.54, e * 0.62, len * 0.14, 0.7, 0.34);
        lift(p, g);
        if (i % 3 === 0) {
          let b = spot(a0 + ((a1 - a0) * i) / n);
          turret(sectors(b.x, b.z), s, b.x, b.z, 1.75, 8.4, 4.2);
          addCollider(t.cx + b.x, t.cz + b.z, 2.1);
        }
      }
      for (let a = a0; a <= a1; a += 1.2 / R) {
        let q = spot(a);
        addCollider(t.cx + q.x, t.cz + q.z, 1.5);
      }
    }
    for (let [a, main] of [
      [north, 1],
      [side, 0],
      [PI - side, 0],
    ]) {
      let q = spot(a),
        p = sectors(q.x, q.z),
        g = group(p, q.x, 0, q.z);
      g.rotation.y = -a - HALF;
      for (let d of [-1, 1]) {
        turret(g, s, d * 4.5, 0, 1.9, main ? 11 : 9, 5);
        box(g, E.blue, d * 4.5, 6, 2, 1, 3.4, 0.06);
        Sculpt.drop(g, gold, d * 4.5, 6.4, 2.05, 0.26, 0.5, 0.05);
        let e = { x: q.x - d * 4.5 * sin(a), z: q.z + d * 4.5 * cos(a) };
        addCollider(t.cx + e.x, t.cz + e.z, 2.25);
      }
      slab(g, s.stone, 0, 6.9, 0, 7.2, 2.6, 2, 3);
      box(g, s.trim, 0, 5.5, 0, 7.2, 0.3, 2.3);
      battlement(g, s.stone, 7, 2, 8.5);
      for (let i = -4; i <= 4; i++) rod(g, metal, [i * 0.6, 4.3, 0.4], [i * 0.6, 5.5, 0.4], 0.05);
      for (let i = -4; i <= 4; i++) rod(g, metal, [i * 0.6, 4.32, 0.4], [i * 0.6, 4, 0.4], 0.07, 0.005, 4);
      lift(p, g);
    }
  }
  const styles = {};
  function prepareStyles() {
    const tinted2 = (c, t, o) => mat(c, t, o);
    let repeat = (t) => t;
    const pave = tex.wall.clone();
    pave.needsUpdate = true;
    Object.assign(E, {
      red: mat(0x9c2436),
      blue: mat(0x27508a),
      cream: mat(0xf0e2c0),
      green: mat(0x3f7a4c),
      violet: mat(0x5c4596),
      orange: mat(0xc56a2a),
      teal: mat(0x1f7a80),
      brick: mat(0xa8624a, tex.wall),
      leaf: mat(0x4d8a3a),
      water: mat(0x4fc4e0, null, { roughness: 0.16, metalness: 0.05, emissive: 0x0e5a78, emissiveIntensity: 0.5 }),
      spray: mat(0xd6f7ff, null, { transparent: true, opacity: 0.6, emissive: 0x6fb7cc, emissiveIntensity: 0.4 }),
      petals: [0xff6f7d, 0xffd35c, 0xf4f1ff, 0xb483ff].map((c) => mat(c)),
      pave: mat(0xc9c3b6, pave),
      paveWarm: mat(0xd8c19a, pave),
      paveDark: mat(0x85808c, pave),
      paveCool: mat(0xbfd0dc, pave),
      ring: mat(0xe7c27a, null, { metalness: 0.2, roughness: 0.5 }),
      frost: mat(0xf4fbff),
      blueGlow: mat(0xaef2ff, null, { emissive: 0x44c4ff, emissiveIntensity: 1.2 }),
      violetGlow: mat(0xe0c0ff, null, { emissive: 0x9a58ff, emissiveIntensity: 1.2 }),
    });
    Object.assign(styles, {
      grass: { wall: plaster, beam: mat(0x7a5238, tex.wood), roof: mat(0xa2452a, tex.wood), roofDark: mat(0x6c2a1c), trim: wood, stone, door: mat(0x6b4128, tex.wood), timber: 1, rise: 2.1, cloth: [E.red, E.cream], pave: E.paveWarm },
      royal: { wall: mat(0xf5ecda, tex.sand), upper: mat(0xfff8ea, tex.sand), beam: mat(0x5f4130, tex.wood), roof: mat(0x3c6288, tex.wood), roofDark: mat(0x24425f), trim: mat(0xd9cdb4, tex.sand), stone: mat(0xdcd8d0, tex.wall), door: mat(0x7a4a2c, tex.wood), timber: 1, jetty: 1, rise: 2.5, cloth: [E.blue, E.cream], pave: E.pave },
      ice: { wall: mat(0xa98a72, tex.wood), beam: mat(0x5c4436, tex.bark), roof: mat(0x4f6f86, tex.wood), roofDark: mat(0x2f4655), trim: mat(0xcfe0ea, tex.wood), stone: mat(0xc6d3dc, tex.wall), door: mat(0x3f5f78, tex.wood), timber: 1, rise: 3, snow: E.frost, glow: windows, cloth: [E.blue, E.frost], pave: E.paveCool, wallK: 1.6 },
      waste: { wall: mat(0xa793ad, tex.rock), beam: mat(0x4b3a52, tex.bark), roof: mat(0x6d4a78, tex.hide), roofDark: mat(0x43304c), trim: mat(0xc9b3c9, tex.sand), stone: mat(0x9b8ea3, tex.wall), door: mat(0x57406a, tex.wood), form: "tent", glow: E.violetGlow, cloth: [E.violet, E.cream], pave: E.paveDark },
      sky: { wall: mat(0xffffff, tex.sand), upper: mat(0xffffff, tex.sand), beam: mat(0xd8c089), roof: mat(0xe9bf62, null, { metalness: 0.35, roughness: 0.35 }), roofDark: gold, trim: mat(0xfdf6e4), stone: mat(0xf2f3f6, tex.wall), door: mat(0x6f9cc4, tex.wood), form: "dome", glow: E.blueGlow, cloth: [mat(0x78b4e0), E.frost], pave: E.paveCool },
      forest: { wall: mat(0x9a7450, tex.wood), beam: mat(0x57402c, tex.bark), roof: mat(0x4d7a3c, tex.grass), roofDark: mat(0x2c4c27), trim: mat(0x6e8a4a, tex.wood), stone: mat(0x9aa48c, tex.wall), door: mat(0x5c6b34, tex.wood), timber: 1, jetty: 1, rise: 3, cloth: [E.green, E.cream], pave: E.paveWarm, wallK: 1.5 },
      desert: { wall: mat(0xf0c98e, tex.sand), beam: mat(0x80553a, tex.wood), roof: mat(0x2f8f98, null, { roughness: 0.42 }), roofDark: mat(0x1c5d68), trim: mat(0xfbe3b5, tex.sand), stone: mat(0xe0b67c, tex.wall), door: mat(0x237078, tex.wood), form: "flat", cloth: [E.orange, E.cream], pave: E.paveWarm, chimney: false },
      swamp: { wall: mat(0x8d7a5e, tex.wood), beam: mat(0x4f4636, tex.bark), roof: mat(0x9c8a52, tex.hide), roofDark: mat(0x5e5331), trim: mat(0x6f7c5c, tex.wood), stone: mat(0x7f9088, tex.wall), door: mat(0x3d5f58, tex.wood), timber: 1, rise: 2.9, lift: 0.55, glow: mat(0xc8ffb8, null, { emissive: 0x6cd05a, emissiveIntensity: 1.1 }), cloth: [E.teal, E.cream], pave: E.paveDark, wallK: 1.4 },
      lava: { wall: mat(0x6d5a5c, tex.rock), beam: mat(0x2f2a30), roof: mat(0x4d3a40, tex.rock), roofDark: mat(0x2a2026), trim: mat(0xa0664a, tex.wall), stone: mat(0x6a5f66, tex.wall), door: mat(0x7a3420, tex.wood), rise: 1.8, ember: 1, glow: windows, cloth: [E.red, mat(0x3a2c30)], pave: E.paveDark },
      moon: { wall: mat(0xe9e2f0, tex.sand), beam: mat(0x3a2f48, tex.wood), roof: mat(0x4e4380, tex.wood), roofDark: mat(0x2a2450), trim: gold, stone: mat(0x9a93b4, tex.wall), door: mat(0x7c3350, tex.wood), timber: 1, form: "pagoda", cloth: [E.violet, E.cream], pave: E.paveCool, chimney: false },
    });
  }
  // 模様の明るさを材質ごとに持ち上げ、昼の日差しの下で石と漆喰が映えるようにする。
  function brighten() {
    let lift2 = new Map([
        [tex.wall, 1.95],
        [E.pave.map, 2.05],
        [tex.sand, 2.05],
        [tex.wood, 1.55],
        [tex.rock, 1.8],
        [tex.hide, 1.4],
        [tex.bark, 1.5],
        [tex.grass, 1.7],
      ]),
      done = new Set([plaster, stone, wood, gold, windows]);
    for (let set of [E, ...Object.values(styles)])
      for (let m of Object.values(set).flat())
        if (m?.isMaterial && m.map && !done.has(m)) {
          done.add(m);
          m.color.multiplyScalar(lift2.get(m.map) || 1);
        }
    // 王都と天空の町は、白い石造りが遠くからも目立つようにする。
    for (let m of [styles.royal.stone, styles.royal.trim, styles.royal.wall, styles.royal.upper, styles.sky.wall, styles.sky.stone])
      m.color.multiplyScalar(1.42);
  }
  function disc(p, m, x, z, r0, r1, y, k = 2.4) {
    let g = new T.RingGeometry(r0, r1, 48, 3).rotateX(-HALF),
      a = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < a.count; i++) uv.setXY(i, a.getX(i) / k, a.getZ(i) / k);
    let o = mesh(p, g, m, x, y, z);
    o.castShadow = false;
    return o;
  }
  function strip(p, m, x, z, w, d, y, ry = 0, k = 2.4) {
    let g = new T.PlaneGeometry(w, d).rotateX(-HALF),
      uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / k, (uv.getY(i) * d) / k);
    let o = mesh(p, g, m, x, y, z);
    o.rotation.y = ry;
    o.castShadow = false;
    return o;
  }
  function raise(t) {
    let s = styles[t.style],
      y = ground(t.cx, t.cz),
      r = seed(t.zone * 977 + (t.big ? 5 : 0) + 61),
      root = group(field, t.cx, y, t.cz),
      parts = new Map();
    root.rotation.y = t.ry;
    // 王都は方角ごとに分け、視界の外の区画を描かない。
    const sectors = (u, v) => {
      let key = t.big ? Math.floor((Math.atan2(v + 3, u) + PI) / (TAU / 6)) % 6 : 0;
      if (!parts.has(key)) parts.set(key, group(root));
      return parts.get(key);
    };
    for (let b of t.build) {
      let [kind, u, v, f, w, d, floors] = b,
        p = sectors(u, v),
        g = group(p, u, 0, v),
        spot = townAt(t, u, v);
      g.rotation.y = f;
      if (t.id === "mirte") g.position.y = ground(spot.x, spot.z) - y;
      let o = { kind, w, d, floors, x: spot.x };
      if (kind === "castle") castle(g, s, o);
      else if (kind === "cathedral") cathedral(g, s, o);
      else if (kind === "cathedral2") cottage(g, s, { ...o, kind: "job" });
      else cottage(g, s, o);
      lift(p, g);
    }
    if (t.big) {
      rampart(t, s, sectors);
      let floor = sectors(0, 0);
      disc(root, s.pave, 0, 0, 0.01, t.r, 0.035);
      for (let [a, b] of [
        [9.6, 10],
        [5.4, 5.7],
        [3.6, 3.76],
      ])
        disc(floor, E.ring, 0, -3, a, b, 0.06);
      strip(floor, E.paveWarm, 0, -26.5, 6.4, 33, 0.05);
      strip(floor, E.paveWarm, 0, 10, 6.4, 17, 0.05);
      strip(floor, E.red, 0, 18.6, 3, 9, 0.075);
      for (let e of [-1, 1]) {
        strip(floor, gold, e * 1.5, 18.6, 0.14, 9, 0.085);
        strip(floor, E.paveWarm, e * 25, -3, 31, 5.6, 0.048);
      }
      fountain(floor, 0, -3, s);
      addCollider(t.cx, t.cz - 3, 3.2);
      for (let [x, z, ry, c, goods] of [
        [-8.2, 6, PI, [E.red, E.cream], "fruit"],
        [8.8, 5.9, PI, [E.teal, E.cream], "pots"],
        [-8, -13.4, 0, [E.violet, E.cream], "gem"],
        [8.2, -13.4, 0, [E.orange, E.cream], "fruit"],
      ]) {
        stall(sectors(x, z), x, z, ry, c, goods, r);
        addCollider(t.cx + x - 0.6, t.cz + z, 0.85);
        addCollider(t.cx + x + 0.6, t.cz + z, 0.85);
      }
      for (let z of [-36, -29, -18.4, 11, 15.5])
        for (let e of [-1, 1]) lamp(sectors(e * 4.2, z), e * 4.2, z, 3.1, s);
      for (let x of [12, 21.4, 30.6, 36])
        for (let e of [-1, 1]) lamp(sectors(e * x, -6.6), e * x, -6.6 + (x === 12 ? -2.2 : 0), 3.1, s);
      for (let z of [-38.8, 13.4, 16.6])
        for (let e of [-1, 1]) banner(sectors(e * 5.4, z), e * 5.4, z, 4.6, E.blue, e > 0 ? 0 : PI);
      for (let e of [-1, 1]) {
        flowers(sectors(e * 6, 10), e * 6.6, 10.4, 2.8, 1.1, r);
        flowers(sectors(e * 6, -16.5), e * 5.6, -17.2, 1.1, 2.6, r);
        flowers(sectors(e * 10, 21), e * 9.4, 21.4, 4, 1.2, r);
        addCollider(t.cx + e * 5.4, t.cz + 13.4, 0.2);
      }
      barrel(sectors(13, -32), 14.6, -29, 0);
      barrel(sectors(13, -32), 15.2, -29.5, 0);
      crate(sectors(-13, -30), -15, -29, 0.8, 0.4);
      crate(sectors(-13, -30), -15.7, -28.2, 0.6, 0.1);
      crate(sectors(-30, -20), -30, -21.2, 0.7, 0.5);
      barrel(sectors(-30, -20), -32.6, -18.4, 0);
      trees(t, [
        [-34, -8.4],
        [34, -9],
        [-35, 11],
        [35, 9],
        [-12.6, 13.6],
        [12.4, 13.4],
        [-30, -28.5],
        [29.6, -28.6],
        [12.8, 36.2],
        [-10.6, 37],
        [32, 27],
      ], 0);
    } else if (t.id === "mirte") {
      let p = sectors(0, 0);
      const h = (u, v) => ground(t.cx + u, t.cz + v) - y;
      for (let [u, v] of [
        [-4.2, 6.6],
        [4, 12.8],
        [-4.2, 16.4],
      ]) {
        let g = group(p, u, h(u, v), v);
        lamp(g, 0, 0, 2.6, s);
        lift(p, g);
      }
      let g = group(p, 11.6, h(11.6, 11.4), 11.4);
      well(g, 0, 0, s);
      lift(p, g);
      addCollider(t.cx + 11.6, t.cz + 11.4, 1.2);
      let q = group(p, 13, h(13, 16), 16);
      flowers(q, 0, 0, 3.2, 1.4, r);
      lift(p, q);
    } else {
      let p = sectors(0, 0);
      disc(p, s.pave, 0, 0, 0.01, 8.4, 0.045);
      disc(p, E.ring, 0, 0, 8.2, 8.5, 0.06);
      disc(p, E.ring, 0, 0, 3.9, 4.06, 0.06);
      strip(p, s.pave, 0, 0, 46, 4.6, 0.035);
      let c = townAt(t, 0, -6);
      well(p, 0, -6, s);
      addCollider(c.x, c.z, 1.25);
      for (let [u, v] of [
        [-9.8, -3.6],
        [10.2, -3.6],
        [-9.8, 3.6],
        [10.2, 3.6],
        [-20, -3.6],
        [20, 3.6],
      ])
        lamp(p, u, v, 2.8, s);
      for (let e of [-1, 1]) {
        banner(p, e * 22.6, -3.4, 4.4, s.cloth[0], 0);
        banner(p, e * 22.6, 3.4, 4.4, s.cloth[0], 0);
        // 町の入口の門柱
        for (let q of [-1, 1]) {
          slab(p, s.stone, e * 23.6, 1.6, q * 3.2, 0.9, 3.8, 0.9, 1.6);
          rod(p, s.roof, [e * 23.6, 3.4, q * 3.2], [e * 23.6, 4.4, q * 3.2], 0.82, 0.04, 4);
          let k = townAt(t, e * 23.6, q * 3.2);
          addCollider(k.x, k.z, 0.7);
        }
        box(p, s.beam, e * 23.6, 3.2, 0, 0.3, 0.3, 6.4);
        box(p, s.door, e * 23.6, 2.8, 0, 0.14, 0.62, 2.4);
        Sculpt.drop(p, gold, e * 23.6, 3.7, 0, 0.14, 0.34, 0.14);
      }
      stall(p, -10.4, 5.4, PI, s.cloth, "fruit", r);
      stall(p, 1, 6.6, PI, [s.cloth[1], s.cloth[0]], t.zone % 2 ? "gem" : "pots", r);
      for (let [u, v] of [
        [-10.4, 5.4],
        [1, 6.6],
      ])
        for (let e of [-0.6, 0.6]) {
          let k = townAt(t, u + e, v);
          addCollider(k.x, k.z, 0.82);
        }
      if (!["ice", "lava", "desert", "waste"].includes(t.style)) {
        flowers(p, -10.4, -6.2, 2.4, 1, r);
        flowers(p, 11.2, -6, 2.4, 1, r);
      }
      for (let i = 0; i < 5; i++) {
        let u = -19.4 + i * 9.6,
          v = (i % 2 ? 1 : -1) * 8.6;
        i % 2 ? barrel(p, u, v) : crate(p, u, v, 0.62, i);
      }
      if (t.style === "moon")
        for (let e of [-1, 1]) {
          // 鳥居
          rod(p, E.red, [e * 23.6, 0, -2.3], [e * 23.6, 4.6, -2], 0.2, 0.16);
          rod(p, E.red, [e * 23.6, 0, 2.3], [e * 23.6, 4.6, 2], 0.2, 0.16);
          box(p, E.red, e * 23.6, 4.8, 0, 0.36, 0.34, 6.4);
        }
      if (!["lava", "desert", "waste"].includes(t.style))
        trees(t, [
          [-21, -13],
          [21.5, -12],
          [-21, 13],
          [21.4, 13.4],
          [0.4, -15],
          [0.6, 15.4],
        ], t.style === "ice" || t.style === "sky" ? 2 : 1);
    }
    for (let p of parts.values()) batch(p);
    root.updateMatrixWorld(true);
    let limit = t.big ? 250 : 175;
    lod.push({
      obj: root,
      limit,
      sphere: new T.Sphere(V(t.cx, y, t.cz), t.r),
    });
  }
  function trees(t, list, kind) {
    let rows = list.map(([u, v], i) => {
      let q = townAt(t, u, v),
        k = 0.62 + ((i * 37) % 10) * 0.03;
      addCollider(q.x, q.z, 0.4);
      return [q.x, ground(q.x, q.z) - 0.1, q.z, k, k, k, i * 1.7, [0xb6c466, 0x95b864, 0x86a36c][kind] || 0xa8c271];
    });
    let [hd, , m] = treeKinds[kind];
    for (let [g, w] of [
      [hd[0], treeBark],
      [hd[1], m],
    ]) {
      let o = instanced(field, g, w, rows);
      addLod(o, 120);
    }
  }
  function setup() {
    prepareStyles();
    brighten();
    for (let t of towns) raise(t);
  }
  // ---- 住人 ----
  const locate = (n, time) => {
    if (!n.path) return { x: n.x, y: n.y, face: n.face, move: 0 };
    n.legs ??= n.path.map(([u, v]) => unitsOf(townAt(n.town, u, v)));
    if (!n.total) {
      let closed =
        n.path.length > 2 &&
        n.path[0][0] === n.path.at(-1)[0] &&
        n.path[0][1] === n.path.at(-1)[1];
      n.route = closed ? n.legs : [...n.legs, ...n.legs.slice(0, -1).reverse()];
      n.marks = [0];
      for (let i = 1; i < n.route.length; i++)
        n.marks.push(n.marks[i - 1] + distance(n.route[i], n.route[i - 1]) + 30);
      n.total = n.marks.at(-1);
    }
    let speed = n.look === "girl" || n.look === "boy" ? 44 : 27,
      s = ((time / 1000) * speed) % n.total,
      i = 1;
    while (i < n.marks.length - 1 && n.marks[i] < s) i++;
    let a = n.route[i - 1],
      b = n.route[i],
      len = n.marks[i] - n.marks[i - 1] - 30,
      k = clamp((s - n.marks[i - 1]) / Math.max(1, len), 0, 1);
    return {
      x: lerp(a.x, b.x, k),
      y: lerp(a.y, b.y, k),
      face: Math.atan2(b.x - a.x, b.y - a.y),
      move: k < 1 ? (speed > 30 ? 0.78 : 0.5) : 0,
    };
  };
  let alert = false;
  // 位置は共通の時計から決め、話しかけられた住人だけがその場で足を止める。
  function tick(dt) {
    if (P.d >= 0) return;
    alert = Raid.active(Z.id)?.town;
    for (let n of folk) {
      if (n.town.zone !== Z.id) continue;
      if (n.path) {
        let close = distance(n, P) < 78 && n.spot;
        if (close) n.held = (n.held || 0) + dt * 1000;
        n.spot = locate(n, now() - (n.held || 0));
        n.x = n.spot.x;
        n.y = n.spot.y;
      } else n.spot ??= { face: n.face, move: 0 };
    }
  }
  const guardLooks = ["guard", "captain", "knight", "king", "veteran"];
  const around = (n) =>
    !(alert && n.town === alert && !guardLooks.includes(n.look)) &&
    !(n.look === "cat" && !Saga.catVisible());
  const visitors = (reach) =>
    folk.filter((n) => n.town.zone === Z.id && around(n) && distance(n, P) < reach);
  function statue(look) {
    if (!protos.has(look)) protos.set(look, { o: Wardrobe.folk(look), used: 0 });
    let e = protos.get(look);
    e.used = clock;
    return e.o;
  }
  // 住人の姿は近づいてから1体ずつ用意し、離れた町の分は手放す。
  function draw(p, t, dt) {
    let seen = new Set(),
      made = false,
      labels = [];
    // 名札は、依頼の印があるもの、近いものの順に置き、重なる分は出さない。
    const placeLabels = () => {
      let used = [];
      labels.sort((a, b) => b.rank - a.rank || a.dist - b.dist);
      for (let { pos, text, col, dy, size } of labels) {
        let at = project(pos, dy);
        if (!at) continue;
        let w = text.length * size * 0.5;
        if (used.some((u) => Math.abs(u[0] - at[0]) < u[2] + w && Math.abs(u[1] - at[1]) < 17)) continue;
        used.push([at[0], at[1], w]);
        tag(pos, text, col, dy, size);
      }
    };
    if (P.d < 0) {
      let list = visitors((low ? 17 : 34) * U)
        .sort((a, b) => distance(a, P) - distance(b, P))
        .slice(0, low ? 6 : 16);
      for (let n of list) {
        let o = people.get(n.id);
        if (!o) {
          if (made && !rushPeople) continue;
          made = true;
          o = relink(statue(n.look).clone(true));
          scene.add(o);
          people.set(n.id, o);
          o.userData.turn = n.face;
        }
        protos.get(n.look).used = clock;
        seen.add(n.id);
        let q = point(n),
          dist = q.distanceTo(p),
          s = n.spot || { face: n.face, move: 0 },
          close = dist < 3.4,
          move = close ? 0 : s.move;
        o.visible = true;
        // 離れた人の影は、足元の丸い影だけにして描く量を減らす。
        let casts = dist < (low ? 6 : 18);
        if (o.userData.casts !== casts) {
          o.userData.casts = casts;
          o.traverse((m) => {
            if (!m.isMesh) return;
            m.userData.casts ??= m.castShadow;
            m.castShadow = casts && m.userData.casts;
          });
        }
        o.position.copy(q);
        let want = close ? Math.atan2(p.x - q.x, p.z - q.z) : s.face;
        o.userData.turn = lerpAngle(o.userData.turn, want, 1 - Math.exp(-dt * 7));
        o.rotation.set(0, o.userData.turn, 0);
        if (n.look === "cat") Wardrobe.cat(o, t);
        else animateHuman(o, t + n.u * 0.37, move, 0, 0);
        if (dist < 16) shadow(q, n.look === "cat" ? 0.5 : 1.24);
        let mark = Saga.mark(n.id);
        if (dist < (mark ? 30 : 11))
          labels.push({
            pos: q,
            text: (mark ? mark + " " : "") + n.name,
            col: mark === "！" ? "#ffe066" : mark === "？" ? "#8dffb5" : "#ffe9c4",
            dy: n.look === "cat" ? 0.9 : 2.16 * (Wardrobe.cast[n.look]?.size || 1),
            size: mark ? 14 : 12,
            rank: dist < 4 ? 3 : mark === "？" || mark === "！" ? 2 : 1,
            dist,
          });
      }
      let town = inTown(p.x, p.z, 4);
      if (town)
        for (let b of town.blocks)
          if (shopNames[b.kind] || b.kind === "cathedral" || b.kind === "cathedral2") {
            let v = V(b.x + b.s * (b.hd + 0.2), 0, b.z + b.c * (b.hd + 0.2));
            v.y = walkHeight(v.x, v.z);
            let far = v.distanceTo(p);
            if (far > 5 && far < 24)
              labels.push({ pos: v, text: shopNames[b.kind] || "転職の神殿", col: "#bfe6ff", dy: 3.9, size: 12, rank: 0, dist: far });
          }
      placeLabels();
    }
    rushPeople = false;
    for (let [id, o] of people)
      if (!seen.has(id)) {
        o.visible = false;
        if (folkById[id].town.zone !== Z.id || P.d >= 0) {
          scene.remove(o);
          o.userData.skin.dispose();
          people.delete(id);
        }
      }
    if (protos.size > 18)
      for (let [look, e] of protos)
        if (clock - e.used > 20000 && ![...people.keys()].some((id) => folkById[id].look === look)) {
          e.o.traverse((m) => m.isMesh && m.geometry.dispose());
          protos.delete(look);
          break;
        }
  }
  let rushPeople = true;
  const hide = () => {
    for (let o of people.values()) o.visible = false;
  };
  return {
    setup,
    tick,
    draw,
    hide,
    visitors,
    statue,
    styles,
    slab,
    rush: () => (rushPeople = true),
  };
})();
