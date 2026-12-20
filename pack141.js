"use strict";
// 装備の所持位置と、並べ替えた画面上の順番を区別する。選択中の装備は現物で追跡。
const Pack141 = (() => {
  const bagTabs = [
    ["gear", "装備"],
    ["goods", "道具"],
    ["mats", "素材"],
    ["stones", "魔石"],
    ["tomes", "魔導書"],
    ["recipes", "製法書"],
  ];
  const supplyTabs = [
    ["all", "すべて"],
    ["heal", "回復"],
    ["mana", "魔力"],
    ["food", "食料"],
    ["buff", "強化"],
    ["foe", "妨害"],
    ["special","特殊"],
    ["counter145", "素材売却"],
  ];
  const types = Object.fromEntries(supplyTabs);
  const shortcuts = { hp: "Z", mp: "X", food: "C", tool: "V" };
  const num = (n) => n.toLocaleString("ja-JP");
  const state = { cols: {}, picked: {}, gear: null, worn: null, looks: false };
  const clearPreview = () => {
    state.looks = false;
    view2.trial = null;
  };
  function focusWorn(i) {
    state.worn = +i;
    state.gear = null;
    clearPreview();
  }
  function focusGear(g) {
    state.gear = g;
    state.worn = null;
    clearPreview();
  }
  function quick(k) {
    view2.bag = "goods";
    state.cols.goods = 6;
    const first = Object.values(goods).find((g) => Belt.slotOf(g) === k && P.goods[g.id] > 0);
    state.picked.goods = first ? "goods." + first.id : "";
    show("bag");
  }
  const tinyIcon = (shape, tone) =>
    '<i aria-hidden="true" class="itile emblem141" style="--edge7:' +
    tone +
    ";color:" +
    tone +
    '"><svg viewBox="0 0 48 48" fill="currentColor" stroke="currentColor" stroke-linejoin="round">' +
    shape +
    "</svg></i>";
  const emblems = [
    '<path d="M10 7 18 11Q24 16 31 11L38 7 43 15Q31 24 40 35L31 42Q24 36 17 42L8 35Q17 24 5 15Z" fill-opacity=".55"/><path fill="none" stroke="#ffefc7" stroke-width="1.5" stroke-dasharray="3 2" d="M12 13Q24 23 36 13 M14 19Q20 26 14 33L18 37Q24 33 30 37L34 33Q28 26 34 19"/>',
    '<path d="M4 30 12 19 17 20 24 7 33 12 34 20 42 24 40 36 24 42 9 37Z" fill-opacity=".43"/><path d="M12 19 19 31 33 12 27 29 42 24 24 41Z" fill-opacity=".88"/><path d="M16 24 24 7 33 12 23 13Z" fill="#fff6d8"/>',
    '<path d="M12 11 22 5 41 31 29 40Z" fill-opacity=".42"/><path fill="none" stroke-width="4" d="M11 17 27 9M13 21 30 13M16 25 33 17M19 29 35 21M22 33 38 25M25 37 41 29"/><path fill="none" stroke="#ffe9b3" stroke-width="2" d="M8 13 24 4M26 43 44 32M12 20Q3 37 17 38L19 42"/>',
    '<path d="M8 38Q31 30 35 5Q45 24 24 44Z" fill-opacity=".58"/><path fill="none" stroke-width="3" d="M11 37 22 44M18 33 27 39M24 29 32 34M29 24 36 28"/><path d="M33 12 36 4 38 13 34 22Z" fill="#fff"/>',
    '<path d="M24 3 43 14 43 34 24 45 5 34 5 14Z" fill-opacity=".2" stroke-width="2"/><path d="M24 6 29 19 40 24 29 29 24 42 19 29 8 24 19 19Z"/><path d="M24 15 30 24 24 33 18 24Z" fill="#17263a"/>',
  ];
  const makeGear = (g, i, worn = false) => ({
    kind: "gear",
    g,
    key: (worn ? "e" : "i") + i,
    i,
    worn,
    name: g.name + (g.plus ? " ＋" + g.plus : ""),
    art: Artwork.gear(g),
    tone: colors[g.rank],
  });
  function list(cat, shop) {
    const out = [];
    if (cat === "gear") return Armory.list().map(([g, i]) => makeGear(g, i));
    if (cat === "goods") {
      if(shop?["all","special"].includes(view2.shop):Expanse144.charges()>0)out.push({kind:"bell",key:0,name:"再臨の鐘",art:Bazaar144.icon(20),tone:"#ffd594",n:Expanse144.charges()});
      for (let g of Object.values(goods)) {
        let n = P.goods[g.id] || 0;
        if (shop ? view2.shop !== "all" && view2.shop !== g.type : !n) continue;
        out.push({ kind: "goods", key: g.id, n, g, tone: g.color, art: Artwork.item(g), name: g.name });
      }
    } else if (cat === "stones") {
      FieldCore.tiers.forEach((s, i) => {
        if (P.stones[i])
          out.push({ kind: "stones", key: i, n: P.stones[i], name: s.name, tone: s.color, art: Forge.icon(i), s });
      });
    } else if (cat === "mats") {
      for (let [i, n] of P.mats.entries())
        if (n) out.push({ kind: "mats", key: i, n, name: zones[i].mat, art: Artwork.mat(i), tone: "#b0e1d3" });
      if (!shop) {
        for (let [i, n] of Object.entries(P.ore14))
          if (n > 0 && Atelier14.materials[i]) {
            const tone = colors[i >> 2];
            out.push({ kind: "ore14", key: i, n, name: Atelier14.materials[i], tone, art: tinyIcon(emblems[i % 4], tone) });
          }
        for (let [i, n] of P.tokens12.entries())
          if (n > 0) {
            const tone = "#" + rims12[i].gem.toString(16).padStart(6, "0");
            out.push({ kind: "tokens12", key: i, n, name: rims12[i].name + "の印", tone, art: tinyIcon(emblems[4], tone) });
          }
      }
    } else if (cat === "tomes") {
      for (let [key, n] of Object.entries(P.tomes)) {
        const t = tomes[key];
        if (t && n > 0) out.push({ kind: "tomes", key, n, name: t.name, art: tomeIcon(t), tone: tomeRanks[t.rank].color, t });
      }
      out.sort((a, b) => b.t.rank - a.t.rank || a.t.lv - b.t.lv);
    } else if (cat === "recipes") {
      for (let [key, n] of Object.entries(P.rec14)) {
        const r = Atelier14.recipes[key];
        if (!r || !n) continue;
        out.push({
          kind: "rec14",
          key,
          n,
          name: r.name,
          r,
          tone: colors[r.rank],
          art: Artwork.gear({
            slot: Math.max(0, r.i - 10),
            wt: r.i < 10 ? r.i : 0,
            axe: r.i === 10,
            set: r.set?.id,
            rank: r.rank,
          }),
        });
      }
      out.sort((a, b) => b.r.rank - a.r.rank || b.r.lv - a.r.lv);
    }
    return out;
  }
  const ref = (v) => v.kind + "." + v.key;
  const badge = (g) => (P.belt13[Belt.slotOf(g)] === g.id ? shortcuts[Belt.slotOf(g)] : "");
  function tile(v, on, shop, wide) {
    let gear = v.kind === "gear",
      g = v.g,
      tag = "",
      note = "",
      klass = "";
    if (gear) {
      klass = " it13 r" + g.rank + (Temper.broken(g) ? " broke" : "");
      let d = fitScore(g) - fitScore(P.equip[g.slot]);
      tag = Temper.broken(g) ? "破" : !wearable(g) ? "×" : d >= 0.5 ? "▲" : d <= -0.5 ? "▼" : "";
      note = "Lv." + (g.grow ? P.lv : g.lv);
    } else {
      if (v.kind === "goods") tag = badge(g);
      if (v.t) tag = v.t.lore !== undefined ? "心" : elements[skills[v.t.skill].el] || "技";
      if (v.r) tag = "Lv." + v.r.lv;
      note = shop && v.kind === "goods" ? num(goodPrice(g.id)) + " G" : "×" + num(v.n);
    }
    if(v.kind==="bell")note=shop?"500 G":v.n+"回";
    const name = safeText(v.name);
    return (
      '<button type="button" class="cell141' +
      klass +
      (on ? " picked141" : "") +
      '" style="--accent:' +
      v.tone +
      '" data-do="inspect141:' +
      ref(v) +
      '" ' +
      (gear ? 'data-i="' + v.i + '" data-slot="' + g.slot + '" ' : "") +
      'aria-pressed="' +
      on +
      '" aria-label="' +
      name +
      "　" +
      note +
      '" title="' +
      name +
      '">' +
      '<span class="pic141">' +
      v.art +
      (tag ? '<em class="flag141 ' + (tag === "▼" || tag === "破" || tag === "×" ? "bad141" : "") + '">' + tag + "</em>" : "") +
      "</span>" +
      // v14.2: レベルや値段は絵に重ねず、絵の下に出す。
      (!wide ? '<span class="amount141">' + note + "</span>" : "") +
      (wide
        ? '<span class="label141' +
          (v.kind === "goods" && v.name.length >= 8 ? " long141" : "") +
          '">' +
          name +
          '</span><span class="sub141">' +
          note +
          "</span>"
        : "") +
      "</button>"
    );
  }
  function wornBar() {
    return (
      '<div class="equipped141">' +
      P.equip
        .map((g, i) => {
          let chosen = i === state.worn;
          return (
            '<button class="sl13 r' +
            g.rank +
            (chosen ? " on" : "") +
            (Temper.broken(g) ? " broke" : "") +
            '" data-worn="' +
            i +
            '" data-do="inspect141:gear.e' +
            i +
            '" aria-pressed="' +
            chosen +
            '" aria-label="装備中 ' +
            safeText(g.name) +
            '">' +
            Artwork.gear(g) +
            "<span>" +
            (i === 5 ? "装飾" : slotNames[i]) +
            '<i><u style="width:' +
            Math.round((100 * Temper.left(g)) / Temper.max(g)) +
            '%"></u></i></span></button>'
          );
        })
        .join("") +
      "</div>"
    );
  }
  const line = (n, v) => '<div class="fact141"><span>' + n + "</span><strong>" + v + "</strong></div>";
  const desc = (s) => '<p class="story141">' + s + "</p>";
  const wrap = (body, actions = "") =>
    '<div class="text141">' + body + "</div>" + (actions ? '<div class="act141">' + actions + "</div>" : "");
  function gearInfo(v) {
    const { g, i, worn } = v;
    const town = !!Temper.town();
    let outfit = state.looks || view2.trial;
    if (outfit)
      return wrap(
        mirror + Journey12.setStatus() + Smith.summary(),
        button("look141", "詳細に戻る") +
          (!worn
            ? button("equip:" + i, barred(g) || "装備する", "gold", !wearable(g))
            : button("best", "おまかせ装備", "gold")),
      );
    const compare = !worn && wearable(g) ? Armory.preview(() => (P.equip[g.slot] = g)) : null;
    const body =
      '<div class="gearinfo141">' +
      gearCard(g, !worn) +
      "</div>" +
      (compare ? '<div class="caption141">装備した場合</div><div class="cmp13">' + Armory.diff(A, compare) + "</div>" : "") +
      (worn
        ? desc(
            g.plain
              ? "初期装備です。ほかの装備に着替えると自動で外れます。"
              : "装備中です。売却や受け渡しの前に外してください。",
          )
        : "") +
      (Temper.broken(g) ? button("anvil", "修理の見積もり", "wide", !town) : "");
    let actions = worn
      ? (g.plain ? button("best", "おまかせ装備", "gold") : button("strip:" + i, "外す", "gold", P.items.length >= 60)) +
        button("look141", "装備姿・効果")
      : button("equip:" + i, barred(g) || "装備する", "gold", !wearable(g)) +
        tryButton("items." + i) +
        button("place14:" + i, "地面に置く") +
        button("sell:" + i, town ? "売却 " + num(sellPrice(g)) + " G" : "売却は町で", "", !town);
    return wrap(body, actions);
  }
  function info(v, shop, cat) {
    if (!v) {
      const reason = {
        goods: "道具屋で購入するか、魔物を倒すと手に入ります。",
        mats: "地域の魔物や鉱晶サソリを倒すと素材を入手できます。",
        stones: "魔物を倒すとレベルに合った魔石が手に入ります。",
        tomes: "書店や依頼で手に入ります。読むと技や心得を覚えます。",
        recipes: "村長の依頼や魔物討伐で手に入ります。",
      }[cat];
      return wrap(
        '<div class="caption141">入手方法</div>' +
          desc(shop ? "地域素材を手に入れると、ここで売却できます。" : reason || "一覧から装備を選択してください。"),
        shop
          ? button("supplies14", "素材の売買")
          : {
              goods: button("shop", "道具屋へ", "gold"),
              mats: button("supplies14", "素材の売買"),
              stones: button("forge", "魔石工房"),
              tomes: button("tomes", "書店へ"),
              recipes: button("craft14", "鍛造レシピ"),
            }[cat] || button("log", "依頼帳へ"),
      );
    }
    if(v.kind==="bell")return Expanse144.bell(shop);
    if (v.kind === "gear") return gearInfo(v);
    const { key, n, g, kind } = v;
    const town = !!Temper.town();
    const put = button("place14:-1:" + kind + ":" + key, "地面に置く");
    const title = (category) =>
      '<div class="headline141" style="--accent:' +
      v.tone +
      '">' +
      v.art +
      "<div><small>" +
      category +
      "</small><strong>" +
      safeText(v.name) +
      "</strong><span>所持　" +
      num(n) +
      (kind === "tomes" || kind === "rec14" ? " 冊" : " 個") +
      "</span></div></div>";
    if (kind === "goods") {
      const slot = Belt.slotOf(g),
        slotKey = shortcuts[slot],
        cost = goodPrice(key);
      const other = goods[P.belt13[slot]];
      const more = {
        heal: Z.abyss ? "深淵では回復量が半分になります。" : "使用後、次のHP薬まで5秒かかります。",
        mana: "魔力が満タンのときは回復の必要はありません。",
        food: "満腹度の上限は100です。",
        buff: "再使用すると効果時間が更新されます。",
        foe: g.v === "smoke" ? "周りに敵がいないときも使えます。" : "敵が近くにいるときに使えます。",
      };
      const body =
        title(types[g.type] + "　／　消耗品") +
        desc(g.text) +
        line(shop ? "1個 ／ 5個" : "店頭価格", (shop ? num(cost) + " ／ " + num(cost * 5) : num(cost)) + " G") +
        line("ショートカット " + slotKey, other?.name || "未設定") +
        desc(key==="xp145" ? (P.buffs.xp145>now()?"残り "+duration145(P.buffs.xp145-now()):"道具屋の「強化」で購入できます。") : more[g.type]);
      return wrap(
        body,
        shop
          ? button("good:" + key + ":1", "1個購入", "gold", P.gold < cost) +
              button("good:" + key + ":5", "5個購入", "", P.gold < 5 * cost) +
              Belt.button(key)
          : button("use1:" + key, "使う", "gold") + Belt.button(key) + put + button("shop", "道具屋へ", "", !town),
      );
    }
    if (kind === "tomes") {
      let t = v.t,
        why = tomeBarred(t);
      return wrap(
        '<div class="gearinfo141">' +
          tomeCard(t) +
          "</div>" +
          line("所持数", num(n) + " 冊") +
          desc("同じ魔導書をもう一度読むと、習得済みの技や心得を強化できます。"),
        button("read:" + key, why || "読む", "gold", !!why) +
          button("selltome:" + key, town ? "売却 " + num(tomeRanks[t.rank].sell) + " G" : "売却は町で", "", !town),
      );
    }
    if (kind === "stones") {
      const s = v.s;
      return wrap(
        title("魔石　／　Lv." + s.min + "〜" + s.max) +
          desc(
            "鍛造や強化、耐久の修理、転移陣に使えます。" +
              (key < 5 ? "4個で「" + FieldCore.tiers[key + 1].name + "」1個に合成できます。" : "最高等級の魔石です。"),
          ) +
          line("強化時の補正", "＋" + s.bonus + "%") +
          line("売値", s.price + " G") +
          line("買値", s.price * 2 + " G"),
        button("stone141:" + key, "魔石工房", "gold") + put,
      );
    }
    if (kind === "rec14") {
      const r = v.r;
      const recipe =
        title(grades[r.rank] + "　／　製法書") +
        desc(
          "Lv." +
            r.lv +
            (r.set ? "" : "〜") +
            " の" +
            (r.i <= 10 ? "武器" : slotNames[r.i - 10]) +
            "。製法書を持っていれば何度でも鍛造できます。",
        ) +
        line("鍛造費", num(r.cost) + " G") +
        r.needs.map(([k, q]) => line(Atelier14.materials[k], (P.ore14[k] || 0) + " / " + q)).join("") +
        (!r.set ? desc("さらに" + FieldCore.tiers[+key[1]].name + "6個、地域素材2個が必要です。") : "");
      return wrap(
        recipe,
        (r.set
          ? button("order14:" + key, town ? "鍛造依頼" : "鍛造は町で", "gold", !Atelier14.can(key))
          : button("pattern14:" + key, "魔石工房", "gold")) +
          put +
          (page==="craft14"?button("supplies14","素材の売買"):button("craft14","製法書一覧")) +
          (online ? button("sales14", "競売所") : ""),
      );
    }
    if (kind === "tokens12")
      return wrap(
        title("外縁　／　地域の印") + desc(rims12[key].name + "の魔物討伐や遺跡の発見で入手します。外縁の装備と交換できます。"),
        button("outer", "外縁の装備へ", "gold"),
      );
    const ore = kind === "ore14",
      cost = Atelier14.offer(kind, key);
    return wrap(
      title(ore ? grades[key >> 2] + "　／　鍛造素材" : "地域素材") +
        desc(
          ore&&key%4===1?"鉱晶サソリを倒すと30%の確率で入手。鍛造に使います。":ore
            ? "製法書に記された素材の一つです。Lv." + [1, 10, 25, 50, 80][key >> 2] + "以上の魔物が主な入手先です。"
            : zones[key].name + "の特産品。現地の魔物から30%で入手。魔石工房の鍛造や交易に使います。",
        ) +
        line("売値", cost + " G") +
        line("買値", cost * 2 + " G") + (shop?"":desc("交易所・武器屋・防具屋・道具屋でまとめて売却できます。")),
      shop
        ? button("mat:" + key, "全売却　" + num(cost * n) + " G", "gold")
        : button("supplies14", "素材の売買", "gold") + put + button("craft14", "鍛造レシピ"),
    );
  }

  let shown = [],
    section = "",
    activeCat = "";
  function menu(label, id, value, options) {
    return (
      '<select aria-label="' +
      label +
      '" data-pick141="' +
      id +
      '">' +
      options
        .map(([key, name]) => '<option value="' + key + '" ' + (key == value ? "selected" : "") + ">" + name + "</option>")
        .join("") +
      "</select>"
    );
  }
  function render(shop) {
    const tabs = shop ? supplyTabs : bagTabs,
      key = shop ? "shop" : "bag";
    if (!tabs.some(([id]) => id === view2[key])) view2[key] = tabs[0][0];
    const active = view2[key],
      cat = shop ? (active === "sell" ? "mats" : "goods") : active,
      gear = cat === "gear";
    activeCat = cat;
    section = shop ? "shop." + active : active;
    shown = list(cat, shop);
    // v14.2: 道具屋も横10列で開く。バッグの「道具」は名前が読める6列のまま。
    const cols = state.cols[section] ?? (!shop && cat === "goods" ? 6 : 10);
    let choice;
    if (gear) {
      choice =
        state.worn !== null
          ? makeGear(P.equip[state.worn], state.worn, true)
          : shown.find((v) => v.g === state.gear) || shown[0] || makeGear(P.equip[0], 0, true);
      state.worn = choice.worn ? choice.i : null;
      state.gear = choice.worn ? null : choice.g;
      if (view2.trial && view2.trial !== "items." + choice.i) clearPreview();
    } else {
      choice = shown.find((v) => ref(v) === state.picked[section]) || shown[0];
      if (choice) state.picked[section] = ref(choice);
    }
    let top =
      '<div class="top141"><div class="tabs141">' +
      tabs.map(([id, name]) => button("cat141:" + id, name, id === active ? "chosen" : "")).join("") +
      '</div><span class="gold141">' +
      Artwork.coin +
      num(P.gold) +
      " G</span></div>";
    const picker = gear
      ? menu("部位", "slot", view2.slot, [[-1, "全ての部位"], ...slotNames.map((s, i) => [i, s])]) +
        menu("並べ替え", "sort", view2.sort13 || "power", [
          ["power", "強さ順"],
          ["rank", "希少順"],
          ["new", "入手順"],
        ])
      : "";
    const count = gear ? P.items.length + " / 60" : shown.length + " 種";
    let toolbar =
      '<div class="bar141">' +
      picker +
      "<b>" +
      count +
      '</b><span class="tip141">選んで詳細を表示</span><div class="switch141">' +
      [6, 10].map((n) => button("cols141:" + n, n + "列", cols === n ? "chosen" : "")).join("") +
      "</div></div>";
    let cards = shown.map((v) => tile(v, v === choice, shop, cols === 6)).join("");
    if (shown.length) {
      cards += '<div aria-hidden="true" class="empty141"></div>'.repeat((cols - (shown.length % cols)) % cols);
    }
    const empty = {
      gear: view2.slot < 0 ? "手持ちの装備はありません" : "この部位の装備はありません",
      goods: "道具を持っていません",
      mats: "素材を持っていません",
      stones: "魔石を持っていません",
      recipes: "製法書を持っていません",
      tomes: "魔導書を持っていません",
    };
    let grid =
      '<div class="pack-grid c' +
      cols +
      '"' +
      ' style="--cols:' +
      cols +
      '">' +
      (cards ||
        '<div class="blank141">' +
          empty[cat] +
          "</div>" +
          '<div class="empty141 vacant141" aria-hidden="true"></div>'.repeat(cols)) +
      "</div>";
    let foot = "";
    if (gear)
      foot =
        '<div class="wear141"><span>装備中</span>' +
        button("best", "おまかせ装備") +
        button("craft14", "鍛造") +
        button("outer", "外縁") +
        button("place14", "受け渡し") +
        (online ? button("deals14", "交換" + (Exchange14.requests() ? " ●" : "")) : "") +
        "</div>" +
        wornBar();
    else if (!shop && online)
      foot = '<div class="foot141">' + button("deals14", "交換" + (Exchange14.requests() ? " ●" : "")) + "</div>";
    return (
      '<div class="pack141">' +
      top +
      '<div class="body141"><div class="list141 arm13-right">' +
      toolbar +
      grid +
      foot +
      '</div><section class="side141" aria-live="polite">' +
      info(choice, shop, cat) +
      "</section></div></div>"
    );
  }
  main.addEventListener("change", (e) => {
    const which = e.target.dataset.pick141,
      v = e.target.value;
    if (which === "slot") view2.slot = +v;
    else if (which === "sort") view2.sort13 = v;
    else return;
    focusGear(null);
    show("bag");
  });
  Object.assign(deeds, {
    cat141(id) {
      if(id==="counter145") {show(id);return true;}
      clearPreview();
      view2[page] = id;
      show(page);
      return true;
    },
    cols141(n) {
      state.cols[section] = +n === 6 ? 6 : 10;
      show(page, true);
      main.querySelector(".cell141.picked141")?.scrollIntoView({ block: "nearest" });
      return true;
    },
    inspect141(id) {
      // 大量の製法書を持つ場合でも、タップした時には右側と選択枠だけを更新。
      let v;
      if (/^gear\.e[0-5]$/.test(id)) {
        const i = +id.slice(-1);
        v = makeGear(P.equip[i], i, true);
        focusWorn(i);
      } else {
        v = shown.find((v) => ref(v) === id);
        if (!v) return true;
        if (v.kind === "gear") {
          if (P.items[v.i] !== v.g) {
            show(page, true);
            return true;
          }
          focusGear(v.g);
        } else {
          clearPreview();
          state.picked[section] = id;
        }
      }
      const clicked = main.querySelector('[data-do="inspect141:' + CSS.escape(id) + '"]');
      if (!clicked) {
        show(page, true);
        return true;
      }
      const selected = main.querySelector(".picked141, .equipped141 .on");
      selected?.classList.remove("on", "picked141");
      selected?.setAttribute("aria-pressed", "false");
      clicked.classList.add(v.worn ? "on" : "picked141");
      clicked.setAttribute("aria-pressed", "true");
      main.querySelector(".side141").innerHTML = info(v, page === "shop", activeCat);
      return true;
    },
    look141() {
      if (state.looks || view2.trial) clearPreview();
      else state.looks = true;
      show(page, true);
      return true;
    },
    stone141(k) {
      Forge.act9("t", k);
      Forge.act9("tab", "trade");
      show("forge");
      return true;
    },
  });
  return { render, quick, saleItems:()=>[...list("mats",false).filter(v=>v.kind!=="tokens12"),...list("stones",false)], focusGear, focusWorn, clearPreview,oreArt:k=>tinyIcon(emblems[k%4],colors[k>>2]),recipes:()=>list("recipes",false),recipeInfo:v=>info(v,false,"recipes") };
})();
