"use strict";
// 2枚のシートから、所持品・商店・ショートカットに同じ絵を表示する。
const Artwork = (() => {
  const kinds = Object.keys(goods);
  function tile(idx, second = false, edge = "#85724b", mark = "") {
    let col = idx % 5,
      row = Math.floor(idx / 5);
    // 行ごとに余白が違うため、切り出し窓の中心を微調整する。
    let y = (second ? [132, 373, 610, 847, 1087] : [131, 377, 616, 865, 1109])[
      row
    ];
    let x = (second ? [137, 384, 630, 879, 1120] : [134, 381, 628, 875, 1118])[
      col
    ];
    let size = second ? 239 : 238;
    return (
      '<i aria-hidden="true" class="itile ' +
      (second ? "kit" : "food") +
      '" style="--ix:' +
      ((x - size / 2) / (1254 - size)) * 100 +
      "%;--iy:" +
      ((y - size / 2) / (1254 - size)) * 100 +
      "%;--edge7:" +
      edge +
      '">' +
      (mark ? "<b>" + mark + "</b>" : "") +
      "</i>"
    );
  }
  const item = (g) => g.id==="xp145" ? '<svg class="itile elixir145" viewBox="0 0 64 64" aria-hidden="true"><path fill="#95703b" stroke="#ffe1a1" stroke-width="2" d="M23 5h18v10H23z"/><path fill="#38224b" stroke="#ffeaa8" stroke-width="3" d="M24 15h16v9a19 19 0 1 1-16 0z"/><path fill="#e89229" d="M17 35q7 4 15 0t15 0a16 16 0 1 1-30 0"/><path fill="#fff7c6" d="m32 26 4 11 10 3-10 3-4 10-4-10-10-3 10-3zm18-15 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path stroke="#fff8be" stroke-width="4" stroke-linecap="round" d="M21 16h22"/></svg>' : tile(kinds.indexOf(g.id), false, g.color);
  const gear = (g) =>
    g.sig!==undefined&&signatures[g.sig]?'<i aria-hidden="true" class="itile relic144" style="--edge7:#eac889;--ix:'+(g.sig%6*20)+'%;--iy:'+Math.floor(g.sig/6)*20+'%"></i>':
    (g.plain||g.initial9||g.set===1)&&!g.slot&&!g.wt?Forge.icon(6):g.eclipse?Forge.icon(7):g.axe?Forge.axeIcon():
    tile(
      g.slot ? 9 + g.slot : (g.wt ?? 0),
      true,
      colors[g.rank],
      g.sig !== undefined
        ? "専"
        : g.el
          ? elements[g.el]
          : g.relic
            ? "★"
            : g.gift
              ? "✦"
              : "",
    );
  const mat = (i) => tile(15 + i, true, zones[i].tint);
  const book = (l) =>
    tile(
      18 + l.rank,
      false,
      ranks[l.rank].color,
      elements[jobs[l.steps[0]].el],
    );
  const tome = (rank, el, lore) =>
    tile(18 + rank, false, tomeRanks[rank].color, lore ? "心" : elements[el]);
  function quick(pad, g) {
    if (pad.dataset.image === g.id) return;
    pad.dataset.image = g.id;
    pad.children[1].innerHTML = item(g);
    pad.setAttribute("aria-label", g.name);
    pad.title = g.name;
  }
  return {
    item,
    gear,
    mat,
    book,
    tome,
    quick,
    coin: tile(22),
    chest: tile(23),
    bag: tile(24),
  };
})();
const Landscape = (() => {
  const portrait = () => Screen144.size.h >= Screen144.size.w;
  let blocked;
  const refresh = () => {
    Screen144.measure();
    const stop = portrait();
    if (stop === blocked) return;
    blocked = stop;
    document.body.classList.toggle("portraitOnly", stop);
    for (let el of document.body.children)
      if (el.id !== "rotate7" && el.tagName !== "SCRIPT") el.inert = stop;
    if (stop) {
      $("rotateInfo").textContent = P
        ? online
          ? "マルチプレイ中もワールドの時間は進みます"
          : "ソロプレイを一時停止しています"
        : "";
      document.activeElement?.blur();
      drag = null;
      reset();
      if (P && hero.stride) {
        hero.stride.ax = hero.stride.az = 0;
        hero.moving = false;
        sendPosition(true);
      }
    } else if (renderer) resize();
  };
  window.addEventListener("resize", refresh);
  window.addEventListener("pageshow", refresh);
  for (const e of ["keydown", "pointerdown", "click", "submit", "wheel"])
    window.addEventListener(
      e,
      (event) => {
        if (portrait()) {
          event.stopImmediatePropagation();
          event.preventDefault();
        }
      },
      { capture: true, passive: false },
    );
  return { portrait, refresh };
})();
