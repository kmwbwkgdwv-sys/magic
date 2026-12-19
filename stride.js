"use strict";
// ワールド座標は25単位/m。歩行と落下は秒・メートル、足裏の固定点はワールド空間。
const Stride = (() => {
  const limit = (v) => clamp(v, 0, 1),
    follow = (x, y, f, dt) => lerp(x, y, 1 - Math.exp(-dt * f));
  const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a));
  const height = (x, z) => (P.d >= 0 ? 0 : walkHeight(x, z));
  let first = false,
    pace = 1,
    aim = false,
    crouch = false,
    rocks = [],
    cooldown = new Map(),
    rainMesh;
  const init = () => {
    let old = hero.stride;
    hero.stride = {
      yaw: hero.angle,
      ax: 0,
      az: 0,
      vy: 0,
      prep: 0,
      duck: 0,
      lean: 0,
      land: old?.land || 0,
      impact: 0,
      air: false,
      clip: "idle",
      seq: old?.seq || 0,
      phase: 1,
      life: 0,
      wet: old?.wet || 0,
      dust: old?.dust || 0,
      mud: old?.mud || 0,
      sweat: old?.sweat || 0,
      yawSpeed: 0,
      aim,
      ground: point(P).y,
      breath: 0,
    };
    hero.z = hero.jump = hero.dodge = 0;
    hero.moving = false;
    if (avatar) avatar.userData.walk = null;
  };
  function command(k) {
    if (!P || page || hero.chant) return;
    if (k === "view") first = !first;
    if (k === "aim") aim = !aim;
    hero.stride.aim = first || aim;
    if (k === "pace") {
      pace = (pace + 1) % 3;
      crouch = false;
    }
    if (k === "duck") crouch = !crouch;
    if (k === "reload") {
      if (Temper.active(P.equip[0]).wt !== 3) return toast("弓を装備すると矢をつがえます");
      if (hero.stride.clip === "idle") reload();
    }
    if (k === "gather") gather();
    hud();
  }
  function hud() {
    if (!P) return;
    $("moveStyle").textContent = crouch
      ? "屈む"
      : ["歩行", "走行", "疾走"][pace];
    $("reticle").hidden = !first && !aim;
    $("changeView").textContent = first ? "三人称" : "一人称";
    $("posePanel")
      .querySelectorAll("[data-pose]")
      .forEach((b) => {
        const a = b.dataset.pose;
        b.classList.toggle(
          "pressed",
          !!{ aim, duck: crouch, pace: pace === 2, view: first }[a],
        );
        if (a === "reload") b.hidden = Temper.active(P.equip[0]).wt !== 3;
      });
    $("posture").textContent =
      (aim ? "構え ・ " : "") + (first ? "一人称" : "三人称");
  }
  function clip(name, life, hit, fn) {
    let s = hero.stride;
    Object.assign(s, { clip: name, life, phase: 0, hit, fn, seq: s.seq + 1 });
    sendPosition(true);
  }
  function reload() {
    clip("reload", 0.39, 0.58, () => {
      foley("fiber", 0.78);
      tone(825, 0.087, 0.044, "triangle");
    });
  }
  function jump() {
    let s = hero.stride;
    if (s.air || s.prep) return;
    s.prep = 0.094;
    hero.jump = 0.72;
    hero.st -= 12;
    crouch = false;
    hud();
    foley("fiber", 0.56);
  }
  function air(s, p, dt) {
    let h = p.y,
      jump = false;
    if (s.prep > 0) {
      s.prep = Math.max(0, s.prep - dt);
      if (!s.prep) {
        s.vy = 6.68;
        s.air = jump = true;
        sound("jump");
      }
    }
    if (!s.air && !s.prep && s.ground - h > Math.max(0.19, dt * 5)) {
      s.air = true;
      s.vy = 0;
    }
    if (s.air) {
      let y = s.ground + hero.z / U + s.vy * dt - 10.7 * dt * dt;
      s.vy -= 21.4 * dt;
      if (!jump && y <= h && s.vy < 0) {
        hero.z = hero.jump = 0;
        s.air = false;
        s.impact = Math.min(32, -s.vy);
        s.land++;
        s.vy = 0;
        landing(p, s.impact, 1, true);
        sendPosition(true);
      } else {
        hero.z = Math.max(0, y - h) * U;
        hero.jump = 0.01;
      }
    } else if (!s.prep) {
      hero.z = hero.jump = 0;
    }
    s.ground = h;
  }
  function rain(id) {
    return id === 6 || (id === 3 && (now() / 1000) % 240 < 54);
  }
  function drive(x, z, speed, dt, bursting) {
    let s = hero.stride,
      mag = Math.hypot(x, z),
      input = mag > 0;
    let fast = !!(pace === 2 || keys.ControlLeft || keys.ControlRight);
    const manual = first || aim;
    s.aim = manual;
    let jog = keys.AltLeft || pace === 0 ? 0.28 : 1;
    let isDash =
      fast &&
      !crouch &&
      !aim &&
      input &&
      !s.wind &&
      !bursting &&
      !s.air &&
      !hero.lock;
    s.sprinting = isDash;
    if (isDash) {
      hero.st = Math.max(0, hero.st - 12 * dt);
      if (hero.st < 2) s.wind = true;
    }
    if (hero.st > 24) s.wind = false;
    let power =
      stick.id !== null && !Object.values(keys).some(Boolean)
        ? limit(Math.hypot(stick.x, stick.y))
        : 1;
    if (s.clip === "gather" && !bursting) speed *= 0.18;
    if (!bursting)
      speed *= (crouch ? 0.275 : aim ? 0.5 : isDash ? 1.32 : jog) * power;
    s.duck = follow(s.duck, +crouch, 14, dt);
    const angle = input ? Math.atan2(z, x) : s.yaw;
    if (
      !hero.swing &&
      s.clip !== "attack" &&
      s.clip !== "shoot" &&
      s.clip !== "cast"
    )
      hero.angle = manual ? cameraYaw : angle;
    let yaw = manual ? cameraYaw : input ? angle : s.yaw;
    if (!manual && ["attack", "shoot", "cast"].includes(s.clip))
      yaw += clamp(delta(yaw, hero.angle), -1.65, 1.65);
    const turn = clamp(delta(s.yaw, yaw), -dt * 11.5, dt * 11.5);
    s.yaw += turn;
    const start = point(P);
    if (bursting) {
      s.ax = x * speed;
      s.az = z * speed;
    } else {
      const diff = Math.hypot(x * speed - s.ax, z * speed - s.az);
      const accel = s.air ? 8 : !input ? 37 : s.ax * x + s.az * z < 0 ? 44 : 26;
      let k = diff ? Math.min(1, (accel * U * dt) / diff) : 1;
      if (s.lastBurst) {
        s.ax *= 0.18;
        s.az *= 0.18;
      }
      s.ax = lerp(s.ax, x * speed, k);
      s.az = lerp(s.az, z * speed, k);
    }
    s.lastBurst = bursting;
    if (s.ax || s.az) walk(s.ax * dt, s.az * dt);
    let p = point(P);
    if (!bursting && dt > 0) {
      s.ax = clamp(((p.x - start.x) * U) / dt, -600, 600);
      s.az = clamp(((p.z - start.z) * U) / dt, -600, 600);
    }
    const rate = Math.hypot(s.ax, s.az) / U;
    hero.moving = rate > 0.025;
    if (hero.moving) {
      dirty = true;
      if (s.ax) hero.dir = s.ax > 0 ? 1 : -1;
    }
    s.lean = follow(
      s.lean,
      clamp((turn / Math.max(0.001, dt)) * 0.037, -0.285, 0.285) *
        smooth(1, 5, rate),
      11,
      dt,
    );
    s.breath = follow(
      s.breath,
      Math.max(1 - hero.st / A.st, limit(rate / 9) * 0.7),
      2.1,
      dt,
    );
    air(s, p, dt);
    const water = P.d < 0 && p.y < 0.035 && !s.air,
      hot = [5, 7].includes(Z.id),
      wet = P.d < 0 && rain(Z.id);
    s.wet = limit(
      s.wet + dt * (water ? 0.86 : wet ? 0.16 : hot ? -0.095 : -0.024),
    );
    s.sweat = limit(
      s.sweat +
        dt *
          ((hot ? 0.082 : 0) +
            (rate > 5 ? 0.063 : -0.028) +
            (isDash ? 0.13 : 0) -
            s.wet * 0.12),
    );
    s.dust = limit(
      s.dust +
        dt *
          (water || wet ? -0.24 : !s.air ? rate * (hot ? 0.012 : 0.0035) : 0),
    );
    s.mud = limit(
      s.mud + dt * (water ? -0.21 : !s.air && wet ? rate * 0.014 : -0.005),
    );
    if (s.clip !== "idle") {
      s.phase = limit(s.phase + dt / s.life);
      if (s.phase >= s.hit && s.fn) {
        const fn = s.fn;
        s.fn = null;
        fn();
      }
      if (s.phase >= 1) {
        let refill = s.clip === "shoot";
        s.clip = "idle";
        s.life = 0;
        if (refill) reload();
      }
    }
  }
  // 採取地点は全端末で同じ配置。再採取待ちは個人別。
  function resource(p) {
    const ix = Math.round(p.x / 9),
      iz = Math.round(p.z / 9);
    let key = ix + "." + iz;
    if (P.d >= 0 || cooldown.get(key) > now() || inTown(ix * 9, iz * 9, 1)) return;
    let x = ix * 9 + 2.1,
      z = iz * 9 + 1.4,
      y = height(x, z);
    if (y < 0.14 || Math.hypot(x - p.x, z - p.z) > 2.15) return;
    return { key, x, z };
  }
  function gather() {
    let node = resource(point(P)),
      s = hero.stride;
    if (!node || s.air || s.clip !== "idle" || hero.dodge) return;
    let id = Z.id,
      q = point(P);
    s.yaw = hero.angle = Math.atan2(node.z - q.z, node.x - q.x);
    clip("gather", 0.86, 0.59, () => {
      if (resource(point(P))?.key !== node.key)
        return toast("採取地点から離れました");
      cooldown.set(node.key, now() + 75000);
      P.mats[id]++;
      dirty = true;
      toast(zones[id].mat + " ＋1",Artwork.mat(id));
      foley("stone", 1);
      sound("coin");
    });
  }
  function scenery(p, inside, id, t) {
    if (!rainMesh) {
      const n = low ? 210 : 590,
        arr = new Float32Array(n * 6),
        r = seed(1386);
      for (let i = 0; i < n; i++) {
        let x = r() * 18 - 9,
          y = r() * 13,
          z = r() * 18 - 9;
        arr.set([x, y, z, x - 0.041, y + 0.305, z], i * 6);
      }
      let g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(arr, 3));
      rainMesh = new T.LineSegments(
        g,
        new T.LineBasicMaterial({
          color: 0xc3e8ff,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
        }),
      );
      scene.add(rainMesh);
      rainMesh.frustumCulled = false;
      for (let i = 0; i < 9; i++) {
        let m = group(field);
        for (let j = 0; j < 5; j++)
          Sculpt.drop(
            m,
            j % 2 ? gold : lightGlass,
            0.16 * cos(j * 1.25),
            0.105,
            0.16 * sin(j * 1.25),
            0.077,
            0.195 + 0.041 * j,
            0.084,
          ).rotation.z = 0.37 * sin(j * 1.25);
        batch(m);
        rocks.push(m);
      }
    }
    rainMesh.visible = !inside && rain(id);
    if (rainMesh.visible) {
      let a = rainMesh.geometry.attributes.position;
      rainMesh.position.set(p.x, p.y - 3, p.z);
      for (let i = 0; i < a.count; i += 2) {
        let y = (i * 7.21 + 13000 - (t % 100) * 10) % 13;
        a.setY(i, y);
        a.setY(i + 1, y + 0.305);
      }
      a.needsUpdate = true;
    }
    if (inside) return;
    for (let i = 0; i < 9; i++) {
      let ix = Math.round(p.x / 9) + (i % 3) - 1,
        iz = Math.round(p.z / 9) + Math.floor(i / 3) - 1,
        m = rocks[i];
      let x = ix * 9 + 2.1,
        z = iz * 9 + 1.4,
        y = height(x, z);
      m.visible =
        y >= 0.14 &&
        !inTown(ix * 9, iz * 9, 1) &&
        !(cooldown.get(ix + "." + iz) > now());
      m.position.set(x, y, z);
      if (m.visible && p.distanceTo(m.position) < 4.4)
        tag(m.position, "採取　" + Z.mat, "#b8ffdc", 0.68, 12);
    }
  }
  function foley(type, gain) {
    if (!ac || !seGain || gain < 0.01) return;
    let wet = type === "water",
      fabric = type === "fiber",
      duration = wet ? 0.245 : fabric ? 0.173 : 0.105;
    let b = ac.createBuffer(
        1,
        Math.ceil(ac.sampleRate * duration),
        ac.sampleRate,
      ),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++)
      a[i] = (Math.random() * 2 - 1) * Math.exp((-4.2 * i) / a.length);
    let src = ac.createBufferSource(),
      eq = ac.createBiquadFilter(),
      vol = ac.createGain();
    eq.type = "bandpass";
    eq.frequency.value = wet
      ? 2200
      : fabric
        ? 3800
        : type === "stone"
          ? 980
          : 440;
    eq.Q.value = 0.54;
    vol.gain.value = gain * (fabric ? 0.12 : 0.51);
    src.buffer = b;
    src.connect(eq);
    eq.connect(vol);
    vol.connect(seGain);
    src.start();
    if (!fabric)
      tone(wet ? 168 : 85 + Math.random() * 21, duration, 0.093 * gain, "sine");
  }
  function landing(p, speed, gain, mine) {
    let water = P.d < 0 && p.y < 0.04,
      weight = clamp(speed / 8, 0.1, 1.7);
    foley(water ? "water" : P.d >= 0 ? "stone" : "earth", weight * gain);
    foley("fiber", weight * gain);
    if (mine && !opt.softFx) shake = Math.max(shake, 0.097 * weight);
    if (!sparks) return;
    let n = Math.ceil((low ? 12 : 24) * weight * (opt.softFx ? 0.3 : 1));
    let arr = sparks.geometry.attributes.position.array;
    for (let i = 0; i < n; i++) {
      let k = (sparkAt = (sparkAt + 1) % SPARKS),
        r = Math.random() * 0.34,
        a = Math.random() * TAU;
      arr.set(
        [p.x + r * cos(a), Math.max(0, p.y) + 0.065, p.z + r * sin(a)],
        k * 3,
      );
      let sp = (0.7 + Math.random()) * weight;
      sparkV.set(
        [
          cos(a) * sp,
          (water ? 2.45 : 0.86) * sp,
          sin(a) * sp,
          0.24 + Math.random() * 0.25,
        ],
        k * 4,
      );
      sparkColor
        .set(water ? 0x99e6ff : Z.id === 0 ? 0xe1f4ff : 0xaa8356)
        .multiplyScalar(water ? 1 : 0.54)
        .toArray(sparkC, k * 3);
    }
  }

  // 脚の二節IK。股関節と足首を結ぶ線上の射影から、前方向へひざを出す。
  const down = V(0, -1, 0),
    up = V(0, 1, 0);
  function solve(b, target, normal, hipY) {
    let hip = b.hip,
      knee = b.knee,
      foot = b.foot;
    hip.position.y = hipY;
    let dir = target.clone().sub(hip.position),
      len = clamp(dir.length(), 0.06, 0.851);
    dir.normalize();
    let along = (0.445 * 0.445 - 0.407 * 0.407 + len * len) / (2 * len);
    let pole = V(0, 0, 1).addScaledVector(dir, -dir.z).normalize();
    let thigh = dir
      .clone()
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, 0.445 ** 2 - along ** 2)));
    let shin = dir.clone().multiplyScalar(len).sub(thigh);
    hip.quaternion.setFromUnitVectors(down, thigh.normalize());
    let lower = new T.Quaternion().setFromUnitVectors(down, shin.normalize());
    knee.quaternion.copy(hip.quaternion).invert().multiply(lower);
    foot.quaternion
      .copy(lower)
      .invert()
      .multiply(new T.Quaternion().setFromUnitVectors(up, normal));
  }
  function pose(o, p, t, dt, m, mine = false) {
    let u = o.userData,
      { rig, head, cloak, limbs } = u;
    let speed = Math.hypot(m.vx, m.vz),
      a = m.body,
      c = cos(a),
      s = sin(a);
    const w = (u.walk ??= {
      phase: 0.24,
      weight: 0,
      land: m.land,
      compression: 0,
      flow: 0,
      brake: 0,
      speed: 0,
      feet: [{}, {}],
      turn: 0,
      breath: 0,
      flutter: 0,
      seq: m.seq,
    });
    const localFirst = mine && first;
    const attack = ["attack", "cast", "shoot"].includes(m.clip),
      air = limit(m.z * 7),
      roll = sin((PI * m.roll) / 0.23);
    let gain = mine ? 1 : limit(1 - p.distanceTo(point(P)) / 18);
    if (w.land !== m.land) {
      w.land = m.land;
      w.compression = clamp(m.impact * 0.036, 0.04, 0.37);
      if (!mine) landing(p, m.impact, gain, false);
    }
    if (w.seq !== m.seq) {
      w.seq = m.seq;
      w.played = false;
    }
    if (!mine && !w.played && m.phase > 0.4 && m.clip !== "idle") {
      w.played = true;
      foley(attack ? "stone" : "fiber", gain * 0.56);
    }
    w.compression *= Math.exp(-dt * 9);
    let strength = smooth(0.12, 1.1, speed),
      run = smooth(1.3, 5.6, speed),
      dash = smooth(5.65, 8.2, speed);
    w.weight = follow(w.weight, strength, 18, dt);
    let accel = clamp((speed - w.speed) / Math.max(0.001, dt) / 28, -1, 1);
    w.brake = follow(w.brake, accel, 12, dt);
    w.speed = speed;
    w.breath = follow(w.breath, m.breath ?? limit(speed / 10), 3, dt);
    let dur = lerp(0.9, 0.425, run) - dash * 0.066,
      contact = lerp(0.62, 0.254, run) - 0.045 * dash;

    if (air < 0.15) w.phase = (w.phase + (dt * strength) / dur) % 1;
    let step = sin(TAU * w.phase) * w.weight;
    let k = m.phase,
      active = m.clip !== "idle",
      use = ["drink", "eat"].includes(m.clip),
      peak = active ? smooth(0, 0.46, k) * smooth(1, 0.61, k) : 0,
      reach = m.clip === "gather" ? peak : 0,
      prep = m.kneel ? 1 - m.kneel / 0.105 : 0;
    let pelvic =
      0.907 -
      w.compression -
      0.243 * m.duck -
      0.243 * reach -
      0.128 * prep -
      0.092 * Math.max(0, -w.brake) -
      0.32 * roll +
      (0.025 + 0.016 * run) * Math.abs(step) +
      0.004 * sin(t * 3);
    o.position.copy(p);
    o.position.y += m.z;
    o.rotation.set(0, PI / 2 - a, 0);
    let solved = [];
    for (let i = 0; i < 2; i++) {
      let b = limbs[i],
        d = b.d,
        f = w.feet[i],
        tick = (w.phase + i * 0.5) % 1;
      const baseX = p.x + d * 0.113 * s,
        baseZ = p.z - d * 0.113 * c;
      let hold = tick < contact,
        dx = m.vx * dur * contact * 0.5,
        dz = m.vz * dur * contact * 0.5;
      let reset = !f.pos || Math.hypot(f.pos.x - baseX, f.pos.z - baseZ) > 1.24;
      if (reset) f.pos = V(baseX, p.y, baseZ);
      if (!hold || reset || !f.hold) {
        if ((!hold && f.hold) || reset) f.from = f.pos.clone();
        const v = hold ? 1 : smooth(0, 1, (tick - contact) / (1 - contact));
        let target = V(baseX + dx, p.y, baseZ + dz);
        if (!hold) {
          target.x += m.vx * dur * (1 - tick) * 0.52;
          target.z += m.vz * dur * (1 - tick) * 0.52;
        }
        f.pos.lerpVectors(f.from || f.pos, target, v);
        if (!reset && hold && w.weight > 0.52 && !air && gain > 0.01 && !roll)
          foley(
            p.y < 0.04 && P.d < 0 ? "water" : P.d >= 0 ? "stone" : "earth",
            gain * (0.18 + 0.17 * run),
          );
      }
      f.hold = hold;
      if (speed < 0.18 || air > 0.1)
        f.pos.lerp(V(baseX, p.y, baseZ), 1 - Math.exp(-dt * 17));
      let lift =
        (hold ? 0 : sin((PI * (tick - contact)) / (1 - contact))) *
        (0.105 + 0.164 * run) *
        w.weight;
      let x = f.pos.x,
        z = f.pos.z,
        fx = (height(x + 0.092, z) - height(x - 0.092, z)) / 0.184,
        fz = (height(x, z + 0.092) - height(x, z - 0.092)) / 0.184;
      let norm = V(
        clamp(-fx * s + fz * c, -0.75, 0.75),
        1,
        clamp(-fx * c - fz * s, -0.75, 0.75),
      ).normalize();
      // 靴底中央を地面に合わせる。段差の縁では両側を平均して傾けない。
      if (Math.abs(fx) > 0.97 || Math.abs(fz) > 0.97) norm.copy(up);
      let gx = x - 0.078 * (norm.x * s + norm.z * c),
        gz = z - 0.078 * (-norm.x * c + norm.z * s);
      let y = height(gx, gz) - p.y + 0.078 * norm.y + lift;
      let foot = V(
        (x - p.x) * s - (z - p.z) * c,
        y,
        (x - p.x) * c + (z - p.z) * s,
      );
      foot.lerp(
        V(0.125 * d, 0.177 + 0.135 * (d + 1) + 0.065 * sin(t * 6), 0.254 * d),
        air,
      );
      foot.lerp(V(0.154 * d, 0.097, 0.28 * d), roll);
      norm.lerp(up, air).normalize();
      let h = Math.hypot(foot.x - b.hip.position.x, foot.z);
      if (h > 0.63) {
        foot.x = b.hip.position.x + ((foot.x - b.hip.position.x) * 0.63) / h;
        foot.z *= 0.63 / h;
        h = 0.63;
      }
      if (!air)
        pelvic = Math.min(
          pelvic,
          foot.y + Math.sqrt(0.848 ** 2 - h * h) + 0.014,
        );
      solved.push({ b, foot, norm });
    }
    pelvic = clamp(pelvic, 0.455, 1.01);
    for (let q of solved) solve(q.b, q.foot, q.norm, pelvic - 0.014);
    let wind = attack ? smooth(0, 0.25, k) * smooth(0.48, 0.27, k) : 0,
      hit = attack ? smooth(0.23, 0.43, k) * smooth(0.98, 0.49, k) : 0;
    let bow = m.clip === "shoot",
      axe9 = m.clip==="attack" && u.heavy9, thrust9=m.clip==="attack"&&m.wt===6,
      reload = m.clip === "reload" ? peak : 0,
      tool = m.clip === "tool" ? peak : 0;
    if(axe9){wind=smooth(0,.38,k)*smooth(.61,.38,k);hit=smooth(.4,.6,k)*smooth(1,.63,k)}

    let turn = delta(m.aim, a),
      upper = attack ? delta(m.angle, a) : turn;
    w.turn = follow(
      w.turn,
      clamp(upper, -1.24, 1.24) * (m.stance || attack ? 0.88 : 0.33),
      17,
      dt,
    );
    const inhale = sin(t * (2.5 + 2.8 * w.breath)) * (0.005 + 0.012 * w.breath);
    rig.position.set(0.018 * step, pelvic + inhale, 0);
    rig.rotation.set(
      0.034 +
        0.106 * run +
        0.142 * dash +
        0.174 * w.brake +
        0.19 * m.duck +
        0.66 * reach +
        0.22 * hit +
        0.19 * prep +
        0.55 * roll +
        inhale,
      w.turn - 0.14 * step + (bow ? 0.21 : axe9?.93:thrust9?.12:0.57) * hit - (axe9?.88:.47) * wind,
      -m.lean - 0.034 * step + roll * 0.31,
      "YXZ",
    );
    head.rotation.set(
      clamp(m.pitch * 0.58, -0.23, 0.52) - rig.rotation.x * 0.67,
      clamp(turn - w.turn, -0.62, 0.62) * 0.81 + 0.028 * sin(t * 1.7),
      m.lean * 0.65,
    );
    for (let b of limbs) {
      let d = b.d,
        r = d === 1;
      let swing = -cos(TAU * (w.phase - contact * 0.5)) * w.weight * d;
      let shoulder =
          0.627 * swing * (0.62 + run * 0.45) - 0.16 - 0.47 * air * d,
        elbow = -0.29 - 0.68 * run - 0.19 * dash - 0.32 * air;
      let hold = localFirst ? 1 : m.stance ? 0.96 : 0.06;
      if (attack) hold = 1;
      if (r) {
        shoulder =
          lerp(shoulder, -1.13 + m.pitch * 0.74, hold) -
          1.13 * wind +
          0.71 * hit +
          0.28 * reach -
          0.83 * tool;
        elbow = lerp(elbow, -0.47, hold) - 0.47 * wind - 0.45 * reload;
        if (bow || (m.wt === 3 && m.stance)) {
          shoulder = -1.43 + m.pitch;
          elbow = -0.12;
        }
      } else {
        shoulder =
          lerp(shoulder, -0.94 + m.pitch * 0.6, hold * 0.75) -
          0.59 * reach -
          0.7 * reload;
        elbow -= 0.54 * reload;
        if (use) {
          shoulder = lerp(shoulder, -0.71, peak);
          elbow = lerp(elbow, -2.14, peak);
        }
        if (bow || (m.wt === 3 && m.stance)) {
          shoulder = -0.97 + m.pitch * 0.72;
          elbow = -1.39 - 0.56 * wind + 0.45 * hit;
        }
      }
      if(axe9&&r){shoulder-=.46*wind+.27*hit;elbow-=.26*wind}
      if(thrust9&&r){shoulder=lerp(shoulder,-1.48,hit);elbow=lerp(elbow,-.06,hit)}
      if (m.clip === "chant") {
        // 両腕を掲げ、言葉に合わせてゆっくり揺らす。
        let lift2 = smooth(0, 0.14, k) * (1 - smooth(0.97, 1, k));
        shoulder = lerp(shoulder, (r ? -1.72 : -1.92) + 0.07 * sin(t * 4 + d), lift2);
        elbow = lerp(elbow, -0.62 + 0.08 * sin(t * 3.1 + d), lift2);
      }
      b.arm.rotation.set(
        shoulder - rig.rotation.x * 0.69,
        r ? -0.37 * hit + 0.44 * wind : 0.58 * peak * +use,
        d * (0.097 + 0.18 * run + 0.83 * air + 0.15 * roll) - 0.24 * reload,
        "ZXY",
      );
      b.elbow.rotation.x = elbow;
    }
    u.prop.rotation.x =
      (m.wt === 3 ? 1.5 : localFirst ? 1.12 : 0.47) + 0.43 * hit - 0.27 * wind;
    if(thrust9)u.prop.rotation.x=lerp(u.prop.rotation.x,1.36,hit);
    // 待機中は大きな武器を外へ逃がし、構えと攻撃では元の狙いに戻す。
    const broad = [0,1,2,4,6,8].includes(m.wt);
    const free = broad && !attack && !m.stance && m.clip!=="chant" && !roll;
    w.carry=follow(w.carry??+free,+free,attack?28:13,dt);
    const outward=(localFirst ? (attack ? 0 : .24) : (u.heavy9?.64:.49)*w.carry);
    u.prop.rotation.y=broad ? outward : 0;
    u.prop.rotation.z=broad ? (localFirst?.32:.68)*outward+.21*wind : 0;
    if(!localFirst&&broad)u.prop.rotation.x+=w.carry*(u.heavy9?.32:.45)*(1-.39*run);

    u.drink.visible = use && k < 0.9;
    u.ration.visible = m.clip === "eat";
    u.flask.visible = m.clip === "drink";
    u.arrow.visible =
      m.wt === 3 && (m.clip === "reload" || m.stance || bow) && !hit;
    u.arrow.position.y = 0.17 * reload;
    let target =
      0.095 +
      0.437 * run +
      0.199 * dash +
      0.22 * air -
      0.097 * w.brake +
      0.24 * m.duck;
    w.flutter += (target - w.flow) * dt * 96 - w.flutter * dt * 13;
    w.flow += dt * w.flutter;
    cloak.rotation.set(w.flow, 0.127 * step - m.lean * 0.56, -0.088 * step);
    Dawn.drape(cloak, t, run + 0.25 * dash);
    Tailor.move(u, m, t, step, w, hit + wind);
    for (let part of u.hiddenParts)
      part.visible = !localFirst && part.userData.full !== false;
    if (localFirst) {
      rig.rotation.y *= 0.22;
      for (let b of limbs) {
        b.arm.position.set(0.215 * b.d, 0.358, 0.182);
        if (b.d === 1) {
          b.arm.rotation.x =
            -1.02 +
            m.pitch * 0.72 -
            0.248 * wind +
            0.214 * hit -
            rig.rotation.x * 0.74;
          b.elbow.rotation.x = -0.395 - 0.13 * wind - 0.157 * hit;
          b.arm.rotation.y = 0.1 * hit - 0.13 * wind;
          u.prop.rotation.x =
            (m.wt === 3 ? 1.35 : 1.09) - 0.73 * wind + 0.46 * hit;
        }
        b.arm.rotation.z = b.d * 0.02;
        b.arm.rotation.y -= 0.051 * b.d;
      }
    } else for (let b of limbs) b.arm.position.set(0.225 * b.d, 0.41, 0);
  }
  function local(o, p, t, dt) {
    let s = hero.stride;
    pose(
      o,
      p,
      t,
      dt,
      {
        ...s,
        body: s.yaw,
        aim: cameraYaw,
        angle: hero.angle,
        pitch: tilt,
        vx: s.ax / U,
        vz: s.az / U,
        stance: s.aim,
        kneel: s.prep,
        z: hero.z / U,
        roll: hero.dodge,
        wt: Temper.active(P.equip[0]).wt,
      },
      true,
    );
  }
  function cameraEye(p) {
    let s = hero.stride;
    return V(
      p.x + 0.128 * cos(cameraYaw),
      p.y +
        hero.z / U +
        1.576 -
        0.234 * s.duck -
        0.12 * (s.prep ? 1 - s.prep / 0.105 : 0) -
        (avatar.userData.walk?.compression || 0) * 0.51 +
        0.008 * sin(clock * 0.008) * +hero.moving,
      p.z + 0.128 * sin(cameraYaw),
    );
  }
  return {
    init,
    command,
    hud,
    clip,
    drive,
    local,
    pose,
    resource,
    gather,
    scenery,
    foley,
    jump,
    get first() {
      return first;
    },
    get aim() {
      return first || aim;
    },
    cameraEye,
  };
})();
