"use strict";
// 外周の星灯台。各地点は接近時に一度だけ開放し、その後は地図から転移可能。
const Frontier = (() => {
  const fixtures = [];
  function setup() {
    for (const b of beacons) {
      const base = group(field, b.bx, ground(b.bx, b.bz), b.bz),
        trim = mat(zones[b.id].tint, null, {
          emissive: zones[b.id].tint,
          emissiveIntensity: 0.48,
        });
      for (let j = 0; j < 3; j++) {
        const r = 3.7 - j * 0.21;
        rod(
          base,
          j === 1 ? gold : stone,
          [0, -0.27 + j * 0.097, 0],
          [0, -0.17 + j * 0.097, 0],
          r,
          r,
          32,
        );
      }
      const count = b.id % 2 ? 6 : 4;
      for (let i = 0; i < count; i++) {
        let a = ((i + 0.5) * TAU) / count,
          x = cos(a) * 2.87,
          z = sin(a) * 2.87,
          h = 4.5 + 1.4 * (i % 2);
        rod(base, stone, [x, 0.01, z], [x, h, z], 0.39, 0.215, 8);
        rod(base, gold, [x, h - 0.32, z], [x, h, z], 0.31, 0.31, 8);
        part(base, gems, trim, x, h + 0.41, z, 0.24, 0.57, 0.24);
        rod(
          base,
          gold,
          [x, h - 1, z],
          [x * 0.55, h + 1.5, z * 0.55],
          0.065,
          0.012,
          6,
        );
      }
      for (let j = 0; j < 3; j++)
        Sculpt.halo(
          base,
          gold,
          0,
          0.046,
          0,
          1.3 + 0.32 * j,
          0.027,
          52,
        ).rotation.x = PI / 2;
      batch(base);
      addLod(base, 195, 12);
      let crystal = group(base, 0, 3.7, 0);
      part(crystal, gems, trim, 0, 0, 0, 0.62, 1.46, 0.62);
      for (let i = 0; i < 2; i++)
        Sculpt.halo(
          crystal,
          gold,
          0,
          0,
          0,
          1.83 + i * 0.22,
          0.05,
          50,
        ).rotation.set(0.4, (i * PI) / 2, 0.5);
      batch(crystal);
      fixtures.push({ base, crystal, b });
    }
  }
  function draw(p, t) {
    for (let { base, crystal, b } of fixtures)
      if (base.visible) {
        crystal.rotation.y = t * 0.62;
        crystal.position.y = 3.7 + 0.18 * sin(2 * t);
        if (base.position.distanceTo(p) < 94)
          tag(
            base.position,
            (P.beacons.includes(b.id) ? "✦ " : "◇ ") + b.name,
            "#ffe59e",
            7.6,
            15,
          );
      }
  }
  function discover() {
    if (P.d >= 0 || P.hp <= 0) return;
    for (let b of beacons) {
      if (P.beacons.includes(b.id) || distance(b, P) > U * 6) continue;
      P.beacons.push(b.id);
      if (P.pin && distance(P.pin, b) < U * 6) delete P.pin;
      P.gold += 250;
      P.mats[b.id] += 3;
      burst(P, "#85ffe3", 36, 3);
      sound("clear");
      announce(
        "星灯台を開放　" + b.name,
        "転移可能　＋250 G　" + zones[b.id].mat + " ×3",
        "#9fffe7",
      );
      save();
    }
  }
  function buttons() {
    return beacons
      .map(
        (b) =>
          '<button title="' +
          b.name +
          '" aria-label="' +
          b.name +
          '" class="deep way7 ' +
          (P.beacons.includes(b.id) ? "found7" : "") +
          '" data-do="beacon:' +
          b.id +
          '" style="left:' +
          (100 * b.x) / SPAN +
          "%;top:" +
          (100 * b.y) / SPAN +
          '%">' +
          (P.beacons.includes(b.id) ? "✦" : "◇") +
          "</button>",
      )
      .join("");
  }
  function list() {
    return (
      '<div class="route7">' +
      beacons
        .map((b) =>
          button(
            "beacon:" + b.id,
            (P.beacons.includes(b.id) ? "✦ " : "◇ ") + b.name,
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function select(id) {
    const b = beacons.find((q) => q.id === id);
    if (!b) return;
    if (P.beacons.includes(id)) {
      delete P.pin;
      moveTo(id, b.x - zones[id].x, b.y - zones[id].y + 24);
      return;
    }
    P.pin = { x: b.x, y: b.y };
    save();
    hide();
    if (P.d < 0) aimQuest();
    toast(b.name + " にピンを立てました。6 m以内に近づくと開放されます");
  }
  return { setup, draw, discover, buttons, select, list };
})();

// 通常時・激怒時に1つずつ。各段の予告を先に置き、避ける順番を見せる。
(() => {
  const tau = Math.PI * 2,
    half = Math.PI / 2;
  const ice = { ail: "凍傷" },
    burn = { ail: "火傷" },
    poison = { ail: "毒" },
    hex = { ail: "呪い" },
    jump = { low: true, k: 0.85 };
  function radial(b, n, a, reach, width, time, opt = {}, skip = -1) {
    for (let j = 0; j < n; j++)
      if (j !== skip)
        b.line(b.e.x, b.e.y, a + (tau * j) / n, reach, width, time, opt);
  }
  function petals(b, x, y, n, r, area, t, step, ang, opt = {}) {
    for (let i = 0; i < n; i++) {
      let a = ang + (tau * i) / n;
      b.circle(
        clamp(x + r * cos(a), 122, 778),
        clamp(y + r * sin(a), 115, 765),
        area,
        t + i * step,
        opt,
      );
    }
  }
  function rail(b, offset, angle, delay, width, opt = {}) {
    let u = cos(angle),
      v = sin(angle);
    b.line(
      b.p.x - u * 370 - v * offset,
      b.p.y - v * 370 + u * offset,
      angle,
      740,
      width,
      delay,
      opt,
    );
  }
  function spiral(b, n, count, twist, opt = {}) {
    for (let i = 0; i < count; i++)
      later(620 + i * 155, () => {
        if (!b.e.awake || !alive(b.e)) return;
        for (let j = 0; j < n; j++)
          b.shot(b.a + twist * i + (tau * j) / n, {
            speed: 149,
            r: 13,
            life: 3,
            k: 0.56,
            ...opt,
          });
      });
  }
  const added = [
    [
      [
        "氷牙の峡谷",
        (b) => {
          for (let d of [-1, 1]) rail(b, d * 95, b.a, 940, 109, ice);
          rail(b, 0, b.a, 1750, 91, jump);
        },
      ],
      [
        "白狼の狩場",
        (b) => {
          petals(b, b.p.x, b.p.y, 6, 133, 66, 990, 100, b.a, ice);
          b.circle(b.p.x, b.p.y, 98, 2020, jump);
        },
      ],
    ],
    [
      [
        "崩れる星盤",
        (b) => {
          for (let j = 0; j < 3; j++)
            b.ring(450, 440, 280 - j * 88, 367 - j * 88, 1060 + 430 * j, jump);
          b.circle(450, 440, 104, 2360);
        },
      ],
      [
        "星屑の噴泉",
        (b) => {
          b.circle(b.e.x, b.e.y, 133, 820);
          spiral(b, 4, 8, 0.19);
          b.ring(b.e.x, b.e.y, 231, 315, 2040, jump);
        },
      ],
    ],
    [
      [
        "天秤の雷",
        (b) => {
          for (let d of [-1, 1]) {
            rail(b, d * 124, 0.78, 960, 83);
            rail(b, d * 124, -0.78, 1710, 83);
          }
          b.circle(b.p.x, b.p.y, 65, 2120, { ail: "感電" });
        },
      ],
      [
        "六翼の裁き",
        (b) => {
          radial(b, 6, b.a, 570, 63, 910);
          radial(b, 6, b.a + Math.PI / 6, 570, 72, 1740);
          b.ring(b.e.x, b.e.y, 85, 194, 2140, jump);
        },
      ],
    ],
    [
      [
        "茨の花冠",
        (b) => {
          petals(b, b.p.x, b.p.y, 8, 158, 62, 920, 120, 0, { bind: 0.7 });
          b.circle(b.p.x, b.p.y, 86, 2130, poison);
        },
      ],
      [
        "腐食の胞子",
        (b) => {
          b.cone(b.a, 0.94, 343, 1030, { ...poison, life: 1300 });
          spiral(b, 3, 7, -0.26, poison);
        },
      ],
    ],
    [
      [
        "地走り三連",
        (b) => {
          for (let i = 0; i < 3; i++)
            b.circle(
              b.e.x + cos(b.a) * (93 + i * 105),
              b.e.y + sin(b.a) * (93 + i * 105),
              77,
              940 + i * 347,
              i === 2 ? { k: 1.3 } : jump,
            );
        },
      ],
      [
        "族長の挟撃",
        (b) => {
          for (let d of [-1, 1]) b.cone(b.a + 1.08 * d, 0.76, 312, 990);
          b.dash(b.a, 350, 87, 1810);
          b.circle(b.e.x, b.e.y, 116, 2180, jump);
        },
      ],
    ],
    [
      [
        "流砂の迷路",
        (b) => {
          for (let i = -2; i <= 2; i++)
            rail(b, i * 124, b.a, 990 + (i + 2) * 240, 69, { bind: 0.67 });
        },
      ],
      [
        "砂時計の檻",
        (b) => {
          for (let d of [-1, 1]) b.cone(b.a + d * half, 0.87, 422, 960);
          b.ring(b.p.x, b.p.y, 90, 266, 1260, { bind: 0.62 });
          b.circle(b.p.x, b.p.y, 99, 2130);
        },
      ],
    ],
    [
      [
        "蛇行する毒沼",
        (b) => {
          for (let i = 0; i < 6; i++) {
            let t = i * 72 - 180,
              s = sin(1.65 * i) * 68;
            b.circle(
              b.p.x + t * cos(b.a) - s * sin(b.a),
              b.p.y + t * sin(b.a) + s * cos(b.a),
              62,
              890 + 194 * i,
              { ...poison, life: 1250 },
            );
          }
        },
      ],
      [
        "蛇眼の抱擁",
        (b) => {
          radial(b, 5, b.a, 455, 73, 1030, { bind: 0.64 });
          b.ring(b.e.x, b.e.y, 122, 326, 1830, poison);
          b.circle(b.e.x, b.e.y, 91, 2230, jump);
        },
      ],
    ],
    [
      [
        "火輪の舞",
        (b) => {
          for (let i = 0; i < 3; i++)
            b.cone(b.a + (i - 1) * 1.34, 0.69, 390, 910 + i * 430, burn);
          b.ring(b.e.x, b.e.y, 94, 236, 2170, jump);
        },
      ],
      [
        "噴火連鎖",
        (b) => {
          petals(b, 450, 440, 8, 226, 93, 820, 118, b.a, {
            ...burn,
            life: 1330,
          });
          b.circle(450, 440, 146, 2060, burn);
        },
      ],
    ],
    [
      [
        "月蝕の影",
        (b) => {
          b.circle(b.p.x, b.p.y, 136, 970, hex);
          b.ring(b.p.x, b.p.y, 125, 269, 1880, hex);
        },
      ],
      [
        "鏡月の罠",
        (b) => {
          for (let d of [-1, 1]) {
            b.circle(450 + d * 152, 440, 137, 1090, hex);
            b.ring(450 + d * 152, 440, 127, 227, 1920, jump);
          }
          rail(b, 0, half, 2260, 78);
        },
      ],
    ],
    [
      [
        "冥竜の双翼",
        (b) => {
          for (let d of [-1, 1]) b.cone(b.a + d * 1.24, 0.91, 408, 891, burn);
          b.cone(b.a, 0.51, 538, 1710, { ...burn, k: 1.45 });
        },
      ],
      [
        "竜星の渦",
        (b) => {
          petals(b, b.e.x, b.e.y, 7, 251, 82, 1170, 128, b.a, burn);
          spiral(b, 5, 8, 0.174, burn);
        },
      ],
    ],
    [
      [
        "堕天の星座",
        (b) => {
          radial(b, 7, b.a, 590, 57, 1150, {}, 3);
          petals(b, b.e.x, b.e.y, 7, 201, 65, 1830, 0, b.a + 0.43);
        },
      ],
      [
        "光と影の境界",
        (b) => {
          b.ring(450, 440, 125, 290, 930, hex);
          b.circle(450, 440, 125, 1640);
          b.safe(3, 116, 2370, { k: 1.25 });
        },
      ],
    ],
    [
      [
        "深淵の歯車",
        (b) => {
          for (let i = 0; i < 3; i++)
            radial(
              b,
              4,
              b.a + i * 0.51,
              562,
              62,
              851 + i * 471,
              i === 2 ? hex : {},
            );
        },
      ],
      [
        "虚空の終奏",
        (b) => {
          petals(b, 450, 440, 6, 211, 82, 900, 90, b.a, hex);
          b.ring(450, 440, 110, 314, 1610, jump);
          b.safe(3, 111, 2390, { k: 1.4 });
        },
      ],
    ],
  ];
  added.forEach((pair, id) =>
    pair.forEach(([name, fn], phase) => {
      bosses[id][phase + 2].push([
        name,
        (b) => {
          fn(b);
          return phase ? 2480 : 2360;
        },
      ]);
    }),
  );
})();
