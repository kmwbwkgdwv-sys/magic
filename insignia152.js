"use strict";
// 装備の形を名前に結び付ける。基本の輪郭、枝数、傾き、意匠番号。
// 旧セーブと同じ外見番号を使い、銘品・職業・戦斧・属性派生は拡張番号で送る。
const Herald152=(()=>{
 const series=[
 "road2","oak3","keep3","leaf4","hive3","wing4","shard4","star5","moon2","wing6","sun8",
 "fang3","ghost3","bolt3","oak5","fang2","sun5","wave3","fire3","moon3",
 "fang5","star7","keep5","oak7","keep4","horn4","wave5","fire6","moon5","horn6","star4","ghost6",
 "shard5","wave4","shard3","star6","bolt2","ghost4","sun4","wing5","sun9","leaf3","leaf5","oak6",
 "wave2","fire4","keep6","moon4","leaf7","wave6","fire2","bolt4","fire7","leaf6","ghost2","moon6"
 ];
 const relic=["fang4","fang2","shard3","star6","road3","star4","wing5","wing3","sun4","oak6","leaf4","leaf2","keep3","fang2","road2","sun6","wave3","hive2","wave4","wave2","hive3","fire5","horn4","fire3","moon3","moon2","moon4"];
 const forge=["shard4","leaf4","wave4","ghost5","fire5","star7"];
 const elem=["keep","fire","wave","shard","bolt","wing","hive","sun","moon"];
 const gifts=new Map(jobs.map(j=>[j.name+"の"+weaponNames[j.type],j.id]));
 function code(g,base){
   if(g.gift&&gifts.has(g.name))return 200+gifts.get(g.name);
   if(!base||g.sig!=null||g.forged!=null||g.eclipse||g.relic)return base;
   const n=(g.axe?1:0)+(g.artisan144?2:0)+(g.name?.startsWith("至宝・")?3:0);
   if(!n && !(g.el&&g.set!=null))return base;
   return 700+base+170*((g.el||0)+9*n);
 }
 function unpack(v){
   if(v>=700){
     const k=Math.floor((v-700)/170),n=Math.floor(k/9);
     return {base:(v-700)%170,el:k%9,axe:n===1,crest:n===2,royal:n===3};
   }
   const job=v>=200?jobs[v-200]:null;
   return {base:job?70+(job.el||0):v>=200?1:v,el:job?.el||0,job,axe:v>=130&&v<=135};
 }
 const cache=new Map();
 function look(v){
   if(cache.has(v))return cache.get(v);
   const u=unpack(v),b=u.base,j=u.job;
   let value=b>=140?series[b-108]:b===136?"moon7":b>=120?forge[b%10]:b>=70?elem[b-70]+"3":b>=40?relic[b-40]:series[b-1];
   if(j){
      let f=elem[u.el],name=j.name;
      for(const [re,k] of [[/竜|龍|魔王|鬼/,"horn"],[/鋼|騎士|砦/,"keep"],[/獣|狼|虎/,"fang"],[/樹|森|薬/,"oak"],[/光|陽|聖/,"sun"],[/月|宵/,"moon"],[/星|天球/,"star"],[/羽|翼|鳥|鷲/,"wing"],[/風|嵐/,"leaf"],[/呪|亡|死/,"ghost"]])if(re.test(name)){f=k;break}
      value=f+(2+((j.id+2*j.tier)%5));
   }
   const formal=value||"road2",family=formal.slice(0,-1), count=+formal.at(-1);
   const turn=((v*37)%19-9)*.033;
   const q={...u,family,count,turn,id:v};
   if(cache.size>720)cache.clear();cache.set(v,q);return q;
 }
 // 半分の紋章を定義し、両側へ展開。各点は中心からの距離、高さ、鎬の幅。
 function strokes(q){
   const {family:f,count:n,turn:t}=q,paths=[];
   const add=(...line)=>paths.push(line);
   const fan=(k,fn)=>{for(let i=0;i<k;i++)fn(i/Math.max(1,k-1),i)};
   const stem=[0,0,.13];
   switch(f){
   case "road":add(stem,[.5,.24,.16],[.94,.08,.02]);add([.42,.2,.13],[.6,-.27,0]);break;
   case "keep":fan(n,(a,i)=>{const x=.22+.72*a,h=(i%2?.36:.7)-a*.27;add([x*.82,0,.17],[x,h,.14],[x,h+.18,0])});add(stem,[1,.03,.105]);break;
   case "leaf":fan(n,(a,i)=>add(stem,[.43+.12*a,.48-.72*a,.17],[.52+.51*a,1.03-1.48*a,0]));break;
   case "oak":add(stem,[.53,.23,.1],[.79,.7,.055],[.66,1.07,0]);fan(n-1,(a,i)=>add([.34+.41*a,.14+.49*a,.066],[.66+.4*a,.12+.67*a,.121],[1.05+.14*a,.22+.8*a,0]));break;
   case "hive":fan(n,(a,i)=>{let x=.4+.33*(i%2),y=.68*a;add([x-.32,y,.06],[x-.15,y+.24,.06],[x+.15,y+.24,.06],[x+.32,y,.06],[x+.15,y-.24,.06],[x-.15,y-.24,.06],[x-.32,y,.06])});break;
   case "wing":fan(n,a=>add(stem,[.55,.43-.67*a,.14],[1.28-.33*a,1.03-1.43*a,0]));break;
   case "moon":add(stem,[.57,-.07,.14],[.89,.23,.135],[.96,.65,.088],[.68,1.06,0]);fan(n-1,a=>add([.55,.02,.065],[.44+.42*a,.48+.13*a,0]));break;
   case "sun":case "star":fan(n,(a,i)=>{const k=(a-.25)*2.15,h=f==="sun"?1.02:i%2?.64:1.21;add(stem,[.39*cos(k),.39*sin(k),.137],[h*cos(k),h*sin(k),0])});break;
   case "fang":add(stem,[.62,.12,.23],[.86,1.06,0]);fan(n-1,a=>add([.32+.47*a,.15,.14],[.46+.45*a,-.38+.18*a,.087],[.32+.62*a,-.69+.32*a,0]));break;
   case "bolt":fan(n,a=>add(stem,[.45,.68-.89*a,.125],[.47,.36-.86*a,.12],[1.13,1.04-1.17*a,0]));break;
   case "horn":add(stem,[.59,.08,.22],[1,.49,.15],[.89,.91,.099],[.48,1.26,0]);fan(n-1,a=>add([.42+.4*a,.1+.33*a,.08],[.78+.52*a,-.44+.93*a,0]));break;
   case "wave":case "ghost":fan(n,a=>add(stem,[.37,.52-.85*a,.135],[.77,.29-.67*a,.089],[1.06,.56-.93*a,.067],[f==="wave"?.98:1.18,f==="wave"?.92-1.03*a:.27-1.1*a,0]));break;
   case "fire":fan(n,a=>add(stem,[.25+.44*a,.36-.62*a,.15],[.53+.41*a,.56-.73*a,.1],[.41+.72*a,1.24-1.21*a,0]));break;
   default:fan(n,a=>add(stem,[.22+.51*a,.54-.64*a,.14],[.43+.69*a,1.23-1.52*a,0]));
   }
   if(q.el||q.crest||q.royal){
     const k=q.el||6;
     add(stem,[.22,-.25,.11],[.36+.065*k,-.46,.09],[.28+.1*k,-.66+.025*k,0]);
     if(q.crest||q.royal)add(stem,[.24,.91,.11],[.06,1.37,0]);
   }
   return paths.map(line=>line.map(([x,y,w])=>[x-y*t*.5,y+x*t,w]));
 }
 // 剣、槍の刃幅の推移。刃先の長さや当たり判定は変化させない。
 function blade(q){
   const f=q.family;
   const p=[[0,1.04]];
   if(["fire","bolt","fang","horn","shard"].includes(f)){
     for(let i=0;i<q.count;i++){const a=.12+i*.69/q.count;p.push([a,1.75-.61*a],[a+.42/q.count,.81-.19*a])}
   }else if(["moon","leaf","wave","ghost","oak"].includes(f)){
     for(let i=1;i<=13;i++){const a=i/15;p.push([a,.99+.41*sin(a*PI*(q.count*.5+1))+.35*a])}
   }else p.push([.09,1.5],[.16,.8],[.58,.87],[.59+.033*q.count,1.48+q.turn],[.9,.75]);
   return [...p,[1,.004]];
 }
  // 同じ稜線から小さな七宝画を描く。画像を持つ専用武器と初期装備は既存原画を使用。
  const pictures=new Map();
  const bases=[
   "M47 65L46 89H54L53 65Z",
   "M48 42L46 92L50 97L54 92L52 42Z M50 9L61 27L50 47L39 27Z",
   "M45 63L44 81L50 96L56 81L55 63Z",
   "M9 35Q24 40 29 27L50 19L71 27Q76 40 91 35Q81 51 64 35L50 32L36 35Q19 51 9 35ZM9 35L50 88L91 35L50 79Z M47 82L50 10L53 82Z",
   "M47 41H53L54 92L50 96L46 92ZM50 5L59 18L77 24L57 32L50 52L43 32L23 24L41 18Z",
   "M30 88L24 70L11 47L12 31L23 29L23 16L36 14L38 31L41 10L54 10L55 28L61 12L74 16L71 36L79 23L87 26L78 67L72 90Z",
   "M47 35H53V92L50 99L47 92Z",
   "M8 25Q30 16 50 31Q70 16 92 25V82Q68 76 50 91Q32 75 8 82ZM50 31V91M13 31L13 75M87 31L87 75",
   "M45 40H55V94H45ZM14 17H86V47H14ZM10 12H24V53H10ZM76 12H90V53H76Z",
   "M35 87Q6 61 17 18L8 10Q29 5 30 28L23 36Q22 60 43 72H57Q78 60 77 36L70 28Q71 5 92 10L83 18Q94 61 65 87ZM24 38H76M37 38V70M50 38V73M63 38V70",
   "M47 26H53V94H47ZM45 25Q25 26 17 7Q1 40 20 55Q30 37 45 39ZM55 25Q75 26 83 7Q99 40 80 55Q70 37 55 39Z",
   "M21 54Q19 19 50 16Q81 19 79 54L75 79L60 90L63 57L54 61L50 77L46 61L37 57L40 90L25 79ZM28 47L46 51L28 55ZM72 47L54 51L72 55Z",
   "M37 16Q50 33 63 16L88 29L83 51L70 48L68 65L77 83L50 93L23 83L32 65L30 48L17 51L12 29ZM27 74L50 80L73 74M31 61L50 67L69 61",
   "M27 18L50 9L73 18L70 55L62 82L50 93L38 82L30 55ZM30 44L50 62L70 44M36 63L50 73L64 63",
   "M27 15H65L59 55L69 67L88 75L91 86L20 88L24 62ZM24 78L89 80M25 36L62 31M26 51L57 47",
   "M14 13Q50 74 86 13Q50 87 14 13ZM50 35L71 59L50 92L29 59Z"
  ];
  function icon(g){
    const code=Wardrobe.codeOf(g);
    if(!code||g.sig!=null||g.eclipse)return "";
    const t=g.slot?10+g.slot:g.axe?10:g.wt||0,key=code+"-"+t+"-"+g.rank;
    if(pictures.has(key))return pictures.get(key);
    const q=look(code),s=Wardrobe.styleOf(code,g.slot).slice(),hex=v=>"#"+v.toString(16).padStart(6,"0"),
      wood=q.base===2||q.base===49, core=wood?"#d9b178":hex(s[9]),metal=wood?"#d7984f":hex(s[8]),main=wood?"#9c6029":hex(s[6]),low=wood?"#552c13":hex(s[7]),brass=wood?"#fbd696":g.rank>=3?"#ffe7a4":"#edf2ff";
    const [y,w]=[[67,24],[28,24],[64,22],[29,30],[29,23],[57,30],[33,16],[54,28],[31,26],[66,24],[34,25],[37,34],[37,39],[32,32],[23,25],[59,34]][t];
    let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="m" x2=".87" y2=".42"><stop stop-color="'+low+'"/><stop offset=".24" stop-color="'+main+'"/><stop offset=".46" stop-color="'+brass+'"/><stop offset=".56" stop-color="'+main+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient><radialGradient id="g"><stop stop-color="white"/><stop offset=".38" stop-color="'+core+'"/><stop offset="1" stop-color="'+main+'"/></radialGradient></defs>';
    const path=(p,c,e,r=1.5)=>'<path d="'+p+'" fill="'+c+'" stroke="'+e+'" stroke-width="'+r+'" stroke-linejoin="round"/>';
    const diag=[0,1,2,3,4,6,8,10].includes(t);
    svg+='<g transform="rotate('+(diag?39:0)+' 50 50)">';
    svg+=path(bases[t],"url(#m)",metal);
    for(const d of [-1,1]){
      if([0,2,6].includes(t))svg+=path("M50 "+y+blade(q).map(([u,f])=>"L"+(50+d*f*(t===6?6:t===0?7:10)).toFixed(1)+" "+(y-(y-4)*u).toFixed(1)).join("")+"Z",d===1?main:brass,metal,1);
      for(const stroke of strokes(q)){
        const points=stroke.map(([x,a,r])=>[50+d*w*x,y-w*a,r*w*.84]);
        const xy=(a,b)=>a.toFixed(1)+" "+b.toFixed(1);
        const contour=points.map(([a,b,r])=>xy(a,b-r)).concat(points.slice().reverse().map(([a,b,r])=>xy(a-r*.42,b+r)));
        svg+=path("M"+contour.join("L")+"Z","url(#m)",metal,1);
      }
    }
    svg+=path("M50 "+(y-12)+"l8 12 -8 12 -8 -12Z","url(#g)",brass,2)+'</g></svg>';
    const result='<i class="itile device152" aria-hidden="true" style="--edge7:'+colors[g.rank]+';background-image:url(data:image/svg+xml,'+encodeURIComponent(svg).replaceAll("(","%28").replaceAll(")","%29")+')">'+(g.el?"<b>"+elements[g.el]+"</b>":"")+'</i>';
    if(pictures.size>256)pictures.clear();pictures.set(key,result);return result;
  }
 return {code,unpack,look,strokes,blade,icon};
})();
