"use strict";
// v13 ボタン配置。設定から編集を始め、攻撃・技・道具・スティックなどを指で好きな位置へ動かし、大きさも変えられる。
// 位置は画面の幅と高さに対する割合で保存するので、端末を替えても大きく崩れない。
const Layout13 = (() => {
  const items = [
    ["hit", "攻撃"],
    ["jump", "跳躍"],
    ["dodge", "回避"],
    ["s1", "技1"],
    ["s2", "技2"],
    ["s3", "技3"],
    ["s4", "技4"],
    ["ult", "奥義"],
    ["quick", "道具"],
    ["stick", "移動"],
    ["mobility", "走行・視点"],
  ];
  const el = (k) => (["quick", "stick", "mobility"].includes(k) ? $(k) : document.querySelector('#actions [data-act="' + k + '"]'));
  const props = ["position", "left", "top", "right", "bottom", "transform", "scale", "margin"];
  let editing = false,
    draft = null,
    grab = null;
  const saved = () => opt.layout13 || {};
  const size = () => clamp(opt.pad13 || 1, 0.7, 1.5);
  function place(k, e, pos, k2) {
    for (let p of props) e.style[p] = "";
    if (k2 !== 1 && k !== "stick" && k !== "mobility") e.style.scale = String(k2);
    if (!pos) return;
    let w = e.offsetWidth,
      h = e.offsetHeight,
      x = clamp(pos[0] * Screen144.size.w, w / 2, Screen144.size.w - w / 2),
      y = clamp(pos[1] * Screen144.size.h, h / 2, Screen144.size.h - h / 2);
    e.style.position = "fixed";
    e.style.left = Math.round(x - w / 2) + "px";
    e.style.top = Math.round(y - h / 2) + "px";
    e.style.right = e.style.bottom = "auto";
    e.style.transform = "none";
    e.style.margin = "0";
    // 親の要素によっては基準の位置がずれるので、実際の位置を測って合わせる。
    let r = e.getBoundingClientRect();
    if (r.width) {
      e.style.left = Math.round(x - w / 2 + (x - (r.left + r.width / 2))) + "px";
      e.style.top = Math.round(y - h / 2 + (y - (r.top + r.height / 2))) + "px";
    }
  }
  function apply() {
    let map = editing ? draft.map : saved(),
      k2 = editing ? draft.size : size();
    for (let [k] of items) {
      let e = el(k);
      if (e) place(k, e, map[k], k2);
    }
  }
  function center(e) {
    let r = e.getBoundingClientRect();
    return [(r.left + r.width / 2) / Screen144.size.w, (r.top + r.height / 2) / Screen144.size.h];
  }
  function bar() {
    let b = $("layout13bar");
    if (!b) {
      b = document.createElement("div");
      b.id = "layout13bar";
      document.body.append(b);
      b.addEventListener("click", (e) => {
        let k = e.target.closest("button")?.dataset.l13;
        if (k === "small") draft.size = clamp(draft.size - 0.1, 0.7, 1.5);
        if (k === "big") draft.size = clamp(draft.size + 0.1, 0.7, 1.5);
        if (k === "reset") {
          draft = { map: {}, size: 1 };
        }
        if (k === "cancel") return stop(false);
        if (k === "done") return stop(true);
        apply();
        paint();
      });
    }
    return b;
  }
  function paint() {
    bar().innerHTML =
      "<b>ボタン配置の編集</b><small>ボタンを指で動かします</small>" +
      '<span><button data-l13="small">小さく</button><output>' +
      Math.round(draft.size * 100) +
      '%</output><button data-l13="big">大きく</button></span>' +
      '<span><button data-l13="reset">初期配置</button><button data-l13="cancel">やめる</button><button data-l13="done" class="gold">完了</button></span>';
  }
  function start() {
    if (editing) return;
    hide();
    editing = true;
    draft = { map: { ...saved() }, size: size() };
    document.body.classList.add("layout13");
    bar().hidden = false;
    paint();
    apply();
    reset();
  }
  function stop(keep) {
    editing = false;
    if (keep) {
      opt.layout13 = draft.map;
      opt.pad13 = draft.size;
      storeOpt();
      toast("ボタン配置を保存しました");
    }
    draft = null;
    document.body.classList.remove("layout13");
    bar().hidden = true;
    apply();
  }
  const keyOf = (t) => {
    for (let [k] of items) {
      let e = el(k);
      if (e && (e === t || e.contains(t))) return k;
    }
    return null;
  };
  // 編集中は、ボタンを押しても技などが出ないように先に受け取る。
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!editing || e.target.closest("#layout13bar")) return;
      let k = keyOf(e.target);
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!k) return;
      let node = el(k),
        r = node.getBoundingClientRect();
      grab = { k, node, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), id: e.pointerId };
      if (!draft.map[k]) draft.map[k] = center(node);
      node.classList.add("grab13");
    },
    { capture: true, passive: false },
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!editing || !grab || e.pointerId !== grab.id) return;
      e.preventDefault();
      draft.map[grab.k] = [clamp((e.clientX - grab.dx) / Screen144.size.w, 0.02, 0.98), clamp((e.clientY - grab.dy) / Screen144.size.h, 0.04, 0.97)];
      place(grab.k, grab.node, draft.map[grab.k], draft.size);
    },
    { capture: true, passive: false },
  );
  const drop = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    grab.node.classList.remove("grab13");
    grab = null;
  };
  window.addEventListener("pointerup", drop, true);
  window.addEventListener("pointercancel", drop, true);
  window.addEventListener(
    "click",
    (e) => {
      if (editing && !e.target.closest("#layout13bar")) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  addEventListener("resize", () => setTimeout(apply, 60));
  // 画面が見えてから一度だけ当てる（隠れている間は大きさが測れない）。
  let shown = false;
  function ensure() {
    let on = !$("hud").hidden;
    if (on && !shown) apply();
    shown = on;
  }
  Object.assign(deeds, {
    layout13: () => (start(), true),
    layout13reset: () => {
      opt.layout13 = {};
      opt.pad13 = 1;
      storeOpt();
      apply();
      toast("ボタンを初期配置に戻しました");
    },
  });
  const section = () =>
    "<h3>ボタン配置</h3>" +
    sub("攻撃・技・道具・移動スティックなどの位置と大きさを、指で動かして変えられます。") +
    seg(button("layout13", "ボタン配置を変える", "gold") + button("layout13reset", "初期配置に戻す", "", !Object.keys(saved()).length && size() === 1));
  return { apply, start, stop, section, ensure, get editing() {
      return editing;
    } };
})();
