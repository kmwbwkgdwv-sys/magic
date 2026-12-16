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
  $("toast").textContent = s;
  if (art) $("toast").insertAdjacentHTML("afterbegin", art);
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2700);
}
function announce(title, text, color) {
  let a = $("announce");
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
  pads[k] = pad($("actions"), k, icon(k) + "<span>" + s + "</span><em></em>");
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
for (let b of document.querySelectorAll("#nav button"))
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
  let typing = document.activeElement?.tagName === "INPUT";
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
      : left
        ? "護衛を倒す　残り " + left
        : !infoHP(boss)
          ? "踏破済み ・ 南の出口へ"
          : boss.awake
            ? boss.name + " を討伐"
            : "奥で眠るボスに近づく";
  }
  let next = nextLevel();
  return [
    "村長ガルドと話す",
    P.kills < 3 ? "東のゴブリン　" + P.kills + " / 3" : "村長に報告する",
    !next
      ? "九つの聖堂を踏破　" +
        P.clears.slice(0, 9).filter(Boolean).length +
        " / 9"
      : P.lv >= next
        ? "転職の神殿へ"
        : "次の転職　Lv." + next,
  ][P.quest];
}
function dataText(el, str) {
  if (el.textContent !== str) el.textContent = str;
}
function fill(el, v) {
  let s = clamp(v * 100, 0, 100).toFixed(1) + "%";
  if (el.style.width !== s) el.style.width = s;
}
function updateHUD() {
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
    let hp = Math.max(0, infoHP(b) - b.pending) / b.max;
    let exposed = b.staggerUntil > clock;
    $("boss").classList.toggle("exposed", exposed);
    $("boss").classList.toggle("rage", !!b.rage);
    dataText(
      $("window4"),
      exposed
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
  dataText(
    $("place"),
    Z.name +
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
          (k) => buffNames[k] + " " + Math.ceil((P.buffs[k] - t) / 1000) + "秒",
        ),
    ]
      .filter(Boolean)
      .join("・"),
  );
  Stride.hud();
  $("use").hidden = !nearby;
  if (nearby) dataText($("use"), nearby.name + "　›");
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
  const count = (type) =>
    Object.values(goods).reduce(
      (n, g) => n + (g.type === type ? P.goods[g.id] || 0 : 0),
      0,
    );
  for (let [k, type, name] of [
    ["hp", "heal", "HP薬"],
    ["mp", "mana", "魔力薬"],
    ["food", "food", "食事"],
  ]) {
    let n = count(type),
      a = pads[k];
    Artwork.quick(a, quickList(k).chosen);
    dataText(a.children[2], name);
    dataText(a.lastChild, n > 99 ? "99+" : "" + n);
    a.classList.toggle("none", !n);
    a.classList.toggle(
      "call",
      n > 0 &&
        { hp: P.hp / A.hp < 0.35, mp: P.mp / A.mp < 0.2, food: P.food < 25 }[k],
    );
  }
  if (hero.sip > 0) dataText(pads.hp.children[2], hero.sip.toFixed(1) + "秒");
  pads.hp.classList.toggle("dry", hero.sip > 0);
  let g = goods[P.tool];
  Artwork.quick(pads.tool, g);
  pads.tool.children[1].style.color = g.color;
  dataText(pads.tool.children[2], g.name.slice(0, 4));
  dataText(pads.tool.lastChild, "" + (P.goods[P.tool] || 0));
  pads.tool.classList.toggle("none", !P.goods[P.tool]);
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
const headings = {
  menu: "冒険メニュー",
  bag: "装備と所持品",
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
  smith: "武器屋",
  elder: "村長 ガルド",
  gate: "地下聖堂",
  abyss: "超高難度の迷宮",
  exit: "帰還の門",
  chest: "踏破の宝箱",
  settings: "設定",
  quest: "冒険の手引き",
  dead: "力尽きた…",
  confirm: "運命の選択",
  travel: "地域の情報",
  help: "操作方法",
};
const view2 = {
  bag: "gear",
  slot: -1,
  shop: "heal",
  smith: "weapon",
  tree: "base",
  job: -1,
  skill: null,
  book: null,
  min: 1000,
  hours: 1,
  el: 0,
};
function hide() {
  if (!P || P.hp <= 0) return;
  $("shade").hidden = true;
  page = "";
  document.activeElement?.blur?.();
  reset();
  updateHUD();
}
$("back").onclick = () => show(previous);
$("close").onclick = hide;
$("shade").onclick = (e) => {
  if (e.target === $("shade")) hide();
};
const gearName = (g) =>
  Artwork.gear(g) +
  '<span style="color:' +
  colors[g.rank] +
  '">' +
  g.name +
  "</span>";
function gearCard(g, compare) {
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
    gearName(g) +
    diff +
    sub(
      grades[g.rank] +
        " ・ " +
        (g.slot ? slotNames[g.slot] : weaponNames[g.wt]) +
        " ・ Lv." +
        (g.grow ? P.lv + "（成長）" : g.lv) +
        (fit ? "" : " ・ <span class=down>適性外で7割</span>") +
        "<br>" +
        gearText(g) +
        (g.a ? "<br>" + g.a.map(perkText).join("　") : "") +
        (g.set !== undefined
          ? "<br>" +
            setList[g.set].name +
            "セット（6つで " +
            perkText(setList[g.set].bonus) +
            "）"
          : ""),
    )
  );
}
const fitScore = (g) =>
  gearScore(g) * (g.slot || !job() || g.wt === job().type ? 1 : 0.7);
const describe = (s, rank = P.learned[s.id] || 1) => {
  if (s.type === "passive") {
    let [, label, v] = passives[s.key];
    return (
      label +
      " " +
      (v > 0 ? "+" : "−") +
      (Math.abs(v) * rank * 100).toFixed(1).replace(".0", "") +
      "%（常に有効）"
    );
  }
  let k = 1 + 0.15 * (rank - 1);
  if (s.kind === 5)
    return (
      "最大HPの" +
      Math.round(s.heal * k * 100) +
      "%＋魔力の半分を回復し、状態異常を治す"
    );
  let effect = [
    "3連撃",
    "与ダメージの30%回復",
    "2.6秒動きを封じる",
    "周囲すべてを攻撃",
    "6秒間加速",
    "",
    "8秒間の障壁",
    "強い一撃",
    "5秒間の継続ダメージ",
    "7秒間 被ダメージ+25%",
    "突進して貫く",
    "狙った場所に範囲攻撃",
  ][s.kind];
  return (
    (s.magic ? "魔力" : "攻撃力") +
    " × " +
    (s.power * k * (s.kind === 0 ? 1.35 : 1)).toFixed(1) +
    "　" +
    (s.type === "ult" ? "広い範囲を4段攻撃、発動中は無敵" : effect)
  );
};
const skillNote = (s) =>
  s.type === "passive"
    ? ""
    : "消費魔力 " +
      skillMp(s) +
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
function skillDock() {
  let s = skills[view2.skill];
  if (!s) return "";
  let rank = P.learned[s.id] || 0,
    why = canLearn(s);
  return (
    '<div class="dock"><b>' +
    s.name +
    "</b> " +
    (s.type === "passive" ? chip("心得", "#b9c7dc") : elChip(s.el)) +
    (s.type === "ult" ? " " + chip("アクティブ", "#ffd36e") : "") +
    "<br>" +
    describe(s) +
    (s.type === "passive" ? "" : "<br><small>" + skillNote(s) + "</small>") +
    seg(
      button(
        "learn:" + s.id,
        why && rank < 3
          ? why
          : rank >= 3
            ? "★★★ 最大"
            : (rank ? "強化 ★" + (rank + 1) : "習得") + "　" + s.cost + " SP",
        "gold",
        !!why,
      ) +
        (!rank || s.type === "passive"
          ? ""
          : s.type === "ult"
            ? button(
                "ultset:" + s.id,
                P.ult === s.id ? "装備中" : "奥義枠にセット",
                P.ult === s.id ? "chosen" : "",
              )
            : [0, 1, 2, 3]
                .map((i) =>
                  button(
                    "slot:" + i + ":" + s.id,
                    "枠" + (i + 1),
                    P.slots[i] === s.id ? "chosen" : "",
                  ),
                )
                .join("")),
    ) +
    "</div>"
  );
}
const lineOwner = (l) => {
  let o = ownerOf(l.id);
  if (myLine() === l) return "あなたの役職";
  if (!o) return l.rank >= 2 ? "まだ世界のどこかに眠っている" : "";
  return (
    (o.uid === uid ? "あなた" : safeText(o.name)) +
    { held: " が書を所持", listed: " が競売に出品中", used: " がこの役職" }[o.s]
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
  menu: () =>
    "<b>Lv." +
    P.lv +
    "　" +
    jobName() +
    "</b> " +
    (job() ? rankChip(jobRank()) : "") +
    "　" +
    (P.lv === 100 ? "MAX" : P.xp + " / " + xpNeed() + " EXP") +
    "　<b>" +
    P.gold +
    " G</b>" +
    grid(
      [
        ["status", "ステータス" + (P.ap ? "　+" + P.ap : "")],
        ["skill", "スキルツリー　" + P.sp + " SP"],
        ["bag", "装備と所持品"],
        [
          "book",
          "転職の書" + (P.books.length ? "　" + P.books.length + "冊" : ""),
        ],
        ["map", "全体マップ"],
        ["tree", "役職図鑑"],
        ["auction", "競売所"],
        ["quest", "冒険の手引き"],
        ["settings", "設定・感度"],
        ["help", "操作方法"],
      ]
        .map(([k, s]) => button(k, s))
        .join(""),
    ) +
    button("town", "草原の村に帰る", "wide") +
    button("leave", "保存してタイトルに戻る", "wide") +
    sub(
      online
        ? "ワールド " +
            room +
            " ・ " +
            (activePeers().length + 1) +
            "/8人　オンライン中は世界の時間が進みます。"
        : "ソロ ・ この端末に自動保存。メニュー中は時間が止まります。",
    ),
  elder: () =>
    P.quest === 0
      ? "<p>「おお、新しい冒険者か。わしはガルド。この村の東でゴブリンの部族が旅人を襲っておる。3体倒して、ここに戻ってきてくれんか？」</p><b>初めての討伐　報酬 120 G ＋ 100 EXP</b>" +
        sub(
          "画面をドラッグして見回し、「◎ 目標」で敵を向いて進み、近づいたら攻撃を長押し。赤い範囲が満ちる直前に回避しよう。黄色い範囲は跳躍でもよけられる。",
        ) +
        button("accept", "依頼を受ける", "wide gold")
      : P.quest === 1
        ? "<p>「ゴブリンの討伐はどうじゃ？　東の道を見てみるとよいぞ」</p>" +
          button(
            "report",
            "討伐を報告する　" + P.kills + " / 3",
            "wide gold",
            P.kills < 3,
          )
        : "<p>「あの時は助かったのう。Lv.10になったら南東の青い屋根の神殿へ行きなされ。書物に記された隠し役職の噂も聞く。深淵の迷宮の奥に眠るというが……」</p>" +
          button("rest", "村で休む ・ 全回復と食事", "wide gold"),
  quest: () =>
    "<b>◆ " +
    quest() +
    "</b><h3>転職と役職のレア度</h3><p>Lv.10、30、60、100に村の神殿で転職できます。派生で届くのは" +
    rankChip(1) +
    "まで。3次職の5番目がレアで、聖堂を3か所踏破すると選べます。" +
    rankChip(2) +
    "と" +
    rankChip(3) +
    "は<b>転職の書</b>でしか就けません。レア度が1つ上がるごとに、Lvが5上がるたびにもらえるポイントが1つ増えます。</p><h3>転職の書</h3><p>ごくまれに魔物が落とすほか、砂海・天空・月影にある超高難度の迷宮を踏破すると必ず手に入ります。ユニークとレジェンダリーは、1つのワールドに1冊ずつ。使う、競売に出す、店に売る、のどれかを選べます。</p><h3>戦い方</h3><p>名前の横の文字が弱点の属性です。弱点を突くと1.5倍。部族と群れは仲間を呼ぶので、凍結や煙幕で数を減らしましょう。ボスは近づくまで眠っています。</p><h3>空腹</h3><p>満腹が25を切ると回復が遅くなり、0になるとHPが減っていきます。食事ボタンですぐ食べられます。</p>" +
    button("help", "操作方法", "wide") +
    button("town", "村長のもとへ", "wide gold"),
  help: () =>
    "<p>画面をドラッグして視点を回転。スマホは左下のパッドで移動し、右下の攻撃を長押しすると近くの敵を攻撃します。速さは設定の「視点の感度」で変えられます。</p><p>赤い範囲は回避で、黄色い範囲は回避か跳躍でよけられます。回避はスタミナ30。ぎりぎりでよけると魔力が少し戻ります。</p>" +
    [
      ["移動 / 視点", "WASD・矢印 / ドラッグ・K・L"],
      ["攻撃・跳躍・回避", "J ・ Space ・ Shift"],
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
                  "魔法攻撃 " + Math.round(A.mag) + " ・ 最大魔力 " + A.mp,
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
      (currentSet()
        ? "<h3>セット効果</h3>" +
          currentSet().name +
          "　" +
          perkText(currentSet().bonus)
        : "")
    );
  },
  skill: () => {
    let h =
      "<b>" +
      P.sp +
      " SP</b>　1レベルごとに1、5レベルごとにさらに1" +
      seg(
        P.slots
          .map((id, i) =>
            button(
              "pick:" + id,
              i + 1 + "　" + (id === null ? "空き" : skills[id].name),
              "",
              id === null,
            ),
          )
          .join("") +
          button(
            "pick:" + P.ult,
            P.ult === null ? "奥義　空き" : skills[P.ult].name,
            "chosen",
            P.ult === null,
          ),
      );
    for (let id of [...P.jobs].reverse())
      h +=
        "<h3>◆ " +
        jobs[id].name +
        " " +
        rankChip(jobs[id].rank) +
        "</h3>" +
        treeView(jobs[id].skills);
    h += "<h3>◆ 冒険者の基本</h3>" + treeView(commonIds);
    let next = nextLevel();
    if (next)
      h += sub(
        "次のツリーは Lv." +
          next +
          " の転職で開放されます。実線はすべて、点線はどれか1つの習得が条件です。",
      );
    let dock = skillDock();
    return dock
      ? '<div class="split"><div>' + h + "</div>" + dock + "</div>"
      : h + sub("技を押すと、説明と習得ボタンが出ます。");
  },
  job: () => {
    let j = job(),
      next = nextLevel(),
      special = j?.line !== undefined,
      list = children[j ? j.id : -1];
    return (
      "<p>現在　<b>" +
      jobName() +
      "</b> " +
      (j ? rankChip(j.rank) : "") +
      (j?.hero ? " 英雄職" : "") +
      "</p>" +
      (P.books.length
        ? button(
            "book",
            "転職の書を使う　" + P.books.length + "冊",
            "wide gold",
          )
        : "") +
      (!next
        ? "<p>この系譜の頂点に到達しました。</p>"
        : "<b>" +
          (P.quest < 2
            ? "まず村長の依頼を完了しよう"
            : P.lv < next
              ? "Lv." + next + " から転職可能"
              : "転職先を選ぼう") +
          "</b>" +
          list
            .map((i) =>
              row(
                jobs[i].name +
                  " " +
                  rankChip(jobs[i].rank) +
                  " " +
                  elChip(jobs[i].el) +
                  sub(
                    stats[jobs[i].focus] +
                      " +" +
                      Math.round(jobs[i].bonus) +
                      " ・ " +
                      weaponNames[jobs[i].type] +
                      (jobs[i].hero ? " ・ 英雄職" : "") +
                      (jobs[i].tier === 2 && jobs[i].rank && !special
                        ? " ・ 聖堂3か所の踏破が必要"
                        : ""),
                  ),
                button("preview:" + i, "詳細"),
              ),
            )
            .join(""))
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
          "1つのワールドに1人だけ。Lvが5上がるごとに +2 ポイント。",
          "1つのワールドに1人だけ。使うとLv.1からやり直す代わりに、レベルごとの成長が3倍以上。Lvが5上がるごとに +3 ポイント。",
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
      ? "<p>使うと書は消えます。使う、競売に出す、店に売る、のどれかを選べます。</p>" +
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
                  l.steps.map((i) => jobs[i].name).join(" → ") +
                    "<br>" +
                    weaponNames[l.type] +
                    " ・ " +
                    elements[jobs[l.steps[0]].el] +
                    "属性<br>固有特性　" +
                    l.trait,
                ),
              button("openbook:" + b.k, "使う", "gold") +
                button("listbook:" + b.k, "競売", "", !online) +
                button("dumpbook:" + b.k, "売る " + bookPrice[l.rank] + " G"),
            );
          })
          .join("") +
        (online
          ? ""
          : sub(
              "競売はワールドの冒険者どうしの仕組みなので、マルチプレイで使えます。",
            ))
      : "<p>転職の書はまだ持っていません。</p><p>魔物がごくまれに落とすほか、超高難度の迷宮を踏破すると必ず手に入ります。</p>" +
        abysses
          .map((a) =>
            row(
              "<b>" +
                a.name +
                "</b>" +
                sub(zones[a.gate].name + "の南西 ・ 推奨 Lv." + a.lv),
              button("abyssgo:" + a.id, "入口へ"),
            ),
          )
          .join(""),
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
      (l.rank === 3
        ? '<div class="warn"><b>レベルが Lv.' +
          P.lv +
          " から Lv.1 に戻ります</b><br>振ったステータスポイント、残りのポイント、スキル、SPもすべて初期化されます。レベルの足りない装備は鞄に入ります。元には戻せません。<br><br>代わりに、レベルが上がるごとの成長が3倍以上になり、Lvが5上がるたびに +3 ポイント、持ち主と一緒に育つ武器を授かります。</div>"
        : '<div class="warn">今の役職「' +
          jobName() +
          "」から切り替わり、元には戻せません。レベルと振ったポイントはそのまま。スキルは初期化され、SP " +
          spTotal(P.lv) +
          " がすべて戻ります。</div>") +
      (old?.rank >= 2
        ? "<p>今の役職の書は世界に還り、また誰かが見つけられるようになります。</p>"
        : "") +
      "<p>書は1度使うと無くなります。</p>" +
      (l.rank === 3 && !view2.sure
        ? button("sure", "警告を読みました。次へ", "wide")
        : button(
            "usebook!",
            l.rank === 3 ? "Lv.1 からやり直して転職する" : "書を使って転職する",
            "wide gold",
          )) +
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
    '<div class="split wide-map"><div class="atlas"><canvas id="atlas" width="1200" height="1200"></canvas>' +
    zones
      .map((z) =>
        button(
          "zone:" + z.id,
          z.name +
            (P.clears[z.id] ? "<sup class=clear7>✓</sup>" : "") +
            "<br>Lv." +
            z.lv +
            "〜",
          z.id === (Z.id < 9 ? Z.id : Z.gate) ? "here" : "",
        ).replace(
          "<button",
          '<button style="left:' +
            [23, 49, 73, 26, 46, 75.38, 24, 44, 76][z.id] +
            "%;top:" +
            [35, 26, 35, 47, 56, 49, 62, 71, 62][z.id] +
            '%"',
        ),
      )
      .join("") +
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
    "</div><div>" +
    waypointPanel() +
    sub(
      '白い丸が自分、<span style="color:#7de7ff">水色</span>が地下聖堂、<span style="color:#d778ff">紫</span>が超高難度の迷宮、<span style="color:#5dffd8">緑</span>が仲間。地域名を押すと移動できます。',
    ) +
    button("town", "草原の村へ", "wide") +
    "</div></div>",
  travel: () => {
    let z = zones[selected],
      a = abysses.filter((a) => a.gate === z.id);
    return (
      "<h3>" +
      z.name +
      "　Lv." +
      z.lv +
      "〜</h3><p>" +
      (z.ail ? z.ail + "　" + ailHelp[z.ail] : "状態異常のない気候") +
      "</p>" +
      z.enemies
        .map((n, i) =>
          row(
            n +
              sub(
                ["部族で暮らす", "群れで動く", "単体で現れる", "単体の巨獣"][i],
              ),
            "弱点 " + elChip(z.weak[i]),
          ),
        )
        .join("") +
      row(
        "<b>" + z.boss + "</b>" + sub(dungeons[z.id] + "のボス"),
        "弱点 " + elChip(z.weak[4]),
      ) +
      grid(
        button("warp", "地域の中央へ", "gold") +
          button("portal", "聖堂の入口へ") +
          a
            .map((a) => button("abyssgo:" + a.id, "超高難度「" + a.name + "」"))
            .join(""),
      )
    );
  },
  gate: () =>
    "<h3>" +
    dungeons[Z.id] +
    "</h3><p>護衛をすべて倒すと、大広間の封印が解けます。奥で眠る " +
    Z.boss +
    "（Lv." +
    Math.min(100, Z.lv + 5) +
    "）は、近づくまで戦いが始まりません。</p>" +
    row("弱点", elChip(Z.weak[4])) +
    "<p>ボスの限定セット装備 30%　／　踏破の宝箱 100%</p>" +
    button("inside", "聖堂に入る", "wide gold"),
  abyss: () => {
    let a = abysses.find((a) => a.gate === Z.id);
    return (
      '<h3 style="color:#e3a3ff">' +
      a.name +
      "</h3><p>並の冒険者では太刀打ちできない、超高難度の迷宮。精鋭の護衛3陣と " +
      a.boss +
      "（Lv." +
      Math.min(100, a.lv + 10) +
      "）が待ちます。深淵の中では回復薬の効果が半分になります。</p>" +
      row("推奨", "Lv." + a.lv + " 以上と回復薬") +
      row("ボスの弱点", elChip(a.weak[4])) +
      "<p><b>踏破の宝箱から、必ず転職の書が手に入ります。</b><br>レア 75%　ユニーク 20%　レジェンダリー 5%</p>" +
      (P.lv < a.lv - 10
        ? '<div class="warn">今のレベルでは、かすり傷でも致命傷になります。</div>'
        : "") +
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
      Z.abyss ? "転職の書を手に入れる" : "装備を受け取る",
      "wide gold",
    ),
  dead: () =>
    "<p>村に戻ってもう一度挑戦しよう。経験値、金貨、装備は失われません。</p>" +
    button("revive", "村で復活", "wide gold"),
  shop: () => {
    let list = Object.values(goods).filter((g) => g.type === view2.shop);
    return (
      '<b class="wallet7">' +
      Artwork.coin +
      "所持金　" +
      P.gold +
      " G</b>" +
      tabs("shop", view2.shop, [
        ["heal", "回復"],
        ["mana", "魔力"],
        ["food", "食べ物"],
        ["buff", "強化"],
        ["foe", "妨害"],
        ["sell", "素材を売る"],
      ]) +
      (view2.shop === "sell"
        ? P.mats
            .map((n, i) =>
              n
                ? row(
                    Artwork.mat(i) + zones[i].mat + " × " + n,
                    button(
                      "mat:" + i,
                      "全売却 " + (6 + zones[i].lv) * n + " G",
                    ),
                  )
                : "",
            )
            .join("") || "<p>素材はありません。装備は武器屋で売れます。</p>"
        : list
            .map((g) =>
              row(
                '<b style="color:' +
                  g.color +
                  '">' +
                  Artwork.item(g) +
                  g.name +
                  "</b>　所持 " +
                  (P.goods[g.id] || 0) +
                  sub(g.text),
                button(
                  "good:" + g.id + ":1",
                  goodPrice(g.id) + " G",
                  "",
                  P.gold < goodPrice(g.id),
                ) +
                  button(
                    "good:" + g.id + ":5",
                    "×5",
                    "",
                    P.gold < goodPrice(g.id) * 5,
                  ),
              ),
            )
            .join(""))
    );
  },
  smith: () =>
    '<b class="wallet7">' +
    Artwork.coin +
    "所持金　" +
    P.gold +
    " G</b>　鞄 " +
    P.items.length +
    " / 60" +
    tabs("smith", view2.smith, [
      ["weapon", "武器"],
      ["armor", "防具・装飾"],
      ["sell", "売却"],
    ]) +
    (view2.smith === "sell"
      ? seg(
          button("dumpgear:0", "普通をまとめて売る") +
            button("dumpgear:1", "上質以下をまとめて売る"),
        ) +
        (P.items
          .map((g, i) =>
            row(gearCard(g, true), button("sell:" + i, sellPrice(g) + " G")),
          )
          .join("") || "<p>売れる装備はありません。</p>")
      : (view2.smith === "weapon"
          ? "<p>属性つきの武器は、通常攻撃で弱点を突けます。</p>" +
            seg(
              elements
                .map((e, i) =>
                  button(
                    "tab:el:" + i,
                    i ? e : "無属性",
                    view2.el === i ? "chosen" : "",
                  ),
                )
                .join(""),
            )
          : "") +
        stock()
          .map((g, i) =>
            row(
              gearCard(g, true),
              button(
                "buy:" + i,
                price(g) + " G",
                "",
                P.gold < price(g) || P.items.length >= 60,
              ),
            ),
          )
          .join("")),
  bag: () => {
    let h =
      '<b class="wallet7">' +
      Artwork.coin +
      P.gold +
      " G</b>" +
      tabs("bag", view2.bag, [
        ["gear", "装備"],
        ["goods", "道具"],
        ["mats", "素材"],
      ]);
    if (view2.bag === "goods") {
      const all = Object.values(goods).filter((q) => P.goods[q.id] > 0);
      if (!all.length) return h + "<p>道具はありません。</p>";
      const g = all.find((q) => q.id === view2.inspect) || all[0];
      let details = row(
        '<b style="color:' +
          g.color +
          '">' +
          g.name +
          "</b> × " +
          P.goods[g.id] +
          sub(g.text),
        button("use1:" + g.id, "使う", "gold") +
          (["buff", "foe"].includes(g.type)
            ? button(
                "tool:" + g.id,
                P.tool === g.id ? "登録中" : "ボタンに登録",
                P.tool === g.id ? "chosen" : "",
              )
            : ""),
      );
      let tiles = all
        .map((q) =>
          button(
            "tab:inspect:" + q.id,
            Artwork.item(q) +
              "<span>" +
              q.name +
              "</span><em>" +
              P.goods[q.id] +
              "</em>",
            q === g ? "picked7" : "",
          ),
        )
        .join("");
      return (
        h +
        '<div class="goods7"><div class="rack7">' +
        tiles +
        '</div><div class="focus7">' +
        details +
        "</div></div>" +
        sub(
          "道具を選ぶと効果を確認できます。戦闘中の回復薬・魔力薬・食べ物は、不足量に合わせて自動で選ばれます。",
        )
      );
    }
    if (view2.bag === "mats")
      return (
        h +
        (P.mats
          .map((n, i) =>
            n ? row(Artwork.mat(i) + zones[i].mat + " × " + n) : "",
          )
          .join("") || "<p>素材はありません。</p>") +
        sub("村の道具屋で売れます。")
      );
    let set = currentSet(),
      list = P.items
        .map((g, i) => [g, i])
        .filter(([g]) => view2.slot < 0 || g.slot === view2.slot);
    return (
      h +
      '<div class="slots">' +
      P.equip
        .map((g, i) =>
          button(
            "tab:slot:" + (view2.slot === i ? -1 : i),
            "<small>" + slotNames[i] + "</small><br>" + gearName(g),
            view2.slot === i ? "chosen" : "",
          ),
        )
        .join("") +
      "</div>" +
      (set
        ? "<b class=up>" + set.name + "セット　" + perkText(set.bonus) + "</b>"
        : sub("6つとも同じセットにすると、セット効果がつきます。")) +
      (view2.slot >= 0
        ? row(gearCard(P.equip[view2.slot]), "<b>装備中</b>")
        : "") +
      seg(button("best", "おすすめを装備", "gold")) +
      "<h3>" +
      (view2.slot < 0 ? "所持装備" : slotNames[view2.slot]) +
      "　" +
      P.items.length +
      " / 60</h3>" +
      (list
        .map(([g, i]) =>
          row(
            gearCard(g, true),
            wearable(g)
              ? button("equip:" + i, "装備する")
              : button("", "Lv." + (g.lv - 3) + " から", "", true),
          ),
        )
        .join("") || "<p>なし</p>") +
      sub("鞄が満杯のとき、拾った装備は自動で売却します。")
    );
  },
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
      grid(
        ["昼", "夕暮れ", "星夜", "自動"]
          .map((s, i) =>
            button("sky:" + i, s, (opt.sky || 0) === i ? "chosen" : ""),
          )
          .join(""),
      ) +
      sub("自動では18分で一日が巡ります。時間帯は戦闘に影響しません。") +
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
        "スキルの光と粒子を減らし、画面の揺れを止めます。敵の予告範囲は残ります。",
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
      button("test", "音を確認", "wide")
    );
  },
};
// 武器屋の品ぞろえ。今のレベル帯と、その1つ下。
let stockKey = "",
  stockList = [];
function stock() {
  let b = bandOf(P.lv),
    type = job()?.type,
    key = [view2.smith, b, type, view2.el].join();
  if (key === stockKey) return stockList;
  stockKey = key;
  stockList = [b, b - 1]
    .filter((i) => i >= 0)
    .flatMap((i) =>
      view2.smith === "weapon"
        ? (type === undefined ? [0, 1, 3] : [type]).flatMap((t) =>
            [1, 0].map((r) => gear(0, setList[i], r, t, view2.el)),
          )
        : [1, 2, 3, 4, 5].flatMap((s) =>
            (i === b ? [1, 0] : [1]).map((r) => gear(s, setList[i], r)),
          ),
    );
  return stockList;
}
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
function show(p, preserve = false) {
  if (!P) return;
  if (P.hp <= 0) p = "dead";
  if (!pages[p]) return;
  if (!preserve) {
    $("toast").hidden = true;
    if (p !== "usebook") view2.sure = false;
  }
  reset();
  let scroll = preserve ? main.scrollTop : 0;
  previous =
    {
      confirm: "job",
      travel: "map",
      help: "quest",
      usebook: "book",
      sellbook: "book",
    }[p] || "menu";
  page = p;
  $("shade").hidden = false;
  $("back").style.visibility = [
    "menu",
    "elder",
    "dead",
    "gate",
    "abyss",
    "chest",
    "exit",
  ].includes(p)
    ? "hidden"
    : "visible";
  $("close").style.visibility = p === "dead" ? "hidden" : "visible";
  document.querySelector("h2").textContent = headings[p];
  $("panel").dataset.page = p;
  main.innerHTML = pages[p]();
  main.scrollTop = scroll;
  if (p === "map") drawAtlas();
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
    view2[k] = ["slot", "el"].includes(k) ? +v : v;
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
  revive: () => {
    P.hp = A.hp;
    P.mp = A.mp;
    P.food = Math.max(P.food, 45);
    hero.st = A.st;
    moveTo(4);
    return true;
  },
  town: () => (moveTo(4), true),
  warp: () => (moveTo(selected), true),
  portal: () => (moveTo(selected, dungeon.x, dungeon.y + 54), true),
  abyssgo: (i) => (
    moveTo(abysses[+i - 9].gate, abyssGate.x, abyssGate.y + 70),
    true
  ),
  inside: () => (moveTo(Z.id, crypt.entry.x, crypt.entry.y, true), true),
  dive: (i) => (moveTo(+i, crypt.entry.x, crypt.entry.y, true), true),
  outside: () => {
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
    P.gold += 120;
    let up = gain(100);
    hide();
    toast("依頼達成！ +120 G　+100 EXP" + up);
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
    if (Z.abyss) {
      obtain(
        randomGear(setFrom("abyss", Z.id), Math.random() < 0.3 ? 4 : 3),
        true,
      );
      findBook("abyss").catch(console.warn);
      return;
    }
    let r = Math.random(),
      g =
        r < 0.35
          ? randomGear(setFrom("boss", Z.id), 3)
          : randomGear(setList[bandOf(Z.lv + 6)], r < 0.6 ? 2 : 1);
    toast("宝箱　" + obtain(g), Artwork.gear(g));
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
  listbook: (k) => {
    view2.book = k;
    let b = P.books.find((b) => b.k === k);
    view2.min = Math.ceil(bookPrice[lines[b.l].rank] * 1.2);
    show("sellbook");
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
    if (["foe"].includes(goods[id].type)) hide();
    useGood(id);
  },
  tool: (id) => {
    P.tool = id;
  },
  equip: (i) => {
    let g = P.items[+i];
    if (!g || !wearable(g)) return;
    P.items[+i] = P.equip[g.slot];
    P.equip[g.slot] = g;
    refresh();
    sound("coin");
  },
  best: () => {
    let n = 0;
    for (let s = 0; s < 6; s++) {
      let top = P.items
        .filter((g) => g.slot === s && wearable(g))
        .sort((a, b) => fitScore(b) - fitScore(a))[0];
      if (top && fitScore(top) > fitScore(P.equip[s]) + 0.01) {
        P.items[P.items.indexOf(top)] = P.equip[s];
        P.equip[s] = top;
        n++;
      }
    }
    refresh();
    toast(n ? n + "か所の装備を更新しました" : "今の装備が最適です");
    if (n) sound("coin");
  },
  sell: (i) => {
    if (!P.items[+i]) return;
    P.gold += sellPrice(P.items[+i]);
    P.items.splice(+i, 1);
    sound("coin");
  },
  dumpgear: (rank) => {
    let out = P.items.filter((g) => g.rank <= +rank && !g.gift),
      sum = out.reduce((n, g) => n + sellPrice(g), 0);
    P.items = P.items.filter((g) => !out.includes(g));
    P.gold += sum;
    toast(out.length + "個を " + sum + " G で売却");
    if (sum) sound("coin");
  },
  mat: (i) => {
    P.gold += P.mats[+i] * (6 + zones[+i].lv);
    P.mats[+i] = 0;
    sound("coin");
  },
  buy: (i) => {
    let g = stock()[+i];
    if (!g || P.gold < price(g) || P.items.length >= 60) return;
    P.gold -= price(g);
    if (wearable(g) && fitScore(g) > fitScore(P.equip[g.slot])) {
      P.items.push(P.equip[g.slot]);
      P.equip[g.slot] = g;
      refresh();
      toast(g.name + " を購入して装備した", Artwork.gear(g));
    } else {
      P.items.push(g);
      toast(g.name + " を購入", Artwork.gear(g));
    }
    stockKey = "";
    sound("coin");
  },
  good: (id, n) => {
    let cost = goodPrice(id) * +n;
    if (P.gold < cost) return;
    P.gold -= cost;
    giveGood(id, +n);
    if (["buff", "foe"].includes(goods[id].type) && !P.goods[P.tool])
      P.tool = id;
    sound("coin");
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
};
main.onclick = (e) => {
  let b = e.target.closest("button");
  if (!b || b.disabled) return;
  let [k, ...args] = b.dataset.do.split(":");
  if (k !== "dumpbook") view2.dump = null;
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
view.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  loading = true;
  $("loader").textContent = "描画を立て直しています…";
  $("loader").hidden = false;
  if (P) saveNow();
});
view.addEventListener("webglcontextrestored", () => {
  loading = false;
  $("loader").hidden = true;
});
let last = 0,
  lastHud = 0,
  lastMini = 0,
  troubles = 0;
Landscape.refresh();
function frame(ms) {
  Landscape.refresh();
  requestAnimationFrame(frame);
  if (
    loading ||
    ms - last < (!P && $("collection").hidden ? 88 : opt.low ? 30 : 12)
  )
    return;
  let dt = Math.min(0.06, (ms - last) / 1000);
  last = ms;
  // 1か所の不具合で画面全体が止まらないようにする。
  try {
    step(ms, dt);
    troubles = Math.max(0, troubles - 0.02);
  } catch (err) {
    console.error(err);
    if (++troubles > 3 && P) {
      troubles = 0;
      hazards = [];
      shots = [];
      queue = [];
      effectsList = [];
      toast("表示を立て直しました");
    }
  }
}
function step(ms, dt) {
  if (Landscape.portrait()) {
    if (P && online) {
      update(dt);
      flushDamage();
    }
    return;
  }
  if (!P && Collection.draw(ms / 1000)) return;
  chartWorld(P ? 3 : 7);
  if (!P) {
    drawTitle(ms / 1000);
    return;
  }
  update(dt);
  flushDamage();
  drawGame(ms / 1000, dt);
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
