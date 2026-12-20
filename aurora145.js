"use strict";
// 各章の紋章は同じ48単位の版面で描き、端末の解像度で縁がぼけないようにする。
const Aurora145 = (() => {
  const glyph = {
    bag: "M11 17Q11 9 24 9T37 17L39 38Q24 43 9 38Z M18 10V6Q24 3 30 6V10 M10 18L24 26 38 18 M13 24V35H35V24 M21 28H27V22H21Z M9 20L5 23V35L9 36 M39 20L43 23V35L39 36",
    log: "M32 8H12Q7 8 7 14V18H13 M13 13V35Q13 40 18 40H37 M24 34Q24 40 18 40M24 34H42Q42 40 37 40Q32 40 32 34V25 M18 16H26M18 21H23M18 27H21 M25 29L35 11L43 5L42 14L36 21L32 22L32 25Z",
    map: "M5 12L17 6L31 12L43 6V36L31 42L17 36L5 42Z M17 6V36 M31 12V42 M9 26L14 22M20 21L26 25L29 22M38 15A3 3 0 1 1 37.9 15Z M35 30L39 27",
    status:
      "M24 5L40 12V24Q39 34 24 43Q9 34 8 24V12Z M13 16L24 11L35 16V24Q33 31 24 37Q15 31 13 24Z M24 13L26 21L32 23L26 25L24 33L22 25L16 23L22 21Z",
    skill:
      "M24 3L31 17L45 24L31 31L24 45L17 31L3 24L17 17Z M24 13L28 24L24 35L20 24Z M10 10Q24 19 38 10Q29 24 38 38Q24 29 10 38Q19 24 10 10Z",
    towns:
      "M5 40H43 M8 40V18L13 10L18 18V28 M30 28V18L35 10L40 18V40 M18 23V13L24 3L30 13V23 M20 40V34A4 4 0 0 1 28 34V40 M11 27H37M12 21H14 M34 21H36 M23 16H25V21H23Z",
    book: "M24 14Q15 7 5 9V35Q17 34 24 41Q31 34 43 35V9Q33 7 24 14V40 M10 15L18 17M10 21L18 23M10 27L18 29 M34 14L36 20L40 22L36 24L34 30L32 24L28 22L32 20Z",
    tree: "M24 40V21 M19 42H29M24 5L30 13L24 21L18 13Z M24 34L10 21M24 34L38 21 M10 13L15 18L10 23L5 18Z M38 13L43 18L38 23L33 18Z M24 38Q12 39 6 29L15 31M24 38Q36 39 42 29L33 31",
    pets13:
      "M6 6L17 14L24 11L31 14L42 6L38 22L42 28L32 33L24 43L16 33L6 28L10 22Z M17 14L24 25L31 14 M13 23L20 26L16 27Z M35 23L28 26L32 27Z M21 33H27L24 36Z",
    outer:
      "M4 37L16 15L23 26L30 10L45 37Z M10 28L15 26L18 29L20 26 M25 22L30 20L35 24L37 22M18 37L23 26 M11 7V13 M8 10H14 M33 39L39 42H9",
    echoes:
      "M34 34A17 17 0 1 1 21 7Q12 21 26 31Q31 34 34 34Z M33 5L35 14L43 17L35 20L33 29L30 20L22 17L30 14Z M8 34L5 40M11 37L10 42",
    guide:
      "M24 7A17 17 0 1 1 23.99 7Z M24 3V10 M24 38V45 M3 24H10 M38 24H45 M35 13L28 28L13 35L20 20Z M20 20L28 28 M24 22V26",
    crew13:
      "M16 19A8 8 0 1 1 32 19Q31 27 24 27Q17 27 16 19Z M10 41Q11 30 24 30Q37 30 38 41Z M11 15Q1 19 10 26L5 30L3 37H6 M37 15Q47 19 38 26L43 30L45 37H42",
    social14:
      "M12 7H36V14Q36 26 24 30Q12 26 12 14Z M12 10H5Q6 23 16 23 M36 10H43Q42 23 32 23 M24 30V36L16 39V41H32V39L24 36 M24 11L26 16L30 17L26 19L24 24L22 19L18 17L22 16Z",
    settings:
      "M21 5H27L29 10L34 12L39 10L43 17L39 21V27L43 31L39 38L34 36L29 38L27 43H21L19 38L14 36L9 38L5 31L9 27V21L5 17L9 10L14 12L19 10Z M24 16A8 8 0 1 1 23.99 16Z",
    bye: "M12 12L36 36M12 36L36 12M24 3A21 21 0 1 1 23.99 3",
    leave: "M21 7H9V41H21 M30 13L41 24L30 35M17 24H40",
    market146: "M24 6V40M13 41H35M10 13H38M10 13L4 27H16ZM38 13L32 27H44Z M24 6A2 2 0 1 1 23.9 6",
    post151: "M6 12H42V37H6Z M6 12L24 27L42 12 M6 37L19 23 M42 37L29 23",
  };
  const mark = (k) =>
    `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round"><path d="${glyph[k]}"/></svg>`;
  const dial = `<svg class="dial145" viewBox="-160 -160 320 320" aria-hidden="true" fill="none" stroke="#f3cd81" stroke-width=".72">
 ${[94, 101, 123, 127, 144, 148].map((r) => '<circle r="' + r + '"/>').join("")}
 ${Array.from({ length: 72 }, (_, i) => `<g transform="rotate(${i * 5})"><path d="M0 127V${i % 3 ? 132 : 143} M0 101 Q9 111 0 123 Q-9 111 0 101"/>${i % 6 ? "" : '<path d="M0 97L5 119L0 138L-5 119Z M0 141L4 148L0 158L-4 148Z" fill="#dab278"/>'}</g>`).join("")}</svg>`;
  function menu() {
    const cards = [
      ["bag", "バッグ"],
      ["status", "能力値", P.ap],
      ["skill", "スキル", P.sp],
      ["book", "転職の書"],
      ["tree", "職業図鑑"],
      ["pets13", "仲間の魔物"],
      ...(online ? [["crew13", "パーティー"], ["market146", "競売所"]] : []),
      ["map", "マップ"],
      ["log", "依頼帳", Object.keys(P.tasks).length],
      ["towns", "町と転移陣"],
      ["outer", "外縁の探索"],
      ["echoes", P.echo9.areas.length ? "星の残響" : "？？？"],
      ["guide", "手引き"],
      ["post151", "お問い合わせ"],
      ...(online ? [["social14", "交流・順位"]] : []),
    ];
    const boosted = P.buffs.xp145 > now();
    return `<div class="royal145">
     <div class="crown145">${dial}
       <div class="crest145"><span>✦</span><div><b>${safeText(P.name)}</b><small>${safeText(jobName())}</small></div></div>
       <div class="rank145"><span>LEVEL</span><b>${P.lv}</b><div><i style="width:${P.lv >= 100 ? 100 : (100 * P.xp) / xpNeed()}%"></i></div><small>${P.lv >= 100 ? "MAX" : P.xp.toLocaleString() + " / " + xpNeed().toLocaleString() + " EXP"}</small></div>
       <div class="purse145">${Artwork.coin}${P.gold.toLocaleString()} <small>G</small></div>
       <div class="name145">Menu<i>冒険メニュー</i></div>
       <div class="tools145"><button aria-label="設定" data-do="settings">${mark("settings")}</button><button aria-label="閉じる" data-do="bye">${mark("bye")}</button></div>
     </div>
     <div class="band145"><div class="sigils145" style="--cols:${Math.ceil(cards.length / 2)}">${cards.map(([k, l, b]) => `<button data-do="${k}">${mark(k)}<span>${l}</span>${b ? "<em>" + b + "</em>" : ""}</button>`).join("")}</div></div>
     <div class="tail145"><div><b>✧　${online ? "ワールド " + safeText(room) + "　" + (1 + activePeers().length) + " / 8 人" : "ソロ　・　自動保存"}</b>　${boosted ? "経験値 ×1.5　" + duration145(P.buffs.xp145 - now()) : P.lv === 100 ? "" : "次のレベルまで同格の敵 約" + Math.ceil((xpNeed() - P.xp) / personalXp141(unitXp14(P.lv))) + "体"}<small>${Smith.risk()}</small></div>
       <button data-do="leave">${mark("leave")}保存して終了</button></div>
   </div>`;
  }
  // v15.1: 冒険メニューから、そのままお問い合わせ・バグ報告を送れる。
  deeds.post151 = () => {
    hide();
    Post150.open();
    return true;
  };
  return { menu };
})();
