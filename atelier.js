"use strict";
// 製法書は装備の型ごとに別管理。取引に出した最後の一冊は返却されるまで使えない。
const Atelier14 = (() => {
  const recipes = Object.create(null),
    materials = {},
    forms = [...weaponNames, "戦斧", ...pieceNames.slice(1)];
  const roots = ["獣革", "魔鉱石", "霊糸", "魔角"],
    pre = ["粗削りの", "良質な", "蒼紋の", "深紅の", "星界の"];
  for (let i = 0; i < 20; i++) materials[i] = pre[i >> 2] + roots[i % 4];
  function add(set, rank, prefix, title, lv) {
    forms.forEach((name, i) => {
      const id = prefix + "_" + i,
        k = rank * 4 + (i % 4),
        alt = rank * 4 + ((i + 1) % 4);
      recipes[id] = {
        id,
        set,
        i,
        name: title + "の" + name,
        rank,
        lv,
        cost: [115, 780, 3900, 15500, 51000][rank] + lv * [3, 12, 21, 45, 90][rank],
        needs: [
          [k, 2 + rank * 2],
          [alt, 1 + rank],
        ],
      };
    });
  }
  for (const s of setList) {
    const r =
      s.from === "shop"
        ? Math.min(2, Math.floor(s.id / 2))
        : s.from === "outer"
          ? 2 + s.path
          : { field: 2, boss: 3, abyss: 4 }[s.from];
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
  function award(lv, bonus = 0) {
    let top = Math.min(4, grade(lv) + bonus),
      r = Math.random() < 0.79 ? top : Math.max(0, top - 1);
    let pool = all.filter((z) => z.rank === r && z.lv <= lv + 10);
    if (!pool.length) pool = all.filter((z) => z.rank === r);
    if (Math.random() < 0.6 && pool.some((z) => !P.rec14[z.id])) pool = pool.filter((z) => !P.rec14[z.id]);
    return pool.length ? give(pool[Math.floor(Math.random() * pool.length)].id) : "";
  }
  function drop(e) {
    if (e.minion) return "";
    let g = grade(e.lv),
      k = (e.kind || 0) % 4,
      amount = e.boss ? 4 : 1,
      line = [];
    const put = (r, type, n) => {
      let id = r * 4 + type;
      P.ore14[id] = (P.ore14[id] || 0) + n;
      line.push(materials[id] + "×" + n);
    };
    put(g, Math.random() < 0.68 ? k : Math.floor(Math.random() * 4), amount);
    if (e.boss || Math.random() < 0.27) put(e.boss ? Math.min(4, g + 1) : Math.max(0, g - 1), (k + 1) % 4, amount);
    if (Math.random() < (e.boss ? 0.75 : 0.018)) line.push(award(e.lv, e.boss ? 1 : 0));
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
      P.items.length < 60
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
  let filter = -1;
  headings.craft14 = "鍛冶師の工房　/　製法書";
  pages.craft14 = () => {
    const owned = all.filter((z) => P.rec14[z.id] > 0);
    return (
      '<div class="banner14"><b>鍛造依頼　　' +
      P.gold +
      " G</b>" +
      sub("所持 " + owned.length + " 種　·　製法書は繰り返し使えます。" + (Temper.town() ? "" : "町に入ると鍛造できます。")) +
      "</div>" +
      '<details><summary>素材の在庫・入手方法</summary><p>魔物の討伐で素材を入手。製法書は通常の魔物から低確率、ボスや依頼で高確率。Lv.10 / 25 / 50 / 80 で上位素材が出現。</p><div class="ores14">' +
      Object.entries(materials)
        .map(([i, n]) => '<span style="color:' + colors[i >> 2] + '">' + n + " ×" + (P.ore14[i] || 0) + "</span>")
        .join("") +
      "</div></details>" +
      ' <div class="bag14">' +
      button("supplies14", "素材の売買") +
      (online ? button("sales14", "製法書の競売所", "gold") : "") +
      "</div>" +
      '<div class="tabs14">' +
      ["すべて", ...grades].map((v, i) => button("filter14:" + (i - 1), v, filter === i - 1 ? "chosen" : "")).join("") +
      "</div>" +
      (owned
        .filter((r) => filter < 0 || r.rank === filter)
        .sort((a, b) => b.rank - a.rank || a.lv - b.lv)
        .map((r) =>
          row(
            Artwork.gear({ slot: Math.max(0, r.i - 10), wt: r.i < 10 ? r.i : 0, set: r.set?.id, axe: r.i === 10, rank: r.rank }) +
              '<b style="color:' +
              colors[r.rank] +
              '">✧ ' +
              r.name +
              " ×" +
              P.rec14[r.id] +
              "</b>" +
              sub(grades[r.rank] + "　Lv." + r.lv + (r.set ? "　" + r.set.name + "シリーズ" : "〜　魔石鍛造")) +
              text(r.id),
            r.set ? button("order14:" + r.id, "鍛造依頼", "gold", !can(r.id)) : button("pattern14:" + r.id, "魔石工房へ"),
          ),
        )
        .join("") || "<p>この等級の製法書はありません。最初の依頼で「旅人」の製法書が手に入ります。</p>")
    );
  };
  deeds.filter14 = (i) => {
    filter = +i;
  };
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
    toast("鍛造完了　" + g.name);
    sound("coin");
  };
  // 魔石と同じく素材商の店頭価格は下取りの2倍。
  const offer = (type, k) => (type === "mats" ? 6 + zones[k].lv : [4, 12, 30, 73, 160][k >> 2]);
  headings.supplies14 = "鍛冶師の素材商";
  townPages13.add("supplies14");
  pages.supplies14 = () =>
    '<div class="banner14">所持金　' +
    P.gold +
    " G" +
    sub("店頭価格は売値の2倍。地域素材は初めて刻印を手に入れた地方から入荷します。") +
    "</div>" +
    button("forge", "魔石の売買・合成へ", "wide") +
    ["ore14", "mats"]
      .map(
        (t) =>
          "<h3>" +
          (t === "mats" ? "地域素材" : "鍛造素材") +
          "</h3>" +
          (t === "mats" ? P.echo9.areas : Array.from({ length: 20 }, (_, k) => k))
            .map((k) => {
              let price = offer(t, k),
                n = P[t][k] || 0;
              return row(
                (t === "mats"
                  ? Artwork.mat(k) + zones[k].mat
                  : '<b style="color:' + colors[k >> 2] + '">◆ ' + materials[k] + "</b>") +
                  " ×" +
                  n,
                button("oreDeal14:" + t + ":" + k + ":b", "買う " + 2 * price + " G", "gold", P.gold < 2 * price) +
                  button("oreDeal14:" + t + ":" + k + ":s", "売る " + price + " G", "", !n),
              );
            })
            .join(""),
      )
      .join("");
  deeds.oreDeal14 = (t, i, op) => {
    let k = +i;
    if (!Temper.town() || !Number.isInteger(k) || !(t === "ore14" ? !!materials[k] : t === "mats" && P.echo9.areas.includes(k)))
      return;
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
  return { give, award, quest, drop, recipes, materials, can, pay, text, offer };
})();
