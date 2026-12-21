"use strict";
// 霊鹿、夜蛾、魔眼。各部位を関節単位にまとめて既存の描画プールで再利用。
const MoonArt156 = (() => {
  function build(e) {
    const o = group(),
      type = Moon156.forms[e.zone],
      c = Moon156.lights[e.zone];
    const ink = mat(0x171435),
      scale = mat(0x465079),
      silver = mat(0xb4c9ed),
      gold = mat(0xe9b96b),
      glow = mat(c, null, { emissive: c, emissiveIntensity: 1.3 }),
      white = mat(0xfff4ce, null, { emissive: 0xfff4ce, emissiveIntensity: 1 });
    const joint = (p, n, ...pos) => {
      const g = group(p, ...pos);
      g.name = n;
      return g;
    };
    const facet = (p, m, ...v) => part(p, gems, m, ...v);
    const ring = (p, m, r, width, ...pos) => mesh(p, new T.TorusGeometry(r, width, 5, 40), m, ...pos);
    const pin = (p, m, x, y, z, r) => facet(p, m, x, y, z, r, r * 1.5, r);
    const body = joint(o, "astral");
    if (type === 0) {
      // 逆関節の脚、枝分かれする光角と額飾り。
      oval(body, ink, 0, 1, 0, 0.3, 0.355, 0.68);
      oval(body, scale, 0, 1.12, 0.34, 0.3, 0.35, 0.33);
      rod(body, scale, [0, 1.12, 0.34], [0, 1.66, 0.58], 0.29, 0.142);
      const head = joint(body, "head", 0, 1.61, 0.6);
      oval(head, ink, 0, 0.04, 0.02, 0.2, 0.23, 0.26);
      facet(head, silver, 0, -0.035, 0.19, 0.158, 0.143, 0.222).rotation.x = 0.29;
      oval(head, ink, 0, -0.1, 0.36, 0.092, 0.068, 0.06);
      pin(head, glow, 0, 0.175, 0.237, 0.056);
      for (const s of [-1, 1]) {
        oval(head, glow, s * 0.148, 0.058, 0.179, 0.039, 0.028, 0.069).rotation.z = s * 0.3;
        rod(head, scale, [s * 0.1, 0.1, 0], [s * 0.38, 0.26, -0.11], 0.095, 0.004);
        const tip = e.zone === 3 ? 0.55 : e.zone === 8 ? 0.3 : 0.69;
        const axis = [
          [s * 0.1, 0.17, 0],
          [s * 0.25, 0.38, -0.04],
          [s * 0.45, 0.51, -0.11],
          [s * tip, 0.8, -0.19],
        ];
        for (let i = 0; i < 3; i++) {
          const [x, y, z] = axis[i + 1];
          rod(head, i === 2 ? glow : gold, axis[i], axis[i + 1], 0.054 - i * 0.01, i === 2 ? 0.004 : 0.043);
          rod(
            head,
            glow,
            [x, y, z],
            [x + s * (i === 1 ? 0.23 : -0.08), y + (i === 1 ? 0.13 : 0.21), z + 0.025],
            0.031,
            0.002,
          );
          if (e.zone === 3) facet(head, glow, x + s * 0.07, y + 0.03, z, 0.1, 0.045, 0.023).rotation.z = s * 0.6;
        }
        // 正面と背面のどちらからでも分かる肩鎧と地方ごとの装飾。
        facet(body, scale, s * 0.214, 1.17, 0.375, 0.145, 0.244, 0.216).rotation.z = s * 0.18;
        for (let i = 0; i < 3; i++) {
          const x = s * (0.245 + i * 0.027),
            z = 0.45 - 0.103 * i;
          rod(body, gold, [x, 1.23, z], [x * 1.12, 1.05, z + 0.027], 0.025, 0.019, 5);
          pin(body, glow, x * 1.12, 1.05, z + 0.027, 0.024);
        }
        if (e.zone === 0) {
          for (let i = 0; i < 5; i++)
            rod(
              body,
              i % 2 ? silver : glow,
              [s * 0.14, 1.25, 0.19 - 0.15 * i],
              [s * 0.31, 1.84 - i * 0.07, -0.14 - 0.15 * i],
              0.074,
              0.001,
              4,
            );
        } else if (e.zone === 8) {
          const crescent = mesh(head, new T.TorusGeometry(0.37, 0.036, 5, 20, PI * 0.74), glow, 0, 0.44, -0.1);
          crescent.rotation.z = s < 0 ? PI : 0;
          pin(head, gold, 0.41 * s, 0.25, 0.06, 0.041);
        } else {
          for (let i = 0; i < 5; i++)
            facet(body, i % 2 ? glow : scale, s * 0.22, 1.2 - i * 0.058, -0.41 - i * 0.085, 0.091, 0.047, 0.224).rotation.x =
              -0.35;
        }
        for (let i = 0; i < 7; i++)
          pin(body, i % 2 ? gold : glow, s * 0.283, 1.1 + sin(i * 0.65) * 0.075, 0.34 - i * 0.1, 0.025);
      }
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1,
          d = i < 2 ? 1 : -1;
        const leg = joint(body, "leg" + i, 0.176 * s, 1.03, d * 0.385);
        oval(leg, scale, 0, -0.132, 0, 0.128, 0.231, 0.16);
        rod(leg, ink, [0, -0.2, 0], [0, -0.56, -0.09 * d], 0.1, 0.061);
        rod(leg, silver, [0, -0.56, -0.09 * d], [0, -0.91, 0.033], 0.061, 0.034);
        rod(leg, glow, [0, -0.77, 0], [0, -0.83, 0.016], 0.058, 0.055);
        facet(leg, ink, 0, -0.955, 0.06, 0.064, 0.086, 0.094);
      }
      rod(body, silver, [0, 1.16, -0.56], [0, 1.33, -0.91], 0.11, 0.01);
      for (let i = 0; i < 5; i++)
        rod(
          body,
          i === 2 ? glow : gold,
          [0, 1.44 - i * 0.078, 0.47 - i * 0.035],
          [0, 1.5 - i * 0.108, 0.13 - i * 0.04],
          0.088,
          0.004,
        );
    } else if (type === 1) {
      oval(body, ink, 0, 0, 0, 0.17, 0.164, 0.55);
      for (let i = 0; i < 5; i++)
        oval(body, i % 2 ? scale : gold, 0, 0, -i * 0.095, 0.173 - i * 0.012, 0.16 - i * 0.009, 0.09);
      facet(body, silver, 0, 0.045, 0.33, 0.219, 0.2, 0.184);
      for (const s of [-1, 1]) {
        const w = joint(body, "wing" + s, s * 0.122, 0, 0);
        // 前後に薄い面を張った翅。鱗粉の帯と縁の光点は羽ばたきに追従する。
        const l = e.zone === 2 ? 1.72 : e.zone === 6 ? 1.25 : 1.49;
        let edge = [
          [0, 0.0, 0.2],
          [0.37, 0.54, 0.38],
          [1, 1.01, 0.51],
          [0.98, 0.64, 0.27],
          [0.91, 0.39, 0.13],
          [0.82, 0.21, 0.03],
          [0.68, 0.08, -0.14],
          [0.85, -0.19, -0.31],
          [0.78, -0.42, -0.48],
          [0.63, -0.49, -0.62],
          [0.39, -0.45, -0.66],
          [0.18, -0.28, -0.49],
          [0, 0, -0.19],
        ];
        const membrane = (v0, v1, v2, m) => {
          const geo = new T.BufferGeometry().setFromPoints([v0, v1, v2, v2, v1, v0].map((v) => V(...v)));
          geo.computeVertexNormals();
          mesh(w, geo, m);
        };
        const center = [0, 0, 0],
          axis = ([x, y, z]) => [s * x * l, y, z];
        edge = edge.map(([x, y, z], i) => axis([x, e.zone === 2 && [3, 5, 8].includes(i) ? y + 0.125 : y, z]));
        const frac = (v, t) => v.map((n) => n * t);
        for (let i = 1; i < edge.length; i++) {
          const a = edge[i - 1],
            b = edge[i],
            mid = frac(
              a.map((n, j) => n + b[j]),
              0.45,
            );
          membrane(center, a, b, i % 2 ? ink : scale);
          rod(w, gold, center, b, 0.017, 0.006, 5);
          rod(w, glow, a, b, 0.013, 0.013, 5);
          rod(w, silver, frac(a, 0.77), frac(b, 0.77), 0.018, 0.013, 5);
          pin(w, i % 2 ? white : glow, ...mid, 0.026);
        }
        for (const [j, point] of [
          [0, [0.59, 0.36, 0.25]],
          [1, [0.52, -0.22, -0.35]],
        ]) {
          const eye = joint(w, "ocellus" + s + j, ...axis(point));
          eye.rotation.x = -0.45;
          if (j === 1) eye.scale.setScalar(0.6);
          oval(eye, ink, 0, 0, 0, 0.238, 0.158, 0.092);
          ring(eye, gold, 0.134, 0.021, 0, 0, 0.068).scale.y = 0.86;
          facet(eye, glow, 0, 0, 0.08, 0.081, 0.105, 0.044);
          pin(eye, white, 0.03, 0.028, 0.121, 0.018);
        }
        for (let j = 0; j < (e.zone === 6 ? 3 : 1); j++) {
          const p = edge[9 + j],
            q = [p[0] + 0.18 * s, p[1] - 0.35, p[2] - 0.28],
            v = [q[0] - 0.15 * s, q[1] - 0.2 - j * 0.14, q[2] - 0.27];
          rod(w, scale, p, q, 0.054, 0.03);
          rod(w, glow, q, v, 0.032, 0.005);
          pin(w, glow, ...v, 0.031);
        }
        oval(body, glow, s * 0.132, 0.08, 0.458, 0.064, 0.085, 0.048);
        rod(body, gold, [s * 0.064, 0.16, 0.34], [s * 0.37, 0.54, 0.533], 0.016, 0.008);
        pin(body, white, s * 0.37, 0.54, 0.533, 0.032);
        for (let i = 0; i < 3; i++)
          rod(body, silver, [0, -0.08, 0.23 - i * 0.16], [s * (0.16 + i * 0.074), -0.32, 0.37 - i * 0.3], 0.031, 0.003);
      }
    } else {
      const halo = joint(body, "halo"),
        dial = joint(body, "swirl");
      ring(halo, gold, 0.68, 0.036, 0, 0, 0);
      ring(halo, glow, 0.612, 0.012, 0, 0, 0);
      ring(dial, silver, 0.84, 0.022, 0, 0, 0);
      facet(body, ink, 0, 0, 0, 0.55, 0.48, 0.43);
      oval(body, silver, 0, 0.003, 0.27, 0.47, 0.27, 0.215);
      oval(body, glow, 0, 0, 0.43, 0.229, 0.23, 0.096);
      oval(body, ink, 0, 0, 0.51, 0.066, 0.196, 0.037);
      pin(body, white, -0.087, 0.071, 0.514, 0.04);
      const n = e.zone === 7 ? 7 : e.zone === 5 ? 5 : 9;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          x = cos(a),
          y = sin(a);
        rod(halo, scale, [x * 0.62, y * 0.62, 0], [x * 0.99, y * 0.99, 0.12], 0.118, 0.002, 4);
        pin(halo, glow, x * 0.73, y * 0.73, 0.109, 0.052);
        pin(dial, gold, x * 0.86, y * 0.86, 0, 0.075);
      }
      if (e.zone === 7) {
        for (const s of [-1, 1]) {
          rod(body, gold, [s * 0.31, 0.26, 0.22], [s * 0.58, 0.43, 0.19], 0.1, 0.072);
          rod(body, glow, [s * 0.58, 0.43, 0.19], [s * 0.4, 0.87, 0.09], 0.074, 0.003);
          for (let i = 0; i < 3; i++)
            rod(body, glow, [s * 0.12 * i, -0.25, 0.2], [s * 0.18 * i, -0.6 - i * 0.11, 0.21], 0.045, 0.002);
        }
      } else if (e.zone === 1) {
        for (let i = 0; i < 4; i++) {
          const a = (TAU * i) / 4;
          rod(halo, glow, [cos(a) * 0.72, sin(a) * 0.72, 0], [cos(a) * 1.14, sin(a) * 1.14, 0.04], 0.036, 0.003, 4);
        }
      } else {
        ring(body, gold, 0.83, 0.024, 0, 0, 0).rotation.x = 1.18;
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            rod(
              body,
              i % 2 ? silver : gold,
              [s * 0.36, -0.04 - i * 0.06, 0.16],
              [s * (1.03 - 0.09 * i), 0.26 - i * 0.2, 0.08],
              0.06,
              0.005,
            );
      }
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.15;
        rod(body, gold, [x, -0.24, -0.14], [x * 1.6, -0.7, -0.38], 0.047, 0.012);
        pin(body, glow, x * 1.6, -0.74, -0.38, 0.037);
      }
    }
    return bake(o);
  }
  function pose(o, e, t) {
    const j = o.userData.joints,
      b = j.astral,
      a = t * 3.6 + e.phase,
      attack = e.mode === "wind" ? sin(PI * clamp((clock - e.wind0) / Math.max(1, e.until - e.wind0), 0, 1)) : 0;
    if (j.head) {
      const step = clock - (e.step || -1000) < 140 ? 1 : 0;
      b.position.y = 0.022 * sin(a) + step * 0.038;
      j.head.rotation.x = 0.09 * sin(a) - attack * 0.38;
      for (let i = 0; i < 4; i++) j["leg" + i].rotation.x = step * sin(a * 3 + ([0, 3].includes(i) ? 0 : PI)) * 0.46;
    } else {
      b.position.y = 1.24 + 0.095 * sin(a);
      b.rotation.x = 0.08 * cos(a) + 0.24 * attack;
      if (j.halo) {
        j.halo.rotation.z = t * 0.58 + attack;
        j.swirl.rotation.set(0.32 * cos(a * 0.5), 0.63 * sin(a * 0.45), -t * 0.85);
      } else for (const s of [-1, 1]) j["wing" + s].rotation.z = s * (0.42 * sin(a * 3.4) + attack * 0.35);
    }
  }
  return { build, pose };
})();
