"use strict";
// 1マス128px、1枚16列×12行。絵の番号は表示用で、セーブや通信には加えない。
const GearArt1563 = (() => {
  const weapons = ["剣","杖","短剣","弓","聖杖","拳甲","槍","魔導書","錬金槌","竪琴","戦斧"];
  const brands = ["氷晶","星の欠片","天空石","香木","獣の皮","琥珀","毒袋","溶岩石","月の涙",
    "銀嶺","虚天","日輪","樹海王","赤壁","深碧","灰燼王","月詠"];
  const grade = ["#ebeff5","#8de8cb","#8ec4ff","#d9a0ff","#ffce76"];
  function part(g) {
    if (Number.isInteger(g.slot) && g.slot>0 && g.slot<=5) return 10+g.slot;
    if (g.axe) return 10;
    return Number.isInteger(g.wt) && g.wt>=0 && g.wt<10 ? g.wt : 0;
  }
  function plan(r) {
    return 16 * (r.id[0]==="f" ? 56+Number(r.id[1]) : Number(r.id.slice(1).split("_")[0])) + r.i;
  }
  function artisan(name,p) {
    const brand=brands.indexOf(name.split("紋の")[0]);
    return brand<0 ? null : (87+brand)*16+p;
  }
  function tile(n,rank,element="") {
    if (!Number.isInteger(n) || n<0 || n>=1840) n=1008;
    const color=Number.isInteger(rank) && grade[rank] || grade[0];
    const x=((n%16)*100/15).toFixed(6), y=(Math.floor(n%192/16)*100/11).toFixed(6);
    return '<i class="itile gear1563" aria-hidden="true" data-gear="'+n+'" style="--edge7:'+color+
      ';background-image:var(--sheet1563-'+Math.floor(n/192)+');background-size:1600% 1200%;background-position:'+x+'% '+y+'%">'+
      (element ? "<b>"+element+"</b>" : "")+'</i>';
  }
  // 専用図鑑とゲームで同じ装備番号を使う。製法書そのものは本の絵を維持。
  function decorate(d) {
    const byPlan=new Map();
    const set=(x,n,r)=>{x.art=tile(n,x.rank??r)};
    d.plans.forEach(x=>{const n=plan(x);set(x,n);byPlan.set(x.name,n)});
    d.sign.forEach(x=>set(x,1320+x.id,4));
    d.relics.forEach((x,i)=>set(x,1351+i,4));
    d.special.forEach((x,i)=>set(x,i===6?1378:992+part(x),i===6?4:0));
    d.gifts.forEach((x,i)=>set(x,1024+i,1));
    d.extra.forEach(y=>y.shop.forEach(x=>{
      const p=x.slot?part(x):Math.max(0,weapons.indexOf(x.name.split("の").pop()));
      const n=byPlan.get(x.name.replace(/^至宝・/,""));
      set(x,artisan(x.name,p) ?? (n==null?1008+p:n+(x.name.startsWith("至宝・")&&n<176?1664:0)));
    }));
  }
  // ゲーム側は装備データを優先。ランキングと古いセーブでは名称から引く。
  let names;
  function byName(name,slot=0) {
    if (!names) {
      names=new Map();
      for (const r of Object.values(Atelier14.recipes)) {
        const n=plan(r);
        names.set(r.name,n);
        if(n<176)names.set("至宝・"+r.name,n+1664);
      }
      for(const j of jobs)names.set(j.name+"の"+weapons[j.type],1024+j.id);
      for(const s of signatures)names.set(s.name,1320+s.id);
      relics.flat().forEach(([s],i)=>names.set(s,1351+i));
      starterNames.forEach((s,i)=>names.set(s,992+part({slot:i})));
      weapons.forEach((s,i)=>names.set("木の"+s,992+i));
      names.set("蝕王の星章",1378);
    }
    const s=typeof name==="string"?name:"";
    const p=slot?part({slot}):Math.max(0,weapons.indexOf(s.split("の").pop().split("・")[0]));
    return names.get(s) ?? names.get(s.replace(/・[^・]+$/,"")) ?? artisan(s,p) ?? (1008+p);
  }
  function index(g) {
    const p=part(g);
    if(Number.isInteger(g.sig)&&g.sig>=0&&g.sig<31)return 1320+g.sig;
    if(g.eclipse)return 1378;
    if(g.relic||g.gift)return byName(g.name,g.slot);
    if(g.plain||g.initial9)return 992+p;
    if(Number.isInteger(g.forged)&&g.forged>=0&&g.forged<6)return 896+16*g.forged+p;
    if(g.artisan144) {
      const b=g.brand144;
      if(Number.isInteger(b)&&b>=12&&b<=20)return (87+b-12)*16+p;
      if(Number.isInteger(b)&&b>=142&&b<=163)return (96+Math.floor((b-142)/3))*16+p;
      return byName(g.name,g.slot);
    }
    if(Number.isInteger(g.set)&&g.set>=0&&g.set<56)
      return 16*g.set+p+(g.set<11&&g.name?.startsWith("至宝・")?1664:0);
    return g.name?byName(g.name,g.slot):1008+p;
  }
  function icon(g) {
    return tile(index(g),g.rank,g.el&&Number.isInteger(g.el)?elements[g.el]:"");
  }
  let current, last;
  function attack(btn,g) {
    if(!btn || !g || (current===g && last===btn))return;
    const pic=btn.querySelector(".hit1563");
    if(!pic)return;
    current=g;last=btn;
    pic.innerHTML=tile(index(g),g.rank);
    btn.title=g.name+"で攻撃";
    btn.setAttribute("aria-label","攻撃　"+g.name);
  }
  return {icon,attack,tile,index,plan,byName,decorate};
})();
