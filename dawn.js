"use strict";
// 星空、遠景、衣装、聖堂。静かな時刻に固定しても、空と布は動き続ける。
const Dawn = (() => {
  const tones = [
    0x84e5ff, 0xf195a0, 0xffdf84, 0x76ffbc, 0x61e7ff, 0xffbd50, 0x92ffe2,
    0xff6837, 0xc195ff, 0xf38aff, 0xff5444, 0xc39aff,
  ];
  const night = { value: 0 },
    amber = { value: 0 },
    time = { value: 0 };
  let crest, enamel, lamp, rose, star, trail, skyDial, theatre, moat, beacon;
  const skyCode = `
 vec3 d=normalize(skyp);
 float h=max(d.y,0.);
 float haze=exp(-h*4.);
 vec3 sd=normalize(vec3(.88,.174,-.44));
 float disk=max(0.,dot(sd,d));
 vec3 dusk=mix(vec3(.145,.085,.24),vec3(1.,.31,.088),haze)*(.3+diffuseColor.rgb*.92);
 dusk+=vec3(1.,.63,.2)*(pow(disk,45.)*.57+smoothstep(.9995,.9997,disk)*2.);
 diffuseColor.rgb=mix(diffuseColor.rgb,dusk,warm);
 if(nox>0.001){
  vec3 q=vec3(.005,.010,.043)+vec3(.031,.087,.18)*haze;
  vec2 a=d.xz/(1.+h)*263.;
  vec2 m=floor(a);
  float hash=fract(sin(dot(m,vec2(17.1283,45.231)))*18372.324);
  float glint=smoothstep(.944,1.,hash)*(1.-smoothstep(.015,.24,length(fract(a)-.5)));
  float u=d.x*4.+d.z*2.;
  float tail=h-.21-.074*sin(u+tick*.1)-.062*cos(u*2.+tick*.08);
  float veil=exp(-abs(tail)*7.)*smoothstep(-.055,.05,tail)*(.46+.28*sin(u*30.+tick*.25)+.17*cos(u*69.));
  q+=mix(vec3(.035,.52,.40),vec3(.27,.075,.48),smoothstep(.02,.32,tail))*veil;
  q+=glint*(.8+.29*sin(tick*2.+m.x))*smoothstep(.02,.19,h);
  q+=vec3(.59,.79,1.)*(pow(disk,95.)*.24+smoothstep(.9989,.9991,disk));
  diffuseColor.rgb=mix(diffuseColor.rgb,q,nox);
 }`;
  function atmosphere() {
    sky.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { nox: night, warm: amber, tick: time });
      s.vertexShader =
        "varying vec3 skyp;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nskyp=mat3(modelMatrix)*position;",
        );
      s.fragmentShader =
        "varying vec3 skyp; uniform float nox,warm,tick;\n" +
        s.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n" + skyCode,
        );
    };
    Object.assign(sea.material.uniforms, { nox: night, warm: amber });
    const r = seed(822);
    let points = [];
    for (let i = 0; i < 180; i++)
      points.push(r() * 30 - 15, r() * 5 - 1, r() * 30 - 15);
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    trail = new T.Points(
      g,
      new T.PointsMaterial({
        size: 0.116,
        color: 0xffe48c,
        map: glowMap,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    field.add(trail);
  }
  // 遠くからでも方向を示す、湖畔の星見の塔と八つの浮遊環。
  function monuments() {
    for (let i = 0; i < 9; i++) {
      let h = hubs[i],
        center = i === 4;
      let x = center ? 48 : h.x - 28,
        z = center ? -62 : h.z - 27,
        y = ground(x, z);
      let root = group(field, x, y, z);
      let gem = mat(tones[i], null, {
        emissive: tones[i],
        emissiveIntensity: 1.06,
      });
      const tower = (dx, dz, height, r) => {
        const base = ground(x + dx, z + dz) - y;
        const pillar = (m, a, b, u, v) =>
          rod(
            root,
            m,
            [dx, base + a, dz],
            [dx, base + b, dz],
            u * r,
            v * r,
            10,
          );
        pillar(stone, -4, height, 1.22, 0.81);
        for (let v of [0.25, 0.75, 0.96])
          pillar(metal, height * v - 0.18, height * v + 0.2, 1.08, 1.08);
        pillar(gold, height - 0.12, height + 0.22, 1.09, 1.09);
        pillar(roof2, height + 0.22, height + r * 3.5, 1.29, 0.04);
        pillar(gold, height + r * 3.46, height + r * 4.1, 0.075, 0.034);
        for (let j = 0; j < 10; j++) {
          let a = (TAU * j) / 10;
          let q = box(
            root,
            j % 3 ? gem : windows,
            dx + r * 0.851 * sin(a),
            base + height * 0.85,
            dz + r * 0.851 * cos(a),
            r * 0.19,
            height * 0.118,
            0.14,
          );
          q.rotation.y = a;
        }
        addCollider(x + dx, z + dz, r * 1.13);
      };
      if (center) {
        tower(0, 0, 18, 2.46);
        tower(-5.6, 1, 10, 1.54);
        tower(4.6, 2, 13, 1.78);
        tower(1, 5, 8, 1.37);
      } else
        for (let d of [-1, 1]) {
          rod(root, stone, [d * 3, -6, 0], [d * 3, 6, 0], 1.15, 0.51, 6);
          rod(root, gold, [d * 3, 5.7, 0], [d * 3, 6.2, 0], 0.66, 0.66, 6);
          rod(root, gem, [d * 3, 6.2, 0], [d * 3, 9, 0], 0.45, 0.01, 6);
          addCollider(x + d * 3, z, 0.94);
        }
      let level = center ? 33 : 8;
      const dial = group(root, 0, level, 0);
      for (let j = 0; j < 3; j++) {
        let ring = mesh(
          dial,
          new T.TorusGeometry(
            (center ? 4.7 : 2.58) - 0.32 * j,
            j === 1 ? 0.05 : 0.109,
            6,
            48,
          ),
          j === 1 ? gem : gold,
        );
        ring.rotation.set(j * 0.75, j * 0.9, 0.4);
      }
      part(dial, new T.OctahedronGeometry(), gem, 0, 0, 0, 0.62, 1.52, 0.62);
      if (center) skyDial = dial;
      batch(root);
      batch(dial);
      addLod(root, center ? 285 : 190, center ? 36 : 12);
    }
  }
  // 星座の金糸。UV上で刺繍し、裾の動きに追従させる。
  function silk() {
    if (crest) return crest;
    let a = document.createElement("canvas");
    a.width = a.height = 512;
    let c = a.getContext("2d");
    c.fillStyle = "black";
    c.fillRect(0, 0, 512, 512);
    c.lineJoin = "round";
    c.strokeStyle = "#ffbb64";
    c.lineWidth = 4;
    c.strokeRect(21, 8, 470, 489);
    c.strokeRect(29, 16, 454, 471);
    c.translate(256, 289);
    for (let d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(19 + i * 3, 22 + i * 11);
        c.quadraticCurveTo(110, 4 + i * 18, 180 - i * 21, -89 + i * 42);
        c.quadraticCurveTo(158 - i * 19, -22 + i * 32, 19 + i * 3, 22 + i * 11);
        c.stroke();
      }
      for (let i = 0; i < 7; i++) {
        c.save();
        c.translate(16 + 30 * i, 179);
        c.rotate(0.785);
        c.strokeRect(-7, -7, 14, 14);
        c.restore();
      }
      c.restore();
    }
    c.fillStyle = "#ffe79b";
    c.beginPath();
    for (let j = 0; j < 16; j++) {
      let r = j % 2 ? 11 : j % 4 ? 32 : 63;
      c.lineTo(r * 0.68 * cos((j * PI) / 8), r * 1.33 * sin((j * PI) / 8));
    }
    c.fill();
    crest = new T.CanvasTexture(a);
    crest.colorSpace = T.SRGBColorSpace;
    return crest;
  }
  function dress(rig, head, cape) {
    cape.emissive.setHex(0xffefba);
    cape.emissiveMap = silk();
    cape.emissiveIntensity = 1.32;
    // フードの縁を金糸でかがり、背面に留め具を置く
    for (let j = -7; j < 7; j++) {
      let seam = (n) => [
        0.165 * sin(n * 0.177),
        0.029 + 0.146 * cos(n * 0.177),
        -0.093 - 0.11 * cos(n * 0.177),
      ];
      rod(head, gold, seam(j), seam(j + 1), 0.004, 0.004, 5);
    }
    part(head, gems, gold, 0, 0.125, -0.211, 0.019, 0.032, 0.011);
    for (let d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        let q = part(
          rig,
          gems,
          i === 0 ? gold : metal,
          d * (0.226 + i * 0.032),
          0.488 - i * 0.027,
          -0.077,
          0.086,
          0.046,
          0.134,
        );
        q.rotation.z = d * 0.26;
      }
      for (let j = 0; j < 6; j++) {
        let t = j * 0.34;
        rod(
          head,
          gold,
          [0.145 * d, 0.02 + 0.115 * sin(t), -0.032 - 0.13 * cos(t)],
          [
            0.145 * d,
            0.02 + 0.115 * sin(t + 0.34),
            -0.032 - 0.13 * cos(t + 0.34),
          ],
          0.005,
        );
      }
      part(rig, gems, lightGlass, 0.28 * d, 0.463, -0.183, 0.022, 0.039, 0.025);
    }
  }
  function drape(cloak, t, move) {
    const g = cloak.children[0].geometry,
      p = g.attributes.position;
    let rest = (g.userData.rest ??= p.array.slice());
    for (let i = 0; i < p.count; i++) {
      let v = 1 - g.attributes.uv.getY(i),
        x = rest[i * 3],
        w = v * v;
      p.setXYZ(
        i,
        x + 0.041 * w * sin(t * 3 + v * 6),
        rest[i * 3 + 1] + w * 0.023 * cos(t * 4 + x * 12),
        rest[i * 3 + 2] +
          w *
            (0.039 + 0.073 * move) *
            sin(13 * x - 6 * v + t * (4 + 3 * move)) -
          0.038 * w,
      );
    }
    p.needsUpdate = true;
    if (!low && !P) g.computeVertexNormals();
  }
  function adorn(o, e, z) {
    const head = o.getObjectByName("head"),
      rig = o.getObjectByName("rig");
    let jewel = mat(tones[e.boss ? e.zone : z], null, {
      emissive: tones[e.boss ? e.zone : z],
      emissiveIntensity: 1.15,
    });
    const elite = e.boss || e.role === "chief";
    if (rig && head && o.getObjectByName("arm1")) {
      if (e.boss && e.zone === 4) {
        // ゴブリンロードの腹鎧と王冠
        let iron = mat(0x512c34);
        for (let j = 0; j < 3; j++) {
          part(
            rig,
            gems,
            j === 1 ? gold : iron,
            0,
            0.079 + j * 0.116,
            0.223,
            0.254 - j * 0.024,
            0.101,
            0.088,
          );
        }
        part(rig, gems, jewel, 0, 0.198, 0.306, 0.042, 0.072, 0.031);
        for (let d of [-1, 1]) {
          rod(
            head,
            gold,
            [d * 0.099, 0.129, -0.003],
            [d * 0.234, 0.224, -0.085],
            0.053,
            0.039,
            7,
          );
          rod(
            head,
            gold,
            [d * 0.234, 0.224, -0.085],
            [d * 0.29, 0.385, -0.15],
            0.039,
            0.002,
            7,
          );
          rod(
            head,
            steel,
            [d * 0.068, -0.089, 0.126],
            [d * 0.097, 0.004, 0.177],
            0.024,
            0.001,
            7,
          );
        }
      }
      for (let d of [-1, 1]) {
        const arm = o.getObjectByName("arm" + d);
        for (let j = 0; j < (elite ? 4 : 2); j++) {
          let a = [d * (0.064 + 0.019 * j), 0.031, -0.082 + 0.05 * j],
            b = [
              d * (elite ? 0.268 : 0.171),
              elite ? 0.21 : 0.113,
              -0.156 + 0.062 * j,
            ];
          rod(arm, j % 2 ? gold : metal, a, b, 0.052, 0.002, 6);
        }
        part(arm, gems, jewel, d * 0.11, 0.016, 0.048, 0.034, 0.051, 0.036);
        if (elite) {
          rod(
            rig,
            gold,
            [d * 0.126, 0.31, -0.175],
            [d * 0.34, 0.98, -0.235],
            0.022,
            0.011,
          );
          part(rig, gems, jewel, d * 0.34, 1, -0.235, 0.056, 0.119, 0.054);
          box(
            rig,
            mat(0xb42236),
            d * 0.313,
            0.742,
            -0.239,
            0.153,
            0.366,
            0.026,
          ).rotation.z = -d * 0.31;
        }
      }
    } else if ((!e.boss && e.kind === 1) || (e.boss && e.zone === 0)) {
      for (let d of [-1, 1])
        for (let i = 0; i < 5; i++) {
          rod(
            o,
            i % 2 ? metal : jewel,
            [d * 0.22, 0.79, 0.43 - i * 0.135],
            [d * 0.33, 1.12 - i * 0.036, 0.26 - i * 0.135],
            0.087,
            0.002,
            6,
          );
        }
    } else if ((!e.boss && e.kind === 3) || (e.boss && e.zone === 1)) {
      for (let d of [-1, 1])
        for (let i = 0; i < 4; i++)
          rod(
            o,
            i % 2 ? gold : jewel,
            [d * 0.46, 2, -0.31 + i * 0.19],
            [d * (0.85 + 0.12 * i), 2.8 + 0.3 * sin(i * 2), -0.51 + i * 0.21],
            0.155,
            0.001,
            5,
          );
    } else if (!e.boss && e.kind === 2) {
      for (let d of [-1, 1])
        rod(
          o,
          jewel,
          [d * 0.26, 0.58, 0.01],
          [d * 0.49, 1.08, -0.18],
          0.092,
          0.001,
          5,
        );
    }
  }

  function sanctuary() {
    let hall = group(vault);
    enamel = mat(0x69eeff, null, {
      emissive: 0x65efff,
      emissiveIntensity: 1.1,
    });
    theatre = mat(0x23364a, tex.hide, { side: T.DoubleSide });
    let tile = mat(0x37506f, tex.rock),
      brass = mat(0xffca72, null, { metalness: 0.46, roughness: 0.27 });
    let ring = (p, x, y, z, r, w, m) =>
      mesh(p, new T.TorusGeometry(r, w, 6, 56), m, x, y, z);
    // 結晶窓、柱、三角旗と真鍮の縁取り
    for (let d of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        let x = 18 + d * 13.8,
          z = 5 + j * 4.9;
        rod(hall, tile, [x, 0, z], [x, 10, z], 0.72, 0.51, 8);
        for (let h of [0.35, 1.05, 5.1, 8.7, 9.48])
          rod(hall, brass, [x, h, z], [x, h + 0.13, z], 0.78, 0.72, 8);
        part(
          hall,
          new T.OctahedronGeometry(),
          enamel,
          x - d * 0.69,
          3.64,
          z,
          0.24,
          1.08,
          0.24,
        );
        rod(hall, brass, [x, 8.72, z], [x - d * 2.05, 8.72, z], 0.065);
        box(hall, theatre, x - d * 1.18, 7.1, z, 1.62, 3.15, 0.054);
        for (let s of [-1, 1])
          box(hall, brass, x - d * 1.18 + s * 0.7, 7.1, z, 0.037, 3.16, 0.075);
        part(
          hall,
          new T.OctahedronGeometry(),
          enamel,
          x - d * 1.18,
          7,
          z,
          0.36,
          0.81,
          0.078,
        );
        if (j < 5)
          for (let s of [-1, 1]) {
            rod(
              hall,
              brass,
              [x, 6.17, z + 2.45 + s * 2.1],
              [x, 9.55, z + 2.45],
              0.12,
            );
            rod(
              hall,
              tile,
              [x + d * 0.12, 5.54, z + 2.45 + s * 2.1],
              [x + d * 0.12, 9.55, z + 2.45],
              0.27,
            );
          }
      }
      for (let i = 0; i < 3; i++) {
        let x = 18 + d * (5.6 + i * 3.23);
        box(hall, theatre, x, 5.6, 3.76, 2.14, 8.2, 0.08);
        for (let b of [-1, 1])
          box(hall, brass, x + b * 0.978, 5.6, 3.83, 0.062, 8.2, 0.071);
        part(
          hall,
          new T.OctahedronGeometry(),
          enamel,
          x,
          5.68,
          3.94,
          0.55,
          1.81,
          0.2,
        );
      }
      for (let z of [33, 39, 42, 48, 54, 59, 64]) {
        let x = 18 + d * (z > 40 && z < 57 ? 9.84 : 5.85);
        box(hall, brass, x, 1.28, z, 0.37, 2.56, 0.37);
        part(
          hall,
          new T.OctahedronGeometry(),
          enamel,
          x,
          2.97,
          z,
          0.37,
          0.97,
          0.37,
        );
      }
    }
    rose = group(vault, 18, 5.6, 3.98);
    for (let j = 0; j < 16; j++) {
      let a = (TAU * j) / 16;
      let petal = part(
        rose,
        new T.OctahedronGeometry(),
        j % 2 ? brass : enamel,
        2.5 * sin(a),
        2.5 * cos(a),
        0,
        0.38,
        j % 2 ? 1.52 : 1.97,
        0.13,
      );
      petal.rotation.z = -a;
      ring(rose, 3.28 * sin(a), 3.28 * cos(a), 0.035, 0.63, 0.042, brass);
    }
    for (let r of [0.68, 1.13, 3.95, 4.17])
      ring(rose, 0, 0, 0.04, r, 0.082, brass);
    part(rose, gems, enamel, 0, 0, 0, 0.52, 0.52, 0.26);
    for (let r of [4.39, 9.24, 10.15, 10.21, 12.5]) {
      let band = ring(
        hall,
        18,
        0.017,
        17.2,
        r,
        0.026,
        r === 10.15 ? enamel : brass,
      );
      band.rotation.x = PI / 2;
    }
    for (let i = 0; i < 32; i++) {
      let a = (i * PI) / 16;
      part(
        hall,
        new T.OctahedronGeometry(),
        i % 4 ? brass : enamel,
        18 + cos(a) * 11.28,
        0.021,
        17.2 + sin(a) * 11.28,
        0.92,
        0.013,
        0.21,
      ).rotation.y = -a;
    }
    batch(hall);
    batch(rose);
    star = group(vault);
    for (let i = 0; i < 8; i++) {
      let a = (i * PI) / 4;
      part(
        star,
        new T.OctahedronGeometry(),
        enamel,
        1.88 * cos(a),
        0.11 * sin(a * 2),
        1.88 * sin(a),
        0.079,
        0.34,
        0.079,
      );
    }
    batch(star);
    lamp = new T.PointLight(0x98dcff, 42, 15);
    lamp.position.set(18, 5, 6);
    vault.add(lamp);
  }
  function setup() {
    atmosphere();
    monuments();
    sanctuary();
    beacon = group(field);
    let light = new T.MeshBasicMaterial({
      color: 0xffd778,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    part(
      beacon,
      new T.OctahedronGeometry(),
      light,
      0,
      2.5,
      0,
      0.42,
      0.77,
      0.42,
    );
    rod(beacon, light, [0, 0.1, 0], [0, 1.5, 0], 0.021, 0.076);
    beacon.children.forEach((m) => (m.castShadow = false));
  }
  function tick(p, t, title, inside, id) {
    const a = opt.sky || 0,
      h = a === 3 ? (now() % 1080000) / 1080000 : 0;
    const n = (night.value =
      a === 2 ? 1 : a === 3 ? smooth(0.42, 0.59, h) * smooth(1, 0.85, h) : 0);
    const w = (amber.value =
      a === 1
        ? 1
        : a === 3
          ? Math.max(
              smooth(0.25, 0.43, h) * smooth(0.62, 0.43, h),
              smooth(0.82, 0.91, h) * smooth(1, 0.91, h),
            )
          : 0);
    time.value = t;
    beacon.visible = !title && !inside && !!P.pin;
    if (beacon.visible) {
      beacon.position.copy(point(P.pin));
      beacon.rotation.y = t;
      beacon.children[0].position.y = 2.46 + 0.22 * sin(t * 2);
    }
    if (inside) {
      let b = bossNow,
        rage = b?.rage,
        tone = rage ? 0xff6941 : tones[id];
      enamel.color.setHex(tone);
      enamel.emissive.setHex(tone);
      enamel.emissiveIntensity = 0.81 + 0.21 * sin(2.2 * t);
      theatre.color.setHex(tone).multiplyScalar(0.44);
      lamp.color.setHex(tone);
      rose.rotation.z = t * (rage ? 0.22 : 0.048);
      star.visible = !!b && b.awake && alive(b);
      if (star.visible) {
        star.position.copy(point(b));
        star.position.y = 1.05 + 0.29 * sin(t * 2);
        star.rotation.y = t * (rage ? 2.26 : 0.82);
        star.rotation.z = 0.24 * sin(t);
        star.scale.setScalar(b.staggerUntil > clock ? 0.52 : 1);
      }
      ambient.color.lerp(new T.Color(tone), 0.15);
      scene.fog.color.lerp(new T.Color(tone), 0.052);
      scene.fog.density = 0.022;
      return;
    }
    skyDial.rotation.set(0.5, t * 0.36, t * 0.13);
    trail.visible = !low || n > 0.2;
    trail.position.copy(p);
    trail.position.y += 0.6 * sin(t * 0.71);
    trail.rotation.y = t * 0.061;
    trail.material.opacity = 0.29 + 0.49 * n;
    trail.material.color.setHex(id === 7 ? 0xff873e : 0xffed9b);
    sun.position.copy(p).add(V(-27 + 63 * w, 35 - 23 * w, -21));
    sun.color
      .setHex(0xfff0d6)
      .lerp(new T.Color(0xffac68), w)
      .lerp(new T.Color(0xb3ceff), n);
    sun.intensity = 2.66 - 1.62 * n - 0.55 * w;
    ambient.color.lerp(new T.Color(0xffc1a1), w).lerp(new T.Color(0x85a0f2), n);
    ambient.intensity = 1.74 - 0.59 * n - 0.26 * w;
    scene.fog.color
      .lerp(new T.Color(0xf8ab81), w)
      .lerp(new T.Color(0x213755), n);
    sky.material.color.setHex(0xffffff);
    moat?.material.color
      .setHex(0xffffff)
      .lerp(new T.Color(0x997171), w)
      .lerp(new T.Color(0x526490), n);
  }
  return { setup, tick, dress, drape, adorn, range: (o) => (moat = o) };
})();
