"use strict";
// 魔物、ボス、武器、攻撃予告、光の粒の描画。
const skinMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    side: T.DoubleSide,
  }),
  glowMat = new T.MeshBasicMaterial({ vertexColors: true });
const tinted = (hex, to, k) =>
  new T.Color(hex).lerp(new T.Color(to), k).getHex();

// ---- 武器 ----
function weaponModel(type) {
  let g = new T.Group(),
    shine = mat(0xffffff, null, { emissive: 0x88aaff, emissiveIntensity: 0.7 });
  g.userData.shine = shine;
  const blade = (len, w, z = 0.137) => {
    let b = rod(g, steel, [0, 0, z], [0, 0, z + len], w, 0.002, 4);
    b.scale.x = 0.32;
    let c = rod(g, shine, [0, 0, z], [0, 0, z + len * 0.82], w * 0.3, 0.002, 4);
    c.scale.x = 1.25;
  };
  if (type === 0) {
    rod(g, rawhide, [0, 0, -0.17], [0, 0, 0.139], 0.023);
    rod(g, gold, [0, -0.142, 0.131], [0, 0.142, 0.131], 0.022);
    oval(g, gold, 0, 0, -0.19, 0.035, 0.035, 0.035);
    blade(0.94, 0.056);
  } else if (type === 1 || type === 4) {
    rod(g, wood, [0, 0, -0.75], [0, 0, 0.72], 0.022, 0.03);
    if (type === 1) {
      part(g, gems, shine, 0, 0, 0.88, 0.09, 0.09, 0.15);
      for (let i = 0; i < 4; i++) {
        let a = (i * PI) / 2;
        rod(
          g,
          gold,
          [cos(a) * 0.03, sin(a) * 0.03, 0.66],
          [cos(a) * 0.13, sin(a) * 0.13, 0.9],
          0.016,
          0.006,
        );
      }
    } else {
      let t = mesh(
        g,
        new T.TorusGeometry(0.13, 0.018, 8, 26),
        gold,
        0,
        0,
        0.86,
      );
      t.rotation.y = PI / 2;
      oval(g, shine, 0, 0, 0.86, 0.055, 0.055, 0.055);
    }
  } else if (type === 2) {
    rod(g, rawhide, [0, 0, -0.12], [0, 0, 0.1], 0.021);
    rod(g, gold, [0, -0.07, 0.1], [0, 0.07, 0.1], 0.017);
    blade(0.46, 0.046, 0.1);
  } else if (type === 3) {
    for (let d of [-1, 1]) {
      rod(g, wood, [0, 0, 0.04], [0, d * 0.4, -0.03], 0.027, 0.02);
      rod(g, wood, [0, d * 0.4, -0.03], [0, d * 0.62, -0.2], 0.02, 0.008);
      rod(g, rawhide, [0, d * 0.62, -0.2], [0, 0, -0.24], 0.005);
    }
    oval(g, shine, 0, 0, 0.07, 0.035, 0.06, 0.03);
  } else if (type === 5) {
    oval(g, metal, 0, 0, 0.02, 0.09, 0.1, 0.11);
    for (let i = 0; i < 3; i++)
      rod(
        g,
        steel,
        [(i - 1) * 0.045, 0.02, 0.08],
        [(i - 1) * 0.05, 0.02, 0.3],
        0.02,
        0.002,
      );
    oval(g, shine, 0, 0.085, 0.03, 0.035, 0.03, 0.04);
  } else if (type === 6) {
    rod(g, wood, [0, 0, -0.85], [0, 0, 0.95], 0.022);
    blade(0.42, 0.07, 0.95);
    for (let d of [-1, 1])
      rod(g, steel, [0, 0, 0.98], [0, d * 0.16, 1.12], 0.025, 0.004);
  } else if (type === 7) {
    box(g, leather, 0, 0.02, 0.1, 0.3, 0.06, 0.24);
    box(g, rawhide, 0, 0.055, 0.1, 0.28, 0.03, 0.22);
    part(g, gems, shine, 0, 0.26, 0.1, 0.06, 0.1, 0.06);
  } else if (type === 8) {
    rod(g, wood, [0, 0, -0.25], [0, 0, 0.62], 0.025);
    box(g, metal, 0, 0, 0.66, 0.15, 0.4, 0.17);
    for (let d of [-1, 1]) box(g, gold, 0, d * 0.2, 0.66, 0.17, 0.035, 0.19);
    oval(g, shine, 0, 0, 0.77, 0.05, 0.05, 0.04);
  } else {
    for (let d of [-1, 1])
      rod(g, gold, [0, d * 0.1, -0.1], [0, d * 0.21, 0.38], 0.022, 0.015);
    rod(g, gold, [0, -0.2, 0.36], [0, 0.2, 0.36], 0.016);
    for (let i = 0; i < 4; i++)
      rod(
        g,
        shine,
        [0, (i - 1.5) * 0.05, -0.08],
        [0, (i - 1.5) * 0.09, 0.36],
        0.004,
      );
    oval(g, wood, 0, 0, -0.1, 0.05, 0.13, 0.05);
  }
  return batch(g);
}
// 持っている武器の種類に合わせて手元を差し替える。
function arm(o, type, el = 0) {
  let prop = o.userData.prop;
  if (prop.userData.type !== type) {
    for (let c of prop.children.slice()) prop.remove(c);
    o.userData.arms ??= {};
    prop.add((o.userData.arms[type] ??= weaponModel(type)));
    prop.userData.type = type;
    prop.userData.el = -1;
  }
  if (prop.userData.el !== (el || 0)) {
    prop.userData.el = el || 0;
    let m = prop.children[0].userData.shine,
      c = el ? elementColors[el] : "#9fb8d8";
    m.color.set(c);
    m.emissive.set(c);
    m.emissiveIntensity = el ? 1.1 : 0.35;
  }
}
function foeWeapon(p, look) {
  let k = look.size || 1;
  if (look.arm === "bow") {
    for (let d of [-1, 1]) {
      rod(p, wood, [0, 0, 0.04], [0, d * 0.4, -0.04], 0.028, 0.02);
      rod(p, wood, [0, d * 0.4, -0.04], [0, d * 0.58, -0.2], 0.02, 0.008);
      rod(p, rawhide, [0, d * 0.58, -0.2], [0, 0, -0.22], 0.006);
    }
  } else if (look.arm === "staff") {
    rod(p, wood, [0, 0, -0.7], [0, 0, 0.72], 0.025, 0.034);
    part(p, gems, windows, 0, 0, 0.84, 0.1, 0.1, 0.13);
  } else if (look.arm === "axe") {
    rod(p, wood, [0, 0, -0.3], [0, 0, 0.8], 0.034);
    for (let d of [-1, 1])
      part(p, gems, steel, 0, d * 0.17, 0.68, 0.035, 0.2, 0.2);
  } else if (look.arm === "club") {
    rod(p, bark, [0, 0, -0.2], [0, 0, 0.9], 0.04, 0.15);
    for (let i = 0; i < 9; i++)
      rod(
        p,
        steel,
        [0, 0, 0.5 + (i % 3) * 0.14],
        [cos(i * 2.1) * 0.22, sin(i * 2.1) * 0.22, 0.5 + (i % 3) * 0.14],
        0.03,
        0.002,
        5,
      );
  } else if (look.arm === "flame" || look.arm === "light") {
    let m = look.arm === "flame" ? windows : lightGlass;
    rod(p, dark, [0, 0, -0.2], [0, 0, 0.14], 0.03);
    rod(p, gold, [0, -0.2, 0.14], [0, 0.2, 0.14], 0.03);
    rod(p, m, [0, 0, 0.14], [0, 0, 1.3], 0.075, 0.004, 4).scale.x = 0.4;
  } else if (look.arm === "sword") {
    rod(p, rawhide, [0, 0, -0.14], [0, 0, 0.12], 0.024);
    rod(p, gold, [0, -0.12, 0.12], [0, 0.12, 0.12], 0.022);
    rod(p, steel, [0, 0, 0.12], [0, 0, 0.72 * k], 0.055, 0.002, 4).scale.x =
      0.32;
  }
}
function foeHelm(head, rig, look, plate, fabric) {
  let h = look.helm;
  if (h === "cap" || h === "horn") {
    oval(head, plate, 0, 0.118, -0.023, 0.14, 0.092, 0.151);
    for (let d of [-1, 1])
      rod(
        head,
        h === "horn" ? rawhide : gold,
        [d * 0.085, 0.13, -0.02],
        [
          d * (h === "horn" ? 0.26 : 0.156),
          h === "horn" ? 0.34 : 0.239,
          -0.053,
        ],
        0.042,
        0.004,
      );
  } else if (h === "full") {
    oval(head, plate, 0, 0.05, 0.0, 0.142, 0.178, 0.158);
    box(head, windows, 0, 0.035, 0.145, 0.15, 0.022, 0.03);
    rod(
      head,
      look.feather ? windows : gold,
      [0, 0.2, 0.02],
      [0, 0.33, -0.16],
      0.03,
      0.012,
    );
  } else if (h === "hood") {
    rod(head, fabric, [0, -0.1, -0.03], [0, 0.34, -0.09], 0.2, 0.01, 14);
    rod(rig, fabric, [0, -0.75, 0], [0, 0.1, 0], 0.4, 0.19, 14);
  } else if (h === "turban") {
    for (let i = 0; i < 3; i++)
      oval(
        head,
        fabric,
        0,
        0.1 + i * 0.045,
        -0.02,
        0.15 - i * 0.025,
        0.05,
        0.155 - i * 0.025,
      );
    oval(head, gold, 0, 0.12, 0.13, 0.03, 0.035, 0.02);
    box(head, fabric, 0, -0.05, 0.105, 0.16, 0.08, 0.06);
  } else if (h === "crown") {
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * TAU;
      rod(
        head,
        gold,
        [cos(a) * 0.13, 0.12, sin(a) * 0.13 - 0.01],
        [cos(a) * 0.16, i % 2 ? 0.25 : 0.32, sin(a) * 0.16 - 0.01],
        0.03,
        0.004,
        5,
      );
    }
  } else if (h === "hat") {
    rod(head, fabric, [0, 0.11, 0], [0, 0.14, 0], 0.38, 0.36, 22);
    rod(head, fabric, [0, 0.13, 0], [0.05, 0.62, -0.14], 0.19, 0.01, 14);
    rod(head, gold, [0, 0.14, 0], [0, 0.18, 0], 0.2, 0.19, 18);
  } else if (h === "leaf") {
    for (let i = 0; i < 7; i++) {
      let a = (i / 7) * TAU;
      rod(
        head,
        fabric,
        [cos(a) * 0.1, 0.1, sin(a) * 0.1],
        [cos(a) * 0.22, 0.34, sin(a) * 0.22],
        0.05,
        0.002,
        4,
      );
    }
  }
}
// 関節ごとに1つの形へまとめ、描画回数を減らす。
function bake(root) {
  let nodes = [];
  root.traverse((o) => !o.isMesh && nodes.push(o));
  for (let n of nodes) {
    let bins = [[], []];
    for (let o of n.children.slice()) {
      if (!o.isMesh || o.userData.keep) continue;
      o.updateMatrix();
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrix);
      g.deleteAttribute("uv");
      let glow =
          o.material.emissiveIntensity > 0.9 &&
          o.material.emissive.getHex() > 0,
        c = (glow ? o.material.emissive : o.material.color).clone(),
        count = g.attributes.position.count,
        a = new Float32Array(count * 3);
      if (!glow && o.material.map)
        c.multiplyScalar(o.material === rawhide ? 0.4 : 0.77);
      g.setAttribute(
        "surfaceID",
        new T.BufferAttribute(
          new Float32Array(count).fill(Sculpt.layer(o.material)),
          1,
        ),
      );
      if (glow) c.lerp(new T.Color(0xffffff), 0.25);
      // 焼き込み時に表面の陰影と素材の色むらを残す
      let pos = g.attributes.position,
        norm = g.attributes.normal;
      for (let i = 0; i < count; i++) {
        let t = glow
          ? 1
          : 0.83 +
            0.125 * norm.getY(i) +
            0.1 * noise(19 * pos.getX(i) + 13 * pos.getZ(i), 26 * pos.getY(i));
        a[i * 3] = c.r * t;
        a[i * 3 + 1] = c.g * t;
        a[i * 3 + 2] = c.b * t;
      }
      g.setAttribute("color", new T.BufferAttribute(a, 3));
      bins[+glow].push(g);
      n.remove(o);
    }
    bins.forEach((list, i) => {
      if (!list.length) return;
      let m = mesh(n, mergeGeometries(list), i ? glowMat : skinMat);
      m.castShadow = !i;
    });
  }
  return root;
}
function relink(o) {
  let get = (n) => o.getObjectByName(n),
    u = (o.userData = { ...o.userData });
  if (u.human) {
    u.rig = get("rig");
    u.head = get("head");
    u.limbs = [-1, 1].map((d) => ({
      d,
      hip: get("hip" + d),
      knee: get("knee" + d),
      arm: get("arm" + d),
      elbow: get("elbow" + d),
    }));
  }
  u.joints = {};
  for (let n of [
    "head",
    "tail",
    "leg0",
    "leg1",
    "leg2",
    "leg3",
    "wing-1",
    "wing1",
    "swirl",
    "orbs",
    "armL",
    "armR",
    "neck",
    "halo",
    "jaw",
  ])
    u.joints[n] = get(n);
  u.skin = skinMat.clone();
  u.skin.onBeforeCompile = (s) => Sculpt.shader(s, true);
  o.traverse((m) => {
    if (m.isMesh && m.material === skinMat) m.material = u.skin;
  });
  return o;
}
function wings(...args) {
  return Fauna.wings(...args);
}
const lookOf = (zone, role) => {
  let z = zones[zone],
    t = z.tint,
    goblin = [4, 6].includes(zone),
    knight = [0, 1, 2, 7, 8].includes(zone);
  let look = {
    goblin,
    skin: goblin
      ? zone === 4
        ? 0x7e974f
        : 0x4f8a6e
      : knight
        ? 0x4a4450
        : 0xa8744f,
    cloth: goblin
      ? zone === 4
        ? 0x7a2a18
        : 0x2f4b52
      : tinted(t, 0x20161c, 0.35),
    under: tinted(t, 0x1b1a22, 0.72),
    armor: knight ? tinted(t, 0xcfd6df, 0.28) : tinted(t, 0x4b3a2c, 0.6),
    helm: knight ? "full" : zone === 5 ? "turban" : zone === 3 ? "leaf" : "cap",
    arm: "sword",
    size: goblin ? 0.85 : 1.25,
  };
  if (role === "archer") look.arm = "bow";
  if (role === "mage") {
    look.arm = "staff";
    look.helm = "hood";
    look.cloth = tinted(t, 0x2a1038, 0.45);
  }
  if (role === "chief") {
    look.arm = "axe";
    look.helm = "horn";
    look.cloth = 0x8c2330;
  }
  return look;
};
function foeHuman(look, extra) {
  let o = humanoid("foe", look);
  extra?.(o.userData.rig, o.userData.head, o);
  o.userData = {
    human: true,
    gob: look.goblin,
    float: o.userData.float,
  };
  return o;
}
function wolf(...args) {
  return Fauna.wolf(...args);
}
function slime(z) {
  return Fauna.slime(z);
}
function spirit(zone) {
  let g = group(scene),
    z = zones[zone],
    el = z.resist[2],
    c = elementColors[el] || "#b0ffd0",
    core = mat(c, null, { emissive: new T.Color(c), emissiveIntensity: 1.3 }),
    veil = mat(tinted(z.tint, 0x1a1830, 0.3));
  part(g, gems, core, 0, 1.15, 0, 0.23, 0.3, 0.23);
  oval(g, veil, 0, 1.2, -0.06, 0.36, 0.42, 0.32);
  rod(g, veil, [0, 1.0, -0.08], [0, 0.15, -0.5], 0.3, 0.01, 10);
  for (let d of [-1, 1]) {
    oval(g, core, d * 0.12, 1.28, 0.24, 0.045, 0.06, 0.04);
    let w = group(g, d * 0.26, 1.25, -0.1);
    w.name = "wing" + d;
    for (let i = 0; i < 3; i++) {
      let a = 0.6 - i * 0.6;
      rod(
        w,
        i % 2 ? veil : core,
        [0, 0, 0],
        [d * cos(a) * (0.75 - i * 0.12), sin(a) * 0.6, -0.15],
        0.07,
        0.002,
        4,
      );
    }
  }
  let orbs = group(g, 0, 1.1, 0);
  orbs.name = "orbs";
  for (let i = 0; i < 5; i++) {
    let a = (i / 5) * TAU;
    part(
      orbs,
      gems,
      core,
      cos(a) * 0.72,
      sin(i * 2) * 0.2,
      sin(a) * 0.72,
      0.07,
      0.12,
      0.07,
    );
  }
  Fauna.spirit(g, zone);
  g.userData.kind = "spirit";
  return g;
}
function golem(zone, boss) {
  let g = group(scene),
    t = zones[zone].tint,
    r = seed(zone * 31 + 5),
    rock = mat(tinted(t, 0x6f6a64, 0.55)),
    deep = mat(tinted(t, 0x2a2730, 0.6)),
    glow = [0, 2, 6, 8].includes(zone)
      ? lightGlass
      : boss
        ? abyssGlass
        : windows,
    lump = new T.DodecahedronGeometry(1, 0);
  const chunk = (p, m, x, y, z, a, b, c) => {
    let o = part(p, lump, m, x, y, z, a, b, c);
    o.rotation.set(r() * 3, r() * 3, r() * 3);
    return o;
  };
  chunk(g, rock, 0, 1.75, 0, 0.82, 0.7, 0.6);
  chunk(g, deep, 0, 1.15, 0, 0.5, 0.45, 0.42);
  for (let i = 0; i < 6; i++)
    chunk(
      g,
      rock,
      (r() - 0.5) * 1.1,
      1.6 + r() * 0.6,
      (r() - 0.5) * 0.6,
      0.4,
      0.36,
      0.4,
    );
  part(g, gems, glow, 0, 1.72, 0.56, 0.16, 0.22, 0.1);
  let head = group(g, 0, 2.42, 0.18);
  head.name = "head";
  chunk(head, rock, 0, 0, 0, 0.36, 0.32, 0.34);
  for (let d of [-1, 1])
    oval(head, glow, d * 0.13, 0.02, 0.3, 0.06, 0.035, 0.05);
  if (zone === 3)
    for (let i = 0; i < 7; i++)
      oval(
        g,
        mat(0x3f7a35),
        (r() - 0.5) * 1.3,
        2.2 + r() * 0.4,
        -0.2,
        0.35,
        0.22,
        0.35,
      );
  for (let d of [-1, 1]) {
    let a = group(g, d * 0.92, 2.05, 0);
    a.name = d < 0 ? "armL" : "armR";
    chunk(a, rock, 0, 0, 0, 0.42, 0.38, 0.38);
    chunk(a, deep, d * 0.12, -0.5, 0.05, 0.25, 0.36, 0.25);
    chunk(a, rock, d * 0.15, -1.1, 0.12, 0.4, 0.46, 0.4);
    let l = group(g, d * 0.36, 0.95, 0);
    l.name = "leg" + (d < 0 ? 0 : 1);
    chunk(l, deep, 0, -0.2, 0, 0.28, 0.4, 0.28);
    chunk(l, rock, 0, -0.7, 0.05, 0.36, 0.3, 0.4);
  }
  if (boss) {
    for (let i = 0; i < 12; i++) {
      let a = r() * TAU;
      rod(
        g,
        i % 3 ? deep : glow,
        [cos(a) * 0.5, 2, sin(a) * 0.3 - 0.2],
        [cos(a) * 1.15, 2.6 + r() * 0.7, sin(a) * 0.5 - 0.5],
        0.15,
        0.004,
        5,
      );
    }
    let orbs = group(g, 0, 2, 0);
    orbs.name = "orbs";
    for (let i = 0; i < 8; i++) {
      let a = (i / 8) * TAU;
      chunk(
        orbs,
        i % 2 ? rock : deep,
        cos(a) * 2,
        sin(i * 2.4) * 0.5,
        sin(a) * 2,
        0.16,
        0.16,
        0.16,
      );
    }
  }
  rock.userData.layer = deep.userData.layer = 4;
  Fauna.giant(g, zone, boss);
  g.userData.kind = "golem";
  return g;
}
function treant() {
  let g = group(scene),
    trunk = mat(0x5b4330),
    leafs = [0x2f6b32, 0x4b8a3a, 0x7ba645].map((c) => mat(c)),
    r = seed(77);
  form(
    g,
    trunk,
    [
      [0, 1.1, 0.95],
      [0.5, 0.72, 0.66],
      [1.6, 0.62, 0.58],
      [2.6, 0.72, 0.66],
      [3.2, 0.45, 0.42],
    ],
    0.07,
  );
  for (let i = 0; i < 9; i++) {
    let a = (i / 9) * TAU;
    rod(
      g,
      trunk,
      [cos(a) * 0.6, 0.35, sin(a) * 0.55],
      [cos(a) * 1.75, -0.08, sin(a) * 1.65],
      0.24,
      0.04,
      6,
    );
  }
  let head = group(g, 0, 2.1, 0.5);
  head.name = "head";
  for (let d of [-1, 1]) {
    oval(head, dark, d * 0.24, 0.1, 0.05, 0.16, 0.12, 0.1);
    oval(head, windows, d * 0.24, 0.1, 0.13, 0.08, 0.05, 0.05);
  }
  oval(head, dark, 0, -0.42, 0.08, 0.3, 0.12, 0.1);
  rod(head, trunk, [0, 0.05, 0], [0, -0.16, 0.42], 0.12, 0.04, 6);
  trunk.userData.layer = 6;
  Fauna.tree(g);
  for (let d of [-1, 1]) {
    let a = group(g, d * 0.66, 2.35, 0.05);
    a.name = d < 0 ? "armL" : "armR";
    rod(a, trunk, [0, 0, 0], [d * 0.75, -0.35, 0.25], 0.24, 0.17, 7);
    rod(
      a,
      trunk,
      [d * 0.75, -0.35, 0.25],
      [d * 0.95, -1.25, 0.6],
      0.19,
      0.13,
      7,
    );
    for (let i = -1; i < 2; i++)
      rod(
        a,
        trunk,
        [d * 0.95, -1.2, 0.6],
        [d * 0.95 + i * 0.2, -1.7, 0.85],
        0.07,
        0.01,
        5,
      );
    part(a, gems, leafs[1], d * 0.6, 0, 0.1, 0.35, 0.28, 0.35);
  }
  g.userData.kind = "treant";
  return g;
}
function serpent() {
  return Fauna.serpent();
}
function dragon() {
  return Fauna.dragon();
}
const bossLook = [
  () => wolf(0, true),
  () => golem(1, true),
  () =>
    foeHuman(
      {
        skin: 0xd8b48c,
        cloth: 0x2c4a7c,
        under: 0x2a2f52,
        armor: 0xe0b860,
        helm: "crown",
        arm: "light",
      },
      (rig) => wings(rig, mat(0xf2f5ff), 1.5, "feather"),
    ),
  treant,
  () =>
    foeHuman(
      {
        goblin: true,
        skin: 0x6f8f3e,
        cloth: 0x7c1f1c,
        under: 0x3c2418,
        armor: 0x6b5138,
        helm: "crown",
        arm: "club",
        size: 1.3,
      },
      (rig) => {
        oval(rig, mat(0x86a552), 0, 0.12, 0.1, 0.25, 0.25, 0.2);
        for (let d of [-1, 1])
          rod(
            rig,
            steel,
            [d * 0.28, 0.45, 0],
            [d * 0.46, 0.68, -0.04],
            0.07,
            0.002,
            5,
          );
        box(rig, mat(0x8c2330), 0, -0.1, -0.24, 0.6, 1.05, 0.03).rotation.x =
          0.16;
      },
    ),
  () =>
    foeHuman(
      {
        skin: 0xc98a45,
        cloth: 0x7a4a1e,
        under: 0x8a5a2a,
        armor: 0xe0b050,
        helm: "turban",
        arm: "sword",
        size: 1.5,
      },
      (rig, head, o) => {
        for (let d of [-1, 1]) rig.getObjectByName("hip" + d).visible = false;
        let s = group(rig, 0, -0.1, 0);
        s.name = "swirl";
        for (let i = 0; i < 7; i++) {
          let k = i / 6,
            t = mesh(
              s,
              new T.TorusGeometry(
                0.36 - k * 0.28,
                0.075 - k * 0.04,
                6,
                22,
                5.4,
              ),
              mat(i % 2 ? 0xdfa965 : 0xb87a4d),
              cos(i) * 0.04,
              -i * 0.15,
              sin(i) * 0.04,
            );
          t.rotation.x = PI / 2;
          t.rotation.z = i * 1.1;
        }
        o.userData.float = true;
      },
    ),
  serpent,
  () =>
    foeHuman(
      {
        skin: 0x7c2118,
        cloth: 0x2a0d10,
        under: 0x1d0c0e,
        armor: 0x3a2226,
        helm: "horn",
        arm: "flame",
        size: 1.4,
      },
      (rig, head) => {
        wings(rig, mat(0x5a1410, null, { side: T.DoubleSide }), 1.45, "bat");
        for (let i = 0; i < 5; i++)
          oval(
            rig,
            windows,
            ((i % 2) - 0.5) * 0.2,
            0.1 + i * 0.07,
            0.15,
            0.02,
            0.05,
            0.02,
          );
      },
    ),
  () =>
    foeHuman(
      {
        skin: 0xcdbfe0,
        cloth: 0x3b2468,
        under: 0x241640,
        armor: 0x8a6ad0,
        helm: "hat",
        arm: "staff",
      },
      (rig, head, o) => {
        rod(rig, mat(0x3b2468), [0, -0.95, 0], [0, 0.06, 0], 0.46, 0.17, 18);
        rod(rig, gold, [0, -0.95, 0], [0, -0.9, 0], 0.47, 0.46, 18);
        for (let d of [-1, 1])
          rod(
            head,
            mat(0xd9d2ff),
            [d * 0.09, 0.08, -0.06],
            [d * 0.14, -0.5, -0.12],
            0.07,
            0.02,
            7,
          );
        let orbs = group(rig, 0, 0.2, 0);
        orbs.name = "orbs";
        for (let i = 0; i < 4; i++)
          part(
            orbs,
            gems,
            abyssGlass,
            cos(i * 1.57) * 0.75,
            sin(i) * 0.1,
            sin(i * 1.57) * 0.75,
            0.08,
            0.08,
            0.08,
          );
      },
    ),
  dragon,
  () =>
    foeHuman(
      {
        skin: 0xe6d6cf,
        cloth: 0xe9e4f2,
        under: 0x2a2338,
        armor: 0xf0e2b8,
        helm: "none",
        arm: "light",
      },
      (rig, head) => {
        wings(rig, mat(0x2b2140), 1.6, "feather", 3);
        oval(head, mat(0xf4eaff), 0, 0.09, -0.04, 0.128, 0.13, 0.135);
        let h = group(head, 0, 0.36, -0.04);
        h.name = "halo";
        mesh(h, new T.TorusGeometry(0.22, 0.02, 8, 34), windows).rotation.x =
          PI / 2;
        for (let i = 0; i < 8; i++)
          rod(
            h,
            windows,
            [cos(i * 0.785) * 0.24, 0, sin(i * 0.785) * 0.24],
            [cos(i * 0.785) * 0.36, 0, sin(i * 0.785) * 0.36],
            0.016,
            0.002,
            4,
          );
      },
    ),
  () =>
    foeHuman(
      {
        skin: 0x241a30,
        cloth: 0x150d22,
        under: 0x120a1c,
        armor: 0x37244f,
        helm: "full",
        arm: "light",
        feather: true,
      },
      (rig, head) => {
        for (let i = 0; i < 9; i++) {
          let a = (i / 9) * TAU;
          rod(
            head,
            abyssGlass,
            [cos(a) * 0.13, 0.16, sin(a) * 0.13],
            [cos(a) * 0.24, 0.5, sin(a) * 0.24],
            0.03,
            0.002,
            4,
          );
        }
        box(
          rig,
          mat(0x1a0f2b, null, { side: T.DoubleSide }),
          0,
          -0.2,
          -0.25,
          0.75,
          1.35,
          0.03,
        ).rotation.x = 0.2;
        let orbs = group(rig, 0, 0.2, -0.1);
        orbs.name = "orbs";
        for (let i = 0; i < 5; i++) {
          let a = (i / 5) * TAU;
          rod(
            orbs,
            i % 2 ? steel : abyssGlass,
            [cos(a) * 1.05, -0.35, sin(a) * 1.05],
            [cos(a) * 1.05, 0.75, sin(a) * 1.05],
            0.07,
            0.003,
            4,
          );
        }
      },
    ),
];
const bossSize = [2.5, 1.75, 1.95, 1.15, 2, 2, 1.25, 2.1, 1.85, 1.35, 2.1, 2.3];
const protos = {},
  pools = {};
let drawn = {},
  built = false;
function species(e) {
  if (e.boss) return "boss" + e.zone;
  let z = e.zone > 8 ? realms[e.zone].gate : e.zone;
  return [
    "h" + z + e.role,
    "w" + z + (e.role === "alpha" ? "a" : ""),
    (z === 4 || z === 6 ? "s" : "p") + z,
    "g" + z,
  ][e.kind];
}
function buildSpecies(key, e) {
  let z = e.zone > 8 ? realms[e.zone].gate : e.zone,
    o = e.boss
      ? bossLook[e.zone]()
      : e.kind === 0
        ? foeHuman(lookOf(z, e.role))
        : e.kind === 1
          ? wolf(z, false, e.role === "alpha")
          : e.kind === 3
            ? golem(z)
            : key[0] === "s"
              ? slime(z)
              : spirit(z);
  if (o.userData.human || o.userData.kind === "golem") Dawn.adorn(o, e, z);
  if (e.boss && o.userData.human) Fauna.lord(o, e.zone);
  scene.remove(o);
  return bake(o);
}
function borrow(e) {
  let key = species(e);
  lastSeen[key] = clock;
  let n = (drawn[key] = (drawn[key] || 0) + 1) - 1,
    pool = (pools[key] ??= []);
  if (!pool[n]) {
    // 新しい姿を作るのは1コマに1種類まで。
    if (!protos[key]) {
      if (built) return null;
      built = true;
      protos[key] = buildSpecies(key, e);
    }
    let o = relink(protos[key].clone(true));
    scene.add(o);
    pool[n] = o;
  }
  return pool[n];
}
// 遠くの地域の魔物の形は手放し、長く遊んでもメモリが増え続けないようにする。
const lastSeen = {};
function forgetSpecies() {
  let all = Object.keys(protos);
  if (all.length < 24) return;
  let old = all
    .filter((k) => !drawn[k] && clock - (lastSeen[k] || 0) > 15000)
    .sort((a, b) => (lastSeen[a] || 0) - (lastSeen[b] || 0))[0];
  if (!old) return;
  for (let o of pools[old] || []) {
    scene.remove(o);
    o.userData.skin.dispose();
  }
  protos[old].traverse((m) => m.isMesh && m.geometry.dispose());
  delete protos[old];
  delete pools[old];
}
function hideFoes() {
  for (let k in pools) for (let o of pools[k]) o.visible = false;
}
function poseFoe(o, e, t) {
  let u = o.userData,
    j = u.joints,
    moving = clock - (e.step || -999) < 130 ? 1 : 0,
    f = (u.walk = lerp(u.walk || 0, moving, 0.2)),
    ph = t * (e.den === "pack" ? 13 : 9) + e.phase,
    raise = 0,
    hit = 0;
  if (e.mode === "wind") {
    let k = clamp((clock - e.wind0) / (e.until - e.wind0), 0, 1);
    raise = k < 0.72 ? smooth(0, 0.5, k) : 0;
    hit = k >= 0.72 ? (1 - k) * 0.8 : 0;
  } else if (e.boss && clock - (e.moveAt ?? -9999) < 1200) {
    let k = (clock - e.moveAt) / 1200;
    raise = k < 0.78 ? smooth(0, 0.4, k) : 0;
    hit = k >= 0.78 ? 1 - k : 0;
  }
  let sleep = e.boss && !e.awake ? 1 : 0;
  if (u.human) {
    animateHuman(o, t + e.phase, f * 0.9, 0, hit, 0, raise);
    if (e.boss) {
      let arm = u.limbs[1].arm;
      arm.rotation.z += (e.zone === 4 ? 0.58 : 0.2) * (1 - raise * 0.63);
      if (e.zone === 4) arm.rotation.y = 0.7;
    }
    if (u.float || j.orbs) u.rig.position.y += 0.22 + 0.07 * sin(t * 2);
    if (sleep) u.head.rotation.x = 0.4;
    else u.head.rotation.x = 0;
  }
  if (j.jaw)
    j.jaw.rotation.x = 0.063 + 0.049 * sin(2.8 * t) + 0.32 * raise + 0.19 * hit;
  if (e.boss && u.human) {
    u.rig.rotation.z = 0.019 * sin(t * 1.4);
    u.rig.position.y += 0.015 * sin(t * 2.1);
  }
  if (j.swirl) j.swirl.rotation.y = t * 7;
  if (j.halo) j.halo.rotation.y = t * 0.7;
  if (j.orbs) j.orbs.rotation.y = t * (e.boss ? 1.1 : 1.9);
  for (let d of [-1, 1]) {
    let w = j["wing" + d];
    if (w)
      w.rotation.y =
        d * (0.25 + 0.3 * sin(t * (e.boss ? 2.4 : 9)) - raise * 0.3);
  }
  if (u.kind === "wolf") {
    for (let i = 0; i < 4; i++)
      j["leg" + i].rotation.x =
        sin(ph + [0, PI, PI * 0.9, PI * 1.9][i]) * 0.75 * f;
    j.tail.rotation.x = 0.35 + 0.15 * sin(ph * 0.5);
    j.tail.rotation.y = 0.25 * sin(t * 3 + e.phase);
    j.head.rotation.x =
      0.085 + 0.034 * sin(t * 2.8) - raise * 0.28 + hit * 0.87 + sleep * 0.46;
    o.position.y += Math.abs(sin(ph)) * 0.07 * f - raise * 0.08;
  } else if (u.kind === "slime") {
    let b = sin(t * 5 + e.phase) * 0.07 + raise * -0.25;
    o.scale.y *= 1 + b;
    o.scale.x *= 1 - b * 0.5;
    o.scale.z *= 1 - b * 0.5;
    if (e.dash && clock > e.dash.t0)
      o.position.y +=
        1.5 *
        sin(PI * clamp((clock - e.dash.t0) / (e.dash.t1 - e.dash.t0), 0, 1));
  } else if (u.kind === "spirit") {
    o.position.y += 0.16 * sin(t * 2.2 + e.phase);
  } else if (u.kind === "golem" || u.kind === "treant") {
    let s = sin(ph * 0.55);
    if (j.leg0) {
      j.leg0.rotation.x = s * 0.5 * f;
      j.leg1.rotation.x = -s * 0.5 * f;
    }
    j.armL.rotation.x = -s * 0.35 * f - raise * 2.1 + hit;
    j.armR.rotation.x = s * 0.35 * f - raise * 2.1 + hit;
    j.head.rotation.x = sleep * 0.4;
    o.position.y += Math.abs(s) * 0.05 * f;
  } else if (u.kind === "dragon") {
    for (let i = 0; i < 4; i++)
      j["leg" + i].rotation.x = sin(ph * 0.7 + (i % 3) * PI) * 0.4 * f;
    for (let d of [-1, 1])
      j["wing" + d].rotation.z = d * (0.12 + 0.28 * sin(t * 2.6) + raise * 0.4);
    j.head.rotation.y = 0.151 * sin(t * 1.64);
    j.head.rotation.x = 0.171 + 0.065 * cos(t * 2.13);
    j.neck.rotation.x = 0.12 * sin(t * 1.4) - raise * 0.35 + hit * 0.8 + sleep;
    j.tail.rotation.y = 0.3 * sin(t * 1.8);
  } else if (u.kind === "serpent") {
    for (let i = 0; i < 17; i++) {
      let s = (u.segs ??= Array.from({ length: 17 }, (_, n) =>
          o.getObjectByName("seg" + n),
        ))[i],
        k = i / 16,
        up = Math.max(0, 1 - i / 5);
      s.position.set(
        sin(t * 2.6 - i * 0.55) * (0.25 + k * 0.85),
        0.36 + up * up * (1.75 - sleep * 1.2),
        0.6 - i * 0.48 + up * 0.35,
      );
      s.rotation.x = i < 5 ? -0.9 + i * 0.2 : 0;
    }
    j.head.position.set(
      sin(t * 2.6) * 0.25,
      2.35 - sleep * 1.5 - hit * 0.7,
      1.25 + hit * 1.2 - raise * 0.5,
    );
    j.head.rotation.x = 0.1 + raise * -0.3;
    // 胴体の各関節間をつないで、突進や首振りでも隙間ができないようにする。
    const links = (u.links ??= Array.from({ length: 17 }, (_, i) =>
      o.getObjectByName("link" + i),
    ));
    const up = V(0, 1, 0),
      dir = V();
    links.forEach((link, i) => {
      link.position.copy(u.segs[i].position);
      dir.subVectors(
        i ? u.segs[i - 1].position : j.head.position,
        link.position,
      );
      link.scale.y = Math.max(0.001, dir.length());
      link.quaternion.setFromUnitVectors(up, dir.normalize());
    });
  }
}
function drawFoes(p, t, dt) {
  forgetSpecies();
  drawn = {};
  built = false;
  hideFoes();
  let tags = [],
    limit = low ? 13 : 26,
    shown = enemies
      .filter((e) => distance(e, P) < (low ? 1000 : 1500) && alive(e))
      .sort(
        (a, b) =>
          Number(!!b.boss) - Number(!!a.boss) ||
          distance(P, a) - distance(P, b),
      )
      .slice(0, limit);
  for (let e of shown) {
    let o = borrow(e);
    if (!o) continue;
    let q = point(e),
      dist = q.distanceTo(p);
    o.visible = true;
    o.position.copy(q);
    let size = e.boss
      ? bossSize[Z.id]
      : e.size * (e.kind === 0 ? (o.userData.gob ? 0.86 : 1) : 1);
    o.scale.setScalar(size);
    o.rotation.set(
      0,
      lerpAngle(
        o.userData.eid === e.id ? o.userData.yaw : PI / 2 - e.ang,
        PI / 2 - e.ang,
        1 - Math.exp(-dt * 9),
      ),
      0,
    );
    o.userData.eid = e.id;
    o.userData.yaw = o.rotation.y;
    poseFoe(o, e, t);
    let skin = o.userData.skin,
      sealed = e.boss && !e.awake;
    skin.emissive.setHex(
      e.flash > 0
        ? 0xffd9a0
        : e.staggerUntil > clock
          ? 0x955312
          : e.freeze > 0
            ? 0x3aa8e0
            : e.rage
              ? 0x3a0800
              : 0x000000,
    );
    skin.emissiveIntensity = e.flash > 0 ? 0.3 : 0.6;
    if (e.flash > 0 && !e.boss) o.rotation.z = 0.1;
    shadow(q, e.boss ? 4.2 : 1.44 * size);
    if (e.brk > 0) ring(q, 0.62 * size, "#ff9a9a", 0.7);
    if (e.slow > 0) ring(q, 0.72 * size, "#d6c08a", 0.7);
    if (e.boss) {
      if (sealed) {
        ring(q, 235 / U, "#ffcf7a", 0.5 + 0.3 * sin(t * 3));
        if (dist < 30) tag(q, e.name + "（眠っている）", "#ffdfa0", 4.6, 14);
      }
      continue;
    }
    if (e.mode === "wind" && dist < 18) {
      let xy = project(q, 2.05 * size);
      if (xy) {
        pen.fillStyle = "#ff5a3c";
        pen.font = "900 22px system-ui";
        pen.textAlign = "center";
        pen.fillText("!", xy[0], xy[1] - 20);
      }
    }
    let top = [2.05, 1.62, 2.0, 3.0][e.kind] * size,
      at = project(q, top);
    if (
      dist < 17 &&
      at &&
      !tags.some(
        (u) => Math.abs(at[0] - u[0]) < 92 && Math.abs(at[1] - u[1]) < 26,
      )
    ) {
      tags.push(at);
      tag(
        q,
        (e.role === "chief"
          ? "♛ "
          : e.role === "alpha"
            ? "◆ "
            : e.role === "giant"
              ? "✦ "
              : "") +
          "Lv." +
          e.lv +
          " " +
          e.name,
        e.freeze > 0 ? "#86f9ff" : e.lv > P.lv + 8 ? "#ff9a8a" : "#fff4e1",
        top,
        dist < 9 ? 13 : 11,
        Math.max(0, infoHP(e) - e.pending) / e.max,
        e.weak,
      );
    }
  }
}
function lerpAngle(a, b, k) {
  if (a === undefined) return b;
  return a + Math.atan2(sin(b - a), cos(b - a)) * k;
}
// 装備と体の向き、ジャンプ、着地を同じ時間軸で再生する。
function drawPeers(p, t, dt) {
  let seen = new Set(),
    n = 0;
  for (let [key, a] of Object.entries(peers)) {
    if (
      a.d !== P.d ||
      Math.abs(now() - a.at) > 15000 ||
      distance(a, P) > 1600 ||
      n++ >= 7
    )
      continue;
    let g = friends.get(key);
    if (!g) {
      let spare = [...friends.entries()].find(([k]) => !peers[k]);
      if (spare) friends.delete(spare[0]);
      g = {
        o: spare?.[1].o || humanoid("hero", a.job),
        x: a.x,
        y: a.y,
        ang: a.angle || 0,
      };
      g.o.userData.walk = null;
      friends.set(key, g);
    }
    seen.add(key);
    let m = Party.sample(g, a);
    g.x = m.x;
    g.y = m.y;
    let o = g.o,
      q = point(g),
      c = palette[a.job] ?? palette[0],
      j = jobs[a.jid];
    o.visible = true;
    o.userData.fabric.color.setHex(c);
    o.userData.cloak.children[0].material.color.setHex(c);
    vestments(o, j);
    arm(o, m.wt, m.el);
    Stride.pose(o, q, t, dt, m);
    shadow(q, 1.31);
    tag(
      q,
      "Lv." + a.lv + " " + a.name + (j ? "【" + j.name + "】" : ""),
      j ? ranks[j.rank].color : "#88ffed",
    );
  }
  for (let [key, g] of friends) if (!seen.has(key)) g.o.visible = false;
}

// ---- 攻撃予告 ----
const warnMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -4,
  polygonOffsetUnits: -4,
  uniforms: {
    p: { value: 0 },
    fade: { value: 1 },
    mode: { value: 0 },
    col: { value: new T.Color() },
  },
  vertexShader: `attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v;uniform float p,fade,mode;uniform vec3 col;void main(){
 float a;vec3 c=col;
 if(mode>.5){if(v.x<1.){a=.28;c=vec3(.3,1.,.65);if(v.x>.93)a=.95;}else a=.2+.34*p;}
 else{float e=max(max(smoothstep(.93,.97,v.x),1.-smoothstep(.0,.03,v.x)*1.),smoothstep(.93,.98,v.y));
 a=mix(v.x<p?.46:.17,.95,e);}
 gl_FragColor=vec4(c,a*fade);
 #include <colorspace_fragment>
}`,
});
const warnings = new Map();
function warnShape(h) {
  let pts = [],
    ks = [],
    idx = [],
    cols = 1,
    rows = 1;
  const y = (x, z) => (P.d >= 0 ? 0.06 : walkHeight(x, z) + 0.13),
    cx = P.d >= 0 ? h.x / U : wx(h.x),
    cz = P.d >= 0 ? h.y / U : wz(h.y);
  const add = (x, z, a, b) => {
    pts.push(x, y(x, z), z);
    ks.push(a, b);
  };
  if (h.shape === "line") {
    let back = (h.back || 0) / U,
      len = h.len / U,
      w = h.w / 2 / U,
      u = cos(h.ang),
      v = sin(h.ang);
    rows = Math.max(3, Math.ceil(len / 1.3));
    cols = 4;
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        let a = -back + ((len + back) * i) / rows,
          b = ((j / cols) * 2 - 1) * w;
        add(
          cx + u * a - v * b,
          cz + v * a + u * b,
          clamp(i / rows, 0.03, 1),
          Math.abs((j / cols) * 2 - 1),
        );
      }
  } else if (h.shape === "safe") {
    rows = cols = 56;
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        let x = 100 + (700 * j) / cols,
          z = 90 + (700 * i) / rows;
        pts.push(x / U, 0.06, z / U);
        ks.push(
          Math.min(...h.spots.map((s) => Math.hypot(s.x - x, s.y - z))) / h.r,
          0,
        );
      }
  } else {
    let full = h.shape !== "cone",
      half = full ? PI : h.half,
      r0 = (h.r1 || 0) / U,
      r1 = h.r / U;
    rows = clamp(Math.ceil((r1 - r0) / 0.8), 2, 12);
    cols = full ? 44 : Math.max(6, Math.ceil(half * 16));
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        let a = (h.ang || 0) - half + (2 * half * j) / cols,
          k = i / rows,
          r = lerp(r0, r1, k);
        add(
          cx + cos(a) * r,
          cz + sin(a) * r,
          h.r1 ? k : Math.max(0.04, k),
          full ? 0 : Math.abs((j / cols) * 2 - 1),
        );
      }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      let a = i * (cols + 1) + j,
        b = a + cols + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("k", new T.Float32BufferAttribute(ks, 2));
  g.setIndex(idx);
  let m = new T.Mesh(g, warnMat.clone());
  m.material.uniforms.col.value.set(h.col);
  m.material.uniforms.mode.value = h.shape === "safe" ? 1 : 0;
  m.renderOrder = 2;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
function drawHazards() {
  let live = new Set(hazards);
  for (let [h, m] of warnings)
    if (!live.has(h)) {
      scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      warnings.delete(h);
    }
  for (let h of hazards) {
    if (!warnings.has(h)) {
      if (distance(h, P) > 1300) continue;
      warnings.set(h, warnShape(h));
    }
    let u = warnings.get(h).material.uniforms;
    u.p.value = clamp((clock - h.t0) / (h.t1 - h.t0), 0, 1);
    u.fade.value = !h.done
      ? 1
      : h.life
        ? 0.75 * clamp((h.t1 + h.life - clock) / 500, 0, 1)
        : clamp(1 - (clock - h.t1) / 160, 0, 1);
  }
}
const orbs = [];
function drawShots() {
  shots.forEach((s, i) => {
    if (!orbs[i]) {
      let halo = new T.Sprite(
          new T.SpriteMaterial({
            map: glowMap,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        ),
        core = new T.Sprite(
          new T.SpriteMaterial({ map: glowMap, depthWrite: false }),
        );
      scene.add(halo, core);
      orbs[i] = [halo, core];
    }
    let [halo, core] = orbs[i],
      q = point(s);
    halo.visible = core.visible = true;
    q.y += 0.95;
    halo.position.copy(q);
    core.position.copy(q);
    halo.material.color.set(s.col);
    halo.scale.setScalar((s.r / U) * 3.1);
    core.scale.setScalar((s.r / U) * 1.5);
    ring(point(s), s.r / U, s.col, 0.6);
  });
  for (let i = shots.length; i < orbs.length; i++)
    orbs[i][0].visible = orbs[i][1].visible = false;
}
// ---- 光の粒 ----
const SPARKS = 700;
let sparks,
  sparkAt = 0;
const sparkV = new Float32Array(SPARKS * 4),
  sparkC = new Float32Array(SPARKS * 3);
function makeSparks() {
  let g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(SPARKS * 3), 3),
  );
  g.setAttribute(
    "color",
    new T.BufferAttribute(new Float32Array(SPARKS * 3), 3),
  );
  sparks = new T.Points(
    g,
    new T.PointsMaterial({
      size: 0.26,
      map: glowMap,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
}
const sparkColor = new T.Color();
function burst(a, col, n, speed) {
  if (!sparks || !P || distance(a, P) > 1200) return;
  let p = point(a),
    pos = sparks.geometry.attributes.position.array;
  sparkColor.set(col);
  if (low) n = Math.ceil(n * 0.55);
  if (opt.softFx) n = Math.ceil(n * 0.45);
  for (let i = 0; i < n; i++) {
    let k = (sparkAt = (sparkAt + 1) % SPARKS),
      t = Math.random() * TAU,
      v = speed * (0.4 + Math.random());
    pos[k * 3] = p.x;
    pos[k * 3 + 1] = p.y + (a.boss ? 1.9 : 0.9) + (Math.random() - 0.5) * 0.5;
    pos[k * 3 + 2] = p.z;
    sparkV[k * 4] = cos(t) * v;
    sparkV[k * 4 + 1] = Math.random() * speed * 1.4 + 0.5;
    sparkV[k * 4 + 2] = sin(t) * v;
    sparkV[k * 4 + 3] = 0.45 + Math.random() * 0.5;
    sparkColor.toArray(sparkC, k * 3);
  }
}
function drawSparks(dt) {
  if (!sparks) makeSparks();
  let pos = sparks.geometry.attributes.position,
    col = sparks.geometry.attributes.color,
    any = false;
  for (let k = 0; k < SPARKS; k++) {
    let l = sparkV[k * 4 + 3];
    if (l <= 0) continue;
    any = true;
    l = sparkV[k * 4 + 3] = l - dt;
    sparkV[k * 4 + 1] -= 5.5 * dt;
    for (let i = 0; i < 3; i++) {
      pos.array[k * 3 + i] += sparkV[k * 4 + i] * dt;
      col.array[k * 3 + i] =
        l > 0 ? sparkC[k * 3 + i] * Math.min(1, l * 2.6) : 0;
    }
  }
  sparks.visible = any;
  if (any) pos.needsUpdate = col.needsUpdate = true;
}
