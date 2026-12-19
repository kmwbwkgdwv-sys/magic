"use strict";
const Community14 = (() => {
  let previous = "",
    scores = [],
    messages = [],
    lastChat = 0,
    seen = 0,
    ready14 = false;
  const button14 = document.createElement("button"),
    banner = document.createElement("div");
  button14.id = "chat14";
  button14.hidden = true;
  button14.onclick = () => show("chat14");
  banner.id = "feed14";
  banner.hidden = true;
  $("nav").prepend(button14);
  $("hud").append(banner);
  const ally = (a) => !!(a && Crew.id() && a.pa === Crew.id());
  const sanctuary = (p) => p.d < 0 && (!!inTown(wx(p.x), wz(p.y), 2) || Math.hypot(p.x - ox, p.y - oz) <= 55 * U);
  const hostile = (a) =>
    a && a.hp > 0 && P.hp > 0 && !ally(a) && a.d === P.d && distance(P, a) <= 32 * U && !sanctuary(a) && !sanctuary(P);
  const proxies = new Map(),
    hits = new Map(),
    sent = new Map();
  function targets() {
    if (!online || !connected || sanctuary(P)) return enemies;
    const nearby = activePeers()
      .filter(hostile)
      .map((a) => {
        let e = proxies.get(a.sid) || {};
        proxies.set(a.sid, e);
        return Object.assign(e, a, { pvp14: true, id: "p" + a.sid, r: 10, role: "player", kind: 0, mode: "idle" });
      });
    return nearby.length ? enemies.concat(nearby) : enemies;
  }
  function strike(e, power, magic) {
    if (
      !online ||
      !connected ||
      !hostile(e) ||
      !activePeers().some((a) => a.sid === e.sid && hostile(a)) ||
      (sent.get(e.sid) || 0) > now() - 100 ||
      !Combat.clearPath(P, e)
    )
      return 0;
    const value = clamp(Math.round((magic ? A.mag : A.atk) * power * 0.74), 1, 9999);
    hero.fight = 4;
    sent.set(e.sid, now());
    fb.set(fb.ref(db, rootRef + "hits/" + e.uid + "/" + uid), {
      sid: Party.id(),
      to: e.sid,
      d: P.d,
      value,
      at: fb.serverTimestamp(),
    }).catch((e) => toast(failed(e)));
    return 0;
  }
  function receive(s) {
    const h = s.val(),
      a = activePeers().find((p) => p.uid === s.key && p.sid === h?.sid);
    if (
      !h ||
      !hostile(a) ||
      Math.abs(now() - h.at) > 2500 ||
      h.d !== P.d ||
      h.to !== Party.id() ||
      (hits.get(h.sid) || 0) >= h.at - 85 ||
      !Combat.clearPath(a, P)
    )
      return;
    hits.set(h.sid, h.at);
    hero.fight = 4;
    if (["offer14", "deals14", "chat14"].includes(page)) hide();
    take(Math.min(h.value, Math.ceil(A.hp * 0.55)), { lv: a.lv, foe: true });
  }
  function publish() {
    if (!online || !P || !connected || !ready14) return;
    let record = {
      name: P.name,
      lv: P.lv,
      job: jobName(),
      gear: JSON.stringify(P.equip.map((g) => [g.name, g.rank, g.lv, Temper.broken(g)])),
    };
    const sig = JSON.stringify(record);
    if (sig === previous) return;
    previous = sig;
    fb.set(fb.ref(db, rootRef + "scores/" + uid), record).catch((e) => {
      previous = "";
      toast(failed(e));
    });
  }
  const log = () =>
    messages
      .slice()
      .reverse()
      .map(
        (v) =>
          "<div><time>" +
          new Date(v.at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" }) +
          "</time> <b>" +
          safeText(v.name) +
          "</b>　" +
          safeText(v.text) +
          "</div>",
      )
      .join("") || "このワールドに最初のひとことを。";
  function start() {
    ready14 = true;
    seen = now();
    publish();
    const ref = (k) => fb.ref(db, rootRef + k),
      watch = (q, fn, op = fb.onValue) => unsubscribe.push(op(q, fn, (e) => toast(failed(e))));
    watch(fb.query(ref("scores"), fb.orderByChild("lv"), fb.limitToLast(100)), (s) => {
      scores = [];
      s.forEach((v) => {
        scores.unshift({ ...v.val(), uid: v.key });
      });
      if (page === "ranking14") show(page, true);
    });
    watch(fb.query(ref("chat"), fb.orderByChild("at"), fb.limitToLast(30)), (s) => {
      messages = [];
      s.forEach((v) => {
        messages.push(v.val());
      });
      if (page === "chat14" && $("chatlog14")) {
        $("chatlog14").innerHTML = log();
        seen = now();
      }
    });
    for (let f of [fb.onChildAdded, fb.onChildChanged]) watch(ref("hits/" + uid), receive, f);
  }
  function hud() {
    if (!online || !ready14) return;
    if (!previous) publish();
    const muted = !!page || hero.fight > 0 || P.hp <= 0,
      last = messages.at(-1);
    button14.hidden = !!page;
    let caption = "チャット" + (last?.at > seen ? " •" : "") + (!muted && Exchange14.requests() ? "　交換 ●" : "");
    if (button14.textContent !== caption) button14.textContent = caption;
    banner.hidden = muted || !last || now() - last.at > 5500;
    if (!banner.hidden) banner.textContent = last.name + "　" + last.text;
  }
  Object.assign(headings, { social14: "冒険者広場", ranking14: "ワールドランキング", chat14: "ワールドチャット" });
  const nav = () =>
    '<div class="bag14">' +
    button("chat14", "チャット") +
    button("deals14", "交換" + (Exchange14.requests() ? " ●" : "")) +
    button("ranking14", "順位") +
    button("crew13", "パーティー") +
    "</div>";
  pages.social14 = () =>
    !online
      ? ""
      : nav() +
        '<div class="banner14">ワールド　' +
        safeText(room) +
        sub(
          "町と開始地点の半径55 mは安全地帯。外では他のパーティーやソロの冒険者と戦闘になります。仲間だけが地図に表示されます。",
        ) +
        "</div>" +
        button("sales14", "製法書の競売所", "wide gold");
  pages.ranking14 = () =>
    !online
      ? ""
      : nav() +
        "<p>Lv.順 ・同レベルは同順位 ・上位100人　／　名前を押して装備を確認</p>" +
        scores
          .map((s, i) => {
            let gear = [];
            try {
              gear = JSON.parse(s.gear);
            } catch {}
            return (
              '<details class="rank14"><summary><strong>' +
              String(scores.findIndex((t) => t.lv === s.lv) + 1).padStart(2, "0") +
              "</strong><b>" +
              safeText(s.name) +
              (s.uid === uid ? " （自分）" : "") +
              "</b><span>" +
              safeText(s.job) +
              "</span><em>Lv." +
              s.lv +
              '</em></summary><div class="ores14">' +
              slotNames
                .map((slot, j) => {
                  let g = gear?.[j];
                  return (
                    "<span>" +
                    slot +
                    '　<b style="color:' +
                    (colors[+g?.[1]] || "#fff") +
                    '">' +
                    safeText(g?.[0] || "―") +
                    "</b> Lv." +
                    safeText(g?.[2] || 1) +
                    (g?.[3] ? "（破損）" : "") +
                    "</span>"
                  );
                })
                .join("") +
              "</div></details>"
            );
          })
          .join("");
  pages.chat14 = () => {
    if (!online) return "";
    seen = now();
    return (
      nav() +
      '<div class="compose14"><input id="say14" maxlength="100" placeholder="ワールドに送信（個人情報・コードは書かない）" autocomplete="off">' +
      button("speak14", "送信", "gold") +
      '</div><div id="chatlog14">' +
      log() +
      "</div>"
    );
  };
  function speak() {
    const input = $("say14"),
      text = input?.value.trim();
    if (!online || !connected || !text) return;
    if (now() - lastChat < 1100) return toast("少し待ってから送信してください");
    if (/[A-HJ-NP-Z2-9]{40}/i.test(text.replace(/[-\s]/g, ""))) return toast("引き継ぎコードは送信できません");
    lastChat = now();
    input.value = "";
    fb.push(fb.ref(db, rootRef + "chat"), { sender: uid, name: P.name, text, at: fb.serverTimestamp() }).catch((e) => {
      input.value = text;
      toast(failed(e));
    });
  }
  deeds.speak14 = () => {
    speak();
    return true;
  };
  main.addEventListener("keydown", (e) => {
    if (e.target.id === "say14" && e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      speak();
    }
  });
  return { start, publish, hud, targets, strike, ally, sanctuary };
})();
