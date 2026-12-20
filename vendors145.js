"use strict";
// 会話を始めた店員だけが窓口。町全体や前回の店名を利用権にしない。
const Vendors145 = (() => {
  let npc,
    origin,
    serial = 0;
  const rules = new Map();
  function allow(stores, commands) {
    for (const k of commands.split(" ")) rules.set(k, stores.split(" "));
  }
  allow("shop tavern kitchen", "shop good buyBell144");
  allow("tavern", "serveshop tavern rumor");
  allow("inn", "inn sleep");
  allow("tailor", "tailor");
  allow("smith armor jewel", "smith buy sell sellall dumpgear dumpall");
  allow("smith", "craft14 pattern14 order14 forge f9 stone141");
  allow("smith armor jewel", "anvil estimate ore11 pay11");
  allow("trade", "trade trade12 barter");
  allow("smith trade", "supplies14 oreDeal14");
  allow("shop smith armor jewel trade kitchen tavern", "counter145 sale145 mat mats13");
  allow("tome", "tomes buytome selltome");
  allow("auction", "auction sales14 sellbook list14 listbook dumpbook bid sellbook!");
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
    if (k === "tab" && args[0] === "smith") k = "smith";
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
  return {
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
