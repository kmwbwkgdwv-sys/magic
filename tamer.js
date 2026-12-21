"use strict";
// v13 魔物使い。ボス以外の弱った魔物を手懐け、最大2体を連れて歩く。
// 仲間は一緒に戦って育ち、技を自分で使う。力尽きると二度と戻らないので、危ないときは回復薬を使う。
const Tamer = (() => {
  const KEEP = 6,
    OUT = 2;
  const roleCode = { grunt: "g", archer: "a", mage: "m", chief: "c", wolf: "w", alpha: "l", solo: "s", giant: "t" };
  const codeRole = Object.fromEntries(Object.entries(roleCode).map(([k, v]) => [v, k]));
  // 役割ごとの体力と攻撃の倍率、間合い（ユニット）。
  const build = {
    grunt: [1, 1, 60],
    archer: [0.8, 1.05, 170],
    mage: [0.8, 1.1, 160],
    chief: [1.4, 1.15, 70],
    wolf: [0.9, 1.05, 58],
    alpha: [1.25, 1.15, 64],
    solo: [1.1, 1.05, 150],
    giant: [1.8, 1.2, 96],
  };
  // 仲間の技。勝手に使う。cd は秒。
  const arts = {
    rush: { name: "猛攻", cd: 8, text: "3連続の攻撃" },
    roar: { name: "咆哮", cd: 15, text: "周りの敵を1.5秒すくませる" },
    blast: { name: "魔弾", cd: 9, text: "狙った敵の周りに属性の爆発" },
    snipe: { name: "狙い撃ち", cd: 10, text: "遠くから強烈な一撃" },
    mend: { name: "癒しの風", cd: 16, text: "主人と仲間のHPを回復（主人のHPが6割以下のとき）" },
    guard: { name: "鉄壁", cd: 18, text: "5秒間、受けるダメージ半減（自分のHPが5割以下のとき）" },
    quake: { name: "地鳴り", cd: 12, text: "周りの敵すべてに衝撃" },
    howl: { name: "遠吠え", cd: 20, text: "主人の攻撃力 +15%（10秒）" },
  };
  const artsOf = (d) =>
    ({
      grunt: ["rush", "guard"],
      archer: ["snipe", "rush"],
      mage: ["blast", "mend"],
      chief: ["roar", "rush"],
      wolf: ["rush", "howl"],
      alpha: ["roar", "howl"],
      solo: ["blast", "mend"],
      giant: ["quake", "guard"],
    })[d.role] || ["rush", "guard"];
  const need = (lv) => Math.round(40 + 14 * lv ** 1.5);
  const stat = (d) => {
    let [h, a] = build[d.role] || build.grunt;
    return {
      max: Math.round((80 + d.lv * 30 + d.lv * d.lv * 0.25) * h),
      atk: (9 + d.lv * 3) * a,
      def: Math.min(0.35, 0.1 + d.lv * 0.0025),
    };
  };
  // 手懐けられる職。召喚士の系譜と、獣使いの系譜、星獣使い。
  const canTame = () => {
    let j = job();
    return !!j && (j.type === 7 || /獣使い|獣王|盟友|調教|星獣/.test(j.name));
  };
  let live = {},
    tamedAt = {},
    lastTry = -1e9,
    warned = {};
  const list = () => (P.pets13 ??= []);
  const out = () => list().filter((d) => d.out && d.hp > 0);
  function body(d, i) {
    let b = live[d.k];
    if (!b) {
      let a = hero.angle + Math.PI + (i ? -0.9 : 0.9);
      b = live[d.k] = {
        id: "pet" + d.k,
        x: P.x + Math.cos(a) * 60,
        y: P.y + Math.sin(a) * 60,
        ang: hero.angle,
        mode: "idle",
        phase: (d.k * 977) % 9000,
        cd: 1,
        arts: {},
        guard: 0,
        step: 0,
        foe: null,
        calm: 0,
      };
    }
    // 描画に使う、もとの魔物の形。
    Object.assign(b, { family14:d.family14,zone: d.zone, kind: d.kind, role: d.role, den: d.den, rim: d.rim ?? undefined, size: d.size, lv: d.lv, name: d.name, boss: false, awake: true, pet: d });
    return b;
  }
  // 町や地方を移ったとき、仲間をそばに呼ぶ。
  function arrive() {
    live = {};
    out().forEach((d, i) => body(d, i));
  }
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
  // ---- 手懐ける ----
  function chance(e) {
    let ratio = Math.max(0, infoHP(e) - (e.pending || 0)) / e.max,
      tier = job()?.tier || 0,
      c = 0.25 + (0.4 - ratio) * 1.2 + (P.lv - e.lv) * 0.02 + tier * 0.04;
    if (e.role === "giant" || e.role === "chief" || e.role === "alpha") c *= 0.6;
    return clamp(c, 0.08, 0.85);
  }
  function offer() {
    if (!P || P.hp <= 0 || !canTame()) return null;
    let best = null;
    for (let e of enemies) {
      if (e.moon156 || e.crystal144 || e.boss || e.minion || e.raid || !open(e) || !near(e, P, 120)) continue;
      let ratio = Math.max(0, infoHP(e) - (e.pending || 0)) / e.max;
      if (ratio > 0.4 || e.lv > P.lv + 3) continue;
      if (!best || distance(e, P) < distance(best, P)) best = e;
    }
    if (!best) return null;
    return { x: best.x, y: best.y, act: "tame", foe: best, name: "手懐ける　" + best.name + "　" + Math.round(chance(best) * 100) + "%" };
  }
  function tame(e) {
    if (!e || !open(e) || clock - lastTry < 2500) return;
    if (list().length >= KEEP) return toast("連れていける仲間は" + KEEP + "体までです。仲間の魔物の画面で別れてください");
    if (hero.st < 25) return toast("スタミナ不足");
    lastTry = clock;
    hero.st -= 25;
    Magic.spawn(e, 1.2, "#9dffb8", "echo");
    if (Math.random() >= chance(e)) {
      e.provoked = true;
      rouse(e);
      fly(e, "失敗…", "#ffb3a0", 17);
      sound("hurt");
      return;
    }
    let d = {
      k: Date.now() % 1e9,
      name: e.name,
      family14:e.family14,
      zone: e.zone,
      kind: e.kind,
      role: e.role,
      den: e.den,
      rim: e.rim,
      size: e.size,
      el: e.resist || 0,
      lv: e.lv,
      xp: 0,
      out: out().length < OUT,
      born: Date.now(),
    };
    d.hp = stat(d).max;
    list().push(d);
    // 倒したことにして群れから外す（自分には報酬なし）。
    tamedAt[e.id] = clock;
    bump151("tame");
    hurtEnemy(e, Math.max(1, infoHP(e) - (e.pending || 0)));
    burst(e, "#9dffb8", 40, 3);
    sound("clear");
    announce(e.name + "を手懐けた！", d.out ? "一緒に戦います。危ないときは回復薬を使ってあげてください" : "仲間の魔物の画面で呼び出せます", "#a6ffc2");
    arrive();
    save();
  }
  const tamed = (e) => clock - (tamedAt[e.id] ?? -1e9) < 15000;
  // ---- 戦い ----
  const foes2 = () => enemies.filter((e) => open(e) && !(e.boss && !e.awake));
  function pick(b) {
    // 主人が狙っている敵、主人や仲間を追っている敵、主人が攻撃した敵の順。
    let list2 = foes2().filter((e) => near(e, P, 300) || near(e, b, 240));
    let busy = list2.filter((e) => e.mode === "chase" || e.mode === "wind" || clock - (e.mine13 ?? -1e9) < 10000 || e.provoked);
    if (target && busy.includes(target)) return target;
    return busy.sort((a, c) => distance(a, b) - distance(c, b))[0] || null;
  }
  function strike(b, e, k, el = b.pet.el) {
    let d = b.pet,
      s = stat(d);
    e.mine13 = clock;
    if (Math.random() < gapMiss(e.lv, d.lv)) {
      fly(e, "MISS", "#9aa6b4", 13);
      return;
    }
    let n = s.atk * k * (0.9 + Math.random() * 0.2) * gapDealt(e.lv, d.lv);
    if (el && el === e.weak) n *= 1.5;
    else if (el && el === e.resist) n *= 0.6;
    n = gapFixed(e.lv, d.lv) ? 1 : Math.max(1, Math.round(n));
    hurtEnemy(e, n);
    fly(e, "" + n, "#a6ffc2", 15);
    burst(e, elementColors[el] || "#c8ffd8", 5, 1);
    e.provoked = true;
    rouse(e);
  }
  function use(b, key, e) {
    let d = b.pet,
      s = stat(d);
    b.arts[key] = clock + arts[key].cd * 1000;
    fly(b, arts[key].name, "#c9ffda", 15);
    if (key === "rush") for (let i = 0; i < 3; i++) later(i * 230, () => e && open(e) && strike(b, e, 0.75));
    if (key === "snipe") strike(b, e, 2.4);
    if (key === "blast") {
      fx(e.x, e.y, 80, elementColors[d.el] || "#ffd9a0");
      for (let f of foes2()) if (near(f, e, 80)) strike(b, f, 1.7);
    }
    if (key === "quake") {
      fx(b.x, b.y, 120, "#dca862");
      for (let f of foes2()) if (near(f, b, 120)) strike(b, f, 1.4);
    }
    if (key === "roar") {
      fx(b.x, b.y, 110, "#ffcf8a");
      for (let f of foes2()) if (near(f, b, 110)) stun(f, 1.5);
    }
    if (key === "mend") {
      let v = healBy(s.atk * 2.2 + A.hp * 0.06);
      if (v) fly(P, "+" + v, "#9dffb8");
      for (let c of out()) c.hp = Math.min(stat(c).max, c.hp + stat(c).max * 0.12);
      burst(P, "#9dffb8", 18, 2);
    }
    if (key === "guard") b.guard = clock + 5000;
    if (key === "howl") {
      P.buffs.power = Math.max(P.buffs.power || 0, now() + 10000);
      refresh();
    }
  }
  function choose(b, e) {
    let d = b.pet,
      s = stat(d),
      ready2 = (k) => (b.arts[k] ?? 0) <= clock;
    for (let k of artsOf(d)) {
      if (!ready2(k)) continue;
      if (k === "mend" && P.hp / A.hp > 0.6 && out().every((c) => c.hp / stat(c).max > 0.6)) continue;
      if (k === "guard" && d.hp / s.max > 0.5) continue;
      if (["rush", "snipe", "blast", "quake", "roar"].includes(k) && !e) continue;
      if (k === "howl" && !e) continue;
      return k;
    }
    return null;
  }
  function tick(dt, play) {
    if (!P) return;
    let mine = out();
    for (let k in live) if (!mine.some((d) => d.k === +k)) delete live[k];
    mine.forEach((d, i) => {
      let b = body(d, i),
        s = stat(d);
      d.hp = Math.min(d.hp, s.max);
      // 離れすぎたら主人のそばへ。
      if (!near(b, P, 1000)) {
        let a = hero.angle + Math.PI + (i ? -0.9 : 0.9);
        b.x = P.x + Math.cos(a) * 60;
        b.y = P.y + Math.sin(a) * 60;
      }
      if (!play) return;
      let e = pick(b);
      b.foe = e;
      if (e) b.calm = clock;
      else if (clock - b.calm > 6000) d.hp = Math.min(s.max, d.hp + s.max * 0.003 * dt);
      let [, , reach] = build[d.role] || build.grunt;
      let speed = Math.max(150, A.speed * 1.12) * (d.role === "giant" ? 0.8 : 1);
      if (b.mode === "wind") {
        if (clock >= b.until) {
          b.mode = "idle";
          if (e && open(e) && near(b, e, reach + 50)) strike(b, e, 1);
        }
        return;
      }
      if (e) {
        let dist = distance(b, e),
          want = reach * 0.85 + (e.size || 1) * 14;
        b.ang = Math.atan2(e.y - b.y, e.x - b.x);
        if (dist > want) {
          let st = Math.min(dist - want, speed * dt);
          b.x += Math.cos(b.ang) * st;
          b.y += Math.sin(b.ang) * st;
          b.step = clock;
        }
        b.cd -= dt;
        let art = choose(b, dist < reach + 60 ? e : null);
        if (art) use(b, art, e);
        else if (dist < reach + 40 && b.cd <= 0) {
          b.mode = "wind";
          b.wind0 = clock;
          b.until = clock + 380;
          b.cd = 1.35 + Math.random() * 0.3;
        }
      } else {
        let art = choose(b, null);
        if (art) use(b, art, null);
        // 主人の後ろについて歩く。
        let a = hero.angle + Math.PI + (i ? -0.9 : 0.9),
          gx = P.x + Math.cos(a) * 62,
          gy = P.y + Math.sin(a) * 62,
          dist = Math.hypot(gx - b.x, gy - b.y);
        if (dist > 26) {
          b.ang = Math.atan2(gy - b.y, gx - b.x);
          let st = Math.min(dist - 20, speed * (dist > 200 ? 1.6 : 1) * dt);
          b.x += Math.cos(b.ang) * st;
          b.y += Math.sin(b.ang) * st;
          b.step = clock;
        } else if (hero.moving === false) b.ang = lerpAngle(b.ang, hero.angle, 0.05);
      }
      if (P.d >= 0) {
        b.x = clamp(b.x, b.y < 790 ? 130 : 310, b.y < 790 ? 770 : 590);
        b.y = clamp(b.y, 125, 1660);
      } else {
        let o = pushOut(wx(b.x), wz(b.y), 0.3);
        if (o) {
          b.x = o.x * U + ox;
          b.y = o.z * U + oz;
        }
      }
    });
  }
  // 敵の狙いに仲間も入る。
  const prey = () => (P && P.hp > 0 ? out().map((d) => live[d.k]).filter(Boolean) : []);
  function hurt(b, n, lv) {
    let d = b.pet;
    if (!d || d.hp <= 0) return;
    let s = stat(d);
    n = Math.max(1, Math.round(n * gapTaken(lv, d.lv) * (1 - s.def) * (b.guard > clock ? 0.5 : 1)));
    d.hp -= n;
    fly(b, "-" + n, "#ff9d9d", 14);
    if (d.hp <= 0) return die(d);
    if (d.hp / s.max < 0.3 && !(warned[d.k] > clock)) {
      warned[d.k] = clock + 12000;
      toast(d.name + "が危ない！　画面上の仲間の札を押すと回復薬を使います");
      sound("hurt");
    }
    dirty = true;
  }
  function die(d) {
    d.hp = 0;
    let b = live[d.k];
    if (b) burst(b, "#c9b7ff", 40, 2.4);
    P.pets13 = list().filter((c) => c !== d);
    delete live[d.k];
    announce(d.name + "は力尽きた…", "手懐けた魔物は、二度と戻りません", "#c9b7ff");
    sound("hurt");
    save();
  }
  function hazard(h) {
    if (!h.src || h.src.pet) return;
    for (let b of prey()) if (inHazard(h, b)) hurt(b, h.src.dmg * h.k, h.src.lv);
  }
  function shot(s) {
    if (!s.src || s.src.pet) return false;
    for (let b of prey())
      if (near(s, b, s.r + 16)) {
        hurt(b, s.src.dmg * s.k, s.src.lv);
        return true;
      }
    return false;
  }
  // ---- 回復と成長 ----
  const potion = () => {
    let id = P.belt13?.hp;
    if (id && P.goods[id] && goods[id].type === "heal") return id;
    return Object.values(goods).find((g) => g.type === "heal" && P.goods[g.id])?.id || null;
  };
  function heal(k) {
    let d = list().find((c) => c.k === +k);
    if (!d || d.hp <= 0) return;
    let s = stat(d);
    if (d.hp >= s.max) return toast(d.name + "のHPは満タンです");
    let id = potion();
    if (!id) return toast("回復薬がありません。道具屋で買えます");
    P.goods[id]--;
    if (!P.goods[id]) delete P.goods[id];
    let v = Math.round(s.max * goods[id].v);
    d.hp = Math.min(s.max, d.hp + v);
    let b = live[d.k];
    if (b) {
      fly(b, "+" + v, "#9dffb8");
      burst(b, "#ff7f86", 16, 1.6);
    }
    sound("heal");
    dirty = true;
  }
  function gain(xp) {
    let msg = "";
    for (let d of out()) {
      if (d.lv >= Math.min(100, P.lv)) continue;
      d.xp += Math.round(xp * 0.8);
      while (d.xp >= need(d.lv) && d.lv < Math.min(100, P.lv)) {
        d.xp -= need(d.lv);
        d.lv++;
        d.hp = stat(d).max;
        msg += "　" + d.name + " Lv." + d.lv;
      }
    }
    return msg ? "　仲間が成長" + msg : "";
  }
  function rest() {
    for (let d of list()) d.hp = stat(d).max;
  }
  // ---- 描画 ----
  function drawOne(b, p, t, dt, mineOwn) {
    let o = borrow(b);
    if (!o) return;
    let q = point(b);
    o.visible = true;
    o.position.copy(q);
    let size = (b.size || 1) * (b.kind === 0 ? (o.userData.gob ? 0.86 : 1) : 1) * 0.92;
    o.scale.setScalar(size);
    o.rotation.set(0, lerpAngle(o.userData.eid === b.id ? o.userData.yaw : Math.PI / 2 - b.ang, Math.PI / 2 - b.ang, 1 - Math.exp(-dt * 9)), 0);
    o.userData.eid = b.id;
    o.userData.yaw = o.rotation.y;
    poseFoe(o, b, t);
    o.userData.skin.emissive.setHex(b.guard > clock ? 0x2a6aa0 : 0x000000);
    shadow(q, 1.3 * size);
    ring(q, 0.66 * size, mineOwn ? "#7dffa8" : "#8fd8ff", 0.65);
    let d = b.pet,
      top = [2.05, 1.62, 2.0, 3.0][b.kind] * size;
    if (q.distanceTo(p) < 22)
      tag(q, "♥ Lv." + b.lv + " " + b.name, mineOwn ? "#b9ffcf" : "#bfe9ff", top, 12, d && d.hp >= 0 ? d.hp / stat(d).max : 1);
  }
  function draw(p, t, dt) {
    if (!P) return;
    for (let d of out()) if (live[d.k]) drawOne(live[d.k], p, t, dt, true);
    // 仲間の冒険者が連れている魔物。
    for (let a of activePeers()) {
      if (a.d !== P.d || !a.pt || distance(a, P) > (Community14.ally(a)?1400:32*U)) continue;
      parse(a.pt).forEach((d, i) => {
        let key = a.sid + i,
          b = (ghosts[key] ??= { id: "ghost" + key, x: a.x, y: a.y, ang: 0, mode: "idle", phase: i * 1234, step: 0 });
        let ang = (a.angle || 0) + Math.PI + (i ? -0.9 : 0.9),
          gx = a.x + Math.cos(ang) * 62,
          gy = a.y + Math.sin(ang) * 62,
          dist = Math.hypot(gx - b.x, gy - b.y);
        if (dist > 900) {
          b.x = gx;
          b.y = gy;
        } else if (dist > 24) {
          b.ang = Math.atan2(gy - b.y, gx - b.x);
          let st = Math.min(dist - 18, 260 * dt * (dist > 200 ? 2 : 1));
          b.x += Math.cos(b.ang) * st;
          b.y += Math.sin(b.ang) * st;
          b.step = clock;
        }
        Object.assign(b, d, { boss: false, awake: true, pet: null });
        drawOne(b, p, t, dt, false);
      });
    }
  }
  const ghosts = {};
  // 通信用の短い文字列。地方.種類.役割.Lv.外縁 を最大2体ぶん。
  const packet = (p = P) =>
    (p?.pets13 || [])
      .filter((d) => d.out && d.hp > 0)
      .slice(0, OUT)
      .map((d) => [d.zone, d.kind, roleCode[d.role] || "g", d.lv, d.family14!==undefined?20+d.family14:d.rim ?? "x"].join("."))
      .join("_");
  function parse(s) {
    return String(s || "")
      .split("_")
      .filter(Boolean)
      .slice(0, OUT)
      .map((x) => {
        let [zone, kind, r, lv, rim] = x.split(".");
        let role = codeRole[r] || "grunt";
        if(+rim>=20&&+rim<37&&Wildlife14.names[+rim-20]?.[+kind])return {...Wildlife14.model(+rim-20,+kind),lv:+lv,size:(roleTable[role]||roleTable.grunt).size};
        return { zone: +zone, kind: +kind, role, den: role === "wolf" || role === "alpha" ? "pack" : "", rim: rim === "x" ? undefined : +rim, lv: +lv, size: (roleTable[role] || roleTable.grunt).size, name: (zones[+zone]?.enemies?.[+kind] || "魔物") + "" };
      })
      .filter((d) => zones[d.zone] || realms[d.zone]);
  }
  // ---- 画面 ----
  function cards() {
    let el = $("pets13");
    if (!el) return;
    let mine = out();
    let html = mine
      .map((d) => {
        let s = stat(d),
          r = d.hp / s.max;
        return (
          '<button data-pet="' +
          d.k +
          '" class="' +
          (r < 0.3 ? "low" : "") +
          '"><b>' +
          safeText(d.name) +
          "</b><small>Lv." +
          d.lv +
          "</small><i><u style=\"width:" +
          Math.round(r * 100) +
          '%"></u></i></button>'
        );
      })
      .join("");
    if (el.dataset.html !== html) {
      el.dataset.html = html;
      el.innerHTML = html;
    }
    el.hidden = !mine.length;
  }
  function page() {
    let all = list(),
      tip = canTame()
        ? "<p>弱らせた魔物（HP4割以下・自分のLv+3まで、ボス以外）に近づくと「手懐ける」が出ます。成功率は弱らせるほど上がります。連れ歩けるのは同時に2体、仲間にできるのは" + KEEP + "体まで。</p>"
        : "<p>魔物を手懐けられるのは、召喚士の系譜（精霊使い・精獣使いなど）と、獣使いの系譜（森の獣王・白狼の盟友・聖獣の調教師）、星獣使いの職です。仲間はどの職でも連れて歩けます。</p>";
    return (
      tip +
      '<p class="warn13">手懐けた魔物はHPが0になると<b>二度と戻りません</b>。危ないときは画面上の札を押すか、ここから回復薬を使ってください（セット中の回復薬、なければ持っている回復薬を使います）。宿屋に泊まると全員回復します。</p>' +
      (all.length
        ? all
            .map((d) => {
              let s = stat(d);
              return row(
                "<b>" +
                  safeText(d.name) +
                  "</b>　Lv." +
                  d.lv +
                  (d.out ? '　<span class="up">同行中</span>' : "") +
                  sub(
                    "HP " +
                      Math.ceil(d.hp) +
                      " / " +
                      s.max +
                      "　攻撃 " +
                      Math.round(s.atk) +
                      "　経験 " +
                      d.xp +
                      " / " +
                      need(d.lv) +
                      (d.lv >= P.lv ? "（主人のLvまで）" : "") +
                      "<br>技　" +
                      artsOf(d)
                        .map((k) => arts[k].name + "：" + arts[k].text)
                        .join("<br>　　"),
                  ),
                button("petout13:" + d.k, d.out ? "休ませる" : "連れて行く", d.out ? "chosen" : "gold", !d.out && out().length >= OUT) +
                  button("petheal13:" + d.k, "回復薬", "", d.hp >= s.max || !potion()) +
                  button("petbye13:" + d.k, view2.bye13 === d.k ? "本当に別れる" : "別れる"),
              );
            })
            .join("")
        : "<p>まだ仲間の魔物はいません。</p>")
    );
  }
  Object.assign(pages, { pets13: page });
  Object.assign(headings, { pets13: "仲間の魔物" });
  Object.assign(deeds, {
    petout13: (k) => {
      let d = list().find((c) => c.k === +k);
      if (!d) return;
      if (!d.out && out().length >= OUT) return toast("同時に連れて行けるのは2体までです");
      d.out = !d.out;
      arrive();
    },
    petheal13: (k) => heal(k),
    petbye13: (k) => {
      if (view2.bye13 !== +k) {
        view2.bye13 = +k;
        return;
      }
      view2.bye13 = null;
      P.pets13 = list().filter((c) => c.k !== +k);
      arrive();
    },
  });
  addEventListener("click", (e) => {
    let b = e.target.closest?.("#pets13 [data-pet]");
    if (b) heal(b.dataset.pet);
  });
  return { tick, draw, prey, hazard, shot, offer, tame, tamed, gain, rest, arrive, cards, packet, canTame, heal, list, stat };
})();
