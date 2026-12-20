"use strict";
// 伝承者の会話条件、依頼、情報屋の道順は同じ地点と判定を参照する。
// 座標は各地方の最初の町の中心から東を +x、南を +z とした距離（m）。
const Mentors155 = (() => {
  const at=(zone,x,z)=>["zone",zone,x,z];
  const pos=([,id,x,z])=>unitsOf({x:hubs[id].x+x,z:hubs[id].z+z});
  const compass=(x,z)=> (x?(x<0?"西":"東")+"へ"+Math.abs(x)+"m":"")+
    (z?(x?"、":"")+(z<0?"北":"南")+"へ"+Math.abs(z)+"m":"");
  const route=a=>zones[a[1]].name+"・"+towns.find(t=>t.zone===a[1]).name+"の中心から"+compass(a[2],a[3]);
  const countFood=()=>Object.values(goods).filter(g=>g.type==="food").reduce((n,g)=>n+(P.goods[g.id]||0),0);
  const dragonRanks=4;
  const stoneTypes=()=>FieldCore.tiers.filter((tier,i)=>P.stones[i]>0).length;
  const bare=()=>P.equip.length===6&&P.equip.every(g=>g?.plain);
  const within=(a,m=3.28)=>P.d<0&&distance(P,pos(a))<=m*U;
  const read=(a,t,say)=>({spot:a,t,say:[say]});
  const riddle=(a,t,prompt,answers,answer)=>({spot:a,t,riddle:{prompt,answers,answer}});
  const hunt=(zone,n)=>({kill:[zone],n,t:zones[zone].name+"の通常の魔物を"+n+"体倒す（種類不問）"});
  // 同じ場所で待つ時の計測は単調時計で行う。離脱・中断・別のキャラへは持ち越さない。
  let rest=null;
  const seconds=()=>rest&&rest.p===P&&!document.hidden?Math.floor((performance.now()-rest.at)/1000):0;
  const demonManaCount=30;
  const list=[
    {
      book:24,at:at(4,-130,-36),person:"紋章なき騎士 エルド",name:"盾のない誓い",
      look:{skin:2,hair:2,tint:3,beard:1,fit:[6,0,6,6,6,6],wt:0,size:1.06},
      test:bare, progress:()=>P.equip.filter(g=>g?.plain).length+" / 6部位",
      rule:"バッグの装備欄で武器・頭・胴・膝・靴・護符をすべて「外す」。全6部位が初期装備ならよい。頭装備を隠すだけでは不可。受注後は装備し直せる。",
      hush:"騎士の視線が、あなたの装備を一つずつたどる。彼の盾にも剣にも、家紋はない。",
      ask:["かつて私は、鎧を失くした仲間を置いて逃げた。今もその夜の夢を見る。","ミルテへ向かう道を守ってくれ。草原の魔物を4体倒して戻れ。武具はもう着けていい。"],
      steps:[hunt(4,4)],end:"装備にかかわらず、守ると決めた人のために戦える。その覚悟を勇者と呼ぶんだ。"
    },
    {
      book:25,at:at(8,131,2),person:"廃都の宰相 ヴァルク",name:"王冠を拒む者",
      look:{skin:5,hair:1,tint:4,fit:[7,7,7,7,7,9],wt:1,size:1.09},
      rule:"バッグに通常の「魔力回復薬」を"+demonManaCount+"個以上入れて話す。上級は数えない。薬は渡さずに済む。",
      test:()=>(P.goods.mp1||0)>=demonManaCount,progress:()=>(P.goods.mp1||0)+" / "+demonManaCount+"個",
      hush:"宰相は六人の魔導士の肖像の前に、空の小瓶を五つずつ並べた。どれも同じ青い薬の香りがする。",
      ask:["六人の魔導士が、最後の魔力を王のために使い果たした。王は彼らの名を忘れた。","南東の祭壇で、王を失った民に何を返すべきか選んでこい。"],
      steps:[riddle(at(8,166,39),"廃都の祭壇で、宰相の問いに答える","王は金を、宰相は地位を得た。命を捧げた六人が失ったものを返せ。",["王の金貨","六人の名前","宰相の印章"],1)],
      end:"石に六つの名が戻った。名を忘れぬ王なら、魔族もお前を王と認めよう。"
    },
    {
      book:26,at:at(1,-98,-139),person:"影のない旅人 ネム",name:"足跡の向こう",
      look:{skin:5,hair:1,tint:14,fit:[20,20,20,20,20,7],wt:2},
      rule:"旅人のすぐそばでバッグの「煙幕玉」を1個使い、煙幕の効果中（5秒以内）に話しかける。話が始まれば効果が切れてもよい。",
      test:()=>hero.smoke>0,progress:()=>hero.smoke>0?"煙幕が有効":"煙幕なし",
      hush:"風が砂を巻き上げた一瞬だけ、旅人がこちらを見た。視界を煙で覆えば、また目が合うだろうか。",
      ask:["見えなくなって、ようやく君が見えた。","南西の窪地へ。足跡が途切れた場所で、私の影を拾ってほしい。"],
      steps:[read(at(1,-116,-86),"足跡が途切れた窪地で影を拾う","足跡のない石に触れると、薄い影が指に巻きついた。旅人のもとへ連れて帰ろう。")],
      end:"これでまた歩けるよ。どこにも属さない君のために、虚無の旅人の書を残そう。"
    },
    {
      book:27,at:at(5,94,-142),person:"暁の射手 サフィラ",name:"朝日を射る弓",
      look:{lady:1,skin:3,hair:8,tint:12,fit:[5,4,5,5,5,5],wt:3},
      rule:"黒パンなどを食べ、画面の満腹度が90以上の時に話す。歩いている間にも減るので、着いてから食べると確実。",
      test:()=>Math.ceil(P.food)>=90,progress:()=>"満腹度 "+Math.ceil(P.food)+" / 90",
      hush:"射手は弓を引く手を止め、空の弁当箱を指した。空腹では弦が震えてしまう。",
      ask:["太陽が上る前に食べておく。砂の海を渡る射手の、一番大事な約束よ。","砂海の魔物を3体倒して、朝日を遮る砂煙を晴らしてくれる？"],
      steps:[hunt(5,3)],end:"砂の向こうに光が差したわ。あなたの一矢にも、あの火が宿るように。"
    },
    {
      book:28,at:at(7,99,-30),person:"砕炉の拳聖 ガド",name:"割ってはならぬもの",
      look:{skin:3,hair:5,tint:5,beard:1,fit:[27,0,27,3,3,27],wt:5,wide:1.22,size:1.11},
      rule:"「剛力の薬」を1個飲み、攻撃力・魔力上昇の効果中（2分以内）に話す。火傷対策には別に耐性薬を使える。",
      test:()=>P.buffs.power>now(),progress:()=>P.buffs.power>now()?"剛力が有効":"剛力なし",
      hush:"拳聖は赤い薬をひと口飲み、岩に拳を添えた。岩肌に細い亀裂が走る。",
      ask:["石を割るだけなら、力に任せればいい。難しいのは何を残すかだ。","北西の炉へ行け。三つのうち一つだけを割って、炉の火を救ってみせろ。"],
      steps:[riddle(at(7,32,-106),"古い炉で、砕くものを一つ選ぶ","炉の空気穴が塞がっている。職人の道具と種火を守るには、何を砕く？",["種火の器","鍛冶の金床","穴を塞ぐ溶岩"],2)],
      end:"火が戻ったな。力を振るう相手を選べる者こそが、破壊神の器だ。"
    },
    {
      book:29,at:at(0,124,123),person:"氷翼の竜騎兵 レイカ",name:"氷に眠る竜卵",
      look:{lady:1,skin:1,hair:13,tint:15,fit:[12,6,12,12,12,6],wt:6,size:1.05},
      brokerOnly:true,rule:`異なるランクの魔石を${dragonRanks}種類以上、各1個以上バッグに入れて話す。組み合わせは自由。同じランクの魔石は何個持っていても1種類として数える。魔石は消費しない。`,
      test:()=>stoneTypes()>=dragonRanks,progress:()=>stoneTypes()+" / "+dragonRanks+"種類",
      hush:"竜騎兵は氷原の彼方に目を向けたまま、静かに首を振った。",
      ask:["昨夜から、竜の子の鼓動が聞こえないの。最後の卵が氷に閉ざされたままなのよ。","西の竜巣で、卵にそっと手を当てて。小さな鼓動が聞こえたら、私に知らせてほしい。"],
      steps:[read(at(0,48,136),"氷の竜巣で竜卵に触れ、鼓動を確かめる","手のひらの下で、氷の殻がかすかに震えた。とくん、とくん。確かに生きている。")],
      end:"卵が応えた。竜の一族は、血より先にその音で仲間を知るのよ。"
    },
    {
      book:30,at:at(3,-163,-82),person:"種を守る巫女 ミオ",name:"百人分の明日",
      look:{lady:1,skin:1,hair:11,tint:12,fit:[15,4,15,15,15,4],wt:7},
      rule:"バッグの黒パン・焼き肉・冒険者のシチューを合計100個以上にして話す。混ぜてよい。黒パンだけでもよく、食料は消費しない。食堂で購入できる。",
      test:()=>countFood()>=100,progress:()=>countFood()+" / 100個",
      hush:"巫女は百の空の器を前に、あなたの旅糧を見つめている。一人分の備えでは足りないようだ。",
      ask:["百人を養うつもりで種をまく。それが森の最初の祈りです。","南東で眠る種を起こし、南の水場で芽吹かせてください。食料はあなたの旅に残して。"],
      steps:[read(at(3,-124,-10),"古木の根で眠る種を起こす","木の根がほどけ、小さな種が手のひらに転がり出た。"),read(at(3,-125,43),"森の水場で種を芽吹かせる","指の隙間から水が落ち、種から二枚の葉が開いた。")],
      end:"その小さな芽が、いつか誰かを養う森になる。次の世界の種を、あなたに託します。"
    },
    {
      book:31,at:at(2,173,-101),person:"時鐘の楽師 ユリス",name:"逆さに響く鐘",
      look:{skin:1,hair:1,tint:3,fit:[8,9,8,9,8,9],wt:9},
      rule:"楽師の3m以内に入り、移動せず8秒間待ってから話す。ジャンプや回避をせず、地面に立って待つ。場所を離れると計り直し。",
      test:()=>seconds()>=8,progress:()=>Math.min(8,seconds())+" / 8秒",
      hush:"楽師は指を一本ずつ折っている。足音が混じるたび、また最初から数え直しているようだ。",
      ask:["八拍の静寂。久しぶりに、時計の音が聞こえたよ。","南西にある逆さの鐘で、昨日の旋律を終わりから奏でてくれ。昨日の音は、星、風、月だ。"],
      steps:[riddle(at(2,148,-73),"逆さの鐘で旋律を逆に奏でる","昨日の旋律は「星・風・月」。時を巻き戻す順番は？",["月・風・星","星・風・月","風・星・月"],0)],
      end:"昨日と今日がつながった。君なら、時の流れさえ一つの楽器にできる。"
    }
  ];
  const quests=list.map(m=>{
    const id="j"+m.book,steps=[...m.steps,{spot:m.at,report155:true,t:m.person+"に報告する",say:[m.end]}];
    const hint=route(m.at)+"の"+m.person+"。"+(m.brokerOnly ? "詳しくは情報屋に尋ねよう。" : m.rule);
    return {id,name:m.name,at:m.at,mentor:m,found:m.person+"と話す",lv:1,book:m.book,hint,
      ask:m.ask,yes:"依頼を引き受ける",steps,when:()=>true,gain:{g:m.book===25?0:50000,x:1.5,book:m.book}};
  });
  function migrate(p){
    for(const q of quests){
      const s=p.tasks?.[q.id];
      // 旧試練をすでに受注できた人は、その努力を尊重して報告だけにする。
      if(s&&!s.mentor155)Object.assign(s,{mentor155:1,s:q.steps.length-1,n:0,b:0});
    }
  }
  function available(q){
    return !P.done[q.id]&&!P.owed151?.includes(q.id)&&(!online||registryReady)&&free151(q.book);
  }
  function approach(q){
    return within(q.at)&&available(q)&&q.mentor.test();
  }
  function nearby(q){
    return P.d<0&&within(q.at,14)&&(P.tasks[q.id]||available(q));
  }
  function wait(){
    const q=quests[7];
    if(!P||!hero||P.d>=0||P.hp<=0||!within(q.at,3)||hero.moving||hero.dodge>0||hero.z>0||document.hidden){
      rest=null;return;
    }
    if(!rest||rest.p!==P||distance(P,rest)>U*.18)rest={p:P,x:P.x,y:P.y,at:performance.now()};
  }
  document.addEventListener("visibilitychange",()=>{rest=null});
  // 近づいた人物だけ組み立てる。通常の住人一覧・ミニマップ・依頼一覧には登録しない。
  const figures=new Map();
  function draw(p,t){
    if(!p){for(const o of figures.values())o.visible=false;return}
    for(const q of quests){
      const m=q.mentor;
      let o=figures.get(q.id);
      if(!nearby(q)){if(o)o.visible=false;continue}
      if(!o){
        const look="mentor"+q.book;
        Wardrobe.cast[look]=m.look;
        o=relink(Wardrobe.folk(look));scene.add(o);figures.set(q.id,o);
        o.name=look;
      }
      const v=point(pos(q.at)),d=p.distanceTo(v);
      o.visible=true;o.position.copy(v);o.rotation.y=Math.atan2(p.x-v.x,p.z-v.z);
      animateHuman(o,t+q.book,0,0,0);shadow(v,1.14);
      if(d<5.5)tag(v,m.person,"#ffe0a1",2.22,13);
    }
  }
  function instruction(st,i){
    let text=(i+1)+"．"+st.t;
    if(st.spot&&!st.report155)text+="（"+route(st.spot)+"）";
    if(st.riddle)text+="。正解は「"+st.riddle.answers[st.riddle.answer]+"」";
    return text;
  }
  return {quests,pos,route,migrate,available,approach,within,nearby,wait,draw,instruction};
})();
