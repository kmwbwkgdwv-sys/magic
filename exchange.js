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
      // v14.7: 魔導書と外縁の印も取引できる。
      case "tomes":
        return own(tomes, k) ? "魔導書・" + tomes[k].name : "";
      case "tokens12":
        return /^[0-7]$/.test(k) && rims12[k] ? rims12[k].name + "の印" : "";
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
    // v14.7: 転職の書も競売所で売れる。{ l: 系統, k: 書の鍵 }
    if (b.book && (!int(b.book.l, 0, lines.length - 1) || typeof b.book.k !== "string" || !/^[a-z0-9]{1,12}$/.test(b.book.k))) return false;
    return !!(b.gold || g || b.item || b.book);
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
          b.book && esc(bookName(lines[b.book.l])),
          b.gold ? b.gold + " G" : "",
        ]
          .filter(Boolean)
          .join(" ＋ ");
  }
  function credit(b) {
    P.gold += b.gold || 0;
    if (b.gear) P.items.push(b.gear);
    if (b.book) {
      const l = lines[b.book.l];
      // ワールドに1冊の書は二重に増やさない。
      if (l && (l.rank < 2 || !localCopy1564(l.id))) P.books.push({ l: l.id, k: b.book.k });
      if (l && !P.known.includes(l.id)) P.known.push(l.id);
    }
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
      (b.book && !P.books.some((x) => x.k === b.book.k && x.l === b.book.l && localBook1564(x))) ||
      P.hold14[id]
    )
      throw Error("所持品と数量を確認してください");
    P.gold -= b.gold;
    if (b.book) P.books.splice(P.books.findIndex((x) => x.k === b.book.k && x.l === b.book.l), 1);
    if (b.gear) P.items.splice(P.items.indexOf(b.gear), 1);
    if (b.item) P[b.item.t][b.item.k] -= b.item.n;
    P.hold14[id] = { role, b };
  }
  function refreshUI() {
    if (["deals14", "sales14", "drop14", "market146"].includes(page) && !["INPUT", "SELECT"].includes(document.activeElement?.tagName))
      show(page, true);
  }
  function write(id, d, role, b, extra = null) {
    if (!connected || pending) return toast("取引の同期を待っています");
    try {
      if (role === "claim") P.hold14[id] = { role, b: null };
      else if (role) reserve(id, role, b);
    } catch (e) {
      return toast(e.message);
    }
    let data = { [rootRef + "deals/" + id]: d, ...(extra || {}) };
    // 参加中のルームとは別に、冒険者の元の保存先を取引と同時に更新する。
    pending = Promise.resolve(saving)
      .then(() => {
        if (!Travel1564.active()||!connected||exiting)throw Error("session");
        if (role) data[Travel1564.path()]=packSave();
        return fb.update(fb.ref(db),data);
      })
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
        // v14.7: 即決の出品。売り手は代金を、買い手は品物を受け取る。
        if (d.kind === "fixed") got = a ? { gold: d.bid } : win ? parse(d.give) : h.b;
      } else continue;
      if (got) {
        credit(got);
        toast("受取　" + describe(got));
        // 戻ってきた「ワールドに1冊の書」は台帳を手元の状態に戻す。
        if (got.book && lines[got.book.l]?.rank >= 2 && registry["b" + got.book.l]?.s === "sale" && registry["b" + got.book.l]?.uid === uid)
          setLine(got.book.l, "held", isMine).catch(console.warn);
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
          if (!pending && (page === "deals14" || page === "market146" || (page === "sales14" && !$("sell14")?.value))) refreshUI();
        },
        (e) => toast(failed(e)),
      ),
    );
  }
  const live = (d) => d.stage !== "done" && d.stage !== "void";
  // 取消・期限切れでは、出品中だった「ワールドに1冊の書」の台帳を手元に戻す。
  function voidExtra(d) {
    const book = d.a === uid && d.kind === "fixed" ? parse(d.give)?.book : null;
    if (!book || lines[book.l]?.rank < 2 || registry["b" + book.l]?.uid !== uid) return null;
    return { [rootRef + "books/b" + book.l]: { s: "held", uid, name: P.name, at: Math.floor(now()) } };
  }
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
        write(id, { ...d, stage: d.kind === "sale" ? "done" : "void" }, null, null, d.kind === "sale" ? null : voidExtra(d));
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
      end: t + { sale: 1800000, swap: 180000, drop: 300000, fixed: 259200000 }[kind],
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
    // v14.7: 即決の出品はどこからでも。品物だけを出し、値段は1〜9999万9999 G。
    if (kind === "fixed" && (!connected || !int(bid, 1, 99999999) || b.gold || !(b.gear || b.item || b.book)))
      return toast("品物と値段（1 G 以上）を指定してください");
    if (Object.keys(P.hold14).length >= 24) return toast("未決済の取引は24件までです");
    // ワールドに1冊の書は、出品と同時に台帳を「競売所に出品中」にする。
    const rare = b.book && lines[b.book.l]?.rank >= 2;
    if (rare && (kind !== "fixed" || registry["b" + b.book.l]?.uid !== uid)) return toast("この書は出品できません");
    return write(id, d, "a", b, rare ? { [rootRef + "books/b" + b.book.l]: { s: "sale", uid, name: P.name, at: Math.floor(now()), a: id } } : null);
  }
  function change(id, op, b) {
    let d = records[id];
    if (!online || !d || !live(d) || now() >= d.end) return toast("取引が終了しました。更新してください");
    let a = uid === d.a;
    if (op === "void" && mine(d) && !(d.kind === "sale" && d.bid)) return write(id, { ...d, stage: "void" }, null, null, voidExtra(d));
    if (d.kind === "swap" && mine(d)) {
      if (hero.fight > 0 || !near(buddy(a ? d.b : d.a))) return toast("戦闘を離れ、10 m 以内で行ってください");
      if (!parse(d.give)) return;
      if (!a && d.stage === "invite" && op === "set" && check(b))
        return write(id, { ...d, take: JSON.stringify(b), stage: "review" }, "b", b);
      if (op === "ok" && parse(d.take) && d.stage === (a ? "review" : "accepted"))
        return write(id, { ...d, stage: a ? "accepted" : "done" });
    }
    // v14.7: 即決の購入。代金を預けて、出品の記録と自分のセーブを同時に書き換える。
    if (d.kind === "fixed" && op === "buy") {
      if (a) return toast("自分の出品は買えません");
      if (d.stage !== "open") return toast("この品はもう売れました");
      if (P.gold < d.min) return toast("ゴールドが足りません");
      if (parse(d.give)?.gear && P.items.length >= BAG_MAX) return toast("鞄の装備がいっぱいです");
      const book = parse(d.give)?.book,
        rare = book && lines[book.l]?.rank >= 2;
      if (rare && localCopy1564(book.l)) return toast("同じ書をすでに持っています");
      return write(
        id,
        { ...d, stage: "done", winner: uid, bid: d.min },
        "buy",
        { gold: d.min },
        rare ? { [rootRef + "books/b" + book.l]: { s: "held", uid, name: P.name, at: Math.floor(now()) } } : null,
      );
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
    if (parse(d.give).gear && P.items.length >= BAG_MAX) return toast("装備の空きがありません");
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
    const types = ["goods", "stones", "mats", "ore14", "rec14", "tomes", "tokens12"];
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
      '<p class="worth146" id="worth14">' + estimate() + "</p>" +
      (swap
        ? "<label>ゴールド　所持 " + P.gold + ' G<input type="number" value="0" id="coins14" inputmode="numeric" min="0"></label>'
        : "") +
      "</div>"
    );
  };
  // v14.6: 選んだ品の相場をその場で表示する。
  function estimate() {
    try {
      const b = $("eg14") ? read() : { gear: P.items[choose] };
      const v = Market146.bundle({ ...b, gold: 0 });
      return v ? "選んだ品の相場　" + Market146.range(v) : "品を選ぶと相場の目安が出ます。";
    } catch {
      return "";
    }
  }
  main.addEventListener("change", (e) => {
    if (!["eg14", "ei14", "count14"].includes(e.target.id) || !$("worth14")) return;
    $("worth14").textContent = estimate();
    if ($("price146")) {
      try {
        const v = Market146.bundle({ ...read(), gold: 0 });
        $("price146").placeholder = v ? "目安 " + v.toLocaleString("ja-JP") + " G" : "相場を参考に";
      } catch {}
    }
  });
  main.addEventListener("input", (e) => {
    if (e.target.id === "count14" && $("worth14")) $("worth14").textContent = estimate();
  });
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
  // v14.7: 入札式のオークション（転職の書・製法書）はなくし、競売所（値段を決めて出品）だけにした。
  // 以前に出品された入札は、これまでどおり期限が来ると自動で精算される。
  pages.auction = () => pages.market146();
  // v14.7: 即決の出品（マルチ専用）。どこからでも、装備も道具も素材も、好きな値段で72時間出品できる。
  // 買い手は代金を預けて出品の記録を「売れた」にし、同じ書き込みで自分のセーブも保存する。
  // 売り手は記録を見て代金を受け取る。取消・期限切れの品は売り手に戻る。
  let mtab = "browse",
    mfilter = "all",
    msel = { browse: "", sell: "", mine: "" },
    sure = "",
    qty = 1;
  const fmtG = (n) => Math.round(n).toLocaleString("ja-JP") + " G";
  const shortG = (n) => (n >= 10000 ? (n >= 100000 ? Math.round(n / 10000) : Math.round(n / 1000) / 10) + "万" : Math.round(n).toLocaleString("ja-JP")) + " G";
  const leftTime = (ms) => {
    const h = Math.floor(ms / 3600000),
      m = Math.ceil((ms % 3600000) / 60000);
    return h ? "残り " + h + "時間" : "残り " + m + "分";
  };
  // 品物の絵と名前と色。
  function look(b) {
    if (b.gear) return { art: Artwork.gear(b.gear), name: b.gear.name + (b.gear.plus ? " ＋" + b.gear.plus : ""), tone: colors[b.gear.rank], kind: "gear" };
    if (b.book) {
      const l = lines[b.book.l];
      return { art: Artwork.book(l), name: bookName(l), tone: ranks[l.rank].color, kind: "book" };
    }
    const { t, k } = b.item,
      name = label(t, k);
    const art =
      t === "goods"
        ? Artwork.item(goods[k])
        : t === "stones"
          ? Forge.icon(+k)
          : t === "mats"
            ? Artwork.mat(+k)
            : t === "ore14"
              ? Pack141.oreArt(+k)
              : t === "tomes"
                ? tomeIcon(tomes[k])
                : t === "rec14"
                  ? Artwork.recipe(Atelier14.recipes[k])
                  : t === "tokens12" ? Artwork.seal(+k)
                  : Artwork.coin;
    const tone = t === "goods" ? goods[k].color : t === "stones" ? FieldCore.tiers[k].color : t === "tomes" ? tomeRanks[tomes[k].rank].color : "#b0e1d3";
    return { art, name, tone, kind: "item" };
  }
  // 1マス。絵・名前・値段（または個数）。
  function cell(key, b, note, on, flag = "") {
    const v = look(b),
      n = b.item ? b.item.n : 0;
    return (
      '<button type="button" class="cell141 mk146' +
      (on ? " picked141" : "") +
      (b.gear ? " it13 r" + b.gear.rank : "") +
      '" style="--accent:' +
      v.tone +
      '" data-do="m146pick:' +
      key +
      '" title="' +
      esc(v.name) +
      '"><span class="pic141">' +
      v.art +
      (flag ? '<em class="flag141">' + flag + "</em>" : "") +
      (n > 1 ? '<em class="count146">×' + n + "</em>" : "") +
      '</span><span class="label141">' +
      esc(v.name) +
      '</span><span class="amount141">' +
      note +
      "</span></button>"
    );
  }
  // 鞄の中で出品できる品。
  function stock146() {
    const out = [];
    P.items.forEach((g, i) => out.push({ key: "g" + i, b: { gold: 0, gear: g } }));
    for (const t of ["goods", "stones", "mats", "ore14", "rec14", "tomes", "tokens12"])
      for (const [k, n] of Object.entries(P[t] || {})) if (n > 0 && label(t, k)) out.push({ key: "t" + t + "." + k, b: { gold: 0, item: { t, k, n } } });
    for (const x of P.books) if(localBook1564(x))out.push({ key: "b" + x.k, b: { gold: 0, book: { l: x.l, k: x.k } } });
    return out;
  }
  const kindOf = (b) => (b.gear ? "gear" : b.book ? "book" : "item");
  const grid6 = (cells, empty) =>
    '<div class="pack-grid c6" style="--cols:6">' +
    (cells.join("") || '<div class="blank141">' + empty + "</div>") +
    '<div aria-hidden="true" class="empty141"></div>'.repeat((6 - (cells.length % 6)) % 6) +
    "</div>";
  function detail(b) {
    if (b.gear) return '<div class="gearinfo141">' + gearCard(b.gear, true) + "</div>";
    if (b.book) {
      const l = lines[b.book.l];
      return (
        '<div class="gearinfo141">' +
        rankChip(l.rank) +
        "<br>" +
        l.steps.map((i) => jobs[i].name).join(" → ") +
        "<br>" +
        weaponNames[l.type] +
        "　固有特性　" +
        l.trait +
        (l.rank >= 2 ? "<br><b>ワールドに1冊だけの書</b>" : "") +
        "</div>"
      );
    }
    return "";
  }
  headings.market146 = "競売所";
  pages.market146 = () => {
    if (!online)
      return "<p>競売所は、同じワールドの冒険者どうしで品物を売り買いする場所なので、マルチプレイ専用です。</p><p>転職の書はバッグの「転職の書」から道具屋の値段で売ることもできます。</p>";
    try {
      return market();
    } catch (e) {
      Guard.note(e, "market146");
      return "<p>競売所を開けませんでした。×で閉じてください。</p>";
    }
  };
  function market() {
    const t = now(),
      open = Object.entries(records).filter(([, d]) => d.kind === "fixed" && d.stage === "open" && t < d.end && parse(d.give)),
      mine2 = open.filter(([, d]) => d.a === uid),
      others = open.filter(([, d]) => d.a !== uid);
    const tabs =
      [
        ["browse", "買う " + others.length],
        ["sell", "出品する"],
        ["mine", "自分の出品 " + mine2.length],
      ]
        .map(([k, n]) => button("m146tab:" + k, n, mtab === k ? "chosen" : ""))
        .join("");
    const filters = (list) =>
      [
        ["all", "すべて"],
        ["gear", "装備"],
        ["item", "道具・素材"],
        ["book", "転職の書"],
      ]
        .map(([k, n]) => button("m146filter:" + k, n, mfilter === k ? "chosen" : ""))
        .join("");
    const keep = (b) => mfilter === "all" || kindOf(b) === mfilter;
    let cells = [],
      side = "",
      bar = "";
    if (mtab === "sell") {
      const list = stock146().filter((x) => keep(x.b));
      let pick = list.find((x) => x.key === msel.sell) || list[0];
      msel.sell = pick?.key || "";
      cells = list.map((x) => cell(x.key, x.b, x.b.gear ? "Lv." + x.b.gear.lv : x.b.item ? "×" + x.b.item.n : rankName146(x.b.book.l), x === pick));
      bar = "<b>鞄 " + list.length + " 品</b>" + '<span class="tip141">選んで値段を決めて出品（72時間）</span>';
      if (pick) {
        const b = pick.b,
          max = b.item ? b.item.n : 1;
        qty = clamp(qty, 1, max);
        const sale = b.item ? { gold: 0, item: { ...b.item, n: qty } } : b;
        const v = Market146.bundle(sale);
        side =
          '<div class="text141"><div class="headline141">' +
          look(b).art +
          "<div><strong>" +
          esc(look(b).name) +
          "</strong><small>" +
          (b.item ? "所持 " + max + " 個" : b.gear ? "Lv." + b.gear.lv : "") +
          "</small></div></div>" +
          (b.item
            ? '<div class="qty145">' +
              button("m146qty:-1", "−", "", qty <= 1) +
              "<b>" +
              qty +
              "</b>" +
              button("m146qty:1", "＋", "", qty >= max) +
              button("m146qty:max", "全数", "", qty >= max) +
              "</div>"
            : "") +
          '<div class="fact141"><span>相場の目安</span><strong>' +
          (v ? Market146.range(v) : "—") +
          "</strong></div>" +
          '<label class="price146">値段（G）<input type="number" id="price146" min="1" max="99999999" inputmode="numeric" placeholder="' +
          (v ? "目安 " + v.toLocaleString("ja-JP") : "値段") +
          '"></label>' +
          '<p class="story141">出品すると品は鞄から預かります。取り消すと鞄に戻り、売れるとゴールドだけが届きます。</p>' +
          detail(b) +
          "</div>" +
          '<div class="act141">' +
          button("list146", "72時間 出品する", "gold") +
          "</div>";
      } else side = '<div class="text141"><p class="story141">出品できる品がありません。</p></div>';
    } else {
      const list = (mtab === "mine" ? mine2 : others).filter(([, d]) => keep(parse(d.give))).sort(([, a], [, b]) => b.at - a.at);
      let pick = list.find(([id]) => id === msel[mtab]) || list[0];
      msel[mtab] = pick?.[0] || "";
      cells = list.map(([id, d]) => {
        const b = parse(d.give);
        let flag = "";
        if (b.gear && mtab === "browse") {
          const diff = fitScore(b.gear) - fitScore(P.equip[b.gear.slot]);
          flag = !wearable(b.gear) ? "×" : diff >= 0.5 ? "▲" : "";
        }
        return cell(id, b, shortG(d.min), pick && pick[0] === id, flag);
      });
      bar =
        "<b>" +
        list.length +
        " 品</b>" +
        '<span class="tip141">' +
        (mtab === "mine" ? "売れると代金が自動で届きます" : "▲ は今の装備より強い　× は今は装備できない") +
        "</span>";
      if (pick) {
        const [id, d] = pick,
          b = parse(d.give);
        side =
          '<div class="text141"><div class="headline141">' +
          look(b).art +
          "<div><strong>" +
          esc(look(b).name) +
          (b.item && b.item.n > 1 ? " ×" + b.item.n : "") +
          "</strong><small>出品 " +
          esc(d.an) +
          "　" +
          leftTime(d.end - t) +
          "</small></div></div>" +
          '<div class="fact141"><span>値段</span><strong>' +
          fmtG(d.min) +
          "</strong></div>" +
          '<div class="fact141"><span>相場の目安</span><strong>' +
          Market146.range(Market146.bundle(b)) +
          "</strong></div>" +
          detail(b) +
          "</div>" +
          '<div class="act141">' +
          (mtab === "mine"
            ? button("change14:" + id + ":void", "出品を取り消す（鞄に戻す）")
            : button(
                "buy146:" + id,
                P.gold < d.min ? "ゴールドが足りない" : sure === id ? "もう一度押して " + fmtG(d.min) + " で購入" : fmtG(d.min) + " で買う",
                "gold",
                P.gold < d.min,
              )) +
          "</div>";
      } else side = '<div class="text141"><p class="story141">' + (mtab === "mine" ? "出品中の品はありません。「出品する」から出品できます。" : "いま買える品はありません。") + "</p></div>";
    }
    return (
      '<div class="pack141 store142in market146"><div class="top141"><div class="tabs141">' +
      tabs +
      '</div><span class="gold141">' +
      Artwork.coin +
      Math.round(P.gold).toLocaleString("ja-JP") +
      ' G</span></div><div class="body141"><div class="list141"><div class="bar141 filter146">' +
      filters() +
      "</div><div class=\"bar141\">" +
      bar +
      "</div>" +
      grid6(cells, mtab === "sell" ? "鞄に品物がありません。" : "品物がありません。") +
      '</div><section class="side141" aria-live="polite">' +
      side +
      "</section></div></div>"
    );
  }
  const rankName146 = (l) => ranks[lines[l].rank].name;
  function selected146() {
    return stock146().find((x) => x.key === msel.sell);
  }
  Object.assign(deeds, {
    m146tab: (k) => {
      mtab = ["browse", "sell", "mine"].includes(k) ? k : "browse";
      sure = "";
      qty = 1;
      show("market146", true);
      return true;
    },
    m146filter: (k) => {
      mfilter = ["all", "gear", "item", "book"].includes(k) ? k : "all";
      sure = "";
      show("market146", true);
      return true;
    },
    m146pick: (key) => {
      if (msel[mtab] !== key) qty = 1;
      msel[mtab] = key;
      sure = "";
      show("market146", true);
      return true;
    },
    m146qty: (n) => {
      const x = selected146(),
        max = x?.b.item?.n || 1;
      qty = n === "max" ? max : clamp(qty + +n, 1, max);
      const price = $("price146")?.value;
      show("market146", true);
      if (price && $("price146")) $("price146").value = price;
      return true;
    },
    buy146: (id) => {
      if (sure !== id) {
        sure = id;
        show("market146", true);
        return true;
      }
      sure = "";
      change(id, "buy");
      return true;
    },
    list146: () => {
      const x = selected146(),
        price = Math.floor(+$("price146")?.value || 0);
      if (!x) return toast("出品する品を選んでください"), true;
      if (!(price >= 1)) return toast("値段を入れてください"), true;
      const b = x.b.item ? { gold: 0, item: { ...x.b.item, n: clamp(qty, 1, x.b.item.n) } } : x.b;
      const before = Object.keys(P.hold14).length,
        done = create("fixed", b, price);
      if (done)
        Promise.resolve(done).then(() => {
          if (Object.keys(P.hold14).length <= before) return;
          toast("出品しました　" + describe(b) + "　" + fmtG(price));
          mtab = "mine";
          qty = 1;
          if (page === "market146") show("market146", true);
        });
      return true;
    },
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
  // 競売所を開く（転職の書の画面から「競売所に出品」など）。
  function openMarket(tab = "browse", key = "") {
    mtab = tab;
    if (key) msel[tab] = key;
    qty = 1;
    sure = "";
    show("market146");
  }
  return { start, tick, draw, spots, pickup, requests, busy, wait, create, change, check, openMarket, records: () => records };
})();
