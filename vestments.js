"use strict";
// 同じ冒険者の体格に、職系統、転職段階、属性に応じた装束を重ねる。
function vestments(o, j) {
  let data = o.userData,
    id = j?.id ?? -1;
  if (data.costume === id) return;
  data.costume = id;
  function clear() {
    for (let g of data.overlays || []) {
      g.removeFromParent();
      g.traverse((c) => {
        if (c.isMesh) c.geometry.dispose();
      });
    }
    data.overlays = [];
  }
  clear();
  let { tuft, sweep, peb, drop, halo, finish } = Sculpt;
  let type = j?.type ?? 0,
    level = j ? j.tier + 1 : 0,
    tone = j ? elementColors[j.el] : "#70cddb";
  let trim = level > 2 ? gold : steel,
    cloth = data.fabric,
    accent = finish(tone, 7);
  const model = (parent) => {
    let g = group(parent);
    data.overlays.push(g);
    return g;
  };
  let hood = model(data.head),
    body = model(data.rig);
  let mage = [1, 4, 7, 8].includes(type),
    light = [2, 3, 9].includes(type);
  let h = level ? level * 0.017 : 0;
  for (let d of [-1, 1]) {
    let arm = model(data.limbs[d > 0 ? 1 : 0].arm);
    for (let i = 0; i < (mage ? 4 : light ? 3 : 5); i++) {
      let x = d * (0.091 + i * 0.009),
        z = 0.107 - i * 0.049;
      tuft(
        arm,
        i % 2 ? trim : cloth,
        [d * 0.024, 0.047, z],
        [d * (0.182 + h * 1.7), 0.104 + h * 1.5 - i * 0.018, z - 0.071],
        0.048,
        0.028,
        0.46,
      );
    }
    halo(arm, trim, d * 0.129, -0.011, 0, 0.059, 0.008, 16).rotation.y = PI / 2;
    drop(arm, accent, d * 0.142, -0.013, 0, 0.024, 0.046, 0.031);
    for (let n = 0; n < level; n++) {
      let y = 0.014 - 0.019 * n;
      sweep(
        arm,
        trim,
        [
          [d * 0.089, y, -0.113, 0.004],
          [d * 0.135, y, -0.054, 0.004],
          [d * 0.149, y - 0.021, 0, 0.003],
        ],
        5,
      );
    }
    for (let i = 0; i < 6; i++) {
      let a = 0.34 + 0.206 * i;
      let x = d * (0.125 * sin(a)),
        z = -0.157 * cos(a) - 0.042;
      drop(hood, trim, x, 0.143 - 0.011 * i, z, 0.008, 0.013, 0.008);
    }
    if (level) {
      for (let n = 0; n < (mage ? 4 : 2); n++)
        tuft(
          hood,
          n % 2 ? trim : cloth,
          [d * 0.131, 0.091, 0.019],
          [d * (0.164 + h), 0.14 + 0.029 * n + h, -0.157 + n * 0.017],
          0.025,
          0.026,
          0.54,
        );
      drop(hood, accent, d * 0.156, 0.094, 0.006, 0.019, 0.032, 0.028);
    }
    for (let n = 0; n < 8; n++) {
      let a = n * 0.17;
      peb(
        body,
        trim,
        d * 0.19 * sin(a),
        0.479 - 0.031 * cos(a),
        0.212 * cos(a),
        0.008,
        0.008,
        0.008,
      );
    }
  }
  if (mage) {
    for (let i = 0; i < 2; i++)
      sweep(
        hood,
        trim,
        Array.from({ length: 15 }, (_, n) => {
          let a = (n - 7) * 0.143;
          return [
            0.158 * sin(a),
            0.112 + 0.028 * Math.abs(sin(a)) + 0.024 * i,
            0.201 * cos(a),
            0.005,
          ];
        }),
      );
    drop(hood, accent, 0, 0.12, 0.206, 0.015, 0.034, 0.011);
    for (let d of [-1, 1]) {
      let x = d * 0.188;
      sweep(body, cloth, [
        [x, 0.052, 0.061, 0.042],
        [x + 0.04 * d, -0.18, 0.103, 0.066],
        [x + 0.073 * d, -0.37 - 0.06 * level, 0.117, 0.028],
        [x + 0.083 * d, -0.47 - 0.06 * level, 0.128, 0.002],
      ]);
      drop(
        body,
        trim,
        x + 0.069 * d,
        -0.349 - 0.06 * level,
        0.151,
        0.021,
        0.042,
        0.011,
      );
    }
  }
  if (type === 3) {
    const quiver = group(body, 0.217, 0.068, -0.274);
    quiver.rotation.z = -0.36;
    rod(quiver, leather, [0, -0.32, 0], [0, 0.357, 0], 0.066, 0.088, 14);
    rod(quiver, gold, [0, 0.317, 0], [0, 0.366, 0], 0.097, 0.097, 14);
    for (let i = 0; i < 7; i++) {
      const x = 0.054 * cos(i * 2.4),
        z = 0.054 * sin(i * 2.4),
        y = 0.65 + 0.067 * sin(i);
      rod(quiver, wood, [x, 0.3, z], [x * 1.63, y, z * 1.63], 0.006);
      tuft(
        quiver,
        trim,
        [x * 1.47, y - 0.116, z * 1.47],
        [x * 1.63, y, z * 1.63],
        0.018,
        0,
        0.54,
      );
    }
    batch(quiver);
  }
  if (j?.hero) {
    for (let k = 0; k < 7; k++) {
      let a = (k - 3) * 0.252;
      drop(
        hood,
        k % 2 ? accent : gold,
        0.146 * sin(a),
        0.166,
        0.177 * cos(a),
        0.025,
        0.063 - 0.008 * Math.abs(k - 3),
        0.015,
      );
    }
  }
  for (let g of data.overlays) batch(g);
  data.hiddenParts = data.hiddenParts.filter((p) => p.parent);
  data.hiddenParts.push(body);
}
