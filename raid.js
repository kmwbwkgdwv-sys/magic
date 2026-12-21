"use strict";
// 町への襲撃。30分ごとにサーバー時刻から決まる町へ群れが押し寄せる。
// 同じ時刻なら全員の端末で同じ町、同じ群れになる。敵のHPはほかの魔物と同じ仕組みで共有する。
// v15.5.5: マルチでは低・中・高のレベル帯ごとに1か所ずつ、その土地に合った強さの群れが来る。
// 王都は低レベルの群れだけ。推奨 Lv. が自分より6以上高い群れは、その人を狙わない（巻き込まれない）。
const Raid = (() => {
  const PERIOD = 1800000,
    LENGTH = 420000,
    NOTICE = 180000,
    REST = 480000,
    SAFE = 5;
  const ring = (n, role, kind, extra = {}) => Array.from({ length: n }, () => ({ role, kind, ...extra }));
  const script = [
    [...ring(5, "grunt", 0), ...ring(2, "archer", 0)],
    [...ring(5, "wolf", 1), ...ring(1, "alpha", 1), ...ring(2, "mage", 0)],
    [...ring(3, "grunt", 0), ...ring(2, "chief", 0), ...ring(1, "giant", 3, { captain: true, tough: 2.6, fierce: 1.15 })],
  ];
  const total = script.reduce((n, w) => n + w.length, 0);
  const memo = new Map(),
    bells = new Map(),
    closed = new Set();
  let cur = null,
    mine = 0,
    mineKey = "",
    warned = "",
    told = "",
    bellAt = -1e12;
  // 最初の町だけは、いつでも安全な場所として残す。
  const target2 = (t, lv) => ({ town: t, lv });
  function plan(idx) {
    if (memo.has(idx)) return memo.get(idx);
    let r = seed(idx * 7919 + 13),
      list = [];
    r();
    r();
    if (online) {
      // 低・中・高の帯から1か所ずつ。強さはその町の土地に合わせる（王都は低い帯だけ）。
      const tiers = [
        [["astria", 10], ["elfin", 14], ["mistra", 24], ["safran", 34]],
        [["nordheim", 52], ["volcano", 64]],
        [["stella", 78], ["lunaria", 88], ["celestia", 96]],
      ];
      list = tiers.map((tier) => tier[Math.floor(r() * tier.length)]).map(([id, lv]) => target2(townOf(id), lv));
    } else {
      let fits = towns.filter((t) => t.id !== "mirte" && (t.big || zones[t.zone].lv <= P.lv + 1)).slice(0, 9),
        near2 = fits.sort((a, b) => zones[b.zone].lv * !b.big - zones[a.zone].lv * !a.big).slice(0, 3);
      let capital2 = townOf("astria");
      if (!near2.includes(capital2)) near2.push(capital2);
      let t = near2[Math.floor(r() * near2.length)];
      list = [target2(t, clamp(t.big ? P.lv : zones[t.zone].lv + 4, 5, 100))];
    }
    list.forEach((q, i) => {
      q.start = idx * PERIOD;
      q.end = q.start + LENGTH;
      q.key = "s" + idx + "." + i;
      q.base = 600 + (idx % 8) * 24;
    });
    memo.set(idx, list);
    if (memo.size > 6) memo.delete(memo.keys().next().value);
    return list;
  }
  function listen(text) {
    let [a, lv, at] = String(text || "").split("."),
      t = towns[+a],
      start = parseInt(at, 36) * 1000;
    if (!t || !(start > now() - LENGTH) || !(start < now() + 30000)) return;
    let key = "b" + a + "." + at;
    if (bells.has(key)) return;
    bells.set(key, {
      town: t,
      lv: clamp(+lv || 1, 1, 100),
      start,
      end: start + LENGTH,
      key,
      base: 792 + (Math.floor(start / 60000) % 8) * 24,
      bell: true,
    });
  }
  const unlocked = () => !!(P.done.m3 || P.tasks.m4 || P.lv >= 18);
  function running() {
    let t = now(),
      idx = Math.floor(t / PERIOD),
      list = [...plan(idx), ...bells.values()];
    return list.filter((q) => t >= q.start && t < q.end && !closed.has(q.key));
  }
  // 今いる地方で続いている襲撃
  const active = (zone) => (cur && cur.town.zone === zone ? cur : null);
  const foes = () => enemies.filter((e) => e.raid);
  let waveAt = -1,
    waveNow = 0;
  function wave() {
    if (waveAt === clock) return waveNow;
    waveAt = clock;
    waveNow = script.length;
    for (let e of enemies) if (e.raid && infoHP(e) > 0) waveNow = Math.min(waveNow, e.wave);
    return waveNow;
  }
  const marching = (e) => e.wave === wave();
  // 推奨 Lv. が自分より SAFE を超えて高い群れは、この人を狙わず、攻撃も当たらない。
  const calm = (q) => online && q.lv > P.lv + SAFE;
  function spawn(q) {
    cur = q;
    const quiet2 = calm(q);
    if (mineKey !== q.key) mine = 0;
    mineKey = q.key;
    let n = 0,
      t = q.town,
      gates2 = t.big
        ? [
            [0, -54, 0, -40],
            [54, -3.8, 40, -3],
            [-54, -3.8, -40, -3],
          ]
        : [
            [t.r + 17, 2, t.r - 2, 0],
            [-t.r - 17, -2, -t.r + 2, 0],
          ];
    script.forEach((list, w) =>
      list.forEach((m, i) => {
        let g = gates2[(i + w) % gates2.length],
          side = ((i % 4) - 1.5) * 2.2,
          from = townAt(t, g[0] + (g[0] ? 0 : side), g[1] + (g[0] ? side : 0)),
          gate = unitsOf(townAt(t, g[2], g[3])),
          a = (n / total) * TAU,
          mid = unitsOf(townAt(t, cos(a) * 5 + (t.big ? 0 : 0), sin(a) * 4 - (t.big ? 3 : 0))),
          at = unitsOf(from);
        let e = makeFoe({
          ...m,
          id: "m" + (q.base + n),
          x: at.x,
          y: at.y,
          lv: q.lv + (m.captain ? 2 : 0),
          den: "raid",
          grp: -1,
          slot: i,
          raid: q.key,
          wave: w,
          gate,
          mid,
          delay: REST,
          name: m.captain ? "襲撃隊長・" + Z.enemies[3] : undefined,
        });
        e.name ||= Z.enemies[m.kind] + (roleTable[m.role]?.suffix || "");
        e.speed *= 1.1;
        if (quiet2) e.calm151 = true;
        n++;
      }),
    );
  }
  function clearFoes() {
    if (enemies.some((e) => e.raid)) {
      let gone = new Set(foes());
      enemies = enemies.filter((e) => !gone.has(e));
      hazards = hazards.filter((h) => !gone.has(h.src));
    }
    cur = null;
  }
  const local=q=>!!q && Temper.town()===q.town;
  function quiet(){
    for(const id of ["toast","announce"]){
      const node=$(id);
      if(node.dataset.raidTown && node.dataset.raidTown!==Temper.town()?.id)node.hidden=true;
    }
  }
  function tick() {
    quiet();
    if (!P) return;
    let t = now();
    for (let [k, q] of bells) if (t > q.end + 1000) bells.delete(k);
    if (online) for (let a of Object.values(peers)) if (a.rb) listen(a.rb);
    announceSoon(t);
    let here = P.d < 0 ? running().find((q) => q.town.zone === Z.id) : null;
    if (cur && (!here || here.key !== cur.key)) {
      // 時間切れ
      if (t >= cur.end && mine && local(cur)) {
        toast("時間切れ……。群れは荒らすだけ荒らして去っていった");
        $("toast").dataset.raidTown=cur.town.id; sound("hurt");
      }
      clearFoes();
    }
    if (here && !cur && areaReady && (online || unlocked() || here.bell)) spawn(here);
    if (cur && wave() >= script.length && areaReady) win();
  }
  function win() {
    let q = cur;
    closed.add(q.key);
    let near2 = Math.hypot(wx(P.x) - q.town.cx, wz(P.y) - q.town.cz) < q.town.r + 40;
    clearFoes();
    if (!mine || !near2 || P.raid === q.key) return;
    P.raid = q.key;
    P.tally.raid = (P.tally.raid || 0) + 1;
    bump151("raid", 1, true);
    let gold2 = Math.round((320 + q.lv * 72) * (1 + (A.gold || 0))),
      xp = Math.ceil(xpNeed(Math.min(P.lv, q.lv + 6)) * 0.34),
      out = [];
    P.gold += gold2;
    if (Math.random() < 0.34 * luck()) out.push(giveTome(pickTome(q.lv >= 42 && Math.random() < 0.4 ? 2 : q.lv >= 14 ? 1 : 0)));
    if (Math.random() < 0.15) out.push(obtain(randomGear(setFrom("field", q.town.zone), Math.random() < 0.3 ? 3 : 2), true));
    let up = gain(xp);
    if(local(q)){
    sound("clear");
    burst(P, "#ffe79a", 80, 4);
    announce(q.town.name + "を守りきった！", "＋" + gold2 + " G　＋" + personalXp141(xp) + " EXP　" + out.join("　") + up, "#ffd98a");
    $("announce").dataset.raidTown=q.town.id;
    }
    Saga.raidWon();
    save();
  }
  function felled() {
    mine++;
  }
  const short2 = (t) => t.name.replace(/^.*[　 ]/, "");
  // 自分のレベルに合う襲撃（推奨 Lv. が自分より 20 下〜5 上）。
  const fits = (q) => q.lv <= P.lv + SAFE && q.lv >= P.lv - 20;
  function announceSoon(t) {
    if (!unlocked()) return;
    let idx = Math.floor(t / PERIOD),
      left2 = (idx + 1) * PERIOD - t;
    if (left2 < NOTICE && warned !== "n" + idx) {
      // 予告は、襲われる町にいる人にだけ出す（遠くの予定は騎士団の「襲撃と警鐘」で見られる）。
      let here = plan(idx + 1).filter((q) => local(q));
      if (here.length) {
        warned = "n" + idx;
        const q = here[0];
        toast("遠くで笛の音……。まもなく" + short2(q.town) + "が襲われる（推奨 Lv." + q.lv + (calm(q) ? "。いまのあなたは狙われない" : "") + "）");
        $("toast").dataset.raidTown = q.town.id;
      }
    }
    for (let q of running())
      if (local(q) && !told.includes("[" + q.key + "]")) {
        told += "[" + q.key + "]";
        if (calm(q)) {
          toast("推奨 Lv." + q.lv + " の群れが" + short2(q.town) + "を襲っている。いまのあなたは狙われない。倒すのは強い冒険者にまかせよう");
          $("toast").dataset.raidTown = q.town.id;
          continue;
        }
        if (q.lv > P.lv + 14) continue;
        sound("horn");
        announce("襲撃！　" + q.town.name, "推奨 Lv." + q.lv + "　3つの波をすべて退けよう", "#ff9a7a");
        $("announce").dataset.raidTown=q.town.id;
      }
    if (told.length > 400) told = told.slice(-200);
  }
  // 騎士団長に頼んで、自分に合った強さの群れをおびき寄せる。
  const bellLeft = () => Math.max(0, bellAt + 600000 - now());
  function ring2(town) {
    if (bellLeft() > 0 || running().some((q) => q.town === town)) return false;
    bellAt = now();
    let lv = town.big || town.id === "mirte" ? clamp(P.lv, 5, 100) : zones[town.zone].lv + 4,
      text = [towns.indexOf(town), lv, Math.floor((now() + 6000) / 1000).toString(36)].join(".");
    bellText = text;
    listen(text);
    sendPosition(true);
    toast("警鐘が鳴った。6秒後に群れが来る！");
    $("toast").dataset.raidTown=town.id;
    sound("horn");
    return true;
  }
  let bellText = "";
  const signal = () => {
    let at = parseInt(bellText.split(".")[2] || "0", 36) * 1000;
    return bellText && now() - at < LENGTH ? bellText : "";
  };
  function path(e) {
    let t = cur?.town;
    if (!t) return [e.bx, e.by];
    if (!e.inside) {
      if (distance(e, e.gate) > 60) return [e.gate.x, e.gate.y];
      e.inside = true;
    }
    return [e.mid.x, e.mid.y];
  }
  const clockText = (ms) => Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  function hud() {
    quiet();
    if (local(cur)) {
      let w = wave(),
        n = foes().filter((e) => e.wave === w && infoHP(e) > 0).length;
      if (calm(cur)) return "⚔ 襲撃中　推奨 Lv." + cur.lv + "　あなたは狙われない　" + clockText(Math.max(0, cur.end - now()));
      return "⚔ 襲撃　第" + Math.min(w + 1, 3) + "波 / 3　残り " + n + "体　" + clockText(Math.max(0, cur.end - now()));
    }
    if (!unlocked()) return "";
    let q = running().find((v) => local(v) && v.lv <= P.lv + SAFE);
    return q ? "⚔ " + q.town.name.split(" ").pop() + "が襲撃されている　Lv." + q.lv + "　道案内 ›" : "";
  }
  return {
    tick, active, marching, felled, path, hud, running, ring: ring2, bellLeft, signal, unlocked, clockText,
    reset: () => {
      cur = null;
    },
    nearest: () =>
      cur
        ? foes()
            .filter((e) => alive(e))
            .sort((a, b) => distance(a, P) - distance(b, P))[0]
        : null,
    place: () => {
      let q = running().find((v) => fits(v)) || running().find((v) => v.lv <= P.lv + SAFE);
      return q ? unitsOf({ x: q.town.cx, z: q.town.cz }) : null;
    },
    calm,
    fits,
    upcoming: () => plan(Math.floor(now() / PERIOD) + 1),
    nextIn: () => PERIOD - (now() % PERIOD),
    plan,
    PERIOD,
  };
})();
