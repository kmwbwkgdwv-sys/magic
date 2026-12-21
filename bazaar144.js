"use strict";
const Bazaar144 = (() => {
  const money = (n) => n.toLocaleString("ja-JP") + " G";
  function icon(k) {
    const x = [128, 378, 627, 880, 1127][k % 5],
      y = [122, 367, 608, 848, 1092][Math.floor(k / 5)];
    return (
      '<i aria-hidden="true" class="art144 itile" style="--ix:' +
      ((x - 120) / 1014) * 100 +
      "%;--iy:" +
      ((y - 120) / 1014) * 100 +
      '%"></i>'
    );
  }
  function menu() {
    return Aurora145.menu();
  }
  function open() {}
  const views = {
    potion: [
      ["gold146", "すべて"],
      ["cure146", "回復"],
      ["buff146", "強化・補助"],
      ["foe146", "戦闘道具"],
    ],
    trade: [
      ["swap", "物々交換"],
      ["counter145", "素材・魔石を売る"],
      ["supplies14", "素材商へ"],
    ],
    supplies14: [
      ["ore", "鍛造素材"],
      ["mat", "地域素材"],
      ["trade", "交易所へ"],
      ["forge", "魔石工房へ"],
    ],
    craft14: [["all", "全て"], ...grades.map((n, i) => [String(i), n])],
  };
  let current = {},
    cols = {},
    chosen = {};
  const wrap = (body, buttons) => '<div class="text141">' + body + '</div><div class="act141">' + buttons + "</div>";
  const fact = (l, r) => '<div class="fact141"><span>' + l + "</span><strong>" + r + "</strong></div>";
  function rows(tab) {
    const kinds = { cure146: ["heal", "mana"], buff146: ["buff"], foe146: ["foe"] };
    if (kinds[tab]) return rows("gold146").filter((x) => kinds[tab].includes(x.type));
    if (tab === "swap" || tab === "gold146")
      return (tab==="gold146"?[{
        k:"reset152",type:"buff",count:1,name:goods.reset152.name,art:Artwork.item(goods.reset152),tone:goods.reset152.color,
        n:money(goodPrice("reset152")),body:fact("所持数",(P.goods.reset152||0)+" 個")+fact("回収できるポイント",P.stats.reduce((s,n)=>s+n,0))+'<p class="story141">'+goods.reset152.text+'</p>',
        action:button("potionBuy146:reset152","1個購入　"+money(goodPrice("reset152")),"gold",P.gold<goodPrice("reset152"))
      }]:[]).concat(barter.map(([zone, need, id, count], k) => {
        const g = goods[id];
        if (tab === "gold146") {
          const cost = potionCost146(k);
          return {
            k,
            type: g.type,
            count,
            name: g.name + " ×" + count,
            art: Artwork.item(g),
            tone: g.color,
            n: money(cost),
            body:
              fact("所持数", (P.goods[id] || 0) + " 個") +
              fact(
                '<span class="need146">' + Artwork.mat(zone) + zones[zone].mat + "</span>",
                money(Atelier14.offer("mats", zone)) + " × " + need,
              ) +
              fact("セット価格", money(cost)) +
              '<p class="story141">' +
              g.text +
              "</p><small>素材の売値で換算。支払いはゴールドのみ。</small>",
            action: button("potionBuy146:" + k, count + "個購入　" + money(cost), "gold", P.gold < cost),
          };
        }
        return {
          k,
          name: g.name,
          art: Artwork.item(g),
          tone: g.color,
          n: "×" + count,
          body:
            fact("必要素材", '<span class="need146">' + Artwork.mat(zone) + zones[zone].mat + " ×" + need + "</span>") +
            fact("素材の所持数", P.mats[zone] || 0) +
            fact("ポーション屋の価格", money(potionCost146(k))) +
            fact("受取数", count + " 個") +
            '<p class="story141">' +
            g.text +
            "</p>" +
            fact("道具の所持数", P.goods[id] || 0),
          action: button("barter:" + k, "交換する", "gold", P.mats[zone] < need),
        };
      }));
    if (tab === "sell" || tab === "ore" || tab === "mat") {
      const ore = tab === "ore",
        type = ore ? "ore14" : "mats";
      return (
        ore ? Object.keys(Atelier14.materials).filter(k=>!Harvest156.exclusive(k)) : tab === "mat" ? P.echo9.areas : zones.map((z) => z.id).filter((i) => P.mats[i])
      ).map((i) => {
        const k = +i,
          n = P[type][i] || 0,
          cost = Atelier14.offer(type, k);
        return {
          k,
          name: ore ? Atelier14.materials[k] : zones[k].mat,
          art: ore ? Pack141.oreArt(k) : Artwork.mat(k),
          tone: ore ? colors[k >> 2] : zones[k].light,
          n: tab === "sell" ? "×" + n : cost * 2 + " G",
          body:
            fact("所持数", n + " 個") +
            fact("売値", money(cost)) +
            fact("買値", money(cost * 2)) +
            '<p class="story141">' +
            (ore
              ? (k % 4 === 1 ? "鉱晶サソリを倒すと30%の確率で入手。" : "地域の魔物から入手。") +
                " 鍛造に使う" +
                grades[k >> 2] +
                "素材です。"
              : zones[k].name + "の特産物。魔物を倒すと30%の確率で入手できます。") +
            "</p>",
          action:
            tab === "sell"
              ? button("mat:" + k, "全て売る　" + money(n * cost), "gold")
              : button("oreDeal14:" + type + ":" + k + ":b", "1個購入", "gold", P.gold < 2 * cost) +
                button("oreDeal14:" + type + ":" + k + ":s", "1個売却", "", !n),
        };
      });
    }
    return Pack141.recipes()
      .filter((v) => tab === "all" || v.r.rank === +tab)
      .map((v) => ({ ...v, k: v.key, n: "Lv." + v.r.lv, recipe: v }));
  }
  function draw(p) {
    const tabs = views[p],
      tab = current[p] ?? tabs[0][0],
      sec = p + "." + tab,
      n = cols[p] || 10,
      items = rows(tab),
      v = items.find((x) => String(x.k) === chosen[sec]) || items[0];
    const head =
      '<div class="top141"><div class="tabs141">' +
      tabs
        .map(([id, t]) =>
          button(views[id] || id === "forge" || id === "counter145" ? id : "baz144:tab:" + id, t, tab === id ? "chosen" : ""),
        )
        .join("") +
      '</div><span class="gold141">' +
      Artwork.coin +
      money(P.gold) +
      "</span></div>";
    const tool =
      '<div class="bar141"><b>' +
      items.length +
      (p === "potion" ? " セット" : " 種") +
      '</b><span class="tip141">' +
      (p === "craft14" ? "製法書は繰り返し使用可" : tab === "mat" ? "刻印を手にした地方から入荷" : "選んで詳細を表示") +
      '</span><div class="switch141">' +
      [6, 10].map((q) => button("baz144:col:" + q, q + "列", q === n ? "chosen" : "")).join("") +
      "</div></div>";
    const list = items
      .map(
        (x) =>
          '<button class="cell141' +
          (x === v ? " picked141" : "") +
          '" data-do="baz144:pick:' +
          x.k +
          '" aria-pressed="' +
          (x === v) +
          '" title="' +
          safeText(x.name) +
          '" aria-label="' +
          safeText(x.name) +
          " " +
          x.n +
          '" style="--accent:' +
          x.tone +
          '"><span class="pic141">' +
          x.art +
          (x.count ? '<em class="batch146">×' + x.count + "</em>" : "") +
          "</span>" +
          (n === 6 ? '<span class="label141">' + safeText(x.name) + "</span>" : "") +
          '<span class="amount141">' +
          x.n +
          "</span></button>",
      )
      .join("");
    const empty =
      p === "craft14"
        ? "該当する製法書がありません。村長の依頼や魔物討伐で手に入ります。"
        : tab === "mat"
          ? "その地方の魔物を倒して刻印を集めましょう。"
          : "売る素材がありません。魔物を倒して集めましょう。";
    const extra =
      p === "craft14"
        ? '<div class="foot141">' +
          button("supplies14", "素材の売買") +
          button("anvil", "修理") +
          (online ? button("sales14", "製法書の競売") : "") +
          "</div>"
        : "";
    const detail = !v
      ? wrap(empty, button("log", "依頼帳へ"))
      : v.recipe
        ? Pack141.recipeInfo(v.recipe)
        : wrap(
            '<div class="headline141">' +
              v.art +
              "<div><small>" +
              (p === "potion" ? "ポーション屋　／　1セット" : tabs.find((x) => x[0] === tab)[1]) +
              "</small><strong>" +
              safeText(v.name) +
              "</strong></div></div>" +
              v.body,
            v.action,
          );
    return (
      '<div class="pack141 store142in">' +
      head +
      '<div class="body141"><div class="list141">' +
      tool +
      '<div class="pack-grid c' +
      n +
      '" style="--cols:' +
      n +
      '">' +
      (list || '<div class="blank141">' + empty + "</div>") +
      "</div>" +
      extra +
      '</div><section class="side141" aria-live="polite">' +
      detail +
      "</section></div></div>"
    );
  }
  deeds.baz144 = (act, k) => {
    if (act === "col") cols[page] = +k;
    if (act === "pick") chosen[page + "." + (current[page] ?? views[page][0][0])] = k;
    if (act === "tab") current[page] = k;
    show(page, act !== "tab");
    return true;
  };
  return { icon, menu, draw, open };
})();
