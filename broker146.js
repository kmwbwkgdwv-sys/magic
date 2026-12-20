"use strict";
// v14.6: 取引の相場（Market146）と、王都の情報屋（Broker146）。
// 情報料はマルチプレイでは nekojita という冒険者に届く（Tips146）。
const Market146 = (() => {
  const fmt = (n) => Math.round(n).toLocaleString("ja-JP");
  // 見やすい数に丸める（上2桁）。
  function round(n) {
    if (!(n > 0)) return 0;
    if (n < 1000) return Math.max(10, Math.round(n / 10) * 10);
    const p = 10 ** (Math.floor(Math.log10(n)) - 1);
    return Math.round(n / p) * p;
  }
  // 装備はレア度・性能・追加効果・強化・専用武器で決まる価値（worth146）の6割が目安。
  const gear = (g) => (!g || g.plain ? 1 : round(worth146(g) * 0.6));
  // 転職の書。ユニークとレジェンダリーはワールドに1冊しかないので、とても高い。
  const book = (line) => round([4000, 25000, 250000, 1500000][line?.rank ?? 0]);
  function unit(t, k) {
    switch (t) {
      case "goods":
        return goods[k] ? goods[k].base * 3.125 * 0.8 : 0;
      case "stones":
        return (FieldCore.tiers[k]?.price || 0) * 1.6;
      case "mats":
      case "ore14":
        return (Atelier14.offer(t, +k) || 0) * 1.6;
      case "rec14":
        return (Atelier14.recipes[k]?.cost || 0) * 0.6;
      case "tomes":
        return tomes[k] ? tomeRanks[tomes[k].rank].sell * 2.5 : 0;
      case "tokens12":
        return 1500;
    }
    return 0;
  }
  const item = (t, k, n = 1) => round(unit(t, k) * n);
  // 交換の中身（装備1点・アイテム1種類・ゴールド）全体の目安。
  function bundle(b) {
    if (!b) return 0;
    return (b.gear ? gear(b.gear) : 0) + (b.item ? item(b.item.t, b.item.k, b.item.n) : 0) + (b.book ? book(lines[b.book.l]) : 0) + (b.gold || 0);
  }
  const range = (v) => "約 " + fmt(round(v * 0.75)) + "〜" + fmt(round(v * 1.3)) + " G";
  const note = (b) => (b && (b.gear || b.item || b.book) ? '<small class="worth146">相場 約 ' + fmt(bundle(b)) + " G</small>" : "");
  return { gear, book, item, bundle, range, note, round, fmt };
})();

// 情報料の受け渡し。払った側は先に保存してから台帳へ書く（失敗しても次の接続で送り直す）。
// 受け取る側（nekojita）は、先に自分の金貨を保存してから台帳に「受取済み」を書く。
const Tips146 = (() => {
  const payee = "nekojita";
  let busy = false,
    timer = 0,
    token = "";
  const ref = (p) => fb.ref(db, p);
  const ready = () => online && connected && fb && db && uid && P;
  const key = () => fb.push(ref("tips146")).key;
  function pay(amount, topic) {
    if (!online) return;
    P.owed146 = P.owed146 || {};
    P.owed146[key()] = { a: amount, t: topic };
  }
  async function send() {
    const list = Object.entries(P.owed146 || {});
    for (const [id, o] of list) {
      try {
        await patience(
          fb.set(ref("tips146/" + id), {
            from: uid,
            name: P.name,
            amount: o.a,
            topic: String(o.t).slice(0, 24),
            room: String(room).slice(0, 18),
            c: 0,
            at: fb.serverTimestamp(),
          }),
          12000,
        );
        delete P.owed146[id];
      } catch (e) {
        // すでに書けている（前回の送信が届いていた）なら完了扱い。
        try {
          const v = (await patience(fb.get(ref("tips146/" + id)), 12000)).val();
          if (v && v.from === uid) delete P.owed146[id];
        } catch {}
      }
    }
    if (list.length) await saveNow();
  }
  async function settle(id, a, k) {
    try {
      await patience(fb.update(ref("tips146/" + id), { c: 1, cb: k }), 12000);
      return true;
    } catch {
      try {
        const v = (await patience(fb.get(ref("tips146/" + id)), 12000)).val();
        if (v && v.c === 1) return v.cb === k;
        if (v && v.c === 0) return null; // まだ受け取れていない。あとで再試行
        return false;
      } catch {
        return null;
      }
    }
  }
  async function claim() {
    if (P.name !== payee) return;
    if (!token) token = Math.random().toString(36).slice(2, 12);
    let who = (await patience(fb.get(ref("payee146")), 12000)).val();
    if (!who && playerRef) {
      try {
        await patience(fb.set(ref("payee146"), { uid, name: payee, room, slot: String(playerRef.key), at: fb.serverTimestamp() }), 12000);
        who = { uid };
      } catch {}
    }
    if (who?.uid !== uid) return;
    P.claim146 = P.claim146 || {};
    // 前回の途中で止まった受け取りを先に確かめる。
    for (const [id, c] of Object.entries(P.claim146)) {
      const r = await settle(id, c.a, c.k);
      if (r === null) continue;
      if (!r) P.gold -= c.a;
      delete P.claim146[id];
      await saveNow();
    }
    const q = fb.query(ref("tips146"), fb.orderByChild("c"), fb.equalTo(0), fb.limitToFirst(40));
    const snap = (await patience(fb.get(q), 12000)).val() || {};
    let got = 0,
      n = 0;
    for (const [id, t] of Object.entries(snap)) {
      if (!t || t.c !== 0 || P.claim146[id] || !(t.amount >= 1000 && t.amount <= 50000)) continue;
      P.claim146[id] = { a: t.amount, k: token };
      P.gold += t.amount;
      if ((await saveNow()) === false) {
        P.gold -= t.amount;
        delete P.claim146[id];
        break;
      }
      const r = await settle(id, t.amount, token);
      if (r === null) continue;
      if (r) {
        got += t.amount;
        n++;
        P.tipLog146 = [{ n: String(t.name || "").slice(0, 12), a: t.amount, t: String(t.topic || ""), at: now() }, ...(P.tipLog146 || [])].slice(0, 20);
      } else P.gold -= t.amount;
      delete P.claim146[id];
      await saveNow();
    }
    if (got) {
      toast("情報料 " + n + "件　" + Market146.fmt(got) + " G が届きました", Artwork.coin);
      sound("coin");
      updateHUD();
    }
  }
  async function tick() {
    if (busy || !ready()) return;
    busy = true;
    try {
      if (Object.keys(P.owed146 || {}).length) await send();
      if (P.name === payee) await claim();
    } catch (e) {
      console.warn("tips146", e);
    } finally {
      busy = false;
    }
  }
  function start() {
    if (timer) return;
    timer = setInterval(tick, 45000);
    setTimeout(tick, 6000);
  }
  return { pay, tick, start, payee };
})();
Tips146.start();

const Broker146 = (() => {
  const fmt = Market146.fmt;
  const st = { tab: "sig", pick: "", sure: "" };
  const tabs = [
    ["sig", "専用武器"],
    ["line", "転職の書の職業"],
    ["path", "職業の道"],
    ["quest", "隠し依頼"],
  ];
  const rankName = (r) => ranks[r]?.name || "";
  const tomeLabel = (k) => (typeof k === "number" ? tomeRanks[k].name + "の魔導書（ランダム）" : "「" + (tomes[k]?.name || skills[k]?.name || k) + "」の書");
  const owner = (l) => (l.rank >= 2 ? ownerOf(l.id) : null);
  // 隠し依頼の手がかり。
  const quests = {
    h1: "王都アストリアの西の路地にいる黒猫に、焼き肉を持った状態で話しかける（焼き肉は狼系の魔物がよく落とし、道具屋や食堂でも買える）。焼き肉を1つ渡すと始まり、西の城壁ぎわ → 王城の裏の順に調べれば完了。",
    h2: "はじまりの村ミルテの湖の石段の先（湖のほとり）を調べると声が聞こえる。霞の湿地の水魔を6体倒し、石段に戻れば完了。",
    h3: "各地の星灯台を8つすべて灯したあと、王都の噴水の星に触れる。天空の果ての守護像を3体倒して火種を集め、噴水に返せば完了。",
    h4: "頭・胴・膝・靴を旅立ちの初期装備のまま（武器と護符は自由）、王都の老剣士ガレに話しかける。薄着のまま部族の長を3体倒し、ガレに報告すれば完了。",
    h5: "見切り（敵の攻撃に合わせた弾き）を通算20回決めたあと、王都の老剣士ガレに話しかける。さらに見切りを10回決めてガレに報告すれば完了。",
    h6: "魔法系の職で、詠唱の要る魔法を通算20回成功させたあと、王都の宮廷魔導士イゾルデに話しかける。さらに15回成功させて報告すれば完了。",
    h7: "就いた職の経歴点（職の段階とレア度で増える）を20点以上ためて、王都の大聖堂の司教オルドに話しかける。ミルテの巫女セレネ → セレスティアの神官ミカエル → ルナリアの神職シオン → 司教オルドの順に会えば完了。",
    h8: "ステラの墓守ヴェスナの依頼「名を失った騎士」を終えたあと、星骸の町ステラの名前のない墓標を調べる。星骸の地下牢で星喰いの巨人を倒し、墓標に戻れば完了。",
    h9: "伝説（★5）の武器を装備して、鍛冶の町ボルカノの鍛冶頭ドルガンに話しかける。溶岩石を12個届け、溶岩ゴーレムを3体倒して心石を集め、ドルガンに渡せば完了。",
    h10: "町への襲撃を通算5回退けたあと、王都の騎士団長アルベルトに話しかける。もう1度襲撃を退けて報告すれば完了。",
  };
  function questReward(q) {
    const g = q.gain || {},
      out = [];
    if (g.g) out.push(fmt(g.g) + " G");
    for (const k of [].concat(g.tome ?? [])) out.push(tomeLabel(k));
    if (g.sig) out.push("専用武器（今の職に専用武器があれば必ずそれ。なければどれか1本）");
    if (g.gear) out.push(grades[g.gear[1]] + "の" + slotNames[g.gear[0]]);
    if (g.seals) out.push("外縁の印 ×" + g.seals);
    if (g.signature12) out.push("外縁シリーズの伝説の護符");
    return out.join("・");
  }
  const sigRank = (s) => (s.job !== undefined ? jobs[s.job].rank : lines[s.line].rank);
  const sigTier = (s) => (s.job !== undefined ? jobs[s.job].tier : 2);
  // 情報料。ノーマルの基本職業で5000 G、レジェンダリーなどは最大5万 G。
  function cost(id) {
    const k = id[0],
      n = +id.slice(1);
    if (k === "s") return clamp(5000 + sigRank(signatures[n]) * 12000 + sigTier(signatures[n]) * 3000, 5000, 50000);
    if (k === "l") return [5000, 12000, 25000, 50000][lines[n].rank];
    if (k === "p") return 5000;
    if (k === "q") return clamp(5000 + (Saga.find(id.slice(1))?.lv || 20) * 200, 5000, 50000);
    return 50000;
  }
  const hidden = () => tales.filter((q) => q.type === "hidden");
  function topics(tab) {
    if (tab === "sig") return signatures.map((s) => ({ id: "s" + s.id, name: s.name, rank: sigRank(s), sub: s.who + "専用" }));
    if (tab === "line") return lines.map((l) => ({ id: "l" + l.id, name: bookName(l), rank: l.rank, sub: rankName(l.rank) }));
    if (tab === "path") return paths.map((p, t) => ({ id: "p" + t, name: p[0] + "の道", rank: 0, sub: weaponNames[t] || "" }));
    return hidden().map((q) => ({ id: "q" + q.id, name: q.name, rank: 0, sub: "Lv." + q.lv + "〜" }));
  }
  // 誰かが持っていて今は手に入らない書は、無料で「誰が持っているか」を教える。
  function freeNote(id) {
    if (id[0] !== "l") return "";
    const l = lines[+id.slice(1)],
      o = owner(l);
    if (!o) return "";
    const who = o.uid === uid ? "あなた" : safeText(o.name || "だれか");
    const what = { held: "手元に持っている", listed: "競売所に出品している", sale: "競売所に出品している", used: "その職に就いている" }[o.s] || "持っている";
    return "この書はワールドに1冊だけ。いまは " + who + " が" + what + "。ほかの者が手に入れることはできない。" + (o.s === "listed" || o.s === "sale" ? "競売所で買えば手に入る。" : o.uid === uid ? "" : "持ち主が転職して手放せば、また誰かの手に渡る。");
  }
  // 公開されている概要（払う前でも見える）。
  function brief(id) {
    const k = id[0],
      n = +id.slice(1);
    if (k === "s") {
      const s = signatures[n];
      return safeText(s.text || "") + "<br>" + weaponNames[s.wt] + " ・ " + (elements[s.el] || "無") + "属性 ・ 装備できるのは「" + safeText(s.who) + "」";
    }
    if (k === "l") {
      const l = lines[n];
      return rankName(l.rank) + "の職業 ・ " + weaponNames[l.type] + "<br>固有特性　" + safeText(l.trait);
    }
    if (k === "p") return "基本職「" + paths[n][0] + "」から始まる職業の道。";
    const q = Saga.find(id.slice(1));
    return q ? "隠し依頼 ・ 目安 Lv." + q.lv + "〜" : "";
  }
  // 払ったあとに聞ける、入手方法の細かい話。
  function detail(id) {
    const k = id[0],
      n = +id.slice(1);
    if (k === "s") {
      const s = signatures[n],
        line = s.job === undefined;
      return [
        "装備できるのは「" + s.who + "」" + (line ? "の系統の職すべて" : "と、そこから続く職") + "。性能は持ち主の職に合わせて最大限に引き出される。",
        "入手方法は次のとおり。専用武器が見つかるとき、今の職（またはその系統）に専用武器があれば、半分の確率でその武器になる。だから「" + s.who + "」に就いてから探すのが近道。",
        "・Lv.50 以上の魔物：ごくまれ（1体あたり約0.012%。幸運の効果で上がる）",
        "・Lv.55 以上の聖堂のボス：宝箱とは別に 2.5%（深淵のボスは 8%）",
        "・Lv.50 以上の町を襲撃から守ったときの報酬：3%",
        "・隠し依頼「八つの灯」「千の顔」「三代先の炎」の報酬：今の職に専用武器があれば必ずそれ",
        line && lines[s.line].rank > 1 ? "・この武器は持ち主と一緒にレベルが上がる。" : "・拾ったときのレベルは Lv.30〜80（魔物のレベルに合わせる）。",
        "・競売や冒険者どうしの交換で譲ってもらうこともできる（相場 " + Market146.range(Market146.gear(signature(n, 60))) + "）。",
      ].join("<br>");
    }
    if (k === "l") {
      const l = lines[n],
        p = [32, 50, 15, 3][l.rank],
        pa = [0, 75, 20, 5][l.rank],
        count = lines.filter((x) => x.rank === l.rank).length;
      return [
        "職の段階　" + l.steps.map((i, t) => jobs[i].name + "（Lv." + lineLevels[t] + "）").join(" → "),
        "この職には「" + rankName(l.rank) + "」の転職の書で就く。書を使うと今の職から切り替わる" + (l.rank === 3 ? "（レジェンダリーは Lv.1 からやり直し）" : "") + "。",
        "転職の書が手に入る場所：",
        "・フィールドの魔物：群れの長 0.3%・巨体 0.4%・狼の長 0.1%・ほかの魔物 0.02%（幸運で上がる）。出た書のうち" + rankName(l.rank) + "は " + p + "%。",
        "・聖堂のボスの宝箱（深淵以外）：1.2% で書。" + rankName(l.rank) + "は " + p + "%。",
        pa ? "・深淵のボスの宝箱：必ず書が出る。" + rankName(l.rank) + "は " + pa + "%。" : "・深淵のボスの宝箱からは出ない。",
        "・同じ「" + rankName(l.rank) + "」の書は " + count + " 種類あり、" + (l.rank >= 2 ? "まだ誰も持っていないものの中から" : "その中から") + "選ばれる。",
        l.rank >= 2 ? "・ユニーク以上の書はワールドに1冊だけ。持ち主が転職して手放すと、また見つかるようになる。" : "・何度でも見つかる。",
        "・競売所で買うこともできる（相場 " + Market146.range(Market146.book(l)) + "）。",
      ].join("<br>");
    }
    if (k === "p") {
      const t = n,
        tree = [];
      let row = jobs.filter((j) => j.line === undefined && j.type === t && j.tier === 0);
      for (let tier = 0; tier < 4 && row.length; tier++) {
        tree.push(
          ["基本職（Lv." + levels[0] + "）", "2次職（Lv." + levels[1] + "）", "3次職（Lv." + levels[2] + "）", "英雄職（Lv." + levels[3] + "）"][tier] +
            "　" +
            row.map((j) => j.name + (j.rank ? "【" + rankName(j.rank) + "】" : "")).join("・"),
        );
        row = row.flatMap((j) => (children[j.id] || []).map((c) => jobs[c]).filter((c) => c.line === undefined));
      }
      return [
        "転職の神殿（ミルテの巫女セレネ・セレスティアの神官ミカエル・ルナリアの神職シオン・王都の司教オルド）で、決まったレベルに達すると次の職に進める。",
        ...tree,
        "3次職のうち【レア】の職は、決まった2次職からだけ選べる。レアの職から続く英雄職もレアになる。",
        "書で就く職（ユニーク・レジェンダリーなど）は、この道とは別に「転職の書」で就く。",
      ].join("<br>");
    }
    const q = Saga.find(id.slice(1));
    if (!q) return "";
    const npc = q.npc ? folkById[q.npc] : null,
      before = (q.after || []).map((a) => Saga.find(a)).filter(Boolean);
    return [
      "目安 Lv." + q.lv + " 以上。" + (npc ? npc.town.name + "の" + npc.name + "が持ちかける。" : ""),
      before.length ? "先に終えておく依頼　" + before.map((b) => "「" + b.name + "」" + (b.npc && folkById[b.npc] ? "（" + folkById[b.npc].town.name + "の" + folkById[b.npc].name + "）" : "")).join("・") : "",
      quests[q.id] || (q.found ? "始め方　決まった場所で「" + q.found + "」。" : ""),
      q.clue ? "手がかり　" + q.clue : "",
      quests[q.id] ? "" : "やること　" + (q.steps || []).map((x, i) => i + 1 + ". " + (x.t || "")).join("　"),
      "報酬　" + questReward(q),
    ]
      .filter(Boolean)
      .join("<br>");
  }
  const bought = (id) => (P.hints146 || []).includes(id);
  function side(id) {
    const t = topics(st.tab).find((v) => v.id === id);
    if (!t) return '<div class="text141"><p class="story141">知りたいことを選んでくれ。</p></div>';
    const free = freeNote(id),
      price = cost(id),
      have = bought(id);
    let body = '<div class="text141"><strong class="title146">' + safeText(t.name) + "</strong>" + '<p class="story141">' + brief(id) + "</p>";
    if (free) body += '<p class="free146">' + free + "</p>";
    if (have) body += '<div class="hint146">' + detail(id) + "</div>";
    else if (!free)
      body +=
        '<div class="fact141"><span>情報料</span><strong>' +
        fmt(price) +
        " G</strong></div>" +
        '<p class="story141">払った情報料は' +
        (online ? "、情報の元締め「" + Tips146.payee + "」に届けられる。" : "情報屋のものになる（マルチプレイでは「" + Tips146.payee + "」に届く）。") +
        "</p>";
    body += "</div>";
    let act = "";
    if (!have && !free)
      act =
        st.sure === id
          ? button("buyinfo146:" + id, "もう一度押して " + fmt(price) + " G 払う", "gold", P.gold < price) + button("info146pick:" + id, "やめる")
          : button("buyinfo146:" + id, P.gold < price ? "ゴールドが足りない" : "情報を買う " + fmt(price) + " G", "gold", P.gold < price);
    return body + (act ? '<div class="act141">' + act + "</div>" : "");
  }
  function draw() {
    P.hints146 = P.hints146 || [];
    const list = topics(st.tab);
    if (!list.find((v) => v.id === st.pick)) st.pick = list[0]?.id || "";
    const rows = list
      .map((v) => {
        const free = freeNote(v.id),
          mark = bought(v.id) ? "聞いた" : free ? "無料" : fmt(cost(v.id)) + " G";
        return (
          '<button type="button" class="row146' +
          (v.id === st.pick ? " picked141" : "") +
          (bought(v.id) ? " have146" : "") +
          '" data-do="info146pick:' +
          v.id +
          '" style="--accent:' +
          (ranks[v.rank]?.color || "#dfe7f0") +
          '"><span class="n146">' +
          safeText(v.name) +
          '</span><span class="m146"><small>' +
          safeText(v.sub) +
          "</small><em>" +
          mark +
          "</em></span></button>"
        );
      })
      .join("");
    const log =
      P.name === Tips146.payee && P.tipLog146?.length
        ? '<div class="log146"><b>届いた情報料</b>' + P.tipLog146.slice(0, 5).map((x) => "<span>" + safeText(x.n) + "　" + fmt(x.a) + " G</span>").join("") + "</div>"
        : "";
    return (
      '<div class="pack141 store142in broker146"><div class="top141"><div class="tabs141">' +
      tabs.map(([k, name]) => button("info146tab:" + k, name, k === st.tab ? "chosen" : "")).join("") +
      '</div><span class="gold141">' +
      Artwork.coin +
      fmt(P.gold) +
      ' G</span></div><div class="body141"><div class="list141"><div class="bar141"><span>' +
      list.length +
      " 件 ・ 聞いた情報 " +
      P.hints146.length +
      ' 件</span><span class="tip141">元から知られている話で分からないときに</span></div><div class="grid146">' +
      rows +
      "</div>" +
      log +
      '</div><section class="side141" aria-live="polite">' +
      side(st.pick) +
      "</section></div></div>"
    );
  }
  let paying = false;
  async function buy(id) {
    const t = topics(id[0] === "s" ? "sig" : id[0] === "l" ? "line" : id[0] === "p" ? "path" : "quest").find((v) => v.id === id);
    if (!t || bought(id) || freeNote(id) || paying) return;
    const price = cost(id);
    if (st.sure !== id) {
      st.sure = id;
      show("info146", true);
      return;
    }
    st.sure = "";
    if (P.gold < price) return toast("ゴールドが足りません");
    if (online && !connected) return toast("再接続してから買ってください");
    paying = true;
    try {
      P.gold -= price;
      P.hints146 = [...new Set([...(P.hints146 || []), id])];
      Tips146.pay(price, id);
      sound("coin");
      updateHUD();
      if (online) {
        if ((await saveNow()) === false) {
          // 保存できなかったら、払う前に戻す。
          P.gold += price;
          P.hints146 = P.hints146.filter((x) => x !== id);
          for (const [k, o] of Object.entries(P.owed146 || {})) if (o.t === id) delete P.owed146[k];
          toast("保存できなかったので取り消しました");
        } else Tips146.tick();
      } else save();
    } finally {
      paying = false;
      if (page === "info146") show("info146", true);
    }
  }
  const guard = (fn) =>
    function (...a) {
      if (!Vendors145.valid("info146")) {
        toast("情報屋に話しかけてください");
        return true;
      }
      fn(...a);
      return true;
    };
  headings.info146 = "怪しげな情報屋";
  pages.info146 = draw;
  Object.assign(deeds, {
    info146tab: guard((k) => {
      if (tabs.some(([t]) => t === k)) st.tab = k;
      st.sure = "";
      show("info146", true);
    }),
    info146pick: guard((id) => {
      st.pick = id;
      st.sure = "";
      show("info146", true);
    }),
    buyinfo146: guard((id) => {
      buy(id);
    }),
  });
  if (typeof townPages13 !== "undefined") townPages13.add("info146");
  return { draw, cost, detail, freeNote, topics };
})();
