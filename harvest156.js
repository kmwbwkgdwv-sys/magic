"use strict";
// ore14 の従来ID 0〜19を維持。再訪時、取引時にも出所の異なる素材を混ぜない。
const Harvest156 = (() => {
  const items = {};
  const regional = [
    "氷峰の雪華",
    "星骸の磁晶",
    "天雷の羽根",
    "翡翠の若枝",
    "風鳴りの穂",
    "陽炎の硝子",
    "霞沼の灯蓮",
    "紅蓮の火種",
    "月影の繭",
  ];
  const trophies = [
    "氷狼王の蒼牙",
    "星喰いの重核",
    "黄昏王の冠片",
    "樹王の心材",
    "小鬼王の戦角",
    "砂塵魔神の宝珠",
    "大蛇の逆鱗",
    "獄炎の魔心",
    "宵魔女の髪飾り",
    "冥竜の黒翼",
    "堕星神の光輪",
    "深淵王の玉璽",
    "蝕王の欠けた瞳",
  ];
  const borders = [
    "深氷の珊瑚",
    "隕星の鉄片",
    "曙光の雲絹",
    "黄金樹の琥珀蜜",
    "紅砂の薔薇石",
    "蓮月の真珠",
    "灰燼の熔鋼",
    "夜桜の花弁",
  ];
  function register(k, name, source, boss, lv) {
    const color = boss ? "#ffd186" : k >= 42 ? "#e5b1ff" : "#79e5e4";
    items[k] = { name, source, boss, color, value: boss ? 4800 + lv * 78 : k >= 42 ? 420 + lv * 7 : 130 + lv * 5 };
  }
  regional.forEach((n, i) => register(20 + i, n, zones[i].name, false, zones[i].lv));
  trophies.forEach((n, i) => register(29 + i, n, realms[i].boss, true, realms[i].lv));
  borders.forEach((n, i) => register(42 + i, n, rims12[i].name, false, rims12[i].lv));
  const exclusive = (k) => Object.hasOwn(items, k);
  function art(k) {
    const i = k - 20;
    return (
      '<i class="itile harvest156" aria-hidden="true" style="--edge7:' +
      items[k].color +
      ";background-image:url(icons/harvest156.svg);background-size:600% 500%;background-position:" +
      20 * (i % 6) +
      "% " +
      25 * Math.floor(i / 6) +
      '%"></i>'
    );
  }
  function detail(k) {
    const x = items[k];
    return (
      (x.boss ? x.source + "の討伐時に8%で1個。" : x.source + "の野外で、通常の魔物から昼10%・夜15%。夜行種なら必ず1個。") +
      " 店頭売買不可。マルチの競売所・プレイヤー間取引に出せます。"
    );
  }
  function pinButton(k) {
    return items[k].boss ? "" : button("habitat156:" + k, "夜行種の生息地にピン");
  }
  deeds.habitat156 = (raw) => {
    const key = +raw;
    if (!exclusive(key) || items[key].boss) return;
    const r = key >= 42 ? rims12[key - 42] : null;
    const z = r?.zone ?? key - 20;
    const start = P.d < 0 ? P : gateOf(realms[P.d]);
    const choices = Moon156.sites(z).filter((q) => q.rim === r?.id);
    const local = P.d < 0 && Z.id === z && Moon156.night();
    const active = local ? new Set(enemies.filter((e) => e.moon156 && alive(e)).map((e) => e.id)) : null;
    choices.sort(
      (a, b) => (local ? Number(active.has(b.id)) - Number(active.has(a.id)) : 0) || distance(start, a) - distance(start, b),
    );
    if (!choices.length) return (toast("生息地が見つかりません"), true);
    const q = choices[0];
    P.pin = { x: q.x, y: q.y };
    save();
    hide();
    if (P.d < 0) aimQuest();
    toast(q.name + "の生息地にピンを立てました　18:00〜翌4:00");
    return true;
  };
  function guide(recipe) {
    const entries = recipe.needs.filter(([k]) => exclusive(k));
    if (!entries.length) return "";
    return (
      '<details class="guide156"><summary>限定素材の入手先　' +
      entries.length +
      "種</summary>" +
      entries
        .map(([k]) => {
          const x = items[k];
          const source = x.boss ? x.source + "　8%" : x.source;
          return (
            '<div class="source156">' + art(k) + "<div><b>" + x.name + "</b><br>" + source + "</div></div>" + pinButton(k)
          );
        })
        .join("") +
      "<p>地域限定素材は野外で昼10%・夜15%。夜行種なら必ず1個。限定素材は店頭売買不可。冒険者間の取引は可能です。</p>" +
      "</details>"
    );
  }
  function roll(e, time, rng = Math.random) {
    if (e.minion || e.raid) return null;
    if (e.boss) return e.zone >= 0 && e.zone < 13 && rng() < 0.08 ? 29 + e.zone : null;
    if (P.d >= 0 || !zones[e.zone]) return null;
    const dark = Moon156.night(time);
    if (e.moon156 ? !dark : rng() >= (dark ? 0.15 : 0.1)) return null;
    return e.rim != null ? 42 + e.rim : 20 + e.zone;
  }
  // 剣と鎧は鉱石、魔導書と竪琴は糸など、部位単位で主材と副材を決める。
  const kinds = [
    [1, 0],
    [3, 2],
    [1, 3],
    [0, 2],
    [3, 1],
    [0, 1],
    [1, 3],
    [2, 0],
    [1, 3],
    [2, 3],
    [1, 0],
    [1, 2],
    [1, 0],
    [0, 1],
    [0, 2],
    [2, 3],
  ];
  const order = [4, 3, 6, 5, 0, 7, 1, 8, 2];
  function needs(set, rank, i, prefix) {
    const [a, b] = kinds[i];
    const base = rank * 4;
    const result = [
      [base + a, [2, 3, 5, 7, 10][rank] + ([8, 10, 12].includes(i) ? 1 : 0)],
      [base + b, [1, 2, 3, 4, 6][rank]],
    ];
    if (!rank) return result;
    // 魔石工房は結晶ごとに製法を固定。従来の産地選択は完成品の特性を決める。
    const tier = +prefix.slice(1);
    const z = set
      ? set.zone === undefined
        ? [4, 3, 6, 5, 5, 0, 7, 1, 8, 2, 2][set.id]
        : (realms[set.zone].gate ?? set.zone)
      : [4, 3, 6, 0, 7, 8][tier];
    const rim = set?.rim;
    const local = rim != null ? 42 + rim : 20 + z;
    result.push([local, [0, 1, 3, 5, 8][rank]]);
    if (rank >= 2) {
      const j = order.indexOf(z);
      const second = rim != null ? z : order[j === 0 ? 1 : Math.max(0, j - 1 - (i % 2))];
      result.push([20 + second, [0, 0, 1, 2, 4][rank]]);
    }
    if (rank >= 3) {
      // 聖堂装備は同名のボス、外縁は対応する本土の主、天星は蝕王。
      const chief = set?.from === "abyss" ? set.zone : !set && tier === 5 ? 12 : z;
      result.push([29 + chief, 1]);
      if (rank === 4) {
        const other = chief >= 9 ? z : 9 + ((rim ?? z) % 3);
        result.push([29 + other, 1]);
      }
    }
    return result;
  }
  return { items, exclusive, art, detail, guide, roll, needs, pinButton };
})();
