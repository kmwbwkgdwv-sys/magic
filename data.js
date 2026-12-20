"use strict";
const $ = (id) => document.getElementById(id),
  clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  TAU = Math.PI * 2;
function seed(s) {
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const stats = ["体力", "攻撃力", "魔力", "防御力", "俊敏性"],
  levels = [10, 30, 60, 100],
  lineLevels = [1, 50, 100];
// 役職のレア度。growth はレベルごとの成長倍率、skill は技の威力倍率。
const ranks = [
  { name: "ノーマル", color: "#dfe7f0", growth: 1, skill: 1 },
  // v14.6: レジェンダリーの伸びが強すぎたので弱め、下の役職もそれに合わせて少し弱めた。
  { name: "レア", color: "#7fc4ff", growth: 1.2, skill: 1.2 },
  { name: "ユニーク", color: "#d9a0ff", growth: 1.55, skill: 1.36 },
  { name: "レジェンダリー", color: "#ffc94d", growth: 2.8, skill: 1.65 },
];
const elements = [
    "無",
    "火",
    "水",
    "氷",
    "雷",
    "風",
    "土",
    "光",
    "闇",
  ],
  elementColors = [
    "#eef2f6",
    "#ff7d4f",
    "#5cb8ff",
    "#a9f1ff",
    "#ffe34f",
    "#8effb3",
    "#dca862",
    "#fff2ae",
    "#bd92ff",
  ];
// Each row contains a base profession, two specializations, five masteries and twelve divergent hero names.
const paths = [
  [
    "剣士",
    "騎士 剣闘士",
    "聖騎士 竜騎士 近衛兵 双剣士 剣聖",
    "暁の神騎士 天秤の守護者 蒼穹の竜王 星槍の騎士 白銀の城主 王冠の盾 修羅双星 風切の双牙 夜叉王 天剣の主 月下剣神 無限の剣帝",
  ],
  [
    "魔法使い",
    "元素術師 星術師",
    "炎術師 氷術師 雷術師 星詠み 時空術師",
    "煉獄の魔帝 不死鳥の主 雪華の女王 氷獄の賢者 神雷の化身 嵐の精霊王 流星の預言者 天球の覇者 星海の導師 時の支配者 次元の旅人 永劫の観測者",
  ],
  [
    "シーフ",
    "暗殺者 盗賊",
    "影使い 毒刃使い 処刑人 怪盗 風走り",
    "影の君主 冥夜の幻影 蠱毒の刃 緋毒の皇帝 断罪の死神 黒月の裁定者 白夜の怪盗 宝冠の略奪者 幻の道化 疾風の神 狂風の旅人 天翔の隼",
  ],
  [
    "アーチャー",
    "狙撃手 狩人",
    "長弓手 魔弓手 砲撃手 獣使い 遊撃手",
    "神弓の射手 天空の鷲 虹の魔弓王 月蝕の射手 星砕の砲王 轟炎の狙撃手 森の獣王 白狼の盟友 聖獣の調教師 荒野の流星 鷹の眼 翠風の射手",
  ],
  [
    "僧侶",
    "司祭 巡礼者",
    "大司教 祈祷師 聖歌隊長 退魔師 修験者",
    "天輪の教皇 黎明の聖人 奇跡の巫 生命の大樹 天上の歌姫 福音の使徒 晦冥の祓魔師 鎮魂の法王 破邪の灯 金剛の行者 悟りの化身 蓮華の聖者",
  ],
  [
    "格闘家",
    "拳闘士 武僧",
    "拳聖 闘鬼 気功師 仙人 拳法師",
    "北辰の拳王 極意の継承者 羅刹の鬼神 武神の化身 天脈の達人 気炎の覇王 蓬莱の神仙 雲上の隠者 霞の師範 天地の拳龍 虎王の後継者 無心の武帝",
  ],
  [
    "槍使い",
    "重槍兵 騎兵",
    "城塞兵 闘槍士 盾槍兵 飛竜兵 聖槍士",
    "難攻の巨神 不落の砦 紅蓮の戦将 豪槍の覇者 玄武の御盾 反撃の城壁 雷雲の竜将 蒼天の翼王 飛翔の皇帝 神槍の使徒 世界樹の槍 光輪の戦乙女",
  ],
  [
    "召喚士",
    "精霊使い 霊媒師",
    "妖精使い 精獣使い 契約者 死霊術師 陰陽師",
    "花園の妖精王 月森の統治者 大地の盟主 幻獣の王 星辰の契約者 千界の門番 黄泉の王 魂の収集者 常闇の帝 陰陽の神主 九尾の主 百鬼の総帥",
  ],
  [
    "錬金術師",
    "薬師 魔工師",
    "毒薬師 医術師 鉱石術師 人形師 機巧師",
    "疫病の支配者 猛毒の賢人 万能の治癒師 神薬の調合師 黄金の錬成王 宝石の奇術師 糸の支配者 鋼鉄の創造主 からくりの王 機神の使者 未来の設計者 星炉の鍛冶神",
  ],
  [
    "吟遊詩人",
    "楽師 舞踏家",
    "奏者 伝承者 呪歌師 剣舞士 月舞士",
    "天空の指揮者 千弦の神話 詩の紡ぎ手 叙事詩の英雄 禁歌の魔人 忘却の歌声 剣華の舞姫 紅舞の達人 旋風の舞王 朧月の化身 夜空の踊り子 月光の幻舞",
  ],
];
const weaponNames = [
  "剣",
  "杖",
  "短剣",
  "弓",
  "聖杖",
  "拳甲",
  "槍",
  "魔導書",
  "錬金槌",
  "竪琴",
];
const magicTypes = [1, 4, 7, 8, 9],
  farTypes = [1, 3, 4, 7, 8, 9];
const jobs = [],
  children = { "-1": [] };
// 名前から属性を決める。どれにも当てはまらないときは親、系統の順に引き継ぐ。
const elementWords = [
  [1, /炎|煉獄|不死鳥|紅蓮|爆|砲|太陽|緋|料理|美食|錬金|炉/],
  [3, /氷|雪|凍/],
  [4, /雷|稲妻/],
  [2, /水|海|釣|飛竜|龍騎|龍槍|蒼龍|精霊|妖精|薬/],
  [5, /風|嵐|翠|鷹|鷲|旋|天翔|空|詩|歌/],
  [6, /岩|大地|地|鉱|鋼|城|砦|金剛|玄武|獣|虎|機|商/],
  [8, /影|冥|闇|黒|宵|死|毒|呪|魔界|魔王|黄泉|虚無|幻|忍|血|堕|終末|禁|暗/],
  [7, /聖|光|暁|教皇|星詠|天球|輝|巫|司祭|勇者|創世|司教|福音/],
];
const typeElement = [0, 1, 8, 5, 7, 6, 4, 2, 6, 5];
function elementOf(name, fallback) {
  for (let [el, re] of elementWords) if (re.test(name)) return el;
  return fallback;
}
const focusTable = [
  [1, 3],
  [2, 0],
  [4, 1],
  [1, 4],
  [0, 2],
  [1, 0],
  [3, 1],
  [2, 4],
  [2, 3],
  [4, 2],
];
paths.forEach(([root, ...lines], type) => {
  let row = [];
  [[root], ...lines.map((s) => s.split(" "))].forEach((names, tier) => {
    let prev = row;
    row = names.map((name, i) => {
      let parent = [
        -1,
        prev[0],
        prev[i < 3 ? 0 : 1],
        prev[[0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4][i]],
      ][tier];
      let id = jobs.length,
        focus = focusTable[type][(i + tier) % 2];
      // 派生で届くのはレアまで。3次職の5番目と、そこから続く英雄職がレアになる。
      let rank = tier === 2 ? +(i === 4) : tier === 3 ? jobs[parent].rank : 0;
      jobs.push({
        id,
        name,
        type,
        parent,
        tier,
        focus,
        rank,
        el: elementOf(
          name,
          tier > 1 ? 1 + ((type * 3 + tier * 2 + i * 3) % 8) : typeElement[type],
        ),
        bonus: (1 + tier * 3) * (rank ? 1.5 : 1),
        power: tier,
        hero: tier === 3,
      });
      children[id] = [];
      children[parent].push(id);
      return id;
    });
  });
});
// 転職の書でしか就けない隠し役職。1冊が1つの系譜で、3段階目が英雄職。
// [レア度, 系統, 段階ごとの名前, 固有特性の説明, 特性]
const lineTable = [
  [0, 8, "旅商人 豪商 黄金の商王", "入手する金貨 +60%", { gold: 0.6 }],
  [
    0,
    5,
    "料理人 宮廷料理長 美食の覇王",
    "空腹になりにくく、食事の効果が1.5倍",
    { food: 0.5 },
  ],
  [0, 6, "鉱夫 宝石掘り 地底の王", "装備のドロップ率 +40%", { drop: 0.4 }],
  [
    0,
    3,
    "釣り人 海釣りの名人 大海の釣聖",
    "魔力薬の回復量 +50%",
    { mpr: 0.5 },
  ],
  [
    1,
    0,
    "魔剣士 魔剣卿 蒼炎の魔剣王",
    "与ダメージの3%を吸収",
    { ls: 0.03 },
  ],
  [
    1,
    1,
    "重力術師 黒星術師 万象の引力者",
    "技の範囲 +20%",
    { area: 0.2 },
  ],
  [1, 2, "忍者 上忍 幻影の忍神", "10%の確率で攻撃を無効化", { null: 0.1 }],
  [1, 3, "銃士 魔銃士 終焉の銃皇", "会心率 +12%", { crit: 0.12 }],
  [
    1,
    4,
    "巫女 神楽巫女 八百万の神子",
    "回復量と障壁 +30%",
    { heal: 0.3 },
  ],
  [1, 5, "獣人 獣戦士 獣皇", "攻撃速度 +15%", { aspd: 0.15 }],
  [1, 6, "龍騎兵 龍槍士 蒼龍の穿天者", "最大HP +15%", { hp: 0.15 }],
  [
    1,
    7,
    "星獣使い 星獣師 十二星獣の主",
    "弱点を突いたときの威力 +15%",
    { weak: 0.15 },
  ],
  [1, 8, "爆弾魔 爆炎技師 爆滅の芸術家", "攻撃が炎上を残す", { burn: 0.12 }],
  [
    1,
    9,
    "幻惑師 夢幻師 夢幻郷の主",
    "受けるダメージ −10%",
    { dr: 0.1 },
  ],
  [
    2,
    0,
    "血盟剣士 真紅の血騎士 鮮血の覇王",
    "与ダメージの7%を吸収し、HP50%以下で威力 +25%",
    { ls: 0.07, rage: 0.25 },
  ],
  [
    2,
    1,
    "禁書使い 禁呪の司書 禁忌を綴る者",
    "消費魔力 −35%、魔力薬の回復量 +40%",
    { mpCost: 0.35, mpr: 0.4 },
  ],
  [
    2,
    2,
    "時盗人 刻の怪人 時間を盗む者",
    "技の再使用時間 −25%、移動速度 +10%",
    { cdr: 0.25, spd: 0.1 },
  ],
  [
    2,
    3,
    "星弓士 彗星の狩人 銀河を射る者",
    "会心率 +20%、会心の威力 +40%",
    { crit: 0.2, critDmg: 0.4 },
  ],
  [
    2,
    4,
    "堕天使 黒翼の審判者 堕天の熾天使",
    "HPが減るほど強くなる（最大 +60%）",
    { wrath: 0.6 },
  ],
  [
    2,
    5,
    "雷神拳士 迅雷の闘神 万雷の拳帝",
    "攻撃速度 +35%、10回に1回の攻撃が3倍",
    { aspd: 0.35, tenth: 3 },
  ],
  [
    2,
    6,
    "氷龍騎士 絶氷の龍将 氷獄龍の化身",
    "12%の確率で敵を凍結、受けるダメージ −12%",
    { freeze: 0.12, dr: 0.12 },
  ],
  [
    2,
    7,
    "魔界の門徒 魔界公 七十二柱の盟主",
    "攻撃が呪炎を残し、討伐で魔力が回復",
    { burn: 0.25, killMp: 0.08 },
  ],
  [
    2,
    8,
    "賢者の石の継承者 黄金の賢者 真理の錬成者",
    "金貨とドロップ率 +60%、回復量 +30%",
    { gold: 0.6, drop: 0.6, heal: 0.3 },
  ],
  [
    2,
    9,
    "終末の歌い手 終焉の歌姫 世界を鎮める歌",
    "受けるダメージ −20%、HPの自然回復と魔力薬の効果 2倍",
    { dr: 0.2, mpr: 1, hpr: 1 },
  ],
  [
    3,
    0,
    "勇者 真の勇者 世界を救いし者",
    "すべての敵に弱点扱いで攻撃。3分に1度、倒れても復活",
    { allWeak: 1, revive: 180 },
  ],
  [
    3,
    1,
    "魔王 大魔王 終焉の魔神",
    "技の威力 +40%、討伐で魔力が全回復",
    { skill: 0.4, killMp: 1 },
  ],
  [
    3,
    2,
    "虚無の旅人 虚無の支配者 無の化身",
    "25%の確率で攻撃を無効化、会心率 +25%",
    { null: 0.25, crit: 0.25 },
  ],
  [
    3,
    3,
    "太陽の御子 太陽の射手 天照の化身",
    "攻撃が強い炎上を残し、HPが常に回復",
    { burn: 0.6, hpr: 3 },
  ],
  [
    3,
    5,
    "破壊神の器 破壊の化身 破壊神",
    "5回に1回の攻撃が4倍",
    { tenth: 4, every: 5 },
  ],
  [
    3,
    6,
    "竜神の末裔 竜人王 竜神",
    "最大HP +40%、受けるダメージ −25%",
    { hp: 0.4, dr: 0.25 },
  ],
  [
    3,
    7,
    "創世の巫 創世の神子 創世神",
    "15秒ごとに最大HP25%の障壁、回復量 +50%",
    { shield: 0.25, heal: 0.5 },
  ],
  [
    3,
    9,
    "時空の調律者 永劫の調律者 時空神",
    "技の再使用時間 −40%、消費魔力 −30%",
    { cdr: 0.4, mpCost: 0.3 },
  ],
];
const lines = lineTable.map(([rank, type, names, trait, perk], id) => {
  let el = [1, 8, 5, 4, 7, 6, 2, 7, 1, 8][type],
    steps = names.split(" ").map((name, tier) => {
      let j = {
        id: jobs.length,
        name,
        type,
        tier,
        rank,
        line: id,
        parent: tier ? jobs.length - 1 : -2,
        focus: focusTable[type][tier % 2],
        el: elementOf(name, el),
        bonus: [4, 9, 16][tier] * (1 + rank * 0.5), // v14.6: 0.6 → 0.5
        power: tier + 1,
        hero: tier === 2,
      };
      children[j.id] = [];
      if (tier) {
        children[j.parent].push(j.id);
        j.el = jobs[j.parent].el;
      }
      jobs.push(j);
      return j.id;
    });
  return { id, rank, type, steps, trait, perk, name: jobs[steps[0]].name };
});
const bookName = (l) => "転職の書『" + l.name + "』";

const kindNames = [
  "連撃",
  "吸収",
  "拘束",
  "広域",
  "加速",
  "治癒",
  "障壁",
  "強打",
  "継続",
  "弱体",
  "突進",
  "降撃",
];
const kindGlyph = ["連", "吸", "縛", "旋", "疾", "癒", "護", "剛", "蝕", "破", "突", "降"];
const kindWord = ["連", "吸命", "縛", "旋", "疾", "癒", "護", "剛", "蝕", "破", "突", "降"];
const typeWord = ["斬", "陣", "刃", "矢", "唱", "拳", "槍", "霊", "錬", "奏"];
const elementWord = [
  "無双 破天 真空 覇道 極意 剛毅",
  "紅蓮 焔 業火 緋炎 灼熱 炎帝",
  "蒼海 水月 瀑流 清流 龍水 碧波",
  "氷華 霜天 凍牙 白雪 絶氷 銀氷",
  "紫電 雷光 迅雷 轟雷 天雷 蒼雷",
  "疾風 翠嵐 神風 旋空 烈風 天翔",
  "剛岩 大地 砕星 金剛 玄武 地脈",
  "聖光 暁光 天輝 白夜 閃光 星辰",
  "影月 冥府 宵闇 黒耀 幽玄 虚空",
].map((s) => s.split(" "));
const ultWord = [
  "天断",
  "崩滅陣",
  "千影刃",
  "流星雨",
  "天界門",
  "百裂拳",
  "龍穿槍",
  "神獣召",
  "大錬成",
  "終楽章",
];
// 系統ごとの技の並び。役職ごとに位置をずらし、同じ役職の中では効果が重ならない。
const kindPool = [
  [7, 0, 3, 6, 10, 9, 2],
  [11, 8, 3, 2, 7, 9, 1],
  [0, 8, 10, 9, 4, 1, 2],
  [7, 0, 11, 2, 8, 9, 4],
  [11, 5, 6, 3, 9, 2, 1],
  [0, 7, 10, 4, 3, 2, 1],
  [10, 7, 3, 6, 0, 9, 2],
  [11, 1, 3, 8, 2, 6, 9],
  [8, 11, 9, 5, 2, 3, 6],
  [3, 5, 4, 9, 2, 6, 11],
];
const passives = {
  hp: ["体力増強", "最大HP", 0.06],
  atk: ["剛力", "攻撃力", 0.05],
  mag: ["魔導", "魔力", 0.05],
  def: ["鉄壁", "防御力", 0.07],
  crit: ["急所読み", "会心率", 0.035],
  cdr: ["早業", "技の再使用時間", -0.04],
  mpr: ["瞑想", "魔力薬の回復量", 0.18],
  mp: ["魔力の器", "最大魔力", 0.1],
  spd: ["軽身", "移動速度", 0.035],
  aspd: ["連撃の型", "攻撃速度", 0.04],
  ls: ["吸命の理", "与ダメージの吸収", 0.01],
  el: ["属性の極意", "自分の役職の属性の威力", 0.07],
  food: ["節制", "空腹の進み", -0.12],
};
const passivePool = [
  ["atk", "hp", "crit", "def", "el", "ls"],
  ["mag", "mpr", "el", "mp", "cdr", "crit"],
  ["crit", "spd", "aspd", "atk", "ls", "el"],
  ["atk", "crit", "el", "aspd", "spd", "mp"],
  ["mag", "mpr", "hp", "def", "cdr", "mp"],
  ["atk", "aspd", "hp", "crit", "ls", "spd"],
  ["def", "hp", "atk", "el", "crit", "ls"],
  ["mag", "mp", "el", "hp", "mpr", "cdr"],
  ["mag", "food", "el", "mp", "cdr", "def"],
  ["mag", "spd", "mpr", "cdr", "hp", "el"],
];
const skills = [];
const kindFactor = [1, 0.85, 0.75, 0.9, 0.85, 1, 0.8, 1.45, 0.75, 0.8, 1.1, 1.05];
function addSkill(s) {
  s.id = skills.length;
  if (s.type !== "passive") {
    let far = farTypes.includes(s.wt),
      k = s.kind;
    s.range =
      k === 5
        ? 0
        : k === 3
          ? 125 + s.tier * 14
          : k === 11
            ? 260
            : k === 10
              ? 210
              : far
                ? 250
                : 100;
    s.radius = k === 11 ? 70 + s.tier * 10 : 0;
    if (s.type === "ult") {
      s.range = far ? 300 : 190;
      s.radius = 150 + s.tier * 16;
    }
    if (k === 5) s.heal = 0.16 + s.tier * 0.035;
  }
  skills.push(s);
  return s.id;
}
// 木の形: 根 → 左の技 / 右の心得 → 左の技・右の心得・中央の技（左右どちらかで解放） → 奥義
const treeShape = [
  { col: 1, row: 0, cost: 0, cd: 4, mp: 1, power: 1 },
  { col: 0, row: 1, cost: 1, cd: 6, mp: 1.2, power: 1.1, req: [0] },
  { col: 2, row: 1, cost: 0, passive: 0, req: [0] },
  { col: 0, row: 2, cost: 1, cd: 9, mp: 1.45, power: 1.25, req: [1] },
  { col: 2, row: 2, cost: 1, passive: 1, req: [2] },
  { col: 1, row: 2, cost: 2, cd: 12, mp: 1.8, power: 1.6, req: [1, 2], any: true },
  { col: 1, row: 3, cost: 3, cd: 38, mp: 3.2, power: 3.6, req: [5], ult: true },
];
const tierPower = [1.75, 2.35, 3, 3.8];
const common = [
  {
    name: "旋風斬",
    kind: 3,
    el: 5,
    power: 1.5,
    cd: 5,
    mp: 9,
    cost: 1,
    col: 1,
    row: 0,
    req: [],
  },
  {
    name: "光の祈り",
    kind: 5,
    el: 7,
    power: 0,
    cd: 14,
    mp: 18,
    cost: 1,
    col: 0,
    row: 1,
    req: [0],
  },
  { name: "体力増強", type: "passive", key: "hp", cost: 1, col: 2, row: 1, req: [0] },
  {
    name: "火炎斬り",
    kind: 8,
    el: 1,
    power: 1.5,
    cd: 6,
    mp: 11,
    cost: 1,
    col: 0,
    row: 2,
    req: [1],
  },
  { name: "瞑想", type: "passive", key: "mpr", cost: 1, col: 2, row: 2, req: [2] },
  {
    name: "氷結波",
    kind: 2,
    el: 3,
    power: 1.3,
    cd: 10,
    mp: 14,
    cost: 2,
    col: 1,
    row: 2,
    req: [1, 2],
    any: true,
  },
  {
    name: "奥義・渾身撃",
    type: "ult",
    kind: 7,
    el: 0,
    power: 5,
    cd: 40,
    mp: 26,
    cost: 3,
    col: 1,
    row: 3,
    req: [5],
  },
];
const commonIds = common.map((s) =>
  addSkill({ type: "skill", job: -1, tier: 0, wt: 0, need: 1, ...s }),
);
jobs.forEach((j) => {
  let n = j.line === undefined ? children[j.parent].indexOf(j.id) : j.line,
    pool = kindPool[j.type],
    base = skills.length,
    // 弱点を突けるように、枝ごとに別の属性も持たせる。
    els = [j.el, 1 + ((j.id * 5 + n + 2) % 8), 1 + ((j.id * 3 + n + 5) % 8)];
  if (els[1] === j.el) els[1] = 1 + (els[1] % 8);
  while (els[2] === j.el || els[2] === els[1]) els[2] = 1 + (els[2] % 8);
  let scale = tierPower[j.power] * ranks[j.rank].skill,
    magic = magicTypes.includes(j.type);
  j.skills = treeShape.map((t, i) => {
    let req = (t.req || []).map((k) => base + k),
      cost = 1 + j.power + t.cost;
    let common = {
      job: j.id,
      tier: j.power,
      rank: j.rank,
      wt: j.type,
      cost,
      col: t.col,
      row: t.row,
      req,
      any: t.any,
      need: 1,
    };
    if (t.passive !== undefined) {
      let key = passivePool[j.type][(j.tier * 2 + n + t.passive * 3) % 6];
      return addSkill({
        ...common,
        type: "passive",
        key,
        name: passives[key][0] + ["", "・改", "・極", "・神"][j.power],
      });
    }
    let el = els[{ 0: 0, 1: 1, 3: 2, 5: 0, 6: 0 }[i]],
      word = elementWord[el][(j.id + i) % 6],
      kind = t.ult
        ? magic || j.type === 3
          ? 11
          : 7
        : pool[(j.tier + n + { 0: 0, 1: 2, 3: 4, 5: 5 }[i]) % 7];
    return addSkill({
      ...common,
      type: t.ult ? "ult" : "skill",
      kind,
      el,
      magic,
      name: t.ult
        ? "奥義・" + word + ultWord[j.type]
        : word + kindWord[kind] + typeWord[j.type],
      mp: Math.round((8 + j.power * 6) * t.mp),
      cd: t.cd,
      // 魔法系統の奥義と、3次職以降の大技には詠唱が要る。その分だけ威力が高い。
      chant: !magic
        ? 0
        : t.ult
          ? [1.2, 1.6, 2, 2.4][j.power]
          : i === 5 && j.power > 1
            ? j.power * 0.4
            : 0,
      power:
        scale *
        t.power *
        (t.ult ? 1 : kindFactor[kind]) *
        (magic && t.ult ? 1.35 : magic && i === 5 && j.power > 1 ? 1.25 : 1),
      need: t.ult
        ? j.line === undefined
          ? levels[j.tier] + (j.hero ? 0 : 5)
          : lineLevels[j.tier] + (j.hero ? 0 : 5)
        : 1,
    });
  });
});
const home = { x: 2700, y: 2250 };
// 敵は [部族, 群れ, 単体, 巨獣, ボス] の順。弱点と耐性は属性の番号。
const zones = [
  [
    "白銀の氷峰",
    48,
    "#99cbd9",
    "#70a2c3",
    "#f3f9ff",
    "凍傷",
    "氷騎士 氷狼 霜の精 氷塊ゴーレム",
    "氷晶",
    "氷獄のフェンリル",
    [4, 1, 1, 6, 1],
    [3, 3, 3, 3, 3],
    0x7fb4d8,
  ],
  [
    "星骸の荒野",
    74,
    "#957497",
    "#624668",
    "#cca3a7",
    "呪い",
    "虚無の騎士 夜狼 亡霊 星骸の巨兵",
    "星の欠片",
    "星喰いの巨人",
    [7, 1, 7, 4, 5],
    [8, 8, 8, 6, 6],
    0x7a5a94,
  ],
  [
    "天空の果て",
    92,
    "#739cbd",
    "#4f6f9b",
    "#cbd9d8",
    "感電",
    "天の番人 雷狼 雲の精 天空の守護像",
    "天空石",
    "黄昏王アストラ",
    [8, 6, 3, 2, 8],
    [7, 4, 5, 4, 7],
    0xd8c27a,
  ],
  [
    "翡翠の森",
    10,
    "#459465",
    "#226951",
    "#8aae59",
    "",
    "森の番人 森狼 妖精 古木の番兵",
    "香木",
    "深緑の樹王",
    [1, 3, 8, 1, 1],
    [6, 5, 5, 2, 2],
    0x4f8a52,
  ],
  [
    "風渡りの草原",
    1,
    "#86b85c",
    "#609c51",
    "#cdcd70",
    "",
    "ゴブリン 草原狼 大スライム 岩ゴーレム",
    "獣の皮",
    "ゴブリンロード",
    [1, 4, 3, 2, 4],
    [6, 5, 2, 6, 6],
    0x7e974f,
  ],
  [
    "陽炎の砂海",
    30,
    "#dfa965",
    "#b87a4d",
    "#ffda82",
    "",
    "砂賊 砂狼 砂漠の精 砂岩の巨像",
    "琥珀",
    "砂塵の魔神",
    [2, 3, 2, 5, 2],
    [6, 6, 1, 6, 1],
    0xc9954f,
  ],
  [
    "霞の湿地",
    20,
    "#4b968d",
    "#316e72",
    "#99b785",
    "毒",
    "沼の兵士 毒狼 水魔 泥のゴーレム",
    "毒袋",
    "沼の大蛇",
    [4, 1, 4, 3, 4],
    [2, 8, 2, 6, 2],
    0x4d8a78,
  ],
  [
    "紅蓮火山",
    60,
    "#854958",
    "#562f42",
    "#c97858",
    "火傷",
    "炎の戦士 火狼 炎霊 溶岩ゴーレム",
    "溶岩石",
    "獄炎の魔王",
    [2, 3, 2, 3, 2],
    [1, 1, 1, 1, 1],
    0xb0482e,
  ],
  [
    "月影の谷",
    84,
    "#665899",
    "#433e77",
    "#ae8fcb",
    "呪い",
    "月の使者 影狼 幻魔 月光石の番人",
    "月の涙",
    "宵の魔女",
    [7, 7, 4, 6, 7],
    [8, 8, 8, 8, 8],
    0x6a5cae,
  ],
].map(
  (
    [
      name,
      lv,
      ground,
      dark,
      light,
      ail,
      enemies,
      mat,
      boss,
      weak,
      resist,
      tint,
    ],
    id,
  ) => ({
    id,
    name,
    lv,
    ground,
    dark,
    light,
    ail,
    enemies: enemies.split(" "),
    mat,
    boss,
    weak,
    resist,
    tint,
  }),
);
// 超高難度の迷宮。踏破の報酬が転職の書になる。
const abysses = [
  ["深淵の獣宮", 50, "冥竜ニーズヘッグ", 7, 8, 5, "呪い", 7],
  ["深淵の星廟", 80, "堕星神ルキフェル", 5, 7, 2, "感電", 1],
  ["深淵の玉座", 100, "深淵王アビス", 7, 8, 8, "呪い", 0],
].map(([name, lv, boss, weak, resist, zone, ail, deco], i) => ({
  ...zones[zone],
  id: 9 + i,
  gate: zone,
  name,
  lv,
  boss,
  ail,
  deco,
  abyss: true,
  weak: [...zones[zone].weak.slice(0, 4), weak],
  resist: [...zones[zone].resist.slice(0, 4), resist],
}));
const realms = [...zones, ...abysses];
const dungeons = [
  "永久凍土の霊廟",
  "星骸の地下牢",
  "天空の祭殿",
  "古樹の迷宮",
  "風の地下聖堂",
  "砂王の墳墓",
  "水底の廃寺",
  "溶岩の神殿",
  "月蝕の回廊",
  ...abysses.map((a) => a.name),
];
const dungeon = { x: 4575, y: 750 },
  abyssGate = { x: 825, y: 3750 };
// 地下聖堂の部屋。ボスの間は北の大広間で、近づくまで戦いは始まらない。
const crypt = {
  rooms: [
    [100, 90, 800, 790],
    [290, 780, 610, 1010],
    [190, 1000, 710, 1440],
    [290, 1430, 610, 1690],
  ],
  exit: { x: 450, y: 1650 },
  entry: { x: 450, y: 1600 },
  chest: { x: 450, y: 140 },
  boss: { x: 450, y: 360 },
  hall: 800,
};
function inCrypt(x, y) {
  return crypt.rooms.some(
    ([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d,
  );
}
const roleTable = {
  grunt: { suffix: "", hp: 1, atk: 1, range: 64, speed: 112, size: 1 },
  archer: { suffix: "の射手", hp: 0.7, atk: 0.85, range: 280, speed: 104, size: 0.94 },
  mage: { suffix: "の呪術師", hp: 0.75, atk: 1, range: 240, speed: 92, size: 0.97 },
  chief: { suffix: "の族長", hp: 3.1, atk: 1.35, range: 88, speed: 106, size: 1.34 },
  wolf: { suffix: "", hp: 0.62, atk: 0.8, range: 62, speed: 152, size: 0.94 },
  alpha: { suffix: "の長", hp: 1.9, atk: 1.15, range: 74, speed: 160, size: 1.3 },
  solo: { suffix: "", hp: 1.5, atk: 1.12, range: 210, speed: 74, size: 1.1 },
  giant: { suffix: "", hp: 5.2, atk: 1.6, range: 120, speed: 66, size: 1 },
};
