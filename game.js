"use strict";
let P = null,
  Z,
  records = {},
  soloRecords = {},
  areaReady = false,
  enemies = [],
  effectsList = [],
  hero = {},
  target = null,
  nearby = null,
  clock = 0,
  queue = [];
let opt;
try {
  opt = JSON.parse(localStorage.getItem("av.settings"));
} catch {}
opt = {
  low: matchMedia("(pointer:coarse)").matches,
  music: 18,
  se: 48,
  mix: true,
  // 視点感度（%）と上下反転
  lookX: 100,
  lookY: 100,
  flip: false,
  wheel: 100,
  ...opt,
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  later = (ms, fn) => queue.push({ at: clock + ms, fn });
const job = () => jobs[P.jobs.at(-1)],
  jobName = () => job()?.name || "無職",
  jobRank = () => job()?.rank || 0,
  myLine = () => lines[job()?.line],
  areaKey = () => (P.d >= 0 ? "d" + P.d : "z" + Z.id);
// 同レベルの魔物からの報酬は維持し、後半ほど必要量を増やす。
const xpNeed = (lv = P.lv) =>
  Math.ceil(Math.floor(60 + lv * 28 + lv * lv * 0.35) * (1.45 + lv * 0.009));
const spTotal = (lv) => lv - 1 + Math.floor(lv / 5);
const nextLevel = () => {
  let j = job();
  if (j?.line !== undefined) return j.tier < 2 ? lineLevels[j.tier + 1] : 0;
  return levels[P.jobs.length] || 0;
};
function fresh(name) {
  return {
    name,
    beacons: [],
    worldVersion: 4,
    x: zones[4].x + home.x,
    y: zones[4].y + home.y,
    d: -1,
    lv: 1,
    xp: 0,
    gold: 60,
    sp: 0,
    ap: 0,
    stats: [0, 0, 0, 0, 0],
    jobs: [],
    learned: { 0: 1 },
    slots: [0, null, null, null],
    ult: null,
    quest: 0,
    kills: 0,
    hp: 1e9,
    mp: 1e9,
    food: 100,
    equip: starter(),
    items: [],
    mats: Array(9).fill(0),
    goods: { hp1: 4, mp1: 2, bread: 3, ice: 1 },
    tool: "ice",
    buffs: {},
    books: [],
    known: [],
    reg: {},
    holds: {},
    clears: Array(12).fill(0),
    chests: {},
    seen: {},
  };
}
// v1 / v2 のセーブを今の形に直す。レベル、転職、装備、金貨は残し、SPは全額返す。
function migrate(p) {
  let old = p.worldVersion || 1;
  if (old < 3) {
    let base = fresh(p.name);
    const convert = (g) => {
      let rank = [0, 1, 2, 4][g.rank] || 0,
        slot = [0, 2, 5][g.slot];
      let n = {
        slot,
        lv: g.lv,
        rank,
        name: g.name,
        value: gearPower(g.lv, rank),
      };
      if (!slot) n.wt = jobs[p.jobs.at(-1)]?.type ?? 0;
      let a = rollPerks(rank);
      if (a.length) n.a = a;
      return n;
    };
    let worn = starter();
    for (let g of p.equip.map(convert)) worn[g.slot] = g;
    p = {
      ...base,
      ...p,
      worldVersion: 4,
      equip: worn,
      items: p.items.map(convert),
      learned: base.learned,
      slots: base.slots,
      sp: spTotal(p.lv),
      goods: { ...base.goods, hp1: p.pots || 0 },
      clears: [...p.clears, 0, 0, 0].slice(0, 12),
      seen: {},
    };
    // 島の形が変わったので、いた地域の中央に置き直す。
    let [w, h] = old === 2 ? [5400, 4500] : [1800, 1500],
      z =
        zones[
          p.d >= 0
            ? p.d
            : clamp(Math.floor(p.x / w) + Math.floor(p.y / h) * 3, 0, 8)
        ];
    p.d = -1;
    p.x = z.x + home.x;
    p.y = z.y + home.y;
    delete p.pots;
    delete p.ward;
  }
  // v3座標の原点を新しい地図の中央へ移す。聖堂は独自座標を維持。
  if (old === 3) {
    if (p.d < 0) {
      p.x += 9000;
      p.y += 9000;
    }
    if (p.pin) {
      p.pin.x += 9000;
      p.pin.y += 9000;
    }
    p.worldVersion = 4;
  }
  p.beacons ??= [];
  return p;
}
function calc() {
  let s = P.stats.slice(),
    j = job(),
    b = {},
    flat = { atk: 0, mag: 0, def: 0, hp: 0, mp: 0, speed: 0 };
  const add = (k, v) => (b[k] = (b[k] || 0) + v);
  for (let id of P.jobs) s[jobs[id].focus] += jobs[id].bonus;
  for (let g of P.equip) {
    let fit = g.slot || !j || g.wt === j.type ? 1 : 0.7;
    for (let [k, v] of Object.entries(gearStats(g))) flat[k] += v * fit;
    for (let [k, v] of g.a || []) add(k, v);
  }
  let set = currentSet();
  if (set) add(...set.bonus);
  for (let [id, rank] of Object.entries(P.learned)) {
    let k = skills[id];
    if (k?.type !== "passive") continue;
    let v = passives[k.key][2] * rank;
    if (k.key === "el") add("e" + (j?.el || 0), v);
    else add(k.key, Math.abs(v));
  }
  for (let [k, v] of Object.entries(myLine()?.perk || {})) add(k, v);
  let [h, a, m, d, v] = s,
    n = (P.lv - 1) * ranks[jobRank()].growth,
    on = (k) => P.buffs[k] > now();
  let power = on("power") ? 1.25 : 1,
    swift = on("swift") ? 0.18 : 0,
    hungry = P.food <= 0 ? 0.75 : 1;
  const pct = (k) => 1 + (b[k] || 0);
  return {
    ...b,
    hp: Math.round((110 + n * 12 + h * 12 + flat.hp) * pct("hp")),
    mp: Math.round((60 + n * 2.2 + m * 2.4 + flat.mp) * pct("mp")),
    atk: (13 + n * 2.6 + a * 2.6 + flat.atk) * pct("atk") * power * hungry,
    mag: (13 + n * 2.6 + m * 2.7 + flat.mag) * pct("mag") * power * hungry,
    def: (n * 0.9 + d * 1.9 + flat.def) * pct("def"),
    speed: (157 + Math.min(80, v * 0.9) + flat.speed) * (pct("spd") + swift),
    st: 100 + v * 0.55,
    rate: Math.max(0.25, 0.44 - v * 0.0014) / (1 + (b.aspd || 0) + swift),
    regen: 17 + Math.min(v, 90) * 0.18,
    crit: 0.05 + v * 0.0008 + (b.crit || 0),
    cdr: Math.min(0.6, b.cdr || 0),
    guard: (1 - Math.min(0.5, b.dr || 0)) * (on("guard") ? 0.75 : 1),
    food: b.food || 0,
  };
}
function currentSet() {
  let id = P.equip[0].set;
  return id !== undefined && P.equip.every((g) => g.set === id)
    ? setList[id]
    : null;
}
let A;
function refresh(heal = false) {
  let old = A;
  A = calc();
  P.hp = heal ? A.hp : Math.min(P.hp, A.hp);
  P.mp = heal ? A.mp : Math.min(P.mp, A.mp);
  hero.st = Math.min(hero.st, A.st);
  dirty = true;
  return old;
}
function start(profile) {
  P = migrate(profile);
  $("scrim").hidden = true;
  hero = {
    dir: 1,
    st: 100,
    z: 0,
    jump: 0,
    dodge: 0,
    lock: 0,
    inv: 0,
    hit: 0,
    swing: 0,
    combo: 0,
    cool: {},
    hurt: 0,
    ward: 0,
    haste: 0,
    ail: 0,
    status: "",
    tick: 0,
    safe: 2,
    moving: false,
    angle: 0,
    shield: 0,
    count: 0,
    potion: 0,
    smoke: 0,
  };
  refresh();
  hero.st = A.st;
  $("title").hidden = $("edition").hidden = true;
  $("hud").hidden = false;
  resize();
  loadZone();
  soundOn();
  Stride.init();
  Stride.hud();
  updateHUD();
  save();
  if (P.quest === 0 && nearby?.act === "elder") show("elder");
}
function loadZone() {
  Magic.clear();
  Z = P.d >= 0 ? realms[P.d] : zones[zoneIndex(P)];
  effectsList = [];
  queue = [];
  target = null;
  populate();
  syncArea();
  hero.safe = 2;
  hero.ail = 0;
  hero.status = "";
  findNear();
  clearGround();
}
const gateOf = (z) =>
  z.abyss
    ? { x: zones[z.gate].x + abyssGate.x, y: zones[z.gate].y + abyssGate.y }
    : { x: z.x + dungeon.x, y: z.y + dungeon.y };
function moveTo(zone, x = home.x, y = home.y, inside = false) {
  let z = realms[zone];
  P.d = inside ? zone : -1;
  P.x = x + (inside ? 0 : z.x);
  P.y = y + (inside ? 0 : z.y);
  Object.assign(hero, { dodge: 0, jump: 0, z: 0, hurt: 0, pull: null });
  hide();
  loadZone();
  cameraYaw = inside || x === dungeon.x || x === abyssGate.x ? -Math.PI / 2 : 0;
  tilt = 0.24;
  hero.angle = cameraYaw;
  save();
  Stride.init();
  sendPosition(true);
  toast(
    (inside ? (z.abyss ? "超高難度　" : "地下聖堂　") : "") +
      Z.name +
      "　Lv." +
      Z.lv +
      "〜",
  );
}
function findNear() {
  let objects =
    P.d >= 0
      ? [
          { ...crypt.exit, name: "地上に戻る", act: "exit" },
          ...(P.chests[Z.id]
            ? [{ ...crypt.chest, name: "宝箱を開く", act: "chest" }]
            : []),
        ]
      : [
          ...(Z.id === 4 ? village : []),
          { ...dungeon, name: dungeons[Z.id], act: "gate" },
          ...abysses
            .filter((a) => a.gate === Z.id)
            .map((a) => ({ ...abyssGate, name: a.name, act: "abyss" })),
        ].map((o) => ({ ...o, x: o.x + Z.x, y: o.y + Z.y }));
  nearby = objects
    .filter((o) => distance(o, P) < 82)
    .sort((a, b) => distance(a, P) - distance(b, P))[0];
  if (!nearby && Stride.resource(point(P)))
    nearby = { act: "gather", name: Z.mat + "を採取" };
}
function infoHP(e, t = now()) {
  let a = records[e.id];
  return !a
    ? e.max
    : a.dead
      ? t - a.dead >= e.delay
        ? e.max
        : 0
      : t - a.at > 60000
        ? e.max
        : a.hp;
}
const guardsLeft = () =>
  enemies.filter((m) => !m.boss && !m.minion && infoHP(m) > 0).length;
function alive(e) {
  if (infoHP(e) <= 0) return false;
  if (e.boss) return !guardsLeft();
  // 手下は、ボスの体力が減ると現れる。
  if (e.minion) {
    let b = enemies.find((m) => m.boss);
    return b.awake && infoHP(b) > 0 && infoHP(b) / b.max < e.minion;
  }
  return true;
}
const open = (e) => alive(e) && (!e.boss || e.awake);
function gain(n) {
  let old = P.lv;
  P.xp += n;
  while (P.lv < 100 && P.xp >= xpNeed()) {
    P.xp -= xpNeed();
    P.lv++;
    P.ap += 3;
    P.sp += 1;
    if (P.lv % 5 === 0) {
      P.ap += jobRank();
      P.sp += 1;
    }
  }
  if (P.lv === 100) P.xp = 0;
  if (old !== P.lv) {
    refresh(true);
    sound("level");
    burst(P, "#ffe79a", 46, 2.6);
    return "　Lv." + P.lv + " に上昇！";
  }
  return "";
}
function obtain(item, force = false) {
  if (P.items.length >= 60 && !force) {
    P.gold += sellPrice(item);
    return "鞄満杯・自動売却 " + sellPrice(item) + " G";
  }
  P.items.push(item);
  return grades[item.rank] + " " + item.name;
}
const giveGood = (id, n = 1) => (P.goods[id] = (P.goods[id] || 0) + n);
const luck = () => 1 + (A.drop || 0) + (P.buffs.luck > now() ? 0.5 : 0);
function randomGear(set, rank) {
  let slot = Math.floor(Math.random() * 6),
    wt =
      Math.random() < 0.6 && job()
        ? job().type
        : Math.floor(Math.random() * 10),
    el = !slot && Math.random() < 0.35 ? 1 + Math.floor(Math.random() * 8) : 0;
  return gear(slot, set, rank, wt, el);
}
// 通常の魔物の戦利品。限定装備は低確率。
function loot(e) {
  let out = [],
    m = luck() * ({ chief: 5, alpha: 3, giant: 6, solo: 1.6 }[e.role] || 1),
    z = Z.id < 9 ? Z.id : Z.gate;
  if (Math.random() < 0.0028 * m)
    out.push(obtain(relic(z, Math.floor(Math.random() * relics[z].length))));
  else if (Math.random() < 0.011 * m)
    out.push(
      obtain(randomGear(setFrom("field", z), Math.random() < 0.2 ? 3 : 2)),
    );
  else if (Math.random() < 0.085 * m) {
    let r = Math.random();
    out.push(
      obtain(
        randomGear(setList[bandOf(e.lv)], r < 0.08 ? 2 : r < 0.42 ? 1 : 0),
      ),
    );
  }
  let food = ["wolf", "alpha"].includes(e.role) ? 0.3 : 0.06;
  if (Math.random() < food) {
    giveGood("meat");
    out.push("焼き肉");
  }
  if (Math.random() < 0.07) {
    let id = pick(["hp1", "hp1", "mp1", "ice", "venom", "slow"]);
    giveGood(id);
    out.push(goods[id].name);
  }
  return out;
}
function reward(e, r) {
  let key = areaKey() + "_" + e.id;
  if (P.seen[key] >= r.dead) return;
  P.seen[key] = r.dead;
  if (P.quest === 1 && e.zone === 4 && e.kind === 0)
    P.kills = Math.min(3, P.kills + 1);
  let big = e.boss
    ? Z.abyss
      ? 60
      : 22
    : ({ chief: 4, alpha: 2.4, giant: 6, solo: 1.5 }[e.role] || 1) *
      (P.d >= 0 ? 1.5 : 1) *
      (e.minion ? 0.3 : 1);
  let money = Math.ceil(
      big * (6 + e.lv * 1.35 + Math.random() * 7) * (1 + (A.gold || 0)),
    ),
    xp = Math.max(
      1,
      Math.floor(
        (20 + e.lv * 3.7) * big * clamp((e.lv + 8) / (P.lv + 4), 0.12, 1.5),
      ),
    );
  P.gold += money;
  const oldBag = P.items.length,
    beforeGoods = { ...P.goods };
  let icons = "";
  let msg = "+" + xp + " EXP　+" + money + " G",
    up = gain(xp);
  if (A.killMp) P.mp = Math.min(A.mp, P.mp + A.mp * A.killMp);
  if (Math.random() < 0.6) {
    let m = Z.id < 9 ? Z.id : Z.gate;
    P.mats[m] += e.boss ? 5 : 1;
    msg += "　" + zones[m].mat;
    icons += Artwork.mat(m);
  }
  if (e.boss) {
    P.clears[Z.id]++;
    P.chests[Z.id] = true;
    hazards = [];
    shots = [];
    msg = "踏破！ 北の宝箱へ　" + msg;
    let z = Z.id < 9 ? Z.id : Z.gate;
    if (Math.random() < 0.3 * luck())
      msg +=
        "　" +
        obtain(
          randomGear(
            Z.abyss ? setFrom("abyss", Z.id) : setFrom("boss", z),
            Math.random() < 0.15 ? 4 : 3,
          ),
        );
    if (!Z.abyss && Math.random() < 0.012 * luck()) findBook("boss");
    sound("clear");
  } else if (!e.minion) {
    let drops = loot(e);
    if (drops.length) msg += "　" + drops.join("　");
    let p = { chief: 0.003, giant: 0.004, alpha: 0.001 }[e.role] || 0.0002;
    if (Math.random() < p * luck()) findBook("field");
  }
  if (P.quest === 1 && P.kills === 3) msg += "　村長に報告しよう";
  fly(e, "+" + xp + " EXP", "#8fffd5");
  for (let id in goods)
    if ((P.goods[id] || 0) > (beforeGoods[id] || 0))
      icons += Artwork.item(goods[id]);
  for (let g of P.items.slice(oldBag)) icons += Artwork.gear(g);
  toast(msg + up, (e.boss ? Artwork.chest : "") + icons);
  save();
}
function fly(a, txt, col, size = 19) {
  effectsList.push({
    x: a.x + (Math.random() - 0.5) * 22,
    y: a.y - 28,
    txt,
    col,
    size,
    time: 0.85,
    max: 0.85,
  });
}
function fx(x, y, size, col, angle = null) {
  effectsList.push({ x, y, size, col, angle, time: 0.28, max: 0.28 });
}
function bolt(a, b, col) {
  effectsList.push({
    x: a.x,
    y: a.y - 15,
    to: { x: b.x, y: b.y - 13 },
    col,
    time: 0.2,
    max: 0.2,
  });
}
// 被ダメージ。ground は環境と床、low はジャンプでよけられる攻撃。
function take(n, o = {}) {
  if (hero.safe > 0 || P.hp <= 0) return false;
  if (!o.ground && hero.inv > 0) {
    if (!hero.perfect) {
      hero.perfect = true;
      P.mp = Math.min(A.mp, P.mp + A.mp * 0.04);
      fly(P, "回避！", "#9cffee");
      sound("evade");
    }
    return false;
  }
  if (o.low && hero.z > 9) {
    fly(P, "跳躍！", "#9cffee");
    sound("evade");
    return false;
  }
  if (hero.hurt > 0 && !o.ground) return false;
  if (!o.ground && A.null && Math.random() < A.null) {
    fly(P, "無効！", "#d9c8ff");
    hero.hurt = 0.3;
    return false;
  }
  let lv = o.lv || P.lv,
    v = Math.ceil(
      Math.max(1, o.ground ? n : n * (1 - A.def / (A.def + 70 + 3.2 * lv))) *
        (o.ground ? 1 : A.guard) *
        (hero.ward > 0 ? 0.45 : 1),
    );
  if (hero.shield > 0 && !o.ground) {
    let s = Math.min(hero.shield, v);
    hero.shield -= s;
    v -= s;
    fly(P, "障壁 " + Math.ceil(s), "#9fe8ff");
  }
  P.hp = Math.max(0, P.hp - v);
  dirty = true;
  hero.hurt = 0.42;
  hero.rest = 4;
  hero.fight = 4;
  if (o.ail) {
    hero.status = o.ail;
    hero.ail = 4;
  }
  if (v) {
    fly(P, "−" + v, "#ff9499");
    sound("hurt");
    if (!o.ground) shake = Math.min(0.3, 0.08 + (v / A.hp) * 0.7);
  }
  if (P.hp <= 0 && A.revive && !(hero.revive > clock)) {
    hero.revive = clock + A.revive * 1000;
    P.hp = Math.ceil(A.hp * 0.6);
    hero.safe = 2.5;
    burst(P, "#fff2ae", 60, 3);
    toast("固有特性　不屈の復活！");
    sound("heal");
  }
  return true;
}
function healBy(n) {
  let v = Math.ceil(Math.min(A.hp - P.hp, n));
  if (v <= 0) return 0;
  P.hp += v;
  dirty = true;
  return v;
}
// 弱点、耐性、会心、固有特性をまとめて計算する。
function hitEnemy(e, power, { el = 0, magic = false, skill = null } = {}) {
  let n =
      (magic ? A.mag : A.atk) *
      power *
      (0.93 + Math.random() * 0.14) *
      (1 + (A["e" + el] || 0)),
    tag = "",
    col = "#ffefae",
    size = 18;
  if (hero.status === "呪い" && hero.ail > 0) n *= 0.75;
  if (skill) n *= 1 + (A.skill || 0);
  if (e.boss && e.staggerUntil > clock) n *= 1.35;
  if (A.rage && P.hp < A.hp / 2) n *= 1 + A.rage;
  if (A.wrath) n *= 1 + A.wrath * (1 - P.hp / A.hp);
  if (e.brk > 0) n *= 1.25;
  if (A.allWeak || (el && el === e.weak)) {
    n *= 1.5 * (1 + (A.weak || 0));
    tag = "弱点 ";
    col = elementColors[el] || "#ffd27a";
    size = 22;
  } else if (el && el === e.resist) {
    n *= 0.55;
    tag = "耐性 ";
    col = "#aab4bf";
    size = 15;
  }
  if (A.tenth && ++hero.count % (A.every || 10) === 0) {
    n *= A.tenth;
    tag += "極撃 ";
    size = 25;
  }
  if (Math.random() < A.crit) {
    n *= 1.6 + (A.critDmg || 0);
    tag += "会心 ";
    size += 2;
    col = "#ffd24a";
  }
  n = Math.max(1, Math.round(n));
  hurtEnemy(e, n);
  fly(e, tag + n, col, size);
  burst(e, elementColors[el], skill ? 13 : 6, 1);
  e.provoked = true;
  rouse(e);
  if (!e.boss && e.role !== "giant") {
    let d = Math.max(1, distance(e, P));
    e.push = {
      x: ((e.x - P.x) / d) * (skill ? 95 : 50),
      y: ((e.y - P.y) / d) * (skill ? 95 : 50),
      t: 0.14,
    };
  }
  hero.fight = 4;
  if (A.ls) healBy(Math.min(n * A.ls, A.hp * 0.04));
  if (A.burn) ignite(e, n * A.burn);
  if (A.freeze && Math.random() < A.freeze) stun(e, 1.6);
  return n;
}
function stun(e, s) {
  e.freeze = Math.max(e.freeze, e.boss ? Math.min(0.9, s * 0.3) : s);
  if (!e.boss) cancelAttack(e);
}
function ignite(e, total, sec = 4) {
  let v = total / sec;
  if (!(e.dotTime > 0) || v > e.dot) e.dot = v;
  e.dotTime = Math.max(e.dotTime || 0, sec);
}
function aimAt(range) {
  if (target && distance(target, P) < range + 40) {
    hero.angle = Math.atan2(target.y - P.y, target.x - P.x);
    hero.dir = target.x > P.x ? 1 : -1;
    return true;
  }
}
const ready = () => areaReady && (!online || connected);
const reach = (e) => (e.boss ? 46 : e.role === "giant" ? 26 : 8);
function inFront(e, range) {
  let d = distance(P, e);
  return (
    d <= range + reach(e) &&
    (d < 30 || Math.cos(Math.atan2(e.y - P.y, e.x - P.x) - hero.angle) > 0.05)
  );
}
function basic() {
  if (
    hero.dodge > 0 ||
    hero.hit > 0 ||
    !ready() ||
    ["gather", "eat", "drink", "reload", "tool"].includes(hero.stride.clip)
  )
    return;
  hero.safe = 0;
  if (!hero.moving) hero.angle = cameraYaw;
  let type = job()?.type,
    magic = magicTypes.includes(type),
    far = farTypes.includes(type),
    range = far ? 235 : type === 6 ? 94 : 76,
    el = P.equip[0].el || 0;
  hero.swing = 0.22;
  hero.hit = A.rate * (hero.haste > 0 ? 0.65 : 1);
  hero.combo = hero.comboTime > 0 ? (hero.combo + 1) % 3 : 0;
  hero.comboTime = 1.1;
  if (!Stride.aim) aimAt(range);
  else hero.angle = cameraYaw;
  let bow = P.equip[0].wt === 3;
  Stride.clip(
    bow ? "shoot" : "attack",
    Math.max(0.19, Math.min(0.39, hero.hit * 0.94)),
    0.39,
    () => {
      if (hero.dodge || P.hp <= 0 || !ready()) return;
      resolveAttack(type, magic, far, range, el);
    },
  );
}
function resolveAttack(type, magic, far, range, el) {
  let power = [0.92, 0.96, 1.3][hero.combo] * (far ? 0.86 : 1),
    col = el ? elementColors[el] : magic ? "#97efff" : "#fff4ce",
    hits = 0;
  sound("hit");
  if (far) {
    if (target && inFront(target, range)) {
      bolt(P, target, col);
      hitEnemy(target, power, { el, magic });
      hits++;
    }
    fx(P.x, P.y, 30, col, hero.angle);
  } else {
    Magic.spawn(P, range / U, col, "slash", el, hero.angle, hero.combo);
    fx(P.x, P.y, range, col, hero.angle);
    for (let e of enemies)
      if (open(e) && inFront(e, range)) {
        hitEnemy(e, power * (hits ? 0.6 : 1), { el, magic });
        hits++;
      }
  }
  if (hits) {
    sound("impact");
    P.mp = Math.min(A.mp, P.mp + 1 + A.mp * 0.008);
  }
}
const skillCd = (s) => s.cd * (1 - A.cdr),
  skillMp = (s) => Math.max(1, Math.round(s.mp * (1 - (A.mpCost || 0)))),
  skillPower = (s) => s.power * (1 + 0.15 * ((P.learned[s.id] || 1) - 1));
function cast(id) {
  let s = skills[id];
  if (!s || hero.dodge > 0 || hero.cool[id] > 0 || !ready()) return;
  if (P.mp < skillMp(s)) {
    toast("魔力が足りません");
    return;
  }
  Stride.clip("cast", 0.45, 0.4, () => Stride.foley("fiber", 0.6));
  P.mp -= skillMp(s);
  dirty = true;
  hero.cool[id] = skillCd(s);
  hero.safe = 0;
  hero.swing = 0.22;
  hero.hit = Math.max(hero.hit, 0.28);
  if (!hero.moving) hero.angle = cameraYaw;
  let col = elementColors[s.el],
    p = skillPower(s),
    magic = s.magic ?? A.mag > A.atk,
    range = s.range * (1 + (A.area || 0)),
    o = { el: s.el, magic, skill: s };
  sound(s.type === "ult" ? "ult" : "skill");
  burst(P, col, s.type === "ult" ? 60 : 18, s.type === "ult" ? 3 : 1.4);
  if (s.kind === 5) {
    Magic.spawn(P, 1.59, "#70ffbd", "heal", 7);
    let v = healBy(
      (A.hp * s.heal * (1 + 0.15 * ((P.learned[id] || 1) - 1)) + A.mag * 0.5) *
        (1 + (A.heal || 0)),
    );
    fly(P, "+" + v, "#91ffba", 23);
    fx(P.x, P.y, 60, "#90ffbb");
    hero.ail = 0;
    sound("heal");
    return;
  }
  if (!Stride.aim) aimAt(range);
  else hero.angle = cameraYaw;
  const strikeAll = (list, power = p) => {
    for (let e of list) hitEnemy(e, power, o);
    if (list.length) sound("impact");
    return list;
  };
  const around = (c, r) =>
    enemies.filter((e) => open(e) && distance(c, e) <= r + reach(e));
  if (s.type === "ult") {
    let r = s.radius * (1 + (A.area || 0)),
      c =
        farTypes.includes(s.wt) && target && distance(target, P) < range + 40
          ? { x: target.x, y: target.y }
          : {
              x: P.x + Math.cos(hero.angle) * 60,
              y: P.y + Math.sin(hero.angle) * 60,
            };
    Magic.spawn(c, r / U, col, "ult", s.el);
    hero.inv = Math.max(hero.inv, 0.6);
    for (let i = 0; i < 4; i++)
      later(i * 130, () => {
        let k = i === 3;
        fx(c.x, c.y, r * (0.5 + i * 0.17), col);
        burst(c, col, k ? 90 : 26, k ? 4.5 : 2.4);
        strikeAll(around(c, r), p * (k ? 0.55 : 0.15));
        shake = Math.max(shake, k ? 0.34 : 0.12);
      });
    return;
  }
  if (s.kind === 3) {
    Magic.spawn(P, range / U, col, "area", s.el);
    fx(P.x, P.y, range, col);
    fx(P.x, P.y, range * 0.6, col);
    strikeAll(around(P, range));
    return;
  }
  if (s.kind === 11) {
    let c =
        target && distance(target, P) < range + 40
          ? { x: target.x, y: target.y }
          : {
              x: P.x + Math.cos(hero.angle) * 120,
              y: P.y + Math.sin(hero.angle) * 120,
            },
      r = s.radius * (1 + (A.area || 0));
    Magic.spawn(c, r / U, col, "area", s.el);
    fx(c.x, c.y, r, col);
    later(260, () => {
      fx(c.x, c.y, r, col);
      burst(c, col, 34, 2.4);
      strikeAll(around(c, r));
    });
    return;
  }
  const center =
    range > 150 && target && inFront(target, range) && ![4, 6].includes(s.kind)
      ? target
      : P;
  Magic.spawn(
    center,
    center === P ? Math.min(2.36, range / U) : 1.56,
    col,
    s.kind === 6 ? "heal" : "area",
    s.el,
  );
  if (range <= 150 && ![4, 6].includes(s.kind))
    Magic.spawn(P, Math.min(4, range / U), col, "slash", s.el, hero.angle, 2);
  if (s.kind === 10) {
    hero.rush = {
      x: Math.cos(hero.angle),
      y: Math.sin(hero.angle),
      t: 0.24,
      seen: new Set(),
      p,
      o,
      col,
    };
    hero.inv = Math.max(hero.inv, 0.26);
    return;
  }
  if (s.kind === 4) hero.haste = 6;
  if (s.kind === 6) {
    hero.shield = Math.max(
      hero.shield,
      A.hp * (0.16 + s.tier * 0.03) * (1 + (A.heal || 0)),
    );
    hero.shieldTime = 8;
    fx(P.x, P.y, 56, "#9fe8ff");
  }
  let far = range > 150,
    hits = far
      ? target && inFront(target, range) && open(target)
        ? [target]
        : []
      : enemies.filter((e) => open(e) && inFront(e, range));
  fx(P.x, P.y, far ? 34 : range, col, hero.angle);
  for (let e of hits) if (far) bolt(P, e, col);
  if (s.kind === 0) {
    for (let i = 0; i < 3; i++)
      later(i * 110, () => strikeAll(hits.filter(open), p * 0.45));
    return;
  }
  for (let e of hits) {
    let n = hitEnemy(e, p, o);
    if (s.kind === 1) {
      let v = healBy(Math.min(n * 0.3, A.hp * 0.2));
      if (v) fly(P, "+" + v, "#91ffba");
    }
    if (s.kind === 2) stun(e, 2.6);
    if (s.kind === 8) ignite(e, n * 1.1, 5);
    if (s.kind === 9) e.brk = 7;
  }
  if (hits.length) sound("impact");
}
function act(k) {
  if (!P || page || P.hp <= 0 || Landscape.portrait()) return;
  if (k === "use") {
    if (nearby?.act === "gather") Stride.gather();
    else if (nearby) show(nearby.act);
    return;
  }
  if (k === "jump" && hero.jump <= 0 && !hero.dodge && hero.st >= 12) {
    Stride.jump();
  }
  if (k === "dodge" && hero.lock <= 0 && hero.jump <= 0) {
    if (hero.st < 30) {
      toast("スタミナ不足");
      return;
    }
    hero.st -= 30;
    hero.lock = 1.05;
    hero.inv = 0.4;
    hero.perfect = false;
    hero.dodge = 0.23;
    Magic.spawn(P, 0.93, "#96eeff", "echo");
    let [x, y] = motion();
    hero.dx = x || y ? x : Math.cos(cameraYaw);
    hero.dy = x || y ? y : Math.sin(cameraYaw);
    sound("jump");
  }
  if (k === "hit") basic();
  if (k === "ult") {
    if (P.ult === null) show("skill");
    else cast(P.ult);
  }
  if (k[0] === "s" && k.length === 2) {
    let id = P.slots[+k[1] - 1];
    if (id === null) show("skill");
    else cast(id);
  }
  if (["hp", "mp", "food", "tool"].includes(k)) quick(k);
}
// すぐに使うボタン。足りない量に合う薬を自動で選ぶ。
function quickList(k) {
  let type = { hp: "heal", mp: "mana", food: "food" }[k],
    lack = {
      hp: 1 - P.hp / A.hp,
      mp: 1 - P.mp / A.mp,
      food: 100 - P.food,
    }[k],
    list = Object.values(goods).filter((g) => g.type === type && P.goods[g.id]);
  return {
    list,
    lack,
    chosen:
      list.find((g) => g.v >= lack) ||
      list.at(-1) ||
      Object.values(goods).find((g) => g.type === type),
  };
}
function quick(k) {
  if (k === "tool") return useGood(P.tool);
  const { list, lack, chosen } = quickList(k);
  if (!list.length) {
    toast(
      { hp: "回復薬", mp: "魔力回復薬", food: "食べ物" }[k] +
        "がありません。道具屋で買えます",
    );
    return;
  }
  if (lack < (k === "food" ? 5 : 0.02)) {
    toast(
      { hp: "HPは満タンです", mp: "魔力は満タンです", food: "満腹です" }[k],
    );
    return;
  }
  useGood(chosen.id);
}
function useGood(id, commit = false) {
  let g = goods[id];
  if (!g || !P.goods[id]) {
    toast(g ? g.name + "がありません" : "道具を鞄で選んでください");
    return false;
  }
  if (hero.potion > 0 || (g.type === "heal" && hero.sip > 0)) return false;
  if (!commit) {
    if (hero.stride.clip !== "idle" || hero.dodge) return false;
    Stride.clip(
      g.type === "food" ? "eat" : g.type === "foe" ? "tool" : "drink",
      0.735,
      0.53,
      () => {
        if (P.hp > 0) {
          Stride.foley("fiber", 0.8);
          useGood(id, true);
        }
      },
    );
    if (page) hide();
    return true;
  }
  if (g.type === "foe") {
    let list = enemies.filter((e) => open(e) && distance(e, P) < 210);
    if (!list.length && g.v !== "smoke") {
      toast("近くに敵がいません");
      return false;
    }
    fx(P.x, P.y, 210, g.color);
    burst(P, g.color, 50, 3);
    if (g.v === "smoke") hero.smoke = 5;
    for (let e of list) {
      e.provoked = true;
      rouse(e);
      if (g.v === "ice") stun(e, e.boss ? 4 : 3.5);
      if (g.v === "venom") ignite(e, Math.max(A.atk, A.mag) * 4, 8);
      if (g.v === "slow") e.slow = 8;
      if (g.v === "crack") e.brk = 10;
    }
  } else if (g.type === "heal") {
    let n = healBy(
      A.hp *
        g.v *
        (1 + (A.heal || 0)) *
        (myLine()?.perk.food ? 1.5 : 1) *
        // 深淵の迷宮では薬が半分しか効かない。
        (Z.abyss ? 0.5 : 1),
    );
    hero.sip = 5;
    fly(P, "+" + n, "#91ffba", 22);
  } else if (g.type === "mana") {
    P.mp = Math.min(A.mp, P.mp + A.mp * g.v);
    fly(P, "魔力 +" + Math.round(A.mp * g.v), "#8fc4ff", 20);
  } else if (g.type === "food") {
    P.food = Math.min(100, P.food + g.v * (myLine()?.perk.food ? 1.5 : 1));
    if (id === "stew") P.buffs.feast = now() + 120000;
    fly(P, "満腹 " + Math.round(P.food), "#ffd08a");
  } else {
    P.buffs[g.v] = now() + buffTime[g.v] * 1000;
    if (g.v === "ward") hero.ail = 0;
    fly(P, g.name, g.color);
  }
  hero.potion = 0.8;
  if (!--P.goods[id]) delete P.goods[id];
  burst(P, g.color, 14, 1);
  sound(g.type === "foe" ? "skill" : "heal");
  refresh();
  return true;
}
function walk(dx, dy) {
  if (P.d >= 0) {
    const ok = (x, y) =>
      [
        [12, 0],
        [-12, 0],
        [0, 12],
        [0, -12],
      ].every(([a, b]) => inCrypt(x + a, y + b));
    if (ok(P.x + dx, P.y)) P.x += dx;
    if (ok(P.x, P.y + dy)) P.y += dy;
    return;
  }
  P.x += dx;
  P.y += dy;
  avoidObjects();
  keepAshore(P);
  if (Z.id === 4)
    for (let h of houses) {
      let x = P.x - h.x,
        y = P.y - h.y;
      if (Math.abs(x) < 68 && Math.abs(y) < 46) {
        if (68 - Math.abs(x) < 46 - Math.abs(y)) P.x = h.x + (x > 0 ? 68 : -68);
        else P.y = h.y + (y > 0 ? 46 : -46);
      }
    }
}
function hunger(dt) {
  let old = P.food,
    rate =
      (0.075 + (hero.moving ? 0.045 : 0) + (hero.fight > 0 ? 0.06 : 0)) *
      Math.max(0.2, 1 - A.food);
  P.food = Math.max(0, P.food - rate * dt);
  for (let [n, s] of [
    [25, "お腹が空いてきた。食べ物を使おう"],
    [0.001, "空腹で力が出ない！ HPが減っていく"],
  ])
    if (old >= n && P.food < n) {
      toast(s);
      sound("hurt");
      refresh();
    }
}
function update(dt) {
  const paused = !!page;
  // 同期中や再接続中も歩けるようにし、戦いだけを止める。
  let play = !paused && P.hp > 0;
  if (!paused || online) {
    clock += dt * 1000;
    let due = queue.filter((q) => q.at <= clock);
    if (due.length) {
      queue = queue.filter((q) => q.at > clock);
      for (let q of due) q.fn();
    }
    updateFoes(now(), dt, play && ready());
  }
  if (P.hp <= 0) {
    if (paused && page === "dead") return;
    show("dead");
    return;
  }
  if (!play) {
    hero.moving = false;
    hero.stride.ax = hero.stride.az = 0;
    sendPosition();
    return;
  }
  for (let k of [
    "dodge",
    "lock",
    "inv",
    "hit",
    "swing",
    "hurt",
    "ward",
    "haste",
    "ail",
    "safe",
    "rest",
    "fight",
    "comboTime",
    "potion",
    "sip",
    "smoke",
    "shieldTime",
    "bind",
  ])
    hero[k] = Math.max(0, (hero[k] || 0) - dt);
  if (!hero.shieldTime) hero.shield = 0;
  for (let k in hero.cool) if ((hero.cool[k] -= dt) <= 0) delete hero.cool[k];

  let full = P.food > 25;
  if (!hero.lock && !hero.stride.sprinting)
    hero.st = Math.min(A.st, hero.st + dt * A.regen * (full ? 1 : 0.5));
  if (P.food > 0 && (!hero.rest || A.hpr || P.buffs.feast > now()))
    P.hp = Math.min(
      A.hp,
      P.hp +
        dt *
          A.hp *
          ((hero.rest ? 0 : full ? 0.016 : 0.005) +
            (A.hpr ? 0.005 * A.hpr : 0)) *
          (P.buffs.feast > now() ? 3 : 1),
    );
  // 魔力は戦闘中も少しずつ戻り、戦いを離れると速く戻る。
  P.mp = Math.min(
    A.mp,
    P.mp +
      dt *
        (0.8 + A.mp * (hero.fight > 0 ? 0.014 : 0.045)) *
        (1 + (A.mpr || 0)) *
        (full ? 1 : 0.6),
  );
  hunger(dt);
  if (myLine()?.perk.shield && !(hero.aegis > clock)) {
    hero.aegis = clock + 15000;
    hero.shield = Math.max(hero.shield, A.hp * myLine().perk.shield);
    hero.shieldTime = 15;
  }
  let [x, y] = motion(),
    speed =
      A.speed *
      (hero.haste ? 1.35 : 1) *
      (hero.bind ? 0.5 : 1) *
      (hero.ail && hero.status === "凍傷" ? 0.6 : 1);
  if (hero.dodge) {
    x = hero.dx;
    y = hero.dy;
    speed = 470;
  }
  if (hero.rush) {
    let r = hero.rush;
    x = r.x;
    y = r.y;
    speed = 760;
    r.t -= dt;
    fx(P.x, P.y, 24, r.col);
    for (let e of enemies)
      if (open(e) && !r.seen.has(e) && distance(e, P) < 52 + reach(e)) {
        r.seen.add(e);
        hitEnemy(e, r.p, r.o);
        sound("impact");
        if (e.boss) r.t = 0;
      }
    if (r.t <= 0) hero.rush = null;
  }
  Stride.drive(x, y, speed, dt, !!hero.dodge || speed === 760);
  if (hero.pull?.until > clock) {
    let d = Math.max(1, distance(P, hero.pull));
    if (d > 30)
      walk(
        ((hero.pull.x - P.x) / d) * hero.pull.v * dt,
        ((hero.pull.y - P.y) / d) * hero.pull.v * dt,
      );
  }
  if (hero.moving) {
    // 境目を行き来しても何度も読み直さないよう、少し踏み込んでから切り替える。
    if (P.d < 0 && zoneIndex(P) !== Z.id && regionGap > 5) {
      loadZone();
      toast(Z.name + "　Lv." + Z.lv + "〜");
    }
  }
  Frontier.discover();
  if (held) basic();
  hero.tick += dt;
  if (hero.tick >= 1) {
    hero.tick = 0;
    let shelter = P.d >= 0 ? crypt.exit : { x: Z.x + home.x, y: Z.y + home.y };
    if (
      Z.ail &&
      !(P.buffs.ward > now()) &&
      distance(P, shelter) > 135 &&
      !(P.d >= 0 && P.y < crypt.hall)
    ) {
      hero.status = Z.ail;
      hero.ail = 3;
    }
    if (hero.ail > 0) {
      if (["毒", "火傷"].includes(hero.status) && P.hp > A.hp * 0.1)
        take(Math.ceil(A.hp * 0.016), { ground: true });
      if (hero.status === "感電") hero.st = Math.max(0, hero.st - 9);
    }
    // 空腹だけで倒れることはない。
    if (P.food <= 0 && P.hp > A.hp * 0.08)
      take(Math.ceil(A.hp * 0.012), { ground: true });
    for (let k in P.buffs)
      if (P.buffs[k] <= now()) {
        delete P.buffs[k];
        refresh();
      }
  }
  findNear();
  sendPosition();
  if (dirty && Date.now() - lastSave > 3500) save();
}
// 転職。どの役職でも、その役職に合う武器を1つ受け取る。
function enterJob(id) {
  let g = jobWeapon(jobs[id], P.lv),
    old = P.equip[0];
  P.jobs.push(id);
  if (old.wt !== g.wt || gearScore(g) >= gearScore(old)) {
    P.equip[0] = g;
    obtain(old, true);
  } else obtain(g, true);
  P.learned[jobs[id].skills[0]] = 1;
  let free = P.slots.indexOf(null);
  if (free >= 0) P.slots[free] = jobs[id].skills[0];
  refresh(true);
  return g;
}
function applyBook(line) {
  let old = myLine();
  P.sp = spTotal(P.lv);
  P.learned = { 0: 1 };
  P.slots = [0, null, null, null];
  P.ult = null;
  P.jobs = [];
  if (line.rank === 3) {
    P.lv = 1;
    P.xp = P.ap = P.sp = 0;
    P.stats = [0, 0, 0, 0, 0];
    let base = starter();
    P.equip = P.equip.map((g, i) => {
      if (wearable(g)) return g;
      obtain(g, true);
      return base[i];
    });
  }
  if (!P.known.includes(line.id)) P.known.push(line.id);
  let g = enterJob(line.steps[0]);
  hero.cool = {};
  hero.shield = 0;
  return [g, old];
}
let ac,
  musicGain,
  seGain,
  beat = 0;
function mix() {
  try {
    if (navigator.audioSession)
      navigator.audioSession.type = opt.mix ? "ambient" : "auto";
  } catch {}
}
function soundOn() {
  mix();
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    musicGain = ac.createGain();
    seGain = ac.createGain();
    musicGain.connect(ac.destination);
    seGain.connect(ac.destination);
    volume();
    setInterval(() => {
      if (!P || document.hidden || !opt.music) return;
      let fight = bossNow?.awake;
      // ボス戦では低く速い旋律に変わる。
      if (!fight && beat % 2) {
        beat++;
        return;
      }
      let i = fight ? beat : beat >> 1,
        n = fight
          ? [
              0, 0, 7, 0, 8, 0, 7, 3, 0, 0, 7, 0, 10, 8, 7, 3, -4, -4, 3, -4, 5,
              3, 2, 0, -5, -5, 2, -5, 8, 7, 5, 2,
            ][i % 32]
          : [
              0, 7, 12, 14, 15, 14, 7, 3, -5, 2, 7, 10, 14, 10, 7, 2, -4, 3, 8,
              12, 15, 12, 8, 3, -2, 5, 10, 14, 17, 14, 10, 5,
            ][i % 32];
      if (i % 8 === 0)
        tone(110 * 2 ** (n / 12), fight ? 1.4 : 2.9, 0.17, "sine", 0, true);
      if (fight && i % 2 === 0) tone(62, 0.16, 0.2, "triangle", 0, true);
      tone(
        (fight ? 147 : 220) * 2 ** (n / 12),
        fight ? 0.4 : 1.3,
        0.13,
        fight ? "triangle" : "sine",
        0,
        true,
      );
      beat++;
    }, 192);
  } catch {}
}
function volume() {
  if (ac) {
    musicGain.gain.value = opt.music / 100;
    seGain.gain.value = opt.se / 100;
  }
}
function tone(f, len, amp, wave, delay = 0, m = false) {
  if (!ac) return;
  let osc = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + delay;
  osc.type = wave;
  osc.frequency.value = f;
  osc.connect(g);
  g.connect(m ? musicGain : seGain);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.start(t);
  osc.stop(t + len + 0.02);
}
function sound(s) {
  let notes = {
    hit: [160, 90],
    skill: [330, 660],
    level: [440, 554, 659, 880],
    evade: [600, 890],
    jump: [240, 450],
    heal: [520, 785],
    impact: [82, 56],
    hurt: [112, 66],
    ult: [196, 392, 587, 784],
    clear: [392, 523, 659, 784, 1046],
    boss: [98, 92, 73, 65],
    book: [523, 784, 1046, 1318, 1568],
    coin: [660, 990],
  }[s] || [380];
  notes.forEach((f, i) =>
    tone(
      f,
      ["level", "clear", "book", "boss"].includes(s) ? 0.6 : 0.21,
      0.18,
      "triangle",
      i * (s === "clear" || s === "book" ? 0.11 : 0.068),
    ),
  );
}
