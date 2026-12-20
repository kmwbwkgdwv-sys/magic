"use strict";
// 装備・セット・道具・転職の書。
const slotNames = ["武器", "頭", "胴", "膝", "靴", "アクセサリー"],
  pieceNames = ["", "兜", "鎧", "膝当て", "靴", "護符"],
  grades = ["普通", "上質", "希少", "英雄級", "伝説"],
  colors = ["#ebeff5", "#8de8cb", "#8ec4ff", "#d9a0ff", "#ffce76"],
  gradeValue = [1, 1.18, 1.4, 1.66, 1.98],
  bands = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
// v14.8: バッグの装備は数の制限なし（どれだけでも持てる）。
const BAG_MAX = Infinity;
const bandOf = (lv) => clamp(Math.floor(lv / 10), 0, 10);
const gearPower = (lv, rank) => Math.ceil((2 + lv * 0.92) * gradeValue[rank] * 10) / 10;
// 追加効果。装備・セット・心得・固有特性はすべて同じ鍵で合算する。
const perks = {
  hp: ["最大HP", 0.03],
  atk: ["攻撃力", 0.025],
  mag: ["魔力", 0.025],
  def: ["防御力", 0.035],
  crit: ["会心率", 0.014],
  mpr: ["魔力薬の回復量", 0.08],
  mp: ["最大魔力", 0.04],
  spd: ["移動速度", 0.014],
  aspd: ["攻撃速度", 0.02],
  ls: ["HP吸収", 0.005],
  gold: ["獲得金貨", 0.06],
  drop: ["ドロップ率", 0.05],
  heal: ["回復量", 0.05],
  cdr: ["再使用時間の短縮", 0.022],
  skill: ["技の威力", 0.03],
  parry: ["見切りの威力", 0.12],
  // 詠唱時間の短縮は、英雄級と伝説にごくまれに付く。
  cast: ["詠唱時間の短縮", 0.05],
  critDmg: ["会心の威力", 0.1],
  dr: ["被ダメージの軽減", 0.03],
  area: ["技の範囲", 0.05],
  mpCost: ["消費魔力の軽減", 0.05],
  hpr: ["HPの自然回復", 0.5],
  burn: ["攻撃時の炎上", 0.05],
  null: ["攻撃の無効化", 0.02],
  freeze: ["攻撃時の凍結", 0.02],
  ...Object.fromEntries(elements.slice(1).map((e, i) => ["e" + (i + 1), [e + "の威力", 0.05]])),
};
const perkText = ([k, v]) => perks[k][0] + " +" + Number((v * 100).toFixed(3)) + "%";
const setList = [
  ["旅人", "樫木", "鋼鉄", "翡翠", "琥珀", "白銀", "黒曜", "星屑", "月光", "天空", "神代"].map((name, i) => ({
    name,
    lv: bands[i],
    from: "shop",
    bonus: [
      ["hp", "def", "atk", "mag", "mpr", "hp", "crit", "mag", "spd", "aspd", "atk"][i],
      [0.05, 0.05, 0.04, 0.04, 0.12, 0.05, 0.03, 0.05, 0.05, 0.05, 0.06][i],
    ],
  })),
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
// 各地方の探索・狩猟・秘儀に対応した装備。既存32シリーズの番号は維持する。
const rimPerks12 = [
  [
    ["def", 0.12],
    ["freeze", 0.045],
    ["e3", 0.16],
  ],
  [
    ["mp", 0.18],
    ["cdr", 0.077],
    ["critDmg", 0.28],
  ],
  [
    ["heal", 0.2],
    ["aspd", 0.105],
    ["e7", 0.19],
  ],
  [
    ["hpr", 0.62],
    ["spd", 0.075],
    ["drop", 0.16],
  ],
  [
    ["gold", 0.23],
    ["crit", 0.06],
    ["e6", 0.165],
  ],
  [
    ["mpCost", 0.12],
    ["mpr", 0.23],
    ["ls", 0.022],
  ],
  [
    ["burn", 0.105],
    ["atk", 0.115],
    ["parry", 0.33],
  ],
  [
    ["mag", 0.125],
    ["area", 0.13],
    ["skill", 0.15],
  ],
];
for (const r of rims12)
  r.sets.forEach((name, k) => {
    const id = setList.length;
    setList.push({ id, name, zone: r.zone, rim: r.id, path: k, from: "outer", lv: r.lv, bonus: rimPerks12[r.id][k] });
  });
const setCode12 = (id) => (id < 32 ? id + 1 : 140 + id - 32);
function loadouts12(list) {
  const counts = new Map();
  for (const g of list)
    if (g.set !== undefined && setList[g.set] && !Temper.broken(g)) counts.set(g.set, (counts.get(g.set) || 0) + 1);
  return [...counts.entries()].map(([id, n]) => {
    const set = setList[id],
      [key, v] = set.bonus,
      step = Math.floor(n / 2),
      factor = [0, 0.3, 0.65, 1][step];
    return { set, n, step, bonus: [key, v * factor] };
  });
}
const setFrom = (from, zone) => setList.find((s) => s.from === from && s.zone === zone);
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
// 追加効果の抽選表。レア度が上がるほど良い組から選ばれ、詠唱短縮は最後の組だけにある。
const perkPools = [
  ["atk", "mag", "hp", "def", "mp", "mpr"],
  ["crit", "spd", "aspd", "gold", "drop", "heal", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"],
  ["ls", "cdr", "skill", "parry"],
  ["cast"],
];
const perkOdds = [
  [1, 0, 0, 0],
  [1, 0, 0, 0],
  [0.72, 0.28, 0, 0],
  [0.5, 0.39, 0.102, 0.008],
  [0.36, 0.4, 0.215, 0.025],
];
function rollPerks(rank, r = Math.random) {
  let pools = perkPools.map((p) => p.slice()),
    out = [];
  for (let n = [0, 1, 2, 2, 3][rank]; n > 0; n--) {
    let q = r(),
      i = 0;
    while (i < 3 && (q -= perkOdds[rank][i]) >= 0) i++;
    while (!pools[i].length) i--;
    let k = pools[i].splice(Math.floor(r() * pools[i].length), 1)[0];
    out.push([k, Math.round(perks[k][1] * (0.75 + r() * 0.5) * (0.8 + rank * 0.3) * 1000) / 1000]);
  }
  return out;
}
function gear(slot, set, rank, wt = 0, el = 0, lv = set.lv) {
  let g = {
    slot,
    lv,
    rank,
    set: set.id,
    name: set.name + "の" + (slot ? pieceNames[slot] : weaponNames[wt]) + (el ? "・" + elements[el] : ""),
    value: gearPower(lv, rank),
  };
  if (!slot) g.wt = wt;
  if (el) g.el = el;
  let a = rollPerks(rank);
  if (a.length) g.a = a;
  g.dur = Temper.max(g);
  return g;
}
function relic(zone, i) {
  let [name, slot, wt, el, special] = relics[zone][i],
    lv = Math.min(100, zones[zone].lv + 5),
    g = { slot, lv, rank: 4, name, value: gearPower(lv, 4), relic: 1 };
  if (!slot) g.wt = wt;
  if (el) g.el = el;
  g.a = [special, ...rollPerks(2).filter((p) => p[0] !== special[0])];
  g.dur = Temper.max(g);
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
  g.dur = Temper.max(g);
  return g;
}
// 旅の始まりの持ち物。肌着と木の剣だけの、いちばん薄着の姿。
const starterNames = ["木の剣", "麻の髪ひも", "麻の肌着", "麻の短ズボン", "草編みのサンダル", "木彫りのお守り"];
const starter = (wt = 0) =>
  starterNames.map((name, slot) => {
    let g = { slot, lv: 1, rank: 0, name, value: 1.6, plain: 1 };
    if (!slot) {
      g.wt = wt;
      g.name = "木の" + weaponNames[wt];
    }
    g.dur = Temper.max(g);
    return g;
  });
// 専用武器。その職（と、そこから続く職）だけが装備できる。
// [名前, 職, 武器種, 属性, [刃, 縁, 柄, 石], 特別な効果, 由来]
const signatures = [
  [
    "暁を継ぐ聖剣アウロラ",
    24,
    0,
    7,
    [0xfff4d8, 0xffcf62, 0x2f5aa8, 0xfff0a0],
    [
      ["atk", 0.16],
      ["crit", 0.1],
      ["parry", 0.5],
    ],
    "勇者だけが鞘から抜ける、夜明け色の剣",
  ],
  [
    "終焉の王笏ゲヘナ",
    25,
    1,
    8,
    [0x3a2030, 0xb8324a, 0x1c1420, 0xff4a6a],
    [
      ["mag", 0.18],
      ["cast", 0.14],
      ["skill", 0.12],
    ],
    "魔王の玉座に立てかけられていた杖",
  ],
  [
    "無銘・虚ろの双牙",
    26,
    2,
    8,
    [0x2a2640, 0x8a7ad0, 0x16121e, 0xb49aff],
    [
      ["crit", 0.14],
      ["critDmg", 0.35],
      ["spd", 0.1],
    ],
    "影さえ斬る、名前のない刃",
  ],
  [
    "天照の大弓",
    27,
    3,
    1,
    [0xffd27a, 0xff8a3a, 0x7a2a1c, 0xffb03a],
    [
      ["atk", 0.16],
      ["e1", 0.25],
      ["aspd", 0.12],
    ],
    "矢の代わりに日の光をつがえる弓",
  ],
  [
    "破壊神の右腕",
    28,
    5,
    6,
    [0x5a3a30, 0xd0863a, 0x2a1a16, 0xff7a3a],
    [
      ["atk", 0.18],
      ["critDmg", 0.4],
      ["hp", 0.1],
    ],
    "大地を割ったと伝わる籠手",
  ],
  [
    "竜神槍ウロボロス",
    29,
    6,
    2,
    [0x8fd8e8, 0x2a7aa0, 0x1c3448, 0x6fe0ff],
    [
      ["hp", 0.16],
      ["atk", 0.12],
      ["dr", 0.08],
    ],
    "尾をかむ竜が巻きついた槍",
  ],
  [
    "創世の書ゲネシス",
    30,
    7,
    7,
    [0xfff8ea, 0xe0b04a, 0x8a6a3a, 0xb8fff0],
    [
      ["mag", 0.16],
      ["heal", 0.3],
      ["cast", 0.12],
    ],
    "まだ書かれていない頁のある、はじまりの本",
  ],
  [
    "時空の竪琴クロノス",
    31,
    9,
    4,
    [0xdfe8ff, 0x9a8aff, 0x3a3a6a, 0xa8c8ff],
    [
      ["cdr", 0.12],
      ["mag", 0.14],
      ["cast", 0.12],
    ],
    "弾くたびに一拍だけ時が戻る琴",
  ],
  [
    "真紅の契り刃",
    14,
    0,
    8,
    [0xb02a3a, 0x4a1420, 0x1c1014, 0xff4a5a],
    [
      ["ls", 0.04],
      ["atk", 0.14],
      ["crit", 0.08],
    ],
    "血の盟約で鍛えた剣",
  ],
  [
    "禁書アポクリファ",
    15,
    1,
    8,
    [0x4a3a6a, 0xa87aff, 0x1e1628, 0xd08aff],
    [
      ["mag", 0.16],
      ["cast", 0.1],
      ["mpCost", 0.12],
    ],
    "頁ではなく杖に綴じられた禁じられた言葉",
  ],
  [
    "刻盗みの短針",
    16,
    2,
    5,
    [0xd8c07a, 0x6a5a3a, 0x2a2a2a, 0x8effd0],
    [
      ["cdr", 0.1],
      ["aspd", 0.12],
      ["spd", 0.08],
    ],
    "大時計から抜き取られた針",
  ],
  [
    "銀河弓ミルキーウェイ",
    17,
    3,
    7,
    [0xc8d8ff, 0x7a8ae0, 0x2a2a5a, 0xe8f0ff],
    [
      ["crit", 0.12],
      ["critDmg", 0.3],
      ["atk", 0.1],
    ],
    "弦に星の砂をまとう弓",
  ],
  [
    "黒翼の審判杖",
    18,
    4,
    8,
    [0x2c2c3c, 0xc9ccd8, 0x14141c, 0xa8c0ff],
    [
      ["mag", 0.14],
      ["skill", 0.14],
      ["heal", 0.15],
    ],
    "片翼の天使が落とした聖杖",
  ],
  [
    "雷帝の鉄拳",
    19,
    5,
    4,
    [0x8a94c8, 0xffe14f, 0x2c2c54, 0xfff27a],
    [
      ["aspd", 0.14],
      ["atk", 0.12],
      ["e4", 0.2],
    ],
    "握ると雲が鳴る",
  ],
  [
    "氷獄龍の逆鱗槍",
    20,
    6,
    3,
    [0xcff4ff, 0x5ab8e0, 0x22506a, 0x8ff0ff],
    [
      ["freeze", 0.05],
      ["def", 0.14],
      ["atk", 0.12],
    ],
    "溶けない氷でできた穂先",
  ],
  [
    "七十二柱の契約書",
    21,
    7,
    8,
    [0x5a1e2e, 0xd0a04a, 0x2a1016, 0xff6a5a],
    [
      ["mag", 0.15],
      ["burn", 0.15],
      ["cast", 0.08],
    ],
    "すべての頁に署名がある",
  ],
  [
    "真理の錬成槌",
    22,
    8,
    1,
    [0xf0c860, 0xfff0b0, 0x6a3a1c, 0xff9a4a],
    [
      ["gold", 0.3],
      ["mag", 0.14],
      ["drop", 0.2],
    ],
    "打ったものの本質を変える槌",
  ],
  [
    "終楽章レクイエム",
    23,
    9,
    8,
    [0x4a4058, 0xc0b0e0, 0x1c1824, 0xd8c8ff],
    [
      ["mag", 0.15],
      ["mpr", 0.4],
      ["dr", 0.06],
    ],
    "最後の一音だけが弾けない竪琴",
  ],
  [
    "蒼炎剣ヴェルグ",
    4,
    0,
    1,
    [0x5a9ae0, 0x2a3a6a, 0x1a1a2a, 0x6ac8ff],
    [
      ["atk", 0.12],
      ["mag", 0.1],
      ["ls", 0.02],
    ],
    "青い火がともる魔剣",
  ],
  [
    "影縫いの忍刀",
    6,
    2,
    8,
    [0x3a3a4a, 0x7a6ab0, 0x141418, 0xb090ff],
    [
      ["crit", 0.1],
      ["spd", 0.08],
      ["aspd", 0.08],
    ],
    "影を縫いとめる黒い刃",
  ],
  [
    "蒼龍槍ソウテン",
    10,
    6,
    2,
    [0x9ad0f0, 0x2a6aa8, 0x1c2c48, 0x6fd0ff],
    [
      ["hp", 0.12],
      ["atk", 0.1],
      ["e2", 0.15],
    ],
    "龍の背で振るうための長槍",
  ],
  [
    "無想の太刀",
    "剣聖",
    0,
    0,
    [0xe6edf2, 0x8a94a0, 0x2a3444, 0xcfe8ff],
    [
      ["atk", 0.12],
      ["parry", 0.6],
      ["crit", 0.08],
    ],
    "構えを捨てた者の刀",
  ],
  [
    "刻詠みの杖",
    "時空術師",
    1,
    4,
    [0xb8c0f0, 0x6a6ac0, 0x2a2a50, 0xb0b8ff],
    [
      ["mag", 0.12],
      ["cast", 0.1],
      ["cdr", 0.06],
    ],
    "針のない時計が埋まった杖",
  ],
  [
    "夜帳の短剣",
    "影使い",
    2,
    8,
    [0x4a4468, 0x2a2440, 0x141018, 0xa890ff],
    [
      ["crit", 0.1],
      ["critDmg", 0.25],
      ["spd", 0.06],
    ],
    "抜くと灯りがひとつ消える",
  ],
  [
    "虹弦の魔弓",
    "魔弓手",
    3,
    7,
    [0xe0c8ff, 0x7ac8e0, 0x3a2a5a, 0xffc8f0],
    [
      ["atk", 0.1],
      ["mag", 0.1],
      ["aspd", 0.08],
    ],
    "弦の色が毎朝変わる",
  ],
  [
    "大聖堂の鐘杖",
    "大司教",
    4,
    7,
    [0xf6ecd0, 0xe0b04a, 0x6a4a2a, 0xfff0b0],
    [
      ["heal", 0.25],
      ["mag", 0.12],
      ["cast", 0.08],
    ],
    "振ると遠くで鐘が鳴る",
  ],
  [
    "北斗の鉄甲",
    "拳聖",
    5,
    5,
    [0xa8b8c0, 0x3a7a6a, 0x1c2a2a, 0x8effc8],
    [
      ["atk", 0.12],
      ["aspd", 0.1],
      ["parry", 0.5],
    ],
    "七つの星が刻まれた拳甲",
  ],
  [
    "飛竜の角槍",
    "飛竜兵",
    6,
    5,
    [0xd8c8a0, 0x7a5a3a, 0x3a2a1c, 0xa0ffd0],
    [
      ["atk", 0.12],
      ["spd", 0.06],
      ["hp", 0.08],
    ],
    "抜け落ちた竜の角から削り出した槍",
  ],
  [
    "星霊の契約書",
    "契約者",
    7,
    7,
    [0x3a5a8a, 0xd8c060, 0x1c2a44, 0xfff0a0],
    [
      ["mag", 0.12],
      ["mpr", 0.3],
      ["cast", 0.08],
    ],
    "星の名が書きこまれた魔導書",
  ],
  [
    "機神の歯車槌",
    "機巧師",
    8,
    4,
    [0x9aa4ac, 0xd0883a, 0x3a3230, 0x7ad8ff],
    [
      ["mag", 0.12],
      ["def", 0.12],
      ["cdr", 0.06],
    ],
    "自分で回り続ける槌",
  ],
  [
    "呪歌の黒琴",
    "呪歌師",
    9,
    8,
    [0x4a2a4a, 0xb06aa0, 0x1c101c, 0xff90e0],
    [
      ["mag", 0.12],
      ["ls", 0.02],
      ["skill", 0.08],
    ],
    "弾き手を選ぶ黒檀の琴",
  ],
].map(([name, who, wt, el, c, a, text], id) => {
  let job = typeof who === "string" ? jobs.find((j) => j.name === who) : null,
    line = job ? null : lines[who];
  return { id, name, wt, el, c, a, text, job: job?.id, line: line?.id, who: job ? job.name : line.name };
});
// 選ばれた職の専用武器。ユニーク以上の職のものは、持ち主と一緒に育つ。
function signature(id, lv = 60) {
  let s = signatures[id],
    g = {
      slot: 0,
      lv: s.line !== undefined && lines[s.line].rank > 1 ? 1 : clamp(lv, 30, 80),
      rank: 4,
      name: s.name,
      wt: s.wt,
      el: s.el,
      sig: id,
      a: s.a.map((p) => p.slice()),
    };
  if (g.lv === 1) g.grow = 1;
  g.value = gearPower(g.lv, 4) * 1.12;
  g.dur = Temper.max(g);
  return g;
}
const signatureFits = (g, list = P.jobs) => {
  let s = signatures[g.sig];
  return s.job !== undefined ? list.includes(s.job) : list.some((id) => jobs[id].line === s.line);
};
// 今の職で使える専用武器。なければ undefined。
const mySignature = () =>
  signatures.find((s) => (s.job !== undefined ? P.jobs.includes(s.job) : P.jobs.some((id) => jobs[id].line === s.line)));
const gearValue = (g) =>
  (g.grow ? gearPower(P.lv, g.rank) * (g.sig !== undefined ? 1.12 : 1) : g.value) * (1 + (g.bonusPct || 0) / 100);
// 表示と計算で共用する、装備1つ分の能力。
function gearStats(g) {
  let v = gearValue(g);
  // v14.6: 能力値を上げても装備の差がはっきり分かるよう、装備の性能を大きくした。
  // そのぶん、能力値1ポイントとレベルによる上昇は少し下げている（calc を参照）。
  if (!g.slot) {
    let main = magicTypes.includes(g.wt) ? "mag" : "atk";
    return { [main]: v * 2.4, [main === "atk" ? "mag" : "atk"]: v * 0.9 };
  }
  return [
    ,
    { def: v * 0.6, mp: v * 1.4 },
    { def: v * 1.15, hp: v * 4.5 },
    { def: v * 0.8, hp: v * 2.6 },
    { def: v * 0.5, speed: 3 + g.rank * 2.2 },
    { atk: v * 0.8, mag: v * 0.8 },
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
const gearScore = (g) => (Temper.broken(g) ? 0 : gearValue(g) * (1 + (g.a?.length || 0) * 0.05));
const price = (g) => Math.ceil(g.value * 10 * (g.el ? 1.35 : 1) + 18);
// v14.6: 装備の価値。レア度・性能・追加効果・強化・専用武器などで決まる。
// 店の値段、売値、競売や取引の目安価格はすべてここから計算する。
function worth146(g) {
  if (!g || g.plain) return 1;
  // 持ち主と一緒に育つ武器は、Lv.60 相当の性能で値をつける。
  const v = g.grow ? Math.max(g.value || 0, gearPower(60, g.rank || 0) * (g.sig !== undefined ? 1.12 : 1)) : g.value || 0;
  let w = Math.ceil(v * 10 * (g.el ? 1.35 : 1) + 18) * [5, 6, 10, 16, 25][g.rank || 0];
  w *= 1 + 0.15 * (g.a?.length || 0);
  w *= 1 + ((g.bonusPct || 0) / 100) * 3;
  if (g.relic) w *= 2;
  if (g.sig !== undefined && signatures[g.sig]) {
    const s = signatures[g.sig],
      r = s.job !== undefined ? jobs[s.job]?.rank || 0 : lines[s.line]?.rank || 0;
    w *= 6 + 5 * r;
  }
  if (g.grow) w *= 2.5;
  if (g.eclipse) w *= 1.5;
  if (g.artisan144) w *= g.artisan144;
  if (typeof Temper !== "undefined" && Temper.broken(g)) w *= 0.35;
  return Math.ceil(w);
}
// 店に売るときの値段。価値の5%（レア度と性能が高いほど高く売れる）。
// 専用武器と育つ武器は店ではあまり高く買い取らない（価値の1%）。競売や交換のほうが高く売れる。
const sellPrice = (g) => (g.plain ? 1 : Math.ceil(8 + worth146(g) * (g.sig !== undefined || g.grow ? 0.01 : 0.05)));
// 装備に必要なレベル。強い装備ほど、本来のレベルに届くまで身につけられない。
const needLv = (g) => (g.grow ? 1 : Math.max(1, g.lv - [5, 3, 1, 0, 0][g.rank]));
// v15.1: 装備の職業制限。無職のあいだは何でも身につけられる。
// 武器はその職の武器種だけ（初期装備の木の武器は誰でも使える）。
// 防具は魔物・ボス・深淵・外縁のシリーズごとに「重装・軽装・法衣」が決まっている。
// 店売りのシリーズ・一点物・鍛造品・護符・初期装備は職業制限なし。
const styles151 = ["重装", "軽装", "法衣"],
  jobStyle151 = [0, 2, 1, 1, 2, 1, 0, 2, 0, 1];
function styleOf151(g) {
  if (!g || !g.slot || g.slot > 4 || g.plain || g.initial9 || g.set === undefined) return -1;
  return setStyle151(setList[g.set]);
}
// シリーズの防具の型。-1 は職業制限なし。
function setStyle151(s) {
  if (!s) return -1;
  if (s.from === "field") return [1, 0, 2, 1, 0, 1, 2, 0, 2][s.zone] ?? -1;
  if (s.from === "boss") return [0, 0, 2, 1, 0, 2, 1, 0, 2][s.zone] ?? -1;
  if (s.from === "abyss") return [0, 2, 1][s.zone - 9] ?? -1;
  if (s.from === "outer") return [1, 0, 2][s.path] ?? -1;
  return -1;
}
// その型を着られる職の系統（基本職の名前）。
const styleJobs151 = (st) => paths.filter((_, t) => jobStyle151[t] === st).map((p) => p[0]);
// 今の職で身につけられない理由。なければ ""。
function jobBar151(g, j = typeof job === "function" ? job() : null) {
  if (!j || !g || g.plain || g.initial9) return "";
  if (!g.slot) return g.sig === undefined && g.wt !== undefined && g.wt !== j.type ? paths[g.wt][0] + "系の武器" : "";
  const st = styleOf151(g);
  return st >= 0 && jobStyle151[j.type] !== st ? styles151[st] + "は着られない職" : "";
}
// 装備の説明に出す「装備できる職」。
function fitNote151(g) {
  if (!g || g.plain || g.initial9) return "誰でも";
  if (!g.slot) return g.sig !== undefined ? signatures[g.sig].who + "専用" : g.wt !== undefined ? paths[g.wt][0] + "系の職" : "誰でも";
  const st = styleOf151(g);
  return st < 0 ? "職業制限なし" : styles151[st] + "（" + styleJobs151(st).join("・") + "系）";
}
const barred = (g) =>
  Temper.broken(g)
    ? "破損・要修理"
    : g.sig !== undefined && !signatureFits(g)
      ? "「" + signatures[g.sig].who + "」専用"
      : jobBar151(g)
        ? jobBar151(g)
        : P.lv < needLv(g)
          ? "Lv." + needLv(g) + " から"
          : "";
const wearable = (g) => !barred(g);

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
  reset152: ["能力値リセットの薬","buff","体力・攻撃力・魔力・防御力・俊敏性に振ったポイントをすべて回収。職業・スキル・装備はそのまま。",320,0,"#71ffdc","reset152"],
  xp145: ["経験値ポーション","buff","15分間、獲得経験値が1.5倍。追加で飲むと効果時間が15分延長されます。ログアウト中も時間は進みます。",160,0,"#ffda7f","xp145"],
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
// v13: 稼ぎに見合うよう、道具の値段を上げた。v14.2: さらに1.25倍。
const goodPrice = (id) => id==="reset152"?1000:id==="xp145"?3000:Math.ceil((goods[id].base + goods[id].per * P.lv) * 3.125);
const buffTime = { xp145:900, power: 120, guard: 120, swift: 120, luck: 300, ward: 180 };
function duration145(ms){const s=Math.ceil(Math.max(0,ms)/1000);return Math.floor(s/60)+"分"+String(s%60).padStart(2,"0")+"秒"}
const buffNames = {
  xp145:"経験値×1.5",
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
  return kind === "abyss" ? (r < 0.05 ? 3 : r < 0.25 ? 2 : 1) : r < 0.03 ? 3 : r < 0.18 ? 2 : r < 0.68 ? 1 : 0;
}
