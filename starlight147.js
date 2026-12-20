"use strict";
// 倒れた場所と帰還先で同じ星の軌跡を逆にたどる。描画用の状態だけを持つ。
const Starlight147 = (() => {
  let pool = null,
    phase = null;
  const duration = 1.9;

  function texture(size, draw) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 1024, size / 1024);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    draw(ctx);
    const map = new T.CanvasTexture(c);
    return map;
  }
  function star(c) {
    const f = c.createRadialGradient(0, 0, 0, 0, 0, 470);
    f.addColorStop(0, "#fff");
    f.addColorStop(0.1, "#fffde4");
    f.addColorStop(0.24, "#ffc66f88");
    f.addColorStop(0.55, "#ff962625");
    f.addColorStop(1, "#ff862600");
    c.fillStyle = f;
    c.fillRect(-512, -512, 1024, 1024);
    c.fillStyle = "#fff8d6";
    for (let i = 0; i < 8; i++) {
      const l = i % 2 ? 158 : i % 4 === 0 ? 492 : 327;
      c.beginPath();
      c.moveTo(-39, 0);
      c.quadraticCurveTo(-7, -85, 0, -l);
      c.quadraticCurveTo(7, -85, 39, 0);
      c.fill();
      c.rotate(Math.PI / 4);
    }
  }
  function seal(c) {
    c.strokeStyle = "#ffecc2";
    c.fillStyle = "#ffeed4";
    c.shadowColor = "#ffbd63";
    c.shadowBlur = 6;
    function stroke(width, ...points) {
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(...points[0]);
      for (const p of points.slice(1)) c.lineTo(...p);
      c.stroke();
    }
    for (const [r, l] of [
      [478, 3],
      [459, 6],
      [402, 3],
      [376, 3],
      [293, 5],
      [142, 3],
      [111, 5],
    ]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.lineWidth = l;
      c.stroke();
    }
    for (let j = 0; j < 96; j++) {
      stroke(j % 4 ? 3 : 7, [0, -449], [0, j % 4 ? -434 : -410]);
      c.rotate(Math.PI / 48);
    }
    for (let j = 0; j < 12; j++) {
      stroke(4, [-78, -112], [0, -382], [78, -112]);
      stroke(4, [-46, -155], [0, -330], [46, -155]);
      stroke(5, [-15, -293], [0, -329], [15, -293], [0, -267], [-15, -293]);
      stroke(3, [-95, -351], [0, -199], [95, -351]);
      if (j % 3 === 0) {
        stroke(5, [-31, -428], [0, -497], [31, -428], [0, -363], [-31, -428]);
        c.fill();
      }
      c.rotate(Math.PI / 6);
    }
  }
  function make() {
    const root = group(scene);
    const common = { blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false };
    const disk = new T.Mesh(
      new T.PlaneGeometry(2, 2, 24, 24),
      new T.MeshBasicMaterial({ ...common, map: texture(opt.low ? 512 : 1024, seal), side: T.DoubleSide }),
    );
    disk.rotation.x = -Math.PI / 2;
    disk.renderOrder = 35;
    root.add(disk);
    const beacon = new T.Sprite(new T.SpriteMaterial({ ...common, map: texture(256, star) }));
    beacon.renderOrder = 40;
    root.add(beacon);
    const light = new T.Sprite(new T.SpriteMaterial({ ...common, map: glowMap }));
    light.renderOrder = 39;
    root.add(light);
    // 絹糸状の光を帯状ポリゴンにまとめ、描画を1回に抑える。
    const steps = 40,
      strands = 6,
      coords = new Float32Array(strands * (steps + 1) * 6),
      index = [],
      uv = [];
    for (let j = 0; j < strands; j++)
      for (let k = 0; k <= steps; k++) {
        const m = 2 * (j * (steps + 1) + k);
        if (k < steps) index.push(m, m + 1, m + 2, m + 1, m + 3, m + 2);
        uv.push(0, k / steps, 1, k / steps);
      }
    const helix = new T.BufferGeometry(),
      points = new T.BufferAttribute(coords, 3);
    helix.setAttribute("position", points);
    helix.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
    helix.setIndex(index);
    const strand = new T.Mesh(
      helix,
      new T.ShaderMaterial({
        ...common,
        side: T.DoubleSide,
        uniforms: { strength: { value: 0 }, tint: { value: new T.Color("#ffbb5d") } },
        vertexShader: "varying vec2 f; void main(){f=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 f; uniform vec3 tint; uniform float strength; void main(){float a=max(0.,1.-abs(2.*f.x-1.));float y=smoothstep(0.,.22,f.y)*(1.-smoothstep(.78,1.,f.y));gl_FragColor=vec4(mix(tint,vec3(1.,.98,.86),pow(a,8.)),strength*y*(.21*a+pow(a,5.)));}",
      }),
    );
    strand.frustumCulled = false;
    strand.renderOrder = 36;
    root.add(strand);
    // 星屑の軌道はGPU側で時刻から計算する。
    const n = 128,
      seed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      seed[i * 3] = (i * 0.618034) % 1;
      seed[i * 3 + 1] = (i * 0.754878 + 0.47) % 1;
      seed[i * 3 + 2] = (i * 0.42519 + 0.73) % 1;
    }
    const dustGeo = new T.BufferGeometry();
    dustGeo.setAttribute("position", new T.BufferAttribute(seed, 3));
    const dust = new T.Points(
      dustGeo,
      new T.ShaderMaterial({
        ...common,
        uniforms: { t: { value: 0 }, size: { value: 1 }, strength: { value: 1 }, tint: { value: new T.Color() } },
        vertexShader: `uniform float t,size; varying float fade;
    void main(){
      float u=fract(t*.51+position.x);
      float angle=6.283185*position.y+u*3.5+t*.42;
      float r=(.13+position.z*1.25)*(1.-.66*u);
      vec4 p=modelViewMatrix*vec4(cos(angle)*r,u*(2.15+position.y*1.65),sin(angle)*r,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(size*(.052+position.z*.089)/max(1.,-p.z),1.8,28.);
      fade=sin(3.14159*u)*(.6+.4*sin(t*6.+14.*position.z));
    }`,
        fragmentShader: `varying float fade;uniform float strength;uniform vec3 tint;
    void main(){
     vec2 p=abs(2.*gl_PointCoord-1.);
     float a=max(0.,1.-length(p));
     float arc=max(0.,1.-p.x-1.1*p.y);
     gl_FragColor=vec4(mix(tint,vec3(1.),arc),strength*fade*(.55*a+2.3*arc*arc));
    }`,
      }),
    );
    dust.frustumCulled = false;
    dust.renderOrder = 37;
    root.add(dust);
    return { root, disk, beacon, light, steps, strands, points, strand, dust };
  }
  function begin(returning) {
    const p = point(P);
    phase = { at: performance.now(), returning, p, zone: P.d, who: P };
    if (!pool) pool = make();
    pool.root.position.copy(p);
    pool.dust.geometry.setDrawRange(0, opt.low ? 60 : 128);
    const hue = returning ? 0xffdc80 : 0xff9b55;
    pool.strand.material.uniforms.tint.value.setHex(hue);
    pool.dust.material.uniforms.tint.value.setHex(hue);
    pool.disk.material.color.setHex(hue);
    pool.light.material.color.setHex(hue);
    // 取付位置だけを計算し、平面を地形に密着させる。
    const pos = pool.disk.geometry.attributes.position;
    const radius = returning ? 1.45 : 1.18;
    pool.disk.scale.set(radius, radius, 1);
    for (let i = 0; i < pos.count; i++) {
      const h = P.d >= 0 ? 0 : walkHeight(p.x + pos.getX(i) * radius, p.z - pos.getY(i) * radius) - p.y;
      pos.setZ(i, h + 0.047);
    }
    pos.needsUpdate = true;
    pool.root.visible = true;
  }
  function clear() {
    if (pool) pool.root.visible = false;
    phase = null;
  }
  function draw(title) {
    if (!phase) return;
    const elapsed = (performance.now() - phase.at) * 0.001;
    const back = phase.returning;
    if (
      title ||
      !P ||
      P !== phase.who ||
      P.d !== phase.zone ||
      elapsed > (back ? duration : 3.3) ||
      (!back && !Requiem146.active)
    )
      return clear();
    const t = back ? 2.76 - elapsed * 1.27 : elapsed;
    const strength = back
      ? smooth(0, 0.25, elapsed) * (1 - smooth(0.98, duration, elapsed))
      : smooth(0.19, 0.68, t) * (1 - smooth(2.85, 3.3, t));
    const { disk, light, beacon, dust, strand, points, steps, strands } = pool;
    const surge = back ? Math.exp(-((elapsed - 0.88) ** 2) / 0.05) : Math.exp(-((t - 0.63) ** 2) / 0.06);
    const high = 0.64 + 1.3 * smooth(0.48, 2.44, t) + 0.095 * sin(4.6 * t) + 2.8 * smooth(2.45, 3.33, t);
    disk.material.opacity = strength * (0.78 + 0.1 * sin(3 * t) + 0.12 * surge);
    disk.material.map.center.set(0.5, 0.5);
    disk.material.map.rotation = (back ? -0.44 : 0.29) * elapsed;
    light.position.set(0.05 * sin(t * 3), high, 0);
    light.scale.setScalar(0.76 + 0.52 * surge);
    light.material.opacity = strength * 0.52;
    beacon.position.copy(light.position);
    beacon.scale.setScalar(0.59 + 0.095 * cos(7.2 * t) + 0.42 * surge);
    beacon.material.opacity = strength;
    beacon.material.rotation = 0.19 * sin(t * 2.2);
    const u = dust.material.uniforms;
    u.t.value = t;
    u.strength.value = strength;
    u.size.value = renderer.domElement.height;
    strand.material.uniforms.strength.value = strength * 0.78;
    const axis = camera.matrixWorld.elements;
    for (let j = 0; j < strands; j++)
      for (let k = 0; k <= steps; k++) {
        const s = k / steps,
          angle = t * 1.93 + (j * Math.PI) / 3 + s * (2.39 + 0.6 * sin(j * 2.1 + t));
        const rr = (1 - s) * (0.5 + 0.42 * (j % 2) + 0.13 * sin(t * 2 + s * 4));
        const x = cos(angle) * rr + light.position.x * s,
          z = sin(angle) * rr,
          y = high * s + 0.03;
        const w = (j % 2 ? 0.046 : 0.021) * (0.31 + 0.69 * sin(s * PI));
        const ix = 2 * (j * (steps + 1) + k);
        points.setXYZ(ix, x - axis[0] * w, y - axis[1] * w, z - axis[2] * w);
        points.setXYZ(ix + 1, x + axis[0] * w, y + axis[1] * w, z + axis[2] * w);
      }
    points.needsUpdate = true;
  }
  return { begin, clear, draw };
})();
