"use strict";
// v13 装備の画面。左に姿と装備欄、右に持ち物を並べ、下へ送らなくても全部が見えるようにする。
// 持ち物を長押しして装備欄へ動かすと装備、装備欄を長押しして一覧へ動かすと外せる。
// ステータスの割り振りは、決定する前に「上げたらどうなるか」を確かめられる。
const Armory = (() => {
  // P を一時的に書き換えて能力を計算し、必ず元に戻す。
  function preview(change) {
    let eq = P.equip.slice(),
      st = P.stats.slice();
    try {
      change();
      return calc();
    } finally {
      P.equip = eq;
      P.stats = st;
    }
  }
  const keys = [
    ["hp", "HP", (v) => Math.round(v)],
    ["atk", "攻撃", (v) => Math.round(v)],
    ["mag", "魔攻", (v) => Math.round(v)],
    ["def", "防御", (v) => Math.round(v)],
    ["speed", "移動", (v) => Math.round(v)],
    ["crit", "会心", (v) => Math.round(v * 100) + "%"],
  ];
  function diff(a, b, only) {
    return keys
      .filter(([k]) => !only || only.includes(k))
      .map(([k, name, f]) => {
        let x = a[k],
          y = b[k],
          d = y - x,
          tiny = Math.abs(d) < (k === "crit" ? 0.001 : 0.5);
        return (
          "<span>" +
          name +
          " " +
          f(x) +
          (tiny ? "" : '<b class="' + (d > 0 ? "up" : "down") + '"> → ' + f(y) + "</b>") +
          "</span>"
        );
      })
      .join("");
  }
  // ---- 装備の画面 ----
  const pick = () => view2.pick13;
  function selected() {
    let p = pick();
    if (typeof p === "string" && p[0] === "e") return { g: P.equip[+p.slice(1)], worn: +p.slice(1) };
    if (P.items[p]) return { g: P.items[p], i: p };
    return null;
  }
  function list() {
    let all = P.items.map((g, i) => [g, i]).filter(([g]) => view2.slot < 0 || g.slot === view2.slot),
      by = view2.sort13 || "power";
    if (by === "power") all.sort((a, b) => fitScore(b[0]) - fitScore(a[0]));
    if (by === "rank") all.sort((a, b) => b[0].rank - a[0].rank || b[0].lv - a[0].lv);
    if (by === "new") all.reverse();
    return all;
  }
  const short = (g) => String(g.name || "").replace(/^.*?の/, "").slice(0, 7);
  function tile(g, i) {
    let d = fitScore(g) - fitScore(P.equip[g.slot]),
      mark = !wearable(g) ? '<em class="no">×</em>' : Math.abs(d) < 0.5 ? "" : d > 0 ? '<em class="up">▲</em>' : '<em class="down">▼</em>';
    return (
      '<button class="it13 r' +
      g.rank +
      (pick() === i ? " on" : "") +
      (Temper.broken(g) ? " broke" : "") +
      '" data-do="pick13:' +
      i +
      '" data-i="' +
      i +
      '" data-slot="' +
      g.slot +
      '">' +
      Artwork.gear(g) +
      "<b>" +
      short(g) +
      "</b><small>Lv." +
      g.lv +
      (g.plus ? " ＋" + g.plus : "") +
      "</small>" +
      mark +
      "</button>"
    );
  }
  function slotTile(g, s) {
    let hot = selected()?.g?.slot === s && selected().i !== undefined;
    return (
      '<button class="sl13 r' +
      g.rank +
      (pick() === "e" + s ? " on" : "") +
      (hot ? " want" : "") +
      (Temper.broken(g) ? " broke" : "") +
      '" data-do="pick13:e' +
      s +
      '" data-worn="' +
      s +
      '">' +
      Artwork.gear(g) +
      "<span><small>" +
      slotNames[s] +
      "</small><b>" +
      short(g) +
      "</b>" +
      Smith.meter(g) +
      "</span></button>"
    );
  }
  function detail() {
    let s = selected();
    if (!s)
      return '<div class="det13"><p>持ち物を押すと、くわしい性能と、装備したときの変化が出ます。</p>' + seg(button("best", "単品の強さで装備") + button("outer", "外縁の装備を交換", "gold")) + "</div>";
    let g = s.g,
      town = !!Temper.town(),
      after = s.i !== undefined && wearable(g) ? preview(() => (P.equip[g.slot] = g)) : null;
    return (
      '<div class="det13">' +
      gearCard(g, s.i !== undefined) +
      (after ? '<div class="cmp13">' + diff(A, after) + "</div>" : "") +
      seg(
        s.i !== undefined
          ? (wearable(g) ? button("equip:" + s.i, "装備する", "gold") : button("", barred(g), "", true)) +
              tryButton("items." + s.i) +
              button("sell:" + s.i, town ? "売る " + sellPrice(g) + " G" : "売却は町で", "", !town)
          : g.plain
            ? "<b>初期装備</b>"
            : button("strip:" + s.worn, "外す"),
      ) +
      "</div>"
    );
  }
  function gear() {
    let all = list();
    return (
      '<div class="arm13">' +
      '<div class="arm13-left">' +
      mirror +
      '<div class="arm13-slots">' +
      P.equip.map((g, s) => slotTile(g, s)).join("") +
      "</div>" +
      Smith.summary() +
      Journey12.setStatus() +
      "</div>" +
      '<div class="arm13-right">' +
      '<div class="arm13-bar">' +
      [[-1, "全部"], ...slotNames.map((n, i) => [i, n === "アクセサリー" ? "装飾" : n])].map(([i, n]) => button("tab:slot:" + i, n, view2.slot === i ? "chosen" : "")).join("") +
      '<select data-sort13 aria-label="並べ方">' +
      [["power", "強い順"], ["rank", "レア度順"], ["new", "新しい順"]].map(([k, n]) => '<option value="' + k + '"' + ((view2.sort13 || "power") === k ? " selected" : "") + ">" + n + "</option>").join("") +
      "</select><small>" +
      P.items.length +
      " / 60</small></div>" +
      '<div class="arm13-grid">' +
      (all.map(([g, i]) => tile(g, i)).join("") || "<p>持ち物はありません。</p>") +
      "</div>" +
      '<small class="arm13-hint">長押ししたまま左の装備欄へ動かすと装備。装備欄を長押しして一覧へ動かすと外せます。</small>' +
      "</div>" +
      detail() +
      "</div>"
    );
  }
  const bagOld = pages.bag;
  pages.bag = () => {
    if (view2.bag !== "gear") return bagOld();
    return (
      '<div class="armtop13"><b class="wallet7">' +
      Artwork.coin +
      P.gold +
      " G</b>" +
      tabs("bag", view2.bag, [
        ["gear", "装備"],
        ["goods", "道具"],
        ["tomes", "魔導書"],
        ["mats", "素材"],
        ["stones", "魔石"],
      ]) +
      "</div>" +
      gear()
    );
  };
  Object.assign(deeds, {
    pick13: (i) => {
      view2.pick13 = i[0] === "e" ? i : +i;
      view2.trial = null;
    },
  });
  main.addEventListener("change", (e) => {
    if (e.target.matches?.("[data-sort13]")) {
      view2.sort13 = e.target.value;
      show(page, true);
    }
  });
  // ---- 長押しで動かして装備する ----
  let hold = null,
    drag = null,
    eatClick = 0;
  const clearHot = () => document.querySelectorAll(".hot13").forEach((x) => x.classList.remove("hot13"));
  function targetAt(x, y, d = drag) {
    let el = document.elementFromPoint(x, y);
    if (!d || !el) return null;
    if (d.from === "item") {
      let s = el.closest?.(".sl13, .arm13-doll, .mirror8");
      if (!s) return null;
      if (s.classList.contains("sl13")) return +s.dataset.worn === d.slot ? s : "bad";
      return document.querySelector('.sl13[data-worn="' + d.slot + '"]');
    }
    return el.closest?.(".arm13-right") || null;
  }
  function begin(e, el) {
    let r = el.getBoundingClientRect(),
      ghost = el.cloneNode(true);
    ghost.className += " ghost13";
    ghost.style.cssText = "position:fixed;left:0;top:0;width:" + r.width + "px;height:" + r.height + "px;pointer-events:none;z-index:60";
    document.body.append(ghost);
    drag = {
      el,
      ghost,
      from: el.classList.contains("it13") ? "item" : "worn",
      i: +el.dataset.i,
      slot: el.classList.contains("it13") ? +el.dataset.slot : +el.dataset.worn,
      w: r.width,
      h: r.height,
    };
    el.classList.add("lift13");
    document.body.classList.add("drag13");
    if (drag.from === "item") document.querySelector('.sl13[data-worn="' + drag.slot + '"]')?.classList.add("want");
    move(e.clientX, e.clientY);
    navigator.vibrate?.(15);
  }
  function move(x, y) {
    drag.x = x;
    drag.y = y;
    drag.ghost.style.transform = "translate(" + (x - drag.w / 2) + "px," + (y - drag.h * 0.8) + "px) scale(1.08)";
    clearHot();
    let t = targetAt(x, y);
    if (t && t !== "bad") t.classList.add("hot13");
  }
  function end(x, y, cancel) {
    let d = drag;
    drag = null;
    // 指を離した位置は、最後に動いた位置を使う（端末によっては離した瞬間の座標が来ない）。
    x = d.x ?? x;
    y = d.y ?? y;
    clearHot();
    d.ghost.remove();
    d.el.classList.remove("lift13");
    document.body.classList.remove("drag13");
    eatClick = performance.now();
    if (cancel) return;
    let t = targetAt(x, y, d);
    if (!t) return;
    if (t === "bad") return toast(slotNames[d.slot] + "の欄へ動かしてください");
    if (d.from === "item") {
      let g = P.items[d.i];
      if (!g) return;
      if (!wearable(g)) return toast(barred(g));
      deeds.equip(d.i);
      view2.pick13 = "e" + d.slot;
    } else {
      if (P.equip[d.slot].plain) return toast("初期装備は外せません");
      deeds.strip(d.slot);
      view2.pick13 = null;
    }
    save();
    show(page, true);
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      let el = e.target.closest?.("#shade .it13, #shade .sl13");
      if (!el || drag) return;
      hold = { el, x: e.clientX, y: e.clientY, id: e.pointerId, timer: 0, t0: performance.now() };
      hold.timer = setTimeout(() => {
        if (!hold || hold.el !== el) return;
        begin({ clientX: hold.x, clientY: hold.y }, el);
        hold = null;
      }, 330);
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (drag) {
        e.preventDefault();
        move(e.clientX, e.clientY);
        return;
      }
      if (hold && e.pointerId === hold.id) {
        // 端末が忙しくてタイマーが遅れても、長押しの時間が過ぎていれば動かし始める。
        if (performance.now() - hold.t0 >= 330) {
          clearTimeout(hold.timer);
          let el = hold.el;
          hold = null;
          begin(e, el);
          return;
        }
        if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) {
          clearTimeout(hold.timer);
          hold = null;
        }
      }
    },
    { capture: true, passive: false },
  );
  const up = (cancel) => (e) => {
    if (hold) {
      clearTimeout(hold.timer);
      hold = null;
    }
    if (drag) end(e.clientX, e.clientY, cancel);
  };
  document.addEventListener("pointerup", up(false), true);
  document.addEventListener("pointercancel", (e) => drag && end(e.clientX, e.clientY, true), true);
  // 動かしている間は、一覧が一緒に流れないようにする。
  document.addEventListener("touchmove", (e) => drag && e.cancelable && e.preventDefault(), { passive: false });
  // 動かし終えた直後のタップは、ボタンとして扱わない。
  document.addEventListener(
    "click",
    (e) => {
      if (performance.now() - eatClick < 350 && e.target.closest?.("#shade")) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  document.addEventListener("contextmenu", (e) => e.target.closest?.(".it13, .sl13") && e.preventDefault());

  // ---- ステータスの割り振り（決定する前に変化を見る） ----
  const plan = () => (view2.ap13 ??= [0, 0, 0, 0, 0]);
  const planned = () => plan().reduce((a, b) => a + b, 0);
  function statusPage() {
    let bonus = jobRank(),
      p = plan(),
      left = P.ap - planned(),
      after = planned() ? preview(() => (P.stats = P.stats.map((v, i) => v + p[i]))) : null,
      jobAdd = [0, 0, 0, 0, 0];
    for (let id of P.jobs) jobAdd[jobs[id].focus] += jobs[id].bonus;
    const effect = [
      "最大HP が1ポイントにつき +12",
      "物理攻撃 +2.6",
      "魔法攻撃 +2.7、最大魔力 +2.4",
      "防御 +1.9",
      "移動・攻撃の速さ・会心が少し上がる",
    ];
    return (
      "<p>Lv." +
      P.lv +
      "　" +
      jobName() +
      " " +
      (job() ? rankChip(bonus) : "") +
      "</p><b>残り " +
      left +
      " ポイント</b>" +
      (planned() ? "　<span class=up>（" + planned() + " ポイントを割り振り中）</span>" : "") +
      sub("1レベルごとに3ポイント。Lvが5上がるたびに、レア度の分 +" + bonus + "。＋で仮に振って、下の変化を見てから「決定」を押します。") +
      '<div class="stat13wrap"><div class="stat13">' +
      stats
        .map(
          (s, i) =>
            '<div class="row"><div><b>' +
            s +
            "</b>　基礎 " +
            (P.stats[i] + jobAdd[i]) +
            (p[i] ? ' <b class="up">+' + p[i] + "</b>" : "") +
            sub("振った " + P.stats[i] + " ＋ 職の補正 " + jobAdd[i] + "　／　" + effect[i]) +
            "</div>" +
            button("ap13:" + i + ":-1", "−", "", !p[i]) +
            button("ap13:" + i + ":1", "＋1", "", left < 1) +
            button("ap13:" + i + ":5", "＋5", "", left < 5) +
            "</div>",
        )
        .join("") +
      "</div><div class=\"side13\"><b>割り振ったあとの能力</b>" +
      '<div class="cmp13 big13">' +
      diff(A, after || A) +
      "<span>MP " +
      A.mp +
      (after && after.mp !== A.mp ? '<b class="up"> → ' + after.mp + "</b>" : "") +
      "</span><span>攻撃間隔 " +
      A.rate.toFixed(2) +
      "秒" +
      (after && Math.abs(after.rate - A.rate) > 0.004 ? '<b class="up"> → ' + after.rate.toFixed(2) + "秒</b>" : "") +
      "</span></div>" +
      seg(button("apok13", "決定", "gold", !planned()) + button("apreset13", "やり直す", "", !planned())) +
      "</div>" +
      button("career", "転職の恩恵　刻印 " + careerPoints() + " ・ 全能力 +" + percent(careerBoost()), "wide") +
      (myLine() ? "<h3>固有特性</h3>" + myLine().trait : "") +
      Journey12.setStatus()
    );
  }
  pages.status = statusPage;
  // 町の外で店などを開こうとしたとき。
  pages.away13 = () => {
    let near = towns
        .map((t) => [t, Math.hypot(wx(P.x) - t.cx, wz(P.y) - t.cz)])
        .sort((a, b) => a[1] - b[1])[0],
      name = headings[view2.away13] || "この施設";
    return (
      "<p><b>" +
      name +
      "</b>は、町や村の中でしか使えません。</p>" +
      (P.d < 0 && near ? "<p>いちばん近いのは " + near[0].name + "（約 " + Math.round(near[1]) + " m）。</p>" + button("townpin:" + near[0].id, near[0].name + "へ道案内", "wide gold") : "<p>地上に戻ってから町へ向かってください。</p>")
    );
  };
  headings.away13 = "町の施設";
  Object.assign(deeds, {
    ap13: (i, n) => {
      let p = plan(),
        left = P.ap - planned();
      p[+i] = Math.max(0, p[+i] + Math.min(+n, left));
    },
    apok13: () => {
      let p = plan(),
        n = Math.min(P.ap, planned());
      if (!n) return;
      for (let i = 0; i < 5; i++) P.stats[i] += p[i];
      P.ap -= n;
      view2.ap13 = [0, 0, 0, 0, 0];
      refresh();
      sound("level");
      toast("ステータスを割り振りました");
    },
    apreset13: () => {
      view2.ap13 = [0, 0, 0, 0, 0];
    },
  });
  return { preview, diff };
})();
