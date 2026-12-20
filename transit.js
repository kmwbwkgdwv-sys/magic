"use strict";
const Transit14 = (() => {
  let local = null,
    incoming = {},
    current = null,
    ring,
    seen = new Set(),
    locked = false;
  const notice = document.createElement("div");
  notice.id = "transit14";
  notice.hidden = true;
  $("hud").append(notice);
  const gate = (id) => Waygate.list().find((g) => g.town.id === id),
    ok = (d) => (d.to === "altar" ? P.echo9.claims.includes(1) : !!gate(d.to));
  const inside = (d) => P.d < 0 && P.hp > 0 && gate(d.from) && distance(P, gate(d.from)) <= 6 * U;
  const tagOf = (d) => d.sid + "#" + d.at;
  function start() {
    const ref = fb.query(fb.ref(db, rootRef + "warp"), fb.orderByChild("at"), fb.startAt(now() - 13000));
    unsubscribe.push(
      fb.onValue(
        ref,
        (s) => {
          incoming = s.val() || {};
        },
        (e) => toast(failed(e)),
      ),
    );
  }
  const send = (d) => fb.set(fb.ref(db, rootRef + "warp/" + uid), d);
  function begin(g, id, o) {
    const check = Routes146.quote(g,id,o?.t);
    if (Waygate.here()!==g || !check || o?.n!==check.n) return;
    if (locked || local || !g || !o || P.stones[o.t] < o.n || (online && !connected)) return;
    let d = {
      at: Math.floor(now()),
      from: g.town.id,
      to: id,
      pa: online ? Crew.id() : "",
      sid: online ? Party.id() : "local",
      go: false,
    };
    if (!ok(d)) return;
    local = { d, o };
    hide();
    sound("skill");
    burst(P, "#8ffaff", 23, 2);
    if (d.pa)
      send(d).catch(() => {
        if (local?.d === d) {
          local = null;
          toast("転移陣を同期できません");
        }
      });
  }
  function travel(d) {
    if (!inside(d) || !ok(d) || seen.has(tagOf(d))) return;
    seen.add(tagOf(d));
    current = null;
    notice.hidden = true;
    sound("clear");
    burst(P, "#99edff", 44, 3);
    if (d.to === "altar") moveTo(12, crypt.entry.x, crypt.entry.y, true);
    else {
      let g = gate(d.to),
        t = g.town,
        c = unitsOf({ x: t.cx, z: t.cz });
      moveTo(t.zone, g.x - zones[t.zone].x, g.y - zones[t.zone].y);
      hero.angle = cameraYaw = Math.round(Math.atan2(c.y - g.y, c.x - g.x) / (Math.PI / 2)) * (Math.PI / 2);
      Stride.init();
      visitTown();
    }
    burst(P, "#9ffaff", 60, 4);
    fx(P.x, P.y, 132, "#8debff");
    save();
  }
  function tick() {
    let n = now(),
      d = local?.d;
    if (local && !locked) {
      let o = local.o;
      const fresh = Routes146.quote(gate(d.from),d.to,o.t);
      if (!fresh || fresh.n !== o.n || !inside(d) || P.stones[o.t] < o.n || (d.pa && (!connected || Crew.id() !== d.pa)) || n - d.at > 15000) {
        if (d.pa && connected) send(null).catch(() => {});
        local = null;
        d = null;
        toast("転移を中止しました。魔石は消費されません");
      } else if (n >= d.at + 10000) {
        P.stones[o.t] -= o.n;
        if (d.pa) {
          locked = true;
          send({ ...d, go: true })
            .then(
              () => travel(d),
              () => {
                P.stones[o.t] += o.n;
                toast("転移に失敗しました");
              },
            )
            .finally(() => {
              local = null;
              locked = false;
            });
        } else {
          local = null;
          travel(d);
          return;
        }
      }
    }
    if (!local && online && connected && Crew.id() && P.d < 0) {
      for (let a of Crew.members()) {
        let e = incoming[a.uid];
        if (
          !e ||
          e.sid !== a.sid ||
          e.pa !== Crew.id() ||
          seen.has(tagOf(e)) ||
          n - e.at > 13500 ||
          !gate(e.from) ||
          !ok(e) ||
          distance(P, gate(e.from)) > 26 * U
        )
          continue;
        if (e.go && n >= e.at + 10000) {
          if (inside(e)) travel(e);
          else seen.add(tagOf(e));
          continue;
        }
        if (e.go || (a.d < 0 && distance(a, gate(e.from)) < 8 * U)) d = e;
      }
    }
    current = d;
    notice.hidden = !d;
    if (!d) return;
    const name = d.to === "altar" ? "星蝕の祭壇" : gate(d.to).town.name;
    let word =
      (inside(d) ? "✧ 同行範囲内" : "半径6mの陣へ") +
      "　" +
      name +
      "　" +
      Math.max(0, Math.ceil((d.at + 10000 - n) / 1000)) +
      " 秒";
    const route = d.from + "/" + d.to;
    if (notice.dataset.route !== route) {
      notice.innerHTML = Routes146.map(gate(d.from),Routes146.where(d.to),true) + "<span></span>";
      notice.dataset.route = route;
    }
    const caption = notice.lastElementChild;
    if (word !== caption.textContent) caption.textContent = word;
  }
  function draw() {
    if (ring) ring.visible = false;
    if (!current) return;
    if (!ring) {
      ring = group(scene);
      const glow = mat(0x80eeff, null, { emissive: 0x38dfff, emissiveIntensity: 1.4 });
      for (let r of [5.87, 6]) Sculpt.halo(ring, r === 6 ? glow : gold, 0, 0.23, 0, r, 0.035, 84).rotation.x = Math.PI / 2;
      for (let j = 0; j < 28; j++) {
        let a = (j * TAU) / 28;
        part(ring, gems, j % 2 ? glow : gold, 5.92 * cos(a), 0.3, 5.92 * sin(a), 0.082, 0.27, 0.082);
      }
    }
    ring.visible = true;
    ring.position.copy(point(gate(current.from)));
    let p = clamp((now() - current.at) / 10000, 0, 1);
    ring.rotation.y = clock * 0.00025 + p * p * 4;
    ring.children.forEach((o, i) => {
      if (i > 1) {
        o.position.y = 0.32 + ((i * 0.313 + p * 3) % 1) * (0.52 + p * p * 2.75);
        o.scale.y = 0.15 + 0.45 * p;
      }
    });
  }
  return { start, begin, draw, tick };
})();
