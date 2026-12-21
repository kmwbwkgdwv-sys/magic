"use strict";
try {
  prepare();
} catch (err) {
  console.error(err);
  $("loader").textContent =
    "3Dの初期化に失敗しました。WebGL 2 対応のブラウザで開き直してください。";
  throw err;
}
$("focus").onclick = aimQuest;
const icons = {
  bag: "M5 21V8 Q12 1 19 8V21Z M9 5V2H15V5M8 19v-6h8v6M5 10H2v9h3M19 10h3v9h-3",
  menu: "M3 5h18M3 12h18M3 19h18",
  hit: "M5 16L17 3l5-1-1 5L8 19zM3 13l8 8M7 17l-5 5",
  jump: "M12 21V4M4 11l8-8 8 8M4 20l4-4M20 20l-4-4",
  dodge: "M2 9l9-2-4 5h7l-8 7M12 3l10 8-9 9",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[k] +
  '"/></svg>';
const keys = {},
  stick = { x: 0, y: 0, id: null };
let held = false,
  page = "",
  previous = "menu",
  toastTimer = 0,
  announceTimer = 0;
function toast(s, art = "") {
  delete $("toast").dataset.raidTown;
  $("toast").textContent = s;
  if (art) $("toast").insertAdjacentHTML("afterbegin", art);
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2700);
}
function announce(title, text, color) {
  let a = $("announce");
  delete a.dataset.raidTown;
  a.hidden = true;
  a.style.color = color;
  a.children[0].textContent = title;
  a.children[1].textContent = text;
  void a.offsetWidth;
  a.hidden = false;
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => (a.hidden = true), 3600);
}
function activePeers() {
  return Object.values(peers).filter((a) => Math.abs(now() - a.at) < 15000);
}
function motion() {
  let x =
      stick.x +
      +!!(keys.KeyD || keys.ArrowRight) -
      +!!(keys.KeyA || keys.ArrowLeft),
    y =
      stick.y +
      +!!(keys.KeyS || keys.ArrowDown) -
      +!!(keys.KeyW || keys.ArrowUp),
    r = Math.hypot(x, y);
  return r > 0.13 ? relative(x / r, y / r) : [0, 0];
}
function reset() {
  for (let k in keys) keys[k] = false;
  held = false;
  stick.x = stick.y = 0;
  stick.id = null;
  $("stick").firstChild.style.transform = "";
}
function moveStick(e) {
  if (e.pointerId !== stick.id) return;
  let b = $("stick").getBoundingClientRect(),
    x = e.clientX - b.x - b.width / 2,
    y = e.clientY - b.y - b.height / 2,
    r = Math.max(40, Math.hypot(x, y));
  stick.x = x / r;
  stick.y = y / r;
  $("stick").firstChild.style.transform =
    "translate(" + stick.x * 35 + "px," + stick.y * 35 + "px)";
}
$("stick").onpointerdown = (e) => {
  stick.id = e.pointerId;
  e.currentTarget.setPointerCapture(e.pointerId);
  moveStick(e);
};
$("stick").onpointermove = moveStick;
$("stick").onlostpointercapture = (e) => {
  if (stick.id === e.pointerId) {
    stick.id = null;
    stick.x = stick.y = 0;
    $("stick").firstChild.style.transform = "";
  }
};
const keyHint = {
  hit: "J",
  jump: "Space",
  dodge: "Shift",
  s1: "1",
  s2: "2",
  s3: "3",
  s4: "4",
  ult: "Q",
  hp: "Z",
  mp: "X",
  food: "C",
  tool: "V",
};
function pad(parent, k, html) {
  let a = document.createElement("button");
  a.dataset.act = k;
  a.innerHTML = "<kbd>" + keyHint[k] + "</kbd>" + html;
  a.onpointerdown = (e) => {
    e.preventDefault();
    try {
      a.setPointerCapture(e.pointerId);
    } catch {}
    if (k === "hit") held = true;
    act(k);
  };
  a.onlostpointercapture = () => {
    if (k === "hit") held = false;
  };
  parent.append(a);
  return a;
}
const pads = {};
for (let [k, s] of [
  ["hit", "攻撃"],
  ["jump", "跳躍"],
  ["dodge", "回避"],
])
  pads[k] = pad($("actions"), k, (k==="hit" ? '<i class="hit1563"></i>' : icon(k)) + "<span>" + s + "</span><em></em>");
for (let k of ["s1", "s2", "s3", "s4", "ult"])
  pads[k] = pad($("actions"), k, "<strong></strong><span></span><em></em>");
for (let [k, s] of [
  ["hp", "♥"],
  ["mp", "✦"],
  ["food", "食"],
  ["tool", "道"],
])
  pads[k] = pad(
    $("quick"),
    k,
    "<strong>" + s + "</strong><span></span><em></em>",
  );
for (let b of document.querySelectorAll("#nav button:not(#crew13)"))
  b.innerHTML = icon(b.dataset.go);
for (let b of document.querySelectorAll("[data-go]"))
  b.onclick = () => show(b.dataset.go);
$("use").onclick = () => act("use");
$("posture").onclick = () => {
  $("posePanel").hidden = !$("posePanel").hidden;
  $("posture").setAttribute("aria-expanded", String(!$("posePanel").hidden));
};
for (let b of document.querySelectorAll("[data-pose]"))
  b.onclick = () => {
    Stride.command(b.dataset.pose);
    if (!$("posePanel").hidden) $("posture").click();
  };
document.addEventListener("keydown", (e) => {
  if (!P) return;
  // v15.1: お問い合わせの窓を開いているあいだは、文字を打ってもゲームは動かない。
  if (document.querySelector("dialog[open]")) return;
  let typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
  if (e.code === "Tab" || e.code === "Escape") {
    e.preventDefault();
    if (e.repeat) return;
    if (page) hide();
    else show("menu");
    return;
  }
  if (page || typing || e.repeat) return;
  let cmd = {
    KeyG: "pace",
    KeyH: "duck",
    KeyY: "aim",
    KeyI: "view",
    KeyN: "reload",
  }[e.code];
  if (cmd) {
    e.preventDefault();
    Stride.command(cmd);
    return;
  }
  let a = {
    KeyJ: "hit",
    Space: "jump",
    ShiftLeft: "dodge",
    ShiftRight: "dodge",
    Digit1: "s1",
    Digit2: "s2",
    Digit3: "s3",
    Digit4: "s4",
    KeyQ: "ult",
    KeyR: "s1",
    KeyZ: "hp",
    KeyX: "mp",
    KeyC: "food",
    KeyV: "tool",
    KeyE: "use",
  }[e.code];
  if (e.code === "KeyF") aimQuest();
  let go = { KeyM: "map", KeyB: "bag", KeyT: "skill" }[e.code];
  if (go) {
    show(go);
    return;
  }
  if (a) {
    e.preventDefault();
    if (a === "hit") held = true;
    act(a);
  }
  keys[e.code] = true;
});
document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
  if (e.code === "KeyJ") held = false;
});
window.addEventListener("blur", reset);
document.addEventListener("visibilitychange", () => {
  reset();
  if (document.hidden) {
    if (P) saveNow();
  } else if (P) {
    soundOn();
    sendPosition(true);
  }
});
document.oncontextmenu = (e) => {
  if (P) e.preventDefault();
};
function quest() {
  if (P.d >= 0) {
    let left = guardsLeft(),
      boss = enemies.find((e) => e.boss);
    return P.chests[Z.id]
      ? "北の宝箱を開ける"
      : left&&!Expanse144.locked()
        ? "護衛を倒す　残り " + left
        : !infoHP(boss)
          ? (Expanse144.charges()?"バッグの再臨の鐘で再挑戦":"踏破済み ・ 南の出口へ")
          : boss.awake
            ? (Expanse144.summoned()?"結界を守る眷属　残り "+Expanse144.summoned():boss.name + " を討伐")
            : "奥で眠るボスに近づく";
  }
  if (P.tasks[P.track] && Saga.find(P.track)?.book !== undefined) return Saga.text();
  if (P.quest < 2)
    return [
      "村長ガルドと話す",
      P.kills < 3 ? "東のゴブリン　" + P.kills + " / 3" : "村長に報告する",
    ][P.quest];
  let next = nextLevel();
  return (
    Saga.text() ||
    (!next
      ? "九つの聖堂を踏破　" +
        P.clears.slice(0, 9).filter(Boolean).length +
        " / 9"
      : P.lv >= next
        ? "転職の神殿へ"
        : "次の転職　Lv." + next)
  );
}
function dataText(el, str) {
  if (el.textContent !== str) el.textContent = str;
}
function fill(el, v) {
  let s = clamp(v * 100, 0, 100).toFixed(1) + "%";
  if (el.style.width !== s) el.style.width = s;
}
function updateHUD() {
  GearArt1563.attack(pads.hit, P.equip[0]);
  Smith.hud();
  Tamer.cards();
  Crew.hud();
  Crew.tick();
  Community14.hud();
  Layout13.ensure();
  let c = hero.chant;
  // 道具欄のすぐ上に出す。画面の大きさで高さが違うので、出すときに測る。
  if (c && $("chant").hidden)
    $("chant").style.bottom =
      Math.round(Screen144.size.h - $("quick").getBoundingClientRect().top + 8) + "px";
  $("chant").hidden = !c;
  if (c) {
    dataText($("chant").children[0], "詠唱　" + skills[c.id].name);
    fill($("chant").querySelector("i"), c.t / c.max);
    $("chant").style.setProperty("--tone", elementColors[skills[c.id].el]);
  }
  let alarm = Raid.hud();
  $("raid").hidden = !alarm || P.d >= 0;
  dataText($("raid"), alarm);
  if (P.pin && P.d < 0 && distance(P, P.pin) < U * 4) {
    delete P.pin;
    dirty = true;
    toast("指定した地点に到着しました");
  }
  dataText($("focus"), P.pin && P.d < 0 ? "⚑ ピン" : "◎ 目標");
  let t = now();
  dataText($("info"), "Lv." + P.lv + " " + P.name + " ・" + jobName());
  $("info").style.color = job() ? ranks[jobRank()].color : "";
  fill($("hp"), P.hp / A.hp);
  fill($("mp"), P.mp / A.mp);
  fill($("st"), hero.st / A.st);
  fill($("food"), P.food / 100);
  fill($("xp"), P.lv === 100 ? 1 : P.xp / xpNeed());
  fill($("shieldbar"), hero.shield / A.hp);
  dataText($("life"), Math.ceil(P.hp) + " / " + A.hp);
  dataText($("mana"), Math.floor(P.mp) + " / " + A.mp);
  dataText($("foodtext"), "満腹 " + Math.ceil(P.food));
  $("foodtext").className = P.food < 25 ? "low" : "";
  let b = bossNow?.awake && infoHP(bossNow) > 0 ? bossNow : null;
  $("boss").hidden = !b;
  $("place").hidden = !!b;
  document.body.classList.toggle("fight", !!b);
  if (b) {
    let hp = Expanse144.phaseHP(b, Math.max(0, infoHP(b) - b.pending)) / b.max;
    let bound = Expanse144.summoned();
    let exposed = !bound && b.staggerUntil > clock;
    $("boss").classList.toggle("bound144", !!bound);
    $("boss").classList.toggle("exposed", exposed);
    $("boss").classList.toggle("rage", !!b.rage);
    dataText(
      $("window4"),
      bound ? "結界発動　眷属を倒せ　残り " + bound + " 体" : exposed
        ? "核が露出　与ダメージ +35%　" +
            ((b.staggerUntil - clock) / 1000).toFixed(1) +
            "秒"
        : "",
    );
    dataText(
      $("bossweak"),
      (b.rage ? "激怒　" : "") + "弱点 " + elements[b.weak],
    );
    let danger = hazards
      .filter((h) => h.src === b && !h.done && h.t1 > clock && inHazard(h, P))
      .sort((x, y) => x.t1 - y.t1)[0];
    $("danger4").hidden = !danger;
    if (danger) {
      dataText(
        $("danger4"),
        (danger.shape === "safe"
          ? "安全地帯へ"
          : danger.low
            ? "跳躍・回避"
            : "範囲外へ・回避") +
          "　" +
          (Math.ceil((danger.t1 - clock) / 100) / 10).toFixed(1) +
          "秒",
      );
      $("danger4").style.setProperty(
        "--bar",
        (100 * (clock - danger.t0)) / (danger.t1 - danger.t0) + "%",
      );
    }
    fill($("bosshp"), hp);
    fill($("bosslag"), hp);
    dataText($("bossname"), "Lv." + b.lv + "　" + b.name);

    $("bossweak").style.color = elementColors[b.weak];
    dataText(
      $("bossmove"),
      b.freeze > 0
        ? "凍結"
        : b.move && clock - b.moveAt < 1700
          ? "《" + b.move + "》"
          : Math.ceil(hp * 100) + "%",
    );
  }
  const localTime156 = Moon156.time();
  if (page==="settings" && $("worldtime156")) dataText($("worldtime156"),localTime156);
  if ($("place").dataset.time !== localTime156) $("place").dataset.time=localTime156;
  dataText(
    $("place"),
    (rimAt12(P)||Z).name +
      "　" +
      (online
        ? connected
          ? room + " · " + (1 + activePeers().length) + "/8人"
          : "再接続中"
        : "ソロ"),
  );
  dataText($("task"), "◆　" + quest());
  dataText(
    $("conditions"),
    [
      !areaReady ? "同期中" : null,
      hero.ail ? hero.status : null,
      hero.ward > 0 ? "加護" : null,
      hero.stride.wet > 0.28 ? "濡れ" : null,
      hero.stride.wind ? "息切れ" : null,
      hero.stride.clip === "reload" ? "装填" : null,
      hero.shield > 0 ? "障壁" : null,
      hero.haste ? "加速" : null,
      hero.smoke ? "煙幕" : null,
      hero.bind ? "鈍足" : null,
      P.food <= 0 ? "空腹" : null,
      ...Object.keys(P.buffs)
        .filter((k) => P.buffs[k] > t)
        .map(
          (k) => buffNames[k] + " " + (k==="xp145" ? duration145(P.buffs[k]-t) : Math.ceil((P.buffs[k] - t) / 1000) + "秒"),
        ),
    ]
      .filter(Boolean)
      .join("・"),
  );
  Stride.hud();
  $("use").hidden = !nearby || !!hero.chant;
  if (nearby) dataText($("use"), nearby.name + (nearby.npc ? "と話す" : "") + "　›");
  for (let k of ["s1", "s2", "s3", "s4", "ult"]) {
    let a = pads[k],
      id = k === "ult" ? P.ult : P.slots[+k[1] - 1],
      s = skills[id],
      [, glyph, name, cd] = a.children;
    a.classList.toggle("empty", !s);
    a.classList.toggle("dry", !!s && P.mp < skillMp(s));
    if (a.dataset.skill !== String(id)) {
      a.dataset.skill = String(id);
      if (s) glyph.innerHTML = skillArt(s);
      else glyph.textContent = "＋";
      a.style.setProperty("--tone", s ? elementColors[s.el] : "#e5c896");
      a.setAttribute("aria-label", s ? s.name : "スキル選択");
    }
    dataText(
      name,
      s
        ? s.name.replace("奥義・", "").slice(0, 5)
        : k === "ult"
          ? "奥義"
          : "空き",
    );
    glyph.style.color = s ? elementColors[s.el] : "";
    let left = s ? hero.cool[id] : 0;
    a.style.setProperty(
      "--remaining",
      left > 0 ? 360 * clamp(left / skillCd(s), 0, 1) + "deg" : "0deg",
    );
    a.classList.toggle("charging", left > 0);
    dataText(
      cd,
      left > 0 ? (left < 9.95 ? left.toFixed(1) : Math.ceil(left) + "") : "",
    );
  }
  dataText(pads.dodge.lastChild, hero.lock > 0 ? hero.lock.toFixed(1) : "");
  // v13: 道具のボタンは、自分でセットした品だけを使う。
  for (let k of ["hp", "mp", "food", "tool"]) {
    let id = P.belt13?.[k],
      g = goods[id],
      n = g ? P.goods[id] || 0 : 0,
      a = pads[k];
    if (g) Artwork.quick(a, g);
    else if (a.dataset.image !== "") {
      a.dataset.image = "";
      a.children[1].innerHTML = "<strong>＋</strong>";
      a.title = "未設定";
    }
    dataText(a.children[2], g ? g.name.slice(0, 4) : "未設定");
    dataText(a.lastChild, g ? (n > 99 ? "99+" : "" + n) : "");
    a.classList.toggle("none", !n);
    a.classList.toggle("unset13", !g);
    a.classList.toggle(
      "call",
      n > 0 && !!g && { heal: P.hp / A.hp < 0.35, mana: P.mp / A.mp < 0.2, food: P.food < 25 }[g.type],
    );
  }
  if (hero.sip > 0 && goods[P.belt13?.hp]?.type === "heal") dataText(pads.hp.children[2], hero.sip.toFixed(1) + "秒");
  pads.hp.classList.toggle("dry", hero.sip > 0);
}
const main = document.querySelector("main");
const safeText = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const button = (act, label, style = "", off = false) =>
  '<button class="' +
  style +
  '" data-do="' +
  act +
  '" ' +
  (off ? "disabled" : "") +
  ">" +
  label +
  "</button>";
const row = (s, a = "") =>
  '<div class="row"><div>' + s + "</div>" + a + "</div>";
const sub = (s) => "<br><small>" + s + "</small>",
  grid = (s) => '<div class="grid">' + s + "</div>",
  seg = (s) => '<div class="seg">' + s + "</div>",
  chip = (text, color) =>
    '<span class="chip" style="color:' + color + '">' + text + "</span>",
  rankChip = (r) => chip(ranks[r].name, ranks[r].color),
  elChip = (e) => (e ? chip(elements[e], elementColors[e]) : ""),
  tabs = (key, now, list) =>
    seg(
      list
        .map(([id, name]) =>
          button("tab:" + key + ":" + id, name, now === id ? "chosen" : ""),
        )
        .join(""),
    );
// 討伐したボスが戻るまでの時間。自分で倒した記録から出す。
// ボスとのレベル差の注意書き。
const gapWarn13 = (lv) => {
  let g = lv - P.lv;
  return g >= 10
    ? '<div class="warn">今のレベルではボスに1ダメージしか与えられず、受ける傷は4倍以上です（10以上の格上）。</div>'
    : g >= 6
      ? '<div class="warn">ボスはかなりの格上です。与えるダメージは約10分の1以下、受ける傷は2倍以上になります。</div>'
      : g >= 3
        ? '<div class="warn">ボスは格上です。与えるダメージが半分以下になります。</div>'
        : "";
};
const bossWait13 = (id) => {
  let t = P.bossT13?.[id],
    left = t ? t + BOSS_RESPAWN - now() : 0;
  return left > 0 ? '<p class="down">ボスは討伐済み。あと約 ' + Math.ceil(left / 60000) + " 分で復活します。</p>" : "";
};
const headings = {
  menu: "冒険メニュー",
  bag: "バッグ",
  status: "ステータス",
  skill: "スキルツリー",
  map: "全体マップ",
  job: "転職の神殿",
  tree: "役職図鑑",
  book: "転職の書",
  usebook: "書を開く",
  sellbook: "競売に出品",
  auction: "競売所",
  shop: "道具屋",
  smith: "鍛冶屋",
  tomes: "魔導書店",
  inn: "宿屋",
  tavern: "酒場",
  trade: "交易所",
  potion: "ポーション屋",
  guild: "冒険者ギルド",
  raid: "襲撃と警鐘",
  tailor: "仕立屋",
  log: "依頼帳",
  towns: "町と転移陣",
  talk: "会話",
  scene: "会話",
  elder: "村長 ガルド",
  gate: "地下聖堂",
  abyss: "超高難度の迷宮",
  exit: "帰還の門",
  chest: "踏破の宝箱",
  settings: "設定",
  guide: "冒険の手引き",
  confirm: "運命の選択",
  travel: "地域の情報",
  help: "操作方法",
};
const view2 = {
  bag: "gear",
  slot: -1,
  shop: "all",
  smith: "weapon",
  tree: "base",
  job: -1,
  skill: null,
  book: null,
  min: 1000,
  hours: 1,
  el: 0,
  npc: "garudo",
  line: 0,
  log: "now",
  tome: "all",
  trial: null,
  town: null,
};
// スマホの「戻る」（Androidの戻るボタンや端からのスワイプ）では、ゲームから出ずに画面を閉じる。
let dropping11=false,backHeld = false,
  depth = 0;
function holdBack() {
  if (backHeld || dropping11) return;
  try {
    history.pushState({ astra8: 1 }, "");
    backHeld = true;
  } catch {}
}
function dropBack() {
  if (!backHeld) return;
  backHeld = false;
  try {
    if (history.state?.astra8) { dropping11=true; history.back(); }
  } catch {dropping11=false;}
}
addEventListener("popstate", () => {
  if(dropping11){dropping11=false;if(page)holdBack();return;}
  // まだ自分で積んだ履歴の上にいるなら、何もしない。
  if (history.state?.astra8) {
    backHeld = !!page;
    return;
  }
  if (!backHeld) return;
  backHeld = false;
  if (!P || !page) return;
  // 外から直接開いた画面は閉じる。メニューからたどった画面は、ひとつ前へ戻る。
  if (depth > 1 && $("back").style.visibility === "visible") {
    depth -= 2;
    show(previous);
  } else hide();
});
function hide() {
  if ($("gemView1562").open) $("gemView1562").close();
  Vendors145.begin(null);
  if (!P || P.hp <= 0) return;
  if (page==="smith") Smith.reset();
  dropBack();
  depth = 0;
  $("shade").hidden = true;
  page = "";
  document.activeElement?.blur?.();
  reset();
  updateHUD();
}
$("back").onclick = () => {
  depth = Math.max(0, depth - 2);
  show(previous);
};
$("close").onclick = hide;
$("shade").onclick = (e) => {
  if (e.target === $("shade")) hide();
};
const gearName = (g, inspectKey) =>
  (inspectKey ? Harvest156.gearPreview(g,inspectKey) : Artwork.gear(g)) +
  '<span style="color:' +
  colors[g.rank] +
  '">' +
  g.name + (g.plus?" ＋"+g.plus:"")+
  "</span>";
const fitText = (g) => {
  let why = barred(g);
  return g.sig !== undefined
    ? chip(signatures[g.sig].who + "専用", "#ffd27a") +
        (why ? " <span class=down>" + why + "</span>" : "")
    : needLv(g) > 1
      ? "<span class=" + (why ? "down" : "up") + ">必要 Lv." + needLv(g) + "</span>"
      : "";
};
function gearCard(g, compare, inspectKey) {
  let diff = "";
  if (compare) {
    let d = fitScore(g) - fitScore(P.equip[g.slot]);
    diff =
      Math.abs(d) < 0.5
        ? ""
        : d > 0
          ? ' <b class="up">▲' + Math.round(d) + "</b>"
          : ' <b class="down">▼' + Math.round(-d) + "</b>";
  }
  let fit = g.slot || !job() || g.wt === job().type;
  return (
    gearName(g,inspectKey) +
    diff +
    Smith.meter(g) + (Temper.broken(g)?'<b class="down"> 効果停止中</b>':"") +
    sub(
      grades[g.rank] +
        " ・ " +
        (g.axe?"戦斧（剣士系）":g.slot ? slotNames[g.slot] : weaponNames[g.wt]) +
        (g.slot < 5 && g.sig === undefined ? " ・ 装備できる職：" + (jobBar151(g) ? "<span class=down>" + fitNote151(g) + "</span>" : fitNote151(g)) : "") +
        " ・ Lv." +
        (g.grow ? P.lv + "（成長）" : g.lv) +
        (fit ? "" : " ・ <span class=down>適性外で7割</span>") +
        (fitText(g) ? " ・ " + fitText(g) : "") +
        "<br>" +
        (g.sig !== undefined ? signatures[g.sig].text + "<br>" : "") +
        gearText(g) + (g.plus?"　鍛錬 ＋"+g.bonusPct+"%":"")+(!g.slot?"<br>通常攻撃　"+(["斬撃","魔弾","連刺","矢","光弾","拳打","刺突","炸裂弾","衝撃波","音波","大薙ぎ"][Combat.profile(g).id])+" ・ 射程 "+(Combat.profile(g).range/U).toFixed(1)+" m":"")+
        (g.a
          ? "<br>" +
            g.a
              .map((p) =>
                p[0] === "cast"
                  ? '<b class="cast8">' + perkText(p) + "</b>"
                  : perkText(p),
              )
              .join("　")
          : "") +
        (g.set !== undefined
          ? "<br>" +
            setList[g.set].name +
            "セット（2点で30%・4点で65%・6点で " +
            perkText(setList[g.set].bonus) +
            "）"
          : ""),
    )
  );
}
const fitScore = (g) =>
  gearScore(g) * (g.slot || !job() || g.wt === job().type ? 1 : 0.7);
const skillNote = (s) =>
  s.type === "passive"
    ? ""
    : "消費魔力 " +
      skillMp(s) +
      (rareMp(s) > 1 ? "（レア度 ×" + rareMp(s) + "）" : "") +
      "　再使用 " +
      skillCd(s).toFixed(1).replace(".0", "") +
      "秒";
const ailHelp = {
  凍傷: "移動速度が低下",
  火傷: "毎秒HPが減少",
  毒: "毎秒HPが減少",
  呪い: "攻撃ダメージが低下",
  感電: "スタミナを消耗",
};
function canLearn(s) {
  let rank = P.learned[s.id] || 0,
    has = s.req.map((i) => !!P.learned[i]),
    open = !s.req.length || (s.any ? has.some(Boolean) : has.every(Boolean));
  if (s.tome !== undefined) return "魔導書を重ねて読むと強くなります";
  if (s.job >= 0 && !P.jobs.includes(s.job))
    return "この役職では覚えられません";
  if (rank >= 3) return "これ以上強化できません";
  if (!open)
    return (
      "先に「" +
      s.req.map((i) => skills[i].name).join(s.any ? "」か「" : "」と「") +
      "」が必要"
    );
  if (P.lv < s.need) return "Lv." + s.need + " で解放";
  if (P.sp < s.cost) return "SP が足りません（必要 " + s.cost + "）";
  return "";
}
function treeView(ids) {
  let rows = Math.max(...ids.map((i) => skills[i].row)) + 1,
    links = "";
  for (let i of ids) {
    let s = skills[i];
    for (let r of s.req) {
      let q = skills[r],
        on = P.learned[r];
      links +=
        '<path d="M' +
        (q.col * 100 + 50) +
        " " +
        (q.row * 78 + 60) +
        " L" +
        (s.col * 100 + 50) +
        " " +
        (s.row * 78 + 18) +
        '" stroke="' +
        (on ? "#ffd98a" : "#55657f") +
        '" stroke-width="' +
        (on ? 3 : 2) +
        '" ' +
        (s.any ? 'stroke-dasharray="6 5"' : "") +
        ' vector-effect="non-scaling-stroke" fill="none"/>';
    }
  }
  return (
    '<div class="tree"><svg viewBox="0 0 300 ' +
    rows * 78 +
    '" preserveAspectRatio="none">' +
    links +
    "</svg>" +
    ids
      .map((i) => {
        let s = skills[i],
          rank = P.learned[i] || 0,
          why = canLearn(s),
          set = P.slots.indexOf(i);
        return button(
          "pick:" + i,
          (s.type === "passive"
            ? "<strong>◇</strong> "
            : '<strong style="color:' +
              elementColors[s.el] +
              '">' +
              skillArt(s) +
              "</strong> ") +
            s.name +
            "<small>" +
            (rank
              ? "★".repeat(rank) +
                (set >= 0
                  ? " 枠" + (set + 1)
                  : P.ult === i
                    ? " 奥義枠"
                    : s.type === "passive"
                      ? " 常時"
                      : "")
              : s.cost + " SP" + (P.lv < s.need ? " ・ Lv." + s.need : "")) +
            "</small>",
          (rank ? "got " : why ? "lock " : "can ") +
            (view2.skill === i ? "on" : ""),
        ).replace(
          "<button",
          '<button style="grid-column:' +
            (s.col + 1) +
            ";grid-row:" +
            (s.row + 1) +
            '"',
        );
      })
      .join("") +
    "</div>"
  );
}
const lineOwner = (l) => {
  let o = ownerOf(l.id);
  if (myLine() === l) return "あなたの役職";
  if (!o) return l.rank >= 2 ? "まだ世界のどこかに眠っている" : "";
  return (
    (o.uid === uid ? "あなた" : safeText(o.name)) +
    { held: " が書を所持", listed: " が競売に出品中", sale: " が競売所に出品中", used: " がこの役職" }[o.s]
  );
};
function lineCard(l, known) {
  return row(
    known
      ? "<b>" +
          l.name +
          "</b> " +
          rankChip(l.rank) +
          sub(
            l.steps.map((i) => jobs[i].name).join(" → ") +
              "（英雄職）<br>" +
              weaponNames[l.type] +
              " ・ " +
              elements[jobs[l.steps[0]].el] +
              "属性 ・ 固有特性 " +
              l.trait +
              (lineOwner(l) ? "<br>" + lineOwner(l) : ""),
          )
      : "<b>？？？</b> " +
          rankChip(l.rank) +
          sub(
            "転職の書で就ける隠し役職" +
              (l.rank >= 2 ? "<br>" + lineOwner(l) : ""),
          ),
  );
}
const left = (ms) =>
  ms <= 0
    ? "終了"
    : ms > 3600000
      ? "残り " + (ms / 3600000).toFixed(1) + " 時間"
      : "残り " + Math.ceil(ms / 60000) + " 分";
const pages = {
  help: () =>
    "<p>画面をドラッグして視点を回転。スマホは左下のパッドで移動し、右下の攻撃を長押しすると近くの敵を攻撃します。速さは設定の「視点の感度」で変えられます。</p><p>赤い範囲は回避で、黄色い範囲は回避か跳躍でよけられます。回避はスタミナ30。ぎりぎりでよけると魔力が少し戻ります。</p>" +
    [
      ["移動 / 視点", "WASD・矢印 / ドラッグ・K・L"],
      ["攻撃・跳躍・回避", "J ・ Space ・ Shift"],
      ["見切り", "敵の攻撃が届く直前に攻撃"],
      ["詠唱の中断", "同じ技のボタンをもう一度"],
      ["スキル4枠 / 奥義", "1 2 3 4 / Q"],
      ["HP薬・魔力薬・食事・道具", "Z ・ X ・ C ・ V"],
      ["調べる・目標を向く", "E ・ F"],
      ["地図・鞄・スキル", "M ・ B ・ T"],
      ["メニュー", "Tab / Esc"],
    ]
      .map((a) => row(...a))
      .join(""),
  status: () => {
    let bonus = jobRank();
    return (
      "<p>Lv." +
      P.lv +
      "　" +
      jobName() +
      " " +
      (job() ? rankChip(bonus) : "") +
      "</p><b>残り " +
      P.ap +
      " ポイント</b>" +
      sub(
        "1レベルごとに3ポイント。Lvが5上がるたびに、レア度の分 +" +
          bonus +
          "（レア1・ユニーク2・レジェンダリー3）",
      ) +
      stats
        .map((s, i) =>
          row(
            s +
              "　+" +
              P.stats[i] +
              sub(
                [
                  "最大HP " + A.hp,
                  "物理攻撃 " + Math.round(A.atk),
                  "魔法攻撃 " +
                    Math.round(A.mag) +
                    " ・ 最大魔力 " +
                    A.mp +
                    " ・ 詠唱短縮 " +
                    percent(A.cast),
                  "防御 " + Math.round(A.def),
                  "移動 " +
                    Math.round(A.speed) +
                    " ・ 攻撃間隔 " +
                    A.rate.toFixed(2) +
                    "秒 ・ 会心 " +
                    Math.round(A.crit * 100) +
                    "%",
                ][i],
              ),
            button("ap:" + i + ":1", "＋1", "", !P.ap) +
              button("ap:" + i + ":5", "＋5", "", P.ap < 5) +
              button("ap:" + i + ":all", "全部", "", !P.ap),
          ),
        )
        .join("") +
      (myLine() ? "<h3>固有特性</h3>" + myLine().trait : "") +
      Journey12.setStatus()
    );
  },
  confirm: () => {
    let j = jobs[selected],
      why = promoteBlock(j);
    return (
      "<b>" +
      j.name +
      "</b> " +
      rankChip(j.rank) +
      " " +
      elChip(j.el) +
      sub(
        stats[j.focus] +
          " +" +
          Math.round(j.bonus) +
          " ・ 転職の祝いに「" +
          j.name +
          "の" +
          weaponNames[j.type] +
          "」を受け取る",
      ) +
      j.skills
        .map((i) => row(skills[i].name + sub(describe(skills[i], 1))))
        .join("") +
      "<p>次の分岐　" +
      (children[j.id].map((i) => jobs[i].name).join(" / ") ||
        "英雄職（最終）") +
      "</p><p>基本職からの系統は、あとから選び直せません。覚えたスキルは引き継ぎます。</p>" +
      (why ? "<p>" + why + "</p>" : "") +
      button("promote", "転職を確定", "wide gold", !!why)
    );
  },
  tree: () => {
    let h = tabs("tree", view2.tree, [
      ["base", "基本職の系譜"],
      ["0", "隠し・ノーマル"],
      ["1", "レア"],
      ["2", "ユニーク"],
      ["3", "レジェンダリー"],
    ]);
    if (view2.tree !== "base") {
      let r = +view2.tree;
      return (
        h +
        "<p>転職の書だけで就ける役職。" +
        [
          "ノーマルにも隠し役職と英雄職があります。",
          "派生のレアとは別の、隠れたレア役職です。",
          "転職の書は各ルームに1冊。別ルームから同職で参加可能。Lvが5上がるごとに +2 ポイント。",
          "転職の書は各ルームに1冊。別ルームから同職で参加可能。レベルはそのままで、レベルごとの成長が3倍以上。Lvが5上がるごとに +3 ポイント（それまでのレベルのぶんも転職したときにもらえる）。",
        ][r] +
        "</p>" +
        lines
          .filter((l) => l.rank === r)
          .map((l) =>
            lineCard(
              l,
              P.known.includes(l.id) || (online && !!registry["b" + l.id]),
            ),
          )
          .join("")
      );
    }
    let j = jobs[view2.job];
    h +=
      "<b>派生でたどる200職　10 → 20 → 50 → 120</b><p>Lv.10 / 30 / 60 / 100。届くのはレアまで。</p>";
    if (j)
      h +=
        button("branch:" + j.parent, "‹ 前の分岐") +
        "　<b>" +
        j.name +
        "</b> " +
        rankChip(j.rank) +
        " " +
        elChip(j.el) +
        j.skills
          .map((i) => row(skills[i].name + sub(describe(skills[i], 1))))
          .join("");
    return (
      h +
      grid(
        children[view2.job]
          .map((i) =>
            button(
              "branch:" + i,
              jobs[i].name + (jobs[i].rank ? "<br>" + rankChip(1) : ""),
              P.jobs.includes(i) ? "chosen" : "",
            ),
          )
          .join(""),
      ) +
      (j?.hero ? "<b>✦ 英雄職</b>" : "")
    );
  },
  book: () =>
    P.books.length
      ? "<p>使うと書は消えます。使う、競売所に出品する（マルチ）、店に売る、のどれかを選べます。</p>" +
        P.books
          .map((b) => {
            let l = lines[b.l];
            return row(
              '<b style="color:' +
                ranks[l.rank].color +
                '">' +
                Artwork.book(l) +
                bookName(l) +
                "</b> " +
                rankChip(l.rank) +
                sub(
                  (localBook1564(b)?"":"発行元 "+safeText(bookWorld1564(b))+" ・ 使用可能。売買は発行元のみ<br>")+
                  l.steps.map((i) => jobs[i].name).join(" → ") +
                    "<br>" +
                    weaponNames[l.type] +
                    " ・ " +
                    elements[jobs[l.steps[0]].el] +
                    "属性<br>固有特性　" +
                    l.trait +
                    "<br>競売の相場　" +
                    Market146.range(Market146.book(l)),
                ),
              button("openbook:" + b.k, "使う", "gold") +
                button("listbook:" + b.k, "競売所に出品", "", !online||!localBook1564(b)) +
                button("dumpbook:" + b.k, "売る " + bookPrice[l.rank] + " G","",!localBook1564(b)),
            );
          })
          .join("") +
        (online
          ? ""
          : sub(
              "競売所はワールドの冒険者どうしの仕組みなので、マルチプレイで使えます。",
            ))
      : "<p>転職の書はまだ持っていません。</p><p>転職の書は魔物からは出ません。隠し職業ごとに、その職にふさわしい隠し依頼があり、それを終えた人だけが受け取れます。ユニークとレジェンダリーの書はワールドに1冊ずつ。レジェンダリーの条件は、ふつうに遊んでいるだけではまず満たせないほど厳しいものです。</p>",

  usebook: () => {
    let b = P.books.find((b) => b.k === view2.book),
      l = lines[b?.l];
    if (!l) return "この書はもう手元にありません。";
    let j = jobs[l.steps[0]],
      old = myLine();
    return (
      '<h3 style="color:' +
      ranks[l.rank].color +
      '">' +
      Artwork.book(l) +
      bookName(l) +
      "</h3>" +
      rankChip(l.rank) +
      " " +
      elChip(j.el) +
      "<p>" +
      l.steps
        .map((i, n) => jobs[i].name + "（Lv." + lineLevels[n] + "）")
        .join(" → ") +
      "</p><p>固有特性　" +
      l.trait +
      "</p>" +
      '<div class="warn">' +
          (!job()
            ? "無職から転職します。"
            : "今の役職「" + jobName() + "」から切り替わり、元には戻せません。") +
          "レベルと振ったポイントはそのまま、続きから育てます。魔導書で覚えた技は残ります。" +
          (lineSkills().length
            ? "<br><br><b>前の役職で覚えた技 " +
              lineSkills().length +
              " 個を忘れます</b>（使ったSP " +
              lineSkills().reduce((n, id) => n + skills[id].cost * P.learned[id], 0) +
              " は戻ります）。"
            : "") +
          ((P.kept142 || []).length ? "以前 Lv.100 まで育てて残した技 " + P.kept142.length + " 個は残ります。" : "") +
          ((() => { P.rankAp151 ??= jobRank() * Math.floor(P.lv / 5); const owe = l.rank * Math.floor(P.lv / 5) - P.rankAp151; return owe > 0 ? "<br><br><b>これまでのレベルのぶんの能力値 +" + owe + "</b>（Lvが5上がるたびのレア度ぶん。この職で Lv." + P.lv + " まで育てた場合と同じになります）。" : ""; })()) +
          "</div>" +
      (old?.rank >= 2
        ? "<p>今の役職の書は発行元の世界に還ります。別のルームで転職したときは、発行元に戻ると反映されます。</p>"
        : "") +
      "<p>書は1度使うと無くなります。</p>" +
      button("usebook!", "書を使って転職する", "wide gold") +
      button("book", "やめる", "wide")
    );
  },
  sellbook: () => {
    let b = P.books.find((b) => b.k === view2.book),
      l = lines[b?.l];
    if (!l) return "この書はもう手元にありません。";
    return (
      "<h3>" +
      Artwork.book(l) +
      bookName(l) +
      "</h3>" +
      rankChip(l.rank) +
      "<p>ワールド " +
      safeText(room) +
      " の冒険者だけが入札できます。入札が1度でも入ると取り下げられません。</p>" +
      row("相場の目安", Market146.range(Market146.book(l)) + (l.rank >= 2 ? sub("ワールドに1冊だけの書です") : "")) +
      row(
        "開始価格",
        '<input type="number" inputmode="numeric" data-num="min" min="1" max="1000000000" value="' +
          view2.min +
          '">',
      ) +
      row(
        "期間",
        seg(
          [
            [1 / 6, "10分"],
            [1, "1時間"],
            [12, "12時間"],
            [24, "24時間"],
          ]
            .map(([h, s]) =>
              button("hours:" + h, s, view2.hours === h ? "chosen" : ""),
            )
            .join(""),
        ),
      ) +
      button("sellbook!", "出品する", "wide gold")
    );
  },
  auction: () => {
    if (!online)
      return (
        "<p>競売は、同じワールドの冒険者だけが入札できる仕組みです。ソロには入札する相手がいないため、マルチプレイで開けます。</p><p>ソロで見つけた転職の書は、自分で使うか店に売ることができます。</p>" +
        button("book", "転職の書を見る", "wide")
      );
    let list = Object.entries(auctions).sort((a, b) => a[1].end - b[1].end),
      t = now();
    return (
      '<b class="wallet7">' +
      Artwork.coin +
      "所持金　" +
      P.gold +
      " G</b>" +
      sub("入札額は預かり金になり、上回られるとすぐ全額戻ります。") +
      (P.books.length ? button("book", "自分の書を出品する", "wide") : "") +
      (list
        .map(([id, a]) => {
          let l = lines[a.line],
            mine = a.seller === uid,
            top = a.bidder === uid,
            over = t >= a.end,
            min = nextBid(a);
          return row(
            '<b style="color:' +
              ranks[l.rank].color +
              '">' +
              Artwork.book(l) +
              bookName(l) +
              "</b> " +
              rankChip(l.rank) +
              sub(
                l.trait +
                  "<br>相場 " +
                  Market146.range(Market146.book(l)) +
                  "<br>出品 " +
                  safeText(a.sname) +
                  " ・ " +
                  left(a.end - t) +
                  "<br>" +
                  (a.bid
                    ? "現在 " +
                      a.bid +
                      " G（" +
                      (top ? "あなた" : safeText(a.bname)) +
                      "）"
                    : "開始価格 " + a.min + " G ・ 入札なし"),
              ),
            over
              ? "<b>手続き中</b>"
              : mine
                ? "<b>出品中</b>"
                : top
                  ? '<b class="up">最高額</b>'
                  : '<input type="number" inputmode="numeric" data-bid="' +
                    id +
                    '" min="' +
                    min +
                    '" value="' +
                    min +
                    '">' +
                    button("bid:" + id, "入札", "gold", working.has(id)),
          );
        })
        .join("") || "<p>出品されている転職の書はありません。</p>")
    );
  },
  map: () =>
    '<div class="split wide-map"><div class="atlas"><div class="atlas13in"><canvas id="atlas" width="1200" height="1200"></canvas>' +
    (!Journey12.details()?Journey12.pins():
    abysses
      .map((a) =>
        button("zone:" + a.gate, "◆", "deep").replace(
          "<button",
          '<button title="' +
            a.name +
            '" style="left:' +
            (((a.x + abyssGate.x) / SPAN) * 100).toFixed(1) +
            "%;top:" +
            (((a.y + abyssGate.y) / SPAN) * 100).toFixed(1) +
            '%"',
        ),
      )
      .join("") +
    Frontier.buttons() +
    towns
      .map((t) =>
        button("townpin:" + t.id, "⌂", "deep town8").replace(
          "<button",
          '<button title="' +
            t.name +
            '" aria-label="' +
            t.name +
            '" style="left:' +
            (50 + (t.cx * U * 100) / SPAN).toFixed(2) +
            "%;top:" +
            (50 + (t.cz * U * 100) / SPAN).toFixed(2) +
            '%"',
        ),
      )
      .join("") ) +
    Atlas13.extra() +
    "</div>" +
    Atlas13.controls() +
    "</div><div>" +
    Journey12.controls() +
    waypointPanel() +
    sub(
      '矢印が自分、<span style="color:#7de7ff">水色</span>が地下聖堂、<span style="color:#d778ff">紫</span>が超高難度の迷宮、<span style="color:#5dffd8">緑</span>が仲間、⌂は町（押すと道案内）、<span style="color:#9fe8ff">◎</span>は転移陣。転移は町の転移陣からだけできます。',
    ) +
    button("towns", "町と転移陣の一覧", "wide") +
    "</div></div>",
  gate: () =>
    "<h3>" +
    dungeons[Z.id] +
    "</h3><p>護衛をすべて倒すと、大広間の封印が解けます。奥で眠る " +
    Z.boss +
    "（Lv." +
    Math.min(100, Z.lv + 5) +
    "）は、近づくまで戦いが始まりません。</p>" +
    row("推奨", "Lv." + (Math.min(100, Z.lv + 5) - 2) + " 以上") +
    gapWarn13(Math.min(100, Z.lv + 5)) +
    row("弱点", elChip(Z.weak[4])) +
    bossWait13(Z.id) +
    "<p>宝箱から限定シリーズの1部位が16%で出ます。ほかは魔石2個。</p>" +
    button("inside", "聖堂に入る", "wide gold"),
  abyss: () => {
    let a = abysses.find((a) => a.gate === Z.id);
    if (!a) return "<p>この場所には迷宮の入口がありません。</p>";
    return (
      '<h3 style="color:#e3a3ff">' +
      a.name +
      "</h3><p>並の冒険者では太刀打ちできない、超高難度の迷宮。精鋭の護衛3陣と " +
      a.boss +
      "（Lv." +
      Math.min(100, a.lv + 10) +
      "）が待ちます。深淵の中では回復薬の効果が半分になります。</p>" +
      row("推奨", "Lv." + (Math.min(100, a.lv + 10) - 2) + " 以上と回復薬") +
      row("ボスの弱点", elChip(a.weak[4])) +
      bossWait13(a.id) +
      "<p><b>踏破の宝箱から、必ず上級以上の魔導書が手に入ります（秘奥は25%）。限定シリーズ1部位の抽選は22%。ほかは魔石4個。</b><br>転職の書は魔物や宝箱からは出ません。</p>" +
      gapWarn13(Math.min(100, a.lv + 10)) +
      button("dive:" + a.id, "挑戦する", "wide gold")
    );
  },
  exit: () => button("outside", "地上の入口へ", "wide gold"),
  chest: () =>
    (Z.abyss
      ? "深淵の宝箱が脈打っている。古い書の気配がする。"
      : "聖堂の紋章が輝いている。") +
    button(
      "loot",
      "宝箱を開ける",
      "wide gold",
    ),
  shop: () => Pack141.render(true),
  settings: () => {
    const slide = (k, name, min, max, unit = "%") =>
      row(
        name + '　<output id="out' + k + '">' + opt[k] + "</output> " + unit,
        '<input aria-label="' +
          name +
          '" type="range" data-set="' +
          k +
          '" min="' +
          min +
          '" max="' +
          max +
          '" step="5" value="' +
          opt[k] +
          '">',
      );
    return (
      "<h3>視点の感度</h3>" +
      slide("lookX", "左右の感度", 10, 300) +
      slide("lookY", "上下の感度", 10, 300) +
      slide("wheel", "ホイールの拡大速度", 10, 300) +
      row(
        "上下を反転",
        button("flip", opt.flip ? "オン" : "オフ", opt.flip ? "chosen" : ""),
      ) +
      button("look0", "感度を元に戻す", "wide") +
      "<h3>空と時間</h3>" +
      (online ? sub("ワールド共通時刻　<span id=worldtime156>" + Moon156.time() + "</span>　／　全員が同じ時刻で冒険します。") : grid(
        ["昼", "夕暮れ", "星夜", "自動"]
          .map((s, i) =>
            button("sky:" + i, s, (opt.sky || 0) === i ? "chosen" : ""),
          )
          .join(""),
      )) +
      sub("自動は18分で1日。18:00〜翌4:00は野外の敵がLv.＋2（上限100）。水色のひし形は夜行種。地域限定素材を必ず落とします。") +
      "<h3>画質</h3>" +
      grid(
        button("low", "スマホ ・ 軽量", opt.low ? "chosen" : "") +
          button("high", "PC ・ 高画質", !opt.low ? "chosen" : ""),
      ) +
      row(
        "戦闘演出を控えめに",
        button(
          "softFx",
          opt.softFx ? "オン" : "オフ",
          opt.softFx ? "chosen" : "",
        ),
      ) +
      sub(
        "スキルの光と粒子を減らし、画面の揺れを止めます。死亡演出も短くなります。敵の予告範囲は残ります。",
      ) +
      "<h3>音</h3>" +
      slide("music", "BGM", 0, 100) +
      slide("se", "効果音", 0, 100) +
      row(
        "他の音楽と同時再生",
        button("mix", opt.mix ? "オン" : "オフ", opt.mix ? "chosen" : ""),
      ) +
      sub(
        "Spotifyなどの再生中はオンを推奨。同時再生はOSとブラウザに依存します。",
      ) +
      button("test", "音を確認", "wide") +
      Layout13.section() +
      "<h3>不具合の記録</h3>" +
      (Guard.count()
        ? sub(
            "この端末で起きた不具合が " +
              Guard.count() +
              " 件あります。固まったときは、コピーして送ってもらえると原因を探しやすくなります。",
          ) +
          '<pre class="errlog8">' +
          safeText(Guard.report()) +
          "</pre>" +
          grid(button("copyErrors", "記録をコピー") + button("clearErrors", "記録を消す"))
        : sub("この端末では、不具合は記録されていません。"))
    );
  },
};
function promoteBlock(j) {
  let next = nextLevel();
  if (P.quest < 2) return "まず村長の依頼を完了しよう";
  if (!children[job()?.id ?? -1].includes(j.id))
    return "今の役職からは進めません";
  if (P.lv < next) return "Lv." + next + " から転職できます";
  if (
    j.line === undefined &&
    j.rank &&
    j.tier === 2 &&
    P.clears.slice(0, 9).filter(Boolean).length < 3
  )
    return "レアへの派生には、地下聖堂を3か所踏破する必要があります";
  return "";
}
let selected = -1;
// 店・鍛冶屋・転職・宿などは、町や村の中でしか使えない。
const townPages13 = new Set(["shop", "smith", "tomes", "inn", "tavern", "trade", "guild", "tailor", "job", "confirm", "forge", "auction", "sellbook", "usebook", "retreat11", "waygate"]);
const townDeeds13 = new Set(["sell", "buy", "selltome", "buytome", "dumpbook", "listbook", "openbook", "usebook", "sleep", "rumor", "good", "mat", "f9", "trade12", "pay11", "estimate", "anvil", "dumpall", "sellall", "dumpgear", "mats13"]);
function show(p, preserve = false) {
  if (p !== "bag" && $("gemView1562").open) $("gemView1562").close();
  if (!P) return;
  if (P.hp <= 0) return Temper.rescue();
  if (!pages[p]) return;
  if (!Vendors145.check(p)) return;
  if (townPages13.has(p) && !Temper.town() && !(p === "waygate" && Waygate.here())) {
    view2.away13 = p;
    p = "away13";
  }
  if (hero.chant) Arcana.stop("");
  if (p !== "smith" && page==="smith") Smith.reset();
  if (p !== page) {
    view2.trial = null;
    if(p==="bag") Pack141.clearPreview();
  }
  if(!preserve && p==="forge")Forge.reset();
  if (!preserve) {
    $("announce").hidden = true;
    $("toast").hidden = true;
    if (p !== "usebook") view2.sure = false;
  }
  reset();
  if ($("shade").hidden) depth = 1;
  else if (p !== page) depth++;
  let scroll = preserve ? main.scrollTop : 0;
  const packScroll = preserve && p === page && ["bag", "shop", "smith", "tomes","trade","supplies14","craft14","counter145","forge","potion"].includes(p)
    ? main.querySelector(".pack-grid")?.scrollTop || 0 : 0;
  previous =
    {
      confirm: "job",
      spoils1561: "bag",
      travel: "map",
      help: "guide",
      usebook: "book",
      sellbook: "book",
    }[p] ||
    (["shop", "smith", "tomes", "job", "auction", "inn", "tavern", "trade", "guild", "raid", "tailor"].includes(p) &&
    nearby?.act === "talk"
      ? "talk"
      : "menu");
  previous = Vendors145.back(p,page,previous);
  page = p;
  $("shade").hidden = false;
  $("back").style.visibility = [
    "menu",
    "elder",
    "gate",
    "abyss",
    "chest",
    "exit",
    "talk",
    "scene",
  ].includes(p)
    ? "hidden"
    : "visible";
  $("close").style.visibility = "visible";
  document.querySelector("h2").textContent =
    p === "talk" ? folkById[view2.npc].town.name : headings[p];
  $("shade").classList.toggle("low8", ["talk", "scene", "elder"].includes(p));
  $("panel").dataset.page = p;
  // 画面の中身で不具合が起きても、閉じられない画面を残さない。
  try {
    main.innerHTML = pages[p]();
    Vendors145.clean(main);
    if (p === "menu") Bazaar144.open();
    // v14.2: 鍛冶屋と魔導書店の売り買いはバッグと同じ大きさの枠で開く。
    $("panel").classList.toggle("store142", !!main.querySelector(".store142in"));
    main.scrollTop = scroll;
    if (packScroll) {const rack=main.querySelector(".pack-grid");if(rack)rack.scrollTop=packScroll;}
    if(p==="forge") {
      const tile=main.querySelector(".picked141"), rack=main.querySelector(".pack-grid");
      if(tile && rack && (tile.getBoundingClientRect().top<rack.getBoundingClientRect().top || tile.getBoundingClientRect().bottom>rack.getBoundingClientRect().bottom)){
        rack.scrollTop+=tile.getBoundingClientRect().top-rack.getBoundingClientRect().top-2;
      }
    }
    if (p === "map") {
      drawAtlas();
      Atlas13.apply(preserve);
    }
  } catch (err) {
    console.error(err);
    Guard.note(err, "page " + p);
    main.innerHTML = "<p>この画面を開けませんでした。×で閉じてください。</p>";
    $("close").style.visibility = "visible";
  }
  holdBack();
}

function storeOpt() {
  try {
    localStorage.setItem("av.settings", JSON.stringify(opt));
  } catch {}
}
main.oninput = (e) => {
  let k = e.target.dataset.set,
    n = e.target.dataset.num;
  if (n) view2[n] = Math.max(1, Math.floor(+e.target.value) || 1);
  if (!k) return;
  opt[k] = +e.target.value;
  $("out" + k).textContent = opt[k];
  volume();
  storeOpt();
};
// 画面のボタンの動作。true を返すと、保存と再描画をしない。
const deeds = {
  softFx: () => {
    opt.softFx = !opt.softFx;
    storeOpt();
  },
  sky: (i) => {
    if (online) return;
    opt.sky = +i;
    storeOpt();
  },
  beacon: (i) => {
    Frontier.select(+i);
    return true;
  },
  unpin: () => {
    delete P.pin;
    dirty = true;
  },
  dens: () => {
    opt.dens = !opt.dens;
    storeOpt();
  },
  tab: (k, v) => {
    if(k==="smith")Smith.reset();
    view2[k] = ["slot", "el"].includes(k) ? +v : v;
    view2.trial = null;
    show(page);
    return true;
  },
  leave: () => (leave(), true),
  branch: (i) => {
    view2.job = +i;
    view2.tree = "base";
    show("tree");
    return true;
  },
  preview: (i) => ((selected = +i), show("confirm"), true),
  zone: (i) => ((selected = +i), show("travel"), true),
  // v13: 転移は町の転移陣だけ。地図からは道案内（ピン）だけを置く。
  warp: () => {
    let z = zones[selected];
    P.pin = { x: z.x + home.x, y: z.y + home.y };
    save();
    hide();
    if (P.d < 0) aimQuest();
    toast(z.name + "にピンを立てました");
    return true;
  },
  portal: () => {
    let z = zones[selected];
    P.pin = { x: z.x + dungeon.x, y: z.y + dungeon.y };
    save();
    hide();
    if (P.d < 0) aimQuest();
    toast(dungeons[z.id] + "の入口にピンを立てました");
    return true;
  },
  abyssgo: () => {
    toast("超高難度の迷宮の場所は、自分で探してください");
    return true;
  },
  inside: () => (moveTo(Z.id, crypt.entry.x, crypt.entry.y, true), true),
  dive: (i) => (moveTo(+i, crypt.entry.x, crypt.entry.y, true), true),
  outside: () => {
    if(Z.secret){moveTo(4);return true}
    if (Z.abyss) moveTo(Z.gate, abyssGate.x, abyssGate.y + 70);
    else moveTo(Z.id, dungeon.x, dungeon.y + 54);
    return true;
  },
  accept: () => {
    P.quest = 1;
    hide();
    toast("「◎ 目標」で敵の方向を向こう");
  },
  report: () => {
    if (P.quest !== 1 || P.kills < 3) return;
    P.quest = 2;
    Atelier14.give("s0_0");
    P.gold += 120;
    let up = gain(100);
    hide();
    toast("依頼達成！ 旅人の剣の製法書　＋120 G　＋" + personalXp141(100) + " EXP" + up);
    sound("level");
  },
  rest: () => {
    P.hp = A.hp;
    P.mp = A.mp;
    P.food = 100;
    hero.st = A.st;
    hide();
    sound("heal");
  },
  loot: () => {
    if (!P.chests[Z.id]) return;
    delete P.chests[Z.id];
    sound("coin");
    hide();
    let rate=Z.abyss?.22:.16;
    if(Math.random()<rate){
      let g=randomGear(setFrom(Z.abyss?"abyss":"boss",Z.id),Z.abyss&&Math.random()<.3?4:3);
      toast("宝箱　"+obtain(g,true), Artwork.gear(g));
    }else{
      const k=FieldCore.tier(Z.lv),n=Z.abyss?4:2;
      P.stones[k]+=n;toast("宝箱　"+FieldCore.tiers[k].name+" ×"+n,Forge.icon(k))
    }
    // v15.1: 転職の書の代わりに、深淵の宝箱からは上級以上の魔導書が出る。
    if(Z.abyss)toast("宝箱　"+giveTome(pickTome(Math.random()<.25?3:2)));
  },
  promote: () => {
    let j = jobs[selected];
    if (!j || promoteBlock(j)) return;
    let g = enterJob(selected);
    hide();
    sound("level");
    burst(P, ranks[j.rank].color, 90, 4);
    announce(
      (j.hero ? "英雄職　" : "転職　") + j.name,
      g.name + " を受け取った",
      ranks[j.rank].color,
    );
  },
  ap: (i, n) => {
    let v = Math.min(P.ap, n === "all" ? P.ap : +n);
    P.stats[+i] += v;
    P.ap -= v;
    refresh();
  },
  pick: (i) => {
    view2.skill = +i;
    show("skill", true);
    return true;
  },
  learn: (i) => {
    let s = skills[+i];
    if (canLearn(s)) return;
    P.sp -= s.cost;
    P.learned[s.id] = (P.learned[s.id] || 0) + 1;
    sound("coin");
    if (s.type === "ult") P.ult ??= s.id;
    else if (s.type === "skill" && !P.slots.includes(s.id)) {
      let free = P.slots.indexOf(null);
      if (free >= 0) P.slots[free] = s.id;
    }
    refresh();
  },
  slot: (i, id) => {
    id = +id;
    if (!P.learned[id]) return;
    let old = P.slots.indexOf(id);
    if (old >= 0) P.slots[old] = P.slots[+i];
    P.slots[+i] = id;
  },
  ultset: (id) => {
    if (P.learned[+id]) P.ult = +id;
  },
  openbook: (k) => {
    view2.book = k;
    view2.sure = false;
    show("usebook");
    return true;
  },
  // v14.7: 転職の書は競売所に好きな値段で出品する（入札式のオークションはなくした）。
  listbook: (k) => {
    if (!online) return toast("競売所はマルチプレイ専用です"), true;
    Exchange14.openMarket("sell", "b" + k);
    return true;
  },
  dumpbook: (k) => {
    if (view2.dump !== k) {
      view2.dump = k;
      toast("もう一度押すと売却します。書は戻りません");
      return true;
    }
    view2.dump = null;
    sellBook(k);
    return true;
  },
  sure: () => {
    view2.sure = true;
    show("usebook", true);
    return true;
  },
  "usebook!": () => (useBook(view2.book), true),
  hours: (h) => {
    view2.hours = +h;
  },
  "sellbook!": () => (listBook(view2.book, view2.min, view2.hours), true),
  bid: (id) => {
    let input = main.querySelector('[data-bid="' + id + '"]');
    bidOn(id, +input.value);
    return true;
  },
  use1: (id) => {
    if (goods[id].type==="foe"||id==="xp145") hide();
    useGood(id);
  },
  tool: (id) => Belt.set(id),
  dumpgear: (rank) => {
    let ok = Vendors145.slots(), // v14.6: その店が扱う部位だけ
      out = P.items.filter((g) => ok.includes(g.slot) && g.rank <= +rank && !g.gift && g.sig === undefined && !g.plus && !Temper.broken(g)),
      sum = out.reduce((n, g) => n + sellPrice(g), 0);
    P.items = P.items.filter((g) => !out.includes(g));
    P.gold += sum;
    bump151("sold", out.length);
    toast(out.length + "個を " + sum + " G で売却");
    if (sum) sound("coin");
  },
  mat: (i) => {
    P.gold += P.mats[+i] * Atelier14.offer("mats",+i);
    P.mats[+i] = 0;
    sound("coin");
  },
  good: (id, n) => {
    let cost = goodPrice(id) * +n;
    if (P.gold < cost) return;
    P.gold -= cost;
    giveGood(id, +n);
    sound("coin");
    toast(goods[id].name + "を買いました。鞄の「道具」でボタンにセットできます");
  },
  low: () => {
    opt.low = true;
    resize();
    storeOpt();
  },
  high: () => {
    opt.low = false;
    resize();
    storeOpt();
  },
  flip: () => {
    opt.flip = !opt.flip;
    storeOpt();
  },
  look0: () => {
    Object.assign(opt, { lookX: 100, lookY: 100, wheel: 100, flip: false });
    storeOpt();
  },
  mix: () => {
    opt.mix = !opt.mix;
    mix();
    storeOpt();
  },
  test: () => {
    soundOn();
    sound("level");
  },
  copyErrors: () => {
    let text = "ASTRAVEIL v15.1 不具合の記録\n" + navigator.userAgent + "\n\n" + Guard.report();
    const done = () => toast("記録をコピーしました");
    const fallback = () => {
      let t = document.createElement("textarea");
      t.value = text;
      t.style.cssText = "position:fixed;left:0;top:0;opacity:0";
      document.body.append(t);
      t.select();
      try {
        document.execCommand("copy");
        done();
      } catch {
        toast("コピーできませんでした");
      }
      t.remove();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    return true;
  },
  clearErrors: () => {
    Guard.clear();
  },
};
main.onclick = (e) => {
  let b = e.target.closest("button");
  if (!b || b.disabled || !b.dataset.do) return;
  let [k, ...args] = b.dataset.do.split(":");
  if (!["dumpbook", "selltome", "sell"].includes(k)) view2.dump = null;
  if (!Vendors145.check(page)) return;
  if (!Vendors145.valid(k,...args)) return toast("該当するお店で店員に話しかけてください");
  if (townDeeds13.has(k) && !Temper.town()) {
    toast("町や村の中でしか使えません");
    return;
  }
  if (k !== "reroot") view2.again = false;
  // 同じ名前の処理がある行き先より、処理を優先する。
  if (deeds[k]) {
    if (deeds[k](...args)) return;
  } else if (pages[k]) {
    show(k);
    return;
  }
  save();
  if (page) show(page, true);
};
// スマホでは、メモリが足りなくなると描画が止まることがある。
// しばらく待っても戻らなければ、保存して読み込み直すボタンを出す。
let lostTimer = 0;
view.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  loading = true;
  Guard.note("WebGL context lost", "gpu");
  $("loader").textContent = "描画を立て直しています…";
  $("loader").hidden = false;
  if (P) saveNow();
  clearTimeout(lostTimer);
  lostTimer = setTimeout(() => {
    if (!loading) return;
    $("loader").innerHTML =
      '<div style="text-align:center">描画が止まりました。<br>進行は保存しています。<br><br><button id="reloadGame" class="gold">読み込み直す</button></div>';
    $("reloadGame").onclick = async () => {
      $("reloadGame").disabled = true;
      try {
        if (P) await Promise.race([saveNow(), new Promise((r) => setTimeout(r, 2500))]);
      } catch {}
      location.reload();
    };
  }, 4000);
});
view.addEventListener("webglcontextrestored", () => {
  clearTimeout(lostTimer);
  loading = false;
  $("loader").hidden = true;
  resize();
});
let last = 0,
  lastHud = 0,
  lastMini = 0,
  lastBehind = 0,
  troubles = 0;
Landscape.refresh();
// 1か所の不具合で画面全体が止まらないようにする。
// 処理と描画を分けて守り、続くときは戦闘の状態を片づけて立て直す。
function trouble(err, where) {
  console.error(err);
  Guard.note(err, where);
  if (++troubles > 3 && P) {
    troubles = 0;
    hazards = [];
    shots = [];
    queue = [];
    effectsList = [];
    try {
      Arcana.clear();
    } catch {}
    hero.chant = null;
    toast("表示を立て直しました");
  }
}
function guarded(where, fn) {
  try {
    fn();
  } catch (err) {
    trouble(err, where);
  }
}
function frame(ms) {
  requestAnimationFrame(frame);
  try {
    Landscape.refresh();
    if (renderer && sized !== Screen144.key() && !Landscape.portrait()) resize();
  } catch (err) {
    trouble(err, "resize");
  }
  if (
    loading ||
    ms - last < (!P && $("collection").hidden && !Maker153.active() ? 88 : opt.low ? 30 : 12)
  )
    return;
  let dt = Math.min(0.06, (ms - last) / 1000);
  last = ms;
  try {
    step(ms, dt);
    troubles = Math.max(0, troubles - 0.02);
  } catch (err) {
    trouble(err, "frame");
  }
}
// 一覧の画面を開いているあいだは、後ろの世界をときどきだけ描く（スマホの負担を減らす）。
const openWorld = ["talk", "scene", "elder"];
function step(ms, dt) {
  if (Landscape.portrait()) {
    if (P && online) {
      update(dt);
      flushDamage();
    }
    return;
  }
  if (Maker153.active()) {
    if(P&&online){update(dt);flushDamage();}
    if(P&&(page!=="tailor"||Requiem146.active||!Vendors145.valid("tailor"))) Maker153.cancel();
    else {Maker153.draw(ms);return;}
  }
  if (!P && Collection.draw(ms / 1000)) return;
  let borrowed = false;
  if (P && page && !Requiem146.active) guarded("mirror", () => (borrowed = Mirror.draw(ms)));
  chartWorld(P ? 3 : 7);
  if (!P) return; // タイトルは城の静止画。図鑑は上の Collection.draw で描画。
  guarded("update", () => {
    update(dt);
    flushDamage();
  });
  if (Requiem146.active || !page || online || borrowed || openWorld.includes(page) || ms - lastBehind > 200) {
    lastBehind = ms;
    guarded("draw", () => drawGame(ms / 1000, dt));
  }
  if (ms - lastHud > 90) {
    updateHUD();
    lastHud = ms;
  }
  if (ms - lastMini > 140) {
    drawMini();
    lastMini = ms;
  }
}
requestAnimationFrame(frame);
