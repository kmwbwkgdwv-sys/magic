"use strict";
// 金工細工。関節ローカル座標で輪郭を打ち出し、裏面、鎬、覆輪、象嵌を別々の面にする。
// 完成時に bake() がボーンと発光の有無ごとにまとめる。フレームごとの造形処理はない。
const Regalia = (() => {
  const { finish, sweep, peb, drop, halo } = Sculpt,
    sides = [-1, 1],
    lamps = new Map();
  function light(c) {
    if (!lamps.has(c)) lamps.set(c, mat(c, null, { emissive: c, emissiveIntensity: 1.08 }));
    return lamps.get(c);
  }
  function palette(s, r, wood = false) {
    let [c, b, t, g] = s.slice(-4),
      dark = tinted(c, 0x050a18, 0.87);
    let metal = wood ? 10 : 11;
    return {
      base: finish(wood ? 0x804828 : tinted(c, 0x0b1021, 0.37), wood ? 10 : 12),
      shade: finish(wood ? 0x38190d : tinted(dark, 0x070914, 0.68), wood ? 10 : 12),
      field: finish(wood ? 0x99592d : tinted(c, 0x0e1322, 0.14), wood ? 10 : 13),
      rib: finish(
        wood
          ? 0xe6ac5c
          : r === 0
            ? 0x676369
            : r === 1
              ? tinted(t, 0x988270, 0.49)
              : r === 2
                ? tinted(t, 0xdcecff, 0.52)
                : tinted(t, 0xffbf53, 0.65),
        metal,
      ),
      gold: finish(wood ? 0xbf733b : r < 2 ? 0xb69a73 : r === 2 ? 0xeff7fc : 0xffda88, metal),
      wire: finish(wood ? 0x632812 : 0x382418, wood ? 10 : 1),
      cloth: finish(tinted(b, 0x160d21, 0.34), 8),
      core: wood ? finish(0xffbf6d, 10) : r < 2 ? finish(g, 7) : light(g),
    };
  }
  // 同じ関節の小さな面を材料別にまとめる。面ごとに法線を立てて研いだ稜線を保つ。
  const pans = new Map();
  function tri(p, m, a, b, c) {
    let bin = pans.get(p);
    if (!bin) pans.set(p, (bin = new Map()));
    let v = bin.get(m);
    if (!v) bin.set(m, (v = []));
    v.push(...a, ...b, ...c);
  }
  function flush() {
    for (let [p, bin] of pans)
      for (let [m, v] of bin) {
        let g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
        g.computeVertexNormals();
        mesh(p, g, m);
      }
    pans.clear();
  }
  function mix(a, b, k) {
    return a.map((x, i) => x + (b[i] - x) * k);
  }
  const add = (v, n, r) => [v[0] + n[0] * r, v[1] + n[1] * r, v[2] + n[2] * r];
  const front = [0, 0, 1];
  function band(p, m, a, b) {
    for (let i = 0; i < a.length; i++) {
      let k = (i + 1) % a.length;
      tri(p, m, a[i], a[k], b[i]);
      tri(p, m, b[i], a[k], b[k]);
    }
  }
  // 浮彫の中心を少し高くし、輪郭の内側に溝を一周させる。
  function plaque(p, m, pts, h = 0.018, n = front, detail = 1) {
    let c = [0, 1, 2].map((i) => pts.reduce((t, q) => t + q[i], 0) / pts.length);
    const ring = (s, t) => pts.map((q) => add(mix(c, q, s), n, h * t));
    let outer = ring(0.93, 0.45),
      face = ring(0.79, 0.55),
      cap = add(c, n, h);
    for (let i = 0; i < pts.length; i++) tri(p, m.shade, c, pts[(i + 1) % pts.length], pts[i]);
    band(p, m.shade, pts, outer);
    band(p, detail ? m.rib : m.base, outer, face);
    if (detail > 1 && !low) {
      let lip = ring(0.73, 0.31),
        inner = ring(0.62, 0.6);
      band(p, m.shade, face, lip);
      band(p, m.gold, lip, inner);
      face = inner;
    }
    for (let i = 0; i < face.length; i++) tri(p, detail ? m.field : m.base, face[i], face[(i + 1) % face.length], cap);
  }
  function kite(p, m, x, y, z, w, h, t = 0.012, detail = 1) {
    plaque(
      p,
      m,
      [
        [x, y + h, z],
        [x + w, y + 0.12 * h, z],
        [x, y - h, z],
        [x - w, y + 0.12 * h, z],
      ],
      t,
      front,
      detail,
    );
  }
  function lace(p, m, pts, r = 0.004) {
    sweep(
      p,
      m,
      pts.map((q, i) => [...q, !i || i === pts.length - 1 ? 0.64 * r : r]),
      low ? 4 : 6,
    );
  }
  function bossStud(p, m, x, y, z, r) {
    drop(p, m.rib, x, y, z, r * 1.6, r * 1.6, r * 0.74);
    drop(p, m.gold, x, y, z + r * 0.55, r, r, r * 0.63);
  }
  function brooch(p, m, x, y, z, r, n = 8) {
    kite(p, m, x, y, z, r * 1.33, r * 1.55, r * 0.48, 2);
    halo(p, m.rib, x, y, z + r * 0.41, r, r * 0.095, low ? 12 : 24);
    for (let k = 0; k < n; k++) {
      let a = (TAU * k) / n;
      drop(
        p,
        k % 2 ? m.gold : m.rib,
        x + r * 0.95 * sin(a),
        y + r * 0.95 * cos(a),
        z + r * 0.54,
        r * 0.114,
        r * (k % 2 ? 0.18 : 0.4),
        r * 0.13,
      ).rotation.z = -a;
    }
    drop(p, m.shade, x, y, z + r * 0.56, 0.72 * r, r, r * 0.32);
    drop(p, m.core, x, y, z + 0.75 * r, 0.53 * r, 0.84 * r, r * 0.37);
    if (!low) drop(p, m.gold, x - 0.14 * r, y + 0.25 * r, z + r * 1.02, 0.075 * r, 0.15 * r, r * 0.05);
  }
  // 断面を折った羽根。一枚ごとに刃と峰を貼り合わせ、房の末端は細く抜く。
  function quill(p, m, a, b, w, sign = 1, flute = 1) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1;
    const at = (t, k, z = 0) => {
      let q = mix(a, b, t),
        v = (k + sign * 0.43 * sin(t * PI)) * w;
      return [q[0] - (dy / l) * v, q[1] + (dx / l) * v, q[2] + w * z];
    };
    let path = [at(0, 0), at(0.22, -0.94), at(0.63, -0.57), b, at(0.48, 0.82), at(0.16, 0.96)];
    plaque(p, m, path, w * 0.69, front, flute);
    // 背面視点でも覆輪が見えるよう、マントと肩の羽は裏側にも稜線を立てる。
    if (b[2] < -0.078 && a[2] < 0.08) {
      const back = path.map(([x, y, z]) => [x, y, z - 0.001]);
      plaque(p, m, back, w * 0.66, [0, 0, -1], low ? 1 : flute);
      if (flute > 1 && !low)
        lace(p, m.gold, [at(0.075, 0, -0.4), at(0.31, 0.04, -0.78), at(0.6, 0.07, -0.53), at(0.946, 0.01, -0.14)], 0.07 * w);
    }

    if (flute > 1 && !low)
      lace(p, m.gold, [at(0.075, 0, 0.3), at(0.31, 0.04, 0.78), at(0.6, 0.07, 0.5), at(0.946, 0.01, 0.12)], 0.068 * w);
  }
  function visor(h, m, r, covered) {
    // 頬に沿う上下2枚の面頬。眼窓だけを細く開ける。
    for (let d of sides) {
      const q = (x, y, z) => [d * x, y, z];
      plaque(
        h,
        m,
        [
          q(0, 0.064, 0.161),
          q(0.055, 0.116, 0.146),
          q(0.123, 0.11, 0.064),
          q(0.116, 0.05, 0.086),
          q(0.055, 0.04, 0.141),
          q(0.012, 0.026, 0.162),
        ],
        0.014,
        front,
        2,
      );
      plaque(
        h,
        m,
        [q(0.102, 0.066, 0.075), q(0.131, 0.087, -0.01), q(0.125, -0.045, 0.036), q(0.066, -0.113, 0.112), q(0.073, -0.015, 0.122)],
        0.016,
        [d * 0.8, 0, 0.6],
        r >= 3 ? 2 : 1,
      );
      if (covered) {
        let black = { ...m, field: m.shade, rib: m.shade };
        plaque(h, black, [q(0, 0.06, 0.152), q(0.104, 0.08, 0.103), q(0.086, -0.02, 0.116), q(0, -0.035, 0.16)], 0.009);
        lace(h, m.core, [q(0.019, 0.017, 0.167), q(0.05, 0.023, 0.154), q(0.091, 0.042, 0.129)], r === 4 ? 0.0043 : 0.0031);
        plaque(
          h,
          m,
          [q(0, 0.014, 0.18), q(0.048, 0.006, 0.154), q(0.102, 0.031, 0.114), q(0.076, -0.073, 0.118), q(0, -0.132, 0.139)],
          0.016,
          front,
          2,
        );
        for (let i = 0; i < 3; i++) {
          let x = 0.019 + i * 0.016;
          lace(
            h,
            m.shade,
            [q(x, -0.019, 0.184 - x * 0.51), q(x, -0.063 + i * 0.008, 0.173 - x * 0.53), q(x, -0.09 + i * 0.013, 0.153 - x * 0.48)],
            0.0036,
          );
        }
      }
    }
    if (covered) kite(h, m, 0, -0.022, 0.177, 0.017, 0.09, 0.009);
  }
  function crown(h, m, r, kind, boss = false) {
    const helm = ["helm", "wing", "horn", "visor", "crest", "dragon", "abyss", "flame", "full", "mask"].includes(kind);
    const tall = ["hat", "turban", "cobra", "wolf", "hood"].includes(kind);
    const cover = (r >= 3 && helm) || ["abyss", "visor", "full"].includes(kind);
    if (helm && r >= 2) visor(h, m, r, cover);
    let y = tall ? 0.105 : 0.087,
      z = tall ? 0.171 : 0.155;
    for (let d of sides) {
      let line = [
        [0, y, z],
        [d * 0.055, y + 0.012, z - 0.011],
        [d * 0.105, y + 0.009, 0.107],
        [d * 0.135, y + 0.025, 0.036],
        [d * 0.13, y + 0.03, -0.06],
      ];
      lace(h, m.rib, line, 0.006);
      if (r > 0) for (let i = 1; i < 4; i++) bossStud(h, m, ...line[i], 0.005);
      if (r >= 2) {
        let count = r === 4 ? 3 : r === 3 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          let bottom = [d * (0.079 + 0.018 * i), 0.045, 0.106 - i * 0.038];
          let tip = [
            d * (0.133 + 0.063 * i + (boss ? 0.025 : 0)),
            0.195 + 0.052 * (r - 2) - 0.033 * i + (boss ? 0.065 : 0),
            -0.022 - i * 0.065,
          ];
          quill(h, i === 1 ? { ...m, field: m.rib } : m, bottom, tip, 0.031 + i * 0.004, d, r >= 3 ? 2 : 1);
        }
        if (r > 2) {
          quill(h, m, [d * 0.027, y, 0.147], [d * (0.079 + 0.02 * (r - 3)), 0.175 + 0.03 * r, 0.085], 0.023, d, 2);
          if (!tall)
            lace(
              h,
              m.gold,
              [
                [d * 0.023, 0.112, 0.15],
                [d * 0.029, 0.17, 0.094],
                [d * 0.024, 0.191, 0.01],
                [d * 0.019, 0.156, -0.1],
              ],
              0.004,
            );
        }
      }
    }
    if (r === 1) kite(h, m, 0, y, z, 0.02, 0.033, 0.012);
    if (r >= 2) brooch(h, m, 0, y + 0.014, z + 0.01, 0.021 + 0.004 * (r - 2), 6);
    if (r >= 3) kite(h, m, 0, y + 0.066, z - 0.004, 0.022, r === 4 ? 0.117 : 0.076, 0.022, 2);
    if (r === 4) {
      // 王冠の中央に彫り込む宝石
      lace(
        h,
        m.gold,
        [
          [0, y + 0.04, z + 0.021],
          [0, y + 0.107, z + 0.02],
          [0, y + 0.18, z + 0.005],
        ],
        0.004,
      );
      drop(h, m.core, 0, y + 0.127, z + 0.024, 0.009, 0.023, 0.007);
    }
  }
  function shoulder(p, m, d, r, boss = false) {
    const q = (x, y, z) => [x * d, y, z],
      span = boss ? 0.068 : 0;
    for (let i = 0; i < r; i++) {
      let y = 0.024 - 0.054 * i,
        x = 0.038 + 0.017 * i;
      let pts = [
        q(x - 0.096, y, 0.073),
        q(x - 0.034, y + 0.071, 0.084),
        q(x + 0.086 + span, y + 0.068, 0.084),
        q(x + 0.137 + span, y + 0.021, 0.025),
        q(x + 0.121, y - 0.044, 0.09),
        q(x + 0.029, y - 0.081, 0.129),
        q(x - 0.061, y - 0.049, 0.117),
      ];
      plaque(p, { ...m, field: i % 2 ? m.base : m.field }, pts, 0.021, [d * 0.36, 0, 0.92], i ? 1 : 2);
      plaque(
        p,
        m,
        pts.map(([x, y, z]) => [x, y, -z]),
        0.023,
        [d * 0.36, 0, -0.92],
      );
      let path = pts.slice(0, 4);
      band(
        p,
        m.base,
        path,
        path.map(([x, y, z]) => [x, y, -z]),
      );
      if (!low || i === 0) bossStud(p, m, d * (x + 0.018), y - 0.041, 0.147, 0.0088);
    }
    if (!r) return;
    for (let f of sides) {
      let z = f * (boss ? 0.147 : 0.129);
      let s = span + 0.013 * r;
      plaque(
        p,
        m,
        [
          q(-0.055, 0.064, z * 0.48),
          q(0.011, 0.113 + s * 0.48, z * 0.23),
          q(0.114 + s, 0.095 + s * 0.6, z * 0.08),
          q(0.166 + s, 0.034, z * 0.36),
          q(0.099, -0.009, z),
          q(0.018, -0.053, z),
          q(-0.04, 0.008, z * 0.81),
        ],
        0.037,
        [0.26 * d, 0.31, f * 0.9],
        2,
      );
    }
    if (r > 1) brooch(p, m, 0.063 * d, 0.018, 0.156, 0.023 + 0.006 * r, 6);
    if (r >= 3)
      for (let i = 0; i < (r === 3 ? 2 : 3); i++) {
        let tip = q(0.146 + span + 0.055 * i, 0.209 - 0.048 * i + 0.037 * (r - 3), -0.058 - 0.059 * i);
        quill(p, i === 1 ? { ...m, field: m.rib } : m, q(0.03, 0.06, 0.05 - i * 0.042), tip, 0.045, d, 2);
      }
  }
  function breast(j, m, r, kind, boss = false) {
    let p = j.rig,
      heavy = ["plate", "scale", "royal", "bark", "boss"].includes(kind),
      z = heavy ? 0.207 : 0.183;
    for (let d of sides) {
      let q = (x, y, b) => [x * d, y, b],
        pin = q(0.167, 0.432, 0.146);
      // 折り返した襟と留め革
      lace(p, m.rib, [q(0.003, 0.283, z), q(0.089, 0.334, z - 0.01), pin, q(0.184, 0.49, 0.083)], 0.006);
      bossStud(p, m, ...pin, 0.01);
      if (!r) continue;
      let flange = [
        q(0.008, 0.329, z - 0.018),
        q(0.082, 0.453, z - 0.035),
        q(0.182, 0.5, 0.085),
        q(0.22, 0.414, 0.083),
        q(0.168, 0.335, 0.135),
        q(0.02, 0.254, z - 0.018),
      ];
      plaque(p, m, flange, 0.028, front, 1);
      lace(
        p,
        m.rib,
        [q(0.01, 0.429, z - 0.055), q(0.086, 0.516, 0.12), q(0.147, 0.54, 0.025), q(0.14, 0.529, -0.092), q(0.044, 0.503, -0.139)],
        0.012,
      );
      for (let i = 0; i < Math.min(3, r); i++) {
        let y = 0.27 - 0.058 * i,
          f = z - 0.016 - 0.012 * i;
        plaque(
          p,
          { ...m, field: i % 2 ? m.base : m.field },
          [
            q(0, y, f),
            q(0.142, y + 0.042, 0.108),
            q(0.16, y + 0.022, 0.093),
            q(0.127, y - 0.049, 0.124),
            q(0, y - 0.091, f - 0.005),
          ],
          0.013,
          front,
          1,
        );
      }
      if (r >= 2) {
        // 胸部の重なり。中央から外へ広がる鳥の羽を左右対で打つ。
        for (let i = 0; i < r; i++) {
          let tip = q(0.155 + 0.021 * i, 0.487 - 0.045 * i, 0.128 - 0.017 * i);
          quill(
            p,
            { ...m, field: i === 0 ? m.rib : i % 2 ? m.base : m.field },
            q(0.009, 0.364 - 0.028 * i, z + 0.017),
            tip,
            0.028,
            d,
            2,
          );
        }
        for (let k = 0; k < r; k++) bossStud(p, m, d * (0.076 + 0.021 * k), 0.428 + 0.014 * k, z - 0.014 * k, 0.0057);
        if (r >= 3) {
          let pts = [
            q(0.022, 0.018, 0.171),
            q(0.12, 0.007, 0.143),
            q(0.162, -0.177, 0.142),
            q(0.119, -0.27, 0.191),
            q(0.051, -0.229, 0.203),
          ];
          plaque(p, m, pts, 0.018, front, 2);
          quill(p, m, q(0.069, -0.021, 0.189), q(0.109, -0.201, 0.21), 0.028, d);
        }
      }
      let a = j["arm" + d],
        e = j["elbow" + d];
      if (a) shoulder(a, m, d, r, boss);
      if (e) {
        plaque(
          e,
          m,
          [
            [0, -0.02, 0.078],
            [d * 0.067, -0.065, 0.058],
            [d * 0.046, -0.211, 0.054],
            [0, -0.259, 0.073],
            [-d * 0.055, -0.197, 0.058],
            [-d * 0.068, -0.073, 0.057],
          ],
          0.024,
          front,
          r >= 3 ? 2 : 1,
        );
        if (r > 1) {
          kite(e, m, 0, -0.123, 0.096, 0.029, 0.086, 0.018);
          for (let i = 0; i < 3; i++) bossStud(e, m, d * 0.035, -0.083 - i * 0.043, 0.081, 0.005);
          drop(e, m.core, 0, -0.112, 0.114, 0.009, 0.025, 0.006);
        }
        if (r >= 3) {
          quill(e, m, q(0.029, -0.208, 0.063), q(0.117, 0.026, -0.022), 0.025, d);
          for (let f = 0; f < 3; f++) drop(e, m.rib, (f - 1) * 0.024, -0.303, 0.093, 0.015, 0.027, 0.014);
        }
      }
    }
    if (r) {
      kite(p, m, 0, 0.227, z, 0.033, 0.126, 0.019, 2);
      kite(p, m, 0, 0.018, 0.181, 0.056, 0.052, 0.024, 2);
      if (r > 1) {
        brooch(p, m, 0, 0.337, z + 0.022, 0.036 + 0.006 * r, 8);
        drop(p, m.core, 0, 0.015, 0.207, 0.013, 0.02, 0.008);
        kite(p, m, 0, 0.293, -0.16, 0.136, 0.226, 0.04, 2);
      }
    }
  }

  function legs(j, m, d, r, slot) {
    let k = j["knee" + d],
      q = (x, y, z) => [d * x, y, z];
    if (slot === 3) {
      let h = j["hip" + d];
      for (let i = 0; i < Math.min(3, r); i++) {
        let y = -0.202 - i * 0.063;
        plaque(
          h,
          m,
          [
            q(-0.054, y, 0.086),
            q(0.032, y + 0.042, 0.11),
            q(0.097, y + 0.023, 0.048),
            q(0.097, y - 0.049, 0.062),
            q(0.034, y - 0.102, 0.115),
            q(-0.04, y - 0.077, 0.085),
          ],
          0.013,
        );
      }
      if (r >= 1)
        plaque(
          k,
          m,
          [
            q(-0.063, 0.039, 0.086),
            q(0, 0.092, 0.102),
            q(0.081, 0.052, 0.072),
            q(0.082, -0.012, 0.073),
            q(0.011, -0.116, 0.117),
            q(-0.059, -0.045, 0.094),
          ],
          0.028,
          front,
          r >= 2 ? 2 : 1,
        );
      if (r >= 2) brooch(k, m, 0, -0.003, 0.139, 0.024, 4);
      if (r >= 3) quill(k, m, q(0.035, -0.049, 0.114), q(0.134, 0.091, 0.047), 0.032, d, 2);
    } else {
      let f = j["foot" + d];
      if (r > 0) {
        plaque(
          k,
          m,
          [
            q(-0.068, -0.074, 0.056),
            q(0, -0.116, 0.102),
            q(0.077, -0.077, 0.055),
            q(0.053, -0.305, 0.045),
            q(0, -0.36, 0.069),
            q(-0.048, -0.31, 0.041),
          ],
          0.021,
          front,
          r > 1 ? 2 : 1,
        );
        kite(k, m, 0, -0.207, 0.093, 0.024, 0.107, 0.013);
        for (let i = 0; i < Math.min(r, 3); i++) {
          let y = 0.044 - i * 0.023,
            z = 0.041 + i * 0.039;
          plaque(
            f,
            m,
            [
              q(-0.072, y, 0.01 + z),
              q(-0.05, y + 0.02, z - 0.036),
              q(0.052, y + 0.02, z - 0.036),
              q(0.077, y, z + 0.01),
              q(0.003, y - 0.006, z + 0.047),
            ],
            0.012,
            [0, 1, 0],
          );
        }
        lace(
          k,
          m.rib,
          [
            [d * 0.052, -0.28, 0.03],
            [d * 0.061, -0.263, -0.04],
            [0, -0.258, -0.074],
            [-d * 0.065, -0.263, -0.04],
            [-d * 0.051, -0.28, 0.03],
          ],
          0.005,
        );
      }
      if (r >= 3) {
        for (let i = 0; i < r - 2; i++)
          quill(k, m, q(0.049, -0.355, 0.041 - i * 0.023), q(0.107 + i * 0.027, -0.19 - i * 0.03, -0.086 - i * 0.027), 0.022, d);
        drop(k, m.core, 0, -0.183, 0.106, 0.009, 0.021, 0.006);
      }
    }
  }
  function mantle(p, m, r, code, kind) {
    if (r < 1) return;
    for (let d of sides) {
      lace(
        p,
        m.rib,
        [
          [0, 0.412, -0.184],
          [d * 0.142, 0.445, -0.151],
          [d * 0.227, 0.463, -0.105],
        ],
        0.014,
      );
      if (r >= 2)
        for (let i = 0; i < 3; i++)
          quill(p, m, [d * 0.014, 0.4 - i * 0.018, -0.21], [d * (0.246 - 0.022 * i), 0.474 - 0.064 * i, -0.155], 0.04, d, 1);
      if (r < 3 || kind === "wings" || kind === "feathers") continue;
      let n = r === 4 ? 6 : 3;
      for (let i = 0; i < n; i++) {
        let a = i / (n - 1),
          x = 0.325 + (r === 4 ? 0.29 : 0.114) * sin(0.52 + a * 1.79),
          y = 0.798 - 0.7 * a;
        if (r === 3) y = 0.623 - 0.36 * a;
        let path = [
          [d * 0.104, 0.37 - a * 0.1, -0.176],
          [d * x, y, -0.403 - a * 0.072],
        ];
        quill(p, { ...m, field: i % 3 === 1 ? m.base : m.field }, ...path, 0.058 - i * 0.003, d, 2);
        if (r >= 4)
          quill(
            p,
            { ...m, field: i % 2 ? m.base : m.rib },
            [d * 0.06, 0.33, -0.233],
            [d * (x * 0.77), 0.35 + (y - 0.35) * 0.7, -0.43 - a * 0.072],
            0.042,
            d,
            1,
          );
      }
    }
    if (r >= 2) {
      const star = group(p);
      star.scale.z = -1;
      brooch(star, m, 0, 0.337, r === 4 ? 0.408 : 0.318, r === 4 ? 0.073 : 0.054, 8);
      if (r >= 3) {
        for (let d of sides) {
          let z = r === 4 ? 0.42 : 0.326;
          lace(
            star,
            m.rib,
            [
              [d * 0.005, 0.196, z - 0.018],
              [d * 0.063, 0.263, z + 0.013],
              [d * 0.114, 0.343, z - 0.008],
              [d * 0.079, 0.408, z - 0.011],
            ],
            0.006,
          );
        }
      }
      flush();
      lift(p, star);
    }
    if (r === 4) {
      let flame = [0, 0.661, -0.355];
      for (let d of sides) quill(p, m, [0.05 * d, 0.38, -0.262], [d * 0.176, 0.708, -0.324], 0.049, d, 2);
      quill(p, m, [0, 0.243, -0.253], flame, 0.067, 1, 2);
      drop(p, m.core, 0, 0.398, -0.369, 0.026, 0.087, 0.025);
    }
  }
  // 英雄級は幅のある赤い甲殻、伝説では光背を囲む扇形の翼にする。
  // 左右の肩飾りを胴に固定することで、視点を変えても視野に入りにくい。
  function insignia(j, slot, r, m, s) {
    if (!r) return;
    let p = j.rig,
      h = j.head,
      wood = s[1] === "bark";
    const enamel = wood ? m.base : finish(tinted(s[7], s[9], 0.1), 13);
    let rich = { ...m, field: enamel, rib: r > 2 ? m.gold : m.rib };
    if (slot === 1) {
      if (r === 3) {
        for (let d of sides) {
          const a = [d * 0.107, 0.098, 0.003],
            b = [d * 0.367, 0.123, -0.115],
            c = [d * 0.205, 0.446, -0.206];
          horn(h, { ...m, field: enamel, rib: m.gold }, a, b, c, 0.068);
          quill(h, rich, [d * 0.087, 0.08, 0.028], [d * 0.3, 0.29, -0.11], 0.048, d, 2);
          lace(
            h,
            m.core,
            [
              [d * 0.153, 0.083, 0.043],
              [d * 0.211, 0.126, 0.016],
              [d * 0.238, 0.163, -0.04],
            ],
            0.007,
          );
        }
      }
      if (r === 4) {
        for (let d of sides)
          for (let i = 0; i < 3; i++) {
            let a = [d * (0.09 + 0.012 * i), 0.055, 0.098 - i * 0.05],
              b = [d * (0.083 + 0.077 * i), 0.421 - 0.07 * i, -0.068 - 0.039 * i];
            quill(h, { ...m, field: i === 1 ? m.field : m.gold }, a, b, 0.043, d, 2);
          }
        kite(h, rich, 0, 0.222, 0.11, 0.047, 0.16, 0.023, 2);
        drop(h, m.core, 0, 0.248, 0.145, 0.019, 0.056, 0.014);
      }
    }
    if (slot === 2) {
      if (r === 1) {
        // 半外套の斜めの帯と胸元の留め金
        for (let i = 0; i < 3; i++)
          lace(
            p,
            i === 1 ? m.cloth : m.rib,
            [
              [0.177, 0.475, 0.097],
              [0.115, 0.392, 0.178],
              [0, 0.258, 0.206],
              [-0.155, 0.094, 0.132],
            ],
            i === 1 ? 0.021 : 0.004,
          );
        brooch(p, m, 0.105, 0.37, 0.193, 0.032, 5);
      }
      if (r === 2) {
        for (let d of sides) {
          quill(p, rich, [d * 0.174, 0.417, 0.038], [d * 0.474, 0.628, -0.124], 0.077, d, 2);
          quill(p, m, [d * 0.226, 0.391, -0.039], [d * 0.47, 0.481, -0.205], 0.061, d);
          quill(p, rich, [d * 0.078, 0.367, -0.251], [d * 0.349, 0.67, -0.34], 0.067, d);
          drop(p, m.core, d * 0.253, 0.49, 0.064, 0.018, 0.041, 0.014);
        }
      }
      if (r === 3) {
        for (let d of sides) {
          let q = (x, y, z) => [d * x, y, z];
          // 大きな逆三角形の肩甲と外向きの刃
          for (let i = 0; i < 3; i++) {
            let x = 0.25 + 0.033 * i,
              y = 0.487 - 0.064 * i;
            let path = [
              q(x - 0.107, y + 0.034, 0.08),
              q(x + 0.063, y + 0.103, 0.058),
              q(x + 0.248 - i * 0.038, y + 0.121 - i * 0.042, 0.015),
              q(x + 0.17, y - 0.021, 0.087),
              q(x + 0.083, y - 0.089, 0.136),
              q(x - 0.054, y - 0.037, 0.144),
            ];
            plaque(p, i === 1 ? m : rich, path, 0.041, front, 2);
            plaque(
              p,
              i === 1 ? m : rich,
              path.map(([x, y, z]) => [x, y, -z - 0.025]),
              0.04,
              [0, 0, -1],
              1,
            );
          }
          horn(p, rich, q(0.252, 0.462, -0.097), q(0.444, 0.595, -0.302), q(0.339, 0.844, -0.405), 0.062);
          quill(p, { ...m, field: m.shade }, q(0.232, 0.434, -0.114), q(0.604, 0.679, -0.337), 0.074, d, 2);
          quill(p, rich, q(0.116, 0.313, -0.211), q(0.552, 0.105, -0.371), 0.081, d);
          brooch(p, rich, d * 0.332, 0.449, 0.175, 0.06, 6);
          lace(p, m.core, [q(0.156, 0.347, 0.183), q(0.224, 0.432, 0.162), q(0.301, 0.486, 0.192)], 0.008);
        }
      }
      if (r === 4) {
        // 二重の光背。肩から上のみ透けた形で、敵の予告を隠さない。
        let cy = 0.645,
          cz = -0.49,
          R = 0.455;
        let gold = wood ? m.gold : finish(0xffc13a, 11),
          sun = wood ? m.core : light(0xffdc70),
          white = wood ? m.field : finish(0xffebbd, 12);
        halo(p, gold, 0, cy, cz, R, 0.014, low ? 40 : 64);
        halo(p, sun, 0, cy, cz, R - 0.021, 0.004, low ? 40 : 64);
        halo(p, m.rib, 0, cy, cz, R - 0.063, 0.006, low ? 40 : 64);
        for (let k = -10; k <= 10; k++) {
          let a = (k * PI) / 16,
            rad = (r, z) => [r * sin(a), cy + r * cos(a), cz + z];
          const major = k % 4 === 0;
          if (major) quill(p, { ...m, field: white, rib: gold }, rad(R - 0.069, 0), rad(R + 0.096, -0.012), 0.028, 1, 2);
          drop(p, k % 2 === 0 ? sun : gold, ...rad(R - 0.033, -0.023), 0.009, major ? 0.034 : 0.018, 0.008).rotation.z = -a;
        }
        for (let d of sides) {
          let q = (x, y, z) => [x * d, y, z];
          for (let i = 0; i < 8; i++) {
            const a = i / 7,
              x = 0.655 + 0.24 * sin(0.93 * PI * a + 0.22),
              y = 1.033 - 1.18 * a,
              z = -0.46 - 0.17 * a;
            let tip = q(x, y, z),
              root = q(0.128 + 0.02 * i, 0.36 - 0.018 * i, -0.228);
            quill(p, { ...m, field: i % 3 === 1 ? m.field : white, rib: gold }, root, tip, 0.092 - 0.004 * i, d, 2);
            const middle = mix(root, tip, 0.65);
            if (i % 2 === 0) {
              lace(p, sun, [mix(root, tip, 0.27), add(middle, [d, 0.42, 0], 0.034), mix(root, tip, 0.95)], 0.006);
              drop(p, m.core, ...mix(root, tip, 1.055), 0.012, 0.034, 0.011).rotation.z = -d * 0.33;
            }
            quill(
              p,
              { ...m, field: i % 2 === 0 ? gold : enamel, rib: white },
              q(0.143, 0.34 - 0.023 * i, -0.324),
              q(0.74 * x, 0.31 + 0.81 * (y - 0.31), z - 0.114),
              0.056,
              d,
              2,
            );
          }
          quill(p, { ...m, field: white }, q(0.126, 0.42, 0.085), q(0.398, 0.741, -0.148), 0.064, d, 2);
          quill(p, rich, q(0.228, 0.425, 0.096), q(0.531, 0.54, -0.126), 0.073, d, 2);
          lace(p, sun, [q(0.047, 0.285, 0.238), q(0.113, 0.347, 0.208), q(0.198, 0.41, 0.15)], 0.007);
        }
      }
    }
    if (slot === 3 && r >= 2) {
      for (let d of sides) {
        let u = j["hip" + d],
          q = (x, y, z) => [d * x, y, z],
          length = [0, 0, 0.241, 0.303, 0.369][r];
        for (let i = 0; i < r - 1; i++) {
          let x = 0.118 + 0.028 * i,
            y = -0.037 - 0.044 * i;
          let tab = [
            q(0.025, y, 0.148),
            q(x + 0.011, y + 0.021, 0.115),
            q(x + 0.074, y - 0.084, 0.082),
            q(x + 0.101, y - length, 0.071),
            q(0.052 + i * 0.026, y - length * 0.64, 0.144),
          ];
          plaque(u, i % 2 ? m : rich, tab, 0.023, [d * 0.38, 0, 0.94], 2);
        }
        if (r === 4) quill(u, { ...m, field: m.rib }, q(0.066, 0.002, 0.11), q(0.219, -0.413, 0.147), 0.039, d, 2);
      }
    }
    if (slot === 4 && r > 1)
      for (let d of sides) {
        let u = j["knee" + d];
        quill(u, rich, [0.059 * d, -0.274, 0.025], [d * (0.071 + 0.033 * r), -0.047, -0.084], 0.036, d, 2);
        if (r === 4) quill(u, { ...m, field: m.gold }, [d * 0.052, -0.279, 0.024], [d * 0.223, -0.155, -0.074], 0.025, d, 1);
      }
    if (slot === 5 && r > 1) {
      for (let d of sides) {
        lace(
          p,
          m.rib,
          [
            [d * 0.15, 0.491, 0.099],
            [d * 0.119, 0.447, 0.161],
            [d * 0.051, 0.404, 0.22],
            [0, 0.388, 0.238],
          ],
          0.007,
        );
        for (let i = 0; i < r - 1; i++)
          drop(p, m.core, d * (0.043 + 0.037 * i), 0.397 + i * 0.023, 0.238 - 0.013 * i, 0.012, 0.021, 0.011);
      }
    }
  }
  // 外縁の伝説胴は8つの遺跡の意匠。肩を覆う範囲と背中の輪郭を地方ごとに変える。
  function heraldry12(j, m, id) {
    let p = j.rig;
    const plate = { ...m, field: m.shade },
      bright = { ...m, field: m.rib };
    if (id === 1 || id === 2 || id === 5 || id === 7) {
      let size = [0, 0.55, 0.57, 0, 0, 0.4, 0, 0.46][id];
      halo(p, m.rib, 0, 0.61, -0.421, size, 0.017, 56);
      halo(p, m.core, 0, 0.61, -0.42, size - 0.03, 0.005, 56);
      if (id === 1) {
        for (let k of sides) halo(p, m.gold, 0, 0.63, -0.47, 0.728, 0.011, 56).rotation.set(1.22, 0.33, k * 0.73);
      } else if (id === 2) {
        for (let i = -8; i <= 8; i++) {
          let a = (i * PI) / 14,
            y = i % 2 ? 0.68 : 0.815;
          quill(
            p,
            bright,
            [0.54 * sin(a), 0.61 + 0.54 * cos(a), -0.421],
            [y * sin(a), 0.61 + y * cos(a), -0.452],
            i % 2 ? 0.024 : 0.046,
            1,
            2,
          );
        }
      } else if (id === 7) {
        for (let i = 0; i < 17; i++) {
          let a = (i * PI) / 11 - 0.38;
          drop(p, m.core, 0.54 * cos(a), 0.61 + 0.54 * sin(a), -0.42, 0.017, 0.031, 0.016).rotation.z = a;
        }
      }
    }
    for (let d of sides) {
      const q = (x, y, z = -0.365) => [d * x, y, z],
        base = q(0.178, 0.401, -0.156);
      if (id === 3) {
        horn(p, m, base, q(0.603, 0.729), q(0.397, 1.196), 0.054);
        for (let k = 0; k < 4; k++) {
          let a = q(0.335 + 0.047 * k, 0.53 + 0.117 * k);
          horn(p, k % 2 ? m : plate, a, q(0.681, 0.7 + 0.1 * k), q(0.595 + 0.067 * k, 0.899 + 0.104 * k), 0.026);
          quill(p, m, q(0.33, 0.504 + 0.094 * k), q(0.749 - 0.034 * k, 0.511 + 0.142 * k), 0.065, d, 2);
          drop(p, m.core, ...q(0.593, 0.876 + 0.09 * k), 0.018, 0.034, 0.015);
        }
      } else if (id === 6) {
        horn(p, plate, base, q(0.789, 0.554), q(0.641, 1.14, -0.66), 0.159);
        horn(p, m, q(0.256, 0.394, -0.03), q(0.583, 0.643, -0.09), q(0.445, 0.93), 0.096);
        for (let k = 0; k < 4; k++)
          quill(p, k % 2 ? plate : m, q(0.21, 0.389 - k * 0.05, -0.15), q(0.737 - k * 0.032, 0.569 - 0.174 * k), 0.11, d, 2);
      } else if (id === 4) {
        for (let k = 0; k < 4; k++) {
          let a = q(0.51, 0.78 - 0.21 * k, -0.309);
          quill(p, plate, base, a, 0.118, d, 2);
          quill(p, bright, a, q(0.674, 0.83 - 0.21 * k), 0.044, d);
        }
      } else {
        let n = [6, 4, 7, 0, 0, 5, 0, 6][id];
        for (let k = 0; k < n; k++) {
          let f = k / (n - 1);
          let b =
            id === 0
              ? q(0.302 + 0.5 * f, 1.24 - 0.76 * f + (k % 2) * 0.19, -0.25 - f * 0.27)
              : id === 1
                ? q(0.547 + 0.19 * sin(PI * f), 0.88 - 0.98 * f, -0.36)
                : id === 2
                  ? q(0.58 + 0.36 * sin(PI * f), 0.93 - 1.24 * f, -0.45)
                  : id === 5
                    ? q(0.41 + 0.303 * sin(PI * f), 0.962 - 1.18 * f, -0.406)
                    : q(0.36 + 0.371 * sin(PI * f), 1.047 - 1.208 * f, -0.569);
          let root = q(0.12 + 0.13 * f, 0.336 - 0.2 * f, -0.24);
          quill(p, k % 3 === 0 ? bright : k % 3 === 1 ? m : plate, root, b, id === 0 ? 0.055 : id === 5 ? 0.14 : 0.082, d, 2);
          if (id === 0) quill(p, { ...m, field: m.core }, mix(root, b, 0.42), b, 0.023, d, 1);
          drop(p, m.core, ...mix(root, b, 1.054), 0.016, id === 7 ? 0.027 : 0.044, 0.012).rotation.z = -d * 0.51;
        }
      }
      quill(p, m, q(0.145, 0.43, 0.09), q(0.448, 0.582, 0.058), 0.069, d, 2);
      brooch(p, m, d * 0.266, 0.462, 0.157, 0.044, 6);
    }
  }
  function enamels12(m, s) {
    m.rib = finish(s[8], 11);
    m.gold = finish(tinted(s[8], 0xfff6e7, 0.37), 11);
    m.field = finish(s[6], 13);
    m.shade = finish(tinted(s[7], 0x111324, 0.4), 12);
    m.core = light(s[9]);
  }
  // 一本ずつ稜線を立てた表裏のある浮彫。描画前に既存の部位メッシュへ結合。
  function crest152(node,m,q,d,x,y,z,size,rotation=0,lean=0){
    const C=cos(rotation),S=sin(rotation);
    const point=(u,v,w)=>[x+d*size*(C*u-S*v),y+size*(S*u+C*v),z+size*(w+u*lean)];
    let i=0;
    for(const line of Herald152.strokes(q)){
      const body=i%2?m.field:m.base, edge=i%3?m.rib:m.gold;
      let last;
      for(let k=0;k<line.length;k++){
        const [u,v,r0]=line[k],r=Math.max(.002,r0),a=line[Math.max(0,k-1)],b=line[Math.min(line.length-1,k+1)],
          angle=Math.atan2(b[1]-a[1],b[0]-a[0]),du=-sin(angle)*r,dv=cos(angle)*r;
        const ring=[point(u+du,v+dv,0),point(u,v,.64*r),point(u-du,v-dv,0),point(u,v,-.63*r)];
        if(d<0)ring.reverse();
        if(last){
          for(let l=0;l<4;l++){
            const j=(l+1)%4,material=l%2?body:edge;
            tri(node,material,last[l],ring[l],ring[j]);
            tri(node,material,last[l],ring[j],last[j]);
          }
        }
        if(!k||k===line.length-1){
          for(let l=1;l<3;l++)tri(node,m.rib,ring[0],ring[k?l:l+1],ring[k?l+1:l]);
        }
        last=ring;
      }
      i++;
    }
  }
  function device152(j,m,code,r,slot){
    const q=Herald152.look(code),s=[.45,.6,.8,.93,1][r];
    for(const d of sides){
      if(slot===1)crest152(j.head,m,q,d,d*.105,.095,.036,.174*s,.45,-.36);
      if(slot===2){
        crest152(j.rig,m,q,d,d*.234,.422,.049,.215*s,.18,-.4);
        if(r>=2 && !(r===4 && ["sun","wing"].includes(q.family)))crest152(j.rig,m,q,d,d*.068,.32,-.22,(r===4?.66:r===3?.47:.32),.07,-.46);
      }
      if(slot===3)crest152(j["knee"+d],m,q,d,d*.042,-.05,.084,.103*s,.1,-.35);
      if(slot===4)crest152(j["foot"+d],m,q,d,d*.05,.044,-.02,.094*s,.51,-.6);
      if(slot===5)crest152(j.rig,m,q,d,0,.392,.243,.106*s,0,-.12);
    }
  }
  function armor(j, slot, code, r, s) {
    if (!code) return;
    const serial=code;code=Herald152.unpack(code).base;
    const m = palette(s, r, s[1] === "bark" || code === 2);
    if (code !== 2 && r === 3 && ["fire","horn"].includes(Herald152.look(serial).family)) {
      m.field = finish(tinted(s[6], 0x99081b, 0.43), 13);
      m.rib = finish(0xef783c, 11);
      m.gold = finish(0xffbd65, 11);
    }
    if (code !== 2 && r === 4) {
      m.rib = finish(0xffbf4f, 11);
      m.gold = finish(0xffeda7, 11);
    }
    const outer = code >= 140 && code < 164;
    if (outer) enamels12(m, s);
    if (outer && slot === 2 && r === 4) heraldry12(j, m, setList[32 + code - 140].rim);
    else {
      const f=Herald152.look(serial).family;
      // 金翼と二重光背は日輪・天空系、赤い大角は魔神系の意匠だけに残す。
      if(r<=2 || (r===4 && ["sun","wing"].includes(f)) || (r===3 && f==="horn"))
        insignia(j,slot,r,m,s);
      else if(slot===2)insignia(j,slot,2,m,s);
    }
    device152(j,m,serial,r,slot);
    if (slot === 1 && r > 0) crown(j.head, m, r, s[0]);
    if (slot === 2) {
      breast(j, m, r, s[1]);
      mantle(j.rig, m, r, code, "wings");
    }
    if (slot === 3 || slot === 4) for (let d of sides) legs(j, m, d, r, slot);
    if (slot === 5 && r > 0) {
      // 背中側にも見える飾り鎖。別部位の装備に依存しない。
      for (let d of sides) {
        let a = [d * 0.116, 0.462, -0.164],
          b = [d * 0.198, 0.425, -0.177];
        if (r >= 2) bossStud(j.rig, m, ...a, 0.012);
        if (r >= 3) lace(j.rig, m.rib, [a, [d * 0.19, 0.382, -0.2], b], 0.005);
        if (r >= 4)
          for (let i = 0; i < 4; i++)
            drop(j.rig, m.core, d * (0.126 + i * 0.024), 0.417 - 0.044 * sin(i * 1.03), -0.213, 0.007, 0.014, 0.007);
      }
      if (r >= 2) kite(j.rig, m, 0, 0.427, 0.236, 0.022, 0.049, 0.014);
      if (r >= 4) drop(j.rig, m.core, 0, 0.422, 0.251, 0.009, 0.023, 0.008);
    }
    flush();
  }

  // 武器の正面をXY平面で造形し、持ち手のZ軸へ向きを戻す。
  // 軸の長さは変えず、レア度に応じて鎬、彫り、石座や透かし鍔を増やす。
  function weapon(g, type, code, r, s, wood = false) {
    const design=Herald152.look(code),axe=design.axe;
    let m = palette(s, r, wood);
    if (!wood && r === 3) {
      m.rib = finish(0xd84821, 11);
      m.field = finish(0x7e1222, 13);
      m.core = light(0xff4b1f);
    }
    if (!wood && r === 4) {
      m.field = finish(tinted(s[6], 0xffe1a0, 0.49), 13);
      m.rib = finish(0xffc441, 11);
    }
    if (code >= 140 && code < 164) enamels12(m, s);
    const ring = (z, w, h = 0.015, mm = m.rib) => rod(g, mm, [0, 0, z - h], [0, 0, z + h], w, w * 0.96, 10);
    if (![3, 5, 7, 9].includes(type)) {
      if (r > 0 || wood)
        for (let i = 0; i < 6; i++) ring(-0.086 + i * 0.033, 0.027 + (axe ? 0.01 : 0), 0.0034, i % 2 ? m.wire : m.rib);
      if (!wood) {
        let cap = axe
          ? -0.307
          : type === 1 || type === 4
            ? -0.78
            : type === 6
              ? -0.91
              : type === 8
                ? -0.266
                : type === 2
                  ? -0.13
                  : -0.18;
        ring(cap, 0.036 + 0.002 * r);
        drop(g, m.rib, 0, 0, cap - 0.048, 0.044, 0.044, 0.078);
        if (r >= 2) drop(g, m.core, 0, 0, cap - 0.088, 0.022, 0.022, 0.053);
      }
    }
    for (let side of sides) {
      let p = group(g);
      p.quaternion.setFromAxisAngle(V(1, 1, 1).normalize(), TAU / 3);
      p.scale.z = side;
      if(code && side===1){
        const [x,y,z,size,rot]=axe?[.18,.76,.07,.26,.36]:[
          [.032,.153,.014,.31,.21],[.026,.84,.008,.31,.22],[.02,.107,.012,.178,.12],[.21,.019,0,.215,.55],
          [.088,.879,.017,.26,.38],[.041,.032,.018,.127,.5],[.026,.94,.015,.25,.38],[0,.226,0,.18,.06],
          [.117,.668,.037,.24,.15],[.153,.21,.017,.18,.37]
        ][type];
        for(const d of sides)crest152(p,m,design,d,x*d,y,z,size*(.68+.095*r),rot);
      }
      if (!code && !wood && r >= 3 && (axe || ![0, 2, 6].includes(type))) {
        let [x, y, radius, b] = axe
          ? [0, 0.707, 0.235, 0.083]
          : [
              [0, 0, 0, 0],
              [0, 0.88, 0.217, 0.04],
              null,
              [0, 0.067, 0.119, 0.037],
              [0, 0.875, 0.234, 0.058],
              [0, 0.055, 0.125, 0.079],
              null,
              [0, 0.25, 0.181, 0.048],
              [0, 0.663, 0.21, 0.128],
              [0, 0.139, 0.215, 0.041],
            ][type];
        if (r === 4) {
          halo(p, m.rib, x, y, b, radius, 0.01, 28);
          for (let i = 0; i < 10; i++) {
            let angle = (TAU * i) / 10;
            const pt = (k) => [x + k * radius * sin(angle), y + k * radius * cos(angle), b + 0.001];
            quill(p, { ...m, field: i % 2 ? m.gold : m.core }, pt(0.874), pt(i % 2 === 1 ? 1.46 : 1.24), radius * 0.099, 1);
          }
        } else
          for (let d of sides) {
            quill(
              p,
              m,
              [d * radius * 0.51, y - 0.7 * radius, b],
              [d * radius * 1.39, y + 0.56 * radius, b - 0.038],
              radius * 0.24,
              d,
              2,
            );
            drop(p, m.core, d * radius * 0.9, y, b + 0.038, 0.015, 0.04, 0.014);
          }
      }
      if (axe) {
        // 両面の月刃。切先の肉厚を根元の四分の一まで落とす。
        for (let d of sides) {
          const q = (x, y, z) => [x * d, y, z];
          const pts = [
            q(0.018, 0.575, 0.033),
            q(0.12, 0.566, 0.031),
            q(0.202, 0.481, 0.026),
            q(0.237, 0.402, 0.01),
            q(0.317, 0.471, 0.002),
            q(0.371, 0.582, 0.002),
            q(0.392, 0.711, 0.002),
            q(0.367, 0.858, 0.002),
            q(0.283, 1.001, 0.002),
            q(0.239, 1.04, 0.002),
            q(0.202, 0.91, 0.022),
            q(0.132, 0.821, 0.036),
            q(0.02, 0.797, 0.039),
          ];
          // 月刃、鉤刃、鋸刃、片刃の切り欠き
          const profile=design.count%3;
          if(profile===0){pts[3][1]+=.16;pts[5][0]*=.78;pts[8][0]*=1.25}
          if(profile===1){pts[6][0]*=.75;pts[3][0]*=1.38;pts[10][1]+=.13}
          if(design.family==="fire" || design.family==="bolt"){pts[5][0]*=.68;pts[7][0]*=.68}
          if(design.family==="leaf" || design.family==="wave")for(const v of pts)if(d<0)v[0]*=.39;
          const inset = pts.map((a) => mix(a, q(0.219, 0.697, 0.071), 0.15));
          band(p, finish(r < 2 ? 0x9199a7 : 0xe4f1ff, 11), pts, inset);
          for (let i = 0; i < pts.length; i++) tri(p, m.base, pts[i], pts[(i + 1) % pts.length], q(0.21, 0.698, 0));
          plaque(p, m, inset, 0.027, front, r >= 2 ? 2 : r);
          if (r > 0) {
            lace(p, m.rib, [q(0.061, 0.656, 0.068), q(0.207, 0.634, 0.069), q(0.274, 0.544, 0.05), q(0.297, 0.511, 0.046)], 0.008);
            lace(p, m.rib, [q(0.067, 0.734, 0.068), q(0.189, 0.768, 0.068), q(0.233, 0.848, 0.065), q(0.259, 0.925, 0.041)], 0.008);
          }
          if (r >= 2) {
            quill(p, m, q(0.063, 0.694, 0.08), q(0.342, 0.719, 0.046), 0.039, d, 2);
            for (let i = 0; i < r; i++)
              drop(p, i % 2 ? m.gold : m.core, d * (0.118 + 0.046 * i), 0.704, 0.103 - i * 0.009, 0.013, 0.023, 0.006);
          }
          if (r >= 3)
            for (let i = 0; i < 5; i++) {
              let t = i * 0.42 - 0.84;
              drop(p, m.gold, d * (0.169 + 0.159 * cos(t)), 0.711 + 0.239 * sin(t), 0.044, 0.009, 0.015, 0.006).rotation.z = -d * t;
            }
        }
        brooch(p, m, 0, 0.7, 0.083, 0.063 + 0.005 * r, 8);
        kite(p, m, 0, 0.881, 0.037, 0.058, 0.163, 0.027, 2);
      } else if (type === 0 || type === 6 || type === 2) {
        let spear = type === 6,
          dagger = type === 2,
          z = spear ? 0.946 : dagger ? 0.099 : 0.143;
        let L = spear ? 0.36 + r * 0.03 : dagger ? 0.395 + r * 0.02 : wood ? 0.82 : 0.86 + r * 0.03;
        let w = spear ? [0.044, 0.058, 0.072, 0.085, 0.098][r] : dagger ? 0.04 : [0.042, 0.054, 0.067, 0.081, 0.084][r];
        let h = spear ? 0.027 : dagger ? 0.016 : 0.022;
        if (!wood && !dagger) {
          // 研磨した両刃と中央の樋。刃先に向けて細くする。
          for (let d of sides) {
            let last;
            for (let [v, f] of Herald152.blade(design)) {
              let row = [
                [0, h * 0.81],
                [0.21, h],
                [0.66, h * 0.6],
                [1, 0.001],
              ].map(([x, b]) => [x * f * w * d, z + L * v, b * f]);
              if (last)
                for (let i = 0; i < 3; i++) {
                  let mt =
                    i === 0
                      ? r >= 3
                        ? m.core
                        : r > 1
                          ? m.shade
                          : m.base
                      : i === 1
                        ? r >= 3
                          ? m.field
                          : finish(tinted(s[6], 0x8496b6, 0.5), 2)
                        : r === 3
                          ? finish(0xf55029, 11)
                          : r === 4
                            ? finish(0xffcf5c, 11)
                            : finish(0xe8f3ff, 11);
                  tri(p, mt, last[i], row[i], row[i + 1]);
                  tri(p, mt, last[i], row[i + 1], last[i + 1]);
                }
              last = row;
            }
          }
          if (r > 0)
            lace(
              p,
              r >= 3 ? m.core : m.rib,
              [
                [0, z + 0.02, h],
                [0, z + 0.28 * L, h],
                [0, z + 0.75 * L, h * 0.7],
              ],
              r === 4 ? 0.006 : 0.003,
            );
          if (r >= 2)
            for (let k = 0; k < r; k++) {
              let u = 0.22 + 0.1 * k;
              drop(p, k % 2 ? m.core : m.gold, 0, z + u * L, h * (1.14 - 0.42 * u), 0.012, 0.027, 0.004);
            }
        }
        let size = spear ? 0.145 : dagger ? 0.078 : wood ? 0.134 : 0.114 + 0.017 * r,
          depth = wood ? 0.031 : 0.036;
        if (wood) {
          for (let i = 0; i < 3; i++) bossStud(p, m, 0.033 * (i - 1), z - 0.015, depth, 0.005);
        } else
          for (let d of sides) {
            let q = (x, y, b) => [size * x * d, z + size * y, depth * b];
            let path = [
              q(0, 0.07, 1.3),
              q(0.43, 0.194, 1),
              q(0.96, 0.53, 0.56),
              q(0.91, 0.087, 0.81),
              q(0.66, -0.101, 1),
              q(0.14, -0.159, 1.18),
            ];
            plaque(p, m, path, 0.021, front, r > 1 ? 2 : 1);
            if (r >= 2) quill(p, m, q(0.05, 0.03, 1.05), q(0.53, 0.88, 0.68), size * 0.126, d, 2);
            if (r >= 3) quill(p, { ...m, field: m.rib }, q(0.07, 0.12, 1), q(0.86, 1.22, 0.47), size * 0.139, d, 1);
            if (r >= 4) {
              quill(p, m, q(0.29, 0.03, 1.1), q(1.18, -0.36, 0.5), size * 0.13, -d, 2);
              quill(p, m, q(0.1, 0.27, 1.09), q(0.27, 1.65, 0.54), size * 0.101, d);
            }
          }
        if (!wood && r >= 2) {
          for (let d of sides) {
            const q = (x, t, b) => [d * x * w, z + L * t, b * h];
            if (r === 2) quill(p, m, q(0.6, 0.05, 0.86), q(1.73, 0.34, 0.36), w * 0.32, d, 2);
            if (r === 3)
              for (let i = 0; i < 3; i++) {
                quill(p, m, q(0.51, 0.065 + i * 0.14, 0.84), q(1.87 - i * 0.27, 0.307 + i * 0.143, 0.32), w * 0.36, d, 2);
                lace(
                  p,
                  m.core,
                  [
                    q(0.67, 0.16 + i * 0.137, 1.13),
                    q(1.19 - i * 0.14, 0.235 + i * 0.134, 0.95),
                    q(1.8 - i * 0.27, 0.295 + i * 0.144, 0.45),
                  ],
                  0.0038,
                );
              }
            if (r === 4) {
              for (let i = 0; i < 3; i++)
                quill(
                  p,
                  { ...m, field: i === 1 ? m.core : m.gold },
                  q(0.49, 0.02, 0.85),
                  q(2.5 - i * 0.51, 0.18 + i * 0.14, 0.29),
                  w * 0.32,
                  d,
                  2,
                );
              quill(p, m, q(0.63, 0.52, 0.86), q(1.42, 0.81, 0.13), w * 0.23, d);
              drop(p, m.core, ...q(1.12, 0.463, 1.22), 0.011, 0.036, 0.008);
            }
          }
          if (r === 4) {
            halo(p, m.rib, 0, z + 0.059, h + 0.02, 1.68 * w, 0.008, 28);
            kite(p, m, 0, z + L * 0.719, h, 0.43 * w, 0.13 * L, 0.012, 2);
            drop(p, m.core, 0, z + L * 0.72, h + 0.015, w * 0.18, L * 0.062, 0.007);
          }
        }
        if (!wood) brooch(p, m, 0, z + 0.011, 0.056, dagger ? 0.023 : 0.029 + 0.005 * r, 6);
      } else if (type === 1 || type === 4) {
        if (!wood) {
          let staff = type === 1;
          for (let d of sides) {
            for (let i = 0; i < r; i++) {
              let a = 0.31 + i * 0.43;
              quill(
                p,
                i % 2 ? { ...m, field: m.rib } : m,
                [d * 0.051, 0.701, 0.05],
                [d * (0.066 + 0.147 * sin(a)), 0.851 + 0.29 * cos(a), 0.017],
                0.029,
                d,
                2,
              );
            }
            if (staff)
              lace(
                p,
                m.gold,
                [
                  [d * 0.035, 0.751, 0.078],
                  [d * 0.131, 0.911, 0.036],
                  [d * 0.076, 1.069, 0.016],
                ],
                0.008,
              );
          }
          if (r >= 1) halo(p, m.rib, 0, 0.884, 0.062, 0.146, 0.006, 28);
          if (r >= 2)
            for (let k = 0; k < 6 + 2 * r; k++) {
              let a = (TAU * k) / (6 + 2 * r);
              drop(
                p,
                k % 2 ? m.gold : m.core,
                0.15 * sin(a),
                0.884 + 0.15 * cos(a),
                0.067,
                0.009,
                k % 2 ? 0.032 : 0.018,
                0.009,
              ).rotation.z = -a;
            }
          if (r >= 3) kite(p, m, 0, 1.103, 0.033, 0.033, 0.094, 0.015, 2);
        }
        brooch(p, m, 0, 0.673, 0.039, 0.03 + r * 0.003, 4);
      } else if (type === 3) {
        for (let d of sides) {
          let pts = [
            [-0.102, d * 0.568, 0.006],
            [-0.002, d * 0.448, 0.016],
            [0.1, d * 0.269, 0.031],
            [0.077, d * 0.073, 0.029],
            [0.002, d * 0.172, 0.024],
            [-0.045, d * 0.424, 0.015],
          ];
          plaque(p, m, pts, 0.018, front, r > 1 ? 2 : 1);
          if (r >= 2)
            for (let k = 0; k < r; k++)
              quill(
                p,
                m,
                [0.008, d * (0.138 + k * 0.067), 0.037],
                [0.173 - k * 0.039, d * (0.293 + k * 0.086), 0.009],
                0.024,
                d,
                2,
              );
          if (r >= 3) brooch(p, m, 0, d * 0.357, 0.046, 0.023, 6);
        }
        brooch(p, m, 0.059, 0, 0.031, 0.032, 6);
      } else if (type === 5) {
        plaque(
          p,
          m,
          [
            [-0.083, -0.086, 0.048],
            [0, -0.124, 0.039],
            [0.086, -0.092, 0.043],
            [0.092, 0.061, 0.06],
            [0, 0.109, 0.086],
            [-0.092, 0.063, 0.06],
          ],
          0.036,
          front,
          r > 1 ? 2 : 1,
        );
        if (r > 0) brooch(p, m, 0, 0.012, 0.102, 0.03 + r * 0.005, 6);
        if (r > 1)
          for (let i = 0; i < r; i++)
            quill(p, m, [-0.027 + i * 0.024, -0.063, 0.087], [-0.185 + i * 0.063, -0.21, 0.057], 0.019, 1, 1);
      } else if (type === 7) {
        if (side === 1)
          for (let d of sides)
            lace(
              g,
              m.rib,
              [
                [d * 0.022, 0.007, 0.002],
                [d * 0.146, 0.026, 0.003],
                [d * 0.15, 0.028, 0.209],
                [d * 0.014, 0.003, 0.207],
              ],
              0.005,
            );
        if (r > 0) halo(p, m.rib, 0, 0.248, 0.012, 0.088 + r * 0.012, 0.006, 24);
        if (r >= 2)
          for (let d of sides)
            for (let i = 0; i < r; i++)
              quill(p, m, [d * 0.04, 0.19, 0.03], [d * (0.079 + 0.039 * i), 0.357 - 0.046 * i, 0.059], 0.021, d, 1);
      } else if (type === 8) {
        for (let d of sides) {
          plaque(
            p,
            m,
            [
              [0, 0.773, 0.079],
              [d * 0.22, 0.789, 0.081],
              [d * 0.22, 0.55, 0.081],
              [0, 0.554, 0.079],
            ],
            0.024,
            front,
            r > 1 ? 2 : 1,
          );
          for (let k = 0; k < r; k++) kite(p, m, d * (0.088 + 0.031 * k), 0.663, 0.105, 0.018, 0.063, 0.011);
        }
        brooch(p, m, 0, 0.661, 0.109, 0.052 + 0.005 * r, 8);
      } else if (type === 9) {
        brooch(p, m, 0, -0.048, 0.044, 0.043 + 0.004 * r, 8);
        for (let d of sides) {
          quill(p, m, [0, -0.121, 0.012], [d * 0.195, -0.007, 0.016], 0.049, d, 2);
          if (r)
            for (let k = 0; k < r; k++)
              quill(p, m, [d * 0.162, 0.008 + 0.028 * k, 0.019], [d * (0.32 - 0.024 * k), 0.134 + 0.053 * k, 0.044], 0.023, d, 1);
          if (r > 2) brooch(p, m, d * 0.184, 0.306, 0.027, 0.025, 4);
        }
      }
    }
    flush();
  }

  // ボスの造形。飛び道具や予告に見えないよう、発光部を装甲・冠の近くにまとめる。
  const lordColors = [
    [0x4d82ac, 0x17324b, 0xe2f8ff, 0x99ffff],
    [0x574266, 0x181025, 0xc9a2ff, 0xff659d],
    [0x264477, 0x122048, 0xf9de8c, 0xffefa0],
    [0x67602a, 0x4a2b1b, 0xebac51, 0xc4ff77],
    [0x87362a, 0x42251a, 0xc79b61, 0xff5a26],
    [0x246064, 0x3e1454, 0xfaac37, 0x48faff],
    [0x175a4a, 0x382c28, 0xbbdc75, 0xe8ff41],
    [0x541720, 0x2c0b0c, 0xff4c21, 0xff9626],
    [0x543361, 0x151125, 0xdeaafa, 0xff9def],
    [0x581929, 0x190e15, 0xc7673b, 0xff3731],
    [0x30263c, 0x171521, 0xe2e3ea, 0xffddc8],
    [0x352457, 0x150f27, 0xa3b7ff, 0x9adfff],
    [0x402563, 0x130d23, 0xd5a66e, 0xde85ff],
  ];
  function royal(id) {
    let s = lordColors[id],
      m = palette(s, 4, id === 3);
    if (id !== 3) m.rib = finish(s[2], 11);
    else {
      m.core = light(s[3]);
      m.field = finish(0x645331, 10);
    }
    if ([0, 1, 8, 10, 11].includes(id)) m.gold = finish(0xeef2ff, 11);
    return m;
  }
  function dial(p, m, h, z, r, n, inner = false) {
    const o = group(p, 0, h, z);
    o.name = "astral";
    for (let k of [1, 0.913]) halo(o, k === 1 ? m.rib : m.base, 0, 0, 0, k * r, k === 1 ? 0.011 : 0.021, low ? 32 : 64);
    if (!low) halo(o, m.gold, 0, 0, 0.012, 0.88 * r, 0.0035, 60);
    for (let i = 0; i < n; i++) {
      let a = (i * TAU) / n,
        u = sin(a),
        v = cos(a);
      let l = i % 3 === 0 ? 0.16 : 0.052;
      drop(o, i % 3 === 0 ? m.core : m.gold, 0.962 * r * u, 0.962 * r * v, 0.017, 0.023 * r, l * r, 0.009).rotation.z = -a;
      if (i % 3 === 0) {
        let pos = (x, y) => [r * (x * v + y * u), r * (y * v - x * u), 0.007];
        plaque(o, m, [pos(-0.066, 1), pos(0, inner ? 1.15 : 1.32), pos(0.066, 1), pos(0, 0.98)], 0.013);
      }
    }
  }
  // 角を先端へ向けて細く刻み、根元に覆輪を添える。
  function horn(p, m, a, b, c, w, steps = 9) {
    const curve = (t) => mix(mix(a, b, t), mix(b, c, t), t);
    const path = Array.from({ length: steps + 1 }, (_, i) => [
      ...curve(i / steps),
      w * (1 - (i / steps) * 0.99) * (i % 2 ? 0.84 : 1),
    ]);
    sweep(p, m.field, path, low ? 6 : 10);
    for (let k of [0.07, 0.19, 0.36, 0.61])
      sweep(
        p,
        k === 0.19 ? m.gold : m.rib,
        [
          [...curve(k), w * (1.09 - k)],
          [...curve(k + 0.042), w * (1.08 - k)],
        ],
        8,
      );
  }
  function warlord(o, e, m) {
    let id = e.zone,
      j = {};
    for (let key of ["head", "rig", "prop", "arm1", "arm-1", "elbow1", "elbow-1", "knee1", "knee-1", "hip1", "hip-1"])
      j[key] = o.getObjectByName(key);
    let { rig: p, head: h, prop: w } = j;
    let gob = id === 4,
      sage = id === 8,
      imp = id === 5;
    let full = [7, 11, 12].includes(id);
    if ([4, 11, 12].includes(id)) {
      // 背面の布をひだのある多層の輪郭にする
      const path = (u, v) => {
        let x = u * 2 - 1;
        return [
          x * (0.226 + 0.247 * v),
          0.503 - v * (1.31 - 0.152 * x * x + 0.064 * cos(x * 10)),
          -0.208 - 0.17 * v + 0.049 * sin(x * 16) * (0.3 + v) + x * x * 0.06,
        ];
      };
      Sculpt.grid(p, m.cloth, 42, 11, path);
      for (let i = 0; i < 2; i++)
        lace(
          p,
          m.rib,
          Array.from({ length: 32 }, (_, j) => path(j / 31, 0.955 - 0.032 * i)),
          0.006,
        );
      for (let d of sides)
        lace(
          p,
          m.rib,
          Array.from({ length: 11 }, (_, j) => path(d < 0 ? 0 : 1, j / 10)),
          0.007,
        );
    }
    if (!sage && !imp)
      for (let d of sides) {
        let k = j["knee" + d],
          a = j["elbow" + d],
          q = (x, y, z) => [d * x, y, z];
        plaque(
          k,
          m,
          [
            q(0.076, -0.044, 0.078),
            q(-0.075, -0.044, 0.078),
            q(-0.057, -0.251, 0.061),
            q(0, -0.393, 0.067),
            q(0.054, -0.271, 0.058),
          ],
          0.029,
          front,
          2,
        );
        kite(k, m, 0, -0.186, 0.102, 0.041, 0.131, 0.013);
        for (let i = 0; i < 3; i++) {
          let y = -0.34 - 0.024 * i,
            z = 0.04 + 0.039 * i;
          plaque(
            k,
            m,
            [
              q(-0.078, y - 0.014, z),
              q(0, y + 0.016, z - 0.025),
              q(0.078, y - 0.014, z),
              q(0.075, y - 0.036, z + 0.018),
              q(0, y - 0.024, z + 0.064),
              q(-0.075, y - 0.036, z + 0.018),
            ],
            0.023,
            [0, 0.89, 0.46],
          );
        }
        for (let i = 0; i < 4; i++) drop(a, m.rib, (i - 1.5) * 0.027, -0.304, 0.113, 0.017, 0.032, 0.016);
        kite(a, m, 0, -0.149, 0.099, 0.044, 0.139, 0.014);
      }
    if (id === 11) {
      const orbs = o.getObjectByName("orbs");
      // 五つの浮遊剣
      for (let i = 0; i < 5; i++) {
        let angle = (TAU * i) / 5,
          b = group(orbs, 1.04 * cos(angle), 0, 1.04 * sin(angle));
        b.rotation.y = 0.37 - angle;
        for (let f of sides) {
          let z = 0.029 * f;
          plaque(
            b,
            m,
            [
              [0, 0.871, z],
              [-0.081, 0.334, z],
              [-0.066, -0.062, z],
              [0, -0.159, z],
              [0.066, -0.062, z],
              [0.081, 0.334, z],
            ],
            0.024,
            [0, 0, f],
            2,
          );
          lace(
            b,
            m.core,
            [
              [0, 0.713, z * 1.41],
              [0, 0.306, z * 1.97],
              [0, 0.004, z * 1.53],
            ],
            0.009,
          );
        }
        for (let d of sides) quill(b, m, [0, -0.089, 0], [d * 0.221, 0.122, -0.018], 0.037, d);
        rod(b, m.rib, [0, -0.324, 0], [0, -0.068, 0], 0.019);
        drop(b, m.core, 0, -0.323, 0, 0.049, 0.075, 0.041);
      }
    }
    if (gob) {
      for (let i = 0; i < 3; i++) {
        let y = 0.372 - i * 0.116,
          z = 0.259 + 0.018 * sin((i * PI) / 2);
        plaque(
          p,
          { ...m, field: i === 1 ? m.base : m.field },
          [
            [-0.206, y, 0.219],
            [0, y + 0.026, z + 0.038],
            [0.206, y, 0.219],
            [0.226, y - 0.097, 0.199],
            [0, y - 0.154, z + 0.047],
            [-0.226, y - 0.097, 0.199],
          ],
          0.026,
          front,
          2,
        );
      }
      for (let d of sides) {
        legs(j, m, d, 2, 3);
        lace(
          p,
          m.rib,
          [
            [d * 0.191, 0.463, 0.16],
            [d * 0.154, 0.391, 0.271],
            [d * 0.027, 0.313, 0.33],
          ],
          0.014,
        );
      }
      crown(h, m, 2, "crown", true);
      brooch(p, m, 0, 0.196, 0.336, 0.077, 8);
      for (let d of sides) {
        shoulder(j["arm" + d], m, d, 2, true);
        for (let i = 0; i < 4; i++) {
          let x = 0.09 + 0.052 * i;
          horn(
            p,
            { ...m, field: finish(0xdac79e) },
            [d * x, 0.404 - 0.019 * i, 0.212],
            [d * (x + 0.013), 0.359 - 0.023 * i, 0.288],
            [d * (x + 0.02), 0.266 - 0.032 * i, 0.241],
            0.023,
          );
        }
        for (let i = 0; i < 3; i++)
          quill(
            h,
            m,
            [d * (0.035 + i * 0.038), 0.09, 0.119 - i * 0.019],
            [d * (0.065 + i * 0.057), 0.325 - i * 0.048, 0.04 - i * 0.022],
            0.031,
            d,
            2,
          );
      }
    } else {
      breast(j, m, sage || imp ? 2 : 4, "boss", true);
      crown(h, m, sage ? 2 : imp ? 3 : 4, full ? "full" : sage ? "hat" : imp ? "turban" : "crown", true);
      if (!sage && !imp) for (let d of sides) legs(j, m, d, 3, 3);
      if ([2, 5, 8, 10, 11, 12].includes(id))
        dial(p, m, 0.711, -0.48, id === 12 ? 0.77 : id === 5 ? 0.461 : 0.524, id === 12 ? 36 : 24, id === 8);
      if ([7, 11, 12].includes(id))
        for (let d of sides) {
          horn(
            h,
            m,
            [d * 0.091, 0.142, 0.027],
            [d * (id === 7 ? 0.53 : 0.367), 0.17, -0.16],
            [d * 0.267, id === 12 ? 0.535 : 0.468, -0.095],
            0.059,
          );
          for (let i = 0; i < 3; i++)
            quill(p, m, [d * 0.18, 0.422 - i * 0.037, -0.162], [d * (0.55 + i * 0.128), 0.961 - 0.154 * i, -0.29], 0.076, d, 2);
        }
      if (id === 12) {
        // 月冠の断片
        for (let d of sides)
          for (let i = 0; i < 5; i++) {
            let a = (i + 0.1) * 0.262;
            quill(
              p,
              m,
              [d * (0.34 + 0.083 * i), 0.533 - i * 0.016, -0.388],
              [d * (1.42 - 0.087 * i), 1.404 - 0.31 * i, -0.551],
              0.085,
              d,
              2,
            );
            drop(p, m.core, d * 1.23 * cos(a), 0.532 + 0.95 * sin(a), -0.38, 0.025, 0.071, 0.024).rotation.z = d * a;
          }
      }
      if (id === 8 || id === 5)
        for (let d of sides) {
          for (let i = 0; i < 3; i++) {
            let x = d * (0.192 + 0.048 * i),
              y = 0.015 - 0.073 * i;
            lace(
              h,
              m.rib,
              [
                [d * 0.1, 0.076, 0.08],
                [x, 0.114, 0.024],
                [x, y - 0.16, 0.028],
              ],
              0.004,
            );
            drop(h, m.core, x, y - 0.176, 0.025, 0.011, 0.029, 0.01);
          }
          if (id === 8)
            for (let i = 0; i < 4; i++)
              quill(
                p,
                { ...m, field: m.cloth },
                [d * (0.036 + 0.037 * i), -0.02, 0.204 - 0.019 * i],
                [d * (0.074 + 0.116 * i), -0.927 + 0.031 * i, 0.552 - 0.045 * i],
                0.081,
                d,
              );
          if (id === 5) horn(p, m, [d * 0.18, 0.451, -0.147], [d * 0.85, 0.415, -0.301], [d * 0.551, 1.089, -0.227], 0.058);
        }
      if (id === 2 || id === 10)
        for (let d of sides)
          for (let i = 0; i < 5; i++) {
            let k = i * 0.214;
            quill(
              p,
              { ...m, field: id === 2 ? finish(0xf7dc99, 11) : m.shade },
              [d * 0.12, 0.374, -0.177],
              [d * (0.216 + 0.682 * sin(k)), 0.519 + 0.682 * cos(k), -0.305],
              0.077,
              d,
              1,
            );
          }
    }
    // 浮遊剣の角度はまとめて回すため、1つの関節に結合する。
    if (id === 11) {
      flush();
      const orbit = o.getObjectByName("orbs");
      for (let child of orbit.children.slice()) if (child.isGroup) lift(orbit, child);
    }
    // 将の武器を既存の攻撃ボーンに固定する。
    if (w) {
      if (id === 4) {
        for (let d of sides) {
          quill(w, m, [0, 0.031 * d, 0.435], [0, 0.211 * d, 0.874], 0.074, d, 2);
          lace(
            w,
            m.gold,
            [
              [d * 0.097, 0.038, 0.523],
              [d * 0.137, 0.05, 0.72],
              [d * 0.154, 0.045, 0.91],
            ],
            0.009,
          );
        }
        for (let k = 0; k < 3; k++)
          rod(w, m.rib, [0, 0, 0.45 + k * 0.191], [0, 0, 0.491 + k * 0.191], 0.116 + 0.019 * k, 0.119 + 0.019 * k, 12);
        for (let i = 0; i < 7; i++) {
          let a = (TAU * i) / 7;
          horn(
            w,
            m,
            [0.095 * sin(a), 0.095 * cos(a), 0.61],
            [0.193 * sin(a), 0.193 * cos(a), 0.71],
            [0.241 * sin(a), 0.241 * cos(a), 0.917],
            0.044,
          );
        }
        drop(w, m.core, 0, 0, 0.91, 0.095, 0.099, 0.112);
      } else {
        let type = id === 8 ? 1 : 0;
        if (id === 12) {
          for (let obj of w.children.slice()) w.remove(obj);
          rod(w, m.shade, [0, 0, -0.34], [0, 0, 0.97], 0.039, 0.04, 10);
          for (let k = 0; k < 8; k++) rod(w, m.rib, [0, 0, -0.274 + k * 0.109], [0, 0, -0.251 + k * 0.109], 0.043, 0.043, 10);
        }
        weapon(w, type, id === 12 ? 135 : 7, 4, lordColors[id], false);
        if (!sage && id !== 12)
          for (let d of sides) {
            lace(
              w,
              m.rib,
              [
                [0, 0.045 * d, 0.214],
                [0, 0.1 * d, 0.534],
                [0, 0.063 * d, 1.002],
                [0, 0, 1.308],
              ],
              0.013,
            );
          }
        // 武器の平面部品も手の関節へまとめて余計な描画を省く。
        for (let child of w.children.slice()) if (child.isGroup) lift(w, child);
        w.rotation.y = id === 12 ? 0.51 : 0.29;
        w.rotation.z = 0.28;
      }
    }
  }
  function beasts(o, e, m) {
    let h = o.getObjectByName("head"),
      id = e.zone;
    if (!h) return;
    for (let d of sides) {
      let q = (x, y, z) => [d * x, y, z];
      if (id === 0) {
        // 氷のたてがみと鼻筋の面金
        let fur = finish(0xd8f0ff, 3),
          slate = finish(0x506682, 3);
        plaque(
          h,
          m,
          [
            q(0.029, 0.061, 0.215),
            q(0.084, 0.173, 0.168),
            q(0.248, 0.195, 0.027),
            q(0.174, 0.11, 0.159),
            q(0.134, 0.087, 0.225),
            q(0.084, 0.056, 0.231),
          ],
          0.022,
          front,
          2,
        );
        quill(h, m, q(0.062, 0.019, 0.228), q(0.191, 0.045, 0.192), 0.016, d);
        for (let i = 0; i < (low ? 9 : 18); i++) {
          let t = (i * 0.618) % 1,
            b = (i * 0.29) % 1;
          let start = q(0.079 + 0.203 * t, 0.968 + 0.023 * b, 0.723 - 0.19 * t * t);
          Sculpt.tuft(
            o,
            i % 4 === 0 ? slate : fur,
            start,
            q(0.111 + 0.292 * t, 0.598 + 0.125 * b, 0.838 - 0.294 * t * t),
            0.064,
            0.029,
            0.51,
            5,
          );
        }
        for (let i = 0; i < 3; i++) {
          let k = o.getObjectByName(d < 0 ? "leg0" : "leg1"),
            y = -0.231 - i * 0.125;
          plaque(
            k,
            m,
            [
              q(-0.083, y, 0.036),
              q(0, y + 0.059, 0.073),
              q(0.089, y, 0.032),
              q(0.072, y - 0.092, 0.047),
              q(0, y - 0.169, 0.098),
              q(-0.063, y - 0.103, 0.045),
            ],
            0.026,
            front,
            i === 0 ? 2 : 1,
          );
          if (!i) brooch(k, m, 0, y - 0.032, 0.105, 0.032, 4);
        }
        quill(h, m, q(0.001, 0.093, 0.204), q(0.173, 0.317, 0.016), 0.048, d, 2);
        for (let i = 0; i < 6; i++) {
          let y = 1.02 - 0.041 * i;
          quill(
            o,
            { ...m, field: i % 2 ? m.base : m.field },
            q(0.163, y, 0.53),
            q(0.449 + 0.02 * i, y + 0.418 - 0.064 * i, 0.017 - 0.042 * i),
            0.088,
            d,
            2,
          );
          quill(h, m, q(0.13, 0.049 - i * 0.019, 0.052), q(0.294 + 0.027 * i, 0.227 - 0.063 * i, -0.169), 0.041, d);
        }
        horn(h, m, q(0.109, 0.137, 0.017), q(0.342, 0.333, -0.194), q(0.309, 0.582, -0.468), 0.061);
        if (d > 0) brooch(h, m, 0, 0.13, 0.215, 0.048, 6);
      } else if (id === 1) {
        let arm = o.getObjectByName(d > 0 ? "armR" : "armL");
        for (let k = 0; k < 4; k++) {
          quill(arm, m, q(0.01, -0.137, 0.254), q(0.143 + k * 0.207, 0.858 - k * 0.112, -0.153), 0.163, d, 2);
          quill(arm, m, q(0.14, -0.832, 0.338), q(0.554 + k * 0.062, -0.641 - k * 0.205, 0.126), 0.113, d, 1);
        }
        quill(h, m, q(0.02, 0.09, 0.34), q(0.478, 0.572, -0.085), 0.122, d, 2);
        brooch(arm, m, 0, -0.039, 0.383, 0.176, 8);
        if (d > 0) brooch(o, m, 0, 1.729, 0.66, 0.24, 12);
      } else if (id === 3) {
        // 腕から指に伸びる樹皮と琥珀の芽
        let a = o.getObjectByName(d > 0 ? "armR" : "armL");
        for (let i = 0; i < 5; i++) {
          let t = i / 4;
          quill(a, m, q(0.21, -0.119, 0.153), q(0.549 + 0.592 * t, 0.65 - 0.207 * t, 0.135), 0.18, d, 2);
          let x = 0.704 + 0.306 * t;
          sweep(
            a,
            i % 2 ? m.base : m.field,
            [
              [d * (x - 0.11), -0.258, 0.339, 0.077],
              [d * x, -0.676, 0.599, 0.071],
              [d * (0.856 + 0.19 * t), -1.218, 0.726, 0.042],
              [d * (0.635 + 0.599 * t), -1.659, 0.917, 0.007],
            ],
            6,
          );
        }
        for (let i = 0; i < 4; i++) {
          let y = -0.421 - i * 0.152;
          kite(a, m, d * (0.791 + i * 0.035), y, 0.501 + 0.051 * i, 0.13, 0.199, 0.065, 2);
        }
        for (let i = 0; i < 6; i++) {
          let a = 0.202 + i * 0.243;
          sweep(
            o,
            m.base,
            [
              [d * 0.481 * sin(a), 1.789, 0.501 * cos(a), 0.081],
              [d * 0.679 * sin(a + 0.16), 0.921, 0.683 * cos(a), 0.117],
              [d * 1.039 * sin(a), 0.212, 1.08 * cos(a), 0.147],
              [d * 1.803 * sin(a + 0.08), -0.022, 1.886 * cos(a), 0.027],
            ],
            7,
          );
        }

        horn(h, m, q(0.225, 0.279, 0.131), q(1.29, 0.388, 0.43), q(1.38, 1.42, -0.134), 0.16);
        for (let i = 0; i < 4; i++) {
          let x = 0.544 + 0.195 * i;
          horn(
            h,
            m,
            q(x, 0.375 + i * 0.107, 0.157),
            q(x - 0.05, 0.578 + i * 0.107, 0.3),
            q(x - 0.117, 0.817 + 0.166 * i, 0.233),
            0.083,
          );
          quill(h, m, q(0.086, -0.131, 0.173), q(0.392 + 0.13 * i, -0.861 + 0.086 * i, 0.23), 0.121, d);
          quill(
            h,
            { ...m, field: finish(0x5b7c2b, 8) },
            q(x, 0.5 + i * 0.107, 0.2),
            q(x + 0.265, 0.641 + i * 0.124, 0.41),
            0.074,
            d,
          );
        }
        if (d === 1) brooch(h, m, 0, 0.426, 0.248, 0.135, 6);
      } else if (id === 6 || id === 9) {
        const dragon = id === 9;
        horn(h, m, q(0.142, 0.204, 0.048), q(0.551, 0.591, -0.231), q(0.444, 0.672, -0.786), 0.091);
        for (let i = 0; i < (dragon ? 5 : 8); i++) {
          let a = i * 0.297;
          quill(
            h,
            m,
            q(0.193, 0.181 - i * 0.039, 0.033),
            dragon ? q(0.48 + 0.085 * i, 0.493 - 0.151 * i, -0.549) : q(0.37 + 0.481 * sin(a), 0.596 * cos(a) - 0.031 * i, -0.239),
            0.106,
            d,
            2,
          );
          if (!dragon) drop(h, m.core, ...q(0.326 + 0.415 * sin(a), 0.48 * cos(a) - 0.031 * i, -0.178), 0.018, 0.053, 0.018);
        }
        quill(h, m, q(0.016, 0.203, 0.344), q(0.348, 0.348, 0.106), 0.075, d, 2);
        if (d === 1) brooch(h, m, 0, 0.246, 0.296, 0.077, 6);
      }
    }
  }
  function enemy(o, e, z) {
    if (e.boss) {
      let m = royal(e.zone);
      if (o.userData.human) warlord(o, e, m);
      else beasts(o, e, m);
    } else {
      let m = palette([zones[z].tint, 0x342a20, 0x9c6936, lordColors[z][3]], e.role === "chief" ? 2 : 1);
      if (e.role === "chief" && o.userData.human) {
        let p = o.getObjectByName("rig"),
          h = o.getObjectByName("head");
        for (let d of sides) {
          let a = o.getObjectByName("arm" + d);
          shoulder(a, m, d, 1);
          quill(h, m, [d * 0.063, 0.071, 0.114], [d * 0.236, 0.284, -0.067], 0.037, d);
        }
        brooch(p, m, 0, 0.33, 0.192, 0.04, 6);
      } else if (e.role === "alpha") {
        let h = o.getObjectByName("head");
        for (let d of sides) quill(h, m, [d * 0.012, 0.101, 0.183], [d * 0.201, 0.221, 0.022], 0.041, d);
      } else if (e.role === "giant") {
        for (let d of sides) quill(o, m, [d * 0.03, 1.659, 0.609], [d * 0.723, 2.147, 0.216], 0.142, d);
      }
    }
    flush();
  }

  return { armor, weapon, enemy };
})();
