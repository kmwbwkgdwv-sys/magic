"use strict";
// 会話を始めた店員だけが窓口。町全体や前回の店名を利用権にしない。
const Vendors145 = (() => {
  let npc,
    origin,
    serial = 0;
  const rules = new Map();
  // v14.6: 店ごとに扱う装備の部位と、開ける棚。
  const gearSlots = { smith: [0], armor: [1, 2, 3, 4], jewel: [5] };
  const shelves = { smith: ["mend", "lvup", "weapon", "sell"], armor: ["armor", "sell"], jewel: ["jewel", "sell"] };
  const buys = { trade: ["mats", "ore14", "stones"], smith: ["ore14"], shop: ["goods"], kitchen: ["food"], tavern: ["food"] };
  function allow(stores, commands) {
    for (const k of commands.split(" ")) rules.set(k, stores.split(" "));
  }
  allow("shop tavern kitchen", "shop good buyBell144");
  allow("tavern", "serveshop tavern rumor");
  allow("inn", "inn sleep");
  allow("tailor", "tailor edit153");
  allow("smith armor jewel", "smith buy sell sellall dumpgear dumpall");
  allow("smith", "craft14 pattern14 order14 forge f9 stone141 lvup146 lvgo146");
  // v14.6: 修理は鍛冶屋だけ。防具屋と宝飾店は自分の品の売り買いだけ。
  allow("smith", "anvil estimate ore11 pay11");
  allow("potion", "potion potionBuy146");
  allow("trade", "trade trade12 barter");
  allow("smith trade", "supplies14 oreDeal14");
  // v14.6: 買い取りは店ごとに品が違う（交易所＝素材と魔石、鍛冶屋＝鍛造素材、道具屋＝道具、食堂と酒場＝食べ物）。
  allow("shop smith trade kitchen tavern", "counter145 sale145 mats13");
  allow("trade", "mat");
  allow("tome", "tomes buytome selltome");
  allow("info", "info146 info146tab info146pick buyinfo146 mentorPin155"); // v14.6: 王都の情報屋
  // v14.7: 競売所（market146・listbook）はマルチならどこからでも使える。
  allow("auction", "sales14 sellbook list14 dumpbook bid sellbook!");
  function begin(id) {
    npc = folkById[id] || null;
    origin = "talk";
    serial++;
  }
  function current() {
    return npc && npc.id === view2.npc && Temper.town()?.id === npc.town.id && distance(P, npc) < 82 ? npc : null;
  }
  function valid(k, ...args) {
    if (k === "change14" && args[1] === "bid") k = "sales14";
    if (k === "serve") return current()?.id === args[0];
    if (k === "cat141" && args[0] === "counter145") k = "counter145";
    if (k === "tab" && args[0] === "smith") return shelves[current()?.shop]?.includes(args[1]) || false;
    if (k === "sell" && P) {
      const g = P.items[+args[0]];
      if (g && !slots().includes(g.slot)) return false;
    }
    if (k === "buy" && P) {
      const g = typeof stock === "function" ? stock()[+args[0]] : null;
      if (g && !slots().includes(g.slot)) return false;
    }
    return !rules.has(k) || rules.get(k).includes(current()?.shop);
  }
  function check(p) {
    if (["menu", "bag", "settings", "social14"].includes(p)) begin(null);
    if (valid(p) && (p !== "talk" || current() || (npc && !npc.shop && view2.npc === npc.id))) return true;
    hide();
    toast("お店の近くで店員に話しかけてください");
    return false;
  }
  function back(p, old, fallback) {
    if (!current()) return fallback;
    if (p === "counter145") {
      if (p !== old) origin = rules.has(old) ? old : "talk";
      return origin;
    }
    if (p === "sales14") return "auction";
    if (p === "book" && npc.shop === "auction") return "auction";
    if (p === "outer" && npc.shop === "trade") return "trade";
    if (p === "sellbook") return "book";
    if (p === "supplies14" && npc.shop === "trade") return "trade";
    return rules.has(p) ? "talk" : fallback;
  }
  function clean(root) {
    for (const b of root.querySelectorAll("button[data-do]")) {
      if (!valid(...b.dataset.do.split(":"))) b.remove();
    }
  }
  const slots = () => gearSlots[current()?.shop] || [];
  const tabs = () => shelves[current()?.shop] || [];
  const takes = () => buys[current()?.shop] || [];
  return {
    slots,
    tabs,
    takes,
    begin,
    check,
    back,
    valid,
    clean,
    current,
    get serial() {
      return serial;
    },
  };
})();
