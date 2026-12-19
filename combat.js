"use strict";
// 水平面上の当たり判定。距離はゲーム内目盛り、角度は中心からの片側ラジアン。
const Combat = (() => {
  const specs = [
    ["arc", 65, 0.98, 1, 1],
    ["bolt", 271, 7, 1.03, 1],
    ["arc", 43, 0.64, 0.66, 0.72],
    ["arrow", 342, 3, 1.13, 1.24],
    ["bolt", 240, 12, 1.1, 1.1],
    ["arc", 37, 0.83, 0.61, 0.67],
    ["thrust", 96, 9, 1.12, 1.22],
    ["bolt", 260, 9, 1.05, 1.04],
    ["slam", 62, 33, 1.38, 1.48],
    ["arc", 145, 0.54, 1.2, 0.97],
    ["arc", 73, 1.36, 1.53, 1.55],
  ].map(([shape, range, width, pace, mul], id) => ({ shape, range, width, pace, mul, id }));
  const profile = (g) => g.bareHands || Temper.broken(g) ? {...specs[5],range:34,mul:.54,pace:.84} : specs[g.axe ? 10 : g.wt] || specs[0];
  const dot = (x, y, angle) => x * cos(angle) + y * sin(angle);
  const polar = (p, a, r) => ({ x: p.x + r * cos(a), y: p.y + r * sin(a) });
  const delta = (a) => Math.atan2(sin(a), cos(a));
  const wall = (x, y) => (P.d >= 0 ? !inCrypt(x, y) : !!pushOut(wx(x), wz(y)));
  function clearPath(a, b) {
    let n = Math.ceil(distance(a, b) / 10);
    for (let j = 1; j <= n; j++) if (wall(lerp(a.x, b.x, j / n), lerp(a.y, b.y, j / n))) return false;
    return true;
  }
  // 地面指定の魔法は壁の直前に着弾させる。照準先に敵がいない時にも使う。
  function ground(a, angle, range) {
    let p = { x: a.x, y: a.y },
      n = Math.ceil(range / 10);
    for (let i = 1; i <= n; i++) {
      let next = polar(a, angle, (range * i) / n);
      if (wall(next.x, next.y)) break;
      p = next;
    }
    return p;
  }
  function select(range, angle, limit = 0.57) {
    let best = null,
      value = Infinity;
    for (let e of Community14.targets()) {
      if (!open(e)) continue;
      let d = distance(P, e);
      if (d > range + reach(e)) continue;
      let diff = Math.abs(delta(Math.atan2(e.y - P.y, e.x - P.x) - angle));
      if (diff > limit || d + diff * 110 >= value || !clearPath(P, e)) continue;
      best = e;
      value = d + diff * 110;
    }
    return best;
  }
  // 円と扇形は、中心が角度外なら近い側の辺との距離を取る。
  function overlaps(p, a, e, s) {
    let x = e.x - p.x,
      y = e.y - p.y,
      d = Math.hypot(x, y),
      r = reach(e);
    if (s.shape === "slam") return distance(e, polar(p, a, s.range * 0.6)) <= s.width + r;
    if (d > s.range + r + (s.shape === "arc" ? 0 : s.width)) return false;
    let f = dot(x, y, a),
      q = Math.abs(y * cos(a) - x * sin(a));
    if (s.shape !== "arc") return f >= 0 && Math.hypot(f - clamp(f, 0, s.range), q) <= s.width + r;
    if (f <= 0 && d > r) return false;
    let angle = Math.abs(delta(Math.atan2(y, x) - a));
    if (angle <= s.width) return true;
    let diff = angle - s.width,
      t = clamp(d * cos(diff), 0, s.range);
    return Math.hypot(d * cos(diff) - t, d * sin(diff)) <= r;
  }
  function contacts(p, a, s) {
    return Community14.targets()
      .filter((e) => open(e) && overlaps(p, a, e, s) && clearPath(p, e))
      .sort((u, v) => distance(p, u) - distance(p, v));
  }
  const flights = [],
    pool = [];
  function shoot(a, range, width, speed, col, hit) {
    const p = { x: P.x, y: P.y };
    flights.push({ ...p, a, range, width, speed, col, hit, prev: new Map() });
  }
  // 直前フレームからの相対移動を解き、最初に円の表面に入った時刻を返す。
  function entry(x, y, dx, dy, r) {
    let c = x * x + y * y - r * r;
    if (c <= 0) return 0;
    let d = dx * dx + dy * dy,
      b = x * dx + y * dy,
      k = b * b - d * c;
    if (!d || b >= 0 || k < 0) return Infinity;
    let u = (-b - Math.sqrt(k)) / d;
    return u <= 1 ? u : Infinity;
  }
  function tick(dt) {
    if (!ready() || P.hp <= 0) return clear();
    for (let i = flights.length - 1; i >= 0; i--) {
      let v = flights[i],
        walk = Math.min(v.speed * dt, v.range),
        dx = walk * cos(v.a),
        dy = walk * sin(v.a),
        stop = 1,
        first = null,
        blocked = false;
      let steps = Math.ceil(walk / 5);
      for (let j = 1; j <= steps; j++)
        if (wall(v.x + (dx * j) / steps, v.y + (dy * j) / steps)) {
          stop = (j - 1) / steps;
          blocked = true;
          break;
        }
      for (let e of Community14.targets()) {
        if (!open(e) || distance(e, v) > walk + reach(e) + v.width + 45) continue;
        let p = v.prev.get(e) || e;
        let t = entry(v.x - p.x, v.y - p.y, dx - e.x + p.x, dy - e.y + p.y, reach(e) + v.width);
        v.prev.set(e, { x: e.x, y: e.y });
        if (t <= stop) {
          stop = t;
          first = e;
        }
      }
      v.x += dx * stop;
      v.y += dy * stop;
      v.range -= walk;
      if (first || blocked || v.range <= 0) {
        flights.splice(i, 1);
        burst(v, v.col, first ? 17 : 4, 1.1);
        if (first) v.hit(first, v);
      }
    }
  }
  function draw() {
    pool.forEach((g) => (g.visible = false));
    flights.forEach((v, i) => {
      if (!pool[i]) {
        let g = group(scene),
          m = new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false });
        let tail = new T.Mesh(new T.ConeGeometry(1, 1, 8).rotateZ(PI / 2).translate(-0.5, 0, 0), m);
        let core = new T.Mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xfff9ed }));
        let dust = new T.Sprite(
          new T.SpriteMaterial({
            map: glowMap,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        );
        g.add(tail, core, dust);
        pool.push(g);
      }
      let g = pool[i],
        w = v.width / U,
        [trail, core, dust] = g.children;
      g.visible = true;
      g.position.copy(point(v));
      g.position.y += 1.04;
      g.rotation.y = -v.a;
      trail.material.color.set(v.col);
      dust.material.color.set(v.col);
      core.scale.set(0.22, 0.52 * w, 0.52 * w);
      core.rotation.x = clock * 0.012;
      trail.scale.set(1.1 + 1.2 * w, 0.53 * w, 0.53 * w);
      dust.scale.setScalar((opt.softFx ? 2.2 : 5) * w);
    });
  }
  function clear() {
    flights.length = 0;
    pool.forEach((g) => (g.visible = false));
  }
  function impact(e, col, heavy) {
    sound("impact");
    burst(e, col, heavy ? 21 : 9, heavy ? 1.7 : 1.05);
    if (!opt.softFx) shake = Math.max(shake, heavy ? 0.14 : 0.046);
    P.mp = Math.min(A.mp, P.mp + 1 + A.mp * 0.008);
  }
  function attack(s, angle, el, magic) {
    let p = { x: P.x, y: P.y },
      heavy = s.id === 10 || s.id === 8;
    let col = Temper.broken(P.equip[0]) ? "#ffdfb6" : el
      ? elementColors[el]
      : P.equip[0].forged !== undefined
        ? FieldCore.tiers[P.equip[0].forged].color
        : magic
          ? "#85faff"
          : P.equip[0].plain || P.equip[0].initial9 || P.equip[0].set === 1
            ? "#ffc27c"
            : "#fff2cf";
    let power = [0.92, 0.96, 1.3][hero.combo] * s.mul,
      o = { magic, el };
    sound("hit");
    if (Duel.strike(power, o, (e) => overlaps(p, angle, e, s) && clearPath(p, e))) {
      Magic.spawn(P, 2.22, col, "slash", el, angle, 2);
      return;
    }
    if (s.shape === "bolt" || s.shape === "arrow") {
      shoot(angle, s.range, s.width, s.shape === "arrow" ? 780 : 530, col, (e, q) => {
        hitEnemy(e, power, o);
        impact(e, col, false);
        if (s.shape === "bolt") Magic.spawn(q, 0.72, col, "echo", el);
        if (s.id === 7)
          for (let other of Community14.targets())
            if (e !== other && open(other) && distance(q, other) <= 32 + reach(other) && clearPath(q, other))
              hitEnemy(other, power * 0.35, o);
      });
      return;
    }
    if (s.shape === "slam") {
      let c = polar(P, angle, s.range * 0.6);
      Magic.spawn(c, s.width / U, col, "area", el);
      burst(c, col, 19, 1.9);
    } else if (s.shape === "thrust") {
      let end = polar(p, angle, s.range);
      bolt(p, end, col);
      Magic.spawn(end, 0.58, col, "echo", el);
    } else {
      Magic.spawn(p, s.range / U, col, "slash", el, angle, hero.combo, s.width);
      if (s.id === 9) Magic.spawn(p, 1.1, col, "area", el);
    }
    let hits = contacts(p, angle, s);
    hits.forEach((e, i) => hitEnemy(e, power * (i ? (heavy ? 0.84 : 0.6) : 1), o));
    if (hits.length) impact(hits[0], col, heavy);
  }
  function skill(s, range, power, o, col) {
    const a = hero.angle,
      weapon = profile(P.equip[0]),
      far = range > 150;
    const n = s.kind === 0 ? 3 : 1;
    function apply(e, k) {
      let dealt = hitEnemy(e, k, o);
      if(e.pvp14)return;
      if (s.kind === 1) {
        let v = healBy(Math.min(dealt * 0.3, A.hp * 0.2));
        if (v) fly(P, "+" + v, "#91ffba", 23);
      }
      if (s.kind === 2) stun(e, 2.6);
      if (s.kind === 8) ignite(e, dealt * 1.1, 5, true);
      if (s.kind === 9) e.brk = 7;
    }
    const pulse = () => {
      if (!ready() || P.hp <= 0) return;
      const k = power * (n === 3 ? 0.45 : 1);
      if (far) {
        let width = { 1: 10, 2: 12, 7: 6, 8: 13, 9: 9 }[s.kind] || 7;
        shoot(a, range, width, s.kind === 7 ? 920 : 615, col, (e, q) => {
          apply(e, k);
          sound("impact");
          Magic.spawn(q, 0.84, col, "echo", s.el);
          if (s.kind === 8)
            for (let u of Community14.targets())
              if (!u.pvp14&&open(u) && u !== e && distance(q, u) < 43 + reach(u) && clearPath(q, u))
                ignite(u, k * A.mag * 0.4, 3);
        });
      } else {
        let spec =
          weapon.shape === "thrust"
            ? { ...weapon, range, width: 14 }
            : {
                shape: "arc",
                range,
                width: clamp(
                  (s.kind === 0 ? 0.8 : s.kind === 7 ? 0.47 : 1.14) *
                    (weapon.id === 10 ? 1.26 : weapon.id === 2 ? 0.76 : 1),
                  0.4,
                  1.5,
                ),
              };
        let list = contacts(P, a, spec);
        if (spec.shape === "arc")
          Magic.spawn(P, spec.range / U, col, "slash", s.el, a, hero.combo, spec.width);
        else bolt(P, polar(P, a, spec.range), col);
        for (let e of list) apply(e, k);
        if (list.length) sound("impact");
      }
    };
    for (let i = 0; i < n; i++)
      if (i) later(i * 110, pulse);
      else pulse();
  }
  return {
    profile,
    overlaps,
    contacts,
    tick,
    draw,
    clear,
    attack,
    skill,
    select,
    clearPath,
    ground,
    entry,
    shoot,
  };
})();
