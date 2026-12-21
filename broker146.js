"use strict";
// v14.6: 取引の相場（Market146）と、王都の情報屋（Broker146）。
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
        if(t==="ore14" && Harvest156.exclusive(k)) return Harvest156.items[k].value;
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

const Broker146 = (() => {
  const fmt = Market146.fmt;
  const st = { tab: "line", pick: "", sure: "" };
  // v15.1: 専用武器の話はしない（職の試練は、その職に就いた人にだけ知らされる）。
  const tabs = [
    ["line", "隠し職業の書"],
    ["path", "職業の道（無料）"],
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
    if (g.book !== undefined) out.push(bookName(lines[g.book]));
    if (g.gear) out.push(grades[g.gear[1]] + "の" + slotNames[g.gear[0]]);
    if (g.seals) out.push("外縁の印 ×" + g.seals);
    if (g.signature12) out.push("外縁シリーズの伝説の護符");
    return out.join("・");
  }
  // 基本職の転職ルートは無料。隠し職業と隠し依頼の情報料は従来どおり。
  function cost(id) {
    const k = id[0],
      n = +id.slice(1);
    if (k === "l") return [5000, 12000, 25000, 50000][lines[n].rank];
    if (k === "p") return 0;
    if (k === "q") return clamp(5000 + (Saga.find(id.slice(1))?.lv || 20) * 200, 5000, 50000);
    return 50000;
  }
  // 書の依頼（j0〜j31）は「隠し職業の書」のほうで話す。
  const hidden = () => tales.filter((q) => q.type === "hidden" && q.book === undefined);
  const bookQuest = (id) => bookQuests151.find((q) => q.book === id);
  function topics(tab) {
    if (tab === "line") return lines.map((l) => ({ id: "l" + l.id, name: bookName(l), rank: l.rank, sub: rankName(l.rank) }));
    if (tab === "path") return paths.map((p, t) => ({ id: "p" + t, name: p[0] + "の道", rank: 0, sub: weaponNames[t] || "" }));
    return hidden().map((q) => ({ id: "q" + q.id, name: q.name, rank: 0, sub: "Lv." + q.lv + "〜" }));
  }
  // ワールドに1冊しかない書を誰かが持っているときは、隠し依頼はもう誰かがクリアしている。無料で教える。
  function freeNote(id) {
    if (id[0] !== "l") return "";
    const l = lines[+id.slice(1)],
      o = owner(l);
    if (!o) return "";
    const who = o.uid === uid ? "あなた" : safeText(o.name || "だれか");
    const what = { held: "手元に持っている", listed: "競売所に出品している", sale: "競売所に出品している", used: "その職に就いている" }[o.s] || "持っている";
    return "この書の隠し依頼は、もう誰かがクリアしている。書はワールドに1冊だけで、いまは " + who + " が" + what + "。そのあいだは依頼も始まらない。" + (o.s === "listed" || o.s === "sale" ? "競売所で買えば手に入る。" : o.uid === uid ? "" : "持ち主が転職して書を手放せば、また依頼が始められるようになる。") + "（この話はただで教えよう）";
  }
  // 公開されている概要（払う前でも見える）。
  function brief(id) {
    const k = id[0],
      n = +id.slice(1);
    if (k === "l") {
      const l = lines[n];
      return rankName(l.rank) + "の職業 ・ " + weaponNames[l.type] + "<br>固有特性　" + safeText(l.trait) + "<br>書は魔物からは出ない。この職だけの隠し依頼で手に入る。";
    }
    if (k === "p") return "基本職「" + paths[n][0] + "」から始まる職業の道。";
    const q = Saga.find(id.slice(1));
    return q ? "隠し依頼 ・ 目安 Lv." + q.lv + "〜" : "";
  }
  // 払ったあとに聞ける、入手方法の細かい話。
  function detail(id) {
    const k = id[0],
      n = +id.slice(1);
    if (k === "l") {
      const l = lines[n],
        q = bookQuest(n),
        steps = (q?.steps || []).map((x, i) => i + 1 + ". " + safeText(x.t || "")).join("<br>　");
      if(q?.mentor){
        const m=q.mentor;
        return [
          '<b>伝承者　'+safeText(m.person)+'</b>',
          '居場所　'+safeText(Mentors155.route(q.at))+'。地図の上が北。14m以内で姿が見え、約3m以内で話せる。',
          '周辺の魔物の目安　Lv.'+zones[q.at[1]].lv+'。受注に必要なレベルはない。',
          '<b>会話の条件</b>　'+safeText(m.rule),
          '現在　'+safeText(m.progress())+'。条件は最初の会話だけで判定。受注後は依頼帳から追跡できる。',
          '<b>依頼「'+q.name+'」</b>　受注後の手順',
          ...q.steps.map((st,i)=>safeText(Mentors155.instruction(st,i))),
          '報告すると'+bookName(l)+'を入手。転職の神殿で使用できる。'+(P.done[q.id]?'この依頼は達成済み。':''),
          'ワールドに1冊。誰かが所持中・出品中・就職中なら開始できない。先を越した場合は補償金が出る。書が戻れば再挑戦できる。',
          '職の段階　'+l.steps.map((j,t)=>jobs[j].name+"（Lv."+lineLevels[t]+"）").join(" → "),
          'レベルは保持。前の職の技は引き継ぎ対象を除き忘れ、使ったSPは戻る。'
        ].join("<br>");
      }
      return [
        "職の段階　" + l.steps.map((i, t) => jobs[i].name + "（Lv." + lineLevels[t] + "）").join(" → "),
        "この職の転職の書は、魔物や宝箱からは出ない。隠し依頼「" + safeText(q?.name || "") + "」を終えた人だけが受け取れる。目安 Lv." + (q?.lv || 1) + " 以上。",
        "始まる条件　" + safeText(q?.hint || ""),
        q?.npc?"依頼人　"+safeText(folkById[q.npc].town.name+" ・ "+folkById[q.npc].name):"",
        q?.cond?"あなたの状況　"+(P.lv<q.lv?"Lv."+q.lv+"から受注可能":P.done[q.id]?"達成済み":P.tasks[q.id]?"進行中":P.qual151?.[q.id]||q.cond()?"条件達成":"条件未達成"):"",
        "やること<br>　" + steps,
        l.rank >= 2
          ? "・この書はワールドに1冊だけ。誰かが持っているあいだは依頼が始まらず、途中まで進めていても先に誰かが書を手にすれば受け取れない（そのときはお詫びのゴールドが出て、書が世界に還ればもう一度挑める）。"
          : "・この書は1人1冊ずつ受け取れる。依頼は1人1回だけ。",
        q?.at ? "場所　"+safeText(Mentors155.route(q.at)) : "",
        "・書を使うと、レベルはそのまま今の職から切り替わる。前の職で覚えた技は忘れ、使ったSPは戻る。Lvが5上がるたびのレア度ぶんの能力値は、それまでのレベルのぶんもまとめてもらえる。",
        "・競売所で買うこともできる（相場 " + Market146.range(Market146.book(l)) + "）。",
        q && P.done[q.id] ? "・あなたはもう、この依頼を終えている。" : "",
      ]
        .filter(Boolean)
        .join("<br>");
    }
    if (k === "p") {
      // 実際の転職可否と同じ親子関係を使い、別の分岐から届かない職を混ぜない。
      const base = jobs.find(j => j.type === n && j.line === undefined && j.tier === 0);
      const next = j => children[j.id].map(i => jobs[i]).filter(c => c.line === undefined);
      const tag = j => '<span class="' + (j.rank ? "rare1563 " : "") + (P.jobs.includes(j.id) ? "mine1563" : "") + '">' + safeText(j.name) + '</span>';
      return '<div class="tree1563"><div class="root1563">Lv.' + levels[0] + '　' + tag(base) + '</div>' +
        next(base).map(second => '<section><b>Lv.' + levels[1] + '　' + tag(second) + '</b>' +
          '<div class="step1563"><small>Lv.' + levels[2] + '　3次職</small><small>Lv.' + levels[3] + '　英雄職</small></div>' +
          next(second).map(third => '<div class="step1563"><strong>' + tag(third) + '</strong><div>' +
            next(third).map(tag).join('') + '</div></div>').join('') + '</section>').join('') +
        '<p>青字はレア職。選んだ3次職の右にある英雄職へ進めます。</p>' +
        '<p>転職の神殿は王都、ミルテ、セレスティア、ルナリアにあります。隠し職業に就くには転職の書が必要です。</p></div>';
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
    if (price === 0) return body + detail(id) + "</div>";
    if (free) body += '<p class="free146">' + free + "</p>";
    if (have) body += '<div class="hint146">' + detail(id) + "</div>";
    else if (!free)
      body +=
        '<div class="fact141"><span>情報料</span><strong>' +
        fmt(price) +
        " G</strong></div>";
    body += "</div>";
    const target=id[0]==="l"&&have&&bookQuest(+id.slice(1));
    let act=target?.at?button("mentorPin155:"+id,target.mentor?"伝承者の位置にピンを立てる":"隠し地点にピンを立てる","gold"):"";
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
          mark = !cost(v.id) ? "無料" : bought(v.id) ? "聞いた" : free ? "無料" : fmt(cost(v.id)) + " G";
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
    return (
      '<div class="pack141 store142in broker146"><div class="top141"><div class="tabs141">' +
      tabs.map(([k, name]) => button("info146tab:" + k, name, k === st.tab ? "chosen" : "")).join("") +
      '</div><span class="gold141">' +
      Artwork.coin +
      fmt(P.gold) +
      ' G</span></div><div class="body141"><div class="list141"><div class="bar141"><span>' +
      list.length +
      (st.tab === "path" ? " 系統 ・ すべて無料" : " 件 ・ 聞いた情報 " + P.hints146.filter(id=>id[0]!=="p").length + " 件") +
      '</span><span class="tip141">' + (st.tab === "path" ? "進みたい職を選んで分岐を確認" : "知りたい情報を選んでください") + '</span></div><div class="grid146">' +
      rows +
      "</div>" +
      '</div><section class="side141" aria-live="polite">' +
      side(st.pick) +
      "</section></div></div>"
    );
  }
  function redraw(reset = false) {
    const prior = reset ? 0 : main.querySelector(".grid146")?.scrollTop || 0;
    show("info146", true);
    const grid = main.querySelector(".grid146");
    if(grid) grid.scrollTop = prior;
  }
  let paying = false;
  async function buy(id) {
    const t = topics(id[0] === "l" ? "line" : id[0] === "p" ? "path" : "quest").find((v) => v.id === id);
    if (!t || !cost(id) || bought(id) || freeNote(id) || paying) return;
    const price = cost(id);
    if (st.sure !== id) {
      st.sure = id;
      redraw();
      return;
    }
    st.sure = "";
    if (P.gold < price) return toast("ゴールドが足りません");
    if (online && !connected) return toast("再接続してから買ってください");
    paying = true;
    try {
      P.gold -= price;
      P.hints146 = [...new Set([...(P.hints146 || []), id])];
      const feeId = Post150.queue(price, id);
      sound("coin");
      updateHUD();
      if (online) {
        if ((await saveNow()) === false) {
          // 保存できなかったら、払う前に戻す。
          P.gold += price;
          P.hints146 = P.hints146.filter((x) => x !== id);
          if (feeId) delete P.owed146[feeId];
          toast("保存できなかったので取り消しました");
        } else Post150.tick();
      } else { save(); Post150.tick(); }
    } finally {
      paying = false;
      if (page === "info146") redraw();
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
      redraw(true);
    }),
    info146pick: guard((id) => {
      st.pick = id;
      st.sure = "";
      redraw();
    }),
    mentorPin155: guard((id)=>{
      const q=id?.[0]==="l"&&bought(id)&&bookQuest(+id.slice(1));
      if(!q?.at)return;
      P.pin=Mentors155.pos(q.at);save();hide();
      toast((q.mentor?.person||q.name)+"の位置にピンを立てました");
    }),
    buyinfo146: guard((id) => {
      buy(id);
    }),
  });
  if (typeof townPages13 !== "undefined") townPages13.add("info146");
  return { draw, cost, detail, freeNote, topics };
})();
