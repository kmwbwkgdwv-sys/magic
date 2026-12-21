"use strict";
// No elected game host. The world clock is server-relative, and each enemy
// has an independent compare-and-retry transaction for shared damage.
let online = false,
  connected = false,
  uid = "",
  room = "",
  origin = 0,
  fb,
  auth,
  db,
  playerRef,
  rootRef,
  saveRef,
  registry = {},
  auctions = {},
  registryReady = false,
  auctionsReady = false,
  unsubscribe = [],
  peers = {},
  joining = false,
  creating = true,
  readyAt = 0;
const localKey = "astraveil.save.1";
const now = () => Date.now() + origin;
const configured = !!(
  window.firebaseConfig?.apiKey && window.firebaseConfig?.databaseURL
);
function localLoad() {
  try {
    return JSON.parse(localStorage.getItem(localKey));
  } catch {
    return null;
  }
}
// v15.1: マルチで入ったワールドをこの端末に覚えておき、次からはボタン1つで同じワールドに戻れるようにする。
// 覚えるのはワールドID・名前・レベルと、Firebase のログイン状態だけ。引き継ぎコードは保存しない。
const Resume151 = (() => {
  const key = "astraveil.worlds151";
  const clean = (s) => String(s ?? "").replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]);
  let list = load(),
    off = false,
    pick = 0;
  function load() {
    try {
      const a = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(a) ? a.filter((x) => x && /^[A-Z0-9_-]{1,18}$/.test(x.world) && typeof x.uid === "string").slice(0, 4) : [];
    } catch {
      return [];
    }
  }
  const active = () => online && configured && !off && list.length > 0;
  const homeOf=x=>/^[A-Z0-9_-]{1,18}$/.test(x.home||"")?x.home:x.world;
  const history=id=>list.filter(x=>x.uid===id).map(x=>({...x,home:homeOf(x)}));
  function remember() {
    if (!online || !P || !uid || !room) return;
    const home=Travel1564.home();
    const recent={world:room,uid,home,name:String(P.name||"").slice(0,12),lv:P.lv,at:Date.now()};
    list=[recent,...list.filter(x=>!(x.world===room && x.uid===uid && homeOf(x)===home))
      .map(x=>x.uid===uid&&homeOf(x)===home?{...x,home,lv:P.lv,name:recent.name}:x)].slice(0,4);
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {}
  }
  function render() {
    const el = $("resume151");
    if (!el) return;
    el.innerHTML =
      "<b>冒険者を選ぶ</b>" +
      list.map((x,i)=>'<div class="routeRow1564"><button type="button" data-w151="'+i+'"'+(i?'':' class="gold"')+'><strong>'+clean(x.world)+
        '</strong><small>'+clean(x.name)+'　Lv.'+(x.lv|0)+(x.world!==homeOf(x)?'　元 '+clean(homeOf(x)):'')+
        '</small></button><button type="button" data-move1564="'+i+'"><span aria-hidden="true">↗</span> 別のルームへ</button></div>').join("") +
      '<div class="links151"><button type="button" id="other151">別のコードで入る・新しく作る</button><button type="button" id="forget151">この端末の記録を消す</button></div>';
    for (const b of el.querySelectorAll("[data-w151]"))
      b.onclick = () => {
        pick = +b.dataset.w151;
        $("enter").requestSubmit();
      };
    for(const b of el.querySelectorAll("[data-move1564]"))
      b.onclick=()=>Travel1564.open(list[+b.dataset.move1564]);
    $("other151").onclick = () => {
      off = true;
      choose(true);
    };
    $("forget151").onclick = async () => {
      if (!confirm("この端末で覚えているワールドとログインを消します。次からは引き継ぎコードが必要です。消しますか？")) return;
      list = [];
      try {
        localStorage.removeItem(key);
      } catch {}
      try {
        await patience(initCloud(), 15000);
        await fb.signOut(auth);
      } catch {}
      choose(true);
    };
  }
  // 画面の切り替え。choose() のたびに呼ぶ。
  function sync(net) {
    const on = net && active();
    $("enter").classList.toggle("resume151", on);
    // 隠れている入力欄（コードや名前）の必須チェックで送信が止まらないようにする。
    $("enter").noValidate = on;
    if (!on) return;
    render();
    pick = 0;
    $("hint").textContent = "左で再開。友達の世界には「別のルームへ」から参加できます。";
    $("play").textContent = list[0].world + " に戻る";
  }
  return {
    sync,
    remember,history,
    target: () => (active() ? list[pick] || list[0] : null),
    lost() {
      off = true;
    },
  };
})();
function choose(net) {
  if (joining) return;
  online = net;
  $("online").hidden = !net;
  $("namelabel").hidden = net && !creating;
  $("multi").classList.toggle("sel", net);
  $("solo").classList.toggle("sel", !net);
  $("world").disabled=!net;$("world").required=net;
  $("nick").disabled=net&&!creating;
  let old = localLoad();
  $("nick").value = net ? "" : old?.name || "";
  $("nick").readOnly = !net && !!old;
  $("hint").textContent = net
    ? configured
      ? "同じワールドIDで最大8人。作成者がいなくても、自分のコードで続きから参加できます。"
      : "オンラインは準備中です。Firebase 設定後に登録できます。"
    : old
      ? "Lv." + old.lv + "　端末に保存した冒険を再開します"
      : "この端末に冒険者を登録し、自動保存します。";
  $("play").disabled = net && !configured;
  $("play").textContent = net
    ? creating
      ? "登録して冒険を始める"
      : "ログインして参加"
    : old
      ? "冒険を続ける　✦"
      : "冒険を始める　✦";
  Passport14.display(net);
  if(net&&!creating)$("hint").textContent="同じコードで冒険を引き継ぎます。以前のキャラを指定する場合は、移動元にそのルームIDを入力してください。";
  Resume151.sync(net);
}
$("multi").onclick = () => choose(true);
$("solo").onclick = () => choose(false);
$("toggle").onclick = () => Passport14.toggle();
// 部屋名だけを記憶する。引き継ぎコードやパスワードは保存しない。
try {
  const id=localStorage.getItem("astraveil.lastWorld");
  if(id&&/^[A-Z0-9_-]{1,18}$/.test(id))$("world").value=id;
}catch{}
choose(configured);
function failed(e) {
  console.warn(e?.code || "connection failed");
  return (
    {
      "travel/cancel":"冒険者の選択を取り消しました。",
      "travel/id":"移動元のIDは半角英数字・_・- で18文字までです。",
      "travel/missing":"指定した移動元にこのアカウントのキャラが見つかりません。元のルームIDとコードを確認してください。",
      "travel/origin":"育てたキャラの保存先が分かりません。「移動元のルームID」に以前遊んだIDを入れてください。",
      "travel/unreadable":"冒険者の記録を読み込めませんでした。新しいキャラで上書きせず中止しました。",
      "travel/conflict":"別の端末で記録が更新されました。タイトルから入り直してください。",
      "travel/size":"セーブが保存容量を超えたため移動を中止しました。",
      "bad-code":"発行した40文字のコードを確認してください。",
      "resume/lost":"この端末のログインが切れていました。引き継ぎコードを入れて参加してください（次からはまたボタン1つで戻れます）。",
      "auth/user-not-found":"コードが見つかりません。",
      "auth/wrong-password":"コードを確認してください。",
      "world/full": "このワールドは満員です（8/8）。別のIDで参加できます。",
      "world/duplicate":
        "同じアカウントが参加中です。先に元の端末で退出してください。",
      "auth/email-already-in-use":
        "登録済みです。保存したコードで引き継いでください。",
      "auth/invalid-credential": "引き継ぎコードまたは旧版のログイン情報を確認してください。",
      "auth/weak-password": "パスワードを長くしてください。",
      "auth/too-many-requests": "少し待ってから再試行してください。",
      "network/timeout":
        "通信に時間がかかっています。電波の良い場所で再試行してください。",
      PERMISSION_DENIED:
        "接続を拒否されました。Firebase のルールを同梱の database.rules.json に更新してください。",
      "auth/operation-not-allowed":
        "Firebase のメール認証を有効にしてください。",
    }[e?.code?.startsWith?.("PERMISSION") ? "PERMISSION_DENIED" : e?.code] ||
    "接続できません。ネットワークと Firebase 設定をご確認ください。"
  );
}
// 通信が止まっても待ち続けないように、時間切れを設ける。
const patience = (promise, ms = 15000) =>
  Promise.race([
    promise,
    new Promise((_, no) =>
      setTimeout(() => no({ code: "network/timeout" }), ms),
    ),
  ]);
async function initCloud() {
  if (fb) return;
  const cdn = "https://www.gstatic.com/firebasejs/13.5.1/";
  const [app, au, rt] = await Promise.all(
    ["app", "auth", "database"].map(
      (n) => import(cdn + "firebase-" + n + ".js"),
    ),
  );
  const instance = app.initializeApp(window.firebaseConfig);
  auth = au.getAuth(instance);
  db = rt.getDatabase(instance);
  fb = { ...au, ...rt };
  // v15.1: 端末を閉じてもログインを保ち、次回はボタン1つで同じワールドに戻れるようにする。
  await fb.setPersistence(auth, fb.browserLocalPersistence || fb.browserSessionPersistence);
}
$("enter").onsubmit = async (ev) => {
  ev.preventDefault();
  if (joining||P) return;
  if(loading){$("hint").textContent="読み込み中です。完了後にもう一度お試しください。";return}
  let name = $("nick").value.trim();
  const resumeTo = online ? (Travel1564.take() || Resume151.target()) : null;
  if (resumeTo) $("world").value = resumeTo.world;
  if (online && !/^[A-Za-z0-9_-]{1,18}$/.test($("world").value)) {
    $("hint").textContent = "ワールド ID は半角英数字・_・- で18文字までです。";
    return;
  }
  if (!name && (!online || creating) && !resumeTo) {
    $("hint").textContent = "名前を入力してください。";
    return;
  }
  joining = true;
  $("play").disabled = true;
  try {
    if (!online) {
      start(localLoad() || fresh(name));
      return;
    }
    const targetWorld=$("world").value.toUpperCase(), wasCreating=creating;
    const back=()=>{
      if(resumeTo)creating=wasCreating;
      joining=false;
      $("play").disabled=false;
      $("hint").textContent="キャラメイクをキャンセルしました。";
    };
    // 新規登録は確定するまで認証にもワールドにも書き込まない。
    let face=null;
    if(creating&&!resumeTo){
      face=await Maker153.open(fresh(name),targetWorld,"register");
      if(!face)return back();
    }
    $("hint").textContent = "星の世界に接続中…";
    await patience(initCloud(), 25000);
    let user;
    if (resumeTo) {
      // 前回のログインがこの端末に残っていれば、コードなしで入る。
      await patience(auth.authStateReady ? auth.authStateReady() : Promise.resolve(), 10000);
      user = auth.currentUser;
      if (!user || user.uid !== resumeTo.uid) throw { code: "resume/lost" };
    } else user = (await patience(Passport14.login())).user;
    // 新規登録した名前だけをアカウントに記録する。
    if (creating && !resumeTo)
      fb.updateProfile?.(user, { displayName: name }).catch(() => {});
    creating = false;
    $("pass").value = "";
    uid = user.uid;
    room = targetWorld;
    rootRef = "worlds/" + room + "/";
    const selection=await Travel1564.load(resumeTo,wasCreating&&!resumeTo,name);
    saveRef=fb.ref(db,Travel1564.path());
    let profile=selection.profile;
    // 通常の再参加・コードでの引き継ぎの両方で、作成済みなら直接入室する。
    if(Maker153.completed(profile)){
      face=null;
    }else if(!face){
      face=await Maker153.open(profile,room,selection.raw||selection.upgrading?"return":"join");
      if(!face)return back();
    }
    $("hint").textContent="ワールドに参加中…";
    if(face)profile.face=face;
    const watch = (path, fn) =>
      unsubscribe.push(
        fb.onValue(
          fb.ref(db, path),
          (s) => fn(s.val()),
          (e) => toast(failed(e)),
        ),
      );
    watch(".info/serverTimeOffset", (x) => (origin = x || 0));
    Crew.enterRoom();
    try {
      await Party.claim(profile);
    } catch(e) {
      if(wasCreating&&!resumeTo&&!selection.raw&&e.code==="world/full")
        await Travel1564.keepDraft(profile);
      throw e;
    }
    profile=await Travel1564.commit(selection);
    watch(rootRef + "slots", Party.receive);
    watch(".info/connected", Party.connection);
    watch(rootRef + "books", (v) => {
      registry = v || {};
      registryReady = true;
      marketChanged();
    });
    watch(rootRef + "auction", (v) => {
      auctions = v || {};
      auctionsReady = true;
      marketChanged();
    });
    start(profile);
    try{localStorage.setItem("astraveil.lastWorld",room)}catch{}
    Resume151.remember();
    Passport14.clear();Community14.start();Exchange14.start();Transit14.start();
    sendPosition(true);
    setTimeout(()=>Post150.tick(),1500);
  } catch (e) {
    console.error(e);
    if (e?.code === "resume/lost") Resume151.lost();
    for (let fn of unsubscribe.splice(0)) fn();
    await Party.release().catch(() => {});
    joining = false;
    // v15.1: 前回のログインが切れていたら、コードで引き継ぐ画面にする（ワールドIDは入ったまま）。
    if (e?.code === "resume/lost") {Passport14.restore();Travel1564.restore(resumeTo)}
    choose(true);
    $("nick").value=name;
    $("hint").textContent = failed(e);
    $("play").disabled = false;
    joining = false;
  }
};
let lastPacket = "",
  lastSent = 0;
function sendPosition(force = false) {
  if (!online || !connected || !P || exiting || !playerRef) return;
  let t = now();
  if (!force && t - lastSent < 80) return;
  let packet = Party.position(P, true);
  let packed = JSON.stringify(packet);
  if (!force && packed === lastPacket && t - lastSent < 4000) return;
  lastSent = t;
  lastPacket = packed;
  fb.set(playerRef, packet).catch((e) => {
    if (!exiting) {
      toast(failed(e));
      Party.lost();
    }
  });
}
let unwatchMobs,
  areaTry = 0;
function syncArea() {
  unwatchMobs?.();
  unwatchMobs = null;
  records = {};
  readyAt = now();
  areaReady = !online;
  let turn = ++areaTry;
  if (!online) {
    records = soloRecords[areaKey()] ??= {};
    // ソロでは読み込み直しても、討伐から20分はボスが戻らない。
    let b = enemies.find((e) => e.boss),
      t = P.bossT13?.[Z.id];
    if (b && t && now() - t < b.delay && !records[b.id]) records[b.id] = { hp: 0, dead: t, at: t };
    return;
  }
  unwatchMobs = fb.onValue(
    fb.ref(db, rootRef + "areas/" + areaKey()),
    (snap) => {
      if (turn !== areaTry) return;
      let next = snap.val() || {},
        before = records,
        first = !areaReady;
      records = next;
      areaReady = true;
      if (first) return;
      for (let e of enemies) {
        let a = next[e.id],
          old = before[e.id];
        if (
          a &&
          a.hp === 0 &&
          old?.dead !== a.dead &&
          a.dead >= readyAt - 500 &&
          now() - a.dead < 8000 &&
          distance(P, e) < (e.boss ? 1200 : 620)
        )
          reward(e, a);
      }
    },
    (e) => {
      toast(failed(e));
      // 読み込みに失敗しても止まったままにせず、少し待ってやり直す。
      setTimeout(() => turn === areaTry && !exiting && syncArea(), 3000);
    },
  );
}
function damageRecord(a, e, dmg, t) {
  if(e.minion&&bossNow)t=Math.max(t,(records[bossNow.id]?.wake144||0)+1);
  if (a && a.dead > 0 && stillDead(e, a, t)) return;
  let hp = !a || a.dead || t - a.at > 60000 ? e.max : a.hp;
  const was=hp;
  hp=Expanse144.phaseHP(e,Math.max(0,hp-dmg));
  if(hp>=was)return;
  return {hp, dead:hp?0:t,at:t,...(a?.wake144&&e.boss&&!a.dead&&hp?{wake144:a.wake144}:{})};
}
function hurtEnemy(e, dmg) {
  if(e.moon156 && !open(e)) return;
  if (!areaReady) return;
  e.flash = 0.16;
  if (online) {
    e.pending += dmg;
    return;
  }
  let r = damageRecord(records[e.id], e, dmg, now());
  if (!r) return;
  records[e.id] = r;
  if (!r.hp) reward(e, r);
}
// 連撃のたびに通信すると人数が増えたときに詰まるため、敵ごとにまとめて送る。
let lastFlush = 0;
function flushDamage() {
  if (!online || !connected || !areaReady || Date.now() - lastFlush < 170)
    return;
  lastFlush = Date.now();
  const key = areaKey();
  for (let e of enemies) {
    if (!(e.pending > 0) || e.sending > Date.now()) continue;
    let dmg = e.pending,
      mark = (e.sending = Date.now() + 5000);
    e.pending = 0;
    fb.runTransaction(
      fb.ref(db, rootRef + "areas/" + key + "/" + e.id),
      (a) => damageRecord(a, e, dmg, now()),
      { applyLocally: false },
    )
      .catch((err) => console.warn("damage", err?.code || err))
      .finally(() => {
        if (e.sending === mark) e.sending = 0;
      });
  }
}
let peersAt = 0;
let exiting = false,
  dirty = false,
  lastSave = 0,
  saving = null,
  saveAgain = false;
function packSave() {
  // 受け取り済みの記録は、復活より古くなったら要らない。
  let t = now() - 400000;
  for (let k in P.seen) if (P.seen[k] < t) delete P.seen[k];
  return JSON.stringify({
    ...P,
    x: Math.round(P.x),
    y: Math.round(P.y),
    hp: P.hp > 0 ? Math.max(1, Math.round(P.hp)) : 0,
    mp: Math.round(P.mp),
    food: Math.round(P.food * 10) / 10,
  });
}
function save() {
  if (!P || exiting) return;
  if (!online) {
    lastSave = Date.now();
    dirty = false;
    try {
      localStorage.setItem(localKey, packSave());
    } catch {
      toast("端末に保存できません。ブラウザの保存設定を確認してください。");
    }
    return;
  }
  // 書き込み中や直後に重なった保存は、最後の1回にまとめる。
  dirty = true;
  if (saving || Date.now() - lastSave < 1500) {
    saveAgain = true;
    return saving;
  }
  return saveNow();
}
function saveNow() {
  if(online&&Exchange14.busy()){saveAgain=true;dirty=true;return Exchange14.wait().then(()=>saveNow());}
  lastSave = Date.now();
  dirty = saveAgain = false;
  if (!online) {
    save();
    return Promise.resolve(true);
  }
  Community14.publish();
  let mine = Travel1564.save(packSave()).then(
    ok => ok,
    (e) => {
      dirty = true;
      toast("未保存　" + failed(e));
      return false;
    },
  );
  saving = mine;
  patience(mine, 12000)
    .catch(() => {})
    .finally(() => {
      if (saving === mine) saving = null;
    });
  return mine;
}
setInterval(() => {
  if (online && P && saveAgain && !saving && Date.now() - lastSave > 1500)
    saveNow();
}, 500);
async function leave() {
  if(Expanse144.busy)return toast("ボスの復活を確認しています");
  if(online&&Exchange14.busy())return toast("取引の保存中です");
  if (online && !connected) {
    toast("再接続後に終了してください");
    return;
  }
  try {
    if ((await patience(saveNow(), 10000)) === false) return;
    if (online) {
      for (let fn of unsubscribe) fn();
      unwatchMobs?.();
      areaTry++;
      await patience(Party.release(), 5000);
      connected = false;
      exiting = true;
      // v15.1: ログインは残し、次回はタイトルからボタン1つで同じワールドに戻れるようにする。
      Resume151.remember();
    }
  } catch (e) {
    toast(failed(e));
    if (!exiting) return;
  }
  location.reload();
}
window.addEventListener("pagehide", (event) => {
  if(online&&Exchange14.busy())return;
  if (P && !exiting) saveNow();
  if (online && P) Resume151.remember();
  if (online && playerRef && !exiting && !event.persisted) Party.release().catch(() => {});
});
