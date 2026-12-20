"use strict";
(()=>{
const $=id=>document.getElementById(id), {esc}=Post150;
let admin, data, all=[],tab="隠し職業",chosen,subset=[],limit=60,spots=[],filtered=[],selected,zoom=false;
const cats=["隠し職業","専用武器","魔導書","アイテム","素材・魔石","武器","防具・護符","製法書","秘宝","転職祝い","依頼","すべて"];
async function unlock(pass){
 const bytes=Uint8Array.from(atob(sealed150),c=>c.charCodeAt(0));
 const secret=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);
 const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:bytes.slice(0,16),iterations:600000,hash:"SHA-256"},secret,{name:"AES-GCM",length:256},false,["decrypt"]);
 const zip=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(16,28)},key,bytes.slice(28));
 return await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).json()
}
$("unlock").onsubmit=async e=>{
 e.preventDefault();const pass=$("pass").value;$("pass").value="";const btn=e.submitter||$("unlock").querySelector("button");btn.disabled=true;
 try{
   $("warning").textContent="照合中…";
   data=await unlock(pass);build();choose(all.find(x=>x.id==="b24"));render();
   $("gate").hidden=true;$("app").hidden=false;
   state("通信設定を確認中…");
   if(!Post150.configured())return state("図鑑は利用できます。問い合わせと受取設定には公開先の Firebase 設定が必要です。");
   try{let c;
    // v15.1: 管理者の準備が足りないときは、何をすればよいかを書く。
    try{c=await Post150.login("admin",pass)}catch(err){if(String(err?.code||"").includes("auth/"))throw Error("管理者アカウントで入れませんでした。Firebase の Authentication で「メール/パスワード」を有効にし、ユーザー「desk@admin.astraveil.invalid」（パスワードはこの書庫と同じ）を作ってください。作ったら施錠して開き直します。");throw err}
    let owner=null;try{owner=await c.read("admin150")}catch{}
    if(owner!==c.who)throw Error("管理者の登録がまだです。Realtime Database の「データ」のいちばん上に、キー admin150・値「"+c.who+"」を追加してから、施錠して開き直してください。");
    admin=c;state("");await binding();await inbox()
   }catch(err){state(Post150.error(err))}
 }catch(err){$("warning").textContent=err.name==="OperationError"?"パスワードが違います。":"開けませんでした。HTTPSで開き、ブラウザと同梱ファイルを確認してください。";if(err.name!=="OperationError")console.error(err)}
 finally{btn.disabled=false}
};
$("lock").onclick=()=>location.reload();
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
for(const btn of document.querySelectorAll("[data-tab]"))btn.onclick=()=>{
 document.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("on",b===btn);$(b.dataset.tab).hidden=b!==btn});
 if(btn.dataset.tab==="inbox"&&admin)inbox()
};
function state(t){document.querySelectorAll(".state").forEach(p=>p.textContent=t)}
// v15.1: 隠し職業の書の依頼と職の試練（ゲーム本体の quest151.js から書き出し）。図鑑の暗号データは作り直せないので、開いたあとに足す。
const DATA151={"quests":[{"id":"j0","name":"行商の誘い","type":"hidden","lv":10,"npc":"hassan","found":null,"start":null,"clue":"装備を合計8点売り、所持金を3,000 G以上にしてから、王都の交易商ハッサンに話しかける。","zone":null,"steps":[{"t":"翡翠の森の香木を3つハッサンに届ける","to":"hassan"},{"t":"霞の湿地の毒袋を3つハッサンに届ける","to":"hassan"}],"gain":{"g":2000,"book":0,"sig151":null}},{"id":"j1","name":"厨房の弟子","type":"hidden","lv":6,"npc":"paola","found":null,"start":null,"clue":"食べ物を合わせて5回食べてから、王都の食堂の料理人パオラに話しかける。","zone":null,"steps":[{"t":"焼き肉を3個パオラに届ける","to":"paola"},{"t":"翡翠の森の森狼を4頭倒す"},{"t":"食堂のパオラに報告する","talk":"paola"}],"gain":{"g":1200,"book":1,"sig151":null}},{"id":"j2","name":"石を聞く耳","type":"hidden","lv":25,"npc":"pedro","found":null,"start":null,"clue":"魔石工房で魔石を合わせて3回合成してから、鍛冶の町ボルカノの鉱夫ペドロに話しかける。","zone":null,"steps":[{"t":"陽炎の砂海の砂岩の巨像を3体砕く"},{"t":"琥珀を3つペドロに届ける","to":"pedro"}],"gain":{"g":3000,"book":2,"sig151":null}},{"id":"j3","name":"水底の釣り糸","type":"hidden","lv":16,"npc":"hein","found":null,"start":null,"clue":"町を3つ以上訪れてから、ミストラの漁師ハインに話しかける。","zone":null,"steps":[{"t":"霞の湿地の水魔を5体倒す"},{"t":"漁師ハインに報告する","talk":"hein"}],"gain":{"g":1500,"book":3,"sig151":null}},{"id":"j4","name":"魔を宿す刃","type":"hidden","lv":50,"npc":"isolde","found":null,"start":null,"clue":"剣士系の職のまま技を合わせて25回使ってから、王都の宮廷魔導士イゾルデに話しかける。","zone":null,"steps":[{"t":"紅蓮火山の炎霊を5体斬る"},{"t":"溶岩の神殿で獄炎の魔王を倒す、または紅蓮火山の通常の魔物を5体倒す","boss":7},{"t":"イゾルデに会う","talk":"isolde"}],"gain":{"g":5000,"book":4,"sig151":null}},{"id":"j5","name":"星の重さ","type":"hidden","lv":25,"npc":"kairos","found":null,"start":null,"clue":"魔法使い系の職のまま魔物を合わせて45体倒してから、ステラの天文学者カイロスに話しかける。","zone":null,"steps":[{"t":"陽炎の砂海の砂岩の巨像を3体倒す"},{"t":"天文学者カイロスに報告する","talk":"kairos"}],"gain":{"g":6000,"book":5,"sig151":null}},{"id":"j6","name":"影の門下","type":"hidden","lv":38,"npc":"hayate","found":null,"start":null,"clue":"敵が12m以内にいる状態で回避を合計20回行い、会心の一撃を8回出してから、ルナリアの影の頭ハヤテに話しかける。","zone":null,"steps":[{"t":"見切りを2回決めるか、敵の12m以内で8回回避する"},{"t":"白銀の氷峰の氷狼を5頭倒す"},{"t":"影の頭ハヤテに会う","talk":"hayate"}],"gain":{"g":6000,"book":6,"sig151":null}},{"id":"j7","name":"鉛の矢","type":"hidden","lv":40,"npc":"kari","found":null,"start":null,"clue":"アーチャー系の職のまま魔物を合わせて55体倒してから、ノルドハイムの狩人カリに話しかける。","zone":null,"steps":[{"t":"白銀の氷峰の氷狼を6頭倒す"},{"t":"白銀の氷峰の狼の長を1頭倒す"},{"t":"狩人カリに報告する","talk":"kari"}],"gain":{"g":4500,"book":7,"sig151":null}},{"id":"j8","name":"月の神楽","type":"hidden","lv":25,"npc":"tsukuyo","found":null,"start":null,"clue":"技や薬でHPを合わせて1,200回復してから、ルナリアの月の巫女ツクヨに話しかける。","zone":null,"steps":[{"t":"陽炎の砂海の砂漠の精を5体祓う"},{"t":"月の巫女ツクヨに会う","talk":"tsukuyo"}],"gain":{"g":6000,"book":8,"sig151":null}},{"id":"j9","name":"獣の血","type":"hidden","lv":15,"npc":"jorg","found":null,"start":null,"clue":"どの地方でもよいので狼の魔物を合わせて15頭倒してから、ミルテの猟師ヨルグに話しかける。","zone":null,"steps":[{"t":"狼の魔物を6頭倒す（どの地方でもよい）"},{"t":"狼の長を1頭倒す"},{"t":"猟師ヨルグに報告する","talk":"jorg"}],"gain":{"g":2500,"book":9,"sig151":null}},{"id":"j10","name":"龍の背","type":"hidden","lv":50,"npc":"rafa","found":null,"start":null,"clue":"槍使い系で魔物を合計50体倒し、同系統で技を12回使ってから、セレスティアの見張りラファに話しかける。","zone":null,"steps":[{"t":"紅蓮火山の火狼を5頭倒す"},{"t":"見張りのラファに報告する","talk":"rafa"}],"gain":{"g":7000,"book":10,"sig151":null}},{"id":"j11","name":"星獣の名","type":"hidden","lv":40,"npc":"mebius","found":null,"start":null,"clue":"魔物を合わせて1回手懐けてから、ステラの古書店メビウスに話しかける。","zone":null,"steps":[{"t":"白銀の氷峰の霜の精を5体倒す"},{"t":"古書店メビウスに会う","talk":"mebius"}],"gain":{"g":5500,"book":11,"sig151":null}},{"id":"j12","name":"火薬の歌","type":"hidden","lv":50,"npc":"greg","found":null,"start":null,"clue":"毒霧の瓶や破甲の粉などの攻撃道具を合わせて4回使ってから、ボルカノの酒場の主グレッグに話しかける。","zone":null,"steps":[{"t":"毒霧の瓶を2つグレッグに届ける","to":"greg"},{"t":"紅蓮火山の炎の戦士を6体倒す"},{"t":"酒場の主グレッグに会う","talk":"greg"}],"gain":{"g":5000,"book":12,"sig151":null}},{"id":"j13","name":"夢の旋律","type":"hidden","lv":30,"npc":"viola","found":null,"start":null,"clue":"吟遊詩人系の職のまま技を合わせて30回使ってから、王都の吟遊詩人ヴィオラに話しかける。","zone":null,"steps":[{"t":"翡翠の森の妖精を4体倒す"},{"t":"ルナリアの舞い手マイに旋律を伝える","talk":"mai"},{"t":"吟遊詩人ヴィオラに会う","talk":"viola"}],"gain":{"g":6000,"book":13,"sig151":null}},{"id":"j14","name":"血の誓約","type":"hidden","lv":60,"npc":null,"found":"血のにじんだ剣塚を調べる","start":[47.9032,42.5806],"clue":"剣士系で魔物を合計100体倒す。さらに、職を問わずHPが30％未満で2体倒すか、HPを合計2,500回復する。ステラの中心から西へ62m、南へ38mの剣塚を調べる。","zone":"星骸の荒野","steps":[{"t":"星骸の荒野の虚無の騎士を8体倒す"},{"t":"星骸の地下牢で星喰いの巨人を倒す、または星骸の荒野の通常の魔物を7体倒す","boss":1},{"t":"剣塚に戻る"}],"gain":{"g":15000,"book":14,"sig151":null}},{"id":"j15","name":"閉ざされた書架","type":"hidden","lv":60,"npc":"corvin","found":null,"start":null,"clue":"魔導書で技を3個以上覚え、詠唱の要る魔法を合わせて22回成功させてから、ミストラの呪い師コルヴィンに話しかける。","zone":null,"steps":[{"t":"星骸の荒野の亡霊を7体倒す"},{"t":"星の欠片を4個コルヴィンに届ける","to":"corvin"}],"gain":{"g":15000,"book":15,"sig151":null}},{"id":"j16","name":"止まった秒針","type":"hidden","lv":60,"npc":"pavel","found":null,"start":null,"clue":"敵が12m以内のときの回避を合計65回行い、ステラの助手パーヴェルに話しかける。","zone":null,"steps":[{"t":"星骸の荒野の夜狼を8頭倒す"},{"t":"星骸の地下牢で星喰いの巨人を倒す、または星骸の荒野の通常の魔物を7体倒す","boss":1},{"t":"助手パーヴェルに会う","talk":"pavel"}],"gain":{"g":18000,"book":16,"sig151":null}},{"id":"j17","name":"銀河の弦","type":"hidden","lv":68,"npc":"fern","found":null,"start":null,"clue":"アーチャー系の職のまま魔物を合わせて110体倒し、会心の一撃を35回出してから、エルフィンの弓師フェルンに話しかける。","zone":null,"steps":[{"t":"月影の谷の月の使者を8体倒す"},{"t":"月蝕の回廊で宵の魔女を倒す、または月影の谷の通常の魔物を7体倒す","boss":8},{"t":"弓師フェルンに会う","talk":"fern"}],"gain":{"g":18000,"book":17,"sig151":null}},{"id":"j18","name":"黒い羽","type":"hidden","lv":60,"npc":"uriela","found":null,"start":null,"clue":"僧侶系で技を合計55回使い、職を問わずHPを合計2,000回復してから、セレスティアの祈祷長ウリエラに話しかける。戦闘不能になる必要はない。","zone":null,"steps":[{"t":"星骸の荒野の亡霊を8体倒す"},{"t":"溶岩の神殿で獄炎の魔王を倒す、または紅蓮火山の通常の魔物を7体倒す","boss":7},{"t":"祈祷長ウリエラに会う","talk":"uriela"}],"gain":{"g":18000,"book":18,"sig151":null}},{"id":"j19","name":"雷の拳","type":"hidden","lv":72,"npc":"gallus","found":null,"start":null,"clue":"格闘家系の職のまま魔物を合わせて120体倒してから、セレスティアの武具師ガルスに話しかける。","zone":null,"steps":[{"t":"天空の果ての雷狼を6頭倒す"},{"t":"天空の果ての守護像を1体倒す"},{"t":"武具師ガルスに会う","talk":"gallus"}],"gain":{"g":20000,"book":19,"sig151":null}},{"id":"j20","name":"氷龍の目覚め","type":"hidden","lv":45,"npc":"helga","found":null,"start":null,"clue":"槍使い系の職のまま魔物を合わせて100体倒してから、ノルドハイムの町長ヘルガに話しかける。","zone":null,"steps":[{"t":"白銀の氷峰の氷騎士を8体倒す"},{"t":"永久凍土の霊廟で氷獄のフェンリルを倒す、または白銀の氷峰の通常の魔物を7体倒す","boss":0},{"t":"町長ヘルガに会う","talk":"helga"}],"gain":{"g":16000,"book":20,"sig151":null}},{"id":"j21","name":"七十二の門","type":"hidden","lv":68,"npc":null,"found":"黒い石の門に手を触れる","start":[57.957,56.9892],"clue":"召喚士系で技を合計60回使い、ルナリア中心から東へ65m、南へ37mの黒い石の門を調べる。深淵を踏破する必要はない。","zone":"月影の谷","steps":[{"t":"月影の谷の月の使者を8体倒す"},{"t":"月蝕の回廊で宵の魔女を倒す、または月影の谷の通常の魔物を7体倒す","boss":8},{"t":"黒い石の門に戻る"}],"gain":{"g":20000,"book":21,"sig151":null}},{"id":"j22","name":"真理の釜","type":"hidden","lv":45,"npc":"morgan","found":null,"start":null,"clue":"装備を合わせて3回作り（魔石工房・製法書の鍛造）、3回強化してから、ミストラの薬師長モーガンに話しかける。","zone":null,"steps":[{"t":"毒袋を5個モーガンに届ける","to":"morgan"},{"t":"水底の廃寺で沼の大蛇を倒す、または霞の湿地の通常の魔物を5体倒す","boss":6},{"t":"薬師長モーガンに会う","talk":"morgan"}],"gain":{"g":18000,"book":22,"sig151":null}},{"id":"j23","name":"終わりの歌","type":"hidden","lv":42,"npc":"layla","found":null,"start":null,"clue":"吟遊詩人系で魔物を合計90体倒し、同系統で技を30回使ってから、サフランの酒場の主ライラに話しかける。襲撃の防衛は不要。","zone":null,"steps":[{"t":"陽炎の砂海の砂賊を8体倒す"},{"t":"砂王の墳墓で砂塵の魔神を倒す、または陽炎の砂海の通常の魔物を7体倒す","boss":5},{"t":"酒場の主ライラに会う","talk":"layla"}],"gain":{"g":18000,"book":23,"sig151":null}},{"id":"j24","name":"盾のない誓い","type":"hidden","lv":1,"npc":null,"found":"紋章なき騎士 エルドと話す","start":[46.5054,49.0323],"clue":"風渡りの草原・はじまりの村 ミルテの中心から西へ130m、北へ36mの紋章なき騎士 エルド。バッグの装備欄で武器・頭・胴・膝・靴・護符をすべて「外す」。全6部位が初期装備ならよい。頭装備を隠すだけでは不可。受注後は装備し直せる。","zone":"風渡りの草原","steps":[{"t":"風渡りの草原の通常の魔物を4体倒す（種類不問）"},{"t":"紋章なき騎士 エルドに報告する"}],"gain":{"g":50000,"book":24,"sig151":null},"person":"紋章なき騎士 エルド"},{"id":"j25","name":"王冠を拒む者","type":"hidden","lv":1,"npc":null,"found":"廃都の宰相 ヴァルクと話す","start":[59.7312,56.0484],"clue":"月影の谷・月の隠れ里 ルナリアの中心から東へ131m、南へ2mの廃都の宰相 ヴァルク。バッグに通常の「魔力回復薬」を30個以上入れて話す。上級は数えない。薬は渡さずに済む。","zone":"月影の谷","steps":[{"t":"廃都の祭壇で、宰相の問いに答える（月影の谷・月の隠れ里 ルナリアの中心から東へ166m、南へ39m）。正解は「六人の名前」","p":[60.672,57.043]},{"t":"廃都の宰相 ヴァルクに報告する"}],"gain":{"g":0,"book":25,"sig151":null},"person":"廃都の宰相 ヴァルク"},{"id":"j26","name":"足跡の向こう","type":"hidden","lv":1,"npc":null,"found":"影のない旅人 ネムと話す","start":[46.9355,37.8226],"clue":"星骸の荒野・星見の宿場 ステラの中心から西へ98m、北へ139mの影のない旅人 ネム。旅人のすぐそばでバッグの「煙幕玉」を1個使い、煙幕の効果中（5秒以内）に話しかける。話が始まれば効果が切れてもよい。","zone":"星骸の荒野","steps":[{"t":"足跡が途切れた窪地で影を拾う（星骸の荒野・星見の宿場 ステラの中心から西へ116m、北へ86m）","p":[46.4516,39.2473]},{"t":"影のない旅人 ネムに報告する"}],"gain":{"g":50000,"book":26,"sig151":null},"person":"影のない旅人 ネム"},{"id":"j27","name":"朝日を射る弓","type":"hidden","lv":1,"npc":null,"found":"暁の射手 サフィラと話す","start":[61.7473,45.6989],"clue":"陽炎の砂海・砂海の都 サフランの中心から東へ94m、北へ142mの暁の射手 サフィラ。黒パンなどを食べ、画面の満腹度が90以上の時に話す。歩いている間にも減るので、着いてから食べると確実。","zone":"陽炎の砂海","steps":[{"t":"陽炎の砂海の通常の魔物を3体倒す（種類不問）"},{"t":"暁の射手 サフィラに報告する"}],"gain":{"g":50000,"book":27,"sig151":null},"person":"暁の射手 サフィラ"},{"id":"j28","name":"割ってはならぬもの","type":"hidden","lv":1,"npc":null,"found":"砕炉の拳聖 ガドと話す","start":[52.2581,57.0699],"clue":"紅蓮火山・鍛冶の町 ボルカノの中心から東へ99m、北へ30mの砕炉の拳聖 ガド。「剛力の薬」を1個飲み、攻撃力・魔力上昇の効果中（2分以内）に話す。火傷対策には別に耐性薬を使える。","zone":"紅蓮火山","steps":[{"t":"古い炉で、砕くものを一つ選ぶ（紅蓮火山・鍛冶の町 ボルカノの中心から東へ32m、北へ106m）。正解は「穴を塞ぐ溶岩」","p":[50.457,55.0269]},{"t":"砕炉の拳聖 ガドに報告する"}],"gain":{"g":50000,"book":28,"sig151":null},"person":"砕炉の拳聖 ガド"},{"id":"j29","name":"氷に眠る竜卵","type":"hidden","lv":1,"npc":null,"found":"氷翼の竜騎兵 レイカと話す","start":[46.2634,46.7204],"clue":"白銀の氷峰・氷灯の町 ノルドハイムの中心から東へ124m、南へ123mの氷翼の竜騎兵 レイカ。異なるランクの魔石を4種類以上、各1個以上バッグに入れて話す。組み合わせは自由。同じランクの魔石は何個持っていても1種類として数える。魔石は消費しない。","zone":"白銀の氷峰","steps":[{"t":"氷の竜巣で竜卵に触れ、鼓動を確かめる（白銀の氷峰・氷灯の町 ノルドハイムの中心から東へ48m、南へ136m）","p":[44.2204,47.0699]},{"t":"氷翼の竜騎兵 レイカに報告する"}],"gain":{"g":50000,"book":29,"sig151":null},"person":"氷翼の竜騎兵 レイカ"},{"id":"j30","name":"百人分の明日","type":"hidden","lv":1,"npc":null,"found":"種を守る巫女 ミオと話す","start":[35.8065,47.2849],"clue":"翡翠の森・森の里 エルフィンの中心から西へ163m、北へ82mの種を守る巫女 ミオ。バッグの黒パン・焼き肉・冒険者のシチューを合計100個以上にして話す。混ぜてよい。黒パンだけでもよく、食料は消費しない。食堂で購入できる。","zone":"翡翠の森","steps":[{"t":"古木の根で眠る種を起こす（翡翠の森・森の里 エルフィンの中心から西へ124m、北へ10m）","p":[36.8548,49.2204]},{"t":"森の水場で種を芽吹かせる（翡翠の森・森の里 エルフィンの中心から西へ125m、南へ43m）","p":[36.828,50.6452]},{"t":"種を守る巫女 ミオに報告する"}],"gain":{"g":50000,"book":30,"sig151":null},"person":"種を守る巫女 ミオ"},{"id":"j31","name":"逆さに響く鐘","type":"hidden","lv":1,"npc":null,"found":"時鐘の楽師 ユリスと話す","start":[60.4032,41.129],"clue":"天空の果て・天空の町 セレスティアの中心から東へ173m、北へ101mの時鐘の楽師 ユリス。楽師の3m以内に入り、移動せず8秒間待ってから話す。ジャンプや回避をせず、地面に立って待つ。場所を離れると計り直し。","zone":"天空の果て","steps":[{"t":"逆さの鐘で旋律を逆に奏でる（天空の果て・天空の町 セレスティアの中心から東へ148m、北へ73m）。正解は「月・風・星」","p":[59.7312,41.8817]},{"t":"時鐘の楽師 ユリスに報告する"}],"gain":{"g":50000,"book":31,"sig151":null},"person":"時鐘の楽師 ユリス"},{"id":"t0","name":"職の試練　勇者","type":"trial","lv":80,"npc":null,"found":null,"clue":"「勇者」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「勇者」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「勇者」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「勇者」のまま町への襲撃を3回退ける"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":0}},{"id":"t1","name":"職の試練　魔王","type":"trial","lv":80,"npc":null,"found":null,"clue":"「魔王」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「魔王」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「魔王」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「魔王」のまま奥義を50回放つ"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":1}},{"id":"t2","name":"職の試練　虚無の旅人","type":"trial","lv":80,"npc":null,"found":null,"clue":"「虚無の旅人」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「虚無の旅人」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「虚無の旅人」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「虚無の旅人」のまま回避を400回する"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":2}},{"id":"t3","name":"職の試練　太陽の御子","type":"trial","lv":80,"npc":null,"found":null,"clue":"「太陽の御子」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「太陽の御子」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「太陽の御子」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「太陽の御子」のまま会心の一撃を800回出す"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":3}},{"id":"t4","name":"職の試練　破壊神の器","type":"trial","lv":80,"npc":null,"found":null,"clue":"「破壊神の器」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「破壊神の器」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「破壊神の器」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「破壊神の器」のままHPが3割以下のときに魔物を50体倒す"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":4}},{"id":"t5","name":"職の試練　竜神の末裔","type":"trial","lv":80,"npc":null,"found":null,"clue":"「竜神の末裔」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「竜神の末裔」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「竜神の末裔」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「竜神の末裔」のまま見切りを60回決める"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":5}},{"id":"t6","name":"職の試練　創世の巫","type":"trial","lv":80,"npc":null,"found":null,"clue":"「創世の巫」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「創世の巫」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「創世の巫」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「創世の巫」のままHPを合わせて200,000回復する"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":6}},{"id":"t7","name":"職の試練　時空の調律者","type":"trial","lv":80,"npc":null,"found":null,"clue":"「時空の調律者」に就いて Lv.80 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「時空の調律者」のまま Lv.70 以上の魔物を800体倒す"},{"t":"「時空の調律者」のまま Lv.70 以上の聖堂や深淵のボスを6体倒す"},{"t":"「時空の調律者」のまま技を1,500回使う"},{"t":"深淵の獣宮で冥竜ニーズヘッグを倒す","boss":9}],"gain":{"g":0,"book":null,"sig151":7}},{"id":"t8","name":"職の試練　血盟剣士","type":"trial","lv":70,"npc":null,"found":null,"clue":"「血盟剣士」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「血盟剣士」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「血盟剣士」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「血盟剣士」のままHPが3割以下のときに魔物を30体倒す"}],"gain":{"g":0,"book":null,"sig151":8}},{"id":"t9","name":"職の試練　禁書使い","type":"trial","lv":70,"npc":null,"found":null,"clue":"「禁書使い」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「禁書使い」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「禁書使い」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「禁書使い」のまま詠唱の要る魔法を200回成功させる"}],"gain":{"g":0,"book":null,"sig151":9}},{"id":"t10","name":"職の試練　時盗人","type":"trial","lv":70,"npc":null,"found":null,"clue":"「時盗人」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「時盗人」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「時盗人」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「時盗人」のまま回避を300回する"}],"gain":{"g":0,"book":null,"sig151":10}},{"id":"t11","name":"職の試練　星弓士","type":"trial","lv":70,"npc":null,"found":null,"clue":"「星弓士」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「星弓士」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「星弓士」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「星弓士」のまま会心の一撃を500回出す"}],"gain":{"g":0,"book":null,"sig151":11}},{"id":"t12","name":"職の試練　堕天使","type":"trial","lv":70,"npc":null,"found":null,"clue":"「堕天使」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「堕天使」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「堕天使」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「堕天使」のままHPが3割以下のときに魔物を30体倒す"}],"gain":{"g":0,"book":null,"sig151":12}},{"id":"t13","name":"職の試練　雷神拳士","type":"trial","lv":70,"npc":null,"found":null,"clue":"「雷神拳士」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「雷神拳士」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「雷神拳士」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「雷神拳士」のまま技を800回使う"}],"gain":{"g":0,"book":null,"sig151":13}},{"id":"t14","name":"職の試練　氷龍騎士","type":"trial","lv":70,"npc":null,"found":null,"clue":"「氷龍騎士」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「氷龍騎士」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「氷龍騎士」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「氷龍騎士」のまま見切りを50回決める"}],"gain":{"g":0,"book":null,"sig151":14}},{"id":"t15","name":"職の試練　魔界の門徒","type":"trial","lv":70,"npc":null,"found":null,"clue":"「魔界の門徒」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「魔界の門徒」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「魔界の門徒」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「魔界の門徒」のまま奥義を40回放つ"}],"gain":{"g":0,"book":null,"sig151":15}},{"id":"t16","name":"職の試練　賢者の石の継承者","type":"trial","lv":70,"npc":null,"found":null,"clue":"「賢者の石の継承者」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「賢者の石の継承者」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「賢者の石の継承者」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「賢者の石の継承者」のまま装備を10回作る（魔石工房か製法書の鍛造）"}],"gain":{"g":0,"book":null,"sig151":16}},{"id":"t17","name":"職の試練　終末の歌い手","type":"trial","lv":70,"npc":null,"found":null,"clue":"「終末の歌い手」に就いて Lv.70 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「終末の歌い手」のまま Lv.60 以上の魔物を500体倒す"},{"t":"「終末の歌い手」のまま Lv.60 以上の聖堂や深淵のボスを4体倒す"},{"t":"「終末の歌い手」のままHPを合わせて100,000回復する"}],"gain":{"g":0,"book":null,"sig151":17}},{"id":"t18","name":"職の試練　魔剣士","type":"trial","lv":60,"npc":null,"found":null,"clue":"「魔剣士」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「魔剣士」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「魔剣士」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「魔剣士」のまま技を400回使う"}],"gain":{"g":0,"book":null,"sig151":18}},{"id":"t19","name":"職の試練　忍者","type":"trial","lv":60,"npc":null,"found":null,"clue":"「忍者」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「忍者」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「忍者」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「忍者」のまま回避を200回する"}],"gain":{"g":0,"book":null,"sig151":19}},{"id":"t20","name":"職の試練　龍騎兵","type":"trial","lv":60,"npc":null,"found":null,"clue":"「龍騎兵」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「龍騎兵」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「龍騎兵」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「龍騎兵」のまま見切りを30回決める"}],"gain":{"g":0,"book":null,"sig151":20}},{"id":"t21","name":"職の試練　剣聖","type":"trial","lv":60,"npc":null,"found":null,"clue":"「剣聖」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「剣聖」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「剣聖」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「剣聖」のまま見切りを30回決める"}],"gain":{"g":0,"book":null,"sig151":21}},{"id":"t22","name":"職の試練　時空術師","type":"trial","lv":60,"npc":null,"found":null,"clue":"「時空術師」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「時空術師」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「時空術師」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「時空術師」のまま詠唱の要る魔法を100回成功させる"}],"gain":{"g":0,"book":null,"sig151":22}},{"id":"t23","name":"職の試練　影使い","type":"trial","lv":60,"npc":null,"found":null,"clue":"「影使い」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「影使い」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「影使い」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「影使い」のまま会心の一撃を300回出す"}],"gain":{"g":0,"book":null,"sig151":23}},{"id":"t24","name":"職の試練　魔弓手","type":"trial","lv":60,"npc":null,"found":null,"clue":"「魔弓手」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「魔弓手」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「魔弓手」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「魔弓手」のまま会心の一撃を300回出す"}],"gain":{"g":0,"book":null,"sig151":24}},{"id":"t25","name":"職の試練　大司教","type":"trial","lv":60,"npc":null,"found":null,"clue":"「大司教」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「大司教」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「大司教」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「大司教」のままHPを合わせて50,000回復する"}],"gain":{"g":0,"book":null,"sig151":25}},{"id":"t26","name":"職の試練　拳聖","type":"trial","lv":60,"npc":null,"found":null,"clue":"「拳聖」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「拳聖」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「拳聖」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「拳聖」のまま技を400回使う"}],"gain":{"g":0,"book":null,"sig151":26}},{"id":"t27","name":"職の試練　飛竜兵","type":"trial","lv":60,"npc":null,"found":null,"clue":"「飛竜兵」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「飛竜兵」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「飛竜兵」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「飛竜兵」のまま跳躍を300回する"}],"gain":{"g":0,"book":null,"sig151":27}},{"id":"t28","name":"職の試練　契約者","type":"trial","lv":60,"npc":null,"found":null,"clue":"「契約者」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「契約者」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「契約者」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「契約者」のまま奥義を20回放つ"}],"gain":{"g":0,"book":null,"sig151":28}},{"id":"t29","name":"職の試練　機巧師","type":"trial","lv":60,"npc":null,"found":null,"clue":"「機巧師」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「機巧師」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「機巧師」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「機巧師」のまま装備を5回作る（魔石工房か製法書の鍛造）"}],"gain":{"g":0,"book":null,"sig151":29}},{"id":"t30","name":"職の試練　呪歌師","type":"trial","lv":60,"npc":null,"found":null,"clue":"「呪歌師」に就いて Lv.60 になると自動で始まる。職を変えると中断し、戻るとはじめからやり直し。","zone":null,"steps":[{"t":"「呪歌師」のまま Lv.50 以上の魔物を300体倒す"},{"t":"「呪歌師」のまま Lv.50 以上の聖堂や深淵のボスを3体倒す"},{"t":"「呪歌師」のまま技を400回使う"}],"gain":{"g":0,"book":null,"sig151":30}}],"patch":{"h3":{"g":12000,"x":1,"gear":[0,4]},"h7":{"g":20000,"x":1,"tome":3,"gear":[5,4]},"h9":{"g":5000,"x":1,"gear":[0,4]}}};
function merge151(d){
 for(const [id,g] of Object.entries(DATA151.patch)){const q=d.quests.find(q=>q.id===id);if(q)q.gain=g}
 for(const q of DATA151.quests)if(!d.quests.some(v=>v.id===q.id))d.quests.push(q);
}
const how151=id=>DATA151.quests.find(q=>q.gain.book===id), trial151=id=>DATA151.quests.find(q=>q.gain.sig151===id);
function build(){
 merge151(data);
 if(!data.goods.some(g=>g.id==="reset152"))data.goods.push({id:"reset152",name:"能力値リセットの薬",type:"buff",base:320,per:0,deals:[],text:"5項目に振ったポイントをすべて戻す。職業・装備・スキルには影響しない。振り分け済みが0の場合は消費しない。",art:'<i class="itile" style="background:url(icons/reset152.webp) center/cover"></i>'});
 for(const y of data.extra)data.mobs.push(...(y.raids||[]));
 const d=data;
 const add=(id,cat,x,sub,extra="",art=x.art,name=x.name)=>all.push({id,cat:cats[cat],x,name,sub,art,key:[name,sub,extra].join(" ").toLowerCase()});
 d.books.slice().sort((a,b)=>b.rank-a.rank).forEach(x=>add("b"+x.id,0,x,x.tier+" ・ "+x.weapon,x.classes.map(c=>c.name+c.skills.map(v=>v.n).join(" ")).join(" ")+" "+(how151(x.id)?.name||"")+" "+(how151(x.id)?.clue||"")));
 d.sign.forEach(x=>add("w"+x.id,1,x,x.who+" ・ "+x.element+"属性",x.type+" "+x.extra.join(" ")));
 d.tomes.forEach(x=>add("t"+x.key,2,x,x.grade+" ・ Lv."+x.lv,x.who+x.text));
 d.goods.forEach(x=>add("i"+x.id,3,x,x.id==="reset152"?"1,000 G ・ 再配分":x.id==="xp145"?"3,000 G ・ 15分":x.text.slice(0,13),x.text));
 add("bell",3,{name:"再臨の鐘",art:d.bell},"500 G ・ 3回");
 d.stones.forEach((x,i)=>add("s"+i,4,x,"Lv."+x.min+"〜"+x.max));
 d.maps.slice(0,9).forEach((x,i)=>add("m"+i,4,x,x.name,"",x.art,x.mat));
 d.ores.forEach((x,i)=>add("o"+i,4,x,"鍛造素材 ・ "+x.price+" G"));
 d.rims.forEach((x,i)=>add("r"+i,4,x,x.shrine,"",x.art,x.name+"の印"));
 d.relics.forEach((x,i)=>add("u"+i,8,x,d.maps[x.z].name+" ・ "+x.type));
 d.special.forEach((x,i)=>add("a"+i,i===0?5:6,x,i===6?"隠しボス ・ 伝説":"初期装備"));
 d.plans.forEach(x=>{
   const txt=x.grade+" ・ Lv."+x.lv+"　"+(x.set==null?"魔石工房":"鍛造");
   add("g"+x.id,x.i>10?6:5,x,txt);
   add("f"+x.id,7,x,txt,x.needs.map(([k])=>d.ores[k].name).join(" "),x.book,"製法書「"+x.name+"」")
 });
 d.extra.forEach((y,i)=>y.shop.forEach((x,j)=>add("v"+i+"_"+j,x.slot?6:5,{...x,tid:y.id},d.towns.find(t=>t.id===y.id).name+" ・ 店頭例")));
 d.gifts.forEach((x,i)=>add("j"+i,9,x,x.job));
 d.quests.forEach(x=>add("q"+x.id,10,x,(x.type==="hidden"?"隠し依頼":x.type==="trial"?"職の試練":x.type==="main"?"メイン":"依頼")+" ・ Lv."+x.lv,(x.clue||"")+" "+x.steps.map(s=>s.t).join(" "),d.bell));
}
const p=t=>"<p>"+esc(t)+"</p>", fact=(n,t)=>'<div class="fact"><b>'+esc(n)+'</b><div>'+esc(t)+'</div></div>';
function link(id,note=""){
 const y=all.find(o=>o.id===id);return y?'<button class="by" data-id="'+id+'">'+y.art+'<span><b>'+esc(y.name)+'</b><small>'+esc(note||y.sub)+'　›</small></span></button>':""
}
function grade(l){return l>=80?4:l>=50?3:l>=25?2:l>=10?1:0}
const typeOf=m=>m.boss?"boss":m.ore?"ore":m.rim!=null?"rim":"normal";
const multi=m=>({chief:5,alpha:3,giant:6,solo:1.6}[m.role]||1);
const pc=n=>+(n.toFixed(5))+"%";
function drop(y,m){
 if(y.id==="bell")return;
 const x=y.x,l=m.lv,b=m.boss,z=data.maps[m.z],normal=typeOf(m)==="normal",k=multi(m),a=+y.id.slice(1),g=grade(l),deep=z.deep;
 switch(y.id[0]){
 case "b":
   return; // v15.1: 転職の書は魔物・宝箱からは出ない。
 case "w":
   return; // v15.1: 専用武器は職の試練の報酬だけ。
 case "t":
   if(x.key==="bare"||z.secret&&b)return;
   if(typeof x.use==="number")return b&&l>=60?"職専用枠 "+(deep?"12%":"4%"):"";
   if(b)return ["","中級枠 6%",l>=45?"上級枠 "+(deep?"20%":"7%"):"",l>=80?"秘奥枠 "+(deep?"12%":"4%"):""][x.rank];
   if(normal){let r=[l>=14?.30:.52,l>=14?(l>=40?.185:.22):0,l>=40?.035:0,0][x.rank];return r?x.grade+"枠 "+pc(r*k):""}
   break;
 case "s":if(l>=x.min&&l<=x.max)return "確定 ×"+(b?5:["giant","alpha","chief"].includes(m.role)?2:1);
   if(b&&!z.secret&&z.lv>=x.min&&z.lv<=x.max)return "宝箱 "+(deep?"78% ×4":"84% ×2");break;
 case "m":return !m.ore&&z.z===a?"30% ×1":"";
 case "o":{
   let t=a%4,r=a>>2;
   if(m.ore)return t===1&&g===r?"30% ×1":"";
   if(t===1)return;
   const i=m.k%4,s=g===r?.08+((i===1?0:i)===t?.68:0):0;
   const q=t===(i+1)%4&&r===(b?Math.min(4,g+1):Math.max(0,g-1))?(b?1:.27):0;
   return s+q?pc((1-(1-s)*(1-q))*100)+" ・ 1枠 ×"+(b?4:1):""
 }
 case "r":return m.rim===a&&!m.ore?"確定 ×"+(m.k===3?3:1):"";
 case "u":return normal&&l>=40&&m.z===x.z?"秘宝枠 "+pc(.28*k)+" ・ "+data.relics.filter(r=>r.z===x.z).length+"択":"";
 case "i":return normal?(x.id==="meat"?["wolf","alpha"].includes(m.role)?"30%":"6%":x.id==="hp1"?"約2.33%":["mp1","ice","venom","slow"].includes(x.id)?"約1.17%":""):"";
 case "a":return a===6&&z.secret&&b?"初回確定":"";
 case "f":{
   const top=Math.min(4,g+Number(b));
   if(x.rank!==top&&x.rank!==Math.max(0,top-1))return;
   if(x.lv>l+10&&data.plans.some(r=>r.rank===x.rank&&r.lv<=l+10))return;
   return "製法書枠 "+(b?"75%":"1.8%")+" ・ 同等級 "+(top===0?"100%":x.rank===top?"79%":"21%")
 }
 case "g":{
   const set=data.sets[x.set];if(!set||x.i===10)return;
   if(["boss","abyss"].includes(set.from)&&b&&m.z===set.zone)return "宝箱のシリーズ枠 "+(deep?"22%":"16%");
   if(set.from==="outer"&&m.rim===set.rim&&set.path<2&&!m.ore)return "シリーズ枠 "+pc((m.k===3?13.5:4.8)*(set.path?.26:.74));
   let prev=l>=40?1-.0028*k:1;
   if(set.from==="field"&&l>=11&&normal&&m.z===set.zone)return "シリーズ枠 "+pc(1.1*k*prev);
   if(set.from==="shop"&&normal&&Math.floor(l/10)===set.id)return "シリーズ枠 "+pc(Math.min(11,(l<=10?7.5:3.5)*k)*prev*(l>=11?1-.011*k:1))
 }
 }
}


const here=(place,label,note="",kind="施設")=>{if(place?.p)spots.push({p:place.p,label:label||place.name,note,kind})};
function merchants(shop,test=()=>true){data.npcs.filter(n=>n.shop===shop&&test(n)).forEach(n=>here(n,n.name,n.town))}
const roleShop=i=>i===0?"smith":i===5?"jewel":"armor";
function questPlace(q){const npc=data.npcs.find(n=>n.id===q.npc);here(npc||{p:q.start},q.person||q.name,npc?npc.town+" ・ "+npc.name:q.person?q.zone+" ・ "+q.name:q.found||q.clue,"依頼")}
function content(y){
 const d=data,x=y.x,k=y.id[0],a=+y.id.slice(1);
 let r="",end="";
 function quests(test){
  for(const q of d.quests.filter(q=>test(q.gain))){questPlace(q);end+=link("q"+q.id,"依頼報酬 ・ Lv."+q.lv)}
 }
 const trades="同じ品を持つプレイヤーがいれば、マルチの競売所でも入手できます。";
 const stats=t=>fact("Lv."+(t.grow?60:t.lv)+" の性能例",t.stat);
 if(y.id==="bell"){merchants("shop");return fact("道具屋 ・ 特殊","500 Gで3回分。討伐したボスの再出現待ちを解消します。")}
 switch(k){
 case "b":{
  let n=d.books.filter(t=>t.rank===x.rank).length;
  const how=how151(x.id);
  r=fact("固有特性",x.trait)+p("転職の書『"+x.name+"』を入手し、転職の神殿で使用。レベルはそのままで、前の職で覚えた技を忘れ、使ったSPは戻ります。Lvが5上がるたびのレア度ぶんの能力値は、それまでのレベルのぶんも転職時に受け取ります。")+
  fact("入手方法",how?.person?"隠し依頼「"+how.name+"」。伝承者を見つけ、依頼を終えて本人に報告します。受注に職業・レベルの制限はありません。":how?"魔物や宝箱からは出ません。隠し依頼「"+how.name+"」（目安 Lv."+how.lv+"）を達成した人だけが受け取ります。":"隠し依頼の報酬です。")+
  (how?p("始まる条件　"+how.clue)+how.steps.map((s,i)=>p((i+1)+"．"+s.t)).join(""):"")+
  p((x.rank>=2?"ワールドに1冊ずつ。誰かが持っているあいだは依頼が始まらず、先に誰かが書を手にすると受け取れません（お詫びのゴールドが出て、書が世界に還ると再挑戦できます）。":"1人1冊ずつ受け取れます。依頼は1人1回です。")+(how?.person?"伝承者は14m以内で姿が見え、約3m以内で話せます。会話条件は最初の受注時だけ確認されます。":"")+"同じ等級は"+n+"系統。")+
  "<h2>職業の成長とスキル</h2>"+p("各段階を開くと、習得条件と初期性能を確認できます。")+
  x.classes.map((c,i)=>'<details class="skill" '+(!i?"open":"")+'><summary>Lv.'+c.lv+'　'+esc(c.name)+'　・ '+c.skills.length+'種</summary>'+c.skills.map(s=>'<div class="fact"><b>'+esc(s.n)+'</b>　'+s.sp+' SP<small>Lv.'+Math.max(c.lv,s.lv)+(s.req.length?'　前提 '+esc(s.req.join(s.any?" または ":" ＋ ")):"")+'</small>'+esc(s.d)+'</div>').join("")+"</details>").join("");
  quests(g=>g.book===x.id);if(how?.person)for(const st of how.steps)if(st.p)here(st,st.t.split("（")[0],how.zone,"依頼");merchants("job");d.sign.filter(s=>s.line===x.id).forEach(s=>end+=link("w"+s.id));d.tomes.filter(t=>t.use===x.id).forEach(t=>end+=link("t"+t.key));break}
 case "w":
   r=p(x.text)+fact(x.type+" ・ "+x.who+"専用",x.extra.join(" ／ "))+stats(x)+(x.scale||[]).filter(([l])=>l!==60).map(([l,v])=>fact("Lv."+l,v)).join("")+p(x.grow?"持ち主とともに成長します。":"入手時のLvは30〜80。上はLv.60の例です。")+
    (()=>{const t=trial151(x.id);return fact("入手方法","魔物・宝箱・襲撃の報酬からは出ません。「"+x.who+"」に就いて Lv."+(t?t.lv:60)+" になると「職の試練」が自動で始まり、達成すると授かります。職を変えると中断し、戻るとはじめからです。")+(t?t.steps.map((s,i)=>p((i+1)+"．"+s.t)).join(""):"")})()+p(trades);
   if(x.line!=null)end+=link("b"+x.line);quests(g=>g.sig151===x.id);break;
 case "t":{
   const only=typeof x.use==="number",shops=d.extra.filter(store=>store.tomes.includes(x.key));
   r=fact(x.who+" ・ "+(x.lore?"心得":"技"),x.text)+p(x.s.d)+p("Lv."+x.lv+"から使用可能。同じ書を重ねて読むと最大★3。");
   if(shops.length){merchants("tome",n=>shops.some(s=>s.id===n.tid));r+=fact("魔導書店",x.price.toLocaleString()+" G。地図の店で購入できます。")}
   if(only){r+=p("対応する職でLv.60以上のボスを倒すと、通常4%、深淵12%で職専用の書を抽選。未完の専用書が複数ある場合はゲームの登録順です。");end+=link("b"+x.use)}
   else if(x.key==="bare")r+=p("通常抽選には含まれません。下の隠し依頼を達成してください。");
   else r+=fact("魔導書の抽選","地図の確率は等級枠です。未習得・未所持の候補があれば70%でその中から選択。魔法系以外は60%で全職用に候補を絞ります。")+
      p(["低レベルの通常敵からは初級枠0.52%。高い等級が出るレベル帯では初級枠は小さくなります。","通常敵はLv.14から。聖堂ボスは6%。","通常敵はLv.40から。Lv.45以上の聖堂ボスは通常7%、深淵20%。","Lv.80以上の聖堂ボスが対象。通常4%、深淵12%。"][x.rank]);
   quests(g=>g.tome===x.key||Array.isArray(g.tome)&&g.tome.includes(x.key)||!only&&x.key!=="bare"&&g.tome===x.rank);break}
 case "i":
   merchants("shop");if(x.type==="food"){merchants("kitchen");merchants("tavern")}
   if(x.id==="reset152"){merchants("potion");r=p(x.text)+fact("道具屋・ポーション屋","1個 1,000 G。道具屋の「強化」かポーション屋の「強化・補助」で購入。バッグの「道具」で使い、冒険メニューの「能力値」で振り直す。");break}
   r=p(x.text)+fact("道具屋",x.id==="xp145"?"「強化」で3,000 G。バッグの道具から使用。":"Lv.1で "+Math.ceil((x.base+x.per)*3.125)+" G。Lv.60で "+Math.ceil((x.base+60*x.per)*3.125)+" G。");
   if(x.deals.length){merchants("potion");merchants("trade");r+=fact("交易所 ／ ポーション屋",x.deals.map(([m,n,c,g])=>m+" ×"+n+" と交換、または "+g+" G で "+c+"個").join(" ／ "))}
   quests(g=>g.goods?.[x.id]);break;
 case "s":
   merchants("smith");r=fact("対象の魔物を倒すと確定","通常1個、巨体や群れの長は2個、ボスは5個。Lv."+x.min+"〜"+x.max+"が対象です。")+fact("魔石工房","売却 "+x.price+" G ／ 購入 "+x.price*2+" G。"+(a?"1段下の魔石5個から1個合成。":"")+"装備の強化補正 ＋"+x.bonus+"%。")+p("修理と転移では基準の必要数を1段上がるたびに4で割り、端数は切り上げます。最低1個。");break;
 case "m":merchants("trade");r=fact(x.name+" ・ 売値 "+x.price+" G","この地方の通常敵と対応する聖堂で30%。鉱晶サソリと召喚された敵は対象外です。");break;
 case "o":merchants("smith");merchants("trade");
   r=fact("素材商 ・ 売値 "+x.price+" G",a%4===1?"鉱晶サソリ系の討伐で30%。召喚個体は対象外。":"主素材は対応する系統で76%、その他8%。副素材は通常27%、ボス100%で別判定。下のリストでは対象の素材が1回以上出る確率を表示。")+p("素材の等級はLv.1・10・25・50・80が境目です。ボスの副素材は1段上、通常は1段下になります。");break;
 case "r":here(x,x.shrine,x.name);merchants("trade");r=p("初回発見時に4個。外縁固有の敵で1個、種類番号が4番目の敵は3個。交易所で地域のシリーズと交換できます。");break;
 case "u":r=stats(x)+fact("固有効果",x.extra)+p(d.maps[x.z].name+"のLv.40以上の通常敵を狙います。"+(x.z===4?"この地方の常設の敵は条件に届かないため、王都アストリアの高レベル襲撃が狙い目です。":"")+"外縁の固有敵と鉱晶サソリは抽選外。追加効果は入手時の抽選です。");break;
 case "a":if(a===6){data.towns.forEach(t=>here(t,t.name,"転移陣から星蝕の祭壇へ"));r=stats(x)+fact("星蝕の祭壇 ・ 初回確定","星の残響で「森を渡る火」を達成し、星灯台を1か所開放。「夜を映す灯」の報酬を受け、町の転移陣から祭壇へ。蝕王ヴェスパーを倒します。技の威力＋10%、見切りの威力＋25%。")}else{here(d.towns[0]);r=stats(x)+p("はじまりの村ミルテで冒険を始めたときの初期装備です。")}break;
 case "j":merchants("job");r=stats(x)+p(x.job+"への転職祝い。性能は転職時のレベルにより変わります。");break;
 case "v":merchants(roleShop(x.slot),n=>n.tid===x.tid);r=stats(x)+p(x.extra.join(" ／ "))+p("店頭価格例 "+x.price.toLocaleString()+" G。職業やレベルにより品ぞろえが変わります。");break;
 case "g":case "f":{
   const set=d.sets[x.set],forged=x.set==null;
   merchants("smith");
   if(k==="f"){
    r=fact("製法書の抽選","召喚個体以外の通常敵で1.8%、ボスは75%。依頼達成時も抽選します。製法書は入手後も残ります。")+
    p("等級の境目はLv.10、25、50、80。ボスは1段上です。79%で該当等級、21%で1段下を選びます。候補は敵Lv＋10以下を優先。未所持の候補があれば60%で未所持に限定します。");
    end+=link("g"+x.id,"完成品を見る")
   }else{
    r=stats(x)+p("表示値は鍛造時の基準例。追加効果や属性で変動します。");
    if(set){r+=fact("シリーズ効果",set.extra);if(set.from==="outer"&&x.i!==10){merchants("trade");here(d.rims[set.rim]);r+=p(d.rims[set.rim].name+"の印を集め、交易所で部位を選んで交換。")}
      if(x.i!==10){
       if(set.from==="shop"||set.from==="field"){merchants(roleShop(x.slot),n=>set.from==="shop"||d.towns.find(t=>t.id===n.tid)?.series.includes(set.zone));r+=p(set.from==="shop"?"定番品。冒険者のレベル帯・職業に応じて店頭に並びます。":"対象地域でLv.11以上の通常敵からシリーズを抽選。特産品として取り扱う町もあります。")}
       if(["boss","abyss"].includes(set.from))r+=p(d.maps[set.zone].boss+"討伐後、北の宝箱を開けます。1回の抽選で装備1点。");
       r+=p("ドロップのシリーズ枠に当たると部位は6択。武器は職があれば60%で対応する種類、残りは全10種から抽選。")
      }
    }
    end+=link("f"+x.id,"製法書の入手先を見る")
   }
   r+=fact((forged?"魔石工房":"鍛冶屋の製法書")+" ・ "+x.cost.toLocaleString()+" G",forged?d.stones[+x.id[1]].name+" ×6、刻印がある地方の素材 ×2 と以下の鍛造素材が必要です。":"製法書を所持して下記を用意し、鍛造を依頼します。");
   for(const [v,n] of x.needs)end+=link("o"+v,"必要数 ×"+n);break}
 case "q":{
   questPlace(x);
   r=fact("開始条件","Lv."+x.lv+"以上　"+(x.after||[]).map(id=>d.quests.find(v=>v.id===id)?.name+"を達成").join(" "))+p((x.gain.book!=null&&x.clue)||d.hints[x.id]||x.clue||x.found||"依頼人を訪ねて話を聞きます。");
   for(const [i,s] of x.steps.entries()){
     r+=p((i+1)+"．"+s.t);let n=d.npcs.find(v=>v.id===(s.talk||s.to));
     if(n)here(n,n.name,n.town);if(s.p)here(s,s.t.split("（")[0],x.zone||"","依頼");if(s.boss!=null)here(d.maps[s.boss],d.maps[s.boss]?.boss,"聖堂入口")
   }
   const g=x.gain;r+=fact("報酬",[(g.g||0)+" G",g.sig?"専用武器":null,g.sig151!=null?"専用武器":null,g.book!=null?"転職の書":null,g.seals?"印 ×"+g.seals:null,g.gear?"装備1点":null,g.tome!=null?"魔導書":null].filter(Boolean).join(" ・ "));
   if(g.tome!=null)for(let t of [g.tome].flat())end+=link("t"+t,Array.isArray(g.tome)?"魔法系は1冊目、その他は2冊目":"魔導書");
   for(let [k,v] of Object.entries(g.goods||{}))end+=link("i"+k,"×"+v);break}
 }
 return r+(end?"<h2>関連項目</h2>"+end:"")
}


function zones(m){if(m.raid)return m.raid+" ・ マルチ襲撃";return (m.rim!=null?data.rims[m.rim].name:data.maps[m.z].name)+(m.inside?(m.z<9?" ・ 聖堂入口":" ・ 入口"):"")}
function choose(y){
 if(!y)return;
 chosen=y;spots=[];zoom=false;
 const html=content(y);
 let others=spots;spots=[];const seen=new Set();
 for(const m of data.mobs){
  const rate=drop(y,m);if(!rate)continue;
  const label=m.name+"　Lv."+m.lv,note=zones(m)+" ／ "+rate;
  const key=m.name+"/"+note;if(seen.has(key))continue;seen.add(key);
  spots.push({p:m.p,label,note,kind:m.boss?"ボス":"魔物",lv:m.lv})
 }
 spots.sort((a,b)=>(b.kind==="ボス")-(a.kind==="ボス")||a.lv-b.lv);
 if(["w","b","m","s","f","o","r","u","a"].includes(y.id[0]))spots.push(...others);
 else spots.unshift(...others);
 const n=seen.size;
 $("detail").innerHTML='<div class="hero">'+y.art+'<div><small>'+esc(y.cat)+'　／　'+esc(y.sub)+'</small><h1>'+esc(y.name)+'</h1></div></div><div class="body"><section><h2>入手方法と詳細</h2>'+html+'</section>'+
 '<section class="mapCol"><div><h2>入手地点</h2><svg id="map" viewBox="0 0 1000 1000" aria-label="入手地点の地図"></svg><div class="line"><button id="zoom">周辺を拡大</button><span>北 ↑　◆ 選択中</span></div></div>'+
 '<div><div id="reportSpot"></div><input type="search" id="placeSearch" placeholder="魔物・町・依頼名で絞り込み" aria-label="入手地点を検索"><div id="spots"></div><small>'+(n?"魔物・ボス "+n+"候補。種別と確率ごとの代表個体です。幸運補正前の値で、枠の確率は個別の品の確率と異なります。":"地図の地点名を選ぶとピンが移動します。")+'</small></div></section></div>';
 $("placeSearch").oninput=filterSpots;
 $("zoom").onclick=()=>{zoom=!zoom;$("zoom").textContent=zoom?"全体地図":"周辺を拡大";map()};
 filterSpots();document.querySelectorAll(".pick").forEach(el=>el.classList.toggle("on",el.dataset.id===y.id))
}
function filterSpots(){
 const term=$("placeSearch").value.trim().toLowerCase();
 filtered=spots.filter(s=>s.p&&(s.label+s.note).toLowerCase().includes(term));
 $("spots").innerHTML=filtered.map((s,i)=>'<button data-spot="'+i+'">'+esc(s.label)+'<small>'+esc(s.note)+'</small></button>').join("");$("spots").scrollTop=0;
 select(0)
}
function select(i){
 selected=filtered[i];
 $("reportSpot").innerHTML=selected?'<div class="pin">◆ '+esc(selected.label)+'</div><small>'+esc(selected.note)+'</small>':"該当する地点はありません";
 document.querySelectorAll("[data-spot]").forEach(el=>el.classList.toggle("on",+el.dataset.spot===i));
 map()
}
function map(){
 const [x,y]=selected?selected.p.map(t=>t*10):[500,500],l=zoom?180:1000,f=l/1000;
 const g=$("map");g.setAttribute("viewBox",[Math.max(0,Math.min(1000-l,x-l/2)),Math.max(0,Math.min(1000-l,y-l/2)),l,l].join(" "));
 let marks="",taken=[];
 for(const [i,s] of filtered.entries()){
  let [u,v]=s.p.map(n=>n*10); if(u<0||u>1000||v<0||v>1000)continue;
  if(taken.some(([a,b])=>Math.hypot(u-a,v-b)<33*f))continue;
  taken.push([u,v]);marks+='<g data-spot="'+i+'"><circle cx="'+u+'" cy="'+v+'" r="'+13*f+'" stroke="#051633" stroke-width="'+5*f+'" fill="'+(s.kind==="ボス"?"#ff9872":s.kind==="魔物"?"#f4e9c2":"#6af1f6")+'"><title>'+esc(s.label)+'</title></circle></g>'
 }
 g.innerHTML='<image href="relief.webp" width="1000" height="1000"/><rect width="1000" height="1000" fill="#031436" opacity=".22"/>'+marks+(selected?'<g transform="translate('+x+' '+y+') scale('+f+')" pointer-events="none"><circle r="38" stroke="#ffe7ac" fill="#0416318f" stroke-width="5"/><path d="M0 -30L21 0L0 30L-21 0Z" fill="#ffca57" stroke="#40200a" stroke-width="4"/></g>':"")
}
function render(){
 const q=$("search").value.trim().toLowerCase(), pool=all.filter(y=>tab==="すべて"||cats.indexOf(tab)===cats.indexOf(y.cat));
 const mobs=q?data.mobs.filter(m=>(m.name+zones(m)).toLowerCase().includes(q)):[];
 subset=pool.filter(y=>!q||y.key.includes(q)||mobs.some(m=>drop(y,m)));
 const track=$("tabs").scrollLeft;$("tabs").innerHTML=cats.map(c=>'<button data-cat="'+c+'" class="'+(c===tab?"on":"")+'">'+c+'</button>').join("");
 $("tabs").scrollLeft=track;$("count").textContent=subset.length.toLocaleString()+" 件";
 if(!subset.length){$("detail").innerHTML='<div class="hero">該当なし。「すべて」で別の名前をお試しください。</div>';chosen=null}
 else if(!subset.includes(chosen))choose(subset[0]);
 if(chosen&&$("placeSearch")&&mobs.length){$("placeSearch").value=q;filterSpots()}
 limit=60;paint();$("list").scrollTop=$("list").scrollLeft=0
}
function paint(){
 $("list").innerHTML=subset.slice(0,limit).map(y=>'<button class="pick '+(chosen===y?"on":"")+'" data-id="'+y.id+'">'+y.art+'<span>'+esc(y.name)+'<small>'+esc(y.sub)+'</small></span></button>').join("");
 $("more").hidden=limit>=subset.length
}
$("more").onclick=()=>{limit+=60;paint()};
let timer;$("search").oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{chosen=null;render()},170)};
$("reset").onclick=()=>{tab="すべて";$("search").value="";render()};
$("guide").onclick=e=>{
 const b=e.target.closest("[data-spot],[data-cat],[data-id]");if(!b)return;
 if(b.dataset.spot!=null){select(+b.dataset.spot);if(b.closest("svg"))$("spots").querySelector(".on")?.scrollIntoView({block:"nearest"});return}
 if(b.dataset.cat){tab=b.dataset.cat;$("search").value="";chosen=null;render();$("tabs").querySelector(".on").scrollIntoView({inline:"nearest",block:"nearest"});return}
 const y=all.find(o=>o.id===b.dataset.id);if(!y)return;
 const related=b.classList.contains("by");
 if(related){tab=y.cat;$("search").value="";chosen=y;render();limit=Math.max(60,subset.indexOf(y)+1);paint()}
 choose(y);
 let term=$("search").value.trim();if(term&&spots.some(s=>(s.label+s.note).includes(term))){$("placeSearch").value=term;filterSpots()}
 if(related||window.scrollY>150)$("detail").scrollIntoView({block:"start"})
};
async function binding(){
 // v15.1: 受取人は引き継ぎコードだけで決める。ワールドは問わず、あとから別の人に変えられる。
 const dest=await admin.read("recipient150");
 $("status").textContent=dest?"いまの受取人："+(dest.name?"「"+dest.name+"」":"登録済みの冒険者")+(dest.at?"（"+new Date(dest.at).toLocaleString("ja-JP")+" に設定）":"")+"。別の人に変えるときは、下に新しい引き継ぎコードを入れてください。":"受取人はまだ決まっていません。";
 $("binding").hidden=false
}
$("binding").onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector("button"),out=f.querySelector("output");
 b.disabled=true;out.textContent="確認中…";
 try{
  const code=$("code").value;$("code").value="";
  const target=await Post150.login("verify",code);
  let name="";
  try{
   for(const w of ["ASTRA"]){
    let d=null;try{d=JSON.parse(await target.read("chars/"+target.who+"/"+w)||"null")}catch{}
    if(d?.name){name=String(d.name).slice(0,12);break}
   }
  }finally{await target.f.signOut(target.auth)}
  if(!confirm((name?"「"+name+"」":"この引き継ぎコードの冒険者")+"を受取人にしますか？\n情報料と問い合わせのゴールドは、この人がマルチプレイで遊んでいるときに所持金へ入ります。")){out.textContent="";return}
  const v={uid:target.who,at:admin.f.serverTimestamp()};if(name)v.name=name;
  await admin.f.set(admin.ref("recipient150"),v);out.textContent="受取人を設定しました。";await binding()
 }catch(err){out.textContent=Post150.error(err)}finally{b.disabled=false}
};
let unanswered=false;
async function inbox(){
 if(!admin)return;
 try{
  const boxes=await admin.read("letters150")||{}, list=$("letters");
  const rows=Object.entries(boxes).flatMap(([u,b])=>Object.entries(b).map(([id,t])=>({id,t,u}))).filter(({t})=>!unanswered||!t.answers).sort((a,b)=>b.t.at-a.t.at);
  list.innerHTML=rows.length?"":p("該当する問い合わせはありません。");
  rows.forEach(({id,t,u})=>{
   list.insertAdjacentHTML("beforeend",Post150.article(t));let el=list.lastElementChild;
   el.insertAdjacentHTML("beforeend",'<form><textarea maxlength="1600" rows="3" placeholder="この問い合わせに返信" aria-label="返信内容"></textarea><input type="file" accept="image/*" aria-label="添付画像"><button type="submit">本人に返信する</button><output></output></form>');
   const f=el.querySelector("form"),btn=f.querySelector("button"),out=f.querySelector("output");
   f.onsubmit=async e=>{
     e.preventDefault();btn.disabled=true;
     try{
      const text=f.querySelector("textarea").value.trim(),img=await Post150.photo(f.querySelector("input").files[0]);
      if(!text&&!img)throw Error("本文か画像を入れてください。");
      const ref=admin.f.push(admin.ref("letters150/"+u+"/"+id+"/answers"));
      await admin.f.set(ref,{text,img,at:admin.f.serverTimestamp()});
      f.reset();out.textContent="返信しました。";const msg=document.createElement("details");msg.open=true;msg.innerHTML="<summary>運営からの返信</summary>"+Post150.message({text,img,at:Date.now()});el.insertBefore(msg,f)
     }catch(err){out.textContent=Post150.error(err)}finally{btn.disabled=false}
   }
  })
 }catch(err){state(Post150.error(err))}
}
$("filter").onclick=()=>{unanswered=!unanswered;$("filter").textContent=unanswered?"全件を表示":"未返信のみ";inbox()};
$("reload").onclick=inbox;
})();
