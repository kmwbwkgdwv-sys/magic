"use strict";
// 転職の書の所有とオークション。
// ユニーク以上の転職の書は発行元の台帳に1冊ずつ。来訪者の職業は移動先の枠を使わない。
const working = new Set();
const bookKey = () => Math.random().toString(36).slice(2, 10);
const ownerOf = (id) =>
  online ? registry["b" + id] || null : P.reg[id] ? { s: P.reg[id], uid } : null;
const lineRef = (id) => fb.ref(db, rootRef + "books/b" + id);
const entry = (s, extra = {}) => ({
  s,
  uid,
  name: P.name,
  at: now(),
  ...extra,
});
// 台帳を書き換える。条件に合わなければ false。
async function setLine(id, s, allow, extra) {
  if (!online) {
    let old = P.reg[id] ? { s: P.reg[id], uid } : null;
    if (!allow(old)) return false;
    if (s) P.reg[id] = s;
    else delete P.reg[id];
    return true;
  }
  let r = await patience(
    fb.runTransaction(
      lineRef(id),
      (old) => (allow(old) ? (s ? entry(s, extra) : null) : undefined),
      { applyLocally: false },
    ),
  );
  if (r.committed) {
    let v = r.snapshot.val();
    if (v) registry["b" + id] = v;
    else delete registry["b" + id];
  }
  return r.committed;
}
const isMine = (a) => a?.uid === uid;
const release = (line) =>
  line?.rank >= 2 ? setLine(line.id, null, isMine) : Promise.resolve(true);
// 他の世界で手に入れた書や職は、その発行元だけで台帳を変更する。
// 持ち出した書も使用可能。元の台帳はその世界に再入室したときにだけ整合させる。
const bookWorld1564=b=>online && /^[A-Z0-9_-]{1,18}$/.test(b?.from1564||"") ? b.from1564 : room;
const localBook1564=b=>bookWorld1564(b)===room;
const localJob1564=()=>!online || (P.journey1564?.jobWorld||room)===room;
const localCopy1564=id=>P.books.some(b=>b.l===id&&localBook1564(b));
function deferLine1564(world,id) {
  const pending=P.journey1564.bookSync??={};
  pending["@"+world+"."+id]=true;
}
async function markUsed1564(book){
  const origin=bookWorld1564(book);
  if(origin===room)return setLine(book.l,"used",a=>isMine(a)&&a.s==="held");
  const key=fb.ref(db,"worlds/"+origin+"/books/b"+book.l);
  const a=(await patience(fb.get(key))).val();
  if(!isMine(a)||a.s!=="held")return false;
  deferLine1564(origin,book.l);
  return true;
}
async function findBook(kind) {
  let rank = rollBookRank(kind),
    line = null;
  // 台帳を確認できないときは、1冊限りの書を選ばない。
  if (online && (!registryReady || !connected)) rank = Math.min(rank, 1);
  try {
    while (rank >= 2 && !line) {
      let free = lines.filter((l) => l.rank === rank && !ownerOf(l.id));
      while (free.length && !line) {
        let l = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        if (await setLine(l.id, "held", (a) => !a)) line = l;
      }
      if (!line) rank--;
    }
  } catch (e) {
    console.warn(e);
    line = null;
    rank = 1;
  }
  line ??= pick(lines.filter((l) => l.rank === rank));
  P.books.push({ l: line.id, k: bookKey() });
  if (!P.known.includes(line.id)) P.known.push(line.id);
  sound("book");
  burst(P, ranks[rank].color, 90, 4);
  announce(
    ranks[rank].name + "の転職の書を発見！",
    bookName(line),
    ranks[rank].color,
  );
  await saveNow();
  return line;
}
async function useBook(k) {
  let i = P.books.findIndex((b) => b.k === k);
  if (i < 0 || working.has(k)) return;
  if (online && !connected) {
    toast("再接続後に使ってください");
    return;
  }
  working.add(k);
  let line = lines[P.books[i].l];
  try {
    const origin=bookWorld1564(P.books[i]),former=P.journey1564?.jobWorld||room;
    if (line.rank >= 2 && !(await markUsed1564(P.books[i]))) {
      toast("この書は使えません。ほかの冒険者が継いでいます。");
      return;
    }
    i = P.books.findIndex((b) => b.k === k);
    if(i<0)return;
    P.books.splice(i, 1);
    let [g, old, lost] = applyBook(line);
    if(online)P.journey1564.jobWorld=line.rank>=2?origin:null;
    if (old?.rank>=2 && (old.id!==line.id || former!==origin)) {
      if(online&&former!==room)deferLine1564(former,old.id);
      else await release(old).catch(()=>{if(online)deferLine1564(room,old.id)});
    }
    await saveNow();
    hide();
    sound("level");
    burst(P, ranks[line.rank].color, 120, 5);
    announce(
      ranks[line.rank].name + "職　" + jobName(),
      g.name + " を授かった" + (lost?.ids.length ? "　前の職の技 " + lost.ids.length + "個を忘れた（SP +" + lost.sp + "）" : "") + (lost?.ap ? "　これまでのレベルのぶん能力値 +" + lost.ap : ""),
      ranks[line.rank].color,
    );
  } catch (e) {
    toast(failed(e));
  } finally {
    working.delete(k);
  }
}
async function sellBook(k) {
  let i = P.books.findIndex((b) => b.k === k);
  if (i < 0 || working.has(k)) return;
  if(!localBook1564(P.books[i]))return toast("売却は発行元のルームで行えます");
  working.add(k);
  let line = lines[P.books[i].l];
  try {
    if (line.rank >= 2 && !(await setLine(line.id, null, isMine))) {
      toast("台帳を更新できませんでした");
      return;
    }
    P.books.splice(
      P.books.findIndex((b) => b.k === k),
      1,
    );
    P.gold += bookPrice[line.rank];
    sound("coin");
    toast(bookName(line) + " を " + bookPrice[line.rank] + " G で売却");
    await saveNow();
    if (page) show(page, true);
  } catch (e) {
    toast(failed(e));
  } finally {
    working.delete(k);
  }
}
const auctionRef = (id) => fb.ref(db, rootRef + "auction/" + id);
async function listBook(k, min, hours) {
  let i = P.books.findIndex((b) => b.k === k);
  if (!online || !connected || i < 0 || working.has(k) || !localBook1564(P.books[i])) return;
  working.add(k);
  let book = P.books[i],
    line = lines[book.l],
    ref = fb.push(fb.ref(db, rootRef + "auction")),
    listed = false;
  try {
    if (
      line.rank >= 2 &&
      !(listed = await setLine(line.id, "listed", isMine, { a: ref.key }))
    ) {
      toast("この書は出品できません");
      return;
    }
    await patience(
      fb.set(ref, {
        seller: uid,
        sname: P.name,
        line: line.id,
        min,
        end: Math.round(now() + hours * 3600000),
        bid: 0,
        bidder: "",
        bname: "",
        got: false,
        paid: false,
      }),
    );
    P.books.splice(
      P.books.findIndex((b) => b.k === k),
      1,
    );
    await saveNow();
    sound("coin");
    toast(bookName(line) + " を出品しました");
    show("auction");
  } catch (e) {
    if (listed) setLine(line.id, "held", isMine).catch(console.warn);
    toast(failed(e));
  } finally {
    working.delete(k);
  }
}
const nextBid = (a) => (a.bid ? Math.ceil(a.bid * 1.05 + 1) : a.min);
// 入札額はその場で預かり、ほかの人に上回られたら全額戻す。
async function bidOn(id, amount) {
  let a = auctions[id];
  if (!a || !connected || working.has(id)) return;
  amount = Math.floor(amount);
  if (a.seller === uid || a.bidder === uid) return;
  if (!(amount >= nextBid(a))) {
    toast(nextBid(a) + " G 以上で入札してください");
    return;
  }
  if (P.gold < amount) {
    toast("所持金が足りません");
    return;
  }
  working.add(id);
  P.gold -= amount;
  P.holds[id] = (P.holds[id] || 0) + amount;
  const refund = () => {
    P.gold += amount;
    P.holds[id] -= amount;
    if (P.holds[id] <= 0) delete P.holds[id];
  };
  try {
    await saveNow();
    let r = await patience(
      fb.runTransaction(
        auctionRef(id),
        (b) =>
          b && now() < b.end && amount >= nextBid(b)
            ? { ...b, bid: amount, bidder: uid, bname: P.name }
            : b === null
              ? null
              : undefined,
        { applyLocally: false },
      ),
    );
    let v = r.snapshot?.val();
    if (v) auctions[id] = v;
    if (!r.committed || v?.bidder !== uid) {
      refund();
      toast("入札できませんでした。価格を確認してください。");
    } else {
      sound("coin");
      toast(amount + " G で入札しました");
    }
    await saveNow();
  } catch (e) {
    refund();
    toast(failed(e));
  } finally {
    working.delete(id);
    if (page === "auction") show("auction", true);
  }
}
async function settleOne(id, a) {
  let line = lines[a?.line];
  if (P.holds[id] && a?.bidder !== uid) {
    P.gold += P.holds[id];
    toast("入札額 " + P.holds[id] + " G が戻りました");
    delete P.holds[id];
    await saveNow();
  }
  if (!a || now() < a.end + 800) return;
  if (a.bidder === uid && !a.got) {
    if (
      line.rank >= 2 &&
      !(await setLine(
        line.id,
        "held",
        (b) => isMine(b) || (b?.s === "listed" && b.a === id),
      ))
    )
      return;
    await patience(fb.update(auctionRef(id), { got: true }));
    delete P.holds[id];
    if (line.rank < 2 || !localCopy1564(line.id))
      P.books.push({ l: line.id, k: bookKey() });
    if (!P.known.includes(line.id)) P.known.push(line.id);
    await saveNow();
    sound("book");
    announce("落札！", bookName(line), ranks[line.rank].color);
  } else if (a.seller === uid && a.bidder && !a.paid) {
    await patience(fb.update(auctionRef(id), { paid: true }));
    P.gold += a.bid;
    await saveNow();
    sound("coin");
    toast(bookName(line) + " が " + a.bid + " G で売れました");
  } else if (a.seller === uid && !a.bidder) {
    await patience(fb.remove(auctionRef(id)));
    if (line.rank >= 2) await setLine(line.id, "held", isMine);
    if (line.rank < 2 || !localCopy1564(line.id))
      P.books.push({ l: line.id, k: bookKey() });
    await saveNow();
    toast(bookName(line) + " は入札がなく、手元に戻りました");
  } else if (a.got && a.paid && a.seller === uid)
    await patience(fb.remove(auctionRef(id)));
}
let reconciled = false;
async function reconcile() {
  const deferred=P.journey1564?.bookSync||{};
  for(const key of Object.keys(deferred)){
    if(!key.startsWith("@"+room+"."))continue;
    const id=Number(key.split(".")[1]),a=ownerOf(id);
    if(isMine(a)&&(a.s==="held"||a.s==="used")){
      const use=localJob1564()&&myLine()?.id===id;
      if(!await setLine(id,use?"used":null,v=>isMine(v)&&v.at===a.at&&v.s===a.s))continue;
    }
    delete deferred[key];
  }
  for (let [key, a] of Object.entries(registry)) {
    let id = +key.slice(1),
      line = lines[id];
    if (a.uid !== uid || !line) continue;
    if(deferred["@"+room+"."+id])continue;
    // 同じアカウントがこの世界に以前作った別キャラの書は復元・解放しない。
    if(!Travel1564.canRecover()&&!localCopy1564(id))continue;
    let has = localCopy1564(id);
    if (a.s === "held" && !has) P.books.push({ l: id, k: bookKey() });
    // v14.7: 「sale」は競売所（即決）に出品中。品は取引の預かりにあるので触らない。
    if (a.s === "listed" && !auctions[a.a]) {
      await setLine(id, "held", isMine);
      if (!has) P.books.push({ l: id, k: bookKey() });
    }
    if (a.s === "used" && localJob1564() && myLine()?.id !== id && Travel1564.canRecover()) await release(line);
  }
  // 手元にある特別な書は、台帳に自分の名前で載っているものだけが有効。
  for (let b of P.books.slice())
    if (localBook1564(b) && lines[b.l].rank >= 2 && ownerOf(b.l)?.uid !== uid)
      if (!(await setLine(b.l, "held", (a) => !a)))
        P.books = P.books.filter((c) => c !== b);
  let mine = myLine();
  if (mine?.rank >= 2 && localJob1564() && !ownerOf(mine.id))
    await setLine(mine.id, "used", (a) => !a);
  reconciled=true;
}
function marketChanged() {
  if (
    page === "auction" &&
    !working.size &&
    document.activeElement?.tagName !== "INPUT"
  )
    show("auction", true);
}
setInterval(async () => {
  if (
    !online ||
    !connected ||
    !P ||
    exiting ||
    !auctionsReady ||
    !registryReady ||
    working.has("settle")
  )
    return;
  working.add("settle");
  try {
    if (!reconciled) await reconcile();
    for (let id of new Set([...Object.keys(P.holds), ...Object.keys(auctions)]))
      if (!working.has(id)) await settleOne(id, auctions[id]);
  } catch (e) {
    console.warn("auction", e?.code || e);
  } finally {
    working.delete("settle");
  }
}, 1500);
