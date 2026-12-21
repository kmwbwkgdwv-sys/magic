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
// v14.3: 1体の経験値は魔物のレベルが上がるほど大きく増える（2次の曲線）。
// 次のレベルまでの必要経験値は「同じレベルの魔物をおよそ何体倒すか」から計算する。
// Lv.1は16、Lv.10は58、Lv.30は186、Lv.50は362、Lv.100は1012。
const unitXp14 = (lv) => Math.round(12 + lv * 4 + lv * lv * 0.06);
// 次のレベルまでの体数。Lv.1は9体、Lv.10は17体、Lv.30は35体、Lv.50は53体、Lv.99は97体。
const huntCount141 = (lv) => Math.round(8 + lv * 0.9);
const xpNeed = (lv = P.lv) => unitXp14(lv) * huntCount141(lv);
// 古いセーブの経験値を、今の曲線での割合に直す。
const huntSteps141 = [[10,10],[30,30],[50,50],[80,70],[100,100]];
const xpNeed141 = (lv) => Math.floor(20 + lv * 3.7) * (huntSteps141.find(([limit]) => lv < limit) || huntSteps141.at(-1))[1];
function updateXp141(p) {
  if (!p.xpCurve141) {
    const need = xpNeed141(p.lv);
    const old = Math.floor(20 + p.lv * 3.7) * (p.lv < 10 ? 30 : 80);
    p.xp = p.lv >= 100 ? 0 : clamp(Math.round(((p.xp || 0) * need) / old), 0, need - 1);
    p.xpCurve141 = true;
  }
  if (!p.xpCurve143) {
    const need = xpNeed(p.lv);
    p.xp = p.lv >= 100 ? 0 : clamp(Math.round(((p.xp || 0) * need) / xpNeed141(p.lv)), 0, need - 1);
    p.xpCurve143 = true;
  }
}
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
    worldVersion: 7,
    xpCurve141: true,
    xpCurve143: true,
    outer12:[],tokens12:Array(8).fill(0),
    stones:FieldCore.init().stones,echo9:{areas:[],claims:[],made:0,slain:0},
    x: zones[4].x + home.x,
    y: zones[4].y + home.y,
    d: -1,
    lv: 1,
    xp: 0,
    gold: 100,
    sp: 0,
    ap: 0,
    stats: [0, 0, 0, 0, 0],
    jobs: [],
    // 技は自分で覚えて、自分で枠にセットするまでない。
    learned: {},
    slots: [null, null, null, null],
    ult: null,
    quest: 0,
    kills: 0,
    hp: 1e9,
    mp: 1e9,
    food: 100,
    equip: starter(),
    items: [],
    mats: Array(9).fill(0),
    // 道具も、自分で買ってボタンにセットするまでない。
    goods: {},
    tool: null,
    belt13: { hp: null, mp: null, food: null, tool: null },
    pets13: [],
    bossT13: {},
    buffs: {},
    books: [],
    known: [],
    reg: {},
    holds: {},
    clears: Array(12).fill(0),
    chests: {},
    seen: {},
    ...journey(),
  };
}
// v8 で増えた記録。魔導書、転職の経歴、依頼、外見など。
function journey() {
  return {
    tomes: {},
    lore: [null, null, null, null, null],
    career: [],
    turns: 0,
    tasks: {},
    boards: [],
    done: {},
    track: null,
    tally: {},
    raid: 0,
    towns: ["mirte"],
    face: [0, 0, 0],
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
      xpCurve141: !!p.xpCurve141,
      xpCurve143: !!p.xpCurve143,
      worldVersion: 6,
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
  // v3座標を従来の地図の原点へ移す。聖堂は独自座標を維持。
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
  // v7 までのセーブに、v8 の記録を足す。就いたことのある職は経歴に数える。
  if (!p.career) {
    Object.assign(p, { ...journey(), ...p });
    p.career = [...new Set(p.jobs)];
    p.turns = p.jobs.length;
  }
  // 聖堂座標は不変。地上の座標とピンのみを新原点へ平行移動。
  if(old>=3&&old<6){
    if(p.d<0){p.x+=12000;p.y+=12000}
    if(p.pin){p.pin.x+=12000;p.pin.y+=12000}
  }
  // 地上の既存地点を一律420 m移動。ダンジョン座標は独立。
  if(old>=3&&old<7){
    if(p.d<0){p.x+=10500;p.y+=10500}
    if(p.pin){p.pin.x+=10500;p.pin.y+=10500}
  }
  p.worldVersion=7;
  updateXp141(p);
  // v13: 道具のボタンは自分でセットする形に。今まで持っていた品はそのまま割り当てる。
  if (!p.belt13) {
    const first = (type) => Object.values(goods).find((g) => g.type === type && p.goods?.[g.id])?.id || null;
    p.belt13 = { hp: first("heal"), mp: first("mana"), food: first("food"), tool: p.goods?.[p.tool] ? p.tool : null };
  }
  p.pets13 ??= [];
  p.bossT13 ??= {};
  p.outer12??=[];p.tokens12??=Array(8).fill(0);
  p.stones??=FieldCore.init().stones;
  p.echo9??={areas:[],claims:[],made:0,slain:0};
  p.clears[12]??=0;
  p.ore14 ??= {};
  // 旧版で序章をクリアした人にも最初の一冊を渡す。売却後の空の台帳は維持。
  p.rec14 ??= p.quest>=2 ? {s0_0:1} : {};
  p.hold14 ??= {};
  p.ground14 ??= {};
  Temper.init(p);
  Mentors155.migrate(p);

  return p;
}
function calc() {
  let s = P.stats.slice(),
    j = job(),
    b = {},
    flat = { atk: 0, mag: 0, def: 0, hp: 0, mp: 0, speed: 0 };
  const add = (k, v) => (b[k] = (b[k] || 0) + v);
  if(P.echo9.areas.length===9) add("hp",.05);
  for (let id of P.jobs) s[jobs[id].focus] += jobs[id].bonus;
  for (let g of P.equip) {
    if (Temper.broken(g)) continue;
    let fit = g.slot || !j || g.wt === j.type ? 1 : 0.7;
    for (let [k, v] of Object.entries(gearStats(g))) flat[k] += v * fit;
    for (let [k, v] of g.a || []) add(k, v);
  }
  for (let part of loadouts12(P.equip)) if (part.step) add(...part.bonus);
  for (let [id, rank] of Object.entries(P.learned)) {
    let k = skills[id];
    if (k?.type !== "passive" || k.tome !== undefined) continue;
    let v = passives[k.key][2] * rank;
    if (k.key === "el") add("e" + (j?.el || 0), v);
    else add(k.key, Math.abs(v));
  }
  // 魔導書の心得は、秘伝枠に入れたものだけが効く。
  for (let id of P.lore) {
    let k = skills[id];
    if (!k || !canUse(k)) continue;
    let v = k.v * (1 + 0.25 * ((P.learned[id] || 1) - 1));
    if (k.lore === "el") add("e" + (j?.el || 0), v);
    else if (k.lore === "bare") {
      if (P.equip.slice(1, 5).every((g) => g.plain)) {
        add("atk", v);
        add("mag", v);
      }
    } else add(k.lore, v);
  }
  // v14.3: 「転職の恩恵」（刻印による底上げと恩恵）はなくした。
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
    // v14.6: レベルと能力値の伸びを少し下げ、そのぶん装備の性能を上げた（gearStats）。
    hp: Math.round((110 + n * 11 + h * 10.5 + flat.hp) * pct("hp")),
    mp: Math.round((60 + n * 2.2 + m * 2.2 + flat.mp) * pct("mp")),
    atk: (13 + n * 2.2 + a * 2.1 + flat.atk) * pct("atk") * power * hungry,
    mag: (13 + n * 2.2 + m * 2.2 + flat.mag) * pct("mag") * power * hungry,
    def: (n * 0.8 + d * 1.6 + flat.def) * pct("def"),
    speed: (157 + Math.min(80, v * 0.9) + flat.speed) * (pct("spd") + swift),
    st: 100 + v * 0.55,
    rate: Math.max(0.25, 0.44 - v * 0.0014) / (1 + (b.aspd || 0) + swift),
    regen: 17 + Math.min(v, 90) * 0.18,
    crit: 0.05 + v * 0.0008 + (b.crit || 0),
    cdr: Math.min(0.6, b.cdr || 0),
    cast: Math.min(0.5, b.cast || 0),
    mpCost: Math.min(0.6, b.mpCost || 0),
    guard: (1 - Math.min(0.5, b.dr || 0)) * (on("guard") ? 0.75 : 1),
    food: b.food || 0,
  };
}
function currentSet() {
  let id = P.equip[0].set;
  return id !== undefined && P.equip.every((g) => g.set === id && !Temper.broken(g))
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
  Vendors145.begin(null);
  P = migrate(profile);
  delete P.tipLog146;
  Spoils1561.reset();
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
  settleLoadout();
  refresh();
  Stride.init();
  Stride.hud();
  updateHUD();
  if (P.hp <= 0) return Temper.rescue(true);
  save();
  if (P.quest === 0 && nearby?.act === "elder") show("elder");
}
function loadZone() {
  Combat.clear();
  Forge.clear();
  Magic.clear();
  Arcana.clear();
  Town.rush();
  Z = P.d >= 0 ? realms[P.d] : zones[zoneIndex(P)];
  effectsList = [];
  queue = [];
  target = null;
  populate();
  syncArea();
  Tamer.arrive();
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
  Vendors145.begin(null);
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
      (rimAt12(P)||Z).name +
      "　Lv." +
      (rimAt12(P)||Z).lv +
      "〜",
  );
}
// 町の入口へ移る。王都は北門を入ったところから始まる。
function enterTown(id) {
  let t = townOf(id),
    p = unitsOf(townAt(t, ...(t.big ? [0, -33] : t.id === "mirte" ? [0, 0] : [0, 1.5])));
  moveTo(t.zone, p.x - zones[t.zone].x, p.y - zones[t.zone].y);
  visitTown();
  if (t.big) cameraYaw = hero.angle = Math.PI / 2;
  Stride.init();
}
// 町に足を踏み入れたら名前を覚え、転移陣の行き先に加える。
const shownTown13 = {};
function visitTown() {
  if (P.d >= 0) return;
  let t = inTown(wx(P.x), wz(P.y));
  if (t === hero.town) return;
  hero.town = t;
  if (!t) return;
  let first = !P.towns.includes(t.id);
  if (first) P.towns.push(t.id);
  if(P.shelter11!==t.id){P.shelter11=t.id;dirty=true;}
  // 戦闘中や、同じ町を少し前に表示したときは出さない（出入りのたびに邪魔にならないように）。
  let busy = hero.fight > 0 || hero.rest > 0 || enemies.some((e) => e.mode !== "idle" && e.mode !== "home" && alive(e) && distance(e, P) < 700);
  if (first || (!busy && now() - (shownTown13[t.id] || 0) > 120000)) {
    shownTown13[t.id] = now();
    announce(t.name, first ? t.note : "Lv." + (t.difficulty||zones[t.zone].lv) + "〜 の地方", "#ffe3a0");
  }
  if (first) save();
}
function findNear() {
  Mentors155.wait();
  let objects =
    P.d >= 0
      ? [
          { ...crypt.exit, name: "地上に戻る", act: "exit" },
          ...(P.chests[Z.id]
            ? [{ ...crypt.chest, name: "宝箱を開く", act: "chest" }]
            : []),
        ]
      : [
          { ...dungeon, name: dungeons[Z.id], act: "gate" },
          ...abysses
            .filter((a) => a.gate === Z.id)
            .map((a) => ({ ...abyssGate, name: a.name, act: "abyss" })),
        ].map((o) => ({ ...o, x: o.x + Z.x, y: o.y + Z.y }));
  if (P.d < 0) {
    for (let n of Town.visitors(84))
      objects.push({
        x: n.x,
        y: n.y,
        name: n.name,
        act: n.id === "garudo" && P.quest < 2 ? "elder" : "talk",
        npc: n.id,
      });
    objects.push(...Saga.spots());
  }
  if (P.d < 0) objects.push(...Waygate.spots());
  objects.push(...Exchange14.spots());
  nearby = objects
    .filter((o) => distance(o, P) < (o.reach || 82))
    .sort((a, b) => distance(a, P) - distance(b, P))[0];
  nearby = Tamer.offer() || nearby;
}
// ---- v14.3: 巣（部族の野営地や群れ）の湧き直し ----
// 2体以上の群れは、1体ずつは戻らない。全滅してから10秒後にそろって戻る。
// 全滅していなくても、近くに冒険者がいなくなれば（60 m）、倒れた仲間が元どおりになる。
const NEST_BACK = 10000,
  NEST_FAR = 60 * U;
let nestReset = {};
const nestOf = (e) =>
  !e.boss && !e.minion && !e.raid && (e.den === "tribe" || e.den === "pack") && groups[e.grp]?.length > 1 ? groups[e.grp] : null;
// 群れが最後にそろって戻った時刻。これより前に倒れた記録は、もう倒れていない。
function nestEpoch(list, t, recs = records) {
  let ep = nestReset[list[0].grp] || 0,
    last = 0;
  for (let m of list) {
    let a = recs[m.id];
    if (!a || !(a.dead > ep)) return ep;
    last = Math.max(last, a.dead);
  }
  return last + NEST_BACK <= t ? last + NEST_BACK : ep;
}
// 倒れたままか。巣の仲間は群れの規則、それ以外は1体ずつの待ち時間で決める。
function stillDead(e, a, t) {
  if (!a?.dead) return false;
  if(e.minion&&bossNow&&a.dead<(records[bossNow.id]?.wake144||0))return false;
  let list = nestOf(e);
  return list ? a.dead > nestEpoch(list, t) : t - a.dead < e.delay;
}
// 1秒ごとに巣を見る。全滅から10秒たった巣と、誰も近くにいなくなった巣（60 m）は、倒れた仲間を戻す。
// 戻すときは記録も満タンに書き直すので、あとから来た冒険者にも同じに見える。
let nestCheckAt = 0;
function nestTick() {
  if (P.d >= 0 || clock < nestCheckAt) return;
  nestCheckAt = clock + 1000;
  let t = now(),
    who = [P, ...(online ? activePeers().filter((a) => a.d === P.d) : [])];
  for (let list of groups) {
    if (!list || list.length < 2 || !nestOf(list[0])) continue;
    if (!list.some((m) => records[m.id]?.dead > 0)) continue;
    let g = list[0].grp;
    if (list.some((m) => stillDead(m, records[m.id], t))) {
      let hx = 0,
        hy = 0;
      for (let m of list) (hx += m.bx), (hy += m.by);
      hx /= list.length;
      hy /= list.length;
      if (who.every((a) => Math.hypot(a.x - hx, a.y - hy) > NEST_FAR)) nestReset[g] = t;
    }
    let ep = nestEpoch(list, t);
    if (ep > 0) {
      nestReset[g] = Math.max(nestReset[g] || 0, ep);
      revive(list, ep, t);
    }
  }
}
function revive(list, ep, t) {
  for (let m of list) {
    let a = records[m.id];
    if (!(a?.dead > 0) || a.dead > ep) continue;
    let fresh = { hp: m.max, dead: 0, at: t };
    if (!online) {
      records[m.id] = fresh;
      continue;
    }
    if (m.reviving > Date.now()) continue;
    m.reviving = Date.now() + 1500;
    // サーバーの規則で、倒れてから11.5秒たつまでは書き直せない。届くまで1.5秒ごとにやり直す。
    fb.runTransaction(
      fb.ref(db, rootRef + "areas/" + areaKey() + "/" + m.id),
      (b) => (b && b.dead > 0 && b.dead <= ep && b.dead <= now() - 11600 ? { hp: m.max, dead: 0, at: now() } : undefined),
      { applyLocally: false },
    ).catch((err) => console.warn("nest", err?.code || err));
  }
}
function infoHP(e, t = now()) {
  let a = records[e.id];
  return !a ? e.max : a.dead ? (stillDead(e, a, t) ? 0 : e.max) : t - a.at > 60000 ? e.max : a.hp;
}
const guardsLeft = () =>
  enemies.filter((m) => !m.boss && !m.minion && infoHP(m) > 0).length;
function alive(e) {
  if (e.moon156 && !Moon156.night()) return false;
  if (infoHP(e) <= 0) return false;
  if (e.raid) return Raid.marching(e);
  if (e.boss) return Expanse144.locked() || !guardsLeft();
  // 手下は、ボスの体力が減ると現れる。
  if (e.minion) {
    let b = enemies.find((m) => m.boss);
    return b.awake && infoHP(b) > 0 && infoHP(b) / b.max <= e.minion;
  }
  return true;
}
const open = (e) => e.pvp14||!e.asleep14&&alive(e) && (!e.boss || e.awake);
const personalXp141 = (n) => P.buffs.xp145 > now() ? Math.round(1.5*n) : n;
function gain(n) {
  let old = P.lv;
  P.rankAp151 ??= jobRank() * Math.floor(old / 5);
  P.xp += personalXp141(n);
  while (P.lv < 100 && P.xp >= xpNeed()) {
    P.xp -= xpNeed();
    P.lv++;
    P.ap += 3;
    P.sp += 1;
    if (P.lv % 5 === 0) {
      P.ap += jobRank();
      P.rankAp151 += jobRank();
      P.sp += 1;
    }
  }
  if (P.lv === 100) P.xp = 0;
  if (old !== P.lv) {
    refresh(P.hp>0);
    sound("level");
    burst(P, "#ffe79a", 46, 2.6);
    return "　Lv." + P.lv + " に上昇！";
  }
  return "";
}
function obtain(item, force = false) {
  if (P.items.length >= BAG_MAX && !force) {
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
  if (e.lv>=40 && Math.random() < 0.0028 * m)
    out.push(obtain(relic(z, Math.floor(Math.random() * relics[z].length))));
  else if (e.lv>=11 && Math.random() < 0.011 * m)
    out.push(
      obtain(randomGear(setFrom("field", z), e.lv>=30 && Math.random() < 0.2 ? 3 : 2)),
    );
  else if (Math.random() < Math.min(.11,(e.lv<=10?.075:.035)*m)) {
    let r = Math.random();
    out.push(
      obtain(
        randomGear(setList[bandOf(e.lv)], e.lv<=10 ? (r<.15?1:0) : r < 0.08 ? 2 : r < 0.42 ? 1 : 0),
      ),
    );
  }
  // 魔導書と専用武器。通常の魔物からはごくまれにしか出ない。
  let q = Math.random() / m;
  if (q < 0.00035 && e.lv >= 40) out.push(giveTome(pickTome(2)));
  else if (q < 0.0022 && e.lv >= 14) out.push(giveTome(pickTome(1)));
  else if (q < 0.0052) out.push(giveTome(pickTome(0)));
  // v15.1: 専用武器は職の試練の報酬だけ。魔物からは出ない。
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
// 専用武器を見つける。半分は今の職のものになる。
function findSignature(lv) {
  let mine = mySignature(),
    s = mine && Math.random() < 0.5 ? mine : pick(signatures),
    g = signature(s.id, lv);
  sound("book");
  announce("専用武器を発見！", g.name + "（" + s.who + "専用）", "#ffd27a");
  return obtain(g, true);
}
// ボスの珍しい戦利品。レベルの高いボスほど良い書が混ざる。
function bossTreasure(e) {
  let out = [],
    k = luck(),
    deep = Z.abyss;
  if (Math.random() < 0.06 * k) out.push(giveTome(pickTome(1)));
  if (e.lv >= 45 && Math.random() < (deep ? 0.2 : 0.07) * k) out.push(giveTome(pickTome(2)));
  if (e.lv >= 80 && Math.random() < (deep ? 0.12 : 0.04) * k) {
    let key = pickTome(3);
    out.push(giveTome(key));
    announce("秘奥の書を発見！", tomeName(tomes[key]), tomeRanks[3].color);
  }
  let own = myScroll();
  if (own && e.lv >= 60 && Math.random() < (deep ? 0.12 : 0.04) * k) {
    out.push(giveTome(own.key));
    announce("職専用の書を発見！", tomeName(own), tomeRanks[3].color);
  }
  return out;
}
function reward(e, r) {
  let key = areaKey() + "_" + e.id;
  if (P.seen[key] >= r.dead) return;
  // マルチでは、自分か仲間の魔物が攻撃した敵か、パーティーの仲間が近くで倒した敵だけ報酬が出る。
  if (online && !e.raid && !Crew.shares(e)) return;
  P.seen[key] = r.dead;
  if (Tamer.tamed(e)) return;
  if (P.quest === 1 && e.zone === 4 && e.kind === 0 && e.family14===undefined)
    P.kills = Math.min(3, P.kills + 1);
  P.tally.kill = (P.tally.kill || 0) + 1;
  if (e.boss) P.tally.boss = (P.tally.boss || 0) + 1;
  kill151(e);
  let big = e.boss
    ? Z.abyss
      ? 60
      : 22
    : ({ chief: 4, alpha: 2.4, giant: 6, solo: 1.5 }[e.role] || 1) *
      (P.d >= 0 ? 1.5 : 1) *
      (e.minion ? 0.3 : 1);
  let money = Math.ceil(
      big * (4 + e.lv * 1.02 + Math.random() * 5) * (1 + (A.gold || 0)),
    ),
    xp = Math.max(1,Math.round(unitXp14(e.lv)*(e.boss?(Z.abyss?20:8):e.minion?0.2:1)*gapXp(e.lv)));
  P.gold += money;
  const oldBag = P.items.length,
    beforeGoods = { ...P.goods };
  let icons = "", materialCount = 0, exclusive = null;
  let mates = Crew.bonus(e);
  xp = Math.round(xp * (1 + mates));
  const xpAward = personalXp141(xp);
  let msg = "+" + xpAward + " EXP　+" + money + " G" + (mates ? "　パーティー +" + Math.round(mates * 100) + "%" : ""),
    up = gain(xp);
  const petGrowth=Tamer.gain(xp);
  msg += petGrowth;
  if(e.rim!==undefined&&!e.crystal144){msg+=Outlands12.drop(e);icons+=Artwork.seal(e.rim);}
  msg+=Atelier14.drop(e,(art,k,n=0)=>{
    icons+=art;
    materialCount+=n;
    if(k!=null && Harvest156.exclusive(k)) exclusive=k;
  },r.dead);
  if (A.killMp) P.mp = Math.min(A.mp, P.mp + A.mp * A.killMp);
  const treasure144=Expanse144.drop(e);
  if(treasure144){materialCount++;msg+="　"+treasure144.name+" ×1";icons+=treasure144.art}
  if(e.boss && Z.secret){
    P.bossT13[Z.id]=now();P.clears[12]++;hazards=[];shots=[];sound("clear");
  }else if (e.boss) {
    P.bossT13[Z.id] = now();
    P.clears[Z.id]++;
    P.chests[Z.id] = true;
    hazards = [];
    shots = [];
    msg = "踏破！ 北の宝箱へ　" + msg;
    // 聖堂のシリーズ抽選は宝箱を開いた時の1回だけ。
    let rare = bossTreasure(e);
    if (rare.length) msg += "　" + rare.join("　");
    // v15.1: 転職の書は隠し依頼の報酬だけ。ボスからは出ない。
    sound("clear");
  } else if (!e.minion) {
    let drops = e.rim!==undefined||e.crystal144?[]:loot(e);
    if (drops.length) msg += "　" + drops.join("　");
  }
  if (P.quest === 1 && P.kills === 3) msg += "　村長に報告しよう";
  msg += Saga.kill(e);
  if (e.raid) Raid.felled(e);
  const stone=Forge.reward(e);
  icons=stone.icon+icons;
  msg=stone.text+"　"+msg;
  for (let id in goods)
    if ((P.goods[id] || 0) > (beforeGoods[id] || 0))
      icons += Artwork.item(goods[id]);
  for (let g of P.items.slice(oldBag)) icons += Artwork.gear(g);
  // 一般の操作通知と分け、画面中央には討伐報酬を重ねない。
  const headline = e.boss && !Z.secret ? "踏破！ 北の宝箱へ" :
    up.trim() || (petGrowth ? "仲間が成長しました" : "");
  Spoils1561.record({
    who:e.name, xp:xpAward, gold:money, materials:materialCount, rare:exclusive,
    headline, details:msg+up, icons:(e.boss ? Artwork.chest : "")+icons
  });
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
  if(P.d<0 && P.lv<=5 && !o.ground && o.lv>3 && Math.hypot(P.x-ox,P.y-oz)<U*55)return false;
  // v14.6: 坂では地面の高さが変わるので、跳んでから0.65秒は跳躍中として扱う。
  if (o.low && (hero.z > 9 || (hero.stride?.air && performance.now() - (hero.stride.jumpAt || 0) < 650))) {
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
  // 攻撃を1度でも受けると、障壁の上からでも詠唱は途切れる。
  if (!o.ground || o.foe) Arcana.broken();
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
  hero.rest = 8;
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
  if (P.hp <= 0 && A.guts && !(hero.guts > clock)) {
    hero.guts = clock + 180000;
    P.hp = 1;
    hero.safe = 1.6;
    burst(P, "#ffd27a", 40, 2.6);
    toast("不屈の心　HP1で踏みとどまった！");
    sound("evade");
  }
  if (P.hp <= 0 && A.revive && !(hero.revive > clock)) {
    hero.revive = clock + A.revive * 1000;
    P.hp = Math.ceil(A.hp * 0.6);
    hero.safe = 2.5;
    burst(P, "#fff2ae", 60, 3);
    toast("固有特性　不屈の復活！");
    sound("heal");
  }
  if(v>0 && (!o.ground || o.foe)) Temper.wear(P.equip.slice(1));
  return true;
}
function healBy(n) {
  if (P.hp <= 0) return 0;
  let v = Math.ceil(Math.min(A.hp - P.hp, n));
  if (v <= 0) return 0;
  P.hp += v;
  dirty = true;
  bump151("heal", v);
  return v;
}
// 弱点、耐性、会心、固有特性をまとめて計算する。
// v13.1: レベル差がとても大事。格上の敵には攻撃がほとんど通らず、受ける傷も深い。
// 6上でおよそ10分の1、10以上上なら1ダメージ固定。格下には少し強く出られる。
const gapOf = (foeLv, myLv = P.lv) => (foeLv || 0) - myLv;
const GAP_DEALT = [1, 0.9, 0.75, 0.5, 0.3, 0.18, 0.1, 0.06, 0.035, 0.02];
const gapFixed = (foeLv, myLv) => gapOf(foeLv, myLv) >= 10;
const gapDealt = (foeLv, myLv) => {
  let g = gapOf(foeLv, myLv);
  return g <= 0 ? Math.min(1.3, 1 - 0.03 * g) : GAP_DEALT[Math.min(9, g)];
};
// 3上から外れはじめ、10上で4割外れる。
const gapMiss = (foeLv, myLv) => clamp(0.05 * (gapOf(foeLv, myLv) - 2), 0, 0.4);
// 受ける傷。6上で約2.3倍、10上で4倍（最大5倍）。格下からは最大で半分まで軽くなる。
const gapTaken = (foeLv, myLv) => {
  let g = gapOf(foeLv, myLv);
  return g >= 0 ? Math.min(5, 1 + 0.1 * g + 0.02 * g * g) : Math.max(0.5, 1 + 0.04 * g);
};
// 格下を狩り続けても育ちにくい。3下から経験値が減り、9下以下では5％だけ。
// v14.3: 格上を倒したときは1レベルごとに +8％（最大 +80％）。
const gapXp = (foeLv, myLv) => {
  let g = gapOf(foeLv, myLv);
  return g > 0 ? 1 + 0.08 * Math.min(10, g) : g >= -2 ? 1 : Math.max(0.05, 1 - 0.15 * (-g - 2));
};
// 名札の色。白＝互角、橙＝3上、赤＝6上、紫＝10上（1ダメージ固定）、灰＝6下。
const gapColor = (lv) => {
  let g = gapOf(lv);
  return g >= 10 ? "#e59bff" : g >= 6 ? "#ff7f73" : g >= 3 ? "#ffc56b" : g <= -6 ? "#a7b0bb" : "#fff4e1";
};
function hitEnemy(e, power, { el = 0, magic = false, skill = null } = {}) {
  if(e.pvp14)return Community14.strike(e,power,magic);
  if (e.boss && Z.secret && Expanse144.summoned()) {
    fly(e, "結界", "#edacff", 16);
    burst(e, "#d48eff", 6, 1.2);
    hero.fight=4;
    return 0;
  }
  e.mine13 = clock;
  if (Math.random() < gapMiss(e.lv)) {
    fly(e, "MISS", "#9aa6b4", 15);
    e.provoked = true;
    rouse(e);
    hero.fight = 4;
    return 0;
  }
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
  n *= gapDealt(e.lv);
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
    bump151("crit");
    size += 2;
    col = "#ffd24a";
  }
  let gap = gapOf(e.lv);
  if (gapFixed(e.lv)) {
    // 10以上の格上には、何をしても1しか入らない。
    n = 1;
    tag = "格上 ";
    col = "#d9b3ff";
    size = 15;
  } else {
    n = Math.max(1, Math.round(n));
    if (gap >= 4) {
      col = "#c4cbd4";
      size = Math.min(size, 16);
    }
  }
  hurtEnemy(e, n);
  // v15.1: 1振り・1回の技で、何体に当たっても耐久が減るのは1回だけ。矢や魔法は3秒以内に当たれば数える。
  if (hero.wear151 && clock - hero.wear151.t < 3000) {
    if (P.equip[0] === hero.wear151.w) Temper.wear([hero.wear151.w]);
    hero.wear151 = null;
  }
  fly(e, tag + n, col, size);
  burst(e, elementColors[el], skill ? 13 : 6, 1);
  e.provoked = true;
  rouse(e);
  // 何度も当たる大魔法では、途中で範囲の外へ押し出さない。
  if (!e.boss && e.role !== "giant" && !(skill?.kind > 11)) {
    let d = Math.max(1, distance(e, P));
    e.push = {
      x: ((e.x - P.x) / d) * (skill ? 95 : 50),
      y: ((e.y - P.y) / d) * (skill ? 95 : 50),
      t: 0.14,
    };
  }
  hero.fight = 4;
  if (A.ls) healBy(Math.min(n * A.ls, A.hp * 0.04));
  if (A.burn) ignite(e, n * A.burn, 4, true);
  if (A.freeze && Math.random() < A.freeze) stun(e, 1.6);
  return n;
}
function stun(e, s) {
  e.freeze = Math.max(e.freeze, e.boss ? Math.min(0.9, s * 0.3) : s);
  if (!e.boss) cancelAttack(e);
}
// done: すでにレベル差を反映した値なら true。
function ignite(e, total, sec = 4, done = false) {
  if (!done) total *= gapDealt(e.lv);
  let v = total / sec;
  if (!(e.dotTime > 0) || v > e.dot) e.dot = v;
  e.dotTime = Math.max(e.dotTime || 0, sec);
}
function aimAt(range) {
  const auto=Combat.select(range,cameraYaw,.62);
  hero.angle=auto?Math.atan2(auto.y-P.y,auto.x-P.x):cameraYaw;
  hero.dir=cos(hero.angle)>0?1:-1;
  return !!auto;
}
const ready = () => areaReady && (!online || connected);
const reach = (e) => (e.boss ? 46 : e.role === "giant" ? 26 : 8);
function basic() {
  if (
    hero.dodge > 0 ||
    hero.hit > 0 ||
    hero.chant ||
    !ready() ||
    ["gather", "eat", "drink", "reload", "tool"].includes(hero.stride.clip)
  )
    return;
  const weapon=P.equip[0], active=Temper.active(weapon), type=active.wt??0,
    spec=Combat.profile(active),magic=!active.bareHands&&magicTypes.includes(type),range=spec.range,el=active.el||0;
  // v13.1: 剣・斧などの近接攻撃はスタミナを使う。足りなければ振れない。
  let cost = meleeCost13(spec, active);
  if (cost) {
    if (hero.st < cost) return tired13();
    hero.st -= cost;
    hero.stPause = 0.8;
  }
  hero.safe = 0;
  if (!hero.moving) hero.angle = cameraYaw;
  // 直前の攻撃からの間。見切りは、手を止めてからの一撃でだけ決まる。
  hero.calm = clock - (hero.lastHit ?? -9999);
  hero.lastHit = clock;
  hero.fight=4;
  hero.swing = 0.22;
  hero.hit = spec.pace*A.rate * (hero.haste > 0 ? 0.65 : 1);
  hero.combo = hero.comboTime > 0 ? (hero.combo + 1) % 3 : 0;
  hero.comboTime = 1.1;
  if (!Stride.aim) aimAt(range);
  else hero.angle = cameraYaw;
  let bow = type === 3,angle=hero.angle;
  Stride.clip(
    bow ? "shoot" : "attack",
    Math.min(.65,hero.hit*.94),
    spec.id===10?.56:spec.id===8?.50:.39,
    () => {
      if (hero.dodge || P.hp <= 0 || !ready()) return;
      if(P.equip[0]===weapon && !!active.bareHands===Temper.broken(weapon)){
        // v15.1: 耐久は、攻撃が敵に当たったときだけ減る。
        if(!active.bareHands)hero.wear151={w:weapon,t:clock};
        Combat.attack(spec,angle,el,magic);
      }
    },
  );
}
// 1振りのスタミナ。弓・杖・竪琴などの遠くから撃つ武器は使わない。
const MELEE_COST13 = { 0: 8, 2: 5, 5: 5, 6: 9, 8: 11, 10: 13 };
const meleeCost13 = (spec, active) => (active.bareHands ? 4 : MELEE_COST13[spec.id] || 0);
let tiredAt13 = -1e9;
function tired13() {
  let bar = $("st")?.parentElement;
  if (bar) {
    bar.classList.remove("low13");
    void bar.offsetWidth;
    bar.classList.add("low13");
  }
  if (performance.now() - tiredAt13 > 1500) {
    tiredAt13 = performance.now();
    toast("スタミナが足りません。少し間をあけましょう");
  }
}
// v14.2: レア度の高い技ほど消費魔力が多い。役職の技は職のレア度（ノーマル〜レジェンダリー）、
// 魔導書の技は書の段階（初級〜秘奥）で決まる。冒険者の基本の技は等倍。
const RARE_MP142 = [1, 1.3, 1.6, 2];
const rareMp = (s) => (s.job === -1 || !(s.rank > 0) ? 1 : RARE_MP142[Math.min(3, s.rank)]);
const skillCd = (s) => s.cd * (1 - A.cdr),
  skillMp = (s) => Math.max(1, Math.round(s.mp * rareMp(s) * (1 - (A.mpCost || 0)))),
  skillPower = (s) => s.power * (1 + 0.15 * ((P.learned[s.id] || 1) - 1));
function cast(id) {
  let s = skills[id];
  // 詠唱中に同じ技をもう一度押すと、自分から中断できる。
  if (hero.chant) {
    if (hero.chant.id === id) Arcana.stop("詠唱を中断");
    return;
  }
  if (!s || hero.dodge > 0 || hero.cool[id] > 0 || !ready()) return;
  if (!canUse(s)) {
    toast("今の職では使えない技です");
    return;
  }
  if (P.mp < skillMp(s)) {
    toast("魔力が足りません");
    return;
  }
  if (Arcana.chantTime(s) > 0) return Arcana.begin(s);
  unleash(id);
}
// 技を放つ。echo は二重詠唱の2発目で、威力だけが下がり、魔力と待ち時間はかからない。
function unleash(id, echo = 0) {
  if(P.hp<=0)return;
  const weapon=P.equip[0];
  if(!echo){bump151("cast");if(skills[id].type==="ult")bump151("ult");}
  // v15.1: 技の耐久も、敵に当たったときだけ1回減る。
  if(!echo && ![5,17,18,19].includes(skills[id].kind))hero.wear151={w:weapon,t:clock};
  releaseSkill11(id,echo);
}
function releaseSkill11(id, echo) {
  let s = skills[id];
  Stride.clip("cast", 0.45, 0.4, () => Stride.foley("fiber", 0.6));
  if (!echo) {
    P.mp -= skillMp(s);
    hero.cool[id] = skillCd(s);
  }
  dirty = true;
  hero.safe = 0;
  hero.swing = 0.22;
  hero.hit = Math.max(hero.hit, 0.28);
  if (!hero.moving) hero.angle = cameraYaw;
  let col = elementColors[s.el],
    p = skillPower(s) * (echo || 1),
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
    Arcana.tell(s, P);
    return;
  }
  hero.fight=4;
  if (!Stride.aim) aimAt(range);
  else hero.angle = cameraYaw;
  if (s.kind > 11) {
    Arcana.release(s, p, o, range);
    return;
  }
  const focus=Combat.select(range,hero.angle,Stride.aim?.05:.16);
  const strikeAll = (list, power = p) => {
    for (let e of list) hitEnemy(e, power, o);
    if (list.length) sound("impact");
    return list;
  };
  const around = (c, r) =>
    Community14.targets().filter((e) => open(e) && distance(c, e) <= r + reach(e)&&Combat.clearPath(c,e));
  if (s.type === "ult") {
    let r = s.radius * (1 + (A.area || 0)),
      c =
        farTypes.includes(s.wt) && focus
          ? { x: focus.x, y: focus.y }
          : Combat.ground(P,hero.angle,60);
    Magic.spawn(c, r / U, col, "ult", s.el);
    Arcana.tell(s, c);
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
    Arcana.tell(s, P);
    fx(P.x, P.y, range, col);
    fx(P.x, P.y, range * 0.6, col);
    strikeAll(around(P, range));
    return;
  }
  if (s.kind === 11) {
    let c =
        focus
          ? { x: focus.x, y: focus.y }
          : Combat.ground(P,hero.angle,120),
      r = s.radius * (1 + (A.area || 0));
    Magic.spawn(c, r / U, col, "area", s.el);
    Arcana.tell(s, c);
    fx(c.x, c.y, r, col);
    later(260, () => {
      fx(c.x, c.y, r, col);
      burst(c, col, 34, 2.4);
      strikeAll(around(c, r));
    });
    return;
  }
  const center = range>150&&focus&&![4,6].includes(s.kind)?focus:P;
  Arcana.tell(s,center);
  if([4,6,10].includes(s.kind))Magic.spawn(P,1.52,col,s.kind===6?"heal":"area",s.el);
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
  Combat.skill(s,range,p,o,col);
}
function act(k) {
  if (!P || page || P.hp <= 0 || Landscape.portrait()) return;
  // 詠唱中は動けない。同じ技を押して中断することだけができる。
  if (hero.chant && !/^(s[1-4]|ult)$/.test(k)) return;
  if (k === "use") {
    if (nearby?.act === "tame") Tamer.tame(nearby.foe);

    else if(nearby?.act==="pickup14")Exchange14.pickup(nearby.id);
    else if (nearby?.act === "spot") Saga.inspect(nearby.spot);
    else if (nearby) {
      view2.npc = nearby.npc;
      Vendors145.begin(nearby.act==="talk" ? nearby.npc : null);
      view2.line = Math.floor(Math.random() * 99);
      view2.heard143 = null;
      show(nearby.act);
    }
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
    // v15.1: 魔物が近くにいるときの回避だけを数える。
    if (enemies.some((e) => open(e) && distance(e, P) < 12 * U)) bump151("dodge");
    Magic.spawn(P, 0.93, "#96eeff", "echo");
    let [x, y] = motion();
    hero.dx = x || y ? x : Math.cos(cameraYaw);
    hero.dy = x || y ? y : Math.sin(cameraYaw);
    sound("jump");
  }
  if (k === "hit") basic();
  if (k === "ult") {
    if (P.ult === null) Kit146.open("u"); // v14.6: 空の枠はその枠のセット画面を開く
    else cast(P.ult);
  }
  if (k[0] === "s" && k.length === 2) {
    let id = P.slots[+k[1] - 1];
    if (id === null) Kit146.open("s" + (+k[1] - 1));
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
  // v13: ボタンには自分でセットした品だけ。未設定なら鞄の道具を開く。
  let id = P.belt13?.[k];
  if (!id) {
    Kit146.open("b" + k); // v14.6: 空の道具ボタンは、入れる道具を選ぶ画面を開く
    return;
  }
  if (!P.goods[id]) return toast(goods[id].name + "がありません。道具屋で買えます");
  let g = goods[id];
  if (g.type === "heal" && P.hp >= A.hp) return toast("HPは満タンです");
  if (g.type === "mana" && P.mp >= A.mp) return toast("魔力は満タンです");
  if (g.type === "food" && P.food >= 98) return toast("満腹です");
  return useGood(id);
}
function quickOld(k) {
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
  if(id==="reset152"){
    if(!commit && (hero.potion>0 || hero.stride.clip!=="idle" || hero.dodge)){
      toast("動作が終わってから薬を使ってください");return false;
    }
    const points=P.stats.reduce((n,x)=>n+x,0);
    if(!points){toast("振り分け済みの能力値はありません。薬は残ります");return false;}
    if(!commit && !confirm("能力値に振った "+points+" ポイントを戻しますか？\n未使用分と合わせて "+(P.ap+points)+" ポイントになります。薬を1個消費します。"))return false;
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
  if(id==="reset152"){
    const points=P.stats.reduce((n,x)=>n+x,0);
    P.ap+=points;
    P.stats.fill(0);
    view2.ap13=[0,0,0,0,0];
    toast("能力値をリセット　＋"+points+" ポイント　冒険メニューの「能力値」で再配分できます",Artwork.item(g));
  } else if (g.type === "foe") {
    let list = enemies.filter((e) => open(e) && distance(e, P) < 210);
    if (!list.length && g.v !== "smoke") {
      toast("近くに敵がいません");
      return false;
    }
    bump151("tool");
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
    P.mp = Math.min(A.mp, P.mp + A.mp * g.v * (1+(A.mpr||0)));
    fly(P, "魔力 +" + Math.round(A.mp * g.v * (1+(A.mpr||0))), "#8fc4ff", 20);
  } else if (g.type === "food") {
    P.food = Math.min(100, P.food + g.v * (myLine()?.perk.food ? 1.5 : 1));
    if (id === "stew") P.buffs.feast = now() + 120000;
    bump151("eat");
    fly(P, "満腹 " + Math.round(P.food), "#ffd08a");
  } else {
    P.buffs[g.v] = (g.v==="xp145" ? Math.max(now(),P.buffs.xp145 || 0) : now()) + buffTime[g.v] * 1000;
    if (g.v === "ward") hero.ail = 0;
    fly(P, g.name, g.color);
  }
  hero.potion = 0.8;
  if (!--P.goods[id]) delete P.goods[id];
  if(id==="xp145"){save();toast("獲得経験値 ×1.5　残り "+duration145(P.buffs.xp145-now()));}
  burst(P, g.color, 14, 1);
  sound(g.type === "foe" ? "skill" : "heal");
  refresh();
  if(id==="reset152"){save();updateHUD()}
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
  // v15.1: フィールドを歩いた距離（m）。隠し職業の条件に使う。
  if (P.tally) P.tally.walk = (P.tally.walk || 0) + Math.min(2, Math.hypot(dx, dy) / U);
  Hills145.slide(P,dx,dy);
  avoidObjects();
  keepAshore(P);
  let out = pushOut(wx(P.x), wz(P.y));
  if (out) {
    P.x = out.x * U + ox;
    P.y = out.z * U + oz;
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
// v14.6: 魔力は戦闘外で毎秒 最大値の1%、戦闘中は3秒で1%。
function regenMP14(dt){
 if(P.mp>=A.mp){hero.regen14=0;return}
 hero.regen14=(hero.regen14||0)+dt*A.mp*0.01*(hero.fight>0?1/3:1);
 const n=Math.floor(hero.regen14+1e-8);
 if(n){P.mp=Math.min(A.mp,P.mp+n);hero.regen14-=n}
}
function update(dt) {
  if (Requiem146.active) { sendPosition(); return; }
  Moon156.sync();
  Transit14.tick();Exchange14.tick();
  if (P.hp <= 0) return Temper.rescue();
  const paused = !!page || (typeof Post150 !== "undefined" && Post150.isOpen());
  // 同期中や再接続中も歩けるようにし、戦いだけを止める。
  let play = !paused && P.hp > 0;
  if (!paused || online) {
    clock += dt * 1000;
    let due = queue.filter((q) => q.at <= clock);
    if (due.length) {
      queue = queue.filter((q) => q.at > clock);
      for (let q of due) q.fn();
    }
    Raid.tick(dt);
    updateFoes(now(), dt, play && ready());
    nestTick();
    Tamer.tick(dt, play && ready());
    if(P.hp<=0) return Temper.rescue();
    Combat.tick(dt);
    Town.tick(dt);
  }
  if (P.hp <= 0) return Temper.rescue();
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
  Arcana.tick(dt);
  if (!hero.shieldTime) hero.shield = 0;
  for (let k in hero.cool) if ((hero.cool[k] -= dt) <= 0) delete hero.cool[k];

  let full = P.food > 25;
  // 近接攻撃のあと0.8秒は、スタミナの戻りが4分の1になる。
  if (!hero.lock && !hero.stride.sprinting)
    hero.st = Math.min(A.st, hero.st + dt * A.regen * (full ? 1 : 0.5) * (hero.stPause > 0 ? 0.25 : 1));
  hero.stPause = Math.max(0, (hero.stPause || 0) - dt);
  // v14.6: HPの自然回復は戦闘外で毎秒 最大値の1%、戦闘中（攻撃を受けた直後を含む）は5秒で1%。
  // 満腹度が0のときは戻らない。
  if (P.food > 0)
    P.hp = Math.min(
      A.hp,
      P.hp +
        dt *
          A.hp *
          ((hero.rest || hero.fight > 0 ? 0.002 : 0.01) + (A.hpr ? 0.0025 * A.hpr : 0)) *
          (P.buffs.feast > now() ? 3 : 1),
    );
  regenMP14(dt);
  hunger(dt);
  if (myLine()?.perk.shield && !(hero.aegis > clock)) {
    hero.aegis = clock + 15000;
    hero.shield = Math.max(hero.shield, A.hp * myLine().perk.shield);
    hero.shieldTime = 15;
  }
  let [x, y] = hero.chant ? [0, 0] : motion(),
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
  Outlands12.discover();
  visitTown();
  Saga.watch();
  if (held) basic();
  hero.tick += dt;
  if (hero.tick >= 1) {
    hero.tick = 0;
    const local=rimAt12(P)||Z;
    let shelter = local!==Z?local:P.d >= 0 ? crypt.exit : { x: Z.x + home.x, y: Z.y + home.y };
    if (
      local.ail &&
      !(P.buffs.ward > now()) &&
      distance(P, shelter) > 135 &&
      !(P.d >= 0 && P.y < crypt.hall)
    ) {
      hero.status = local.ail;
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
  if (P.hp <= 0) return Temper.rescue();
  findNear();
  sendPosition();
  if (dirty && Date.now() - lastSave > 3500) save();
}
// 転職。どの役職でも、その役職に合う武器を1つ受け取る。
function enterJob(id) {
  let g = jobWeapon(jobs[id], P.lv),
    old = P.equip[0];
  P.jobs.push(id);
  P.turns++;
  rememberJob(id);
  if (old.plain || old.wt !== g.wt || gearScore(g) >= gearScore(old)) {
    Temper.keep(old);
    P.equip[0] = g;
    if (!old.plain) obtain(old, true);
  } else obtain(g, true);
  // v15.1: 新しい職で身につけられない防具は鞄へ。
  if (strip151()) setTimeout(() => toast("今の職で着られない装備を外して鞄に入れました"), 1200);
  // 職の技は、SPを使って自分で覚え、自分で枠にセットする。
  settleLoadout();
  refresh(true);
  return g;
}
function applyBook(line) {
  let old = myLine();
  // v15.1: どの書でも、レベルはそのまま。前の役職で覚えた技を忘れ、使ったSPは戻る。
  // レジェンダリーもLv.1には戻らない。魔導書で覚えた技は残る。
  // これまでに「Lvが5上がるたびのレア度ぶんの能力値」を新しい職より少なく受け取っていたら、差を今もらう。
  P.rankAp151 ??= jobRank() * Math.floor(P.lv / 5);
  let lost = { ids: [], sp: 0, ap: 0 };
  if (job() || lineSkills().length) lost = { ...forgetLine(), ap: 0 };
  P.sp += lost.sp;
  P.jobs = [];
  const owed = line.rank * Math.floor(P.lv / 5) - P.rankAp151;
  if (owed > 0) {
    P.ap += owed;
    P.rankAp151 += owed;
    lost.ap = owed;
  }
  if (!P.known.includes(line.id)) P.known.push(line.id);
  let g = enterJob(line.steps[0]);
  hero.cool = {};
  hero.shield = 0;
  return [g, old, lost];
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
    quest: [523, 659, 784],
    horn: [146, 196, 146, 220],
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
