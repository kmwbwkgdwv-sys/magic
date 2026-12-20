"use strict";
// ブラウザと Node.js で共用。座標の単位は任意。乱数は生成順や描画回数に依存しない。
const FieldCore = (() => {
  const limit = (v, l, h) => Math.min(h, Math.max(l, v));
  function rng(seed) {
    let x = seed | 0;
    return () => {
      x = (x + 0x6d2b79f5) | 0;
      let t = Math.imul(x ^ (x >>> 15), x | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // regions: {x,y,lv,sites?:[{x,y}]}[] 。sites があれば実際に敵がいる点を核にする。
  function field(regions, start, scale, seed = 9173) {
    const rand = rng(seed),
      spots = [],
      dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / scale;
    for (let [i, z] of regions.entries()) {
      for (let sign of [1, -1, 1, -1]) {
        let best,
          score = -1;
        for (let k = 0; k < 40; k++) {
          let a = rand() * Math.PI * 2,
            r = (0.55 + rand() * 1.3) * scale;
          let p = z.sites?.length
            ? z.sites[Math.floor(rand() * z.sites.length)]
            : { x: z.x + r * Math.cos(a), y: z.y + r * Math.sin(a) };
          let gap = Math.min(1.05, ...spots.map((q) => dist(q, p)));
          let quality = gap + rand() * 0.25;
          if (dist(p, start) > (sign > 0 ? 0.9 : 0.45) && quality > score) {
            best = p;
            score = quality;
          }
        }
        if (best)
          spots.push({
            x: best.x,
            y: best.y,
            region: i,
            radius: scale * (0.35 + 0.26 * rand()),
            power: sign * (10 + rand() * 7),
          });
      }
    }
    function base(p) {
      // 隣接する地方を中心距離の比で混合する。中心から離れるにつれて緩やかに上昇。
      const d = dist(start, p);
      let sum = 0,
        weight = 0,
        nearest = Infinity;
      for (let z of regions) {
        let r = dist(z, p),
          w = 1 / Math.pow(0.15 + r * r, 3.3);
        sum += z.lv * w;
        weight += w;
        nearest = Math.min(nearest, r);
      }
      let v = sum / weight + Math.min(13, nearest * 4.1);
      let local = 0;
      for (let s of spots) {
        let r = Math.hypot(p.x - s.x, p.y - s.y) / s.radius;
        if (r < 2.8) local += s.power * Math.exp(-0.9 * r * r);
      }
      return { normal: v, local: limit(local, -17, 17), d };
    }
    function sample(x, y, member = 0) {
      let { normal, local, d } = base({ x, y });
      const r = rng(
        seed ^
          Math.imul(Math.round(x * 10), 73856093) ^
          Math.imul(Math.round(y * 10), 19349663) ^
          Math.imul(member + 1, 83492791),
      );
      // 大半は群れの帯に置き、少数だけ外れ値にする。中心からの偏差は最大30。
      const tail = r() < 0.105,
        shift = tail ? (r() < 0.5 ? -1 : 1) * (20 + 10 * r()) : local + (r() + r() - 1) * 7;
      const cap = d <= 0.55 ? 2 : Math.min(100, 2 + Math.floor((d - 0.55) ** 2 * 74));
      return limit(Math.round(normal + shift), 1, cap);
    }
    return { spots, base, sample };
  }
  // 下限, 名前, 売値, 強化で加算する基礎性能%, 枠色
  // v14.3: 上位の魔石ほど売値を大きく上げた（買値は売値の2倍）。
  const tiers = [
    [1, "微かな魔石", 6, 3, "#dbe3f1"],
    [11, "翠の小魔石", 18, 4, "#5af2ae"],
    [31, "蒼の魔石", 55, 5, "#6cb7ff"],
    [51, "紫の大魔石", 130, 6, "#ce94ff"],
    [71, "緋金の魔石", 300, 7, "#ffb94a"],
    [91, "天星の魔石", 650, 8, "#92f7ff"],
  ].map(([min, name, price, bonus, color], i, a) => ({
    min,
    max: (a[i + 1]?.[0] ?? 101) - 1,
    name,
    price,
    bonus,
    color,
  }));
  // 修理・転移は最低ランクの合計を一度だけ換算。1ランク上の魔石1個が下のランク4個ぶん。
  // v15.1: 端数は切り上げ（微かな魔石4個 → 翠1個、16個 → 翠4個・蒼1個）。無料の場合以外は1個が下限。
  function stoneCost(base, rank) {
    if (!Number.isSafeInteger(base) || base < 0 || !Number.isInteger(rank) || !tiers[rank]) return Infinity;
    return base ? Math.max(1, Math.ceil(base / 4 ** rank)) : 0;
  }
  const tier = (lv) => tiers.findIndex((t) => lv >= t.min && lv <= t.max);
  const init = () => ({ stones: tiers.map(() => 0), gold: 0 });
  function enough(b, t, n) {
    return !!tiers[t] && Number.isInteger(t) && Number.isSafeInteger(n) && n > 0 && b.stones[t] >= n;
  }
  function drop(b, lv, role = "grunt") {
    let t = tier(lv),
      n = role === "boss" ? 5 : ["giant", "chief", "alpha"].includes(role) ? 2 : 1;
    if (t < 0) throw RangeError("Lv 1–100");
    b.stones[t] += n;
    return { t, n };
  }
  function sell(b, t, n = 1) {
    if (!enough(b, t, n)) return false;
    b.stones[t] -= n;
    b.gold += tiers[t].price * n;
    return true;
  }
  // v15.1: 同じ魔石5個で1つ上の魔石1個（買い値は売り値の2倍なので、合成して売っても儲からない）。
  const FUSE = 5;
  function fuse(b, t) {
    if (!tiers[t + 1] || !enough(b, t, FUSE)) return false;
    b.stones[t] -= FUSE;
    b.stones[t + 1]++;
    return true;
  }
  function craft(b, t, kind) {
    if (!enough(b, t, 6) || !kind) return null;
    b.stones[t] -= 6;
    return { kind, tier: t, lv: tiers[t].min, plus: 0, bonusPct: 0 };
  }
  // v14.2: 強化に使う魔石は装備のレベルで決まる。段階が上がるたびに1等級上がり、数も増える。
  // 天星の魔石より上はないので、そこからは等級の代わりに数が2個ずつ余分に増える。
  function need(item, lv = item.lv) {
    let step = item.plus || 0;
    if (step >= 5) return null;
    let want = Math.max(0, tier(Math.min(100, Math.max(1, Math.round(lv) || 1)))) + step,
      t = Math.min(tiers.length - 1, want);
    return { t, n: 2 + step + 2 * (want - t), bonus: tiers[t].bonus, step };
  }
  function upgrade(b, t, item, lv) {
    let q = need(item, lv);
    if (!q || t !== q.t || !enough(b, t, q.n)) return false;
    b.stones[t] -= q.n;
    item.plus = q.step + 1;
    item.bonusPct = (item.bonusPct || 0) + q.bonus;
    return true;
  }
  return { field, tiers, tier, stoneCost, init, drop, sell, fuse, craft, need, upgrade, FUSE };
})();
if (typeof module !== "undefined") module.exports = FieldCore;
