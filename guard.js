"use strict";
// スマホのブラウザ向けの守り。
// ・連打やつまむ操作で画面が拡大されないようにし、拡大されたら自動で元に戻す。
// ・起きた不具合を端末に記録する（設定の「不具合の記録」で確認・コピーできる）。
const Guard = (() => {
  const KEY = "av.errors",
    VERSION = "15.6.3";
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(list)) list = [];
  } catch {
    list = [];
  }
  // どこで起きたかを短く添える。読み込みの途中でも動くように、変数があるかを確かめてから読む。
  const where = () => {
    try {
      let p = typeof P !== "undefined" && P,
        z = typeof Z !== "undefined" && Z,
        pg = typeof page !== "undefined" ? page : "";
      return p ? [z ? "z" + z.id : "", P.d >= 0 ? "d" + P.d : "", pg].filter(Boolean).join(" ") : "title";
    } catch {
      return "";
    }
  };
  function note(err, tag = "") {
    try {
      let text = String((err && (err.stack || err.message)) || err)
        .split("\n")
        .slice(0, 3)
        .map((s) => s.trim())
        .join(" / ")
        .replace(/https?:\/\/[^ )]*\//g, "")
        .slice(0, 320);
      let last = list[list.length - 1];
      if (last && last.m === text) {
        last.n++;
        last.t = Date.now();
      } else list.push({ t: Date.now(), v: VERSION, w: [tag, where()].filter(Boolean).join(" "), m: text, n: 1 });
      if (list.length > 20) list = list.slice(-20);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {}
  }
  window.addEventListener("error", (e) => note(e.error || e.message, "error"));
  window.addEventListener("unhandledrejection", (e) => note(e.reason, "promise"));
  const report = () =>
    list
      .map((e) => {
        let d = new Date(e.t),
          at = d.getMonth() + 1 + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
        return at + " v" + e.v + " [" + e.w + "]" + (e.n > 1 ? " ×" + e.n : "") + "\n" + e.m;
      })
      .join("\n\n");
  const clear = () => {
    list = [];
    try {
      localStorage.removeItem(KEY);
    } catch {}
  };

  // ---- 拡大の防止 ----
  const meta = document.querySelector('meta[name="viewport"]'),
    base = meta ? meta.content : "",
    vv = window.visualViewport,
    root = document.documentElement;
  const zoomed = () => !!vv && vv.scale > 1.02;
  const typing = (el) => !!el?.closest?.("input, textarea, select");
  // iPhone のつまむ操作。拡大されていないときだけ止める（拡大中は指で戻せるようにする）。
  for (const type of ["gesturestart", "gesturechange"])
    document.addEventListener(
      type,
      (e) => {
        if (!zoomed()) e.preventDefault();
      },
      { passive: false },
    );
  // すばやい2回目のタップは、ブラウザの拡大に使わせない。
  // ボタンの2回目は、ブラウザに代わってこちらで押す。
  let lastEnd = -1e9,
    lastX = 0,
    lastY = 0;
  document.addEventListener(
    "touchend",
    (e) => {
      let p = e.changedTouches[0],
        t = e.timeStamp,
        quick = !!p && t - lastEnd < 420 && Math.hypot(p.clientX - lastX, p.clientY - lastY) < 90;
      lastEnd = t;
      if (p) {
        lastX = p.clientX;
        lastY = p.clientY;
      }
      if (!quick || !e.cancelable || typing(e.target) || zoomed()) return;
      e.preventDefault();
      let b = e.target.closest?.("button, label, [data-go], [data-do], canvas#atlas");
      // 攻撃などの操作ボタンは、指が触れた時点で動くので押し直さない。
      if (!b || b.disabled || b.closest("[data-act], #stick")) return;
      if (b.id === "atlas") {
        let r = b.getBoundingClientRect();
        if (p.clientX < r.left || p.clientX > r.right || p.clientY < r.top || p.clientY > r.bottom) return;
        b.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: p.clientX, clientY: p.clientY }));
      } else b.click();
    },
    { passive: false },
  );
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  // 名前の入力でキーボードが出たあと、画面がずれたまま残らないようにする。
  document.addEventListener("focusout", () =>
    setTimeout(() => {
      if (!typing(document.activeElement) && (scrollX || scrollY)) scrollTo(0, 0);
    }, 80),
  );

  // ---- 拡大されてしまったときに戻す ----
  let help = null,
    tried = -1e9,
    restore = 0;
  function unzoom() {
    if (!meta) return;
    tried = performance.now();
    // ビューポートの指定を書き換えると、iPhone は倍率を1に戻す。
    meta.content = base.replace("initial-scale=1", "initial-scale=1.0").replace("maximum-scale=1", "maximum-scale=1.0");
    clearTimeout(restore);
    restore = setTimeout(() => {
      meta.content = base;
      scrollTo(0, 0);
    }, 350);
    scrollTo(0, 0);
  }
  function button() {
    if (help) return help;
    help = document.createElement("button");
    help.id = "unzoom";
    help.textContent = "画面の拡大を戻す";
    help.hidden = true;
    help.onclick = (e) => {
      e.stopPropagation();
      unzoom();
    };
    document.body.append(help);
    return help;
  }
  function watch() {
    let z = zoomed();
    root.classList.toggle("zoomed8", z);
    if (!z) {
      if (help) help.hidden = true;
      if ((scrollX || scrollY) && !typing(document.activeElement)) scrollTo(0, 0);
      return;
    }
    // 指が離れて少し経ったら自動で戻す。戻らないときのために、見えている所へボタンを出す。
    if (performance.now() - tried > 1500 && performance.now() - lastEnd > 300) unzoom();
    let b = button(),
      k = 1 / vv.scale;
    b.hidden = false;
    b.style.transform = "translate(" + (vv.offsetLeft + 10 * k) + "px," + (vv.offsetTop + 10 * k) + "px) scale(" + k + ")";
  }
  if (vv) {
    vv.addEventListener("resize", watch);
    vv.addEventListener("scroll", watch);
  }
  addEventListener("orientationchange", () => setTimeout(watch, 400));
  setInterval(watch, 1000);
  return { note, report, clear, count: () => list.length, unzoom };
})();
