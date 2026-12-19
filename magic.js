"use strict";
// 使い回す描画スロット。戦闘判定は game.js に集約し、演出の数を減らしても結果は同じ。
const Magic = (() => {
  const fxPool = [],
    tmp = new T.Object3D();
  let slot = 0,
    flash,
    disk,
    ray,
    cut,
    prism,
    frost,
    glow;
  function canvas(n, paint) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = n;
    paint(cv.getContext("2d"), n);
    let texture = new T.CanvasTexture(cv);
    texture.anisotropy = 2;
    return texture;
  }
  function init() {
    flash = new T.PointLight(0xffffff, 0, 10);
    scene.add(flash);
    let sigil = canvas(512, (c) => {
      c.translate(256, 256);
      c.strokeStyle = c.fillStyle = "#fff";
      for (let r of [64, 84, 173, 182, 222, 236, 247]) {
        c.lineWidth = r === 236 ? 5 : 2;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 48; i++) {
        c.rotate(PI / 24);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-8, -192);
        c.lineTo(0, -214);
        c.lineTo(8, -192);
        if (i % 2) c.lineTo(-7, -204);
        c.stroke();
        if (i % 6 === 0) {
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(0, -177);
          c.lineTo(46, -98);
          c.lineTo(0, -30);
          c.lineTo(-46, -98);
          c.closePath();
          c.stroke();
          c.fillRect(-3, -161, 6, 52);
        }
      }
    });
    let streak = canvas(128, (c, n) => {
      let g = c.createLinearGradient(0, 0, 0, n);
      for (let [k, col] of [
        [0, "#ffffff00"],
        [0.65, "#ffffff29"],
        [0.94, "#ffffffac"],
        [1, "#ffffff00"],
      ])
        g.addColorStop(k, col);
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
    });
    let slash = canvas(256, (c, n) => {
      let g = c.createLinearGradient(0, 0, 0, n);
      g.addColorStop(0, "#fff0");
      g.addColorStop(0.66, "#ffffff40");
      g.addColorStop(0.88, "#fff");
      g.addColorStop(1, "#fff0");
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
    });
    disk = [new T.PlaneGeometry(2, 2).rotateX(-PI / 2), sigil];
    ray = [
      new T.CylinderGeometry(0.78, 1, 1, 36, 1, true).translate(0, 0.5, 0),
      streak,
    ];
    let blade = new T.PlaneGeometry(1, 1, 48, 1),
      p = blade.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let v = (i % 49) / 48,
        a = (v - 0.5) * 3.18,
        r = 0.91 + (i < 49 ? -0.36 : 0.1) * sin(PI * v);
      p.setXYZ(i, cos(a) * r, 0.18 * sin(a), sin(a) * r);
    }
    cut = [blade, slash];
    prism = new T.OctahedronGeometry(1);
    frost = new T.ConeGeometry(1, 2, 5).translate(0, 1, 0);
    glow = glowMap;
  }
  const material = (map = null) =>
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      forceSinglePass: true,
    });
  function make() {
    let root = group(scene);
    const sprite = ([g, map]) => {
      let q = new T.Mesh(g, material(map));
      root.add(q);
      return q;
    };
    let shards = new T.InstancedMesh(prism, material(), 36);
    shards.frustumCulled = false;
    root.add(shards);
    let spark = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    root.add(spark);
    return {
      root,
      shards,
      spark,
      seal: sprite(disk),
      inner9:sprite(disk),
      column: sprite(ray),
      arcs: [sprite(cut), sprite(cut), sprite(cut)],
    };
  }
  function spawn(where, r, col, style, el = 0, angle = 0, combo = 0, halfSpan=1.48) {
    if (!flash) init();
    let i = slot++ % (low ? 5 : 9),
      q = (fxPool[i] ??= make());
    let ult = style === "ult",
      melee = style === "slash";
    Object.assign(q, {
      style,
      r: Math.max(0.55, r),
      el,
      angle,
      combo,
      start: clock,
      halfSpan,
      len: melee
        ? 295
        : ult
          ? 1250
          : style === "heal"
            ? 1090
            : style === "echo"
              ? 415
              : 825,
      ult,
      melee,
    });
    q.root.visible = true;
    q.root.position.copy(point(where));
    q.root.position.y += 0.087;
    q.shards.geometry = el === 3 || el === 6 ? frost : prism;
    for (let m of q.root.children) m.material.color.set(col);
    q.arcs[1].material.color.lerp(new T.Color(0xffffff), 0.53);
  }
  function tick() {
    if (!flash) return;
    flash.intensity = 0;
    for (let q of fxPool) {
      if (!q || !q.root.visible) continue;
      let {
        root,
        shards,
        spark,
        seal,
        column,
        arcs,
        style,
        ult,
        melee,
        r,
        el,
        angle,
        combo,
      } = q;
      let k = (clock - q.start) / q.len;
      if (k >= 1 || k < 0 || !P) {
        root.visible = false;
        continue;
      }
      let strength = opt.softFx ? 0.44 : 1;
      let heal = style === "heal",
        echo = style === "echo",
        wind = el === 5 || el === 2,
        ice = el === 3 || el === 6,
        bolt = el === 4,
        voided = el === 8;
      let phase = ult ? clamp((k - 0.26) / 0.74, 0, 1) : k;
      let flashK = ult ? Math.pow(1 - phase, 3) * smooth(0.17, 0.3, k) : 1 - k;
      let fade = 1 - smooth(0.33, 1, k),
        a = 1 - (1 - phase) ** 3;
      let spread = r * (ult ? 0.84 + 0.16 * a : 0.47 + 0.53 * a);
      let l = melee ? 5*flashK : (ult ? 21 : 10) * flashK;
      if (!low && !opt.softFx && l > flash.intensity) {
        flash.color.copy(seal.material.color);
        flash.position.copy(root.position);
        flash.position.y += 1.1;
        flash.intensity = l;
      }
      seal.visible = !melee;
      seal.scale.setScalar(spread);
      seal.rotation.y = k * (voided ? -1.35 : 1.35);
      seal.material.opacity = strength * fade * (ult ? 0.56 : 0.49);
      let inner=q.inner9;
      inner.visible=!melee&&!echo&&!opt.softFx&&!low;
      if(inner.visible){
        inner.position.y=.085+.06*sin(phase*PI);
        inner.rotation.y=-seal.rotation.y*1.62+PI*.25;
        inner.scale.setScalar(spread*(.58+.12*sin(phase*PI)));
        inner.material.color.copy(seal.material.color).lerp(new T.Color(0xffedd4),.46);
        inner.material.opacity=fade*(ult?.47:.29)
      }
      column.visible = !melee && !echo;
      let width = spread * (ult ? 0.68 : heal ? 0.88 : wind ? 0.92 : 0.43);
      column.scale.set(
        width,
        (ult ? 11 : heal ? 2.9 : wind ? 1.7 : 4.5) * (0.12 + 0.88 * flashK),
        width,
      );
      column.material.opacity = strength * fade * (ult ? 0.29 : 0.21);
      spark.position.y = melee ? 0.96 : heal ? 1.1 : 0.43;
      spark.scale.setScalar(melee ? 0.73 : ult ? 6 : 2.75);
      spark.material.opacity = strength * flashK * (melee ? 0.18 : 0.48);
      for (let j = 0; j < 3; j++) {
        let o = arcs[j],
          dir = combo === 1 ? -1 : 1;
        o.visible = melee
          ? j < (opt.softFx?1:2+Number(combo===2))
          : !echo && j < (ult || wind ? 3 : 2);
        if (!o.visible) continue;
        // 始点と終点を武器の振り幅に合わせる。共有ジオメトリを変更しない。
        if(melee){
          let segments=clamp(Math.round(48*q.halfSpan/1.59),3,48);
          if(!o.userData.sliced)o.userData.sliced=cut[0].clone();
          o.geometry=o.userData.sliced;
          o.geometry.setDrawRange(Math.floor((48-segments)/2)*6,segments*6);
        }else o.geometry=cut[0];
        o.position.y = melee
          ? 0.91+j*.042
          : 0.26 + j * 0.41 + phase * (heal ? 1.25 : 0.6);
        o.scale.setScalar(
          melee ? (0.7 + 0.31 * a-j*.085) * r : spread * (1 - j * 0.135),
        );
        o.rotation.set(
          melee ? dir * 0.28 - j * 0.14 : 0.08 * cos(3 * j),
          melee
            ? -angle + dir * (0.24 - .52 * k) + j * 0.12
            : j * 2.09 + phase * (voided ? -7 : 7),
          melee ? 0.085 : 0.061 * sin(j),
          "YXZ",
        );
        o.material.opacity =
          strength * fade * (melee ? (j===0?.96:.5) : wind ? 0.53 : 0.35);
      }
      shards.visible = !melee && !echo;
      if (shards.visible) {
        let n = opt.softFx ? 7 : low ? 12 : ult ? 30 : 18;
        shards.count = n;
        shards.material.opacity = strength * fade * (ice ? 0.67 : 0.44);
        for (let j = 0; j < n; j++) {
          const f = (j * 0.618) % 1,
            u = ((j * 7) % 13) / 13,
            beam = el === 7 || bolt;
          let az = TAU * f + (wind ? phase * 4 : 0),
            dist =
              r *
              (0.26 + 0.69 * u) *
              (voided ? 1 - phase : ice || beam ? 0.88 : a);
          let w = ice ? 0.11 + u * 0.22 : bolt ? 0.048 : wind ? 0.038 : 0.066;
          let h = ice
            ? (0.56 + u) * sin(PI * phase)
            : beam
              ? bolt
                ? 1.92
                : 0.99
              : el === 1
                ? 0.47
                : 0.21;
          let height = ice
            ? -0.09
            : heal
              ? phase * (1.8 + u)
              : bolt
                ? 1.8 + 1.4 * cos(j)
                : el === 1
                  ? phase * (2 + u * 3)
                  : 0.78 + sin(PI * phase) * (u + 1) * 1.22 - phase * 0.67;
          tmp.position.set(cos(az) * dist, height, sin(az) * dist);
          tmp.rotation.set(
            0,
            -az,
            ice
              ? -0.36
              : bolt
                ? 0.21 * cos(j)
                : heal || beam
                  ? 0
                  : phase * 4 + j,
            "YXZ",
          );
          tmp.scale.set(w, Math.max(0.02, h) * (ult ? 1.68 : 1), w);
          tmp.updateMatrix();
          shards.setMatrixAt(j, tmp.matrix);
        }
        shards.instanceMatrix.needsUpdate = true;
      }
    }
  }
  function clear() {
    for (let q of fxPool) if (q) q.root.visible = false;
    if (flash) flash.intensity = 0;
  }
  const sigil = () => (flash || init(), disk[1]);
  const streak = () => (flash || init(), ray[1]);
  return { init, spawn, tick, clear, sigil, streak };
})();

function skillArt(s) {
  const marks = [
    "M5 23L19 5M11 25L25 7M4 15L12 5",
    "M15 25C-6 12 10 1 15 10C21 1 36 12 15 25ZM6 16H11L14 12L17 20L19 16H24",
    "M15 2V28M4 9L26 21M4 21L26 9M11 6L15 10L19 6M11 24L15 20L19 24",
    "M4 18C0 4 24 2 24 12C24 21 10 21 12 14Q13 11 17 13M27 14Q23 30 6 22",
    "M4 17L13 8L9 15H19L14 23L27 11M3 22L7 18",
    "M11 4H19V11H26V19H19V26H11V19H4V11H11ZM15 1V3",
    "M15 3L26 8L24 19L15 27L6 19L4 8ZM15 8V21M10 13H20",
    "M15 2L19 11L28 15L19 19L15 28L11 19L2 15L11 11ZM7 4L9 7M23 4L21 7",
    "M16 2Q16 9 21 11L23 7C36 30 1 33 6 14L9 17Z",
    "M5 5L13 8L10 14L17 16L12 25L24 13L17 10L22 5",
    "M3 21L17 7L14 15L27 8L15 24L17 17Z",
    "M5 19L17 5M16 13L26 3M10 23L23 10M4 25Q17 29 27 20",
    "M22 3L13 15M27 8L17 17M15 4L9 12M11 14A6 6 0 1 0 17 21A6 6 0 0 0 11 14",
    "M15 2V28M4 9L26 21M4 21L26 9M4 15A11 11 0 1 0 26 15A11 11 0 1 0 4 15",
    "M17 2L8 14H14L10 22L22 11H16L21 2M6 26L11 22M19 27L24 19",
    "M15 15Q15 10 20 11Q26 14 22 21Q15 28 8 21Q2 12 9 6Q18 1 26 7",
    "M2 15H28M6 10H24M6 20H24M22 6L28 15L22 24",
    "M15 4V26M4 15H26M15 4A11 11 0 1 0 15 26A11 11 0 1 0 15 4M10 10L20 20",
    "M15 3V17M9 9L15 3L21 9M6 15L15 8L24 15M4 25H26M8 21H22",
    "M15 4A11 11 0 1 1 5 11M5 4V11H12M15 9V16L20 19",
  ];
  return (
    '<svg viewBox="0 0 30 30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    marks[s.type === "ult" ? 7 : s.kind ?? 6] +
    '"/></svg>'
  );
}
