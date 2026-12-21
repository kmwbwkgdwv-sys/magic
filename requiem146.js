"use strict";
// HPが0の間だけ進める短い演出。報酬や帰還先の変更はTemper.rescueで一度だけ行う。
const Requiem146 = (() => {
  const screen = document.createElement("section");
  screen.id = "requiem146";
  screen.hidden = true;
  screen.setAttribute("role", "dialog");
  screen.setAttribute("aria-modal", "true");
  screen.setAttribute("aria-label", "戦闘不能");
  const side =
    '<svg viewBox="0 0 160 24" aria-hidden="true"><path d="M0 12H138M48 8Q100 8 122 12Q100 16 48 16M98 12 126 5 138 12 126 19Z" stroke="currentColor" fill="none"/><path d="M139 12 147 6 155 12 147 18Z" fill="currentColor"/></svg>';
  const rays = Array.from(
    { length: 40 },
    (_, i) => '<path transform="rotate(' + i * 9 + ' 60 60)" d="M60 6v' + (i % 5 ? 3 : 10) + '" stroke="currentColor"/>',
  ).join("");
  const embers = Array.from(
    { length: 26 },
    (_, i) =>
      '<i style="--x:' +
      (11 + ((i * 17.6) % 79)) +
      "%;--delay:" +
      -(i % 9) * 0.26 +
      "s;--fall:" +
      (1.7 + (i % 5) * 0.43) +
      "s;--drift:" +
      ((i % 7) - 3) * 1.6 +
      'vw"></i>',
  ).join("");
  screen.innerHTML =
    '<div class="night146"></div><div class="ash146" aria-hidden="true">' +
    embers +
    "</div>" +
    '<div class="eulogy146"><svg class="crestDead146" viewBox="0 0 120 120" aria-hidden="true">' +
    '<g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="47" opacity=".45"/>' +
    rays +
    '<path d="M60 2 118 60 60 118 2 60ZM19 60 60 19 101 60 60 101Z" opacity=".55"/></g>' +
    '<path fill="currentColor" d="M60 5 69 45 100 60 67 60 54 71 58 57 20 60 50 45ZM69 66 98 62 70 78 60 114 52 84Z"/>' +
    '<path d="M55 39 63 48 57 57 67 57 59 65" fill="none" stroke="#481d25" stroke-width="2.6"/></svg>' +
    '<div class="fallen146">' +
    side +
    "<span>FALLEN</span>" +
    side +
    "</div>" +
    '<h2>力尽きた</h2><div class="lost146"></div><div class="inn146"></div>' +
    '<div class="thread146"><i></i></div></div>' +
    '<button type="button" aria-label="演出をスキップして帰還する">スキップ　›</button>';
  document.body.append(screen);
  let scene = null,
    timer = 0,
    fadeTimer = 0;
  const quiet = () => opt.softFx || matchMedia("(prefers-reduced-motion: reduce)").matches;
  function elapsed() {
    return scene ? Math.max(0, (performance.now() - scene.at) / 1000) : 0;
  }
  function begin(name, loss) {
    if (scene) return;
    if ($("gemView1562").open) $("gemView1562").close();
    const soft = quiet(),
      duration = soft ? 1750 : 3300;
    scene = { at: performance.now(), who: P, soft };
    clearTimeout(fadeTimer);
    timer = setTimeout(finish, duration);
    // 死亡判定が既に済んだフレームから、入力と戦闘行動を止める。
    reset();
    drag = null;
    document.activeElement?.blur?.();
    Vendors145.begin(null);
    hero.moving = false;
    Object.assign(hero, { swing: 0, comboTime: 0, dodge: 0, hit: 0, chant: null, pull: null, rush: null, inv: 0, shield: 0 });
    Object.assign(hero.stride, { clip: "idle", phase: 1, ax: 0, az: 0, prep: 0, lean: 0 });
    shake = 0;
    queue = [];
    Combat.clear();
    Arcana.clear();
    document.body.classList.add("fallen146on");
    screen.className = soft ? "soft146" : "";
    screen.querySelector(".lost146").innerHTML = loss
      ? Artwork.coin + " 所持金　<strong>−" + loss.toLocaleString() + " G</strong>"
      : Artwork.coin + " 所持金の減少なし";
    const inn = screen.querySelector(".inn146");
    inn.textContent = name + "へ帰還";
    if (!soft) {
      const emblem = document.createElement("span");
      emblem.className = "place147";
      emblem.textContent = "帰還先";
      inn.textContent = name;
      inn.prepend(emblem);
    }
    screen.style.setProperty("--duration", duration + "ms");
    screen.hidden = false;
    // 途中で終了しても、再開時はHP0から一度だけ清算。
    save();
    sendPosition(true);
    if (!soft) {
      burst(P, "#ffb574", opt.low ? 10 : 23, 1.65);
      Starlight147.begin(false);
    }
    // 低い鼓動を二度鳴らし、帰還時の高い音につなぐ。
    if (!soft) {
      tone(59, 0.24, 0.19, "sine", 0.06);
      tone(52, 0.29, 0.14, "sine", 0.23);
      tone(59, 0.28, 0.11, "sine", 0.79);
      tone(52, 0.34, 0.08, "sine", 0.99);
    }
    tone(76, 1.45, 0.24, "sine");
    tone(110, 1.15, 0.13, "triangle", 0.18);
    tone(82.41, 1.8, 0.15, "sine", 0.43);
    tone(329.63, 2.1, 0.06, "sine", 0.75);
    tone(246.94, 1.82, 0.07, "sine", 0.97);
  }
  function finish(skip = false) {
    if (!scene) return;
    const prev = scene;
    scene = null;
    clearTimeout(timer);
    document.body.classList.remove("fallen146on");
    screen.classList.add("dawn146");
    fadeTimer = setTimeout(() => {
      if (!scene) {
        screen.hidden = true;
        screen.className = "";
      }
    }, 510);
    reset();
    Starlight147.clear();
    if (P !== prev.who || P.hp > 0) return;
    Temper.rescue(true);
    if (!document.hidden) {
      tone(392, 0.87, 0.09, "sine", 0.08);
      tone(587.33, 1.1, 0.075, "sine", 0.23);
      if (!prev.soft && !skip) {
        Starlight147.begin(true);
        burst(P, "#fff2bd", opt.low ? 10 : 22, 1.55);
        tone(783.99, 1.26, 0.064, "sine", 0.46);
        tone(1174.66, 1.4, 0.036, "sine", 0.69);
      }
    }
  }
  function skip() {
    if (scene && elapsed() > 0.25) finish(true);
  }
  screen.querySelector("button").onclick = skip;
  document.addEventListener(
    "keydown",
    (e) => {
      if (!scene) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && ["Escape", "Enter", "Space"].includes(e.code)) skip();
    },
    true,
  );
  // アプリを閉じるときは保存前に最終状態にする。
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) finish(true);
    },
    true,
  );
  window.addEventListener("pagehide", () => finish(true), true);
  function cameraMove() {
    if (!scene || scene.soft) return 0;
    return smooth(0, 1.35, elapsed());
  }
  return {
    begin,
    elapsed,
    finish,
    cameraMove,
    get active() {
      return !!scene;
    },
    get soft() {
      return !!scene?.soft;
    },
  };
})();
