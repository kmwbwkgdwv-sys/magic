"use strict";
// 装備・セット・道具・転職の書。
const slotNames = ["武器", "頭", "胴", "膝", "靴", "アクセサリー"],
  pieceNames = ["", "兜", "鎧", "膝当て", "靴", "護符"],
  grades = ["普通", "上質", "希少", "英雄級", "伝説"],
  colors = ["#ebeff5", "#8de8cb", "#8ec4ff", "#d9a0ff", "#ffce76"],
  gradeValue = [1, 1.18, 1.4, 1.66, 1.98],
  bands = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const bandOf = (lv) => clamp(Math.floor(lv / 10), 0, 10);
const gearPower = (lv, rank) =>
  Math.ceil((2 + lv * 0.92) * gradeValue[rank] * 10) / 10;
// 追加効果。装備・セット・心得・固有特性はすべて同じ鍵で合算する。
const perks = {
  hp: ["最大HP", 0.03],
  atk: ["攻撃力", 0.025],
  mag: ["魔力", 0.025],
  def: ["防御力", 0.035],
  crit: ["会心率", 0.014],
  mpr: ["魔力の自然回復", 0.08],
  mp: ["最大魔力", 0.04],
  spd: ["移動速度", 0.014],
  aspd: ["攻撃速度", 0.02],
  ls: ["HP吸収", 0.005],
  gold: ["獲得金貨", 0.06],
  drop: ["ドロップ率", 0.05],
  ...Object.fromEntries(
    elements.slice(1).map((e, i) => ["e" + (i + 1), [e + "の威力", 0.05]]),
  ),
};
const perkText = ([k, v]) =>
  perks[k][0] + " +" + (v * 100).toFixed(v < 0.1 ? 1 : 0).replace(".0", "") + "%";
const setList = [
  ["旅人", "樫木", "鋼鉄", "翡翠", "琥珀", "白銀", "黒曜", "星屑", "月光", "天空", "神代"].map(
    (name, i) => ({
      name,
      lv: bands[i],
      from: "shop",
      bonus: [["hp", "def", "atk", "mag", "mpr", "hp", "crit", "mag", "spd", "aspd", "atk"][i], [0.05, 0.05, 0.04, 0.04, 0.12, 0.05, 0.03, 0.05, 0.05, 0.05, 0.06][i]],
    }),
  ),
  [
    ["氷狼", "spd", 0.07],
    ["亡霊騎士", "ls", 0.02],
    ["雷雲", "aspd", 0.08],
    ["森守", "mpr", 0.2],
    ["小鬼", "gold", 0.15],
    ["砂賊王", "crit", 0.05],
    ["沼蛇", "hp", 0.08],
    ["火狼", "atk", 0.07],
    ["影月", "mag", 0.07],
  ].map(([name, k, v], zone) => ({
    name,
    lv: zones[zone].lv,
    from: "field",
    zone,
    bonus: [k, v],
  })),
  [
    ["フェンリル", "e3", 0.12],
    ["星喰い", "def", 0.12],
    ["黄昏王", "crit", 0.07],
    ["樹王", "hp", 0.1],
    ["ロード", "atk", 0.08],
    ["魔神", "e6", 0.12],
    ["大蛇", "ls", 0.025],
    ["獄炎", "e1", 0.12],
    ["宵魔女", "mag", 0.1],
  ].map(([name, k, v], zone) => ({
    name,
    lv: Math.min(100, zones[zone].lv + 6),
    from: "boss",
    zone,
    bonus: [k, v],
  })),
  [
    ["冥竜", "hp", 0.12],
    ["堕星", "crit", 0.09],
    ["深淵", "atk", 0.12],
  ].map(([name, k, v], i) => ({
    name,
    lv: abysses[i].lv,
    from: "abyss",
    zone: 9 + i,
    bonus: [k, v],
  })),
]
  .flat()
  .map((s, id) => ({ id, ...s }));
const setFrom = (from, zone) =>
  setList.find((s) => s.from === from && s.zone === zone);
// 一点物。魔物がごくまれに落とす。[名前, 枠, 武器種, 属性, 特別な効果]
const relics = [
  [
    ["凍てつく牙", 0, 2, 3, ["aspd", 0.12]],
    ["雪原の耳当て", 1, 0, 0, ["spd", 0.08]],
    ["霜の涙", 5, 0, 0, ["e3", 0.2]],
  ],
  [
    ["星屑を断つ剣", 0, 0, 7, ["crit", 0.1]],
    ["流浪の外套", 2, 0, 0, ["drop", 0.25]],
    ["黒い羅針盤", 5, 0, 0, ["e8", 0.2]],
  ],
  [
    ["雲裂きの弓", 0, 3, 4, ["crit", 0.12]],
    ["雲踏みの靴", 4, 0, 0, ["spd", 0.12]],
    ["天の鈴", 5, 0, 0, ["mpr", 0.4]],
  ],
  [
    ["古木の杖", 0, 1, 5, ["mpr", 0.3]],
    ["木漏れ日の冠", 1, 0, 0, ["hp", 0.1]],
    ["森の種", 5, 0, 0, ["e5", 0.2]],
  ],
  [
    ["ゴブリンの宝剣", 0, 0, 1, ["gold", 0.4]],
    ["幸運の兎足", 5, 0, 0, ["drop", 0.3]],
    ["草原の旅靴", 4, 0, 0, ["spd", 0.09]],
  ],
  [
    ["砂王の槍", 0, 6, 6, ["atk", 0.12]],
    ["蜃気楼の仮面", 1, 0, 0, ["crit", 0.08]],
    ["琥珀の瞳", 5, 0, 0, ["e6", 0.2]],
  ],
  [
    ["大蛇の魔導書", 0, 7, 2, ["ls", 0.04]],
    ["沼渡りの脚甲", 3, 0, 0, ["def", 0.14]],
    ["水魔の鱗", 5, 0, 0, ["e2", 0.2]],
  ],
  [
    ["溶岩の拳甲", 0, 5, 1, ["atk", 0.14]],
    ["火竜の胸当て", 2, 0, 0, ["hp", 0.14]],
    ["消えない灯", 5, 0, 0, ["e1", 0.2]],
  ],
  [
    ["月光の竪琴", 0, 9, 7, ["mag", 0.14]],
    ["宵闇の頭巾", 1, 0, 0, ["crit", 0.1]],
    ["欠けた月", 5, 0, 0, ["e7", 0.2]],
  ],
];
function rollPerks(rank, r = Math.random) {
  let keys = Object.keys(perks),
    out = [];
  for (let n = [0, 1, 2, 2, 3][rank]; n > 0; n--) {
    let k = keys.splice(Math.floor(r() * keys.length), 1)[0];
    out.push([
      k,
      Math.round(perks[k][1] * (0.75 + r() * 0.5) * (0.8 + rank * 0.3) * 1000) /
        1000,
    ]);
  }
  return out;
}
function gear(slot, set, rank, wt = 0, el = 0, lv = set.lv) {
  let g = {
    slot,
    lv,
    rank,
    set: set.id,
    name:
      set.name +
      "の" +
      (slot ? pieceNames[slot] : weaponNames[wt]) +
      (el ? "・" + elements[el] : ""),
    value: gearPower(lv, rank),
  };
  if (!slot) g.wt = wt;
  if (el) g.el = el;
  let a = rollPerks(rank);
  if (a.length) g.a = a;
  return g;
}
function relic(zone, i) {
  let [name, slot, wt, el, special] = relics[zone][i],
    lv = Math.min(100, zones[zone].lv + 5),
    g = { slot, lv, rank: 4, name, value: gearPower(lv, 4), relic: 1 };
  if (!slot) g.wt = wt;
  if (el) g.el = el;
  g.a = [special, ...rollPerks(2).filter((p) => p[0] !== special[0])];
  return g;
}
// 転職祝いの武器。レジェンダリーの武器だけは持ち主のレベルと一緒に育つ。
function jobWeapon(j, lv) {
  let g = {
    slot: 0,
    lv: Math.max(1, Math.min(lv, 100)),
    rank: Math.min(4, j.rank + 1),
    name: j.name + "の" + weaponNames[j.type],
    wt: j.type,
    gift: 1,
  };
  if (j.el) g.el = j.el;
  g.value = gearPower(g.lv, g.rank);
  g.a = rollPerks(g.rank);
  if (j.rank === 3) g.grow = 1;
  return g;
}
const starter = () => [0, 1, 2, 3, 4, 5].map((i) => gear(i, setList[0], 0));
const gearValue = (g) => (g.grow ? gearPower(P.lv, g.rank) : g.value);
// 表示と計算で共用する、装備1つ分の能力。
function gearStats(g) {
  let v = gearValue(g);
  if (!g.slot) {
    let main = magicTypes.includes(g.wt) ? "mag" : "atk";
    return { [main]: v * 1.25, [main === "atk" ? "mag" : "atk"]: v * 0.55 };
  }
  return [
    ,
    { def: v * 0.5, mp: v * 0.9 },
    { def: v * 0.95, hp: v * 2.6 },
    { def: v * 0.65, hp: v * 1.5 },
    { def: v * 0.4, speed: 3 + g.rank * 2.2 },
    { atk: v * 0.45, mag: v * 0.45 },
  ][g.slot];
}
const statNames = {
  atk: "攻撃力",
  mag: "魔力",
  def: "防御力",
  hp: "HP",
  mp: "最大魔力",
  speed: "移動速度",
};
const gearText = (g) =>
  Object.entries(gearStats(g))
    .map(([k, v]) => statNames[k] + " +" + Math.round(v))
    .join("　");
const gearScore = (g) => gearValue(g) * (1 + (g.a?.length || 0) * 0.05);
const sellPrice = (g) => Math.ceil(8 + g.value * 3);
const price = (g) => Math.ceil(g.value * 10 * (g.el ? 1.35 : 1) + 18);
const wearable = (g) => g.lv <= P.lv + 3 || g.grow;

// 道具。price はレベルに応じて少しずつ上がる。
const goods = {
  hp1: ["回復薬", "heal", "HPを35%回復", 14, 1.1, "#ff7f86", 0.35],
  hp2: ["上級回復薬", "heal", "HPを65%回復", 40, 2.6, "#ff5f7c", 0.65],
  hp3: ["完全回復薬", "heal", "HPを全回復", 140, 6, "#ff4aa0", 1],
  mp1: ["魔力回復薬", "mana", "魔力を45%回復", 18, 1.2, "#6fb4ff", 0.45],
  mp2: ["上級魔力回復薬", "mana", "魔力を全回復", 60, 3, "#4f8dff", 1],
  bread: ["黒パン", "food", "空腹を30回復", 8, 0.3, "#e0b070", 30],
  meat: ["焼き肉", "food", "空腹を55回復", 18, 0.6, "#d98a5a", 55],
  stew: ["冒険者のシチュー", "food", "空腹を90回復し、HPの自然回復が2分間3倍", 60, 1.6, "#ffb65e", 90],
  atkUp: ["剛力の薬", "buff", "攻撃力と魔力 +25%（2分）", 50, 2.4, "#ff9d4f", "power"],
  defUp: ["鉄壁の薬", "buff", "受けるダメージ −25%（2分）", 50, 2.4, "#9fb6cf", "guard"],
  spdUp: ["疾風の薬", "buff", "移動と攻撃の速度 +18%（2分）", 50, 2.4, "#8effb3", "swift"],
  luck: ["幸運の香", "buff", "ドロップ率 +50%（5分）", 120, 4, "#ffe27a", "luck"],
  ward: ["耐性薬", "buff", "毒・火傷・凍傷などの環境を3分間防ぐ", 45, 1, "#c9a8ff", "ward"],
  ice: ["氷結の瓶", "foe", "周囲の敵を3.5秒凍らせる（ボスは1.2秒）", 45, 2, "#a9f1ff", "ice"],
  smoke: ["煙幕玉", "foe", "5秒間、敵に見つからず狙われない", 40, 1.6, "#b9c2cc", "smoke"],
  venom: ["毒霧の瓶", "foe", "周囲の敵に8秒間の毒", 45, 2, "#9be07a", "venom"],
  slow: ["粘着の罠", "foe", "周囲の敵の動きを8秒間半減", 35, 1.5, "#d6c08a", "slow"],
  crack: ["破甲の粉", "foe", "周囲の敵が受けるダメージ +25%（10秒）", 60, 2.6, "#ffb0b0", "crack"],
};
for (let [id, [name, type, text, base, per, color, v]] of Object.entries(goods))
  goods[id] = { id, name, type, text, base, per, color, v };
const goodPrice = (id) => Math.ceil(goods[id].base + goods[id].per * P.lv);
const buffTime = { power: 120, guard: 120, swift: 120, luck: 300, ward: 180 };
const buffNames = {
  power: "剛力",
  guard: "鉄壁",
  swift: "疾風",
  luck: "幸運",
  ward: "耐性",
  feast: "満腹",
};
const bookPrice = [1500, 9000, 70000, 350000];
// 転職の書の抽選。1冊でも世界にあるユニーク以上は選ばれない。
function rollBookRank(kind) {
  let r = Math.random();
  return kind === "abyss"
    ? r < 0.05
      ? 3
      : r < 0.25
        ? 2
        : 1
    : r < 0.03
      ? 3
      : r < 0.18
        ? 2
        : r < 0.68
          ? 1
          : 0;
}
