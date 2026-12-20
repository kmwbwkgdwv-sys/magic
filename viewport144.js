"use strict";
// ホーム画面で横向きに起動すると iOS は画面より短い値を全ての処理に返すことがある。
// 操作は確実に触れる高さに収め、背景だけは描画できる最大範囲まで伸ばす。
const Screen144 = (() => {
  const root = document.documentElement,
    vv = window.visualViewport,
    mode = matchMedia("(display-mode: standalone)");
  const size = { w: 0, h: 0, paint: 0 };
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:100vw;height:100vh";
  document.body.append(probe);
  let latest = "",
    timer,
    late,
    id;
  function measure() {
    if (vv && Math.abs(vv.scale - 1) > 0.02 && !document.activeElement?.matches("input,textarea")) return false;
    const w = Math.round(vv?.width || innerWidth),
      h = Math.round(vv?.height || innerHeight);
    if (!w || !h) return false;
    const ios = !!navigator.standalone || (/iPhone|iPod|iPad/.test(navigator.userAgent) && mode.matches);
    const sw = Math.max(screen.width, screen.height),
      sh = Math.min(screen.width, screen.height);
    const phone = ios && w > h && Math.abs(w - sw) < 4 && sh <= 500;
    const gap = phone ? sh - h : 0,
      typing = !!document.activeElement?.matches("input,textarea");
    const cut = gap > 24 && gap < 100 && !typing;
    const paint = cut ? Math.max(sh, Math.min(sw, probe.offsetHeight, sh + 1)) : h;
    const top = typing && vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
    const key = [w, h, paint, top, cut].join("/");
    if (latest === key) return false;
    latest = key;
    Object.assign(size, { w, h, paint });
    for (let [k, n] of Object.entries({ gameW: w, gameH: h, paintH: paint, visualTop: top }))
      root.style.setProperty("--" + k, n + "px");
    root.classList.toggle("standalone145", ios);
    root.classList.toggle("short145", cut);
    return true;
  }
  function sync() {
    id = 0;
    measure();
    if (typeof Landscape !== "undefined") Landscape.refresh();
    if (typeof resize === "function" && typeof renderer !== "undefined" && renderer && sized !== key()) resize();
    if (typeof Layout13 !== "undefined" && typeof P !== "undefined" && P) Layout13.apply();
    if (typeof Atlas13 !== "undefined" && document.getElementById("atlas")) Atlas13.apply(true);
  }
  function settle() {
    if (!id) id = requestAnimationFrame(sync);
    clearTimeout(timer);
    clearTimeout(late);
    timer = setTimeout(sync, 260);
    late = setTimeout(sync, 900);
  }
  for (const n of ["pageshow", "orientationchange", "resize", "focusin", "focusout", "fullscreenchange"])
    window.addEventListener(n, settle);
  document.addEventListener("visibilitychange", settle);
  vv?.addEventListener("resize", settle);
  vv?.addEventListener("scroll", settle);
  if (window.ResizeObserver) new ResizeObserver(settle).observe(probe);
  function key() {
    return size.w + "x" + size.h + "x" + size.paint;
  }
  function frame(cam) {
    const { w, h, paint } = size;
    cam.aspect = w / h;
    if (paint > h) cam.setViewOffset(w, h, 0, 0, w, paint);
    else if (cam.view?.enabled) cam.clearViewOffset();
    else cam.updateProjectionMatrix();
  }
  measure();
  return { size, measure, sync, key, frame };
})();
