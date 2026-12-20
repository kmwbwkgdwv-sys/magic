"use strict";
// v15.3. 配列の順序・各項目の基数は通信形式の一部。先頭3つは従来の肌・髪・髪色。
const Looks153=(()=>{
 const sw=s=>s.split(' ').map(v=>parseInt(v,16)), names=s=>s.split(' ');
 const options=[
 sw('d9a07a f0c8a4 b97a54 8a5638 5f3a28 c9b3a6 f6d8c3 d78e6f a96851 704537 432923 b1a0c3'),
 names('短髪 長い髪 束ね髪 逆立て おさげ 坊主 ボブ 刈り上げ 高い結び髪 ツインテール お団子 三つ編み 双団子 ウェーブ 巻き毛 ウルフ モヒカン 姫カット 横結び 銀月編み'),
 sw('39251c 8a4a24 d8aa64 e9e2d4 1c1a24 9c2f2f 4a6fa8 7a5aa8 17110e 593723 ab7154 d49976 f4c995 fff1c5 fffbfb aab6ca 65768e 28334a 30325c 4653a6 99dbff 2b8086 5cceb6 205348 819454 c45122 701c36 db6981 f7afbf e5b6f3 a580db 482b56'),
 sw('523621 21191e 946037 e8a537 668246 24815f 37c3ab 2c6071 3a90da 8ecef2 55469c af63c6 d96080 ad242b 8998a7 e2dbce'),
 names('自然 平行 つり眉 垂れ眉 太眉 細眉'),
 names('自然 切れ長 丸目 つり目 垂れ目 伏し目'),
 names('標準 丸顔 面長 シャープ 角張り 小顔'),
 names('標準 細身 がっしり 重厚 しなやか'),
 names('なし 口髭 顎髭 短い髭 長い髭 口髭＋顎髭'),
 names('なし 一閃 双線 紅の紋 星の雫 月の印 霜の紋 そばかす 泣きぼくろ'),
 names('なし 金の輪 銀の輪 翠玉 紅玉 蒼の雫 星飾り 黒曜石'),
 sw('d8c7a4 47382f 191e2d 38497c 316a9f 397e83 235446 777438 a4672a e1a44c 933538 6e2848 c98588 583877 9581ac ede6cd'),
 names('人族 森人 妖精 獣耳'),
 names('標準 小さめ 高め 幅広 細め'),
 names('自然 桜 茜 蜜桃 葡萄'),
 names('表示 隠す'),
 names('旅のシャツ 旅団コート 革の胴衣 術師ローブ 東方装束 宮廷服'),
 sw('8b6a3e f7ce77 b4cce4 30232a 528785 b12945 775496 d0794c 4564be f1efdf'),
 names('凛 柔'),
 names('自然 上げる 右流し 左流し センター ぱっつん 目隠れ 軽め'),
 names('短パン 革のズボン 飾り帯の脚衣'),
 names('軽装 革靴'),
 ];
 const limits=options.map(a=>a.length);
 const clean=a=>limits.map((n,i)=>Number.isInteger(a?.[i])&&a[i]>=0&&a[i]<n?a[i]:0);
 // 3桁の武器、区切り、2桁×5の防具、外見12桁。旧形式のドットは5個。
 const codes=Array.from({length:164},(_,i)=>i);
 const setIds=Array.from({length:56},(_,i)=>i<32?i+1:140+i-32);
 for(const b of setIds)codes.push(700+b+170*18);
 for(const b of setIds.slice(0,32))codes.push(700+b+170*27);
 const padded=(n,w)=>n.toString(36).padStart(w,'0');
 const saved=new WeakMap();
 const pack=(gear,face)=>{
   // 描画中は同じ配列を毎フレーム参照する。配列内の変更も検出する。
   const last=saved.get(face),key=gear.join()+':'+face.join();
   if(last?.key===key)return last.packet;
   let n=0n,a=clean(face);
   for(let i=a.length-1;i>=0;i--)n=n*BigInt(limits[i])+BigInt(a[i]);
   const s=padded(n,12);
   const packet=padded(gear[0],3)+'.'+gear.slice(1).map(v=>{
     const id=Math.floor(v/5),index=codes.indexOf(id);
     return padded((index>=0?index:Herald152.unpack(id).base)*5+v%5,2);
   }).join('')+s.slice(0,9)+'-'+s.slice(9);
   saved.set(face,{key,packet});return packet;
 };
 function unpack(s){
   if(!/^[a-z0-9]{3}\.[a-z0-9]{19}-[a-z0-9]{3}$/.test(s))return null;
   let n=0n;
   for(let c of s.slice(14).replace('-',''))n=n*36n+BigInt(parseInt(c,36));
   let a=limits.map(k=>{const v=Number(n%BigInt(k));n/=BigInt(k);return v});
   let gear=Array.from({length:6},(_,i)=>{
     let v=parseInt(i?s.slice(2+2*i,4+2*i):s.slice(0,3),36),id=Math.floor(v/5);
     return [i?(codes[id]??0):id,v%5];
   });
   return {gear,custom:a,skin:a[0],hair:a[1],tint:a[2],lady:!!a[18]};
 }
 const styles=['shirt','coat','jerkin','robe','garb','royal'];
 function dye(st,gear,v){
   for(let i=1;i<5;i++){
     if(gear[i][0]) continue;
     const row=st[i]=st[i].slice();
     if(v[11]||v[16]||v[17]||v[20]||v[21]){
       row[6]=options[11][v[11]];row[7]=tinted(row[6],0x271d23,.53);
       row[8]=options[17][v[17]];row[9]=options[3][v[3]];
     }
     if(i===2)row[1]=styles[v[16]];
     if(i===3)row[3]=['shorts','leather','robe'][v[20]];
     if(i===4&&v[21])row[4]='leather';
   }
 }
 // 共通の頭頂部を基準に、毛束を横・後ろへ流す。
 function hair(h,s,a,b){
   const {sweep,peb,tuft,finish}=Sculpt, gold=finish(0xe9bc68,1);
   const strand=(i,...pts)=>sweep(h,i%4?a:b,pts,6);
   if([6,11,13,15,17,19].includes(s)){
     const length=({6:.10,11:.064,13:.42,15:.19,17:.36,19:.25})[s];
     for(let i=0;i<33;i++){
       let t=.93+i*(TAU-1.86)/32,x=sin(t),z=cos(t),l=length+(s===15?.065*sin(i*7):.01*sin(i*3)),k=s===13?.036*sin(i*.7):0;
       strand(i,[x*.075,.153,z*.075,.017],[x*.117,.078,z*.13-.016,.023],[x*.119,-.015,z*.132-.022,.022],[x*(.13+k),-l*.70,z*.148-.018,.021],[x*(s===15?.18:.12)-k,-l,z*.145-.025,.002]);
     }
   }
   if(s===7||s===15){
     for(let i=-7;i<=7;i++)tuft(h,i%3?a:b,[.011*i,.15,.065],[.009*i+.073,.21-.001*i*i,-.152],.021,.043,.76);
   }
   if([8,9,18].includes(s)){
     for(let d of (s===8?[0]:s===9?[-1,1]:[1])){
       let x=d*.119,z=d?-.044:-.134,y=s===18?.032:.147;
       peb(h,gold,x,y,z,.042,.042,.036);
       for(let i=0;i<12;i++){
         let r=i*.524,j=.034*sin(r),k=.03*cos(r);
         strand(i,[x+j,y,z+k,.015],[x*1.39+j,y+.048,z-.062+k,.026],[x*1.68+j,y-.073,z-.126+k,.026],[x*1.46+j,y-.235,z-.119+k,.023],[x*1.65+j,y-.42+.04*cos(i),z-.162+k,.002]);
       }
     }
   }
   if(s===10||s===12){
     for(let d of (s===10?[0]:[-1,1])){
       let x=.116*d,y=d?.163:.211,z=d?-.024:-.075;
       peb(h,b,x,y,z,.072,.066,.072);
       for(let i=0;i<13;i++){let t=i*.483;peb(h,i%3?a:b,x+.048*sin(t),y+.004*cos(i),z+.046*cos(t),.028,.065,.028)}
       peb(h,gold,x,y-.048,z,.061,.012,.061);
     }
   }
   if(s===11||s===19){
     for(let d of s===11?[-1,1]:[1]){
       for(let i=0;i<12;i++){
         let x=d*(.127+.003*i+.009*cos(i*PI)),y=.017-.034*i,z=.027+.009*i+.08*Math.min(1,i/4);
         peb(h,i===10?gold:i%2?a:b,x,y,z,.025,.027,.025);
       }
     }
     if(s===19)for(let i=0;i<19;i++){let t=i*.15-1.35;peb(h,i%3?a:gold,sin(t)*.114,.094+.022*cos(t),cos(t)*.126,.018,.018,.017)}
   }
   if(s===14)for(let i=0;i<58;i++){let t=i*2.4,y=.01+.00355*i,r=Math.sqrt(1-((y-.068)/.16)**2);peb(h,i%5?a:b,.113*r*sin(t),y,.131*r*cos(t)-.015,.037,.043,.036)}
   if(s===16)for(let i=-8;i<=8;i++){
     let t=i*.226;tuft(h,i%3?a:b,[0,.083+.068*cos(t),.06*sin(t)],[.012*sin(i),.086+.244*cos(t),.224*sin(t)-.017],.035,.015,.7);
   }
   if(s===17)for(let d of [-1,1])for(let i=0;i<6;i++)strand(i,[.085*d,.108,.044,.011],[.108*d,.027,.097-.009*i,.014],[.111*d,-.119,.087-.009*i,.009]);
 }
 function bangs(h,v,a,b){
   const {sweep}=Sculpt;
   if(v===1)return;
   for(let i=-9;i<=9;i++){
     const u=i/10,dir=v===2?1:v===3?-1:v===4?Math.sign(i||1):0;
     let x=u*.09,tx=x*(dir?.73:1)+.047*dir,ty=v===5?.058:v===6?.103-.131*Math.exp(-((u+.37)**2)/.17):v===7?.086+.018*sin(i*9):.086-.084*Math.abs(u);
     sweep(h,i%4?a:b,[[x-.022*dir,.148,.087-.02*u*u,.011],[x,.106,.123-.038*u*u,.013],[(x+tx)*.5,(.106+ty)/2,.14-.036*u*u,.01],[tx,ty,.142-4.3*tx*tx,v===5?.005:.001]],6);
   }
 }
 function details(h,v,beard){
   const {sweep,peb,tuft,halo,drop,finish}=Sculpt;
   const skin=finish(options[0][v[0]],9),tint=options[2][v[2]],fur=finish(tint,3),k=v[8],p=v[9],e=v[10],ear=v[12],metal=finish(e===2?0xdce6f1:0xf4c052,1);
   if(k===3||k===4)beard(h,tint,k===4);
   if(k===2||k===5)for(let i=-6;i<=6;i++)tuft(h,fur,[i*.005,-.075,.12],[i*.004,-.186+.009*Math.abs(i),.115],.011,.009);
   for(let d of [-1,1]){
     if(k===1||k===5)for(let i=0;i<5;i++)tuft(h,fur,[d*.008,-.032,.14],[.065*d,-.05+i*.004,.121],.009,.008);
     if(ear===1||ear===2){
       let x=ear===1?.215:.158,y=ear===1?.083:.115;
       sweep(h,skin,[[d*.09,-.004,0,.032],[d*.13,.014,-.008,.027],[d*x,y,-.05,.001]],9);
       tuft(h,finish(0xb47661),[d*.111,.003,.018],[d*x*.92,y*.86,-.027],.011,.005);
     }
     if(ear===3){
       sweep(h,fur,[[d*.086,.132,-.013,.057],[d*.108,.217,.003,.041],[d*.138,.295,.022,.001]],9);
       tuft(h,finish(0xe2a691),[d*.099,.177,.039],[d*.132,.275,.039],.026,.006,.39);
     }
     if(e){
       const col=finish([0,0,0,0x27c389,0xc6294c,0x398fe8,0xffce54,0x251f38][e],1);
       peb(h,metal,.121*d,-.021,.021,.009,.009,.009);
       halo(h,metal,d*.128,-.045,.024,.023,.0036,20);
       if(e>2){
         drop(h,col,d*.13,-.086,.028,.014,.029,.013);
         if(e===6)drop(h,metal,d*.13,-.084,.028,.026,.008,.009);
       }
     }
     if((p===1&&d<0)||[2,3,6].includes(p)){
       const m=finish(p===6?0x7fdff3:p===3?0xb53642:0x5d3441);
       for(let i=0;i<(p===1?1:p===3?3:2);i++){
         let y=.001-i*.011;
         sweep(h,m,[[d*.039,y,.13,.0006],[d*.054,y-.006,.122,.0037],[d*.069,y-.008,.108,.003],[d*.087,y-.004,.082,.0004]],5);
       }
     }
     if(p===7)for(let i=0;i<15;i++){let j=(i*7)%15;peb(h,finish(0x693c2c),d*(.033+j*.0026),.002-.026*Math.abs(sin(i*11)),.13-j*.0015,.0019,.0019,.0019)}
   }
   if(p===8)peb(h,finish(0x381b24),-.056,.004,.122,.0028,.0028,.0028);
   if(p===4){drop(h,metal,.049,-.004,.126,.006,.014,.004);drop(h,metal,.049,-.004,.126,.011,.003,.004)}
   if(p===5)halo(h,metal,0,.065,.124,.012,.0026,15);
 }
 return {options,limits,clean,pack,unpack,dye,hair,bangs,details};
})();
