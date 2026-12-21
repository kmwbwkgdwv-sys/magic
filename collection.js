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
      "装備の見た目",
      [
        { name: "旅立ちの薄着", fit: "0.0.0.0.0.0-000", wt: 0, note: "初期装備" },
        ...["白晶", "翠晶", "蒼晶", "紫晶", "緋金", "天星"].map((name, t) => {
          let rank = [1, 1, 2, 2, 3, 4][t],
            code = ((120 + t) * 5 + rank).toString(36),
            axe = t === 4;
          return {
            name: name + "の鍛造装備",
            fit: [axe ? ((130 + t) * 5 + rank).toString(36) : code, ...Array(5).fill(code)].join(".") + "-0" + (t % 4) + t,
            wt: [0, 3, 6, 1, 0, 4][t],
            note: FieldCore.tiers[t].name + " ・ 魔石工房",
          };
        }),

        ...setList.map((s, i) => {
          let c = (setCode12(s.id) * 5 + (s.from === "shop" ? 2 : s.from === "outer" ? s.path + 2 : 4)).toString(36);
          return {
            name: s.name + "セット",
            fit: [c, c, c, c, c, c].join(".") + "-0" + (i % 5) + (i % 8),
            wt: i % 10,
            note:
              s.from === "outer"
                ? rims12[s.rim].name + " ・ " + grades[s.path + 2]
                : { shop: "店売り", field: "魔物の戦利品", boss: "ボスの戦利品", abyss: "深淵の戦利品" }[s.from] + " ・ Lv." + s.lv,
          };
        }),
      ],
    ],
    [
      "専用武器",
      signatures.map((s) => ({
        name: s.name,
        fit: ((80 + s.id) * 5 + 4).toString(36) + ".0.0.0.0.0-000",
        wt: s.wt,
        el: 0,
        note: s.who + "専用　" + s.text,
      })),
    ],
    [
      "町の人々",
      folk
        .filter((n, i) => folk.findIndex((m) => m.look === n.look) === i)
        .map((n) => ({ name: n.name, act: n.look, note: n.town.name })),
    ],
    [
      "ボス",
      realms
        .filter((z) => !z.secret)
        .map((z) => ({
          name: z.boss,
          boss: true,
          zone: z.id,
          kind: 4,
          role: "boss",
        })),
    ],
    ...zones.map((z) => [
      z.name,
      ["grunt", "archer", "mage", "chief", "wolf", "alpha", "solo", "giant"].map((role, i) => {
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
  // 同じシリーズと武器で等級差を比較する。所持品は変更しない。
  const gradeBar = $("grades10");
  const examples = [7, 8, 20, 4, 125, 28, 6, 29, 22, 11, 124];
  const compare = [...weaponNames, "戦斧"].map((name, i) => ({
    name: (i === 10 ? "緋金" : i === 4 ? "天星" : setList[examples[i] - 1].name) + "の" + name,
    wt: i % 10,
    kind10: i,
    demo: true,
  }));
  sets.push(["レア度比較", compare]);
  for (let r of rims12) sets.push([r.name, r.enemies.map((_, kind) => Outlands12.model(r, kind))]);
  // 実際の装備画面と同じ外観コードで、混成例を試着する。
  sets.push([
    "シリーズの組み合わせ",
    [
      ["森の弓兵", 3, [42, 41, 43, 41, 42, 43]],
      ["氷原の守護者", 6, [34, 32, 34, 33, 32, 33]],
      ["黄昏の魔導士", 1, [55, 53, 37, 53, 37, 55]],
      ["熔鋼の騎士", 0, [51, 52, 52, 51, 45, 45]],
      ["暁の司祭", 4, [40, 38, 40, 38, 39, 39]],
    ].map(([name, wt, ids]) => ({
      name,
      wt,
      fit: ids.map((id) => (setCode12(id) * 5 + setList[id].path + 2).toString(36)).join(".") + "-013",
      note: [...new Set(ids)].map((id) => setList[id].name + " ×2").join(" ・ "),
    })),
  ]);
  // 同一武器種をシリーズごとに並べて、装いと合わせて確認できる。
  [...weaponNames,"戦斧"].forEach((name,i)=>{
    sets.push(["シリーズ比較 ・ "+name,setList.map((s,k)=>{
      const rank=s.from==="shop"?2:s.from==="outer"?s.path+2:4;
      const g={slot:0,set:k,rank,wt:i===10?0:i,axe:i===10};
      const c=(setCode12(k)*5+rank).toString(36);
      return {name:s.name+"の"+name,wt:g.wt,fit:[(Wardrobe.codeOf(g)*5+rank).toString(36),...Array(5).fill(c)].join(".")+"-000",note:s.name+"セット　／　"+grades[rank]+"　外観見本"};
    })])
  });
  let grade10 = 4;
  function fit10(item) {
    let code = examples[item.kind10];
    const pack = (v) => (v * 5 + grade10).toString(36);
    return [pack(code + (item.kind10 === 10 ? 10 : 0)), ...Array(5).fill(pack(code))].join(".") + "-000";
  }
  grades.forEach((s, i) => {
    let b = document.createElement("button");
    b.type = "button";
    b.style.setProperty("--metal", colors[i]);
    b.textContent = s;
    b.onclick = () => {
      grade10 = i;
      if (!entry?.demo) return;
      const rotation = angle,
        magnify = bar.value,
        delta = offset;
      change(choice.selectedIndex);
      angle = rotation;
      bar.value = magnify;
      offset = delta;
    };
    gradeBar.append(b);
  });
  function bearing(o, t) {
    let { rig, limbs, head, prop } = o.userData;
    rig.rotation.y = -0.12;
    head.rotation.y = -0.035 + 0.031 * sin(1.3 * t);
    head.rotation.x = 0.033 + 0.013 * sin(1.7 * t);
    for (let { hip, arm, d, elbow, knee, foot } of limbs) {
      hip.rotation.z = d * 0.11;
      hip.rotation.x = d > 0 ? -0.184 : 0.025;
      knee.rotation.x = d > 0 ? 0.154 : 0.094;
      if (foot) {
        foot.rotation.z = -d * 0.096;
        foot.rotation.x = -hip.rotation.x - knee.rotation.x;
        foot.rotation.y = d * 0.15;
      }
      arm.rotation.z = d * (d > 0 ? 0.28 : 0.19);
      arm.rotation.x = d > 0 ? -0.181 : 0.037;
      elbow.rotation.x = d === 1 ? -0.695 : -0.31;
    }
    prop.rotation.set([3, 5, 7, 9].includes(entry.wt) ? 0 : -0.207, 0.146, [0, 1, 2, 4, 6, 8].includes(entry.wt) ? 0.635 : 0);
  }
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
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
        fragmentShader: `varying vec2 v;void main(){
      vec2 p=v-vec2(.5,.51);p.x*=1.72;
      float d=fract(sin(dot(floor(gl_FragCoord.xy),vec2(.263,31.21)))*12712.34);
      float h=exp(-dot(p,p)*10.);
      vec3 c=mix(vec3(.0018,.0033,.008),vec3(.054,.105,.17),h);
      c+=vec3(.010,.013,.017)*exp(-abs(p.x+.12)*4.)*(p.y+.5);
      float r=length(p);
      float a=atan(p.y,p.x);
      float ring=1.-smoothstep(.0001,.0015,min(abs(r-.348),abs(r-.355)));
      float line=1.-smoothstep(.002,.009,abs(sin(a*48.)));
      float rays=smoothstep(.327,.349,r)*(1.-smoothstep(.35,.367,r))*line;
      c+=vec3(.085,.06,.031)*(ring*.38+rays*.83)*(.37+.42*abs(cos(2.*a)));
      vec2 grid=v*vec2(49.,29.);
      float dotSeed=fract(sin(dot(floor(grid),vec2(12.77,28.5)))*918.17);
      float particle=1.-smoothstep(.0,.052,length(fract(grid)-.5));
      c+=vec3(.38,.264,.174)*particle*smoothstep(.88,.999,dotSeed);
      c+=.001*d;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
     }`,
      }),
    );
    bg.renderOrder = -99;
    bg.frustumCulled = false;
    stage.add(bg);
    ambientLight = new T.HemisphereLight(0xd6e7ff, 0x907460, 0.81);
    stage.add(ambientLight);
    key = light(0xffe3c7, 2.42, -4, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(low ? 512 : 1536);
    key.shadow.normalBias = 0.009;
    key.shadow.bias = -0.0003;
    rim = light(0x70d7ff, 3.96, 3, 3, -4);
    light(0xffc897, 0.31, 2, 0.4, 4);
    light(0xffb061, 2.3, -3.2, 2, -4);
    platform = group(stage);
    let stone = mat(0x333948, tex.rock);
    rod(platform, stone, [0, -0.211, 0], [0, -0.015, 0], 0.925, 0.925, 80);
    for (let r of [0.65, 0.805, 0.882, 0.92]) Sculpt.halo(platform, gold, 0, -0.012, 0, r, 0.004, 84).rotation.x = PI / 2;
    for (let j = 0; j < 32; j++) {
      let a = (j * PI) / 16;
      Sculpt.drop(platform, gold, 0.746 * cos(a), -0.012, 0.746 * sin(a), 0.048, 0.006, j % 4 ? 0.009 : 0.026).rotation.y = -a;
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
    personal = Wardrobe.actor();
    scene.remove(personal);
  }
  function release() {
    if (!actor) return;
    stage.remove(actor);
    if (entry.act) actor.userData.skin.dispose();
    else if (entry.role) {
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
    gradeBar.hidden = !entry.demo;
    for (let [i, b] of [...gradeBar.children].entries()) b.setAttribute("aria-pressed", String(i === grade10));
    if (entry.demo) {
      entry.fit = fit10(entry);
      entry.note =
        grades[grade10] +
        "　／　" +
        ["旅人の軽装", "肩当てと短い外套", "蒼銀の紋章と長い外套", "深紅の重装と角飾り", "黄金の翼と星の光輪"][grade10];
    }
    angle = 0.337;
    bar.value = 100;
    offset = 0;
    scale = 1;
    if (entry.role) {
      let e = { ...entry, awake: true, phase: 0 };
      actor = relink(buildSpecies(species(e), e));
      poseFoe(actor, e, 1.4);
      angle = entry.crystal144 ? 0.83 : actor.userData.kind === "wolf" ? 0.62 : actor.userData.kind === "dragon" ? 0.5 : 0.32;
    } else if (entry.act) actor = relink(Town.statue(entry.act).clone(true));
    else {
      actor = personal;
      Wardrobe.dress(actor, entry.fit, entry.wt, entry.el);
    }
    actor.visible = true;
    actor.position.set(0, 0, 0);
    actor.rotation.set(0, 0, 0);
    stage.add(actor);
    if (entry.act === "cat") Wardrobe.cat(actor, 1.7);
    else if (!entry.role) animateHuman(actor, 1.7, 0, 0, 0);
    if (entry.fit) bearing(actor, 1.7);
    let box = new T.Box3().setFromObject(actor),
      dim = box.getSize(V());
    poseHeight = entry.demo ? Math.max(2.07, dim.y) : dim.y;
    poseWidth = dim.x;
    radius = entry.demo ? 0.64 : Math.min(dim.z * 0.5, poseHeight * 0.61);
    platform.scale.setScalar(Math.max(poseHeight * 0.56, poseWidth * (actor.userData.kind === "slime" ? 0.67 : 0.42)));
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
    $("displayIndex").textContent = String(n + 1).padStart(2, "0") + "  /  " + String(set.length).padStart(2, "0");
    $("displayTitle").textContent = entry.name;
    $("displayTitle").style.color = entry.demo ? colors[grade10] : "";
    $("displayIndex").textContent = entry.demo
      ? "RARITY    0" + (grade10 + 1) + "   /   05"
      : entry.boss
        ? "BOSS     " + $("displayIndex").textContent
        : $("displayIndex").textContent;
    $("displayNote").textContent =
      entry.moon156 ? zones[entry.zone].name+"　／　18:00〜翌4:00" :
      entry.rim !== undefined ? rims12[entry.rim].name : entry.role ? realms[entry.zone].name : entry.note || "";
  }
  function choose() {
    choice.replaceChildren(...sets[type.selectedIndex][1].map((q, i) => new Option(q.name, i)));
    change(0);
  }
  function open() {
    if (P || loading) return;
    if (!stage) create();
    panel.hidden = false;
    $("title").hidden = $("edition").hidden = $("scrim").hidden = true;
    $("ink").getContext("2d").clearRect(0, 0, Screen144.size.w, Screen144.size.h);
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
    } else if (entry.act === "cat") Wardrobe.cat(actor, t);
    else animateHuman(actor, t, 0, 0, 0);
    if (entry.fit) bearing(actor, t);
    actor.rotation.y = angle;
    lens.aspect = Screen144.size.w / Screen144.size.h;
    const vertical = Screen144.size.h < 490 ? 0.7 : Screen144.size.w < Screen144.size.h ? 0.62 : 0.765;
    const extent = Math.max(poseHeight / vertical, poseWidth / (lens.aspect * 0.87));
    scale = +bar.value / 100;
    let length = ((extent * 0.5) / Math.tan((lens.fov * PI) / 360) + radius * 0.72) / scale;
    let h = poseHeight * ((actor.userData.kind === "slime" ? 0.403 : 0.5) + Math.min(0.31, (scale - 1) * 0.264) + offset);
    lens.position.set(0, h + poseHeight * 0.084, length);
    lens.lookAt(0, h, 0);
    Screen144.frame(lens);
    sight.value = 0;
    renderer.render(stage, lens);
    return true;
  }
  sets.push(["夜行種 ・ 夜の狩り", Moon156.names.map((name,zone)=>({
    name, zone, moon156:true, kind:Moon156.forms[zone]===0?1:2, role:["alpha","solo","mage"][Moon156.forms[zone]]
  }))]);
  sets.push(["鉱晶サソリ",[{name:"鉱晶サソリ",crystal144:true,zone:4,kind:1,role:"wolf",size:1.13},{name:"蝕晶サソリ",crystal144:true,minion:.7,zone:4,kind:1,role:"wolf",size:1.13}]]);
  for(let [i,list] of Wildlife14.names.entries())sets.push(["新種 ・ "+(i<9?zones[i]:rims12[i-9]).name,list.map((n,k)=>Wildlife14.model(i,k))]);
  type.replaceChildren(...sets.map(([s], i) => new Option(s, i)));
  type.selectedIndex = sets.findIndex(([name]) => name === "レア度比較");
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
    offset = clamp(offset + (e.clientY - tracking[1]) / Screen144.size.h / scale, -0.75, 0.67);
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
