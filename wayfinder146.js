"use strict";
// 地形図と同じ座標で陣の位置を示す。支払いは発動時と完了時に再確認。
const Routes146 = (() => {
  const { tiers, stoneCost } = FieldCore;
  let source = "",
    target = "",
    pay = -1,
    focus = false;
  const altarOpen = () => P.echo9.claims.includes(1);
  function where(id) {
    if (id === "altar") {
      const p = gateOf(realms[12]);
      return { ...p, wx: wx(p.x), wz: wz(p.y), town: { id, name: "星蝕の祭壇", zone: 4, difficulty: 35 } };
    }
    return Waygate.list().find((g) => g.town.id === id);
  }
  const known = (id) => (id === "altar" ? altarOpen() : P.towns.includes(id));
  const price = (a, b) => {
    const value = Waygate.fee(a, b);
    return b.town.id === "altar" ? { ...value, base: 48, tier: 2, n: 3 } : value;
  };
  function quote(a, id, t) {
    if (!a || !Number.isInteger(t) || !tiers[t] || !known(id) || a.town.id === id) return null;
    const b = where(id);
    if (!b) return null;
    return { t, n: stoneCost(price(a, b).base, t) };
  }
  function selected(id, t) {
    return page === "waygate" && source === Waygate.here()?.town.id && target === id && pay === t;
  }
  const sites = () => [...Waygate.list(), ...(altarOpen() ? [where("altar")] : [])];
  function choose(id) {
    const a = Waygate.here(),
      b = where(id);
    if (!a || !b || a.town.id === id || (id === "altar" && !altarOpen())) return;
    source = a.town.id;
    target = id;
    pay = -1;
    if (page !== "waygate") focus = false;
    show("waygate", true);
    main.querySelector(".destinations149 [aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }
  deeds.pick146 = (id) => {
    if (page === "waygate") choose(id);
    return true;
  };
  deeds.gem146 = (k) => {
    if (page === "waygate" && Number.isInteger(+k) && tiers[+k]) {
      pay = +k;
      redraw();
    }
    return true;
  };
  deeds.zoom146 = () => {
    if (page === "waygate") {
      focus = !focus;
      redraw();
    }
    return true;
  };
  function redraw() {
    const top = main.querySelector(".destinations149")?.scrollTop || 0;
    show("waygate", true);
    const el = main.querySelector(".destinations149");
    if (el) el.scrollTop = top;
  }
  function map(a, b, mini = false) {
    if (!a || !b) return "";
    const x = (p) => (p.x * 1000) / SPAN,
      y = (p) => (p.y * 1000) / SPAN;
    const ax = x(a),
      ay = y(a),
      bx = x(b),
      by = y(b);
    const gap = Math.hypot(ax - bx, ay - by);
    const w = mini || focus ? Math.min(1000, Math.max(130, gap * 1.6)) : 1000;
    const left = clamp((ax + bx - w) / 2, 0, 1000 - w),
      top = clamp((ay + by - w) / 2, 0, 1000 - w);
    const f = w / 1000,
      r = Math.min(mini ? 49 : 25, gap / (f * 2.6));
    const path =
      "M" + ax + " " + ay + " Q" + ((ax + bx) / 2 + (by - ay) * 0.16) + " " + ((ay + by) / 2 + (ax - bx) * 0.16) + " " + bx + " " + by;
    const dots = mini
      ? ""
      : sites()
          .filter(
            (p) =>
              p.town.id !== source &&
              p.town.id !== target &&
              Math.hypot(x(p) - bx, y(p) - by) > 42 * f &&
              Math.hypot(x(p) - ax, y(p) - ay) > 42 * f,
          )
          .map(
            (p) =>
              '<g data-do="pick146:' +
              p.town.id +
              '" transform="translate(' +
              x(p) +
              " " +
              y(p) +
              ") scale(" +
              f +
              ')" fill="' +
              (known(p.town.id) ? "#fff4bc" : "#9faebd") +
              '"><title>' +
              p.town.name +
              '</title><circle r="14" stroke="#091427" stroke-width="6"/><circle r="37" fill="transparent"/></g>',
          )
          .join("");
    return (
      '<div class="route146"><svg role="img" aria-label="' +
      a.town.name +
      "から" +
      b.town.name +
      'への転移経路" viewBox="' +
      [left, top, w, w].join(" ") +
      '">' +
      '<image href="relief.webp?v=14.4" width="1000" height="1000"/><rect width="1000" height="1000" fill="#06142a" opacity=".21"/>' +
      '<path d="' +
      path +
      '" fill="none" stroke="#18182d" stroke-width="' +
      (mini ? 24 : 13) * f +
      '"/><path d="' +
      path +
      '" fill="none" stroke="#ffdc7b" stroke-width="' +
      (mini ? 14 : 8) * f +
      '" stroke-dasharray="' +
      (mini ? 35 : 21) * f +
      " " +
      (mini ? 15 : 9) * f +
      '"/>' +
      dots +
      '<g transform="translate(' +
      ax +
      " " +
      ay +
      ") scale(" +
      (r * f) / 24 +
      ')"><circle r="26" fill="#091931" stroke="#c9ffff" stroke-width="5"/><circle r="16" fill="#37ebff"/></g>' +
      '<g transform="translate(' +
      bx +
      " " +
      by +
      ") scale(" +
      (r * f) / 24 +
      ')"><circle r="45" fill="#ffb92d44" stroke="#ffe597" stroke-width="3"/><path d="M0-34 28 0 0 34-28 0Z" fill="#ffe698" stroke="#391808" stroke-width="6"/><path d="M0-14 10 0 0 14-10 0Z" fill="#9b450d"/></g>' +
      "</svg></div>"
    );
  }
  // SVG上の町からも選択できる。出発は必ず右の確認ボタンから。
  main.addEventListener("click", (ev) => {
    const mark = ev.target.closest(".route146 g[data-do]");
    if (page === "waygate" && mark) choose(mark.dataset.do.split(":")[1]);
  });
  function draw(a) {
    if (!a) return "<p>町の転移陣の上で使えます。</p>";
    const choices = sites()
      .filter((p) => p.town.id !== a.town.id)
      .sort((p, q) => Number(known(q.town.id)) - Number(known(p.town.id)) || price(a, p).m - price(a, q).m);
    if (source !== a.town.id || !choices.some((p) => p.town.id === target)) {
      source = a.town.id;
      target = choices[0].town.id;
      pay = -1;
      focus = false;
    }
    const b = where(target),
      town = b.town,
      cost = price(a, b),
      unlocked = known(target);
    const can = (i) => (P.stones[i] || 0) >= stoneCost(cost.base, i);
    if (pay < 0) {
      const first = tiers.findIndex((_, i) => can(i));
      pay = can(cost.tier) || first < 0 ? cost.tier : first;
    }
    const showCost = (i) => stoneCost(cost.base, i).toLocaleString();
    const townsList = choices
      .map((p) => {
        const id = p.town.id;
        return (
          '<button data-do="pick146:' +
          id +
          '" aria-pressed="' +
          (id === target) +
          '"><span>' +
          p.town.name +
          "</span><small>" +
          (known(id) ? "" : "未訪問　") +
          Math.round(price(a, p).m).toLocaleString() +
          " m</small></button>"
        );
      })
      .join("");
    const options = tiers
      .map(
        (s, i) =>
          '<button data-do="gem146:' +
          i +
          '" class="' +
          (!can(i) ? "lack146" : "") +
          '" aria-label="' +
          s.name +
          " 必要" +
          showCost(i) +
          "個 所持" +
          P.stones[i] +
          '個" aria-pressed="' +
          (pay === i) +
          '">' +
          iconChip(i, s, showCost(i)) +
          "</button>",
      )
      .join("");
    const loc = town.port != null ? rims12[town.port] : zones[town.zone];
    const action = unlocked
      ? button("tp13:" + target + ":" + pay, can(pay) ? "転移開始　×" + showCost(pay) + "　10秒" : "魔石が足りません", "gold", !can(pay))
      : button("townpin:" + target, "地図にピンを立てる", "gold");
    return (
      '<div class="store142in gate146"><section><div class="from146">出発　' +
      a.town.name +
      '</div><div class="destinations149">' +
      townsList +
      '</div></section><section class="atlas146"><div class="key146"><b>● 現在地</b>　◆ ' +
      (target === "altar" ? "祭壇入口" : "行き先") +
      button("zoom146", focus ? "全体" : "拡大") +
      '</div><div class="paper146">' +
      map(a, b) +
      "</div></section>" +
      '<section class="fee146"><div class="payScroll146"><strong>' +
      town.name +
      "</strong><div>" +
      loc.name +
      "　Lv." +
      (town.difficulty || loc.lv) +
      "　" +
      Math.round(cost.m).toLocaleString() +
      " m</div>" +
      '<div class="payTitle146">魔石を選択　<span>必要数 / 所持数</span></div><div class="options146">' +
      options +
      "</div>" +
      '<div class="explain146">' +
      (unlocked
        ? "10秒後、半径6 m以内のパーティー全員が移動。発動者だけが支払います。陣の外に出ると中止します。"
        : "未訪問の町です。歩いて訪れると転移できるようになります。") +
      "</div>" +
      "</div>" +
      action +
      "</section></div>"
    );
  }
  function iconChip(i, s, cost) {
    return (
      Forge.icon(i) +
      '<span><small style="color:' +
      s.color +
      '">' +
      s.name +
      "</small><b>" +
      cost +
      "</b> / " +
      (P.stones[i] || 0) +
      "</span>"
    );
  }
  return { page: draw, choose, map, where, quote, selected };
})();
