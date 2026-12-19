// Node.js で node sample.cjs を実行。ブラウザ版は astraveil-lab.html。
const { field, init, drop, sell, fuse, craft, upgrade, tiers } = require("./field-core.js");
const assert = require("node:assert/strict");

// 100×100 の地図に9つの中心を置く。小数座標でも同じ式を使える。
const centers = [48, 74, 92, 10, 1, 30, 20, 60, 84].map((lv, i) => ({
  x: [18, 50, 82][i % 3],
  y: [18, 50, 82][Math.floor(i / 3)],
  lv,
}));
const start = { x: 50, y: 50 };
const map = field(centers, start, 10, 9173);
console.log(
  "同じ狩場での個体差",
  Array.from({ length: 10 }, (_, i) => map.sample(24.5, 12, i)),
);
console.log("危険・安全地帯", map.spots.length, "か所");
const player = init();
for (let i = 0; i < 15; i++) drop(player, map.sample(50, 52, i));
assert(sell(player, 0, 1)); // 微かな魔石1個を5 Gに
assert(fuse(player, 0)); // 4個で翠の小魔石1個
const sword = craft(player, 0, "剣"); // 6個で作る
assert(upgrade(player, 0, sword)); // 残り4個から2個を消費
console.log(player, sword);

assert.equal(player.gold, 5);
assert.deepEqual(player.stones, [2, 1, 0, 0, 0, 0]);
assert.equal(sword.bonusPct, 3);
assert.equal(upgrade(player, 0, sword), false);
assert.equal(sell(player, 0, -1), false);
assert.equal(fuse(player, 5), false);
assert.equal(craft(player, 1, "槍"), null);
const another = field(centers, start, 10, 9173);
for (let y = 0; y < 100; y++)
  for (let x = 0; x < 100; x++) {
    let lv = map.sample(x, y, 2);
    assert.equal(lv, another.sample(x, y, 2));
    assert(lv >= 1 && lv <= 100);
    if (Math.hypot(x - 50, y - 50) <= 5.5) assert(lv <= 2);
  }
tiers.forEach((s, i) => {
  let bag = init();
  assert.equal(drop(bag, s.min).t, i);
  assert.equal(drop(bag, s.max, "boss").t, i);
  assert.equal(bag.stones[i], 6);
  bag.stones[i] = 30;
  let g = craft(bag, i, "剣");
  for (let j = 0; j < 5; j++) assert(upgrade(bag, i, g));
  assert.equal(upgrade(bag, i, g), false);
  assert.equal(g.bonusPct, s.bonus * 5);
  assert.equal(bag.stones[i], 4);
});
console.log("分布・ランク境界・売却・合成・強化を確認しました。");
