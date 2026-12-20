"use strict";
// 見た目だけを下書きにする。決定前は装備・セーブ・参加枠を変更しない。
const Maker153=(()=>{
 const {options,clean,limits}=Looks153;
 const labels=['肌の色','髪型','髪色','瞳の色','眉','目の形','輪郭','体格','髭','フェイスペイント','耳飾り','衣装の色','耳','鼻','唇','頭装備','上衣','縁取りの色','顔立ち','前髪','脚衣','足元'];
 const groups=[['ベース'],['顔',[18,6,0,5,3,4,13,14]],['髪',[1,19,2,8]],['装飾',[12,10,9,15]],['体・服',[7,16,11,17,20,21]]];
 const presets=[
 ['旅の始まり',[]],
 ['森の守り手',[1,11,12,5,1,2,3,4,0,0,3,6,1,1,3,1,1,1,1,4,1,1]],
 ['暁の剣士',[2,15,1,3,2,3,0,2,0,1,1,10,0,2,0,1,2,1,0,2,1,1]],
 ['白銀の巫女',[6,17,14,8,5,0,1,1,0,4,5,15,2,1,1,1,3,8,1,5,2,1]],
 ['砂海の王',[3,7,8,3,4,1,4,3,3,0,1,8,0,3,0,1,5,1,0,1,1,1]],
 ['夜月の魔女',[5,13,18,11,3,4,2,4,0,5,6,13,1,4,4,1,3,2,1,3,2,1]],
 ['若葉の狩人',[7,8,22,6,1,2,1,1,0,7,3,7,3,1,3,1,2,4,1,7,0,1]],
 ['紅蓮の術師',[9,10,26,13,2,3,3,0,2,3,4,2,1,2,0,1,4,5,0,1,2,1]],
 ['風の踊り子',[8,12,27,2,5,2,5,4,0,0,1,12,0,0,1,1,4,1,1,4,0,0]],
 ['蒼き騎士',[0,2,15,9,0,0,4,2,0,6,2,4,0,0,0,1,5,2,0,3,1,1]],
 ['雪嶺の賢者',[10,1,3,14,4,5,2,0,4,0,0,3,0,3,0,1,3,9,0,4,2,1]],
 ['宵闇の斥候',[11,18,31,13,1,1,3,1,0,8,7,2,2,1,4,1,1,6,1,6,1,1]]
 ].map(([name,a])=>[name,clean(a)]);
 const cssHex=v=>'#'+v.toString(16).padStart(6,'0');
 const dialog=document.createElement("dialog");
 dialog.id="make153";
 dialog.setAttribute("aria-labelledby","creator153");
 dialog.innerHTML=`
   <div class="mShell">
     <div class="mTitle"><span>✦</span><strong id="creator153">キャラメイク</strong><small>ASTRAVEIL</small></div>
     <div class="mIdentity"><strong id="mName"></strong><span id="mWorld"></span></div>
     <div class="mStage">
       <canvas id="mCanvas" aria-label="キャラクターの立体プレビュー。左右にドラッグで回転"></canvas>
       <div class="mRing"></div>
       <button type="button" data-op="left" aria-label="左に回す">‹</button><button type="button" data-op="right" aria-label="右に回す">›</button>
       <div class="mTip">‹　ドラッグで回転　›</div>
     </div>
     <div class="mPreview">
       <button type="button" data-op="zoom" id="mZoom"></button>
       <button type="button" data-op="gear" id="mGear"></button>
       <button type="button" data-op="front">正面</button>
     </div>
     <div class="mPanel">
       <div class="mTabs">${groups.map(([label],i)=>'<button type="button" data-tab="'+i+'">'+label+'</button>').join('')}</div>
       <div id="mScroll" tabindex="0"></div>
       <div class="mActions"><button type="button" data-op="roll">ランダム</button><button type="button" data-op="undo">↶　戻す</button><button type="button" data-op="reset">最初の姿</button></div>
     </div>
     <div class="mFooter"><button type="button" data-op="cancel">キャンセル</button><button type="button" data-op="ok" id="mOk"></button></div>
   </div><div class="mRotate">画面を横向きにしてください</div>`;
 document.body.append(dialog);
 let stage,lens,doll,profile,resolveOpen,mode,tab,original,draft,history153,drag,spin,zoom,gear,dirty,lastPaint=0;
 const cv=$('mCanvas'),scroll=$('mScroll'),current=()=>draft.join()===original.join();
 function render(){
   let markup='';
   if(!tab){
     markup='<div class="mNote">好きな姿を選んで、顔や髪、衣装を調整できます。</div><div class="mPresets">'+presets.map(([name,a],i)=>
       '<button type="button" data-style="'+i+'" style="--accent:'+cssHex(options[11][a[11]])+'"><img src="icons/look153-'+i+'.webp" draggable="false" alt=""><span>'+name+'</span><i>'+[0,2,3,11,17].map(k=>'<b style="background:'+cssHex(options[k][a[k]])+'"></b>').join('')+'</i></button>').join('')+'</div>';
   }else{
     if(tab===4)markup+='<div class="mNote">衣装は初期装備の見た目に反映されます。体格で能力値は変わりません。</div>';
     if(tab===3)markup+='<div class="mNote">頭装備を隠しても性能は変わりません。仲間からも同じ姿で見えます。</div>';
     for(let k of groups[tab][1]){
       let colors=typeof options[k][0]==='number';
       markup+='<div class="mLabel">'+labels[k]+'<small>'+limits[k]+' 種</small></div><div class="'+(colors?'mSwatches':'mChoices')+'">'+options[k].map((v,i)=>
         '<button type="button" data-key="'+k+'" data-val="'+i+'"'+(colors?' aria-label="'+labels[k]+' '+(i+1)+'" style="--sw:'+cssHex(v)+'"':'')+'>'+(colors?'':v)+'</button>').join('')+'</div>';
     }
   }
   scroll.classList.toggle("mBase",tab===0);
   scroll.innerHTML=markup;scroll.scrollTop=0;
   dialog.querySelector('[data-op=roll]').textContent=['全体ランダム','顔ランダム','髪ランダム','装飾ランダム','体・服ランダム'][tab];
   refresh153();
 }
 function refresh153(){
   dirty=true;
   for(let b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',+b.dataset.tab===tab);
   for(let b of scroll.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',draft[b.dataset.key]===+b.dataset.val);
   for(let b of scroll.querySelectorAll('[data-style]'))b.setAttribute('aria-pressed',draft.join()===presets[b.dataset.style][1].join());
   dialog.querySelector('[data-op=undo]').disabled=!history153.length;
   dialog.querySelector('[data-op=reset]').disabled=current();
   $('mZoom').textContent=zoom?'全身を見る':'顔を拡大';
   $('mGear').textContent=gear?'旅装を見る':'装備を見る';
   $('mGear').hidden=!profile.equip.some(g=>g&&!g.plain&&!g.initial9);
   $('mOk').textContent=({tailor:'この姿を保存',register:'登録して参加',join:'この姿で参加',return:current()?'そのまま参加':'変更して参加'})[mode]+'　✦';
 }
 function edit(a){
   if(a.join()===draft.join())return;
   history153.push(draft);if(history153.length>50)history153.shift();
   draft=a;
 }
 function close(ok){
   if(!resolveOpen)return;
   // 旧版の3項目をそのまま確定した場合も、次回から作成済みと認識する。
   const done=resolveOpen,result=draft.slice();
   resolveOpen=null;profile=null;drag=null;dialog.close();done(ok?result:null);
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close(false)});
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||!resolveOpen)return;
   const d=b.dataset;
   if(d.tab!=null){
     tab=+d.tab;zoom=tab>0&&tab<4;gear=false;
     render();return;
   }
   if(d.style!=null){edit(presets[d.style][1].slice());gear=false;spin=0}
   if(d.key!=null){
     const a=draft.slice();a[d.key]=+d.val;edit(a);
     if(d.key==='15')gear=true;
     if([11,16,17,20,21].includes(+d.key))gear=false;
   }
   switch(d.op){
     case 'ok':close(true);return;
     case 'cancel':close(false);return;
     case 'roll':{
       const a=draft.slice();
       for(let k of (tab?groups[tab][1]:limits.keys()))a[k]=Math.floor(Math.random()*limits[k]);
       if(!tab){a[15]=1;if(Math.random()<.72)a[8]=0;}
       edit(a);gear=false;break;
     }
     case 'reset':edit(original.slice());gear=mode==='return'||mode==='tailor';spin=0;break;
     case 'undo':if(history153.length)draft=history153.pop();break;
     case 'front':spin=0;break;
     case 'zoom':zoom=!zoom;break;
     case 'gear':gear=!gear;break;
     case 'left':spin-=PI/4;break;
     case 'right':spin+=PI/4;break;
   }
   refresh153();
 });
 cv.onpointerdown=e=>{if(!e.isPrimary)return;cv.setPointerCapture(e.pointerId);drag=e.clientX};
 cv.onpointermove=e=>{if(drag!=null&&e.isPrimary){spin+=(e.clientX-drag)*TAU/cv.clientWidth;drag=e.clientX}};
 cv.onpointercancel=cv.onlostpointercapture=cv.onpointerup=()=>drag=null;
 function build(){
   stage=new T.Scene();lens=new T.PerspectiveCamera(27,1,.025,35);
   stage.add(new T.HemisphereLight(0xeaf4ff,0xe3bcc2,1.32));
   for(const [c,n,x,y,z] of [[0xffe7c8,2.15,-3,4,4],[0x82dbff,3.4,3,3,-3],[0xffca86,1.3,-2,1,-3]]){
     let l=new T.DirectionalLight(c,n);l.position.set(x,y,z);stage.add(l);
   }
   const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
     depthWrite:false,depthTest:false,
     vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=vec4(p,.99,1.);}',
     fragmentShader:`varying vec2 p;
       float star(vec2 q){return fract(sin(dot(q,vec2(197.2,351.7)))*5349.12);}
       void main(){
         float f=max(0.,1.-length((p-vec2(0.,.1))*vec2(.9,.81)));
         vec3 c=mix(vec3(.022,.062,.132),vec3(.168,.408,.507),pow(f,1.4));
         vec2 a=p*14.;float n=star(floor(a));
         c+=vec3(.65,.84,1.)*max(0.,1.-length(fract(a)-.5)*23.)*step(.72,n)*n;
         float r=length(p*vec2(1.,.93));
         c+=vec3(.53,.44,.24)*(.28*(1.-smoothstep(0.,.004,abs(r-.78)))+.4*(1.-smoothstep(0.,.003,abs(r-.757))));
         gl_FragColor=vec4(c,1.);
       }`
   }));
   bg.frustumCulled=false;bg.renderOrder=-999;stage.add(bg);
   let base=new T.Mesh(new T.CylinderGeometry(.68,.74,.075,64),mat(0x213751));
   base.position.y=-.05;stage.add(base);
   for(let r of [.6,.66])Sculpt.halo(stage,gold,0,-.008,0,r,.006,72).rotation.x=PI/2;
   doll=Wardrobe.actor();stage.add(doll);
 }
 function draw(ms){
   if(!resolveOpen||!renderer||!cv.clientWidth||!cv.clientHeight)return;
   // 変化が呼吸だけのときは GPU からの転送回数を抑える。
   if(!dirty&&drag==null&&ms>lastPaint&&ms-lastPaint<45)return;
   lastPaint=ms;
   if(!stage)build();
   if(dirty){
     const equip=gear?profile.equip:starter(),hand=Temper.active(equip[0]);
     Wardrobe.dress(doll,Wardrobe.fitOf({equip,face:draft}),hand.wt??0,hand.el||0);
     dirty=false;
   }
   animateHuman(doll,ms/1000,0,0,0);doll.rotation.y=spin;
   doll.userData.prop.visible=gear&&!zoom&&!profile.equip[0].plain&&!Temper.broken(profile.equip[0]);
   const k=renderer.getPixelRatio(),scale=Math.min(2,view.width/cv.clientWidth,view.height/cv.clientHeight);
   let w=Math.floor(cv.clientWidth*scale),h=Math.floor(cv.clientHeight*scale);
   if(!w||!h)return;
   if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
   lens.aspect=w/h;lens.updateProjectionMatrix();
   const y=zoom?1.625:.939;
   lens.position.set(0,y+(zoom?.01:.21),(zoom?1.22:gear&&profile.equip[2].rank>=3?5.76:4.72)*Math.max(1,(zoom?.88:.67)/lens.aspect));
   lens.lookAt(0,y,0);
   const fog=sight.value;
   try{
     sight.value=0;
     renderer.setScissorTest(true);renderer.setViewport(0,0,w/k,h/k);renderer.setScissor(0,0,w/k,h/k);
     renderer.render(stage,lens);
     cv.getContext('2d').drawImage(view,0,view.height-h,w,h,0,0,w,h);
   }finally{
     renderer.setScissorTest(false);renderer.setViewport(0,0,view.width/k,view.height/k);sight.value=fog;
   }
 }
 function open(p,world,kind){
   if(resolveOpen)return Promise.resolve(null);
   mode=kind;profile=p;history153=[];tab=0;spin=0;zoom=false;drag=null;
   gear=mode==='return'||mode==='tailor';
   original=gear?clean(p.face):presets[1][1].slice();draft=original.slice();
   $('mName').textContent=p.name+'　Lv.'+p.lv;
   $('mWorld').textContent=kind==='tailor'?world:'ワールド　'+world;
   render();dialog.showModal();
   return new Promise(done=>{resolveOpen=done});
 }
 // ワールドのセーブにある確定済みの外見を使う。端末の記録や設定値が0かどうかに依存しない。
 function completed(p){
   const face=p?.face;
   return Array.isArray(face)&&face.length>=limits.length&&
     limits.every((count,i)=>Number.isInteger(face[i])&&face[i]>=0&&face[i]<count);
 }
 return {open,completed,active:()=>!!resolveOpen,draw,cancel:()=>close(false)};
})();
