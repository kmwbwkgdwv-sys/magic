"use strict";
// ボスは討伐から約20分で復活する。手下も同じ。
const BOSS_RESPAWN = 20 * 60 * 1000;
// 魔物。部族・群れ・単体の行動、ボスの攻撃、予告の範囲をここで扱う。
// 位置は「いちばん近い冒険者を追う」という同じ規則で各端末が計算する。
let hazards = [],
  shots = [],
  groups = [],
  shake = 0,
  bossNow = null;
function makeFoe(o) {
  let r = roleTable[o.role] || {
      hp: 1,
      atk: 1,
      range: 150,
      speed: 80,
      size: 1,
    },
    lv = Math.min(100, o.lv),
    kind = o.kind,
    z = Z;
  let e = {
    id: "m" + enemies.length,
    name: o.name || z.enemies[kind] + r.suffix,
    weak: z.weak[kind],
    resist: z.resist[kind],
    tint: z.tint,
    zone: z.id,
    bx: o.x,
    by: o.y,
    range: r.range,
    speed: r.speed,
    size: r.size,
    // 近づかないと気づかない。v13 で半分ほどに狭めた。
    aggro: { tribe: 170, pack: 190, solo: 130, giant: 110 }[o.den] || 180,
    delay: 24000,
    phase: (enemies.length * 1777) % 9000,
    flash: 0,
    freeze: 0,
    slow: 0,
    brk: 0,
    dot: 0,
    dotTime: 0,
    cd: 1 + (enemies.length % 5) * 0.3,
    mode: "idle",
    ang: 0,
    n: 0,
    slot: 0,
    pending: 0,
    up: true,
    ...o,
    lv,
  };
  e.x = e.bx;
  e.y = e.by;
  e.max = Math.ceil((55 + lv * 46 + lv * lv * 0.32) * r.hp * (o.tough || 1));
  e.dmg = (9 + lv * 6.6) * r.atk * (o.fierce || 1);
  Moon156.init(e);
  enemies.push(e);
  return e;
}
function populate() {
  enemies = [];
  hazards = [];
  shots = [];
  groups = [];
  nestReset = {};
  bossNow = null;
  Raid.reset();
  const den = () => (groups.push([]), groups.length - 1);
  const join = (g, o) => {
    const slot=groups[g].length;
    if(P.d<0) o.lv=Wild.level(o.x,o.y,slot,g,Z.id);
    let e = makeFoe({ ...o, grp: g, slot });
    groups[g].push(e);
    return e;
  };
  if (P.d >= 0) {
    let lv = Math.min(100, Z.lv + 3),
      hard = Z.abyss,
      o = hard
        ? { tough: 2.6, fierce: 1.6, delay: 240000 }
        : { tough: 1.5, fierce: 1.1, delay: 120000 };
    const team = (y, list) => {
      let g = den();
      list.forEach(([role, kind], i) =>
        join(g, {
          ...o,
          x: 450 + (i - (list.length - 1) / 2) * 82,
          y: y - (i % 2) * 44,
          lv,
          role,
          kind,
          den: "guard",
        }),
      );
    };
    if (hard) {
      team(1330, [
        ["grunt", 0],
        ["mage", 0],
        ["chief", 0],
        ["archer", 0],
      ]);
      team(1120, [
        ["wolf", 1],
        ["alpha", 1],
        ["wolf", 1],
        ["wolf", 1],
      ]);
      team(900, [["giant", 3]]);
    } else {
      team(1330, [
        ["grunt", 0],
        ["wolf", 1],
      ]);
      team(1110, [
        ["chief", 0],
        ["archer", 0],
      ]);
    }
    let b = makeFoe({
      x: crypt.boss.x,
      y: crypt.boss.y,
      kind: 4,
      role: "boss",
      boss: true,
      name: Z.boss,
      lv: Math.min(100, Z.lv + (hard ? 10 : 5)),
      tough: hard ? 115 : 26 + Math.min(13, Z.lv * 0.5),
      fierce: hard ? 3.1 : 1.9,
      // 討伐から約20分で復活する。
      delay: BOSS_RESPAWN,
      aggro: 0,
    });
    bossNow = b;
    if(Z.secret){
      for(let i=0;i<6;i++){
        const k=i%3;
        makeFoe({x:310+k*140,y:240+Math.floor(i/3)*125,lv:Z.lv,
          role:["wolf","mage","archer"][k],kind:k===0?1:0,
          name:["蝕晶サソリ","月蝕の術師","影縫いの弓兵"][k],crystal144:k===0,
          minion:i<3?.7:.35,den:"guard",grp:-1,tough:.58,delay:BOSS_RESPAWN})
      }
    }
    if ([4, 1, 8, 10, 11].includes(Z.id))
      for (let i = 0; i < 4; i++)
        makeFoe({
          x: 300 + i * 100,
          y: 250 + (i % 2) * 60,
          lv: Z.lv,
          role: i % 2 ? "archer" : "grunt",
          kind: 0,
          minion: i < 2 ? 0.66 : 0.33,
          tough: 0.7,
          delay: BOSS_RESPAWN,
          den: "guard",
          grp: -1,
        });
    return;
  }
  for (let t of territory(Z)) {
    let g = den(),
      x = Z.x + t.x,
      y = Z.y + t.y;
    if (t.kind === "tribe")
      for (let i = 0; i < t.n; i++)
        join(g, {
          x: x + Math.cos(i * 1.9) * (i ? 62 : 0),
          y: y + Math.sin(i * 1.9) * (i ? 62 : 0),
          role:
            Z.id===4 && Math.hypot(x-ox,y-oz)<65*U
              ? "grunt"
              : i === 0
                ? "chief"
                : ["grunt", "archer", "mage", "grunt"][(i - 1) % 4],
          kind: 0,
          den: "tribe",
        });
    else if (t.kind === "pack")
      for (let i = 0; i < t.n; i++)
        join(g, {
          x,
          y,
          role: i || Wild.level(x,y,i,g,Z.id)<3 ? "wolf" : "alpha",
          kind: 1,
          den: "pack",
        });
    else
      join(g, {
        x,
        y,
        role: t.kind,
        kind: t.kind === "giant" ? 3 : 2,
        den: t.kind,
      });
  }
  Outlands12.spawn(Z);
  Expanse144.populate(Z);
  Wildlife14.populate14(Z);
}
function rouse(e) {
  if (e.boss || e.minion) return;
  if (e.raid) {
    if (e.mode !== "wind") e.mode = "chase";
    return;
  }
  // 群れでも、気づいた仲間の近くにいるものだけが加わる。
  for (let m of groups[e.grp] || [e])
    if ((m.mode === "idle" || m.mode === "home") && (m === e || Math.hypot(m.x - e.x, m.y - e.y) < 300)) {
      m.mode = "chase";
      m.cd = Math.max(m.cd, 0.5 + m.slot * 0.35);
    }
}
function cancelAttack(e) {
  hazards = hazards.filter((h) => h.src !== e || h.t1 <= clock);
  if (e.mode === "wind") e.mode = "chase";
  e.dash = null;
}
// 予告つきの攻撃範囲。満ちた瞬間（t1）に中にいると当たる。
function hazard(e, o) {
  let h = {
    src: e,
    t0: clock,
    t1: clock + (o.delay || 900),
    k: 1,
    col: o.low ? "#ffc93d" : "#ff4a30",
    ail: "",
    life: 0,
    tick: 0,
    ...o,
  };
  hazards.push(h);
  return h;
}
function inHazard(h, p) {
  let dx = p.x - h.x,
    dy = p.y - h.y,
    d = Math.hypot(dx, dy);
  if (h.shape === "circle") return d < h.r;
  if (h.shape === "donut") return d > h.r1 && d < h.r;
  if (h.shape === "cone") {
    if (d > h.r) return false;
    let a = Math.atan2(dy, dx) - h.ang;
    return d < 24 || Math.cos(a) > Math.cos(h.half);
  }
  if (h.shape === "line") {
    let a = dx * Math.cos(h.ang) + dy * Math.sin(h.ang),
      b = -dx * Math.sin(h.ang) + dy * Math.cos(h.ang);
    return a > -(h.back || 0) && a < h.len && Math.abs(b) < h.w / 2;
  }
  if (h.shape === "safe") return h.spots.every((s) => distance(s, p) > h.r);
  return false;
}
function shoot(e, ang, o = {}) {
  shots.push({
    x: e.x,
    y: e.y,
    vx: Math.cos(ang) * (o.speed || 260),
    vy: Math.sin(ang) * (o.speed || 260),
    r: 17,
    life: 3.2,
    k: 0.8,
    col: elementColors[e.resist] || "#ffb070",
    src: e,
    ...o,
  });
}
function strikeHero(h, k) {
  return take(h.src.dmg * k * gapTaken(h.src.lv), { ail: h.ail, low: h.low, lv: h.src.lv });
}
function updateHazards(dt, play) {
  for (let h of hazards) {
    if (!h.done && clock >= h.t1) {
      h.done = true;
      if (h.hitFx !== false && h.shape !== "safe")
        burst(
          h.shape === "line"
            ? {
                x: h.x + (Math.cos(h.ang) * h.len) / 2,
                y: h.y + (Math.sin(h.ang) * h.len) / 2,
              }
            : h,
          h.col,
          h.src.boss ? 22 : 9,
          2,
        );
      if (play && !h.src?.calm151 && inHazard(h, P)) {
        let hit = strikeHero(h, h.k);
        if (hit && h.bind) hero.bind = h.bind;
      }
      Tamer.hazard(h);
      h.then?.();
      h.next = clock + 500;
    } else if (h.done && h.life && play && clock >= h.next) {
      h.next = clock + 500;
      if (!h.src?.calm151 && inHazard(h, P)) {
        take(A.hp * 0.035, { ground: true, foe: true });
        if (h.ail) {
          hero.status = h.ail;
          hero.ail = 3;
        }
        if (h.bind) hero.bind = 0.8;
      }
    }
  }
  hazards = hazards.filter((h) => clock < h.t1 + 160 + h.life);
  for (let s of shots) {
    if (s.homing) {
      let a = Math.atan2(P.y - s.y, P.x - s.x),
        v = Math.hypot(s.vx, s.vy),
        b = Math.atan2(s.vy, s.vx),
        d = Math.atan2(Math.sin(a - b), Math.cos(a - b));
      b += clamp(d, -s.homing * dt, s.homing * dt);
      s.vx = Math.cos(b) * v;
      s.vy = Math.sin(b) * v;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (Tamer.shot(s)) s.life = 0;
    s.life -= dt;
    if (P.d >= 0 && !inCrypt(s.x, s.y)) s.life = 0;
    if (play && !s.src?.calm151 && distance(s, P) < s.r + 11 && strikeHero(s, s.k) && !s.pierce)
      s.life = 0;
  }
  shots = shots.filter((s) => s.life > 0);
}
// 狙われる候補。煙幕の中の自分と、離れた仲間は除く。
function prey() {
  let list = [];
  if (P.hp > 0 && !(hero.smoke > 0)) list.push(P);
  list.push(...Tamer.prey());
  if (online) for (let a of activePeers()) if (a.d === P.d) list.push(a);
  return list;
}
function nearest(e, list) {
  let best = null,
    d = 1e9;
  for (let a of list) {
    let q = distance(a, e);
    if (q < d) {
      d = q;
      best = a;
    }
  }
  return [best, d];
}
function updateFoes(t, dt, play) {
  Wildlife14.tick();
  let best = 1e9,
    list = prey(),
    winding = enemies.filter((e) => e.mode === "wind" && !e.boss).length;
  target = null;
  for (let e of enemies) {
    if(e.asleep14)continue;
    let live = alive(e);
    e.flash -= dt;
    if (!live) {
      if (e.up) {
        e.up = false;
        e.mode = "idle";
        e.dash = null;
        e.pending = 0;
        e.dotTime = e.freeze = e.brk = e.slow = 0;
        hazards = hazards.filter((h) => h.src !== e);
        if (e.boss) e.awake = false;
      }
      continue;
    }
    if (Z.secret&&e.minion&&!e.up) {
      burst(e,"#d890ff",24,2.6);
      if(e.role==="mage"){sound("boss");announce("蝕王の召喚", "眷属を倒して結界を解け","#edacff")}
    }
    if (!e.up) {
      e.up = true;
      e.x = e.bx;
      e.y = e.by;
      e.provoked = false;
      e.born = clock;
    }
    let before = e.freeze > 0;
    e.freeze = Math.max(0, e.freeze - dt);
    e.slow = Math.max(0, e.slow - dt);
    e.brk = Math.max(0, e.brk - dt);
    e.cd -= dt;
    if (e.dotTime > 0) {
      e.dotTime -= dt;
      e.dotAcc = (e.dotAcc || 0) + dt;
      if (e.dotAcc >= 0.8) {
        let n = gapFixed(e.lv) ? 1 : Math.max(1, Math.round(e.dot * e.dotAcc));
        e.dotAcc = 0;
        if (ready()) {
          hurtEnemy(e, n);
          fly(e, "" + n, "#d8a0ff", 14);
        }
      }
    }
    if (e.push) {
      e.push.t -= dt;
      e.x += e.push.x * dt * 4;
      e.y += e.push.y * dt * 4;
      if (e.push.t <= 0) e.push = null;
    }
    if (e.boss) updateBoss(e, t, dt, list);
    else if (!e.freeze) winding += updateMob(e, t, dt, list, winding, before);
    if (play && !e.freeze) jab(e, dt);
    if(e.family14!==undefined&&P.d<0)avoidObjects(e);
    if (e.raid && !e.dash) {
      let out = pushOut(wx(e.x), wz(e.y), 0.1);
      if (out) {
        e.x = out.x * U + ox;
        e.y = out.z * U + oz;
      }
    }
    if (P.d >= 0) {
      e.x = clamp(e.x, e.y < 790 ? 130 : 310, e.y < 790 ? 770 : 590);
      e.y = clamp(e.y, 125, 1660);
    }
    let d = distance(e, P);
    if (d < best && open(e)) {
      best = d;
      target = e;
    }
  }
  updateHazards(dt, play);
  shake = Math.max(0, shake - dt);
}
function advance(e, x, y, v, dt) {
  let d = Math.hypot(x - e.x, y - e.y);
  if (d < 2) return d;
  let s = Math.min(d, v * (e.slow > 0 ? 0.5 : 1) * dt);
  e.x += ((x - e.x) / d) * s;
  e.y += ((y - e.y) / d) * s;
  e.step = clock;
  return d;
}
function patrol(e, t) {
  if (e.raid) return Raid.path(e);
  let a = (t + e.phase) * 0.00042;
  if (e.den === "pack") {
    // 群れはまとまって縄張りを巡る。
    let lead = t * 0.00022 + (e.grp || 0) * 1.7,
      b = e.slot * 2.1;
    return [
      e.bx + Math.cos(lead) * 150 + Math.cos(b) * 36 * Math.min(1, e.slot),
      e.by +
        Math.sin(lead * 1.3) * 120 +
        Math.sin(b) * 36 * Math.min(1, e.slot),
    ];
  }
  let r = { tribe: 26, solo: 95, giant: 60 }[e.den] || 12;
  return [e.bx + Math.sin(a) * r, e.by + Math.sin(a * 1.4 + e.slot) * r * 0.7];
}
// 戻り値は新しく攻撃の構えに入った数。
function updateMob(e, t, dt, list, winding) {
  // v15.5.5: 自分よりずっと強い襲撃の群れは、この端末の冒険者を狙わない。
  let [near, d] = nearest(e, e.calm151 ? list.filter((a) => a !== P) : list);
  if (e.dash) {
    let k = clamp((clock - e.dash.t0) / (e.dash.t1 - e.dash.t0), 0, 1);
    if (clock >= e.dash.t0) {
      e.x = lerp(e.dash.x0, e.dash.x1, k);
      e.y = lerp(e.dash.y0, e.dash.y1, k);
      e.step = clock;
    }
    if (k >= 1) {
      e.dash = null;
      e.mode = "chase";
    }
    return 0;
  }
  if (e.mode === "wind") {
    if (clock >= e.until) e.mode = "chase";
    return 0;
  }
  let away = Math.hypot(e.x - e.bx, e.y - e.by);
  if (e.minion && e.mode === "idle") e.mode = "chase";
  if (e.mode === "idle") {
    let [x, y] = patrol(e, t);
    advance(e, x, y, e.raid ? 112 : 60, dt);
    if (Math.hypot(x - e.x, y - e.y) > 3) e.ang = Math.atan2(y - e.y, x - e.x);
    // 昼寝中の巨獣や精霊は、近づくか攻撃するまで襲ってこない。
    if (near && !(P.d<0&&e.lv>3&&near.lv<=5&&Math.hypot(near.x-ox,near.y-oz)<55*U) && d < e.aggro * (hero.safe > 0 && near === P ? 0.4 : 1)) rouse(e);
    return 0;
  }
  if (e.mode === "home") {
    let [x, y] = patrol(e, t);
    if (advance(e, x, y, e.speed * 1.5, dt) < 14) e.mode = "idle";
    e.ang = Math.atan2(y - e.y, x - e.x);
    e.provoked = false;
    return 0;
  }
  if (!near || d > 560 || (away > 700 && !e.minion && !e.raid && P.d < 0)) {
    e.mode = "home";
    return 0;
  }
  e.ang = Math.atan2(near.y - e.y, near.x - e.x);
  let far = e.role === "archer" || e.role === "mage" || e.role === "solo";
  if (d < e.range * (far ? 1.05 : 1.12) && e.cd <= 0 && winding < 3) {
    mobAttack(e, near, d);
    return 1;
  }
  // 順番を待つ間は取り囲むように回り込む。
  let n = (groups[e.grp] || [e]).length,
    side = (e.slot / Math.max(1, n)) * TAU + clock * 0.00016,
    keep = far ? e.range * 0.72 : e.cd > 0.35 ? e.range + 42 : e.range * 0.6;
  if (far && d > e.range * 0.5 && d < e.range * 0.9) keep = d;
  let gx = near.x + Math.cos(side) * keep,
    gy = near.y + Math.sin(side) * keep;
  if (n === 1 || d > keep + 130) {
    gx = near.x - Math.cos(e.ang) * keep;
    gy = near.y - Math.sin(e.ang) * keep;
  }
  if (Math.hypot(gx - e.x, gy - e.y) > 9) advance(e, gx, gy, e.speed, dt);
  for (let m of groups[e.grp] || []) {
    if (m === e || !m.up) continue;
    let q = distance(m, e);
    if (q < 34 && q > 0.01) {
      e.x += ((e.x - m.x) / q) * 40 * dt;
      e.y += ((e.y - m.y) / q) * 40 * dt;
    }
  }
  return 0;
}
// v14.3: 予兆のない近接攻撃。すぐそばにいると、ためも予告の範囲もなく殴ってくる。
// 予告の攻撃だけをよけ続けて、格上の魔物を倒すことはできない。
const jabReach = (e) => 34 + 26 * (e.size || 1) + (e.boss ? 46 : 0);
function jab(e, dt) {
  e.jabCd = (e.jabCd ?? 0.9 + (e.slot || 0) * 0.3) - dt;
  if (e.jabCd > 0 || e.pvp14 || e.asleep14 || e.dash || e.calm151 || !open(e) || P.hp <= 0) return;
  if (e.boss ? !e.awake : e.mode !== "chase") return;
  if (distance(e, P) > jabReach(e)) return;
  e.jabCd = (e.boss ? 2.8 : 2) + ((e.n + (e.slot || 0)) % 4) * 0.25;
  e.jab = clock;
  e.ang = Math.atan2(P.y - e.y, P.x - e.x);
  if (take(e.dmg * 0.3 * gapTaken(e.lv), { lv: e.lv })) {
    burst(P, "#ffb08a", 5, 1.2);
  }
}
function mobAttack(e, p, d) {
  let a = e.ang,
    ail = e.zone === 4 || e.zone === 3 ? "" : Z.ail,
    kind = e.role;
  e.n++;
  e.mode = "wind";
  const wait = (ms, cd) => {
    e.until = clock + ms;
    e.wind0 = clock;
    e.cd = cd * (0.68 + ((e.n * 7 + e.slot * 3) % 5) * 0.08);
  };
  if(e.moon156 && e.n%2===1) return Moon156.attack(e,p,d,ail,wait);
  if(e.rim!==undefined){
    ail=rims12[e.rim].ail;
    if(kind==="giant"&&e.n%2){
      let x=p.x,y=p.y;
      hazard(e,{shape:"circle",x,y,r:74,delay:930,k:1.1,ail});
      hazard(e,{shape:"donut",x,y,r1:78,r:156,delay:1820,k:1.18,ail});
      wait(2220,3.7);return;
    }
  }
  if(e.family14!==undefined&&e.n%3===1){
    // 地域固有の予告。重なった予告には安全な隙間を残す。
    const theme=e.zone;
    if(theme===0||theme===5){
      for(let i of [-1,0,1]){
        const angle=a+i*.39;
        hazard(e,{shape:"line",x:e.x+cos(angle)*33,y:e.y+sin(angle)*33,ang:angle,len:Math.max(92,d+24),w:18,k:.73,delay:990,ail});
      }
      wait(1270,3.1);return
    }
    if(theme===1||theme===8){
      hazard(e,{shape:"donut",x:p.x,y:p.y,r:145,r1:54,k:1,delay:860,ail});
      hazard(e,{shape:"circle",x:p.x,y:p.y,r:52,k:1.06,delay:1560,ail});
      wait(1830,3.2);return
    }
    if(theme===2||theme===7){
      for(let j=0;j<3;j++)hazard(e,{shape:"circle",x:p.x+(j-1)*cos(a)*60,y:p.y+(j-1)*sin(a)*60,r:39,delay:800+j*320,k:.94,ail});
      wait(1760,3.3);return
    }
    if(theme===3||theme===6){
      hazard(e,{shape:"cone",x:e.x,y:e.y,ang:a,r:d+50,half:.6,delay:940,k:1,ail});
      wait(1280,2.9);return
    }

    const reach=e.kind===3?164:e.kind===2?118:82;
    if(e.kind===0||e.kind===1)hazard(e,{shape:"line",x:e.x,y:e.y,ang:a,len:Math.max(100,d+32),w:23,delay:740,k:1.11,ail});
    else hazard(e,{shape:e.kind===3?"donut":"circle",x:e.kind===3?e.x:p.x,y:e.kind===3?e.y:p.y,r:reach,r1:44,delay:1020,k:1.16,ail});
    wait(1290,2.8);return;
  }
  const lunge = (len, w, ms, k) => {
    hazard(e, {
      shape: "line",
      x: e.x,
      y: e.y,
      ang: a,
      len,
      w,
      delay: ms,
      k,
      back: 12,
    });
    e.dash = {
      t0: clock + ms - 120,
      t1: clock + ms + 60,
      x0: e.x,
      y0: e.y,
      x1: e.x + Math.cos(a) * (len - 24),
      y1: e.y + Math.sin(a) * (len - 24),
    };
  };
  if (kind === "grunt") {
    hazard(e, {
      shape: "cone",
      x: e.x,
      y: e.y,
      ang: a,
      half: 0.8,
      r: e.range + 20,
      delay: 720,
    });
    wait(950, 2);
  } else if (kind === "wolf") {
    lunge(Math.min(150, d + 50), 38, 620, 1);
    wait(850, 2.5);
  } else if (kind === "alpha") {
    if (e.n % 3 === 0) {
      hazard(e, {
        shape: "circle",
        x: e.x,
        y: e.y,
        r: 118,
        delay: 900,
        k: 1.15,
      });
      wait(1100, 2.2);
    } else {
      lunge(200, 46, 640, 1.1);
      wait(900, 1.9);
    }
  } else if (kind === "archer") {
    hazard(e, {
      shape: "line",
      x: e.x,
      y: e.y,
      ang: a,
      len: 330,
      w: 13,
      delay: 780,
      k: 0,
      hitFx: false,
      col: "#ff8a5a",
      then: () => shoot(e, a, { speed: 470, r: 12, life: 0.8, k: 1 }),
    });
    wait(950, 2.7);
  } else if (kind === "mage") {
    hazard(e, {
      shape: "circle",
      x: p.x,
      y: p.y,
      r: 54,
      delay: 1000,
      k: 1.1,
      ail,
    });
    wait(1100, 3);
  } else if (kind === "chief") {
    if (e.n % 3 === 0) {
      hazard(e, {
        shape: "circle",
        x: e.x,
        y: e.y,
        r: 135,
        delay: 1050,
        k: 1.2,
        low: true,
      });
      wait(1300, 2);
    } else {
      hazard(e, {
        shape: "cone",
        x: e.x,
        y: e.y,
        ang: a,
        half: 0.95,
        r: 118,
        delay: 860,
      });
      wait(1100, 2);
    }
  } else if (kind === "giant") {
    if (d > 130 || e.n % 3 === 2) {
      hazard(e, { shape: "circle", x: p.x, y: p.y, r: 74, delay: 1150 });
      wait(1300, 1.9);
    } else if (e.n % 3 === 0) {
      hazard(e, {
        shape: "circle",
        x: e.x,
        y: e.y,
        r: 165,
        delay: 1150,
        k: 1.1,
        low: true,
      });
      wait(1400, 2);
    } else {
      hazard(e, {
        shape: "cone",
        x: e.x,
        y: e.y,
        ang: a,
        half: 0.75,
        r: 155,
        delay: 950,
        k: 1.15,
      });
      wait(1250, 2);
    }
  } else if (e.n % 2) {
    // 単体の精霊やスライムは、飛びかかりと魔弾を使い分ける。
    if (d < 170) {
      hazard(e, { shape: "circle", x: p.x, y: p.y, r: 60, delay: 900, ail });
      e.dash = {
        t0: clock + 620,
        t1: clock + 900,
        x0: e.x,
        y0: e.y,
        x1: p.x,
        y1: p.y,
      };
      wait(1200, 2.2);
    } else {
      for (let i = -1; i <= 1; i++)
        hazard(e, {
          shape: "line",
          x: e.x,
          y: e.y,
          ang: a + i * 0.3,
          len: 260,
          w: 12,
          delay: 800,
          k: 0,
          hitFx: false,
          then: () => shoot(e, a + i * 0.3, { speed: 250, life: 1.3, ail }),
        });
      wait(1000, 2.5);
    }
  } else {
    hazard(e, {
      shape: "circle",
      x: p.x,
      y: p.y,
      r: 48,
      delay: 900,
      ail,
    });
    wait(1000, 2.3);
  }
}

// ---- ボス ----
// 攻撃の順番はサーバー時刻から決めるので、同じ部屋の全員が同じ技を見る。
const bossKit = (e, p, r) => {
  const own = (o, extra) => hazard(e, { ...o, ...extra });
  return {
    e,
    p,
    r,
    a: Math.atan2(p.y - e.y, p.x - e.x),
    aim: () => Math.atan2(p.y - e.y, p.x - e.x),
    circle: (x, y, rad, delay, o) =>
      own({ shape: "circle", x, y, r: rad, delay }, o),
    ring: (x, y, r1, rad, delay, o) =>
      own({ shape: "donut", x, y, r1, r: rad, delay }, o),
    cone: (ang, half, rad, delay, o) =>
      own({ shape: "cone", x: e.x, y: e.y, ang, half, r: rad, delay }, o),
    line: (x, y, ang, len, w, delay, o) =>
      own({ shape: "line", x, y, ang, len, w, delay }, o),
    safe: (n, rad, delay, o) => {
      let spots = Array.from({ length: n }, () => ({
        x: 190 + r() * 520,
        y: 180 + r() * 520,
      }));
      own({ shape: "safe", x: 450, y: 440, spots, r: rad, delay, k: 1.7 }, o);
    },
    shot: (ang, o) => shoot(e, ang, { r: 20, life: 4.5, ...o }),
    spot: () => ({ x: 150 + r() * 600, y: 150 + r() * 590 }),
    dash: (ang, len, w, delay, o) => {
      own({ shape: "line", x: e.x, y: e.y, ang, len, w, delay, back: 30 }, o);
      e.dash = {
        t0: clock + delay - 60,
        t1: clock + delay + 220,
        x0: e.x,
        y0: e.y,
        x1: e.x + Math.cos(ang) * (len - 40),
        y1: e.y + Math.sin(ang) * (len - 40),
      };
    },
    blink: (x, y) => {
      burst(e, "#c9a0ff", 30, 2);
      e.x = clamp(x, 150, 750);
      e.y = clamp(y, 150, 740);
      e.dash = null;
      burst(e, "#c9a0ff", 30, 2);
    },
  };
};
const moves = {
  rushes: (n, len = 330) => [
    "連続突進",
    (b) => {
      for (let i = 0; i < n; i++)
        later(i * 820, () => b.dash(b.aim(), len, 84, 620));
      return n * 820;
    },
  ],
  roar: (name, ail, half = 0.7) => [
    name,
    (b) => {
      b.cone(b.a, half, 350, 1050, { ail, k: 1.2 });
      return 1200;
    },
  ],
  rain: (name, n, rad, o) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++)
        later(i * 210, () => {
          let q = i % 3 ? b.spot() : b.p;
          b.circle(q.x, q.y, rad, 900, o);
        });
      return n * 210 + 500;
    },
  ],
  chase: (name, n, rad, o) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++)
        later(i * 430, () => b.circle(b.p.x, b.p.y, rad, 760, o));
      return n * 430;
    },
  ],
  halo: (name, o) => [
    name,
    (b) => {
      let { x, y } = b.e;
      b.ring(x, y, 115, 460, 1250, o);
      later(700, () => b.circle(x, y, 125, 1250, o));
      return 2100;
    },
  ],
  waves: (name, low) => [
    name,
    (b) => {
      let { x, y } = b.e;
      for (let i = 0; i < 4; i++)
        b.ring(x, y, i ? i * 125 - 10 : 0, (i + 1) * 125, 900 + i * 480, {
          low,
          k: 1.05,
        });
      return 2400;
    },
  ],
  split: (name, n, o) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++)
        b.line(b.e.x, b.e.y, b.a + (i - (n - 1) / 2) * 0.52, 640, 62, 1100, o);
      return 1300;
    },
  ],
  cross: (name, twice = true) => [
    name,
    (b) => {
      let { x, y } = b.e;
      const draw = (t, delay) => {
        for (let i = 0; i < 4; i++)
          b.line(x, y, t + (i * Math.PI) / 2, 680, 74, delay);
      };
      draw(b.a, 1050);
      if (twice) later(800, () => draw(b.a + Math.PI / 4, 1050));
      return 2000;
    },
  ],
  pull: (name) => [
    name,
    (b) => {
      hero.pull = { x: b.e.x, y: b.e.y, v: 92, until: clock + 1600 };
      b.circle(b.e.x, b.e.y, 215, 1850, { k: 1.5 });
      return 2000;
    },
  ],
  spears: (name, n) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++)
        later(i * 360, () => {
          let a = b.r() * TAU;
          b.line(
            b.p.x - Math.cos(a) * 420,
            b.p.y - Math.sin(a) * 420,
            a,
            840,
            44,
            800,
            { ail: "感電" },
          );
        });
      return n * 360 + 500;
    },
  ],
  stripes: (name, both) => [
    name,
    (b) => {
      const draw = (odd, flip) => {
        for (let i = odd; i < 7; i += 2)
          flip
            ? b.line(90, 140 + i * 100, 0, 720, 96, 1200)
            : b.line(140 + i * 103, 80, Math.PI / 2, 720, 98, 1200);
      };
      draw(0);
      later(900, () => draw(1));
      if (both) later(1800, () => draw(0, true));
      return both ? 3000 : 2200;
    },
  ],
  blinks: (name, n) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++)
        later(i * 950 + 200, () => {
          let a = hero.angle + Math.PI;
          b.blink(b.p.x + Math.cos(a) * 80, b.p.y + Math.sin(a) * 80);
          b.circle(b.e.x, b.e.y, 138, 690, { k: 1.1 });
        });
      return n * 950;
    },
  ],
  radial: (name, n, times, speed = 190) => [
    name,
    (b) => {
      for (let k = 0; k < times; k++)
        later(500 + k * 620, () => {
          for (let i = 0; i < n; i++)
            b.shot(b.a + ((i + (k % 2) / 2) / n) * TAU, { speed });
        });
      return times * 620 + 300;
    },
  ],
  fan: (name, n, times, o = {}) => [
    name,
    (b) => {
      for (let k = 0; k < times; k++)
        later(450 + k * 600, () => {
          let a = b.aim();
          for (let i = 0; i < n; i++)
            b.shot(a + (i - (n - 1) / 2) * 0.21, { speed: 260, ...o });
        });
      return times * 600 + 300;
    },
  ],
  sweep: (name, half = 1.2, rad = 265) => [
    name,
    (b) => {
      b.cone(b.a, half, rad, 1000, { k: 1.2 });
      return 1150;
    },
  ],
  double: (name) => [
    name,
    (b) => {
      b.cone(b.a - 0.75, 0.8, 330, 850, { k: 1.1 });
      later(520, () => b.cone(b.a + 0.75, 0.8, 330, 850, { k: 1.1 }));
      return 1500;
    },
  ],
  pools: (name, n, rad, o) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++) {
        let q = i ? b.spot() : b.p;
        b.circle(q.x, q.y, rad, 1000, { life: 6000, ...o });
      }
      return 1100;
    },
  ],
  homing: (name, n, speed = 150) => [
    name,
    (b) => {
      for (let i = 0; i < n; i++)
        later(300 + i * 160, () =>
          b.shot(b.a + (i - (n - 1) / 2) * 0.7, {
            speed,
            homing: 1.5,
            life: 5,
            r: 22,
            col: "#c78bff",
          }),
        );
      return 900;
    },
  ],
  veil: (name, n, rad) => [
    name,
    (b) => {
      b.safe(n, rad, 2500);
      return 2600;
    },
  ],
  slam: (name) => [
    name,
    (b) => {
      b.circle(b.e.x, b.e.y, 190, 1050, { low: true, k: 1.3 });
      return 1200;
    },
  ],
  rocks: (name) => [
    name,
    (b) => {
      b.circle(b.p.x, b.p.y, 84, 1050, { k: 1.1 });
      for (let i = 0; i < 3; i++) {
        let q = b.spot();
        b.circle(q.x, q.y, 70, 1250);
      }
      return 1200;
    },
  ],
  mirage: (name) => [
    name,
    (b) => {
      let { x, y } = b.e,
        q = b.spot();
      b.circle(x, y, 170, 1000, { k: 1.2 });
      b.blink(q.x, q.y);
      later(500, () => b.ring(b.e.x, b.e.y, 95, 260, 950));
      return 1700;
    },
  ],
  breath: (name) => [
    name,
    (b) => {
      for (let i = 0; i < 6; i++)
        later(i * 210, () =>
          b.cone(b.a - 0.95 + i * 0.38, 0.27, 520, 950, { k: 1.2 }),
        );
      return 2100;
    },
  ],
  dive: (name) => [
    name,
    (b) => {
      let { x, y } = b.p;
      b.circle(x, y, 165, 1350, { k: 1.4 });
      later(1150, () => {
        b.e.dash = {
          t0: clock,
          t1: clock + 200,
          x0: b.e.x,
          y0: b.e.y,
          x1: x,
          y1: y,
        };
      });
      return 1700;
    },
  ],
};
// [周期(ms), 移動速度, 通常の技, 怒り（体力50%以下）で加わる技]
const bosses = [
  [
    3300,
    88,
    [
      moves.rushes(2),
      moves.roar("氷獄の咆哮", "凍傷"),
      moves.rain("氷柱の雨", 7, 54),
    ],
    [moves.halo("凍てつく円環", { ail: "凍傷" }), moves.rushes(3)],
  ],
  [
    3600,
    46,
    [
      moves.split("大地割り", 3),
      moves.waves("踏み鳴らし", true),
      moves.rain("星落とし", 9, 62),
    ],
    [moves.pull("星喰いの引力"), moves.split("大地割り・烈", 5)],
  ],
  [
    3300,
    76,
    [moves.spears("雷槍", 4), moves.stripes("天罰"), moves.blinks("瞬転斬", 2)],
    [moves.radial("光輪", 14, 2), moves.blinks("瞬転斬・連", 3)],
  ],
  [
    3600,
    34,
    [
      moves.chase("根の槍", 4, 50),
      moves.fan("種子弾", 7, 1),
      moves.sweep("薙ぎ払い"),
    ],
    [
      moves.pools("毒の花粉", 4, 88, { ail: "毒" }),
      moves.fan("種子弾・乱", 9, 2),
    ],
  ],
  [
    3400,
    82,
    [
      moves.sweep("棍棒の一撃", 0.8, 200),
      moves.rushes(1, 420),
      moves.rocks("岩投げ"),
    ],
    [moves.slam("大地叩き"), moves.rushes(2, 380)],
  ],
  [
    3300,
    62,
    [
      moves.fan("砂の刃", 5, 2),
      moves.pools("流砂", 3, 105, { bind: 0.8 }),
      moves.mirage("蜃気楼"),
    ],
    [moves.homing("砂竜巻", 3, 130), moves.mirage("蜃気楼・幻")],
  ],
  [
    3300,
    66,
    [
      moves.pools("毒液溜まり", 4, 84, { ail: "毒" }),
      moves.sweep("尾撃", 1.7, 225),
      moves.rushes(1, 400),
    ],
    [moves.fan("毒の飛沫", 7, 2, { ail: "毒" }), moves.halo("大渦")],
  ],
  [
    3200,
    78,
    [
      moves.double("灼熱の大剣"),
      moves.cross("炎の十字"),
      moves.radial("獄炎弾", 12, 2),
    ],
    [moves.veil("獄炎陣", 4, 88), moves.rain("火柱", 10, 60, { ail: "火傷" })],
  ],
  [
    3100,
    58,
    [
      moves.homing("呪弾", 4),
      moves.waves("月輪", false),
      moves.chase("影の手", 5, 56, { ail: "呪い" }),
    ],
    [moves.veil("闇の帳", 3, 92), moves.mirage("月影渡り")],
  ],
  [
    3000,
    84,
    [
      moves.breath("冥府の息吹"),
      moves.dive("急降下"),
      moves.fan("翼撃", 9, 2),
      moves.halo("尾の旋風"),
    ],
    [
      moves.rain("隕炎", 12, 62, { life: 2200 }),
      moves.veil("冥界の門", 3, 88),
      moves.rushes(3),
    ],
  ],
  [
    2800,
    78,
    [
      moves.stripes("天罰・十字", true),
      moves.radial("堕天の光輪", 16, 3, 210),
      moves.blinks("瞬転斬", 3),
      moves.rain("堕星", 12, 66),
    ],
    [
      moves.pull("崩星"),
      moves.veil("終焉の光", 2, 88),
      moves.spears("雷槍・乱", 7),
    ],
  ],
  [
    2700,
    86,
    [
      moves.cross("深淵の十字"),
      moves.waves("終の月輪", false),
      moves.homing("深淵の眼", 6, 165),
      moves.split("断界", 5),
      moves.blinks("虚空斬", 3),
    ],
    [
      moves.veil("無明", 2, 84),
      moves.breath("深淵の息吹"),
      moves.pull("奈落"),
      moves.stripes("断罪", true),
    ],
  ],
];
const inHall = (p) => p.y < crypt.hall && p.d === P.d;
function updateBoss(e, t, dt, list) {
  let here = list.filter(inHall),
    [near, d] = nearest(e, here);
  if (!e.awake) {
    e.x += (e.bx - e.x) * Math.min(1, dt * 3);
    e.y += (e.by - e.y) * Math.min(1, dt * 3);
    e.ang = Math.PI / 2;
    // 近づくまでは眠っていて、互いに攻撃が当たらない。
    if (near && d < 235 && now() - (e.wakeLock || 0) > 0) {
      e.awake = true;
      e.wakeAt = clock;
      e.bound144 = false;
      e.previousLife = infoHP(e) / e.max;
      e.staggerUntil = 0;
      e.cycle = -1;
      e.busy = clock + 1900;
      e.rage = false;
      toast(e.name + " との戦いが始まった！");
      sound("boss");
      shake = 0.35;
      burst(e, "#ff8d5a", 80, 4);
    }
    return;
  }
  if (!here.length) {
    e.empty = (e.empty || 0) + dt;
    if (e.empty > (online ? 5 : 1)) {
      e.awake = false;
      e.dash = null;
      hazards = [];
      shots = [];
      e.pending = 0;
      if (!online) delete records[e.id];
    }
    return;
  }
  e.empty = 0;
  let [period, speed, base, extra] = bosses[Z.id],
    hp = infoHP(e) / e.max,
    list2 = hp <= 0.5 ? [...base, ...extra] : base;
  // 残り体力の節目で露出する核。攻撃予告は消さず、回避と反撃を両立させる。
  // 蝕王の反撃機会は眷属の撃破直後。結界の最中に弱点表示を出さない。
  const sealed = !!(Z.secret && Expanse144.summoned());
  if (sealed) e.staggerUntil = 0;
  if (Z.secret ? !sealed && e.bound144 : [0.75, 0.25].some((mark) => e.previousLife > mark && hp <= mark)) {
    e.staggerUntil = clock + 4500;
    Magic.spawn(e, 2.22, "#ffdc6a", "area", 7);
    burst(e, "#fff1a2", 40, 3.4);
    sound("level");
  }
  e.bound144 = sealed;
  e.previousLife = hp;
  if (hp <= 0.5 && !e.rage) {
    e.rage = true;
    toast(e.name + " が怒り狂う！");
    sound("boss");
    shake = 0.35;
    burst(e, "#ff5040", 90, 4);
  }
  if (hp <= 0.5) period *= 0.86;
  if (e.dash) {
    let k = clamp((clock - e.dash.t0) / (e.dash.t1 - e.dash.t0), 0, 1);
    if (clock >= e.dash.t0) {
      e.x = lerp(e.dash.x0, e.dash.x1, k);
      e.y = lerp(e.dash.y0, e.dash.y1, k);
      e.step = clock;
    }
    if (k >= 1) e.dash = null;
  }
  let cycle = Math.floor(t / period);
  if (cycle !== e.cycle && clock >= e.busy && !e.freeze) {
    e.cycle = cycle;
    let n = list2.length,
      i = (cycle + Math.floor(cycle / n) * 2) % n,
      [name, run] = list2[i];
    // 予告は自分の位置を狙う。ほかの人は自分の画面で自分への予告を見る。
    let kit = bossKit(e, inHall(P) && P.hp > 0 ? P : near, seed(cycle * 7919));
    e.move = name;
    e.moveAt = clock;
    e.busy = clock + Math.min(run(kit), period * 1.5);
    e.ang = kit.a;
  }
  if (!e.dash && !e.freeze && clock > e.busy - 250) {
    e.ang = Math.atan2(near.y - e.y, near.x - e.x);
    if (d > 95) advance(e, near.x, near.y, speed * (e.rage ? 1.25 : 1), dt);
  }
}
