"use strict";
// Safariでアドレスバーやキーボードを閉じると、fixed の 100% と可視領域が一時的にずれる。
// 3D、名札、タッチ座標を同じCSSピクセルで測る。倍率の変更中はGuardに任せる。
const Screen144 = (() => {
  const vv = window.visualViewport,
    style = document.documentElement.style;
  const size = { w: innerWidth, h: innerHeight };
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:100dvw;height:100dvh";
  document.body.append(probe);
  function measure() {
    if (vv && Math.abs(vv.scale - 1) > 0.02) return false;
    const typing = document.activeElement?.matches("input,textarea");
    const w = Math.round(Math.max(innerWidth, vv?.width || 0, probe.offsetWidth)),
      h = Math.round(typing && vv ? vv.height : Math.max(innerHeight, vv?.height || 0, probe.offsetHeight));
    if (!w || !h) return false;
    if (w === size.w && h === size.h && style.getPropertyValue("--gameH")) return false;
    size.w = w;
    size.h = h;
    style.setProperty("--gameH", h + "px");
    style.setProperty("--gameW", w + "px");
    return true;
  }
  let id = 0,
    timer;
  function sync() {
    id = 0;
    if (!measure()) return;
    if (typeof resize === "function" && typeof renderer !== "undefined" && renderer) resize();
    if (typeof Layout13 !== "undefined" && typeof P !== "undefined" && P) Layout13.apply();
  }
  function settle() {
    if (!id) id = requestAnimationFrame(sync);
    clearTimeout(timer);
    timer = setTimeout(sync, 340);
  }
  for (let name of ["pageshow", "orientationchange", "resize", "focusout", "fullscreenchange"])
    window.addEventListener(name, settle);
  document.addEventListener("visibilitychange", settle);
  vv?.addEventListener("resize", settle);
  vv?.addEventListener("scroll", settle);
  if (window.ResizeObserver) new ResizeObserver(settle).observe(probe);
  measure();
  return { size, measure, sync };
})();
