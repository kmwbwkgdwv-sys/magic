"use strict";
const Fauna = (() => {
  const {
    sides,
    finish,
    sweep,
    tuft,
    peb,
    stonelet,
    drop,
    grid,
    halo,
    hides,
    bronze,
    pelt,
    crag,
    scale,
    barkType,
    gel,
    clothType,
  } = Sculpt;
  const ivory = () => finish(0xe9d7b1),
    coal = () => finish(0x16121b, gel);
  function joint(g, name, ...args) {
    let q = group(g, ...args);
    q.name = name;
    return q;
  }
  function horn(g, m, a, b, c, r, n = 9) {
    const rows = [];
    for (let j = 0; j <= n; j++) {
      let u = j / n;
      rows.push([
        ...a.map((x, i) => lerp(lerp(x, b[i], u), lerp(b[i], c[i], u), u)),
        r * (1 - u * 0.995) * (j % 2 ? 0.89 : 1.04),
      ]);
    }
    return sweep(g, m, rows, 7);
  }
  function paws(g, mat, x, y, z, size) {
    for (let j = -1; j <= 1; j++) {
      let u = x + j * 0.053 * size,
        v = z - 0.019 * size * Math.abs(j);
      peb(g, mat, u, y, v, 0.038 * size, 0.043 * size, 0.066 * size);
      horn(
        g,
        ivory(),
        [u, y, v + 0.032 * size],
        [u, y, v + 0.095 * size],
        [u, y - 0.027 * size, v + 0.102 * size],
        0.014 * size,
        4,
      );
    }
  }
  function wolf(zone, boss, alpha = false) {
    let g = group(scene),
      t = zones[zone].tint,
      r = seed(168 + zone);
    const deep = finish(boss ? 0x24364e : tinted(t, 0x26212a, 0.8), pelt),
      mid = finish(boss ? 0x66859c : tinted(t, 0x736760, 0.69), pelt),
      pale = finish(boss ? 0xdaeeef : tinted(t, 0xdacbb1, 0.69), pelt);
    let gleam = zone === 0 ? lightGlass : windows;
    sweep(
      g,
      mid,
      [
        [0, 0.74, -0.8, 0.01],
        [0, 0.73, -0.65, 0.22, 0.27],
        [0, 0.72, -0.42, 0.263, 0.29],
        [0, 0.79, -0.15, 0.216, 0.229],
        [0, 0.76, 0.06, 0.249, 0.306],
        [0, 0.75, 0.34, 0.315, 0.392],
        [0, 0.77, 0.53, 0.235, 0.306],
        [0, 0.85, 0.64, 0.112, 0.15],
      ],
      14,
    );
    sweep(
      g,
      deep,
      [
        [0, 0.724, -0.64, 0.161],
        [0, 0.919, -0.42, 0.153],
        [0, 0.94, 0.03, 0.179],
        [0, 0.963, 0.33, 0.246],
        [0, 1.03, 0.61, 0.156],
      ],
      10,
    );
    sweep(
      g,
      mid,
      [
        [0, 0.61, 0.327, 0.263],
        [0, 0.818, 0.477, 0.341],
        [0, 1.003, 0.628, 0.259],
        [0, 1.072, 0.72, 0.188],
      ],
      12,
    );
    let head = joint(g, "head", 0, 1.06, 0.718);
    sweep(
      head,
      mid,
      [
        [0, -0.04, -0.192, 0.178, 0.14],
        [0, 0.013, -0.041, 0.213, 0.218],
        [0, 0.021, 0.083, 0.186, 0.176],
        [0, -0.006, 0.176, 0.123, 0.124],
        [0, -0.035, 0.321, 0.091, 0.067],
        [0, -0.031, 0.394, 0.07, 0.034],
      ],
      15,
    );
    peb(head, coal(), 0, -0.051, 0.26, 0.095, 0.047, 0.142);
    sweep(
      head,
      pale,
      [
        [0, -0.108, 0.052, 0.129, 0.06],
        [0, -0.124, 0.201, 0.101, 0.039],
        [0, -0.106, 0.33, 0.078, 0.027],
        [0, -0.085, 0.382, 0.056, 0.014],
      ],
      10,
    );
    peb(head, coal(), 0, -0.009, 0.387, 0.074, 0.045, 0.04);
    for (let d of sides) {
      let ear = [
        [d * 0.107, 0.113, -0.059, 0.094, 0.076],
        [d * 0.134, 0.205, -0.066, 0.075, 0.054],
        [d * 0.158, 0.298, -0.104, 0.045, 0.035],
        [d * 0.185, 0.388, -0.137, 0.001],
      ];
      sweep(head, deep, ear, 8);
      tuft(
        head,
        finish(0xbc947b, pelt),
        [d * 0.116, 0.147, 0.017],
        [d * 0.17, 0.345, -0.108],
        0.046,
        0.005,
        0.43,
      );
      for (let j = 0; j < 11; j++) {
        let k = j / 11;
        tuft(
          head,
          j % 3 ? pale : mid,
          [d * (0.106 + k * 0.045), 0.063 - k * 0.135, 0.097],
          [d * (0.217 + r() * 0.067), -0.034 - k * 0.183, -0.051 - r() * 0.08],
          0.046,
          0.021,
          0.77,
        );
      }
      peb(head, deep, d * 0.101, 0.057, 0.173, 0.064, 0.026, 0.034).rotation.z =
        d * 0.32;
      peb(head, gleam, d * 0.115, 0.062, 0.205, 0.038, 0.012, 0.013).rotation.z =
        d * 0.32;
      peb(head, coal(), d * 0.116, 0.062, 0.219, 0.005, 0.01, 0.003);
      tuft(
        head,
        pale,
        [d * 0.068, 0.083, 0.21],
        [d * 0.202, 0.16, 0.074],
        0.031,
        0.014,
        0.82,
      );
      peb(head, pale, d * 0.066, -0.034, 0.293, 0.045, 0.044, 0.121);
      for (let i = 0; i < 4; i++)
        rod(
          head,
          ivory(),
          [d * 0.078, -0.057, 0.34 - i * 0.042],
          [d * 0.071, -0.117 - 0.048 * Number(!i), 0.326 - i * 0.042],
          i === 0 ? 0.018 : 0.012,
          0.001,
          5,
        );
      for (let j = 0; j < 38; j++) {
        let k = r(),
          y = r(),
          w = 0.18 + 0.13 * sin(y * PI);
        tuft(
          g,
          j % 4 === 0 ? deep : k > 0.63 ? pale : mid,
          [d * w * 0.77, 1.147 - 0.48 * y, 0.32 + k * 0.34],
          [d * (w + 0.09 * r()), 1.1 - y * 0.559, 0.056 + k * 0.46],
          0.068,
          0.038,
          0.57,
        );
      }
      for(let j=0;j<5;j++){
        let y=.035-j*.016;
        tuft(head,j%2?mid:pale,[d*.102,y,.109],[d*(.205-j*.01),y-.08,-.026],.027,.014,.42);
        if(j<3)sweep(head,pale,[[d*.059,-.052+j*.012,.305,.0018],[d*.12,-.06+j*.014,.275,.0014],[d*.199,-.074+j*.021,.25,.0003]],3);
      }
      if(alpha){
       horn(head,gleam,[d*.087,.092,.131],[d*.125,.174,.022],[d*.173,.224,-.126],.028);
      }
      if (boss || alpha)
        for (let j = 0; j < 5; j++) {
          let y = 1.03 - 0.045 * j,
            l = 0.2 + 0.085 * cos(j);
          horn(
            g,
            j % 2 ? steel : gleam,
            [d * 0.151, y, 0.509 - j * 0.119],
            [d * (0.25 + l * 0.56), y + l, 0.357 - j * 0.119],
            [d * (0.251 + l * 0.76), y + l + 0.13, 0.201 - j * 0.139],
            0.059,
          );
        }
      if (boss)
        horn(
          head,
          lightGlass,
          [d * 0.135, 0.121, -0.062],
          [d * 0.36, 0.201, -0.21],
          [d * 0.378, 0.363, -0.48],
          0.05,
        );
    }
    for (let i = 0; i < 69; i++) {
      let a = 1.24 * sin(i * 2.41),
        x = sin(a),
        z = cos(a),
        t = r();
      tuft(
        g,
        i % 5 ? (i % 3 ? pale : mid) : deep,
        [x * 0.265, 0.917 - t * 0.224, 0.457 + z * 0.231],
        [x * 0.386, 0.646 - t * 0.294, 0.362 + z * 0.304],
        0.046,
        0.041,
        0.65,
      );
    }
    for (let i = 0; i < 45; i++) {
      let v = r(),
        u = r() - 0.5;
      tuft(
        g,
        i % 4 ? deep : mid,
        [u * 0.28, 1.046 - 0.131 * v, 0.423 - v * 0.951],
        [u * 0.32, 1.111 - 0.146 * v, 0.196 - v * 1.014],
        0.049,
        0.02,
        0.82,
      );
    }
    for (let i = 0; i < 4; i++) {
      let rear = i > 1,
        d = i % 2 ? 1 : -1;
      let l = joint(
        g,
        "leg" + i,
        d * (rear ? 0.162 : 0.199),
        0.71,
        rear ? -0.458 : 0.354,
      );
      sweep(
        l,
        mid,
        [
          [0, -0.621, 0.019, 0.052],
          [0, -0.53, rear ? -0.061 : 0.015, 0.055],
          [0, -0.392, rear ? -0.157 : -0.01, 0.058],
          [0, -0.254, rear ? 0.005 : -0.073, 0.078],
          [0, -0.16, rear ? 0.049 : -0.051, 0.104, 0.135],
          [0, 0.005, 0, 0.139, 0.178],
          [0, 0.174, 0, 0.1, 0.119],
        ],
        10,
      );
      peb(l, pale, 0, -0.637, 0.051, 0.081, 0.068, 0.113);
      paws(l, pale, 0, -0.661, 0.13, 1);
    }
    const tail = joint(g, "tail", 0, 0.853, -0.623);
    sweep(
      tail,
      mid,
      [
        [0, 0, 0, 0.083],
        [0, 0.004, -0.18, 0.113],
        [0, -0.06, -0.41, 0.135],
        [0, -0.141, -0.66, 0.089],
        [0, -0.117, -0.84, 0.003],
      ],
      10,
    );
    for (let i = 0; i < 35; i++) {
      let v = r(),
        x = cos(i * 2.4) * 0.081;
      tuft(
        tail,
        v > 0.69 ? pale : i % 2 ? deep : mid,
        [x, -v * 0.105, -v * 0.617],
        [x * 1.06, -v * 0.19 + 0.08 * sin(i), -0.244 - v * 0.619],
        0.056,
        0.02,
        0.82,
      );
    }
    g.userData.kind = "wolf";
    return g;
  }
  function slime(z) {
    const g = group(scene),
      goo = finish(z === 4 ? 0x268f89 : 0x576c39, gel),
      foam = finish(z === 4 ? 0x89d7be : 0xbccb75, gel),
      r = seed(27);
    let at = (u, v) => {
      let a = TAU * u,
        t = v * PI * 0.5,
        y = 0.014 + 0.95 * sin(t),
        w = (0.616 + 0.125 * Math.exp(-v * 11)) * cos(t);
      let k = w * (1 + 0.066 * cos(a * 7 + v * 4) + 0.045 * sin(a * 4 + v * 7));
      return [
        k * sin(a) + 0.072 * v,
        y + 0.027 * sin(5 * a) * cos(t),
        k * cos(a),
      ];
    };
    grid(g, goo, 38, 20, at);
    for (let d of sides) {
      let x = d * 0.185;
      peb(g, coal(), x, 0.48, 0.498, 0.074, 0.096, 0.057);
      peb(g, lightGlass, x - 0.009, 0.511, 0.55, 0.023, 0.032, 0.014);
      peb(g, foam, d * 0.258, 0.416, 0.472, 0.074, 0.043, 0.043);
    }
    for (let i = 0; i < 32; i++) {
      let [x, y, z] = at(r(), r() * 0.88),
        w = 0.008 + 0.052 * r() ** 2;
      if (y > 0.35 && y < 0.64 && z > 0.23) continue;
      peb(g, i % 4 ? foam : lightGlass, x, y, z, w, w, w);
    }
    for (let i = 0; i < 8; i++) {
      let a = (i * PI) / 4;
      peb(g, goo, 0.533 * cos(a), 0.093, 0.534 * sin(a), 0.222, 0.118, 0.214);
    }
    sweep(
      g,
      coal(),
      [
        [-0.092, 0.362, 0.603, 0.004],
        [0.006, 0.334, 0.633, 0.012],
        [0.089, 0.36, 0.616, 0.003],
      ],
      6,
    );
    g.userData.kind = "slime";
    return g;
  }
  function wraith(g, z) {
    let c = finish(tinted(zones[z].tint, 0x1e213b, 0.48), clothType);
    for (let d of sides) {
      let wing = g.getObjectByName("wing" + d);
      for (let i = 0; i < 9; i++) {
        let a = 0.83 - i * 0.159;
        tuft(
          wing,
          i % 3 ? c : steel,
          [0, 0.068, 0],
          [d * cos(a) * (0.93 - i * 0.048), sin(a) * 0.87, -0.195],
          0.127,
          0.153,
          0.194,
        );
      }
      horn(
        g,
        steel,
        [d * 0.204, 1.424, -0.061],
        [d * 0.416, 1.67, -0.017],
        [d * 0.152, 1.898, -0.256],
        0.094,
      );
      sweep(g, gold, [
        [d * 0.384, 1.387, 0.021, 0.021],
        [d * 0.179, 1.399, 0.231, 0.023],
        [0, 1.313, 0.3, 0.011],
      ]);
      for (let i = 0; i < 5; i++) {
        let a = i * 1.256;
        tuft(
          g,
          i % 2 ? c : steel,
          [d * 0.16 * cos(a), 1.19, 0.261 * sin(a)],
          [d * 0.28 * cos(a + 0.47), 0.123 + i * 0.039, -0.49 + 0.221 * sin(a)],
          0.104,
          0.035,
          0.42,
        );
      }
    }
    halo(g, gold, 0, 1.227, 0.189, 0.337, 0.016);
    drop(g, lightGlass, 0, 1.442, 0.278, 0.046, 0.114, 0.024);
  }
  function giant(g, z, boss) {
    let h = g.getObjectByName("head"),
      metallic = finish(0xab8048, bronze),
      rock = finish(tinted(zones[z].tint, 0x4e4640, 0.68), crag);
    let glow = boss
        ? abyssGlass
        : [0, 2, 6, 8].includes(z)
          ? lightGlass
          : windows,
      r = seed(123 + z);
    for (let d of sides) {
      let arm = g.getObjectByName(d < 0 ? "armL" : "armR");
      for (let i = 0; i < 4; i++) {
        stonelet(
          arm,
          rock,
          d * 0.128 - 0.195 + i * 0.132,
          -1.409,
          0.228,
          0.103,
          0.204,
          0.161,
        );
        stonelet(
          arm,
          rock,
          d * 0.128 - 0.195 + i * 0.132,
          -1.505,
          0.119,
          0.087,
          0.134,
          0.153,
        );
      }
      for (let i = 0; i < 3; i++) {
        let y = -0.79 - i * 0.176;
        rod(
          arm,
          i === 1 ? rock : metallic,
          [0.131 * d, y, 0.09],
          [d * 0.131, y - 0.071, 0.09],
          0.377,
          0.412,
          9,
        );
      }
      for (let i = 0; i < 4; i++) {
        let y = 1.45 + i * 0.19;
        sweep(
          g,
          i % 2 ? metallic : rock,
          [
            [d * 0.061, y, 0.554, 0.038],
            [d * 0.401, y + 0.075, 0.515, 0.074],
            [d * 0.677, y + 0.19, 0.32, 0.021],
          ],
          6,
        );
      }
      stonelet(
        h,
        rock,
        d * 0.125,
        0.113,
        0.291,
        0.228,
        0.086,
        0.095,
      ).rotation.z = d * 0.29;
      sweep(h, metallic, [
        [d * 0.284, 0.157, 0.127, 0.028],
        [d * 0.16, 0.085, 0.389, 0.026],
        [0, 0.064, 0.39, 0.017],
      ]);
      for (let i = 0; i < 21; i++) {
        let u = r(),
          v = r();
        stonelet(
          g,
          rock,
          d * (0.431 + u * 0.38),
          1.861 + v * 0.48,
          0.196 + r() * 0.14,
          0.063 + 0.124 * r(),
          0.096 + 0.074 * r(),
          0.129,
        );
      }
    }
    for (let j = 0; j < 2; j++)
      halo(
        g,
        j ? glow : metallic,
        0,
        1.765,
        0.654,
        j ? 0.187 : 0.234,
        j ? 0.012 : 0.036,
        12,
      );
    drop(g, glow, 0, 1.763, 0.659, 0.119, 0.174, 0.081);
    for (let i = 0; i < 7; i++)
      stonelet(
        h,
        rock,
        (i - 3) * 0.049,
        -0.165,
        0.29,
        0.033,
        0.065 + 0.102 * sin(i * 0.49),
        0.069,
      );
  }

  // 樹王の幹・樹皮・枝と葉。顔の根も頭の動きに合わせる。
  function tree(g) {
    const r = seed(608),
      wood = finish(0x633b24, barkType),
      ridge = finish(0x93643c, barkType),
      darkWood = finish(0x38251a, barkType);
    const leaf = [0x255331, 0x446830, 0x738b39, 0xa1ad3e, 0x9b6930].map((x) =>
      finish(x, clothType),
    );
    const h = g.getObjectByName("head");
    for (let i = 0; i < 31; i++) {
      let a = (i * TAU) / 31,
        t = cos(a),
        u = sin(a),
        k = r();
      if (t > 0.83) continue;
      sweep(
        g,
        i % 4 ? wood : ridge,
        [
          [u * 1.28, 0, t * 1.22, 0.103],
          [u * 0.788, 0.366, t * 0.73, 0.122],
          [u * 0.63, 1.19, t * 0.62, 0.074],
          [u * 0.619 + 0.068 * sin(i), 2.03, t * 0.651, 0.077],
          [u * 0.749, 2.61, t * 0.638, 0.104],
          [u * (1.09 + 0.49 * k), 3.55, t * 1.18, 0.012],
        ],
        6,
      );
    }
    for (let i = 0; i < 18; i++) {
      let a = i * 2.4,
        x = cos(a),
        z = sin(a),
        l = 0.74 + r() * 1.48,
        y = 3.08 + 1.37 * r();
      sweep(
        g,
        i % 3 ? wood : ridge,
        [
          [x * 0.16, 2.48, z * 0.22, 0.212],
          [x * l * 0.56, y - 0.62, z * l * 0.54, 0.153],
          [x * l * 0.78, y - 0.49, z * l * 0.81, 0.104],
          [x * l, y + 0.18, z * l, 0.028],
        ],
        7,
      );
      for (let j = 0; j < 3; j++) {
        let tx = x * l + (r() - 0.5) * 0.7,
          ty = y + r() * 0.54,
          tz = z * l + (r() - 0.5) * 0.7;
        horn(
          g,
          wood,
          [x * l * 0.81, y - 0.396, z * l * 0.83],
          [tx, y - 0.12, tz],
          [tx, ty, tz],
          0.065,
          4,
        );
        stonelet(g, leaf[(i + j) % 3], tx, ty, tz, 0.48, 0.302, 0.471);
        for (let k = 0; k < 23; k++) {
          let a = k * 2.41,
            v = cos(a),
            w = sin(a),
            len = 0.24 + r() * 0.51;
          let cx = tx + v * len,
            cy = ty + r() * 0.56 - 0.29,
            cz = tz + w * len;
          grid(g, leaf[Math.floor(r() * 4.19)], 2, 2, (u, t) => [
            cx + v * t * 0.216 + w * (u - 0.5) * 0.205 * sin(PI * t),
            cy + 0.19 * t + 0.084 * sin(PI * t) - 0.12 * Math.abs(u - 0.5),
            cz + w * t * 0.259 - v * (u - 0.5) * 0.195 * sin(PI * t),
          ]);
        }
      }
    }
    for (let d of sides) {
      let hand = g.getObjectByName(d < 0 ? "armL" : "armR");
      for (let j = 0; j < 7; j++) {
        let a = (j * TAU) / 7;
        sweep(
          hand,
          j % 2 ? wood : ridge,
          [
            [0.43 * d, -0.17, 0.114, 0.045],
            [0.788 * d + 0.143 * cos(a), -0.348, 0.23 + 0.123 * sin(a), 0.054],
            [0.884 * d + 0.123 * cos(a), -0.76, 0.418 + 0.157 * sin(a), 0.043],
            [0.95 * d, -1.3, 0.619, 0.025],
          ],
          6,
        );
      }
      for (let j = 0; j < 9; j++)
        tuft(
          h,
          j % 3 ? wood : ridge,
          [d * (0.106 + j * 0.046), 0.133, 0.22 - 0.012 * j],
          [d * (0.44 + j * 0.03), 0.29 + j * 0.065, 0.14 - j * 0.04],
          0.071,
          -0.033,
          0.74,
        );
      for (let j = 0; j < 17; j++) {
        let u = j / 17;
        sweep(
          h,
          [wood, ridge, darkWood][j % 3],
          [
            [d * (0.091 + u * 0.34), -0.156, 0.206, 0.046],
            [d * (0.095 + u * 0.43), -0.431, 0.211 - u * 0.13, 0.057],
            [d * (0.083 + u * 0.32), -0.64, 0.221, 0.048],
            [
              d * (0.095 + u * 0.25),
              -1.228 + u * 0.485 + 0.188 * r(),
              0.262,
              0.002,
            ],
          ],
          5,
        );
      }
      peb(h, lightGlass, d * 0.24, 0.1, 0.191, 0.083, 0.033, 0.021).rotation.z =
        d * 0.33;
    }
  }
  function membrane(w, d, size, m, frame) {
    let v = (x, y, z) => [d * x * size, y * size, z * size],
      knuckle = v(0.49, 0.45, -0.07);
    const strips = [
      v(1.02, 0.736, -0.011),
      v(1.22, 0.326, -0.23),
      v(1.142, -0.019, -0.41),
      v(0.784, -0.221, -0.606),
      v(0.391, -0.29, -0.562),
      v(0, -0.134, -0.22),
    ];
    sweep(
      w,
      frame,
      [
        [0, 0, 0, 0.057 * size],
        [...v(0.264, 0.153, 0.022), 0.043 * size],
        [...knuckle, 0.033 * size],
      ],
      8,
    );
    horn(
      w,
      ivory(),
      knuckle,
      v(0.45, 0.531, -0.074),
      v(0.52, 0.619, -0.113),
      0.029 * size,
    );
    for (let j = 0; j < strips.length; j++) {
      let tip = strips[j],
        tip2 = strips[j + 1];
      const point = (u, t) => {
        let end = tip.map((x, k) => lerp(x, (tip2 || tip)[k], u));
        let f = t * (1 - 0.185 * sin(u * PI) * t),
          a = knuckle.map((x, k) => lerp(x, end[k], f));
        a[1] += 0.067 * size * sin(t * PI);
        a[2] -= 0.054 * size * sin(PI * u) * sin(PI * t);
        return a;
      };
      if (tip2) {
        grid(w, m, 9, 9, point);
        for (let i = 1; i <= 3; i++) {
          const rows = Array.from({ length: 6 }, (_, k) => [
            ...point(i / 4, k * 0.168),
            0.006 * size * (1 - k / 6),
          ]);
          sweep(w, frame, rows, 4);
        }
      }
      sweep(
        w,
        frame,
        Array.from({ length: 9 }, (_, i) => [
          ...point(0, i / 8),
          size * (0.027 - (0.022 * i) / 8),
        ]),
        7,
      );
      horn(
        w,
        ivory(),
        point(0, 0.96),
        tip,
        [tip[0] + d * 0.046 * size, tip[1] - 0.046 * size, tip[2]],
        0.012 * size,
        4,
      );
    }
  }
  function wings(rig, m, size, kind, pairs = 1) {
    let light = m.color.getHex() === 0xf2f5ff;
    for (let d of sides) {
      let w = joint(rig, "wing" + d, d * 0.1, 0.4, -0.139);
      if (kind === "bat") {
        membrane(w, d, size, finish(0x702019, hides), finish(0x381718, scale));
        continue;
      }
      const quills = (
        light
          ? [0xfbedcf, 0xb2a791, 0xe7e1d9, 0xbebcba]
          : [0x231933, 0x372947, 0x4b3854, 0x664469]
      ).map((c) => finish(c, pelt));
      for (let p = 0; p < pairs; p++) {
        const span = size * (1 - p * 0.17);
        for (let layer = 0; layer < 3; layer++) {
          let count = 17 - layer * 2;
          for (let i = 0; i < count; i++) {
            let s = i / (count - 1),
              a = 0.935 - s * 1.27 - p * 0.634;
            let length = span * (1 - 0.57 * s) * [1, 0.73, 0.48][layer];
            const f = (u, v) => {
              let r = 0.075 + v * length,
                b = a - 0.32 * (1 - v) - 0.042 * sin(v * PI);
              let side =
                (u - 0.5) *
                (0.132 + 0.041 * layer) *
                span *
                Math.pow(Math.max(0, sin(PI * v)), 0.55) *
                (1 - 0.49 * s);
              return [
                d * (cos(b) * r - side * sin(b)),
                sin(b) * r + side * cos(b),
                -0.063 -
                  0.215 * v +
                  0.081 * layer +
                  0.048 * p -
                  0.009 * i +
                  0.023 * sin(u * PI),
              ];
            };
            grid(w, quills[(layer + i + p) % 4], 2, 8, f);
            if (!layer)
              sweep(
                w,
                light ? gold : quills[3],
                Array.from({ length: 6 }, (_, k) => [
                  ...f(0.5, k * 0.175),
                  0.007 * (1 - k * 0.153),
                ]),
                4,
              );
          }
        }
      }
    }
  }
  function reptileHead(head, dragon) {
    const main = finish(dragon ? 0x392c48 : 0x26614e, scale),
      ridge = finish(dragon ? 0x72516a : 0x628d68, scale),
      chin = finish(dragon ? 0x856877 : 0xb6a975, scale),
      eye = dragon ? abyssGlass : windows;
    const w = dragon ? 1 : 1.1;
    head.scale.set(w, w, w);
    sweep(
      head,
      main,
      [
        [0, 0.03, -0.393, 0.14],
        [0, 0.048, -0.19, 0.31, 0.246],
        [0, 0.063, 0.067, 0.339, 0.226],
        [0, 0.07, 0.259, 0.276, 0.171],
        [0, 0.046, 0.439, 0.203, 0.117],
        [0, 0.043, 0.664, 0.174, 0.084],
        [0, 0.045, 0.767, 0.117, 0.055],
        [0, 0.058, 0.792, 0.041, 0.011],
      ],
      14,
    );
    let jaw = joint(head, "jaw", 0, -0.053, 0.022);
    sweep(
      jaw,
      chin,
      [
        [0, -0.079, -0.11, 0.181, 0.09],
        [0, -0.123, 0.213, 0.25, 0.074],
        [0, -0.143, 0.49, 0.16, 0.054],
        [0, -0.15, 0.692, 0.136, 0.032],
        [0, -0.141, 0.751, 0.052, 0.017],
      ],
      12,
    );
    sweep(
      jaw,
      finish(0x693040),
      [
        [0, -0.016, 0.082, 0.145, 0.051],
        [0, -0.069, 0.36, 0.189, 0.035],
        [0, -0.12, 0.664, 0.119, 0.032],
      ],
      9,
    );
    for (let d of sides) {
      let x = d * 0.239;
      peb(head, coal(), x, 0.123, 0.301, 0.086, 0.067, 0.069);
      peb(head, eye, x, 0.128, 0.346, 0.062, 0.032, 0.039).rotation.z =
        d * 0.305;
      peb(head, coal(), x, 0.126, 0.386, 0.007, 0.027, 0.009);
      peb(head, coal(), d * 0.092, 0.102, 0.697, 0.033, 0.018, 0.039);
      horn(
        head,
        ridge,
        [d * 0.122, 0.138, 0.426],
        [d * 0.305, 0.223, 0.22],
        [d * 0.397, 0.29, -0.226],
        0.071,
      );
      for (let i = 0; i < 8; i++) {
        let z = 0.257 + i * 0.059;
        let a = d * (0.24 - i * 0.014),
          s = i === 6 ? 0.174 : 0.059 + 0.021 * cos(i);
        horn(
          head,
          ivory(),
          [a, -0.022, z],
          [a, -0.061, z + 0.014],
          [a, -s, z - 0.007],
          i === 6 ? 0.036 : 0.022,
          5,
        );
        horn(
          jaw,
          ivory(),
          [a * 0.89, -0.113, z],
          [a * 0.9, -0.087, z + 0.013],
          [a * 0.9, -0.058, z + 0.027],
          0.014,
          4,
        );
      }
      for (let j = 0; j < 5; j++) {
        let z = 0.186 - 0.086 * j;
        tuft(
          head,
          ridge,
          [d * 0.234, 0.006, z],
          [d * (0.398 + j * 0.023), j * 0.06 - 0.21, z - 0.226],
          0.083,
          0.042,
          0.82,
        );
      }
      if (dragon) {
        horn(
          head,
          ivory(),
          [d * 0.186, 0.183, -0.085],
          [d * 0.574, 0.379, -0.461],
          [d * 0.478, 0.814, -1.071],
          0.123,
          15,
        );
        horn(
          head,
          main,
          [d * 0.163, 0.174, -0.019],
          [d * 0.504, 0.279, -0.182],
          [d * 0.717, 0.423, -0.616],
          0.093,
        );
      } else {
        for (let j = 0; j < 13; j++) {
          let a = 0.85 - (1.74 * j) / 12;
          tuft(
            head,
            j % 3 ? main : chin,
            [d * 0.218, 0, -0.166],
            [d * (0.35 + 0.51 * cos(a)), sin(a) * 0.792, -0.412],
            0.114,
            0.015,
            0.55,
          );
        }
      }
    }
    for (let j = 0; j < 5; j++)
      drop(
        head,
        ridge,
        0,
        0.149 + j * 0.041,
        0.512 - j * 0.137,
        0.078 + j * 0.014,
        0.053,
        0.124,
      );
    return jaw;
  }
  function dragon() {
    const g = group(scene),
      m = finish(0x302739, scale),
      ridge = finish(0x674557, scale),
      web = finish(0x672e50, hides),
      iv = ivory();
    g.userData.kind = "dragon";
    sweep(
      g,
      m,
      [
        [0, 1.34, -1.23, 0.262],
        [0, 1.41, -0.82, 0.561, 0.536],
        [0, 1.33, -0.36, 0.54, 0.529],
        [0, 1.421, 0.227, 0.749, 0.701],
        [0, 1.487, 0.848, 0.678, 0.754],
        [0, 1.6, 1.291, 0.45, 0.472],
      ],
      18,
    );
    let neck = joint(g, "neck", 0, 1.86, 0.961);
    sweep(
      neck,
      m,
      [
        [0, -0.371, -0.284, 0.554],
        [0, 0.16, 0.252, 0.48],
        [0, 0.643, 0.455, 0.37],
        [0, 1.14, 0.579, 0.304],
        [0, 1.425, 0.961, 0.276],
        [0, 1.47, 1.395, 0.205],
      ],
      14,
    );
    for (let j = 0; j < 12; j++) {
      let k = j / 11,
        y = 1.4 * k,
        z = 0.154 + 0.667 * k;
      peb(
        neck,
        ridge,
        0,
        y,
        z + 0.387 - 0.098 * k,
        0.356 - 0.201 * k,
        0.118,
        0.189,
      ).rotation.x = -0.41;
      horn(
        neck,
        k > 0.8 ? iv : ridge,
        [0, y, z - 0.23],
        [0, y + 0.064, z - 0.441],
        [0, y + 0.212, z - 0.684],
        0.104,
        6,
      );
    }
    let head = joint(neck, "head", 0, 1.413, 1.398);
    reptileHead(head, true);
    head.rotation.x = 0.119;
    for (let d of sides) {
      let w = joint(g, "wing" + d, d * 0.449, 2, 0.23);
      membrane(w, d, 2.97, web, ridge);
      for (let j = 0; j < 8; j++) {
        let a = 0.322 + j * 0.307;
        tuft(
          g,
          ridge,
          [0.487 * d, 1.497, 1.092 - 0.212 * j],
          [0.692 * d, 1.647 + 0.14 * sin(a), 0.598 - 0.213 * j],
          0.18,
          0.017,
          0.47,
        );
      }
      for (let i = 0; i < 2; i++) {
        let leg = joint(
          g,
          "leg" + (2 * i + Number(d > 0)),
          d * 0.493,
          1.394,
          i ? -0.834 : 0.779,
        );
        sweep(
          leg,
          m,
          [
            [d * 0.215, -1.31, 0.186, 0.123],
            [d * 0.233, -1.021, -0.014, 0.163],
            [d * 0.279, -0.834, i ? -0.246 : -0.12, 0.177],
            [d * 0.241, -0.444, i ? 0.168 : 0.019, 0.263],
            [d * 0.071, -0.165, 0, 0.317],
            [0, 0.153, 0, 0.211],
          ],
          10,
        );
        peb(leg, ridge, d * 0.216, -1.272, 0.257, 0.212, 0.133, 0.328);
        paws(leg, ridge, 0.219 * d, -1.293, 0.532, 2.8);
        for (let j = 0; j < 3; j++)
          stonelet(
            leg,
            ridge,
            d * 0.321,
            -0.562 - j * 0.222,
            0.032,
            0.153,
            0.163,
            0.181,
          );
      }
    }
    let tail = joint(g, "tail", 0, 1.41, -0.978);
    sweep(
      tail,
      m,
      Array.from({ length: 20 }, (_, i) => [
        sin(i * 0.33) * 0.39,
        -i * 0.056,
        -i * 0.208,
        0.424 - 0.021 * i,
      ]),
      11,
    );
    for (let i = 0; i < 17; i++)
      horn(
        tail,
        ridge,
        [sin(i * 0.33) * 0.39, 0.311 - i * 0.073, -i * 0.208],
        [sin(i * 0.33) * 0.39, 0.531 - i * 0.081, -i * 0.208],
        [sin(i * 0.33) * 0.39, 0.628 - i * 0.085, -i * 0.208 - 0.246],
        0.078 - i * 0.003,
        5,
      );
    for (let i = 0; i < 9; i++)
      horn(
        g,
        ridge,
        [0, 1.99, 0.681 - i * 0.202],
        [0, 2.343, 0.579 - i * 0.202],
        [0, 2.631 - i * 0.054, 0.244 - i * 0.202],
        0.121,
        7,
      );
    return g;
  }
  function serpent() {
    let g = group(scene),
      m = finish(0x29654e, scale),
      belly = finish(0xc4b17f, scale);
    for (let i = 0; i < 17; i++) {
      let s = joint(g, "seg" + i),
        w = 0.44 * (i < 3 ? 0.84 + i * 0.06 : 1 - (i - 3) * 0.057);
      const link = joint(g, "link" + i);
      const previous =
        i === 0
          ? 0.245
          : 0.44 * (i < 4 ? 0.84 + (i - 1) * 0.06 : 1 - (i - 4) * 0.057);
      rod(link, m, [0, 0, 0], [0, 1, 0], w * 0.968, previous * 0.975, 16);

      peb(s, m, 0, 0, 0, w, w * 0.94, w * 1.35 + 0.151);
      for (let d of sides) {
        peb(
          s,
          belly,
          d * w * 0.27,
          -w * 0.65,
          0,
          w * 0.46,
          w * 0.286,
          w * 1.13,
        );
        tuft(
          s,
          finish(0x829559, scale),
          [d * 0.68 * w, 0.43 * w, 0.32 * w],
          [d * 1.061 * w, 0.267 * w, -0.657 * w],
          w * 0.239,
          0.011,
          0.76,
        );
      }
      horn(
        s,
        m,
        [0, 0.612 * w, 0],
        [0, 1.29 * w, 0],
        [0, 1.327 * w, -0.422],
        0.165 * w,
        5,
      );
    }
    reptileHead(joint(g, "head"), false);
    g.userData.kind = "serpent";
    return g;
  }

  function lord(o, id) {
    let rig = o.getObjectByName("rig"),
      head = o.getObjectByName("head");
    if (!rig || !head) return;
    let royal = finish(
      [2, 5].includes(id)
        ? 0xe0ae57
        : id === 7
          ? 0x762d1d
          : id === 10
            ? 0xc8ad94
            : 0x49355e,
      bronze,
    );
    let gems =
      id === 2 ? lightGlass : [7, 5].includes(id) ? windows : abyssGlass;
    let cloth = finish(
      [2, 10].includes(id)
        ? 0x392741
        : id === 7
          ? 0x55130d
          : id === 4
            ? 0x912529
            : 0x381d52,
      clothType,
    );
    if (id === 4) {
      rig.scale.set(1.17, 0.961, 1.14);
      head.scale.multiplyScalar(1.07);
      for (let d of sides) {
        halo(head, gold, d * 0.18, 0.04, -0.004, 0.032, 0.008, 12);
        horn(
          head,
          ivory(),
          [d * 0.055, -0.085, 0.105],
          [d * 0.11, -0.058, 0.22],
          [d * 0.097, 0.022, 0.158],
          0.024,
        );
      }
      return;
    }
    if (id === 8) {
      form(
        rig,
        cloth,
        [
          [-0.96, 0.488, 0.492],
          [-0.822, 0.45, 0.423],
          [-0.64, 0.393, 0.371],
          [-0.23, 0.31, 0.32],
          [0.083, 0.201, 0.197],
        ],
        0.098,
        44,
      );
      for (let j = 0; j < 10; j++) {
        let a = (j * TAU) / 10;
        sweep(
          rig,
          gold,
          [
            [0.217 * sin(a), -0.044, 0.206 * cos(a), 0.008],
            [0.344 * sin(a + 0.04), -0.489, 0.374 * cos(a + 0.04), 0.012],
            [0.442 * sin(a), -0.877, 0.451 * cos(a), 0.004],
          ],
          5,
        );
        drop(
          rig,
          gems,
          0.46 * sin(a),
          -0.865,
          0.48 * cos(a),
          0.018,
          0.041,
          0.018,
        );
      }
      halo(head, gold, 0, 0.152, 0, 0.342, 0.009).rotation.x = PI / 2;
      for (let j = 0; j < 12; j++)
        drop(
          head,
          abyssGlass,
          0.326 * sin((j * PI) / 6),
          0.104,
          0.326 * cos((j * PI) / 6),
          0.009,
          0.044,
          0.009,
        );
    }
    if (id === 7 || id === 11) {
      for (let d of sides) {
        horn(
          head,
          royal,
          [0.086 * d, 0.127, 0.043],
          [0.469 * d, 0.248, -0.064],
          [0.271 * d, 0.615, -0.265],
          0.109,
          15,
        );
        horn(
          head,
          gems,
          [0.106 * d, 0.16, 0.057],
          [0.377 * d, 0.214, 0.059],
          [0.327 * d, 0.463, -0.041],
          0.033,
          10,
        );
      }
    }
    if (id === 2 || id === 10) {
      for (let j = -6; j <= 6; j++) {
        let a = j * 0.216;
        let x = sin(a),
          z = cos(a);
        drop(
          head,
          j % 2 ? royal : gold,
          0.133 * x,
          0.147,
          0.134 * z,
          0.023,
          0.11 - 0.009 * Math.abs(j),
          0.032,
        );
        drop(head, gems, 0.15 * x, 0.149, 0.155 * z, 0.009, 0.021, 0.01);
      }
    }
    if (id !== 5 && id !== 8) {
      for (let d of sides) {
        let arm = rig.getObjectByName("arm" + d);
        for (let i = 0; i < 4; i++) {
          let x = (0.09 + i * 0.031) * d;
          tuft(
            arm,
            royal,
            [0.024 * d, 0.044, 0.087 - i * 0.05],
            [x + d * 0.18, 0.172 + i * 0.051, -0.082 - i * 0.056],
            0.083,
            0.004,
            0.5,
          );
          drop(arm, gems, x, 0.092, 0.119 - i * 0.045, 0.02, 0.053, 0.023);
        }
        grid(rig, cloth, 9, 10, (u, t) => [
          d * (0.043 + 0.13 * u + 0.121 * t),
          -0.041 - t * (0.73 - 0.21 * u),
          0.161 + t * 0.145 + 0.019 * cos(u * 16 + t),
        ]);
        sweep(rig, royal, [
          [0.125 * d, 0, 0.164, 0.012],
          [0.171 * d, -0.366, 0.245, 0.013],
          [0.199 * d, -0.693, 0.321, 0.005],
        ]);
      }
    }
    if (id === 5) {
      let cloud = rig.getObjectByName("swirl");
      for (let j = 0; j < 13; j++) {
        let a = j * 2.399;
        stonelet(
          cloud,
          j % 3 ? royal : windows,
          cos(a) * 0.435,
          -0.36 + 0.3 * sin(3 * a),
          sin(a) * 0.435,
          0.043,
          0.062,
          0.039,
        );
      }
      for (let d of sides) halo(head, gold, d * 0.127, -0.039, 0, 0.037, 0.007);
    }
  }
  return {
    wolf,
    slime,
    spirit: wraith,
    giant,
    tree,
    serpent,
    dragon,
    wings,
    lord,
  };
})();
