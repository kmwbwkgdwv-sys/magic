"use strict";
// 売り手と買い手が相手のキャラデータへ書き込むことはない。
// 予約品を個人セーブに記帳すると同時に共有レコードを遷移させる。
// 受領時は予約を消したセーブにだけ品物が増える。再接続時も同じ台帳を使う。
const Exchange14 = (() => {
  let records = {},
    pending = null,
    deadline = 0,
    choose = -1,
    listening = false;
  const esc = (s) => safeText(String(s ?? "").slice(0, 64)),
    own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const key = () =>
    online ? fb.push(fb.ref(db, rootRef + "deals")).key : Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const busy = () => !!pending,
    wait = () => pending || Promise.resolve();
  function label(type, k) {
    if (!/^[a-zA-Z0-9_-]{1,45}$/.test(k) || ["__proto__", "constructor", "prototype"].includes(k)) return "";
    switch (type) {
      case "goods":
        return own(goods, k) ? goods[k].name : "";
      case "mats":
        return /^\d$/.test(k) ? zones[k]?.mat : "";
      case "stones":
        return /^[0-5]$/.test(k) ? FieldCore.tiers[k]?.name : "";
      case "rec14":
        return own(Atelier14.recipes, k) ? "製法書・" + Atelier14.recipes[k].name : "";
      case "ore14":
        return own(Atelier14.materials, k) ? Atelier14.materials[k] : "";
    }
  }
  const int = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
  function check(b) {
    if (!b || !int(b.gold, 0, 99999999)) return false;
    const g = b.gear;
    if (g) {
      if (
        typeof g.name !== "string" ||
        /[<>&"'\x00-\x1f]/.test(g.name) ||
        g.name.length > 65 ||
        !int(g.slot, 0, 5) ||
        !int(g.rank, 0, 4) ||
        !int(g.lv, 1, 100) ||
        !(g.value > 0 && g.value < 100000) ||
        g.plain
      )
        return false;
      if (
        (!g.slot && !int(g.wt, 0, 9)) ||
        (g.set != null && !int(g.set, 0, setList.length - 1)) ||
        (g.sig != null && !int(g.sig, 0, signatures.length - 1)) ||
        (g.el != null && !int(g.el, 0, 8))
      )
        return false;
      if (
        g.a &&
        (!Array.isArray(g.a) ||
          g.a.length > 15 ||
          g.a.some((a) => !Array.isArray(a) || !/^[a-zA-Z0-9]+$/.test(a[0]) || !Number.isFinite(a[1])))
      )
        return false;
      if (
        Object.entries(g).some(
          ([k, v]) =>
            !/^[a-zA-Z0-9]+$/.test(k) ||
            k === "constructor" ||
            (k !== "a" && k !== "name" && typeof v !== "boolean" && !Number.isFinite(v)),
        )
      )
        return false;
    }
    if (b.item && (typeof b.item.k !== "string" || !label(b.item.t, b.item.k) || !int(b.item.n, 1, 999999))) return false;
    return !!(b.gold || g || b.item);
  }
  function parse(s) {
    try {
      let b = JSON.parse(s);
      return check(b) ? b : null;
    } catch {
      return null;
    }
  }
  function describe(b) {
    return !b
      ? "未設定"
      : [
          b.gear && "★" + (b.gear.rank + 1) + " " + esc(b.gear.name) + " Lv." + b.gear.lv + "　耐久" + Temper.left(b.gear),
          b.item && esc(label(b.item.t, b.item.k)) + " ×" + b.item.n,
          b.gold ? b.gold + " G" : "",
        ]
          .filter(Boolean)
          .join(" ＋ ");
  }
  function credit(b) {
    P.gold += b.gold;
    if (b.gear) P.items.push(b.gear);
    if (b.item) {
      let { t, k, n } = b.item;
      P[t][k] = (P[t][k] || 0) + n;
    }
  }
  function reserve(id, role, b) {
    if (
      !check(b) ||
      b.gold > P.gold ||
      (b.gear && !P.items.includes(b.gear)) ||
      (b.item && !(P[b.item.t][b.item.k] >= b.item.n)) ||
      P.hold14[id]
    )
      throw Error("所持品と数量を確認してください");
    P.gold -= b.gold;
    if (b.gear) P.items.splice(P.items.indexOf(b.gear), 1);
    if (b.item) P[b.item.t][b.item.k] -= b.item.n;
    P.hold14[id] = { role, b };
  }
  function refreshUI() {
    if (["deals14", "sales14", "drop14"].includes(page) && !["INPUT", "SELECT"].includes(document.activeElement?.tagName))
      show(page, true);
  }
  function write(id, d, role, b) {
    if (!connected || pending) return toast("取引の同期を待っています");
    try {
      if (role === "claim") P.hold14[id] = { role, b: null };
      else if (role) reserve(id, role, b);
    } catch (e) {
      return toast(e.message);
    }
    let data = { [rootRef + "deals/" + id]: d };
    if (role) data["chars/" + uid + "/" + room] = packSave();
    pending = Promise.resolve()
      .then(() => fb.update(fb.ref(db), data))
      .then(() => {
        records[id] = d;
        if (d.kind === "drop" && d.stage === "open") {
          hide();
          toast("足元に置きました。5分後に未回収品を返却します");
        } else if (page === "offer14") show("deals14");
      })
      .catch(() => {
        if (role) {
          if (b) credit(b);
          delete P.hold14[id];
        }
        toast("取引を更新できません。最新の内容をご確認ください");
      })
      .finally(() => {
        pending = null;
        settle();
        refreshUI();
        save();
      });
    return pending;
  }
  function settle() {
    if (pending || !P || !connected || !listening) return;
    let changed = false;
    for (const [id, h] of Object.entries(P.hold14)) {
      let d = records[id];
      if (!d) continue;
      const a = h.role === "a",
        win = d.winner === uid;
      let got = null;
      if (d.stage === "void" || (h.role === "bid" && !win)) got = h.b;
      else if (d.stage === "done") {
        if (d.kind === "swap") got = parse(a ? d.take : d.give);
        if (d.kind === "sale") got = a ? (d.bid ? { gold: d.bid } : h.b) : parse(d.give);
        if (d.kind === "drop" && win) got = parse(d.give);
      } else continue;
      if (got) {
        credit(got);
        toast("受取　" + describe(got));
      }
      delete P.hold14[id];
      changed = true;
    }
    if (changed) saveNow();
  }
  function start() {
    const recent = fb.query(fb.ref(db, rootRef + "deals"), fb.orderByChild("end"), fb.startAt(now() - 60000));
    unsubscribe.push(
      fb.onValue(
        recent,
        (s) => {
          for (let [id, d] of Object.entries(s.val() || {})) if (live(d) || records[id] || P.hold14[id]) records[id] = d;
          if (!listening)
            for (let id of Object.keys(P.hold14))
              if (!records[id])
                fb.get(fb.ref(db, rootRef + "deals/" + id)).then((x) => {
                  if (x.exists()) {
                    records[id] = x.val();
                    settle();
                  }
                });
          listening = true;
          settle();
          if (!pending && (page === "deals14" || (page === "sales14" && !$("sell14")?.value))) refreshUI();
        },
        (e) => toast(failed(e)),
      ),
    );
  }
  const live = (d) => d.stage !== "done" && d.stage !== "void";
  const mine = (d) => [d.a, d.b].includes(uid);
  function tick() {
    let t = now();
    if (t < deadline || pending) return;
    deadline = t + 800;
    if (!online) {
      for (let [id, d] of Object.entries(P.ground14))
        if (t >= d.end) {
          credit(parse(d.give));
          delete P.ground14[id];
          save();
        }
      return;
    }
    if (!connected) return;
    settle();
    for (let [id, d] of Object.entries(records)) {
      if (!live(d) && !P.hold14[id]) {
        delete records[id];
        continue;
      }
      if (t > d.end + (d.a === uid ? 200 : 1600) && live(d) && (mine(d) || P.hold14[id])) {
        write(id, { ...d, stage: d.kind === "sale" ? "done" : "void" });
        break;
      }
    }
  }
  const near = (a) => !!a && a.d === P.d && distance(P, a) < 10 * U;
  const buddy = (id) => activePeers().find((a) => a.uid === id);
  function create(kind, b, bid = 0, peer = "-") {
    let id = key(),
      t = Math.floor(now());
    if (!check(b)) return toast("出すもの・数量を確認してください");
    let d = {
      kind,
      a: online ? uid : "solo",
      an: P.name,
      b: peer,
      stage: kind === "swap" ? "invite" : "open",
      give: JSON.stringify(b),
      take: "",
      bid: 0,
      winner: "-",
      min: bid,
      at: t,
      end: t + { sale: 1800000, swap: 180000, drop: 300000 }[kind],
      x: kind === "drop" ? Math.round(P.x) : 0,
      y: kind === "drop" ? Math.round(P.y) : 0,
      d: kind === "drop" ? P.d : -1,
    };
    if (!online) {
      if (kind !== "drop") return;
      try {
        reserve(id, "a", b);
      } catch (e) {
        return toast(e.message);
      }
      delete P.hold14[id];
      P.ground14[id] = d;
      hide();
      save();
      return;
    }
    if (kind === "swap" && (hero.fight > 0 || !near(buddy(peer)))) return toast("戦闘を離れ、10 m 以内で申し込んでください");
    if (kind === "sale" && (!Temper.town() || !int(bid, 1, 99999999) || !b.item || b.item.t !== "rec14"))
      return toast("町で開始価格を指定してください");
    if (Object.keys(P.hold14).length >= 24) return toast("未決済の取引は24件までです");
    return write(id, d, "a", b);
  }
  function change(id, op, b) {
    let d = records[id];
    if (!online || !d || !live(d) || now() >= d.end) return toast("取引が終了しました。更新してください");
    let a = uid === d.a;
    if (op === "void" && mine(d) && !(d.kind === "sale" && d.bid)) return write(id, { ...d, stage: "void" });
    if (d.kind === "swap" && mine(d)) {
      if (hero.fight > 0 || !near(buddy(a ? d.b : d.a))) return toast("戦闘を離れ、10 m 以内で行ってください");
      if (!parse(d.give)) return;
      if (!a && d.stage === "invite" && op === "set" && check(b))
        return write(id, { ...d, take: JSON.stringify(b), stage: "review" }, "b", b);
      if (op === "ok" && parse(d.take) && d.stage === (a ? "review" : "accepted"))
        return write(id, { ...d, stage: a ? "accepted" : "done" });
    }
    if (
      d.kind === "sale" &&
      op === "bid" &&
      !a &&
      d.winner !== uid &&
      Temper.town() &&
      parse(d.give)?.item?.t === "rec14" &&
      int(b, Math.max(d.min, d.bid + 1), 99999999)
    ) {
      return write(id, { ...d, bid: b, winner: uid }, "bid", { gold: b });
    }
    toast("条件が変わりました。取引を更新してください");
  }
  const groundList = () =>
    Object.entries(online ? records : P.ground14).filter(
      ([, d]) => d.kind === "drop" && d.stage === "open" && d.d === P.d && now() < d.end && distance(P, d) < 30 * U,
    );
  const spots = () =>
    groundList().map(([id, d]) => ({ ...d, id, act: "pickup14", name: "拾う　" + describe(parse(d.give)), reach: 3 * U }));
  function pickup(id) {
    let d = groundList().find(([k]) => k === id)?.[1];
    if (!d || distance(P, d) > 3 * U || !parse(d.give)) return;
    if (parse(d.give).gear && P.items.length >= 60) return toast("装備の空きがありません");
    if (!online) {
      credit(parse(d.give));
      delete P.ground14[id];
      save();
      return toast("拾いました");
    }
    return write(id, { ...d, stage: "done", winner: uid }, d.a === uid ? null : "claim");
  }
  const pool = [];
  function draw() {
    let i = 0;
    for (let [, d] of groundList()
      .sort(([, a], [, b]) => distance(P, a) - distance(P, b))
      .slice(0, 20)) {
      let g = pool[i++];
      if (!g) {
        g = group(scene);
        pool.push(g);
        part(g, gems, mat(0xffda78, null, { emissive: 0xf49329, emissiveIntensity: 0.82 }), 0, 0.44, 0, 0.19, 0.32, 0.19);
        Sculpt.halo(g, gold, 0, 0.06, 0, 0.35, 0.023, 28).rotation.x = Math.PI / 2;
      }
      g.visible = true;
      g.position.copy(point(d));
      g.rotation.y = clock * 0.002;
      g.children[0].position.y = 0.48 + 0.07 * sin(clock * 0.004);
      if (distance(P, d) < 8 * U) tag(g.position, "◆ " + describe(parse(d.give)), "#ffde8c", 1.12, 13);
    }
    for (; i < pool.length; i++) pool[i].visible = false;
  }
  const requests = () => Object.values(records).some((d) => d.kind === "swap" && mine(d) && live(d) && now() < d.end);

  const form = (swap = false) => {
    const types = ["goods", "stones", "mats", "ore14", "rec14"];
    return (
      '<div class="form14"><label>装備<select id="eg14"><option value="-1">なし</option>' +
      P.items
        .map(
          (g, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === choose ? "selected" : "") +
            ">" +
            esc(g.name) +
            "　Lv." +
            g.lv +
            "　耐久" +
            Temper.left(g) +
            "</option>",
        )
        .join("") +
      '</select></label><label>アイテム<select id="ei14"><option value="">なし</option>' +
      types
        .map((t) =>
          Object.entries(P[t])
            .filter(([k, n]) => n > 0 && label(t, k))
            .map(([k, n]) => '<option value="' + t + ":" + k + '">' + esc(label(t, k)) + " ×" + n + "</option>")
            .join(""),
        )
        .join("") +
      '</select></label><label>個数<input id="count14" type="number" value="1" min="1" inputmode="numeric"></label>' +
      (swap
        ? "<label>ゴールド　所持 " + P.gold + ' G<input type="number" value="0" id="coins14" inputmode="numeric" min="0"></label>'
        : "") +
      "</div>"
    );
  };
  function read() {
    let gear = P.items[+$("eg14").value],
      gold = +($("coins14")?.value || 0),
      item;
    if ($("ei14").value) {
      let [t, k] = $("ei14").value.split(":");
      item = { t, k, n: +$("count14").value };
    }
    return { gear, gold, item };
  }
  let peer14 = "",
    reply = "";
  Object.assign(headings, {
    deals14: "近くの冒険者と交換",
    offer14: "交換に出すもの",
    drop14: "バッグ　/　地面に置く",
    sales14: "競売所　/　製法書",
  });
  const oldAu = pages.auction;
  pages.auction = () => (online ? button("sales14", "製法書のオークション", "wide gold") : "") + oldAu();
  townPages13.add("sales14");
  pages.drop14 = () =>
    "<p>装備を外してから選択してください。" +
    (online ? "近くにいる誰でも拾えます。" : "") +
    "5分間拾われなければ戻ります。</p>" +
    form() +
    button("leave14", "選択した品を足元に置く", "gold wide");
  pages.offer14 = () =>
    !online
      ? ""
      : "<p>交換相手　" +
        esc(buddy(peer14)?.name) +
        "　／　提示した品は決着まで預けます。</p>" +
        (reply ? sub("相手から　" + describe(parse(records[reply]?.give))) : "") +
        form(true) +
        button("send14", "内容を提示する（まだ交換しません）", "gold wide");
  pages.deals14 = () => {
    if (!online) return "";
    let trades = Object.entries(records).filter(([, d]) => d.kind === "swap" && mine(d) && live(d) && now() < d.end);
    return (
      "<p>10 m 以内・戦闘外で交換できます。1回に装備1点・アイテム1種類・ゴールドを組み合わせて提示できます。双方が提示した内容を固定し、申込者 → 相手の順で承認します。3分で自動返却。</p>" +
      trades
        .map(([id, d]) => {
          let a = d.a === uid,
            canOK = a ? d.stage === "review" : d.stage === "accepted";
          return row(
            "<b>" +
              esc(buddy(a ? d.b : d.a)?.name || "席を外しています") +
              "</b>" +
              sub(
                "渡す　" +
                  describe(parse(a ? d.give : d.take)) +
                  "<br>受取　" +
                  describe(parse(a ? d.take : d.give)) +
                  "<br>" +
                  { invite: "提示待ち", review: "申込者の承認待ち", accepted: "申込者 OK ・相手の承認待ち" }[d.stage],
              ),
            (!a && d.stage === "invite"
              ? button("offerTo14:" + d.a + ":" + id, "品を選ぶ", "gold")
              : canOK
                ? button("change14:" + id + ":ok", a ? "OK" : "OK・交換成立", "gold")
                : "") + button("change14:" + id + ":void", "取消"),
          );
        })
        .join("") +
      "<h3>近くの人</h3>" +
      (activePeers()
        .filter(near)
        .map((a) => row(esc(a.name) + "　Lv." + a.lv, button("offerTo14:" + a.uid, "申し込む", "gold", hero.fight > 0)))
        .join("") || "<p>周囲に冒険者がいません。</p>") +
      button("deals14", "更新", "wide")
    );
  };
  pages.sales14 = () => {
    if (!online) return "";
    let listed = Object.entries(records).filter(
      ([, d]) => d.kind === "sale" && live(d) && now() < d.end && parse(d.give)?.item?.t === "rec14",
    );
    return (
      "<p>30分間の入札制　／　所持 " +
      P.gold +
      ' G<br>入札中のGは預け入れとなり、上回る入札があると返却されます。入札後の取り消しはできません。</p><div class="form14"><label>出品する製法書<select id="sell14">' +
      Object.entries(P.rec14)
        .filter(([k, n]) => n > 0 && Atelier14.recipes[k])
        .map(([k, n]) => '<option value="' + k + '">' + esc(label("rec14", k)) + " ×" + n + "</option>")
        .join("") +
      '</select></label><label>開始価格<input type="number" id="price14" min="1" inputmode="numeric" value="100"></label></div>' +
      button("list14", "1冊を出品する", "gold wide") +
      (listed
        .map(([id, d]) =>
          row(
            "<b>" +
              describe(parse(d.give)) +
              "</b>" +
              sub(
                esc(d.an) +
                  "　残り " +
                  Math.ceil((d.end - now()) / 60000) +
                  "分　" +
                  (d.bid ? "現在 " + d.bid : "開始 " + d.min) +
                  " G",
              ),
            d.a === uid
              ? button("change14:" + id + ":void", "出品取消", "", !!d.bid)
              : d.winner === uid
                ? "最高入札者です"
                : '<input class="bid14" inputmode="numeric" type="number" id="bid' +
                  id +
                  '" value="' +
                  Math.max(d.min, d.bid + 1) +
                  '">' +
                  button("change14:" + id + ":bid", "入札", "gold"),
          ),
        )
        .join("") || "<p>現在、出品はありません。</p>") +
      button("sales14", "更新", "wide")
    );
  };
  Object.assign(deeds, {
    place14: (i,t,k) => {
      choose = i == null ? -1 : +i;
      show("drop14");
      if(t && $("ei14"))$("ei14").value=t+":"+k;
      return true;
    },
    leave14: () => {
      create("drop", read());
      return true;
    },
    offerTo14: (peer, id) => {
      choose = -1;
      peer14 = peer;
      reply = id;
      show("offer14");
      return true;
    },
    send14: () => {
      if (reply) change(reply, "set", read());
      else create("swap", read(), 0, peer14);
      return true;
    },
    list14: () => {
      create("sale", { gold: 0, item: { t: "rec14", k: $("sell14").value, n: 1 } }, +$("price14").value);
      return true;
    },
    change14: (id, k) => {
      change(id, k, +$("bid" + id)?.value);
      return true;
    },
  });
  return { start, tick, draw, spots, pickup, requests, busy, wait, create, change, check, records: () => records };
})();
