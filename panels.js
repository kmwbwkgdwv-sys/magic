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
  shop: ["shop", "道具を見る"],
  smith: ["smith", "武器と防具を見る", { smith: "weapon" }],
  armor: ["smith", "防具を見る", { smith: "armor" }],
  jewel: ["smith", "装飾品を見る", { smith: "jewel" }],
  tome: ["tomes", "魔導書を見る"],
  job: ["job", "転職について"],
  auction: ["auction", "競売を見る"],
  inn: ["inn", "部屋をたのむ"],
  tavern: ["tavern", "噂を聞く"],
  trade: ["trade", "素材を取り替える"],
  guild: ["guild", "依頼板を見る"],
  raid: ["raid", "襲撃について"],
  tailor: ["tailor", "身だしなみを整える"],
  kitchen: ["shop", "料理を見る", { shop: "food" }],
};
// 王都と鍛冶の町では、希少の品まで並ぶ。
const fineShop = () => ["astria", "volcano"].includes(view2.town);
let stockKey = "",
  stockList = [];
function stock() {
  let b = bandOf(P.lv),
    type = job()?.type,
    best = fineShop() ? 2 : 1,
    key = [view2.smith, b, type, view2.el, best].join(),
    grades2 = best > 1 ? [2, 1, 0] : [1, 0];
  if (key === stockKey) return stockList;
  stockKey = key;
  let slots2 = view2.smith === "weapon" ? [0] : view2.smith === "jewel" ? [5] : [1, 2, 3, 4];
  stockList = [b, b - 1]
    .filter((i) => i >= 0)
    .flatMap((i) =>
      slots2.flatMap((s) =>
        s
          ? (i === b ? grades2 : [1]).map((r) => gear(s, setList[i], r))
          : (type === undefined ? [0, 1, 3] : [type]).flatMap((t) => grades2.map((r) => gear(0, setList[i], r, t, view2.el))),
      ),
    );
  return stockList;
}
const shopPrice = (g) => Math.ceil(price(g) * (g.rank > 1 ? 3.2 : 1) * 2.6);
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
  if (view2.town === "astria") return all;
  let el = [3, 8, 4, 5, 7, 6, 2, 1, 8][z];
  return all.filter((t, i) => skills[t.skill].el === el || (i * 5 + z * 3) % 7 < 2);
}
// v13: 稼ぎに見合うよう、店の値段を上げた。
const tomePrice = (t) => 2 * (tomeRanks[t.rank].price + t.lv * (t.rank ? 90 : 30));
const innCost13 = () => 25 + P.lv * 7;
Object.assign(pages, {
  menu: () =>
    "<b>Lv." +
    P.lv +
    "　" +
    jobName() +
    "</b> " +
    (job() ? rankChip(jobRank()) : "") +
    "　" +
    (P.lv === 100 ? "MAX" : P.xp + " / " + xpNeed() + " EXP") +
    "　<b>" +
    P.gold +
    " G</b>" + sub(Smith.risk()) +
    grid(
      [
        ["log", "依頼帳" + (Object.keys(P.tasks).length ? "　" + Object.keys(P.tasks).length : "")],
        ["bag", "装備と所持品"],
        ["outer","外縁の探索・装備交換"],["forge","魔石工房"],["echoes",P.echo9.areas.length?"星の残響":"？？？"],
        ["anvil", Temper.town()?"鍛冶屋で修理":"鍛冶屋（町の中）"],
        ["skill", "スキル　" + P.sp + " SP"],
        ["status", "ステータス" + (P.ap ? "　+" + P.ap : "")],
        ["map", "全体マップ"],
        ["towns", "町と転移陣"],["pets13", "仲間の魔物" + (P.pets13.length ? "　" + P.pets13.length : "")],["crew13", "パーティー"],
        ["book", "転職の書" + (P.books.length ? "　" + P.books.length + "冊" : "")],
        ["career", "転職の恩恵　" + careerPoints()],
        ["tree", "役職図鑑"],
        ["auction", "競売所"],
        ["settings", "設定・感度"],
        ["guide", "冒険の手引き"],
      ]
        .map(([k, s]) => button(k, s))
        .join(""),
    ) +
    button("leave", "保存してタイトルに戻る", "wide") +
    sub(
      online
        ? "ワールド " + room + " ・ " + (activePeers().length + 1) + "/8人　オンライン中は世界の時間が進みます。"
        : "ソロ ・ この端末に自動保存。メニュー中は時間が止まります。",
    ),
  elder: () =>
    P.quest === 0
      ? speech("村長 ガルド", "おお、目が覚めたか！　湖のほとりに、肌着一枚で倒れておったのじゃぞ。……何も覚えておらん？　ふむ、それは難儀じゃな。") +
        speech("村長 ガルド", "わしはガルド。腕に覚えがあるなら、ひとつ頼まれてくれんか。東でゴブリンの部族が旅人を襲っておる。3体倒して、ここへ戻ってきてくれ。") +
        "<b>序章　湖畔の目覚め　報酬 120 G ＋ 100 EXP</b>" +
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
      s = services[n.shop];
    view2.town = n.town.id;
    if (n.id === "garudo" && P.quest >= 2) s = ["rest!", "村で休む ・ 全回復と食事"];
    return (
      speech(n.name, text) +
      '<div class="choice8">' +
      Saga.choices(n.id) +
      (n.shop==="smith"?button("anvil","鍛冶屋で修理する","wide gold"):"")+
      (s ? button(s[0] === "rest!" ? "rest" : "serve:" + n.id, s[1], "wide") : "") +
      button("bye", "立ち去る", "wide") +
      "</div>"
    );
  },
  scene: () => {
    let { who, lines: l, i, ends } = view2.scene,
      name = folkById[who]?.name || "",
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
            { main: "◆ ", side: "◇ ", hidden: "✧ ", guild: "▣ " }[q.type] +
            q.name +
            "</b>" +
            sub(Saga.label(id)),
          button("q:track:" + id, P.track === id ? "追跡中" : "追跡", P.track === id ? "chosen" : "") + (q.type === "main" ? "" : button("q:drop:" + id, "やめる")),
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
              .join("") + sub("頭の上に「！」が出ている人から受けられます。町の人の話や酒場の噂には、ここに載らない依頼の手がかりもあります。")
          : done.map((q) => row("<b class=" + q.type + "8>✓ " + q.name + "</b>")).join("") || "<p>まだありません。</p>")
    );
  },
  guild: () => {
    let have = Object.keys(P.tasks).filter((k) => /^b_/.test(k)),
      list = [...new Set([...have, ...Saga.board()])];
    return (
      wallet("　受注 " + have.length + " / 3") +
      sub("依頼板はあと " + Math.ceil(Saga.refreshIn() / 60000) + " 分で貼り替わります。報酬に、ときどき魔導書が付きます。") +
      list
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
        .join("")
    );
  },
  raid: () => {
    let live2 = Raid.running(),
      t = townOf(view2.town) || townOf("astria"),
      wait = Raid.bellLeft();
    return (
      "<p>25分ごとに、どこかの町へ魔物の群れが押し寄せます。3つの波をすべて退けると、金貨と経験値、装備、ときどき魔導書が手に入ります。制限時間は7分です。</p>" +
      (Raid.unlocked()
        ? (live2.map((q) => row("<b class=down>⚔ " + q.town.name + "</b>" + sub("推奨 Lv." + q.lv + " ・ 残り " + Raid.clockText(q.end - now())), button("rush:" + q.town.id, "道案内", "gold"))).join("") ||
            "<p>いま襲われている町はありません。次の襲撃まで、およそ " + Math.ceil(Raid.nextIn() / 60000) + " 分。</p>") +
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
  tavern: () => {
    let cost = 60 + P.lv * 4,
      told2 = P.tally.rumor || 0;
    return (
      wallet() +
      "<p>一杯おごると、酔客のひとりが声をひそめて話しはじめます。</p>" +
      (view2.rumor ? speech("酔客", view2.rumor) : "") +
      button("rumor", "一杯おごる　" + cost + " G", "wide gold", P.gold < cost) +
      button("serveshop", "料理をたのむ", "wide") +
      sub("聞いた噂 " + Math.min(told2, rumors.length) + " / " + rumors.length)
    );
  },
  trade: () =>
    wallet() +
    "<p>その土地の素材を、ほかの品と取り替えます。</p>" +
    barter
      .map(([zone, n, id, count], i) =>
        row(
          Artwork.mat(zone) + zones[zone].mat + " ×" + n + " → " + Artwork.item(goods[id]) + goods[id].name + " ×" + count + sub("所持 " + P.mats[zone] + " ・ " + goods[id].text),
          button("barter:" + i, "取り替える", "", P.mats[zone] < n),
        ),
      )
      .join("") +
    "<h3>素材を売る</h3>" +
    (P.mats.map((n, i) => (n ? row(Artwork.mat(i) + zones[i].mat + " × " + n, button("mat:" + i, "全売却 " + (6 + zones[i].lv) * n + " G")) : "")).join("") || "<p>素材はありません。</p>"),
  tailor: () =>
    fitting(
      "<p>髪と肌は、いつでも無料で変えられます。装備を替えると服や鎧の見た目も変わり、仲間の画面にも同じ姿で映ります。</p><h3>髪形</h3>" +
        seg(Wardrobe.hairNames.map((n, i) => button("face:1:" + i, n, P.face[1] === i ? "chosen" : "")).join("")) +
        "<h3>髪の色</h3>" +
        seg(Wardrobe.hairs.map((c, i) => button("face:2:" + i, '<i class="dye8" style="background:#' + c.toString(16).padStart(6, "0") + '"></i>', P.face[2] === i ? "chosen" : "")).join("")) +
        "<h3>肌の色</h3>" +
        seg(Wardrobe.skins.map((c, i) => button("face:0:" + i, '<i class="dye8" style="background:#' + c.toString(16).padStart(6, "0") + '"></i>', P.face[0] === i ? "chosen" : "")).join("")),
    ),
  smith: () => {
    if(view2.smith==="mend"&&Smith.estimating)return wallet()+Smith.list();
    let sell = view2.smith === "sell";
    return (
      wallet("　鞄 " + P.items.length + " / 60") +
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
                .map((g, i) => row(gearCard(g, true), tryButton("stock." + i) + button("buy:" + i, shopPrice(g) + " G", "", P.gold < shopPrice(g) || P.items.length >= 60)))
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
      button("career", "転職の恩恵　刻印 " + careerPoints() + " ・ 全能力 +" + percent(careerBoost()), "wide") +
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
  career: () => {
    let n = careerPoints(),
      cost = rerootCost();
    return (
      "<p>初めて就いた職ごとに「刻印」が増えます。刻印は、別の職やLv.1に戻っても消えません。違う職を重ねるほど強くなります。</p><b>刻印 " +
      n +
      "</b>　経験した職 " +
      P.career.length +
      " ・ 転職 " +
      P.turns +
      " 回<br>HP・攻撃力・魔力・防御力 <b class=up>+" +
      percent(careerBoost()) +
      "</b>（最大 +42%）" +
      blessings.map(([need, text]) => row((n >= need ? "<b class=up>✓ " : "<b class=dim8>") + "刻印 " + need + "</b>　" + text)).join("") +
      sub("刻印の数　1次職 1 ・ 2次職 2 ・ 3次職 3 ・ 英雄職 5。レア +1、ユニーク +3、レジェンダリー +6。") +
      "<h3>初心に還る</h3><p>無職に戻り、基本職から選び直します。レベル、装備、魔導書で覚えた技はそのまま。役職のスキルは消え、SPが全額戻ります。レベルが足りていれば、すぐに次々と転職できます。</p>" +
      button("reroot", !job() ? "まだ職に就いていません" : P.lv < 30 ? "Lv.30 から" : (view2.again ? "本当に無職に戻る　" : "初心に還る　") + cost + " G", "wide" + (view2.again ? " gold" : ""), !job() || P.lv < 30 || P.gold < cost)
    );
  },
  // ---- 技 ----
  skill: () => {
    let n = loreSlots(),
      h =
        "<b>" +
        P.sp +
        " SP</b>　1レベルごとに1、5レベルごとにさらに1" +
        seg(
          P.slots.map((id, i) => button("pick:" + id, i + 1 + "　" + (id === null ? "空き" : skills[id].name), "", id === null)).join("") +
            button("pick:" + P.ult, P.ult === null ? "奥義　空き" : skills[P.ult].name, "chosen", P.ult === null),
        ) +
        seg(
          Array.from({ length: n }, (_, i) => {
            let id = P.lore[i];
            return button("pick:" + id, "秘伝" + (i + 1) + "　" + (id == null ? "空き" : skills[id].name), "lore8", id == null);
          }).join(""),
        ),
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
    for (let id of [...P.jobs].reverse()) h += "<h3>◆ " + jobs[id].name + " " + rankChip(jobs[id].rank) + "</h3>" + treeView(jobs[id].skills);
    h += "<h3>◆ 冒険者の基本</h3>" + treeView(commonIds);
    let next = nextLevel();
    if (next) h += sub("次のツリーは Lv." + next + " の転職で開放されます。実線はすべて、点線はどれか1つの習得が条件です。");
    let dock = skillDock();
    return dock ? '<div class="split"><div>' + h + "</div>" + dock + "</div>" : h + sub("技を押すと、説明と習得ボタンが出ます。");
  },
  // ---- 鞄 ----
  bag: () => {
    let h =
      '<b class="wallet7">' +
      Artwork.coin +
      P.gold +
      " G</b>" +
      tabs("bag", view2.bag, [
        ["gear", "装備"],
        ["goods", "道具"],
        ["tomes", "魔導書"],
        ["mats", "素材"],
        ["stones","魔石"],
      ]);
    if(view2.bag==="stones") return h+Forge.shelf()+button("forge","魔石工房へ","wide gold");
    if (view2.bag === "goods") {
      const all = Object.values(goods).filter((q) => P.goods[q.id] > 0);
      if (!all.length) return h + "<p>道具はありません。</p>";
      const g = all.find((q) => q.id === view2.inspect) || all[0];
      let details = row(
        '<b style="color:' + g.color + '">' + g.name + "</b> × " + P.goods[g.id] + sub(g.text),
        button("use1:" + g.id, "使う", "gold") +
          Belt.button(g.id),
      );
      let tiles = all
        .map((q) => button("tab:inspect:" + q.id, Artwork.item(q) + "<span>" + q.name + "</span><em>" + P.goods[q.id] + "</em>", q === g ? "picked7" : ""))
        .join("");
      return (
        h +
        '<div class="goods7"><div class="rack7">' +
        tiles +
        '</div><div class="focus7">' +
        details +
        "</div></div>" +
        sub("道具を選ぶと効果を確認できます。「セット」した品だけが、画面下の Z・X・C・V のボタンで使えます。")
      );
    }
    if (view2.bag === "mats")
      return (
        h +
        (P.mats.map((n, i) => (n ? row(Artwork.mat(i) + zones[i].mat + " × " + n) : "")).join("") || "<p>素材はありません。</p>") +
        sub("道具屋と交易所で売ったり、ほかの品と取り替えたりできます。")
      );
    if (view2.bag === "tomes")
      return (
        h +
        (Object.keys(P.tomes)
          .map((k) => tomes[k])
          .sort((a, b) => b.rank - a.rank)
          .map((t) => {
            let why = tomeBarred(t);
            return row(
              tomeCard(t),
              "×" + P.tomes[t.key] + " " + button("read:" + t.key, why || (P.learned[t.skill] ? "読んで★を上げる" : "読む"), "gold", !!why) + button("selltome:" + t.key, "売る " + tomeRanks[t.rank].sell + " G"),
            );
          })
          .join("") || "<p>魔導書はありません。書店で買うほか、依頼や敵から手に入ります。</p>") +
        sub("読んで覚えた技は、転職しても残ります。同じ書をもう一度読むと★が上がります。")
      );
    let list = P.items.map((g, i) => [g, i]).filter(([g]) => view2.slot < 0 || g.slot === view2.slot);
    return (
      h + Smith.summary()+
      fitting(
        '<div class="slots">' +
          P.equip
            .map((g, i) => button("tab:slot:" + (view2.slot === i ? -1 : i), "<small>" + slotNames[i] + "</small><br>" + gearName(g)+Smith.meter(g), view2.slot === i ? "chosen" : ""))
            .join("") +
          "</div>" +
          Journey12.setStatus() +
          (view2.slot >= 0
            ? row(gearCard(P.equip[view2.slot]), P.equip[view2.slot].plain ? "<b>装備中</b>" : button("strip:" + view2.slot, "外す"))
            : "") +
          seg(button("best", "単品の強さで装備") + button("outer","外縁の装備を交換","gold")) +
          "<h3>" +
          (view2.slot < 0 ? "所持装備" : slotNames[view2.slot]) +
          "　" +
          P.items.length +
          " / 60</h3>" +
          (list
            .map(([g, i]) => row(gearCard(g, true), tryButton("items." + i) + (wearable(g) ? button("equip:" + i, "装備する") : button("", barred(g), "", true))))
            .join("") || "<p>なし</p>") +
          sub("鞄が満杯のとき、拾った装備は自動で売却します。"),
      )
    );
  },
  // ---- 移動 ----
  towns: () =>
    "<p>町や村には<b>転移陣</b>があります。転移陣の上で魔石を使うと、一度訪れた町の転移陣へ飛べます。遠い町ほど上位の魔石が必要です。転移陣の外からは転移できません。</p>" +
    towns
      .map((t) => {
        let known = P.towns.includes(t.id);
        return row(
          "<b>" + (known ? t.name : "まだ訪れていない町") + "</b>" + sub(zones[t.zone].name + " Lv." + zones[t.zone].lv + "〜" + (known ? "<br>" + t.note : "")),
          button("townpin:" + t.id, "道案内"),
        );
      })
      .join(""),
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
    '<p><a class="guide12" href="astraveil-v12-guide.html" target="_blank" rel="noopener">転職・魔物・シリーズの図鑑を別画面で開く ↗</a></p>'+
    "<b>◆ " +
    quest() +
    "</b><h3>レベル差</h3><p>このゲームではレベル差がとても大事です。相手が3上なら与えるダメージは半分、6上で約10分の1、10以上上なら何をしても1ダメージです。格上ほど攻撃が外れやすく、受ける傷も深くなります（6上で約2.3倍、10上で4倍）。格下には少し強く出られますが、3下から経験値が減り、9下以下では5％しか入りません。魔物の名札の色が目安です（白＝互角、橙＝3上、赤＝6上、紫＝10上、灰＝6下）。</p><h3>スタミナ</h3><p>剣・短剣・拳甲・槍・斧・錬金槌の通常攻撃はスタミナを使います（1振り4〜13）。足りないと振れず、攻撃のあと0.8秒はスタミナの戻りが遅くなります。弓・杖・竪琴などの遠くから撃つ武器と技は使いません。回避は30使います。</p><h3>遠征と帰還</h3><p>力尽きると所持金の20％を失い、最後に訪れた町の宿屋に戻ります。端数は切り捨て。魔石・装備・書・レベル・経験値はそのままです。町へは歩いて戻るか、町の転移陣を使います。</p><h3>鍛冶屋と耐久</h3><p>通常攻撃と攻撃スキルを出すたび武器が1消耗し、攻撃でHPを失うと防具・装飾が各1消耗します。耐久0で効果とセット効果が止まります。破損武器の代わりに素手で攻撃できます。町の鍛冶屋でゴールドと選んだ魔石を支払うと全回復します。</p><h3>魔石の代用とシリーズ効果</h3><p>希少は翠の小魔石、英雄級は蒼の魔石、伝説は紫の大魔石が目安。1段階低い魔石で代用するたびに必要数が2倍になります。シリーズ効果は2点で30％、4点で65％、6点で100％。2点ずつ3種類を重ねることもできます。</p><h3>外縁の旅</h3><p>各地方の海側には8つの地域があります。まずはLv.15で西の琥珀の樹海へ。世界地図から地域名を選び、遺跡にピンを立てます。遺跡に着くと印がもらえます。地域ごとの印で欲しい部位を交換できます。</p><h3>薄着からの旅立ち</h3><p>冒険は肌着と木の剣から始まります。頭・胴・膝・靴・装飾・武器を替えると、そのまま見た目が変わり、仲間の画面にも映ります。強い装備には必要レベルがあり、専用武器は決まった職だけが持てます。</p>" +
    "<h3>詠唱</h3><p>強い魔法は、唱え終わるまで動けません。途中で一度でも攻撃を受けると失敗し、3秒間その技を使えません。魔力は減りません。同じボタンをもう一度押すと自分から中断できます。「詠唱時間の短縮」は英雄級と伝説の装備にごくまれに付きます。</p>" +
    "<h3>見切り</h3><p>敵の予告の中に立ち、攻撃が届く直前に通常攻撃を当てると、その攻撃を打ち消して大ダメージを与えます。縮む輪が内側の円に重なるころが合図です。連打の途中では決まりません。0.6秒ほど手を止めてから打ちます（間に合わないときは輪が灰色になります）。スタミナを14使い、同じ相手には4.5秒（大型は7秒、ボスは12秒）間をおかないと決まりません。ボスはひるまず、受けた一撃だけが消えます。</p>" +
    "<h3>魔導書</h3><p>読むと技や心得を覚えます。技は4つの枠に、心得は「秘伝枠」に入れて使います。どの職でも使えるものと、魔法系統（魔法使い・僧侶・召喚士・錬金術師・吟遊詩人の系譜）だけのもの、1つの職だけのものがあります。</p>" +
    "<h3>転職と役職のレア度</h3><p>Lv.10、30、60、100に神殿で転職できます。派生で届くのは" +
    rankChip(1) +
    "まで。" +
    rankChip(2) +
    "と" +
    rankChip(3) +
    "は<b>転職の書</b>でしか就けません。初めての職に就くたびに刻印が増え、すべての能力が底上げされます。レジェンダリーに転職するとLv.1に戻り、その職までに覚えた役職スキルを失いますが、魔導書で覚えた技は残ります。</p>" +
    "<h3>戦い方</h3><p>名前の横の文字が弱点の属性です。弱点を突くと1.5倍。部族と群れは仲間を呼ぶので、凍結や煙幕で数を減らしましょう。ボスは近づくまで眠っています。</p>" +
    button("help", "操作方法", "wide"),
});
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
Object.assign(deeds, {
  bye: () => (hide(), true),
  serve: (id) => {
    Smith.reset();
    let [p, , set] = services[folkById[id].shop];
    Object.assign(view2, set || (p === "smith" ? { smith: "weapon" } : p === "tomes" ? { tome: "all" } : p === "shop" ? { shop: "heal" } : {}));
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
  q: (k, id) => Saga.act(k, id),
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
  rumor: () => {
    let cost = 60 + P.lv * 4;
    if (P.gold < cost) return;
    P.gold -= cost;
    let n = P.tally.rumor || 0;
    P.tally.rumor = n + 1;
    view2.rumor = rumors[n % rumors.length];
    sound("coin");
  },
  barter: (i) => {
    let [zone, n, id, count] = barter[+i];
    if (P.mats[zone] < n) return;
    P.mats[zone] -= n;
    giveGood(id, count);
    sound("coin");
  },
  face: (k, v) => {
    P.face[+k] = +v;
    sound("coin");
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
    if (t.rank > 1 || P.gold < cost) return;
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
  reroot: () => {
    if (!view2.again) {
      view2.again = true;
      show("career", true);
      return true;
    }
    view2.again = false;
    let off = reroot();
    if (off === false) return;
    sound("level");
    burst(P, "#fff0c0", 90, 4);
    announce("初心に還った", "新しい道を選ぼう" + (off.length ? "　" + off.join("、") + " を外した" : ""), "#fff0c0");
    show("job");
    return true;
  },
  strip: (i) => {
    let g = P.equip[+i];
    if (g.plain || P.items.length >= 60) return;
    P.items.push(g);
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
    sound("coin");
  },
  buy: (i) => {
    let g = stock()[+i];
    if (!g || P.gold < shopPrice(g) || P.items.length >= 60) return;
    P.gold -= shopPrice(g);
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
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    handles(cv);
    return true;
  }
  return { draw };
})();
