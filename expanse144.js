"use strict";
const Expanse144 = (() => {
  function drop(e, rng = Math.random) {
    if (e.minion || rng() >= 0.3) return null;
    if (e.crystal144) {
      const k = 4 * Atelier14.grade(e.lv) + 1;
      P.ore14[k] = (P.ore14[k] || 0) + 1;
      return { name: Atelier14.materials[k], art: Pack141.oreArt(k) };
    }
    const m = Z.id < 9 ? Z.id : Z.gate;
    P.mats[m] = (P.mats[m] || 0) + 1;
    return { name: zones[m].mat, art: Artwork.mat(m) };
  }
  // 同じ地方では同じ場所・同じID。既存IDと被らない番号を使う。
  const cache = new Map();
  function sites(z) {
    if (cache.has(z.id)) return cache.get(z.id);
    const out = [],
      rng = seed(900313 + z.id),
      r = rimByZone[z.id],
      t = harbors144.find((t) => t.zone === z.id),
      h = hubs[z.id];
    const add = (x, b, outer, ore) => {
      if (
        biome(x, b) !== z.id ||
        regionGap < 6 ||
        ground(x, b) < 0.23 ||
        coast(x, b) < 25 ||
        inTown(x, b, 20) ||
        road(x, b) < 1.8 ||
        Math.hypot(x, b) < 64 ||
        !Wildlife14.free(x, b)
      )
        return;
      const pos = unitsOf({ x, z: b }),
        k = out.length,
        lv = outer ? clamp(r.lv - 4 + Math.floor(rng() * 16), 1, 100) : clamp(z.lv - 2 + Math.floor(rng() * 6), 1, 100);
      if (out.some((a) => distance(pos, a) < U * 22)) return;
      let model = ore
        ? {
            crystal144: true,
            zone: z.id,
            kind: 1,
            role: "wolf",
            name: ["白霜", "星鉄", "天晶", "苔瑪瑙", "褐鉄", "琥珀", "翡翠", "紅蓮", "月影"][z.id] + "の鉱晶サソリ",
            size: 1.13,
            speed: 84,
            tough: 1.2,
            den: "solo",
            tint: 0x66dfff,
            ...(outer ? { rim: r.id } : {}),
          }
        : Wildlife14.model(9 + r.id, k % 4);
      out.push({ ...pos, ...model, lv, id: "m" + (500 + k) });
    };
    for (let j = 0; j < 700 && out.length < 12; j++) {
      let a = TAU * rng(),
        d = 38 + rng() * (z.id === 4 ? 96 : 190);
      add(Math.round(h.x + d * cos(a)), Math.round(h.z + d * sin(a)), false, true);
    }
    if (t) {
      const first = out.length;
      for (let j = 0; j < 3000 && out.length < first + 64; j++) {
        let a = TAU * rng(),
          d = 62 + rng() * (j < 50 ? 92 : 345);
        add(Math.round(t.cx + d * cos(a)), Math.round(t.cz + d * sin(a)), true, (out.length - first) % 4 === 0);
      }
    }
    cache.set(z.id, out);
    return out;
  }
  function populate(z) {
    for (const o of sites(z)) {
      const grp = groups.length;
      groups.push([makeFoe({ ...o, grp, delay: 32000 })]);
    }
  }
  function scorpion(e) {
    const root = group(),
      shell = mat(0x192c48, null, { metalness: 0.36, roughness: 0.28 }),
      ridge = mat(0x607f9a, null, { metalness: 0.56 }),
      brass = mat(0xd2974b, null, { metalness: 0.55 }),
      c = e.minion ? 0xc250ff : 0x46ddff,
      jewel = mat(c, null, { emissive: c, emissiveIntensity: 1.15 }),
      base = mat(e.minion ? 0x652391 : 0x17679b);
    root.userData.kind = "scorpion";
    oval(root, shell, 0, 0.43, 0, 0.39, 0.32, 0.65);
    for (let i = 0; i < 5; i++) {
      let z = 0.34 - i * 0.19,
        w = 0.405 - 0.025 * i;
      oval(root, i % 2 ? shell : ridge, 0, 0.51, z, w, 0.245, w * 0.68);
      rod(root, brass, [-w * 0.82, 0.61, z], [w * 0.82, 0.61, z], 0.022, 0.022);
      for (let d of [-1, 1]) {
        let a = [d * 0.195, 0.62, z],
          b = [d * (0.38 - i * 0.015), 0.92 + 0.19 * sin(i * 0.91), z - 0.12];
        rod(root, base, a, b, 0.106, 0.067, 5);
        rod(root, jewel, b, [b[0] + d * 0.053, b[1] + 0.125, b[2] - 0.039], 0.068, 0, 5);
      }
    }
    for (let d of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const k = i + (d > 0 ? 4 : 0),
          z = 0.29 - i * 0.2,
          limb = group(root, 0.26 * d, 0.41, z);
        limb.name = "leg" + k;
        let a = [d * (0.43 + 0.08 * sin(i)), 0.13, (1.5 - i) * 0.15],
          b = [d * (0.72 + 0.1 * sin(i)), -0.4, (1.5 - i) * 0.26];
        rod(limb, shell, [0, 0, 0], a, 0.113, 0.085);
        oval(limb, brass, ...a, 0.096, 0.085, 0.095);
        rod(limb, ridge, a, b, 0.075, 0.006, 6);
      }
      let hand = group(root, d * 0.26, 0.46, 0.44);
      hand.name = "arm" + (d < 0 ? "L" : "R");
      rod(hand, ridge, [0, 0, 0], [0.41 * d, 0.05, 0.34], 0.1, 0.145);
      oval(hand, shell, 0.45 * d, 0.09, 0.47, 0.225, 0.173, 0.29);
      rod(hand, brass, [0.52 * d, 0.13, 0.52], [0.67 * d, 0.17, 0.8], 0.15, 0.065, 6);
      rod(hand, jewel, [0.67 * d, 0.17, 0.8], [0.47 * d, 0.2, 1.03], 0.068, 0, 5);
      rod(hand, base, [0.31 * d, 0.11, 0.59], [0.37 * d, 0.16, 0.94], 0.094, 0, 5);
      for (let i = 0; i < 3; i++)
        oval(root, jewel, d * (0.06 + i * 0.08), 0.55 - i * 0.035, 0.655 - i * 0.014, 0.039, 0.05, 0.05);
      rod(root, brass, [0.15 * d, 0.39, 0.49], [0.09 * d, 0.2, 0.86], 0.078, 0.003);
    }
    const tail = group(root, 0, 0.46, -0.51);
    tail.name = "tail";
    const path = [
      [0, 0, 0],
      [0, 0.18, -0.34],
      [0, 0.46, -0.58],
      [0, 0.84, -0.59],
      [0, 1.1, -0.35],
      [0, 1.18, -0.03],
      [0, 1.07, 0.27],
    ];
    path.forEach((v, i) => {
      if (!i) return;
      rod(tail, shell, path[i - 1], v, 0.118, 0.16, 8);
      oval(tail, i === 6 ? base : ridge, ...v, 0.162, 0.15, 0.173);
      rod(tail, brass, v, [0, v[1] + 0.08, v[2] - 0.17], 0.056, 0, 5);
    });
    rod(tail, jewel, path.at(-1), [0, 0.7, 0.43], 0.098, 0, 6);
    return bake(root);
  }
  function pose(o, f, ph, hit, raise) {
    const j = o.userData.joints;
    for (let i = 0; i < 8; i++) {
      let a = ph * 1.45 + i * Math.PI + (i > 3 ? Math.PI : 0);
      j["leg" + i].rotation.x = f * 0.29 * sin(a);
      j["leg" + i].rotation.z = (i > 3 ? 1 : -1) * 0.31 * f * Math.max(0, cos(a));
    }
    j.tail.rotation.x = sin(ph * 0.36) * 0.11 - 0.33 * raise + 1.4 * hit;
    j.tail.rotation.z = 0.095 * cos(ph * 0.5);
    for (let [arm, s] of [
      [j.armL, 1],
      [j.armR, -1],
    ]) {
      arm.rotation.y = s * (0.1 * sin(ph * 0.4) - 0.5 * raise + hit * 0.9);
      arm.rotation.x = -0.18 - 0.38 * raise + 0.3 * hit;
    }
  }
  const locked = () => !!(bossNow && P.d >= 0 && records[bossNow.id]?.wake144 && infoHP(bossNow) > 0);
  function summoned() {
    if (!Z.secret || !bossNow?.awake) return 0;
    return enemies.filter((e) => e.minion && alive(e)).length;
  }
  function phaseHP(e, hp) {
    if (!Z.secret || !e.boss || !e.awake) return hp;
    const gates = [0.7, 0.35];
    for (const cut of gates) {
      if (hp > e.max * cut) continue;
      if (enemies.some((m) => m.minion === cut && infoHP(m) > 0)) {
        return Math.max(hp, Math.floor(e.max * cut));
      }
    }
    return hp;
  }
  let sending = false;
  const bellPrice = 3000;
  const bellCost = bellPrice.toLocaleString("ja-JP") + " G";
  const charges = () => P.bells144 || 0;
  function reason() {
    if (sending) return "通信中";
    if (!charges()) return "残り回数なし";
    if (P.d < 0 || !bossNow) return "ダンジョン内で使用";
    if (!areaReady || (online && !connected)) return "接続待ち";
    if (infoHP(bossNow) > 0) return "ボスは生存中";
    if (P.chests[Z.id]) return "先に宝箱を開ける";
    return "";
  }
  function bell(shop) {
    const why = reason(),
      b = bossNow;
    let left = b && !infoHP(b) ? Math.ceil((records[b.id].dead + b.delay - now()) / 1000) : 0;
    return (
      '<div class="text141"><div class="headline141">' +
      Bazaar144.icon(20) +
      "<div><small>特殊道具</small><strong>再臨の鐘</strong>残り " +
      charges() +
      ' 回</div></div><p class="story141">倒したボスの復活待ちを解除し、その場で再出現させます。1回の使用で残り回数を1消費します。</p><b>' + bellCost + ' ／ 3回分</b>' +
      (left > 0 ? "<p>" + b.name + "　残り約 " + Math.ceil(left / 60) + " 分</p>" : "") +
      '<p class="story141">宝箱があるときは先に開けてください。マルチでは同じダンジョン全員に反映されます。</p></div><div class="act141">' +
      (shop
        ? button("buyBell144", "3回分を購入　" + bellCost, "gold", P.gold < bellPrice)
        : button("ring144", why || "鐘を鳴らす　1回", "gold", !!why)) +
      "</div>"
    );
  }
  deeds.buyBell144 = () => {
    if (!Temper.town() || P.gold < bellPrice) return;
    P.gold -= bellPrice;
    P.bells144 = charges() + 3;
    sound("coin");
    toast("再臨の鐘　残り" + charges() + "回");
  };
  function resetRecord(a, b, stamp) {
    if (!a || a.dead !== stamp || !stamp || a.hp !== 0 || now() - stamp >= b.delay) return;
    let t = Math.max(now(), stamp + 1);
    return { at: t, hp: b.max, dead: 0, wake144: t };
  }
  async function ring() {
    const why = reason();
    if (why) {
      toast(why);
      return false;
    }
    const b = bossNow,
      area = areaKey(),
      me = P,
      id = Z.id,
      stamp = records[b.id].dead;
    sending = true;
    try {
      if (online) {
        const r = await fb.runTransaction(
          fb.ref(db, rootRef + "areas/" + area + "/" + b.id),
          (a) => resetRecord(a, b, stamp),
          { applyLocally: false },
        );
        if (!r.committed) {
          toast("すでに復活しています。鐘は消費されません。");
          return false;
        }
      } else {
        const rec = resetRecord(records[b.id], b, stamp);
        if (!rec) return false;
        records[b.id] = rec;
      }
      me.bells144--;
      delete me.bossT13[id];
      if (me === P) {
        saveNow();
        if (b === bossNow) {
          hide();
          sound("boss");
          burst(b, "#ffcd75", 75, 3);
          announce("再臨の鐘", b.name + " が復活　・　残り " + me.bells144 + " 回", "#f6d58e");
        }
      }
      return true;
    } catch (e) {
      toast("復活を確認できません。鐘は消費されません。");
      return false;
    } finally {
      sending = false;
      if (page === "bag") show("bag", true);
    }
  }
  deeds.ring144 = () => {
    ring();
    return true;
  };
  return {
    drop,
    sites,
    populate,
    scorpion,
    pose,
    locked,
    phaseHP,
    summoned,
    charges,
    bellCost,
    bell,
    ring,
    resetRecord,
    get busy() {
      return sending;
    },
  };
})();
