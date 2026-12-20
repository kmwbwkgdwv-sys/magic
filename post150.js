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
 let busy=false, checked="",checkedAt=0,mine=false;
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
    // v15.1: 受取人は引き継ぎコード（アカウント）で決まり、どのワールドで遊んでいても受け取れる。
    if(checked!==uid||Date.now()-checkedAt>600000){
     let r;
     try{r=await c.read("recipient150")}catch(e){if(!String(e).toLowerCase().includes("permission"))return}
     mine=r?.uid===uid;checked=uid;checkedAt=Date.now()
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
 // v15.1: お問い合わせは1つの窓口にまとめた。引き継ぎコードも、ソロとマルチの選択も要らない。
 // 送り主はこの端末の匿名アカウントで、返信はこの端末に届く。支払いは、今遊んでいる冒険者の所持金から。
 let modal=null,session=null,stopWatch=null,locked=false;
 const kinds=["お問い合わせ","バグ報告"];
 function build(){
   modal=document.createElement("dialog");modal.id="post150";document.body.append(modal);
   modal.innerHTML='<header>星の便り　／　お問い合わせ・バグ報告<button id="postClose" type="button">閉じる</button></header>'+
   '<form id="send150"><div class="who151" id="bank150"></div>'+
   '<div class="kinds151" role="radiogroup" aria-label="種類">'+kinds.map((k,i)=>'<label><input type="radio" name="kind150" value="'+k+'"'+(i?"":" checked")+'><span>'+k+'</span></label>').join("")+'</div>'+
   '<textarea id="note150" rows="4" maxlength="1600" placeholder="困っていること・見つけた不具合を書いてください。引き継ぎコードや個人情報は書かないでください。" aria-label="内容"></textarea>'+
   '<div class="row151"><label>画像（なくてもよい）<input id="pic150" type="file" accept="image/*"></label><label>支払うゴールド（100 G から）<input id="sum150" type="number" min="100" step="1" value="100" inputmode="numeric"></label></div>'+
   '<button type="submit" id="go150">送信する</button><output></output></form>'+
   '<p class="hint151" id="hint150" hidden></p>'+
   '<section class="letters150" id="mail150"></section>';
   const form=$("send150"),out=form.querySelector("output");
   modal.oncancel=e=>{if(locked)e.preventDefault()};
   $("postClose").onclick=()=>{if(!locked)modal.close()};
   modal.onclose=()=>{stopWatch?.();stopWatch=null;out.textContent=""};
   form.onsubmit=async e=>{
     e.preventDefault();if(locked||!P)return;
     out.textContent="";
     const amount=Number($("sum150").value),text=$("note150").value.trim(),kind=form.querySelector("input[name=kind150]:checked")?.value||kinds[0];
     if(!navigator.onLine)return out.textContent="オンラインのときに送ってください。";
     if(!validMoney(amount,P.gold))return out.textContent="100 G 以上、所持金（"+P.gold.toLocaleString()+" G）以下で入れてください。";
     lock(true);out.textContent="送信中…";
     try{
       const img=await photo($("pic150").files[0]);
       if(!text&&!img)throw Error("内容か画像を入れてください。");
       if(!confirm(amount.toLocaleString()+" G を支払って送信しますか？")){out.textContent="";return}
       if(!P)throw Error("冒険を終えたので送れませんでした。");
       if(!validMoney(amount,P.gold))throw Error("所持金が足りません。");
       session??=await login("solo");
       const s=session,id=s.f.push(s.ref("letters150/"+s.who)).key;
       const body={name:String(P.name||"冒険者").slice(0,40),room:typeof online!=="undefined"&&online&&roomOK(String(room||""))?room:"SOLO",type:kind,text,img,amount,at:s.f.serverTimestamp()};
       await s.f.update(s.ref("/"),{["letters150/"+s.who+"/"+id]:body,["fees150/"+id]:{from:s.who,amount,kind:"post",at:s.f.serverTimestamp(),paid:false}});
       // 届いてから所持金を引く。
       P.gold-=amount;P.lastLetter150=id;
       try{updateHUD()}catch{}
       try{await saveNow()}catch{save()}
       form.reset();bank();
       out.textContent="送信しました。運営からの返信は、この画面のいちばん下に届きます。";
       if(!stopWatch)watch();
     }catch(err){out.textContent=error(err)}finally{lock(false)}
   };
 }
 function lock(on){locked=on;for(const b of modal.querySelectorAll("button,input,textarea"))b.disabled=on}
 function bank(){
   const inGame=!!P;
   $("send150").hidden=!inGame;$("hint150").hidden=inGame;
   if(inGame)$("bank150").innerHTML='<b>'+esc(P.name)+'</b>　所持 '+P.gold.toLocaleString()+' G<small>　この冒険者の所持金から支払います。1通 100 G から。返信を読むのは無料です。</small>';
   else $("hint150").textContent="送るときは、ゲームを始めて冒険メニューの「お問い合わせ」から。ソロでもマルチでも同じです。ここでは運営からの返信を読めます。";
 }
 function draw(letters){
   const list=$("mail150"),rows=Object.values(letters||{}).filter(t=>t&&t.at).sort((a,b)=>b.at-a.at);
   const replies=rows.reduce((n,t)=>n+Object.keys(t.answers||{}).length,0);
   list.innerHTML="<b>この端末から送った便り　"+rows.length+" 通"+(replies?" ・ 運営からの返信 "+replies+" 件":"")+"</b>"+(rows.map(article).join("")||"<small>まだ送った便りはありません。返信はここに届きます。</small>");
 }
 function watch(){
   const s=session;if(!s)return;
   stopWatch?.();
   stopWatch=s.f.onValue(s.ref("letters150/"+s.who),snap=>{if(s===session)draw(snap.val()||{})},()=>{$("mail150").innerHTML="<small>履歴を読み込めませんでした。開き直してください。</small>"});
 }
 async function open(){
   if(!modal)build();
   bank();
   if(!modal.open)modal.showModal();
   const list=$("mail150");
   if(!configured()){list.innerHTML="<small>通信設定が未完了のため、いまは送れません。</small>";$("go150").disabled=true;return}
   $("go150").disabled=false;
   list.innerHTML="<small>返信を確認しています…</small>";
   try{session??=await login("solo");watch()}
   catch(err){list.innerHTML="<small>"+esc(error(err))+"</small>"}
 }
 const isOpen=()=>!!modal?.open;
 if($("postOpen")){$("postOpen").onclick=()=>{if(typeof joining==="undefined"||!joining)open()};setInterval(tick,45000);setTimeout(tick,6000)}
 return {queue,tick,login,esc,error,photo,article,message,validMoney,roomOK,configured,open,isOpen}
})();
