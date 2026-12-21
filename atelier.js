"use strict";
// 製法書は装備の型ごとに別管理。取引に出した最後の一冊は返却されるまで使えない。
const Atelier14 = (() => {
  const recipes = Object.create(null),
    materials = {},
    forms = [...weaponNames, "戦斧", ...pieceNames.slice(1)];
  const roots = ["獣革", "魔鉱石", "霊糸", "魔角"],
    pre = ["粗削りの", "良質な", "蒼紋の", "深紅の", "星界の"];
  for (let i = 0; i < 20; i++) materials[i] = pre[i >> 2] + roots[i % 4];
  for (const [k, item] of Object.entries(Harvest156.items)) materials[k] = item.name;
  function add(set, rank, prefix, title, lv) {
    forms.forEach((name, i) => {
      const id = prefix + "_" + i;
      recipes[id] = {
        id,
        set,
        i,
        name: title + "の" + name,
        rank,
        lv,
        cost: [115, 780, 3900, 15500, 51000][rank] + lv * [3, 12, 21, 45, 90][rank],
        needs: Harvest156.needs(set,rank,i,prefix),
      };
    });
  }
  for (const s of setList) {
    const r =
      s.from === "shop" ? Math.min(2, Math.floor(s.id / 2)) : s.from === "outer" ? 2 + s.path : { field: 2, boss: 3, abyss: 4 }[s.from];
    add(s, r, "s" + s.id, s.name, s.lv);
  }
  ["白晶", "翠晶", "蒼晶", "紫晶", "緋金", "天星"].forEach((name, t) =>
    add(null, [1, 1, 2, 2, 3, 4][t], "f" + t, name, FieldCore.tiers[t].min),
  );
  const all = Object.values(recipes);
  const give = (id) => {
    if (!recipes[id]) return "";
    P.rec14[id] = (P.rec14[id] || 0) + 1;
    return "製法書「" + recipes[id].name + "」";
  };
  const grade = (lv) => (lv >= 80 ? 4 : lv >= 50 ? 3 : lv >= 25 ? 2 : lv >= 10 ? 1 : 0);
  function award(lv, bonus = 0, addArt = () => {}) {
    let top = Math.min(4, grade(lv) + bonus),
      r = Math.random() < 0.79 ? top : Math.max(0, top - 1);
    let pool = all.filter((z) => z.rank === r && z.lv <= lv + 10);
    if (!pool.length) pool = all.filter((z) => z.rank === r);
    if (Math.random() < 0.6 && pool.some((z) => !P.rec14[z.id])) pool = pool.filter((z) => !P.rec14[z.id]);
    if (!pool.length) return "";
    const recipe = pool[Math.floor(Math.random() * pool.length)];
    addArt(Artwork.recipe(recipe));
    return give(recipe.id);
  }
  function drop(e, addArt = () => {}, stamp = now()) {
    if (e.minion) return "";
    let g = grade(e.lv),
      k = (e.kind || 0) % 4,
      amount = e.boss ? 4 : 1,
      line = [];
    const rare = Harvest156.roll(e,stamp);
    if (rare !== null) {
      P.ore14[rare] = (P.ore14[rare] || 0) + 1;
      addArt(Artwork.ore(rare),rare,1);
      line.push("【"+(e.boss?"ボス希少":"地域限定")+"】"+materials[rare]+" ×1");
    }
    const put = (r, type, n) => {
      if (type === 1) return; // 魔鉱石は鉱晶サソリ専用

      let id = r * 4 + type;
      P.ore14[id] = (P.ore14[id] || 0) + n;
      addArt(Artwork.ore(id),id,n);
      line.push(materials[id] + "×" + n);
    };
    if (!e.crystal144) put(g, Math.random() < 0.68 ? (k === 1 ? 0 : k) : Math.floor(Math.random() * 4), amount);
    if (!e.crystal144 && (e.boss || Math.random() < 0.27)) put(e.boss ? Math.min(4, g + 1) : Math.max(0, g - 1), (k + 1) % 4, amount);
    if (Math.random() < (e.boss ? 0.75 : 0.018)) line.push(award(e.lv, e.boss ? 1 : 0, addArt));
    return "　" + line.join(" / ");
  }
  function quest(q) {
    return award(q.lv || 1, q.type === "secret" ? 1 : 0);
  }
  const can = (id) => {
    let r = recipes[id];
    return !!(
      r &&
      Temper.town() &&
      P.rec14[id] > 0 &&
      P.gold >= r.cost &&
      r.needs.every(([k, n]) => P.ore14[k] >= n) &&
      P.items.length < BAG_MAX
    );
  };
  function pay(id) {
    if (!can(id)) return false;
    let r = recipes[id];
    P.gold -= r.cost;
    for (let [k, n] of r.needs) P.ore14[k] -= n;
    return true;
  }
  const text = (id) => {
    let r = recipes[id];
    return sub(
      (P.rec14[id] ? "製法書あり" : "製法書未入手") +
        "　" +
        r.cost +
        " G<br>" +
        r.needs.map(([k, n]) => materials[k] + " " + (P.ore14[k] || 0) + "/" + n).join("　"),
    );
  };
  headings.craft14 = "鍛冶師の工房　/　製法書";
  pages.craft14 = () => Bazaar144.draw("craft14");
  deeds.pattern14 = (id) => {
    let r = recipes[id];
    if (r && !r.set) {
      Forge.recipe(+id[1], r.i);
      show("forge");
      return true;
    }
  };
  deeds.order14 = (id) => {
    const r = recipes[id];
    if (!r?.set || !pay(id)) return;
    const g = gear(Math.max(0, r.i - 10), r.set, r.rank, r.i < 10 ? r.i : 0);
    if (r.i === 10) {
      g.axe = true;
      g.name = r.name;
    }
    P.items.push(g);
    P.echo9.made++;
    bump151("craft");
    toast("鍛造完了　" + g.name);
    sound("coin");
  };
  // 魔石と同じく素材商の店頭価格は下取りの2倍。
  const offer = (type, k) =>
    type === "mats" ? Math.max(3, Math.floor((6 + zones[k].lv) * 0.75) + (zones[k].lv < 20 ? 1 : 0)) : Harvest156.exclusive(k) ? 0 : [5, 14, 33, 73, 160][k >> 2];
  headings.supplies14 = "鍛冶師の素材商";
  townPages13.add("supplies14");
  pages.supplies14 = () => Bazaar144.draw("supplies14");
  deeds.oreDeal14 = (t, i, op) => {
    let k = +i;
    if (!Temper.town() || !Number.isInteger(k) || !(t === "ore14" ? !!materials[k] : t === "mats" && P.echo9.areas.includes(k))) return;
    if(t==="ore14" && Harvest156.exclusive(k)) return;
    let p = offer(t, k),
      n = P[t][k] || 0;
    if (op === "b" && P.gold >= 2 * p) {
      P.gold -= p * 2;
      P[t][k] = n + 1;
    }
    if (op === "s" && n > 0) {
      P.gold += p;
      P[t][k] = n - 1;
    }
  };
  return { give, award, quest, grade, drop, recipes, materials, can, pay, text, offer };
})();
