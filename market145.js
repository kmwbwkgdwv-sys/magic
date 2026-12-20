"use strict";
// バッグから作る共通の買取明細。表示位置ではなく品種とIDで数量を記録する。
const Counter145 = (() => {
  let session = -1,
    kind = "all",
    selected,
    quote = null,
    basket = new Map(),
    message = "";
  const gold = (n) => n.toLocaleString("ja-JP") + " G";
  const allOptions = [
    ["all", "すべて"],
    ["mats", "地域素材"],
    ["ore14", "鍛造素材"],
    ["stones", "魔石"],
    ["goods", "道具・食べ物"],
  ];
  // v14.6: 店ごとに買い取る品を分ける（Vendors145.takes）。
  const takes = () => Vendors145.takes();
  const options = () => {
    const t = takes(),
      list = allOptions.filter(([k]) => k === "all" || t.includes(k) || (k === "goods" && t.includes("food")));
    return list.length > 2 ? list : list.slice(1);
  };
  // 道具の買取額は、店の値段のもとになる基本額の半分。レベルで上がらない。
  const goodSell = (id) => (id === "xp145" ? 900 : Math.max(1, Math.floor(goods[id].base * 3.125 * 0.5)));
  const rows = () => {
    const t = takes(),
      out = Pack141.saleItems()
        .filter((v) => t.includes(v.kind))
        .map((v) => ({
          ...v,
          id: v.kind + "-" + v.key,
          price: v.s?.price ?? Atelier14.offer(v.kind, v.key),
        }));
    if (t.includes("goods") || t.includes("food"))
      for (const g of Object.values(goods)) {
        const n = P.goods[g.id] || 0;
        if (n > 0 && (t.includes("goods") || g.type === "food"))
          out.push({ kind: "goods", key: g.id, id: "goods-" + g.id, n, name: g.name, tone: g.color, art: Artwork.item(g), price: goodSell(g.id) });
      }
    return out;
  };
  function summary(all) {
    const lines = all.filter((v) => basket.get(v.id) > 0).map((v) => ({ ...v, count: basket.get(v.id) }));
    const valid = lines.length === basket.size && lines.every((v) => Number.isSafeInteger(v.count) && v.n >= v.count);
    return {
      valid,
      lines,
      sum: lines.reduce((a, v) => a + v.count * v.price, 0),
      n: lines.reduce((a, v) => a + v.count, 0),
    };
  }
  const ctrl = (key, txt, disabled = false, g = false) => button("sale145:" + key, txt, g ? "gold" : "", disabled);
  function draw() {
    if (session !== Vendors145.serial) {
      session = Vendors145.serial;
      kind = options()[0]?.[0] || "all";
      basket.clear();
      selected = null;
      quote = null;
      message = "";
    }
    const all = rows(),
      list = all.filter((v) => kind === "all" || v.kind === kind),
      focus = list.find((v) => v.id === selected) || list[0];
    selected = focus?.id;
    const { lines, sum, n, valid } = summary(all);
    const cards = list
      .map(
        (v) =>
          `<button type="button" class="cell141 ${selected === v.id ? "picked141" : ""}" data-do="sale145:pick:${v.id}" style="--accent:${v.tone}" ${quote ? "disabled" : ""}><span class="pic141">${v.art}${basket.get(v.id) ? '<em class="flag141">✓ ' + basket.get(v.id) + "</em>" : ""}</span><span class="label141">${safeText(v.name)}</span><span class="sub141">所持 ${v.n}</span></button>`,
      )
      .join("");
    let body = "",
      actions = "";
    if (quote) {
      body =
        "<strong>売却内容の確認</strong>" +
        lines
          .map(
            (v) =>
              `<div class="fact141"><span>${safeText(v.name)} ×${v.count}</span><b>${gold(v.price * v.count)}</b></div>`,
          )
          .join("");
      actions = ctrl("cancel", "変更する") + ctrl("sell", gold(sum) + " で売却", !valid, true);
    } else if (focus) {
      const v = focus,
        q = basket.get(selected) || 0;
      body = `<div class="headline141">${v.art}<strong>${safeText(v.name)}</strong></div><div class="fact141"><span>所持数 ${v.n} 個</span><b>単価 ${gold(v.price)}</b></div>
        <div class="qty145">${ctrl("minus", "−", !q)}<b>${q}</b>${ctrl("plus", "＋", q === v.n)}${ctrl("max", "全数", q === v.n)}</div>`;
      actions = ctrl("reset", "選択解除", !n) + ctrl("review", "売却確認 · " + gold(sum), !n || !valid, true);
    }
    if (!quote && !focus && n)
      actions = ctrl("reset", "選択解除") + ctrl("review", "売却確認 · " + gold(sum), !valid, true);
    return `<div class="pack141 store142in"><div class="top141"><div class="tabs141">${options().map(([k, title]) => button("sale145:filter:" + k, title, k === kind ? "chosen" : "", !!quote)).join("")}</div><span class="gold141">${Artwork.coin}${gold(P.gold)}</span></div>
      <div class="body141"><div class="list141"><div class="bar141"><span>${message || "売りたい品を選択"}</span>${ctrl("all", "表示中を全選択", !list.length || !!quote)}</div>
      <div class="pack-grid c6" style="--cols:6">${cards || '<div class="blank141">この店で買い取れる品を持っていません。</div>'}</div></div>
      <section class="side141"><div class="text141">${body}<div class="fact141"><span>${lines.length} 種類 ・ ${n} 個</span><strong>${gold(sum)}</strong></div></div><div class="act141">${actions}</div></section></div></div>`;
  }
  function act(op, id) {
    if (page !== "counter145" || session !== Vendors145.serial || !Vendors145.valid("counter145")) return true;
    const all = rows(),
      { lines, sum, n, valid } = summary(all);
    const stamp = JSON.stringify(lines.map((v) => [v.id, v.count, v.price]));
    message = "";
    if (quote) {
      if (op === "sell" && valid && stamp === quote && n > 0) {
        for (const v of lines) P[v.kind][v.key] -= v.count;
        P.gold += sum;
        message = n + "個を " + gold(sum) + " で売却";
        basket.clear();
        sound("coin");
        save();
        updateHUD();
      } else if (op !== "cancel") {
        basket.clear();
        message = "所持数を確認してください";
      }
      quote = null;
    } else if (op === "filter") {
      kind = id;
      selected = null;
    } else if (op === "reset") basket.clear();
    else if (op === "all") {
      for (const v of all) if (kind === "all" || kind === v.kind) basket.set(v.id, v.n);
    } else if (op === "review" && n && valid) quote = stamp;
    else {
      const v = all.find((v) => v.id === (op === "pick" ? id : selected));
      if (v) {
        selected = v.id;
        const old = basket.get(v.id) || 0;
        const q = op === "max" ? v.n : op === "pick" ? old || 1 : clamp(old + (op === "plus" ? 1 : -1), 0, v.n);
        if (q) basket.set(v.id, q);
        else basket.delete(v.id);
      }
    }
    show("counter145", op !== "filter");
    return true;
  }
  Object.defineProperty(headings, "counter145", {
    configurable: true,
    enumerable: true,
    get: () => ({ trade: "素材・魔石の買取", smith: "鍛造素材の買取", shop: "道具の買取", kitchen: "食べ物の買取", tavern: "食べ物の買取" })[Vendors145.current()?.shop] || "買取",
  });
  pages.counter145 = draw;
  deeds.sale145 = act;
  return { draw };
})();
// 画面の表示後に移動・復活・閉店した場合も、実行直前に同じ売り場を再照合。
for (const [key, action] of Object.entries(deeds)) {
  if (typeof action !== "function" || (key !== "change14" && key !== "serve" && Vendors145.valid(key))) continue;
  deeds[key] = function (...args) {
    if (!Vendors145.valid(key, ...args)) {
      toast("店員に話しかけてください");
      return true;
    }
    return action.apply(this, args);
  };
}
