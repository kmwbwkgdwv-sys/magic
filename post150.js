"use strict";
const Post150=(()=>{
 const $=s=>document.getElementById(s), ownerMail="desk@admin.astraveil.invalid";
 const configured=()=>!!window.firebaseConfig?.databaseURL && !!window.firebaseConfig?.apiKey;
 const clean=s=>s.toUpperCase().replace(/[-\s]/g,""), roomOK=s=>/^[A-Z0-9_-]{1,18}$/.test(s);
 const esc=s=>String(s??"").replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&#39;"})[c]);
 const error=e=>e instanceof Error&&!e.code?e.message:e.code?.includes("auth/")?"認証できません。入力内容とアカウント設定を確認してください。":"送信・取得できません。接続と公開先の設定を確認し、履歴を更新してください。";
 let sdk;
 const apps=new Map();
 async function client(id){
   if(!configured())throw Error("通信設定が未完了です。公開先で Firebase を設定してください。");
   if(!apps.has(id)){
    sdk??=Promise.all(["app","auth","database"].map(k=>import("https://www.gstatic.com/firebasejs/13.5.1/firebase-"+k+".js"))).then(a=>Object.assign({},...a));
    apps.set(id,(async()=>{
      const f=await sdk,app=f.initializeApp(window.firebaseConfig,"post150-"+id);
      const auth=f.initializeAuth(app,{persistence:id==="solo"?f.browserLocalPersistence:f.inMemoryPersistence});
      const db=f.getDatabase(app);await auth.authStateReady();
      return {f,auth,db,ref:p=>f.ref(db,p),read:async p=>(await f.get(f.ref(db,p))).val()};
    })())
   }
   return apps.get(id);
 }
 async function login(id,secret){
   const c=await client(id),{auth,f}=c;
   if(id==="solo"){if(!auth.currentUser)await f.signInAnonymously(auth)}
   else if(id==="admin")await f.signInWithEmailAndPassword(auth,ownerMail,secret);
   else{
    let s=clean(secret);
    if(!/^[A-HJ-NP-Z2-9]{40}$/.test(s))throw Error("引き継ぎコードは40文字です。");
    await f.signInWithEmailAndPassword(auth,s.slice(0,16).toLowerCase()+"@player.astraveil.invalid","Av!4"+s.slice(16));
   }
   return {...c,who:auth.currentUser.uid};
 }
 function validMoney(v,g){return Number.isSafeInteger(v)&&v>=100&&v<=g}
 async function photo(file){
   if(!file)return "";
   if(!/^image\/(jpeg|png|webp|heic|heif|gif)$/i.test(file.type)||file.size>16000000)throw Error("16 MBまでの画像を選んでください。");
   let url=URL.createObjectURL(file),img=new Image();
   try{img.src=url;await img.decode();
    for(let len of [1240,960,640]){
     const scale=Math.min(1,len/Math.max(img.width,img.height)),cv=document.createElement("canvas");
     cv.width=Math.max(1,Math.round(img.width*scale));cv.height=Math.max(1,Math.round(img.height*scale));
     cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
     const image=cv.toDataURL("image/jpeg",.76); if(image.startsWith("data:image/jpeg;")&&image.length<=550000)return image;
    }
    throw Error("画像を小さくしてください。")
   }finally{URL.revokeObjectURL(url)}
 }
 function message(t){
   const img=typeof t.img==="string"&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(t.img)?'<img loading="lazy" alt="添付画像" src="'+t.img+'">':"";
   return '<small>'+esc(new Date(t.at).toLocaleString("ja-JP"))+'</small><p>'+esc(t.text)+'</p>'+img
 }
 function article(t){
   return '<article><b>'+esc(t.type)+'　'+esc(t.name)+' ・ '+esc(t.room)+'　'+Number(t.amount).toLocaleString()+' G</b><br>'+message(t)+Object.values(t.answers||{}).map(a=>'<details open><summary>運営からの返信</summary>'+message(a)+'</details>').join("")+'</article>'
 }
 // 受取人以外には台帳の一覧も登録先も公開しない。
 let busy=false, checked="",mine=false;
 function queue(amount,topic){
   if(!configured())return null;
   const id=crypto.randomUUID?.().replaceAll("-","")||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
   (P.owed146??={})[id]={a:amount,t:topic};return id
 }
 async function tick(){
   if(busy||!configured()||!P||exiting||!navigator.onLine||(online&&!connected))return;
   const pending=Object.entries(P.owed146||{});
   if(!online&&!pending.length)return;
   busy=true;
   try{
    const c=online?{f:fb,who:uid,ref:p=>fb.ref(db,p),read:async p=>(await fb.get(fb.ref(db,p))).val()}:await login("solo");
    for(let [id,o] of pending){
     const path="fees150/"+id;
     try{await c.f.set(c.ref(path),{amount:o.a,from:c.who,at:c.f.serverTimestamp(),paid:false,kind:"info"})}
     catch{if((await c.read(path))?.from!==c.who)continue}
     delete P.owed146[id];
    }
    if(pending.length)await saveNow();
    if(!online||exiting)return;
    if(checked!==uid+"/"+room){
     let r;
     try{r=await c.read("recipient150")}catch(e){if(!String(e).toLowerCase().includes("permission"))return}
     mine=r?.uid===uid&&r?.room===room;checked=uid+"/"+room
    }
    if(!mine)return;
    const snap=await fb.get(fb.query(c.ref("fees150"),fb.orderByChild("paid"),fb.equalTo(false),fb.limitToFirst(25)));
    const receipts=P.receipts150??={};
    for(const key of Object.keys(receipts)){
      if(!snap.hasChild(key)&&(await c.read("fees150/"+key+"/paid"))===true)delete receipts[key]
    }
    for(const [id,v] of Object.entries(snap.val()||{})){
     if(exiting||!connected||!Number.isSafeInteger(v.amount)||v.amount<100||!Number.isSafeInteger(P.gold+v.amount))continue;
     if(!receipts[id]){receipts[id]=1;P.gold+=v.amount}
     if(!await saveNow())break;
     await fb.set(c.ref("fees150/"+id+"/paid"),true);
     delete receipts[id];save()
    }
    if(snap.exists())updateHUD();
   }catch{}finally{busy=false}
 }
 function title(){
   const modal=document.createElement("dialog");modal.id="post150";document.body.append(modal);
   modal.innerHTML='<header>星の便り　／　お問い合わせ<button id="postClose" type="button">閉じる</button></header>'+
   '<form id="identify150"><label>冒険データ<select id="mode150"><option value="solo">ソロ ・ この端末</option><option value="member">マルチプレイ ・ 引き継ぎコード</option></select></label>'+
   '<section id="member150" hidden><input placeholder="ワールド ID" value="ASTRA" maxlength="18" id="world150" aria-label="ワールドID"><input type="password" id="code150" autocomplete="off" placeholder="引き継ぎコード" aria-label="引き継ぎコード"></section>'+
   '<small>1通につき100 G以上が必要です。返信の確認は無料です。ソロの返信は同じ端末とブラウザでご覧ください。</small><button type="submit">問い合わせ・返信履歴を開く</button><output></output></form>'+
   '<form id="send150" hidden><b id="bank150"></b><select aria-label="種類" id="type150"><option>お問い合わせ</option><option>バグ報告</option></select>'+
   '<textarea id="note150" rows="3" maxlength="1600" placeholder="内容を入力してください。引き継ぎコードや個人情報は書かないでください。" aria-label="内容"></textarea>'+
   '<label>画像を添付<input id="pic150" type="file" accept="image/*"></label><label>支払う合計ゴールド（最低100 G）<input id="sum150" type="number" min="100" step="1" required value="100"></label>'+
   '<small>本文と画像は運営に届きます。送信後の取り消しはできません。</small><button type="submit">金額を確認して送信</button><output></output><button type="button" id="reload150">自分への返信を更新</button></form><section class="letters150" id="mail150"></section>';
   const gate=$("identify150"),form=$("send150"),list=$("mail150");
   let session=null,locked=false;
   function setLock(on){locked=on;for(const b of modal.querySelectorAll("button,input,textarea,select"))b.disabled=on}
   modal.oncancel=e=>{if(locked)e.preventDefault()};
   $("postOpen").onclick=()=>{if(!P&&!joining){$("member150").hidden=$("mode150").value==="solo";modal.showModal()}};
   $("postClose").onclick=()=>modal.close();
   modal.onclose=()=>{session?.stop?.();if(session&&!session.solo)session.f.signOut(session.auth).catch(()=>{});session=null;list.replaceChildren();form.hidden=true;gate.hidden=false;gate.reset();form.reset();modal.querySelectorAll("output").forEach(o=>o.textContent="")};
   $("mode150").onchange=()=>{$("member150").hidden=$("mode150").value==="solo"};
   async function refreshPost(){
     const s=session;
     const raw=s.solo?localStorage.getItem(localKey):await s.read(s.path);
     const data=JSON.parse(raw||"null");
     if(!data)throw Error("この冒険データがありません。先にゲームを一度保存してください。");
     s.raw=raw;s.data=data;
     const path="letters150/"+s.who;
     const tickets=await s.read(path)||{};
     $("bank150").textContent=data.name+"　所持 "+data.gold.toLocaleString()+" G";
     const draw=tickets=>{if(s!==session)return;
       list.innerHTML="<b>受信箱と送信履歴</b>"+(Object.values(tickets).sort((a,b)=>b.at-a.at).map(article).join("")||"<small>まだ履歴はありません。</small>");
     };
     draw(tickets);
     if(!s.stop&&s.f.onValue)s.stop=s.f.onValue(s.ref(path),snap=>draw(snap.val()||{}),()=>{list.textContent="再接続して履歴を更新してください。"});
     form.hidden=false;gate.hidden=true
   }
   function run(f,cb){return async e=>{
    e.preventDefault();if(locked)return;if(!navigator.onLine){f.querySelector("output").textContent="オンラインでお試しください。";return}setLock(true);let out=f.querySelector("output");out.textContent="通信中…";
    try{out.textContent=await cb()||""}catch(err){out.textContent=error(err)}finally{setLock(false)}
   }}
   gate.onsubmit=run(gate,async()=>{
     const solo=$("mode150").value==="solo",world=solo?"SOLO":$("world150").value.trim().toUpperCase();
     if(!roomOK(world))throw Error("ワールドIDを確認してください。");
     const code=$("code150").value;$("code150").value="";
     const c=await login(solo?"solo":"member",code);
     session={...c,solo,world,path:"chars/"+c.who+"/"+world};
     await refreshPost();
   });
   $("reload150").onclick=run(form,refreshPost);
   form.onsubmit=run(form,async()=>{
     const s=session,amount=Number($("sum150").value),text=$("note150").value.trim();
     if(!validMoney(amount,s.data.gold))throw Error("100 G以上、所持金以下の整数を入力してください。");
     const img=await photo($("pic150").files[0]);
     if(!text&&!img)throw Error("本文または画像を入れてください。");
     if(!confirm(amount.toLocaleString()+" G を支払って送信しますか？"))return "";
     const current=s.solo?localStorage.getItem(localKey):await s.read(s.path);
     if(current!==s.raw)throw Error("所持金が変わりました。履歴を更新してください。");
     if(!s.solo){
       const active=await s.read("worlds/"+s.world+"/slots");
       if(Object.values(active||{}).some(v=>v.uid===s.who&&v.at>Date.now()-45000))throw Error("プレイ中です。保存して終了してからもう一度お試しください。");
     }
     const id=s.f.push(s.ref("letters150/"+s.who)).key;
     const body={name:s.data.name,room:s.world,type:$("type150").value,text,img,amount,at:s.f.serverTimestamp()};
     const updates={["letters150/"+s.who+"/"+id]:body,["fees150/"+id]:{from:s.who,amount,kind:"post",at:s.f.serverTimestamp(),paid:false}};
     const next=JSON.stringify({...s.data,gold:s.data.gold-amount,lastLetter150:id});
     if(s.solo)localStorage.setItem(localKey,next);else updates[s.path]=next;
     // 送信中に未確定のデータが履歴に混ざるのを防ぐ。
     if(s.stop){s.stop();s.stop=null}
     try{await s.f.update(s.ref("/"),updates)}
     catch(e){if(s.solo&&localStorage.getItem(localKey)===next)localStorage.setItem(localKey,current);throw e}
     form.reset();s.raw=next;s.data=JSON.parse(next);try{await refreshPost()}catch{return "送信済みです。履歴を更新してください。"}return "送信しました。返信はこの画面に届きます。"
   })
 }
 if($("postOpen")){title();setInterval(tick,45000);setTimeout(tick,6000)}
 return {queue,tick,login,esc,error,photo,article,message,validMoney,roomOK,configured}
})();
