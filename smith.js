"use strict";
// 修理は町の鍛冶屋でのみ。スクロール中の誤タップで魔石を消費しないよう見積もりを挟む。
const Smith = (() => {
  const { max, left, broken, town, quote } = Temper;
  function meter(g) {
    const v = left(g),
      top = max(g),
      pct = (v / top) * 100;
    return (
      '<span class="wearMeter" style="--dur:' +
      pct +
      "%;--alloy:" +
      (v === 0 ? "#ff8982" : pct <= 20 ? "#ffb971" : "#87d7bd") +
      '"><i></i>' +
      (v === 0 ? "破損 " : "") +
      "耐久 " +
      v +
      " / " +
      top +
      "</span>"
    );
  }
  function hud() {
    let worst = null,
      n = 0;
    for (let g of P.equip) {
      if (broken(g)) n++;
      if (!worst || left(g) / max(g) < left(worst) / max(worst)) worst = g;
    }
    const el = $("wear11");
    el.hidden = !worst || left(worst) / max(worst) > 0.2;
    if (el.hidden) return;
    dataText(
      el,
      n
        ? "破損 " + n + "部位" + (broken(P.equip[0]) ? " ・ 素手" : " ・ 要修理")
        : slotNames[worst.slot] + "　耐久 " + left(worst) + " / " + max(worst),
    );
  }
  const risk = () =>
    "死亡時 −" + Temper.loss(P.gold) + " G（20%）　帰還先　" + (townOf(P.shelter11) || townOf("mirte")).name + "の宿屋";
  const rate = (q) => {
    const t = q.list ? Math.max(...q.list.map((x) => Temper.standard(x.g))) : Temper.standard(q.g || q);
    return '<span class="rate11">' + q.gold + " G ＋ " + FieldCore.tiers[t].name + " ×" + q.n + "</span>";
  };
  function summary() {
    const count = P.equip.filter(broken).length;
    return (
      '<div class="tools11">' +
      (count ? '<b class="down">破損 ' + count + "部位　効果停止中</b>" : "<small>武器は攻撃時、防具・装飾は被弾時に消耗</small>") +
      button("anvil", town() ? "鍛冶屋へ" : "鍛冶屋は町にあります", "", !town()) +
      "</div>"
    );
  }
  let pending,
    tier = 0,
    note = "";
  function reset() {
    pending = null;
    tier = 0;
    note = "";
  }
  function visit() {
    reset();
    let t = town();
    if (!t) {
      show("retreat11");
      return true;
    }
    view2.town = t.id;
    view2.smith = "mend";
    view2.trial = null;
    show("smith");
    return true;
  }
  // v13: 町へ戻る無料の転移はなくした。道案内だけを出す。
  function leave() {
    const t = townOf(P.shelter11) || townOf("mirte");
    return deeds.townpin(t.id);
  }
  function retreat() {
    const t = townOf(P.shelter11) || townOf("mirte");
    return (
      wallet() +
      "<h3>町で装備を修理</h3><p>" +
      risk() +
      "。魔石や装備は失いません。</p><p>鍛冶屋は町や村にあります。歩いて戻るか、町の転移陣を使ってください。</p>" +
      button("home11", t.name + "へ道案内", "wide gold") +
      button("bye", "ここに残る", "wide")
    );
  }
  function article({ g, label }) {
    return (
      '<div class="item11">' +
      Artwork.gear(g) +
      '<div><b style="color:' +
      colors[g.rank] +
      '">' +
      g.name +
      (g.plus ? " ＋" + g.plus : "") +
      "</b><small>" +
      grades[g.rank] +
      " ・ " +
      label +
      " ・ " +
      slotNames[g.slot] +
      "</small>" +
      meter(g) +
      "</div></div>"
    );
  }
  function list() {
    if (!town()) return retreat();
    if (pending) return confirm();
    let all = Temper.entries(),
      worn = Temper.bill("worn");
    const h =
      '<div class="bench11"><div class="summary11"><strong>鍛冶屋　装備の修理</strong><span>' +
      (note || "耐久を最大まで回復します。使う魔石は見積もりで選べます。") +
      "</span></div>";
    return (
      h +
      (worn.list.length > 1
        ? '<div class="total11"><b>装備中の ' +
          worn.list.length +
          " 点</b>" +
          rate(worn) +
          button("estimate:worn", "一括見積もり", "gold") +
          "</div>"
        : "") +
      (all.length ? '<div class="pack-grid c6 repairs145" style="--cols:6">'+all.map(({g,key,label}) =>
          '<button type="button" class="cell141" style="--accent:'+colors[g.rank]+'" data-do="estimate:'+key+'"><span class="pic141">'+Artwork.gear(g)+
          (label==="装備中"?'<em class="flag141">装</em>':"")+'</span><span class="label141">'+safeText(g.name)+(g.plus?" +"+g.plus:"")+'</span><span class="sub141" style="color:'+(left(g)?"#f8d9a7":"#ff9880")+'">耐久 '+left(g)+' / '+max(g)+'</span></button>'
        ).join("")+'</div>' :
        "<p>すべての装備が万全です。</p>") +
      "<details><summary>修理料金と耐久のしくみ</summary><p>耐久0では装備の効果が止まり、武器は素手に切り替わります。修理後は装備中の効果が戻ります。全損で新品価格の約7.5％と魔石が必要です。消耗度に比例して安くなります。上位の魔石で払うと魔石の数もゴールドも大きく減り、下位の魔石では両方が増えます。下表はLv.10・標準の魔石の例です。</p>" +
      grades
        .map(
          (name, i) =>
            '<div class="fee11"><span style="color:' +
            colors[i] +
            '">' +
            name +
            "</span>耐久 " +
            max({ rank: i }) +
            "　" +
            rate({ rank: i, ...quote({ value: gearPower(10,i), rank: i, dur: 0 }) }) +
            "</div>",
        )
        .join("") +
      "</details></div>"
    );
  }
  function confirm() {
    const q = { ...pending, n: Temper.costAt(pending, tier), gold: Temper.goldAt(pending, tier) },
      rec = Math.max(...q.list.map((x) => Temper.standard(x.g))),
      s = FieldCore.tiers[tier],
      lack = P.stones[tier] < q.n || P.gold < q.gold;
    return (
      '<div class="bench11"><div class="summary11"><strong>修理の見積もり</strong><span>' +
      (q.list.length === 1 ? q.list[0].g.name : "装備中の " + q.list.length + "点") +
      "　→　耐久全回復</span></div>" +
      '<div class="choice11">' +
      FieldCore.tiers
        .map((s, i) =>
          button(
            "ore11:" + i,
            Forge.icon(i) +
              "<span>" +
              s.name +
              '<small class="' +
              (P.stones[i] < Temper.costAt(q, i) ? "down" : "up") +
              '">' +
              (rec === i ? "標準 " : "") +
              "必要 " +
              Temper.costAt(q, i) +
              " / 所持 " +
              P.stones[i] +
              '</small><em class="' +
              (P.gold < Temper.goldAt(q, i) ? "down" : "") +
              '">' +
              Temper.goldAt(q, i).toLocaleString("ja-JP") +
              " G</em></span>",
            tier === i ? "chosen" : "",
          ),
        )
        .join("") +
      "</div>" +
      '<div class="total11"><div><b>支払い</b>　' +
      q.gold +
      " G ＋ " +
      s.name +
      " ×" +
      q.n +
      "<br><small>" +
      (lack
        ? '<b class="down">' +
          [
            q.gold > P.gold ? q.gold - P.gold + " G 不足" : "",
            q.n > P.stones[tier] ? s.name + " があと" + (q.n - P.stones[tier]) + "個必要" : "",
          ]
            .filter(Boolean)
            .join(" / ") +
          "</b>"
        : "支払い後　" + (P.gold - q.gold) + " G ・ " + s.name + " ×" + (P.stones[tier] - q.n)) +
      "</small></div>" +
      button("no11", "戻る") +
      button("pay11", "修理する", "gold", lack) +
      "</div><small>標準の魔石より1段階上の魔石なら必要数は半分（最低1個）、ゴールドは45％に。2段階上なら20％、3段階上なら10％です。1段階下の魔石では必要数が2倍、ゴールドが1.5倍になり、下がるほど増えます。一括時は各品ごとに計算して合計します。</small>" +
      q.list
        .map(
          (x) =>
            '<div class="row11">' +
            article(x) +
            '<span class="rate11">' +
            Temper.goldAt({ list: [x] }, tier) +
            " G ＋ " +
            s.name +
            " ×" +
            Temper.costAt({ list: [x] }, tier) +
            "</span>" +
            "</div>",
        )
        .join("") +
      "</div>"
    );
  }
  function select(id) {
    let bill = Temper.bill(id);
    if (!town() || !bill.n) return;
    pending = bill;
    tier = Math.max(...bill.list.map((x) => Temper.standard(x.g)));
    note = "";
    show("smith");
    return true;
  }
  function pay() {
    if (!pending || page !== "smith" || view2.smith !== "mend") return;
    const q = pending;
    if (!Temper.pay(q, tier)) {
      reset();
      note = "所持数と装備を確認してください。";
      return;
    }
    const result =
      (q.list.length === 1 ? q.list[0].g.name : q.list.length + "点") +
      " を修理しました。−" +
      Temper.goldAt(q, tier) +
      " G ・ " +
      FieldCore.tiers[tier].name +
      " −" +
      Temper.costAt(q, tier);
    reset();
    note = result;
    sound("coin");
    updateHUD();
  }
  Object.assign(deeds, {
    anvil: visit,
    home11: leave,
    estimate: select,
    no11: reset,
    pay11: pay,
    ore11: (i) => {
      if (pending && FieldCore.tiers[+i]) tier = +i;
    },
  });
  pages.retreat11 = retreat;
  headings.retreat11 = "修理と帰還";
  return {
    meter,
    hud,
    risk,
    summary,
    list,
    reset,
    get estimating() {
      return !!pending;
    },
  };
})();
