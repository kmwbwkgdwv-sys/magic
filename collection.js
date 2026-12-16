"use strict";
// タイトル専用の展示室。描画エンジンとキャラクター生成処理を共有し、セーブには触れない。
const Collection = (() => {
  let stage,
    lens,
    platform,
    actor,
    entry,
    angle,
    scale,
    offset,
    tracking,
    poseHeight,
    poseWidth,
    radius,
    ambientLight,
    key,
    rim,
    personal;
  const panel = $("collection"),
    type = $("lineup"),
    choice = $("modelName"),
    bar = $("modelZoom");
  const sets = [
    [
      "冒険者",
      [
        { name: "旅立ちの装い", job: null },
        ...jobs.map((j) => ({ name: j.name, job: j })),
      ],
    ],
    ["村の住人", village],
    [
      "ボス",
      realms.map((z) => ({
        name: z.boss,
        boss: true,
        zone: z.id,
        kind: 4,
        role: "boss",
      })),
    ],
    ...zones.map((z) => [
      z.name,
      [
        "grunt",
        "archer",
        "mage",
        "chief",
        "wolf",
        "alpha",
        "solo",
        "giant",
      ].map((role, i) => {
        let kind = [0, 0, 0, 0, 1, 1, 2, 3][i];
        return {
          zone: z.id,
          kind,
          role,
          name: z.enemies[kind] + roleTable[role].suffix,
        };
      }),
    ]),
  ];
  function light(c, n, x, y, z) {
    let l = new T.DirectionalLight(c, n);
    l.position.set(x, y, z);
    stage.add(l);
    return l;
  }
  function create() {
    stage = new T.Scene();
    lens = new T.PerspectiveCamera(34, 1, 0.04, 120);
    let bg = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
        fragmentShader: `varying vec2 v;void main(){
      vec2 p=v-vec2(.5,.47);p.x*=1.37;
      float h=exp(-dot(p,p)*10.);
      float d=fract(sin(dot(floor(gl_FragCoord.xy),vec2(.263,31.21)))*12712.34);
      vec3 c=mix(vec3(.002,.006,.016),vec3(.052,.115,.159),h)+.00085*d;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
     }`,
      }),
    );
    bg.renderOrder = -99;
    bg.frustumCulled = false;
    stage.add(bg);
    ambientLight = new T.HemisphereLight(0xdaeaff, 0xb89384, 1.24);
    stage.add(ambientLight);
    key = light(0xffe3c7, 2.05, -4, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(low ? 512 : 1536);
    key.shadow.normalBias = 0.009;
    key.shadow.bias = -0.0003;
    rim = light(0x70d7ff, 3.12, 3, 3, -4);
    light(0xffc897, 0.48, 2, 0.4, 4);
    platform = group(stage);
    let stone = mat(0x333948, tex.rock);
    rod(platform, stone, [0, -0.211, 0], [0, -0.015, 0], 0.925, 0.925, 80);
    for (let r of [0.65, 0.805, 0.882, 0.92])
      Sculpt.halo(platform, gold, 0, -0.012, 0, r, 0.004, 84).rotation.x =
        PI / 2;
    for (let j = 0; j < 32; j++) {
      let a = (j * PI) / 16;
      Sculpt.drop(
        platform,
        gold,
        0.746 * cos(a),
        -0.012,
        0.746 * sin(a),
        0.048,
        0.006,
        j % 4 ? 0.009 : 0.026,
      ).rotation.y = -a;
    }
    batch(platform);
    let stain = new T.Mesh(
      new T.PlaneGeometry(1.12, 0.77),
      new T.MeshBasicMaterial({
        map: glowMap,
        color: 0x020208,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
      }),
    );
    stain.rotation.x = -PI / 2;
    platform.add(stain);
    personal = humanoid();
    scene.remove(personal);
  }
  function release() {
    if (!actor) return;
    stage.remove(actor);
    if (entry.act) {
      actor.visible = false;
      scene.add(actor);
    } else if (entry.role) {
      actor.traverse((m) => {
        if (m.isMesh) m.geometry.dispose();
      });
      actor.userData.skin.dispose();
    }
    actor = null;
  }
  function change(i) {
    release();
    let set = sets[type.selectedIndex][1],
      n = (i + set.length) % set.length;
    choice.selectedIndex = n;
    entry = set[n];
    angle = 0.29;
    bar.value = 100;
    offset = 0;
    scale = 1;
    if (entry.role) {
      let e = { ...entry, awake: true, phase: 0 };
      actor = relink(buildSpecies(species(e), e));
      poseFoe(actor, e, 1.4);
      angle =
        actor.userData.kind === "wolf"
          ? 0.62
          : actor.userData.kind === "dragon"
            ? 0.5
            : 0.32;
    } else if (entry.act) actor = residents.get(entry.act);
    else {
      actor = personal;
      let j = entry.job,
        t = j?.type ?? 0;
      actor.userData.fabric.color.setHex(palette[t]);
      actor.userData.cloak.children[0].material.color.setHex(palette[t]);
      arm(actor, t, j?.el);
      vestments(actor, j);
    }
    actor.visible = true;
    actor.position.set(0, 0, 0);
    actor.rotation.set(0, 0, 0);
    stage.add(actor);
    if (!entry.role) animateHuman(actor, 1.7, 0, 0, 0);
    let box = new T.Box3().setFromObject(actor),
      dim = box.getSize(V());
    poseHeight = dim.y;
    poseWidth = dim.x;
    radius = Math.min(dim.z * 0.5, poseHeight * 0.61);
    platform.scale.setScalar(
      Math.max(
        poseHeight * 0.56,
        poseWidth * (actor.userData.kind === "slime" ? 0.67 : 0.42),
      ),
    );
    key.position.set(-2, 4, 3).multiplyScalar(poseHeight);
    let cam = key.shadow.camera;
    let b = poseHeight * 1.6;
    Object.assign(cam, {
      left: -b,
      right: b,
      top: b,
      bottom: -b,
      far: poseHeight * 12,
    });
    cam.updateProjectionMatrix();
    $("displayIndex").textContent =
      String(n + 1).padStart(2, "0") +
      "  /  " +
      String(set.length).padStart(2, "0");
    $("displayTitle").textContent = entry.name;
    $("displayNote").textContent = entry.role
      ? realms[entry.zone].name
      : entry.act
        ? "風渡りの草原"
        : entry.job
          ? weaponNames[entry.job.type] +
            " ・ " +
            elements[entry.job.el] +
            "属性"
          : "無職";
  }
  function choose() {
    choice.replaceChildren(
      ...sets[type.selectedIndex][1].map((q, i) => new Option(q.name, i)),
    );
    change(0);
  }
  function open() {
    if (P || loading) return;
    if (!stage) create();
    panel.hidden = false;
    $("title").hidden = $("edition").hidden = $("scrim").hidden = true;
    $("ink").getContext("2d").clearRect(0, 0, innerWidth, innerHeight);
    if (!actor) choose();
  }
  function close() {
    if (panel.hidden) return;
    release();
    tracking = null;
    panel.hidden = true;
    $("title").hidden = $("edition").hidden = $("scrim").hidden = false;
  }
  function draw(t) {
    if (panel.hidden || !actor) return false;
    if (entry.role) {
      actor.position.set(0, 0, 0);
      actor.scale.setScalar(1);
      poseFoe(actor, { ...entry, awake: true, phase: 0 }, t);
    } else animateHuman(actor, t, 0, 0, 0);
    actor.rotation.y = angle;
    lens.aspect = innerWidth / innerHeight;
    const vertical =
      innerHeight < 490 ? 0.7 : innerWidth < innerHeight ? 0.62 : 0.765;
    const extent = Math.max(
      poseHeight / vertical,
      poseWidth / (lens.aspect * 0.87),
    );
    scale = +bar.value / 100;
    let length =
      ((extent * 0.5) / Math.tan((lens.fov * PI) / 360) + radius * 0.72) /
      scale;
    let h =
      poseHeight *
      ((actor.userData.kind === "slime" ? 0.403 : 0.5) +
        Math.min(0.31, (scale - 1) * 0.264) +
        offset);
    lens.position.set(0, h + poseHeight * 0.084, length);
    lens.lookAt(0, h, 0);
    lens.updateProjectionMatrix();
    sight.value = 0;
    renderer.render(stage, lens);
    return true;
  }
  type.replaceChildren(...sets.map(([s], i) => new Option(s, i)));
  type.onchange = choose;
  choice.onchange = () => change(choice.selectedIndex);
  $("modelNext").onclick = () => change(choice.selectedIndex + 1);
  $("modelPrev").onclick = () => change(choice.selectedIndex - 1);
  $("collectionOpen").onclick = open;
  $("collectionClose").onclick = close;
  let pad = $("spinModel");
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    tracking = [e.clientX, e.clientY];
  };
  pad.onpointermove = (e) => {
    if (!tracking) return;
    angle += (e.clientX - tracking[0]) * 0.012;
    offset = clamp(
      offset + (e.clientY - tracking[1]) / innerHeight / scale,
      -0.75,
      0.67,
    );
    tracking = [e.clientX, e.clientY];
  };
  pad.onlostpointercapture = () => (tracking = null);
  pad.onwheel = (e) => {
    bar.value = clamp(+bar.value - e.deltaY * 0.13, 70, 290);
  };
  window.addEventListener("keydown", (e) => {
    if (!panel.hidden && e.code === "Escape") close();
  });
  return { draw, open, close };
})();
