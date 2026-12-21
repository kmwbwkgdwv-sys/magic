"use strict";
// 会話、町の店、依頼帳、技と鞄の画面。ページの表は ui.js にある。
const tenth = (v) => v.toFixed(1).replace(".0", "");
const percent = (v) => tenth(v * 100) + "%";
// 技の説明。詠唱の要る魔法は、今の装備での時間も出す。
function describe(s, rank = P.learned[s.id] || 1) {
  if (s.type === "passive") {
    if (s.tome !== undefined) {
      let v = s.v * (1 + 0.25 * (rank - 1)),
        text = tomes[s.tome].text;
      return s.lore === "guts"
        ? text
        : s.lore === "twin"
          ? text + " " + percent(v)
          : text + " +" + percent(v);
    }
    let [, text, v] = passives[s.key];
    return text + " " + (v > 0 ? "+" : "−") + percent(Math.abs(v) * rank) + "（常に有効）";
  }
  let k = 1 + 0.15 * (rank - 1),
    text = s.tome !== undefined ? tomes[s.tome].text + "<br>" : "",
    might = () => (s.magic ? "魔力" : s.tome !== undefined && s.magic === undefined ? "攻撃力か魔力の高い方" : "攻撃力") + " × ";
  if (s.kind === 5 || s.kind === 17)
    return (
      text +
      "最大HPの" +
      Math.round(s.heal * k * 100) +
      "%＋魔力の" +
      (s.kind === 5 ? "半分" : "6割") +
      "を回復し、状態異常を治す" +
      (s.kind === 17 ? "。近くの仲間は最大HPの分だけ回復" : "")
    );
  if (s.kind > 17) return text;
  let effect = [
    "3連撃",
    "与ダメージの30%回復",
    "2.6秒動きを封じる",
    "周囲すべてを攻撃",
    "6秒間加速",
    "",
    "8秒間の障壁",
    "強い一撃",
    "5秒間の継続ダメージ",
    "7秒間 被ダメージ+25%",
    "突進して貫く",
    "狙った場所に範囲攻撃",
    "広い範囲に5回",
    "5秒間の範囲攻撃と減速",
    "最大" + (s.radius || 0) + "回跳ねる",
    "引き寄せて爆発",
    "直線を4回貫く",
  ][s.kind];
  return (
    text +
    might() +
    tenth(s.power * k * (s.kind === 0 ? 1.35 : 1)) +
    "　" +
    (s.type === "ult" ? "広い範囲を4段攻撃、発動中は無敵" : effect)
  );
}
const chantNote = (s) =>
  s.chant
    ? '　<b class="cast8">詠唱 ' + tenth(Arcana.chantTime(s)) + "秒</b>" + (A.cast ? "（元 " + tenth(s.chant) + "秒）" : "")
    : "";
function skillDock() {
  let s = skills[view2.skill];
  if (!s) return "";
  let rank = P.learned[s.id] || 0,
    why = canLearn(s),
    book = s.tome !== undefined,
    usable = canUse(s);
  let set =
    !rank || (!book && s.type === "passive")
      ? ""
      : !usable
        ? "<span class=down>今の職では使えません</span>"
        : s.type === "passive"
          ? Array.from({ length: loreSlots() }, (_, i) =>
              button("lore:" + i + ":" + s.id, "秘伝" + (i + 1), P.lore[i] === s.id ? "chosen" : ""),
            ).join("")
          : s.type === "ult"
            ? button("ultset:" + s.id, P.ult === s.id ? "装備中" : "奥義枠にセット", P.ult === s.id ? "chosen" : "")
            : [0, 1, 2, 3]
                .map((i) => button("slot:" + i + ":" + s.id, "枠" + (i + 1), P.slots[i] === s.id ? "chosen" : ""))
                .join("");
  return (
    '<div class="dock"><b>' +
    s.name +
    "</b> " +
    (s.type === "passive" ? chip("心得", "#b9c7dc") : elChip(s.el)) +
    (book ? " " + chip(tomeRanks[s.rank].name, tomeRanks[s.rank].color) + " " + chip(useName(tomes[s.tome]), "#b9c7dc") : "") +
    (s.type === "ult" ? " " + chip("奥義", "#ffd36e") : "") +
    "<br>" +
    describe(s) +
    (s.type === "passive" ? "" : "<br><small>" + skillNote(s) + chantNote(s) + "</small>") +
    seg(
      (book
        ? ""
        : button(
            "learn:" + s.id,
            why && rank < 3 ? why : rank >= 3 ? "★★★ 最大" : (rank ? "強化 ★" + (rank + 1) : "習得") + "　" + s.cost + " SP",
            "gold",
            !!why,
          )) + set,
    ) +
    "</div>"
  );
}
const speech = (name, text) =>
  '<div class="say8">' + (name ? "<b>" + name + "</b>" : "") + "<p>" + (name ? "「" + text + "」" : text) + "</p></div>";
const wallet = (extra = "") => '<b class="wallet7">' + Artwork.coin + "所持金　" + P.gold + " G</b>" + extra;
// 住人の店で開く画面
const services = {
  potion: ["potion", "ポーションを買う"],
  shop: ["shop", "道具を見る"],
  smith: ["smith", "武器を見る", { smith: "weapon" }],
  armor: ["smith", "防具を見る", { smith: "armor" }],
  jewel: ["smith", "装飾品を見る", { smith: "jewel" }],
  tome: ["tomes", "魔導書を見る"],
  job: ["job", "転職について"],
  auction: ["market146", "競売所を見る"],
  inn: ["inn", "部屋をたのむ"],
  tavern: ["tavern", "料理をたのむ"],
  trade: ["trade", "交易所を開く"],
  guild: ["guild", "依頼板を見る"],
  raid: ["raid", "襲撃について"],
  tailor: ["tailor", "身だしなみを整える"],
  kitchen: ["shop", "料理を見る", { shop: "food" }],
  info: ["info146", "情報を聞く"],
};
// v14.6: 店ごとの買い取り窓口の名前。
const sellBack146 = {
  trade: ["素材・魔石・魔鉱石を売る", "地域素材・魔石・鍛造素材を数量を選んで売却"],
  smith: ["鍛造素材を売る", "魔鉱石などの鍛造素材を売却"],
  shop: ["道具を売る", "回復薬・道具・食べ物を売却"],
  kitchen: ["食べ物を売る", "焼き肉・パン・シチューを売却"],
  tavern: ["食べ物を売る", "焼き肉・パン・シチューを売却"]
};
// 王都と鍛冶の町では、希少の品まで並ぶ。
const fineShop = () => ["astria", "volcano"].includes(view2.town);
// v14.6: 町ごとの特産シリーズ（魔物の装備を今のレベル帯に仕立て直したもの）。
// 王都は品ぞろえを多くする。数字は地方（zones）の番号。
const townSeries146 = {
  mirte: [4, 3],
  astria: [4, 3, 6, 5, 0, 7],
  nordheim: [0, 6, 3],
  stella: [1, 8, 5],
  celestia: [2, 0, 8],
  elfin: [3, 4, 6],
  safran: [5, 7, 1],
  mistra: [6, 3, 2],
  volcano: [7, 5, 0],
  lunaria: [8, 1, 2],
};
// 逸品（とても高価な最上級品）を置く町。王都・鍛冶の町・外縁の港町。
const premiumTown146 = (t) => !!t && (["astria", "volcano"].includes(t.id) || t.port !== undefined);
// 逸品の追加効果は、町・部位・レベル帯ごとに決まった値にする（買い直しで選び直せない）。
function seeded146(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5;
    h ^= h >>> 13;
    return ((h >>> 0) % 1000003) / 1000003;
  };
}
let stockKey = "",
  stockList = [];
function stock() {
  let b = bandOf(P.lv),
    type = job()?.type,
    best = fineShop() ? 2 : 1,
    key = [view2.smith, b, type, view2.el, best, Temper.town()?.id].join(),
    grades2 = best > 1 ? [2, 1, 0] : [1, 0];
  if (key === stockKey) return stockList;
  stockKey = key;
  let slots2 = view2.smith === "weapon" ? [0] : view2.smith === "jewel" ? [5] : [1, 2, 3, 4];
  const kinds = type === undefined ? [0, 1, 3] : [type];
  const tag = (g, t, m = 1) => ((g.tag146 = t), m > 1 && (g.premium146 = m), g);
  // 定番：旅人などの店のシリーズ（今の帯と1つ前の帯）。
  stockList = [b, b - 1]
    .filter((i) => i >= 0)
    .flatMap((i) =>
      slots2.flatMap((s) =>
        s
          ? (i === b ? grades2 : [1]).map((r) => tag(gear(s, setList[i], r), "定番"))
          : kinds.flatMap((t) => grades2.map((r) => tag(gear(0, setList[i], r, t, view2.el), "定番"))),
      ),
    );
  const t = Temper.town(),
    danger = t?.difficulty || zones[t?.zone]?.lv || 1;
  // 特産：町ごとに違う魔物のシリーズを、今のレベル帯で仕立てたもの。
  const series = t ? townSeries146[t.id] || (t.zone < 9 ? [t.zone, (t.zone + 4) % 9] : []) : [];
  const varLv = b ? b * 10 : 4;
  // v15.1: 職に就いていれば、防具の特産はその職が着られる型（重装・軽装・法衣）のシリーズだけを仕立てる。
  // 町のシリーズに合う型がなければ、近い地方の合うシリーズを1つ並べる。
  const style = type === undefined ? -1 : jobStyle151[type],
    fits = (z) => style < 0 || setStyle151(setFrom("field", z)) === style;
  let worn = series.filter(fits);
  if (!worn.length && series.length) worn = [[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (series[0] + k) % 9).find(fits)];
  for (const z of new Set([...series, ...worn])) {
    const set = setFrom("field", z);
    if (!set) continue;
    const r = best > 1 ? 2 : 1;
    for (const s of slots2) {
      if (s && worn.includes(z)) stockList.push(tag(gear(s, set, r, 0, 0, varLv), "特産", 1.15));
      else if (!s && series.includes(z)) stockList.push(tag(gear(0, set, r, kinds[0], view2.el, varLv), "特産", 1.15));
    }
  }
  if (t && danger >= 18) {
    const r = t.port === undefined ? null : rims12[t.port];
    const rank = r ? (danger >= 90 ? 4 : 3) : danger >= 65 ? 3 : 2;
    const level = Math.min(100, danger + (r ? 3 : 0)),
      el = r?.el || [3, 8, 4, 5, 7, 6, 2, 1, 8][t.zone];
    const unique = slots2.flatMap((slot) =>
      (slot ? [0] : [...new Set([type ?? 0, 0, 1, 3, 6, 8])]).map((w) => {
        const g = gear(slot, setList[bandOf(level)], rank, w, slot ? 0 : el, level);
        delete g.set;
        g.name = (r ? r.sets[2] : zones[t.zone].mat) + "紋の" + (slot ? pieceNames[slot] : weaponNames[w]);
        g.a = [
          ["e" + el, r ? 0.13 : 0.065],
          ["def", 0.02 + danger / 1500],
        ];
        g.value = Math.round(g.value * (r ? 1.18 : 1.06) * 10) / 10;
        g.artisan144 = 1 + danger / 100;
        g.brand144 = r ? setCode12(32 + 3 * r.id + 2) : setCode12(setFrom("field", t.zone).id);
        return tag(g, "銘品");
      }),
    );
    stockList.unshift(...unique);
  }
  // 逸品：伝説級・追加効果3つ・強化済み。とても高いが、お金の使い道になる。
  if (premiumTown146(t)) {
    const plan = [
      [Math.min(100, b * 10 + 5), 3, 3.5],
      [Math.min(100, b * 10 + 15), b >= 9 ? 5 : 4, 4],
    ];
    const done = new Set();
    for (const [lv, steps, m] of plan) {
      if (done.has(lv + ":" + steps)) continue;
      done.add(lv + ":" + steps);
      for (const s of slots2) {
        const w = s ? 0 : kinds[0];
        const g = gear(s, setList[bandOf(lv)], 4, w, s ? 0 : view2.el, lv);
        const rng = seeded146([t.id, s, w, lv, steps, view2.el].join("/"));
        g.a = rollPerks(4, rng);
        for (let k = 0; k < steps; k++) {
          const q = FieldCore.need(g, lv);
          if (!q) break;
          g.plus = q.step + 1;
          g.bonusPct = (g.bonusPct || 0) + q.bonus;
        }
        g.name = "至宝・" + g.name;
        g.dur = Temper.max(g);
        stockList.push(tag(g, "逸品", m));
      }
    }
  }
  return stockList;
}
// v14.2: 店の装備を1.3倍に（SHOP142）。修理代はこの値上げに連動させない。
const SHOP142 = 1.3;
// v14.6: 値段は装備の価値（worth146）から。逸品はさらに高い。
const shopPrice = (g) => Math.ceil(worth146(g) * SHOP142 * (g.premium146 || 1));
// 試着。鏡の中の自分だけが着替える。
const tryButton = (key) => button("try:" + key, view2.trial === key ? "試着中" : "試着", view2.trial === key ? "chosen" : "");
const mirror = '<div class="mirror8"><canvas id="mirror" width="300" height="420"></canvas><small id="mirrorText"></small></div>';
const fitting = (html) => '<div class="fit8">' + mirror + "<div>" + html + "</div></div>";
const tomeIcon = (t) => {
  let l = { rank: t.rank, steps: [0] };
  return Artwork.tome(l.rank, skills[t.skill].el, t.lore !== undefined);
};
const tomeCard = (t) => {
  let s = skills[t.skill],
    rank = P.learned[s.id] || 0;
  return (
    tomeIcon(t) +
    '<b style="color:' +
    tomeRanks[t.rank].color +
    '">' +
    t.name +
    "</b> " +
    chip(tomeRanks[t.rank].name, tomeRanks[t.rank].color) +
    " " +
    chip(useName(t), t.use === "any" ? "#8dffb5" : t.use === "magic" ? "#c9a8ff" : "#ffd27a") +
    (rank ? " " + "★".repeat(rank) : "") +
    sub((t.lore !== undefined ? "心得　" : "技　") + describe(s, rank || 1) + (t.lore !== undefined ? "" : "<br>" + skillNote(s) + chantNote(s)) + "<br>必要 Lv." + t.lv)
  );
};
// 店に並ぶ書。王都は初級と中級のすべて、ほかの町は土地の属性の書を中心に置く。
function tomeShelf() {
  let z = townOf(view2.town)?.zone ?? 4,
    all = Object.values(tomes).filter((t) => t.rank < 2);
  const port=Temper.town()?.port;
  if(port!==undefined){
   const r=rims12[port];
   return [...Object.values(tomes).filter(t=>t.rank===2&&skills[t.skill].el===r.el),...all]
  }
  if (view2.town === "astria") return all;
  let el = [3, 8, 4, 5, 7, 6, 2, 1, 8][z];
  return all.filter((t, i) => skills[t.skill].el === el || (i * 5 + z * 3) % 7 < 2);
}
// v13: 稼ぎに見合うよう、店の値段を上げた。
// v14.2: さらに1.25倍。
const tomePrice = (t) => Math.ceil(2.5 * (tomeRanks[t.rank].price + t.lv * (t.rank ? 90 : 30)));
const innCost13 = () => 25 + P.lv * 7;
Object.assign(pages, {
  menu: () => Bazaar144.menu(),
  elder: () =>
    P.quest === 0
      ? speech("村長 ガルド", "おお、目が覚めたか！　湖のほとりに、肌着一枚で倒れておったのじゃぞ。……何も覚えておらん？　ふむ、それは難儀じゃな。") +
        speech("村長 ガルド", "わしはガルド。腕に覚えがあるなら、ひとつ頼まれてくれんか。東でゴブリンの部族が旅人を襲っておる。3体倒して、ここへ戻ってきてくれ。") +
        "<b>序章　湖畔の目覚め　報酬 120 G ＋ 100 EXP ＋ 旅人の製法書</b>" +
        sub(
          "画面をドラッグして見回し、「◎ 目標」で敵を向いて進み、近づいたら攻撃を長押し。赤い範囲が満ちる直前に回避しよう。黄色い範囲は跳躍でもよけられる。",
        ) +
        button("accept", "引き受ける", "wide gold")
      : speech("村長 ガルド", P.kills < 3 ? "ゴブリンの野営地は、東の道の先じゃ。囲まれぬようにな。" : "おお、無事じゃったか！　見かけによらず、たいしたもんじゃ。") +
        button("report", "討伐を報告する　" + P.kills + " / 3", "wide gold", P.kills < 3),
  // ---- 会話 ----
  talk: () => {
    let n = folkById[view2.npc],
      hero2 = P.done.m12 && n.id !== "cat" && view2.line % 3 === 0,
      text = hero2 ? pick(["空がきれいだね。あなたのおかげだ。", "星渡りの英雄！　また会えてうれしいよ。", "あなたの話、町じゅうが知っているよ。"]) : n.lines[view2.line % n.lines.length],
      heard = view2.heard143?.id === n.id ? view2.heard143.text : "",
      s = services[n.shop];
    if (heard) text = heard;
    view2.town = n.town.id;
    if (n.id === "garudo" && P.quest >= 2) s = ["rest!", "村で休む ・ 全回復と食事"];
    // v14.2: 店の人との会話を見やすく。誰と話しているか、何ができるかを大きく出す。
    const hint = {
      potion: "物々交換の品をゴールドで買う",
      shop: "回復薬・食料・戦闘用の道具を買う",
      kitchen: "料理を買う",
      smith: "武器の売り買い・試着",
      armor: "兜・鎧・膝当て・靴の売り買い・試着",
      jewel: "護符などアクセサリーの売り買い・試着",
      tome: "技や心得の書を買う・売る",
      job: "転職先を選ぶ",
      auction: "装備・道具・転職の書を好きな値段で売り買い（マルチ専用）",
      inn: "泊まってHP・魔力・満腹を回復",
      tavern: "料理と、聞いた噂の数",
      trade: "土地の素材を取り替える・売る",
      info: "隠し職業の転職の書・職業・隠し依頼の手がかり",
      guild: "依頼を受ける",
      raid: "襲撃の知らせと警鐘",
      tailor: "顔・髪・体格・旅装を変える",
    };
    const icon = {
      shop: Artwork.item(goods.hp1),
      kitchen: Artwork.item(goods.meat),
      smith: Artwork.gear({ slot: 0, wt: 0, rank: 2 }),
      armor: Artwork.gear({ slot: 2, rank: 2 }),
      jewel: Artwork.gear({ slot: 5, rank: 3 }),
      tome: Artwork.tome(1, 7, false),
      inn: Artwork.bag,
      trade: Artwork.mat(n.town.zone ?? 0),
      potion: Artwork.item(goods.hp1),
    }[n.shop] || (n.id.startsWith("adv_") ? Artwork.gear({ slot: 0, wt: 0, rank: 1 }) : Artwork.coin);
    const choice = (deed, title, note, style = "") =>
      button(deed, "<b>" + title + "</b>" + (note ? "<small>" + note + "</small>" : ""), "wide opt142 " + style);
    return (
      '<div class="talk142"><div class="who142">' +
      icon +
      "<div><b>" +
      n.name +
      "</b><small>" +
      n.town.name +
      "</small></div></div>" +
      '<p class="line142">「' +
      text +
      "」</p></div>" +
      '<div class="choice8 opts142">' +
      Saga.choices(n.id) +
      (s
        ? choice(s[0] === "rest!" ? "rest" : "serve:" + n.id, s[1], s[0] === "rest!" ? "全回復と食事" : hint[n.shop] || "", "gold")
        : "") +
      (n.shop === "smith"
        ? choice("anvil", "装備を修理する", "耐久を回復（魔石とゴールド）") + choice("lvgo146", "装備のレベルを上げる", "魔石とゴールドで鍛え上げる（自分のレベルまで）") + choice("craft14", "製法書で鍛造を頼む", "素材と製法書で作る")
        : "") +
      (n.shop==="smith" ? choice("forge","魔石工房","魔石の売買・合成と装備の強化") + choice("supplies14","鍛造素材を買う","鉱石や地域の素材") : "") +
      // v14.6: 買い取る品は店ごとに違う。
      (sellBack146[n.shop]
        ? choice("counter145", ...sellBack146[n.shop])
        : "") +
      (n.shop==="trade" ? choice("outer","外縁の印を交換する","外縁の地域装備") : "") +
      (n.shop==="auction" ? choice("book","転職の書を見る","使う・競売所に出品・道具屋の値段で売る") : "") +
      (rumorFolk(n)
        ? choice("hear143", (P.heard146 || []).includes(rumorHolders[n.id]) ? "あの話をもう一度聞く" : "気になる話を聞く", "この人だけが知っている噂", (P.heard146 || []).includes(rumorHolders[n.id]) ? "" : "gold")
        : "") +
      button("bye", "立ち去る", "wide bye142") +
      "</div>"
    );
  },
  scene: () => {
    let { who, lines: l, i, ends } = view2.scene,
      name = folkById[who]?.name || (who?.startsWith("@") ? Saga.find(who.slice(1))?.mentor?.person : "") || "",
      end = i >= l.length - 1;
    return (
      '<div class="say8 big8"><b>' +
      name +
      "</b><p>" +
      l[i] +
      "</p><i>" +
      (i + 1) +
      " / " +
      l.length +
      '</i></div><div class="choice8">' +
      (end
        ? ends.map(([d, s, style]) => button(d, s, "wide " + style)).join("")
        : button("more", "次へ　▸", "wide gold") + button("skip", "最後まで飛ばす", "wide")) +
      "</div>"
    );
  },
  // ---- 依頼帳 ----
  log: () => {
    let ids = Object.keys(P.tasks),
      line = (id) => {
        let q = Saga.find(id);
        return row(
          '<b class="' +
            q.type +
            '8">' +
            { main: "◆ ", side: "◇ ", hidden: "✧ ", guild: "▣ ", trial: "★ " }[q.type] +
            q.name +
            "</b>" +
            sub(Saga.label(id)),
          button("q:track:" + id, P.track === id ? "追跡中" : "追跡", P.track === id ? "chosen" : "") + (q.type === "main" || q.type === "trial" ? "" : button("q:drop:" + id, "やめる")),
        );
      },
      next = Saga.nextTale(),
      done = tales.filter((q) => P.done[q.id]),
      tab = view2.log;
    return (
      tabs("log", tab, [
        ["now", "進行中　" + ids.length],
        ["open", "受けられる依頼"],
        ["done", "達成　" + done.length],
      ]) +
      (tab === "now"
        ? (P.quest < 2 ? row("<b class=main8>◆ 序章　湖畔の目覚め</b>" + sub(quest())) : "") +
          ids.map(line).join("") +
          (next && P.quest >= 2
            ? row(
                "<b class=main8>◆ " + next.name + "</b>" + sub(P.lv < next.lv ? "Lv." + next.lv + " になると続きが始まる" : folkById[next.npc].town.name + "の" + folkById[next.npc].name + "と話す"),
                button("goto:" + next.npc, "道案内"),
              )
            : "") +
          (!ids.length && P.quest >= 2 && !next ? "<p>メインストーリーは完結しました。隠された話が、まだどこかに残っています。</p>" : "")
        : tab === "open"
          ? tales
              .filter((q) => q.type === "side" && q.npc && Saga.offered(q))
              .map((q) => row("<b class=side8>◇ " + q.name + "</b>" + sub(folkById[q.npc].town.name + "　" + folkById[q.npc].name + " ・ 推奨 Lv." + q.lv), button("goto:" + q.npc, "道案内")))
              .join("") + sub("頭の上に「！」が出ている人から受けられます。町の人や冒険者の噂には、ここに載らない依頼の手がかりもあります。")
          : done.map((q) => row("<b class=" + q.type + "8>✓ " + q.name + "</b>")).join("") || "<p>まだありません。</p>")
    );
  },
  guild: () => {
    let have = Object.keys(P.tasks).filter((k) => /^b_/.test(k)),
      list = [...new Set([...have, ...Saga.board()])];
    return (
      wallet("　受注 " + have.length + " / 3") +
      sub("依頼板はあと " + Math.ceil(Saga.refreshIn() / 60000) + " 分で貼り替わります。報酬に、ときどき魔導書が付きます。") +
      '<div class="guild150">'+list
        .map((id) => {
          let q = Saga.find(id),
            st = P.tasks[id] && Saga.stepOf(id);
          return row(
            "<b class=guild8>▣ " + q.name + "</b>" + sub((st ? Saga.label(id) : q.steps[0].t) + "<br>報酬 " + q.gain.g + " G ・ 推奨 Lv." + q.lv),
            st
              ? (st.mats ? button("q:hand:" + id, "納品する", "gold", !Saga.enough(st)) : "") + button("q:drop:" + id, "やめる")
              : P.boards?.includes(id)
                ? "<b class=up>達成済み</b>"
                : button("q:take:" + id, "受ける", "gold", have.length >= 3),
          );
        })
        .join("") + "</div>"
    );
  },
  raid: () => {
    let live2 = Raid.running(),
      t = townOf(view2.town) || townOf("astria"),
      wait = Raid.bellLeft();
    return (
      "<p>30分ごとに、町へ魔物の群れが押し寄せます。マルチでは低・中・高のレベル帯ごとに1か所ずつ、その土地に合った強さで来ます（王都は低い帯だけ）。3つの波をすべて退けると、金貨と経験値、装備、ときどき魔導書が手に入ります。制限時間は7分です。推奨 Lv. が自分より6以上高い群れには狙われません（ほかの冒険者にまかせましょう）。</p>" +
      (Raid.unlocked()
        ? (live2.map((q) => row("<b class=down>⚔ " + q.town.name + "</b>" + sub("推奨 Lv." + q.lv + " ・ 残り " + Raid.clockText(q.end - now()) + (Raid.calm(q) ? " ・ いまのあなたには強すぎる" : Raid.fits(q) ? " ・ あなたに合う強さ" : "")), button("rush:" + q.town.id, "道案内", "gold"))).join("") ||
            "<p>いま襲われている町はありません。</p>") +
          "<p>次の襲撃は約 " + Math.ceil(Raid.nextIn() / 60000) + " 分後：" + Raid.upcoming().map((q) => q.town.name.replace(/^.*[　 ]/, "") + "（推奨 Lv." + q.lv + "）").join("・") + "</p>" +
          button("bell", wait ? "警鐘はあと " + Math.ceil(wait / 60000) + " 分で鳴らせる" : "警鐘を鳴らし、ここで迎え撃つ　Lv." + (t.big || t.id === "mirte" ? clamp(P.lv, 5, 100) : zones[t.zone].lv + 4), "wide gold", !!wait)
        : "<p>まだ群れは動いていません。メインストーリーを進めるか、Lv.18になると始まります。</p>")
    );
  },
  // ---- 町の店 ----
  inn: () => {
    let cost = innCost13();
    return (
      wallet() +
      "<p>ひと晩ぐっすり眠ると、HP・魔力・満腹がすべて戻り、3分間HPの自然回復が3倍になります。</p>" +
      button("sleep", "泊まる　" + cost + " G", "wide gold", P.gold < cost) +
      button("bye", "やめておく", "wide")
    );
  },
  // v14.3: お金を払って噂を聞く仕組みはなくした。噂は町の人や冒険者に話しかけると、ただで聞ける。
  tavern: () => {
    let told2 = (P.heard146 || []).length;
    return (
      wallet() +
      "<p>旅の疲れをいやす酒場です。大事な噂は、それに関わりのある人がひとりにつきひとつ教えてくれます。町の人々や冒険者と話してみてください。</p>" +
      button("serveshop", "料理をたのむ", "wide gold") +
      sub("聞いた噂 " + Math.min(told2, rumors.length) + " / " + rumors.length)
    );
  },
  trade: () => Bazaar144.draw('trade'),
  tailor: () => fitting(
    "<p>顔立ちや体格、髪型、旅装をいつでも無料で変えられます。能力値や装備の性能は変わりません。</p>"+
    button("edit153","キャラメイクを開く　✦","wide gold")
  ),
  smith: () => {
    if(view2.smith==="mend"&&Smith.estimating)return wallet()+Smith.list();
    let sell = view2.smith === "sell";
    return (
      wallet("　鞄 " + P.items.length + " 個") +
      tabs("smith", view2.smith, [
        ["mend", "修理"],
        ["weapon", "武器"],
        ["armor", "防具"],
        ["jewel", "装飾"],
        ["sell", "売却"],
      ]) +
      (view2.smith==="mend"?Smith.list():sell
        ? seg(button("dumpgear:0", "普通をまとめて売る") + button("dumpgear:1", "上質以下をまとめて売る")) +
          (P.items.map((g, i) => row(gearCard(g, true), button("sell:" + i, sellPrice(g) + " G"))).join("") || "<p>売れる装備はありません。</p>")
        : fitting(
            (view2.smith === "weapon"
              ? "<p>属性つきの武器は、通常攻撃で弱点を突けます。</p>" + seg(elements.map((e, i) => button("tab:el:" + i, i ? e : "無属性", view2.el === i ? "chosen" : "")).join(""))
              : "") +
              (fineShop() ? "" : sub("希少の品は、王都と鍛冶の町ボルカノで扱っています。")) +
              stock()
                .map((g, i) => row(gearCard(g, true), tryButton("stock." + i) + button("buy:" + i, shopPrice(g) + " G", "", P.gold < shopPrice(g) || P.items.length >= BAG_MAX)))
                .join(""),
          ))
    );
  },
  tomes: () => {
    let tab = view2.tome,
      own = Object.keys(P.tomes),
      list = tab === "own" ? own.map((k) => tomes[k]) : tomeShelf().filter((t) => tab === "all" || (tab === "any" ? t.use === "any" : t.use === "magic"));
    return (
      wallet() +
      tabs("tome", tab, [
        ["all", "すべて"],
        ["any", "どの職でも"],
        ["magic", "魔法系統"],
        ["own", "持っている書"],
      ]) +
      (tab === "own" ? "" : sub("並ぶのは中級まで。上級と秘奥は、まれな戦利品か隠しクエストで手に入ります。")) +
      (list
        .map((t) =>
          row(
            tomeCard(t),
            tab === "own"
              ? "×" + P.tomes[t.key] + " " + button("read:" + t.key, tomeBarred(t) || (P.learned[t.skill] ? "読んで★を上げる" : "読む"), "gold", !!tomeBarred(t)) + button("selltome:" + t.key, "売る " + tomeRanks[t.rank].sell + " G")
              : button("buytome:" + t.key, tomePrice(t) + " G", "", P.gold < tomePrice(t)),
          ),
        )
        .join("") || "<p>魔導書はありません。</p>")
    );
  },
  // ---- 転職 ----
  job: () => {
    let j = job(),
      next = nextLevel(),
      special = j?.line !== undefined,
      list = children[j ? j.id : -1];
    return (
      "<p>現在　<b>" +
      jobName() +
      "</b> " +
      (j ? rankChip(j.rank) : "") +
      (j?.hero ? " 英雄職" : "") +
      "</p>" +
      (P.books.length ? button("book", "転職の書を使う　" + P.books.length + "冊", "wide gold") : "") +
      (!next
        ? "<p>この系譜の頂点に到達しました。</p>"
        : "<b>" +
          (P.quest < 2 ? "まず村長の依頼を完了しよう" : P.lv < next ? "Lv." + next + " から転職可能" : "転職先を選ぼう") +
          "</b>" +
          list
            .map((i) =>
              row(
                jobs[i].name +
                  " " +
                  rankChip(jobs[i].rank) +
                  " " +
                  elChip(jobs[i].el) +
                  (P.career.includes(i) ? " " + chip("経験済み", "#9fb0c8") : "") +
                  sub(
                    stats[jobs[i].focus] +
                      " +" +
                      Math.round(jobs[i].bonus) +
                      " ・ " +
                      weaponNames[jobs[i].type] +
                      (magicTypes.includes(jobs[i].type) ? " ・ 魔法系統" : "") +
                      (jobs[i].hero ? " ・ 英雄職" : "") +
                      (jobs[i].tier === 2 && jobs[i].rank && !special ? " ・ 聖堂3か所の踏破が必要" : ""),
                  ),
                button("preview:" + i, "詳細"),
              ),
            )
            .join(""))
    );
  },
  // ---- 技 ----
  skill: () => {
    // v14.6: 枠を押すと「技と道具のセット」画面でその枠に入れる技を選べる。
    let n = loreSlots(),
      h =
        '<div class="slots146">' +
        P.slots.map((id, i) => button("kitgo146:s" + i, "<small>枠" + (i + 1) + "</small>" + (id === null ? "空き" : skills[id].name), id === null ? "empty146" : "")).join("") +
        button("kitgo146:u", "<small>奥義</small>" + (P.ult === null ? "空き" : skills[P.ult].name), "chosen" + (P.ult === null ? " empty146" : "")) +
        Array.from({ length: n }, (_, i) => {
          let id = P.lore[i];
          return button("kitgo146:l" + i, "<small>秘伝" + (i + 1) + "</small>" + (id == null ? "空き" : skills[id].name), "lore8" + (id == null ? " empty146" : ""));
        }).join("") +
        "</div>",
      learned = Object.keys(P.learned)
        .map((i) => skills[i])
        .filter((s) => s?.tome !== undefined);
    h +=
      "<h3>◆ 魔導書で覚えた技と心得</h3>" +
      (learned.length
        ? '<div class="rack8">' +
          learned
            .map((s) =>
              button(
                "pick:" + s.id,
                (s.type === "passive" ? "<strong>◇</strong> " : '<strong style="color:' + elementColors[s.el] + '">' + skillArt(s) + "</strong> ") +
                  s.name +
                  "<small>" +
                  "★".repeat(P.learned[s.id]) +
                  (P.slots.includes(s.id) ? " 枠" + (P.slots.indexOf(s.id) + 1) : P.lore.includes(s.id) ? " 秘伝" : canUse(s) ? "" : " 職が違う") +
                  "</small>",
                (canUse(s) ? "got " : "lock ") + (view2.skill === s.id ? "on" : ""),
              ),
            )
            .join("") +
          "</div>"
        : sub("魔導書を読むと、役職のツリーにない技を覚えます。書店で買うほか、依頼や敵から手に入ります。")) +
      (Object.keys(P.tomes).length ? button("owntomes", "持っている魔導書を読む　" + Object.values(P.tomes).reduce((a, b) => a + b, 0) + "冊", "wide") : "");
    // v14.3: Lv.100 でレジェンダリーの書を使って残した、前の職の技（v14.2 で初心に還って残した技も）。
    let past = pastSkills();
    if (past.length)
      h +=
        "<h3>◆ これまでの職で覚えた技</h3>" +
        '<div class="rack8">' +
        past
          .map((s) =>
            button(
              "pick:" + s.id,
              (s.type === "passive" ? "<strong>◇</strong> " : '<strong style="color:' + elementColors[s.el] + '">' + skillArt(s) + "</strong> ") +
                s.name +
                "<small>" +
                "★".repeat(P.learned[s.id]) +
                " " +
                jobs[s.job].name +
                (P.slots.includes(s.id) ? " 枠" + (P.slots.indexOf(s.id) + 1) : P.ult === s.id ? " 奥義" : s.type === "passive" ? " 常時" : "") +
                "</small>",
              "got " + (view2.skill === s.id ? "on" : ""),
            ),
          )
          .join("") +
        "</div>" +
        sub("Lv.100 まで育てて残した技です。★は上げられません。技は枠にセットすると使えます。");
    for (let id of [...P.jobs].reverse()) h += "<h3>◆ " + jobs[id].name + " " + rankChip(jobs[id].rank) + "</h3>" + treeView(jobs[id].skills);
    h += "<h3>◆ 冒険者の基本</h3>" + treeView(commonIds);
    let next = nextLevel();
    if (next) h += sub("次のツリーは Lv." + next + " の転職で開放されます。実線はすべて、点線はどれか1つの習得が条件です。");
    let dock = skillDock();
    // v14.6: 上の枠と右の説明は固定し、技の一覧だけを中でスクロールする。
    return (
      '<div class="pack141 store142in skill146"><div class="top141"><div class="head146"><b>' +
      P.sp +
      " SP</b><small>1レベルごとに1、5レベルごとにさらに1</small></div>" +
      button("kit146", "技と道具のセット", "gold") +
      '</div><div class="body141"><div class="list141">' +
      h +
      '</div><section class="side141">' +
      (dock || '<div class="text141"><p class="story141">技を押すと、ここに説明と「習得」「枠にセット」のボタンが出ます。<br><br>上の枠を押すと、その枠に入れる技を一覧から選べます。回復薬などの道具ボタンも「技と道具のセット」でまとめて設定できます。</p></div>') +
      "</section></div></div>"
    );
  },
  // ---- 鞄 ----
  bag: () => Pack141.render(false),
  // ---- 移動 ----
  towns: () =>
    // v14.6: 町の中では「店への道案内」と「町の一覧」をタブで切り替える。
    (Temper.town() ? '<div class="settabs146">' + button("townstab146:0", "店への道案内", view2.townsTab !== 1 ? "chosen" : "") + button("townstab146:1", "町と転移陣の一覧", view2.townsTab === 1 ? "chosen" : "") + "</div>" : "") +
    (Temper.town() && view2.townsTab !== 1 ? '<h3>'+Temper.town().name+'　店への道案内</h3>'+'<div class="guide146">'+grid(folk.filter(n=>n.town.id===Temper.town().id&&n.shop&&shopNames[n.shop]).map(n=>
      button("goto:"+n.id,n.shop==="smith"?"鍛冶屋（武器・修理・魔石工房）":shopNames[n.shop])).join(""))+"</div>":"") +
    (Temper.town() && view2.townsTab !== 1 ? "" :
    "<p>町や村には<b>転移陣</b>があります。転移陣の上で魔石を使うと、一度訪れた町の転移陣へ飛べます。行き先を選ぶと地図と距離、魔石の必要数が表示されます。修理・転移ともに1ランク上の魔石なら必要数が4分の1になります（端数切り上げ、最低1個）。転移陣の外からは転移できません。</p>" +
    // v14.6: 町の一覧は横に並べ、下にスクロールしなくても見渡せるようにする。
    '<div class="towns146">' +
    towns
      .map((t) => {
        let known = P.towns.includes(t.id);
        return row(
          "<b>" + (known ? t.name : "まだ訪れていない町") + "</b>" + sub((t.port!=null?rims12[t.port]:zones[t.zone]).name + " Lv." + (t.difficulty||zones[t.zone].lv) + "〜"),
          button("townpin:" + t.id, "道案内"),
        );
      })
      .join("") +
    "</div>"),
  travel: () => {
    let z = zones[selected],
      a = abysses.filter((a) => a.gate === z.id),
      here = towns.filter((t) => t.zone === z.id);
    return (
      "<h3>" +
      z.name +
      "　Lv." +
      z.lv +
      "〜</h3><p>" +
      (z.ail ? z.ail + "　" + ailHelp[z.ail] : "状態異常のない気候") +
      "</p>" +
      grid(
        here.map((t) => button("townpin:" + t.id, t.name + "へ道案内", "gold")).join("") +
          button("portal", "聖堂の入口へ道案内"),
      ) +
      (rimByZone[z.id]?button("remote12:"+rimByZone[z.id].id,"外縁　"+rimByZone[z.id].name,"wide gold"):"")+
      z.enemies
        .map((n, i) => row(n + sub(["部族で暮らす", "群れで動く", "単体で現れる", "単体の巨獣"][i]), "弱点 " + elChip(z.weak[i])))
        .join("") +
      row("<b>" + z.boss + "</b>" + sub(dungeons[z.id] + "のボス"), "弱点 " + elChip(z.weak[4]))
    );
  },
  guide: () =>
    '<h3>街の店を使う</h3><p>店員に近づいて話しかけてください。街の中では「町と転移陣」から店まで案内できます。鍛冶屋で修理・鍛造・魔石工房が使えます。地域素材と魔石は交易所、鍛造素材は交易所と鍛冶屋でまとめて売れます。ミルテと王都アストリアのポーション屋では交易所の品を素材の売値の合計で買えます。道具屋の「強化」で経験値ポーションを買えます。</p>' +
    '<p><a class="guide12" href="astraveil-v14-guide.html" target="_blank" rel="noopener">転職・魔物・シリーズの図鑑を別画面で開く ↗</a></p>'+
    "<b>◆ " +
    quest() +
    "</b><h3>レベル差</h3><p>このゲームではレベル差がとても大事です。相手が3上なら与えるダメージは半分、6上で約10分の1、10以上上なら何をしても1ダメージです。格上ほど攻撃が外れやすく、受ける傷も深くなります（6上で約2.3倍、10上で4倍）。格下には少し強く出られますが、3下から経験値が減り、9下以下では5％しか入りません。魔物の名札の色が目安です（白＝互角、橙＝3上、赤＝6上、紫＝10上、灰＝6下）。</p><h3>スタミナ</h3><p>剣・短剣・拳甲・槍・斧・錬金槌の通常攻撃はスタミナを使います（1振り4〜13）。足りないと振れず、攻撃のあと0.8秒はスタミナの戻りが遅くなります。弓・杖・竪琴などの遠くから撃つ武器と技は使いません。回避は30使います。</p><h3>遠征と帰還</h3><p>力尽きると所持金の20％を失い、最後に訪れた町の宿屋に戻ります。端数は切り捨て。魔石・装備・書・レベル・経験値はそのままです。町へは歩いて戻るか、町の転移陣を使います。</p><h3>鍛冶屋と耐久</h3><p>通常攻撃と攻撃スキルを出すたび武器が1消耗し、攻撃でHPを失うと防具・装飾が各1消耗します。耐久0で効果とセット効果が止まります。破損武器の代わりに素手で攻撃できます。町の鍛冶屋でゴールドと選んだ魔石を支払うと全回復します。</p><h3>魔石の代用とシリーズ効果</h3><p>希少は翠の小魔石、英雄級は蒼の魔石、伝説は紫の大魔石が目安。1段階低い魔石で代用するたびに必要数が2倍になります。シリーズ効果は2点で30％、4点で65％、6点で100％。2点ずつ3種類を重ねることもできます。</p><h3>外縁の旅</h3><p>各地方の海側には8つの地域があります。まずはLv.15で西の琥珀の樹海へ。世界地図から地域名を選び、遺跡にピンを立てます。遺跡に着くと印がもらえます。地域ごとの印で欲しい部位を交換できます。</p><h3>薄着からの旅立ち</h3><p>冒険は肌着と木の剣から始まります。頭・胴・膝・靴・装飾・武器を替えると、そのまま見た目が変わり、仲間の画面にも映ります。強い装備には必要レベルがあります。職に就くと、その職の武器と、その職が着られる防具（職業制限のない装備も）しか身につけられません。専用武器は決まった職だけが持ち、その職で「職の試練」を終えると授かります。</p>" +
    "<h3>素材の集め方</h3><p>地域素材は魔物から、魔鉱石は鉱晶サソリから、それぞれ30％でバッグに入ります。地図の「魔物の分布を表示」でサソリの生息地を探せます。</p>" +
    "<h3>外縁の8都市とボスの再戦</h3><p>メニューの「町と転移陣」で外縁の都市まで道案内できます。高難度の土地を訪ねて、その土地の銘品を探しましょう。道具屋の「特殊」には再臨の鐘（" + Expanse144.bellCost + "で3回分）があります。ボスを倒し、宝箱があれば開けてから、ダンジョン内で「バッグ → 道具」から使います。</p>" +
    "<h3>成長と魔力</h3><p>魔物1体の経験値は、魔物のレベルが上がるほど大きく増えます（Lv.1は16、Lv.10は58、Lv.30は186、Lv.50は362、Lv.100は1012）。次のレベルまでは、同じレベルの魔物でLv.1は9体、Lv.10は17体、Lv.30は35体、Lv.50は53体、Lv.99は97体が目安です。格上を倒すと1レベルごとに＋8％（最大＋80％）、3下からは経験値が減ります。協力・依頼の報酬は別に加算されます。MPは戦闘中は3秒ごとに1、戦闘終了後は毎秒1回復します。</p>" +
    "<h3>冒険者同士の交流</h3><p>チャットとレベル順位はマルチのメニューの「交流・順位」から。町と開始地点の周囲55 mの外では、パーティー外の人に攻撃が当たります。地面に置いた品は誰でも拾えます。品物の売り買いは競売所で。マルチで入ったワールドは端末が覚えていて、次からはタイトルのボタン1つで戻れます。転移陣は発動から10秒後、半径6 mの仲間も一緒に運びます。</p>" +
    "<h3>詠唱</h3><p>強い魔法は、唱え終わるまで動けません。途中で一度でも攻撃を受けると失敗し、3秒間その技を使えません。魔力は減りません。同じボタンをもう一度押すと自分から中断できます。「詠唱時間の短縮」は英雄級と伝説の装備にごくまれに付きます。</p>" +
    "<h3>見切り</h3><p>敵の予告の中に立ち、攻撃が届く直前に通常攻撃を当てると、その攻撃を打ち消して大ダメージを与えます。縮む輪が内側の円に重なるころが合図です。連打の途中では決まりません。0.6秒ほど手を止めてから打ちます（間に合わないときは輪が灰色になります）。スタミナを14使い、同じ相手には4.5秒（大型は7秒、ボスは12秒）間をおかないと決まりません。ボスはひるまず、受けた一撃だけが消えます。</p>" +
    "<h3>魔導書</h3><p>読むと技や心得を覚えます。技は4つの枠に、心得は「秘伝枠」に入れて使います。どの職でも使えるものと、魔法系統（魔法使い・僧侶・召喚士・錬金術師・吟遊詩人の系譜）だけのもの、1つの職だけのものがあります。</p>" +
    "<h3>転職と役職のレア度</h3><p>Lv.10、30、60、100に神殿で転職できます。派生で届くのは" +
    rankChip(1) +
    "まで。" +
    rankChip(2) +
    "と" +
    rankChip(3) +
    "は<b>転職の書</b>でしか就けません。書で別の役職に移ると、レジェンダリーでもレベルはそのままで、前の役職で覚えた技を忘れます（使ったSPは戻ります）。Lvが5上がるたびのレア度ぶんの能力値は、それまでのレベルのぶんも転職したときにもらえます。魔導書で覚えた技は残ります。転職の書は魔物からは出ず、それぞれの職に合った隠し依頼でしか手に入りません。</p>" +
    "<h3>戦い方</h3><p>名前の横の文字が弱点の属性です。弱点を突くと1.5倍。部族と群れは仲間を呼ぶので、凍結や煙幕で数を減らしましょう。ボスは近づくまで眠っています。</p>" +
    button("help", "操作方法", "wide"),
});
// v14.3: 噂を話してくれるのは、店を持たない町の人と冒険者。
// v14.6: 町の人はふつうの世間話をする。隠しクエストにつながる大事な噂は、
// それぞれ関わりのある人物が1人1つだけ教えてくれる（何度聞いても同じ話）。
const rumorHolders = {
  fay: 0, // 王都の子供 → 黒猫
  olga: 1, // はじまりの村の老婆 → 湖の声
  kairos: 2, // 天文学者 → 星灯台
  leon: 3, // 衛兵 → 老剣士ガレ
  adv_kyle: 4, // 冒険者 → 見切り
  rita: 5, // 見習い魔導士 → イゾルデ
  viola: 6, // 吟遊詩人 → 司教
  pavel: 7, // 墓守の助手 → 名のない墓
  rok: 8, // 鍛冶頭の弟子 → ドルガン
  mark: 9, // 衛兵 → 騎士団長
};
const rumorFolk = (n) => n && rumorHolders[n.id] !== undefined;
// この地方の話。魔物のレベル、聖堂の主、近くの町のこと。
function localTip143(n, k) {
  let z = zones[n.town.zone] || Z,
    boss = Math.min(100, z.lv + 5),
    left = P.bossT13?.[z.id] ? BOSS_RESPAWN - (now() - P.bossT13[z.id]) : 0,
    near = towns
      .filter((t) => t !== n.town)
      .map((t) => [t, Math.hypot(t.cx - n.town.cx, t.cz - n.town.cz)])
      .sort((a, b) => a[1] - b[1])[0];
  let tips = [
    z.name + "の魔物は、町の近くならLv." + z.lv + "くらいからだ。奥へ行くほど強くなるし、自分より6も上の相手には刃がほとんど通らないぞ。",
    dungeons[z.id] +
      "の奥には" +
      z.boss +
      "がいる。Lv." +
      boss +
      "だ。" +
      (left > 0 ? "少し前に倒されたから、あと" + Math.ceil(left / 60000) + "分ほどは戻ってこないよ。" : "今はまた奥に戻っているはずだ。"),
    z.enemies[0] + "の群れは、全部倒しても10秒ほどでまた集まってくる。離れてしまえば、倒しきれなかった分も元どおりさ。",
    near ? "ここからいちばん近い町は" + near[0].name + "だ。遠くの町に転移するときは、上等な魔石なら数が少なくてすむぞ。" : "転移陣を使うなら、遠いほど上等な魔石が要るぞ。",
  ];
  return tips[k % tips.length];
}
// 酒場の噂。隠しクエストの入口をそれとなく教える。
const rumors = [
  "王都の西の路地に、黒い猫がいるだろう。あいつ、焼いた肉を持ってる奴にだけ、ついてこいって顔をするんだ。",
  "はじまりの村の桟橋の先でな、湖をのぞいた男がいる。Lv.20くらいの、ちょうど調子に乗るころさ。……声がしたんだと。",
  "星灯台を八つともともした奴が昔いたらしい。そのとき、王都の噴水の星が鳴ったって話だ。",
  "西門のそばの老剣士ガレ。鎧を脱いで、肌着のままで話しかけてみな。態度が変わるぜ。腕が立つ奴にはな。",
  "刃を弾く技を磨いてる奴には、ガレ爺さんのほうから声をかけてくる。20回も決めりゃ、噂になるからな。",
  "宮廷のイゾルデ様は、詠唱を噛まない魔法使いが好みらしい。20回も成功させりゃ、目に留まるんじゃないか。",
  "大聖堂の司教は、人の魂が見えるんだと。いくつもの職を渡り歩いた奴を見ると、顔色が変わるそうだ。",
  "荒野の宿場の外れに、名前のない墓がある。墓守に優しくしてやると、教えてもらえるかもな。",
  "伝説の武器をぶら下げて、火山のドルガンに会ってみろ。職人の血ってやつは、止められないのさ。",
  "騎士団長は、襲撃を何度も退けた奴をちゃんと数えてるぜ。5回目あたりで、宝物庫の鍵が動くらしい。",
];
// [出す素材の地方, 数, 受けとる道具, 数]
const barter = [
  [4, 5, "hp1", 4],
  [3, 5, "spdUp", 1],
  [6, 5, "venom", 3],
  [6, 8, "ward", 3],
  [5, 6, "luck", 1],
  [0, 5, "ice", 4],
  [0, 8, "defUp", 3],
  [7, 5, "crack", 3],
  [7, 8, "atkUp", 3],
  [1, 6, "mp2", 2],
  [8, 6, "hp3", 1],
  [2, 6, "hp3", 1],
];
// 交易所と同じ受取数。売却した場合に受け取れる総額で販売する。
function potionCost146(i) {
  const [zone, need] = barter[i];
  return Atelier14.offer("mats", zone) * need;
}
pages.potion = () => Bazaar144.draw("potion");
deeds.potionBuy146 = (i) => {
  if (page !== "potion" || !Vendors145.valid("potion")) return;
  const reset=i==="reset152";
  if (!reset && (!Number.isInteger(+i)||!barter[i])) return;
  const [, , id, count] = reset?[0,0,i,1]:barter[i], cost = reset?goodPrice(i):potionCost146(i);
  if (P.gold < cost) return toast("ゴールドが足りません");
  P.gold -= cost;
  giveGood(id, count);
  sound("coin");
  toast(goods[id].name + " ×" + count + " を購入　−" + cost + " G");
};
Object.assign(deeds, {
  bye: () => (hide(), true),
  serve: (id) => {
    Smith.reset();
    let [p, , set] = services[folkById[id].shop];
    Object.assign(view2, set || (p === "smith" ? { smith: "weapon" } : p === "tomes" ? { tome: "all" } : p === "shop" ? { shop: "all" } : {}));
    view2.trial = null;
    view2.rumor = "";
    view2.again = false;
    show(p);
    return true;
  },
  serveshop: () => {
    view2.shop = "food";
    show("shop");
    return true;
  },
  more: () => {
    view2.scene.i++;
    show("scene", true);
    return true;
  },
  skip: () => {
    view2.scene.i = view2.scene.lines.length - 1;
    show("scene", true);
    return true;
  },
  q: (k, id, choice) => Saga.act(k, id, choice),
  goto: (id) => {
    let n = folkById[id];
    P.pin = { x: n.x, y: n.y };
    if (n.town.zone !== Z.id || P.d >= 0) toast(n.town.name + "の" + n.name + "にピンを立てました");
    hide();
    if (P.d < 0) aimQuest();
  },
  // v13: 町へは歩くか、転移陣で向かう。ここでは道案内だけ。
  town: (id) => deeds.townpin(id || "mirte"),
  townpin: (id) => {
    let t = townOf(id);
    P.pin = unitsOf({ x: t.cx, z: t.cz });
    save();
    hide();
    if (P.d < 0) aimQuest();
    toast("町の方角にピンを立てました");
    return true;
  },
  rush: (id) => deeds.townpin(id),
  bell: () => {
    let t = townOf(view2.town) || townOf("astria");
    if (Raid.ring(t)) hide();
    return true;
  },
  sleep: () => {
    let cost = innCost13();
    if (P.gold < cost) return;
    P.gold -= cost;
    P.hp = A.hp;
    P.mp = A.mp;
    P.food = 100;
    hero.st = A.st;
    hero.ail = 0;
    P.buffs.feast = now() + 180000;
    Tamer.rest();
    hide();
    sound("heal");
    toast("ぐっすり眠った。体が軽い！");
  },
  // v14.6: 大事な噂は、関わりのある人物から1人1つだけ聞ける。
  hear143: () => {
    let n = folkById[view2.npc];
    if (!rumorFolk(n)) return;
    let r = rumorHolders[n.id];
    P.heard146 = [...new Set([...(P.heard146 || []), r])];
    P.tally.rumor = P.heard146.length;
    view2.heard143 = { id: n.id, text: rumors[r] };
    sound("click");
  },
  barter: (i) => {
    let [zone, n, id, count] = barter[+i];
    if (P.mats[zone] < n) return;
    P.mats[zone] -= n;
    giveGood(id, count);
    sound("coin");
  },
  edit153: () => {
    if(page!=="tailor"||!Vendors145.valid("tailor"))return true;
    const current=P;
    Maker153.open(P,"仕立屋 コレット","tailor").then(face=>{
      if(face&&P===current&&page==="tailor"&&Vendors145.valid("tailor")){
        P.face=face; save(); if(online)sendPosition(true);
        show(page,true);toast("新しい姿を保存しました");
      }
    });
    return true;
  },
  try: (key) => {
    view2.trial = view2.trial === key ? null : key;
    show(page, true);
    return true;
  },
  read: (key) => {
    let t = tomes[key],
      s = skills[t.skill];
    if (!readTome(key)) return;
    toast((P.learned[s.id] > 1 ? "★が上がった　" : (t.lore !== undefined ? "心得" : "技") + "を覚えた　") + t.name);
  },
  buytome: (key) => {
    let t = tomes[key],
      cost = tomePrice(t);
    if (!tomeShelf().includes(t) || P.gold < cost) return;
    P.gold -= cost;
    giveTome(key);
    sound("coin");
    toast(tomeName(t) + " を購入。「持っている書」から読めます");
  },
  selltome: (key) => {
    if (!P.tomes[key]) return;
    if (tomes[key].rank > 1 && view2.dump !== key) {
      view2.dump = key;
      toast("もう一度押すと、貴重な書を売却します");
      return true;
    }
    view2.dump = null;
    if (!--P.tomes[key]) delete P.tomes[key];
    P.gold += tomeRanks[tomes[key].rank].sell;
    sound("coin");
  },
  owntomes: () => {
    view2.bag = "tomes";
    show("bag");
    return true;
  },
  lore: (i, id) => {
    id = +id;
    if (!P.learned[id] || !canUse(skills[id]) || +i >= loreSlots()) return;
    let old = P.lore.indexOf(id);
    if (P.lore[+i] === id) P.lore[+i] = null;
    else {
      if (old >= 0) P.lore[old] = P.lore[+i];
      P.lore[+i] = id;
    }
    refresh();
  },
  strip: (i) => {
    let g = P.equip[+i];
    if (g.plain || P.items.length >= BAG_MAX) return;
    P.items.push(g);
    if(page==='bag')Pack141.focusGear(g);
    P.equip[+i] = Temper.base(starter(+i ? 0 : (g.wt ?? 0))[+i]);
    refresh();
    sound("coin");
  },
  equip: (i) => {
    let g = P.items[+i];
    if (!g || !wearable(g)) return;
    let old = P.equip[g.slot];
    Temper.keep(old);
    if (old.plain) P.items.splice(+i, 1);
    else P.items[+i] = old;
    P.equip[g.slot] = g;
    if(page==='bag')Pack141.focusWorn(g.slot);
    view2.trial = null;
    refresh();
    sendPosition(true);
    sound("coin");
  },
  best: () => {
    let n = 0;
    for (let s = 0; s < 6; s++) {
      let top = P.items.filter((g) => g.slot === s && wearable(g)).sort((a, b) => fitScore(b) - fitScore(a))[0];
      if (top && fitScore(top) > fitScore(P.equip[s]) + 0.01) {
        let at = P.items.indexOf(top);
        Temper.keep(P.equip[s]);
        if (P.equip[s].plain) P.items.splice(at, 1);
        else P.items[at] = P.equip[s];
        P.equip[s] = top;
        n++;
      }
    }
    view2.trial = null;
    refresh();
    toast(n ? n + "か所の装備を更新しました" : "今の装備が最適です");
    if (n) sound("coin");
  },
  sell: (i) => {
    let g = P.items[+i];
    if (!g) return;
    if ((Temper.broken(g)||g.sig !== undefined||g.eclipse||g.plus) && view2.dump !== "g" + i) {
      view2.dump = "g" + i;
      toast("貴重な装備です。もう一度押すと売却します");
      return true;
    }
    view2.dump = null;
    P.gold += sellPrice(g);
    P.items.splice(+i, 1);
    bump151("sold");
    sound("coin");
  },
  buy: (i) => {
    let g = stock()[+i];
    if (!g || P.gold < shopPrice(g) || P.items.length >= BAG_MAX) return;
    P.gold -= shopPrice(g);
    stockKey="";
    delete g.premium146;
    delete g.tag146;
    let old = P.equip[g.slot];
    if (wearable(g) && fitScore(g) > fitScore(old)) {
      Temper.keep(old);
      if (!old.plain) P.items.push(old);
      P.equip[g.slot] = g;
      refresh();
      toast(g.name + " を購入して装備した", Artwork.gear(g));
    } else {
      P.items.push(g);
      toast(g.name + " を購入", Artwork.gear(g));
    }
    view2.trial = null;
    stockKey = "";
    sound("coin");
  },
});
// 鏡。装備の画面に、今の姿（試着中はその姿）を小さく描く。
const Mirror = (() => {
  let stage, lens, doll, spin = 0.5, drag2 = null, last2 = 0;
  function build() {
    stage = new T.Scene();
    stage.background = new T.Color(0x0d2034);
    lens = new T.PerspectiveCamera(27, 300 / 420, 0.05, 30);
    stage.add(new T.HemisphereLight(0xeaf2ff, 0xb09080, 1.5));
    for (let [c, n, x, y, z] of [
      [0xffe9cf, 2.2, -3, 5, 4],
      [0x7fd4ff, 2, 3, 3, -4],
    ]) {
      let l = new T.DirectionalLight(c, n);
      l.position.set(x, y, z);
      stage.add(l);
    }
    let base = new T.Mesh(new T.CylinderGeometry(0.62, 0.68, 0.07, 40), mat(0x2a3b52));
    base.position.y = -0.05;
    stage.add(base);
    Sculpt.halo(stage, gold, 0, -0.01, 0, 0.6, 0.008, 60).rotation.x = PI / 2;
    doll = Wardrobe.actor();
    scene.remove(doll);
    stage.add(doll);
  }
  const trial = () => {
    let [kind, i] = String(view2.trial || "").split(".");
    return kind === "items" ? P.items[+i] : kind === "stock" ? stock()[+i] : null;
  };
  // 人形は専用の小さな描画器で直接描く。画面全体の描画を読み戻さないので軽い。
  // 作れない端末では、これまでどおり画面の描画器を借りる。
  let own = null,
    cv0 = null;
  function ownView() {
    if (own !== null) return own;
    try {
      cv0 = document.createElement("canvas");
      cv0.id = "mirror";
      cv0.width = 300;
      cv0.height = 420;
      own = new T.WebGLRenderer({ canvas: cv0, antialias: true, alpha: false, powerPreference: "low-power" });
      own.setPixelRatio(1);
      own.setSize(300, 420, false);
      own.toneMapping = renderer.toneMapping;
      own.toneMappingExposure = renderer.toneMappingExposure;
      own.outputColorSpace = renderer.outputColorSpace;
      cv0.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        own = false;
      });
    } catch (err) {
      own = false;
      Guard.note(err, "mirror");
    }
    return own;
  }
  function handles(cv) {
    if (cv.onpointerdown) return;
    cv.onpointerdown = (e) => {
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
      drag2 = e.clientX;
    };
    cv.onpointermove = (e) => {
      if (drag2 === null) return;
      spin += (e.clientX - drag2) * 0.014;
      drag2 = e.clientX;
    };
    cv.onlostpointercapture = cv.onpointerup = () => (drag2 = null);
  }
  // 画面の描画器を借りたときは true を返す（その回は後ろの世界も描き直す必要がある）。
  function draw(ms) {
    let slot = $("mirror");
    if (!slot || !renderer || ms - last2 < 45) return false;
    last2 = ms;
    if (!stage) build();
    let g = trial(),
      look = { equip: P.equip.slice(), face: P.face };
    if (g) look.equip[g.slot] = g;
    let display=Temper.active(look.equip[0]);
    Wardrobe.dress(doll, Wardrobe.fitOf(look), display.wt ?? 0, display.el || 0);
    animateHuman(doll, ms / 1000, 0, 0, 0);
    if (drag2 === null) spin += 0.012;
    doll.rotation.y = spin;
    lens.position.set(0, 1.12, look.equip[2].rank===4 ? 6.35 : 5.7);
    lens.lookAt(0, look.equip[2].rank>1?1.035:.93, 0);
    sight.value = 0;
    dataText($("mirrorText"), g ? "試着中　" + g.name : "今の姿");
    let mine = ownView();
    if (mine) {
      if (slot !== cv0) {
        slot.replaceWith(cv0);
        drag2 = null;
      }
      handles(cv0);
      mine.render(stage, lens);
      return false;
    }
    let cv = slot,
      w = cv.width,
      h = cv.height,
      k = renderer.getPixelRatio();
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, w / k, h / k);
    renderer.setScissor(0, 0, w / k, h / k);
    renderer.render(stage, lens);
    cv.getContext("2d").drawImage(view, 0, view.height - h, w, h, 0, 0, w, h);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, Screen144.size.w, Screen144.size.paint);
    handles(cv);
    return true;
  }
  return { draw };
})();
