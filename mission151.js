"use strict";
// v15.1: 隠し職業の依頼と「職の試練」の見張り、画面中央のレティクル、装備の職業制限の見張り。
const Mission151 = (() => {
  const trials = tales.filter((q) => q.type === "trial"),
    hiddenSpots = quests151.filter((q) => !q.mentor && q.at && q.at[0] === "zone");
  let shown = [];
  const where = (q) => unitsOf({ x: hubs[q.at[1]].x + q.at[2], z: hubs[q.at[1]].z + q.at[3] });
  function tick() {
    if (typeof P === "undefined" || !P || !P.tasks || !P.tally || !hero) return;
    try {
      const sig = mySignature();
      // 職の試練は、その職でいるあいだだけ。職を変えると中断する。
      for (const q of trials)
        if (P.tasks[q.id] && sig?.id !== q.sig) {
          Saga.abandon(q.id);
          toast("職を変えたので「" + q.name + "」は中断しました");
        }
      for (const q of trials)
        if (!P.tasks[q.id] && Saga.offered(q)) {
          const track = P.track;
          Saga.accept(q.id);
          P.track = track && P.tasks[track] ? track : q.id;
          announce("職の試練が始まった", signatures[q.sig].name + "を授かるための試練。依頼帳の「進行中」で確かめられる", "#ffc94d");
        }
      // 裏の条件を満たしたら記録する。隠れた場所や依頼人は、記録のある本人にしか現れない。
      P.qual151 ??= {};
      for (const q of bookQuests151)
        if (q.cond && !P.qual151[q.id] && !P.done[q.id] && q.cond()) {
          P.qual151[q.id] = 1;
          save();
        }
      // 世界のどこかに、隠れた人物が現れる。
      shown = hiddenSpots.filter((q) => !P.tasks[q.id] && !P.done[q.id] && Saga.offered(q));
      P.sign151 ??= {};
      for (const q of shown)
        if (!P.sign151[q.id]) {
          P.sign151[q.id] = 1;
          announce("裏の試練を果たした", zones[q.at[1]].name + "のどこかに、あなたにだけ見える何かが現れた", "#e0b0ff");
          save();
        }
      if (P.owed151?.length) settle151();
      if (strip151()) {
        refresh(true);
        toast("今の職で身につけられない装備を外して鞄に入れました");
      }
    } catch (err) {
      console.warn(err);
    }
  }
  setInterval(tick, 1000);
  // 隠れた人物は、近づくと淡い光で分かる（60 m 以内）。
  const drawBase = drawSpots;
  drawSpots = function (p) {
    drawBase(p);
    if (!P || P.d >= 0) return;
    for (const q of shown) {
      const s = point(where(q)),
        d = s.distanceTo(p);
      if (d > 60) continue;
      ring(s, 0.9 + 0.2 * Math.sin(clock / 300), "#d9a0ff", 0.75);
      tag(s, "？", "#e9c8ff", 1.6 + 0.1 * Math.sin(clock / 340), 24);
    }
  };
  // 倒れた回数。
  const begin = Requiem146.begin;
  Requiem146.begin = function (...a) {
    bump151("death");
    return begin.apply(this, a);
  };
  // 画面の真ん中のレティクル。
  const dot = document.createElement("div");
  dot.id = "reticle151";
  dot.setAttribute("aria-hidden", "true");
  document.getElementById("hud")?.appendChild(dot);
  return { tick, where, shown: () => shown };
})();
