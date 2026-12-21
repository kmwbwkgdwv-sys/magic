"use strict";
// 2枚のシートから、所持品・商店・ショートカットに同じ絵を表示する。
const Artwork = (() => {
  const kinds = Object.keys(goods).filter((id) => id !== "xp145" && id !== "reset152");
  function tile(idx, second = false, edge = "#85724b", mark = "") {
    let col = idx % 5,
      row = Math.floor(idx / 5);
    // 行ごとに余白が違うため、切り出し窓の中心を微調整する。
    let y = (second ? [132, 373, 610, 847, 1087] : [131, 377, 616, 865, 1109])[row];
    let x = (second ? [137, 384, 630, 879, 1120] : [134, 381, 628, 875, 1118])[col];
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
  const ore = (k) => Harvest156.exclusive(k) ? Harvest156.art(k) :
    '<i aria-hidden="true" class="itile ore146" style="--ix:' +
    (100 * (k % 4)) / 3 +
    "%;--iy:" +
    25 * (k >> 2) +
    "%;--edge7:" +
    colors[k >> 2] +
    '"></i>';
  const seal = (k) =>
    '<i aria-hidden="true" class="itile seal146" style="--ix:' +
    50 * (k % 3) +
    "%;--iy:" +
    [0, 44.9, 91][Math.floor(k / 3)] +
    '%;--edge7:#ccaa64"></i>';
  const item = (g) => (g.id==="reset152"?'<i class="itile reset152" aria-hidden="true" style="--edge7:#71ffdc"></i>':g.id === "xp145" ? '<i class="itile xp150" aria-hidden="true" style="--edge7:#ffe39d"></i>' : tile(kinds.indexOf(g.id), false, g.color));
  // 16種類の完成品を見開きの羊皮紙に墨で描き、封蝋に等級の色を使う。
  const ink = [
    "M87 8 81 30 39 68 51 80 46 85 32 74 18 90 9 81 25 66 14 52 19 47 31 59 69 16ZM35 63 79 18",
    "M13 90 50 48C32 21 59 2 82 8Q56 11 61 33L76 21 86 37 72 45C82 47 90 39 92 29Q95 55 57 54L20 94Z",
    "M19 70 27 61Q38 20 89 11L59 48 39 68 52 76 44 82 32 75 19 91 9 84 21 71Z",
    "M12 13Q41 7 49 27Q72 34 73 52Q93 64 87 89L76 69 65 60Q56 39 41 37L28 23ZM12 13 87 89M16 85 86 16 65 23 78 34 86 16M26 75 11 77 10 90 23 89Z",
    "M44 91 44 54 32 44 9 38 24 29 40 32 50 6 60 32 76 29 91 38 68 44 56 54 56 91ZM50 27 43 39 50 48 57 39Z",
    "M24 71 14 45 16 19 28 16 33 34 33 10 46 9 49 32 51 10 63 13 64 34 71 19 82 25 77 55 62 75 60 89 25 88ZM23 50 44 44 59 50 50 57ZM25 72 62 75",
    "M13 89 7 82 58 36 52 27 93 6 75 47 65 41ZM58 36 86 14M51 43 29 34 33 46 50 50Z",
    "M19 9H72L84 20V88H19Q8 85 12 73V20Q12 10 19 9ZM23 17H71V71H23ZM16 80H77M47 22 56 38 69 45 55 51 47 65 39 51 26 45 39 38Z",
    "M8 83 43 49 25 31 47 8 90 50 68 74 50 57 16 92ZM36 42 58 20M57 62 79 39",
    "M10 18 26 8 34 20 66 20 74 8 90 18 80 28Q91 71 56 77L62 89H38L44 77Q9 71 20 28ZM30 29Q20 67 50 67Q80 67 70 29ZM40 29V66M51 29V66M62 29V66",
    "M11 89 6 82 71 15 80 24ZM52 15Q29 22 10 14Q11 43 28 53L43 37 58 34 64 49 47 67Q65 84 91 84Q73 57 86 41Z",
    "M13 46Q13 10 50 9Q87 10 87 46L81 81 59 92 64 62 80 47 56 54 54 80H46L44 54 20 47 36 62 41 92 19 81ZM50 11 43 42H57Z",
    "M7 20 31 9Q47 35 69 9L93 20 88 42 75 40 68 66 77 82 50 91 23 82 32 66 25 40 12 42ZM29 33 50 44 71 33 50 65ZM31 69 50 75 69 69",
    "M14 11 41 16 44 76 36 90 22 86 16 46 9 35ZM55 16 83 11 90 35 82 46 76 86 62 90 54 76ZM16 29 28 45 40 30ZM59 30 71 45 83 29Z",
    "M20 10 64 13 56 52 69 65Q90 66 91 83H17L14 61 24 56ZM16 24H64M18 74H85M22 41 56 34 23 52Z",
    "M45 7H55L61 23 86 47 50 93 14 47 39 23ZM50 27 28 48 50 78 72 48ZM50 37 60 48 50 62 40 48Z",
  ];
  function recipe(r) {
    if (!r) return "";
    return (
      '<i aria-hidden="true" class="itile recipe146" style="--edge7:' +
      colors[r.rank] +
      '">' +
      '<svg viewBox="0 0 100 100" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="3" fill-rule="evenodd"><path d="' +
      ink[r.i] +
      '"/></svg></i>'
    );
  }

  const gear = (g) => Herald152.icon(g)||legacy152(g);
  const legacy152 = (g) =>
    g.sig !== undefined && signatures[g.sig]
      ? '<i aria-hidden="true" class="itile relic144" style="--edge7:#eac889;--ix:' +
        (g.sig % 6) * 20 +
        "%;--iy:" +
        Math.floor(g.sig / 6) * 20 +
        '%"></i>'
      : (g.plain || g.initial9 || g.set === 1) && !g.slot && !g.wt
        ? Forge.icon(6)
        : g.eclipse
          ? Forge.icon(7)
          : g.axe
            ? Forge.axeIcon()
            : tile(
                g.slot ? 9 + g.slot : (g.wt ?? 0),
                true,
                colors[g.rank],
                g.sig !== undefined ? "専" : g.el ? elements[g.el] : g.relic ? "★" : g.gift ? "✦" : "",
              );
  const mat = (i) => tile(15 + i, true, zones[i].tint);
  const book = (l) => tile(18 + l.rank, false, ranks[l.rank].color, elements[jobs[l.steps[0]].el]);
  const tome = (rank, el, lore) => tile(18 + rank, false, tomeRanks[rank].color, lore ? "心" : elements[el]);
  function quick(pad, g) {
    if (pad.dataset.image === g.id) return;
    pad.dataset.image = g.id;
    pad.children[1].innerHTML = item(g);
    pad.setAttribute("aria-label", g.name);
    pad.title = g.name;
  }
  return {
    item,
    ore,
    seal,
    recipe,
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
    for (let el of document.body.children) if (el.id !== "rotate7" && el.tagName !== "SCRIPT") el.inert = stop;
    if (stop) {
      $("rotateInfo").textContent = P ? (online ? "マルチプレイ中もワールドの時間は進みます" : "ソロプレイを一時停止しています") : "";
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
