"use strict";
// 参加枠は固定。サーバーのルールが所有者と接続IDを照合して、同時入室を裁定する。
const Party = (() => {
  let seat = null,
    sid = "",
    claiming = 0,
    retry = 0,
    live = false,
    disposer = null,
    epoch = 0;
  const capacity = 8,
    lease = 45000;
  function occupied(a) {
    return a?.uid && a.at > now() - lease;
  }
  function position(p, active) {
    const h = active ? hero : null,
      s = h?.stride;
    const n = (x, q = 100) => Math.round((x || 0) * q) / q;
    // ワールドの広さを通信上の0〜48000に正規化。聖堂の座標系は従来通り。
    const scale = p.d < 0 ? 48000 / SPAN : 1;
    return {
      uid,
      sid,
      at: fb.serverTimestamp(),
      name: p.name,
      lv: p.lv,
      x: n(p.x * scale, 10),
      y: n(p.y * scale, 10),
      d: p.d,
      dir: h?.dir || 1,
      fit: Wardrobe.fitOf(p),
      sp: active ? Arcana.word.id : 0,
      sn: active ? Arcana.word.n : 0,
      sx: active ? Math.round(Arcana.word.x * scale) : 0,
      sy: active ? Math.round(Arcana.word.y * scale) : 0,
      mel: (h?.chant && skills[h.chant.id].el) || 0,
      rb: active ? Raid.signal() : "",
      job: jobs[p.jobs.at(-1)]?.type ?? -1,
      jid: p.jobs.at(-1) ?? -1,
      wt: Temper.active(p.equip[0])?.wt ?? 0,
      el: Temper.active(p.equip[0])?.el || 0,
      angle: n(h?.angle),
      body: n(s?.yaw ?? h?.angle),
      aim: n(cameraYaw),
      pitch: n(tilt),
      moving: !!h?.moving,
      jump: !!h?.jump,
      swing: !!h?.swing,
      z: n((h?.z || 0) / U),
      vy: n(s?.vy),
      vx: n((s?.ax || 0) / U),
      vz: n((s?.az || 0) / U),
      lean: n(s?.lean),
      duck: n(s?.duck),
      stance: !!s?.aim,
      kneel: n(s?.prep),
      roll: n(h?.dodge),
      clip: s?.clip || "idle",
      seq: s?.seq || 0,
      phase: n(s?.phase),
      life: n(s?.life),
      land: s?.land || 0,
      impact: n(s?.impact),
      wet: n(s?.wet),
      dust: n(s?.dust),
      mud: n(s?.mud),
      sweat: n(s?.sweat),
      ...(typeof Crew !== "undefined" ? Crew.fields(p) : { hp: 100, pa: "", iv: "", pt: "" }),
    };
  }
  function receive(v) {
    let others = {};
    for (let a of Object.values(v || {}))
      if (occupied(a) && a.uid !== uid) {
        const k = a.d < 0 ? SPAN / 48000 : 1;
        others[a.sid] = { ...a, x: a.x * k, y: a.y * k, sx: a.sx * k, sy: a.sy * k };
      }
    peers = others;
    peersAt = 0;
  }
  async function claim(profile, active = false) {
    const ticket = ++claiming;
    let seats = fb.ref(db, rootRef + "slots"),
      state = (await patience(fb.get(seats))).val() || {};
    sid ||= fb.push(seats).key;
    let options = Array.from({ length: capacity }, (_, i) => i);
    let mine = options.find((i) => occupied(state[i]) && state[i].uid === uid);
    if (mine != null && state[mine].sid !== sid) throw { code: "world/duplicate" };
    let choices = mine != null ? [mine] : options.filter((i) => !occupied(state[i]));
    let denied;
    for (let index of choices) {
      if (ticket !== claiming) throw { code: "network/timeout" };
      let ref = fb.child(seats, String(index)),
        bye = fb.onDisconnect(ref);
      try {
        await patience(bye.set({ out: sid }));
        if (ticket !== claiming) {
          bye.cancel().catch(() => {});
          throw { code: "network/timeout" };
        }
        await patience(fb.set(ref, position(profile, active)));
        if (ticket !== claiming) {
          fb.set(ref, { out: sid }).catch(() => {});
          throw { code: "network/timeout" };
        }
        seat = playerRef = ref;
        disposer = bye;
        connected = true;
        return;
      } catch (e) {
        if (e.code === "network/timeout") {
          fb.set(ref, { out: sid }).catch(() => {});
          throw e;
        }
        bye.cancel().catch(() => {});
        denied = e;
      }
    }
    if (denied) {
      let latest = (await patience(fb.get(seats))).val() || {};
      if (options.some((i) => !occupied(latest[i]))) throw denied;
    }
    throw { code: "world/full" };
  }
  function connection(up) {
    live = !!up;
    clearTimeout(retry);
    if (!up) {
      connected = false;
      claiming++;
      return;
    }
    if (connected || !P || exiting) return;
    const id = epoch;
    claim(P, true)
      .then(() => {
        if (id === epoch) sendPosition(true);
      })
      .catch((e) => {
        if (id !== epoch || !live || exiting) return;
        toast(failed(e));
        retry = setTimeout(() => connection(true), 4500);
      });
  }
  function lost() {
    if (!connected || exiting) return;
    connected = false;
    if (live) connection(true);
  }
  async function release() {
    clearTimeout(retry);
    epoch++;
    claiming++;
    live = false;
    if (seat) {
      await fb.set(seat, { out: sid });
      disposer?.cancel().catch(() => {});
    }
    seat = playerRef = null;
    connected = false;
    sid = "";
    peers = {};
  }
  // 直近のスナップショットを約110ms遅らせ、角度は短い方向へ補間する。
  function sample(g, a) {
    let list = (g.frames ??= []);
    if (list.length && (distance(a, list.at(-1)) > 260 || list.at(-1).d !== a.d || a.at - list.at(-1).at > 550)) list.length = 0;
    if (!list.length || a.at > list.at(-1).at) list.push(a);
    else if (a.at === list.at(-1).at) list[list.length - 1] = a;
    let time = now() - 110;
    while (list.length > 2 && list[1].at <= time) list.shift();
    let u = list[0],
      v = list[1] || u,
      k = clamp((time - u.at) / Math.max(1, v.at - u.at), 0, 1),
      m = { ...(k < 0.5 ? u : v) };
    for (let key of ["x", "y", "z", "vy", "vx", "vz", "duck", "lean", "roll", "kneel", "pitch"]) m[key] = lerp(u[key], v[key], k);
    for (let key of ["aim", "angle", "body"]) m[key] = lerpAngle(u[key], v[key], k);
    if (u.seq === v.seq) m.phase = lerp(u.phase, v.phase, k);
    let extra = clamp((time - v.at) / 1000, 0, 0.085);
    m.x += v.vx * U * extra;
    m.y += v.vz * U * extra;
    if (m.life) m.phase = clamp(m.phase + Math.max(0, time - v.at) / 1000 / m.life, 0, 1);
    return m;
  }
  return { position, claim, receive, connection, lost, release, sample, id: () => sid };
})();
