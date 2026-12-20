"use strict";
// 装備の並べ替え、試着時の比較と長押し操作。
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
  function list() {
    let all = P.items.map((g, i) => [g, i]).filter(([g]) => view2.slot < 0 || g.slot === view2.slot),
      by = view2.sort13 || "power";
    if (by === "power") all.sort((a, b) => fitScore(b[0]) - fitScore(a[0]));
    if (by === "rank") all.sort((a, b) => b[0].rank - a[0].rank || b[0].lv - a[0].lv);
    if (by === "new") all.reverse();
    return all;
  }
  // 一覧の描画は Pack141 でほかの所持品と共有する。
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
      Pack141.focusWorn(d.slot);
    } else {
      if (P.equip[d.slot].plain) return toast("初期装備は外せません");
      if (P.items.length >= BAG_MAX) return toast("バッグに空きがありません");
      deeds.strip(d.slot);
      Pack141.focusGear(P.items.at(-1));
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
      "最大HP が1ポイントにつき +10.5",
      "物理攻撃 +2.1",
      "魔法攻撃 +2.2、最大魔力 +2.2",
      "防御 +1.6",
      "移動・攻撃の速さ・会心が少し上がる",
    ];
    // v14.6: 装備から得ている分を見えるようにする。
    const fromGear = { atk: 0, mag: 0, def: 0, hp: 0 };
    for (const g of P.equip) {
      if (Temper.broken(g)) continue;
      const fit = g.slot || !job() || g.wt === job().type ? 1 : 0.7;
      for (const [k, v] of Object.entries(gearStats(g))) if (k in fromGear) fromGear[k] += v * fit;
    }
    // v14.6: 下にスクロールしなくても、振る・確かめる・決定するが1画面に収まる配置。
    return (
      '<div class="pack141 store142in stat146"><div class="top141"><div class="head146"><b>Lv.' +
      P.lv +
      "　" +
      jobName() +
      "</b> " +
      (job() ? rankChip(bonus) : "") +
      '<b class="pts146">残り ' +
      left +
      " ポイント</b>" +
      (planned() ? '<span class="up">（' + planned() + " ポイントを割り振り中）</span>" : "") +
      '</div></div><div class="body141"><div class="list141"><div class="stat13">' +
      stats
        .map(
          (s, i) =>
            '<div class="row"><div><b>' +
            s +
            "</b>　" +
            (P.stats[i] + jobAdd[i]) +
            (p[i] ? ' <b class="up">+' + p[i] + "</b>" : "") +
            '<small class="eff146">振った ' +
            P.stats[i] +
            " ＋ 職 " +
            jobAdd[i] +
            "　" +
            effect[i] +
            "</small></div>" +
            button("ap13:" + i + ":-1", "−", "", !p[i]) +
            button("ap13:" + i + ":1", "＋1", "", left < 1) +
            button("ap13:" + i + ":5", "＋5", "", left < 5) +
            "</div>",
        )
        .join("") +
      "</div>" +
      '<p class="note146">1レベルごとに3ポイント。Lvが5上がるたびに、レア度の分 +' +
      bonus +
      "。＋で仮に振って、右の変化を見てから「決定」。</p>" +
      (myLine() ? '<p class="note146"><b>固有特性</b>　' + myLine().trait + "</p>" : "") +
      Journey12.setStatus() +
      '</div><section class="side141"><div class="text141"><b>割り振ったあとの能力</b>' +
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
      '<div class="gear146"><b>装備から</b><span>攻撃 +' +
      Math.round(fromGear.atk) +
      "</span><span>魔攻 +" +
      Math.round(fromGear.mag) +
      "</span><span>防御 +" +
      Math.round(fromGear.def) +
      "</span><span>HP +" +
      Math.round(fromGear.hp) +
      "</span></div>" +
      '</div><div class="act141">' +
      button("apok13", "決定", "gold", !planned()) +
      button("apreset13", "やり直す", "", !planned()) +
      "</div></section></div></div>"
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
  return { preview, diff, list };
})();
