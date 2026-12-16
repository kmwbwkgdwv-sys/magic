"use strict";
// 描画はメートル単位。地形の計算は terrain.js、魔物の姿は beasts.js にある。
const view = $("view"),
  ink = $("ink"),
  pen = ink.getContext("2d");
const V = (...p) => new T.Vector3(...p),
  PI = Math.PI,
  cos = Math.cos,
  sin = Math.sin;
let cameraYaw = 0,
  tilt = 0.16,
  zoom = 3.62,
  drag = null,
  scene3 = null,
  low = false,
  waterTime = { value: 0 },
  sight = { value: 4 },
  loading = true;
function point(a) {
  let x = wx(a.x),
    z = wz(a.y);
  return P?.d >= 0 ? V(a.x / U, 0, a.y / U) : V(x, walkHeight(x, z), z);
}
function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
function mat(color, map = null, extra = {}) {
  return new T.MeshStandardMaterial({ color, map, roughness: 0.86, ...extra });
}
const cubes = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 18, 12),
  gems = new T.IcosahedronGeometry(1, 1);
function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  let obj = new T.Mesh(geo, m);
  obj.position.set(x, y, z);
  obj.receiveShadow = obj.castShadow = true;
  parent?.add(obj);
  return obj;
}
function part(p, g, m, x, y, z, a, b, d) {
  let o = mesh(p, g, m, x, y, z);
  o.scale.set(a, b, d);
  return o;
}
function box(p, m, ...args) {
  return part(p, cubes, m, ...args);
}
function oval(p, m, ...args) {
  return part(p, ball, m, ...args);
}
function rod(p, m, a, b, r, s = r, n = 8) {
  let f = V(...a),
    t = V(...b),
    d = t.clone().sub(f),
    o = mesh(p, new T.CylinderGeometry(s, r, d.length(), n), m);
  o.position.lerpVectors(f, t, 0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
// Merge hardware draws for objects with matching materials, keeping joints separate.
function batch(root) {
  let bins = new Map();
  root.updateWorldMatrix(true, true);
  let inv = root.matrixWorld.clone().invert();
  for (let o of root.children.slice()) {
    if (!o.isMesh) continue;
    let g = o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (g.index) {
      let a = g.toNonIndexed();
      g.dispose();
      g = a;
    }
    if (!bins.has(o.material)) bins.set(o.material, []);
    bins.get(o.material).push(g);
    root.remove(o);
  }
  for (let [m, arr] of bins) {
    mesh(root, mergeGeometries(arr), m);
    for (let g of arr) g.dispose();
  }
  return root;
}
function instanced(parent, geo, m, list, shadow = true) {
  if (!list.length) return;
  let obj = new T.InstancedMesh(geo, m, list.length),
    dummy = new T.Object3D();
  obj.castShadow = shadow;
  obj.receiveShadow = true;
  list.forEach(([x, y, z, w, h, d, yaw, color, roll], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, roll || 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    obj.setMatrixAt(i, dummy.matrix);
    if (color) obj.setColorAt(i, new T.Color(color));
  });
  obj.computeBoundingSphere();
  parent.add(obj);
  return obj;
}
let tex = {},
  renderer,
  camera,
  scene,
  field,
  vault,
  sun,
  sky,
  sea,
  ambient,
  forest,
  brush,
  farTrees,
  glowMap,
  shadeMap;
function prepare() {
  renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(58, 1, 0.08, 1600);
  scene.fog = new T.FogExp2(0xc3e1ef, 0.009);
  field = group(scene);
  vault = group(scene);
  vault.visible = false;
  ambient = new T.HemisphereLight(0xfffaff, 0xc3b290, 1.68);
  scene.add(ambient);
  sun = new T.DirectionalLight(0xffecd2, 2.44);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.00032;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    bottom: -19,
    top: 19,
    far: 105,
    near: 0.25,
  });
  scene.add(sun, sun.target);
  let loader = new T.TextureLoader(),
    pending = [];
  for (let [key, url] of Object.entries(window.surfaces)) {
    let done;
    pending.push(new Promise((ok) => (done = ok)));
    let t = (tex[key] = loader.load(url, done, undefined, done));
    if (!key.endsWith("N")) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  }
  delete window.surfaces;
  sky = mesh(
    field,
    new T.SphereGeometry(690, 50, 30),
    new T.MeshBasicMaterial({
      map: tex.sky,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.rotation.y = 2.7;
  sky.castShadow = false;
  sky.renderOrder = -5;
  let cv = document.createElement("canvas");
  cv.width = cv.height = 96;
  let b = cv.getContext("2d"),
    f = b.createRadialGradient(48, 48, 0, 48, 48, 48);
  f.addColorStop(0, "white");
  f.addColorStop(0.34, "#ffffffa8");
  f.addColorStop(1, "#ffffff00");
  b.fillStyle = f;
  b.fillRect(0, 0, 96, 96);
  glowMap = new T.CanvasTexture(cv);
  createMaterials();
  createTerrain();
  createWoods();
  settlement();
  Frontier.setup();
  camps();
  catacomb();
  atmosphere();
  castActors();
  Dawn.setup();
  Magic.init();
  resize();
  Promise.all(pending).then(() => {
    loading = false;
    $("loader").hidden = true;
  });
}
function createTerrain() {
  let land = mat(0xffffff, tex.sand, {
    normalMap: tex.sandN,
    normalScale: new T.Vector2(0.78, 0.78),
    vertexColors: true,
  });
  land.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      grassTex: { value: tex.grass },
      movement: waterTime,
      grassTexN: { value: tex.grassN },
      cliffTex: { value: tex.rock },
      cliffTexN: { value: tex.rockN },
    });
    s.vertexShader =
      "attribute vec2 blend; varying vec2 mixVal; varying vec3 landP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n mixVal=blend; landP=position;",
      );
    s.fragmentShader =
      "uniform float movement;varying vec3 landP; uniform sampler2D grassTex,grassTexN,cliffTex,cliffTexN;varying vec2 mixVal;\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
 vec2 uvw=vMapUv;
 vec3 sandC=texture2D(map,uvw).rgb*vec3(2.52,2.70,2.83);
 vec3 grassC=texture2D(grassTex,uvw*.63).rgb*vec3(1.06,1.57,0.62);
 vec3 stoneC=texture2D(cliffTex,uvw*.57).rgb*vec3(.82,.95,1.15);
 float a=smoothstep(.06,.94,mixVal.x+(grassC.g-.12)*.46);
 float b=smoothstep(.05,.99,mixVal.y);
 vec2 facet=vec2(.78*landP.x+.62*landP.z,landP.y+.18*landP.z);
 vec3 grain=texture2D(cliffTex,facet*.083).rgb;
 stoneC*=.62+grain*2.55;
 vec3 wet=mix(vec3(.28,.43,.41),vec3(1.),smoothstep(-.02,.39,landP.y+radians(9.)*(grain.g-.17)));
 diffuseColor.rgb*=mix(mix(sandC,grassC,a),stoneC,b)*wet;
 float coal=smoothstep(1.23,2.8,vColor.r)*b;
 diffuseColor.rgb+=coal*vec3(2.6,.23,.016)*(.73+.27*sin(2.*movement+landP.x+landP.z*1.6));

 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
 vec3 nrm=mix(mix(texture2D(normalMap,uvw).rgb,texture2D(grassTexN,uvw*.63).rgb,a),texture2D(cliffTexN,uvw*.57).rgb,b)*2.-1.;
 nrm.xy*=normalScale;normal=normalize(tbn*nrm);
 `,
        );
  };
  landMat = land;
  for (let i = -20; i < 20; i++)
    for (let j = -20; j < 20; j++) {
      let x = (i + 0.5) * TILE,
        z = (j + 0.5) * TILE;
      if (coast(x, z) < -TILE * 0.8) continue;
      let t = buildTile(i, j, 6);
      tiles.push({
        i,
        j,
        x,
        z,
        far: t,
        near: null,
        sphere: t.geometry.boundingSphere,
      });
    }
  // Alpine ridges are drawn beyond the explorable coast.
  const farMat = new T.MeshLambertMaterial({
    map: tex.rock,
    vertexColors: true,
    side: T.DoubleSide,
    fog: false,
  });
  let ridge = new T.PlaneGeometry(1, 1, 512, 33),
    pts = ridge.attributes.position,
    colors = [];
  for (let i = 0; i < pts.count; i++) {
    let a = ((i % 513) / 512) * TAU,
      k = 1 - Math.floor(i / 513) / 33,
      u = cos(a),
      v = sin(a),
      r = 472 + k * 63 + noise(k * 4, u * 35 + v * 11) * 23;
    let h =
      -8 +
      k *
        (23 +
          53 * noise(u * 8, v * 8) +
          42 * noise(u * 28, v * 28) +
          21 * noise(u * 90 + k, v * 90 + k) +
          14 * noise(171 * u, 171 * v)) +
      12 * noise(k * 9 + a, v * 70);
    pts.setXYZ(i, u * r, h, v * r);
    ridge.attributes.uv.setXY(i, a * 6 + k, k * 4);
    let snow = smooth(78, 117, h + noise(a * 50, k * 9) * 28);
    let col = new T.Color(0x879ba7).lerp(new T.Color(0xe4f5ff), snow);
    colors.push(...col.toArray());
  }
  ridge.computeVertexNormals();
  ridge.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  farMat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight=mix(outgoingLight,vec3(.51,.71,.85),.53);\n#include <opaque_fragment>",
    );
  };
  let range = mesh(field, ridge, farMat);
  range.castShadow = false;
  Dawn.range(range);
  range.scale.set(2.24, 1.8, 2.24);
  let plane = new T.PlaneGeometry(3000, 3000);
  plane.rotateX(-PI / 2);
  sea = mesh(
    field,
    plane,
    new T.ShaderMaterial({
      uniforms: {
        clock: waterTime,
        waves: { value: tex.sandN },
        depthTex: { value: tex.depthN },
        skyTex: { value: tex.sky },
      },
      vertexShader: `
 varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 pos;uniform float clock,nox,warm;uniform sampler2D waves,skyTex,depthTex;
 void main(){
 vec3 v=normalize(cameraPosition-pos);
 vec2 uv=pos.xz*.022;
 vec2 ripple=texture2D(waves,uv+clock*.006).xy+texture2D(waves,uv.yx*1.9-clock*.009).xy-1.;
 vec3 n=normalize(vec3(ripple.x*.25,1.,ripple.y*.27+.03*sin(pos.z*6.+clock*2.)));
 vec3 r=reflect(-v,n);
 vec3 reflection=texture2D(skyTex,vec2(atan(r.z,r.x)/6.283+.46,.50+asin(abs(r.y))*.318)).rgb;
 float fr=pow(1.-clamp(dot(v,n),0.,1.),3.);
 vec3 c=mix(vec3(.016,.29,.32),reflection,.16+.65*fr)+vec3(1.,.93,.72)*pow(max(0.,dot(r,normalize(vec3(.63,.66,-.48)))),94.)*3.;
 float bed=texture2D(depthTex,(pos.xz+.5)/1920.+.5).r;
 float fringe=smoothstep(.38,.78,bed+.075*ripple.x);
 float surf=1.-smoothstep(.02,.065,abs(bed-.679-.045*sin(clock*2.3+pos.x*.86+pos.z*.46)-ripple.y*.24));
 c=mix(c,vec3(.055,.49,.41),.62*fringe*(1.-fr));
 c+=vec3(.38,.51,.49)*surf*(.65+ripple.x);
 float sparkle=pow(max(0.,dot(r,normalize(vec3(.88,.174,-.44)))),298.);
 c=mix(c,c*vec3(1.14,.58,.37)+vec3(.78,.35,.084)*sparkle,warm);
 c=mix(c,c*vec3(.064,.127,.285)+vec3(.41,.62,.78)*sparkle,nox);
 gl_FragColor=vec4(mix(c,mix(mix(vec3(.55,.76,.86),vec3(.75,.34,.18),warm),vec3(.013,.034,.095),nox),smoothstep(48.,250.,distance(pos,cameraPosition))),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sea.castShadow = false;
}

// 地面は遠くを粗く、近くを細かく作る。細かい区画は歩きながら1枚ずつ用意する。
const TILE = 48,
  tiles = [];
let landMat;
const tints = [
  0xd4efff, 0x9583b1, 0xccdddd, 0x99c798, 0xfff8e9, 0xffcf82, 0x71bcc1,
  0x794847, 0x9483d6,
];
function buildTile(i, j, step) {
  let g = tileMaker(i, j, step),
    r;
  while (!(r = g.next()).done);
  return r.value;
}
function* tileMaker(i, j, step) {
  let n = TILE / step,
    m = n + 3,
    x0 = i * TILE,
    z0 = j * TILE,
    hs = new Float32Array(m * m);
  for (let b = 0; b < m; b++) {
    for (let a = 0; a < m; a++)
      hs[b * m + a] = ground(x0 + (a - 1) * step, z0 + (b - 1) * step);
    yield;
  }
  let g = new T.PlaneGeometry(TILE, TILE, n, n);
  g.rotateX(-PI / 2);
  let p = g.attributes.position,
    normal = g.attributes.normal,
    uv = g.attributes.uv,
    c = new Float32Array(p.count * 3),
    mix = new Float32Array(p.count * 2),
    rgb = new T.Color(),
    tone = new T.Color();
  for (let k = 0; k < p.count; k++) {
    let a = k % (n + 1),
      b = Math.floor(k / (n + 1)),
      q = (b + 1) * m + a + 1,
      x = x0 + a * step,
      z = z0 + b * step,
      h = hs[q],
      dx = (hs[q - 1] - hs[q + 1]) / (2 * step),
      dz = (hs[q - m] - hs[q + m]) / (2 * step),
      l = 1 / Math.hypot(dx, 1, dz);
    normal.setXYZ(k, dx * l, l, dz * l);
    let skirt = step > 1 && (!a || !b || a === n || b === n) ? 1.6 : 0;
    p.setXYZ(k, x, h - skirt, z);
    uv.setXY(k, (x + 0.25 * h) / 3.7, (z + 0.63 * h) / 3.7);
    let gr = turf(x, z, h),
      id = biome(x, z),
      band = smooth(0, 9, regionGap),
      shoreBand = smooth(16, 34, coast(x, z)),
      rock = smooth(0.93, 0.68, l) + smooth(13, 24, h) * 0.57,
      mult = 0.8 + 0.39 * noise(x * 0.28, z * 0.28);
    band *= 0.25 + 0.75 * shoreBand;
    rgb.setHex(0xd2cbbb).lerp(tone.setHex(tints[id]), band);
    if (id === 0) {
      gr *= 1 - band;
      rgb.multiplyScalar(1 + band * 1.55);
      rgb.r *= 1 - 0.53 * band;
      rgb.g *= 1 - 0.32 * band;
      rgb.b *= 1 + 0.38 * band;
    }
    if (id === 7 || id === 1) rock += 0.85 * band;
    if (
      id === 7 &&
      band > 0.9 &&
      Math.abs(noise(x * 0.095, z * 0.095) - 0.5) < 0.027
    )
      rgb.setRGB(3.8, 0.34, 0.05);
    c[k * 3] = rgb.r * mult;
    c[k * 3 + 1] = rgb.g * mult;
    c[k * 3 + 2] = rgb.b * mult;
    mix[k * 2] = gr;
    mix[k * 2 + 1] = rock;
    if (a === n) yield;
  }
  g.setAttribute("color", new T.BufferAttribute(c, 3));
  g.setAttribute("blend", new T.BufferAttribute(mix, 2));
  g.computeBoundingSphere();
  let t = mesh(field, g, landMat);
  t.castShadow = false;
  return t;
}
// 区画づくりは1コマ数ミリ秒ずつ進め、歩行中に画面を止めない。
// 瞬間移動の直後だけ、足元をまとめて作る。
let tileWork = null;
function streamTiles(p, rush) {
  let reach = low ? 62 : 96,
    want = [];
  for (let t of tiles) {
    t.d = Math.max(
      0,
      Math.hypot(
        Math.max(0, Math.abs(p.x - t.x) - TILE / 2),
        Math.max(0, Math.abs(p.z - t.z) - TILE / 2),
      ),
    );
    if (!t.near && t.d < reach) want.push(t);
    if (t.near && t.d > reach + 70) {
      t.near.geometry.dispose();
      field.remove(t.near);
      t.near = null;
    }
    let seen = t.d < 300;
    t.far.visible = seen && !t.near;
    if (t.near) t.near.visible = seen;
  }
  want.sort((a, b) => a.d - b.d);
  if (rush) {
    for (let t of want.filter((t) => t.d < 22)) {
      t.near = buildTile(t.i, t.j, 1);
      t.far.visible = false;
    }
    tileWork = null;
    return;
  }
  if (!tileWork && want.length)
    tileWork = { t: want[0], g: tileMaker(want[0].i, want[0].j, 1) };
  if (!tileWork) return;
  let end = performance.now() + (want[0]?.d < 8 ? 7 : 3.5),
    r;
  do r = tileWork.g.next();
  while (!r.done && performance.now() < end);
  if (r.done) {
    tileWork.t.near = r.value;
    tileWork.t.far.visible = false;
    tileWork = null;
  }
}

let stone,
  wood,
  bark,
  roof,
  roof2,
  plaster,
  metal,
  gold,
  dark,
  cloth,
  leather,
  snow,
  windows,
  lightGlass,
  rawhide,
  steel,
  abyssGlass;
const scenery = [],
  lod = [],
  grassCells = [];
function createMaterials() {
  stone = mat(0xcecbc5, tex.wall);
  wood = mat(0xb28260, tex.wood);
  bark = mat(0x8a7255, tex.bark);
  roof = mat(0x883922, tex.wood);
  roof2 = mat(0x345163, tex.wood);
  plaster = mat(0xffeac3, tex.sand);
  metal = mat(0x384052, null, { metalness: 0.28, roughness: 0.43 });
  gold = mat(0xe5a34c, null, { metalness: 0.42, roughness: 0.31 });
  steel = mat(0xadbfc8, null, { metalness: 0.39, roughness: 0.29 });
  dark = mat(0x201a20);
  cloth = mat(0x204457);
  leather = mat(0x955338, tex.wood);
  rawhide = mat(0xffdfab, tex.hide);
  windows = mat(0xffce74, null, { emissive: 0xf08031, emissiveIntensity: 1.3 });
  abyssGlass = mat(0xe08cff, null, {
    emissive: 0xa01fff,
    emissiveIntensity: 1.5,
  });
  lightGlass = mat(0x98fcff, null, {
    emissive: 0x34cfff,
    emissiveIntensity: 1.4,
  });
}
function foliage(pine, thin, r) {
  let stem = group(),
    leaf = group(),
    h = pine ? 10 : 7;
  rod(stem, bark, [0, -0.5, 0], [0.1, h * 0.64, 0], 0.222, 0.108, thin ? 3 : 7);
  rod(stem, bark, [0.1, h * 0.64, 0], [0.28, h, 0], 0.12, 0.02, 5);
  let sides = pine ? 15 : 11;
  for (let j = 0; j < sides; j++) {
    let t = j / sides,
      a = j * 2.39,
      base = h * (0.24 + t * 0.65),
      l = pine ? (1 - t) * 2.55 + 0.31 : 1.45 + 1.55 * sin(t * PI) + r() * 0.55;
    let x = cos(a) * l,
      z = sin(a) * l,
      y = base + (pine ? 0.12 : 0.55) * l;
    if (!thin)
      rod(
        stem,
        bark,
        [0, base, 0],
        [x * 0.89, y, z * 0.89],
        0.104 * (1 - t) + 0.03,
        0.021,
        4,
      );
    for (let k = 0; k < (thin ? 2 : 7); k++) {
      let q = r(),
        w = (pine ? 1.9 : 2.55) * (0.62 + r() * 0.62) * (thin ? 1.36 : 1),
        px = x * (0.28 + 0.79 * q),
        pz = z * (0.28 + 0.79 * q);
      let o = mesh(
        leaf,
        new T.PlaneGeometry(w, w),
        dark,
        px,
        y + (r() - 0.48) * 1.22,
        pz,
      );
      o.rotation.set(-0.6 - r() * 1.17, a + r() * 3, r() * PI);
    }
  }
  batch(stem);
  batch(leaf);
  let g = leaf.children[0].geometry,
    n = g.attributes.normal,
    p = g.attributes.position,
    cs = [];
  for (let j = 0; j < p.count; j++) {
    let x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j),
      v = V(0.21 * x, 0.8 + 0.08 * (y - 5), 0.21 * z).normalize();
    n.setXYZ(j, v.x, v.y, v.z);
    let s = clamp(0.26 + y * 0.08, 0.36, 1.12);
    cs.push(s, s, s);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  return [stem.children[0].geometry, g];
}
// カメラと自分の間に入った木は透かして、戦っている相手を隠さない。
function seeThrough(s) {
  s.uniforms.sight = sight;
  s.fragmentShader =
    "uniform float sight;\n" +
    s.fragmentShader.replace(
      "#include <alphatest_fragment>",
      `#include <alphatest_fragment>
 float nearAxis=length(vViewPosition.xy*vec2(.62,1.));
 float hole=(1.-smoothstep(1.3,2.7,nearAxis))*(1.-smoothstep(sight-.4,sight+1.6,vViewPosition.z));
 hole=max(hole,1.-smoothstep(.9,2.1,vViewPosition.z));
 if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))<hole*1.02)discard;`,
    );
}
function treeMaterial(key) {
  let m = new T.MeshLambertMaterial({
    map: tex[key],
    side: T.DoubleSide,
    alphaTest: 0.38,
    vertexColors: true,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.windTime = waterTime;
    seeThrough(s);
    s.vertexShader =
      "uniform float windTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 transformed.x+=sin(windTime*1.75+instanceMatrix[3].x*.75+position.z*.35)*max(0.,position.y-2.)*.009;`,
      );
  };
  return m;
}
function addLod(obj, limit, r = 0) {
  if (!obj) return;
  lod.push({
    obj,
    limit,
    sphere: r
      ? new T.Sphere(obj.position.clone(), r)
      : obj.boundingSphere.clone(),
  });
}
// 当たり判定は 24 m の升目ごとに引けるようにする。
const colliderGrid = new Map();
function addCollider(x, z, r) {
  let k = Math.floor(x / 24) + "," + Math.floor(z / 24);
  if (!colliderGrid.has(k)) colliderGrid.set(k, []);
  colliderGrid.get(k).push([x, z, r]);
}
function createWoods() {
  let r = seed(892),
    rocks = new T.DodecahedronGeometry(1, 1),
    p = rocks.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      s = 0.81 + 0.39 * noise(x * 2 + z, y * 4);
    p.setXYZ(i, x * s, y * s, z * s);
  }
  rocks.computeVertexNormals();
  let rockMat = mat(0xd8dce0, tex.rock, { normalMap: tex.rockN });
  rockMat.onBeforeCompile = seeThrough;
  treeKinds = [0, 1, 2].map((i) => [
    foliage(i === 2, false, r),
    foliage(i === 2, true, r),
    treeMaterial(["oak", "ash", "pine"][i]),
  ]);
  rockKind = [rocks, rockMat];
  treeBark = bark.clone();
  treeBark.onBeforeCompile = seeThrough;
  const cells = new Map();
  function cell(x, z) {
    let i = Math.floor(x / 54),
      j = Math.floor(z / 54),
      k = i + "," + j;
    if (!cells.has(k)) {
      let c = {
        x: (i + 0.5) * 54,
        z: (j + 0.5) * 54,
        rows: [[], [], [], []],
        parts: null,
      };
      cells.set(k, c);
      woods.push(c);
    }
    return cells.get(k).rows;
  }
  function plant(x, z, size, kind) {
    if (
      Math.abs(x * 0.791 + z * 0.612) < 2.4 &&
      z < -6 &&
      z > -30 &&
      ground(x - 5, z) > 0.25
    )
      x -= 5;
    let y = ground(x, z),
      id = biome(x, z);
    let tint =
      id === 0
        ? 0xb7cfe1
        : id === 7
          ? 0x894328
          : id === 8
            ? 0x8e94c7
            : kind === 2
              ? 0x739b66
              : [0xc6c864, 0x95b864, 0x96a75c, 0xdac577, 0xa8c271][
                  Math.floor(r() * 5)
                ];
    cell(x, z)[kind].push([
      x,
      y - 0.16,
      z,
      size,
      size * (0.89 + r() * 0.28),
      size,
      TAU * r(),
      tint,
    ]);
    addCollider(x, z, 0.2 + 0.23 * size);
  }
  // 道、家、入口、部族の野営地には木や岩を置かない。
  const clear = [
    ...hubs.map((h) => [h.x, h.z, 12]),
    ...beacons.map((b) => [b.bx, b.bz, 12]),
    ...gates.map((g) => [g.x, g.z, 7]),
    ...houses.map((h) => [wx(h.x), wz(h.y), 5.5]),
    ...zones.flatMap((z) =>
      territory(z)
        .filter((t) => t.kind === "tribe")
        .map((t) => [wx(z.x + t.x), wz(z.y + t.y), 6.5]),
    ),
  ];
  const blocked = (x, z) =>
    clear.some(([a, b, d]) => (a - x) ** 2 + (b - z) ** 2 < d * d);
  for (let i = 0; i < 85000; i++) {
    let x = (r() - 0.5) * 1880,
      z = (r() - 0.5) * 1880,
      a = r(),
      b = r(),
      c = coast(x, z);
    if (c < 14) continue;
    let y = ground(x, z),
      id = biome(x, z),
      den = noise(x * 0.042, z * 0.042);
    if (y < 0.16 || blocked(x, z) || road(x, z) < 2.6) continue;
    if (
      a > 0.3 &&
      c > 26 &&
      den > (id === 3 ? 0.3 : 0.44) &&
      ![1, 5, 7].includes(id)
    ) {
      plant(
        x,
        z,
        0.49 + r() * 0.74,
        id === 0 || id === 2 || r() < 0.22 ? 2 : r() > 0.49 ? 0 : 1,
      );
    } else {
      let s = (0.19 + Math.pow(b, 3) * 3.45) * (id === 7 ? 1.55 : 1);
      cell(x, z)[3].push([
        x,
        y - 0.2 * s,
        z,
        s * (0.7 + r()),
        s * 0.91,
        s,
        TAU * r(),
        id === 0 ? 0xd7edff : id === 7 ? 0x58393d : 0xaaaca4,
        r() * 0.85,
      ]);
      if (s > 0.5) addCollider(x, z, s * 0.76);
    }
  }
  for (let [x, z, s, k] of [
    [4, 7, 1, 0],
    [14, 7, 1.26, 0],
    [21, 5, 0.84, 2],
    [-13, 7, 1.05, 0],
    [-5, -6, 0.7, 2],
    [32, 8, 1.32, 0],
  ])
    if (!blocked(x, z) || Math.hypot(x, z) < 12) plant(x, z, s, k);
  // Short grass, foxtails and coloured wildflowers in a moving ring of patches.
  let grassMat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  grassMat.onBeforeCompile = (s) => {
    s.uniforms.wt = waterTime;
    s.vertexShader =
      "uniform float wt;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.x+=color.g*.135*sin(wt*2.+position.x*.43+position.z*.42);",
      );
  };
  for (let i = 0; i < 25; i++) {
    let g = new T.BufferGeometry(),
      o = mesh(field, g, grassMat);
    o.castShadow = false;
    grassCells.push(o);
  }
  let shingle = new Map();
  for (let i = 0; i < 4200; i++) {
    let x = (r() - 0.5) * 160,
      z = (r() - 0.5) * 106,
      y = ground(x, z),
      s = 0.019 + r() ** 4 * 0.19;
    let key = Math.floor(x / 16) + "," + Math.floor(z / 16);
    if (!shingle.has(key)) shingle.set(key, []);
    if (y > 0)
      shingle
        .get(key)
        .push([x, y, z, s, s * 0.5, s * 0.8, r() * TAU, 0xaaa698]);
  }
  let pebble = new T.IcosahedronGeometry(1, 0);
  for (let list of shingle.values())
    addLod(instanced(field, pebble, rockMat, list, false), 27);
}
const woods = [];
let treeKinds, rockKind, treeBark;
function raiseWood(c) {
  let parts = [];
  for (let k = 0; k < 3; k++) {
    let [hd, lo, m] = treeKinds[k],
      list = c.rows[k];
    if (!list.length) continue;
    let near = [
        instanced(field, hd[0], treeBark, list),
        instanced(field, hd[1], m, list),
      ],
      far = [
        instanced(field, lo[0], treeBark, list, false),
        instanced(field, lo[1], m, list, false),
      ];
    parts.push({ near, far, sphere: near[1].boundingSphere });
  }
  let rock = instanced(field, ...rockKind, c.rows[3]);
  if (rock) parts.push({ obj: rock, limit: 158, sphere: rock.boundingSphere });
  return parts;
}
// 木と岩も、近づいた区画だけを1コマに1つずつ用意する。
function streamWoods(p, rush) {
  let reach = low ? 100 : 165,
    budget = rush ? 12 : 1,
    want = [];
  for (let c of woods) {
    let d = Math.hypot(p.x - c.x, p.z - c.z);
    if (!c.parts) {
      if (d < reach) want.push([d, c]);
      continue;
    }
    if (d > reach + 60) {
      for (let q of c.parts)
        for (let o of q.obj ? [q.obj] : [...q.near, ...q.far]) {
          field.remove(o);
          o.dispose();
        }
      c.parts = null;
      continue;
    }
    for (let q of c.parts) showPart(q, p);
  }
  want.sort((a, b) => a[0] - b[0]);
  for (let [, c] of want.slice(0, budget)) {
    c.parts = raiseWood(c);
    for (let q of c.parts) showPart(q, p);
  }
}
function showPart(q, p) {
  let d = q.sphere.distanceToPoint(p);
  if (q.obj) {
    q.obj.visible = d < q.limit * (low ? 0.52 : 1);
    return;
  }
  let near = d < (low ? 2 : 14),
    far = !near && d < (low ? 76 : 138);
  for (let o of q.near) o.visible = near;
  for (let o of q.far) o.visible = far;
}
function patches(x, z, rush) {
  let ix = Math.floor(x / 12),
    iz = Math.floor(z / 12);
  let required = new Set(),
    reuse = [],
    budget = rush ? 25 : 1;
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) required.add([ix + i, iz + j, low].join(","));
  for (let o of grassCells) if (!required.delete(o.name)) reuse.push(o);
  for (let cell of required) {
    if (budget-- <= 0) break;
    let [a, b] = cell.split(",").map(Number),
      r = seed(a * 441114 + b * 14847 + 31234),
      o = reuse.pop();
    o.name = cell;
    let positions = [],
      colors = [];
    for (let i = 0; i < (low ? 195 : 690); i++) {
      let x = (a + r()) * 12,
        z = (b + r()) * 12,
        y = ground(x, z),
        amt = turf(x, z, y);
      if (r() > amt || y < 0.02) continue;
      let id = biome(x, z),
        h = (0.13 + r() * 0.34) * (0.36 + noise(x * 0.8, z * 0.8)),
        ang = r() * TAU;
      let col =
        id === 0
          ? [0.49, 0.68, 0.71]
          : id === 8
            ? [0.32, 0.24, 0.44]
            : r() > 0.72
              ? [0.64, 0.57, 0.12]
              : [0.21 + r() * 0.21, 0.35 + r() * 0.21, 0.028];
      for (let j = 0; j < (low ? 4 : 7); j++) {
        let t = ang + j * 2.4,
          l = h * (0.33 + r()),
          u = x + sin(t) * 0.12,
          v = z + cos(t) * 0.12,
          w = 0.008 + r() * 0.012,
          dx = cos(t) * w,
          dz = sin(t) * w;
        positions.push(
          u - dx,
          y - 0.085,
          v - dz,
          u + dx,
          y - 0.085,
          v + dz,
          u + 0.13 * sin(t),
          y + l,
          v - 0.13 * cos(t),
        );
        colors.push(0.042, 0.065, 0.019, 0.058, 0.086, 0.017, ...col);
      }
      if (r() < 0.095 + 0.24 * smooth(0.56, 0.75, noise(x * 0.24, z * 0.26))) {
        let q =
          id === 8 || noise(x * 0.17, z * 0.17) > 0.64
            ? [0.61, 0.42, 1]
            : r() < 0.48
              ? [1, 0.68, 0.1]
              : [0.98, 0.96, 0.93];
        for (let j = 0; j < 4; j++) {
          let t = j * 1.57;
          positions.push(
            x,
            y + h,
            z,
            x + 0.085 * cos(t),
            y + h + 0.06,
            z + 0.085 * sin(t),
            x - 0.052 * sin(t),
            y + h + 0.02,
            z + 0.052 * cos(t),
          );
          colors.push(1, 0.55, 0.15, ...q, ...q);
        }
      }
    }
    o.geometry.dispose();
    let g = (o.geometry = new T.BufferGeometry());
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    o.visible = positions.length > 0;
  }
}

function house(x, z, blue, kind) {
  let root = group(field, x, ground(x, z) - 0.12, z);
  let covering = blue ? roof2 : roof;
  box(root, stone, 0, 0.18, 0, 4.98, 1.22, 3.25);
  box(root, plaster, 0, 1.75, 0, 4.85, 2.48, 3.19);
  for (let x of [-2.39, -0.6, 0.6, 2.39])
    box(root, wood, x, 1.61, 1.61, 0.156, 3.12, 0.21);
  for (let y of [0.69, 2.76, 3]) box(root, wood, 0, y, 1.64, 5.03, 0.14, 0.21);
  box(root, wood, 0, 1.2, 1.64, 1.14, 2.39, 0.115);
  for (let j of [-1, 1]) {
    let xx = 1.5 * j;
    box(root, dark, xx, 1.67, 1.62, 1.04, 1.26, 0.14);
    box(root, windows, xx, 1.67, 1.71, 0.82, 1.05, 0.06);
    for (let y of [1.23, 1.66, 2.12])
      box(root, wood, xx, y, 1.77, 0.94, 0.065, 0.09);
    box(root, wood, xx, 1.67, 1.75, 0.067, 1.08, 0.09);
    for (let k = 0; k < 10; k++)
      box(
        root,
        covering,
        0,
        4.32 - k * 0.164,
        j * (k * 0.241),
        5.97,
        0.19,
        0.39,
      ).rotation.x = j * 0.615;
  }
  box(root, wood, 0, 4.3, 0, 6.03, 0.26, 0.29);
  box(root, stone, -1.68, 3.84, -0.71, 0.64, 2.6, 0.74);
  for (let k = 0; k < 4; k++)
    box(root, wood, 0, 3.16 + k * 0.29, 0, 4.85, 0.32, 3 - 0.78 * k);
  // 看板。武器屋は剣、競売所は金貨、道具屋は瓶。
  if (!blue) {
    let sign = group(root, 0, 2.5, 2.05);
    rod(root, wood, [0, 2.86, 1.6], [0, 2.86, 2.4], 0.04);
    box(sign, wood, 0, 0, 0, 0.92, 0.62, 0.08);
    if (kind === "smith") {
      rod(sign, steel, [-0.22, -0.2, 0.07], [0.24, 0.22, 0.07], 0.045, 0.01, 4);
      rod(sign, gold, [-0.2, -0.04, 0.07], [-0.05, -0.2, 0.07], 0.025);
    } else if (kind === "auction") {
      for (let i = 0; i < 3; i++)
        rod(
          sign,
          gold,
          [(i - 1) * 0.2, i === 1 ? 0.08 : -0.08, 0.05],
          [(i - 1) * 0.2, i === 1 ? 0.08 : -0.08, 0.1],
          0.14,
          0.14,
          14,
        );
    } else {
      oval(sign, lightGlass, 0, -0.06, 0.06, 0.15, 0.15, 0.06);
      rod(sign, rawhide, [0, 0.06, 0.06], [0, 0.22, 0.06], 0.05);
    }
    batch(sign);
  }
  if (blue) {
    rod(root, roof2, [1.42, 2, -0.25], [1.42, 5.4, -0.25], 0.8, 0.73, 8);
    rod(root, roof2, [1.42, 5.4, -0.25], [1.42, 8.4, -0.25], 1.11, 0.035);
    oval(root, gold, 1.42, 8.46, -0.25, 0.14, 0.22, 0.14);
  }
  batch(root);
}
function runeGate(x, z, abyss) {
  let g = group(field, x, ground(x, z), z);
  if (abyss) g.scale.set(1.35, 1.35, 1.35);
  let style = mat(0x726d6e, tex.rock);
  for (let d of [-1, 1])
    for (let i = 0; i < 5; i++)
      box(g, style, 1.57 * d, 0.26 + i * 0.55, 0, 0.64, 0.54, 0.84);
  for (let j = 0; j < 13; j++) {
    let t = (PI * (j + 0.5)) / 13;
    box(
      g,
      style,
      1.58 * cos(t),
      2.75 + 1.58 * sin(t),
      0,
      0.665,
      0.376,
      0.85,
    ).rotation.z = t;
  }
  box(g, dark, 0, 1.25, -0.05, 2.67, 2.75, 0.28);
  oval(g, dark, 0, 2.53, 0, 1.31, 1.55, 0.18);
  part(g, gems, abyss ? abyssGlass : lightGlass, 0, 2, 0.3, 0.19, 0.65, 0.21);
  if (abyss)
    for (let d of [-1, 1])
      for (let i = 0; i < 3; i++)
        part(
          g,
          gems,
          abyssGlass,
          d * (2.6 + i * 0.5),
          0.5 + i * 0.2,
          0.4 - i * 0.6,
          0.26,
          0.9 + i * 0.35,
          0.26,
        );
  batch(g);
  addLod(g, 120, 6);
}
function settlement() {
  for (let h of houses) house(wx(h.x), wz(h.y), h.act === "job", h.act);
  for (let g of gates) runeGate(g.x, g.z, gates.indexOf(g) > 8);
  // Ruined citadel on the opposite headland
  let x = 94,
    z = -92,
    y = ground(x, z),
    r = seed(53),
    city = group(field, x, y, z);
  const block = tex.wall.clone();
  block.repeat.set(8, 6);
  const castleWall = mat(0xd8d8db, block);
  for (let j = 0; j < 25; j++) {
    let t = j * 2.4,
      u = cos(t) * 16,
      v = sin(t) * 16;
    part(
      city,
      new T.DodecahedronGeometry(1, 1),
      stone,
      u,
      -12 + r() * 3,
      v,
      5 + r() * 5,
      13 + r() * 3,
      5 + r() * 5,
    );
  }
  for (let i = 0; i < 18; i++) {
    let t = i * 2.39,
      l = 5 + Math.sqrt(i) * 2.42,
      u = cos(t) * l,
      v = sin(t) * l,
      b = 1.4 + r() * 2.4,
      h = 7 + r() * 13 - l * 0.42;
    rod(city, castleWall, [u, -16, v], [u, h, v], b * 1.21, b, 9);
    rod(city, roof2, [u, h, v], [u, h + b * 2.35, v], b * 1.16, 0.05, 9);
    rod(
      city,
      castleWall,
      [u, h - 1, v],
      [u, h - 0.51, v],
      b * 1.11,
      b * 1.11,
      9,
    );
    if (i % 3 === 1)
      box(city, castleWall, u, h * 0.5 - 4, v, b * 3, h + 8, b * 3);
  }
  rod(city, castleWall, [0, -20, 0], [0, 22, 0], 5, 3.4, 8);
  rod(city, roof2, [0, 22, 0], [0, 30, 0], 4, 0.05, 8);
  batch(city);
  addCollider(x, z, 18.4);
  let dock = group(field, -0.8, 0, -4);
  for (let i = 0; i < 27; i++)
    box(dock, wood, 0, 0.79, -i * 0.42, 2.25, 0.155, 0.403);
  for (let d of [-1, 1])
    for (let i = 0; i < 5; i++)
      rod(
        dock,
        bark,
        [1.1 * d, -2, -i * 2.61],
        [1.1 * d, 1.26, -i * 2.61],
        0.103,
        0.12,
      );
  for (let [x, z, w, l, h] of shoreSteps) {
    box(dock, stone, x + 0.8, h - 0.63, z + 4, w, 1.26, l);
    box(dock, wood, x + 0.8, h - 0.04, z + 4, w + 0.014, 0.08, l + 0.006);
  }
  batch(dock);
  // 桟橋の灯籠、縄の手すりと水辺の葦
  const rim = group(field, -0.8, 0, -4);
  for (let d of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 5; k++) {
        let tie = (v) => [d * 1.1, 1.15 - 0.18 * sin(v * PI), -(j + v) * 2.61];
        rod(rim, rawhide, tie(k / 5), tie((k + 1) / 5), 0.018);
      }
    for (let z of [0, -10.44]) {
      box(rim, metal, d * 1.1, 1.3, z, 0.27, 0.08, 0.27);
      box(rim, windows, d * 1.1, 1.48, z, 0.18, 0.29, 0.18);
      rod(rim, metal, [d * 1.1, 1.63, z], [d * 1.1, 1.81, z], 0.24, 0.04, 4);
    }
  }
  let moss = mat(0x778239),
    reed = mat(0xa17e46);
  for (let i = 0; i < 630; i++) {
    let u = r() * 56 - 8,
      v = r() * -26,
      w = ground(u, v);
    if (
      w < -0.38 ||
      w > 0.34 ||
      Math.abs(u + 0.8) < 2 ||
      noise(u * 0.37, v * 0.37) < 0.46
    )
      continue;
    for (let j = 0; j < 8; j++) {
      let a = u + r() * 0.49,
        b = v + r() * 0.47,
        h = 0.28 + r() * 0.68;
      rod(
        rim,
        moss,
        [a + 0.8, w - 0.21, b + 4],
        [a + 0.63 + r() * 0.33, w + h, b + 4.15],
        0.029,
        0.002,
        4,
      );
      if (j === 0)
        rod(
          rim,
          reed,
          [a + 0.8, w - 0.15, b + 4],
          [a + 0.8, w + 1.02, b + 4],
          0.019,
          0.035,
          5,
        );
    }
  }
  batch(rim);
  addLod(rim, 92, 39);
}
let treasure, fireLight, bossLight, weather, flakes;
function atmosphere() {
  let pos = [],
    r = seed(421);
  for (let i = 0; i < 1350; i++)
    pos.push((r() - 0.5) * 31, r() * 19 - 6, (r() - 0.5) * 31);
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  flakes = new T.PointsMaterial({
    size: 0.082,
    color: 0xd6f6ff,
    map: glowMap,
    opacity: 0.87,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  weather = new T.Points(g, flakes);
  field.add(weather);
  fireLight = new T.PointLight(0xff9f59, 13, 8);
  bossLight = new T.PointLight(0xffe2bd, 60, 22);
  vault.add(fireLight, bossLight);
}
function updateWeather(p, t, inside, id) {
  weather.visible = !inside && [0, 1, 2, 7, 8].includes(id);
  if (inside) {
    fireLight.position.set(p.x + 1.1, 2.43, p.z - 1.02);
    fireLight.intensity = 18 + 2.1 * sin(t * 4.12);
    // ボスの足元を照らして、姿を見分けやすくする。
    bossLight.visible = !!bossNow && infoHP(bossNow) > 0;
    if (bossNow) {
      bossLight.position.set(bossNow.x / U + 1.5, 4.6, bossNow.y / U + 4);
      bossLight.intensity = bossNow.awake ? 95 : 60;
    }
  }
  if (!weather.visible) return;
  let ice = id === 0,
    fire = id === 7;
  flakes.color.setHex(ice ? 0xe5f7ff : fire ? 0xff8936 : 0x97bbff);
  flakes.size = ice ? 0.105 : fire ? 0.067 : 0.042;
  weather.position.set(p.x, 0, p.z);
  let pos = weather.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(
      i,
      p.y -
        3 +
        ((((i * 14.489 + (ice ? -1 : 1) * t * (0.75 + (i % 5) * 0.19)) % 16) +
          16) %
          16),
    );
  pos.needsUpdate = true;
  weather.frustumCulled = false;
}
// 部族の野営地。天幕、焚き火、旗。
function camps() {
  for (let z of zones) {
    let hide = mat(z.tint, tex.hide),
      flag = mat(0x8c2330, null, { side: T.DoubleSide });
    hide.color.lerp(new T.Color(0xc8a988), 0.45);
    for (let t of territory(z)) {
      if (t.kind !== "tribe") continue;
      let x = wx(z.x + t.x),
        y0 = wz(z.y + t.y),
        g = group(field, x, ground(x, y0), y0);
      for (let i = 0; i < 3; i++) {
        let a = 0.6 + i * 2.1,
          u = cos(a) * 4.3,
          v = sin(a) * 4.3,
          h = ground(x + u, y0 + v) - g.position.y;
        rod(g, hide, [u, h - 0.2, v], [u, h + 2.2, v], 1.45, 0.08, 7);
        for (let k = 0; k < 3; k++)
          rod(
            g,
            wood,
            [u, h + 1.9, v],
            [u + cos(k * 2.1) * 0.34, h + 2.7, v + sin(k * 2.1) * 0.34],
            0.03,
          );
        oval(g, dark, u * 0.71, h + 0.5, v * 0.71, 0.36, 0.66, 0.36);
      }
      for (let k = 0; k < 5; k++)
        rod(
          g,
          bark,
          [cos(k * 1.26) * 0.52, 0.03, sin(k * 1.26) * 0.52],
          [0, 0.42, 0],
          0.07,
        );
      part(g, gems, windows, 0, 0.4, 0, 0.25, 0.48, 0.25);
      rod(g, wood, [1.7, -0.2, -2.6], [1.7, 3.4, -2.6], 0.05);
      box(g, flag, 2.2, 2.85, -2.6, 0.95, 0.8, 0.03);
      batch(g);
      addLod(g, 90, 6);
    }
  }
  let lava = mesh(
    field,
    new T.CircleGeometry(17, 40).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xff6a22 }),
    crater.x,
    ground(crater.x, crater.z) + 2.6,
    crater.z,
  );
  lava.castShadow = false;
  addLod(lava, 260, 0.1);
}
function catacomb() {
  let floor = tex.wall.clone();
  floor.repeat.set(5, 6);
  let f = mat(0x958b9b, floor),
    rooms = crypt.rooms.map((r) => r.map((v) => v / U));
  for (let [a, b, c, d] of rooms)
    box(vault, f, (a + c) / 2, -0.18, (b + d) / 2, c - a + 1, 0.36, d - b + 1);
  const wallX = (x, a, b) => {
      let n = Math.max(1, Math.round((b - a) / 9));
      for (let i = 0; i < n; i++)
        box(
          vault,
          f,
          x,
          5,
          a + ((b - a) * (i + 0.5)) / n,
          1,
          10,
          (b - a) / n + 0.02,
        );
    },
    wallZ = (z, a, b) => {
      let n = Math.max(1, Math.round((b - a) / 9));
      for (let i = 0; i < n; i++)
        box(
          vault,
          f,
          a + ((b - a) * (i + 0.5)) / n,
          5,
          z,
          (b - a) / n + 0.02,
          10,
          1,
        );
    };
  let [hall, pass, room, way] = rooms;
  wallZ(hall[1] - 0.5, hall[0] - 1, hall[2] + 1);
  wallZ(hall[3] + 0.1, hall[0] - 1, pass[0]);
  wallZ(hall[3] + 0.1, pass[2], hall[2] + 1);
  wallZ(room[1] - 0.1, room[0] - 1, pass[0]);
  wallZ(room[1] - 0.1, pass[2], room[2] + 1);
  wallZ(room[3] + 0.1, room[0] - 1, way[0]);
  wallZ(room[3] + 0.1, way[2], room[2] + 1);
  wallZ(way[3] + 0.5, way[0] - 1, way[2] + 1);
  for (let [a, b, c, d] of rooms) {
    wallX(a - 0.5, b, d);
    wallX(c + 0.5, b, d);
    for (let z = b + 2.4; z < d - 0.8; z += 5.4)
      for (let [x, s] of [
        [a, 1],
        [c, -1],
      ]) {
        rod(vault, stone, [x, 0, z], [x, 9, z], 0.82, 0.5);
        for (let y of [0.34, 4.15, 8])
          box(vault, metal, x, y, z, 1.6, 0.3, 1.6);
        oval(vault, windows, x + s * 0.92, 2.8, z, 0.16, 0.47, 0.16);
      }
  }
  for (let y of [1.1, 1.55, 2.1])
    box(vault, lightGlass, 18, y, way[3] - 0.1, 2.7, 0.055, 0.26);
  let len = way[3] - hall[3];
  box(vault, cloth, 18, 0.01, hall[3] + len / 2, 4.6, 0.02, len);
  for (let x of [15.8, 20.2])
    box(vault, gold, x, 0.04, hall[3] + len / 2, 0.053, 0.01, len);
  // 大広間の床の紋章
  for (let r of [4.2, 9.4])
    for (let i = 0; i < 48; i++) {
      let a = (i / 48) * TAU;
      box(
        vault,
        gold,
        18 + cos(a) * r,
        0.015,
        17.2 + sin(a) * r,
        0.07,
        0.03,
        (r * TAU) / 48 + 0.02,
      ).rotation.y = -a;
    }
  batch(vault);
  treasure = group(vault, crypt.chest.x / U, 0, crypt.chest.y / U);
  box(treasure, rawhide, 0, 0.38, 0, 1.52, 0.76, 0.94);
  for (let x of [-0.61, 0.61])
    box(treasure, gold, x, 0.41, 0, 0.17, 0.84, 0.99);
  box(treasure, gold, 0, 0.64, 0, 1.56, 0.11, 1.03);
  oval(treasure, lightGlass, 0, 0.51, 0.55, 0.114, 0.132, 0.054);
}

// Elliptic cross sections define fitted garments, armour and folded fabric.
function form(p, m, rows, pleats = 0, steps = 28) {
  let pts = [],
    uv = [],
    idx = [];
  rows.forEach(([y, rx, rz, dz = 0], i) => {
    for (let j = 0; j <= steps; j++) {
      let a = (j / steps) * TAU,
        f =
          1 +
          pleats * (0.66 * cos(a * 8 + i * 0.4) + 0.34 * sin(13 * a + i * 0.5));
      pts.push(
        rx * sin(a) * f,
        y + pleats * 0.045 * sin(7 * a),
        dz + rz * cos(a) * f,
      );
      uv.push(j / steps, i / (rows.length - 1));
      let k = i * (steps + 1) + j;
      if (i && j)
        idx.push(k - steps - 2, k - steps - 1, k, k - steps - 2, k, k - 1);
    }
  });
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(p, g, m);
}
const palette = [
  0x28516b, 0x533064, 0x243443, 0x245043, 0xe7d6b5, 0x772d28, 0x2d4468,
  0x543350, 0x215559, 0x8c5732,
];
function humanoid(role = "hero", type = 0) {
  let root = group(scene),
    player = role === "hero",
    elder = role === "elder",
    gob = role === "foe",
    look = gob ? type : {},
    rig = group(root, 0, 0.95, 0);
  rig.name = "rig";
  let plate = gob
    ? Sculpt.finish(look.armor, Sculpt.bronze)
    : player
      ? metal
      : Sculpt.finish(Sculpt.liveries[role], 1);
  let fabric = mat(
    gob
      ? look.cloth
      : player
        ? palette[type] || palette[0]
        : Sculpt.liveries[role],
  );
  fabric.userData.layer = 8;
  let skin = mat(
      gob
        ? look.skin
        : role === "smith"
          ? 0xab6848
          : role === "shop"
            ? 0xe3a982
            : 0xcd9068,
    ),
    edge = mat(gob ? look.cloth : elder ? 0xa99778 : 0x8c2330),
    limbs = [];
  let double = mat(gob ? look.under : 0x2e3341, null, { side: T.DoubleSide });
  form(
    rig,
    double,
    [
      [-0.12, 0.19, 0.142],
      [0.06, 0.158, 0.11],
      [0.24, 0.172, 0.127],
      [0.392, 0.241, 0.152],
      [0.48, 0.217, 0.13],
      [0.532, 0.113, 0.097],
      [0.54, 0.05, 0.06],
    ],
    0.038,
  );
  form(
    rig,
    fabric,
    [
      [-0.28, 0.244, 0.177, -0.025],
      [-0.19, 0.21, 0.17],
      [-0.07, 0.176, 0.141],
      [0.08, 0.162, 0.121],
    ],
    0.071,
  );
  form(rig, rawhide, [
    [-0.023, 0.194, 0.158],
    [0.076, 0.183, 0.141],
  ]);
  box(rig, gold, 0, 0.031, 0.152, 0.093, 0.076, 0.022);
  box(rig, dark, 0, 0.031, 0.167, 0.065, 0.042, 0.009);
  rod(rig, skin, [0, 0.466, 0], [0, 0.663, 0.015], 0.093, 0.084);
  let head = group(rig, 0, 0.644, 0.02);
  head.name = "head";
  skin.userData.layer = 9;
  Sculpt.face(head, skin, role, look);
  Sculpt.torso(rig, head, role, look, plate, fabric);
  if (player) {
    // Open cowl with a deep fold at the nape.
    let hood = mat(0x374e6a, null, {
      side: T.DoubleSide,
      bumpMap: tex.hide,
      bumpScale: 0.013,
    });
    hood.userData.layer = 8;
    edge.userData.layer = 8;
    Sculpt.hood(head, hood);
    form(
      head,
      hood,
      [
        [0.106, 0.154, 0.188, 0],
        [0.155, 0.142, 0.162, -0.016],
        [0.2, 0.1, 0.128, -0.025],
        [0.23, 0.049, 0.071, -0.031],
        [0.237, 0.002, 0.003, -0.03],
      ],
      0.053,
    );
    for (let i = 0; i < 3; i++) {
      let band = mesh(
        rig,
        new T.TorusGeometry(0.162 - i * 0.009, 0.045, 8, 36),
        edge,
        0,
        0.49 + i * 0.039,
        0,
      );
      band.rotation.x = PI / 2 + 0.17;
      band.rotation.y = 0.09 * i;
      band.scale.x = 1.17;
    }
    // Travel cloak with woven edging, leather baldric, brass fittings.
    let cloak = group(rig, 0, 0.46, -0.055),
      cols = 30,
      rows = 26,
      clothG = new T.PlaneGeometry(1, 1, cols, rows),
      p = clothG.attributes.position,
      colors = [];
    for (let k = 0; k < p.count; k++) {
      let u = p.getX(k) * 2,
        v = 0.5 - p.getY(k),
        fold = 0.038 * sin(12 * u + v * 0.84) + 0.013 * cos(20 * u - v);
      p.setXYZ(
        k,
        u * (0.208 + 0.147 * v),
        -v * (0.985 - 0.14 * u * u + 0.045 * cos(u * 7)),
        -0.127 -
          0.246 * v -
          0.065 * sin(v * PI) +
          u * u * 0.117 +
          fold * (0.4 + 0.6 * v),
      );
      let col = new T.Color(
        k % (cols + 1) === 1 ||
          k % (cols + 1) === cols - 1 ||
          Math.floor(k / (cols + 1)) === rows - 1
          ? 0xe3a34c
          : 0xffffff,
      );
      colors.push(...col.toArray());
    }
    clothG.computeVertexNormals();
    clothG.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    let cape = mat(palette[type] || palette[0], null, {
      side: T.DoubleSide,
      vertexColors: true,
      bumpMap: tex.hide,
      bumpScale: 0.014,
    });
    Dawn.dress(rig, head, cape);
    mesh(cloak, clothG, cape);
    root.userData.cloak = cloak;
    for (let d of [-1, 1]) {
      rod(cloak, gold, [0, -0.195, -0.263], [d * 0.09, -0.31, -0.281], 0.006);
      rod(cloak, gold, [d * 0.09, -0.31, -0.281], [0, -0.484, -0.34], 0.006);
    }
    part(cloak, gems, gold, 0, -0.316, -0.3, 0.031, 0.088, 0.017);
    let sling = box(rig, rawhide, 0, 0.245, -0.249, 0.062, 0.629, 0.027);
    sling.rotation.z = -0.62;
    sling.rotation.x = 0.16;
    for (let k = 0; k < 3; k++)
      oval(
        rig,
        gold,
        0.119 - k * 0.033,
        0.411 - k * 0.047,
        -0.241,
        0.009,
        0.009,
        0.009,
      );
    let sat = group(rig, -0.179, 0.028, -0.276);
    sat.rotation.z = -0.24;
    box(sat, rawhide, 0, 0, 0, 0.204, 0.177, 0.09);
    box(sat, leather, 0, 0.039, -0.052, 0.212, 0.104, 0.024);
    box(sat, gold, 0, -0.007, -0.073, 0.033, 0.04, 0.013);
    let spare = group(rig, -0.192, 0.254, -0.2);
    spare.rotation.z = 0.54;
    rod(spare, rawhide, [0, -0.62, 0], [0, 0.212, 0], 0.037, 0.052, 10);
    rod(spare, gold, [0, 0.191, 0], [0, 0.257, 0], 0.061, 0.062, 12);
    rod(spare, steel, [-0.167, 0.274, 0], [0.167, 0.274, 0], 0.022, 0.021, 8);
    rod(spare, rawhide, [0, 0.275, 0], [0, 0.551, 0], 0.026);
    for (let n = 0; n < 6; n++)
      rod(
        spare,
        gold,
        [0, 0.293 + n * 0.043, 0],
        [0, 0.3 + n * 0.043, 0],
        0.027,
      );
    oval(spare, gold, 0, 0.572, 0, 0.042, 0.057, 0.043);
    batch(spare);
    let roll = group(rig, 0, 0.369, -0.218);
    roll.rotation.z = 0.125;
    rod(roll, leather, [-0.195, 0, 0], [0.195, 0, 0], 0.069, 0.069, 24);
    for (let x of [-0.132, 0.132])
      rod(
        roll,
        rawhide,
        [x - 0.021, 0, 0],
        [x + 0.021, 0, 0],
        0.074,
        0.074,
        18,
      );
  } else if (gob) foeHelm(head, rig, look, plate, fabric);
  for (let d of [-1, 1]) {
    let hip = group(rig, 0.096 * d, -0.014, 0),
      knee = group(hip, 0, -0.445, 0.014);
    hip.name = "hip" + d;
    knee.name = "knee" + d;
    rod(hip, double, [0, 0, 0], [0.021 * d, -0.457, 0.014], 0.101, 0.069, 10);
    oval(knee, plate, 0, 0, 0.034, 0.085, 0.105, 0.078);
    rod(knee, rawhide, [0, -0.032, 0], [0, -0.418, -0.028], 0.097, 0.062, 12);
    rod(knee, leather, [0, -0.071, 0], [0, -0.14, -0.003], 0.105, 0.095);
    let foot = player ? group(knee, 0, -0.407, 0) : null;
    if (player) knee.position.z = 0;
    oval(
      foot || knee,
      dark,
      0,
      player ? -0.015 : -0.422,
      0.032,
      0.078,
      0.065,
      0.144,
    );
    let arm = group(rig, 0.225 * d, 0.41, 0),
      elbow = group(arm, d * 0.074, -0.295, 0.019);
    arm.name = "arm" + d;
    elbow.name = "elbow" + d;
    rod(
      arm,
      gob || player ? skin : fabric,
      [0, 0, 0],
      [0.074 * d, -0.311, 0.018],
      0.088,
      0.068,
      12,
    );
    if (player) {
      // 袖から出る上腕、手首の巻き革、留め糸。
      Sculpt.sweep(
        arm,
        skin,
        [
          [d * 0.03, -0.131, 0.005, 0.087, 0.086],
          [d * 0.053, -0.179, 0.017, 0.093, 0.096],
          [d * 0.056, -0.213, 0.021, 0.088, 0.095],
          [d * 0.069, -0.261, 0.018, 0.073, 0.076],
          [d * 0.074, -0.308, 0.013, 0.07, 0.065],
        ],
        20,
      );
      for (let n = 0; n < 3; n++) {
        let y = -0.129 - 0.012 * n;
        rod(
          arm,
          fabric,
          [0.046 * d, y, 0.013],
          [0.046 * d, y - 0.019, 0.013],
          0.102,
          0.104,
          20,
        );
      }
      for (let d2 of [-1, 1]) {
        for (let n = 0; n < 9; n++) {
          let y = -0.09 - n * 0.018;
          rod(
            elbow,
            rawhide,
            [d2 * 0.042, y, 0.078],
            [d2 * 0.041, y - 0.009, 0.079],
            0.0028,
            0.0028,
            5,
          );
        }
        Sculpt.sweep(elbow, rawhide, [
          [0.061 * d2, -0.066, 0.056, 0.006],
          [d2 * 0.053, -0.142, 0.081, 0.005],
          [d2 * 0.042, -0.254, 0.075, 0.005],
        ]);
      }
      for (let j = 0; j < 4; j++)
        Sculpt.peb(
          elbow,
          skin,
          d * 0.031,
          -0.265 - j * 0.026,
          0.096,
          0.015,
          0.014,
          0.02,
        );
    }
    if (player || gob || elder || role === "smith") {
      oval(arm, plate, 0, -0.022, 0, 0.122, 0.114, 0.144);
      for (let n = 0; n < 3; n++) {
        let x = d * (0.02 + n * 0.021),
          y = -0.03 - n * 0.046;
        rod(
          arm,
          n === 2 ? gold : plate,
          [x, y, 0],
          [x + d * 0.015, y - 0.045, 0],
          0.101 - 0.009 * n,
          0.113 - 0.009 * n,
          14,
        );
      }
    }
    rod(elbow, rawhide, [0, 0, 0], [0, -0.289, 0.015], 0.079, 0.052, 12);
    oval(elbow, dark, 0, -0.305, 0.038, 0.062, 0.086, 0.071);
    for (let n = 0; n < 2; n++)
      rod(
        elbow,
        gold,
        [0, -0.055 - 0.164 * n, n * 0.01],
        [0, -0.075 - 0.164 * n, n * 0.01],
        0.081 - n * 0.016,
        0.078 - n * 0.016,
      );
    Sculpt.limbs(arm, elbow, knee, d, plate, role, foot);
    if (d === 1 && (gob || player)) {
      let prop = group(elbow, 0, -0.307, 0.062);
      prop.name = "prop";
      if (gob) {
        foeWeapon(prop, look);
        batch(prop);
      } else root.userData.prop = prop;
    }
    batch(hip);
    batch(knee);
    batch(arm);
    batch(elbow);
    limbs.push({ d, hip, knee, arm, elbow, foot });
  }
  batch(head);
  batch(rig);
  Object.assign(root.userData, {
    rig,
    limbs,
    head,
    player,
    elder,
    gob,
    fabric,
  });
  if (player) {
    // マントと職ごとの布色は個別に保ち、細かな装飾を関節単位でまとめる。
    let cloak = root.userData.cloak,
      prop = root.userData.prop,
      hand = prop.parent;
    rig.remove(cloak);
    hand.remove(prop);
    root.traverse((m) => {
      if (m.isMesh && m.material === fabric) m.userData.keep = true;
    });
    bake(root);
    rig.add(cloak);
    hand.add(prop);
    let surface = skinMat.clone();
    surface.onBeforeCompile = (s) => Sculpt.shader(s, false);
    root.traverse((m) => {
      if (m.isMesh && m.material === skinMat) m.material = surface;
    });
    Tailor.kit(root, surface);
    for (let b of limbs) {
      root.add(b.hip);
      b.hip.position.y = 0.936;
    }
    arm(root, 0);
  }
  return root;
}
function animateHuman(o, time, move, air, swing, roll = 0, raise = 0) {
  let { rig, limbs, head, cloak, gob, elder } = o.userData,
    phase = time * (gob ? 7 : 12),
    u = sin(phase) * move,
    hit = swing > 0 ? sin(PI * clamp(swing / 0.23, 0, 1)) : 0;
  rig.position.y =
    0.95 + Math.abs(u) * 0.049 + 0.008 * sin(time * 3) - roll * 0.44;
  rig.rotation.x =
    0.144 * move +
    0.17 * hit +
    (elder ? 0.082 : gob ? 0.09 : 0) +
    0.011 * sin(time * 2.67);
  rig.rotation.y = -0.14 * u + 0.78 * hit;
  head.rotation.y = 0.087 * sin(time * 1.32);
  if (cloak) {
    cloak.rotation.x = 0.37 * move + 0.052 * sin(time * 3.66) + air * 0.21;
    cloak.rotation.y = 0.121 * u;
    Dawn.drape(cloak, time, move);
  }
  for (let { hip, knee, arm, elbow, d } of limbs) {
    hip.rotation.x = -u * d * 0.71 - 0.11 - 0.62 * air * (d + 1) - roll;
    knee.rotation.x =
      0.13 + 0.72 * Math.max(0, -cos(phase) * d) * move + 0.83 * air + roll;
    arm.rotation.z =
      d * (0.11 + 0.12 * move + 0.11 * air + 0.026 * sin(time * 2 + d));
    arm.rotation.x =
      0.45 * d * u - 0.13 - (d === 1 ? hit * 1.6 + raise * 2.3 : 0.04);
    elbow.rotation.x = -0.36 - 0.51 * move + 0.32 * hit;
    if (elder && d === 1) {
      arm.rotation.x = -0.18;
      elbow.rotation.x = -0.19;
    }
  }
}
let avatar,
  chief,
  friends = new Map(),
  discs = [],
  shadowPool = [],
  discCount = 0,
  shadowCount = 0;
let residents;
function castActors() {
  avatar = humanoid();
  residents = Sculpt.town();
  chief = residents.get("elder");
}
function shadow(p, size) {
  let s = shadowPool[shadowCount++];
  if (!s) {
    s = mesh(
      scene,
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: glowMap,
        transparent: true,
        color: 0x110b05,
        opacity: 0.66,
        depthWrite: false,
      }),
    );
    s.rotation.x = -PI / 2;
    s.castShadow = false;
    shadowPool.push(s);
  }
  s.visible = true;
  s.position.copy(p);
  s.position.y += 0.067;
  s.scale.set(size * 1.3, size, 1);
}

function resize() {
  if (!renderer) return;
  let w = innerWidth,
    h = innerHeight,
    dpi = Math.min(devicePixelRatio, 1.75);
  ink.width = w * dpi;
  ink.height = h * dpi;
  pen.setTransform(dpi, 0, 0, dpi, 0, 0);
  camera.aspect = w / h;
  camera.fov = w < h ? 70 : 56;
  camera.updateProjectionMatrix();
  low = !!opt.low;
  let maxPixels = low ? 890000 : 3100000;
  renderer.setPixelRatio(
    Math.min(
      Math.sqrt(maxPixels / (w * h)),
      low ? 1 : Math.min(1.65, devicePixelRatio),
    ),
  );
  renderer.setSize(w, h, false);
  let res = low ? 768 : 2048;
  if (sun.shadow.mapSize.width !== res) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(res, res);
  }
}
window.addEventListener("resize", resize);
let rushLoad = true;
function clearGround() {
  rushLoad = true;
  if (P.d >= 0) {
    cameraYaw = -PI / 2;
    tilt = 0.33;
  } else if (P.quest === 0) {
    cameraYaw = 0;
    tilt = 0.16;
  }
}
function relative(x, y) {
  return [
    -y * cos(cameraYaw) - x * sin(cameraYaw),
    -y * sin(cameraYaw) + x * cos(cameraYaw),
  ];
}
view.onpointerdown = (e) => {
  if (!P || page || drag) return;
  view.setPointerCapture(e.pointerId);
  drag = [e.pointerId, e.clientX, e.clientY];
};
view.onlostpointercapture = (e) => {
  if (e.pointerId === drag?.[0]) drag = null;
};
view.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag[0] || page) return;
  cameraYaw += (e.clientX - drag[1]) * 0.00006 * opt.lookX;
  tilt = clamp(
    tilt + (e.clientY - drag[2]) * 0.00004 * opt.lookY * (opt.flip ? -1 : 1),
    -0.22,
    1.14,
  );
  drag = [e.pointerId, e.clientX, e.clientY];
};
view.onwheel = (e) => {
  if (P && !page) zoom = clamp(zoom + e.deltaY * 0.00004 * opt.wheel, 2.45, 8);
};
function aimQuest() {
  let pt = objective();
  if (!pt) return;
  let p = point(P),
    q = point(pt);
  cameraYaw = Math.atan2(q.z - p.z, q.x - p.x);
  tilt = 0.27;
}
function objective() {
  if (P.d < 0 && P.pin) return P.pin;
  if (P.d >= 0)
    return P.chests[Z.id]
      ? crypt.chest
      : enemies.find((e) => alive(e) && !e.minion) || crypt.exit;
  if (Z.id === 4) {
    if (P.quest === 1 && P.kills < 3)
      return (
        enemies
          .filter((e) => e.kind === 0 && alive(e))
          .sort((a, b) => distance(P, a) - distance(P, b))[0] ||
        hubAt({ x: 3450, y: 2600 })
      );
    if (P.quest < 2 || (nextLevel() && P.lv >= nextLevel()))
      return hubAt(village[P.quest < 2 ? 0 : 2]);
  }
  return hubAt(dungeon);
}
function project(p, dy = 0) {
  let a = p.clone();
  a.y += dy;
  a.project(camera);
  if (Math.abs(a.z) > 1 || Math.abs(a.x) > 1.15 || Math.abs(a.y) > 1.25) return;
  return [(a.x + 1) * innerWidth * 0.5, (1 - a.y) * innerHeight * 0.5];
}
function tag(
  pos,
  s,
  col = "#fff8dc",
  dy = 2.16,
  size = 13,
  hp = null,
  weak = 0,
) {
  let xy = project(pos, dy);
  if (!xy) return;
  let [x, y] = xy;
  pen.save();
  pen.font = "600 " + size + "px system-ui";
  let w = pen.measureText(s).width * 0.5 + 3;
  if (x < 0 || x > innerWidth || y < 19 || y > innerHeight - 5) {
    pen.restore();
    return;
  }
  x = clamp(x, w, innerWidth - w);
  pen.textAlign = "center";
  pen.lineJoin = "round";
  pen.lineWidth = 3.4;
  pen.strokeStyle = "#101721b8";
  pen.fillStyle = col;
  pen.strokeText(s, x, y);
  pen.fillText(s, x, y);
  if (hp !== null) {
    pen.fillStyle = "#220d17";
    pen.fillRect(x - 27, y + 4, 54, 4);
    pen.fillStyle = "#ff6559";
    pen.fillRect(x - 26, y + 5, hp * 52, 2);
    if (weak) {
      // 弱点の属性
      pen.beginPath();
      pen.arc(x + 37, y + 6, 8, 0, TAU);
      pen.fillStyle = "#0c1626d0";
      pen.fill();
      pen.fillStyle = elementColors[weak];
      pen.font = "700 11px system-ui";
      pen.fillText(elements[weak], x + 37, y + 10);
    }
  }
  pen.restore();
}
function ring(p, r, col, opacity) {
  let o = discs[discCount++];
  if (!o) {
    let g = new T.RingGeometry(0.944, 1, 54);
    g.rotateX(-PI / 2);
    o = mesh(
      scene,
      g,
      new T.MeshBasicMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    o.castShadow = false;
    discs.push(o);
  }
  o.visible = true;
  o.position.copy(p);
  o.position.y += 0.056;
  o.scale.setScalar(Math.max(0.001, r));
  let pts = o.geometry.attributes.position;
  for (let i = 0; i < pts.count; i++) {
    let h =
      P.d >= 0
        ? 0
        : walkHeight(p.x + pts.getX(i) * r, p.z + pts.getZ(i) * r) - p.y;
    pts.setY(i, h / Math.max(0.001, r));
  }
  pts.needsUpdate = true;
  o.material.color.set(col);
  o.material.opacity = opacity;
}
function renderEffects(dt) {
  for (let a of effectsList) {
    let p = point(a),
      n = clamp(1 - a.time / a.max, 0, 1);
    if (a.txt) tag(p, a.txt, a.col, 1.85 + n, a.size || 19);
    else if (a.to) {
      let start = project(p, 1.24),
        end = project(point(a.to), 1.23);
      if (start && end) {
        pen.save();
        pen.strokeStyle = a.col;
        pen.shadowColor = a.col;
        pen.shadowBlur = 13;
        pen.lineWidth = 4 * (1 - n);
        pen.beginPath();
        pen.moveTo(...start);
        pen.lineTo(...end);
        pen.stroke();
        pen.restore();
      }
    } else {
      p.y += a.angle === null ? 0 : 0.59;
      ring(p, (a.size / U) * (0.39 + 0.61 * n), a.col, 1 - n);
    }
    a.time -= dt;
  }
  effectsList = effectsList.filter((a) => a.time > 0);
}
function compass() {
  let o = objective();
  if (!o) return;
  let angle = Math.atan2(o.y - P.y, o.x - P.x) - cameraYaw,
    dist = Math.ceil(distance(P, o) / U);
  if (dist < 3) return;
  // 「◎ 目標」ボタンの隣に、方角と距離を出す。
  let b = $("focus").getBoundingClientRect(),
    x = b.right + 22,
    y = b.top + b.height / 2;
  pen.save();
  pen.translate(x, y);
  pen.fillStyle = "#0c182ab0";
  pen.beginPath();
  pen.arc(0, 0, 17, 0, TAU);
  pen.fill();
  pen.rotate(angle);
  pen.beginPath();
  pen.moveTo(0, -13);
  pen.lineTo(7, 8);
  pen.lineTo(0, 4);
  pen.lineTo(-7, 8);
  pen.closePath();
  pen.fillStyle = "#ffda80";
  pen.fill();
  pen.restore();
  pen.textAlign = "left";
  pen.font = "bold 12px system-ui";
  pen.lineWidth = 3;
  pen.strokeStyle = "#19212c99";
  pen.strokeText(dist + " m", x + 22, y + 4);
  pen.fillStyle = "#fff1c4";
  pen.fillText(dist + " m", x + 22, y + 4);
}
function avoidObjects() {
  if (P.d >= 0) return;
  let x = wx(P.x),
    z = wz(P.y),
    i = Math.floor(x / 24),
    j = Math.floor(z / 24);
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++)
      for (let [u, v, r] of colliderGrid.get(a + "," + b) || []) {
        let d = Math.hypot(x - u, z - v);
        if (d < r && d > 0.0001) {
          x = u + ((x - u) * r) / d;
          z = v + ((z - v) * r) / d;
        }
      }
  P.x = x * U + ox;
  P.y = z * U + oz;
}
function render(t, dt, title = false) {
  if (!renderer) return;
  let inside = !title && P.d >= 0,
    id = title ? 4 : Z.id;
  let p = title ? V(0, ground(0, 0), 0) : point(P),
    h = title ? { angle: 0, z: 0, moving: false, dodge: 0, swing: 0 } : hero;
  pen.clearRect(0, 0, innerWidth, innerHeight);
  discCount = shadowCount = 0;
  field.visible = !inside;
  vault.visible = inside;
  updateWeather(p, t, inside, id);
  let a = title ? -1.08 + 0.065 * sin(t * 0.13) : cameraYaw;
  if (!title && !page) {
    let turn = (keys.KeyL ? 1 : 0) - (keys.KeyK ? 1 : 0);
    cameraYaw += turn * dt * 2.13;
  }
  let foe = bossNow?.awake ? bossNow : null,
    danger = title
      ? 0
      : foe
        ? 1
        : target
          ? smooth(170, 80, distance(target, P))
          : 0;
  let pitch = title
    ? -0.024
    : tilt + danger * (foe ? (innerWidth < innerHeight ? -0.14 : -0.12) : 0.19);
  let side = title
    ? -(innerWidth < innerHeight ? 0.4 : 1.38)
    : innerWidth < innerHeight
      ? 0.23 + danger * 0.09
      : 0.61 + danger * (foe ? 0.64 : 0.21);
  let len = title
      ? 4.18
      : Stride.aim
        ? 2.12
        : zoom + danger * (foe ? 3.14 : 0.9),
    air = h.z / 26;
  let pivot = p
    .clone()
    .add(
      V(
        -sin(a) * side,
        1.4 +
          (h.z / U) * 0.73 -
          (h.stride?.duck || 0) * 0.215 +
          (foe ? 0.41 : 0),
        cos(a) * side,
      ),
    );
  let fwd = V(cos(a) * cos(pitch), -sin(pitch), sin(a) * cos(pitch));
  let eye = pivot.clone().addScaledVector(fwd, -len);
  if (inside) {
    // 壁の手前でカメラを止める。
    for (let k = 0.1; k < 1.01; k += 0.06) {
      let q = pivot.clone().lerp(eye, k);
      if (!inCrypt(q.x * U, q.z * U)) {
        eye.lerpVectors(pivot, eye, Math.max(0.08, k - 0.08));
        eye.y += (1 - k) * 0.9;
        break;
      }
    }
    eye.y = Math.max(0.44, eye.y);
  } else {
    for (let k = 0.12; k < 1.01; k += 0.08) {
      let q = pivot.clone().lerp(eye, k);
      if (
        houses.some(
          (h) =>
            Math.abs(q.x - wx(h.x)) < 2.88 && Math.abs(q.z - wz(h.y)) < 2.31,
        )
      ) {
        eye.lerpVectors(pivot, eye, Math.max(0.14, k - 0.13));
        break;
      }
      eye.y = Math.max(eye.y, ground(q.x, q.z) + 0.38);
    }
    eye.y = Math.max(0.43, eye.y);
  }
  if (!title && Stride.first) {
    eye.copy(Stride.cameraEye(p));
    pitch = tilt;
    fwd.set(cos(a) * cos(pitch), -sin(pitch), sin(a) * cos(pitch));
    pivot.copy(eye);
  }
  if (!opt.softFx && shake > 0 && !title)
    eye.add(
      V(
        sin(t * 71) * shake,
        sin(t * 83 + 1) * shake,
        sin(t * 67 + 2) * shake,
      ).multiplyScalar(0.35),
    );
  camera.position.copy(eye);
  camera.lookAt(pivot.clone().addScaledVector(fwd, 3));
  camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  waterTime.value = t;
  sight.value = !title && Stride.first ? 0 : eye.distanceTo(pivot);
  sun.position.copy(p).add(V(-27, 35, -21));
  sun.target.position.copy(p);
  sun.intensity = inside ? 1.15 : 2.53;
  ambient.intensity = inside ? 3 : 1.64;
  ambient.color.setHex(inside ? 0x999bdb : 0xf2f7ff);
  if (inside) sun.color.setHex(0xffecd2);
  if (inside) ambient.color.lerp(new T.Color(Z.light), 0.35);
  scene.background = new T.Color(inside ? 0x14162a : 0xa4d7f6);
  scene.fog.color.setHex(
    inside ? 0x161326 : id === 7 ? 0xd49a75 : id === 8 ? 0x9e97bf : 0xbcd6e9,
  );
  scene.fog.density = inside ? 0.014 : low ? 0.0115 : 0.0078;
  if (!inside) {
    let rush = rushLoad || (title && tiles.every((q) => !q.near));
    rushLoad = false;
    streamTiles(p, rush);
    streamWoods(p, rush);
    patches(p.x, p.z, rush);
    for (let q of lod)
      q.obj.visible = q.sphere.distanceToPoint(p) < q.limit * (low ? 0.6 : 1);
  }
  let jobType = title ? 0 : job()?.type || 0;
  avatar.userData.fabric.color.setHex(palette[jobType]);
  avatar.userData.cloak.children[0].material.color.setHex(palette[jobType]);
  vestments(avatar, title ? null : job());
  arm(avatar, title ? 0 : (P.equip[0].wt ?? 0), title ? 0 : P.equip[0].el);
  avatar.position.copy(p);
  avatar.position.y += h.z / U;
  let roll = h.dodge > 0 ? sin((PI * h.dodge) / 0.23) : 0;
  avatar.rotation.y = PI / 2 - h.angle;
  avatar.rotation.z = roll * 0.21;
  avatar.visible =
    Math.hypot(eye.x - p.x, eye.z - p.z) > 1.05 || eye.y - p.y > 3.2;
  if (title) animateHuman(avatar, t, 0, 0, 0, 0);
  else {
    avatar.visible = Stride.first || avatar.visible;
    Stride.local(avatar, p, t, dt);
    Stride.scenery(p, inside, id, t);
  }

  shadow(p, 1.34);
  if (h.inv > 0 || h.shield > 0) ring(p, 0.82, "#6bfeff", 0.9);
  Sculpt.visit(residents, p, t, !title && !inside && id === 4);
  if (!title) {
    if (inside) treasure.visible = !!P.chests[id];
    if (!inside && id === 4) {
      for (let o of village) {
        let pos = point(hubAt(o));
        if (p.distanceTo(pos) < 24)
          tag(
            pos,
            (o.act === "elder" && P.quest < 2 ? "◆ " : "") + o.name,
            "#ffe0a1",
            o.act === "elder" ? 2.12 : 2.84,
            13,
          );
      }
    }
    if (!inside) {
      let g = point(hubAt(dungeon));
      if (g.distanceTo(p) < 38) tag(g, dungeons[id], "#ffdf9c", 4.88);
      for (let a of abysses)
        if (a.gate === id) {
          let q = point(hubAt(abyssGate));
          if (q.distanceTo(p) < 46)
            tag(q, "超高難度 " + a.name + " Lv." + a.lv, "#e3a3ff", 6.4);
        }
    } else if (treasure.visible)
      tag(treasure.position, "踏破の宝箱", "#ffe8ae", 1.76);
    if (!inside) Frontier.draw(p, t);
    drawFoes(p, t, dt);
    drawPeers(p, t, dt);
    drawHazards();
    drawShots();
    renderEffects(dt);
    compass();
  } else hideFoes();
  drawSparks(title ? 0 : dt);
  for (let i = discCount; i < discs.length; i++) discs[i].visible = false;
  for (let i = shadowCount; i < shadowPool.length; i++)
    shadowPool[i].visible = false;
  Dawn.tick(p, t, title, inside, id);
  Magic.tick();
  renderer.render(scene, camera);
}
function drawGame(t, dt) {
  render(t, dt);
}
function drawTitle(t) {
  render(t, 0.04, true);
}
