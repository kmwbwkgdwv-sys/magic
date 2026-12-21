"use strict";
// 共通のエポック。サーバーとの時差は network.js の now() が補正する。
// 正午をまたぐ日付やタイマー、入室者の順序には依存させない。
const Moon156 = (() => {
  const cycle = 18 * 60 * 1000;
  const sky = () => (online ? 3 : opt.sky || 0);
  const phase = (stamp = now(), mode = sky()) =>
    mode === 3 ? (((stamp % cycle) + cycle) % cycle) / cycle : [0.25, 0.44, 0.75][mode];
  const night = (stamp) => {
    const t = phase(stamp);
    return t >= 0.5 && t < 22 / 24; // 06:00 起点。夜は 18:00 から 04:00 まで
  };
  function time(stamp = now()) {
    const m = (Math.floor(phase(stamp) * 1440 + 1e-9) + 360) % 1440;
    const pad = (n) => String(n).padStart(2, "0");
    return (
      (night(stamp) ? "夜" : sky() === 1 ? "夕" : "昼") +
      (sky() === 3 ? " " + pad(Math.floor(m / 60)) + ":" + pad(m % 60) : "")
    );
  }
  const names = [
    "霜角の霊鹿",
    "星蝕の魔眼",
    "雷紋の夜蛾",
    "翠枝の霊鹿",
    "銀風の夜蛾",
    "蜃気楼の魔眼",
    "毒彩の夜蛾",
    "熔核の魔眼",
    "朧月の霊鹿",
  ];
  const forms = [0, 2, 1, 0, 1, 2, 1, 2, 0];
  const lights = [0x63eaff, 0xec70ff, 0xffe574, 0x74ffc5, 0x75d4ff, 0xffb95a, 0xbfff52, 0xff5b34, 0xcba0ff];
  const plans = new Map();
  // m400..495 を予約。通常狩り場、鉱晶サソリや襲撃とは独立した固定の巣。
  function sites(id) {
    if (plans.has(id)) return plans.get(id);
    const h = hubs[id],
      rim = rimByZone[id],
      random = seed(15600 + id * 501),
      sites = [];
    function scatter(x0, z0, start, count, inner, outer, r) {
      let n = 0;
      for (let tries = 0; tries < count * 28 && n < count; tries++) {
        const a = random() * TAU,
          d = inner + random() * (outer - inner);
        const x = Math.round(x0 + d * cos(a)),
          z = Math.round(z0 + d * sin(a));
        if (
          Math.hypot(x, z) < 92 ||
          biome(x, z) !== id ||
          regionGap < 10 ||
          coast(x, z) < 24 ||
          outerWeight(x, z) > 0.5 !== !!r ||
          inTown(x, z, 26) ||
          road(x, z) < 3 ||
          ground(x, z) < 0.5 ||
          Hills145.steep(x, z) ||
          !Wildlife14.free(x, z)
        )
          continue;
        if (r && [r.altar, r.cache, [r.bx, r.bz]].some(([u, v]) => Math.hypot(u - x, v - z) < 26)) continue;
        if (sites.some((s) => Math.hypot(x - s.xx, z - s.zz) < 42)) continue;
        const pos = unitsOf({ x, z }),
          k = forms[id],
          serial = 400 + start + n++;
        sites.push({
          ...pos,
          xx: x,
          zz: z,
          id: "m" + serial,
          phase: (serial * 1777) % 9000,
          cd: 1.4,
          moon156: true,
          name: names[id],
          zone: id,
          rim: r?.id,
          kind: k === 0 ? 1 : 2,
          role: ["alpha", "solo", "mage"][k],
          grp: -1,
          den: "solo",
          lv: Math.min(100, (r?.lv ?? zones[id].lv) + 6 + (serial % 3)),
          tint: lights[id],
          size: [1.16, 1.22, 1.18][k],
          speed: [169, 105, 98][k],
          aggro: 265,
          tough: [1.4, 1.8, 3.4][k],
          fierce: 1.17,
          delay: 90000,
        });
      }
    }
    scatter(h.x, h.z, 0, 22, 58, id === 4 ? 209 : 285, null);
    if (rim) scatter(rim.bx, rim.bz, 22, 22, 45, 284, rim);
    if (id !== 4) {
      scatter(h.x, h.z, 44, 26, 285, 980, null);
      if (rim) scatter(rim.bx, rim.bz, 70, 26, 285, 730, rim);
    }
    plans.set(id, sites);
    return sites;
  }
  let dark = false;
  function scale(e) {
    if (!e.day156) return;
    // 夜明けと同期が重なってもHPや復活時刻が食い違わないよう最大HPを固定。
    const b = e.day156;
    e.lv = Math.min(100, b.lv + (dark ? 2 : 0));
    e.dmg = b.dmg * (dark ? 1.12 : 1);
    e.speed = b.speed * (dark ? 1.08 : 1);
    e.aggro = b.aggro * (dark ? 1.18 : 1);
  }
  function init(e) {
    if (P.d >= 0 || e.moon156 || e.boss || e.minion || e.raid || Math.hypot(e.bx - ox, e.by - oz) < 55 * U) return;
    e.day156 = { lv: e.lv, dmg: e.dmg, speed: e.speed, aggro: e.aggro };
    scale(e);
  }
  function sync(reset = false) {
    if (P.d >= 0) return;
    const value = night();
    if (!reset && dark === value) return;
    dark = value;
    for (const e of enemies) scale(e);
    if (dark) {
      for (const o of sites(Z.id)) makeFoe(o);
    } else if (!reset) {
      for (const e of enemies)
        if (e.moon156) {
          e.asleep14 = true;
          e.pending = 0;
          cancelAttack(e);
        }
      hazards = hazards.filter((h) => !h.src?.moon156);
      shots = shots.filter((s) => !s.src?.moon156);
      enemies = enemies.filter((e) => !e.moon156);
      if (target?.moon156) target = null;
    }
    if (!reset) {
      Wildlife14.tick(true);
      toast(dark ? "夜の訪れ　野外の魔物が強くなりました" : "夜明け　夜行種が姿を消しました");
    }
  }
  function attack(e, p, d, ail, wait) {
    const col = "#9b83ff",
      k = forms[e.zone];
    if (k === 0) {
      hazard(e, { shape: "cone", x: e.x, y: e.y, ang: e.ang, r: d + 53, half: 0.78, delay: 830, k: 1.05, col });
      hazard(e, { shape: "circle", x: p.x, y: p.y, r: 53, delay: 1500, k: 0.86, ail, col });
    } else if (k === 1) {
      for (const i of [-1, 0, 1]) {
        const ang = e.ang + i * 0.41;
        hazard(e, {
          shape: "line",
          x: e.x,
          y: e.y,
          ang,
          len: d + 50,
          w: 19,
          k: 0.8,
          delay: 930 + Math.abs(i) * 370,
          ail,
          col,
        });
      }
    } else {
      hazard(e, { shape: "donut", x: p.x, y: p.y, r1: 56, r: 149, delay: 1050, k: 0.9, col });
      hazard(e, { shape: "circle", x: p.x, y: p.y, r: 54, delay: 1810, k: 1.09, ail, col });
    }
    wait([1750, 1550, 2050][k], 3.2);
  }
  return { cycle, sky, phase, night, time, sites, init, sync, attack, names, forms, lights };
})();
