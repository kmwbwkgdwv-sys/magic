"use strict";
// v13 全体マップの拡大。開くと自分のまわりを大きく映し、指でずらす・2本指で拡大縮小・ボタンで切り替えができる。
// 自分の位置は、向きのわかる大きな矢印と、脈打つ輪で示す。
const Atlas13 = (() => {
  let z = 3,
    cx = 0.5,
    cy = 0.5;
  const MIN = 1,
    MAX = 6;
  const here = () => (P.d >= 0 ? gateOf(realms[P.d]) : P);
  const inner = () => document.querySelector(".atlas13in");
  const frame = () => document.querySelector("#panel .atlas");
  function clampView() {
    z = clamp(z, MIN, MAX);
    let half = 0.5 / z;
    cx = clamp(cx, half, 1 - half);
    cy = clamp(cy, half, 1 - half);
  }
  function apply(preserve) {
    let el = inner(),
      box = frame();
    if (!el || !box) return;
    if (!preserve) {
      let q = here();
      z = 3;
      cx = q.x / SPAN;
      cy = q.y / SPAN;
    }
    clampView();
    let w = box.clientWidth,
      h = box.clientHeight;
    el.style.transform = "translate(" + (w / 2 - cx * w * z) + "px," + (h / 2 - cy * h * z) + "px) scale(" + z + ")";
    el.style.setProperty("--z13", z);
    let me = el.querySelector(".me13");
    if (me) {
      let q = here();
      me.style.left = (q.x / SPAN) * 100 + "%";
      me.style.top = (q.y / SPAN) * 100 + "%";
      me.firstChild.style.transform = "rotate(" + (P.d >= 0 ? -Math.PI / 2 : hero.angle) + "rad)";
    }
    let label = document.querySelector(".zoom13 output");
    if (label) label.textContent = "×" + z.toFixed(1).replace(".0", "");
  }
  const extra = () => '<div class="me13" aria-label="現在地"><i></i><span>現在地</span></div>';
  const controls = () =>
    '<div class="zoom13">' +
    button("zoom13:in", "＋") +
    "<output></output>" +
    button("zoom13:out", "−") +
    button("zoom13:me", "◎ 現在地") +
    button("zoom13:all", "全体") +
    "</div>";
  // 地図の画像にも、小さく自分を描いておく（拡大しない画面の縮小版でも見えるように）。
  function me(c, f) {
    let q = here();
    c.save();
    c.translate(q.x * f, q.y * f);
    c.fillStyle = "#ffffff";
    c.strokeStyle = "#0a1220";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 8, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();
  }
  function zoom(k, at) {
    let box = frame();
    if (at && box) {
      // 指の位置を中心に寄せながら拡大する。
      let r = box.getBoundingClientRect(),
        fx = (at.x - r.left) / r.width - 0.5,
        fy = (at.y - r.top) / r.height - 0.5,
        old = z;
      z = clamp(z * k, MIN, MAX);
      cx += fx / old - fx / z;
      cy += fy / old - fy / z;
    } else z = clamp(z * k, MIN, MAX);
    apply(true);
  }
  Object.assign(deeds, {
    zoom13: (k) => {
      if (k === "in") zoom(1.5);
      if (k === "out") zoom(1 / 1.5);
      if (k === "me") apply(false);
      if (k === "all") {
        z = 1;
        apply(true);
      }
      return true;
    },
  });
  // ---- 指で動かす ----
  let touch = new Map(),
    start = null,
    moved = false,
    pinch = 0;
  document.addEventListener(
    "pointerdown",
    (e) => {
      let box = e.target.closest?.("#panel .atlas");
      if (!box || e.target.closest(".zoom13")) return;
      touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touch.size === 1) {
        start = { x: e.clientX, y: e.clientY, cx, cy };
        moved = false;
      } else if (touch.size === 2) {
        let [a, b] = [...touch.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
        moved = true;
      }
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!touch.has(e.pointerId)) return;
      touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      let box = frame();
      if (!box) return;
      if (touch.size >= 2) {
        let [a, b] = [...touch.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && d > 0) zoom(d / pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        pinch = d;
        return;
      }
      if (!start) return;
      let dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 7) return;
      moved = true;
      cx = start.cx - dx / (box.clientWidth * z);
      cy = start.cy - dy / (box.clientHeight * z);
      apply(true);
    },
    true,
  );
  const lift = (e) => {
    touch.delete(e.pointerId);
    if (!touch.size) {
      start = null;
      pinch = 0;
      if (moved) eat = performance.now();
    }
  };
  let eat = 0;
  document.addEventListener("pointerup", lift, true);
  document.addEventListener("pointercancel", lift, true);
  // ずらし終えた指でピンが立たないようにする。
  document.addEventListener(
    "click",
    (e) => {
      if (performance.now() - eat < 300 && e.target.closest?.("#panel .atlas")) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  document.addEventListener(
    "wheel",
    (e) => {
      if (!e.target.closest?.("#panel .atlas")) return;
      e.preventDefault();
      zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, { x: e.clientX, y: e.clientY });
    },
    { passive: false },
  );
  addEventListener("resize", () => page === "map" && apply(true));
  return { apply, extra, controls, me, zoom };
})();
