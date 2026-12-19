"use strict";
const Tailor = (() => {
  // 4層の高さマップ。R=革、G=研磨金属、B=綾織り、A=皮膚。
  let tile;
  function texture() {
    if (tile) return tile;
    let r = seed(8175),
      a = new Uint8Array(256 * 256 * 4);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        let i = (x + y * 256) * 4,
          grain = r(),
          line = sin((y * TAU * 73) / 256 + sin((x * TAU) / 128) * 0.26);
        const u = cos((x * TAU) / 8),
          v = cos((y * TAU) / 8),
          over = sin(((x + y) * TAU) / 16) > 0;
        a[i] = clamp(
          94 +
            65 * grain +
            48 * wave(x * 0.147, y * 0.147) -
            58 * (Math.abs(wave(x * 0.09, y * 0.09)) < 0.125),
          0,
          255,
        );
        a[i + 1] = clamp(
          119 +
            23 * line +
            18 * grain -
            62 * (y % 41 === 0 && x > 32 && x < 172),
          0,
          255,
        );
        a[i + 2] = clamp(
          126 + (over ? u : v) * 64 + (over ? v : u) * 21 + 40 * (grain - 0.5),
          0,
          255,
        );
        a[i + 3] = clamp(
          133 +
            grain * 29 -
            85 * (grain < 0.094) +
            31 * wave(x * 0.19, y * 0.19),
          0,
          255,
        );
      }
    tile = new T.DataTexture(a, 256, 256);
    tile.wrapS = tile.wrapT = T.RepeatWrapping;
    tile.generateMipmaps = true;
    tile.magFilter = T.LinearFilter;
    tile.minFilter = T.LinearMipmapLinearFilter;
    tile.needsUpdate = true;
    return tile;
  }
  function patch(mat, env, id) {
    mat.customProgramCacheKey = () => "survivor6:" + id;
    mat.onBeforeCompile = (s) => {
      Sculpt.shader(s, false);
      s.uniforms.finishMap = { value: texture() };
      s.uniforms.wear = env.condition;
      s.uniforms.floorY = env.base;
      if (id)
        s.vertexShader = s.vertexShader.replace(
          "attribute float surfaceID;",
          "const float surfaceID=" + id + ".0;",
        );
      s.vertexShader =
        "varying float footing; uniform float floorY;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n footing=(modelMatrix*vec4(transformed,1.)).y-floorY;",
        );
      s.fragmentShader =
        "varying float footing; uniform sampler2D finishMap; uniform vec4 wear;\n" +
        s.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `vec4 channel=id==1.?vec4(1,0,0,0):alloy?vec4(0,1,0,0):id==8.?vec4(0,0,1,0):vec4(0,0,0,1);
       vec2 weave=tc*(id==9.?9.:alloy?2.5:id==8.?3.6:4.);
       float ht=dot(texture2D(finishMap,weave),channel);
       float grain=ht-.5;
       float mark=texture2D(rockTexture,tc*2.13).g*2.+.21*sin(37.*tc.y+tc.x*11.)+.11*grain;
       float damp=clamp(wear.x*(.82+.36*mark)+(id==9.?wear.y:0.),0.,1.);
       float boot=1.-smoothstep(.14,1.36,footing);
       float mud=wear.w*smoothstep(.17,.53,mark)*boot;
       float sand=wear.z*(.11+boot*.65)*(.48+mark);
       diffuseColor.rgb*=1.+grain*(id==8.?1.21:id==9.?.39:.7);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.217,.122),clamp(sand,0.,.7));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.093,.045,.023),mud*.87);
       diffuseColor.rgb*=1.-damp*(id==8.?.49:id==1.?.38:.13);
       #include <roughnessmap_fragment>`,
          )
          .replace(
            "#include <metalnessmap_fragment>",
            `roughnessFactor=clamp(roughnessFactor+grain*.36-damp*(id==9.?.52:.39)+sand*.28,.105,.96);
       #include <metalnessmap_fragment>`,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
       vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);
       vec3 r1=cross(dp2,normal),r2=cross(normal,dp1);
       float det=dot(dp1,r1);
       vec3 grad=sign(det)*(dFdx(ht)*r1+dFdy(ht)*r2);
       float micro=id==9.?.00072:id==8.?.0023:alloy?.00105:.002;
       normal=normalize(normal-grad*(micro/max(abs(det),.00000001)));
       `,
          )
          .replace(
            "#include <opaque_fragment>",
            `outgoingLight+=vec3(.82,.91,1.)*damp*(.41*edge+.63*pow(max(0.,dot(normal,halfV)),61.));
       #include <opaque_fragment>`,
          );
    };
  }
  function kit(o, surface) {
    let u = o.userData,
      { rig, limbs, cloak } = u;
    let env = (u.finish = {
      condition: { value: new T.Vector4(0, 0, 0, 0) },
      base: { value: 0 },
    });
    patch(surface, env, 0);
    patch(cloak.children[0].material, env, 8);
    let straps = (u.straps = []);
    const leather = mat(0x613721, null, { side: T.DoubleSide }),
      hem = mat(0x84372a, null, { side: T.DoubleSide });
    patch(leather, env, 1);
    patch(hem, env, 8);
    for (let d of [-1, 1]) {
      let g = group(rig, d * 0.162, 0.045, 0.119);
      straps.push(g);
      let len = d > 0 ? 0.32 : 0.436;
      Sculpt.grid(g, d > 0 ? leather : hem, 8, 17, (x, y) => [
        (x - 0.5) * (d > 0 ? 0.052 : 0.087) + d * y * 0.056,
        -len * y,
        0.041 + y * 0.079 + 0.009 * sin(y * 14 + x * 8),
      ]);
      for (let i = 0; i < 13; i++)
        for (let a of [-1, 1]) {
          let y = i / 14,
            x = a * 0.018 * (d > 0 ? 1 : 1.6) + y * d * 0.056;
          rod(
            g,
            gold,
            [x, -len * y, 0.053 + y * 0.079],
            [x, -len * y - 0.011, 0.053 + y * 0.079],
            0.00185,
            0.00185,
            4,
          );
        }
      for (let j = 0; j < 19; j++) {
        let x = (j / 18 - 0.5) * 0.08;
        Sculpt.tuft(
          g,
          hem,
          [x + d * 0.054, -len * 0.96, 0.114],
          [x + d * 0.06, -len - 0.023 * noise(j, 0.1), 0.122],
          0.002,
        );
      }
      batch(g);
    }
    // 装備は前腕の同一関節へ接続。視点変更時にもアクション位相は共通。
    const hand = (u.drink = group(limbs[0].elbow, 0, -0.32, 0.113));
    let flask = (u.flask = group(hand));
    rod(flask, lightGlass, [0, -0.062, 0], [0, 0.033, 0], 0.05, 0.045, 14);
    rod(flask, gold, [0, 0.032, 0], [0, 0.078, 0], 0.023, 0.02, 10);
    u.ration = Sculpt.peb(hand, rawhide, 0, 0, 0, 0.072, 0.049, 0.113);
    hand.visible = false;
    u.arrow = group(limbs[1].elbow, 0, -0.31, 0.091);
    rod(u.arrow, wood, [0, 0, -0.31], [0, 0, 0.53], 0.006);
    u.arrow.visible = false;
    u.hiddenParts = [
      ...rig.children.filter((n) => !limbs.some((b) => b.arm === n)),
      ...limbs.map((b) => b.hip),
    ];
  }
  function move(u, m, t, step, w, hit) {
    let f = u.finish;
    f.condition.value.set(m.wet, m.sweat, m.dust, m.mud);
    f.base.value = u.rig.parent.position.y;
    for (let i = 0; i < 2; i++) {
      let g = u.straps[i],
        d = i ? 1 : -1;
      g.rotation.set(
        -0.12 -
          0.214 * w.weight -
          0.28 * Math.max(0, step * d) -
          0.41 * m.duck -
          0.32 * w.compression -
          0.13 * hit -
          0.28 * limitAir(m.z),
        0.17 * step,
        0.123 * step + 0.12 * w.brake,
      );
      g.scale.y = 1 - 0.15 * m.duck - 0.07 * hit + 0.013 * sin(t * 4.6);
    }
    if (!u.cloak.children[0].visible) return;
    let c = u.cloak.children[0].geometry,
      p = c.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let v = 1 - c.attributes.uv.getY(i),
        x = p.getX(i);
      p.setY(
        i,
        p.getY(i) +
          v *
            (0.125 * m.duck +
              0.1 * hit * x +
              0.047 * step * x +
              0.05 * w.compression),
      );
      p.setZ(
        i,
        p.getZ(i) +
          v *
            (0.025 * sin(v * 18 + x * 7 + t * 3) * (0.32 + m.duck + hit) +
              0.034 * w.flutter),
      );
    }
    p.needsUpdate = true;
    if (!low) c.computeVertexNormals();
  }
  function limitAir(v) {
    return Math.min(1, v * 2);
  }
  return { kit, move };
})();
