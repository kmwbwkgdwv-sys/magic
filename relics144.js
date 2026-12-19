"use strict";
// 武器の握りを原点とし +Z が刃先。銀縁・鍔・発光部を別々に造形し装備時に結合する。
const Relics144 = (() => {
  const { sweep, halo, tuft, drop } = Sculpt;
  const both = [-1, 1];
  function forge(g, L, s, body, trim, grip, pole, light) {
    const id = s.id,
      wt = s.wt;
    const line = (a, b, r = 0.012, m = trim, t = r) => rod(m === light ? L : g, m, a, b, r, t, 7);
    const stone = (y, z, w = 0.043, m = light, x = 0) =>
      rod(m === light ? L : g, m, [x, y, z - w * 1.5], [x, y, z], 0, w, 6) &&
      rod(m === light ? L : g, m, [x, y, z], [x, y, z + w * 1.5], w, 0, 6);
    const circ = (y, z, r, w = 0.009, m = trim, x = 0) => {
      const a = halo(m === light ? L : g, m, x, y, z, r, w, 32);
      a.rotation.y = PI / 2;
      return a;
    };
    const path = (points, m = body, x = 0) =>
      sweep(
        m === light ? L : g,
        m,
        points.map(([y, z, w]) => [x, y, z, Math.min(w, 0.022), w]),
        8,
      );
    const shaft = (a, b, rad = 0.028) => {
      line([0, 0, a], [0, 0, b], rad, grip);
      for (let i = 0; i < 10; i++) {
        const z = -0.12 + i * 0.024;
        line([0, 0, z], [0, 0, z + 0.009], rad * 1.12, i % 3 === 0 ? trim : pole);
      }
      for (const z of [a, b]) line([0, 0, z - 0.025], [0, 0, z + 0.025], rad * 1.48, trim);
    };
    const rays = (z, r, n, dy = 0, tip = 0.06) => {
      for (let j = 0; j < n; j++) {
        const a = (j * TAU) / n,
          x = sin(a),
          y = cos(a);
        line(
          [0, dy + x * r, z + y * r],
          [0, dy + x * (r + tip * (1 + (j % 2))), z + y * (r + tip * (1 + (j % 2)))],
          r * 0.095,
          j % 2 ? trim : body,
          0,
        );
      }
    };
    function wing(z, reach, lift, n, shift = 0) {
      for (let d of both)
        for (let j = 0; j < n; j++) {
          const y = d * reach * (1 - j * 0.09),
            h = lift - j * 0.062;
          path(
            [
              [shift + d * 0.02, z, 0.016],
              [shift + y * 0.6, z + h * 0.23, 0.034],
              [shift + y * 0.88, z + h * 0.67, 0.018],
              [shift + y, z + h, 0.001],
            ],
            j % 2 ? trim : body,
            0.009 * (j % 2),
          );
          if (j % 2 === 0)
            line([0.023, shift + y * 0.58, z + h * 0.23], [0.018, shift + y * 0.92, z + h * 0.8], 0.007, light, 0.001);
        }
    }
    function clock(z, r, n = 12) {
      circ(0, z, r, 0.014);
      circ(0, z, r * 0.81, 0.005, light);
      stone(0, z, r * 0.2);
      for (let i = 0; i < n; i++) {
        let a = (i * TAU) / n;
        line(
          [0, r * 0.83 * cos(a), z + r * 0.83 * sin(a)],
          [0, r * 1.08 * cos(a), z + r * 1.08 * sin(a)],
          i % 3 ? 0.007 : 0.013,
        );
      }
      line([0.016, 0, z], [0.016, -r * 0.5, z + r * 0.3], 0.013, body, 0.005);
      line([0.016, 0, z], [0.016, r * 0.36, z + r * 0.66], 0.011, trim, 0.004);
    }
    function spiral(a, b, r, n, m = trim, twist = 1) {
      sweep(
        m === light ? L : g,
        m,
        Array.from({ length: 33 }, (_, i) => {
          const t = i / 32,
            k = t * TAU * n * twist;
          return [r * cos(k), r * sin(k), a + (b - a) * t, 0.009 + 0.009 * sin(PI * t)];
        }),
        6,
      );
    }
    function fang(y, z, end, w, d = 1, m = body) {
      path(
        [
          [y, z, w * 0.48],
          [y + w * d, z + end * 0.36, w],
          [y + w * 1.8 * d, z + end * 0.69, w * 0.68],
          [y + w * 1.18 * d, z + end, 0.001],
        ],
        m,
      );
      path(
        [
          [y, z, w * 0.1],
          [y + w * d, z + end * 0.36, w * 0.2],
          [y + w * 1.8 * d, z + end * 0.69, w * 0.08],
          [y + w * 1.18 * d, z + end, 0.001],
        ],
        light,
        0.021,
      );
    }
    if (wt === 0 || wt === 2) {
      shaft(wt === 2 ? -0.14 : -0.21, 0.12);
      stone(0, wt === 2 ? -0.16 : -0.238, 0.028, trim);
      if (id === 0) {
        // 暁を抱く日輪
        path([
          [0, 0.1, 0.04],
          [0, 0.29, 0.106],
          [0, 0.39, 0.066],
          [0, 0.94, 0.054],
          [0, 1.19, 0.001],
        ]);
        circ(0, 0.23, 0.138, 0.012);
        rays(0.23, 0.14, 12, 0, 0.045);
        wing(0.14, 0.326, 0.211, 5);
        for (let x of both)
          path(
            [
              [0, 0.16, 0.01],
              [0, 0.33, 0.024],
              [0, 1.07, 0.001],
            ],
            light,
            0.021 * x,
          );
      } else if (id === 8) {
        // 交わる二枚刃と契約印
        for (let d of both)
          path(
            [
              [0, 0.12, 0.032],
              [0.12 * d, 0.39, 0.046],
              [0.061 * d, 0.74, 0.048],
              [0, 1.13, 0.001],
            ],
            d === 1 ? body : trim,
          );
        for (let d of both) fang(0, 0.13, -0.21, 0.077, d, trim);
        stone(0, 0.38, 0.068);
        circ(0, 0.38, 0.083, 0.006);
        spiral(-0.19, 0.07, 0.043, 3);
      } else if (id === 18) {
        // 燃え上がる炎
        path([
          [0, 0.13, 0.072],
          [0.014, 0.73, 0.058],
          [-0.054, 1.12, 0.001],
        ]);
        for (let d of both)
          for (let i = 0; i < 4; i++)
            fang(0.032 * d, 0.14 + i * 0.145, 0.38 - i * 0.035, 0.069 - i * 0.009, d, i % 2 ? body : trim);
        wing(0.12, 0.215, -0.118, 2);
        spiral(0.2, 0.91, 0.058, 1.6, light);
      } else if (id === 21 || id === 19) {
        // 反りのある片刃と忍刀
        const curve = id === 21 ? 0.19 : 0.038,
          end = id === 21 ? 1.13 : 0.7;
        for (let j = 0; j < 2; j++)
          path(
            Array.from({ length: 12 }, (_, i) => {
              let u = i / 11;
              return [
                curve * u * u + (j ? 0.038 : 0) * (1 - u * 0.24),
                0.13 + u * (end - 0.13),
                i === 11 ? 0.001 : (j ? 0.01 : 0.038) - 0.005 * u,
              ];
            }),
            j ? trim : body,
          );
        halo(g, trim, 0, 0, 0.12, 0.084, 0.014, 26);
        halo(g, body, 0, 0, 0.12, 0.058, 0.019, 26);
        if (id === 19) {
          circ(0, -0.21, 0.057);
          for (let d of both) fang(0, 0.08, 0.22, 0.034, d);
        } else
          for (let d of both)
            path(
              [
                [0, -0.175, 0.021],
                [d * 0.08, -0.29, 0.017],
                [d * 0.12, -0.405, 0.001],
              ],
              grip,
            );
      } else if (id === 2) {
        for (let d of both) fang(0, 0.088, 0.53, 0.057, d);
        stone(0, 0.16);
        circ(0, 0.147, 0.09);
      } else if (id === 10) {
        clock(0.15, 0.106);
        line([0, 0, 0.15], [0, 0, 0.683], 0.038, body, 0.001);
        line([0, 0, 0.15], [0, -0.121, 0.47], 0.023, trim, 0.002);
      } else {
        fang(0, 0.082, 0.5, 0.082, 1);
        fang(0, 0.15, -0.22, 0.068, -1, trim);
        for (let i = 0; i < 4; i++) stone(-0.035 * i, 0.135 + i * 0.053, 0.019);
      }
    } else if (wt === 1 || wt === 4) {
      shaft(-0.72, 0.657);
      line([0, 0, -0.71], [0, 0, -0.865], 0.04, trim, 0);
      for (let i = 0; i < 5; i++) line([0, 0, 0.4 + 0.045 * i], [0, 0, 0.425 + 0.045 * i], 0.036 + i * 0.003, trim);
      if (id === 1) {
        for (let d of both) {
          fang(0, 0.56, 0.625, 0.102, d);
          fang(0, 0.64, 0.371, 0.055, d, trim);
        }
        stone(0, 0.914, 0.101);
        circ(0, 0.865, 0.132, 0.008, light);
        spiral(0.12, 0.62, 0.046, 2);
      } else if (id === 9) {
        // 宙に浮かぶ禁書と鎖
        for (let d of both) {
          box(g, body, 0.022, d * 0.119, 0.877, 0.072, 0.224, 0.323).rotation.z = -d * 0.28;
          box(g, grip, 0.064, d * 0.124, 0.877, 0.015, 0.218, 0.302).rotation.z = -d * 0.28;
          for (let i = 0; i < 5; i++)
            line([0.083, d * 0.046, 0.79 + i * 0.045], [0.112, d * 0.185, 0.79 + i * 0.045], 0.006, trim);
          for (let i = 0; i < 6; i++)
            circ(d * (0.214 - 0.013 * i), 0.736 - 0.047 * i, 0.029, 0.006, trim).rotation.z = (i % 2) * 0.7;
        }
        circ(0, 0.87, 0.303, 0.013);
        stone(0, 0.87, 0.055, light, 0.114);
      } else if (id === 12) {
        wing(0.695, 0.433, 0.376, 7);
        line([0, 0, 0.63], [0, 0, 1.13], 0.038);
        line([0, -0.156, 0.927], [0, 0.156, 0.927], 0.031);
        stone(0, 0.93, 0.06, light, 0.04);
        circ(0, 0.93, 0.15);
      } else if (id === 22) {
        clock(0.868, 0.235);
        rays(0.868, 0.235, 4, 0, 0.101);
        circ(0, 0.865, 0.285, 0.005, body).rotation.z = 0.5;
        spiral(0.19, 0.61, 0.047, 2);
      } else {
        for (let d of both)
          path(
            [
              [0, 0.63, 0.04],
              [d * 0.21, 0.78, 0.024],
              [d * 0.19, 1.07, 0.031],
              [0, 1.23, 0.002],
            ],
            trim,
          );
        rod(g, body, [0, 0, 0.792], [0, 0, 1.01], 0.179, 0.068, 18);
        halo(g, trim, 0, 0, 0.79, 0.171, 0.017);
        stone(0, 0.768, 0.05);
        for (let i = 0; i < 3; i++) halo(g, trim, 0, 0, 0.82 + i * 0.06, 0.17 - i * 0.031, 0.007);
        wing(0.59, 0.207, 0.127, 3);
      }
    } else if (wt === 6) {
      shaft(-0.865, 0.876);
      line([0, 0, -0.84], [0, 0, -1.04], 0.053, trim, 0.001);
      path([
        [0, 0.82, 0.042],
        [0, 1.016, 0.077],
        [0, 1.411, 0.001],
      ]);
      if (id === 5) {
        circ(0, 1.01, 0.232, 0.038, body);
        for (let i = 0; i < 19; i++) {
          let a = (i * TAU) / 19;
          line(
            [0, 0.227 * sin(a), 1.01 + 0.227 * cos(a)],
            [0, 0.276 * sin(a + 0.15), 1.01 + 0.276 * cos(a + 0.15)],
            0.031,
            trim,
            0.001,
          );
        }
        stone(-0.22, 1, 0.046);
        spiral(0.12, 0.86, 0.047, 3);
      } else if (id === 14) {
        for (let d of both)
          for (let j = 0; j < 4; j++)
            path(
              [
                [0, 0.55 + j * 0.097, 0.034],
                [d * (0.187 - j * 0.028), 0.87 + j * 0.094, 0.001],
              ],
              j % 2 ? body : trim,
            );
        for (let d of both) fang(0, 0.97, 0.32, 0.067, d, light);
      } else if (id === 20) {
        spiral(0.06, 1.079, 0.092, 2.4, body);
        spiral(0.11, 1.094, 0.096, 2.4, light);
        fang(0, 0.9, 0.45, 0.099, 1, trim);
        wing(0.755, 0.184, -0.28, 3);
      } else {
        for (let d of both) {
          fang(0, 0.723, 0.637, 0.093, d);
          fang(0, 0.84, 0.237, 0.067, d, trim);
        }
        wing(0.72, 0.24, -0.235, 5);
      }
      stone(0, 0.923, 0.042, light, 0.038);
    } else if (wt === 3) {
      line([0, -0.105, 0], [0, 0.105, 0], 0.032, grip);
      for (let d of both) {
        path([
          [0, 0, 0.035],
          [d * 0.26, 0.056, 0.054],
          [d * 0.49, -0.09, 0.045],
          [d * 0.643, -0.204, 0.02],
          [d * 0.765, -0.159, 0.002],
        ]);
        line([0, d * 0.649, -0.192], [0, 0, -0.268], 0.004, light);
        if (id === 3) {
          for (let j = 0; j < 5; j++) fang(d * (0.19 + j * 0.072), 0.023 - 0.032 * j, 0.245, 0.035, d, j % 2 ? trim : body);
        }
        if (id === 11) {
          for (let j = 0; j < 5; j++) {
            let a = d * (0.147 + 0.089 * j);
            stone(a, 0.126 - j * 0.048, 0.018);
            circ(a, 0.126 - j * 0.048, 0.057, 0.006);
          }
        }
        if (id === 24) {
          for (let j = 0; j < 5; j++) {
            const m = glow144([0xff797d, 0xffc750, 0x66ffc5, 0x57beff, 0xd395ff][j]);
            sweep(
              L,
              m,
              [
                [0, 0, 0.04 + 0.032 * j, 0.009],
                [0, d * 0.31, 0.014 + 0.041 * j, 0.007],
                [0, d * 0.68, -0.175, 0.005],
              ],
              6,
            );
          }
        }
      }
      if (id === 3) {
        circ(0, 0.16, 0.128);
        rays(0.16, 0.128, 12);
        stone(0, 0.16, 0.068);
      }
      if (id === 11) {
        circ(0, 0.067, 0.285, 0.01).rotation.z = 0.9;
        circ(0, 0.067, 0.279, 0.007, light).rotation.z = -0.9;
        stone(0, 0.07, 0.054);
      }
    } else if (wt === 5) {
      if (id === 4)
        for (let i = -2; i <= 2; i++)
          line([i * 0.038, 0.04, 0.047], [i * 0.057, 0.062, 0.26 - 0.028 * Math.abs(i)], 0.032, body, 0.004);
      if (id === 13)
        for (let d of both)
          path(
            [
              [0, -0.09, 0.043],
              [d * 0.154, 0.067, 0.03],
              [d * 0.09, 0.044, 0.028],
              [d * 0.137, 0.221, 0.001],
            ],
            light,
          );
      if (id === 26) {
        circ(0, 0, 0.146, 0.009);
        for (let i = 0; i < 7; i++) {
          const a = (i * TAU) / 7;
          stone(0.146 * cos(a), 0.146 * sin(a), 0.022);
        }
      }
    } else if (wt === 7) {
      if (id === 6) wing(0.1, 0.282, 0.21, 5);
      if (id === 15)
        for (let i = 0; i < 12; i++) {
          let a = (TAU * i) / 12;
          line([0.17 * sin(a), 0.086, 0.1 + 0.17 * cos(a)], [0.17 * sin(a), 0.3, 0.1 + 0.17 * cos(a)], 0.011, body, 0.004);
        }
      if (id === 28)
        for (let i = 0; i < 3; i++) {
          let h = circ(0, 0.1, 0.23, 0.006, i === 2 ? light : trim);
          h.position.y = 0.227;
          h.rotation.z = (i * PI) / 3;
        }
    } else if (wt === 8) {
      if (id === 16) {
        circ(0, 0.68, 0.263, 0.016);
        for (let d of both)
          for (let i = 0; i < 3; i++) {
            let a = (i * TAU) / 3,
              b = a + TAU / 3;
            line(
              [0.101, 0.202 * sin(a), 0.68 + d * 0.202 * cos(a)],
              [0.101, 0.202 * sin(b), 0.68 + d * 0.202 * cos(b)],
              0.012,
              light,
            );
          }
      } else
        for (let d of both) {
          circ(0, 0.659, 0.184, 0.032, trim, d * 0.115);
          for (let i = 0; i < 12; i++) {
            let a = (TAU * i) / 12;
            box(g, body, d * 0.11, 0.22 * sin(a), 0.66 + 0.22 * cos(a), 0.08, 0.06, 0.068).rotation.x = -a;
          }
        }
    } else if (wt === 9) {
      if (id === 7) clock(0.15, 0.265);
      if (id === 17) wing(0.26, 0.358, 0.201, 6);
      if (id === 30)
        for (let d of both) {
          fang(d * 0.157, 0.139, 0.333, 0.059, d);
          for (let i = 0; i < 3; i++) stone(d * 0.219, 0.18 - i * 0.085, 0.029);
        }
    }
  }
  const glow144 = (c) => mat(c, null, { emissive: c, emissiveIntensity: 1.4 });
  return { forge };
})();
