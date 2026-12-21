"use strict";
// 戦闘中の表示と履歴を分離。経験値・アイテムの付与は従来の reward() のみで行う。
const Spoils1561 = (() => {
  const box = $("spoils1561"),
    history = [];
  let sum,
    timer,
    until = 0,
    rareUntil = 0,
    headlineUntil = 0;
  const plainMs = 1800,
    rareMs = 3200;
  const pad = (n) => String(n).padStart(2, "0");
  function dismiss() {
    clearTimeout(timer);
    box.hidden = true;
    box.replaceChildren();
    $("info").classList.remove("substitute1561");
    until = rareUntil = headlineUntil = 0;
    sum = null;
  }
  function reset() {
    dismiss();
    history.length = 0;
  }

  // 画面が低いとき、左スティックや移動ボタンには重ねず、名前の行だけを一時的に使う。
  function place() {
    if (box.hidden || !$("hud").offsetWidth) return;
    const hud = $("hud").getBoundingClientRect(),
      info = $("info").getBoundingClientRect();
    const vitals = $("vitals").getBoundingClientRect(),
      focus = $("focus").getBoundingClientRect();
    const x = vitals.left,
      w = Math.min(Math.max(vitals.width, 190), hud.width * 0.32);
    const y = Math.max(focus.bottom, $("task").getBoundingClientRect().bottom, vitals.bottom) + 5;
    let end = hud.bottom - 3;
    for (const el of [$("stick"), $("mobility"), $("quick"), ...$("actions").children]) {
      const rect = el.getBoundingClientRect();
      if (rect.width && rect.left < x + w && rect.right > x && rect.bottom > y) end = Math.min(end, rect.top - 3);
    }
    const compact = end - y < 25,
      line = end - y < 45;
    $("info").classList.toggle("substitute1561", compact);
    box.classList.toggle("line1561", line);
    box.classList.toggle("compact1561", compact);
    Object.assign(box.style, {
      left: (compact ? info.left : x) - hud.left + "px",
      top: (compact ? info.top : y) - hud.top + "px",
      width: (compact ? info.width : w) + "px",
      height: (compact ? info.height : line || !box.classList.contains("hero1561") ? 25 : 45) + "px",
    });
    // 連戦で桁が増えても、右端の素材数を切らない。正確な内訳は履歴に残す。
    const row = box.querySelector(".sum1561");
    if (row && row.childElementCount) {
      const cells = [...row.children];
      if (row.scrollWidth > row.clientWidth) {
        const short = (n) => (n < 10000 ? n : Math.floor(n / 1000) / 10 + "万");
        cells[0].textContent = short(sum.xp) + "EXP";
        cells[1].textContent = short(sum.gold) + "G";
        if (cells[2]) cells[2].textContent = "素材×" + sum.materials;
        if (row.scrollWidth > row.clientWidth) row.style.fontSize = "10px";
      }
    }
  }
  function draw() {
    const t = performance.now();
    if (!sum || t >= until) return dismiss();
    const rare = t < rareUntil,
      important = t < headlineUntil;
    const info = important ? sum.headline : "";
    let totals = '<span class="exp1561">+' + sum.xp + ' EXP</span><span class="gold1561">+' + sum.gold + " G</span>";
    if (sum.materials) totals += "<span>素材 ×" + sum.materials + "</span>";
    let main = "",
      icon = "";
    if (rare) {
      const sorted = Array.from(sum.rare.keys()).sort(
        (a, b) => Number(Harvest156.items[b].boss) - Number(Harvest156.items[a].boss),
      );
      const k = sorted[0],
        item = Harvest156.items[k];
      icon = Harvest156.art(k);
      main =
        "<b>" +
        safeText(item.name) +
        " ×" +
        sum.rare.get(k) +
        (sorted.length > 1 ? " ほか" + (sorted.length - 1) + "種" : "") +
        "</b>";
      box.dataset.tier = item.boss ? "boss" : "region";
    } else {
      sum.rare.clear();
      box.dataset.tier = "plain";
      if (info) main = "<b>" + safeText(info) + "</b>";
    }
    const note = rare && info ? safeText(info) : totals;
    box.classList.toggle("hero1561", !!main);
    box.innerHTML = icon + "<div>" + main + '<div class="sum1561">' + note + "</div></div>";
    box.hidden = false;
    place();
    clearTimeout(timer);
    const next = Math.min(until, rare ? rareUntil : Infinity, important ? headlineUntil : Infinity);
    timer = setTimeout(draw, Math.ceil(next - t) + 1);
  }
  function record({ who, xp, gold, materials, rare, headline, details, icons }) {
    const d = new Date(now()),
      t = performance.now();
    history.unshift({
      who,
      details,
      icons,
      rare,
      at: pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()),
    });
    if (history.length > 30) history.pop();
    if (!sum || t >= until) {
      sum = { xp: 0, gold: 0, materials: 0, rare: new Map(), headline: "" };
      rareUntil = headlineUntil = 0;
    }
    sum.xp += xp;
    sum.gold += gold;
    sum.materials += materials;
    if (t >= rareUntil) sum.rare.clear();
    if (rare != null) {
      sum.rare.set(rare, (sum.rare.get(rare) || 0) + 1);
      rareUntil = t + rareMs;
    }
    if (headline) {
      sum.headline = headline;
      headlineUntil = t + 2600;
    }
    until = Math.max(t + plainMs, rareUntil, headlineUntil);
    box.classList.toggle("new1561", rare != null);
    draw();
    if (page === "spoils1561" && main.scrollTop === 0) main.innerHTML = log();
  }
  function log() {
    const head = '<p class="hint1561">今回の冒険で倒した直近30体の報酬です。新しい順に表示します。</p>';
    if (!history.length) return head + sub("まだ討伐報酬はありません。");
    return (
      head +
      history
        .map((entry) => {
          const item = Harvest156.items[entry.rare];
          return (
            '<article class="row1561' +
            (item ? " found1561" : "") +
            '"><div class="head1561"><time>' +
            entry.at +
            "</time><strong>" +
            safeText(entry.who) +
            "</strong>" +
            (item ? "<b>" + safeText(item.name) + "</b>" : "") +
            "</div>" +
            '<div class="icons1561">' +
            entry.icons +
            "</div><p>" +
            safeText(entry.details) +
            "</p></article>"
          );
        })
        .join("")
    );
  }
  headings.spoils1561 = "討伐履歴";
  pages.spoils1561 = log;
  window.addEventListener("resize", place);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && sum) draw();
  });
  return { reset, record };
})();
