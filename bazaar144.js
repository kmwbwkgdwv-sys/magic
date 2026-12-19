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
    const cards = [
      ["bag", "バッグ・装備", 0],
      ["log", "依頼帳", 1, Object.keys(P.tasks).length],
      ["map", "全体マップ", 2],
      ["status", "ステータス", 3, P.ap ? "＋" + P.ap : ""],
      ["skill", "スキル", 4, P.sp ? P.sp + " SP" : ""],
      ["towns", "町と転移陣", 5],
      ["book", "転職の書", 6, P.books.length],
      ["tree", "職業図鑑", 16],
      ["pets13", "仲間の魔物", 8, P.pets13.length],
      ["craft14", "製法書・鍛造", 10],
      ["forge", "魔石工房", 11],
      ["anvil", "鍛冶屋・修理", 12],
      ["trade", "交易所", 13],
      ["outer", "外縁の探索", 14],
      ["echoes", P.echo9.areas.length ? "星の残響" : "？？？", 15],
      ["shop", "道具屋", 0],
      ["smith", "装備店", 7],
      ["tomes", "魔導書店", 18],
      ...(online
        ? [
            ["auction", "競売所", 22],
            ["crew13", "パーティー", 9],
            ["social14", "交流・順位", 19],
          ]
        : []),
      ["supplies14", "素材商", 21],
      ["guide", "冒険の手引き", 23],
      ["settings", "設定・感度", 17],
    ];
    const xp = P.lv === 100 ? "MAX" : P.xp + " / " + xpNeed() + " EXP";
    const left = P.lv === 100 ? "" : "　同Lv あと約" + Math.ceil((xpNeed() - P.xp) / personalXp141(unitXp14(P.lv))) + "体";
    return (
      '<div class="stats144"><b>Lv.' +
      P.lv +
      "　" +
      jobName() +
      "</b><span>" +
      xp +
      left +
      "</span><b>" +
      money(P.gold) +
      "</b></div>" +
      '<div class="xp144"><i style="width:' +
      (P.lv === 100 ? 100 : (P.xp * 100) / xpNeed()) +
      '%"></i></div>' +
      '<div class="menu144">' +
      cards
        .map(([id, label, k, badge]) =>
          button(
            ["shop", "smith", "tomes", "trade", "supplies14"].includes(id) ? "visit144:" + id : id,
            icon(k) + "<span>" + label + "</span>" + (badge ? "<em>" + badge + "</em>" : "") + "<u>›</u>",
          ),
        )
        .join("") +
      "</div>" +
      '<div class="footer144"><div><p class="safety144">' +
      Smith.risk() +
      "</p>" +
      sub(
        online
          ? "ワールド " + safeText(room) + " ・ " + (activePeers().length + 1) + "/8人　オンライン中は時間が進みます。"
          : "ソロ ・ 自動保存　メニュー中は時間が止まります。",
      ) +
      "</div>" +
      '<button type="button" data-do="scroll144" class="more144" hidden>続きを見る ↓</button>' +
      button("leave", "保存してタイトルに戻る") +
      "</div>"
    );
  }
  // 端末の安全領域とフッターを引いた残りの高さで、必ず行の区切りまで表示。
  function fitMenu() {
    const list = document.querySelector(".menu144");
    if (!list || list.clientHeight <= 0) return;
    const next = document.querySelector(".more144"),
      gap = parseFloat(getComputedStyle(list).rowGap);
    const h = list.clientHeight,
      count = Math.ceil(list.childElementCount / 3),
      compact = innerHeight <= 550;
    const n = clamp(Math.floor((h + gap) / ((compact ? 43 : 59) + gap)), 1, count);
    list.style.gridAutoRows = (h - (n - 1) * gap) / n + "px";
    next.hidden = n >= count;
    const sync = () => {
      next.textContent = list.scrollTop + h >= list.scrollHeight - 2 ? "上に戻る ↑" : "続きを見る ↓";
    };
    sync();
    list.onscroll = sync;
  }
  const sizing = window.ResizeObserver && new ResizeObserver(fitMenu);
  function open() {
    sizing?.disconnect();
    const list = document.querySelector(".menu144");
    if (!list) return;
    sizing?.observe(list);
    fitMenu();
  }
  deeds.scroll144 = () => {
    const list = document.querySelector(".menu144");
    if (list)
      list.scrollTop = list.scrollTop + list.clientHeight >= list.scrollHeight - 2 ? 0 : list.scrollTop + list.clientHeight;
    return true;
  };
  const views = {
    trade: [
      ["swap", "物々交換"],
      ["sell", "地域素材を売る"],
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
    if (tab === "swap")
      return barter.map(([zone, need, id, count], k) => {
        const g = goods[id];
        return {
          k,
          name: g.name,
          art: Artwork.item(g),
          tone: g.color,
          n: "×" + count,
          body:
            fact("必要素材", zones[zone].mat + " ×" + need) +
            fact("素材の所持数", P.mats[zone] || 0) +
            fact("受取数", count + " 個") +
            '<p class="story141">' +
            g.text +
            "</p>" +
            fact("道具の所持数", P.goods[id] || 0),
          action: button("barter:" + k, "交換する", "gold", P.mats[zone] < need),
        };
      });
    if (tab === "sell" || tab === "ore" || tab === "mat") {
      const ore = tab === "ore",
        type = ore ? "ore14" : "mats";
      return (
        ore
          ? Object.keys(Atelier14.materials)
          : tab === "mat"
            ? P.echo9.areas
            : zones.map((z) => z.id).filter((i) => P.mats[i])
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
        .map(([id, t]) => button(views[id] || id === "forge" ? id : "baz144:tab:" + id, t, tab === id ? "chosen" : ""))
        .join("") +
      '</div><span class="gold141">' +
      Artwork.coin +
      money(P.gold) +
      "</span></div>";
    const tool =
      '<div class="bar141"><b>' +
      items.length +
      ' 種</b><span class="tip141">' +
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
              tabs.find((x) => x[0] === tab)[1] +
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
  deeds.visit144 = (p) => {
    const t = Temper.town();
    if (t) view2.town = t.id;
    if (p === "shop") view2.shop = "all";
    if (p === "tomes") view2.tome = "all";
    if (p === "smith") view2.smith = "weapon";
    show(p);
    return true;
  };
  return { icon, menu, draw, open };
})();
