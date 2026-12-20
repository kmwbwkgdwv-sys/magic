"use strict";
// 近場だけの補充。ワールドと地形が同じなら、入室順・パーティー・画質に依存しない。
// 1辺32m、中心から両方向64区画、敵IDは m10000..m26383。
const Range145 = (() => {
  const width = 32,
    cache = new Map();
  let anchor = "",
    natural = [];
  function reset() {
    cache.clear();
    anchor = "";
    natural = enemies.filter((e) => !e.raid && !e.minion && !e.boss).map((e) => [wx(e.bx), wz(e.by)]);
  }
  function plan(i, j, index) {
    const random = seed(709321 + index * 51);
    for (let n = 0; n < 12; n++) {
      const x = i * width + 16 + (random() - 0.5) * (n < 4 ? 14 : 26);
      const z = j * width + 16 + (random() - 0.5) * (n < 4 ? 14 : 26);
      if (
        biome(x, z) !== Z.id ||
        regionGap < 2 ||
        coast(x, z) < 10 ||
        inTown(x, z, 14) ||
        Math.hypot(x, z) < 60 ||
        road(x, z) < 1.6
      )
        continue;
      if (ground(x, z) < 0.18 || !Wildlife14.free(x, z) || Hills145.steep(x, z)) continue;
      const r = outerWeight(x, z) > 0.5 ? rimByZone[Z.id] : null;
      if (r && [[r.bx, r.bz], r.altar, r.cache].some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 18 ** 2)) continue;
      // 既に通常の狩り場があれば密度を上げない。倒した直後の空きも埋めない。
      let count = 0;
      for (const [a, b] of natural) {
        const d = (x - a) ** 2 + (z - b) ** 2;
        if (d < 13 ** 2 || (d < 29 ** 2 && ++count >= 2)) return null;
      }
      const pos = unitsOf({ x, z }),
        k = Math.floor(random() * 4),
        spec = Wildlife14.model(r ? 9 + r.id : Z.id, k);
      const lv = r ? Wild.rimLevel(r, pos.x, pos.y, k) : Wild.level(pos.x, pos.y, k, 500, Z.id);
      return {
        ...spec,
        ...pos,
        lv,
        id: "m" + index,
        grp: -1,
        range145: true,
        delay: 32000,
        speed: roleTable[spec.role].speed * (k === 1 ? 1.17 : 1),
        tough: k === 3 ? 1.18 : 1,
        phase: (index * 1777) % 9000,
        cd: 1 + (index % 5) * 0.3,
      };
    }
    return null;
  }
  function update() {
    const i = Math.floor(wx(P.x) / width),
      j = Math.floor(wz(P.y) / width),
      key = i + "," + j;
    if (key === anchor) return;
    anchor = key;
    const local = new Set();
    for (let a = i - 3; a <= i + 3; a++)
      for (let b = j - 3; b <= j + 3; b++) {
        if (a < -64 || a >= 64 || b < -64 || b >= 64) continue;
        const index = 10000 + (a + 64) + (b + 64) * 128;
        if (!cache.has(index)) cache.set(index, plan(a, b, index));
        const site = cache.get(index);
        if (site) local.add(site);
      }
    const active = new Set([...local].map((o) => o.id));
    for (let n = enemies.length - 1; n >= 0; n--) {
      const e = enemies[n];
      if (!e.range145) continue;
      if (!active.delete(e.id) && (!e.pending || !connected) && !(e.sending > Date.now()) && distance(P, e) > 90 * U) {
        cancelAttack(e);
        enemies.splice(n, 1);
      }
    }
    for (const o of local) if (active.has(o.id)) makeFoe(o);
  }
  return { reset, update };
})();

// 描画と同じ地形三角形の法線で判定する。斜めの走行・回避でも勾配を回避できない。
const Hills145 = (() => {
  const limit = Math.tan((50 * Math.PI) / 180),
    // v14.6: 歩ける坂を少しゆるくした（58度まで）。魔物の出現位置の判定（steep）は50度のまま。
    climb = Math.tan((58 * Math.PI) / 180);
  let lastA, lastB, lastAbove, lastNormal;
  function normal(x, z) {
    const a = Math.floor(x),
      b = Math.floor(z),
      above = x - a + z - b > 1;
    if (a === lastA && b === lastB && above === lastAbove) return lastNormal;
    const y = above ? ground(a + 1, b + 1) : ground(a, b);
    const p = ground(a + 1, b),
      q = ground(a, b + 1);
    lastA = a;
    lastB = b;
    lastAbove = above;
    return (lastNormal = above ? [y - q, y - p] : [p - y, q - y]);
  }
  function steep(x, z) {
    return Math.hypot(...normal(x, z)) > limit;
  }
  function slide(pos, dx, dy) {
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (0.18 * U)));
    const mx = dx / U / parts,
      mz = dy / U / parts;
    for (let n = 0; n < parts; n++) {
      const x = wx(pos.x),
        z = wz(pos.y);
      let u = mx,
        v = mz;
      // 桟橋の階段と市街地は通常の段差として扱う。
      if (!(x > -2.2 && x < 0.6 && z < -3.5 && z > -18.3) && !inTown(x, z)) {
        for (const f of [0, 0.5, 1]) {
          const [gx, gz] = normal(x + u * f, z + v * f),
            sq = gx * gx + gz * gz,
            lift = u * gx + v * gz;
          if (sq > climb * climb && lift > 0) {
            u -= (gx * lift) / sq;
            v -= (gz * lift) / sq;
          }
        }
        if (Math.hypot(u, v) < 1e-6) break;
        const rise = walkHeight(x + u, z + v) - walkHeight(x, z);
        // 小さな段差（6cm まで）は引っかからずに越えられる。
        if (rise > climb * Math.hypot(u, v) + 0.06) break;
      }
      pos.x += u * U;
      pos.y += v * U;
    }
  }
  return { slide, steep };
})();
