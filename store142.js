"use strict";
// v14.2: 鍛冶屋と魔導書店の売り買いを、バッグと同じ横10列の一覧にする。
// 右側に選んだ品の詳しい性能と、購入・試着・売却のボタンを出す。
// 売却の一覧には装備中の品も並べ、「装備中」の印を付ける（外すまでは売れない）。
const Store142 = (() => {
  const num = (n) => Math.round(n).toLocaleString("ja-JP");
  // マスの下に出す短い値段。1万を超えたら「2.7万」のように縮める。
  const short = (n) => (n >= 10000 ? (n >= 100000 ? Math.round(n / 10000) : Math.round(n / 1000) / 10) + "万" : num(n));
  const state = { cols: {}, pick: {} };
  const oldSmith = pages.smith,
    oldTomes = pages.tomes;
  const smithTabs = [
    ["mend", "修理"],
    ["lvup", "レベル上げ"],
    ["weapon", "武器"],
    ["armor", "防具"],
    ["jewel", "装飾"],
    ["sell", "売却"],
  ];
  const tomeTabs = [
    ["all", "すべて"],
    ["any", "どの職でも"],
    ["magic", "魔法系統"],
    ["own", "持っている書"],
  ];
  const wrap = (body, actions = "") =>
    '<div class="text141">' + body + "</div>" + (actions ? '<div class="act141">' + actions + "</div>" : "");
  const desc = (s) => '<p class="story141">' + s + "</p>";
  const line = (n, v) => '<div class="fact141"><span>' + n + "</span><strong>" + v + "</strong></div>";

  // ---- 並べる品 ----
  function smithItems(tab) {
    if (tab === "lvup") {
      // v14.7: 装備のレベル上げ。鍛冶屋では部位を問わず、装備中と鞄の装備を鍛え上げられる。
      const worn = P.equip.map((g, i) => ({ kind: "gear", key: "e" + i, g, i, worn: true, lvup: true })).filter((v) => !v.g.plain && !v.g.grow);
      const bag = P.items.map((g, i) => ({ kind: "gear", key: "i" + i, g, i, lvup: true })).filter((v) => !v.g.plain && !v.g.grow);
      return [...worn, ...bag];
    }
    if (tab === "sell") {
      // v14.6: その店が扱う部位だけを買い取る。
      const ok = Vendors145.slots();
      const worn = P.equip.map((g, i) => ({ kind: "gear", key: "e" + i, g, i, worn: true })).filter((v) => !v.g.plain && ok.includes(v.g.slot));
      const bag = P.items.map((g, i) => ({ kind: "gear", key: "i" + i, g, i })).filter((v) => ok.includes(v.g.slot));
      return [...worn, ...bag];
    }
    return stock().map((g, i) => ({ kind: "gear", key: "s" + i, g, i, buy: true }));
  }
  function tomeItems(tab) {
    if (tab === "own")
      return Object.keys(P.tomes)
        .filter((k) => tomes[k] && P.tomes[k] > 0)
        .map((k) => ({ kind: "tome", key: k, t: tomes[k], n: P.tomes[k] }))
        .sort((a, b) => b.t.rank - a.t.rank || a.t.lv - b.t.lv);
    return tomeShelf()
      .filter((t) => tab === "all" || (tab === "any" ? t.use === "any" : t.use === "magic"))
      .map((t) => ({ kind: "tome", key: t.key, t, buy: true }));
  }

  // ---- 1マス ----
  function tile(v, on, wide) {
    let art,
      tone,
      flag = "",
      bad = false,
      note = "",
      name,
      extra = "";
    if (v.kind === "gear") {
      const g = v.g;
      art = Artwork.gear(g);
      tone = colors[g.rank];
      name = g.name + (g.plus ? " ＋" + g.plus : "");
      if (v.worn) {
        flag = "装備中";
        extra = " worn142";
      } else if (v.lvup) {
        flag = Forge146.cost(g) ? (Forge146.can(g) ? "▲" : "") : "上限";
      } else {
        let d = fitScore(g) - fitScore(P.equip[g.slot]);
        flag = Temper.broken(g) ? "破" : !wearable(g) ? "×" : d >= 0.5 ? "▲" : d <= -0.5 ? "▼" : "";
        bad = flag === "破" || flag === "×" || flag === "▼";
      }
      if (v.buy) {
        let p = shopPrice(g);
        note = short(p) + " G";
        if (g.tag146 && g.tag146 !== "定番") extra += " tag146 t" + { 特産: "s", 逸品: "p", 銘品: "m" }[g.tag146];
        if (P.gold < p) extra += " poor142";
      } else note = v.lvup ? "Lv." + g.lv : short(sellPrice(g)) + " G";
      extra += " it13 r" + g.rank;
    } else {
      const t = v.t;
      art = tomeIcon(t);
      tone = tomeRanks[t.rank].color;
      name = t.name;
      flag = P.learned[t.skill] ? "★".repeat(P.learned[t.skill]) : "";
      if (v.buy) {
        note = short(tomePrice(t)) + " G";
        if (P.gold < tomePrice(t)) extra += " poor142";
      } else note = "×" + num(v.n);
    }
    const label = safeText(name);
    return (
      '<button type="button" class="cell141' +
      extra +
      (on ? " picked141" : "") +
      '" style="--accent:' +
      tone +
      '" data-do="pick142:' +
      v.key +
      '" aria-pressed="' +
      on +
      '" aria-label="' +
      label +
      (v.worn ? "（装備中）" : "") +
      "　" +
      note +
      '" title="' +
      label +
      '"><span class="pic141">' +
      art +
      (flag ? '<em class="flag141' + (bad ? " bad141" : "") + (v.worn ? " wornflag142" : "") + '">' + flag + "</em>" : "") +
      "</span>" +
      (wide ? '<span class="label141">' + label + "</span>" : "") +
      '<span class="amount141">' +
      note +
      "</span></button>"
    );
  }

  // ---- 右側の詳しい説明 ----
  function gearSide(v) {
    const g = v.g,
      i = v.i;
    if (v.lvup) return Forge146.side(v, wrap, line, desc, num);
    if (v.buy) {
      const p = shopPrice(g),
        trial = view2.trial === "stock." + i,
        cmp = wearable(g) ? Armory.preview(() => (P.equip[g.slot] = g)) : null;
      return wrap(
        (trial ? mirror : "") +
          '<div class="gearinfo141">' +
          gearCard(g, true) +
          "</div>" +
          (cmp ? '<div class="caption141">装備した場合</div><div class="cmp13">' + Armory.diff(A, cmp) + "</div>" : "") +
          line("値段", num(p) + " G") +
          (g.tag146 === "逸品"
            ? desc("至宝の逸品。伝説級・追加効果3つ・強化済みの最上級品です。とても高価ですが、長く使えます。")
            : g.tag146 === "特産"
              ? desc(Temper.town().name + "の特産シリーズ。魔物の素材で、今のレベル帯に合わせて仕立てた装備です。町ごとに並ぶシリーズが違います。")
              : g.artisan144
                ? desc(Temper.town().name + "の銘品。土地の属性に合わせた特別な細工が施されています。")
                : desc("町ごとに特産のシリーズが並びます。王都・鍛冶の町・外縁の港町には至宝の逸品も入荷します。")),
        button("buy:" + i, P.items.length >= BAG_MAX ? "鞄がいっぱい" : P.gold < p ? "ゴールドが足りない" : "購入 " + num(p) + " G", "gold", P.gold < p || P.items.length >= BAG_MAX) +
          tryButton("stock." + i),
      );
    }
    if (v.worn)
      return wrap(
        '<div class="wornbadge142">装備中</div><div class="gearinfo141">' +
          gearCard(g, false) +
          "</div>" +
          desc("いま身につけている装備です。売るときは、先に外して鞄に入れてください。") +
          line("売値", num(sellPrice(g)) + " G"),
        button("strip:" + i, P.items.length >= BAG_MAX ? "鞄がいっぱい" : "外す", "gold", P.items.length >= BAG_MAX) + button("bag", "バッグを開く"),
      );
    const precious = Temper.broken(g) || g.sig !== undefined || g.eclipse || g.plus;
    return wrap(
      '<div class="gearinfo141">' +
        gearCard(g, true) +
        "</div>" +
        line("売値", num(sellPrice(g)) + " G") +
        line("プレイヤー間の相場", Market146.range(Market146.gear(g))) +
        (precious ? desc("貴重な装備です。売却ボタンを2回押すと売れます。競売や取引のほうが高く売れます。") : ""),
      button("sell:" + i, view2.dump === "g" + i ? "もう一度押して売却" : "売却 " + num(sellPrice(g)) + " G", "gold") +
        (wearable(g) ? button("equip:" + i, "装備する") : ""),
    );
  }
  function tomeSide(v) {
    const t = v.t;
    if (v.buy) {
      const p = tomePrice(t);
      return wrap(
        '<div class="gearinfo141">' + tomeCard(t) + "</div>" + line("値段", num(p) + " G") + (P.tomes[t.key] ? line("所持", P.tomes[t.key] + " 冊") : ""),
        button("buytome:" + t.key, P.gold < p ? "ゴールドが足りない" : "購入 " + num(p) + " G", "gold", P.gold < p),
      );
    }
    const why = tomeBarred(t);
    return wrap(
      '<div class="gearinfo141">' + tomeCard(t) + "</div>" + line("所持", v.n + " 冊") + desc("同じ魔導書をもう一度読むと、★が上がって強くなります。"),
      button("read:" + t.key, why || "読む", "gold", !!why) + button("selltome:" + t.key, "売却 " + num(tomeRanks[t.rank].sell) + " G"),
    );
  }

  // ---- 画面 ----
  let shown = [];
  function frame(tabsHtml, toolbar, grid, side) {
    return (
      '<div class="pack141 store142in">' +
      '<div class="top141"><div class="tabs141">' +
      tabsHtml +
      '</div><span class="gold141">' +
      Artwork.coin +
      num(P.gold) +
      " G</span></div>" +
      (grid === null
        ? '<div class="text141 mend142">' + side + "</div>"
        : '<div class="body141"><div class="list141">' +
          toolbar +
          grid +
          '</div><section class="side141" aria-live="polite">' +
          side +
          "</section></div>") +
      "</div>"
    );
  }
  function gridOf(section, items, emptyText) {
    const cols = state.cols[section] ?? 10;
    let choice = items.find((v) => v.key === state.pick[section]) || items[0];
    if (choice) state.pick[section] = choice.key;
    let cards = items.map((v) => tile(v, v === choice, cols === 6)).join("");
    if (items.length) cards += '<div aria-hidden="true" class="empty141"></div>'.repeat((cols - (items.length % cols)) % cols);
    const grid =
      '<div class="pack-grid c' +
      cols +
      '" style="--cols:' +
      cols +
      '">' +
      (cards || '<div class="blank141">' + emptyText + "</div>" + '<div class="empty141 vacant141" aria-hidden="true"></div>'.repeat(cols)) +
      "</div>";
    return { grid, choice, cols };
  }
  const switcher = (cols) =>
    '<div class="switch141">' + [6, 10].map((n) => button("cols142:" + n, n + "列", cols === n ? "chosen" : "")).join("") + "</div>";
  function smith() {
    // v14.6: 鍛冶屋は武器と修理、防具屋は防具、宝飾店はアクセサリーだけを扱う。
    const mine = Vendors145.tabs();
    if (mine.length && !mine.includes(view2.smith)) view2.smith = mine.find((k) => k !== "mend") || mine[0];
    const tab = view2.smith || "weapon",
      tabsHtml =
        smithTabs.filter(([id]) => !mine.length || mine.includes(id)).map(([id, name]) => button("tab:smith:" + id, name, id === tab ? "chosen" : "")).join("") +
        (Vendors145.valid("counter145") ? button("counter145", "鍛造素材の買取") : "");
    if (tab === "mend") return frame(tabsHtml, "", null, Smith.list());
    const section = "smith." + tab;
    shown = smithItems(tab);
    const { grid, choice, cols } = gridOf(
      section,
      shown,
      tab === "sell" ? "この店で買い取れる装備はありません。" : tab === "lvup" ? "レベルを上げられる装備がありません（初期装備と、持ち主と一緒に育つ武器は対象外）。" : "この棚に品物はありません。",
    );
    let tools = "";
    if (tab === "weapon")
      tools =
        '<select aria-label="属性" data-pick142="el">' +
        elements.map((e, i) => '<option value="' + i + '" ' + (view2.el === i ? "selected" : "") + ">" + (i ? e + "属性" : "無属性") + "</option>").join("") +
        "</select>";
    if (tab === "sell") tools = button("dumpgear:0", "普通をまとめて売る") + button("dumpgear:1", "上質以下をまとめて売る");
    const count =
      tab === "sell" ? "買取 " + shown.length + " 品 ・ 鞄 " + P.items.length + " 個" : tab === "lvup" ? "上限 Lv." + Math.min(100, P.lv) + "（自分のレベルまで）" : shown.length + " 品";
    const toolbar =
      '<div class="bar141">' +
      tools +
      "<b>" +
      count +
      "</b>" +
      (tab === "sell"
        ? '<span class="tip141"><i class="wornkey142">装備中</i> は身につけている品</span>'
        : tab === "lvup"
          ? '<span class="tip141">▲ は今の魔石とゴールドで上げられる</span>'
          : '<span class="tip141">▲ は今の装備より強い</span>') +
      switcher(cols) +
      "</div>";
    const side = choice ? gearSide(choice) : wrap(desc(tab === "sell" ? "この店で買い取れる装備を持っていません。" : "品物がありません。"));
    return frame(tabsHtml, toolbar, grid, side);
  }
  function tomeShop() {
    const tab = view2.tome || "all",
      tabsHtml = tomeTabs.map(([id, name]) => button("tab:tome:" + id, name, id === tab ? "chosen" : "")).join("");
    const section = "tomes." + tab;
    shown = tomeItems(tab);
    const { grid, choice, cols } = gridOf(section, shown, tab === "own" ? "魔導書を持っていません。" : "この棚に書はありません。");
    const toolbar =
      '<div class="bar141"><b>' +
      shown.length +
      " 冊</b>" +
      '<span class="tip141">' +
      (tab === "own" ? "★ は覚えた段階" : "並ぶのは中級まで") +
      "</span>" +
      switcher(cols) +
      "</div>";
    const side = choice ? tomeSide(choice) : wrap(desc("上級と秘奥の書は、まれな戦利品か隠しクエストで手に入ります。"));
    return frame(tabsHtml, toolbar, grid, side);
  }
  pages.smith = () => {
    try {
      return smith();
    } catch (err) {
      Guard.note(err, "store142 smith");
      return oldSmith();
    }
  };
  pages.tomes = () => {
    try {
      return tomeShop();
    } catch (err) {
      Guard.note(err, "store142 tomes");
      return oldTomes();
    }
  };
  main.addEventListener("change", (e) => {
    if (e.target.dataset.pick142 !== "el") return;
    view2.el = +e.target.value;
    view2.trial = null;
    show(page, true);
  });
  Object.assign(deeds, {
    pick142(key) {
      const section = page === "tomes" ? "tomes." + (view2.tome || "all") : "smith." + (view2.smith || "weapon");
      if (state.pick[section] !== key) {
        state.pick[section] = key;
        view2.trial = null;
        view2.dump = null;
      }
      show(page, true);
      return true;
    },
    cols142(n) {
      const section = page === "tomes" ? "tomes." + (view2.tome || "all") : "smith." + (view2.smith || "weapon");
      state.cols[section] = +n === 6 ? 6 : 10;
      show(page, true);
      main.querySelector(".cell141.picked141")?.scrollIntoView({ block: "nearest" });
      return true;
    },
  });
  return { smithItems, tomeItems };
})();
