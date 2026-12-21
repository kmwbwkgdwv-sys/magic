"use strict";
// v13 パーティー。マルチプレイで、近くにいる冒険者だけを招待できる。
// 組んだ仲間が近くで倒した魔物は、自分が攻撃していなくても報酬を分け合い、人数に応じて経験値が増える。
// 招待と参加は、各自の位置情報に載せる短い文字列だけで行う（新しい保存先は使わない）。
const Crew = (() => {
  const INVITE_RANGE = 15 * U, // 招待できる距離
    SHARE_RANGE = 60 * U, // 報酬を分け合う距離
    MAX = 4;
  let pa = "",
    iv = "",
    ivAt = 0,
    asked = null,
    declined = {};
  let partyKey="av.party13";
  function enterRoom() {
    partyKey="av.party13."+uid+"."+room+"."+Travel1564.home();
    pa=iv="";asked=null;declined={};
    try{pa=sessionStorage.getItem(partyKey)||""}catch{}
  }
  const keep = () => {
    try {
      sessionStorage.setItem(partyKey, pa);
    } catch {}
  };
  const me = () => Party.id?.() || "";
  const members = () => (pa ? activePeers().filter((a) => a.pa === pa) : []);
  const nearby = () => activePeers().filter((a) => a.d === P.d && distance(a, P) < INVITE_RANGE);
  // 位置情報に載せる。入室の手続き中は P がまだないので、渡されたセーブから読む。
  function fields(p = P) {
    if (iv && now() - ivAt > 40000) iv = "";
    let hp = p && p === P && A ? clamp(Math.round((100 * P.hp) / A.hp), P.hp>0?1:0, 100) : 100;
    return { hp: Number.isFinite(hp) ? hp : 100, pa, iv, pt: Tamer.packet(p) };
  }
  function invite(sid) {
    if (!online) return;
    let a = activePeers().find((q) => q.sid === sid);
    if (!a) return toast("相手が見つかりません");
    if (a.d !== P.d || distance(a, P) > INVITE_RANGE) return toast("招待できるのは、15 m 以内にいる冒険者だけです");
    if (members().length + 1 >= MAX) return toast("パーティーは" + MAX + "人までです");
    if (a.pa && a.pa === pa) return toast("すでに同じパーティーです");
    if (!pa) {
      pa = Math.random().toString(36).slice(2, 10);
      keep();
    }
    iv = sid + "." + pa;
    ivAt = now();
    sendPosition(true);
    toast(a.name + "を招待しました");
  }
  function leave() {
    pa = "";
    iv = "";
    keep();
    sendPosition(true);
    toast("パーティーを抜けました");
  }
  // 自分あての招待を探し、参加の確認を出す。
  function tick() {
    if (!online || !P) return;
    let id = me();
    if (iv && pa && members().some((a) => iv.startsWith(a.sid))) iv = "";
    let call = activePeers().find((a) => a.iv && id && a.iv.startsWith(id + ".") && !declined[a.sid + a.iv]);
    let box = $("invite13");
    if (!box) return;
    if (!call || call.iv.split(".")[1] === pa) {
      box.hidden = true;
      asked = null;
      return;
    }
    if (asked !== call.sid + call.iv) {
      asked = call.sid + call.iv;
      box.innerHTML =
        "<b>" +
        safeText(call.name) +
        "（Lv." +
        call.lv +
        "）からパーティーの誘い</b><div>" +
        '<button data-crew="yes" class="gold">参加する</button><button data-crew="no">断る</button></div>';
      box.hidden = false;
      box.dataset.from = call.sid;
      box.dataset.pa = call.iv.split(".")[1];
      box.dataset.key = asked;
      sound("level");
    }
  }
  addEventListener("click", (e) => {
    let b = e.target.closest?.("#invite13 [data-crew]");
    if (!b) return;
    let box = $("invite13");
    if (b.dataset.crew === "yes") {
      if (members().length + 1 > MAX) toast("パーティーがいっぱいです");
      else {
        pa = box.dataset.pa;
        iv = "";
        keep();
        sendPosition(true);
        toast("パーティーに参加しました");
      }
    } else declined[box.dataset.key] = true;
    box.hidden = true;
    asked = null;
  });
  // 報酬を受け取れるか。自分か自分の仲間の魔物が攻撃した敵、またはパーティーの仲間の近くで倒れた敵。
  function shares(e) {
    if (clock - (e.mine13 ?? -1e9) < 90000) return true;
    return members().some((a) => a.d === P.d && distance(a, e) < SHARE_RANGE && distance(P, e) < SHARE_RANGE);
  }
  // 近くにいるパーティーの仲間1人につき、経験値 +10%（最大 +30%）。
  const bonus = (e) => (online ? Math.min(0.3, 0.1 * members().filter((a) => a.d === P.d && distance(a, e) < SHARE_RANGE).length) : 0);
  // 総人数と仲間ごとのHPだけを右上にまとめる。距離はパーティーを開いたときだけ表示。
  const emblem = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.2 3.2 0 0 1 0 6.3M18 14q4 1 4 6"/></svg>';
  function details(a) {
    return "Lv." + a.lv + "　HP " + (a.hp ?? "?") + "%　" +
      (a.d === P.d ? Math.round(distance(a, P) / U) + " m" : "別の場所");
  }
  let nextRead = 0;
  function hud() {
    const el = $("crew13"), list = online ? members() : [];
    el.hidden = !list.length;
    if (list.length) {
      const health = list.map(a => Math.round(clamp(a.hp ?? 100, 0, 100)));
      const key = health.join(",");
      if (el.dataset.health !== key) {
        el.dataset.health = key;
        el.innerHTML = emblem + "<b>" + (list.length + 1) + "</b><span>" +
          health.map(h => '<i><u style="width:' + h + '%" class="' + (h <= 25 ? 'weak' : '') + '"></u></i>').join("") + "</span>";
        el.setAttribute("aria-label", "パーティー " + (list.length + 1) + "人　仲間のHPと距離を確認");
      }
    }
    if ($("shade").hidden || $("panel").dataset.page !== "crew13" || performance.now() < nextRead) return;
    nextRead = performance.now() + 500;
    for(const item of main.querySelectorAll("[data-peer-distance]")){
      const friend = list.find(a => a.sid === item.dataset.peerDistance);
      dataText(item, friend ? details(friend) : "離席中");
    }
  }
  function page() {
    if (!online) return "<p>パーティーはマルチプレイで使えます。同じワールドで15 m 以内にいる冒険者を招待できます。</p>";
    let mine = members(),
      close = nearby().filter((a) => !pa || a.pa !== pa);
    return (
      "<p>15 m 以内にいる冒険者だけを招待できます（最大" +
      MAX +
      "人）。パーティーの仲間が60 m 以内で倒した魔物は、自分が攻撃していなくても報酬を受け取れ、近くの仲間1人につき経験値が +10%（最大 +30%）。パーティーに入っていない人が倒した魔物は、自分か自分の仲間の魔物が攻撃していないと報酬が出ません。</p>" +
      "<h3>パーティー" +
      (pa ? "　" + (mine.length + 1) + "人" : "") +
      "</h3>" +
      (pa
        ? row("<b>" + safeText(P.name) + "（自分）</b>" + sub("Lv." + P.lv), "") +
          mine.map((a) => row("<b>" + safeText(a.name) + "</b>" + sub('<span data-peer-distance="' + safeText(a.sid) + '">' + details(a) + '</span>'), "")).join("") +
          button("crewleave13", "パーティーを抜ける", "wide")
        : "<p>まだパーティーを組んでいません。</p>") +
      "<h3>近くの冒険者</h3>" +
      (close.length
        ? close.map((a) => row("<b>" + safeText(a.name) + "</b>" + sub("Lv." + a.lv), button("crewinvite13:" + a.sid, iv.startsWith(a.sid) ? "招待中" : "招待", "gold"))).join("")
        : "<p>15 m 以内に、招待できる冒険者はいません。</p>")
    );
  }
  Object.assign(pages, { crew13: page });
  Object.assign(headings, { crew13: "パーティー" });
  Object.assign(deeds, {
    crewinvite13: (sid) => invite(sid),
    crewleave13: () => leave(),
  });
  return {enterRoom,  fields, tick, shares, bonus, hud, members, invite, leave, id: () => pa };
})();
