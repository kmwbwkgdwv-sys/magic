"use strict";
// 魔導書。読むと技や心得を覚える。どの職でも使えるもの、魔法系統だけのもの、1つの職だけのものがある。
const tomeRanks = [
  { name: "初級", color: "#dfe7f0", price: 1500, sell: 160 },
  { name: "中級", color: "#7fc4ff", price: 9000, sell: 1100 },
  { name: "上級", color: "#d9a0ff", price: 0, sell: 6500 },
  { name: "秘奥", color: "#ffc94d", price: 0, sell: 24000 },
];
// [鍵, 名前, 段階, 使える職, 種類, 属性, 威力, 再使用, 消費魔力, 詠唱, 必要Lv, 説明]
const spellList = [
  ["spark", "火花の符", 0, "any", 11, 1, 1.5, 7, 9, 0, 3, "札を投げて、狙った場所で火花をはじけさせる"],
  ["mend", "応急手当", 0, "any", 5, 7, 0, 18, 14, 0, 3, "布と薬草で傷をふさぐ"],
  ["gale", "疾風歩", 0, "any", 4, 5, 1, 14, 10, 0, 5, "風をまとい、6秒間すばやく動く"],
  ["wall", "石壁の構え", 0, "any", 6, 6, 0.9, 16, 12, 0, 5, "岩の障壁で8秒間身を守る"],
  ["blades", "投刃乱舞", 1, "any", 0, 0, 2.2, 9, 18, 0, 15, "隠し刃を続けて投げる"],
  ["bind", "縛鎖の印", 1, "any", 2, 8, 1.6, 13, 20, 0, 18, "影の鎖で動きを封じる"],
  ["drain", "吸命の一閃", 1, "any", 1, 8, 2.1, 11, 20, 0, 20, "斬った相手から命を分けてもらう"],
  ["roar", "闘気解放", 2, "any", 18, 0, 0, 32, 28, 0, 40, "15秒間、自分と近くの仲間の攻撃力と魔力を25%上げる"],
  ["skydive", "天駆", 2, "any", 10, 5, 3.8, 12, 30, 0, 42, "空を蹴って敵の列を貫く"],
  ["starbreak", "星砕き", 3, "any", 7, 7, 9, 42, 52, 0, 70, "星をも割る渾身の一撃"],
  ["fireball", "火球", 0, "magic", 11, 1, 2.2, 5, 12, 0, 1, "炎の玉を放つ、魔法のいろは"],
  ["icicle", "氷針", 0, "magic", 0, 3, 1.9, 5, 11, 0, 1, "三本の氷の針を撃ち出す"],
  ["glow", "癒しの光", 0, "magic", 5, 7, 0.02, 12, 16, 0, 3, "やわらかな光で傷を治す"],
  ["windcut", "風刃", 0, "magic", 3, 5, 1.7, 6, 13, 0, 5, "まわりを薙ぐ風の輪"],
  ["chain", "連鎖雷", 1, "magic", 14, 4, 2.5, 9, 24, 0.8, 15, "敵から敵へ雷が5回まで跳ねる"],
  ["mist", "凍てつく霧", 1, "magic", 13, 3, 3.4, 15, 26, 1, 18, "5秒間、霧の中の敵を凍えさせて足を鈍らせる"],
  ["greatheal", "大治癒", 1, "magic", 17, 7, 0, 24, 32, 1.2, 20, "自分と、近くの仲間の傷を大きく癒す"],
  ["blackfire", "黒炎", 1, "magic", 8, 8, 2.5, 9, 24, 0, 20, "消えにくい黒い火をともす"],
  ["pillar", "業火の柱", 2, "magic", 12, 1, 4.6, 22, 46, 2.2, 40, "地の底から火柱を次々と噴き上げる"],
  ["thunder", "轟雷陣", 2, "magic", 14, 4, 5.2, 20, 46, 2, 42, "雷が8回まで跳ねまわる"],
  ["vortex", "黒渦", 2, "magic", 15, 8, 6.4, 26, 50, 2.4, 45, "敵を吸い寄せ、最後にはじける闇の渦"],
  ["lance", "光刃一掃", 2, "magic", 16, 7, 6, 18, 44, 1.8, 42, "まっすぐ伸びる光で一列を焼き払う"],
  ["torrent", "水龍の顎", 2, "magic", 16, 2, 6.2, 19, 45, 2, 44, "水の龍が正面を呑みこむ"],
  ["sanctuary", "聖域", 2, "magic", 17, 7, 0, 42, 54, 2.2, 45, "8秒間、中にいる者を癒し続け、受けるダメージを減らす"],
  ["meteor", "星墜とし", 3, "magic", 12, 6, 11.5, 60, 95, 4.2, 70, "空から星を落とす、古い時代の大魔法"],
  ["absolute", "絶対零度", 3, "magic", 13, 3, 15, 55, 90, 3.6, 70, "広い範囲の時ごと凍らせる"],
  ["blacksun", "終焉の黒陽", 3, "magic", 15, 8, 19, 70, 105, 4.6, 75, "黒い太陽がすべてを引き寄せて消える"],
  ["judgment", "神罰の光", 3, "magic", 16, 7, 18, 58, 95, 3.8, 72, "天から降りた光が地平まで薙ぐ"],
  ["dawnblade", "秘剣・暁天", 3, 24, 16, 7, 17, 45, 60, 0, 1, "夜を断ち切る、勇者の一太刀"],
  ["hellend", "魔王の滅却", 3, 25, 12, 8, 16, 55, 100, 3.4, 1, "玉座の主だけが唱えられる滅びの言葉"],
  ["nullstep", "無影連斬", 3, 26, 0, 8, 15, 34, 48, 0, 1, "斬られたことに気づくのは、いつも後になる"],
  ["sunfall", "落日の矢", 3, 27, 12, 1, 11, 42, 58, 0, 1, "太陽のかけらを雨のように射る"],
  ["worldbreak", "破界拳", 3, 28, 7, 6, 17, 40, 55, 0, 1, "世界の底に届く拳"],
  ["dragonlance", "竜神穿", 3, 29, 10, 2, 14, 32, 50, 0, 1, "竜となって突き抜ける"],
  ["genesis", "創世の詩", 3, 30, 17, 7, 0, 50, 80, 2.6, 1, "はじまりの言葉で、仲間ごと命を満たす"],
  ["stilltime", "時の静止", 3, 31, 13, 4, 12, 48, 80, 2.4, 1, "まわりの時を止め、音だけを響かせる"],
  ["bloodrite", "血の饗宴", 3, 14, 1, 8, 10, 30, 42, 0, 1, "流れた血をすべて自分のものにする"],
  ["stolenhour", "盗まれた一刻", 3, 16, 19, 4, 0, 90, 40, 0, 1, "ほかの技の再使用時間をすべて盗みとる"],
  ["thunderfist", "万雷拳", 3, 19, 14, 4, 11, 32, 46, 0, 1, "一発の拳が万の雷になる"],
  ["lastsong", "鎮めの歌", 3, 23, 13, 8, 13, 46, 78, 2.2, 1, "荒ぶるものを眠らせる、最後の一曲"],
];
// [鍵, 名前, 段階, 使える職, 効果, 値, 必要Lv, 説明]
const loreList = [
  ["sturdy", "頑健", 0, "any", "hp", 0.06, 3, "最大HP"],
  ["light", "身軽", 0, "any", "spd", 0.04, 3, "移動速度"],
  ["frugal", "節食", 0, "any", "food", 0.2, 3, "空腹になりにくさ"],
  ["sharpeye", "急所の心得", 1, "any", "crit", 0.05, 15, "会心率"],
  ["brawn", "剛腕", 1, "any", "atk", 0.07, 15, "攻撃力"],
  ["breath", "守りの呼吸", 1, "any", "def", 0.1, 15, "防御力"],
  ["insight", "見切りの極意", 2, "any", "parry", 0.5, 40, "見切りの威力。受付時間も延びる"],
  ["pact", "吸血の契り", 2, "any", "ls", 0.02, 40, "与ダメージの吸収"],
  ["unbowed", "不屈の心", 3, "any", "guts", 1, 70, "3分に1度、致命傷をHP1で耐える"],
  ["bare", "裸一貫", 3, "any", "bare", 0.45, 30, "頭・胴・膝・靴が旅立ちの薄着のとき、攻撃力と魔力"],
  ["seed", "魔力の芽", 0, "magic", "mag", 0.05, 1, "魔力"],
  ["calm", "瞑想の深み", 0, "magic", "mpr", 0.25, 3, "魔力の自然回復"],
  ["spring", "魔力の泉", 1, "magic", "mp", 0.15, 15, "最大魔力"],
  ["tongue", "早口の詠み手", 1, "magic", "cast", 0.07, 18, "詠唱時間の短縮"],
  ["affinity", "属性の心得", 1, "magic", "el", 0.08, 20, "自分の職の属性の威力"],
  ["swift", "高速詠唱", 2, "magic", "cast", 0.16, 42, "詠唱時間の短縮"],
  ["apex", "魔導の極み", 2, "magic", "mag", 0.12, 45, "魔力"],
  ["thrift", "省魔力の術", 2, "magic", "mpCost", 0.15, 40, "消費魔力の軽減"],
  ["sage", "星詠みの叡智", 3, "magic", "skill", 0.18, 70, "技の威力"],
  ["twin", "二重詠唱", 3, "magic", "twin", 0.3, 70, "詠唱した魔法が半分の威力でもう一度発動する確率"],
];
const tomes = {};
for (let [key, name, rank, use, kind, el, power, cd, mp, chant, lv, text] of spellList) {
  let id = addSkill({
      type: "skill",
      job: -2,
      tome: key,
      name,
      rank,
      tier: rank,
      use,
      kind,
      el,
      power,
      cd,
      mp,
      chant,
      cost: 0,
      need: lv,
      req: [],
      col: 0,
      row: 0,
      wt: use === "magic" ? 1 : use === "any" ? 0 : lines[use].type,
      ...(use === "magic" ? { magic: true } : typeof use === "number" ? { magic: magicTypes.includes(lines[use].type) } : {}),
    }),
    s = skills[id];
  if (kind === 5) s.heal = 0.15 + rank * 0.05 + power;
  if (use !== "magic" && [0, 1, 2, 7].includes(kind)) s.range = use === "any" ? 150 : 180;
  Object.assign(
    s,
    {
      12: { range: 330, radius: 150 + rank * 22 },
      13: { range: 300, radius: 120 + rank * 34 },
      14: { range: 290, radius: [0, 5, 8, 12][rank] },
      15: { range: 300, radius: 130 + rank * 26 },
      16: { range: 400 + rank * 40, radius: 34 + rank * 10 },
      17: { range: 0, radius: 190 + rank * 20, heal: 0.24 + rank * 0.07 },
      18: { range: 0, radius: 230 },
      19: { range: 0, radius: 0 },
    }[kind],
  );
  tomes[key] = { key, name, rank, use, lv, text, skill: id };
}
for (let [key, name, rank, use, stat, v, lv, text] of loreList) {
  let id = addSkill({ type: "passive", job: -2, tome: key, lore: stat, v, name, rank, tier: rank, use, el: 0, cost: 0, need: lv, req: [], col: 0, row: 0 });
  tomes[key] = { key, name, rank, use, lv, text, skill: id, lore: stat };
}
const tomeName = (t) => "魔導書『" + t.name + "』",
  useName = (t) =>
    t.use === "any" ? "すべての職" : t.use === "magic" ? "魔法系統" : "「" + lines[t.use].name + "」専用";
const isMage = () => magicTypes.includes(job()?.type);
const canUse = (s) =>
  s.tome === undefined ||
  s.use === "any" ||
  (s.use === "magic" ? isMage() : myLine()?.id === s.use);
// 今読めない理由。読めるときは空。
function tomeBarred(t) {
  if (!canUse(skills[t.skill]))
    return t.use === "magic" ? "魔法系統の職で読める" : useName(t);
  if (P.lv < t.lv) return "Lv." + t.lv + " で読める";
  if ((P.learned[t.skill] || 0) >= 3) return "★★★ 極めた";
  return "";
}
function giveTome(key, n = 1) {
  P.tomes[key] = (P.tomes[key] || 0) + n;
  return tomeName(tomes[key]);
}
// 抽選。魔法系統でない職には、どの職でも使える書が出やすい。
function pickTome(rank) {
  let list = Object.values(tomes).filter(
    (t) => t.rank === rank && typeof t.use !== "number" && t.key !== "bare",
  );
  if (!isMage() && Math.random() < 0.6) list = list.filter((t) => t.use === "any");
  let fresh2 = list.filter((t) => !P.learned[t.skill] && !P.tomes[t.key]);
  return pick(fresh2.length && Math.random() < 0.7 ? fresh2 : list).key;
}
const myScroll = () =>
  Object.values(tomes).find((t) => t.use === myLine()?.id && (P.learned[t.skill] || 0) < 3);
function readTome(key) {
  let t = tomes[key],
    s = skills[t.skill];
  if (!P.tomes[key] || tomeBarred(t)) return false;
  if (!--P.tomes[key]) delete P.tomes[key];
  P.learned[s.id] = (P.learned[s.id] || 0) + 1;
  if (P.learned[s.id] === 1) {
    if (s.type === "passive") {
      let i = P.lore.slice(0, loreSlots()).findIndex((v) => v == null);
      if (i >= 0) P.lore[i] = s.id;
    } else {
      let free = P.slots.indexOf(null);
      if (free >= 0) P.slots[free] = s.id;
    }
  }
  refresh();
  sound("book");
  burst(P, tomeRanks[t.rank].color, 40, 2.6);
  return true;
}
// ---- 転職の恩恵 ----
// 初めて就いた職ごとに刻印が増え、失われない。
const careerOf = (id) => {
  let j = jobs[id];
  return [1, 2, 3, 5][Math.min(3, j.line === undefined ? j.tier : j.tier + 1)] + [0, 1, 3, 6][j.rank];
};
const careerPoints = () => P.career.reduce((n, id) => n + careerOf(id), 0);
const blessings = [
  [5, "秘伝枠 +1", {}],
  [12, "獲得経験値 +10%", {}],
  [20, "会心率 +4%", { crit: 0.04 }],
  [30, "詠唱時間 −8%、再使用時間 −5%", { cast: 0.08, cdr: 0.05 }],
  [42, "秘伝枠 +1", {}],
  [56, "技の威力 +12%、被ダメージ −5%", { skill: 0.12, dr: 0.05 }],
];
const careerBoost = () => Math.min(70, careerPoints()) * 0.006;
const loreSlots = () =>
  2 + (P.lv >= 30 ? 1 : 0) + (careerPoints() >= 5 ? 1 : 0) + (careerPoints() >= 42 ? 1 : 0);
function rememberJob(id) {
  if (P.career.includes(id)) return 0;
  P.career.push(id);
  return careerOf(id);
}
// 職が変わったあとに、条件に合わなくなった技と専用装備を外す。
function settleLoadout() {
  let out = [];
  P.slots = P.slots.map((id) =>
    id !== null && (!P.learned[id] || !canUse(skills[id])) ? null : id,
  );
  if (P.ult !== null && !P.learned[P.ult]) P.ult = null;
  P.lore = Array.from({ length: 5 }, (_, i) => {
    let id = P.lore[i];
    return i < loreSlots() && id != null && P.learned[id] && canUse(skills[id]) ? id : null;
  });
  let base = starter(job()?.type ?? 0);
  P.equip = P.equip.map((g, i) => {
    if (g.sig === undefined || signatureFits(g)) return g;
    obtain(g, true);
    out.push(g.name);
    return Temper.base(base[i]);
  });
  return out;
}
// 技を忘れる。魔導書で覚えたものは残し、職専用の書の技だけを forget のときに失う。
function shedSkills(forget) {
  let kept = { 0: 1 };
  for (let [id, rank] of Object.entries(P.learned)) {
    let s = skills[id];
    if (s?.tome !== undefined && !(forget && typeof s.use === "number")) kept[id] = rank;
  }
  P.learned = kept;
  P.slots = [0, ...P.slots.slice(1).map((id) => (id !== null && kept[id] ? id : null))];
  P.ult = null;
}
// ---- v14.2: 役職で覚えた技の行方 ----
// 初心に還る … これまでの役職で覚えた技はすべて残る（SPは戻らない）。
// 転職の書で今の系譜を途中でやめる … 今の系譜の役職で覚えた技を忘れ、その分のSPが戻る。
// 系譜の頂点まで進んでから書を使ったときと、初心に還って残した技は忘れない。
const treeSkill = (id) => skills[id]?.tome === undefined && skills[id]?.job >= 0;
const keptSkill = (id) => (P.kept142 || []).includes(+id);
function keepSkills() {
  P.kept142 = [...new Set([...(P.kept142 || []), ...Object.keys(P.learned).map(Number).filter(treeSkill)])];
}
// 今の系譜をやめると忘れる技。
const lineSkills = () =>
  Object.keys(P.learned)
    .map(Number)
    .filter((id) => treeSkill(id) && P.jobs.includes(skills[id].job) && !keptSkill(id));
const midway = () => !!job() && !!nextLevel();
function forgetLine() {
  let ids = lineSkills(),
    sp = ids.reduce((n, id) => n + skills[id].cost * (P.learned[id] || 0), 0);
  for (let id of ids) delete P.learned[id];
  P.slots = P.slots.map((id) => (id !== null && !P.learned[id] ? null : id));
  if (P.ult !== null && !P.learned[P.ult]) P.ult = null;
  return { ids, sp };
}
// 今の系譜の専用の書で覚えた技を忘れる（レジェンダリーで別の系譜へ移るとき）。
function forgetLineTomes() {
  for (let id of Object.keys(P.learned)) {
    let s = skills[id];
    if (s?.tome !== undefined && typeof s.use === "number") delete P.learned[id];
  }
  P.slots = P.slots.map((id) => (id !== null && !P.learned[id] ? null : id));
  if (P.ult !== null && !P.learned[P.ult]) P.ult = null;
}
// これまでの職で覚えて、今のツリーにない技（技の画面に並べる）。
const pastSkills = () =>
  Object.keys(P.learned)
    .map(Number)
    .filter((id) => treeSkill(id) && !P.jobs.includes(skills[id].job))
    .map((id) => skills[id]);
const rerootCost = () => 2500 + P.lv * 60 + (P.turns || 0) * 1500;
// 初心に還る。レベルと装備はそのままに、基本職から選び直す。v14.2: 役職で覚えた技は残る。
function reroot() {
  let old = myLine(),
    cost = rerootCost();
  if (!job() || P.lv < 30 || P.gold < cost) return false;
  P.gold -= cost;
  keepSkills();
  P.jobs = [];
  let off = settleLoadout();
  hero.cool = {};
  refresh(true);
  if (old) release(old).catch(console.warn);
  saveNow();
  return off;
}

// ---- 詠唱と大魔法 ----
const Arcana = (() => {
  const live = [],
    rings = new Map();
  let ready2 = false,
    rockG,
    beamG,
    shellG,
    discG;
  const chantTime = (s) => (s.chant ? s.chant * (1 - A.cast) : 0);
  function begin(s) {
    if (hero.stride.air || hero.z > 0 || hero.jump > 0) {
      toast("地面に立って詠唱しよう");
      return;
    }
    let max = chantTime(s);
    hero.chant = { id: s.id, t: 0, max };
    hero.safe = 0;
    hero.stride.ax = hero.stride.az = 0;
    if(Stride.aim)hero.angle=cameraYaw;else aimAt(s.range);
    Stride.clip("chant", clamp(max, 0.1, 5), 2, null);
    tone(196, max, 0.06, "sine");
    tone(294, max, 0.045, "triangle");
  }
  function stop(text, penalty = 0) {
    let c = hero.chant;
    if (!c) return;
    hero.chant = null;
    if (hero.stride.clip === "chant") Stride.clip("idle", 0.1, 2, null);
    if (penalty) hero.cool[c.id] = Math.max(hero.cool[c.id] || 0, penalty);
    if (text) fly(P, text, penalty ? "#ff9a8a" : "#cfe0ff", 20);
  }
  // 敵の攻撃を受けると言葉が途切れ、魔法は発動しない。魔力は減らない。
  function broken() {
    if (!hero.chant) return;
    stop("詠唱失敗！", 3);
    sound("hurt");
    burst(P, "#ff8a7a", 18, 1.6);
  }
  function tick(dt) {
    let c = hero.chant;
    if (!c) return;
    if (P.hp <= 0 || !ready()) return stop("");
    c.t += dt;
    if (c.t < c.max) return;
    let s = skills[c.id];
    hero.chant = null;
    if (hero.stride.clip === "chant") hero.stride.clip = "idle";
    if (P.mp < skillMp(s)) return toast("魔力が足りません");
    P.tally.chant = (P.tally.chant || 0) + 1;
    unleash(c.id);
    if (A.twin && Math.random() < A.twin)
      later(650, () => {
        if (P.hp <= 0) return;
        fly(P, "二重詠唱！", "#ffe9a0", 22);
        unleash(c.id, 0.5);
      });
  }
  const near = (c, r) => Community14.targets().filter((e) => open(e) && distance(c, e) <= r + reach(e) && Combat.clearPath(c,e));
  function aimPoint(s, range) {
    let focus=Combat.select(range,hero.angle,.16);
    return focus?{x:focus.x,y:focus.y}
      : Combat.ground(P,hero.angle,Math.min(150,range*.5));
  }
  // 威力 p は、すべて当たったときの合計の目安。
  function release(s, p, o, range) {
    let big = 1 + (A.area || 0),
      r = s.radius * big,
      c = [17, 18, 19].includes(s.kind) ? { x: P.x, y: P.y } : aimPoint(s, range),
      col = elementColors[s.el];
    const strike = (list, k) => {
      for (let e of list) hitEnemy(e, p * k, o);
      if (list.length) sound("impact");
    };
    show({...s,radius:r,range}, c, P, hero.angle);
    tell(s, c);
    if (s.kind === 12) {
      for (let i = 0; i < 5; i++)
        later(420 + i * 210, () => {
          let a = i * 2.4 + 0.6,
            q = Combat.ground(c,a,i?r*.46:0);
          strike(near(q, r * 0.62), i === 4 ? 0.36 : 0.2);
          shake = Math.max(shake, 0.14 + s.rank * 0.04);
        });
    } else if (s.kind === 13) {
      let n = 6;
      for (let i = 0; i < n; i++)
        later(200 + i * 800, () => {
          let list = near(c, r);
          strike(list, 1.2 / n);
          for (let e of list) {
            e.slow = Math.max(e.slow, 2);
            if (!e.pvp14&&s.rank > 2 && i === 0) stun(e, 3.4);
          }
        });
    } else if (s.kind === 14) {
      let from = P,
        hit = new Set(),
        e = Combat.select(range,hero.angle,.32);
      for (let i = 0; i < r / big && e; i++) {
        hit.add(e);
        let a = { x: from.x, y: from.y },
          b = e,
          k = 0.86 ** i;
        later(i * 70, () => {
          if (!open(b)||distance(a,b)>(i?210:range)+reach(b)||!Combat.clearPath(a,b)) return;
          bolt(a, b, col);
          burst(b, col, 14, 2);
          hitEnemy(b, p * k * 0.62, o);
          sound("impact");
        });
        from = e;
        e = Community14.targets()
          .filter((q) => open(q) && distance(q, from) < 210 && Combat.clearPath(from,q) && (!hit.has(q) || hit.size >= near(from, 210).length))
          .sort((a2, b2) => hit.has(a2) - hit.has(b2) || distance(a2, from) - distance(b2, from))
          .find((q) => q !== from);
        // 相手が1体だけのときは、同じ相手に2度まで落ちる。
        if (!e && i < 1 && open(b)) e = b;
      }
    } else if (s.kind === 15) {
      for (let i = 0; i < 12; i++)
        later(i * 190, () => {
          let list = near(c, r);
          for (let e of list)
            if (!e.boss && e.role !== "giant") {
              e.x += (c.x - e.x) * 0.3;
              e.y += (c.y - e.y) * 0.3;
              e.dash = null;
            }
          if (i % 2) strike(list, 0.07);
        });
      later(2350, () => {
        strike(near(c, r), 0.62);
        burst(c, col, 70, 4);
        shake = Math.max(shake, 0.3);
      });
    } else if (s.kind === 16) {
      let a = hero.angle,
        from = { x: P.x, y: P.y },
        u = cos(a),
        v = sin(a);
      for (let i = 0; i < 4; i++)
        later(90 + i * 130, () => {
          strike(
            Community14.targets().filter((e) => {
              if (!open(e)) return false;
              let dx = e.x - from.x,
                dy = e.y - from.y,
                f = dx * u + dy * v,
                q = Math.abs(dy * u - dx * v);
              return f >= 0 && f <= range + reach(e) && q <= r + reach(e)&&Combat.clearPath(from,e);
            }),
            0.27,
          );
          shake = Math.max(shake, 0.12);
        });
    } else if (s.kind === 17) {
      soothe(s, c, A.mag * 0.6);
      if (s.rank > 1)
        for (let i = 1; i < 10; i++)
          later(i * 800, () => {
            if (distance(P, c) < r) {
              healBy(A.hp * 0.03 * (1 + (A.heal || 0)));
              hero.ward = Math.max(hero.ward, 1);
            }
          });
    } else if (s.kind === 18) {
      P.buffs.power = now() + 15000;
      refresh();
    } else if (s.kind === 19) {
      hero.cool = { [s.id]: skillCd(s) };
      hero.haste = 8;
      toast("すべての技が再び使えるようになった");
    }
  }
  function soothe(s, c, extra) {
    if (distance(P, c) > s.radius || P.hp <= 0) return;
    let v = healBy((A.hp * s.heal + extra) * (1 + (A.heal || 0)));
    if (v) fly(P, "+" + v, "#91ffba", 23);
    hero.ail = 0;
    sound("heal");
  }
  // 仲間に見せるための記録。位置の更新と一緒に送られる。
  let word = { n: 0, id: 0, x: 0, y: 0 };
  function tell(s, c) {
    word = { n: (word.n + 1) % 1000, id: s.id, x: Math.round(clamp(c.x, 0, SPAN)), y: Math.round(clamp(c.y, 0, SPAN)) };
    sendPosition(true);
  }
  // 仲間の大魔法。見た目を再現し、癒しと鼓舞はこちらにも届く。
  function hear(a, seen) {
    let n = a.sn ?? 0;
    if (seen.sn === undefined) {
      seen.sn = n;
      return;
    }
    if (seen.sn === n) return;
    seen.sn = n;
    let s = skills[a.sp];
    if (!s) return;
    let c = { x: a.sx, y: a.sy };
    show(s, c, a, a.angle);
    if (s.kind === 17) soothe(s, c, 0);
    if (s.kind === 18 && distance(P, c) < s.radius && P.hp > 0) {
      P.buffs.power = Math.max(P.buffs.power || 0, now() + 15000);
      refresh();
      fly(P, "鼓舞", "#ffd27a", 18);
    }
  }
  // ---- 見た目 ----
  function setup() {
    if (ready2) return;
    ready2 = true;
    rockG = new T.IcosahedronGeometry(1, 1);
    beamG = new T.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
    shellG = new T.SphereGeometry(1, 28, 18);
    discG = new T.PlaneGeometry(2, 2).rotateX(-PI / 2);
  }
  const lit = (col, o = 1, map = null) =>
    new T.MeshBasicMaterial({
      color: col,
      map,
      transparent: true,
      opacity: o,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    });
  // 光の柱は、視線に対して横を向いた縁ほど薄くする。円柱の輪郭が見えなくなる。
  const shaft = (col, o = 1, map = null) => {
    let m = lit(col, o, map);
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("void main() {", "varying vec3 vSide;\nvarying vec3 vEye;\nvoid main() {")
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvSide = normalMatrix * normal;\nvEye = -mvPosition.xyz;",
        );
      s.fragmentShader = s.fragmentShader
        .replace("void main() {", "varying vec3 vSide;\nvarying vec3 vEye;\nvoid main() {")
        .replace(
          "#include <opaque_fragment>",
          "float face = abs(dot(normalize(vSide), normalize(vEye)));\ndiffuseColor.a *= face * face * smoothstep(0.6, 3.0, length(vEye));\n#include <opaque_fragment>",
        );
    };
    m.customProgramCacheKey = () => "shaft";
    return m;
  };
  function add(len, objs, fn) {
    let g = group(scene);
    for (let o of objs) {
      o.castShadow = o.receiveShadow = false;
      g.add(o);
    }
    if (live.length > (low ? 10 : 22)) drop2(live[0]);
    live.push({ g, start: clock, len, fn });
    fn(g, 0);
    return g;
  }
  function drop2(e) {
    scene.remove(e.g);
    e.g.traverse((m) => m.isMesh && m.material.dispose());
    live.splice(live.indexOf(e), 1);
  }
  function show(s, c, from, angle) {
    setup();
    let col = elementColors[s.el],
      r = s.radius / U,
      at = point(c),
      soft = opt.softFx ? 0.45 : 1;
    if (s.kind === 12) {
      Magic.spawn(c, r, col, "area", s.el);
      for (let i = 0; i < 5; i++) {
        let a = i * 2.4 + 0.6,
          q = { x: c.x + cos(a) * s.radius * 0.46 * +!!i, y: c.y + sin(a) * s.radius * 0.46 * +!!i },
          p = point(q),
          rise = s.el === 1 && s.rank < 3;
        later(i * 210, () => {
          let rock = new T.Mesh(rockG, rise ? lit(col, 0.9 * soft) : new T.MeshBasicMaterial({ color: 0x4a2e24 })),
            core = new T.Mesh(rockG, lit(rise ? 0xffffff : col, 0.5 * soft)),
            tail = new T.Mesh(beamG, shaft(col, 0.42 * soft, Magic.streak())),
            size = 0.5 + s.rank * 0.16;
          add(430, [rock, core, tail], (g, k) => {
            g.position.copy(p);
            let h = rise ? k * 5 : (1 - k * k) * 17;
            rock.position.set(rise ? 0 : (1 - k) * 5, h, 0);
            rock.scale.setScalar(size * (rise ? 1.4 - k : 1));
            rock.rotation.set(k * 5, k * 7, 0);
            core.position.copy(rock.position);
            core.scale.setScalar(size * (rise ? 0.6 : 1.32));
            tail.scale.set(size * 0.9, rise ? h : 6, size * 0.9);
            tail.position.copy(rock.position);
            if (rise) tail.position.y = 0;
            else tail.rotation.z = -0.3;
          });
        });
        later(420 + i * 210, () => {
          burst(q, col, 30, 3.2);
          Magic.spawn(q, r * 0.6, col, i === 4 ? "ult" : "area", s.el);
          sound("impact");
        });
      }
    } else if (s.kind === 13) {
      let disc = new T.Mesh(discG, lit(col, 0.3 * soft, glowMap)),
        shell = new T.Mesh(shellG, lit(col, 0.12 * soft));
      add(5000, [disc, shell], (g, k) => {
        let a = Math.min(1, k * 9) * Math.min(1, (1 - k) * 5);
        g.position.copy(at);
        disc.position.y = 0.12;
        disc.scale.setScalar(r * 1.35);
        disc.rotation.y = k * 3;
        shell.scale.set(r, r * 0.42, r);
        disc.material.opacity = 0.5 * a * soft;
        shell.material.opacity = 0.14 * a * soft;
      });
      for (let i = 0; i < 6; i++) later(i * 800, () => Magic.spawn(c, r * (0.75 + 0.05 * i), col, "area", s.el));
    } else if (s.kind === 14) {
      Magic.spawn(from, 1.5, col, "area", s.el);
    } else if (s.kind === 15) {
      let hole = new T.Mesh(shellG, new T.MeshBasicMaterial({ color: 0x05020c, transparent: true, opacity: 0.92 })),
        rim = new T.Mesh(shellG, lit(col, 0.4 * soft)),
        discs2 = [0, 1, 2].map(() => new T.Mesh(discG, lit(col, 0.4 * soft, glowMap)));
      add(2500, [hole, rim, ...discs2], (g, k) => {
        g.position.copy(at);
        let a = k < 0.9 ? Math.min(1, k * 5) : (1 - k) * 10,
          w = r * 0.24 * a * (1 + 0.06 * sin(k * 60));
        hole.position.y = rim.position.y = 1.7;
        hole.scale.setScalar(w);
        rim.scale.setScalar(w * 1.16);
        discs2.forEach((d, i) => {
          d.position.y = 1.7;
          d.scale.set(r * (1 - ((k * 3 + i / 3) % 1)), 1, r * (1 - ((k * 3 + i / 3) % 1)));
          d.rotation.set(0.35 * sin(i * 2), k * 12 + i, 0.3 * cos(i * 2));
          d.material.opacity = 0.4 * a * soft * ((k * 3 + i / 3) % 1);
        });
      });
      later(2350, () => Magic.spawn(c, r, col, "ult", s.el));
    } else if (s.kind === 16) {
      let p = point(from),
        beam = new T.Mesh(beamG, lit(col, 0.5 * soft)),
        core = new T.Mesh(beamG, lit(0xffffff, 0.8 * soft)),
        len = s.range / U;
      add(700, [beam, core], (g, k) => {
        g.position.set(p.x, p.y + 1.15, p.z);
        g.rotation.set(0, -angle, 0);
        let w = r * Math.sin(PI * Math.min(1, k * 1.04 + 0.05));
        for (let [m, q] of [
          [beam, 1],
          [core, 0.45],
        ]) {
          m.rotation.z = -PI / 2;
          m.scale.set(w * q * 0.8, len * Math.min(1, k * 6 + 0.1), w * q);
        }
      });
      Magic.spawn(from, 1.6, col, "area", s.el);
      for (let i = 1; i < 5; i++)
        later(i * 60, () => burst({ x: from.x + (cos(angle) * s.range * i) / 5, y: from.y + (sin(angle) * s.range * i) / 5 }, col, 12, 2));
    } else if (s.kind === 17) {
      Magic.spawn(c, r * 0.5, "#8dffc0", "heal", 7);
      if (s.rank > 1) {
        let disc = new T.Mesh(discG, lit(col, 0.4 * soft, Magic.sigil())),
          wall = new T.Mesh(beamG, shaft(col, 0.2 * soft, Magic.streak()));
        add(8000, [disc, wall], (g, k) => {
          let a = Math.min(1, k * 12) * Math.min(1, (1 - k) * 8);
          g.position.copy(at);
          disc.position.y = 0.1;
          disc.scale.setScalar(r);
          disc.rotation.y = k * 4;
          disc.material.opacity = 0.2 * a * soft;
          wall.scale.set(r, 2.4, r);
          wall.material.opacity = 0.2 * a * soft;
        });
      }
    } else if (s.type === "ult") Magic.spawn(c, r, col, "ult", s.el);
    else Magic.spawn(c, Math.max(1.4, Math.min(3, r || 1.6)), col, [4, 5, 6].includes(s.kind) ? "heal" : "area", s.el);
  }
  // 詠唱中の足元の魔法陣。自分と仲間で使い回す。
  function circle(key, p, k, el, big) {
    setup();
    let e = rings.get(key);
    if (!e) {
      let map = Magic.sigil(),
        low2 = new T.Mesh(discG, lit(0xffffff, 0.8, map)),
        up2 = new T.Mesh(discG, lit(0xffffff, 0.6, map)),
        pole2 = new T.Mesh(beamG, shaft(0xffffff, 0.2, Magic.streak())),
        g = group(scene);
      g.add(low2, up2, pole2);
      rings.set(key, (e = { g, low2, up2, pole2 }));
    }
    e.used = clock;
    e.g.visible = true;
    e.g.position.copy(p);
    let col = elementColors[el],
      w = (big ? 2.3 : 1.45) * smooth(0, 0.16, k),
      t = clock / 1000,
      soft = opt.softFx ? 0.5 : 1;
    for (let m of [e.low2, e.up2, e.pole2]) m.material.color.set(col);
    e.low2.position.y = 0.1;
    e.low2.scale.setScalar(w);
    e.low2.rotation.y = t * 1.1;
    e.low2.material.opacity = (0.5 + 0.45 * k) * soft;
    e.up2.position.y = 0.5 + 1.9 * k;
    e.up2.scale.setScalar(w * (0.34 + 0.3 * k));
    e.up2.rotation.y = -t * 1.9;
    e.up2.material.opacity = (0.3 + 0.5 * k) * soft;
    e.pole2.scale.set(w * 0.8, 0.4 + 3.2 * k, w * 0.8);
    e.pole2.material.opacity = 0.34 * k * soft;
  }
  function draw() {
    for (let e of live.slice()) {
      let k = (clock - e.start) / e.len;
      if (k >= 1 || k < 0) drop2(e);
      else e.fn(e.g, k);
    }
    if (hero.chant) {
      let s = skills[hero.chant.id];
      circle("me", point(P), hero.chant.t / hero.chant.max, s.el, s.chant > 2.5);
    }
    for (let [key, e] of rings)
      if (clock - e.used > 40 || clock < e.used) {
        e.g.visible = false;
        if (key !== "me" && clock - e.used > 8000) {
          scene.remove(e.g);
          rings.delete(key);
        }
      }
  }
  function clear() {
    hero.chant = null;
    while (live.length) drop2(live[0]);
    for (let e of rings.values()) e.g.visible = false;
  }
  return {
    begin,
    stop,
    broken,
    tick,
    release,
    draw,
    clear,
    circle,
    hear,
    tell,
    chantTime,
    get word() {
      return word;
    },
  };
})();

// ---- 見切り ----
// 敵の攻撃が届く直前に通常攻撃を当てると、その攻撃を打ち消して大きな傷を負わせる。
// 予告の中に立っていることが条件。強すぎないよう、連打の途中では決まらず、
// 相手ごとに間をあけ、スタミナも使う。
const Duel = (() => {
  const cost = 14,
    pause = 620;
  const span = () => 230 + Math.min(120, (A.parry || 0) * 90);
  const close = (e) => distance(P, e) < 96 + reach(e) * 1.4;
  // 打ち返せる攻撃のうち、いちばん早く届くもの。
  function chance(limit, lead = 0) {
    let best = null;
    if (hero.st < cost || hero.chant) return null;
    for (let h of hazards) {
      let e = h.src,
        left2 = h.t1 - clock - lead;
      if (h.done || left2 <= 0 || left2 > limit || h.shape === "safe") continue;
      if (!e || !open(e) || e.parryAt > clock || !close(e) || !inHazard(h, P)) continue;
      if (!best || h.t1 < best.t1) best = h;
    }
    return best;
  }
  function strike(power, o, valid) {
    if (hero.calm < pause) return null;
    let h = chance(span());
    if (!h || (valid&&!valid(h.src))) return null;
    let e = h.src,
      heavy = ["chief", "giant", "alpha"].includes(e.role) || e.captain;
    hero.st -= cost;
    e.parryAt = clock + (e.boss ? 12000 : heavy ? 7000 : 4500);
    // ボスは受けた一撃だけを打ち消す。ほかの魔物は構えごと崩れる。
    hazards = hazards.filter((q) =>
      e.boss ? q.src !== e || Math.abs(q.t1 - h.t1) > 60 || !inHazard(q, P) : q.src !== e || q.done,
    );
    if (!e.boss) {
      e.dash = null;
      e.mode = "chase";
      stun(e, heavy ? 1 : 1.7);
      e.cd = Math.max(e.cd, 1.4);
    } else if (e.dash && clock < e.dash.t0) e.dash = null;
    let k = (e.boss ? 2.1 : heavy ? 2.6 : 3.2) * (1 + (A.parry || 0));
    hitEnemy(e, power * k, { ...o, parry: true });
    hero.inv = Math.max(hero.inv, 0.28);
    hero.perfect = true;
    P.mp = Math.min(A.mp, P.mp + A.mp * 0.05);
    P.tally.parry = (P.tally.parry || 0) + 1;
    fly(P, "見切り！", "#fff3b0", 27);
    Magic.spawn(e, 1.5, "#fff0b8", "area", 7);
    burst(e, "#fff6d0", 44, 3.6);
    shake = Math.max(shake, 0.2);
    for (let [f, d] of [
      [1320, 0],
      [1980, 0.03],
      [880, 0.06],
    ])
      tone(f, 0.22, 0.14, "triangle", d);
    return e;
  }
  // 縮む輪が内側の円に重なる瞬間が合図。
  function draw() {
    let bowLead = clamp(A.rate * 0.94, 0.19, 0.39) * 390,
      h = chance(900, 0);
    if (!h) return;
    let left2 = h.t1 - clock,
      e = h.src,
      xy = project(point(e), (e.boss ? 1.9 : 1.15) * (e.boss ? 1 : e.size));
    if (!xy) return;
    let k = clamp((left2 - bowLead) / 700, 0, 1),
      // 手を止めていないと間に合わない。そのときは灰色の輪にする。
      steady = clock + Math.max(0, left2 - bowLead) - (hero.lastHit ?? -9999) > pause,
      hot = steady && left2 - bowLead < span() && left2 - bowLead > 0;
    pen.save();
    pen.lineWidth = hot ? 5 : 2.5;
    pen.strokeStyle = hot ? "#ffe27a" : steady ? "#ffffffc0" : "#8892a288";
    pen.shadowColor = "#ffce4a";
    pen.shadowBlur = hot ? 16 : 5;
    pen.beginPath();
    pen.arc(xy[0], xy[1], 17 + 46 * k, 0, TAU);
    pen.stroke();
    pen.lineWidth = 1.6;
    pen.beginPath();
    pen.arc(xy[0], xy[1], 17, 0, TAU);
    pen.stroke();
    if (hot) {
      pen.fillStyle = "#fff3b0";
      pen.font = "900 17px system-ui";
      pen.textAlign = "center";
      pen.fillText("今！", xy[0], xy[1] + 6);
    }
    pen.restore();
  }
  return { strike, draw };
})();
