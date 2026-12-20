"use strict";
// v14.6: 店の名前の見出し（鍛冶屋・防具屋・宝飾店で同じ画面を使い分ける）。
Object.defineProperty(headings, "smith", {
  configurable: true,
  enumerable: true,
  get: () => ({ smith: "鍛冶屋", armor: "防具屋", jewel: "宝飾店" })[Vendors145.current()?.shop] || "鍛冶屋",
});

// v14.6: 技の枠・奥義・秘伝・道具ボタンを1つの画面でまとめてセットする。
// 左で枠を選び、右の一覧から入れるものを押すだけ。
const Kit146 = (() => {
  const st = { at: "s0" };
  const beltKeys = [
    ["hp", "Z", "回復"],
    ["mp", "X", "魔力"],
    ["food", "C", "食事"],
    ["tool", "V", "戦闘・強化"],
  ];
  const learned = () =>
    Object.keys(P.learned)
      .map(Number)
      .map((id) => skills[id])
      .filter((s) => s && P.learned[s.id] > 0);
  function slotName(at) {
    if (at[0] === "s") return "枠" + (+at[1] + 1);
    if (at === "u") return "奥義";
    if (at[0] === "l") return "秘伝" + (+at[1] + 1);
    const b = beltKeys.find(([k]) => "b" + k === at);
    return b ? b[1] + "　" + b[2] : "";
  }
  function current(at) {
    if (at[0] === "s") return P.slots[+at[1]];
    if (at === "u") return P.ult;
    if (at[0] === "l") return P.lore[+at[1]] ?? null;
    return P.belt13?.[at.slice(1)] ?? null;
  }
  const label = (at) => {
    const v = current(at);
    if (v === null || v === undefined) return "空き";
    return at[0] === "b" ? goods[v]?.name || "空き" : skills[v]?.name || "空き";
  };
  function choices(at) {
    if (at[0] === "s") return learned().filter((s) => s.type === "skill" && canUse(s));
    if (at === "u") return learned().filter((s) => s.type === "ult" && canUse(s));
    if (at[0] === "l") return learned().filter((s) => s.type === "passive" && s.tome !== undefined && canUse(s));
    const k = at.slice(1);
    return Object.values(goods).filter((g) => Belt.slotOf(g) === k && ((P.goods[g.id] || 0) > 0 || P.belt13?.[k] === g.id));
  }
  function where(id) {
    const i = P.slots.indexOf(id);
    if (i >= 0) return "枠" + (i + 1);
    if (P.ult === id) return "奥義";
    const j = P.lore.indexOf(id);
    if (j >= 0) return "秘伝" + (j + 1);
    return "";
  }
  function draw() {
    const valid = (at) => at[0] !== "l" || +at[1] < loreSlots();
    if (!valid(st.at)) st.at = "s0";
    const slotBtn = (at) =>
      button("kit146:" + at, "<small>" + slotName(at) + "</small>" + safeText(label(at)), (st.at === at ? "chosen " : "") + (current(at) == null ? "empty146" : ""));
    const left =
      '<div class="kitcol146"><b>技</b><div class="kitrow146">' +
      [0, 1, 2, 3].map((i) => slotBtn("s" + i)).join("") +
      slotBtn("u") +
      "</div><b>秘伝（心得）</b><div class=\"kitrow146\">" +
      Array.from({ length: loreSlots() }, (_, i) => slotBtn("l" + i)).join("") +
      '</div><b>道具ボタン</b><div class="kitrow146">' +
      beltKeys.map(([k]) => slotBtn("b" + k)).join("") +
      "</div></div>";
    const list = choices(st.at),
      isBelt = st.at[0] === "b",
      now2 = current(st.at);
    const cards = list
      .map((v) => {
        if (isBelt)
          return button(
            "kitset146:" + v.id,
            Artwork.item(v) + "<span>" + safeText(v.name) + "</span><small>×" + (P.goods[v.id] || 0) + "</small>",
            "pick146" + (now2 === v.id ? " chosen" : ""),
          );
        const w = where(v.id);
        return button(
          "kitset146:" + v.id,
          (v.type === "passive" ? "<strong>◇</strong>" : '<strong style="color:' + elementColors[v.el] + '">' + skillArt(v) + "</strong>") +
            "<span>" +
            safeText(v.name) +
            "</span><small>" +
            "★".repeat(P.learned[v.id] || 0) +
            (w ? " " + w : "") +
            "</small>",
          "pick146" + (now2 === v.id ? " chosen" : ""),
        );
      })
      .join("");
    const empty = isBelt
      ? "この枠に入る道具を持っていません。道具屋で買えます。"
      : st.at[0] === "l"
        ? "秘伝に入れられる心得（魔導書で覚えたもの）がありません。"
        : "この枠に入れられる技をまだ覚えていません。スキル画面で SP を使って習得してください。";
    return (
      '<div class="pack141 store142in kit146page"><div class="top141"><div class="head146"><b>技と道具のセット</b><small>左で枠を選び、右の一覧から入れるものを押す</small></div>' +
      button("skill", "スキル画面へ") +
      '</div><div class="body141">' +
      left +
      '<section class="side141 kitpick146"><div class="bar141"><b>「' +
      slotName(st.at) +
      "」に入れる</b>" +
      button("kitclear146", "外す", "", now2 == null) +
      '</div><div class="kitgrid146">' +
      (cards || '<p class="story141">' + empty + "</p>") +
      "</div></section></div></div>"
    );
  }
  function set(id) {
    const at = st.at;
    if (at[0] === "b") {
      const k = at.slice(1);
      if (!goods[id] || Belt.slotOf(goods[id]) !== k) return;
      P.belt13 ??= { hp: null, mp: null, food: null, tool: null };
      P.belt13[k] = id;
      return;
    }
    id = +id;
    const s = skills[id];
    if (!s || !P.learned[id] || !choices(at).includes(s)) return;
    if (at[0] === "s") {
      const i = +at[1],
        old = P.slots.indexOf(id);
      if (old >= 0) P.slots[old] = P.slots[i];
      P.slots[i] = id;
      // 次の空いている技の枠へ進む。
      const next = P.slots.indexOf(null);
      if (next >= 0) st.at = "s" + next;
    } else if (at === "u") P.ult = id;
    else {
      const i = +at[1],
        old = P.lore.indexOf(id);
      if (old >= 0) P.lore[old] = P.lore[i] ?? null;
      P.lore[i] = id;
    }
    refresh();
  }
  function clear() {
    const at = st.at;
    if (at[0] === "s") P.slots[+at[1]] = null;
    else if (at === "u") P.ult = null;
    else if (at[0] === "l") P.lore[+at[1]] = null;
    else if (P.belt13) P.belt13[at.slice(1)] = null;
    refresh();
  }
  headings.kit146 = "技と道具のセット";
  pages.kit146 = draw;
  Object.assign(deeds, {
    kit146: (at) => {
      if (typeof at !== "string") {
        show("kit146");
        return true;
      }
      st.at = at;
      show("kit146", true);
      return true;
    },
    kitgo146: (at) => {
      st.at = at;
      show("kit146");
      return true;
    },
    kitset146: (id) => set(id),
    kitclear146: () => clear(),
  });
  return { open: (at) => ((st.at = at), show("kit146")), draw };
})();

// v14.6: アプリを切り替えたり閉じたりした瞬間にも保存する（直前の数秒が巻き戻らないように）。
(() => {
  let last = 0;
  const flush = () => {
    if (!P || typeof exiting !== "undefined" && exiting) return;
    const t = Date.now();
    if (t - last < 800) return;
    last = t;
    try {
      if (online) {
        if (connected) saveNow();
      } else save();
    } catch (e) {
      console.warn(e);
    }
  };
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  window.addEventListener("pagehide", flush);
})();

// v14.6: 設定は項目ごとのタブに分け、下にスクロールしなくても操作できるようにする。
(() => {
  const base = pages.settings;
  let tab = 0;
  pages.settings = () => {
    const html = base(),
      parts = html.split("<h3>").filter((x) => x.trim()),
      list = parts.map((p) => {
        const i = p.indexOf("</h3>");
        return { name: p.slice(0, i), body: p.slice(i + 5) };
      });
    if (list.length < 2) return html;
    tab = Math.min(tab, list.length - 1);
    return (
      '<div class="settabs146">' +
      list.map((x, i) => button("settab146:" + i, x.name, i === tab ? "chosen" : "")).join("") +
      '</div><div class="setbody146">' +
      list[tab].body +
      "</div>"
    );
  };
  deeds.settab146 = (i) => {
    tab = +i || 0;
    show("settings", true);
    return true;
  };
})();
deeds.townstab146 = (i) => {
  view2.townsTab = +i === 1 ? 1 : 0;
  show("towns", true);
  return true;
};

// v14.7: 装備のレベル上げ。鍛冶屋で魔石とゴールドを払い、1つずつレベルを上げる（自分のレベルまで）。
// 性能はそのレベル・レア度の基準値に比例して上がり、追加効果・強化・属性・セットはそのまま残る。
const Forge146 = (() => {
  const mult = [5, 6, 10, 16, 25];
  // 装備ごとの性能の倍率（専用武器の1.12倍、土地の銘品など）。最初のレベル上げで記録する。
  const ratio = (g) => g.k146 ?? g.value / gearPower(g.lv, g.rank || 0);
  const valueAt = (g, lv) => Math.ceil(gearPower(lv, g.rank || 0) * ratio(g) * 10) / 10;
  // 金額の基準。専用武器などの特別な倍率は含めない（含めると上げられなくなるほど高い）。
  const base = (g, value) =>
    Math.ceil(value * 10 * (g.el ? 1.35 : 1) + 18) * mult[g.rank || 0] * (1 + 0.15 * (g.a?.length || 0)) * (1 + ((g.bonusPct || 0) / 100) * 3);
  const cap = () => Math.min(100, P.lv);
  function cost(g) {
    if (!g || g.plain || g.grow || !(g.value > 0) || !Number.isInteger(g.lv)) return null;
    const to = g.lv + 1;
    if (to > cap()) return null;
    return {
      to,
      t: FieldCore.tier(to),
      n: [1, 1, 2, 3, 4][g.rank || 0] + (g.sig !== undefined || g.relic ? 1 : 0),
      gold: Math.max(10, Math.ceil(base(g, valueAt(g, to)) * 0.08)),
    };
  }
  const can = (g) => {
    const c = cost(g);
    return !!c && (P.stones[c.t] || 0) >= c.n && P.gold >= c.gold;
  };
  function raise(g) {
    const c = cost(g);
    if (!c || !can(g)) return false;
    if (g.k146 === undefined) g.k146 = Math.round(ratio(g) * 10000) / 10000;
    P.stones[c.t] -= c.n;
    P.gold -= c.gold;
    g.lv = c.to;
    g.value = valueAt(g, c.to);
    bump151("enh");
    return true;
  }
  // まとめて上げたときの合計（魔石は等級ごと）。
  function plan(g, n) {
    const copy = { ...g, a: g.a },
      used = {};
    let gold = 0,
      lv = 0;
    for (let i = 0; i < n; i++) {
      const c = cost(copy);
      if (!c) break;
      used[c.t] = (used[c.t] || 0) + c.n;
      gold += c.gold;
      if (copy.k146 === undefined) copy.k146 = ratio(copy);
      copy.lv = c.to;
      copy.value = valueAt(copy, c.to);
      lv++;
    }
    return { lv, gold, used, after: copy };
  }
  const stoneText = (used) =>
    Object.entries(used)
      .map(([t, n]) => FieldCore.tiers[t].name + " ×" + n + "（所持 " + (P.stones[t] || 0) + "）")
      .join("<br>");
  function side(v, wrap, line, desc, num) {
    const g = v.g,
      c = cost(g);
    let body =
      (v.worn ? '<div class="wornbadge142">装備中</div>' : "") +
      '<div class="gearinfo141">' +
      gearCard(g, false) +
      "</div>";
    if (!c) {
      body += desc(
        g.lv >= 100
          ? "これ以上は上げられません（Lv.100）。"
          : "装備のレベルは自分のレベル（Lv." + P.lv + "）まで上げられます。自分のレベルが上がると、また上げられます。",
      );
      return wrap(body);
    }
    const next = { ...g, lv: c.to, value: valueAt(g, c.to) },
      five = plan(g, 5);
    // 大事な数字（レベル・魔石・ゴールド）を先に見せ、装備の詳しい説明はその下に置く。
    const card = body;
    body = '<b class="name146">' + safeText(g.name) + (g.plus ? " ＋" + g.plus : "") + "</b>";
    body +=
      line("レベル", "Lv." + g.lv + " → Lv." + c.to) +
      line("性能", gearText(next)) +
      line("必要な魔石", FieldCore.tiers[c.t].name + " ×" + c.n + "（所持 " + (P.stones[c.t] || 0) + "）") +
      line("ゴールド", num(c.gold) + " G") +
      (five.lv > 1
        ? line("まとめて +" + five.lv, "Lv." + five.after.lv + "　" + num(five.gold) + " G<br><small>" + stoneText(five.used) + "</small>")
        : "") +
      desc(
        "魔石は上げた先のレベル帯の魔石を使います。レア度の高い装備ほど魔石とゴールドが多く要ります。追加効果・強化・属性・シリーズはそのまま残ります。上限は自分のレベルまで。",
      ) +
      card;
    const okFive = five.lv > 1 && P.gold >= five.gold && Object.entries(five.used).every(([t, n]) => (P.stones[t] || 0) >= n);
    return wrap(
      body,
      button("lvup146:" + v.key + ":1", can(g) ? "Lv+1　" + num(c.gold) + " G" : P.gold < c.gold ? "ゴールドが足りない" : "魔石が足りない", "gold", !can(g)) +
        button("lvup146:" + v.key + ":5", "まとめて +" + Math.max(1, five.lv), "", !okFive) +
        button("lvup146:" + v.key + ":100", "上げられるだけ", "", !can(g)),
    );
  }
  Object.assign(deeds, {
    lvup146: (key, n) => {
      if (!Vendors145.valid("lvup146")) {
        toast("鍛冶屋に話しかけてください");
        return true;
      }
      const g = key?.[0] === "e" ? P.equip[+key.slice(1)] : key?.[0] === "i" ? P.items[+key.slice(1)] : null;
      if (!g) return true;
      const from = g.lv;
      let done = 0;
      while (done < Math.min(100, +n || 1) && raise(g)) done++;
      if (!done) {
        toast("魔石かゴールドが足りません");
        return true;
      }
      if (key[0] === "e") refresh();
      sound("coin");
      toast(g.name + "　Lv." + from + " → Lv." + g.lv, Artwork.gear(g));
    },
    lvgo146: () => {
      if (!Vendors145.valid("lvgo146")) {
        toast("鍛冶屋に話しかけてください");
        return true;
      }
      Smith.reset?.();
      view2.smith = "lvup";
      show("smith");
      return true;
    },
  });
  return { cost, can, raise, plan, side };
})();
