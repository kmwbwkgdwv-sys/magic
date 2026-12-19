"use strict";
// v13 道具のボタン。回復薬などは、自分で買って、自分でボタンにセットするまで使えない。
const Belt = (() => {
  const slotOf = (g) => ({ heal: "hp", mana: "mp", food: "food" })[g.type] || "tool";
  const keyName = { hp: "Z", mp: "X", food: "C", tool: "V" };
  function set(id) {
    let g = goods[id];
    if (!g) return;
    P.belt13 ??= { hp: null, mp: null, food: null, tool: null };
    let k = slotOf(g);
    P.belt13[k] = P.belt13[k] === id ? null : id;
    toast(P.belt13[k] ? g.name + "を" + keyName[k] + "のボタンにセットしました" : g.name + "をボタンから外しました");
  }
  const button = (id) => {
    let g = goods[id],
      k = slotOf(g),
      on = P.belt13?.[k] === id;
    return (
      '<button data-do="tool:' +
      id +
      '" class="' +
      (on ? "chosen" : "") +
      '">' +
      (on ? keyName[k] + " にセット中" : keyName[k] + " にセット") +
      "</button>"
    );
  };
  return { set, button, slotOf };
})();
