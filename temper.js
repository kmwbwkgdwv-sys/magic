"use strict";
// 耐久は品物に付随する。旧セーブの未記録の値は新品。0 は必ず区別する。
const Temper = (() => {
  const grades11 = [
    // v13: 修理代を約2.7倍に。
    { life: 120, fee: 40, stones: 1 },
    { life: 165, fee: 120, stones: 2 },
    { life: 220, fee: 300, stones: 4 },
    { life: 285, fee: 650, stones: 7 },
    { life: 360, fee: 1300, stones: 11 },
  ];
  const plan = (g) => grades11[g.rank] || grades11[0];
  const max = (g) => plan(g).life;
  const left = (g) => (Number.isFinite(g.dur) ? Math.min(max(g), Math.max(0, Math.floor(g.dur))) : max(g));
  const broken = (g) => !!g && left(g) === 0;
  const fists = { wt: 5, el: 0, bareHands: true };
  const active = (g) => (broken(g) ? fists : g);
  const keyOf = (g) => (g.slot ? "s" + g.slot : "w" + (g.wt || 0));
  // 交換時に通常の鞄から除かれる下着・木製武器にも損耗を残す。
  function keep(g) {
    if (g.plain && left(g) < max(g)) (P.reserve11 ??= {})[keyOf(g)] = g;
  }
  function base(g) {
    let key = keyOf(g),
      old = P.reserve11?.[key];
    if (old) delete P.reserve11[key];
    return old || g;
  }
  function init(p) {
    p.reserve11 ??= {};
    for (let g of [...p.equip, ...p.items, ...Object.values(p.reserve11)]) g.dur = left(g);
    p.towns ??= ["mirte"];
    if (!p.towns.includes(p.shelter11)) p.shelter11 = p.towns.at(-1) || "mirte";
  }
  function wear(list) {
    const gone = [],
      lowList = [];
    for (let g of list) {
      if (!g || broken(g)) continue;
      g.dur = left(g) - 1;
      dirty = true;
      if (!g.dur) gone.push(g.name);
      else if (g.dur === Math.floor(max(g) * 0.2)) lowList.push(g.name);
    }
    if (gone.length) {
      refresh();
      Stride.hud();
      sendPosition(true);
      toast(
        (gone.length > 1 ? gone.length + "部位" : gone[0]) +
          "が破損　" +
          (broken(P.equip[0]) ? "素手に切替 ・ " : "") +
          "町の鍛冶屋で修理",
      );
      sound("hurt");
      if (P.hp > 0) save();
    } else if (lowList.length) toast((lowList.length > 1 ? lowList.length + "部位" : lowList[0]) + " の耐久が残り20％");
  }
  // 料金は損耗分に比例。石は等級ごとの最低数と不足分の多い方。
  // v14.2: 修理代は v14.1 の4分の3。店の値上げ（SHOP142倍）は修理代に響かせない。
  function quote(g) {
    const { life, stones } = plan(g),
      fee = g.value ? ((Math.ceil(price(g) * [5, 6, 10, 16, 25][g.rank] * (g.artisan144 || 1))) / 10) * 0.75 : plan(g).fee * 0.75, // v14.6: 修理代は価値の見直し前と同じ式
      d = life - left(g);
    return {
      gold: d ? Math.max(1, Math.ceil((fee * d) / life)) : 0,
      n: d ? Math.max(g.rank + 1, Math.ceil((stones * d) / life)) * 2 ** standard(g) : 0,
    };
  }
  // 最低ランクでの支払額はv14.5と同じ。標準等級はゴールド料金の計算にも使用。
  const standard = (g) => [0, 0, 1, 2, 3][g.rank] ?? 0;
  const GOLD_UP = [1, 0.45, 0.2, 0.1, 0.05, 0.03];
  const goldFor = (gold, d) => (gold ? Math.max(1, Math.ceil(gold * (d >= 0 ? GOLD_UP[Math.min(5, d)] : 1.5 ** -d))) : 0);
  function costAt(q, t) {
    return FieldCore.stoneCost(
      q.list.reduce((sum, x) => sum + x.n, 0),
      t,
    );
  }
  function goldAt(q, t) {
    return q.list.reduce((sum, x) => sum + goldFor(x.gold, t - standard(x.g)), 0);
  }
  function entries() {
    let out = [];
    for (let [section, src, label] of [
      ["e", P.equip, "装備中"],
      ["b", P.items, "鞄"],
      ["r", P.reserve11 || {}, "初期装備"],
    ]) {
      for (let [i, g] of Object.entries(src)) if (left(g) < max(g)) out.push({ key: section + i, g, label, ...quote(g) });
    }
    return out.sort((a, b) => +broken(b.g) - +broken(a.g));
  }
  const town = () => P.d < 0 && inTown(wx(P.x), wz(P.y));
  function bill(id) {
    const list = entries().filter((q) => (id === "worn" ? q.key[0] === "e" : q.key === id));
    return { list, gold: list.reduce((a, q) => a + q.gold, 0), n: list.reduce((a, q) => a + q.n, 0) };
  }
  // 確認画面の金額を信用せず、実行時に同じ現物・費用・所持数を再確認する。
  function pay(q, t) {
    if (
      !town() ||
      !q.list.length ||
      !Number.isInteger(t) ||
      !FieldCore.tiers[t] ||
      !(P.gold >= goldAt(q, t) && P.stones[t] >= costAt(q, t))
    )
      return false;
    if (
      new Set(q.list.map((x) => x.key)).size !== q.list.length ||
      q.list.reduce((a, x) => a + x.gold, 0) !== q.gold ||
      q.list.reduce((a, x) => a + x.n, 0) !== q.n
    )
      return false;
    const actual = entries();
    if (!q.list.every((v) => actual.some((x) => x.key === v.key && x.g === v.g && x.gold === v.gold && x.n === v.n))) return false;
    P.gold -= goldAt(q, t);
    P.stones[t] -= costAt(q, t);
    for (let { g } of q.list) g.dur = max(g);
    refresh();
    Stride.hud();
    sendPosition(true);
    save();
    return true;
  }
  const loss = (gold) => Math.floor(Math.max(0, gold) / 5);
  // 宿の人のすぐ前で、建物に重ならない位置を探す。
  function doorstep(t) {
    const n = folk.find((n) => n.town === t && n.shop === "inn");
    if (n)
      for (let j = 0; j < 16; j++) {
        const a = n.face + (j * Math.PI) / 8,
          x = wx(n.x) + Math.sin(a) * 1.65,
          z = wz(n.y) + Math.cos(a) * 1.65;
        if (inTown(x, z) === t && !pushOut(x, z, 0.42))
          return { ...unitsOf({ x, z }), angle: Math.atan2(-Math.cos(a), -Math.sin(a)), inn: true };
      }
    return { ...unitsOf(townAt(t, 0, t.big ? -33 : 0)), angle: 0, inn: false };
  }
  function rescue(immediate = false) {
    if (!P || P.hp > 0) return;
    if (!immediate && Requiem146.active) return;
    let t = townOf(P.shelter11) || townOf("mirte"),
      spot = doorstep(t),
      cost = loss(P.gold);
    if (!immediate) return Requiem146.begin(t.name + (spot.inn ? "の宿屋" : "の拠点"), cost);
    P.gold -= cost;
    P.hp = A.hp;
    P.mp = A.mp;
    P.food = Math.max(45, P.food);
    Object.assign(hero, {
      st: A.st,
      hit: 0,
      comboTime: 0,
      swing: 0,
      lock: 0,
      inv: 0,
      bind: 0,
      rest: 0,
      ward: 0,
      fight: 0,
      rush: null,
      pull: null,
      shield: 0,
      shieldTime: 0,
      haste: 0,
      chant: null,
      tick: 0,
      ail: 0,
      status: "",
      town: t,
    });
    hero.lastHit = -9999;
    shake = 0;
    // 位置と残金を一緒に保存する。再読込しても同じ敗北を再精算しない。
    moveTo(t.zone, spot.x - zones[t.zone].x, spot.y - zones[t.zone].y);
    hero.angle = cameraYaw = spot.angle;
    hero.safe = 6;
    Stride.init();
    sendPosition(true);
    $("toast").hidden = true;
    announce(
      t.name + (spot.inn ? "の宿屋" : "の拠点") + "に帰還",
      "所持金 −" + cost + " G　残り " + P.gold + " G　魔石・装備・経験値は保持",
      "#ffdb9e",
    );
    updateHUD();
  }
  return {
    standard,
    costAt,
    goldAt,
    plan,
    max,
    left,
    broken,
    active,
    keep,
    base,
    init,
    wear,
    quote,
    entries,
    town,
    bill,
    pay,
    loss,
    rescue,
    doorstep,
  };
})();
