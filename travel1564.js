"use strict";
// ルームは遊ぶ場所。home はキャラクターを最初に保存したIDで、引っ越しても変えない。
// 旧版の chars/{uid}/{home} を唯一の正本にする。saves/{uid} には最近の選択だけを追加。
const Travel1564 = (() => {
  const valid = s => typeof s==="string" && /^[A-Z0-9_-]{1,18}$/.test(s);
  const normalize = s => String(s || "").trim().toUpperCase();
  const path = (id=home) => "chars/" + uid + "/" + id;
  const ref = id => fb.ref(db,path(id));
  const read = async r => (await patience(fb.get(r))).val();
  const parse = str => {
    if (str==null) return null;
    try {
      const p=JSON.parse(str);
      if (p && typeof p==="object" && !Array.isArray(p)) return p;
    } catch {}
    throw {code:"travel/unreadable"};
  };
  let home="", session="", request=null, directory=null, active=false, recover=false;
  const dialog=$("travel1564"), form=$("move1564"), dest=$("to1564");
  const source=$("source1564");
  function open(item) {
    if(joining||P)return;
    request=null;
    $("who1564").textContent=item.name+"　Lv."+item.lv;
    $("from1564").textContent=item.world;
    $("base1564").textContent=item.home||item.world;
    dest.value="";
    $("warn1564").textContent="";
    form.onsubmit=e=>{
      e.preventDefault();
      const world=normalize(dest.value);
      if(!valid(world))return $("warn1564").textContent="半角英数字・_・- で18文字以内のIDを入力してください。";
      if(world===item.world)return $("warn1564").textContent="今とは別のルームIDを入力してください。";
      if(joining||P)return;
      request={...item,home:item.home||item.world,world};
      dialog.close();
      $("enter").requestSubmit();
    };
    dialog.showModal();
    dest.focus();
  }
  $("cancel1564").onclick=()=>dialog.close();
  function take() {const x=request;request=null;return x}
  function restore(x){
    source.value=x.home||x.world;
    $("world").value=x.world;
  }
  // 旧版で複数キャラを持つ場合、移動先のLv.1キャラで勝手に再開しない。
  function chooseProfile(rows) {
    const modal=$("pick1564"),list=$("choices1564");
    list.replaceChildren();
    return new Promise((resolve,reject)=>{
      let picked;
      modal.onclose=()=>picked?resolve(picked):reject({code:"travel/cancel"});
      $("noPick1564").onclick=()=>modal.close();
      for(const row of rows) {
        const p=parse(row.raw),btn=document.createElement("button");
        const title=document.createElement("b"),meta=document.createElement("small");
        btn.type="button";
        title.textContent=p.name+"　Lv."+p.lv;
        meta.textContent=(jobs[p.jobs?.at(-1)]?.name||"無職")+"　保存元 "+row.home;
        btn.append(title,meta);
        btn.onclick=()=>{picked=row;modal.close()};
        list.append(btn);
      }
      modal.showModal();
    });
  }
  // 新しい端末では以前のルームを自動で列挙できない。過去のIDを直接指定する手段を残す。
  async function load(resume,registration,name) {
    active=false; session="";
    directory=fb.ref(db,"saves/"+uid);
    const old=parse(await read(directory));
    const legacy=old && !old.movedTo && old.name && old.equip;
    const recent=(Array.isArray(old?.travel1564)?old.travel1564:[])
      .filter(x=>valid(x?.world)&&valid(x?.home));
    const local=Resume151.history(uid);
    const hint=resume ? resume.home||resume.world : registration ? "" : normalize(source.value);
    if(hint && !valid(hint))throw {code:"travel/id"};
    const last=recent[0]?.home||local[0]?.home||(valid(old?.movedTo)?old.movedTo:"");
    const remembered=recent.find(x=>x.world===room)||local.find(x=>x.world===room);
    home=hint||remembered?.home||room;
    let raw=await read(ref(home));
    if (!raw && hint) {
      // 元の保存IDのほか、前回実際に冒険した場所を指定しても戻れる。
      const alias=recent.find(x=>x.world===hint)||local.find(x=>x.world===hint);
      if(alias && alias.home!==home){home=alias.home;raw=await read(ref(home))}
    }
    if (!raw && !hint && !registration && last && last!==home) {
      home=last;raw=await read(ref(home));
    }
    if(!hint && !registration && raw) {
      // 明示指定・「別のルームへ」・再開ボタンを優先。コードだけの場合に候補を比較。
      const ids=[...new Set([home,room,last,...local.map(x=>x.home),...recent.map(x=>x.home)])].filter(valid).slice(0,6);
      const rows=[{home,raw}];
      for(const id of ids.slice(1)){
        const other=await read(ref(id));
        if(other)rows.push({home:id,raw:other});
      }
      if(rows.length>1)({home,raw}=await chooseProfile(rows));
    }
    const pending=old?.new1564;
    if(!raw && !registration && !legacy && !(pending?.name&&!hint)) throw {code:hint?"travel/missing":"travel/origin"};
    if(!raw && legacy && hint && hint!==room)throw {code:"travel/missing"};
    const upgrading=!raw&&!!legacy;
    const p=raw?parse(raw):upgrading?old:fresh(pending?.name||name||"旅人");
    if(!raw && !upgrading && pending?.face)p.face=pending.face;
    if(!p?.name||!Array.isArray(p.equip)||!Array.isArray(p.jobs))throw {code:"travel/unreadable"};
    if(upgrading)delete p.travel1564;
    const profile=migrate(p);
    // 台帳にUIDだけが残る旧版の中断処理は、他のキャラと混在しない場合だけ行う。
    const lastHere=recent.find(x=>x.world===room);
    recover=home===room && (!lastHere || lastHere.home===home) && !profile.journey1564?.shared;
    if(lastHere && lastHere.home!==home)(profile.journey1564??={}).shared=true;
    const from=valid(profile.journey1564?.room)?profile.journey1564.room:home;
    if(from!==room){
      const seats=await read(fb.ref(db,"worlds/"+from+"/slots"));
      if(Object.values(seats||{}).some(a=>a.uid===uid&&a.at>now()-45000))
        throw {code:"world/duplicate"};
    }
    return {profile,raw,from,upgrading,legacy:!!legacy};
  }
  // 取引・入札の預かりと受取待ちを、別のルームで精算しない。
  // ルームごとに必要な差分だけ保存し、装備・職・修得技などは同じ冒険者を参照する。
  function enterWorld(p,from) {
    const state=p.journey1564??={};
    if (from!==room) {
      const byWorld=state.pending??={};
      const stash={};
      for(const [world,data] of Object.entries(byWorld)) {
        if(!data.seen)continue;
        for(const [key,at] of Object.entries(data.seen))if(at<now()-400000)delete data.seen[key];
        if(!Object.keys(data.seen).length)delete data.seen;
        if(!Object.keys(data).length)delete byWorld[world];
      }
      for(const field of ["holds","hold14","ground14","owed151","seen"]) {
        if(p[field]&&Object.keys(p[field]).length)stash[field]=p[field];
        p[field]=byWorld["@"+room]?.[field]??(field==="owed151"?[]:{});
      }
      delete byWorld["@"+room];
      if(Object.keys(stash).length)byWorld["@"+from]=stash;
      // 高位の書の発行元は変えない。現在の職業・外見・所持品には手を加えない。
      for(const b of p.books)if(lines[b.l]?.rank>=2&&!valid(b.from1564))b.from1564=from;
      if(lines[jobs[p.jobs.at(-1)]?.line]?.rank>=2&&!valid(state.jobWorld))state.jobWorld=from;
    }
    state.room=room;
    state.session=Party.id();
  }
  async function commit(selection) {
    const {profile,raw,from,upgrading,legacy}=selection;
    enterWorld(profile,from);
    const packed=JSON.stringify(profile);
    if(packed.length>3000000)throw {code:"travel/size"};
    // 接続枠を取れた後でのみ確定。読み取りから入室までに別端末で変わった場合は中止。
    const r=await patience(fb.runTransaction(saveRef,current=>{
      if(current!=null && current!==raw)return;
      return packed;
    },{applyLocally:false}));
    if(!r.committed)throw {code:"travel/conflict"};
    session=profile.journey1564.session;
    if(!legacy||upgrading){
      const dir=await patience(fb.runTransaction(directory,current=>{
        const o=parse(current)||{};
        if(o.name&&!o.movedTo&&!upgrading)return;
        if(upgrading && o.movedTo && o.movedTo!==home)return;
        delete o.new1564;
        o.movedTo ||= home;
        const a=Array.isArray(o.travel1564)?o.travel1564:[];
        o.travel1564=[{world:room,home},...a.filter(x=>x.world!==room)].slice(0,24);
        while(JSON.stringify(o).length>50000 && o.travel1564.length)o.travel1564.pop();
        if(!o.travel1564.length)delete o.travel1564;
        if(JSON.stringify(o).length>50000)return;
        return JSON.stringify(o);
      },{applyLocally:false}));
      if(!dir.committed&&upgrading)throw {code:"travel/conflict"};
    }
    active=true;
    // 別の端末が引き継いだ場合は切断中だったタブからの上書きを止める。
    unsubscribe.push(fb.onValue(saveRef,s=>{
      if(active&&s.exists()&&!matches(s.val()))stop();
    }));
    return profile;
  }
  // 登録直後に満員だった場合は、発行済みのコードでキャラメイクの続きから参加できるようにする。
  async function keepDraft({name,face}){
    await patience(fb.runTransaction(directory,raw=>raw==null?JSON.stringify({new1564:{name,face}}):undefined,{applyLocally:false}));
  }
  function matches(raw){return parse(raw)?.journey1564?.session===session}
  function stop(){
    if(!active||exiting)return;
    active=false;exiting=true;connected=false;
    for(const off of unsubscribe.splice(0))off();
    Party.release().catch(()=>{});
    alert("別の端末でこの冒険者が開かれました。新しいセーブを守るため、タイトルに戻ります。");
    location.reload();
  }
  async function save(packed){
    if(!active)return false;
    const r=await fb.runTransaction(saveRef,current=>{
      if(!active||current!=null&&!matches(current))return;
      return packed;
    },{applyLocally:false});
    if(!r.committed)stop();
    return r.committed;
  }
  return {open,take,restore,load,commit,keepDraft,path,save,home:()=>home,active:()=>active,canRecover:()=>recover};
})();
